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

function run(t, source, decisions, status) {
  const dir = mkdtempSync(join(tmpdir(), '검토 ; '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const contents = [source, decisions].map(value => JSON.stringify(value));
  const args = contents.map((body, i) => {
    const path = join(dir, String(i));
    writeFileSync(path, body);
    return path;
  });
  const result = spawnSync(process.execPath, ['skills/career/scripts/check-coverage.mjs', ...args], { encoding: 'utf8' });
  assert.equal(result.status, status);
  assert.equal(result.stderr, '');
  assert.deepEqual(readdirSync(dir).sort(), ['0', '1']);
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
