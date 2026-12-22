import {createDemoSessions,localRequestGuard} from './demo-security.ts';
import {registerTelemetry} from './telemetry.ts';
import {registerMcp} from './mcp.ts';
import {registerProjects} from './projects.ts';
import {registerOperations} from './operations.ts';
import {registerCommercial} from './commercial.ts';
import {registerAdministration} from './admin-backup.ts';
import express,{type Request,type Response,type NextFunction} from 'express';import helmet from 'helmet';import rateLimit from 'express-rate-limit';import pino from 'pino';import {z} from 'zod';import {createHash,randomUUID} from 'node:crypto';import {PrismaClient} from '@prisma/client';import {hashPassword,verifyPassword} from '../../../packages/database/password.ts';import {canReview,scopeDecision} from '../../../packages/domain/index.ts';
if(process.env.NODE_ENV==='production')throw Error('MVP demo only; production launch blocked');
const port=Number(process.env.PORT??3001),bind=process.env.API_BIND_HOST??'127.0.0.1';
if(!Number.isInteger(port)||port<1||port>65535||!['127.0.0.1','0.0.0.0','::1'].includes(bind))throw Error('Invalid local demo bind or port');
const db=new PrismaClient(),log=pino(),app=express();const secret=process.env.JWT_SECRET;if(!secret||secret.length<32||secret.startsWith('REPLACE'))throw Error('JWT_SECRET requires >=32 random bytes');
const sessions=createDemoSessions(secret),dummyHash=hashPassword(randomUUID());
app.disable('x-powered-by');app.use(helmet());
app.use((req,res,next)=>{res.locals.traceId=randomUUID();res.set({'X-Request-ID':res.locals.traceId,'Cache-Control':'no-store'});res.on('finish',()=>log.info({traceId:res.locals.traceId,method:req.method,status:res.statusCode},'request'));next()});
app.use(localRequestGuard(port));
const smallJson=express.json({limit:'64kb',strict:true});app.use((req,res,next)=>{if(req.method==='POST'&&/^\/api\/v1\/sites\/[^/]+\/admin\/restore(\/validate)?\/?$/.test(req.path))return next();smallJson(req,res,next)});
const fail=(status:number,message:string)=>Object.assign(new Error(message),{status});
const login=z.object({email:z.string().email().max(254),password:z.string().min(1).max(128)}).strict();
app.get('/health',async(_req,res)=>{await db.$queryRaw`SELECT 1`;res.json({status:'ok',environment:'DEMO'})});
app.post('/api/v1/auth/login',rateLimit({windowMs:60000,limit:10,handler:(_req,res)=>{res.status(429).json({error:'Too many login attempts; try again later',traceId:res.locals.traceId})}}),async(req,res)=>{
 const input=login.parse(req.body),user=await db.user.findUnique({where:{email:input.email.toLowerCase()}});
 const matched=verifyPassword(input.password,user?.passwordHash??dummyHash);
 if(!user||!matched||!sessions.enabled(user))throw fail(401,'Invalid credentials');
 res.json(sessions.issue(user));
});
app.use('/api/v1',async(req,res,next)=>{
 const session=sessions.authenticate(req.header('authorization'));
 const user=await db.user.findUnique({where:{tenantId_id:{tenantId:session.tenantId,id:session.userId}},include:{memberships:{include:{role:true,site:true}}}});
 sessions.verifyIdentity(session,user);
 res.locals.session=session;res.locals.user=user;next();
});
app.post('/api/v1/auth/logout',(_req,res)=>{sessions.revoke(res.locals.session);res.json({status:'signed_out'})});
function scope(req:Request,res:Response,permission:string){const u=res.locals.user;const siteId=z.string().min(1).parse(req.params.siteId);const memberships=u.memberships.filter((m:any)=>m.siteId===siteId);const permissions:string[]=[...new Set<string>(memberships.flatMap((m:any)=>m.role.permissions))];if(!permissions.includes(permission))throw fail(403,'Site or permission denied');return {tenantId:u.tenantId as string,siteId,userId:u.id as string,permissions,siteIds:[siteId]}}
function audit(a:ReturnType<typeof scope>,res:Response,action:string,entityId:string){return {id:randomUUID(),tenantId:a.tenantId,siteId:a.siteId,actorId:a.userId,action,entityId,traceId:res.locals.traceId}}
function event(a:ReturnType<typeof scope>,type:string,id:string){return {id:randomUUID(),tenantId:a.tenantId,siteId:a.siteId,type,payload:{id,demo:true}}}
app.get('/api/v1/sites',(_req,res)=>{const sites=new Map(res.locals.user.memberships.map((m:any)=>[m.siteId,{id:m.site.id,name:m.site.name,companyName:m.site.companyName,companyId:m.site.companyId,permissions:[...new Set<string>(res.locals.user.memberships.filter((other:any)=>other.siteId===m.siteId).flatMap((other:any)=>other.role.permissions))]}]));res.json([...sites.values()])});
const base='/api/v1/sites/:siteId';
app.get(base+'/permits',async(req,res)=>{const {tenantId,siteId}=scope(req,res,'permit:read');res.json(await db.permit.findMany({where:{tenantId,siteId},take:100,orderBy:{id:'asc'}}))});
const draft=z.object({kind:z.enum(['EC','CTE','CTO','BMW','TOR','OTHER']),scope:z.enum(['EXISTING','EXPANSION']),validFrom:z.coerce.date(),validUntil:z.coerce.date(),capacityKgHr:z.number().positive().max(1e9).nullable(),evidenceId:z.string().min(1)}).strict().refine(x=>x.validUntil>=x.validFrom,{message:'Invalid validity range'});
app.post(base+'/permits',async(req,res)=>{const a=scope(req,res,'permit:write'),data=draft.parse(req.body),id=randomUUID();const result=await db.$transaction(async tx=>{const ev=await tx.evidence.findFirst({where:{id:data.evidenceId,tenantId:a.tenantId,siteId:a.siteId}});if(!ev)throw fail(404,'Evidence not found');const p=await tx.permit.create({data:{...data,id,tenantId:a.tenantId,siteId:a.siteId,createdBy:a.userId,status:'DRAFT'}});await tx.auditEvent.create({data:audit(a,res,'PERMIT_DRAFTED',id)});await tx.outboxEvent.create({data:event(a,'permit.drafted',id)});return p});res.status(201).json(result)});
app.post(base+'/permits/:id/review-demo',async(req,res)=>{const a=scope(req,res,'permit:review'),id=z.string().parse(req.params.id);const result=await db.$transaction(async tx=>{const p=await tx.permit.findFirst({where:{id,tenantId:a.tenantId,siteId:a.siteId}});if(!p)throw fail(404,'Not found');if(!canReview(a,p.createdBy,a.tenantId,a.siteId))throw fail(403,'Independent reviewer required');if(p.kind==='TOR'||p.validUntil<new Date()||p.status!=='DRAFT')throw fail(409,'Not reviewable');const ev=await tx.evidence.findFirst({where:{id:p.evidenceId,tenantId:a.tenantId,siteId:a.siteId},include:{payload:true,review:true}});if(!ev?.payload||ev.review?.outcome!=='ACCEPTED'||createHash('sha256').update(ev.payload.content,'utf8').digest('hex')!==ev.sha256)throw fail(409,'Independently reviewed evidence with valid content digest required');const updated=await tx.permit.updateMany({where:{id,tenantId:a.tenantId,siteId:a.siteId,status:'DRAFT'},data:{status:'VERIFIED',reviewerId:a.userId,verifiedAt:new Date()}});if(updated.count!==1)throw fail(409,'Concurrent update');await tx.auditEvent.create({data:audit(a,res,'SYNTHETIC_PERMIT_REVIEW',id)});await tx.outboxEvent.create({data:event(a,'permit.demo_reviewed',id)});return {id,status:'VERIFIED',demo:true,productionAuthorised:false}});res.json(result)});
app.get(base+'/rules',async(req,res)=>{const {tenantId,siteId}=scope(req,res,'rule:read');res.json(await db.ruleVersion.findMany({where:{tenantId,siteId},take:100}))});
const rule=z.object({code:z.string().min(1).max(100),version:z.number().int().positive(),source:z.string().min(1).max(1000),effectiveFrom:z.coerce.date(),body:z.object({description:z.string().min(1).max(4000)}).strict()}).strict();
app.post(base+'/rules',async(req,res)=>{const a=scope(req,res,'rule:write'),d=rule.parse(req.body),id=randomUUID();const result=await db.$transaction(async tx=>{const r=await tx.ruleVersion.create({data:{...d,id,tenantId:a.tenantId,siteId:a.siteId,createdBy:a.userId,status:'DRAFT'}});await tx.auditEvent.create({data:audit(a,res,'RULE_DRAFTED',id)});await tx.outboxEvent.create({data:event(a,'rule.drafted',id)});return r});res.status(201).json(result)});
app.get(base+'/evidence',async(req,res)=>{const a=scope(req,res,'evidence:read');res.json(await db.evidence.findMany({where:{tenantId:a.tenantId,siteId:a.siteId},include:{payload:{select:{evidenceId:true}},review:true,holds:true},orderBy:{createdAt:'desc'},take:100}))});

