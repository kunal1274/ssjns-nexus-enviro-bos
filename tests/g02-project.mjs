import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {PrismaClient} from '@prisma/client';
const db=new PrismaClient(),base='http://localhost:3001/api/v1',site='/sites/site-01',p=site+'/projects',nonce=randomUUID();
async function call(token,path,body,status,key=randomUUID()){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),'Idempotency-Key':key},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const d=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(d));return d;
}
async function login(role,tenant='ayush-demo'){return (await call(null,'/auth/login',{email:role+'@'+tenant+'.invalid',password:process.env.DEMO_PASSWORD},200)).token}
try{
 const maker=await login('maker'),reviewer=await login('reviewer'),other=await login('maker','other-demo');
 const seed=await call(maker,p+'/ayush-demo-demo-expansion',undefined,200);assert.equal(seed.summary.exposure,'5000000.00');assert.equal(seed.readiness.actualAuthorisedCapacityKgHr,null);assert.equal(seed.readiness.productionAuthorised,false);
 const d={code:'T-'+nonce,name:'Synthetic project',description:'Integration test',proposedCapacity:1000},key=randomUUID();
 const project=await call(maker,p,d,201,key);assert.deepEqual(await call(maker,p,d,200,key),project);
 await call(maker,p,{...d,name:'Different'},409,key);
 const q=p+'/'+project.id;
 await call(other,q,undefined,404);await call(maker,'/sites/site-02/projects',undefined,403);await call(reviewer,p,{...d,code:'denied'},403);
 const work=await call(maker,q+'/work',{code:'1',name:'Civil',owner:'Demo owner',startAt:'2026-01-01',dueAt:'2026-02-01'},201);
 const child=await call(maker,q+'/work',{code:'1.1',name:'Child',owner:'Demo owner',parentId:work.id,startAt:'2026-01-01',dueAt:'2026-03-01'},201);
 assert.equal(child.parentId,work.id);await call(maker,q+'/work/'+work.id+'/progress',{progress:100},201);
 assert.ok((await call(maker,q+'/milestones',undefined,200)).work.find(w=>w.id===child.id).delayed);
 const orderData={workId:work.id,number:'P-'+nonce,vendor:'Synthetic vendor',amount:'50.00'};
 await call(maker,q+'/orders',orderData,409);
 const budget=await call(maker,q+'/budgets',{lines:[{workId:work.id,amount:'100.00'}]},201);
 await call(maker,q+'/budgets/'+budget.id+'/approve',{},403);
 await call(reviewer,q+'/budgets/'+budget.id+'/approve',{},201);
 const order=await call(maker,q+'/orders',orderData,201);
 const costData={workId:work.id,orderId:order.id,reference:'C-'+nonce,amount:'20.00'},costKey=randomUUID();
 const cost=await call(maker,q+'/costs',costData,201,costKey);assert.deepEqual(await call(maker,q+'/costs',costData,200,costKey),cost);
 await call(maker,q+'/costs',{...costData,reference:'over-'+nonce,amount:'31.00'},409);
 await call(maker,q+'/costs',{...costData,workId:child.id,reference:'mismatch-'+nonce},409);
 const direct=await call(maker,q+'/costs',{workId:work.id,reference:'DIRECT-'+nonce,amount:'5.25'},201);assert.ok(direct.id);
 const summary=await call(maker,q+'/budget-summary',undefined,200);
 assert.deepEqual([summary.budget,summary.actual,summary.openCommitment,summary.exposure,summary.available],['100.00','25.25','30.00','55.25','44.75']);
 await assert.rejects(db.projectCost.update({where:{id:cost.id},data:{amount:'1.00'}}));
 const draft=await call(maker,q+'/budgets',{lines:[{workId:work.id,amount:'150.00'}]},201);await call(reviewer,q+'/budgets/'+draft.id+'/approve',{},201);
 assert.equal((await call(maker,q+'/budget-summary',undefined,200)).available,'94.75');
 const ev=await call(maker,site+'/evidence',{content:'Synthetic condition test '+nonce},201);
 await call(reviewer,site+'/evidence/'+ev.id+'/review',{outcome:'ACCEPTED',reason:'Synthetic review'},201);
 const tor=await call(maker,site+'/permits',{kind:'TOR',scope:'EXPANSION',validFrom:'2026-01-01',validUntil:'2030-01-01',capacityKgHr:1000,evidenceId:ev.id},201);
 const condition={kind:'EC',scope:'EXPANSION',description:'Test EC',owner:'EHS demo',dueAt:'2026-01-01'};
 await call(maker,q+'/conditions',{...condition,permitId:tor.id},409);
 const ec=await call(maker,q+'/conditions',condition,201);await call(reviewer,q+'/conditions/'+ec.id+'/review',{evidenceId:ev.id,permitId:tor.id},409);
 const expired=await call(maker,site+'/permits',{kind:'CTO',scope:'EXISTING',validFrom:'2025-01-01',validUntil:'2025-12-31',capacityKgHr:200,evidenceId:ev.id},201);
 await call(maker,q+'/capacity-changes',{equipment:'Demo expansion unit',proposedCapacity:1200,reason:'Concept planning'},201);
 const result=await call(maker,q,undefined,200);
 assert.equal(result.readiness.register.find(p=>p.id===expired.id).status,'EXPIRED');assert.equal(result.readiness.register.find(p=>p.id===tor.id).status,'TOR_ONLY');
 assert.equal(result.readiness.reviewTargetKgHr,1200);assert.equal(result.readiness.actualAuthorisedCapacityKgHr,null);assert.equal(result.readiness.productionAuthorised,false);
 assert.ok(result.conditions.some(c=>c.kind==='BMW_MODIFICATION'&&c.status==='OPEN'));assert.ok(result.conditions.some(c=>c.id===ec.id&&c.overdue));
 assert.equal(await db.projectCost.count({where:{projectId:project.id,reference:costData.reference}}),1);assert.equal(await db.auditEvent.count({where:{entityId:cost.id,action:'COST_POSTED_DEMO'}}),1);assert.equal(await db.outboxEvent.count({where:{type:'project.cost_posted_demo',payload:{path:['id'],equals:cost.id}}}),1);
 console.log('G02 integration passed: versions, exact ledger, idempotency, role/site/tenant scope, ToR vs EC, expiry and capacity review');
}finally{await db.$disconnect()}
