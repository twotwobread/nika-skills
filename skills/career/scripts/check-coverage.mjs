// Compare two independently prepared local records. Never print their IDs or contents.
import { readFileSync } from 'node:fs';

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function requireInput(condition) {
  if (!condition) throw new TypeError();
}

function decision(value) {
  if (!object(value) || Object.keys(value).length !== 1) return 'invalid';
  const [[kind, reason]] = Object.entries(value);
  return ['include', 'exclude', 'hold'].includes(kind) && typeof reason === 'string' && reason.trim()
    ? kind : 'invalid';
}

function check({ projects, profile, documents }, choices) {
  requireInput(object(projects) && Object.keys(projects).length && Array.isArray(profile) && profile.length);
  requireInput(Array.isArray(documents) && documents.length && new Set(documents).size === documents.length
    && documents.every(name => ['resume', 'portfolio'].includes(name)));
  requireInput(object(choices) && Object.keys(choices).every(name => documents.includes(name) && object(choices[name])));

  const items = [];
  for (const [project, experiences] of Object.entries(projects)) {
    requireInput(Array.isArray(experiences));
    items.push(project, ...experiences);
  }
  items.push(...profile);
  const ids = new Set(items);
  requireInput(ids.size === items.length && items.every(id => typeof id === 'string' && id && id === id.trim()));

  const findings = [];
  for (const document of documents) {
    const rows = choices[document] ?? {};
    const issues = {};
    for (const [index, id] of items.entries()) {
      const kind = Object.hasOwn(rows, id) ? decision(rows[id]) : 'missing';
      if (kind === 'exclude' && Object.hasOwn(projects, id)
          && projects[id].some(child => Object.hasOwn(rows, child) && decision(rows[child]) === 'include')) {
        (issues.conflict ??= []).push(index + 1);
      } else if (kind !== 'include' && kind !== 'exclude') {
        (issues[kind] ??= []).push(index + 1);
      }
    }
    const unknown = Object.keys(rows).filter(id => !ids.has(id)).length;
    if (unknown) issues.unknown = unknown;
    if (Object.keys(issues).length) findings.push({ document, ...issues });
  }
  return { items: items.length, findings };
}

try {
  const paths = process.argv.slice(2);
  requireInput(paths.length === 2);
  const result = check(...paths.map(path => JSON.parse(readFileSync(path, 'utf8'))));
  console.log(JSON.stringify(result));
  process.exitCode = result.findings.length ? 1 : 0;
} catch {
  console.log(JSON.stringify({ error: 'INVALID_INPUT' }));
  process.exitCode = 2;
}
