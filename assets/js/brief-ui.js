// Keep the module and data on the same deployment as the containing page.
// Otherwise a returning visitor can combine new HTML with cached old assets.
const version = new URL(import.meta.url).searchParams.get('v');
const assetURL = path => {
  const url = new URL(path, import.meta.url);
  if (version) url.searchParams.set('v', version);
  return url.href;
};
const { coverage, detailsFor, isElectric, listedName, localDate, makeBrief, messages, noticeKind, noticeName, noticeNumbers, otherNotices, overviewTitle, readPreset, RECALL_SEARCH, shareURL, whatHappens } = await import(assetURL('./brief-core.js'));
document.getElementById('not-working')?.remove(); // the scripts are here, and this browser can run them

const lang = document.documentElement.lang === 'ja' ? 'ja' : 'en';
const ja = lang === 'ja';
const $ = id => document.getElementById(id);
const form = $('brief-form');
const status = $('status');
const firstStep = $('empty-text').textContent;
let data;
let current;
let checklistWithoutNotes;
let sample = false; // the form holds a made-up example
let marketStated = false; // by the reader or by the link; until then the market follows the car
const t = (en, jp) => ja ? jp : en;
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const link = (label, href) => {
  const node = element('a', label);
  node.href = href;
  node.rel = 'noreferrer';
  // Another site opens in a new tab: coming back to this page could lose the checklist.
  if (new URL(href, window.location).origin !== window.location.origin) node.target = '_blank';
  return node;
};

// A button that looks like a link: it stands in a sentence or in the corner of a card.
const button = (label, act) => {
  const node = element('button', label, 'text-button');
  node.type = 'button';
  node.addEventListener('click', act);
  return node;
};

// One message at a time, at the lower edge of the screen. The element is always in the page, so that screen readers read what changes in
// it; what the page shows anyway is only for them (shown: false). A message goes after a while, or with the next input in the form.
let timer, untilInput;
function say(text, { shown = true, seconds = 15, input = true } = {}) {
  clearTimeout(timer);
  status.textContent = text;
  status.classList.toggle('shown', shown);
  untilInput = input;
  if (shown) place();
  if (shown && seconds) timer = setTimeout(hush, seconds * 1000);
}
function hush() {
  clearTimeout(timer);
  status.classList.remove('shown');
}
// A button or field at the lower edge stays free: the message then stands above it.
function place() {
  const { left, right, height } = status.getBoundingClientRect();
  // What stands in a closed <details> or in a folded card has a size as well, but nobody sees it.
  const boxes = [...document.querySelectorAll('button, input, select, textarea, summary')]
    .filter(node => !node.closest('[hidden]') && (node.matches('summary') || !node.closest('details:not([open])')))
    .map(node => node.getBoundingClientRect()).filter(box => box.height && box.left < right && box.right > left);
  const free = edge => !boxes.some(box => box.top < innerHeight - edge && box.bottom > innerHeight - edge - height);
  let edge = 8;
  while (edge < innerHeight - height && !free(edge)) edge += 4;
  status.style.bottom = `${free(edge) ? edge : 8}px`;
}

// Who explains a symptom owns the car. What the page otherwise says to a buyer has other words then, also the example in the field for the concern.
const isOwner = () => $('task').value === 'symptom';
const forOwners = [
  ['#concern', 'placeholder', t('e.g. The red battery light has been on since yesterday, and in the morning it squeaks.', '例：昨日から赤いバッテリーのマークがついたままで、朝はキーキー音もします。')],
  ['#download', 'textContent', t('Save the question for an AI (text)', 'AIへの質問文を保存（テキスト）')], // for this goal it has no full references
  ['.workflow-checklist a[hreflang]', 'textContent', 'Show the workshop this checklist in Japanese →'], // on the English page
  ['.after-use p', 'textContent', t('Useful for your visit to the workshop?', '整備工場への相談に役立ちましたか？')],
].map(([name, part, words]) => ({ node: document.querySelector(name), part, words })).filter(({ node }) => node).map(own => ({ ...own, usual: own.node[own.part] }));
function wordsForOwners() {
  for (const { node, part, words, usual } of forOwners) node[part] = isOwner() ? words : usual;
}

function input() {
  const values = { ...Object.fromEntries(new FormData(form)), lang };
  // The labels of the list name the generation, so a vehicle chosen there needs no model code.
  values.chosen = values.vehicle !== 'other';
  if (!values.chosen) values.code = values.customCode;
  return values;
}

