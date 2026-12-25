"""Offline tests for the rules on notice numbers and dates (scripts/build_brief_data.py and scripts/validate_repo.py).

npm test runs this file too (tests/brief-notices.test.js), because CI has no other step for it.
"""
import contextlib
import copy
import datetime
import functools
import io
import json
import re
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
        self.refuses(needs, two={'9002': [rows('AA1', 2010, 2012)], '9003': None})
        self.refuses(needs, two={'9002': [rows('AA1', 2010, 2012)], '9003': [], '9004': []})
        # A new number in index.yaml cannot be forgotten in the profile.
        more = {**INDEX, 'two': {'campaign_ids': ['9002', '9003', '9005']}}
        with self.assertRaisesRegex(AssertionError, '9002, 9003, 9005'):
            builder.check_entry_windows(profile(two={'9002': [rows('AA1', 2010, 2012)], '9003': []}), more)

    def test_a_car_has_each_notice_once(self):
        # Two branches can bring the same recall under two names.
        index = {**INDEX, 'again': {'campaign_ids': ['9003']}}
        car = {**profile(two={9002: [rows('AA1', 2010, 2012)], 9003: [rows('BB2', 2012, 2015)]}), 'entry_ids': ['one', 'two', 'again']}
        with self.assertRaisesRegex(AssertionError, 'made-up: two and again both have notice 9003'):
            builder.check_numbers(car, index)
        car['entry_windows']['two'][9003] = []  # there it is about another car
        builder.check_numbers(car, index)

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
        self.refuses('a window: note is not one of the fields code, years', two={'9002': [{**rows('AA1', 2010, 2012), 'note': 'x'}], '9003': []})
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

    def test_a_window_for_spare_parts_keeps_its_mark_where_the_checklist_looks_for_it(self):
        part, two = {**rows('AA1', 2010, 2015), 'spare': True}, {'9002': [rows('AA1', 2012, 2012)], '9003': [rows('BB2', 2012, 2015)]}
        source = profile(one=[rows('AA1', 2012, 2013), part], two={**two, '9002': [part]})
        builder.check_entry_windows(source, INDEX)
        bundle = builder.bundle_windows(source)
        self.assertEqual(bundle['entry_windows']['one'], [rows('AA1', 2012, 2013), part])
        self.assertEqual(bundle['notice_windows']['two'], {'9002': [part], '9003': [rows('BB2', 2012, 2015)]})
        # The list for all notices of a reference has only codes and years.
        self.assertCountEqual(bundle['entry_windows']['two'], [rows('AA1', 2010, 2015), rows('BB2', 2012, 2015)])
        self.refuses("a window: spare needs true or false, not 'yes'", one=[{**part, 'spare': 'yes'}], two=two)
        # A recall of the work of an earlier recall is about a part that was fitted later too, but it lists the cars.
        self.refuses('made-up/one: every window has spare, but the cars that a notice lists need one without it', one=[part], two=two)
        self.refuses('made-up/two: every window has spare', two={'9002': [part], '9003': [{**rows('BB2', 2012, 2015), 'spare': True}]})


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
        read = builder.read_yaml

        def without_dates(path):
            data = read(path)
            for row in data.get('entries', []):
                row.pop('filed', None)
            return data
        with mock.patch.object(builder, 'read_yaml', without_dates), self.assertRaisesRegex(AssertionError, 'filed needs the filing date'):
            builder.build()

    def test_the_repository_check_reports_these_problems(self):
        fields = dict.fromkeys(validate_repo.REQUIRED_INDEX_FIELDS, 'x')
        entry = {**fields, **self.row, 'severity': 'major', 'files': {'en': 'two.md', 'ja': 'two.ja.md'}}
        for date, more, expected in (('2016-03-03', '', 0), ('2016-03-05', '', 3), ('2016-03-03', ' Recall 19002.', 1)):
            with tempfile.TemporaryDirectory() as folder, mock.patch.object(validate_repo, 'ERRORS', []) as errors, \
                    mock.patch.object(validate_repo, 'ROOT', Path(folder)):
                issues = Path(folder) / 'data/known-issues'
                issues.mkdir(parents=True)
                (issues / 'index.yaml').write_text(yaml.safe_dump({'entries': [{**entry, 'filed': {**self.row['filed'], '9002': date}}]}, allow_unicode=True), encoding='utf-8')
                (issues / 'source-facts.json').write_text(json.dumps(self.facts), encoding='utf-8')
                for lang, name in entry['files'].items():
                    (issues / name).write_text(self.texts[lang] + (more if lang == 'en' else ''), encoding='utf-8')
                    (issues / validate_repo.build_entry_lists.LISTS[lang]).write_text(f'[two](./{name})', encoding='utf-8')
                validate_repo.check_known_issues_index()
                self.assertEqual(len(errors), expected, errors)
                self.assertTrue(all('[two]' in error and '9002' in error for error in errors), errors)


