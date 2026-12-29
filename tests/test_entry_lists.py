"""Offline tests for the lists that scripts/build_brief_data.py makes from the data. npm test runs this file too (tests/entry-lists.test.js)."""
import contextlib
import io
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_brief_data as builder  # noqa: E402
import build_entry_lists as lists  # noqa: E402
import build_code_pages  # noqa: E402
import build_recall_lookups  # noqa: E402
import test_car_pages  # noqa: E402
import validate_repo  # noqa: E402


def row(key, make, years, title, ja, kind='recall', filed=None):
    """An entry as in index.yaml. The headings stand in its two files."""
    entry = {**dict.fromkeys(validate_repo.REQUIRED_INDEX_FIELDS, 'x'), 'id': key, 'title': title, 'make': make, 'years': years,
             'severity': 'major', 'files': {'en': key + '.md', 'ja': key + '.ja.md'}, 'headings': {'en': title, 'ja': ja}}
    if kind:
        entry['evidence_type'] = kind
    if filed:
        entry.update(campaign_ids=list(filed), filed=filed)
    return entry


def entries():
    """In index.yaml the newest entry stands last, whatever car it is about."""
    return [
        row('old', 'BMW', '2011-2015 (approx.)', 'BMW Z9 — chain guide failure', 'BMW Z9 — チェーンガイドの破損', None),
        row('late', 'Zeta', '2020', 'Zeta Q built in May 2020 — belt recall (belt may break)', 'Zeta Q（2020年5月製） — ベルトのリコール（切れるおそれ）', filed={'9004': '2022-02-02'}),
        row('air', 'Toyota', '2010; only listed cars', 'Toyota One AA1/AA2 — air conditioner, warranty extension (poor cooling)',
            'トヨタ ワン AA1/AA2 — エアコンの保証期間延長（冷え不良）', 'warranty_extension'),
        row('pump', 'Toyota / Subaru', '2017 (DD1) and 2019-2020 (ray), listed rows only', 'Toyota Two DD1 / Subaru Ray — fuel pump recalls (engine may stall)',
            'トヨタ ツー DD1／スバル レイ — 燃料ポンプのリコール（エンストのおそれ）', filed={'9001': '2021-07-29', '9002': '2024-01-26'}),
        row('gas', 'Toyota', '2010-2020 (listed rows)', 'Toyota One AA1/AA2 — gas stays, improvement measure (door may drop)',
            'トヨタ ワン AA1/AA2 — ガスステーの改善対策（ドアが下がるおそれ）', 'improvement_measure', {'改-94': '2016-07-07'}),
        row('abs', 'Toyota', '2012-2016', 'Toyota One AA1/AA2 — brake recall (ABS may fail)', 'トヨタ ワン AA1/AA2 — ブレーキのリコール（ABSが効かないおそれ）', filed={'9003': '2023-03-01'}),
    ]


