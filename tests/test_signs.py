"""Offline tests for the signs that a driver can notice (scripts/build_signs.py). npm test runs this file too (tests/car-pages.test.js).
How a page lists them is in test_car_pages.py."""
import copy
import re
import sys
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_brief_data as builder  # noqa: E402
import build_car_pages as cars  # noqa: E402
import build_signs  # noqa: E402

LIGHTS = [{'id': 'charge', 'name': {'en': 'charge warning light', 'ja': '充電警告灯'}, 'hint': {'en': 'red battery symbol', 'ja': '赤いバッテリーのマーク'}, 'in_text': {'en': ['charge warning light', 'charging lamp']}},
          {'id': 'brake', 'name': {'en': 'brake warning light', 'ja': 'ブレーキ警告灯'}},
          {'id': 'unnamed', 'name': {'en': 'a warning light', 'ja': '警告灯'}, 'in_text': {'en': ['warning light'], 'ja': ['警告灯']}}]
SYMPTOMS = {'en': 'Acme names two signs: the charging lamp comes on, and the pump whistles. The notice does not mention the brake warning light.',
            'ja': 'アクメは2つの兆候を挙げている。充電警告灯の点灯と、ポンプの笛のような音である。届出は、ブレーキ警告灯には触れていない。'}
REST = {'en': '## What to do\nStop in a safe place and call a dealer. Only a car with four-wheel drive needs a tow.\n',
        'ja': '## 対処\n安全な場所に止めて、販売店に連絡する。搬送が必要なのは、四輪駆動車だけである。\n'}
ROW = {'files': {'en': 'one.md', 'ja': 'one.ja.md'}, 'campaign_ids': ['9001', 9002]}
SIGN = {'lights': ['charge'], 'other': [{'en': 'whistling', 'ja': '笛のような音'}], 'now': {'en': 'Stop in a safe place and call a dealer.', 'ja': '安全な場所に止めて、販売店に連絡してください。'}, 'from': 'notice'}


def without(field):
    return {name: value for name, value in SIGN.items() if name != field}


def check(*signs, symptoms=None, **row):
    texts = {lang: f"# Acme One — recall\n\n## {heading}\n{({**SYMPTOMS, **(symptoms or {})})[lang]}\n\n{REST[lang]}" for lang, heading in build_signs.SECTION.items()}
    build_signs.check('one', {**ROW, 'signs': list(signs), **row}, texts, LIGHTS, {'AA1', 'BB2'})


