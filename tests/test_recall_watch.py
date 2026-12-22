"""Offline tests for scripts/recall_watch.py (no network)."""
import datetime as dt
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import recall_watch as rw  # noqa: E402

FIXTURES = ROOT / 'tests/fixtures/recall-watch'


class Helpers(unittest.TestCase):
    def test_dates_and_periods(self):
        self.assertEqual(rw.dates_in('平成31年1月7日 令和元年5月1日 令和２年１２月９日 2023年7月14日'),
                         ['2019-01-07', '2019-05-01', '2020-12-09', '2023-07-14'])
        self.assertEqual(rw.periods_in('MK53S-180362～MK53S-251708 平成31年1月7日～令和2年1月10日'),
                         [('2019-01-07', '2020-01-10')])

    def test_codes(self):
        self.assertEqual(rw.code_of('DAA-HE12'), 'HE12')
        self.assertEqual(rw.code_of('６ＡＡ－ＨＣ２７'), 'HC27')
        self.assertEqual(rw.code_of('ZN6'), 'ZN6')

    def test_text_fallback_pairs_type_range_and_count(self):
        rows = rw.rows_from_text('スズキ DAA-MK53S スペーシア MK53S-180362～MK53S-251708 平成31年1月7日～令和2年1月10日 69,807')
        self.assertEqual(rows[0]['code'], 'MK53S')
        self.assertEqual(rows[0]['chassis'], ['MK53S-180362', 'MK53S-251708'])
        self.assertEqual(rows[0]['count'], 69807)

    def test_header_fields(self):
        h = rw.header('届出番号 5350 届出日 令和5年7月14日\n不具合件数：53件 事故の有無：無し 発見の動機：市場からの情報による。\n合計 484,025台')
        self.assertEqual((h['number'], h['filed'], h['defects'], h['accidents'], h['total']),
                         ('5350', '2023-07-14', 53, '無し', 484025))

    def test_press_listing_and_classification(self):
        html = '<a href="/report/press/jidosha08_hh_005905.html">x</a> <a href="/report/press/jidosha08_hh_005900.html">y</a>'
        self.assertEqual([n for n, _ in rw.press_ids(html)], [5905, 5900])
        self.assertEqual(rw.classify('リコールの届出について（トヨタ　ダイナ　他）'), 'recall')
        self.assertEqual(rw.classify('改善対策の届出について（日野）'), 'improvement')
        self.assertEqual(rw.classify('リコール届出番号５４２３に係る訂正報告について'), 'correction')
        self.assertEqual(rw.classify('少数台数のリコール届出の公表について(令和8年10月分)'), 'small-volume')
        self.assertEqual(rw.year_pages(dt.date(2025, 12, 20), dt.date(2026, 1, 5)), ['/jidosha/recall_R7.html', '/jidosha/recall.html'])


