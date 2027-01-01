import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../skills/project-collaboration/scripts/notify.mjs', import.meta.url));
function fixture(t) {
  const home = mkdtempSync(join(realpathSync(tmpdir()), 'relay-'));
  t.after(() => rmSync(home, {recursive:true, force:true}));
  const id = randomUUID();
  const dir = join(home, '.local/state/project-handoffs', id);
  mkdirSync(dir, {recursive:true, mode:0o700});
  const put = (name, data) => writeFileSync(join(dir, name), data, {mode:0o600});
  const get = name => readFileSync(join(dir, name), 'utf8');
  const [from, to] = ['ledger','journal'].map(project => ({
    project, name: project+' coordinator', workspaceId:'wks_'+project, agentId:randomUUID()
  }));
  const workspaces = [from,to].map(({agentId,...w}) => ({...w,cwd:join(home,w.project)}));
  const agents = [from,to].map(w => ({id:w.agentId,workspaceId:w.workspaceId,cwd:'~/'+w.project}));
  put('route.json', JSON.stringify({host:'local',from,to}));
  put('brief.md','AI 에이전트는 왜 자꾸 퇴근할까? 지시만으로 다음 작업이 시작되지 않았다. PRIVATE_CANARY');
  put('sent','');
  writeFileSync(join(home,'paseo'), `#!/usr/bin/env node
const fs=require('node:fs'), args=process.argv.slice(2);
if(args.includes('send')) {
  fs.appendFileSync('sent',JSON.stringify(args)+'\\n');
  if(fs.existsSync("fail")) process.exit(1);
} else console.log(fs.readFileSync(args.includes('workspace')?'ws':'agents','utf8'));
`,{mode:0o700});
  function send(w,event,fail=false) {
    if(fail) put("fail","1");
    put('ws',JSON.stringify(workspaces));
    put('agents',JSON.stringify(agents));
    return spawnSync(process.execPath,[script,id,event],{cwd:dir,encoding:'utf8',
      env:{HOME:home,PATH:home+':'+process.env.PATH,PASEO_AGENT_ID:w.agentId}}).status;
  }
  return {send,get,put,from,to,agents,workspaces,home};
}

test('기획부터 추가 조사, 결정 질문, 회신과 재개까지 기존 두 세션만 사용', t => {
  const {send,get,put,from,to,home}=fixture(t);
  const git = (...args)=>execFileSync('git',args,{cwd:home,encoding:'utf8'}).trim();
  git('init','-q');
  writeFileSync(join(home,'history'),'514 독립 검증 실패 후 재작업\n517 worktree 분리\n522 스킬 정리');
  git('add','history');
  git('-c','user.name=writer','-c','user.email=w@example.invalid','commit','-qm','history');
  assert.equal(send(from,'request'),0);
  assert.equal(send(to,'accepted'),0);
  put('evidence.md',git('rev-parse','HEAD')+'\n'+git('show','HEAD:history'));
  put('questions.md','1. 왜 예약과 인계를 함께 썼나?');
  assert.equal(send(to,'question-1'),0);
  put('answers.md','1. 예약으로 다시 깨우고 인계 기록으로 다음 동작을 복원했다.');
  assert.equal(send(from,'answer-1'),0);
  assert.equal(send(from,'request'),1);
  put('result.md',get('answers.md')+'\n'+get('evidence.md'));
  assert.equal(send(to,'completed'),0);
  assert.ok(get('result.md').includes(git('rev-parse','HEAD')));
  assert.equal(git('diff','HEAD'),'');
  assert.equal(send(from,'verified'),0);
  const sent=get('sent').trim().split('\n').map(line=>JSON.parse(line));
  assert.deepEqual(sent.map(a=>a[a.indexOf('send')+1]),[to,from,from,to,from,to].map(w=>w.agentId));
  for(const a of sent) {
    assert.ok(a.includes('--no-wait'));
    assert.equal(a[a.indexOf('--behavior')+1],'queue');
    assert.ok(!a.join(' ').includes('PRIVATE_CANARY'));
  }
});

test('대상 누락, 동명 공간, 다른 세션과 호스트는 전송하지 않는다',t=>{
  const {send,from,to,agents,workspaces,get,put}=fixture(t);
  agents.pop();
  assert.equal(send(from,'request'),1);
  agents.push({id:to.agentId,workspaceId:to.workspaceId,cwd:'~/journal'});
  workspaces.push({...workspaces[1],workspaceId:'other'});
  assert.equal(send(from,'request'),1);
  workspaces.pop();
  assert.equal(send(to,'request'),1);
  put('route.json',JSON.stringify({host:'elsewhere',from,to}));
  assert.equal(send(from,'request'),1);
  assert.equal(get('sent'),'');
});

test('전송 결과가 불명확해도 재실행 시 중복 방지',t=>{
  const {send,from,get}=fixture(t);
  assert.equal(send(from,'request',true),1);
  assert.equal(send(from,'request'),1);
  assert.equal(get('sent').trim().split('\n').filter(Boolean).length,1);
});
