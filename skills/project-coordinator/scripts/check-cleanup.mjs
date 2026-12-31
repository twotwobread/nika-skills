// A read-only consistency check. The caller must still verify live evidence.
import { readFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';

const sha = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const label = value => typeof value === 'string' && value.length > 0 && value === value.trim();
const flags = ['mergeInBase', 'checksPassed', 'evidencePreserved', 'cleanupAuthorized', 'privateBranch', 'outsideTarget'];

function check(input) {
  const { target: t, workspace: w, pr, remoteHead, otherOpenPRs } = input;
  const keys = ['workspaceId', 'cwd', 'branch', 'repo', 'base'];
  if (!keys.every(k => label(t[k]) && label(w[k])) ||
      ![pr.repo, pr.baseRefName, pr.headRefName, pr.state, w.isolation].every(label) ||
      !isAbsolute(t.cwd) || !isAbsolute(w.cwd) ||
      !sha(w.head) || !sha(pr.headRefOid) || !(remoteHead === null || sha(remoteHead)) ||
      ![otherOpenPRs, w.workspaceRefs, w.agents, w.terminals].every(count) ||
      ![pr.isCrossRepository, w.clean, ...flags.map(k => input[k])].every(v => typeof v === 'boolean')) {
    throw new Error('invalid snapshot');
  }
  const blocked = flags.filter(k => !input[k]);
  if (keys.some(k => t[k] !== w[k]) || w.isolation !== 'worktree') blocked.push('workspace');
  if (pr.repo !== t.repo || pr.isCrossRepository || pr.state !== 'MERGED' ||
      pr.baseRefName !== t.base || pr.headRefName !== t.branch || t.branch === t.base) blocked.push('pr');
  if (pr.headRefOid !== w.head || (remoteHead !== null && remoteHead !== w.head)) blocked.push('head');
  if (!w.clean || w.workspaceRefs !== 1 || w.agents || w.terminals || otherOpenPRs) blocked.push('inUse');
  return blocked;
}

try {
  if (process.argv.length !== 3) throw new Error('expected one snapshot');
  const blocked = check(JSON.parse(readFileSync(process.argv[2], 'utf8')));
  console.log(JSON.stringify({ ready: !blocked.length, blocked }));
  process.exitCode = blocked.length ? 1 : 0;
} catch {
  console.log(JSON.stringify({ ready: false, error: 'invalid snapshot' }));
  process.exitCode = 2;
}
