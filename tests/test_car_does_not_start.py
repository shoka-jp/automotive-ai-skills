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
        for text, first in zip(self.both(MINUTE), ('If the dashboard shows a message, do what it says first', 'メーターに文字が出ていれば、先にそのとおりにします'), strict=True):
            self.assertTrue(text.strip().startswith(first), text[:80])  # the cheapest check of all
        for text in self.both(MINUTE):
            self.assertEqual(len(re.findall(r'^\d\. \*\*', text, re.M)), 5)
            self.assertIn('READY', text.split('\n1. ')[1].split('\n2. ')[0])  # a hybrid that is on makes no sound, and one more press switches it off
            self.assertNotRegex(text, r'(?i)jump|cable|hood|fuse|ケーブル|ボンネット|ヒューズ')

    def test_the_hazard_lights_stay_on_beside_the_road(self):
        for text, word in zip(self.both(SOUND), ('on the road, leave the hazard lights on', '道路の上なら、ハザードランプはつけたまま'), strict=True):
            self.assertIn(word, text)  # behind “switch off the lights”

    def test_nobody_learns_the_order_of_the_leads_here(self):
        # Each car is different, and a mistake ruins it. The manual goes first, then the page of JAF with its pictures.
        for lang, manual in (('en', "the manual goes first"), ('ja', '説明書が先です')):
            text = self.sections[lang][BATTERY]
            self.assertIn(manual, text)
            self.assertIn(JAF, text)
            self.assertIn('バッテリーがあがったとき', text)
            self.assertNotRegex(text, r'^\d+\. ')
        for text, words in zip(self.both(BATTERY), (('cracked', 'frozen', 'hybrid cannot help', 'trucks', 'orange cables', 'three tries', 'parking brake', 'stands between', 'burns easily', 'fan and the belts', 'must not touch each other', 'the same car', 'not to its −', 'reverse order'),
                                                    ('割れている', '凍っている', 'ほかの車を助けられません', 'トラック', 'オレンジ色', '3回', '駐車ブレーキ', '間に立ちません', '燃えやすいガス', 'ファンやベルト', '触れさせません', '同じ車', '－ではなく', '逆の順番')), strict=True):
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
        for text, words in zip(self.both(RUNS), (('red battery light', 'do not drive, and call', 'brake lights come on', 'switch it off to refuel', 'buried in snow', 'Exhaust gas can kill'),
                                                 ('赤い電池のマーク', '走らないで電話', 'ブレーキランプがつくか', '給油するときは切ります', '雪に埋まった', '排気ガスは、命にかかわります')), strict=True):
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
        'en': ('- **A car that does not start**', ('before any question about the car', 'smoke', 'smell of fuel', 'rotten eggs', 'everybody away from the car first', 'stood in water', 'neither charged nor moved', 'wrong fuel', 'stalled', 'open the garage door', 'exhaust gas can kill',
               'only the checks that fit', 'message on the dashboard before all others', 'the fire service', 'neither from memory nor from a web page', 'harder than usual', 'neutral', 'against the start button', 'metal key', 'steering wheel', '12-volt', 'spare key', 'fuel gauge', 'three tries of ten seconds', 'grinding', 'ask it together with the first check', 'READY on',
               "owner's manual", 'cannot help another car', 'frozen', 'orange cables', 'red battery light', 'parking brake', 'brake lights')),
        'ja': ('- **エンジンがかからない**', ('車種などを尋ねる前に', '煙', '燃料・こげた・くさった卵', '全員が車から離れる', '水につかった', '充電も移動もしない', '違う燃料', '走っている途中で止まった', '先にシャッターを開け', '排気ガスは命にかかわる',
               '相手の話に合う確認だけ', 'メーターに文字が出ていれば', '消防が先', '記憶でも、ウェブのページからも教えない', 'いつもより強く踏み', 'ニュートラル', 'ボタンに当てる', '金属の鍵', 'ハンドル', '12ボルト', '予備のキー', '燃料計', '1回10秒、3回', 'ガガガ', '最初の確認といっしょに尋ねる', 'READYがついていれば',
               '取扱説明書', 'ほかの車を助けられない', '凍った', 'オレンジ色の線', '赤い電池のマーク', '駐車ブレーキ', 'ブレーキランプ')),
        'es': ('- **El coche no arranca**', ('antes de preguntar nada sobre el coche', 'humo', 'olor a combustible', 'huevos podridos', 'todos lejos del coche', 'en el agua', 'ni se carga ni se mueve', 'combustible equivocado', 'se caló', 'abrir la puerta del garaje', 'los gases de escape pueden matar',
               'solo las comprobaciones que encajan', 'el mensaje del salpicadero', 'los bomberos', 'ni de memoria ni de una página web', 'más fuerza de lo normal', 'punto muerto', 'botón de arranque', 'llave metálica', 'volante', '12 voltios', 'llave de repuesto', 'indicador de combustible', 'tres intentos de diez segundos', 'metal que roza', 'junto con la primera comprobación', 'READY encendido',
               'manual del coche', 'no puede ayudar a otro coche', 'congelada', 'cables naranjas', 'testigo rojo de la batería', 'freno de mano', 'luces de freno')),
    }

    def test_help_and_danger_come_before_the_questions(self):
        for lang, (start, words) in self.SAYS.items():
            lines = [line for line in read(f'skills/vehicle-troubleshooting/README{"" if lang == "en" else "." + lang}.md').split('\n') if line.startswith(start)]
            self.assertEqual(len(lines), 1, lang)
            for word in words:
                self.assertIn(word, lines[0], lang)
            self.assertIn(f'docs/car-does-not-start{".ja" if lang == "ja" else ""}.html)', lines[0], lang)
        self.assertIn('does not start', read('skills/vehicle-troubleshooting/SKILL.md').split('\n---\n')[0])
        # The combined prompt for a chat without skills has the short form, also before the questions.
        danger = ' '.join(read('integrations/garage-assistant-system-prompt.md').split('## Danger first\n')[1].split('\n## Routing\n')[0].split())
        for word in ('The car does not start: first what takes a minute', 'READY may be on already', 'harder than usual', 'held against the button', 'only with its door open: exhaust gas can kill', "no order of the jump leads from memory: point to the owner's manual"):
            self.assertIn(word, danger)


if __name__ == '__main__':
    unittest.main()
