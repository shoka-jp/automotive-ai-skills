"""Offline tests for scripts/recall_watch.py (no network)."""
import contextlib
import datetime as dt
import io
import json
import socket
import sys
import tempfile
import unittest
import urllib.error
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

    def test_4735_and_4956_rows_match_the_profile_of_their_own_maker(self):
        # Both notices list the same 20 types. Four of them have a profile; one entry covers both notices.
        row = lambda maker, code, start, end: {**self.row(code, start, end), 'maker': maker}
        for last in ('2020-03-27', '2020-12-22'):  # 4735, 4956
            rows = [row('三菱', '5BA-B33W', '2019-03-13', last), row('三菱', '5BA-B36W', '2019-03-14', last),
                    row('日産', '5BA-B43W', '2019-03-13', last), row('日産', '5BA-B46W', '2019-03-13', last)]
            self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                             [('dayz-b43w', 'B43W', True), ('dayz-b43w', 'B46W', True),
                              ('ek-wagon-b33w', 'B33W', True), ('ek-wagon-b33w', 'B36W', True)])
        others = [row('三菱', '5AA-B34W', '2019-03-13', '2020-12-22'), row('三菱', '4AA-B35A', '2020-03-02', '2021-03-18'),
                  row('日産', '5AA-B44W', '2019-03-13', '2020-12-23'), row('日産', '4AA-B45A', '2020-03-02', '2021-03-19')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        for number in ('4735', '4956'):
            self.assertEqual(rw.indexed_campaigns(rw.repo_index())[number], ['mitsubishi-ek-nissan-dayz-brake-booster-vacuum'])

    def test_toyota_4327_rows_match_the_prius_profile_only(self):
        # Recall 4327 (engine-bay wiring): the Prius PHV (ZVW52) and the C-HR (ZYX10) are not profiled.
        toyota = lambda code, start, end: {**self.row(code, start, end), 'maker': 'トヨタ'}
        rows = [toyota('DAA-ZVW50', '2015-10-26', '2018-05-15'), toyota('DAA-ZVW51', '2015-10-26', '2018-05-16'),
                toyota('DAA-ZVW51', '2015-10-26', '2018-05-14'), toyota('DAA-ZVW55', '2015-10-26', '2018-05-15')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('prius-50', 'ZVW50', True), ('prius-50', 'ZVW51', True), ('prius-50', 'ZVW55', True)])
        # Builds after the last row are outside the profile, so a recall for them is listed for a decision.
        self.assertFalse(rw.match_profiles([toyota('DAA-ZVW51', '2019-01-07', '2019-12-20')], self.profiles)[0]['overlap'])
        others = [toyota('DLA-ZVW52', '2016-08-31', '2018-05-15'), toyota('DAA-ZYX10', '2016-11-08', '2018-05-14')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4327'], ['toyota-prius-zvw50-engine-wiring'])

    def test_nissan_3803_rows_match_the_serena_c26_profile_only(self):
        # Recall 3803 (gas stays of the back door), all eight Serena rows; the other models are not profiled.
        nissan = lambda code, start, end: {**self.row(code, start, end), 'maker': '日産'}
        rows = [nissan('DAA-HFC26', '2012-07-04', '2016-01-06'), nissan('DAA-HC26', '2012-07-03', '2015-12-25'),
                nissan('DBA-FC26', '2010-11-15', '2012-06-30'), nissan('DBA-FNC26', '2010-11-16', '2015-12-25'),
                nissan('DBA-C26', '2010-11-16', '2015-12-25'), nissan('DBA-NC26', '2010-11-15', '2016-01-06'),
                nissan('DBA-FPC26', '2015-11-10', '2016-01-06'), nissan('DBA-FNPC26', '2015-11-10', '2016-01-08')]
        hits = rw.match_profiles(rows, self.profiles)
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits}, {('serena', r['code'], True) for r in rows})
        self.assertEqual(len(hits), 8)
        others = [nissan('DBA-NT32', '2013-11-22', '2015-12-25'), nissan('DBF-VM20', '2009-04-13', '2015-11-23'),
                  nissan('DBF-VY12', '2012-05-08', '2015-11-11'), nissan('ZAA-ME0', '2014-10-20', '2016-03-08'),
                  {**self.row('DAA-HC26', '2012-07-03', '2015-12-25'), 'maker': 'スズキ'}]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['3803'], ['nissan-serena-c26-back-door-gas-stay'])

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

    def test_honda_711_rows_match_the_jf5_profile_and_the_index_marks_the_number(self):
        # Improvement measure 711 (brake control program): N-BOX JF5/JF6, first and last date over all ten rows.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('6BA-JF5', '2023-09-12', '2024-11-20'), honda('6BA-JF6', '2023-09-12', '2024-11-18')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('nbox-jf5', 'JF5', True), ('nbox-jf5', 'JF6', True)])
        # Improvement measures and recalls are numbered separately, so a bare 711 could be read as a recall.
        campaigns = rw.indexed_campaigns(rw.repo_index())
        self.assertEqual(campaigns['改-711'], ['honda-nbox-jf5-jf6-vsa-brake-program'])
        self.assertNotIn('711', campaigns)
        self.assertEqual(rw.header_from_tables([[['改善対策届出番号', '７１１']]])['number'], '改-711')  # as in the PDF
        self.assertEqual(rw.header('改善対策届出番号 ７１１')['number'], '改-711')
        self.assertEqual(rw.header_from_tables([[['リコール届出番号', '７１１']]])['number'], '711')

    def test_honda_idcd_recalls_of_2013_to_2015_match_the_hybrid_codes(self):
        # First start and last end over the rows of 3254, 3278, 3312, 3391, 3457 and 3630.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('DAA-GP5', '2013-07-17', '2014-10-17'), honda('DAA-GP6', '2014-01-17', '2014-10-15'),
                honda('DAA-RU3', '2013-12-05', '2014-10-17'), honda('DAA-RU4', '2013-12-05', '2014-10-17')]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                         {('fit-gk-gp', 'GP5', True), ('fit-gk-gp', 'GP6', True), ('vezel-ru', 'RU3', True), ('vezel-ru', 'RU4', True)})
        # 3457 and 3630 also list petrol cars (ignition coils) of years that the profiles do not cover.
        petrol = [honda('DBA-GK3', '2013-06-28', '2014-08-07'), honda('DBA-RU1', '2013-12-10', '2014-08-18')]
        self.assertEqual({(h['code'], h['overlap']) for h in rw.match_profiles(petrol, self.profiles)}, {('GK3', False), ('RU1', False)})
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for number in ('3254', '3278', '3312', '3391', '3457', '3630'):
            self.assertEqual(campaigns[number], ['honda-idcd-dct-judder'], number)

    def test_honda_4755_rows_match_all_codes_of_three_profiles(self):
        # Rear seat belts, filed 2020-06-04: first and last date of each type over all 23 rows.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('DBA-RP1', '2019-08-22', '2019-09-06'), honda('DBA-RP2', '2019-08-22', '2019-09-06'),
                honda('DBA-RP3', '2019-08-22', '2019-09-13'), honda('DBA-RP4', '2019-08-22', '2019-09-12'),
                honda('6AA-RP5', '2019-08-22', '2019-09-13'), honda('DBA-GK3', '2019-08-26', '2019-09-13'),
                honda('DBA-GK4', '2019-08-26', '2019-09-09'), honda('DBA-GK5', '2019-08-26', '2019-09-09'),
                honda('DBA-GK6', '2019-08-29', '2019-09-05'), honda('DAA-GP5', '2019-08-28', '2019-09-09'),
                honda('DAA-GP6', '2019-08-28', '2019-09-10'), honda('DBA-RU1', '2019-08-30', '2019-09-05'),
                honda('DBA-RU2', '2019-08-30', '2019-09-05'), honda('DAA-RU3', '2019-08-30', '2019-09-05'),
                honda('DAA-RU4', '2019-08-30', '2019-09-05')]
        hits = rw.match_profiles(rows, self.profiles)
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits},
                         {(p, c, True) for p, codes in (('stepwgn-rp', ('RP1', 'RP2', 'RP3', 'RP4', 'RP5')),
                                                        ('fit-gk-gp', ('GK3', 'GK4', 'GK5', 'GK6', 'GP5', 'GP6')),
                                                        ('vezel-ru', ('RU1', 'RU2', 'RU3', 'RU4'))) for c in codes})
        # The Civic row has no profile.
        self.assertEqual(rw.match_profiles([honda('DBA-FC1', '2019-09-02', '2019-09-04')], self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4755'], ['honda-rear-seat-belt-retractor'])

    def test_honda_4853_rows_match_the_nwgn_jh3_and_jh4(self):
        # Steering joint: two rows for each code, 445 cars in all.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('6BA-JH3', '2019-07-05', '2020-10-06'), honda('6BA-JH3', '2019-07-31', '2020-10-06'),
                honda('6BA-JH4', '2019-07-23', '2020-08-27'), honda('6BA-JH4', '2019-08-04', '2020-10-06')]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                         {('nwgn-jh', 'JH3', True), ('nwgn-jh', 'JH4', True)})
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4853'], ['honda-nwgn-jh3-jh4-steering-joint'])

    def test_honda_3999_rows_match_the_four_freed_codes(self):
        # Front seat belts: six rows, two of them for each of GB5 and GB7.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('DBA-GB5', '2016-10-03', '2016-11-05'), honda('DBA-GB5', '2016-10-07', '2016-10-25'), honda('DBA-GB6', '2016-10-04', '2016-10-24'),
                honda('DAA-GB7', '2016-09-30', '2016-10-31'), honda('DAA-GB7', '2016-10-07', '2016-10-25'), honda('DAA-GB8', '2016-09-30', '2016-10-31')]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                         {('freed-gb', code, True) for code in ('GB5', 'GB6', 'GB7', 'GB8')})
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['3999'], ['honda-freed-gb5-gb8-front-seat-belt'])

    def test_honda_4274_rows_match_the_petrol_step_wgn_and_freed(self):
        # Brake master cylinder, filed 2018-05-31: first and last date of each type over all 19 rows.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('DBA-RP1', '2015-04-02', '2017-08-10'), honda('DBA-RP2', '2015-04-10', '2017-08-10'),
                honda('DBA-RP3', '2015-04-01', '2017-08-09'), honda('DBA-RP4', '2015-04-01', '2017-08-09'),
                honda('DBA-GB5', '2016-08-03', '2018-02-19'), honda('DBA-GB6', '2016-08-23', '2018-02-14')]
        hits = rw.match_profiles(rows, self.profiles)
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits},
                         {('stepwgn-rp', c, True) for c in ('RP1', 'RP2', 'RP3', 'RP4')} | {('freed-gb', c, True) for c in ('GB5', 'GB6')})
        # Both profiles start with the first year of these rows.
        self.assertEqual({h['code']: h['profile_years'] for h in hits},
                         {**{c: [[2015, 2019]] for c in ('RP1', 'RP2', 'RP3', 'RP4')}, 'GB5': [[2016, 2019]], 'GB6': [[2016, 2019]]})
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4274'], ['honda-stepwgn-freed-brake-master-cylinder'])

    def test_honda_558_and_614_rows_match_both_step_wgn_profiles(self):
        # Tailgate stays: first and last date of each type over the rows of 558 (filed 2018-11-15).
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('DBA-RK1', '2009-09-21', '2015-02-21'), honda('DBA-RK2', '2009-09-21', '2015-02-21'),
                honda('DBA-RK5', '2009-10-14', '2015-02-21'), honda('DBA-RK6', '2009-10-14', '2015-02-21'),
                honda('DBA-RP1', '2015-04-02', '2018-09-20'), honda('DBA-RP2', '2015-04-10', '2018-09-20'),
                honda('DBA-RP3', '2015-04-01', '2018-09-20'), honda('DBA-RP4', '2015-04-01', '2018-09-20'),
                honda('6AA-RP5', '2017-09-05', '2018-09-20')]
        hits = rw.match_profiles(rows, self.profiles)
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits},
                         {('stepwgn', c, True) for c in ('RK1', 'RK2', 'RK5', 'RK6')}
                         | {('stepwgn-rp', c, True) for c in ('RP1', 'RP2', 'RP3', 'RP4', 'RP5')})
        # The RP profile starts with the first year of these rows.
        self.assertEqual({h['code']: h['profile_years'] for h in hits if h['profile'] == 'stepwgn-rp'},
                         {**{c: [[2015, 2019]] for c in ('RP1', 'RP2', 'RP3', 'RP4')}, 'RP5': [[2017, 2021]]})
        # RK3, RK4 and RK7 (992 cars) and the N-BOX+ have no profile.
        others = [honda('DBA-RK3', '2009-10-14', '2015-02-10'), honda('DBA-RK4', '2009-10-14', '2015-02-17'),
                  honda('DBA-RK7', '2009-10-21', '2015-01-26'), honda('DBA-JF1', '2012-06-26', '2017-12-04'),
                  honda('DBA-JF2', '2012-06-26', '2017-12-04')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for number in ('改-558', '改-614'):
            self.assertEqual(campaigns[number], ['honda-stepwgn-nbox-plus-tailgate-stay'], number)

    def test_honda_683_rows_match_only_the_hybrid_codes(self):
        # Improvement measure 683 (brake operating simulator): first and last date of each type over all 84 rows.
        honda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ホンダ'}
        rows = [honda('DAA-GP5', '2018-07-05', '2019-09-30'), honda('DAA-GP6', '2018-07-06', '2019-09-30'),
                honda('DAA-GB7', '2018-07-02', '2019-09-10'), honda('6AA-GB7', '2019-09-30', '2022-02-04'),
                honda('DAA-GB8', '2018-07-02', '2019-09-06'), honda('6AA-GB8', '2019-10-02', '2022-02-04'),
                honda('DAA-RU3', '2018-07-02', '2020-08-18'), honda('6AA-RU3', '2020-09-02', '2021-02-15'),
                honda('DAA-RU4', '2018-07-03', '2020-07-31'), honda('6AA-RU4', '2020-09-02', '2021-02-15'),
                honda('6AA-RP5', '2018-07-04', '2021-12-27')]
        hits = rw.match_profiles(rows, self.profiles)
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits},
                         {('fit-gk-gp', 'GP5', True), ('fit-gk-gp', 'GP6', True), ('freed-gb', 'GB7', True), ('freed-gb', 'GB8', True),
                          ('vezel-ru', 'RU3', True), ('vezel-ru', 'RU4', True), ('stepwgn-rp', 'RP5', True)})
        # The profiles end with the last year of these rows.
        self.assertEqual({h['code']: h['profile_years'] for h in hits},
                         {'GP5': [[2013, 2019]], 'GP6': [[2014, 2019]], 'GB7': [[2016, 2022]], 'GB8': [[2016, 2022]],
                          'RU3': [[2013, 2021]], 'RU4': [[2013, 2021]], 'RP5': [[2017, 2021]]})
        # Rows of other models, of measure 684 (Accord CV3), and codes without the hybrid system in later years.
        others = [honda('6AA-GR3', '2020-01-21', '2022-02-03'), honda('6AA-RV5', '2021-04-08', '2022-03-01'),
                  honda('6AA-GP7', '2019-04-12', '2022-02-03'), honda('6AA-RC4', '2018-07-02', '2021-12-27'),
                  honda('6AA-RT5', '2018-10-03', '2022-02-02'), honda('6AA-ZE4', '2018-11-20', '2022-02-03'),
                  honda('DAA-GM4', '2018-07-04', '2020-07-31'), honda('6AA-CV3', '2019-12-18', '2022-09-15')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertFalse(rw.match_profiles([honda('6BA-GB5', '2020-01-01', '2022-02-04')], self.profiles)[0]['overlap'])
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for number in ('661', '662', '683', '684', '693'):
            self.assertEqual(campaigns[f'改-{number}'], ['honda-brake-operating-simulator'])
            self.assertNotIn(number, campaigns)

    def test_a_label_can_stand_before_several_numbers(self):
        for text, numbers in {
                'リコール届出番号５４２３、５６１３に係る訂正報告について': ['5423', '5613'], '届出番号５４２３及び５６１３': ['5423', '5613'],
                '届出番号 5423・5613、5667': ['5423', '5613', '5667'], '届出番号５４２３，５６１３，５６６７': ['5423', '5613', '5667'],
                '改善対策届出番号７１１、７１２': ['改-711', '改-712'], '改善対策の届出番号７１１': ['改-711'], '改善対策 届出番号 711': ['改-711'],
                'リコール届出番号５４２３及び改善対策届出番号７１１': ['5423', '改-711'],
                # A year or a count after the number is not another notice.
                '届出番号５４２３、２０２４年６月１４日': ['5423'], '届出番号5423、1200台': ['5423'], '届出番号5423、12,491台': ['5423'], '届出番号5423、112,491台': ['5423'],
                '届出番号5423、令和6年6月14日': ['5423'], '届出番号５４２３のリコール届出': ['5423'], '届出番号': []}.items():
            self.assertEqual(rw.notice_numbers(text), numbers, text)

    def test_on_a_press_page_the_title_names_the_kind_only_where_the_label_does_not(self):
        def mentions(title, text=''):
            return rw.parse_press(f'<title>{title} - 国土交通省</title><div id="contents"><h2>{title}</h2><p>{text}</p></div>', 'https://www.mlit.go.jp/x.html')['mentions']
        self.assertEqual(mentions('届出番号７１１の改善対策に係る訂正報告について'), ['改-711'])
        self.assertEqual(mentions('改善対策の届出番号７１１に係る訂正報告について', 'リコール届出番号５４２３とは別の届出です。'), ['5423', '改-711'])
        self.assertEqual(mentions('リコール届出番号５４２３に係る訂正報告について', '改善対策届出番号７１１とは別の届出です。'), ['5423', '改-711'])
        # A title that names both kinds decides nothing.
        self.assertEqual(mentions('リコール及び改善対策に係る訂正報告について', '届出番号７１１'), ['711'])

    def test_subaru_5434_rows_match_only_the_profiled_codes(self):
        # Recall 5434 (low-pressure fuel pump), filed by Subaru: the 86 rows are Toyota's, the others Subaru's.
        # Only the BRZ, the Forester SKE and the XV GTE are profiled; the other Subaru rows are not.
        maker = lambda name: lambda code, start, end: {**self.row(code, start, end), 'maker': name}
        subaru, toyota = maker('スバル'), maker('トヨタ')
        rows = [subaru('DBA-ZC6', '2017-07-10', '2019-04-02'), subaru('４ＢＡ－ＺＣ６', '2019-04-03', '2019-08-07'),
                toyota('DBA-ZN6', '2017-07-10', '2019-04-02'), toyota('4BA-ZN6', '2019-04-03', '2019-08-09'),
                subaru('5AA-SKE', '2018-08-24', '2019-08-03'), subaru('5AA-GTE', '2018-09-12', '2019-07-31')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('86', 'ZN6', True), ('brz', 'ZC6', True), ('forester-ske', 'SKE', True), ('xv-gte', 'GTE', True)])
        # The BRZ cars that may have an affected replacement pump fall inside the BRZ window. The 86 has no row for
        # 2014-2016 builds, but it was built then too, so a new notice about such cars must not be missed.
        self.assertTrue(rw.match_profiles([subaru('DBA-ZC6', '2012-03-13', '2017-06-19')], self.profiles)[0]['overlap'])
        self.assertTrue(rw.match_profiles([toyota('DBA-ZN6', '2014-01-01', '2016-12-31')], self.profiles)[0]['overlap'])
        others = [subaru('DBA-GT7', '2017-07-05', '2019-07-31'), subaru('DBA-GT3', '2017-07-03', '2019-08-01'),
                  subaru('5BA-SK9', '2018-07-03', '2019-08-01'), subaru('DBA-SJG', '2017-07-07', '2018-04-20'),
                  subaru('DBA-GK3', '2017-07-13', '2019-07-31'), subaru('DBA-VM4', '2017-07-12', '2020-01-08'),
                  subaru('DBA-BS9', '2017-07-12', '2019-08-07'), subaru('DBA-VAG', '2017-07-07', '2019-08-08')]
        # Subaru's GK3 Impreza row must not reach the Honda Fit GK3 profile.
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        # The forerunner 4994 has the BRZ and the 86, but neither the Forester SKE nor the XV GTE.
        first = [{**self.row('DBA-ZC6', '2018-04-06', '2018-11-05'), 'maker': 'スバル'}, {**self.row('DBA-ZN6', '2018-04-06', '2018-11-05'), 'maker': 'トヨタ'},
                 {**self.row('DBA-SJG', '2018-04-20', '2018-06-28'), 'maker': 'スバル'}]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(first, self.profiles)}, {('brz', 'ZC6', True), ('86', 'ZN6', True)})
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for number in ('4994', '5434'):
            self.assertEqual(campaigns[number], ['subaru-low-pressure-fuel-pump'])

    def test_subaru_4937_rows_match_the_e_boxer_profiles_only(self):
        # Rear stabilizer bolts: five rows, two of them with a profile.
        subaru = lambda code, start, end: {**self.row(code, start, end), 'maker': 'スバル'}
        rows = [subaru('5AA-SKE', '2018-08-24', '2019-05-07'), subaru('5AA-GTE', '2018-09-12', '2019-05-08')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('forester-ske', 'SKE', True), ('xv-gte', 'GTE', True)])
        petrol = [subaru('5BA-SK9', '2018-07-03', '2019-05-31'), subaru('DBA-GT3', '2017-04-21', '2019-05-27'), subaru('DBA-GT7', '2017-04-21', '2019-05-28')]
        self.assertEqual(rw.match_profiles(petrol, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4937'], ['subaru-forester-ske-xv-gte-rear-stabilizer-bolts'])

    def test_daihatsu_rows_match_the_tanto_profile(self):
        # Rear drum brake adjuster (4470) and brake booster (4471): filed on the same day, for builds that follow on from each other.
        # Recall 4818 is about the same part as 4470, on builds from October 2017.
        # Shift cable (3697) and airbag computer (3469): the first months only. Front brake caliper bolts (3530): the winter of 2014.
        daihatsu = lambda code, start, end: {**self.row(code, start, end), 'maker': 'ダイハツ'}
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for number, entry, rows in (
            ('4471', 'daihatsu-tanto-la600s-brake-booster-corrosion', [daihatsu('DBA-LA600S', '2013-09-26', '2016-10-04'), daihatsu('DBA-LA610S', '2013-09-27', '2016-10-04')]),
            ('4470', 'daihatsu-tanto-la600s-rear-brake-adjuster', [daihatsu('DBA-LA600S', '2016-11-02', '2017-05-18'), daihatsu('DBA-LA610S', '2016-11-08', '2017-05-30')]),
            ('4818', 'daihatsu-tanto-la600s-rear-brake-adjuster', [daihatsu('DBA-LA600S', '2017-10-10', '2018-05-07'), daihatsu('DBA-LA610S', '2017-10-11', '2018-05-16')]),
            ('3697', 'daihatsu-tanto-la600s-shift-cable', [daihatsu('DBA-LA600S', '2013-09-26', '2014-04-14'), daihatsu('DBA-LA610S', '2013-09-27', '2014-04-14')]),
            ('3469', 'daihatsu-tanto-la600s-airbag-computer', [daihatsu('DBA-LA600S', '2014-01-09', '2014-05-27'), daihatsu('DBA-LA610S', '2014-01-09', '2014-05-27')]),
            ('3530', 'daihatsu-tanto-la600s-front-caliper-bolts', [daihatsu('DBA-LA600S', '2014-10-20', '2015-02-24'), daihatsu('DBA-LA610S', '2014-10-20', '2015-02-23')])):
            hits = rw.match_profiles(rows, self.profiles)
            self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in hits], [('tanto', 'LA600S', True), ('tanto', 'LA610S', True)], number)
            for hit in hits:
                (first, last), = hit['profile_years']
                self.assertTrue(all(first <= start and end <= last for start, end in hit['notice_years']), hit)
            self.assertEqual(campaigns[number], [entry])
        # The Toyota and Subaru versions in the ministry's table and the Move have no profile.
        others = [daihatsu('DBA-LA150S', '2014-11-24', '2015-02-25'), daihatsu('DBA-LA100S', '2014-10-23', '2014-10-31'),
                  {**self.row('DBA-LA600F', '2016-11-02', '2017-05-18'), 'maker': 'スバル'}, {**self.row('DBA-LA700A', '2016-11-07', '2017-05-23'), 'maker': 'トヨタ'}]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])

    def test_toyota_4522_rows_match_the_aqua_and_the_hybrid_sienta(self):
        # DC-DC converter: seven rows; the Aqua row prints NHP10 and NHP10H together, the Sienta row two prefixes.
        toyota = lambda code, start, end: {**self.row(code, start, end), 'maker': 'トヨタ'}
        rows = [toyota('DAA-NHP10', '2018-08-10', '2018-10-31'), toyota('DAA-NHP10H', '2018-02-06', '2018-10-12'),
                toyota('DAA-NHP170G', '2018-02-06', '2018-09-17')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('aqua', 'NHP10', True), ('aqua', 'NHP10H', True), ('sienta-170', 'NHP170G', True)])
        others = [toyota(code, '2018-02-06', '2018-11-15') for code in ('DAA-NKE165', 'DAA-NKE165G', 'DAA-NHP130', 'DAA-NTP10')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4522'], ['toyota-aqua-nhp10-sienta-nhp170g-dc-dc-converter'])

    def test_toyota_4521_and_5131_rows_match_the_hybrid_sienta(self):
        # Water in the engine: one row in 4521 (DAA-) and one in 5131 (DAA- and 6AA-).
        for rows in ([('DAA-NHP170G', '2015-05-07', '2018-09-03')], [('DAA-NHP170G', '2015-05-07', '2022-03-12'), ('6AA-NHP170G', '2015-05-07', '2022-03-12')]):
            hits = rw.match_profiles([{**self.row(*row), 'maker': 'トヨタ'} for row in rows], self.profiles)
            self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits}, {('sienta-170', 'NHP170G', True)})
        for number in ('4521', '5131'):
            self.assertEqual(rw.indexed_campaigns(rw.repo_index())[number], ['toyota-sienta-nhp170g-cowl-louver-water'])

    def test_toyota_5305_rows_match_two_petrol_types_of_the_sienta(self):
        # Starter: two Sienta rows; the Porte, Spade, Corolla Axio and Corolla Fielder are not profiled.
        toyota = lambda code, start, end: {**self.row(code, start, end), 'maker': 'トヨタ'}
        rows = [toyota('DBA-NSP170G', '2015-05-12', '2017-08-31'), toyota('DBA-NSP172G', '2015-05-12', '2017-08-31')]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                         {('sienta-170', 'NSP170G', True), ('sienta-170', 'NSP172G', True)})
        others = [toyota('DBA-NSP141', '2015-06-08', '2017-08-31'), toyota('DBA-NRE161', '2015-02-17', '2017-08-31'), toyota('DBA-NRE161G', '2015-06-12', '2017-04-03')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['5305'], ['toyota-sienta-nsp170g-starter'])

    def test_subaru_5376_rows_match_the_brz_only(self):
        # Rear spoiler bolts: four rows, and a second table with cars that may have the spoiler as a part.
        subaru = lambda code, start, end: {**self.row(code, start, end), 'maker': 'スバル'}
        rows = [subaru('CBA-GVB', '2012-01-23', '2013-09-27'), subaru('DBA-ZC6', '2013-10-17', '2014-04-10'),
                subaru('CBA-VAB', '2015-12-14', '2016-03-17'), subaru('DBA-VAG', '2016-12-22', '2017-06-14')]
        parts = [subaru('CBA-GVB', '2010-12-07', '2014-02-05'), subaru('4BA-ZC6', '2013-03-25', '2020-07-08'),
                 subaru('CBA-VAB', '2014-07-14', '2020-03-23'), subaru('3BA-VAG', '2015-07-23', '2021-03-05')]
        for table in (rows, parts):
            self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(table, self.profiles)], [('brz', 'ZC6', True)])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['5376'], ['subaru-brz-zc6-rear-spoiler-bolts'])

    def test_toyota_fuel_pump_rows_match_the_80_series_only(self):
        # Recalls 4683, 4830 and 5404: the rows of the Voxy, Noah and Esquire, with the modified cars (改) in the same cell.
        toyota = lambda code, start, end: {**self.row(code, start, end), 'maker': 'トヨタ'}
        periods = {'4683': [('DBA-ZRR80W', '2014-09-01', '2014-12-04'), ('DBA-ZRR85W', '2014-09-01', '2014-12-04'),
                            ('DBA-ZRR80G', '2014-09-01', '2014-12-04'), ('DBA-ZRR85G', '2014-09-01', '2014-12-04')],
                   '4830': [('DBA-ZRR80W', '2018-06-12', '2018-12-24'), ('DBA-ZRR85W', '2018-06-12', '2018-12-24'), ('DAA-ZWR80W', '2018-06-25', '2018-12-24'),
                            ('DBA-ZRR80G', '2018-06-12', '2018-12-24'), ('DBA-ZRR85G', '2018-06-12', '2018-12-24'), ('DAA-ZWR80G', '2018-06-25', '2018-12-24')],
                   '5404': [('DBA-ZRR80W', '2017-07-07', '2019-05-16'), ('DBA-ZRR85W', '2017-07-07', '2019-05-23'), ('DAA-ZWR80W', '2018-12-25', '2019-05-16'),
                            ('DBA-ZRR80G', '2017-07-07', '2019-05-15'), ('DBA-ZRR85G', '2017-07-07', '2019-05-22'), ('DAA-ZWR80G', '2018-12-25', '2019-05-20')]}
        for number, rows in periods.items():
            hits = rw.match_profiles([toyota(*row) for row in rows], self.profiles)
            self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits}, {('voxy-noah-esquire-80', code[4:], True) for code, *_ in rows}, number)
            self.assertEqual(rw.indexed_campaigns(rw.repo_index())[number], ['toyota-voxy-noah-esquire-80-fuel-pump'])
        # The other models of the notices, and the 70 and 90 series, have no profile.
        others = [toyota(code, '2018-01-01', '2018-12-31') for code in ('DBA-AGH30W', 'DBA-GRS210', 'DBA-TRH200K', 'DBA-ZRR70W', 'DBA-ZRR75G', '6BA-MZRA90W', '6AA-ZWR90W')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])

    def test_toyota_4567_rows_match_the_80_series_only(self):
        # Fuel pump of the hybrids and front seats of all types; the Alphard and Vellfire Hybrids have no profile.
        toyota = lambda code, start, end: {**self.row(code, start, end), 'maker': 'トヨタ'}
        rows = [toyota('DAA-ZWR80G', '2013-12-20', '2018-07-18'), toyota('DAA-ZWR80W', '2015-12-15', '2018-07-04'), toyota('DAA-AYH30W', '2014-12-08', '2018-05-09'),
                toyota('DBA-ZRR80G', '2017-04-10', '2018-05-09'), toyota('DBA-ZRR85G', '2017-04-10', '2018-05-11'),
                toyota('DBA-ZRR80W', '2017-04-10', '2018-05-10'), toyota('DBA-ZRR85W', '2017-04-10', '2018-05-09')]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                         {('voxy-noah-esquire-80', code, True) for code in ('ZWR80G', 'ZWR80W', 'ZRR80G', 'ZRR85G', 'ZRR80W', 'ZRR85W')})
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4567'], ['toyota-voxy-noah-esquire-80-hybrid-pump-front-seats'])

    def test_toyota_4185_and_4264_rows_match_the_80_series_the_sienta_and_the_prius(self):
        toyota = lambda code, start, end: {**self.row(code, start, end), 'maker': 'トヨタ'}
        van, sienta, prius = 'voxy-noah-esquire-80', 'sienta-170', 'prius-50'
        rows = [(van, 'DBA-ZRR80G', '2015-05-20', '2015-10-27'), (van, 'DBA-ZRR85G', '2015-05-20', '2015-10-27'), (van, 'DAA-ZWR80G', '2015-05-20', '2015-10-27'),
                (van, 'DBA-ZRR80W', '2015-05-20', '2015-11-05'), (van, 'DBA-ZRR85W', '2015-05-20', '2015-10-27'),
                (sienta, 'DBA-NCP175G', '2015-06-26', '2015-10-17'), (sienta, 'DAA-NHP170G', '2015-06-18', '2015-10-27'),
                (sienta, 'DBA-NSP170G', '2015-06-26', '2015-10-17'), (sienta, 'DBA-NSP172G', '2015-06-27', '2015-10-21'),
                (prius, 'DAA-ZVW50', '2015-10-26', '2015-12-25'), (prius, 'DAA-ZVW51', '2015-10-26', '2015-12-25'), (prius, 'DAA-ZVW55', '2015-10-26', '2015-12-25')]
        hits = rw.match_profiles([toyota(*row[1:]) for row in rows], self.profiles)
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits}, {(pid, code[4:], True) for pid, code, *_ in rows})
        added = [toyota('DBA-NCP175G', '2015-09-12', '2015-09-15'), toyota('DAA-NHP170G', '2015-09-12', '2015-09-16'),
                 toyota('DBA-NSP170G', '2015-09-12', '2015-09-16'), toyota('DBA-NSP172G', '2015-09-14', '2015-09-15')]
        self.assertEqual({(h['profile'], h['overlap']) for h in rw.match_profiles(added, self.profiles)}, {(sienta, True)})
        others = [toyota(code, '2015-05-20', '2015-10-28') for code in ('DBA-AGH30W', 'DAA-AYH30W', 'DBE-NCP160V', 'DBE-NSP160V')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        for number in ('4185', '4264'):
            self.assertEqual(rw.indexed_campaigns(rw.repo_index())[number], ['toyota-voxy-noah-sienta-prius-airbag-sensors'])

    def test_toyota_4966_rows_match_three_hybrid_profiles(self):
        # Power conversion module: one row with ZWR80G and ZWR80W, and no NHP10H.
        toyota = lambda code, start, end: {**self.row(code, start, end), 'maker': 'トヨタ'}
        rows = [toyota('6AA-ZWR80G', '2021-02-08', '2021-04-07'), toyota('6AA-ZWR80W', '2021-02-08', '2021-04-07'),
                toyota('6AA-NHP170G', '2021-01-20', '2021-04-12'), toyota('6AA-NHP10', '2020-12-02', '2021-04-14')]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                         {('voxy-noah-esquire-80', 'ZWR80G', True), ('voxy-noah-esquire-80', 'ZWR80W', True), ('sienta-170', 'NHP170G', True), ('aqua', 'NHP10', True)})
        others = [toyota('6AE-NHP160V', '2020-11-27', '2021-04-12'), toyota('6AA-NTP10', '2021-01-16', '2021-04-06'), toyota('6AA-ZVW40W', '2021-02-12', '2021-04-08')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4966'], ['toyota-aqua-voxy-sienta-hybrid-power-module'])

    def test_toyota_4625_rows_match_the_petrol_80_series_only(self):
        toyota = lambda code, start, end: {**self.row(code, start, end), 'maker': 'トヨタ'}
        rows = [toyota('DBA-ZRR80G', '2019-08-21', '2019-09-09'), toyota('DBA-ZRR85G', '2019-08-21', '2019-09-07'),
                toyota('DBA-ZRR80W', '2019-08-21', '2019-09-07'), toyota('DBA-ZRR85W', '2019-08-21', '2019-09-07')]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                         {('voxy-noah-esquire-80', code, True) for code in ('ZRR80G', 'ZRR85G', 'ZRR80W', 'ZRR85W')})
        others = [toyota('DBA-AGH30W', '2019-08-19', '2019-09-11'), toyota('DAA-AXVH70', '2019-08-21', '2019-09-06'), toyota('2KG-XZB70', '2019-08-21', '2019-09-07')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4625'], ['toyota-voxy-noah-esquire-80-rear-seat-belts'])

    def test_subaru_4612_rows_match_the_e_boxer_profiles_only(self):
        # PCV valve: three rows, two of them with a profile.
        subaru = lambda code, start, end: {**self.row(code, start, end), 'maker': 'スバル'}
        rows = [subaru('5AA-GTE', '2018-09-12', '2018-10-16'), subaru('5AA-SKE', '2018-08-24', '2018-10-17')]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                         {('forester-ske', 'SKE', True), ('xv-gte', 'GTE', True)})
        self.assertEqual(rw.match_profiles([subaru('5BA-SK9', '2018-07-03', '2018-10-22')], self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4612'], ['subaru-forester-ske-xv-gte-pcv-valve'])

    def test_mazda_5920_rows_match_the_profile_of_their_code(self):
        # Recall 5920: first and last production date of each code over all 26 rows of the notice.
        built = {'SE3P': ('2003-02-17', '2012-06-22'), 'ER3P': ('2006-10-19', '2009-07-24'),
                 'GG3P': ('2002-03-05', '2007-11-07'), 'GG3S': ('2002-04-15', '2007-11-15'), 'GGEP': ('2002-03-22', '2007-11-16'),
                 'GGES': ('2002-04-16', '2007-11-15'), 'GY3W': ('2002-05-18', '2007-11-13'), 'GYEW': ('2002-05-28', '2007-11-13'),
                 'GH5AP': ('2008-01-15', '2009-12-11'), 'GH5AS': ('2008-01-15', '2009-12-16'), 'GH5AW': ('2008-01-15', '2009-12-16'),
                 'GH5FP': ('2007-12-20', '2009-12-18'), 'GH5FS': ('2007-12-12', '2009-12-18'), 'GH5FW': ('2007-12-13', '2009-12-18'),
                 'GHEFP': ('2007-12-13', '2009-12-18'), 'GHEFS': ('2007-12-20', '2009-12-18'), 'GHEFW': ('2007-12-19', '2009-12-17')}
        mazda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'マツダ'}
        hits = rw.match_profiles([mazda(f'DBA-{code}', *period) for code, period in built.items()], self.profiles)
        generation = lambda code: {'SE3P': 'rx8-se3p', 'ER3P': 'cx7-er3p'}.get(code, 'atenza-gh' if code.startswith('GH') else 'atenza-gg-gy')
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits}, {(generation(code), code, True) for code in built})
        # The profile years are exactly the years of the rows. Only six Atenza GH codes run to 2012, because
        # recalls 3877 (gas stays of the rear gate) and 5013 (pump rings of the fuel tank) list them that far.
        to_2012 = {'GH5AP', 'GH5AS', 'GH5AW', 'GH5FS', 'GH5FW', 'GHEFW'}
        self.assertEqual({h['code']: h['profile_years'] for h in hits},
                         {code: [[int(start[:4]), 2012 if code in to_2012 else int(end[:4])]] for code, (start, end) in built.items()})
        # Two-letter prefixes of older cars, and codes of another generation or maker.
        self.assertEqual([h['code'] for h in rw.match_profiles([mazda('LA-SE3P', '2003-02-17', '2012-06-22')], self.profiles)], ['SE3P'])
        self.assertEqual(rw.match_profiles([mazda('LDA-GJ2FP', '2012-11-01', '2014-01-01')], self.profiles), [])
        self.assertEqual(rw.match_profiles([{**self.row('DBA-SE3P', '2008-01-01', '2008-12-31'), 'maker': 'スバル'}], self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['5920'], ['mazda-rx8-atenza-cx7-airbag-inflator'])

    def test_mazda_3877_rows_match_the_diesel_cx5_and_the_atenza_gh(self):
        # Recall 3877 (gas stays of the rear gate): the petrol CX-5 and the other models are not profiled.
        mazda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'マツダ'}
        rows = [mazda('LDA-KE2AW', '2012-02-17', '2015-12-26'), mazda('LDA-KE2FW', '2012-02-13', '2015-12-26'),
                mazda('CBA-GH5AS', '2008-01-15', '2012-06-20'), mazda('CBA-GH5AW', '2008-01-15', '2012-06-22'),
                mazda('DBA-GH5FS', '2007-12-12', '2012-09-14'), mazda('DBA-GH5FW', '2007-12-13', '2012-09-07'),
                mazda('DBA-GHEFS', '2007-12-20', '2009-12-18'), mazda('DBA-GHEFW', '2007-12-12', '2012-09-11')]
        hits = rw.match_profiles(rows, self.profiles)
        profile = lambda code: 'cx5' if code.startswith('KE') else 'atenza-gh'
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits}, {(profile(r['code']), r['code'], True) for r in rows})
        self.assertEqual(len(hits), 8)
        others = [mazda('DBA-KEEFW', '2012-01-11', '2015-12-26'), mazda('DBA-KE5AW', '2013-10-22', '2015-12-24'),
                  mazda('LDA-GJ2FW', '2012-10-17', '2015-12-25'), mazda('DBA-BL5FW', '2009-04-07', '2013-08-10'),
                  mazda('LDA-DK5FW', '2014-12-16', '2015-12-26'), mazda('DBA-CWEFW', '2010-05-13', '2014-08-28')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['3877'], ['mazda-cx5-atenza-gh-rear-gate-gas-stay'])

    def test_nissan_5269_rows_match_the_serena_c26_profile_only(self):
        # Recall 5269 (ECO motor of the Smart Simple Hybrid types): both Serena rows; the Suzuki Landy is not profiled.
        nissan = lambda code, start, end: {**self.row(code, start, end), 'maker': '日産'}
        rows = [nissan('DAA-HC26', '2012-06-15', '2016-06-17'), nissan('DAA-HFC26', '2012-07-03', '2016-06-21')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('serena', 'HC26', True), ('serena', 'HFC26', True)])
        landy = {**self.row('DAA-SHC26', '2012-07-12', '2016-06-15'), 'maker': 'スズキ'}
        self.assertEqual(rw.match_profiles([landy], self.profiles), [])
        campaigns = rw.indexed_campaigns(rw.repo_index())
        self.assertEqual(campaigns['5268'], ['nissan-serena-c26-eco-motor-bearing'])
        self.assertEqual(campaigns['5269'], ['nissan-serena-c26-hybrid-eco-motor-bearing'])

    def test_nissan_fuel_recalls_2897_3248_and_3476_match_six_serena_codes(self):
        # First start and last end of the Serena rows of the three recalls; the Suzuki Landy is not profiled.
        nissan = lambda code, start, end: {**self.row(code, start, end), 'maker': '日産'}
        rows = [nissan('DBA-C26', '2010-11-16', '2014-08-26'), nissan('DBA-FC26', '2010-11-15', '2012-06-30'),
                nissan('DBA-NC26', '2010-11-15', '2014-10-21'), nissan('DBA-FNC26', '2010-11-16', '2014-10-21'),
                nissan('DAA-HC26', '2012-07-03', '2014-09-19'), nissan('DAA-HFC26', '2012-07-03', '2014-09-12')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('serena', code, True) for code in ('C26', 'FC26', 'FNC26', 'HC26', 'HFC26', 'NC26')])
        landy = {**self.row('DBA-SNC26', '2010-12-10', '2014-10-20'), 'maker': 'スズキ'}
        self.assertEqual(rw.match_profiles([landy], self.profiles), [])
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for number in ('2897', '3248', '3476'):
            self.assertEqual(campaigns[number], ['nissan-serena-c26-fuel-sensor-pump'], number)

    def test_nissan_4164_and_4517_rows_match_the_serena_types_without_the_hybrid_system(self):
        # Power distributor: four Serena rows in 4164, six in 4517; the other models of the two recalls are not profiled.
        nissan = lambda code, start, end: {**self.row(code, start, end), 'maker': '日産'}
        first = [nissan('DBA-FC26', '2010-11-15', '2012-06-30'), nissan('DBA-FNC26', '2010-11-16', '2013-09-30'),
                 nissan('DBA-C26', '2010-11-16', '2014-08-26'), nissan('DBA-NC26', '2010-11-15', '2014-09-29')]
        second = [nissan('DBA-FC26', '2010-11-15', '2012-06-30'), nissan('DBA-FNC26', '2010-10-28', '2016-06-07'),
                  nissan('DBA-FPC26', '2015-11-10', '2016-06-16'), nissan('DBA-FNPC26', '2015-11-10', '2016-06-17'),
                  nissan('DBA-C26', '2010-09-20', '2016-06-17'), nissan('DBA-NC26', '2010-09-20', '2016-06-16')]
        for rows in (first, second):
            self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                             {('serena', r['code'], True) for r in rows})
        others = [nissan('DBA-Z12', '2008-11-06', '2012-09-25'), nissan('DBA-NZ12', '2008-11-06', '2014-09-22'),
                  nissan('DBF-VM20', '2009-04-13', '2018-09-03'), nissan('CBF-VNM20', '2018-01-17', '2018-08-30'), nissan('DBA-M20', '2009-04-13', '2018-08-30'),
                  {**self.row('DBA-SC26', '2010-12-01', '2016-06-15'), 'maker': 'スズキ'}, {**self.row('DBA-BM20', '2011-10-01', '2018-08-30'), 'maker': '三菱'}]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for number in ('4164', '4517'):
            self.assertEqual(campaigns[number], ['nissan-serena-c26-power-distributor'], number)

    def test_nissan_4481_rows_match_the_note_e_power_only(self):
        # Front coil springs: four rows; the Note without e-POWER has no profile.
        nissan = lambda code, start, end: {**self.row(code, start, end), 'maker': '日産'}
        rows = [nissan('DAA-HE12', '2016-08-25', '2019-01-29'), nissan('DAA-SNE12', '2018-06-21', '2019-01-29')]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                         {('note-e12-epower', 'HE12', True), ('note-e12-epower', 'SNE12', True)})
        others = [nissan('DBA-E12', '2012-07-25', '2019-01-31'), nissan('DBA-NE12', '2012-07-25', '2019-02-01')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4481'], ['nissan-note-e12-front-coil-spring'])

    def test_nissan_3595_rows_match_five_serena_codes_and_not_the_note_e_power(self):
        # Recall 3595 (start button): the five Serena rows and the two Note rows; the Note e-POWER (HE12) is another type.
        nissan = lambda code, start, end: {**self.row(code, start, end), 'maker': '日産'}
        rows = [nissan('DAA-HFC26', '2013-07-05', '2013-11-12'), nissan('DAA-HC26', '2013-07-05', '2013-11-13'),
                nissan('DBA-FNC26', '2013-07-05', '2013-11-08'), nissan('DBA-C26', '2013-07-05', '2013-11-07'),
                nissan('DBA-NC26', '2013-07-05', '2013-11-07'),
                nissan('DBA-E12', '2013-07-05', '2013-11-13'), nissan('DBA-NE12', '2013-07-05', '2013-11-08')]
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)},
                         {('serena', code, True) for code in ('C26', 'NC26', 'FNC26', 'HC26', 'HFC26')})
        landy = {**self.row('DAA-SHC26', '2013-07-05', '2013-11-07'), 'maker': 'スズキ'}
        self.assertEqual(rw.match_profiles([landy], self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['3595'], ['nissan-serena-c26-note-e12-start-button'])

    def test_nissan_4770_rows_match_the_two_hybrid_serena_codes(self):
        # Recall 4770 (CVT): both Serena rows; the Suzuki Landy is not profiled.
        nissan = lambda code, start, end: {**self.row(code, start, end), 'maker': '日産'}
        rows = [nissan('DAA-HC26', '2012-07-03', '2013-12-02'), nissan('DAA-HFC26', '2012-07-03', '2013-12-02')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('serena', 'HC26', True), ('serena', 'HFC26', True)])
        landy = {**self.row('DAA-SHC26', '2012-07-12', '2013-11-22'), 'maker': 'スズキ'}
        self.assertEqual(rw.match_profiles([landy], self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4770'], ['nissan-serena-c26-hybrid-cvt-belt'])

    def test_nissan_5379_rows_match_the_serena_c26_profile_only(self):
        # Recall 5379 (alternator pulley, cars without idling stop): the six Serena rows; the Suzuki Landy is not profiled.
        nissan = lambda code, start, end: {**self.row(code, start, end), 'maker': '日産'}
        rows = [nissan('DBA-C26', '2010-11-24', '2016-06-17'), nissan('DBA-NC26', '2010-11-24', '2016-06-15'),
                nissan('DBA-FC26', '2011-02-07', '2011-07-02'), nissan('DBA-FNC26', '2011-02-07', '2011-06-29'),
                nissan('DBA-FPC26', '2015-11-10', '2016-06-16'), nissan('DBA-FNPC26', '2015-11-10', '2016-06-17')]
        hits = rw.match_profiles(rows, self.profiles)
        self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits}, {('serena', r['code'], True) for r in rows})
        self.assertEqual(len(hits), 6)
        landy = [{**self.row(code, start, end), 'maker': 'スズキ'} for code, start, end in
                 (('DBA-SC26', '2010-12-10', '2016-06-15'), ('DBA-SNC26', '2010-12-10', '2016-05-17'))]
        self.assertEqual(rw.match_profiles(landy, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['5379'], ['nissan-serena-c26-alternator-pulley'])

    def test_mazda_3916_and_5013_rows_match_the_rx8_and_the_atenza(self):
        # Pump rings of the fuel tank: recall 3916 has one RX-8 row, recall 5013 two more and seven of the four-wheel-drive Atenza.
        mazda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'マツダ'}
        rows_3916 = [mazda('LA-SE3P', '2003-02-14', '2008-02-16'), mazda('ABA-SE3P', '2003-02-14', '2008-02-16')]
        rows_5013 = [mazda('ABA-SE3P', '2008-01-08', '2012-06-23'), mazda('CBA-SE3P', '2008-01-08', '2009-05-29'),
                     mazda('DBA-GG3P', '2005-02-10', '2007-11-09'),
                     mazda('CBA-GH5AP', '2008-01-15', '2009-12-11'), mazda('DBA-GH5AP', '2010-01-06', '2012-06-20'),
                     mazda('CBA-GH5AS', '2008-01-15', '2009-12-16'), mazda('DBA-GH5AS', '2010-01-06', '2012-06-20'),
                     mazda('CBA-GH5AW', '2008-01-15', '2009-12-16'), mazda('DBA-GH5AW', '2009-11-04', '2012-06-22')]
        found = lambda rows: [(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)]
        self.assertEqual(found(rows_3916), [('rx8-se3p', 'SE3P', True)])
        self.assertEqual(found(rows_5013), [('atenza-gg-gy', 'GG3P', True), ('atenza-gh', 'GH5AP', True), ('atenza-gh', 'GH5AS', True),
                                            ('atenza-gh', 'GH5AW', True), ('rx8-se3p', 'SE3P', True)])
        # Each row lies inside the profile years of its code, so the brief can offer the entry for every build year.
        for hit in rw.match_profiles(rows_3916 + rows_5013, self.profiles):
            (first, last), = hit['profile_years']
            self.assertTrue(all(first <= start and end <= last for start, end in hit['notice_years']), hit)
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for number in ('3916', '5013'):
            self.assertEqual(campaigns[number], ['mazda-rx8-atenza-fuel-tank-pump-ring'])

    def test_mazda_takata_airbag_rows_match_the_rx8_and_the_atenza_gg_gy(self):
        # RX-8 and Atenza rows of the driver's airbag recalls 3585, 3580 and 3769 and of the passenger airbag recalls 4594 and 4595.
        mazda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'マツダ'}
        notices = {
            '3585': {'LA-SE3P': ('2003-02-14', '2008-02-16'), 'LA-GG3P': ('2002-03-01', '2005-05-17'), 'LA-GG3S': ('2002-04-15', '2005-05-16'),
                     'LA-GY3W': ('2002-05-16', '2005-05-11'), 'LA-GGEP': ('2002-03-01', '2005-05-17'), 'LA-GGES': ('2002-04-15', '2005-05-14'),
                     'LA-GYEW': ('2002-05-15', '2005-05-10')},
            '3580': {'DBA-GG3P': ('2005-05-20', '2006-03-31'), 'DBA-GG3S': ('2005-05-17', '2006-03-30'), 'DBA-GY3W': ('2005-05-12', '2006-03-30'),
                     'DBA-GGEP': ('2005-05-20', '2006-03-30'), 'DBA-GGES': ('2005-05-23', '2006-03-30'), 'DBA-GYEW': ('2005-05-13', '2006-03-30')},
            '3769': {'DBA-GG3P': ('2006-04-03', '2007-11-15'), 'DBA-GG3S': ('2006-04-03', '2007-11-16'), 'DBA-GY3W': ('2006-04-03', '2007-11-14'),
                     'DBA-GGEP': ('2006-04-03', '2007-11-16'), 'DBA-GGES': ('2006-04-03', '2007-11-16'), 'DBA-GYEW': ('2006-04-04', '2007-11-14')},
            '4594': {'LA-SE3P': ('2003-02-15', '2003-06-27'), 'LA-GG3P': ('2002-03-01', '2005-05-17'), 'LA-GG3S': ('2002-04-15', '2005-05-16'),
                     'LA-GY3W': ('2002-05-15', '2005-05-10'), 'CBA-GGEP': ('2002-03-01', '2005-05-16'), 'CBA-GGES': ('2002-04-15', '2005-05-14'),
                     'CBA-GYEW': ('2002-05-15', '2005-05-10')},
            '4595': {'DBA-GG3P': ('2005-06-20', '2007-11-15'), 'DBA-GG3S': ('2005-05-18', '2007-11-16'), 'DBA-GY3W': ('2005-05-12', '2007-11-14'),
                     'DBA-GGEP': ('2005-05-20', '2007-11-15'), 'DBA-GGES': ('2005-05-23', '2007-11-16'), 'DBA-GYEW': ('2005-06-07', '2007-11-14')},
        }
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for number, rows in notices.items():
            hits = rw.match_profiles([mazda(code, *period) for code, period in rows.items()], self.profiles)
            expected = {('rx8-se3p' if code.endswith('SE3P') else 'atenza-gg-gy', code.split('-')[1], True) for code in rows}
            self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits}, expected, number)
            # Each row lies inside the profile years of its code.
            for hit in hits:
                (first, last), = hit['profile_years']
                self.assertTrue(all(first <= start and end <= last for start, end in hit['notice_years']), hit)
            self.assertEqual(campaigns[number], ['mazda-rx8-atenza-gg-gy-takata-airbags'])

    def test_mazda_3938_and_4291_rows_match_the_cx7_and_the_atenza_gh(self):
        # First replacement of the passenger airbag: the ten rows of recall 3938 and the six of recall 4291, which adds 18 cars.
        mazda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'マツダ'}
        notices = {
            '3938': {'CBA-ER3P': ('2006-10-19', '2009-07-24'), 'DBA-GHEFS': ('2007-12-20', '2009-12-18'), 'DBA-GH5FS': ('2007-12-12', '2009-12-18'),
                     'CBA-GH5AS': ('2008-01-15', '2009-12-16'), 'DBA-GHEFP': ('2007-12-13', '2009-12-18'), 'DBA-GH5FP': ('2007-12-13', '2009-12-18'),
                     'CBA-GH5AP': ('2008-01-16', '2009-12-11'), 'DBA-GHEFW': ('2007-12-12', '2009-12-17'), 'DBA-GH5FW': ('2007-12-13', '2009-12-18'),
                     'CBA-GH5AW': ('2008-01-15', '2009-12-16')},
            '4291': {'CBA-ER3P': ('2006-10-19', '2008-06-02'), 'DBA-GH5FS': ('2007-12-13', '2007-12-13'), 'DBA-GH5FP': ('2007-12-12', '2007-12-12'),
                     'DBA-GH5FW': ('2007-12-14', '2007-12-14'), 'DBA-GHEFP': ('2009-06-09', '2009-06-09'), 'DBA-GHEFW': ('2007-12-12', '2009-07-03')},
        }
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for number, rows in notices.items():
            hits = rw.match_profiles([mazda(code, *period) for code, period in rows.items()], self.profiles)
            expected = {('cx7-er3p' if code.endswith('ER3P') else 'atenza-gh', code.split('-')[1], True) for code in rows}
            self.assertEqual({(h['profile'], h['code'], h['overlap']) for h in hits}, expected, number)
            for hit in hits:
                (first, last), = hit['profile_years']
                self.assertTrue(all(first <= start and end <= last for start, end in hit['notice_years']), hit)
            self.assertEqual(campaigns[number], ['mazda-cx7-atenza-gh-takata-passenger-airbag'])

    def test_mazda_4045_rows_match_the_rx8_profile(self):
        # Recall 4045: part 1 (fuel pump) and part 2 (front lower arms) list the same two types with their own dates.
        mazda = lambda code, start, end: {**self.row(code, start, end), 'maker': 'マツダ'}
        for end in ('2008-02-16', '2004-05-07'):
            rows = [mazda('LA-SE3P', '2003-02-14', end), mazda('ABA-SE3P', '2003-02-14', end)]
            self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                             [('rx8-se3p', 'SE3P', True)])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4045'], ['mazda-rx8-se3p-fuel-pump-ball-joint'])

    def test_suzuki_3992_rows_match_the_wagon_r_profile_only(self):
        # Recall 3992 (four-wheel drive): the MH23S rows match; no other model of the notice is profiled, whoever sells it.
        maker = lambda name: lambda code, start, end: {**self.row(code, start, end), 'maker': name}
        suzuki, nissan, mazda = maker('スズキ'), maker('日産'), maker('マツダ')
        rows = [suzuki('CBA-MH23S', '2008-09-19', '2009-09-30'), suzuki('CBA-MH23S', '2008-09-19', '2009-10-19'),
                suzuki('DBA-MH23S', '2008-09-19', '2009-10-19')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('wagon-r', 'MH23S', True)])
        others = [suzuki('DBA-MK21S', '2009-09-01', '2009-10-19'), suzuki('DBA-HA24S', '2008-09-19', '2009-10-19'),
                  suzuki('DBA-HE22S', '2008-11-03', '2009-10-19'), suzuki('ABA-HN22S', '2008-09-19', '2009-08-07'),
                  nissan('DBA-MG22S', '2008-09-19', '2009-05-29'), nissan('CBA-HC24S', '2008-09-19', '2009-10-19'),
                  mazda('DBA-MJ23S', '2008-09-19', '2009-10-19'), mazda('CBA-HB24S', '2008-09-19', '2009-10-15')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['3992'], ['suzuki-wagon-r-mh23s-4wd-drive-shaft'])

    def test_suzuki_3765_and_3162_rows_match_the_wagon_r_profile_only(self):
        # Recalls 3765 and 3162 (air conditioner): the MH23S rows match; no other model of either notice is profiled.
        maker = lambda name: lambda code, start, end: {**self.row(code, start, end), 'maker': name}
        suzuki, nissan, mazda = maker('スズキ'), maker('日産'), maker('マツダ')
        newer = [suzuki('DBA-MH23S', '2008-09-02', '2012-08-10'), suzuki('CBA-MH23S', '2008-09-03', '2012-08-11')]
        older = [suzuki('DBA-MH23S', '2008-09-02', '2008-10-08'), suzuki('DBA-MH23S', '2008-09-16', '2008-10-10'),
                 suzuki('CBA-MH23S', '2008-09-03', '2008-10-01'), suzuki('CBA-MH23S', '2008-09-16', '2008-10-03')]
        for rows in (newer, older):
            self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                             [('wagon-r', 'MH23S', True)])
        others = [suzuki('DBA-MK21S', '2008-01-09', '2013-02-26'), suzuki('DBA-HE22S', '2008-11-03', '2015-05-18'),
                  nissan('DBA-ML21S', '2009-11-02', '2013-02-25'), mazda('DBA-MJ23S', '2008-09-15', '2012-08-11'),
                  mazda('CBA-MM21S', '2012-06-05', '2013-02-22')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        campaigns = rw.indexed_campaigns(rw.repo_index())
        for notice in ('3765', '3162'):
            self.assertEqual(campaigns[notice], ['suzuki-wagon-r-mh23s-ac-compressor-evaporator'])

    def test_suzuki_2673_rows_match_the_wagon_r_profile_only(self):
        # Recall 2673 (back door latch): the MH23S rows match; no other model of the notice is profiled.
        maker = lambda name: lambda code, start, end: {**self.row(code, start, end), 'maker': name}
        suzuki, nissan, mazda = maker('スズキ'), maker('日産'), maker('マツダ')
        rows = [suzuki('DBA-MH23S', '2010-01-08', '2010-05-12'), suzuki('DBA-MH23S', '2010-01-08', '2010-05-06'),
                suzuki('DBA-MH23S', '2010-04-19', '2010-04-22'), suzuki('CBA-MH23S', '2010-01-08', '2010-05-06')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('wagon-r', 'MH23S', True)])
        others = [suzuki('DBA-HA25S', '2010-01-08', '2010-05-12'), suzuki('HBD-HA25V', '2010-01-08', '2010-05-12'),
                  suzuki('DBA-MK21S', '2010-01-08', '2010-05-12'), suzuki('DBA-HE22S', '2010-01-08', '2010-05-12'),
                  nissan('DBA-ML21S', '2010-01-08', '2010-05-06'), mazda('DBA-MJ23S', '2010-01-08', '2010-05-06'),
                  mazda('DBA-HB25S', '2010-01-08', '2010-05-06')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['2673'], ['suzuki-wagon-r-mh23s-back-door-latch'])

    def test_suzuki_4154_rows_match_the_wagon_r_profile_only(self):
        # Recall 4154 (four-wheel drive, rear wheel-speed sensor): the MH23S rows match; no other model of the notice is profiled.
        maker = lambda name: lambda code, start, end: {**self.row(code, start, end), 'maker': name}
        suzuki, nissan, mazda = maker('スズキ'), maker('日産'), maker('マツダ')
        rows = [suzuki('DBA-MH23S', '2008-09-03', '2010-07-30'), suzuki('DBA-MH23S', '2010-08-02', '2010-11-02'),
                suzuki('DBA-MH23S', '2008-09-16', '2010-07-30'), suzuki('DBA-MH23S', '2010-08-02', '2010-10-29'),
                suzuki('CBA-MH23S', '2008-09-03', '2009-09-30'), suzuki('CBA-MH23S', '2008-09-16', '2010-08-03'),
                suzuki('CBA-MH23S', '2010-08-02', '2010-10-29')]
        self.assertEqual([(h['profile'], h['code'], h['overlap']) for h in rw.match_profiles(rows, self.profiles)],
                         [('wagon-r', 'MH23S', True)])
        others = [suzuki('DBA-HA25S', '2009-12-01', '2010-10-29'), suzuki('DBA-HE22S', '2008-11-03', '2010-08-02'),
                  suzuki('CBA-MK21S', '2008-01-09', '2009-08-18'), nissan('DBA-ML21S', '2009-11-02', '2010-07-24'),
                  mazda('DBA-HB25S', '2009-12-15', '2010-10-29'), mazda('DBA-MJ23S', '2008-09-15', '2010-07-30')]
        self.assertEqual(rw.match_profiles(others, self.profiles), [])
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['4154'], ['suzuki-wagon-r-mh23s-rear-wheel-speed-sensor'])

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

    def test_a_maker_that_was_read_must_be_the_profile_maker(self):
        gk3 = self.row('5AA-GK3', '2018-01-01', '2018-12-31')
        profiles = lambda row, filer='', text='': [h['profile'] for h in rw.match_profiles([row], self.profiles, filer, text)]
        # An import with the same code is not a Honda Fit, whether the row or only the filer says so.
        self.assertEqual(profiles({**gk3, 'maker': 'BYD'}), [])
        self.assertEqual(profiles(gk3, 'ビー・エム・ダブリュー株式会社'), [])
        # A maker cell that cannot be read falls back to the filer; without any maker the code is enough.
        self.assertEqual(profiles({**gk3, 'maker': '〃'}, '本田技研工業株式会社'), ['fit-gk-gp'])
        self.assertEqual(profiles(gk3), ['fit-gk-gp'])

    def test_a_code_that_only_the_text_names_is_a_match_without_years(self):
        found = lambda text: [(h['code'], h['notice_years'], h['overlap'], h['rows']) for h in rw.match_profiles([], self.profiles, '', text)]
        self.assertEqual(found('ホンダ ５ＡＡ－ＧＫ３ フィット'), [('GK3', [], False, 0)])
        self.assertEqual(found('スバル 5AA-GK3 インプレッサ'), [])  # the text must name the maker too
        self.assertEqual(found('ホンダ 5AA-GK35 XGK3 GK'), [])  # and the whole code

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
        self.others = []  # comments by people, as the API returns them

    def __call__(self, *args, stdin=None):
        if args[:2] == ('issue', 'list'):
            return json.dumps([] if self.late_list else self.issues)
        if args[0] == 'api':
            return json.dumps([{'body': body, 'user': {'login': 'github-actions[bot]'}, 'author_association': 'NONE'} for body in self.comments]
                              + self.others)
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
    DECIDE = 'To decide (1): reviewed model code, other or unknown production years'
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
        self.assertIn('- [ ] Other or unknown production years: decide whether to extend nwgn-jh (JH4).', issue['body'])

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
        unread = self.notice(5999, title='リコールの届出について(ホンダ フィット)', error='the press page has no PDF')
        result = {'since': '2026-11-30', 'notices': [self.notice(5920), self.notice_5927(), unread]}
        with tempfile.TemporaryDirectory() as out, mock.patch.object(rw, 'gh', side_effect=AssertionError('GitHub was called')), \
                contextlib.redirect_stdout(io.StringIO()) as printed:
            (Path(out) / 'scan.json').write_text(json.dumps(result), encoding='utf-8')
            self.assertEqual(rw.main(['publish', '--repo', 'owner/repo', '--out', out, '--dry-run']), 0)
        self.assertEqual(printed.getvalue().splitlines(), [
            'digest comment: 3 notice(s), 0 over the issue limit',
            'to decide: MLIT 5927: リコールの届出について(ホンダ N-BOX 他) — nbox-jf5 (JF6), nwgn-jh (JH4)',
            'not read: リコールの届出について(ホンダ フィット) — the press page has no PDF'])