class BothLanguages(unittest.TestCase):
    """The two language files of an entry may differ in their words, but not in links, dates, codes, numbers and points."""
    texts = {'en': 'Recall 9002 covers 12,345 cars, 678 of them DBA-AA12 (AA12-1000001 to AA12-1002345), built 2019-08-21 to 2019-09-09. See '
                   '[the notice](https://www.example.com/9002.html).\n\nSources checked: 2026-12-23.',
             'ja': 'リコール9002の対象は12,345台で、うちDBA-AA12が678台（AA12-1000001〜AA12-1002345）、2019年8月21日〜9月9日製です。'
                   '[届出](https://www.example.com/9002.html)を参照。\n\n出典確認日: 2026-12-23。'}

    def problems(self, texts=None, **row):
        return validate_repo.language_problems(row, {**self.texts, **(texts or {})})

    def test_the_wordings_of_the_two_languages_count_as_the_same(self):
        self.assertEqual(self.problems(last_verified='2026-12-23'), [])
        self.assertEqual(self.problems(last_verified=datetime.date(2026, 12, 23)), [], 'YAML makes a date of it without quotes')
        for english, japanese in [
                ('built 2019-09-02 to 2019-09-04', '2019年9月2日〜4日製'), ('those built up to 3 September 2018', '2018年9月3日までに作られた車'),
                ('built up to 2018-05-16, and no row goes beyond 2018-05-16', '2018年5月16日まで。2018年5月17日以降の行はありません'),
                ('a repair before 2026-04-01', '2026年3月31日までの改善'), ('no row after 2018-05-16', '2018年5月17日以降の行はありません'),
                ('built 2019-08-21 to 2019-09-09', '2019年8月21日～9月9日製'), ('built 2019-09-02 to 2019-09-04', '2019年9月2日～4日製'), ('JPY 30,000–80,000', '3～8万円'),
                ('about 571,000 cars', '約57万1千台'), ('JPY 30,000–80,000', '3〜8万円'), ('JPY 12,000,000', '1,200万円'), ('15,000 km', '1.5万km'),
                ('DBA-GH5FP, GH5FS and GH5FW', 'DBA-のGH5FP・GH5FS・GH5FW'), ('the 360-degree view monitor', '全方位モニター'),
                ('the 12 V battery of a car with four-wheel drive, built in 2019', '4WD車の12Vバッテリー'), ('five of the 23 models', '23車種のうち5車種'),
                ('filed 2018-05-16; the work takes 3 to 5 days', '2018年5月16日届出。作業は3〜5日かかる')]:
            self.assertEqual(validate_repo.language_problems({}, {'en': english, 'ja': japanese}), [], japanese)

    def test_a_wrong_digit_in_one_language_is_named(self):
        names = {'en': 'the English text', 'ja': 'the Japanese text'}
        for lang, right, wrong in [
                ('en', '12,345', '12,354'), ('ja', '12,345', '12,354'), ('en', '678', '687'), ('ja', '9002の対象', '9020の対象'),
                ('en', '2019-09-09', '2019-09-19'), ('ja', '9月9日', '9月19日'), ('ja', '2019年', '2018年'), ('en', 'DBA-', 'CBA-'),
                ('ja', 'DBA-AA12', 'DBA-AA21'), ('en', '1002345', '1002354'), ('ja', '9002.html', '9003.html')]:
            self.assertIn(right, self.texts[lang])
            found = self.problems({lang: self.texts[lang].replace(right, wrong)})
            self.assertTrue(any(problem.startswith(f'{names[lang]} has ') for problem in found), (lang, wrong, found))
        self.assertIn('2019-09-19', '\n'.join(self.problems({'ja': self.texts['ja'].replace('9月9日', '9月19日')})))
        # A day that is left open must fit as well: 「17日以降」 is "after the 16th", and not "after the 14th".
        self.assertTrue(validate_repo.language_problems({}, {'en': 'no row goes beyond 2018-05-14', 'ja': '2018年5月17日以降の行はありません'}))
        # The message names the files and says how to write it, and what to do without the other language.
        found = self.problems({'en': self.texts['en'].replace('678', '687')}, files={'en': 'two.md', 'ja': 'two.ja.md'})
        self.assertRegex(found[0], r'^two\.md has 687, two\.ja\.md does not\. Write it like 12,345, .*2019年8月21日\. If you cannot write the other language, say so')
        self.assertRegex(found[1], r'^two\.ja\.md has 678, two\.md does not\.')

    def test_a_point_a_table_row_or_a_section_that_only_one_language_has_is_named(self):
        def problems(english, japanese):
            return validate_repo.language_problems({'files': {'en': 'two.md', 'ja': 'two.ja.md'}}, {'en': english, 'ja': japanese})
        english = '# Two\n\n## Scope\n\n- a\n- b\n\n| c | d |\n|---|---|\n\n## Sources\n\n```text\ne\n```'
        japanese = english.replace('Scope', '対象範囲').replace('Sources', '情報源')
        self.assertEqual(problems(english, japanese), [])
        self.assertEqual(problems(english, japanese.replace('- b\n', '')),
                         ["the two language files differ at 'Scope': 2 points, 2 table rows, 0 box lines in two.md, 1 points, 2 table rows, 0 box lines in two.ja.md"])
        self.assertIn("at 'Scope'", problems(english.replace('| c | d |\n', '| c | d |\n| e | f |\n'), japanese)[0])
        self.assertIn("at 'Sources'", problems(english, japanese.replace('```text\ne\n```', 'e'))[0])
        self.assertIn('no section in two.ja.md', problems(english, japanese.split('\n\n## 情報源')[0])[0])

    def test_the_day_of_the_source_check_stands_in_both_texts(self):
        found = self.problems(last_verified='2026-12-24')
        self.assertEqual([problem.split("'")[1] for problem in found], ['Sources checked: 2026-12-24', '出典確認日: 2026-12-24'])


