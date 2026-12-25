/**
 * The page that reads a car (_includes/obd2-reader.html). The reading and the text of the report come from obd2-mcp, unchanged
 * (assets/obd2-mcp, see scripts/copy_obd2_mcp.py); what the page says about them is in obd2-reader-core.js. Nothing is sent and nothing is
 * kept, and all that a car says is put into the page as text, never as HTML. No code that clears trouble codes belongs here.
 */
const $ = id => document.getElementById(id), all = selector => [...document.querySelectorAll(selector)];
const reader = $('reader'), t = JSON.parse($('words').textContent), lang = document.documentElement.lang;
const core = new URL('./obd2-reader-core.js', import.meta.url);
core.search = new URL(import.meta.url).search; // from the same deployment as this file
$('trouble').hidden = true; // the script is here, and this browser can run it
$('trouble').classList.remove('late');
$('reload').hidden = false;
$('reload').addEventListener('click', () => location.reload());

let obd, say;
let turn = 0; // the latest choice counts: whoever goes back while a car is being read does not get its result
let chosen; // the button that began the reading, to come back to it

/** One of the three sections at a time. The heading of the new one gets the reading position, at the upper edge of the screen. */
function show(name, heading) {
  for (const id of ['start', 'reading', 'result']) $(id).hidden = id !== name;
  $('trouble').hidden = true;
  if (heading) { $(heading).focus({ preventScroll: true }); $(heading).scrollIntoView({ block: 'start', behavior: 'instant' }); }
}
/** Shows a message and has it read out. The place that is read out is always in the page: a screen reader misses one that comes with its text. */
function tell(id, text) { $(id).textContent = text; $('status').textContent = text; }
function trouble(text) {
  show('start');
  $('trouble-text').textContent = text;
  $('trouble').hidden = false;
  $('trouble').focus(); // the heading that had the reading position is gone
}

const make = (tag, props = {}, ...inside) => { const node = Object.assign(document.createElement(tag), props); node.append(...inside); return node; };
// **Bold** is the only mark that a line of the report has.
const words = text => text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? make('strong', {}, part) : part)).filter(Boolean);
function draw({ list, table, text }) {
  if (list) return make('ul', {}, ...list.map(({ text, items }) => make('li', {}, ...words(text), ...(items.length ? [draw({ list: items })] : []))));
  if (!table) return make('p', {}, ...words(text));
  const row = (cells, scope) => make('tr', {}, ...cells.map((cell, i) => make(scope || !i ? 'th' : 'td', scope || !i ? { scope: scope || 'row' } : {}, ...words(cell))));
  return make('table', {}, make('thead', {}, row(table.head, 'col')), make('tbody', {}, ...table.rows.map(cells => row(cells))));
}
/** The report of obd2-mcp as cards, one for each of its headings, the long ones folded. Each card has the mark, short on the screen and whole on paper. */
function cards(text, mark) {
  const { title, above, parts, below } = say.cut(text);
  const label = () => { const tag = make('span', { className: 'tag' }, $('report').dataset.short); tag.dataset.mark = mark; return mark ? [' ', tag] : []; };
  const lines = list => say.blocks(list).map(draw);
  // A value that was not read has no digit. Its table is open: nobody looks for something that is missing in a folded one.
  const lacks = list => say.blocks(list).some(({ table }) => table?.rows.some(([, value]) => !/\d/.test(value)));
  return [make('h3', {}, title, ...label()), make('div', { className: 'small' }, ...lines(above)),
    ...parts.map(({ title, lines: own }, i) => make('details', { className: 'part', open: !i || own.length < 6 || lacks(own) },
      make('summary', {}, make('h4', {}, title), ...label()), ...lines(own))),
    make('div', { className: 'small' }, ...lines(below))];
}

