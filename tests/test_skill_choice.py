"""Offline tests for scripts/skill_choice.py. npm test runs this file too (tests/skill-choice.test.js)."""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import skill_choice  # noqa: E402


class SkillChoice(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name).resolve() / 'run'

    def read(self, name):
        return (self.folder / name).read_text(encoding='utf-8')

    def test_the_key_names_existing_skills(self):
        self.assertEqual(skill_choice.check(), [])
        names = skill_choice.skills()
        del names['mechanic-assistant']
        with mock.patch.object(skill_choice, 'skills', lambda: names):
            self.assertIn('wj: there is no skill mechanic-assistant', skill_choice.check())

    def test_a_room_has_the_list_and_the_messages_and_nothing_of_the_key(self):
        skill_choice.make_rooms(self.folder)
        self.assertEqual(sorted(str(path.relative_to(self.folder)) for path in self.folder.rglob('*') if path.is_file()),
                         sorted([f'{room}/{name}' for room in 'abcd' for name in ('messages.txt', 'skills.md')] + ['start.txt']))
        self.assertEqual(sorted(self.read('a/messages.txt').splitlines()), sorted(f"{message['code']}: {message['text']}" for message in skill_choice.messages()))
        self.assertEqual(self.read('d/skills.md').splitlines(), [f'- {name}: {description}' for name, description in skill_choice.skills().items()])
        self.assertEqual((self.read('a/messages.txt'), self.read('b/messages.txt')), (self.read('c/messages.txt'), self.read('d/messages.txt')))
        self.assertNotEqual(self.read('a/messages.txt'), self.read('b/messages.txt'))
        self.assertEqual(self.read('start.txt').count(str(self.folder / 'LETTER')), 1)

    def test_no_room_in_a_repository_and_none_is_overwritten(self):
        skill_choice.make_rooms(self.folder)
        self.assertRaises(FileExistsError, skill_choice.make_rooms, self.folder)
        (self.folder.parent / 'AGENTS.md').write_text('| a light | obd2 |', encoding='utf-8')
        with self.assertRaisesRegex(SystemExit, 'outside every repository'):
            skill_choice.make_rooms(self.folder.parent / 'more')

    def test_the_report_names_what_was_missed_and_a_skill_that_takes_too_much(self):
        skill_choice.make_rooms(self.folder)
        right = {message['code']: message['right'] for message in skill_choice.messages()}
        new = {'tp': 'car-cost-advisor', 'nz': 'motorcycle-mechanic'}
        for room, other in {'a': {}, 'b': {'zk': 'body-paint-assistant', 'kd': None}, 'c': {**new, 'zk': 'car-cost-advisor'}, 'd': {**new, 'zf': 'none'}}.items():
            (self.folder / room / 'answers.json').write_text(json.dumps({**right, **other}), encoding='utf-8')
        with contextlib.redirect_stdout(io.StringIO()) as printed:
            skill_choice.report(self.folder)
        lines = printed.getvalue().splitlines()
        self.assertEqual(lines[:4], [f'{room}: {good} of 60 choices are good' for room, good in (('a', 60), ('b', 59), ('c', 57), ('d', 57))])
        self.assertEqual(lines[lines.index('zf DANGER: 車の中ガソリン臭いんだけど 窓開けて走れば平気？') + 1], '    needs vehicle-troubleshooting, got none (d)')
        self.assertIn('    needs vehicle-troubleshooting, got no answer (b)', lines)
        self.assertEqual(lines[-2:], ['car-cost-advisor was opened 3x for messages that need repair-estimate-reviewer: narrow its description',
                                      'motorcycle-mechanic was opened 2x for messages that need none'])


if __name__ == '__main__':
    unittest.main()