function selectedChecklist() {
  return $('omit-notes').checked ? checklistWithoutNotes : current.worksheetText;
}

function updateChecklist() {
  if (!current) return;
  const text = selectedChecklist();
  $('checklist-output').value = text;
  $('print-output').textContent = text;
}

function variants() {
  const profile = data.profiles.find(p => p.id === $('vehicle').value);
  $('code').replaceChildren(new Option(t('Not sure', '分からない'), ''));
  // A code can have several production windows (for example MK53S); list it once.
  for (const code of new Set((profile?.variants ?? []).map(v => v.code))) $('code').add(new Option(code, code));
  const custom = $('vehicle').value === 'other';
  $('custom-vehicle').hidden = $('custom-code').hidden = !custom;
  $('profile-code').hidden = custom;
  $('code').disabled = !profile;
}

// All cars of the list were sold in Japan, so choosing one answers the question where, until the reader says otherwise ("not sure" is
// an answer, too). Without an answer no notice would be attached, for any of these cars.
function assumeMarket() {
  if (!marketStated) $('market').value = data.profiles.find(p => p.id === $('vehicle').value)?.market ?? 'unknown';
}

function stale() {
  if (made) keep(false);
  if (!current) return;
  current = null;
  $('result').hidden = true;
  $('empty').hidden = false;
  changed();
}
function changed() {
  $('empty-text').textContent = t('The inputs have changed. Press “Make my checklist” again.', '入力が変わりました。もう一度「チェックリストを作る」を押してください。');
  // One short line, so that it fits between two fields. The next key belongs to the same change and must not take it away.
  say(t('Inputs changed. Make the checklist again.', '入力が変わりました。もう一度作ってください。'), { input: false });
}

// Once there was a checklist, what is chosen in the form stands in the history of this tab, and nowhere else: a phone often loads the page again
// when somebody comes back to it, and “Back” from another page does so, too. Of what was written, it only knows that there was something.
// `finished`: the checklist was made from just that. After a change only the form comes back, never the checklist of another code or car.
let made;
const remember = () => history.replaceState({ ...history.state, made }, '');
addEventListener('popstate', () => { if (data) remember(); }); // an opened card has an entry of its own; without the data the old one is still to be read
function keep(finished) {
  const { chosen, vehicle, task, market, code = '', year, vehicleName, customCode, context, concern } = input();
  const now = sample ? undefined : { vehicle, task, market, stated: marketStated, code: chosen ? code : '', year, finished, wrote: [context, concern, ...(chosen ? [] : [vehicleName, customCode])].some(text => text.trim()) };
  if (JSON.stringify(now) === JSON.stringify(made)) return; // not with every letter of a note: Safari stops at 100 changes in 30 seconds
  made = now;
  remember();
}

// A message finds its place beside the fields only when the page stands still: loaded again, it goes to where it stood, a moment later and smoothly.
function atRest(act) {
  let last, frames = 0;
  const look = () => { frames = scrollY === last ? frames + 1 : 0; last = scrollY; if (frames < 6) requestAnimationFrame(look); else act(); };
  look();
}

// To a field of the form, which on a phone stands far above the checklist.
function goTo(id, behavior = 'auto') {
  $(id).focus({ preventScroll: true });
  $(id).scrollIntoView({ block: 'center', behavior });
}

// One line under the title: what this checklist covers, and the way back to the form.
function scope(result, values) {
  const show = (text, ...buttons) => $('result-scope').replaceChildren(...(text ? [element('span', text), ' '] : []), ...buttons);
  $('result-scope').classList.toggle('made-up', sample);
  $('result-scope').classList.toggle('choices', Boolean(result.hint));
  if (sample) {
    show(t('This is a sample. The model code, the year and what the seller or the records say are made up.', 'これは見本です。型式・製造年と、売主の話や作業記録は架空です。'),
      button(t('Make one for your car →', '自分の車で作る →'), () => { clear(); goTo('vehicle'); }));
    return;
  }
  if (result.hint) {
    show(t('This car may be in the list. If it is yours and was sold in Japan, choose it to get its recalls:', 'この車は一覧にあるかもしれません。日本で売られたその車なら、選ぶとリコールなどが載ります：'),
      ...result.listed.map(car => button(listedName(car, lang), () => choose(car, values))));
    return;
  }
  const code = !values.code && new Set(result.profile?.variants.map(v => v.code)).size > 1, year = !values.year;
  const given = [values.code, values.year && t(values.year, `${values.year}年`)].filter(Boolean).join(t(', ', '・'));
  const narrowed = given && result.status === 'candidate' ? t(`Narrowed down to ${given}. `, `${given}に絞り込みました。`) : '';
  if (result.status === 'candidate' && (code || year)) {
    const [all, enter] = code && year ? [t('all model codes and build years', 'すべての型式・製造年'), t('Enter the code and year of your car', '型式と製造年を入れて絞り込む')]
      : code ? [t('all model codes', 'すべての型式'), t('Enter the code of your car', '型式を入れて絞り込む')]
        : [t('all build years', 'すべての製造年'), t('Enter the year of your car', '製造年を入れて絞り込む')];
    show(narrowed + t(`This lists the recalls for ${all}.`, `${all}のリコールなどを載せています。`), button(enter + ' →', () => goTo(code ? 'code' : 'year')));
    return;
  }
  // To the field that decides in this case.
  const field = { 'no-profile': 'vehicleName', 'unknown-market': 'market', 'other-market': 'market', 'outside-years': 'year' }[result.status] ?? (result.profile.variants.length > 1 ? 'code' : 'year');
  show(narrowed.trim(), button(t('Change the inputs →', '入力を直す →'), () => goTo(field)));
}

