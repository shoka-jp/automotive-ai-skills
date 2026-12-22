"""Offline tests for the makers' recall lookups (_data/recall_lookups.yml, scripts/build_recall_lookups.py).

npm test runs this file too (tests/brief-lookup.test.js), because CI has no other step for it.
"""
import copy
import datetime
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_recall_lookups as lookups  # noqa: E402

PROFILES = yaml.safe_load((ROOT / 'data/vehicle-profiles.yaml').read_text(encoding='utf-8'))['profiles']


class Data(unittest.TestCase):
    def setUp(self):
        self.data = lookups.load()
        self.honda = self.data['makers']['Honda']

    def refuses(self, text, profiles=PROFILES):
        found = lookups.problems(self.data, profiles)
        self.assertTrue(any(re.search(text, problem) for problem in found), found or 'no problem found')

    def test_the_file_is_complete(self):
        self.assertEqual(lookups.problems(self.data, PROFILES), [])

    def test_every_profile_needs_the_lookup_of_its_maker(self):
        del self.data['makers']['Honda']
        self.refuses(r'no lookup for the maker of the profile nbox \(Honda N-BOX')
        self.data = lookups.load()
        self.data['makers']['Honda']['ja'] = '本田'
        self.refuses('Honda: the profile nbox has another Japanese name')

    def test_an_address_is_https_and_never_has_a_chassis_number(self):
        for field, url, text in [('url', 'http://recallsearch4.honda.co.jp/', 'not an https address'), ('url', None, 'not an https address'),
                                 ('url', 'https://recallsearch4.honda.co.jp/?frame=JF3-1234567', 'never put a chassis number'),
                                 ('url_en', 'https://recallsearch4.honda.co.jp/?no=1234567', 'never put a chassis number'),
                                 ('sources', ['http://www.honda.co.jp/recall/'], 'not an https address')]:
            with self.subTest(url=url):
                self.data = lookups.load()
                self.data['makers']['Honda'][field] = url
                self.refuses(text)

    def test_wrong_values_are_named(self):
        tomorrow = datetime.date.today() + datetime.timedelta(days=2)
        for change, text in [({'recalls': 1997}, 'Honda: recalls must be a month'), ({'campaigns': '2017-13'}, 'Honda: campaigns must be a month'),
                             ({'campaigns': None}, 'campaigns is needed beside done'), ({'done': None}, 'done and done_since belong together'),
                             ({'delay': '2 weeks'}, "delay '2 weeks' is unknown"), ({'phone': '03-1234-5678'}, 'not a free phone number'),
                             ({'checked': str(tomorrow)}, 'checked must be the day'), ({'checked': '2026-2-3'}, 'checked must be the day'),
                             ({'suspended': '2026-12-31', 'checked': '2026-12-23'}, 'suspended must be a day'), ({'suspended': '2026-10-21', 'phone': None}, 'needs a phone number'),
                             ({'hours': '9-17'}, 'unknown field hours'), ({'also': ['トヨタ']}, 'already stands for Toyota')]:
            with self.subTest(change=change):
                self.data = lookups.load()
                self.data['makers']['Honda'].update(change)
                self.refuses(text)
        del self.honda['phone']
        self.data['makers']['Honda'] = self.honda
        self.refuses('Honda: missing phone')

    def test_the_words_have_their_placeholders_in_both_languages(self):
        self.data['texts']['ja']['kinds'] = 'リコールが分かります。'
        self.refuses('texts.ja.kinds: needs YEAR')
        self.data['texts']['en']['private'] += ' MAKER'
        self.refuses('texts.en.private: needs no placeholder')
        del self.data['texts']['ja']['title']
        self.refuses('en and ja differ in title')


