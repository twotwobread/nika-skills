import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), '이력서 ; '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const out = join(dir, 'draft');
  mkdirSync(out);
  const input = join(dir, 'portrait.typ');
  writeFileSync(input, '#import "components.typ": *\n#heading');
  writeFileSync(join(dir, 'components.typ'), '#let heading = [Example]');
  writeFileSync(join(dir, 'typst'), `#!/usr/bin/env node
    const fs = require('node:fs');
    if (process.argv[2] !== 'compile' || process.env.FAIL) process.exit(1);
    if (fs.existsSync('components.typ')) process.exit(2);
    fs.writeFileSync(process.argv.at(-1), '%PDF-1.7\\n' + fs.readFileSync(process.argv.at(-2)));
  `, { mode: 0o700 });
  const run = (name, fail = '') => spawnSync(process.execPath,
    [fileURLToPath(new URL('../skills/career/scripts/render.mjs', import.meta.url)), input, out, name],
    { encoding: 'utf8', env: { ...process.env, PATH: dir + delimiter + process.env.PATH, FAIL: fail } });
  return { out, input, run };
}
test('inline components and create a matching PDF and independent source, never overwrite', t => {
  const { out, run } = fixture(t);
  const name = 'AI 플랫폼_v1.0';
  const result = run(name);
  assert.equal(result.status, 0, result.stderr);
  const src = '#let heading = [Example]\n#heading';
  assert.equal(readFileSync(join(out, name+'.typ'), 'utf8'), src);
  assert.equal(readFileSync(join(out, name+'.pdf'), 'utf8'), '%PDF-1.7\n'+src);
  assert.equal(run(name).status, 1);
  assert.equal(readFileSync(join(out, name+'.typ'), 'utf8'), src);
});
test('standalone source preserved, render failures, traversal and collisions leave no partial pair', t => {
  const { out, input, run } = fixture(t);
  writeFileSync(input, '경력');
  for (const [name, fail, code] of [['../escape', '', 'INVALID_INPUT'], ['draft','1','RENDER_FAILED']]) {
    const r = run(name, fail);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.deepEqual(JSON.parse(r.stderr), {error:code});
    assert.deepEqual(readdirSync(out), []);
  }
  writeFileSync(join(out,'draft.pdf'), 'old');
  assert.deepEqual(JSON.parse(run('draft').stderr), {error:'EEXIST'});
  assert.deepEqual(readdirSync(out), ['draft.pdf']);
  assert.equal(readFileSync(join(out,'draft.pdf'),'utf8'), 'old');
  assert.equal(run('resume_v1.1').status, 0);
  assert.equal(readFileSync(join(out,'resume_v1.1.typ'),'utf8'), '경력');
});
