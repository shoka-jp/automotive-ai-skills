"""Offline tests for the pages per car (scripts/build_car_pages.py). npm test runs this file too (tests/car-pages.test.js)."""
import contextlib
import copy
import json
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_car_pages as cars  # noqa: E402
import build_page_languages  # noqa: E402
import build_signs  # noqa: E402
import validate_site  # noqa: E402


def rows(code, first, last):
    return {'code': code, 'years': [first, last]}


def entry(key, filed, kind='recall', title='Acme One and Two (4WD) — brake recall (ABS may fail)', check='Ask first.'):
    ja = title.replace('Acme One and Two (4WD)', 'アクメ ワン・ツー（四輪駆動車）').replace('brake recall (ABS may fail)', 'ブレーキのリコール（ABSが効かないおそれ）')
    return {'id': key, 'severity': 'critical', 'evidence_type': kind, 'campaign_ids': list(filed), 'filed': filed, 'last_verified': '2026-12-01',
            'source_urls': ['https://example.com/' + key], 'localized': {
                'en': {'title': title, 'path': f'data/known-issues/{key}.html', 'scope': 'S', 'issue': 'I', 'checks': [check, 'Second.']},
                'ja': {'title': ja, 'path': f'data/known-issues/{key}.ja.html', 'scope': 'S', 'issue': 'I', 'checks': ['まず聞く。', '次。']}}}


def profile(key, en, ja, variants, entries, **windows):
    return {'id': key, 'label': {'en': en, 'ja': ja}, 'aliases': [], 'market': 'Japan', 'variants': variants, 'entry_ids': entries, **windows}


def bundle():
    """Acme One has two generations, Bolt Twin is the first one under another badge, and Acme Two only shares a reference with it."""
    several = {'9001': [rows('AA1', 2010, 2012)], '9002': [rows('AA1', 2012, 2016), rows('AA2', 2012, 2016), rows('BB1', 2015, 2016)], '9003': []}
    one = [rows('AA1', 2010, 2020), rows('AA2', 2010, 2020), {**rows('BB1', 2014, 2018), 'version': 'hybrid'}]
    return {'former_ids': {'one-old': 'one-a', 'gone': None}, 'profiles': [
        profile('one-a', 'Acme One AA1/AA2', 'アクメ ワン AA1/AA2', one, ['none', 'several', 'plain'],
                entry_windows={'several': [r for own in several.values() for r in own]}, notice_windows={'several': several}),
        profile('86', 'Acme One XA (e-MOTOR)', 'アクメ ワン XA系', [rows('XA9', 2021, 2022), rows('XA9', 2024, 2024)], ['plain']),
        profile('twin', 'Bolt Twin CC1', 'ボルト ツイン CC1', [rows('CC1', 2010, 2020)], ['plain', 'none', 'several'], sisters=['one-a'],
                entry_windows={'several': [rows('CC1', 2012, 2012)]}, notice_windows={'several': {'9001': [], '9002': [], '9003': [rows('CC1', 2012, 2012)]}}),
        profile('two', 'Acme Two DD1', 'アクメ ツー DD1', [rows('DD1', 2010, 2010)], ['none']),
    ], 'entries': {
        'several': entry('several', {'9001': '2014-01-10', '9002': '2018-05-20', '9003': '2024-03-01'}),
        'plain': entry('plain', {'改-94': '2016-07-07'}, 'improvement_measure'),
        'none': entry('none', {}, 'warranty_extension'),
    }}


LIGHTS = [{'id': 'charge', 'name': {'en': 'charge light', 'ja': '充電警告灯'}, 'hint': {'en': 'red battery', 'ja': '赤いバッテリー'}},
          {'id': 'abs', 'name': {'en': 'ABS light', 'ja': 'ABSの警告灯'}, 'hint': {'en': 'yellow letters', 'ja': '黄色い文字'}},
          {'id': 'unnamed', 'name': {'en': 'a warning light', 'ja': '警告灯'}, 'hint': {'en': 'not known which one', 'ja': 'どの警告灯かは不明'}}]
NOISE, SMELL = {'en': 'a noise', 'ja': '異音'}, {'en': 'a smell of fuel', 'ja': '燃料のにおい'}
STOP, ASK = {'en': 'Stop in a safe place.', 'ja': '安全な場所に止めてください。'}, {'en': 'Ask a dealer.', 'ja': '販売店に相談してください。'}


def with_signs(**signs):
    """The same cars with the signs of their references, as scripts/build_brief_data.py adds them. The fields that a sign leaves out here
    are an advice of this project for a sign that the notice names."""
    entries = {key: [build_signs.for_page({'now': STOP, 'from': 'notice', **sign}, LIGHTS) for sign in own] for key, own in signs.items()}
    return {**bundle(), 'signs': {'lights': [light['id'] for light in LIGHTS], 'entries': entries}}


@contextlib.contextmanager
def repository():
    """A folder with the two lists of cars as somebody writes them: words around the marks, and no car yet."""
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        (root / 'cars').mkdir()
        for name in cars.LIST_FILES.values():
            (root / name).write_text('# Cars\n\n{}\nold\n{}\n\n## Not here?\n'.format(*cars.LIST_MARKS), encoding='utf-8')
        yield root


def numbers(item):
    return [notice['id'] for group in item['groups'] for notice in group['notices']]


