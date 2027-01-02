/**
 * The page that reads a car (_includes/obd2-reader.html): a practice car, or a real one through an adapter. When that fails, it finds out whether
 * the adapter or the car is the reason. The reading, the check and their texts come from obd2-mcp, unchanged (assets/obd2-mcp, see
 * scripts/copy_obd2_mcp.py); what the page says about them is in obd2-reader-core.js. Nothing is sent: a link takes what the check has found to
 * GitHub, when its owner opens it. The last report of a real car is kept in this tab until it is closed or somebody deletes it, and one from
 * before a repair in this browser, when its owner asks for that.
 * All that a car or an adapter says is put into the page as text, never as HTML. No code that clears trouble codes belongs here.
 */
const $ = id => document.getElementById(id), all = selector => [...document.querySelectorAll(selector)];
const reader = $('reader'), t = JSON.parse($('words').textContent), lang = document.documentElement.lang;
const core = new URL('./obd2-reader-core.js', import.meta.url);
core.search = new URL(import.meta.url).search; // from the same deployment as this file
const codesCore = new URL('./trouble-codes-core.js', import.meta.url);
codesCore.search = core.search;
$('trouble').hidden = true; // the script is here, and this browser can run it
$('trouble').classList.remove('late');
$('reload').hidden = false;
$('reload').addEventListener('click', () => location.reload());

let obd, say;
let turn = 0; // the latest choice counts: whoever goes back while a car is being read does not get its result
let chosen; // the button that began the reading, to come back to it
let pass; // what can be sent, saved or printed: { title, text, name }
let checked; // what the last check has found, for the form and for a file: { found, table, record, name }
// Metric, as the car says it, or "imperial" after the button below a result (English page only). It holds for this visit and is kept nowhere.
let system = 'metric';
let drawn; // the result on the screen, to write its values once more in the other units: { report, name, practice, earlier }
// When somebody has answered that nothing is dangerous. The answer holds until the car has been read, for another try after a failure, and not
// for long: whoever comes back after a drive, or has pressed the wrong button, is asked again.
let safe = -Infinity;
const isSafe = () => Date.now() - safe < 10 * 60_000;

/** One of the five sections at a time. The heading of the new one gets the reading position, at the upper edge of the screen. */
function show(name, heading) {
  for (const id of ['start', 'prepare', 'reading', 'result', 'verdict']) $(id).hidden = id !== name;
  $('trouble').hidden = $('problem').hidden = true;
  if (heading) come(heading);
}
function come(id) { $(id).focus({ preventScroll: true }); $(id).scrollIntoView({ block: 'start', behavior: 'instant' }); }
/** Shows a message and has it read out. The place that is read out is always in the page: a screen reader misses one that comes with its text. */
function tell(id, text) { $(id).textContent = text; $('status').textContent = text; }

