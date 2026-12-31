import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

const drawing = '<mxfile><diagram><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="a" parent="1" vertex="1" value="Client"><mxGeometry width="90" height="50"/></mxCell><mxCell id="b" parent="1" vertex="1" value="API"><mxGeometry x="140" width="90" height="50"/></mxCell><mxCell id="e" parent="1" edge="1" source="a" target="b"><mxGeometry relative="1"/></mxCell></root></mxGraphModel></diagram></mxfile>';
const svg = '<svg xmlns="http://www.w3.org/2000/svg"><text>Client → API</text></svg>';
function setup(t) {
  const dir = mkdtempSync(join(tmpdir(),'visual test '));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const put=(file,body)=>writeFileSync(join(dir,file),body);
  const figure={id:'D1',kind:'flow',question:'누가 호출하는가?',page:1,source:'a.drawio',svg:'a.svg'};
  put('a.drawio',drawing);
  put('a.svg',svg);
  put('a.mmd','sequenceDiagram\n Client->>API: request');
  put('p.typ','#image(bytes('+JSON.stringify(svg)+'),format:"svg")');
  return {put,figure,run(figures=[figure]){
    put('plan.json',JSON.stringify({typ:'p.typ',figures}));
    const p=spawnSync('python3',[resolve('skills/write-portfolio/scripts/check-visualizations.py'),'plan.json'],{cwd:dir,encoding:'utf8'});
    assert.equal(p.error,undefined);
    assert.ok([0,1].includes(p.status),p.stderr);
    return [p.status, JSON.parse(p.stdout)];
  }};
}
test('editable structure and optional sequence engines', t=>{
  const {run,figure}=setup(t);
  assert.equal(run()[0],0);
  assert.equal(run([{...figure,kind:'sequence',source:'a.mmd'}])[0],0);
});
test('reject wrong formats, missing files, outside paths and empty plans',t=>{
  const {run,figure}=setup(t);
  for(const kind of ['system','context','container','deployment','comparison','zoom','pipeline','complex-flow','unknown'])
    assert.equal(run([{...figure,kind,source:'a.mmd'}])[0],1);
  for(const change of [{source:'../a.drawio'},{svg:'missing.svg'},{page:0},{question:''}])
    assert.equal(run([{...figure,...change}])[0],1);
  assert.equal(run([])[0],1);
  assert.equal(run([figure,figure])[0],1);
});
test('reject fake diagrams, broken edges, unsafe or unmatched SVG', t=>{
  const {put,run}=setup(t);
  for(const xml of ['<broken','<mxfile/>',drawing.replace('target="b"','target="missing"'),drawing.replaceAll('vertex="1"','vertex="1" style="shape=image;image=data:image/png,abc"')]){
    put('a.drawio',xml);
    assert.equal(run()[0],1);
  }
  put('a.drawio',drawing);
  put('a.svg','<svg><script>alert(0)</script></svg>');
  assert.equal(run()[0],1);
  put('a.svg',svg);
  put('p.typ','different');
  assert.equal(run()[0],1);
});
test('system overview needs an editable scope containing connected components',t=>{
  const {put,run,figure}=setup(t);
  put('a.drawio', drawing);
  assert.equal(run([{...figure,kind:'system',roles:{a:'Client',b:'API'}}])[0], 1);
  put('a.drawio',drawing.replace('<mxCell id="a"', '<mxCell id="p" value="Service" parent="1" vertex="1"><mxGeometry width="320" height="200"/></mxCell><mxCell id="a"').replace('id="b" parent="1"', 'id="b" parent="p"'));
  assert.equal(run([{...figure,kind:'system',roles:{a:'Client',b:'API'}}])[0], 0);
});
test('component roles must be visible in the diagram and export, not just the plan', t=>{
  const {put,figure,run}=setup(t);
  const structural={...figure,kind:'pipeline'};
  const roles={a:'문서 제출',b:'작업 접수'};
  const visible=drawing.replace('value="Client"','value="문서 제출"').replace('value="API"','value="작업 접수&#10;API"');
  const exported=svg.replace('Client → API','문서 제출 → 작업 접수');
  assert.equal(run([structural])[0],1);
  put('a.drawio',visible);
  assert.equal(run([{...structural,roles}])[0],1);
  put('a.svg',exported);
  put('p.typ','#image(bytes('+JSON.stringify(exported)+'),format:"svg")');
  assert.equal(run([{...structural,roles}])[0],0);
  assert.equal(run([{...structural,roles:{a:'문서 제출'}}])[0],1);
  put('a.drawio',drawing);
  assert.equal(run([{...structural,roles}])[0],1);
});
test('a declared technology alone cannot serve as the visible responsibility',t=>{
  const {put,figure,run}=setup(t);
  put('a.drawio', drawing.replace('value="API"', 'value="PostgreSQL"'));
  const exported=svg.replace('API', 'PostgreSQL');
  put('a.svg',exported);
  put('p.typ','#image(bytes('+JSON.stringify(exported)+'),format:"svg")');
  const item={...figure,kind:'container',roles:{a:'Client',b:'PostgreSQL'},technologies:['postgresql']};
  assert.equal(run([item])[0],1);
});
