/**
 * What the browser tests of the page that reads a car have in common (reader-browser.mjs: practice cars, reader-own-browser.mjs: a real one,
 * reader-check-browser.mjs: is it the adapter or the car?). They run on a real Jekyll build: node tests/reader-browser.mjs _site
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
export const root = resolve(process.argv[2] || '_site');
// The made-up adapter of obd2-mcp is not on the site. Only this server has it, beside the pages.
const madeUp = new URL('./fixtures/obd2/web-fakes.mjs', import.meta.url);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://local').pathname).replace(/^\/automotive-ai-skills\//, ''), path = resolve(root, name);
    if (name === 'made-up.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(await readFile(madeUp)); return; }
    if (!path.startsWith(root + '/')) { res.writeHead(403).end(); return; }
    res.writeHead(200, { 'Content-Type': `${types[extname(path)] || 'application/octet-stream'}; charset=utf-8` }).end(await readFile(path));
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
await mkdir('browser-artifacts', { recursive: true });
export const base = `http://127.0.0.1:${server.address().port}/automotive-ai-skills/`;
export const address = lang => `${base}tools/obd2-reader${lang === 'ja' ? '.ja' : ''}.html`;
const browser = await chromium.launch({ headless: true });
export const close = async () => { await browser.close(); server.close(); };

/**
 * A phone with the page. `asked` holds every address that the page asks for, `errors` every fault of the scripts. `serial: false` is a
 * browser that cannot reach an adapter, as on every iPhone and inside apps such as LINE.
 */
export async function visit(lang, { hash = '', prepare, serial = true, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'], ...options });
  const page = await context.newPage(), asked = [], errors = [];
  page.on('request', request => asked.push(request.url()));
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', line => line.type() === 'error' && errors.push(line.text()));
  if (!serial) await page.addInitScript(() => { delete Navigator.prototype.serial; });
  await prepare?.(page);
  await page.goto(address(lang) + hash);
  return { context, page, asked, errors, start: page.locator('.go [data-car]'), result: page.locator('#result') };
}
export const ready = page => page.locator('.go [data-car]:enabled').waitFor();
export const shown = (page, id) => page.locator(`#${id}`).waitFor({ state: 'visible', timeout: 8000 });
export const focused = page => page.evaluate(() => document.activeElement.id || document.activeElement.dataset.car);
export const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
export const plain = text => text.replace(/\s+/g, ' ').trim();
/** A tap of its own. The page takes two taps at one place within half a second for one, so this finger was elsewhere in between. */
export const press = async (page, target) => { await page.touchscreen.tap(1, 1); await (typeof target === 'string' ? page.locator(target) : target).tap(); };
/** Where a link to the form for real adapters and cars leads, and what it fills in there. */
export const form = async (page, link = '#form') => { const to = new URL(await page.locator(link).getAttribute('href')); return { place: to.origin + to.pathname, ...Object.fromEntries(to.searchParams) }; };
/** Everything that a screen reader is given to read out. */
export const listen = page => page.evaluate(() => {
  const node = document.getElementById('status');
  window.ears?.disconnect(); // one listener, also after the second call
  window.heard = [];
  window.ears = new MutationObserver(() => node.textContent && heard.push(node.textContent));
  ears.observe(node, { childList: true, characterData: true, subtree: true });
});
export const heard = page => page.evaluate(() => window.heard);
/** Buttons and the like that are too small for a finger in a glove. */
export const small = page => page.locator('main button:visible, main a.btn:visible, main summary:visible').evaluateAll(list => list.filter(node => node.getBoundingClientRect().height < (node.matches('summary') ? 44 : 48)).map(node => node.textContent.trim()));
/** The contrast of small text against what is behind it: WCAG AA needs 4.5. */
export const contrast = (page, selector) => page.locator(selector).first().evaluate(node => {
  let behind = node;
  while (behind.parentElement && getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)') behind = behind.parentElement;
  const light = color => color.match(/[\d.]+/g).slice(0, 3).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [high, low] = [getComputedStyle(node).color, getComputedStyle(behind).backgroundColor].map(light).sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
});
/** Whether the page fits at 200 %, which leaves 180 px of a phone, also with a font that is wider than ours. Everything is unfolded. */
export async function fitsAtLarge(page, assert, name) {
  await page.locator('main details').evaluateAll(list => list.forEach(node => { node.open = true; }));
  assert.ok(await fits(page), `${name} at 200 %`);
  const wide = await page.addStyleTag({ content: '* { font-family: "DejaVu Sans", Verdana, sans-serif !important; }' });
  assert.ok(await fits(page), `${name} at 200 % with a wide font`);
  await wide.evaluate(node => node.remove());
}

// ---------- Somebody's own car ----------

/**
 * The dialogs of the browser, for a serial port (a cable, or Bluetooth after pairing) and for a Bluetooth LE device. Both give the adapter that
 * plug() has put behind them, but only right after a tap, like the real ones. The page may have a port that was chosen there again, until it is
 * unplugged. `without`: an interface that this browser does not have. And the phone can send texts: `sent` has them, `refuse` is the error that
 * comes instead, `cannot` a phone that does not take such a text.
 */
export const dialog = (page, without) => page.addInitScript(without => {
  window.sent = [];
  Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: () => !window.cannot });
  Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: async data => { if (window.refuse) throw new DOMException('no', window.refuse); sent.push(data); } });
  window.dialogs = 0;
  window.locks = [];
  const chosen = [];
  window.asked = []; // what the page wants to see in the list of Bluetooth LE devices
  const ask = async () => {
    if (!navigator.userActivation.isActive) throw new DOMException('Must be handling a user gesture to show a permission request.', 'SecurityError');
    window.dialogs += 1;
    const device = await window.choose();
    chosen.push(device);
    return device;
  };
  const interfaces = { serial: { requestPort: ask, getPorts: async () => chosen.filter(port => port.open && !port.gone) }, bluetooth: { requestDevice: async options => { asked.push(options); return ask(); } } };
  for (const [name, value] of Object.entries(interfaces)) if (name === without) delete Navigator.prototype[name]; else Object.defineProperty(Navigator.prototype, name, { configurable: true, value });
  Object.defineProperty(Navigator.prototype, 'wakeLock', { configurable: true, value: { request: async () => { const lock = { on: true, release: async () => { lock.on = false; } }; locks.push(lock); return lock; } } });
}, without);
/**
 * An adapter in a car: a port, or for the way "near" a Bluetooth LE device. `says` changes the answers to some requests: a text, null for silence, the time in ms that the first answer takes, or both:
 * [ms, text]. A test can change it later: window.says. `choosing` and `closing`: how long somebody looks at the dialog, and how long the adapter
 * takes until it is free again.
 */
