import { text } from 'node:stream/consumers';

const hold = reason => ({ action: 'hold', reason });

function plan(job) {
  if (!job || !['clear', 'submitted', 'unknown'].includes(job.history)) return hold('invalid');
  if (job.history === 'submitted') return { action: 'skip', reason: 'submitted' };
  if (job.history === 'unknown') return hold('history');

  switch (job.official) {
    case 'closed': return { action: 'skip', reason: 'closed' };
    case 'unknown':
    case 'conflict': return hold(job.official);
    case 'unavailable':
    case 'open': break;
    default: return hold('invalid');
  }

  const route = job.official === 'open' ? 'official' : 'platform';
  const url = route === 'official' ? job.officialUrl : job.platformUrl;
  if (route === 'platform' && url === undefined) return hold('no_route');
  if (job.authRequired !== undefined && typeof job.authRequired !== 'boolean') return hold('invalid');
  if (typeof url !== 'string' || !/^https:\/\//i.test(url) || /[\s\\]/u.test(url) || !URL.canParse(url)) return hold('invalid');
  const parsed = new URL(url);
  if (parsed.username || parsed.password) return hold('invalid');
  return job.authRequired
    ? { ...hold('authentication'), route, url }
    : { action: 'prepare', route, url };
}

try {
  const jobs = JSON.parse(await text(process.stdin));
  if (!Array.isArray(jobs)) throw new TypeError();
  process.stdout.write(JSON.stringify(jobs.map(plan)) + '\n');
} catch {
  process.stderr.write(JSON.stringify({ error: { code: 'INVALID_INPUT' } }) + '\n');
  process.exitCode = 1;
}
