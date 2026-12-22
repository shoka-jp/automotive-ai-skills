"""Offline tests for the rules on notice numbers and dates (scripts/build_brief_data.py and scripts/validate_repo.py).

npm test runs this file too (tests/brief-notices.test.js), because CI has no other step for it.
"""
import copy
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_brief_data as builder  # noqa: E402
import validate_repo  # noqa: E402

INDEX = {'one': {'campaign_ids': ['9001']}, 'two': {'campaign_ids': ['9002', '9003']}, 'none': {'campaign_ids': []}}


def rows(code, first, last):
    return {'code': code, 'years': [first, last]}


def profile(**windows):
    return {'id': 'made-up', 'variants': [rows('AA1', 2010, 2015), rows('BB2', 2012, 2015)],
            'entry_ids': ['one', 'two', 'none'], 'entry_windows': windows}


class Windows(unittest.TestCase):
    """A profile lists the windows of each notice when a reference has several."""

    def refuses(self, text, **windows):
        with self.assertRaisesRegex(AssertionError, text):
            builder.check_entry_windows(profile(**windows), INDEX)

    def test_every_notice_of_a_reference_with_several_needs_its_windows(self):
        builder.check_entry_windows(profile(two={'9002': [rows('AA1', 2010, 2012)], '9003': [rows('BB2', 2012, 2015)]}), INDEX)
        builder.check_entry_windows(profile(two={'9002': [rows('AA1', 2010, 2012)], '9003': []}), INDEX)
        # YAML reads an unquoted number as a number.
        builder.check_entry_windows(profile(two={9002: [rows('AA1', 2010, 2012)], 9003: []}), INDEX)
        needs = r'made-up/two: .*each notice \(9002, 9003\)'
        self.refuses(needs)
        self.refuses(needs, two=[rows('AA1', 2010, 2015)])
        self.refuses(needs, two={'9002': [rows('AA1', 2010, 2012)]})
        self.refuses(needs, two={'9002': [rows('AA1', 2010, 2012)], '9003': [], '9004': []})
        # A new number in index.yaml cannot be forgotten in the profile.
        more = {**INDEX, 'two': {'campaign_ids': ['9002', '9003', '9005']}}
        with self.assertRaisesRegex(AssertionError, '9002, 9003, 9005'):
            builder.check_entry_windows(profile(two={'9002': [rows('AA1', 2010, 2012)], '9003': []}), more)

    def test_a_reference_needs_at_least_one_row_for_the_car(self):
        self.refuses('at least one window', two={'9002': [], '9003': []})
        self.refuses('at least one window', one=[], two={'9002': [rows('AA1', 2010, 2012)], '9003': []})

    def test_a_reference_with_one_notice_keeps_the_plain_list(self):
        two = {'9002': [rows('AA1', 2010, 2015)], '9003': []}
        builder.check_entry_windows(profile(one=[rows('AA1', 2010, 2012)], two=two), INDEX)
        self.refuses('made-up/one: needs a list', one={'9001': [rows('AA1', 2010, 2012)]}, two=two)

    def test_the_windows_of_a_notice_follow_the_same_rules_as_before(self):
        self.refuses('outside the profile variants', two={'9002': [rows('AA1', 2009, 2012)], '9003': []})
        self.refuses('outside the profile variants', two={'9002': [rows('CC3', 2010, 2012)], '9003': []})
        self.refuses('code and years only', two={'9002': [{**rows('AA1', 2010, 2012), 'note': 'x'}], '9003': []})
        # Every year of every variant keeps a reference: here BB2 has none.
        alone = {**profile(two={'9002': [rows('AA1', 2010, 2012)], '9003': [rows('AA1', 2012, 2015)]}), 'entry_ids': ['two']}
        with self.assertRaisesRegex(AssertionError, 'no reference applies to BB2 2012'):
            builder.check_entry_windows(alone, INDEX)

    def test_a_window_lies_inside_one_variant_of_its_code(self):
        def check(first, last):
            gap = {'id': 'gap', 'variants': [rows('AA1', 2012, 2013), rows('AA1', 2017, 2019), rows('BB2', 2014, 2016)],
                   'entry_ids': ['one', 'none'], 'entry_windows': {'one': [rows('AA1', first, last)]}}
            builder.check_entry_windows(gap, INDEX)
        for first, last in ((2012, 2013), (2013, 2013), (2017, 2019), (2018, 2018)):
            check(first, last)
        # It does not span the years between two variants, and the years of another code do not count.
        for first, last in ((2012, 2019), (2013, 2017), (2012, 2014), (2014, 2016), (2014, 2019), (2011, 2013), (2017, 2020)):
            with self.assertRaisesRegex(AssertionError, 'outside the profile variants'):
                check(first, last)

    def test_the_bundle_adds_the_windows_of_each_notice_and_keeps_the_plain_list(self):
        source = profile(one=[rows('AA1', 2010, 2012)],
                         two={9002: [rows('AA1', 2010, 2013), rows('BB2', 2012, 2012)], '9003': [rows('AA1', 2012, 2012), rows('BB2', 2012, 2015)]})
        before = copy.deepcopy(source)
        bundle = builder.bundle_windows(source)
        self.assertEqual(bundle['notice_windows'], {'two': {'9002': [rows('AA1', 2010, 2013), rows('BB2', 2012, 2012)],
                                                            '9003': [rows('AA1', 2012, 2012), rows('BB2', 2012, 2015)]}})
        self.assertEqual(bundle['entry_windows']['one'], [rows('AA1', 2010, 2012)])
        # A window inside another one of the same code adds nothing.
        self.assertCountEqual(bundle['entry_windows']['two'], [rows('AA1', 2010, 2013), rows('BB2', 2012, 2015)])
        self.assertEqual(source, before, 'the source stays as it is')
        plain = {'id': 'plain', 'variants': [], 'entry_ids': ['one']}
        self.assertEqual(builder.bundle_windows(plain), plain, 'nothing to add without windows')