class CarData(unittest.TestCase):
    def setUp(self):
        self.data = cars.car_data(bundle())
        self.one = self.data['cars']['one-a']

    def test_the_newest_notice_comes_first_and_references_without_a_number_last(self):
        self.assertEqual([item['entry'] for item in self.one['items']], ['several', 'plain', 'none'])
        self.assertEqual(numbers(self.one['items'][0]), ['9002', '9001'], 'also inside a reference')
        # The date of a notice counts only for the cars it has a row for: 9003 of 2024 is not in the list of Acme One.
        self.assertEqual([numbers(item) for item in self.data['cars']['twin']['items']], [['9003'], ['改-94'], []])
        older = bundle()
        older['entries']['several']['filed'].update({'9001': '2013-01-01', '9002': '2015-01-01'})
        self.assertEqual([item['entry'] for item in cars.car_data(older)['cars']['one-a']['items']], ['plain', 'several', 'none'])

    def test_each_notice_has_its_codes_and_build_years_for_this_car(self):
        several, plain, none = self.one['items']
        self.assertEqual(several['groups'], [
            {'rows': [{'codes': ['AA1', 'AA2'], 'years': [[2012, 2016]]}, {'codes': ['BB1'], 'years': [[2015, 2016]], 'version': 'hybrid'}],
             'notices': [{'id': '9002', 'filed': '2018-05-20'}]},
            {'rows': [{'codes': ['AA1'], 'years': [[2010, 2012]]}], 'notices': [{'id': '9001', 'filed': '2014-01-10'}]}])
        # Without windows a reference has rows for the whole profile, and one without a number has them itself.
        whole = [{'codes': ['AA1', 'AA2'], 'years': [[2010, 2020]]}, {'codes': ['BB1'], 'years': [[2014, 2018]], 'version': 'hybrid'}]
        self.assertEqual(plain['groups'], [{'rows': whole, 'notices': [{'id': '改-94', 'filed': '2016-07-07'}]}])
        self.assertEqual(none['groups'], [{'rows': whole, 'notices': []}])
        self.assertEqual(self.one['codes'], whole)
        # Two production windows of one code stand in one row, and only codes with exactly the same years share it.
        self.assertEqual(cars.by_years([rows('A', 2019, 2020), rows('B', 2019, 2020), rows('A', 2022, 2023), rows('C', 2019, 2020)]),
                         [{'codes': ['A'], 'years': [[2019, 2020], [2022, 2023]]}, {'codes': ['B', 'C'], 'years': [[2019, 2020]]}])
        # A row for spare parts can lie over the row of the other cars, or beside it: the page shows one span.
        self.assertEqual(cars.by_years([rows('A', 2017, 2019), {**rows('A', 2012, 2020), 'spare': True}, rows('B', 2018, 2020), {**rows('B', 2012, 2017), 'spare': True}]),
                         [{'codes': ['A', 'B'], 'years': [[2012, 2020]]}])

    def test_notices_for_the_same_codes_and_years_stand_together(self):
        same = bundle()
        windows = same['profiles'][0]['notice_windows']['several']
        windows['9003'] = windows['9001']
        groups = cars.car_data(same)['cars']['one-a']['items'][0]['groups']
        self.assertEqual([[notice['id'] for notice in group['notices']] for group in groups], [['9003', '9001'], ['9002']], 'the newest one decides the order')
        # Where the numbers stand without their groups, as in the search snippet, the newest comes first.
        self.assertIn('recalls 9003, 9002 and 9001,', cars.description(cars.car_data(same), 'one-a', 'en'))

    def test_the_box_names_each_number_once_and_the_newest_first(self):
        found = {key: (car['numbers'], car['differ']) for key, car in self.data['cars'].items()}
        # Acme One has no row in 9003, and a reference without a number has nothing to look for.
        self.assertEqual(found, {'one-a': (['9002', '改-94', '9001'], True), '86': (['改-94'], False), 'twin': (['9003', '改-94'], True), 'two': ([], False)})
        same = bundle()
        same['profiles'][2]['entry_windows']['several'] = same['profiles'][2]['notice_windows']['several']['9003'] = [rows('CC1', 2010, 2020)]
        self.assertEqual(cars.car_data(same)['cars']['twin']['differ'], False, 'both are for every car of the profile')
        # The order in which the codes stand makes no difference.
        a, b = ({'rows': [{'codes': codes, 'years': [[2010, 2012]]}], 'notices': [{'id': number, 'filed': '2020-01-01'}]} for number, codes in (('1', ['A', 'B']), ('2', ['B', 'A'])))
        self.assertEqual(cars.numbers([{'entry': 'x', 'groups': [a]}, {'entry': 'y', 'groups': [b]}]), {'numbers': ['1', '2'], 'differ': False})

    def test_a_word_stands_beside_a_code_where_it_tells_the_cars_apart(self):
        versions = {'A': None, 'B': None, 'H': 'hybrid', 'I': 'hybrid'}
        same = [rows(code, 2015, 2021) for code in 'ABHI']
        # In the list of codes a hybrid has a row of its own, even with the same years.
        self.assertEqual(cars.by_years(same, versions, split=True),
                         [{'codes': ['A', 'B'], 'years': [[2015, 2021]]}, {'codes': ['H', 'I'], 'years': [[2015, 2021]], 'version': 'hybrid'}])
        # A notice for all of them needs no word, one only for hybrids does.
        self.assertEqual(cars.by_years(same, versions), [{'codes': ['A', 'B', 'H', 'I'], 'years': [[2015, 2021]]}])
        self.assertEqual(cars.by_years(same[2:], versions), [{'codes': ['H', 'I'], 'years': [[2015, 2021]], 'version': 'hybrid'}])

    def test_a_title_is_split_into_the_cars_and_what_can_happen(self):
        text = self.data['entries']['plain']
        self.assertEqual(text['en'], {'cars': 'Acme One and Two (4WD)', 'event': 'Brake recall (ABS may fail)', 'risk': 'ABS may fail', 'check': 'Ask first.', 'url': '/data/known-issues/plain.html'})
        self.assertEqual(text['ja'], {'cars': 'アクメ ワン・ツー（四輪駆動車）', 'event': 'ブレーキのリコール（ABSが効かないおそれ）', 'risk': 'ABSが効かないおそれ', 'check': 'まず聞く。', 'url': '/data/known-issues/plain.ja.html'})
        self.assertEqual([cars.risk(event) for event in ('Brake recall (ABS) of 2016 (wheel may lock)', 'Brake recall (ABS) of 2016')], ['Wheel may lock', 'Brake recall (ABS) of 2016'])
        broken = bundle()
        broken['entries']['plain']['localized']['ja']['title'] = 'ダッシュのない題名'
        with self.assertRaisesRegex(AssertionError, 'plain/ja: .* — '):
            cars.car_data(broken)

    def test_an_entry_knows_the_pages_of_its_cars(self):
        self.assertEqual({key: value['on'] for key, value in self.data['entries'].items()},
                         {'several': ['one-a', 'twin'], 'plain': ['one-a', '86', 'twin'], 'none': ['one-a', 'twin', 'two']})

    def test_the_other_generations_come_first_and_then_the_same_car_under_another_badge(self):
        related = {key: car['related'] for key, car in self.data['cars'].items()}
        self.assertEqual(related, {'one-a': ['86', 'twin'], '86': ['one-a'], 'twin': ['one-a'], 'two': []}, 'one of the two profiles names the other')
        # It does not depend on the references: a new recall of one of them changes nothing, and the same recalls make no sisters.
        fewer, unnamed, wrong = bundle(), bundle(), bundle()
        fewer['profiles'][2]['entry_ids'] = ['plain']
        self.assertEqual({key: car['related'] for key, car in cars.car_data(fewer)['cars'].items()}, related)
        del unnamed['profiles'][2]['sisters']
        self.assertEqual(cars.car_data(unnamed)['cars']['twin']['related'], [])
        wrong['profiles'][2]['sisters'] = ['one-z']
        with self.assertRaisesRegex(AssertionError, 'twin: sisters names one-z'):
            cars.car_data(wrong)
        # "Spacia" and "Spacia Base", "XV / Impreza" and "Crosstrek / Impreza": one shared name is enough, a shared word is not.
        for a, b, same in (('Acme Spacia MK53S', 'Acme Spacia Base MK53S', True), ('Acme XV / Impreza MK53S', 'Acme Crosstrek / Impreza MK53S', True),
                           ('Acme CX-5 MK5 diesel', 'Acme CX-7 MK53S', False), ('Acme Step WGN MK53S', 'Acme N WGN MK53S', False),
                           ('Acme One MK53S', 'Bolt One MK53S', False)):
            names = [cars.model_names({'label': {'en': label}, 'variants': [rows('MK53S', 2010, 2011)]}) for label in (a, b)]
            self.assertEqual(cars.same_model(*names), same, (a, b))

    def test_the_cars_are_grouped_by_maker(self):
        self.assertEqual([(m['en'], m['ja'], m['cars']) for m in self.data['makers']], [('Acme', 'アクメ', ['one-a', '86', 'two']), ('Bolt', 'ボルト', ['twin'])])
        # The known makers have a fixed order, and a new one needs no change here.
        order = [cars.maker_order(name) for name in ('Toyota', 'Nissan', 'Daihatsu', 'Acme', 'Bolt')]
        self.assertEqual(order, sorted(order))
        mixed = bundle()
        mixed['profiles'][1]['label']['ja'] = 'エース ワン XA系'
        with self.assertRaisesRegex(AssertionError, 'Acme'):
            cars.car_data(mixed)

    def test_the_page_knows_whether_there_is_any_notice_and_when_the_sources_were_checked(self):
        self.assertEqual([car['filed'] for car in self.data['cars'].values()], [True, True, True, False])
        self.assertEqual([car['built'] for car in self.data['cars'].values()], [[2010, 2020], [2021, 2024], [2010, 2020], [2010]])
        # The buyer asks for the records of so many pieces of work. Manufacturer information is none.
        self.assertEqual([car['work'] for car in self.data['cars'].values()], [3, 1, 3, 1])
        self.assertEqual([car['unnumbered'] for car in self.data['cars'].values()], [True, False, True, True])
        dated = bundle()
        dated['entries']['none']['evidence_type'] = 'manufacturer_specification'
        self.assertEqual([car['work'] for car in cars.car_data(dated)['cars'].values()], [2, 1, 2, 0])
        dated['entries']['plain']['last_verified'] = '2026-10-30'
        self.assertEqual([car['checked'] for car in cars.car_data(dated)['cars'].values()], [['2026-10-30', '2026-12-01'], ['2026-10-30'], ['2026-10-30', '2026-12-01'], ['2026-12-01']])


    def test_the_file_has_one_line_for_each_maker_car_and_entry(self):
        with repository() as root:
            text = cars.files(bundle(), root)['_data/cars.json']
        self.assertEqual(json.loads(text), self.data)
        self.assertEqual(sum(line.startswith('  ') for line in text.split('\n')), 2 + 4 + 3 + 2)


