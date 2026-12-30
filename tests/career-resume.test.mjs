import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { inspectResume } from '../skills/career/scripts/check-resume.mjs';

const expected = { email: 'me@example.invalid', portfolio: 'https://example.invalid/p', github: 'https://example.invalid/g' };
const heading = 'me@example.invalid GitHub 기술 포트폴리오 ↗\n대표 프로젝트 기술 포트폴리오 보기 ↗';
const text = heading + '\n서비스입니다.\n • 오류 격리\n – 입력 검증\n   로직 추가\n – 정상 처리 확인';
const links = ['mailto:' + expected.email, expected.github, expected.portfolio, expected.portfolio];

test('개조식과 한글 소개, 줄바꿈, 두 포트폴리오 링크 허용', () => {
  assert.deepEqual(inspectResume(text, links, expected), []);
});
test('문장형 불릿, 노출 URL, 빠진 이메일과 링크를 구별', () => {
  const findings = inspectResume(text.replace(expected.email, 'github.com/example').replace('로직 추가', '로직을 추가했습니다.'), links.slice(1,-1), expected);
  assert.deepEqual(new Set(findings), new Set(['EMAIL','PORTFOLIO','VISIBLE_URL','PROSE']));
});
test('버전 불일치 및 블로그 누락 감지', () => {
  const findings = inspectResume(text, [...links.slice(0,-1), 'https://example.invalid/v2'], {...expected, blog: 'https://example.invalid/b'});
  assert.deepEqual(new Set(findings), new Set(['PORTFOLIO','BLOG']));
});
test('잘못된 입력은 개인정보 없이 실패', () => {
  const run = spawnSync(process.execPath,['skills/career/scripts/check-resume.mjs','missing.pdf'],{input:JSON.stringify(expected), encoding:'utf8'});
  assert.equal(run.status,2);
  assert.equal(JSON.parse(run.stdout).error,'CHECK_FAILED');
  assert.ok(!(run.stdout+run.stderr).includes(expected.email));
});
test('다음 섹션이 붙어도 마지막 불릿의 서술형 종결 감지', () => {
  assert.deepEqual(inspectResume(text+'했습니다.\n학력 · 교육',links,expected),['PROSE']);
});
