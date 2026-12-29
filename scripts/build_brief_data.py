#!/usr/bin/env python3
"""Write every file that is made from the entries, data/known-issues/index.yaml and the vehicle profiles:

- assets/data/vehicle-brief.json, the bundle for the browser and the CLI
- the page of each car, and the list of the cars in cars/README.md and README.ja.md: cars/ and _data/cars.json
  (scripts/build_car_pages.py; what a driver can notice comes from scripts/build_signs.py)
- the tables by maker in data/known-issues/README.md and README.ja.md, and the numbers on the quality pages
  (scripts/build_entry_lists.py)
- the table of the makers' recall lookups in docs/recall-lookups*.md (scripts/build_recall_lookups.py)
- the page of each group of trouble codes, from _data/trouble_codes.yml: codes/ (scripts/build_code_pages.py)
- _data/page_languages.json (scripts/build_page_languages.py)

    python scripts/build_brief_data.py           # after changing any of the sources
    python scripts/build_brief_data.py --check   # what CI runs
"""
import argparse
import datetime
import json
import os
import re
from pathlib import Path

import yaml

import build_car_pages
import build_code_pages
import build_entry_lists
import build_page_languages
import build_recall_lookups
import build_signs

ROOT = Path(__file__).resolve().parents[1]
BUNDLE = 'assets/data/vehicle-brief.json'
LANGUAGES = '_data/page_languages.json'
KINDS = ('recall', 'improvement_measure', 'service_campaign', 'warranty_extension', 'manufacturer_specification')
# The fields of the four files in data/. A question mark stands behind one that can be left out; only `list` and `dict` can be
# empty. A misspelled name must not pass: without its entry_windows, a recall would count for every code and build year.
BOTH = build_signs.BOTH
WINDOW = {'code': str, 'years': [int]}
ROW = {**WINDOW, 'spare?': bool}  # of entry_windows
FORMS = {
    'known-issues/index.yaml': {'schema_version': int, 'entries': [{
        'id': str, 'title': str, 'make': str, 'platform': str, 'models': str, 'years': (str, int), 'severity': str, 'tags': [str], 'files': BOTH,
        'markets?': [str], 'evidence_type?': str, 'campaign_ids?': list, 'filed?': dict, 'source_urls?': [str], 'last_verified?': (str, datetime.date),
        'signs?': list, 'until_done?': BOTH}]},
    'vehicle-profiles.yaml': {'schema_version': int, 'former_ids?': dict, 'profiles': [{
        'id': str, 'label': BOTH, 'aliases': [str], 'market': str, 'variants': [{**WINDOW, 'version?': str}], 'entry_ids': [str],
        'entry_windows?': dict, 'sisters?': [str], 'not?': [str]}]},
    'brief-workflows.yaml': {'schema_version': int, 'workflows': [{
        'id': str, 'skill': str, 'guide?': str, 'label': BOTH, 'request': BOTH, 'checks': {'en': [str], 'ja': [str]}, 'electric?': {'en': [str], 'ja': [str]}}]},
    'warning-lights.yaml': {'schema_version': int, 'lights': [{'id': str, 'name': BOTH, 'hint?': BOTH, 'in_text?': {'en?': [str], 'ja?': [str]}}]},
}
NEEDS = {str: 'a text (in quotes if it looks like a number)', int: 'a whole number (without quotes)', bool: 'true or false', list: 'a list', dict: 'fields with names'}


class Reader(yaml.SafeLoader):
    """YAML itself keeps the last of two fields with the same name and says nothing."""

    def construct_mapping(self, node, deep=False):
        names = set()
        for key in (key for key, _ in node.value if isinstance(key, yaml.ScalarNode)):
            if key.value in names:
                raise yaml.MarkedYAMLError(problem=f'the field {key.value} stands here a second time', problem_mark=key.start_mark)
            names.add(key.value)
        return super().construct_mapping(node, deep)


def read_yaml(path):
    try:
        return yaml.load(path.read_text(encoding='utf-8'), Reader)
    except yaml.YAMLError as error:
        raise ValueError(f'{path.name}: {error}') from None


