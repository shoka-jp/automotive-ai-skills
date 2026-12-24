// The script that makes the ZIP of each skill: what it writes, and what it must not write.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/package_skills.py', import.meta.url));
const skills = readdirSync(new URL('../skills/', import.meta.url)).filter(name => existsSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url)));

/** Runs the script in an empty folder; undefined without Python and PyYAML. */
function run(t, ...args) {
  const cwd = mkdtempSync(join(tmpdir(), 'package-skills-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const python = ['python3', 'python'].find(name => spawnSync(name, ['-c', 'import yaml']).status === 0);
  if (!python) return void t.skip('Python with PyYAML is not installed');
  const { status, stdout, stderr } = spawnSync(python, [script, ...args], { cwd, encoding: 'utf8' });
  return { status, stdout, stderr, files: readdirSync(cwd, { recursive: true }).map(name => name.replaceAll('\\', '/')).sort() };
}

test('one ZIP for each skill, in the folder that was asked for', t => {
  const result = run(t, 'out');
  if (!result) return;
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(result.files, ['out', ...skills.map(name => `out/${name}.zip`)].sort());
});
for (const [args, status, says] of [[['--help'], 0, /usage: /], [['--check'], 0, /^OK: \d+ skills/], [['--chekc'], 2, /unrecognized arguments: --chekc/]]) test(`${args.join(' ')} writes nothing`, t => {
  const result = run(t, ...args);
  if (!result) return;
  assert.equal(result.status, status, result.stdout + result.stderr);
  assert.match(result.stdout + result.stderr, says);
  assert.deepEqual(result.files, []);
});
