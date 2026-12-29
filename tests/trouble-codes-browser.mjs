/**
 * The page that explains trouble codes (tools/trouble-codes*.html), in a real Jekyll build: node tests/trouble-codes-browser.mjs _site
 * tests/brief-browser.mjs starts this file at its end. What the explanations say is tested in trouble-codes.test.js.
 */
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { expand } from '../assets/js/trouble-codes-core.js';

const yaml = spawnSync('python3', ['-c', 'import json, sys, yaml; json.dump(yaml.safe_load(sys.stdin), sys.stdout)'], { input: await readFile(new URL('../_data/trouble_codes.yml', import.meta.url), 'utf8'), encoding: 'utf8', maxBuffer: 2 ** 24 });
assert.equal(yaml.status, 0, yaml.stderr);
const words = JSON.parse(yaml.stdout);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = resolve(process.argv[2] || '_site'), begun = Date.now();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  try {
    const path = resolve(root, decodeURIComponent(new URL(req.url, 'http://local').pathname).replace(/^\/automotive-ai-skills\//, ''));
    if (!path.startsWith(root + '/')) { res.writeHead(403).end(); return; }
    const file = await readFile(path); // before the answer begins: it can be missing
    res.writeHead(200, { 'Content-Type': `${types[extname(path)] || 'application/octet-stream'}; charset=utf-8` }).end(file);
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
await mkdir('browser-artifacts', { recursive: true });
const base = `http://127.0.0.1:${server.address().port}/automotive-ai-skills/`, address = lang => `${base}tools/trouble-codes${lang === 'ja' ? '.ja' : ''}.html`;
const browser = await chromium.launch({ headless: true });

async function visit(lang, { hash = '', ready = true, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'], ...options });
  const page = await context.newPage(), asked = [], errors = [];
  page.on('request', request => asked.push(request.url()));
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', line => line.type() === 'error' && errors.push(line.text()));
  await page.goto(address(lang) + hash);
  if (ready) await page.locator('html[data-ready=codes]').waitFor();
  return { context, page, asked, errors };
}
const look = async (page, typed) => { await page.fill('#code', typed); await page.press('#code', 'Enter'); };
/** What is shown: [the codes in the heading of the card, is it open, the codes of the lines that are left]. */
const cards = page => page.locator('#cards > details').evaluateAll(list => list.map(card => [card.querySelector('.numbers').textContent, card.open, [...card.querySelectorAll('[data-each]:not([hidden]) strong')].map(name => name.textContent.replace(/[:：]\s*$/, ''))]));
const list = page => page.locator('#all > details').evaluateAll(all => all.map(card => [card.id, card.open, card.hidden, card.querySelector('.numbers').textContent, card.querySelectorAll('[data-each][hidden], .each[hidden]').length, ...[...card.querySelectorAll('[data-each] strong')].map(name => name.textContent)]));
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const small = page => page.locator('main button:visible, main summary:visible, main input:visible, .examples a:visible').evaluateAll(all => all.filter(node => node.getBoundingClientRect().height < 44).map(node => node.textContent.trim()));

try {
  for (const lang of ['ja', 'en']) {
    const comma = lang === 'ja' ? '、' : ', ';
    { // The first screen of a small phone has the field and its button. Several codes: the urgent one first. The next question starts anew.
      const { context, page, asked, errors } = await visit(lang);
      await page.screenshot({ path: `browser-artifacts/trouble-codes-${lang}.png` });
      for (const id of ['h1', '#code', '#look button', '.examples']) { const { y, height } = await page.locator(id).boundingBox(); assert.ok(y + height <= 640, `${lang}: ${id} ends at ${y + height} px`); }
      assert.equal(await page.locator('#found').isVisible(), false);
      // Every sentence stands below its own heading, whole, and in the language of the page.
      const t = words.page[lang], said = text => (lang === 'ja' ? `「${text.replace(/。$/, '')}」` : `“${text}”`), all = list => list.map(one => one[lang]), colon = lang === 'ja' ? '：' : ': ';
      const parts = (html, tag) => page.evaluate(([html, tag]) => new DOMParser().parseFromString(html, 'text/html').querySelectorAll(tag === 'h3' ? '#all > details' : '.one-code').values().map(card => {
        const parts = {};
        let heading = 'top';
        for (const node of card.querySelectorAll(`${tag}, ${tag} ~ p:not(.small), li, .first, .only`)) {
          if (node.matches(tag)) heading = node.textContent; else if (!node.closest('.each')) (parts[heading] ||= []).push(node.textContent.trim());
        }
        return [card.id, card.querySelector('summary strong, h1').textContent, parts];
      }).toArray(), [html, tag]);
      const text = async url => (await context.request.get(url)).text(), printed = new Map((await parts(await text(address(lang)), 'h3')).map(([id, ...rest]) => [id, rest]));
      const own = await page.locator('#all .own-page a').evaluateAll(links => links.map(link => link.href));
      for (const [i, group] of words.groups.entries()) {
        const top = [...(group.only ? [t.only[group.only]] : []), ...(group.stop ? [t.stop_now + colon + group.stop[lang]] : [])];
        const said_there = { ...(top.length ? { top } : {}), [t.noticed]: [group.noticed[lang]], [group.away ? t.away : t.free]: all(group.free), [t.causes]: all(group.causes), [t.wait]: [group.wait[lang]], [t.ask]: all(group.ask).map(said), [t.hold]: [group.hold[lang]] };
        assert.deepEqual(printed.get(group.id), [group.name[lang], said_there], `${lang}: ${group.id}`);
        // The same words, open, on a page of its own for whoever comes from a search engine: when to stop, whether one may drive, and then the rest.
        assert.equal(own[i], `${base}codes/${group.id}${lang === 'ja' ? '.ja' : ''}.html`);
        const [[, title, { [t.drive]: drive, [t.next]: next, [t.shared_title]: codes, [t.about]: _, ...rest }]] = await parts(await text(own[i]), 'h2');
        assert.ok(title.endsWith(colon + group.name[lang]), title);
        assert.deepEqual(rest, said_there, own[i]);
        // With a code that is by itself a reason not to drive, the milder line is not there. If the group has others, too, a line names the one that is.
        const halts = expand(group.halt ?? '').filter(Boolean), some = halts.length > 0 && group.halt !== group.codes;
        if (halts.length) assert.equal(drive[0], (some ? halts.join(comma) + colon : '') + t.never, `${own[i]}: no is the first word below “May I drive?”`);
        assert.deepEqual(drive.slice(halts.length ? 1 : 0).map(line => line.split(/[：:]/)[0]), [t.light[0].name.slice(0, -1), ...(group.halt === group.codes ? [] : [t.light[1].name.slice(0, -1)])], own[i]);
        assert.equal(next.length, t.steps.length, own[i]);
        for (const code of expand(group.codes)) assert.ok(codes[0].includes(code), `${own[i]}: ${code}`);
      }
      assert.ok(await fits(page));
      assert.deepEqual(await small(page), []);
      const before = await list(page);
      assert.ok(before.length >= 17 && before.every(([, open]) => !open));
      await look(page, 'p0420 Ｐ０４３０ P0300');
      assert.deepEqual(await cards(page), [['P0300', true, ['P0300']], [`P0420${comma}P0430`, true, ['P0430']]]);
      assert.equal(await page.evaluate(() => document.activeElement.id), 'found-title', 'the reading position is at the answer');
      assert.ok((await page.locator('#found-title').boundingBox()).y < 200, 'and so is the screen');
      // When to stop with the most urgent of these codes stands right below the heading, once, and not a screen further down in its card.
      const urgent = await page.locator('#stop-first .first').boundingBox();
      assert.ok(urgent.y < 260 && urgent.y + urgent.height <= 640, `the danger is in sight: ${urgent.y} px`);
      assert.deepEqual([await page.locator('#stop-first .first').textContent(), await page.locator('#misfire .first').isVisible()], [`${t.stop_now}${colon}${words.groups.find(({ id }) => id === 'misfire').stop[lang]}`, false]);
      // May I drive? That stands above every explanation, in the words of the list for a light without a code. The way to the card takes the codes along.
      const drive = await page.locator('#found > ul > li:not(#never)').evaluateAll(list => list.map(node => node.textContent.trim())), without = await page.locator('#where li').evaluateAll(list => list.map(node => node.textContent.trim()));
      assert.deepEqual([drive.length, drive, await page.locator('#found > ul').isVisible()], [2, without.slice(0, 2), true]);
      for (const [i, line] of without.entries()) assert.ok(line.startsWith(`${t.light[i].name}${lang === 'en' ? ' ' : ''}${t.light[i].text}`), line); // Liquid prints no block that holds only a space
      assert.equal(await page.locator('#found-title').textContent(), `P0420${comma}P0430${comma}P0300`, 'the names of several stand on their cards');
      assert.equal(new URL(await page.locator('#next a[href*="symptom-card"]').evaluate(link => link.href)).hash, '#P0420,P0430,P0300');
      assert.match(await page.locator('#said').textContent(), /2/);
      assert.equal(page.url(), `${address(lang)}#P0420,P0430,P0300`);
      // Somebody who reads English at a counter in Japan shows the same questions in Japanese, and the other way round.
      const other = lang === 'ja' ? 'en' : 'ja', [counter] = await Promise.all([context.waitForEvent('page'), page.locator('#cards .counter a').first().tap()]);
      await counter.locator('html[data-ready=codes]').waitFor();
      assert.equal(counter.url(), `${address(other)}#misfire`);
      assert.deepEqual(await counter.locator('details[open]').evaluateAll(list => list.map(({ id }) => id)), ['misfire']);
      await counter.close();
      assert.ok((await page.locator('.doc-langs a').evaluateAll(links => links.map(link => link.hash))).every(hash => hash === '#P0420,P0430,P0300'), 'the same codes in the other language, for the counter');
      assert.equal((await list(page)).length, before.length - 2, 'each explanation stands on the page once');
      await page.screenshot({ path: `browser-artifacts/trouble-codes-found-${lang}.png` });
      // One button copies a question for an AI with the codes in it. When the browser refuses, the text can be copied by hand.
      await page.locator('#ai').tap();
      await page.waitForFunction(() => document.getElementById('ai-said').textContent);
      const question = await page.evaluate(() => navigator.clipboard.readText());
      assert.ok(question.includes(`P0420${comma}P0430${comma}P0300`) && !question.includes('CODES') && await page.locator('#question').isHidden());
      await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('refused'); }; });
      await page.locator('#ai').tap();
      await page.locator('#question').waitFor({ state: 'visible' });
      assert.equal(await page.locator('#question').inputValue(), question);
      // With a code that is by itself a reason not to drive, nobody reads to ask whether they may drive to the workshop; with its neighbor they do.
      for (const [code, milder] of [['P0217', false], ['P0171', true], ['P0171 P0524', false], ['P0520', true]]) {
        await look(page, code);
        assert.deepEqual([await page.locator('#only-orange').isVisible(), await page.locator('#never').isVisible()], [milder, !milder], code);
        if (!milder) assert.equal(await page.locator('#never').textContent(), code.split(' ').at(-1) + colon + t.never);
      }
      // Codes that nobody can explain here say so, and no other card is left from before.
      await look(page, 'P1171');
      assert.deepEqual((await cards(page)).map(([code]) => code), ['P1171']);
      assert.equal(await page.locator('#found-title').textContent(), `P1171${colon}${t.others.maker.name}`, 'the answer to “what does it mean?” is the first thing there');
      assert.equal(await page.locator('#cards > details').getAttribute('id'), 'maker');
      await page.locator('#ai').tap();
      await page.locator('#question').waitFor({ state: 'visible' });
      assert.deepEqual((await page.locator('#question').inputValue()).match(/[PCBU]\d{4}/g), ['P1171'], 'the question is about these codes, not about those before');
      await look(page, 'P0999');
      assert.deepEqual([await page.locator('#cards > details').getAttribute('id'), await page.locator('#cards > details').isVisible()], ['unlisted', true]);
      // No code: a sentence, nothing else, and the list is as it was at the beginning.
      for (const wrong of ['2019年', '']) {
        await look(page, wrong);
        assert.equal(new URL(await page.locator('#next a[href*="symptom-card"]').evaluate(link => link.href)).hash, '', 'and no code goes along');
        assert.equal(await page.locator('#found').isVisible(), false);
        assert.ok((await page.locator('#said').textContent()).includes('P0420'));
        assert.deepEqual(await list(page), before);
      }
      for (const link of await page.locator('.examples [data-code]').all()) {
        const code = await link.textContent();
        await link.tap();
        assert.deepEqual((await cards(page)).map(([shown, open]) => [shown, open]), [[code, true]], code);
        assert.equal(await page.locator('#code').inputValue(), code);
      }
      // Somebody has no code, only the light: one tap leads to what to do, and from there to whom to call.
      await page.locator('.only-light').tap();
      assert.ok((await page.locator('#where').boundingBox()).y < 640 && await page.locator('#where li').count() === 4);
      assert.equal(await page.locator('#where li a').first().getAttribute('href'), await page.locator('.stop a').getAttribute('href'), 'danger first, and whom to call');
      assert.match(decodeURI(await page.locator('#where li a').nth(1).getAttribute('href')), lang === 'ja' ? /car-stopped\.ja\.html#オレンジの警告灯$/ : /car-stopped\.html#an-orange-warning-light$/);
      // The start page leads straight to the line on an inspection.
      await page.evaluate(() => { location.hash = '#inspection'; });
      assert.ok((await page.locator('#inspection').boundingBox()).y < 300 && (await page.locator('#inspection').textContent()).startsWith(t.light[3].name));
      // On paper: the answer, not the field and not the whole list.
      await page.emulateMedia({ media: 'print' });
      assert.deepEqual([await page.locator('#cards').isVisible(), await page.locator('#all').isVisible(), await page.locator('#look').isVisible(), await page.locator('.stop').isVisible()], [true, false, false, true]);
      await page.emulateMedia({ media: 'screen' });
      assert.deepEqual(asked.filter(url => !url.startsWith(base)), [], 'no other host is asked');
      assert.deepEqual(asked.filter(url => /[PCBU]\d{4}/i.test(url.split('#')[0].replace(/\?v=[\da-f]+$/, ''))), [], 'and no address names a code');
      assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, '']);
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // An address with codes or with the name of a group opens it, also while the page is open.
      const { context, page } = await visit(lang, { hash: '#P0171,P0300' });
      assert.deepEqual((await cards(page)).map(([code]) => code), ['P0300', 'P0171']);
      assert.equal(await page.locator('#code').inputValue(), 'P0171 P0300');
      await page.evaluate(() => { location.hash = '#p0456'; });
      await page.waitForFunction(() => document.querySelector('#cards .numbers').textContent === 'P0456');
      await context.close();
      const group = await visit(lang, { hash: '#lean' });
      assert.deepEqual([await group.page.locator('#lean').evaluate(card => card.open), await group.page.locator('#found').isVisible()], [true, false]);
      await group.context.close();
    }
    { // Without a script: no field that does nothing, and every explanation opens by a tap.
      const { context, page } = await visit(lang, { ready: false, javaScriptEnabled: false });
      assert.deepEqual([await page.locator('#look').isVisible(), await page.locator('#found').isVisible(), await page.locator('#lean').isVisible()], [false, false, true]);
      await page.locator('#lean summary').tap();
      assert.ok(await page.locator('#lean h3').first().isVisible());
      for (const link of await page.locator('.examples a').all()) assert.equal(await page.locator(await link.getAttribute('href')).count(), 1);
      await context.close();
    }
    { // The page of one group: when to stop stands on the first screen of a small phone. It works without a script and fits on paper.
      const { context, page, errors } = await visit(lang, { javaScriptEnabled: false, ready: false });
      await page.goto(`${base}codes/oil-pressure${lang === 'ja' ? '.ja' : ''}.html`);
      const stop = await page.locator('.one-code .first').boundingBox();
      assert.ok(stop.y + stop.height <= 640, `${lang}: when to stop ends at ${stop.y + stop.height} px`);
      assert.deepEqual(await page.locator('.doc-langs a').evaluateAll(links => links.map(link => link.getAttribute('href').split('/').pop())), ['oil-pressure.html', 'oil-pressure.ja.html']);
      await page.screenshot({ path: `browser-artifacts/code-page-${lang}.png` });
      for (const width of [360, 180]) {
        await page.setViewportSize({ width, height: 640 });
        assert.ok(await fits(page), `${lang}: the page of one group at ${width} px`);
      }
      assert.deepEqual(errors.filter(error => !/fonts\.g|ERR_/.test(error)), []);
      await context.close();
    }
    for (const [name, options] of [['320 px', { viewport: { width: 320, height: 568 } }], ['200 %', { viewport: { width: 180, height: 320 } }]]) { // Everything open, also with a wider font than ours.
      const { context, page } = await visit(lang, options);
      await look(page, 'P0171 P0174 P0300 P0420');
      await page.locator('main details').evaluateAll(all => all.forEach(node => { node.open = true; }));
      assert.ok(await fits(page), `${lang} ${name}`);
      await page.addStyleTag({ content: '* { font-family: "DejaVu Sans", Verdana, sans-serif !important; }' });
      assert.ok(await fits(page), `${lang} ${name} with a wide font`);
      await context.close();
    }
  }
  console.log(`OK: the explanations of trouble codes, in ${((Date.now() - begun) / 1000).toFixed(0)} s: how a code is typed, danger first, what nobody can explain here, the question for an AI, the address, paper, no script, 200 %.`);
} finally { await browser.close(); server.close(); }
