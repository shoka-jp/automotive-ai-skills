/**
 * What the page that reads a car says about a report of obd2-mcp. No page and no network, so tests/obd2-reader.test.js runs it in Node.
 * `t` holds the words of one language: "script" in _data/obd2_reader.yml.
 */

export const fill = (text, values) => text.replace(/NUMBER|ALL|PART|LIST|TIME|NAME/g, name => values[name]);
export const stepText = (t, number, all, part) => fill(t.step, { NUMBER: number, ALL: all, PART: part });
/** Those of the codes that are in `ranges`, such as "P0008 P0016-P0019". */
export const codesIn = (codes, ranges) => codes.filter(code => ranges.split(' ').some(part => { const [from, to = from] = part.split('-'); return from <= code && code <= to; }));

/**
 * The sentence that has to stand above every value when something is missing, or nothing. `parts` says what became of each part of the report,
 * as obd2-mcp counts them (its partsOf), because the report has the same number in it. Each part says itself whether the connection broke.
 */
export function gapText(report, parts, t) {
  const failed = parts.includes('failed'), broke = Object.values(report.sections).some(({ data }) => data.reason === 'lost');
  if (!failed && !broke) return '';
  return [broke && t.broke, failed ? fill(t.missing, { NUMBER: parts.filter(part => part === 'read').length, ALL: parts.length }) : t.missing_values].filter(Boolean).join(t.space);
}

/** A value that was read just now, or undefined. Nought is a value, too. */
function live({ sections }, name) {
  const { is_error, data } = sections.read_live_data ?? { is_error: true }, value = is_error ? undefined : data.live_data?.[name]?.value;
  return typeof value === 'number' ? value : undefined;
}

/** `us`: in miles per hour, as the report beside it. A car that moves is never at nought. */
const moved = (speed, t, us) => (speed > 0 ? fill(us ? t.moving_us : t.moving, { NUMBER: us ? Math.max(1, Math.round(speed / 1.609344)) : speed }) : '');
/** Whoever reads the car while driving has to see this before anything else. */
export const movingText = (report, t, us = false) => moved(live(report, 'vehicle_speed'), t, us);
/** The same for a check. Its result says how many values were read, but not which speed: that stands in the recording, behind the request 010D. */
export const movingIn = (lines, t) => moved(Math.max(...lines.flatMap((line, i) => (/ > 010D/.test(lines[i - 1]) ? [...line.matchAll(/41 ?0D ?([\dA-F]{2})/gi)].map(([, speed]) => parseInt(speed, 16)) : []))), t);

/**
 * What the owner of a real car can compare with the dashboard, because the adapter may be in another car. The question is about the time of
 * the reading: the page has just said to switch the car off. While the engine is off, the dashboard shows the warning light lit as a test of
 * the lamp, so then the light is nothing to compare. Undefined without an engine speed.
 */
export function fitsText(report, t) {
  const rpm = live(report, 'rpm'), { light, three: [{ main }] } = plainWords(report, t);
  if (rpm === undefined) return undefined;
  return { main: t.fits, more: [rpm && light !== 'unknown' && main, rpm ? fill(t.engine_runs, { NUMBER: Math.round(rpm / 50) * 50 }) : t.engine_off, t.fits_not].filter(Boolean).join(t.space) };
}

/**
 * What stands above the report, in plain words: the warning light, the codes with their number, and what this reading cannot show. Each of the
 * three has a main statement and what belongs to it. A list that the car did not give, or not to its end, is never "none". `repaired`: the result
 * from before a repair stands above them, so nobody has to find out why the codes were cleared.
 */