ENGLISH = '''\
[Toyota](#toyota) · [Subaru](#subaru) · [Zeta](#zeta)

#### Toyota

| Car | Notice (year filed) and what can happen |
|---|---|
| One AA1/<wbr>AA2, built 2012–2016 | Recall 9003 (2023): [Brake recall (ABS may fail)](./abs.md) ([日本語](./abs.ja.md)) |
| One AA1/<wbr>AA2, built 2010–2020 | Improvement measure 94 (2016): [Gas stays, improvement measure (door may drop)](./gas.md) ([日本語](./gas.ja.md)) |
| One AA1/<wbr>AA2, built 2010 | Warranty extension: [Air conditioner, warranty extension (poor cooling)](./air.md) ([日本語](./air.ja.md)) |
| Two DD1 / Subaru Ray, built 2017 and 2019–2020 | Recalls 9002 (2024), 9001 (2021): [Fuel pump recalls (engine may stall)](./pump.md) ([日本語](./pump.ja.md)) |

#### Subaru

| Car | Notice (year filed) and what can happen |
|---|---|
| Toyota Two DD1 / Subaru Ray, built 2017 and 2019–2020 | Recalls 9002 (2024), 9001 (2021): [Fuel pump recalls (engine may stall)](./pump.md) ([日本語](./pump.ja.md)) |

#### Zeta

| Car | Notice (year filed) and what can happen |
|---|---|
| Q built in May 2020 | Recall 9004 (2022): [Belt recall (belt may break)](./late.md) ([日本語](./late.ja.md)) |
'''
JAPANESE = '''\
[トヨタ](#トヨタ) · [スバル](#スバル) · [Zeta](#zeta)

#### トヨタ

| 車種 | 届出（届出年）と起こること |
|---|---|
| ツー DD1／スバル レイ、2017、2019〜2020年製 | リコール 9002（2024年）、9001（2021年）：[燃料ポンプのリコール（エンストのおそれ）](./pump.ja.md)([EN](./pump.md)) |
| ワン AA1/<wbr>AA2、2012〜2016年製 | リコール 9003（2023年）：[ブレーキのリコール（ABSが効かないおそれ）](./abs.ja.md)([EN](./abs.md)) |
| ワン AA1/<wbr>AA2、2010〜2020年製 | 改善対策 94（2016年）：[ガスステーの改善対策（ドアが下がるおそれ）](./gas.ja.md)([EN](./gas.md)) |
| ワン AA1/<wbr>AA2、2010年製 | 保証期間延長：[エアコンの保証期間延長（冷え不良）](./air.ja.md)([EN](./air.md)) |

#### スバル

| 車種 | 届出（届出年）と起こること |
|---|---|
| トヨタ ツー DD1／スバル レイ、2017、2019〜2020年製 | リコール 9002（2024年）、9001（2021年）：[燃料ポンプのリコール（エンストのおそれ）](./pump.ja.md)([EN](./pump.md)) |

#### Zeta

| 車種 | 届出（届出年）と起こること |
|---|---|
| Q（2020年5月製） | リコール 9004（2022年）：[ベルトのリコール（切れるおそれ）](./late.ja.md)([EN](./late.md)) |
'''
SENTENCES = {
    'docs/quality.md': 'The full library has 1 entries. The builder selects **1 source-reviewed entries through 1 Japan-market vehicle profiles**. Since 2024.\n',
    'docs/quality.ja.md': '資料全体は1件です。確認した**1件を、日本向け1車種プロフィールから参照**できます。2024年から。\n',
    'docs/quality.es.md': 'La biblioteca completa tiene 1 entradas. Usa **1 entradas con fuentes revisadas a través de 1 perfiles**. Desde 2024.\n',
}
LOOKUPS = ['docs/recall-lookups.md', 'docs/recall-lookups.ja.md', 'docs/recall-lookups.es.md']
BUNDLE = {'library_entry_count': 70, 'entries': dict.fromkeys('abcde'), 'profiles': [{'id': 'x', 'variants': [], 'entry_ids': []}] * 34}


@contextlib.contextmanager
def library(rows, **readme):
    """A repository with these entries, both lists and the quality pages."""
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        issues = root / 'data/known-issues'
        issues.mkdir(parents=True)
        (root / 'docs').mkdir()
        (root / 'cars').mkdir()
        for entry in rows:
            for lang, name in entry['files'].items():
                (issues / name).write_text('# ' + entry['headings'][lang] + '\n', encoding='utf-8')
        index = [{k: v for k, v in entry.items() if k != 'headings'} for entry in rows]
        (issues / 'index.yaml').write_text(yaml.safe_dump({'entries': index}, allow_unicode=True), encoding='utf-8')
        (issues / 'source-facts.json').write_text('{}', encoding='utf-8')
        (root / '_data').mkdir()
        (root / build_code_pages.WORDS).write_text('groups: []\n', encoding='utf-8')
        for lang, name in (('en', 'README.md'), ('ja', 'README.ja.md')):
            by_hand = readme.get(lang, f'| [old](./{"old.md" if lang == "en" else "old.ja.md"}) |')
            (issues / name).write_text(f'# Title\n\n{by_hand}\n\n{lists.START}\n\nold tables\n\n{lists.END}\n\nLast words.\n', encoding='utf-8')
        for name, text in SENTENCES.items():
            (root / name).write_text(text, encoding='utf-8')
        for page in test_car_pages.cars.LIST_FILES.values():
            (root / page).write_text('{}\nold\n{}\n'.format(*test_car_pages.cars.LIST_MARKS), encoding='utf-8')
        for page in LOOKUPS:
            (root / page).write_text(f'{build_recall_lookups.START}\nold\n{build_recall_lookups.END}\n', encoding='utf-8')
        yield root


