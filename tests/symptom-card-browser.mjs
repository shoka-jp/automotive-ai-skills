/**
 * The page of the symptom card (tools/symptom-card*.html), in a real Jekyll build: node tests/symptom-card-browser.mjs _site
 * tests/brief-browser.mjs starts this file at its end, so one job of CI runs both. What the card says is tested in symptom-card.test.js.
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
    const file = await readFile(path); // before the answer begins: it can be missing
    res.writeHead(200, { 'Content-Type': `${types[extname(path)] || 'application/octet-stream'}; charset=utf-8` }).end(file);
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}/automotive-ai-skills/`, site = 'https://shoka-jp.github.io/automotive-ai-skills/';
const suffix = lang => (lang === 'ja' ? '.ja.html' : '.html'), address = lang => `${base}tools/symptom-card${suffix(lang)}`;
const browser = await chromium.launch({ headless: true });

const DANGER = { ja: '工場までも運転しないで、電話してください。', en: 'Do not drive, not even to the workshop. Call.' };
const CALLS = { ja: '/automotive-ai-skills/docs/car-stopped.ja.html#電話する順番', en: '/automotive-ai-skills/docs/car-stopped.html#whom-to-call' };
const NOW = { ja: /エンジンを切り、全員が車から離れます。火を近づけないでください。.*119番/, en: /engine off, everybody away from the car, no flames\. .*119/ };
// The three cards of the pull request that brought this page, and one with an answer that follows another one.
const EXAMPLES = {
  brakes: { car: 'fit-gk-gp', code: '2014', taps: ['strange noise', 'sound squeal', 'where front', 'where left', 'light none', 'since weeks', 'often same', 'when downhill', 'when chilly', 'work tires', 'work after', 'ask safe', 'when braking'] },
  mondays: { car: 'wagon-r', code: '2010', taps: ['strange start', 'starter clicks', 'light none', 'since weeks', 'often same', 'when parked', 'work battery', 'work jump', 'ask total'] },
  light: { car: 'dayz-b43w', code: '2020', taps: ['light battery', 'since yesterday', 'often always', 'work none', 'ask safe', 'ask recall'] },
  pedal: { car: 'wagon-r', code: '2010', taps: ['strange brakes', 'feel soft', 'light brakes', 'since unknown', 'often more', 'ask safe'] },
};

/**
 * A small phone with the page. Without `isMobile`, because that would print as wide as the phone, and with less motion, because a tap on a page that
 * still moves hits what comes by. `asked` holds every address that the page asks for, `errors` every fault of the scripts.
 */
