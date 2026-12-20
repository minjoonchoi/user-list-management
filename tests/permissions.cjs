'use strict';
// 별도 설치 없이 index.html에 포함된 실제 모델을 검사한다.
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
assert(!html.includes('접근 일괄 선택'));
assert(!html.includes('<span>접근</span>'));
for(const id of ['allMode','pathMode','userBack','axReset','unionRole','unionQ','unionMany']){
 assert.equal(html.split('id="'+id+'"').length,2,id);
}
assert(html.includes('type="checkbox" disabled aria-label='));
const src=s.slice(0,s.indexOf('const $=id=>'))+
 block('const esc=v=>','const vectors=')+
 block('function paintHit','const fieldHit')+
 block('function taskRow','function showGrants')+
 block('const grantViews=', 'function syncView')+
 block('const explorerNames','function openExplorer')+
 block('const accessLabels=','const axState=')+
 block('function personalRights(', 'const me=');
// 표에 대한 쓰기를 기록해 페이지 전환이나 Advanced 토글로 행이 재생성되는 회귀를 잡는다.
const matrixTest=src+block('function drawMatrix(', 'function syncMatrix(')+`
const grantDraft=newRights(defaultRole,false);
let writes=0,panel=null;
const list={
 dataset:{},scrollTop:87,querySelector:()=>({offsetHeight:42}),querySelectorAll:()=>[],
 getBoundingClientRect:()=>({top:0,bottom:400}),
 set innerHTML(html){writes++;assert(html.includes('class="rg-table"'))},
 insertAdjacentHTML(where,html){
  assert.equal(where,'beforeend');
  panel={outerHTML:html,remove(){panel=null}};
 }
};
const control={children:[],setAttribute(){}};
const $=id=>id==='rgList'?list:id==='rvPanel'?panel:control;
function syncMatrix(){}
drawMatrix();
switchView(grantDraft,true,'split');
assert(panel.outerHTML.includes(grantDraft.pages[0].id));
grantDraft.last=grantDraft.pages[1].id;
drawMatrix(true);
assert(panel.outerHTML.includes(grantDraft.last));
switchView(grantDraft,false,'split');
assert.equal(writes,1);
assert.equal(panel,null);
assert.equal(list.scrollTop,87);
`;
runInNewContext(matrixTest,{assert,icon:()=>""},{timeout:10000});
function verify(){
 {
 const before=JSON.stringify(state),base=personalRights('alex');
 assert(base.admin);
 assert.equal(base.roles.length,4);
 assert.equal(base.current.count,48);
 const [admin,dev,reader,commerce]=base.roles.map(x=>x.key);
 const reduced=personalRights('alex',new Set([admin]));
 const users=reduced.pages.find(p=>p.id==='internal/ops/users');
 const task=name=>users.actions.find(a=>a.api.name===name).id;
 assert.equal(reduced.current.count,37);
 assert.equal(reduced.current.rows.length,10);
 assert.equal(users.allowed.size,2);
 assert.equal(reduced.pages.find(p=>p.id==='internal/ops/orgs').open,false);
 assert.equal(checkPersonalApi(reduced,users.id,task('사용자 목록 조회')),200);
 assert.equal(checkPersonalApi(reduced,users.id,task('사용자 수정')),403);
 assert.equal(checkPersonalApi(reduced,'internal/ops/orgs',task('사용자 목록 조회')),403);
 assert.equal(checkPersonalApi(reduced,users.id,'unknown'),403);
 const only=personalRights('alex',new Set([admin,dev,commerce]));
 assert.equal(only.current.count,10);
 assert.equal(only.current.rows.length,3);
 assert.equal(only.current.roles.has(reader),true);
 assert.equal(personalRights('sarah',new Set([reader])).off.size,0);
 assert.equal(personalRights('sarah').admin,false);
 for(let mask=0;mask<16;mask++){
  const inactive=new Set(base.roles.filter((_,i)=>mask&(1<<i)).map(t=>t.key));
  const rights=personalRights('alex',inactive);
  const expected=new Set(base.roles.filter(t=>!inactive.has(t.key)).flatMap(t=>effective(t.key)));
  assert.equal(rights.current.count,expected.size);
  for(const p of rights.pages){
   assert.equal(p.open,p.actions.some(a=>expected.has(a.id)));
   for(const a of p.actions)assert.equal(checkPersonalApi(rights,p.id,a.id),expected.has(a.id)?200:403);
  }
 }
 assert.equal(JSON.stringify(state),before);
 console.log('All 16 home role combinations, page and API decisions, member mode and unchanged grants passed');
 }
 assert.deepEqual(Object.keys(grantViews),['inline','split','work']);
 assert.equal(preferredView(),'inline');
 const draft=newRights(defaultRole,false);
 assert.equal(matchingWork({...draft,q:'internal/ops/users-download',type:'read'}),'download');
 const toggle=ids=>'<input data-task="'+ids[0]+'">';
 const cell=(p,type)=>'<span data-group="'+type+'"></span>';
 for(const pages of Object.values(catalogs)){
  for(const p of pages){
   const left=pageMatrix(pages,'',row=>matrixRow(row,'',cell));
   const split=splitPanel(p,'',toggle,cell);
   assert.equal(left.match(/class="rg-page"/g).length,pages.length);
   assert.equal(left.match(/data-group=/g).length,pages.length*5);
   assert(left.includes('<div class="rg-mrow rg-heading"><span>페이지</span>'));
   for(const t of opKeys)assert(left.includes('<span>'+operations[t]+'</span>'));
   assert(!left.includes('data-task='));
   assert.deepEqual([...left.matchAll(/data-jump-page="([^"]+)"/g)].map(m=>m[1]),
    [...new Set(pages.map(row=>row.menu))].flatMap(menu=>pages.filter(row=>row.menu===menu).map(row=>row.id)));
   assert(!/data-jump-page|<select|rg-heading|rg-group/.test(split));
   assert(split.includes('data-pid="'+p.id+'"'));
   assert.equal(split.match(/data-group=/g).length,5);
   assert.equal(split.match(/data-task=/g).length,p.actions.length);
   for(const a of p.actions)assert(split.includes('data-task="'+a.id+'"'));
  }
  for(const type of opKeys){
   const work=workMarkup(pages,type,'',toggle,cell);
   assert.equal(work.match(/data-pid=/g).length,pages.length);
   for(const p of pages)for(const a of p.actions){
    assert.equal(work.includes('data-task="'+a.id+'"'),a.type===type);
   }
  }
 }
 console.log('Advanced split and per-operation rendering across all workspaces passed');
 const hasPage=(d,p)=>grantedPages(d.key,d.next).some(row=>row.id===p.id);
 const clearPage=(d,p)=>{
  for(const type of ['create','update','delete','download','read']){
   changeRights(d,workOf(p,type).map(a=>a.id),false);
  }
  assert(!hasPage(d,p));
 };
 for(const p of Object.values(catalogs).flat())for(const a of p.actions){
  assert.equal(a.workKey,p.key+'-'+a.type);
  if(a.derivedFrom){
   const origin=p.actions.find(source=>source.id===a.derivedFrom);
   assert.equal(origin.type,'read');assert.equal(origin.api.method,'GET');
   assert.equal(a.type,'download');assert.notEqual(a.id,origin.id);
   assert.deepEqual(a.api,{...origin.api,name:origin.api.name+' 다운로드'});
  }
  const row=taskRow(a);
  const summary=row.match(/<summary>(.*?)<\/summary>/)[1];
  assert.equal(summary,esc(a.api.name));
  assert(!row.includes(' open'));
  assert(row.includes('>'+esc(a.api.method)+'</span><code>'+esc(a.api.path)+'</code>'));
  assert(!row.includes('schema'));
  const advanced=taskRow(a,'','<input type="checkbox">');
  assert(!advanced.includes('<details')&&!advanced.includes('<summary'));
  assert(advanced.includes(esc(a.api.name)));
  assert(advanced.includes('>'+esc(a.api.method)+'</span><code>'+esc(a.api.path)+'</code>'));
 }
 console.log('Read-only disclosures and always visible Advanced method/path passed');
 assert.equal(Object.keys(catalogs).length,6);
 assert.equal(Object.values(catalogs).flat().length,34);
 assert.equal(Object.keys(state.grants).length,15);
 let checks=0;
 for(const key of Object.keys(state.grants)){
  state.key=key;
  const original=effective(key);
  assert(validRights(key,new Set(original)));
  assert.equal(new Set(grantOrder(key)).size,grantOrder(key).length);
  for(const p of grantCatalog(key)){
   for(const a of p.actions){
    assert(opKeys.includes(a.type));assert.match(a.api.key,/^[A-Z]+ \//);
    assert(Array.isArray(a.api.request)&&Array.isArray(a.api.response));
   }
   for(const op of opKeys){
    const ids=workOf(p,op).map(a=>a.id);if(!ids.length)continue;
    const names=workOf(p,op).map(a=>a.api.name);
    assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true,sensitivity:'base'})));
    const reads=workOf(p,'read').map(a=>a.id),write=['create','update','delete'].includes(op);
    const d=newRights(key,false);
    clearPage(d,p);
    assert(p.actions.every(a=>!d.next.has(a.id)));
    changeRights(d,ids,true);
    assert(hasPage(d,p)&&!d.next.has(p.id)&&ids.every(id=>d.next.has(id)));
    if(write){
     assert(reads.length&&reads.every(id=>d.next.has(id)));
     changeRights(d,reads,false);
     assert(reads.every(id=>d.next.has(id)));
    }else if(op==='download')assert(!reads.some(id=>d.next.has(id)));
    changeRights(d,ids,false);
    assert(!reads.some(id=>d.next.has(id)));
    assert(!hasPage(d,p)&&ids.every(id=>!d.next.has(id)));
    d.advanced=true;
    changeRights(d,[ids[0]],true);
    assert(hasPage(d,p)&&!d.next.has(p.id));
    if(write){
     assert.deepEqual(missingReads(key,d.next).map(p=>p.id),[p.id]);
     assert.throws(()=>saveRights(d));
     changeRights(d,[reads[0]],true);
     assert(validRights(key,d.next));
     assert.equal(reads.filter(id=>d.next.has(id)).length,1);
    }
    d.advanced=false;
    assert.equal(ids.filter(id=>d.next.has(id)).length,1);
    assert.deepEqual(effective(key),original);
    if(rightDiff(d).count){
     saveRights(d);
     assert.deepEqual(new Set(effective(key)),d.next);
     assert(rollback());assert.deepEqual(effective(key),original);
    }
    checks++;
   }
   const add=newRights(key,true);
   changeRights(add,p.actions.map(a=>a.id),false);
   assert.equal(rightDiff(add).count,0);
  }
 }
 console.log('15 roles, 6 workspaces, 34 pages, '+checks+' page-operation checks passed');
 state=blankState();state.key=defaultRole;
 // 전체 권한은 사용자별로 모든 유효한 경로를 합산한다.
 for(const person of people){
  const uid=subjectKey(person),data=userAccess(uid),all=userResults(data);
  const expected=new Set();
  for(const p of accessOptions(1,[uid]))for(const w of accessOptions(2,[uid,p.id])){
   for(const role of accessOptions(3,[uid,p.id,w.id])){
    for(const page of accessOptions(4,[uid,p.id,w.id,role.id])){
     for(const task of page.resource.actions)expected.add(task.id);
    }
   }
  }
  assert.equal(all.count,expected.size);
  assert.deepEqual(new Set(all.rows.flatMap(row=>row.actions.map(a=>a.id))),expected);
  for(const row of all.rows)for(const [task,routes] of row.byTask){
   assert(routes.length>0);
   assert.equal(new Set(routes.map(route=>route.key)).size,routes.length);
   for(const r of routes)assert(effective(r.role.key).includes(task));
  }
 }
 const alex=userAccess('alex'),filter=opts=>userResults(alex,opts);
 assert.equal(alex.roles.length,4);
 assert.equal(filter().count,48);
 assert.equal(filter().rows.length,11);
 assert.equal(filter({source:'org'}).count,22);
 assert.equal(filter({source:'direct'}).count,42);
 assert.equal(filter({multiple:true}).count,16);
 assert.equal(filter({scope:'commerce/ops'}).count,15);
 assert.equal(filter({scope:'commerce/ops',role:defaultRole}).count,0);
 assert.equal(filter({q:'백엔드팀',source:'direct'}).count,0);
 assert.equal(filter({q:'백엔드팀'}).count,14);
 const one=filter({q:'사용자 목록 조회'});
 assert.equal(one.count,1);
 assert.equal(one.rows[0].routes.size,4);
 assert.equal(filter({q:'GET /api/internal/ops/users'}).count,4);
 assert.equal(userResults(userAccess('julia')).count,0);
 const dev='role/internal/ops/dev';
 state.data[dev]=saved(dev).filter(id=>id!=='alex');
 assert.equal(userResults(userAccess('alex')).count,48);
 state.data['org/api']=saved('org/api').filter(id=>id!=='alex');
 assert(!userAccess('alex').roles.some(t=>t.key===dev));
 assert(userResults(userAccess('alex')).count<48);
 state=blankState();state.key=defaultRole;
 console.log('All users, role and organization paths, filters, duplicate grants and revocation passed');
 const path=['alex','internal','ops',defaultRole];
 assert.deepEqual(accessOptions(1,path).map(x=>x.id),['internal','commerce']);
 assert.deepEqual(accessOptions(3,path).map(r=>r.note),['직접 부여','직접 부여 · 백엔드팀 소속','데이터팀 소속']);
 assert.equal(accessOptions(3,['alex','internal','security']).length,0);
 assert.equal(accessOptions(4,['alex','commerce','ops',defaultRole]).length,0);
 const d=newRights(defaultRole,false),[users,orgs]=grantCatalog(defaultRole);
 const space=grantCatalog(defaultRole).find(p=>p.code==='workspaces');
 const only=newRights(defaultRole,false);
 only.advanced=true;
 const readId=workOf(space,'read')[0].id;
 changeRights(only,[readId],true);
 assert.equal(rightDiff(only).count,1);
 assert.equal(grantSummary(only.next),'페이지 5개 · 작업 18개');
 saveRights(only);
 assert(accessOptions(4,path).some(x=>x.id===space.id));
 const remove=newRights(defaultRole,false);
 changeRights(remove,[readId],false);
 saveRights(remove);
 assert.equal(grantSummary(effective(defaultRole)),'페이지 4개 · 작업 17개');
 assert(!accessOptions(4,path).some(x=>x.id===space.id));
 const grant=newRights(defaultRole,true);
 const idsOf=t=>workOf(space,t).map(a=>a.id);
 changeRights(grant,[idsOf('read')[0]],true);
 changeRights(grant,idsOf('create'),true);
 changeRights(grant,idsOf('delete'),true);
 changeRights(grant,idsOf('create'),false);
 assert(idsOf('read').every(id=>grant.next.has(id)));
 changeRights(grant,idsOf('delete'),false);
 assert(grant.next.has(idsOf('read')[0])&&!grant.next.has(idsOf('read')[1]));
 Object.assign(grant,grant.past.pop());
 assert(grant.autoReads.has(idsOf('read')[1]));
 assert(idsOf('read').every(id=>grant.next.has(id)));
 grant.advanced=true;
 changeRights(grant,[idsOf('read')[1]],false);
 changeRights(grant,idsOf('delete'),false);
 assert(grant.next.has(idsOf('read')[0]));
 const downloads=workOf(users,'download').map(a=>a.id);
 assert.equal(downloads.length,3);
 const derived=workOf(users,'download').find(a=>a.derivedFrom);
 assert(derived&&derived.api.name==='사용자 목록 조회 다운로드');
 assert(!effective(defaultRole).includes(derived.id));
 assert.equal(workOf(space,'download').length,0);
 assert(!pageTasks(space).includes('작업 없음'));
 assert(pageTasks(space,'',()=>'<input>').includes('<strong>다운로드</strong><span aria-label="작업 없음">-</span>'));
 const sample=['test','read','목록 조회','GET','/items','',''];
 const options={list:true,download:{enabled:true}};
 assert.equal(pageActions('example',[[...sample,options]]).length,2);
 assert.equal(pageActions('example',[[...sample,{...options,list:false}]]).length,1);
 assert.equal(pageActions('example',[[...sample,{list:true,download:{enabled:false}}]]).length,1);
 assert.equal(pageActions('example',[[...sample]]).length,1);
 assert.equal(pageActions('example',[[...sample.slice(0,3),'POST',...sample.slice(4),options]]).length,1);
 assert(exploreData('tasks')[0].rows.some(r=>r.note.includes('internal/ops/users-download')));
 const apis=exploreData('apis')[0].rows.filter(r=>r.api.api.key===derived.api.key);
 assert.equal(apis.length,1);assert.equal(apis[0].note,'사용자 관리');
 const single=newRights(defaultRole,false);
 clearPage(single,users);
 changeRights(single,[derived.id],true);
 assert(!single.next.has(derived.derivedFrom));
 saveRights(single);
 const got=accessOptions(4,path).find(x=>x.id===users.id).resource;
 assert.equal(got.actions.length,1);
 assert.equal(got.actions[0].api.key,derived.api.key);
 assert.deepEqual(workOf(got,'read'),[]);
 assert.equal(userResults(userAccess('alex'),{role:defaultRole,q:'internal/ops/users-download'}).count,1);
 assert(rollback());
 console.log('Empty work, work keys, shared GET and separate download API passed');
 changeRights(d,downloads,true);changeRights(d,downloads.filter(id=>!id.endsWith(':export')),false);
 assert.equal(rightDiff(d).plus.length,1);
 assert(!accessOptions(4,path).some(x=>accessMatch(x,'/users/exports')));
 saveRights(d);
 const row=accessOptions(4,path).find(x=>x.id===users.id);
 assert(accessMatch(row,'/users/exports'));
 assert.equal(workOf(row.resource,'download').length,1);
 assert.throws(()=>saveRights(d));
 assert(rollback());
 const edit=newRights(defaultRole,false);
 clearPage(edit,users);
 assert(orgs.actions.some(a=>edit.next.has(a.id)&&users.actions.some(b=>b.api.key===a.api.key)));
 assert.throws(()=>changeRights(edit,['commerce/ops/orders'],true));
 assert(validRights(defaultRole,new Set([downloads[0]])));
 assert(!validRights(defaultRole,new Set([users.id])));
 assert.throws(()=>changeRights(edit,[users.id],true));
 assert.equal(grantSummary(new Set(downloads)),'페이지 1개 · 작업 3개');
 for(const p of grantCatalog(defaultRole))clearPage(edit,p);
 saveRights(edit);assert.equal(accessOptions(4,path).length,0);assert(rollback());
 state.data[keyForPlatform('internal')]=saved(keyForPlatform('internal')).filter(u=>u!=='alex');
 assert.equal(userResults(userAccess('alex')).count,15);
 for(const i of [2,3,4])assert.equal(accessOptions(i,path).length,0);
 for(const k of Object.keys(explorerNames))for(const x of exploreData(k))assert(x.rows.every(r=>r.name));
 console.log('Page isolation, partial download, removal, undo, membership and explorer passed');
}
runInNewContext(src+'\n('+verify.toString()+')()', {assert,console,icon:()=>""},{timeout:10000});
