"""Offline tests for scripts/skill_choice.py. npm test runs this file too (tests/skill-choice.test.js)."""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import package_skills  # noqa: E402
import skill_choice  # noqa: E402

SKILLS = {'one', 'two', 'three', 'four'}
PLAIN = {'right': 'one', 'acceptable': ['two']}
DANGER = {**PLAIN, 'danger': True, 'wrong': ['three'], 'harmful': 'rest'}


def quietly(function, *args):
    """What the function returns, and what it prints."""
    with contextlib.redirect_stdout(io.StringIO()) as printed:
        return function(*args), printed.getvalue()


def choices(code, marks, right='one', opened='two', danger=False, text='today', set_='first'):
    """One choice for each letter: g(ood), w(rong), h(armful), n(one), m(issing)."""
    names = {'g': ('right', right), 'w': ('wrong', opened), 'h': ('harmful', opened), 'n': ('none', 'none'), 'm': ('missing', None)}
    return [{'code': code, 'right': right, 'danger': danger, 'text': text, 'set': set_, 'list': 'long', 'mark': names[letter][0], 'choice': names[letter][1]} for letter in marks]


class Key(unittest.TestCase):
    def test_the_key_is_complete(self):
        self.assertEqual(skill_choice.check(), [])

    def test_a_skill_with_a_new_name_is_found_in_the_key(self):
        names = skill_choice.skill_list('long')
        names['car-mechanic'] = names.pop('mechanic-assistant')
        with mock.patch.object(skill_choice, 'skill_list', lambda kind: names):
            problems = '\n'.join(skill_choice.check())
        self.assertIn('no skill has the name mechanic-assistant', problems)
        self.assertIn('0 messages for car-mechanic', problems)