export function plainWords(report, t, repaired = false) {
  const { sections } = report, [codes, stay, tests] = ['read_dtcs', 'read_permanent_dtcs', 'read_readiness'].map(name => sections[name] ?? { is_error: true, data: {} });
  const said = ({ is_error, data }, key) => (is_error ? undefined : data[key]);
  const light = [said(codes, 'mil_on'), said(tests, 'mil_on')].find(on => typeof on === 'boolean');
  // With several control modules, each one has its own list, also when the answer of another one could not be used.
  const lists = [codes.data, ...(codes.data.modules ?? [])], whole = key => !codes.is_error && lists.every(from => Array.isArray(from[key]));
  const named = (...keys) => [...new Set(lists.flatMap(from => keys.flatMap(key => from[key] ?? [])))];
  const stored = named('stored_dtcs', 'stored_dtcs_incomplete'), once = named('pending_dtcs').filter(code => !stored.includes(code));
  const kept = (said(stay, 'permanent_dtcs') ?? []).filter(code => !stored.includes(code) && !once.includes(code));
  const about = (text, found) => fill(text, { NUMBER: found.length, LIST: found.join(t.comma) }), sure = whole('stored_dtcs');
  const main = !stored.length ? (sure ? t.codes_none : t.codes_unknown) : about(!sure ? t.codes_some : stored.length === 1 ? t.codes_one : t.codes_many, stored);
  const count = stored.length + once.length + kept.length;
  // Only a list that was read and is empty is a sign that somebody has cleared the codes. Self-tests that have not run since are the other one.
  const cleared = kept.length > 0 && kept.length === count && sure, open = Object.entries(said(tests, 'readiness_monitors') ?? {}).filter(([, state]) => state === 'incomplete');
  // Nought only if every list of codes says so. Then self-tests that have not run are the only sign that there may be more: a new battery, or codes
  // that somebody has cleared. The one of the fuel vapor alone says nothing, because on some cars it hardly ever finishes.
  const none = !count && sure && whole('pending_dtcs') && !stay.is_error, notDone = none && light === false && open.some(([name]) => name !== 'evaporative_system');
  return {
    light: light === undefined ? 'unknown' : light ? 'on' : 'off',
    count: count || none ? String(count) : '?',
    codes: [...stored, ...once, ...kept],
    stored, sure, // the stored ones, and whether all of them were read
    // For an inspection every unfinished one counts, that of the fuel vapor, too.
    // A car that reports none of them has not finished any.
    soon: Object.values(said(tests, 'readiness_monitors') ?? {}).some(state => state !== 'not_supported') ? (open.length > 1 ? about(t.soon_open, open) : open.length ? t.soon_one : t.soon_done) : t.soon_unknown,
    three: [
      { main: [light === undefined ? t.light_unknown : light ? t.light_on : t.light_off], more: [light === false && live(report, 'rpm') === 0 && t.light_test] },
      { main: [main, once.length && about(t.codes_once, once), kept.length && about(t.codes_stay, kept), notDone && about(t.tests_not_done, open)],
        more: cleared ? [!repaired && t.why_stay, open.length && about(t.tests_open, open)] : [count && t.code_is, notDone && !repaired && t.tests_not_done_why] },
      stored.length || !sure ? { main: [t.engine_only], more: [t.not_seen, t.no_proof] } : { main: [t.no_proof], more: [t.engine_only, t.not_seen, t.ask] },
    ].map(({ main, more }) => ({ main: main.filter(Boolean).join(t.space), more: more.filter(Boolean).join(t.space) })),
  };
}

/**
 * What has become of the codes from before a repair: [{ sign, main, more, fact }], the most urgent first. `compared` is what compareReports of
 * obd2-mcp says, `now` the plain words about the new reading. A code that is gone is never called repaired: the codes are cleared after a repair, so
 * it is gone in any case. Only when the car has looked at that part again is that a good sign. `main` is the answer, and some read only that.
 * `more` is what to do now, for the owner alone, and `fact` the reason, for the workshop, too. `ask`: the codes of faults that are a reason not to
 * drive, or that nobody feels. `past`: nobody has read the car just now.
 */
