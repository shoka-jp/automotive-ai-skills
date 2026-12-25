/**
 * The page that reads a car (_includes/obd2-reader.html): a practice car, or a real one through an adapter. The reading and the text of the
 * report come from obd2-mcp, unchanged (assets/obd2-mcp, see scripts/copy_obd2_mcp.py); what the page says about them is in
 * obd2-reader-core.js. Nothing is sent. Only the last report of a real car is kept, in this tab, until it is closed or somebody deletes it.
 * All that a car or an adapter says is put into the page as text, never as HTML. No code that clears trouble codes belongs here.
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
let pass; // what can be sent, saved or printed: { title, text, name }
// When somebody has answered that nothing is dangerous. The answer holds until the car has been read, for another try after a failure, and not
// for long: whoever comes back after a drive, or has pressed the wrong button, is asked again.
let safe = -Infinity;
const isSafe = () => Date.now() - safe < 10 * 60_000;

/** One of the four sections at a time. The heading of the new one gets the reading position, at the upper edge of the screen. */
function show(name, heading) {
  for (const id of ['start', 'prepare', 'reading', 'result']) $(id).hidden = id !== name;
  $('trouble').hidden = $('problem').hidden = true;
  if (heading) come(heading);
}
function come(id) { $(id).focus({ preventScroll: true }); $(id).scrollIntoView({ block: 'start', behavior: 'instant' }); }
/** Shows a message and has it read out. The place that is read out is always in the page: a screen reader misses one that comes with its text. */
function tell(id, text) { $(id).textContent = text; $('status').textContent = text; }

const time = at => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
function start(heading) {
  const last = kept();
  $('kept').hidden = $('kept-buttons').hidden = !last;
  if (last) $('kept-text').textContent = say.fill(t.kept, { TIME: time(last.at) });
  show('start', heading);
}
function trouble(text) {
  show('start');
  $('trouble-text').textContent = text;
  $('trouble').hidden = false;
  $('trouble').focus(); // the heading that had the reading position is gone
}
/** Before a real car is connected: the question whether it is safe, then the four steps with the button. Nothing of another car is left then. */
function prepare(place = isSafe() ? 'ready' : 'question', heading = 'prepare-title') {
  clear();
  for (const id of ['question', 'danger', 'ready']) $(id).hidden = id !== place;
  show('prepare', heading);
}
/** What went wrong, as one next step, right above the button that tries it again. */
function problem(text) {
  prepare('ready', null);
  $('problem-text').textContent = text;
  $('problem').hidden = false;
  come('problem');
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
    make('div', { className: 'small' }, ...lines(below), make('p', { className: 'address' }, $('page-address').textContent))];
}
/** Nothing of the car before may be left on the page. */
function clear() {
  for (const node of [...['report', 'copy-status', 'pass-status', 'result-car', 'moving', 'gap', 'fits', 'count'].map($), ...all('#said p')]) node.replaceChildren();
  $('copied').value = '';
}

/** The result of a reading. The report says itself whether it is from a practice car; then the mark stands on everything that comes from it, and `learn` says what it shows. */
function result(report, name, learn = '') {
  const practice = Boolean(report.simulated), mark = practice ? $('mark').textContent : '', moving = say.movingText(report, t);
  const text = obd.renderReport(report, lang), gap = say.gapText(report, obd.partsOf(report), t), said = say.plainWords(report, t);
  const fits = !moving && say.fitsText(report, t);
  const line = (node, { main, more }) => node.replaceChildren(make('strong', {}, main), more && t.space + more);
  clear();
  $('result-car').textContent = name;
  for (const [id, words] of [['moving', moving], ['gap', gap]]) { $(id).hidden = !words; $(id).textContent = words; }
  $('mark').hidden = $('another').hidden = !practice;
  $('now').hidden = $('own-actions').hidden = practice;
  $('fits').hidden = !fits;
  if (fits) line($('fits'), fits);
  $('light').classList.toggle('lit', said.light === 'on');
  $('light').classList.toggle('unknown', said.light === 'unknown');
  $('count').textContent = said.count;
  all('#said p').forEach((node, i) => line(node, said.three[i]));
  $('learn').hidden = !learn;
  $('learn').querySelector('span').textContent = learn;
  $('report').replaceChildren(...cards(text, mark));
  $('copied').value = say.textForAI(text, t, { mark, gap });
  $('copy-see').open = false;
  const at = Date.parse(report.started_at), first = practice ? [mark, name] : [say.fill(t.pass_title, { TIME: new Date(at).toLocaleString(lang, { dateStyle: 'long', timeStyle: 'short' }) })];
  pass = { title: first[0], text: say.textToPass(text, t, { first, gap, three: said.three, address: $('page-address').textContent }), name: say.fileName(at, practice) };
  // Whoever has a phone that can send does not look for a file. At a computer, somebody attaches it to a mail.
  $('share').hidden = !navigator.share || !navigator.canShare?.({ title: pass.title, text: pass.text });
  $('save').hidden = !$('share').hidden && matchMedia('(pointer: coarse)').matches;
  $('status').textContent = moving;
  show('result', 'result-title');
}