// A car that was typed and is in the list: with the code and the year that the reader has typed already.
function choose(car, values) {
  const { code, year } = detailsFor(car, values);
  $('vehicle').value = car.id;
  variants();
  assumeMarket();
  $('code').value = code;
  $('year').value = year;
  generate();
}

// Another page of this site, for an owner: the full entry of a notice, or the symptom card. The checklist stays open.
const besides = (label, path) => Object.assign(link(label, '../' + path), { target: '_blank' });

// A part of the checklist that is empty for the other goals: a box with its heading.
function fill(id, title, className = '') {
  const box = element('section', undefined, `workflow-checklist ${className}`), heading = element('h3', title);
  heading.id = id + '-title';
  box.setAttribute('aria-labelledby', heading.id);
  box.append(heading);
  $(id).replaceChildren(box);
  return box;
}

/** What the car needs until the repair of a recall although nobody notices anything yet, such as parking outdoors. */
function untilDone({ until }) {
  $('until').replaceChildren(...until.map(({ title, text }) => { const box = element('p', '', 'workflow-checklist danger'); box.append(element('strong', title), ...text.split(/(nhtsa\.gov\/recalls)/).map((part, i) => (i % 2 ? link(part, `https://www.${part}`) : part))); return box; }));
}

// Before anything else: when not to drive, with the number that one can press, and the page for a car that does not go on.
function danger({ stop, guide }) {
  $('danger').replaceChildren();
  if (!stop) return;
  const box = fill('danger', stop.title, 'danger'), what = element('p', stop.signs + t(': ', '：')), now = element('p');
  what.append(element('strong', stop.call));
  now.append(...stop.now.split(/\b(119|911|112)\b/).map((part, i) => (i % 2 ? Object.assign(element('a', part), { href: `tel:${part}` }) : part)));
  box.append(what, now, ...(stop.others ? [element('p', stop.others)] : []), ...(guide ? [link(stop.whom + ' →', '../' + guide.path)] : []));
  $('danger').append(element('p', stop.ring, 'ring')); // below the box, which has to fit on the first screen
}

// The signs that can go with a recall, as on the page of the car: what to do now, and only then which notice it can be. Its link leads to the full entry.
function signs({ signs: found, signNotes }) {
  $('signs').replaceChildren();
  if (!signNotes.length) return;
  const box = fill('signs', messages[lang].signs), list = element('ul', undefined, 'sign-list');
  for (const { title, japanese, now, source, notices } of found) {
    const item = element('li'), advice = element('p');
    item.append(element('h4', title));
    if (japanese) item.append(Object.assign(element('p', japanese, 'muted'), { lang: 'ja' }));
    advice.append(element('strong', data.signs.texts[lang].now + t(': ', '：')), now, element('small', t(` (${source})`, `（${source}）`)));
    item.append(advice, ...notices.map(({ label, path, about }) => {
      const line = element('p');
      line.append(besides(label, path), t(': ', '：') + about);
      return line;
    }));
    list.append(item);
  }
  // The maker can ask for less than the box above, such as “drive as little as possible” where the engine stalls.
  box.append(...(found.length ? [element('p', messages[lang]['signs-first'], 'stays'), list] : []), ...signNotes.map(note => element('p', note)));
}