class BeforeYouSign(unittest.TestCase):
    """docs/before-you-sign.md sends its reader to the Japanese page, to show a point there to the dealer."""
    texts = {lang: (ROOT / f'docs/before-you-sign{suffix}.md').read_text(encoding='utf-8') for lang, suffix in (('en', ''), ('ja', '.ja'))}
    points = {lang: [re.findall(r'^\d+\. (.*)', part, re.M) for part in text.split('\n## ')[1:]] for lang, text in texts.items()}

    def test_both_languages_have_the_same_points_and_facts(self):
        self.assertEqual(*(validate_repo.shared_facts(text, lang) for lang, text in self.texts.items()))
        self.assertEqual(*([len(part) for part in parts] for parts in self.points.values()))

    def test_the_same_number_is_the_same_question(self):
        for part, words in enumerate((
                (('have to pay', '支払い'), ('cancel', 'やめる'), ('deposit', '申込金'), ('repairs', '直し'), ('warranty', '保証'), ('mileage', '走行距離'), ('papers', '書類'), ('promised', '約束')),
                (('contract', '契約'), ('cancel', 'やめる'), ('price', '値段'), ('money', 'お金'), ('registers', '名義変更')))):
            for i, lang in enumerate(('en', 'ja')):
                self.assertEqual(len(self.points[lang][part]), len(words))
                for pair, point in zip(words, self.points[lang][part]):
                    self.assertIn(pair[i], point.split('<br>')[0])

    def test_each_point_is_a_question_with_a_sentence_for_the_paper(self):
        # One minute is enough for the list of the buyer, and both lists fit on one and a half screens of a phone.
        for lang, form, longest in (('en', r'\*\*[^*]+\?\*\*<br>On paper: .+', 160), ('ja', r'\*\*[^*]+。\*\*<br>書面：.+', 80)):
            for part in self.points[lang][:2]:
                self.assertTrue(part)
                for point in part:
                    self.assertRegex(point, f'^{form}$')
                    self.assertLessEqual(len(point), longest, point)

    def test_the_law_is_left_to_those_who_know_it(self):
        for lang, words in (('en', ('not legal advice', '[188](tel:188)')), ('ja', ('法律の助言ではありません', '[188](tel:188)'))):
            for word in words:
                self.assertIn(word, self.texts[lang])
        for lang, text in self.texts.items():  # the law is named once: this is no advice about it
            self.assertEqual(len(re.findall(r'(?i)\blaws?\b|legal|cooling.off|法律|法令|民法|契約法|クーリング', text)), 1, lang)


