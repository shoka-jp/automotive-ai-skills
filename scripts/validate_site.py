#!/usr/bin/env python3
"""Check the built Pages site, including issues invisible in Markdown source.

Run after actions/jekyll-build-pages: python3 scripts/validate_site.py _site
Uses only the standard library; does not depend on external network responses.
"""

import hashlib
import json
import re
import sys
from collections import Counter
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urljoin, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://shoka-jp.github.io'
BASE = '/automotive-ai-skills/'


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.lang = ''
        self.title = ''
        self.meta = {}
        self.canonicals = []
        self.alternates = {}
        self.hrefs = []
        self.ids = set()
        self.menu = []
        self.in_menu = False
        self.structured = []
        self.in_title = False
        self.in_json = False
        self.json_text = ''
        self.source = source
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'):
            self.ids.add(a['id'])
        if tag == 'a' and a.get('name'):
            self.ids.add(a['name'])
        if tag == 'nav' and a.get('class') == 'shell-nav':
            self.in_menu = True
        if tag == 'a' and self.in_menu:
            self.menu.append((a.get('href', ''), a.get('hreflang')))
        if tag == 'html':
            self.lang = a.get('lang', '')
        if tag == 'title':
            self.in_title = True
        if tag == 'meta':
            self.meta[a.get('name', a.get('property'))] = a.get('content', '')
        if tag in ('a', 'link') and a.get('href'):
            self.hrefs.append(a['href'])
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonicals.append(a.get('href', ''))
        if tag == 'link' and a.get('rel') == 'alternate' and a.get('hreflang'):
            self.alternates[a['hreflang']] = a.get('href', '')
        if tag == 'script' and a.get('type') == 'application/ld+json':
            self.in_json = True
            self.json_text = ''

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.in_json:
            self.json_text += data

    def handle_endtag(self, tag):
        if tag == 'nav':
            self.in_menu = False
        if tag == 'title':
            self.in_title = False
        if tag == 'script' and self.in_json:
            self.structured.append(json.loads(self.json_text))
            self.in_json = False


def links_without_market(page):
    """A link that opens the vehicle brief with a car has to name the market too: without it the checklist is empty."""
    queries = [(href, parse_qs(urlsplit(href).query)) for href in page.hrefs if 'tools/vehicle-brief' in href]
    return [href for href, query in queries if 'vehicle' in query and 'market' not in query]


NAMES = {'English': 'en', '日本語': 'ja', 'Español': 'es'}


