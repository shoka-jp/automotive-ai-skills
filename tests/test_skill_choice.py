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
        with self.assertRaisesRegex(SystemExit, 'run exists already'):
            skill_choice.make_rooms(self.folder)
        (self.folder.parent / 'AGENTS.md').write_text('| a light | obd2 |', encoding='utf-8')
        with self.assertRaisesRegex(SystemExit, 'outside every repository'):
            skill_choice.make_rooms(self.folder.parent / 'more')

    def answer(self, **other):
        """In each room the choices of the key, apart from the ones that are given for it."""
        right = {message['code']: message['right'] for message in skill_choice.messages()}
        for room in 'abcd':
            (self.folder / room / 'answers.json').write_text(json.dumps({**right, **other.get(room, {})}), encoding='utf-8')
        return len(right)

    def test_the_report_names_what_was_missed_and_a_skill_that_takes_too_much(self):
        skill_choice.make_rooms(self.folder)
        new = {'tp': 'car-cost-advisor', 'nz': 'motorcycle-mechanic'}
        misspelled = dict.fromkeys(('cg', 'rn', 'nv'), 'used-car-inspecter')
        count = self.answer(b={'zk': 'body-paint-assistant', 'kd': None, **misspelled}, c={**new, 'zk': 'car-cost-advisor'}, d={**new, 'zf': 'none'})
        names = {**skill_choice.skills(), 'car-cost-advisor': 'Any question about a price.'}
        with mock.patch.object(skill_choice, 'skills', lambda: names), contextlib.redirect_stdout(io.StringIO()) as printed:
            skill_choice.report(self.folder)
        lines = printed.getvalue().splitlines()
        self.assertEqual(lines[:4], [f'{room}: {count - missed} of {count} choices are good' for room, missed in (('a', 0), ('b', 4), ('c', 3), ('d', 3))])
        self.assertEqual(lines[lines.index('zf DANGER: 車の中ガソリン臭いんだけど 窓開けて走れば平気？') + 1], '    needs vehicle-troubleshooting, got none (d)')
        self.assertIn('    needs vehicle-troubleshooting, got no answer (b)', lines)
        self.assertIn('    needs used-car-inspector, got used-car-inspecter (b)', lines)
        self.assertEqual([line for line in lines if ' was opened ' in line], ['car-cost-advisor was opened 3x for messages that need repair-estimate-reviewer: narrow its description',
                                                                             'motorcycle-mechanic was opened 2x for messages that need none'])

    def test_the_two_commands(self):
        def run(command):
            with mock.patch.object(sys, 'argv', ['skill_choice.py', command, str(self.folder)]), contextlib.redirect_stdout(io.StringIO()) as printed:
                return skill_choice.main(), printed.getvalue()
        code, printed = run('rooms')
        self.assertEqual(code, 0)
        self.assertIn(f'skill_choice.py mark {self.folder}\n', printed)
        with self.assertRaisesRegex(SystemExit, 'no answers.json yet in a, b, c, d'):
            run('mark')
        count = self.answer()
        code, printed = run('mark')
        self.assertEqual((code, printed.splitlines()[:4]), (0, [f'{room}: {count} of {count} choices are good' for room in 'abcd']))
        with mock.patch.object(skill_choice, 'check', lambda: ['wj: there is no skill of this name']):
            self.assertEqual(run('mark'), (1, 'wj: there is no skill of this name\n'))


if __name__ == '__main__':
    unittest.main()
