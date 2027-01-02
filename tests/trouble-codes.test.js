// What the page about trouble codes (tools/trouble-codes*.html) says, and which explanation a code gets. tests/trouble-codes-browser.mjs tests the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { codesIn, expand, explain, kindOf, questionFor } from '../assets/js/trouble-codes-core.js';

const root = new URL('../', import.meta.url);
const toJSON = 'import json, sys, yaml; print(json.dumps([yaml.safe_load(open(path, encoding="utf-8")) for path in sys.argv[1:]]))';
const yaml = ['python3', 'python'].map(python => spawnSync(python, ['-c', toJSON, '_data/trouble_codes.yml', '_data/obd2_reader.yml'], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 })).find(run => !run.error);
assert.equal(yaml.status, 0, yaml.stderr);
const [{ examples, page, groups }, reader] = JSON.parse(yaml.stdout), LANGS = ['ja', 'en'], include = readFileSync(new URL('_includes/trouble-codes.html', root), 'utf8');
/** Every { ja, en } of a group with its place. */
const pairs = (value, place = '') => (value && typeof value === 'object'
  ? typeof value.ja === 'string' ? [[place.trim(), value]] : Object.entries(value).flatMap(([key, inner]) => pairs(inner, `${place} ${key}`)) : []);
const keys = value => (value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, keys(inner)])) : typeof value);

test('people write a code in many ways', () => {
  for (const [typed, codes] of [
    ['P0171', ['P0171']], ['p0171', ['P0171']], ['Ｐ０１７１', ['P0171']], ['P 0171', ['P0171']], ['P-0171', ['P0171']], ['PO171', ['P0171']], ['P171', ['P0171']],
    ['0171', ['P0171']], ['171', ['P0171']], ['420 430', ['P0420', 'P0430']], ['0171、0300', ['P0171', 'P0300']], ['P0171-00 P0300:16', ['P0171', 'P0300']],
    ['P0171P0300', ['P0171', 'P0300']], ['P0171, P0300, P0171', ['P0171', 'P0300']], ['P20EE', ['P20EE']], ['P0A80 P0171', ['P0A80', 'P0171']], ['u0100 C1201 b1234', ['U0100', 'C1201', 'B1234']],
    ['コードは P0420 と P0171、2019年式 走行 123456km', ['P0420', 'P0171']], ['P0420 Catalyst System Efficiency Below Threshold (Bank 1)', ['P0420']],
    ['Code P0420', ['P0420']], ['Trouble code: P0171, P0300', ['P0171', 'P0300']], ['OBD', []], ['ベンツ C200 P0420', ['P0420']], ['P0171C1201', ['P0171', 'C1201']], ['P042', []],
    ['2019年', []], ['P9999', []], ['P01710', []], ['P0171B', []], ['xP0171', []], ['エンジン警告灯', []], ['', []], ['   ', []],
  ]) assert.deepEqual(codesIn(typed), codes, typed);
});

