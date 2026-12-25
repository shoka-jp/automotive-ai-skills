// The goal “Explain a symptom” is for the owner of a car: first when not to drive, then the signs that can go with a recall of this car, and no word for a buyer.
// What has to stand there comes from the pages of the cars (_data/cars.json, _data/car_texts.yml) and from the symptom card, not from brief-core.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { LONGEST, makeBrief, messages, noticeName } from '../assets/js/brief-core.js';

const root = new URL('../', import.meta.url), read = path => readFileSync(new URL(path, root), 'utf8'), LANGS = ['en', 'ja'];
const toJSON = 'import json, sys, yaml; print(json.dumps([yaml.safe_load(open(path, encoding="utf-8")) for path in sys.argv[1:]]))';
const yaml = ['python3', 'python'].map(python => spawnSync(python, ['-c', toJSON, '_data/car_texts.yml', '_data/symptom_card.yml'], { cwd: root, encoding: 'utf8' })).find(run => !run.error);
assert.equal(yaml.status, 0, yaml.stderr);
const [carTexts, symptomCard] = JSON.parse(yaml.stdout), data = JSON.parse(read('assets/data/vehicle-brief.json')), pages = JSON.parse(read('_data/cars.json'));
const SITE = 'https://shoka-jp.github.io/automotive-ai-skills/';
const make = (input, own = data) => makeBrief(own, { market: 'Japan', chosen: true, task: 'symptom', ...input }, { today: '2026-12-25' });
const outputs = ({ question, text, worksheetText }) => Object.entries({ question, text, worksheetText });
const unknownCar = { vehicle: 'other', vehicleName: 'Toyota Corolla 2015', chosen: false }, lists = data.profiles.map(({ id }) => ({ vehicle: id }));
/** The parts of a text by their heading: { 'When not to drive': '- Brakes …' }. */
const parts = text => Object.fromEntries(text.split('\n## ').slice(1).map(part => [part.slice(0, part.indexOf('\n')), part.slice(part.indexOf('\n') + 1).trim()]));
const headings = text => [...text.matchAll(/^## (.*)$/gm)].map(([, heading]) => heading);
/** Every code and build year of a car, and the year after its last one, because a car can be registered in the year after it was built. */
const each = profile => profile.variants.flatMap(({ code, years: [first, last] }) => Array.from({ length: last - first + 2 }, (_, i) => ({ code, year: first + i })));
const spelled = { en: { comma: ', ', colon: ': ', stop: '. ', open: ' (', close: ')' }, ja: { comma: '、', colon: '：', stop: '。', open: '（', close: '）' } };

test('the first lines say when not to drive, in the words of the symptom card and of the page for a car that does not go on', () => {
  const plain = html => html.split(/<[^>]*>/).join('').replace(/\s+/g, ' ').trim(), markdown = path => read(path).replaceAll('**', '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').toLowerCase();
  const dangers = [...symptomCard.steps.flatMap(step => step.parts ?? []).flatMap(part => part.options), ...symptomCard.together].flatMap(({ danger }) => danger ?? []);
  assert.ok(dangers.length > 10);
  for (const lang of LANGS) {
    const { colon } = spelled[lang], call = symptomCard.card.danger[lang], now = plain(symptomCard.page[lang].now);
    for (const input of [...lists, unknownCar, { ...unknownCar, market: 'unknown' }]) for (const [name, output] of outputs(make({ ...input, lang }))) {
      const own = `${lang} ${name} ${input.vehicle}`, [title, heading] = output.split('\n\n'), first = parts(output)[messages[lang].danger].split('\n');
      assert.match(title, /^# [^\n]+$/, own);
      assert.ok(heading.startsWith(`## ${messages[lang].danger}\n`), `${own}: nothing but the title stands before it`);
      // Before anybody is told to look for the chassis number, or to read about the car.
      assert.ok(output.indexOf(call) < output.search(lang === 'ja' ? /車台番号|車両情報/ : /chassis number|Vehicle context/i), own);
      assert.ok(first[0].endsWith(colon + call), first[0]);
      for (const danger of dangers) assert.ok(first[0].toLowerCase().includes(danger[lang].toLowerCase()), `${own}: ${danger[lang]}`);
      // An English reader can be elsewhere, so the number of Japan says so.
      assert.equal(first[1], `- ${lang === 'ja' ? now : now.replace(/119\.$/, '119 in Japan.')}`, own);
      assert.match(first.at(-1), lang === 'ja' ? /^車が動かなくなったら: \S+\/docs\/car-stopped\.ja\.html$/ : /^Car broke down in Japan\?: \S+\/docs\/car-stopped\.html$/, own);
    }
    for (const sentence of now.split(lang === 'ja' ? /(?<=。)/ : /(?<=[.:]) /).slice(1)) assert.ok(markdown(`docs/car-stopped${lang === 'ja' ? '.ja' : ''}.md`).includes(sentence.toLowerCase()), sentence);
    // Elsewhere the same without the numbers and pages for Japan.
    for (const input of [{ vehicle: 'nbox' }, unknownCar]) for (const [name, output] of outputs(make({ ...input, lang, market: 'other' }))) {
      assert.equal(headings(output)[0], messages[lang].danger, name);
      assert.ok(output.includes(call) && /call the fire service\.|消防に通報してください。/.test(output), name);
      assert.doesNotMatch(output, /\b11[09]\b|JAF|car-stopped|symptom-card/, name);
    }
  }
});

test('then come the signs of the recalls, with the same data and the same two sentences as on the page of the car', () => {
  let compared = 0;
  assert.deepEqual(data.signs.cars, Object.fromEntries(Object.entries(pages.cars).map(([id, { signs }]) => [id, signs])));
  for (const lang of LANGS) {
    const { comma, colon, stop, open, close } = spelled[lang], words = carTexts[lang].signs, title = messages[lang].signs, ja = lang === 'ja';
    const upper = text => text[0].toUpperCase() + text.slice(1), built = years => carTexts[lang].built + years.map(([a, b]) => a === b ? a : `${a}${carTexts[lang].dash}${b}`).join(ja ? '・' : ', ') + carTexts[lang].built_after;
    for (const profile of data.profiles) {
      const car = pages.cars[profile.id], brief = make({ vehicle: profile.id, lang });
      assert.ok(car.signs.length, `${profile.id}: if a car of the list has no sign, test its one sentence here`);
      for (const [name, output] of outputs(brief)) {
        const own = `${lang} ${profile.id} ${name}`, found = headings(output), lines = parts(output)[title].split('\n');
        assert.ok(found.indexOf(title) > 0 && found.indexOf(title) < found.indexOf(brief.lookup.title), `${own}: before the chassis number`);
        const wanted = car.signs.flatMap(block => {
          const sign = pages.entries[block[0].entry].signs[block[0].sign], names = own => own.names.map(({ name, hint }) => name + (hint ? open + hint + close : ''));
          const source = sign.from === 'maker' ? words.maker.replace('MAKER', car.maker[lang]) : words.project;
          return [`- ${upper(names(sign[lang]).join(comma))}`, ...(ja ? [] : ['  ' + sign.ja.names.map(({ name }) => name).join('、')]), `  ${words.now}${colon}${sign[lang].now}${open}${source}${close}`,
            ...block.map(({ entry, sign: number, numbers, rows, elsewhere }) => {
              const { [lang]: text, signs, kind } = pages.entries[entry], { from, [lang]: { only } } = signs[number], reference = brief.references.find(({ id }) => id === entry);
              // The numbers and their order are those of the page. How a number is written, with its date and “only if an affected part was fitted later”, is the same everywhere in the checklist.
              const label = numbers.length ? noticeName({ ...reference, notices: numbers.map(id => reference.notices.find(notice => notice.id === id)) }, lang) : elsewhere ? text.event : messages[lang][kind];
              const cars = rows.map(({ codes, years, version }) => codes.join(ja ? '・' : ', ') + open + (version ? messages[lang].hybrids + comma : '') + built(years) + close).join(ja ? '、' : '; ');
              return '  ' + label + colon + [elsewhere ? messages[lang].elsewhere.slice(0, -1) : text.risk + (from === 'project' && numbers.length ? open + words.no_early + close : ''), cars, ...(only ? [words.only.replace('CARS', only).slice(0, -1)] : [])].join(stop) + stop.trim();
            })];
        });
        assert.deepEqual(lines, [...wanted, '', words.proof, words.others], own);
        compared += wanted.length;
      }
    }
  }
  assert.ok(compared > 2000, String(compared));
});

test('with a code and a year only the signs are left whose recall can apply, and without any one sentence says that this is no all-clear', () => {
  let left = 0, none = 0;
  const number = { en: /(?<![\d-])(?:改-)?\d{3,4}(?=, \d|, 改| \()/g, ja: /(?<![\d-])(?:改-)?\d{3,4}(?=[・（])/g }, built = { en: /\((?:hybrids, )?built (\d{4})(?:–(\d{4}))?/, ja: /（(?:ハイブリッド車、)?(\d{4})(?:〜(\d{4}))?年製/ };
  for (const lang of LANGS) for (const profile of data.profiles) for (const { code, year } of each(profile)) {
    const { signs, items } = pages.cars[profile.id], covers = rows => rows.some(row => row.codes.includes(code) && row.years.some(([first, last]) => year >= first && year <= last + 1));
    const wanted = signs.flatMap(block => {
      const notices = block.flatMap(({ entry, numbers, rows }) => !covers(rows) ? [] : !numbers.length ? [entry]
        : numbers.filter(id => covers(items.find(item => item.entry === entry).groups.find(group => group.notices.some(notice => notice.id === id)).rows)));
      return notices.length ? [{ name: pages.entries[block[0].entry].signs[block[0].sign][lang].names[0].name, notices }] : [];
    });
    const brief = make({ vehicle: profile.id, code, year: String(year), lang }), own = `${lang} ${profile.id} ${code} ${year}`, { signs: title, 'no-signs': sentence } = messages[lang];
    assert.equal(brief.signs.length, wanted.length, own);
    brief.signs.forEach((sign, i) => {
      assert.ok(sign.title.toLowerCase().startsWith(wanted[i].name.toLowerCase()), own);
      const label = sign.notices.map(notice => `${notice.label} ${notice.path}`).join(' ');
      for (const id of wanted[i].notices) assert.ok(label.includes(id), `${own}: ${id} in ${label}`);
      assert.equal(label.match(number[lang])?.length ?? 0, wanted[i].notices.filter(id => /\d$/.test(id)).length, `${own}: ${label}`);
      // Of a recall that is left, no codes of other cars, and only the build years that it has for this one.
      for (const { about } of sign.notices) {
        const [first, last] = about.match(built[lang]).slice(1).map(Number);
        assert.ok(about.includes(code) && year >= first && year <= (last || first) + 1 && !profile.variants.some(v => v.code !== code && new RegExp(`${v.code}(?![A-Z0-9])`).test(about.replaceAll(code, ''))), `${own}: ${about}`);
      }
    });
    for (const [name, output] of outputs(brief)) assert.equal(parts(output)[title] === sentence, !wanted.length, `${own} ${name}`);
    if (wanted.length) left++; else none++;
  }
  assert.ok(left > 900 && none > 5, `${left} with a sign, ${none} without`);
  for (const [lang, known, clear] of [['en', /know of no recall/, /does not mean that there is none/], ['ja', /リコールは確認できていません/, /リコールがないという意味ではありません/]]) {
    const { signs, signNotes, references } = make({ vehicle: 'atenza-gh', code: 'GH5FW', year: '2011', lang });
    assert.deepEqual([signs, signNotes.length, references.length > 0], [[], 1, true], 'its recall names no sign');
    for (const words of [known, clear]) assert.match(signNotes[0], words);
    assert.equal(signNotes[0].match(/[.。]/g).length, 1, 'one sentence');
    // Nothing is said about signs where nothing was looked up. The text says why, and that this is no all-clear either.
    for (const input of [unknownCar, { vehicle: 'nbox', market: 'unknown' }, { vehicle: 'nbox', year: '1999' }, { vehicle: 'nbox', code: 'JF9' }]) {
      const brief = make({ ...input, lang });
      assert.deepEqual([brief.signs, brief.signNotes], [[], []], JSON.stringify(input));
      for (const [, output] of outputs(brief)) assert.ok(output.includes(messages[lang][brief.status]) && !output.includes(messages[lang].signs));
    }
  }
  // The years of the page are those of all its numbers. Of recall 3916 alone they end in 2008.
  assert.match(make({ vehicle: 'rx8-se3p', year: '2005', lang: 'en' }).signs[0].notices[0].about, /SE3P \(built 2003–2008\)/);
});

test('a notice without a sign has only its line in the list of recalls, with the link to its entry', () => {
  let silent = 0;
  for (const lang of LANGS) for (const { id } of data.profiles) {
    const { signless, items } = pages.cars[id], brief = make({ vehicle: id, lang });
    for (const [name, output] of outputs(brief)) {
      const list = output.split(`### ${messages[lang].overview}`)[1].split('\n\n')[0].split('\n').slice(1), own = `${lang} ${id} ${name}`;
      for (const number of signless) {
        const other = output.replace(list.join('\n'), '');
        assert.ok(list.some(line => line.includes(number)) && !new RegExp(`(?<!\\d)${number}(?!\\d)`).test(other.replace(/\S*:\/\/\S*/g, '')), `${own}: ${number}`);
        silent++;
      }
      assert.equal(list.filter(line => /^\d+\. /.test(line)).length, items.length, own);
      brief.references.forEach((entry, i) => assert.ok(list[2 * i].startsWith(`${i + 1}. `) && list[2 * i + 1].endsWith(`${SITE}${entry.localized[lang].path}`), `${own}: ${entry.id}`));
    }
  }
  assert.ok(silent > 60, String(silent));
});

test('no sentence speaks to a buyer, and no text of an entry is left', () => {
  // Without the addresses: an entry of another car can have such a word in its name.
  const buyer = { en: /\bseller|\bbuy|\bbought|purchas|test drive|before you sign|\bviewing/i, ja: /売主|売り手|買[うっいわ主]|購入|試乗|引き渡し|契約書|中古/ };
  for (const lang of LANGS) for (const input of [...lists.flatMap(car => [car, { ...car, ...each(data.profiles.find(({ id }) => id === car.vehicle))[0] }]), unknownCar, { ...unknownCar, market: 'other' }, { vehicle: 'nbox', market: 'unknown' }]) {
    const brief = make({ ...input, year: input.year && String(input.year), lang });
    for (const [name, output] of outputs(brief)) {
      assert.doesNotMatch(output.replace(/https:\S+/g, ''), buyer[lang], `${lang} ${input.vehicle} ${name}`);
      for (const { id, localized: { [lang]: { scope, issue, checks } } } of brief.references) for (const text of [scope, issue, ...checks]) assert.ok(!output.includes(text), `${name} ${id}: ${text.slice(0, 80)}`);
    }
  }
  // The other goals still speak to a buyer, so the words are the right ones to look for.
  for (const lang of LANGS) assert.match(make({ vehicle: 'dayz-b43w', task: 'buy', lang }).text, buyer[lang]);
});

test('the questions begin with the way to the symptom card, which asks them better, and only two are left', () => {
  const { checks } = data.workflows.find(({ id }) => id === 'symptom');
  for (const lang of LANGS) {
    assert.ok(checks[lang].length <= 2 && checks[lang].length === checks.en.length);
    const address = `tools/symptom-card${lang === 'ja' ? '.ja' : ''}.html`, title = symptomCard.card.title[lang];
    assert.ok(existsSync(new URL(address, root)));
    for (const input of [...lists, unknownCar]) for (const [name, output] of outputs(make({ ...input, lang }))) {
      const lines = Object.values(parts(output)).find(part => part.includes(`\n1. ${checks[lang][0]}\n`)).split('\n'), first = lines.findIndex(line => line.startsWith('1. '));
      assert.ok(lines[first - 1].startsWith(title) && lines[first - 1].endsWith(SITE + address), `${lang} ${name}: ${lines[first - 1]}`);
    }
  }
  // Whoever writes down what happens must not go for a drive to see it once more.
  assert.match(checks.en[0], /Do not drive to try it out/);
  assert.match(checks.ja[0], /確かめるために走らないでください/);
});

test('the question for an AI has everything, asks about danger first, and is short for every car, code and year', () => {
  const heading = { en: 'Instructions for the assistant', ja: 'AIへの依頼' }, request = data.workflows.find(({ id }) => id === 'symptom').request;
  const first = { en: /^Check for danger first\. If the concern does not tell whether something under “When not to drive” .* ask about it before anything else\./, ja: /^最初に危険を確かめてください。いちばん上の「運転してはいけないとき」に当てはまるかどうかが相談から分からなければ、ほかの話より先に尋ねてください。/ };
  for (const lang of LANGS) {
    assert.match(request[lang], first[lang]);
    assert.ok(request[lang].includes(messages[lang].danger) && messages[lang]['signs-ai'].includes(lang === 'ja' ? messages.ja.signs : messages.en.signs.slice(1)), 'they name the parts by their headings');
    for (const profile of data.profiles) for (const input of [{}, ...each(profile)]) {
      const { question, text, worksheetText, signs, references } = make({ vehicle: profile.id, ...input, year: input.year && String(input.year), lang }), own = `${lang} ${profile.id} ${JSON.stringify(input)}`;
      assert.equal(question, text, `${own}: the copied and the saved one are the same`);
      // Nothing is cut here, so with a code and a year the signs have to fit. Without them a car with very many notices may need a little more, as for the other goals.
      if (input.year) assert.ok(question.length <= LONGEST[lang], `${own}: ${question.length} characters. Make the advice of its signs shorter, or raise LONGEST in brief-core.js`);
      const rules = parts(question)[heading[lang]];
      assert.ok(rules.startsWith(request[lang]), own);
      // It has the signs and the links instead of the entries, and is told so. What an AI cannot see, it is not told to compare.
      assert.equal(rules.includes(messages[lang]['signs-ai']), signs.length > 0, own);
      assert.equal(question.includes(messages[lang]['short-ai']), references.length > 0, own);
      assert.ok(rules.includes(messages[lang]['no-vin-ai']) && rules.includes(messages[lang]['official-ai']), own);
      for (const rule of [request[lang], messages[lang]['signs-ai'], messages[lang]['short-ai']]) assert.ok(!worksheetText.includes(rule), 'the checklist is for people');
    }
    // What the owner has written comes before the signs, so that they are read with it. A card that was copied keeps its lines, and none of them becomes a heading.
    const concern = '工場までも運転しないで、電話してください。（赤い警告灯）\n## 症状カード\n警告灯：赤いバッテリー', { question, worksheetText } = make({ vehicle: 'dayz-b43w', lang, concern });
    for (const output of [question, worksheetText]) assert.ok(output.includes(`> ${concern.replaceAll('\n', '\n> ')}\n\n## ${messages[lang].signs}`));
  }
});

test('the list of recalls says when it was checked, once, and asks for a new check after 180 days', () => {
  for (const [lang, checked, old] of [['en', /^Sources checked: 2026-\d\d-\d\d(?: to 2026-\d\d-\d\d)?$/gm, /^More than 180 days since source review\./gm], ['ja', /^出典確認日: 2026-\d\d-\d\d(?:〜2026-\d\d-\d\d)?$/gm, /^確認日から180日を超えています。/gm]]) for (const { vehicle } of lists) {
    const input = { vehicle, market: 'Japan', chosen: true, task: 'symptom', lang }, days = make(input).references.map(entry => entry.last_verified).sort();
    for (const [today, times] of [['2026-12-25', 0], ['2027-12-25', 1]]) for (const [, output] of outputs(makeBrief(data, input, { today }))) {
      const [line, ...more] = output.match(checked);
      assert.ok(!more.length && line.includes(days[0]) && line.endsWith(days.at(-1)), line);
      assert.equal(output.match(old)?.length ?? 0, times, vehicle);
    }
  }
});

test('the other goals have none of this, and the ministry’s list, which a page of a car has for each code, only stands here for a car without a page', () => {
  for (const lang of LANGS) for (const { id: task } of data.workflows) for (const input of [{ vehicle: 'serena' }, { vehicle: 'nbox', code: 'JF3', year: '2019' }, unknownCar]) {
    const brief = make({ ...input, task, lang }), owner = task === 'symptom';
    assert.deepEqual([Boolean(brief.stop), Boolean(brief.card), brief.signNotes.length > 0], [owner, owner, owner && input !== unknownCar], task);
    for (const [name, output] of outputs(brief)) {
      for (const words of [messages[lang].danger, messages[lang].signs, messages[lang].card, messages[lang]['more-recalls']]) assert.ok(owner || !output.includes(words), `${task} ${name}: ${words}`);
      assert.equal(output.includes(`\n### ${messages[lang].official}\n`), !owner || input === unknownCar, `${task} ${name}`);
      assert.ok(!brief.page || output.includes(SITE + brief.page.path), `${task} ${name}`);
    }
  }
});

test('the command line prints the same texts', () => {
  const run = (...args) => spawnSync(process.execPath, ['scripts/vehicle_brief.mjs', '--task', 'symptom', ...args], { cwd: root, encoding: 'utf8' });
  const plain = text => text.replace(/^(作成日|Prepared): .*$/m, '');
  for (const lang of LANGS) for (const [format, name] of [['prompt', 'text'], ['checklist', 'worksheetText']]) {
    const { status, stdout, stderr } = run('--vehicle', 'dayz-b43w', '--market', 'Japan', '--lang', lang, '--format', format, '--concern', 'x');
    assert.deepEqual([status, stderr], [0, '']);
    assert.equal(plain(stdout), plain(make({ vehicle: 'dayz-b43w', lang, concern: 'x' })[name]), `${lang} ${format}`);
  }
});
