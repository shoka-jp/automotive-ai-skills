"""The pages of the cars: cars/<profile>.md and .ja.md, their lists in cars/README.md and README.ja.md, and _data/cars.json, which
_layouts/car.html reads.

scripts/build_brief_data.py writes them together with the data of the brief, from the same sources, so a new
entry or profile needs no other step and no text by hand. The page files have only front matter. The words
around the data are in _data/car_texts.yml. The landing page has the same list from _includes/cars.html.
"""
import json
import re
from pathlib import Path

import yaml

import build_signs

ROOT = Path(__file__).resolve().parents[1]
DATA = '_data/cars.json'
SITE = 'https://shoka-jp.github.io/automotive-ai-skills'
LIST = {'en': ('/cars/', 'Recalls by car'), 'ja': ('/cars/README.ja.html', '車種別のリコール')}
LIST_FILES = {'en': 'cars/README.md', 'ja': 'cars/README.ja.md'}
LIST_MARKS = ('<!-- Made by scripts/build_brief_data.py. Do not edit: change data/vehicle-profiles.yaml, then run it again. -->',
              '<!-- End of the list made by scripts/build_brief_data.py -->')
# The usual order in Japan. Other makers follow by name.
MAKERS = ('Toyota', 'Nissan', 'Honda', 'Mazda', 'Subaru', 'Suzuki', 'Mitsubishi', 'Daihatsu')
KINDS = {
    'recall': ('recall', 'リコール'), 'improvement_measure': ('improvement measure', '改善対策'),
    'service_campaign': ('service campaign', 'サービスキャンペーン'), 'warranty_extension': ('warranty extension', '保証期間延長'),
    'manufacturer_specification': ('manufacturer information', 'メーカー資料'),
}
# The ministry's search finds every code that contains the text; the hyphen in front stands for the prefix
# (assets/js/brief-core.js makes the same links, and tests/car-pages.test.js compares them).
OFFICIAL = 'https://renrakuda.mlit.go.jp/renrakuda/ris-search-result-car.html?selCarTp=1&model_name=-'
# The box at the top of a page says for every notice: look for its number in the maker's lookup, what 「実施済」 means and when it can be
# missing, that the repair is free, ask for the record, and call a dealer if nothing shows that it is done (the steps in _data/car_texts.yml,
# _includes/recall-lookup.html). A card does not repeat these sentences of an entry. So nobody says them any more if the box stops:
# tests/car-pages.test.js looks for them in the steps, tests/brief-browser.mjs on every built page. Each pattern here is one whole sentence,
# and "#" stands for a number or date that the card itself shows. So a sentence with another number or date, or with a word of its own, stays
# on the card; if it repeats the box all the same, tests/car-pages.test.js tells its author.
SENTENCE = {'en': re.compile(r'(?<=[.!?]) (?=["“]?[A-Z])'), 'ja': re.compile(r'(?<=。)(?![」）])')}
DATE = re.compile(r'[A-Z][a-z]+ \d{4}|\d{4}年\d+月')
# The names and codes of cars: "Step WGN RP1 to RP5", 「ヴェゼルRU3/RU4」. "a diesel" or 「ディーゼル」 is a condition, not a name.
CAR = {'en': r'[A-Z][\w-]*(?: (?:to |and |or )?[A-Z][\w-]*)*', 'ja': r'(?!ディーゼル|ハイブリッド|ガソリン|ターボ)(?:[ァ-ヶー]+(?:[A-Z][A-Z\d/〜-]*)?|[A-Z][A-Z\d/〜-]*)'}
LOOK_FOR = {
    'en': rf"(?:[Ll]ook for|(?:On|For) an? (?:{CAR['en']}|hybrid built up to #), look for)"
          rf"(?:[ ,;]|#|recalls?|improvement measures?|\(改善対策 #\)|\({CAR['en']}\)|and|or|also|as well|for|look for|on an? {CAR['en']})+",
    'ja': rf"(?:#までに作られたハイブリッド車では、)?(?:[・、と（）]|#|リコール|改善対策|{CAR['ja']}(?:では|なら)|も?を?探し)+も?を?探す",
}
IN_THE_BOX = {
    'en': (rf"(?:(?:Before|Whatever) [^,.\d]+, e|E)nter the chassis number in (?:[A-Z]\w+|the maker)'s recall lookup(?: \([^)]+\))?"
           rf"(?: and (?:{LOOK_FOR['en']}|read the result for every recall number that appears, above all #(?:(?:, | and )#)*))?",
           LOOK_FOR['en'], r"[A-Z]\w+'s call centre \(0[\d-]+\) can tell you the status too", r'The lookup covers both',
           r'(?:A repair done since 2026-04-01 is|Since 2026-04-01, finished repairs are|A finished repair is) shown (?:there )?as "実施済み?" \(done\)'
           r'(?: with (?:its|the repair) date)?(?:, also for older notices like (?:this one|these))?'
           r"(?:; this recall leaves no mark on the car|; in [A-Z]\w+'s lookup, it can take two weeks or more to appear)?",
           r"""[A-Z]\w+'s lookup shows a repair done since 2026-04-01 as "実施済み?" \(done\)""",
           r'(?:[A-Z]\w+ says that a|A) finished repair can take two weeks or more to appear',
           r'According to Suzuki, the lookup shows a summary of each open recall, and says so if the work is done or the car is not covered',
           r'The repair is free', r'Suzuki describes both repairs as free of charge', r'If the recall is done, ask for the record',
           r'If the lookup does not name it although type and build date fit, ask a dealer whether the car is covered'),
    'ja': (rf"(?:[^、。\d]+、)?[^、。（）\d]+(?:（[^）]+）)?のリコール対象検索(?:（[^）]+）)?に車台番号を入力(?:する|し、(?:{LOOK_FOR['ja']}|出てきた届出番号ごとに結果を読む))",
           LOOK_FOR['ja'], r'とくに見るのは、#(?:・#)*である', r'実施状況は[ァ-ヶー]+（0[\d-]+）でも確認できる', r'検索は、(?:どちらにも|リコールと改善対策の両方に)対応している',
           r'(?:[ァ-ヶー一-龠]+の検索では、)?(?:2026年4月1日以降(?:に行った改善[はが]|、改善が済んだ車は)|改善が済んだ車は)'
           r'(?:、(?:#|これら)のような以前の届出でも)?(?:、(?:日付|修理日)とともに)?「実施済み?」と表示される',
           r'このリコールでは、車に目印が付かない', r'(?:[ァ-ヶー一-龠]+の検索では、|「実施済み?」と)表示されるまでに2週間以上かかることがある',
           r'[ァ-ヶー一-龠]+は、作業の後、検索結果に反映されるまで2週間以上かかる場合があるとしている',
           r'スズキによると、まだ済んでいないリコールは概要が表示され、改善済みか対象外なら、その旨が表示される',
           r'修理は無料である', r'スズキは、どちらの修理も無料としている', r'実施済みなら記録を求める',
           r'型式と製作日が合うのに検索結果に出ないときは、対象かどうかを販売店に確認する'),
}
IN_THE_BOX = {lang: re.compile(f"(?:{'|'.join(sentences)})[.。]") for lang, sentences in IN_THE_BOX.items()}
# Characters: the names of the signs in the line at the top of the page, which has two lines of a phone, and a whole search snippet. If a
# snippet gets too long, it names less of what the page has, so that there is room for the warning lights: people search for them.
LINE = {'en': 58, 'ja': 30}
SNIPPET = {'en': 270, 'ja': 145}
# The words around the signs (`signs` in _data/car_texts.yml) that the checklist tool uses, too.
SIGN_TEXTS = ('now', 'maker', 'project', 'no_early', 'only', 'call', 'proof', 'others')
CONTENTS = {'en': ('What to do now, what can happen, which codes and years, what to check before buying, and the official list.',
                   'What to do now, what can happen, which codes and years, and what to check before buying.', 'What to do now, and what can happen.', 'What to do now.'),
            'ja': ('今すること、起こること、対象の型式と製造年、購入前に確かめること、国土交通省の届出一覧へのリンクをまとめています。',
                   '今すること、起こること、対象の型式と製造年、購入前に確かめることをまとめています。', '今することと、起こることをまとめています。', '今することをまとめています。')}


