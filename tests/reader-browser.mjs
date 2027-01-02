/**
 * The page that reads a car (tools/obd2-reader*.html) with its practice cars, in a real Jekyll build: node tests/reader-browser.mjs _site
 * tests/brief-browser.mjs starts this file, reader-own-browser.mjs and reader-check-browser.mjs at its end, so one job of CI runs them all. What
 * the page says is tested in obd2-reader.test.js.
 */
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { address, base, close, contrast, fits, fitsAtLarge, focused, heard, listen, plain, press, ready, root, shown, small, visit } from './reader-visit.mjs';

const begun = Date.now();
// The sentences that keep somebody from harm or from a wrong conclusion stand here in full.
const texts = {
  en: { mark: 'Practice data. This is not your car.', short: 'Practice', start: 'Read a practice car', another: 'Read another practice car', copy: 'Copy the text to ask an AI',
    unseen: 'It has not looked at brakes, airbags, tires or steering.', proof: 'No code does not mean no fault.', gap: 'The connection broke. Only 3 of 5 parts were read; the others are not “all right”.',
    simulated: '> **Simulated data.** No real car was connected;', unread: 'Not read',
    us: 'Show US units (°F, mph, miles, psi)', metric: 'Show metric units (°C, km/h, km, kPa)', nowUs: 'The values are now in °F, mph, miles and psi.', nowMetric: 'The values are now in °C, km/h, km and kPa.',
    steps: ['1 of 5: trouble codes', '2 of 5: codes that stay after clearing', '3 of 5: the moment the code was stored', "4 of 5: values right now", "5 of 5: the car's own self-tests"] },
  ja: { mark: '練習用のデータです。あなたの車ではありません。', short: '練習用', start: '練習用の車で試す', another: '別の練習用の車で試す', copy: 'AIに聞く文章をコピー',
    unseen: 'ブレーキ、エアバッグ、タイヤ、ハンドルは見ていません。', proof: 'コードがなくても、故障がないとは言えません。', gap: '途中で接続が切れました。5つのうち3つしか読めていません。読めなかった所は「異常なし」ではありません。',
    simulated: '> **模擬データです。** 実車には接続しておらず、', unread: '読み取れず',
    steps: ['5つのうち1つ目：故障コード', '5つのうち2つ目：消しても残るコード', '5つのうち3つ目：コードが出たときの様子', '5つのうち4つ目：今の値', '5つのうち5つ目：車が自分でする検査'] },
};
// What stands below the statements for each practice car: a danger first, then a line for the code, which opens.
const meanings = { catalyst: ['first', 'P0420'], cleared: ['first', 'P0420'], healthy: [], misfire: ['first', 'P0301'], evap: ['first', 'P0456'], diesel: ['first', 'P2463'], lean: ['first', 'P0171'], partial: ['first', 'P0128'] };
const lights = { catalyst: true, cleared: false, healthy: false, misfire: true, evap: true, diesel: true, lean: true, partial: true };

/** Reads a practice car whose connection breaks at a request, through the same function as the buttons. */
const broken = (page, car, request) => page.evaluate(async ([car, request]) => {
  const { practise } = await import(document.querySelector('script[type=module]').src), { MockTransport } = await import(document.getElementById('reader').dataset.code);
  const transport = new MockTransport(car), { sendRaw } = transport;
  let lost = false;
  transport.sendRaw = command => ((lost ||= command.startsWith(request)) ? Promise.reject(new Error('Serial adapter connection closed: The device has been lost')) : sendRaw.call(transport, command));
  await practise(transport, 'broken');
}, [car, request]);

