import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {PrismaClient} from '@prisma/client';
const db=new PrismaClient(),base='http://localhost:3001/api/v1',site='/sites/site-01',p=site+'/operations',nonce=randomUUID(),pref='ayush-demo-ops-',ev=pref+'evidence';
async function call(token,path,body,status,key=randomUUID()){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),'Idempotency-Key':key},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const d=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(d));return d;
}
async function login(role,tenant='ayush-demo'){return (await call(null,'/auth/login',{email:role+'@'+tenant+'.invalid',password:process.env.DEMO_PASSWORD},200)).token}
try{
 const maker=await login('maker'),reviewer=await login('reviewer'),other=await login('maker','other-demo'),auditor=await login('auditor');
 const d=await call(maker,p,undefined,200);assert.ok(d.packages.some(x=>x.barcode==='DEMO-COMPLETE-001'));
 const complete=await call(maker,p+'/trace?barcode=DEMO-COMPLETE-001',undefined,200);assert.equal(complete.state,'DEMO_CLOSED');assert.equal(complete.balance.residueClosingKg,'0.000');assert.equal(complete.productionAuthorised,false);
 await call(auditor,p+'/workers',undefined,403);await call(auditor,p+'/cases',undefined,403);
 await call(maker,'/sites/site-02/operations',undefined,403);
 const c=await call(maker,p+'/customers',{code:'C-'+nonce,name:'Synthetic test clinic',serviceZone:'DEMO-ZONE-A',contactRef:'Demo contact'},201);
 const contract=await call(maker,p+'/contracts',{customerId:c.id,reference:'AGR-'+nonce,starts:new Date(Date.now()-86400000).toISOString(),ends:new Date(Date.now()+86400000*10).toISOString(),chargingMethod:'PER_KG',demoRate:'25.00',categories:['DEMO_YELLOW']},201);
 await call(other,p+'/contracts',{customerId:c.id,reference:'OTHER-'+nonce,starts:new Date(Date.now()-86400000).toISOString(),ends:new Date(Date.now()+86400000).toISOString(),chargingMethod:'PER_KG',demoRate:'25.00',categories:['DEMO_YELLOW']},404);
 const t=await call(maker,p+'/trips',{reference:'TRIP-'+nonce,vehicleRef:'SIM-V',driverRef:'SIM-D',serviceZone:'DEMO-ZONE-A',labelEvidenceId:ev},201);
 const wrong=await call(maker,p+'/trips',{reference:'WRONG-'+nonce,vehicleRef:'SIM-V',driverRef:'SIM-D',serviceZone:'OTHER-ZONE',labelEvidenceId:ev},201);
 const schedule={contractId:contract.id,tripId:t.id,reference:'COL-'+nonce,dueAt:new Date().toISOString()};
 await call(maker,p+'/collections',{...schedule,tripId:wrong.id},409);
 const collection=await call(maker,p+'/collections',schedule,201);
 const route=p+'/collections/'+collection.id+'/scan',scan={barcode:'SCAN-'+nonce,barcodeSource:'LOCAL_DEMO',category:'DEMO_YELLOW',collectedKg:'12.000',generatedAt:new Date(Date.now()-49*3600000).toISOString()},key=randomUUID();
 await call(maker,route,{...scan,category:'DEMO_RED'},409);
 const w=await call(maker,route,scan,201,key);assert.deepEqual(await call(maker,route,scan,200,key),w);await call(maker,route,scan,409);
 const q=p+'/waste/'+w.id;await call(other,q+'/receipt',{receivedKg:'11.5',reference:'RECEIPT'},404);
 await call(maker,q+'/receipt',{receivedKg:'11.500',reference:'RECEIPT-'+nonce},201);await call(maker,q+'/receipt',{receivedKg:'12.000',reference:'DUP'},409);
 let trace=await call(maker,p+'/trace?barcode='+scan.barcode,undefined,200);assert.equal(trace.balance.receiptVarianceKg,'-0.500');assert.equal(trace.tripGps,'UNKNOWN');assert.equal(trace.age,'DEMO_AGE_ALERT');assert.equal(trace.varianceReviewRequired,true);
 const treatment={method:'SIM_A',equipmentRef:'SIM-E',workerRef:'DEMO-WORKER-01',procedureVersion:'SIM-01',measurementRef:'SIM-QA',testOutcome:'DEMO_ACCEPTED',residueKg:'2.000',evidenceId:ev};
 await call(maker,q+'/treatment',treatment,409);
 const exception={issue:'VARIANCE',reason:'Synthetic discrepancy review',safeguard:'Synthetic evidence acknowledgement',evidenceId:ev};
 await call(maker,q+'/exception-review',exception,403);await call(reviewer,q+'/exception-review',exception,201);
 await call(reviewer,q+'/exception-review',{...exception,issue:'AGE'},201);
 await call(maker,q+'/treatment',{...treatment,method:'SIM_B'},409);
 await call(maker,q+'/treatment',{...treatment,evidenceId:'missing'},409);
 await call(maker,q+'/treatment',{...treatment,workerRef:'UNKNOWN'},409);
 await call(maker,q+'/treatment',treatment,201);
 await call(maker,q+'/disposal',{recipientId:pref+'expired',dispatchedKg:'2.000',acknowledgement:'SIM-ACK',evidenceId:ev},409);
 await call(maker,q+'/disposal',{recipientId:pref+'recipient',dispatchedKg:'2.001',acknowledgement:'SIM-ACK',evidenceId:ev},409);
 await call(maker,q+'/disposal',{recipientId:pref+'recipient',dispatchedKg:'2.000',acknowledgement:'SIM-ACK',evidenceId:ev},201);
 trace=await call(maker,p+'/trace?barcode='+scan.barcode,undefined,200);assert.equal(trace.state,'DEMO_CLOSED');assert.equal(trace.balance.receiptVarianceKg,'-0.500');assert.equal(trace.balance.residueClosingKg,'0.000');assert.equal(trace.balance.untreatedClosingKg,'0.000');
 await assert.rejects(db.opsWasteEvent.delete({where:{id:trace.events[0].id}}));
 const unknown=await call(maker,route,{...scan,barcode:'UNKNOWN-'+nonce,generatedAt:null},201);await call(maker,p+'/waste/'+unknown.id+'/receipt',{receivedKg:'12',reference:'UNKNOWN'},201);
 assert.equal((await call(maker,p+'/trace?barcode=UNKNOWN-'+nonce,undefined,200)).age,'UNKNOWN_GENERATION_TIME');
 const overdue=await call(maker,p+'/collections',{...schedule,reference:'MISSED-'+nonce,dueAt:new Date(Date.now()-3600000).toISOString()},201);
 const missed=await call(maker,p+'/collections/'+overdue.id+'/missed',{reason:'Synthetic missed visit',owner:'Demo owner'},201);assert.equal(missed.kind,'MISSED_COLLECTION');
 const occ=new Date(Date.now()-25*3600000),incident=await call(maker,p+'/cases',{reference:'INC-'+nonce,kind:'INCIDENT',severity:'MAJOR',description:'Synthetic incident',owner:'EHS coordinator',occurredAt:occ.toISOString(),dueAt:new Date(Date.now()+86400000).toISOString()},201),i=p+'/cases/'+incident.id;
 const cases=await call(reviewer,p+'/cases',undefined,200);assert.equal(cases.find(c=>c.id===incident.id).notificationOverdue,true);
 await call(reviewer,i+'/close',{note:'Too early',evidenceId:ev},409);
 await call(maker,i+'/actions',{kind:'NOTIFICATION',note:'Synthetic notification reference',evidenceId:ev},201);
 await call(maker,i+'/actions',{kind:'CAPA',note:'Synthetic corrective action',evidenceId:ev},201);
 await call(maker,i+'/close',{note:'Not independent',evidenceId:ev},403);await call(reviewer,i+'/close',{note:'Demo independent review',evidenceId:ev},201);
 assert.equal((await call(reviewer,p+'/cases',undefined,200)).find(c=>c.id===incident.id).status,'DEMO_CLOSED');
 const daily=await call(maker,p+'/register?date='+new Date().toISOString().slice(0,10),undefined,200);assert.ok(daily.rows.some(r=>r.barcode===scan.barcode));assert.ok(daily.totals.find(r=>r.category==='DEMO_YELLOW'));
 assert.equal(await db.opsWaste.count({where:{tenantId:'ayush-demo',siteId:'site-01',barcode:scan.barcode}}),1);
 assert.equal(await db.auditEvent.count({where:{entityId:w.id,action:'PACKAGE_COLLECTED'}}),1);
 console.log('G03 integration passed: scoped master/contract/trip, duplicate barcode, aging/variance, independent review, treatment and disposal guards, safety/CAPA, daily register');
}finally{await db.$disconnect()}
