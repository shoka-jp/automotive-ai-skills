/**
 * The text of the symptom card (tools/symptom-card*.html), without the page: from the answers to the lines of the card, always in Japanese
 * and in English. The words come from _data/symptom_card.yml. It repeats what somebody tapped or typed and adds nothing: no cause, no
 * advice but the one to call. A question without an answer is "not filled in", and "not known" is only what the owner does not know: a
 * mechanic asks once more about the first and not about the second. The tests are in tests/symptom-card.test.js.
 */
import { codesIn, expand } from './trouble-codes-core.js';
export { codesIn }; // for the page, which gets codes in its address

const ORDER = ['car', 'strange', 'since', 'often', 'when', 'light', 'work', 'ask'];
const LANGS = ['ja', 'en'];
const both = say => Object.fromEntries(LANGS.map(lang => [lang, say(lang)]));
// Behind a whole sentence nothing is needed. In English the answers begin with a capital letter, so a point looks better than a comma.
const list = (lang, items) => items.reduce((all, item) => all + (/[。.?]$/.test(all) ? (lang === 'ja' ? '' : ' ') : lang === 'ja' ? '、' : ' · ') + item);

const brackets = (lang, text, more) => (more ? (lang === 'ja' ? `${text}（${more}）` : `${text} (${more})`) : text);

/**
 * What somebody typed, in one line. The number of the car stands beside its code on the certificate: of a chassis number only the code stays.
 * Written as one word, nobody can tell where the code ends: then nothing of it stays.
 */
export function tidy(text = '') {
  const cut = plain => plain.replace(/\b([A-Z0-9]{2,7})\s?[-‐‑‒–—―−ー_・]\s?\d{6,8}\b/gi, '$1')
    .replace(/\b(?=[A-Z0-9]*[A-Z])[A-Z0-9]{2,7}\d{6,7}\b/gi, '').replace(/\b(?=[A-Z]*\d)[A-HJ-NPR-Z0-9]{17}\b/gi, '');
  const plain = text.normalize('NFKC');
  return (cut(plain) === plain ? text : cut(plain)).replace(/\s+/g, ' ').trim();
}
// Typed words get the mark 「」. The card says below what it means, because nobody has translated or checked them.
const quoted = text => `「${text.replaceAll('「', '『').replaceAll('」', '』')}」`;
// A year or a model code is the same in every language.
const isCode = text => /^[\w\s./-]*\d[\w\s./-]*$/.test(text);

/**
 * The card for these answers: { danger, now, title, lines: [{ id, name, text }], typed, empty }. Each text is { ja, en }, or null if there is none.
 * picked: { question: [ids of the answers] }; typed: { question: words }; car: { ja, en }, if it was chosen from the list; day: YYYY-MM-DD.
 */
