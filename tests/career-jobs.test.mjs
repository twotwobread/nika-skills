import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const script = new URL('../skills/career/scripts/jobs.mjs', import.meta.url);
async function run(t, existing, candidates) {
  const dir = await mkdtemp(join(tmpdir(), 'career-jobs-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const a = JSON.stringify(existing), b = JSON.stringify(candidates);
  await writeFile(join(dir, 'existing.json'), a);
  await writeFile(join(dir, 'candidates.json'), b);
  const result = spawnSync(process.execPath, [fileURLToPath(script), '--existing', join(dir, 'existing.json'), '--candidates', join(dir, 'candidates.json')], { encoding: 'utf8' });
  assert.equal(await readFile(join(dir, 'existing.json'), 'utf8'), a);
  assert.equal(await readFile(join(dir, 'candidates.json'), 'utf8'), b);
  assert.deepEqual((await readdir(dir)).sort(), ['candidates.json', 'existing.json']);
  return result;
}
const job = (url, stableId) => ({ url, ...(stableId ? { source: 'example-board', stableId } : {}) });
test('추적 query만 제거하고 식별 query와 fragment는 보존한다', async t => {
  const r = await run(t, [job('https://jobs.example/job?id=1')], [job('https://jobs.example/job?id=1&utm_source=manual&gclid=example'), job('https://jobs.example/job?id=2'), job('https://jobs.example/job?id=1#detail')]);
  assert.equal(r.status, 0);
  assert.deepEqual(JSON.parse(r.stdout), { results: [
    { candidateIndex: 0, decision: 'existing', existingIndexes: [0], duplicateCandidateIndexes: [], reasons: ['url'] },
    { candidateIndex: 1, decision: 'new_candidate', existingIndexes: [], duplicateCandidateIndexes: [], reasons: [] },
    { candidateIndex: 2, decision: 'new_candidate', existingIndexes: [], duplicateCandidateIndexes: [], reasons: [] }
  ] });
});
test('안정 ID는 출처 범위 안에서만 연결하며 충돌과 다중 일치는 검토한다', async t => {
  const r = await run(t, [job('https://jobs.example/a', 'a'), job('https://jobs.example/b', 'b'), job('https://jobs.example/b', 'b'), job('https://jobs.example/c', 'c')], [
    { source: 'example-board', stableId: 'a' },
    { source: 'other-board', stableId: 'a' },
    job('https://jobs.example/b'), job('https://jobs.example/b', 'c')
  ]);
  assert.equal(r.status, 0);
  const rows = JSON.parse(r.stdout).results;
  assert.deepEqual(rows.map(x => x.decision), ['existing', 'new_candidate', 'review', 'review']);
  assert.deepEqual(rows[0].existingIndexes, [0]);
  assert.deepEqual(rows[3].existingIndexes, [1, 2, 3]);
  assert.ok(rows[3].reasons.includes('identity_conflict'));
});
test('같은 후보 배치의 중복은 신규 등록하지 않고 검토한다', async t => {
  const r = await run(t, [], [job('https://jobs.example/a'), job('https://jobs.example/a?utm_campaign=example')]);
  assert.equal(r.status, 0);
  assert.deepEqual(JSON.parse(r.stdout).results.map(x => [x.decision, x.duplicateCandidateIndexes]), [['review', [1]], ['review', [0]]]);
});
test('잘못된 입력은 전체 실패하고 입력 값과 경로를 출력하지 않는다', async t => {
  for (const value of [job('javascript:private-marker'), job('https://user:private-marker@jobs.example/a'), job('not-a-url-private-marker'), job(' https://jobs.example/a'), job('https://jobs.example/%zz'), {}, { stableId: 'private-marker' }]) {
    const r = await run(t, [], [value]);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.deepEqual(JSON.parse(r.stderr), { error: { code: 'INVALID_INPUT' } });
  }
});
test('목록 형식 검증과 읽기 오류 및 CLI 인자 오류', async t => {
  const r = await run(t, {}, []);
  assert.equal(r.status, 1);
  assert.deepEqual(JSON.parse(r.stderr), { error: { code: 'INVALID_INPUT' } });
  for (const args of [[], ['--existing', '/nonexistent-example/input.json', '--candidates', '/nonexistent-example/candidates.json']]) {
    const result = spawnSync(process.execPath, [fileURLToPath(script), ...args], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.deepEqual(JSON.parse(result.stderr), { error: { code: args.length ? 'INPUT_READ_FAILED' : 'INVALID_ARGUMENTS' } });
  }
});
