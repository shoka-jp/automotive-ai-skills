/**
 * What the page that reads a car says about a report of obd2-mcp. No page and no network, so tests/obd2-reader.test.js runs it in Node.
 * `t` holds the words of one language: "script" in _data/obd2_reader.yml.
 */

export const fill = (text, values) => text.replace(/NUMBER|ALL|PART|LIST|TIME|NAME/g, name => values[name]);
export const stepText = (t, number, all, name) => fill(t.step, { NUMBER: number, ALL: all, PART: t.parts[name] });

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

/** Whoever reads the car while driving has to see this before anything else. */
export const movingText = (report, t) => (live(report, 'vehicle_speed') > 0 ? fill(t.moving, { NUMBER: live(report, 'vehicle_speed') }) : '');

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
 * three has a main statement and what belongs to it. A list that the car did not give, or not to its end, is never "none".
 */
export function plainWords(report, t) {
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
  const cleared = kept.length > 0 && kept.length === count && sure, open = Object.values(said(tests, 'readiness_monitors') ?? {}).filter(state => state === 'incomplete');
  return {
    light: light === undefined ? 'unknown' : light ? 'on' : 'off',
    // Nought only if every list of codes says so.
    count: count || (sure && whole('pending_dtcs') && !stay.is_error) ? String(count) : '?',
    three: [
      { main: [light === undefined ? t.light_unknown : light ? t.light_on : t.light_off], more: [light === false && live(report, 'rpm') === 0 && t.light_test] },
      { main: [main, once.length && about(t.codes_once, once), kept.length && about(t.codes_stay, kept)], more: cleared ? [t.why_stay, open.length && about(t.tests_open, open)] : [count && t.code_is] },
      stored.length || !sure ? { main: [t.engine_only], more: [t.not_seen, t.no_proof] } : { main: [t.no_proof], more: [t.engine_only, t.not_seen, t.ask] },
    ].map(({ main, more }) => ({ main: main.filter(Boolean).join(t.space), more: more.filter(Boolean).join(t.space) })),
  };
}

/** What the button copies: the marks first, then a question for an AI, then the report as it is. */
export function textForAI(text, t, { mark, gap }) {
  return [[mark, gap].filter(Boolean).join('\n'), t.question, mark && t.question_practice, '----', text.trim()].filter(Boolean).join('\n\n') + '\n';
}

/**
 * What a workshop, the family or a file gets: first the mark of a practice car or the time of the reading, then what is missing, the three
 * statements, the report as it is, and where it was read. The question for an AI and the advice to the owner stay on the screen.
 */
export function textToPass(text, t, { first, gap, three, address }) {
  const said = three.map(({ main, more }) => `- ${[main, more].filter(Boolean).join(t.space)}`).join('\n');
  return [[...first, gap].filter(Boolean).join('\n'), said, text.trim(), t.made_with + t.space + address].join('\n\n') + '\n';
}
/** Letters, digits and hyphens only: the time of the reading, and nothing about the car. */
export function fileName(at, practice) {
  const day = new Date(at), [month, date, hours, minutes] = [day.getMonth() + 1, day.getDate(), day.getHours(), day.getMinutes()].map(number => String(number).padStart(2, '0'));
  return `car-reading-${practice ? 'practice-' : ''}${day.getFullYear()}-${month}-${date}-${hours}${minutes}`;
}
/** Older editors of Windows take Japanese without the mark at the beginning for another encoding, and show lines without \r as a single one. */
export const forFile = text => '\ufeff' + text.replaceAll('\n', '\r\n');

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