test('in a text about something else only a whole code counts', () => {
  for (const [text, codes] of [['P0171と言われた。', ['P0171']], ['Light on, p0420 and ｐ０３０１', ['P0420', 'P0301']], ['U0100/C1201', ['U0100', 'C1201']],
    ['C200 with a B230F, B4 and P 0420', []], ['B0100000, XP0171, GP5-1234567, 2015', []]]) assert.deepEqual(codesIn(text, { strict: true }), codes, text);
});
test('no script has a look-behind: Safari before 16.4 refuses the whole file, and with it the checklist', () => {
  for (const name of ['brief-core', 'brief-ui', 'symptom-card-core', 'symptom-card', 'trouble-codes-core', 'trouble-codes', 'obd2-reader-core', 'obd2-reader']) assert.doesNotMatch(readFileSync(new URL(`assets/js/${name}.js`, root), 'utf8'), /\(\?<[!=]/, name);
});
test('a range counts in ordinary numbers', () => {
  assert.deepEqual(expand('P0300-P0303 P0316'), ['P0300', 'P0301', 'P0302', 'P0303', 'P0316']);
  assert.deepEqual(expand('P20EE U0100'), ['P20EE', 'U0100']);
  assert.throws(() => expand('P0A7F-P0A80'), /no range/, 'and says so instead of giving nothing');
});

test('several codes: the urgent one first, one explanation for codes that lead to the same steps', () => {
  const found = typed => explain(codesIn(typed), groups).map(({ id, codes }) => `${id} ${codes.join(' ')}`);
  assert.deepEqual(found('P0420 P0171 P0174 P0300'), ['misfire P0300', 'lean P0171 P0174', 'catalyst P0420']);
  assert.deepEqual(found('P0456 P0217 P0420'), ['overheating P0217', 'evap-leak P0456', 'catalyst P0420']);
  assert.deepEqual(found('P0300 P0562'), ['voltage P0562', 'misfire P0300'], 'a low voltage can bring up the others');
  assert.deepEqual(found('P1234 C1201 P0171'), ['chassis C1201', 'lean P0171', 'maker P1234']);
  assert.deepEqual(found('P0456 U0999 C1201 P0217'), ['overheating P0217', 'chassis C1201', 'evap-leak P0456', 'network U0999'], 'brakes and steering before a fuel cap');
  // A code that is by itself a reason not to drive comes before the rest, although others of its group can wait.
  assert.deepEqual(found('P0300 P0094 P0562 P2111'), ['throttle P2111', 'fuel-pressure P0094', 'voltage P0562', 'misfire P0300']);
  assert.deepEqual(found('P0520 P0094'), ['fuel-pressure P0094', 'oil-pressure P0520'], 'also before a group that is urgent as a whole');
  assert.deepEqual([explain(['P0087', 'P0093'], groups), explain(['P0087'], groups)].map(([{ halt }]) => halt), [['P0093'], undefined]);
  assert.deepEqual(found(''), []);
  const [, own, others] = include.match(/if other\[0\] == 'chassis' %\}(\d+)\{% else %\}(\d+)\{% endif %\}/);
  assert.deepEqual(explain(['C1201', 'U0999'], groups).map(({ rank }) => rank), [Number(own), Number(others)], 'the page prints the same ranks');
});

test('how to look without getting hurt stands below that heading of every group, once for all', () => {
  assert.match(readFileSync(new URL('_includes/trouble-code.html', root), 'utf8'), /\{% else %\}\{\{ t\.free \}\}\{% endif %\}<\/\{\{ h \}\}>\s+<p class="small">.+\{% else %\}\{\{ t\.free_note \}\}\{% endif %\}<\/p>\s+<ul>/);
  for (const [lang, signs] of [['ja', ['駐車', '電源を切り', 'READY', '冷えて', 'ファン']], ['en', ['parked', 'switched off', 'READY', 'cold', 'fan']]]) {
    for (const sign of signs) assert.ok(page[lang].free_note.includes(sign), `${lang}: ${sign}`);
  }
});

test('a code without an explanation is never explained by guessing', () => {
  for (const [code, kind] of [['P1171', 'maker'], ['P3000', 'maker'], ['P3400', 'unlisted'], ['P0999', 'unlisted'], ['C0035', 'chassis'], ['C1201', 'chassis'], ['B0001', 'body'], ['U0999', 'network'], ['U1000', 'maker']]) {
    assert.equal(kindOf(code), kind, code);
  }
  for (const lang of LANGS) assert.deepEqual(Object.keys(page[lang].others), ['maker', 'unlisted', 'chassis', 'body', 'network']);
});

