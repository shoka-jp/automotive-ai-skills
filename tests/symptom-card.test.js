// What the symptom card (tools/symptom-card*.html) says. tests/symptom-card-browser.mjs tests the page itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { cardText, makeCard, tidy } from '../assets/js/symptom-card-core.js';

const root = new URL('../', import.meta.url), read = path => readFileSync(new URL(path, root), 'utf8');
const toJSON = 'import json, sys, yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1], encoding="utf-8"))))';
const yaml = ['python3', 'python'].map(python => spawnSync(python, ['-c', toJSON, '_data/symptom_card.yml'], { cwd: root, encoding: 'utf8' })).find(run => !run.error);
assert.equal(yaml.status, 0, yaml.stderr);
const words = JSON.parse(yaml.stdout), { cars } = JSON.parse(read('_data/cars.json'));
const parts = words.steps.flatMap(step => step.parts || []), LANGS = ['ja', 'en'];
const DO_NOT_DRIVE = { ja: '工場まで運転しないで、電話してください。', en: 'Do not drive to the workshop. Call.' };
const HELP = { ja: 'https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.ja.html', en: 'https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.html' };
const text = (answers, lang = 'ja') => cardText(makeCard(words, answers), lang, HELP[lang]);
const line = (answers, id) => makeCard(words, answers).lines.find(line => line.id === id)?.text;
/** Every { ja, en } of the words with its place. */
const pairs = (value, place = '') => (value && typeof value === 'object'
  ? ['ja', 'en'].some(lang => typeof value[lang] === 'string') ? [[place, value]] : Object.entries(value).flatMap(([key, inner]) => pairs(inner, `${place} ${key}`)) : []);

// The three cards of the pull request that brought this page.
const EXAMPLES = {
  'a noise when braking downhill in the cold': [{
    car: cars['fit-gk-gp'].label, day: '2026-12-25', typed: { code: '2014' },
    picked: { strange: ['noise'], sound: ['squeal'], where: ['front', 'left'], light: ['none'], since: ['weeks'], often: ['same'], when: ['braking', 'downhill', 'chilly'], work: ['tires', 'after'], ask: ['safe'] },
  }, `工場まで運転しないで、電話してください。（ブレーキ）
${HELP.ja}
症状カード（2026年12月25日記入）
車：ホンダ フィット GK3〜GK6／GP5〜GP6（2014）
症状：音がする、キーキー、前、左
いつから：数週間前から
頻度：同じ場面で毎回
どんなとき：ブレーキを踏むとき、下り坂、寒い日
警告灯：ついていない
最近の作業：タイヤ交換、作業後に始まった
聞きたいこと：このまま運転しても安全ですか。`],
  'a battery that is dead on Mondays': [{
    car: cars['wagon-r'].label, day: '2026-12-25', typed: { code: '2010', strange: '月曜の朝が多い', work: '11月', guess: 'ドライブレコーダー' },
    picked: { strange: ['start'], starter: ['clicks'], light: ['none'], since: ['weeks'], often: ['same'], when: ['parked'], work: ['battery', 'jump'], ask: ['total'] },
  }, `症状カード（2026年12月25日記入）
車：スズキ ワゴンR MH23S（2010）
症状：エンジンがかからない、カチカチ鳴るだけ、「月曜の朝が多い」
いつから：数週間前から
頻度：同じ場面で毎回
どんなとき：数日停めたあと
警告灯：ついていない
最近の作業：バッテリー交換、ジャンプスタート、「11月」
聞きたいこと：作業の前に、合計の金額を教えてください。
本人の推測：「ドライブレコーダー」
「」の中は、本人が書いたままの言葉です。`],
  'a red battery light since yesterday': [{
    car: cars['dayz-b43w'].label, day: '2026-12-25', typed: { code: '2020' },
    picked: { light: ['battery'], since: ['yesterday'], often: ['always'], work: ['none'], ask: ['safe', 'recall'] },
  }, `工場まで運転しないで、電話してください。（赤い警告灯）
${HELP.ja}
症状カード（2026年12月25日記入）
車：日産 デイズ B43W/B46W（2020）
症状：警告灯
いつから：昨日から
頻度：いつも
どんなとき：不明
警告灯：赤いバッテリー
最近の作業：知る限りない
聞きたいこと：このまま運転しても安全ですか。リコールも調べてください。`],
};

