// The page of a car shows only the first point of each entry. So this point says what to do first and what to look for, and the
// cards of one car begin with the same words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../assets/data/vehicle-brief.json', import.meta.url), 'utf8'));
const makers = { Toyota: 'トヨタ', Nissan: '日産', Honda: 'ホンダ', Mazda: 'マツダ', Subaru: 'スバル', Suzuki: 'スズキ', Mitsubishi: '三菱自動車', Daihatsu: 'ダイハツ' };
const first = entry => ({ en: entry.localized.en.checks[0], ja: entry.localized.ja.checks[0] });
// Not about a notice, so there is no number to look up.
const others = { 'honda-rk-stepwgn-cvt-judder': 'about the specification of the car: which gearbox it has decides the rest' };
const notices = Object.entries(data.entries).filter(([id]) => !others[id]);

test('the first point does not begin with "First,", because no second one follows on the page of a car', () => {
  for (const [id, entry] of Object.entries(data.entries)) {
    const { en, ja } = first(entry);
    assert.doesNotMatch(en, /^First\b|^[^.]*\bfirst[.:,]/, id);
    assert.doesNotMatch(ja, /^(?:まず|最初に|はじめに)|^[^。]*より先に/, id);
  }
});
test('the first step is the lookup of the maker with the chassis number, in the same words for every car', () => {
  for (const id of Object.keys(others)) assert.equal(data.entries[id]?.evidence_type, 'manufacturer_specification', id);
  for (const [id, entry] of notices) {
    const { en, ja } = first(entry);
    // Only what comes before it, such as "Before any test drive", and the maker differ.
    const [, enMaker] = en.match(/^(?:(?:Before|Whatever) [^,.]+, e|E)nter the chassis number in ((?:[A-Z][a-z]+'s|the maker's) recall lookup(?: \([^)]+\))?)(?:\.| and (?:look for|read))/) ?? [];
    const [, jaMaker] = ja.match(/^(?:[^、。]+、)?((?:[^、。（]+)(?:（[^）]+）)?のリコール対象検索(?:（[^）]+）)?)に車台番号を入力(?:し、|する。)/) ?? [];
    assert.ok(enMaker, `${id}: ${en}`);
    assert.ok(jaMaker, `${id}: ${ja}`);
    const named = Object.keys(makers).filter(name => enMaker.includes(name));
    assert.deepEqual(Object.keys(makers).filter(name => jaMaker.includes(makers[name])), named, `${id}: the same makers in both languages`);
    for (const { label, entry_ids: ids } of data.profiles) {
      if (ids.includes(id)) assert.ok(named.includes(label.en.split(' ')[0]), `${id}: the lookup for the ${label.en}`);
    }
  }
});
test('the first point says what to look for: every number of the entry, or the day on which a service campaign began', () => {
  const known = new Set(notices.flatMap(([, entry]) => entry.campaign_ids.map(number => number.replace('改-', ''))));
  const listed = text => [...new Set(text.match(/\d+/g))].filter(number => known.has(number)).sort();
  // These numbers have points of their own.
  const later = { 'honda-brake-operating-simulator': ['改-661', '改-662', '改-693'] };
  for (const [id, entry] of notices) {
    const { en, ja } = first(entry);
    assert.deepEqual(listed(en), listed(ja), `${id}: the same numbers in both languages`);
    if (entry.evidence_type === 'service_campaign') {
      const [, year, month, day] = en.match(/look for the service campaign \(サービスキャンペーン\) that began on (\d+)-0?(\d+)-0?(\d+)\./) ?? [];
      assert.ok(year && ja.includes(`${year}年${month}月${day}日に始まった「サービスキャンペーン」を探す`), id);
    }
    if (/for each recall number/.test(en) && /届出番号ごとに/.test(ja)) continue;
    for (const number of entry.campaign_ids) {
      if (!later[id]?.includes(number)) assert.ok(listed(en).includes(number.replace('改-', '')), `${id}: ${number}`);
    }
  }
});
