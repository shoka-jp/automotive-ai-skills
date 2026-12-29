// What the symptom card (tools/symptom-card*.html) says. tests/symptom-card-browser.mjs tests the page itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { messages } from '../assets/js/brief-core.js';
import { cardText, makeCard, tidy } from '../assets/js/symptom-card-core.js';
import { expand } from '../assets/js/trouble-codes-core.js';

const root = new URL('../', import.meta.url), read = path => readFileSync(new URL(path, root), 'utf8');
const toJSON = 'import json, sys, yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1], encoding="utf-8"))))';
const load = path => {
  const run = ['python3', 'python'].map(python => spawnSync(python, ['-c', toJSON, path], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 })).find(run => !run.error);
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout);
};
const words = load('_data/symptom_card.yml'), { cars } = JSON.parse(read('_data/cars.json'));
const parts = words.steps.flatMap(step => step.parts || []), LANGS = ['ja', 'en'];
const DO_NOT_DRIVE = { ja: '工場までも運転しないで、電話してください。', en: 'Do not drive, not even to the workshop. Call.' };
const HELP = { ja: 'https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.ja.html', en: 'https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.html' };
const text = (answers, lang = 'ja') => cardText(makeCard(words, answers), lang, HELP[lang]);
const line = (answers, id) => makeCard(words, answers).lines.find(line => line.id === id)?.text;
/** An answer with what was asked after it. */
const behind = (lang, answer, more) => (more.length ? lang === 'ja' ? `${answer}（${more.join('、')}）` : `${answer} (${more.join(' · ')})` : answer);
/** Every { ja, en } of the words with its place. */
const pairs = (value, place = '') => (value && typeof value === 'object'
  ? ['ja', 'en'].some(lang => typeof value[lang] === 'string') ? [[place, value]] : Object.entries(value).flatMap(([key, inner]) => pairs(inner, `${place} ${key}`)) : []);

// The three cards of the pull request that brought this page, and one with the questions about the brakes and a leak.
const EXAMPLES = {
  'a noise when braking downhill in the cold': [{
    car: cars['fit-gk-gp'].label, day: '2026-12-25', typed: { code: '2014' },
    picked: { strange: ['noise'], sound: ['squeal'], where: ['front', 'left'], light: ['none'], since: ['weeks'], often: ['same'], when: ['braking', 'downhill', 'chilly'], work: ['tires', 'after'], ask: ['safe'] },
  }, `工場までも運転しないで、電話してください。（ブレーキ）
${HELP.ja}
症状カード（2026年12月25日記入）
車：ホンダ フィット GK3〜GK6／GP5〜GP6（2014）
症状：音がする（キーキー・キュルキュル、左前）
いつから：数週間前から
頻度：同じ条件で毎回
どんなとき：ブレーキを踏むとき、下り坂、寒い日
警告灯：ついていない
最近の作業：タイヤ交換、症状はこの作業の後から
聞きたいこと：このまま運転しても安全ですか。`],
  'a battery that is dead on Mondays': [{
    car: cars['wagon-r'].label, day: '2026-12-25', typed: { code: '2010', strange: '月曜の朝が多い', work: '11月', guess: 'ドライブレコーダー' },
    picked: { strange: ['start'], starter: ['clicks'], light: ['none'], since: ['weeks'], often: ['same'], when: ['parked'], work: ['battery', 'jump'], ask: ['total'] },
  }, `症状カード（2026年12月25日記入）
車：スズキ ワゴンR MH23S（2010）
症状：エンジンがかからない（カチカチ鳴るだけ）、「月曜の朝が多い」
いつから：数週間前から
頻度：同じ条件で毎回
どんなとき：数日停めたあと
警告灯：ついていない
最近の作業：バッテリー交換、ジャンプスタート、「11月」
聞きたいこと：作業の前に、合計の金額を教えてください。
本人の推測：「ドライブレコーダー」
「」の中は、本人が書いたままの言葉です。`],
  'a red battery light since yesterday': [{
    car: cars['dayz-b43w'].label, day: '2026-12-25', typed: { code: '2020' },
    picked: { light: ['battery'], since: ['yesterday'], often: ['always'], work: ['none'], ask: ['safe', 'recall'] },
  }, `工場までも運転しないで、電話してください。（赤い警告灯）
${HELP.ja}
症状カード（2026年12月25日記入）
車：日産 デイズ B43W/B46W（2020）
症状：警告灯がついている
いつから：昨日から
頻度：いつも
警告灯：赤いバッテリー
最近の作業：知る限り、なし
聞きたいこと：このまま運転しても安全ですか。リコールも調べてください。`],
  'a soft brake pedal and a leak': [{
    car: cars['wagon-r'].label, day: '2026-12-25', typed: { code: '2010' },
    picked: { strange: ['brakes', 'leak'], feel: ['soft'], liquid: ['dark'], where: ['left', 'rear'], light: ['brakes'], since: ['unknown'], often: ['more'], ask: ['safe'] },
  }, `工場までも運転しないで、電話してください。（ブレーキ、赤い警告灯）
${HELP.ja}
症状カード（2026年12月25日記入）
車：スズキ ワゴンR MH23S（2010）
症状：ブレーキの異常（ペダルがふかふか・奥まで入る）、液がもれる（茶色か黒、左後ろ）
いつから：分からない
頻度：だんだん増えている
どんなとき：未記入
警告灯：赤い（！）
最近の作業：未記入
聞きたいこと：このまま運転しても安全ですか。`],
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
  // A question that waits for an answer waits for one that its own step has. What an answer settles is a question, and a place is made of two answers.
  for (const { settles } of parts.flatMap(part => part.options)) assert.ok(!settles || words.steps.some(step => step.id === settles), settles);
  for (const { join = [], options } of parts) for (const { of } of join) assert.ok(of.length === 2 && of.every(id => options.some(option => option.id === id)), of.join());
  for (const step of words.steps) for (const { needs } of [...step.parts || [], step.own || {}]) for (const id of needs || []) assert.ok(step.parts[0].options.some(option => option.id === id), id);
  // When the work was done, and what it was, is asked after each of them.
  const { parts: [work], own } = words.steps.find(step => step.id === 'work');
  assert.deepEqual(own.needs, work.options.map(option => option.id).filter(id => !['after', 'none'].includes(id)));
});