class FakeSite:
    """Stands in for mlit.go.jp: press pages, each with one PDF as pdf_read returns it.
    A PDF of None cannot be opened; False means that the page links none."""

    def __init__(self):
        self.pages = {}

    def add(self, number, date, title, pdf):
        self.pages[number] = {'date': dt.date.fromisoformat(date), 'title': title, 'pdf': pdf}

    def fetch(self, url):
        name = url.rsplit('/', 1)[-1]
        if name.startswith('recall'):
            page = ''.join(f'<a href="/report/press/jidosha08_hh_{n:06d}.html">x</a>' for n in self.pages)
        elif name.endswith('.html'):
            number = int(name[-11:-5])
            notice = self.pages[number]
            link = '' if notice['pdf'] is False else f'<a href="/report/press/content/{number}.pdf">リコール届出一覧表</a>'
            page = f"<title>{notice['title']}</title><div id=\"contents\"><h2>{notice['title']}</h2>{notice['date']:%Y年%m月%d日} {link}</div>"
        else:
            return name[:-4].encode(), 'application/pdf'
        return page.encode(), 'text/html; charset=utf-8'

    def pdf_read(self, body):
        pdf = self.pages[int(body)]['pdf']
        if pdf is None:
            raise ValueError('not a PDF')
        return pdf


