/**
 * What the page that reads a car says about a report of obd2-mcp. No page and no network, so tests/obd2-reader.test.js runs it in Node.
 * `t` holds the words of one language: "script" in _data/obd2_reader.yml.
 */

// What the errors of obd2-mcp say when the adapter has stopped answering. A car that has no such value sounds different ("No data").
const LOST = /connection (?:is unusable|closed)|Timeout waiting|Bluetooth LE adapter/i;

/** Every error text in a part of the report, however deep it stands. */
function* errorsIn(value, name = '') {
  if (typeof value === 'string') { if (name.includes('error')) yield value; }
  else if (value) for (const [key, inner] of Object.entries(value)) yield* errorsIn(inner, name.includes('error') ? name : key);
}

/**
 * What became of each part of the report: "read", "failed", or "silent", because many cars never answer for permanent codes or a freeze
 * frame. The report of obd2-mcp counts in the same way (partsOf in its report-text.ts): two numbers on one screen have to agree.
 */
export function partsOf({ sections }) {
  return Object.entries(sections).map(([name, { is_error, data }]) => {
    if (is_error) return 'failed';
    if (name === 'read_permanent_dtcs') return data.permanent_dtcs || data.modules ? 'read' : 'silent';
    if (name === 'read_freeze_frame') return data.freeze_frame || String(data.note).startsWith('No freeze frame stored') ? 'read' : 'silent';
    if (name === 'read_live_data') return Object.values(data.live_data ?? {}).some(sensor => 'value' in sensor) ? 'read' : 'failed';
    return 'read';
  });
}

const fill = (text, values) => text.replace(/NUMBER|ALL|PART|LIST/g, name => values[name]);
export const stepText = (t, number, all, name) => fill(t.step, { NUMBER: number, ALL: all, PART: t.parts[name] });

/** The sentence that has to stand above every value when something is missing, or nothing. */
export function gapText(report, t) {
  const parts = partsOf(report), failed = parts.includes('failed'), broke = [...errorsIn(report.sections)].some(text => LOST.test(text));
  if (!failed && !broke) return '';
  return [broke && t.broke, failed ? fill(t.missing, { NUMBER: parts.filter(part => part === 'read').length, ALL: parts.length }) : t.missing_values].filter(Boolean).join(t.space);
}

/**
 * What stands above the report, in plain words: the warning light, the codes with their number, and what this reading cannot show. Each of the
 * three has a main statement and what belongs to it. A list that the car did not give, or not to its end, is never "none".
 */
export function plainWords({ sections }, t) {
  const [codes, stay, tests] = ['read_dtcs', 'read_permanent_dtcs', 'read_readiness'].map(name => sections[name] ?? { is_error: true, data: {} });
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
  return {
    light: light === undefined ? 'unknown' : light ? 'on' : 'off',
    // Nought only if every list of codes says so.
    count: count || (sure && whole('pending_dtcs') && !stay.is_error) ? String(count) : '?',
    three: [
      { main: [light === undefined ? t.light_unknown : light ? t.light_on : t.light_off], more: [] },
      { main: [main, once.length && about(t.codes_once, once), kept.length && about(t.codes_stay, kept)], more: [stored.length || once.length ? t.code_is : kept.length && t.why_stay] },
      stored.length || !sure ? { main: [t.engine_only], more: [t.not_seen, t.no_proof] } : { main: [t.no_proof], more: [t.engine_only, t.not_seen] },
    ].map(({ main, more }) => ({ main: main.filter(Boolean).join(t.space), more: more.filter(Boolean).join(t.space) })),
  };
}

/** What the button copies: the marks first, then a question for an AI, then the report as it is. */
export function textForAI(text, t, { mark, gap }) {
  return [[mark, gap].filter(Boolean).join('\n'), t.question, mark && t.question_practice, '----', text.trim()].filter(Boolean).join('\n\n') + '\n';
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
