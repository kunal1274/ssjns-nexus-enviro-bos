import type {Express,Request,Response} from 'express';
import {Prisma,PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {createHash,randomUUID} from 'node:crypto';
import {budgetTotals,paise,permitDisplay} from '../../../packages/domain/project.ts';
import {scopeDecision} from '../../../packages/domain/index.ts';

type Scope={tenantId:string;siteId:string;userId:string;permissions:string[];siteIds:string[]};
type Tx=Prisma.TransactionClient;
type Scoped={tenantId:string;siteId:string;projectId:string};
const fail=(status:number,message:string)=>Object.assign(Error(message),{status});
const base='/api/v1/sites/:siteId/projects';
const name=z.string().trim().min(1).max(160),description=z.string().trim().min(1).max(2000);
const id=z.string().min(1).max(100);
const money=z.string().regex(/^\d{1,12}(\.\d{1,2})?$/).refine(x=>paise(x)>0n,'Amount must be positive');
const capacity=z.number().positive().max(1e9).refine(x=>Math.abs(x*1000-Math.round(x*1000))<0.0001,'Maximum three decimals');
const projectInput=z.object({code:name,name,description,proposedCapacity:capacity}).strict();
const workInput=z.object({code:name,name,owner:name,parentId:id.optional(),startAt:z.coerce.date(),dueAt:z.coerce.date()}).strict().refine(x=>x.dueAt>=x.startAt,'Invalid schedule');
const budgetInput=z.object({lines:z.array(z.object({workId:id,amount:money}).strict()).min(1).max(100)}).strict().refine(x=>new Set(x.lines.map(l=>l.workId)).size===x.lines.length,'Duplicate WBS');
const orderInput=z.object({workId:id,number:name,vendor:name,amount:money}).strict();
const costInput=z.object({workId:id,orderId:id.optional(),reference:name,amount:money}).strict();
const conditionInput=z.object({kind:z.enum(['TOR','EIA','HEARING','EC','CTE','CTO','BMW','BMW_MODIFICATION','OTHER']),scope:z.enum(['EXISTING','EXPANSION']),description,owner:name,dueAt:z.coerce.date(),permitId:id.optional()}).strict();
const permitKind=(kind:string)=>kind==='BMW_MODIFICATION'?'BMW':kind;
const permitKinds=['EC','CTE','CTO','BMW'] as const;
const hash=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
const projectWhere=(a:Scope,projectId:string)=>({tenantId:a.tenantId,siteId:a.siteId,projectId});
const scopeWhere=(a:Scope)=>({tenantId:a.tenantId,siteId:a.siteId});
async function requireProject(tx:Tx,a:Scope,projectId:string,lock=false){
 const key={...scopeWhere(a),id:projectId};
 if(lock)await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "tenantId"=${a.tenantId} AND "siteId"=${a.siteId} AND "id"=${projectId} FOR UPDATE`;
 const p=await tx.project.findFirst({where:key});if(!p)throw fail(404,'Project not found');return p;
}
async function workExists(tx:Tx,w:Scoped,workId:string){
 if(!await tx.workPackage.findFirst({where:{...w,id:workId}}))throw fail(404,'WBS not found');
}
async function acceptedEvidence(tx:Tx,a:Scope,evidenceId:string){
 const e=await tx.evidence.findFirst({where:{...scopeWhere(a),id:evidenceId},include:{payload:true,review:true}});
 return !!e?.payload&&e.review?.outcome==='ACCEPTED'&&hash(e.payload.content)===e.sha256;
}
export async function details(tx:Tx,a:Scope,projectId:string){
 const project=await requireProject(tx,a,projectId),w=projectWhere(a,projectId);
 const [work,budgets,orders,costs,conditions,changes,permits]=await Promise.all([
  tx.workPackage.findMany({where:w,orderBy:{code:'asc'}}),
  tx.projectBudget.findMany({where:w,include:{lines:true},orderBy:{version:'desc'}}),
  tx.projectOrder.findMany({where:w,orderBy:{createdAt:'desc'}}),
  tx.projectCost.findMany({where:w,orderBy:{createdAt:'desc'}}),
  tx.projectCondition.findMany({where:w,orderBy:{dueAt:'asc'}}),
  tx.capacityChange.findMany({where:w,orderBy:{createdAt:'desc'}}),
  tx.permit.findMany({where:scopeWhere(a),orderBy:{validUntil:'asc'}})
 ]);
 const now=new Date(),active=budgets.find(b=>b.status==='APPROVED');
 const linked=orders.map(o=>({...o,applied:costs.filter(c=>c.orderId===o.id).reduce((n,c)=>n.add(c.amount),new Prisma.Decimal(0)).toString()}));
 const summary=budgetTotals(active?.lines.map(l=>l.amount.toString())??[],linked.map(o=>({amount:o.amount.toString(),applied:o.applied})),costs.map(c=>c.amount.toString()));
 const wbsSummary=work.map(t=>({...t,delayed:!t.completedAt&&t.dueAt<now,financial:budgetTotals(active?.lines.filter(l=>l.workId===t.id).map(l=>l.amount.toString())??[],linked.filter(o=>o.workId===t.id).map(o=>({amount:o.amount.toString(),applied:o.applied})),costs.filter(c=>c.workId===t.id).map(c=>c.amount.toString()))}));
 const valid=[];for(const p of permits)if(p.status==='VERIFIED'&&await acceptedEvidence(tx,a,p.evidenceId))valid.push({...p,scope:p.scope as 'EXISTING'|'EXPANSION',capacityKgHr:p.capacityKgHr===null?null:Number(p.capacityKgHr)});
 // Fixed demonstration checklist, NOT a determination of legal applicability.
 const proposed=Number(project.proposedCapacity),requiredCapacity=Math.max(proposed,...changes.map(c=>Number(c.proposedCapacity)));
 const expansion=scopeDecision(valid,'EXPANSION',[...permitKinds],now,requiredCapacity);
 const register=permits.map(p=>({id:p.id,kind:p.kind,scope:p.scope,status:permitDisplay(p,now),validUntil:p.validUntil,capacityKgHr:p.capacityKgHr,expiresSoon:p.validUntil>=now&&p.validUntil.getTime()-now.getTime()<=30*86400000}));
 const checklist=conditions.map(c=>({...c,overdue:c.status==='OPEN'&&c.dueAt<now,permitStatus:c.permitId?register.find(p=>p.id===c.permitId)?.status??'UNKNOWN':'NOT_LINKED'}));
 return {project,work:wbsSummary,budgets,orders:linked,costs,summary:{...summary,baselineVersion:active?.version??null,currency:'INR'},conditions:checklist,changes,readiness:{register,recordedProposalKgHr:proposed,reviewTargetKgHr:requiredCapacity,existingPermits:register.filter(p=>p.scope==='EXISTING'),missingDemoKinds:'missing' in expansion?expansion.missing:permitKinds,allSelectedDemoPermitsReviewed:expansion.allowed,openConditions:conditions.filter(c=>c.status==='OPEN').length,capacityChangeRequests:changes.length,actualAuthorisedCapacityKgHr:null,applicability:'UNKNOWN_PENDING_CUSTOMER_EHS_REVIEW',productionAuthorised:false},asOf:now,demo:true};
}
export function registerProjects(app:Express,db:PrismaClient,scope:(req:Request,res:Response,p:string)=>Scope){
 const requireRead=(req:Request,res:Response)=>scope(req,res,'project:read');
 app.get(base,async(req,res)=>{const a=requireRead(req,res);const offset=z.coerce.number().int().min(0).max(10000).parse(req.query.offset??0);res.json(await db.project.findMany({where:scopeWhere(a),skip:offset,take:100,orderBy:{createdAt:'desc'}}))});
 app.get(base+'/:projectId',async(req,res)=>{const a=requireRead(req,res);res.json(await db.$transaction(tx=>details(tx,a,id.parse(req.params.projectId)),{isolationLevel:'RepeatableRead'}))});
 app.get(base+'/:projectId/budget-summary',async(req,res)=>{const a=requireRead(req,res);const d=await db.$transaction(tx=>details(tx,a,id.parse(req.params.projectId)),{isolationLevel:'RepeatableRead'});res.json({projectId:d.project.id,...d.summary,asOf:d.asOf,demo:true})});
 app.get(base+'/:projectId/milestones',async(req,res)=>{const a=requireRead(req,res);const d=await db.$transaction(tx=>details(tx,a,id.parse(req.params.projectId)),{isolationLevel:'RepeatableRead'});res.json({projectId:d.project.id,work:d.work,asOf:d.asOf,demo:true})});
 // One audit + transactional outbox + idempotency receipt per accepted write.
 function write(path:string,permission:string,action:string,fn:(tx:Tx,a:Scope,req:Request,w:Scoped)=>Promise<{id:string}>){
  app.post(base+path,async(req,res)=>{
   const a=scope(req,res,permission),key=z.string().min(1).max(128).parse(req.header('Idempotency-Key'));
   const digest=hash(req.path+'\n'+JSON.stringify(req.body)),receiptKey={...scopeWhere(a),actorId:a.userId,key};
   const prior=async()=>db.projectMutation.findUnique({where:{tenantId_siteId_actorId_key:receiptKey}});
   const replay=(r:{digest:string;response:Prisma.JsonValue})=>{if(r.digest!==digest)throw fail(409,'Idempotency key reused with different request');res.status(200).json(r.response)};
   const existing=await prior();if(existing){replay(existing);return}
   try{
    const response=await db.$transaction(async tx=>{
     const projectId=path.includes(':projectId')?id.parse(req.params.projectId):'';
     if(projectId)await requireProject(tx,a,projectId,true);
     const w=projectWhere(a,projectId),row=await fn(tx,a,req,w);
     const output=JSON.parse(JSON.stringify(row)) as Prisma.InputJsonValue;
     await tx.auditEvent.create({data:{id:randomUUID(),...scopeWhere(a),actorId:a.userId,action,entityId:row.id,traceId:res.locals.traceId}});
     await tx.outboxEvent.create({data:{id:randomUUID(),...scopeWhere(a),type:'project.'+action.toLowerCase(),payload:{id:row.id,demo:true}}});
     await tx.projectMutation.create({data:{...receiptKey,digest,response:output}});
     return output;
    });
    res.status(201).json(response);
   }catch(e){const existing=await prior();if(existing){replay(existing);return}throw e}
  });
 }
 write('','project:write','CREATED',async(tx,a,req)=>tx.project.create({data:{id:randomUUID(),...scopeWhere(a),...projectInput.parse(req.body),createdBy:a.userId}}));
 write('/:projectId/work','project:write','WBS_CREATED',async(tx,_a,req,w)=>{
  const d=workInput.parse(req.body);if(d.parentId)await workExists(tx,w,d.parentId);
  return tx.workPackage.create({data:{id:randomUUID(),...w,...d}});
 });
 write('/:projectId/work/:workId/progress','project:write','WBS_PROGRESS',async(tx,_a,req,w)=>{
  const workId=id.parse(req.params.workId),d=z.object({progress:z.number().int().min(0).max(100)}).strict().parse(req.body);
  const old=await tx.workPackage.findFirst({where:{...w,id:workId}});if(!old)throw fail(404,'WBS not found');if(old.progress===100)throw fail(409,'Completed milestone is locked');
  return tx.workPackage.update({where:{id:old.id},data:{progress:d.progress,completedAt:d.progress===100?new Date():null}});
 });
 write('/:projectId/budgets','project:write','BUDGET_DRAFTED',async(tx,a,req,w)=>{
  const d=budgetInput.parse(req.body);for(const l of d.lines)await workExists(tx,w,l.workId);
  const v=await tx.projectBudget.aggregate({where:w,_max:{version:true}});
  const b=await tx.projectBudget.create({data:{id:randomUUID(),...w,version:(v._max.version??0)+1,createdBy:a.userId}});
  await tx.projectBudgetLine.createMany({data:d.lines.map(l=>({id:randomUUID(),...w,budgetId:b.id,...l}))});return b;
 });
 write('/:projectId/budgets/:budgetId/approve','project:approve','BUDGET_APPROVED',async(tx,a,req,w)=>{
  z.object({}).strict().parse(req.body);
  const b=await tx.projectBudget.findFirst({where:{...w,id:id.parse(req.params.budgetId)},include:{lines:true}});if(!b)throw fail(404,'Budget not found');if(b.createdBy===a.userId)throw fail(403,'Independent reviewer required');if(b.status!=='DRAFT')throw fail(409,'Budget is not draft');
  const active=await tx.projectBudget.findFirst({where:{...w,status:'APPROVED'}});if(active&&active.version>=b.version)throw fail(409,'Cannot approve an older baseline');
  const used=await tx.workPackage.findMany({where:{...w,OR:[{orders:{some:{}}},{costs:{some:{}}}]}});
  if(used.some(t=>!b.lines.some(l=>l.workId===t.id)))throw fail(409,'New baseline must include all WBS with commitments or costs');
  if(active)await tx.projectBudget.update({where:{id:active.id},data:{status:'SUPERSEDED'}});
  return tx.projectBudget.update({where:{id:b.id},data:{status:'APPROVED',approvedBy:a.userId,approvedAt:new Date()}});
 });
 write('/:projectId/orders','project:write','PO_COMMITTED',async(tx,a,req,w)=>{
  const d=orderInput.parse(req.body);await workExists(tx,w,d.workId);
  if(!await tx.projectBudgetLine.findFirst({where:{...w,workId:d.workId,budget:{status:'APPROVED'}}}))throw fail(409,'Approved WBS budget required');
  return tx.projectOrder.create({data:{id:randomUUID(),...w,...d,createdBy:a.userId}});
 });
 write('/:projectId/costs','project:write','COST_POSTED_DEMO',async(tx,a,req,w)=>{
  const d=costInput.parse(req.body);await workExists(tx,w,d.workId);
  if(!await tx.projectBudgetLine.findFirst({where:{...w,workId:d.workId,budget:{status:'APPROVED'}}}))throw fail(409,'Approved WBS budget required');
  if(d.orderId){const o=await tx.projectOrder.findFirst({where:{...w,workId:d.workId,id:d.orderId}});if(!o)throw fail(404,'PO not found for this WBS');const total=await tx.projectCost.aggregate({where:{...w,orderId:o.id},_sum:{amount:true}});if((total._sum.amount??new Prisma.Decimal(0)).add(d.amount).gt(o.amount))throw fail(409,'Cost exceeds remaining PO commitment; record separately after review');}
  return tx.projectCost.create({data:{id:randomUUID(),...w,...d,createdBy:a.userId}});
 });
 write('/:projectId/conditions','project:write','CONDITION_CREATED',async(tx,a,req,w)=>{
  const d=conditionInput.parse(req.body);
  if(d.permitId){const p=await tx.permit.findFirst({where:{...scopeWhere(a),id:d.permitId}});if(!p)throw fail(404,'Permit not found');if(p.kind!==permitKind(d.kind)||p.scope!==d.scope)throw fail(409,'Permit type or scope mismatch; ToR is not EC');}
  return tx.projectCondition.create({data:{id:randomUUID(),...w,...d,createdBy:a.userId}});
 });
 write('/:projectId/conditions/:conditionId/review','project:approve','CONDITION_REVIEWED_DEMO',async(tx,a,req,w)=>{
  const d=z.object({evidenceId:id,permitId:id.optional()}).strict().parse(req.body);const c=await tx.projectCondition.findFirst({where:{...w,id:id.parse(req.params.conditionId)}});if(!c)throw fail(404,'Condition not found');if(c.createdBy===a.userId)throw fail(403,'Independent reviewer required');if(c.status!=='OPEN')throw fail(409,'Condition already reviewed');
  if(!await acceptedEvidence(tx,a,d.evidenceId))throw fail(409,'Accepted evidence required');
  const permitId=d.permitId??c.permitId;
  if(permitId){const p=await tx.permit.findFirst({where:{...scopeWhere(a),id:permitId}});if(!p)throw fail(404,'Permit not found');if(p.kind!==permitKind(c.kind)||p.scope!==c.scope)throw fail(409,'Permit type or scope mismatch');if(c.kind!=='TOR'&&(permitDisplay(p,new Date())!=='DEMO_REVIEWED'||!await acceptedEvidence(tx,a,p.evidenceId)))throw fail(409,'Current reviewed demo permit required')}
  if((['EC','CTE','CTO','BMW','BMW_MODIFICATION'].includes(c.kind))&&!permitId)throw fail(409,'Matching permit required');
  return tx.projectCondition.update({where:{id:c.id},data:{permitId,evidenceId:d.evidenceId,status:'DEMO_REVIEWED',reviewedBy:a.userId,reviewedAt:new Date()}});
 });
 write('/:projectId/capacity-changes','project:write','CAPACITY_REVIEW_REQUESTED',async(tx,a,req,w)=>{
  const d=z.object({equipment:name,proposedCapacity:capacity,reason:description}).strict().parse(req.body);
  const change=await tx.capacityChange.create({data:{id:randomUUID(),...w,...d,createdBy:a.userId}});
  await tx.projectCondition.create({data:{id:randomUUID(),...w,kind:'BMW_MODIFICATION',description:'Review required for proposed '+d.equipment+': '+d.reason,owner:'EHS reviewer (demo)',dueAt:new Date(Date.now()+7*86400000),scope:'EXPANSION',createdBy:a.userId}});
  return change;
 });
}