class Tables(unittest.TestCase):
    maxDiff = None

    def test_each_maker_has_a_table_sorted_by_car_with_the_newest_notice_first(self):
        self.assertEqual(lists.tables(entries(), 'en'), ENGLISH)
        self.assertEqual(lists.tables(entries(), 'ja'), JAPANESE)

    def test_numbers_of_the_same_year_share_a_bracket(self):
        filed = {'改-10': '2019-10-31', '改-11': '2015-05-22', '改-12': '2019-10-31', '改-13': '2015-06-04', '改-14': '2016-02-19'}
        entry = row('several', 'Zeta', '2020', 'Zeta Q — x (y)', 'Zeta Q — x', 'improvement_measure', filed)
        self.assertEqual(lists.notice(entry, 'en'), 'Improvement measures 10, 12 (2019), 14 (2016), 13, 11 (2015)')
        self.assertEqual(lists.notice(entry, 'ja'), '改善対策 10・12（2019年）、14（2016年）、13・11（2015年）')

    def test_the_order_of_the_index_changes_nothing(self):
        self.assertEqual(lists.tables(entries()[::-1], 'en'), ENGLISH)

    def test_small_letters_are_sorted_like_capitals(self):
        cars = [row(name, 'Zeta', '2020', f'Zeta {name} — recall (stops)', f'Zeta {name} — リコール') for name in ('iX', 'Yaris', 'Alto')]
        found = [line.split(',')[0] for line in lists.tables(cars, 'en').splitlines() if '2020' in line]
        self.assertEqual(found, ['| Alto', '| iX', '| Yaris'])

    def test_a_car_has_its_place_also_behind_the_car_of_another_maker(self):
        cars = [row(key, make, '2020', f'{title} — recall (stops)', f'{title} — リコール') for key, make, title in (
            ('one', 'Nissan', 'Nissan Serena C26'), ('two', 'Mitsubishi / Nissan', 'Mitsubishi eK Wagon and Nissan Dayz'), ('three', 'Nissan', 'Nissan Kicks'))]
        found = [line.split(',')[0] for line in lists.tables(cars, 'en').split('#### Mitsubishi')[0].splitlines() if '2020' in line]
        self.assertEqual(found, ['| Mitsubishi eK Wagon and Nissan Dayz', '| Kicks', '| Serena C26'])

    def test_a_new_maker_has_its_japanese_name_and_a_link_that_works(self):
        cars = [row('l', 'Lexus', '2020', 'Lexus CT200h — recall (stops)', 'レクサス CT200h — リコール'), row('m', 'Mercedes-Benz', '2020', 'Mercedes-Benz A 180 — recall (stops)', 'メルセデス・ベンツ A 180 — リコール'),
                row('f', 'Mitsubishi Fuso', '2020', 'Mitsubishi Fuso Canter — recall (stops)', '三菱ふそう キャンター — リコール')]
        self.assertEqual(lists.tables(cars, 'en').split('\n')[0], '[Lexus](#lexus) · [Mercedes-Benz](#mercedes-benz) · [Mitsubishi Fuso](#mitsubishi-fuso)')
        japanese = lists.tables(cars, 'ja')
        self.assertEqual(japanese.split('\n')[0], '[レクサス](#レクサス) · [メルセデス・ベンツ](#メルセデスベンツ) · [三菱ふそう](#三菱ふそう)')
        for text in ('\n#### レクサス\n', '\n| CT200h、2020年製 |', '\n| A 180、2020年製 |', '\n| キャンター、2020年製 |'):
            self.assertIn(text, japanese)

    def test_the_years_must_start_with_the_build_years(self):
        for years in ('since 2017', '', 'August 2017 to 2019', '20170-2019'):
            with self.subTest(years), self.assertRaisesRegex(AssertionError, 'bad: `years` starts with the build years'):
                lists.tables([row('bad', 'Zeta', years, 'Zeta Q — recall (stops)', 'Zeta Q — リコール')], 'en')


