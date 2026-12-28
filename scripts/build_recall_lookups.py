#!/usr/bin/env python3
"""Check _data/recall_lookups.yml and write its table into docs/recall-lookups.md, .ja.md and .es.md.

scripts/build_brief_data.py does this too, and validate_repo.py checks the result in CI. Only this file and its pages:

    python3 scripts/build_recall_lookups.py           # after a change of the data file
    python3 scripts/build_recall_lookups.py --check

The table stands in the pages themselves because GitHub shows them without running Liquid.
"""
import argparse
import datetime
import re
import sys
import urllib.parse
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / '_data/recall_lookups.yml'
PAGES = {'en': ROOT / 'docs/recall-lookups.md', 'ja': ROOT / 'docs/recall-lookups.ja.md', 'es': ROOT / 'docs/recall-lookups.es.md'}
START, END = '<!-- table of _data/recall_lookups.yml: start -->', '<!-- table: end -->'

REQUIRED = {'ja', 'url', 'recalls', 'campaigns', 'done', 'delay', 'phone', 'sources', 'checked'}
OPTIONAL = {'also', 'not', 'url_en', 'done_en', 'done_since', 'suspended', 'unsaid'}
DELAYS = {None, 'over_two_weeks', 'about_two_weeks', 'month_end'}
MONTH = re.compile(r'\d{4}-(0[1-9]|1[0-2])')
PHONE = re.compile(r'0120-\d{6}|0120-\d{3}-\d{3}|0800-\d{3}-\d{4}')  # numbers that are free of charge in Japan
# Words that the brief and the include replace. Liquid cannot replace a {word} in braces.
PLACEHOLDERS = {'link': {'MAKER'}, 'link_en': {'MAKER'}, 'kinds': {'YEAR'}, 'done': {'DONE'}, 'suspended': {'DATE', 'CHECKED'}}

WORDS = {
    'en': {
        'head': ['Lookup and phone', 'Recalls / campaigns since', 'Once repaired'], 'both': '{0} / {1}',
        'link_en': '{maker} (in English)', 'since': '{0}', 'gone': 'nothing', 'unsaid': 'not stated',
        'over_two_weeks': '{0} (2+ weeks)', 'about_two_weeks': '{0} (about 2 weeks)', 'month_end': '{0} (as of the end of last month)',
        'suspended': 'out of service since {0}', 'read': "Read on the makers' pages: {0}.", 'to': ' to ',
    },
    'ja': {
        'head': ['検索ページと電話', 'リコールなど／サービスキャンペーン', '修理が終わると'], 'both': '{0}／{1}',
        'link_en': '{maker}（英語）', 'since': '{0}年〜', 'gone': '出ない', 'unsaid': '記載なし',
        'over_two_weeks': '{0}・2週間〜', 'about_two_weeks': '{0}・約2週間', 'month_end': '{0}・先月末まで',
        'suspended': '{0}から停止中', 'read': 'メーカーのページを確認した日：{0}', 'to': '〜',
    },
    'es': {
        'head': ['Consulta y teléfono', 'Llamadas a revisión / campañas desde', 'Tras la reparación'], 'both': '{0} / {1}',
        'link_en': '{maker} (en inglés)', 'since': '{0}', 'gone': 'nada', 'unsaid': 'no se indica',
        'over_two_weeks': '{0} (2 semanas o más)', 'about_two_weeks': '{0} (unas 2 semanas)', 'month_end': '{0} (hasta fin del mes pasado)',
        'suspended': 'fuera de servicio desde {0}', 'read': 'Leído en las páginas de los fabricantes: {0}.', 'to': ' a ',
    },
}


def load() -> dict:
    return yaml.safe_load(DATA.read_text(encoding='utf-8'))


def maker_of(label: str, makers) -> str | None:
    """The maker with which an English label starts: "Honda N-BOX JF3/JF4" -> Honda."""
    return max((name for name in makers if label.startswith(name + ' ')), key=len, default=None)


