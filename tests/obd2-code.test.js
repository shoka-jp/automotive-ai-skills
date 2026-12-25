// The code that reads a car on tools/obd2-reader*.html is an unchanged copy from obd2-mcp, made by scripts/copy_obd2_mcp.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url), copied = JSON.parse(readFileSync(new URL('_data/obd2_mcp.json', root), 'utf8'));
const folder = new URL(`assets/obd2-mcp/${copied.folder}/`, root), names = Object.keys(copied.files), code = names.filter(name => name.endsWith('.js'));
const read = name => readFileSync(new URL(name, folder), 'utf8');
const { MockTransport, MOCK_SCENARIOS, readCar, renderReport, VERSION } = await import(new URL('browser.js', folder));

test('the copy is whole, nobody has changed it, and its licence is with it', () => {
  assert.deepEqual(readdirSync(new URL('assets/obd2-mcp/', root)), [copied.folder], 'no older copy is left');
  assert.equal(copied.folder, `${copied.version}-${copied.commit.slice(0, 7)}`);
  assert.match(copied.commit, /^[0-9a-f]{40}$/);
  assert.deepEqual(readdirSync(folder).sort(), [...names].sort());
  for (const name of names) assert.equal(createHash('sha256').update(readFileSync(new URL(name, folder))).digest('hex'), copied.files[name], `${name}: run scripts/copy_obd2_mcp.py again instead of editing it`);
  assert.match(read('LICENSE.txt'), /^MIT License\s+Copyright \(c\) \d{4} \S/);
  assert.equal(VERSION, copied.version, 'the version below each report');
});
test('a page can load every file, and nothing in them can send anything', () => {
  for (const name of code) {
    const text = read(name), imports = [...text.matchAll(/(?:^|\n)\s*(?:import|export)\s(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']|\bimport\(\s*([^)]*)\)/g)].map(found => found[1] ?? found[2]);
    for (const other of imports) assert.ok(other.startsWith('./') && code.includes(other.slice(2)), `${name} imports ${other}`);
    const lines = text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(lines, /\bprocess\.|\bBuffer\.|\brequire\(/, `${name} needs Node.js`);
    assert.doesNotMatch(lines, /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|importScripts|(?:local|session)Storage|indexedDB/, name);
  }
});
test('all practice cars can be read; nothing is cleared, and no chassis number is asked for or shown', async () => {
  assert.ok(MOCK_SCENARIOS.length >= 8);
  for (const scenario of MOCK_SCENARIOS) {
    const sent = [], own = new MockTransport(scenario), { sendRaw } = own;
    own.sendRaw = command => { sent.push(command); return sendRaw.call(own, command); };
    const { report } = await readCar(own, { mock: true });
    assert.equal(report?.simulated, true, scenario);
    assert.deepEqual(Object.values(report.sections).map(part => part.is_error), [false, false, false, false, false], scenario);
    // Settings of the adapter and the requests that only read: values (01), the freeze frame (02) and the three lists of codes. 04 clears
    // the codes, 08 moves parts of the car, and 0902 asks for the chassis number.
    for (const command of sent) assert.match(command, /^(?:AT[A-Z0-9@ ]+|01[0-9A-F]{2}|02[0-9A-F]{4}|03|07|0A)\d?$/, `${scenario}: ${command}`);
    assert.ok(['0101', '03', '07', '0A', '020200'].every(command => sent.some(own => own.startsWith(command))), sent.join());
    for (const lang of ['en', 'ja']) assert.doesNotMatch(renderReport(report, lang), /\b[A-HJ-NPR-Z0-9]{17}\b/, scenario);
  }
});
test('the script that renews the copy', () => {
  const run = python => spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_copy_obd2_mcp.py'], { cwd: root, encoding: 'utf8' });
  const result = ['python3', 'python'].map(run).find(r => !r.error);
  assert.equal(result.status, 0, result.stderr);
});
