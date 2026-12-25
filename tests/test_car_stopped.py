"""What to do when a car does not go on or is stuck in snow: docs/car-stopped.md and .ja.md, the skills, the garage prompt and the question for an AI.

A wrong word here can cost a life, so these tests hold what each place has to say and what none may say.
"""
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import validate_repo  # noqa: E402

LANGUAGES = {'en': '', 'ja': '.ja', 'es': '.es'}
JAPANESE = '[\u3040-\u30ff\u4e00-\u9fff]'


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


def paragraph(text, start):
    found = [line for line in text.split('\n') if line.startswith(start)]
    assert len(found) == 1, f'{len(found)} lines begin with {start}'
    return found[0]


class ThePage(unittest.TestCase):
    texts = {lang: read(f'docs/car-stopped{LANGUAGES[lang]}.md') for lang in ('en', 'ja')}
    sections = {lang: [part.split('\n', 1) for part in text.split('\n## ')[1:]] for lang, text in texts.items()}
    steps = {lang: [re.findall(r'^\d+\. (.*)', body, re.M) for _, body in parts] for lang, parts in sections.items()}
    points = {lang: [re.findall(r'^- (.*)', body, re.M) for _, body in parts] for lang, parts in sections.items()}

    def test_both_languages_have_the_same_steps_and_facts(self):
        self.assertEqual(*(validate_repo.shared_facts(text, lang) for lang, text in self.texts.items()))
        self.assertEqual(*([len(steps) for steps in parts] for parts in self.steps.values()))
        # The English page has one more point: what to say on the phone to 110.
        self.assertEqual([len(points) for points in self.points['en']], [len(points) + (i == 0) for i, points in enumerate(self.points['ja'])])

    def test_out_of_the_car_first_then_110_and_only_then_the_insurer(self):
        for lang, words in (('en', (('Hazard lights', 'shoulder'), ('Everybody out on the left and behind the guard rail', 'Do not wait in the car'), ('[110](tel:110)', '#9910', 'emergency phone', '[119](tel:119)'), ('insurer', 'JAF'))),
                            ('ja', (('ハザードランプ', '路肩'), ('全員、左側のドアから降りて、ガードレールの外に出ます', '車の中で待たないでください'), ('[110番](tel:110)', '#9910', '非常電話', '[119番](tel:119)'), ('保険会社', 'JAF')))):
            self.assertEqual(len(self.steps[lang][0]), len(words))
            for step, own in zip(self.steps[lang][0], words):
                for word in own:
                    self.assertIn(word, step)
            # When the whole road stands still in snow, this part would send people out into it.
            self.assertRegex(self.points[lang][0][0], r'\(#(?:stuck-in-snow|雪で動けない)\)')

    def test_whom_to_call_in_this_order(self):
        for lang, words in (('en', ('rental', 'insurance', 'JAF', 'maker')), ('ja', ('レンタカー', '自動車保険', 'JAF', 'メーカー'))):
            for step, word in zip(self.steps[lang][3], words, strict=True):
                self.assertIn(word, step)
            self.assertIn('(tel:0570008139)', self.steps[lang][3][2])
        # An iPhone does not dial a link with this sign.
        for text in self.texts.values():
            self.assertNotRegex(text, r'tel:[^)]*(?:#|%23)')

    def test_the_four_questions_can_be_read_out_without_japanese(self):
        japanese = [re.fullmatch(r'\*\*([^*]+。)\*\*', question)[1] for question in self.steps['ja'][4]]
        self.assertEqual(len(japanese), 4)
        for question, own in zip(self.steps['en'][4], japanese, strict=True):
            original, letters, english = question.split('<br>')
            self.assertEqual(original, f'**{own}**')
            self.assertRegex(letters, r'^\*[A-Z].*[.?]\*$')
            self.assertNotRegex(letters + english, JAPANESE)
        for question, word in zip(japanese, ('出張、夜間や休日、作業', '最大で', '断ると', 'SMS')):
            self.assertIn(word, question)
        # What the English page wants somebody to say has Latin letters, too.
        for sentence in re.findall(r'「[^」]+」(.*)', self.texts['en']):
            self.assertRegex(sentence, r'^ \*[A-Z]')

    def test_the_form_for_the_glove_box_has_room_for_a_pen(self):
        for lang in ('en', 'ja'):
            self.assertEqual([bool(re.search('＿{8}$', point)) for point in self.points[lang][7]], [True, True, True, False])

    def test_what_has_no_source_yet_says_so(self):
        for lang, words in (('en', 'Everything else has no source yet, such as railway crossings, smoke and fuel, feeling ill, hybrids and electric cars, rental cars.'),
                            ('ja', 'このほかのこと（踏切、煙やガソリンのにおい、体の具合が悪いとき、ハイブリッド車と電気自動車、レンタカーなど）には、まだ出典がありません。')):
            self.assertIn(words, self.points[lang][8][-1])

    def test_what_the_page_leaves_out(self):
        body = {lang: text.split('\n## ')[1:-1] for lang, text in self.texts.items()}  # without the sources
        for lang, words in (('en', r'(?i)\bppm\b|\bminutes?\b|\bmeters?\b|\blaws?\b|legal|cooling.off|jumper|\bclamp|any help|scam|fraud'),
                            ('ja', r'ppm|\d+分|メートル|法律|違法|クーリング|ブースターケーブル|ジャンプスタート|詐欺|悪質')):
            self.assertNotRegex('\n'.join(body[lang]), words)


