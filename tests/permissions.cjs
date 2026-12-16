'use strict';
// 실행 파일과 동일한 권한 모델을 DOM 초기화 없이 검사한다.
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const assert=require('node:assert/strict');
const html=readFileSync(join(__dirname,'..','index.html'),'utf8');
const s=html.match(/<script>([\s\S]+?)<\/script>/)[1];
function block(start,end){
 const a=s.indexOf(start),b=s.indexOf(end,a);
 assert(a>=0&&b>a,start);
 return s.slice(a,b);
}
const src=s.slice(0,s.indexOf('const $=id=>'))+
 block('const explorerNames','function openExplorer')+
 block('function resourceCount(','function resourceOps(')+
 block('const accessLabels=','const axState=');
function verify(){
area='role';
const roles=Object.keys(state.links), policies=Object.values(state.policies);
assert.equal(roles.length,15);
assert.equal(policies.length,29);
assert.equal(Object.keys(workspaces).length,6);
for(const resources of Object.values(workspaces)){
 for(const r of resources){
  if(r.kind==='page')assert.equal(r.actions.length,0);
  if(r.kind==='task')assert(r.actions.length);
  for(const {api} of r.actions){
   assert.match(api.key,/^[A-Z]+ \//);
   assert(Array.isArray(api.request)&&Array.isArray(api.response));
  }
 }
}
for(const k of roles){
 const arr=effective(k).sort();
 assert(checkGrants(k,arr));
 assert.deepEqual(arr,[...new Set(state.links[k].flatMap(id=>state.policies[id].ids))].sort());

 assert.throws(()=>newGrantDraft(k));
 state.key=k;
 for(const p of Object.values(state.policies)){
  const remove=state.links[k].includes(p.key),pick=new Set([p.key]);
  if(scopeOf(k)!==scopeOf(p.key)||!remove&&p.ids.every(x=>arr.includes(x))){
   assert.throws(()=>commitPolicyLinks(k,pick,remove));continue;
  }
  const change=linkChange(k,pick,remove);
  commitPolicyLinks(k,pick,remove);assert.deepEqual(effective(k),change.next);
  if(remove)for(const id of change.kept)assert(effective(k).includes(id));
  assert(rollback());assert.deepEqual(effective(k).sort(),arr);
 }
}
console.log("15 roles and 435 policy combinations verified");
for(const k of Object.keys(explorerNames)){
 const rows=exploreData(k);
 for(const item of rows){if(item.jump)assert(targets[item.jump]);for(const row of item.rows){assert(row.name);if(row.jump)assert(targets[row.jump])}}
 console.log(k,rows.flatMap(x=>x.rows).length)
}
area='policy';state.key=state.remember.policy;
const fresh='policy/commerce/ops/test',d=newGrantDraft(fresh,false,'주문 조회 전용');
const scope=workspaces['commerce/ops'],task=scope.find(r=>r.name==='주문 조회'),page=scope.find(r=>r.name==='배송 관리');
assert.equal(relatedResources(task).length,3);
assert.equal(scope.filter(r=>r.name===task.name).length,1);
chooseGrants(d,task.units,true);assert.deepEqual(projectedGrants(d),task.units);
assert(checkGrants(fresh,task.units));assert(!checkGrants(fresh,['internal/ops/page/users']));
saveGrants(d);state.key=fresh;
assert.deepEqual(grantTotals(projectResources(fresh,state.policies[fresh].ids)),{pages:0,tasks:1,actions:2,apis:2});
const e=newGrantDraft(fresh);chooseGrants(e,page.units,true);saveGrants(e);
const f=newGrantDraft(fresh,true);chooseGrants(f,page.units,true);saveGrants(f);
assert.deepEqual(state.policies[fresh].ids,task.units);
rollback();
const g=newGrantDraft(fresh,true);chooseGrants(g,task.units,true);saveGrants(g);
assert.deepEqual(state.policies[fresh].ids,page.units);
rollback();
const h=newGrantDraft(fresh,true);chooseGrants(h,[task.units[0]],true);saveGrants(h);
assert.deepEqual(state.policies[fresh].ids,[page.id,task.units[1]]);
const creating=newGrantDraft("policy/internal/ops/sample",false,"샘플");
const pageOne=workspaces['internal/ops'].find(r=>r.kind==='page');
chooseGrants(creating,pageOne.units,true);
saveGrants(creating);assert.deepEqual(state.policies[creating.key].ids,pageOne.units);
console.log("Task only, page only, shared tasks, add, remove, partial, isolation, undo passed");

// alex의 직접 부여, 조직 부여, 중복 경로 및 역할이 없는 워크스페이스
const path=['alex','internal','ops',defaultRole];
assert.equal(accessOptions(0,[]).length,34);
assert.deepEqual(accessOptions(1,path).map(p=>p.id),['internal','commerce']);
assert.equal(accessOptions(2,path).find(w=>w.id==='security').empty,true);
assert.equal(accessOptions(3,['alex','internal','security']).length,0);
const rows=accessOptions(3,path);
assert.deepEqual(rows.map(r=>r.note),['직접 부여','직접 부여 · 백엔드팀 소속','데이터팀 소속']);
const leaves=accessOptions(4,path);
assert.deepEqual(grantTotals(leaves.map(x=>x.resource)),{pages:5,tasks:8,actions:19,apis:15});
assert(leaves.every(x=>x.sources.length&&x.sources.every(p=>state.links[defaultRole].includes(p.key))));
assert(leaves.some(x=>accessMatch(x,'get /api/internal/ops/users')));
assert.equal(accessOptions(4,['alex','commerce','ops',defaultRole]).length,0);
const dev=rows[1].id;
state.data[dev]=saved(dev).filter(u=>u!=='alex');
assert.equal(accessOptions(3,path).find(x=>x.id===dev).note,'백엔드팀 소속');
state.data[groupKey(dev)]=[];
assert(!accessOptions(3,path).some(x=>x.id===dev));
const key=keyForPlatform('internal');
state.data[key]=saved(key).filter(u=>u!=='alex');
for(const i of [2,3,4])assert.equal(accessOptions(i,path).length,0);
state=blankState();syncPolicies();
const policy=leaves.find(x=>x.name==='사용자 관리').sources[0].key;
state.key=policy;
const draft=newGrantDraft(policy);
const history=workspaces['internal/ops'].find(x=>x.name==='사용자 변경 이력 조회');
chooseGrants(draft,[history.units[0]],true);
assert(!accessOptions(4,path).some(x=>x.id===history.id));
saveGrants(draft);
const row=accessOptions(4,path).find(x=>x.id===history.id);
assert.equal(row.note,'작업 1/2개');
assert.equal(row.sources[0].key,policy);
assert(rollback());
assert(!accessOptions(4,path).some(x=>x.id===history.id));
console.log('Permission paths, sources, membership, partial grants and rollback passed');
}
runInNewContext(src+'\n('+verify.toString()+')()', {assert,console,area:'role'},{timeout:10000});
