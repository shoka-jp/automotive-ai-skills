"""A car that does not start: docs/car-does-not-start.md and .ja.md.

Somebody reads it beside the car, before a call. A wrong step can burn a person or ruin the car, so these tests hold what stands first and what the page
leaves to the owner's manual.
"""
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import validate_repo  # noqa: E402

LANGUAGES = {'en': '', 'ja': '.ja'}
JAPANESE = '[\u3040-\u30ff\u4e00-\u9fff]'
NOT_AGAIN, MINUTE, SOUND, BATTERY, RUNS, PAY, SOURCES = range(7)
JAF = 'https://jaf.or.jp/common/kuruma-qa/category-trouble/subcategory-support/faq267'


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


class ThePage(unittest.TestCase):
    texts = {lang: read(f'docs/car-does-not-start{end}.md') for lang, end in LANGUAGES.items()}
    sections = {lang: [part.split('\n', 1)[1] for part in text.split('\n## ')[1:]] for lang, text in texts.items()}

    def both(self, part):
        return [self.sections[lang][part] for lang in LANGUAGES]

    def test_both_languages_have_the_same_steps_points_and_links(self):
        self.assertEqual(*(validate_repo.shared_facts(text, lang) for lang, text in self.texts.items()))
        self.assertEqual([len(self.sections[lang]) for lang in LANGUAGES], [SOURCES + 1] * 2)
        for mark in (r'^\d+\. ', r'^- '):
            self.assertEqual(*([len(re.findall(mark, part, re.M)) for part in self.sections[lang]] for lang in LANGUAGES))

    def test_what_is_dangerous_stands_before_the_first_try(self):
        for text, words in zip(self.both(NOT_AGAIN), (('On the road', 'smell of fuel', 'rotten eggs', 'smoke', 'stood in water', 'accident', 'do not charge or move', 'stalled while driving', 'red warning light', 'rattle', 'wrong fuel', 'garage', 'deep snow', 'Exhaust gas can kill', 'tel:119', 'whom-to-call'),
                                                      ('道路の上', '燃料やこげたにおい', 'くさった卵', '煙', '水につかった', '事故', '充電も移動もせず', '走っている途中で止まった', '赤い警告灯', 'ガラガラ', '違う燃料', '車庫の中', '雪に埋まった', '排気ガスは、命にかかわります', 'tel:119', '#電話する順番')), strict=True):
            for word in words:
                self.assertIn(word, text)

    def test_the_first_minute_needs_no_tools_and_no_money(self):
        for text in self.both(MINUTE):
            self.assertEqual(len(re.findall(r'^\d\. \*\*', text, re.M)), 5)
            self.assertIn('READY', text.split('\n1. ')[1].split('\n2. ')[0])  # a hybrid that is on makes no sound, and one more press switches it off
            self.assertNotRegex(text, r'(?i)jump|cable|hood|fuse|ケーブル|ボンネット|ヒューズ')

    def test_nobody_learns_the_order_of_the_leads_here(self):
        # Each car is different, and a mistake ruins it. The manual goes first, then the page of JAF with its pictures.
        for lang, manual in (('en', "the manual goes first"), ('ja', '説明書が先です')):
            text = self.sections[lang][BATTERY]
            self.assertIn(manual, text)
            self.assertIn(JAF, text)
            self.assertIn('バッテリーがあがったとき', text)
            self.assertNotRegex(text, r'^\d+\. ')
        for text, words in zip(self.both(BATTERY), (('cracked', 'frozen', 'hybrid cannot help', 'trucks', 'orange cables', 'three tries', 'parking brake', 'stands between', 'burns easily', 'must not touch each other', 'the same car', 'not to its −', 'reverse order'),
                                                    ('割れている', '凍っている', 'ほかの車を助けられません', 'トラック', 'オレンジ色', '3回', '駐車ブレーキ', '間に立ちません', '燃えやすいガス', '触れさせません', '同じ車', '－ではなく', '逆の順番')), strict=True):
            for word in words:
                self.assertIn(word, text)

    def test_the_sentence_for_the_phone_and_the_questions_are_the_same_japanese(self):
        english, japanese = self.texts['en'], self.texts['ja']
        said = re.search(r'^> 「(.+)」$', japanese, re.M).group(1)
        self.assertIn(f'> **{said}**<br>*', english)
        # Whoever hears a starter that turns needs a tow truck, not somebody with jump leads.
        tow = re.search(r'「(セルは回ります[^」]+)」', japanese).group(1)
        self.assertRegex(english, f'「{tow}」 [*][^*]+[*] [(]')
        questions = [re.sub(r'\*\*', '', line) for line in re.findall(r'^\d\. (\*\*.+)$', self.sections['ja'][PAY], re.M)]
        self.assertEqual(len(questions), 4)
        for question, own in zip(questions, re.findall(r'^\d\. \*\*(.+?)\*\*<br>\*(.+?)\*<br>', self.sections['en'][PAY], re.M), strict=True):
            self.assertTrue(question.startswith(own[0]), question)
            self.assertNotRegex(own[1], JAPANESE)

    def test_exhaust_gas_and_a_red_light_once_the_engine_runs(self):
        for text in self.both(RUNS):
            self.assertRegex(text.strip().split('\n')[0], '^[*][*](?:Do not let the engine run in a garage|車庫の中や、雪に埋まったままで)')  # before “do not switch it off”
        for text, words in zip(self.both(RUNS), (('red battery light', 'do not drive, and call', 'brake lights come on', 'buried in snow', 'Exhaust gas can kill'),
                                                 ('赤い電池のマーク', '走らないで電話', 'ブレーキランプがつくか', '雪に埋まった', '排気ガスは、命にかかわります')), strict=True):
            for word in words:
                self.assertIn(word, text)

    def test_it_says_what_has_no_source_and_promises_nothing(self):
        for lang, words in (('en', ('has no source yet', 'No mechanic has')), ('ja', ('まだ出典がありません', '整備士の確認は、まだありません'))):
            for word in words:
                self.assertIn(word, self.sections[lang][SOURCES])
            self.assertNotRegex(self.texts[lang], r'(?i)\bsafe to drive\b|走っても安全|必ず直')

    def test_whoever_has_such_a_car_finds_it(self):
        for path, link in (('README.md', './docs/car-does-not-start.md'), ('README.ja.md', './docs/car-does-not-start.ja.md'), ('docs/car-stopped.md', './car-does-not-start.md'),
                           ('docs/car-stopped.ja.md', './car-does-not-start.ja.md'), ('_data/symptom_card.yml', '/docs/car-does-not-start}')):
            self.assertIn(link, read(path), path)



