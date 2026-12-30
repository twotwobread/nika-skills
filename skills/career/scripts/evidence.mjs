import { readFile } from 'node:fs/promises';

// 파일 저장·네트워크 접근 없이 어댑터 관측값과 검토된 스냅샷만 비교한다.
function fail(code) {
  throw Object.assign(new Error(code), { code });
}
function parse(text) {
  try { return JSON.parse(text); } catch { fail('INVALID_JSON'); }
}
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const key = item => JSON.stringify([item.source, item.id]);
function records(value) {
  if (!Array.isArray(value)) fail('INVALID_INPUT');
  const seen = new Set();
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)
      || !['source', 'id', 'revision', 'locator'].every(field => nonempty(item[field]))
      || ('generated' in item && typeof item.generated !== 'boolean')) fail('INVALID_INPUT');
    const id = key(item);
    if (seen.has(id)) fail('DUPLICATE_KEY');
    seen.add(id);
  }
  return value;
}
// 객체 필드 순서는 의미가 없고 배열 순서는 의미가 있다.
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}
async function main() {
  const options = new Map();
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i];
    if (!['--previous', '--authors'].includes(flag) || options.has(flag)
      || !args[i + 1] || args[i + 1].startsWith('--')) fail('INVALID_ARGUMENTS');
    options.set(flag, args[i + 1]);
  }
  async function load(flag, fallback) {
    return options.has(flag) ? parse(await readFile(options.get(flag), 'utf8')) : fallback;
  }
  const previous = records(await load('--previous', []));
  const authors = await load('--authors', []);
  if (!Array.isArray(authors) || !authors.every(nonempty)) fail('INVALID_AUTHORS');
  const allowed = new Set(authors);
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) input += chunk;
  const observed = records(parse(input));
  const next = new Map(previous.map(item => [key(item), item]));
  const result = { new: [], changed: [], unchanged: [], excluded: [], held: [], snapshot: [] };
  for (const item of observed) {
    const reference = { source: item.source, id: item.id };
    if (item.generated === true) {
      result.excluded.push({ ...reference, reason: 'GENERATED' });
      continue;
    }
    if (item.generated !== false) {
      result.held.push({ ...reference, reason: 'PROVENANCE_UNCONFIRMED' });
      continue;
    }
    if ((item.source === 'git' || item.kind === 'commit') && !allowed.has(item.author)) {
      result.held.push({ ...reference, reason: 'AUTHOR_UNCONFIRMED' });
      continue;
    }
    const old = next.get(key(item));
    if (!old) result.new.push(item);
    else if (canonical(old) === canonical(item)) result.unchanged.push(item);
    else result.changed.push({ previous: old, current: item });
    next.set(key(item), item);
  }
  result.snapshot = [...next.values()];
  process.stdout.write(`${JSON.stringify(result)}\n`);
}

try {
  await main();
} catch (error) {
  // 원문·경로·식별자·네이티브 오류 메시지는 진단에 노출하지 않는다.
  const codes = new Set(['INVALID_JSON', 'INVALID_INPUT', 'INVALID_AUTHORS', 'INVALID_ARGUMENTS',
    'DUPLICATE_KEY', 'ENOENT', 'EACCES', 'EPERM', 'EISDIR']);
  const code = codes.has(error.code) ? error.code : 'IO_ERROR';
  process.stderr.write(`${JSON.stringify({ error: { code } })}\n`);
  process.exitCode = 1;
}
