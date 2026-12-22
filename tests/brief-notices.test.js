// Which notice numbers a brief shows, with which dates, and in which order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { makeBrief, messages, noticeName, overviewTitle, selectReferences } from '../assets/js/brief-core.js';

const data = JSON.parse(readFileSync(new URL('../assets/data/vehicle-brief.json', import.meta.url), 'utf8'));
const options = { today: '2026-12-23' };
const rows = (code, first, last) => ({ code, years: [first, last] });
const reference = (id, severity, filed, evidence_type = 'recall') => ({
  id, severity, evidence_type, campaign_ids: Object.keys(filed), filed, source_urls: ['https://example.com/' + id], last_verified: '2026-12-01',
  localized: Object.fromEntries(['en', 'ja'].map(lang => [lang, { title: 'Title ' + id, path: id + '.html', scope: 'Scope', issue: 'Issue', checks: ['Check'] }])),
});
// A made-up car, so that every rule stands on its own. In the reference "several", notice 9001 has rows for AA1 from 2010 to 2012,
// 9002 for AA1 from 2012 to 2016 and for BB2 in 2015 and 2016, and 9003 has no row for this car at all.
const several = { 9001: [rows('AA1', 2010, 2012)], 9002: [rows('AA1', 2012, 2016), rows('BB2', 2015, 2016)], 9003: [] };
const car = (change = {}) => ({
  workflows: data.workflows,
  profiles: [{ id: 'made-up', label: { en: 'Made-up car', ja: '架空の車' }, aliases: ['AA1', 'BB2'], market: 'Japan',
    variants: [rows('AA1', 2010, 2020), rows('BB2', 2010, 2020)], entry_ids: ['unnumbered', 'several', 'plain'],
    entry_windows: { several: Object.values(several).flat() }, notice_windows: { several } }],
  entries: { several: reference('several', 'critical', { 9001: '2014-01-10', 9002: '2018-05-20', 9003: '2024-03-01' }),
    plain: reference('plain', 'critical', { 9004: '2016-07-07' }), unnumbered: reference('unnumbered', 'critical', {}, 'service_campaign'), ...change },
});
const select = (code, year, source = car()) =>
  selectReferences(source, { vehicle: 'made-up', code, year: year && String(year), market: 'Japan' });
const numbers = (code, year) => select(code, year).references.find(x => x.id === 'several')?.notices.map(n => n.id);