const time = at => new Date(at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
/** The two boxes for a result that is still here: the last one in this tab, and the one from before a repair in this browser. */
function boxes() {
  const last = kept(), old = before();
  $('kept').hidden = $('kept-buttons').hidden = !last || last.at === old?.at; // one box for one result
  if (last) $('kept-text').textContent = say.fill(t.kept, { TIME: time(last.at) });
  $('before').hidden = $('before-buttons').hidden = !old;
  if (old) $('before-text').textContent = say.fill(t.before_kept, { TIME: time(old.at) });
}
function start(heading) {
  boxes();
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
  $('connect-way').hidden = aim !== readOwn;
  $('check-way').hidden = aim !== checkOwn;
  show('prepare', heading);
}
/** What went wrong, as one next step, right above the button that tries it again. Below that one, whoever has tried can ask for the reason. */
function problem(text) {
  prepare('ready', null);
  $('connect-way').hidden = false;
  $('check-way').hidden = !suspect && aim !== checkOwn;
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
  for (const node of [...['report', 'copy-status', 'pass-status', 'result-car', 'moving', 'gap', 'fits', 'count', 'driving', 'verdict-text', 'sent', 'tell-sent', 'table-status', 'record-status', 'meanings', 'light-stay-text', 'soon-open', 'since-title', 'since-said', 'since-both', 'since-status', 'past-text', 'keep-status'].map($), ...all('#said p')]) node.replaceChildren();
  $('copied').value = '';
  $('meanings').hidden = $('since').hidden = $('keep').hidden = $('next-car').hidden = true;
  $('form').href = FORM;
  $('tell-how').href = $('tell-nothing').href;
  checked = drawn = null;
}
const FORM = $('form').href;
/** What the page can fill in there, and the same as a list: its owner sees that before a link takes it to GitHub. */
const fieldsOf = (found, adapter, device, { version = reader.dataset.version, system = say.systemOf(navigator.userAgentData) } = {}) => say.formFields(found, adapter, { version, system, device });
const listed = fields => draw({ list: fields.map(([field, value]) => ({ text: t.sent[field] + t.space + value, items: [] })) });
const line = (node, { main, more }) => node.replaceChildren(make('strong', {}, main), more && t.space + more);

/**
 * The result of a reading. The report says itself whether it is from a practice car; then the mark stands on everything that comes from it, and
 * `learn` says what it shows. `earlier`: { at, report } of the same car from before a repair. `past`: nobody has read the car just now, and then
 * this sentence says so, where it would otherwise say what to do with the adapter.
 */
function result(report, name, { learn = '', earlier, past = '' } = {}) {
  const practice = Boolean(report.simulated), moving = say.movingText(report, t);
  const gap = say.gapText(report, obd.partsOf(report), t), said = say.plainWords(report, t);
  const fits = !moving && !past && say.fitsText(report, t);
  clear();
  drawn = { report, name, practice, earlier };
  $('result-car').textContent = name;
  $('lacks').hidden = !gap;
  $('gap').textContent = gap;
  $('why').hidden = practice; // there is no adapter that could be the reason
  $('mark').hidden = $('another').hidden = !practice;
  $('now').hidden = $('own-actions').hidden = practice;
  $('past').hidden = !past;
  $('past-text').textContent = past;
  $('unplug').hidden = Boolean(past);
  $('fits').hidden = !fits;
  // A code that is by itself a reason not to drive: this line says so, also when the page about codes does not come (no reception beside the road),
  // and also for a code that only stays in the memory after clearing: nobody knows whether the car was repaired, so the line speaks to both.
  const { halt, stay } = $('light-stay').dataset, never = say.codesIn(said.codes, halt);
  $('light-stay-text').textContent = never.length ? stay.replace('CODES', never.join(t.comma)) : '';
  $('light-stay').hidden = !never.length;
  $('light-now').hidden = said.light !== 'on' || never.length > 0; // nobody reads both, and drives to the workshop
  for (const node of all('.yet')) node.hidden = !past; // perhaps the car was repaired meanwhile
  if (fits) line($('fits'), fits);
  $('light').classList.toggle('lit', said.light === 'on');
  $('light').classList.toggle('unknown', said.light === 'unknown');
  $('count').textContent = said.count;
  $('soon-open').textContent = said.soon;
  $('soon').open = false;
  $('learn').hidden = !learn;
  $('learn').querySelector('span').textContent = learn;
  $('copy-see').open = $('since-see').open = false;
  values();
  // Whoever has a phone that can send does not look for a file. At a computer, somebody attaches it to a mail.
  $('share').hidden = !navigator.share || !navigator.canShare?.({ title: pass.title, text: pass.text });
  $('save').hidden = !$('share').hidden && matchMedia('(pointer: coarse)').matches;
  $('status').textContent = $('moving').textContent;
  show('result', 'result-title');
  explainCodes(said.codes);
}
/**
 * What the codes mean stands in a page of its own (tools/trouble-codes*.html), once for both. It is fetched while the car is being read. Without
 * it the result is complete, too, so nothing is said when it does not come.
 */
let book;
const openBook = () => (book ??= import(codesCore).then(async shared => ({ ...shared, cards: await shared.cardsOf($('meanings').dataset.page) }))
  .catch(error => { console.error(error); book = undefined; }));
/** Below the three sentences: one line for each explanation, which opens. A danger stands above its line, and once. Only on the screen, for the owner. */
async function explainCodes(codes) {
  const own = drawn, place = $('meanings'); // not `turn`: with a real car, leave() comes right after the result
  const { cards, explain, fit } = (codes.length && await openBook()) || {};
  if (!cards || own !== drawn) return;
  const groups = [...cards.values()].filter(({ dataset }) => dataset.codes).map(({ id, dataset }) => ({ id, codes: dataset.codes, rank: Number(dataset.rank), halt: dataset.halt }));
  const dangers = new Set();
  place.replaceChildren(...explain(codes, groups).flatMap(({ id, codes: these }) => {
    const card = document.importNode(cards.get(id), true), danger = card.querySelector('.first');
    card.removeAttribute('id'); // the practice cars have names like these
    card.hidden = false;
    fit(card, these, t.comma);
    card.querySelector('summary').append(' ', make('span', { className: 'more' }, place.dataset.more));
    card.append($('meaning-note').content.cloneNode(true));
    danger?.remove();
    if (!danger || dangers.has(danger.textContent)) return [card];
    dangers.add(danger.textContent);
    return [danger, card];
  }));
  place.hidden = false;
}
/** Everything of the result that holds a value with a unit, or that the one from before a repair changes. */
function values() {
  const { report, name, practice } = drawn, us = system === 'imperial', mark = practice ? $('mark').textContent : '';
  const text = obd.renderReport(report, lang, system), gap = $('gap').textContent, moving = say.movingText(report, t, us), since = beside(us);
  const { three } = say.plainWords(report, t, Boolean(since));
  $('moving').hidden = !moving;
  $('moving').textContent = moving;
  all('#said p').forEach((node, i) => line(node, three[i]));
  $('report').replaceChildren(...cards(text, mark));
  $('copied').value = say.textForAI(text, t, { mark, gap, since });
  $('pass-text').textContent = $('pass-text').dataset[since ? 'since' : 'alone'];
  const at = Date.parse(report.started_at), first = practice ? [mark, name] : [say.fill(t.pass_title, { TIME: new Date(at).toLocaleString(lang, { dateStyle: 'long', timeStyle: 'short' }) })];
  pass = { title: first[0], text: say.textToPass(text, t, { first, gap, three, address: $('page-address').textContent, since }), name: say.fileName(practice ? 'reading-practice' : 'reading', at) };
  if ($('units-switch')) $('units-switch').textContent = $('units-switch').dataset[us ? 'metric' : 'us'];
}
/**
 * After a repair: what has become of the codes from before, and both readings in one table. Gives { title, lines, both } for what is passed on, or
 * nothing when the two are not of one car. When the one from before cannot be read any more, the new one stands there alone.
 */
function beside(us) {
  const { report, earlier, practice } = drawn;
  for (const id of ['since-title', 'since-said', 'since-both']) $(id).replaceChildren(); // nothing of a result that was deleted
  $('since').hidden = !earlier;
  if (!earlier) return undefined;
  const title = practice ? t.since_practice : say.fill(t.since, { TIME: time(earlier.at) });
  let compared, lines, both;
  try {
    compared = obd.compareReports({ report: earlier.report }, { report });
    lines = say.sinceText(compared, say.plainWords(report, t), t, { us, ask: $('since').dataset.ask, past: !$('past').hidden });
    both = say.sideBySide(obd.renderComparison(earlier.report, report, lang, system));
  } catch (error) { // somebody else has written there, or an older page in another form
    console.error(error);
    $('since').hidden = true;
    $('since-status').textContent = t.before_broken;
    return undefined;
  }
  $('since-title').textContent = title;
  $('since-said').replaceChildren(...lines.map(({ sign, main, more, fact }) => {
    const mark = sign === 'lamp' ? make('span', { className: 'sign lamp' }, $('light').firstElementChild.cloneNode(true)) : make('span', { className: 'sign' }, sign);
    mark.setAttribute('aria-hidden', 'true');
    return make('li', {}, mark, make('div', {}, make('p', {}, make('strong', {}, main)), ...[['next', more], ['why', fact]].flatMap(([className, text]) => (text ? [make('p', { className }, text)] : []))));
  }));
  // A date is not broken in two at its hyphens. The table with numbers, those of the sensors, is folded.
  $('since-both').replaceChildren(...say.cut(`# ${title}\n${both.replace(/(\d{4})-(\d\d)-(\d\d)/g, '$1\u2011$2\u2011$3')}`).parts.flatMap(({ title, lines }, i) => {
    const found = say.blocks(lines), inside = found.map(draw);
    return i && found.some(({ table }) => table?.rows.some(([, value]) => /\d/.test(value))) ? [make('details', { className: 'part' }, make('summary', {}, make('h4', {}, title)), ...inside)] : [make('h4', {}, title), ...inside];
  }));
  $('since-see').hidden = Boolean(compared.different_car);
  $('since-drop').hidden = practice;
  return compared.different_car ? undefined : { title, lines, both };
}
/** The same result in the other units. What was unfolded stays so, and the button keeps its place under the finger. */
function otherUnits() {
  const parts = '#report details, #since-both details', open = all(parts).map(part => part.open);
  system = system === 'imperial' ? 'metric' : 'imperial';
  values();
  all(parts).forEach((part, i) => { part.open = open[i]; });
  for (const id of ['copy-status', 'pass-status']) $(id).replaceChildren(); // what was copied or saved before had the other units
  $('status').textContent = system === 'imperial' ? t.units_now_us : t.units_now_metric;
}

/** A new reading begins, of a "practice" car or somebody's "own", or a "check": the one before is over, whatever happens now. */
function begin(kind) {
  leave();
  clear();
  $('reading-title').textContent = $('reading-title').dataset[kind];
  $('halt').hidden = kind === 'practice';
  names = kind === 'check' ? t.checks : t.parts;
  $('steps').replaceChildren(...Object.values(names).map(name => make('li', {}, name)));
  if (kind !== 'check') openBook();
  tell('step', '');
  show('reading', 'reading-title');
  return turn;
}
let names; // of the parts of a reading, or of the steps of a check
/** Shows each part of the reading and has it read out once. */
function part(number, total, name) {
  tell('step', say.stepText(t, number, total, names[name]));
  [...$('steps').children].forEach((node, i) => { node.className = i < number - 1 ? 'done' : i === number - 1 ? 'now' : ''; });
}

// A practice car answers at once. A short stop at each part shows what is read; nobody waits who has asked for less motion.
const STOP = 280, still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(done => setTimeout(done, ms));
/** Reads a practice car. Exported for the tests, which break its connection. `days`: so long ago it had its code, before a repair. */
export async function practise(transport, name, learn, days) {
  const own = begin('practice');
  try {
    const { report, problem } = await obd.readCar(transport, { mock: true, progress: async (...step) => {
      if (own !== turn) return;
      part(...step);
      if (!still.matches) await wait(STOP);
    } });
    if (!report) throw new Error(problem.error);
    const earlier = days && { report: (await obd.readCar(new obd.MockTransport('catalyst'), { mock: true })).report };
    if (earlier) {
      earlier.report.started_at = new Date(Date.parse(report.started_at) - days * 86_400_000).toISOString();
      const { distance_since_clear: km, warmups_since_clear: warmups } = earlier.report.sections.read_live_data.data.live_data;
      [km.value, warmups.value] = [5200, 240]; // nobody had cleared its codes for a long time
    }
    if (own !== turn) return;
    result(report, name, { learn, earlier });
    const next = NEXT[location.hash];
    $('next-car').hidden = !next;
    if (next) $('next-car').firstElementChild.textContent = next.text;
  } catch (error) {
    console.error(error);
    if (own === turn) trouble(t.not_read);
  }
}

// ---------- A real car ----------

let running; // the reading or the check that is under way, to stop it
let free = Promise.resolve(); // settled when the adapter of the one before is free again
let suspect; // the adapter of a reading that failed or lacks something, { way, to, device }: it can be checked without a second dialog
let aim = readOwn; // what the four steps lead to, or checkOwn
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
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (running) stayAwake(); // hiding the page ends it
  if (drawn && !drawn.practice && !$('result').hidden && $('past').hidden && Date.now() - mine.at > LONG_AGO) ownResult(mine); // the tab was open all night
});

