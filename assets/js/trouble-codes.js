/**
 * The page that explains trouble codes (_includes/trouble-codes.html). All explanations stand in the page. This brings those of the typed codes up,
 * and puts them back into the list for the next question. Nothing is sent. The codes stand behind the # of the address, which stays in the
 * browser, so that somebody can send the page to the family with the code in it.
 */
const { codesIn, expand, explain, questionFor } = await import(`./trouble-codes-core.js${new URL(import.meta.url).search}`);
const $ = id => document.getElementById(id), t = JSON.parse($('words').textContent);
const all = [...document.querySelectorAll('details.code')], groups = all.filter(({ dataset }) => dataset.codes).map(({ id, dataset }) => ({ id, codes: dataset.codes, rank: Number(dataset.rank) }));
const field = $('code'), names = new Map(all.map(card => [card, card.querySelector('.numbers').textContent])), places = new Map(all.map((card, i) => [card, all[i + 1]])), hidden = all.filter(card => card.hidden);
let shown = [];

/** Every card goes back to its place in the list, closed, with all its lines and its own numbers. */
function reset() {
  for (const card of all.toReversed()) {
    $('all').insertBefore(card, places.get(card) ?? null);
    card.open = false;
    card.hidden = hidden.includes(card);
    card.querySelector('.numbers').textContent = names.get(card);
    for (const line of card.querySelectorAll('.each, [data-each]')) line.hidden = false;
  }
}

/** The explanations of these codes, open and at the top. A line about another code of the same group would only confuse, so it goes. */
function show(codes) {
  reset();
  shown = codes;
  const found = explain(codes, groups);
  $('cards').replaceChildren(...found.map(({ id, codes: own }) => {
    const card = $(id);
    card.open = true;
    card.hidden = false;
    card.querySelector('.numbers').textContent = own.join(t.comma);
    for (const line of card.querySelectorAll('[data-each]')) line.hidden = !expand(line.dataset.each).some(code => own.includes(code));
    const list = card.querySelector('.each');
    if (list) list.hidden = !list.querySelector('[data-each]:not([hidden])');
    return card;
  }));
  $('found').hidden = !found.length;
  $('found-title').textContent = codes.join(t.comma);
  $('question').hidden = true;
  $('ai-said').textContent = '';
  $('said').textContent = !found.length ? '' : found.length === 1 ? t.shown_one : t.shown_many.replace('NUMBER', found.length);
}

const go = codes => {
  show(codes);
  history.replaceState(null, '', `#${codes.join(',')}`);
  $('found-title').focus({ preventScroll: true });
  $('found').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};

$('look').addEventListener('submit', event => {
  event.preventDefault();
  const codes = codesIn(field.value);
  if (codes.length) { field.value = codes.join(' '); field.blur(); go(codes); return; }
  show([]);
  $('said').textContent = field.value.trim() ? t.not_a_code : t.empty;
});
for (const link of document.querySelectorAll('[data-code]')) {
  link.addEventListener('click', event => { event.preventDefault(); field.value = link.dataset.code; go([link.dataset.code]); });
}
$('ai').addEventListener('click', async () => {
  const text = questionFor(shown, t.question, t.comma), box = $('question');
  box.value = text;
  try { await navigator.clipboard.writeText(text); $('ai-said').textContent = t.copied; } catch { $('ai-said').textContent = t.not_copied; box.hidden = false; box.select(); }
});

/** An address can name codes (#P0171,P0300) or a group (#lean). */
function follow() {
  const name = decodeURIComponent(location.hash.slice(1)), card = all.find(({ id }) => id === name), codes = card ? [] : codesIn(name);
  if (codes.length) { field.value = codes.join(' '); show(codes); $('found').scrollIntoView(); }
  if (card) { card.open = true; card.scrollIntoView(); }
}
$('look').hidden = false;
addEventListener('hashchange', follow);
follow();
document.documentElement.dataset.ready = 'codes';