test('every word is there in both languages, and eight questions are asked, the ones about a danger first', () => {
  for (const [place, value] of pairs(words)) for (const lang of LANGS) assert.ok(typeof value[lang] === 'string' && value[lang].trim(), `${place}: ${lang}`);
  assert.ok(pairs(words).length > 100);
  assert.deepEqual(Object.keys(words.page.ja).sort(), Object.keys(words.page.en).sort());
  assert.deepEqual(words.steps.map(step => step.id), ['strange', 'light', 'since', 'often', 'when', 'work', 'car', 'ask']);
  for (const { id, options } of parts) {
    assert.equal(new Set(options.map(option => option.id)).size, options.length, id);
    for (const lang of LANGS) assert.equal(new Set(options.map(option => option[lang])).size, options.length, `${id}, ${lang}: no answer twice`);
  }
  for (const step of words.steps.filter(step => step.parts)) { const ids = step.parts.flatMap(part => part.options.map(option => option.id)); assert.equal(new Set(ids).size, ids.length, `${step.id}: an id twice`); }
  // A question that waits for an answer waits for one that its own step has.
  for (const step of words.steps) for (const { needs } of [...step.parts || [], step.own || {}]) for (const id of needs || []) assert.ok(step.parts[0].options.some(option => option.id === id), id);
  // When the work was done, and what it was, is asked after each of them.
  const { parts: [work], own } = words.steps.find(step => step.id === 'work');
  assert.deepEqual(own.needs, work.options.map(option => option.id).filter(id => !['after', 'none'].includes(id)));
});

test('whoever taps something dangerous reads first: do not drive there, call', () => {
  const dangers = { strange: ['stall', 'brakes', 'steering', 'smoke', 'fuel', 'heat'], light: ['battery', 'heat', 'oil', 'brakes', 'red', 'flashes'], when: ['braking'] };
  const harmless = Object.fromEntries(parts.map(part => [part.id, part.options.filter(option => !option.danger && !option.alone).map(option => option.id)]));
  assert.deepEqual(Object.fromEntries(parts.map(part => [part.id, part.options.filter(option => option.danger).map(option => option.id)]).filter(([, ids]) => ids.length)), dangers);
  for (const lang of LANGS) {
    assert.equal(words.card.danger[lang], DO_NOT_DRIVE[lang]);
    assert.ok(!text({ picked: harmless }, lang).includes(DO_NOT_DRIVE[lang]), 'no alarm without a reason');
    for (const [part, ids] of Object.entries(dangers)) for (const id of ids) {
      const why = parts.find(({ id }) => id === part).options.find(option => option.id === id).danger;
      // Alone, or as the last of many answers.
      for (const picked of [{ [part]: [id] }, { ...harmless, [part]: [...harmless[part], id] }]) {
        const lines = text({ picked, typed: { strange: 'x', guess: 'y' }, car: cars.nbox.label }, lang).split('\n');
        assert.equal(lines[0], `${DO_NOT_DRIVE.ja}（${why.ja}）`);
        assert.equal(lines[lang === 'ja' ? 1 : 2], HELP[lang]);
        if (lang === 'en') assert.equal(lines[1], `${DO_NOT_DRIVE.en} (${why.en})`);
      }
    }
  }
  assert.match(text({ picked: { strange: ['brakes', 'fuel'], light: ['battery', 'oil'], when: ['braking'] } }), /^工場まで運転しないで、電話してください。（ブレーキ、ガソリンのにおい、赤い警告灯）\n/, 'each reason once');
});

