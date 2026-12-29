/**
 * The page that explains trouble codes (_includes/trouble-codes.html). All explanations stand in the page. This brings those of the typed codes up,
 * and puts them back into the list for the next question. Nothing is sent. The codes stand behind the # of the address, which stays in the
 * browser, so that somebody can send the page to the family with the code in it.
 */
const { codesIn, explain, fit, questionFor } = await import(`./trouble-codes-core.js${new URL(import.meta.url).search}`);
const $ = id => document.getElementById(id), t = JSON.parse($('words').textContent);
const all = [...document.querySelectorAll('details.code')], groups = all.filter(({ dataset }) => dataset.codes).map(({ id, dataset }) => ({ id, codes: dataset.codes, rank: Number(dataset.rank), halt: dataset.halt }));
const field = $('code'), names = new Map(all.flatMap(card => [...card.querySelectorAll('.numbers, [data-each] strong')]).map(node => [node, node.textContent])), places = new Map(all.map((card, i) => [card, all[i + 1]])), hidden = all.filter(card => card.hidden);
let shown = [];

/** Every card goes back to its place in the list, closed, with all its lines and its own numbers. */
function reset() {
  for (const card of [...all].reverse()) {
    $('all').insertBefore(card, places.get(card) ?? null);
    card.open = false;
    card.hidden = hidden.includes(card);
    for (const line of card.querySelectorAll('.each, [data-each], .first')) line.hidden = false;
  }
  for (const [node, text] of names) node.textContent = text;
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
    fit(card, own, t.comma);
    return card;
  }));
  // When to stop with this very code stands above everything else, and not a screen further down in its card. With several codes it is that of the most urgent one.
  const urgent = $('cards').querySelector('.first');
  $('stop-first').replaceChildren(...(urgent ? [urgent.cloneNode(true)] : []));
  if (urgent) urgent.hidden = true;
  // Some codes are by themselves a reason not to drive. The answer to “May I drive?” is then no, also for somebody who notices nothing else, and nobody
  // reads below it to ask whether they may drive to the workshop.
  const never = found.flatMap(({ halt = [] }) => halt);
  $('never').textContent = never.length ? never.join(t.comma) + t.colon + $('never').dataset.text : '';
  $('never').hidden = !never.length;
  $('only-orange').hidden = never.length > 0;
  $('found').hidden = !found.length;
  const [only, ...others] = $('cards').children;
  $('found-title').textContent = codes.join(t.comma) + (only && !others.length ? t.colon + only.querySelector('summary strong').textContent : ''); // the answer first; the names of several stand on their cards
  for (const link of document.querySelectorAll('.doc-langs a, #next a[href*="symptom-card"]')) link.hash = codes.join(','); // the Japanese page is the one for the counter, and the card has a field for the codes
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
  history.replaceState(null, '', location.pathname + location.search);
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
  let name = location.hash.slice(1);
  try { name = decodeURIComponent(name); } catch { /* a % that belongs to nothing: as it is */ }
  const card = all.find(({ id }) => id === name), codes = card ? [] : codesIn(name);
  if (codes.length) { field.value = codes.join(' '); show(codes); $('found').scrollIntoView(); }
  if (card) { card.open = true; card.scrollIntoView(); }
}
$('look').hidden = false;
addEventListener('hashchange', follow);
follow();
document.documentElement.dataset.ready = 'codes';