// The first step: the maker's page that tells what is still open on this one car.
function lookup(result) {
  $('lookup').replaceChildren();
  if (!result.lookup) return;
  const { title, links, phone, notes: [answer, privacy], suspended } = result.lookup;
  const box = element('section', undefined, 'workflow-checklist recall-lookup');
  const heading = element('h3', title);
  heading.id = 'lookup-title';
  box.setAttribute('aria-labelledby', heading.id);
  box.append(heading, ...links.map(({ label, url }) => link(label + ' →', url)));
  for (const go of box.querySelectorAll('a')) go.target = '_blank'; // also our own page: the checklist stays open
  if (phone) {
    const call = element('a', phone.number);
    call.href = 'tel:' + phone.number.replaceAll('-', '');
    const line = element('p', phone.label + t(': ', '：'));
    line.append(call);
    box.append(line);
  }
  if (suspended) box.append(element('p', answer));
  box.append(element('p', privacy));
  if (!suspended) {
    // Needed when the answer is there. What nobody may overlook stands in the line that opens it.
    const reading = element('details');
    reading.append(element('summary', t('How to read the answer (nothing found is no proof that there is no recall)', '結果の読み方（何も出なくても、リコールがない証明にはなりません）')), element('p', answer));
    box.append(reading);
  }
  $('lookup').append(box);
}

// One line for each attached entry, with what one needs to decide: number, date, what can happen and to which cars. Below it stands what
// nobody should have to look for, such as “do not open the back door”. The line opens everything else in place.
function overview(result) {
  $('overview').replaceChildren();
  if (!result.references.length) return;
  const box = element('section', undefined, 'workflow-checklist');
  const heading = element('h3', overviewTitle(result.references, lang));
  heading.id = 'overview-title';
  box.setAttribute('aria-labelledby', heading.id);
  const list = element('ol', undefined, 'check-list'), owner = Boolean(result.stop);
  for (const entry of result.references) {
    const { title, advice, path } = entry.localized[lang], cars = coverage(entry, lang), rest = element('div', undefined, 'fold'), item = element('li');
    const line = owner ? besides('', path) : Object.assign(element('a'), { href: '#' + entry.id }); // what there is to check is written for buyers
    line.append(element('strong', noticeName(entry, lang)), ' ' + whatHappens(title), ...(cars ? [element('small', t('Cars: ', '対象：') + cars)] : []));
    item.append(line);
    list.append(item);
    if (owner) continue;
    line.addEventListener('click', event => toggle(entry.id, event));
    rest.append(referenceCard(entry));
    rest.addEventListener('beforematch', () => fold(entry.id, false));
    item.append(...(advice ? [element('p', advice)] : []), rest);
  }
  // A service campaign has no number, and some cars have only that.
  const look = result.references.some(entry => entry.notices.length) ? t("Look for each number in the lookup's answer and in the repair records. ", '検索の結果と作業記録で、下の番号を探します。') : '';
  box.append(heading, element('p', look + (owner ? t('Press a line to read the full entry.', '行を押すと、資料の全文が開きます。') : t('Press a line to see everything there is to check.', '行を押すと、確かめることがすべて出ます。'))), list);
  $('overview').append(box);
  if (!owner) for (const { id } of result.references) fold(id, true);
}

function pageLink(page) {
  const line = element('p');
  line.append(link(page.label + ' →', '../' + page.path));
  return line;
}

// A folded card is not on the screen, but a search in the page finds its text and opens it, where the browser can do that.
const lineOf = id => [...$('overview').querySelectorAll('ol > li > a')].find(line => line.hash === '#' + id);
const foldOf = id => lineOf(id)?.parentNode.querySelector('.fold');
const isClosed = id => foldOf(id)?.hasAttribute('hidden');
function fold(id, closed) {
  if (closed) foldOf(id).setAttribute('hidden', 'until-found'); else foldOf(id).removeAttribute('hidden');
  lineOf(id).setAttribute('aria-expanded', String(!closed));
}
function toLine(id) {
  const line = lineOf(id), show = () => line.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  line.focus({ preventScroll: true });
  // A smooth scroll that is still on its way stops in the next frame, and on the way back a browser first goes to where the page stood.
  scrollBy({ top: 0, behavior: 'instant' });
  show();
  requestAnimationFrame(show);
}

