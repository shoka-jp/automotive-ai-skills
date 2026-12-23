// Keep the module and data on the same deployment as the containing page.
// Otherwise a returning visitor can combine new HTML with cached old assets.
const version = new URL(import.meta.url).searchParams.get('v');
const assetURL = path => {
  const url = new URL(path, import.meta.url);
  if (version) url.searchParams.set('v', version);
  return url.href;
};
const { coverage, detailsFor, listedName, localDate, makeBrief, messages, noticeKind, noticeName, noticeNumbers, otherNotices, overviewTitle, readPreset, RECALL_SEARCH, shareURL, whatHappens } = await import(assetURL('./brief-core.js'));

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
let marketAssumed = false; // set by the choice of a listed car, not by the reader
let folded = false; // the cards of the references open from the overview
let pressed = false; // the address of a card came from its line, so that the list is one step back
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
  const boxes = [...document.querySelectorAll('button, input, select, textarea, summary')].map(node => node.getBoundingClientRect())
    .filter(box => box.height && box.left < right && box.right > left);
  const free = edge => !boxes.some(box => box.top < innerHeight - edge && box.bottom > innerHeight - edge - height);
  let edge = 8;
  while (edge < innerHeight / 2 && !free(edge)) edge += 4;
  status.style.bottom = `${free(edge) ? edge : 8}px`;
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

// All cars of the list were sold in Japan, so choosing one answers the question where, until the reader says otherwise. Without an
// answer no notice would be attached, for any of these cars.
function assumeMarket() {
  const profile = data.profiles.find(p => p.id === $('vehicle').value), market = $('market');
  if (profile && market.value === 'unknown') { market.value = profile.market; marketAssumed = true; }
  else if (!profile && marketAssumed) { market.value = 'unknown'; marketAssumed = false; }
}

function stale() {
  sample = false;
  if (!current) return;
  current = null;
  $('result').hidden = true;
  $('empty').hidden = false;
  // One short line, so that it fits between two fields. The next key belongs to the same change and must not take it away.
  say(t('Inputs changed. Make the checklist again.', '入力が変わりました。もう一度作ってください。'), { input: false });
  $('empty-text').textContent = t('The inputs have changed. Press “Make my checklist” again.', '入力が変わりました。もう一度「チェックリストを作る」を押してください。');
}

