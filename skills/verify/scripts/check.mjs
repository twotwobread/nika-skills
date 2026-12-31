// Check coverage of a frozen plan. The caller inspects the underlying evidence.
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';

const observedStatuses = new Set(['PASS', 'FAIL', 'INCONCLUSIVE']);
const statuses = new Set([...observedStatuses, 'BLOCKED', 'NOT RUN']);
const validText = value => typeof value === 'string' && value.trim().length > 0;
const validId = value => validText(value) && value === value.trim();

function hasEvidence({dir, inputs}, path) {
  if (!validText(path) || isAbsolute(path)) return false;
  const file = realpathSync(resolve(dir, path));
  const local = relative(dir, file);
  if (isAbsolute(local) || local === '..' || local.startsWith('..' + sep)) return false;
  const stat = statSync(file);
  if (!stat.isFile() || !stat.size) return false;
  const candidates = inputs.filter(input => input.length === stat.size);
  if (!candidates.length) return true;
  const bytes = readFileSync(file);
  return !candidates.some(input => input.equals(bytes));
}

function evaluate({target, required, expected}, results, context) {
  if (!validId(target) || !Array.isArray(required) || !required.length ||
      !required.every(validId) || new Set(required).size !== required.length) {
    throw new Error('Invalid target or required check IDs');
  }
  if (context.handoff && (!expected || typeof expected !== 'object' || Array.isArray(expected) ||
      !required.every(id => Object.hasOwn(expected, id) && validText(expected[id])))) {
    throw new Error('Expected a non-empty expectation for every required ID');
  }
  if (!Array.isArray(results)) throw new Error('Expected an array of observations');
  const missing = new Set(required);
  const seen = new Set();
  const pending = [];
  for (const row of results) {
    const {id, status, observed, evidence} = row;
    if (!validId(id) || seen.has(id) || row.target !== target ||
        !statuses.has(status) ||
        !validText(observed) || (observedStatuses.has(status) && !hasEvidence(context, evidence))) {
      throw new Error(`Invalid, repeated or stale observation at row ${seen.size + 1}`);
    }
    seen.add(id);
    missing.delete(id);
    if (status !== 'PASS') pending.push({id, status});
  }
  for (const id of missing) pending.push({id, status: 'NOT RUN'});
  return {ready: pending.length === 0, pending};
}

try {
  const paths = process.argv.slice(2);
  const handoff = paths[0] === '--handoff';
  if (handoff) paths.shift();
  if (paths.length !== 2) throw new Error('Usage: node check.mjs [--handoff] PLAN.json RESULTS.json');
  const inputs = paths.map(path => readFileSync(path));
  const [plan, results] = inputs.map(bytes => JSON.parse(bytes.toString('utf8')));
  const summary = evaluate(plan, results, {
    handoff, inputs, dir: realpathSync(dirname(paths[1]))
  });
  console.log(JSON.stringify(summary));
  process.exitCode = summary.ready ? 0 : 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
