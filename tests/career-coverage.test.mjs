import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const inventory = { projects: { P: ['A', 'B'] }, profile: ['C'], documents: ['resume', 'portfolio'] };
const include = { include: '1쪽 첫 작업' };
const exclude = { exclude: '기술 사례가 중복됨' };
const resume = { P: include, A: include, B: exclude, C: { include: '2쪽 자격' } };
const portfolio = { P: include, A: exclude, B: include, C: { exclude: '이력서에만 수록' } };

function run(t, source, decisions, status, ...options) {
  const dir = mkdtempSync(join(tmpdir(), '검토 ; '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const contents = [source, decisions, ...options].map(value => JSON.stringify(value));
  const args = contents.map((body, i) => {
    const path = join(dir, String(i));
    writeFileSync(path, body);
    return path;
  });
  const result = spawnSync(process.execPath, ['skills/career/scripts/check-coverage.mjs', ...args], { encoding: 'utf8' });
  assert.equal(result.status, status);
  assert.equal(result.stderr, '');
  assert.deepEqual(readdirSync(dir).sort(), contents.map((_, i) => String(i)));
  assert.deepEqual(args.map(path => readFileSync(path, 'utf8')), contents);
  return JSON.parse(result.stdout);
}

test('문서마다 별도 판단하고 검토 내용을 노출하지 않는다', t => {
  assert.deepEqual(run(t, inventory, { resume, portfolio }, 0), {
    items: 4, findings: [],
  });
});

test('새 프로필, 프로젝트, 경험과 누락된 문서를 각각 검출한다', t => {
  const source = { ...inventory, projects: { ...inventory.projects, other: ['extra'] }, profile: ['C', '새 기고'] };
  assert.deepEqual(run(t, source, { resume }, 1), {
    items: 7, findings: [
      { document: 'resume', missing: [4, 5, 7] },
      { document: 'portfolio', missing: [1, 2, 3, 4, 5, 6, 7] },
    ],
  });
});

test('복수 선택, 공백 사유, 보류, 원본에 없는 항목을 통과시키지 않는다', t => {
  const source = { ...inventory, documents: ['resume'] };
  const choices = { P: include, A: { ...include, ...exclude }, B: { exclude: '   ' }, C: { hold: '본인 확인 중' }, private: include };
  assert.deepEqual(run(t, source, { resume: choices }, 1), {
    items: 4, findings: [{ document: 'resume', invalid: [2, 3], hold: [4], unknown: 1 }],
  });
});

test('프로젝트를 제외하고 해당 경험을 포함한 경우를 검출한다', t => {
  assert.deepEqual(run(t, inventory, { resume: { ...resume, P: exclude }, portfolio }, 1), {
    items: 4, findings: [{ document: 'resume', conflict: [1] }],
  });
});

test('ID 충돌, 빈 목록, 미지정 문서와 잘못된 형태는 입력 오류로 구분한다', t => {
  for (const patch of [{ profile: ['A'] }, { projects: {} }, { profile: [] }, { documents: ['private'] }, { projects: { P: 'private' } }]) {
    assert.deepEqual(run(t, { ...inventory, ...patch }, { resume, portfolio }, 2), { error: 'INVALID_INPUT' });
  }
});

const taskA = { id: 'A', title: '가상 실험 배포', claim: '합성 입력 3건 확인' };
const taskB = { id: 'B', title: '재실행', claim: '실험 재실행 지원' };
const matches = {
  A: { direct: ['J1'], adjacent: [], evidence: '모의 시험표', why: '자동화 검증' },
  B: { direct: [], adjacent: ['J1'], evidence: '가상 사양', why: '별도 복구 경로' },
};
const plan = { requirements: ['J1', 'J2'], matches, resume: [taskA], portfolio: [taskB] };

test('두 문서의 선택과 순서는 독립적이며 경험 없는 요구도 기록할 수 있다', t => {
  assert.deepEqual(run(t, inventory, { resume, portfolio }, 0, plan),
    { items: 4, findings: [], unmatched: 1 });
  const both = { ...resume, B: include };
  assert.deepEqual(run(t, inventory, { resume: both, portfolio: both }, 0,
    { ...plan, resume: [taskB, taskA], portfolio: [taskA, taskB] }),
    { items: 4, findings: [], unmatched: 1 });
});

test('범용 단일 문서도 수록하지 않은 작업의 판단 근거를 검사한다', t => {
  const source = { ...inventory, documents: ['resume'] };
  const generic = { requirements: ['J1'], matches: { A: matches.A }, resume: [taskA] };
  assert.deepEqual(run(t, source, { resume }, 1, generic),
    { items: 4, unmatched: 0, findings: [{ document: 'matches', missing: [3] }] });
});

test('근거 누락, 알 수 없는 요구, 중복 대응을 차단한다', t => {
  for (const patch of [{ evidence: '  ' }, { why: '' }, { direct: ['J3'] }, { adjacent: ['J1'] }]) {
    const bad = { ...plan, matches: { ...matches, A: { ...matches.A, ...patch } } };
    assert.equal(run(t, inventory, { resume, portfolio }, 1, bad).findings[0].invalid[0], 2);
  }
});

test('문서별 수록 목록의 누락·중복·제외된 작업 포함을 실제 결정과 대조한다', t => {
  const bad = { ...plan, resume: [taskB], portfolio: [taskB, taskB] };
  assert.deepEqual(run(t, inventory, { resume, portfolio }, 1, bad).findings, [
    { document: 'resume', missing: [2], conflict: [3] },
    { document: 'portfolio', duplicate: [3] },
  ]);
});

test('두 문서의 공통 작업명과 사실 요약이 다르면 비공개 내용 없이 위치를 표시한다', t => {
  for (const patch of [{ title: '변경' }, { claim: '실험 4건' }]) {
    const bad = { ...plan, portfolio: [{ ...taskA, ...patch }] };
    assert.deepEqual(run(t, inventory, { resume, portfolio: resume }, 1, bad).findings,
      [{ document: 'portfolio', mismatch: [2] }]);
  }
});

test('잘못된 요구 목록과 문서 형식을 거부한다', t => {
  for (const patch of [{ requirements: [] }, { requirements: ['J1', 'J1'] }, { portfolio: {} }]) {
    assert.deepEqual(run(t, inventory, { resume, portfolio }, 2, { ...plan, ...patch }), { error: 'INVALID_INPUT' });
  }
});