class Files(unittest.TestCase):
    def test_only_the_tables_and_the_numbers_change(self):
        with library(entries()) as root:
            files = lists.files(BUNDLE, root)
        self.assertEqual(set(files), {'data/known-issues/README.md', 'data/known-issues/README.ja.md', *SENTENCES})
        self.assertEqual(files['data/known-issues/README.md'], f'# Title\n\n| [old](./old.md) |\n\n{lists.START}\n\n{ENGLISH}\n{lists.END}\n\nLast words.\n')
        self.assertIn(JAPANESE, files['data/known-issues/README.ja.md'])
        self.assertEqual(files['docs/quality.md'], 'The full library has 70 entries. The builder selects **5 source-reviewed entries through 34 '
                                                   'Japan-market vehicle profiles**. Since 2024.\n')
        self.assertEqual(files['docs/quality.ja.md'], '資料全体は70件です。確認した**5件を、日本向け34車種プロフィールから参照**できます。2024年から。\n')
        self.assertIn('tiene 70 entradas. Usa **5 entradas con fuentes revisadas a través de 34 perfiles**. Desde 2024.', files['docs/quality.es.md'])

    def test_a_table_never_shows_fewer_years_than_the_page_of_a_car(self):
        # An older car can have got an affected spare part. Then the page of the car covers more years than the index names first.
        def built(windows=None, years=(2010, 2020)):  # without the line of the model codes
            profile = {'id': 'one', 'variants': [{'code': 'AA1', 'years': list(years)}], 'entry_ids': ['pump'], **({'entry_windows': {'pump': windows}} if windows else {})}
            with library(entries()) as root:
                text = lists.files({**BUNDLE, 'profiles': [profile]}, root)
            rows = [[line.split(' | ')[0] for line in text['data/known-issues/' + name].split('\n') if 'pump' in line][0] for name in ('README.md', 'README.ja.md')]
            return rows[0].split(', built ')[1].split('<br>')[0], rows[1].split('レイ、')[1].split('<br>')[0]
        self.assertEqual(built([{'code': 'AA1', 'years': [2017, 2017]}, {'code': 'BB1', 'years': [2019, 2020]}]), ('2017 and 2019–2020', '2017、2019〜2020年製'))
        self.assertEqual(built([{'code': 'AA1', 'years': [2013, 2014]}, {'code': 'BB1', 'years': [2016, 2016]}]), ('2013–2014, 2016–2017 and 2019–2020', '2013〜2014、2016〜2017、2019〜2020年製'))
        self.assertEqual(built(), ('2010–2020', '2010〜2020年製'), 'without windows it covers the whole profile')

    def test_the_model_codes_stand_in_a_second_line(self):
        # People search the page for the code on their registration certificate, and the title of an entry often names only the car.
        def cells(codes, windows=None):
            profile = {'id': 'one', 'variants': [{'code': code, 'years': [2012, 2016]} for code in codes], 'entry_ids': ['abs'], **({'entry_windows': {'abs': windows}} if windows else {})}
            with library(entries()) as root:
                text = lists.files({**BUNDLE, 'profiles': [profile]}, root)
            return [next(line.split(' | ')[0] for line in text['data/known-issues/' + name].split('\n') if '(./abs' in line) for name in ('README.md', 'README.ja.md')]
        self.assertEqual(cells(['AA1', 'AA2', 'AA3']), ['| One AA1/<wbr>AA2, built 2012–2016<br>AA1, AA2, AA3', '| ワン AA1/<wbr>AA2、2012〜2016年製<br>AA1, AA2, AA3'])
        self.assertEqual(cells(['AA1', 'AA2', 'AA3'], [{'code': 'AA3', 'years': [2012, 2016]}])[0], '| One AA1/<wbr>AA2, built 2012–2016<br>AA3', 'only the codes of this notice')
        self.assertEqual(cells(['AA2', 'AA1'])[0], '| One AA1/<wbr>AA2, built 2012–2016', 'the title names them all')
        self.assertEqual(cells(['A1'])[0], '| One AA1/<wbr>AA2, built 2012–2016<br>A1', 'a part of another code is not enough')

    def test_a_page_without_its_place_stops_with_the_name_of_the_file(self):
        for name, text in (('data/known-issues/README.ja.md', '# Title\n' + lists.START), ('data/known-issues/README.md', '# Title\n' + lists.END),
                           ('data/known-issues/README.md', f'{lists.END}\n{lists.START}'), ('docs/quality.es.md', 'Sin cifras.\n')):
            with self.subTest(name), library(entries()) as root:
                (root / name).write_text(text, encoding='utf-8')
                with self.assertRaisesRegex(AssertionError, '^' + name):
                    lists.files(BUNDLE, root)

    def test_a_conflict_in_the_tables_goes_away_and_one_in_the_text_stops(self):
        def conflict(text):
            return f'<<<<<<< HEAD\n{text}\n=======\n{text}\n>>>>>>> branch\n'
        with library(entries()) as root:
            readme, quality = root / 'data/known-issues/README.md', root / 'docs/quality.md'
            before = readme.read_text(encoding='utf-8')
            readme.write_text(before.replace('old tables\n', conflict('| row |')), encoding='utf-8')
            self.assertNotIn('<<<<<<<', lists.files(BUNDLE, root)['data/known-issues/README.md'])
            quality.write_text(conflict(SENTENCES['docs/quality.md'].strip()), encoding='utf-8')
            with self.assertRaisesRegex(AssertionError, '^docs/quality.md: .*conflict'):
                lists.files(BUNDLE, root)