class Cards(unittest.TestCase):
    """A card shows the first point of the checklist without what the box at the top of the page says for every notice."""
    # Recalls 9001 and 9002 of cars built up to October 2014, so the card shows these numbers and this month.
    SAID = {'en': (
        "Enter the chassis number in Acme's recall lookup and look for recall 9001.",
        "Whatever the build date, enter the chassis number in Acme's recall lookup and look for improvement measure 9001 (改善対策 9001), or 9002 on a Two DD1.",
        "Before any test drive, enter the chassis number in the maker's recall lookup (Acme for the One, Bolt for the Twin).",
        "Before any test drive, enter the chassis number in Acme's recall lookup and read the result for every recall number that appears, above all 9001 and 9002.",
        'Look for improvement measure 9001 and, on a Step WGN RP1 to RP5, also for 9002.', 'On an RX-8, look for recalls 9001 and 9002; on a Two, look for 9002.',
        'For a hybrid built up to October 2014, look for recalls 9001 and 9002 (One AA1), or for 9002 (Two DD1 and DD2).',
        'A repair done since 2026-04-01 is shown there as "実施済" (done).', 'A repair done since 2026-04-01 is shown there as "実施済み" (done) with the repair date, also for older notices like these.',
        'Since 2026-04-01, finished repairs are shown there as "実施済" (done); this recall leaves no mark on the car.', "Acme's lookup shows a repair done since 2026-04-01 as \"実施済\" (done).",
        'Acme says that a finished repair can take two weeks or more to appear.', "Acme's call centre (0120-123-456) can tell you the status too.",
        'The lookup covers both.', 'The repair is free.', 'If the recall is done, ask for the record.'), 'ja': (
        'アクメのリコール対象検索に車台番号を入力し、リコール9001を探す。', '製作日にかかわらず、アクメのリコール対象検索に車台番号を入力し、改善対策9001（ツーDD1では9002）を探す。',
        '試乗の前に、メーカーのリコール対象検索（ワンはアクメ、ツインはボルト）に車台番号を入力する。', 'アクメ（ツインはボルト）のリコール対象検索に車台番号を入力し、出てきた届出番号ごとに結果を読む。',
        'とくに見るのは、9001・9002である。', '改善対策9001を探し、ステップワゴンRP1〜RP5では9002も探す。', 'RX-8では9001と9002、ツーでは9002を探す。',
        '2014年10月までに作られたハイブリッド車では、ワンAA1なら9001・9002、ツーDD1/DD2なら9002を探す。',
        '2026年4月1日以降に行った改善は「実施済」と表示される。', '2026年4月1日以降に行った改善は、9001のような以前の届出でも、修理日とともに「実施済み」と表示される。',
        '2026年4月1日以降、改善が済んだ車は「実施済」と表示される。', 'このリコールでは、車に目印が付かない。', 'アクメの検索では、2026年4月1日以降に行った改善が「実施済」と表示される。',
        'アクメは、作業の後、検索結果に反映されるまで2週間以上かかる場合があるとしている。', '実施状況はアクメコールセンター（0120-123-456）でも確認できる。',
        '検索は、どちらにも対応している。', '修理は無料である。', '実施済みなら記録を求める。')}
    # Another number, another date, a campaign without a number, or anything else to know.
    OWN = {'en': (
        "Enter the chassis number in Acme's recall lookup and look for recall 9001, even if recall 8000 was done.", "Enter the chassis number in Acme's recall lookup and look for recalls 9001 and 8000.",
        'On a One built up to May 2012, look for recall 9002 too.', 'On a car with four-wheel drive, look for recall 9002.', 'Look for recalls 9001 and 9002: in both the engine may stall.',
        "Enter the chassis number in Acme's recall lookup and look for the service campaign (サービスキャンペーン) that began on 2025-06-20.",
        "Before any test drive after 2025, enter the chassis number in Acme's recall lookup.", 'Look for recall 9001 and do not drive the car.',
        'A repair done since 2026-04-01 is shown there as "実施済" (done), and so is a car that only got the new program.', 'Check the dealer record even if the lookup says "実施済": a heat shield is only a temporary step.',
        'A finished recall 9001 does not settle 9002.', 'The repair is free, but the parts are not ready.', 'Do not rely on P.'), 'ja': (
        'アクメのリコール対象検索に車台番号を入力し、リコール9001と8000を探す。', '2012年5月までに作られたワンでは、9002も探す。', '四輪駆動車では、9002も探す。', 'ディーゼルでは9002を探す。', '同じエアコンのリコール9001と9002を探す。',
        'アクメのリコール対象検索に車台番号を入力し、2025年6月20日に始まった「サービスキャンペーン」を探す。', 'リコール8000では、9001も探す。', '8000が済んでいても、9001の対象外とは言えない。',
        'このリコールでは、車に目印が付かないが、番号は記録に残る。', 'プログラムだけの車も「実施済」と表示される。', '「実施済」と出ても、販売店の作業記録を確かめる。', '修理は無料であるが、部品はまだない。', 'Pに入れただけで安心しない。')}

    def card(self, lang, *sentences):
        one = entry('one', {'9001': '2014-01-10', '改-9002': '2018-05-20'}, title='Acme One built up to October 2014 — brake recall')
        one['localized']['ja']['title'] = 'アクメ ワン（2014年10月までに製作） — ブレーキのリコール'
        one['localized'][lang]['checks'][0] = (' ' if lang == 'en' else '').join(sentences)
        return cars.for_card(one, lang, one['localized'][lang]['title'].split(' — ')[0])

    def test_a_sentence_of_the_box_is_left_out(self):
        for lang, sentences in self.SAID.items():
            for sentence in sentences:
                self.assertEqual(self.card(lang, sentence), '', sentence)
            self.assertEqual(self.card(lang, *sentences), '', 'and all of them together')

    def test_a_sentence_with_anything_of_its_own_stays_whole(self):
        for lang, sentences in self.OWN.items():
            for sentence in sentences:
                self.assertEqual(self.card(lang, sentence), sentence)
            mixed = [text for pair in zip(self.SAID[lang], sentences) for text in pair]
            self.assertEqual(self.card(lang, *mixed), (' ' if lang == 'en' else '').join(sentences), 'also between others, in the same order')

    def test_a_card_without_a_rest_has_no_line(self):
        one = bundle()
        for lang in ('en', 'ja'):
            one['entries']['plain']['localized'][lang]['checks'][0] = self.SAID[lang][-2]
        found = cars.car_data(one)['entries']
        self.assertEqual([sorted(found['plain'][lang]) for lang in ('en', 'ja')], [['cars', 'event', 'risk', 'url']] * 2)
        self.assertIn('check', found['several']['en'])

    def test_a_japanese_card_says_repair_as_the_box_does(self):
        self.assertEqual(self.card('ja', '9001の改善では不十分だった。', '改善対策は、リコールではない。', '「改善済み」と言われても、改善の記録を見る。'),
                         '9001の修理では不十分だった。改善対策は、リコールではない。「改善済み」と言われても、修理の記録を見る。')