test('whoever writes it instead of tapping it is warned, too', () => {
  const written = text => makeCard(words, { typed: { strange: text } }).danger?.ja.match(/（(.*)）/)[1];
  for (const [text, why] of [['ブレーキを踏むとキーキー鳴る', 'ブレーキ'], ['ﾌﾞﾚｰｷが甘い', 'ブレーキ'], ['Squeaks when I BRAKE', 'ブレーキ'], ['ハンドルが重い', 'ハンドル'], ['煙が出た', '煙・焦げたにおい'], ['車内がガソリンくさい', 'ガソリンのにおい'],
    ['it smells of fuel', 'ガソリンのにおい'], ['overheats on hills', 'オーバーヒート'], ['a red light came on, now it is flashing', '赤い警告灯、点滅する警告灯'], ['信号でエンスト', 'エンスト'], ['It stalled twice', 'エンスト'], ['焦げたにおいがする', '煙・焦げたにおい'], ['weak handbrake', 'ブレーキ']]) assert.equal(written(text), why, text);
  assert.match(makeCard(words, { typed: { guess: 'brake pads' } }).danger.ja, /（ブレーキ）$/);
  // Everyday words that sound alike are no alarm.
  for (const text of ['ガソリンを入れたあと', '燃費が悪い', 'fuel gauge does not move', '左の前からカタカタ', '赤い車です', 'rattles on bumps', 'since I installed a dash cam', 'it shakes at a red light', '赤信号でふるえる', 'こげ茶色の液がもれる']) assert.equal(written(text), undefined, text);
  // Whatever may be going on right now needs more than a call.
  assert.deepEqual([['煙'], ['ガソリン臭い'], ['ブレーキ']].map(([text]) => makeCard(words, { typed: { strange: text } }).now), [true, true, false]);
  assert.deepEqual(parts.flatMap(part => part.options.filter(option => option.now).map(option => option.id)), ['smoke', 'fuel']);
  for (const { danger, words: list } of parts.flatMap(part => part.options)) assert.ok(!list || danger && list.every(word => word === word.toLowerCase() && !/[\\^$.*+?()[\]{}|]/.test(word)), 'plain words in small letters');
});

test('the words about a danger are those of the other pages', () => {
  const plain = html => html.split(/<[^>]*>/).join('').replace(/\s+/g, ' '), markdown = path => read(path).replaceAll('**', '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  for (const [lang, file, sentences] of [
    ['ja', 'docs/car-stopped.ja.md', ['エンジンを切り、全員が車から離れます。火を近づけないでください。', '煙や火、燃料の漏れは119番です。']],
    ['en', 'docs/car-stopped.md', ['engine off, everybody away from the car, no flames.', 'Smoke, fire or leaking fuel: call 119.']]]) {
    for (const sentence of sentences) for (const own of [plain(words.page[lang].now), markdown(file)]) assert.ok(own.toLowerCase().includes(sentence.toLowerCase()), `${file}: ${sentence}`);
  }
  // The list of the OBD-II skill. When it grows, the card needs an answer for the new sign.
  assert.match(read('skills/obd2-diagnostic-assistant/README.md'), /A flashing engine light, a red oil pressure light, overheating, smoke that does not come from the exhaust, a fuel smell, and loss of braking or steering mean "tow it"/);
  // A light has the same words as on the pages of the cars, to which the line below the card leads.
  const lights = read('data/warning-lights.yaml');
  for (const id of ['battery', 'heat', 'engine']) for (const lang of LANGS) assert.ok(lights.includes(parts.find(part => part.id === 'light').options.find(option => option.id === id)[lang].replace(/^[A-Z]/, letter => letter.toLowerCase())), `${id}, ${lang}`);
  // The link of the warning leads to the order of the calls.
  for (const [file, heading] of [['docs/car-stopped.ja.md', '## 電話する順番\n'], ['docs/car-stopped.md', '## Whom to call\n']]) assert.ok(read(file).includes(heading), file);
});