class BeforeYouSayYes(unittest.TestCase):
    """The questions about an estimate are shown at the counter, also by people who read no Japanese."""
    texts = {lang: (ROOT / f'docs/before-you-say-yes{suffix}.md').read_text(encoding='utf-8') for lang, suffix in (('en', ''), ('ja', '.ja'))}
    questions = {lang: [point.split('<br>') for point in re.findall(r'^\d+\. (.*)', text.split('\n## ')[1], re.M)] for lang, text in texts.items()}

    def test_both_languages_have_the_same_questions_and_facts(self):
        self.assertEqual(*(validate_repo.shared_facts(text, lang) for lang, text in self.texts.items()))
        self.assertEqual(*([question[0] for question in questions] for questions in self.questions.values()))
        self.assertEqual(len(self.questions['ja']), 6)

    def test_each_question_can_be_shown_and_read_out_and_asks_for_paper(self):
        for question, letters, english in self.questions['en']:
            self.assertRegex(question, r'^\*\*[^*]+(?:書いて|返事を待って)ください。\*\*$')
            self.assertRegex(letters, r'^\*[A-Z][^\u3040-\u30ff\u4e00-\u9fff]+(?:kaite|henji o matte) kudasai\.\*$')
            self.assertRegex(english, r'^[A-Z]')
        # What else the page wants somebody to say has Latin letters, too.
        for sentence in re.findall(r'「[^」]+」(.*)', self.texts['en']):
            self.assertRegex(sentence, r'^ \*[A-Z]')

    def test_safety_comes_before_money(self):
        for lang, brakes, no in (('en', '**Brakes, tires, steering, a fuel leak: never put these off to save money.**', 'do not drive it home'),
                                 ('ja', '**ブレーキ、タイヤ、ハンドル、燃料もれは、お金を理由に先に延ばさないでください。**', '運転して帰らないでください')):
            self.assertLess(self.texts[lang].index(brakes), self.texts[lang].index('\n## '))
            self.assertIn('このまま運転しても安全ですか', self.questions[lang][0][0])
            self.assertIn(no, self.questions[lang][0][-1])

    def test_the_page_judges_no_price_and_no_law(self):
        for lang, words in (('en', ('cannot say whether a price is fair', '[188](tel:188)')), ('ja', ('金額が妥当か、支払う必要があるかは、判断できません', '[188](tel:188)'))):
            for word in words:
                self.assertIn(word, self.texts[lang])
        for text in self.texts.values():
            self.assertNotRegex(text, r'(?i)\blaws?\b|legal|cooling.off|法律|法令|民法|契約法|クーリング|\d[\d,]* ?(?:yen|円)|refuse to pay|払わなくて')


