import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const gate = fileURLToPath(new URL('../skills/verify/scripts/check.mjs', import.meta.url));
const plan = {target: 'build-B', required: ['install', 'retry']};
const install = {id: 'install', target: 'build-B', status: 'PASS', observed: 'CLI exited 0', evidence: 'install.log'};
const retry = {...install, id: 'retry', observed: 'one note after two runs', evidence: 'files.txt'};

async function check(t, results, expectedCode, expectedOutput, contract = plan) {
  const dir = await mkdtemp(join(tmpdir(), '검증 # '));
  t.after(() => rm(dir, {recursive: true, force: true}));
  const paths = [join(dir, 'plan.json'), join(dir, 'results.json')];
  await writeFile(paths[0], JSON.stringify(contract));
  await writeFile(paths[1], JSON.stringify(results));
  await writeFile(join(dir, 'install.log'), 'exit 0');
  await writeFile(join(dir, 'files.txt'), 'one note');
  await writeFile(join(dir, 'empty.log'), '');
  const run = spawnSync(process.execPath, [gate, ...paths], {cwd: tmpdir(), encoding: 'utf8'});
  assert.equal(run.status, expectedCode, run.stderr);
  if (expectedOutput) assert.deepEqual(JSON.parse(run.stdout), expectedOutput);
}

test('all required observations of the same build pass in any order', async t => {
  await check(t, [retry, install], 0, {ready: true, pending: []});
});

test('missing, blocked, unrun and failed checks remain visible, including exploratory failures', async t => {
  await check(t, [{...install, status:'BLOCKED', observed:'no runtime'},
    {...retry, id:'mobile', status:'NOT RUN', observed:'device unavailable'},
    {...retry, id:'extra', status:'FAIL', observed:'duplicate'}], 1,
    {ready:false, pending:[{id:'install', status:'BLOCKED'}, {id:'mobile', status:'NOT RUN'},
      {id:'extra', status:'FAIL'}, {id:'retry', status:'NOT RUN'}]});
});

test('reject stale, ambiguous or unsubstantiated results and empty plans', async t => {
  for (const bad of [{target:'build-A'}, {evidence:' '}, {observed:''}, {status:'OK'}, {id:null}]) {
    await check(t, [install, {...retry, ...bad}], 2);
  }
  await check(t, [install, retry, retry], 2);
  for (const required of [[], ['install', 'install'], ['']]) {
    await check(t, [install], 2, undefined, {...plan, required});
  }
});

test('a file reference must resolve to a non-empty regular file in the report directory', async t => {
  for (const evidence of ['missing.log', 'empty.log', '.', '../outside.log']) {
    await check(t, [install, {...retry, evidence}], 2);
  }
});

test('conflicting runs require evidence and stay pending without counting as a confirmed defect', async t => {
  const disputed = {...retry, status:'INCONCLUSIVE', observed:'first run lost the note, retry kept it'};
  await check(t, [install, disputed], 1, {ready:false, pending:[{id:'retry', status:'INCONCLUSIVE'}]});
  await check(t, [install, {...disputed, evidence:undefined}], 2);
});
