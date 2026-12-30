import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, symlinkSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = (name, args, input) => spawnSync(process.execPath,
  [fileURLToPath(new URL(`../skills/career/scripts/${name}.mjs`, import.meta.url)), ...args],
  { encoding: 'utf8', input });
function fixture(t) {
  const path = mkdtempSync(join(tmpdir(), '직무 ; '));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  const config = join(path, 'input.json');
  const files = { type: 'files', path, source: 'blog', scope: 'posts', extensions: ['.md'], originalsOnly: true };
  return { path, files, observe(data) {
    writeFileSync(config, JSON.stringify(data));
    return run('observe', [config]);
  } };
}
test('approved original files feed evidence, including changes without reading symlink targets', t => {
  const { path, files, observe } = fixture(t);
  const post = join(path, '한 글.md');
  writeFileSync(post, 'abc');
  writeFileSync(join(path, 'private.txt'), 'unrelated');
  symlinkSync(post, join(path, 'alias.md'));
  const first = observe([files]);
  assert.equal(first.status, 0, first.stderr);
  const item = { source: 'blog', id: 'posts/한 글.md', locator: 'posts/한 글.md', generated: false,
    revision: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' };
  assert.deepEqual(JSON.parse(first.stdout), [item]);
  const prev = join(path, 'previous.json');
  writeFileSync(prev, first.stdout);
  writeFileSync(post, 'edited');
  const before = readdirSync(path);
  const next = observe([files]);
  const result = run('evidence', ['--previous', prev], next.stdout);
  assert.equal(result.status, 0, result.stderr);
  const changes = JSON.parse(result.stdout).changed;
  assert.equal(changes.length, 1);
  assert.deepEqual(changes[0].previous, item);
  assert.notEqual(changes[0].current.revision, item.revision);
  assert.deepEqual(readdirSync(path), before);
});
test('only exact repository authors are emitted and no subject is exposed', t => {
  const { path, observe } = fixture(t);
  const git = (...args) => execFileSync('git', ['-C', path, ...args], {
    encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1',
      GIT_COMMITTER_NAME: 'Other', GIT_COMMITTER_EMAIL: 'other@example.invalid' }
  }).trim();
  git('init', '-q');
  const author = 'Test <owner@example.invalid>';
  for (const a of ['Test <other@example.invalid>', author]) git('commit', '-q', '--allow-empty', '--author', a, '-m', 'private');
  const sha = git('rev-parse', 'HEAD');
  const result = observe([{ type: 'git', scope: 'demo', path, authors: [author] }]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [{ source: 'git', kind: 'commit', author, id: 'demo/'+sha,
    locator: 'demo/'+sha, revision: sha, generated: false }]);
});
test('invalid source, missing path and duplicate scope fail without partial output', t => {
  const { files, observe } = fixture(t);
  for (const [sources, code] of [
    [[files, files], 'INVALID_SOURCE'], [[{ ...files, originalsOnly: false }], 'INVALID_SOURCE'],
    [[{ ...files, source: 'git' }], 'INVALID_SOURCE'], [[{ ...files, path: join(files.path, 'absent') }], 'ENOENT'],
    [[{ type: 'git', scope: 'empty', path: files.path, authors: [] }], 'INVALID_SOURCE']
  ]) {
    const r = observe(sources);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.deepEqual(JSON.parse(r.stderr), { error: { code } });
  }
});