test('each group is complete, in both languages, and each code stands in one group', () => {
  const seen = new Map(), ids = new Set(Object.keys(page.en.others));
  for (const group of groups) {
    const { id, codes, rank, only, each = {} } = group;
    assert.match(id, /^[a-z][a-z0-9-]+$/);
    assert.ok(!ids.has(id), `${id} stands there twice`);
    ids.add(id);
    assert.ok(Number.isInteger(rank) && rank > 0 && rank < 90, `${id}: rank`);
    assert.ok([undefined, 'diesel', 'hybrid'].includes(only), `${id}: only`);
    assert.deepEqual(Object.keys(group).filter(key => !['id', 'codes', 'known', 'rank', 'halt', 'away', 'only', 'name', 'stop', 'noticed', 'each', 'free', 'causes', 'wait', 'ask', 'hold'].includes(key)), [], id);
    for (const [name, least, most] of [['free', 1, 3], ['causes', 2, 6], ['ask', 1, 2]]) assert.ok(group[name].length >= least && group[name].length <= most, `${id}: ${group[name].length} × ${name}`);
    for (const name of ['name', 'noticed', 'wait', 'hold']) assert.ok(group[name]?.ja && group[name]?.en, `${id}: ${name}`);
    for (const code of expand(codes)) {
      assert.match(code, /^[PU][0-3][\dA-F]{3}$/, id);
      assert.notEqual(kindOf(code), 'maker', `${code} means something else on each make`);
      assert.ok(!seen.has(code), `${code} stands in ${seen.get(code)} and ${id}`);
      seen.set(code, id);
      assert.deepEqual(explain([code], groups).map(one => [one.id, one.codes]), [[id, [code]]], code);
    }
    for (const some of Object.keys(each)) for (const code of expand(some)) assert.equal(seen.get(code), id, `${id}: each ${code}`);
    // A code that is by itself a reason not to drive: the words say so, and with it nobody reads to ask whether they may drive to the workshop.
    const halts = group.halt ? expand(group.halt) : [], alone = /^このコードなら/.test(group.stop?.ja ?? '');
    for (const code of halts) assert.ok(seen.get(code) === id && (alone ? /^With this code/.test(group.stop.en) : group.stop.ja.includes(code) && group.stop.en.includes(code)), `${id}: ${code}`);
    assert.equal(alone, halts.length === expand(codes).length, `${id}: halt has to name all of its codes, or stop has to name them`);
  }
  for (const { code, group } of examples) assert.equal(seen.get(code), group);
});