def spans(years):
    """Years that touch or overlap are one span: a row with `spare` can lie over those of the other cars."""
    found = []
    for first, last in sorted(years):
        if found and first <= found[-1][1] + 1:
            found[-1] = (found[-1][0], max(found[-1][1], last))
        else:
            found.append((first, last))
    return tuple(found)


def by_years(rows, versions=None, split=False):
    """Codes with the same build years stand together: [{'codes': ['JF3', 'JF4'], 'years': [[2017, 2023]]}]. A word such as
    hybrid stands with them if it is true for all of them. With split, each version has a row of its own."""
    versions, years, groups, found = versions or {}, {}, {}, []
    for row in rows:
        years.setdefault(row['code'], []).append(row['years'])
    for code, own in years.items():
        groups.setdefault((spans(own), versions.get(code) if split else None), []).append(code)
    for (own, _), codes in groups.items():
        words = {versions.get(code) for code in codes}
        word = words.pop() if len(words) == 1 else None
        found.append({'codes': codes, 'years': [list(pair) for pair in own], **({'version': word} if word else {})})
    return found


def ends(values):
    """The first and the last value, or the only one."""
    values = sorted(set(values))
    return [values[0], values[-1]] if len(values) > 1 else values


def references(profile, entries, versions):
    """What the page lists: the newest notice first, references without a number last. A notice without a row for
    this car is left out. Notices for the same codes and build years stand together."""
    found = []
    for key in profile['entry_ids']:
        rows = profile.get('entry_windows', {}).get(key) or profile['variants']
        filed, each = entries[key]['filed'], profile.get('notice_windows', {}).get(key)
        own = {number: by_years(each[number] if each else rows, versions) for number in filed}
        groups = [] if filed else [{'rows': by_years(rows, versions), 'notices': []}]
        for number in sorted((number for number in filed if own[number]), key=filed.get, reverse=True):
            group = next((group for group in groups if group['rows'] == own[number]), None)
            if not group:
                groups.append(group := {'rows': own[number], 'notices': []})
            group['notices'].append({'id': number, 'filed': filed[number]})
        found.append((groups[0]['notices'][0]['filed'] if filed else '', {'entry': key, 'groups': groups}))
    return [item for _, item in sorted(found, key=lambda pair: pair[0], reverse=True)]


