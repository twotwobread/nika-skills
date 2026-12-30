// Offline checks for the rendered Korean resume. Only finding codes leave the process.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function inspectResume(text, links, expected) {
  const findings = [];
  const front = text.split('\f')[0];
  const header = front.split(/\n\s*소개\s*\n/u)[0];
  const { email, portfolio, github, blog } = expected;
  if (!email || !header.split(/\s+/u).includes(email) || !links.includes('mailto:' + email)) findings.push('EMAIL');
  if (!portfolio || !header.includes('포트폴리오') || !/^[ \t]*(?:대표[ \t]+)?프로젝트[ \t]+[^\n]*포트폴리오/mu.test(front)
    || links.filter(url => url === portfolio).length < 2) findings.push('PORTFOLIO');
  if (github && (!header.includes('GitHub') || !links.includes(github))) findings.push('GITHUB');
  if (blog && (!header.includes('블로그') || !links.includes(blog))) findings.push('BLOG');
  if (/(?:https?:\/\/|www\.|github\.com\/|\.github\.io\b)/iu.test(text.replaceAll(email || '', ''))) findings.push('VISIBLE_URL');

  const bullets = Array.from(text.matchAll(/^[ \t]*–[ \t]+(.+(?:\n[ \t]+(?![ \t–•])\S.*)*)/gmu), match => match[1]);
  if (!/^\s*–\s+/mu.test(text)) findings.push('NO_POINTS');
  if (bullets.some(item => /(?:습니다|입니다|합니다|됩니다|했습니다|하였습니다|했어요|했다|한다|된다|이다)[.!]?$/u
    .test(item.replace(/\s+/gu, '')))) findings.push('PROSE');
  // Only compare the writer template's task headings, never names or free text.
  if (expected.tasks !== undefined) {
    const normalize = value => value.normalize('NFC').replace(/\s+/gu, '');
    const tasks = expected.tasks.map(task => normalize(task.title));
    const planned = tasks.filter((title,i) => i === 0 || tasks[i - 1] !== title);
    const printed = Array.from(text.matchAll(/^[ \t]*•[ \t]+(.+(?:\n[ \t]+(?![ \t–•])\S.*)*)\s*\n[ \t]*–[ \t]+/gmu),
      match => normalize(match[1])).filter(title => !title.endsWith("↗"));
    if (!planned.length || printed.length !== planned.length
        || printed.some((title,i) => title !== planned[i])) findings.push('TASKS');
  }
  return findings;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  try {
    const expected = JSON.parse(readFileSync(0,'utf8'));
    const file = resolve(process.argv[2]);
    const options = { encoding: 'utf8', stdio: ['ignore','pipe','ignore'] };
    const text = execFileSync('pdftotext', ['-layout',file,'-'],options);
    const urls = execFileSync('pdfinfo', ['-url','-l','1',file],options);
    const links = Array.from(urls.matchAll(/^\s*\d+\s+Annotation\s+(\S+)/gmu), match => match[1]);
    const findings = inspectResume(text,links,expected);
    console.log(JSON.stringify({ findings }));
    process.exitCode = findings.length ? 1 : 0;
  } catch {
    console.log(JSON.stringify({ error: 'CHECK_FAILED' }));
    process.exitCode = 2;
  }
}
