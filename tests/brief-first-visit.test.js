// What somebody needs who sees the checklist tool for the first time: the car is found although the name is typed freely, nothing
// is left out because of a question that the list of cars already answers, and one thing has one name.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { coverage, detailsFor, makeBrief, makerOf, messages, selectReferences, whatHappens } from '../assets/js/brief-core.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const data = JSON.parse(read('assets/data/vehicle-brief.json'));
const pages = { en: read('tools/vehicle-brief.html'), ja: read('tools/vehicle-brief.ja.html') };
// As the page sends it: "Not listed, or not sure" with a typed name.
const typed = (vehicleName, more = {}) => ({ vehicle: 'other', vehicleName, market: 'unknown', task: 'buy', lang: 'ja', ...more });
const listed = (vehicleName, more) => (selectReferences(data, typed(vehicleName, more)).listed ?? []).map(p => p.id);

test('a typed name leads to the car in the list, however it is written', () => {
  for (const [name, ...ids] of [
    ['ホンダ N-BOX 2019年', 'nbox'], ['ホンダ N-BOX', 'nbox', 'nbox-jf5'], ['2019年式 ホンダ Ｎ‐ＢＯＸ カスタム', 'nbox'], ['Honda NBOX 2025', 'nbox-jf5'], ['N BOX 令和元年', 'nbox'],
    ['エヌボックス 平成30年', 'nbox'], ['NーBOX H30年', 'nbox'], ['トヨタ ヴォクシー 2016年', 'voxy-noah-esquire-80'], ['ボクシー', 'voxy-noah-esquire-80'], ['Toyota Noah 2016', 'voxy-noah-esquire-80'],
    ['日産 セレナ 2012', 'serena'], ['日産 セレナ 2019年', 'serena-c27-epower'], ['セレナe-POWER', 'serena-c27-epower'], ['Nissan Note 2018', 'note-e12-epower'],
    ['スズキ スペーシアベース', 'spacia-base-mk33v'], ['スペーシアギア 2020年', 'spacia-mk53s'], ['スバル インプレッサ 2019年', 'xv-gte'], ['Subaru XV', 'xv-gte'], ['ベゼル 2015', 'vezel-ru'],
    ['トヨタ 86', '86'], ['フリード＋ 2018年式', 'freed-gb'], ['ステップワゴン スパーダ 2011', 'stepwgn'], ['マツダ CX-5 2013', 'cx5'], ['ワゴンRスティングレー 2010', 'wagon-r'],
    // The code says more than the name.
    ['ホンダ N-BOX JF5', 'nbox-jf5'], ['ヴォクシー ZRR80', 'voxy-noah-esquire-80'], ['DBA-GK3', 'fit-gk-gp'], ['N-BOX JF3-1234567', 'nbox'],
    // Another car: a longer name, another maker, a year before or after the listed ones, a number that is a year.
    ['GR86'], ['マツダ CX-50'], ['スバル レガシィ ツーリングワゴン'], ['ホンダ N-BOX 2012年'], ['マツダ RX-8 2020'], ['86年式 カローラ'], ['1986 Toyota Corolla'], ['Outfitter'], ['notebook'],
    // Another car whose name contains a listed one.
    ['フィットシャトル 2014年'], ['Honda Fit Shuttle 2014'], ['プリウスα 2016'], ['Toyota Prius Alpha 2016'], ['プリウスPHV 2018'], ['N-BOX SLASH 2018'], ['N-BOXスラッシュ'], ['Ｎ－ＢＯＸ＋'], ['フリードスパイク 2016'],
    ['タントエグゼ 2013'], ['デイズ ルークス 2019'], ['ノート オーラ'], ['ワゴンRスマイル'], ['タウンエースノア'], ['インプレッサ WRX STI'],
    // Another generation: a full code in the name that no car of the list has. The code of the Camry is no Subaru XV.
    ['フィット GE6 2013年'], ['ホンダ N-BOX JF1'], ['ワゴンR MH34S 2012'], ['プリウス ZVW30'], ['ヴォクシー ZRR70G'], ['CX-5 KE5FW 2014'], ['フォレスター SK9 2019'], ['スバル インプレッサ GK3'], ['カムリ XV50'],
    ['日産 ノート E12 2018', 'note-e12-epower'], ['マツダ CX5 2013', 'cx5'], ['セレナ C27 2018', 'serena-c27-epower'], ['フィット 13G 2015', 'fit-gk-gp'], ['H27 フィット', 'fit-gk-gp'],
    // The first and the last year of the N-BOX JF3 in Japanese years: 2017 and 2023, and 2024 as the year of registration.
    ['N-BOX 平成28年'], ['N-BOX 平成29年', 'nbox'], ['N-BOX 令和6年', 'nbox', 'nbox-jf5'], ['N-BOX 令和7年', 'nbox-jf5'],
    ['トヨタ カローラ 2020年式'], ['Tesla Model 3'], ['三菱 デリカミニ'], ['ダイハツ ハスラー'], [''], ['2019年'], [undefined],
  ]) assert.deepEqual(listed(name), ids, String(name));
});

