import assert from 'node:assert/strict';
import {PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
const db=new PrismaClient(),base='http://localhost:3001/api/v1',password=process.env.DEMO_PASSWORD;
async function call(token,path,body){const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,data:await r.json()}}
async function expect(token,path,body,status){const r=await call(token,path,body);assert.equal(r.status,status,path+' returned '+r.status+' '+JSON.stringify(r.data));return r.data}
async function login(role,tenant='ayush-demo'){return (await expect(null,'/auth/login',{email:role+'@'+tenant+'.invalid',password},200)).token}
const today=new Date(),past=new Date(today.getTime()-86400000).toISOString(),future=new Date(today.getTime()+86400000*30).toISOString();
const p='/sites/site-01',nonce=randomUUID();
try{
 const maker=await login('maker'),reviewer=await login('reviewer'),admin=await login('admin'),other=await login('reviewer','other-demo');
 const sites=await expect(maker,'/sites',undefined,200);assert.equal(sites.length,1);assert.ok(sites[0].companyId);assert.ok(sites[0].permissions.includes('evidence:write'));
 await expect(maker,'/sites/site-02/evidence',undefined,403);
 await expect(maker,p+'/memberships',undefined,403);
 assert.equal((await expect(admin,'/sites',undefined,200)).length,2);
 const ev=await expect(maker,p+'/evidence',{content:'Synthetic test '+nonce},201);
 const original=await expect(maker,p+'/evidence/'+ev.id+'/content',undefined,200);assert.equal(original.sha256,createHash('sha256').update(original.content).digest('hex'));
 await expect(other,p+'/evidence/'+ev.id+'/content',undefined,404);
 await expect(maker,p+'/evidence/'+ev.id+'/review',{outcome:'ACCEPTED',reason:'test'},403);
 const permit=await expect(maker,p+'/permits',{kind:'BMW',scope:'EXPANSION',capacityKgHr:1000,validFrom:past,validUntil:future,evidenceId:ev.id},201);
 await expect(reviewer,p+'/permits/'+permit.id+'/review-demo',{},409);
 await expect(reviewer,p+'/evidence/'+ev.id+'/review',{outcome:'ACCEPTED',reason:'Synthetic review'},201);
 await expect(reviewer,p+'/evidence/'+ev.id+'/review',{outcome:'ACCEPTED',reason:'Duplicate'},409);
 await expect(reviewer,p+'/permits/'+permit.id+'/review-demo',{},200);
 const yes=await expect(maker,p+'/permit-scope-check',{scope:'EXPANSION',requiredKinds:['BMW'],capacityKgHr:1000},200);assert.equal(yes.demoEligible,true);assert.equal(yes.productionAuthorised,false);
 const no=await expect(maker,p+'/permit-scope-check',{scope:'EXISTING',requiredKinds:['BMW'],capacityKgHr:1000},200);assert.equal(no.demoEligible,false);
 await expect(maker,p+'/permit-scope-check',{scope:'EXPANSION',requiredKinds:['TOR'],capacityKgHr:1000},400);
 const corrected=await expect(maker,p+'/evidence',{content:'Correction '+nonce,supersedesId:ev.id,correctionReason:'Synthetic correction'},201);assert.equal(corrected.supersedesId,ev.id);
 const preserved=await expect(maker,p+'/evidence/'+ev.id+'/content',undefined,200);assert.deepEqual(preserved,original);
 await expect(reviewer,p+'/evidence/'+ev.id+'/holds',{reason:'Synthetic hold'},201);
 await assert.rejects(db.evidence.delete({where:{id:ev.id}}));
 await assert.rejects(db.evidencePayload.update({where:{evidenceId:ev.id},data:{content:'Forbidden rewrite'}}));
 await assert.rejects(db.evidence.create({data:{id:randomUUID(),tenantId:'other-demo',siteId:'site-01',sha256:ev.sha256,objectKey:'invalid',createdBy:'maker',retainUntil:new Date('2035-01-01'),supersedesId:ev.id,correctionReason:'Cross tenant'}}));
 const rule={code:'DEMO-'+nonce,version:1,source:'Synthetic test; not statutory',effectiveFrom:past,body:{description:'Test rule'}};
 const r=await expect(maker,p+'/rules',rule,201);
 await expect(maker,p+'/rules/'+r.id+'/review',{outcome:'APPROVED'},403);
 assert.ok(!(await expect(reviewer,p+'/rules-effective',undefined,200)).rules.some(x=>x.id===r.id));
 await expect(reviewer,p+'/rules/'+r.id+'/review',{outcome:'APPROVED'},200);
 assert.ok((await expect(reviewer,p+'/rules-effective',undefined,200)).rules.some(x=>x.id===r.id));
 await assert.rejects(db.ruleVersion.update({where:{id:r.id},data:{source:'Forbidden rewrite'}}));
 const before=await db.outboxEvent.count({where:{tenantId:'ayush-demo',siteId:'site-01',type:'rule.drafted'}});
 await expect(maker,p+'/rules',rule,409);
 assert.equal(await db.outboxEvent.count({where:{tenantId:'ayush-demo',siteId:'site-01',type:'rule.drafted'}}),before);
 const email='demo-'+nonce+'@test.invalid';
 await expect(admin,'/sites/site-02/memberships',{email,password:'synthetic-test-password',roleId:'maker'},201);
 const scoped=(await expect(null,'/auth/login',{email,password:'synthetic-test-password'},200)).token;
 await expect(scoped,'/sites/site-01/evidence',undefined,403);
 await expect(scoped,'/sites/site-02/evidence',undefined,200);
 const history=await expect(reviewer,p+'/audit',undefined,200);
 assert.ok(history.some(a=>a.entityId===ev.id&&a.action==='EVIDENCE_CONTENT_ACCESSED'));
 assert.ok(history.some(a=>a.entityId===permit.id&&a.action==='SYNTHETIC_PERMIT_REVIEW'));
 console.log('G01 C01/C17/C22 integration scenarios passed: scoped permits, evidence integrity/correction/hold, rule review, audit/outbox rollback, membership scope');
}finally{await db.$disconnect()}
