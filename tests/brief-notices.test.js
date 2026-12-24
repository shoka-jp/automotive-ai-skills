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
  workflows: data.workflows, recall_lookups: data.recall_lookups,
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
// The notices with the last build year of their rows, where only the extra year brings them in.
const marked = (code, year, source) => select(code, year, source).references.find(x => x.id === 'several')?.notices
  .map(n => 'until' in n ? `${n.id} until ${n.until}` : n.id);
test('a car registered in the year after its production keeps the notice, which then has its last build year', () => {
  assert.deepEqual(marked('AA1', 2013), ['9002', '9001 until 2012'], 'built in 2012, registered in 2013');
  assert.deepEqual(marked('', 2013), ['9002', '9001 until 2012']);
  assert.deepEqual(marked('AA1', 2014), ['9002'], 'two years later is a different build year');
  // A row for the year entered counts first.
  assert.deepEqual(marked('AA1', 2012), ['9002', '9001']);
  // An unknown year is never the year after.
  assert.deepEqual(marked('AA1'), ['9002', '9001']);
  assert.deepEqual(marked(), ['9002', '9001']);
});
test('the same extra year holds for a whole reference', () => {
  for (const code of ['AA1', 'BB2', '']) {
    assert.deepEqual(marked(code, 2016), ['9002'], code);
    assert.deepEqual(marked(code, 2017), ['9002 until 2016'], code + ': built in 2016, registered in 2017');
    assert.equal(marked(code, 2018), undefined, code + ': two years later');
  }
  assert.equal(marked('BB2', 2014), undefined, 'a car cannot be registered before it is built');
  // One row of the known code decides, not a longer one of another code.
  const other = car();
  other.profiles[0].notice_windows.several = { ...several, 9002: [rows('AA1', 2012, 2016), rows('BB2', 2015, 2018)] };
  other.profiles[0].entry_windows.several = Object.values(other.profiles[0].notice_windows.several).flat();
  assert.deepEqual(marked('AA1', 2017, other), ['9002 until 2016']);
  assert.deepEqual(marked('BB2', 2017, other), ['9002']);
  assert.deepEqual(marked('', 2017, other), ['9002']);
  assert.equal(marked('AA1', 2018, other), undefined);
  // A reference with a single notice has only entry_windows, and one without a number carries the year itself.
  const single = car();
  Object.assign(single.profiles[0].entry_windows, { plain: [rows('AA1', 2010, 2013)], unnumbered: [rows('AA1', 2010, 2013)] });
  const found = (year, id) => select('AA1', year, single).references.find(x => x.id === id);
  assert.deepEqual([2013, 2014, 2015].map(year => found(year, 'plain')?.notices), [[{ id: '9004', filed: '2016-07-07' }], [{ id: '9004', filed: '2016-07-07', until: 2013 }], undefined]);
  assert.deepEqual([2013, 2014, 2015].map(year => found(year, 'unnumbered') && [found(year, 'unnumbered').notices, found(year, 'unnumbered').until]), [[[], undefined], [[], 2013], undefined]);
});
test('the year after the last production year of a code still gives its references, with the same note', () => {
  const all = result => [result.status, ...result.references.map(x => `${x.id} until ${x.until ?? x.notices.map(n => n.until)}`)];
  const next = ['candidate', 'plain until 2020', 'unnumbered until 2020'];
  for (const code of ['AA1', 'BB2']) {
    assert.deepEqual(all(select(code, 2021)), next, code);
    assert.deepEqual(select(code, 2021).omitted.map(x => x.id), ['several'], code + ': its rows ended in 2016');
    assert.deepEqual(all(selectReferences(car(), { vehicle: code, year: '2021', market: 'Japan' })), next, 'typed as the vehicle');
    for (const year of [2009, 2022]) assert.deepEqual(all(select(code, year)), ['outside-years'], code + '/' + year);
  }
  // Without a code, a car of that year is often the next generation with the same name, such as an N-BOX of 2024. The brief asks for the code.
  assert.deepEqual(all(select('', 2021)), ['outside-years']);
  // Whoever chooses from the list of the page sees the codes in the label, and a typed name can contain one.
  const list = year => selectReferences(car(), { vehicle: 'made-up', chosen: true, year: String(year), market: 'Japan' });
  assert.deepEqual(all(list(2021)), next, 'chosen from the list');
  for (const year of [2009, 2022]) assert.deepEqual(all(list(year)), ['outside-years'], 'chosen from the list, ' + year);
  const named = car();
  named.profiles[0].aliases.push('Made-up car AA1', 'Made-up car');
  for (const [vehicle, expected] of [['Made-up car AA1', next], ['made-up car aa1', next], ['Made-up car', ['outside-years']]]) {
    assert.deepEqual(all(selectReferences(named, { vehicle, year: '2021', market: 'Japan' })), expected, vehicle);
  }
  for (const [lang, hint] of [['en', 'If you know the model code, enter it: the checklist can then also have notices for cars built in 2020 or earlier.'],
    ['ja', '型式が分かれば入力してください。2020年までに製造された車が対象の届出も載せられる場合があります。']]) {
    const make = (code, year) => makeBrief(car(), { vehicle: 'made-up', code, year, market: 'Japan', lang }, options);
    assert.ok(make('', '2021').notes.includes(hint) && make('', '2021').worksheetText.includes(`\n${hint}\n`), lang);
    for (const [code, year] of [['', '2020'], ['', '2022'], ['', '2009'], ['AA1', '2021'], ['AA1', '2022'], ['', '']]) assert.ok(!make(code, year).text.includes(hint), `${lang} ${code} ${year}`);
  }
  // The same holds for a gap between two production windows.
  const gap = car();
  gap.profiles[0].variants = [rows('AA1', 2010, 2012), rows('AA1', 2015, 2020), rows('BB2', 2010, 2020)];
  assert.deepEqual(all(select('AA1', 2012, gap)), ['candidate', 'several until ,', 'plain until ', 'unnumbered until ']);
  assert.deepEqual(all(select('AA1', 2013, gap)), ['candidate', 'several until ,2012', 'plain until 2012', 'unnumbered until 2012']);
  assert.deepEqual(all(select('AA1', 2014, gap)), ['outside-years']);
  // There the name alone is enough, because the same generation was built again later.
  gap.profiles[0].variants = [rows('AA1', 2010, 2012), rows('AA1', 2015, 2020)];
  assert.deepEqual(all(select('', 2013, gap)), ['candidate', 'several until ,2012', 'plain until 2012', 'unnumbered until 2012']);
  assert.deepEqual([2014, 2021].map(year => all(select('', year, gap))), [['outside-years'], ['outside-years']]);
});
test('a reference whose notices all fall outside is not attached, but named with the notices of this car', () => {
  for (const [code, year] of [['AA1', 2018], ['AA1', 2020], ['BB2', 2012], ['BB2', 2014], ['BB2', 2018], ['', 2018]]) {
    const { references, omitted } = select(code, year);
    assert.deepEqual(references.map(x => x.id), ['plain', 'unnumbered'], code + '/' + year);
    // Without the year entered: none of these notices has a last build year here.
    assert.deepEqual(omitted.map(x => [x.id, x.notices]), [['several', [{ id: '9002', filed: '2018-05-20' }, { id: '9001', filed: '2014-01-10' }]]], code + '/' + year);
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
test('a number that only the extra year brings in says up to when its cars were built', () => {
  const name = (notices, lang) => noticeName({ evidence_type: 'recall', notices }, lang);
  const one = [{ id: '3585', filed: '2015-06-04', until: 2008 }], two = [{ id: '5013', filed: '2021-09-24' }, { id: '3916', filed: '2016-10-27', until: 2008 }];
  assert.equal(name(one, 'en'), 'Recall 3585 (filed 2015-06-04, for cars built in 2008 or earlier)');
  assert.equal(name(one, 'ja'), 'リコール 3585（2015年6月4日届出、2008年までに製造された車が対象）');
  assert.equal(name(two, 'en'), 'Recalls 5013 (filed 2021-09-24), 3916 (2016-10-27, for cars built in 2008 or earlier)');
  assert.equal(name(two, 'ja'), 'リコール 5013（2021年9月24日届出）、3916（2016年10月27日、2008年までに製造された車が対象）');
  // Numbers of the same day share the bracket only if the same is true for both.
  const day = (first, second) => [{ id: '4594', filed: '2019-10-31', ...first }, { id: '4595', filed: '2019-10-31', ...second }];
  assert.equal(name(day({ until: 2005 }), 'en'), 'Recalls 4594 (filed 2019-10-31, for cars built in 2005 or earlier), 4595 (2019-10-31)');
  assert.equal(name(day({ until: 2005 }), 'ja'), 'リコール 4594（2019年10月31日届出、2005年までに製造された車が対象）、4595（2019年10月31日）');
  assert.equal(name(day({}, { until: 2005 }), 'en'), 'Recalls 4594 (filed 2019-10-31), 4595 (2019-10-31, for cars built in 2005 or earlier)');
  // A year that all of them share stands once, after the last one.
  assert.equal(name(day({ until: 2005 }, { until: 2005 }), 'en'), 'Recalls 4594, 4595 (filed 2019-10-31), both for cars built in 2005 or earlier');
  assert.equal(name(day({ until: 2005 }, { until: 2005 }), 'ja'), 'リコール 4594・4595（2019年10月31日届出）、いずれも2005年までに製造された車が対象');
  const three = [{ id: '改-693', filed: '2024-06-13', until: 2021 }, { id: '改-683', filed: '2023-12-08', until: 2021 }, { id: '改-661', filed: '2023-03-31', until: 2021 }];
  assert.equal(name(three.slice(1), 'en'), 'Recalls 改-683 (filed 2023-12-08), 改-661 (2023-03-31), both for cars built in 2021 or earlier');
  assert.equal(name(three, 'en'), 'Recalls 改-693 (filed 2024-06-13), 改-683 (2023-12-08), 改-661 (2023-03-31), all for cars built in 2021 or earlier');
  assert.equal(name(three, 'ja'), 'リコール 改-693（2024年6月13日届出）、改-683（2023年12月8日）、改-661（2023年3月31日）、いずれも2021年までに製造された車が対象');
  // If one of three has rows for the year entered, the other two say it themselves.
  assert.equal(name([{ id: '改-693', filed: '2024-06-13' }, ...three.slice(1)], 'en'),
    'Recalls 改-693 (filed 2024-06-13), 改-683 (2023-12-08, for cars built in 2021 or earlier), 改-661 (2023-03-31, for cars built in 2021 or earlier)');
  // A reference without a number has its own year.
  assert.equal(noticeName({ evidence_type: 'warranty_extension', notices: [], until: 2012 }, 'en'), 'Warranty extension (for cars built in 2012 or earlier)');
  assert.equal(noticeName({ evidence_type: 'warranty_extension', notices: [], until: 2012 }, 'ja'), '保証期間延長（2012年までに製造された車が対象）');
});
test('a number that only a part fitted later brings in says so, and the other numbers do not', () => {
  const name = (notices, lang) => noticeName({ evidence_type: 'recall', notices }, lang);
  const part = { id: '4594', filed: '2019-10-31', spare: true }, other = { id: '4595', filed: '2019-10-31' };
  assert.equal(name([part], 'en'), 'Recall 4594 (filed 2019-10-31, only if an affected part was fitted later)');
  // Numbers of the same day do not share the bracket then.
  assert.equal(name([part, other], 'en'), 'Recalls 4594 (filed 2019-10-31, only if an affected part was fitted later), 4595 (2019-10-31)');
  assert.equal(name([other, part], 'ja'), 'リコール 4595（2019年10月31日届出）、4594（2019年10月31日、該当の部品が後から付いた車だけ）');
  // A last build year that all of them share still stands once.
  assert.equal(name([part, other].map(n => ({ ...n, until: 2021 })), 'en'),
    'Recalls 4594 (filed 2019-10-31, only if an affected part was fitted later), 4595 (2019-10-31), both for cars built in 2021 or earlier');
});
test('the brief says it in the overview and in the section, and explains once why the notice is listed', () => {
  const source = car();
  source.profiles[0].entry_windows.unnumbered = [rows('AA1', 2010, 2016)];
  const make = (lang, year) => makeBrief(source, { vehicle: 'made-up', code: 'AA1', year: year && String(year), market: 'Japan', lang }, options);
  const count = (text, part) => text.split(part).length - 1;
  for (const [lang, overview, sections, why, mark] of [
    ['en', ['1. Recall 9002 (filed 2018-05-20, for cars built in 2016 or earlier): Title several', '2. Recall 9004 (filed 2016-07-07): Title plain', '3. Service campaign (for cars built in 2016 or earlier): Title unnumbered'],
      ['Notice IDs: 9002 (filed 2018-05-20, for cars built in 2016 or earlier)', 'Service campaign — not a recall; for cars built in 2016 or earlier'],
      'If 2017 is the year of registration, the car may have been built in 2016. That is why notices for cars built in 2016 or earlier are listed. ' +
        'Ask when the car was built, or have the chassis number checked.', /or earlier|year of registration/],
    ['ja', ['1. リコール 9002（2018年5月20日届出、2016年までに製造された車が対象）：Title several', '2. リコール 9004（2016年7月7日届出）：Title plain', '3. サービスキャンペーン（2016年までに製造された車が対象）：Title unnumbered'],
      ['届出番号: 9002（2018年5月20日届出、2016年までに製造された車が対象）', 'サービスキャンペーン（リコールではありません）。2016年までに製造された車が対象'],
      '2017年が初度登録年なら、2016年に製造された車かもしれません。そのため、2016年までに製造された車が対象のものも載せています。' +
        'いつ製造された車かを尋ねるか、車台番号で対象かどうかを確認してもらってください。', /までに製造された車が対象|初度登録年なら/],
  ]) {
    const late = make(lang, 2017);
    assert.equal(late.notes.filter(note => note === why).length, 1, 'the page shows the notes too');
    for (const text of [late.text, late.worksheetText]) {
      assert.ok(text.includes(`\n${overview.join('\n')}\n`), text);
      for (const line of sections) assert.equal(count(text, `\n${line}\n`), 1, line);
      assert.equal(count(text, why), 1);
    }
    // A year inside the rows, a year without late notices and an unknown year need no word about it.
    for (const year of [2016, 2018, '']) for (const text of [make(lang, year).text, make(lang, year).worksheetText]) assert.doesNotMatch(text, mark, `${lang} ${year}`);
  }
});
test('the explanation of the references that are not attached tells what was compared', () => {
  const lead = (lang, code, year) => {
    const { text, worksheetText } = makeBrief(car(), { vehicle: 'made-up', code, year, market: 'Japan', lang }, options);
    const [a, b] = [text, worksheetText].map(x => x.split(lang === 'ja' ? '### 添付していない資料\n' : '### Not attached\n')[1].split('\n')[0]);
    assert.equal(a, b);
    return a;
  };
  assert.equal(lead('en', 'AA1', '2018'), 'These references cover only other codes or production years of this vehicle, not the ones entered, even if the car was built one year earlier. If the code or the year is uncertain, check them as well.');
  assert.equal(lead('ja', 'AA1', '2018'), '次の資料は、この車種のうち入力とは別の型式・製造年だけが対象です。入力した年の前の年に製造された車だったとしても、対象に入りません。型式や年が不確かな場合は、こちらも確認してください。');
  // Without a year there is no year before it.
  const only = car();
  only.profiles[0].entry_windows.plain = [rows('AA1', 2010, 2020)];
  for (const [lang, text] of [['en', 'These references cover only other codes or production years of this vehicle, not the ones entered. If the code or the year is uncertain, check them as well.'],
    ['ja', '次の資料は、この車種のうち入力とは別の型式・製造年だけが対象です。型式や年が不確かな場合は、こちらも確認してください。']]) {
    const brief = makeBrief(only, { vehicle: 'made-up', code: 'BB2', market: 'Japan', lang }, options);
    assert.ok(brief.worksheetText.includes(`\n${text}\n- Title plain`), brief.worksheetText);
  }
});
test('a notice that only a part fitted later brings to the car stands behind the equally serious ones, and before the less serious ones', () => {
  // 9002 lists AA1 of 2015 and 2016, but one of its parts can sit in an AA1 of any year. The campaign is less serious here.
  const windows = { 9001: [rows('AA1', 2010, 2010)], 9002: [rows('AA1', 2015, 2016), { ...rows('AA1', 2010, 2020), spare: true }], 9003: [] };
  const source = car({ unnumbered: reference('unnumbered', 'major', {}, 'service_campaign') });
  Object.assign(source.profiles[0], { notice_windows: { several: windows }, entry_windows: { several: [rows('AA1', 2010, 2020)] } });
  const order = (year, code = 'AA1') => select(code, year, source).references.map(x => (x.notices.map(n => n.id).join('+') || x.id) + (x.spare ? ' part' : ''));
  const first = ['9002', '9004', 'unnumbered'], behind = ['9004', '9002 part', 'unnumbered'];
  for (const year of [2012, 2013, 2014, 2018, 2020, 2021]) assert.deepEqual(order(year), behind, String(year));
  // A car of the listed years, or registered in the year after them, and one of an unknown year keep the order by date.
  for (const year of [2015, 2016, 2017]) assert.deepEqual(order(year), first, String(year));
  assert.deepEqual(order(), ['9002+9001', '9004', 'unnumbered']);
  assert.deepEqual([order(2012, ''), order(2016, '')], [behind, first], 'without a code');
  // Another notice of the entry that lists the car keeps the entry where it is.
  for (const year of [2010, 2011]) assert.deepEqual(order(year), ['9002+9001', '9004', 'unnumbered'], String(year));
  // The heading and the notice say it, and the two rows are one span of years. In an entry that stays where it is, the words stand
  // beside the number that they are about.
  for (const [lang, heading, built, notice, late, mixed] of [
    ['en', ' (most serious first, then newest, then notices about parts fitted later)', 'AA1 (built 2010–2020)', '9002 (filed 2018-05-20, only if an affected part was fitted later)',
      '9002 (filed 2018-05-20, for cars built in 2020 or earlier, only if an affected part was fitted later)', '9002 (filed 2018-05-20, only if an affected part was fitted later), 9001 (2014-01-10)\n'],
    ['ja', '（重大なものが先、同じ程度なら新しい順、後から付いた部品によるものはその後）', 'AA1（2010〜2020年製）', '9002（2018年5月20日届出、該当の部品が後から付いた車だけ）',
      '9002（2018年5月20日届出、2020年までに製造された車が対象、該当の部品が後から付いた車だけ）', '9002（2018年5月20日届出、該当の部品が後から付いた車だけ）、9001（2014年1月10日）\n']]) {
    const brief = year => makeBrief(source, { vehicle: 'made-up', code: 'AA1', year, market: 'Japan', lang }, options), { text, worksheetText, question } = brief('2013');
    for (const own of [text, worksheetText, question]) assert.ok(own.includes(`### ${messages[lang].overview}${heading}\n`), own);
    for (const own of [text, worksheetText, question]) assert.ok(own.includes(notice), own);
    assert.ok(brief('2021').text.includes(late), brief('2021').text);
    assert.ok(brief('2010').text.includes(mixed), brief('2010').text);
    for (const year of ['2015', '2017', '']) assert.ok(!brief(year).text.includes(messages[lang].spare), year);
    assert.ok(question.split('Title several\n')[1].split('\n####')[0].includes(`${messages[lang].covered}: ${built}\n`), question);
  }
});
test('the overview and the section of a reference show the same numbers, and the section names the others', () => {
  for (const [lang, first, line, others] of [
    ['en', ' (newest first)\n1. Recall 9002 (filed 2018-05-20): Title several\n', 'Notice IDs: 9002 (filed 2018-05-20)\n', '9001, 9003\n'],
    ['ja', '（新しい順）\n1. リコール 9002（2018年5月20日届出）：Title several\n', '届出番号: 9002（2018年5月20日届出）\n', '9001, 9003\n']]) {
    const brief = makeBrief(car(), { vehicle: 'made-up', code: 'AA1', year: '2015', market: 'Japan', lang }, options);
    for (const text of [brief.text, brief.worksheetText]) {
      assert.ok(text.includes(`### ${messages[lang].overview}${first}`), text);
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
  const [critical, older, major, part] = [['a', 'critical', '2020-02-02'], ['b', 'critical', '2010-01-01'], ['c', 'major', '2024-04-04'], ['d', 'critical', '2025-05-05']]
    .map(([id, severity, filed]) => ({ ...reference(id, severity, { 9001: filed }), notices: [{ id: '9001', filed }], ...(id === 'd' ? { spare: true } : {}) }));
  for (const [lang, plain, newest, serious, later] of [['en', '', ' (newest first)', ' (most serious first, then newest)', ', then notices about parts fitted later)'],
    ['ja', '', '（新しい順）', '（重大なものが先、同じ程度なら新しい順）', '、後から付いた部品によるもの']]) {
    assert.equal(overviewTitle([critical], lang), messages[lang].overview + plain, 'one line has no order');
    assert.equal(overviewTitle([critical, older], lang), messages[lang].overview + newest);
    assert.equal(overviewTitle([critical, older, major], lang), messages[lang].overview + serious);
    // Only where a notice about a part stands behind others that are as serious, the heading says so.
    assert.equal(overviewTitle([part, major], lang), messages[lang].overview + serious);
    for (const [list, order] of [[[critical, older, part], newest], [[older, part, major], serious]]) {
      assert.ok(overviewTitle(list, lang).startsWith(messages[lang].overview + order.slice(0, -1) + later), overviewTitle(list, lang));
    }
  }
  // What the heading says holds for every car and year of the library.
  const severities = ['critical', 'major', 'annoyance'];
  for (const profile of data.profiles) for (const { code, years: [first, last] } of [...profile.variants, { years: [0, 0] }]) for (let year = first; year <= last; year += 1) {
    const { references } = selectReferences(data, { vehicle: profile.id, code, year: year ? String(year) : '', market: 'Japan' });
    let behind = false;
    references.slice(1).forEach((entry, i) => {
      const step = severities.indexOf(entry.severity) - severities.indexOf(references[i].severity), parts = Boolean(entry.spare) - Boolean(references[i].spare);
      assert.ok(step > 0 || (step === 0 && (parts > 0 || (parts === 0 && (entry.notices[0]?.filed ?? '') <= (references[i].notices[0]?.filed ?? '')))), `${profile.id} ${code} ${year} ${entry.id}`);
      behind ||= step === 0 && parts > 0;
    });
    assert.equal(/parts fitted later/.test(overviewTitle(references, 'en')), behind, `${profile.id} ${code} ${year}`);
  }
});

// The reviewed cars. The rows of the notices stand in the comments of data/vehicle-profiles.yaml.
const shown = (vehicle, year, entry) => selectReferences(data, { vehicle, year: year && String(year), market: 'Japan' })
  .references.find(x => x.id === entry)?.notices.map(n => n.until ? `${n.id} until ${n.until}` : n.id);
test('the RX-8 never gets the Atenza notices, and its own only in their years', () => {
  const ring = 'mazda-rx8-atenza-fuel-tank-pump-ring', airbag = 'mazda-rx8-atenza-gg-gy-takata-airbags';
  const expected = {
    // 3916 to 2008-02-16, 5013 from 2008-01-08; 3585 to 2008-02-16, 4594 to 2003-06-27.
    2003: [['3916'], ['4594', '3585']], 2004: [['3916'], ['4594 until 2003', '3585']], 2005: [['3916'], ['3585']], 2006: [['3916'], ['3585']],
    2007: [['3916'], ['3585']], 2008: [['5013', '3916'], ['3585']], 2009: [['5013', '3916 until 2008'], ['3585 until 2008']], 2010: [['5013'], undefined],
    2011: [['5013'], undefined], 2012: [['5013'], undefined], '': [['5013', '3916'], ['4594', '3585']],
  };
  for (const vehicle of ['LA-SE3P', 'ABA-SE3P', 'RX-8']) for (const [year, [rings, airbags]] of Object.entries(expected)) {
    assert.deepEqual([shown(vehicle, year, ring), shown(vehicle, year, airbag)], [rings, airbags], vehicle + '/' + year);
  }
  // The newest first: 5920 (2026), 4045 (2017), 3916 (2016), 3585 (2015). Other recalls of the RX-8 can join them.
  const known = ['5920', '4045', '3916', '3585'];
  const brief = makeBrief(data, { vehicle: 'ABA-SE3P', year: '2005', market: 'Japan', lang: 'ja' }, options);
  const overview = brief.worksheetText.split(/### 確認したいリコールなど（.*?順）\n/)[1].split('\n\n')[0].split('\n');
  assert.deepEqual(overview.map(line => line.match(/\d{4}(?=（)/)?.[0]).filter(id => known.includes(id)), known);
});
test('the Atenza gets the Takata notices of its build year and the pump ring recall 5013 only', () => {
  const ring = 'mazda-rx8-atenza-fuel-tank-pump-ring', airbag = 'mazda-rx8-atenza-gg-gy-takata-airbags';
  const early = ['4594', '3585'], expected = {
    // 3585 and 4594 to May 2005, 3580 from May 2005 to March 2006, 3769 from April 2006, 4595 from May 2005; both to November 2007.
    2002: early, 2003: early, 2004: early, 2005: ['4594', '4595', '3585', '3580'],
    2006: ['4594 until 2005', '4595', '3769', '3585 until 2005', '3580'], 2007: ['4595', '3769', '3580 until 2006'],
    '': ['4594', '4595', '3769', '3585', '3580'],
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
  for (const [year, ids] of Object.entries({ 2008: ['3765', '3162'], 2009: ['3765', '3162 until 2008'], 2010: ['3765'], 2011: ['3765'], 2012: ['3765'], '': ['3765', '3162'] })) {
    assert.deepEqual(shown('DBA-MH23S', year, ac), ids, String(year));
  }
  // 4735 from March 2019 to March 2020, 4956 from March 2019 to December 2020.
  for (const code of ['B33W', 'B36W', 'B43W', 'B46W']) {
    for (const year of [2019, 2020, '']) assert.deepEqual(shown(code, year, booster), ['4956', '4735'], code + '/' + year);
    assert.deepEqual(shown(code, 2021, booster), ['4956 until 2020', '4735 until 2020'], code);
    assert.equal(shown(code, 2022, booster), undefined);
  }
});
test('the RX-8 recalls whose rows end on the same day end together', () => {
  // Airbag 3585, pump rings 3916 (in one entry with 5013) and fuel pump 4045: all for cars built up to 2008-02-16.
  const ends = year => selectReferences(data, { vehicle: 'ABA-SE3P', year: String(year), market: 'Japan' }).references
    .flatMap(entry => entry.notices).filter(n => ['3585', '3916', '4045'].includes(n.id)).map(n => `${n.id} ${n.until ?? 'in its rows'}`).sort();
  assert.deepEqual(ends(2008), ['3585 in its rows', '3916 in its rows', '4045 in its rows']);
  assert.deepEqual(ends(2009), ['3585 2008', '3916 2008', '4045 2008']);
  assert.deepEqual(ends(2010), []);
});
test('a late registration keeps the recall of the last cars, also after the last year of the profile', () => {
  // Vehicle, year of registration, notice, last build year. The rows end between September and December.
  for (const [vehicle, year, id, until] of [['5BA-B33W', 2021, '4956', 2020], ['5BA-B46W', 2021, '4956', 2020], ['DBA-GH5FW', 2010, '5920', 2009],
    ['LDA-KE2FW', 2016, '3877', 2015], ['4AA-MK54S', 2025, '5635', 2024], ['4AA-MK94S', 2025, '5635', 2024], ['6BA-JF5', 2025, '改-711', 2024],
    ['6BA-JF3', 2024, '5613', 2023], ['LA-SE3P', 2013, '5013', 2012]]) {
    const notices = selectReferences(data, { vehicle, year: String(year), market: 'Japan' }).references.flatMap(entry => entry.notices);
    assert.equal(notices.find(n => n.id === id)?.until, until, vehicle + '/' + year);
  }
  const jf5 = lang => makeBrief(data, { vehicle: '6BA-JF5', year: '2025', market: 'Japan', lang }, options).worksheetText;
  assert.match(jf5('en'), /\n\d\. Improvement measure 改-711 \(filed 2025-01-31, for cars built in 2024 or earlier\): /);
  assert.match(jf5('ja'), /\n\d\. 改善対策 改-711（2025年1月31日届出、2024年までに製造された車が対象）：/);
  // The name alone stands for the older generation here, and a 2024 N-BOX is usually a JF5.
  for (const [vehicle, year] of [['N-BOX', 2024], ['Wagon R', 2013], ['CX-5', 2017], ['Step WGN', 2016], ['Aqua', 2022]]) {
    assert.equal(selectReferences(data, { vehicle, year: String(year), market: 'Japan' }).status, 'outside-years', vehicle + '/' + year);
  }
});
test('the CX-7 and the Atenza GH get recall 4291 only with the codes and years of its 18 cars', () => {
  const both = ['4291', '3938'], first = ['3938'], after = ['3938 until 2009'], bothAfter = ['4291 until 2009', ...after];
  // 3938 has a row for every code: the CX-7 from October 2006, the Atenza from December 2007 or January 2008, all to 2009.
  // 4291: ER3P 2006-10-19 to 2008-06-02, GH5FP, GH5FS and GH5FW 2007-12-12 to 2007-12-14, GHEFP 2009-06-09, GHEFW 2007-12-12 to 2009-07-03.
  const december = { 2007: both, 2008: ['4291 until 2007', '3938'], 2009: first, 2010: after, '': both }, never = { 2008: first, 2009: first, 2010: after, '': first };
  const expected = {
    ER3P: { 2006: both, 2007: both, 2008: both, 2009: ['4291 until 2008', '3938'], 2010: after, '': both }, GH5FP: december, GH5FS: december, GH5FW: december,
    GHEFP: { 2007: first, 2008: first, 2009: both, 2010: bothAfter, '': both }, GHEFW: { 2007: both, 2008: both, 2009: both, 2010: bothAfter, '': both },
    GHEFS: { 2007: first, ...never }, GH5AP: never, GH5AS: never, GH5AW: never,
  };
  for (const [code, years] of Object.entries(expected)) for (const [year, ids] of Object.entries(years)) {
    assert.deepEqual(shown(code, year, 'mazda-cx7-atenza-gh-takata-passenger-airbag'), ids, code + '/' + year);
  }
  for (const code of Object.keys(expected)) assert.equal(shown(code, 2011, 'mazda-cx7-atenza-gh-takata-passenger-airbag'), undefined, code);
});
test('the list of the page and a name with a code need no model code in the year after the last production year', () => {
  const select = (vehicle, year, chosen) => selectReferences(data, { vehicle, chosen, year: String(year), market: 'Japan' });
  const marks = result => result.references.flatMap(entry => entry.notices.length ? entry.notices : [{ id: entry.evidence_type, until: entry.until }]);
  for (const profile of data.profiles) {
    const last = Math.max(...profile.variants.map(v => v.years[1])), result = select(profile.id, last + 1, true);
    assert.equal(result.status, 'candidate', profile.id);
    for (const { id, until } of marks(result)) assert.equal(until, last, profile.id + ' ' + id);
    assert.equal(select(profile.id, last + 2, true).status, 'outside-years', profile.id);
  }
  // The last recall and the warranty extension of the Wagon R MH23S run to 2012, and the next Wagon R has the same family name.
  for (const vehicle of ['Suzuki Wagon R MH23S', 'スズキ ワゴンR MH23S', 'MH23S']) {
    assert.deepEqual(marks(select(vehicle, 2013)).filter(x => ['3765', 'warranty_extension', '3162'].includes(x.id)).map(x => `${x.id} ${x.until}`), ['3765 2012', 'warranty_extension 2012'], vehicle);
  }
  assert.deepEqual([select('Wagon R', 2013).status, select('Wagon R', 2013).until], ['outside-years', 2012]);
  // Between two production windows a family name cannot mean the next generation.
  for (const [vehicle, id] of [['N-WGN', '5613'], ['N-BOX JOY', '5613'], ['N-BOX JOY', '改-711']]) {
    assert.equal(marks(select(vehicle, 2025)).find(x => x.id === id)?.until, 2024, vehicle + ' ' + id);
  }
});
test('the 86 and the BRZ keep recall 5434 for every year, and get its forerunner 4994 only for 2018 builds', () => {
  const pump = 'subaru-low-pressure-fuel-pump', springs = 'toyota-86-subaru-brz-valve-spring';
  // No row of 5434 has an 86 built before July 2017, but an older car can have an affected replacement pump.
  // 4994: ZN6 and ZC6 2018-04-06 to 2018-11-05, no SKE and no GTE row. 4361 (valve springs): ZN6 and ZC6 to 2013-07-02.
  const first = { 2018: ['4994'], 2019: ['4994 until 2018'], '': ['4994'] };
  const spring = { 2012: ['4361'], 2013: ['4361'], 2014: ['4361 until 2013'], '': ['4361'] };
  // The last row of a BRZ is of July 2020, in recall 5376.
  for (const [code, last] of [['ZN6', 2019], ['ZC6', 2020]]) {
    for (const year of [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, last, '']) {
      assert.deepEqual([shown(code, year, pump), shown(code, year, springs)], [['5434', ...first[year] ?? []], spring[year]], code + '/' + year);
    }
    assert.deepEqual(shown(code, last + 1, pump), [`5434 until ${last}`], code);
    for (const year of [2010, 2011, last + 2, last + 3]) assert.equal(shown(code, year, pump), undefined, code + '/' + year);
  }
  for (const code of ['5AA-SKE', '5AA-GTE']) {
    for (const year of [2018, 2019, '']) assert.deepEqual(shown(code, year, pump), ['5434'], code + '/' + year);
    assert.deepEqual(shown(code, 2020, pump), ['5434 until 2019'], code);
    assert.equal(shown(code, 2021, pump), undefined, code);
  }
});
// Rows of the i-DCD recalls: 3254 and 3278 GP5 of 2013, 3312, 3391 and 3457 all four codes to 2014, 3630 only the Vezel. 614 redoes a part of 558 (RP from November 2016).
test('the early i-DCD hybrids and the Step WGN get only the numbers that can apply to their code and year', () => {
  const idcd = 'honda-idcd-dct-judder', stay = 'honda-stepwgn-nbox-plus-tailgate-stay';
  const late = ids => ids.map(id => id + ' until 2014');
  for (const [vehicle, years, ids, first = []] of [
    ['DAA-GP5', [2013, ''], ['3457', '3391', '3312'], ['3278', '3254']], ['DAA-GP6', [2014, ''], ['3457', '3391', '3312']],
    ['DAA-RU3', [2013, 2014, ''], ['3630', '3457', '3391', '3312']], ['DAA-RU4', [2013, 2014, ''], ['3630', '3457', '3391', '3312']]]) {
    for (const year of years) assert.deepEqual(shown(vehicle, year, idcd), [...ids, ...first], vehicle + '/' + year);
    // The first two recalls end with builds of 2013, the others with builds of 2014.
    assert.deepEqual(shown(vehicle, 2014, idcd), [...ids, ...first.map(id => id + ' until 2013')], vehicle);
    assert.deepEqual(shown(vehicle, 2015, idcd), late(ids), vehicle);
    for (const year of [2016, 2017]) assert.equal(shown(vehicle, year, idcd), undefined, vehicle + '/' + year);
    // The service campaign of 2019 has no notice number and stays with the later cars.
    for (const year of [2015, 2016, 2017]) assert.deepEqual(shown(vehicle, year, 'honda-idcd-first-gear-clutch'), [], vehicle + '/' + year);
  }
  for (const code of ['RK1', 'RK2', 'RK5', 'RK6']) for (const year of [2009, 2012, 2015, '']) assert.deepEqual(shown(code, year, stay), ['改-558'], code + '/' + year);
  for (const code of ['RP1', 'RP2', 'RP3', 'RP4']) {
    // The rows of 614 begin in November 2016, but one of its spare stays can sit in a car of 2015.
    for (const year of [2015, 2016, 2017, 2018, '']) assert.deepEqual(shown(code, year, stay), ['改-614', '改-558'], code + '/' + year);
  }
  for (const year of [2017, 2018]) assert.deepEqual(shown('6AA-RP5', year, stay), ['改-614', '改-558'], String(year));
});
test('the 80 series keeps recall 5404 for every year, and gets its forerunners only in their build years', () => {
  const pump = 'toyota-voxy-noah-esquire-80-fuel-pump';
  // 4683: petrol, September to December 2014. 4830: June to December 2018. An affected replacement pump (5404) can sit in any car.
  const petrol = { 2013: ['5404'], 2020: ['5404'], 2021: ['5404'], 2022: ['5404 until 2021'], 2014: ['5404', '4683'], 2015: ['5404', '4683 until 2014'], 2016: ['5404'], 2017: ['5404'], 2018: ['5404', '4830'], 2019: ['5404', '4830 until 2018'], '': ['5404', '4830', '4683'] };
  const hybrid = { 2015: ['5404'], 2017: ['5404'], 2018: ['5404', '4830'], 2019: ['5404', '4830 until 2018'], 2020: ['5404'], 2021: ['5404'], 2022: ['5404 until 2021'], '': ['5404', '4830'] };
  for (const [codes, expected] of [[['ZRR80G', 'ZRR80W', 'ZRR85G', 'ZRR85W'], petrol], [['ZWR80G', 'ZWR80W'], hybrid]]) {
    for (const code of codes) for (const [year, ids] of Object.entries(expected)) assert.deepEqual(shown(code, year, pump), ids, code + '/' + year);
  }
  assert.deepEqual(shown('ZWR80G', 2013, pump), ['5404']);
  assert.deepEqual(shown('ZRR80W', 2020, pump), ['5404']);
});
test('the Sienta Hybrid keeps recall 5131 for every year, and its forerunner 4521 for the builds up to 2018', () => {
  const water = 'toyota-sienta-nhp170g-cowl-louver-water';
  for (const year of [2015, 2016, 2017, 2018, '']) assert.deepEqual(shown('NHP170G', year, water), ['5131', '4521'], String(year));
  assert.deepEqual(shown('NHP170G', 2019, water), ['5131', '4521 until 2018']);
  for (const year of [2020, 2021, 2022]) assert.deepEqual(shown('NHP170G', year, water), ['5131'], String(year));
  assert.deepEqual(shown('NHP170G', 2023, water), ['5131 until 2022']);
});
test('recall 4264 (airbag sensors) is shown for the Sienta only', () => {
  const airbag = 'toyota-voxy-noah-sienta-prius-airbag-sensors';
  // 4185 has rows for all three cars, 4264 adds Sientas built 2015-09-12 to 2015-09-16.
  for (const code of ['NHP170G', 'NSP170G', 'NSP172G', 'NCP175G']) for (const year of [2015, '']) assert.deepEqual(shown(code, year, airbag), ['4264', '4185'], code + '/' + year);
  for (const code of ['ZRR80G', 'ZRR80W', 'ZRR85G', 'ZRR85W', 'ZWR80G', 'ZVW50', 'ZVW51', 'ZVW55']) for (const year of [2015, '']) assert.deepEqual(shown(code, year, airbag), ['4185'], code + '/' + year);
});
test('a number is left out only with a reason, and never without being named', () => {
  let left = 0, late = 0, away = 0, parts = 0;
  // Up to the year after the last production year of the code.
  for (const profile of data.profiles) for (const { code, years: [first, last] } of profile.variants) for (let year = first - 2; year <= last + 3; year += 1) {
    const { status, references, omitted, text } = makeBrief(data, { vehicle: profile.id, code, year: String(year), market: 'Japan' }, options);
    const built = when => profile.variants.some(v => v.code === code && v.years[0] <= when && v.years[1] >= when);
    if (!built(year) && !built(year - 1)) {
      assert.deepEqual([status, references], ['outside-years', []], `${profile.id} ${code} ${year}`);
      continue;
    }
    assert.equal(status, 'candidate', `${profile.id} ${code} ${year}`);
    // The explanation stands there exactly when something is marked, also if that has no number (Aqua of 2022, Step WGN RK of 2016).
    assert.equal(text.includes(`\nIf ${year} is the year of registration`), references.some(x => x.until || x.notices.some(n => n.until)), `${profile.id} ${code} ${year}`);
    assert.deepEqual([...references, ...omitted].map(x => x.id).sort(), [...profile.entry_ids].sort(), `${profile.id} ${code} ${year}`);
    const row = (entry, id, built) => (profile.notice_windows?.[entry.id]?.[id] ?? profile.entry_windows?.[entry.id] ?? profile.variants)
      .some(w => w.code === code && w.years[0] <= built && w.years[1] >= built);
    for (const entry of references) {
      const here = `${profile.id} ${code} ${year} ${entry.id}`, ids = entry.notices.map(n => n.id);
      assert.equal(ids.length > 0, entry.campaign_ids.length > 0, here);
      // A row for the year entered, or one that ended in the year before; then the reader is told.
      for (const { id, until } of entry.notices) {
        assert.ok(row(entry, id, until ?? year), here + ' ' + id);
        if (until) assert.deepEqual([until, row(entry, id, year)], [year - 1, false], here + ' ' + id);
        late += until ? 1 : 0;
      }
      const others = entry.campaign_ids.filter(id => !ids.includes(id));
      for (const id of others) {
        // No row for this code in the year entered or in the year before.
        assert.ok(!row(entry, id, year) && !row(entry, id, year - 1), here + ' ' + id);
        left += 1;
      }
      // The words about a part stand beside a number if this car is only in rows with `spare`, also where another number of the entry lists it.
      for (const { id } of entry.notices) {
        const listed = (profile.notice_windows?.[entry.id]?.[id] ?? profile.entry_windows?.[entry.id] ?? profile.variants)
          .some(w => !w.spare && w.code === code && w.years[0] <= year && w.years[1] >= year - 1);
        assert.equal(new RegExp(`${id}[^(]*\\([^)]*only if an affected part was fitted later\\)`).test(noticeName(entry, 'en')), !listed, here + ' ' + id);
        parts += listed ? 0 : 1;
      }
      const section = text.split(`### ${entry.localized.en.title}\n`)[1].split('\n### ')[0];
      assert.equal(section.includes(`${messages.en['other-notices']}: ${others.join(', ')}\n`), others.length > 0, here);
      assert.equal(/for cars built in \d+ or earlier/.test(section), entry.notices.some(n => n.until) || Boolean(entry.until), here);
      if (!ids.length && entry.until) assert.deepEqual([entry.until, row(entry, undefined, year)], [year - 1, false], here);
    }
    for (const entry of omitted) for (const id of entry.campaign_ids.length ? entry.campaign_ids : [undefined]) {
      assert.ok(!row(entry, id, year) && !row(entry, id, year - 1), `${profile.id} ${code} ${year} ${entry.id} ${id}`);
      away += 1;
    }
  }
  assert.ok(left > 0 && late > 0 && away > 0 && parts > 0);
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
