/**
 * The page that reads a car (tools/obd2-reader*.html) when a reading has failed: is it the adapter or the car? In a real Jekyll build:
 * node tests/reader-check-browser.mjs _site. The adapters and their cars are made up, as in reader-own-browser.mjs; the form on GitHub is not
 * opened. tests/brief-browser.mjs starts this file at its end.
 */
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { adapter, address, base, choose, close, comeToTheButton, contrast, dialog, fits, fitsAtLarge, focused, heard, kept, listen, noValues, plug, press, ready, shown, small, text, visible, visit } from './reader-visit.mjs';

const begun = Date.now();
const texts = {
  ja: { ask: 'アダプタと車の、どちらが原因か調べる', silent: 'アダプタは応答しますが、車が答えません。', first: 'まずイグニッションをONにし', nobody: 'アダプタが応答しないため、車のことはまだ分かりません。', works: 'このアダプタは、この車で使えます。', state: '車の状態は、この結果からは分かりません。',
    other: 'この機器は応答しましたが、OBD-IIアダプタの答え方ではありません。', unknown: 'この機器は、ここで使えるアダプタではないため、何も送っていません。', unplug: '走る前に、電源を切ってアダプタを抜いてください。', step: /^9つのうち\dつ目：/, stopped: /^読み取りを中止したので、結果はありません。/, checking: 'アダプタと車を調べています',
    moving: /^読み取りのとき、車が動いていました（時速32 km）。走りながら使わないでください。/, lacks: '読めなかったもの（一部だけのこともあります）：今の値。', enough: '車が自分でした検査の結果。レポートには使わない項目なので、このまま車を読み取れます。' },
  en: { ask: 'Find out whether it is the adapter or the car', silent: 'The adapter answers, but the car does not.', first: 'First switch the ignition on', nobody: 'The adapter does not answer, so nothing can be said about the car yet.', works: 'It works: this adapter and this car understand each other.', state: 'That says nothing about the state of the car.',
    other: 'This device answers, but not like an OBD-II adapter.', unknown: 'This is no adapter that can be used here, so nothing was sent to it.', unplug: 'Before you drive off, switch off and unplug the adapter.', step: /^\d of 9: /, stopped: /^You stopped the reading, so there is no result\./, checking: 'Checking the adapter and the car',
    moving: /^The car was moving \(32 km\/h\)\. Do not read while you drive\./, lacks: 'Missing, at least in part: values right now.', enough: 'results of the self-tests. The report does not need that, so you can read the car now.' },
};
// Settings of the adapter and requests that read, with those of the check: control modules (09, but not 0902, the chassis number) and self-tests (06).
const HARMLESS = /^(?:AT[A-Z0-9@ ]+|01[0-9A-F]{2}|02[0-9A-F]{4}|03|07|0A|06[0-9A-F]{2}|09(?!02)[0-9A-F]{2})\d?$/;
/** The ignition is off: the adapter searches in vain. */
const off = Object.fromEntries(['01', '02', '03', '06', '07', '09', '0A'].map(request => [request, 'UNABLE TO CONNECT']));
const withClock = async page => { await page.clock.install({ time: 0 }); await dialog(page); };
const dialogs = page => page.evaluate(() => window.dialogs);
const says = (page, answers) => page.evaluate(answers => { for (const key of Object.keys(window.says)) delete window.says[key]; Object.assign(window.says, answers); }, answers);
const leading = page => page.locator('#verdict .btn-primary').evaluateAll(list => list.map(({ id }) => id));
/** What the link takes along: the fields of the form. */
const form = async page => { const link = page.locator('#form'), to = new URL(await link.getAttribute('href')); return { place: to.origin + to.pathname, ...Object.fromEntries(to.searchParams) }; };
/** The finding, which has to be there with its two buttons on one screen, and the adapter free again. */
async function finding(page, name) {
  await shown(page, 'verdict');
  assert.equal(await focused(page), 'verdict-title', name);
  assert.equal((await adapter(page)).state, 'closed', name);
  for (const command of (await adapter(page)).sent) assert.match(command, HARMLESS, name);
  return page.locator('#verdict-text strong').textContent();
}

