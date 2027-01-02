/**
 * The page that reads a car (tools/obd2-reader*.html) with somebody's own car, in a real Jekyll build: node tests/reader-own-browser.mjs _site
 * Behind the dialogs of the browser are the made-up adapters of obd2-mcp, a port and a Bluetooth LE device, which refuse whatever real ones
 * refuse. The car in them is one of the simulated ones, but the page takes it for real. A real adapter has not been tried.
 * tests/brief-browser.mjs starts this file at its end.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { adapter, address, base, close, comeToTheButton, contrast, dialog, fits, fitsAtLarge, focused, form, heard, kept, listen, nextStep, noValues, plug, press, ready, root, shown, small, text, visible, visit } from './reader-visit.mjs';

const begun = Date.now();
// The sentences that keep somebody from harm or from a wrong conclusion stand here in full.
const texts = {
  ja: { own: '自分の車で読み取る', unplug: '走る前に、電源を切ってアダプタを抜いてください。', compare: '読み取りのとき、メーターの表示も同じでしたか。', not_here: 'このブラウザーは、アダプタにつながりません。', stopped: /^読み取りを中止したので、結果はありません。/,
    moving: /^読み取りのとき、車が動いていました（時速32 km）。走りながら使わないでください。/, gap: '途中で接続が切れました。5つのうち2つしか読めていません。読めなかった所は「異常なし」ではありません。', lamp: 'ランプの確認のため', deleted: '結果を消しました。' },
  en: { own: 'Read my own car', unplug: 'Before you drive off, switch off and unplug the adapter.', compare: 'Did your dashboard show the same during the reading?', not_here: 'This browser cannot reach an adapter.', stopped: /^You stopped the reading, so there is no result\./,
    moving: /^The car was moving \(32 km\/h\)\. Do not read while you drive\./, gap: 'The connection broke. Only 2 of 5 parts were read; the others are not “all right”.', lamp: 'to test the lamp', deleted: 'The result is deleted.' },
};
// Only settings of the adapter and requests that read. 04 clears the codes, 08 moves parts of the car, 0902 asks for the chassis number.
const HARMLESS = /^(?:AT[A-Z0-9@ ]+|01[0-9A-F]{2}|02[0-9A-F]{4}|03|07|0A)\d?$/;
const OUR_WORDS = /Claude|\b(?:tools?|servers?|terminals?|ports?)\b|サーバー|ターミナル|ツール|(?<![レサ])ポート/i;

/** Our own words when the list was closed: they know which kind of adapter somebody has chosen before, and what the list has shown. */
const notChosen = (page, kind) => page.evaluate(kind => JSON.parse(document.getElementById('words').textContent).not_chosen[kind], kind);

