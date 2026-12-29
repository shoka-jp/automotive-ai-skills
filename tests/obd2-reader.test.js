// What the page that reads a car (tools/obd2-reader*.html) says about a report. tests/reader-browser.mjs tests the page itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { blocks, cut, fileName, firstSentence, fitsText, forFile, formAddress, formFields, gapText, lackingText, movingIn, movingText, plainWords, stepText, systemOf, tableOf, textForAI, textToPass } from '../assets/js/obd2-reader-core.js';

const root = new URL('../', import.meta.url), { folder } = JSON.parse(readFileSync(new URL('_data/obd2_mcp.json', root), 'utf8'));
const { checkCar, MockTransport, MOCK_SCENARIOS, partsOf, readCar, Recording, renderCheck, renderReport, verdict, verdictText } = await import(new URL(`assets/obd2-mcp/${folder}/browser.js`, root));
const toJSON = 'import json, sys, yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1], encoding="utf-8"))))';
function readYaml(path) {
  const run = ['python3', 'python'].map(python => spawnSync(python, ['-c', toJSON, path], { cwd: root, encoding: 'utf8' })).find(run => !run.error);
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout);
}
const { cars, ...words } = readYaml('_data/obd2_reader.yml'), langs = Object.keys(words);
Math.random = () => 0.5; // the practice cars vary their values a little

const parts = report => Object.values(report.sections);
const told = (report, lang) => { const { light, count, three } = plainWords(report, words[lang].script); return { light, count, three: three.map(({ main, more }) => [main, more]), all: three.map(({ main, more }) => `${main} ${more}`) }; };
const readings = Object.fromEntries(await Promise.all(MOCK_SCENARIOS.map(async id => [id, (await readCar(new MockTransport(id), { mock: true })).report])));
/** A report with other lists of codes, as real cars give them. */
const withCodes = (codes, permanent = { permanent_dtcs: [] }) => {
  const report = structuredClone(readings.healthy);
  Object.assign(report.sections.read_dtcs, { is_error: 'error' in codes, data: { mil_on: true, stored_dtcs: [], pending_dtcs: [], ...codes } });
  Object.assign(report.sections.read_permanent_dtcs, { is_error: 'error' in permanent, data: permanent });
  return report;
};