export const plug = (page, { way, car = 'catalyst', says = {}, choosing = 0, closing = 0, ...port } = {}) => page.evaluate(async ([way, car, says, choosing, closing, port]) => {
  const { FakeBluetoothDevice, FakeSerialPort } = await import(new URL('../made-up.js', location.href)), { MockTransport } = await import(document.getElementById('reader').dataset.code);
  const own = new MockTransport(car), wait = ms => new Promise(done => setTimeout(done, ms));
  window.says = says;
  window.port = new (way === 'near' ? FakeBluetoothDevice : FakeSerialPort)({ piece: 7, ...port, answer: async command => {
    const start = Object.keys(says).find(start => command.startsWith(start));
    let change = says[start];
    if (typeof change === 'number') { delete says[start]; await wait(change); }
    if (Array.isArray(change)) { await wait(change[0]); change = change[1]; }
    return change === null || typeof change === 'string' ? change : own.sendRaw(command);
  } });
  const { close } = window.port;
  if (closing) window.port.close = async () => { await wait(closing); return close.call(window.port); };
  window.choose = async () => { if (choosing) await wait(choosing); return window.port; };
}, [way, car, says, choosing, closing, port]);
/** What obd2-mcp says about an error, in the language of the page. */
export const nextStep = (page, error, connection = '') => page.evaluate(async ([error, connection]) => (await import(document.getElementById('reader').dataset.code)).nextStep(error, connection, { lang: document.documentElement.lang, where: 'page' }), [error, connection]);
/** `opened`: the speeds at which a port was opened, or how often a Bluetooth LE device was connected. */
export const adapter = page => page.evaluate(() => { const { sent, opened, connects, state, gatt } = window.port; return { sent, opened: opened ?? connects, state: state ?? (gatt.connected ? 'open' : 'closed') }; });
export const text = (page, id) => page.locator(`#${id}`).textContent();
export const visible = (page, id) => page.locator(`#${id}`).isVisible();
export const kept = page => page.evaluate(() => [sessionStorage.length, localStorage.length, document.cookie]);
export const choose = (page, way) => press(page, `#way-${way}`);
/**
 * From the start, or from a result, to the button that opens the dialog, with the kind of adapter chosen. The question comes first, every time: the
 * car may have been driven meanwhile.
 */
export async function comeToTheButton(page, from = '#own-start', way = 'paired') {
  await press(page, from);
  assert.deepEqual([await visible(page, 'question'), await visible(page, 'connect')], [true, false], 'first the question');
  await press(page, '#signs-no');
  await shown(page, 'connect');
  await choose(page, way);
}
/** Nothing of a result: neither of a practice car nor of the car before. */
export async function noValues(page, name) {
  assert.equal(await visible(page, 'result'), false, name);
  assert.deepEqual([await text(page, 'report'), await page.locator('#copied').inputValue()], ['', ''], name);
}
