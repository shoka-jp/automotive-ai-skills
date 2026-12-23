"""The tables of each maker in data/known-issues/README.md and README.ja.md, and the numbers on the quality pages.

scripts/build_brief_data.py writes them together with everything else that comes from the data. Only the text between
the two marks and the three numbers change; the words around them, and the table of the community entries, are written
by hand.
"""
import functools
import re
from pathlib import Path

import yaml

import build_recall_lookups
from build_car_pages import KINDS, maker_order, split_title

ROOT = Path(__file__).resolve().parents[1]
ISSUES = 'data/known-issues/'
START = '<!-- Made by scripts/build_brief_data.py. Do not edit: change the entry or index.yaml, then run it again. -->'
END = '<!-- End of the tables made by scripts/build_brief_data.py -->'
LISTS = {'en': 'README.md', 'ja': 'README.ja.md'}
# Only two columns: on a phone, long lists of codes would squeeze a third one to the width of a letter.
COLUMNS = {'en': '| Car | Notice (year filed) and what can happen |', 'ja': '| 車種 | 届出（届出年）と起こること |'}
# The quality page is the only one that quotes the size of the library, in three languages. Other pages say it in words.
COUNTS = {
    'docs/quality.md': r'library has (?P<library>\d+) entries.*?(?P<reviewed>\d+) source-reviewed entries through (?P<profiles>\d+) ',
    'docs/quality.ja.md': r'資料全体は(?P<library>\d+)件.*?(?P<reviewed>\d+)件を、日本向け(?P<profiles>\d+)車種',
    'docs/quality.es.md': r'completa tiene (?P<library>\d+) entradas.*?(?P<reviewed>\d+) entradas con fuentes.*?(?P<profiles>\d+) perfiles',
}


def build_years(entry):
    """The years with which `years` starts: "2017 (JH1) and 2019-2020 (JH3), listed rows only" gives 2017, 2019 and 2020."""
    found = re.match(r'\d{4}(-\d{4})?( and \d{4}(-\d{4})?)*(?![\w-])', re.sub(r' \([^)]*\)', '', str(entry['years'])))
    assert found, f"{entry['id']}: `years` starts with the build years, for example 2017-2020 or 2017 and 2019-2020: {entry['years']}"
    return {year for pair in found.group().split(' and ') for year in range(int(pair[:4]), int(pair[-4:]) + 1)}


def covered(profiles):
    """{entry: (years, codes)} as the pages of its cars show them. The years can be more than the index names, for example
    when an older car can have got an affected spare part."""
    found = {}
    for profile in profiles:
        for key in profile['entry_ids']:
            years, codes = found.setdefault(key, (set(), []))
            for row in profile.get('entry_windows', {}).get(key) or profile['variants']:
                years.update(range(row['years'][0], row['years'][1] + 1))
                codes += [row['code']] if row['code'] not in codes else []
    return found


def built(entry, cars, lang):
    """The build years behind the cars, unless the title already has a year: "Fit GK3, built 2017–2019"."""
    if re.search(r'(?<!\d)(19|20)\d\d(?!\d)', cars):
        return cars
    years, ja, ranges = sorted(build_years(entry) | entry.get('covered', set())), lang == 'ja', []
    for year in years:
        if ranges and ranges[-1][1] == year - 1:
            ranges[-1][1] = year
        else:
            ranges.append([year, year])
    shown = [f"{first}{'〜' if ja else '–'}{last}" if last > first else str(first) for first, last in ranges]
    if ja:
        return f"{cars}、{'、'.join(shown)}年製"
    return f"{cars}, built {' and '.join(filter(None, [', '.join(shown[:-1]), shown[-1]]))}"


def with_codes(entry, cars):
    """The model codes in a second line, because they stand on the registration certificate and people search the page for
    them. A title that names every code needs no second line."""
    codes = entry.get('codes', [])
    named = set(re.findall(r'\w+', cars))
    return cars if named.issuperset(codes) else f"{cars}<br>{', '.join(codes)}"


def newest_first(entry):
    """[('4994', '2021-07-29'), ...]. An improvement measure stands here without its 改-, because the kind is named beside it."""
    filed = {str(number).removeprefix('改-'): str(date) for number, date in (entry.get('filed') or {}).items()}
    return sorted(filed.items(), key=lambda pair: pair[1], reverse=True)


def notice(entry, lang):
    """The kind and the numbers with the years of filing: Recalls 4594, 4595 (2019), 3769 (2016)."""
    kind, numbers, years = KINDS[entry['evidence_type']][lang == 'ja'], newest_first(entry), {}
    for number, date in numbers:
        years.setdefault(date[:4], []).append(number)
    if lang == 'ja':
        listed = '、'.join(f"{'・'.join(own)}（{year}年）" for year, own in years.items())
    else:
        kind = kind.capitalize() + ('s' if len(numbers) > 1 else '')
        listed = ', '.join(f"{', '.join(own)} ({year})" for year, own in years.items())
    return f'{kind} {listed}'.strip()