/** A new reading begins: the one before is over, whatever happens now. */
function begin(own) {
  leave();
  clear();
  const title = $('reading-title');
  title.dataset.practice ??= title.textContent;
  title.textContent = own ? title.dataset.own : title.dataset.practice;
  $('halt').hidden = !own;
  for (const part of $('steps').children) part.className = '';
  tell('step', '');
  show('reading', 'reading-title');
  return turn;
}
/** Shows each part of the reading and has it read out once. */
function part(number, total, name) {
  tell('step', say.stepText(t, number, total, name));
  [...$('steps').children].forEach((node, i) => { node.className = i < number - 1 ? 'done' : i === number - 1 ? 'now' : ''; });
}

// A practice car answers at once. A short stop at each part shows what is read; nobody waits who has asked for less motion.
const STOP = 280, still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(done => setTimeout(done, ms));
/** Reads a practice car. Exported for the tests, which break its connection. */
export async function practise(transport, name, learn) {
  const own = begin(false);
  try {
    const { report, problem } = await obd.readCar(transport, { mock: true, progress: async (...step) => {
      if (own !== turn) return;
      part(...step);
      if (!still.matches) await wait(STOP);
    } });
    if (!report) throw new Error(problem.error);
    if (own === turn) result(report, name, learn);
  } catch (error) {
    console.error(error);
    if (own === turn) trouble(t.not_read);
  }
}

// ---------- A real car ----------

let running; // the reading that is under way, to stop it
let free = Promise.resolve(); // settled when the adapter of the reading before is free again
let ticking, awake;

/** Whoever goes somewhere else does not want the result any more, and the adapter has to be free again. */
function leave() {
  turn += 1;
  running?.abort();
  running = null;
  news();
  awake?.release();
  awake = null;
}
/** When nothing new comes for five seconds, the page says that it still works, and for how long. That is read out once for each part. */
function news(text) {
  clearInterval(ticking);
  $('still').textContent = '';
  if (!text) return;
  const since = performance.now();
  let said = false;
  ticking = setInterval(() => {
    const seconds = Math.floor((performance.now() - since) / 1000);
    if (seconds < 5) return;
    $('still').textContent = say.fill(text, { NUMBER: seconds });
    if (!said) $('status').textContent = $('still').textContent;
    said = true;
  }, 1000);
}
/** A phone that goes dark slows the page down and can lose the adapter. Not every browser and not every battery saver allows this. */
async function stayAwake() {
  const own = running;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (own === running) awake = lock; else lock.release();
  } catch { /* then the sentence below the parts has to be enough */ }
}
document.addEventListener('visibilitychange', () => { if (running && document.visibilityState === 'visible') stayAwake(); }); // hiding the page ends it

/** The dialog of the browser. It opens only right after a tap, so nothing may be waited for before it. */
async function connect() {
  if (!isSafe()) return prepare(); // the four steps have stood here for a while
  const own = turn;
  $('connect').disabled = true; // a second tap opens no second dialog
  $('problem').hidden = true;
  try {
    const port = await navigator.serial.requestPort();
    if (own === turn) readOwn(port);
  } catch (error) {
    if (own === turn) problem(error.name === 'NotFoundError' ? t.not_chosen : next(error));
  } finally { $('connect').disabled = false; }
}
const next = (error, connection) => obd.nextStep(error.message, connection, { lang, where: 'page' });

// Many Bluetooth adapters do not take the next connection right after the last one (from memory, no real one has been tried).
const REST = 1000;
async function readOwn(port) {
  const own = begin(true), { signal } = running = new AbortController(), before = free;
  let done, connection;
  free = new Promise(resolve => { done = resolve; });
  tell('step', t.connecting);
  news(t.still_connecting);
  stayAwake();
  try {
    await before;
    const found = await obd.probeSerial(port, { signal });
    if (found.problem) throw new Error(found.detail);
    if (port.getInfo().bluetoothServiceClassId !== undefined) await wait(REST);
    const transport = new obd.WebSerialTransport(port, found.baudRate);
    connection = transport.describe();
    const { report, problem } = await obd.readCar(transport, { signal, progress: (...step) => { if (own === turn) { part(...step); news(t.still); } } });
    if (!report) throw new Error(problem.error);
    if (own !== turn) return;
    const last = { at: Date.parse(report.started_at), report };
    keep(last);
    ownResult(last); // before leave(): when it cannot be shown, that is a failure like any other
    history.pushState(null, '', RESULT);
    safe = -Infinity;
    leave();
  } catch (error) {
    if (own !== turn) return;
    leave();
    console.error(error);
    problem(next(error, connection));
  } finally { done(); }
}
function stop() { leave(); problem(t.stopped); }