export function sinceText({ different_car: other, codes, driven, codes_cleared_between: cleared, ...lists }, now, t, { us = false, ask = '', past = false } = {}) {
  const say = t.since_said, named = some => some.map(({ code }) => code), risky = some => codesIn(some, ask).length > 0;
  const listed = which => ['stored_dtcs', 'pending_dtcs', 'permanent_dtcs'].flatMap(name => lists[name][which] ?? []);
  if (other) return [{ sign: '?', main: say.other_car, more: [risky([...listed('earlier'), ...now.codes]) && say.ask_first, say.other_car_more].filter(Boolean).join(t.space), fact: '' }];
  const { km, more_km: left, since, enough } = driven, distance = (km, round) => fill(us ? t.miles : t.km, { NUMBER: round(us ? km / 1.609344 : km).toLocaleString('en') });
  const far = km !== null && fill(since === 'clear' ? say.since_clear : say.since_earlier, { NUMBER: distance(km, Math.round) }), soFar = far && fill(say.so_far, { NUMBER: far });
  const of = state => codes.filter(one => one.state === state), open = why => codes.filter(one => one.why === why), stays = codes.filter(one => one.now === 'permanent');
  const tests = (text, some, state) => { const names = new Set(some.filter(({ self_test: test }) => test?.state === state).map(({ self_test: test }) => t.since_tests[test.monitor])); return names.size > 0 && fill(text, { PART: [...names].join(t.comma) }); };
  // Codes that are there now and were not before, or that the reading from before could not show.
  const others = now.codes.filter(code => !named(codes).includes(code)), added = listed('new');
  const there = now.codes.filter(code => !named(stays).includes(code)), lit = now.light === 'on' && !now.stored.length;
  // Nobody is sent out to drive while the light is on, a code is there or the codes were not read, or after a fault that nobody feels, as long as the
  // car has not looked at it again.
  const phone = risky([...named(codes.filter(({ state }) => state !== 'quiet' && state !== 'confirmed')), ...others]), calm = now.light === 'off' && now.sure && !there.length && !past;
  const next = (...advice) => (phone ? [say.ask_first] : calm ? advice : []), drive = [say.drive, say.watch], normal = cleared === false ? say.uncleared : say.normal;
  const line = (sign, some, main, more = [], fact = []) => (some.length ? [{ sign, main: fill(main, { LIST: some.join(t.comma) }), more, fact }] : []);
  const good = (some, fact) => (lit ? line('?', named(some), say.gone_lit) : line('lamp', named(some), say.good, [say.good_more], [fact(some)]));
  const found = [
    ...(lit ? [{ sign: '!', main: say.lit, more: [say.lit_more], fact: [] }] : []),
    ...line('!', named(of('again')), cleared ? say.back : say.still, [cleared ? say.back_more : say.still_more], [cleared && say.back_fact]),
    ...line('+', others.filter(code => added.includes(code)), say.new, [say.new_more]),
    ...line('+', others.filter(code => !added.includes(code)), say.there, [say.new_more]),
    ...line('?', named(of('unknown')), say.unknown, [say.unknown_more], [say.unknown_fact]),
    ...line('?', named(stays), say.stays, next(...(enough ? [say.stays_long] : drive)), [say.stays_fact, tests(say.stays_test, stays, 'incomplete'), soFar]),
    ...line('?', named(open('same_kind')), say.open, [], [fill(say.same_kind, { LIST: [...new Set(open('same_kind').flatMap(one => one.same_kind))].join(t.comma) })]),
    ...line('?', named(open('test')), say.open, next(...(enough ? [say.long_test] : left === null ? [...drive, say.long_test] : drive)), [normal, tests(say.test, open('test'), 'incomplete'), soFar]),
    ...line('?', named(open('driving')), say.open, next(...(left === null ? [say.uncounted, say.watch] : left ? [fill(say.drive_more, { NUMBER: distance(left, km => Math.ceil(km / 10) * 10) }), say.watch] : drive)),
      [normal, left === null ? say.uncounted_fact : fill(say.driving, { NUMBER: distance(km + left, km => Math.round(km / 10) * 10) }), soFar]),
    ...line('?', named(open('unclear')), say.open, [say.unclear_more], [say.unclear]),
    ...line('?', named(open('soot')), say.open, [say.soot_more], [say.soot]),
    ...good(of('confirmed'), () => say.confirmed),
    ...good(of('quiet').filter(one => one.self_test), some => tests(say.tested, some, 'complete')),
    ...good(of('quiet').filter(one => !one.self_test), () => fill(say.driven, { NUMBER: far })),
  ];
  if (phone) found[0].more = [say.ask_first, ...found[0].more]; // first of all, whatever else was found
  const told = new Set(), once = sentences => sentences.filter(sentence => sentence && !told.has(sentence) && told.add(sentence)).join(t.space); // what two lines have in common
  return found.map(({ sign, main, more, fact }) => ({ sign, main, more: once(more), fact: once(fact) }));
}
/** The two readings side by side, as obd2-mcp writes them, without the title and the last line: that stands below the report already. */
export const sideBySide = text => text.slice(text.indexOf('## '), text.lastIndexOf('\n---')).trim();
/** The same as lines, "name: before → now", for a mail or a file: there, a table of Markdown is hard to read. */
const inLines = (text, t) => cut(`# \n${text}`).parts.map(({ title, lines }) =>
  [title, ...blocks(lines).flatMap(({ table }) => (table ? table.rows.map(([name, was, is]) => `- ${name}${t.colon}${was} → ${is}`) : []))].join('\n')).join('\n\n').replaceAll('**', '');

