"""A flat tire: docs/flat-tire.md and .ja.md, the tire skill and the garage prompt.

Somebody reads it beside the car. A car that slips off its jack, a tire that bursts or a crash on the shoulder can kill, so these tests hold what stands first
and what the page leaves to the owner's manual.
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
FIRST, SEE, CALL, KIT, SPARE, SHOP, SOURCES = range(7)


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


class ThePage(unittest.TestCase):
    texts = {lang: read(f'docs/flat-tire{end}.md') for lang, end in LANGUAGES.items()}
    sections = {lang: [part.split('\n', 1)[1] for part in text.split('\n## ')[1:]] for lang, text in texts.items()}

    def both(self, part):
        return [self.sections[lang][part] for lang in LANGUAGES]

    def says(self, part, english, japanese):
        for text, words in zip(self.both(part), (english, japanese), strict=True):
            for word in words:
                self.assertIn(word, text)

    def test_both_languages_have_the_same_steps_points_and_links(self):
        self.assertEqual(*(validate_repo.shared_facts(text, lang) for lang, text in self.texts.items()))
        self.assertEqual([len(self.sections[lang]) for lang in LANGUAGES], [SOURCES + 1] * 2)
        for mark in (r'^\d+\. ', r'^- '):
            self.assertEqual(*([len(re.findall(mark, part, re.M)) for part in self.sections[lang]] for lang in LANGUAGES))

    def test_nobody_stays_on_the_shoulder_and_the_nail_stays_in(self):
        self.says(FIRST, ('behind the guard rail at once, past the rear of the car', 'Do not wait in the car', 'tel:110', 'Do not change a tire on the shoulder', 'Do not drive on a flat tire', 'Only on an ordinary road', 'Leave the nail or the screw in'),
                  ('ガードレールの外の、車より後ろへ', '車の中で待たないでください', 'tel:110', '路肩でタイヤを替えないでください', '空気が抜けたまま、走らないでください', 'ふつうの道で', '抜かないでください'))
        for text, start in zip(self.both(FIRST), ('- **On an expressway: hazard lights on, everybody out', '- **高速道路なら、ハザードランプをつけ、全員すぐに'), strict=True):
            self.assertTrue(text.strip().startswith(start), text[:80])
        # Whoever taps “call” first is told the same before any number of an insurer.
        for text, start in zip(self.both(CALL), ('**On an expressway, first get everybody behind the guard rail and call [110]', '**高速道路では、先に全員がガードレールの外に出て、[110番]'), strict=True):
            self.assertTrue(text.strip().startswith(start), text[:80])

    def test_what_one_sees_decides(self):
        self.says(SEE, ('Put no air into a tire that was driven flat', 'burst', 'cut or a bulge', 'even with air in it', 'gas station', 'in a U-shape', 'A “!” in a red circle', '#a-red-warning-light', 'run-flat'),
                  ('つぶれたまま走ったタイヤには、空気を入れないでください', '破裂', 'ふくらんでいる', '空気が残っていても', 'ガソリンスタンド', 'U字の中に', '赤い丸の中の「!」', '#赤い警告灯', 'ランフラットタイヤ'))
        for text in self.both(SEE):
            self.assertEqual(len(re.findall(r'^\d\. \*\*', text, re.M)), 4)
        # What each sight leads to. Without these words, “drive slowly to a shop” or “stop on the shoulder” could stand there.
        self.says(SEE, ('**It is flat:** do not drive, and [call]', 'even with air in it. Do not drive, and call.', 'before you drive, call a tire shop', 'Do not drive until they open', 'shakes or pulls to one side, stop in a safe place at once, and call', 'On an expressway, not on the shoulder, but at the next service area or exit', 'stay off expressways', 'the light of the brakes. Do not drive', 'if the side is not damaged', 'No mark? Do not drive, and call.', 'before the next drive'),
                  ('**つぶれている：** 乗らないで、[電話]', '破裂することがあります。乗らないで、電話します。', '乗る前に、タイヤ店', '開くまで乗らないか', 'ハンドルを取られるときは、すぐ安全な所に止めて、電話します', '高速道路では、路肩でなく、次のサービスエリアか出口です', '高速道路は避けて', 'ブレーキのマークです。走らないで', '横に傷がなければ', '印がなければ、走らないで電話します', '次に乗る前に'))

    def test_the_kit_is_for_one_small_hole_and_as_far_as_a_shop(self):
        self.says(KIT, ('Sealant already in?', 'only if **all** of this is true', 'has not come off the wheel', 'Even in a hurry, call', 'not to work', 'thinner than 4 mm', 'did not drive on it', 'has not expired', 'open the door first', 'Exhaust gas can kill', 'Do not stand beside the tire', 'do not drive, and call', 'it is not repaired', 'up to 80 km/h'),
                  ('もう液を入れたなら', '**全部**に当てはまるときだけ', 'ホイールから外れていない', '急いでいても、液を入れる前に', '会社や旅行先には行けません', '4mm', 'つぶれたまま走っていない', '期限が切れていない', '先にシャッターを開けます', '排気ガスは、命にかかわります', 'タイヤのそばに立たないでください', '走らないで電話します', '直っていません', '時速80kmまで'))

    def test_nobody_learns_the_steps_with_the_jack_here(self):
        # Each car is different, and one that slips off its jack can kill. The manual goes first; the page has only what is the same on every car.
        self.says(SPARE, ('In these cases, and on a dark road, call.', 'in front of and behind the wheel', 'up to 80 km/h', "owner's manual", 'level, hard ground', 'where no cars pass', 'the jack can slip', 'If it has no air, call', 'parking brake on, engine off (READY out, too), and everybody out', 'only while the tire stands on the ground', 'Never get under a car', 'It takes no snow chains', 'On snow or ice, do not use it', '50 to 100 km', 'the wheel can come off'),
                  ('そのときと暗い道では、電話します', '前後からはさみます', '時速80kmまで', '取扱説明書', '平らで固く', '車が通らない所', 'ジャッキがすべって', '空気が抜けていたら、電話します', '駐車ブレーキをかけ、エンジンを切り（READYの表示も消し）、全員が降ります', 'タイヤが地面に付いているときだけ', '決して体を入れないでください', 'チェーンは付けられません', '雪や氷の道では使わないで', '50〜100km', 'タイヤが外れるおそれ'))
        for text in (*self.both(SPARE), *self.both(KIT)):
            self.assertIn('パンクしたとき', text)  # the word to look for in the manual
            self.assertNotRegex(text, r'^\d+\. ')
        for text in self.texts.values():
            self.assertNotRegex(text, r'(?i)N[·・-]?m\b|torque|トルク|jack(?:ing)? point|ジャッキポイント')

    def test_what_one_says_is_the_same_japanese(self):
        english, japanese = self.texts['en'], self.texts['ja']
        said = re.search(r'^> 「(.+)」$', japanese, re.M).group(1)
        self.assertIn(f'> **{said}**<br>*', english)
        sentences = [text for text in re.findall('「([^」]+)」', japanese) if re.search(r'(?:す|か|せん|した|ます)。?$', text) and text not in (said, 'お願いします')]
        self.assertEqual(len(sentences), 8)
        for sentence in sentences:
            self.assertRegex(english, f'「{re.escape(sentence)}」 [*][^*]+[*] [(]')
        questions = [re.match(r'\*\*(.+?)\*\*', line).group(1) for line in re.findall(r'^\d\. (\*\*.+)$', self.sections['ja'][SHOP], re.M)]
        own = re.findall(r'^\d\. \*\*(.+?)\*\*<br>\*(.+?)\*<br>', self.sections['en'][SHOP], re.M)
        self.assertEqual(questions, [question for question, _ in own])
        self.assertEqual(len(questions), 4)
        for _, letters in own:
            self.assertNotRegex(letters, JAPANESE)

    def test_it_says_what_has_no_source_and_promises_nothing(self):
        for lang, words in (('en', ('has no source yet', 'No mechanic has')), ('ja', ('まだ出典がありません', '整備士の確認は、まだありません'))):
            for word in words:
                self.assertIn(word, self.sections[lang][SOURCES])
            self.assertNotRegex(self.texts[lang], r'(?i)\bsafe to drive\b|走っても安全|\blaws?\b|法律|fraud|詐欺')

    def test_whoever_has_such_a_tire_finds_it(self):
        for path, link in (('README.md', './docs/flat-tire.md'), ('README.ja.md', './docs/flat-tire.ja.md'), ('docs/car-stopped.md', './flat-tire.md'), ('docs/car-stopped.md', './flat-tire.md#what-you-see'),
                           ('docs/car-stopped.ja.md', './flat-tire.ja.md'), ('docs/car-stopped.ja.md', './flat-tire.ja.md#見て決める'), ('_data/symptom_card.yml', '/docs/flat-tire}'), ('llms.txt', '/docs/flat-tire.html')):
            self.assertIn(f'{link})' if link.startswith('./') else link, read(path), path)


class TheSkill(unittest.TestCase):
    """The tire skill had sizes, wear and seasons, and nothing for somebody beside the car. Now an AI hears first what the page says."""
    SAYS = {
        'en': ('- **A flat tire, or a nail in one**', ('before any question about the car', 'only what fits', 'nobody changes a tire on the shoulder', 'Nobody drives on a flat tire, except slowly out of danger on an ordinary road', 'cracked or bent wheel: no driving, even with air', 'on an expressway not on the shoulder', 'only go to a shop, at up to 80 km/h', 'before the next drive', 'behind the barrier', 'nobody puts air into one that was driven flat', 'burst', 'stays in', 'a bulge', 'even with air', 'asks before driving there', 'orange tire pressure light',
               'even in a hurry', 'only go to a shop', "owner's manual", 'the door open first', 'exhaust gas can kill', 'beside the tire', 'never on a slope, gravel, grass, snow or ice', 'neither the jacking points nor the steps from memory', 'stands on the ground', 'under the car', '80 km/h', 'no snow chains', '50 to 100 km', 'loose wheel', 'whether one tire is enough', 'Do not judge from afar')),
        'ja': ('- **パンクした、釘が刺さった**', ('車種やサイズを尋ねる前に', '状況に合うことだけ', '路肩でタイヤを替えない', 'つぶれたまま走らない（ふつうの道で、止まった所が危ないときだけ', '空気が残っていても走らない', '高速道路では、路肩でなく', '入れても、時速80kmまで', '次に乗る前に', 'ガードレールの外', 'つぶれたまま走ったタイヤには、空気を入れない', '破裂', '抜かない', 'ふくらんでいる', '空気が残っていても', '乗って行ってよいかを聞いてもらう', 'オレンジ色の空気圧のマーク',
               '急いでいても', '店までしか走れない', '取扱説明書', '先にシャッターを開ける', '排気ガスは命にかかわる', 'タイヤのそばに立たない', '坂、砂利や草、雪や氷の上ではしない', '記憶で教えず', '地面に付いているとき', '車の下に体を入れない', '時速80km', 'チェーンは付けられず', '50〜100km', '外れかけている', '1本だけではいけないか', '店が間違っているとは言わない')),
        'es': ('- **Un neumático pinchado', ('antes de preguntar nada sobre el coche', 'solo lo que encaja', 'nadie cambia un neumático en el arcén', 'No circular con un neumático desinflado, salvo despacio y en una vía normal', 'no circular, aunque quede aire', 'en una autopista no en el arcén', 'hasta un taller, a 80 km/h', 'antes del siguiente viaje', 'detrás de la barrera', 'no inflar uno con el que se ha circulado desinflado', 'reventar', 'no se saca', 'un bulto', 'aunque quede aire', 'preguntar antes de ir', 'testigo naranja de la presión',
               'aunque haya prisa', 'solo se puede ir hasta un taller', 'manual del coche', 'abrir antes la puerta', 'los gases de escape pueden matar', 'junto al neumático', 'nunca en una cuesta, grava, hierba, nieve o hielo', 'No dar de memoria ni los puntos para el gato (gata) ni los pasos', 'apoyado en el suelo', 'debajo del coche', '80 km/h', 'no admite cadenas', '50-100 km', 'rueda suelta', 'si basta con uno', 'No juzgar a distancia')),
    }

    def test_what_to_do_comes_before_the_questions(self):
        for lang, (start, words) in self.SAYS.items():
            text = read(f'skills/tire-wheel-advisor/README{"" if lang == "en" else "." + lang}.md')
            first = re.search(r'^- .*$', text, re.M).group(0)
            self.assertTrue(first.startswith(start), first[:80])
            for word in words:
                self.assertIn(word, first, lang)
            self.assertIn(f'docs/flat-tire{".ja" if lang == "ja" else ""}.html)', first, lang)
        head, body = read('skills/tire-wheel-advisor/SKILL.md').split('\n---\n', 1)
        self.assertIn('a flat tire or a nail in one', head)
        self.assertRegex(body, r'\n1\. Danger first\. .*before any question about the car or the size.*\n2\. Gather vehicle context')

    def test_the_combined_prompt_has_the_short_form_before_the_questions(self):
        danger = ' '.join(read('integrations/garage-assistant-system-prompt.md').split('## Danger first\n')[1].split('\n## Routing\n')[0].split())
        for word in ('A flat tire, or a nail in one: nobody changes it on the shoulder', 'nobody drives on it', 'a call to a tire shop comes before the drive', 'do not drive, even with air in it', 'on an expressway not onto the shoulder', 'only as far as a shop', 'never on snow or ice', 'puts air into it after it was driven flat (it can burst)', 'the nail stays in', 'Sealant only after a call to a shop', "from the owner's manual, not from memory", 'after 50 to 100 km'):
            self.assertIn(word, danger)


if __name__ == '__main__':
    unittest.main()
