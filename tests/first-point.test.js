// The first point of an entry says what to do first and what to look for, in the same words for every car: the checklist begins with
// it. The page of a car shows only this point, and leaves out the sentences that the box at its top says for every notice, so what is
// special about a notice has sentences of its own (tests/car-pages.test.js checks the cards).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makerOf } from '../assets/js/brief-core.js';

const data = JSON.parse(readFileSync(new URL('../assets/data/vehicle-brief.json', import.meta.url), 'utf8'));
const lookups = data.recall_lookups.makers;
const makers = Object.fromEntries(Object.entries(lookups).map(([name, { ja }]) => [name, ja]));
const first = entry => ({ en: entry.localized.en.checks[0], ja: entry.localized.ja.checks[0] });
// Not about a notice, so there is no number to look up. A warranty extension is in no lookup either: if no recall concerns the same
// part, it belongs here too, with its reason.
const others = { 'honda-rk-stepwgn-cvt-judder': 'about the specification of the car: which gearbox it has decides the rest' };
const notices = Object.entries(data.entries).filter(([id]) => !others[id]);
const profileMakers = id => [...new Set(data.profiles.filter(profile => profile.entry_ids.includes(id)).map(profile => makerOf(data, profile.label.en)))];

test('the first point does not begin with "First,", because no second one follows on the page of a car', () => {
  for (const [id, entry] of Object.entries(data.entries)) {
    const { en, ja } = first(entry);
    assert.doesNotMatch(en, /^First\b|^[^.]*\bfirst[.:,]/, id);
    assert.doesNotMatch(ja, /^(?:まず|最初に|はじめに)|^[^。]*より先に/, id);
  }
});
test('the first step is the lookup of the maker with the chassis number, in the same words for every car', () => {
  for (const id of Object.keys(others)) assert.match(data.entries[id]?.evidence_type ?? '', /^(?:manufacturer_specification|warranty_extension)$/, id);
  for (const [id, entry] of notices) {
    const { en, ja } = first(entry);
    // Only what comes before it, such as "Before any test drive", and the maker differ.
    const [, enMaker] = en.match(/^(?:(?:Before|Whatever) [^,.]+, e|E)nter the chassis number in ((?:[A-Z][\w-]*'s|the maker's) recall lookup(?: \([^)]+\))?)(?:\.| and (?:look for|read))/) ?? [];
    const [, jaMaker] = ja.match(/^(?:[^、。]+、)?((?:[^、。（]+)(?:（[^）]+）)?のリコール対象検索(?:（[^）]+）)?)に車台番号を入力(?:し、|する。)/) ?? [];
    assert.ok(enMaker, `${id}: begin with "Enter the chassis number in <Maker>'s recall lookup and look for recall <number>.", not with "${en}"`);
    assert.ok(jaMaker, `${id}: 「<メーカー>のリコール対象検索に車台番号を入力し、リコール<番号>を探す。」で始める。今は「${ja}」`);
    const named = Object.keys(makers).filter(name => enMaker.includes(name));
    assert.deepEqual(Object.keys(makers).filter(name => jaMaker.includes(makers[name])), named, `${id}: the same makers in both languages`);
    // Mazda writes 実施済み, the others 実施済.
    for (const text of [en, ja]) for (const [, word] of text.matchAll(/[「"](実施済み?)[」"]/g)) assert.ok(profileMakers(id).some(name => lookups[name].done === word), `${id}: ${word} is not the word of this maker`);
    for (const name of profileMakers(id)) assert.ok(named.includes(name), `${id}: the lookup of ${name} is missing`);
  }
});
test('the first point says what to look for: every number of the entry, or the day on which a service campaign began', () => {
  const known = new Set(notices.flatMap(([, entry]) => entry.campaign_ids.map(number => number.replace(/^[改外]-/, ''))));
  const listed = text => [...new Set(text.match(/\d+/g))].filter(number => known.has(number)).sort();
  // The Accord CV3 has no profile, so no card shows its older measure. A later point names it.
  const later = { 'honda-brake-operating-simulator': ['改-662'] };
  for (const [id, entry] of notices) {
    const { en, ja } = first(entry);
    assert.deepEqual(listed(en), listed(ja), `${id}: the same numbers in both languages`);
    if (entry.evidence_type === 'service_campaign') {
      // A sentence of its own: a campaign has no number that the page of a car could show, so its card needs this sentence.
      const [, date, year, month, day] = en.match(/\. Look for the service campaign \(サービスキャンペーン\) that began on ((\d+)-0?(\d+)-0?(\d+))\./) ?? [];
      assert.ok(year && ja.includes(`。${year}年${month}月${day}日に始まった「サービスキャンペーン」を探す。`), `${id}: name the campaign by its first day, in a sentence of its own: "Look for the service campaign (サービスキャンペーン) that began on 2025-06-20." and 「2025年6月20日に始まった「サービスキャンペーン」を探す。」`);
      assert.ok(entry.localized.en.scope.includes(date), `${id}: the scope has no campaign of ${date}`);
    }
    // Who asks for recalls only misses an improvement measure.
    const measure = entry.campaign_ids.some(number => number.startsWith('改-'));
    assert.deepEqual([/\blook for improvement measure \d/i.test(en), /改善対策\d/.test(ja)], [measure, measure], `${id}: recall or improvement measure`);
    for (const number of entry.campaign_ids) {
      if (!later[id]?.includes(number)) assert.ok(listed(en).includes(number.replace(/^[改外]-/, '')), `${id}: ${number}`);
    }
  }
});
test('the first point does not take "done" for the end where a car may have had only an interim repair', () => {
  // A new program, a heat shield, added software, a cable tie: no maker says how its lookup shows a car with only this step.
  for (const id of ['honda-n-series-egr-pipe', 'nissan-serena-c26-eco-motor-bearing', 'honda-brake-operating-simulator', 'honda-stepwgn-nbox-plus-tailgate-stay']) {
    const { en, ja } = first(data.entries[id]);
    assert.match(en, /"実施済" \(done\)\. .*\beven if the lookup says "実施済" \(done\):/, id);
    assert.match(ja, /「実施済」と表示される。.*「実施済」と出ても、/, id);
  }
});