@functools.cache
def japanese_names():
    """{maker: its name in Japanese}. The recall lookups have them, and every reviewed car needs the lookup of its maker."""
    return {maker: row['ja'] for maker, row in build_recall_lookups.load()['makers'].items()}


def maker_name(maker, lang):
    return japanese_names().get(maker, maker) if lang == 'ja' else maker


def anchor(heading):
    """The address that GitHub and the site give to a heading."""
    return '#' + re.sub(r'[^\w -]', '', heading.lower()).replace(' ', '-')


def table_row(entry, maker, lang):
    """(own cars, line). The heading above the table names the maker, so only another maker stands in the row. The table is
    sorted by its own cars: in the one of Nissan, "Mitsubishi eK Wagon and Nissan Dayz" has its place at Dayz."""
    cars, event = split_title(entry['headings'][lang], ISSUES + entry['files'][lang])
    cars, files = cars.removeprefix(maker_name(maker, lang) + ' '), entry['files']
    # A list of codes can break after each slash. In one piece it leaves the other column no room on a phone.
    shown = with_codes(entry, re.sub(r'(?<=\w)/(?=\w)', '/<wbr>', built(entry, cars, lang)))
    colon, other = ('：', f"([EN](./{files['en']}))") if lang == 'ja' else (': ', f" ([日本語](./{files['ja']}))")
    own = cars.partition(maker_name(maker, lang) + ' ')[2] or cars
    return own, f'| {shown} | {notice(entry, lang)}{colon}[{event}](./{files[lang]}){other} |'


def tables(entries, lang):
    """A line with links and one table for each maker, sorted by car; with the same cars the newest notice comes first.
    An entry about cars of two makers stands under both. A community entry, without evidence_type, has its row in the
    table that is written by hand."""
    makers = {}
    for entry in sorted(entries, key=lambda entry: ([date for _, date in newest_first(entry)[:1]], entry['id']), reverse=True):
        for maker in entry['make'].split(' / ') if entry.get('evidence_type') else []:
            makers.setdefault(maker, []).append(table_row(entry, maker, lang))
    found = [(maker_name(maker, lang), sorted(makers[maker], key=lambda row: row[0].casefold())) for maker in sorted(makers, key=maker_order)]
    blocks = [' · '.join(f'[{name}]({anchor(name)})' for name, _ in found)]
    blocks += ['\n'.join([f'#### {name}', '', COLUMNS[lang], '|---|---|', *(line for _, line in rows)]) for name, rows in found]
    return '\n\n'.join(blocks) + '\n'


def by_hand(text):
    """The part of a list that is not generated."""
    return text.partition(START)[0] + text.partition(END)[2]


def with_tables(text, new, name):
    before, start, rest = text.partition(START)
    old, end, after = rest.partition(END)
    assert start and end, f'{name}: the marks around the tables are missing: {START} and {END}'
    return f'{before}{START}\n\n{new}\n{END}{after}'


def with_counts(text, counts, name):
    found = re.search(COUNTS[name], text)
    assert found, f'{name}: the sentence with the numbers of entries and profiles was not found (see COUNTS in scripts/build_entry_lists.py)'
    for kind in sorted(counts, key=found.start, reverse=True):
        text = text[:found.start(kind)] + str(counts[kind]) + text[found.end(kind):]
    return text


def files(bundle, root=ROOT):
    """{path: text} of the lists and the quality pages as they should be."""
    issues, wanted, shown = root / ISSUES, {}, covered(bundle['profiles'])
    entries = yaml.safe_load((issues / 'index.yaml').read_text(encoding='utf-8'))['entries']
    for entry in entries:
        entry['covered'], entry['codes'] = shown.get(entry['id'], (set(), []))
        entry['headings'] = {lang: (issues / name).read_text(encoding='utf-8').split('\n')[0].removeprefix('# ') for lang, name in entry['files'].items()}
    counts = {'library': bundle['library_entry_count'], 'reviewed': len(bundle['entries']), 'profiles': len(bundle['profiles'])}
    for lang, name in LISTS.items():
        wanted[ISSUES + name] = with_tables((issues / name).read_text(encoding='utf-8'), tables(entries, lang), ISSUES + name)
    for name in COUNTS:
        wanted[name] = with_counts((root / name).read_text(encoding='utf-8'), counts, name)
    for name, text in wanted.items():
        assert not re.search(r'^(<{7}|>{7}) ', text, re.M), f'{name}: has marks of a merge conflict. Keep either side of generated text; the script writes it again'
    return wanted