/** The result of a reading. `mark` stands on everything that comes from a practice car, `learn` is what this one shows. Exported for the tests, like read(). */
export function result(report, { name = '', learn = '', practice = false } = {}) {
  const text = obd.renderReport(report, lang), gap = say.gapText(report, obd.partsOf(report), t), said = say.plainWords(report, t), mark = practice ? $('mark').textContent : '';
  $('result-car').textContent = name;
  $('mark').hidden = !practice;
  $('gap').hidden = !gap;
  $('gap').textContent = gap;
  $('light').classList.toggle('lit', said.light === 'on');
  $('light').classList.toggle('unknown', said.light === 'unknown');
  $('count').textContent = said.count;
  all('#said p').forEach((node, i) => { const { main, more } = said.three[i]; node.replaceChildren(make('strong', {}, main), more && t.space + more); });
  $('learn').hidden = !learn;
  $('learn').querySelector('span').textContent = learn;
  $('report').replaceChildren(...cards(text, mark));
  $('copied').value = say.textForAI(text, t, { mark, gap });
  $('copy-see').open = false;
  $('status').textContent = '';
  show('result', 'result-title');
}

// A practice car answers at once. A short stop at each part shows what is read; nobody waits who has asked for less motion.
const STOP = 280, still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(done => setTimeout(done, ms));
/** Reads a car and shows each of its parts once. */
export async function read(transport, { name, learn, practice = false } = {}) {
  const own = ++turn, parts = [...$('steps').children];
  parts.forEach(part => { part.className = ''; });
  // Nothing of the car before may be left, whatever happens now.
  $('report').replaceChildren();
  $('copied').value = '';
  tell('step', '');
  tell('copy-status', '');
  show('reading', 'reading-title');
  const progress = async (number, total, part) => {
    if (own !== turn) return;
    tell('step', say.stepText(t, number, total, part));
    parts.forEach((node, i) => { node.className = i < number - 1 ? 'done' : i === number - 1 ? 'now' : ''; });
    if (practice && !still.matches) await wait(STOP);
  };
  try {
    const { report, problem } = await obd.readCar(transport, { mock: practice, progress });
    if (!report) throw new Error(problem.error);
    if (own === turn) result(report, { name, learn, practice });
  } catch (error) {
    console.error(error);
    if (own === turn) trouble(t.not_read);
  }
}

// The address says which practice car is shown (#cleared), so "back", "load again" and a link from another page work. A result of a real
// car will not be in it.
const practiceCar = () => obd.MOCK_SCENARIOS.find(id => `#${id}` === location.hash);
function follow() {
  const id = practiceCar();
  if (id) read(new obd.MockTransport(id), { name: $(`${id}-name`).textContent, learn: $(`${id}-learn`).textContent, practice: true });
  else { turn += 1; show('start'); chosen?.focus(); }
}

try {
  [obd, say] = await Promise.all([import(reader.dataset.code), import(core)]);
  for (const button of all('[data-car]')) {
    button.disabled = false;
    button.addEventListener('click', () => { chosen = button; history.pushState(null, '', `#${button.dataset.car}`); follow(); });
  }
  $('another').addEventListener('click', () => { turn += 1; history.pushState(null, '', location.pathname + location.search); show('start', 'cars-title'); });
  $('copy').addEventListener('click', async () => {
    const field = $('copied');
    try {
      await navigator.clipboard.writeText(field.value);
      tell('copy-status', t.copied);
    } catch {
      $('copy-see').open = true;
      field.focus();
      field.setSelectionRange(0, field.value.length);
      tell('copy-status', t.not_copied);
    }
  });
  addEventListener('popstate', follow);
  // On paper nothing is folded.
  let folded = [];
  addEventListener('beforeprint', () => { folded = all('#report details:not([open])'); for (const part of folded) part.open = true; });
  addEventListener('afterprint', () => { for (const part of folded) part.open = false; });
  if (practiceCar()) follow();
} catch (error) {
  // The files of an older page are gone after a new deployment, the connection broke, or the browser does not understand them.
  console.error(error);
  trouble(t.not_loaded);
  for (const node of [document.querySelector('.go'), $('cars')]) node.hidden = true;
}