class Signs(unittest.TestCase):
    """What a driver can notice, on the page of each car: the sign, then what to do now, then the notices with their codes and years."""

    def car(self, key='one-a', **signs):
        return cars.car_data(with_signs(**signs))['cars'][key]

    def test_the_lights_come_first_and_then_the_newest_notice(self):
        car = self.car(several=[{'other': [NOISE]}], plain=[{'other': [SMELL]}, {'lights': ['unnamed'], 'other': [SMELL]}], none=[{'lights': ['abs']}, {'lights': ['charge']}])
        self.assertEqual([[(item['entry'], item['sign']) for item in block] for block in car['signs']], [[('none', 1)], [('none', 0)], [('plain', 1)], [('several', 0)], [('plain', 0)]])
        # Of the signs without a light, those for the fire service come first.
        fire = {'other': [SMELL], 'now': {'en': 'Get out and call 119.', 'ja': '車から離れて119番に通報してください。'}}
        self.assertEqual([[item['entry'] for item in block] for block in self.car(several=[{'other': [NOISE]}], plain=[fire], none=[{'lights': ['abs']}])['signs']], [['none'], ['plain'], ['several']])

    def test_a_sign_has_the_numbers_codes_and_years_that_it_is_about(self):
        signs = {'several': [{'other': [NOISE], 'notices': ['9001']}, {'other': [SMELL], 'codes': ['BB1', 'CC1']}, {'lights': ['abs']}]}
        self.assertEqual([(item['sign'], item['numbers'], item['rows']) for block in self.car(**signs)['signs'] for item in block], [
            (2, ['9002', '9001'], [{'codes': ['AA1'], 'years': [[2010, 2016]]}, {'codes': ['AA2'], 'years': [[2012, 2016]]}, {'codes': ['BB1'], 'years': [[2015, 2016]], 'version': 'hybrid'}]),
            (0, ['9001'], [{'codes': ['AA1'], 'years': [[2010, 2012]]}]),
            (1, ['9002'], [{'codes': ['BB1'], 'years': [[2015, 2016]], 'version': 'hybrid'}])], '9001 has no row for BB1')
        # The other car has only 9003, so the sign of 9001 is not on its page.
        self.assertEqual([(item['sign'], item['numbers']) for block in self.car('twin', **signs)['signs'] for item in block], [(2, ['9003']), (1, ['9003'])])
        # Two faults can share one number, and only one of them is about the later cars: each code keeps the years that are left for it, or goes.
        def left(*years, **more):
            return [(item['numbers'], [(row['codes'], row['years']) for row in item['rows']]) for block in self.car(several=[{'other': [NOISE], 'years': list(years), **more}])['signs'] for item in block]
        self.assertEqual(left(2015, 2020), [(['9002'], [(['AA1', 'AA2', 'BB1'], [[2015, 2016]])])], '9001 ends in 2012')
        self.assertEqual(left(2009, 2012), [(['9002', '9001'], [(['AA1'], [[2010, 2012]]), (['AA2'], [[2012, 2012]])])])
        with self.assertRaisesRegex(AssertionError, '^several: signs 1 is on the page of no car: '):
            left(2017, 2018)  # years that a text names for something else would hide the sign everywhere
        self.assertEqual(left(2015, 2015, codes=['BB1']), [(['9002'], [(['BB1'], [[2015, 2015]])])])

    def test_references_with_the_same_sign_and_the_same_advice_stand_together(self):
        sign = {'lights': ['charge'], 'other': [NOISE]}
        for change, blocks in (({}, 1), ({'from': 'project'}, 1), ({'only': SMELL}, 1), ({'now': ASK}, 2), ({'from': 'maker'}, 2), ({'other': [SMELL]}, 2)):
            self.assertEqual(len(self.car(several=[sign], none=[{**sign, **change}])['signs']), blocks, change)

    def test_a_sign_that_none_of_the_numbers_is_about_says_so(self):
        trace = {'other': [NOISE], 'notices': []}
        [[alone]] = self.car(several=[trace])['signs']
        self.assertEqual((alone['elsewhere'], alone['numbers'], [row['codes'] for row in alone['rows']]), (True, [], [['AA1'], ['AA2'], ['BB1']]))
        # Beside a reference whose number is about it, this says nothing.
        [block] = self.car(several=[trace], plain=[{'other': [NOISE]}])['signs']
        self.assertEqual([item['entry'] for item in block], ['plain'])

    def test_the_numbers_without_a_sign_are_listed(self):
        self.assertEqual(self.car(several=[{'other': [NOISE], 'notices': ['9001']}])['signless'], ['9002', '改-94'])
        self.assertEqual(self.car(several=[{'other': [NOISE]}], plain=[{'other': [NOISE], 'notices': []}])['signless'], ['改-94'])
        car = self.car()
        self.assertEqual((car['signs'], car['signless'], 'line' in car), ([], ['9002', '改-94', '9001'], False), 'without a sign, no line leads there')

    def test_the_line_at_the_top_has_as_many_lights_as_fit(self):
        self.assertEqual(self.car(several=[{'other': [NOISE]}], none=[{'lights': ['charge']}])['line'], {'en': 'charge light (red battery), a noise', 'ja': '充電警告灯（赤いバッテリー）、異音'})
        # A light that no text names says something only where no other light stands.
        self.assertEqual(self.car(several=[{'lights': ['unnamed'], 'other': [NOISE]}])['line'], {'en': 'a warning light, a noise', 'ja': '警告灯、異音'})
        self.assertEqual(self.car(several=[{'lights': ['unnamed'], 'other': [NOISE]}], none=[{'lights': ['abs']}])['line']['en'], 'ABS light (yellow letters), a noise')
        first, second, noise = {'light': 'a', 'name': 'あ' * 10, 'hint': 'い' * 10}, {'light': 'b', 'name': 'う' * 10}, {'name': 'え' * 10}
        for names, expected in (([first, second, noise], 'あ' * 10 + '、' + 'う' * 10 + 'など'), ([first, noise], 'あ' * 10 + '（' + 'い' * 10 + '）など'), ([{**noise, 'name': 'え' * 40}, noise], 'え' * 40 + 'など')):
            self.assertEqual(cars.line(names, 'ja'), expected)

    def test_the_description_has_the_names_of_the_signs(self):
        # People search for the name of the light together with "recall" and their car.
        data = cars.car_data(with_signs(several=[{'lights': ['unnamed'], 'other': [NOISE]}], none=[{'lights': ['charge']}]))
        self.assertEqual(cars.description(data, 'two', 'en'), 'Acme Two DD1 for the Japanese market, built 2010: warranty extension. Signs: charge light. ' + cars.CONTENTS['en'][0])
        self.assertEqual(cars.description(data, 'twin', 'ja'), 'ボルト ツイン CC1（2010〜2020年製）のリコール9003、改善対策94、保証期間延長。症状：充電警告灯、異音。' + cars.CONTENTS['ja'][0])
        # A long one has less about the page, and then fewer signs that are no lights, but always the lights.
        other = [{'en': letter * 60, 'ja': letter * 40} for letter in 'xy']
        data = cars.car_data(with_signs(several=[{'lights': ['charge'], 'other': other}]))
        for lang, contents in (('en', cars.CONTENTS['en']), ('ja', cars.CONTENTS['ja'])):
            text = cars.description(data, 'one-a', lang)
            self.assertLessEqual(len(text), cars.SNIPPET[lang])
            self.assertIn({'en': 'Signs: charge light', 'ja': '症状：充電警告灯'}[lang], text)
            self.assertTrue(text.endswith(contents))


