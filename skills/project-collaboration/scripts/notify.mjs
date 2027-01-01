// Same-user, default local Paseo daemon only. Never put brief contents in argv.
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { lstatSync, realpathSync, readFileSync, writeFileSync } from 'node:fs';

const home = homedir();
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
function check(ok) {
  if (!ok) throw new Error('blocked');
}
function privatePath(path, directory = false) {
  const s = lstatSync(path);
  check(realpathSync(path) === path && s.uid === process.getuid() &&
    !(s.mode & 0o077) && (directory ? s.isDirectory() : s.isFile() && s.nlink === 1));
}

function paseo(...args) {
  return execFileSync('paseo', [...args, '--home', join(home,'.paseo'), '--json'],
    {env:{HOME:home, PATH:process.env.PATH, PASEO_AGENT_ID:process.env.PASEO_AGENT_ID},
     encoding:'utf8', timeout:20000, stdio:['ignore','pipe','pipe']});
}

function verify(route, spaces, agents) {
  const {project, name, workspaceId, agentId} = route;
  check([project,name,workspaceId,agentId].every(x => typeof x === 'string' && x.trim()));
  check(uuid.test(agentId));
  const matches = spaces.filter(w => w.project === project && w.name === name);
  check(matches.length === 1 && matches[0].workspaceId === workspaceId);
  const people = agents.filter(a => a.id === agentId);
  check(people.length === 1 && people[0].workspaceId === workspaceId);
  const cwd = people[0].cwd;
  check((cwd.startsWith('~/') ? resolve(home,cwd.slice(2)) : cwd) === matches[0].cwd);
}

function notify(id, event) {
  check(!process.env.PASEO_HOST && (!process.env.PASEO_HOME || resolve(process.env.PASEO_HOME) === join(home,".paseo")));
  const outbound = /^(request|answer-[1-9]\d*|verified|reopen-[1-9]\d*)$/.test(event);
  check(uuid.test(id) && (outbound || /^(accepted|completed|(?:progress|blocked|question|completed)-[1-9]\d*)$/.test(event)));
  const dir = join(home,'.local/state/project-handoffs',id);
  privatePath(dir,true);
  const path = join(dir,'route.json');
  privatePath(path);
  privatePath(join(dir,'brief.md'));
  const {host,from,to} = JSON.parse(readFileSync(path,'utf8'));
  check(host === 'local' && from.project !== to.project && from.workspaceId !== to.workspaceId);
  const [sender,recipient] = outbound ? [from,to] : [to,from];
  check(process.env.PASEO_AGENT_ID === sender.agentId);
  const spaces = JSON.parse(paseo('workspace','ls','--background'));
  const agents = JSON.parse(paseo('ls','--global','--background'));
  verify(from,spaces,agents);
  verify(to,spaces,agents);

  // Claim before sending. A crash or transport error needs manual reconciliation.
  const claim = join(dir,event+'.json');
  const record = {id,event,at:new Date().toISOString(),from:sender.agentId,to:recipient.agentId};
  writeFileSync(claim,JSON.stringify(record),{flag:'wx',mode:0o600});
  paseo('send',recipient.agentId,'--behavior','queue','--no-wait',
    'project-collaboration '+id+' '+event);
  writeFileSync(claim+'.sent',new Date().toISOString(),{flag:'wx',mode:0o600});
}

try {
  notify(...process.argv.slice(2));
} catch {
  console.error('전송 보류 또는 결과 미확인. 경로, 양쪽 세션, 이벤트 기록과 실제 수신을 대조하세요.');
  process.exitCode = 1;
}