/** What the button copies: the marks first, then a question for an AI, then the report as it is. `since`: { title, lines, both } after a repair. */
export function textForAI(text, t, { mark, gap, since }) {
  const before = since ? [sinceLines(since, t), since.both, '----'] : [];
  return [[mark, gap].filter(Boolean).join('\n'), t.question, since && t.question_after, mark && t.question_practice, '----', ...before, text.trim()].filter(Boolean).join('\n\n') + '\n';
}
const sinceLines = ({ title, lines }, t) => [title, ...lines.map(({ main, fact }) => `- ${[main, fact].filter(Boolean).join(t.space)}`)].join('\n');

/**
 * What a workshop, the family or a file gets: first the mark of a practice car or the time of the reading, then what is missing, after a repair what
 * has become of the codes, the three statements, both readings side by side, the report as it is, and where it was read. The question for an AI
 * and the advice to the owner stay on the screen.
 */
export function textToPass(text, t, { first, gap, three, address, since }) {
  const said = three.map(({ main, more }) => `- ${[main, more].filter(Boolean).join(t.space)}`).join('\n');
  return [[...first, gap].filter(Boolean).join('\n'), since && sinceLines(since, t), said, since && inLines(since.both, t), text.trim(), t.made_with + t.space + address].filter(Boolean).join('\n\n') + '\n';
}
/** Letters, digits and hyphens only: what it is, and when it was read. Nothing about the car. */
export function fileName(what, at) {
  const day = new Date(at), [month, date, hours, minutes] = [day.getMonth() + 1, day.getDate(), day.getHours(), day.getMinutes()].map(number => String(number).padStart(2, '0'));
  return `car-${what}-${day.getFullYear()}-${month}-${date}-${hours}${minutes}`;
}
/** Older editors of Windows take Japanese without the mark at the beginning for another encoding, and show lines without \r as a single one. */
export const forFile = text => '\ufeff' + text.replaceAll('\n', '\r\n');

/** What obd2-mcp says to the owner: the first sentence is what was found, the rest is what to do now. */
export function firstSentence(text) {
  const [, main = text, more = ''] = /^(.+?(?:。|\.(?= )))\s*(.*)$/s.exec(text) ?? [];
  return { main, more };
}

/**
 * Which part a check could not read although the car answers; the sentence of obd2-mcp only says "the same part". A check asks for more than the
 * report of the car holds. `enough`: only that is missing, so the car can be read, and nobody has to look for another adapter.
 */
export function lackingText(steps, t) {
  const [, listed, ...rest] = steps, failed = rest.filter(({ error }) => error).map(({ name }) => name), needed = failed.filter(name => name in t.parts);
  if (!failed.length || ![listed, ...rest].some(({ read }) => read)) return { text: '', enough: false };
  const enough = !needed.length, text = fill(t.lacking, { LIST: (enough ? failed : needed).map(name => t.checks[name]).join(t.comma) });
  return { text: enough ? text + t.space + t.lacking_extra : text, enough };
}

// The form for reports on real cars (hardware-report.yml of obd2-mcp) takes only its own words for these three, or its field stays empty.
// tests/obd2-reader.test.js compares them with a copy of the form.
const PARTLY = 'Partly worked: adapter connected, some readings failed / 一部動いた：アダプタには接続できたが一部取得できない';
const CHOICES = {
  result: { works: 'Worked: codes and live data were read / 動いた：コードとライブデータを取得できた', partly: PARTLY, adapter_lacks_commands: PARTLY,
    car_silent: 'Adapter connected, vehicle did not respond / アダプタには接続できたが車両が応答しない', no_adapter: 'Could not connect to the adapter / アダプタに接続できない' },
  install: 'In the browser / ブラウザーで',
  connection: { usb: 'USB (serial)', classic: 'Bluetooth classic (serial port) / クラシックBluetooth（シリアル）', le: 'Bluetooth LE only (ble:, experimental) / Bluetooth LE専用（ble:、実験的）' },
};
/**
 * What the page can fill in there: a list of [field, value]. It leaves out what it does not know, and the form asks the owner for that. `device`
 * is what the browser says about a serial port (a number for the chip of a USB cable, or that it is Bluetooth), or { le: true }.
 */
