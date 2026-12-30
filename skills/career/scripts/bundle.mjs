#!/usr/bin/env node
// 로컬 파일의 전송 대조 정보만 출력한다. 업로드·렌더링·파일 쓰기는 하지 않는다.
import { constants } from 'node:fs';
import { lstat, open } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { createHash } from 'node:crypto';

function requireValid(condition) {
  if (!condition) throw new Error('INVALID_BUNDLE');
}

async function bundle(directory, names) {
  requireValid(typeof directory === 'string' && directory.length > 0);
  requireValid(names.length >= 2 && new Set(names).size === names.length);
  for (const name of names) {
    requireValid(name.length > 0 && !/[\\/\x00-\x1f\x7f:]/u.test(name));
    requireValid(name !== '.' && name !== '..');
  }
  requireValid(names[0].endsWith('.pdf') && names[0].length > 4);
  requireValid(names[1] === `${names[0].slice(0, -4)}.typ`);
  requireValid(names.slice(1).every(name => name.endsWith('.typ') && name.length > 4));

  const root = resolve(directory);
  // 지정 디렉터리의 조상도 링크를 허용하지 않는다. 디렉터리 내용은 열거하지 않는다.
  for (let current = root; ; current = dirname(current)) {
    const stat = await lstat(current);
    requireValid(stat.isDirectory() && !stat.isSymbolicLink());
    if (dirname(current) === current) break;
  }
  const result = [];
  for (const [index, name] of names.entries()) {
    const path = join(root, name);
    const before = await lstat(path);
    requireValid(before.isFile() && before.size > 0);
    const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const initial = await handle.stat();
      requireValid(initial.isFile() && initial.dev === before.dev && initial.ino === before.ino);
      const hash = createHash('md5'); // Drive md5Checksum 전송 대조 전용. 보안 서명이 아니다.
      let size = 0;
      let header = Buffer.alloc(0);
      for await (const chunk of handle.createReadStream({ autoClose: false })) {
        if (header.length < 5) header = Buffer.concat([header, chunk.subarray(0, 5 - header.length)]);
        size += chunk.length;
        hash.update(chunk);
      }
      const after = await handle.stat();
      requireValid(size > 0 && size === initial.size && after.size === initial.size
        && after.mtimeMs === initial.mtimeMs && after.ctimeMs === initial.ctimeMs);
      requireValid(index !== 0 || header.equals(Buffer.from('%PDF-')));
      result.push({ name, size, md5Checksum: hash.digest('hex') });
    } finally {
      await handle.close();
    }
  }
  return result;
}

try {
  const [directory, ...names] = process.argv.slice(2);
  process.stdout.write(`${JSON.stringify(await bundle(directory, names))}\n`);
} catch {
  // OS 오류에는 개인 경로가 포함될 수 있으므로 구조화된 오류 코드만 노출한다.
  process.stderr.write(`${JSON.stringify({ error: 'INVALID_BUNDLE' })}\n`);
  process.exitCode = 1;
}