test('a notice without a row for the known code and year is left out', () => {
  assert.deepEqual(numbers('AA1', 2011), ['9001']);
  assert.deepEqual(numbers('AA1', 2012), ['9002', '9001'], 'newest first');
  assert.deepEqual(numbers('AA1', 2015), ['9002']);
  assert.deepEqual(numbers('BB2', 2015), ['9002']);
  assert.deepEqual(select('AA1', 2015).references.find(x => x.id === 'several').notices, [{ id: '9002', filed: '2018-05-20' }]);
  // A reference with a single notice, and one without a number, need no windows.
  assert.deepEqual(select('AA1', 2015).references.find(x => x.id === 'plain').notices, [{ id: '9004', filed: '2016-07-07' }]);
  assert.deepEqual(select('AA1', 2015).references.find(x => x.id === 'unnumbered').notices, []);
});
test('an unknown code or year leaves out no notice that has a row for the car', () => {
  assert.deepEqual(numbers('', 2011), ['9001']);
  assert.deepEqual(numbers('', 2015), ['9002']);
  assert.deepEqual(numbers('', 2012), ['9002', '9001']);
  assert.deepEqual(numbers('AA1'), ['9002', '9001']);
  assert.deepEqual(numbers('BB2'), ['9002'], '9001 has no BB2 row');
  // 9003 names other cars only, so no code or year of this car can bring it in.
  assert.deepEqual(numbers(), ['9002', '9001']);
});
test('a car registered in the year after its production keeps the notice', () => {
  assert.deepEqual(numbers('AA1', 2013), ['9002', '9001'], 'built in 2012, registered in 2013');
  assert.deepEqual(numbers('', 2013), ['9002', '9001']);
  assert.deepEqual(numbers('AA1', 2014), ['9002'], 'two years later is a different build year');
  assert.equal(numbers('BB2', 2014), undefined, 'a car cannot be registered before it is built');
});
test('a reference whose notices all fall outside is not attached, but named with the notices of this car', () => {
  for (const [code, year, expected] of [['AA1', 2017, ['9002', '9001']], ['AA1', 2020, ['9002', '9001']], ['BB2', 2012, ['9002', '9001']], ['', 2018, ['9002', '9001']]]) {
    const { references, omitted } = select(code, year);
    assert.deepEqual(references.map(x => x.id), ['plain', 'unnumbered'], code + '/' + year);
    assert.deepEqual(omitted.map(x => [x.id, x.notices.map(n => n.id)]), [['several', expected]], code + '/' + year);
    for (const [lang, line] of [['en', '- Title several (notice 9002, 9001) — '], ['ja', '- Title several（届出番号 9002, 9001） — ']]) {
      const brief = makeBrief(car(), { vehicle: 'made-up', code, year: String(year), market: 'Japan', lang }, options);
      for (const text of [brief.text, brief.worksheetText]) {
        assert.ok(text.includes(line), text);
        assert.doesNotMatch(text, /9003/);
      }
    }
  }
});
test('within one severity the newest notice that can apply comes first, and references without a number come last', () => {
  const order = (code, year, change) => select(code, year, car(change)).references.map(x => x.id);
  assert.deepEqual(order('AA1', 2015), ['several', 'plain', 'unnumbered'], '9002 (2018) before 9004 (2016)');
  assert.deepEqual(order('AA1', 2011), ['plain', 'several', 'unnumbered'], '9002 does not apply: 9004 (2016) before 9001 (2014)');
  assert.deepEqual(order(), ['several', 'plain', 'unnumbered'], 'not 9003 of 2024, but 9002 of 2018 decides');
  // The severity stays the first rule, also for a reference without a number.
  assert.deepEqual(order('AA1', 2015, { several: reference('several', 'major', { 9001: '2014-01-10', 9002: '2018-05-20', 9003: '2024-03-01' }) }),
    ['plain', 'unnumbered', 'several']);
  // The same date keeps the order of the profile.
  assert.deepEqual(order('AA1', 2015, { plain: reference('plain', 'critical', { 9004: '2018-05-20' }) }), ['several', 'plain', 'unnumbered']);
  // The references that were left out follow the same order.
  const left = select('BB2', 2012, { ...car(), profiles: [{ ...car().profiles[0], entry_ids: ['plain', 'several', 'unnumbered'],
    entry_windows: { several: Object.values(several).flat(), plain: [rows('AA1', 2010, 2020)] } }] });
  assert.deepEqual(left.omitted.map(x => x.id), ['several', 'plain']);
});
test('a number stands with its filing date, and several numbers stay short', () => {
  const name = (notices, lang, evidence_type = 'recall') =>
    noticeName({ evidence_type, notices: notices.map(([id, filed]) => ({ id, filed })) }, lang);
  const one = [['3765', '2016-03-03']], two = [...one, ['3162', '2013-06-06']];
  const three = [['4594', '2019-10-31'], ['4595', '2019-10-31'], ['3769', '2016-02-19']];
  assert.equal(name(one, 'en'), 'Recall 3765 (filed 2016-03-03)');
  assert.equal(name(one, 'ja'), 'リコール 3765（2016年3月3日届出）');
  assert.equal(name(two, 'en'), 'Recalls 3765 (filed 2016-03-03), 3162 (2013-06-06)');
  assert.equal(name(two, 'ja'), 'リコール 3765（2016年3月3日届出）、3162（2013年6月6日）');
  // Notices of the same day share one date.
  assert.equal(name(three, 'en'), 'Recalls 4594, 4595 (filed 2019-10-31), 3769 (2016-02-19)');
  assert.equal(name(three, 'ja'), 'リコール 4594・4595（2019年10月31日届出）、3769（2016年2月19日）');
  assert.equal(name([['改-711', '2025-01-31']], 'ja', 'improvement_measure'), '改善対策 改-711（2025年1月31日届出）');
  assert.equal(name([], 'en', 'warranty_extension'), 'Warranty extension');
  assert.equal(name([], 'ja', 'service_campaign'), 'サービスキャンペーン');
});
test('the overview and the section of a reference show the same numbers, and the section names the others', () => {
  for (const [lang, first, line, others] of [
    ['en', '(newest first)\n1. Recall 9002 (filed 2018-05-20): Title several\n', 'Notice IDs: 9002 (filed 2018-05-20)\n', '9001, 9003\n'],
    ['ja', '（新しい順）\n1. リコール 9002（2018年5月20日届出）：Title several\n', '届出番号: 9002（2018年5月20日届出）\n', '9001, 9003\n']]) {
    const brief = makeBrief(car(), { vehicle: 'made-up', code: 'AA1', year: '2015', market: 'Japan', lang }, options);
    for (const text of [brief.text, brief.worksheetText]) {
      assert.match(text, new RegExp(`### ${messages[lang].overview} ?${first.replace(/[().]/g, '\\$&')}`));
      assert.ok(text.includes(`${line}${messages[lang]['other-notices']}: ${others}`), text);
    }
    // Nothing to name when every notice can apply, or when there is no number at all.
    const plain = makeBrief({ ...car(), profiles: [{ ...car().profiles[0], entry_ids: ['plain', 'unnumbered'], entry_windows: {}, notice_windows: {} }] },
      { vehicle: 'made-up', market: 'Japan', lang }, options);
    assert.ok(plain.text.includes(lang === 'ja' ? '届出番号: 9004（2016年7月7日届出）\n' : 'Notice IDs: 9004 (filed 2016-07-07)\n'));
    assert.ok(!plain.text.includes(messages[lang]['other-notices']));
  }
});