// Two interfaces of the browser lead to an adapter. `ask` opens its dialog. `still` says whether the page may have the same device once more
// without one. `reach` gives the transport of obd2-mcp for it, or beside that the reason why nobody answers there.
const SERIAL = { // a cable, or classic Bluetooth after pairing
  ask: () => navigator.serial.requestPort(),
  still: async port => (await navigator.serial.getPorts()).includes(port), // one that was unplugged meanwhile is another one for the browser
  async reach(port, signal) {
    const found = await obd.probeSerial(port, { signal });
    if (port.getInfo().bluetoothServiceClassId !== undefined) await wait(REST);
    return { transport: new obd.WebSerialTransport(port, found.baudRate), nobody: found.problem && found.detail };
  },
  about: port => port.getInfo(),
};
const NEAR = { // Bluetooth LE, without pairing
  ask: () => navigator.bluetooth.requestDevice(obd.bleRequest(everything)),
  still: () => true,
  reach: device => ({ transport: new obd.WebBluetoothTransport(device) }),
  about: () => ({ le: true }),
};
// Many Bluetooth adapters do not take the next connection right after the last one (from memory, no real one has been tried).
const REST = 1000;
let everything = false; // the list shows all devices, not only those that look like an adapter: some have a name that nobody has foreseen

// Only the ways that there are here. On Android, the serial interface reaches paired Bluetooth, but no cable (from memory).
const ways = { usb: 'serial' in navigator && !/Android/.test(navigator.userAgent) && SERIAL, paired: 'serial' in navigator && SERIAL, near: 'bluetooth' in navigator && NEAR };
const choices = all('[name=way]').filter(choice => ways[choice.value]);
for (const choice of all('[name=way]')) choice.closest('label').hidden = choice.disabled = !choices.includes(choice);
if (choices.length === 1) choices[0].checked = true;

