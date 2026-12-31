// Validate review records only. Never echo paths, source names or candidate data.
import { readFileSync } from 'node:fs';

const layouts = new Set([
  'system-overview', 'deployment', 'control-loop', 'parallel-processing',
  'before-after', 'shared-resource', 'data-pipeline', 'custom'
]);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;

const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{Cf}]/gu,'');
const evidence = ['observed','applied','adapted','compared'];

function reviewed(row) {
  return ['drive', 'provided', 'bundle'].includes(row?.source) &&
    (row.source !== 'bundle' || nonempty(row.reason)) &&
    ['reference',...evidence].every(key => nonempty(row[key])) &&
    row.passed === true;
}

function check(kind, record, plan) {
  const issues = new Set();
  if (!reviewed(record?.document)) issues.add('DOCUMENT_REVIEW');
  const remaining = new Map();
  if (kind === 'portfolio') {
    if (!Array.isArray(plan?.figures) || !plan.figures.length) return {complete:false,issues:['PLAN']};
    for (const figure of plan.figures) {
      if (!nonempty(figure?.id) || remaining.has(figure.id) ||
          !nonempty(figure.question) || !normalize(figure.question) ||
          !Number.isInteger(figure.page) || figure.page < 1) return {complete:false,issues:['PLAN']};
      remaining.set(figure.id,figure);
    }
    const pairs = new Set();
    if (!Array.isArray(record?.figures)) issues.add('FIGURE_LIST');
    else for (const row of record.figures) {
      const figure = remaining.get(row?.id);
      if (!figure || figure.page !== row.page) issues.add('FIGURE_MISMATCH');
      remaining.delete(row?.id);
      if (!reviewed(row) || evidence.some(key => !normalize(row[key]))) {
        issues.add('FIGURE_REVIEW');
      } else if (figure) {
        if (evidence.some(key => normalize(row[key]) === normalize(figure.question))) {
          issues.add('COPIED_QUESTION');
        }
        const pair = JSON.stringify([normalize(row.observed), normalize(row.applied)]);
        if (pairs.has(pair)) issues.add('REPEATED_REVIEW');
        pairs.add(pair);
      }
      if (!layouts.has(row?.layout) || (row.layout === 'custom' && !nonempty(row.customReason))) issues.add('LAYOUT');
    }
    if (remaining.size) issues.add('MISSING_FIGURE');
  }
  return issues.size ? {complete:false,issues:[...issues]} : {complete:true,figures:plan?.figures.length ?? 0};
}

const read = file => JSON.parse(readFileSync(file,'utf8'));
const [kind,review,visuals] = process.argv.slice(2);
try {
  if (!['resume','portfolio'].includes(kind) || process.argv.length !== (kind === 'resume' ? 4 : 5)) {
    throw new TypeError();
  }
  const result = check(kind,read(review),visuals ? read(visuals) : null);
  console.log(JSON.stringify(result));
  process.exitCode = result.complete ? 0 : 1;
} catch {
  console.log(JSON.stringify({complete:false,issues:['INPUT']}));
  process.exitCode = 2;
}