try {
  assert.ok(!existsSync(resolve(root, 'tests')) && !existsSync(resolve(root, 'made-up.js')), 'the made-up adapter is not on the site');
  // Everything by both interfaces, each in one of the two languages: the words of both are compared in obd2-reader.test.js.
  for (const [lang, way] of [['ja', 'paired'], ['en', 'near']]) {
    const t = texts[lang], near = way === 'near', button = (page, from) => comeToTheButton(page, from, way), car = (page, more) => plug(page, { way, ...more });
    { // The whole way: the question, the four steps, one dialog, the result, which stays in this tab until somebody deletes it.
      const { context, page, asked, errors, start } = await visit(lang, { prepare: dialog });
      await ready(page);
      // Whoever taps twice has not answered the question: “none” comes to the place of the first button.
      const own = page.getByRole('button', { name: t.own, exact: true }), first = await own.boundingBox();
      for (let i = 0; i < 2; i++) await page.touchscreen.tap(first.x + first.width * 0.75, first.y + first.height / 2);
      assert.deepEqual([await visible(page, 'question'), await visible(page, 'connect')], [true, false], 'a second tap is no answer');
      await page.goBack();
      await press(page, own);
      assert.equal(await focused(page), 'prepare-title');
      assert.deepEqual([await visible(page, 'question'), await visible(page, 'connect')], [true, false], 'first the question');
      await page.screenshot({ path: `browser-artifacts/reader-question-${lang}.png` });
      const { y, height } = await page.locator('#signs-no').boundingBox();
      assert.ok(y + height <= 640, 'the question and its answers on one screen');
      // Something is wrong: whom to call, and no way to connect.
      await press(page, '#signs-yes');
      assert.equal(await focused(page), 'danger-title');
      assert.deepEqual([await visible(page, 'connect'), await visible(page, 'question')], [false, false]);
      assert.deepEqual(await page.locator('#danger a.btn').evaluateAll(list => list.map(a => a.getAttribute('href'))), ['tel:119', 'tel:110', 'tel:0570008139']);
      assert.deepEqual(await small(page), []);
      await press(page, '#danger-back');
      await press(page, '#signs-no');
      assert.equal(await focused(page), 'ready-title');
      // Nobody knows yet which kind of adapter it is: the browser says so, and no dialog opens.
      await press(page, '#connect');
      assert.deepEqual([await page.evaluate(() => [document.activeElement.name, document.activeElement.validity.valueMissing, dialogs]), await visible(page, 'connect')], [['way', true, 0], true]);
      await page.screenshot({ path: `browser-artifacts/reader-which-${lang}.png` });
      // A wrong tap on "none": one step back, and the way to the numbers is there again.
      await page.goBack();
      await button(page);
      // All four steps, which adapter it is, and that nobody has tried it, stand before the button.
      const order = await page.locator('#ready .said li, #which, #ready .experiment, #connect').evaluateAll(list => list.map(node => node.getBoundingClientRect().top));
      assert.equal(order.length, 7);
      assert.deepEqual(order, [...order].sort((a, b) => a - b));
      assert.deepEqual([await small(page), await visible(page, 'problem')], [[], false]);
      // Two quick taps, and a slow third one: one dialog, one connection.
      await car(page, { choosing: 1200 });
      await page.locator('#connect').scrollIntoViewIfNeeded();
      const { x, y: top } = await page.locator('#connect').boundingBox();
      for (const wait of [0, 0, 700]) { await page.waitForTimeout(wait); await page.touchscreen.tap(x + 40, top + 20); }
      await shown(page, 'result');
      await page.locator('#meanings details').waitFor({ timeout: 3000 }); // with a real car, too, not only after loading the page again
      assert.equal(await page.locator('#meanings .numbers').textContent(), 'P0420');
      assert.equal(await page.evaluate(() => dialogs), 1);
      const { sent, opened, state } = await adapter(page);
      assert.deepEqual([opened, state], [near ? 1 : [38400, 38400], 'closed'], 'the speed, if it has one, then the car, and the adapter is free again');
      for (const command of sent) assert.match(command, HARMLESS);
      assert.deepEqual(await page.evaluate(() => locks.map(lock => lock.on)), [false], 'the screen stayed on, and only so long');
      // Unplug first, then compare with the dashboard, then the three statements. Nothing says that this is practice.
      await page.screenshot({ path: `browser-artifacts/reader-own-${lang}.png` });
      assert.equal(await focused(page), 'result-title');
      const lines = await page.locator('#result > :visible, #now > :visible').evaluateAll(list => list.map(node => [node.id || node.className, node.innerText.trim()]));
      assert.deepEqual(lines.map(([id]) => id).slice(0, 8), ['result-title', 'now', 'unplug', 'light-now', 'keep', 'fits', 'said', 'meanings'], 'the light is on: call before the next drive, and keep the result for after the repair');
      assert.ok(lines[2][1].startsWith(t.unplug) && lines[5][1].startsWith(t.compare), lines.join('\n'));
      const { y: keepTop, height: keepHigh } = await page.locator('#keep-it').boundingBox();
      assert.ok(keepTop + keepHigh <= 640, `after the repair it is too late, so the button ends at ${keepTop + keepHigh} px, on the first screen`);
      assert.deepEqual([await visible(page, 'mark'), await page.locator('#report .tag').count(), await visible(page, 'another'), await visible(page, 'again')], [false, 0, false, true]);
      const report = await page.locator('#copied').inputValue();
      assert.ok(report.includes('P0420') && !/Practice|練習用|made up|架空/.test(report));
      assert.deepEqual(await small(page), []);
      // Whoever tells us how it went comes to the form for real adapters and cars. What the page knows is filled in, and can be seen before.
      const { place, template, ...known } = await form(page, '#tell-how');
      assert.deepEqual([place, template], ['https://github.com/shoka-jp/obd2-mcp/issues/new', 'hardware-report.yml']);
      assert.deepEqual(Object.keys(known), ['result', 'version', 'install', 'os', ...(near ? ['connection'] : [])], 'no values, and no codes');
      assert.match(known.result, /^Worked: /);
      if (near) assert.match(known.connection, /^Bluetooth LE only/);
      assert.deepEqual([await page.locator('#tell-how').getAttribute('target'), await visible(page, 'tell-see'), await visible(page, 'tell-sent')], ['_blank', true, false]);
      await press(page, '#tell-see summary');
      await page.locator('#own-actions').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `browser-artifacts/reader-tell-${lang}.png` });
      const shows = await text(page, 'tell-sent');
      for (const value of Object.values(known)) assert.ok(shows.includes(value), `the page shows ${value}`);
      assert.equal(await page.locator('#tell-sent li').count(), Object.keys(known).length);
      assert.deepEqual([await small(page), await fits(page)], [[], true]);
      // On a phone that can send: two buttons for the workshop. What goes out begins with the time and has neither the question for an AI nor
      // the advice to the owner. Whoever changes their mind in the dialog of the phone sees no error.
      const passing = () => page.locator('#pass button').evaluateAll(list => list.filter(node => node.getClientRects().length).map(node => node.id));
      assert.deepEqual(await passing(), ['share', 'print']);
      await press(page, '#share');
      await page.waitForFunction(() => sent.length);
      const [{ title, text: message }] = await page.evaluate(() => sent);
      assert.ok(title.includes(String(new Date().getFullYear())) && message.startsWith(`${title}\n\n- `) && message.includes('P0420') && message.trimEnd().endsWith(new URL(address(lang)).pathname), message);
      for (const left of [t.unplug, t.compare, report.split('\n')[0]]) assert.ok(!message.includes(left), left);
      await page.evaluate(() => { window.refuse = 'AbortError'; });
      await press(page, '#share');
      await page.waitForTimeout(50);
      assert.deepEqual([await text(page, 'pass-status'), await passing()], ['', ['share', 'print']]);
      // Loading the page again, as after a locked phone: the same result, without a dialog. The address says nothing about the car.
      assert.deepEqual(await kept(page), [1, 0, '']);
      assert.equal(page.url(), `${address(lang)}#my-result`);
      await page.reload();
      await shown(page, 'result');
      assert.equal(await page.locator('#copied').inputValue(), report);
      assert.equal(await page.evaluate(() => dialogs), 0);
      assert.deepEqual(await form(page, '#tell-how'), { place, template, ...known }, 'also which kind of adapter it was');
      // An old result says when it was read, and not when the page was loaded, and names the version that has read it.
      await page.evaluate(() => { const last = JSON.parse(sessionStorage.getItem('obd2-reader')); sessionStorage.setItem('obd2-reader', JSON.stringify({ ...last, at: new Date(2026, 0, 2, 3, 4).getTime(), version: '0.1.0 (0000000)' })); });
      await page.reload();
      await shown(page, 'result');
      assert.match(await text(page, 'result-car'), lang === 'ja' ? /1月2日 3:04/ : /Jan 2, 3:04/);
      assert.equal((await form(page, '#tell-how')).version, '0.1.0 (0000000)');
      await page.goBack();
      await shown(page, 'question'); // a page that was loaded again asks again
      await page.goForward();
      await shown(page, 'result');
      // A practice car has its mark, also after a real one, and the real result is not lost.
      await page.goto(address(lang));
      await shown(page, 'kept');
      assert.ok(!(await text(page, 'kept')).includes('P0420'));
      await ready(page);
      await press(page, start);
      await shown(page, 'result');
      assert.deepEqual([await visible(page, 'mark'), await page.locator('#report .tag').count(), await visible(page, 'now'), await visible(page, 'own-actions')], [true, 5, false, false]);
      await page.goBack();
      await press(page, '#kept-show');
      await shown(page, 'result');
      assert.deepEqual([await visible(page, 'mark'), await page.locator('#copied').inputValue()], [false, report]);
      // Deleting: gone from the tab, from the page and from "back".
      await press(page, '#delete');
      assert.deepEqual([await kept(page), await text(page, 'kept-text'), await visible(page, 'kept-buttons'), page.url()], [[0, 0, ''], t.deleted, false, address(lang)]);
      assert.deepEqual([Object.keys(await form(page, '#tell-how')), await text(page, 'tell-sent')], [['place', 'template', 'version', 'install'], '']);
      await noValues(page, 'deleted');
      assert.ok(!(await text(page, 'reader')).includes('P0420'), 'also not where nobody sees it');
      for (const step of ['goBack', 'goForward', 'reload']) { await page[step](); await ready(page).catch(() => {}); assert.equal(await visible(page, 'result') && !(await visible(page, 'mark')), false, step); }
      assert.deepEqual(asked.filter(url => !url.startsWith(base)), [], 'no other host is asked');
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // Whatever goes wrong: one next step in the language of the page, no values of any car, and the next try needs no new page.
      const { context, page, start } = await visit(lang, { prepare: dialog });
      await ready(page);
      await press(page, start); // a practice car first, so that there are values that could be left
      await shown(page, 'result');
      await page.goBack();
      await button(page);
      const silent = 'UNABLE TO CONNECT', refuse = (name, message) => page.evaluate(([name, message]) => { window.choose = async () => { throw new DOMException(message, name); }; }, [name, message]);
      const refused = "Failed to execute 'requestPort' on 'Serial': Access to the feature \"serial\" is disallowed by permissions policy.", nobody = 'Could not connect to the Bluetooth LE adapter: ';
      const cases = {
        chosen: [way, () => refuse('NotFoundError', near ? 'User cancelled the requestDevice() chooser.' : "Failed to execute 'requestPort' on 'Serial': No port selected by the user.")],
        refused: [refused, () => refuse('SecurityError', refused)],
        busy: near ? [`${nobody}Connection attempt failed`, () => car(page, { fails: 9 })] : ['Failed to open serial port', () => car(page, { busy: true })],
        wrong: near ? [`${nobody}No known serial layout on this Bluetooth LE device`, () => car(page, { layout: null })] : ['Not an ELM327 adapter: login:', () => car(page, { says: { '': 'login: ' } })],
        car: [`Adapter error for "0101": ${silent}`, () => car(page, { says: { '01': silent, '02': silent, '03': silent, '07': silent, '0A': silent } })],
        // The first list has shown only what looks like an adapter, the next one shows everything. Not there either: it is of the other kind.
        ...(near && { everything: ['near_all', () => refuse('NotFoundError', 'User cancelled the requestDevice() chooser.')], off: ['Bluetooth adapter not available.', () => refuse('NotFoundError', 'Bluetooth adapter not available.')] }),
      }, seen = new Set();
      for (const [name, [error, prepare]] of Object.entries(cases)) {
        await prepare();
        await press(page, '#connect');
        await shown(page, 'problem');
        const said = await text(page, 'problem-text');
        assert.equal(said, await (['chosen', 'everything'].includes(name) ? notChosen(page, error) : nextStep(page, error, near ? 'ble:browser' : '')), name); // the words of the others are those of obd2-mcp, and are tested there
        assert.doesNotMatch(said, OUR_WORDS);
        seen.add(said);
        assert.equal(await focused(page), 'problem', name);
        assert.ok((await text(page, 'problem')).includes(t.unplug), `${name}: whoever gives up here drives off, too`);
        assert.deepEqual(Object.keys(await form(page, '#tell-nothing')), ['place', 'template', 'version', 'install'], 'nothing that the page does not show');
        assert.ok(await page.locator('#connect').isEnabled());
        const [below, above] = await page.locator('#problem, #connect').evaluateAll(list => list.map(node => node.getBoundingClientRect()).map(({ top, bottom }) => [top, bottom]));
        assert.ok(below[0] >= 0 && above[1] <= 640, `${name}: the next step and the button on one screen (${below}, ${above})`);
        await noValues(page, name);
        assert.deepEqual(await kept(page), [0, 0, '']);
        if (name === 'wrong') assert.deepEqual([...new Set((await adapter(page)).sent)], near ? [] : ['ATZ'], 'nothing but the question who it is');
      }
      assert.equal(seen.size, near ? 7 : 5, 'each has a next step of its own');
      if (near) assert.deepEqual((await page.evaluate(() => asked.map(({ acceptAllDevices, filters, optionalServices }) => [Boolean(acceptAllDevices), Boolean(filters), optionalServices.length > 3]))).slice(0, 2), [[false, true, true], [true, false, true]], 'what looks like an adapter first, then everything');
      // Unplugged in the middle: what was read stays, and the first line says how much is missing. Then the whole car, without a new page. A
      // phone that does not let the page keep the screen on does not stop it.
      await page.evaluate(() => { Navigator.prototype.wakeLock.request = async () => { throw new DOMException('Wake Lock permission request denied', 'NotAllowedError'); }; });
      await car(page, { loseAfter: near ? 12 : 13 }); // a port is asked for its speed first
      await press(page, '#connect');
      await shown(page, 'result');
      const visibleLines = await page.locator('#result > :visible').evaluateAll(list => list.map(node => node.id));
      assert.deepEqual(visibleLines.slice(0, 4), ['result-title', 'lacks', 'now', 'said'], 'before any value');
      assert.equal(await text(page, 'gap'), t.gap);
      assert.match((await form(page, '#tell-how')).result, /^Partly worked: /);
      assert.ok((await page.locator('#copied').inputValue()).startsWith(t.gap));
      assert.equal(await visible(page, 'fits'), false, 'without a value there is nothing to compare');
      // Whoever gets it reads what is missing before any value. When sending fails, the file takes its place.
      await press(page, '#share');
      await page.waitForFunction(() => sent.length);
      assert.equal((await page.evaluate(() => sent[0].text)).split('\n')[1], t.gap);
      await page.evaluate(() => { window.refuse = 'NotAllowedError'; });
      await press(page, '#share');
      await shown(page, 'save');
      assert.ok(await text(page, 'pass-status'));
      const saving = page.waitForEvent('download');
      await press(page, '#save');
      assert.match((await saving).suggestedFilename(), /^car-reading-\d{4}-\d\d-\d\d-\d{4}\.txt$/);
      await page.evaluate(() => { window.cannot = true; });
      await page.screenshot({ path: `browser-artifacts/reader-lost-${lang}.png` });
      // Another car, and it fails: nothing of the one before is left. The answer still holds for the next try.
      await button(page, '#again');
      await car(page, { busy: true, fails: 9 });
      await press(page, '#connect');
      await shown(page, 'problem');
      await noValues(page, 'after a result');
      assert.ok(!(await text(page, 'reader')).includes('P0420'), 'also not where nobody sees it');
      // Somebody goes back while the list of adapters is open, and chooses one after all: nothing is read.
      await car(page, { choosing: 500 });
      await press(page, '#connect');
      await page.goBack();
      await page.waitForTimeout(800);
      assert.deepEqual([(await adapter(page)).opened, await visible(page, 'reading')], [near ? 0 : [], false]);
      await page.goForward();
      // Something in the answer of a car that the page cannot show is a failure like any other.
      const spoil = on => page.evaluate(on => { const own = Element.prototype.replaceChildren; if (!on) { Element.prototype.replaceChildren = window.whole; return; } window.whole = own; Element.prototype.replaceChildren = function (...nodes) { if (this.id === 'report' && nodes.length) throw new Error('unforeseen'); return own.apply(this, nodes); }; }, on);
      await car(page);
      await spoil(true);
      await press(page, '#connect');
      await shown(page, 'problem');
      assert.ok((await text(page, 'problem-text')).length > 20);
      await spoil(false);
      await car(page, { car: 'healthy', says: { '010C': '410C0000' } }); // the engine is off
      await press(page, '#connect');
      await shown(page, 'result');
      assert.deepEqual([await visible(page, 'gap'), await text(page, 'count')], [false, '0']);
      assert.ok((await text(page, 'said')).includes(t.lamp));
      assert.deepEqual([await visible(page, 'share'), await visible(page, 'save'), await text(page, 'pass-status')], [false, true, ''], 'a phone that does not take the text has no button for it');
      // Whoever reads while driving has to see that first.
      await car(page, { car: 'healthy', says: { '010D': '410D20' } });
      await button(page, '#again');
      await listen(page);
      await press(page, '#connect');
      await page.waitForFunction(() => document.getElementById('moving').textContent);
      assert.deepEqual(await page.locator('#result > :visible').evaluateAll(list => list.map(node => node.id).slice(0, 2)), ['result-title', 'moving']);
      assert.match(await text(page, 'moving'), t.moving);
      assert.match((await heard(page)).at(-1), t.moving);
      assert.equal(await visible(page, 'fits'), false, 'nobody shall look at the dashboard for us while driving');
      // The browser keeps nothing: the result is on the screen, and the page does not promise that it stays.
      assert.equal(await visible(page, 'stays'), true);
      await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); }; });
      await button(page, '#again');
      await press(page, '#connect');
      await shown(page, 'result');
      assert.deepEqual([await visible(page, 'stays'), await kept(page)], [false, [0, 0, '']]);
      // What a page from before a deployment has kept, and this one cannot read, does not stand in the way.
      await page.reload(); // the browser is itself again
      await page.evaluate(() => sessionStorage.setItem('obd2-reader', '{"at": 1, "report": {"another": "form"}}'));
      await page.goto(`${address(lang)}#my-result`);
      await page.reload();
      await ready(page);
      assert.deepEqual([await kept(page), await visible(page, 'own-start')], [[0, 0, ''], true]);
      await context.close();
    }
    { // Before and after a repair: one tap keeps the result in the browser, and days later, in another tab, the next reading stands beside it.
      const { context, page, asked, errors } = await visit(lang, { prepare: dialog }), questions = [];
      const follow = page => { page.on('pageerror', error => errors.push(error.message)); page.on('dialog', question => { questions.push(question.message()); question.accept(); }); };
      follow(page);
      await ready(page);
      const said = JSON.parse(await text(page, 'words')), mains = page => page.locator('#since-said strong').allTextContents(), line = (name, list = 'P0420') => said.since_said[name].replace('LIST', list), { drive, watch } = said.since_said;
      const next = page => page.locator('#since-said .next').allTextContents(), at = text => text.match(/[（(](.*)[）)]$/)[1];
      await button(page);
      await car(page);
      await press(page, '#connect');
      await shown(page, 'result');
      assert.deepEqual([await visible(page, 'keep-it'), await visible(page, 'keep-text'), await visible(page, 'since'), await visible(page, 'past'), await text(page, 'stays'), await kept(page)], [true, true, false, false, '', [1, 0, '']], 'nothing stays in the browser without the tap');
      await page.screenshot({ path: `browser-artifacts/reader-keep-${lang}.png` });
      await listen(page);
      await page.locator('#keep-it').focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.getElementById('keep-it').hidden);
      assert.deepEqual([await kept(page), await text(page, 'keep-status'), (await heard(page)).at(-1), await focused(page), await text(page, 'stays'), await visible(page, 'keep-title')], [[1, 1, ''], said.keep_done, said.keep_done, 'keep-status', '', false]);
      // What is kept holds no chassis number, and the page says the same after it was loaded again.
      assert.doesNotMatch(await page.evaluate(() => localStorage.getItem('obd2-reader-before')), /\b[A-HJ-NPR-Z0-9]{17}\b|"vin"/i);
      await page.reload();
      await shown(page, 'keep-status');
      assert.deepEqual([await visible(page, 'since'), await visible(page, 'keep-it'), await small(page)], [false, false, []], 'not beside itself');
      // The next morning: nobody stands at the car with the adapter in it any more.
      await page.clock.install({ time: Date.now() + 13 * 3_600_000 });
      await page.reload();
      await shown(page, 'past');
      assert.deepEqual([await text(page, 'past-text'), await visible(page, 'unplug'), await visible(page, 'fits'), await text(page, 'past-again')], [said.past_before, false, false, await page.locator('#past-again').getAttribute('data-compare')]);
      assert.ok((await page.locator('#light-now').innerText()).startsWith(await page.locator('#light-now .yet').textContent()), 'the light may be off by now');
      await page.goto(`${address(lang)}#nothing`);
      await shown(page, 'before');
      assert.deepEqual([await visible(page, 'kept'), (await text(page, 'before')).includes('P0420')], [false, false], 'one box for one result, without a code');
      // Another tab.
      const later = await context.newPage();
      follow(later);
      await dialog(later);
      await later.goto(address(lang));
      await shown(later, 'before');
      await ready(later);
      await later.screenshot({ path: `browser-artifacts/reader-before-${lang}.png` });
      await press(later, '#before-show');
      await shown(later, 'result');
      const car_before = await text(later, 'result-car');
      assert.deepEqual([car_before, await visible(later, 'since'), await visible(later, 'past'), await visible(later, 'unplug'), await visible(later, 'delete'), await text(later, 'keep-status')], [said.before_car.replace('TIME', at(car_before)), false, true, false, true, said.keep_done], 'also on the same day: this is not the car of now');
      // The button there leads to the question, like every way to a car. The codes were cleared, and this car knows no permanent codes any more.
      await comeToTheButton(later, '#past-again', way);
      await plug(later, { way, car: 'cleared', says: { '0A': '4A00' } });
      await press(later, '#connect');
      await shown(later, 'since');
      assert.deepEqual([await mains(later), await next(later)], [[line('open')], [`${drive}${said.space}${watch}`]], 'gone, and still nobody can say that it is repaired');
      assert.deepEqual((await later.locator('#result > :visible').evaluateAll(list => list.map(node => node.id))).slice(0, 4), ['result-title', 'now', 'since', 'said'], 'unplug first, then this, then the state of today');
      const { y: mainTop, height: mainHigh } = await later.locator('#since-said strong').first().boundingBox();
      assert.ok(mainTop + mainHigh <= 640, `the answer ends at ${mainTop + mainHigh} px, on the first screen`);
      assert.deepEqual([await visible(later, 'keep'), await visible(later, 'since-drop'), await visible(later, 'next-car'), await visible(later, 'past'), await text(later, 'stays'), await small(later), await fits(later)], [false, true, false, false, said.stays_both, [], true]);
      const below = await text(later, 'said');
      assert.ok(!below.includes(said.why_stay) && !below.includes(said.tests_not_done_why), 'nobody has to find out why the codes were cleared');
      await later.screenshot({ path: `browser-artifacts/reader-after-${lang}.png` });
      // What the workshop gets has it, without the advice to the owner.
      await press(later, '#share');
      await later.waitForFunction(() => sent.length);
      const passed = (await later.evaluate(() => sent[0].text));
      assert.ok(passed.includes(`\n- ${line('open')}`) && /P0420 → (?:none|なし)/.test(passed) && !passed.includes(drive) && !passed.includes(watch) && !passed.includes(said.question_after), passed);
      assert.equal(await text(later, 'pass-text'), await later.locator('#pass-text').getAttribute('data-since'));
      assert.ok((await later.locator('#copied').inputValue()).includes(said.question_after));
      // Loaded again, after a locked phone: the same. Some days later the car has finished its tests.
      await later.reload();
      await shown(later, 'since');
      assert.deepEqual(await mains(later), [line('open')]);
      const again = async (fake, from = '#again') => { await comeToTheButton(later, from, way); await plug(later, { way, ...fake }); await press(later, '#connect'); await later.waitForFunction(() => !document.getElementById('result').hidden); };
      await again({ car: 'healthy', says: { '0A': '4A00', '0130': '41300F', '0131': '41310142' } });
      assert.deepEqual([await mains(later), await later.locator('#since-said .lamp').count()], [[line('good')], 1]);
      // It has come back; or nobody has cleared it; or it is another car, and then neither the workshop nor an AI gets a comparison.
      await again({ car: 'catalyst', says: { '0130': '413001', '0131': '4131000C' } });
      assert.deepEqual([await mains(later), await visible(later, 'light-now')], [[line('back')], true]);
      assert.ok(!(await text(later, 'since-said')).includes(watch), 'nobody is sent out to drive');
      await again({ car: 'catalyst' });
      assert.deepEqual(await mains(later), [line('still')]);
      await again({ car: 'misfire' });
      assert.deepEqual([await mains(later), await visible(later, 'since-see'), await visible(later, 'since-drop')], [[said.since_said.other_car], false, true]);
      await press(later, '#share');
      await later.waitForFunction(() => sent.length);
      for (const passed of [await later.evaluate(() => sent[0].text), await later.locator('#copied').inputValue()]) assert.ok(!passed.includes('P0420') && !passed.includes(said.question_after), passed);
      // A wrong tap deletes nothing: the page asks first. Then it is gone here, in the browser and in the texts. The result of today stays where it is.
      assert.deepEqual(questions, []);
      later.removeAllListeners('dialog');
      later.once('dialog', question => question.dismiss());
      await press(later, '#since-drop');
      assert.deepEqual([await kept(later), await visible(later, 'since')], [[1, 1, ''], true]);
      follow(later);
      await listen(later);
      await press(later, '#since-drop');
      await later.waitForFunction(() => document.getElementById('since').hidden);
      assert.deepEqual([questions, await kept(later), await visible(later, 'result'), await visible(later, 'keep-it'), await focused(later), await text(later, 'since-status'), (await heard(later)).at(-1)], [[said.before_sure], [1, 0, ''], true, true, 'since-status', said.before_deleted, said.before_deleted]);
      const { y: statusTop } = await later.locator('#since-status').boundingBox();
      assert.ok(statusTop >= 0 && statusTop < 640, `what has happened stands on the screen: ${statusTop} px`);
      assert.ok(!(await text(later, 'reader')).includes('P0420') && !(await later.locator('#copied').inputValue()).includes('P0420'), 'also not where nobody sees it');
      // The other tab, which shows the start, has lost its box.
      await page.waitForFunction(() => document.getElementById('before').hidden);
      // This one is kept in turn, and the other tab has the box again. There, another reading stands beside it; deleting that one leaves the one from before.
      await press(later, '#keep-it');
      await shown(page, 'before');
      await again({ car: 'misfire', says: { '03': '4300', '07': '4700', '0A': '4A00', '0101': '410100076500' } });
      await press(later, '#delete');
      assert.deepEqual([await kept(later), await visible(later, 'before'), await text(later, 'kept-text'), questions.length], [[0, 1, ''], true, said.deleted_one, 1]);
      await press(later, '#before-drop');
      assert.deepEqual([await kept(later), await text(later, 'before-text'), await visible(later, 'before-buttons'), await focused(later), questions.length], [[0, 0, ''], said.before_deleted, false, 'own-start', 2]);
      // One delete for one result, also when it is in the tab and in the browser.
      await comeToTheButton(later, '#own-start', way);
      await plug(later, { way });
      await press(later, '#connect');
      await shown(later, 'result');
      await press(later, '#keep-it');
      await press(later, '#delete');
      assert.deepEqual([await kept(later), await visible(later, 'result'), await text(later, 'before-text'), questions.length], [[0, 0, ''], false, said.before_deleted, 3]);
      // Somebody forgets to keep it and comes back with the tab still open: the page asks before the next reading takes its place, whatever way leads
      // there, and not right after the reading. Without an answer that it can follow, it goes back to the result.
      const read = async fake => { await plug(later, { way, ...fake }); await press(later, '#connect'); await shown(later, 'result'); };
      await comeToTheButton(later, '#own-start', way);
      await read({});
      let asks = questions.length;
      await comeToTheButton(later, '#again', way);
      assert.equal(questions.length, asks, 'not right after the reading');
      await later.evaluate(() => { const last = JSON.parse(sessionStorage.getItem('obd2-reader')); sessionStorage.setItem('obd2-reader', JSON.stringify({ ...last, at: last.at - 2 * 3_600_000 })); });
      for (const from of ['again', 'loaded', 'back', 'start']) {
        asks = questions.length;
        if (from === 'start') { await later.goto(address(lang)); await ready(later); await press(later, '#own-start'); }
        if (from !== 'start') { await later.goto(`${address(lang)}#my-result`); await later.reload(); await shown(later, 'result'); }
        if (from === 'again') await press(later, '#again');
        if (from === 'back') { await press(later, '#again'); await shown(later, 'question'); await later.goBack(); await shown(later, 'result'); await later.goForward(); }
        if (from === 'loaded') { await later.goto(`${address(lang)}#my-car`); await later.reload(); }
        await shown(later, 'question');
        if (from === 'again') await later.evaluate(() => { window.whole = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); }; });
        await press(later, '#signs-no');
        if (from === 'again') { // kept it shall be, and this browser does not
          await shown(later, 'result');
          assert.deepEqual([questions.slice(asks), await kept(later)], [[said.keep_ask, said.before_not_kept], [1, 0, '']]);
          continue;
        }
        await shown(later, 'connect');
        assert.deepEqual([questions.slice(asks), await kept(later)], [[said.keep_ask], [1, 1, '']], from);
        if (from === 'start') break;
        await later.evaluate(() => localStorage.clear());
      }
      await press(later, `#way-${way}`);
      await read({ car: 'cleared' });
      await shown(later, 'since');
      assert.deepEqual(await mains(later), [line('stays')]);
      // The tab stays open all night: when somebody looks at it again, it no longer speaks of a car of now.
      await later.evaluate(() => { const now = Date.now; Date.now = () => now() + 13 * 3_600_000; document.dispatchEvent(new Event('visibilitychange')); });
      assert.deepEqual([await visible(later, 'past'), await visible(later, 'unplug'), await next(later)], [true, false, []]);
      await later.goto(`${address(lang)}#my-result`);
      await later.reload();
      await shown(later, 'since');
      await press(later, '#since-drop');
      await press(later, '#delete');
      // Nothing to compare, nothing to keep: a car without a code.
      await comeToTheButton(later, '#own-start', way);
      await plug(later, { way, car: 'healthy' });
      await press(later, '#connect');
      await shown(later, 'result');
      assert.deepEqual([await visible(later, 'keep'), await text(later, 'stays')], [false, said.stays]);
      // A browser that keeps nothing says so.
      await again({});
      await later.evaluate(() => { window.whole = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); }; });
      await press(later, '#keep-it');
      await later.waitForFunction(() => document.getElementById('keep-status').textContent);
      assert.deepEqual([await text(later, 'keep-status'), await visible(later, 'keep-it')], [said.before_not_kept, true]);
      await later.evaluate(() => { Storage.prototype.setItem = whole; });
      assert.deepEqual(errors, []);
      // Something that this page cannot read is no result, and does no harm to a new one.
      for (const strange of ['{"at": 1, "report": {"another": "form"}}', 'no JSON', '{"at": 1, "report": {"sections": {"read_dtcs": 5}}}', '{"at": 1, "report": {"started_at": {}, "sections": {"read_dtcs": {"data": {"stored_dtcs": [7, null], "modules": [null, 5]}}, "read_live_data": {"data": {"live_data": [1]}}}}}']) {
        await later.evaluate(strange => localStorage.setItem('obd2-reader-before', strange), strange);
        await later.goto(`${address(lang)}#my-result`);
        await later.reload();
        await shown(later, 'result');
        assert.deepEqual([(await kept(later))[0], await visible(later, 'said'), (await text(later, 'report')).includes('P0420')], [1, true, true], strange);
        await later.goto(`${address(lang)}#before-the-repair`);
        await later.reload();
        await later.waitForFunction(() => !document.getElementById('start').hidden || !document.getElementById('result').hidden);
        assert.equal(await visible(later, 'trouble'), false, strange);
      }
      assert.deepEqual(asked.filter(url => !url.startsWith(base)), []);
      await context.close();
    }
    { // After a repair, nobody is sent out to drive with a fault that nobody feels, or one that is a reason not to drive.
      const { context, page } = await visit(lang, { prepare: dialog });
      const show = codes => page.evaluate(async codes => {
        const obd = await import(document.getElementById('reader').dataset.code), { report } = await obd.readCar(new obd.MockTransport('cleared'), { mock: true, progress: async () => {} }), { simulated, ...now } = report, was = structuredClone(now);
        now.sections.read_permanent_dtcs.data.permanent_dtcs = [];
        was.sections.read_permanent_dtcs.data.permanent_dtcs = codes;
        was.sections.read_dtcs.data.stored_dtcs = codes;
        localStorage.setItem('obd2-reader-before', JSON.stringify({ at: Date.now() - 9e8, report: was }));
        sessionStorage.setItem('obd2-reader', JSON.stringify({ at: Date.now(), report: now, device: {}, version: 'x' }));
      }, codes).then(() => page.goto(`${address(lang)}#my-result`)).then(() => page.reload()).then(() => page.locator('#since').waitFor());
      const say = JSON.parse(await text(page, 'words')).since_said, next = async () => [...new Set(await page.locator('#since-said .next').allTextContents())];
      for (const code of ['P0217', 'P0504', 'C0035']) { await show([code, 'P0420']); assert.deepEqual(await next(), [say.ask_first], code); }
      await show(['P0420']);
      const advice = await next();
      assert.ok(advice.length === 1 && advice[0].startsWith(say.drive) && advice[0].endsWith(say.watch), advice.join());
      await context.close();
    }
    { // A browser without the interface: no dead button, the reason on the first screen, the address to open elsewhere, and the practice car.
      const { context, page, errors, start } = await visit(lang, { serial: false, hash: '#my-car' });
      await ready(page);
      assert.deepEqual([await visible(page, 'own-start'), await visible(page, 'prepare'), await visible(page, 'start')], [false, false, true]);
      for (const selector of ['.go [data-car]', '#start-note', '#own h2', '#not-here strong']) {
        const { y, height } = await page.locator(selector).boundingBox();
        assert.ok(y + height <= 640, `${lang}: ${selector} ends at ${y + height} px`);
      }
      assert.equal(await page.locator('#not-here strong').textContent(), t.not_here);
      assert.deepEqual([await small(page), await fits(page)], [[], true]);
      await page.screenshot({ path: `browser-artifacts/reader-not-here-${lang}.png` });
      await press(page, '#copy-address');
      await page.waitForFunction(() => document.getElementById('address-status').textContent);
      const own = `https://shoka-jp.github.io/automotive-ai-skills/tools/obd2-reader${lang === 'ja' ? '.ja' : ''}.html`;
      assert.deepEqual([await page.evaluate(() => navigator.clipboard.readText()), await text(page, 'page-address')], [own, own]);
      const copied = await text(page, 'address-status');
      await page.evaluate(() => Object.defineProperty(Navigator.prototype, 'clipboard', { configurable: true, value: undefined }));
      await press(page, '#copy-address');
      await page.waitForFunction(before => document.getElementById('address-status').textContent !== before, copied); // it says that it did not work
      await press(page, start);
      await shown(page, 'result');
      assert.deepEqual([await visible(page, 'mark'), errors], [true, []]);
      await context.close();
    }
    { // Which adapter? Only the ways that this browser has, in the words of somebody who looks at it. A single one needs no choice.
      const shownWays = async (without, options) => {
        const { context, page } = await visit(lang, { prepare: page => dialog(page, without), ...options });
        await ready(page);
        assert.deepEqual([await visible(page, 'own-start'), await visible(page, 'not-here')], [true, false], 'one interface is enough');
        await press(page, '#own-start');
        await press(page, '#signs-no');
        await shown(page, 'connect');
        const list = await page.locator('#which label:visible').evaluateAll(list => list.map(label => { const { value, checked } = label.querySelector('input'); return checked ? [value] : value; }));
        assert.deepEqual([await fits(page), await page.locator('#which label:visible').evaluateAll(list => list.filter(node => node.getBoundingClientRect().height < 48).length)], [true, 0]);
        return { context, page, list };
      };
      const android = { userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36' };
      for (const [name, without, options, ways] of [['a computer', '', {}, ['usb', 'paired', 'near']], ['a computer without Bluetooth LE', 'bluetooth', {}, ['usb', 'paired']], ['a phone', '', android, ['paired', 'near']]]) {
        const { context, page, list } = await shownWays(without, options);
        assert.deepEqual(list, ways, name);
        if (without) { // the next step does not lead to a choice that is not there
          await page.evaluate(() => { window.choose = async () => { throw new DOMException('No port selected by the user.', 'NotFoundError'); }; });
          await press(page, '#way-paired');
          await press(page, '#connect');
          await shown(page, 'problem');
          assert.equal(await text(page, 'problem-text'), await notChosen(page, 'paired_only'));
        }
        await context.close();
      }
      // An older browser of a phone reaches only what needs no pairing. Whoever has the other kind reads that at the end.
      const { context, page, list } = await shownWays('serial', android);
      assert.deepEqual(list, [['near']]);
      await page.evaluate(() => { window.choose = async () => { throw new DOMException('User cancelled the requestDevice() chooser.', 'NotFoundError'); }; });
      for (const text of ['near', 'near_only', 'near_only']) { await press(page, '#connect'); await page.waitForFunction(said => document.getElementById('problem-text').textContent === said, await notChosen(page, text)); }
      await car(page, { way: 'near' });
      await press(page, '#connect');
      await shown(page, 'result');
      await context.close();
    }
    { // Several codes: the urgent one first, one line for those that share an explanation, each danger once, and no address with a code in it.
      const { context, page } = await visit(lang, { prepare: dialog }), asked = [], comma = lang === 'ja' ? '、' : ', ';
      page.on('request', request => asked.push(request.url()));
      await page.evaluate(async () => {
        const obd = await import(document.getElementById('reader').dataset.code), { report } = await obd.readCar(new obd.MockTransport('catalyst'), { mock: true, progress: async () => {} });
        const { simulated, ...own } = report, { data } = own.sections.read_dtcs;
        for (const from of [data, ...(data.modules ?? [])]) if (from.stored_dtcs) from.stored_dtcs = ['P0420', 'P0456', 'P0171', 'P0174', 'P0441'];
        sessionStorage.setItem('obd2-reader', JSON.stringify({ at: Date.now(), report: own, device: {}, version: 'x' }));
      });
      await page.goto(`${address(lang)}#my-result`);
      await page.reload();
      await page.locator('#meanings details').first().waitFor();
      const shown = () => page.locator('#meanings').evaluate(node => [...node.children].map(child => child.querySelector('.numbers')?.textContent ?? child.className));
      const several = await shown(), codes = several.filter(name => name !== 'first');
      assert.deepEqual(codes, [`P0171${comma}P0174`, 'P0456', 'P0441', 'P0420'], 'the order of the ranks');
      assert.equal(several[0], 'first', 'what stops the car stands above everything');
      const dangers = await page.locator('#meanings > .first').allTextContents();
      assert.equal(new Set(dangers).size, dangers.length, 'the same danger is not said twice');
      assert.deepEqual(asked.filter(url => /[PCBU]\d{4}/i.test(url.replace(/\?v=[\da-f]+$/, ''))), []);
      // P0217 is by itself a reason not to drive. Nobody reads beside it to ask whether they may drive to the workshop, also where the page about
      // codes does not come (no reception beside the road). After another reading, the line for the light is back.
      const again = codes => page.evaluate(codes => {
        const kept = JSON.parse(sessionStorage.getItem('obd2-reader')), { data } = kept.report.sections.read_dtcs;
        for (const from of [data, ...(data.modules ?? [])]) if (from.stored_dtcs) from.stored_dtcs = codes;
        sessionStorage.setItem('obd2-reader', JSON.stringify(kept));
      }, codes).then(() => page.reload()).then(() => page.locator('#result').waitFor());
      const lines = async () => [await visible(page, 'light-now'), await visible(page, 'light-stay'), await visible(page, 'meanings')];
      await again(['P0171', 'P0217']);
      await page.locator('#meanings details').first().waitFor();
      assert.deepEqual([await lines(), (await shown()).filter(name => name !== 'first')], [[false, true, true], ['P0217', 'P0171', 'P0420']]); // this car has P0420 among its permanent codes, too
      assert.ok((await page.locator('#light-stay').innerText()).startsWith('P0217'));
      await page.route(/tools\/trouble-codes/, route => route.abort());
      await again(['P0171', 'P0217']);
      assert.deepEqual(await lines(), [false, true, false], 'without the page about codes');
      await again(['P0171']);
      assert.deepEqual([await lines(), await text(page, 'light-stay-text')], [[true, false, false], '']);
      await context.close();
    }
    { // Text at 200 %, both themes, and a keyboard.
      const { context, page } = await visit(lang, { prepare: dialog, viewport: { width: 180, height: 422 }, colorScheme: 'dark' });
      await ready(page);
      const large = name => fitsAtLarge(page, assert, name);
      await page.locator('#own-start').focus();
      await page.keyboard.press('Enter');
      await large('the question');
      await page.locator('#signs-yes').focus();
      await page.keyboard.press('Enter');
      await large('whom to call');
      for (const selector of ['#danger p', '#danger strong', '#danger a.btn', ...(lang === 'ja' ? ['#danger .small'] : [])]) assert.ok(await contrast(page, selector) >= 4.5, selector);
      await page.locator('#danger-back').focus();
      await page.keyboard.press('Enter');
      assert.equal(await focused(page), 'prepare-title');
      for (const next of ['signs-yes', 'signs-no']) { await page.keyboard.press('Tab'); assert.equal(await focused(page), next); }
      await page.keyboard.press('Enter');
      assert.equal(await focused(page), 'ready-title');
      await large('the four steps');
      await car(page, { busy: true, fails: 9 });
      // The arrows go from one kind of adapter to the next, and the next key leads to the button.
      const kind = () => page.evaluate(() => document.querySelector('[name=way]:checked')?.value);
      await page.keyboard.press('Tab');
      assert.deepEqual([await page.evaluate(() => document.activeElement.name), await kind()], ['way', undefined], 'nothing is chosen beforehand');
      for (const next of ['paired', 'near', ...(near ? [] : ['usb'])]) { await page.keyboard.press('ArrowDown'); assert.equal(await kind(), next); }
      await page.keyboard.press('Tab');
      assert.equal(await focused(page), 'connect');
      await page.keyboard.press('Enter');
      await shown(page, 'problem');
      await large('a next step');
      const themes = async selectors => { for (const colorScheme of ['dark', 'light']) { await page.evaluate(name => { document.documentElement.dataset.theme = name; }, colorScheme); for (const selector of selectors) assert.ok(await contrast(page, selector) >= 4.5, `${selector}, ${colorScheme}: ${await contrast(page, selector)}`); } };
      await themes(['#problem-text', '#problem a', '.experiment', '#ready .said p', '#ready .said strong', '#which legend', '#which strong', '#which .small', '#connect', '#connect-note']);
      await car(page, { says: { '03': 1500 } });
      await page.locator('#connect').focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('#steps .now'));
      await large('while it reads');
      await themes(['#step', '#halt p', '#stop']);
      await shown(page, 'result');
      await large('the result');
      await themes(['.unplug', '.unplug strong', '#fits', '#again', '#delete', '#own-actions a']);
      await page.emulateMedia({ forcedColors: 'active' });
      for (const selector of ['.unplug', '#again', '#delete']) assert.ok(await page.locator(selector).first().evaluate(node => parseFloat(getComputedStyle(node).borderTopWidth) > 0), `${selector} has an edge without colours`);
      await page.emulateMedia({ forcedColors: 'none', media: 'print' });
      for (const useless of ['now', 'copy', 'pass', 'again', 'delete', 'mark']) assert.equal(await visible(page, useless), false, `${useless} is not for paper`);
      await context.close();
    }
  }
  { // At a computer that can send, there is the file as well, to attach it to a mail.
    const { context, page } = await visit('en', { prepare: dialog, hash: '#healthy', viewport: { width: 1200, height: 800 }, isMobile: false, hasTouch: false });
    await shown(page, 'result');
    assert.deepEqual([await visible(page, 'share'), await visible(page, 'print'), await visible(page, 'save')], [true, true, true]);
    await context.close();
  }
  { // The browser's own dialog, closed without a choice: the browser of this test does that by itself.
    const { context, page, errors } = await visit('en');
    await ready(page);
    await comeToTheButton(page, '#own-start', 'usb');
    await press(page, '#connect');
    await shown(page, 'problem');
    assert.equal(await text(page, 'problem-text'), await notChosen(page, 'usb'));
    assert.deepEqual([errors, page.url()], [[], `${address('en')}#my-car`]);
    await context.close();
  }
  for (const way of ['paired', 'near']) { // Time stands still here until the test lets it run: whatever takes long, "stop" in every state, and a phone that was locked.
    const { context, page } = await visit('en', { prepare: async page => { await page.clock.install({ time: 0 }); await dialog(page); } }), t = texts.en, near = way === 'near';
    await ready(page);
    await page.clock.pauseAt(3600_000);
    await comeToTheButton(page, '#own-start', way);
    const connect = async more => { await plug(page, { way, ...more }); await press(page, '#connect'); await shown(page, 'reading'); await listen(page); }, run = ms => page.clock.runFor(ms);
    // The adapter has another speed than most: 4 seconds of silence, or of noise, and then the car.
    for (const wrongSpeed of near ? [] : ['silent', 'framing']) {
      await connect({ baudRate: 115200, wrongSpeed });
      await run(4000);
      assert.deepEqual([await visible(page, 'reading'), await text(page, 'step')], [true, 'Connecting to the adapter'], wrongSpeed);
      await run(4000);
      await shown(page, 'result');
      assert.deepEqual((await adapter(page)).opened, [38400, 115200, 115200], wrongSpeed);
      await comeToTheButton(page, '#again', way);
    }
    if (near) { // The first connection fails, or is lost at once, as from memory it often happens on Android: a second later the next one, without a word.
      for (const once of [{ fails: 1 }, { drops: 1 }]) {
        await connect(once);
        await run(900);
        assert.deepEqual([(await adapter(page)).opened, await text(page, 'step')], [1, 'Connecting to the adapter']);
        await run(4000);
        await shown(page, 'result');
        assert.deepEqual([(await adapter(page)).opened, await visible(page, 'gap')], [2, false]);
        await comeToTheButton(page, '#again', way);
      }
    } else { // Bluetooth that was paired has no speed: one question, a moment until the adapter takes the next connection, and then the car.
      await connect({ info: { bluetoothServiceClassId: '00001101-0000-1000-8000-00805f9b34fb' } });
      await run(900);
      assert.deepEqual((await adapter(page)).opened, [38400]);
      await run(4000);
      await shown(page, 'result');
      assert.deepEqual((await adapter(page)).opened, [38400, 38400]);
      await comeToTheButton(page, '#again', way);
    }
    // Nobody answers: an end within 15 seconds, and meanwhile the page says that it still tries.
    await connect({ says: { '': null } });
    await run(4900);
    assert.equal(await text(page, 'still'), '');
    await run(2000);
    assert.equal(await text(page, 'still'), 'Still connecting (6 s).');
    await run(8000);
    await shown(page, 'problem');
    const said = error => (near ? nextStep(page, error, 'ble:browser') : nextStep(page, error));
    assert.equal(await text(page, 'problem-text'), await said(near ? 'Timeout waiting for adapter response to "ATZ" (12000 ms)' : 'No answer from this device'));
    assert.deepEqual([[...new Set((await adapter(page)).sent)], (await adapter(page)).state], [['ATZ'], 'closed']);
    assert.equal((await heard(page)).filter(line => line.startsWith('Still')).length, 1, 'read out once, not every second');
    // The connection hangs: given up after 20 seconds, and a port that opens after all is not kept.
    await connect({ hangs: true });
    await run(21_000);
    await shown(page, 'problem');
    assert.equal(await text(page, 'problem-text'), await said(`${near ? 'Could not connect to the Bluetooth LE adapter: ' : ''}No connection within 20 seconds`));
    await page.evaluate(() => port.let?.());
    await run(3000);
    assert.equal((await adapter(page)).state, 'closed');
    // An old car: its first answer takes half a minute. The page shows for how long it has been waiting, and the result is the same.
    await connect({ says: { '0101': 29_000 } });
    await run(3000);
    assert.equal(await text(page, 'step'), '1 of 5: trouble codes');
    await run(20_000);
    assert.match(await text(page, 'still'), /^Still working \(2\d s\)\. An older car can take one or two minutes\.$/);
    assert.equal(await visible(page, 'result'), false);
    await run(16_000);
    await shown(page, 'result');
    assert.deepEqual([await visible(page, 'gap'), await text(page, 'count')], [false, '1']);
    const parts = (await heard(page)).filter(line => /^\d of 5/.test(line));
    assert.deepEqual(parts, [...new Set(parts)], 'each part once');
    assert.equal(parts.length, 5);
    // "Stop" works at once, whatever the page is waiting for. Nothing is sent afterwards, and the adapter is free for the next try.
    await comeToTheButton(page, '#again', way);
    for (const [name, more, ms] of [['it hangs', { hangs: true }, 3000], ['it looks for the speed', { says: { '': null } }, 5000], ['it waits for the car', { says: { '03': null } }, 4000]]) {
      await connect(more);
      await run(ms);
      assert.equal(await visible(page, 'reading'), true, name);
      await press(page, '#stop');
      assert.equal(await visible(page, 'problem'), true, `${name}: at once`);
      assert.match(await text(page, 'problem-text'), t.stopped);
      await noValues(page, name);
      const { length } = (await adapter(page)).sent;
      await page.evaluate(() => port.let?.());
      await run(60_000);
      assert.deepEqual([(await adapter(page)).sent.length, (await adapter(page)).state], [length, 'closed'], name);
      assert.equal(await visible(page, 'problem'), true, `${name}: and it stays so`);
    }
    // The same adapter again, right after "stop": the page waits until it is free.
    await connect({ says: { '03': 3000 }, closing: 1500 });
    await run(2500);
    assert.equal(await visible(page, 'reading'), true);
    await press(page, '#stop');
    await press(page, '#connect');
    await run(20_000);
    await shown(page, 'result');
    assert.deepEqual([await visible(page, 'gap'), (await adapter(page)).state], [false, 'closed']);
    // The phone was locked and is back: the screen is kept on again. Another app or "back" comes in between: the adapter is free.
    await comeToTheButton(page, '#again', way);
    const look = state => page.evaluate(state => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state }); document.dispatchEvent(new Event('visibilitychange')); }, state);
    for (const leave of [() => page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))), () => page.goBack()]) {
      await page.evaluate(() => { locks.length = 0; });
      await connect({ says: { '03': null } });
      await run(2000);
      await look('hidden');
      await look('visible');
      assert.equal(await page.evaluate(() => locks.length), 2);
      await leave();
      await run(5000);
      assert.deepEqual([(await adapter(page)).state, await visible(page, 'reading'), await page.evaluate(() => locks.at(-1).on)], ['closed', false, false]);
      if (!await visible(page, 'connect')) await page.goForward();
      if (await visible(page, 'result')) await comeToTheButton(page, '#again', way);
    }
    // Ten minutes later the car may stand somewhere else: the page asks again, also when the four steps stood there all the time.
    await page.goto(`${address('en')}#nothing`);
    await comeToTheButton(page, '#own-start', way);
    const before = await page.evaluate(() => dialogs);
    await run(11 * 60_000);
    await press(page, '#connect');
    assert.deepEqual([await visible(page, 'question'), await visible(page, 'connect'), await page.evaluate(() => dialogs)], [true, false, before]);
    await context.close();
  }
  console.log(`OK: the page with somebody's own car, in ${((Date.now() - begun) / 1000).toFixed(0)} s: question, steps, which adapter, both dialogs, made-up adapters that fail in every way, stop, a locked phone, delete, no interface.`);
} finally { await close(); }
