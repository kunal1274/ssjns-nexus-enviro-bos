import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {request as httpRequest} from 'node:http';
import {PrismaClient} from '@prisma/client';
import jwt from 'jsonwebtoken';
const db=new PrismaClient(),base='http://localhost:3001/api/v1',p='/sites/site-01';
async function raw(path,token,body,headers={}){
 return fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
}
async function call(path,token,body,status,headers={}){
 const r=await raw(path,token,body,headers);const d=await r.json();
 assert.equal(r.status,status,path+' status '+r.status);
 assert.equal(r.headers.get('cache-control'),'no-store');
 assert.ok(r.headers.get('x-request-id'));return d;
}
const login=async(email,password=process.env.DEMO_PASSWORD)=>(await call('/auth/login',null,{email,password},200)).token;
const key={tenantId_userId_siteId_roleId:{tenantId:'ayush-demo',userId:'auditor',siteId:'site-01',roleId:'auditor'}};
const userKey={tenantId_id:{tenantId:'ayush-demo',id:'auditor'}};
try{
 const a=await login('maker@ayush-demo.invalid'),a2=await login('maker@ayush-demo.invalid'),auditor=await login('auditor@ayush-demo.invalid'),reviewer=await login('reviewer@ayush-demo.invalid'),other=await login('maker@other-demo.invalid'),admin=await login('admin@ayush-demo.invalid');
 await call('/auth/login',null,{email:'missing@ayush-demo.invalid',password:'wrong-password'},401);
 await call('/auth/login',null,{email:'maker@ayush-demo.invalid',password:'wrong-password'},401);
 await call('/sites',a,undefined,200);
 const forged=jwt.sign({tenantId:'ayush-demo',sub:'maker'},process.env.JWT_SECRET,{algorithm:'HS256',issuer:'enviro-demo',audience:'enviro-api',expiresIn:900,jwtid:randomUUID()});
 await call('/sites',forged,undefined,401); // valid signature alone is insufficient without server-side session.
 await call('/sites',a.slice(0,-4)+'xxxx',undefined,401);
 await call('/sites',a,undefined,403,{Origin:'https://untrusted.invalid'});
 // Node fetch rewrites the Host header; use the actual HTTP wire header here.
 await new Promise((resolve,reject)=>{
  const req=httpRequest({hostname:'127.0.0.1',port:3001,path:'/api/v1/sites',method:'GET',headers:{Host:'untrusted.invalid:3001',Authorization:'Bearer '+a}},res=>{
   let body='';res.setEncoding('utf8');res.on('data',c=>body+=c);res.on('error',reject);res.on('end',()=>{
    try{assert.equal(res.statusCode,403);assert.equal(res.headers['cache-control'],'no-store');assert.ok(res.headers['x-request-id']);assert.ok(JSON.parse(body).traceId);resolve()}catch(e){reject(e)}
   })
  });req.on('error',reject);req.end();
 });
 const malformed=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"password":"test-secret-marker", BROKEN'});
 assert.equal(malformed.status,400);const bad=await malformed.json();assert.equal(bad.error,'Invalid JSON request');assert.ok(bad.traceId);assert.ok(!JSON.stringify(bad).includes('test-secret-marker'));
 const tooBig=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'x'.repeat(70000)})});
 assert.equal(tooBig.status,413);assert.ok((await tooBig.json()).traceId);
 // Explicit business permission isolation and no external actions.
 for(const path of ['/audit','/memberships','/admin/capabilities'])await call(p+path,a,undefined,403);
 await call(p+'/operations/cases',auditor,undefined,403);
 await call(p+'/telemetry/events',auditor,{},403);
 await call('/sites/site-02/projects',a,undefined,403);
 await call(p+'/projects/ayush-demo-demo-expansion',other,undefined,404);
 await call(p+'/evidence/ayush-demo-ops-evidence/content',other,undefined,404);
 await call(p+'/admin/backup',admin,{scope:'FULL'},403);
 await call(p+'/admin/restore',admin,{archive:{}},403);
 await call(p+'/reports/submit',reviewer,{},404);
 await call(p+'/telemetry/actuate',a,{},404);
 // Current role and account state are reloaded on every request; restore fixtures after denial.
 const membership=await db.membership.findUniqueOrThrow({where:key});
 await db.membership.delete({where:key});
 try{await call(p+'/projects',auditor,undefined,403)}finally{await db.membership.create({data:membership})}
 await call(p+'/projects',auditor,undefined,200);
 await db.user.update({where:userKey,data:{active:false}});
 try{await call('/sites',auditor,undefined,401)}finally{await db.user.update({where:userKey,data:{active:true}})}
 await call('/sites',auditor,undefined,401);
 const user=await db.user.findUniqueOrThrow({where:{tenantId_id:{tenantId:'ayush-demo',id:'maker'}}});
 await db.user.update({where:{tenantId_id:{tenantId:'ayush-demo',id:'maker'}},data:{passwordHash:'changed-for-session-test'}});
 try{await call('/sites',a2,undefined,401);await call('/sites',a,undefined,401)}finally{await db.user.update({where:{tenantId_id:{tenantId:'ayush-demo',id:'maker'}},data:{passwordHash:user.passwordHash}})}
 await call('/sites',a2,undefined,401);
 // Fresh session after password reset; explicitly revoke and prove replay denial.
 const fresh=await login('maker@ayush-demo.invalid');
 await call('/auth/logout',fresh,{},200);
 await call('/sites',fresh,undefined,401);
 // Database boundary: audit immutable, site links enforced, outbox scope enforced.
 const audit=await db.auditEvent.findFirstOrThrow({where:{tenantId:'ayush-demo',siteId:'site-01'}});
 await assert.rejects(db.auditEvent.update({where:{id:audit.id},data:{action:'TAMPERED'}}));
 await assert.rejects(db.auditEvent.delete({where:{id:audit.id}}));
 await assert.rejects(db.auditEvent.create({data:{id:randomUUID(),tenantId:'ayush-demo',siteId:'not-a-site',actorId:'maker',action:'INVALID',entityId:'x',traceId:randomUUID()}}));
 await assert.rejects(db.outboxEvent.create({data:{id:randomUUID(),tenantId:'ayush-demo',siteId:'not-a-site',type:'INVALID',payload:{}}}));
 // Rate limit: nine valid/invalid login attempts above; one more reaches the limit, next refused.
 await call('/auth/login',null,{email:'missing@ayush-demo.invalid',password:'wrong-password'},401);
 await call('/auth/login',null,{email:'missing@ayush-demo.invalid',password:'wrong-password'},429);
 console.log('G07: local host/origin, no-cache/error trace, token registry, revoke, changed identity, dynamic memberships, role and client scope, backup/actuation denial, immutable audit and scoped outbox verified');
}finally{await db.$disconnect()}