def check_form(value, form, place):
    """Stop with the place of a field that is missing, misspelled, empty or of another kind, and of a row or text that
    stands in a list twice, as a careless merge leaves it."""
    kind = form if isinstance(form, (type, tuple)) else type(form)
    empty = value in (None, []) or isinstance(value, str) and not value.strip()
    assert not empty or form in (list, dict), f'{place} is empty'
    assert isinstance(value, kind), f'{place} needs {NEEDS[kind if isinstance(kind, type) else kind[0]]}, not {value!r:.60}'
    if isinstance(form, dict):
        names = [name.removesuffix('?') for name in form]
        for name in value:
            assert name in names, f"{place}: {name} is not one of the fields {', '.join(names)}"
        for name, part in zip(names, form.values()):
            assert name in value or f'{name}?' in form, f'{place}: {name} is missing'
            if name in value:
                check_form(value[name], part, f'{place}: {name}')
    elif isinstance(form, list):
        ids = [part.get('id') if isinstance(part, dict) else part if isinstance(part, str) else None for part in value]
        for number, (name, part) in enumerate(zip(ids, value), 1):
            assert name is None or ids.index(name) == number - 1, f'{place}: {name} stands there twice'
            check_form(part, form[0], name if isinstance(part, dict) and isinstance(name, str) else f'{place} {number}')


def read_data(name):
    data = read_yaml(ROOT / 'data' / name)
    check_form(data, FORMS[name], Path(name).name)
    return data


def section(text, heading, name):
    match = re.search(r'^## ' + re.escape(heading) + r'\n(.*?)(?=^## |\Z)', text, re.M | re.S)
    assert match, f'{name}: the section "## {heading}" is missing'
    return match.group(1).strip()


def is_date(text):
    try:
        return bool(datetime.date.fromisoformat(text))
    except ValueError:
        return False


def notice_numbers(row):
    """The notice numbers of an entry as text; YAML reads an unquoted 3765 as a number."""
    return [str(number) for number in row.get('campaign_ids') or []]


def check_years(row, place):
    years = row['years']
    assert len(years) == 2 and years[0] <= years[1], f"{place}: years of {row['code']} has the first and the last build year, not {years}"


def inside(row, outer):
    return row['code'] == outer['code'] and outer['years'][0] <= row['years'][0] and row['years'][1] <= outer['years'][1]


def check_entry_windows(profile, index):
    """entry_windows narrows a reference to some codes and years of the profile. A reference with
    several notices needs the windows of each number, and [] for a notice without a row for this
    car, so that a number is neither forgotten nor left out by accident. Each window must lie
    inside a variant with that code, and every year of every variant must keep at least one
    reference, so a candidate is never empty."""
    windows = {}
    pid = profile['id']
    for key in profile.get('entry_windows') or {}:
        assert key in profile['entry_ids'], f'{pid}: entry_windows names {key}, which is not in entry_ids'
    for key in profile['entry_ids']:
        rows, numbers = (profile.get('entry_windows') or {}).get(key), notice_numbers(index[key])
        if len(numbers) > 1:
            assert isinstance(rows, dict) and sorted(map(str, rows)) == sorted(numbers) and all(isinstance(own, list) for own in rows.values()), (
                f"{pid}/{key}: entry_windows needs the windows of each notice ({', '.join(numbers)}), and [] for one without a row for this car")
            rows = [row for own in rows.values() for row in own]
        elif rows is None:
            continue
        assert isinstance(rows, list), f'{pid}/{key}: needs a list of windows, because it has no more than one notice'
        assert rows, f'{pid}/{key}: needs at least one window'
        for row in rows:
            check_form(row, ROW, f'{pid}/{key}: a window')
            check_years(row, f'{pid}/{key}')
            assert any(inside(row, variant) for variant in profile['variants']), f'{pid}/{key}: {row} is outside the profile variants'
        assert not all(row.get('spare') for row in rows), (
            f'{pid}/{key}: every window has spare, but the cars that a notice lists need one without it, also if an earlier recall fitted the part')
        windows[key] = rows

    def applies(key, code, year):
        rows = windows.get(key)
        return not rows or any(r['code'] == code and r['years'][0] <= year <= r['years'][1] for r in rows)

    for variant in profile['variants']:
        for year in range(variant['years'][0], variant['years'][1] + 1):
            assert any(applies(key, variant['code'], year) for key in profile['entry_ids']), \
                f"{pid}: no reference applies to {variant['code']} {year}"