test('a question without an answer is "not known", never "no"', () => {
  const facts = ['car', 'strange', 'since', 'often', 'when', 'light', 'work'], nothing = makeCard(words, {});
  assert.deepEqual(nothing.lines.map(({ id, text }) => [id, text]), facts.map(id => [id, { ja: '不明', en: 'not known' }]));
  assert.deepEqual([nothing.empty, nothing.danger, nothing.typed], [true, null, null]);
  // "I do not know" is no answer either. One answer leaves the others open.
  assert.equal(makeCard(words, { picked: { since: ['unknown'], often: ['unknown'] } }).empty, true);
  for (const { id } of parts) for (const option of parts.find(part => part.id === id).options.filter(option => !option.unknown)) {
    const { lines, empty } = makeCard(words, { picked: { [id]: [option.id] } });
    assert.equal(empty, false, option.ja);
    assert.ok(lines.filter(({ text }) => text.ja === '不明').length >= 5, option.ja);
  }
  // Only whoever taps "none" has said so.
  assert.deepEqual([line({ picked: { light: ['none'] } }, 'light'), line({ picked: { work: ['none'] } }, 'work')], [{ ja: 'ついていない', en: 'None' }, { ja: '知る限りない', en: 'Nothing that I know of' }]);
  assert.deepEqual(line({ picked: { light: ['none'] } }, 'strange'), { ja: '不明', en: 'not known' });
});

test('the lines stand in one order, and a guess stands at the end and is left out when there is none', () => {
  const all = { picked: Object.fromEntries(parts.map(part => [part.id, part.options.map(option => option.id)])), typed: { guess: 'air flow meter', strange: 'whines', work: 'dash cam', ask: 'when?' }, car: cars.nbox.label };
  assert.deepEqual(makeCard(words, all).lines.map(({ id }) => id), ['car', 'strange', 'since', 'often', 'when', 'light', 'work', 'ask', 'guess']);
  assert.deepEqual(makeCard(words, { ...all, typed: {} }).lines.map(({ id }) => id).at(-1), 'ask');
  assert.deepEqual(makeCard(words, all).lines.at(-1), { id: 'guess', name: { ja: '本人の推測', en: 'My guess' }, text: { ja: '「air flow meter」', en: '「air flow meter」' } });
  const nowhere = makeCard(words, all).lines.slice(0, -1).flatMap(({ text }) => Object.values(text));
  assert.ok(nowhere.every(text => !text.includes('air flow meter')), 'the guess stands nowhere else');
});

test('one tap for each work that a mechanic has to know of', () => {
  assert.deepEqual(parts.find(part => part.id === 'work').options.map(({ ja, en }) => `${ja} / ${en}`), ['バッテリー交換 / New battery', 'ジャンプスタート / Jump start', '故障コード消去 / Trouble codes cleared', 'オイル交換 / Oil change',
    'タイヤ交換 / Tires changed', '車検・点検 / Shaken or service', '事故の修理 / Repair after an accident', 'ほかの作業 / Something else', '作業後に始まった / It began after this', '知る限りない / Nothing that I know of']);
  assert.equal(parts.find(part => part.id === 'ask').options[0].ja, 'このまま運転しても安全ですか。');
});

