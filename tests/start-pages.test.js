// "What brings you here?" on the start pages: README.md and README.ja.md, which are start pages on GitHub and on the site, and index.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const site = 'https://shoka-jp.github.io/automotive-ai-skills/';
/** The file behind a link, for every spelling: a file in the repository, a page of the site or a Liquid address. A part of the same page stays as it is. */
const file = href => href.replace(site, '').replace(/^\.\//, '').replace(/\{\{ '\/(.*?)' \| relative_url \}\}/, '$1').replace(/^docs\/(.*)\.html/, 'docs/$1.md');
/** The same place in both languages. */
const place = href => file(href).replace(/^#(?:skills|スキル一覧)$/, 'skills').replace(/(?:\.ja)?\.(?:md|html)/, '');
const line = ([, title, href, below]) => ({ to: place(href), title, below, href });
/** The list of a README, in its order. It has to be the first part of the page. */
const inReadme = (path, heading) => {
  const [first] = read(path).split('\n## ').slice(1);
  assert.ok(first.startsWith(`${heading}\n`), `${path}: the list by situation is not the first part`);
  return first.split('\n').filter(text => text.startsWith('- ')).map(text => line(/^- \[\*\*(.+?)\*\*\]\((\S+)\)<br>(.+)$/.exec(text) ?? assert.fail(`${path}: ${text}`)));
};
const en = inReadme('README.md', 'What brings you here?'), ja = inReadme('README.ja.md', '困りごとから選ぶ');
const [, section] = /<section id="situations"[^>]*>([\s\S]*?)<\/section>/.exec(read('index.html'));
const landing = [...section.matchAll(/<a class="skill-card" href="([^"]+)"><h3>(.+?)<\/h3><p>(.+?)<\/p><\/a>/g)].map(([, href, title, below]) => line([, title, href, below]));

test('the English list is the same on GitHub and on the landing page, where it stands before everything else', () => {
  const said = list => list.map(({ to, title, below }) => [to, title, below]);
  assert.ok(en.length <= 10, 'at most ten lines');
  assert.equal(section.split('class="skill-card"').length - 1, landing.length, 'a card that this test cannot read');
  assert.deepEqual(said(landing), said(en));
  const page = read('index.html'), sections = [...page.matchAll(/<section id="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(sections[0], 'situations');
  assert.match(section, /<h2 id="situations-title">What brings you here\?<\/h2>.*href="\{\{ '\/README\.ja\.html' \| relative_url \}\}#困りごとから選ぶ"/);
});
test('above the list stand only what this is for, the danger line and the two buttons', () => {
  // Somebody with a light on finds the list on the first or second screen of a small phone. What the project is comes below it.
  for (const [path, cases] of [['README.md', /warning light, a trouble code, an estimate, a used car/], ['README.ja.md', /警告灯、故障コード、見積もり、中古車/]]) {
    const [above, first] = read(path).split('\n## ');
    assert.match(above, cases, path);
    const parts = above.trim().split(/\n\n+/);
    assert.equal(parts.length, 6, `${path}: logo, title, sentence, danger line, buttons, languages`);
    assert.match(first, /MIT|スキル一覧|skills/, `${path}: what this is follows the list`);
  }
  const hero = read('index.html').split('id="situations"')[0];
  assert.match(hero, /warning light, a trouble code, an estimate, a used car/);
  assert.match(hero, /警告灯、故障コード、見積もり、中古車/);
  assert.doesNotMatch(hero, /spec-plate|class="caution"|shields\.io/);
});
test('readers outside Japan are told what works for them, and only pages that do are named', () => {
  const [outside] = read('README.md').split('\n').filter(text => text.startsWith('**Outside Japan?**')), card = /<p><strong>Outside Japan\?<\/strong>(.*?)<\/p>/.exec(section)[1];
  const links = [...outside.matchAll(/\]\((\S+?)\)/g)].map(([, href]) => place(href).split('?')[0]), onSite = [...card.matchAll(/href="([^"]+)"/g)].map(([, href]) => place(href.replace(/(\}\})\?.*$/, '$1').replace(/^(.*\}\})(#.*)$/, (_, page, part) => `${file(page)}${part}`)).split('?')[0]);
  assert.deepEqual(links, ['tools/trouble-codes#inspection', 'tools/trouble-codes', 'tools/obd2-reader', 'tools/vehicle-brief', 'skills', 'https://www.nhtsa.gov/recalls']);
  assert.deepEqual(onSite, links);
  const plain = text => text.split(/<[^>]*>|\]\([^)]*\)|[[*]/).join('').replace('Outside Japan?', '').trim();
  assert.equal(plain(card), plain(outside));
});
test('the Japanese list leads to the same pages in the same order; one page in each list exists in its language only', () => {
  const [only, others] = [['docs/car-from-japan-abroad', 'docs/ja/shaken-checklist'], list => list.map(({ to }) => to)];
  assert.deepEqual([others(en).includes(only[0]), others(ja).includes(only[1])], [true, true]);
  assert.deepEqual(others(ja).filter(to => to !== only[1]), others(en).filter(to => to !== only[0]));
});
test('whoever must stop finds it in the first line, by the word "red"; no other line sends a red light to a form', () => {
  for (const [list, red, stop] of [[en, /red warning light/, /^Stop in a safe place first, also with a flashing light, smoke or failing brakes\./], [ja, /赤い警告灯/, /^先に安全な所に止めます。点滅する警告灯、煙、ブレーキの異常も同じです。/]]) {
    const [first, ...others] = list;
    assert.equal(first.to, 'docs/car-stopped');
    assert.match(first.title, red);
    assert.match(first.below, stop);
    for (const { title, below } of others) assert.doesNotMatch(title + below, /\bred\b|flashing|smoke|赤|点滅|煙/i, title);
  }
  // The page behind it says so, too, and its first line leads there: it begins with the expressway.
  for (const [path, jump] of [['docs/car-stopped.md', /\n\[Traffic passes me\].* · \[Red light\]\(#a-red-warning-light\) · \[Orange light\]\(#an-orange-warning-light\) · /], ['docs/car-stopped.ja.md', /\n\[道路で止まった\].* · \[赤い警告灯\]\(#赤い警告灯\) · \[オレンジの警告灯\]\(#オレンジの警告灯\) · /]]) assert.match(read(path), jump);
  assert.match(read('docs/car-stopped.md'), /\n\d\. \*\*A red warning light stays on, any warning light flashes, the engine light is on and the engine shakes or is weak, or the brakes or steering feel wrong:\*\* do not drive on/);
  assert.match(read('docs/car-stopped.ja.md'), /\n\d\. \*\*赤い警告灯が消えない、警告灯が点滅する、エンジンの警告灯がついてふるえる・力が出ない、ブレーキやハンドルがおかしい：\*\* 工場までも運転しないで/);
});
test('the line for a used car opens the checklist for buyers, and the older sample page is not offered to search engines', () => {
  for (const list of [en, landing, ja]) assert.equal(list.filter(({ href }) => /vehicle-brief(?:\.ja)?\.html.*\?task=buy$/.test(href)).length, 1);
  for (const suffix of ['', '.ja']) { const page = read(`tools/obd2-preview${suffix}.html`); assert.match(page, /\nsitemap: false\n---/); assert.match(page, /<meta name="robots" content="noindex">/); }
});
test('every line leads to a page that is there, in the language of its list, and to a goal that the checklist has', () => {
  const goals = JSON.parse(read('assets/data/vehicle-brief.json')).workflows.map(({ id }) => id);
  for (const [start, list, skills] of [['README.md', en, '#skills'], ['index.html', landing, '#skills'], ['README.ja.md', ja, '#スキル一覧']]) for (const { href, to } of list) {
    if (to === 'skills') { assert.equal(href, skills, start); continue; }
    const [path, goal] = file(href).split('?task=');
    assert.equal(/\.ja\.(?:md|html)$|^docs\/ja\//.test(path), list === ja, `${start} leads to a page in the other language: ${href}`);
    assert.ok(existsSync(new URL('../' + path, import.meta.url)), `${start}: ${href}`);
    if (goal) assert.ok(goals.includes(goal), `${start}: ${href}`);
  }
});
