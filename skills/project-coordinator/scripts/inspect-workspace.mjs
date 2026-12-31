// Emit only metadata, never patch contents, agent prompts or terminal output.
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';

function run(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000 });
}
function list(...args) {
  const items = JSON.parse(run('paseo', [...args, '--json']));
  if (!Array.isArray(items)) throw new Error();
  return items;
}

try {
  const id = process.argv[2];
  if (process.argv.length !== 3 || !/^wks_[a-zA-Z0-9_-]+$/.test(id)) throw new Error();
  const spaces = list('workspace', 'ls', '--background');
  const matches = spaces.filter(w => w.workspaceId === id);
  if (matches.length !== 1) throw new Error();
  const { cwd, isolation } = matches[0];
  const root = realpathSync(cwd);
  const git = (...args) => run('git', ['-C', root, ...args]).trim();
  if (realpathSync(git('rev-parse', '--show-toplevel')) !== root) throw new Error();
  function sameRoot(path) {
    try { return realpathSync(path) === root; }
    catch (err) {
      // Paseo can retain unrelated registrations for removed directories.
      if (err.code === 'ENOENT') return false;
      throw err;
    }
  }
  const refs = spaces.filter(w => sameRoot(w.cwd));
  const agents = list('ls', '--global', '--background').filter(a =>
    refs.some(w => w.workspaceId === a.workspaceId) || (a.cwd && sameRoot(a.cwd)));
  const terminals = list('terminal', 'ls', '--workspace', id);
  console.log(JSON.stringify({
    workspaceId: id, cwd: root, isolation, branch: git('branch', '--show-current'),
    head: git('rev-parse', 'HEAD'), clean: !git('status', '--porcelain', '-uall'),
    workspaceRefs: refs.length, agents: agents.length, terminals: terminals.length
  }));
} catch {
  console.error('Workspace inspection incomplete. Check the selected host, CLI and Git paths.');
  process.exitCode = 2;
}
