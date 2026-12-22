import type {Express,Request,Response} from 'express';
import {Prisma,PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {createHash,randomUUID} from 'node:crypto';
import {charge,monthlyPeriod,annualPeriod,unpaid,sumInr,complianceState,calculationVersion,type ChargingMethod} from '../../../packages/domain/commercial.ts';
import {paise,inr} from '../../../packages/domain/project.ts';
import {grams,kg,reconcile,demoTaxonomy} from '../../../packages/domain/operations.ts';

type Scope={tenantId:string;siteId:string;userId:string;permissions:string[];siteIds:string[]};
type Tx=Prisma.TransactionClient;
const fail=(status:number,message:string)=>Object.assign(Error(message),{status});
const sha=(x:unknown)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const where=(a:Scope)=>({tenantId:a.tenantId,siteId:a.siteId});
const id=z.string().min(1).max(120),note=z.string().trim().min(1).max(1000),month=z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).refine(v=>Number(v.slice(0,4))>=2000&&Number(v.slice(0,4))<=2098),year=z.coerce.number().int().min(2000).max(2098);
const money=z.string().regex(/^\d{1,12}(\.\d{1,2})?$/).refine(v=>paise(v)>0n);
const within=(d:Date,start:Date,end:Date)=>d>=start&&d<end;
const eventInclude={events:{orderBy:[{createdAt:'asc' as const},{id:'asc' as const}]}} satisfies Prisma.OpsWasteInclude;
const maxRows=2500;
function limit<T>(rows:T[]){if(rows.length>maxRows)throw fail(413,'Demo query limit exceeded; use a smaller scoped period or production reporting workflow');return rows}
async function accepted(tx:Tx,a:Scope,evidenceId:string|null){
 if(!evidenceId)return null;const e=await tx.evidence.findFirst({where:{...where(a),id:evidenceId},include:{payload:true,review:true}});
 return e?.payload&&e.review?.outcome==='ACCEPTED'&&createHash('sha256').update(e.payload.content).digest('hex')===e.sha256?e:null;
}
type Waste=Prisma.OpsWasteGetPayload<{include:typeof eventInclude}>;
const receipt=(w:Waste)=>w.events.find(e=>e.kind==='RECEIPT'&&e.weight!==null);
async function receiptIssue(tx:Tx,a:Scope,w:Waste){
 const r=receipt(w);if(!r)return 'RECEIPT_MISSING';
 if(grams(r.weight!.toFixed(3))!==grams(w.collectedKg.toFixed(3))){
  const v=w.events.find(e=>e.kind==='EXCEPTION_REVIEW'&&e.data&&typeof e.data==='object'&&!Array.isArray(e.data)&&e.data.issue==='VARIANCE');
  if(!v||!await accepted(tx,a,v.evidenceId))return 'VARIANCE_REVIEW_MISSING';
 }
 return null;
}
type Candidate={sourceKey:string;sourceIds:string[];collectionId:string|null;wasteId:string|null;method:ChargingMethod;quantity:string;rate:string;amount:string;label:string};
// This service is the future read-only MCP entry point. Actor scope is provided by the trusted transport.
export async function billingPreview(tx:Tx,a:Scope,contractId:string,period:string){
 const p=monthlyPeriod(period),c=await tx.opsContract.findFirst({where:{...where(a),id:contractId},include:{customer:true}});
 if(!c)throw fail(404,'Contract not found');
 const candidates:Candidate[]=[],blocked:{source:string;reason:string}[]=[];
 const method=c.chargingMethod as ChargingMethod,rate=c.demoRate.toFixed(2);
 const collections=limit(await tx.opsCollection.findMany({where:{...where(a),contractId,OR:[{dueAt:{gte:p.start,lt:p.end}},{packages:{some:{events:{some:{kind:'RECEIPT',createdAt:{gte:p.start,lt:p.end}}}}}}]},include:{packages:{include:eventInclude,orderBy:{id:'asc'}}},orderBy:{id:'asc'},take:maxRows+1}));
 if(collections.reduce((n,c)=>n+c.packages.length,0)>maxRows)throw fail(413,'Too many package sources for demo invoice');
 const add=(sourceKey:string,sourceIds:string[],collectionId:string|null,wasteId:string|null,quantity:string,label:string)=>{
  if(paise(rate)<=0n){blocked.push({source:label,reason:'NO_POSITIVE_AGREED_RATE'});return}
  const amount=charge(method,rate,quantity);
  if(!/^\d{1,12}\.\d{2}$/.test(amount))throw fail(409,'Charge exceeds demo monetary limit');
  candidates.push({sourceKey,sourceIds,collectionId,wasteId,method,quantity,rate,amount,label});
 };
 for(const col of collections){
  if(col.status==='MISSED'){blocked.push({source:col.reference,reason:'MISSED_COLLECTION'});continue}
  if(!col.packages.length&&within(col.dueAt,p.start,p.end)){blocked.push({source:col.reference,reason:'NO_RECORDED_PACKAGE'});continue}
  const issues=await Promise.all(col.packages.map(w=>receiptIssue(tx,a,w)));
  if(method==='PER_KG'){
   for(let i=0;i<col.packages.length;i++){const w=col.packages[i],r=receipt(w);
    if(!r&&!within(w.collectedAt,p.start,p.end))continue;
    if(r&&!within(r.createdAt,p.start,p.end))continue;
    if(issues[i]){blocked.push({source:w.barcode,reason:issues[i]!});continue}
    if(w.collectedAt<c.starts||w.collectedAt>c.ends){blocked.push({source:w.barcode,reason:'SERVICE_OUTSIDE_CONTRACT'});continue}
    add('RECEIPT:'+r!.id,[col.id,w.id,r!.id,...w.events.filter(e=>e.kind==='EXCEPTION_REVIEW').map(e=>e.id)],col.id,w.id,r!.weight!.toFixed(3),w.barcode);
   }
  }else if(method==='PER_COLLECTION'){
   if(col.packages.length&&issues.every(i=>!i)){
    const receipts=col.packages.map(w=>receipt(w)!);const last=new Date(Math.max(...receipts.map(r=>r.createdAt.getTime())));
    if(within(last,p.start,p.end)&&col.packages.every(w=>w.collectedAt>=c.starts&&w.collectedAt<=c.ends))
     add('COLLECTION:'+col.id,[col.id,...col.packages.flatMap(w=>[w.id,...w.events.filter(e=>['RECEIPT','EXCEPTION_REVIEW'].includes(e.kind)).map(e=>e.id)])],col.id,null,'1.000',col.reference);
   }else if(within(col.dueAt,p.start,p.end))blocked.push({source:col.reference,reason:'COLLECTION_NOT_FULLY_RECONCILED'});
  }else if(method==='FIXED_MONTHLY'&&within(col.dueAt,p.start,p.end)&&(!col.packages.length||issues.some(Boolean)))blocked.push({source:col.reference,reason:'MONTHLY_SERVICE_NOT_RECONCILED'});
 }
 if(method==='FIXED_MONTHLY'){
  const due=collections.filter(x=>within(x.dueAt,p.start,p.end));
  if(p.end>new Date())blocked.push({source:period,reason:'MONTH_NOT_CLOSED'});
  if(c.starts>p.start||c.ends<new Date(p.end.getTime()-1))blocked.push({source:period,reason:'PARTIAL_MONTH_PRORATION_NOT_CONFIGURED'});
  if(!due.length)blocked.push({source:period,reason:'NO_MONTHLY_SERVICE_EVIDENCE'});
  if(due.some(col=>col.packages.some(w=>!receipt(w)||receipt(w)!.createdAt>=p.end)))blocked.push({source:period,reason:'RECEIPT_AFTER_PERIOD'});
  if(!blocked.length)add('MONTH:'+c.id+':'+period,[c.id,...due.flatMap(col=>[col.id,...col.packages.flatMap(w=>[w.id,...w.events.filter(e=>['RECEIPT','EXCEPTION_REVIEW'].includes(e.kind)).map(e=>e.id)])])],null,null,'1.000','Full month '+period);
 }
 const already=await tx.billableEvent.findMany({where:{...where(a),sourceKey:{in:candidates.map(c=>c.sourceKey)}},select:{sourceKey:true,invoiceId:true}});const used=new Map(already.map(r=>[r.sourceKey,r.invoiceId]));
 const available=candidates.filter(c=>!used.has(c.sourceKey)),billed=candidates.filter(c=>used.has(c.sourceKey)).map(c=>({...c,invoiceId:used.get(c.sourceKey)}));
 const total=sumInr(available.map(c=>c.amount));if(!/^\d{1,12}\.\d{2}$/.test(total))throw fail(409,'Draft invoice exceeds demo monetary limit');
 return {contractId:c.id,contractReference:c.reference,customer:c.customer.name,method,rate,period,start:p.start,end:p.end,currency:'INR',calculationVersion,available,billed,blocked,total,demo:true,statutoryPosting:false};
}
const invoiceInclude={contract:{include:{customer:true}},lines:{orderBy:{sourceKey:'asc' as const}},review:true,payments:{orderBy:{createdAt:'asc' as const}}} as const;
type Invoice=Prisma.DraftInvoiceGetPayload<{include:typeof invoiceInclude}>;
function invoiceSummary(i:Invoice){
 const total=i.total.toFixed(2),balance=unpaid(total,i.payments.map(p=>p.amount.toFixed(2)));
 return {...i,total,status:i.review?(balance.outstanding==='0.00'?'DEMO_SETTLED':'DEMO_REVIEWED'):'DRAFT',paid:balance.paid,outstanding:i.review?balance.outstanding:null,demo:true,statutoryPosting:false};
}
async function getInvoice(tx:Tx,a:Scope,invoiceId:string){const i=await tx.draftInvoice.findFirst({where:{...where(a),id:invoiceId},include:invoiceInclude});if(!i)throw fail(404,'Draft invoice not found');return i}
export async function customerOutstanding(tx:Tx,a:Scope,customerId?:string){
 if(customerId&&!await tx.opsCustomer.findFirst({where:{...where(a),id:customerId}}))throw fail(404,'Customer not found');
 const rows=limit(await tx.draftInvoice.findMany({where:{...where(a),...(customerId?{contract:{customerId}}:{})},include:invoiceInclude,orderBy:{createdAt:'desc'},take:maxRows+1}));
 const invoices=rows.map(invoiceSummary),reviewed=invoices.filter(i=>i.review),draft=invoices.filter(i=>!i.review);
 return {draftTotal:sumInr(draft.map(i=>i.total)),reviewedTotal:sumInr(reviewed.map(i=>i.total)),demoPayments:sumInr(reviewed.map(i=>i.paid)),demoOutstanding:sumInr(reviewed.map(i=>i.outstanding!)),invoices,demo:true,asOf:new Date().toISOString(),statutoryPosting:false};
}
// Report snapshots are UTC and immutable. Recalculate from persisted source records before independent review.
export async function annualSnapshot(tx:Tx,a:Scope,reportYear:number,coverageEvidenceId:string|null){
 const p=annualPeriod(reportYear);
 const coverage=await accepted(tx,a,coverageEvidenceId);
 const coverageValid=!!coverage?.payload?.content.includes('G04-COVERAGE:'+reportYear+':OPERATIONAL_DATASET_ONLY');
 const wastes=limit(await tx.opsWaste.findMany({where:{...where(a),collectedAt:{lt:p.end}},include:eventInclude,orderBy:{id:'asc'},take:maxRows+1}));
 if(wastes.reduce((n,w)=>n+w.events.length,0)>maxRows*8)throw fail(413,'Annual event count exceeds demo report limit');
 const data:{id:string;barcode:string;category:string;collectedAt:string;sourceIds:string[];openingUntreatedKg:string;receivedKg:string;treatedKg:string;closingUntreatedKg:string;openingResidueKg:string;generatedResidueKg:string;dispatchedResidueKg:string;closingResidueKg:string;collectedKg:string;varianceKg:string|null}[]=[];
 const blockers:{source:string;reason:string}[]=[];
 if(!coverageValid)blockers.push({source:'Coverage evidence',reason:'YEAR_SPECIFIC_ACCEPTED_COVERAGE_MISSING'});
 if(p.end>new Date())blockers.push({source:String(reportYear),reason:'CALENDAR_YEAR_NOT_CLOSED'});
 for(const w of wastes){
  const before=w.events.filter(e=>e.createdAt<p.start),through=w.events.filter(e=>e.createdAt<p.end),during=through.filter(e=>e.createdAt>=p.start);
  const mapped=(events:typeof w.events)=>events.map(e=>({kind:e.kind,weight:e.weight?.toFixed(3)??null,residue:e.residue?.toFixed(3)??null}));
  const opening=reconcile(w.collectedAt<p.start?w.collectedKg.toFixed(3):'0.000',mapped(before)),closing=reconcile(w.collectedKg.toFixed(3),mapped(through));
  if(w.collectedAt<p.start&&!during.length&&opening.untreatedClosingKg==='0.000'&&opening.residueClosingKg==='0.000'&&opening.receivedKg!==null)continue;
  const periodSum=(kind:string,field:'weight'|'residue')=>kg(during.filter(e=>e.kind===kind&&e[field]!==null).reduce((s,e)=>s+grams(e[field]!.toFixed(3)),0n));
  if(!w.generatedAt)blockers.push({source:w.barcode,reason:'GENERATION_TIME_UNKNOWN'});
  if(!Object.hasOwn(demoTaxonomy,w.category))blockers.push({source:w.barcode,reason:'CATEGORY_APPLICABILITY_UNKNOWN'});
  if(closing.receivedKg===null)blockers.push({source:w.barcode,reason:'RECEIPT_MISSING_AT_PERIOD_END'});
  if(closing.receiptVarianceKg!==null&&closing.receiptVarianceKg!=='0.000'&&await receiptIssue(tx,a,w))blockers.push({source:w.barcode,reason:'VARIANCE_REVIEW_MISSING'});
  for(const e of during.filter(e=>['TREATMENT','DISPOSAL'].includes(e.kind)))if(!await accepted(tx,a,e.evidenceId))blockers.push({source:w.barcode,reason:'SOURCE_EVIDENCE_MISSING'});
  data.push({id:w.id,barcode:w.barcode,category:w.category,collectedAt:w.collectedAt.toISOString(),sourceIds:[w.id,...through.map(e=>e.id),...w.events.filter(e=>e.kind==='EXCEPTION_REVIEW'&&e.createdAt>=p.end).map(e=>e.id)],openingUntreatedKg:opening.untreatedClosingKg,receivedKg:periodSum('RECEIPT','weight'),treatedKg:periodSum('TREATMENT','weight'),closingUntreatedKg:closing.untreatedClosingKg,openingResidueKg:opening.residueClosingKg,generatedResidueKg:periodSum('TREATMENT','residue'),dispatchedResidueKg:periodSum('DISPOSAL','weight'),closingResidueKg:closing.residueClosingKg,collectedKg:within(w.collectedAt,p.start,p.end)?w.collectedKg.toFixed(3):'0.000',varianceKg:closing.receiptVarianceKg});
 }
 if(!data.length)blockers.push({source:String(reportYear),reason:'NO_SOURCE_RECORDS_NOT_ZERO_ACTIVITY_PROOF'});
 const cases=limit(await tx.opsSafetyCase.findMany({where:{...where(a),occurredAt:{gte:p.start,lt:p.end}},include:{actions:{orderBy:[{createdAt:'asc'},{id:'asc'}]}},orderBy:{id:'asc'},take:maxRows+1}));
 const incidentSources=cases.map(c=>({id:c.id,reference:c.reference,kind:c.kind,severity:c.severity,actions:c.actions.filter(x=>x.createdAt<p.end).map(x=>({id:x.id,kind:x.kind}))}));
 for(const c of cases)if(c.kind==='INCIDENT'&&c.severity==='MAJOR'&&!c.actions.some(x=>x.kind==='NOTIFICATION'))blockers.push({source:c.reference,reason:'NOTIFICATION_EVIDENCE_MISSING'});
 const fields=['openingUntreatedKg','receivedKg','treatedKg','closingUntreatedKg','openingResidueKg','generatedResidueKg','dispatchedResidueKg','closingResidueKg','collectedKg'] as const;
 const totals=Object.keys(demoTaxonomy).map(category=>{const rows=data.filter(r=>r.category===category);return {category,...(Object.fromEntries(fields.map(f=>[f,kg(rows.reduce((n,r)=>n+grams(r[f]),0n))])) as Record<typeof fields[number],string>)}});
 for(const t of totals){if(grams(t.openingUntreatedKg)+grams(t.receivedKg)-grams(t.treatedKg)!==grams(t.closingUntreatedKg)||grams(t.openingResidueKg)+grams(t.generatedResidueKg)-grams(t.dispatchedResidueKg)!==grams(t.closingResidueKg))blockers.push({source:t.category,reason:'MASS_BALANCE_NOT_RECONCILED'})}
 return {year:reportYear,zone:'UTC',start:p.start.toISOString(),endExclusive:p.end.toISOString(),plannedDue:p.plannedDue.toISOString(),coverageEvidenceId,coverageDigest:coverage?.sha256??null,data,totals,incidentSources,blockers,reviewable:blockers.length===0,demo:true,officialFormValidated:false,submissionStatus:'NOT_SUBMITTED',limitations:['Synthetic operational working paper; not certified Form IV.','Official field mapping, site applicability, monitoring/lab records, regulator formats and customer sign-off are not validated.','Planned deadline from G00; confirm actual applicable obligations before use.']};
}
export async function complianceCalendar(tx:Tx,a:Scope){
 const now=new Date(),rows:{sourceId:string;label:string;scope:string;dueAt:string|null;status:string;reason:string}[]=[];
 const permits=await tx.permit.findMany({where:where(a),orderBy:{validUntil:'asc'}});
 for(const p of permits){
  const evidence=await accepted(tx,a,p.evidenceId),complete=p.status==='VERIFIED'&&!!evidence&&p.validFrom<=now&&p.kind!=='TOR';
  rows.push({sourceId:p.id,label:p.kind+' permit',scope:p.scope,dueAt:p.validUntil.toISOString(),status:complianceState({due:p.validUntil,now,complete,applicabilityKnown:true}),reason:p.kind==='TOR'?'ToR is not clearance':complete?'Internally reviewed synthetic evidence; not regulator approval':'Unverified scope or missing accepted evidence'});
 }
 for(const kind of ['EC','CTE','CTO','BMW'])for(const scope of ['EXISTING','EXPANSION'])if(!permits.some(p=>p.kind===kind&&p.scope===scope))rows.push({sourceId:'missing-'+kind+'-'+scope,label:kind+' applicability / permit',scope,dueAt:null,status:'UNKNOWN',reason:'No scoped permit recorded. Applicability requires EHS confirmation.'});
 const conditions=await tx.projectCondition.findMany({where:where(a),orderBy:{dueAt:'asc'}});
 for(const c of conditions){const evidence=await accepted(tx,a,c.evidenceId),complete=c.status==='DEMO_REVIEWED'&&!!evidence&&!!c.reviewedBy;rows.push({sourceId:c.id,label:c.kind+' · '+c.description,scope:c.scope,dueAt:c.dueAt.toISOString(),status:complianceState({due:c.dueAt,now,complete,applicabilityKnown:true}),reason:complete?'Reviewed synthetic condition':'Pending evidence / independent review'})}
 const cases=await tx.opsSafetyCase.findMany({where:where(a),include:{actions:true},orderBy:{dueAt:'asc'}});
 for(const c of cases){if(c.actions.some(a=>a.kind==='CLOSURE'))continue;rows.push({sourceId:c.id,label:c.reference+' · '+c.kind,scope:'OPERATIONS',dueAt:c.dueAt.toISOString(),status:'EXCEPTION',reason:c.dueAt<now?'Open overdue case':'Open case requires action'});if(c.notificationDueAt&&!c.actions.some(a=>a.kind==='NOTIFICATION'))rows.push({sourceId:c.id,label:c.reference+' · notification task',scope:'OPERATIONS',dueAt:c.notificationDueAt.toISOString(),status:c.notificationDueAt<now?'OVERDUE':'DUE',reason:'Synthetic notification task; no external submission'})}
 const y=now.getUTCFullYear()-1,p=annualPeriod(y);
 rows.push({sourceId:'annual-'+y,label:'Annual report working paper '+y,scope:'REPORTING',dueAt:p.plannedDue.toISOString(),status:p.plannedDue<now?'OVERDUE':'DUE',reason:'Planning deadline from G00; submission not verified'});
 return {asOf:now.toISOString(),rows,counts:Object.fromEntries(['VERIFIED','DUE','OVERDUE','EXCEPTION','UNKNOWN','NOT_APPLICABLE'].map(s=>[s,rows.filter(r=>r.status===s).length])),demo:true,productionAuthorised:false};
}
export function registerCommercial(app:Express,db:PrismaClient,scope:(req:Request,res:Response,p:string)=>Scope){
 const base='/api/v1/sites/:siteId/commercial';
 const read=<T>(fn:(tx:Tx)=>Promise<T>)=>db.$transaction(fn,{isolationLevel:'RepeatableRead',timeout:30000});
 app.get(base+'/contracts',async(req,res)=>{const a=scope(req,res,'finance:read');res.json(await db.opsContract.findMany({where:where(a),include:{customer:true},orderBy:{reference:'asc'},take:250}))});
 app.get(base+'/preview',async(req,res)=>{const a=scope(req,res,'finance:read'),d=z.object({contractId:id,month}).strict().parse(req.query);res.json(await read(tx=>billingPreview(tx,a,d.contractId,d.month)))});
 app.get(base+'/receivables',async(req,res)=>{const a=scope(req,res,'finance:read'),d=z.object({customerId:id.optional()}).strict().parse(req.query);res.json(await read(tx=>customerOutstanding(tx,a,d.customerId)))});
 app.get(base+'/invoices/:invoiceId',async(req,res)=>{const a=scope(req,res,'finance:read');res.json(invoiceSummary(await getInvoice(db,a,id.parse(req.params.invoiceId))))});
 app.get(base+'/calendar',async(req,res)=>{const a=scope(req,res,'report:read');res.json(await read(tx=>complianceCalendar(tx,a)))});
 app.get(base+'/annual-preview',async(req,res)=>{const a=scope(req,res,'report:read'),d=z.object({year,coverageEvidenceId:id.optional()}).strict().parse(req.query);if(d.coverageEvidenceId&&!await db.evidence.findFirst({where:{...where(a),id:d.coverageEvidenceId}}))throw fail(404,'Evidence not found');res.json(await read(tx=>annualSnapshot(tx,a,d.year,d.coverageEvidenceId??null)))});
 app.get(base+'/reports',async(req,res)=>{const a=scope(req,res,'report:read');res.json(await db.reportRun.findMany({where:where(a),include:{review:true},orderBy:{createdAt:'desc'},take:100}))});
 function write(path:string,permission:string,action:string,fn:(tx:Tx,a:Scope,req:Request)=>Promise<{id:string}>){
  app.post(base+path,async(req,res)=>{
   const a=scope(req,res,permission),key=z.string().min(1).max(128).parse(req.header('Idempotency-Key')),digest=sha([req.path,req.body]),receiptKey={...where(a),actorId:a.userId,key};
   const prior=()=>db.commercialMutation.findUnique({where:{tenantId_siteId_actorId_key:receiptKey}});
   const replay=(r:{digest:string;response:Prisma.JsonValue})=>{if(r.digest!==digest)throw fail(409,'Idempotency key conflict');res.status(200).json(r.response)};
   const old=await prior();if(old){replay(old);return}
   try{const out=await db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT "id" FROM "Site" WHERE "tenantId"=${a.tenantId} AND "id"=${a.siteId} FOR UPDATE`;
    const existing=await tx.commercialMutation.findUnique({where:{tenantId_siteId_actorId_key:receiptKey}});
    if(existing){if(existing.digest!==digest)throw fail(409,'Idempotency key conflict');return {replayed:true,response:existing.response}}
    const row=await fn(tx,a,req),response=JSON.parse(JSON.stringify(row)) as Prisma.InputJsonValue;
    await tx.auditEvent.create({data:{id:randomUUID(),...where(a),actorId:a.userId,action,entityId:row.id,traceId:res.locals.traceId}});
    await tx.outboxEvent.create({data:{id:randomUUID(),...where(a),type:'commercial.'+action.toLowerCase(),payload:{id:row.id,demo:true}}});
    await tx.commercialMutation.create({data:{...receiptKey,digest,response}});return {replayed:false,response};
   },{timeout:30000});res.status(out.replayed?200:201).json(out.response)}catch(e){const r=await prior();if(r){replay(r);return}throw e}
  });
 }
 write('/invoices/draft','finance:write','DRAFT_INVOICE_CREATED',async(tx,a,req)=>{
  const d=z.object({contractId:id,month,sourceKeys:z.array(z.string().min(1).max(160)).min(1).max(maxRows)}).strict().refine(v=>new Set(v.sourceKeys).size===v.sourceKeys.length).parse(req.body);
  const p=await billingPreview(tx,a,d.contractId,d.month),selected=p.available.filter(x=>d.sourceKeys.includes(x.sourceKey));
  if(selected.length!==d.sourceKeys.length)throw fail(409,'Billable source unavailable, already billed, or requires review; reload preview');
  const total=sumInr(selected.map(x=>x.amount));if(paise(total)<=0n)throw fail(409,'Positive draft total required');
  const invoiceId=randomUUID(),i=await tx.draftInvoice.create({data:{...where(a),id:invoiceId,contractId:d.contractId,reference:'DEMO-DRAFT-'+invoiceId.slice(0,12).toUpperCase(),periodStart:p.start,periodEnd:p.end,currency:'INR',total,calculationVersion,createdBy:a.userId}});
  await tx.billableEvent.createMany({data:selected.map(({label,...line})=>({...line,...where(a),id:randomUUID(),invoiceId}))});
  return invoiceSummary(await getInvoice(tx,a,i.id));
 });
 write('/invoices/:invoiceId/review','finance:review','INVOICE_DEMO_REVIEWED',async(tx,a,req)=>{
  const d=z.object({note}).strict().parse(req.body),i=await getInvoice(tx,a,id.parse(req.params.invoiceId));if(i.createdBy===a.userId)throw fail(403,'Independent reviewer required');if(i.review)throw fail(409,'Draft already reviewed');
  if(sumInr(i.lines.map(x=>x.amount.toFixed(2)))!==i.total.toFixed(2))throw fail(409,'Invoice line reconciliation failed');
  await tx.invoiceReview.create({data:{...where(a),invoiceId:i.id,reviewerId:a.userId,note:d.note}});return invoiceSummary(await getInvoice(tx,a,i.id));
 });
 write('/invoices/:invoiceId/demo-payments','finance:write','DEMO_PAYMENT_RECORDED',async(tx,a,req)=>{
  const d=z.object({reference:note,amount:money}).strict().parse(req.body),i=await getInvoice(tx,a,id.parse(req.params.invoiceId));if(!i.review)throw fail(409,'Independent draft review required first');
  if(paise(d.amount)>paise(unpaid(i.total.toFixed(2),i.payments.map(p=>p.amount.toFixed(2))).outstanding))throw fail(409,'Demo payment would exceed outstanding amount');
  await tx.demoPayment.create({data:{...where(a),id:randomUUID(),invoiceId:i.id,...d,createdBy:a.userId}});return invoiceSummary(await getInvoice(tx,a,i.id));
 });
 write('/reports/draft','report:write','ANNUAL_WORKING_PAPER_CREATED',async(tx,a,req)=>{
  const d=z.object({year,coverageEvidenceId:id.optional()}).strict().parse(req.body);
  if(d.coverageEvidenceId&&!await tx.evidence.findFirst({where:{...where(a),id:d.coverageEvidenceId}}))throw fail(404,'Evidence not found');
  const snapshot=await annualSnapshot(tx,a,d.year,d.coverageEvidenceId??null);
  return tx.reportRun.create({data:{...where(a),id:randomUUID(),year:d.year,coverageEvidenceId:d.coverageEvidenceId,snapshot:JSON.parse(JSON.stringify(snapshot)),sourceDigest:sha(snapshot),createdBy:a.userId}});
 });
 write('/reports/:reportId/review','report:review','ANNUAL_DATASET_DEMO_REVIEWED',async(tx,a,req)=>{
  const d=z.object({note}).strict().parse(req.body),r=await tx.reportRun.findFirst({where:{...where(a),id:id.parse(req.params.reportId)},include:{review:true}});if(!r)throw fail(404,'Working paper not found');
  if(r.createdBy===a.userId)throw fail(403,'Independent reviewer required');if(r.review)throw fail(409,'Dataset already reviewed');
  const current=await annualSnapshot(tx,a,r.year,r.coverageEvidenceId);
  if(!current.reviewable||sha(current)!==r.sourceDigest)throw fail(409,'Missing data, reconciliation issues or changed source records; create a new draft after resolving issues');
  await tx.reportReview.create({data:{...where(a),reportId:r.id,reviewerId:a.userId,note:d.note}});return {...r,reviewed:true};
 });
}