test('the heading of the overview names the order that is true for the car', () => {
  const [critical, older, major] = [['a', 'critical', '2020-02-02'], ['b', 'critical', '2010-01-01'], ['c', 'major', '2024-04-04']]
    .map(([id, severity, filed]) => ({ ...reference(id, severity, { 9001: filed }), notices: [{ id: '9001', filed }] }));
  for (const [lang, plain, newest, serious] of [['en', '', ' (newest first)', ' (most serious first, then newest)'], ['ja', '', '（新しい順）', '（重大なものが先、同じ程度なら新しい順）']]) {
    assert.equal(overviewTitle([critical], lang), messages[lang].overview + plain, 'one line has no order');
    assert.equal(overviewTitle([critical, older], lang), messages[lang].overview + newest);
    assert.equal(overviewTitle([critical, older, major], lang), messages[lang].overview + serious);
  }
  // What the heading says holds for every car and year of the library.
  const severities = ['critical', 'major', 'annoyance'];
  for (const profile of data.profiles) for (const { code, years: [first, last] } of [...profile.variants, { years: [0, 0] }]) for (let year = first; year <= last; year += 1) {
    const { references } = selectReferences(data, { vehicle: profile.id, code, year: year ? String(year) : '', market: 'Japan' });
    references.slice(1).forEach((entry, i) => {
      const step = severities.indexOf(entry.severity) - severities.indexOf(references[i].severity);
      assert.ok(step > 0 || (step === 0 && (entry.notices[0]?.filed ?? '') <= (references[i].notices[0]?.filed ?? '')), `${profile.id} ${code} ${year} ${entry.id}`);
    });
  }
});

// The reviewed cars. The rows of the notices stand in the comments of data/vehicle-profiles.yaml.
const shown = (vehicle, year, entry) => selectReferences(data, { vehicle, year: year && String(year), market: 'Japan' })
  .references.find(x => x.id === entry)?.notices.map(n => n.id);