test('typed words stay as they are and are marked; a chassis number does not get onto the card', () => {
  const typed = { car: 'Subaru  Legacy', code: '2004', strange: 'a <b>whine</b>\nfrom the 「left」', guess: 'belt' }, { lines, typed: note } = makeCard(words, { typed, picked: { strange: ['noise'] } });
  assert.deepEqual(lines[0].text, { ja: '「Subaru Legacy」（2004）', en: '「Subaru Legacy」 (2004)' });
  assert.deepEqual(lines[1].text, { ja: '音がする、「a <b>whine</b> from the 『left』」', en: 'A noise · 「a <b>whine</b> from the 『left』」' });
  assert.deepEqual(note, { ja: '「」の中は、本人が書いたままの言葉です。', en: 'Words in 「」 are the owner’s own, as typed.' });
  // A year or a model code needs no mark; a year in words does.
  assert.equal(makeCard(words, { car: cars.nbox.label, typed: { code: '2019' } }).typed, null);
  assert.equal(line({ car: cars.nbox.label, typed: { code: 'DBA-JF3' } }, 'car').ja, 'ホンダ N-BOX JF3/JF4（DBA-JF3）');
  assert.equal(line({ car: cars.nbox.label, typed: { code: '令和元年' } }, 'car').ja, 'ホンダ N-BOX JF3/JF4（「令和元年」）');
  assert.equal(line({ typed: { code: 'JF3' } }, 'car').ja, 'JF3');
  // The number stands beside the code on the certificate. These numbers are made up.
  for (const [whole, code] of [['JF3-1234567', 'JF3'], ['ＪＦ３－１２３４５６７', 'JF3'], ['DBA-JF3-1234567', 'DBA-JF3'], ['mh23s - 123456', 'mh23s'], ['ABCDE12345F678901', ''], ['2019 ZVW50-1234567 です', '2019 ZVW50 です']]) assert.equal(tidy(whole), code);
  for (const text of ['85000 km', '80-100 km/h', '2019-04', 'ＪＦ３', 'P0420, P0171', '8時～9時']) assert.equal(tidy(text), text);
});

test('half a page: the three examples take at most twelve lines', () => {
  for (const [name, [answers, card]] of Object.entries(EXAMPLES)) {
    assert.equal(text(answers), card, name);
    assert.ok(card.split('\n').length <= 12, name);
    // On the English page the same Japanese lines, each with its English one below.
    const lines = text(answers, 'en').split('\n').filter(line => !line.startsWith('https:'));
    assert.deepEqual(lines.filter((_, i) => i % 2 === 0), card.split('\n').filter(line => !line.startsWith('https:')), name);
    assert.ok(lines.filter((_, i) => i % 2).every(line => !/[ぁ-んァ-ヶ一-龠]/.test(line.replace(/「[^」]*」/g, ''))), name);
  }
  assert.equal(text(EXAMPLES['a red battery light since yesterday'][0], 'en'), `工場まで運転しないで、電話してください。（赤い警告灯）
Do not drive to the workshop. Call. (a red warning light)
${HELP.en}
症状カード（2026年12月25日記入）
Symptom card (filled in on 2026-12-25)
車：日産 デイズ B43W/B46W（2020）
Car: Nissan Dayz B43W/B46W (2020)
症状：警告灯
Symptom: A warning light
いつから：昨日から
Since when: Yesterday
頻度：いつも
How often: All the time
どんなとき：不明
When: not known
警告灯：赤いバッテリー
Light: Red battery
最近の作業：知る限りない
Recent work: Nothing that I know of
聞きたいこと：このまま運転しても安全ですか。リコールも調べてください。
Questions: Is it safe to drive as it is? Please check for recalls, too.`);
});

test('no price, no law, no cause', () => {
  const said = pairs({ steps: words.steps, card: words.card }).flatMap(([place, value]) => LANGS.map(lang => [`${place} ${lang}`, value[lang]]));
  for (const [place, text] of said) assert.doesNotMatch(text, /[¥￥]|\d\s*(?:円|yen)|法律|違反|違法|\blaws?\b|illegal|原因は|because|diagnos|診断/i, place);
  // The word "cause" stands only where the owner may guess, and where the page sends the guess there.
  assert.deepEqual(said.filter(([, text]) => /原因|cause/.test(text)).map(([place]) => place), [' steps 0 own hint ja']);
});

test('every car of the list has the page to which the line below the card leads', () => {
  assert.equal(Object.keys(cars).length >= 35, true);
  for (const id of Object.keys(cars)) for (const suffix of ['', '.ja']) assert.ok(existsSync(new URL(`cars/${id}${suffix}.md`, root)), id + suffix);
});