class Pages(unittest.TestCase):
    def test_a_page_has_only_front_matter(self):
        pages = cars.pages(cars.car_data(bundle()))
        self.assertEqual(sorted(pages), sorted(f'cars/{key}{lang}.md' for key in ('one-a', '86', 'twin', 'two', 'one-old', 'gone') for lang in ('', '.ja')))
        pages = {name: text for name, text in pages.items() if 'old' not in name and 'gone' not in name}
        for name, text in pages.items():
            self.assertTrue(text.startswith('---\n') and text.endswith('\n---\n') and text.count('---\n') == 2, name)
            self.assertIn('build_brief_data.py', text, 'says where it comes from')
            data = yaml.safe_load(text.split('---\n')[1])
            self.assertEqual(sorted(data), ['car', 'description', 'layout', 'title'], name)
            self.assertEqual((data['layout'], data['car']), ('car', Path(name).name.split('.')[0]), 'the car 86 is text, not a number')
        front = {name: yaml.safe_load(text.split('---\n')[1]) for name, text in pages.items()}
        self.assertEqual(front['cars/one-a.md']['title'], 'Acme One AA1/AA2: recalls and used-car checks')
        self.assertEqual(front['cars/one-a.ja.md']['title'], 'アクメ ワン AA1/AA2 のリコールと中古車の確認点')
        self.assertEqual(front['cars/86.ja.md']['title'], 'アクメ ワン XA系のリコールと中古車の確認点', 'no space after a Japanese letter')
        # No two pages may share a search snippet.
        self.assertEqual(len({page['description'] for page in front.values()}), len(front))

    def test_the_description_names_the_kinds_the_newest_numbers_and_the_years(self):
        data = cars.car_data(bundle())
        self.assertEqual(cars.description(data, 'one-a', 'en'), 'Acme One AA1/AA2 for the Japanese market, built 2010–2020: recalls 9002 and 9001, improvement measure 94, warranty extension. '
                         'What can happen, which codes and years, what to check before buying, and the official list.')
        self.assertEqual(cars.description(data, 'one-a', 'ja'), 'アクメ ワン AA1/AA2（2010〜2020年製）のリコール9002・9001、改善対策94、保証期間延長。起こること、対象の型式と製造年、購入前に確かめること、国土交通省の届出一覧へのリンクをまとめています。')
        self.assertIn('built 2010:', cars.description(data, 'two', 'en'))
        self.assertIn('（2010年製）', cars.description(data, 'two', 'ja'))
        # Of many numbers only the newest four stand there.
        many = bundle()
        many['entries']['plain'].update(evidence_type='recall', campaign_ids=[str(n) for n in range(1, 7)], filed={str(n): f'2020-01-0{n}' for n in range(1, 7)})
        for one in many['profiles']:
            one.setdefault('notice_windows', {})['plain'] = {str(n): one['variants'] for n in range(1, 7)}
        self.assertIn('recalls 6, 5, 4, 3 and others,', cars.description(cars.car_data(many), 'one-a', 'en'))
        self.assertIn('リコール6・5・4・3など、', cars.description(cars.car_data(many), 'one-a', 'ja'))

    def test_an_old_address_leads_on(self):
        pages = cars.pages(cars.car_data(bundle()))
        front = {name: yaml.safe_load(pages[f'cars/{name}.md'].split('---\n')[1]) for name in ('one-old', 'one-old.ja', 'gone', 'gone.ja')}
        self.assertEqual({name: (page['layout'], page['to']) for name, page in front.items()}, {
            'one-old': ('moved', '/cars/one-a.html'), 'one-old.ja': ('moved', '/cars/one-a.ja.html'), 'gone': ('moved', '/cars/'), 'gone.ja': ('moved', '/cars/README.ja.html')})
        self.assertEqual(front['one-old.ja']['title'], 'アクメ ワン AA1/AA2 のリコールと中古車の確認点')
        self.assertTrue(all(page['noindex'] and page['description'] and page['title'] for page in front.values()), front)
        for wrong, message in (({'one-old': 'nowhere'}, 'nowhere'), ({'one-a': 'twin'}, 'one-a')):
            with self.assertRaisesRegex(AssertionError, 'former_ids.*' + message):
                cars.car_data({**bundle(), 'former_ids': wrong})

    def test_a_public_address_cannot_disappear(self):
        def write(files):
            for name, text in files.items():
                (root / name).parent.mkdir(exist_ok=True)
                (root / name).write_text(text, encoding='utf-8')
        with repository() as root:
            write(cars.files(bundle(), root))
            for change in (lambda b: b['profiles'].pop(), lambda b: b['profiles'][1].update(id='one-xa'), lambda b: b['former_ids'].pop('gone')):
                changed = bundle()
                change(changed)
                with self.assertRaisesRegex(AssertionError, r'cars/(two|86|gone)\.html .*former_ids'):
                    cars.files(changed, root)
                # Marks of a merge conflict in the generated file change nothing.
                before = (root / '_data/cars.json').read_text(encoding='utf-8')
                (root / '_data/cars.json').write_text('<<<<<<< HEAD\n' + before.replace('"entries"', '=======\n"entries"'), encoding='utf-8')
                with self.assertRaisesRegex(AssertionError, 'former_ids'):
                    cars.files(changed, root)
                (root / '_data/cars.json').write_text(before, encoding='utf-8')
            renamed = bundle()
            renamed['profiles'][1]['id'] = 'one-xa'
            renamed['former_ids']['86'] = 'one-xa'
            self.assertIn('to: "/cars/one-xa.ja.html"', cars.files(renamed, root)['cars/86.ja.md'])

    def test_only_the_generated_pages_of_a_car_that_is_gone_have_to_go(self):
        with repository() as root:
            for name in ('lost.ja.md', 'one-a.md'):
                (root / 'cars' / name).write_text('Text\n', encoding='utf-8')
            files = cars.files(bundle(), root)
            self.assertEqual([name for name, text in files.items() if text is None], ['cars/lost.ja.md'])
            self.assertEqual({name for name, text in files.items() if text},
                             {'_data/cars.json', *cars.LIST_FILES.values(), *(f'cars/{key}{lang}.md' for key in ('one-a', '86', 'twin', 'two', 'one-old', 'gone') for lang in ('', '.ja'))})
            changed = copy.deepcopy(bundle())
            changed['entries']['plain']['localized']['en']['checks'][0] = 'New first point.'
            self.assertEqual([name for name, text in cars.files(changed, root).items() if text != files[name]], ['_data/cars.json'], 'a new text changes no page file')

    def test_the_lists_on_github_have_every_car_under_its_maker(self):
        self.assertEqual(cars.car_list(cars.car_data(bundle()), {'list_years': 'Build years.', 'dash': '–'}, 'en'), '''\
<p class="car-note">Build years.</p>

<div class="res-grid car-list" markdown="1">
<div class="res-block" markdown="1">

### Acme

- [One AA1/AA2](https://shoka-jp.github.io/automotive-ai-skills/cars/one-a.html) <span>2010–2020</span>
- [One XA (e-MOTOR)](https://shoka-jp.github.io/automotive-ai-skills/cars/86.html) <span>2021–2024</span>
- [Two DD1](https://shoka-jp.github.io/automotive-ai-skills/cars/two.html) <span>2010</span>

</div>
<div class="res-block" markdown="1">

### Bolt

- [Twin CC1](https://shoka-jp.github.io/automotive-ai-skills/cars/twin.html) <span>2010–2020</span>

</div>
</div>
''')

    def test_a_new_car_appears_in_both_lists(self):
        more = bundle()
        more['profiles'].append(profile('one-b', 'Acme One BB9', 'アクメ ワン BB9系', [rows('BB9', 2021, 2023)], ['plain']))
        with repository() as root:
            before, after = cars.files(bundle(), root), cars.files(more, root)
        for lang, above, line in (
                ('en', '- [One AA1/AA2](', '- [One BB9](https://shoka-jp.github.io/automotive-ai-skills/cars/one-b.html) <span>2021–2023</span>'),
                ('ja', '- [ワン AA1/AA2](', '- [ワン BB9系](https://shoka-jp.github.io/automotive-ai-skills/cars/one-b.ja.html) <span>2021〜2023</span>')):
            old, new = (files[cars.LIST_FILES[lang]].split('\n') for files in (before, after))
            place = new.index(line)
            self.assertEqual(new[:place] + new[place + 1:], old, 'nothing else changes')
            self.assertTrue(new[place - 1].startswith(above), new[place - 1])
            self.assertEqual((new[0], new[-2]), ('# Cars', '## Not here?'), 'the words around the list stay')

    def test_a_list_without_its_place_stops_with_the_name_of_the_file(self):
        for name in cars.LIST_FILES.values():
            with repository() as root, self.assertRaisesRegex(AssertionError, f'^{name}: '):
                (root / name).write_text('# Cars\n', encoding='utf-8')
                cars.files(bundle(), root)

    def test_the_names_of_the_kinds_are_those_on_the_page(self):
        texts = yaml.safe_load((ROOT / '_data/car_texts.yml').read_text(encoding='utf-8'))
        self.assertEqual(sorted(texts['en']), sorted(texts['ja']), 'both languages have the same texts')
        # Only a reader of the English page needs the Japanese sentences for the seller, the meaning of 未実施 and the way from abroad; "this number" is
        # English grammar.
        shown = {'number_say', 'not_done', 'open_say', 'records_say', 'look_number', 'abroad', 'abroad_text', 'abroad_url'}
        self.assertEqual(set(texts['en']['steps']) - set(texts['ja']['steps']), shown)
        self.assertEqual(set(texts['ja']['steps']) - set(texts['en']['steps']), set())
        # The same goes for the sentence with which somebody shows the Japanese name of a sign to a dealer.
        self.assertEqual(set(texts['en']['signs']) ^ set(texts['ja']['signs']), {'say', 'say_text'})
        for lang, suffix in (('en', ''), ('ja', '.ja')):
            signs = texts[lang]['signs']
            self.assertEqual((signs['stopped'].count('PAGE'), signs['stopped_url']), (1, f'/docs/car-stopped{suffix}.html'))
            self.assertIn(f"\n# {signs['stopped_page']}\n", (ROOT / f'docs/car-stopped{suffix}.md').read_text(encoding='utf-8'), 'the link has the title of the page')
            # A maker can ask for less than the checklist and the symptom card. The rule of those two stands above the signs, in their words.
            self.assertIn({'en': 'do not drive, not even to the workshop. Call.', 'ja': '工場までも運転しないで、電話してください。'}[lang], signs['first'])
        for key in ('number', 'records'):
            self.assertIn(f"「{texts['en']['steps'][key + '_say'].rstrip('。')}」と頼みます", texts['ja']['steps'][key + '_text'], 'both pages ask the seller with the same words')
        # Every word that a profile puts beside a code exists in both languages.
        profiles = yaml.safe_load((ROOT / 'data/vehicle-profiles.yaml').read_text(encoding='utf-8'))['profiles']
        used = {variant['version'] for profile in profiles for variant in profile['variants'] if 'version' in variant}
        self.assertEqual(used, set(texts['en']['versions']))
        self.assertEqual(used, set(texts['ja']['versions']))
        self.assertEqual({kind: (name.capitalize(), ja) for kind, (name, ja) in cars.KINDS.items()},
                         {kind: (name, texts['ja']['kinds'][kind]) for kind, name in texts['en']['kinds'].items()})


