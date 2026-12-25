/**
 * The page that reads a car (tools/obd2-reader*.html), in a real Jekyll build: node tests/reader-browser.mjs _site
 * tests/brief-browser.mjs starts this file at its end, so one job of CI runs both. What the page says is tested in obd2-reader.test.js.
 */
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = resolve(process.argv[2] || '_site'), begun = Date.now();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  try {
    const path = resolve(root, decodeURIComponent(new URL(req.url, 'http://local').pathname).replace(/^\/automotive-ai-skills\//, ''));
    if (!path.startsWith(root + '/')) { res.writeHead(403).end(); return; }
    res.writeHead(200, { 'Content-Type': `${types[extname(path)] || 'application/octet-stream'}; charset=utf-8` }).end(await readFile(path));
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}/automotive-ai-skills/`, address = lang => `${base}tools/obd2-reader${lang === 'ja' ? '.ja' : ''}.html`;
const browser = await chromium.launch({ headless: true });

// The sentences that keep somebody from harm or from a wrong conclusion stand here in full.
const texts = {
  en: { mark: 'Practice data. This is not your car.', short: 'Practice', start: 'Read a practice car', another: 'Read another practice car', copy: 'Copy the text to ask an AI',
    unseen: 'It has not looked at brakes, airbags, tires or steering.', proof: 'No code does not mean no fault.', gap: 'The connection broke. Only 3 of 5 parts were read; the others are not “all right”.',
    simulated: '> **Simulated data.** No real car was connected;', unread: 'Not read',
    steps: ['1 of 5: trouble codes', '2 of 5: codes that stay after clearing', '3 of 5: the moment the code was stored', "4 of 5: values right now", "5 of 5: the car's own self-tests"] },
  ja: { mark: '練習用のデータです。あなたの車ではありません。', short: '練習用', start: '練習用の車で試す', another: '別の練習用の車で試す', copy: 'AIに聞く文章をコピー',
    unseen: 'ブレーキ、エアバッグ、タイヤ、ハンドルは見ていません。', proof: 'コードがなくても、故障がないとは言えません。', gap: '途中で接続が切れました。5つのうち3つしか読めていません。読めなかった所は「異常なし」ではありません。',
    simulated: '> **模擬データです。** 実車には接続しておらず、', unread: '読み取れず',
    steps: ['5つのうち1つ目：故障コード', '5つのうち2つ目：消しても残るコード', '5つのうち3つ目：コードが出たときの様子', '5つのうち4つ目：今の値', '5つのうち5つ目：車が自分でする検査'] },
};
const lights = { catalyst: true, cleared: false, healthy: false, misfire: true, evap: true, diesel: true, lean: true, partial: true };

/** A phone with the page. `asked` holds every address that the page asks for, `errors` every fault of the scripts. */
async function visit(lang, { hash = '', prepare, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'], ...options });
  const page = await context.newPage(), asked = [], errors = [];
  page.on('request', request => asked.push(request.url()));
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', line => line.type() === 'error' && errors.push(line.text()));
  await prepare?.(page);
  await page.goto(address(lang) + hash);
  return { context, page, asked, errors, start: page.locator('.go button'), result: page.locator('#result') };
}
const ready = page => page.locator('.go button:enabled').waitFor();
const shown = (page, id) => page.locator(`#${id}`).waitFor({ state: 'visible', timeout: 5000 });
const focused = page => page.evaluate(() => document.activeElement.id || document.activeElement.dataset.car);
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const plain = text => text.replace(/\s+/g, ' ').trim();
/** Everything that a screen reader is given to read out. */
const listen = page => page.evaluate(() => { window.heard = []; const node = document.getElementById('status'); new MutationObserver(() => node.textContent && heard.push(node.textContent)).observe(node, { childList: true, characterData: true, subtree: true }); });
const heard = page => page.evaluate(() => window.heard);
/** Reads a practice car whose connection breaks at a request, through the same function as the buttons. */
const broken = (page, car, request) => page.evaluate(async ([car, request]) => {
  const { read } = await import(document.querySelector('script[type=module]').src), { MockTransport } = await import(document.getElementById('reader').dataset.code);
  const transport = new MockTransport(car), { sendRaw } = transport;
  let lost = false;
  transport.sendRaw = command => ((lost ||= command.startsWith(request)) ? Promise.reject(new Error('Serial adapter connection closed: The device has been lost')) : sendRaw.call(transport, command));
  await read(transport, { name: 'broken', practice: true });
}, [car, request]);
// The contrast of small text against what is behind it: WCAG AA needs 4.5.
const contrast = (page, selector) => page.locator(selector).first().evaluate(node => {
  let behind = node;
  while (behind.parentElement && getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)') behind = behind.parentElement;
  const light = color => color.match(/[\d.]+/g).slice(0, 3).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [high, low] = [getComputedStyle(node).color, getComputedStyle(behind).backgroundColor].map(light).sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
});

try {
  await mkdir('browser-artifacts', { recursive: true });
  for (const lang of ['ja', 'en']) {
    const t = texts[lang];
    { // A whole visit: the first screen, all practice cars, copying. Nothing is asked of another host, sent or kept.
      const { context, page, asked, errors, start, result } = await visit(lang);
      await ready(page);
      await page.screenshot({ path: `browser-artifacts/reader-start-${lang}.png` });
      // The first screen of a small phone: what this is, the button, and where a real car will work. With the fonts of a phone this text
      // ends on it, with a line to spare; a computer that has only wide fonts needs up to three lines more.
      for (const [selector, end] of [['h1', 640], ['.go button', 640], ['#own h2', 640], ['#own p:first-of-type', 640 + 66]]) {
        const { y, height } = await page.locator(selector).boundingBox();
        assert.ok(y + height <= end, `${lang}: ${selector} ends at ${y + height} px`);
      }
      for (const name of ['Android', 'Chrome', 'Edge', 'iPhone']) assert.ok((await page.locator('#own p').first().textContent()).includes(name), name);
      assert.equal(await page.locator('#own button').count(), 0, 'no button for something that does not work yet');
      assert.ok(await fits(page));
      const { version, commit } = JSON.parse(await readFile(new URL('../_data/obd2_mcp.json', import.meta.url), 'utf8')), source = page.locator('.foot a').first();
      assert.equal(await source.getAttribute('href'), `https://github.com/shoka-jp/obd2-mcp/tree/${commit}`);
      for (const part of [version, commit.slice(0, 7)]) assert.ok((await source.textContent()).includes(part), part);
      // Every button has a name, and whatever one presses is large enough for a finger in a glove.
      const cars = await page.locator('.cars li').evaluateAll(list => list.map(li => ({ id: li.id, name: li.querySelector('strong').textContent, lit: Boolean(li.querySelector('.lit')), learn: document.getElementById(li.querySelector('button').getAttribute('aria-describedby')).textContent })));
      assert.deepEqual(Object.fromEntries(cars.map(({ id, lit }) => [id, lit])), lights);
      for (const name of [t.start, ...cars.map(car => car.name)]) assert.equal(await page.getByRole('button', { name, exact: true }).count(), 1, name);
      const small = () => page.locator('main button:visible, main summary:visible').evaluateAll(list => list.filter(node => node.getBoundingClientRect().height < (node.matches('button') ? 48 : 44)).map(node => node.textContent.trim()));
      assert.deepEqual(await small(), []);
      await listen(page);
      assert.equal(await page.getByRole('status').getAttribute('id'), 'status', 'what a screen reader reads out by itself');
      await start.tap();
      await shown(page, 'result');
      assert.deepEqual(await heard(page), t.steps, 'each part is announced once');
      assert.equal(await focused(page), 'result-title');
      await page.screenshot({ path: `browser-artifacts/reader-result-${lang}.png` });
      // The mark comes first, then the three statements, then the button, all on the first screen of the result.
      const at = await page.locator('#result-title, #mark, #said, #copy').evaluateAll(list => list.map(node => { const { top, bottom } = node.getBoundingClientRect(); return [node.id, top, bottom]; }));
      assert.deepEqual(at.map(([id]) => id), ['result-title', 'mark', 'said', 'copy']);
      assert.ok(at.every(([, top, bottom], i) => top >= (i ? at[i - 1][2] : 0) && bottom <= 640), JSON.stringify(at));
      assert.equal(await page.locator('#mark').textContent(), t.mark);
      assert.deepEqual(await small(), []);
      // The whole report stands below, in cards with the mark, the long ones folded. Tables stay tables.
      const copied = await page.locator('#copied').inputValue(), report = copied.slice(copied.indexOf('\n# ')).trim();
      const cards = page.locator('#report details');
      assert.deepEqual(await cards.evaluateAll(list => list.map(card => card.open)), [true, false, false, true]);
      assert.deepEqual(await page.locator('#report .tag').allTextContents(), Array(5).fill(t.short));
      await cards.nth(2).locator('summary').tap();
      assert.equal(await cards.nth(2).evaluate(card => card.open), true);
      assert.ok(await cards.nth(2).getByRole('rowheader').count() >= 10, 'a table names its rows');
      assert.equal(await cards.nth(2).getByRole('columnheader').count(), 2);
      assert.ok(report.includes(t.simulated), 'the report has the language of the page and says itself that no real car was read');
      const lines = report.split('\n').filter(line => line.trim() && !/^(?:---|\|[-|]+)$/.test(line)).map(line => plain(line.replace(/^(?:#+ |> |\s*- )/, '').replaceAll('**', '').replaceAll('|', ' ')));
      const written = plain(await page.locator('#report').evaluate(node => { const copy = node.cloneNode(true); copy.querySelectorAll('.tag').forEach(tag => tag.remove()); copy.querySelectorAll('*').forEach(inner => inner.append(' ')); return copy.textContent; }));
      let from = 0;
      for (const line of lines) { const found = written.replaceAll(' ', '').indexOf(line.replaceAll(' ', ''), from); assert.ok(found >= 0, `not in the cards, or not in this order: ${line}`); from = found; }
      // One button copies the marks, the question and the report.
      await page.getByRole('button', { name: t.copy, exact: true }).tap();
      await page.waitForFunction(() => document.getElementById('copy-status').textContent);
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), copied);
      assert.ok(copied.startsWith(`${t.mark}\n\n`) && copied.includes('P0420'));
      assert.equal(await page.locator('#copy-see').evaluate(node => node.open), false);
      // Another car: nothing of the one before is left.
      for (const { id, name, lit, learn } of cars) {
        await page.getByRole('button', { name: t.another, exact: true }).tap();
        assert.equal(await focused(page), 'cars-title');
        assert.equal(await result.isVisible(), false);
        await page.getByRole('button', { name, exact: true }).tap();
        await shown(page, 'result');
        assert.equal(await page.locator('#result-car').textContent(), name);
        assert.equal(await page.locator('#light').evaluate(node => node.classList.contains('lit')), lit, id);
        const said = await page.locator('#said').textContent();
        for (const sentence of [t.unseen, t.proof]) assert.ok(said.includes(sentence), `${id}: ${sentence}`);
        assert.ok(learn.length > 20 && await page.locator('#learn').isVisible() && (await page.locator('#learn').textContent()).endsWith(learn), `${id}: what this car shows`);
        if (id === 'partial') assert.ok(await page.locator('#report td', { hasText: t.unread }).first().isVisible(), 'a value that was not read is not folded away');
        assert.equal(await page.locator('#gap').isVisible(), false);
        assert.equal(await page.locator('#copy-status').textContent(), '');
        assert.equal((await page.locator('#copied').inputValue()).includes('P0420'), ['catalyst', 'cleared'].includes(id), id);
        assert.equal(page.url(), `${address(lang)}#${id}`, 'the address holds no code of the car');
        assert.ok(await fits(page), id);
      }
      assert.deepEqual(asked.filter(url => !url.startsWith(base)), [], 'no other host is asked');
      assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, '']);
      assert.deepEqual(errors, []);
      // Such a request fails in a test anyway. What counts is that the page's own rules (Content-Security-Policy) refuse it before it is sent.
      assert.equal(await page.evaluate(() => new Promise(done => { addEventListener('securitypolicyviolation', event => done(event.effectiveDirective)); fetch('https://example.com/').catch(() => setTimeout(done, 1000, 'nobody')); })), 'connect-src', 'who refuses other hosts');
      await context.close();
    }
    { // A connection that breaks: what was read stays, and the sentence stands above every value. The next reading has no trace of it.
      const { context, page, errors, start } = await visit(lang);
      await ready(page);
      await broken(page, 'catalyst', '010C'); // the first of the live values
      await shown(page, 'gap');
      assert.equal(await page.locator('#gap').textContent(), t.gap);
      assert.equal(await page.locator('#learn').isVisible(), false);
      const tops = await page.locator('#mark, #gap, #said, #report').evaluateAll(list => list.map(node => node.getBoundingClientRect().top));
      assert.deepEqual(tops, [...tops].sort((a, b) => a - b));
      assert.ok((await page.locator('#copied').inputValue()).startsWith(`${t.mark}\n${t.gap}\n\n`));
      assert.deepEqual(errors, []);
      // Nothing could be read: no result, and no values of the car before.
      await broken(page, 'catalyst', '0101');
      await shown(page, 'trouble');
      assert.equal(await focused(page), 'trouble');
      assert.doesNotMatch(await page.locator('#trouble').textContent(), /Claude|server|port\b/);
      assert.deepEqual([await page.locator('#result').isVisible(), await page.locator('#report').textContent(), await page.locator('#copied').inputValue()], [false, '', '']);
      assert.equal(errors.length, 1, 'the reason is in the console');
      await start.tap();
      await shown(page, 'result');
      assert.deepEqual([await page.locator('#gap').isVisible(), await page.locator('#trouble').isVisible()], [false, false]);
      // The browser does not let the page copy: the text is selected.
      await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('refused'); }; });
      await page.locator('#copy').tap();
      await page.waitForFunction(() => document.activeElement.id === 'copied');
      assert.deepEqual(await page.locator('#copied').evaluate(field => [field.selectionStart, field.selectionEnd === field.value.length, field.value.length > 500]), [0, true, true]);
      assert.ok(await page.locator('#copy-status').textContent());
      await context.close();
    }
    { // Without JavaScript: one sentence, links that help, and nothing that cannot be used.
      const { context, page } = await visit(lang, { javaScriptEnabled: false });
      assert.equal(await page.locator('#trouble').isVisible(), true);
      assert.equal(await page.locator('main button:visible').count(), 0);
      const links = await page.locator('#trouble a').evaluateAll(list => list.map(a => a.getAttribute('href')));
      assert.deepEqual(links, lang === 'ja' ? ['/automotive-ai-skills/tools/obd2-preview.ja.html', '/automotive-ai-skills/cars/README.ja.html'] : ['/automotive-ai-skills/tools/obd2-preview.html', '/automotive-ai-skills/cars/']);
      const { y, height } = await page.locator('#trouble-text').boundingBox();
      assert.ok(y + height <= 640, 'on the first screen');
      // What to do when there is danger, on paper as well.
      for (const media of ['screen', 'print']) { await page.emulateMedia({ media }); assert.ok(await page.locator('#stop-first').isVisible(), media); }
      await page.emulateMedia({ media: 'screen' });
      const help = await page.locator('#stop-first a').getAttribute('href');
      assert.equal(help, `/automotive-ai-skills/docs/car-stopped${lang === 'ja' ? '.ja' : ''}.html`);
      assert.ok(existsSync(resolve(root, help.replace('/automotive-ai-skills/', ''))), help);
      // The sample page works without it, too, and its first button leads here.
      await page.locator('#trouble a').first().click();
      assert.equal(await page.locator('main a.button').first().getAttribute('href'), `/automotive-ai-skills/tools/obd2-reader${lang === 'ja' ? '.ja' : ''}.html`);
      await context.close();
    }
    for (const [file, late] of [['obd2-reader.js', true], ['readings.js', false], ['obd2-reader-core.js', false]]) { // A script does not come.
      const { context, page, start } = await visit(lang, { prepare: page => page.route(`**/${file}*`, route => route.abort()) });
      // When nothing of ours runs, the message comes after ten seconds.
      if (late) assert.deepEqual(await page.evaluate(() => document.getAnimations().map(waiting => { const { delay } = waiting.effect.getTiming(); waiting.finish(); return delay; })), [10_000]);
      await shown(page, 'trouble');
      assert.equal(await page.locator('main [data-car]:enabled:visible').count(), 0, `${file}: no button without a function`);
      if (!late) {
        await page.unroute(`**/${file}*`);
        await page.locator('#reload').tap();
        await start.and(page.locator(':enabled')).waitFor();
        assert.equal(await page.locator('#trouble').isVisible(), false);
      }
      await context.close();
    }
    { // Text at 200 % leaves 180 px of a phone. A font that is wider than ours, dark and forced colours, and a keyboard.
      const { context, page, start } = await visit(lang, { viewport: { width: 180, height: 422 }, colorScheme: 'dark' });
      const everywhere = async name => {
        await page.locator('main details').evaluateAll(list => list.forEach(node => { node.open = true; }));
        assert.ok(await fits(page), `${name} at 200 %`);
        const wide = await page.addStyleTag({ content: '* { font-family: "DejaVu Sans", Verdana, sans-serif !important; }' });
        assert.ok(await fits(page), `${name} at 200 % with a wide font`);
        await wide.evaluate(node => node.remove());
      };
      await ready(page);
      await everywhere('the start');
      for (const car of ['lean', 'partial', 'diesel']) { await page.goto(`${address(lang)}#${car}`); await shown(page, 'result'); await everywhere(car); }
      await broken(page, 'catalyst', '0105');
      await everywhere('a broken connection');
      await page.setViewportSize({ width: 360, height: 640 });
      for (const colorScheme of ['dark', 'light']) {
        await page.emulateMedia({ colorScheme });
        await page.goto(address(lang)); // a new page takes the theme from the system
        await page.reload();
        await ready(page);
        for (const selector of ['.lead', '.go button', '#start-note', '#own p', '.cars strong', '.cars strong + span', '.foot', '.foot a']) assert.ok(await contrast(page, selector) >= 4.5, `${selector}, ${colorScheme}`);
        await start.tap();
        await shown(page, 'result');
        for (const selector of ['#result-title .small', '#mark', '#said strong', '#said p', '#copy', '#copy-text', 'summary', '#report .small p', '.tag', '.part li', '#report td', '#report tbody th', '#report thead th']) {
          await page.locator('main details').evaluateAll(list => list.forEach(node => { node.open = true; }));
          assert.ok(await contrast(page, selector) >= 4.5, `${selector}, ${colorScheme}: ${await contrast(page, selector)}`);
        }
      }
      // The switch between the themes is a script inside the page. The rules of this page (Content-Security-Policy) let it run.
      const theme = () => page.locator('html').getAttribute('data-theme'), before = await theme();
      await page.locator('.theme-toggle').tap();
      assert.notEqual(await theme(), before);
      await page.emulateMedia({ forcedColors: 'active' });
      for (const selector of ['#copy', '#another', '#mark', '.part', '#said']) assert.ok(await page.locator(selector).first().evaluate(node => parseFloat(getComputedStyle(node).borderTopWidth) > 0 && getComputedStyle(node).borderTopStyle !== 'none'), `${selector} has an edge without colours`);
      await page.emulateMedia({ forcedColors: 'none' });
      await page.goBack();
      await page.waitForFunction(() => document.activeElement.dataset.car === 'catalyst');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.activeElement.id === 'result-title');
      await page.keyboard.press('Tab');
      assert.equal(await focused(page), 'copy');
      await context.close();
    }
    { // On paper: every card has the whole mark, because the sheets get separated, and nothing is folded.
      const { context, page } = await visit(lang, { hash: '#misfire' });
      await shown(page, 'result');
      await page.emulateMedia({ media: 'print' });
      await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
      assert.deepEqual(await page.locator('#report details').evaluateAll(list => list.map(card => card.open)), [true, true, true, true]);
      assert.deepEqual(await page.locator('#report .tag').evaluateAll(list => list.map(tag => { const { content } = getComputedStyle(tag, '::after'); return content.startsWith('attr(') ? tag.dataset.mark : JSON.parse(content); })), Array(5).fill(t.mark));
      assert.equal(await page.locator('#mark').isVisible(), true);
      for (const useless of ['.shell-header', '#start', '#copy', '#another', '.shell-footer']) assert.equal(await page.locator(useless).isVisible(), false, useless);
      await page.evaluate(() => dispatchEvent(new Event('afterprint')));
      assert.deepEqual(await page.locator('#report details').evaluateAll(list => list.map(card => card.open)), [true, false, false, true]);
      await context.close();
    }
  }
  { // Time stands still here until the test lets it run. With less motion nobody waits; otherwise two seconds are the most.
    const t = texts.en, prepare = page => page.clock.install({ time: 0 }), stop = page => page.clock.pauseAt(3600_000);
    const quick = await visit('en', { prepare });
    await ready(quick.page);
    await stop(quick.page);
    await quick.start.tap();
    await shown(quick.page, 'result');
    await quick.context.close();
    const { context, page, errors, start, result } = await visit('en', { prepare, reducedMotion: 'no-preference' });
    await ready(page);
    await stop(page);
    await listen(page);
    const first = async () => { await shown(page, 'reading'); await page.waitForFunction(() => document.getElementById('step').textContent); };
    // A second tap at the same place starts nothing twice.
    const { x, y, width, height } = await start.boundingBox();
    await page.touchscreen.tap(x + width / 2, y + height / 2);
    await page.touchscreen.tap(x + width / 2, y + height / 2);
    await first();
    assert.equal(await page.locator('#step').textContent(), t.steps[0]);
    assert.equal(await result.isVisible(), false);
    await page.clock.runFor(1000);
    assert.equal(await result.isVisible(), false, 'one sees which parts are read');
    await page.clock.runFor(1000);
    await shown(page, 'result');
    assert.deepEqual(await heard(page), t.steps);
    // Back leads to the button that was pressed, forward to the result, and so does loading the page again.
    await page.goBack();
    await shown(page, 'start');
    assert.equal(await focused(page), 'catalyst');
    await page.locator('#healthy button').tap();
    await first();
    await page.goBack(); // while the car is being read
    await shown(page, 'start');
    await page.clock.runFor(3000);
    assert.equal(await result.isVisible(), false, 'the result of a reading that was left does not come');
    assert.equal(await focused(page), 'healthy');
    await page.goForward();
    await first();
    await page.clock.runFor(2000);
    await shown(page, 'result');
    assert.equal(await page.locator('#count').textContent(), '0');
    await page.reload();
    await first();
    await page.clock.runFor(2000);
    await shown(page, 'result');
    assert.deepEqual(errors, []);
    await context.close();
  }
  { // A link from another page can lead to one practice car. What is no practice car leads to the start.
    const { context, page } = await visit('ja', { hash: '#cleared' });
    await shown(page, 'result');
    assert.ok((await page.locator('#said').textContent()).includes('消しても残るコードがあります：P0420。'));
    assert.equal(await page.locator('#count').textContent(), '1', 'no nought for a car whose codes were cleared');
    await page.goto(`${address('ja')}#nothing`);
    await page.reload();
    await ready(page);
    assert.equal(await page.locator('#start').isVisible(), true);
    await context.close();
  }
  for (const link of ['tools/obd2-preview.html', 'cars/README.ja.html']) assert.ok(existsSync(resolve(root, link)), link);
  console.log(`OK: the page that reads a car, in ${((Date.now() - begun) / 1000).toFixed(0)} s: practice cars, marks, broken connection, copying, back and reload, no script, 200 %, dark, paper, keyboard.`);
} finally { await browser.close(); server.close(); }