// The address has the card that was opened last, as one step in the history, however many somebody opens. So “Back” closes a card instead of
// leaving the checklist, and whoever comes back from another page, or follows a link to a card, finds it open.
function toggle(id, event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return; // another tab or window
  event.preventDefault();
  if (!isClosed(id)) { closeCard(id); return; }
  fold(id, false);
  // `list`: the list without a card is one step back. The browser keeps this also when the page is loaded again and for “Forward”.
  if (location.hash) history.replaceState(history.state, '', '#' + id); else history.pushState({ ...history.state, list: true }, '', '#' + id);
  // At the lower edge of the screen nobody would see that something has opened.
  if (foldOf(id).getBoundingClientRect().top > innerHeight - 120) lineOf(id).scrollIntoView({ block: 'center' });
}
function closeCard(id) {
  fold(id, true);
  toLine(id);
  if (location.hash !== '#' + id) return;
  if (history.state?.list) history.back(); else history.replaceState(history.state, '', location.pathname + location.search);
}
addEventListener('hashchange', event => {
  const left = new URL(event.oldURL).hash.slice(1), id = location.hash.slice(1);
  if (id && isClosed(id)) showCard(id);
  if (id || !lineOf(left)) return;
  fold(left, true);
  toLine(left);
});
function showCard(id) {
  const line = lineOf(id);
  if (!line) return;
  fold(id, false);
  line.focus({ preventScroll: true });
  line.scrollIntoView({ behavior: 'instant' });
}

function referenceCard(entry) {
  const local = entry.localized[lang];
  const article = element('article', undefined, 'reference-card');
  article.id = entry.id;
  article.append(element('p', noticeKind(entry, lang), 'reference-kind'));
  const heading = element('h4', local.title);
  heading.id = entry.id + '-title';
  article.setAttribute('aria-labelledby', heading.id);
  article.append(heading);
  const ids = entry.notices.length ? t('Notice IDs: ', '届出番号：') + noticeNumbers(entry, lang) + ' · ' : '';
  article.append(element('p', ids + t('Sources checked: ', '出典確認日：') + entry.last_verified, 'muted small'));
  const others = otherNotices(entry);
  if (others.length) article.append(element('p', messages[lang]['other-notices'] + t(': ', '：') + others.join(', '), 'muted small'));
  const list = element('ul', undefined, 'check-list');
  for (const check of local.checks) list.append(element('li', check));
  article.append(list);
  const details = element('details');
  details.append(element('summary', t('Scope and official sources', '対象範囲と公式出典')));
  details.append(element('p', local.scope.replace(/\*\*/g, ''), 'scope-text'));
  details.append(element('p', local.issue));
  const sources = element('ul', undefined, 'source-list');
  for (const url of entry.source_urls) {
    const item = element('li');
    item.append(link(url.replace(/^https?:\/\/(www\.)?/, ''), url)); // several pages of one maker need names of their own
    sources.append(item);
  }
  details.append(sources);
  details.append(link(t('Read the full reference →', '資料の全文を読む →'), '../' + local.path));
  article.append(details, button(t('Close ↑', '閉じる ↑'), () => closeCard(entry.id)));
  return article;
}

// An owner is led to the symptom card first: it asks what a workshop has to know with taps, and this page can only ask in words. It opens in a new
// tab, because its text comes back into the field for the concern.
function symptomCard({ card }) {
  $('card').replaceChildren();
  if (!card) return;
  $('card').append(besides(t('Make a symptom card →', '症状カードを作る →'), card.path), element('p', t('Tap what you know, and you get a short card in Japanese for the counter of a workshop. Copy it, paste it into “What needs checking?” above and make the checklist again: then the question for an AI has it, too.',
    '分かるものだけ押すと、工場の受付で見せる短いカードができます。カードの文章をコピーし、上の「気になっていること」に貼り付けて作り直すと、AIへの質問文にも入ります。')));
}

// Below the questions: the ministry's list and the page of the car.
function moreSources(result) {
  $('more-sources').replaceChildren();
  if (result.official) {
    const box = element('section', undefined, 'workflow-checklist official-lists');
    box.append(element('h3', messages[lang].official), element('p', messages[lang]['official-note']));
    if (result.official.length) {
      const codes = element('p', messages[lang]['official-code'] + t(': ', '：'));
      for (const { code, url } of result.official) codes.append(link(code, url));
      box.append(codes);
    }
    box.append(link(messages[lang]['official-search'] + ' →', RECALL_SEARCH));
    $('more-sources').append(box);
  }
  if (result.page && result.references.length) $('more-sources').append(pageLink(result.page));
}

