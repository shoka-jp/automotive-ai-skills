"""The signs that a driver can notice: `signs` of an entry in data/known-issues/index.yaml.

scripts/build_brief_data.py compares them with the two texts of the entry, which are the only source: a warning light stands in the
signs if the section about the symptoms names it, and what to do now has no step that the entry does not have. An "engine off" that
is right for most cars would be wrong for one Honda message, where the engine has to idle: where a text says so about a light, the
advice for this light says it too. scripts/build_car_pages.py puts the signs on the pages of the cars, with the names of the lights
from data/warning-lights.yaml.
"""
import re

BOTH = {'en': str, 'ja': str}
SIGN = {'lights?': [str], 'other?': [BOTH], 'now': BOTH, 'from': str, 'notices?': list, 'codes?': [str], 'years?': [int], 'only?': BOTH}
# Who names the sign, and who says what to do now. The page says so behind the advice and behind the notice.
#   maker    the maker's pages name the sign and say what to do
#   notice   the cited pages name the sign, or the failure itself; what to do is this project's advice
#   project  the entry says that the cited pages name no (early) sign, so sign and advice are this project's
FROM = ('maker', 'notice', 'project')
UNNAMED = 'unnamed'  # the light of an entry that does not say which one
SECTION = {'en': 'Symptoms an owner can detect', 'ja': 'オーナーが検知できる症状'}
SENTENCES = {'en': re.compile(r'(?<=[.!?:;])\s+|\n'), 'ja': re.compile(r'(?<=[。：])|\n')}
# "They do not mention the airbag warning light": this light is no sign.
DENIED = {'en': re.compile(r'\bnot mention\b|\bno warning light\b'), 'ja': re.compile(r'触れていない|出てきません')}
NO_SIGN = {
    'en': re.compile(r'\b(?:names?|lists?|describes?) no\b[^.]*\bsigns?\b|\bnot describe a sign\b|\bNone are described\b'),
    'ja': re.compile(r'(?:兆候|前ぶれ|症状)[^。]*(?:書かれて(?:い?ません|おらず)|記載はありません)'),
}
# The steps that `now` can name. Both languages name the same ones, and the entry has each of them.
STEPS = {
    'stop': (r'\bstop (?:in|some|at|where)|safest place|\bpark on\b', r'(?:場所|所)に(?:止め|停め)'),
    'let the engine idle': (r'\bidling until|\bengine idling\b', r'エンジンをかけたまま'),
    'switch off': (r'\b(?:switch|leave)[^.,]*(?:engine|car|it) off\b', r'(?:エンジン|電源)を切'),
    'hazard lights': (r'hazard lights', r'ハザード'),
    'leave the car': (r'\beveryone\b|\bget away\b|(?:outside|behind) the guard ?rail', r'全員|車から離れ|ガードレールの外側'),
    'fire service': (r'\b119\b', r'119番'),
    'roadside assistance': (r'roadside assistance', r'ロードサービス'),
    'tow': (r'\btow\b|\btransport\b', r'搬送'),
    'dealer': (r'\bdealers?\b', r'販売店|販売会社'),
    'workshop': (r'\bworkshops?\b', r'工場'),
    'parking brake': (r'parking brake', r'(?:パーキング|駐車)ブレーキ'),
    'air conditioner off': (r'air conditioner off', r'エアコンを切'),
}
IDLE = 'let the engine idle'  # the one step that must not get lost: whoever switches the engine off stops the cooling
LONGEST = {'en': 200, 'ja': 100}  # characters of `now`


def spellings(light, lang):
    return light.get('in_text', {}).get(lang) or [light['name'][lang]]


def names_light(light, section, lang):
    return any(word.lower() in sentence.lower() and not DENIED[lang].search(sentence) for sentence in SENTENCES[lang].split(section) for word in spellings(light, lang))


def missing_words(words, text, lang):
    """The words of a sign that the text of the entry does not have: Japanese ones by their kanji and katakana, English ones from
    five letters on by their first five, so that "stalls" is found in "stalling"."""
    parts = re.findall(r'[一-龠々]+|[ァ-ヶー]{2,}', words) if lang == 'ja' else re.findall(r'[a-z]{5,}', words.lower())
    return [part for part in parts if (part if lang == 'ja' else part[:5]) not in text.lower()]


