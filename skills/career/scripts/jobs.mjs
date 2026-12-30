import { readFile } from 'node:fs/promises';

const fail = code => { throw Object.assign(new Error(code), { code }); };
const trackingKeys = new Set(['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id', 'gclid', 'fbclid', 'msclkid']);

function normalizeURL(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value) || /[\s\\\u0000-\u001f\u007f]/u.test(value) || /%(?![0-9a-f]{2})/i.test(value)) fail('INVALID_INPUT');
  let url;
  try { url = new URL(value); } catch { fail('INVALID_INPUT'); }
  if (!url.hostname || url.username || url.password) fail('INVALID_INPUT');
  // 식별 query의 순서·중복·인코딩을 재직렬화하지 않는다.
  const hashAt = value.indexOf('#');
  const beforeHash = hashAt < 0 ? value : value.slice(0, hashAt);
  const queryAt = beforeHash.indexOf('?');
  const base = queryAt < 0 ? beforeHash : beforeHash.slice(0, queryAt);
  const query = queryAt < 0 ? [] : beforeHash.slice(queryAt + 1).split('&').filter(part => {
    let key;
    try { key = decodeURIComponent(part.split('=')[0].replace(/\+/g, ' ')); } catch { fail('INVALID_INPUT'); }
    return !trackingKeys.has(key);
  });
  return base + (query.length ? `?${query.join('&')}` : '') + (hashAt < 0 ? '' : value.slice(hashAt));
}

function parseRecords(value) {
  if (!Array.isArray(value)) fail('INVALID_INPUT');
  return value.map(record => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) fail('INVALID_INPUT');
    const text = x => typeof x === 'string' && x.length > 0 && x.trim() === x && !/[\u0000-\u001f\u007f]/u.test(x);
    const hasID = Object.hasOwn(record, 'stableId');
    const hasSource = Object.hasOwn(record, 'source');
    if (hasID !== hasSource || (hasID && (!text(record.stableId) || !text(record.source)))) fail('INVALID_INPUT');
    const url = Object.hasOwn(record, 'url') ? normalizeURL(record.url) : undefined;
    if (!url && !hasID) fail('INVALID_INPUT');
    return { url, source: record.source, stableId: record.stableId };
  });
}
const sameID = (a, b) => a.stableId !== undefined && a.source === b.source && a.stableId === b.stableId;
const sameURL = (a, b) => a.url !== undefined && a.url === b.url;
const matches = (a, b) => sameID(a, b) || sameURL(a, b);
const conflicts = (a, b) => (sameID(a, b) && a.url !== undefined && b.url !== undefined && a.url !== b.url)
  || (sameURL(a, b) && a.source !== undefined && a.source === b.source && a.stableId !== b.stableId);

async function load(path) {
  let raw;
  try { raw = await readFile(path, 'utf8'); } catch { fail('INPUT_READ_FAILED'); }
  let data;
  try { data = JSON.parse(raw); } catch { fail('INVALID_INPUT'); }
  return parseRecords(data);
}

try {
  const args = process.argv.slice(2);
  const options = new Map();
  if (args.length !== 4) fail('INVALID_ARGUMENTS');
  for (let i = 0; i < args.length; i += 2) {
    if (!['--existing', '--candidates'].includes(args[i]) || options.has(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) fail('INVALID_ARGUMENTS');
    options.set(args[i], args[i + 1]);
  }
  const existing = await load(options.get('--existing'));
  const candidates = await load(options.get('--candidates'));
  const results = candidates.map((candidate, candidateIndex) => {
    const existingIndexes = existing.flatMap((entry, i) => matches(candidate, entry) ? [i] : []);
    const duplicateCandidateIndexes = candidates.flatMap((entry, i) => i !== candidateIndex && matches(candidate, entry) ? [i] : []);
    const reasons = [];
    if (existingIndexes.some(i => sameURL(candidate, existing[i]))) reasons.push('url');
    if (existingIndexes.some(i => sameID(candidate, existing[i]))) reasons.push('stable_id');
    if (existingIndexes.some(i => conflicts(candidate, existing[i])) || duplicateCandidateIndexes.some(i => conflicts(candidate, candidates[i]))) reasons.push('identity_conflict');
    if (existingIndexes.length > 1) reasons.push('multiple_existing');
    if (duplicateCandidateIndexes.length) reasons.push('duplicate_candidates');
    const review = reasons.some(reason => ['identity_conflict', 'multiple_existing', 'duplicate_candidates'].includes(reason));
    return { candidateIndex, decision: review ? 'review' : existingIndexes.length ? 'existing' : 'new_candidate', existingIndexes, duplicateCandidateIndexes, reasons };
  });
  process.stdout.write(`${JSON.stringify({ results })}\n`);
} catch (error) {
  const code = ['INVALID_ARGUMENTS', 'INVALID_INPUT', 'INPUT_READ_FAILED'].includes(error.code) ? error.code : 'INTERNAL_ERROR';
  process.stderr.write(`${JSON.stringify({ error: { code } })}\n`);
  process.exitCode = 1;
}
