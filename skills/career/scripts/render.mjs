// Render a trusted, self-contained draft. No network or Drive operations here.
import { spawnSync } from 'node:child_process';
import { lstat, mkdtemp, readFile, rm, writeFile, copyFile, unlink } from 'node:fs/promises';
import { constants } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

function fail(code) {
  throw Object.assign(new Error(), { code });
}
async function source(path) {
  if (!(await lstat(path)).isFile()) fail('INVALID_INPUT');
  const body = await readFile(path, 'utf8');
  if (!body.trim()) fail('INVALID_INPUT');
  return body;
}

async function render([input, output, stem]) {
  if (process.argv.length !== 5 || !input.endsWith('.typ') || !stem.trim() ||
      /^[.]|[\\/:\x00-\x1f\x7f]|\.(pdf|typ)$/iu.test(stem) ||
      !(await lstat(output)).isDirectory()) fail('INVALID_INPUT');
  let body = await source(input);
  const dependency = /^#import "components\.typ": \*[ \t]*\r?$/m;
  if (dependency.test(body)) {
    const components = await source(join(dirname(input), 'components.typ'));
    body = body.replace(dependency, () => components);
  }
  const work = await mkdtemp(join(tmpdir(), 'career-render-'));
  const typ = stem+'.typ', pdf = stem+'.pdf';
  try {
    await writeFile(join(work, 'main.typ'), body);
    const options = { cwd: work, stdio: 'ignore' };
    let result = spawnSync('typst', ['compile', 'main.typ', 'main.pdf'], options);
    if (result.error?.code === 'ENOENT') {
      result = spawnSync('python3', ['-c', 'import typst; typst.compile("main.typ", output="main.pdf")'], options);
    }
    if (result.status !== 0) fail('RENDER_FAILED');
    const data = await readFile(join(work, 'main.pdf'));
    if (data.subarray(0, 5).toString() !== '%PDF-') fail('RENDER_FAILED');
    await copyFile(join(work, 'main.typ'), join(output, typ), constants.COPYFILE_EXCL);
    try {
      await copyFile(join(work, 'main.pdf'), join(output, pdf), constants.COPYFILE_EXCL);
    } catch (e) {
      await unlink(join(output, typ));
      throw e;
    }
    return { typ, pdf };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

try {
  console.log(JSON.stringify(await render(process.argv.slice(2))));
} catch (e) {
  const error = ['EEXIST', 'ENOENT', 'INVALID_INPUT', 'RENDER_FAILED'].includes(e.code) ? e.code : 'IO_ERROR';
  console.error(JSON.stringify({ error }));
  process.exitCode = 1;
}