class OneSource(unittest.TestCase):
    """The texts of an entry decide what its signs can say. A mistake stops the build with one sentence that names the place."""

    def refuses(self, message, *signs, **more):
        with self.subTest(message), self.assertRaisesRegex(AssertionError, '^one: ' + message):
            check(*signs, **more)

    def test_a_sign_of_the_texts_passes(self):
        check(SIGN)
        check(without('other'), {**without('lights'), 'notices': [9001, '9002'], 'codes': ['BB2'], 'only': {'en': 'with four-wheel drive', 'ja': '四輪駆動車'}})
        check({**SIGN, 'now': {'en': 'Arrange a tow.', 'ja': '搬送を手配してください。'}}, {**without('lights'), 'notices': [], 'from': 'maker'})
        # A light can stand in one language as the makers write it and in the other in everyday words.
        check(SIGN, symptoms={'en': 'The Charge warning light comes on. The pump whistles.'})

    def test_a_sign_that_the_texts_do_not_have_is_refused(self):
        self.refuses(r'signs 1: one\.md does not name unnamed in the section "Symptoms an owner can detect" \(warning light\)', {**SIGN, 'lights': ['charge', 'unnamed']},
                     symptoms={'en': 'The charging lamp comes on, and the pump whistles.'})
        self.refuses(r'signs 2: one\.ja\.md does not name charge in the section "オーナーが検知できる症状" \(充電警告灯\)', {**SIGN, 'lights': ['unnamed']}, SIGN,
                     symptoms={'en': 'A warning light or the charging lamp comes on. The pump whistles.', 'ja': '警告灯がつき、ポンプが笛のような音を出す。'})
        # The sentence that a notice does not mention a light is no sign.
        self.refuses(r'signs 1: one\.md does not name brake ', {**SIGN, 'lights': ['charge', 'brake']})
        self.refuses(r'signs 1: “a grinding noise” is not in the words of one\.md, which does not have grinding, noise', {**SIGN, 'other': [{'en': 'a grinding noise', 'ja': '笛のような音'}]})
        self.refuses(r'signs 1: “ブレーキの異音” is not in the words of one\.ja\.md, which does not have 異音', {**SIGN, 'other': [{'en': 'whistling', 'ja': 'ブレーキの異音'}]})
        self.refuses(r'signs 1: “with a diesel engine” is not in the words of one\.md', {**SIGN, 'only': {'en': 'with a diesel engine', 'ja': '四輪駆動車'}})

    def test_a_light_of_the_texts_cannot_be_forgotten(self):
        self.refuses(r'one\.md names the charge warning light as a sign, but `signs` in index\.yaml does not', without('lights'))
        self.refuses(r'one\.ja\.md names the brake warning light as a sign', SIGN, symptoms={'ja': '充電警告灯とブレーキ警告灯がつく。ポンプが笛のような音を出す。'})

    def test_the_advice_has_only_the_steps_of_the_entry_in_both_languages(self):
        # Right for most cars, and wrong for one Honda message, where the engine has to idle until the gearbox is cool.
        self.refuses(r'signs 1: now says “switch off”, but one\.md does not', {**SIGN, 'now': {'en': 'Stop in a safe place and switch the engine off.', 'ja': '安全な場所に止めて、エンジンを切ってください。'}})
        # The same where the text has "switch off" too, but for something else.
        idle = {'en': 'The charging lamp comes on: let it cool with the engine idling. If the pump whistles, switch the engine off.', 'ja': '充電警告灯がついたら、エンジンをかけたまま冷やす。ポンプが笛のような音を出したら、エンジンを切る。'}
        self.refuses(r'signs 1: now does not say “let the engine idle”, but one\.md does where it names charge', {**without('other'), 'now': {'en': 'Switch the engine off.', 'ja': 'エンジンを切ってください。'}}, symptoms=idle)
        check({**without('other'), 'now': {'en': 'Let it cool with the engine idling.', 'ja': 'エンジンをかけたまま冷やしてください。'}}, {**without('lights'), 'now': {'en': 'Switch the engine off.', 'ja': 'エンジンを切ってください。'}}, symptoms=idle)
        self.refuses(r'signs 1: now says “fire service”, but one\.md does not', {**SIGN, 'now': {'en': 'Call 119.', 'ja': '119番に通報してください。'}})
        self.refuses(r'signs 1: now says “tow” only in English', {**SIGN, 'now': {'en': 'Arrange a tow.', 'ja': '販売店に連絡してください。'}})
        self.refuses(r'signs 1: now says “dealer” only in Japanese', {**SIGN, 'now': {'en': 'Call for help.', 'ja': '販売店に連絡してください。'}})
        self.refuses(r'signs 1: now has 101 characters in ja, more than 100', {**SIGN, 'now': {'en': 'Wait.', 'ja': 'あ' * 101}})

    def test_the_notice_and_this_project_are_kept_apart(self):
        self.refuses(r"signs 1: from is one of maker, notice, project, not forum", {**SIGN, 'from': 'forum'})
        self.refuses(r'one\.md does not say that the cited pages name no sign, but its signs are from the project', {**SIGN, 'from': 'project'})
        silent = {'en': 'The notice names no warning signs. A pump that whistles is a reason to ask.', 'ja': '届出に、兆候は書かれていません。ポンプの笛のような音は、相談する理由になる。'}
        check({**without('lights'), 'from': 'project'}, symptoms=silent)
        check(symptoms=silent)
        self.refuses(r'one\.md does not say that the cited pages name no sign, but its signs are empty', symptoms={'en': 'The pump whistles.', 'ja': '笛のような音がする。'})
        self.refuses(r'one\.ja\.md does not say that the cited pages name no sign', symptoms={**silent, 'ja': '笛のような音がする。'})
        # Information of a maker without a number is no notice that could name a sign.
        check({**without('lights'), 'from': 'project'}, symptoms={'en': 'The pump whistles.', 'ja': '笛のような音がする。'}, campaign_ids=[])

    def test_a_slip_in_a_field_is_named(self):
        self.refuses(r'signs 1: needs lights or other', {'now': SIGN['now'], 'from': 'notice'})
        self.refuses(r'signs 1: battery is not in data/warning-lights\.yaml', {**SIGN, 'lights': ['battery']})
        self.refuses(r'signs 1: notices has 9003, which is not in campaign_ids', {**SIGN, 'notices': ['9003']})
        self.refuses(r'signs 1: codes has CC3, but no car with this entry has it', {**SIGN, 'codes': ['AA1', 'CC3']})
        # The years come from the texts, and both languages name them.
        built = {'en': SYMPTOMS['en'] + ' Built 2017-04-10 to 2018-05-11.', 'ja': SYMPTOMS['ja'] + '2017年4月10日〜2018年5月11日の製作。'}
        check({**SIGN, 'years': [2017, 2018]}, symptoms=built)
        self.refuses(r'signs 1: years has 2018, which one\.ja\.md does not name', {**SIGN, 'years': [2017, 2018]}, symptoms={**built, 'ja': SYMPTOMS['ja'] + '2017年の製作。'})
        self.refuses(r'signs 1: years has 2016, which one\.md does not name', {**SIGN, 'years': [2016, 2018]}, symptoms=built)
        for wrong in ([2018, 2017], [2017], [2017, 2018, 2018]):
            self.refuses(r'signs 1: years has the first and the last build year, not ', {**SIGN, 'years': wrong}, symptoms=built)

        with self.assertRaisesRegex(AssertionError, r'^one\.ja\.md: the section "## オーナーが検知できる症状" is missing'):
            build_signs.check('one', {**ROW, 'signs': [SIGN]}, {'en': f"## {build_signs.SECTION['en']}\n{SYMPTOMS['en']}\n", 'ja': SYMPTOMS['ja']}, LIGHTS, set())

    def test_a_page_gets_the_names_of_the_lights_first(self):
        page = build_signs.for_page({**SIGN, 'codes': ['AA1'], 'only': {'en': 'with four-wheel drive', 'ja': '四輪駆動車'}}, LIGHTS)
        self.assertEqual(page, {'codes': ['AA1'], 'from': 'notice',
                                'en': {'names': [{'light': 'charge', 'name': 'charge warning light', 'hint': 'red battery symbol'}, {'name': 'whistling'}], 'now': SIGN['now']['en'], 'only': 'with four-wheel drive'},
                                'ja': {'names': [{'light': 'charge', 'name': '充電警告灯', 'hint': '赤いバッテリーのマーク'}, {'name': '笛のような音'}], 'now': SIGN['now']['ja'], 'only': '四輪駆動車'}})