class FilingDates(unittest.TestCase):
    """index.yaml gives the filing date of each notice, as the texts and the stored facts of the sources say."""
    row = {'id': 'two', 'campaign_ids': ['9002', '改-93'], 'filed': {'9002': '2016-03-03', '改-93': '2013-06-06'}}
    texts = {'en': 'Recall 9002 (filed 2016-03-03) and improvement measure 93, filed on 2013-06-06. Recall 9002 (started 2016-03-04).',
             'ja': 'リコール9002（2016年3月3日届出）と、2013年6月6日届出の改善対策93。9002（2016年3月4日開始）。'}
    page = 'https://www.example.com/9002'
    facts = {page: {'entries': ['two'], 'facts': ['date:2016-03-03', 'date:2016-03-04', 'notice:9002']}}

    def problems(self, filed=None, texts=None, facts=None, **row):
        row = {**self.row, **({} if filed is None else {'filed': filed}), **row}
        return validate_repo.notice_date_problems(row, {**self.texts, **(texts or {})}, self.facts if facts is None else facts)

    def test_a_complete_entry_passes(self):
        self.assertEqual(self.problems(), [])
        self.assertEqual(self.problems(facts={}), [], 'a new entry has no stored facts yet')
        self.assertEqual(self.problems(campaign_ids=[], filed={}), [])
        self.assertEqual(validate_repo.notice_date_problems({'id': 'old'}, self.texts, self.facts), [])
        # Without quotes, YAML makes a number and a date of them.
        loaded = yaml.safe_load('{id: two, campaign_ids: [9002], filed: {9002: 2016-03-03}}')
        self.assertEqual(validate_repo.notice_date_problems(loaded, self.texts, self.facts), [])

    def test_every_notice_has_exactly_one_date(self):
        for filed in ({}, {'9002': '2016-03-03'}, {**self.row['filed'], '9009': '2016-03-03'}):
            self.assertIn('9002, 改-93', '\n'.join(self.problems(filed=filed)), filed)
        self.assertTrue(self.problems(campaign_ids=[], filed={'9002': '2016-03-03'}))
        for date in ('2016-3-3', '2016-02-30', '20160303', '2016', 'March 2016', ''):
            found = self.problems(filed={**self.row['filed'], '9002': date})
            self.assertTrue(any('YYYY-MM-DD' in problem for problem in found), date)

    def test_the_date_stands_beside_its_number_in_both_languages(self):
        for lang, text in (('en', 'Recall 9002. Improvement measure 93, filed on 2013-06-06.'), ('ja', 'リコール9002。2013年6月6日届出の改善対策93。')):
            found = self.problems(texts={lang: text})
            self.assertEqual(len(found), 1, found)
            self.assertRegex(found[0], rf'9002.*\b{lang} text.*no filing date')
        # The first day of the work also stands beside the number, but it is not the filing date.
        self.assertEqual(len(self.problems(filed={**self.row['filed'], '9002': '2016-03-04'}, facts={})), 2)
        # The dates of two notices are not mixed up.
        self.assertEqual(len(self.problems(filed={'9002': '2013-06-06', '改-93': '2016-03-03'}, facts={})), 4)
        # A longer number is another notice.
        self.assertTrue(self.problems(texts={'en': self.texts['en'].replace('9002', '19002')}))

    def test_a_text_with_two_filing_dates_for_one_notice_is_refused(self):
        found = self.problems(texts={'en': self.texts['en'] + '\n- [Ministry: recall 9002, 2016-04-01](https://www.example.com)'})
        self.assertEqual(len(found), 1)
        self.assertIn('2016-03-03, 2016-04-01', found[0])

    def test_the_wordings_of_the_entries_count(self):
        for lang, wordings in {
                'en': ['Recall 9002 (filed 2016-03-03; 5 cars)', 'recall 9002, filed 2016-03-03', 'recall 9002, filed on 2016-03-03',
                       '- [Maker: recall 9002, 2016-03-03](https://', '- [Maker: recall 9002 (fuel pump), 2016-03-03](https://'],
                'ja': ['届出9002（2016年3月3日届出、5台）', '2016年3月3日届出のリコール9002', '2016年3月3日届出の9002',
                       '- [メーカー：届出番号9002（2016年3月3日）](https://', '- [メーカー：届出番号9002（燃料ポンプ、2016年3月3日）](https://']}.items():
            for text in wordings:
                self.assertEqual(validate_repo.filing_dates(text, '9002', lang), {'2016-03-03'}, text)
        for lang, wordings in {
                'en': ['Recall 9002 started on 2016-03-04', 'recall 9002, corrected 2024-06-14', 'Recall 9002: 2003-02-14 to 2008-02-16',
                       'to 2008-02-16 for recall 9002, and 2003-02-15 to', '9002. A repair done since 2026-04-01'],
                'ja': ['9002の開始日は2016年3月4日', 'リコール9002（2024年6月14日訂正、2025年2月5日更新）', '9002は2003年2月14日〜', '2024年6月14日、届出9002の訂正']}.items():
            for text in wordings:
                self.assertEqual(validate_repo.filing_dates(text, '9002', lang), set(), text)

    def test_a_source_with_exactly_this_notice_must_have_the_date(self):
        def facts(*items, url=self.page, entry='two'):
            return {url: {'entries': [entry], 'facts': list(items)}}
        found = self.problems(facts=facts('date:2016-03-04', 'notice:9002'))
        self.assertEqual(len(found), 1)
        self.assertIn(self.page, found[0])
        # An improvement measure stands there without its 改-.
        self.assertEqual(len(self.problems(facts=facts('date:2016-03-04', 'notice:93'))), 1)
        # With two numbers on a page, or with none, its dates cannot be assigned. Pages of other entries do not count.
        self.assertEqual(self.problems(facts=facts('date:2016-03-04', 'notice:9002', 'notice:93')), [])
        self.assertEqual(self.problems(facts=facts('date:2016-03-04')), [])
        self.assertEqual(self.problems(facts=facts('date:2016-03-04', 'notice:9002', entry='other')), [])
        # The Consumer Affairs Agency gives the first day of the work instead of the filing date.
        self.assertEqual(self.problems(facts=facts('date:2016-03-04', 'notice:9002', url='https://www.recall.caa.go.jp/result/detail.php?rcl=1')), [])

    def test_the_bundle_is_not_built_without_a_date(self):
        load = yaml.safe_load

        def without_dates(text):
            data = load(text)
            for row in data.get('entries', []):
                row.pop('filed', None)
            return data
        with mock.patch.object(builder.yaml, 'safe_load', without_dates), self.assertRaisesRegex(AssertionError, 'filed needs the filing date'):
            builder.build()

    def test_the_repository_check_reports_these_problems(self):
        fields = dict.fromkeys(validate_repo.REQUIRED_INDEX_FIELDS, 'x')
        entry = {**fields, **self.row, 'severity': 'major', 'files': {'en': 'two.md', 'ja': 'two.ja.md'}}
        for date, expected in (('2016-03-03', 0), ('2016-03-05', 3)):
            with tempfile.TemporaryDirectory() as folder, mock.patch.object(validate_repo, 'ERRORS', []) as errors, \
                    mock.patch.object(validate_repo, 'ROOT', Path(folder)):
                issues = Path(folder) / 'data/known-issues'
                issues.mkdir(parents=True)
                (issues / 'index.yaml').write_text(yaml.safe_dump({'entries': [{**entry, 'filed': {**self.row['filed'], '9002': date}}]}, allow_unicode=True), encoding='utf-8')
                (issues / 'source-facts.json').write_text(json.dumps(self.facts), encoding='utf-8')
                for lang, name in entry['files'].items():
                    (issues / name).write_text(self.texts[lang], encoding='utf-8')
                    (issues / validate_repo.LISTS[lang]).write_text('', encoding='utf-8')
                validate_repo.check_known_issues_index()
                self.assertEqual(len(errors), expected, errors)
                self.assertTrue(all('[two]' in error and '9002' in error for error in errors), errors)

    def test_a_notice_has_the_same_title_in_its_entry_and_in_the_lists(self):
        row = {**dict.fromkeys(validate_repo.REQUIRED_INDEX_FIELDS, 'x'), 'id': 'one', 'severity': 'major', 'evidence_type': 'recall',
               'title': 'Car — part recall (engine may stop)', 'files': {'en': 'one.md', 'ja': 'one.ja.md'}}
        lists = {'en': '| [Car — part recall (engine may stop)](./one.md) |', 'ja': '| [車 — 部品のリコール（エンストのおそれ）](./one.ja.md) |'}
        for change, expected in (({}, []), ({'title': 'Car — part recall'}, ['title differs']), ({'title': 'Car', 'evidence_type': None}, []),
                                 ({'en': '| [Car — part recall](./one.md) |'}, ['README.md: no row']), ({'ja': ''}, ['README.ja.md: no row'])):
            with self.subTest(change), tempfile.TemporaryDirectory() as folder, mock.patch.object(validate_repo, 'ERRORS', []) as errors, \
                    mock.patch.object(validate_repo, 'ROOT', Path(folder)):
                issues = Path(folder) / 'data/known-issues'
                issues.mkdir(parents=True)
                (issues / 'index.yaml').write_text(yaml.safe_dump({'entries': [{**row, **{k: v for k, v in change.items() if k in row}}]}, allow_unicode=True), encoding='utf-8')
                (issues / 'source-facts.json').write_text('{}', encoding='utf-8')
                for lang, heading in (('en', '# Car — part recall (engine may stop)'), ('ja', '# 車 — 部品のリコール（エンストのおそれ）')):
                    (issues / row['files'][lang]).write_text(heading + '\n', encoding='utf-8')
                    (issues / validate_repo.LISTS[lang]).write_text(change.get(lang, lists[lang]), encoding='utf-8')
                validate_repo.check_known_issues_index()
                self.assertEqual(len(errors), len(expected), errors)
                for error, text in zip(errors, expected):
                    self.assertIn(text, error)


class SiteConfiguration(unittest.TestCase):
    def test_a_wildcard_in_the_defaults_is_refused(self):
        # Jekyll 3 would search the whole source tree about thirty times for each page.
        self.assertEqual(validate_repo.wildcard_defaults({'defaults': [{'scope': {'path': ''}}, {'scope': {'path': 'README.md'}}, {'values': {}}]}), [])
        self.assertEqual(validate_repo.wildcard_defaults({'defaults': [{'scope': {'path': 'docs/ja/**'}}, {'scope': {'path': '**/*.ja.md'}}]}), ['docs/ja/**', '**/*.ja.md'])


if __name__ == '__main__':
    unittest.main()
