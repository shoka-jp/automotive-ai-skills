// The first step of a brief for a car sold in Japan: the maker's own recall lookup, which needs the chassis number.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { makeBrief, makerOf, SITE } from '../assets/js/brief-core.js';

const data = JSON.parse(readFileSync(new URL('../assets/data/vehicle-brief.json', import.meta.url), 'utf8'));
const { makers, association, texts } = data.recall_lookups;
const brief = (input, lang = 'ja', own = data) => makeBrief(own, { market: 'Japan', task: 'buy', lang, ...input }, { today: '2026-12-23' });
// As the page sends it: "Not listed, or not sure" with a typed name.
const typed = (vehicleName, lang, more, own) => brief({ vehicle: 'other', vehicleName, ...more }, lang, own);
// The data file follows the makers' pages: a lookup can go out of service or come back on any day. What a test says about one kind of
// lookup therefore uses values of its own.
const having = (maker, values) => ({ ...data, recall_lookups: { ...data.recall_lookups, makers: { ...makers, [maker]: { ...makers[maker], suspended: undefined, ...values } } } });

test('every vehicle profile starts with the lookup of its maker, in the checklist and in the prompt', () => {
  const words = { en: ['## First: look up', '## Questions for this visit', '### Official recall list'], ja: ['## まず、', '## 今回の確認事項', '### 公式のリコール一覧'] };
  for (const profile of data.profiles) for (const lang of ['en', 'ja']) {
    const maker = makers[makerOf(data, profile.label.en)];
    assert.equal(maker, makers[makerOf(data, profile.label.ja)], profile.id);
    const { lookup, text, worksheetText } = brief({ vehicle: profile.id }, lang);
    assert.deepEqual(lookup.links.map(link => link.url), [lang === 'en' && maker.url_en || maker.url], profile.id);
    for (const own of [text, worksheetText]) {
      const [first, questions, ministry] = words[lang].map(heading => own.indexOf(heading));
      assert.ok(first > 0 && first < questions && questions < ministry, `${profile.id} ${lang}: first the maker's lookup, then the questions, then the ministry's list`);
      const step = own.slice(first, questions);
      const answer = maker.suspended ? [] : [texts[lang].nothing, ...(maker.done ? [maker.done, maker.campaigns.slice(0, 4)] : [texts[lang][maker.unsaid ? 'unsaid' : 'open_only']])];
      for (const part of [lookup.links[0].url, ...(maker.phone ? [maker.phone] : []), ...answer, texts[lang].private]) assert.ok(step.includes(part), `${profile.id} ${lang}: ${part}`);
      assert.doesNotMatch(step, /MAKER|YEAR|DONE|DATE|CHECKED|undefined|null/, profile.id);
    }
  }
});

test('the maker is read from the start of a typed name', () => {
  for (const [name, maker] of [
    ['トヨタ ヤリス', 'Toyota'], ['トヨタヤリス 2021', 'Toyota'], ['２０２０年式　トヨタ　カローラ', 'Toyota'], ['平成30年式 日産 リーフ', 'Nissan'], ['R2年式 ホンダ フィット', 'Honda'],
    ['2018 Toyota Prius', 'Toyota'], ['TOYOTA86', 'Toyota'], ['Lexus RX', 'Lexus'], ['レクサスRX', 'Lexus'], ['ニッサン ノート', 'Nissan'], ['Suzuki Wagon R MH23S', 'Suzuki'],
    ['三菱 デリカミニ', 'Mitsubishi'], ['三菱ふそう キャンター', 'Mitsubishi Fuso'], ['Mitsubishi Fuso Canter', 'Mitsubishi Fuso'], ['いすず ビッグホーン', 'Isuzu'], ['ベンツ C200', 'Mercedes-Benz'],
    ['mercedes benz C200', 'Mercedes-Benz'], ['ＢＭＷ 320i', 'BMW'], ['VW ゴルフ', 'Volkswagen'], ['Volkswagen Golf', 'Volkswagen'],
    ['ジープ ラングラー', 'Jeep'], ['JEEP Renegade', 'Jeep'], ['フィアット 500', 'Fiat'], ['アバルト 595', 'Abarth'], ['アルファロメオ ジュリア', 'Alfa Romeo'], ['Alfa Giulia', 'Alfa Romeo'], ['アルファ147', 'Alfa Romeo'], ['アルファ 156', 'Alfa Romeo'], ['クライスラー 300', 'Chrysler'],
    ['トヨタ アルファード', 'Toyota'], ['アルファード', null],
    ['  トヨタ ヤリス', 'Toyota'], ['昭和63年式 トヨタ カローラ', 'Toyota'], ['S63年 トヨタ カローラ', 'Toyota'], ['令和元年式の日産 リーフ', 'Nissan'], ['2015年製 ホンダ フィット', 'Honda'], ['1998年型 スバル フォレスター', 'Subaru'],
    // Fuso with a space, a hyphen, a dot or in other letters is not Mitsubishi.
    ['三菱 ふそう キャンター', 'Mitsubishi Fuso'], ['三菱・ふそう ファイター', 'Mitsubishi Fuso'], ['三菱FUSO', 'Mitsubishi Fuso'], ['三菱 フソウ', 'Mitsubishi Fuso'], ['Mitsubishi-Fuso Canter', 'Mitsubishi Fuso'], ['Mitsubishi  Fuso', 'Mitsubishi Fuso'], ['メルセデスベンツ C200', 'Mercedes-Benz'],
    // Trucks registered as 三菱 are in the lookup of Fuso, smart cars in the one of Mercedes-Benz.
    ['三菱 キャンター', 'Mitsubishi Fuso'], ['Mitsubishi Canter', 'Mitsubishi Fuso'], ['Mercedes Smart', 'Mercedes-Benz'], ['スマート フォーツー', 'Mercedes-Benz'],
    // No maker, no known maker or not at the start: better the way to all lookups than a wrong one.
    ['日産ディーゼル クオン', null], ['Nissan Diesel Quon', null], ['日産 ディーゼル', null], ['BMW MINI クーパー', null], ['BMWミニ', null], ['三菱ふそう ローザ', null], ['三菱 エアロミディ', null],
    ['H30 トヨタ', null], ['カローラ', null], ['S660', null], ['Hinode', null], ['Tesla Model 3', null], ['デリカミニ', null], ['中古のトヨタ', null], ['', null], [undefined, null],
  ]) assert.equal(makerOf(data, name), maker, String(name));
});

