'use strict';
// Run with node tests/permissions.cjs. The prototype is self-contained, so exercise
// the same model that ships in the HTML and stop before browser initialization.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const assert = require('node:assert/strict');
const html = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
const model = html.match(/<script>([\s\S]+?)const \$=id=>/);
assert(model, 'HTML에서 권한 모델을 찾을 수 없습니다.');
function checkPermissions() {
  const k=defaultRole, u='internal/ops/users', keys='internal/ops/keys', other='role/internal/security/admin';
  const stats=()=>grantTotals(projectTree(k,state.grants[k]));
  const test=(name,proc)=>{state=blankState();state.key=k;proc();console.log('OK',name)};
  test('15개 역할과 6개 워크스페이스 범위, 작업과 API 1대1 및 요청 경로',()=>{
   assert.equal(Object.keys(roleResources).length,15);
   assert.equal(Object.keys(catalogs).length,6);
   let unique=new Set();
   for(const [role,rows] of Object.entries(roleResources)){
    assert(checkGrants(role,state.grants[role]));
    for(const p of rows){
     assert.equal(p.scope,role.split('/').slice(1,3).join('/'));
     assert(p.tasks.every(t=>t.actions.length>0));
     for(const a of pageOps(p)){
      const x=a.api;
      assert.equal(apiRegistry.get(x.key),x);
      assert(x.path.startsWith('/api/'+p.scope+'/'));
      assert(x.request.length&&x.response.length);
      for(const f of x.request)assert.equal(typeof f,'string');
      for(const param of x.path.split('{').slice(1))assert(x.request.includes(param.split('}')[0]));
      unique.add(x);
     }
    }
   }
   assert.equal(unique.size,apiRegistry.size);
   assert.equal(unique.size,161);
   assert.deepEqual(stats(),{pages:5,tasks:8,actions:19,apis:15});
  });
  test('부분 부여, 자동 포함 및 적용 취소',()=>{
   const d=newGrantDraft(k),copy=clone(state.grants);
   chooseGrants(d,[keys+':1:1'],true);
   assert.deepEqual([...changedGrants(d)],[keys+':1:1',keys]);saveGrants(d);
   assert.deepEqual(stats(),{pages:6,tasks:9,actions:20,apis:16});
   assert(rollback());assert.deepEqual(state.grants,copy);
  });
  test('명시적 페이지 접근과 자동 포함의 차이',()=>{
   const d=newGrantDraft(k);
   chooseGrants(d,[keys+':1:1'],true);chooseGrants(d,[keys+':1:1'],false);assert(!changedGrants(d).size);
   chooseGrants(d,[keys,keys+':1:1'],true);chooseGrants(d,[keys+':1:1'],false);assert.deepEqual([...changedGrants(d)],[keys]);
   chooseGrants(d,[keys+':1:1'],true);chooseGrants(d,[keys],false);assert(!changedGrants(d).size);
   chooseGrants(d,[keys],true);saveGrants(d);assert.deepEqual(stats(),{pages:6,tasks:8,actions:19,apis:15});
  });
  test('업무 전체 선택과 필드 검색',()=>{
   const d=newGrantDraft(k);d.q='발급 요청';
   const ids=grantGroups(d).flatMap(pageOps).map(a=>a.id);
   assert.deepEqual(ids,[keys+':1:0',keys+':1:1']);
   d.q='POST api-keys/requests reason createdAt';
   assert.deepEqual(grantGroups(d).flatMap(pageOps).map(a=>a.id),[keys+':1:1']);
   chooseGrants(d,ids,true);saveGrants(d);assert.deepEqual(stats(),{pages:6,tasks:9,actions:21,apis:17});
  });
  test('4개 업무 경로가 2개의 동일 API를 재사용',()=>{
   const d=newGrantDraft(k);d.q='변경 이력 조회';
   const ids=grantGroups(d).flatMap(pageOps).map(a=>a.id);
   assert.equal(ids.length,8);chooseGrants(d,ids,true);assert.equal(impactReport(d).affected.size,2);
   saveGrants(d);assert.deepEqual(stats(),{pages:5,tasks:12,actions:27,apis:17});
  });
  test('업무 회수 후 다른 두 업무가 사용자 상세 조회 유지',()=>{
   const d=newGrantDraft(k,true);chooseGrants(d,[u+':0:0',u+':0:1'],true);
   const r=impactReport(d);
   assert.equal(r.remaining.get('GET /api/internal/ops/users/{id}').length,2);
   assert.equal(r.affected.size,1);
   saveGrants(d);assert.deepEqual(stats(),{pages:5,tasks:7,actions:17,apis:14});
   assert(state.logs[0].text.includes('사용자 등록·수정'));
  });
  test('검색에 없는 경로까지 페이지 하위 전체 회수, 기존 선택 복원',()=>{
   const d=newGrantDraft(k,true);d.q='PATCH';chooseGrants(d,[u+':1:2'],true);chooseGrants(d,[u],true);
   assert.equal(changedGrants(d).size,9);chooseGrants(d,[u],false);assert.equal(changedGrants(d).size,1);
   chooseGrants(d,[u],true);saveGrants(d);assert.deepEqual(stats(),{pages:4,tasks:5,actions:11,apis:11});
  });
  test('같은 페이지 이름과 다른 워크스페이스 격리, 오래된 편집 차단',()=>{
   const d=newGrantDraft(k),e=newGrantDraft(k);
   assert(!chooseGrants(d,['partner/ops/keys','internal/security/reviews'],true));
   assert(!checkGrants(k,[keys+':1:0']));chooseGrants(d,[keys],true);chooseGrants(e,[keys+':1:0'],true);state.key=other;assert.throws(()=>saveGrants(d));
   state.key=k;saveGrants(d);assert.throws(()=>saveGrants(e));
  });
  test('역할별 100회 무작위 선택과 회수 후 경로 무결성',()=>{
   let seed=57;const rnd=n=>(seed=seed*16807%2147483647)%n;
   for(const key of Object.keys(roleResources)){
    state.key=key;const order=grantOrder(key);
    for(let i=0;i<100;i++){
     const d=newGrantDraft(key,rnd(2)===0);
     for(let j=0;j<8;j++)chooseGrants(d,[order[rnd(order.length)]],!!rnd(2));
     const r=impactReport(d);
     assert.equal(Math.abs(r.after.size-r.before.size),r.affected.size);
     if(d.chosen.size)saveGrants(d);
     assert(checkGrants(key,state.grants[key]));
    }
   }
  });
}
runInNewContext(model[1] + '\n(' + checkPermissions.toString() + ')();', { assert, console }, {timeout: 30000});
