import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {PrismaClient} from '@prisma/client';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const db=new PrismaClient(),base='http://localhost:3001/api/v1',p='/sites/site-01/telemetry',prefix='ayush-demo-g06-',clients=[];
async function call(token,path,body,status){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const d=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(d).slice(0,500));return d;
}
const login=async email=>(await call(null,'/auth/login',{email,password:process.env.DEMO_PASSWORD},200)).token;
const input=(overrides={})=>({eventId:randomUUID(),deviceId:prefix+'stack',siteId:'site-01',parameter:'DEMO_STACK_INDEX',value:'81.000',unit:'demo-index',quality:'GOOD',calibrationRef:prefix+'stack-index-cal',observedAt:new Date().toISOString(),simulation:true,...overrides});
async function connect(token){const c=new Client({name:'g06-test',version:'1'});clients.push(c);await c.connect(new StreamableHTTPClientTransport(new URL(base+'/sites/site-01/mcp'),{requestInit:{headers:{Authorization:'Bearer '+token}}}));return c}
try{
 const maker=await login('maker@ayush-demo.invalid'),auditor=await login('auditor@ayush-demo.invalid'),other=await login('maker@other-demo.invalid'),admin=await login('admin@ayush-demo.invalid');
 const get=(period='24h',token=maker)=>call(token,p+'/monitoring?period='+period,undefined,200);
 const start=await get(),row=(d,key)=>d.rows.find(r=>r.id===prefix+key);
 assert.equal(start.rows.length,7);assert.ok(start.simulation);assert.equal(start.productionAuthorised,false);
 assert.equal(row(start,'stack-index').latest.assessment,'SIMULATED_EXCEEDANCE');
 assert.equal(row(start,'stack-temp').status,'SIMULATED_WITHIN_RANGE');
 assert.equal(row(start,'etp-ph').freshness,'MISSING_SAMPLE');
 assert.equal(row(start,'etp-flow').calibrationStatus,'CALIBRATION_EXPIRED');
 assert.equal(row(start,'etp-flow').latest.assessment,'CALIBRATION_EXPIRED');
 assert.equal(row(start,'ambient-index').freshness,'OVERDUE_SAMPLE');
 assert.equal(row(start,'plant-heartbeat').freshness,'STALE');
 assert.equal(row(start,'expansion-heartbeat').freshness,'NO_DATA');
 assert.equal(row(await get('7d'),'ambient-index').periodStats.count,1);
 assert.equal(row(start,'ambient-index').periodStats.count,0);
 assert.equal((await call(maker,p+'/equipment',undefined,200)).rows.find(r=>r.scope==='EXPANSION').physicalOperatingState,'UNKNOWN');
 await call(null,p+'/monitoring',undefined,401);await call(auditor,p+'/events',input(),403);
 await call(other,p+'/events',input(),404);await call(other,p+'/history?pointId='+prefix+'stack-index',undefined,404);
 await call(maker,'/sites/site-02/telemetry/monitoring',undefined,403);
 assert.equal((await call(admin,'/sites/site-02/telemetry/monitoring',undefined,200)).rows.length,0);
 await call(maker,p+'/events',input({siteId:'site-02'}),403);
 await call(maker,p+'/events',input({simulation:false}),400);
 await call(maker,p+'/events',input({tenantId:'other-demo'}),400);
 await call(maker,p+'/events',input({observedAt:new Date(Date.now()+3600000).toISOString()}),400);
 const d=input(),first=await call(maker,p+'/events',d,201);assert.equal(first.assessment,'SIMULATED_EXCEEDANCE');
 const again=await call(maker,p+'/events',d,200);assert.equal(again.id,first.id);assert.equal(again.replayed,true);
 await call(maker,p+'/events',{...d,value:'12'},409);
 assert.equal(await db.telemetryEvent.count({where:{tenantId:'ayush-demo',eventId:d.eventId}}),1);
 assert.equal(await db.auditEvent.count({where:{tenantId:'ayush-demo',entityId:first.id,action:'TELEMETRY_SIMULATION_RECORDED'}}),1);
 const bad=await call(maker,p+'/events',input({unit:'wrong-unit'}),201);assert.equal(bad.assessment,'INVALID_UNIT');
 const q=await call(maker,p+'/events',input({quality:'BAD'}),201);assert.equal(q.assessment,'QUALITY_UNKNOWN');
 const unknown=await call(maker,p+'/events',input({calibrationRef:'other-demo-g06-stack-index-cal'}),201);assert.equal(unknown.assessment,'CALIBRATION_UNKNOWN');
 const history=await call(maker,p+'/history?pointId='+prefix+'stack-index',undefined,200);
 assert.ok(history.rows.some(r=>r.id===bad.id&&r.raw.unit==='wrong-unit'));
 const final=await get();assert.equal(row(final,'stack-index').periodStats.quarantinedCount,3);assert.ok(row(final,'stack-index').periodStats.exceedanceCount>=2);
 assert.ok(!JSON.stringify(await get('24h',other)).includes(prefix));
 await assert.rejects(db.telemetryEvent.update({where:{id:first.id},data:{assessment:'SIMULATED_WITHIN_RANGE'}}));
 const c=await connect(maker),tools=(await c.listTools()).tools;assert.equal(tools.length,13);assert.ok(tools.every(t=>t.annotations?.readOnlyHint));
 const count=await db.telemetryEvent.count();
 const result=(await c.callTool({name:'get_monitoring_summary',arguments:{siteId:'site-01',period:'24h'}})).structuredContent;
 assert.equal(result.status,'UNKNOWN');assert.ok(result.sources.includes(first.id));assert.deepEqual(result.data.rows.find(r=>r.id===prefix+'stack-index').periodStats,row(final,'stack-index').periodStats);
 const equipment=(await c.callTool({name:'get_equipment_status',arguments:{siteId:'site-01'}})).structuredContent;assert.equal(equipment.status,'UNKNOWN');assert.ok(equipment.data.rows.every(r=>r.physicalOperatingState==='UNKNOWN'));
 const denied=(await c.callTool({name:'get_monitoring_summary',arguments:{siteId:'site-02',period:'24h'}})).structuredContent;assert.equal(denied.status,'DENIED');
 assert.equal(await db.telemetryEvent.count(),count);
 console.log('G06 simulated telemetry: quality, calibration, missing/stale/overdue, duplicate integrity, append-only, isolation, REST/MCP parity verified');
}finally{await Promise.allSettled(clients.map(c=>c.close()));await db.$disconnect()}
