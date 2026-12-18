import React,{useState} from 'react';
type CatalogTool={name:string;description:string;inputSchema:{properties?:Record<string,{type:string}>;required?:string[]};annotations:{readOnlyHint:boolean}};
type Discovery={siteId:string;projects:{id:string;name:string}[];customers:{id:string;name:string}[];barcodes:{id:string;barcode:string}[];incidents:{id:string;reference:string}[]};
type Envelope={status:string;executionId:string;traceId:string;asOf:string;sources:string[];data:any;limitations:string};
const examples:Record<string,string>={
 list_accessible_records:'Which records can I access?',get_project_budget_summary:'How much budget is available?',list_delayed_milestones:'Which milestones are delayed?',trace_waste_barcode:'Where is this waste package in its lifecycle?',get_daily_waste_summary:'What was received and treated today?',list_weight_discrepancies:'Which receipts have a weight discrepancy?',get_customer_outstanding:'What does the customer owe in the demo?',get_compliance_calendar:'What compliance tasks are due?',list_compliance_exceptions:'What needs EHS review?',get_permit_scope:'What permits are recorded for existing and expansion scope?',get_incident_status:'Is this incident still open?',get_monitoring_summary:'Which monitoring points need attention?',get_equipment_status:'Which gateways have stale signals?'
};
export function McpWorkspace({siteId,token}:{siteId:string;token:string}){
 const [catalog,setCatalog]=useState<CatalogTool[]>([]),[selected,setSelected]=useState(''),[inputs,setInputs]=useState<Record<string,string>>({}),[discovery,setDiscovery]=useState<Discovery|null>(null),[result,setResult]=useState<Envelope|null>(null),[protocol,setProtocol]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const endpoint='/api/v1/sites/'+encodeURIComponent(siteId)+'/mcp';
 async function rpc(method:string,params:unknown,version:string,notification=false){
  const response=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json, text/event-stream',...(version?{'MCP-Protocol-Version':version}:{})},body:JSON.stringify({jsonrpc:'2.0',...(notification?{}:{id:crypto.randomUUID()}),method,params})});
  if(response.status===401)window.dispatchEvent(new Event('enviro-auth-expired'));
  if(response.status===202&&notification)return;
  const payload=await response.json().catch(()=>null);
  if(!response.ok||payload?.error)throw Error(typeof payload?.error==='string'?payload.error:payload?.error?.message??('MCP request failed '+response.status));
  return payload?.result;
 }
 async function connect(){
  setBusy(true);setError('');setResult(null);setDiscovery(null);setCatalog([]);setProtocol('');
  try{
   const init=await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'nexus-enviro-tool-explorer',version:'0.6.0'}},'');
   const v=init.protocolVersion;await rpc('notifications/initialized',{},v,true);
   const list=await rpc('tools/list',{},v);
   setCatalog(list.tools);setSelected(list.tools[0]?.name??'');setProtocol(v);setInputs({});
   const discovered=await rpc('tools/call',{name:'list_accessible_records',arguments:{}},v);
   if(discovered.structuredContent?.status==='OK')setDiscovery(discovered.structuredContent.data);
  }catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 const tool=catalog.find(t=>t.name===selected);
 const fields=Object.keys(tool?.inputSchema.properties??{});
 const defaults=(key:string)=>key==='siteId'?siteId:key==='date'?new Date().toISOString().slice(0,10):key==='period'?'24h':'';
 const values=(key:string)=>inputs[key]??defaults(key);
 const options=(key:string)=>key==='projectId'?discovery?.projects.map(x=>({value:x.id,label:x.name})):key==='customerId'?discovery?.customers.map(x=>({value:x.id,label:x.name})):key==='barcode'?discovery?.barcodes.map(x=>({value:x.barcode,label:x.barcode})):key==='incidentId'?discovery?.incidents.map(x=>({value:x.id,label:x.reference})):undefined;
 async function run(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');setResult(null);try{const r=await rpc('tools/call',{name:selected,arguments:Object.fromEntries(fields.map(k=>[k,values(k)]))},protocol);setResult(r.structuredContent);if(selected==='list_accessible_records'&&r.structuredContent.status==='OK')setDiscovery(r.structuredContent.data)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 return <div className="mcp-workspace">
  <section data-tour="mcp-connect"><h2>AI & MCP tool explorer</h2><p>Run real, permission-scoped MCP tools against the current facility. No external AI model is connected. All business tools are read-only; every execution is audited.</p><div className="mcp-connection"><button disabled={busy} onClick={connect}>{busy?'Working…':protocol?'Reconnect & refresh records':'Connect & discover tools'}</button><span className={'status '+(protocol?'good':'')}>{protocol?'CONNECTED · '+protocol:'NOT CONNECTED'}</span><span className="status">{catalog.length} accessible tools</span></div><p className="note">Local demo endpoint: <code>{endpoint}</code>. Monitoring and equipment tools use synthetic data only; physical status remains unknown.</p>{error&&<p role="alert" className="error">{error}</p>}</section>
  {catalog.length>0&&<div className="mcp-columns"><section data-tour="mcp-catalog"><h2>Available tools</h2>{catalog.map(t=><button key={t.name} disabled={busy} className={'mcp-tool '+(selected===t.name?'selected':'')} onClick={()=>{setSelected(t.name);setInputs({});setResult(null)}}><strong>{t.name.replaceAll('_',' ')}</strong><small>{examples[t.name]}</small></button>)}</section><section data-tour="mcp-run"><h2>{tool?.name??'Select a tool'}</h2><p>{tool?.description}</p><form onSubmit={run}>{fields.map(k=><label key={k}>{k}{options(k)?.length?<select aria-label={k} required value={values(k)} onChange={e=>setInputs({...inputs,[k]:e.target.value})}><option value="">Choose a scoped record</option>{options(k)!.map(o=><option key={o.value} value={o.value}>{o.label} · {o.value}</option>)}</select>:<input aria-label={k} required readOnly={k==='siteId'} type={k==='date'?'date':'text'} value={values(k)} onChange={e=>setInputs({...inputs,[k]:e.target.value})}/>}</label>)}<button disabled={busy||!selected}>Run selected tool</button></form>
   <div data-tour="mcp-result" className="mcp-output" aria-live="polite"><h3>Live tool result</h3>{result?<><span className={'status '+(result.status==='OK'?'good':result.status==='UNKNOWN'?'':'bad')}>{result.status}</span><p className="note">Execution {result.executionId} · {result.sources.length} source references · {result.asOf}</p><p className="note">{result.limitations}</p><pre>{JSON.stringify(result.data,null,2)}</pre><details><summary>Source IDs and audit trace</summary><pre>{JSON.stringify({traceId:result.traceId,sources:result.sources},null,2)}</pre></details></>:<p>Choose a tool, enter the required values and run it. Results are not generated by an LLM.</p>}</div></section></div>}
 </div>
}
