import assert from 'node:assert/strict';
import {PrismaClient} from '@prisma/client';
const base='http://localhost:3001/api/v1',site='/sites/site-01/admin',platform='/sites/platform-site/admin',db=new PrismaClient(),target=new PrismaClient({datasourceUrl:process.env.RECOVERY_DATABASE_URL});
async function call(token,path,body,status){
 const res=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data=await res.json();assert.equal(res.status,status,path+': '+JSON.stringify(data).slice(0,500));return data;
}
const login=async(email,password=process.env.DEMO_PASSWORD)=>(await call(null,'/auth/login',{email,password},200)).token;
try{
 const dev=await login(process.env.DEVOPS_ADMIN_EMAIL,process.env.DEVOPS_ADMIN_PASSWORD);
 const mode=process.env.TEST_RECOVERY_MODE;
 const conf='RESTORE TO EMPTY RECOVERY DATABASE';
 if(mode==='FULL'){
  const full=await call(dev,platform+'/backup',{scope:'FULL'},200);
  assert.ok(full.payload.tables.Tenant.some(t=>t.id==='other-demo')); assert.ok(full.payload.tables.User.every(u=>u.passwordHash));
  const info=await call(dev,platform+'/restore/validate',full,200);
  const result=await call(dev,platform+'/restore',{archive:full,confirmation:conf},200);
  assert.equal(result.records,info.records);assert.equal(result.accounts,'PRESERVED_WITH_ORIGINAL_HASHES');
  assert.equal(await target.tenant.count(),await db.tenant.count());assert.equal(await target.user.count(),await db.user.count());
  assert.equal((await target.user.findUnique({where:{email:process.env.DEVOPS_ADMIN_EMAIL}})).passwordHash,(await db.user.findUnique({where:{email:process.env.DEVOPS_ADMIN_EMAIL}})).passwordHash);
  console.log('FULL application archive restored with original hashes into isolated DB');
 }else{
  const admin=await login('admin@ayush-demo.invalid'),maker=await login('maker@ayush-demo.invalid'),auditor=await login('auditor@ayush-demo.invalid');
  const caps=await call(admin,site+'/capabilities',undefined,200);assert.equal(caps.fullBackup,false);assert.equal(caps.tenantBackup,true);
  await call(maker,site+'/capabilities',undefined,403);await call(auditor,site+'/backup',{scope:'TENANT'},403);
  await call(admin,site+'/backup',{scope:'FULL'},403);await call(admin,site+'/backup',{scope:'TENANT',tenantId:'other-demo'},403);
  const archive=await call(admin,site+'/backup',{scope:'TENANT'},200);
  for(const rows of Object.values(archive.payload.tables)) for(const row of rows) if('tenantId' in row)assert.equal(row.tenantId,'ayush-demo');
  assert.ok(archive.payload.tables.ToolExecution.some(t=>t.outcome==='SUCCESS'));
  assert.ok(archive.payload.tables.TelemetryEvent.some(t=>t.assessment==='INVALID_UNIT'));
 assert.ok(archive.payload.tables.User.length);assert.ok(archive.payload.tables.User.every(u=>!('passwordHash' in u)));
  const info=await call(admin,site+'/restore/validate',archive,200);assert.equal(info.scope,'TENANT');assert.ok(info.records>0);
  await call(admin,site+'/restore/validate',{...archive,sha256:'a'.repeat(64)},409);
  await call(admin,site+'/restore',{archive,confirmation:conf},403);
  const full=await call(dev,platform+'/backup',{scope:'FULL'},200);
  await call(admin,site+'/restore/validate',full,403);
  await call(dev,platform+'/restore',{archive,confirmation:'NO'},400);
  const result=await call(dev,platform+'/restore',{archive,confirmation:conf},200);
  assert.equal(result.records,info.records);assert.equal(result.accounts,'DISABLED_RESET_REQUIRED');
  assert.equal(await target.tenant.count(),1);assert.equal(await target.tenant.count({where:{id:'other-demo'}}),0);
  assert.equal(await target.user.count({where:{active:true}}),0);
  assert.ok(await db.tenant.count({where:{id:'other-demo'}}));
  assert.ok(await db.user.count({where:{tenantId:'ayush-demo',active:true}}));
  await call(dev,platform+'/restore',{archive,confirmation:conf},409);
  console.log('TENANT archive scope, sensitive-field redaction, RBAC, checksum, recovery and replay rejection passed');
 }
}finally{await target.$disconnect();await db.$disconnect()}