test('both languages have the same words, and every practice car has its name in both', () => {
  const fields = value => (typeof value === 'object' ? Object.entries(value).flatMap(([key, inner]) => fields(inner).map(rest => `${key} ${rest}`)) : ['']);
  assert.deepEqual(langs, ['en', 'ja']);
  assert.deepEqual(fields(words.ja).sort(), fields(words.en).sort());
  for (const lang of langs) for (const name of fields(words[lang])) {
    const text = name.trim().split(' ').reduce((value, key) => value[key], words[lang]);
    assert.ok(typeof text === 'string' && (text.trim() || name.trim() === 'script space'), `${lang} ${name}`);
  }
  for (const list of [cars.map(({ id }) => id), Object.keys(words.en.cars), Object.keys(words.ja.cars)]) assert.deepEqual([...list].sort(), [...MOCK_SCENARIOS].sort());
  for (const { id, light } of cars) assert.equal(readings[id].sections.read_dtcs.data.mil_on, light, `the light of ${id}`);
  for (const lang of langs) assert.deepEqual(Object.keys(words[lang].script.parts), Object.keys(readings.catalyst.sections), 'the order in which the parts are read');
  assert.deepEqual(langs.map(lang => stepText(words[lang].script, 1, 5, words[lang].script.parts.read_dtcs)), ['1 of 5: trouble codes', '5つのうち1つ目：故障コード']);
});
test('three statements stand above the report of every practice car: light, codes with their number, and what was not looked at', () => {
  const lights = { en: { true: 'The check-engine light is on.', false: 'The check-engine light is off.' }, ja: { true: 'エンジン警告灯は、ついています。', false: 'エンジン警告灯は、消えています。' } };
  const unseen = { en: ['This looks mainly at the engine.', 'It has not looked at brakes, airbags, tires or steering.'], ja: ['ここで分かるのは、おもにエンジンのことです。', 'ブレーキ、エアバッグ、タイヤ、ハンドルは見ていません。'] };
  const proof = { en: 'No code does not mean no fault.', ja: 'コードがなくても、故障がないとは言えません。' };
  const codes = { catalyst: 'P0420', misfire: 'P0301', lean: 'P0171', evap: 'P0456', partial: 'P0128', diesel: 'P2463' };
  for (const { id, light } of cars) for (const lang of langs) {
    const { count, three, all } = told(readings[id], lang);
    assert.equal(three.length, 3);
    assert.equal(all[0].trim(), lights[lang][light], id);
    assert.equal(count, id === 'healthy' ? '0' : '1', id);
    if (codes[id]) assert.deepEqual(three[1], lang === 'en' ? [`One trouble code is stored: ${codes[id]}.`, 'A code names the test that failed, not the part that is broken.'] : [`故障コードは1件です：${codes[id]}。`, 'コードが示すのは、異常が見つかった検査の名前です。こわれた部品の名前ではありません。']);
    for (const sentence of [...unseen[lang], proof[lang]]) assert.ok(all[2].includes(sentence), `${id} ${lang}: ${sentence}`);
    // Whoever reads "none" reads right below it that this is no proof.
    if (!codes[id]) assert.ok(all[2].startsWith(proof[lang]), id);
  }
  // The codes were cleared, but one stays. "None" alone would hide what a buyer has to know.
  assert.deepEqual(told(readings.cleared, 'en').three[1], ['No trouble codes are stored. Codes that stay even after clearing: P0420.', 'Perhaps the codes were cleared or the car was repaired a short time ago. Find out why. The car has also not finished 3 of its own self-tests (see “Readiness monitors” below).']);
  assert.deepEqual(told(readings.cleared, 'ja').three[1], ['故障コードは、記録されていません。消しても残るコードがあります：P0420。', '最近、コードを消したか、修理をしたのかもしれません。理由を確かめてください。車が自分でする検査も、3項目が終わっていません（下の「レディネスモニター」）。']);
});
test('what a practice car shows can be found in its report under the same words, and danger comes before reading', () => {
  for (const id of MOCK_SCENARIOS) for (const lang of langs) {
    const { learn } = words[lang].cars[id], report = renderReport(readings[id], lang);
    for (const [, term] of learn.matchAll(lang === 'en' ? /“([^”]+)”/g : /「([^」]+)」/g)) assert.ok(report.includes(term), `${id} ${lang}: the report has no ${term}`);
  }
  assert.ok(renderReport(readings.cleared, 'en').includes('## Readiness monitors') && renderReport(readings.cleared, 'ja').includes('## レディネスモニター'));
  assert.ok(words.en.cars.misfire.learn.endsWith('If the light of a real car flashes, do not read it first: stop where it is safe and switch the engine off.'));
  assert.ok(words.ja.cars.misfire.learn.endsWith('本物の車で警告灯が点滅したら、読むより先に、安全な所に止めてエンジンを切ってください。'));
  // The signs of danger are one list: on the start of the page and in the question for the AI.
  for (const [lang, signs, stop] of [
    ['en', ['a warning light is flashing, a red light stays on, the engine stalls while driving or suddenly has no power, or there is smoke, a smell of fuel, a smell of exhaust gas inside the car, overheating, or something wrong with the brakes or the steering'], 'first stop where it is safe and switch the engine off.'],
    ['ja', ['警告灯の点滅、消えない赤い警告灯、走行中のエンスト、急なパワー不足、煙、ガソリンや軽油のにおい、車内の排気ガスのにおい、オーバーヒート、ブレーキやハンドルの異常'], '先に安全な所に止めて、エンジンを切ってください。']]) {
    for (const sign of signs) for (const text of [words[lang].stop_first, words[lang].script.question]) assert.ok(text.includes(sign), `${lang}: ${sign}`);
    assert.ok(words[lang].stop_first.endsWith(stop), lang);
  }
  assert.match(words.en.stop_first, /^If a warning light is flashing,/, 'a turn signal flashes, too');
});
test('codes that the car did not give are never "none"', () => {
  const none = /No trouble codes are stored|記録されていません/, say = (codes, permanent) => langs.map(lang => told(withCodes(codes, permanent), lang));
  const cases = [
    [{ stored_dtcs: ['P0300', 'P0301', 'P0420'] }, '3', '3 trouble codes are stored: P0300, P0301, P0420.', '故障コードは3件です：P0300、P0301、P0420。'],
    [{ stored_dtcs: null }, '?', 'The trouble codes could not be read. That does not mean that there are none.', '故障コードを読み取れませんでした。「ない」という意味ではありません。'],
    [{ error: 'Timeout waiting for adapter response to "03"' }, '?', 'The trouble codes could not be read. That does not mean that there are none.', '故障コードを読み取れませんでした。「ない」という意味ではありません。'],
    // The car counts three codes and sends one.
    [{ stored_dtcs: null, stored_dtcs_incomplete: ['P0420'], dtc_count: 3 }, '1', 'Not all trouble codes could be read. Known so far: P0420.', '故障コードを全部は読み取れませんでした。今分かっているもの：P0420。'],
    // Two control modules: one did not answer, or its answer could not be used.
    [{ stored_dtcs: ['P0420'], modules: [{ address: '7E8', stored_dtcs: ['P0420'] }, { address: '7E9', stored_dtcs: null }] }, '1', 'Not all trouble codes could be read. Known so far: P0420.', '故障コードを全部は読み取れませんでした。今分かっているもの：P0420。'],
    [{ error: 'Not every control module could be read', stored_dtcs: undefined, modules: [{ address: '7E8', stored_dtcs: ['P0301'] }, { address: '7E9', stored_dtcs: null, errors: { stored_dtcs: 'x' } }] }, '1', 'Not all trouble codes could be read. Known so far: P0301.', '故障コードを全部は読み取れませんでした。今分かっているもの：P0301。'],
  ];
  for (const [codes, count, ...expected] of cases) say(codes).forEach((found, i) => {
    assert.equal(found.three[1][0], expected[i]);
    assert.equal(found.count, count, expected[i]);
    assert.doesNotMatch(found.all.join(), none);
  });
  // "None" stored, but the other two lists have something, or could not be read.
  const [en, ja] = say({ pending_dtcs: ['P0171'] }, { permanent_dtcs: ['P0420', 'P0171'] });
  assert.equal(en.three[1][0], 'No trouble codes are stored. Detected once, not confirmed yet: P0171. Codes that stay even after clearing: P0420.');
  assert.equal(ja.three[1][0], '故障コードは、記録されていません。1回だけ検出され、まだ確定していないコード：P0171。消しても残るコードがあります：P0420。');
  assert.deepEqual([en.count, ja.count], ['2', '2']);
  for (const lists of [[{ pending_dtcs: null }], [{}, { error: 'Timeout waiting for adapter response to "0A"' }]]) assert.equal(say(...lists)[0].count, '?', 'no nought for a list that nobody has seen');
  assert.equal(say({}, { permanent_dtcs: null, note: 'The vehicle reported Mode 0A (permanent codes) as unsupported.' })[0].count, '0', 'older cars have no such list');
  // One code stays after clearing, but nobody has seen the other list: that is no sign that somebody has cleared the codes.
  for (const codes of [{ stored_dtcs: null }, { error: 'Timeout waiting for adapter response to "03"' }]) for (const { all, count } of say(codes, { permanent_dtcs: ['P0420'] })) {
    assert.ok(all[1].includes('P0420'));
    assert.equal(count, '1');
    assert.doesNotMatch(all[1], /cleared or|コードを消したか|self-tests|検査も/);
  }
  const dark = structuredClone(readings.healthy);
  for (const name of ['read_dtcs', 'read_readiness']) dark.sections[name] = { is_error: true, data: { error: 'Timeout waiting' } };
  assert.deepEqual([told(dark, 'en').light, told(dark, 'en').three[0][0]], ['unknown', 'Whether the check-engine light is on could not be read.']);
});
test('a connection that breaks, at whatever request: when the report lacks something, a sentence above it says so', async () => {
  const plain = text => text.replace(/^Collected.*$/m, '');
  for (const id of ['healthy', 'catalyst']) {
    const whole = plain(renderReport(readings[id], 'en')), seen = new Set();
    for (let last = 0, sent; last === 0 || sent > last; last++) {
      const car = new MockTransport(id), { sendRaw } = car;
      sent = 0;
      car.sendRaw = command => (++sent > last ? Promise.reject(new Error('Serial adapter connection closed: The device has been lost')) : sendRaw.call(car, command));
      const { report, problem } = await readCar(car, { mock: true });
      if (problem) { assert.ok(!report); continue; }
      const text = renderReport(report, 'en'), parts = partsOf(report), read = parts.filter(part => part === 'read').length, [en, ja] = langs.map(lang => gapText(report, parts, words[lang].script));
      assert.equal(parts.length, 5);
      if (parts.includes('failed')) {
        assert.equal(en, `The connection broke. Only ${read} of 5 parts were read; the others are not “all right”.`, `${id}, after ${last} requests`);
        assert.equal(ja, `途中で接続が切れました。5つのうち${read}つしか読めていません。読めなかった所は「異常なし」ではありません。`);
        seen.add(read);
        // The report says it, too, and the two numbers stand on one screen.
        assert.deepEqual(/^> \*\*Only (\d) of the (\d) parts/m.exec(text)?.slice(1), [String(read), '5'], `${id}, after ${last} requests`);
      } else if (plain(text) !== whole) {
        assert.equal(en, 'The connection broke. Some values were not read; they are not “all right”.', `${id}, after ${last} requests`);
        assert.equal(ja, '途中で接続が切れました。読めていない値があります。読めなかった所は「異常なし」ではありません。');
      } else assert.deepEqual([en, ja], ['', ''], `${id}, after ${last} requests: nothing is missing`);
    }
    assert.deepEqual([...seen].sort(), id === 'healthy' ? [1, 2, 3] : [1, 2, 3, 4], `${id}: a car without a freeze frame has one part less`);
  }
  // A part that fails while the connection holds: the first sentence would be wrong.
  const cut = withCodes({ error: 'Incomplete response to "03"' });
  assert.equal(gapText(cut, partsOf(cut), words.en.script), 'Only 3 of 5 parts were read; the others are not “all right”.');
  for (const id of MOCK_SCENARIOS) assert.equal(gapText(readings[id], partsOf(readings[id]), words.en.script), '', `${id}: what a car does not have is not missing`);
});
test('a real car: "do not drive" comes first, and the owner can compare it with the dashboard', () => {
  /** A report with other values, as the car would give them. A value that is undefined was not read. */
  const withValues = (id, values) => {
    const report = structuredClone(readings[id]), live = report.sections.read_live_data.data.live_data;
    for (const [name, value] of Object.entries(values)) live[name] = value === undefined ? { error: 'NO DATA' } : { ...live[name], value };
    return report;
  };
  const say = (what, report) => langs.map(lang => what(report, words[lang].script));
  assert.deepEqual(say(movingText, withValues('healthy', { vehicle_speed: 32 })), ['The car was moving (32 km/h). Do not read while you drive. Use this only when parked.', '読み取りのとき、車が動いていました（時速32 km）。走りながら使わないでください。必ず車を止めてから使ってください。']);
  for (const vehicle_speed of [0, undefined]) assert.deepEqual(say(movingText, withValues('healthy', { vehicle_speed })), ['', '']);
  // In US units, the speed is in miles per hour, like the report below it. A car that crawls is not at nought.
  const us = vehicle_speed => langs.map(lang => movingText(withValues('healthy', { vehicle_speed }), words[lang].script, true));
  assert.deepEqual(us(32), ['The car was moving (20 mph). Do not read while you drive. Use this only when parked.', '読み取りのとき、車が動いていました（時速20マイル）。走りながら使わないでください。必ず車を止めてから使ってください。']);
  assert.match(us(1)[0], /\(1 mph\)/);
  for (const vehicle_speed of [0, undefined]) assert.deepEqual(us(vehicle_speed), ['', '']);
  // The report of obd2-mcp in US units has no metric value left, for the button of the English page. The three statements have no unit.
  for (const id of MOCK_SCENARIOS) {
    const [metric, imperial] = [undefined, 'imperial'].map(system => renderReport(readings[id], 'en', system));
    assert.match(metric, /°C/, id);
    assert.match(imperial, /°F/, id);
    assert.doesNotMatch(imperial, /°C|km\/h|\d ?km\b|kPa/, id);
    assert.equal(imperial.split('\n').length, metric.split('\n').length, `${id}: the same lines`);
  }
  const fits = report => say(fitsText, report).map(text => text && `${text.main} ${text.more}`);
  assert.deepEqual(fits(withValues('catalyst', { rpm: 763 })), ['Did your dashboard show the same during the reading? The check-engine light is on. The engine runs at about 750 rpm. If not, the adapter may be in another car. Then do not use this result.',
    '読み取りのとき、メーターの表示も同じでしたか。 エンジン警告灯は、ついています。エンジン回転数は、約750 rpmです。違っていたら、別の車に挿してあるアダプタにつながったのかもしれません。この結果は使わないでください。']);
  // While the engine is off, every dashboard shows this light, as a test of the lamp. Whoever compares it then would throw away a good result.
  const off = withValues('healthy', { rpm: 0 });
  assert.deepEqual(fits(off), ['Did your dashboard show the same during the reading? The engine is off. If not, the adapter may be in another car. Then do not use this result.',
    '読み取りのとき、メーターの表示も同じでしたか。 エンジンは、止まっています。違っていたら、別の車に挿してあるアダプタにつながったのかもしれません。この結果は使わないでください。']);
  assert.deepEqual(langs.map(lang => told(off, lang).three[0]), [['The check-engine light is off.', 'Before the engine starts, most cars show it lit all the same, to test the lamp.'], ['エンジン警告灯は、消えています。', 'エンジンをかける前は、ランプの確認のため、多くの車で点灯します。']]);
  assert.equal(told(withValues('catalyst', { rpm: 0 }), 'en').three[0][1], '', 'a light that is on is on');
  assert.deepEqual(fits(withValues('healthy', { rpm: undefined })), [undefined, undefined], 'nothing to compare');
  const broken = structuredClone(readings.healthy);
  broken.sections.read_live_data = { is_error: true, data: { error: 'Timeout waiting' } };
  assert.deepEqual([movingText(broken, words.en.script), fitsText(broken, words.en.script)], ['', undefined]);
});
test('what stands before the button keeps people safe, and says which adapter fits, in both languages', () => {
  const said = { en: [/parking brake/, /Never use this while driving/, /away from the pedals/, /engine can stay off/, /only outdoors/, /exhaust gas can kill/, /READY lit starts its engine by itself/, /without touching the brake/, /Close other apps/],
    ja: [/パーキングブレーキ/, /走りながら使わないで/, /ペダルのじゃまにならない/, /エンジンは止めたまま/, /屋外だけ/, /排気ガスが命にかかわります/, /READYが点灯していると、エンジンが自動でかかります/, /ブレーキを踏まずに/, /ほかのアプリは、閉じて/] };
  const signs = { en: [/Smoke, a smell of fuel, a smell of exhaust gas inside the car, or the engine overheats/, /flashes, or a red one stays on/, /brakes or the steering/, /stood in water up to its floor, even if it is dry/, /on a road or its shoulder/], ja: [/煙、ガソリンのにおい、車内の排気ガスのにおい、オーバーヒート/, /点滅する警告灯.*消えない赤い警告灯/, /ブレーキやハンドル/, /床まで水につかった（今は乾いていても）/, /道路や路肩/] };
  for (const lang of langs) {
    const t = words[lang], text = JSON.stringify(t.four);
    assert.equal(t.four.length, 4);
    for (const sentence of said[lang]) assert.match(text, sentence);
    assert.equal(t.signs.length, 5);
    signs[lang].forEach((sign, i) => assert.match(t.signs[i], sign));
    assert.deepEqual(t.danger_calls.map(({ tel }) => tel), ['119', '110', '0570008139']);
    for (const { call, tel } of t.danger_calls) assert.equal(call.replace(/\D/g, ''), tel, 'the number on the button is the one that it calls');
    assert.match(t.experiment_text, lang === 'en' ? /Nobody has tried this with a real adapter yet/ : /本物のアダプタでは、まだだれも試していません/);
    // USB and both kinds of Bluetooth fit, but no iPhone can use them here, and WiFi never does.
    const [, fit, never] = t.needs.map(({ text }) => text);
    assert.ok(/ELM327/.test(fit) && /USB/.test(fit) && /Bluetooth LE/.test(fit) && /iPhone cannot|iPhoneからはつながりません/.test(fit) && /WiFi/.test(never), lang);
    for (const name of ['ELM327', 'WiFi', 'Bluetooth', 'USB']) assert.ok(t.steps_fit.includes(name), name);
    for (const text of [fit, t.steps_fit]) assert.match(text, lang === 'en' ? /USB cable \(on a computer\)/ : /USB[^、]*（パソコン用）/, 'a phone has no choice for a cable');
    for (const name of ['iPhone', 'iPad', 'Android', 'Chrome', 'Edge', 'LINE']) assert.ok(t.not_here_text.includes(name), name);
    // Nothing here asks anybody to buy something, or calls an adapter broken.
    const { question, ...rest } = t.script;
    assert.doesNotMatch(JSON.stringify([t.needs, t.steps_fit, t.four, t.which, t.ways, t.connect_note, t.not_here_text, rest]), /\bbuy\b|\bbroken adapter|買|購入|故障したアダプタ/i);
  }
});
test('which adapter it is, in the words of somebody who looks at it; whoever does not know gets to the right kind in one order', () => {
  for (const lang of langs) {
    const { ways, script: { not_chosen: not } } = words[lang], en = lang === 'en';
    assert.deepEqual(Object.keys(ways), ['usb', 'paired', 'near']);
    const names = Object.values(ways).map(({ name }) => name);
    [en ? /cable/ : /ケーブル/, en ? /number for pairing/ : /番号を入れる/, en ? /never asked for pairing, or you do not know/ : /ペアリングを求められたことがないもの、分からないもの/].forEach((sign, i) => assert.match(names[i], sign));
    // The two kinds of Bluetooth need opposite steps. The first connection of the small ones may fail once.
    assert.match(ways.paired.text, en ? /^First pair it in the settings/ : /^先に.*設定でペアリングして/);
    assert.match(ways.near.text, en ? /do not pair it in the settings\. The first connection may fail\. Then try once more\.$/ : /設定ではペアリングしないでください。最初の1回は、つながらないことがあります。そのときは、もう一度試してください。$/);
    // Not in the list: the next list shows everything; then pair it and choose the other kind. And the other way round.
    assert.deepEqual(Object.keys(not), ['usb', 'paired', 'paired_only', 'near', 'near_all', 'near_only']);
    assert.match(not.near, en ? /this time, the list shows all devices nearby/ : /次は、近くの機器がすべて出ます/);
    const [, needs_number, never_asked] = names.map(name => name.split(/, or|、分/)[0]);
    assert.match(not.near_all, en ? /pair it in the settings of this device, and then choose/ : /設定でペアリングしてから/);
    assert.ok(not.near_all.includes(needs_number) && not.paired.includes(never_asked), `${lang}: by the names that stand above`);
    assert.ok(!not.near_only.includes(needs_number) && /Chrome/.test(not.near_only), 'a browser without the other way');
    assert.ok(!not.paired_only.includes(never_asked) && /Bluetooth LE.*Android.*Chrome|Bluetooth LE.*Chrome.*Android/.test(not.paired_only), 'and the other way round, as Chromium on Linux');
    // An adapter with WiFi never asks for pairing either. Without this, the two kinds of Bluetooth would send its owner to each other for ever.
    for (const text of [not.near_all, not.near_only]) assert.match(text, en ? /WiFi network of its own cannot be used here\.$/ : /WiFiの電波を出すアダプタは、ここでは使えません。$/);
    for (const text of Object.values(not)) assert.match(text, en ? /^No adapter was chosen\. / : /^アダプタが選ばれませんでした。/);
  }
});
test('whom to call says the same as the page about a car that has stopped, in the same order', () => {
  // [our block, a sentence that both pages have]: one of them alone must not change.
  const both = { en: [[0, 'everybody away from the car, no flames'], [0, 'Only a smell? Leave the engine off and call'], [1, 'Do not wait in the car'], [1, 'behind the guard rail'], [1, 'blocks the road and is a danger']],
    ja: [[0, 'エンジンを切り、全員が車から離れます。火を近づけないでください。'], [0, 'においだけなら、エンジンをかけず、離れた所から'], [1, '車の中で待たないでください'], [1, '左側のドアから降りて、ガードレールの外に出'], [1, '車が道をふさいで危ないとき']] };
  const own = { en: [/^engine off/, /^hazard lights on, everybody out and away from the traffic\..*leave on the side away from the traffic, .*call from there\./, /switch the engine off\. Do not drive on to a workshop\..*car insurance, or JAF\. .*rental company first/],
    ja: [/^エンジンを切り/, /^ハザードランプをつけ、全員が車から降りて、車の流れから離れます。.*そこから電話します。/, /エンジンを切ります。そのまま整備工場へ走らないでください。自動車保険のロードサービスか、JAFに.*レンタカーは、借りた会社が先/] };
  for (const lang of langs) {
    const page = readFileSync(new URL(`docs/car-stopped${lang === 'ja' ? '.ja' : ''}.md`, root), 'utf8'), calls = words[lang].danger_calls;
    for (const [i, sentence] of both[lang]) for (const text of [calls[i].text, page]) assert.ok(text.includes(sentence), `${lang}: ${sentence}`);
    calls.forEach(({ text }, i) => assert.match(text, own[lang][i]));
    for (const { tel } of calls) assert.ok(page.includes(`(tel:${tel})`), tel);
  }
});
test('the cards hold every line of the report, and the copied text is the marks, the question and the report as it is', () => {
  for (const id of MOCK_SCENARIOS) for (const lang of langs) {
    const text = renderReport(readings[id], lang), { title, above, parts: cards, below } = cut(text);
    const lines = found => blocks(found).flatMap(({ list, table, text: line }) => (list ? list.flatMap(({ text: item, items }) => [item, ...items.map(inner => inner.text)]) : table ? [table.head, ...table.rows].map(cells => cells.join(' | ')) : [line]));
    const bare = text.split('\n').filter(line => line.trim() && !/^(?:---|\|[-|]+)$/.test(line)).map(line => line.replace(/^(?:#+ |> |\s*- |\| )/, '').replace(/ \|$/, ''));
    assert.deepEqual([title, ...lines(above), ...cards.flatMap(card => [card.title, ...lines(card.lines)]), ...lines(below)], bare, `${id} ${lang}`);
    assert.equal(cards.length, 4);
    const { mark, script } = words[lang], copied = textForAI(text, script, { mark, gap: '' });
    assert.ok(copied.startsWith(`${mark}\n\n${script.question}\n\n${script.question_practice}\n\n`), `${id}: the mark comes first`);
    assert.ok(copied.endsWith(`\n\n${text.trim()}\n`), 'the report is not changed');
    assert.ok(textForAI(text, script, { mark, gap: 'GAP' }).startsWith(`${mark}\nGAP\n\n`));
    assert.ok(textForAI(text, script, { mark: '', gap: '' }).startsWith(script.question), 'the report of a real car has no mark');
  }
  // Several control modules stand one level deeper in the list.
  assert.deepEqual(blocks(['- What each control module said:', '  - 7E8 (usually the engine): light on', '  - 7E9: no answer', '- Next']), [{ list: [
    { text: 'What each control module said:', items: [{ text: '7E8 (usually the engine): light on', items: [] }, { text: '7E9: no answer', items: [] }] }, { text: 'Next', items: [] }] }]);
});
test('what goes to a workshop, the family or a file: the mark or the time first, then what is missing, the three statements and the report', async () => {
  const address = 'https://example.org/tools/obd2-reader.html', { report: own } = await readCar(new MockTransport('catalyst'));
  for (const lang of langs) {
    const t = words[lang].script, pass = (report, first, gap = '') => textToPass(renderReport(report, lang), t, { first, gap, three: plainWords(report, t).three, address });
    const time = t.pass_title.replace('TIME', '2026-12-26 0:16');
    for (const [report, first, gap] of [[readings.cleared, [words[lang].mark, words[lang].cars.cleared.name], ''], [own, [time], ''], [own, [time], 'GAP']]) {
      const text = pass(report, first, gap), lines = text.split('\n'), three = plainWords(report, t).three, start = first.length + (gap ? 1 : 0);
      assert.deepEqual(lines.slice(0, start), [...first, ...(gap ? [gap] : [])], 'the mark or the time, and what is missing, before any value');
      three.forEach(({ main, more }, i) => assert.equal(lines[start + 1 + i], `- ${main}${more && t.space + more}`));
      assert.ok(text.endsWith(`\n\n${renderReport(report, lang).trim()}\n\n${t.made_with}${t.space}${address}\n`), 'the report as it is, and where it was read');
      // A workshop reads this. The question for an AI and the advice to the owner stay on the screen, and nothing names the car or its place.
      assert.doesNotMatch(text, lang === 'en' ? /\bAI\b|unplug|dashboard|drive off|ChatGPT/ : /AI|抜いて|メーター|走る前|ChatGPT/);
      for (const left of [t.question.split('\n')[0], t.question_practice, t.fits]) assert.ok(!text.includes(left), left);
      assert.match(text, lang === 'en' ? /These are readings, not a diagnosis/ : /これは読み取り結果であり、診断ではありません/);
      assert.doesNotMatch(text, /\b[A-HJ-NPR-Z0-9]{17}\b|\b[A-Z]{1,5}\d{0,3}[A-Z]?-\d{6,7}\b/, 'no number of a car');
    }
  }
  // The name of the file has only letters, digits and hyphens, with the time of the reading, and "practice" for a practice car.
  const at = new Date(2026, 0, 2, 3, 4).getTime();
  assert.deepEqual([fileName('reading', at), fileName('reading-practice', at)], ['car-reading-2026-01-02-0304', 'car-reading-practice-2026-01-02-0304']);
  // Older editors of Windows need the mark at the beginning to read Japanese, and both characters at the end of a line.
  const file = new TextEncoder().encode(forFile('車\nP0420\n'));
  assert.deepEqual([...file.slice(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.equal(new TextDecoder().decode(file), '車\r\nP0420\r\n');
});
// ---------- Is it the adapter or the car? ----------
/** An adapter on a practice car, which the check takes for a real one. `change(command)` can give another answer, or throw. */
const checkOf = (change = () => undefined, car = new MockTransport('catalyst')) => checkCar({ transport: { describe: () => 'serial:browser@38400', open: () => car.open(), close: () => car.close(), sendRaw: async command => change(command) ?? car.sendRaw(command) } });
const always = text => command => (command.startsWith('AT') ? undefined : text), gone = () => { throw new Error('Failed to open serial port'); };
const checks = Object.fromEntries(await Promise.all(Object.entries({
  works: [], partly: [command => (command === '010C' ? 'CAN ERROR' : undefined)], car_silent: [always('UNABLE TO CONNECT')], adapter_lacks_commands: [command => (command === 'ATSP0' ? '?' : undefined)], no_adapter: [gone],
}).map(async ([found, change]) => [found, await checkOf(...change)])));
test('each step of the check has its name, and the finding comes first, then what to do, without blame', () => {
  for (const [found, result] of Object.entries(checks)) {
    assert.equal(verdict(result), found);
    for (const lang of langs) {
      assert.deepEqual(result.steps.map(({ name }) => name), Object.keys(words[lang].script.checks), 'in the order of obd2-mcp');
      const text = verdictText(result, lang), { main, more } = firstSentence(text);
      assert.equal(main + (lang === 'en' ? ' ' : '') + more, text);
      assert.match(main, lang === 'en' ? /^[^.]+\.$/ : /^[^。]+。$/);
      assert.ok(more.length > 20, `${found} ${lang}: what to do next`);
      assert.doesNotMatch(text, /\bbroken\b|\bbuy\b|\bdefect|買|購入|壊れ|こわれ|故障して/i);
    }
  }
  assert.match(verdictText(checks.works, 'en'), /says nothing about the state of the car/);
  assert.match(verdictText(checks.works, 'ja'), /車の状態は、この結果からは分かりません/);
  assert.deepEqual(firstSentence('One sentence only'), { main: 'One sentence only', more: '' });
  for (const lang of langs) {
    const { find_out, find_out_note, reading_check, verdict: title, check_again, read_now, report_it, report_text, sent_see, sent_note, table_copy, form_note, form, record, record_text, record_save } = words[lang];
    const text = [find_out, find_out_note, reading_check, title, check_again, read_now, report_it, report_text, sent_see, sent_note, table_copy, form_note, form, record, record_text, record_save].join(' ');
    assert.doesNotMatch(text, /\bbroken\b|\bbuy\b|買|購入|壊れ|こわれ/i);
    // Before the link: that it is public, that it needs an account, that there is no other way, and that the content goes into the address.
    for (const point of lang === 'en' ? [/public report on GitHub/, /need an account/, /Without one, we cannot receive it/] : [/GitHubで公開され、だれでも読めます/, /アカウントが必要/, /アカウントがないと、受け取れません/]) assert.match(report_text, point);
    assert.match(form_note, lang === 'en' ? /inside its address\. It is public only after/ : /アドレスに入って.*公開されるのは/);
    assert.ok(form_note.includes(lang === 'en' ? `“${sent_see}”` : `「${sent_see}」`), 'what the link takes along, by the name of its heading');
    assert.match(record_text, lang === 'en' ? /Save it before you open the form/ : /フォームを開く前に保存/);
    for (const [part, point] of lang === 'en' ? [[sent_note, /No chassis number/], [sent_note, /how many trouble codes.*not which/], [record_text, /trouble codes, values.*no chassis number/], [record_text, /public, too/]] : [[sent_note, /車台番号.*入りません/], [sent_note, /件数だけ/], [record_text, /故障コード、センサーの値.*車台番号は入りません/], [record_text, /これも公開/]]) assert.match(part, point);
  }
});
test('whoever checks while driving reads that first, and a check says which part is missing, and whether the report needs it', async () => {
  /** The recording and the steps of a check whose car gives other answers. */
  const recorded = async says => {
    const car = new MockTransport('healthy'), change = command => says[command];
    const recording = new Recording({ transport: { describe: () => 'serial:browser@38400', open: () => car.open(), close: () => car.close(), sendRaw: async command => change(command) ?? car.sendRaw(command) } });
    return { ...await checkCar({ transport: recording }), lines: recording.lines };
  };
  const driving = await recorded({ '010D': '410D50' }), apart = await recorded({ '010D': '7E8 03 41 0D 20 \r7EA 03 41 0D 1F ' });
  assert.deepEqual(langs.map(lang => movingIn(driving.lines, words[lang].script)), ['The car was moving (80 km/h). Do not read while you drive. Use this only when parked.', '読み取りのとき、車が動いていました（時速80 km）。走りながら使わないでください。必ず車を止めてから使ってください。']);
  assert.match(movingIn(apart.lines, words.en.script), /\(32 km\/h\)/, 'two control modules, with spaces');
  for (const answer of ['410D00', 'NO DATA', 'UNABLE TO CONNECT']) assert.equal(movingIn((await recorded({ '010D': answer })).lines, words.en.script), '', answer);
  assert.equal(movingIn([], words.en.script), '');
  const lacking = async says => { const { steps } = await recorded(says); return langs.map(lang => lackingText(steps, words[lang].script)); };
  assert.deepEqual(await lacking({}), langs.map(() => ({ text: '', enough: false })));
  assert.deepEqual(await lacking({ '010C': 'CAN ERROR' }), [{ text: 'Missing, at least in part: values right now.', enough: false }, { text: '読めなかったもの（一部だけのこともあります）：今の値。', enough: false }]);
  // Beside the report, a check reads the control modules and the results of the self-tests. Many a cheap adapter loses a part of such long answers.
  assert.deepEqual(await lacking({ '0600': 'CAN ERROR' }), [{ text: 'Missing, at least in part: results of the self-tests. The report does not need that, so you can read the car now.', enough: true }, { text: '読めなかったもの（一部だけのこともあります）：車が自分でした検査の結果。レポートには使わない項目なので、このまま車を読み取れます。', enough: true }]);
  assert.deepEqual((await lacking({ '0600': 'CAN ERROR', '03': 'CAN ERROR' }))[0], { text: 'Missing, at least in part: trouble codes.', enough: false }, 'what the report needs');
  for (const found of ['car_silent', 'no_adapter', 'adapter_lacks_commands']) assert.equal(lackingText(checks[found].steps, words.en.script).text, '', `${found}: nothing was read, so nothing is named`);
});
test('the form for real cars is filled in with its own words, and its address holds nothing that names the car or its owner', async () => {
  const form = 'https://github.com/shoka-jp/obd2-mcp/issues/new?template=hardware-report.yml', { body } = readYaml('tests/fixtures/obd2/hardware-report.yml'), device = { usbVendorId: 0x1a86, usbProductId: 0x7523 };
  const field = Object.fromEntries(body.filter(({ id }) => id).map(({ id, attributes }) => [id, attributes]));
  const fields = (found, more) => formFields(found, checks[found].adapter, { version: '1.2.3 (abcdef0)', system: 'Android, Google Chrome 159', device, ...more });
  const kinds = { usb: device, classic: { bluetoothServiceClassId: '00001101-0000-1000-8000-00805f9b34fb' }, le: { le: true } }, connections = { usb: /^USB/, classic: /^Bluetooth classic/, le: /^Bluetooth LE only/ };
  for (const [found, result] of Object.entries(checks)) for (const kind of Object.keys(kinds)) {
    const filled = fields(found, { device: kinds[kind] }), table = tableOf(renderCheck(result), form);
    for (const [id, value] of filled) {
      assert.ok(field[id], `the form has a field ${id}`);
      if (field[id].options) assert.ok(field[id].options.includes(value), `${id}: the form has no choice "${value}"`);
    }
    assert.deepEqual(filled.map(([id]) => id), ['result', 'version', 'install', 'os', 'connection', ...(found === 'no_adapter' && kind !== 'usb' ? [] : ['adapter'])]);
    assert.match(Object.fromEntries(filled).connection, connections[kind]);
    const { address, whole } = formAddress(form, filled, table), { origin, pathname, searchParams } = new URL(address);
    assert.deepEqual([whole, origin + pathname, Object.fromEntries(searchParams)], [true, 'https://github.com/shoka-jp/obd2-mcp/issues/new', { template: 'hardware-report.yml', ...Object.fromEntries(filled), check: table }]);
    assert.ok(encodeURIComponent(address).length < 5000, `${found}: ${encodeURIComponent(address).length} characters, also inside the address of a sign-in page`);
    assert.doesNotMatch(address, /P0\d{3}|\b[A-HJ-NPR-Z0-9]{17}\b|template%3D/, 'no code and no number of the car, and not the address of the form once more');
    assert.ok(table.startsWith('### ') && table.includes('| Step | Result | Time |') && !table.includes(form));
  }
  assert.ok(field.check, 'the field for the table');
  // GitHub does not take the form without these two, and the page says so.
  const open = body.filter(({ id, type, validations }) => validations?.required && type !== 'checkboxes' && !fields('works').some(([filled]) => filled === id)).map(({ id }) => id);
  assert.deepEqual(open, ['vehicle', 'details']);
  for (const lang of langs) assert.match(words[lang].form_note, lang === 'en' ? /The form still asks which car it is, and what worked/ : /車種と、動いたことは、フォームに書き足して/);
  // The error of an answer about codes quotes it: 0133 is P0133. The page says that the codes are not sent. What went wrong stays.
  for (const [request, answer] of [['03', '43 01 01 33 0'], ['03', '43013300000000\r43042000000000'], ['07', '47 01 01 33 0'], ['0A', '4A 01 01 33 0'], ['020200', '42 02 00 01 33 0'], ['0101', '43010133']]) {
    const table = tableOf(renderCheck(await checkOf(command => (command === request ? answer : undefined))), form), row = table.split('\n').find(line => line.includes('failed: '));
    assert.doesNotMatch(table, /01 ?33|0420|P0/, `${request}: ${row}`);
    assert.ok(row.includes(`response to "${request}": `), row);
  }
  for (const kept of ['7F0A12', '12000 ms', 'UNABLE TO CONNECT']) { const row = `| Permanent codes (0A) | failed: Adapter error for "0A": (${kept}) | 0.1 s |`; assert.equal(tableOf(row, form), row); }
  // The chip of the cable is the only thing that the browser says about it. What nobody knows stays open.
  assert.equal(Object.fromEntries(fields('works')).adapter, `${checks.works.adapter}, USB 1A86:7523`);
  assert.deepEqual(formFields('no_adapter', undefined, { version: '1', system: '', device: {} }).map(([id]) => id), ['result', 'version', 'install']);
  // After a reading there is no table, and where nothing was read, only the version and the way are known. The owner is told what is left to add.
  const bare = formAddress(form, formFields(undefined, '', { version: '1', system: '', device: {} }));
  assert.deepEqual([bare.whole, Object.keys(Object.fromEntries(new URL(bare.address).searchParams))], [true, ['template', 'version', 'install']]);
  for (const lang of langs) for (const point of lang === 'en' ? [/takes this to GitHub.*no trouble codes and no values/, /which adapter and which car it was, and how it went/, /public only after/] : [/GitHubに渡り、.*故障コードや値は入りません/, /アダプタの名前、車種、試した結果は、フォームに書き足して/, /公開されるのは、フォームを送信したあと/]) assert.match(words[lang].tell_note, point);
  // A device that says strange things for long: the table stays here, and the address holds the rest.
  const strange = formAddress(form, fields('works'), 'ÿ'.repeat(900));
  assert.deepEqual([strange.whole, new URL(strange.address).searchParams.has('check'), new URL(strange.address).searchParams.get('version')], [false, false, '1.2.3 (abcdef0)']);
  // The system and the browser with its first number, not the model of the phone.
  const brands = [{ brand: 'Not;A=Brand', version: '99' }, { brand: 'Google Chrome', version: '159' }, { brand: 'Chromium', version: '159' }];
  assert.deepEqual([systemOf({ platform: 'Android', brands }), systemOf({ platform: 'Linux', brands: brands.toSpliced(1, 1) }), systemOf({ platform: 'macOS' }), systemOf(undefined)], ['Android, Google Chrome 159', 'Linux, Chromium 159', 'macOS', '']);
});
test('the scripts of the page write what a car says as text, send nothing and clear nothing; only a tab keeps the last result', () => {
  for (const name of ['obd2-reader.js', 'obd2-reader-core.js']) {
    const script = readFileSync(new URL(`assets/js/${name}`, root), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/ .*$/gm, '');
    assert.doesNotMatch(script, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|DOMParser|setAttribute\(.on/, name);
    assert.doesNotMatch(script, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|indexedDB|caches|cookie|sendRaw|['"`]04/, name);
    assert.equal(/sessionStorage/.test(script), name === 'obd2-reader.js', name);
  }
});
const OUR_WORDS = /Claude|\btools?\b|\bservers?\b|\bterminals?\b|\bports?\b|サーバー|ターミナル|(?<![レサ])ポート/i;
test('the question for the AI asks for danger first, then facts apart from guesses, then the cheapest check', () => {
  for (const [lang, order, never] of [
    ['en', [/1\. Danger: .*first/, /2\. Facts: only/, /3\. Guesses: .*marked as guesses/, /4\. .*cheapest check first/], [/do not mean normal/, /Do not suggest clearing/, /do not ask for the VIN/]],
    ['ja', [/1\. 危険：.*最初に/, /2\. 事実：/, /3\. 推測：.*推測だと書いて/, /4\. .*お金のかからない確認から/], [/正常という意味ではありません/, /消去はすすめないで/, /車台番号は聞かないで/]]]) {
    const { question } = words[lang].script, lines = question.split('\n');
    order.forEach((point, i) => assert.match(lines[i + 1], point));
    for (const rule of never) assert.match(lines.at(-1), rule);
    for (const sign of lang === 'en' ? ['flashing', 'red light', 'stalls', 'no power', 'smoke', 'smell of fuel', 'exhaust gas', 'overheating', 'brakes', 'steering'] : ['点滅', '赤い警告灯', 'エンスト', 'パワー不足', '煙', 'ガソリンや軽油のにおい', '排気ガス', 'オーバーヒート', 'ブレーキ', 'ハンドル']) assert.ok(lines[1].includes(sign), sign);
    // What an owner reads when something goes wrong has none of our words.
    const { question: asked, copied, not_copied, ...script } = words[lang].script, { copy_text, feedback, code, code_version, ...page } = words[lang];
    for (const text of Object.values(script).filter(value => typeof value === 'string')) assert.doesNotMatch(text, OUR_WORDS, text);
    assert.doesNotMatch(JSON.stringify({ ...page, script: '' }), OUR_WORDS);
  }
});

test('no code and no light, but self-tests that have not run: that is no all-clear', () => {
  const sentence = { en: 'But the car has not finished 5 of its own self-tests.', ja: 'ただし、車が自分でする検査が、5項目終わっていません。' };
  /** The healthy car after its battery was changed, or with something else that is not as it should be. */
  const car = (open, change = () => {}) => {
    const report = structuredClone(readings.healthy), { sections } = report;
    for (const name of open) sections.read_readiness.data.readiness_monitors[name] = 'incomplete';
    change(sections);
    return report;
  };
  const five = ['catalyst', 'evaporative_system', 'oxygen_sensor', 'oxygen_sensor_heater', 'egr_system'];
  for (const lang of langs) {
    const t = words[lang].script, codes = report => plainWords(report, t).three[1];
    const { main, more } = codes(car(five));
    assert.ok(main.startsWith(t.codes_none) && main.endsWith(sentence[lang]), main);
    assert.equal(more, t.tests_not_done_why);
    assert.equal(plainWords(car(five), t).count, '0');
    assert.match(more, lang === 'en' ? /battery change.*used car.*smog check.*read it again\.$/ : /バッテリー交換.*中古車.*車検.*もう一度読み取ってください。$/);
    // Everything has run, or only the one of the fuel vapor has not, which hardly ever finishes on some cars: nothing to add.
    for (const open of [[], ['evaporative_system']]) assert.doesNotMatch(JSON.stringify(codes(car(open))), lang === 'en' ? /self-tests/ : /自分でする検査/, open.join());
    // With a code, or a light, that comes first. With a list that could not be read, nobody knows that there is none.
    for (const change of [sections => { sections.read_dtcs.data.stored_dtcs = ['P0171']; }, sections => { sections.read_dtcs.data.mil_on = true; }, sections => { sections.read_permanent_dtcs = { is_error: true, data: {} }; }]) {
      assert.ok(!codes(car(five, change)).main.includes(t.tests_not_done.split('NUMBER')[1].trim()));
    }
  }
});
test('before an inspection: how many self-tests are open, the official limits with their pages, and never that a car will pass', () => {
  const said = (change, lang) => { const report = structuredClone(readings.healthy), t = words[lang].script; change(report.sections); return [plainWords(report, t).soon, t]; };
  const open = (...names) => sections => { for (const name of names) sections.read_readiness.data.readiness_monitors[name] = 'incomplete'; };
  for (const lang of langs) {
    const [three, t] = said(open('catalyst', 'evaporative_system', 'oxygen_sensor'), lang);
    assert.equal(three, t.soon_open.replace('NUMBER', 3));
    // The one of the fuel vapor counts here, although above it says nothing about cleared codes.
    assert.equal(said(open('evaporative_system'), lang)[0], t.soon_one);
    assert.equal(said(() => {}, lang)[0], t.soon_done);
    assert.equal(said(sections => { sections.read_readiness = { is_error: true, data: {} }; }, lang)[0], t.soon_unknown);
    assert.equal(said(({ read_readiness: { data } }) => { for (const name in data.readiness_monitors) data.readiness_monitors[name] = 'not_supported'; }, lang)[0], t.soon_unknown, 'a car that has none of them has not finished them');
    const { soon_lines, soon_note } = words[lang], text = soon_lines.map(one => one.text).join(' ');
    assert.match(soon_note, lang === 'en' ? /cannot tell you whether your car will pass/ : /車検に通るかどうかは分かりません/);
    assert.doesNotMatch(text, /will pass|通ります|(?<!不)合格/);
    assert.match(text, lang === 'en' ? /If the light is off, some days of normal driving/ : /警告灯が消えていれば、ふだんの運転を数日続ける/, 'nobody is told to drive with the light on');
    assert.match(text, lang === 'en' ? /Do not clear codes before the check\.$/ : /コードだけを消さないでください。$/);
  }
  // 40 CFR 85.2222(c)(2), and the standards of California's Bureau of Automotive Repair (newsletter of 2025-10-15, page changed 2025-12-02, and its OBD Test Reference).
  const [epa, california] = words.en.soon_lines;
  assert.match(epa.text, /model years 1996 to 2000 may have up to two unfinished self-tests, 2001 and newer up to one\.$/);
  assert.match(epa.url, /\/40\/85\.2222$/);
  assert.match(california.text, /Gasoline, 1996 to 1999: any one .*2000 and newer: only the one of the evaporative system \(EVAP\)\. Diesel, 1998 to 2006: none; 2007 and newer: only those of the particulate filter and the NMHC catalyst\. A code that stays after clearing \(a permanent code\) fails a car of 2010 or newer, unless it has done 15 warm-ups and 200 miles since the codes were cleared\./);
  assert.match(words.ja.soon_lines[1].text, /1つも終わっていない車も、不合格です。/, 'the ministry counts it so: mlit.go.jp/jidosha/content/002008190.pdf, 2026-06-24');
  assert.match(california.url, /^https:\/\/www\.bar\.ca\.gov\//);
});
test('a light that is on in a real car: call before the next drive, in the words of the page about codes; emergency numbers of other countries come first in English', () => {
  assert.match(words.ja.light_now, /次に乗る前に、販売店か整備工場に電話して、乗って行ってよいかを聞いてください。.*運転しないで電話してください。$/);
  assert.match(words.en.light_now, /before the next drive, call your dealer or a workshop, and ask whether you may drive it there\. .*do not drive, and call\.$/);
  assert.match(words.en.danger_where, /^In the US and Canada, call 911\. In most of Europe, call 112\. .*for Japan\.$/);
  for (const { call } of words.en.danger_calls) assert.match(call, /^In Japan: call /);
  const page = readFileSync(new URL('_includes/obd2-reader.html', root), 'utf8');
  assert.ok(page.indexOf("if include.lang == 'en' %}<p><strong>{{ t.danger_where }}") < page.indexOf('for call in t.danger_calls'), 'before the first button');
});