async function visit(lang, { prepare, ready = true, until = 'load', ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'], ...options });
  const page = await context.newPage(), asked = [], errors = [];
  page.on('request', request => asked.push(request.url()));
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', line => line.type() === 'error' && errors.push(line.text()));
  await prepare?.(page);
  await page.goto(address(lang), { waitUntil: until });
  if (ready) await page.locator('html.ready').waitFor();
  return { context, page, asked, errors };
}
const answer = (page, name) => page.locator(`#steps input[name="${name.split(' ')[0]}"][value="${name.split(' ')[1]}"]`);
const tap = async (page, ...names) => { for (const name of names) await answer(page, name).tap(); };
const fill = async (page, { car, code, taps }) => { await tap(page, ...taps); await page.selectOption('[name=car]', car); await page.fill('[name=own-code]', code); };
const box = (page, selector) => page.locator(selector).first().boundingBox().then(({ y, height }) => ({ top: y, end: y + height }));
const jump = (page, top) => page.evaluate(top => scrollTo({ top, behavior: 'instant' }), top);
/** The next step comes when the page stands still, as with a person. */
const still = page => page.evaluate(() => new Promise(done => { let last = -1, same = 0; const look = () => { same = scrollY === last ? same + 1 : 0; last = scrollY; if (same > 5) done(); else requestAnimationFrame(look); }; look(); }));
const href = link => link.getAttribute('href').then(decodeURI);
const plain = text => text.replace(/\s+/g, ' ').trim();
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
/** Whatever has to fit fits with the font of this machine and with a wide one, because every phone has its own. */
async function withFonts(page, check) {
  await check('its own font');
  const wide = await page.addStyleTag({ content: '* { font-family: "DejaVu Sans", Verdana, sans-serif !important; }' });
  await check('a wide font');
  await wide.evaluate(node => node.remove());
}
const stored = page => page.evaluate(() => [Object.keys(sessionStorage), Object.keys(localStorage), document.cookie, location.search + location.hash.replace(/^#card$/, '')]);
/** What stands on paper. The PDF is made by the browser itself; its pages are counted. */
const sheets = async page => (await page.pdf({ format: 'A4', margin: { top: '12mm', bottom: '12mm', left: '12mm', right: '12mm' } })).toString('latin1').match(/\/Type\s*\/Page\b/g).length;
const onPaper = async page => { await page.emulateMedia({ media: 'print' }); const seen = await page.locator('#card, #paper, #danger, #steps, .actions, .shell-header').evaluateAll(list => list.filter(node => node.getClientRects().length).map(node => node.id || node.className)); await page.emulateMedia({ media: null }); return seen; };
// The contrast of small text, or of the edge of a field, against what is behind it. WCAG AA needs 4.5, and 3 for an edge.
const contrast = (page, selector, edge = false) => page.locator(selector).first().evaluate((node, edge) => {
  let behind = edge ? node.parentElement : node;
  while (behind.parentElement && getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)') behind = behind.parentElement;
  const light = color => color.match(/[\d.]+/g).slice(0, 3).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [high, low] = [getComputedStyle(node)[edge ? 'borderTopColor' : 'color'], getComputedStyle(behind).backgroundColor].map(light).sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}, edge);

try {
  await mkdir('browser-artifacts', { recursive: true });
  for (const lang of ['ja', 'en']) {
    for (const [own, other, path] of [['start', 'stall', 'car-does-not-start'], ['tires', 'light', 'flat-tire']]) {
      // The engine does not start, or a tire is flat: a link to what comes first stands right below the tapped row, and goes with the answer.
      const { context, page } = await visit(lang), [answer, next] = [own, other].map(value => page.locator('.answers label', { has: page.locator(`[name=strange][value=${value}]`) }));
      const help = page.locator(`.answers .help[href="/automotive-ai-skills/docs/${path}${lang === 'ja' ? '.ja' : ''}.html"]`);
      assert.equal(await help.isVisible(), false);
      await answer.tap();
      const [tapped, beside, link] = [await answer.boundingBox(), await next.boundingBox(), await help.boundingBox()];
      assert.ok(link.y >= tapped.y + tapped.height && link.y < tapped.y + tapped.height + 20 && link.height >= 44, `${lang}: ${JSON.stringify([tapped, link])}`);
      assert.equal(beside.y, tapped.y, 'the answer beside it stays where it was');
      assert.equal(await page.locator('.answers .help:visible').count(), 1);
      await page.waitForTimeout(400); // two taps at one place in a short time are one gesture to the browser
      await answer.tap();
      assert.equal(await help.isVisible(), false);
      await context.close();
    }
    { // The first screen of a small phone: what this is, and the first answers to tap.
      const { context, page, asked, errors } = await visit(lang);
      await page.screenshot({ path: `browser-artifacts/symptom-start-${lang}.png` });
      await withFonts(page, async font => {
        const { end } = await box(page, ':nth-match(.answers label, 4)');
        assert.ok(end <= 640, `${lang}: the first four answers end at ${end} px with ${font}`);
      });
      assert.equal(await href(page.locator('.stop a').first()), CALLS[lang], 'before anything is tapped');
      assert.equal(await page.locator('.question').count(), 8);
      assert.deepEqual(await page.locator('#danger').evaluate(node => [node.textContent, node.getAttribute('role'), node.offsetHeight]), ['', 'alert', 0]);
      // Before anything is tapped there is no card, and what is printed is the empty form.
      assert.deepEqual([await page.locator('#lines').isVisible(), await page.locator('#empty').isVisible(), await page.locator('#copy').isVisible()], [false, true, false]);
      await page.locator('.jumps a').tap();
      await still(page);
      assert.ok((await box(page, '#empty')).end <= 640, 'the way to the card is no dead end');
      assert.deepEqual(await onPaper(page), ['paper']);
      await withFonts(page, async font => assert.equal(await sheets(page), 1, `${lang}: the empty form is one sheet with ${font}`));
      assert.deepEqual(await stored(page), [[], [], '', '']);
      // On paper there is a box for every answer, a star where the page would warn, and what a star means stands above them.
      const marks = await page.locator('#paper').evaluate(node => ({ boxes: node.querySelectorAll('li > i').length, stars: [...node.querySelectorAll('li')].filter(li => li.textContent.includes('★')).length, lines: node.querySelectorAll('.line > i').length, star: node.querySelector('.star').textContent, sheet: node.textContent }));
      const answers = await page.locator('#words').evaluate(node => JSON.parse(node.textContent).steps.flatMap(step => (step.parts || []).flatMap(part => part.options)));
      assert.deepEqual([marks.boxes, marks.stars, marks.lines], [answers.length, answers.filter(option => option.danger).length, 6]);
      assert.ok(marks.stars === 19 && marks.star.includes('★に印をつけたら、工場までも運転しないで、電話してください。') && marks.sheet.includes('タイヤ交換のあとから音やふるえがあれば、★と同じです。'));
      // Whoever does not know can say so with a pen, too: no tick means something else. The hint is for whoever ticks, so it stands in the language of the page.
      assert.ok(marks.sheet.includes('印のない質問は「未記入」です。') && marks.sheet.match(/分からない/g).length === 2);
      const { ja: hint, en: english } = await page.locator('#words').evaluate(node => JSON.parse(node.textContent).steps.find(step => step.id === 'light').hint);
      assert.deepEqual([marks.sheet.includes(hint), marks.sheet.includes(english)], [lang === 'ja', lang === 'en']);

      // Everything that one presses is large enough for a thumb and has a name; the questions that wait for an answer are open here.
      const waiting = () => page.locator('#steps .part:visible input').evaluateAll(list => [...new Set(list.map(input => input.name))]);
      assert.deepEqual(await waiting(), []);
      for (const [first, ...open] of [['strange noise', 'sound', 'where'], ['strange start', 'starter'], ['strange brakes', 'feel'], ['strange leak', 'liquid', 'where']]) {
        await tap(page, first);
        assert.deepEqual(await waiting(), open, first);
        await tap(page, first);
      }
      await tap(page, 'strange noise', 'strange start', 'strange brakes', 'strange leak', 'work other');
      await page.selectOption('[name=car]', 'other');
      const small = await page.locator('#steps :is(label, select, input[type=text]), .jumps > *, #result :is(button, summary, a), #danger a, .foot a').evaluateAll(list => list.filter(node => node.getClientRects().length && !node.matches('.field')).map(node => [node.textContent.trim().slice(0, 20), node.getBoundingClientRect()]).filter(([, { width, height }]) => width < 44 || height < 44).map(([name, { width, height }]) => `${name}: ${width} x ${height}`));
      assert.deepEqual(small, []);
      const names = await page.locator('#steps').evaluate(form => [...form.elements].filter(field => !field.matches('fieldset')).map(field => field.labels[0]?.textContent.trim()));
      assert.ok(names.length > 70 && names.every(Boolean), 'every field has a name');
      for (const name of lang === 'ja' ? ['どんな症状ですか', 'どんな音ですか', 'いつからですか'] : ['What is strange?', 'What kind of noise?', 'Since when?']) assert.equal(await page.getByRole('group', { name }).count(), 1, `a screen reader names the question ${name}`);
      assert.equal(await page.getByRole('checkbox', { name: lang === 'ja' ? 'ブレーキの異常' : 'Brakes feel wrong', exact: true }).count(), 1);
      assert.deepEqual(await page.locator('[aria-describedby]').evaluateAll(list => list.map(node => document.getElementById(node.getAttribute('aria-describedby')).textContent.length > 20)), [true, true]);
      assert.equal(await page.getByRole('radio', { name: lang === 'ja' ? '昨日から' : 'Yesterday', exact: true }).count(), 1);
      assert.ok(await fits(page));
      assert.deepEqual(await page.locator('#card, #card #empty, #status').evaluateAll(list => list.map(node => node.lang || node.getAttribute('role'))), ['ja', lang, 'status'], 'a screen reader reads each language with its own voice, and the message');
      assert.equal(await page.locator('#card').evaluate(node => node.translate), false, 'a browser that translates the page leaves the Japanese for the workshop alone');

      // "None" goes with nothing else, in both directions, and an answer to a question that is gone does not stay on the card.
      await tap(page, 'feel hard', 'liquid clear', 'strange brakes', 'strange leak');
      const card = () => page.locator('#card dl > div').evaluateAll(list => Object.fromEntries(list.map(row => [row.className, row.querySelector('dd').firstChild.textContent])));
      await tap(page, 'light engine', 'light none');
      assert.equal((await card()).light, 'ついていない');
      await tap(page, 'light yellow');
      assert.equal((await card()).light, 'オレンジや黄色（ほか）');
      assert.ok(await page.locator('#ring').isVisible(), 'below the card: call before the next drive');
      const [here, there] = await page.locator('#ring-here p, #ring').evaluateAll(list => list.map(node => [node.textContent, node.querySelector('a').href]));
      assert.deepEqual(here, there, 'and right below the buttons of the lights, where it was tapped');
      assert.match(decodeURI(here[1]), lang === 'ja' ? /car-stopped\.ja\.html#オレンジの警告灯$/ : /car-stopped\.html#an-orange-warning-light$/);
      await tap(page, 'sound squeal', 'where left');
      assert.equal((await card()).strange, '音がする（キーキー・キュルキュル、左）、エンジンがかからない');
      await tap(page, 'strange noise');
      assert.equal((await card()).strange, 'エンジンがかからない');
      await tap(page, 'since unknown');
      assert.deepEqual([(await card()).since, (await card()).often], ['分からない', '未記入'], 'not known is something else than not filled in');

      // The way to the recalls: the page of the car, for each car of the list, and the lookups of the makers for every other one.
      const link = page.locator('#recall a'), lookups = `/automotive-ai-skills/docs/recall-lookups${suffix(lang)}`;
      assert.equal(await link.getAttribute('href'), lookups);
      // And the way to a question for an AI: the checklist with the goal symptom, for this car if it is of the list.
      const question = page.locator('#for-ai a'), checklist = `/automotive-ai-skills/tools/vehicle-brief${suffix(lang)}?task=symptom`;
      assert.deepEqual([await question.isVisible(), await question.getAttribute('href')], [true, checklist]);
      const cars = await page.locator('[name=car] option[data-ja]').evaluateAll(list => list.map(option => [option.value, option.dataset]));
      assert.ok(cars.length >= 35);
      for (const [id, names] of cars) {
        await page.selectOption('[name=car]', id);
        assert.deepEqual([await link.getAttribute('href'), await link.textContent()], [`/automotive-ai-skills/cars/${id}${suffix(lang)}`, names[lang]]);
        assert.equal(await question.getAttribute('href'), `${checklist}&vehicle=${id}&market=Japan`);
        assert.ok(existsSync(resolve(root, `cars/${id}${suffix(lang)}`)), id);
      }
      assert.ok(plain(await page.locator('#card .car').textContent()).includes(cars.at(-1)[1].ja));
      await page.selectOption('[name=car]', 'other');
      assert.deepEqual([await link.getAttribute('href'), await question.getAttribute('href')], [lookups, checklist], 'not the page of the car that was chosen before');
      assert.ok((await page.locator('#recall').boundingBox()).y > (await box(page, '#card')).end - 1, 'below the card, not on it');
      assert.ok(existsSync(resolve(root, `docs/recall-lookups${suffix(lang)}`)));

      // Nothing is sent: only our own files were asked for, and the browser itself refuses anything else.
      assert.deepEqual(asked.filter(url => !url.startsWith(base)), []);
      assert.deepEqual(errors, []);
      assert.match(await page.evaluate(() => fetch('/automotive-ai-skills/').then(() => 'sent', error => error.name)), /TypeError/);
      assert.deepEqual(await stored(page), [['symptom-card'], [], '', '']);
      await context.close();
    }
    { // Danger: whatever was tapped before, the warning is the first thing on the screen and on the card, and what was tapped stays under the thumb.
      const { context, page, errors } = await visit(lang);
      const dangers = await page.locator('#words').evaluate(node => JSON.parse(node.textContent).steps.flatMap(step => (step.parts || []).filter(part => !part.needs).flatMap(part => part.options.filter(option => option.danger).map(option => `${part.id} ${option.id}`))));
      await tap(page, 'strange noise', 'strange leak', 'light engine', 'since today', 'often always', 'when cold', 'work oil', 'ask safe');
      assert.equal(await page.locator('#danger').textContent(), '');
      for (const danger of dangers) {
        await answer(page, danger).scrollIntoViewIfNeeded();
        await still(page);
        const before = await answer(page, danger).boundingBox();
        await tap(page, danger);
        const { y } = await answer(page, danger).boundingBox(), free = (await box(page, '#danger')).end + 24;
        assert.ok(Math.abs(y - Math.max(before.y, free)) <= 1, `${danger} moved from ${before.y} to ${y}, and the warning ends at ${free - 24}`);
        assert.ok(await page.evaluate(() => document.getElementById('danger').contains(document.elementFromPoint(innerWidth / 2, 6))), `${danger}: the warning is at the upper edge`);
        assert.deepEqual(await page.locator('#danger').evaluate(node => [node.querySelector('strong').textContent, decodeURI(node.querySelector('p:last-child a').getAttribute('href'))]), [DANGER[lang], CALLS[lang]]);
        const now = ['strange smoke', 'strange fuel'].includes(danger);
        assert.equal(NOW[lang].test(plain(await page.locator('#danger').textContent())), now, danger);
        assert.deepEqual(await page.locator('#danger a[href^=tel]').evaluateAll(list => list.map(a => a.getAttribute('href'))), [...(now ? ['tel:119'] : []), 'tel:0570008139'], `${danger}: the numbers, also without a connection`);
        const first = await page.locator('#card').evaluate(node => node.innerText.trim());
        assert.ok(first.startsWith(DANGER.ja), first);
        assert.equal(await href(page.locator('#card a')), CALLS[lang]);
        assert.ok((await page.locator('#copied').inputValue()).startsWith(DANGER.ja));
        await tap(page, danger);
        assert.equal(await page.locator('#danger').textContent(), '', `${danger} was a slip`);
        assert.equal(await page.locator('#alarm').isVisible(), false);
      }
      // The brakes: the warning is there before anybody has answered how they feel. The answers bring no second warning, and go with their question.
      const strange = () => page.locator('#card .strange dd').evaluate(node => node.firstChild.textContent);
      await tap(page, 'strange brakes');
      assert.deepEqual([await page.locator('#danger strong').textContent(), await answer(page, 'feel soft').isVisible(), await page.locator('[name=feel]:checked').count()], [DANGER[lang], true, 0]);
      await page.evaluate(() => { window.again = 0; window.watch = new MutationObserver(() => { window.again += 1; }); window.watch.observe(document.getElementById('danger'), { childList: true, subtree: true }); });
      for (const name of await page.locator('[name=feel]').evaluateAll(list => list.map(input => input.value))) await tap(page, `feel ${name}`);
      assert.equal(await page.evaluate(() => { window.watch.disconnect(); return window.again; }), 0);
      assert.ok((await strange()).includes('ペダルが重い'));
      await tap(page, 'strange brakes');
      assert.deepEqual([await page.locator('#danger').textContent(), (await strange()).includes('ペダル')], ['', false]);
      // A noise since a tire change can be a loose wheel, and the last question is the last place to write of the brakes.
      await tap(page, 'work tires', 'work after');
      assert.equal(await page.locator('#danger strong').textContent(), DANGER[lang]);
      await tap(page, 'work tires');
      assert.equal(await page.locator('#danger').textContent(), '');
      await page.fill('[name=own-ask]', lang === 'ja' ? 'ブレーキがふかふかするのはなぜですか' : 'Why does the brake pedal go soft?');
      assert.equal(await page.locator('#danger strong').textContent(), DANGER[lang]);
      await page.fill('[name=own-ask]', '');
      // Somebody writes it instead of tapping it: the warning comes while they write, and the field stays where it is.
      const field = page.locator('[name=own-strange]');
      await field.scrollIntoViewIfNeeded();
      await still(page);
      const { y } = await field.boundingBox();
      await field.fill(lang === 'ja' ? 'ブレーキを踏むと鳴る' : 'squeaks when I brake');
      assert.equal(await page.locator('#danger strong').textContent(), DANGER[lang]);
      assert.ok(Math.abs((await field.boundingBox()).y - y) <= 1);
      await field.fill('');
      assert.equal(await page.locator('#danger').textContent(), '');
      // Near the upper edge the warning would cover what was just tapped or is being written: there it goes to right below the warning.
      for (const [node, act, undo] of [[answer(page, 'strange smoke'), node => node.tap(), node => node.tap()], [field, node => node.fill(lang === 'ja' ? '煙が出る' : 'there is smoke'), node => node.fill('')]]) {
        await node.evaluate(node => scrollBy({ top: node.getBoundingClientRect().top - 60, behavior: 'instant' }));
        await act(node);
        const { y } = await node.boundingBox(), { end } = await box(page, '#danger');
        assert.ok(end > 100 && y > end && y < end + 40, `${lang}: it stands at ${y} px, and the warning ends at ${end} px`);
        await undo(node);
        assert.equal(await page.locator('#danger').textContent(), '');
      }
      // A second danger does not have it read out again. It goes away where the card says the same.
      await tap(page, 'strange brakes');
      await page.evaluate(() => { window.read = 0; new MutationObserver(() => { window.read += 1; }).observe(document.getElementById('danger'), { childList: true, subtree: true }); });
      await tap(page, 'light oil', 'when braking');
      assert.equal(await page.evaluate(() => window.read), 0);
      await jump(page, 0);
      await page.locator('.jumps a').tap();
      await still(page);
      await page.locator('html.at-card').waitFor();
      assert.equal(await page.locator('#danger').evaluate(node => getComputedStyle(node).visibility), 'hidden');
      const { top } = await box(page, '#card');
      assert.ok(top >= 0 && top <= 12, `the card begins at ${top} px`);
      await jump(page, 900);
      await page.locator('html:not(.at-card)').waitFor();
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // The examples: the whole card is on one screen, in the light of day and in the dark, and one sheet of paper.
      for (const [name, example] of Object.entries(EXAMPLES)) {
        const { context, page } = await visit(lang, { colorScheme: name === 'mondays' ? 'dark' : 'light' });
        await fill(page, example);
        if (name === 'mondays') await page.fill('[name=own-guess]', lang === 'ja' ? 'ドライブレコーダー' : 'dash cam');
        await jump(page, 0);
        await page.locator('.jumps a').tap();
        await still(page);
        assert.equal(await page.locator('#empty').isVisible(), false);
        await page.screenshot({ path: `browser-artifacts/symptom-card-${name}-${lang}.png` });
        await withFonts(page, async font => {
          const { top, end } = await box(page, '#card');
          assert.ok(top >= 0 && end - top + 8 <= 640, `${lang}: the card ${name} is ${end - top} px high with ${font}`);
          assert.equal(await sheets(page), 1, `${lang}: ${name} with ${font}`);
        });
        assert.deepEqual(await onPaper(page), ['card']);
        if (name !== 'mondays') { // On paper no link works: there it says whom to call.
          await page.emulateMedia({ media: 'print' });
          const whom = page.locator('#alarm .for-paper');
          const said = await whom.textContent();
          assert.ok(await whom.isVisible() && ['0570-00-8139', '119', `docs/car-stopped${suffix(lang)}`].every(part => said.includes(part)), said);
          await page.emulateMedia({ media: null });
        }
        // Its text and the lines on the screen are the same.
        const text = (await page.locator('#copied').inputValue()).split('\n').filter(line => !line.startsWith(site));
        assert.equal(text.length, (lang === 'ja' ? 1 : 2) * (await page.locator('#card dl > div').count() + 1 + (name === 'mondays') + (name !== 'mondays')));
        const shown = plain(await page.locator('#card').textContent()).replaceAll(' ', '');
        for (const line of text) for (const part of line.split(/[：:]/)) assert.ok(shown.includes(part.replaceAll(' ', '')), part);
        await context.close();
      }
    }
    { // The morning after: the answers, the day and the place on the page are there again. Whoever clears them has nothing left.
      const { context, page, errors } = await visit(lang, { prepare: page => page.clock.install({ time: new Date('2026-12-25T21:30:00') }) });
      const made = () => page.locator('.made').evaluate(node => node.firstChild.textContent.trim());
      await fill(page, EXAMPLES.light);
      await page.fill('[name=own-strange]', '<img src=x onerror=alert(1)> 「whine」');
      await page.fill('[name=own-code]', 'JF3-1234567');
      const words = await page.locator('#card .strange dd').evaluate(node => [node.children.length, node.textContent]);
      assert.deepEqual(words, [0, '「<img src=x onerror=alert(1)> 『whine』」'], 'typed words are text, and stand there once');
      assert.ok(!(await page.locator('#card').textContent()).includes('1234567') && (await page.locator('#card .car').textContent()).includes('JF3'));
      assert.ok(await page.locator('.typed').isVisible());
      await page.locator('.jumps a').click();
      await still(page);
      const before = await page.locator('#copied').inputValue(), place = await box(page, '#card');
      assert.equal(await made(), '症状カード（2026年12月25日記入）');
      await page.clock.setFixedTime(new Date('2026-12-26T09:00:00'));
      await page.reload();
      await page.locator('html.ready').waitFor();
      assert.equal(await page.locator('#copied').inputValue(), before);
      assert.ok(Math.abs((await box(page, '#card')).top - place.top) <= 2, 'the card is on the screen again');
      await tap(page, 'when rain');
      assert.equal(await made(), '症状カード（2026年12月25日記入）', '"since yesterday" was tapped on the 25th');
      await tap(page, 'since today');
      assert.equal(await made(), '症状カード（2026年12月26日記入）');
      // The other language has the same answers.
      await page.locator(`.doc-langs a[hreflang=${lang === 'ja' ? 'en' : 'ja'}]`).click();
      await page.locator('html.ready').waitFor();
      assert.ok(await answer(page, 'light battery').isChecked() && await page.locator('#danger strong').isVisible());
      // The empty form can still be printed, once; the next print is the card again.
      await page.evaluate(() => { window.print = () => dispatchEvent(new Event('beforeprint')); });
      await page.locator('#blank').click();
      assert.deepEqual(await onPaper(page), ['paper']);
      await page.locator('#print').click();
      assert.deepEqual(await onPaper(page), ['card']);
      page.once('dialog', dialog => dialog.dismiss());
      await page.locator('#clear').click();
      assert.equal(await page.locator('#lines').isVisible(), true, 'thought better of it');
      page.once('dialog', dialog => dialog.accept());
      await page.locator('#clear').click();
      assert.deepEqual([await page.locator('#lines').isVisible(), await page.locator('#danger').textContent(), await page.locator('#steps :checked:not(option)').count(), await page.locator('[name=own-strange]').inputValue(), (await stored(page))[0]], [false, '', 0, '', []]);
      await page.reload();
      await page.locator('html.ready').waitFor();
      assert.equal(await page.locator('#lines').isVisible(), false);
      // “I do not know” alone is an answer, too: the card is there, also after the page was loaded again.
      await tap(page, 'since unknown');
      await page.reload();
      await page.locator('html.ready').waitFor();
      assert.deepEqual([await answer(page, 'since unknown').isChecked(), await page.locator('#card .since dd').evaluate(node => node.firstChild.textContent), await page.locator('#empty').isVisible()], [true, '分からない', false]);
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // Copy, and share where the browser has it.
      const { context, page } = await visit(lang, { prepare: page => page.addInitScript(() => { window.shared = []; navigator.share = async data => { window.shared.push(data); }; }) });
      await fill(page, EXAMPLES.mondays);
      await page.locator('#copy').tap();
      await page.waitForFunction(() => document.getElementById('status').textContent);
      const text = await page.evaluate(() => navigator.clipboard.readText());
      assert.equal(text, await page.locator('#copied').inputValue());
      assert.ok(text.startsWith('症状カード（') && text.includes('エンジンがかからない'));
      await page.locator('#share').tap();
      assert.deepEqual(await page.evaluate(() => window.shared), [{ text }]);
      // A trouble code that somebody was told: it stands on the card, and a link below leads to what it means.
      assert.equal(await page.locator('#code-means').isVisible(), false);
      await page.fill('[name=own-light]', 'p0171 Ｐ０３００');
      const means = page.locator('#code-means a');
      assert.deepEqual([await page.locator('#card .light dd').textContent().then(text => /故障コード P0171、P0300/.test(text)), await means.isVisible(), (await means.textContent()).includes(lang === 'ja' ? 'P0171、P0300' : 'P0171, P0300'), new URL(await means.evaluate(link => link.href)).hash], [true, true, true, '#P0171,P0300']);
      await page.fill('[name=own-light]', '');
      assert.equal(await page.locator('#code-means').isVisible(), false);
      // For an AI the question stands in front of the same card, and the card on the screen stays as it is.
      const { question, ai_copied, copied } = await page.locator('#words').evaluate((node, lang) => JSON.parse(node.textContent).page[lang], lang);
      await page.locator('#ai').tap();
      await page.waitForFunction(said => document.getElementById('status').textContent === said, ai_copied);
      assert.deepEqual([await page.evaluate(() => navigator.clipboard.readText()), await page.locator('#status').textContent()], [`${question}\n\n${text}`, ai_copied]);
      if (await page.locator('#share').isVisible()) {
        await page.locator('#share').tap();
        assert.deepEqual(await page.evaluate(() => window.shared.at(-1)), { text }, 'a workshop or the family gets no question for an AI');
      }
      await page.locator('#copy').tap();
      await page.waitForFunction(said => document.getElementById('status').textContent === said, copied);
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), text, 'and the card can be copied alone again');
      // The browser does not let the page copy: the text is selected.
      await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('refused'); }; });
      await page.locator('#copy').tap();
      await page.waitForFunction(() => document.activeElement.id === 'copied');
      assert.deepEqual(await page.locator('#copied').evaluate(field => [field.selectionStart, field.selectionEnd === field.value.length, field.value.length > 100]), [0, true, true]);
      assert.equal(await page.locator('#status').textContent(), await page.locator('#words').evaluate((node, lang) => JSON.parse(node.textContent).page[lang].not_copied, lang), 'it does not say that it has copied');
      await context.close();
      const without = await visit(lang, { prepare: page => page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined }); window.print = undefined; }) });
      await tap(without.page, 'strange noise');
      assert.deepEqual([await without.page.locator('#copy, #ai').evaluateAll(list => list.every(node => node.checkVisibility())), await without.page.locator('#share, #print, #blank').evaluateAll(list => list.filter(node => node.getClientRects().length).length)], [true, 0], 'no dead button');
      await without.context.close();
    }
    { // From the page about trouble codes: its codes come along into their field, beside what stands there already, and leave the address.
      const { context, page, errors } = await visit(lang);
      await tap(page, 'strange noise');
      await page.fill('[name=own-light]', 'P0420');
      await page.goto(`${page.url().replace('symptom-card', 'trouble-codes')}#P0420,P0171`);
      await page.locator('html[data-ready=codes]').waitFor();
      await page.locator('#next a[href*="symptom-card"]').tap();
      for (const time of ['there', 'loaded again']) {
        await page.locator('html.ready').waitFor();
        assert.deepEqual([await page.inputValue('[name=own-light]'), new URL(page.url()).hash, await page.locator('[name=strange][value=noise]').isChecked()], ['P0420 P0171', '', true], time);
        assert.match(await page.locator('#card .light dd').textContent(), /故障コード P0420、P0171/);
        await page.reload();
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // Without JavaScript, or when a script does not come: the form with every question as text, and nothing that cannot be used.
      const { context, page } = await visit(lang, { javaScriptEnabled: false, ready: false });
      assert.deepEqual([await page.locator('#steps').isVisible(), await page.locator('#result').isVisible(), await page.locator('main button:visible').count(), await page.locator('#paper .block').count()], [false, false, 0, 12]);
      assert.ok((await box(page, '#paper .note')).end <= 640, 'the reason stands on the first screen');
      assert.ok(await page.locator('.stop').first().isVisible() && await href(page.locator('.stop a').first()) === CALLS[lang]);
      assert.equal(await href(page.locator('.star a')), CALLS[lang]);
      assert.ok(await fits(page));
      assert.equal(await sheets(page), 1);
      await page.screenshot({ path: `browser-artifacts/symptom-form-${lang}.png` });
      await context.close();
      for (const file of ['symptom-card.js', 'symptom-card-core.js']) {
        const own = await visit(lang, { ready: false, prepare: page => page.route(`**/${file}*`, route => route.abort()) });
        await own.page.locator('#paper .note').first().waitFor({ state: 'visible', timeout: 5000 });
        assert.equal(await own.page.locator('#steps').isVisible(), false, file);
        await own.context.close();
      }
      // A very slow connection: the form comes after ten seconds. If the script comes after all, whatever was tapped before stands on the card.
      let arrive;
      const slow = await visit(lang, { ready: false, until: 'commit', prepare: page => page.route('**/symptom-card.js*', route => { arrive = () => route.continue(); }) });
      await slow.page.locator('footer').waitFor();
      assert.equal((await slow.page.locator('#paper').boundingBox()).height, 0);
      await slow.page.evaluate(() => { for (const waiting of document.getAnimations()) waiting.finish(); });
      assert.ok((await slow.page.locator('#paper').boundingBox()).height > 500);
      await tap(slow.page, 'strange brakes');
      await arrive();
      await slow.page.locator('html.ready').waitFor();
      assert.deepEqual([await slow.page.locator('#paper').isVisible(), (await slow.page.locator('#copied').inputValue()).startsWith(DANGER.ja), await slow.page.locator('#danger strong').textContent()], [false, true, DANGER[lang]]);
      await slow.context.close();
    }
    { // Text at 200 % leaves 180 px of a phone. A font that is wider than ours, the longest answers, forced colours, a keyboard.
      const { context, page } = await visit(lang, { viewport: { width: 180, height: 422 } });
      const everywhere = async name => {
        for (const width of [180, 360]) {
          await page.setViewportSize({ width, height: 422 });
          await withFonts(page, async font => assert.ok(await fits(page), `${name} at ${width} px with ${font}`));
        }
        await page.setViewportSize({ width: 180, height: 422 });
      };
      await everywhere('the start');
      // Large letters: the warning would cover the screen if it stayed there, so the page goes up to it once.
      await tap(page, 'work other', 'strange fuel');
      assert.equal(await page.evaluate(() => scrollY), 0);
      assert.ok((await box(page, '#danger')).top === 0 && (await box(page, '#danger p')).end <= 422);
      // Whoever takes smoke or fuel back, and has the brakes left, stays where they are.
      const fuel = answer(page, 'strange fuel');
      await tap(page, 'strange brakes');
      await fuel.scrollIntoViewIfNeeded();
      const { y } = await fuel.boundingBox();
      await fuel.tap();
      const { y: then } = await fuel.boundingBox();
      assert.ok(Math.abs(then - y) <= 1 && await page.evaluate(() => scrollY) > 300, `it moved from ${y} to ${then}`);
      assert.equal(await page.locator('#danger .now').count(), 0);
      await tap(page, 'strange fuel', 'strange brakes');
      await jump(page, 1500);
      assert.ok((await box(page, '#danger')).end < 0);
      await page.selectOption('[name=car]', 'other');
      for (const name of ['strange', 'car', 'code', 'km', 'work', 'ask', 'guess']) await page.fill(`[name=own-${name}]`, 'W'.repeat(200).slice(0, await page.locator(`[name=own-${name}]`).evaluate(field => field.maxLength)));
      await page.locator('#steps input[type=checkbox]:not([data-alone])').evaluateAll(list => list.forEach(node => { node.checked = true; node.dispatchEvent(new Event('input', { bubbles: true })); }));
      await everywhere('a card with everything');
      await page.setViewportSize({ width: 360, height: 640 });
      assert.equal(await sheets(page) <= 2, true);
      for (const colorScheme of ['dark', 'light']) {
        await page.emulateMedia({ colorScheme });
        await page.reload(); // a new page takes the theme from the system
        await page.locator('html.ready').waitFor();
        for (const selector of ['.lead', '.stop', '.stop a', '.jumps button', '.question legend', '.answers label', '.question .small', '.field small', '#danger strong', '#danger a', '#first', '.made', '#card dt', '#card dd', '.typed', '#recall a', '#copy', '#print', '.foot a']) {
          const value = await contrast(page, selector);
          assert.ok(value >= 4.5, `${selector}, ${colorScheme}: ${value}`);
        }
        for (const selector of ['.answers label', '[name=car]', '[name=own-code]', '#print']) assert.ok(await contrast(page, selector, true) >= 3, `the edge of ${selector}, ${colorScheme}`);
      }
      await page.emulateMedia({ forcedColors: 'active' });
      for (const selector of ['.answers label', '#card', '#copy', '[name=car]']) assert.ok(await page.locator(selector).first().evaluate(node => parseFloat(getComputedStyle(node).borderTopWidth) > 0 && getComputedStyle(node).borderTopStyle !== 'none'), `${selector} has an edge without colours`);
      await page.emulateMedia({ forcedColors: 'none' });
      await context.close();
      // With the keys alone: from the first answer on, and the warning hides nothing that has the focus.
      const keys = await visit(lang, { hasTouch: false });
      await answer(keys.page, 'strange noise').focus();
      await keys.page.keyboard.press('Space');
      for (let i = 0; i < 4; i += 1) await keys.page.keyboard.press('Tab');
      await keys.page.keyboard.press('Space');
      assert.deepEqual([await answer(keys.page, 'strange noise').isChecked(), await answer(keys.page, 'strange brakes').isChecked()], [true, true]);
      await answer(keys.page, 'since today').focus();
      await keys.page.keyboard.press('ArrowDown');
      assert.ok(await answer(keys.page, 'since yesterday').isChecked());
      // The warning is taller with a wider font, and with smoke, which has one more paragraph.
      for (const more of ['', 'strange smoke']) {
        if (more) { await answer(keys.page, more).focus(); await keys.page.keyboard.press('Space'); }
        await withFonts(keys.page, async font => {
          await answer(keys.page, 'since yesterday').focus();
          // Right below the warning, so that each step up has to move the page.
          await keys.page.evaluate(() => scrollBy({ top: document.activeElement.getBoundingClientRect().top - document.getElementById('danger').getBoundingClientRect().bottom - 12, behavior: 'instant' }));
          for (let i = 0; i < 8; i += 1) {
            await keys.page.keyboard.press('Shift+Tab');
            await still(keys.page);
            const { name, covered, edge } = await keys.page.evaluate(() => {
              const { value } = document.activeElement, button = document.activeElement.closest('.answers label') || document.activeElement;
              return { name: value, covered: document.getElementById('danger').getBoundingClientRect().bottom - button.getBoundingClientRect().top + 4, edge: getComputedStyle(button).outlineStyle }; // 4: its ring
            });
            assert.deepEqual([covered <= 0, edge], [true, 'solid'], `${lang} ${more} ${font}: ${name} is ${covered} px below the warning`);
          }
        });
      }
      await keys.context.close();
    }
  }
  console.log(`OK: the symptom card, in ${((Date.now() - begun) / 1000).toFixed(0)} s: danger first, the questions that follow an answer, not filled in, copying, sharing, one sheet of paper, the morning after, no script, 200 %, dark, keyboard.`);
} finally { await browser.close(); server.close(); }