// Whoever reads no Japanese cannot see that a line of their card is wrong. So every pair stands here once more, beside its other language:
// after a change, read both sides aloud before you copy it here.
const PAIRS = `strange: 症状 = Symptom | どんな症状ですか = What is strange?
strange strange: 音がする = A noise | ふるえる = It shakes | エンジンがかからない = The engine does not start | エンストする = The engine stalls [エンスト = the engine stalls] | ブレーキの異常 = Brakes feel wrong [ブレーキ = brakes] | ハンドルの異常 = Steering feels wrong [ハンドル = steering] | 加速が悪い = Poor acceleration | 変速がおかしい = Gear changes feel wrong | 煙・焦げくさい = Smoke or a burning smell [煙・焦げたにおい = smoke or a burning smell] | ガソリンくさい = A smell of fuel [ガソリンのにおい = a smell of fuel] | オーバーヒート = Overheating [オーバーヒート = overheating] | 液がもれる = Something leaks | エアコンの不調 = Air conditioner or heater | ライト・窓など = Headlights, windows etc. | 警告灯がついている = A warning light is on | タイヤのパンク・傷み = A flat or damaged tire [タイヤ = tires]
strange sound (どんな音ですか = What kind of noise?): キーキー・キュルキュル = Squealing | ゴーゴー = Roaring or humming | ガリガリ = Grinding | カタカタ・ゴトゴト = Rattling or knocking | カチカチ = Clicking | シューシュー = Hissing
strange starter (かけようとすると = When you try to start it): 何も反応がない = Nothing happens | カチカチ鳴るだけ = It only clicks | セルの回りが弱い = It turns slowly | セルはキュルキュル回る = It turns but does not start | 何度かやるとかかる = It starts after some tries
strange feel (ブレーキの感じは = How do the brakes feel?): ペダルがふかふか・奥まで入る = The pedal is soft or goes far down [ブレーキ = brakes] | ペダルが重い = The pedal is hard [ブレーキ = brakes] | 効きが悪い = They brake poorly [ブレーキ = brakes] | 踏むと車が片側に寄る = The car pulls to one side [ブレーキ = brakes] | 踏むと音やふるえが出る = Noise or shaking when braking [ブレーキ = brakes]
strange liquid (もれた液の色は = Color of the leak): 水のように透明 = Clear like water | 緑かピンクか赤 = Green, pink or red | 茶色か黒 = Brown or black
strange where (場所は（運転席から見て） = Where, seen from the driver’s seat?): 前 = Front | 左 = Left | 右 = Right | 後ろ = Rear | 車の下 = Under the car | 車の中 = Inside the car | 左前 = Front left | 右前 = Front right | 左後ろ = Rear left | 右後ろ = Rear right
light: 警告灯 = Light | エンジンがかかっているときに、ついたままだった警告灯は = Which warning light stayed on while the engine was running?
light light: ついていない = None | オレンジや黄色のエンジン = Orange or yellow engine | オレンジや黄色（ほか） = Orange or yellow (another one) | 赤いバッテリー = Red battery [赤い警告灯 = a red warning light] | 赤い温度計 = Red thermometer [赤い警告灯 = a red warning light] | 赤い油さし = Red oil can [赤い警告灯 = a red warning light] | 赤い（！） = Red (!) [赤い警告灯 = a red warning light] | 赤（ほか・不明） = Red (another one or not sure) [赤い警告灯 = a red warning light] | 点滅している = It flashes [点滅する警告灯 = a flashing light]
since: いつから = Since when | いつからですか = Since when?
since since: 今日から = Today | 昨日から = Yesterday | 数日前から = A few days ago | 数週間前から = A few weeks ago | 1か月以上前から = More than a month ago | 分からない = I do not know
often: 頻度 = How often | どのくらい起きますか = How often does it happen?
often often: いつも = All the time | 同じ条件で毎回 = Always in the same situation | ときどき = Now and then | だんだん増えている = More and more often | 1回だけ = Only once | 分からない = I do not know
when: どんなとき = When | どんなときに起きますか = When does it happen?
when when: エンジンが冷えているとき = Engine cold, just started | エンジンが温まってから = Engine warm, after a while | 停車中 = Standing still | 40km/hまで = Up to 40 km/h | 40〜80km/h = 40 to 80 km/h | 80km/h以上 = 80 km/h or more | 加速するとき = Speeding up | ブレーキを踏むとき = Braking [ブレーキ = brakes] | 曲がるとき = In a turn | 段差を越えるとき = Over bumps | 上り坂 = Uphill | 下り坂 = Downhill | 雨の日 = Rain | 給油のあと = After refueling | 寒い日 = Cold weather | 暑い日 = Hot weather | 数日停めたあと = After standing for days
work: 最近の作業 = Recent work | 最近、車にした作業は = What was done to the car last?
work work: バッテリー交換 = New battery | ジャンプスタート = Jump start | 故障コード消去 = Trouble codes cleared | オイル交換 = Oil change | タイヤ交換 = Tires changed | 車検・点検 = Shaken or service | 事故の修理 = Repair after an accident | ほかの作業 = Something else | 症状はこの作業の後から = It began after this | 知る限り、なし = Nothing that I know of
car: 車 = Car | どの車ですか = Which car is it?
ask: 聞きたいこと = Questions | 工場に聞きたいことは = What do you want to know?
ask ask: このまま運転しても安全ですか。 = Is it safe to drive as it is? | 作業の前に、合計の金額を教えてください。 = Please tell me the total before you begin any work. | 何日かかりますか。 = How many days will it take? | リコールも調べてください。 = Please check for recalls, too. | 保証が使えるか、調べてください。 = Please check whether a warranty covers it. | 答えを紙に書いてください。 = Please write your answers down.
card: 症状カード = Symptom card | DAY記入 = filled in on DAY | 工場までも運転しないで、電話してください。 = Do not drive, not even to the workshop. Call. | 分からない = not known | 故障コード = Trouble code | 未記入 = not filled in | 警告灯がついている = A warning light is on | 「」の中は、本人が書いたままの言葉です。 = Words in 「」 are the owner’s own, as typed.
together: タイヤ交換のあと = after a tire change | エンジンの警告灯とふるえ・加速の悪さ = the engine light with shaking or no power
paper: ★に印をつけたら、工場までも運転しないで、電話してください。 = If you tick anything with a ★, do not drive, not even to the workshop. Call. | 分かるものに印をつけます。印のない質問は「未記入」です。「ない」という意味ではありません。 = Tick what you know. No tick means “not filled in”, not “no”. | 記入日 = Date | 車（メーカー、車種、年式、走行距離） = Car (maker, model, year, mileage)`;
test('each Japanese line says what its English one says', () => {
  const pair = ({ ja, en }) => `${ja} = ${en}`, reason = option => pair(option) + (option.danger ? ` [${pair(option.danger)}]` : '');
  const rows = words.steps.flatMap(({ id, name, ask, parts = [] }) => [`${id}: ${pair(name)} | ${pair(ask)}`,
    ...parts.map(part => `${id} ${part.id}${part.name ? ` (${pair(part.name)})` : ''}: ${[...part.options, ...part.join ?? []].map(reason).join(' | ')}`)]);
  rows.push(`card: ${Object.values(words.card).map(pair).join(' | ')}`, `together: ${words.together.map(({ danger }) => pair(danger)).join(' | ')}`,
    `paper: ${['danger', 'how', 'day', 'car'].map(id => pair(words.paper[id])).join(' | ')}`);
  assert.deepEqual(rows, PAIRS.split('\n'));
  // The number behind the word, too: somebody taps it beside a burning car.
  for (const lang of LANGS) assert.deepEqual(words.page[lang].now.match(/href="[^"]*"|119/g), ['href="tel:119"', '119'], lang);
});

test('whoever taps something dangerous reads first: do not drive there, call', () => {
  const dangers = { strange: ['stall', 'brakes', 'steering', 'smoke', 'fuel', 'heat', 'tires'], feel: ['soft', 'hard', 'weak', 'pull', 'rough'], light: ['battery', 'heat', 'oil', 'brakes', 'red', 'flashes'], when: ['braking'] };
  const harmless = Object.fromEntries(parts.map(part => [part.id, part.options.filter(option => !option.danger && !option.alone).map(option => option.id)]));
  assert.deepEqual(Object.fromEntries(parts.map(part => [part.id, part.options.filter(option => option.danger).map(option => option.id)]).filter(([, ids]) => ids.length)), dangers);
  for (const lang of LANGS) {
    assert.equal(words.card.danger[lang], DO_NOT_DRIVE[lang]);
    const calm = { ...harmless, work: harmless.work.filter(id => id !== 'after'), light: harmless.light.filter(id => id !== 'engine') }; // see the test about what is a danger only together
    assert.ok(!text({ picked: calm }, lang).includes(DO_NOT_DRIVE[lang]), 'no alarm without a reason');
    for (const [part, ids] of Object.entries(dangers)) for (const id of ids) {
      const why = parts.find(({ id }) => id === part).options.find(option => option.id === id).danger;
      // Alone, or as the last of many answers.
      for (const picked of [{ [part]: [id] }, { ...calm, [part]: [...calm[part], id] }]) {
        const lines = text({ picked, typed: { strange: 'x', guess: 'y' }, car: cars.nbox.label }, lang).split('\n');
        assert.equal(lines[0], `${DO_NOT_DRIVE.ja}（${why.ja}）`);
        assert.equal(lines[lang === 'ja' ? 1 : 2], HELP[lang]);
        if (lang === 'en') assert.equal(lines[1], `${DO_NOT_DRIVE.en} (${why.en})`);
      }
    }
  }
  assert.match(text({ picked: { strange: ['brakes', 'fuel'], light: ['battery', 'oil'], when: ['braking'] } }), /^工場までも運転しないで、電話してください。（ブレーキ、ガソリンのにおい、赤い警告灯）\n/, 'each reason once');
});

test('a noise or shaking since a tire change can be a loose wheel', () => {
  const danger = (...ids) => makeCard(words, { picked: ids.reduce((all, id) => { const [part, option] = id.split(' '); (all[part] ||= []).push(option); return all; }, {}) }).danger?.en;
  for (const what of ['strange noise', 'strange shake']) assert.equal(danger(what, 'work tires', 'work after'), `${DO_NOT_DRIVE.en} (after a tire change)`);
  for (const calm of [['strange noise', 'work tires'], ['strange shake', 'work after'], ['strange shake', 'work oil', 'work after'], ['strange air', 'work tires', 'work after']]) assert.equal(danger(...calm), undefined, calm.join());
  for (const { all, any } of words.together) for (const id of [...all, ...any]) assert.ok(parts.some(part => part.options.some(option => `${part.id} ${option.id}` === id)), id);
  // An engine light with an engine that shakes or is weak can be a misfire. Each of them alone is none.
  for (const what of ['strange shake', 'strange power']) assert.equal(danger(what, 'light engine'), `${DO_NOT_DRIVE.en} (the engine light with shaking or no power)`);
  for (const calm of [['light engine'], ['strange shake'], ['strange power', 'light yellow'], ['strange noise', 'light engine']]) assert.equal(danger(...calm), undefined, calm.join());
  // On paper nobody adds up answers: there it stands below the question.
  assert.deepEqual(words.steps.find(step => step.id === 'light').star, { ja: 'エンジンのマークと、ふるえや加速の悪さが重なれば、★と同じです。', en: 'The engine light with shaking or no power counts as a ★.' });
  assert.deepEqual(words.steps.find(step => step.id === 'work').star, { ja: 'タイヤ交換のあとから音やふるえがあれば、★と同じです。', en: 'A noise or shaking since a tire change counts as a ★.' });
});

test('whoever writes it instead of tapping it is warned, too', () => {
  const written = text => makeCard(words, { typed: { strange: text } }).danger?.ja.match(/（(.*)）/)[1];
  for (const [text, why] of [['ブレーキを踏むとキーキー鳴る', 'ブレーキ'], ['ﾌﾞﾚｰｷが甘い', 'ブレーキ'], ['Squeaks when I BRAKE', 'ブレーキ'], ['ハンドルが重い', 'ハンドル'], ['煙が出た', '煙・焦げたにおい'], ['車内がガソリンくさい', 'ガソリンのにおい'],
    ['it smells of fuel', 'ガソリンのにおい'], ['overheats on hills', 'オーバーヒート'], ['a red light came on, now it is flashing', '赤い警告灯、点滅する警告灯'], ['信号でエンスト', 'エンスト'], ['It stalled twice', 'エンスト'], ['焦げたにおいがする', '煙・焦げたにおい'], ['weak handbrake', 'ブレーキ']]) assert.equal(written(text), why, text);
  assert.match(makeCard(words, { typed: { guess: 'brake pads' } }).danger.ja, /（ブレーキ）$/);
  // The usual words, also with a common slip or the curly apostrophe of a phone.
  for (const [why, texts] of Object.entries({
    ブレーキ: ['ペダルがふかふかする', 'ペダルが奥まで入る', '止まりにくい', 'my breaks are soft', 'the break pedal goes soft', 'the pedal goes to the floor', 'the car won’t stop', 'ペダルが重い', 'ペダルがかたくて踏めない', 'ペダルが硬い', 'the pedal is hard to push', 'stiff pedal'],
    ハンドル: ['パワステが重い', 'hard to steer'],
    'ガソリンのにおい': ['ガソリンの臭いがする', 'ガソリンみたいな匂い', 'ガソリンが漏れている', '軽油くさい', 'it smells like gas', 'I can smell petrol', 'leaking fuel', 'gas leak'],
    '煙・焦げたにおい': ['火が出た', '焦げたような臭い', 'ゴムの焼ける匂い', 'the engine caught fire', 'smells burned'],
    エンスト: ['エンジンが止まる', '走行中にエンジンが急に止まった', 'engine dies at traffic lights'],
    オーバーヒート: ['水温が上がる', 'steam from the hood', 'it runs hot'],
    '赤い警告灯': ['バッテリーのランプがついた', 'battery light is on', 'oil light came on', 'a red warning light', '赤いマーク'],
    タイヤ: ['パンクした', 'タイヤの空気が抜ける', 'flat tire', 'the wheel is loose'],
  })) for (const text of texts) assert.equal(written(text), why, text);
  // Each word does it alone, and each pair of the two lists.
  for (const { danger, words: one = [], both = [] } of [...parts.flatMap(part => part.options).filter(({ danger }) => danger), ...words.together]) {
    for (const text of [...one, ...(both.length ? both[0].flatMap(a => both[1].map(b => `${b} ${a}`)) : [])]) assert.ok(written(text)?.includes(danger.ja), text);
  }
  // The question at the end counts as well, and what was done to the car does not.
  assert.match(makeCard(words, { typed: { ask: 'Why does the brake pedal go soft?' } }).danger.ja, /（ブレーキ）$/);
  assert.equal(makeCard(words, { typed: { work: 'ブレーキパッド交換、11月' } }).danger, null);
  // Everyday words that sound alike are no alarm.
  for (const text of ['ガソリンを入れたあと', '燃費が悪い', 'fuel gauge does not move', '左の前からカタカタ', '赤い車です', 'rattles on bumps', 'since I installed a dash cam', 'it shakes at a red light', '赤信号でふるえる', 'こげ茶色の液がもれる', '炎天下に停めたあと', 'エンジンが止まらない', 'エアコンが臭い', 'gasket leaks oil', 'the radio cuts out', 'battery died', 'headlight burned out']) assert.equal(written(text), undefined, text);
  // Whatever may be going on right now needs more than a call.
  assert.deepEqual([['煙'], ['ガソリン臭い'], ['ブレーキ']].map(([text]) => makeCard(words, { typed: { strange: text } }).now), [true, true, false]);
  assert.deepEqual(parts.flatMap(part => part.options.filter(option => option.now).map(option => option.id)), ['smoke', 'fuel']);
  for (const { danger, words: one = [], both = [] } of parts.flatMap(part => part.options)) assert.ok(danger || !one.length && !both.length);
  for (const { words: one = [], both = [] } of parts.flatMap(part => part.options)) assert.ok([one, ...both].flat().every(word => word === word.toLowerCase() && !/[\\^$.*+?()[\]{}|]/.test(word)), 'plain words in small letters');
});

test('the words about a danger are those of the other pages', () => {
  const plain = html => html.split(/<[^>]*>/).join('').replace(/\s+/g, ' '), markdown = path => read(path).replaceAll('**', '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  for (const [lang, file, sentences] of [
    ['ja', 'docs/car-stopped.ja.md', ['エンジンを切り、全員が車から離れます。火を近づけないでください。', '煙や火、燃料の漏れは119番です。']],
    ['en', 'docs/car-stopped.md', ['engine off, everybody away from the car, no flames.', 'Smoke, fire or leaking fuel: call 119.']]]) {
    for (const sentence of sentences) for (const own of [plain(words.page[lang].now), markdown(file)]) assert.ok(own.toLowerCase().includes(sentence.toLowerCase()), `${file}: ${sentence}`);
  }
  // The list of the OBD-II skill. When it grows, the card needs an answer for the new sign.
  assert.match(read('skills/obd2-diagnostic-assistant/README.md'), /A flashing engine light, an engine light together with an engine that shakes or is weak, a red oil pressure light, overheating, smoke that does not come from the exhaust, a fuel smell, and loss of braking or steering mean "tow it"/);
  // A light has the same words as on the pages of the cars, to which the line below the card leads.
  const lights = read('data/warning-lights.yaml');
  for (const id of ['battery', 'heat', 'engine']) for (const lang of LANGS) assert.ok(lights.includes(parts.find(part => part.id === 'light').options.find(option => option.id === id)[lang].replace(/^[A-Z]/, letter => letter.toLowerCase())), `${id}, ${lang}`);
  // On paper there is no link: the numbers stand there, and they are those of that page, in its order.
  for (const [lang, file] of [['ja', 'docs/car-stopped.ja.md'], ['en', 'docs/car-stopped.md']]) {
    const numbers = words.paper.whom[lang].match(/0\d+(?:-\d+)+|119/g), page = read(file);
    assert.deepEqual(numbers, ['0570-00-8139', '119']);
    assert.ok(numbers.every(number => page.includes(`[${number}`)), file);
  }
  // The warning itself has the number, because its link needs a connection. The insurance comes first, as on that page.
  for (const [lang, insurance] of [['ja', '保険'], ['en', 'Insurer']]) {
    const { order } = words.page[lang];
    assert.deepEqual([order.match(/href="([^"]*)">[^<]*?(0[\d-]+)</).slice(1), order.indexOf(insurance)], [['tel:0570008139', '0570-00-8139'], 0], lang);
  }
  // Before anybody has tapped anything, one line sends whoever stands beside the road to the calls.
  for (const [lang, stop] of [['ja', /^赤い警告灯、点滅、煙、ブレーキの異常は、先に車を止めます。$/], ['en', /^Red or flashing light, smoke, bad brakes\? Stop first\.$/]]) assert.match(words.page[lang].stop, stop);
  // The link of the warning leads to the order of the calls.
  for (const [file, heading] of [['docs/car-stopped.ja.md', '## 電話する順番\n'], ['docs/car-stopped.md', '## Whom to call\n']]) assert.ok(read(file).includes(heading), file);
});

test('a question that nobody answered is "not filled in", "not known" is only what the owner does not know, and neither is "no"', () => {
  const facts = ['car', 'strange', 'since', 'often', 'when', 'light', 'work'], { blank, unknown } = words.card, nothing = makeCard(words, {});
  assert.deepEqual([blank, unknown], [{ ja: '未記入', en: 'not filled in' }, { ja: '分からない', en: 'not known' }]);
  assert.deepEqual(nothing.lines.map(({ id, text }) => [id, text]), facts.map(id => [id, blank]));
  assert.deepEqual([nothing.empty, nothing.danger, nothing.typed], [true, null, null]);
  // One answer leaves the others open. Whoever taps “I do not know” has said so, also with nothing else, and only in this line.
  let asked = 0;
  for (const { id, options } of parts) for (const option of options) {
    const answers = { picked: { [id]: [option.id] } }, { lines, empty } = makeCard(words, answers), saying = wanted => lines.filter(({ text }) => text.ja === wanted.ja).map(line => line.id);
    assert.equal(empty, false, option.ja);
    assert.deepEqual(saying(unknown), option.unknown ? [id] : [], option.ja);
    assert.ok(saying(blank).length >= 5, option.ja);
    // The same in the copied text, in both languages.
    for (const lang of LANGS) assert.deepEqual([unknown, blank].map(wanted => text(answers, lang).split('\n').filter(line => line.endsWith((lang === 'ja' ? '：' : ': ') + wanted[lang])).length), [saying(unknown).length, saying(blank).length], `${lang}: ${option.ja}`);
    asked += Boolean(option.unknown);
  }
  assert.equal(asked, 2);
  // Only whoever taps "none" has said so.
  assert.deepEqual([line({ picked: { light: ['none'] } }, 'light'), line({ picked: { work: ['none'] } }, 'work')], [{ ja: 'ついていない', en: 'None' }, { ja: '知る限り、なし', en: 'Nothing that I know of' }]);
  assert.deepEqual(line({ picked: { light: ['none'] } }, 'strange'), blank);
});

test('what happens all the time needs no "when", but an answer to that question stays on the card', () => {
  const { options } = parts.find(part => part.id === 'often'), rain = parts.find(part => part.id === 'when').options.find(option => option.id === 'rain');
  for (const { id } of options) {
    assert.deepEqual(line({ picked: { often: [id] } }, 'when'), id === 'always' ? undefined : words.card.blank, id);
    assert.deepEqual(line({ picked: { often: [id], when: ['rain'] } }, 'when'), { ja: rain.ja, en: rain.en }, id);
  }
  // Nothing else goes with it: the other questions still say that nobody has answered them.
  assert.deepEqual(makeCard(words, { picked: { often: ['always'] } }).lines.map(({ id }) => id), ['car', 'strange', 'since', 'often', 'light', 'work']);
  for (const lang of LANGS) assert.doesNotMatch(text({ picked: { often: ['always'] } }, lang), lang === 'ja' ? /どんなとき/ : /When:/);
});

test('the brakes: the warning comes with the first tap, and the question after it only tells the workshop more', () => {
  const { needs, options } = parts.find(part => part.id === 'feel'), brakes = parts[0].options.find(option => option.id === 'brakes'), first = makeCard(words, { picked: { strange: ['brakes'] } });
  assert.deepEqual(needs, ['brakes']);
  assert.equal(first.danger.ja, `${DO_NOT_DRIVE.ja}（ブレーキ）`);
  for (const option of options) {
    const { danger, lines } = makeCard(words, { picked: { strange: ['brakes'], feel: [option.id] } });
    assert.deepEqual(danger, first.danger, `${option.ja}: the same warning, and no second reason`);
    for (const lang of LANGS) assert.equal(lines.find(line => line.id === 'strange').text[lang], behind(lang, brakes[lang], [option[lang]]));
    assert.deepEqual(option.danger, brakes.danger, `${option.ja}: on paper somebody can tick this one alone, so it has a ★, too`);
  }
});

test('what was asked after an answer stands in brackets behind it, and a place that two of them can have at the end', () => {
  const said = taps => line({ picked: taps.reduce((all, tap) => { const [part, id] = tap.split(' '); (all[part] ||= []).push(id); return all; }, {}) }, 'strange');
  for (const [taps, ja, en] of [
    [['strange brakes', 'strange leak', 'feel soft', 'feel pull', 'liquid dark', 'where left', 'where rear'], 'ブレーキの異常（ペダルがふかふか・奥まで入る、踏むと車が片側に寄る）、液がもれる（茶色か黒、左後ろ）', 'Brakes feel wrong (The pedal is soft or goes far down · The car pulls to one side) · Something leaks (Brown or black · Rear left)'],
    [['strange noise', 'strange start', 'sound squeal', 'starter turns', 'where front'], '音がする（キーキー・キュルキュル、前）、エンジンがかからない（セルはキュルキュル回る）', 'A noise (Squealing · Front) · The engine does not start (It turns but does not start)'],
    // Nobody knows whether the noise, the shaking or both come from there.
    [['strange noise', 'strange shake', 'strange gears', 'sound roar', 'where front', 'where left'], '音がする（ゴーゴー）、ふるえる、変速がおかしい、左前', 'A noise (Roaring or humming) · It shakes · Gear changes feel wrong · Front left'],
    [['strange smoke', 'strange heat', 'where inside'], '煙・焦げくさい（車の中）、オーバーヒート', 'Smoke or a burning smell (Inside the car) · Overheating'],
    [['strange brakes', 'strange leak'], 'ブレーキの異常、液がもれる', 'Brakes feel wrong · Something leaks'],
  ]) assert.deepEqual(said(taps), { ja, en });
  // Whatever goes together: each answer that was tapped stands there once, and one that can only belong to one other stands behind it. In brackets nothing has brackets.
  const [first, ...more] = words.steps[0].parts, asking = first.options.filter(({ id }) => more.some(({ needs }) => needs.includes(id)));
  assert.equal(asking.length, 7);
  for (let bits = 1; bits < 2 ** asking.length; bits += 1) {
    const picked = asking.filter((_, i) => bits & (1 << i)), open = more.filter(({ needs }) => picked.some(({ id }) => needs.includes(id))).map(part => ({ ...part, chosen: part.id === 'where' ? part.options.slice(-2) : part.options }));
    const text = said([...picked.map(({ id }) => `strange ${id}`), ...open.flatMap(({ id, chosen }) => chosen.map(option => `${id} ${option.id}`))]);
    for (const lang of LANGS) {
      const mine = ({ id }) => open.filter(({ needs }) => picked.filter(other => needs.includes(other.id)).length === 1 && needs.includes(id)).flatMap(({ chosen }) => chosen.map(option => option[lang]));
      const rest = open.filter(({ needs }) => picked.filter(({ id }) => needs.includes(id)).length > 1).flatMap(({ chosen }) => chosen.map(option => option[lang]));
      assert.equal(text[lang], [...picked.map(answer => behind(lang, answer[lang], mine(answer))), ...rest].join(lang === 'ja' ? '、' : ' · '));
    }
  }
  for (const [place, value] of more.flatMap(part => pairs(part.options, part.id))) for (const lang of LANGS) if (typeof value[lang] === 'string') assert.doesNotMatch(value[lang], /[()（）]/, `${place}: ${value[lang]}`);
});

test('a leak: the card repeats the color, without a cause and without an all-clear', () => {
  const part = parts.find(part => part.id === 'liquid'), leak = parts[0].options.find(option => option.id === 'leak');
  assert.deepEqual([part.needs, part.options.length], [['leak'], 3]);
  for (const option of part.options) {
    const { lines, danger } = makeCard(words, { picked: { strange: ['leak'], liquid: [option.id] } });
    assert.equal(danger, null);
    for (const lang of LANGS) assert.equal(lines.find(line => line.id === 'strange').text[lang], behind(lang, leak[lang], [option[lang]]));
  }
  for (const [, value] of pairs(part)) for (const lang of LANGS) assert.doesNotMatch(value[lang], /harmless|normal|safe|only|just|oil|coolant|antifreeze|fluid|condens|air con|無害|正常|安全|問題|心配|だけ|オイル|冷却|クーラント|フルード|結露|エアコン/i);
});

test('front or rear and left or right are one place, and with a third side they stay a list', () => {
  const { options, join } = parts.find(part => part.id === 'where'), sides = ['front', 'left', 'right', 'rear'];
  const one = { ja: { front: '前', rear: '後ろ', left: '左', right: '右' }, en: { front: 'Front', rear: 'Rear', left: 'left', right: 'right' } };
  assert.equal(join.length, 4);
  for (let bits = 0; bits < 16; bits += 1) for (const more of [[], ['under'], ['inside']]) {
    const picked = sides.filter((_, i) => bits & (1 << i)), [ends, hands] = [['front', 'rear'], ['left', 'right']].map(list => list.filter(id => picked.includes(id)));
    const said = line({ picked: { strange: ['noise'], where: [...picked, ...more].reverse() } }, 'strange'), names = lang => ids => ids.map(id => options.find(option => option.id === id)[lang]);
    for (const lang of LANGS) {
      const place = ends.length === 1 && hands.length === 1 ? [lang === 'ja' ? one.ja[hands[0]] + one.ja[ends[0]] : `${one.en[ends[0]]} ${one.en[hands[0]]}`] : names(lang)(picked);
      assert.equal(said[lang], behind(lang, parts[0].options[0][lang], [...place, ...names(lang)(more)]), `${picked} ${more}`);
    }
  }
});

test('キュルキュル is a squeal and the sound of the starter, and each answer says for itself which one it is', () => {
  const having = parts.flatMap(part => part.options.filter(option => option.ja.includes('キュルキュル')).map(option => [part, option]));
  assert.deepEqual(having.map(([part, option]) => [`${part.id} ${option.id}`, part.needs]), [['sound squeal', ['noise']], ['starter turns', ['start']]], 'each after another first answer');
  const [[, squeal], [, starter]] = having;
  assert.ok(squeal.ja.startsWith('キーキー') && starter.ja === 'セルはキュルキュル回る');
  // Somebody can have both: the car squealed for weeks, and now it does not start. The card keeps them apart.
  assert.equal(line({ picked: { strange: ['noise', 'start'], sound: ['squeal'], starter: ['turns'] } }, 'strange').ja, `音がする（${squeal.ja}）、エンジンがかからない（${starter.ja}）`);
});

test('the hint at the warning lights does not make anybody pass over a light that stays on', () => {
  const { hint, parts: [{ options }] } = words.steps.find(step => step.id === 'light');
  // What goes out by itself, and until when: the parking brake, the seat belt. The airbag light shows a person, too, and is a danger.
  for (const [lang, brake, belt, stays] of [['ja', /駐車ブレーキをかけている間もつきます。/, /シートベルトをした赤い人のマークは、全員が締めると消えます。/, /消えない赤いマークは、必ず選んでください。エアバッグなど、人のマークは「赤（ほか・不明）」です。$/],
    ['en', /is also on while the parking brake is on\./, /person with a seat belt goes out when all seat belts are fastened\./, /Choose every red light that stays on\. If it shows a person, like the airbag light, choose “Red \(another one or not sure\)”\.$/]]) {
    for (const part of [brake, belt, stays]) assert.match(hint[lang], part);
    assert.ok(hint[lang].search(brake) < hint[lang].search(belt) && hint[lang].search(belt) < hint[lang].search(stays), 'the last word is: choose it');
    assert.doesNotMatch(hint[lang], /harmless|normal|ignore|no problem|do(?:es)? not matter|fine\b|無害|正常|問題(?:は|あり)|心配|気にし|無視|大丈夫/i);
  }
  // Every red light is an answer that warns, and one of them is for a light that has no name here.
  const red = options.filter(option => option.color === 'red');
  assert.ok(red.length === 5 && red.every(option => option.danger) && red.some(option => option.ja === '赤（ほか・不明）'));
  // The hint names this one by its own words: no answer here says “airbag”, and somebody in a hurry looks for it.
  for (const [lang, open, close] of [['ja', '「', '」'], ['en', '“', '”']]) assert.ok(hint[lang].includes(open + red.at(-1)[lang] + close), lang);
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
    'タイヤ交換 / Tires changed', '車検・点検 / Shaken or service', '事故の修理 / Repair after an accident', 'ほかの作業 / Something else', '症状はこの作業の後から / It began after this', '知る限り、なし / Nothing that I know of']);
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
  // With another dash, or without any: then nobody can tell where the code ends.
  for (const [whole, code] of [['JF3–1234567', 'JF3'], ['JF3―1234567', 'JF3'], ['JF31234567', ''], ['MH23S123456 です', 'です']]) assert.equal(tidy(whole), code);
  // How far it has been driven stands beside the year.
  for (const [km, there] of [['82000', '82000km'], ['82,000', '82,000km'], ['８２０００', '82000km'], ['82000 km', '82000 km'], ['約8万', '「約8万」']]) assert.equal(line({ car: cars.nbox.label, typed: { code: '2019', km } }, 'car').ja, `ホンダ N-BOX JF3/JF4（2019、${there}）`);
  assert.deepEqual(line({ typed: { km: '82000' } }, 'car'), { ja: '82000km', en: '82000km' });
  for (const text of ['85000 km', 'GP5 120000 km', '80-100 km/h', '2019-04', 'ＪＦ３', 'P0420, P0171', '8時～9時']) assert.equal(tidy(text), text);
});

