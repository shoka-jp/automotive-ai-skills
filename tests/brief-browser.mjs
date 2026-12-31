/** Run against a real Jekyll build: node tests/brief-browser.mjs _site */
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { coverage, LONGEST, makeBrief, messages, selectReferences } from '../assets/js/brief-core.js';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = resolve(process.argv[2] || '_site');
// The page must show one card for each reference that the selection gives; which ones these are is tested in brief.test.js.
const data = JSON.parse(await readFile(resolve(root, 'assets/data/vehicle-brief.json'), 'utf8'));
const carPages = JSON.parse(await readFile(new URL('../_data/cars.json', import.meta.url), 'utf8'));
const { makers, texts } = data.recall_lookups;
const cardsFor = (vehicle, code, year) => {
  const { length } = selectReferences(data, { vehicle, code, year, market: 'Japan', chosen: true }).references;
  assert.ok(length > 0, `${vehicle} ${code} ${year}: the example needs a reference`);
  return length;
};
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    const path = resolve(root, pathname.replace(/^\/automotive-ai-skills\//, '') || 'index.html');
    if (!path.startsWith(root + '/')) { res.writeHead(403).end(); return; }
    const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' }[extname(path)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime + '; charset=utf-8' }).end(await readFile(path));
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/automotive-ai-skills/`;
const browser = await chromium.launch({ headless: true });
// Two fonts come from another company. The pages are tested without them: whether they arrive in time would change what fits, and with it the result.
const { newContext } = browser;
browser.newContext = async options => { const own = await newContext.call(browser, options); await own.route('https://fonts.googleapis.com/**', route => route.abort()); return own; };
const context = await browser.newContext({ viewport: { width: 1365, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
// "Back" from a card gives the keyboard position back to the line that led there. The browser tells the page about it a moment later.
const returned = (own, line) => own.waitForFunction(at => document.activeElement === [...document.querySelectorAll('#overview ol > li > a')].at(at), line, { timeout: 5000 });
// site.css scrolls smoothly. The next step comes when the page stands still, as with a person.
const still = own => own.evaluate(() => new Promise(done => { let last = -1, same = 0; const look = () => { same = scrollY === last ? same + 1 : 0; last = scrollY; if (same > 5) done(); else requestAnimationFrame(look); }; look(); }));
// This goes for every tap. Playwright scrolls to its target and taps while a slow machine still moves the page: the click then hits what comes by.
const touch = Object.getPrototypeOf(page.locator('html')), { tap } = touch;
touch.tap = async function (options) { await this.scrollIntoViewIfNeeded(); await still(this.page()); await tap.call(this, options); };
const versionedAssets = new Set(['brief-ui.js', 'brief-core.js', 'vehicle-brief.json', 'brief.css']);
const loadedVersions = new Map();
// Simulate old unversioned responses still being cached after a deployment.
await page.route('**/assets/**', async route => {
  const url = new URL(route.request().url());
  const name = url.pathname.split('/').pop();
  if (versionedAssets.has(name)) {
    const version = url.searchParams.get('v');
    if (!version) {
      await route.fulfill({ status: 410, contentType: 'text/plain', body: 'Stale unversioned asset' });
      return;
    }
    loadedVersions.set(name, version);
  }
  await route.continue();
});
try {
  for (const lang of ['en', 'ja']) {
    loadedVersions.clear();
    await page.goto(base + `tools/vehicle-brief${lang === 'ja' ? '.ja' : ''}.html`);
    await page.locator('[data-demo=nbox]').waitFor({ state: 'visible' });
    // The menu of the site and the links to the other languages, as on the other pages.
    assert.equal(await page.locator('.shell-nav').getByRole('link', { name: lang === 'ja' ? '車種別のリコール' : 'Recalls by car', exact: true }).count(), 1);
    assert.deepEqual(await page.locator('.doc-langs a').evaluateAll(links => links.map(a => [a.hreflang, a.getAttribute('aria-current'), a.href.split('/').pop()])),
      [['en', lang === 'en' ? 'page' : null, 'vehicle-brief.html'], ['ja', lang === 'ja' ? 'page' : null, 'vehicle-brief.ja.html']]);
    await page.waitForFunction(() => !document.querySelector('[data-demo=nbox]').disabled);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('[data-demo=nbox]');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'result-title');
    // site.css uses smooth scrolling, so focus can move before scrolling finishes. The first phone screen of the brief must show
    // the first step too, the link to the maker's lookup.
    await page.waitForFunction(() => {
      const [title, link] = ['#result-title', '#lookup a'].map(name => document.querySelector(name).getBoundingClientRect());
      return title.top >= 0 && link.top > title.bottom && link.bottom <= window.innerHeight;
    }, null, { timeout: 5000 });
    await page.setViewportSize({ width: 1365, height: 1000 });
    assert.deepEqual(errors, [], 'The sample should render without a browser exception');
    assert.deepEqual(new Set(loadedVersions.keys()), versionedAssets);
    assert.equal(new Set(loadedVersions.values()).size, 1, 'UI, core, data and styles must share the deployment version');
    assert.ok((await page.locator('#output').inputValue()).includes('5423'));
    // The page itself must say that other recalls are possible, and lead to the official list for this type code.
    assert.match(await page.locator('#selection-status').textContent(), lang === 'ja' ? /すべて載せたものではありません/ : /not a complete list/);
    assert.equal(await page.locator('#more-sources a').first().getAttribute('href'),
      'https://renrakuda.mlit.go.jp/renrakuda/ris-search-result-car.html?selCarTp=1&model_name=-JF3');
    // The first step stands above everything else: Honda's own lookup, in a new tab so that the brief stays, and its phone number.
    const lookup = page.locator('#lookup a');
    assert.deepEqual(await lookup.evaluateAll(links => links.map(a => [a.textContent, a.getAttribute('href'), a.target])), [
      [lang === 'ja' ? 'ホンダのリコール対象検索 →' : 'Honda recall lookup for cars sold in Japan (in Japanese) →', makers.Honda.url, '_blank'],
      [makers.Honda.phone, 'tel:' + makers.Honda.phone.replaceAll('-', ''), '']]);
    const step = await page.locator('#lookup').textContent();
    for (const words of [texts[lang].title, texts[lang].nothing, texts[lang].private]) assert.ok(step.includes(words), words);
    // What an answer means opens from one line. The line itself says that nothing found is no proof.
    assert.deepEqual(await page.locator('#lookup details').evaluateAll(nodes => nodes.map(node => [node.open, node.querySelector('summary').textContent])),
      [[false, lang === 'ja' ? '結果の読み方（何も出なくても、リコールがない証明にはなりません）' : 'How to read the answer (nothing found is no proof that there is no recall)']]);
    assert.ok(await page.locator('#lookup').getByText(texts[lang].private).isVisible(), 'where to enter the number');
    assert.equal(await page.getByRole('region', { name: await page.locator('#lookup h3').textContent() }).count(), 1, 'A screen reader names the box');
    assert.deepEqual(await page.locator('#lookup, #overview, #workflow-checks, #more-sources').evaluateAll(nodes => nodes.map(node => node.id)), ['lookup', 'overview', 'workflow-checks', 'more-sources']);
    assert.ok((await page.locator('#output').inputValue()).includes('5613'));
    // The 2019 JF3 sample attaches the fuel-pump (5423), EGR (5613) and fuel-pump rework (5823) recalls.
    // Wrong-packing recall 5667 lists JF4 rows only, so it is named in the text but gets no card.
    assert.equal(await page.locator('.reference-card').count(), 3);
    // The overview above names each of them with its filing date, the newest first, and a tap leads to its card.
    const lines = page.locator('#overview ol > li > a');
    assert.deepEqual(await lines.locator('strong').allTextContents(), lang === 'ja'
      ? ['リコール 5823（2026年5月28日届出）', 'リコール 5613（2025年1月31日届出）', 'リコール 5423（2023年12月8日届出）']
      : ['Recall 5823 (filed 2026-05-28)', 'Recall 5613 (filed 2025-01-31)', 'Recall 5423 (filed 2023-12-08)']);
    assert.equal(await page.locator('#overview h3').textContent(), lang === 'ja' ? '確認したいリコールなど（新しい順）' : 'Recalls and other notices to ask about (newest first)');
    await page.setViewportSize({ width: 390, height: 844 });
    const card = page.locator('.reference-card').last();
    assert.equal(await card.isVisible(), false);
    await lines.last().click();
    assert.equal(await card.isVisible(), true);
    assert.equal(await lines.last().evaluate(node => document.activeElement === node), true, 'The keyboard position stays at the line');
    assert.match(await card.locator('.small').textContent(), lang === 'ja' ? /^届出番号：5423（2023年12月8日届出） · / : /^Notice IDs: 5423 \(filed 2023-12-08\) · /);
    assert.equal(await page.getByRole('article', { name: await card.locator('h4').textContent() }).count(), 1, 'A screen reader names the card');
    await page.goBack();
    await returned(page, -1);
    assert.equal(await page.locator('#result').isVisible(), true, 'The brief stays open');
    await page.setViewportSize({ width: 1365, height: 1000 });
    assert.ok((await page.locator('#output').inputValue()).includes('5823'));
    assert.match(await page.locator('#output').inputValue(), lang === 'ja' ? /^- リコール 5667（/m : /^- Recall 5667 \(/m);
    assert.match(await page.locator('#reference-count').textContent(), lang === 'ja' ? /別の型式・年の1件/ : /1 for other codes or years/);
    assert.deepEqual(await page.locator('#workflow-checks li').allTextContents(), data.workflows.find(({ id }) => id === 'buy').checks[lang]);
    await page.click('#copy-checklist');
    const checklist = await page.locator('#checklist-output').inputValue();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), checklist);
    assert.ok(checklist.includes('5423'));
    assert.ok(!checklist.includes(lang === 'ja' ? '## AIへの依頼' : '## Instructions for the assistant'));
    // Saving, sharing and printing stand behind one line, and copying outside of it.
    for (const id of ['download-checklist', 'download', 'share', 'print', 'omit-notes']) assert.equal(await page.locator('#' + id).isVisible(), false, id);
    await page.click('#keep summary');
    const checklistDownload = page.waitForEvent('download');
    await page.click('#download-checklist');
    const checklistFile = await checklistDownload;
    assert.equal(checklistFile.suggestedFilename(), `vehicle-checklist-nbox-${lang}.txt`);
    assert.equal(await readFile(await checklistFile.path(), 'utf8'), checklist);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#print-output').isVisible(), true);
    assert.equal(await page.locator('#print-output').textContent(), checklist);
    for (const box of await page.locator('.workflow-checklist').all()) {
      assert.equal(await box.isVisible(), false, 'Print should not duplicate the checklist');
    }
    await page.emulateMedia({ media: 'screen' });
    // The question to paste is short enough for a free AI app; the file has the full references.
    await page.click('#copy');
    const pasted = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(pasted, await page.locator('#output').inputValue());
    assert.ok(pasted.includes('5423') && pasted.length <= LONGEST[lang], String(pasted.length));
    const download = page.waitForEvent('download');
    await page.click('#download');
    const file = await download;
    assert.match(file.suggestedFilename(), /vehicle-brief-nbox-/);
    const aiFile = await readFile(await file.path(), 'utf8');
    for (const { localized } of selectReferences(data, { vehicle: 'nbox', code: 'JF3', year: '2019', market: 'Japan', chosen: true }).references) {
      for (const words of [localized[lang].scope, localized[lang].issue, ...localized[lang].checks]) assert.ok(aiFile.includes(words), words);
    }
    assert.ok(aiFile.includes(lang === 'ja' ? '## AIへの依頼' : '## Instructions for the assistant'));
    await page.fill('#context', 'PRIVATE CUSTOMER NOTE');
    await page.fill('#concern', '<img src=x onerror="window.injected=true">');
    assert.equal(await page.locator('#result').isVisible(), false);
    const requested = [];
    page.on('request', request => requested.push(request.url()));
    await page.click('#generate');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'result-title', 'Building a brief should focus the result');
    const fullPrompt = await page.locator('#output').inputValue();
    const fullChecklist = await page.locator('#checklist-output').inputValue();
    assert.ok(fullPrompt.includes('PRIVATE CUSTOMER NOTE') && fullPrompt.includes('window.injected=true'));
    assert.ok(fullChecklist.includes('PRIVATE CUSTOMER NOTE') && fullChecklist.includes('window.injected=true'));
    assert.equal(await page.locator('#omit-notes').isChecked(), false);
    await page.check('#omit-notes');
    const sharedChecklist = await page.locator('#checklist-output').inputValue();
    assert.ok(!sharedChecklist.includes('PRIVATE CUSTOMER NOTE') && !sharedChecklist.includes('window.injected=true'));
    assert.ok(sharedChecklist.includes(lang === 'ja' ? '【共有用に省略】' : '[Omitted for sharing]'));
    assert.ok(sharedChecklist.includes('2019') && sharedChecklist.includes('5423'), 'Vehicle details and references remain');
    assert.equal(await page.locator('#output').inputValue(), fullPrompt, 'Omission does not change the AI prompt');
    await page.click('#copy-checklist');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), sharedChecklist);
    const sharedDownload = page.waitForEvent('download');
    await page.click('#download-checklist');
    assert.equal(await readFile(await (await sharedDownload).path(), 'utf8'), sharedChecklist);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#print-output').textContent(), sharedChecklist);
    // Only the text of the checklist is printed, even with the box for saving open.
    assert.deepEqual(await page.locator('body *').evaluateAll(nodes => nodes.filter(node => !node.children.length && node.textContent.trim() && node.checkVisibility()).map(node => node.id)), ['print-output']);
    await page.emulateMedia({ media: 'screen' });
    await page.click('#copy');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), fullPrompt);
    await page.uncheck('#omit-notes');
    assert.equal(await page.locator('#checklist-output').inputValue(), fullChecklist, 'Turning omission off restores the checklist');
    await page.check('#omit-notes');
    await page.fill('#context', 'NEW PRIVATE HISTORY');
    assert.equal(await page.locator('#result').isVisible(), false);
    await page.click('#generate');
    assert.equal(await page.locator('#omit-notes').isChecked(), true);
    assert.ok(!(await page.locator('#checklist-output').inputValue()).includes('NEW PRIVATE HISTORY'));
    assert.ok((await page.locator('#output').inputValue()).includes('NEW PRIVATE HISTORY'));
    await page.uncheck('#omit-notes');
    assert.ok((await page.locator('#checklist-output').inputValue()).includes('NEW PRIVATE HISTORY'));
    await page.click('#share');
    const shared = await page.locator('#share-value').inputValue();
    assert.ok(!shared.includes('PRIVATE') && !shared.includes('2019') && !shared.includes('img'));
    assert.equal(await page.evaluate(() => window.injected), undefined);
    assert.equal(requested.filter(x => x.includes('PRIVATE') || x.includes('img')).length, 0);
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    // A browser saves what stands in a box with its open tabs, on the disk, but not out of a form with autocomplete="off". Both texts have the notes.
    assert.deepEqual(await page.locator('#checklist-output, #output').evaluateAll(boxes => boxes.map(box => box.form?.autocomplete)), ['off', 'off']);
    await page.selectOption('#market', 'other');
    await page.click('#generate');
    assert.equal(await page.locator('.reference-card').count(), 0);
    assert.equal(await page.locator('#overview').textContent(), '');
    assert.ok(!(await page.locator('#output').inputValue()).includes('5423'));
    assert.equal(await page.locator('#more-sources a').count(), 0, 'Japanese recall lists do not fit a car from another market');
    assert.equal(await page.locator('#lookup').textContent(), '', 'nor do the lookups of the makers in Japan');
    await page.selectOption('#vehicle', 'other');
    await page.selectOption('#market', 'Japan');
    await page.fill('#vehicleName', 'Custom car');
    // A car that is not in the list still gets the official list for its code, in a new tab.
    assert.equal(await page.locator('#code').isVisible(), false);
    await page.fill('#customCode', 'daa-zvw30');
    await page.click('#generate');
    assert.match(await page.locator('#more-sources a').first().getAttribute('href'), /model_name=DAA-ZVW30$/);
    assert.equal(await page.locator('#more-sources a').first().getAttribute('target'), '_blank');
    // If the list does have the code, the page says so and leaves the choice to the reader.
    await page.fill('#customCode', 'ABA-SE3P');
    await page.click('#generate');
    assert.match(await page.locator('#result-scope').textContent(), /RX-8 SE3P/);
    await page.fill('#customCode', '');
    await page.click('#generate');
    assert.ok((await page.locator('#output').inputValue()).includes('Custom car'));
    // Without a known maker two links lead to all lookups; a maker in the typed name gives its own one.
    const lookups = () => page.locator('#lookup a').evaluateAll(links => links.map(a => a.target + ' ' + a.href));
    assert.deepEqual(await lookups(), ['_blank https://www.jaspa.or.jp/portals/recallsearch/index.html',
      `_blank https://shoka-jp.github.io/automotive-ai-skills/docs/recall-lookups${lang === 'ja' ? '.ja' : ''}.html`]);
    await page.fill('#vehicleName', lang === 'ja' ? '2020年式 トヨタ カローラ' : '2020 Toyota Corolla');
    await page.click('#generate');
    assert.deepEqual(await lookups(), ['_blank ' + makers.Toyota.url, ' tel:' + makers.Toyota.phone.replaceAll('-', '')]);
    await page.fill('#vehicleName', 'Custom car');
    // A missing model profile must still give visible, goal-specific questions.
    const questionSets = new Set();
    for (const task of ['buy', 'symptom', 'recall', 'maintenance', 'estimate', 'sell']) {
      await page.selectOption('#task', task);
      assert.equal(await page.locator('#result').isVisible(), false);
      await page.click('#generate');
      assert.equal(await page.locator('.reference-card').count(), 0);
      assert.equal(await page.locator('#workflow-checks').isVisible(), true);
      const { checks, guide } = data.workflows.find(({ id }) => id === task);
      assert.equal(await page.locator('#workflow-checks li').count(), checks[lang].length);
      // Whoever buys or sells finds what to get in writing right below the questions, and whose car does not go on finds whom to call before everything else.
      const guides = page.locator('#danger a[href*="/docs/"], #workflow-checks + #guide-link').filter({ visible: true });
      assert.equal(await guides.count(), guide ? 1 : 0, task);
      if (guide) assert.deepEqual(await guides.evaluate(a => [a.textContent, a.getAttribute('href')]), [(task === 'symptom' ? messages[lang].whom : guide[lang].title) + ' →', '../' + guide[lang].path]);
      questionSets.add(await page.locator('#workflow-checks').textContent());
      await page.click('#copy-checklist');
      const plain = await page.evaluate(() => navigator.clipboard.readText());
      assert.ok(plain.includes('Custom car'));
      assert.ok(plain.includes(messages[lang]['no-profile']));
      assert.ok(!(await page.locator('#workflow-link').getAttribute('href')).includes('undefined'));
    }
    assert.equal(questionSets.size, 6);
    // The samples stand where the checklist comes, as long as there is none.
    assert.equal(await page.locator('#samples').isVisible(), false);
    await page.click('#clear-inputs');
    await page.click('[data-demo=serena]');
    assert.ok((await page.locator('#output').inputValue()).includes('5268'));
    await page.fill('#year', '2014');
    await page.click('#generate');
    assert.equal(await page.locator('.reference-card').count(), 0);
    await page.click('#clear-inputs');
    await page.click('[data-demo=cx5]');
    assert.ok((await page.locator('#output').inputValue()).includes('3997'));
    // A code with two production windows is offered once. In the year after the first window, the car may have been built the year before.
    await page.selectOption('#vehicle', 'spacia-mk53s');
    assert.deepEqual(await page.locator('#code option').evaluateAll(o => o.map(x => x.value)), ['', 'MK53S']);
    await page.fill('#year', '2021');
    for (const code of ['', 'MK53S']) {
      await page.selectOption('#code', code);
      await page.click('#generate');
      assert.equal(await page.locator('.reference-card').count(), 1);
      assert.match(await page.locator('.reference-card .small').first().textContent(), lang === 'ja' ? /5843（.*届出、2020年までに製造された車が対象）/ : /5843 \(filed .*, for cars built in 2020 or earlier\)/);
      // One line for each note: this one is easy to miss at the end of a long paragraph.
      const notes = await page.locator('#selection-status p').allTextContents();
      assert.equal(notes.length, 3, notes.join('\n'));
      assert.match(notes[2], lang === 'ja' ? /^2021年が初度登録年なら/ : /^If 2021 is the year of registration/);
    }
    await page.fill('#year', '2022');
    await page.click('#generate');
    assert.equal(await page.locator('.reference-card').count(), 1);
    assert.ok((await page.locator('#output').inputValue()).includes('5843'));
    // Of an entry with several notices the page shows only those that can apply to the car, and names the others as such.
    await page.selectOption('#vehicle', 'rx8-se3p');
    await page.fill('#year', '2005');
    await page.click('#generate');
    assert.deepEqual(await page.locator('#overview ol > li > a strong').allTextContents(), lang === 'ja'
      ? ['リコール 5920（2026年12月10日届出）', 'リコール 4045（2017年6月1日届出）', 'リコール 3916（2016年10月27日届出）', 'リコール 3585（2015年6月4日届出）']
      : ['Recall 5920 (filed 2026-12-10)', 'Recall 4045 (filed 2017-06-01)', 'Recall 3916 (filed 2016-10-27)', 'Recall 3585 (filed 2015-06-04)']);
    const small = await page.locator('.reference-card').last().locator('.small').allTextContents();
    assert.match(small[0], /3585/);
    assert.doesNotMatch(small[0], /3580|3769|4594|4595/);
    assert.equal(small[1], (lang === 'ja' ? 'この資料のほかの届出（別の車や製造時期が対象）：' : 'Other notices in this entry, for other cars or build dates: ') + '3580, 3769, 4594, 4595');
    // Whoever does not know the production year may enter the year of first registration.
    assert.match(await page.locator('#year-hint').textContent(), lang === 'ja' ? /不明なら初度登録年でも可/ : /If unknown, enter the year of first registration/);
    // In the year after its last build year a notice stays, and its line and its card say up to when its cars were built.
    await page.fill('#year', '2009');
    await page.click('#generate');
    assert.deepEqual(await page.locator('#overview ol > li > a strong').allTextContents(), lang === 'ja'
      ? ['リコール 5920（2026年12月10日届出）', 'リコール 5013（2021年9月24日届出）、3916（2016年10月27日、2008年までに製造された車が対象）',
        'リコール 4045（2017年6月1日届出、2008年までに製造された車が対象）', 'リコール 3585（2015年6月4日届出、2008年までに製造された車が対象）']
      : ['Recall 5920 (filed 2026-12-10)', 'Recalls 5013 (filed 2021-09-24), 3916 (2016-10-27, for cars built in 2008 or earlier)',
        'Recall 4045 (filed 2017-06-01, for cars built in 2008 or earlier)', 'Recall 3585 (filed 2015-06-04, for cars built in 2008 or earlier)']);
    assert.match(await page.locator('.reference-card').last().locator('.small').first().textContent(), lang === 'ja' ? /2008年までに製造された車が対象/ : /for cars built in 2008 or earlier/);
    // After the last production year too, a vehicle chosen from the list needs no model code: its label names the generation.
    // A reference without a number says up to when its cars were built beside its kind.
    await page.selectOption('#vehicle', 'wagon-r');
    await page.fill('#year', '2013');
    await page.click('#generate');
    assert.equal(await page.locator('#code').inputValue(), '');
    assert.equal(await page.locator('.reference-card').count(), cardsFor('wagon-r', '', '2013'));
    assert.equal(await page.locator('.reference-kind').last().textContent(), lang === 'ja'
      ? '保証期間延長（リコールではありません）。2012年までに製造された車が対象' : 'Warranty extension — not a recall; for cars built in 2012 or earlier');
    // A profile with several notices shows one card per notice.
    await page.selectOption('#vehicle', 'serena-c27-epower');
    await page.selectOption('#code', 'HFC27');
    await page.fill('#year', '2019');
    await page.click('#generate');
    assert.equal(await page.locator('.reference-card').count(), 3);
    for (const n of ['5350', '5351', '5352']) assert.ok((await page.locator('#output').inputValue()).includes(n), n);
    for (const [vehicle, code, year, marker] of [
      ['aqua', 'NHP10H', '2020', lang === 'ja' ? 'サービスキャンペーン（リコールではありません）' : 'Service campaign — not a recall'],
      ['prius-50', 'ZVW51', '2016', '3905'],
      ['fit-gk-gp', 'GP5', '2018', '5823'],
    ]) {
      await page.selectOption('#vehicle', vehicle);
      await page.selectOption('#code', code);
      await page.fill('#year', year);
      await page.click('#generate');
      assert.equal(await page.locator('.reference-card').count(), cardsFor(vehicle, code, year));
      assert.ok((await page.locator('#output').inputValue()).includes(marker));
      // The campaign of the Aqua has no number that anybody could look for.
      assert.equal(/^(?:Look for each number|検索の結果と作業記録で、下の番号を探します)/.test(await page.locator('#overview section > p').textContent()), vehicle !== 'aqua', vehicle);
      if (vehicle === 'aqua') {
        assert.equal(await page.locator('.reference-kind').textContent(), marker);
        await page.click('#copy');
        assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes(marker));
      }
      await page.fill('#year', '2025');
      await page.click('#generate');
      assert.equal(await page.locator('.reference-card').count(), 0);
    }
    await page.fill('#year', '2018');
    await page.click('#generate');
    await mkdir('browser-artifacts', { recursive: true });
    await page.screenshot({ path: `browser-artifacts/builder-${lang}-desktop.png`, fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: `browser-artifacts/builder-${lang}-mobile.png`, fullPage: true });
    await page.setViewportSize({ width: 1365, height: 1000 });
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }));
    await page.click('#copy-checklist');
    assert.equal(await page.locator('#checklist-details').getAttribute('open'), '');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'checklist-output');
    const copiedLength = (await page.locator('#checklist-output').inputValue()).length;
    assert.deepEqual(await page.locator('#checklist-output').evaluate(el => [el.selectionStart, el.selectionEnd]), [0, copiedLength]);
    await page.click('#copy');
    assert.equal(await page.locator('#prompt-details').getAttribute('open'), '');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'output');
    await page.check('#omit-notes');
    await page.click('#clear-inputs');
    assert.equal(await page.locator('#omit-notes').isChecked(), false);
    assert.equal(await page.locator('#output').inputValue(), '');
    assert.equal(await page.locator('#checklist-output').inputValue(), '');
    assert.equal(await page.locator('#print-output').textContent(), '');
    assert.equal(await page.locator('#lookup').textContent(), '');
    assert.equal(await page.locator('#overview').textContent(), '');
    assert.equal(await page.locator('#result').isVisible(), false);
  }
  // The first visit, on a phone.
  for (const lang of ['en', 'ja']) {
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'dark', permissions: ['clipboard-read', 'clipboard-write'] });
    try {
      const visit = await phone.newPage(), ja = lang === 'ja';
      await visit.clock.install();
      visit.on('pageerror', e => errors.push(e.message));
      const open = async query => {
        await visit.goto(base + `tools/vehicle-brief${ja ? '.ja' : ''}.html${query}`);
        await visit.waitForFunction(() => !document.querySelector('#generate').disabled);
      };
      const inView = locator => locator.evaluate(node => { const { top, bottom } = node.getBoundingClientRect(); return top >= 0 && bottom <= innerHeight; });
      const settled = () => still(visit);
      const message = visit.locator('#status'), make = visit.locator('#generate'), copy = visit.locator('#copy');
      // What everybody has to see stands on the screen, and no button or field below it.
      const says = async (words, name) => {
        // The clipboard answers when it likes.
        await visit.waitForFunction(([source, flags]) => new RegExp(source, flags).test(document.querySelector('#status').textContent), [words.source, words.flags], { timeout: 5000 }).catch(() => {});
        await settled();
        assert.match(await message.textContent(), words, name);
        assert.ok(await message.evaluate(node => node.classList.contains('shown')) && await inView(message), `${name}: on the screen`);
        assert.deepEqual(await message.evaluate(node => {
          const bar = node.getBoundingClientRect(), lift = innerHeight - 8 - bar.bottom;
          const under = by => [...document.querySelectorAll('button, input, select, textarea, summary')].filter(other => {
            const box = other.getBoundingClientRect();
            return other.checkVisibility() && box.top < bar.bottom + by && box.bottom > bar.top + by && box.left < bar.right && box.right > bar.left;
          }).map(other => other.id);
          return [under(0), lift < 1 || under(lift).length > 0];
        }), [[], true], `${name}: covers nothing to press, and stands higher than the edge only because of that`);
      };
      const quiet = async name => assert.equal(await message.evaluate(node => node.classList.contains('shown')), false, name);

      // 1. Whoever chooses a car of the list gets its recalls, without an answer to the question where it was sold.
      await open('');
      assert.equal(await message.getAttribute('role'), 'status');
      await quiet('nothing to say when the page is ready');
      assert.ok(await inView(visit.locator('#vehicle')), 'the first field is on the first screen');
      assert.equal(await visit.locator('#market').inputValue(), 'unknown');
      await visit.selectOption('#vehicle', 'prius-50');
      assert.equal(await visit.locator('#market').inputValue(), 'Japan');
      await make.tap();
      assert.equal(await visit.locator('.reference-card').count(), cardsFor('prius-50', '', ''));
      // A tap on the language of this page, beside the other one, loses nothing.
      await visit.evaluate(() => { window.stays = true; });
      await visit.locator('.doc-langs a[aria-current]').tap();
      await visit.waitForTimeout(200);
      assert.deepEqual(await visit.evaluate(() => [window.stays, document.getElementById('result').hidden]), [true, false]);
      // The menu has the words of the button below the form. A tap there makes the checklist, or asks for the car, and loses nothing.
      const menu = visit.locator(`.shell-nav a[href$="vehicle-brief${ja ? '.ja' : ''}.html"]`);
      await visit.fill('#concern', 'typed by the reader');
      assert.equal(await visit.locator('#result').isVisible(), false);
      await menu.tap();
      await visit.locator('#result').waitFor({ state: 'visible' });
      assert.deepEqual(await visit.evaluate(() => [window.stays, document.getElementById('concern').value]), [true, 'typed by the reader']);
      await visit.locator('#clear-inputs').tap();
      await menu.tap();
      assert.deepEqual(await visit.evaluate(() => [window.stays, document.activeElement.id, document.getElementById('result').hidden]), [true, 'vehicle', true]);
      await visit.selectOption('#vehicle', 'prius-50');
      await visit.selectOption('#vehicle', 'other');
      assert.equal(await visit.locator('#market').inputValue(), 'unknown', 'a car that is not listed can come from anywhere');
      await visit.selectOption('#market', 'other');
      await visit.selectOption('#vehicle', 'nbox');
      assert.equal(await visit.locator('#market').inputValue(), 'other', 'the answer of the reader stays');
      await visit.selectOption('#market', 'unknown');
      await visit.selectOption('#vehicle', 'prius-50');
      assert.equal(await visit.locator('#market').inputValue(), 'unknown', '"not sure" is an answer, too');
      await visit.locator('#clear-inputs').tap();
      await visit.selectOption('#vehicle', 'nbox');
      assert.equal(await visit.locator('#market').inputValue(), 'Japan', 'an empty form starts again');
      await open('?vehicle=nbox&task=buy&market=other');
      assert.equal(await visit.locator('#market').inputValue(), 'other', 'what the sender of a link said');
      await open('?vehicle=prius-50&task=buy');
      assert.equal(await visit.locator('#market').inputValue(), 'Japan', 'an old link without the market');
      assert.equal(await visit.locator('#result').isVisible(), false);

      // 4. The list has the makers as on the page of all cars, and what somebody without a listed car needs stands first.
      assert.deepEqual(await visit.locator('#vehicle optgroup').evaluateAll(groups => groups.map(group => [group.label, ...[...group.children].map(option => option.value)])),
        data.makers.map(maker => [maker[lang], ...maker.cars]));
      assert.deepEqual(await visit.locator('#vehicle > *').evaluateAll(nodes => nodes.map(node => node.value ?? node.label)), ['', 'other', ...data.makers.map(maker => maker[lang])]);
      // A name typed freely leads to the car of the list; one tap takes it over, with the year.
      await visit.selectOption('#vehicle', 'other');
      await visit.fill('#vehicleName', ja ? 'ホンダ N-BOX 2019年' : 'Honda N-BOX 2019');
      await make.tap();
      assert.equal(await visit.locator('.reference-card').count(), 0);
      const offer = visit.locator('#result-scope button');
      assert.deepEqual(await offer.allTextContents(), [ja ? '「ホンダ N-BOX JF3/JF4」（2017〜2023年製）' : '“Honda N-BOX JF3/JF4” (built 2017–2023)']);
      await settled();
      assert.ok(await inView(offer), 'the hint stands on the first screen');
      await offer.tap();
      assert.deepEqual([await visit.locator('#vehicle').inputValue(), await visit.locator('#year').inputValue(), await visit.locator('#market').inputValue()], ['nbox', '2019', 'Japan']);
      assert.equal(await visit.locator('.reference-card').count(), cardsFor('nbox', '', '2019'));
      // The cars of the list were sold in Japan: whoever has one from elsewhere is not led to it.
      await visit.selectOption('#vehicle', 'other');
      await visit.fill('#vehicleName', ja ? 'トヨタ プリウス 2016年' : '2016 Toyota Prius');
      for (const [market, offered] of [['unknown', 1], ['other', 0]]) {
        await visit.selectOption('#market', market);
        await make.tap();
        assert.equal(await visit.locator('#result-scope.choices button').count(), offered, market);
        assert.equal((await visit.locator('#output').inputValue()).includes('/cars/prius-50'), offered === 1, market);
      }

      // 3. The button on the page of a car opens the finished checklist, with its title at the top of the screen.
      await visit.goto(base + `cars/voxy-noah-esquire-80${ja ? '.ja' : ''}.html`);
      const [checklistLink] = await visit.locator('a[href*="tools/vehicle-brief"][href*="market=Japan"]').evaluateAll(links => links.map(a => a.getAttribute('href')));
      await visit.goto(new URL(checklistLink, visit.url()).href);
      const title = visit.locator('#result-title');
      await title.waitFor({ state: 'visible' });
      await settled();
      const { y } = await title.boundingBox();
      assert.ok(y >= 0 && y < 60, `the title stands at ${y}px`);
      assert.equal(await visit.locator('#samples').isVisible(), false, 'no sample beside the car of the reader');
      for (const node of [visit.locator('#lookup a').first(), visit.locator('#copy-checklist'), copy]) assert.ok(await inView(node), 'the first screen has the lookup and both copy buttons');
      // The link for one model code opens the shorter list for this code, and the address does not keep it.
      const all = await visit.locator('#overview li').count();
      await visit.goto(base + `cars/voxy-noah-esquire-80${ja ? '.ja' : ''}.html`);
      await visit.locator('.car-lookup a[href="#codes"]').tap();
      await visit.getByRole('link', { name: ja ? 'ZWR80W：チェックリスト' : 'ZWR80W: Checklist', exact: true }).tap();
      await title.waitFor({ state: 'visible' });
      assert.deepEqual([await visit.locator('#code').inputValue(), new URL(visit.url()).hash], ['ZWR80W', '']);
      const own = await visit.locator('#overview li').count();
      assert.ok(own > 0 && own < all, `${own} of ${all} notices for this code`);
      await visit.goto(new URL(checklistLink, base + 'cars/').href);
      await title.waitFor({ state: 'visible' });
      // The other language has the same checklist at once, without what was typed.
      await visit.fill('#concern', 'typed by the reader');
      await visit.locator('.doc-langs a:not([aria-current])').press('Enter');
      await visit.locator(`html[lang=${ja ? 'en' : 'ja'}] #result-title`).waitFor({ state: 'visible' });
      assert.deepEqual([await visit.locator('#vehicle').inputValue(), await visit.locator('#task').inputValue(), await visit.locator('#concern').inputValue()], ['voxy-noah-esquire-80', 'buy', '']);
      await visit.goto(new URL(checklistLink, base + 'cars/').href);
      await title.waitFor({ state: 'visible' });
      await settled();
      // 2. The message after copying says what comes next, and goes after a while.
      await copy.tap();
      await says(ja ? /^コピーしました。ChatGPTやClaudeなどを開き、貼り付けて送信してください。/ : /^Copied\. Open ChatGPT, Claude or another AI, paste it and send\./, 'copied');
      assert.equal(await visit.evaluate(() => navigator.clipboard.readText()), await visit.locator('#output').inputValue());
      await visit.clock.fastForward(16000);
      await quiet('gone after a while');
      // The buttons in the closed "Save, share, print" would stand at the lower edge now. Nobody sees them, so they push nothing up.
      await visit.locator('#keep summary').evaluate(node => scrollTo({ top: scrollY + node.getBoundingClientRect().bottom - innerHeight + 200, behavior: 'instant' }));
      await copy.tap();
      await says(ja ? /^コピーしました。/ : /^Copied\./, 'copied above the closed part');
      await visit.clock.fastForward(16000);
      await quiet('gone again');
      // The same with the button at the end of a folded card.
      await visit.locator('.fold .text-button').nth(1).evaluate(node => scrollTo({ top: scrollY + node.getBoundingClientRect().bottom - innerHeight + 20, behavior: 'instant' }));
      await copy.evaluate(node => node.click());
      await says(ja ? /^コピーしました。/ : /^Copied\./, 'copied above a folded card');
      await visit.clock.fastForward(16000);
      await quiet('gone once more');
      // Without code and year all notices are listed. One line leads to the two fields.
      const narrow = visit.locator('#result-scope button');
      await narrow.tap();
      await settled();
      assert.equal(await visit.evaluate(() => document.activeElement.id), 'code');
      assert.ok(await inView(visit.locator('#code')) && await inView(visit.locator('#year')));
      await visit.selectOption('#code', 'ZWR80G');
      await says(ja ? /^入力が変わりました/ : /^Inputs changed/, 'changed');
      await visit.locator('#year').pressSequentially('2016');
      await says(ja ? /^入力が変わりました/ : /^Inputs changed/, 'the next key does not take the message away');
      await make.tap();
      await quiet('the new checklist is its own sign');
      const again = await visit.locator('#empty-text').textContent();
      assert.match(again, ja ? /^入力が変わりました。/ : /^The inputs have changed\./, 'the place of the checklist says it too');
      await visit.locator('#clear-inputs').tap();
      assert.notEqual(await visit.locator('#empty-text').textContent(), again);
      await open('?vehicle=voxy-noah-esquire-80&task=buy&market=Japan');
      await visit.selectOption('#code', 'ZWR80G');
      await visit.fill('#year', '2016');
      await make.tap();
      assert.equal(await visit.locator('.reference-card').count(), cardsFor('voxy-noah-esquire-80', 'ZWR80G', '2016'));
      assert.equal(await visit.locator('#result-scope').textContent(), ja ? 'ZWR80G・2016年に絞り込みました。 入力を直す →' : 'Narrowed down to ZWR80G, 2016. Change the inputs →');
      // The other language opens the same checklist, for a seller who reads Japanese. The address keeps neither the code nor the year.
      for (const other of await visit.locator('a[hreflang]:not([aria-current])').all()) {
        const here = visit.url();
        await other.evaluate(node => node.click());
        await visit.waitForFunction(from => location.href !== from && !document.getElementById('result')?.hidden && !location.hash, here);
        assert.equal(await visit.locator('html').getAttribute('lang'), ja ? 'en' : 'ja');
        assert.deepEqual([await visit.inputValue('#vehicle'), await visit.inputValue('#code'), await visit.inputValue('#year')], ['voxy-noah-esquire-80', 'ZWR80G', '2016']);
        assert.equal(await visit.locator('.reference-card').count(), cardsFor('voxy-noah-esquire-80', 'ZWR80G', '2016'));
        assert.ok(!/ZWR80G|2016/.test(visit.url()), 'the address');
        await open('?vehicle=voxy-noah-esquire-80&task=buy&market=Japan');
        await visit.selectOption('#code', 'ZWR80G');
        await visit.fill('#year', '2016');
      }
      // Of a typed name nothing goes along but that the car is electric: the seller has to see the questions about its battery.
      await open('?task=buy&market=Japan');
      await visit.selectOption('#vehicle', 'other');
      await visit.fill('#vehicleName', ja ? '日産 リーフ 2018年' : 'Nissan Leaf 2018');
      await make.tap();
      await visit.locator('a[hreflang]:not([aria-current])').first().evaluate(node => node.click());
      await visit.waitForFunction(from => document.documentElement.lang !== from && !document.getElementById('result')?.hidden && !location.hash, ja ? 'ja' : 'en');
      assert.equal(await visit.inputValue('#vehicleName'), ja ? 'Electric car' : '電気自動車');
      const { checks, electric } = data.workflows.find(({ id }) => id === 'buy'), theirs = ja ? 'en' : 'ja';
      assert.deepEqual(await visit.locator('#workflow-checks li').allTextContents(), [...checks[theirs], ...electric[theirs]]);
      assert.ok(!/leaf|2018|%E3/i.test(visit.url()), 'the address');
      // Back from a card returns to its line, also in a checklist that the link has opened.
      await open('?vehicle=nbox&task=buy&market=Japan');
      const line = visit.locator('#overview ol > li > a').nth(1);
      await line.tap();
      await settled();
      assert.ok(await visit.evaluate(() => location.hash.length > 1));
      await visit.goBack();
      await returned(visit, 1);
      // Whoever comes back from the full entry stands at the card again.
      const card = await visit.locator('.reference-card').nth(1).getAttribute('id');
      await visit.goto('about:blank');
      await open('?vehicle=nbox&task=buy&market=Japan#' + card);
      await settled();
      assert.ok((await visit.locator('#' + card).boundingBox()).y < 400, 'the card is on the screen');

      // A phone often loads the page again when somebody comes back to it, and “Back” from another page does so, too. The checklist is there as
      // before, with the code and the year. Of what was written, nothing is kept, and the page says so.
      await open('');
      await visit.selectOption('#vehicle', 'voxy-noah-esquire-80');
      await visit.selectOption('#code', 'ZRR80W');
      await visit.fill('#year', '2016');
      await visit.fill('#concern', 'typed by the reader');
      await make.tap();
      const kept = async name => {
        await title.waitFor({ state: 'visible' });
        assert.deepEqual(await visit.locator('#vehicle, #code, #year, #concern').evaluateAll(fields => fields.map(field => field.value)), ['voxy-noah-esquire-80', 'ZRR80W', '2016', ''], name);
        assert.equal(await visit.locator('.reference-card').count(), cardsFor('voxy-noah-esquire-80', 'ZRR80W', '2016'), name);
      };
      await visit.reload();
      await kept('loaded again');
      await says(ja ? /^ページが読み込み直されたので、書いた内容は消えました。/ : /^The page was loaded again, and what you wrote is gone\./, 'what was written');
      assert.doesNotMatch(await visit.evaluate(() => JSON.stringify([history.state, location.href])), /typed/);
      await visit.locator('#more-sources > p a').tap();
      await visit.waitForURL(/\/cars\//);
      await visit.goBack();
      await kept('back from another page');
      await quiet('nothing was written the second time');
      // An opened card has an entry of its own in the history. What was cleared comes back on neither side of it.
      await visit.locator('#overview ol > li > a').first().tap();
      await visit.reload();
      await kept('with an open card');
      await visit.locator('#clear-inputs').tap();
      await visit.goBack();
      await visit.reload();
      await visit.waitForFunction(() => !document.querySelector('#generate').disabled);
      assert.deepEqual([await visit.locator('#vehicle').inputValue(), await title.isVisible()], ['', false], 'cleared');
      // After a change the form comes back with it, and not the checklist of the code before: recall 5667 is for the JF4 only.
      await open('?vehicle=nbox&task=buy&market=Japan');
      await visit.selectOption('#code', 'JF3');
      await visit.fill('#year', '2019');
      await make.tap();
      await visit.selectOption('#code', 'JF4');
      await visit.reload();
      await says(ja ? /^入力が変わりました/ : /^Inputs changed/, 'changed, then loaded again');
      assert.deepEqual([await visit.inputValue('#code'), await visit.inputValue('#year'), await title.isVisible()], ['JF4', '2019', false]);
      // The name of a car that is not in the list was written, too. The field for it is what one sees then.
      await open('');
      await visit.selectOption('#vehicle', 'other');
      await visit.fill('#vehicleName', ja ? 'トヨタ カローラ' : 'Toyota Corolla');
      await make.tap();
      await visit.reload();
      await says(ja ? /書いた内容は消えました。/ : /what you wrote is gone\./, 'the name');
      assert.equal(await visit.evaluate(() => document.activeElement.id), 'vehicleName');
      assert.ok(await inView(visit.locator('#vehicleName')));
      // Nobody has said where the car was sold, also not before the page was loaded again. So a car of the list gets its recalls.
      await visit.selectOption('#vehicle', 'nbox');
      assert.equal(await visit.locator('#market').inputValue(), 'Japan');

      // A sample says that it is one, on the page and in the copied text, and leads to an empty form.
      await open('');
      await visit.locator('[data-demo=nbox]').tap();
      assert.match(await visit.locator('#result-scope').textContent(), ja ? /これは見本です。型式・製造年と、売主の話や作業記録は架空です。/ : /This is a sample\. The model code, the year and what the seller or the records say are made up\./);
      for (const field of ['#output', '#checklist-output']) assert.match(await visit.locator(field).inputValue(), ja ? /^> 見本（架空の話）：/m : /^> Sample \(made up\): /m);
      await visit.locator('#result-scope button').tap();
      assert.deepEqual([await visit.locator('#concern').inputValue(), await visit.locator('#year').inputValue(), await visit.locator('#vehicle').inputValue()], ['', '', '']);
      assert.equal(await visit.evaluate(() => document.activeElement.id), 'vehicle');
      // Whoever goes on from the sample with the own car keeps nothing made up. The year of the sample would leave out recalls.
      await visit.locator('[data-demo=nbox]').tap();
      await visit.fill('#year', '2018');
      await make.tap();
      assert.match(await visit.locator('#result-scope').textContent(), ja ? /これは見本です。/ : /This is a sample\./, 'the rest is still made up');
      await visit.selectOption('#vehicle', 'voxy-noah-esquire-80');
      assert.deepEqual([await visit.locator('#year').inputValue(), await visit.locator('#concern').inputValue(), await visit.locator('#market').inputValue()], ['', '', 'Japan']);
      await make.tap();
      assert.equal(await visit.locator('.reference-card').count(), cardsFor('voxy-noah-esquire-80', '', ''));
      assert.doesNotMatch(await visit.locator('#output').inputValue(), ja ? /架空/ : /made up/);

      // 5. The order: the lookup, the recalls with their cards, the questions, the ministry's list; then the full texts.
      await open('?vehicle=nbox&task=buy&market=Japan');
      const parts = ['result-title', 'result-scope', 'lookup', 'copy-checklist', 'copy', 'keep', 'overview', 'selection-status', 'workflow-checks', 'more-sources', 'checklist-details', 'prompt-details'];
      assert.deepEqual(await visit.locator(parts.map(id => '#' + id).join()).evaluateAll(nodes => nodes.map(node => node.id)), parts);
      // 6. The theme of the site, and nothing too small to read: an iPhone zooms into a field below 16px.
      assert.equal(await visit.locator('html').getAttribute('data-theme'), 'dark');
      for (const theme of ['light', 'dark']) {
        await visit.getByRole('button', { name: ja ? '明るい画面と暗い画面を切り替える' : 'Switch between light and dark theme' }).tap();
        assert.equal(await visit.locator('html').getAttribute('data-theme'), theme, 'the button of the menu');
      }
      const readable = async () => {
        await visit.locator('details').evaluateAll(nodes => nodes.forEach(node => { node.open = true; }));
        // The menu has the size that it has on every page.
        const sizes = await visit.evaluate(() => [...document.querySelectorAll('.brief-shell *')].filter(node => node.checkVisibility() && ([...node.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()) || node.matches('input, select, textarea')))
          .map(node => [node.matches('input:not([type=checkbox]), select, textarea') ? 'field' : 'text', parseFloat(getComputedStyle(node).fontSize), node.id || node.className || node.textContent.trim().slice(0, 30)]));
        assert.ok(sizes.length > 60);
        assert.deepEqual(sizes.filter(([kind, size]) => size < (kind === 'field' ? 16 : 13)), []);
      };
      await readable();
      for (const line of await visit.locator('#overview ol > li > a').all()) await line.tap();
      await readable();
      await visit.selectOption('#vehicle', 'other');
      await make.tap();
      await visit.locator('#empty').evaluate(node => { node.hidden = false; });
      await readable();
      await visit.emulateMedia({ media: 'print' });
      assert.deepEqual(await visit.locator('#print-output').evaluate(node => [getComputedStyle(node).color, getComputedStyle(node).backgroundColor]), ['rgb(0, 0, 0)', 'rgb(255, 255, 255)'], 'the dark theme is not for paper');
      await visit.emulateMedia({ media: 'screen' });

      // A lookup that is out of service says so without another tap.
      await visit.route('**/vehicle-brief.json*', route => route.fulfill({ json: { ...data, recall_lookups: { ...data.recall_lookups, makers: { ...makers, Honda: { ...makers.Honda, suspended: '2026-12-20' } } } } }));
      await open('?vehicle=nbox&task=buy&market=Japan');
      assert.ok(await visit.locator('#lookup').getByText(ja ? 'この検索は2026年12月20日から止まっています' : 'This lookup has been out of service since 2026-12-20').isVisible());
      assert.equal(await visit.locator('#lookup details').count(), 0);
      await visit.unroute('**/vehicle-brief.json*');
      // 2. When the data cannot be loaded, the page says so where everybody sees it, and it stays there.
      await visit.route('**/vehicle-brief.json*', route => route.abort());
      await visit.goto(base + `tools/vehicle-brief${ja ? '.ja' : ''}.html`);
      await visit.waitForFunction(() => document.querySelector('#status').classList.contains('shown'));
      await says(ja ? /^資料を読み込めませんでした。/ : /^The references could not be loaded\./, 'not loaded');
      await visit.clock.fastForward(60000);
      await says(ja ? /^資料を読み込めませんでした。/ : /^The references could not be loaded\./, 'still not loaded');
      // Without one of the scripts, or in a browser that is too old for them, the page itself says after ten seconds what to do.
      const lost = await phone.newPage(), notWorking = lost.locator('#not-working');
      await lost.route('**/brief-core.js*', route => route.abort());
      await lost.goto(base + `tools/vehicle-brief${ja ? '.ja' : ''}.html`);
      assert.equal(await notWorking.isVisible(), false, 'not yet');
      await lost.evaluate(() => document.getAnimations().forEach(animation => animation.finish()));
      assert.ok(await notWorking.isVisible() && await inView(notWorking), 'on the first screen');
      await lost.close();
      assert.equal(await visit.locator('#not-working').count(), 0);
      assert.deepEqual(errors, []);
    } finally {
      await phone.close();
    }
  }
  // The references are folded on the screen: one line for each says number, date, what can happen and for which cars, and the advice that
  // nobody should have to look for stands below it. The line opens the card with everything else in place.
  for (const lang of ['en', 'ja']) {
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      const own = await phone.newPage(), ja = lang === 'ja', car = 'voxy-noah-esquire-80';
      own.on('pageerror', e => errors.push(e.message));
      // Once like a browser that does not know hidden="until-found": there it hides an element like any other value.
      if (ja) await own.addInitScript(() => {
        const { setAttribute } = Element.prototype;
        Element.prototype.setAttribute = function (name, value) { return setAttribute.call(this, name, value === 'until-found' ? '' : value); };
      });
      const lines = own.locator('#overview ol > li > a'), cards = own.locator('.reference-card'), closers = own.getByRole('button', { name: ja ? '閉じる' : 'Close' });
      const open = async (vehicle, card = '') => {
        await own.goto('about:blank');
        await own.goto(`${base}tools/vehicle-brief${ja ? '.ja' : ''}.html?vehicle=${vehicle}&task=buy&market=Japan${card && '#' + card}`);
        await own.locator('#result').waitFor({ state: 'visible' });
      };
      // The cards on the screen, and what the lines say about them to a screen reader.
      const shows = async (name, ...which) => {
        assert.deepEqual(await cards.evaluateAll(list => list.flatMap((card, i) => card.checkVisibility() ? [i] : [])), which, name);
        assert.deepEqual(await lines.evaluateAll(list => list.flatMap((line, i) => line.getAttribute('aria-expanded') === 'true' ? [i] : [])), which, `${name}: aria-expanded`);
      };
      const { references } = selectReferences(data, { vehicle: car, market: 'Japan', chosen: true }), all = references.map((_, i) => i);
      assert.ok(all.length > 4);
      // The line keeps the keyboard position and stands on the screen. The address has the card that was opened last, or none.
      const atLine = async (which, last) => {
        const there = ([i, hash]) => {
          const line = document.querySelectorAll('#overview ol > li > a')[i], { top, bottom } = line.getBoundingClientRect();
          return document.activeElement === line && location.hash === hash && top >= 0 && bottom <= innerHeight;
        }, goal = [which, last === undefined ? '' : '#' + references[last].id];
        await own.waitForFunction(there, goal, { timeout: 5000 });
        await still(own); // on the way back a browser can move the page a moment later
        assert.ok(await own.evaluate(there, goal), `line ${which} stays on the screen`);
      };
      await open(car);
      await shows('at first');
      assert.deepEqual(await lines.evaluateAll(list => list.map(line => line.getAttribute('aria-expanded'))), all.map(() => 'false'));
      // Closed: what a buyer needs to decide. The copied, saved and printed texts have everything.
      const [shown, checklist] = [await own.locator('#result').innerText(), await own.locator('#checklist-output').inputValue()];
      for (const [i, entry] of references.entries()) {
        const { title, checks, advice } = entry.localized[lang], line = own.locator('#overview ol > li').nth(i);
        for (const words of [title.split(' — ')[1].slice(1), coverage(entry, lang), ...entry.notices.map(notice => notice.id)]) assert.ok(shown.includes(words), words);
        assert.deepEqual(await line.locator(':scope > p').allTextContents(), advice ? [advice] : [], title);
        for (const check of checks) assert.ok(shown.includes(check) === (check === advice) && checklist.includes(check), check);
      }
      if (!ja) assert.deepEqual(await own.locator('.fold').evaluateAll(list => list.map(box => [box.hidden, getComputedStyle(box).display])), all.map(() => ['until-found', 'block']), 'the search of the browser finds the text');
      // A line opens its card below it, and nothing above moves. “Back” closes it.
      await lines.nth(1).scrollIntoViewIfNeeded();
      await still(own);
      const { y } = await lines.nth(1).boundingBox();
      await lines.nth(1).tap();
      await atLine(1, 1);
      await shows('a line opens its card', 1);
      assert.ok(Math.abs((await lines.nth(1).boundingBox()).y - y) < 1, 'the line stays where it was');
      assert.ok(await own.locator('#overview ol > li').nth(1).locator('.reference-card').isVisible(), 'the card stands below its line');
      await own.evaluate(() => scrollBy({ top: 900, behavior: 'instant' }));
      await own.goBack();
      await atLine(1);
      await shows('closed by “Back”');
      await own.goForward();
      await own.waitForFunction(id => location.hash === '#' + id && document.getElementById(id).checkVisibility(), references[1].id, { timeout: 5000 });
      await still(own);
      await shows('and forward again', 1);
      await own.goBack();
      await atLine(1);
      // In a new tab the card is open there, and nothing changes here.
      const [tab] = await Promise.all([phone.waitForEvent('page'), lines.nth(2).click({ modifiers: ['ControlOrMeta'] })]);
      await shows('another tab');
      assert.ok(tab.url().endsWith('#' + references[2].id), tab.url());
      await tab.close();
      // The same with the keyboard: the line opens and closes, and the next stop is inside the card.
      await lines.nth(2).focus();
      await own.keyboard.press('Enter');
      await atLine(2, 2);
      await shows('opened with the keyboard', 2);
      await own.keyboard.press('Tab');
      assert.ok(await cards.nth(2).evaluate(card => card.contains(document.activeElement)), 'into the card');
      await own.keyboard.press('Shift+Tab');
      await own.keyboard.press('Enter');
      await atLine(2);
      await shows('closed with the keyboard');
      // Several can be open. They are one step in the history, so that “Back” never needs more than one press to leave a card behind.
      const steps = await own.evaluate(() => history.length);
      for (const which of [0, 3]) await lines.nth(which).tap();
      await atLine(3, 3);
      await shows('two of them', 0, 3);
      assert.equal(await own.evaluate(() => history.length), steps);
      assert.equal(await closers.count(), 2);
      await closers.last().tap(); // at the end of the card, far below its line
      await atLine(3);
      await shows('closed at its end', 0);
      await lines.nth(4).tap();
      await atLine(4, 4);
      await own.goBack();
      await atLine(4);
      await shows('“Back” closes the last one', 0);
      await lines.nth(0).tap();
      await atLine(0);
      await shows('closed by its line');
      // At the lower edge of the screen the page moves up, so that one sees what has opened.
      await lines.nth(2).evaluate(line => { line.focus({ preventScroll: true }); scrollBy({ top: line.getBoundingClientRect().bottom - innerHeight, behavior: 'instant' }); });
      await own.keyboard.press('Enter');
      await own.waitForFunction(() => document.querySelectorAll('.reference-card')[2].getBoundingClientRect().top < innerHeight - 120, null, { timeout: 5000 });
      // The search of the browser opens a card and tells the page.
      await open(car);
      await own.locator('.fold').nth(4).evaluate(box => box.dispatchEvent(new Event('beforematch')));
      await shows('found', 4);
      await closers.tap();
      await atLine(4);
      // Somebody comes to a card from another page.
      await open(car, references[3].id);
      await atLine(3, 3);
      await shows('from outside', 3);
      assert.ok((await lines.nth(3).boundingBox()).y < 60, 'its line stands at the top');
      await closers.tap();
      await atLine(3);
      await shows('closed again');
      assert.match(own.url(), /market=Japan$/, 'without the card, so that it stays closed when the page is loaded again');
      // “Forward” and a reload do not forget that the list is one step back: a card that is closed leaves no second copy of the page there.
      await open(car);
      await lines.nth(1).tap();
      await atLine(1, 1);
      await own.goBack();
      await atLine(1);
      await own.goForward();
      await own.waitForFunction(() => location.hash);
      await own.reload();
      await own.locator('#result').waitFor({ state: 'visible' });
      await shows('loaded again', 1);
      await lines.nth(3).tap(); // a second card takes over the step of the first one
      await atLine(3, 3);
      await closers.last().tap();
      await atLine(3);
      await shows('the first one stays', 1);
      await own.goBack();
      await own.waitForURL('about:blank', { timeout: 5000 });
      // A single one is closed too: its advice stands below the line anyway, and the questions come sooner.
      const single = data.profiles.map(({ id }) => id).find(id => selectReferences(data, { vehicle: id, market: 'Japan', chosen: true }).references.length === 1);
      await open(single);
      await shows(single);
      await lines.tap();
      await shows(single, 0);
      await lines.tap();
      await shows(single);
      // Another car was chosen on the page of this one. Loaded again, it is still there; whoever opens the address again gets the car of the address.
      await own.selectOption('#vehicle', car);
      await own.locator('#generate').tap();
      for (const [again, vehicle] of [['reload', car], ['goto', single]]) {
        await own[again](again === 'goto' ? own.url() : undefined);
        await own.locator('#result').waitFor({ state: 'visible' });
        assert.equal(await own.inputValue('#vehicle'), vehicle, again);
      }
      assert.deepEqual(errors, []);
    } finally {
      await phone.close();
    }
  }
  // The goal “Explain a symptom” is for the owner of a car, on a small phone: first when not to drive, then the signs that can go with a recall, and no word for a buyer.
  for (const lang of ['en', 'ja']) {
    const small = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, reducedMotion: 'reduce' }), ja = lang === 'ja';
    try {
      const own = await small.newPage(), site = 'https://shoka-jp.github.io/automotive-ai-skills/';
      own.on('pageerror', e => errors.push(e.message));
      const open = async (query, wanted = '#result') => {
        await own.goto(base + `tools/vehicle-brief${ja ? '.ja' : ''}.html${query}`);
        await own.locator(wanted).waitFor();
      };
      const today = await own.evaluate(() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; });
      const expected = more => makeBrief(data, { vehicle: 'serena', market: 'Japan', task: 'symptom', chosen: true, lang, ...more }, { today });
      const links = locator => locator.evaluateAll(list => list.map(a => [a.getAttribute('href'), a.target])), plain = text => text.replace(/\s+/g, ' ').trim();
      await open('?vehicle=serena&task=symptom&market=Japan');
      const brief = expected(), order = ['result-title', 'danger', 'until', 'result-scope', 'signs', 'lookup', 'card', 'workflow-checks', 'copy-checklist', 'copy', 'keep', 'overview', 'selection-status', 'more-sources', 'checklist-details', 'prompt-details'];
      assert.deepEqual(await own.locator(order.map(id => '#' + id).join()).evaluateAll(nodes => nodes.map(node => node.id)), order);
      // 1. When not to drive stands on the first screen, with 60 px to spare, also in a wide font, and the number can be pressed.
      const [stop, guide] = [plain(await own.locator('#danger').innerText()), brief.guide]; // what one sees, not what is only there
      for (const words of [brief.stop.whom, brief.stop.title, brief.stop.signs, brief.stop.call, brief.stop.now]) assert.ok(stop.includes(words), words);
      assert.deepEqual(await links(own.locator('#danger a')), [['tel:119', ''], ['../' + guide.path, '']]);
      // The link to whom to call ends the box, and it may use these 60 px.
      const bottom = part => own.locator(part).evaluate(node => Math.round(node.getBoundingClientRect().bottom)), above = await own.locator('#result-title').evaluate(node => node.getBoundingClientRect().top);
      const first = async (car, font) => { const [call, box] = [await bottom('#danger a[href^=tel]'), await bottom('#danger section')]; assert.ok(call <= 580 && box <= 640, `${car}, ${font} font: the number ends at ${call} px, the box at ${box} px`); };
      const widen = () => own.addStyleTag({ content: '* { font-family: "DejaVu Sans", Verdana, sans-serif !important; }' });
      const wide = await widen();
      assert.ok(above >= 0);
      await first('Serena', 'wide');
      await own.setViewportSize({ width: 180, height: 640 });
      // The panel hides what is too wide, so each part is measured, with the text in it.
      assert.deepEqual(await own.locator('#danger *, #signs *, #questions *, #overview *').evaluateAll(nodes => nodes.filter(node => node.getBoundingClientRect().right > innerWidth || (node.clientWidth && node.scrollWidth > node.clientWidth + 1)).map(node => node.textContent)), [], 'on a phone set to 200 %');
      await own.setViewportSize({ width: 360, height: 640 });
      await wide.evaluate(node => node.remove());
      await first('Serena', 'own');
      assert.equal(await own.locator('#until p').count(), 0);
      // A car that can burn while it is parked: what to do until the repair stands above everything, for a buyer, too, but below when not to drive.
      await open('?vehicle=wrangler-jl&task=buy&market=Japan');
      assert.match(await own.locator('#until').textContent(), ja ? /^リコール 外-4285 の修理が済むか、.*引き取るなら：.*屋外に止めてください/ : /^If you take this car home before recall 外-4285 .*Park outdoors/);
      assert.ok(await bottom('#until p') <= 640);
      await open('?vehicle=wrangler-jl&task=symptom&market=Japan');
      await first('Wrangler', 'own');
      assert.match(await own.locator('#until').textContent(), ja ? /^リコール 外-4285 の修理が済むか、対象外と分かるまで：.*屋外に/ : /^Until recall 外-4285 is done .*Park outdoors/);
      await own.selectOption('#market', 'other');
      await own.click('#generate');
      assert.match(await own.locator('#until').textContent(), ja ? /^この車種は、日本でリコールになっています。.*屋外に/ : /^This model has a recall in Japan\. .*Park outdoors/);
      // The Fit has the longest name, and with a year a second line about the notices for other cars.
      await open('?vehicle=fit-gk-gp&task=symptom&market=Japan');
      await own.fill('#year', '2018');
      await own.click('#generate');
      await first('Fit', 'own');
      await widen();
      await first('Fit', 'wide');
      // 2. The signs, as in the copied text, and each notice leads to its entry. The checklist stays open. One sign of the RX-8 belongs to two notices.
      const signs = own.locator('#signs li');
      for (const vehicle of ['rx8-se3p', 'serena']) {
        await open(`?vehicle=${vehicle}&task=symptom&market=Japan`);
        const { signs: found, signNotes } = expected({ vehicle });
        assert.deepEqual(await signs.locator('h4').allTextContents(), found.map(sign => sign.title));
        for (const [i, { japanese, now, source, notices }] of found.entries()) {
          const text = plain(await signs.nth(i).textContent());
          for (const words of [japanese ?? '', now, source, ...notices.map(({ label, about }) => label + (ja ? '：' : ': ') + about)]) assert.ok(text.includes(words), words);
          assert.deepEqual(await links(signs.nth(i).locator('a')), notices.map(({ path }) => ['../' + path, '_blank']));
        }
        assert.deepEqual(await own.locator('#signs section > p').allTextContents(), [messages[lang]['signs-first'], ...signNotes]);
        assert.equal(await own.locator('#signs section > p:has(+ .sign-list)').innerText(), messages[lang]['signs-first'], 'before the first sign');
        if (!ja) assert.equal(await own.locator('#signs [lang=ja]').count(), found.length, 'the Japanese names, to be shown at a dealer');
      }
      // 3. The recalls are lines that lead to the entries. What an entry tells a buyer to check is not on the page, open or folded.
      assert.deepEqual(await links(own.locator('#overview ol > li > a')), brief.references.map(({ localized }) => ['../' + localized[lang].path, '_blank']));
      assert.equal(await own.locator('.reference-card, #overview [aria-expanded], #overview .fold').count(), 0);
      const told = async () => (await own.locator('#result').textContent()) + await own.locator('#output').inputValue() + await own.locator('#checklist-output').inputValue() + await own.locator('#concern').getAttribute('placeholder');
      const buyer = ja ? /売主|購入|試乗|引き渡し|現車/ : /\bseller|\bbuy|purchas|test drive|\bviewing/i, everything = ja ? /全文つき/ : /with all details/;
      assert.doesNotMatch(await told(), buyer);
      assert.doesNotMatch(await own.locator('#download').textContent(), everything, 'the saved question has no full entries');
      // 4. The questions begin with the symptom card. It opens beside the checklist, because its text comes back into the form.
      assert.deepEqual(await links(own.locator('#questions a').first()), [['../' + brief.card.path, '_blank']]);
      const [card] = await Promise.all([small.waitForEvent('page'), own.locator('#card a').click()]);
      await card.waitForURL('**/' + brief.card.path);
      await card.close();
      // A trouble code in the concern leads to what it means, in a tab of its own, and the link goes with the code.
      const concern = await own.locator('#concern').inputValue();
      await own.fill('#concern', 'P0171');
      await own.click('#generate');
      assert.deepEqual(await links(own.locator('#code-link a')), [[`../tools/trouble-codes${ja ? '.ja' : ''}.html#P0171`, '_blank']]);
      await own.fill('#concern', concern);
      await own.click('#generate');
      assert.equal(await own.locator('#code-link a').count(), 0);
      // 5. The copied, the saved and the printed text, a shared link and the other language.
      assert.deepEqual([await own.locator('#output').inputValue(), await own.locator('#checklist-output').inputValue(), await own.locator('#print-output').textContent()], [brief.question, brief.worksheetText, brief.worksheetText]);
      await own.locator('#keep > summary').click();
      await own.click('#share');
      assert.equal(await own.locator('#share-value').inputValue(), `${site}tools/vehicle-brief${ja ? '.ja' : ''}.html?vehicle=serena&task=symptom&market=Japan`);
      await own.emulateMedia({ media: 'print' });
      assert.deepEqual(await own.locator('#danger, #signs, #questions, #overview').evaluateAll(nodes => nodes.map(node => [...node.querySelectorAll('*')].some(part => part.checkVisibility()))), [false, false, false, false], 'on paper only the text');
      const margin = '15mm', sheets = (await own.pdf({ format: 'A4', margin: { top: margin, right: margin, bottom: margin, left: margin } })).toString('latin1').match(/\/Type \/Page\b/g).length;
      assert.ok(sheets <= 4, `${sheets} sheets of A4 for the car with the most signs`); // 7 with the full entries, now 3, or 4 in a wide font
      await own.emulateMedia({ media: null });
      // Loaded again, the checklist is there again. With a code and a year only the signs are left that can go with it, or one sentence.
      await own.selectOption('#vehicle', 'atenza-gh');
      await own.selectOption('#code', 'GH5FW');
      await own.fill('#year', '2011');
      await own.click('#generate');
      await own.reload();
      await own.locator('#result').waitFor();
      assert.deepEqual([await own.locator('#danger section').count(), await signs.count(), await own.locator('#signs section > p').allTextContents()], [1, 0, [messages[lang]['no-signs']]]);
      // A car that is not in the list, and one from another country: the numbers and the card are for Japan.
      await own.selectOption('#vehicle', 'other');
      await own.click('#generate');
      assert.deepEqual([await own.locator('#danger section').count(), await own.locator('#signs *').count(), await own.locator('#card a').count()], [1, 0, 1]);
      await own.selectOption('#market', 'other');
      await own.click('#generate');
      assert.deepEqual([await own.locator('#danger section').count(), await own.locator('#danger a').count(), await own.locator('#card *').count()], [1, 0, 0]);
      // There no page says whom to call, so one sentence does, below the one on smoke and fire and still on the first screen.
      assert.deepEqual([await own.locator('#danger strong').textContent(), (await own.locator('#danger p').allTextContents()).slice(1)], [brief.stop.call, [messages[lang]['right-now'] + messages[lang]['fire-abroad'], messages[lang]['whom-abroad'], messages[lang].ring]]);
      assert.ok(await bottom('#danger section') <= 640);
      // Another goal has all of its own again: its words, its cards and its order.
      await own.selectOption('#task', 'buy');
      assert.match(await own.locator('#concern').getAttribute('placeholder'), buyer);
      await own.selectOption('#market', 'Japan');
      await own.selectOption('#vehicle', 'serena');
      await own.fill('#year', '');
      await own.click('#generate');
      assert.match(await own.locator('#download').textContent(), everything);
      assert.deepEqual(await own.locator('#danger *, #signs *, #card *').count(), 0);
      assert.equal(await own.locator('.reference-card').count(), cardsFor('serena', '', ''));
      assert.equal(await own.locator('#selection-status + #questions + #more-sources').count(), 1);
      if (!ja) assert.match(await own.locator('#questions a[hreflang=ja]').textContent(), /seller/);
      await own.click('#clear-inputs');
      await own.selectOption('#task', 'symptom');
      assert.doesNotMatch(await own.locator('#concern').getAttribute('placeholder'), buyer);
      await own.click('#clear-inputs');
      assert.match(await own.locator('#concern').getAttribute('placeholder'), buyer, 'cleared, the first goal is chosen again');
      await open('?task=symptom', '#generate:enabled');
      assert.doesNotMatch(await own.locator('#concern').getAttribute('placeholder'), buyer, 'a link with this goal and no car');
      assert.deepEqual(errors, []);
      await open('?vehicle=dayz-b43w&task=symptom&market=Japan');
      await own.screenshot({ path: `browser-artifacts/symptom-${lang}-360.png` });
    } finally { await small.close(); }
  }
  // The prepared date is the visitor's local date: 01:30 on 29 November in Tokyo is still 28 November in UTC.
  const tokyo = await browser.newContext({ timezoneId: 'Asia/Tokyo' });
  try {
    const tokyoPage = await tokyo.newPage();
    await tokyoPage.clock.setFixedTime(new Date('2026-11-28T16:30:00Z'));
    await tokyoPage.goto(base + 'tools/vehicle-brief.ja.html');
    await tokyoPage.waitForFunction(() => !document.querySelector('[data-demo=nbox]').disabled);
    await tokyoPage.click('[data-demo=nbox]');
    assert.match(await tokyoPage.locator('#output').inputValue(), /^作成日: 2026-11-29$/m);
    assert.match(await tokyoPage.locator('#checklist-output').inputValue(), /^作成日: 2026-11-29$/m);
  } finally {
    await tokyo.close();
  }
  for (const lang of ['en', 'ja']) {
    const preview =`tools/obd2-preview${lang === 'ja' ? '.ja' : ''}.html`;
    for (const width of [390, 1365]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(base + preview);
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      assert.equal(await page.locator('details').count(), 3);
      for (const card of await page.locator('details').all()) {
        await card.locator('summary').click();
        assert.equal(await card.evaluate(element => element.open), true);
        assert.equal(await card.locator('.body').isVisible(), true);
      }
      const prompt = await page.locator('#sample-prompt').inputValue();
      for (const value of ['P0420', '98 km', '2,210 rpm', '740 rpm']) assert.ok(prompt.includes(value));
      assert.ok(await page.locator('#sample-prompt').getAttribute('readonly') !== null);
      const requests = [];
      const captureRequest = request => requests.push(request.url());
      page.on('request', captureRequest);
      const storageBefore = await page.evaluate(() => [JSON.stringify(localStorage), JSON.stringify(sessionStorage)]);
      const note = await page.locator('#sample-handover').inputValue();
      for (const value of ['P0420', '98 km', '2,210 rpm', '740 rpm']) assert.ok(note.includes(value));
      assert.ok(note.includes(lang === 'ja' ? '模擬サンプル' : 'SIMULATED EXAMPLE'));
      const editedNote = note + '\nTest observation';
      await page.locator('#sample-handover').fill(editedNote);
      await page.click('#copy-handover');
      await page.waitForFunction(() => !document.querySelector('#copy-handover').disabled);
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), editedNote);
      assert.equal(await page.locator('#handover-status').textContent(), await page.locator('#copy-handover').getAttribute('data-success'));
      await page.click('#copy-prompt');
      await page.waitForFunction(() => !document.querySelector('#copy-prompt').disabled);
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), prompt);
      assert.equal(await page.locator('#copy-status').textContent(), await page.locator('#copy-prompt').getAttribute('data-success'));
      // Cover both unsupported clipboard APIs and permission rejection.
      await page.evaluate(mode => Object.defineProperty(navigator, 'clipboard', {
        value: mode === 390 ? undefined : { writeText: async () => { throw new Error('Permission denied'); } },
        configurable: true
      }), width);
      await page.click('#copy-prompt');
      await page.waitForFunction(() => !document.querySelector('#copy-prompt').disabled);
      assert.equal(await page.locator('#copy-status').textContent(), await page.locator('#copy-prompt').getAttribute('data-fallback'));
      assert.equal(await page.evaluate(() => document.activeElement.id), 'sample-prompt');
      assert.deepEqual(await page.locator('#sample-prompt').evaluate(el => [el.selectionStart, el.selectionEnd]), [0, prompt.length]);
      await page.click('#copy-handover');
      await page.waitForFunction(() => !document.querySelector('#copy-handover').disabled);
      assert.equal(await page.locator('#handover-status').textContent(), await page.locator('#copy-handover').getAttribute('data-fallback'));
      assert.equal(await page.evaluate(() => document.activeElement.id), 'sample-handover');
      assert.deepEqual(await page.locator('#sample-handover').evaluate(el => [el.selectionStart, el.selectionEnd]), [0, editedNote.length]);
      assert.deepEqual(await page.evaluate(() => [JSON.stringify(localStorage), JSON.stringify(sessionStorage)]), storageBefore);
      assert.deepEqual(requests, [], 'Copying must not submit the sample to any service');
      page.off('request', captureRequest);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'OBD preview must fit the viewport');
      await page.screenshot({ path: `browser-artifacts/obd-preview-${lang}-${width}.png`, fullPage: true });
      const alternateLang = lang === 'en' ? 'ja' : 'en';
      await page.locator(`header a[hreflang="${alternateLang}"]`).click();
      assert.equal(await page.locator('html').getAttribute('lang'), alternateLang);
    }
    // The page remains useful when JavaScript is disabled.
    const noScript = await browser.newContext({ javaScriptEnabled: false });
    try {
      const staticPage = await noScript.newPage();
      await staticPage.goto(base + preview);
      await staticPage.locator('summary').first().click();
      assert.equal(await staticPage.locator('details .body').first().isVisible(), true);
      assert.ok((await staticPage.locator('#sample-prompt').inputValue()).includes('P0420'));
      assert.equal(await staticPage.locator('#copy-prompt').isVisible(), false);
      assert.ok((await staticPage.locator('#sample-handover').inputValue()).includes('P0420'));
      await staticPage.locator('#sample-handover').fill('Editable without JavaScript');
      assert.equal(await staticPage.locator('#sample-handover').inputValue(), 'Editable without JavaScript');
      assert.equal(await staticPage.locator('#copy-handover').isVisible(), false);
      // The checklist needs it. The page says so on the first screen of a phone and leads to the recalls, which do not.
      await staticPage.setViewportSize({ width: 390, height: 844 });
      await staticPage.goto(base + preview.replace('obd2-preview', 'vehicle-brief'));
      const { y, height } = await staticPage.locator('#not-working').boundingBox();
      assert.ok(y + height <= 844, `the message ends at ${y + height} px`);
      assert.equal(await staticPage.locator('#brief-form').isVisible(), false, 'no form that cannot be used');
      assert.equal(await staticPage.locator('#not-working a').getAttribute('href'), `/automotive-ai-skills/cars/${lang === 'ja' ? 'README.ja.html' : ''}`);
    } finally { await noScript.close(); }
  }
  // The pages of the cars, as a buyer uses them on a phone: from the landing page to the list, to a car, to its checklist and back.
  await page.setViewportSize({ width: 390, height: 844 });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  // Whoever has set a phone of 360 px to 200 % has room for 180 px: nothing may stick out at the side there.
  // The web fonts are narrow. Whoever does not get them may see a wide one.
  const enlarged = async name => {
    await page.setViewportSize({ width: 180, height: 422 });
    assert.ok(await fits(), `${name} at 200 %`);
    const wide = await page.addStyleTag({ content: '* { font-family: "DejaVu Sans", Verdana, sans-serif !important; }' });
    assert.ok(await fits(), `${name} at 200 % with a wide font`);
    await wide.evaluate(node => node.remove());
    await page.setViewportSize({ width: 390, height: 844 });
  };
  for (const suffix of ['.ja', '']) {
    await page.goto(base + `tools/vehicle-brief${suffix}.html?vehicle=fit-gk-gp&task=buy&market=Japan`);
    await page.locator('#result').waitFor({ state: 'visible' });
    await page.locator('#result details').evaluateAll(nodes => nodes.forEach(node => { node.open = true; }));
    await enlarged(`the checklist${suffix}`);
    await page.setViewportSize({ width: 180, height: 422 });
    await page.fill('#year', '2019');
    assert.ok(await page.locator('#year').evaluate(field => field.scrollWidth <= field.clientWidth), 'one can read the year at 200 %, too');
    await page.setViewportSize({ width: 390, height: 844 });
  }
  // The start pages show what to press on the first phone screen, the landing page in both languages.
  const english = [/^Make a checklist\s→$/, /^See recalls by car \(Japan\)\s→$/], japanese = [/^チェックリストを作る\s→$/, /^車種別のリコールを見る\s→$/];
  for (const [start, names] of [['README.ja.html', japanese], ['README.html', english], ['', [...english, ...japanese]]]) {
    await page.goto(base + start);
    assert.ok(await fits(), start);
    for (const name of names) {
      const { y, height } = await page.getByRole('link', { name }).boundingBox();
      assert.ok(y + height <= 844, `${start || 'index.html'}: ${name} ends at ${y + height} px, below the first phone screen`);
    }
    // Whose car does not go on right now finds the way there, too.
    const now = await page.locator('main p > a[href*="car-stopped"], .hero .now a').all();
    assert.equal(now.length, 2, start);
    // A red light first, straight to what to do. The landing page has both languages and no room for it; there the page behind it says it in its first line.
    if (start) assert.ok(decodeURI(await now[0].getAttribute('href')).endsWith(start === 'README.ja.html' ? '#赤い警告灯' : '#a-red-warning-light'), start);
    for (const line of now) {
      const { y, height } = await line.boundingBox();
      assert.ok(y + height <= 844, `${start || 'index.html'}: ${await line.textContent()} ends at ${y + height} px, below the first phone screen`);
    }
    await enlarged(start || 'index.html');
  }
  // The landing page has a header of its own, but the menu of the other pages.
  assert.equal(await page.locator('.shell-nav').getByRole('link', { name: 'Make a checklist', exact: true }).count(), 1);
  await page.getByRole('link', { name: japanese[1] }).click();
  await page.waitForURL(base + 'cars/README.ja.html');
  // The contrast of small text against what is behind it (WCAG AA needs 4.5), or of an edge (3).
  const contrast = (locator, edge) => locator.first().evaluate((node, edge) => {
    let behind = edge ? node.parentElement : node;
    while (behind.parentElement && getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)') behind = behind.parentElement;
    const light = color => color.match(/[\d.]+/g).slice(0, 3).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const [high, low] = [getComputedStyle(node)[edge ? 'borderTopColor' : 'color'], getComputedStyle(behind).backgroundColor].map(light).sort((a, b) => b - a);
    return (high + 0.05) / (low + 0.05);
  }, edge);
  const text = locator => locator.evaluateAll(nodes => nodes.map(node => node.textContent.replace(/\s+/g, ' ').trim()));
  // The box at the top of the page of a car: the steps in the order in which one does them, and what to show the seller.
  const boxes = {
    en: { name: 'Check this car for recalls', steps: [/chassis number/, /maker's lookup/, /repair records/, /nothing shows that a repair is done, call the nearest MAKER dealer/],
      phone: 'By phone: ', answer: 'How to read the answer →', say: ['車台番号を教えてください。', 'リコールなどの作業記録を見せてください。', '引き渡しの前に、リコールの修理を済ませてもらえますか。'],
      look: ({ length }) => (length > 6 ? 'look for the numbers of the notices below.' : `look for ${length > 1 ? 'these numbers' : 'this number'}: `), joiner: ', ', differ: 'Not every number concerns every car.',
      says: ['DONE means this repair is done.', 'A repair before April 2026 may not show DONE; then the record counts.',
        'The repair is free in Japan (some cars are not affected).', 'リコールなどの作業記録を見せてください'],
      delays: { over_two_weeks: 'It can take two weeks or more to appear.', about_two_weeks: 'It can take about two weeks to appear.' },
      until: 'Until recall NUMBERS is done or ruled out:' },
    ja: { name: 'この車のリコールを調べる', steps: [/車台番号/, /メーカーの検索/, /作業記録でも同じ番号/, /済んだと確かめられない番号があれば、MAKERの販売店/],
      phone: '電話で調べる場合：', answer: '結果の読み方 →', say: [],
      look: ({ length }) => (length > 6 ? '下のリコールなどの番号を探します。' : 'この番号を探します：'), joiner: '・', differ: '車によって、関係のない番号もあります。',
      says: ['「DONE」は、その修理が済んだという意味です。', '2026年4月より前の修理は「DONE」と出ないことがあり、そのときは記録が頼りです。',
        '修理は無料です（対象外の車もあります）。', 'リコールなどの作業記録を見せてください'],
      delays: { over_two_weeks: '出るまで2週間以上かかることがあります。', about_two_weeks: '出るまで約2週間かかることがあります。' },
      until: 'リコール NUMBERS の修理が済むか、対象外と分かるまで：' },
  };
  // Both lists are Markdown, so that GitHub shows them (car_list in scripts/build_car_pages.py), with the whole address of each page. They
  // look like the one of the landing page (_includes/cars.html): the same cars in the same boxes, next to each other if there is room.
  const list = async () => [await text(page.locator('.car-note, .car-list > .res-block')), await page.locator('.car-list a').evaluateAll(cars => cars.map(a => a.href))];
  const columns = () => page.locator('.car-list > .res-block').evaluateAll(boxes => new Set(boxes.map(box => box.getBoundingClientRect().x)).size);
  await page.goto(base);
  const [landing, pages] = await list();
  assert.ok(pages.length >= 34);
  for (const [lang, index, suffix] of [['en', 'cars/index.html', '.html'], ['ja', 'cars/README.ja.html', '.ja.html']]) {
    await page.setViewportSize({ width: 1365, height: 844 });
    await page.goto(base + index);
    assert.ok(await columns() > 1, `${index} has columns on a desktop`);
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await columns(), 1, index);
    assert.ok(await fits(), index);
    assert.ok(await contrast(page.locator('.car-list h3')) >= 4.5, 'the names of the makers are easy to read');
    assert.deepEqual(await page.locator('.shell-nav > *, .car-list a').evaluateAll(list => list.filter(node => node.getBoundingClientRect().height < 30).map(node => node.textContent)), [], `${index}: large enough for a finger`);
    await enlarged(index);
    const [shown, addresses] = await list(), links = addresses.map(link => link.replace('https://shoka-jp.github.io/automotive-ai-skills/', base));
    if (lang === 'en') assert.deepEqual(shown, landing);
    assert.deepEqual(links, pages.map(link => link.replace(/\.html$/, suffix)), index);
    for (const link of links) {
      await page.goto(link);
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      assert.ok(await page.locator('.car-notices > li').count(), link);
      assert.equal(await page.locator('h1').evaluate(node => getComputedStyle(node).textTransform), 'none', 'eK and i-DCD keep their letters');
      for (const width of [180, 360, 390]) {
        await page.setViewportSize({ width, height: 844 });
        assert.ok(await fits(), `${link} at ${width} px`);
      }
      const vehicle = link.split('/').pop().replace(suffix, ''), { maker, work, numbers, differ } = carPages.cars[vehicle], words = boxes[lang];
      const box = page.getByRole('region', { name: words.name, exact: true }), steps = box.locator('ol > li');
      assert.equal(await box.count(), 1, 'a screen reader names the box');
      assert.equal(await box.getByRole('heading', { level: 2, name: words.name, exact: true }).count(), 1, 'whoever goes from heading to heading finds the steps');
      const heads = await text(steps.locator('p:first-child > strong'));
      // First compare the lookup and the records, then call about what is left. Without a repair there are no records to ask for.
      const own = list => list.filter((_, i) => work || i !== list.length - 2);
      assert.equal(heads.length, own(words.steps).length, link);
      own(words.steps).forEach((step, i) => assert.match(heads[i], new RegExp(step.source.replace('MAKER', maker[lang])), link));
      assert.deepEqual(await text(box.locator('.car-say[lang=ja]')), own(words.say), 'sentences in Japanese to show to the seller');
      assert.deepEqual(await steps.last().locator('p:last-child > a').evaluateAll(links => links.map(a => a.getAttribute('href'))), [`/automotive-ai-skills/docs/before-you-sign${lang === 'ja' ? '.ja' : ''}.html`], `${link}: the promise of the seller belongs on paper`);
      // Owners in other countries read the English pages.
      assert.deepEqual(await box.locator('.car-abroad a').evaluateAll(links => links.map(a => a.getAttribute('href'))), lang === 'en' ? ['/automotive-ai-skills/docs/car-from-japan-abroad.html'] : [], link);
      // The cards leave out what the box says for every notice (IN_THE_BOX in scripts/build_car_pages.py), so every box has to say it.
      const [said] = await text(box), { delay, done: word, done_en: english, unsaid } = makers[maker.en], done = lang === 'en' && english ? `“${english}”` : word; // the word on the linked page
      // Where the maker does not tell how a finished repair looks in its lookup, the box says that instead of the two sentences about the word.
      // One that has neither recalls nor repairs of this month says so, because a new recall is missing there.
      const says = [...(unsaid ? [data.recall_lookups.texts[lang].unsaid, ...words.says.slice(2)] : words.says), ...(delay === 'month_end' ? [data.recall_lookups.texts[lang].month_end] : [])];
      for (const sentence of [words.look(numbers), ...says]) assert.ok(said.includes(sentence.replace('DONE', done)), `${link}: the box does not say “${sentence}”`);
      // The numbers stand on a line of their own, so that one can compare them with the answer of the lookup.
      assert.deepEqual(await text(steps.nth(1).locator('.car-numbers')), numbers.length > 6 ? [] : [numbers.join(words.joiner)], link);
      assert.equal(said.includes(words.differ), differ, `${link}: not every number is for every code and year`);
      assert.deepEqual(Object.keys(words.delays).filter(key => said.includes(words.delays[key])), delay in words.delays ? [delay] : [], `${link}: how long ${done} can take, as far as the maker says it`);
      // The second step has the link and phone number of the brief (_includes/recall-lookup.html and recallLookup() in brief-core.js).
      const { links: [lookup], phone } = makeBrief(data, { vehicle, market: 'Japan', task: 'buy', lang }).lookup;
      const second = await steps.nth(1).locator('a:not([href="#notices"])').evaluateAll(list => list.map(a => [a.textContent.replace(/\s+/g, ' ').trim(), a.getAttribute('href')]));
      assert.deepEqual(second.slice(0, -1), [[lookup.label, lookup.url], ...(phone ? [[phone.number, `tel:${phone.number.replaceAll('-', '')}`]] : [])], link);
      if (phone) assert.ok((await text(steps.nth(1).locator('p'))).includes(words.phone + phone.number), link);
      // Where the numbers do not stand in the step, it leads to their list, which begins behind the signs.
      assert.deepEqual([await steps.nth(1).locator('a[href="#notices"]').count(), await page.locator('h2#notices').count()], [numbers.length > 6 ? 1 : 0, 1], link);
      assert.equal(second.at(-1)[0], words.answer);
      assert.match(second.at(-1)[1], new RegExp(`/docs/recall-lookups${lang === 'ja' ? '\\.ja' : ''}\\.html#`), 'what an answer means stands on one page only');
      const button = await steps.nth(1).locator('.car-button').boundingBox(), { signs, urgent = [] } = carPages.cars[vehicle];
      // Advice that holds until the repair stands above it and takes its place, with a wide font also a few lines more.
      assert.ok(button.y + button.height <= (urgent.length ? 844 * 1.25 : 844), `${link}: the lookup is on the first screen of a phone`);
      // For an owner whose car behaves strangely, one line leads to the signs. On a small phone it stands there together with the first step.
      await page.setViewportSize({ width: 360, height: 640 });
      const strange = page.locator('.car-strange a[href="#signs"]');
      assert.equal(await strange.count(), signs.length ? 1 : 0, link);
      // What has to be done until the repair, such as parking outdoors, comes before everything else, and then the first step can stand further down.
      const until = page.locator('h1 + .car-urgent');
      assert.deepEqual(await text(page.locator('.car-urgent')), urgent.map(own => `${words.until.replace('NUMBERS', own.numbers.join(words.joiner))} ${own[lang]}`), link);
      assert.equal(await until.count(), urgent.length ? 1 : 0, link);
      for (const node of urgent.length ? [until] : [strange, box.locator('h2'), steps.first().locator('strong').first()]) if (await node.count()) {
        const { y, height } = await node.boundingBox();
        assert.ok(y + height <= 640, `${link}: “${await node.textContent()}” ends at ${y + height} px`);
      }
      assert.equal(await page.locator('#signs h3').count(), signs.length, link);
      // Below the signs one link leads on, to the checklist of this car for a symptom. Large enough for a finger, and none without a sign.
      const way = page.locator('main a[href*="task=symptom"]'), checklist = `/automotive-ai-skills/tools/vehicle-brief${suffix}?vehicle=${vehicle}&task=symptom&market=Japan`;
      assert.deepEqual(await way.evaluateAll(list => list.map(a => a.getAttribute('href'))), signs.length ? [checklist] : [], link);
      assert.equal(await page.locator('#signs > ul ~ .car-symptom > a').count(), signs.length ? 1 : 0, link);
      if (signs.length) assert.ok((await way.boundingBox()).height >= 36 && { en: /^Explain the symptom .*AI\s→$/, ja: /^症状を整理して、.*AIに見せる\s→$/ }[lang].test(await way.textContent()), link);
      // Before any sign: 119 for smoke, fire or a leak, and the page for a stopped car for whoever stands beside the road.
      assert.deepEqual(await page.locator('#signs h2 + p a').evaluateAll(links => links.map(a => a.getAttribute('href'))), ['tel:119', `/automotive-ai-skills/docs/car-stopped${lang === 'ja' ? '.ja' : ''}.html`], link);
      await page.setViewportSize({ width: 390, height: 844 });
      assert.equal(await box.locator(':scope > ol + p > .btn-primary').count(), 1, 'the checklist comes after the steps');
      // One list has each model code once: its checklist, unless the car has only one code, and the list of the transport ministry.
      const codes = [...new Set(carPages.cars[vehicle].codes.flatMap(row => row.codes))];
      assert.equal(await box.locator('a[href="#codes"]').count(), codes.length > 1 ? 1 : 0, link);
      assert.deepEqual(await page.locator('#codes li p').evaluateAll(list => list.map(p => [p.querySelector('.code').textContent, ...[...p.querySelectorAll('a')].map(a => a.getAttribute('href').replace('/automotive-ai-skills/tools/', ''))])),
        codes.map(code => [code, ...(codes.length > 1 ? [`vehicle-brief${suffix}?vehicle=${vehicle}&task=buy&market=Japan#code=${code}`] : []), carPages.official + code]), link);
      assert.deepEqual(await page.locator('.car-box, .car-notices').evaluateAll(nodes => nodes.map(node => node.className.split(' ').pop())), ['car-lookup', 'car-signs', 'car-codes', 'car-notices'], 'the lookup comes first');
      // A card has the line "What to check" only if its notice needs more than the box at the top, and always the link to the entry.
      const [first, full] = lang === 'ja' ? ['確かめること：', '資料の全文 →'] : ['What to check: ', 'Full reference →'];
      const rest = carPages.cars[vehicle].items.map(({ entry }) => carPages.entries[entry][lang].check);
      assert.deepEqual(await text(page.locator('.car-notices > li > p:last-child')), rest.map(check => (check ? `${first}${check} ${full}` : full)), link);
    }
    await page.goto(base + 'data/known-issues/honda-idcd-dct-judder' + suffix);
    assert.equal(await page.locator('h1').evaluate(node => getComputedStyle(node).textTransform), 'none', 'also on the entries');
    // The button gives a checklist with every notice of the page, without another choice, and the brief leads back to the page.
    for (const vehicle of ['fit-gk-gp', 'wagon-r']) {
      await page.goto(`${base}cars/${vehicle}${suffix}`);
      await page.screenshot({ path: `browser-artifacts/car-page-${vehicle}-${lang}-390.png`, fullPage: true });
      const cards = await page.locator('.car-notices > li').evaluateAll(list => list.map(li => li.id));
      // From the line at the top to the signs, and from a sign to the card of its notice.
      const { signs } = carPages.cars[vehicle], shown = async selector => { await still(page); const { y } = await page.locator(selector).boundingBox(); return y >= -1 && y < 200; };
      await page.locator('.car-strange a').click();
      assert.ok(await shown('#signs h2'), vehicle);
      const sign = signs.findIndex(([first]) => !first.elsewhere);
      await page.locator('#signs > ul > li').nth(sign).locator('a').first().click();
      assert.ok(await shown(`#${signs[sign][0].entry} h3`), vehicle);
      await enlarged(`${vehicle}, ${lang}`);
      // On paper: dark letters also from a dark screen, no menu, and the addresses of the page and of the lookup, because nobody can press there.
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.reload();
      await page.emulateMedia({ media: 'print' });
      await page.setViewportSize({ width: 718, height: 1000 }); // A4 without its margins
      assert.deepEqual(await page.locator('body').evaluate(node => [getComputedStyle(node).color, getComputedStyle(node).backgroundColor]), ['rgb(26, 32, 40)', 'rgb(255, 255, 255)']);
      for (const useless of ['.shell-header', '.doc-langs', 'main .btn', '.car-strange', '.car-symptom', '.shell-footer']) assert.equal(await page.locator(useless).first().isVisible(), false, useless);
      const added = (selector, part) => page.locator(selector).evaluate((node, part) => getComputedStyle(node, part).content, part);
      assert.deepEqual([await page.locator('.doc-path').isVisible(), await added('.doc-path', '::before'), await page.locator('.doc-path').textContent()],
        [true, '"https://shoka-jp.github.io/automotive-ai-skills"', `/cars/${vehicle}${suffix}`]);
      assert.match(await added('.car-button', '::after'), /https:|attr\(href\)/);
      await page.emulateMedia({ media: 'screen', colorScheme: 'light' });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('main .btn-primary').click();
      await page.waitForFunction(() => document.querySelector('#generate') && !document.querySelector('#generate').disabled);
      assert.deepEqual([await page.locator('#vehicle').inputValue(), await page.locator('#market').inputValue()], [vehicle, 'Japan']);
      await page.click('#generate');
      const attached = await page.locator('.reference-card').evaluateAll(list => list.map(card => card.id));
      assert.deepEqual(attached.sort(), cards.sort(), `${vehicle}: the checklist has all ${cards.length} cards of the page`);
      const back = page.locator('#more-sources > p a');
      assert.match(await back.evaluate(node => getComputedStyle(node).textDecorationLine), /underline/, 'it looks like a link');
      await back.click();
      await page.waitForURL(`${base}cars/${vehicle}${suffix}`);
      // The link below the signs brings the same car, and the goal for its owner.
      await page.locator('.car-symptom a').click();
      await page.locator('#danger section').waitFor();
      assert.deepEqual([await page.locator('#vehicle').inputValue(), await page.locator('#task').inputValue(), await page.locator('#market').inputValue()], [vehicle, 'symptom', 'Japan']);
      assert.equal(await page.locator('#signs h4').count(), signs.length, 'the signs of the page');
    }
  }
  // In the sun: one sees where the fields and the buttons of the form are, in both themes.
  for (const colorScheme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme });
    await page.goto(base + 'tools/vehicle-brief.ja.html');
    for (const id of ['#vehicle', '#year', '#concern', '#generate']) assert.ok(await contrast(page.locator(id), true) >= 3, `${id}, ${colorScheme}`);
  }
  // Two fonts come from another company. A page must not stay white until that answers.
  const patient = await browser.newContext(), first = await patient.newPage();
  await patient.route('https://fonts.googleapis.com/**', () => {}); // no answer
  for (const path of ['', 'cars/fit-gk-gp.ja.html']) {
    await first.goto(base + path, { waitUntil: 'commit' });
    await first.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length, null, { timeout: 5000 });
  }
  await patient.close();
  // An example question for an AI wraps on a phone, and one line above the questions tells what they are.
  for (const [path, line] of [
    ['data/known-issues/honda-nbox-jf3-jf4-fuel-pump.html', 'Example question for an AI (change it to fit your car):'],
    ['data/known-issues/honda-nbox-jf3-jf4-fuel-pump.ja.html', 'AIに聞くときの例（自分の車に直して使ってください）：'],
    ['skills/used-car-inspector/README.html', 'Example questions for an AI (change them to fit your vehicle):'],
    ['skills/used-car-inspector/README.ja.html', 'AIに聞くときの例（自分の車や状況に合わせて直してください）：'],
    ['skills/used-car-inspector/README.es.html', 'Preguntas de ejemplo para una IA (adáptalas a tu vehículo):'],
  ]) {
    await page.goto(base + path);
    assert.ok(await fits(), path);
    assert.deepEqual(await text(page.locator('.ask-ai')), [line], path);
    const questions = await page.locator('.language-text pre').evaluateAll(list => list.map(pre => pre.scrollWidth <= pre.clientWidth));
    assert.ok(questions.length && questions.every(Boolean), `${path}: nobody has to scroll a question sideways`);
    // The other languages: large enough for a finger, easy to read, and no address beside them.
    for (const link of await page.locator('.doc-langs a').all()) {
      const { width, height } = await link.boundingBox();
      assert.ok(width >= 40 && height >= 36, `${path}: ${width} x ${height}`);
      assert.ok(await contrast(link) >= 4.5, `${path}: ${await link.textContent()}`);
    }
    assert.equal(await page.locator('.doc-langs a[aria-current=page]').count(), 1, path);
    // One switch between the languages: the bar has their names, and the line for GitHub under the title is gone.
    assert.deepEqual(await page.locator('.doc-langs a').evaluateAll(list => list.map(a => `${a.lang} ${a.hreflang} ${a.textContent}`)),
      ['en en English', 'ja ja 日本語', ...(path.startsWith('skills/') ? ['es es Español'] : [])], path);
    assert.equal(await page.locator('main td', { hasText: /^\s*(?:English|日本語|Español)\s*$/ }).count(), 0, path);
    assert.equal(await page.locator('.doc-path').isVisible(), false, path);
  }
  // A folder tree would fall apart if it wrapped; it scrolls inside its box.
  await page.goto(base + 'docs/skill-authoring-guide.html');
  assert.equal(await page.locator('main.wrap-text').count(), 0);
  // The drawing of the four steps: every text ends inside its box, with the fonts of this machine and some room for wider ones.
  for (const suffix of ['', '.ja']) {
    await page.goto(`${base}assets/vehicle-brief-overview${suffix}.svg`);
    const tight = await page.evaluate(() => { const texts = [...document.querySelectorAll('text')];
      return [texts.length, texts.filter(text => { const { x, width } = text.getBBox(), button = text.matches('.label') && text.previousElementSibling.getBBox();
        return button ? x < button.x + 5 || x + width > button.x + button.width - 5 : x + width * 1.08 > 322; }).map(text => text.textContent)]; });
    assert.deepEqual(tight, [10, []], suffix);
  }
  // What to get in writing before one signs: the way from the checklist, and back to it. One can tell the points apart.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [lang, suffix] of [['ja', '.ja'], ['en', '']]) {
    await page.goto(`${base}tools/vehicle-brief${suffix}.html?vehicle=nbox&task=buy&market=Japan`);
    await page.locator('#guide-link').click();
    await page.waitForURL(`${base}docs/before-you-sign${suffix}.html`);
    assert.equal(await page.locator('h1').textContent(), data.workflows.find(({ id }) => id === 'buy').guide[lang].title);
    assert.ok(await fits(), lang);
    const apart = await page.locator('main ol').first().locator('li').evaluateAll(points => points.slice(1).map((point, i) => point.getBoundingClientRect().top - points[i].getBoundingClientRect().bottom));
    assert.ok(apart.length && apart.every(gap => gap >= 8), String(apart));
    await enlarged(`what to get in writing, ${lang}`);
    await page.goBack();
    await page.locator('#guide-link').waitFor({ state: 'visible' });
    // Whoever sells a car lands at the questions for sellers, not at those for buyers.
    await page.goto(`${base}tools/vehicle-brief${suffix}.html?vehicle=nbox&task=sell&market=Japan`);
    await page.locator('#guide-link').click();
    await page.waitForURL(`${base}docs/before-you-sign${suffix}.html#selling`);
    await still(page);
    const { y } = await page.getByRole('heading', { level: 2, name: data.workflows.find(({ id }) => id === 'sell').guide[lang].title, exact: true }).boundingBox();
    assert.ok(y >= 0 && y < 200, `${lang}: the part for sellers begins at ${y} px`);
  }
  // Beside a car that does not go on, with a small phone and without JavaScript: “everybody out” and the call to 110 stand on the first screen.
  const roadside = await browser.newContext({ viewport: { width: 360, height: 640 }, javaScriptEnabled: false });
  try {
    const help = await roadside.newPage();
    for (const suffix of ['.ja', '']) {
      await help.goto(`${base}docs/car-stopped${suffix}.html`);
      const [, out, call] = await help.locator('main ol').first().locator('li').all(), number = call.locator('a[href="tel:110"]');
      for (const step of [out, call]) {
        const { y, height } = await step.boundingBox();
        assert.ok(y + height <= 640, `car-stopped${suffix}: “${await step.textContent()}” ends at ${y + height} px`);
      }
      assert.ok((await number.boundingBox()).height >= 30, 'large enough for a cold finger');
      // The jumps at the top, and every other link to a part of the page, lead to a heading.
      const jumps = await help.locator('main a[href^="#"]').evaluateAll(links => links.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1)))?.tagName));
      assert.ok(jumps.length > 4 && jumps.every(tag => tag === 'H2'), String(jumps));
      for (const width of [360, 180]) {
        await help.setViewportSize({ width, height: 640 });
        assert.ok(await help.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `car-stopped${suffix} at ${width} px`);
      }
      await help.setViewportSize({ width: 360, height: 640 });
      await help.screenshot({ path: `browser-artifacts/car-stopped${suffix}-360.png` });
      // For the glove box: both sides of one sheet, in letters for a dark car, and with the sentences for the phone.
      await help.emulateMedia({ media: 'print' });
      const margin = '10mm', paper = await help.pdf({ format: 'A4', margin: { top: margin, right: margin, bottom: margin, left: margin } });
      assert.equal(paper.toString('latin1').match(/\/Type \/Page\b/g)?.length, 2, `car-stopped${suffix}: pages of paper`);
      assert.ok(await help.locator('main li').first().evaluate(node => parseFloat(getComputedStyle(node).fontSize) * 0.75) >= 9.5, `car-stopped${suffix}: letters of 9.5 points`);
      await help.emulateMedia({ media: 'screen' });
    }
    // The car does not start, or a tire is flat: what is dangerous begins on the first screen and ends soon below it, the jumps lead to a heading,
    // and on paper it is one sheet at most.
    for (const name of ['car-does-not-start', 'flat-tire'].flatMap(page => [`${page}.ja`, page])) {
      await help.goto(`${base}docs/${name}.html`);
      const first = help.locator('main h2').first(), points = await first.locator('xpath=following-sibling::ul[1]').boundingBox();
      assert.ok(points.y <= 360 && points.y + points.height <= 640 * 1.5, `${name}: what comes first stands at ${points.y} to ${points.y + points.height} px`);
      const jumps = await help.locator('main a[href^="#"]').evaluateAll(links => links.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1)))?.tagName));
      assert.ok(jumps.length > 4 && jumps.every(tag => tag === 'H2'), String(jumps));
      for (const width of [360, 180]) {
        await help.setViewportSize({ width, height: 640 });
        assert.ok(await help.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} at ${width} px`);
      }
      await help.setViewportSize({ width: 360, height: 640 });
      await help.screenshot({ path: `browser-artifacts/${name}-360.png` });
      await help.emulateMedia({ media: 'print' });
      assert.ok((await help.pdf({ format: 'A4' })).toString('latin1').match(/\/Type \/Page\b/g).length <= 2, `${name}: pages of paper`);
      await help.emulateMedia({ media: 'screen' });
    }
  } finally { await roadside.close(); }
  // The questions to show at a counter: nothing sticks out on a small phone, and on paper each page is one sheet.
  for (const suffix of ['.ja', '']) {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(`${base}docs/before-you-say-yes${suffix}.html`);
    assert.ok(await fits(), `before-you-say-yes${suffix}`);
    assert.equal(await page.locator('main ol').first().locator('li > strong:first-child').count(), 6);
    await enlarged(`before you say yes${suffix}`);
    await page.emulateMedia({ media: 'print' });
    const margin = '10mm', paper = await page.pdf({ format: 'A4', margin: { top: margin, right: margin, bottom: margin, left: margin } });
    await page.emulateMedia({ media: 'screen' });
    assert.equal(paper.toString('latin1').match(/\/Type \/Page\b/g)?.length, 1, `before-you-say-yes${suffix}: sheets of paper`);
  }
  // The lookups of the makers: a small phone shows the whole table, and no phone number breaks.
  await page.setViewportSize({ width: 360, height: 640 });
  for (const suffix of ['', '.ja', '.es']) {
    await page.goto(`${base}docs/recall-lookups${suffix}.html`);
    const table = await page.locator('main table:has(thead)').evaluate(node => ({ rows: node.querySelectorAll('tbody tr').length, right: Math.max(...[...node.querySelectorAll('td')].map(cell => cell.getBoundingClientRect().right)) }));
    assert.equal(table.rows, Object.keys(makers).length, suffix);
    assert.ok(await fits() && table.right <= 360, `${suffix}: the table ends at ${table.right} px`);
    const phones = await page.locator('main a[href^="tel:"]').evaluateAll(list => list.map(a => a.getClientRects().length));
    assert.ok(phones.length >= Object.values(makers).filter(maker => maker.phone).length && phones.every(lines => lines === 1), suffix);
  }
  assert.deepEqual(errors, []);
  console.log('OK: bilingual builders, car pages and OBD previews; copy/fallback, downloads, privacy, language switching, no-JS use, and mobile layout.');
} finally { await browser.close(); server.close(); }
// The pages that read a car and make a symptom card have tests of their own. They run in the same job, but not in this process, where taps work in another way (above).
for (const test of ['reader-browser.mjs', 'reader-own-browser.mjs', 'reader-check-browser.mjs', 'symptom-card-browser.mjs', 'trouble-codes-browser.mjs']) execFileSync(process.execPath, [fileURLToPath(new URL(test, import.meta.url)), root], { stdio: 'inherit' });
