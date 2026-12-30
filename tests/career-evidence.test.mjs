import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../skills/career/scripts/evidence.mjs', import.meta.url));
const item = (id, extra = {}) => ({ source: 'drive', id, revision: 'r1', locator: `https://example.invalid/${id}`, generated: false, ...extra });
function run(t, input, previous, authors, args = []) {
  const dir = mkdtempSync(join(tmpdir(), 'career-evidence-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const files = {};
  for (const [flag, value] of [['previous', previous], ['authors', authors]]) {
    if (value !== undefined) {
      const path = join(dir, `${flag} ; synthetic.json`);
      files[path] = JSON.stringify(value);
      writeFileSync(path, files[path]);
      args = [...args, `--${flag}`, path];
    }
  }
  const before = readdirSync(dir);
  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd: dir, input: typeof input === 'string' ? input : JSON.stringify(input), encoding: 'utf8',
  });
  assert.deepEqual(readdirSync(dir), before);
  for (const [path, value] of Object.entries(files)) assert.equal(readFileSync(path, 'utf8'), value);
  return result;
}
function success(result) {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  return JSON.parse(result.stdout);
}
function failure(result, code) {
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.deepEqual(JSON.parse(result.stderr), { error: { code } });
}

test('신규·변경·동일과 미관측 유지, 반복 실행', t => {
  const old = item('changed');
  const changed = item('changed', { revision: 'r2' });
  const same = item('same');
  const unseen = item('unseen');
  const added = item('added');
  const input = [added, changed, same];
  const result = success(run(t, input, [old, same, unseen]));
  assert.deepEqual(result, {
    new: [added], changed: [{ previous: old, current: changed }], unchanged: [same],
    excluded: [], held: [], snapshot: [changed, same, unseen, added],
  });
  const retry = success(run(t, input, result.snapshot));
  assert.deepEqual(retry.new, []);
  assert.deepEqual(retry.changed, []);
  assert.deepEqual(retry.unchanged, input);
  assert.deepEqual(retry.snapshot, result.snapshot);
});

test('키 구분, 속성 순서 무관, locator 및 메타데이터 변경 감지', t => {
  const a = item('b:c', { source: 'a' });
  const b = item('c', { source: 'a:b' });
  const reordered = Object.fromEntries(Object.entries(a).reverse());
  assert.deepEqual(success(run(t, [reordered, b], [a])).new, [b]);
  assert.deepEqual(success(run(t, [reordered], [a])).unchanged, [a]);
  for (const extra of [{ locator: 'https://example.invalid/moved' }, { revision: 'r0' }, { measurement: 'estimated' }]) {
    const next = { ...a, ...extra };
    assert.deepEqual(success(run(t, [next], [a])).changed, [{ previous: a, current: next }]);
  }
});

test('Git author 정확 일치와 생성본 제외, 불확실한 출처 보류', t => {
  const accepted = item('commit-a', { source: 'git', author: 'synthetic-author' });
  const rejected = item('commit-b', { source: 'git', author: 'Synthetic-author' });
  const missing = item('commit-c', { source: 'git' });
  const generated = item('generated', { generated: true });
  const unknown = item('unknown');
  delete unknown.generated;
  const prior = item('commit-b', { source: 'git', author: 'synthetic-author' });
  const result = success(run(t, [accepted, rejected, missing, generated, unknown], [prior], ['synthetic-author']));
  assert.deepEqual(result.new, [accepted]);
  assert.deepEqual(result.excluded, [{ source: 'drive', id: 'generated', reason: 'GENERATED' }]);
  assert.deepEqual(result.held, [
    { source: 'git', id: 'commit-b', reason: 'AUTHOR_UNCONFIRMED' },
    { source: 'git', id: 'commit-c', reason: 'AUTHOR_UNCONFIRMED' },
    { source: 'drive', id: 'unknown', reason: 'PROVENANCE_UNCONFIRMED' },
  ]);
  assert.deepEqual(result.snapshot, [prior, accepted]);
  assert.deepEqual(success(run(t, [accepted])).new, []);
  assert.deepEqual(success(run(t, [item('custom', { kind: 'commit', author: 'other' })], [], ['synthetic-author'])).new, []);
});

test('중복은 필터 전 입력과 이전 스냅샷 각각 오류', t => {
  const a = item('duplicate');
  failure(run(t, [a, { ...a, generated: true }]), 'DUPLICATE_KEY');
  failure(run(t, [], [a, a]), 'DUPLICATE_KEY');
});

test('배열·필수 문자열·생성 플래그·author 목록 검증', t => {
  for (const input of [{}, [null], [1], [item('x', { generated: 'false' })]]) {
    failure(run(t, input), 'INVALID_INPUT');
  }
  for (const field of ['source', 'id', 'revision', 'locator']) {
    for (const value of ['', ' ', null, 2]) failure(run(t, [item('x', { [field]: value })]), 'INVALID_INPUT');
  }
  failure(run(t, [], {}), 'INVALID_INPUT');
  failure(run(t, [], [], { author: 'synthetic' }), 'INVALID_AUTHORS');
  failure(run(t, [], [], ['']), 'INVALID_AUTHORS');
  failure(run(t, '{synthetic-invalid-json'), 'INVALID_JSON');
  failure(run(t, [], undefined, undefined, ['--unknown']), 'INVALID_ARGUMENTS');
  failure(run(t, [], undefined, undefined, ['--previous']), 'INVALID_ARGUMENTS');
  failure(run(t, [], undefined, undefined, ['--previous', 'missing-synthetic.json']), 'ENOENT');
});

test('빈 입력은 이전 상태만 보존', t => {
  const prior = [item('retained')];
  assert.deepEqual(success(run(t, [], prior)), {
    new: [], changed: [], unchanged: [], excluded: [], held: [], snapshot: prior,
  });
});
