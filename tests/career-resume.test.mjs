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

test('프로젝트 단일 섹션과 포트폴리오 버튼을 인식하고 본문 언급은 배제', () => {
  const current = text.replace('대표 프로젝트', '프로젝트');
  assert.deepEqual(inspectResume(current, links, expected), []);
  assert.deepEqual(inspectResume(current.replace('프로젝트', '다른 프로젝트의'), links, expected), ['PORTFOLIO']);
});
test('선별한 작업 제목과 PDF 순서를 대조하고 줄바꿈과 동일 제목 묶음을 허용', () => {
  const current = text + '\n • 저장\n   결과\n – 재시도 성공';
  const tasks = [{title:'오류 격리'}, {title:'오류 격리'}, {title:'저장 결과'}];
  assert.deepEqual(inspectResume(current, links, {...expected,tasks}), []);
  assert.deepEqual(inspectResume(current, links, {...expected,tasks:tasks.slice().reverse()}), ['TASKS']);
  assert.deepEqual(inspectResume(text, links, {...expected,tasks}), ['TASKS']);
});

test('링크가 있는 기고 불릿은 작업으로 세지 않고 추가 작업은 계속 탐지', () => {
  const withArticle = text + '\n기술 블로그 기고\n • 데이터 저장\n   과정 ↗\n – 처리 과정 설명';
  const plan = {...expected, tasks:[{title:'오류 격리'}]};
  assert.deepEqual(inspectResume(withArticle, links, plan), []);
  assert.deepEqual(inspectResume(withArticle.replace('과정 ↗', '과정'), links, plan), ['TASKS']);
  assert.deepEqual(inspectResume(withArticle, links, {...plan,tasks:[...plan.tasks, {title:'데이터 저장 과정'}]}), ['TASKS']);
});