def iso_date(text) -> datetime.date | None:
    try:
        return datetime.date.fromisoformat(text) if isinstance(text, str) and len(text) == 10 else None
    except ValueError:
        return None


def problems(data: dict, profiles: list[dict]) -> list[str]:
    found = []
    makers = data['makers']

    def address(where: str, url) -> None:
        parts = urllib.parse.urlsplit(url or '')
        if parts.scheme != 'https' or not parts.netloc:
            found.append(f'{where}: {url} is not an https address')
        # A chassis number in an address would end up in histories and logs. None of these addresses needs a digit there.
        if re.search(r'\d', parts.query):
            found.append(f'{where}: {url} has a number after the question mark; never put a chassis number into an address')

    spellings = {}
    for name, maker in makers.items():
        if missing := REQUIRED - set(maker):
            found.append(f"{name}: missing {', '.join(sorted(missing))}")
            continue
        if unknown := set(maker) - REQUIRED - OPTIONAL:
            found.append(f"{name}: unknown field {', '.join(sorted(unknown))}")
        # A single text instead of a list would become one spelling for each letter.
        for field in ('also', 'not'):
            if not (isinstance(maker.get(field, []), list) and all(isinstance(words, str) and words.strip() for words in maker.get(field, []))):
                found.append(f'{name}: {field} must be a list of words')
        for url in [maker['url'], *([maker['url_en']] if 'url_en' in maker else []), *maker['sources']]:
            address(name, url)
        for field in ('recalls', 'campaigns'):
            if maker[field] is not None and not (isinstance(maker[field], str) and MONTH.fullmatch(maker[field])):
                found.append(f'{name}: {field} must be a month (YYYY-MM) or null')
        if bool(maker['done']) != bool(maker.get('done_since')):
            found.append(f'{name}: done and done_since belong together')
        if maker.get('done_en') and not (maker.get('url_en') and maker['done']):
            found.append(f'{name}: done_en is the word of the lookup in url_en for done, so it needs both')
        if maker['done'] and not maker['campaigns']:
            found.append(f'{name}: the brief tells since when service campaigns are included, so campaigns is needed beside done')
        if 'unsaid' in maker and (maker['unsaid'] is not True or maker['done']):
            found.append(f'{name}: unsaid is true or left out, and it needs done: null')
        if maker['delay'] not in DELAYS:
            found.append(f"{name}: delay '{maker['delay']}' is unknown")
        if maker['phone'] is not None and not PHONE.fullmatch(str(maker['phone'])):
            found.append(f"{name}: '{maker['phone']}' is not a free phone number (0120-..., 0800-...)")
        checked = iso_date(maker['checked'])
        if not checked or checked > datetime.date.today() + datetime.timedelta(days=1):  # Japan is ahead of UTC
            found.append(f"{name}: checked must be the day on which the pages were read (\"YYYY-MM-DD\")")
        for field in ('done_since', 'suspended'):
            day = iso_date(maker.get(field))
            if maker.get(field) and (not day or not checked or day > checked):
                found.append(f'{name}: {field} must be a day ("YYYY-MM-DD") that is not after checked')
        if maker.get('suspended') and not maker['phone']:
            found.append(f'{name}: a lookup that is out of service needs a phone number')
        for spelling in {name, maker['ja'], *maker.get('also', [])}:
            if spelling.lower() in spellings:
                found.append(f'{name}: the spelling {spelling} already stands for {spellings[spelling.lower()]}')
            spellings[spelling.lower()] = name

    address('association', data['association']['url'])
    if not iso_date(data['association']['checked']):
        found.append('association: checked must be a day ("YYYY-MM-DD")')
    texts = data['texts']
    # Only the English texts need words for a lookup in English.
    if differ := (set(texts['en']) - {'link_en'}) ^ set(texts['ja']):
        found.append(f"texts: en and ja differ in {', '.join(sorted(differ))}")
    for lang, own in texts.items():
        for key, text in own.items():
            if set(re.findall(r'MAKER|YEAR|DONE|DATE|CHECKED', text)) != PLACEHOLDERS.get(key, set()):
                found.append(f'texts.{lang}.{key}: needs {" and ".join(sorted(PLACEHOLDERS.get(key, set()))) or "no placeholder"} in "{text}"')
    for profile in profiles:
        maker = maker_of(profile['label']['en'], makers)
        if not maker:
            found.append(f"no lookup for the maker of the profile {profile['id']} ({profile['label']['en']})")
        elif not profile['label']['ja'].startswith(makers[maker]['ja'] + ' '):
            found.append(f"{maker}: the profile {profile['id']} has another Japanese name of the maker ({profile['label']['ja']})")
    return found