class BuiltSite(unittest.TestCase):
    """scripts/validate_site.py compares the built pages with _data/cars.json."""

    def setUp(self):
        self.data = cars.car_data(with_signs(several=[{'lights': ['charge'], 'other': [NOISE], 'notices': ['9001']}], plain=[{'other': [SMELL], 'now': ASK}, {'other': [NOISE], 'now': ASK, 'notices': []}]))
        base, self.html = '/automotive-ai-skills', {}
        def links(urls):
            return ''.join(f'<a href="{url.replace("&", "&amp;")}">x</a>' for url in urls)
        def signs(car, lang, checklist):
            parts = []
            for block in car['signs']:
                sign = self.data['entries'][block[0]['entry']]['signs'][block[0]['sign']][lang]
                parts.append(f"<h3>{', '.join(name['name'].capitalize() for name in sign['names'])}</h3><p>{sign['now']}</p>"
                             + ''.join(('<p>Not on this page' if 'elsewhere' in item else f'<p><a href="#{item["entry"]}">{item["numbers"]}</a>') + f': {[row["codes"] for row in item["rows"]]}</p>' for item in block))
            return (f'<p><a href="#signs"><b>?</b> {car["line"][lang]}</a></p>' if parts else '') + f'<section class="x" id="signs">{"".join(parts) + links([checklist]) if parts else "None."}</section>'
        for lang, suffix, index in (('en', '', 'cars/index.html'), ('ja', '.ja', 'cars/README.ja.html')):
            urls = [f'{base}/cars/{key}{suffix}.html' for key in self.data['cars']]
            self.html[index] = links(validate_site.ORIGIN + url for url in urls)
            self.html.setdefault('index.html', links(urls))
            for key, car in self.data['cars'].items():
                builder, codes = f'{base}/tools/vehicle-brief{suffix}.html?vehicle={key}&task=buy&market=Japan', [code for row in car['codes'] for code in row['codes']]
                self.html[f'cars/{key}{suffix}.html'] = signs(car, lang, builder.replace('task=buy', 'task=symptom')) + ' '.join(n for item in car['items'] for n in numbers(item)) + links(
                    [base + self.data['entries'][item['entry']][lang]['url'] for item in car['items']]
                    + [self.data['official'] + code for code in codes]
                    + [builder] + [f'{builder}#code={code}' for code in codes if len(set(codes)) > 1])
            for key, entry in self.data['entries'].items():
                self.html[entry[lang]['url'].lstrip('/')] = links(f'{base}/cars/{car}{suffix}.html' for car in entry['on'])

    def problems(self, **changes):
        html = {**self.html, **changes}
        return validate_site.car_problems({path: validate_site.Page(text) for path, text in html.items() if text is not None}, self.data)

    def test_a_complete_site_passes(self):
        self.assertEqual(self.problems(), [])

    def test_whatever_is_missing_on_a_page_is_named(self):
        page = self.html['cars/one-a.ja.html']
        for text, expected in (
                (None, 'not built'), (page.replace('9001', ''), '9001'), (page.replace('model_name=-BB1', ''), 'BB1'),
                (page.replace('plain.ja.html', 'plain.html'), 'plain'), (page.replace('vehicle=one-a', 'vehicle=two'), 'builder'),
                (page.replace('&amp;market=Japan', ''), 'builder'), (page.replace('#code=AA1', ''), 'one model code'), (page.replace('#code=AA1', '#code=AA9'), 'one model code')):
            found = self.problems(**{'cars/one-a.ja.html': text})
            self.assertTrue(found and all('cars/one-a.ja.html' in problem for problem in found), found)
            self.assertIn(expected, ' '.join(found))

    def test_a_sign_that_is_missing_or_in_the_wrong_place_is_named(self):
        # A template that asks for a wrong field leaves an empty heading behind, and the page looks finished.
        page = self.html['cars/one-a.ja.html']
        now, notice = '<p>安全な場所に止めてください。</p>', '<p><a href="#several">[\'9001\']</a>: [[\'AA1\']]</p>'
        self.assertIn(now + notice, page)
        for text, expected in (
                (page.replace('充電警告灯, 異音', ''), 'lacks 充電警告灯'), (page.replace(now, '<p></p>'), 'lacks 安全な場所に'), (page.replace(now + notice, notice + now), 'lacks 9001, or has it in the wrong place'),
                (page.replace("[['AA1']]", ''), 'in the wrong place'), (page.replace('#several', '#plain'), 'no link to several'), (page.replace('id="signs"', ''), 'the section of the signs is missing'),
                (page.replace('<b>?</b> 充電警告灯', ''), 'the line at the top does not name the signs'), (page.replace('href="#signs"', 'href="#"'), 'the line at the top does not name the signs')):
            [found] = self.problems(**{'cars/one-a.ja.html': text})
            self.assertRegex(found, f'^cars/one-a.ja.html: .*{expected}')
        [found] = self.problems(**{'cars/two.html': self.html['cars/two.html'] + '<a href="#signs">A noise</a>'})
        self.assertRegex(found, '^cars/two.html: a line at the top leads to signs')

    def test_one_link_below_the_signs_leads_to_the_checklist_for_a_symptom(self):
        page, other = self.html['cars/one-a.ja.html'], self.html['cars/two.html']
        link = '<a href="/automotive-ai-skills/tools/vehicle-brief.ja.html?vehicle=one-a&amp;task=symptom&amp;market=Japan">x</a>'
        self.assertIn(link + '</section>', page)
        for name, text in (
                ('missing', page.replace(link, '')), ('twice', page.replace(link, link * 2)), ('above a sign', page.replace(link, '').replace('<h3>', link + '<h3>', 1)),
                ('outside', page.replace(link, '') + link), ('another car', page.replace(link, link.replace('one-a', 'twin'))), ('another goal', page.replace('task=symptom', 'task=recall')),
                ('another language', page.replace(link, link.replace('.ja.html', '.html')))):
            with self.subTest(name):
                [found] = self.problems(**{'cars/one-a.ja.html': text})
                self.assertEqual(found, 'cars/one-a.ja.html: one link to the checklist for a symptom has to stand below the signs, and none where there is no sign')
        # A page without a sign has nothing to put in order.
        self.assertNotIn('task=symptom', other)
        [found] = self.problems(**{'cars/two.html': other.replace('None.', 'None.' + link.replace('one-a', 'two').replace('.ja.html', '.html'))})
        self.assertRegex(found, '^cars/two.html: one link to the checklist')

    def test_a_link_that_opens_the_builder_with_a_car_names_the_market(self):
        # Without the market the checklist attaches nothing, and the reader sees an empty one.
        base = 'https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief'
        page = validate_site.Page(''.join(f'<a href="{url}">x</a>' for url in (
            f'{base}.ja.html?vehicle=nbox&amp;task=buy', f'{base}.html?vehicle=nbox&amp;task=buy&amp;market=Japan', f'{base}.html', '../tools/vehicle-brief.html?vehicle=86')))
        wrong = [f'{base}.ja.html?vehicle=nbox&task=buy', '../tools/vehicle-brief.html?vehicle=86']
        self.assertEqual(validate_site.links_without_market(page), wrong)
        with tempfile.TemporaryDirectory() as folder:
            (Path(folder) / 'index.html').write_text(page.source, encoding='utf-8')
            found = [error for error in validate_site.check_site(Path(folder)) if 'without market=Japan' in error]
        self.assertEqual([error.split(': ')[0] for error in found], ['index.html', 'index.html'], 'the check of the site uses it for every page')

    def test_the_model_code_in_a_link_to_the_checklist_is_no_place_on_the_page(self):
        builder = f'{validate_site.BASE}tools/vehicle-brief.html'
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'tools').mkdir()
            (root / 'tools/vehicle-brief.html').write_text('<p>The checklist</p>', encoding='utf-8')
            (root / 'index.html').write_text(''.join(f'<a href="{builder}?vehicle=one-a&amp;task=buy&amp;market=Japan#{part}">x</a>' for part in ('code=AA1', 'gone')), encoding='utf-8')
            found = [error for error in validate_site.check_site(root) if 'missing anchor' in error]
        self.assertEqual(found, [f'index.html: missing anchor: {builder}?vehicle=one-a&task=buy&market=Japan#gone'])

    def test_addresses_in_files_that_are_no_pages_are_checked_too(self):
        # The external link check leaves our own site out, so nothing else would notice a wrong address in a SKILL.md.
        base = validate_site.ORIGIN + validate_site.BASE
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'skills/x').mkdir(parents=True)
            (root / 'CHANGELOG.md').write_text(f'- See <{base}docs/new.html#top>.\n', encoding='utf-8')
            (root / 'skills/x/SKILL.md').write_text(f'The [cars]({base}cars/) and [another site](https://example.com/cars/).\n', encoding='utf-8')
            self.assertEqual(validate_site.addresses_outside_the_pages(root), [('CHANGELOG.md', f'{base}docs/new.html#top'), ('skills/x/SKILL.md', f'{base}cars/')])
            (root / 'index.html').write_text('<p>A site without any other page</p>', encoding='utf-8')
            found = validate_site.check_site(root)
        self.assertIn(f'skills/used-car-inspector/SKILL.md: broken built link: {base}cars/', found, 'the check of the site uses it')

    def test_only_example_questions_stand_in_a_box_of_plain_text(self):
        box = '<div class="language-text highlighter-rouge"><div class="highlight"><pre class="highlight"><code>{}</code></pre></div></div>'
        line, first, second = '<p class="ask-ai">Example question for an AI:</p>', box.format('Is it safe?'), box.format('What &lt;now&gt;?')
        good = f'<h2>Prompts</h2>\n{line}\n{first}\n\n{second}\n<h2>More</h2><div class="language-bash highlighter-rouge"></div>'
        for path in ('skills/x/README.html', 'data/known-issues/x.ja.html'):
            self.assertEqual(validate_site.question_problems(path, good), [])
            self.assertEqual(validate_site.question_problems(path, '<h2>No box, no line</h2>'), [])
            for wrong, message in (
                    (good + box.format('pip install x'), '1 of 3 text boxes'),  # a command further down
                    (good.replace('</p>\n', '</p>\n<p>or</p>\n', 1), '2 of 2 text boxes'),  # something between the line and the boxes
                    (good.replace(line, ''), '2 of 2 text boxes'), (good.replace(line, f'<p>Example prompt:</p>\n{line}'), 'another line'),
                    (good.replace(line, f'<p>AIに渡す例：</p>\n{line}'), 'another line')):
                found = validate_site.question_problems(path, wrong)
                self.assertEqual(len(found), 1, found)
                self.assertRegex(found[0], f'^{path}: .*{message}')
        self.assertEqual(validate_site.question_problems('docs/getting-started.html', first), [], 'other pages have templates too')
        with tempfile.TemporaryDirectory() as folder:
            (Path(folder) / 'skills').mkdir()
            for name in ('index.html', 'skills/x.html'):
                (Path(folder) / name).write_text(first, encoding='utf-8')
            found = [error for error in validate_site.check_site(Path(folder)) if 'text boxes' in error]
        self.assertEqual([error.split(': ')[0] for error in found], ['skills/x.html'], 'the check of the site uses it')

    def test_a_page_has_one_switch_between_its_languages(self):
        bar = '<span class="doc-langs"><a href="/b/x/" hreflang="en" lang="en">English</a><a href="/b/x/README.ja.html" hreflang="ja" lang="ja">日本語</a></span></div>'
        def page(*cells):
            return f'{bar}<main><h1>X</h1><table><tr>{"".join(f"<td>{cell}</td>" for cell in cells)}</tr></table></main>'
        ja, es = '<a href="/b/x/README.ja.html">日本語</a>', '<a href="/b/x/README.es.html">Español</a>'
        # The layout has taken the line out, or the table is another one, or it says that this page has two languages.
        for good in (f'{bar}<main><h1>X</h1></main>', page('English', 'spoken in many places'), page('<strong>English / 日本語</strong>', es)):
            self.assertEqual(validate_site.language_problems('x.html', good), [])
        [found] = validate_site.language_problems('x.html', page('<strong>English</strong>', ja, es))
        self.assertRegex(found, r'^x\.html: .* the bar at the top lacks Español \(/b/x/README\.es\.html\); ')
        # A README is the same page as its folder. With all links in the bar, only the place of the line can be the reason.
        [found] = validate_site.language_problems('x.html', page('<a href="/b/x/README.html">English</a>', '<strong>日本語</strong>'))
        self.assertIn('has to be the first table', found)
        with tempfile.TemporaryDirectory() as folder:
            (Path(folder) / 'index.html').write_text(page('<strong>English</strong>', es), encoding='utf-8')
            self.assertEqual(len([error for error in validate_site.check_site(Path(folder)) if 'lacks Español' in error]), 1, 'the check of the site uses it')

    def test_the_japanese_index_of_the_documentation_belongs_to_the_other_two(self):
        pages = build_page_languages.page_languages(['docs/README.md', 'docs/README.es.md', 'docs/ja/README.md', 'docs/ja/guide.md', 'docs/faq.md', 'docs/faq.ja.md'])
        index = {'en': '/docs/', 'es': '/docs/README.es.html', 'ja': '/docs/ja/'}
        self.assertEqual(pages, {'docs/README': index, 'docs/ja/README': index, 'docs/ja/guide': {'ja': '/docs/ja/guide.html'}, 'docs/faq': {'en': '/docs/faq.html', 'ja': '/docs/faq.ja.html'}})
        self.assertEqual(build_page_languages.page_languages(['docs/ja/README.md']), {'docs/ja/README': {'ja': '/docs/ja/'}})

    def test_a_car_must_be_linked_from_the_lists_and_from_its_entries(self):
        for path in ('index.html', 'cars/index.html', 'cars/README.ja.html', 'data/known-issues/plain.ja.html'):
            found = self.problems(**{path: self.html[path].replace('/cars/twin', '/cars/other')})
            self.assertEqual(len(found), 1, found)
            self.assertIn(path, found[0])
            self.assertIn('twin', found[0])


if __name__ == '__main__':
    unittest.main()