def check_numbers(profile, index):
    """Two branches can bring the same notice under two ids. Then the car would have it twice."""
    found = {}
    for key in profile['entry_ids']:
        rows = (profile.get('entry_windows') or {}).get(key)
        others = {str(number) for number, own in rows.items() if not own} if isinstance(rows, dict) else set()  # not for this car
        for number in sorted(set(notice_numbers(index[key])) - others):
            assert number not in found, f"{profile['id']}: {found[number]} and {key} both have notice {number}"
            found[number] = key


def check_heading(heading, makers, name):
    """The tables on GitHub take the cars from the heading and show them under each maker."""
    for maker in makers:
        assert maker in heading, f'{name}: the heading does not name {maker}, but `make` in index.yaml does'
    assert '|' not in heading, f'{name}: the heading has a |, which would split its row in the tables'


def guide(address, name):
    """The title and the address of the guide of a goal, for the link below its questions. `docs/page#part` leads to the heading
    below <a id="part"></a>, a name that the page has in both languages, and takes this heading as the title."""
    page, _, part = address.partition('#')
    found = {}
    for lang, suffix in (('en', ''), ('ja', '.ja')):
        path = ROOT / f'{page}{suffix}.md'
        assert path.is_file(), f'{name}: {page}{suffix}.md does not exist'
        title = re.search(rf'^<a id="{re.escape(part)}"></a>\n+## (.+)' if part else r'^# (.+)', path.read_text(encoding='utf-8'), re.M)
        assert title, f'{name}: {page}{suffix}.md has no heading below <a id="{part}"></a>' if part else f'{page}{suffix}.md: the title is missing'
        found[lang] = {'title': title[1], 'path': f'{page}{suffix}.html' + (f'#{part}' if part else '')}
    return found


def bundle_windows(profile):
    """In the bundle entry_windows stays a plain list for every reference, as its readers know it.
    For a reference with several notices this list covers all of them, and notice_windows has the
    windows of each number, also which of them are there for spare parts."""
    windows, notices = {}, {}
    for key, rows in (profile.get('entry_windows') or {}).items():
        if isinstance(rows, dict):
            notices[key] = {str(number): own for number, own in rows.items()}
            every = [{'code': row['code'], 'years': row['years']} for own in rows.values() for row in own]
            rows = []
            for row in sorted(every, key=lambda r: r['years'][0] - r['years'][1]):  # the longest first
                if not any(inside(row, longer) for longer in rows):
                    rows.append(row)
        windows[key] = rows
    return {**profile, **({'entry_windows': windows} if windows else {}), **({'notice_windows': notices} if notices else {})}