test('every car of the list is found by each of its names, in both languages', () => {
  const generation = p => p.label.en.match(/e-POWER/) ? ' e-POWER' : '';
  for (const profile of data.profiles) {
    const year = profile.variants[0].years[0];
    for (const label of Object.values(profile.label)) {
      // "Subaru XV / Impreza GTE (e-BOXER)": the maker, then the names, then the codes.
      const [maker, ...words] = label.split(' '), codes = profile.variants.map(v => v.code);
      const end = words.findIndex(word => { const [part] = word.match(/[A-Z0-9]+/) ?? ['']; return part.length > 1 && codes.some(code => code.includes(part)); });
      for (const name of words.slice(0, end < 0 ? words.length : end).join(' ').split(/ ?[/／・] ?/)) {
        for (const text of [`${maker} ${name}`, `${name} ${year}`, `${maker} ${name.replace(generation(profile), '')} ${year}年`]) assert.ok(listed(text).includes(profile.id), `${profile.id}: ${text}`);
      }
    }
  }
});

test('a code without its last letters is enough to be told where the car stands', () => {
  for (const [code, ...ids] of [['ZRR80', 'voxy-noah-esquire-80'], ['DBA-ZWR80', 'voxy-noah-esquire-80'], ['NSP170', 'sienta-170'], ['LA600', 'tanto'], ['KE2', 'cx5'], ['DBA-GK3', 'fit-gk-gp'], ['SKE', 'forester-ske'],
    ['ZVW30'], ['JF'], ['Z'], ['2019'], ['MK5', 'spacia-mk53s', 'spacia-mk54s']]) assert.deepEqual(listed('', { code }), ids, code);
  // Makers share codes: GK3 is a Honda Fit and a Subaru Impreza. A full code that is not in the list says that it is another generation.
  assert.deepEqual(listed('スバル インプレッサ', { code: 'GK3' }), []);
  assert.deepEqual(listed('ホンダ N-BOX', { code: 'JF1' }), []);
  // The year of registration: a car of 2024 can have been built in 2023.
  assert.deepEqual(listed('ホンダ N-BOX', { year: '2024' }), ['nbox', 'nbox-jf5']);
  assert.deepEqual(listed('ホンダ N-BOX', { year: '2025' }), ['nbox-jf5']);
});

test('whoever takes over a suggested car keeps the code and the year of the typed name', () => {
  const nbox = data.profiles.find(p => p.id === 'nbox');
  for (const [name, more, code, year] of [['ホンダ N-BOX JF3 2019年', {}, 'JF3', '2019'], ['N-BOX 6BA-JF4 令和元年', {}, 'JF4', '2019'], ['ホンダ N-BOX 2019年', { code: 'jf4', year: '2020' }, 'JF4', '2020'], ['ホンダ N-BOX', {}, '', '']]) {
    assert.deepEqual(detailsFor(nbox, typed(name, more)), { code, year }, name);
  }
});

