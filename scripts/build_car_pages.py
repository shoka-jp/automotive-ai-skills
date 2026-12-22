"""The pages of the cars: cars/<profile>.md and .ja.md, and _data/cars.json, which _layouts/car.html reads.

scripts/build_brief_data.py writes them together with the data of the brief, from the same sources, so a new
entry or profile needs no other step and no text by hand. The page files have only front matter. The words
around the data are in _data/car_texts.yml, and the lists of cars in _includes/cars.html.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = '_data/cars.json'
LIST = {'en': ('/cars/', 'Recalls by car'), 'ja': ('/cars/README.ja.html', '車種別のリコール')}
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


def by_years(rows, versions=None, split=False):
    """Codes with the same build years stand together: [{'codes': ['JF3', 'JF4'], 'years': [[2017, 2023]]}]. A word such as
    hybrid stands with them if it is true for all of them. With split, each version has a row of its own."""
    versions, years, groups, found = versions or {}, {}, {}, []
    for row in rows:
        years.setdefault(row['code'], []).append(tuple(row['years']))
    for code, own in years.items():
        groups.setdefault((tuple(own), versions.get(code) if split else None), []).append(code)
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


def split_title(entry, lang):
    title = entry['localized'][lang]['title']
    cars, dash, event = title.partition(' — ')
    assert dash and event, f"{entry['id']}/{lang}: a title names the cars, then ' — ', then what can happen: {title}"
    return cars, event[0].upper() + event[1:]


def car_data(bundle):
    profiles, entries, former = bundle['profiles'], bundle['entries'], bundle.get('former_ids') or {}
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
        cars[key] = {
            'label': label, 'maker': maker, 'codes': by_years(profile['variants'], versions, split=True),
            'built': ends(year for variant in profile['variants'] for year in variant['years']),
            'filed': any(notices(item) for item in items), 'unnumbered': not all(notices(item) for item in items),
            # The buyer asks for the records of so many pieces of work.
            'work': sum(entries[item['entry']]['evidence_type'] != 'manufacturer_specification' for item in items),
            'items': items, 'related': family + same_car,
            'checked': ends(entries[item['entry']]['last_verified'] for item in items),
        }
    used = {}
    for key, entry in entries.items():
        used[key] = {'kind': entry['evidence_type'], 'on': [p['id'] for p in profiles if key in p['entry_ids']]}
        for lang in ('en', 'ja'):
            text, (about, event) = entry['localized'][lang], split_title(entry, lang)
            used[key][lang] = {'cars': about, 'event': event, 'check': text['checks'][0], 'url': '/' + text['path']}
    for group in makers.values():
        group['cars'].sort(key=lambda key: cars[key]['label']['en'])
    for old, new in former.items():
        assert old not in cars and (new is None or new in cars), (
            f'former_ids in data/vehicle-profiles.yaml has {old}: {new}. It leads from an id that is gone to one that exists, or to null for the list of cars')
    return {'official': OFFICIAL, 'makers': [makers[name] for name in sorted(makers, key=maker_order)], 'cars': cars, 'entries': used, 'former': former}


def title(data, key, lang):
    label = data['cars'][key]['label'][lang]
    if lang == 'en':
        return f'{label}: recalls and checks before buying'
    return f"{label}{' ' if label[-1].isascii() else ''}のリコールと購入前の確認点"


def description(data, key, lang):
    """The search snippet: the kinds of notices with the newest four numbers of each."""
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
    if ja:
        return f"{label}（{'〜'.join(built)}年製）の{'、'.join(parts)}。起こること、対象の型式と製造年、購入前に確かめること、国土交通省の届出一覧へのリンクをまとめています。"
    return (f"{label} for the Japanese market, built {'–'.join(built)}: {', '.join(parts)}. "
            'What can happen, which codes and years, what to check before buying, and the official list.')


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
    data = car_data(bundle)
    for key in sorted(published(root) - {*data['cars'], *data['former']}):
        raise AssertionError(f'cars/{key}.html is a public address, but {key} is gone from data/vehicle-profiles.yaml. '
                             f'Write there under former_ids to which id its page leads now, or null for the list of cars')
    return {DATA: lines(data), **pages(data)}


def present(root):
    """The page files that exist. cars/README.md and README.ja.md are written by hand."""
    return {path.relative_to(root).as_posix() for path in (root / 'cars').glob('*.md') if not path.name.startswith('README')}


def outdated(bundle, root=ROOT):
    """The generated files that are missing, different or left over."""
    wanted = files(bundle, root)
    wrong = [name for name, text in wanted.items() if not (root / name).is_file() or (root / name).read_text(encoding='utf-8') != text]
    return wrong + sorted(present(root) - set(wanted))


def write(bundle, root=ROOT):
    """Write what is outdated. Returns whether a page was added or removed."""
    wanted, before = files(bundle, root), present(root)
    for name in outdated(bundle, root):
        if name in wanted:
            (root / name).parent.mkdir(exist_ok=True)
            (root / name).write_text(wanted[name], encoding='utf-8')
        else:
            (root / name).unlink()
    return before != present(root)