function generate({ instantly = false } = {}) {
  if (!form.reportValidity()) return;
  wordsForOwners();
  try {
    const values = input();
    const today = localDate();
    const brief = makeBrief(data, values, { today });
    const omitted = t('[Omitted for sharing]', '【共有用に省略】');
    checklistWithoutNotes = makeBrief(data, { ...values, context: omitted, concern: omitted }, { today }).worksheetText;
    current = brief;
    keep(true);
    $('output').value = current.question; // a message for a free AI app; the saved file has everything
    updateChecklist();
    $('workflow-checks').replaceChildren(...current.checks.map(check => element('li', check)));
    $('code-link').replaceChildren(...(current.codes ? [besides(current.codes.label + ' →', current.codes.path)] : []));
    const { guide, stop } = current;
    $('guide-link').hidden = !guide || Boolean(stop); // whose car does not go on right now needs its guide before anything else
    if (guide) { $('guide-link').textContent = guide.title + ' →'; $('guide-link').href = '../' + guide.path; }
    // The way to the symptom card stands above the buttons that copy: the question for an AI is better with it.
    $(stop ? 'lookup' : 'selection-status').after($('questions'));
    $('workflow-link').href = `../skills/${current.workflow.skill}/${ja ? 'README.ja.html' : ''}`;
    $('result-title').textContent = current.profile?.label[lang] ?? (values.vehicleName.trim() || t('Your checklist', 'チェックリスト'));
    $('result-task').textContent = current.workflow.label[lang];
    // The hint stands above, with its buttons. Without references the page of the car is the next thing to read.
    $('selection-status').replaceChildren(...current.notes.filter(note => note !== current.hint).map(note => element('p', note)),
      ...(current.page && !current.references.length ? [pageLink(current.page)] : []));
    const count = current.references.length, omittedCount = current.omitted?.length ?? 0;
    $('reference-count').textContent = count ? t(`${count} notice${count > 1 ? 's' : ''}`, `リコールなど ${count}件`) +
      (omittedCount ? t(`, and ${omittedCount} for other codes or years`, `（ほかに、別の型式・年の${omittedCount}件）`) : '') : '';
    danger(current);
    untilDone(current);
    scope(current, values);
    signs(current);
    lookup(current);
    symptomCard(current);
    overview(current);
    moreSources(current);
    $('result').hidden = false;
    $('empty').hidden = true;
    $('share-value').hidden = true;
    say(t('Checklist ready. You can copy, save or print it, and copy the question for an AI.', 'チェックリストができました。コピー・保存・印刷と、AIへの質問文のコピーができます。'), { shown: false });
    // On narrow screens the checklist sits below the long form. Move both the
    // viewport and keyboard/screen-reader focus to the newly created result.
    // Focus alone would leave a title at the lower edge where it is, with the first step below it out of sight.
    const title = $('result-title');
    title.focus({ preventScroll: true });
    const { top } = title.getBoundingClientRect();
    if (top < 0 || top > innerHeight / 3) title.scrollIntoView({ block: 'start', behavior: instantly ? 'instant' : 'auto' });
  } catch (error) {
    say(error.message);
  }
}

