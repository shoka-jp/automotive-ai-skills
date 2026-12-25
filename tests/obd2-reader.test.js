// What the page that reads a car (tools/obd2-reader*.html) says about a report. tests/reader-browser.mjs tests the page itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { blocks, cut, gapText, plainWords, stepText, textForAI } from '../assets/js/obd2-reader-core.js';

const root = new URL('../', import.meta.url), { folder } = JSON.parse(readFileSync(new URL('_data/obd2_mcp.json', root), 'utf8'));
const { MockTransport, MOCK_SCENARIOS, partsOf, readCar, renderReport } = await import(new URL(`assets/obd2-mcp/${folder}/browser.js`, root));
const toJSON = 'import json, sys, yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1], encoding="utf-8"))))';
const yaml = ['python3', 'python'].map(python => spawnSync(python, ['-c', toJSON, '_data/obd2_reader.yml'], { cwd: root, encoding: 'utf8' })).find(run => !run.error);
assert.equal(yaml.status, 0, yaml.stderr);
const { cars, ...words } = JSON.parse(yaml.stdout), langs = Object.keys(words);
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
  assert.deepEqual([stepText(words.en.script, 1, 5, 'read_dtcs'), stepText(words.ja.script, 1, 5, 'read_dtcs')], ['1 of 5: trouble codes', '5つのうち1つ目：故障コード']);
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
    ['en', ['a red light stays on', 'smoke, a smell of fuel, overheating, or something wrong with the brakes or the steering'], 'first stop where it is safe and switch the engine off.'],
    ['ja', ['警告灯の点滅、消えない赤い警告灯、煙、ガソリンのにおい、オーバーヒート、ブレーキやハンドルの異常'], '先に安全な所に止めて、エンジンを切ってください。']]) {
    for (const sign of signs) for (const text of [words[lang].stop_first, words[lang].script.question]) assert.ok(text.includes(sign), `${lang}: ${sign}`);
    assert.ok(words[lang].stop_first.endsWith(stop), lang);
  }
  assert.match(words.en.stop_first, /^If a light is flashing,/);
  assert.match(words.en.own_text, /not on an iPhone\.$/);
  assert.match(words.ja.own_text, /iPhoneではできません。$/);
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
test('the scripts of the page write what a car says as text, keep nothing and clear nothing', () => {
  for (const name of ['obd2-reader.js', 'obd2-reader-core.js']) {
    const script = readFileSync(new URL(`assets/js/${name}`, root), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/ .*$/gm, '');
    assert.doesNotMatch(script, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|DOMParser|setAttribute\(.on/, name);
    assert.doesNotMatch(script, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|Storage|indexedDB|cookie|sendRaw|['"`]04/, name);
  }
});
test('the question for the AI asks for danger first, then facts apart from guesses, then the cheapest check', () => {
  for (const [lang, order, never] of [
    ['en', [/1\. Danger: .*first/, /2\. Facts: only/, /3\. Guesses: .*marked as guesses/, /4\. .*cheapest check first/], [/do not mean normal/, /Do not suggest clearing/, /do not ask for the VIN/]],
    ['ja', [/1\. 危険：.*最初に/, /2\. 事実：/, /3\. 推測：.*推測だと書いて/, /4\. .*お金のかからない確認から/], [/正常という意味ではありません/, /消去はすすめないで/, /車台番号は聞かないで/]]]) {
    const { question } = words[lang].script, lines = question.split('\n');
    order.forEach((point, i) => assert.match(lines[i + 1], point));
    for (const rule of never) assert.match(lines.at(-1), rule);
    for (const sign of lang === 'en' ? ['flashing', 'red light', 'smoke', 'smell of fuel', 'overheating', 'brakes', 'steering'] : ['点滅', '赤い警告灯', '煙', 'ガソリンのにおい', 'オーバーヒート', 'ブレーキ', 'ハンドル']) assert.ok(lines[1].includes(sign), sign);
    // What an owner reads when something goes wrong has none of our words.
    const { not_loaded, not_read, broke, missing, missing_values } = words[lang].script;
    for (const text of [words[lang].not_working, not_loaded, not_read, broke, missing, missing_values]) assert.doesNotMatch(text, /Claude|tool|server|terminal|port\b|サーバー|ターミナル|ポート/i, text);
  }
});
