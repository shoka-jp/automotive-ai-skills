/**
 * The text of the symptom card (tools/symptom-card*.html), without the page: from the answers to the lines of the card, always in Japanese
 * and in English. The words come from _data/symptom_card.yml. It repeats what somebody tapped or typed and adds nothing: no cause, no
 * advice but the one to call, and "not known" where there is no answer. The tests are in tests/symptom-card.test.js.
 */
const ORDER = ['car', 'strange', 'since', 'often', 'when', 'light', 'work', 'ask'];
const LANGS = ['ja', 'en'];
const both = say => Object.fromEntries(LANGS.map(lang => [lang, say(lang)]));
// Behind a whole sentence nothing is needed. In English the answers begin with a capital letter, so a point looks better than a comma.
const list = (lang, items) => items.reduce((all, item) => all + (/[。.?]$/.test(all) ? (lang === 'ja' ? '' : ' ') : lang === 'ja' ? '、' : ' · ') + item);

const brackets = (lang, text, more) => (more ? (lang === 'ja' ? `${text}（${more}）` : `${text} (${more})`) : text);

/** What somebody typed, in one line. The number of the car stands beside its code on the certificate: of a chassis number only the code stays. */
export function tidy(text = '') {
  const cut = plain => plain.replace(/\b([A-Z0-9]{2,7})\s?[-‐−ー]\s?\d{6,7}\b/gi, '$1').replace(/\b(?=[A-Z]*\d)[A-HJ-NPR-Z0-9]{17}\b/gi, '');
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
  const answers = id => words.steps.find(step => step.id === id).parts.flatMap(part => part.options.filter(option => picked[part.id]?.includes(option.id) && !option.unknown));
  const asked = words.steps.filter(step => step.parts), all = asked.flatMap(step => answers(step.id));
  let marks = false;
  const quote = text => { marks = true; return quoted(text); };

  const text = id => {
    if (id === 'car') {
      const name = car || (own.car && both(() => quote(own.car))), code = own.code && (isCode(own.code) ? own.code : quote(own.code));
      return name ? both(lang => brackets(lang, name[lang], code)) : code && both(() => code);
    }
    const said = answers(id), extra = own[id] ? [quote(own[id])] : [];
    // Somebody who tapped only a light has told what is strange.
    if (id === 'strange' && !said.length && !extra.length && answers('light').some(light => !light.alone)) return words.card.light;
    return said.length || extra.length ? both(lang => list(lang, [...said.map(answer => answer[lang]), ...extra])) : null;
  };
  // A question about the car without an answer is "not known". What the owner wants to know, and a guess, are left out when there is none.
  const lines = ORDER.map(id => ({ id, name: words.steps.find(step => step.id === id).name, text: text(id) || (id === 'ask' ? null : words.card.unknown) })).filter(line => line.text);
  if (own.guess) lines.push({ id: 'guess', name: words.guess.name, text: both(() => quote(own.guess)) });

  // Whoever writes of the brakes instead of tapping them drives there with a neat card all the same. A word too many costs only a call.
  const written = `${own.strange || ''} ${own.guess || ''}`.normalize('NFKC').toLowerCase();
  const says = word => new RegExp(/^\w/.test(word) ? `\\b${word}` : word).test(written); // "installed" does not say "stall"
  const dangers = asked.flatMap(step => step.parts.flatMap(part => part.options)).filter(option => option.danger && (all.includes(option) || option.words?.some(says)));
  return {
    danger: dangers.length ? both(lang => brackets(lang, words.card.danger[lang], [...new Set(dangers.map(answer => answer.danger[lang]))].join(lang === 'ja' ? '、' : ', '))) : null,
    now: dangers.some(answer => answer.now),
    title: both(lang => brackets(lang, words.card.title[lang], day && words.card.day[lang].replace('DAY', lang === 'ja' ? day.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1年$2月$3日') : day))),
    lines,
    typed: marks ? words.card.typed : null,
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