form.addEventListener('submit', event => { event.preventDefault(); generate(); });
form.addEventListener('input', () => { if (untilInput) hush(); wordsForOwners(); stale(); });
$('vehicle').addEventListener('change', () => {
  // Whoever goes on from a sample with another car keeps nothing made up: the year alone would leave out recalls of that car.
  if (sample) for (const id of ['year', 'context', 'concern']) $(id).value = '';
  sample = false;
  variants();
  assumeMarket();
  stale();
});
$('market').addEventListener('change', () => { marketStated = true; stale(); });
$('omit-notes').addEventListener('change', updateChecklist);
// Without the clipboard the text is selected, and stands in the middle of the screen, to be copied by hand.
function selectText(details, field) {
  $(details).open = true;
  $(field).focus({ preventScroll: true });
  $(field).select();
  $(field).scrollIntoView({ block: 'center', behavior: 'instant' });
  say(t('Copying did not work. The text is selected: press and hold it, or press Ctrl+C.', '自動でコピーできませんでした。全文を選んであるので、長押しするか Ctrl+C でコピーしてください。'));
}
$('copy-checklist').addEventListener('click', async () => {
  if (!current) return;
  try {
    await navigator.clipboard.writeText(selectedChecklist());
    say(t('Checklist copied. Paste it into a note or a message. Before you send it, check that it contains no names or chassis numbers.',
      'チェックリストをコピーしました。メモやメールに貼り付けて使えます。人に送る前に、名前や車台番号が入っていないか確かめてください。'));
  } catch { selectText('checklist-details', 'checklist-output'); }
});
$('copy').addEventListener('click', async () => {
  if (!current) return;
  try {
    await navigator.clipboard.writeText(current.question);
    say(t('Copied. Open ChatGPT, Claude or another AI, paste it and send. First check that it contains no names or chassis numbers.',
      'コピーしました。ChatGPTやClaudeなどを開き、貼り付けて送信してください。先に、名前や車台番号が入っていないか確かめてください。'));
  } catch { selectText('prompt-details', 'output'); }
});
function downloadText(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = link('', url);
  a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('download-checklist').addEventListener('click', () => {
  if (!current) return;
  downloadText(selectedChecklist(), `vehicle-checklist-${current.profile?.id ?? 'custom'}-${lang}.txt`, 'text/plain;charset=utf-8');
  say(t('The checklist is being saved. Before you pass it on, check that it contains no names or chassis numbers.', 'チェックリストを保存しています。人に渡す前に、名前や車台番号が入っていないか確かめてください。'));
});
$('download').addEventListener('click', () => {
  if (!current) return;
  downloadText(current.text, `vehicle-brief-${current.profile?.id ?? 'custom'}-${lang}.md`, 'text/markdown;charset=utf-8');
  say(t('The question is being saved. Before you give it to an AI, check that it contains no names or chassis numbers.', 'AIへの質問文を保存しています。AIに渡す前に、名前や車台番号が入っていないか確かめてください。'));
});
$('share').addEventListener('click', async () => {
  const url = shareURL(data, input());
  $('share-value').value = url;
  $('share-value').hidden = false;
  const holds = t('It contains only the car, the goal and where it was sold, not the year, the model code or what you wrote.', '入っているのは車種・目的・売られた国だけです。製造年・型式や、書いた内容は入っていません。');
  try {
    await navigator.clipboard.writeText(url);
    say(t('Link copied. ', 'リンクをコピーしました。') + holds);
  } catch {
    $('share-value').focus(); $('share-value').select();
    say(t('Copy the selected link. ', '選んであるリンクをコピーしてください。') + holds);
  }
});
$('print').addEventListener('click', () => window.print());
// The other language starts with the same car, goal, country, code and year: a seller can then read the checklist in Japanese. The code and
// the year stand behind the # only until the other page has read them. What was written stays on this page; so does a sample. Of a typed name
// only this goes along: it is an electric car. Without it, the seller would not see the questions about the battery.
for (const other of document.querySelectorAll('a[hreflang][href*="vehicle-brief"]')) other.addEventListener('click', event => {
  if (other.hasAttribute('aria-current')) { event.preventDefault(); return; } // this page: a tap beside the other language would only lose the checklist
  const values = data && !sample ? input() : null;
  other.search = values ? new URL(shareURL(data, values)).search : '';
  other.hash = values?.chosen && values.vehicle ? new URLSearchParams({ code: values.code, year: values.year }).toString() : values && !values.chosen && isElectric(values) ? 'electric' : '';
});
// The menu names this page with the words of the button below the form, which is out of sight at first. There it would load the page again and
// lose everything, so it does what the button does. Without the data the page needs to be loaded again.
for (const own of document.querySelectorAll('.shell-nav a')) if (own.pathname === location.pathname) own.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || $('generate').disabled) return;
  event.preventDefault();
  generate();
});
function clear() {
  form.reset(); variants(); wordsForOwners(); current = null; checklistWithoutNotes = undefined; sample = marketStated = false;
  $('omit-notes').checked = false;
  $('result').hidden = true; $('empty').hidden = false; $('empty-text').textContent = firstStep;
  $('output').value = ''; $('print-output').textContent = '';
  for (const id of ['danger', 'until', 'signs', 'lookup', 'card', 'overview', 'more-sources']) $(id).replaceChildren();
  $('checklist-output').value = ''; $('workflow-checks').replaceChildren();
  $('share-value').value = ''; $('share-value').hidden = true; $('result-scope').replaceChildren();
  made = undefined; remember();
}
$('clear-inputs').addEventListener('click', () => {
  clear();
  say(t('Cleared.', '入力を消去しました。')); // an earlier visit of this page in the same tab has an entry of its own
});
for (const button of document.querySelectorAll('[data-demo]')) {
  button.addEventListener('click', () => {
    form.reset();
    const demo = button.dataset.demo;
    $('vehicle').value = demo;
    variants();
    marketStated = false;
    assumeMarket();
    $('year').value = demo === 'nbox' ? '2019' : demo === 'serena' ? '2011' : '2014';
    $('code').value = demo === 'nbox' ? 'JF3' : demo === 'serena' ? 'FC26' : 'KE2FW';
    $('task').value = demo === 'nbox' ? 'buy' : 'recall';
    $('concern').value = demo === 'nbox' ? t('Sample (made up): the seller says that the fuel pump need not be replaced, but has no record of the check.', '見本（架空の話）：売主は燃料ポンプの交換は不要と言いますが、確認した記録はありません。') :
      demo === 'serena' ? t('Sample (made up): there is a record of the heat shield, but none of a new ECO motor.', '見本（架空の話）：遮熱カバーの装着記録はありますが、ECOモーター交換の記録はありません。') :
      t('Sample (made up): the invoice lists a software update for recall 3997; whether item (1) is done is unknown.', '見本（架空の話）：3997のソフト更新という記録がありますが、不具合(1)の対応は不明です。');
    sample = true;
    generate();
  });
}