export function formFields(found, adapter, { version, system, device: { usbVendorId, usbProductId = 0, bluetoothServiceClassId, le } }) {
  const usb = usbVendorId !== undefined, chip = usb && `USB ${[usbVendorId, usbProductId].map(id => id.toString(16).toUpperCase().padStart(4, '0')).join(':')}`;
  return Object.entries({
    result: CHOICES.result[found], version, install: CHOICES.install, os: system,
    connection: le ? CHOICES.connection.le : bluetoothServiceClassId !== undefined ? CHOICES.connection.classic : usb && CHOICES.connection.usb,
    adapter: [adapter, chip].filter(Boolean).join(', '),
  }).filter(([, value]) => value);
}
/**
 * The address of the form with these fields and the table in it. GitHub takes about 8,000 characters (from memory). Whoever is not signed in
 * comes by way of another address that holds this one, with every special character written out once more, so that length counts. When it is
 * too long, the table stays here (`whole` is false), and the owner copies it. After a reading there is no table.
 */
export function formAddress(form, fields, table, most = 8000) {
  const few = new URL(form);
  for (const [field, value] of fields) few.searchParams.set(field, value);
  const all = new URL(few);
  if (table) all.searchParams.set('check', table);
  const whole = encodeURIComponent(all.href).length <= most;
  return { address: (whole ? all : few).href, whole };
}
/**
 * The table for the form, without the line that says where to paste it. An error quotes the answer that could not be used. When that is one with
 * trouble codes, they can be read from it, but the page says that they are not sent. So from the row of the codes on, where such an answer can
 * also arrive late, its digits are left out. The request in quotes, a refusal (7F...) and a time hold no code.
 */
export const tableOf = (text, form) => text.split('\n').filter(line => !line.includes(form)).join('\n').trim()
  .replace(/^(\| (?!Adapter|Supported|Live)[^|]+\| )(failed: .*)$/gm, (_, step, error) => step + error.replace(/"[^"]*"|\b(?!7F)[\dA-F]{2}(?: ?[\dA-F]){2,}\b(?! ms)/gi, part => (/^"|^\D+$/.test(part) ? part : '...')));
/** The system and the browser with its first number, as far as the browser says so by itself. No model of a phone. */
export function systemOf({ platform, brands = [] } = {}) {
  const real = brands.filter(({ brand }) => !/not.{0,3}a.{0,3}brand/i.test(brand)), { brand, version } = real.find(({ brand }) => brand !== 'Chromium') ?? real[0] ?? {};
  return [platform, brand && `${brand} ${version}`].filter(Boolean).join(', ');
}

/** The report text, cut at its headings. Every line is in one of the three: above the first heading, in a part, below the line at the end. */
export function cut(text) {
  const above = [], parts = [], below = [];
  let into = above;
  for (const line of text.split('\n')) {
    if (line.startsWith('## ')) parts.push({ title: line.slice(3), lines: into = [] });
    else if (line === '---') into = below;
    else if (line.trim()) into.push(line);
  }
  return { title: above[0].replace(/^# /, ''), above: above.slice(1), parts, below };
}

/** The lines of a part as paragraphs, lists and tables: all that renderReport of obd2-mcp writes. */
export function blocks(lines) {
  const found = [];
  let list, table;
  for (const line of lines) {
    const [, indent, item] = /^(\s*)- (.*)$/.exec(line) ?? [];
    const row = line.startsWith('|') && line.slice(1, -1).split('|').map(cell => cell.trim());
    if (item === undefined) list = null;
    if (!row) table = null;
    if (item !== undefined && indent && list) list.at(-1).items.push({ text: item, items: [] });
    else if (item !== undefined) {
      if (!list) found.push({ list: list = [] });
      list.push({ text: item, items: [] });
    } else if (row && !table) found.push({ table: table = { head: row, rows: [] } });
    else if (row) { if (!/^[|-]+$/.test(line)) table.rows.push(row); }
    else found.push({ text: line.replace(/^> /, '') });
  }
  return found;
}