class Mistakes(unittest.TestCase):
    """CI asks contributors to run the builder, so a mistake in the data is one sentence that names the place."""
    key = 'honda-fit-gk-gp-fuel-pump'
    read = staticmethod(functools.cache(builder.read_yaml))  # reading the files takes most of the time of a build

    def changed(self, name, change):
        def changed(path):
            data = copy.deepcopy(self.read(path))
            if path.name == name:
                table, wanted = {'index.yaml': ('entries', self.key), 'vehicle-profiles.yaml': ('profiles', 'fit-gk-gp'), 'brief-workflows.yaml': ('workflows', 'buy')}[name]
                change(next(row for row in data[table] if row['id'] == wanted))
            return data
        return mock.patch.object(builder, 'read_yaml', changed)

    def test_each_mistake_is_named(self):
        entry, profile, workflow = 'index.yaml', 'vehicle-profiles.yaml', 'brief-workflows.yaml'
        for name, change, message in (
                (workflow, lambda row: row.update(skill='no-such-skill'), 'buy: skills/no-such-skill/README.md does not exist'),
                (workflow, lambda row: row['checks']['ja'].pop(), 'buy: needs as many questions in Japanese as in English'),
                (workflow, lambda row: row.update(guide='docs/no-such-guide'), 'buy: docs/no-such-guide.md does not exist'),
                (workflow, lambda row: row.update(guide='docs/before-you-sign#no-such-part'), 'buy: docs/before-you-sign.md has no heading below <a id="no-such-part"></a>'),
                (entry, lambda row: row['source_urls'].append('https://example.com/x'), self.key + r'\.md: missing source https://example\.com/x'),
                (entry, lambda row: row.update(make='Honda / Toyota'), self.key + r'\.md: the heading does not name Toyota'),
                (entry, lambda row: row.update(evidence_type='rumour'), self.key + ': evidence_type is one of recall, improvement_measure, .*'),
                (entry, lambda row: row.pop('markets'), self.key + ': markets is '),
                (entry, lambda row: row['source_urls'].append('http://example.com'), self.key + ': .*https://.*http://example.com'),
                (entry, lambda row: row.update(last_verified='2026-13-01'), self.key + ': last_verified .*2026-13-01'),
                (entry, lambda row: row.pop('source_urls'), self.key + ': needs reviewed sources'),
                (entry, lambda row: row['campaign_ids'].append('5423'), self.key + ': campaign_ids has a number twice'),
                # What a driver can notice is part of every reviewed entry (tests/test_signs.py), and [] says that there is no sign.
                (entry, lambda row: row.pop('signs'), self.key + ': signs is missing: what a driver can notice .*, or .. if'),
                (entry, lambda row: row.update(signs=[]), self.key + r': \S+\.md does not say that the cited pages name no sign'),
                # The tables on GitHub go by this field, and a typo would open a table for a maker that does not exist.
                (entry, lambda row: row.update(make='Hondaa'), self.key + ': make names the makers of its cars, but Honda .fit-gk-gp. is not in Hondaa'),
                (entry, lambda row: row.update(make='Honda / Hondaa'), self.key + ': make names Hondaa, but _data/recall_lookups.yml has no such maker'),
                (profile, lambda row: row['entry_ids'].append('honda-typo'), 'fit-gk-gp: entry_ids names honda-typo, .*index.yaml'),
                (profile, lambda row: row['entry_ids'].append('honda-freed-gb5-gb8-fuel-pump'), f'fit-gk-gp: {self.key} and honda-freed-gb5-gb8-fuel-pump both have notice 5423'),
                (profile, lambda row: row.update(market='Mars'), 'fit-gk-gp: market is Japan'),
                (profile, lambda row: row['variants'][0].update(years=[2019, 2013]), 'fit-gk-gp: years of GK3 .*first and the last build year, not .2019, 2013.')):
            with self.subTest(message), self.changed(name, change), self.assertRaisesRegex(AssertionError, '^' + message):
                builder.build()
        # A profile needs the recall lookup of its maker, because the brief and the page of the car start with it.
        lookups = builder.build_recall_lookups.load()
        del lookups['makers']['Honda']
        with mock.patch.object(builder.build_recall_lookups, 'load', lambda: lookups), self.assertRaisesRegex(AssertionError, '^_data/recall_lookups.yml: no lookup for .*fit-gk-gp'):
            builder.build()
        with self.assertRaisesRegex(AssertionError, '^one.md: the section "## Scope" is missing'):
            builder.section('# Title\n\n## The issue\nText\n', 'Scope', 'one.md')
        with self.assertRaisesRegex(AssertionError, r'^one\.md: the heading has a \|'):
            builder.check_heading('Honda Fit | Jazz — recall (stops)', ['Honda'], 'one.md')

    def test_a_reviewed_entry_needs_a_car(self):
        # The list on GitHub would call it reviewed, but its sources, date and numbers are checked only through the profile of a car.
        self.key = 'bmw-n20-timing-chain'
        for kind in ('recall', 'recal'):
            with self.subTest(kind), self.changed('index.yaml', lambda row: row.update(evidence_type=kind)), \
                    self.assertRaisesRegex(AssertionError, '^bmw-n20-timing-chain: has evidence_type, but no car in data/vehicle-profiles.yaml has it under entry_ids'):
                builder.build()

    def test_a_slip_in_a_field_is_named_too(self):
        entry, profile = 'index.yaml', 'vehicle-profiles.yaml'
        for name, change, message in (
                (entry, lambda row: row['files'].pop('ja'), self.key + ': files: ja is missing'),
                (entry, lambda row: row.update(source_urls=row['source_urls'][0]), self.key + ": source_urls needs a list, not 'https://"),
                (entry, lambda row: row.update(filled=row.pop('filed')), self.key + ': filled is not one of the fields id, title, .*filed'),
                (entry, lambda row: row.pop('id'), r'index\.yaml: entries \d+: id is missing'),
                (entry, lambda row: row['signs'][0]['now'].pop('ja'), self.key + ': signs 1: now: ja is missing'),
                (entry, lambda row: row['signs'][0].update(light=['engine']), self.key + ': signs 1: light is not one of the fields lights, other, now'),
                (profile, lambda row: row['label'].update(ja=' '), 'fit-gk-gp: label: ja is empty'),
                (profile, lambda row: row.update(entry_ids=[]), 'fit-gk-gp: entry_ids is empty'),
                (profile, lambda row: row['variants'][1].update(years=['2013', 2016]), "fit-gk-gp: variants 2: years 1 needs a whole number.*, not '2013'"),
                (profile, lambda row: row['variants'][1].update(code=86), 'fit-gk-gp: variants 2: code needs a text .in quotes .*, not 86'),
                (profile, lambda row: row['variants'][1].update(spare=True), 'fit-gk-gp: variants 2: spare is not one of the fields code, years, version'),
                # Without its windows, a recall would count for every code and build year of the car.
                (profile, lambda row: row.update(entry_window=row.pop('entry_windows')), 'fit-gk-gp: entry_window is not one of the fields .*entry_windows'),
                (profile, lambda row: row['entry_windows'].update({self.key: [{'code': 'GK3', 'years': [2019]}]}), f'fit-gk-gp/{self.key}: years of GK3 .*first and the last build year, not .2019.'),
                (profile, lambda row: row['entry_windows'].update({self.key: [{'code': 'GK3', 'year': [2019, 2020]}]}), f'fit-gk-gp/{self.key}: a window: year is not one of the fields code, years')):
            with self.subTest(message), self.changed(name, change), self.assertRaisesRegex(AssertionError, '^' + message):
                builder.build()

    def test_every_field_of_every_file_is_checked(self):
        for name, form in builder.FORMS.items():
            data = builder.read_yaml(ROOT / 'data' / name)
            table = next(key for key, part in form.items() if isinstance(part, list))
            for field, kind in form[table][0].items():
                plain, optional = field.removesuffix('?'), field.endswith('?')
                row = next(row for row in data[table] if plain in row)
                for change, message in (
                        (lambda own: own.pop(plain), None if optional else f'{plain} is missing'),
                        (lambda own: own.update({plain: None}), f'{plain} needs ' if kind in (list, dict) else f'{plain} is empty'),
                        (lambda own: own.update({plain + 'x': own.pop(plain)}), f'{plain}x is not one of the fields')):
                    own = copy.deepcopy(row)
                    change(own)
                    refused = self.assertRaisesRegex(AssertionError, f"^{own.get('id') or f'{name}: {table} 1'}: {message}") if message else contextlib.nullcontext()
                    with self.subTest(name=name, message=message or f'{plain} can be left out'), refused:
                        builder.check_form({**data, table: [own]}, form, name)

    def test_nothing_stands_twice(self):
        # This is what a careless merge of two branches leaves behind.
        def twice(name, table):
            def doubled(path):
                data = self.read(path)
                return {**data, table: data[table] + data[table][-1:]} if path.name == name else data
            return mock.patch.object(builder, 'read_yaml', doubled)
        for patch, message in (
                (twice('index.yaml', 'entries'), r'index\.yaml: entries: \S+ stands there twice'),
                (twice('vehicle-profiles.yaml', 'profiles'), r'vehicle-profiles\.yaml: profiles: \S+ stands there twice'),
                (self.changed('vehicle-profiles.yaml', lambda row: row['entry_ids'].append(row['entry_ids'][0])), r'fit-gk-gp: entry_ids: \S+ stands there twice')):
            with self.subTest(message), patch, self.assertRaisesRegex(AssertionError, '^' + message):
                builder.build()
        # YAML itself would keep the second block and drop the first one.
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'vehicle-profiles.yaml'
            path.write_text('profiles:\n- id: one\n  entry_windows: {a: []}\n  market: Japan\n  entry_windows: {b: []}\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, r'(?s)^vehicle-profiles\.yaml: the field entry_windows stands here a second time.*line 5, column 3'):
                builder.read_yaml(path)

    def test_numbers_and_dates_without_quotes_are_text(self):
        plain = builder.build()['entries'][self.key]
        self.assertEqual((plain['campaign_ids'], plain['filed']), (['5423'], {'5423': '2023-12-08'}))
        date = datetime.date.fromisoformat
        with self.changed('index.yaml', lambda row: row.update(campaign_ids=[5423], filed={5423: date('2023-12-08')}, last_verified=date(row['last_verified']))):
            self.assertEqual(builder.build()['entries'][self.key], plain)

    def test_a_file_that_is_no_yaml_is_named_with_the_line(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'index.yaml'
            path.write_text('entries:\n  - make: BMW: X\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, r'(?s)index\.yaml: .*line 2, column 14.*make: BMW: X'):
                builder.read_yaml(path)
            path.write_text('entries:\n  - title: {{ name }}\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, r'(?s)index\.yaml: .*line 2, column 13'):
                builder.read_yaml(path)

    def test_the_command_prints_the_sentence_and_no_traceback(self):
        def stop():
            raise AssertionError('one: needs reviewed sources')
        for arguments in ([], ['--check']):
            out = io.StringIO()
            with mock.patch.object(builder, 'build', stop), mock.patch.object(sys, 'argv', ['build_brief_data.py', *arguments]), \
                    mock.patch.dict('os.environ', GITHUB_ACTIONS='true'), contextlib.redirect_stdout(out), self.assertRaises(SystemExit) as stopped:
                builder.main()
            self.assertEqual(stopped.exception.code, 'There is a mistake in the data: one: needs reviewed sources')
            self.assertEqual(out.getvalue(), '::error::There is a mistake in the data: one: needs reviewed sources\n')


class SiteConfiguration(unittest.TestCase):
    def test_a_wildcard_in_the_defaults_is_refused(self):
        # Jekyll 3 would search the whole source tree about thirty times for each page.
        self.assertEqual(validate_repo.wildcard_defaults({'defaults': [{'scope': {'path': ''}}, {'scope': {'path': 'README.md'}}, {'values': {}}]}), [])
        self.assertEqual(validate_repo.wildcard_defaults({'defaults': [{'scope': {'path': 'docs/ja/**'}}, {'scope': {'path': '**/*.ja.md'}}]}), ['docs/ja/**', '**/*.ja.md'])


if __name__ == '__main__':
    unittest.main()
