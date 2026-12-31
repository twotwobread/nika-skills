import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

function run(t, kind, review, figures) {
  const dir = mkdtempSync(join(tmpdir(),'design ; '));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  writeFileSync(join(dir,'review.json'),JSON.stringify(review));
  const args = [resolve('skills/career/scripts/check-design.mjs'),kind,'review.json'];
  if (figures !== undefined) {
    writeFileSync(join(dir,'visuals.json'), JSON.stringify({figures}));
    args.push('visuals.json');
  }
  const result = spawnSync(process.execPath,args,{cwd:dir,encoding:'utf8'});
  assert.ok([0,1].includes(result.status),result.stderr);
  assert.equal(result.stderr,"");
  assert.equal(result.status,JSON.parse(result.stdout).complete ? 0 : 1);
  return JSON.parse(result.stdout);
}

const document = {
  source:'drive', reference:'R1 p2', observed:'역할을 제목 아래에 배치',
  applied:'담당 범위는 프로젝트 바로 아래', adapted:'제품명 대신 기능명',
  compared:'실제 크기에서 기간과 제목이 겹치지 않음', passed:true
};
const diagram = {...document,id:'a',layout:'control-loop',page:2};
const plan = [{id:'a',page:2,question:'누가 상태를 조정하는가?'}];

test('document review accepts a selected reference or a documented fallback',t=>{
  const ok={complete:true,figures:0};
  assert.deepEqual(run(t,'resume',{document}),ok);
  assert.deepEqual(run(t,'resume',{document:{...document,source:'provided'}}),ok);
  assert.deepEqual(run(t,'resume',{document:{...document,source:'bundle',reason:'offline'}}),ok);
});
test('incomplete visual evidence and failed reviews do not pass or expose private content',t=>{
  for (const change of [{source:'bundle'},{observed:' '},{applied:null},{adapted:''},{passed:false},{compared:''},{reference:' '},{source:'unknown'}]) {
    const out=run(t,'resume',{document:{...document,...change}});
    assert.equal(out.complete,false);
    assert.ok(!JSON.stringify(out).includes('R1 p2'));
  }
});
test('portfolio pairs every diagram with its actual page and selected layout',t=>{
  assert.deepEqual(run(t,'portfolio',{document,figures:[diagram]},plan),{complete:true,figures:1});
  for(const figures of [[],[diagram,diagram],[{...diagram,page:3}],[{...diagram,id:'other'}],
    [{...diagram,layout:'invalid'}],[{...diagram,passed:false}],null]){
    assert.equal(run(t,'portfolio',{document,figures},plan).complete,false);
  }
  assert.equal(run(t,'portfolio',{document,figures:[diagram]},[...plan,...plan]).complete,false);
});

test('custom diagrams explain why a built-in layout cannot answer the question',t=>{
  const custom={...diagram,layout:'custom'};
  const check=row=>run(t,'portfolio',{document,figures:[row]},plan).complete;
  assert.equal(check(custom),false);
  assert.equal(check({...custom,customReason:'시간에 따른 권한 전이를 읽어야 함'}),true);
});

test('invalid review input reports a stable error without disclosing the private path',()=>{
  const output=spawnSync(process.execPath,['skills/career/scripts/check-design.mjs','resume','missing-review.json'],{encoding:'utf8'});
  assert.equal(output.status,2);
  assert.equal(output.stderr,'');
  assert.deepEqual(JSON.parse(output.stdout),{complete:false,issues:['INPUT']});
});

test('portfolio rejects questions used as evidence and empty questions',t=>{
  const check = (row, question) => run(t,'portfolio',{document,figures:[row]},[{...plan[0],question}]);
  assert.deepEqual(check(diagram,' '),{complete:false,issues:['PLAN']});
  for (const key of ['observed','applied','adapted','compared']) {
    assert.deepEqual(check({...diagram,[key]:'ＡＰＩ 응답 경로'},'api 응답\u200b 경로?'),
      {complete:false,issues:['COPIED_QUESTION']});
  }
});

test('shared design references still require figure-specific observations or applications',t=>{
  const figures = [...plan,{id:'b',page:3,question:'어디서 요청을 검증하는가?'}];
  const second = {...diagram,id:'b',page:3,observed:diagram.observed+'!',adapted:'진입점을 왼쪽에 배치'};
  const check = row => run(t,'portfolio',{document,figures:[diagram,row]},figures);
  assert.deepEqual(check(second),{complete:false,issues:['REPEATED_REVIEW']});
  assert.deepEqual(check({...second,applied:'검증 실패 경로를 아래로 분리'}),{complete:true,figures:2});
});