test('whatever somebody types gets onto its own line of the card', () => {
  const typed = { strange: 'a whine', work: 'in May', ask: 'how long?', guess: 'belt', car: 'Alto', code: 'HA36S', km: '82000' };
  const { lines } = makeCard(words, { typed });
  for (const [id, text] of Object.entries({ strange: '「a whine」', work: '「in May」', ask: '「how long?」', guess: '「belt」', car: '「Alto」（HA36S、82000km）' })) assert.equal(lines.find(line => line.id === id).text.ja, text);
});

test('a trouble code stands on the card as a workshop writes it, and leads to its explanation', () => {
  const line = (typed, picked = {}) => { const card = makeCard(words, { typed, picked }); return [card.lines.find(({ id }) => id === 'light').text, card.codes, Boolean(card.typed)]; };
  assert.deepEqual(line({ light: 'p0171 ｐ０３００' }, { light: ['engine'] }), [{ ja: 'オレンジや黄色のエンジン、故障コード P0171、P0300', en: 'Orange or yellow engine · Trouble code P0171, P0300' }, ['P0171', 'P0300'], false]);
  assert.deepEqual(line({ light: '0420' }), [{ ja: '故障コード P0420', en: 'Trouble code P0420' }, ['P0420'], false]);
  // Other words in this field stay the words of the owner. A code in another field gets its link, but no second place on the card.
  assert.deepEqual(line({ light: 'EPB' }), [{ ja: '「EPB」', en: '「EPB」' }, [], true]);
  assert.deepEqual(line({ strange: 'P0455と言われた', code: 'C200', km: '2015' }).slice(1), [['P0455'], true]);
  assert.deepEqual(line({ light: 'P0171', work: 'P0420を消した' }, { work: ['codes'] }).slice(1), [['P0171', 'P0420'], true]);
  // What somebody writes beside the code must not get lost, least of all a danger. The field is one for words like the others.
  assert.deepEqual(line({ light: 'P0171 and it flashes' }), [{ ja: '「P0171 and it flashes」、故障コード P0171', en: '「P0171 and it flashes」 · Trouble code P0171' }, ['P0171'], true]);
  for (const [typed, danger] of [['P0171 and it flashes', '点滅する警告灯'], ['赤いランプ P0520', '赤い警告灯'], ['the engine light is flashing', '点滅する警告灯'], ['P0217 smoke', '煙・焦げたにおい']]) {
    assert.match(makeCard(words, { typed: { light: typed } }).danger?.ja ?? 'no warning', new RegExp(danger), typed);
  }
  assert.equal(makeCard(words, { typed: { light: 'エンジン警告灯 P0171' } }).ring, true);
  // Some codes are by themselves a reason not to drive: the same ones as on the page about codes.
  const halts = load('_data/trouble_codes.yml').groups.flatMap(({ halt }) => (halt ? expand(halt) : []));
  assert.deepEqual(expand(words.halt), halts);
  for (const code of halts) assert.match(makeCard(words, { typed: { light: code } }).danger.ja, new RegExp(`運転しないで.*故障コード ${code}`), code);
  assert.match(makeCard(words, { picked: { light: ['engine'] }, typed: { light: 'P0171 P0217' } }).danger.en, /^Do not drive.* \(Trouble code P0217\)$/);
  assert.equal(makeCard(words, { typed: { light: 'P0520' } }).danger, null);
  assert.equal(makeCard(words, { picked: { work: ['other'] }, typed: { work: 'P0217, thermostat' } }).danger, null, 'what was repaired');
  assert.match(makeCard(words, { picked: { strange: ['shake'], work: ['tires', 'after'] }, typed: { light: 'P0217' } }).danger.ja, /故障コード P0217、タイヤ交換のあと/, 'no reason hides another one');
  // The page behind the link can say "stop", for example for the oil pressure. So the link says that it does.
  assert.match(words.page.ja.code_means, /^CODESの.*止まるべきとき/);
  assert.match(words.page.en.code_means, /^CODES: .*when to stop/);
});