def table(data: dict, lang: str) -> str:
    words = WORDS[lang]

    def since(value) -> str:
        return words['since'].format(value[:4]) if value else '–'

    def day(value: str) -> str:
        year, month_, day_ = value.split('-')
        return f'{year}年{int(month_)}月{int(day_)}日' if lang == 'ja' else value

    rows = [words['head'], ['---'] * len(words['head'])]
    for name, maker in data['makers'].items():
        label, url, done = maker['ja'] if lang == 'ja' else name, maker['url'], maker['done']
        if lang != 'ja' and maker.get('url_en'):
            label, url, done = words['link_en'].format(maker=label), maker['url_en'], maker.get('done_en') or done
        repaired = done or words['unsaid' if maker.get('unsaid') else 'gone']
        if maker['delay']:
            repaired = words[maker['delay']].format(repaired)
        if maker.get('suspended'):
            repaired = words['suspended'].format(day(maker['suspended']))
        # The number stands below the name and the two years in one column, so that a phone shows the whole table.
        phone = f"<br>[{maker['phone']}](tel:{maker['phone'].replace('-', '')})" if maker['phone'] else ''
        years = words['both'].format(since(maker['recalls']), since(maker['campaigns'])) if maker['recalls'] or maker['campaigns'] else '–'
        rows.append([f'[{label}]({url}){phone}', years, repaired])
    days = sorted({maker['checked'] for maker in data['makers'].values()})
    read = day(days[0]) + (words['to'] + day(days[-1]) if len(days) > 1 else '')
    return '\n'.join('| ' + ' | '.join(row) + ' |' for row in rows) + '\n\n' + words['read'].format(read)


def page(text: str, data: dict, lang: str) -> str:
    before, found, rest = text.partition(START)
    _, closed, after = rest.partition(END)
    if not found or not closed:
        raise ValueError(f'docs/{PAGES[lang].name}: the lines "{START}" and "{END}" must stay around the table')
    return f'{before}{START}\n\n{table(data, lang)}\n\n{END}{after}'


def files(root: Path = ROOT) -> dict[str, str]:
    """{path: text} of the three pages with the table that belongs to the data."""
    data, names = load(), {lang: path.relative_to(ROOT).as_posix() for lang, path in PAGES.items()}
    return {name: page((root / name).read_text(encoding='utf-8'), data, lang) for lang, name in names.items()}


def check(write: bool = False) -> list[str]:
    """What is wrong with the data file, or else which pages have an old table. With write, they get the new one."""
    data = load()
    profiles = yaml.safe_load((ROOT / 'data/vehicle-profiles.yaml').read_text(encoding='utf-8'))['profiles']
    if found := [f'{DATA.relative_to(ROOT)}: {problem}' for problem in problems(data, profiles)]:
        return found
    for lang, path in PAGES.items():
        text = path.read_text(encoding='utf-8')
        new = page(text, data, lang)
        if new != text and write:
            path.write_text(new, encoding='utf-8')
        elif new != text:
            found.append(f'docs/{path.name}: the table is out of date; run python3 scripts/build_recall_lookups.py')
    return found


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--check', action='store_true', help='fail if a page is out of date instead of writing it')
    if errors := check(write=not parser.parse_args().check):
        sys.exit('\n'.join(errors))
    print(f"OK: {len(load()['makers'])} recall lookups, the tables are up to date.")
