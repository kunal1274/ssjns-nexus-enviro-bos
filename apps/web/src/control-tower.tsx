import React,{useEffect,useState} from 'react';

type Api=(path:string,body?:unknown)=>Promise<any>;
type Stage={count:number;kg:string};
type OperationsSummary={asOf:string;from:string;days:number;recordedCustomers:number;recordedVehicleReferences:number;overdueScheduledPickups:number;collected:Stage;received:Stage;treated:Stage;residueGeneratedKg:string;residueDispatchedKg:string;receiptVarianceEvents:number;regulatorSync:{mode:'NOT_CONNECTED';acknowledgedEvents:null;pendingEvents:null;failedEvents:null};limitations:string[]};
type Project={id:string;code:string;name:string};
type ProjectDetail={project:Project;asOf:string;summary:{budget:string;actual:string;openCommitment:string;available:string;exposure:string;baselineVersion:number|null};work:{id:string;code:string;name:string;progress:number;delayed:boolean;dueAt:string}[];conditions:{id:string;kind:string;description:string;status:string;dueAt:string;permitStatus:string;overdue:boolean}[];readiness:{recordedProposalKgHr:number;openConditions:number;actualAuthorisedCapacityKgHr:null;productionAuthorised:false}};
type FinanceSummary={demoOutstanding:string;draftTotal:string;asOf:string};
type Calendar={asOf:string;counts:Record<string,number>};
type Source<T>={data?:T;error?:string};
const money=(n:string|undefined)=>n===undefined?'Unknown':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(n));
const kg=(n:string|undefined)=>n===undefined?'Unknown':Number(n).toLocaleString('en-IN',{minimumFractionDigits:3,maximumFractionDigits:3})+' kg';
const stamp=(s:string)=>new Date(s).toLocaleString('en-IN',{timeZone:'UTC'})+' UTC';
function Metric({name,value,note}:{name:string;value:string|number;note?:string}){return <article className="tower-metric"><small className="metric-label">{name}</small><strong className={typeof value==='string'&&value.startsWith('₹')&&value.length>11?'long-currency':undefined}>{value}</strong>{note&&<small className="metric-note">{note}</small>}</article>}
function Failure({source}:{source:Source<unknown>}){return source.error?<p role="alert" className="error">Source unavailable: {source.error}</p>:null}