test('a car without a profile gets the lookup of the typed maker, or else the two ways to all of them', () => {
  assert.equal(typed('トヨタ ヤリス').lookup.links[0].url, makers.Toyota.url);
  assert.equal(brief({ vehicle: 'Toyota Yaris' }, 'en').lookup.links[0].url, makers.Toyota.url, 'the CLI gives the name as the vehicle');
  for (const lang of ['en', 'ja']) {
    const { lookup, worksheetText } = typed('', lang);
    const page = `docs/recall-lookups${lang === 'ja' ? '.ja' : ''}`;
    assert.deepEqual(lookup.links.map(link => link.url), [association.url, `${SITE}${page}.html`]);
    assert.ok(readFileSync(new URL(`../${page}.md`, import.meta.url), 'utf8').includes(association.url), 'the page exists and has the same lookup');
    assert.equal(lookup.phone, null);
    for (const { url } of lookup.links) assert.ok(worksheetText.includes(url));
    assert.ok(worksheetText.includes(texts[lang].nothing) && worksheetText.includes(texts[lang].private));
  }
});

test('the answer is explained as the maker gives it', () => {
  const [answer] = typed('ホンダ フィット', 'ja', {}, having('Honda', { done: '実施済', campaigns: '2017-05' })).lookup.notes;
  assert.equal(answer, 'リコール・改善対策と、2017年以降のサービスキャンペーンが分かります。メーカーが国に出した届出ごとに見てください。「実施済」は、その届出の修理が済んだというメーカーの記録です。番号を打ち間違えると、別の車の結果が出たり、何も出なかったりすることがあります。古い届出も出ないことがあるので、何も出なくてもリコールがない証明にはなりません。');
  assert.match(typed('マツダ CX-5', 'ja', {}, having('Mazda', { done: '実施済み', campaigns: '2003-08' })).lookup.notes[0], /「実施済み」は、その届出の/);
  // BMW and Mercedes-Benz list only what is open: their pages have no word for a finished repair.
  for (const [name, maker, number] of [['BMW 320i', 'BMW', '0120-954-018'], ['ベンツ C200', 'Mercedes-Benz', null]]) for (const lang of ['ja', 'en']) {
    const { notes, phone } = typed(name, lang, {}, having(maker, { done: null, campaigns: null, phone: number })).lookup;
    assert.equal(notes[0], texts[lang].open_only + (lang === 'ja' ? '' : ' ') + texts[lang].nothing);
    assert.equal(phone?.number ?? null, number);
  }
  // The page for Jeep, Fiat and others tells nothing about it. So the brief must not say that what appears there is still open.
  for (const [name, maker] of [['ジープ ラングラー', 'Jeep'], ['Fiat 500', 'Fiat'], ['アルファ・ロメオ ジュリア', 'Alfa Romeo']]) for (const lang of ['ja', 'en']) {
    const { notes } = typed(name, lang, {}, having(maker, { done: null, unsaid: true, delay: 'month_end' })).lookup;
    // It has nothing of this month either, so a new recall is no all-clear there.
    assert.equal(notes[0], [texts[lang].month_end, texts[lang].unsaid, texts[lang].nothing].join(lang === 'ja' ? '' : ' '));
  }
  // Without a known maker the page behind the link can be one of a maker that has the word.
  assert.equal(typed('').lookup.notes[0], texts.ja.done.replace('DONE', '実施済') + texts.ja.some_open_only + texts.ja.nothing);
  // A lookup that is out of service: no word about its answers, but the phone number and a dealer.
  const closed = having('Volkswagen', { suspended: '2026-10-21', checked: '2026-12-23', phone: '0120-993-199' });
  const golf = typed('VW Golf', 'en', {}, closed).lookup;
  assert.equal(golf.notes[0], 'This lookup has been out of service since 2026-10-21 (as of 2026-12-23). Ask by phone or at a dealer.');
  assert.equal(golf.phone.number, '0120-993-199');
  assert.match(typed('VW ゴルフ', 'ja', {}, closed).lookup.notes[0], /2026年10月21日から止まっています（2026年12月23日確認）/);
  assert.deepEqual([typed('VW ゴルフ', 'ja', {}, closed), typed('ホンダ フィット'), typed('')].map(({ lookup }) => lookup.suspended), [true, false, false]);
});