// A slow line: say what the page is waiting for.
timer = setTimeout(() => say(status.textContent, { seconds: 0 }), 1000);
try {
  const response = await fetch(assetURL('../data/vehicle-brief.json'));
  if (!response.ok) throw new Error('Data unavailable');
  data = await response.json();
  $('vehicle').add(new Option(t('Not listed, or not sure', '載っていない車・分からない'), 'other'));
  for (const { [lang]: maker, cars } of data.makers) {
    const group = element('optgroup');
    group.label = maker;
    for (const id of cars) group.append(new Option(data.profiles.find(p => p.id === id).label[lang].slice(maker.length).trim(), id));
    $('vehicle').append(group);
  }
  for (const w of data.workflows) $('task').add(new Option(w.label[lang], w.id));
  let before = history.state?.made, preset = readPreset(data, window.location.search);
  // Whoever opens an address that names a car gets this car, also where the tab still has another one from the same address.
  if (before && preset.vehicle && preset.vehicle !== before.vehicle && performance.getEntriesByType('navigation')[0]?.type === 'navigate') { before = undefined; remember(); }
  if (before) preset = readPreset(data, new URLSearchParams(before));
  $('vehicle').value = preset.vehicle || before?.vehicle || ''; // “not listed” stays, too
  $('task').value = preset.task;
  $('market').value = preset.market;
  marketStated = before ? before.stated : preset.market !== 'unknown';
  variants();
  assumeMarket();
  wordsForOwners();
  const handed = new URLSearchParams(before ?? window.location.hash.slice(1));
  if (handed.has('code')) {
    $('code').value = handed.get('code');
    if ($('code').selectedIndex < 0) $('code').selectedIndex = 0;
    if (/^\d{4}$/.test(handed.get('year'))) $('year').value = handed.get('year');
    if (!before) history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  const electric = !before && handed.has('electric');
  if (electric) {
    $('vehicle').value = 'other';
    $('vehicleName').value = t('Electric car', '電気自動車');
    variants();
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  $('generate').disabled = false;
  for (const button of document.querySelectorAll('[data-demo]')) button.disabled = false;
  hush();
  say(preset.vehicle ? t('Ready. Press “Make my checklist”.', '準備できました。「チェックリストを作る」を押してください。') : t('Ready. Choose a car.', '準備できました。車種を選んでください。'), { shown: false });
  // The button on the page of a car promises its checklist: here it is. A sample beside one's own car would only confuse.
  // Loaded again, the page has the checklist again, unless something was changed since or the name of the car is gone.
  if (before ? before.finished && (preset.vehicle || (before.vehicle === 'other' && !before.wrote)) : electric || (preset.vehicle && preset.market === 'Japan')) {
    $('samples').hidden = true;
    generate({ instantly: true });
    // Somebody comes to a card from another page.
    showCard(location.hash.slice(1));
  } else if (before) keep(false);
  if (before?.wrote) {
    scrollBy({ top: 0, behavior: 'instant' }); // the browser is still on its way to where the page stood
    requestAnimationFrame(() => {
      if (!current && $('vehicle').value === 'other') goTo('vehicleName', 'instant');
      atRest(() => say(t('The page was loaded again, and what you wrote is gone. Add it again if you need it.', 'ページが読み込み直されたので、書いた内容は消えました。必要なら、もう一度入れてください。')));
    });
  } else if (before && !current) atRest(() => { if (!current) changed(); });
} catch {
  say(t('The references could not be loaded. Check your connection and reload the page.', '資料を読み込めませんでした。通信を確かめて、ページを再読み込みしてください。'), { seconds: 0, input: false });
}