class Tables(unittest.TestCase):
    def setUp(self):
        self.data = lookups.load()

    def row(self, lang, name):
        return next(line for line in lookups.table(self.data, lang).splitlines() if line.startswith(f'| [{name}'))

    def test_a_row_tells_what_the_maker_says(self):
        self.assertEqual(self.row('en', 'Honda'), '| [Honda](https://recallsearch4.honda.co.jp/sqs/r001/R00101.do?fn=link.disp) | 0120-280524 | 1997 | 2017 | 実施済 |')
        self.assertEqual(self.row('ja', 'マツダ'), '| [マツダ](https://www2.mazda.co.jp/service/recall/vsearch) | 0120-386-073 | 1999年〜 | 2003年〜 | 実施済み・約2週間 |')
        self.assertEqual(self.row('es', 'Suzuki'), '| [Suzuki](https://recall-search.suzuki.co.jp/) | 0120-402-253 | 1981 | 1981 | 実施済 (2 semanas o más) |')

    def test_the_english_lookup_is_for_readers_of_english_and_spanish(self):
        self.assertIn('[Nissan (in English)](https://www.nissan.co.jp/RECALL/search_en.html)', self.row('en', 'Nissan'))
        self.assertIn('[Nissan (en inglés)](https://www.nissan.co.jp/RECALL/search_en.html)', self.row('es', 'Nissan'))
        self.assertIn('[日産](https://www.nissan.co.jp/RECALL/search.html)', self.row('ja', '日産'))

    def test_a_lookup_that_lists_only_open_repairs_or_is_out_of_service(self):
        self.assertTrue(self.row('en', 'BMW').endswith('| 0120-954-018 | – | – | nothing |'))
        self.assertTrue(self.row('ja', 'メルセデス').endswith('| – | – | – | 出ない・約2週間 |'))
        self.assertTrue(self.row('en', 'Volkswagen').endswith('| 0120-993-199 | – | – | out of service since 2026-10-21 |'))
        self.assertTrue(self.row('ja', 'フォルクスワーゲン').endswith('| 0120-993-199 | – | – | 2026年10月21日から停止中 |'))

    def test_the_day_of_reading_stands_below(self):
        for maker in self.data['makers'].values():
            maker['checked'] = '2026-12-23'
        self.assertTrue(lookups.table(self.data, 'en').endswith("Read on the makers' pages: 2026-12-23."))
        self.data['makers']['Honda']['checked'] = '2027-01-05'
        self.assertTrue(lookups.table(self.data, 'en').endswith("Read on the makers' pages: 2026-12-23 to 2027-01-05."))
        self.assertTrue(lookups.table(self.data, 'ja').endswith('メーカーのページを確認した日：2026年12月23日〜2027年1月5日'))

    def test_only_the_table_of_a_page_changes(self):
        for lang, path in lookups.PAGES.items():
            text = path.read_text(encoding='utf-8')
            self.assertEqual(lookups.page(text, self.data, lang), text, path.name)
            before, _, rest = text.partition(lookups.START)
            old = before + lookups.START + '\nold\n' + lookups.END + rest.partition(lookups.END)[2]
            self.assertEqual(lookups.page(old, self.data, lang), text, path.name)
            with self.assertRaisesRegex(ValueError, 'must stay around the table'):
                lookups.page(text.replace(lookups.END, ''), self.data, lang)

    def test_an_old_table_is_reported_and_only_written_when_asked(self):
        with tempfile.TemporaryDirectory() as folder:
            pages = {lang: Path(folder) / path.name for lang, path in lookups.PAGES.items()}
            for lang, path in pages.items():
                path.write_text(lookups.PAGES[lang].read_text(encoding='utf-8').replace('0120-280524', '0120-000000'), encoding='utf-8')
            with mock.patch.object(lookups, 'PAGES', pages):
                self.assertEqual(len([problem for problem in lookups.check() if 'the table is out of date' in problem]), 3)
                self.assertIn('0120-000000', pages['en'].read_text(encoding='utf-8'))
                self.assertEqual(lookups.check(write=True), [])
                self.assertEqual(lookups.check(), [])
            self.assertEqual(pages['ja'].read_text(encoding='utf-8'), lookups.PAGES['ja'].read_text(encoding='utf-8'))

    def test_wrong_data_never_reaches_a_page(self):
        broken = copy.deepcopy(self.data)
        broken['makers']['Honda']['phone'] = '110'
        with mock.patch.object(lookups, 'load', return_value=broken), mock.patch.object(Path, 'write_text') as write:
            self.assertEqual(lookups.check(write=True), ["_data/recall_lookups.yml: Honda: '110' is not a free phone number (0120-..., 0800-...)"])
        write.assert_not_called()


if __name__ == '__main__':
    unittest.main()