try {
  // Everything by both interfaces, each in one of the two languages, as in reader-own-browser.mjs.
  for (const [lang, way] of [['ja', 'paired'], ['en', 'near']]) {
    const t = texts[lang], near = way === 'near';
    { // The ignition is off. The reading fails, the check says why, and with the ignition on, the same page reads the car: one dialog in all.
      const { context, page, asked } = await visit(lang, { prepare: dialog });
      await ready(page);
      await comeToTheButton(page, '#own-start', way);
      assert.equal(await visible(page, 'find-out'), false, 'not before the first try');
      await page.evaluate(() => { window.choose = async () => { throw new DOMException('No port selected by the user.', 'NotFoundError'); }; });
      await press(page, '#connect');
      await shown(page, 'problem');
      assert.equal(await visible(page, 'find-out'), false, 'no adapter was chosen: there is nothing to check');
      await plug(page, { way, says: { ...off } });
      await press(page, '#connect');
      await shown(page, 'problem');
      const ask = page.getByRole('button', { name: t.ask, exact: true });
      assert.equal(await ask.count(), 1);
      const [above, below] = await page.locator('#connect, #find-out').evaluateAll(list => list.map(node => [node.getBoundingClientRect().bottom, node.classList.contains('btn-primary')]));
      assert.ok(above[0] < below[0] && above[1] && !below[1], 'below the button that tries it again, and quieter');
      assert.deepEqual([await small(page), await dialogs(page)], [[], 2]);
      await page.evaluate(() => { locks.length = 0; });
      await listen(page);
      await press(page, ask);
      assert.equal(await finding(page, 'silent'), t.silent);
      const said = await heard(page), steps = said.filter(line => t.step.test(line));
      assert.deepEqual([steps.length, new Set(steps).size, said.at(-1)], [9, 9, t.silent], 'each step once, then the finding');
      assert.equal(await text(page, 'reading-title'), t.checking);
      assert.deepEqual([await dialogs(page), await page.evaluate(() => locks.map(lock => lock.on))], [2, [false]], 'no second dialog; the screen stayed on, and only so long');
      // The finding, the next step (the ignition first), the buttons: one screen. Checking again leads.
      assert.ok((await text(page, 'verdict-text')).slice(t.silent.length).trim().startsWith(t.first));
      const places = await page.locator('#verdict-title, #verdict-text, #check-again, #read-now').evaluateAll(list => list.map(node => node.getBoundingClientRect()).map(({ top, bottom }) => [top, bottom]));
      assert.ok(places[0][0] >= 0 && places.every(([, bottom]) => bottom <= 640), JSON.stringify(places));
      assert.deepEqual([await leading(page), await small(page), await fits(page)], [['check-again'], [], true]);
      assert.ok((await text(page, 'verdict')).includes(t.unplug));
      assert.doesNotMatch(await text(page, 'verdict'), /\bbroken\b|\bbuy\b|買|購入|壊れ|こわれ/i);
      await page.screenshot({ path: `browser-artifacts/reader-check-${lang}.png` });
      // What we would like to get. It is said that this is public before the link; what is sent is folded, and shows every field of the link.
      const order = await page.locator('#tell > *').evaluateAll(list => list.map(node => node.id || node.textContent.trim().slice(0, 20)));
      assert.deepEqual([order.indexOf('sent-see') < order.indexOf('form'), await page.locator('#tell details').evaluateAll(list => list.map(node => node.open))], [true, [false, false]]);
      const { place, template, check, ...fields } = await form(page), link = page.locator('#form');
      assert.deepEqual([place, template, await link.getAttribute('target'), await link.getAttribute('rel')], ['https://github.com/shoka-jp/obd2-mcp/issues/new', 'hardware-report.yml', '_blank', 'noopener']);
      assert.ok(check.startsWith('### obd2-mcp check') && check.includes('| Adapter answers (ATZ, ATI) | OK |') && check.includes('UNABLE TO CONNECT'), check);
      await press(page, '#sent-see summary');
      const sent = await page.locator('#sent').innerText();
      for (const value of Object.values(fields)) assert.ok(sent.replace(/\s+/g, ' ').includes(value), `the page shows ${value}`);
      assert.equal(await page.locator('#sent > ul:first-child > li').count(), Object.keys(fields).length, 'each field, also what stands in the table once more');
      assert.deepEqual([Object.keys(fields), await page.locator('#sent tbody tr').count()], [['result', 'version', 'install', 'os', ...(near ? ['connection'] : []), 'adapter'], 9]);
      if (near) assert.match(fields.connection, /^Bluetooth LE only/);
      assert.match(fields.version, /^\d+\.\d+\.\d+ \([0-9a-f]{7}\)$/);
      assert.ok(check.includes(fields.version) && fields.os.length > 3, fields.os);
      await press(page, '#table-copy');
      await page.waitForFunction(() => document.getElementById('table-status').textContent);
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), check);
      // The browser does not let the page copy: the table is selected.
      await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('refused'); }; });
      await press(page, '#table-copy');
      await page.waitForFunction(() => getSelection().toString().includes('UNABLE TO CONNECT'));
      // The recording is a file of its own, with everything that was said, for test/replay.mjs of obd2-mcp.
      await press(page, '#record summary');
      const saving = page.waitForEvent('download');
      await press(page, '#record-save');
      const file = await saving, record = await readFile(await file.path(), 'utf8');
      assert.match(file.suggestedFilename(), /^car-check-\d{4}-\d\d-\d\d-\d{4}\.txt$/);
      assert.ok((await text(page, 'record-status')).includes(file.suggestedFilename()));
      assert.ok(record.startsWith(`# obd2-mcp ${fields.version} `) && / > ATZ\n/.test(record) && / < UNABLE TO CONNECT/.test(record) && record.endsWith('\n# end\n'), record.slice(0, 400));
      assert.deepEqual([await kept(page), page.url()], [[0, 0, ''], `${address(lang)}#my-car`], 'nothing is kept, and the address does not say what was found');
      // The ignition is on now. The same adapter, without a dialog. It works, and that is no word about the car.
      await says(page, {});
      await press(page, '#check-again');
      await page.waitForFunction(works => document.querySelector('#verdict-text strong')?.textContent === works, t.works);
      assert.equal(await finding(page, 'works'), t.works);
      assert.ok((await text(page, 'verdict-text')).includes(t.state));
      assert.deepEqual([await leading(page), await page.locator('#tell details').evaluateAll(list => list.map(node => node.open)), await text(page, 'table-status'), await text(page, 'record-status')], [['read-now'], [false, false], '', '']);
      assert.ok(!(await form(page)).check.includes('P0420'), 'how many codes there are, but not which');
      await press(page, '#read-now');
      await shown(page, 'result');
      assert.deepEqual([await dialogs(page), await visible(page, 'why'), (await text(page, 'said')).includes('P0420')], [2, false, true]);
      assert.deepEqual([await text(page, 'verdict-text'), await text(page, 'sent'), await page.locator('#form').getAttribute('href')], ['', '', 'https://github.com/shoka-jp/obd2-mcp/issues/new?template=hardware-report.yml'], 'nothing of the check is left');
      // The car was read in full. Whoever begins again and closes the dialog has nothing to check: the button would ask the adapter of before.
      await press(page, '#again');
      await press(page, '#signs-no');
      await page.evaluate(() => { window.choose = async () => { throw new DOMException('No port selected by the user.', 'NotFoundError'); }; });
      await press(page, '#connect');
      await shown(page, 'problem');
      assert.equal(await visible(page, 'find-out'), false, 'after a complete reading');
      assert.deepEqual(asked.filter(url => !url.startsWith(base)), [], 'no other host is asked');
      await context.close();
    }
    { // A result that lacks parts: the button stands there. The question comes again, because the car may have been driven meanwhile.
      const { context, page, start } = await visit(lang, { prepare: dialog });
      await ready(page);
      await comeToTheButton(page, '#own-start', way);
      await plug(page, { way, loseAfter: 13 });
      await press(page, '#connect');
      await shown(page, 'result');
      const lacks = await text(page, 'gap');
      assert.ok(lacks && await visible(page, 'why') && await page.locator('#why').textContent() === t.ask);
      await press(page, '#why');
      assert.deepEqual([await visible(page, 'question'), await visible(page, 'find-out')], [true, false], 'first the question');
      await noValues(page, 'on the way to the check');
      await press(page, '#signs-no');
      assert.deepEqual([await focused(page), await visible(page, 'connect'), await visible(page, 'find-out')], ['ready-title', false, true], 'the four steps, and the one button that was asked for');
      // A port that was unplugged is another one for the browser: a dialog, this time. A Bluetooth LE device stays the same.
      if (near) await page.evaluate(() => { port.adapter.loseAfter = Infinity; }); else await plug(page, { way });
      await press(page, '#find-out');
      assert.equal(await finding(page, 'after a result'), t.works);
      assert.equal(await dialogs(page), near ? 1 : 2);
      // The result of before is not lost, and says again what it lacks. "Read again" means the reading. The answer to the question still holds:
      // the car has not been read since.
      await page.goBack();
      await shown(page, 'result');
      assert.deepEqual([await text(page, 'gap'), await visible(page, 'why'), await visible(page, 'verdict')], [lacks, true, false]);
      await press(page, '#again');
      assert.deepEqual([await visible(page, 'connect'), await visible(page, 'find-out')], [true, false]);
      // Whoever wants to check and closes the dialog can still do both.
      await page.goBack();
      await page.reload();
      await shown(page, 'result');
      await press(page, '#why');
      await press(page, '#signs-no');
      await choose(page, way);
      await page.evaluate(() => { window.choose = async () => { throw new DOMException('No port selected by the user.', 'NotFoundError'); }; });
      await press(page, '#find-out');
      await shown(page, 'problem');
      assert.deepEqual([await visible(page, 'connect'), await visible(page, 'find-out')], [true, true]);
      // Whoever has found out that theirs is of the other kind gets a dialog for that one, and not the adapter of before.
      await plug(page, { way, says: { ...off } });
      await press(page, '#connect');
      await shown(page, 'problem');
      const before = await dialogs(page), other = near ? 'paired' : 'near';
      await choose(page, other);
      await plug(page, { way: other });
      await press(page, '#find-out');
      assert.equal(await finding(page, 'of the other kind'), t.works);
      assert.equal(await dialogs(page), before + 1);
      // A practice car has no adapter that could be the reason.
      await page.goto(address(lang));
      await ready(page);
      await press(page, start);
      await shown(page, 'result');
      assert.equal(await visible(page, 'why'), false);
      await context.close();
    }
    { // Whoever checks while driving reads that first, and is asked again before the next try: the answer was for a car that stands.
      const { context, page } = await visit(lang, { prepare: dialog });
      const next = async (button, answers, said) => { await says(page, answers); await press(page, button); await page.waitForFunction(said => document.getElementById('verdict-text').textContent.includes(said), said); await finding(page, said); };
      const fail = async () => { await says(page, off); await press(page, '#connect'); await shown(page, 'problem'); };
      await ready(page);
      await comeToTheButton(page, '#own-start', way);
      await plug(page, { way });
      await fail();
      await listen(page);
      await next('#find-out', { '010D': '410D20' }, t.works);
      assert.deepEqual(await page.locator('#verdict > :visible').evaluateAll(list => list.map(({ id }) => id).slice(0, 3)), ['verdict-title', 'driving', 'verdict-text']);
      assert.match(await text(page, 'driving'), t.moving);
      assert.match((await heard(page)).at(-1), t.moving);
      await press(page, '#read-now');
      assert.deepEqual([await visible(page, 'question'), await visible(page, 'connect'), await text(page, 'driving')], [true, false, '']);
      await press(page, '#signs-no');
      // What is missing has its name, so that somebody can see whether it is the same again. When the report does not need it, reading leads.
      await fail();
      await next('#find-out', { '010C': 'CAN ERROR' }, t.lacks);
      assert.deepEqual([await leading(page), await visible(page, 'other'), await visible(page, 'driving')], [['check-again'], true, false]);
      await next('#check-again', { '06': 'CAN ERROR' }, t.enough);
      assert.deepEqual([await leading(page), await visible(page, 'other')], [['read-now'], false]);
      // The advice for a silent car is a borrowed adapter. The browser still lets the page have the one of before, which is not in the car any more.
      await next('#check-again', off, t.silent);
      assert.deepEqual([await small(page), await fits(page)], [[], true]);
      await page.evaluate(() => Object.assign(port, { busy: true, fails: 99 }));
      await plug(page, { way });
      const before = await dialogs(page);
      await press(page, '#other');
      assert.deepEqual([await focused(page), await visible(page, 'find-out'), await visible(page, 'connect'), await page.locator('[name=way]:checked').inputValue(), await dialogs(page)], ['prepare-title', true, false, way, before]);
      await press(page, '#find-out');
      assert.equal(await finding(page, 'a borrowed adapter'), t.works);
      assert.deepEqual([await dialogs(page), (await adapter(page)).sent.length > 50], [before + 1, true], 'the borrowed one was asked');
      await context.close();
    }
    { // Another app has the adapter; a device that is no adapter; one that says strange things for so long that the address has no room. They are
      // asked again for some seconds, so time runs only when the test lets it.
      const { context, page } = await visit(lang, { prepare: withClock }), run = ms => page.clock.runFor(ms);
      await ready(page);
      await page.clock.pauseAt(3600_000);
      await comeToTheButton(page, '#own-start', way);
      const strange = 'ÿ'.repeat(400);
      for (const [name, more, first] of [['busy', near ? { fails: 99 } : { busy: true, info: { usbVendorId: 0x1a86, usbProductId: 0x7523 } }, t.nobody], ['another device', { says: { '': 'login: ' } }, t.other], ...(near ? [['headphones', { layout: null }, t.unknown]] : []), ['a strange one', { says: { '': strange } }, t.other]]) {
        await plug(page, { way, ...more });
        await press(page, '#connect');
        await run(30_000);
        await shown(page, 'problem');
        const before = await dialogs(page);
        await press(page, '#find-out');
        await run(30_000);
        assert.equal(await finding(page, name), first, name);
        assert.deepEqual([await dialogs(page), await leading(page)], [before, ['read-now']], name);
        assert.ok((await adapter(page)).sent.every(command => command.startsWith('AT')), `${name}: nothing for a car goes to a device that is no adapter`);
        const { check, connection, adapter: names = '' } = await form(page);
        if (name === 'busy' && !near) assert.deepEqual([connection, names], ['USB (serial)', 'USB 1A86:7523'], 'what the browser says about the cable');
        if (name === 'headphones') assert.deepEqual((await adapter(page)).sent, []);
        assert.equal(check === undefined, name === 'a strange one', name);
        assert.ok(await fits(page), `${name}: whatever it says, the page is not wider than the screen`);
        assert.deepEqual([await page.locator('#sent-see').evaluate(node => node.open), await visible(page, 'table-status')], [!check, !check], `${name}: without room, the table is there to copy, and the page says so`);
        if (!check) { await press(page, '#table-copy'); await page.waitForFunction(() => navigator.clipboard.readText().then(copied => copied.startsWith('### obd2-mcp check') && copied.includes('¿Ã¿'))); }
        // "Choose the adapter and read" leads to the four steps, because perhaps it is another device, or another kind. What was chosen stands there.
        await press(page, '#read-now');
        assert.deepEqual([await focused(page), await visible(page, 'connect'), await visible(page, 'find-out'), await page.locator('[name=way]:checked').inputValue(), await dialogs(page)], ['prepare-title', true, false, way, before], name);
      }
      await context.close();
    }
    { // Text at 200 %, both themes, and a keyboard.
      const { context, page } = await visit(lang, { prepare: dialog, viewport: { width: 180, height: 422 }, colorScheme: 'dark' });
      await ready(page);
      await comeToTheButton(page, '#own-start', way);
      await plug(page, { way, says: { ...off, '01': [1500, 'UNABLE TO CONNECT'] } });
      await press(page, '#connect');
      await shown(page, 'problem');
      await fitsAtLarge(page, assert, 'both buttons');
      await page.locator('#connect').focus();
      await page.keyboard.press('Tab');
      assert.equal(await focused(page), 'find-out');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('#steps .now'));
      await fitsAtLarge(page, assert, 'while it checks');
      await finding(page, 'with a keyboard');
      await fitsAtLarge(page, assert, 'the finding');
      for (const next of ['check-again', 'read-now']) { await page.keyboard.press('Tab'); assert.equal(await focused(page), next); }
      for (const theme of ['dark', 'light']) {
        await page.evaluate(name => { document.documentElement.dataset.theme = name; }, theme);
        for (const selector of ['#verdict-text strong', '#verdict-text', '#check-again', '#read-now', '#other', '#tell p', '#tell summary', '#sent li', '#sent td', '#sent tbody th', '#sent thead th', '#form', '#record-save']) assert.ok(await contrast(page, selector) >= 4.5, `${selector}, ${theme}: ${await contrast(page, selector)}`);
      }
      await page.emulateMedia({ forcedColors: 'active' });
      for (const selector of ['#verdict-text', '#check-again', '#read-now', '#other', '#form', '#sent']) assert.ok(await page.locator(selector).evaluate(node => parseFloat(getComputedStyle(node).borderTopWidth) > 0), `${selector} has an edge without colours`);
      await context.close();
    }
  }
  for (const way of ['paired', 'near']) { // Time stands still here until the test lets it run: nobody answers, "stop" in every state, somebody who leaves, and an answer that is too old.
    const { context, page } = await visit('en', { prepare: withClock }), t = texts.en, near = way === 'near', run = ms => page.clock.runFor(ms);
    await ready(page);
    await page.clock.pauseAt(3600_000);
    await comeToTheButton(page, '#own-start', way);
    /** An adapter that cannot be opened at first. The next time it does what `more` says. */
    const fail = async ({ hangs = false, ...more }) => { await plug(page, { way, ...more, busy: true, fails: 99 }); await press(page, '#connect'); await run(5000); await shown(page, 'problem'); await page.evaluate(hangs => Object.assign(port, { busy: false, fails: 0, hangs }) && null, hangs); };
    // Nobody answers, at any speed: the page says for how long it has been trying, and the check says at the end that nobody is there.
    await fail({ says: { '': null } });
    await press(page, '#find-out');
    await shown(page, 'reading');
    await listen(page);
    if (!near) { // a port is asked at each speed first
      await run(8000);
      assert.match(await text(page, 'still'), /^Still connecting \([78] s\)\.$/);
      await run(4000);
    }
    await run(8000);
    assert.deepEqual([await text(page, 'step'), /^Still working \([5-8] s\)/.test(await text(page, 'still'))], ['1 of 9: whether the adapter answers', true]);
    await run(12_000);
    assert.equal(await finding(page, 'nobody'), t.nobody);
    assert.equal((await heard(page)).filter(line => line.startsWith('Still')).length, near ? 1 : 2, 'read out once for each step, not every second');
    await press(page, '#read-now');
    // "Stop" works at once, whatever the page is waiting for. Nothing is sent afterwards, and both buttons are there for the next try.
    for (const [name, more, ms] of [['it hangs', { hangs: true }, 3000], ['it looks for the speed', { says: { '': null } }, 5000], ['it waits for the car', { says: { '03': null } }, 4000]]) {
      await fail(more);
      await press(page, '#find-out');
      await run(ms);
      assert.equal(await visible(page, 'reading'), true, name);
      await press(page, '#stop');
      assert.match(await text(page, 'problem-text'), t.stopped, `${name}: at once`);
      assert.deepEqual([await visible(page, 'connect'), await visible(page, 'find-out')], [true, true], name);
      const { length } = (await adapter(page)).sent;
      await page.evaluate(() => port.let?.());
      await run(60_000);
      assert.deepEqual([(await adapter(page)).sent.length, (await adapter(page)).state, await visible(page, 'problem')], [length, 'closed', true], name);
    }
    // Right after "stop": the same adapter is checked as soon as it is free. A Bluetooth one gets a moment between two connections.
    await fail({ says: { '03': 3000 }, closing: 1500, info: { bluetoothServiceClassId: '00001101-0000-1000-8000-00805f9b34fb' } });
    await press(page, '#find-out');
    await run(2500);
    await press(page, '#stop');
    await press(page, '#find-out');
    await run(20_000);
    assert.equal(await finding(page, 'after a stop'), t.works);
    assert.match((await form(page)).connection, near ? /^Bluetooth LE only/ : /^Bluetooth classic/);
    // Ten minutes later the car may stand somewhere else: the page asks again, and then comes to the check.
    const before = await dialogs(page);
    await run(11 * 60_000);
    await press(page, '#check-again');
    assert.deepEqual([await visible(page, 'question'), await visible(page, 'verdict')], [true, false]);
    await press(page, '#signs-no');
    assert.deepEqual([await visible(page, 'find-out'), await visible(page, 'connect'), await dialogs(page)], [true, false, before]);
    // "Back" while it checks: the finding does not come any more, and the adapter is free.
    await says(page, { '03': 5000 });
    await press(page, '#find-out');
    await run(3000);
    assert.equal(await visible(page, 'reading'), true);
    await page.goBack();
    await run(30_000);
    assert.deepEqual([await visible(page, 'verdict'), await visible(page, 'start'), (await adapter(page)).state, await dialogs(page)], [false, true, 'closed', before]);
    // Another app or a locked phone hides the page while it checks: the adapter is free, and both buttons are there for the next try.
    await comeToTheButton(page, '#own-start', way);
    await fail({ says: { '03': null } });
    await press(page, '#find-out');
    await run(3000);
    assert.equal(await visible(page, 'reading'), true);
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    await run(5000);
    assert.deepEqual([(await adapter(page)).state, await visible(page, 'reading'), await visible(page, 'connect'), await visible(page, 'find-out')], ['closed', false, true, true]);
    await page.goBack();
    // A new start is a new first try.
    await comeToTheButton(page, '#own-start', way);
    assert.equal(await visible(page, 'find-out'), false);
    await context.close();
  }
  console.log(`OK: is it the adapter or the car, in ${((Date.now() - begun) / 1000).toFixed(0)} s: findings, one dialog, what is sent, a table without room, the recording, stop, ten minutes later, while driving, a borrowed adapter.`);
} finally { await close(); }
