import {Prisma,PrismaClient} from '@prisma/client';
import type {Express,Request,Response,NextFunction} from 'express';
import express from 'express';
import {z} from 'zod';
import {createHash,randomUUID,randomBytes} from 'node:crypto';
import {hashPassword} from '../../../packages/database/password.ts';

type Scope={tenantId:string;siteId:string;userId:string;permissions:string[];siteIds:string[]};
type Tx=Prisma.TransactionClient;
type Row=Record<string,unknown>;
type Migration={name:string;checksum:string};
const fail=(status:number,message:string)=>Object.assign(Error(message),{status});
const MAX_BYTES=7*1024*1024,MAX_ROWS=50000,MAX_TABLE=10000;
const FORMAT='nexus-enviro-application-snapshot',VERSION=1;
const BASE='/api/v1/sites/:siteId/admin';
const CONFIRM='RESTORE TO EMPTY RECOVERY DATABASE';
// FK insertion order. Check against generated Prisma metadata to fail closed when new modules add tables.
const TABLES=['Tenant','Role','Company','Site','User','Membership','Evidence','EvidencePayload','EvidenceReview','EvidenceHold','Permit','RuleVersion','Project','WorkPackage','ProjectBudget','ProjectBudgetLine','ProjectOrder','ProjectCost','ProjectCondition','CapacityChange','ProjectMutation','OpsCustomer','OpsContract','OpsTrip','OpsCollection','OpsWaste','OpsRecipient','OpsWasteEvent','OpsSafetyCase','OpsSafetyAction','OpsWorkerCheck','OpsMutation','DraftInvoice','BillableEvent','InvoiceReview','DemoPayment','ReportRun','ReportReview','CommercialMutation','ToolExecution','TelemetryDevice','MonitoringPoint','TelemetryCalibration','TelemetryEvent','AuditEvent','OutboxEvent'] as const;
type Table=typeof TABLES[number];
const models=new Map(Prisma.dmmf.datamodel.models.map(m=>[m.name,m]));
function checkModels(){
 if(models.size!==TABLES.length||TABLES.some(t=>!models.has(t)))throw fail(409,'Backup schema registry is out of date; update recovery model ordering before use');
}
const delegate=(tx:Tx,t:Table)=>(tx as any)[t[0].toLowerCase()+t.slice(1)] as {count:(x?:any)=>Promise<number>;findMany:(x?:any)=>Promise<Row[]>;createMany:(x:any)=>Promise<unknown>};
const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value),'utf8').digest('hex');
const json=(value:unknown)=>JSON.parse(JSON.stringify(value));
const isMap=(v:unknown):v is Row=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exactKeys=(row:Row,keys:string[])=>Object.keys(row).length===keys.length&&keys.every(k=>Object.hasOwn(row,k));
const migrationList=async(tx:Tx):Promise<Migration[]>=>{
 const rows=await tx.$queryRaw<{migration_name:string;checksum:string;finished_at:Date|null;rolled_back_at:Date|null}[]>`SELECT migration_name, checksum, finished_at, rolled_back_at FROM "_prisma_migrations" ORDER BY migration_name`;
 if(!rows.length||rows.some(r=>!r.finished_at&&!r.rolled_back_at))throw fail(409,'Database migrations are not in a verified applied state');
 return rows.filter(r=>r.finished_at&&!r.rolled_back_at).map(r=>({name:r.migration_name,checksum:r.checksum}));
};
type Payload={format:string;version:number;scope:'TENANT'|'FULL';tenantId:string|null;createdAt:string;credentials:'REDACTED'|'INCLUDED';migrations:Migration[];tables:Record<Table,Row[]>};
type Archive={payload:Payload;sha256:string};
function validScalar(value:unknown,type:string,list:boolean,required:boolean):boolean{
 if(value===null)return !required;
 if(list)return Array.isArray(value)&&value.every(v=>validScalar(v,type,false,true));
 switch(type){
  case 'String': return typeof value==='string';
  case 'Boolean':return typeof value==='boolean';
  case 'Int':return typeof value==='number'&&Number.isSafeInteger(value);
  case 'Float':return typeof value==='number'&&Number.isFinite(value);
  case 'Decimal':return typeof value==='string'&&/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(value);
  case 'DateTime':return typeof value==='string'&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;
  case 'Json':return value!==undefined; // parsed JSON only, no executable input
  default:return false;
 }
}
export function validateArchive(raw:unknown):Archive{
 checkModels();
 if(!isMap(raw)||!exactKeys(raw,['payload','sha256'])||!isMap(raw.payload)||typeof raw.sha256!=='string'||!/^[0-9a-f]{64}$/.test(raw.sha256))throw fail(400,'Invalid snapshot envelope');
 if(Buffer.byteLength(JSON.stringify(raw))>MAX_BYTES)throw fail(413,'Snapshot exceeds demo archive size limit');
 const p=raw.payload;
 if(!exactKeys(p,['format','version','scope','tenantId','createdAt','credentials','migrations','tables'])||p.format!==FORMAT||p.version!==VERSION||!['TENANT','FULL'].includes(String(p.scope))||typeof p.createdAt!=='string'||!Number.isFinite(Date.parse(p.createdAt)))throw fail(400,'Unsupported snapshot format');
 if(p.scope==='TENANT'?(typeof p.tenantId!=='string'||!p.tenantId||p.credentials!=='REDACTED'):(p.tenantId!==null||p.credentials!=='INCLUDED'))throw fail(400,'Invalid archive scope or credential policy');
 if(digest(p)!==raw.sha256)throw fail(409,'Archive checksum mismatch');
 if(!Array.isArray(p.migrations)||!p.migrations.length||p.migrations.some(m=>!isMap(m)||!exactKeys(m,['name','checksum'])||typeof m.name!=='string'||typeof m.checksum!=='string'))throw fail(400,'Invalid migration manifest');
 if(!isMap(p.tables)||!exactKeys(p.tables,[...TABLES]))throw fail(400,'Archive table manifest differs from current schema');
 let count=0;
 for(const table of TABLES){
  const rows=p.tables[table];if(!Array.isArray(rows)||rows.length>MAX_TABLE)throw fail(400,'Invalid row count: '+table);
  count+=rows.length;if(count>MAX_ROWS)throw fail(413,'Archive row limit exceeded');
  const fields=models.get(table)!.fields.filter(f=>f.kind!=='object'&&!(p.scope==='TENANT'&&table==='User'&&f.name==='passwordHash'));
  for(const row of rows){
   if(!isMap(row)||!exactKeys(row,fields.map(f=>f.name))||fields.some(f=>!validScalar(row[f.name],f.type,f.isList,f.isRequired)))throw fail(400,'Invalid scalar row: '+table);
   if(p.scope==='TENANT'&&table==='Tenant'&&row.id!==p.tenantId||p.scope==='TENANT'&&table!=='Tenant'&&table!=='Role'&&row.tenantId!==p.tenantId)throw fail(403,'Archive contains records outside its tenant scope');
  }
 }
 const t=p.tables as Record<Table,Row[]>;
 if(p.scope==='TENANT'&&(t.Tenant.length!==1||t.Role.some(r=>r.id==='devops')||t.Membership.some(r=>r.roleId==='devops')))throw fail(403,'Tenant snapshot cannot import deployment privileges');
 // Every scoped row must point at a declared tenant and site. Some append-only tables have no DB FK.
 const tenants=new Set(t.Tenant.map(r=>r.id)),sites=new Set(t.Site.map(r=>JSON.stringify([r.tenantId,r.id])));
 for(const table of TABLES)for(const row of t[table]){
  if(Object.hasOwn(row,'tenantId')&&!tenants.has(row.tenantId))throw fail(400,'Missing tenant link: '+table);
  if(Object.hasOwn(row,'siteId')&&!sites.has(JSON.stringify([row.tenantId,row.siteId])))throw fail(400,'Missing site link: '+table);
 }
 // Tenant archives may only carry roles referenced by their memberships.
 if(p.scope==='TENANT'){const roles=new Set(t.Membership.map(r=>r.roleId));if(t.Role.some(r=>!roles.has(r.id)||!['maker','reviewer','admin','auditor'].includes(String(r.id))||(r.permissions as string[]).includes('backup:full')))throw fail(403,'Unreferenced or privileged global role in tenant archive')}
 return raw as unknown as Archive;
}
async function snapshot(db:PrismaClient,scope:'FULL'|'TENANT',tenantId:string|null):Promise<Archive>{
 checkModels();
 const payload=await db.$transaction(async tx=>{
  const tables={} as Record<Table,Row[]>;let total=0;
  for(const table of TABLES){
   const where=scope==='FULL'?undefined:table==='Tenant'?{id:tenantId}:table==='Role'?{memberships:{some:{tenantId}}}:{tenantId};
   let rows=await delegate(tx,table).findMany({...(where?{where}:{}),take:MAX_TABLE+1});
   if(rows.length>MAX_TABLE||(total+=rows.length)>MAX_ROWS)throw fail(413,'Use native PostgreSQL backup for larger datasets');
   if(scope==='TENANT'&&table==='User')rows=rows.map(({passwordHash,...r})=>r);
   tables[table]=json(rows);
  }
  return {format:FORMAT,version:VERSION,scope,tenantId,createdAt:new Date().toISOString(),credentials:scope==='FULL'?'INCLUDED':'REDACTED',migrations:await migrationList(tx),tables} as Payload;
 },{isolationLevel:'RepeatableRead',timeout:30000});
 const archive={payload,sha256:digest(payload)};
 validateArchive(archive);return archive;
}
function preview(archive:Archive){const p=archive.payload;return {scope:p.scope,tenantId:p.tenantId,createdAt:p.createdAt,credentials:p.credentials,checksum:archive.sha256,migrations:p.migrations.map(m=>m.name),counts:TABLES.map(name=>({name,rows:p.tables[name].length})),records:TABLES.reduce((n,t)=>n+p.tables[t].length,0),validated:true,warning:'Checksum and shape validated; foreign keys and constraints are verified by a recovery restore. Not a signature.'}}
function ordered(table:Table,rows:Row[]):Row[]{
 const key=table==='Evidence'?'supersedesId':table==='WorkPackage'?'parentId':null;
 if(!key)return rows;
 const byId=new Map(rows.map(r=>[r.id,r])),visiting=new Set<unknown>(),done=new Set<unknown>(),output:Row[]=[];
 function visit(r:Row){if(done.has(r.id))return;if(visiting.has(r.id))throw fail(400,'Cyclic parent relationship: '+table);visiting.add(r.id);if(r[key!]){const p=byId.get(r[key!]);if(!p)throw fail(400,'Missing parent record: '+table);visit(p)}visiting.delete(r.id);done.add(r.id);output.push(r)}
 for(const row of rows)visit(row);return output;
}
function hydrate(table:Table,rows:Row[],tenant:boolean){
 const fields=models.get(table)!.fields.filter(f=>f.kind!=='object');
 return ordered(table,rows).map(r=>{
  const data:Row={...r};
  for(const f of fields)if(f.type==='DateTime'&&typeof data[f.name]==='string')data[f.name]=new Date(data[f.name] as string);
  if(tenant&&table==='User'){data.passwordHash=hashPassword(randomBytes(32).toString('hex'));data.active=false}
  return data;
 });
}
function targetUrl():string|null{
 const raw=process.env.RECOVERY_DATABASE_URL;if(!raw)return null;
 try{
  const u=new URL(raw),source=new URL(process.env.DATABASE_URL??'');
  // Same Postgres server, different separately provisioned database; do not accept URL parameters altering schema.
  if(!['postgresql:','postgres:'].includes(u.protocol)||u.host!==source.host||u.search||u.hash||!/\/enviro_recovery_[a-z0-9_]{1,38}$/.test(u.pathname)||u.pathname===source.pathname)return null;
  return raw;
 }catch{return null}
}
async function restore(db:PrismaClient,archive:Archive){
 const url=targetUrl();if(!url)throw fail(409,'Configure a separate enviro_recovery_* database on this PostgreSQL server first');
 const target=new PrismaClient({datasourceUrl:url});
 try{
  const [live]=await db.$queryRaw<{name:string}[]>`SELECT current_database() AS name`;
  const [dest]=await target.$queryRaw<{name:string}[]>`SELECT current_database() AS name`;
  if(live.name===dest.name||!/^enviro_recovery_[a-z0-9_]{1,38}$/.test(dest.name))throw fail(409,'Restore target must be a separate recovery database');
  if(archive.payload.scope==='TENANT'){const roles=await db.role.findMany();for(const r of archive.payload.tables.Role){const liveRole=roles.find(x=>x.id===r.id);if(!liveRole||digest([...liveRole.permissions].sort())!==digest([...(r.permissions as string[])].sort()))throw fail(409,'Tenant role definitions differ from the current application; review before restore')}}
  const current=await migrationList(db);if(digest(current)!==digest(archive.payload.migrations))throw fail(409,'Archive migration manifest does not match this application version');
  await target.$transaction(async tx=>{
   if(digest(await migrationList(tx))!==digest(archive.payload.migrations))throw fail(409,'Recovery database migration manifest mismatch; migrate only, do not seed');
   // Fixed, trusted model names only (no uploaded table names or SQL).
   await tx.$executeRawUnsafe('LOCK TABLE '+TABLES.map(t=>'"'+t+'"').join(',')+' IN ACCESS EXCLUSIVE MODE');
   for(const t of TABLES)if(await delegate(tx,t).count())throw fail(409,'Recovery database is not empty; create a new recovery DB (no data overwritten)');
   for(const t of TABLES){const data=hydrate(t,archive.payload.tables[t],archive.payload.scope==='TENANT');if(!data.length)continue;
    // Insert parent-linked records individually so SQL parent checks never depend on batch ordering.
    if(t==='Evidence'||t==='WorkPackage'){for(const row of data)await delegate(tx,t).createMany({data:[row]})}
    else for(let i=0;i<data.length;i+=250)await delegate(tx,t).createMany({data:data.slice(i,i+250)});
   }
   // Compare every table's count before commit.
   for(const t of TABLES)if(await delegate(tx,t).count()!==archive.payload.tables[t].length)throw fail(409,'Recovery verification count mismatch: '+t);
  },{maxWait:5000,timeout:120000});
  return {restored:true,database:dest.name,scope:archive.payload.scope,tenantId:archive.payload.tenantId,records:preview(archive).records,accounts:archive.payload.scope==='TENANT'?'DISABLED_RESET_REQUIRED':'PRESERVED_WITH_ORIGINAL_HASHES',liveDatabaseUnchanged:true};
 }finally{await target.$disconnect()}
}
export function registerAdministration(app:Express,db:PrismaClient,scope:(req:Request,res:Response,p:string)=>Scope){
 const isFull=(a:Scope,res:Response)=>a.tenantId==='platform-demo'&&a.userId==='devops'&&a.permissions.includes('backup:full')&&process.env.DEVOPS_ADMIN_ENABLED==='true'&&!!process.env.DEVOPS_ADMIN_EMAIL&&res.locals.user.email===process.env.DEVOPS_ADMIN_EMAIL.toLowerCase();
 async function tenantAllowed(a:Scope,res:Response,tenantId:string){
  if(isFull(a,res))return tenantId!=='platform-demo';
  if(tenantId!==a.tenantId||!a.permissions.includes('backup:tenant'))return false;
  const sites=await db.site.findMany({where:{tenantId},select:{id:true}});
  const granted=new Set<string>(res.locals.user.memberships.filter((m:any)=>m.role.permissions.includes('backup:tenant')).map((m:any)=>m.siteId));
  return sites.length>0&&sites.every(s=>granted.has(s.id));
 }
 async function access(req:Request,res:Response){const a=scope(req,res,'admin:guide');return {a,full:isFull(a,res),tenant:await tenantAllowed(a,res,a.tenantId)}}
 async function audit(a:Scope,res:Response,action:string,entityId:string){await db.auditEvent.create({data:{id:randomUUID(),tenantId:a.tenantId,siteId:a.siteId,actorId:a.userId,action,entityId,traceId:res.locals.traceId}})}
 app.get(BASE+'/capabilities',async(req,res)=>{
  const {a,full,tenant}=await access(req,res);
  const tenants=full?await db.tenant.findMany({where:{id:{not:'platform-demo'}},select:{id:true,name:true},orderBy:{id:'asc'}}):tenant?await db.tenant.findMany({where:{id:a.tenantId},select:{id:true,name:true}}):[];
  res.set('Cache-Control','no-store').json({tenantBackup:full||tenant,fullBackup:full,restoreEnabled:full&&!!targetUrl(),tenants,maxBytes:MAX_BYTES,confirmation:CONFIRM,demo:true});
 });
 app.post(BASE+'/backup',async(req,res)=>{
  const {a,full}=await access(req,res),d=z.object({scope:z.enum(['TENANT','FULL']),tenantId:z.string().min(1).optional()}).strict().parse(req.body);
  if(d.scope==='FULL'&&!full)throw fail(403,'Deployment administrator required for full backup');
  const tenantId=d.scope==='TENANT'?d.tenantId??a.tenantId:null;
  if(tenantId&&(!await tenantAllowed(a,res,tenantId)||!await db.tenant.findUnique({where:{id:tenantId}})))throw fail(403,'Tenant backup denied');
  const archive=await snapshot(db,d.scope,tenantId);await audit(a,res,'BACKUP_'+d.scope+'_CREATED',archive.sha256);
  res.set({'Cache-Control':'no-store','Content-Disposition':'attachment; filename="nexus-enviro-'+d.scope.toLowerCase()+'-snapshot.json"'}).json(archive);
 });
 // Authenticate and enforce scope before parsing large uploaded JSON. No uploaded SQL or shell commands.
 const gate=async(req:Request,res:Response,next:NextFunction)=>{const a=await access(req,res);if(!a.full&&!a.tenant)throw fail(403,'Backup permission required');res.locals.backupAccess=a;next()};
 const fullGate=async(req:Request,res:Response,next:NextFunction)=>{const a=await access(req,res);if(!a.full)throw fail(403,'Deployment administrator required for recovery restore');res.locals.backupAccess=a;next()};
 const parse=express.json({limit:'8mb'});
 app.post(BASE+'/restore/validate',gate,parse,async(req,res)=>{
  const {a,full}=res.locals.backupAccess as Awaited<ReturnType<typeof access>>,archive=validateArchive(req.body);
  if(!full&&(archive.payload.scope==='FULL'||archive.payload.tenantId!==a.tenantId))throw fail(403,'Archive scope denied');
  await audit(a,res,'BACKUP_VALIDATED',archive.sha256);res.set('Cache-Control','no-store').json(preview(archive));
 });
 app.post(BASE+'/restore',fullGate,parse,async(req,res)=>{
  const {a,full}=res.locals.backupAccess as Awaited<ReturnType<typeof access>>;
  if(!full)throw fail(403,'Deployment administrator required for recovery restore');
  if(!isMap(req.body)||!exactKeys(req.body,['archive','confirmation'])||req.body.confirmation!==CONFIRM)throw fail(400,'Explicit recovery confirmation required');
  const archive=validateArchive(req.body.archive);await audit(a,res,'RECOVERY_RESTORE_REQUESTED',archive.sha256);
  const result=await restore(db,archive);let completionAuditRecorded=true;
  try{await audit(a,res,'RECOVERY_RESTORE_COMPLETED',archive.sha256)}catch{completionAuditRecorded=false}
  res.set('Cache-Control','no-store').json({...result,completionAuditRecorded});
 });
}