class Matching(unittest.TestCase):
    profiles = rw.repo_profiles()

    def row(self, type_code, start, end):
        return {'types': [type_code], 'code': rw.code_of(type_code), 'start': start, 'end': end}

    def test_profile_match_uses_code_and_years(self):
        hits = rw.match_profiles([self.row('DAA-HE12', '2016-08-25', '2020-10-06')], self.profiles)
        self.assertEqual([(h['profile'], h['overlap']) for h in hits], [('note-e12-epower', True)])
        later = rw.match_profiles([self.row('6AA-MK53S', '2024-01-01', '2025-06-30')], self.profiles)
        self.assertEqual([(h['profile'], h['overlap']) for h in later], [('spacia-mk53s', False)])
        self.assertEqual(rw.match_profiles([self.row('6AA-E13', '2021-01-01', '2022-01-01')], self.profiles), [])

    def test_mk94s_rows_match_the_mk94s_profile_only(self):
        # Recall 5635: Suzuki MK94S built in December 2024; the Mazda MM94S rows are not profiled.
        mk94s = {**self.row('5AA-MK94S', '2024-12-02', '2024-12-27'), 'maker': 'スズキ'}
        self.assertEqual([(h['profile'], h['overlap']) for h in rw.match_profiles([mk94s], self.profiles)],
                         [('spacia-mk94s', True)])
        later = rw.match_profiles([{**self.row('5AA-MK94S', '2025-03-01', '2025-03-31'), 'maker': 'スズキ'}], self.profiles)
        self.assertEqual([(h['profile'], h['overlap']) for h in later], [('spacia-mk94s', False)])
        flair = {**self.row('5AA-MM94S', '2024-12-04', '2025-01-08'), 'maker': 'マツダ'}
        self.assertEqual(rw.match_profiles([flair], self.profiles), [])

    def test_spacia_5491_rows_match_suzuki_profiles_only(self):
        # Recall 5491: Suzuki MK54S/MK94S built 2024-02-21 to 2024-02-23; the Mazda MM54S/MM94S rows are not profiled.
        suzuki = lambda code: {**self.row(code, '2024-02-21', '2024-02-23'), 'maker': 'スズキ'}
        mazda = lambda code: {**self.row(code, '2024-02-21', '2024-02-23'), 'maker': 'マツダ'}
        hits = rw.match_profiles([suzuki('4AA-MK54S'), suzuki('5AA-MK94S')], self.profiles)
        self.assertEqual([(h['profile'], h['overlap']) for h in hits], [('spacia-mk54s', True), ('spacia-mk94s', True)])
        self.assertEqual(rw.match_profiles([mazda('4AA-MM54S'), mazda('5AA-MM94S')], self.profiles), [])
        self.assertIn('suzuki-spacia-mk54s-mk94s-360-monitor-software',
                      rw.indexed_campaigns(rw.repo_index())['5491'])

    def test_honda_5613_rows_match_nbox_generations_and_nwgn(self):
        # Recall 5613: JF3 to 2023-09, JF5/JF6 2023-09 to 2024-11, JH3 to 2024-11; N-VAN/N-ONE are not profiled.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('6BA-JF3', '2020-12-04', '2023-09-19'), honda('6BA-JF5', '2023-09-12', '2024-11-12'),
                honda('6BA-JF6', '2023-09-12', '2024-11-14'), honda('6BA-JH3', '2022-08-31', '2024-11-14')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('nbox', 'JF3', True), ('nbox-jf5', 'JF5', True), ('nbox-jf5', 'JF6', True),
                          ('nwgn-jh', 'JH3', True)])
        later = rw.match_profiles([honda('6BA-JF5', '2025-06-01', '2025-12-31')], self.profiles)
        self.assertEqual([(h['profile'], h['overlap']) for h in later], [('nbox-jf5', False)])
        others = [honda('5BD-JJ1', '2021-06-04', '2024-03-27'), honda('6BA-JG3', '2022-08-24', '2024-11-11')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])

    def test_honda_5823_rows_match_the_six_fuel_pump_profiles(self):
        # Recall 5823 (redo of earlier fuel-pump recall work): the JH2 rows (2018-02 to 2019-04) now fall
        # inside the N-WGN profile; Shuttle, Odyssey and Civic rows are not profiled.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('DBA-JF3', '2017-07-27', '2019-09-30'), honda('DAA-GP5', '2017-07-18', '2019-06-28'),
                honda('DAA-GB7', '2017-07-12', '2019-09-03'), honda('DBA-JH2', '2018-02-08', '2019-04-24'),
                honda('DAA-RU3', '2018-01-31', '2019-08-05'), honda('6AA-RP5', '2017-09-06', '2019-07-15')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('fit-gk-gp', 'GP5', True), ('freed-gb', 'GB7', True), ('nbox', 'JF3', True),
                          ('nwgn-jh', 'JH2', True), ('stepwgn-rp', 'RP5', True), ('vezel-ru', 'RU3', True)])
        others = [honda('DBA-GK8', '2017-11-03', '2018-05-25'), honda('DBA-RC1', '2017-11-09', '2019-08-21'),
                  honda('DBA-FC1', '2018-03-09', '2018-07-11')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['5823'], ['honda-fuel-pump-recall-rework'])

    def test_honda_5667_rows_match_only_the_jf4_and_jh4_profiles(self):
        # Recall 5667 (wrong packing fitted during fuel-pump recall work): N-BOX JF4 and N-WGN JH4 rows
        # match; the Odyssey, Jade and N-VAN rows are not profiled.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('DBA-JF4', '2017-07-28', '2019-09-26'), honda('6BA-JF4', '2019-10-03', '2020-02-11'),
                honda('6BA-JH4', '2019-07-04', '2020-02-25')]
        # The DBA-JF4 and 6BA-JF4 rows give one N-BOX JF4 hit.
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('nbox', 'JF4', True), ('nwgn-jh', 'JH4', True)])
        others = [honda('6AA-RC4', '2017-10-23', '2019-08-26'), honda('DBA-RC1', '2017-11-27', '2019-08-19'),
                  honda('DAA-FR4', '2018-04-20', '2019-08-09'), honda('HBD-JJ2', '2018-06-15', '2020-01-13')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['5667'], ['honda-fuel-pump-wrong-packing'])

    def test_subaru_5434_rows_match_only_the_brz_and_86_profiles(self):
        # Recall 5434 (low-pressure fuel pump), filed by Subaru: the BRZ rows are Subaru's and the
        # 86 rows Toyota's; the XV, Impreza, Forester, Levorg, Legacy and WRX rows are not profiled.
        maker = lambda name: lambda code, start, end: {**self.row(code, start, end), 'maker': name}
        subaru, toyota = maker('スバル'), maker('トヨタ')
        rows = [subaru('DBA-ZC6', '2017-07-10', '2019-04-02'), subaru('４ＢＡ－ＺＣ６', '2019-04-03', '2019-08-07'),
                toyota('DBA-ZN6', '2017-07-10', '2019-04-02'), toyota('4BA-ZN6', '2019-04-03', '2019-08-09')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('86', 'ZN6', True), ('brz', 'ZC6', True)])
        # The BRZ cars that may have an affected replacement pump fall inside the BRZ window; the 86
        # has no row for 2014-2016 builds, so such a row would be outside both of its windows.
        self.assertTrue(rw.match_profiles([subaru('DBA-ZC6', '2012-03-13', '2017-06-19')], self.profiles)[0]['overlap'])
        self.assertFalse(rw.match_profiles([toyota('DBA-ZN6', '2014-01-01', '2016-12-31')], self.profiles)[0]['overlap'])
        others = [subaru('DBA-GT7', '2017-07-05', '2019-07-31'), subaru('5AA-GTE', '2018-09-12', '2019-07-31'),
                  subaru('5BA-SK9', '2018-07-03', '2019-08-01'), subaru('DBA-SJG', '2017-07-07', '2018-04-20'),
                  subaru('DBA-GK3', '2017-07-13', '2019-07-31'), subaru('DBA-VM4', '2017-07-12', '2020-01-08'),
                  subaru('DBA-BS9', '2017-07-12', '2019-08-07'), subaru('DBA-VAG', '2017-07-07', '2019-08-08')]
        # Subaru's GK3 Impreza row must not reach the Honda Fit GK3 profile.
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['5434'], ['subaru-low-pressure-fuel-pump'])

    def test_same_code_from_another_maker_is_not_a_match(self):
        subaru_gk3 = {**self.row('5AA-GK3', '2018-01-01', '2020-01-01'), 'maker': 'スバル'}
        self.assertEqual(rw.match_profiles([subaru_gk3], self.profiles), [])
        honda_gk3 = {**self.row('DAA-GK3', '2018-01-01', '2020-01-01'), 'maker': 'ﾎﾝﾀﾞ'}
        self.assertEqual([h['profile'] for h in rw.match_profiles([honda_gk3], self.profiles)], ['fit-gk-gp'])
        # Maker column blank: fall back to the filer named in the notice header.
        self.assertEqual(rw.match_profiles([self.row('5AA-GK3', '2018-01-01', '2020-01-01')], self.profiles, '株式会社ＳＵＢＡＲＵ'), [])
        # BRZ and 86 share ZC6/ZN6 lineage but are separate profiles by make.
        brz = {**self.row('DBA-ZC6', '2016-01-01', '2016-12-31'), 'maker': 'スバル'}
        self.assertEqual([h['profile'] for h in rw.match_profiles([brz], self.profiles)], ['brz'])

    def test_priority(self):
        campaigns = rw.indexed_campaigns(rw.repo_index())
        self.assertIn('nissan-epower-blowby-hose', campaigns['5350'])
        hit = {'kind': 'recall', 'matches': [{'overlap': True}], 'indexed_as': []}
        self.assertEqual(rw.priority(hit), 'profile')
        self.assertIsNone(rw.priority({**hit, 'indexed_as': ['x']}))
        self.assertEqual(rw.priority({'kind': 'correction', 'matches': [], 'indexed_as': ['x']}), 'correction')


