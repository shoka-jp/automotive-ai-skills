"""Offline tests for scripts/recall_watch.py (no network)."""
import contextlib
import datetime as dt
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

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

    def test_honda_5927_rows_match_the_2026_ranges(self):
        # Recall 5927 (rear axle beam, four-wheel drive, 2026 builds): JF6 and JH4 rows match; N-ONE is not profiled.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('6BA-JF6', '2026-02-27', '2026-06-12'), honda('5BA-JH4', '2026-03-02', '2026-06-09')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('nbox-jf5', 'JF6', True), ('nwgn-jh', 'JH4', True)])
        self.assertEqual(rw.match_profiles([honda('5BA-JG4', '2026-02-27', '2026-06-08')], self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['5927'], ['honda-n-series-rear-axle-beam'])

    def test_5912_rows_match_the_profile_of_their_own_maker(self):
        # Recall 5912 was filed by Mitsubishi for its own eK Wagon and for the Nissan Dayz.
        row = lambda maker, code, start, end: {**self.row(code, start, end), 'maker': maker}
        rows = [row('三菱', '5BA-B33W', '2019-03-13', '2024-10-28'), row('三菱', '5BA-B36W', '2019-03-14', '2024-10-25'),
                row('日産', '5BA-B43W', '2019-03-13', '2024-10-28'), row('日産', '5BA-B46W', '2019-03-13', '2024-10-28')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles, '三菱自動車工業株式会社')],
                         [('dayz-b43w', 'B43W', True), ('dayz-b43w', 'B46W', True),
                          ('ek-wagon-b33w', 'B33W', True), ('ek-wagon-b33w', 'B36W', True)])
        self.assertEqual(rw.match_profiles([row('三菱', '5BA-B43W', '2020-01-01', '2020-12-31')], self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['5912'], ['mitsubishi-ek-nissan-dayz-alternator-pulley'])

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
                'matches': [{'profile': 'nbox', 'label': 'Honda N-BOX JF3/JF4', 'code': 'JF3', 'profile_years': [[2017, 2023]],
                             'notice_years': [[2019, 2019]], 'overlap': True}] if matched else [],
                'indexed_as': []}

    def test_dry_run_caps_issues_and_lists_the_rest(self):
        result = {'since': '2026-11-01', 'notices': [self.notice(i, i < 4) for i in range(6)]}
        actions = rw.publish_scan(result, 'owner/repo', dry_run=True, max_issues=3)
        self.assertEqual(sum(a.startswith('issue:') for a in actions), 3)
        self.assertIn('digest comment: 2 notice(s), 1 over the issue limit', actions)


class FakeGitHub:
    """Stands in for the gh command: keeps the issues and comments that a run creates.
    With late_list, the issue list does not show new issues yet, as GitHub's does for a moment."""

    def __init__(self, late_list=False):
        self.issues, self.comments, self.late_list = [], [], late_list

    def __call__(self, *args, stdin=None):
        if args[:2] == ('issue', 'list'):
            return json.dumps([] if self.late_list else self.issues)
        if args[0] == 'api':
            return json.dumps([{'body': body} for body in self.comments])
        if args[:2] == ('issue', 'create'):
            self.issues.append({'number': len(self.issues) + 1, 'title': args[args.index('--title') + 1], 'body': stdin, 'state': 'OPEN'})
            return f'https://github.com/owner/repo/issues/{len(self.issues)}\n'
        if args[:2] == ('issue', 'comment'):
            number = int(args[2].rsplit('/')[-1])  # gh accepts a number or a URL
            assert self.issues[number - 1]['title'] == rw.DIGEST_TITLE, args
            self.comments.append(stdin)
            return ''
        raise AssertionError(f'unexpected gh call: {args}')

    def own_issues(self):
        return [i for i in self.issues if i['title'] != rw.DIGEST_TITLE]

    def markers(self):
        return [m for body in [i['body'] for i in self.issues] + self.comments for m in rw.MARKER_RE.findall(body)]


