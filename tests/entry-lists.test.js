// The lists that scripts/build_brief_data.py makes for GitHub hold the same entries as the brief.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { selectReferences } from '../assets/js/brief-core.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const data = JSON.parse(read('assets/data/vehicle-brief.json'));

test('both lists on GitHub have every entry, and the reviewed ones with their numbers', () => {
  for (const [name, suffix] of [['README.md', ''], ['README.ja.md', '.ja']]) {
    const rows = read('data/known-issues/' + name).split('\n').filter(line => line.startsWith('| '));
    const row = id => rows.filter(line => line.includes(`](./${id}${suffix}.md)`));
    assert.equal(new Set(rows.flatMap(line => line.match(/\]\(\.\/([\w-]+?)(?:\.ja)?\.md\)/)?.[1] ?? [])).size, data.library_entry_count, name);
    for (const [id, entry] of Object.entries(data.entries)) {
      assert.ok(row(id).length >= 1, `${name}: ${id}`);
      for (const line of row(id)) for (const number of entry.campaign_ids) assert.match(line, new RegExp(`(?<!\\d)${number.replace('改-', '')}(?!\\d)`), `${name}: ${id}`);
    }
  }
});
test('a search for a model code finds every notice that the brief attaches to it', () => {
  let found = 0;
  for (const [name, suffix] of [['README.md', ''], ['README.ja.md', '.ja']]) {
    const rows = read('data/known-issues/' + name).replaceAll('<wbr>', '').split('\n').filter(line => line.startsWith('| '));
    for (const profile of data.profiles) for (const code of new Set(profile.variants.map(variant => variant.code))) {
      for (const { id } of selectReferences(data, { vehicle: profile.id, code, market: 'Japan' }).references) {
        const own = rows.filter(line => line.includes(`](./${id}${suffix}.md)`));
        assert.ok(own.length && own.every(line => line.split(' | ')[0].match(/\w+/g).includes(code)), `${name}: ${id} without ${code}`);
        found += 1;
      }
    }
  }
  assert.ok(found > 500, String(found));
});
test('the Python tests of the lists pass', t => {
  const run = python => spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_entry_lists.py'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  const result = ['python3', 'python'].map(run).find(r => !r.error);
  if (!result) return t.skip('Python is not installed');
  assert.equal(result.status, 0, result.stderr);
});
