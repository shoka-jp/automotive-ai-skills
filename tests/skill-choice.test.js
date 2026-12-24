// The test with AI models of which skill an app opens (scripts/skill_choice.py): its key, its rooms and its marks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('the Python tests of the skill choice pass', t => {
  const run = python => spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_skill_choice.py'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  const result = ['python3', 'python'].map(run).find(r => !r.error);
  if (!result) return t.skip('Python is not installed');
  assert.equal(result.status, 0, result.stderr);
});
