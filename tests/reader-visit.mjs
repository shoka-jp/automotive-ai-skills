/**
 * What the two browser tests of the page that reads a car have in common (reader-browser.mjs: practice cars, reader-own-browser.mjs: a real
 * one). They run on a real Jekyll build: node tests/reader-browser.mjs _site
 */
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
