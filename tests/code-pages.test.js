// The page of each group of trouble codes (codes/, _layouts/code.html). The builder is in Python (scripts/build_code_pages.py), and so are its tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { codesIn, explain } from '../assets/js/trouble-codes-core.js';

const root = new URL('../', import.meta.url), read = path => readFileSync(new URL(path, root), 'utf8');
const front = name => Object.fromEntries(read(`codes/${name}`).split('\n').flatMap(line => { const [, key, value] = /^(\w+): (.+)$/.exec(line) ?? []; return key ? [[key, JSON.parse(value)]] : []; }));

test('the builder of these pages', () => {
  const run = python => spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_code_pages.py'], { cwd: root, encoding: 'utf8' });
  const { error, status, stderr } = ['python3', 'python'].map(run).find(({ error }) => !error) ?? run('python3');
  assert.equal(error, undefined);
  assert.equal(status, 0, stderr);
});

test('whoever types a code gets the same group as on its page', () => {
  const include = read('_includes/trouble-codes.html'), names = readdirSync(new URL('codes/', root)).filter(name => name.endsWith('.ja.md'));
  assert.ok(names.length > 40);
  const pages = names.map(front), groups = [...read('_data/trouble_codes.yml').matchAll(/^- id: (\S+)\n  codes: (.+)\n(?:  known: .+\n)?  rank: (\d+)/gm)].map(([, id, codes, rank]) => ({ id, codes, rank: Number(rank) }));
  assert.equal(groups.length, pages.length);
  for (const { group, numbers } of pages) for (const code of numbers) assert.deepEqual(explain(codesIn(code), groups).map(({ id }) => id), [group], code);
  // The list leads to each page, so that a search engine finds them. Below a typed code there is no such link: its address names the fault.
  assert.match(include, /<p class="small own-page"><a href="\{\{ '\/codes\/' \| append: group\.id \| append: suffix \| append: '\.html' \| relative_url \}\}" aria-label=/);
  assert.match(read('assets/css/trouble-codes.css'), /#cards \.own-page \{ display: none; \}/);
  assert.match(read('assets/js/trouble-codes-core.js'), /querySelectorAll\('\.own-page'\)\) link\.remove\(\);/);
});

test('the danger of the code comes first on its page, and then whether one may drive', () => {
  const layout = read('_layouts/code.html'), places = ['{{ page.heading | escape }}', 'group.stop[lang]', '{{ t.drive }}', "include trouble-code.html group=group lang=lang h='h2'", '{{ t.next }}', '{{ t.about_text }}'].map(part => layout.indexOf(part));
  assert.ok(places.every(place => place > 0) && places.every((place, i) => !i || place > places[i - 1]), places.join());
  assert.doesNotMatch(layout.replace(/<script type="application\/ld\+json">[^]*?<\/script>/, ''), /<script/, 'it needs no script');
});