class Publishing(unittest.TestCase):
    def notice(self, i, matched):
        return {'id': f'jidosha08_hh_{i:06d}', 'url': 'https://www.mlit.go.jp/x', 'title': f'notice {i}', 'kind': 'recall',
                'number': str(5000 + i), 'date': '2026-11-20', 'rows': [], 'list_pdf': None,
                'matches': [{'profile': 'nbox', 'code': 'JF3', 'profile_years': [2017, 2023], 'overlap': True}] if matched else [],
                'indexed_as': []}

    def test_dry_run_caps_issues_and_lists_the_rest(self):
        result = {'since': '2026-11-01', 'notices': [self.notice(i, i < 4) for i in range(6)]}
        actions = rw.publish_scan(result, 'owner/repo', dry_run=True, max_issues=3)
        self.assertEqual(sum(a.startswith('issue:') for a in actions), 3)
        self.assertIn('digest comment: 2 notice(s), 1 over the issue limit', actions)


class Facts(unittest.TestCase):
    def test_facts_ignore_layout(self):
        a = rw.facts('<p>DAA-HE12 平成28年8月25日～令和2年10月6日</p><p>289,827台</p>')
        b = rw.facts('DAA-HE12\n2016/8/25 ～ 2020/10/6\n 289,827 台 ')
        self.assertEqual(a, b)
        self.assertIn('count:289827', a)

    def test_write_keeps_facts_of_unreachable_sources(self):
        stored = {'https://a.example/1': {'entries': ['old-id'], 'digest': 'd1', 'facts': ['count:1']},
                  'https://a.example/2': {'entries': ['x'], 'digest': 'd2', 'facts': ['count:2']},
                  'https://a.example/gone': {'entries': ['y'], 'digest': 'd3', 'facts': ['count:3']}}
        result = {'sources': [
            {'url': 'https://a.example/1', 'entries': ['new-id'], 'status': 'error', 'error': 'RuntimeError: timeout'},
            {'url': 'https://a.example/2', 'entries': ['x'], 'status': 'changed', 'digest': 'd4', 'facts': ['count:4']},
            {'url': 'https://a.example/3', 'entries': ['z'], 'status': 'error', 'error': 'RuntimeError: 404'},
        ], 'stale': []}
        out = rw.facts_file(result, stored)
        self.assertEqual(out['https://a.example/1'], {'entries': ['new-id'], 'digest': 'd1', 'facts': ['count:1']})
        self.assertEqual(out['https://a.example/2']['facts'], ['count:4'])
        self.assertNotIn('https://a.example/3', out)  # never read: nothing to keep
        self.assertNotIn('https://a.example/gone', out)  # no longer a source of a reviewed entry

    def test_sources_without_stored_facts_are_reported(self):
        result = {'generated': '2026-11-29T00:00:00+00:00', 'stale': [], 'sources': [
            {'url': 'https://a.example/1', 'entries': ['e1'], 'status': 'same', 'facts': []},
            {'url': 'https://a.example/new', 'entries': ['e2'], 'status': 'new', 'facts': ['count:5']}]}
        self.assertIn('https://a.example/new — entries: e2', rw.sources_report(result))
        self.assertEqual(rw.publish_sources(result, 'owner/repo', dry_run=True),
                         ['sources issue: 0 changed, 1 without stored facts, 0 stale'])
        quiet = {**result, 'sources': result['sources'][:1]}
        self.assertEqual(rw.publish_sources(quiet, 'owner/repo', dry_run=True), [])

    def test_facts_to_store_match_what_write_would_store(self):
        read = lambda url, status, *facts: {'url': url, 'entries': ['e1'], 'status': status, 'digest': 'd', 'facts': list(facts)}
        result = {'generated': 'now', 'stale': [], 'sources': [
            read('https://a.example/new', 'new', 'count:10', 'date:2026-01-02'),
            read('https://a.example/changed', 'changed', 'count:12'),
            read('https://a.example/same', 'same', 'count:9'),
            {'url': 'https://a.example/down', 'entries': ['e1'], 'status': 'error', 'error': 'HTTPError: 503'}]}
        printed = json.loads(rw.facts_to_store(result).split('```json\n')[1].split('\n```')[0])
        written = rw.facts_file(result)
        self.assertEqual(sorted(printed), ['https://a.example/changed', 'https://a.example/new'])
        self.assertEqual(printed, {url: written[url] for url in printed})
        # The issue text stays short: it lists the sources, not their facts.
        self.assertNotIn('count:10', rw.sources_report(result))
        self.assertEqual(rw.facts_to_store({'sources': result['sources'][2:]}), '')

    def test_listing_pages_only_checked_for_availability(self):
        self.assertTrue(rw.listing_page('https://www.nissan.co.jp/RECALL/'))
        self.assertFalse(rw.listing_page('https://www.nissan.co.jp/RECALL/DATA/report5350.html'))
        self.assertFalse(rw.listing_page('https://www.suzuki.co.jp/recall/car/2026/0709/'))


