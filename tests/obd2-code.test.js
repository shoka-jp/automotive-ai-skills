// The code that reads a car on tools/obd2-reader*.html is an unchanged copy from obd2-mcp, made by scripts/copy_obd2_mcp.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url), copied = JSON.parse(readFileSync(new URL('_data/obd2_mcp.json', root), 'utf8'));
const folder = new URL(`assets/obd2-mcp/${copied.folder}/`, root), names = Object.keys(copied.files), code = names.filter(name => name.endsWith('.js'));
const read = name => readFileSync(new URL(name, folder), 'utf8');
const { checkCar, MockTransport, MOCK_SCENARIOS, probeSerial, readCar, Recording, renderCheck, renderReport, verdict, VERSION, WebBluetoothTransport, WebSerialTransport } = await import(new URL('browser.js', folder));
const fixture = name => new URL(`tests/fixtures/obd2/${name}`, root), { FakeBluetoothDevice, FakeSerialPort } = await import(fixture('web-fakes.mjs'));

test('the copy is whole, nobody has changed it, and its licence is with it', () => {
  assert.deepEqual(readdirSync(new URL('assets/obd2-mcp/', root)), [copied.folder], 'no older copy is left');
  assert.equal(copied.folder, `${copied.version}-${copied.commit.slice(0, 7)}`);
  assert.match(copied.commit, /^[0-9a-f]{40}$/);
  assert.deepEqual(readdirSync(folder).sort(), [...names].sort());
  for (const name of names) assert.equal(createHash('sha256').update(readFileSync(new URL(name, folder))).digest('hex'), copied.files[name], `${name}: run scripts/copy_obd2_mcp.py again instead of editing it`);
  assert.match(read('LICENSE.txt'), /^MIT License\s+Copyright \(c\) \d{4} \S/);
  assert.equal(VERSION, copied.version, 'the version below each report');
  for (const [name, file] of [['fakes', 'web-fakes.mjs'], ['form', 'hardware-report.yml']]) assert.equal(createHash('sha256').update(readFileSync(fixture(file))).digest('hex'), copied[name], `${file} is a copy, too`);
});
test('a page can load every file, and nothing in them can send anything', () => {
  for (const name of code) {
    const text = read(name), imports = [...text.matchAll(/(?:^|\n)\s*(?:import|export)\s(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']|\bimport\(\s*([^)]*)\)/g)].map(found => found[1] ?? found[2]);
    for (const other of imports) assert.ok(other.startsWith('./') && code.includes(other.slice(2)), `${name} imports ${other}`);
    const lines = text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(lines, /\bprocess\.|\bBuffer\.|\brequire\(/, `${name} needs Node.js`);
    assert.doesNotMatch(lines, /\(\?<[=!]/, `${name}: Safari before iOS 16.4 cannot read a lookbehind, and then the page has no function at all`);
    assert.doesNotMatch(lines, /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|importScripts|(?:local|session)Storage|indexedDB/, name);
  }
});
// Settings of the adapter and the requests that only read: values (01), the freeze frame (02) and the three lists of codes. 04 clears the
// codes, 08 moves parts of the car, and 0902 asks for the chassis number.
const HARMLESS = /^(?:AT[A-Z0-9@ ]+|01[0-9A-F]{2}|02[0-9A-F]{4}|03|07|0A)\d?$/;
test('all practice cars can be read; nothing is cleared, and no chassis number is asked for or shown', async () => {
  assert.ok(MOCK_SCENARIOS.length >= 8);
  for (const scenario of MOCK_SCENARIOS) {
    const sent = [], own = new MockTransport(scenario), { sendRaw } = own;
    own.sendRaw = command => { sent.push(command); return sendRaw.call(own, command); };
    const { report } = await readCar(own, { mock: true });
    assert.equal(report?.simulated, true, scenario);
    assert.deepEqual(Object.values(report.sections).map(part => part.is_error), [false, false, false, false, false], scenario);
    for (const command of sent) assert.match(command, HARMLESS, `${scenario}: ${command}`);
    assert.ok(['0101', '03', '07', '0A', '020200'].every(command => sent.some(own => own.startsWith(command))), sent.join());
    for (const lang of ['en', 'ja']) assert.doesNotMatch(renderReport(report, lang), /\b[A-HJ-NPR-Z0-9]{17}\b/, scenario);
  }
});
test('through a made-up adapter, too: only the adapter is asked who it is, and the car is only read', async () => {
  const car = new MockTransport('catalyst'), port = new FakeSerialPort({ answer: command => car.sendRaw(command), piece: 7 });
  const found = await probeSerial(port);
  assert.deepEqual([found.baudRate, [...new Set(port.sent)]], [38400, ['ATZ']]);
  const { report } = await readCar(new WebSerialTransport(port, found.baudRate));
  assert.deepEqual([report.simulated, port.state], [false, 'closed'], 'the report of a real car is not marked as practice, and the adapter is free again');
  // The same car by Bluetooth LE, in pieces of 20 characters, and after a first connection that failed.
  const device = new FakeBluetoothDevice({ answer: command => car.sendRaw(command), fails: 1 }), { report: same } = await readCar(new WebBluetoothTransport(device));
  assert.deepEqual([same.simulated, Object.keys(same.sections), device.gatt.connected, device.connects], [false, Object.keys(report.sections), false, 2]);
  for (const command of [...port.sent, ...device.sent]) assert.match(command, HARMLESS);
});
test('the check reads a little more than a report, but clears nothing either, and says how many codes there are, not which', async () => {
  // Beside that: the control modules (09, not 0902) and the results of the self-tests (06).
  const reads = command => HARMLESS.test(command) || /^(?:06[0-9A-F]{2}|09(?!02)[0-9A-F]{2})\d?$/.test(command);
  for (const scenario of MOCK_SCENARIOS) for (const silent of [false, true]) {
    const car = new MockTransport(scenario), port = new FakeSerialPort({ answer: command => (silent && !command.startsWith('AT') ? 'NO DATA' : car.sendRaw(command)), piece: 7 });
    const recording = new Recording({ transport: new WebSerialTransport(port, 38400) }), result = await checkCar({ transport: recording });
    assert.equal(silent ? verdict(result) === 'car_silent' : ['works', 'partly'].includes(verdict(result)), true, `${scenario}: ${verdict(result)}`);
    for (const command of port.sent) assert.ok(reads(command), `${scenario}: ${command}`);
    assert.equal(port.state, 'closed');
    for (const text of [renderCheck(result), recording.lines.join('\n')]) assert.doesNotMatch(text, /\bP0\d{3}\b|\b[A-HJ-NPR-Z0-9]{17}\b/, scenario);
    assert.ok(recording.lines.some(line => / > 0100$/.test(line)), 'the recording has what was sent');
  }
});
test('the script that renews the copy', () => {
  const run = python => spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_copy_obd2_mcp.py'], { cwd: root, encoding: 'utf8' });
  const result = ['python3', 'python'].map(run).find(r => !r.error);
  assert.equal(result.status, 0, result.stderr);
});
