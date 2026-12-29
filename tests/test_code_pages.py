"""Offline tests for the page of each group of trouble codes (scripts/build_code_pages.py). npm test runs this file too (tests/code-pages.test.js)."""
import re
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_code_pages as builder  # noqa: E402

WORDS = yaml.safe_load((ROOT / builder.WORDS).read_text(encoding='utf-8'))
GROUPS = {group['id']: group for group in WORDS['groups']}


def front(text):
    return yaml.safe_load(text.split('---\n')[1])


class CodePages(unittest.TestCase):
    def test_every_code_stands_on_one_page_in_both_languages(self):
        pages = {name: front(text) for name, text in builder.pages(WORDS['groups']).items()}
        self.assertEqual(len(pages), 2 * len(GROUPS))
        for suffix in ('', '.ja'):
            own = {name: page for name, page in pages.items() if name.endswith('.ja.md') == bool(suffix)}
            codes = [code for page in own.values() for code in page['numbers']]
            self.assertGreater(len(codes), 560)
            self.assertEqual(len(codes), len(set(codes)))
            for name, page in own.items():
                group = GROUPS[page['group']]
                self.assertEqual(name, f"codes/{group['id']}{suffix}.md")
                self.assertEqual(page['layout'], 'code')
                # Somebody who looks for one of the best-known codes sees it at once in the title.
                lang = 'ja' if suffix else 'en'
                for code in group.get('known', ' '.join(page['numbers'][:2])).split():
                    for text in (page['title'], page['heading'], page['description']):
                        self.assertIn(code, text, name)
                self.assertTrue(page['title'].startswith(page['heading']), name)
                self.assertIn(group['name'][lang], page['heading'])
                self.assertIn(group['noticed'][lang], page['description'])
                # A search engine shows the beginning. With a code that by itself forbids driving, it says so there, and invites nobody to look at the car.
                never = re.match('With P[^.]+, do not drive, and call the road service[.] |P[^。]+のときは、運転しないで、ロードサービスを呼んでください。', page['description'])
                self.assertEqual(bool(never), group.get('halt') == group['codes'], name)
                self.assertNotEqual(bool(never), bool(re.search('look at for nothing|お金をかけずに見られる所', page['description'])), name)
        for field in ('title', 'description'):
            texts = [page[field] for page in pages.values()]
            self.assertEqual(len(texts), len(set(texts)), f'two pages with the same {field}')

    def test_ranges_count_in_ordinary_numbers(self):
        self.assertEqual(builder.expand('P0300-P0303 P0316 P20EE'), ['P0300', 'P0301', 'P0302', 'P0303', 'P0316', 'P20EE'])
        for wrong in ('P0A7F-P0A80', 'P0303-P0300', 'P0100-U0100'):
            with self.assertRaises(AssertionError):
                builder.expand(wrong)

    def test_a_code_that_does_not_belong_to_the_group_stops_the_builder(self):
        group = {**GROUPS['catalyst'], 'known': 'P0420 P0171'}
        with self.assertRaisesRegex(AssertionError, 'catalyst: known'):
            builder.pages([group])

    def test_the_address_of_a_group_stays(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / '_data').mkdir()
            (root / 'codes').mkdir()
            (root / builder.WORDS).write_text(yaml.safe_dump({'groups': [GROUPS['lean']]}, allow_unicode=True), encoding='utf-8')
            (root / 'codes/old.md').write_text('', encoding='utf-8')
            with self.assertRaisesRegex(AssertionError, 'codes/old.md: people and search engines have this address'):
                builder.files(root)
            (root / 'codes/old.md').unlink()
            self.assertEqual(sorted(builder.files(root)), ['codes/lean.ja.md', 'codes/lean.md'])

    def test_the_pages_in_the_repository_are_up_to_date(self):
        for name, text in builder.files().items():
            self.assertEqual((ROOT / name).read_text(encoding='utf-8') if (ROOT / name).is_file() else None, text, f'{name}: run python scripts/build_brief_data.py')


if __name__ == '__main__':
    unittest.main()