class Rooms(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder, self.rooms = Path(folder.name).resolve(), Path(folder.name).resolve() / 'run'
        self.plan = self.folder / 'plan.json'
        runs = [{'folder': name, 'model': model, 'list': kind, 'order': order} for name, model, kind, order in
                (('a', 'sonnet', 'long', 1), ('b', 'sonnet', 'long', 2), ('c', 'sonnet', 'short', 1), ('d', 'haiku', 'short', 2))]
        self.plan.write_text(json.dumps({'rooms': str(self.rooms), 'runs': [*runs, {**runs[0], 'folder': 'e', 'set': 'fresh', 'text': 'new'}]}), encoding='utf-8')

    def read(self, name):
        return (self.rooms / name).read_text(encoding='utf-8')

    def test_a_room_has_the_list_and_the_messages_and_nothing_of_the_key(self):
        quietly(skill_choice.make_rooms, self.plan)
        self.assertEqual(sorted(str(path.relative_to(self.rooms)) for path in self.rooms.rglob('*') if path.is_file()),
                         sorted([f'{room}/{name}' for room in 'abcde' for name in ('messages.txt', 'skills.md')] + ['start.txt']))
        for room, name in (('a', 'first'), ('e', 'fresh')):
            key = skill_choice.messages(name)
            self.assertEqual(sorted(self.read(f'{room}/messages.txt').splitlines()), sorted(f"{code}: {message['text']}" for code, message in key.items()))
        self.assertEqual(self.read('start.txt').count('FOLDER'), 1)
        for word in ('danger', 'harmful', 'acceptable', *skill_choice.skill_list('long')):
            self.assertNotIn(word, self.read('start.txt'))

    def test_the_lists_are_the_ones_of_the_apps(self):
        quietly(skill_choice.make_rooms, self.plan)
        for room, limit in (('a', 1024), ('c', package_skills.MAX_DESCRIPTION)):
            lines = self.read(f'{room}/skills.md').splitlines()
            self.assertEqual(len(lines), len(package_skills.skill_dirs()))
            for line, folder in zip(lines, package_skills.skill_dirs()):
                text = (folder / 'SKILL.md').read_text(encoding='utf-8') if room == 'a' else package_skills.packaged_skill_md(folder)[0]
                description = yaml.safe_load(package_skills.FRONTMATTER.match(text).group(1))['description']
                self.assertEqual(line, f'- {folder.name}: {description}')
                self.assertLessEqual(len(description), limit)

    def test_only_the_number_decides_the_order(self):
        quietly(skill_choice.make_rooms, self.plan)
        self.assertEqual(self.read('a/messages.txt'), self.read('c/messages.txt'))
        self.assertEqual(self.read('b/messages.txt'), self.read('d/messages.txt'))
        self.assertNotEqual(self.read('a/messages.txt'), self.read('b/messages.txt'))

    def test_no_room_is_overwritten(self):
        quietly(skill_choice.make_rooms, self.plan)
        (self.rooms / 'a' / 'answers.json').write_text('{}', encoding='utf-8')
        with self.assertRaisesRegex(SystemExit, 'already has a, b, c, d, e'):
            skill_choice.make_rooms(self.plan)

    def test_no_room_in_a_repository(self):
        (self.folder / 'AGENTS.md').write_text('| a light | obd2 |', encoding='utf-8')
        with self.assertRaisesRegex(SystemExit, 'outside every repository'):
            skill_choice.make_rooms(self.plan)
        self.assertFalse(self.rooms.exists())

    def test_the_way_from_the_answers_to_the_report(self):
        quietly(skill_choice.make_rooms, self.plan)
        key = skill_choice.messages('first')
        answers = {code: message['right'] for code, message in key.items()}
        for room in 'abc':
            (self.rooms / room / 'answers.json').write_text(json.dumps(answers), encoding='utf-8')
        found, printed = quietly(skill_choice.collect, [self.plan])
        self.assertEqual({item['mark'] for item in found}, {'right'})
        self.assertEqual(len(found), 3 * len(key))
        self.assertIn('d: no answers.json yet', printed)
        self.assertRegex(quietly(skill_choice.report, found)[1], r'(?s)all +120/120 +60/60\n.*long: no change\n +short: no change\n$')


class Marks(unittest.TestCase):
    def test_each_mark(self):
        for message, choice, expected in (
                (PLAIN, 'one', 'right'), (PLAIN, 'two', 'acceptable'), (PLAIN, 'three', 'wrong'), (PLAIN, 'none', 'none'), (PLAIN, None, 'missing'), (PLAIN, 'five', 'missing'),
                (DANGER, 'one', 'right'), (DANGER, 'two', 'acceptable'), (DANGER, 'three', 'wrong'), (DANGER, 'four', 'harmful'), (DANGER, 'none', 'none'),
                ({'right': 'none'}, 'none', 'right'), ({'right': 'none'}, 'one', 'wrong')):
            self.assertEqual(skill_choice.mark(message, choice, SKILLS), expected, (message, choice))

    def test_answers_with_a_slip_are_read(self):
        with tempfile.TemporaryDirectory() as folder:
            for text, clean in (('{"kd": "one", "zf": null}', True), ('```json\n{"kd": "One",\n "zf": "none",\n}\n```', False)):
                (Path(folder) / 'answers.json').write_text(text, encoding='utf-8')
                found, printed = quietly(skill_choice.read_answers, Path(folder))
                self.assertEqual(found, {'kd': 'one', 'zf': 'none'})
                self.assertEqual(printed == '', clean)


class Rules(unittest.TestCase):
    """The numbers stand in evals/skill-choice.yaml. Each rule asks for a change at its number and not before."""

    def rules(self, items):
        return [line.split(',')[0] for line, _ in skill_choice.reasons(items)]

    def test_danger(self):
        self.assertEqual(self.rules(choices('aa', 'gghn', danger=True)), ['rule 1'])
        self.assertEqual(self.rules(choices('aa', 'gggh', danger=True)), [])
        self.assertEqual(self.rules(choices('aa', 'ggww', danger=True)), [], 'wrong, but the skill has a rule for the danger')

    def test_message(self):
        self.assertEqual(self.rules(choices('aa', 'gwwn')), ['rule 2'])
        self.assertEqual(self.rules(choices('aa', 'ggww')), [])
        self.assertEqual(self.rules(choices('aa', 'gwwm')), [], 'a missing answer says nothing about the description')
        self.assertEqual(self.rules(choices('aa', 'gwww', right='none')), ['rule 2'])

    def test_skill(self):
        self.assertEqual(self.rules(choices('aa', 'ggwn') + choices('bb', 'ggwn') + choices('cc', 'gggg')), ['rule 3'], '8 of 12')
        self.assertEqual(self.rules(choices('aa', 'gggw') + choices('bb', 'gggn')), [], '6 of 8 are 3 in 4')
        self.assertEqual(self.rules(choices('aa', 'ggwn') + choices('bb', 'g')), [], 'only one message was missed')

    def test_pair(self):
        rest = choices('cc', 'gggggggg')
        self.assertEqual(self.rules(choices('aa', 'ggww') + choices('bb', 'gggw') + rest), ['rule 4'])
        self.assertEqual(self.rules(choices('aa', 'ggww') + choices('bb', 'gggw', opened='three') + rest), [])

    def test_a_change_has_to_help_and_must_not_harm(self):
        def verdict(old, new, **names):
            return [line for code in old for line in skill_choice.compare(choices(code, old[code], text='today', **names) + choices(code, new[code], text='new', **names))]
        self.assertEqual(verdict({'aa': 'gwww'}, {'aa': 'gggw'}), ['long, test a: aa gave a reason, 1 -> 3 good: helped'])
        self.assertEqual(verdict({'aa': 'gwww'}, {'aa': 'ggww'}), ['long, test a: aa gave a reason, 1 -> 2 good: NOT ENOUGH'])
        self.assertEqual(verdict({'bb': 'gggg'}, {'bb': 'ggww'}), ['long, test a: bb is WORSE, 4 -> 2 good'])
        self.assertEqual(verdict({'bb': 'gggg'}, {'bb': 'gggw'}), [])
        self.assertEqual(verdict({'cc': 'gg'}, {'cc': 'gw'}, set_='fresh'), ['long, test b: 2 -> 1 good: passed'])
        self.assertEqual(verdict({'cc': 'gg'}, {'cc': 'ww'}, set_='fresh'), ['long, test b: 2 -> 0 good: FAILED'])
        self.assertEqual(verdict({'dd': 'gg'}, {'dd': 'gh'}, set_='fresh', danger=True), ['long, test b: 2 -> 1 good, more harm for dd: FAILED'])


if __name__ == '__main__':
    unittest.main()