class Builder(unittest.TestCase):
    """One command writes everything that is made from the data, and one check names what is out of date."""
    def setUp(self):
        # The cars of the other test file, with the library that belongs to them.
        self.data = {**test_car_pages.bundle(), 'library_entry_count': 4}
        self.rows = entries()[:1] + [row(key, 'Acme', '2010-2024', entry['localized']['en']['title'], entry['localized']['ja']['title'], entry['evidence_type'], entry['filed'])
                                     for key, entry in self.data['entries'].items()]
        self.languages = mock.patch.object(builder.build_page_languages, 'is_current', lambda: True)
        self.languages.start()
        self.addCleanup(self.languages.stop)

    def test_whatever_is_out_of_date_is_named_and_written(self):
        with library(self.rows) as root:
            lists_and_pages = ['data/known-issues/README.md', 'data/known-issues/README.ja.md', 'cars/README.md', 'cars/README.ja.md', *SENTENCES, *LOOKUPS]
            stale = builder.outdated(self.data, root)
            self.assertTrue({'assets/data/vehicle-brief.json', '_data/cars.json', 'cars/86.ja.md', *lists_and_pages} <= set(stale), stale)
            self.assertEqual(sorted(builder.write(self.data, root)), sorted(stale))
            self.assertEqual(builder.outdated(self.data, root), [])
            self.assertEqual(builder.write(self.data, root), [], 'nothing is written twice')
            # A new entry, an edit by hand and the page of a car that is gone.
            (root / 'data/known-issues/plain.md').write_text('# Acme One — brake recall (brakes may fail)\n', encoding='utf-8')
            (root / 'docs/quality.md').write_text(SENTENCES['docs/quality.md'], encoding='utf-8')
            (root / 'cars/lost.md').write_text('---\n---\n', encoding='utf-8')
            self.assertEqual(sorted(builder.write(self.data, root)), ['cars/lost.md', 'data/known-issues/README.md', 'docs/quality.md'])
            self.assertFalse((root / 'cars/lost.md').exists())

    def test_the_languages_of_the_pages_are_always_refreshed(self):
        written = []
        with library(self.rows) as root, mock.patch.object(builder.build_page_languages, 'write', lambda: written.append(sorted(p.name for p in root.glob('cars/86*')))):
            with mock.patch.object(builder.build_page_languages, 'is_current', lambda: False):
                self.assertIn('_data/page_languages.json', builder.outdated(self.data, root))
                self.assertIn('_data/page_languages.json', builder.write(self.data, root))
        self.assertEqual(written, [['86.ja.md', '86.md']], 'once, after the pages of the cars, because it lists them')

    def test_the_check_says_what_to_run(self):
        for files in (['docs/quality.md'], [f'cars/{n}.md' for n in range(9)]):
            with mock.patch.object(builder, 'outdated', lambda data: files), mock.patch.object(sys, 'argv', ['build_brief_data.py', '--check']), \
                    contextlib.redirect_stdout(io.StringIO()), self.assertRaises(SystemExit) as stopped:
                builder.main()
            message = str(stopped.exception.code)
            self.assertIn('\n    python scripts/build_brief_data.py\n', message)
            self.assertIn(files[0], message)
            self.assertIn('pyyaml', message)
        self.assertIn('and 4 more', message)
        self.assertNotIn('cars/5.md', message)