# Two references that name the same sign for the same code and build year. The page lists both, and nobody can tell from the sign alone
# which one it is. A new pair needs a look at the page: is the advice right for both, and what else tells the cars apart?
SAME_SIGN = [
    ('nissan-serena-c26-alternator-pulley', 'nissan-serena-c26-eco-motor-bearing'),  # one without idling stop, one with it
    ('nissan-serena-c26-alternator-pulley', 'nissan-serena-c26-power-distributor'),  # a burning smell: out of the car and 119 for both
    ('toyota-86-subaru-brz-valve-spring', 'subaru-low-pressure-fuel-pump'),
    ('honda-idcd-dct-judder', 'honda-idcd-first-gear-clutch'),
    ('toyota-voxy-noah-esquire-80-fuel-pump', 'toyota-aqua-voxy-sienta-hybrid-power-module'),  # the hybrid of 2021
    ('nissan-epower-blowby-hose', 'nissan-serena-c27-epower-engine-harness'),
    ('subaru-low-pressure-fuel-pump', 'subaru-forester-ske-xv-gte-pcv-valve'),
]


class EveryCar(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = cars.car_data(builder.build())

    def blocks(self, key, lang):
        """What stands in the heading of each sign on the page of a car, and its references with their codes and years."""
        for block in self.data['cars'][key]['signs']:
            names = self.data['entries'][block[0]['entry']]['signs'][block[0]['sign']][lang]['names']
            found = {}
            for item in block:  # an entry can stand there twice, each time with other numbers, codes and years
                found.setdefault(item['entry'], set()).update((code, year) for row in item['rows'] for code in row['codes'] for first, last in row['years'] for year in range(first, last + 1))
            yield [word for name in names for word in (name['name'], name.get('hint')) if word], found

    def test_the_words_of_an_owner_lead_to_the_right_reference_first(self):
        """An owner reads the headings from the top and stops at the first one with the sign, for the code and the year of the car."""
        found, seen = 0, set()
        for key in self.data['cars']:
            for lang in ('en', 'ja'):
                blocks = list(self.blocks(key, lang))
                for words, references in blocks:
                    for entry, own in references.items():
                        for word, car in ((word, car) for word in words for car in own):
                            first = next(others for headed, others in blocks if word in headed and any(car in codes for codes in others.values()))
                            found += 1
                            if entry not in first:
                                seen.update(frozenset((entry, other)) for other, codes in first.items() if car in codes)
        self.assertEqual(seen, {frozenset(pair) for pair in SAME_SIGN})
        self.assertGreater(found, 5000)

    def test_the_words_that_people_search_for(self):
        for key, lang, word, entry in (
                ('dayz-b43w', 'ja', '充電警告灯', 'mitsubishi-ek-nissan-dayz-alternator-pulley'), ('dayz-b43w', 'ja', '赤いバッテリーのマーク', 'mitsubishi-ek-nissan-dayz-alternator-pulley'),
                ('ek-wagon-b33w', 'en', 'red battery symbol', 'mitsubishi-ek-nissan-dayz-alternator-pulley'), ('dayz-b43w', 'ja', 'ブレーキのペダルがいつもより重い', 'mitsubishi-ek-nissan-dayz-brake-booster-vacuum'),
                ('xv-gte', 'ja', '水温警告灯', 'subaru-e-boxer-belt-tensioner'), ('prius-50', 'ja', 'エアバッグ警告灯', 'toyota-voxy-noah-sienta-prius-airbag-sensors'),
                ('voxy-noah-esquire-80', 'ja', 'エンジン警告灯', 'toyota-voxy-noah-esquire-80-fuel-pump'), ('nbox', 'ja', 'エンジンがかかりにくい', 'honda-nbox-jf3-jf4-fuel-pump')):
            self.assertIn(entry, next(others for headed, others in self.blocks(key, lang) if word in headed), (key, word))

    def test_a_sign_stands_only_for_the_cars_that_the_text_means(self):
        """Two entries whose notice has two parts for different cars. What stands here comes from the section on the scope or the repair."""
        def built(key, word, number):
            return {(code, first, last) for block in self.data['cars'][key]['signs'] for item in block for row in item['rows'] for code in row['codes'] for first, last in row['years']
                    if number in item['numbers'] and word in ' '.join(name['name'] for name in self.data['entries'][item['entry']]['signs'][item['sign']]['en']['names'])}
        # Recall 4567: the front seats of all six types built 2017-04-10 to 2018-05-11, and the fuel pump of the hybrids from 2013 on.
        voxy = {code: (2017, 2018) for code in ('ZRR80G', 'ZRR80W', 'ZRR85G', 'ZRR85W', 'ZWR80G', 'ZWR80W')}
        self.assertEqual(built('voxy-noah-esquire-80', 'recliner lever', '4567'), {(code, *years) for code, years in voxy.items()})
        self.assertEqual(built('voxy-noah-esquire-80', 'stalls', '4567'), {('ZWR80G', 2013, 2018), ('ZWR80W', 2015, 2018)})
        # Recall 3476: the pump that ices up only with four-wheel drive (NC26, FNC26), the sensor that can leak in all six types. 3248 is about the pump of all.
        self.assertEqual({code for code, *_ in built('serena', 'severe cold', '3476')}, {'NC26', 'FNC26'})
        for word, number in (('severe cold', '3248'), ('smell of fuel', '3476')):
            self.assertEqual({code for code, *_ in built('serena', word, number)}, {'C26', 'FC26', 'NC26', 'FNC26', 'HC26', 'HFC26'}, (word, number))
        # The cold stands in two rows of index.yaml, one for each number. As long as their words are the same, the page has one sign for both.
        cold = [block for block in self.data['cars']['serena']['signs'] if any('severe cold' in name['name'] for name in self.data['entries'][block[0]['entry']]['signs'][block[0]['sign']]['en']['names'])]
        self.assertEqual([[number for item in block for number in item['numbers']] for block in cold], [['3476', '3248']])

    def test_both_languages_have_the_same_signs(self):
        for key, entry in self.data['entries'].items():
            for sign in entry['signs']:
                lights = [[name.get('light') for name in sign[lang]['names']] for lang in ('en', 'ja')]
                self.assertEqual(*lights, key)
                self.assertEqual(sorted(sign['en']), sorted(sign['ja']), key)

    def test_the_line_and_the_snippet_have_the_lights_and_are_short_enough(self):
        named = 0
        for key, car in self.data['cars'].items():
            for lang in ('en', 'ja'):
                names = cars.sign_names(car['signs'], {name: entry['signs'] for name, entry in self.data['entries'].items()}, lang)
                lights = [name['name'] for name in names if name.get('light', build_signs.UNNAMED) != build_signs.UNNAMED]
                line, snippet = car['line'][lang] if names else '', cars.description(self.data, key, lang)
                # A line of one long name keeps it whole.
                self.assertLessEqual(len(line), max(cars.LINE[lang], len(names[0]['name']) if names else 0), (key, lang))
                self.assertLessEqual(len(snippet), cars.SNIPPET[lang], (key, lang))
                for text in (line, snippet):
                    self.assertTrue(not lights or lights[0] in text, (key, lang, text))
                named += len(lights)
        self.assertGreater(named, 20)

    def test_a_reference_says_the_same_in_its_text_and_on_the_page(self):
        """The build compares them. Here one slip each in some real entries, so that the rules fit the words that the entries use."""
        index, lights = ({row['id']: row for row in builder.read_yaml(ROOT / 'data' / name)[table]} for name, table in (('known-issues/index.yaml', 'entries'), ('warning-lights.yaml', 'lights')))
        for key, change, message in (
                ('mitsubishi-ek-nissan-dayz-brake-booster-vacuum', lambda signs: signs[0].update(lights=['brakes']), 'does not name brakes'),
                ('mazda-rx8-atenza-cx7-airbag-inflator', lambda signs: signs.append({**SIGN, 'lights': ['airbag'], 'other': []}), 'does not name airbag'),
                ('honda-idcd-first-gear-clutch', lambda signs: signs[0]['now'].update(en='Stop in a safe place and switch the engine off.', ja='安全な場所に止めて、エンジンを切ってください。'), 'now does not say “let the engine idle”'),
                ('mitsubishi-ek-nissan-dayz-alternator-pulley', lambda signs: signs.clear(), 'names the charge warning light as a sign')):
            row = copy.deepcopy(index[key])
            texts = {lang: re.sub(r'^```.*?^```$', '', (ROOT / 'data/known-issues' / name).read_text(encoding='utf-8'), flags=re.M | re.S) for lang, name in row['files'].items()}
            codes = {variant['code'] for profile in yaml.safe_load((ROOT / 'data/vehicle-profiles.yaml').read_text(encoding='utf-8'))['profiles'] if key in profile['entry_ids'] for variant in profile['variants']}
            build_signs.check(key, row, texts, list(lights.values()), codes)
            change(row['signs'])
            with self.subTest(key), self.assertRaisesRegex(AssertionError, f'^{key}: .*{message}'):
                build_signs.check(key, row, texts, list(lights.values()), codes)


if __name__ == '__main__':
    unittest.main()
