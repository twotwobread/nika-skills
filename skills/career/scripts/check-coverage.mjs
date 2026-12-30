// Compare local inventory, decisions and optional selection records. Never print their IDs or contents.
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

function check({ projects, profile, documents }, choices, plan) {
  requireInput(object(projects) && Object.keys(projects).length && Array.isArray(profile) && profile.length);
  requireInput(Array.isArray(documents) && documents.length && new Set(documents).size === documents.length
    && documents.every(name => ['resume', 'portfolio'].includes(name)));
  requireInput(object(choices) && Object.keys(choices).every(name => documents.includes(name) && object(choices[name])));

  const items = [];
  const indices = new Map();
  for (const [project, experiences] of Object.entries(projects)) {
    requireInput(Array.isArray(experiences));
    items.push(project);
    for (const id of experiences) indices.set(id, items.push(id));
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
  const result = { items: items.length, findings };
  if (plan !== undefined) result.unmatched = checkSelection(plan, documents, indices, choices, findings);
  return result;
}

try {
  const paths = process.argv.slice(2);
  requireInput(paths.length === 2 || paths.length === 3);
  const result = check(...paths.map(path => JSON.parse(readFileSync(path, 'utf8'))));
  console.log(JSON.stringify(result));
  process.exitCode = result.findings.length ? 1 : 0;
} catch {
  console.log(JSON.stringify({ error: 'INVALID_INPUT' }));
  process.exitCode = 2;
}

function nonempty(text) {
  return typeof text === 'string' && text.trim().length > 0;
}

function checkSelection(plan, documents, indices, choices, findings) {
  requireInput(object(plan) && Array.isArray(plan.requirements) && object(plan.matches));
  requireInput(Object.keys(plan).every(key => ['requirements', 'matches', ...documents].includes(key)));
  const required = new Set(plan.requirements);
  requireInput(required.size && required.size === plan.requirements.length
    && plan.requirements.every(id => nonempty(id) && id === id.trim()));
  const covered = new Set();
  const issues = {};
  const extras = Object.keys(plan.matches).filter(id => !indices.has(id)).length;
  if (extras) issues.unknown = extras;
  for (const [id, index] of indices) {
    if (!Object.hasOwn(plan.matches, id)) {
      (issues.missing ??= []).push(index);
      continue;
    }
    const row = plan.matches[id];
    const included = documents.some(doc => decision(choices[doc]?.[id]) === 'include');
    if (object(row) && nonempty(row.why) && (!included || nonempty(row.evidence))
        && Array.isArray(row.direct) && Array.isArray(row.adjacent)) {
      const refs = [...row.direct, ...row.adjacent];
      if (new Set(refs).size === refs.length && refs.every(ref => required.has(ref))) {
        for (const ref of refs) covered.add(ref);
        continue;
      }
    }
    (issues.invalid ??= []).push(index);
  }
  if (Object.keys(issues).length) findings.push({ document: 'matches', ...issues });

  const shared = new Map();
  for (const document of documents) {
    const tasks = plan[document];
    requireInput(Array.isArray(tasks));
    const seen = new Set();
    const errors = {};
    for (const task of tasks) {
      requireInput(object(task) && nonempty(task.id));
      const index = indices.get(task.id);
      if (!index) {
        errors.unknown = (errors.unknown ?? 0) + 1;
        continue;
      }
      const other = shared.get(task.id);
      if (seen.has(task.id)) (errors.duplicate ??= []).push(index);
      else if (decision(choices[document]?.[task.id]) !== 'include') (errors.conflict ??= []).push(index);
      else if (!nonempty(task.title) || !nonempty(task.claim)) (errors.invalid ??= []).push(index);
      else if (other && (other.title !== task.title || other.claim !== task.claim)) {
        (errors.mismatch ??= []).push(index);
      } else shared.set(task.id, task);
      seen.add(task.id);
    }
    for (const [id, index] of indices) {
      if (!seen.has(id) && decision(choices[document]?.[id]) === 'include') (errors.missing ??= []).push(index);
    }
    if (Object.keys(errors).length) findings.push({ document, ...errors });
  }
  return required.size - covered.size;
}
