import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const tool = fileURLToPath(new URL('../skills/project-coordinator/scripts/check-cleanup.mjs', import.meta.url));
const sha = 'a'.repeat(40);
const target = { workspaceId: 'wks_example', cwd: '/tmp/repo with spaces', branch: 'feat/a', repo: 'owner/repo', base: 'main' };
const ok = {
  target,
  workspace: { ...target, isolation: 'worktree', head: sha, clean: true, workspaceRefs: 1, agents: 0, terminals: 0 },
  pr: { repo: target.repo, state: 'MERGED', baseRefName: 'main', headRefName: target.branch, headRefOid: sha, isCrossRepository: false },
  remoteHead: sha, otherOpenPRs: 0, mergeInBase: true, checksPassed: true,
  evidencePreserved: true, cleanupAuthorized: true, privateBranch: true, outsideTarget: true
};
function run(t, snapshot, status) {
  const dir = mkdtempSync(join(tmpdir(), 'cleanup test '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'input.json');
  writeFileSync(path, JSON.stringify(snapshot));
  const result = spawnSync(process.execPath, [tool, path], { encoding: 'utf8' });
  assert.equal(result.status, status, result.stdout + result.stderr);
  assert.equal(JSON.parse(result.stdout).ready, status === 0);
}

test('same repo merged change, with or without a remaining remote branch', t => {
  run(t, ok, 0);
  run(t, { ...ok, remoteHead: null }, 0);
});
test('block unsafe workspace, ownership, checks and live references', t => {
  for (const patch of [{ clean: false }, { cwd: '/other' }, { branch: 'main' }, { head: 'b'.repeat(40) },
    { workspaceRefs: 2 }, { agents: 1 }, { terminals: 1 }, { isolation: 'local' }, { workspaceId: 'wks_other' }]) {
    run(t, { ...ok, workspace: { ...ok.workspace, ...patch } }, 1);
  }
  for (const patch of [{ privateBranch: false }, { cleanupAuthorized: false }, { mergeInBase: false },
    { outsideTarget: false }, { evidencePreserved: false }, { otherOpenPRs: 1 }, { checksPassed: false },
    { remoteHead: 'b'.repeat(40) }]) run(t, { ...ok, ...patch }, 1);
  for (const patch of [{ state: 'OPEN' }, { isCrossRepository: true }, { baseRefName: 'other' },
    { repo: 'other/repo' }, { headRefName: 'other' }]) run(t, { ...ok, pr: { ...ok.pr, ...patch } }, 1);
});
test('missing remote lookup is not a deleted branch', t => {
  run(t, { ...ok, remoteHead: undefined }, 2);
  run(t, { ...ok, privateBranch: 'true' }, 2);
  run(t, { ...ok, remoteHead: 'unknown' }, 2);
  run(t, {}, 2);
});

test('inspect local worktree with spaces, missing unrelated path and another workspace reference', t => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'inspect ws ')));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  assert.equal(spawnSync('git', ['init', '-b', 'feat/demo', dir]).status, 0);
  assert.equal(spawnSync('git', ['-C', dir, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid',
    'commit', '--allow-empty', '-m', 'fixture']).status, 0);
  writeFileSync(join(dir, 'paseo'), `#!/usr/bin/env node
const cwd = process.env.WORK;
const key = process.argv[2];
console.log(JSON.stringify(key === 'workspace' ? [
  {workspaceId:'wks_target',cwd,isolation:'worktree'},
  {workspaceId:'wks_shared',cwd}, {workspaceId:'wks_missing',cwd:cwd+'/gone'}
] : key === 'ls' ? [{workspaceId:'wks_shared', name:'should not leak'}] : []));
`, { mode: 0o700 });
  const inspect = join(tool, '..', 'inspect-workspace.mjs');
  const env = { ...process.env, WORK: dir, PATH: dir + ':' + process.env.PATH };
  const read = id => spawnSync(process.execPath, [inspect, id], { encoding: 'utf8', env });
  const out = read('wks_target');
  assert.equal(out.status, 0, out.stderr);
  assert.ok(!out.stdout.includes('should not leak'));
  const info = JSON.parse(out.stdout);
  assert.equal(info.clean, false);
  assert.equal(info.workspaceRefs, 2);
  assert.equal(info.agents, 1);
  assert.equal(info.branch, 'feat/demo');
  assert.equal(read('wks_absent').status, 2);
});