# What the rule for snow has to say in each language, whatever the skill. The window comes up only as something that is not enough.
SNOW = {
    'en': (r'before any question about the', r'can kill, even if nobody smells', r'window open a little is not enough', r'[Hh]eadache, nausea, dizziness or great sleepiness', r'doors open', r'emergency number'),
    'ja': (r'車種などを尋ねる前に', r'においがしなくても命にかかわ', r'窓を少し開けるだけでは防げない', r'頭痛、吐き気、めまい、強い眠気', r'ドアを開けて外の空気を吸い', r'119番（日本以外では、その国の緊急番号）'),
    'es': (r'antes de preguntar nada sobre el', r'pueden matar, aunque nadie huela nada', r'abrir un poco la ventanilla no basta', r'[Dd]olor de cabeza, náuseas, mareo o mucho sueño', r'abrir las puertas', r'llamar a emergencias'),
}
# If the engine runs all the same: the exhaust pipe again and again, no sleep, and no time that would be safe.
RUNNING = {
    'en': (r'clear the snow around the exhaust pipe, and again and again while it snows', r'never name a time that would be safe'),
    'ja': (r'排気管のまわりの雪をどけ、雪が降る間は何度もどけ', r'「何分までなら安全」とは言わない'),
    'es': (r'la nieve alrededor del tubo de escape,', r'mientras nieve', r'no decir nunca cuánto tiempo sería seguro'),
}
HYBRID = {'en': r'starts its engine by itself, however quiet it is.*READY is out', 'ja': r'静かでもエンジンが自動でかか.*READYの表示が消えた', 'es': r'arranca el motor por sí solo, aunque esté en silencio.*READY se ha apagado'}
RULES = {  # the first words of the rule in each skill
    'vehicle-troubleshooting': {'en': '- **Stuck in snow**', 'ja': '- **雪で動けない**', 'es': '- **Atrapado en la nieve**'},
    'ev-assistant': {'en': '- **Stuck in snow**', 'ja': '- **雪で動けない**', 'es': '- **Atrapado en la nieve**'},
    'commercial-vehicle-assistant': {'en': '- **Night in the cab in snow**', 'ja': '- **雪の夜のキャビン**', 'es': '- **Noche en la cabina con nieve**'},
}
# Whoever is sent to a tow truck hears whom to call and what to ask first.
CALLS = {
    'en': (r'road service of the (?:customer\'s )?car insurance', r'(?:before|before a|before any) firm from a web search', r'total', r'before anybody sets out|Before anybody sets out'),
    'ja': (r'自動車保険のロードサービス|自動車保険のものを', r'検索で見つけた業者', r'総額', r'出発する前に'),
    'es': (r'asistencia en carretera \(asistencia vial\)', r'una empresa encontrada en internet', r'el (?:precio )?total', r'[Aa]ntes de que nadie se ponga en camino'),
}
JAPAN = {'en': 'In Japan', 'ja': '日本では', 'es': 'En Japón'}


