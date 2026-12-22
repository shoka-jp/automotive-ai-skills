// The pages of the cars (scripts/build_car_pages.py) say the same as the brief (assets/js/brief-core.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { makeBrief, noticeName, selectReferences } from '../assets/js/brief-core.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const data = JSON.parse(read('assets/data/vehicle-brief.json')), pages = JSON.parse(read('_data/cars.json'));
const Japan = { market: 'Japan' };

test('every car has its page, with the references and notices of the brief', () => {
  assert.deepEqual(Object.keys(pages.cars).sort(), data.profiles.map(p => p.id).sort());
  assert.deepEqual(pages.makers.flatMap(maker => maker.cars).sort(), data.profiles.map(p => p.id).sort(), 'each car stands once in the lists');
  for (const profile of data.profiles) {
    const plain = notices => (notices ?? []).map(({ id, filed }) => ({ id, filed }));
    const brief = selectReferences(data, { vehicle: profile.id, ...Japan }).references.map(x => [x.id, plain(x.notices)]);
    const page = pages.cars[profile.id].items.map(x => [x.entry, plain(x.notices)]);
    assert.deepEqual([...page].sort(), [...brief].sort(), profile.id);
    // The page has one order for all cars: the newest notice first, whatever its severity.
    const dates = page.map(([, notices]) => notices[0]?.filed ?? '');
    assert.deepEqual(dates, [...dates].sort().reverse(), profile.id);
  }
});
test('the brief attaches each notice for all codes and build years that the page names', () => {
  let compared = 0;
  for (const profile of data.profiles) for (const item of pages.cars[profile.id].items) for (const notice of item.notices ?? [item]) {
    for (const { codes, years } of notice.rows) for (const code of codes) for (const [first, last] of years) for (const year of new Set([first, last])) {
      const { references } = selectReferences(data, { vehicle: profile.id, code, year: String(year), ...Japan });
      const entry = references.find(x => x.id === item.entry);
      assert.ok(entry && (!notice.id || entry.notices.some(n => n.id === notice.id)), `${profile.id} ${code} ${year} ${notice.id ?? item.entry}`);
      compared += 1;
    }
  }
  assert.ok(compared > 300, String(compared));
});
test('the official links and the names of the kinds are the same', () => {
  for (const profile of data.profiles) {
    const { official } = makeBrief(data, { vehicle: profile.id, ...Japan });
    const codes = pages.cars[profile.id].codes.flatMap(row => row.codes);
    assert.deepEqual(codes.map(code => pages.official + code).sort(), official.map(link => link.url).sort(), profile.id);
  }
  const [, en, ja] = read('_data/car_texts.yml').split(/^(?:en|ja):$/m);
  for (const kind of new Set(Object.values(data.entries).map(x => x.evidence_type))) for (const [lang, texts] of [['en', en], ['ja', ja]]) {
    assert.ok(texts.includes(`\n    ${kind}: ${noticeName({ evidence_type: kind, notices: [] }, lang)}\n`), `${lang} ${kind}`);
  }
});
test('a reviewed car: the Wagon R', () => {
  const { items, related, codes } = pages.cars['wagon-r'];
  assert.deepEqual(codes, [{ codes: ['MH23S'], years: [[2008, 2012]] }]);
  assert.deepEqual(items.map(x => (x.notices ?? []).map(n => `${n.id} ${n.filed} ${n.rows[0].years[0].join('-')}`)), [['4154 2018-01-18 2008-2010'], ['3992 2017-02-23 2008-2009'],
    ['3765 2016-03-03 2008-2012', '3162 2013-06-06 2008-2008'], ['2673 2010-12-09 2010-2010'], []]);
  assert.deepEqual(related, []);
  assert.equal(pages.entries['suzuki-wagon-r-mh23s-4wd-drive-shaft'].ja.cars, 'スズキ ワゴンR MH23S（四輪駆動車）', 'the condition stays visible');
});
test('the related cars are other generations and cars with the same references', () => {
  const related = id => pages.cars[id].related;
  for (const [a, b] of [['nbox', 'nbox-jf5'], ['stepwgn', 'stepwgn-rp'], ['serena', 'serena-c27-epower'], ['atenza-gg-gy', 'atenza-gh'], ['spacia-mk53s', 'spacia-base-mk33v'],
    ['86', 'brz'], ['ek-wagon-b33w', 'dayz-b43w'], ['xv-gte', 'crosstrek-gu']]) assert.ok(related(a).includes(b) && related(b).includes(a), `${a} ${b}`);
  for (const [a, b] of [['cx5', 'cx7-er3p'], ['nbox', 'nwgn-jh'], ['fit-gk-gp', 'freed-gb'], ['rx8-se3p', 'cx7-er3p']]) assert.ok(!related(a).includes(b), `${a} ${b}`);
  for (const id of Object.keys(pages.cars)) for (const other of related(id)) assert.ok(related(other).includes(id), `${id} ${other}`);
});
test('the Python tests of the car pages pass', t => {
  const run = python => spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_car_pages.py'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  const result = ['python3', 'python'].map(run).find(r => !r.error);
  if (!result) return t.skip('Python is not installed');
  assert.equal(result.status, 0, result.stderr);
});