@unittest.skipUnless(any(FIXTURES.glob('*.json')), 'no PDF fixtures')
class NoticeFixtures(unittest.TestCase):
    """Fixtures are pdfplumber output of real MLIT notice tables (see docs/recall-watch.md)."""

    def load(self, name):
        data = json.loads((FIXTURES / name).read_text(encoding='utf-8'))
        return data, rw.parse_notice_pdf(data['text'], data['tables'])

    def test_fixtures_match_expected(self):
        for path in sorted(FIXTURES.glob('*.json')):
            data, parsed = self.load(path.name)
            expected = data['expected']
            with self.subTest(path.name):
                for key in ('number', 'defects', 'total', 'count_check'):
                    self.assertEqual(parsed.get(key), expected[key], key)
                self.assertEqual(len(parsed['rows']), expected['row_count'])
                self.assertEqual(sorted({r['code'] for r in parsed['rows']}), expected['codes'])
                if 'rows' in expected:
                    got = [[r['code'], r['start'], r['end'], r['count']] for r in parsed['rows']]
                    self.assertEqual(got, expected['rows'])

    def test_conditions_survive_in_notes(self):
        _, nissan = self.load('mlit-5352-001705894.json')
        notes = {r['code']: r['note'] for r in nissan['rows']}
        self.assertEqual(notes['HE12'], 'インテリジェントクルーズコントロール付車')
        self.assertEqual(notes['SNE12'], notes['HE12'])  # merged cell carried to the next row
        self.assertEqual(notes['E13'], 'プロパイロット付車')
        _, toyota = self.load('mlit-5416-001709337.json')
        self.assertEqual(toyota['defects_text'], '(1)32件(2)4件')
        self.assertEqual(toyota['defects'], 36)
        self.assertEqual([r['note'] for r in toyota['rows']][:2], ['(1)、(2)', '(1)'])

    def test_other_makers_rows_are_kept(self):
        _, suzuki = self.load('mlit-5843-002010778.json')
        self.assertEqual({r['name'] for r in suzuki['rows']}, {'スペーシア', 'ハスラー', 'フレアワゴン', 'フレアクロスオーバー'})
        self.assertEqual(suzuki['total'], 500459)

    def test_split_rows_and_wrapped_names(self):
        _, xtrail = self.load('mlit-5714-001909203.json')
        self.assertEqual([(r['code'], r['name'], r['chassis'][0], r['count']) for r in xtrail['rows']],
                         [('T33', 'エクストレイル', 'T33-000202', 774), ('SNT33', 'エクストレイル', 'SNT33-000248', 8423)])
        _, caravan = self.load('mlit-720-002021182.json')
        self.assertEqual(caravan['rows'][0]['note'], '4N16エンジン搭載車')
        self.assertEqual({r['maker'] for r in caravan['rows']}, {'ニッサン', 'いすゞ'})
        self.assertEqual(caravan['accidents'], '有(物損:4件)')

    def test_several_vehicle_lists_in_one_pdf(self):
        _, subaru = self.load('mlit-5910-002047589.json')
        self.assertEqual(subaru['totals'], [178007, 1651])
        by_list = {}
        for r in subaru['rows']:
            by_list[r['list']] = by_list.get(r['list'], 0) + r['count']
        self.assertEqual(by_list, {0: 178007, 1: 1651})
        # Subaru's GK/GT codes must not be read as Honda Fit GK3/GK6.
        self.assertEqual(rw.match_profiles(subaru['rows'], rw.repo_profiles(), subaru.get('maker', '')), [])

    def test_profile_matches_from_real_tables(self):
        profiles = rw.repo_profiles()
        _, honda = self.load('mlit-5423-001748521.json')
        hits = {h['profile'] for h in rw.match_profiles(honda['rows'], profiles, honda.get('maker', '')) if h['overlap']}
        self.assertTrue({'nbox', 'fit-gk-gp', 'freed-gb', 'vezel-ru', 'nwgn-jh', 'stepwgn-rp'} <= hits, hits)
        _, suzuki = self.load('mlit-5843-002010778.json')
        hits = {h['profile'] for h in rw.match_profiles(suzuki['rows'], profiles) if h['overlap']}
        self.assertEqual(hits, {'spacia-mk53s', 'spacia-mk54s', 'spacia-base-mk33v', 'hustler-mr52s'})


if __name__ == '__main__':
    unittest.main()