class RepositoryCheck(unittest.TestCase):
    def errors(self, rows, **readme):
        with library(rows, **readme) as root, mock.patch.object(validate_repo, 'ERRORS', []) as errors, mock.patch.object(validate_repo, 'ROOT', root), \
                mock.patch.object(validate_repo, 'notice_date_problems', lambda *_: []):
            validate_repo.check_known_issues_index()
        return errors

    def test_an_entry_without_checked_sources_has_its_row_by_hand(self):
        self.assertEqual(self.errors(entries()), [])
        for lang, name in (('en', 'README.md'), ('ja', 'README.ja.md')):
            found = self.errors(entries(), **{lang: 'No row.'})
            self.assertEqual(len(found), 1, found)
            self.assertIn(f'data/known-issues/{name}: no row for old{".ja" if lang == "ja" else ""}.md', found[0])
            self.assertIn('community entries', found[0])
        # Its row goes when its sources are checked, because then it stands in the table of its maker.
        found = self.errors(entries(), en='| [old](./old.md) | [abs](./abs.md) |')
        self.assertEqual(len(found), 1, found)
        self.assertIn('README.md: abs.md', found[0])

    def test_an_entry_that_lost_its_row_in_the_index_is_named(self):
        # Whoever keeps one side of a conflict in index.yaml drops the row of the other branch, but not its files.
        with library(entries()) as root, mock.patch.object(validate_repo, 'ERRORS', []) as errors, mock.patch.object(validate_repo, 'ROOT', root), \
                mock.patch.object(validate_repo, 'notice_date_problems', lambda *_: []):
            (root / 'data/known-issues/lost.md').write_text('# Lost\n', encoding='utf-8')
            validate_repo.check_known_issues_index()
        self.assertEqual(errors, ['data/known-issues/lost.md: entry file not registered in index.yaml'])

    def test_the_problem_stands_before_the_scope(self):
        # Right below the title a reader first needs what can happen. Which cars and dates are covered comes after it.
        def errors(en, ja):
            with library(entries()[-1:]) as root, mock.patch.object(validate_repo, 'ERRORS', []) as errors, mock.patch.object(validate_repo, 'ROOT', root):
                for name in ('abs.md', 'abs.ja.md', 'TEMPLATE.md', 'TEMPLATE.ja.md'):
                    sections = ''.join(f'{heading}\n\nText.\n\n' for heading in (ja if '.ja' in name else en))
                    (root / 'data/known-issues' / name).write_text('# Title\n\nA line below the title.\n\n' + sections, encoding='utf-8')
                validate_repo.check_problem_first()
            return errors
        self.assertEqual(errors(['## The issue', '## Scope'], ['## 問題の内容', '## 対象範囲']), [])
        found = errors(['## Scope', '## The issue'], ['## 対象範囲', '## 問題の内容'])
        self.assertEqual([error.split(':')[0] for error in found], [f'data/known-issues/{name}' for name in ('TEMPLATE.ja.md', 'TEMPLATE.md', 'abs.ja.md', 'abs.md')])
        self.assertIn('begin with the section "## 問題の内容", not with "## 対象範囲"', found[0])
        self.assertIn('begin with the section "## The issue", not with "## Scope"', found[1])
        # A misspelled heading must not hide the order: no other check reads the headings of a community entry.
        for en, ja in ((['## Scope', '## The Issue'], ['## 対象範囲', '## 問題']), (['## The issue '], ['## 問題の内容 ']), ([], [])):
            self.assertEqual(len(errors(en, ja)), 4, (en, ja))

    def test_marks_of_a_merge_conflict_are_found_in_every_text(self):
        with tempfile.TemporaryDirectory() as folder, mock.patch.object(validate_repo, 'ERRORS', []) as errors, mock.patch.object(validate_repo, 'ROOT', Path(folder)):
            subprocess.run(['git', 'init', '-q', folder], check=True)
            Path(folder, 'CHANGELOG.md').write_text('# Changes\n<<<<<<< HEAD\n- one\n=======\n- two\n>>>>>>> branch\n', encoding='utf-8')
            Path(folder, 'page.md').write_text('A heading\n=======\n', encoding='utf-8')
            validate_repo.check_conflict_marks()
        self.assertEqual(errors, [f'CHANGELOG.md: line {line} is a mark of a merge conflict' for line in (2, 6)])

    def test_the_title_of_a_notice_is_its_heading(self):
        rows = entries()
        rows[1]['title'] = 'Zeta Q — belt recall'
        rows[0]['title'] = 'Another title is allowed without a notice'
        found = self.errors(rows)
        self.assertEqual(len(found), 1, found)
        self.assertIn('index.yaml [late]: title differs from the heading of late.md', found[0])

    def main(self, problems, **environment):
        checks = [name for name in dir(validate_repo) if name.startswith('check_')]
        out = io.StringIO()
        with contextlib.ExitStack() as stack:
            for name in checks:
                stack.enter_context(mock.patch.object(validate_repo, name, lambda: None))
            stack.enter_context(mock.patch.object(validate_repo, 'ERRORS', list(problems)))
            stack.enter_context(mock.patch.dict('os.environ', environment))
            stack.enter_context(contextlib.redirect_stdout(out))
            code = validate_repo.main()
        return code, out.getvalue()

    def test_a_pull_request_shows_each_problem_without_opening_the_log(self):
        self.assertEqual(self.main([], GITHUB_ACTIONS='true')[0], 0)
        code, text = self.main(['100% wrong\nrun this', 'two'], GITHUB_ACTIONS='true')
        self.assertEqual(code, 1)
        self.assertIn('\n::error::100%25 wrong%0Arun this\n::error::two\n', text)
        self.assertNotIn('::error', self.main(['one'], GITHUB_ACTIONS='')[1])

    def test_outdated_files_and_a_mistake_in_the_data_are_reported(self):
        with mock.patch.object(validate_repo, 'ERRORS', []) as errors, mock.patch.object(builder, 'outdated', lambda data: ['docs/quality.md']):
            validate_repo.check_generated_files()
        self.assertEqual(len(errors), 1)
        self.assertIn('docs/quality.md', errors[0])
        self.assertIn('python scripts/build_brief_data.py', errors[0])


    def test_a_file_that_cannot_be_read_is_one_problem_and_the_other_checks_go_on(self):
        ran = []

        def run(name):
            ran.append(name)
            if name in ('check_known_issues_index', 'check_generated_files'):
                raise ValueError('index.yaml: line 9')
        checks = [name for name in dir(validate_repo) if name.startswith('check_')]
        self.assertGreater(len(checks), 6)
        out = io.StringIO()
        with contextlib.ExitStack() as stack:
            for name in checks:
                stack.enter_context(mock.patch.object(validate_repo, name, lambda name=name: run(name)))
            stack.enter_context(mock.patch.object(validate_repo, 'ERRORS', []))
            stack.enter_context(contextlib.redirect_stdout(out))
            self.assertEqual(validate_repo.main(), 1)
        self.assertIn('FAIL: 1 problem(s) found', out.getvalue(), 'the same sentence stands there once')
        self.assertIn('  - index.yaml: line 9', out.getvalue())
        self.assertEqual(sorted(ran), checks, 'every check runs once')


if __name__ == '__main__':
    unittest.main()