def build():
    rows = read_data('known-issues/index.yaml')['entries']
    index = {r['id']: r for r in rows}
    cars = read_data('vehicle-profiles.yaml')
    profiles = cars['profiles']
    workflows = read_data('brief-workflows.yaml')['workflows']
    lights = read_data('warning-lights.yaml')['lights']
    lookups = build_recall_lookups.load()
    problems = build_recall_lookups.problems(lookups, profiles)
    assert not problems, '_data/recall_lookups.yml: ' + '; '.join(problems)
    entries, signs = {}, {}
    for profile in profiles:
        pid = profile['id']
        assert profile['market'] == 'Japan', f"{pid}: market is Japan, not {profile['market']}"
        for variant in profile['variants']:
            check_years(variant, pid)
        for key in profile['entry_ids']:
            assert key in index, f'{pid}: entry_ids names {key}, which is not in data/known-issues/index.yaml'
            numbers = notice_numbers(index[key])
            assert len(set(numbers)) == len(numbers), f'{key}: campaign_ids has a number twice'
        check_entry_windows(profile, index)
        check_numbers(profile, index)
        maker = build_recall_lookups.maker_of(profile['label']['en'], lookups['makers'])
        for key in profile['entry_ids']:
            row, numbers = index[key], notice_numbers(index[key])
            assert maker in row['make'].split(' / '), f"{key}: make names the makers of its cars, but {maker} ({pid}) is not in {row['make']}"
            unknown = sorted(set(row['make'].split(' / ')) - set(lookups['makers']))
            assert not unknown, f"{key}: make names {', '.join(unknown)}, but _data/recall_lookups.yml has no such maker"
            assert row.get('source_urls') and row.get('last_verified'), f'{key}: needs reviewed sources'
            for url in row['source_urls']:
                assert url.startswith('https://'), f'{key}: source_urls start with https://, not {url}'
            # YAML reads 2026-12-01 without quotes as a date.
            verified = str(row['last_verified'])
            assert is_date(verified), f'{key}: last_verified is a date like 2026-12-01, not {verified}'
            assert row.get('evidence_type') in KINDS, f"{key}: evidence_type is one of {', '.join(KINDS)}, not {row.get('evidence_type')}"
            assert row.get('markets') == ['Japan'], f"{key}: markets is [Japan], not {row.get('markets')}"
            item = {'id': key, 'severity': row['severity'], 'evidence_type': row['evidence_type'], 'campaign_ids': numbers,
                    'source_urls': row['source_urls'], 'last_verified': verified}
            # scripts/validate_repo.py compares these dates with the texts and the stored facts of the sources.
            item['filed'] = {str(number): str(date) for number, date in (row.get('filed') or {}).items()}
            assert set(item['filed']) == set(numbers), f'{key}: filed needs the filing date of each notice'
            item['localized'], texts = {}, {}
            for lang, scope, issue, buyer in [('en', 'Scope', 'The issue', 'Buyer checklist'),
                                            ('ja', '対象範囲', '問題の内容', '購入検討者向けチェックリスト')]:
                path = ROOT / 'data/known-issues' / row['files'][lang]
                content = path.read_text(encoding='utf-8')
                texts[lang] = re.sub(r'^```.*?^```$', '', content, flags=re.M | re.S)  # without the example question
                check_heading(content.split('\n')[0], [lookups['makers'][name]['ja'] if lang == 'ja' else name for name in row['make'].split(' / ')], path.name)
                for url in row['source_urls']:
                    assert '](' + url + ')' in content, f'{path.name}: missing source {url}'
                # Only the checklist bullets, not the embedded example prompt.
                checks = [line[2:] for line in section(content, buyer, path.name).splitlines() if line.startswith('- ')]
                assert checks, f'{path.name}: the section "## {buyer}" has no points'
                item['localized'][lang] = {
                    'title': content.splitlines()[0].removeprefix('# '),
                    'path': 'data/known-issues/' + row['files'][lang].removesuffix('.md') + '.html',
                    'scope': section(content, scope, path.name), 'issue': section(content, issue, path.name), 'checks': checks,
                }
                # What the page of the car shows on the card of this entry. In the checklist tool it stands below the line of a folded card.
                about, _ = build_car_pages.split_title(item['localized'][lang]['title'], path.name)
                if advice := build_car_pages.for_card(item, lang, about):
                    item['localized'][lang]['advice'] = advice
            if until := row.get('until_done'):
                for lang, words in until.items():
                    lost = build_signs.missing_words(words, texts[lang], lang)
                    assert not lost, f"{key}: until_done: “{words}” is not in the words of {row['files'][lang]}, which does not have {', '.join(lost)}"
                    longest = {'en': 230, 'ja': 120}[lang]
                    assert len(words) <= longest, f'{key}: until_done has {len(words)} characters in {lang}, more than {longest}'
                item['until_done'] = until
            # The top line of the page is the only place that an owner without any sign sees first.
            assert until or 'park-outside' not in row['tags'], f'{key}: the tag park-outside needs until_done, the advice at the top of the page of the car'
            entries[key] = item
            assert 'signs' in row, f'{key}: signs is missing: what a driver can notice and has to do then, or [] if the text says that there is no sign'
            if row['signs']:
                check_form(row['signs'], [build_signs.SIGN], f'{key}: signs')
            build_signs.check(key, row, texts, lights, {variant['code'] for p in profiles if key in p['entry_ids'] for variant in p['variants']})
            signs[key] = [build_signs.for_page(sign, lights) for sign in row['signs']]
    # The checks above reach an entry through the profiles of its cars, and evidence_type puts it into the list of reviewed entries.
    for key, row in index.items():
        assert key in entries or not row.get('evidence_type'), (
            f'{key}: has evidence_type, but no car in data/vehicle-profiles.yaml has it under entry_ids, so the brief and the page of the car would leave it out')
    for workflow in workflows:
        for lang in ('en', 'ja'):
            name = 'README.ja.md' if lang == 'ja' else 'README.md'
            assert (ROOT / 'skills' / workflow['skill'] / name).is_file(), f"{workflow['id']}: skills/{workflow['skill']}/{name} does not exist"
        for questions in (workflow['checks'], workflow.get('electric')):
            assert not questions or len(questions['en']) == len(questions['ja']), f"{workflow['id']}: needs as many questions in Japanese as in English"
    bundle = {'schema_version': 1, 'library_entry_count': len(rows), 'former_ids': cars.get('former_ids') or {}, 'profiles': [bundle_windows(p) for p in profiles],
              'workflows': [{**w, 'guide': guide(w['guide'], w['id'])} if 'guide' in w else w for w in workflows], 'recall_lookups': lookups, 'entries': entries}
    # The list of the checklist tool has the makers in the same order as the list of the pages.
    return {**bundle, 'makers': build_car_pages.car_data(bundle)['makers'], 'signs': {'lights': [light['id'] for light in lights], 'entries': signs}}