test('the checklist names the car of the list first, with its build years and its page, and chooses nothing', () => {
  for (const [lang, name, page, none] of [['ja', '「ホンダ N-BOX JF3/JF4」（2017〜2023年製）', 'cars/nbox.ja.html', /リコールがないという意味ではありません/], ['en', '“Honda N-BOX JF3/JF4” (built 2017–2023)', 'cars/nbox.html', /does not mean that .* no .*recalls/]]) {
    const brief = makeBrief(data, typed('ホンダ N-BOX 2019年', { lang }), { today: '2026-12-23' });
    assert.deepEqual([brief.status, brief.references, brief.listed.map(p => p.id)], ['no-profile', [], ['nbox']]);
    assert.equal(brief.notes[0], brief.hint);
    assert.ok(brief.hint.includes(name), brief.hint);
    assert.match(brief.notes[1], none);
    for (const text of [brief.text, brief.worksheetText]) {
      assert.ok(text.indexOf(brief.hint) < text.indexOf(brief.notes[1]) && text.includes(`https://shoka-jp.github.io/automotive-ai-skills/${page}\n`), lang);
    }
    const other = makeBrief(data, typed('トヨタ カローラ', { lang }), { today: '2026-12-23' });
    assert.deepEqual([other.hint, other.listed, other.notes], [null, [], [messages[lang]['no-profile']]]);
    assert.equal(makeBrief(data, { vehicle: 'nbox', market: 'Japan', lang }, { today: '2026-12-23' }).hint, null);
  }
});

