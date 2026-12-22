#!/usr/bin/env python3
"""Build what the site makes of the reviewed entries and profiles: the bundle for the browser and the CLI
(assets/data/vehicle-brief.json) and the pages of the cars (scripts/build_car_pages.py)."""
import argparse
import datetime
import json
import re
from pathlib import Path

import yaml

import build_recall_lookups
import build_car_pages
import build_page_languages

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'assets/data/vehicle-brief.json'


def section(text, heading):
    match = re.search(r'^## ' + re.escape(heading) + r'\n(.*?)(?=^## |\Z)', text, re.M | re.S)
    if not match:
        raise ValueError(f'Missing section: {heading}')
    return match.group(1).strip()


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
    rows = yaml.safe_load((ROOT / 'data/known-issues/index.yaml').read_text())['entries']
    index = {r['id']: r for r in rows}
    cars = yaml.safe_load((ROOT / 'data/vehicle-profiles.yaml').read_text())
    profiles = cars['profiles']
    workflows = yaml.safe_load((ROOT / 'data/brief-workflows.yaml').read_text())['workflows']
    entries = {}
    for profile in profiles:
        assert profile['market'] == 'Japan'
        for variant in profile['variants']:
            assert len(variant['years']) == 2 and variant['years'][0] <= variant['years'][1]
        check_entry_windows(profile, index)
        for key in profile['entry_ids']:
            row = index[key]
            assert row.get('source_urls') and row.get('last_verified'), f'{key}: needs reviewed sources'
            assert all(url.startswith('https://') for url in row['source_urls']), key
            datetime.date.fromisoformat(row['last_verified'])
            assert row.get('evidence_type') in ('recall', 'improvement_measure', 'service_campaign', 'warranty_extension', 'manufacturer_specification')
            assert row.get('markets') == ['Japan']
            item = {k: row[k] for k in ('id', 'severity', 'evidence_type', 'campaign_ids', 'source_urls', 'last_verified')}
            # scripts/validate_repo.py compares these dates with the texts and the stored facts of the sources.
            item['filed'] = {str(number): str(date) for number, date in (row.get('filed') or {}).items()}
            assert set(item['filed']) == set(notice_numbers(row)), f'{key}: filed needs the filing date of each notice'
            item['localized'] = {}
            for lang, scope, issue, buyer in [('en', 'Scope', 'The issue', 'Buyer checklist'),
                                            ('ja', '対象範囲', '問題の内容', '購入検討者向けチェックリスト')]:
                path = ROOT / 'data/known-issues' / row['files'][lang]
                content = path.read_text()
                for url in row['source_urls']:
                    assert '](' + url + ')' in content, f'{path}: missing source {url}'
                # Only the checklist bullets, not the embedded example prompt.
                checks = [line[2:] for line in section(content, buyer).splitlines() if line.startswith('- ')]
                assert checks, path
                item['localized'][lang] = {
                    'title': content.splitlines()[0].removeprefix('# '),
                    'path': 'data/known-issues/' + row['files'][lang].removesuffix('.md') + '.html',
                    'scope': section(content, scope), 'issue': section(content, issue), 'checks': checks,
                }
            entries[key] = item
    for workflow in workflows:
        for lang in ('en', 'ja'):
            name = 'README.ja.md' if lang == 'ja' else 'README.md'
            assert (ROOT / 'skills' / workflow['skill'] / name).is_file()
            checks = workflow.get('checks', {}).get(lang)
            assert isinstance(checks, list) and checks, f"{workflow['id']}/{lang}: needs checklist questions"
            assert all(isinstance(check, str) and check.strip() for check in checks)
        assert len(workflow['checks']['en']) == len(workflow['checks']['ja']), workflow['id']
    return {'schema_version': 1, 'library_entry_count': len(rows), 'former_ids': cars.get('former_ids') or {}, 'profiles': [bundle_windows(p) for p in profiles],
            'workflows': workflows, 'recall_lookups': build_recall_lookups.load(), 'entries': entries}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Fail when the committed bundle is stale')
    args = parser.parse_args()
    data = build()
    output = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
    if args.check:
        if not OUTPUT.is_file() or OUTPUT.read_text() != output or build_car_pages.outdated(data):
            raise SystemExit('Stale brief data: run python scripts/build_brief_data.py')
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_text(output)
        if build_car_pages.write(data):  # a page was added or removed
            build_page_languages.write()
    print(f"OK: {len(data['profiles'])} vehicle profiles, {len(data['entries'])} reviewed references, "
          f"{len(data['workflows'])} workflows; bundle and car pages {'checked' if args.check else 'written'}.")


if __name__ == '__main__':
    main()