export function makeCard(words, { picked = {}, typed = {}, car = null, day = '' } = {}) {
  const own = Object.fromEntries(Object.entries(typed).map(([id, text]) => [id, tidy(text)]).filter(([, text]) => text));
  const step = id => words.steps.find(step => step.id === id), has = (part, id) => picked[part]?.includes(id);
  const tapped = part => part.options.filter(option => has(part.id, option.id));
  const asked = words.steps.filter(step => step.parts), all = asked.flatMap(step => step.parts.flatMap(tapped));
  // Front and left are one place, 左前. With a third side nobody knows which of them belong together, so all of them stay.
  const places = part => {
    const pairs = (part.join ?? []).filter(({ of }) => of.every(id => has(part.id, id))), [one] = pairs;
    return pairs.length === 1 ? tapped(part).filter(({ id }) => id !== one.of[1]).map(option => (option.id === one.of[0] ? one : option)) : tapped(part);
  };
  /**
   * The answers of a question as they stand on its line. What was asked after an answer stands in brackets behind it: ブレーキの異常（ペダルが重い）.
   * The place is asked after several answers, and with two of them nobody knows which one it is about: then it stands at the end.
   */
  const told = ({ parts: [first, ...more] }) => {
    const after = more.map(part => ({ said: places(part), to: part.needs.filter(id => has(first.id, id)) })), of = ({ id }) => after.filter(({ to }) => to.length === 1 && to[0] === id).flatMap(({ said }) => said);
    return [...tapped(first).map(answer => (answer.unknown ? words.card.unknown : both(lang => brackets(lang, answer[lang], of(answer).length && list(lang, of(answer).map(more => more[lang])))))),
      ...after.filter(({ to }) => to.length !== 1).flatMap(({ said }) => said)];
  };
  // What somebody typed into the field for a code. Other words in it stay words. A code that is written elsewhere gets its link, too.
  const ownCodes = codesIn(own.light ?? ''), onlyCodes = ownCodes.length > 0 && /^[\sA-FOPU\d,、。・;:/-]+$/.test(own.light.normalize('NFKC').toUpperCase());
  const codes = [...new Set([...ownCodes, ...codesIn([own.strange, own.work, own.ask, own.guess].join(' '), { strict: true })])];
  let marks = false;
  const quote = text => { marks = true; return quoted(text); };

  const text = id => {
    if (id === 'car') {
      const name = car || (own.car && both(() => quote(own.car))), code = own.code && (isCode(own.code) ? own.code : quote(own.code));
      const km = own.km?.normalize('NFKC'), driven = km && (/^[\d.,]+$/.test(km) ? `${km}km` : isCode(km) ? km : quote(own.km));
      const more = lang => [code, driven].filter(Boolean).join(lang === 'ja' ? '、' : ', ');
      return name ? both(lang => brackets(lang, name[lang], more(lang))) : more('ja') && both(more);
    }
    const said = told(step(id)), extra = id === 'light' && ownCodes.length ? [...(onlyCodes ? [] : [quote(own.light)]), both(lang => `${words.card.codes[lang]} ${ownCodes.join(lang === 'ja' ? '、' : ', ')}`)] : own[id] ? [quote(own[id])] : [];
    // Somebody who tapped only a light has told what is strange.
    if (id === 'strange' && !said.length && !extra.length && step('light').parts.flatMap(tapped).some(light => !light.alone)) return words.card.light;
    return said.length || extra.length ? both(lang => list(lang, [...said, ...extra].map(answer => answer[lang] ?? answer))) : null;
  };
  // A question about the car without an answer is "not filled in". What the owner wants to know, and a guess, are left out when there is none, and so is
  // a question that another answer has settled: what happens all the time needs no "when".
  const silent = ['ask', ...all.map(answer => answer.settles)];
  const lines = ORDER.map(id => ({ id, name: step(id).name, text: text(id) || (silent.includes(id) ? null : words.card.blank) })).filter(line => line.text);
  if (own.guess) lines.push({ id: 'guess', name: words.guess.name, text: both(() => quote(own.guess)) });

  // Whoever writes of the brakes instead of tapping them drives there with a neat card all the same. A word too many costs only a call.
  // What was done to the car is left out: new brake pads are no danger. The apostrophe of a phone is a curly one.
  const written = [own.strange, own.light, own.ask, own.guess].join(' ').normalize('NFKC').replace(/[‘’]/g, "'").toLowerCase();
  const says = word => new RegExp(/^\w/.test(word) ? `\\b${word}${word.length < 4 ? '\\b' : ''}` : word).test(written); // "installed" does not say "stall", nor "gasket" "gas"
  const tells = option => option.words?.some(says) || option.both?.every(list => list.some(says));
  const options = asked.flatMap(step => step.parts.flatMap(part => part.options));
  const beside = answer => has(...answer.split(' ')), alone = options.filter(option => option.danger && (all.includes(option) || tells(option)));
  // Some codes are by themselves a reason not to drive. What was done to the car (own.work) can be long ago, so a code there is none.
  const now = [...new Set([...ownCodes, ...codesIn([own.strange, own.ask, own.guess].join(' '), { strict: true })])], halts = now.filter(code => expand(words.halt).includes(code)), byCode = halts.length ? [{ danger: both(lang => `${words.card.codes[lang]} ${halts.join(lang === 'ja' ? '、' : ', ')}`) }] : [];
  const dangers = alone.length ? [...alone, ...byCode] : [...byCode, ...words.together.filter(pair => (pair.all.every(beside) && pair.any.some(beside)) || tells(pair))]; // one reason less on a small screen
  return {
    danger: dangers.length ? both(lang => brackets(lang, words.card.danger[lang], [...new Set(dangers.map(answer => answer.danger[lang]))].join(lang === 'ja' ? '、' : ', '))) : null,
    now: dangers.some(answer => answer.now),
    ring: !dangers.length && !has('light', 'none') && options.some(option => option.ring && (all.includes(option) || option.typed?.some(says))), // no danger by itself, but somebody has to call before the next drive
    title: both(lang => brackets(lang, words.card.title[lang], day && words.card.day[lang].replace('DAY', lang === 'ja' ? day.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1年$2月$3日') : day))),
    lines,
    typed: marks ? words.card.typed : null,
    codes,
    empty: !all.length && !car && !Object.keys(own).length,
  };
}

/** The card as text for a message, an AI or a note. On the English page each Japanese line has its English one below. help: address of the page that says whom to call. */
export function cardText({ danger, title, lines, typed }, lang, help) {
  const rows = [
    ...(danger ? [danger, { ja: help }] : []), title,
    ...lines.map(({ name, text }) => ({ ja: `${name.ja}：${text.ja}`, en: `${name.en}: ${text.en}` })),
    ...(typed ? [typed] : []),
  ];
  return rows.flatMap(({ ja, en }) => (lang === 'ja' || !en ? [ja] : [ja, en])).join('\n');
}
