#!/usr/bin/env python3
"""Watch MLIT recall notices and the reviewed sources, mechanically.

Commands
  scan     Find new MLIT notices, read each notice's table (PDF), and match the
           listed model codes against data/vehicle-profiles.yaml and the
           campaign numbers in data/known-issues/index.yaml.
  sources  Re-read every source URL of the reviewed entries and compare the
           facts on it (dates, counts, type codes, notice numbers) with
           data/known-issues/source-facts.json. Also open the makers' recall
           lookups of _data/recall_lookups.yml.
  publish  Turn a scan/sources result into GitHub issues (needs gh and GH_TOKEN).
  dump     Print what the PDF reader sees in one or more notice PDFs (debugging
           and test fixtures).

Nothing here edits entries or profiles. Matches are leads for a person to
review; see docs/recall-watch.md.
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import html
import io
import json
import re
import socket
import subprocess
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / 'data/known-issues/index.yaml'
PROFILES = ROOT / 'data/vehicle-profiles.yaml'
FACTS = ROOT / 'data/known-issues/source-facts.json'
LOOKUPS = ROOT / '_data/recall_lookups.yml'
MLIT = 'https://www.mlit.go.jp'
USER_AGENT = 'automotive-ai-skills recall-watch (+https://github.com/shoka-jp/automotive-ai-skills)'
LABEL = 'recall-watch'
DIGEST_TITLE = '[recall-watch] New MLIT notices (weekly digest)'
SOURCES_TITLE = '[recall-watch] Reviewed sources changed'
STALE_DAYS = 365
CLOSED_DAYS = 30  # a recall lookup that is out of service is looked at more often: the brief tells people to call instead

# ---------------------------------------------------------------- text helpers

ERA = {'令和': 2018, '平成': 1988, '昭和': 1925}
DATE_RE = re.compile(r'(?:(令和|平成|昭和)\s*(元|\d{1,2})|((?:19|20)\d{2}))\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日')
SLASH_DATE_RE = re.compile(r'\b((?:19|20)\d{2})[/.-](\d{1,2})[/.-](\d{1,2})\b')
RANGE_SEP = r'\s*[～〜~]\s*'
PERIOD_RE = re.compile(f'({DATE_RE.pattern}){RANGE_SEP}({DATE_RE.pattern})')
CHASSIS = r'[A-Z0-9]{1,17}(?:-[A-Z0-9]{1,12})?'
CHASSIS_RE = re.compile(f'({CHASSIS}){RANGE_SEP}({CHASSIS})')
TYPE_RE = re.compile(r'\b(?:[0-9A-Z]{2,4}-)+[0-9A-Z]{2,12}\b')
PREFIX_RE = re.compile(r'^[0-9A-Z]{2,4}-')
COUNT_RE = re.compile(r'(\d{1,3}(?:,\d{3})+|\d+)\s*台')


CIRCLED = {chr(0x2460 + i): f'({i + 1})' for i in range(20)}  # ①..⑳ -> (1)..(20), not bare digits


def nfkc(value) -> str:
    text = str(value or '')
    for circled, plain in CIRCLED.items():
        text = text.replace(circled, plain)
    return unicodedata.normalize('NFKC', text).replace('　', ' ')


def one_line(value) -> str:
    return re.sub(r'\s+', ' ', nfkc(value)).strip()


def iso(match: re.Match) -> str | None:
    era, era_year, western, month, day = match.groups()[:5]
    year = int(western) if western else ERA[era] + (1 if era_year == '元' else int(era_year))
    try:
        return dt.date(year, int(month), int(day)).isoformat()
    except ValueError:
        return None


def dates_in(text: str) -> list[str]:
    text = nfkc(text)
    found = [d for d in (iso(m) for m in DATE_RE.finditer(text)) if d]
    for y, m, d in SLASH_DATE_RE.findall(text):
        try:
            found.append(dt.date(int(y), int(m), int(d)).isoformat())
        except ValueError:
            pass
    return found


def periods_in(text: str) -> list[tuple[str, str]]:
    out = []
    for m in PERIOD_RE.finditer(nfkc(text)):
        first, second = dates_in(m.group(1)), dates_in(m.group(7))
        if first and second:
            out.append((first[0], second[0]))
    return out


def chassis_ranges(text: str) -> list[tuple[str, str]]:
    text = PERIOD_RE.sub(' ', nfkc(text))
    return [(a, b) for a, b in CHASSIS_RE.findall(text) if re.search(r'\d{3}', a) and re.search(r'\d{3}', b)]


def code_of(type_code: str) -> str:
    """DAA-HE12 -> HE12; 6AA-HC27 -> HC27; HE12 -> HE12."""
    value = one_line(type_code).upper().replace(' ', '')
    return PREFIX_RE.sub('', value) if value.count('-') == 1 else value


def to_int(value) -> int | None:
    digits = re.sub(r'[^\d]', '', nfkc(value))
    return int(digits) if digits else None


# ---------------------------------------------------------------- fetching

def fetch(url: str, *, attempts: int = 3, pause: float = 1.0) -> tuple[bytes, str]:
    last = None
    for attempt in range(attempts):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
            with urllib.request.urlopen(req, timeout=40) as resp:
                body = resp.read()
                ctype = resp.headers.get('Content-Type', '')
            time.sleep(pause)
            return body, ctype
        except (urllib.error.URLError, TimeoutError, ConnectionError) as exc:
            last = exc
            time.sleep(pause * (attempt + 2))
    raise RuntimeError(f'fetch failed: {url}: {last}') from last


def decode_html(body: bytes, ctype: str) -> str:
    charset = None
    m = re.search(r'charset=([\w-]+)', ctype, re.I) or re.search(rb'charset=["\']?([\w-]+)', body[:4000], re.I)
    if m:
        charset = m.group(1).decode() if isinstance(m.group(1), bytes) else m.group(1)
    for enc in (charset, 'utf-8', 'cp932'):
        if not enc:
            continue
        try:
            return body.decode('cp932' if enc.lower() in ('shift_jis', 'x-sjis', 'sjis') else enc)
        except (LookupError, UnicodeDecodeError):
            continue
    return body.decode('utf-8', 'replace')


def strip_tags(fragment: str) -> str:
    fragment = re.sub(r'(?is)<(script|style).*?</\1>', ' ', fragment)
    fragment = re.sub(r'(?i)<br\s*/?>|</(p|div|tr|li|h\d|td|th)>', '\n', fragment)
    return html.unescape(re.sub(r'<[^>]+>', ' ', fragment))


def page_text(body: bytes, ctype: str) -> str:
    if body[:5] == b'%PDF-' or 'pdf' in ctype.lower():
        return pdf_read(body)['text']
    return strip_tags(decode_html(body, ctype))


def pdf_read(body: bytes) -> dict:
    import pdfplumber  # imported lazily so offline tests do not need it

    text, tables = [], []
    with pdfplumber.open(io.BytesIO(body)) as pdf:
        for page in pdf.pages:
            text.append(page.extract_text() or '')
            for table in page.extract_tables():
                tables.append([[c if c is None else str(c) for c in row] for row in table])
    return {'text': '\n'.join(text), 'tables': tables, 'blank_pages': sum(not page.strip() for page in text)}


# ---------------------------------------------------------------- MLIT discovery

PRESS_LINK_RE = re.compile(r'href="(?:https?://www\.mlit\.go\.jp)?(/report/press/jidosha08_hh_(\d+)\.html)"')
PDF_LINK_RE = re.compile(r'(?is)<a[^>]+href="([^"]+?\.pdf)"[^>]*>(.*?)</a>')


def year_pages(since: dt.date, today: dt.date) -> list[str]:
    pages = []
    for year in range(since.year, today.year + 1):
        reiwa = year - 2018
        pages.append('/jidosha/recall.html' if year == today.year else f'/jidosha/recall_R{reiwa}.html')
    return pages


def press_ids(listing_html: str) -> list[tuple[int, str]]:
    seen = {}
    for path, num in PRESS_LINK_RE.findall(listing_html):
        seen[int(num)] = path
    return sorted(seen.items(), reverse=True)


def classify(title: str) -> str:
    title = nfkc(title)
    if '少数台数' in title:
        return 'small-volume'  # monthly list of small recalls; different layout, not parsed
    if '訂正' in title:
        return 'correction'
    if '改善対策' in title:
        return 'improvement'
    if 'リコール' in title:
        return 'recall'
    return 'other'


def parse_press(html_text: str, url: str) -> dict:
    title_m = re.search(r'(?is)<title>(.*?)</title>', html_text)
    title = one_line(strip_tags(title_m.group(1))) if title_m else ''
    title = re.sub(r'^報道発表資料[:：]\s*', '', title).replace(' - 国土交通省', '')
    body = html_text.split('<div id="contents"', 1)[-1]
    text = nfkc(strip_tags(body))
    dates = dates_in(text)
    pdfs = []
    for href, label in PDF_LINK_RE.findall(body):
        pdfs.append({'label': one_line(strip_tags(label)), 'url': urllib.parse.urljoin(url, href)})
    list_pdf = next((p['url'] for p in pdfs if '一覧表' in p['label']), pdfs[0]['url'] if pdfs else None)
    numbers = sorted(set(notice_numbers(text, kind_in(title))))
    return {'title': title, 'date': dates[0] if dates else None, 'kind': classify(title),
            'pdfs': pdfs, 'list_pdf': list_pdf, 'mentions': numbers}


# ---------------------------------------------------------------- notice table
#
# MLIT notice PDFs ("リコール届出一覧表" / "改善対策届出一覧表") have two ruled
# tables: a label/value block (number, filer, part, defects, accidents, ...)
# and the list of vehicles (maker, type, name, chassis range + production
# period, count, note). Labels are often spaced out ("不 具 合 件 数"), merged
# cells come back as None, and long lists continue on the next page without a
# header row.

def squash(value) -> str:
    """Remove all whitespace (labels are often letter-spaced)."""
    return re.sub(r'\s+', '', nfkc(value))


def joined(value) -> str:
    """Japanese cell text wraps mid-word; drop the line breaks. 「A」「B」 -> A/B."""
    text = re.sub(r'[」｣]\s*[「｢]', '/', squash(value))
    return text.strip('「」｢｣')


LABELS = [
    ('number', ('届出番号',)),
    ('start_date', ('開始日',)),
    ('maker', ('届出者の氏名又は名称', '届出者')),
    ('part', ('不具合の部位',)),
    ('defects', ('不具合件数',)),
    ('accidents', ('事故の有無',)),
    ('motive', ('発見の動機',)),
]


# One label can stand before several numbers: 届出番号５４２３、５６１３. A year or a count after them (、2024年, 、1200台) is none.
NUMBER_RE = re.compile(r'(?:(改善対策|リコール)\s*の?\s*)?届出番号\s*[:：]?\s*'
                       r'(\d{3,5}(?:\s*(?:[、,・]|及び|および|並びに|と)\s*\d{3,5}(?!\d|,\d{3}(?!\d)|\s*[年台件]))*)')


def notice_number(label: str, number: str) -> str:
    """改善対策届出番号 711 -> 改-711, as in the index: improvement measures and
    recalls have separate numberings, but the notices state only the digits."""
    return ('改-' if '改善対策' in squash(label) and squash(number).isdigit() else '') + number


def notice_numbers(text: str, kind: str = '') -> list[str]:
    """Every notice number of a text, in its order. The kind is for the numbers whose own label names none."""
    return [notice_number(label or kind, number) for label, numbers in NUMBER_RE.findall(nfkc(text)) for number in re.findall(r'\d+', numbers)]


def kind_in(title: str) -> str:
    """改善対策 if the title of a press page names improvement measures and no recall, otherwise nothing."""
    title = nfkc(title)
    return '改善対策' if '改善対策' in title and 'リコール' not in title else ''


def label_key(cell) -> str | None:
    text = squash(cell)
    if not text or len(text) > 40:
        return None
    for key, words in LABELS:
        if any(w in text for w in words):
            return key
    return None


def header_from_tables(tables: list) -> dict:
    out = {}
    for table in tables:
        for row in table:
            cells = [c for c in row if c is not None and squash(c)]
            i = 0
            while i < len(cells) - 1:
                key = label_key(cells[i])
                if key and key not in out and not label_key(cells[i + 1]):
                    out[key] = notice_number(cells[i], cells[i + 1]) if key == 'number' else cells[i + 1]
                    i += 2
                else:
                    i += 1
    clean = {}
    if 'number' in out:
        m = re.search(r'(外|改)?\s*-?\s*(\d{1,5})', squash(out['number']))
        if m:
            clean['number'] = (m.group(1) or '') + m.group(2) if not m.group(1) else f'{m.group(1)}-{m.group(2)}'
    if 'start_date' in out:
        d = dates_in(out['start_date'])
        clean['start_date'] = d[0] if d else one_line(out['start_date'])
    if 'maker' in out:
        clean['maker'] = nfkc(out['maker']).split()[0] if nfkc(out['maker']).split() else ''
    if 'part' in out:
        clean['part'] = joined(out['part'])
    if 'defects' in out:
        clean['defects_text'] = squash(out['defects'])
        nums = [int(n.replace(',', '')) for n in re.findall(r'(\d[\d,]*)件', squash(out['defects']))]
        clean['defects'] = sum(nums) if nums else None
    if 'accidents' in out:
        clean['accidents'] = squash(out['accidents'])
    if 'motive' in out:
        clean['motive'] = joined(out['motive']).rstrip('。')
    return clean


def header(text: str, tables: list | None = None) -> dict:
    out = header_from_tables(tables or [])
    flat = nfkc(text)
    if 'number' not in out:
        numbers = notice_numbers(flat)
        if numbers:
            out['number'] = numbers[0]
    m = re.search(r'届出日\s*[:：]?\s*((?:令和|平成)\s*(?:元|\d{1,2})\s*年\s*\d{1,2}\s*月\s*\d{1,2}\s*日)', flat)
    if m and dates_in(m.group(1)):
        out['filed'] = dates_in(m.group(1))[0]
    if 'defects' not in out:
        m = re.search(r'不具合件数\s*[:：]?\s*([0-9,]+)\s*件', flat)
        if m:
            out['defects'] = to_int(m.group(1))
    if 'accidents' not in out:
        m = re.search(r'事故の有無\s*[:：]?\s*(\S+?)(?:\s|発見|$)', flat, re.M)
        if m:
            out['accidents'] = m.group(1)
    totals = [to_int(t) for t in re.findall(r'(?:合計|計)\s*([0-9,]+)\s*台', flat)]
    if totals:
        out['total'] = totals[0]  # the headline list
        out['totals'] = totals  # one per vehicle list in the PDF
    return out


COLUMN_KEYS = [('maker', ('車名',)), ('type', ('型式',)), ('name', ('通称名',)),
               ('range', ('車台番号', 'シリアル番号')), ('period', ('製作期間',)), ('count', ('台数',)), ('note', ('備考',))]


def column_map(row: list) -> dict:
    cols = {}
    for i, cell in enumerate(row):
        cell = squash(cell)
        for key, words in COLUMN_KEYS:
            if key not in cols and any(w in cell for w in words):
                cols[key] = i
                break
    return cols


SINGLE_RE = re.compile(f'^\\s*({CHASSIS})\\s*$', re.M)


def cell_periods(text: str) -> list[tuple[str, str]]:
    """Ranges like 平成29年7月8日～平成29年7月17日, or a single build date."""
    found = periods_in(text)
    if found:
        return found
    single = dates_in(text)
    return [(single[0], single[0])] if len(single) == 1 else []


def cell_ranges(text: str) -> list[tuple[str, str]]:
    found = chassis_ranges(text)
    if found:
        return found
    singles = [m for m in SINGLE_RE.findall(PERIOD_RE.sub(' ', nfkc(text))) if re.search(r'\d{3}', m)]
    return [(singles[0], singles[0])] if singles else []


def rows_from_tables(tables: list) -> list[dict]:
    """Vehicle rows from the ruled tables.

    Layouts seen in MLIT notices:
    - chassis range and production period in one cell (most notices);
    - the range (with the count) on one physical row and the period on the
      next, with names and notes wrapping across both rows;
    - more than one vehicle list in one PDF (for example vehicles repaired
      under an earlier notice), each closed by its own "(計 N 台)" row.
      Rows carry the index of their list;
    - a list without any production period, for vehicles that got the part in
      a later repair (notice 5930). Its rows have no start and end.
    """
    rows, cols, carry, pending, list_no, closed, dated = [], None, {}, None, 0, False, True
    for table in tables:
        width = max((len(r) for r in table), default=0)
        found_header = False
        for raw in table:
            found = column_map(raw)
            is_total = any('計' in squash(c) for c in raw)  # "(計4型式)" also mentions 型式 and 製作期間
            if 'type' in found and ('range' in found or 'period' in found) and not is_total:
                # Long lists repeat the header on every page; merged cells can
                # continue across the page break, so keep what was carried.
                cols, found_header, closed = found, True, False
                dated = any('期間' in squash(c) for c in raw)
                continue
            if cols is None:
                continue
            if not found_header and width <= max(cols.values()):
                break  # a different table, not a continuation of the vehicle list
            cell = lambda key: raw[cols[key]] if key in cols and cols[key] < len(raw) else None
            range_text = nfkc(cell('range') or '')
            period_text = nfkc(cell('period') or range_text)
            if re.search(r'[(（]\s*計|合計|全体の範囲|[(（]\d+型式|[(（]\d+車種', squash(range_text) + squash(cell('type')) + squash(cell('count'))):
                if re.search(r'計\s*[\d,]+\s*台', squash(cell('count')) + squash(range_text)):
                    list_no += 1  # this list is closed; a later one may follow
                pending, closed = None, True
                continue
            periods = cell_periods(period_text)
            ranges = cell_ranges(range_text)
            if closed and not (ranges and dated):
                continue  # the overall period of a closed list, printed on its own row, or a table of parts
            closed = False
            if not periods and not dated:
                periods = [(None, None)] * len(ranges)
            continuation = bool(periods) and not ranges and pending is not None
            for key in ('maker', 'type', 'name', 'note'):
                value = cell(key)
                # Merged cells come back as None or ''. A blank maker, type or
                # name continues the one above; a blank note means no note.
                if value is None or (key != 'note' and not squash(value)):
                    continue
                if continuation and key in ('name', 'note'):
                    carry[key] = (carry.get(key) or '') + value  # wrapped text, e.g. 「エクストレ / イル」
                else:
                    carry[key] = value
            counts = [to_int(x) for x in re.findall(r'\d{1,3}(?:,\d{3})+|\d+', nfkc(cell('count') or ''))]
            types = TYPE_RE.findall(nfkc(carry.get('type') or '')) or \
                [t for t in split_lines(carry.get('type') or '') if re.search(r'[0-9A-Za-z]', t)]
            if not periods:
                if ranges:  # the period follows on the next physical row
                    pending = {'ranges': ranges, 'counts': counts, 'types': types}
                continue
            if continuation:
                ranges, counts, types = pending['ranges'], pending['counts'], pending['types'] or types
            pending = None
            for i, period in enumerate(periods):
                rows.append({
                    'maker': joined(carry.get('maker')),
                    'type': types[min(i, len(types) - 1)] if types else '',
                    'types': types,
                    'code': code_of(types[min(i, len(types) - 1)]) if types else '',
                    'name': joined(carry.get('name')),
                    'chassis': list(ranges[i]) if i < len(ranges) else None,
                    'start': period[0], 'end': period[1],
                    'count': counts[i] if i < len(counts) else None,
                    'note': joined(carry.get('note')),
                    'list': list_no,
                })
    return rows


def split_lines(cell) -> list[str]:
    return [line.strip() for line in nfkc(cell).split('\n') if line.strip()]


def rows_from_text(text: str) -> list[dict]:
    """Fallback when the PDF has no ruled table: pair each period with the
    nearest type code and chassis range before it."""
    text = nfkc(text)
    rows, last_type = [], ''
    pos = 0
    for m in PERIOD_RE.finditer(text):
        window = text[pos:m.start()]
        types = [t for t in TYPE_RE.findall(window) if not CHASSIS_RE.search(t)]
        ranges = chassis_ranges(window)
        range_ends = {b for _, b in ranges} | {a for a, _ in ranges}
        types = [t for t in types if t not in range_ends]
        if types:
            last_type = types[-1]
        after = text[m.end():m.end() + 30]
        count = re.match(r'\s*(\d{1,3}(?:,\d{3})+|\d+)', after)
        p = periods_in(m.group(0))[0]
        rows.append({'maker': '', 'type': last_type, 'types': [last_type] if last_type else [],
                     'code': code_of(last_type) if last_type else '', 'name': '',
                     'chassis': list(ranges[-1]) if ranges else None, 'start': p[0], 'end': p[1],
                     'count': to_int(count.group(1)) if count else None, 'note': '', 'list': 0})
        pos = m.end()
    return rows


def parse_notice_pdf(text: str, tables: list) -> dict:
    out = header(text, tables)
    rows = rows_from_tables(tables)
    out['rows'] = rows if rows else rows_from_text(text)
    out['row_source'] = 'table' if rows else 'text'
    listed = sum(r['count'] or 0 for r in out['rows'])
    stated = sum(out.get('totals') or [])
    # Each vehicle list states its own total; a mismatch means the rows were misread.
    out['count_check'] = None if not stated else ('ok' if listed == stated else f'{listed:,} of {stated:,} vehicles read')
    return out


# ---------------------------------------------------------------- repository data

def load_yaml(path: Path):
    import yaml
    return yaml.safe_load(path.read_text(encoding='utf-8'))


def repo_profiles() -> list[dict]:
    data = load_yaml(PROFILES)
    return data['profiles'] if isinstance(data, dict) else data


def repo_index() -> list[dict]:
    data = load_yaml(INDEX)
    return data['entries'] if isinstance(data, dict) else data


MAKER_NAMES = {
    'Honda': ('ホンダ', '本田', 'HONDA'), 'Toyota': ('トヨタ', 'TOYOTA'), 'Lexus': ('レクサス', 'LEXUS'),
    'Nissan': ('ニッサン', '日産', 'NISSAN'), 'Suzuki': ('スズキ', 'SUZUKI'), 'Daihatsu': ('ダイハツ', 'DAIHATSU'),
    'Mazda': ('マツダ', 'MAZDA'), 'Subaru': ('スバル', 'SUBARU'), 'Mitsubishi': ('ミツビシ', '三菱', 'MITSUBISHI'),
    'Isuzu': ('いすゞ', 'イスズ', 'ISUZU'), 'Hino': ('日野', 'HINO'), 'Jeep': ('ジープ', 'JEEP'),
}


def makes_in(text) -> set[str]:
    value = squash(text).upper()
    return {make for make, names in MAKER_NAMES.items() if any(n.upper() in value for n in names)}


def profile_make(profile: dict) -> str:
    return (profile.get('label', {}).get('en') or '').split(' ')[0]


def merge_years(ranges: list[list[int]]) -> list[list[int]]:
    """Sorted year ranges, joined where they touch: 2019-2020 and 2021-2023 give 2019-2023."""
    out = []
    for first, last in sorted(ranges):
        if out and first <= out[-1][1] + 1:
            out[-1][1] = max(out[-1][1], last)
        else:
            out.append([first, last])
    return out


def code_years(profile: dict) -> dict[str, list[list[int]]]:
    """The year ranges of each model code. A profile can list a code more than
    once, for example the Spacia MK53S for 2019-2020 and for 2022-2023."""
    out = {}
    for variant in profile.get('variants', []):
        out.setdefault(variant['code'], []).append(variant['years'])
    return {code: merge_years(ranges) for code, ranges in out.items()}


def match_profiles(rows: list[dict], profiles: list[dict], filer: str = '', text: str = '') -> list[dict]:
    """Match listed codes to reviewed profiles. Codes repeat across makers
    (Honda Fit GK3 and Subaru Impreza GK3), so the row's maker, or else the
    filer, must be the profile's make; only if neither could be read is the
    code enough. A match overlaps when any row of the code falls into any of
    the profile's year ranges for it.

    The table reader can miss rows. A code that only the text of the PDF names,
    together with its maker, is a match without years."""
    hits = {}

    def hit(profile: dict, code: str, years: list) -> dict:
        return hits.setdefault((profile['id'], code), {
            'profile': profile['id'], 'label': profile.get('label', {}).get('en') or profile['id'], 'code': code,
            'profile_years': years, 'notice_years': [], 'rows': 0, 'overlap': False})

    for row in rows:
        codes = {code_of(t) for t in row.get('types') or []} | ({row['code']} if row.get('code') else set())
        makes = makes_in(row.get('maker')) or makes_in(filer)
        maker_read = squash(row.get('maker')) or squash(filer)
        built = [int(str(day)[:4]) for day in (row['start'], row['end'])] if row['start'] else None
        for profile in profiles:
            if maker_read and profile_make(profile) in MAKER_NAMES and profile_make(profile) not in makes:
                continue
            for code, years in code_years(profile).items():
                if code_of(code) not in codes:
                    continue
                match = hit(profile, code, years)
                match['rows'] += 1
                if built:
                    match['notice_years'] = merge_years(match['notice_years'] + [built])
                    match['overlap'] = match['overlap'] or any(first <= built[1] and built[0] <= last for first, last in years)
    flat, makes = nfkc(text).upper(), makes_in(text)
    for profile in profiles:
        for code, years in code_years(profile).items():
            if profile_make(profile) in makes and re.search(rf'(?<![A-Z0-9]){re.escape(code)}(?![A-Z0-9])', flat):
                hit(profile, code, years)
    return sorted(hits.values(), key=lambda h: (h['profile'], h['code']))


def indexed_campaigns(index: list[dict]) -> dict[str, list[str]]:
    out = {}
    for entry in index:
        for cid in entry.get('campaign_ids') or []:
            out.setdefault(str(cid), []).append(entry['id'])
    return out


# ---------------------------------------------------------------- scan

def read_notice(press: dict) -> tuple[dict, str]:
    """The fields and the text of a notice's PDF. The field 'error' says why
    they may be incomplete."""
    if not press['list_pdf']:
        return {'error': 'the press page has no PDF'}, ''
    pdf = pdf_read(fetch(press['list_pdf'])[0])
    if press['kind'] == 'small-volume':  # another layout: only its text is searched for our codes
        fields = {}
    else:
        fields = parse_notice_pdf(pdf['text'], pdf['tables'])
        if not fields['rows']:
            fields['error'] = 'no vehicle list found in the PDF'
    if pdf['blank_pages'] and fields.get('count_check') != 'ok':
        fields['error'] = f"{pdf['blank_pages']} page(s) of the PDF without readable text"
    return fields, pdf['text']


def scan(since: dt.date, today: dt.date, limit: int) -> dict:
    listing_ids = {}
    for page in year_pages(since, today):
        body, ctype = fetch(MLIT + page)
        for num, path in press_ids(decode_html(body, ctype)):
            listing_ids[num] = path
    profiles, index = repo_profiles(), repo_index()
    campaigns = indexed_campaigns(index)
    notices, older_streak = [], 0
    for num, path in sorted(listing_ids.items(), reverse=True):
        if len(notices) >= limit or older_streak >= 8:
            break
        press_id = f'jidosha08_hh_{num:06d}'
        url = MLIT + path
        body, ctype = fetch(url)
        press = parse_press(decode_html(body, ctype), url)
        if press['date'] and press['date'] < since.isoformat():
            older_streak += 1
            continue
        older_streak = 0
        notice, text = {'id': press_id, 'url': url, **press}, ''
        if press['kind'] != 'other':
            try:
                fields, text = read_notice(press)
                notice.update(fields)
            except Exception as exc:  # keep going; the digest lists the notice as not read
                notice['error'] = 'the PDF could not be downloaded or opened'
                print(f'{press_id}: {type(exc).__name__}: {exc}', file=sys.stderr)
        notice['matches'] = match_profiles(notice.get('rows', []), profiles, notice.get('maker', ''), text)
        if notice.get('number'):  # in the PDF, the label can be split over two cells or say only 届出番号; the title names the kind
            notice['number'] = notice_number(kind_in(notice['title']), notice['number'])
        lookup = notice['mentions'] if notice['kind'] == 'correction' else [str(notice.get('number') or '')]
        notice['indexed_as'] = sorted({e for n in lookup for e in campaigns.get(n, [])})
        notices.append(notice)
    return {'generated': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
            'since': since.isoformat(), 'notices': notices}


def priority(notice: dict) -> str | None:
    """Why a notice gets its own issue; None if it does not."""
    if notice['kind'] == 'correction' and notice.get('indexed_as'):
        return 'correction'
    if any(m['overlap'] for m in notice.get('matches', [])) and not notice.get('indexed_as'):
        return 'profile'
    return None


def part_of(notice: dict) -> str:
    """The part of the run report and digest that lists a notice.

    review   it gets its own issue (see priority)
    covered  an entry already has its number
    decide   it names a reviewed model code, but only for cars built outside the
             profile's years, or their years are unknown. A profile's years come
             from the recalls it already has, so a recall for newer cars of the
             code can end up here
    unread   it could not be read, so it may name a reviewed model code
    partly   its rows were not all read, but its text names no reviewed model code
    other    it lists no reviewed model code
    """
    if priority(notice):
        return 'review'
    if notice.get('indexed_as'):
        return 'covered'
    if notice.get('matches'):
        return 'decide'
    if notice.get('error'):
        return 'unread'
    if notice['kind'] == 'small-volume' or notice.get('count_check') not in (None, 'ok'):
        return 'partly'
    return 'other'


# ---------------------------------------------------------------- sources

FACT_TYPE_RE = re.compile(r'\b(?:[0-9A-Z]{2,4}-)[0-9A-Z]{2,12}\b')


def facts(text: str) -> list[str]:
    text = nfkc(text)
    found = set(f'date:{d}' for d in dates_in(text))
    found |= {f'count:{to_int(n)}' for n in COUNT_RE.findall(text)}
    found |= {f'defects:{to_int(n)}' for n in re.findall(r'(\d[\d,]*)\s*件', text)}
    found |= {f'notice:{n}' for n in re.findall(r'(?:届出番号|リコール届出番号)\s*[:：]?\s*(\d{3,5})', text)}
    found |= {f'type:{t}' for t in FACT_TYPE_RE.findall(text)}
    return sorted(found)


def source_urls(index: list[dict]) -> dict[str, list[str]]:
    urls = {}
    for entry in index:
        if not entry.get('last_verified'):
            continue
        for url in entry.get('source_urls') or []:
            urls.setdefault(url, []).append(entry['id'])
    return urls


def listing_page(url: str) -> bool:
    """Index pages change whenever anything new is posted; check them for
    availability only."""
    segments = [seg for seg in urllib.parse.urlparse(url).path.split('/') if seg and seg != 'index.html']
    return len(segments) <= 1


def check_sources(index: list[dict], stored: dict, today: dt.date) -> dict:
    results = []
    for url, entries in sorted(source_urls(index).items()):
        item = {'url': url, 'entries': entries}
        try:
            body, ctype = fetch(url)
            if listing_page(url):
                item['status'] = 'ok-listing'
            else:
                current = facts(page_text(body, ctype))
                item['facts'] = current
                item['digest'] = hashlib.sha256('\n'.join(current).encode()).hexdigest()[:16]
                before = stored.get(url, {}).get('facts')
                if before is None:
                    item['status'] = 'new'
                elif before == current:
                    item['status'] = 'same'
                else:
                    item['status'] = 'changed'
                    item['added'] = sorted(set(current) - set(before))
                    item['removed'] = sorted(set(before) - set(current))
        except Exception as exc:
            item['status'] = 'error'
            item['error'] = f'{type(exc).__name__}: {exc}'
        results.append(item)
    stale = []
    for entry in index:
        lv = entry.get('last_verified')
        if lv and (today - dt.date.fromisoformat(str(lv))).days > STALE_DAYS:
            stale.append({'id': entry['id'], 'last_verified': str(lv)})
    return {'generated': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
            'sources': results, 'stale': stale}


def lookup_urls(data: dict) -> dict[str, list[str]]:
    urls = {data['association']['url']: ['all Japanese makers']}
    for name, maker in data['makers'].items():
        for url in {maker['url'], maker.get('url_en', maker['url'])}:
            urls.setdefault(url, []).append(name)
    return urls


def check_lookups(data: dict) -> list[dict]:
    """Open the makers' recall lookups, which the brief names as the first step. Only the page itself, never a search.
    Not found (404, 410, no such host) or a page without a word on recalls is an error. A site that refuses scripts or
    is down for now says nothing about the address, so it is only named in the run summary."""
    results = []
    for url, makers in sorted(lookup_urls(data).items()):
        item = {'url': url, 'entries': [f"recall lookup: {', '.join(makers)}"], 'status': 'ok-listing'}
        try:
            body, ctype = fetch(url)
            if not re.search('リコール|recall', decode_html(body, ctype), re.I):
                item.update(status='error', error='the page no longer mentions recalls')
        except Exception as exc:
            cause = exc.__cause__ or exc
            gone = getattr(cause, 'code', None) in (404, 410) or isinstance(getattr(cause, 'reason', None), socket.gaierror)
            item.update(status='error' if gone else 'not-opened', error=f'{type(cause).__name__}: {cause}')
        results.append(item)
    return results


def old_lookups(data: dict, today: dt.date) -> list[dict]:
    """Lookups that nobody has read for long. A script cannot see that one works again, or that its first year changed."""
    old = []
    for name, maker in data['makers'].items():
        closed = maker.get('suspended')
        if (today - dt.date.fromisoformat(maker['checked'])).days > (CLOSED_DAYS if closed else STALE_DAYS):
            old.append({'id': f'recall lookup: {name}' + (f', out of service since {closed}' if closed else ''), 'last_verified': maker['checked']})
    return old


def facts_file(result: dict, stored: dict | None = None) -> dict:
    """Facts to store after a check. A source that could not be read this time
    keeps its stored facts, so a temporary outage does not erase its baseline.
    URLs that are no longer sources of a reviewed entry are dropped."""
    stored = stored or {}
    out = {}
    for r in result['sources']:
        if 'facts' in r:
            out[r['url']] = {'entries': r['entries'], 'digest': r['digest'], 'facts': r['facts']}
        elif r['status'] == 'error' and r['url'] in stored:
            out[r['url']] = {**stored[r['url']], 'entries': r['entries']}
    return out


# ---------------------------------------------------------------- reports

def vehicles(n: dict) -> int:
    """The total the notice states, or the sum of its rows when it states none."""
    return n.get('total') or sum(r['count'] or 0 for r in n.get('rows', []))


def notice_line(n: dict) -> str:
    rows = n.get('rows', [])
    codes = sorted({r['code'] or r['type'] for r in rows if r.get('code') or r.get('type')})
    shown = ', '.join(codes[:10]) + (f' … (+{len(codes) - 10})' if len(codes) > 10 else '')
    total = vehicles(n)
    kind = {'improvement': 'improvement measure', 'correction': 'correction'}.get(n['kind'], '')
    bits = [f"**{n.get('number') or '—'}**", n.get('date') or '', n['title'], kind,
            f"{total:,} vehicles" if total else '', f"defects {n['defects']}" if n.get('defects') is not None else '',
            f"accidents {n['accidents']}" if n.get('accidents') else '', f'codes: {shown}' if shown else '']
    links = f"[press]({n['url']})" + (f" · [table (PDF)]({n['list_pdf']})" if n.get('list_pdf') else '')
    warn = []
    if n.get('count_check') not in (None, 'ok'):
        warn.append('⚠ ' + n['count_check'])
    if n.get('error'):
        warn.append('⚠ ' + n['error'])
    if n['kind'] == 'small-volume':
        warn.append('monthly list of small recalls (only its text is searched)')
    return ' · '.join(b for b in bits + warn if b) + f' — {links}'


def rows_table(rows: list[dict], limit: int = 40) -> str:
    many = len({r.get('list', 0) for r in rows}) > 1  # e.g. vehicles from an earlier notice in a second list
    out = ['| ' + ('List | ' if many else '') + 'Maker | Type | Name | Production | Count | Note |',
           '|' + ('---|' if many else '') + '---|---|---|---|---|---|']
    for r in rows[:limit]:
        built = f"{r['start']} – {r['end']}" if r['start'] else 'not stated'
        out.append('| ' + (f"{r.get('list', 0) + 1} | " if many else '') +
                   f"{r['maker']} | {r['type'] or '?'} | {r['name']} | {built} | {r['count'] or ''} | {r['note'][:60]} |")
    if len(rows) > limit:
        out.append(f'| … {len(rows) - limit} more rows |')
    return '\n'.join(out)


def years_text(ranges: list[list[int]]) -> str:
    """[[2023, 2024], [2026, 2026]] -> 2023–2024, 2026"""
    return ', '.join(str(first) if first == last else f'{first}–{last}' for first, last in ranges)


def match_lines(matches: list[dict], short: bool = False) -> list[str]:
    """What the notice lists and what the profile covers, in plain words. Codes
    of a profile that have the same years share a line."""
    grouped = {}
    for m in matches:
        built = 'built ' + years_text(m['notice_years']) if m['notice_years'] else 'years unknown, see the PDF'
        covers = ('' if m['overlap'] or not m['notice_years'] else 'only ') + years_text(m['profile_years'])
        grouped.setdefault((m['label'], m['profile'], built, covers), []).append(m['code'])
    return [f"{label} — **{', '.join(codes)}** {built}" + ('' if short else f', our data covers {covers} (profile `{profile}`)')
            for (label, profile, built, covers), codes in grouped.items()]


def profile_codes(matches: list[dict]) -> str:
    return ', '.join(f"{m['profile']} ({m['code']})" for m in matches)


def notice_item(n: dict, digest: bool = False) -> str:
    """A notice as a list item with the reason it is listed. In the digest it
    also carries its hidden marker, and a box to tick if a person has to act."""
    if n['kind'] == 'reminder':  # an open decision of an earlier digest, which has the details
        return (f"- [ ] **{n['number'] or '—'}** · {n['date']} · still open: {'; '.join(match_lines(n['matches'], short=True))} "
                f"— [press]({n['url']})" + (f" · {n['more']} more in earlier digests" if n.get('more') else '') + f" {BOX.format(n['id'])}")
    part, why = part_of(n), []
    if n.get('indexed_as'):
        why.append(('entry: ' if part == 'covered' else 'correction to an indexed notice: ') + ', '.join(n['indexed_as']))
    if part != 'covered':
        why += match_lines(n.get('matches', []))
    box, marker = '', ''
    if digest:
        box = '[ ] ' if part in ('review', 'decide', 'unread') else ''
        marker = ' ' + (BOX if part == 'unread' else MARKER).format(n['id'])
        if part == 'decide':
            marker += OPEN.format(decision_data(n))
    return '\n'.join([f'- {box}{notice_line(n)}{marker}'] + [f'  - {line}' for line in why])


# Also in Japanese, because these are the parts where the maintainer has to act.
DECIDE_HELP = (
    'We have data for these model codes, but not for the years of these cars. Decide whether to extend the vehicle profile, '
    'then tick the box. Until then the notice comes back in each digest.\n\n'
    '確認済みの型式ですが、製作期間がプロフィールの年式と重ならない、または不明です。年式を広げるか決めて、チェックを付けてください。'
    '空欄の届出は次回も載ります。\n\n')
UNREAD_HELP = (
    'One of our model codes may be in these notices. Open the PDF, look for our cars, then tick the box. '
    'The next weekly run also tries to read them again.\n\n'
    '読み取れなかった届出です。PDFを開き、収録済みの車種が載っていないか確認して、チェックを付けてください。次の週の実行でも、もう一度読み取ります。\n\n')


def report_parts(notices: list[dict], since: str, review_note: str = '') -> list[tuple[str, list[dict]]]:
    """The heading and the notices (largest first) of each part that is not
    empty. What needs a person comes first."""
    groups = {}
    for n in sorted(notices, key=vehicles, reverse=True):
        groups.setdefault(part_of(n), []).append(n)
    count = lambda part: len(groups.get(part, []))
    headings = {
        'review': f"## Needs review ({count('review')}){review_note}\n\n",
        'decide': f"## To decide ({count('decide')}): reviewed model code, other or unknown production years\n\n" + DECIDE_HELP,
        'unread': f"## Not read ({count('unread')}): check the PDF by hand\n\n" + UNREAD_HELP,
        'partly': f"## Partly read ({count('partly')}): the PDF names none of our model codes\n\n",
        'other': f'## New MLIT notices since {since} with no reviewed-profile match (largest first)\n\n',
        'covered': '## Already covered by an entry, nothing to decide\n\n',
    }
    return [(heading, groups[part]) for part, heading in headings.items() if part in groups]


def scan_report(result: dict) -> str:
    notices = result['notices']
    out = f"Recall watch: {len(notices)} MLIT notice(s) since {result['since']} (generated {result['generated']}).\n"
    for heading, group in report_parts(notices, result['since']):
        out += '\n' + heading + '\n'.join(notice_item(n) for n in group) + '\n'
    return out


def sources_report(result: dict) -> str:
    changed = [s for s in result['sources'] if s['status'] in ('changed', 'error')]
    lines = [f"Reviewed sources: {len(result['sources'])} checked, {len(changed)} changed or unreachable "
             f"(generated {result['generated']}).", '']
    for s in changed:
        lines.append(f"- **{s['status']}** {s['url']} — entries: {', '.join(s['entries'])}")
        if s['status'] == 'error':
            lines.append(f"  - {s['error']}")
        else:
            if s.get('added'):
                lines.append('  - added: ' + ', '.join(s['added'][:30]))
            if s.get('removed'):
                lines.append('  - removed: ' + ', '.join(s['removed'][:30]))
    unbaselined = [s for s in result['sources'] if s['status'] == 'new']
    if unbaselined:
        # Without stored facts, later changes to these pages cannot be detected.
        lines += ['', 'No stored facts yet, so changes cannot be detected (after verifying, run `sources --write`):', '']
        lines += [f"- {s['url']} — entries: {', '.join(s['entries'])}" for s in unbaselined]
    refused = [s for s in result['sources'] if s['status'] == 'not-opened']
    if refused:
        lines += ['', 'Recall lookups that a script cannot open (try them in a browser now and then):', '']
        lines += [f"- {s['url']} — {', '.join(s['entries'])}: {s['error']}" for s in refused]
    if result['stale']:
        lines += ['', f'Last verified more than {STALE_DAYS} days ago (a recall lookup that is out of service: {CLOSED_DAYS} days):', '']
        lines += [f"- {s['id']} ({s['last_verified']})" for s in result['stale']]
    return '\n'.join(lines) + '\n'


def facts_to_store(result: dict) -> str:
    """The facts `sources --write` would store for new and changed sources.
    Printed in the run log and summary only, so that a maintainer who cannot run
    the command can still store them in a pull request; issues stay short."""
    rows = facts_file({'sources': [s for s in result['sources'] if s['status'] in ('new', 'changed')]})
    if not rows:
        return ''
    return (f'\nFacts to store in `{FACTS.relative_to(ROOT).as_posix()}` after verifying '
            '(what `sources --write` would write):\n\n```json\n'
            + json.dumps(rows, ensure_ascii=False, indent=1, sort_keys=True) + '\n```\n')


# ---------------------------------------------------------------- GitHub issues

MARKER = '<!-- recall-watch:{} -->'
MARKER_RE = re.compile(r'<!-- recall-watch:([\w.-]+) -->')
BOX = '<!-- recall-watch-box:{} -->'  # says whose box it is, without marking the notice as reported
OPEN = '<!-- recall-watch-open:{} -->'  # what open_decisions needs to repeat a decision
BOX_RE = re.compile(r'^\s*- \[([ xX])\].*?<!-- recall-watch(?:-box)?:([\w.-]+) -->(?:<!-- recall-watch-open:(.*?) -->)?', re.M)
COMMENT_LIMIT = 60000  # GitHub allows 65,536 characters
OPEN_LIMIT = 10  # open decisions that a digest repeats


def gh(*args: str, stdin: str | None = None) -> str:
    return subprocess.run(['gh', *args], input=stdin, text=True, capture_output=True, check=True).stdout


def gh_json(*args: str):
    return json.loads(gh(*args) or 'null')


def watch_issues(repo: str) -> list[dict]:
    return gh_json('issue', 'list', '--repo', repo, '--label', LABEL, '--state', 'all', '--limit', '500',
                   '--json', 'number,title,body,state')


def trusted(comment: dict) -> bool:
    """Anyone can comment on a public issue. Only this workflow and people who
    may edit its comments can say what is reported or decided."""
    return (comment.get('user') or {}).get('login') == 'github-actions[bot]' \
        or comment.get('author_association') in ('OWNER', 'MEMBER', 'COLLABORATOR')


def reported(repo: str, issues: list[dict]) -> tuple[set[str], set[str], dict[str, dict]]:
    """What earlier runs left on GitHub: the notices they reported, the notices
    whose box a person ticked, and the data of the decisions they listed."""
    found, ticked, decisions = set(), set(), {}
    for issue in issues:
        bodies = [issue.get('body')]
        if issue['title'] == DIGEST_TITLE:
            comments = gh_json('api', f'repos/{repo}/issues/{issue["number"]}/comments?per_page=100', '--paginate')
            bodies += [c.get('body') for c in comments or [] if trusted(c)]
        for body in bodies:
            found |= set(MARKER_RE.findall(body or ''))
            for tick, notice_id, data in BOX_RE.findall(body or ''):
                if tick != ' ':
                    ticked.add(notice_id)
                if data:
                    decisions[notice_id] = json.loads(data)
    return found, ticked, decisions


def decision_data(n: dict) -> str:
    """Number, date and rows (make, code, first and last year) for open_decisions."""
    rows = [[m['label'].split(' ')[0], m['code'], *years] for m in n['matches'] for years in m['notice_years'] or [[None, None]]]
    return json.dumps({'number': n.get('number'), 'date': n.get('date'), 'rows': rows}, ensure_ascii=False)


def open_decisions(decisions: dict[str, dict], ticked: set[str]) -> list[dict]:
    """The decisions of earlier digests that are still open, oldest first: the
    box is empty, no entry has the number, and a listed code has years that no
    profile covers."""
    waiting = sorted(decisions.keys() - ticked)
    if not waiting:
        return []
    profiles, campaigns, out = repo_profiles(), indexed_campaigns(repo_index()), []
    for notice_id in waiting:
        data = decisions[notice_id]
        rows = [dict(zip(('maker', 'code', 'start', 'end'), row)) for row in data['rows']]
        matches = match_profiles(rows, profiles)
        covered = {m['code'] for m in matches if m['overlap']}
        matches = [m for m in matches if m['code'] not in covered]
        if matches and data['number'] not in campaigns:
            out.append({'id': notice_id, 'kind': 'reminder', 'number': data['number'], 'date': data['date'],
                        'url': f'{MLIT}/report/press/{notice_id}.html', 'matches': matches})
    if len(out) > OPEN_LIMIT:
        out[OPEN_LIMIT - 1]['more'] = len(out) - OPEN_LIMIT
    return out[:OPEN_LIMIT]


def create_issue(repo: str, title: str, body: str) -> str:
    """Create an issue and return its URL, which gh prints."""
    return gh('issue', 'create', '--repo', repo, '--title', title, '--label', LABEL, '--body-file', '-', stdin=body).strip()


def digest_comment(notices: list[dict], since: str, max_issues: int) -> tuple[str, int]:
    """The weekly comment for the notices that got no issue of their own, and
    how many of them did not fit. A comment that would be too long loses whole
    notices from its end, so what needs a person stays. A notice that is not
    shown gets no marker: it is not reported yet, and a later run lists it."""
    body, left_out = '', 0
    for heading, group in report_parts(notices, since, f': no issue opened, limit of {max_issues} per run reached'):
        lead = ('\n' if body else '') + heading
        for n in group:
            text = lead + notice_item(n, digest=True) + '\n'
            if left_out or len(body) + len(text) > COMMENT_LIMIT:
                left_out += 1
                continue
            body, lead = body + text, ''
    if left_out:
        body += (f'\n… {left_out} more notice(s) did not fit into this comment. The summary of the workflow run lists all of them. '
                 'To get the next ones here, run the workflow again with the same start date.\n')
    return body, left_out


def publish_scan(result: dict, repo: str, dry_run: bool, max_issues: int = 10) -> list[str]:
    issues = [] if dry_run else watch_issues(repo)
    seen, ticked, decisions = reported(repo, issues)
    actions, digest, overflow = [], [], []
    opened = 0
    for n in result['notices']:
        if n['id'] in seen or (n['id'] in ticked and part_of(n) == 'unread'):
            continue
        kind = priority(n)
        if kind and opened >= max_issues:
            overflow.append(n)  # a long backfill: list the rest in the digest instead
            continue
        if kind:
            opened += 1
            subject = ', '.join(sorted({m['profile'] for m in n['matches'] if m['overlap']})) if kind == 'profile' \
                else 'correction to ' + ', '.join(n['indexed_as'])
            title = f"[recall-watch] MLIT {n.get('number') or n['id']}: {n['title']} — {subject}"
            outside = [m for m in n['matches'] if not m['overlap']]
            body = '\n'.join([
                MARKER.format(n['id']),
                notice_line(n), '',
                rows_table(n.get('rows', [])), '',
                'Profile matches:' + ('' if n['matches'] else ' none'),
                *(f'- {line}' for line in match_lines(n['matches'])), '',
                'Indexed as: ' + (', '.join(n['indexed_as']) or 'not yet'), '',
                'Before changing data:',
                "- [ ] Open the manufacturer's notice and compare codes, production dates, counts and conditions (equipment, partial ranges, other makers' rows).",
                '- [ ] Decide whether an existing entry needs updating or a new entry is needed; add boundary tests.',
                *([f'- [ ] Other or unknown production years: decide whether to extend {profile_codes(outside)}.'] if outside else []),
                '- [ ] Rebuild the brief data and run the tests.', '',
                'Rows were read mechanically from the PDF and can be wrong; they are not a source.',
            ])
            actions.append(f'issue: {title}')
            if not dry_run:
                create_issue(repo, title[:250], body)
        else:
            digest.append(n)
    if digest or overflow:
        waiting = open_decisions(decisions, ticked)
        body, left_out = digest_comment(overflow + digest + waiting, result['since'], max_issues)
        actions.append(f'digest comment: {len(digest)} notice(s), {len(overflow)} over the issue limit'
                       + (f'; {left_out} did not fit' if left_out else ''))
        actions += [f"to decide: MLIT {n.get('number') or n['id']}: {n['title']} — {profile_codes(n['matches'])}"
                    for n in digest if part_of(n) == 'decide']
        actions += [f"still open: MLIT {n['number'] or n['id']}" for n in waiting]
        actions += [f"not read: {n['title']} — {n['error']}" for n in digest if part_of(n) == 'unread']
        if not dry_run:
            target = next((str(i['number']) for i in issues if i['title'] == DIGEST_TITLE and i['state'] == 'OPEN'), None)
            if target is None:  # use the new issue's URL: GitHub's issue list can take a moment to show it
                target = create_issue(repo, DIGEST_TITLE, 'Weekly list of the new MLIT recall and improvement notices that got no issue of their own. '
                                      'Notices that need a decision come first; the others help to pick models to add. '
                                      'Rows are read mechanically; check the PDF before using them.')
            gh('issue', 'comment', target, '--repo', repo, '--body-file', '-', stdin=body)
    return actions


def publish_sources(result: dict, repo: str, dry_run: bool) -> list[str]:
    changed = [s for s in result['sources'] if s['status'] in ('changed', 'error')]
    unbaselined = [s for s in result['sources'] if s['status'] == 'new']
    if not changed and not unbaselined and not result['stale']:
        return []
    body = sources_report(result) + '\nAfter re-checking, refresh the stored facts with `python scripts/recall_watch.py sources --write` and update `last_verified`.\n'
    if dry_run:
        return [f'sources issue: {len(changed)} changed, {len(unbaselined)} without stored facts, {len(result["stale"])} stale']
    target = next((i for i in watch_issues(repo) if i['title'] == SOURCES_TITLE and i['state'] == 'OPEN'), None)
    if target is None:
        create_issue(repo, SOURCES_TITLE, body)
        return ['sources issue created']
    gh('issue', 'comment', str(target['number']), '--repo', repo, '--body-file', '-', stdin=body)
    return ['sources issue commented']


# ---------------------------------------------------------------- CLI

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    s = sub.add_parser('scan')
    s.add_argument('--since', help='YYYY-MM-DD (default: 14 days ago)')
    s.add_argument('--limit', type=int, default=200)
    s.add_argument('--out', default='recall-watch-out')
    so = sub.add_parser('sources')
    so.add_argument('--out', default='recall-watch-out')
    so.add_argument('--write', action='store_true', help=f'store current facts in {FACTS.relative_to(ROOT)}')
    p = sub.add_parser('publish')
    p.add_argument('--repo', required=True)
    p.add_argument('--out', default='recall-watch-out')
    p.add_argument('--dry-run', action='store_true')
    p.add_argument('--max-issues', type=int, default=10)
    d = sub.add_parser('dump')
    d.add_argument('urls', nargs='+')
    args = ap.parse_args(argv)

    today = dt.date.today()
    out = Path(getattr(args, 'out', 'recall-watch-out'))
    if args.cmd == 'scan':
        since = dt.date.fromisoformat(args.since) if args.since else today - dt.timedelta(days=14)
        result = scan(since, today, args.limit)
        out.mkdir(parents=True, exist_ok=True)
        (out / 'scan.json').write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding='utf-8')
        report = scan_report(result)
        (out / 'scan.md').write_text(report, encoding='utf-8')
        print(report)
    elif args.cmd == 'sources':
        stored = json.loads(FACTS.read_text(encoding='utf-8')) if FACTS.exists() else {}
        result = check_sources(repo_index(), stored, today)
        lookups = load_yaml(LOOKUPS)
        result['sources'] += check_lookups(lookups)
        result['stale'] += old_lookups(lookups, today)
        out.mkdir(parents=True, exist_ok=True)
        (out / 'sources.json').write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding='utf-8')
        report = sources_report(result)
        (out / 'sources.md').write_text(report, encoding='utf-8')
        print(report + ('' if args.write else facts_to_store(result)))
        if args.write:
            FACTS.write_text(json.dumps(facts_file(result, stored), ensure_ascii=False, indent=1, sort_keys=True) + '\n', encoding='utf-8')
            kept = [s['url'] for s in result['sources'] if s['status'] == 'error' and s['url'] in stored]
            print(f'wrote {FACTS.relative_to(ROOT)}' + (f'; kept the stored facts of {len(kept)} unreachable source(s)' if kept else ''))
    elif args.cmd == 'publish':
        actions = []
        if (out / 'scan.json').exists():
            actions += publish_scan(json.loads((out / 'scan.json').read_text(encoding='utf-8')), args.repo, args.dry_run, args.max_issues)
        if (out / 'sources.json').exists():
            actions += publish_sources(json.loads((out / 'sources.json').read_text(encoding='utf-8')), args.repo, args.dry_run)
        print('\n'.join(actions) or 'nothing to publish')
    elif args.cmd == 'dump':
        for url in args.urls:
            body, _ = fetch(url)
            parsed = pdf_read(body)
            print(json.dumps({'url': url, **parsed, 'parsed': parse_notice_pdf(parsed['text'], parsed['tables'])},
                             ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
