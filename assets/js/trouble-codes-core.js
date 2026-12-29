/**
 * Which explanation belongs to a trouble code. The explanations are in _data/trouble_codes.yml; the page (tools/trouble-codes*.html) has all of
 * them, each with its codes in data-codes. Only the last two functions need a browser, so tests/trouble-codes.test.js runs the others in Node.
 */

/** 'P0300-P0312 P0316' as a list. A range counts in ordinary numbers, so it never holds a code with a letter, such as P030A. */
export function expand(codes) {
  return codes.trim().split(/\s+/).flatMap(part => {
    const [first, last] = part.split('-');
    if (!last) return [first];
    const from = Number(first.slice(1)), to = Number(last.slice(1));
    if (!(first[0] === last[0] && from <= to)) throw new Error(`${part} is no range`);
    return Array.from({ length: to - from + 1 }, (_, i) => first[0] + String(from + i).padStart(4, '0'));
  });
}

/** The matches that have none of these characters right before them. A look-behind would do it, but Safari before 16.4 refuses a file that has one. */
const apart = (text, pattern, before) => [...text.matchAll(pattern)].filter(({ index }) => !before.test(text[index - 1] ?? ''));

/**
 * The codes in what somebody typed or pasted, each one once, in their order. People write p0171, Ｐ０１７１, "P 0171", PO171 with the letter O, P171 or
 * only 0171, leave out the space (P0171P0300), and some readers put the kind of failure behind it (P0171-00, P0171:16). Numbers without a letter count only when no code has one:
 * a year or a mileage in the same text is no code. `strict` is for a text about something else, such as a concern: only whole codes, because C200
 * is a car and B230F an engine.
 */
export function codesIn(text, { strict = false } = {}) {
  // P0171/0174: the letter stands only before the first one.
  const plain = text.normalize('NFKC').toUpperCase().replace(/([PCBU])([\dO][\dA-FO]{3})((?:\/[\dO][\dA-FO]{3})+)(?![\dA-Z])/g, (_, letter, one, more) => letter + one + more.replaceAll('/', ` ${letter}`)), found = [];
  if (strict) return [...new Set(apart(plain, /(?:[PU][0-3][\dA-F]{3}|[CB][0-3]\d{3})(?![\dA-Z])/g, /[A-Z\d]/).map(([code]) => code))];
  const add = (letter, digits) => {
    const code = letter + digits.replaceAll('O', '0').padStart(4, '0');
    if (/\d/.test(digits) && /^[PCBU][0-3][\dA-F]{3}$/.test(code) && !found.includes(code)) found.push(code); // the word "code" has the shape, too
  };
  for (const [, letter, digits, short] of apart(plain, /(?:([PCBU])[ -]?([\dO][\dA-FO]{3})|P[ -]?([1-9][\dA-F]{2}))(?=[PCBU][\dO][\dA-FO]{3}|[^\dA-Z]|$)/g, /[A-Z]/)) add(letter ?? 'P', digits ?? short);
  if (!found.length && /^[\s\dA-FO,、。・;:/-]+$/.test(plain)) {
    for (const [digits] of apart(plain, /(?:[\dO][\dA-FO]{3}|[1-9][\dA-F]{2})(?![\dA-Z])/g, /[A-Z\d]/)) add('P', digits);
  }
  return found;
}

/**
 * What can be said about a code that no group has: "maker" (each maker gives this number a meaning of its own), "chassis" (brakes, steering and
 * the like), "body" (airbags, doors, air conditioner and the like), "network" (talk between control modules) or "unlisted".
 */
export function kindOf(code) {
  const maker = code[0] === 'P' ? /^P(1|3[0-3])/.test(code) : /^.[12]/.test(code);
  return { C: 'chassis', B: 'body' }[code[0]] ?? (maker ? 'maker' : code[0] === 'U' ? 'network' : 'unlisted');
}

/**
 * What to show for these codes: [{ id, codes }], the most urgent first and otherwise in the order in which they were typed. `groups` is a list of
 * { id, codes, rank, halt }; codes and halt are the texts of the data file. Codes of one group share one explanation, and so do those of one kind without a group.
 * Nobody can say how urgent those are, so they stand last, except the brakes and the steering: only what stops the car at once comes before them.
 */
export function explain(codes, groups) {
  const shown = new Map();
  for (const code of codes) {
    const group = groups.find(one => expand(one.codes).includes(code)), id = group?.id ?? kindOf(code);
    if (!shown.has(id)) shown.set(id, { id, known: Boolean(group), rank: group?.rank ?? (id === 'chassis' ? 15 : 90), codes: [] });
    const one = shown.get(id);
    one.codes.push(code);
    // By itself a reason not to drive: it comes first, whatever the rest of its group is about, and nobody reads beside it to ask whether they may drive.
    if (group?.halt && expand(group.halt).includes(code)) Object.assign(one, { halt: true, rank: Math.min(one.rank, 10) });
  }
  return [...shown.values()].sort((a, b) => a.rank - b.rank);
}

/** The question for an AI, with the codes in it. What the owner knows about the car goes into the empty brackets. */
export const questionFor = (codes, text, comma) => text.replaceAll('CODES', codes.join(comma)).trim() + '\n';

/**
 * Makes a card of the page (details.code) speak of these codes only: their numbers in its heading and before a line that is about some of them,
 * and no line about another code of its group.
 */
export function fit(card, codes, comma) {
  card.querySelector('.numbers').textContent = codes.join(comma);
  for (const line of card.querySelectorAll('[data-each]')) {
    const own = expand(line.dataset.each).filter(code => codes.includes(code)), name = line.querySelector('strong');
    line.hidden = !own.length;
    if (own.length) name.textContent = own.join(comma) + /[:：]\s*$/.exec(name.textContent)[0];
  }
  for (const list of card.querySelectorAll('.each')) list.hidden = !list.querySelector('[data-each]:not([hidden])');
}

/**
 * The cards of the page at this address, by their names, for the page that reads a car. It asks for the whole page and says nothing else, so
 * nobody can see from it which codes a car has.
 */
export async function cardsOf(address) {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address}: ${answer.status}`);
  const page = new DOMParser().parseFromString(await answer.text(), 'text/html');
  const cards = new Map([...page.querySelectorAll('details.code')].map(card => [card.id, card]));
  if (!cards.size) throw new Error(`${address}: another page`); // of a WiFi that wants a sign-in
  for (const link of page.querySelectorAll('.own-page')) link.remove(); // below a reading nothing leads to an address that names the fault
  return cards;
}
