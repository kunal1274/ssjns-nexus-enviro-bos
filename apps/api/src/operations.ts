import type {Express,Request,Response} from 'express';
import {Prisma,PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {createHash,randomUUID} from 'node:crypto';
import {demoTaxonomy,taxonomyVersion,grams,kg,reconcile,storageState,type WasteCategory} from '../../../packages/domain/operations.ts';

type Scope={tenantId:string;siteId:string;userId:string;permissions:string[];siteIds:string[]};
type Tx=Prisma.TransactionClient;
const base='/api/v1/sites/:siteId/operations';
const fail=(status:number,message:string)=>Object.assign(Error(message),{status});
const id=z.string().min(1).max(120),name=z.string().trim().min(1).max(160),desc=z.string().trim().min(1).max(2000),when=z.coerce.date();
const category=z.enum(['DEMO_YELLOW','DEMO_RED','DEMO_WHITE','DEMO_BLUE']);
const weight=z.string().regex(/^\d{1,9}(\.\d{1,3})?$/),positive=weight.refine(s=>grams(s)>0n);
const scopeWhere=(a:Scope)=>({tenantId:a.tenantId,siteId:a.siteId});
const sha=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
async function accepted(tx:Tx,a:Scope,evidenceId:string){
 const e=await tx.evidence.findFirst({where:{...scopeWhere(a),id:evidenceId},include:{payload:true,review:true}});
 return !!e?.payload&&e.review?.outcome==='ACCEPTED'&&sha(e.payload.content)===e.sha256;
}
async function requireEvidence(tx:Tx,a:Scope,evidenceId:string){if(!await accepted(tx,a,evidenceId))throw fail(409,'Accepted scoped synthetic evidence with valid digest required')}
async function getWaste(tx:Tx,a:Scope,wasteId:string){
 const w=await tx.opsWaste.findFirst({where:{...scopeWhere(a),id:wasteId},include:{events:{orderBy:[{createdAt:'asc'},{id:'asc'}]},collection:{include:{trip:true,contract:{include:{customer:true}}}}}});if(!w)throw fail(404,'Barcode record not found');return w;
}
type Waste=Awaited<ReturnType<typeof getWaste>>;
function balance(w:Waste){return reconcile(w.collectedKg.toString(),w.events.map(e=>({kind:e.kind,weight:e.weight?.toString()??null,residue:e.residue?.toString()??null})))}
function traceState(w:Waste){
 const b=balance(w),receipt=w.events.find(e=>e.kind==='RECEIPT'),treatment=w.events.find(e=>e.kind==='TREATMENT');
 const review=w.events.find(e=>e.kind==='EXCEPTION_REVIEW'&&e.data&&typeof e.data==='object'&&!Array.isArray(e.data)&&e.data.issue==='VARIANCE');
 const ageReview=w.events.find(e=>e.kind==='EXCEPTION_REVIEW'&&e.data&&typeof e.data==='object'&&!Array.isArray(e.data)&&e.data.issue==='AGE');
 const age=storageState(w.generatedAt,treatment?.createdAt??new Date(),w.category);
 const variance=!!receipt&&b.receiptVarianceKg!=='0.000';
 const unresolved=variance&&!review,ageUnresolved=age!=='WITHIN_DEMO_WINDOW'&&!ageReview&&!treatment;
 const state=treatment?(b.residueClosingKg==='0.000'?'DEMO_CLOSED':'TREATMENT_RECORDED'):receipt?(unresolved||ageUnresolved?'REVIEW_REQUIRED':'RECEIVED'):'COLLECTED';
 return {...w,financial:undefined,balance:b,state,age,varianceReviewRequired:unresolved,ageReviewRequired:ageUnresolved,tripGps:w.collection.trip.gpsLat===null?'UNKNOWN':'SIMULATED',demo:true,productionAuthorised:false};
}
function caseState(c:{severity:string;dueAt:Date;notificationDueAt:Date|null;actions:{kind:string}[]}){
 const closed=c.actions.some(a=>a.kind==='CLOSURE'),notified=c.actions.some(a=>a.kind==='NOTIFICATION');
 return {status:closed?'DEMO_CLOSED':'OPEN',notificationRequired:c.severity==='MAJOR'&&!notified,notificationOverdue:!notified&&!!c.notificationDueAt&&c.notificationDueAt<new Date(),capaRecorded:c.actions.some(a=>a.kind==='CAPA'),overdue:!closed&&c.dueAt<new Date()};
}
async function appendWaste(tx:Tx,a:Scope,wasteId:string,kind:string,data:Prisma.InputJsonValue,more:{weight?:string;residue?:string;evidenceId?:string;recipientId?:string}={}){
 return tx.opsWasteEvent.create({data:{id:randomUUID(),...scopeWhere(a),wasteId,kind,data,createdBy:a.userId,...more}});
}
export async function readTrace(tx:Tx,a:Scope,barcode:string){
 const w=await tx.opsWaste.findFirst({where:{...scopeWhere(a),barcode}});if(!w)throw fail(404,'Barcode not found');
 return traceState(await getWaste(tx,a,w.id));
}
export async function readDailyRegister(tx:Tx,a:Scope,day:string){
  const start=new Date(day+'T00:00:00Z');if(!Number.isFinite(start.getTime())||start.toISOString().slice(0,10)!==day)throw fail(400,'Invalid date');
  const end=new Date(start.getTime()+86400000),where=scopeWhere(a);
  const rows=await (async()=>{
   const list=await tx.opsWaste.findMany({where:{...where,collectedAt:{lt:end}},select:{id:true,collectedAt:true},orderBy:{collectedAt:'asc'}});
   const output=[];for(const row of list){
    const w=await getWaste(tx,a,row.id),before=w.events.filter(e=>e.createdAt<start),through=w.events.filter(e=>e.createdAt<end);
    if(row.collectedAt<start&&before.some(e=>e.kind==='RECEIPT')&&!w.events.some(e=>e.createdAt>=start&&e.createdAt<end)&&balance({...w,events:before}).untreatedClosingKg==='0.000'&&balance({...w,events:before}).residueClosingKg==='0.000')continue;
    output.push({wasteId:w.id,barcode:w.barcode,category:w.category,collectedAt:w.collectedAt,opening:row.collectedAt>=start?reconcile('0.000',[]):balance({...w,events:before}),closing:balance({...w,events:through}),events:through.filter(e=>e.createdAt>=start).map(e=>({id:e.id,kind:e.kind,weight:e.weight?.toString()??null,residue:e.residue?.toString()??null,createdAt:e.createdAt}))});
   }return output;
  })();const totals=Object.keys(demoTaxonomy).map(category=>{
   const items=rows.filter(r=>r.category===category),sum=(values:string[])=>kg(values.reduce((n,v)=>n+grams(v),0n));
   const eventSum=(kind:string,field:'weight'|'residue')=>sum(items.flatMap(r=>r.events.filter(e=>e.kind===kind&&e[field]!==null).map(e=>e[field]!)));
   return {category,openingUntreatedKg:sum(items.map(r=>r.opening.untreatedClosingKg)),receivedKg:eventSum('RECEIPT','weight'),treatedKg:eventSum('TREATMENT','weight'),closingUntreatedKg:sum(items.map(r=>r.closing.untreatedClosingKg)),openingResidueKg:sum(items.map(r=>r.opening.residueClosingKg)),generatedResidueKg:eventSum('TREATMENT','residue'),dispatchedResidueKg:eventSum('DISPOSAL','weight'),closingResidueKg:sum(items.map(r=>r.closing.residueClosingKg))};
  });return {date:day,zone:'UTC',rows,totals,demo:true};
}
export async function readSafetyCases(tx:Tx,a:Scope,incidentId?:string){
 const rows=await tx.opsSafetyCase.findMany({where:{...scopeWhere(a),...(incidentId?{id:incidentId}:{})},include:{actions:{orderBy:{createdAt:'asc'}}},take:100,orderBy:{occurredAt:'desc'}});
 if(incidentId&&!rows.length)throw fail(404,'Incident not found');
 return rows.map(c=>({...c,...caseState(c),demo:true}));
}
export function registerOperations(app:Express,db:PrismaClient,scope:(req:Request,res:Response,p:string)=>Scope){
 app.get(base,async(req,res)=>{
  const a=scope(req,res,'ops:read'),where=scopeWhere(a);
  const [customers,contracts,trips,collections,packages,recipients]=await Promise.all([
   db.opsCustomer.findMany({where,take:100,orderBy:{code:'asc'}}),db.opsContract.findMany({where,take:100,orderBy:{reference:'asc'},include:{customer:true}}),
   db.opsTrip.findMany({where,take:100,orderBy:{reference:'desc'}}),db.opsCollection.findMany({where,take:100,orderBy:{dueAt:'desc'},include:{contract:{include:{customer:true}},trip:true}}),
   db.opsWaste.findMany({where,take:100,orderBy:{collectedAt:'desc'},select:{id:true,barcode:true,category:true,collectedKg:true,collectedAt:true}}),
   db.opsRecipient.findMany({where,take:100,orderBy:{name:'asc'}})
  ]);
  res.json({customers,contracts,trips,collections:collections.map(c=>({...c,overdue:c.status==='SCHEDULED'&&c.dueAt<new Date(),gps:c.trip.gpsLat===null?'UNKNOWN':'SIMULATED'})),packages,recipients,taxonomy:demoTaxonomy,taxonomyVersion,demo:true});
 });
 // Exact scoped headline totals, not the limited Operations list. Each stage is
 // attributed to its own event timestamp; a receipt need not belong to a collection in this window.
 app.get(base+'/control-tower',async(req,res)=>{
  const a=scope(req,res,'ops:read'),where=scopeWhere(a),{days}=z.object({days:z.enum(['7','30']).default('30')}).strict().parse(req.query);
  const now=new Date(),start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-(Number(days)-1)*86400000);
  const period={gte:start,lte:now};
  res.json(await db.$transaction(async tx=>{
   const [customers,vehicles,missed,collections,stageRows,variance]=await Promise.all([
    tx.opsCustomer.count({where}),
    tx.opsTrip.groupBy({by:['vehicleRef'],where}),
    tx.opsCollection.count({where:{...where,status:'SCHEDULED',dueAt:{lt:now}}}),
    tx.opsWaste.aggregate({where:{...where,collectedAt:period},_count:{_all:true},_sum:{collectedKg:true}}),
    tx.opsWasteEvent.groupBy({by:['kind'],where:{...where,createdAt:period,kind:{in:['RECEIPT','TREATMENT','DISPOSAL']}},_sum:{weight:true,residue:true},_count:{_all:true}}),
    tx.$queryRaw<{count:bigint}[]>`SELECT COUNT(*) AS count FROM "OpsWasteEvent" e JOIN "OpsWaste" w ON w."id"=e."wasteId" AND w."tenantId"=e."tenantId" AND w."siteId"=e."siteId" WHERE e."tenantId"=${a.tenantId} AND e."siteId"=${a.siteId} AND e."kind"='RECEIPT' AND e."createdAt">=${start} AND e."createdAt"<=${now} AND e."weight"<>w."collectedKg"`
   ]);
   const stage=(kind:string)=>stageRows.find(r=>r.kind===kind);
   const decimal=(v:Prisma.Decimal|null|undefined)=>v?.toFixed(3)??'0.000';
   return {demo:true,productionAuthorised:false,asOf:now.toISOString(),from:start.toISOString(),zone:'UTC',days:Number(days),
    recordedCustomers:customers,recordedVehicleReferences:vehicles.length,overdueScheduledPickups:missed,
    collected:{count:collections._count._all,kg:decimal(collections._sum.collectedKg)},
    received:{count:stage('RECEIPT')?._count._all??0,kg:decimal(stage('RECEIPT')?._sum.weight)},
    treated:{count:stage('TREATMENT')?._count._all??0,kg:decimal(stage('TREATMENT')?._sum.weight)},
    residueGeneratedKg:decimal(stage('TREATMENT')?._sum.residue),residueDispatchedKg:decimal(stage('DISPOSAL')?._sum.weight),
    receiptVarianceEvents:Number(variance[0]?.count??0n),
    regulatorSync:{mode:'NOT_CONNECTED',acknowledgedEvents:null,pendingEvents:null,failedEvents:null},
    limitations:['Stage totals use each event timestamp, not a closed cohort or stock balance.','Receipt variance events include reviewed and unresolved discrepancies.','Vehicle references are recorded trip identifiers, not active fleet certification.','No live regulator interface or acknowledgements exist in this gate.']
   };
  },{isolationLevel:'RepeatableRead'}));
 });
 app.get(base+'/trace',async(req,res)=>{
  const a=scope(req,res,'ops:read'),barcode=name.parse(req.query.barcode);
  res.json(await db.$transaction(tx=>readTrace(tx,a,barcode),{isolationLevel:'RepeatableRead'}));
 });
 app.get(base+'/register',async(req,res)=>{
  const a=scope(req,res,'ops:read'),day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(req.query.date);
  res.json(await db.$transaction(tx=>readDailyRegister(tx,a,day),{isolationLevel:'RepeatableRead',timeout:30000}));
 });
 app.get(base+'/cases',async(req,res)=>{
  const a=scope(req,res,'safety:read');res.json(await readSafetyCases(db,a));
 });
 app.get(base+'/workers',async(req,res)=>{
  const a=scope(req,res,'safety:read'),rows=await db.opsWorkerCheck.findMany({where:scopeWhere(a),take:100,orderBy:{createdAt:'desc'}});
  res.json(rows.map(w=>({...w,training:w.trainingUntil&&w.trainingUntil>=new Date()?'CURRENT_DEMO':'MISSING_OR_EXPIRED',demo:true})));
 });
 function write(path:string,permission:string,action:string,fn:(tx:Tx,a:Scope,req:Request)=>Promise<{id:string}>){
  app.post(base+path,async(req,res)=>{
   const a=scope(req,res,permission),key=z.string().min(1).max(128).parse(req.header('Idempotency-Key')),digest=sha(req.path+'\n'+JSON.stringify(req.body)),receiptKey={...scopeWhere(a),actorId:a.userId,key};
   const prior=()=>db.opsMutation.findUnique({where:{tenantId_siteId_actorId_key:receiptKey}});
   const replay=(r:{digest:string;response:Prisma.JsonValue})=>{if(r.digest!==digest)throw fail(409,'Idempotency key conflict');res.status(200).json(r.response)};
   const old=await prior();if(old){replay(old);return}
   try{const output=await db.$transaction(async tx=>{
    // Serialise scoped writes to avoid overlapping scans, receipts, releases and dispatches.
    await tx.$queryRaw`SELECT "id" FROM "Site" WHERE "tenantId"=${a.tenantId} AND "id"=${a.siteId} FOR UPDATE`;
    const existing=await tx.opsMutation.findUnique({where:{tenantId_siteId_actorId_key:receiptKey}});if(existing){if(existing.digest!==digest)throw fail(409,'Idempotency key conflict');return {replayed:true,response:existing.response}}
    const row=await fn(tx,a,req),response=JSON.parse(JSON.stringify(row)) as Prisma.InputJsonValue;
    await tx.auditEvent.create({data:{id:randomUUID(),...scopeWhere(a),actorId:a.userId,action,entityId:row.id,traceId:res.locals.traceId}});
    await tx.outboxEvent.create({data:{id:randomUUID(),...scopeWhere(a),type:'operations.'+action.toLowerCase(),payload:{id:row.id,demo:true}}});
    await tx.opsMutation.create({data:{...receiptKey,digest,response}});
    return {replayed:false,response};
   });res.status(output.replayed?200:201).json(output.response)}catch(e){const r=await prior();if(r){replay(r);return}throw e}
  });
 }
 write('/customers','ops:write','CUSTOMER_CREATED',async(tx,a,req)=>tx.opsCustomer.create({data:{id:randomUUID(),...scopeWhere(a),...z.object({code:name,name,serviceZone:name,contactRef:name}).strict().parse(req.body)}}));
 write('/contracts','ops:write','CONTRACT_CREATED',async(tx,a,req)=>{
  const d=z.object({customerId:id,reference:name,starts:when,ends:when,chargingMethod:z.enum(['PER_KG','PER_COLLECTION','FIXED_MONTHLY']),demoRate:z.string().regex(/^\d{1,12}(\.\d{1,2})?$/),categories:z.array(category).min(1).max(4)}).strict().refine(x=>x.ends>=x.starts&&new Set(x.categories).size===x.categories.length).parse(req.body);
  if(!await tx.opsCustomer.findFirst({where:{...scopeWhere(a),id:d.customerId}}))throw fail(404,'Customer not found');
  return tx.opsContract.create({data:{id:randomUUID(),...scopeWhere(a),...d}});
 });
 write('/trips','ops:write','TRIP_CREATED',async(tx,a,req)=>{
  const d=z.object({reference:name,vehicleRef:name,driverRef:name,serviceZone:name,gpsLat:z.number().min(-90).max(90).optional(),gpsLon:z.number().min(-180).max(180).optional(),labelEvidenceId:id.optional()}).strict().refine(x=>(x.gpsLat===undefined)===(x.gpsLon===undefined)).parse(req.body);
  if(d.labelEvidenceId)await requireEvidence(tx,a,d.labelEvidenceId);
  return tx.opsTrip.create({data:{id:randomUUID(),...scopeWhere(a),...d}});
 });
 write('/collections','ops:write','COLLECTION_SCHEDULED',async(tx,a,req)=>{
  const d=z.object({reference:name,contractId:id,tripId:id,dueAt:when}).strict().parse(req.body),where=scopeWhere(a);
  const c=await tx.opsContract.findFirst({where:{...where,id:d.contractId},include:{customer:true}}),t=await tx.opsTrip.findFirst({where:{...where,id:d.tripId}});
  if(!c||!t)throw fail(404,'Contract or trip not found');if(d.dueAt<c.starts||d.dueAt>c.ends)throw fail(409,'Collection outside contract validity');if(c.customer.serviceZone!==t.serviceZone)throw fail(409,'Trip outside contract customer service zone');
  return tx.opsCollection.create({data:{id:randomUUID(),...where,...d,createdBy:a.userId}});
 });
 write('/collections/:collectionId/scan','ops:write','PACKAGE_COLLECTED',async(tx,a,req)=>{
  const d=z.object({barcode:name,barcodeSource:z.enum(['LOCAL_DEMO','EXTERNAL_DEMO']),category,generatedAt:when.nullable(),collectedKg:positive}).strict().parse(req.body),where=scopeWhere(a),collectionId=id.parse(req.params.collectionId);
  const c=await tx.opsCollection.findFirst({where:{...where,id:collectionId},include:{contract:true}});
  if(!c)throw fail(404,'Collection not found');if(c.status==='MISSED')throw fail(409,'Missed collection; schedule a new visit');if(!c.contract.categories.includes(d.category))throw fail(409,'Category not included in contract');
  if(d.generatedAt&&d.generatedAt>new Date())throw fail(400,'Generation time cannot be in the future');if(new Date()<c.contract.starts||new Date()>c.contract.ends)throw fail(409,'Contract not current');
  if(await tx.opsWaste.findFirst({where:{...where,barcode:d.barcode}}))throw fail(409,'Duplicate barcode; no extra weight recorded');
  const w=await tx.opsWaste.create({data:{id:randomUUID(),...where,collectionId,...d,taxonomyVersion,createdBy:a.userId}});
  await appendWaste(tx,a,w.id,'COLLECTED',{barcodeSource:d.barcodeSource,taxonomyVersion},{weight:d.collectedKg});
  await tx.opsCollection.update({where:{id:c.id},data:{status:'COLLECTED'}});return w;
 });
 write('/collections/:collectionId/missed','ops:write','MISSED_COLLECTION_RECORDED',async(tx,a,req)=>{
  const d=z.object({reason:desc,owner:name}).strict().parse(req.body),where=scopeWhere(a),collectionId=id.parse(req.params.collectionId);
  const c=await tx.opsCollection.findFirst({where:{...where,id:collectionId}});if(!c)throw fail(404,'Collection not found');if(c.status!=='SCHEDULED'||c.dueAt>new Date())throw fail(409,'Only overdue scheduled collections can be marked missed');
  await tx.opsCollection.update({where:{id:c.id},data:{status:'MISSED'}});
  return tx.opsSafetyCase.create({data:{id:randomUUID(),...where,collectionId,reference:'MISSED-'+c.id,kind:'MISSED_COLLECTION',severity:'NORMAL',description:d.reason,owner:d.owner,occurredAt:new Date(),dueAt:new Date(Date.now()+86400000),createdBy:a.userId}});
 });
 write('/waste/:wasteId/receipt','ops:write','RECEIPT_RECORDED',async(tx,a,req)=>{
  const d=z.object({receivedKg:positive,reference:name}).strict().parse(req.body),w=await getWaste(tx,a,id.parse(req.params.wasteId));
  if(w.events.some(e=>e.kind==='RECEIPT'))throw fail(409,'Receipt already recorded; original retained');
  return appendWaste(tx,a,w.id,'RECEIPT',{reference:d.reference,varianceKg:kg(grams(d.receivedKg)-grams(w.collectedKg.toString()))},{weight:d.receivedKg});
 });
 write('/waste/:wasteId/exception-review','ops:review','WASTE_EXCEPTION_REVIEWED',async(tx,a,req)=>{
  const d=z.object({issue:z.enum(['VARIANCE','AGE']),reason:desc,safeguard:desc,evidenceId:id}).strict().parse(req.body),w=await getWaste(tx,a,id.parse(req.params.wasteId)),s=traceState(w);
  if(w.createdBy===a.userId||w.events.filter(e=>e.kind==='RECEIPT').some(e=>e.createdBy===a.userId))throw fail(403,'Independent reviewer required');
  if(d.issue==='VARIANCE'&&!s.varianceReviewRequired||d.issue==='AGE'&&!s.ageReviewRequired)throw fail(409,'No unresolved issue of this kind');await requireEvidence(tx,a,d.evidenceId);
  return appendWaste(tx,a,w.id,'EXCEPTION_REVIEW',{issue:d.issue,reason:d.reason,safeguard:d.safeguard,demoOnly:true},{evidenceId:d.evidenceId});
 });
 write('/waste/:wasteId/treatment','ops:write','TREATMENT_RECORDED_DEMO',async(tx,a,req)=>{
  const d=z.object({method:z.enum(['SIM_A','SIM_B','SIM_C','SIM_D']),equipmentRef:name,workerRef:name,procedureVersion:name,measurementRef:name,testOutcome:z.literal('DEMO_ACCEPTED'),residueKg:weight,evidenceId:id}).strict().parse(req.body),w=await getWaste(tx,a,id.parse(req.params.wasteId)),s=traceState(w);
  if(!s.balance.receivedKg||w.events.some(e=>e.kind==='TREATMENT'))throw fail(409,'Receipt required and treatment recorded once');
  if(s.varianceReviewRequired||s.ageReviewRequired)throw fail(409,'Receipt or storage exception requires independent review');
  if(d.method!==demoTaxonomy[w.category as WasteCategory]||w.taxonomyVersion!==taxonomyVersion)throw fail(409,'Demo category and method mismatch');
  if(!w.collection.trip.labelEvidenceId||!await accepted(tx,a,w.collection.trip.labelEvidenceId))throw fail(409,'Reviewed demo trip label evidence required');
  await requireEvidence(tx,a,d.evidenceId);
  const worker=await tx.opsWorkerCheck.findFirst({where:{...scopeWhere(a),workerRef:d.workerRef},orderBy:{createdAt:'desc'}});
  if(!worker?.trainingUntil||worker.trainingUntil<new Date()||!worker.ppeReady||worker.healthFitness!=='DEMO_READY'||worker.vaccinationStatus!=='DEMO_RECORDED')throw fail(409,'Synthetic worker readiness evidence incomplete');
  if(grams(d.residueKg)>grams(s.balance.receivedKg))throw fail(409,'Residue cannot exceed received input');
  return appendWaste(tx,a,w.id,'TREATMENT',{method:d.method,equipmentRef:d.equipmentRef,workerRef:d.workerRef,procedureVersion:d.procedureVersion,measurementRef:d.measurementRef,testOutcome:d.testOutcome,taxonomyVersion,demoOnly:true},{weight:s.balance.receivedKg,residue:d.residueKg,evidenceId:d.evidenceId});
 });
 write('/recipients','ops:write','RECIPIENT_REGISTERED_DEMO',async(tx,a,req)=>{
  const d=z.object({name,scope:z.literal('DEMO_RESIDUE'),validUntil:when,evidenceId:id}).strict().parse(req.body);await requireEvidence(tx,a,d.evidenceId);
  return tx.opsRecipient.create({data:{id:randomUUID(),...scopeWhere(a),...d}});
 });
 write('/waste/:wasteId/disposal','ops:write','DISPOSAL_RECORDED_DEMO',async(tx,a,req)=>{
  const d=z.object({recipientId:id,dispatchedKg:positive,acknowledgement:name,evidenceId:id}).strict().parse(req.body),w=await getWaste(tx,a,id.parse(req.params.wasteId)),s=traceState(w);
  if(!w.events.some(e=>e.kind==='TREATMENT')||grams(d.dispatchedKg)>grams(s.balance.residueClosingKg))throw fail(409,'Treatment record and sufficient residue required');
  const recipient=await tx.opsRecipient.findFirst({where:{...scopeWhere(a),id:d.recipientId}});if(!recipient)throw fail(404,'Recipient not found');if(recipient.scope!=='DEMO_RESIDUE'||recipient.validUntil<new Date()||!await accepted(tx,a,recipient.evidenceId))throw fail(409,'Current reviewed demo recipient evidence required');
  await requireEvidence(tx,a,d.evidenceId);return appendWaste(tx,a,w.id,'DISPOSAL',{acknowledgement:d.acknowledgement,demoOnly:true},{recipientId:d.recipientId,weight:d.dispatchedKg,evidenceId:d.evidenceId});
 });
 write('/cases','safety:write','SAFETY_CASE_OPENED',async(tx,a,req)=>{
  const d=z.object({reference:name,kind:z.enum(['INCIDENT','INSPECTION','NOTICE','NEAR_MISS']),severity:z.enum(['NORMAL','MAJOR']),description:desc,owner:name,occurredAt:when,dueAt:when,wasteId:id.optional()}).strict().refine(x=>x.dueAt>=x.occurredAt&&x.occurredAt<=new Date()).parse(req.body);
  if(d.wasteId)await getWaste(tx,a,d.wasteId);
  return tx.opsSafetyCase.create({data:{id:randomUUID(),...scopeWhere(a),...d,notificationDueAt:d.severity==='MAJOR'?new Date(d.occurredAt.getTime()+86400000):null,createdBy:a.userId}});
 });
 write('/cases/:caseId/actions','safety:write','SAFETY_ACTION_RECORDED',async(tx,a,req)=>{
  const d=z.object({kind:z.enum(['NOTIFICATION','CAPA']),note:desc,evidenceId:id}).strict().parse(req.body),c=await tx.opsSafetyCase.findFirst({where:{...scopeWhere(a),id:id.parse(req.params.caseId)},include:{actions:true}});
  if(!c)throw fail(404,'Case not found');if(caseState(c).status==='DEMO_CLOSED')throw fail(409,'Closed record immutable');await requireEvidence(tx,a,d.evidenceId);
  return tx.opsSafetyAction.create({data:{id:randomUUID(),...scopeWhere(a),caseId:c.id,...d,createdBy:a.userId}});
 });
 write('/cases/:caseId/close','safety:review','SAFETY_CASE_CLOSED_DEMO',async(tx,a,req)=>{
  const d=z.object({note:desc,evidenceId:id}).strict().parse(req.body),c=await tx.opsSafetyCase.findFirst({where:{...scopeWhere(a),id:id.parse(req.params.caseId)},include:{actions:true}});if(!c)throw fail(404,'Case not found');const s=caseState(c);
  if(c.createdBy===a.userId||c.actions.some(x=>x.createdBy===a.userId))throw fail(403,'Independent reviewer required');
  if(s.status==='DEMO_CLOSED'||s.notificationRequired||!s.capaRecorded)throw fail(409,'Open case with CAPA and required notification evidence needed');
  await requireEvidence(tx,a,d.evidenceId);return tx.opsSafetyAction.create({data:{id:randomUUID(),...scopeWhere(a),caseId:c.id,kind:'CLOSURE',...d,createdBy:a.userId}});
 });
 write('/workers','safety:write','WORKER_CHECK_RECORDED',async(tx,a,req)=>tx.opsWorkerCheck.create({data:{id:randomUUID(),...scopeWhere(a),...z.object({workerRef:name,trainingUntil:when.nullable(),ppeReady:z.boolean(),healthFitness:z.enum(['DEMO_READY','UNKNOWN']),vaccinationStatus:z.enum(['DEMO_RECORDED','UNKNOWN'])}).strict().parse(req.body),createdBy:a.userId}}));
}