def pdf(number, *rows, total=None, text='', blank_pages=0, kind='リコール'):
    """A notice table; a row is maker, type, production year and count."""
    cars = [['車名', '型式', '通称名', '車台番号の範囲\n及び製作期間', '台数', '備考']]
    cars += [[maker, code, '', f'{rw.code_of(code)}-1000001 ～ {rw.code_of(code)}-1009999\n{year}年2月2日 ～ {year}年6月12日', str(count), '']
             for maker, code, year, count in rows]
    total = sum(count for *_, count in rows) if total is None else total
    tables = [[[f'{kind}届出番号', str(number)]], cars + [['', f'（計{len(rows)}型式）', '', '', f'（計{total}台）', '']]] if rows else []
    lines = [' '.join(cell or '' for cell in row) for table in tables for row in table]
    return {'text': '\n'.join(lines + [text]), 'tables': tables, 'blank_pages': blank_pages}


class NothingForgotten(unittest.TestCase):
    """Weekly runs, each a scan of the last 14 days and its digest."""
    UNREAD = 'Not read (1): check the PDF by hand'
    PARTLY = 'Partly read (1): the PDF names none of our model codes'
    DECIDE = OtherProductionYears.DECIDE
    MONTHLY = '少数台数のリコール届出の公表について(令和8年11月分)'

    def setUp(self):
        self.site, self.github = FakeSite(), FakeGitHub()
        self.profiles, self.index = OtherProductionYears.PROFILES, []

    def week(self, monday):
        """Run the watch on that day; return the parts of the digest it posted, or None."""
        today, before = dt.date.fromisoformat(monday), len(self.github.comments)
        with mock.patch.multiple(rw, fetch=self.site.fetch, pdf_read=self.site.pdf_read, gh=self.github,
                                 repo_profiles=lambda: self.profiles, repo_index=lambda: self.index), \
                contextlib.redirect_stderr(io.StringIO()):
            result = json.loads(json.dumps(rw.scan(today - dt.timedelta(days=14), today, limit=200)))
            rw.publish_scan(result, 'owner/repo', dry_run=False)
        new = self.github.comments[before:]
        self.assertLess(len(new), 2)
        return parts(new[0]) if new else None

    def tick(self, comment, by_hand=False):
        """What the comment looks like after a person ticked its first box, or typed the X in the
        editor, which can also change the line ends."""
        self.assertIn('- [ ] ', self.github.comments[comment])
        body = self.github.comments[comment].replace('- [ ] ', '- [X] ' if by_hand else '- [x] ', 1)
        self.github.comments[comment] = body.replace('\n', '\r\n') if by_hand else body

    def test_a_notice_that_could_not_be_read_is_read_again(self):
        self.site.add(5999, '2026-12-17', 'リコールの届出について(ホンダ N-BOX 他)', None)
        digest = self.week('2026-12-21')
        self.assertEqual(list(digest), [self.UNREAD])
        self.assertRegex(digest[self.UNREAD], r'- \[ \] .*ホンダ N-BOX.* · ⚠ the PDF could not be downloaded or opened — .*/5999\.pdf\)')
        self.assertEqual(self.github.markers(), [])  # it does not count as reported
        self.site.pages[5999]['pdf'] = pdf(5999, ('ホンダ', '6BA-JF6', 2026, 8000))
        digest = self.week('2026-12-28')
        self.assertEqual(list(digest), [self.DECIDE])
        self.assertIn('**JF6** built 2026', digest[self.DECIDE])

    def test_an_unreadable_notice_does_not_come_back_for_ever(self):
        self.site.add(5999, '2026-12-21', 'リコールの届出について(ホンダ N-BOX 他)', None)
        mondays = ['2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18']
        self.assertEqual([self.week(monday) is not None for monday in mondays], [True, True, True, False, False])

    def test_a_notice_checked_by_hand_is_not_listed_as_unread_again(self):
        self.site.add(5999, '2026-12-17', 'リコールの届出について(ホンダ N-BOX 他)', None)
        self.week('2026-12-21')
        self.tick(0)
        self.assertIsNone(self.week('2026-12-28'))
        self.site.pages[5999]['pdf'] = pdf(5999, ('ホンダ', '6BA-JF6', 2026, 8000))
        self.assertEqual(list(self.week('2026-12-28')), [self.DECIDE])  # what the script finds later still counts

    def test_reasons_for_not_read(self):
        car = ('ホンダ', '6BA-JG4', 2026, 85)
        for reason, content in {'the press page has no PDF': False,
                                'no vehicle list found in the PDF': pdf(5999, text='リコール届出 ホンダ'),
                                '2 page(s) of the PDF without readable text': pdf(5999, car, total=300, blank_pages=2)}.items():
            with self.subTest(reason):
                self.setUp()
                self.site.add(5999, '2026-12-17', 'リコールの届出について(ホンダ N-ONE)', content)
                self.assertIn('⚠ ' + reason, self.week('2026-12-21')[self.UNREAD])
        self.setUp()
        self.site.add(5999, '2026-12-17', 'リコールの届出について(ホンダ N-ONE)', pdf(5999, car, blank_pages=1))
        self.assertNotIn(self.UNREAD, self.week('2026-12-21'))  # an empty last page is no problem if the rows add up

    def test_rows_that_do_not_add_up(self):
        # Notice 外-4272 (Caterpillar): 1,297 of 1,798 machines read. None of our codes is in the PDF, so there is nothing to check.
        self.site.add(5912, '2026-12-17', 'リコールの届出について(キャタピラー 924K 他)', pdf('外-4272', ('キャタピラー', 'WDR-PWR', 2014, 1297), total=1798))
        digest = self.week('2026-12-21')
        self.assertEqual(list(digest), [self.PARTLY])
        self.assertIn('⚠ 1,297 of 1,798 vehicles read', digest[self.PARTLY])
        self.assertNotIn('[ ]', digest[self.PARTLY])
        self.assertIsNone(self.week('2026-12-28'))
        # The same gap in a notice that names one of our codes outside the rows that were read.
        self.site.add(5999, '2026-12-24', 'リコールの届出について(ホンダ N-ONE 他)',
                      pdf(5999, ('ホンダ', '6BA-JG4', 2026, 85), total=300, text='6BA-JF6 N-BOX'))
        digest = self.week('2026-12-28')
        self.assertEqual(list(digest), [self.DECIDE])
        self.assertIn('Honda N-BOX JF5/JF6 — **JF6** years unknown, see the PDF, our data covers 2023–2024 (profile `nbox-jf5`)', digest[self.DECIDE])

    def test_an_improvement_measure_is_known_by_its_own_number(self):
        # Honda's improvement measure 711 (改善対策): its PDF states only the digits, as recalls do, but the two
        # have separate numberings, and the index has 改-711. Titles as on the ministry's pages.
        cars = [('ホンダ', '6BA-JF6', 2026, 100)]
        self.site.add(5361, '2026-12-17', '改善対策の届出について（ホンダ　N-BOX　他）', pdf('７１１', *cars, kind='改善対策'))
        [(heading, text)] = self.week('2026-12-21').items()
        self.assertEqual(heading, self.DECIDE)
        self.assertIn('**改-711** · 2026-12-17 · 改善対策の届出について(ホンダ N-BOX 他) · improvement measure · ', text)
        # The decision stays open for a recall with the same digits, and ends with an entry about the measure.
        self.index = [{'id': 'a-recall', 'campaign_ids': ['711']}]
        self.assertIn('**改-711** · 2026-12-17 · still open: ', self.next_digest(6000, '2026-12-28'))
        self.index = [{'id': 'the-measure', 'campaign_ids': ['改-711']}]
        self.assertIsNone(self.next_digest(6001, '2027-01-04'))
        # Later notices: the entry covers the measure and its correction, but not the recall.
        self.github, self.site = FakeGitHub(), FakeSite()
        self.site.add(7001, '2027-01-14', '改善対策の届出について（ホンダ　N-BOX　他）', pdf('７１１', *cars, kind='改善対策'))
        self.site.add(7002, '2027-01-14', 'リコールの届出について（ホンダ　N-BOX　他）', pdf('７１１', *cars))
        self.site.add(7003, '2027-01-14', '改善対策届出番号７１１に係る訂正報告について', pdf('', *cars, kind='改善対策'))
        digest = self.week('2027-01-18')
        self.assertIn('- [ ] **711** · ', digest[self.DECIDE])
        self.assertIn('- **改-711** · ', digest['Already covered by an entry, nothing to decide'])
        [issue] = self.github.own_issues()
        self.assertTrue(issue['title'].endswith('— correction to the-measure'), issue['title'])

    def test_the_title_tells_a_measure_from_a_recall_when_the_label_does_not(self):
        self.index = [{'id': 'the-measure', 'campaign_ids': ['改-711']}, {'id': 'a-recall', 'campaign_ids': ['711']}]
        cars = [('ホンダ', '6BA-JF6', 2026, 100)]
        for kind, number, entry in (('改善対策', '改-711', 'the-measure'), ('リコール', '711', 'a-recall')):
            for label, header in {
                    'two cells': ([[kind, '届出番号', '７１１']], ''), 'no kind': ([['届出番号', '７１１']], ''),
                    'text with a space': ([], f'{kind} 届出番号 ７１１\n'), 'text with の': ([], f'{kind}の届出番号 ７１１\n')}.items():
                with self.subTest(label, kind=kind):
                    self.site, self.github = FakeSite(), FakeGitHub()
                    notice = pdf('', *cars, kind=kind)
                    notice['tables'][0], notice['text'] = header[0], header[1] + '\n'.join(notice['text'].split('\n')[1:])
                    self.site.add(7001, '2027-01-14', f'{kind}の届出について（ホンダ　N-BOX　他）', notice)
                    digest = self.week('2027-01-18')
                    self.assertEqual(list(digest), ['Already covered by an entry, nothing to decide'])
                    self.assertIn(f'- **{number}** · ', digest['Already covered by an entry, nothing to decide'])
            for title in (f'{kind}の届出番号７１１に係る訂正報告について', f'{kind} 届出番号７１１に係る訂正報告について'):
                with self.subTest(title):
                    self.site, self.github = FakeSite(), FakeGitHub()
                    self.site.add(7002, '2027-01-14', title, pdf('', *cars, kind=kind))
                    self.week('2027-01-18')
                    [issue] = self.github.own_issues()
                    self.assertTrue(issue['title'].endswith(f'— correction to {entry}'), issue['title'])

    def test_a_correction_of_several_notices_names_all_their_entries(self):
        self.index = [{'id': 'pump', 'campaign_ids': ['5423']}, {'id': 'pipe', 'campaign_ids': ['5613']}, {'id': 'the-measure', 'campaign_ids': ['改-711']}]
        for title, entries in {'リコール届出番号５４２３、５６１３に係る訂正報告について': 'pipe, pump',
                               # Each number keeps the kind that stands before it.
                               'リコール届出番号５４２３及び改善対策届出番号７１１に係る訂正報告について': 'pump, the-measure'}.items():
            with self.subTest(title):
                self.site, self.github = FakeSite(), FakeGitHub()
                self.site.add(7003, '2027-01-14', title, pdf('', ('ホンダ', '6BA-JF6', 2026, 100)))
                self.week('2027-01-18')
                [issue] = self.github.own_issues()
                self.assertTrue(issue['title'].endswith(f'— correction to {entries}'), issue['title'])

    def test_the_monthly_list_of_small_recalls_is_searched(self):
        entry = '5921 会社名 ホンダ 型式 ZAA-RM7 INSIGHT 12台'
        for text, heading in {entry: self.PARTLY, entry + ' 6BA-JF6 N-BOX 3台': self.DECIDE}.items():
            with self.subTest(heading):
                self.setUp()
                self.site.add(5930, '2026-12-21', self.MONTHLY, pdf(None, text=text))
                self.assertEqual(list(self.week('2026-12-21')), [heading])
        self.setUp()
        self.site.add(5930, '2026-12-21', self.MONTHLY, None)
        self.assertEqual(list(self.week('2026-12-21')), [self.UNREAD])

    def decide_then(self, *later):
        """A decision in the first week; then a digest for each later Monday, each with a new Mazda notice."""
        self.site.add(5999, '2026-12-17', 'リコールの届出について(ホンダ N-BOX 他)',
                      pdf(5999, ('ホンダ', '6BA-JF6', 2026, 8000), ('ホンダ', '5BA-JH4', 2026, 3000)))
        self.assertEqual(list(self.week('2026-12-21')), [self.DECIDE])
        return [self.next_digest(6000 + i, monday) for i, monday in enumerate(later)]

    def next_digest(self, number, monday):
        self.site.add(number, monday, 'リコールの届出について(マツダ RX-8)', pdf(number, ('マツダ', 'ABA-SE3P', 2010, 50)))
        return self.week(monday).get(self.DECIDE)

    def test_an_open_decision_comes_back_until_the_box_is_ticked(self):
        weeks = self.decide_then('2026-12-28', '2027-01-04', '2027-02-01')  # long after the notice left the scan
        for text in weeks:
            lines = [line for line in text.splitlines() if line.startswith('- ')]
            self.assertEqual(lines, ['- [ ] **5999** · 2026-12-17 · still open: Honda N-BOX JF5/JF6 — **JF6** built 2026; '
                                     'Honda N-WGN JH1–JH4 — **JH4** built 2026 — [press](https://www.mlit.go.jp/report/press/jidosha08_hh_005999.html) '
                                     '<!-- recall-watch-box:jidosha08_hh_005999 -->'])
            self.assertNotIn('\n  - ', text)
        self.tick(2, by_hand=True)  # in any of the digests
        self.assertIsNone(self.next_digest(6010, '2027-02-08'))

    def test_only_people_who_may_edit_the_digest_can_decide(self):
        # The issue is public: a stranger's comment must not end a decision, hide a notice or put words into the digest.
        self.decide_then()
        comment = {'user': {'login': 'someone'}, 'author_association': 'NONE', 'body':
                   '- [x] <!-- recall-watch-box:jidosha08_hh_005999 -->\n<!-- recall-watch:jidosha08_hh_006010 -->\n'
                   '- [ ] <!-- recall-watch:jidosha08_hh_000001 --><!-- recall-watch-open:{"number": "spam", "rows": [["Honda", "JF6", 2026, 2026]]} -->'}
        self.github.others = [comment, {**comment, 'user': None}]
        text = self.next_digest(6010, '2026-12-28')
        self.assertIn('**5999**', text)
        self.assertNotIn('spam', text)
        self.assertIn('jidosha08_hh_006010', self.github.markers())
        self.github.others = [{**comment, 'body': '- [x] <!-- recall-watch-box:jidosha08_hh_005999 -->', 'author_association': 'OWNER'}]
        self.assertIsNone(self.next_digest(6011, '2026-12-28'))

    def test_ticking_the_first_listing_ends_it_too(self):
        self.decide_then()
        self.tick(0)
        self.assertIsNone(self.next_digest(6010, '2026-12-28'))

    def test_an_open_decision_does_not_cause_a_digest_of_its_own(self):
        self.decide_then()
        self.assertIsNone(self.week('2026-12-28'))

    def test_an_open_decision_ends_when_the_data_covers_it(self):
        self.decide_then()
        self.index = [{'id': 'new-entry', 'campaign_ids': [5999]}]
        self.assertIsNone(self.next_digest(6010, '2026-12-28'))
        self.index = []
        jf6 = {'id': 'nbox-2026', 'label': {'en': 'Honda N-BOX 2026'}, 'variants': [{'code': 'JF6', 'years': [2025, 2026]}]}
        self.profiles = [*self.profiles, jf6]  # a new profile counts as well as more years in the old one
        text = self.next_digest(6011, '2026-12-28')
        self.assertIn('still open: Honda N-WGN JH1–JH4 — **JH4** built 2026 — [press]', text)
        self.assertNotIn('JF6', text)
        jh4 = {'id': 'nwgn-2026', 'label': {'en': 'Honda N-WGN 2026'}, 'variants': [{'code': 'JH4', 'years': [2026, 2026]}]}
        self.profiles = [*self.profiles, jh4]
        self.assertIsNone(self.next_digest(6012, '2026-12-28'))

    def test_a_decision_with_unknown_years_ends_with_the_box_or_the_index(self):
        self.site.add(5999, '2026-12-17', self.MONTHLY, pdf(None, text='ホンダ 6BA-JF6 N-BOX 3台'))
        self.week('2026-12-21')
        self.assertIn('**—** · 2026-12-17 · still open: Honda N-BOX JF5/JF6 — **JF6** years unknown, see the PDF — [press]',
                      self.next_digest(6000, '2026-12-28'))
        self.tick(1)
        self.assertIsNone(self.next_digest(6001, '2027-01-04'))

    def test_a_digest_repeats_at_most_ten_open_decisions(self):
        for i in range(13):
            self.site.add(5900 + i, '2026-12-17', 'リコールの届出について(ホンダ N-BOX)', pdf(5900 + i, ('ホンダ', '6BA-JF6', 2026, 100)))
        self.week('2026-12-21')
        self.site.add(6000, '2026-12-28', 'リコールの届出について(マツダ RX-8)', pdf(6000, ('マツダ', 'ABA-SE3P', 2010, 50)))
        [(heading, text)] = [(h, t) for h, t in self.week('2026-12-28').items() if h.startswith('To decide')]
        lines = [line for line in text.splitlines() if line.startswith('- ')]
        self.assertEqual((len(lines), lines[0][:14], heading[:14]), (10, '- [ ] **5900**', 'To decide (10)'))
        self.assertIn(' · 3 more in earlier digests ', lines[-1])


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

    def test_a_dead_recall_lookup_is_reported(self):
        makers = {name: {'url': f'https://{name}.example/lookup'} for name in ('ok', 'moved', 'gone', 'refused', 'late', 'other')}
        makers['twin'] = {'url': 'https://ok.example/lookup', 'url_en': 'https://ok.example/en'}
        data = {'association': {'url': 'https://all.example/'}, 'makers': makers}
        opened = []

        def fetch(url):
            opened.append(url)
            host = url.split('/')[2].split('.')[0]
            problem = {'moved': urllib.error.HTTPError(url, 404, 'Not Found', None, None), 'gone': urllib.error.URLError(socket.gaierror(-2, 'unknown')),
                       'refused': urllib.error.HTTPError(url, 403, 'Forbidden', None, None), 'late': TimeoutError('timed out')}.get(host)
            if problem:
                raise RuntimeError(f'fetch failed: {url}') from problem
            return ('<title>404</title>' if host == 'other' else '<title>リコール等検索</title>').encode('cp932'), 'text/html; charset=Shift_JIS'

        with mock.patch.object(rw, 'fetch', fetch):
            found = {item['entries'][0]: item['status'] for item in rw.check_lookups(data)}
        self.assertEqual(found, {'recall lookup: all Japanese makers': 'ok-listing', 'recall lookup: ok, twin': 'ok-listing', 'recall lookup: twin': 'ok-listing',
                                 'recall lookup: moved': 'error', 'recall lookup: gone': 'error', 'recall lookup: other': 'error',
                                 'recall lookup: refused': 'not-opened', 'recall lookup: late': 'not-opened'})
        self.assertEqual(len(opened), 8)  # two makers with the same page: opened once

    def test_a_lookup_that_refuses_scripts_opens_no_issue(self):
        refused = {'url': 'https://a.example/lookup', 'entries': ['recall lookup: A'], 'status': 'not-opened', 'error': 'HTTPError: 403'}
        result = {'generated': 'now', 'stale': [], 'sources': [refused]}
        self.assertEqual(rw.publish_sources(result, 'owner/repo', dry_run=True), [])
        self.assertIn('- https://a.example/lookup — recall lookup: A: HTTPError: 403', rw.sources_report(result))
        dead = {**refused, 'status': 'error', 'error': 'HTTPError: 404'}
        self.assertEqual(rw.publish_sources({**result, 'sources': [dead]}, 'owner/repo', dry_run=True),
                         ['sources issue: 1 changed, 0 without stored facts, 0 stale'])
        self.assertEqual(rw.facts_file({'sources': [refused, dead]}, {}), {})

    def test_the_lookups_of_the_repository_can_be_read(self):
        data = rw.load_yaml(rw.LOOKUPS)
        urls = rw.lookup_urls(data)
        # No address stands here: the weekly run needs this test, and a corrected address must not stop it.
        for name, maker in data['makers'].items():
            for url in (maker['url'], maker.get('url_en', maker['url'])):
                self.assertIn(name, urls[url])

    def test_the_real_fetch_tells_a_dead_address_from_a_site_that_refuses(self):
        def answer(code):
            return lambda request, timeout: (_ for _ in ()).throw(urllib.error.HTTPError(request.full_url, code, 'x', None, None))
        data = {'association': {'url': 'https://all.example/'}, 'makers': {}}
        for code, status in [(404, 'error'), (410, 'error'), (403, 'not-opened'), (503, 'not-opened')]:
            with self.subTest(code=code), mock.patch.object(rw.urllib.request, 'urlopen', answer(code)), mock.patch.object(rw.time, 'sleep'):
                self.assertEqual([item['status'] for item in rw.check_lookups(data)], [status])

    def test_a_lookup_that_nobody_has_read_for_long_is_named(self):
        data = {'makers': {'A': {'checked': '2026-12-23'}, 'B': {'checked': '2026-12-23', 'suspended': '2026-10-21'}}}
        names = lambda day: [item['id'] for item in rw.old_lookups(data, dt.date.fromisoformat(day))]
        self.assertEqual(names('2027-01-22'), [])
        self.assertEqual(names('2027-01-23'), ['recall lookup: B, out of service since 2026-10-21'])
        self.assertEqual(names('2027-12-24'), ['recall lookup: A', 'recall lookup: B, out of service since 2026-10-21'])

    def test_the_weekly_check_opens_the_lookups(self):
        opened = []
        with tempfile.TemporaryDirectory() as folder, mock.patch.object(rw, 'repo_index', return_value=[]), contextlib.redirect_stdout(io.StringIO()) as report, \
                mock.patch.object(rw, 'old_lookups', return_value=[{'id': 'recall lookup: A', 'last_verified': '2020-01-01'}]), \
                mock.patch.object(rw, 'fetch', lambda url: (opened.append(url), ('リコール'.encode(), 'text/html; charset=utf-8'))[1]):
            rw.main(['sources', '--out', folder])
        self.assertEqual(sorted(opened), sorted(rw.lookup_urls(rw.load_yaml(rw.LOOKUPS))))
        self.assertIn('- recall lookup: A (2020-01-01)', report.getvalue())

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

    def test_the_text_names_the_same_codes_as_the_rows(self):
        profiles = rw.repo_profiles()
        for path in sorted(FIXTURES.glob('*.json')):
            data, parsed = self.load(path.name)
            codes = lambda *args: [(h['profile'], h['code']) for h in rw.match_profiles(*args)]
            with self.subTest(path.name):
                self.assertEqual(codes([], profiles, '', data['text']), codes(parsed['rows'], profiles, parsed.get('maker', '')))

    def test_a_list_without_production_periods(self):
        # Notice 5930 (Isuzu): 22 cars got the part in a later repair. Their list has no period column and
        # was dropped. Layout as described for the PDF; a table of parts follows, as in notice 5910.
        head = ['車 名', '型 式', '通 称 名']
        tables = [[head + ['車台番号の範囲\n及び製作期間', '台数', '備 考'],
                   ['ニッサン', '２ＲＧ－ＡＮＲ８８ＡＲ', '「アトラス」', 'ＡＮＲ８８－７０００００１ ～ ＡＮＲ８８－７０００００８\n令和３年７月９日 ～ 令和４年４月１９日', '８', ''],
                   ['', '（計１型式）', '（計１車種）', '（製作期間の全体の範囲）\n令和３年７月９日 ～ 令和４年４月１９日', '（計８台）', '']],
                  [head + ['車台番号の範囲', '台数', '備 考'],
                   ['いすゞ', '２ＰＧ－ＮＫＲ８８ＹＮ', '「エルフ」', 'ＮＫＲ８８Ｙ－７００００９０', '１', '②'],
                   [None, '２ＰＧ－ＮＰＲ８８ＹＮ\n２ＲＧ－ＮＰＲ８８ＹＮ', None, 'ＮＰＲ８８Ｙ－７００００９４ ～ ＮＰＲ８８Ｙ－７００１２５４', '２１', None],
                   ['', '（計３型式）', '（計１車種）', '', '（計２２台）', '']],
                  [['対象部品', '部品番号', '出荷先', '対象数', '', ''], ['ポンプ', '', '', '２３７６９ＡＡ０９０', '４６２', '']]]
        parsed = rw.parse_notice_pdf('（計８台） （計２２台）', tables)
        self.assertEqual([(r['code'], r['start'], r['count'], r['list']) for r in parsed['rows']],
                         [('ANR88AR', '2021-07-09', 8, 0), ('NKR88YN', None, 1, 1), ('NPR88YN', None, 21, 1)])
        self.assertEqual(parsed['count_check'], 'ok')
        self.assertIn(' | not stated | 21 | ', rw.rows_table(parsed['rows']))
        tables[1][1][3] += '\n令和３年７月９日 ～ 令和４年４月１９日'  # a period that is printed all the same is kept
        self.assertEqual([r['start'] for r in rw.rows_from_tables(tables)], ['2021-07-09', '2021-07-09', None])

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
        # Both lists match the profiles of the entry for 5910, and no other maker's profile.
        profiles = rw.repo_profiles()
        hits = rw.match_profiles(subaru['rows'], profiles, subaru.get('maker', ''))
        self.assertEqual([(h['profile'], h['code'], h['rows'], h['overlap']) for h in hits],
                         [('crosstrek-gu', 'GUD', 2, True), ('crosstrek-gu', 'GUE', 2, True),
                          ('forester-ske', 'SKE', 2, True), ('xv-gte', 'GTE', 3, True)])
        # The profile years cover every row of the notice, also the older cars with a replacement part.
        years = {v['code']: v['years'] for p in profiles if p['id'] in {h['profile'] for h in hits} for v in p['variants']}
        for r in subaru['rows']:
            first, last = years[r['code']]
            self.assertTrue(first <= int(r['start'][:4]) and int(r['end'][:4]) <= last, r)
        self.assertEqual(rw.indexed_campaigns(rw.repo_index())['5910'], ['subaru-e-boxer-belt-tensioner'])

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