try {
  for (const lang of ['ja', 'en']) {
    const t = texts[lang];
    { // A whole visit: the first screen, all practice cars, copying. Nothing is asked of another host, sent or kept.
      const { context, page, asked, errors, start, result } = await visit(lang);
      await ready(page);
      await page.screenshot({ path: `browser-artifacts/reader-start-${lang}.png` });
      // The first screen of a small phone: what this is, and both buttons. Without a scroll, everybody reaches a practice car. Where a
      // computer has only wide fonts, the last note may need one line more.
      for (const [selector, end] of [['h1', 640], ['#own-start', 640], ['#own-start-note', 640], ['.go [data-car]', 640], ['#start-note', 640 + 22]]) {
        const { y, height } = await page.locator(selector).boundingBox();
        assert.ok(y + height <= end, `${lang}: ${selector} ends at ${y + height} px`);
      }
      assert.ok(await fits(page));
      const { version, commit } = JSON.parse(await readFile(new URL('../_data/obd2_mcp.json', import.meta.url), 'utf8')), source = page.locator('.foot a').first();
      assert.equal(await source.getAttribute('href'), `https://github.com/shoka-jp/obd2-mcp/tree/${commit}`);
      for (const part of [version, commit.slice(0, 7)]) assert.ok((await source.textContent()).includes(part), part);
      // Every button has a name, and whatever one presses is large enough for a finger in a glove.
      const cars = await page.locator('.cars li').evaluateAll(list => list.map(li => ({ id: li.id, name: li.querySelector('strong').textContent, lit: Boolean(li.querySelector('.lit')), learn: document.getElementById(li.querySelector('button').getAttribute('aria-describedby')).textContent })));
      assert.deepEqual(Object.fromEntries(cars.map(({ id, lit }) => [id, lit])), lights);
      for (const name of [t.start, ...cars.map(car => car.name)]) assert.equal(await page.getByRole('button', { name, exact: true }).count(), 1, name);
      assert.deepEqual(await small(page), []);
      await listen(page);
      assert.equal(await page.getByRole('status').getAttribute('id'), 'status', 'what a screen reader reads out by itself');
      await press(page, start);
      await shown(page, 'result');
      assert.deepEqual(await heard(page), t.steps, 'each part is announced once');
      assert.equal(await focused(page), 'result-title');
      await page.screenshot({ path: `browser-artifacts/reader-result-${lang}.png` });
      // The mark comes first, then the three statements and the danger that this code can go with, all on the first screen of the result. What
      // the code means and the same car after the repair are one swipe further, and the button to copy ends within one and a half screens.
      await page.locator('#meanings details').waitFor(); // the explanations are fetched, and come a little later
      const at = await page.locator('#result-title, #mark, #said, #meanings .first, #meanings details, #next-car, #copy').evaluateAll(list => list.map(node => { const { top, bottom } = node.getBoundingClientRect(); return [node.id || node.className, Math.round(top), Math.round(bottom)]; }));
      assert.deepEqual(at.map(([id]) => id), ['result-title', 'mark', 'said', 'first', 'code', 'next-car', 'copy']);
      assert.ok(at.every(([id, top, bottom], i) => top >= (i ? at[i - 1][2] : 0) && (i > 3 ? bottom <= 640 + (id === 'copy' ? 320 : 280) : top <= 640 - 60 && (i === 3 || bottom <= 640))), `${lang}: ${JSON.stringify(at)}`);
      // The explanation opens, says that it is no result of this reading, and leads to all others. It is on no paper and in no text to pass on.
      const card = page.locator('#meanings details');
      assert.deepEqual([await card.count(), await card.evaluate(node => node.open), await card.locator('.numbers').textContent()], [1, false, 'P0420']);
      await press(page, '#meanings summary');
      assert.ok(await card.getByRole('heading').count() >= 5 && await card.locator('a:not(.counter a)').getAttribute('href') === new URL(address(lang)).pathname.replace('obd2-reader', 'trouble-codes'));
      assert.ok(await fits(page));
      assert.deepEqual(await small(page), []);
      await page.emulateMedia({ media: 'print' });
      for (const id of ['#meanings', '#soon']) assert.equal(await page.locator(id).isVisible(), false, `${id}: no advice to the owner on the paper for the workshop`);
      await page.emulateMedia({ media: 'screen' });
      await press(page, '#meanings summary');
      assert.equal(await page.locator('#mark').textContent(), t.mark);
      assert.deepEqual(await small(page), []);
      for (const own of ['#now', '#moving', '#own-actions']) assert.equal(await page.locator(own).isVisible(), false, `${own} is for a real car`);
      // The whole report stands below, in cards with the mark, the long ones folded. Tables stay tables.
      const copied = await page.locator('#copied').inputValue(), report = copied.slice(copied.indexOf('\n# ')).trim();
      const cards = page.locator('#report details');
      assert.deepEqual(await cards.evaluateAll(list => list.map(card => card.open)), [true, false, false, true]);
      assert.deepEqual(await page.locator('#report .tag').allTextContents(), Array(5).fill(t.short));
      await press(page, cards.nth(2).locator('summary'));
      assert.equal(await cards.nth(2).evaluate(card => card.open), true);
      assert.ok(await cards.nth(2).getByRole('rowheader').count() >= 10, 'a table names its rows');
      assert.equal(await cards.nth(2).getByRole('columnheader').count(), 2);
      assert.ok(report.includes(t.simulated), 'the report has the language of the page and says itself that no real car was read');
      const lines = report.split('\n').filter(line => line.trim() && !/^(?:---|\|[-|]+)$/.test(line)).map(line => plain(line.replace(/^(?:#+ |> |\s*- )/, '').replaceAll('**', '').replaceAll('|', ' ')));
      const written = plain(await page.locator('#report').evaluate(node => { const copy = node.cloneNode(true); copy.querySelectorAll('.tag').forEach(tag => tag.remove()); copy.querySelectorAll('*').forEach(inner => inner.append(' ')); return copy.textContent; }));
      let from = 0;
      for (const line of lines) { const found = written.replaceAll(' ', '').indexOf(line.replaceAll(' ', ''), from); assert.ok(found >= 0, `not in the cards, or not in this order: ${line}`); from = found; }
      // One button copies the marks, the question and the report.
      await press(page, page.getByRole('button', { name: t.copy, exact: true }));
      await page.waitForFunction(() => document.getElementById('copy-status').textContent);
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), copied);
      assert.ok(copied.startsWith(`${t.mark}\n\n`) && copied.includes('P0420'));
      assert.equal(await page.locator('#copy-see').evaluate(node => node.open), false);
      // For a workshop or to keep: this browser cannot send, so there is no button for it. The file has the mark in it and in its name, not the
      // question for an AI, and Windows can read it.
      assert.deepEqual(await page.locator('#pass button').evaluateAll(list => list.filter(node => node.getClientRects().length).map(node => node.id)), ['print', 'save']);
      await page.evaluate(() => { const { revokeObjectURL } = URL; window.released = []; URL.revokeObjectURL = url => { released.push(url); revokeObjectURL.call(URL, url); }; });
      const saving = page.waitForEvent('download');
      await press(page, '#save');
      const file = await saving, name = file.suggestedFilename(), bytes = await readFile(await file.path()), saved = bytes.toString('utf8');
      assert.match(name, /^car-reading-practice-\d{4}-\d\d-\d\d-\d{4}\.txt$/);
      assert.ok((await page.locator('#pass-status').textContent()).includes(name));
      assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
      assert.ok(saved.startsWith(`\ufeff${t.mark}\r\n`) && !/[^\r]\n/.test(saved) && !saved.includes(copied.split('\n')[2]), saved.slice(0, 200));
      assert.ok(saved.replaceAll('\r\n', '\n').includes(report) && saved.trimEnd().endsWith(new URL(address(lang)).pathname), 'the whole report, and where it was read');
      await page.waitForFunction(() => released.length === 1); // the address of the file is given back
      // One button prints. The name of a PDF, which stands on the edge of every sheet, says "practice", too.
      await page.evaluate(() => addEventListener('beforeprint', () => { window.printed = [document.title, document.querySelectorAll('#report details:not([open])').length]; }));
      const title = await page.title();
      await press(page, '#print');
      assert.deepEqual([await page.evaluate(() => printed), await page.title()], [[name.replace('.txt', ''), 0], title]);
      // Readers in the United States get °F and miles with one button, on the screen and in what they copy, save or send. The Japanese page
      // has no such button. What was unfolded stays so, and the choice holds for the next car, but is kept nowhere.
      const metricUnits = /°C|km\/h|\d ?km\b|kPa/, onScreen = () => page.locator('#report').textContent();
      if (lang === 'ja') assert.equal(await page.locator('#units').count(), 0);
      else {
        const open = await cards.evaluateAll(list => list.map(card => card.open));
        assert.ok(metricUnits.test(copied) && metricUnits.test(await onScreen()) && !/°F|mph/.test(copied));
        await press(page, page.getByRole('button', { name: t.us, exact: true }));
        const inUs = await page.locator('#copied').inputValue();
        for (const text of [inUs, await onScreen()]) assert.ok(/\d°F/.test(text) && /\d mph/.test(text) && !metricUnits.test(text), text.slice(0, 400));
        assert.ok(inUs.startsWith(`${t.mark}\n\n`) && inUs.includes('P0420') && inUs.split('\n').length === copied.split('\n').length, 'only the values change');
        assert.deepEqual(await cards.evaluateAll(list => list.map(card => card.open)), open);
        assert.deepEqual([await page.locator('#status').textContent(), await page.locator('#copy-status').textContent(), await page.locator('#pass-status').textContent()], [t.nowUs, '', '']);
        assert.deepEqual([await focused(page), await page.locator('#units-switch').textContent()], ['units-switch', t.metric]);
        assert.deepEqual(await small(page), []);
        assert.ok(await fits(page));
        const savingUs = page.waitForEvent('download');
        await press(page, '#save');
        const savedUs = (await readFile(await (await savingUs).path())).toString('utf8');
        assert.ok(/\d mph/.test(savedUs) && !metricUnits.test(savedUs) && savedUs.startsWith(`\ufeff${t.mark}\r\n`), 'the file has the units of the screen');
        await press(page, page.getByRole('button', { name: t.metric, exact: true }));
        assert.deepEqual([await page.locator('#copied').inputValue(), await page.locator('#status').textContent()], [copied, t.nowMetric]);
        await press(page, page.getByRole('button', { name: t.us, exact: true }));
      }
      // Another car: nothing of the one before is left.
      for (const { id, name, lit, learn } of cars) {
        await press(page, page.getByRole('button', { name: t.another, exact: true }));
        assert.equal(await focused(page), 'cars-title');
        assert.equal(await result.isVisible(), false);
        await press(page, page.getByRole('button', { name, exact: true }));
        await shown(page, 'result');
        assert.equal(await page.locator('#result-car').textContent(), name);
        assert.equal(await page.locator('#light').evaluate(node => node.classList.contains('lit')), lit, id);
        const said = await page.locator('#said').textContent();
        for (const sentence of [t.unseen, t.proof]) assert.ok(said.includes(sentence), `${id}: ${sentence}`);
        assert.ok(learn.length > 20 && await page.locator('#learn').isVisible() && (await page.locator('#learn').textContent()).endsWith(learn), `${id}: what this car shows`);
        if (id === 'partial') assert.ok(await page.locator('#report td', { hasText: t.unread }).first().isVisible(), 'a value that was not read is not folded away');
        assert.equal(await page.locator('#gap').isVisible(), false);
        assert.deepEqual(await page.locator('#meanings').evaluate(node => [node.hidden, [...node.children].map(child => (child.open === false ? child.querySelector('.numbers').textContent : child.className))]), [!meanings[id].length, meanings[id]], `${id}: what its code means`);
        // What an inspection accepts is there for every car, closed; the first line in it is about this car.
        assert.deepEqual([await page.locator('#soon').isVisible(), await page.locator('#soon').evaluate(node => node.open), /unfinished|終わっていません/.test(await page.locator('#soon-open').textContent())], [true, false, id !== 'healthy'], `${id}: before an inspection`);
        assert.equal(await page.locator('#copy-status').textContent(), '');
        assert.equal((await page.locator('#copied').inputValue()).includes('P0420'), ['catalyst', 'cleared'].includes(id), id);
        assert.equal(page.url(), `${address(lang)}#${id}`, 'the address holds no code of the car');
        assert.ok(await fits(page), id);
        if (lang === 'en') assert.ok(/\d°F/.test(await onScreen()) && !metricUnits.test(await page.locator('#copied').inputValue()) && await page.locator('#units-switch').textContent() === t.metric, `${id}: still in US units`);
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
      assert.equal(await page.locator('#why').isVisible(), false, 'a practice car has no adapter that could be the reason');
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
      await press(page, start);
      await shown(page, 'result');
      assert.deepEqual([await page.locator('#gap').isVisible(), await page.locator('#trouble').isVisible()], [false, false]);
      // The browser does not let the page copy: the text is selected.
      await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('refused'); }; });
      await press(page, '#copy');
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
    { // The page with the explanations does not come: the result is complete without them.
      const { context, page, start } = await visit(lang, { prepare: page => page.route('**/tools/trouble-codes*', route => route.abort()) });
      await ready(page);
      await press(page, start);
      await shown(page, 'result');
      await page.waitForTimeout(300);
      assert.deepEqual([await page.locator('#meanings').isVisible(), await page.locator('#trouble').isVisible(), await page.locator('#report details').count()], [false, false, 4]);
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
        await press(page, '#reload');
        await start.and(page.locator(':enabled')).waitFor();
        assert.equal(await page.locator('#trouble').isVisible(), false);
      }
      await context.close();
    }
    { // Text at 200 % leaves 180 px of a phone. A font that is wider than ours, dark and forced colours, and a keyboard.
      const { context, page, start } = await visit(lang, { viewport: { width: 180, height: 422 }, colorScheme: 'dark' });
      const everywhere = name => fitsAtLarge(page, assert, name);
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
        for (const selector of ['.lead', '#own-start', '#own-start-note', '.go [data-car]', '#start-note', '#own li', '#own li strong', '.cars strong', '.cars strong + span', '.foot', '.foot a']) assert.ok(await contrast(page, selector) >= 4.5, `${selector}, ${colorScheme}`);
        await press(page, start);
        await shown(page, 'result');
        for (const selector of ['#result-title .small', '#mark', '#said strong', '#said p', '#copy', '#copy-text', 'summary', '#report .small p', '.tag', '.part li', '#report td', '#report tbody th', '#report thead th']) {
          await page.locator('main details').evaluateAll(list => list.forEach(node => { node.open = true; }));
          assert.ok(await contrast(page, selector) >= 4.5, `${selector}, ${colorScheme}: ${await contrast(page, selector)}`);
        }
      }
      // The switch between the themes is a script inside the page. The rules of this page (Content-Security-Policy) let it run.
      const theme = () => page.locator('html').getAttribute('data-theme'), before = await theme();
      await press(page, '.theme-toggle');
      assert.notEqual(await theme(), before);
      await page.emulateMedia({ forcedColors: 'active' });
      for (const selector of ['#copy', '#another', '#mark', '.part', '#said']) assert.ok(await page.locator(selector).first().evaluate(node => parseFloat(getComputedStyle(node).borderTopWidth) > 0 && getComputedStyle(node).borderTopStyle !== 'none'), `${selector} has an edge without colours`);
      await page.emulateMedia({ forcedColors: 'none' });
      await page.goBack();
      await page.waitForFunction(() => document.activeElement.dataset.car === 'catalyst');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.activeElement.id === 'result-title');
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => document.activeElement.matches('#meanings summary')), 'first what the code means');
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => document.activeElement.matches('#next-car button')), 'then the same car after the repair');
      await page.keyboard.press('Tab');
      assert.equal(await focused(page), 'copy');
      await context.close();
    }
    { // Before and after a repair: a button leads from a practice car with its code to the same one right after the repair, and then to some days later.
      const { context, page, asked, errors } = await visit(lang, { hash: '#catalyst' });
      await shown(page, 'next-car');
      const said = JSON.parse(await page.locator('#words').textContent()), line = text => text.replace('LIST', 'P0420'), mains = () => page.locator('#since-said strong').allTextContents();
      assert.deepEqual([await page.locator('#since').isVisible(), await page.locator('#next-car').textContent(), await page.locator('#keep').isVisible()], [false, said.next_after, false], 'of a practice car nothing is kept');
      await press(page, '#next-car button');
      await shown(page, 'since');
      assert.deepEqual([new URL(page.url()).hash, await page.locator('#result-car').textContent()], ['#after-the-repair', said.after_car]);
      assert.deepEqual((await page.locator('#result > :visible').evaluateAll(list => list.map(node => node.id))).slice(0, 4), ['result-title', 'mark', 'since', 'said'], 'before the state of today');
      const { y, height } = await page.locator('#since-said .next').boundingBox();
      assert.ok(y + height <= 640, `the answer and what to do end at ${y + height} px, on the first screen`);
      assert.deepEqual([await mains(), (await page.locator('#since-said .next').textContent()).startsWith(said.since_said.drive), await page.locator('#since-said p').evaluateAll(list => list.map(node => node.className))], [[line(said.since_said.stays)], true, ['', 'next', 'why']]);
      assert.deepEqual([await page.locator('#since-both').isVisible(), await page.locator('#since-drop').isVisible(), await page.locator('#keep').isVisible()], [false, false, false]);
      await page.screenshot({ path: `browser-artifacts/reader-since-${lang}.png` });
      await press(page, '#since-see > summary');
      const rows = () => page.locator('#since-both tbody tr').evaluateAll(list => list.map(row => [...row.cells].map(cell => cell.textContent)));
      const row = async what => (await rows()).find(([name]) => what.test(name))?.slice(1);
      assert.deepEqual([await row(/^Stored codes|^記録された/), await row(/^Driven|走行距離/), await row(/^Catalyst$|^触媒$/)], lang === 'en' ? [['P0420', 'none'], ['5200 km', '12 km'], ['complete', 'not finished']] : [['P0420', 'なし'], ['5200 km', '12 km'], ['完了', '未完了']]);
      assert.deepEqual([await small(page), await fits(page), await page.locator('#since-both details').evaluateAll(list => list.map(node => node.open))], [[], true, [false]], 'only the values of the sensors are folded');
      assert.ok(await contrast(page, '#since-both td') >= 4.5 && await contrast(page, '#since-said .next') >= 4.5);
      await page.locator('#since').screenshot({ path: `browser-artifacts/reader-since-table-${lang}.png` });
      if (lang === 'en') { // miles here, too, and what was opened stays open
        await press(page, '#since-both summary');
        await press(page, '#units-switch');
        assert.deepEqual([await row(/^Driven/), await page.locator('#since-both').isVisible(), await page.locator('#since-both details').evaluateAll(list => list.map(node => node.open))], [['3231.13 mi', '7.46 mi'], true, [true]]);
        assert.ok((await page.locator('#since-said').textContent()).includes('7 miles since the codes were cleared'));
      }
      assert.ok((await page.locator('#copied').inputValue()).includes(said.question_after));
      await press(page, '#next-car button');
      await page.waitForFunction(name => document.getElementById('result-car').textContent === name, said.later_car);
      assert.deepEqual([await mains(), await page.locator('#since-said .lamp svg').count(), await page.locator('#since-see').evaluate(node => node.open)], [[line(said.since_said.good)], 1, false], 'a lamp that is off, and no tick');
      assert.deepEqual([await page.locator('#next-car').isVisible(), await page.locator('#mark').isVisible(), new URL(page.url()).hash], [false, true, '#days-after-the-repair']);
      await page.reload();
      await shown(page, 'since');
      assert.equal(await page.locator('#result-car').textContent(), said.later_car);
      // A workshop may get the paper: the tables are there, the signs can be read, and there is no advice to the owner, nothing to press and no value twice.
      const paper = async () => {
        await page.emulateMedia({ media: 'print' });
        await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
        assert.deepEqual([await page.locator('#since-both table:visible').count(), await page.locator('#since .why:visible').count(), await page.locator('#since button:visible, #since summary:visible, #since .next:visible, #next-car:visible').count()], [2, 1, 0]);
        assert.deepEqual(await page.locator('#result .said .sign').evaluateAll(list => [...new Set(list.map(node => getComputedStyle(node).color))]), ['rgb(0, 0, 0)']);
        await page.emulateMedia({ media: 'screen' });
        await page.evaluate(() => dispatchEvent(new Event('afterprint')));
      };
      await paper();
      await page.goBack();
      await page.waitForFunction(name => document.getElementById('result-car').textContent !== name && !document.getElementById('since').hidden, said.later_car);
      await paper();
      // Every other practice car stands alone, also the used one whose codes somebody has cleared.
      for (const id of ['healthy', 'cleared']) { await page.goto(`${address(lang)}#${id}`); await page.waitForFunction(id => document.getElementById('result-car').textContent === document.getElementById(`${id}-name`).textContent, id); assert.deepEqual([await page.locator('#since').isVisible(), await page.locator('#next-car').isVisible()], [false, false], id); }
      assert.deepEqual([await page.evaluate(() => [sessionStorage.length, localStorage.length]), asked.filter(url => !url.startsWith(base)), errors], [[0, 0], [], []]);
      assert.ok((await page.locator('#said').textContent()).includes(said.why_stay));
      await page.goto(`${address(lang)}#after-the-repair`);
      await shown(page, 'since');
      await page.setViewportSize({ width: 180, height: 640 });
      await fitsAtLarge(page, assert, 'before and after');
      const [name, was, is] = await page.locator('#since-both tbody tr').first().evaluate(row => [...row.cells].map(cell => { const { top, left } = cell.getBoundingClientRect(); return [Math.round(top), Math.round(left)]; }));
      assert.ok(name[0] < was[0] && was[0] === is[0] && was[1] < is[1], 'large text: the name above, and the two values side by side');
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
      for (const useless of ['.shell-header', '#start', '#copy', '#pass', '#another', '.shell-footer']) assert.equal(await page.locator(useless).isVisible(), false, useless);
      // Every sheet has a card, and so the mark: no card breaks, and the last lines, with the address of the page, stay with the last card.
      const last = page.locator('#report > :last-child');
      assert.ok((await last.innerText()).trim().endsWith(new URL(address(lang)).pathname));
      assert.deepEqual([await last.evaluate(node => getComputedStyle(node).breakBefore), ...await page.locator('#report details').evaluateAll(list => list.map(card => getComputedStyle(card).breakInside))], Array(5).fill('avoid'));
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
    await press(quick.page, quick.start);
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
    await press(page, '#healthy button');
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
} finally { await close(); }