def notices(item):
    return sorted((notice for group in item['groups'] for notice in group['notices']), key=lambda notice: notice['filed'], reverse=True)


def numbers(items):
    """The numbers that the box at the top of the page tells the reader to look for, the newest first, and whether they are for
    different codes or build years of this car."""
    found = sorted((notice for item in items for notice in notices(item)), key=lambda notice: notice['filed'], reverse=True)
    cars = {frozenset((code, *years) for row in group['rows'] for code in row['codes'] for years in row['years'])
            for item in items for group in item['groups'] if group['notices']}
    return {'numbers': list(dict.fromkeys(notice['id'] for notice in found)), 'differ': len(cars) > 1}


def model_names(profile):
    """The maker and the names of the model without its codes: "Subaru XV / Impreza GTE" gives XV and Impreza."""
    maker, *words = profile['label']['en'].split()
    codes = {variant['code'] for variant in profile['variants']}
    end = next((i for i, word in enumerate(words)
                if len(part := re.split('[/–]', word.lstrip('('))[0]) > 1 and any(part in code for code in codes)), len(words))
    return maker, ' '.join(words[:end]).split(' / ')


def same_model(one, other):
    """Another generation or body: the same maker and name, also "Spacia" and "Spacia Base"."""
    return one[0] == other[0] and any(a == b or a.startswith(b + ' ') or b.startswith(a + ' ') for a in one[1] for b in other[1])


def maker_order(name):
    return (MAKERS.index(name) if name in MAKERS else len(MAKERS), name)