test('whoever wants to ask an AI finds the field of the checklist and the button by their names', () => {
  for (const [lang, file, open, close] of [['ja', 'tools/vehicle-brief.ja.html', '「', '」'], ['en', 'tools/vehicle-brief.html', '“', '”']]) {
    const [, label] = /<label for="concern">([^<]+?) </.exec(read(file)), [, press] = /<button id="generate"[^>]*>([^<]+?) →</.exec(read(file));
    for (const name of [label, press]) assert.ok(words.page[lang].for_ai.includes(open + name + close), `${file}: ${name}`);
  }
});
test('the question for an AI asks for danger first, and for no number of the car', () => {
  const points = LANGS.map(lang => words.page[lang].question.split('\n').filter(text => /^\d\. /.test(text)));
  assert.deepEqual(points.map(list => list.length), [4, 4]);
  assert.match(points[LANGS.indexOf('ja')][0], /^1\. 危険：.*最初に.*点滅.*赤い警告灯.*煙.*ガソリンや軽油のにおい.*オーバーヒート.*ブレーキやハンドル/);
  assert.match(points[LANGS.indexOf('en')][0], /^1\. Danger: .*should not drive now.*flashing.*red light.*smoke.*smell of fuel.*overheating.*brakes or the steering/);
  // The same signs of danger as in the questions of the pages about codes and for reading a car.
  const codes = read('_data/trouble_codes.yml').replace(/\s+/g, ' ');
  for (const [lang, signs] of [['ja', /警告灯の点滅.+?異常/], ['en', /a warning light is flashing.+?steering/]]) assert.ok(codes.includes(signs.exec(words.page[lang].question.replace(/\s+/g, ' '))[0]), lang);
  assert.match(words.page.ja.question, /車台番号は聞かないで/);
  assert.match(words.page.en.question, /Do not ask for the VIN or chassis number/);
});
test('half a page: the examples take at most twelve lines', () => {
  for (const [name, [answers, card]] of Object.entries(EXAMPLES)) {
    assert.equal(text(answers), card, name);
    assert.ok(card.split('\n').length <= 12, name);
    // On the English page the same Japanese lines, each with its English one below.
    const lines = text(answers, 'en').split('\n').filter(line => !line.startsWith('https:'));
    assert.deepEqual(lines.filter((_, i) => i % 2 === 0), card.split('\n').filter(line => !line.startsWith('https:')), name);
    assert.ok(lines.filter((_, i) => i % 2).every(line => !/[ぁ-んァ-ヶ一-龠]/.test(line.replace(/「[^」]*」/g, ''))), name);
  }
  assert.equal(text(EXAMPLES['a red battery light since yesterday'][0], 'en'), `工場までも運転しないで、電話してください。（赤い警告灯）
Do not drive, not even to the workshop. Call. (a red warning light)
${HELP.en}
症状カード（2026年12月25日記入）
Symptom card (filled in on 2026-12-25)
車：日産 デイズ B43W/B46W（2020）
Car: Nissan Dayz B43W/B46W (2020)
症状：警告灯がついている
Symptom: A warning light is on
いつから：昨日から
Since when: Yesterday
頻度：いつも
How often: All the time
警告灯：赤いバッテリー
Light: Red battery
最近の作業：知る限り、なし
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

test('a light that stays on is no danger by itself, but somebody has to call before the next drive', () => {
  const ring = (...ids) => makeCard(words, { picked: ids.reduce((all, id) => { const [part, option] = id.split(' '); (all[part] ||= []).push(option); return all; }, {}) }).ring;
  for (const on of [['light engine'], ['light yellow'], ['light engine', 'strange noise']]) assert.equal(ring(...on), true, on.join());
  for (const off of [[], ['light none'], ['strange light', 'light none'], ['strange noise'], ['light engine', 'light battery'], ['light engine', 'strange shake']]) assert.equal(ring(...off), false, off.join()); // the last two: the warning says more
  // Somebody has tapped only that a light is on, or writes of it.
  assert.equal(ring('strange light'), true);
  for (const text of ['check engine light is on', 'エンジンの警告灯がついた']) assert.equal(makeCard(words, { typed: { strange: text } }).ring, true, text);
  for (const text of ['the engine light is on and the car shakes', 'エンジン警告灯がついて、加速しない']) assert.match(makeCard(words, { typed: { strange: text } }).danger.en, /the engine light with shaking or no power/, text);
  // The same steps wherever a light that stays on is named, also for a night, a Sunday or the days around New Year, when no workshop answers.
  const [codes, carTexts, reader] = ['trouble_codes', 'car_texts', 'obd2_reader'].map(name => load(`_data/${name}.yml`));
  for (const [lang, first, last] of [['ja', '次に乗る前に、販売店か整備工場に電話して、乗って行ってよいかを聞いてください。店が閉まっていたら、自動車保険などのロードサービスに電話してください。', '見てもらうまで、遠出はしないでください。'],
    ['en', 'before the next drive, call your dealer or a workshop, and ask whether you may drive it there. If they are closed, call a road service, such as that of your car insurance.', 'No long trips until somebody has looked at it.']]) {
    const places = { card: words.page[lang].ring, codes: codes.page[lang].light.map(({ text }) => text).join(' '), car: carTexts[lang].signs.ring, checklist: messages[lang].ring, reader: reader[lang].light_now };
    for (const [place, text] of Object.entries(places)) for (const sentence of [first, last]) assert.ok(text.includes(sentence), `${lang}, ${place}: ${sentence}`);
  }
});