const reviewInput=z.object({outcome:z.enum(['ACCEPTED','REJECTED']),reason:z.string().trim().min(1).max(1000)}).strict();
const evidenceInput=z.object({content:z.string().min(1).max(16384).refine(v=>v.trim().length>0,'Non-blank evidence required'),supersedesId:z.string().min(1).optional(),correctionReason:z.string().trim().min(1).max(1000).optional()}).strict().refine(d=>Boolean(d.supersedesId)===Boolean(d.correctionReason),{message:'Corrections require original and reason'});
app.post(base+'/evidence',async(req,res)=>{
 const a=scope(req,res,'evidence:write'),d=evidenceInput.parse(req.body),id=randomUUID();
 if(Buffer.byteLength(d.content,'utf8')>16384)throw fail(400,'Demo text evidence limit is 16 KiB');
 const sha256=createHash('sha256').update(d.content,'utf8').digest('hex');
 const retainUntil=new Date();retainUntil.setUTCFullYear(retainUntil.getUTCFullYear()+5);
 const saved=await db.$transaction(async tx=>{
  if(d.supersedesId){const original=await tx.evidence.findFirst({where:{id:d.supersedesId,tenantId:a.tenantId,siteId:a.siteId}});if(!original)throw fail(404,'Original evidence not found');if(original.retainUntil>retainUntil)retainUntil.setTime(original.retainUntil.getTime())}
  const record=await tx.evidence.create({data:{id,tenantId:a.tenantId,siteId:a.siteId,createdBy:a.userId,sha256,objectKey:'db-demo:'+id,retainUntil,supersedesId:d.supersedesId,correctionReason:d.correctionReason}});
  await tx.evidencePayload.create({data:{evidenceId:id,tenantId:a.tenantId,siteId:a.siteId,content:d.content}});
  await tx.auditEvent.create({data:audit(a,res,d.supersedesId?'EVIDENCE_CORRECTION_APPENDED':'EVIDENCE_CAPTURED',id)});
  await tx.outboxEvent.create({data:event(a,'evidence.appended',id)});return record;
 });res.status(201).json(saved);
});
app.get(base+'/evidence/:id/content',async(req,res)=>{
 const a=scope(req,res,'evidence:read'),id=z.string().parse(req.params.id);
 const record=await db.$transaction(async tx=>{
  const ev=await tx.evidence.findFirst({where:{id,tenantId:a.tenantId,siteId:a.siteId},include:{payload:true}});
  if(!ev?.payload)throw fail(404,'Evidence content not available');
  if(createHash('sha256').update(ev.payload.content,'utf8').digest('hex')!==ev.sha256)throw fail(409,'Evidence digest mismatch');
  await tx.auditEvent.create({data:audit(a,res,'EVIDENCE_CONTENT_ACCESSED',id)});
  return {id,sha256:ev.sha256,content:ev.payload.content,demo:true};
 });res.set('Cache-Control','no-store').json(record);
});
app.post(base+'/evidence/:id/review',async(req,res)=>{
 const a=scope(req,res,'evidence:review'),id=z.string().parse(req.params.id),d=reviewInput.parse(req.body);
 const result=await db.$transaction(async tx=>{
  const ev=await tx.evidence.findFirst({where:{id,tenantId:a.tenantId,siteId:a.siteId},include:{payload:true,review:true}});
  if(!ev?.payload)throw fail(404,'Evidence content not available');
  if(ev.createdBy===a.userId)throw fail(403,'Independent reviewer required');
  if(ev.review)throw fail(409,'Evidence already reviewed; append correction');
  if(createHash('sha256').update(ev.payload.content,'utf8').digest('hex')!==ev.sha256)throw fail(409,'Evidence digest mismatch');
  const record=await tx.evidenceReview.create({data:{evidenceId:id,tenantId:a.tenantId,siteId:a.siteId,reviewerId:a.userId,...d}});
  await tx.auditEvent.create({data:audit(a,res,'EVIDENCE_'+d.outcome,id)});await tx.outboxEvent.create({data:event(a,'evidence.reviewed',id)});return record;
 });res.status(201).json(result);
});
app.post(base+'/evidence/:id/holds',async(req,res)=>{
 const a=scope(req,res,'evidence:hold'),id=z.string().parse(req.params.id),d=z.object({reason:z.string().trim().min(1).max(1000)}).strict().parse(req.body);
 const record=await db.$transaction(async tx=>{
  if(!await tx.evidence.findFirst({where:{id,tenantId:a.tenantId,siteId:a.siteId}}))throw fail(404,'Evidence not found');
  const hold=await tx.evidenceHold.create({data:{id:randomUUID(),evidenceId:id,tenantId:a.tenantId,siteId:a.siteId,createdBy:a.userId,...d}});
  await tx.auditEvent.create({data:audit(a,res,'EVIDENCE_HOLD_PLACED',id)});await tx.outboxEvent.create({data:event(a,'evidence.hold_placed',id)});return hold;
 });res.status(201).json(record);
});
app.post(base+'/rules/:id/review',async(req,res)=>{
 const a=scope(req,res,'rule:review'),id=z.string().parse(req.params.id),d=z.object({outcome:z.enum(['APPROVED','REJECTED'])}).strict().parse(req.body);
 const result=await db.$transaction(async tx=>{
  const r=await tx.ruleVersion.findFirst({where:{id,tenantId:a.tenantId,siteId:a.siteId}});if(!r)throw fail(404,'Rule not found');if(r.createdBy===a.userId)throw fail(403,'Independent reviewer required');
  const done=await tx.ruleVersion.updateMany({where:{id,tenantId:a.tenantId,siteId:a.siteId,status:'DRAFT'},data:{status:d.outcome,reviewerId:a.userId,reviewedAt:new Date()}});
  if(done.count!==1)throw fail(409,'Rule was already reviewed');
  await tx.auditEvent.create({data:audit(a,res,'RULE_'+d.outcome,id)});await tx.outboxEvent.create({data:event(a,'rule.reviewed',id)});return {id,status:d.outcome,demo:true};
 });res.json(result);
});
app.get(base+'/rules-effective',async(req,res)=>{
 const a=scope(req,res,'rule:read'),at=z.coerce.date().parse(req.query.at??new Date());
 const rules=await db.ruleVersion.findMany({where:{tenantId:a.tenantId,siteId:a.siteId,status:'APPROVED',effectiveFrom:{lte:at},reviewedAt:{lte:at}},orderBy:[{effectiveFrom:'desc'},{version:'desc'}]});
 const byCode=new Map<string,typeof rules[number]>();for(const r of rules)if(!byCode.has(r.code))byCode.set(r.code,r);
 res.json({at,rules:[...byCode.values()],demo:true,productionAuthorised:false});
});
app.post(base+'/permit-scope-check',async(req,res)=>{
 const a=scope(req,res,'permit:read'),d=z.object({scope:z.enum(['EXISTING','EXPANSION']),capacityKgHr:z.number().positive().max(1e9),requiredKinds:z.array(z.enum(['EC','CTE','CTO','BMW','OTHER'])).min(1).max(5)}).strict().parse(req.body);
 const rows=await db.permit.findMany({where:{tenantId:a.tenantId,siteId:a.siteId,scope:d.scope,status:'VERIFIED'}});
 const permits=[];for(const p of rows){const ev=await db.evidence.findFirst({where:{id:p.evidenceId,tenantId:a.tenantId,siteId:a.siteId},include:{payload:true,review:true}});if(ev?.payload&&ev.review?.outcome==='ACCEPTED'&&createHash('sha256').update(ev.payload.content,'utf8').digest('hex')===ev.sha256)permits.push({...p,scope:d.scope,capacityKgHr:p.capacityKgHr===null?null:Number(p.capacityKgHr)});}
 const decision=scopeDecision(permits,d.scope,[...new Set(d.requiredKinds)],new Date(),d.capacityKgHr);
 res.json({demoEligible:decision.allowed,missing:'missing' in decision?decision.missing:d.requiredKinds,reason:decision.reason,demo:true,productionAuthorised:false});
});
app.get(base+'/memberships',async(req,res)=>{
 const a=scope(req,res,'membership:manage');const rows=await db.membership.findMany({where:{tenantId:a.tenantId,siteId:a.siteId},include:{user:{select:{id:true,email:true,active:true}}}});res.json(rows.map(r=>({userId:r.user.id,email:r.user.email,active:r.user.active,roleId:r.roleId})));
});
app.post(base+'/memberships',async(req,res)=>{
 const a=scope(req,res,'membership:manage'),d=z.object({email:z.string().email().max(254).refine(e=>e.endsWith('.invalid'),'Synthetic .invalid address required'),password:z.string().min(14).max(128),roleId:z.enum(['maker','reviewer','auditor'])}).strict().parse(req.body);
 const result=await db.$transaction(async tx=>{
  const id=randomUUID();const user=await tx.user.create({data:{id,tenantId:a.tenantId,email:d.email.toLowerCase(),passwordHash:hashPassword(d.password)}});
  await tx.membership.create({data:{tenantId:a.tenantId,userId:id,siteId:a.siteId,roleId:d.roleId}});
  await tx.auditEvent.create({data:audit(a,res,'DEMO_MEMBERSHIP_CREATED',id)});await tx.outboxEvent.create({data:event(a,'membership.created',id)});
  return {userId:user.id,email:user.email,roleId:d.roleId,siteId:a.siteId,demo:true};
 });res.status(201).json(result);
});
app.get(base+'/audit',async(req,res)=>{const a=scope(req,res,'audit:read');res.json(await db.auditEvent.findMany({where:{tenantId:a.tenantId,siteId:a.siteId},orderBy:{createdAt:'desc'},take:100}))});
registerProjects(app,db,scope);
registerOperations(app,db,scope);
registerAdministration(app,db,scope);
registerCommercial(app,db,scope);
registerMcp(app,db,scope);
registerTelemetry(app,db,scope);
app.use((_req,res)=>{res.status(404).json({error:'Route not found',traceId:res.locals.traceId})});
app.use((err:any,_req:Request,res:Response,next:NextFunction)=>{
 if(res.headersSent){next(err);return}
 const status=err instanceof z.ZodError?400:err.status??(['P2002','P2003','P2004'].includes(err.code)?409:500);
 if(status>=500)log.error({traceId:res.locals.traceId,code:err.code??'INTERNAL'},'request failed');
 const message=status>=500?'Internal error':err instanceof z.ZodError?'Invalid request':err.type==='entity.parse.failed'?'Invalid JSON request':status===413?'Request or result exceeds demo size limit':['P2002','P2003','P2004'].includes(err.code)?'Database constraint conflict':err.message;
 res.status(status).json({error:message,traceId:res.locals.traceId});
});
app.listen(port,bind);