def split_title(title, where):
    cars, dash, event = title.partition(' — ')
    assert dash and event, f"{where}: a title names the cars, then ' — ', then what can happen: {title}"
    return cars, event[0].upper() + event[1:]


def risk(event):
    """What can happen stands in brackets at the end of the title of a notice."""
    found = re.search(r'[(（]([^()（）]+)[)）]$', event)
    return found[1][0].upper() + found[1][1:] if found else event


def sign_blocks(items, signs, versions):
    """What the page of a car lists by sign: the lights first, in the order of data/warning-lights.yaml, then the other signs, those for
    the fire service before the rest, and each time the newest notice first. References with the same signs and the same advice stand
    in one block, each with the numbers, codes and build years that the sign is about. `elsewhere`: the text names the sign, but none
    of its numbers is about it. That says something only where no other reference has the sign."""
    order, blocks = {light: place for place, light in enumerate(signs['lights'])}, {}

    def about(group, sign):
        """The rows of a group of notices that the sign is about."""
        wanted, codes, (begin, end) = sign.get('notices'), sign.get('codes'), sign.get('years', (0, 9999))
        if wanted and not any(notice['id'] in wanted for notice in group['notices']):
            return []
        return [{'code': code, 'years': [max(first, begin), min(last, end)]} for row in group['rows'] for code in row['codes'] if not codes or code in codes
                for first, last in row['years'] if first <= end and last >= begin]
    for item in items:
        for place, sign in enumerate(signs['entries'].get(item['entry'], [])):
            groups = [group for group in item['groups'] if about(group, sign)]
            if groups:
                found = {'entry': item['entry'], 'sign': place,
                         'numbers': [notice['id'] for notice in notices({'groups': groups}) if 'notices' not in sign or notice['id'] in sign['notices']],
                         'rows': by_years([row for group in groups for row in about(group, sign)], versions), **({'elsewhere': True} if sign.get('notices') == [] else {})}
                blocks.setdefault(json.dumps([sign['en']['names'], sign['en']['now'], sign['from'] == 'maker']), []).append(found)

    def rank(block):
        sign = signs['entries'][block[0]['entry']][block[0]['sign']]['en']
        light = min((order[name['light']] for name in sign['names'] if 'light' in name), default=len(order))
        return light, light == len(order) and '119' not in sign['now']
    return sorted(([item for item in block if 'elsewhere' not in item] or block for block in blocks.values()), key=rank)


def sign_names(blocks, signs, lang):
    """The names of the signs of a car, each one once, the lights first."""
    found = {}
    for block in blocks:
        for name in signs[block[0]['entry']][block[0]['sign']][lang]['names']:
            found.setdefault(name['name'], name)
    return sorted(found.values(), key=lambda name: 'light' not in name)


def some_names(names, lang, count, hint=False):
    """The first names of a list: 「充電警告灯（赤いバッテリーのマーク）、異音など」, and "and more" if others are left. The first can have its hint."""
    words = [name['name'] for name in names[:count]]
    if hint and 'hint' in names[0]:
        words[0] += f"（{names[0]['hint']}）" if lang == 'ja' else f" ({names[0]['hint']})"
    return ('、' if lang == 'ja' else ', ').join(words) + (('など' if lang == 'ja' else ' and more') if count < len(names) else '')


def line(names, lang):
    """The names for the line at the top of the page: as many lights as there is room for, and the hint of the first if that costs none.
    A warning light that no text names says something only where no other light stands."""
    named = [name for name in names if name.get('light') != build_signs.UNNAMED]
    names = named if any('light' in name for name in named) else [{'name': name['name']} for name in names]
    fits = [(sum('light' in name for name in names[:count]), hint, count) for count in range(1, len(names) + 1) for hint in (False, True)
            if count == 1 and not hint or len(some_names(names, lang, count, hint)) <= LINE[lang]]
    _, hint, count = max(fits)
    return some_names(names, lang, count, hint)