test('a car sold outside Japan is not offered a car of the list, because no recalls would stand behind it', () => {
  for (const [lang, name] of [['en', '2016 Toyota Prius'], ['ja', 'トヨタ プリウス 2016年']]) {
    const make = market => makeBrief(data, typed(name, { market, lang }), { today: '2026-12-23' });
    for (const market of ['Japan', 'unknown']) assert.deepEqual(make(market).listed.map(p => p.id), ['prius-50'], market);
    // "Not sure" is what the form begins with, so the offer itself has to say which cars it is for.
    assert.match(make('unknown').hint, /was sold in Japan|日本で売られた/, lang);
    const abroad = make('other');
    assert.deepEqual([abroad.status, abroad.hint, abroad.listed, abroad.notes], ['no-profile', null, [], [messages[lang]['no-profile']]]);
    for (const text of [abroad.text, abroad.question, abroad.worksheetText]) assert.doesNotMatch(text, /automotive-ai-skills\/cars\//, lang);
    // The same car, chosen from the list, gets no recalls either.
    assert.deepEqual(makeBrief(data, { vehicle: 'prius-50', chosen: true, market: 'other', task: 'buy', lang }).references, []);
  }
});

test('the list of cars has the makers in the order of the pages by car, and each car once', () => {
  const cars = JSON.parse(read('_data/cars.json'));
  assert.deepEqual(data.makers, cars.makers);
  assert.deepEqual(data.makers.flatMap(m => m.cars).sort(), data.profiles.map(p => p.id).sort());
  for (const maker of data.makers) for (const id of maker.cars) {
    const { label } = data.profiles.find(p => p.id === id);
    assert.ok(label.en.startsWith(maker.en + ' ') && label.ja.startsWith(maker.ja + ' '), id);
    assert.equal(makerOf(data, label.ja), maker.en, id);
  }
});

test('the CLI takes a listed car for a car sold in Japan, says so, and lets the user say otherwise', () => {
  const run = (...args) => spawnSync(process.execPath, ['scripts/vehicle_brief.mjs', '--format', 'checklist', ...args], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  for (const [args, words] of [[['--vehicle', 'JF3', '--year', '2019'], /sold in Japan.*--market other/s], [['--vehicle', 'N-BOX', '--code', 'JF3', '--year', '2019', '--lang', 'ja'], /日本で売られた車.*--market other/s]]) {
    const assumed = run(...args), stated = run(...args, '--market', 'Japan');
    assert.equal(assumed.status, 0, assumed.stderr);
    assert.equal(assumed.stdout, stated.stdout);
    assert.match(assumed.stdout, /5423/);
    assert.match(assumed.stderr, words);
    assert.equal(stated.stderr, '');
  }
  for (const market of ['unknown', 'other']) {
    const result = run('--vehicle', 'JF3', '--market', market);
    assert.doesNotMatch(result.stdout, /5423/, market);
    assert.equal(result.stderr, '', market);
  }
  // Nothing is known about a car that is not in the list.
  const other = run('--vehicle', 'Toyota Corolla');
  assert.deepEqual([other.status, other.stderr], [0, '']);
  assert.match(other.stdout, /^First sold in: Unknown$/m);
});

test('the page and the copied texts call the thing a checklist, and nothing else', () => {
  const texts = { en: '', ja: '' };
  for (const lang of ['en', 'ja']) {
    for (const input of [{ vehicle: 'nbox', market: 'Japan' }, { vehicle: 'nbox', market: 'unknown' }, { vehicle: 'nbox', market: 'other' }, { vehicle: 'nbox', year: '1999', market: 'Japan' }, typed('トヨタ カローラ')]) for (const { id: task } of data.workflows) {
      const { text, worksheetText, references } = makeBrief(data, { ...input, task, lang }, { today: '2026-12-23' });
      // With references the question for an AI also quotes the scope of the entries, which have words of their own.
      texts[lang] += worksheetText + (references.length ? '' : text);
    }
  }
  // Without the front matter keys, comments and addresses, which stay.
  const visible = html => html.replace(/https?:\S+|\{\{.*?\}\}|^langs:.*$|(?:href|src|id|for|form|class|aria-labelledby|aria-describedby)="[^"]*"/gm, '');
  const old = { en: /\bbrief\b|\bbuilder\b|\bpreset\b|vehicle profile/i, ja: /確認メモ|チェックメーカー|車種プロフィール|照会先|仕向け/ };
  const script = read('assets/js/brief-ui.js').match(/\bt\((?:'[^']*'|`[^`]*`), (?:'[^']*'|`[^`]*`)\)/g).join('\n');
  for (const lang of ['en', 'ja']) for (const [where, text] of Object.entries({ page: visible(pages[lang]), script, copied: texts[lang].replace(/https?:\S+/g, '') })) {
    assert.doesNotMatch(text, old[lang], `${lang}, ${where}`);
  }
  assert.match(pages.ja, /<h1[^>]*>チェックリストを作る<\/h1>/);
  assert.match(pages.en, /<h1[^>]*>Make a checklist<\/h1>/);
  assert.match(pages.ja, /ChatGPTやClaude/);
  assert.match(pages.en, /ChatGPT, Claude or another AI/);
});

test('届出 is explained where it stands first', () => {
  for (const vehicle of data.profiles.map(p => p.id)) {
    const { text } = makeBrief(data, { vehicle, market: 'Japan', task: 'buy', lang: 'ja' }, { today: '2026-12-23' });
    assert.match(text.slice(0, text.indexOf('届出') + 2), /メーカーが国に出した届出$/, vehicle);
  }
});

test('a folded line says what can happen and for which cars, as far as the reader has not said it', () => {
  const lines = (input, lang) => Object.fromEntries(selectReferences(data, { market: 'Japan', chosen: true, ...input }).references.map(x => [x.id, coverage(x, lang)]));
  const voxy = { vehicle: 'voxy-noah-esquire-80' };
  const [belts, module, pump] = ['toyota-voxy-noah-esquire-80-rear-seat-belts', 'toyota-aqua-voxy-sienta-hybrid-power-module', 'toyota-voxy-noah-esquire-80-fuel-pump'];
  assert.deepEqual([belts, module].map(id => lines(voxy, 'ja')[id]), ['2019年製、ハイブリッド車以外', '2021年製、ハイブリッド車']);
  assert.deepEqual([belts, module].map(id => lines(voxy, 'en')[id]), ['built 2019, not the hybrids', 'built 2021, hybrids']);
  // Of many codes the few others are named.
  assert.deepEqual(['en', 'ja'].map(lang => lines({ vehicle: 'serena' }, lang)['nissan-serena-c26-note-e12-start-button']), ['built 2013, not FC26, FPC26, FNPC26', '2013年製、FC26・FPC26・FNPC26以外']);
  assert.match(lines(voxy, 'ja')[pump], /^20\d\d〜20\d\d年製$/, 'nothing about the codes when it is for all of them');
  // What the reader has entered is not repeated.
  assert.deepEqual(Object.values(lines({ ...voxy, code: 'ZWR80G', year: '2021' }, 'ja')).filter(Boolean), []);
  assert.equal(lines({ ...voxy, code: 'ZRR80G' }, 'ja')[belts], '2019年製');
  assert.equal(lines({ ...voxy, year: '2019' }, 'ja')[belts], 'ハイブリッド車以外');
  // With a year the line has the codes of that year, in the year after the last one too: nobody with a C26 of 2014 has to read its code there.
  const motor = year => lines({ vehicle: 'serena', year }, 'ja')['nissan-serena-c26-eco-motor-bearing'];
  assert.deepEqual([motor(''), motor('2013'), motor('2014')], ['2010〜2016年製、C26・FC26・NC26・FNC26', 'ハイブリッド車以外', 'NC26・FNC26']);
  for (const profile of data.profiles) for (let year = 1990; year < 2030; year++) {
    const covers = rows => new Set(rows.filter(({ years: [first, last] }) => year >= first && year <= last + 1).map(row => row.code)), built = covers(profile.variants);
    for (const { id, cars } of selectReferences(data, { vehicle: profile.id, year: String(year), market: 'Japan', chosen: true }).references) {
      const counts = covers(profile.entry_windows?.[id] ?? profile.variants);
      assert.deepEqual(cars.codes ?? [...built], [...built].filter(code => counts.has(code)), `${profile.id} ${year} ${id}`);
    }
  }
  // Some codes only, and years with a gap between them.
  const some = Object.values(lines({ vehicle: 'fit-gk-gp' }, 'ja')).filter(Boolean);
  assert.ok(some.some(text => /GP5|GK\d|ハイブリッド/.test(text)), some.join(' | '));
  for (const text of data.profiles.flatMap(p => ['en', 'ja'].flatMap(lang => Object.values(lines({ vehicle: p.id }, lang))))) assert.doesNotMatch(text, /undefined|NaN|null|、$|, $|^、|^, /);
  for (const { localized } of Object.values(data.entries)) for (const lang of ['en', 'ja']) {
    const { title } = localized[lang], event = whatHappens(title);
    assert.ok(title.toLowerCase().endsWith(' — ' + event.toLowerCase()) && !/^[a-z]/.test(event), title);
  }
});

test('the line of a folded card has the same advice, years and codes as the page of the car', () => {
  const { cars, entries } = JSON.parse(read('_data/cars.json'));
  for (const [id, { localized }] of Object.entries(data.entries)) for (const lang of ['en', 'ja']) assert.equal(localized[lang].advice, entries[id][lang].check, `${id} ${lang}`);
  let compared = 0;
  for (const profile of data.profiles) for (const { id, cars: found } of selectReferences(data, { vehicle: profile.id, market: 'Japan', chosen: true }).references) {
    const rows = cars[profile.id].items.find(item => item.entry === id).groups.flatMap(group => group.rows);
    const years = new Set(rows.flatMap(row => row.years.flatMap(([first, last]) => Array.from({ length: last - first + 1 }, (_, i) => first + i))));
    assert.deepEqual(found.years.flatMap(([first, last]) => Array.from({ length: last - first + 1 }, (_, i) => first + i)), [...years].sort(), `${profile.id} ${id}`);
    const all = new Set(profile.variants.map(v => v.code)), some = new Set(rows.flatMap(row => row.codes));
    assert.deepEqual(found.codes, some.size < all.size ? [...all].filter(code => some.has(code)) : null, `${profile.id} ${id}`);
    compared++;
  }
  assert.ok(compared > 100, String(compared));
});
