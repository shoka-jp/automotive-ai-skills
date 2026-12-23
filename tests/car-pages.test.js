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
// Each card shows the first point of the checklist without the sentences that the box at the top of the page says for every notice
// (IN_THE_BOX in scripts/build_car_pages.py; tests/test_car_pages.py has examples). Here: its sentences and those of the whole point.
const split = { en: text => text.split(/(?<=[.!?]) (?=["“]?[A-Z])/), ja: text => text.split(/(?<=。)(?![」）])/) };
const cards = Object.entries(pages.entries).flatMap(([id, entry]) => ['en', 'ja'].map(lang => {
  const parts = text => split[lang](text).filter(Boolean).map(sentence => sentence.replaceAll('改善', '修理'));
  return { id, lang, cars: entry[lang].cars, check: entry[lang].check, kept: parts(entry[lang].check ?? ''), all: parts(data.entries[id].localized[lang].checks[0]), full: data.entries[id].localized[lang].checks[0] };
}));
test('a card does not repeat what the box at the top of the page says for every notice', () => {
  const box = { en: /chassis number|recall lookup|2026-04-01|\btwo weeks\b|\bfree\b|call centre/i, ja: /車台番号|リコール対象検索|2026年4月1日|2週間|無料|コールセンター/ };
  for (const { id, lang, check = '' } of cards) assert.doesNotMatch(check, box[lang],
    `${id}/${lang}: give the lookup, what 実施済 means and that the repair is free a sentence each, in the words of the other entries (IN_THE_BOX in scripts/build_car_pages.py). What is special about this notice follows in sentences of its own`);
  for (const [id, { en, ja }] of Object.entries(pages.entries)) assert.equal('check' in en, 'check' in ja, `${id}: only one language has a sentence that is not in the box`);
  // The box has to say it, or nobody does: look for the number in the lookup, what "done" means and when it is missing, the free repair, the
  // records, a dealer for the rest. tests/brief-browser.mjs finds the same on every built page, with the word and the delay of its maker.
  const [, ...texts] = read('_data/car_texts.yml').split(/^(?:en|ja):$/m), steps = texts.map(text => text.match(/^  steps:\n((?: {4}.*\n)+)/m)[1]);
  for (const [i, sentences] of [['look for these numbers:', 'look for the numbers of the notices below', 'DONE means this repair is done', 'A repair before SINCE may not show DONE; then the record counts',
    'The repair is free', 'リコールなどの作業記録を見せてください', 'If nothing shows that a repair is done, call the nearest MAKER dealer', 'some cars are not affected'],
  ['この番号を探します：', '下のリコールなどの番号を探します', '「DONE」は、その修理が済んだという意味です', 'SINCEより前の修理は「DONE」と出ないことがあり、そのときは記録が頼りです',
    '修理は無料です', 'リコールなどの作業記録を見せてください', '済んだと確かめられない番号があれば、MAKERの販売店に電話する', '対象外の車もあります']].entries()) {
    for (const sentence of sentences) assert.ok(steps[i].includes(sentence), `the steps in _data/car_texts.yml no longer say “${sentence}”, and the cards leave it out (IN_THE_BOX in scripts/build_car_pages.py)`);
  }
  // Both kinds exist: cards with a line and cards without one.
  for (const without of [true, false]) assert.ok(cards.filter(({ check }) => !check === without).length >= 40, String(without));
});
test('the box names the numbers of its page, the newest first', () => {
  for (const { id } of data.profiles) {
    const { numbers, differ, items } = pages.cars[id], filed = new Map(selectReferences(data, { vehicle: id, ...Japan }).references.flatMap(x => x.notices).map(x => [x.id, x.filed]));
    assert.deepEqual([...numbers].sort(), [...filed.keys()].sort(), `${id}: the numbers of the brief`);
    const dates = numbers.map(number => filed.get(number));
    assert.deepEqual(dates, [...dates].sort().reverse(), id);
    if (items.flatMap(x => x.groups).filter(x => x.notices.length).length < 2) assert.equal(differ, false, id);
  }
  assert.deepEqual([pages.cars.nbox.numbers, pages.cars.nbox.differ], [['5823', '5667', '5613', '5423'], true]);
  assert.deepEqual([pages.cars['kicks-p15'].numbers.sort(), pages.cars['kicks-p15'].differ], [['5350', '5352'], false], 'both for the same codes and years');
  // Both forms of the sentence exist: up to six numbers, and more.
  for (const many of [false, true]) assert.ok(Object.values(pages.cars).filter(({ numbers }) => numbers.length > 6 === many).length >= 5, String(many));
});
test('a card keeps every other sentence of the first point, and loses no date, code or number', () => {
  const inTheBox = { en: /chassis number|\blook for\b|\blookup\b|実施済|finished repair|\bfree\b|ask for the record|call centre/i, ja: /車台番号|探す|とくに見るのは|検索|実施済|概要が表示され|目印が付かない|無料|コールセンター/ };
  const words = /\d{4}-\d\d-\d\d|\d{4}年(?:\d+月(?:\d+日)?)?|(?:\d+ )?(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}|[A-Z]+-?\d+[A-Z]*|\d[\d-]+/g;
  const paged = new Set(data.profiles.flatMap(profile => profile.variants.map(({ code }) => code)));
  const phones = Object.values(data.recall_lookups.makers).map(({ phone }) => phone);
  for (const { id, lang, cars, check, kept, all, full } of cards) {
    assert.deepEqual(kept, all.filter(sentence => kept.includes(sentence)), `${id}/${lang}: the same sentences in the same order`);
    for (const sentence of all) if (!kept.includes(sentence)) assert.match(sentence, inTheBox[lang], `${id}/${lang}: the box does not say this`);
    // The card itself shows the numbers of the entry, the codes of each car with their years, and the cars with the months in which they were built.
    const codes = Object.values(pages.cars).flatMap(car => car.items).filter(item => item.entry === id).flatMap(item => item.groups).flatMap(group => group.rows).flatMap(row => row.codes);
    const shown = [check, cars, ...codes, ...data.entries[id].campaign_ids, ...phones, '2026-04-01', '2026年4月1日'].join(' ');
    for (const [word] of full.matchAll(words)) assert.ok(shown.includes(word) || (/^[A-Z]/.test(word) && !paged.has(word)), `${id}/${lang}: the page says nothing about ${word}`);
  }
});
test('what stays on a card makes sense without the sentence before it', () => {
  const loose = { en: /^(?:It|They|These|Those|That|There|Then|Both)\b|\bif (?:it|one|one of them) is (?:still )?(?:open|done)\b|\beven then\b|(?<!\bis open, )\bhave it done\b/i, ja: /^(?:どれか|どちら|これら|それ|その|この\d+件|次に|まだ)/ };
  for (const { id, lang, kept, all } of cards) all.forEach((sentence, i) => {
    if (kept.includes(sentence) && !kept.includes(all[i - 1])) assert.doesNotMatch(sentence, loose[lang], `${id}/${lang}: the card leaves out the sentence before this one, so name what it is about`);
  });
  // Not every reader of an English card knows the word from the box.
  for (const { id, lang, check = '' } of cards) if (lang === 'en') assert.doesNotMatch(check, /"実施済み?"(?! \(done\))/, id);
  // Like the box, the card says 修理. 改善 stays only in 改善対策 and in quotations.
  for (const { id, lang, check = '' } of cards) if (lang === 'ja') assert.doesNotMatch(check.replace(/「[^」]*」/g, ''), /改善(?!対策)/, id);
});
test('a card is short, because the checklist shows it below the line of each folded notice', () => {
  for (const { id, lang, check = '' } of cards) if (lang === 'ja') assert.ok(check.length <= 120,
    `${id}: ${check.length} characters. Leave the one thing that a buyer must know or do in the first point, in about 90 characters (180 in English), and move the rest to the second point`);
});
test('reviewed cards: what is special about a notice stays, what the box says does not', () => {
  const check = (id, lang = 'en') => pages.entries[id][lang].check;
  for (const id of ['honda-fit-gk-gp-fuel-pump', 'nissan-epower-blowby-hose', 'mitsubishi-ek-nissan-dayz-alternator-pulley', 'suzuki-spacia-hustler-crank-pulley-bolt']) for (const lang of ['en', 'ja']) assert.equal(check(id, lang), undefined, id);
  for (const [id, en, ja] of [
    ['honda-fuel-pump-recall-rework', /^A record of the fuel-pump recall 5423, .* does not rule out 5823\.$/, /^5423や.*5823の対象外とは言えない。$/],
    ['honda-n-series-egr-pipe', /^Check the dealer record even if the lookup says "実施済" \(done\): a program rewrite alone is only the interim step/, /^「実施済」と出ても、販売店の作業記録を確かめる。プログラムの書き換えだけなら暫定の処置/],
    ['toyota-voxy-noah-esquire-80-rear-seat-belts', /^The recall concerns petrol cars built from 21 August to 9 September 2019, /, /^対象は2019年8月21日〜9月9日に作られたガソリン車で、/],
    ['toyota-sienta-nhp170g-cowl-louver-water', /^"The recall about the water was done" is not enough, .* 5131 covers Sienta Hybrids built from May 2015 to March 2022, 4521 those built up to 3 September 2018\./, /^「水のリコールは済んでいる」だけでは足りない。.*5131の対象は2015年5月〜2022年3月、4521は2018年9月3日までに/],
    ['mazda-rx8-atenza-gg-gy-takata-airbags', /call a Mazda dealer before the car is driven any further, and leave the front passenger seat empty/, /それ以上走らせる前にマツダの販売店へ電話し、答えが出るまで助手席に人を乗せない/],
    ['nissan-serena-c26-power-distributor', /^A finished recall 4164 is not enough: /, /^リコール4164が済んでいるだけでは足りない。日産は、4164の修理では不十分だったとして/],
    ['subaru-low-pressure-fuel-pump', /^On a BRZ or 86 built April to November 2018, look for recall 4994 too\. If the car starts badly/, /^2018年4月〜11月製のBRZと86では、4994も探す。始動しにくい/],
    // What a buyer must know before driving or parking the car stays, although the lookup sentence before it goes.
    ['honda-idcd-dct-judder', /take a test drive only after you know that every recall that applies is done\.$/, /試乗は、当てはまるリコールがすべて済んだと分かってからにする。$/],
    ...['honda-stepwgn-freed-brake-master-cylinder', 'nissan-serena-c26-note-e12-start-button', 'nissan-serena-c26-fuel-sensor-pump', 'nissan-serena-c26-power-distributor', 'nissan-serena-c26-hybrid-cvt-belt']
      .map(id => [id, /is open, have it done before you drive the car or take it over\.$/, /未実施なら、乗る前、引き渡しを受ける前に修理を受けてもらう。$/]),
    ['suzuki-wagon-r-mh23s-4wd-drive-shaft', /set the parking brake firmly every time the car is parked/, /駐車するたびにパーキングブレーキをしっかりかけ/],
    ['mazda-rx8-atenza-cx7-airbag-inflator', /leave the front passenger seat empty until you have an answer\.$/, /答えが出るまで助手席に人を乗せない。$/],
    ['mitsubishi-ek-nissan-dayz-brake-booster-vacuum', /^Proof for 4735 is not proof for 4956/, /^4735の記録は、4956が済んだ証拠にならない/],
    // A campaign has no number, so the card names the day on which it began.
    ['toyota-aqua-nhp10-brake-actuator', /^Look for the service campaign \(サービスキャンペーン\) that began on 2025-06-20\. /, /^2025年6月20日に始まった「サービスキャンペーン」を探す。/],
  ]) { assert.match(check(id), en); assert.match(check(id, 'ja'), ja); }
});
test('a card with a number that the first point leaves out says which one counts', () => {
  let seen = 0;
  for (const [car, { items }] of Object.entries(pages.cars)) for (const { entry, groups } of items) for (const lang of ['en', 'ja']) {
    const numbers = groups.flatMap(({ notices }) => notices.map(({ id }) => id.replace('改-', '')));
    if (numbers.every(number => data.entries[entry].localized[lang].checks[0].includes(number))) continue;
    assert.ok(numbers.some(number => pages.entries[entry][lang].check?.includes(number)), `${car}: ${entry}/${lang} shows ${numbers} and does not say which one to ask for`);
    seen += 1;
  }
  assert.ok(seen > 0, 'the brake measures 661 and 693 beside 683 are such a case');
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
