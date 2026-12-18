import assert from 'node:assert/strict';
import {PrismaClient} from '@prisma/client';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const db=new PrismaClient(),base='http://localhost:3001/api/v1',endpoint=base+'/sites/site-01/mcp',clients=[];
async function login(email,password=process.env.DEMO_PASSWORD){
 const r=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});assert.equal(r.status,200);return (await r.json()).token;
}
async function connect(token,url=endpoint){
 const c=new Client({name:'g05-integration',version:'1.0.0'});clients.push(c);
 await c.connect(new StreamableHTTPClientTransport(new URL(url),{requestInit:{headers:{Authorization:'Bearer '+token}}}));return c;
}
async function invoke(c,name,args,expected='OK'){
 const r=await c.callTool({name,arguments:args});const d=r.structuredContent;assert.ok(d,name+': '+JSON.stringify(r));assert.equal(d.status,expected,name);assert.equal(!!r.isError,!['OK','UNKNOWN'].includes(expected));assert.equal(d.demo,true);assert.equal(d.productionAuthorised,false);assert.ok(d.executionId);assert.ok(Array.isArray(d.sources));return d;
}
const raw=(token,path=endpoint,headers={})=>fetch(path,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream',...(token?{Authorization:'Bearer '+token}:{}),...headers},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list',params:{}})});
try{
 const maker=await login('maker@ayush-demo.invalid'),auditor=await login('auditor@ayush-demo.invalid'),other=await login('maker@other-demo.invalid'),admin=await login('admin@ayush-demo.invalid');
 assert.equal((await raw(null)).status,401);
 assert.equal((await raw(maker,endpoint,{Origin:'https://evil.invalid'})).status,403);
 assert.equal((await raw(maker,base+'/sites/site-02/mcp')).status,403);
 const [mc,ac,oc,sc]=await Promise.all([connect(maker),connect(auditor),connect(other),connect(admin,base+'/sites/site-02/mcp')]);
 const init=(await mc.listTools()).tools;assert.equal(init.length,11);assert.ok(init.every(t=>t.annotations?.readOnlyHint));assert.ok(!init.some(t=>/monitoring|equipment|sql|write|command/.test(t.name)));
 assert.ok(!(await ac.listTools()).tools.some(t=>t.name==='get_incident_status'));
 const mutationsBefore=await Promise.all([db.draftInvoice.count(),db.projectCost.count(),db.opsWasteEvent.count(),db.outboxEvent.count()]);
 const rec=await invoke(mc,'list_accessible_records',{});assert.ok(rec.data.projects.some(x=>x.id==='ayush-demo-demo-expansion'));assert.ok(!rec.data.projects.some(x=>x.id.startsWith('other-demo')));
 const budget=await invoke(mc,'get_project_budget_summary',{projectId:'ayush-demo-demo-expansion'});
 const rest=await fetch(base+'/sites/site-01/projects/ayush-demo-demo-expansion/budget-summary',{headers:{Authorization:'Bearer '+maker}}).then(r=>r.json());assert.equal(budget.data.budget,rest.budget);assert.equal(budget.data.actual,rest.actual);assert.ok(budget.sources.includes('ayush-demo-demo-expansion'));
 await invoke(mc,'list_delayed_milestones',{projectId:'ayush-demo-demo-expansion'});
 const trace=await invoke(mc,'trace_waste_barcode',{barcode:'DEMO-COMPLETE-001'});assert.equal(trace.data.state,'DEMO_CLOSED');assert.ok(!JSON.stringify(trace.data).includes('workerRef'));
 const receipt=await db.opsWasteEvent.findUniqueOrThrow({where:{id:'ayush-demo-ops-waste-variance-receipt'}}),date=receipt.createdAt.toISOString().slice(0,10);
 await invoke(mc,'get_daily_waste_summary',{siteId:'site-01',date});
 const variance=await invoke(mc,'list_weight_discrepancies',{siteId:'site-01',date});assert.ok(variance.data.rows.some(r=>r.barcode==='DEMO-VARIANCE-001'&&r.receiptVarianceKg==='-0.500'));
 const fin=await invoke(mc,'get_customer_outstanding',{customerId:'ayush-demo-g04-customer'});assert.ok(fin.data.invoices.length);
 await invoke(mc,'get_compliance_calendar',{siteId:'site-01'},'UNKNOWN');await invoke(mc,'list_compliance_exceptions',{siteId:'site-01'},'UNKNOWN');
 await invoke(mc,'get_permit_scope',{siteId:'site-01'},'UNKNOWN');
 await invoke(mc,'get_incident_status',{incidentId:'ayush-demo-ops-incident'});
 await invoke(ac,'get_incident_status',{incidentId:'ayush-demo-ops-incident'},'DENIED');
 await invoke(oc,'get_project_budget_summary',{projectId:'ayush-demo-demo-expansion'},'NOT_FOUND');
 await invoke(sc,'get_project_budget_summary',{projectId:'ayush-demo-demo-expansion'},'NOT_FOUND');
 await invoke(mc,'get_permit_scope',{siteId:'site-02'},'DENIED');
 await invoke(mc,'get_project_budget_summary',{projectId:'ayush-demo-demo-expansion',tenantId:'other-demo'},'INVALID_INPUT');
 await invoke(mc,'get_daily_waste_summary',{siteId:'site-01',date:'2026-02-30'},'INVALID_INPUT');
 await invoke(mc,'arbitrary_sql',{sql:'SELECT 1'},'UNKNOWN_TOOL');
 assert.deepEqual(await Promise.all([db.draftInvoice.count(),db.projectCost.count(),db.opsWasteEvent.count(),db.outboxEvent.count()]),mutationsBefore);
 const audit=await db.toolExecution.findUniqueOrThrow({where:{id:budget.executionId}});assert.equal(audit.tenantId,'ayush-demo');assert.equal(audit.siteId,'site-01');assert.equal(audit.outcome,'SUCCESS');assert.equal(audit.traceId,budget.traceId);assert.ok(audit.sourceCount>0);
 assert.ok(await db.auditEvent.findFirst({where:{entityId:budget.executionId,action:'MCP_TOOL_SUCCESS'}}));
 await assert.rejects(db.toolExecution.update({where:{id:audit.id},data:{outcome:'ERROR'}}));
 console.log('G05 real MCP SDK: 11 tools, REST parity, permissions, tenant/site isolation, strict inputs, audit immutability, no business writes verified');
}finally{await Promise.allSettled(clients.map(c=>c.close()));await db.$disconnect()}