/**
 * Takes an adapter, and then does `work` with it. The dialog of the browser opens only right after a tap, so nothing that takes long may be waited
 * for before it. `again`: the adapter of the reading before, if it is still of the kind that is chosen and the page may have it, needs no second
 * dialog.
 */
async function connect(work, again) {
  aim = work;
  if (!isSafe()) return prepare(); // the four steps, or what a check has found, have stood here for a while
  const own = turn, buttons = ['connect', 'find-out', 'check-again', 'read-now'].map($);
  for (const button of buttons) button.disabled = true; // a second tap opens no second dialog
  const way = choices.find(({ checked }) => checked)?.value;
  try {
    const known = again && suspect && (!way || way === suspect.way) && await suspect.to.still(suspect.device);
    if (!known && !way) return choices[0].reportValidity(); // the browser says that something has to be chosen, and goes there
    $('problem').hidden = true;
    const adapter = known ? suspect : { way, to: ways[way], device: await ways[way].ask() };
    if (own === turn) work(adapter);
  } catch (error) {
    if (own === turn) problem(error.name === 'NotFoundError' && !/available/i.test(error.message) ? nothingChosen(way) : next(error));
  } finally { for (const button of buttons) button.disabled = false; }
}
/** Somebody has closed the dialog. Perhaps the adapter was not in the list: then the next one shows more, or it is of the other kind, if this browser has that. */
function nothingChosen(way) {
  const text = way === 'near' && everything ? (ways.paired ? 'near_all' : 'near_only') : way === 'paired' && !ways.near ? 'paired_only' : way;
  if (way === 'near') everything = true;
  return t.not_chosen[text];
}
const next = (error, connection) => obd.nextStep(error.message, connection, { lang, where: 'page' });

