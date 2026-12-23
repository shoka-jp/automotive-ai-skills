#!/usr/bin/env python3
"""Write every file that is made from the entries, data/known-issues/index.yaml and the vehicle profiles:

- assets/data/vehicle-brief.json, the bundle for the browser and the CLI
- the page of each car: cars/ and _data/cars.json (scripts/build_car_pages.py)
- the tables by maker in data/known-issues/README.md and README.ja.md, and the numbers on the quality pages
  (scripts/build_entry_lists.py)
- the table of the makers' recall lookups in docs/recall-lookups*.md (scripts/build_recall_lookups.py)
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
import build_entry_lists
import build_page_languages
import build_recall_lookups

ROOT = Path(__file__).resolve().parents[1]
BUNDLE = 'assets/data/vehicle-brief.json'
LANGUAGES = '_data/page_languages.json'
KINDS = ('recall', 'improvement_measure', 'service_campaign', 'warranty_extension', 'manufacturer_specification')


def read_yaml(path):
    try:
        return yaml.safe_load(path.read_text(encoding='utf-8'))
    except yaml.YAMLError as error:
        raise ValueError(f'{path.name}: {error}') from None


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
            assert isinstance(rows, dict) and sorted(map(str, rows)) == sorted(numbers), (
                f"{pid}/{key}: entry_windows needs the windows of each notice ({', '.join(numbers)}), and [] for one without a row for this car")
            rows = [row for own in rows.values() for row in own]
        elif rows is None:
            continue
        assert isinstance(rows, list), f'{pid}/{key}: needs a list of windows, because it has no more than one notice'
        assert rows, f'{pid}/{key}: needs at least one window'
        for row in rows:
            assert set(row) == {'code', 'years'}, f'{pid}/{key}: a window has code and years only'
            assert row['years'][0] <= row['years'][1], f'{pid}/{key}: {row}'
            assert any(inside(row, variant) for variant in profile['variants']), f'{pid}/{key}: {row} is outside the profile variants'
        windows[key] = rows

    def applies(key, code, year):
        rows = windows.get(key)
        return not rows or any(r['code'] == code and r['years'][0] <= year <= r['years'][1] for r in rows)

    for variant in profile['variants']:
        for year in range(variant['years'][0], variant['years'][1] + 1):
            assert any(applies(key, variant['code'], year) for key in profile['entry_ids']), \
                f"{pid}: no reference applies to {variant['code']} {year}"


def bundle_windows(profile):
    """In the bundle entry_windows stays a plain list for every reference, as its readers know it.
    For a reference with several notices this list covers all of them, and notice_windows has the
    windows of each number."""
    windows, notices = {}, {}
    for key, rows in (profile.get('entry_windows') or {}).items():
        if isinstance(rows, dict):
            notices[key] = {str(number): own for number, own in rows.items()}
            every = [row for own in rows.values() for row in own]
            rows = []
            for row in sorted(every, key=lambda r: r['years'][0] - r['years'][1]):  # the longest first
                if not any(inside(row, longer) for longer in rows):
                    rows.append(row)
        windows[key] = rows
    return {**profile, **({'entry_windows': windows} if windows else {}), **({'notice_windows': notices} if notices else {})}


def build():
    rows = read_yaml(ROOT / 'data/known-issues/index.yaml')['entries']
    index = {r['id']: r for r in rows}
    cars = read_yaml(ROOT / 'data/vehicle-profiles.yaml')
    profiles = cars['profiles']
    workflows = read_yaml(ROOT / 'data/brief-workflows.yaml')['workflows']
    lookups = build_recall_lookups.load()
    problems = build_recall_lookups.problems(lookups, profiles)
    assert not problems, '_data/recall_lookups.yml: ' + '; '.join(problems)
    entries = {}
    for profile in profiles:
        pid = profile['id']
        assert profile['market'] == 'Japan', f"{pid}: market is Japan, not {profile['market']}"
        for variant in profile['variants']:
            years = variant['years']
            assert len(years) == 2 and years[0] <= years[1], f"{pid}: years of {variant['code']} has the first and the last build year, not {years}"
        for key in profile['entry_ids']:
            assert key in index, f'{pid}: entry_ids names {key}, which is not in data/known-issues/index.yaml'
        check_entry_windows(profile, index)
        for key in profile['entry_ids']:
            row = index[key]
            assert row.get('source_urls') and row.get('last_verified'), f'{key}: needs reviewed sources'
            for url in row['source_urls']:
                assert url.startswith('https://'), f'{key}: source_urls start with https://, not {url}'
            # YAML reads 2026-12-01 without quotes as a date.
            verified = str(row['last_verified'])
            assert is_date(verified), f'{key}: last_verified is a date like 2026-12-01, not {verified}'
            assert row.get('evidence_type') in KINDS, f"{key}: evidence_type is one of {', '.join(KINDS)}, not {row.get('evidence_type')}"
            assert row.get('markets') == ['Japan'], f"{key}: markets is [Japan], not {row.get('markets')}"
            item = {'id': key, 'severity': row['severity'], 'evidence_type': row['evidence_type'], 'campaign_ids': notice_numbers(row),
                    'source_urls': row['source_urls'], 'last_verified': verified}
            # scripts/validate_repo.py compares these dates with the texts and the stored facts of the sources.
            item['filed'] = {str(number): str(date) for number, date in (row.get('filed') or {}).items()}
            assert set(item['filed']) == set(notice_numbers(row)), f'{key}: filed needs the filing date of each notice'
            item['localized'] = {}
            for lang, scope, issue, buyer in [('en', 'Scope', 'The issue', 'Buyer checklist'),
                                            ('ja', '対象範囲', '問題の内容', '購入検討者向けチェックリスト')]:
                path = ROOT / 'data/known-issues' / row['files'][lang]
                content = path.read_text(encoding='utf-8')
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
            entries[key] = item
    for workflow in workflows:
        for lang in ('en', 'ja'):
            name = 'README.ja.md' if lang == 'ja' else 'README.md'
            assert (ROOT / 'skills' / workflow['skill'] / name).is_file(), f"{workflow['id']}: skills/{workflow['skill']}/{name} does not exist"
            checks = workflow.get('checks', {}).get(lang)
            assert isinstance(checks, list) and checks, f"{workflow['id']}/{lang}: needs checklist questions"
            assert all(isinstance(check, str) and check.strip() for check in checks), f"{workflow['id']}/{lang}: a question is empty"
        assert len(workflow['checks']['en']) == len(workflow['checks']['ja']), f"{workflow['id']}: needs as many questions in Japanese as in English"
    return {'schema_version': 1, 'library_entry_count': len(rows), 'former_ids': cars.get('former_ids') or {}, 'profiles': [bundle_windows(p) for p in profiles],
            'workflows': workflows, 'recall_lookups': lookups, 'entries': entries}


def files(data, root=ROOT):
    """{path: text} of the generated files, and {path: None} for one that has to go. _data/page_languages.json is not
    here, because it lists the pages that exist when these files are written."""
    bundle = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
    return {BUNDLE: bundle, **build_car_pages.files(data, root), **build_entry_lists.files(data, root), **build_recall_lookups.files(root)}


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
