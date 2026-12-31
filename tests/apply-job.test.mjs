import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../skills/apply-job/scripts/plan.mjs', import.meta.url));
const run = input => spawnSync(process.execPath, [script], { input, encoding: 'utf8' });
function plan(rows) {
  const result = run(JSON.stringify(rows));
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

const platform = 'https://board.example/job/1';
const official = 'https://ats.example/company/1';
const job = { history: 'clear', official: 'open', officialUrl: official, platformUrl: platform };
const fallback = { history: 'clear', official: 'unavailable', platformUrl: platform };

test('공식 ATS가 우선이고 공식 접수처 부재 확인 후에만 플랫폼을 선택한다', () => {
  assert.deepEqual(plan([job, fallback, { ...fallback, official: 'unknown' }]), [
    { action: 'prepare', route: 'official', url: official },
    { action: 'prepare', route: 'platform', url: platform },
    { action: 'hold', reason: 'unknown' },
  ]);
  assert.deepEqual(plan([]), []);
});

test('중복·접수 불명·마감 충돌·인증은 독립 처리하고 다음 직무를 계속한다', () => {
  assert.deepEqual(plan([
    { ...job, history: 'submitted' }, { ...job, history: 'unknown' },
    { ...job, official: 'closed' }, { ...job, official: 'conflict' },
    { ...job, authRequired: true }, { history: 'clear', official: 'unavailable' },
    { ...job, officialUrl: 'https://ats.example/company/2' },
  ]), [
    { action: 'skip', reason: 'submitted' }, { action: 'hold', reason: 'history' },
    { action: 'skip', reason: 'closed' }, { action: 'hold', reason: 'conflict' },
    { action: 'hold', reason: 'authentication', route: 'official', url: official },
    { action: 'hold', reason: 'no_route' },
    { action: 'prepare', route: 'official', url: 'https://ats.example/company/2' },
  ]);
});

test('잘못된 개별 입력과 URL은 실행 경로를 반환하지 않는다', () => {
  for (const row of [null, {}, { ...job, official: 'typo' }, { ...job, authRequired: 'false' },
    { ...job, officialUrl: undefined }, { ...job, officialUrl: 'file:///tmp/x' },
    { ...job, officialUrl: 'https://user:password@example.org' }]) {
    assert.deepEqual(plan([row]), [{ action: 'hold', reason: 'invalid' }]);
  }
  for (const input of ['{', '{}']) {
    const result = run(input);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.deepEqual(JSON.parse(result.stderr), { error: { code: 'INVALID_INPUT' } });
  }
});