def for_card(entry, lang, cars):
    """The first point of the checklist as a card shows it: without the sentences that the box at the top of the page says anyway.
    Often nothing is left. Like the box, the card says 修理 and not 改善, except in 改善対策 and in quotations. The checklist tool
    shows the same text below the line of a folded reference (`advice` in the bundle)."""
    shown = [number.removeprefix('改-') for number in entry['campaign_ids']] + DATE.findall(cars)

    def said(sentence):
        for text in shown:
            sentence = re.sub(rf'(?<!\d){text}(?!\d)', '#', sentence)
        return IN_THE_BOX[lang].fullmatch(sentence)
    rest = [sentence for sentence in SENTENCE[lang].split(entry['localized'][lang]['checks'][0]) if not said(sentence)]
    if lang == 'en':
        return ' '.join(rest)
    return re.sub('「[^」]*」|改善(?!対策)', lambda found: '修理' if found[0] == '改善' else found[0], ''.join(rest))


def car_data(bundle):
    profiles, entries, former = bundle['profiles'], bundle['entries'], bundle.get('former_ids') or {}
    signs = bundle.get('signs') or {'lights': [], 'entries': {}}
    names = {p['id']: model_names(p) for p in profiles}
    sisters = {frozenset((p['id'], other)) for p in profiles for other in p.get('sisters', [])}
    for p in profiles:
        for other in p.get('sisters', []):
            assert other in names, f"{p['id']}: sisters names {other}, which is no profile"
    makers, cars = {}, {}
    for profile in profiles:
        key, label = profile['id'], profile['label']
        maker = {lang: label[lang].split()[0] for lang in ('en', 'ja')}
        group = makers.setdefault(maker['en'], {**maker, 'cars': []})
        assert group['ja'] == maker['ja'], f"{maker['en']} has two Japanese names: {group['ja']} and {maker['ja']} ({key})"
        group['cars'].append(key)
        others = [p for p in profiles if p['id'] != key]
        family = [p['id'] for p in others if same_model(names[key], names[p['id']])]
        same_car = [p['id'] for p in others if p['id'] not in family and {key, p['id']} in sisters]
        versions = {variant['code']: variant.get('version') for variant in profile['variants']}
        items = references(profile, entries, versions)
        blocks, listed = sign_blocks(items, signs, versions), numbers(items)
        cars[key] = {
            'label': label, 'maker': maker, 'codes': by_years(profile['variants'], versions, split=True),
            'built': ends(year for variant in profile['variants'] for year in variant['years']),
            'filed': any(notices(item) for item in items), 'unnumbered': not all(notices(item) for item in items), **listed,
            # The buyer asks for the records of so many pieces of work.
            'work': sum(entries[item['entry']]['evidence_type'] != 'manufacturer_specification' for item in items),
            'items': items, 'signs': blocks,
            # Numbers without a sign that a driver could notice, and the names for the line at the top of the page.
            'signless': [number for number in listed['numbers'] if not any(number in item['numbers'] for block in blocks for item in block)],
            **({'line': {lang: line(sign_names(blocks, signs['entries'], lang), lang) for lang in LINE}} if blocks else {}),
            # What has to be done until the repair, even without a sign: it stands above everything else.
            **({'urgent': urgent} if (urgent := [{'numbers': [notice['id'] for notice in notices(item)], **entries[item['entry']]['until_done']}
                                                for item in items if 'until_done' in entries[item['entry']]]) else {}),
            'related': family + same_car,
            'checked': ends(entries[item['entry']]['last_verified'] for item in items),
        }
    # The notices, codes and years of a sign can each be right and leave no car together. Then a danger would be gone from every page without a word.
    placed = {(item['entry'], item['sign']) for car in cars.values() for block in car['signs'] for item in block}
    for key, own in signs['entries'].items():
        for place, sign in enumerate(own):
            assert (key, place) in placed or sign.get('notices') == [], f'{key}: signs {place + 1} is on the page of no car: its notices, codes and years together leave none'
    used = {}
    for key, entry in entries.items():
        used[key] = {'kind': entry['evidence_type'], 'on': [p['id'] for p in profiles if key in p['entry_ids']],
                     'signs': [{field: sign[field] for field in ('from', 'en', 'ja')} for sign in signs['entries'].get(key, [])]}
        for lang in ('en', 'ja'):
            text, (about, event) = entry['localized'][lang], split_title(entry['localized'][lang]['title'], f'{key}/{lang}')
            check = for_card(entry, lang, about)
            used[key][lang] = {'cars': about, 'event': event, 'risk': risk(event), **({'check': check} if check else {}), 'url': '/' + text['path']}
    for group in makers.values():
        group['cars'].sort(key=lambda key: cars[key]['label']['en'])
    for old, new in former.items():
        assert old not in cars and (new is None or new in cars), (
            f'former_ids in data/vehicle-profiles.yaml has {old}: {new}. It leads from an id that is gone to one that exists, or to null for the list of cars')
    return {'official': OFFICIAL, 'makers': [makers[name] for name in sorted(makers, key=maker_order)], 'cars': cars, 'entries': used, 'former': former}