/** `work` gets the adapter and whatever obd2-mcp takes beside it, or the reason why nobody answers there. It gives back what shows the end. */
async function use(adapter, kind, work) {
  const own = begin(kind), { signal } = running = new AbortController(), before = free;
  let done, transport, nobody;
  free = new Promise(resolve => { done = resolve; });
  suspect = adapter;
  tell('step', t.connecting);
  news(t.still_connecting);
  stayAwake();
  try {
    await before;
    ({ transport, nobody } = await adapter.to.reach(adapter.device, signal));
    const end = await work(transport, { signal, progress: (...step) => { if (own === turn) { part(...step); news(t.still); } } }, nobody);
    if (own !== turn) return;
    end(); // before leave(): when it cannot be shown, that is a failure like any other
    leave();
  } catch (error) {
    if (own !== turn) return;
    leave();
    console.error(error);
    problem(next(error, transport?.describe()));
  } finally { done(); }
}
function readOwn(adapter) {
  use(adapter, 'own', async (transport, options, nobody) => {
    if (nobody) throw new Error(nobody);
    const { report, problem } = await obd.readCar(transport, options);
    if (!report) throw new Error(problem.error);
    return () => {
      const last = { at: Date.parse(report.started_at), report, device: adapter.to.about(adapter.device), version: reader.dataset.version };
      keep(last);
      ownResult(last);
      history.pushState(null, '', RESULT);
      safe = -Infinity;
      if ($('lacks').hidden) suspect = null;
    };
  });
}
function stop() { leave(); problem(t.stopped); }

