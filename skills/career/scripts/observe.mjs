import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, readdir, realpath } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { isAbsolute, join } from 'node:path';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const text = value => typeof value === 'string' && value.trim() !== '';
const list = value => Array.isArray(value) && value.length > 0 && value.every(text);
const invalid = () => { throw Object.assign(new Error(), { code: 'INVALID_SOURCE' }); };

async function files({ path, extensions, source, scope, originalsOnly }) {
  if (!list(extensions) || extensions.some(ext => !/^\.[a-z0-9]+$/i.test(ext)) ||
      originalsOnly !== true || !text(source) || source.trim().toLowerCase() === 'git') invalid();
  const items = [];
  for (const name of (await readdir(path)).sort()) {
    if (name.startsWith('.') || !extensions.some(ext => name.endsWith(ext))) continue;
    const file = join(path, name);
    if (!(await lstat(file)).isFile()) continue;
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(file)) hash.update(chunk);
    const id = scope + '/' + name;
    items.push({ source, id, locator: id, revision: hash.digest('hex'), generated: false });
  }
  return items;
}

async function commits({ path, scope, authors }) {
  if (!list(authors)) invalid();
  const allowed = new Set(authors);
  const git = async (...args) => (await execute('git', ['-C', path, ...args],
    { maxBuffer: 32 * 1024 * 1024 })).stdout;
  // Git can otherwise discover a parent repository outside the approved directory.
  if ((await git('rev-parse', '--show-toplevel')).trimEnd() !== await realpath(path)) invalid();
  const history = await git('log', '--all', '--no-merges', '--format=%H%x00%an <%ae>');
  const items = [];
  for (const line of history.split('\n')) {
    if (!line) continue;
    const [revision, author] = line.split('\0');
    if (!allowed.has(author)) continue;
    const id = scope + '/' + revision;
    items.push({ source: 'git', kind: 'commit', id, locator: id, revision, author, generated: false });
  }
  return items;
}

try {
  if (process.argv.length !== 3) invalid();
  const config = JSON.parse(await readFile(process.argv[2], 'utf8'));
  if (!Array.isArray(config) || !config.length) invalid();
  const seen = new Set();
  const rows = [];
  for (const entry of config) {
    if (!entry || !text(entry.path) || !isAbsolute(entry.path) || !text(entry.scope) ||
        !/^[a-z0-9_-]+$/i.test(entry.scope) || seen.has(entry.scope) ||
        !(await lstat(entry.path)).isDirectory()) invalid();
    seen.add(entry.scope);
    const read = entry.type === 'files' ? files : entry.type === 'git' ? commits : invalid;
    for (const record of await read(entry)) rows.push(record);
  }
  process.stdout.write(JSON.stringify(rows) + '\n');
} catch (error) {
  const code = error instanceof SyntaxError ? 'INVALID_JSON' :
    ['INVALID_SOURCE', 'ENOENT', 'EACCES', 'EPERM'].includes(error.code) ? error.code : 'READ_FAILED';
  process.stderr.write(JSON.stringify({ error: { code } }) + '\n');
  process.exitCode = 1;
}
