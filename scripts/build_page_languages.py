#!/usr/bin/env python3
"""Write _data/page_languages.json: the language versions of every Markdown page.

scripts/build_brief_data.py runs this too, and validate_repo.py checks the result in CI. Only this file:

    python3 scripts/build_page_languages.py           # after adding, renaming or removing a page
    python3 scripts/build_page_languages.py --check

_layouts/default.html reads this file for the hreflang links and the EN/JA/ES
switch. It must not search site.pages for the other languages instead: Jekyll 3
works out a page's front matter defaults again every time Liquid reads that page,
and one such search per page made the site build grow from 45 seconds to an hour.
"""
import argparse
import json
import subprocess
import sys
from fnmatch import fnmatch
from pathlib import Path, PurePosixPath

import yaml

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / '_data/page_languages.json'
LANGUAGES = {'.ja': 'ja', '.es': 'es'}
# The Japanese index of the documentation has a folder of its own. The menus (_data/menu.yml) lead to it like to the other two.
SAME_PAGE = {'docs/ja/README': 'docs/README'}


def published(name: str, exclude: list[str]) -> bool:
    """Whether Jekyll turns this Markdown file into a page (see `exclude` in _config.yml)."""
    if any(part.startswith(('.', '_')) for part in name.split('/')):
        return False
    return not any(name == rule or name.startswith(rule.rstrip('/') + '/') or fnmatch(name, rule) for rule in exclude)


def markdown_pages() -> list[str]:
    exclude = yaml.safe_load((ROOT / '_config.yml').read_text(encoding='utf-8'))['exclude']
    listed = subprocess.run(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z', '*.md'],
                            cwd=ROOT, check=True, capture_output=True, text=True, encoding='utf-8').stdout
    return sorted(name for name in set(listed.split('\0')) if name and (ROOT / name).is_file() and published(name, exclude))


def page_languages(names: list[str]) -> dict[str, dict[str, str]]:
    """{page without language and extension: {language: URL path}}. A folder's README.md is
    served at the folder itself, the URL that its canonical link names."""
    pages = {}
    for name in names:
        path = PurePosixPath(name)
        stem = path.with_suffix('')
        lang = LANGUAGES.get(stem.suffix) or ('ja' if 'ja' in path.parent.parts else 'en')
        key = stem.with_suffix('') if stem.suffix in LANGUAGES else stem
        folder = '/' if path.parent == PurePosixPath('.') else f'/{path.parent}/'
        url = folder if path.name == 'README.md' else f'{folder}{stem.name}.html'
        pages.setdefault(key.as_posix(), {})[lang] = url
    for key, other in SAME_PAGE.items():
        if key in pages and other in pages:
            pages[key] = pages[other] = {**pages[other], **pages[key]}
    return pages


def render() -> str:
    pages = page_languages(markdown_pages())
    rows = [f' {json.dumps(key)}: {json.dumps(dict(sorted(urls.items())))}' for key, urls in sorted(pages.items())]
    return '{\n' + ',\n'.join(rows) + '\n}\n'


def is_current() -> bool:
    return OUTPUT.is_file() and OUTPUT.read_text(encoding='utf-8') == render()


def write() -> None:
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(render(), encoding='utf-8')
    print(f'Wrote {OUTPUT.relative_to(ROOT)}.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--check', action='store_true', help='fail if the file is out of date instead of writing it')
    if parser.parse_args().check:
        if not is_current():
            sys.exit('_data/page_languages.json is out of date; run python3 scripts/build_page_languages.py')
        print('OK: _data/page_languages.json is up to date.')
    else:
        write()