/** Is it the adapter or the car? When nobody answers, the check says that itself. */
function checkOwn(adapter) {
  use(adapter, 'check', async (transport, options) => {
    const recording = new obd.Recording({ transport }, { program: PROGRAM }), result = await obd.checkCar({ transport: recording }, options);
    recording.end();
    return () => verdict(result, recording.lines, adapter.to.about(adapter.device));
  });
}
const PROGRAM = `obd2-mcp ${reader.dataset.version} in a browser`;
/** What the check has found, with the next step, and what we would like to hear about it. Its owner sees that before the link takes it to GitHub. */
function verdict(result, lines, device) {
  const found = obd.verdict(result), said = say.firstSentence(obd.verdictText(result, lang)), lacking = say.lackingText(result.steps, t), moving = say.movingIn(lines, t);
  // Nothing more to find out: the car can be read, or it is about the choice of the adapter. Otherwise it may take another adapter to find out.
  const easy = found === 'works' || found === 'no_adapter' || lacking.enough;
  const table = say.tableOf(obd.renderCheck(result, { program: PROGRAM }), FORM);
  const fields = fieldsOf(found, result.adapter, device);
  const { address, whole } = say.formAddress(FORM, fields, table);
  checked = { found, table, record: `${lines.join('\n')}\n`, name: `${say.fileName('check', Date.now())}.txt` };
  if (moving) safe = -Infinity; // the answer about danger was for a car that stands
  $('driving').hidden = !moving;
  $('driving').textContent = moving;
  line($('verdict-text'), { main: said.main, more: [lacking.text, !lacking.enough && said.more].filter(Boolean).join(t.space) });
  $('other').hidden = easy;
  $('check-again').classList.toggle('btn-primary', !easy);
  $('read-now').classList.toggle('btn-primary', easy);
  $('read-now').textContent = $('read-now').dataset[found === 'no_adapter' ? 'choose' : 'read'];
  const rows = table.split('\n').filter(row => row.trim() && !row.startsWith('#'));
  $('sent').replaceChildren(listed(fields), make('p', {}, make('strong', {}, t.sent.check)), ...say.blocks(rows).map(draw));
  $('sent-see').open = !whole;
  $('table-status').textContent = whole ? '' : t.table_apart;
  $('form').href = address;
  $('record').open = false;
  $('status').textContent = [moving, said.main].filter(Boolean).join(t.space);
  show('verdict', 'verdict-title');
}

// A phone can throw a page away while it is locked. So the last report of a real car stays in this tab until it is closed or somebody
// deletes it. The address says that there is a result, and nothing about the car.
const KEPT = 'obd2-reader', PREPARE = '#my-car', RESULT = '#my-result';
function kept() { try { return JSON.parse(sessionStorage.getItem(KEPT)); } catch { return null; } }
function keep(last) {
  try { sessionStorage.removeItem(KEPT); if (last) sessionStorage.setItem(KEPT, JSON.stringify(last)); } catch { /* the browser keeps nothing: it is on the screen only */ }
}
// The one from before a repair has to outlast the days in the workshop, so it stays in the browser, but only if its owner wants that.
const BEFORE = 'obd2-reader-before', EARLIER = '#before-the-repair';
function before() { try { const old = JSON.parse(localStorage.getItem(BEFORE)); return old?.report?.sections ? old : null; } catch { return null; } }
function keepBefore(own) {
  try { if (own) localStorage.setItem(BEFORE, JSON.stringify(own)); else localStorage.removeItem(BEFORE); } catch { /* the browser keeps nothing */ }
  return before()?.at === own?.at;
}
const LONG_AGO = 12 * 3_600_000; // whoever opens a result after that does not stand at the car with the adapter in
let mine; // the result of a real car on the screen: { at, report, device, version }
function ownResult(own) { // `version` read the car; the page may be a newer one by now
  const { at, report, device = {}, version } = mine = own, old = before(), same = old?.at === at;
  const past = location.hash === EARLIER || Date.now() - at > LONG_AGO ? (same ? t.past_before : t.past) : '';
  result(report, say.fill(same ? t.before_car : t.your_car, { TIME: time(at) }), { earlier: old?.at < at ? old : undefined, past });
  keeping();
  const fields = fieldsOf($('lacks').hidden ? 'works' : 'partly', '', device, { version });
  $('tell-how').href = say.formAddress(FORM, fields).address;
  $('tell-sent').replaceChildren(listed(fields));
  $('tell-see').open = false;
}
/** Without a code there is nothing to compare after a repair, and one result from before it is enough. */
const canKeep = own => { try { return !before() && say.plainWords(own.report, t).codes.length > 0; } catch { return false; } };
/** The button that keeps the result on the screen for the time after the repair, or that it is kept, and what becomes of it otherwise. */
function keeping() {
  const old = before(), same = old?.at === mine.at, offer = canKeep(mine);
  $('keep').hidden = !same && !offer;
  $('keep-title').hidden = $('keep-it').hidden = $('keep-text').hidden = same;
  $('keep-status').textContent = same ? t.keep_done : '';
  $('stays').textContent = same || offer || kept()?.at !== mine.at ? '' : old ? t.stays_both : t.stays;
  $('past-again').textContent = $('past-again').dataset[old ? 'compare' : 'again'];
}
/**
 * Before a reading, which takes the place of the last one. When that is older than an hour and has a code, somebody may have come back after a
 * repair with the tab still open, and then there would be nothing to compare. False when it shall be kept, and this browser does not keep anything.
 */