def parts(text):
    """{heading: text below it} of a run report or digest comment, in order."""
    return dict(part.split('\n', 1) for part in ('\n' + text).split('\n## ')[1:])


class OtherProductionYears(unittest.TestCase):
    """A notice can list a reviewed model code only for cars built outside the profile's years.
    MLIT notice 5927 did, and was overlooked in the digest of 2026-12-14.

    The profiles are defined here, so extending the real ones does not change these tests."""

    PROFILES = [
        {'id': 'nbox-jf5', 'label': {'en': 'Honda N-BOX JF5/JF6'}, 'variants': [
            {'code': 'JF5', 'years': [2023, 2024]}, {'code': 'JF6', 'years': [2023, 2024]}]},
        {'id': 'nwgn-jh', 'label': {'en': 'Honda N-WGN JH1–JH4'}, 'variants': [
            {'code': 'JH1', 'years': [2017, 2019]}, {'code': 'JH2', 'years': [2017, 2019]},
            {'code': 'JH3', 'years': [2019, 2024]}, {'code': 'JH4', 'years': [2019, 2024]}]},
        {'id': 'fit-gk-gp', 'label': {'en': 'Honda Fit GK3–GK6 / GP5–GP6'}, 'variants': [{'code': 'GK3', 'years': [2017, 2019]}]},
        {'id': '86', 'label': {'en': 'Toyota 86 ZN6'}, 'variants': [
            {'code': 'ZN6', 'years': [2012, 2013]}, {'code': 'ZN6', 'years': [2017, 2019]}]},
    ]
    DECIDE = 'To decide (1): reviewed model code, other production years'
    NO_MATCH = 'New MLIT notices since 2026-11-30 with no reviewed-profile match (largest first)'
    COVERED = 'Already covered by an entry, nothing to decide'

    def rows(self, *listed):
        return [{'maker': maker, 'type': t, 'types': [t], 'code': rw.code_of(t), 'name': '', 'chassis': None,
                 'start': start, 'end': end, 'count': 100, 'note': '', 'list': 0} for maker, t, start, end in listed]

    def notice(self, number, *listed, profiles=None, **fields):
        """A notice as publish reads it: matched, written to scan.json and read back."""
        rows = self.rows(*listed)
        return json.loads(json.dumps({
            'id': f'jidosha08_hh_{number:06d}', 'url': f'https://www.mlit.go.jp/{number}', 'list_pdf': None, 'title': f'notice {number}',
            'kind': 'recall', 'number': str(number), 'date': '2026-12-10', 'rows': rows, 'indexed_as': [],
            'matches': rw.match_profiles(rows, profiles or self.PROFILES), **fields}))

    def notice_5927(self, **fields):
        # Filed 2026-12-10: 11,085 Honda cars with the codes JF6, JG4 and JH4, built 2026-02 to 2026-06.
        # The type prefix and the days are placeholders. JG4 (N-ONE) has no profile.
        listed = [('ホンダ', f'6BA-{code}', '2026-02-01', '2026-06-30') for code in ('JF6', 'JG4', 'JH4')]
        return self.notice(5927, *listed, **{'title': 'リコールの届出について(ホンダ N-BOX 他)', 'total': 11085, **fields})

    def publish(self, *notices, github=None, **options):
        github = github or FakeGitHub()
        with mock.patch.object(rw, 'gh', github):
            rw.publish_scan({'since': '2026-11-30', 'notices': list(notices)}, 'owner/repo', dry_run=False, **options)
        return github

    def test_notice_5927_is_put_up_for_a_decision(self):
        n = self.notice_5927()
        self.assertEqual([(m['profile'], m['code'], m['notice_years'], m['profile_years'], m['overlap']) for m in n['matches']],
                         [('nbox-jf5', 'JF6', [[2026, 2026]], [[2023, 2024]], False),
                          ('nwgn-jh', 'JH4', [[2026, 2026]], [[2019, 2024]], False)])
        github = self.publish(self.notice(5920, ('マツダ', 'ABA-SE3P', '2006-01-01', '2012-06-30'), total=65407), n)
        self.assertEqual(github.own_issues(), [])
        digest = parts(github.comments[0])
        self.assertEqual(list(digest), [self.DECIDE, self.NO_MATCH])  # the decision comes first, although 5920 is larger
        self.assertTrue(github.comments[0].startswith('## ' + self.DECIDE))
        self.assertIn('**5927**', digest[self.DECIDE])
        self.assertIn('Honda N-BOX JF5/JF6 — **JF6** built 2026, our data covers only 2023–2024 (profile `nbox-jf5`)', digest[self.DECIDE])
        self.assertIn('Honda N-WGN JH1–JH4 — **JH4** built 2026, our data covers only 2019–2024 (profile `nwgn-jh`)', digest[self.DECIDE])
        self.assertNotIn('5927', digest[self.NO_MATCH])
        self.assertIn('**5920**', digest[self.NO_MATCH])

    def test_run_report_shows_the_decision_first_too(self):
        result = {'since': '2026-11-30', 'generated': 'now', 'notices': [self.notice(5920, total=65407), self.notice_5927()]}
        report = parts(rw.scan_report(result))
        self.assertEqual(list(report), [self.DECIDE, self.NO_MATCH])
        self.assertIn('**JH4** built 2026, our data covers only 2019–2024', report[self.DECIDE])
        self.assertNotIn('5927', report[self.NO_MATCH])

    def test_each_notice_is_reported_once(self):
        notices = [self.notice(5920, total=65407), self.notice_5927(), self.notice(5613, ('ホンダ', '6BA-JF5', '2023-09-12', '2024-11-12'))]
        github = self.publish(*notices)
        self.assertEqual(sorted(github.markers()), sorted(n['id'] for n in notices))
        self.publish(*notices, github=github)  # next week's run still sees these notices
        self.assertEqual((len(github.comments), len(github.own_issues())), (1, 1))

    def test_first_digest_does_not_wait_for_the_issue_list(self):
        # On 2026-11-30 the digest issue was created, was not in the issue list yet, and the run stopped without its digest.
        github = self.publish(self.notice(5613, ('ホンダ', '6BA-JF5', '2023-09-12', '2024-11-12')), self.notice_5927(),
                              github=FakeGitHub(late_list=True))
        self.assertEqual([i['title'] for i in github.issues][1:], [rw.DIGEST_TITLE])
        self.assertEqual(list(parts(github.comments[0])), [self.DECIDE])

    def test_an_overlapping_match_still_gets_its_own_issue(self):
        profiles = [{**self.PROFILES[0], 'variants': [*self.PROFILES[0]['variants'], {'code': 'JF6', 'years': [2026, 2026]}]},
                    self.PROFILES[1]]
        github = self.publish(self.notice_5927(profiles=profiles))
        self.assertEqual(github.comments, [])
        [issue] = github.own_issues()
        self.assertTrue(issue['title'].endswith('— nbox-jf5'), issue['title'])
        self.assertIn('**JF6** built 2026, our data covers 2023–2024, 2026 (profile `nbox-jf5`)', issue['body'])
        # JH4 has no overlap: the issue must not let it pass unnoticed.
        self.assertIn('**JH4** built 2026, our data covers only 2019–2024 (profile `nwgn-jh`)', issue['body'])
        self.assertIn('- [ ] Other production years than the profile: decide whether to extend nwgn-jh (JH4).', issue['body'])

    def test_a_code_with_several_year_ranges(self):
        match = lambda *periods: rw.match_profiles(self.rows(*(('トヨタ', 'DBA-ZN6', *p) for p in periods)), self.PROFILES)
        [between] = match(('2014-01-01', '2016-12-31'))
        self.assertEqual((between['overlap'], between['profile_years'], between['rows']), (False, [[2012, 2013], [2017, 2019]], 1))
        for period in (('2013-01-01', '2013-03-31'), ('2018-01-01', '2018-12-31')):  # one range is enough, first or last
            self.assertTrue(match(period)[0]['overlap'], period)
        # The years of the notice are not merged into one range that would seem to overlap.
        [around] = match(('2010-01-01', '2010-12-31'), ('2011-01-01', '2011-06-30'), ('2021-01-01', '2021-12-31'))
        self.assertEqual((around['overlap'], around['notice_years'], around['rows']), (False, [[2010, 2011], [2021, 2021]], 3))
        self.assertEqual(rw.match_lines([around]),
                         ['Toyota 86 ZN6 — **ZN6** built 2010–2011, 2021, our data covers only 2012–2013, 2017–2019 (profile `86`)'])

    def test_codes_with_the_same_years_share_a_line(self):
        codes = [('ホンダ', f'6BA-{code}', '2026-02-01', '2026-06-30') for code in ('JF5', 'JF6', 'JH2', 'JH3', 'JH4')]
        self.assertEqual([line.split(' (profile')[0] for line in rw.match_lines(self.notice(5999, *codes)['matches'])],
                         ['Honda N-BOX JF5/JF6 — **JF5, JF6** built 2026, our data covers only 2023–2024',
                          'Honda N-WGN JH1–JH4 — **JH2** built 2026, our data covers only 2017–2019',
                          'Honda N-WGN JH1–JH4 — **JH3, JH4** built 2026, our data covers only 2019–2024'])

    def test_an_indexed_notice_needs_no_decision(self):
        old = self.notice(5613, ('ホンダ', '6BA-JF5', '2023-09-12', '2024-11-12'), indexed_as=['honda-n-series-egr-pipe'])
        github = self.publish(self.notice_5927(indexed_as=['new-entry']), old, self.notice(5920))
        self.assertEqual(github.own_issues(), [])
        digest = parts(github.comments[0])
        self.assertEqual(list(digest), [self.NO_MATCH, self.COVERED])
        self.assertNotRegex(digest[self.NO_MATCH], '5927|5613')
        self.assertRegex(digest[self.COVERED], r'(?s)\*\*5927\*\*.*\n  - entry: new-entry\n.*\*\*5613\*\*.*\n  - entry: honda-n-series-egr-pipe\n')
        self.assertEqual(len(github.markers()), 3)

    def test_another_makers_code_needs_no_decision(self):
        # GK3 is a Honda Fit and a Subaru Impreza; a Honda built in the same year is up for a decision.
        github = self.publish(self.notice(5910, ('スバル', '5AA-GK3', '2022-01-01', '2022-12-31')))
        self.assertEqual(list(parts(github.comments[0])), [self.NO_MATCH])
        github = self.publish(self.notice(5911, ('ホンダ', '5AA-GK3', '2022-01-01', '2022-12-31')))
        self.assertEqual(list(parts(github.comments[0])), [self.DECIDE])

    def test_corrections(self):
        indexed = self.notice_5927(kind='correction', indexed_as=['some-entry'])
        [issue] = self.publish(indexed).own_issues()
        self.assertTrue(issue['title'].endswith('— correction to some-entry'), issue['title'])
        self.assertIn('decide whether to extend nbox-jf5 (JF6), nwgn-jh (JH4).', issue['body'])
        over_the_limit = self.publish(indexed, max_issues=0)
        self.assertEqual(over_the_limit.own_issues(), [])
        [(heading, text)] = parts(over_the_limit.comments[0]).items()
        self.assertEqual(heading, 'Needs review (1): no issue opened, limit of 0 per run reached')
        self.assertIn('\n  - correction to an indexed notice: some-entry\n', text)
        not_indexed = self.publish(self.notice_5927(kind='correction'))
        self.assertEqual(list(parts(not_indexed.comments[0])), [self.DECIDE])

    def test_a_long_digest_keeps_the_decisions_and_loses_nothing(self):
        # A dry run over 2024-2026 read 743 notices.
        built = ('2023-10-01', '2023-12-31')
        matched = [self.notice(100 + i, ('ホンダ', '6BA-JF5', *built)) for i in range(12)]
        plain = [self.notice(1000 + i, total=i + 1, title='リコールの届出について' * 8) for i in range(730)]
        notices = plain + matched + [self.notice_5927()]
        github = self.publish(*notices)
        self.assertEqual(len(github.own_issues()), 10)
        [comment] = github.comments
        self.assertLess(len(comment), 65536)
        digest = parts(comment)
        self.assertEqual(list(digest), ['Needs review (2): no issue opened, limit of 10 per run reached', self.DECIDE, self.NO_MATCH])
        self.assertIn('**JH4** built 2026, our data covers only 2019–2024', digest[self.DECIDE])
        shown = rw.MARKER_RE.findall(comment)
        self.assertEqual(shown[:4], [matched[10]['id'], matched[11]['id'], 'jidosha08_hh_005927', plain[-1]['id']])  # largest first
        self.assertEqual(shown[3:], [n['id'] for n in reversed(plain)][:len(shown) - 3])
        self.assertIn(f'… {len(notices) - 10 - len(shown)} more notice(s) did not fit', comment)
        # What was not shown is not marked as reported, so repeating the run lists it, each notice once.
        while len(github.markers()) < len(notices):
            before = len(github.markers())
            self.publish(*notices, github=github)
            self.assertGreater(len(github.markers()), before)
        self.assertEqual(sorted(github.markers()), sorted(n['id'] for n in notices))
        self.assertNotIn('did not fit', github.comments[-1])

    def test_a_long_digest_is_cut_at_its_end(self):
        # A smaller notice that would still fit must not take the place of a larger one that does not.
        notices = [self.notice(1, total=3), self.notice(2, total=2, title='long ' * 100), self.notice(3, total=1)]
        with mock.patch.object(rw, 'COMMENT_LIMIT', 500):
            comment, left_out = rw.digest_comment(notices, '2026-11-30', max_issues=10)
        self.assertEqual((rw.MARKER_RE.findall(comment), left_out), ([notices[0]['id']], 2))

    def test_largest_first_counts_the_rows_when_no_total_is_stated(self):
        # On 2026-12-14 a notice of 4,660 vehicles without a stated total was listed last.
        rows = [('BYD', 'ZAA-X1', '2024-01-01', '2024-12-31')] * 3
        github = self.publish(self.notice(1, total=235), self.notice(2, *rows), self.notice(3, total=301))
        self.assertEqual(rw.MARKER_RE.findall(github.comments[0]), [f'jidosha08_hh_{i:06d}' for i in (3, 2, 1)])

    def test_dry_run_names_the_decisions_and_touches_nothing(self):
        result = {'since': '2026-11-30', 'notices': [self.notice(5920), self.notice_5927()]}
        with tempfile.TemporaryDirectory() as out, mock.patch.object(rw, 'gh', side_effect=AssertionError('GitHub was called')), \
                contextlib.redirect_stdout(io.StringIO()) as printed:
            (Path(out) / 'scan.json').write_text(json.dumps(result), encoding='utf-8')
            self.assertEqual(rw.main(['publish', '--repo', 'owner/repo', '--out', out, '--dry-run']), 0)
        self.assertEqual(printed.getvalue().splitlines(), [
            'digest comment: 2 notice(s), 0 over the issue limit',
            'to decide: MLIT 5927: リコールの届出について(ホンダ N-BOX 他) — nbox-jf5 (JF6), nwgn-jh (JH4)'])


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
