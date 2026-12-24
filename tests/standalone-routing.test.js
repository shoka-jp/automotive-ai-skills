import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, cp, readFile, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SITE = 'https://shoka-jp.github.io/automotive-ai-skills/';
const skills = ["used-car-inspector","vehicle-troubleshooting","vehicle-recall-checker","repair-estimate-reviewer","vehicle-maintenance-planner","used-car-listing-assistant"];
test('standalone copies provide a safe fallback without repository routing data', async () => {
  const root = await mkdtemp(join(tmpdir(), 'standalone-skills-'));
  try {
    for (const name of skills) {
      const dest = join(root, '.agents', 'skills', name);
      await cp(resolve('skills', name), dest, { recursive: true });
      await assert.rejects(access(resolve(dest, '../../docs/model-reference-routing.md')));
      for (const file of ['SKILL.md', 'README.md']) {
        const text = await readFile(join(dest, file), 'utf8');
        assert.match(text, /Standalone installation/);
        assert.ok(text.includes('https://shoka-jp.github.io/automotive-ai-skills/docs/model-reference-routing.html'));
        assert.match(text, /model-specific evidence is unavailable/);
        // Many AIs cannot open web pages, but the user can.
        assert.match(text, /for a car sold in Japan, give the user the links to the recalls by car and the makers' lookups to open themselves\./, `${name}/${file}`);
        // The pages an AI can read without a browser: the checklist page needs one.
        for (const page of ['cars/', 'docs/recall-lookups.html']) assert.ok(text.includes(`(${SITE}${page})`), `${name}/${file}: ${page}`);
      }
      const japanese = await readFile(join(dest, 'README.ja.md'), 'utf8');
      assert.match(japanese, /スキル単体で導入した場合/);
      assert.match(japanese, /車種別根拠が得られない/);
      assert.match(japanese, /利用者が自分で調べられるように、車種別のリコールとメーカーのリコール対象検索のリンクを渡します。/, `${name}/README.ja.md`);
      for (const page of ['cars/README.ja.html', 'docs/recall-lookups.ja.html']) assert.ok(japanese.includes(`(${SITE}${page})`), `${name}/README.ja.md: ${page}`);
      const spanish = await readFile(join(dest, 'README.es.md'), 'utf8');
      assert.match(spanish, /Instalación independiente/, `${name}/README.es.md`);
      assert.match(spanish, /no hay evidencia específica del modelo/);
      assert.match(spanish, /da al usuario los enlaces a las llamadas a revisión por coche y a las consultas de los fabricantes para que los abra\./, `${name}/README.es.md`);
      for (const page of ['cars/', 'docs/recall-lookups.es.html']) assert.ok(spanish.includes(`(${SITE}${page})`), `${name}/README.es.md: ${page}`);
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});