function askToKeep() {
  const last = kept();
  return !last || Date.now() - last.at < 3_600_000 || !canKeep(last) || !confirm(t.keep_ask) || keepBefore(last);
}
/**
 * Deletes a result wherever it is: in this tab and, if it was kept for the time after a repair, in the browser. Then its owner is asked first,
 * because after the repair it cannot be read again. When another one is on the screen, that one stays, and the page does not move.
 */
function forget(at) {
  const old = before(), isOld = old !== null && old.at === at;
  if (isOld && !confirm(t.before_sure)) return;
  if (isOld) keepBefore(null);
  if (kept()?.at === at) keep(null);
  const text = isOld ? t.before_deleted : before() ? t.deleted_one : t.deleted, shown = !$('result').hidden;
  if (shown && mine.at !== at) {
    drawn.earlier = undefined;
    values();
    keeping();
    tell('since-status', text);
    return $('since-status').focus({ preventScroll: true });
  }
  if (shown) { clear(); history.replaceState(null, '', HERE); }
  start();
  const place = isOld ? 'before' : 'kept';
  $(place).hidden = false;
  tell(`${place}-text`, text);
  $('own-start').focus();
}

// The address says which practice car is shown (#cleared), so "back", "load again" and a link from another page work.
const HERE = location.pathname + location.search;
function follow() {
  const id = obd.MOCK_SCENARIOS.find(car => `#${car}` === location.hash), repaired = REPAIRED[location.hash], last = kept(), old = before();
  leave();
  if (id) return practise(new obd.MockTransport(id), $(`${id}-name`).textContent, $(`${id}-learn`).textContent);
  if (repaired) return practise(new obd.MockTransport(repaired.car), repaired.name, repaired.learn, repaired.days);
  if (location.hash === PREPARE && choices.length) return prepare();
  if (location.hash === RESULT && last) {
    try { return ownResult(last); } catch { keep(null); } // a page from before a deployment has kept it in another form
  }
  if (location.hash === EARLIER && old) {
    try { return ownResult(old); } catch (error) {
      console.error(error);
      start();
      return tell('before-text', t.before_broken); // the button that deletes it stays
    }
  }
  start();
  chosen?.focus();
}
// Three practice cars are one car: with its code, right after the repair, and some days later, when its tests are finished.
const REPAIRED = {
  '#after-the-repair': { car: 'cleared', name: t.after_car, learn: t.after_learn, days: 4 },
  '#days-after-the-repair': { car: 'healthy', name: t.later_car, learn: t.later_learn, days: 14 },
};
const NEXT = { '#catalyst': { to: '#after-the-repair', text: t.next_after }, '#after-the-repair': { to: '#days-after-the-repair', text: t.next_later } };
const go = address => { history.pushState(null, '', address); follow(); };
const on = (id, work) => $(id).addEventListener('click', work);

