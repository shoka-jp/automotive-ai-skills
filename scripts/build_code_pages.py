"""The page of each group of trouble codes: codes/<id>.md and .ja.md. scripts/build_brief_data.py writes them.

Whoever types "P0420" into a search engine finds a page with this number in its title, and lands on the explanation instead of a form. The files
have only front matter; _layouts/code.html prints the words of _data/trouble_codes.yml, the same as on the page where one types a code.
"""
import json
import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
WORDS = '_data/trouble_codes.yml'
FOLDER = 'codes'
SAYS = {
    'en': {'and': ', ', 'colon': ': ', 'space': ' ', 'title': '{heading}. May I drive, and what to ask', 'more': ' and others',
           'description': '{numbers}: {noticed} When not to drive, what to look at for nothing, usual causes, and what to ask the workshop.',
           # Every code of the group is by itself a reason not to drive. A search engine shows only the beginning, so that comes first.
           'never': 'With {numbers}, do not drive, and call the road service. {noticed} Usual causes, and what to ask the workshop.'},
    'ja': {'and': '・', 'colon': '：', 'space': '', 'title': '{heading}。乗ってよいか、工場で聞くこと', 'more': 'など',
           'description': '{numbers}。{noticed}運転してはいけないとき、お金をかけずに見られる所、よくある原因、整備工場で聞くことが分かります。',
           'never': '{numbers}のときは、運転しないで、ロードサービスを呼んでください。{noticed}よくある原因と、整備工場で聞くことが分かります。'},
}


def expand(codes):
    """P0300-P0303 P0316: every single code, as expand() in assets/js/trouble-codes-core.js."""
    found = []
    for part in codes.split():
        first, _, last = part.partition('-')
        if not last:
            found.append(first)
            continue
        assert re.fullmatch(r'[PU]\d{4}-[PU]\d{4}', part) and first[0] == last[0] and first < last, f'{part}: no range'
        found += [f'{first[0]}{number:04}' for number in range(int(first[1:]), int(last[1:]) + 1)]
    return found


def pages(groups):
    """{file: front matter}. "known" names the codes of a group that people look for most; without it these are the first two."""
    files = {}
    for group in groups:
        codes = expand(group['codes'])
        known = group['known'].split() if 'known' in group else codes[:2]
        assert 1 <= len(known) <= 3 and set(known) <= set(codes), f"{group['id']}: known has to name one to three codes of the group"
        for lang, suffix in (('en', ''), ('ja', '.ja')):
            say = SAYS[lang]
            numbers = say['and'].join(known) + (say['more'] if len(codes) > len(known) else '')
            heading = f"{numbers}{say['colon']}{group['name'][lang]}"
            files[f"{FOLDER}/{group['id']}{suffix}.md"] = {
                'layout': 'code', 'group': group['id'], 'heading': heading, 'title': say['title'].format(heading=heading),
                'description': say['never' if group.get('halt') == group['codes'] else 'description'].format(numbers=numbers, noticed=group['noticed'][lang]), 'numbers': codes}
    return {name: '\n'.join(['---', '# Made by scripts/build_brief_data.py. Do not edit.',
                             *(f'{key}: {json.dumps(value, ensure_ascii=False)}' for key, value in values.items()), '---', ''])
            for name, values in files.items()}


def files(root=ROOT):
    """{path: text} of the pages. A page whose group is gone stops the builder: somebody has its address."""
    made = pages(yaml.safe_load((root / WORDS).read_text(encoding='utf-8'))['groups'])
    left = {path.relative_to(root).as_posix() for path in (root / FOLDER).glob('*.md')} - set(made)
    assert not left, f"{', '.join(sorted(left))}: people and search engines have this address, so keep the id of the group"
    return made
