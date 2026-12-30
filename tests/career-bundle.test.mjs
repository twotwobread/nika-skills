import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, realpath, writeFile, mkdir, symlink, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const cli = new URL('../skills/career/scripts/bundle.mjs', import.meta.url);
async function fixture(t) {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'bundle-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, 'sample.pdf'), '%PDF-1.7\n');
  await writeFile(join(root, 'sample.typ'), 'abc');
  await writeFile(join(root, 'components.typ'), 'hello');
  return root;
}
function run(root, names = ['sample.pdf', 'sample.typ']) {
  return spawnSync(process.execPath, [fileURLToPath(cli), root, ...names], { encoding: 'utf8' });
}
function rejected(result) {
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.deepEqual(JSON.parse(result.stderr), { error: 'INVALID_BUNDLE' });
}

test('명시한 파일의 이름·크기·Drive 체크섬만 반환하고 원본을 보존한다', async t => {
  const root = await fixture(t);
  await symlink('missing', join(root, 'unlisted.typ'));
  const result = run(root, ['sample.pdf', 'sample.typ', 'components.typ']);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  const files = JSON.parse(result.stdout);
  assert.deepEqual(files.slice(1), [
    { name: 'sample.typ', size: 3, md5Checksum: '900150983cd24fb0d6963f7d28e17f72' },
    { name: 'components.typ', size: 5, md5Checksum: '5d41402abc4b2a76b9719d911017c592' },
  ]);
  assert.deepEqual(Object.keys(files[0]).sort(), ['md5Checksum', 'name', 'size']);
  assert.equal(files[0].name, 'sample.pdf');
  assert.equal(files[0].size, 9);
  assert.equal(files[0].md5Checksum, 'b491de58ba84d5e12333a236add6ddb5');
  assert.equal(await readFile(join(root, 'sample.typ'), 'utf8'), 'abc');
});

test('인자·basename·확장자·쌍·중복 계약을 검증한다', async t => {
  const root = await fixture(t);
  for (const names of [[], ['sample.pdf'], ['sample.typ', 'sample.pdf'],
    ['sample.pdf', 'components.typ'], ['sample.pdf', 'sample.typ', 'sample.typ'],
    ['sample.pdf', 'sample.typ', '../components.typ'],
    ['sample.pdf', 'sample.typ', 'sub/components.typ'],
    ['sample.pdf', 'sample.typ', 'sub\\components.typ'],
    ['sample.pdf', 'sample.typ', '/components.typ'],
    ['sample.pdf', 'sample.typ', 'bad.txt'], ['sample.pdf', 'sample.typ', ''],
    ['sample.pdf', 'sample.typ', 'missing.typ']]) rejected(run(root, names));
});

test('빈 파일·디렉터리·심볼릭 링크·비PDF를 거부한다', async t => {
  const root = await fixture(t);
  await writeFile(join(root, 'empty.typ'), '');
  await mkdir(join(root, 'dir.typ'));
  await symlink('components.typ', join(root, 'link.typ'));
  for (const name of ['empty.typ', 'dir.typ', 'link.typ']) {
    rejected(run(root, ['sample.pdf', 'sample.typ', name]));
  }
  await writeFile(join(root, 'sample.pdf'), 'not a PDF');
  rejected(run(root));
  await writeFile(join(root, 'sample.pdf'), '');
  rejected(run(root));
  await writeFile(join(root, 'sample.pdf'), '%PDF-1.7');
  await symlink(root, join(root, 'alias'));
  rejected(run(join(root, 'alias')));
  rejected(run(join(root, 'absent')));
  rejected(run(join(root, 'sample.typ')));
});