class TheSkill(unittest.TestCase):
    """An AI with the skill asked for make, model and year first. What helps at once and what is dangerous comes before that, in the facts of the page."""
    SAYS = {
        'en': ('- **A car that does not start**', ('before any question about the car', 'smell of fuel', 'rotten eggs', 'smoke', 'water', 'an accident', 'stall while driving', 'red warning light', 'wrong fuel', 'garage', 'exhaust gas can kill', 'READY already on',
               'in neutral', 'harder than usual', 'against the start button', 'metal key', 'steering wheel', 'fuel gauge', 'spare key', 'Only then ask', '12-volt', 'three tries of ten seconds', "owner's manual", 'cannot help another car', 'frozen', 'red battery light')),
        'ja': ('- **エンジンがかからない**', ('車種などを尋ねる前に', '燃料やこげたにおい', 'くさった卵', '煙', '水につかった', '事故', '走っている途中で止まった', '赤い警告灯', '違う燃料', '車庫の中', '排気ガスは命にかかわる', 'READYがもうついていないか',
               'ニュートラル', 'いつもより強く踏む', 'ボタンに当てる', '金属の鍵', 'ハンドル', '燃料計', '予備のキー', 'そのあとで尋ねる', '12ボルト', '1回10秒、3回', '取扱説明書', 'ほかの車を助けられない', '凍った', '赤い電池のマーク')),
        'es': ('- **El coche no arranca**', ('antes de preguntar nada sobre el coche', 'huele a combustible', 'huevos podridos', 'humo', 'agua', 'accidente', 'en marcha', 'testigo rojo', 'combustible equivocado', 'garaje', 'los gases de escape pueden matar', 'READY ya está encendido',
               'punto muerto', 'más fuerza de lo normal', 'botón de arranque', 'llave metálica', 'volante', 'indicador de combustible', 'llave de repuesto', 'Solo entonces preguntar', '12 voltios', 'tres intentos de diez segundos', 'manual del coche', 'no puede ayudar a otro coche', 'congelada', 'testigo rojo de la batería')),
    }

    def test_help_and_danger_come_before_the_questions(self):
        for lang, (start, words) in self.SAYS.items():
            lines = [line for line in read(f'skills/vehicle-troubleshooting/README{"" if lang == "en" else "." + lang}.md').split('\n') if line.startswith(start)]
            self.assertEqual(len(lines), 1, lang)
            for word in words:
                self.assertIn(word, lines[0], lang)
            self.assertIn(f'docs/car-does-not-start{".ja" if lang == "ja" else ""}.html)', lines[0], lang)
        self.assertIn('does not start', read('skills/vehicle-troubleshooting/SKILL.md').split('\n---\n')[0])


if __name__ == '__main__':
    unittest.main()