export function ControlTower({api,permissions,navigate,guide}:{api:Api;permissions:string[];navigate:(tab:string)=>void;guide?:{id:string;subtab:string}}){
 const can=(p:string)=>permissions.includes(p);
 const [view,setView]=useState(can('ops:read')?'Existing operations':'Facility expansion'),[days,setDays]=useState('30'),[revision,setRevision]=useState(0);
 const [ops,setOps]=useState<Source<OperationsSummary>>({}),[finance,setFinance]=useState<Source<FinanceSummary>>({}),[calendar,setCalendar]=useState<Source<Calendar>>({}),[projects,setProjects]=useState<Source<Project[]>>({}),[projectId,setProjectId]=useState(''),[detail,setDetail]=useState<Source<ProjectDetail>>({});
 useEffect(()=>{if(guide&&((guide.subtab==='Existing operations'&&can('ops:read'))||(guide.subtab==='Facility expansion'&&can('project:read'))))setView(guide.subtab)},[guide?.id]);
 useEffect(()=>{let live=true;
  const load=<T,>(path:string,set:(r:Source<T>)=>void)=>{set({});api(path).then((data:T)=>{if(live)set({data})}).catch(e=>{if(live)set({error:String(e)})})};
  if(can('ops:read'))load('/operations/control-tower?days='+days,setOps);
  if(can('finance:read'))load('/commercial/receivables',setFinance);
  if(can('report:read'))load('/commercial/calendar',setCalendar);
  if(can('project:read'))load('/projects',setProjects);
  return()=>{live=false};
 },[days,revision]);
 useEffect(()=>{if(projects.data)setProjectId(old=>projects.data!.some(p=>p.id===old)?old:projects.data!.find(p=>p.code==='DEMO-EXP')?.id??projects.data![0]?.id??'')},[projects.data]);
 useEffect(()=>{let live=true;setDetail({});if(projectId&&can('project:read'))api('/projects/'+encodeURIComponent(projectId)).then(data=>{if(live)setDetail({data})}).catch(e=>{if(live)setDetail({error:String(e)})});return()=>{live=false}},[projectId,revision]);
 const o=ops.data,d=detail.data,stages=o?[['Collected',o.collected],['Received',o.received],['Treated',o.treated]] as const:[],max=Math.max(1,...stages.map(([,s])=>Number(s.kg)));
 return <div className="tower">
  <div className="tower-controls"><nav className="tower-switch" aria-label="Control tower views">{[['Existing operations','ops:read'],['Facility expansion','project:read']].filter(([,p])=>can(p)).map(([v])=><button type="button" key={v} className={v===view?'selected':''} aria-pressed={v===view} onClick={()=>setView(v)}>{v}</button>)}</nav><button type="button" className="secondary tower-refresh" onClick={()=>setRevision(n=>n+1)}><span aria-hidden="true">↻</span> Refresh data</button></div>
  {view==='Existing operations'&&can('ops:read')&&<>
   <div className="tower-toolbar"><label>Activity window<select value={days} onChange={e=>setDays(e.target.value)}><option value="7">Last 7 UTC calendar days</option><option value="30">Last 30 UTC calendar days</option></select></label><small>{o?stamp(o.from)+' – '+stamp(o.asOf):ops.error?'Activity unavailable':'Loading recorded activity…'}</small></div>
   <div data-tour="tower-operations" className="tower-grid tower-headline-grid">
    <Metric name="Collected waste" value={kg(o?.collected.kg)} note={o?o.collected.count+' recorded bags in window':undefined}/>
    <Metric name="Plant receipt" value={kg(o?.received.kg)} note={o?o.received.count+' receipt events in window':undefined}/>
    <Metric name="Treatment recorded" value={kg(o?.treated.kg)} note={o?o.treated.count+' treatment events in window':undefined}/>
    <Metric name="Receipt variance events" value={o?.receiptVarianceEvents??'Unknown'} note="Includes previously reviewed differences"/>
    <Metric name="HCF customer records" value={o?.recordedCustomers??'Unknown'} note="All recorded customers at selected site"/>
    <Metric name="Vehicle references" value={o?.recordedVehicleReferences??'Unknown'} note="Recorded trip references, not active fleet"/>
    <Metric name="Overdue scheduled pickups" value={o?.overdueScheduledPickups??'Unknown'} note="Current site-wide pending schedule"/>
    {can('finance:read')&&<Metric name="Reviewed demo outstanding" value={money(finance.data?.demoOutstanding)} note={finance.data?'All reviewed drafts · '+stamp(finance.data.asOf):'No available finance snapshot'}/>}
   </div>
   <Failure source={ops}/><Failure source={finance}/>
   <div className="tower-two">
    <section data-tour="tower-custody" className="tower-throughput"><h2>Recorded custody throughput</h2>{o?stages.map(([label,s])=><div className="tower-bar-row" key={label}><span>{label}</span><div className="tower-bar" aria-hidden="true"><div style={{width:(Number(s.kg)/max*100)+'%'}}/></div><strong>{kg(s.kg)}</strong></div>):<p>Awaiting scoped source data.</p>}<p className="tower-small">Each stage uses its own recorded event time. These totals are not a reconciled cohort or closing stock.</p><div className="tower-grid compact"><Metric name="Residue generated" value={kg(o?.residueGeneratedKg)}/><Metric name="Residue dispatched" value={kg(o?.residueDispatchedKg)}/></div><button className="secondary" onClick={()=>navigate('Operations')}>Open waste operations</button></section>
    <section data-tour="tower-sync" className="tower-connectivity"><div className="admin-row"><h2>Regulatory barcode integration</h2><span className="status connectivity-off">NOT CONNECTED</span></div><p>Local barcode custody is recorded. No CPCB / SPCB endpoint or acknowledgement is active.</p><div className="tower-grid compact"><Metric name="Acknowledged events" value="Unknown"/><Metric name="Failed events" value="Unknown"/></div><p className="tower-small">Next gate: simulated collection, receipt and disposal event queue with retries, dead-letter handling and auditable acknowledgements.</p><button className="secondary" onClick={()=>navigate('Operations')}>Inspect local custody</button></section>
   </div>
   {can('report:read')&&<section data-tour="tower-compliance"><div className="admin-row"><h2>Environmental attention</h2><button className="secondary" onClick={()=>navigate('Reports')}>Open compliance calendar</button></div><Failure source={calendar}/><div className="tower-grid">{['UNKNOWN','EXCEPTION','OVERDUE','DUE'].map(k=><Metric key={k} name={k.toLowerCase()} value={calendar.data?.counts[k]??'Unknown'}/>)}</div><p className="tower-small">{calendar.data?'Calendar snapshot '+stamp(calendar.data.asOf)+'. ':''}Not a regulatory approval or compliance score.</p></section>}
   {can('finance:read')&&<section><div className="admin-row"><h2>Commercial workbench</h2><button className="secondary" onClick={()=>navigate('Commercial')}>Open commercial workbench</button></div><div className="tower-grid compact"><Metric name="Unreviewed draft total" value={money(finance.data?.draftTotal)}/><Metric name="Reviewed demo outstanding" value={money(finance.data?.demoOutstanding)}/></div><p className="tower-small">Synthetic figures only; tiered pricing, bed allowances and tax configuration are planned.</p></section>}
  </>}
  {view==='Facility expansion'&&can('project:read')&&<>
   <section data-tour="tower-expansion" className="tower-expansion-panel"><div className="admin-row"><h2>New facility expansion tracker</h2><span className="status bad">NO PLANT ACTIVATION</span></div><label>Expansion project<select value={projectId} onChange={e=>setProjectId(e.target.value)}><option value="" disabled>Select a project</option>{projects.data?.map(p=><option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}</select></label><Failure source={projects}/><Failure source={detail}/>{projects.data?.length===0&&<p>No projects recorded for this site.</p>}<div className="tower-grid"><Metric name="Approved demo capex" value={d?.summary.baselineVersion==null?'Unknown':money(d.summary.budget)} note={d?.summary.baselineVersion!=null?'Baseline v'+d.summary.baselineVersion:undefined}/><Metric name="Posted demo project cost" value={money(d?.summary.actual)}/><Metric name="Open PO commitments" value={money(d?.summary.openCommitment)}/><Metric name="Available budget" value={d?.summary.baselineVersion==null?'Unknown':money(d.summary.available)}/></div><p className="tower-small">{d?'Project snapshot '+stamp(d.asOf)+'. ':''}Open commitments exclude costs already applied to purchase orders.</p><button className="secondary" onClick={()=>navigate('Projects')}>Open project workbench</button></section>
   <div className="tower-two">
    <section data-tour="tower-milestones"><h2>Construction & procurement milestones</h2>{d?.work.length?d.work.map(w=><div className="tower-milestone" key={w.id}><div><strong>{w.code} · {w.name}</strong><small>{w.dueAt.slice(0,10)} {w.delayed?'· Delayed':''}</small></div><progress max="100" value={w.progress} aria-label={w.name+' progress'}/><span>{w.progress}%</span></div>):<p>No milestone data available.</p>}</section>
    <section data-tour="tower-readiness"><h2>Approval & commissioning readiness</h2><div className="tower-grid compact"><Metric name="Recorded proposal" value={d?d.readiness.recordedProposalKgHr+' kg/hr':'Unknown'}/><Metric name="Actual authorised capacity" value="Unknown"/><Metric name="Open recorded conditions" value={d?.readiness.openConditions??'Unknown'}/></div>{d?.conditions.length?<div className="tower-condition-list">{d.conditions.map(c=><div key={c.id}><strong>{c.kind}</strong><small>{c.dueAt.slice(0,10)} · {c.status.replaceAll('_',' ')} · {c.permitStatus.replaceAll('_',' ')}{c.overdue?' · Overdue':''}</small></div>)}</div>:<p>No condition data available.</p>}<p className="tower-small">CTE, CTO, EC and BMW applicability and actual authorised capacities require independent customer EHS verification.</p></section>
   </div>
  </>}
 </div>
}