def language_problems(path, source):
    """The line with the other languages under a title is for GitHub. _layouts/default.html takes it out if the bar at the top has all
    of its links, so a line that is still there has one that the bar lacks."""
    bar = re.findall(r'href="([^"]*)" hreflang="(\w+)"', source.partition('class="doc-langs"')[2].partition('</div>')[0])
    problems = []
    for table in re.findall(r'<table>(.*?)</table>', source, re.S):
        cells = {re.sub(r'<[^>]+>', '', cell).strip(): re.findall(r'href="([^"]*)"', cell) for cell in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', table, re.S)}
        if cells and set(cells) <= set(NAMES):
            known = {link for url, _ in bar for link in (url, url + 'README.html')}
            lacks = [f'{name} ({link})' for name, links in cells.items() for link in links if link not in known]
            problems.append(f"{path}: the line with the other languages is still under the title, because the bar at the top lacks {', '.join(lacks)}; see scripts/build_page_languages.py"
                            if lacks else f'{path}: the line with the other languages has to be the first table of the page; the bar at the top has all of its links')
    return problems


def question_problems(path, source):
    """On the entries and the skills, all boxes of plain text are example questions for an AI, right below the one line that
    _layouts/default.html puts there. A command or a template with the same tag would get this line too."""
    if not path.startswith(('data/known-issues/', 'skills/')):
        return []
    box, problems = '<div class="language-text highlighter-rouge">', []
    before, line, after = source.partition('<p class="ask-ai">')
    below = re.match(rf'[^<]*</p>\s*((?:{re.escape(box)}.*?</pre></div></div>\s*)*)', after, re.S)
    boxes, called = source.count(box), below.group(1).count(box) if line and below else 0
    if boxes != called:
        problems.append(f'{path}: {boxes - called} of {boxes} text boxes do not stand right below the line "Example question for an AI"; '
                        'give a box that is no question another tag than text')
    if line and re.search(r'[:：]\s*</p>\s*$', before):
        problems.append(f'{path}: another line introduces the example question too; _layouts/default.html already does')
    return problems


def plain_text(source):
    return ' '.join(unescape(re.sub(r'<[^>]+>', '', source)).split())


def sign_problem(page, car, entries, lang, checklist):
    """The first thing that is missing where the page of a car lists its signs. A template that asks for a wrong field leaves an empty
    heading behind and no error. The search goes on behind each find, so it also sees the order: the names of the signs, then what
    to do now, and only then the notices with their codes. checklist: the address of the checklist for a symptom of this car, to which
    one link below the signs leads."""
    section = re.search(r'<section [^>]*id="signs".*?</section>', page.source, re.S)
    if not section:
        return 'the section of the signs is missing'
    text, place = plain_text(section[0]).lower(), 0
    for block in car['signs']:
        sign = entries[block[0]['entry']]['signs'][block[0]['sign']][lang]
        notices = [word for item in block for word in (*item['numbers'], *(code for row in item['rows'] for code in row['codes']))]
        for words in [*(name['name'] for name in sign['names']), sign['now'], *notices]:
            place = text.find(' '.join(words.split()).lower(), place) + 1
            if not place:
                return f'the section of the signs lacks {words}, or has it in the wrong place'
        for item in block:
            if 'elsewhere' not in item and f'href="#{item["entry"]}"' not in section[0]:
                return f'the section of the signs has no link to {item["entry"]}'
    below = section[0].replace('&amp;', '&').partition(f'href="{checklist}"')
    if page.hrefs.count(checklist) != bool(car['signs']) or bool(below[1]) != bool(car['signs']) or '<h3' in below[2]:
        return 'one link to the checklist for a symptom has to stand below the signs, and none where there is no sign'
    top = plain_text(page.source.partition('<a href="#signs">')[2].partition('</a>')[0]).lower()
    if car['signs'] and ' '.join(car['line'][lang].split()).lower() not in top:
        return 'the line at the top does not name the signs'
    if top and not car['signs']:
        return 'a line at the top leads to signs that the car does not have'
    return None


def car_problems(pages, data):
    """Each car in _data/cars.json has a complete page in both languages, and the lists and its entries lead there."""
    problems = []

    def need(path, what, found):
        if not found:
            problems.append(f'{path}: {what}')

    for lang, suffix, lists in (('en', '', ('index.html', 'cars/index.html')), ('ja', '.ja', ('cars/README.ja.html',))):
        for key, car in data['cars'].items():
            path = f'cars/{key}{suffix}.html'
            page = pages.get(path)
            if page is None:
                problems.append(f'{path}: was not built')
                continue
            entries = {item['entry']: data['entries'][item['entry']][lang]['url'].lstrip('/') for item in car['items']}
            for entry, url in entries.items():
                need(path, f'no link to the entry {entry}', BASE + url in page.hrefs)
            for number in (notice['id'] for item in car['items'] for group in item['groups'] for notice in group['notices']):
                need(path, f'notice {number} is missing', number in page.source)
            for code in (code for row in car['codes'] for code in row['codes']):
                need(path, f'no link to the official list for {code}', data['official'] + code in page.hrefs)
            builder, codes = f'{BASE}tools/vehicle-brief{suffix}.html?vehicle={key}&task=buy&market=Japan', {code for row in car['codes'] for code in row['codes']}
            need(path, 'no link to the builder with this car', builder in page.hrefs)
            chosen, own = {href for href in page.hrefs if '#code=' in href}, {f'{builder}#code={code}' for code in codes} if len(codes) > 1 else set()
            need(path, 'the links to the builder for one model code differ from the codes of the car', chosen == own)
            signs = sign_problem(page, car, data['entries'], lang, builder.replace('task=buy', 'task=symptom'))
            need(path, signs, not signs)
            for source in (*lists, *entries.values()):  # the lists in cars/ have the whole address, because GitHub shows them too
                need(source, f'no link to {path}', source in pages and not {BASE + path, ORIGIN + BASE + path}.isdisjoint(pages[source].hrefs))
    return problems


def reading_code_problems(root, copied):
    """The pages that read a car get every file of the copy from obd2-mcp as it was made (scripts/copy_obd2_mcp.py). A file that is
    missing or changed there would leave them without any function, or with another one than obd2-mcp has tested."""
    problems, folder = [], f"assets/obd2-mcp/{copied['folder']}"
    for name, checksum in copied['files'].items():
        path = root / folder / name
        if not path.is_file():
            problems.append(f'{folder}/{name}: was not published')
        elif hashlib.sha256(path.read_bytes()).hexdigest() != checksum:
            problems.append(f'{folder}/{name}: differs from the copy in _data/obd2_mcp.json')
    return problems


def addresses_outside_the_pages(root=ROOT):
    """(file, address) for each address of our own site in the Markdown files that are no pages themselves (see "exclude" in
    _config.yml). An AI that has a skill on its own opens the ones in SKILL.md."""
    address = re.compile(re.escape(ORIGIN + BASE) + r'[^\s<>()"`]*')
    files = [root / 'CHANGELOG.md', *sorted(root.glob('skills/*/SKILL.md'))]
    return [(path.relative_to(root).as_posix(), url) for path in files for url in address.findall(path.read_text(encoding='utf-8'))]


def check_site(root):
    errors = []
    pages = {}

    def fail(path, message):
        errors.append(f'{path}: {message}')

    def local_path(url):
        parsed = urlsplit(url)
        if parsed.netloc != urlsplit(ORIGIN).netloc or not parsed.path.startswith(BASE):
            return None
        relative = unquote(parsed.path[len(BASE):])
        if not relative or relative.endswith('/'):
            relative += 'index.html'
        return relative

    def check_link(path, href, url):
        target = local_path(url)
        if target is None:
            return
        if not (root / target).is_file():
            fail(path, f'broken built link: {href}')
        elif target in pages:
            fragment = unquote(urlsplit(url).fragment)
            if fragment.startswith('code=') and target.startswith('tools/vehicle-brief'):
                return  # a value for the checklist and no place on the page; car_problems compares it with the codes of the car
            if fragment and fragment not in pages[target].ids:
                fail(path, f'missing anchor: {href}')

    for path in sorted(root.rglob('*.html')):
        relative = path.relative_to(root).as_posix()
        try:
            pages[relative] = Page(path.read_text(encoding='utf-8'))
        except (ValueError, UnicodeError) as exc:
            fail(relative, f'HTML or JSON-LD parse error: {exc}')
    if not pages or 'index.html' not in pages:
        return ['No built home page found; run Jekyll first.']

    for path, page in pages.items():
        public = ORIGIN + BASE + (path[:-10] if path.endswith('index.html') else path)
        expected = 'ja' if '.ja.html' in path or '/ja/' in path else 'es' if '.es.html' in path else 'en'
        if page.lang != expected:
            fail(path, f'expected html lang={expected}, got {page.lang}')
        if not page.meta.get('og:locale', '').startswith(expected):
            fail(path, f'og:locale does not match {expected}')
        if not page.title.strip() or not page.meta.get('description', '').strip():
            fail(path, 'missing title or description')
        if len(page.canonicals) != 1 or not page.canonicals[0].startswith(ORIGIN + BASE):
            fail(path, 'expected one absolute project canonical URL')
        else:
            target = local_path(page.canonicals[0])
            if target not in pages:
                fail(path, f'canonical target is missing: {target}')
        for href in page.hrefs:
            check_link(path, href, urljoin(public, href))
        errors.extend(question_problems(path, page.source))
        errors.extend(language_problems(path, page.source))
        for href in links_without_market(page):
            fail(path, f'link opens the vehicle brief with a car, but without market=Japan: {href}')
        for href, lang in page.menu:
            target = pages.get(local_path(urljoin(public, href)))
            if target and target.lang != (lang or page.lang):
                fail(path, f'menu link leads to a {target.lang} page without saying so: {href}')
        for lang, url in page.alternates.items():
            target = pages.get(local_path(url))
            if not target:
                fail(path, f'missing alternate: {url}')
            elif lang != 'x-default':
                if target.lang != lang:
                    fail(path, f'alternate {lang} points to a {target.lang} page')
                if page.canonicals and target.alternates.get(page.lang) != page.canonicals[0]:
                    fail(path, f'alternate is not reciprocal: {url}')

    for path, url in addresses_outside_the_pages():
        check_link(path, url, url)

    # Multiple reachable URLs may deliberately share a directory canonical.
    # Count one description per canonical page, not compatibility aliases.
    snippets = [p.meta.get('description') for path, p in pages.items()
                if path.startswith(('skills/', 'examples/', 'data/known-issues/', 'cars/', 'docs/', 'integrations/', 'tools/', 'CONTRIBUTING'))
                and not path.endswith('/README.html')
                and 'noindex' not in p.meta.get('robots', '')]
    everywhere = Counter(p.meta.get('description') for path, p in pages.items() if not path.endswith('/README.html'))
    for description in dict.fromkeys(snippets):
        count = everywhere[description]
        if count > 1:
            fail('search results', f'{count} pages share one description: {description}')
    for required, what in (('docs/try-obd2-mcp.html', 'demo guide'), ('docs/try-obd2-mcp.ja.html', 'demo guide'), ('docs/try-obd2-mcp.es.html', 'demo guide'),
                           ('tools/obd2-reader.html', 'page that reads a car'), ('tools/obd2-reader.ja.html', 'page that reads a car')):
        if required not in pages:
            fail(required, f'{what} was not built')
    errors.extend(reading_code_problems(root, json.loads((ROOT / '_data/obd2_mcp.json').read_text(encoding='utf-8'))))
    errors.extend(car_problems(pages, json.loads((ROOT / '_data/cars.json').read_text(encoding='utf-8'))))
    for path in root.rglob('SKILL.*'):
        fail(path.relative_to(root).as_posix(), 'must not be published (see "exclude" in _config.yml)')
    home = pages['index.html']
    if 'location.replace' in home.source or 'navigator.language' in home.source:
        fail('index.html', 'forced language routing has returned')
    if not any(x.get('@type') == 'SoftwareSourceCode' for x in home.structured):
        fail('index.html', 'missing source-code metadata')
    try:
        sitemap = ElementTree.parse(root / 'sitemap.xml')
        locations = [e.text for e in sitemap.findall('.//{*}loc')]
        for url in locations:
            target = pages.get(local_path(url))
            if target is None:
                fail('sitemap.xml', f'URL is not a built HTML page: {url}')
            elif target.canonicals != [url] or 'noindex' in target.meta.get('robots', ''):
                fail('sitemap.xml', f'noncanonical or noindex page listed: {url}')
    except (OSError, ElementTree.ParseError) as exc:
        fail('sitemap.xml', str(exc))
    print(f'Checked {len(pages)} HTML pages and {len(snippets)} descriptions.')
    return errors


if __name__ == '__main__':
    errors = check_site(Path(sys.argv[1] if len(sys.argv) > 1 else '_site'))
    if errors:
        print('\n'.join(errors))
        sys.exit(1)
    print('OK: built-site metadata, language alternates, sitemap and internal links.')
