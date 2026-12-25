// "What brings you here?" on the start pages: README.md and README.ja.md, which are start pages on GitHub and on the site, and index.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const site = 'https://shoka-jp.github.io/automotive-ai-skills/';
/** Where a link leads, the same for every spelling: a file in the repository, a page of the site, a Liquid address, another language. */
const place = href => href.replace(site, '').replace(/^\.\//, '').replace(/\{\{ '\/(.*?)' \| relative_url \}\}/, '$1').replace(/^#(?:skills|スキル一覧)$/, 'skills').replace(/(?:\.ja)?\.(?:md|html)/, '');
/** The list of a README: { place: [title, what stands below it] }, in its order. */
const inReadme = (path, heading) => {
  const [, section] = read(path).split(`\n## ${heading}\n`), lines = section.split('\n## ')[0].split('\n').filter(line => line.startsWith('- '));
  return lines.map(line => { const [, title, href, below] = /^- \[\*\*(.+?)\*\*\]\((\S+)\)<br>(.+)$/.exec(line); return [place(href), title, below]; });
};
const en = inReadme('README.md', 'What brings you here?'), ja = inReadme('README.ja.md', '困りごとから選ぶ');
const landing = [...read('index.html').matchAll(/<a class="skill-card" href="([^"]+)"><h3>(.+?)<\/h3><p>(.+?)<\/p><\/a>/g)].map(([, href, title, below]) => [place(href), title, below]);

test('the English list is the same on GitHub and on the landing page', () => {
  assert.equal(en.length, 9);
  assert.deepEqual(landing, en);
});
test('the Japanese list leads to the same pages in the same order; only a car that has left Japan is not in it', () => {
  assert.deepEqual(ja.map(([to]) => to), en.map(([to]) => to).filter(to => to !== 'docs/car-from-japan-abroad'));
});
test('a car that has stopped comes first, and a warning light says "stop first"', () => {
  for (const [list, stop] of [[en, /^A red or flashing light, or smoke: stop first/], [ja, /^赤い警告灯、点滅、煙は、先に車を止めて/]]) {
    assert.equal(list[0][0], 'docs/car-stopped');
    assert.match(list[1][2], stop);
  }
});
test('every goal and file that the lists name is there', () => {
  const goals = JSON.parse(read('assets/data/vehicle-brief.json')).workflows.map(({ id }) => id);
  for (const [to] of [...en, ...ja]) {
    const [path, goal] = to.split('?task=');
    if (goal) assert.ok(goals.includes(goal), to);
    if (path !== 'skills') assert.ok(existsSync(new URL(`../${path}.${path.startsWith('docs') ? 'md' : 'html'}`, import.meta.url)), to);
  }
});