// A phone can throw a page away while it is locked. So the last report of a real car stays in this tab until it is closed or somebody
// deletes it. The address says that there is a result, and nothing about the car.
const KEPT = 'obd2-reader', PREPARE = '#my-car', RESULT = '#my-result';
function kept() { try { return JSON.parse(sessionStorage.getItem(KEPT)); } catch { return null; } }
function keep(last) {
  try { sessionStorage.removeItem(KEPT); if (last) sessionStorage.setItem(KEPT, JSON.stringify(last)); } catch { /* the browser keeps nothing: it is on the screen only */ }
}
function ownResult({ at, report }) {
  $('stays').hidden = !kept();
  result(report, say.fill(t.your_car, { TIME: time(at) }));
}
function forget() {
  keep(null);
  clear();
  history.replaceState(null, '', HERE);
  start();
  $('kept').hidden = false;
  tell('kept-text', t.deleted);
  $('own-start').focus();
}

// The address says which practice car is shown (#cleared), so "back", "load again" and a link from another page work.
const HERE = location.pathname + location.search;
function follow() {
  const id = obd.MOCK_SCENARIOS.find(car => `#${car}` === location.hash), last = kept();
  leave();
  if (id) return practise(new obd.MockTransport(id), $(`${id}-name`).textContent, $(`${id}-learn`).textContent);
  if (location.hash === PREPARE && 'serial' in navigator) return prepare();
  if (location.hash === RESULT && last) {
    try { return ownResult(last); } catch { return forget(); } // a page from before a deployment has kept it in another form
  }
  start();
  chosen?.focus();
}
const go = address => { history.pushState(null, '', address); follow(); };
const on = (id, work) => $(id).addEventListener('click', work);

// The second tap of somebody who taps twice must not press what has come to that place meanwhile.
let tap = {};
addEventListener('click', event => {
  const { timeStamp: at, clientX: x, clientY: y } = event, twice = event.detail && at - tap.at < 500 && Math.hypot(x - tap.x, y - tap.y) < 30;
  tap = { at, x, y };
  if (twice) { event.preventDefault(); event.stopPropagation(); }
}, true);

try {
  [obd, say] = await Promise.all([import(reader.dataset.code), import(core)]);
  for (const button of all('[data-car]')) {
    button.disabled = false;
    button.addEventListener('click', () => { chosen = button; go(`#${button.dataset.car}`); });
  }
  $('own-start').disabled = false;
  on('own-start', () => { chosen = $('own-start'); safe = -Infinity; go(PREPARE); });
  on('signs-yes', () => prepare('danger', 'danger-title'));
  on('danger-back', () => prepare('question'));
  on('signs-no', () => { safe = Date.now(); prepare('ready', 'ready-title'); });
  on('connect', connect);
  on('stop', stop);
  on('again', () => go(PREPARE));
  on('kept-show', () => go(RESULT));
  on('delete', forget);
  on('kept-delete', forget);
  on('another', () => { leave(); history.pushState(null, '', HERE); start('cars-title'); });
  on('copy', async () => {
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
  on('copy-address', async () => {
    try {
      await navigator.clipboard.writeText($('page-address').textContent);
      tell('address-status', t.address_copied);
    } catch { tell('address-status', t.address_not_copied); } // the browser inside an app may not even have a clipboard
  });
  // The page itself sends nothing: the phone asks its owner to whom.
  on('share', async () => {
    try { await navigator.share({ title: pass.title, text: pass.text }); } catch (error) {
      if (['AbortError', 'InvalidStateError'].includes(error.name)) return; // the owner has changed their mind, or is still choosing
      console.error(error);
      $('save').hidden = false;
      tell('pass-status', t.not_shared);
    }
  });
  on('print', () => print());
  on('save', () => {
    const name = `${pass.name}.txt`, link = make('a', { href: URL.createObjectURL(new Blob([say.forFile(pass.text)], { type: 'text/plain;charset=utf-8' })), download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    tell('pass-status', say.fill(t.saved, { NAME: name }));
  });
  addEventListener('popstate', follow);
  addEventListener('pagehide', () => { if (running) stop(); });
  // On paper nothing is folded. The title of the page is the name of a PDF, and stands on the edge of each sheet.
  let folded = [];
  const { title } = document;
  addEventListener('beforeprint', () => { folded = all('#report details:not([open])'); for (const part of folded) part.open = true; if (!$('result').hidden) document.title = pass.name; });
  addEventListener('afterprint', () => { for (const part of folded) part.open = false; document.title = title; });
  if (location.hash) follow(); else start();
} catch (error) {
  // The files of an older page are gone after a new deployment, the connection broke, or the browser does not understand them.
  console.error(error);
  trouble(t.not_loaded);
  for (const node of [...all('.go'), $('own'), $('cars')]) node.hidden = true;
}