test('an English reader gets the English lookup where the maker has one', () => {
  const own = having('Nissan', { url: 'https://nissan.example/ja', url_en: 'https://nissan.example/en' });
  assert.deepEqual(brief({ vehicle: 'serena' }, 'en', own).lookup.links, [{ label: 'Nissan recall lookup for cars sold in Japan (in English)', url: 'https://nissan.example/en' }]);
  assert.deepEqual(brief({ vehicle: 'serena' }, 'ja', own).lookup.links, [{ label: '日産のリコール対象検索', url: 'https://nissan.example/ja' }]);
  assert.equal(brief({ vehicle: 'nbox' }, 'en', having('Honda', { url_en: undefined })).lookup.links[0].label, 'Honda recall lookup for cars sold in Japan (in Japanese)');
  // The typed name stays in the form when a reader then chooses a car from the list.
  assert.equal(brief({ vehicle: 'nbox', vehicleName: 'トヨタ ヤリス' }).lookup.links[0].url, makers.Honda.url);
});

test('Japanese lookups are left out only for a car from another market', () => {
  for (const lang of ['en', 'ja']) {
    const abroad = brief({ vehicle: 'nbox', market: 'other' }, lang);
    assert.equal(abroad.lookup, null);
    assert.ok(!abroad.text.includes(makers.Honda.url) && !abroad.text.includes(texts[lang].title));
    assert.equal(brief({ vehicle: 'nbox', market: 'unknown' }, lang).lookup.links[0].url, makers.Honda.url);
  }
});

test('nobody is asked to hand the chassis number to an AI', () => {
  for (const [lang, words] of [['en', 'Never ask for the VIN or chassis number.'], ['ja', 'VINや車台番号を尋ねないでください。']]) {
    // The rule holds for a car from every market, with or without a lookup in the brief.
    for (const market of ['Japan', 'other', 'unknown']) {
      const { text, worksheetText } = brief({ vehicle: 'nbox', market }, lang);
      assert.ok(text.includes(words), market);
      assert.ok(!worksheetText.includes(words), 'an instruction for the assistant does not belong into the checklist');
    }
  }
  // In Japan only the maker looks up a single car. The ministry's search does not take a chassis number, but NHTSA in the USA does.
  for (const [lang, authority] of [['en', /page of the maker or the authority/], ['ja', /メーカーや公的機関の検索ページ/]]) {
    for (const [market, named] of [['Japan', false], ['unknown', false], ['other', true]]) assert.equal(authority.test(brief({ vehicle: 'nbox', market }, lang).text), named, `${lang} ${market}`);
  }
  // Nothing of the car goes into the address of a lookup.
  const link = typed('ホンダ フィット', 'ja', { customCode: 'GK3', code: 'GK3-1234567', context: 'GK3-1234567' }).lookup.links[0].url;
  assert.equal(link, makers.Honda.url);
});

test('the CLI prints the same first step', () => {
  const run = (...args) => execFileSync(process.execPath, ['scripts/vehicle_brief.mjs', '--market', 'Japan', '--lang', 'ja', ...args], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  for (const format of ['prompt', 'checklist']) {
    const output = run('--vehicle', 'JF3', '--format', format);
    const { title, links, phone, notes } = brief({ vehicle: 'JF3' }).lookup;
    assert.ok(output.includes([`## ${title}`, `- ${links[0].label}：${links[0].url}`, `- ${phone.label}：${phone.number}`, ...notes.map(note => `- ${note}`)].join('\n')), format);
  }
  assert.ok(run('--vehicle', 'スバル レガシィ', '--format', 'checklist').includes(makers.Subaru.url));
});

test('the checks of the lookup data and of its tables fail where they should', t => {
  // They are in Python (scripts/build_recall_lookups.py), and CI has no other step for their tests.
  const run = python => spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_recall_lookups.py'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  const result = ['python3', 'python'].map(run).find(r => !r.error);
  if (!result) return t.skip('Python is not installed');
  assert.equal(result.status, 0, result.stderr);
});