def files(data, root=ROOT):
    """{path: text} of the generated files, and {path: None} for one that has to go. _data/page_languages.json is not
    here, because it lists the pages that exist when these files are written."""
    bundle = json.dumps({**data, 'signs': build_car_pages.checklist_signs(data)}, ensure_ascii=False, indent=2) + '\n'
    return {BUNDLE: bundle, **build_car_pages.files(data, root), **build_entry_lists.files(data, root), **build_recall_lookups.files(root), **build_code_pages.files(root)}


def differing(data, root):
    def present(path):
        return path.read_text(encoding='utf-8') if path.is_file() else None
    return {name: text for name, text in files(data, root).items() if present(root / name) != text}


def outdated(data, root=ROOT):
    """The generated files that do not match the data."""
    return [*differing(data, root), *([] if build_page_languages.is_current() else [LANGUAGES])]


def write(data, root=ROOT):
    """Write what is out of date, and return the names."""
    changed = differing(data, root)
    for name, text in changed.items():
        if text is None:
            (root / name).unlink()
        else:
            (root / name).parent.mkdir(parents=True, exist_ok=True)
            (root / name).write_text(text, encoding='utf-8')
    if build_page_languages.is_current():
        return [*changed]
    build_page_languages.write()
    return [*changed, LANGUAGES]


def advice(names):
    """What to do about outdated files, for people who did not know that these files are generated."""
    listed = ', '.join(names[:5]) + (f' and {len(names) - 5} more' if len(names) > 5 else '')
    return (f'These files are made from the data and are out of date: {listed}.\nRun this command and commit all files that it changes:\n\n'
            '    python scripts/build_brief_data.py\n\nIt needs Python 3 with PyYAML (pip install pyyaml). Do not edit these files by hand.')


def annotate(problem):
    """In GitHub Actions, also show a problem on the page of the pull request, where nobody has to open the log."""
    if os.environ.get('GITHUB_ACTIONS') == 'true':
        print('::error::' + problem.replace('%', '%25').replace('\r', '%0D').replace('\n', '%0A'))


def stop(problem):
    annotate(problem)
    raise SystemExit(problem)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--check', action='store_true', help='fail when a committed file is out of date, instead of writing it')
    args = parser.parse_args()
    try:
        data = build()
        names = outdated(data) if args.check else write(data)
    except (AssertionError, ValueError, FileNotFoundError) as error:  # these messages name the place
        stop(f'There is a mistake in the data: {error}')
    if args.check and names:
        stop(advice(names))
    result = 'All generated files are up to date.' if args.check else f"Changed {', '.join(names)}." if names else 'Nothing had to change.'
    print(f"OK: {len(data['profiles'])} vehicle profiles, {len(data['entries'])} reviewed references, {len(data['workflows'])} workflows. {result}")


if __name__ == '__main__':
    main()