test('the words of the explanations', () => {
  for (const group of groups) {
    for (const [place, { ja, en }] of pairs(group)) {
      const at = `${group.id} ${place}`;
      assert.ok(ja.trim() && en?.trim(), at);
      for (const [text, bad] of [[ja, /[¥￥]|[\d万千百]円|法律|違法|義務|必ず|絶対|問題ありません|大丈夫|心配(?:ありません|いりません)|コードを消し|安心/], [en, /[$€£]|\blaw\b|\blegal|\balways\b|safe to drive|no problem|don't worry|\b(?:clear|erase|reset)\b[^.]*\bcode/i]]) assert.doesNotMatch(text, bad, at);
      assert.doesNotMatch(en, /[\u3000-\u9fff\uff00-\uffef]|\b(?:bonnet|petrol|tyre|colour|centre)\b/, at);
      if (/^(?:stop|noticed|wait|hold|free)/.test(place)) { assert.match(ja, /。$/, at); assert.match(en, /[.?]$/, at); }
      // The page takes the last 。 of a question away, and leaves the one between two sentences.
      if (/^ask/.test(place)) { assert.match(ja, /か。$|か（.+）。$/, at); assert.match(en, /\?$/, at); }
      if (/^(?:name|causes|each)/.test(place)) { assert.doesNotMatch(ja, /。$/, at); assert.doesNotMatch(en, /\.$/, at); }
      // In everyday Japanese, 失火 is a fire that somebody caused. Only a question for the workshop has this word alone.
      if (ja.includes('失火') && !/^ask/.test(place)) assert.match(ja, /燃え残り/, at);
    }
    // A card of this length is two and a half screens of a small phone. The page shows the first line of it on the result of a reading, so the name is short.
    const length = pairs(group).reduce((sum, [, { ja }]) => sum + ja.length, 0);
    assert.ok(length <= 560, `${group.id}: ${length} characters`);
    assert.ok(group.name.ja.length <= 30 && group.name.en.length <= 60, `${group.id}: its name`);
  }
});

test('danger first: it says to stop and to call, and never sends anybody to a workshop on their own wheels', () => {
  for (const id of ['oil-pressure', 'overheating', 'voltage', 'misfire', 'lean', 'rich', 'evap-leak', 'evap-valve']) assert.ok(groups.find(group => group.id === id).stop, id);
  for (const { id, stop, rank } of groups.filter(group => group.stop)) {
    assert.match(stop.ja, /ロードサービス|電話/, id);
    assert.match(stop.en, /\bcall\b|\bby phone\b/, id);
    assert.match(stop.ja, /止め|エンジンを切|エンジンをかけ|運転し/, id);
    assert.match(stop.en, /\bstop\b|switch the engine off|do not (?:start|drive)/i, id);
    assert.doesNotMatch(stop.ja, /ゆっくり|近くの(?:整備)?工場まで/, id);
    assert.doesNotMatch(stop.en, /slowly|to the nearest/i, id);
    assert.match(stop.ja, /ロードサービス/, id);
    assert.match(stop.en, /road service/, id);
    assert.doesNotMatch(stop.ja, /工場(?!に電話)|販売店|運転して/, id); // a timing chain: ask by phone before the engine turns
    assert.doesNotMatch(stop.en, /(?<!ask a )workshop|garage|dealer|(?<!not |if you )\bdriv(?:e|ing) (?:it |the car )?(?:to|on|there)\b/i, id);
    assert.ok(rank <= 80, id);
  }
  // What can ruin the engine or stop the car in traffic comes before everything else.
  const first = groups.filter(({ rank }) => rank <= 12).map(({ id }) => id);
  for (const id of ['oil-pressure', 'overheating']) assert.ok(first.includes(id), id);
  assert.deepEqual(groups.filter(({ rank }) => rank <= 20).sort((a, b) => a.rank - b.rank).map(({ id }) => id), ['high-voltage-leak', 'oil-pressure', 'overheating', 'oil-temperature', 'transmission-heat', 'cooling-fan', 'timing-chain', 'brake-switch', 'voltage'], 'whoever moves one of them changes this line, too');
});

test('both languages of the page have the same parts, and the words of the page that reads a car', () => {
  assert.deepEqual(keys(page.ja), keys(page.en));
  for (const lang of LANGS) {
    const t = page[lang];
    assert.equal(t.stop, reader[lang].stop_first, 'the signs of danger are the same on both pages');
    assert.equal(t.whom, reader[lang].whom_to_call);
    assert.equal(t.names_test, reader[lang].script.code_is);
    const [signs] = t.stop.match(lang === 'en' ? /a warning light.+steering/ : /^.+異常/);
    for (const question of [t.question, reader[lang].script.question]) assert.ok(question.includes(signs), `${lang}: the question for an AI has the same signs`);
    // Before anybody pays: who has sold the car, a recall, the maker's warranty, the counter, the estimate and the day of picking it up, in this order.
    assert.equal(t.steps.length, 6);
    assert.match(t.steps[5].text, lang === 'en' ? /Ask: “How did you check that the repair worked\?” The workshop normally clears the codes, so “no code” says little on that day\./ : /「修理のあと、どんな確認をしましたか」と聞いてください。工場は修理のあとにコードを消すのがふつうなので、/, 'a question, and no blame');
    assert.equal(t.steps[5].url, `/tools/obd2-reader${lang === 'en' ? '' : '.ja'}.html`);
    assert.match(t.steps[0].text, lang === 'en' ? /^Bought it used .*Call the seller before you order a repair/ : /^買ったばかりの中古車なら、修理を頼む前に、買った店に電話してください。/);
    assert.match(t.steps[2].text, lang === 'en' ? /8 years or 80,000 miles, whichever comes first.*5 years or 100,000 km, some models differ.*transferred first.*warranty booklet, and ask a dealer/ : /5年、走行10万kmまでです（車種で違います）。.*保証継承.*保証書.*販売店に聞いてください/);
    assert.match(t.steps[2].url, /^https:\/\/(?:www\.epa\.gov|toyota\.jp)\//, 'the source, not a page of ours');
    assert.equal(questionFor(['P0171', 'P0300'], t.question, ', ').match(/P0171, P0300/g).length, 1);
    assert.doesNotMatch(questionFor(['P0171'], t.question, ', '), /CODES/);
  }
  // A code does not say whether one may drive. So the first two lines of this list stand above every explanation, too: anything worse than the orange
  // light alone, and no drive at all; the light alone, and a call before the next drive. No explanation is milder, such as with “shakes hard”.
  assert.match(include, /<h3 id="drive">[^]*?for one in t\.light limit: 2[^]*?<div id="cards">/);
  for (const { id, stop } of groups.filter(({ stop }) => stop)) assert.doesNotMatch(stop.ja + stop.en, /激しく|shakes hard/, id);
  for (const [lang, call, stay] of [['ja', /電話して、乗って行ってよいかを聞いて/, /工場までも運転しないで、ロードサービスを呼んで/], ['en', /call your dealer or a workshop, and ask whether you may drive it there/, /do not drive, not even to the workshop\. Call the road service/]]) {
    const { light } = page[lang];
    assert.match(light[0].text, stay);
    assert.match(light[1].text, call);
    assert.deepEqual(light.map(({ url }) => url?.split('#')[0].replace('.ja', '')), ['/docs/car-stopped.html', '/docs/car-stopped.html', undefined, lang === 'ja' ? '/docs/ja/shaken-checklist.html' : 'https://www.law.cornell.edu/cfr/text/40/85.2222']);
    // The same signs as in the checklist and on the card: whoever has one of them must not end up at “only the orange light”.
    for (const sign of lang === 'ja' ? ['点滅', 'エンスト', 'オーバーヒート', 'ふるえる', '力が出ない', '赤い警告灯', '煙', '燃料のにおい', 'ブレーキやハンドル'] : ['flashing', 'stall', 'overheating', 'shaking', 'no power', 'red light', 'smoke', 'smell of fuel', 'brakes or the steering']) assert.ok(light[0].name.includes(sign), `${lang}: ${sign}`);
    // No light is no proof for an inspection either: the self-tests of the car.
    assert.match(light[3].text, lang === 'ja' ? /自分でする検査が終わっていない/ : /has to finish its own self-tests/);
    assert.doesNotMatch(JSON.stringify(light), /大丈夫|問題ありません|you can drive|safe/);
  }
  assert.match(page.ja.about_text, /整備士の確認は受けていません/);
  assert.match(page.en.about_text, /no mechanic has/);
});

test('the pages ask for nothing but the page with the explanations, and never say which code it is for', () => {
  const plain = name => readFileSync(new URL(`assets/js/${name}`, root), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/ .*$/gm, '');
  const core = plain('trouble-codes-core.js'), asks = script => script.match(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|cookie/g) ?? [];
  assert.deepEqual(asks(core), ['fetch(']);
  assert.match(core, /export async function cardsOf\(address\) \{\s+const answer = await fetch\(address\);/);
  assert.deepEqual(asks(plain('trouble-codes.js')), []);
  assert.doesNotMatch(plain('trouble-codes.js'), /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  assert.match(plain('obd2-reader.js'), /cardsOf\(\$\('meanings'\)\.dataset\.page\)/, 'the address in the page, without anything added');
});