def car_texts():
    return yaml.safe_load((ROOT / '_data/car_texts.yml').read_text(encoding='utf-8'))


def checklist_signs(bundle):
    """The signs for the checklist of an owner (the goal “Explain a symptom”, signsOf() in assets/js/brief-core.js): the same blocks and the
    same words as on the page of the car."""
    data, texts = car_data(bundle), car_texts()
    return {'cars': {key: car['signs'] for key, car in data['cars'].items()}, 'entries': {key: entry['signs'] for key, entry in data['entries'].items() if entry['signs']},
            'texts': {lang: {name: texts[lang]['signs'][name] for name in SIGN_TEXTS} for lang in ('en', 'ja')}}


def title(data, key, lang):
    label = data['cars'][key]['label'][lang]
    if lang == 'en':
        return f'{label}: recalls and used-car checks'
    return f"{label}{' ' if label[-1].isascii() else ''}のリコールと中古車の確認点"


def description(data, key, lang):
    """The search snippet: the kinds of notices with the newest four numbers of each, and the names of the signs, because people
    search for "充電警告灯 リコール" and the name of their car."""
    car, ja = data['cars'][key], lang == 'ja'
    kinds = {}
    for item in car['items']:
        kinds.setdefault(data['entries'][item['entry']]['kind'], []).extend(n['id'].removeprefix('改-') for n in notices(item))
    parts = []
    for kind, numbers in kinds.items():
        name, more = KINDS[kind][ja], len(numbers) > 4
        if ja:
            parts.append(name + '・'.join(numbers[:4]) + ('など' if more else ''))
        else:
            listed = ', '.join(numbers[:4]) + ' and others' if more else ' and '.join(filter(None, [', '.join(numbers[:-1]), *numbers[-1:]]))
            parts.append(name + ('s' if len(numbers) > 1 else '') + (' ' + listed if listed else ''))
    label, built = car['label'][lang], [str(year) for year in car['built']]
    start = f"{label}（{'〜'.join(built)}年製）の{'、'.join(parts)}。" if ja else f"{label} for the Japanese market, built {'–'.join(built)}: {', '.join(parts)}. "
    names = [name for name in sign_names(car['signs'], {key: entry['signs'] for key, entry in data['entries'].items()}, lang) if name.get('light') != build_signs.UNNAMED]
    if not names:
        return start + ('起こること、対象の型式と製造年、購入前に確かめること、国土交通省の届出一覧へのリンクをまとめています。' if ja
                        else 'What can happen, which codes and years, what to check before buying, and the official list.')
    lights = max(sum('light' in name for name in names), 1)
    texts = [start + (f'症状：{some_names(names, lang, count)}。' if ja else f'Signs: {some_names(names, lang, count)}. ') + contents
             for least in range(lights, 0, -1) for contents in CONTENTS[lang] for count in range(len(names), least - 1, -1)]
    return next((text for text in texts if len(text) <= SNIPPET[lang]), texts[-1])