class TheSkills(unittest.TestCase):
    def says(self, text, patterns, name):
        for pattern in patterns:
            with self.subTest(name, pattern=pattern):
                self.assertRegex(text, pattern)

    def test_the_rule_for_snow(self):
        for skill, starts in RULES.items():
            for lang, start in starts.items():
                rule, name = paragraph(read(f'skills/{skill}/README{LANGUAGES[lang]}.md'), start), f'{skill} {lang}'
                self.says(rule, SNOW[lang] + (RUNNING[lang] if skill != 'ev-assistant' else ()) + ((HYBRID[lang],) if skill != 'commercial-vehicle-assistant' else ()), name)
                self.assertNotRegex(rule, r'\d+ ?(?:min|分|h\b|hours|時間|cm|ppm)', f'{name}: no figure that somebody could take for safe')

    def test_an_electric_car_may_keep_its_heating(self):
        for lang, words in (('en', ('makes no exhaust gas of its own', 'need not go off at once', 'before the battery runs low', 'promise no number of hours', 'another car close by', 'stove or fire')),
                            ('ja', ('排気ガスを出さない', 'すぐに切らなくてよい', '電池が減りすぎる前に', '「何時間もつ」とは約束しない', '近くの車の排気ガス', 'コンロ')),
                            ('es', ('no echa gases de escape', 'no hace falta apagarla enseguida', 'antes de que la batería baje demasiado', 'no prometer un número de horas', 'otro coche', 'hornillo'))):
            rule = paragraph(read(f'skills/ev-assistant/README{LANGUAGES[lang]}.md'), RULES['ev-assistant'][lang])
            for word in words:
                self.assertIn(word, rule)

    def test_a_bill_far_above_the_advert(self):
        for lang, start, patterns in (('en', '- **The bill of a road service', (r'threatens .* police come first \(110 in Japan\)', r'picture of the advert', r'sign nothing more', r'Before paying, .*188.* insurer', r'has to pay or need not', r'do not judge what the law says', r'do not call it fraud')),
                                      ('ja', '- **ロードサービスの請求が', (r'脅されたり.*先に警察（日本では110番）', r'広告の画面を残し', r'それ以上サインしない', r'払う前に、.*188.*保険会社', r'払う義務があるかどうか、法律上どうなるかは判断せず、詐欺とも決めつけない')),
                                      ('es', '- **La factura de la asistencia', (r'amenaza .* primero la policía \(110 en Japón\)', r'foto del anuncio', r'no firmar nada más', r'Antes de pagar, .*188.* seguro', r'tiene que pagar ni que no', r'no juzgar lo que dice la ley', r'no llamarlo fraude'))):
            rules = [paragraph(read(f'skills/{skill}/README{LANGUAGES[lang]}.md'), start) for skill in ('vehicle-troubleshooting', 'repair-estimate-reviewer')]
            self.assertEqual(*rules)
            self.says(rules[0], patterns, f'bill {lang}')

    def test_danger_comes_before_the_questions_about_the_car(self):
        for skill in (*RULES, 'obd2-diagnostic-assistant'):
            rules = read(f'skills/{skill}/SKILL.md').split('## Operating rules\n\n')[1].split('\n')
            self.assertRegex(rules[0], r'^1\. Danger first\. .*stuck in snow.*before any question about the car', skill)
            self.assertRegex(rules[1], r'^2\. Gather vehicle context', skill)
        self.assertRegex(read('AGENTS.md'), r'\n1\. Danger first: .*\n2\. Then gather vehicle context')
        self.assertIn('- Danger comes before context: ', read('integrations/claude-project-template.md'))

    def test_the_garage_prompt_has_both_rules_before_the_routing(self):
        prompt = read('integrations/garage-assistant-system-prompt.md').split('```text\n')[1].split('```')[0]
        danger = ' '.join(prompt.split('## Danger first\n')[1].split('\n## Routing\n')[0].split())
        self.says(danger, ('before any question about the car', *SNOW['en'][1:4], 'doors open', RUNNING['en'][0].split(', and')[0], 'again and again', 'never name a safe time', r'starts its engine by itself: switch it off until READY is out', *CALLS['en']), 'garage prompt')

    def test_every_text_that_sends_people_to_a_tow_truck_says_whom_to_call(self):
        sends = {'en': r'"tow it"|tow truck|roadside assistance|\*\*A car that does not go on', 'ja': r'レッカー|ロードサービス', 'es': r'grúa»|asistencia en carretera'}
        found = []
        for path in sorted([*ROOT.glob('skills/*/README*.md'), ROOT / 'integrations/garage-assistant-system-prompt.md']):
            lang = {'.ja': 'ja', '.es': 'es'}.get(Path(path.stem).suffix, 'en')
            for text in re.split(r'\n(?=- |\d+\. |#|\n)', path.read_text(encoding='utf-8')):
                text = ' '.join(text.split())
                # A flooded electric car goes to those who can handle its battery: the maker or a qualified workshop. A bill comes afterwards.
                if not re.search(sends[lang], text) or re.match(r'- \*\*(?:Flooded car|冠水した車|Coche inundado|ロードサービスの請求が)', text):
                    continue
                name = str(path.relative_to(ROOT))
                found.append(name)
                self.says(text, CALLS[lang], name)
                # The numbers of Japan stand only behind its name.
                before, _, japan = text.partition(JAPAN[lang])
                for number in ('110', '119', 'JAF', '188'):
                    self.assertIn(number, japan, name)
                    self.assertNotIn(number, before, name)
        self.assertEqual(len(found), 10, found)


if __name__ == '__main__':
    unittest.main()