test('the RX-8 never gets the Atenza notices, and its own only in their years', () => {
  const ring = 'mazda-rx8-atenza-fuel-tank-pump-ring', airbag = 'mazda-rx8-atenza-gg-gy-takata-airbags';
  const expected = {
    // 3916 to 2008-02-16, 5013 from 2008-01-08; 3585 to 2008-02-16, 4594 to 2003-06-27.
    2003: [['3916'], ['4594', '3585']], 2004: [['3916'], ['4594', '3585']], 2005: [['3916'], ['3585']], 2006: [['3916'], ['3585']],
    2007: [['3916'], ['3585']], 2008: [['5013', '3916'], ['3585']], 2009: [['5013', '3916'], undefined], 2010: [['5013'], undefined],
    2011: [['5013'], undefined], 2012: [['5013'], undefined], '': [['5013', '3916'], ['4594', '3585']],
  };
  for (const vehicle of ['LA-SE3P', 'ABA-SE3P', 'RX-8']) for (const [year, [rings, airbags]] of Object.entries(expected)) {
    assert.deepEqual([shown(vehicle, year, ring), shown(vehicle, year, airbag)], [rings, airbags], vehicle + '/' + year);
  }
  // The newest first: 5920 (2026), 4045 (2017), 3916 (2016), 3585 (2015).
  const brief = makeBrief(data, { vehicle: 'ABA-SE3P', year: '2005', market: 'Japan', lang: 'ja' }, options);
  const overview = brief.worksheetText.split('### 確認したいリコールなど（新しい順）\n')[1].split('\n\n')[0].split('\n');
  assert.deepEqual(overview.map(line => line.split('：')[0]), ['1. リコール 5920（2026年12月10日届出）', '2. リコール 4045（2017年6月1日届出）',
    '3. リコール 3916（2016年10月27日届出）', '4. リコール 3585（2015年6月4日届出）']);
});
test('the Atenza gets the Takata notices of its build year and the pump ring recall 5013 only', () => {
  const ring = 'mazda-rx8-atenza-fuel-tank-pump-ring', airbag = 'mazda-rx8-atenza-gg-gy-takata-airbags';
  const early = ['4594', '3585'], expected = {
    // 3585 and 4594 to May 2005, 3580 from May 2005 to March 2006, 3769 from April 2006, 4595 from May 2005; both to November 2007.
    2002: early, 2003: early, 2004: early, 2005: ['4594', '4595', '3585', '3580'], 2006: ['4594', '4595', '3769', '3585', '3580'],
    2007: ['4595', '3769', '3580'], '': ['4594', '4595', '3769', '3585', '3580'],
  };
  for (const code of ['GG3P', 'GG3S', 'GGEP', 'GGES', 'GY3W', 'GYEW']) for (const [year, ids] of Object.entries(expected)) {
    assert.deepEqual(shown(code, year, airbag), ids, code + '/' + year);
  }
  for (const [code, years] of [['GG3P', [2005, 2006, 2007]], ['GH5AP', [2008, 2012]], ['GH5AS', [2009, 2011]], ['GH5AW', [2008, 2010]]]) {
    for (const year of [...years, '']) assert.deepEqual(shown(code, year, ring), ['5013'], code + '/' + year);
  }
});
test('the Wagon R and the eK Wagon and Dayz keep every notice that can apply', () => {
  const ac = 'suzuki-wagon-r-mh23s-ac-compressor-evaporator', booster = 'mitsubishi-ek-nissan-dayz-brake-booster-vacuum';
  // 3765 from 2008-09-02 to 2012-08-11, 3162 from 2008-09-02 to 2008-10-10.
  for (const [year, ids] of Object.entries({ 2008: ['3765', '3162'], 2009: ['3765', '3162'], 2010: ['3765'], 2011: ['3765'], 2012: ['3765'], '': ['3765', '3162'] })) {
    assert.deepEqual(shown('DBA-MH23S', year, ac), ids, String(year));
  }
  // 4735 from March 2019 to March 2020, 4956 from March 2019 to December 2020.
  for (const code of ['B33W', 'B36W', 'B43W', 'B46W']) {
    for (const year of [2019, 2020, '']) assert.deepEqual(shown(code, year, booster), ['4956', '4735'], code + '/' + year);
    assert.equal(shown(code, 2021, booster), undefined);
  }
});
test('the CX-7 and the Atenza GH get recall 4291 only with the codes and years of its 18 cars', () => {
  const both = ['4291', '3938'], first = ['3938'];
  // 3938 has a row for every code: the CX-7 from October 2006, the Atenza from December 2007 or January 2008, all to 2009.
  // 4291: ER3P 2006-10-19 to 2008-06-02, GH5FP, GH5FS and GH5FW 2007-12-12 to 2007-12-14, GHEFP 2009-06-09, GHEFW 2007-12-12 to 2009-07-03.
  const december = { 2007: both, 2008: both, 2009: first, '': both }, never = { 2008: first, 2009: first, '': first };
  const expected = {
    ER3P: { 2006: both, 2007: both, 2008: both, 2009: both, '': both }, GH5FP: december, GH5FS: december, GH5FW: december,
    GHEFP: { 2007: first, 2008: first, 2009: both, '': both }, GHEFW: { 2007: both, 2008: both, 2009: both, '': both },
    GHEFS: { 2007: first, ...never }, GH5AP: never, GH5AS: never, GH5AW: never,
  };
  for (const [code, years] of Object.entries(expected)) for (const [year, ids] of Object.entries(years)) {
    assert.deepEqual(shown(code, year, 'mazda-cx7-atenza-gh-takata-passenger-airbag'), ids, code + '/' + year);
  }
});
test('the 86 and the BRZ keep recall 5434 for every year, and get its forerunner 4994 only for 2018 builds', () => {
  const pump = 'subaru-low-pressure-fuel-pump';
  // An older car can have an affected replacement pump (5434). 4994: ZN6 and ZC6 2018-04-06 to 2018-11-05, no SKE and no GTE row.
  for (const [code, years] of [['ZN6', [2012, 2013, 2017, 2018, 2019]], ['ZC6', [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020]]]) {
    for (const year of [...years, '']) assert.deepEqual(shown(code, year, pump), ['', 2018, 2019].includes(year) ? ['5434', '4994'] : ['5434'], code + '/' + year);
  }
  for (const code of ['5AA-SKE', '5AA-GTE']) for (const year of [2018, 2019, '']) assert.deepEqual(shown(code, year, pump), ['5434'], code + '/' + year);
});
test('the 80 series keeps recall 5404 for every year, and gets its forerunners only in their build years', () => {
  const pump = 'toyota-voxy-noah-esquire-80-fuel-pump';
  // 4683: petrol, September to December 2014. 4830: June to December 2018. An affected replacement pump (5404) can sit in any car.
  const petrol = { 2014: ['5404', '4683'], 2015: ['5404', '4683'], 2016: ['5404'], 2017: ['5404'], 2018: ['5404', '4830'], 2019: ['5404', '4830'], '': ['5404', '4830', '4683'] };
  const hybrid = { 2015: ['5404'], 2017: ['5404'], 2018: ['5404', '4830'], 2019: ['5404', '4830'], '': ['5404', '4830'] };
  for (const [codes, expected] of [[['ZRR80G', 'ZRR80W', 'ZRR85G', 'ZRR85W'], petrol], [['ZWR80G', 'ZWR80W'], hybrid]]) {
    for (const code of codes) for (const [year, ids] of Object.entries(expected)) assert.deepEqual(shown(code, year, pump), ids, code + '/' + year);
  }
  assert.deepEqual(shown('ZWR80G', 2013, pump), ['5404']);
  assert.deepEqual(shown('ZRR80W', 2020, pump), ['5404']);
});
test('the Sienta Hybrid keeps recall 5131 for every year, and its forerunner 4521 for the builds up to 2018', () => {
  const water = 'toyota-sienta-nhp170g-cowl-louver-water';
  for (const year of [2015, 2016, 2017, 2018, 2019, '']) assert.deepEqual(shown('NHP170G', year, water), ['5131', '4521'], String(year));
  for (const year of [2020, 2021, 2022]) assert.deepEqual(shown('NHP170G', year, water), ['5131'], String(year));
});
test('recall 4264 (airbag sensors) is shown for the Sienta only', () => {
  const airbag = 'toyota-voxy-noah-sienta-prius-airbag-sensors';
  // 4185 has rows for all three cars, 4264 adds Sientas built 2015-09-12 to 2015-09-16.
  for (const code of ['NHP170G', 'NSP170G', 'NSP172G', 'NCP175G']) for (const year of [2015, '']) assert.deepEqual(shown(code, year, airbag), ['4264', '4185'], code + '/' + year);
  for (const code of ['ZRR80G', 'ZRR80W', 'ZRR85G', 'ZRR85W', 'ZWR80G', 'ZVW50', 'ZVW51', 'ZVW55']) for (const year of [2015, '']) assert.deepEqual(shown(code, year, airbag), ['4185'], code + '/' + year);
});
test('a number is left out only with a reason, and never without being named', () => {
  let left = 0;
  for (const profile of data.profiles) for (const { code, years: [first, last] } of profile.variants) for (let year = first; year <= last; year += 1) {
    const { references, text } = makeBrief(data, { vehicle: profile.id, code, year: String(year), market: 'Japan' }, options);
    for (const entry of references) {
      const here = `${profile.id} ${code} ${year} ${entry.id}`, ids = entry.notices.map(n => n.id);
      assert.equal(ids.length > 0, entry.campaign_ids.length > 0, here);
      const others = entry.campaign_ids.filter(id => !ids.includes(id));
      for (const id of others) {
        // No row for this code in the year entered or in the year before.
        assert.ok(profile.notice_windows[entry.id][id].every(w => w.code !== code || w.years[0] > year || w.years[1] < year - 1), here + ' ' + id);
        left += 1;
      }
      const section = text.split(`### ${entry.localized.en.title}\n`)[1].split('\n### ')[0];
      assert.equal(section.includes(`${messages.en['other-notices']}: ${others.join(', ')}\n`), others.length > 0, here);
    }
  }
  assert.ok(left > 0);
});
test('the data names a filing date for every notice, and the windows of every notice where a reference has several', () => {
  for (const entry of Object.values(data.entries)) {
    assert.deepEqual(Object.keys(entry.filed).sort(), [...entry.campaign_ids].sort(), entry.id);
    for (const date of Object.values(entry.filed)) assert.match(date, /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, entry.id);
  }
  for (const profile of data.profiles) for (const id of profile.entry_ids) {
    const windows = profile.notice_windows?.[id], numbers = data.entries[id].campaign_ids;
    assert.deepEqual(windows && Object.keys(windows).sort(), numbers.length > 1 ? [...numbers].sort() : undefined, `${profile.id} ${id}`);
    // Whoever reads only entry_windows still gets a plain list that covers all notices.
    for (const row of Object.values(windows ?? {}).flat()) {
      assert.ok(profile.entry_windows[id].some(w => w.code === row.code && w.years[0] <= row.years[0] && w.years[1] >= row.years[1]), `${profile.id} ${id}`);
    }
  }
});
test('the checks of the data sources fail where they should', t => {
  // The rules are in Python (scripts/build_brief_data.py and scripts/validate_repo.py), and so are their tests.
  const root = new URL('..', import.meta.url);
  const run = python => spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_brief_data.py'], { cwd: root, encoding: 'utf8' });
  const result = ['python3', 'python'].map(run).find(r => !r.error);
  if (!result) return t.skip('Python is not installed');
  assert.equal(result.status, 0, result.stderr);
});
