/**
 * The page of the symptom card (_includes/symptom-card.html). What the card says is made in symptom-card-core.js. Nothing is sent. The answers
 * stay in this tab until it is closed (sessionStorage), so that a card made in the evening is still there at the counter, even if the phone
 * has thrown the page away in between. Whatever somebody typed is put into the page as text, never as HTML.
 */
const root = document.documentElement, { lang } = root, $ = id => document.getElementById(id);
const form = $('steps'), words = JSON.parse($('words').textContent), t = words.page[lang], KEY = 'symptom-card';
const make = (tag, props = {}, ...inside) => { const node = Object.assign(document.createElement(tag), props); node.append(...inside); return node; };
const today = () => { const now = new Date(); return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-'); };
const say = text => { $('status').textContent = text; };

function start({ makeCard, cardText, codesIn }) {
  const recall = $('recall').querySelector('a'), lookups = recall.getAttribute('href'), checklist = $('for-ai').querySelector('a'), address = checklist.getAttribute('href');
  let day = '', card;

  /** What was tapped and typed. A question that is not asked right now is disabled, and so its answer is not among them. */
  function answers() {
    const picked = {}, typed = {}, option = form.elements.car.selectedOptions[0];
    for (const [name, value] of new FormData(form)) {
      if (name.startsWith('own-')) typed[name.slice(4)] = value;
      else if (name !== 'car') (picked[name] ||= []).push(value);
    }
    return { picked, typed, day, car: option.dataset.ja ? { ja: option.dataset.ja, en: option.dataset.en } : null };
  }

  /** One line of the card. On the English page the English stands below the Japanese, but nothing stands there twice, such as typed words. */
  const plain = text => text.normalize('NFKC').replace(/\s/g, '');
  const texts = ({ ja, en }) => (lang === 'ja' || plain(ja) === plain(en) ? [ja] : [ja, ' ', make('span', { lang: 'en', translate: true }, en)]);
  function draw() {
    const { danger, title, lines, typed } = card;
    $('alarm').hidden = !danger;
    const ring = $('ring'), here = $('ring-here');
    ring.hidden = !card.ring;
    if (Boolean(here.childElementCount) !== card.ring) here.replaceChildren(...(card.ring ? [make('p', { className: 'stop' }, ...ring.cloneNode(true).childNodes)] : [])); // read out when it comes, and not at each tap
    $('first').replaceChildren(...(danger ? texts(danger) : []));
    $('lines').replaceChildren(
      make('p', { className: 'made' }, ...texts(title)),
      make('dl', {}, ...lines.map(({ id, name, text }) => make('div', { className: id }, make('dt', {}, ...texts(name)), make('dd', {}, ...texts(text))))),
      ...(typed ? [make('p', { className: 'typed' }, ...texts(typed))] : []),
    );
    const { value, selectedOptions } = form.elements.car, own = value && value !== 'other';
    recall.href = own ? `${recall.dataset.cars}${value}${recall.dataset.suffix}` : lookups;
    recall.textContent = own ? selectedOptions[0].dataset[lang] : recall.dataset.all;
    checklist.href = own ? `${address}&vehicle=${value}&market=Japan` : address;
    const about = $('code-means'), [link] = about.children;
    about.hidden = !card.codes.length;
    link.hash = card.codes.join(',');
    link.textContent = `${t.code_means.replace('CODES', card.codes.join(lang === 'ja' ? '、' : ', '))} →`;
    $('copied').value = cardWords();
  }

  const cardWords = () => cardText(card, lang, $('danger-text').dataset.help);

  /** The warning at the upper edge of the screen. It is written anew only when it changes, because it is read out each time. True when it has just come or
   * says more than before, but not when somebody takes smoke back and the brakes are left. */
  function warn() {
    const state = !card.danger ? '' : card.now ? 'now' : 'call', bar = $('danger'), before = bar.dataset.state || '';
    if (before === state) return false;
    bar.dataset.state = state;
    bar.replaceChildren(...(state ? [$('danger-text').content.cloneNode(true)] : []));
    if (state === 'call') bar.querySelector('.now').remove();
    root.classList.toggle('alarm', Boolean(state));
    return Boolean(state) && before !== 'now';
  }

  /** After each tap. What was tapped stays where it is under the thumb, although the warning comes in above it. What it would cover goes to right below it. */
  function update(tapped) {
    const before = tapped?.getBoundingClientRect().top;
    for (const node of form.querySelectorAll('[data-needs]')) {
      const asked = Boolean(node.closest('.question').querySelector(node.dataset.needs));
      node.hidden = !asked;
      (node.matches('fieldset') ? node : node.querySelector('input')).disabled = !asked;
    }
    card = makeCard(words, answers());
    root.classList.toggle('filled', !card.empty);
    draw();
    say('');
    const warned = warn();
    if (warned && getComputedStyle($('danger')).position !== 'sticky') scrollTo({ top: 0, behavior: 'instant' }); // large letters: see the style file
    else if (tapped) scrollBy({ top: tapped.getBoundingClientRect().top - (warned ? Math.max(before, $('danger').offsetHeight + 24) : before), behavior: 'instant' });
  }
  function keep() {
    try {
      if (card.empty) sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, JSON.stringify({ day, top: scrollY, answers: [...new FormData(form)] }));
    } catch { /* storage is blocked: the card works all the same, until the page is loaded again */ }
  }
  /** The answers from before, and the place on the page. What somebody tapped while this script was still on its way stays, too. */
  function restore() {
    let kept = null;
    try {
      kept = JSON.parse(sessionStorage.getItem(KEY));
      for (const [name, value] of kept?.answers || []) {
        for (const field of [...form.elements].filter(field => field.name === name)) {
          if (!/^(?:checkbox|radio)$/.test(field.type)) field.value ||= value;
          else if (field.value === value) field.checked = true;
        }
      }
    } catch { /* storage is blocked, or an older page has written it */ }
    // The page about trouble codes leads here with the codes behind the #. They go into their field, once.
    const field = form.elements['own-light'], named = codesIn(location.hash.slice(1).replace(/%2C/gi, ','), { strict: true }), known = codesIn(field.value);
    if (named.length) {
      field.value = [field.value.trim(), ...named.filter(code => !known.includes(code))].filter(Boolean).join(' ');
      history.replaceState(null, '', location.pathname + location.search);
    }
    day = kept?.day || today();
    update();
    history.scrollRestoration = 'manual'; // the browser knows the place only on a page without the answers
    if (kept) scrollTo({ top: kept.top, behavior: 'instant' });
  }

  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', ({ target }) => {
    // "Not on" or "nothing" goes with no other answer of the same question.
    if (target.type === 'checkbox' && target.checked) {
      for (const other of form.elements[target.name]) if (other !== target && ('alone' in target.dataset || 'alone' in other.dataset)) other.checked = false;
    }
    // "Since yesterday" counts from the day on which it was tapped, not from the day at the counter.
    if (card.empty || target.name === 'since') day = today();
    update(target);
    keep();
  });
  // The field shows the text that was copied last: the card alone, or with the question for an AI in front of it.
  const copy = async (text, copied) => {
    const field = $('copied');
    field.value = text;
    try {
      await navigator.clipboard.writeText(text);
      say(copied);
    } catch {
      $('see').open = true;
      field.focus();
      field.setSelectionRange(0, field.value.length);
      say(t.not_copied);
    }
  };
  $('copy').addEventListener('click', () => copy(cardWords(), t.copied));
  $('ai').addEventListener('click', () => copy(`${t.question}\n\n${cardWords()}`, t.ai_copied));
  if (navigator.share) {
    $('share').hidden = false;
    $('share').addEventListener('click', () => navigator.share({ text: cardWords() }).catch(() => { /* closed without a choice */ }));
  }
  // The empty form comes only when its own button was pressed; the menu of the browser and the button below the card print the card.
  let blank = false;
  $('print').hidden = $('blank').hidden = !window.print; // some browsers inside another app cannot print
  $('print').addEventListener('click', () => print());
  $('blank').addEventListener('click', () => { blank = true; print(); });
  addEventListener('beforeprint', () => { root.classList.toggle('blank', blank); blank = false; });
  $('clear').addEventListener('click', ({ currentTarget }) => {
    if (!confirm(currentTarget.dataset.sure)) return;
    form.reset();
    update();
    keep();
    scrollTo({ top: 0, behavior: 'instant' });
    form.querySelector('input').focus({ preventScroll: true });
  });

  new ResizeObserver(() => root.style.setProperty('--warning', `${$('danger').offsetHeight}px`)).observe($('danger'));
  restore();
  root.classList.add('ready');
  addEventListener('pagehide', keep);
  document.addEventListener('visibilitychange', keep);
  // When the first line of the card, which says the same, stands in the upper half of the screen, the warning above it would only hide it.
  new IntersectionObserver(entries => root.classList.toggle('at-card', entries.pop().isIntersecting), { rootMargin: '0px 0px -50% 0px' }).observe($('alarm'));
}

const core = new URL('./symptom-card-core.js', import.meta.url);
core.search = new URL(import.meta.url).search; // from the same deployment as this file
import(core).then(start).catch(error => { console.error(error); root.classList.remove('js', 'ready'); });