def pages(data):
    """{file: front matter}. JSON strings are valid YAML, and they keep the car "86" a text."""
    files = {}
    for lang, suffix in (('en', ''), ('ja', '.ja')):
        for key in data['cars']:
            files[f'cars/{key}{suffix}.md'] = {'layout': 'car', 'car': key, 'title': title(data, key, lang), 'description': description(data, key, lang)}
        for old, new in data['former'].items():
            to, name = (f'/cars/{new}{suffix}.html', title(data, new, lang)) if new else LIST[lang]
            files[f'cars/{old}{suffix}.md'] = {'layout': 'moved', 'to': to, 'title': name, 'noindex': True,
                                               'description': 'このページは移動しました。' if lang == 'ja' else 'This page has moved.'}
    return {name: '\n'.join(['---', '# Made by scripts/build_brief_data.py. Do not edit.',
                             *(f'{key}: {json.dumps(value, ensure_ascii=False)}' for key, value in values.items()), '---', ''])
            for name, values in files.items()}


def car_list(data, texts, lang):
    """The list of the landing page (_includes/cars.html) as Markdown, because GitHub shows a template tag as it is. There the file of a
    car shows only its front matter, so the links lead to the site. The boxes give the list its columns on the site; on GitHub they change nothing."""
    suffix = '.ja' if lang == 'ja' else ''
    rows = [f'<p class="car-note">{texts["list_years"]}</p>', '', '<div class="res-grid car-list" markdown="1">']
    for maker in data['makers']:
        rows += ['<div class="res-block" markdown="1">', '', f'### {maker[lang]}', '']
        for key in maker['cars']:
            car = data['cars'][key]
            name, built = car['label'][lang].removeprefix(maker[lang]).strip(), texts['dash'].join(map(str, car['built']))
            rows.append(f'- [{name}]({SITE}/cars/{key}{suffix}.html) <span>{built}</span>')
        rows += ['', '</div>']
    return '\n'.join([*rows, '</div>', ''])


def between(text, marks, new, name):
    """The text with something new between its two marks. The words around them are written by hand."""
    start, end = marks
    before, found, rest = text.partition(start)
    _, closed, after = rest.partition(end)
    assert found and closed, f'{name}: the marks around the generated part are missing: {start} and {end}'
    return f'{before}{start}\n\n{new}\n{end}{after}'


def lines(data):
    """JSON with one line for each maker, car and entry, so that a change shows what it is about."""
    def text(value):
        return json.dumps(value, ensure_ascii=False)
    blocks = []
    for name, value in data.items():
        if isinstance(value, dict):
            blocks.append(f'{text(name)}: {{\n' + ',\n'.join(f'  {text(key)}: {text(row)}' for key, row in value.items()) + '\n }')
        elif isinstance(value, list):
            blocks.append(f'{text(name)}: [\n' + ',\n'.join(f'  {text(row)}' for row in value) + '\n ]')
        else:
            blocks.append(f'{text(name)}: {text(value)}')
    return '{\n ' + ',\n '.join(blocks) + '\n}\n'


def published(root):
    """The ids that the last build gave a page. Read line by line, so that marks of a merge conflict do no harm."""
    path = root / DATA
    text = path.read_text(encoding='utf-8') if path.is_file() else ''
    return set(re.findall(r'^  "([^"]+)": (?:\{"label"|"|null)', text, re.M))


def files(bundle, root=ROOT):
    """{path: text} of the pages, their lists and their data, and {path: None} for a page that has to go."""
    data = car_data(bundle)
    for key in sorted(published(root) - {*data['cars'], *data['former']}):
        raise AssertionError(f'cars/{key}.html is a public address, but {key} is gone from data/vehicle-profiles.yaml. '
                             f'Write there under former_ids to which id its page leads now, or null for the list of cars')
    texts = car_texts()
    lists = {name: between((root / name).read_text(encoding='utf-8'), LIST_MARKS, car_list(data, texts[lang], lang), name) for lang, name in LIST_FILES.items()}
    left = [path for path in sorted((root / 'cars').glob('*.md')) if not path.name.startswith('README')]
    return {**{path.relative_to(root).as_posix(): None for path in left}, DATA: lines(data), **pages(data), **lists}
