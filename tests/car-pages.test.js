// The pages of the cars (scripts/build_car_pages.py) say the same as the brief (assets/js/brief-core.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { makeBrief, noticeName, selectReferences } from '../assets/js/brief-core.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const data = JSON.parse(read('assets/data/vehicle-brief.json')), pages = JSON.parse(read('_data/cars.json'));
const Japan = { market: 'Japan' };
const noticesOf = item => item.groups.flatMap(group => group.notices);

test('every car has its page, with the references and notices of the brief', () => {
  assert.deepEqual(Object.keys(pages.cars).sort(), data.profiles.map(p => p.id).sort());
  assert.deepEqual(pages.makers.flatMap(maker => maker.cars).sort(), data.profiles.map(p => p.id).sort(), 'each car stands once in the lists');
  for (const profile of data.profiles) {
    const plain = notices => notices.map(({ id, filed }) => `${id} ${filed}`).sort();
    const brief = selectReferences(data, { vehicle: profile.id, ...Japan }).references.map(x => [x.id, plain(x.notices)]);
    const page = pages.cars[profile.id].items.map(x => [x.entry, plain(noticesOf(x))]);
    assert.deepEqual([...page].sort(), [...brief].sort(), profile.id);
    // The page has one order for all cars: the newest notice first, whatever its severity.
    const newestFirst = dates => assert.deepEqual(dates, [...dates].sort().reverse(), profile.id);
    newestFirst(pages.cars[profile.id].items.map(x => noticesOf(x)[0]?.filed ?? ''));
    // Notices for the same codes and years share a line, so the order holds within a line and between the lines.
    for (const { groups } of pages.cars[profile.id].items) for (const dates of [groups.map(g => g.notices[0]?.filed ?? ''), ...groups.map(g => g.notices.map(n => n.filed))]) newestFirst(dates);
  }
});
test('the brief attaches each notice for all codes and build years that the page names', () => {
  let compared = 0;
  for (const profile of data.profiles) for (const item of pages.cars[profile.id].items) for (const { rows, notices } of item.groups) {
    for (const { codes, years } of rows) for (const code of codes) for (const [first, last] of years) for (const year of new Set([first, last])) {
      const { references } = selectReferences(data, { vehicle: profile.id, code, year: String(year), ...Japan });
      const entry = references.find(x => x.id === item.entry);
      assert.ok(entry && notices.every(({ id }) => entry.notices.some(n => n.id === id)), `${profile.id} ${code} ${year} ${item.entry}`);
      compared += Math.max(notices.length, 1);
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
  const { related, codes } = pages.cars['wagon-r'];
  // These entries only, so that the next recall of the car does not break the test.
  const known = ['rear-wheel-speed-sensor', '4wd-drive-shaft', 'ac-compressor-evaporator', 'back-door-latch', 'evaporator-leak'].map(name => 'suzuki-wagon-r-mh23s-' + name);
  const items = pages.cars['wagon-r'].items.filter(x => known.includes(x.entry));
  assert.deepEqual(codes, [{ codes: ['MH23S'], years: [[2008, 2012]] }]);
  assert.deepEqual(items.map(x => x.groups.flatMap(({ rows, notices }) => notices.map(n => `${n.id} ${n.filed} ${rows[0].years[0].join('-')}`))), [['4154 2018-01-18 2008-2010'], ['3992 2017-02-23 2008-2009'],
    ['3765 2016-03-03 2008-2012', '3162 2013-06-06 2008-2008'], ['2673 2010-12-09 2010-2010'], []]);
  assert.deepEqual(related, []);
  assert.equal(pages.entries['suzuki-wagon-r-mh23s-4wd-drive-shaft'].ja.cars, 'スズキ ワゴンR MH23S（四輪駆動車）', 'the condition stays visible');
});
test('a reviewed car: the Fit, where the hybrids have older recalls', () => {
  const { items, codes, work } = pages.cars['fit-gk-gp'];
  assert.deepEqual(codes, [{ codes: ['GK3', 'GK4', 'GK5', 'GK6'], years: [[2017, 2019]] }, { codes: ['GP5'], years: [[2013, 2019]], version: 'hybrid' },
    { codes: ['GP6'], years: [[2014, 2019]], version: 'hybrid' }]);
  const { groups } = items.find(x => x.entry === 'honda-idcd-dct-judder');
  assert.deepEqual(groups.map(({ rows, notices }) => [rows.map(r => `${r.years[0].join('-')} ${r.codes} ${r.version}`), notices.map(n => n.id)]),
    [[['2013-2014 GP5 hybrid', '2014-2014 GP6 hybrid'], ['3457', '3391', '3312']], [['2013-2013 GP5 hybrid'], ['3278', '3254']]]);
  assert.equal(work, items.length);
  // One reference of the Step WGN RK is no repair but a hint about its gearbox.
  assert.equal(pages.cars.stepwgn.items.length - pages.cars.stepwgn.work, 1);
});
test('a word such as hybrid stands beside a code only if a reviewed entry uses it for this code', () => {
  let seen = 0;
  for (const profile of data.profiles) for (const { code, version } of profile.variants) if (version) {
    const texts = profile.entry_ids.map(id => read(`data/known-issues/${id}.md`));
    assert.ok(texts.some(text => new RegExp(`(?:\\b${code}\\b[^.\\n]{0,40}${version}|${version}[^.\\n]{0,60}\\b${code}\\b)`, 'i').test(text)), `${profile.id} ${code} ${version}`);
    seen += 1;
  }
  assert.ok(seen >= 10, String(seen));
});
test('the brief leads to the page of its car, also when nothing was attached', () => {
  const site = 'https://shoka-jp.github.io/automotive-ai-skills/';
  for (const profile of data.profiles) for (const [lang, suffix] of [['en', ''], ['ja', '.ja']]) for (const year of ['', '1990']) {
    const { page, text, worksheetText } = makeBrief(data, { vehicle: profile.id, year, lang, ...Japan });
    assert.equal(page.path, `cars/${profile.id}${suffix}.html`);
    assert.ok(read(page.path.replace('.html', '.md')).includes(`car: "${profile.id}"`));
    for (const output of [text, worksheetText]) assert.ok(output.includes(`${page.label}: ${site}${page.path}\n`), `${profile.id} ${lang} ${year}`);
  }
  assert.equal(makeBrief(data, { vehicle: 'other', vehicleName: 'Toyota Prius', ...Japan }).page, null);
  assert.equal(makeBrief(data, { vehicle: 'nbox', market: 'other' }).page, null, 'the pages are about cars sold in Japan');
});
test('the related cars are other generations and the same car under another badge', () => {
  const related = id => pages.cars[id].related;
  for (const [a, b] of [['nbox', 'nbox-jf5'], ['stepwgn', 'stepwgn-rp'], ['serena', 'serena-c27-epower'], ['atenza-gg-gy', 'atenza-gh'], ['spacia-mk53s', 'spacia-base-mk33v'],
    ['86', 'brz'], ['ek-wagon-b33w', 'dayz-b43w'], ['xv-gte', 'crosstrek-gu']]) assert.ok(related(a).includes(b) && related(b).includes(a), `${a} ${b}`);
  for (const [a, b] of [['aqua', 'sienta-170'], ['spacia-mk53s', 'hustler-mr52s'], ['cx5', 'cx7-er3p'], ['nbox', 'nwgn-jh'], ['fit-gk-gp', 'freed-gb'], ['rx8-se3p', 'cx7-er3p']]) assert.ok(!related(a).includes(b), `${a} ${b}`);
  for (const id of Object.keys(pages.cars)) for (const other of related(id)) assert.ok(related(other).includes(id), `${id} ${other}`);
});
test('the Python tests of the car pages pass', t => {
  const run = python => spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_car_pages.py'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  const result = ['python3', 'python'].map(run).find(r => !r.error);
  if (!result) return t.skip('Python is not installed');
  assert.equal(result.status, 0, result.stderr);
});