// To a field of the form, which on a phone stands far above the checklist.
function goTo(id) {
  $(id).focus({ preventScroll: true });
  $(id).scrollIntoView({ block: 'center' });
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
    show(t('This car may be in the list. If it is yours, choose it to get its recalls:', 'この車は一覧にあるかもしれません。その車なら、選ぶとリコールなどが載ります：'),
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

// One line for each attached entry, with what one needs to decide: number, date, what can happen and to which cars. It leads to the card with
// everything else, below the questions. More than two cards are folded until then.
function overview(result) {
  $('overview').replaceChildren();
  if (!result.references.length) return;
  const box = element('nav', undefined, 'workflow-checklist');
  const title = element('h3', overviewTitle(result.references, lang));
  title.id = 'overview-title';
  box.setAttribute('aria-labelledby', title.id);
  const list = element('ol', undefined, 'check-list');
  for (const entry of result.references) {
    const jump = element('a'), cars = coverage(entry, lang);
    jump.href = '#' + entry.id;
    if (folded) jump.setAttribute('aria-expanded', 'false');
    jump.addEventListener('click', event => toCard(entry.id, event));
    jump.append(element('strong', noticeName(entry, lang)), ' ' + whatHappens(entry.localized[lang].title), ...(cars ? [element('small', t('Cars: ', '対象：') + cars)] : []));
    const item = element('li');
    item.append(jump);
    list.append(item);
  }
  box.append(title, element('p', t('Each one leads to what to check.', '押すと、確かめることが分かります。')), list);
  $('overview').append(box);
}

function pageLink(page) {
  const line = element('p');
  line.append(link(page.label + ' →', '../' + page.path));
  return line;
}

// A folded card is not on the screen, but a search in the page finds its text and opens it, where the browser can do that.
const lineOf = id => [...$('overview').querySelectorAll('li a')].find(line => line.hash === '#' + id);
const foldOf = id => [...$('references').querySelectorAll('.fold')].find(box => box.firstChild.id === id);
function fold(id, closed) {
  const box = foldOf(id);
  if (!box) return;
  if (closed) box.setAttribute('hidden', 'until-found'); else box.removeAttribute('hidden');
  const line = lineOf(id);
  if (line?.hasAttribute('aria-expanded')) line.setAttribute('aria-expanded', String(!closed));
}

// To a card and back to the list is one step in the history, however many cards somebody looks at in between.
function toCard(id, event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return; // another tab or window
  const open = location.hash.slice(1);
  if (folded && open && open !== id) fold(open, true);
  fold(id, false);
  if (!open) pressed = true;
  else if (open !== id) { event.preventDefault(); location.replace('#' + id); }
}

// "Back" from a card closes it and returns to its line, also for the keyboard. An address with a card opens it.
addEventListener('hashchange', event => {
  const left = new URL(event.oldURL).hash.slice(1), id = location.hash.slice(1);
  if (id && foldOf(id)?.hasAttribute('hidden')) showCard(id); // a line has opened its card already, and the browser goes there
  else if (left && !id) {
    pressed = false;
    if (folded) fold(left, true);
    lineOf(left)?.focus({ preventScroll: true });
    lineOf(left)?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
});
function showCard(id) {
  if (!foldOf(id)) return;
  fold(id, false);
  $(id).focus({ preventScroll: true });
  $(id).scrollIntoView({ behavior: 'instant' });
}

function closeCard(id) {
  fold(id, true);
  if (pressed && location.hash === '#' + id) { history.back(); return; } // to the line, as with the button of the browser
  if (location.hash === '#' + id) history.replaceState(null, '', location.pathname + location.search);
  lineOf(id).focus({ preventScroll: true });
  lineOf(id).scrollIntoView({ block: 'center' });
}

function referenceCards(result) {
  $('references').replaceChildren();
  if (result.official) {
    const box = element('section', undefined, 'workflow-checklist official-lists');
    box.append(element('h3', messages[lang].official), element('p', messages[lang]['official-note']));
    if (result.official.length) {
      const codes = element('p', messages[lang]['official-code'] + t(': ', '：'));
      for (const { code, url } of result.official) codes.append(link(code, url));
      box.append(codes);
    }
    box.append(link(messages[lang]['official-search'] + ' →', RECALL_SEARCH));
    $('references').append(box);
  }
  if (folded) {
    const all = element('p', t('What to check for each recall opens from the list above. ', 'リコールごとに確かめることは、上の一覧から開けます。'), 'fold-note');
    all.append(button(t(`Open all ${result.references.length} here`, `${result.references.length}件をここですべて開く`), () => {
      folded = false;
      for (const { id } of result.references) fold(id, false);
      all.remove();
      $(result.references[0].id).focus({ preventScroll: true });
    }));
    $('references').append(all);
  }
  for (const entry of result.references) {
    const local = entry.localized[lang];
    const article = element('article', undefined, 'reference-card');
    const close = () => button(t('Close ↑', '閉じる ↑'), () => closeCard(entry.id));
    article.id = entry.id;
    article.tabIndex = -1; // the overview moves the keyboard and screen-reader position here
    const top = element('div', undefined, 'card-top');
    top.append(element('p', noticeKind(entry, lang), 'reference-kind'), ...(folded ? [close()] : []));
    article.append(top);
    const heading = element('h3', local.title);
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
      item.append(link(new URL(url).hostname, url));
      sources.append(item);
    }
    details.append(sources);
    details.append(link(t('Read the full reference →', '資料の全文を読む →'), '../' + local.path));
    article.append(details);
    const box = element('div', undefined, 'fold');
    if (folded) {
      article.append(close());
      box.setAttribute('hidden', 'until-found');
      box.addEventListener('beforematch', () => fold(entry.id, false));
    }
    box.append(article);
    $('references').append(box);
  }
  if (result.page && result.references.length) $('references').append(pageLink(result.page));
}

function generate({ instantly = false } = {}) {
  if (!form.reportValidity()) return;
  try {
    const values = input();
    const today = localDate();
    const brief = makeBrief(data, values, { today });
    const omitted = t('[Omitted for sharing]', '【共有用に省略】');
    checklistWithoutNotes = makeBrief(data, { ...values, context: omitted, concern: omitted }, { today }).worksheetText;
    current = brief;
    $('output').value = current.text;
    updateChecklist();
    $('workflow-checks').replaceChildren(...current.workflow.checks[lang].map(check => element('li', check)));
    $('workflow-link').href = `../skills/${current.workflow.skill}/${ja ? 'README.ja.html' : ''}`;
    $('result-title').textContent = current.profile?.label[lang] ?? (values.vehicleName.trim() || t('Your checklist', 'チェックリスト'));
    $('result-task').textContent = current.workflow.label[lang];
    // The hint stands above, with its buttons. Without references the page of the car is the next thing to read.
    $('selection-status').replaceChildren(...current.notes.filter(note => note !== current.hint).map(note => element('p', note)),
      ...(current.page && !current.references.length ? [pageLink(current.page)] : []));
    const count = current.references.length, omittedCount = current.omitted?.length ?? 0;
    $('reference-count').textContent = count ? t(`${count} notice${count > 1 ? 's' : ''}`, `リコールなど ${count}件`) +
      (omittedCount ? t(`, and ${omittedCount} for other codes or years`, `（ほかに、別の型式・年の${omittedCount}件）`) : '') : '';
    folded = count > 2;
    scope(current, values);
    lookup(current);
    overview(current);
    referenceCards(current);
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
form.addEventListener('input', () => { if (untilInput) hush(); stale(); });
$('vehicle').addEventListener('change', () => { variants(); assumeMarket(); stale(); });
$('market').addEventListener('change', () => { marketAssumed = false; });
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
    await navigator.clipboard.writeText(current.text);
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
// The other language starts with the same car, goal, code and year: a seller can then read the checklist in Japanese. The code and the year
// stand behind the # only until the other page has read them. What was written stays on this page.
for (const other of document.querySelectorAll('a[hreflang][href*="vehicle-brief"]:not([aria-current])')) other.addEventListener('click', () => {
  const values = data && !sample ? input() : {}, listed = values.chosen && values.vehicle;
  other.search = listed ? new URL(shareURL(data, values)).search : '';
  other.hash = listed ? new URLSearchParams({ code: values.code, year: values.year }).toString() : '';
});
function clear() {
  form.reset(); variants(); current = null; checklistWithoutNotes = undefined; sample = marketAssumed = false;
  $('omit-notes').checked = false;
  $('result').hidden = true; $('empty').hidden = false; $('empty-text').textContent = firstStep;
  $('output').value = ''; $('print-output').textContent = ''; $('lookup').replaceChildren(); $('overview').replaceChildren(); $('references').replaceChildren();
  $('checklist-output').value = ''; $('workflow-checks').replaceChildren();
  $('share-value').value = ''; $('share-value').hidden = true; $('result-scope').replaceChildren();
}
$('clear-inputs').addEventListener('click', () => {
  clear();
  say(t('Cleared. Nothing was stored.', '入力を消去しました。どこにも保存していません。'));
});
for (const button of document.querySelectorAll('[data-demo]')) {
  button.addEventListener('click', () => {
    form.reset();
    const demo = button.dataset.demo;
    $('vehicle').value = demo;
    variants();
    $('market').value = 'Japan';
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
  const preset = readPreset(data, window.location.search);
  $('vehicle').value = preset.vehicle;
  $('task').value = preset.task;
  $('market').value = preset.market;
  variants();
  assumeMarket();
  const handed = new URLSearchParams(window.location.hash.slice(1));
  if (handed.has('code')) {
    $('code').value = handed.get('code');
    if ($('code').selectedIndex < 0) $('code').selectedIndex = 0;
    if (/^\d{4}$/.test(handed.get('year'))) $('year').value = handed.get('year');
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  $('generate').disabled = false;
  for (const button of document.querySelectorAll('[data-demo]')) button.disabled = false;
  hush();
  say(t('Ready. Choose a car.', '準備できました。車種を選んでください。'), { shown: false });
  // The button on the page of a car promises its checklist: here it is. A sample beside one's own car would only confuse.
  if (preset.vehicle && preset.market === 'Japan') {
    $('samples').hidden = true;
    generate({ instantly: true });
    // Somebody comes to a card from another page.
    showCard(location.hash.slice(1));
  }
} catch {
  say(t('The references could not be loaded. Check your connection and reload the page.', '資料を読み込めませんでした。通信を確かめて、ページを再読み込みしてください。'), { seconds: 0, input: false });
}