def check(key, row, texts, lights, codes):
    """Stop where an entry says one thing and its signs another. texts: its two files without the example question; codes: the model
    codes of its cars."""
    known = {light['id']: light for light in lights}
    signs, listed, section = row['signs'], {str(number) for number in row.get('campaign_ids') or []}, {}
    for lang, heading in SECTION.items():
        found = re.search(rf'^## {heading}\n(.*?)(?=^## |\Z)', texts[lang], re.M | re.S)
        assert found, f'{row["files"][lang]}: the section "## {heading}" is missing'
        section[lang] = found[1]
    for number, sign in enumerate(signs, 1):
        place = f'{key}: signs {number}'
        assert sign.get('lights') or sign.get('other'), f'{place}: needs lights or other'
        assert sign['from'] in FROM, f"{place}: from is one of {', '.join(FROM)}, not {sign['from']}"
        for light in sign.get('lights', []):
            assert light in known, f'{place}: {light} is not in data/warning-lights.yaml'
        for notice in map(str, sign.get('notices') or []):
            assert notice in listed, f'{place}: notices has {notice}, which is not in campaign_ids'
        for code in sign.get('codes', []):
            assert code in codes, f'{place}: codes has {code}, but no car with this entry has it'
        years = sign.get('years', [])
        assert not years or len(years) == 2 and years[0] <= years[1], f'{place}: years has the first and the last build year, not {years}'
        for lang, text in texts.items():
            name = row['files'][lang]
            for light in sign.get('lights', []):
                assert names_light(known[light], section[lang], lang), f'{place}: {name} does not name {light} in the section "{SECTION[lang]}" ({", ".join(spellings(known[light], lang))})'
            for year in years:
                assert re.search(rf'(?<!\d){year}(?!\d)', text), f'{place}: years has {year}, which {name} does not name'
            for words in [*sign.get('other', []), *([sign['only']] if 'only' in sign else [])]:
                lost = missing_words(words[lang], text, lang)
                assert not lost, f"{place}: “{words[lang]}” is not in the words of {name}, which does not have {', '.join(lost)}"
            assert len(sign['now'][lang]) <= LONGEST[lang], f"{place}: now has {len(sign['now'][lang])} characters in {lang}, more than {LONGEST[lang]}"
        for step, patterns in STEPS.items():
            said = {lang: re.search(pattern, sign['now'][lang], re.I) for lang, pattern in zip(texts, patterns)}
            assert bool(said['en']) == bool(said['ja']), f"{place}: now says “{step}” only in {'English' if said['en'] else 'Japanese'}"
            for lang, pattern in zip(texts, patterns):
                assert not said[lang] or re.search(pattern, texts[lang], re.I), f"{place}: now says “{step}”, but {row['files'][lang]} does not. Say it there in the same words, marked as this project's advice"
        for lang, pattern in zip(texts, STEPS[IDLE]):
            for light in sign.get('lights', []):
                asked = any(re.search(pattern, line, re.I) and names_light(known[light], line, lang) for line in texts[lang].split('\n'))
                assert not asked or re.search(pattern, sign['now'][lang], re.I), f"{place}: now does not say “{IDLE}”, but {row['files'][lang]} does where it names {light}"
    # The other way round: nothing that the text says about a sign gets lost.
    for light in (light for light in lights if light['id'] != UNNAMED):
        for lang in texts:
            assert not names_light(light, section[lang], lang) or any(light['id'] in sign.get('lights', []) for sign in signs), (
                f"{key}: {row['files'][lang]} names the {light['name']['en']} as a sign, but `signs` in index.yaml does not")
    if listed and (not signs or any(sign['from'] == 'project' for sign in signs)):
        for lang in texts:
            assert NO_SIGN[lang].search(section[lang]), (
                f"{key}: {row['files'][lang]} does not say that the cited pages name no sign, but its signs are {'empty' if not signs else 'from the project'}. If that is true, say so there: “The notice names no sign”, 「届出に、兆候は書かれていません」")


def for_page(sign, lights):
    """A sign as the page of a car shows it: the lights first, by their names. `notices`, `codes` and `years` say for which cars it stands there."""
    known = {light['id']: light for light in lights}

    def words(lang):
        names = [{'light': light, 'name': known[light]['name'][lang], **({'hint': known[light]['hint'][lang]} if 'hint' in known[light] else {})} for light in sign.get('lights', [])]
        return {'names': [*names, *({'name': other[lang]} for other in sign.get('other', []))], 'now': sign['now'][lang], **({'only': sign['only'][lang]} if 'only' in sign else {})}
    return {**{field: sign[field] for field in ('notices', 'codes', 'years') if field in sign}, 'from': sign['from'], 'en': words('en'), 'ja': words('ja')}
