import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {PrismaClient} from '@prisma/client';
const db=new PrismaClient(),base='http://localhost:3001/api/v1',p='/sites/site-01/commercial',y=new Date().getUTCFullYear()-1,month=y+'-06';
async function call(token,path,body,status,key=randomUUID()){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),'Idempotency-Key':key},...(body===undefined?{}:{body:JSON.stringify(body)})});const d=await r.json();assert.equal(r.status,status,path+': '+JSON.stringify(d).slice(0,600));return d;
}
const login=async(email)=>(await call(null,'/auth/login',{email,password:process.env.DEMO_PASSWORD},200)).token;
try{
 const maker=await login('maker@ayush-demo.invalid'),reviewer=await login('reviewer@ayush-demo.invalid'),other=await login('maker@other-demo.invalid'),auditor=await login('auditor@ayush-demo.invalid'),otherReviewer=await login('reviewer@other-demo.invalid');
 const preview=async(k,t=maker)=>call(t,p+'/preview?contractId=ayush-demo-g04-'+k+'&month='+month,undefined,200);
 await call(other,p+'/preview?contractId=ayush-demo-g04-kg&month='+month,undefined,404);
 await call(maker,'/sites/site-02/commercial/calendar',undefined,403);
 const cur=await call(maker,p+'/preview?contractId=ayush-demo-ops-contract&month='+new Date().toISOString().slice(0,7),undefined,200);
 assert.ok(cur.blocked.some(x=>x.source==='DEMO-VARIANCE-001'&&x.reason==='VARIANCE_REVIEW_MISSING'));
 const kg=await preview('kg'),visit=await preview('visit'),monthly=await preview('monthly');assert.equal(kg.total,'200.00');assert.equal(visit.total,'180.00');assert.equal(monthly.total,'1200.00');
 const data={contractId:kg.contractId,month,sourceKeys:kg.available.map(x=>x.sourceKey)},key=randomUUID();
 await call(auditor,p+'/invoices/draft',data,403);
 const invoice=await call(maker,p+'/invoices/draft',data,201,key);
 assert.equal(invoice.total,'200.00');assert.equal(invoice.status,'DRAFT');assert.equal(invoice.outstanding,null);
 assert.deepEqual(await call(maker,p+'/invoices/draft',data,200,key),invoice);
 await call(maker,p+'/invoices/draft',data,409);
 await call(other,p+'/invoices/'+invoice.id,undefined,404);
 assert.equal((await preview('kg')).available.length,0);
 await call(maker,p+'/invoices/'+invoice.id+'/review',{note:'Not allowed'},403);
 await call(maker,p+'/invoices/'+invoice.id+'/demo-payments',{reference:'DEMO-BEFORE',amount:'1'},409);
 const reviewed=await call(reviewer,p+'/invoices/'+invoice.id+'/review',{note:'Demo line review'},201);assert.equal(reviewed.outstanding,'200.00');
 const paid=await call(maker,p+'/invoices/'+invoice.id+'/demo-payments',{reference:'G04-PAY-'+randomUUID(),amount:'100.00'},201);
 assert.equal(paid.outstanding,'100.00');await call(maker,p+'/invoices/'+invoice.id+'/demo-payments',{reference:'OVERPAY-'+randomUUID(),amount:'100.01'},409);
 const summary=await call(maker,p+'/receivables?customerId=ayush-demo-g04-customer',undefined,200);assert.equal(summary.demoOutstanding,'100.00');
 // Persist other charging methods; leave PER_COLLECTION/FIXED completed datasets for recovery verification.
 for(const b of [visit,monthly]){const x=await call(maker,p+'/invoices/draft',{contractId:b.contractId,month,sourceKeys:b.available.map(i=>i.sourceKey)},201);assert.equal(x.total,b.total)}
 const calendar=await call(maker,p+'/calendar',undefined,200);assert.ok(calendar.rows.some(r=>r.status==='UNKNOWN'));assert.ok(calendar.rows.some(r=>r.status==='EXCEPTION'));assert.equal(calendar.productionAuthorised,false);
 const missing=await call(maker,p+'/reports/draft',{year:y},201);assert.equal(missing.snapshot.reviewable,false);
 await call(reviewer,p+'/reports/'+missing.id+'/review',{note:'Missing coverage must block'},409);
 const good=await call(maker,p+'/reports/draft',{year:y,coverageEvidenceId:'ayush-demo-g04-coverage'},201);assert.equal(good.snapshot.reviewable,true,JSON.stringify(good.snapshot.blockers));assert.equal(good.snapshot.officialFormValidated,false);assert.equal(good.snapshot.submissionStatus,'NOT_SUBMITTED');
 const blue=good.snapshot.totals.find(x=>x.category==='DEMO_BLUE');assert.equal(blue.receivedKg,'24.000');assert.equal(blue.treatedKg,'24.000');assert.equal(blue.generatedResidueKg,'6.000');assert.equal(blue.dispatchedResidueKg,'6.000');assert.equal(blue.closingResidueKg,'0.000');
 await call(otherReviewer,p+'/reports/'+good.id+'/review',{note:'Cross tenant'},404);
 await call(maker,p+'/reports/'+good.id+'/review',{note:'Maker cannot review'},403);
 await call(reviewer,p+'/reports/'+good.id+'/review',{note:'Reviewed synthetic operational dataset only'},201);
 assert.ok((await call(maker,p+'/reports',undefined,200)).find(r=>r.id===good.id).review);
 await assert.rejects(db.draftInvoice.update({where:{id:invoice.id},data:{total:'1'}}));
 await assert.rejects(db.reportRun.delete({where:{id:good.id}}));
 assert.ok(await db.outboxEvent.count({where:{tenantId:'ayush-demo',type:'commercial.draft_invoice_created'}})>=3);
 console.log('G04 billing pricing/duplicate/review/payment, scoped receivables, annual mass balance and missing-data review block, immutable records passed');
}finally{await db.$disconnect()}
