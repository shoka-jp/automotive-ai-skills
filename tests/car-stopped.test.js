// What to do when a car does not go on or is stuck in snow: the page, the skills, the garage prompt and the question for an AI say the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('the Python tests of the page and of the rules for snow and for the calls pass', t => {
  const run = python => spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_car_stopped.py'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  const result = ['python3', 'python'].map(run).find(r => !r.error);
  if (!result) return t.skip('Python is not installed');
  assert.equal(result.status, 0, result.stderr);
});