/** Copies a text and says so. A browser can refuse, and inside an app there may be no clipboard at all: then `instead` says what to do. */
async function copy(text, id, done, instead) {
  try { await navigator.clipboard.writeText(text); } catch { return tell(id, instead()); }
  tell(id, done);
}
/** A file for the downloads of the browser. */
function save(name, text, id) {
  const link = make('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })), download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  tell(id, say.fill(t.saved, { NAME: name }));
}

// The second tap of somebody who taps twice must not press what has come to that place meanwhile. What a label passes on to its choice is no
// second tap.
let tap = {};
addEventListener('click', event => {
  const { timeStamp: at, clientX: x, clientY: y, target } = event;
  if (tap.label?.control === target) return;
  const twice = event.detail && at - tap.at < 500 && Math.hypot(x - tap.x, y - tap.y) < 30;
  tap = { at, x, y, label: target.closest('label') };
  if (twice) { event.preventDefault(); event.stopPropagation(); }
}, true);

try {
  [obd, say] = await Promise.all([import(reader.dataset.code), import(core)]);
  // Where nothing was read there is no list of what is sent, so this link takes along only what is the same for everybody.
  $('tell-nothing').href = say.formAddress(FORM, fieldsOf(undefined, '', {}, { system: '' })).address;
  for (const button of all('[data-car]')) {
    button.disabled = false;
    button.addEventListener('click', () => { chosen = button; go(`#${button.dataset.car}`); });
  }
  $('own-start').disabled = false;
  on('own-start', () => { chosen = $('own-start'); safe = -Infinity; suspect = null; aim = readOwn; go(PREPARE); });
  on('signs-yes', () => prepare('danger', 'danger-title'));
  on('danger-back', () => prepare('question'));
  on('signs-no', () => { // every way to a reading comes through here
    if (!askToKeep()) { alert(t.before_not_kept); return go(RESULT); }
    safe = Date.now();
    prepare('ready', 'ready-title');
  });
  on('connect', () => connect(readOwn));
  on('find-out', () => connect(checkOwn, true));
  on('why', () => { aim = checkOwn; go(PREPARE); }); // the page has just said to unplug the adapter: the four steps again
  on('check-again', () => connect(checkOwn, true));
  on('other', () => { suspect = null; aim = checkOwn; prepare(); }); // a borrowed one: without this, the one of before would be asked again
  on('read-now', () => { if (checked.found !== 'no_adapter') return connect(readOwn, true); aim = readOwn; prepare(); }); // perhaps it is another device, or another kind
  on('stop', stop);
  for (const id of ['again', 'past-again']) on(id, () => { aim = readOwn; go(PREPARE); });
  on('kept-show', () => go(RESULT));
  on('delete', () => forget(mine.at));
  on('kept-delete', () => forget(kept()?.at));
  on('before-drop', () => forget(before()?.at));
  on('since-drop', () => forget(drawn.earlier.at));
  on('keep-it', () => {
    if (!before() && !keepBefore(mine)) return tell('keep-status', t.before_not_kept); // what another tab has kept meanwhile stays
    keeping();
    tell('keep-status', $('keep-status').textContent);
    $('keep-status').focus({ preventScroll: true }); // the button is gone
  });
  // The same browser in another tab has kept a result, or deleted it.
  addEventListener('storage', ({ key }) => {
    if (key !== null && key !== BEFORE) return;
    if (!$('start').hidden) return boxes();
    if ($('result').hidden || drawn.practice) return;
    if (drawn.earlier && !before()) { drawn.earlier = undefined; values(); }
    keeping();
  });
  on('before-show', () => go(EARLIER));
  on('next-car', () => go(NEXT[location.hash].to));
  on('another', () => { leave(); history.pushState(null, '', HERE); start('cars-title'); });
  on('copy', () => copy($('copied').value, 'copy-status', t.copied, () => {
    const field = $('copied');
    $('copy-see').open = true;
    field.focus();
    field.setSelectionRange(0, field.value.length);
    return t.not_copied;
  }));
  on('copy-address', () => copy($('page-address').textContent, 'address-status', t.address_copied, () => t.address_not_copied));
  on('table-copy', () => copy(checked.table, 'table-status', t.table_copied, () => { getSelection().selectAllChildren($('sent')); return t.table_selected; }));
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
  if ($('units-switch')) on('units-switch', otherUnits);
  on('save', () => save(`${pass.name}.txt`, say.forFile(pass.text), 'pass-status'));
  on('record-save', () => save(checked.name, checked.record, 'record-status'));
  addEventListener('popstate', follow);
  addEventListener('pagehide', () => { if (running) stop(); });
  // On paper nothing is folded. The title of the page is the name of a PDF, and stands on the edge of each sheet.
  let folded = [];
  const { title } = document;
  addEventListener('beforeprint', () => { folded = all('#report details:not([open]), #since details:not([open])'); for (const part of folded) part.open = true; if (!$('result').hidden) document.title = pass.name; });
  addEventListener('afterprint', () => { for (const part of folded) part.open = false; document.title = title; });
  if (location.hash) follow(); else start();
} catch (error) {
  // The files of an older page are gone after a new deployment, the connection broke, or the browser does not understand them.
  console.error(error);
  trouble(t.not_loaded);
  for (const node of [...all('.go'), $('own'), $('cars')]) node.hidden = true;
}
