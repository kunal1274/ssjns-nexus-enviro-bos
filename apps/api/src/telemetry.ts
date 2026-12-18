import type {Express,Request,Response} from 'express';
import {Prisma,PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {createHash,randomUUID} from 'node:crypto';
import {assessMeasurement,freshness} from '../../../packages/domain/telemetry.ts';

type Scope={tenantId:string;siteId:string;userId:string;permissions:string[];siteIds:string[]};
type Tx=Prisma.TransactionClient;
const base='/api/v1/sites/:siteId/telemetry',where=(a:Scope)=>({tenantId:a.tenantId,siteId:a.siteId});
const id=z.string().regex(/^[a-zA-Z0-9._:-]{1,120}$/);
export const periodSchema=z.enum(['24h','7d']);
type Period=z.infer<typeof periodSchema>;
const fail=(status:number,message:string)=>Object.assign(Error(message),{status});
const hash=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
const eventSchema=z.object({
 eventId:id,deviceId:id,siteId:id,parameter:id,value:z.string().regex(/^-?\d{1,12}(\.\d{1,3})?$/),unit:z.string().min(1).max(24),
 quality:z.enum(['GOOD','BAD','UNCERTAIN']),calibrationRef:id.nullable(),observedAt:z.iso.datetime(),simulation:z.literal(true)
}).strict();
const evidenceInclude={evidence:{include:{payload:true,review:true}}} as const;
function evidenceAccepted(cal:{evidence:{sha256:string;payload:{content:string}|null;review:{outcome:string}|null}}){return !!cal.evidence.payload&&cal.evidence.review?.outcome==='ACCEPTED'&&hash(cal.evidence.payload.content)===cal.evidence.sha256}
const eventProjection={id:true,eventId:true,observedAt:true,receivedAt:true,value:true,unit:true,quality:true,calibrationRef:true,assessment:true,ruleVersion:true,simulation:true} as const;
const limitations='SIMULATION ONLY. Illustrative point ranges and sample freshness, not permit limits, statutory averaging, lab certification or equipment operation.';

export async function readMonitoring(tx:Tx,a:Scope,period:Period){
 const now=new Date(),since=new Date(now.getTime()-(period==='24h'?86400000:7*86400000)),w=where(a);
 const points=await tx.monitoringPoint.findMany({where:w,include:{device:true,calibrations:{include:evidenceInclude,orderBy:{validUntil:'desc'}}},orderBy:{id:'asc'},take:101});
 if(points.length>100)throw fail(413,'Demo point query limit exceeded');
 const rows=[];const sources=new Set<string>();
 for(const p of points){
  const [latest,events]=await Promise.all([
   tx.telemetryEvent.findFirst({where:{...w,pointId:p.id},orderBy:[{observedAt:'desc'},{receivedAt:'desc'},{id:'desc'}],select:eventProjection}),
   tx.telemetryEvent.findMany({where:{...w,pointId:p.id,observedAt:{gte:since,lte:now}},orderBy:[{observedAt:'desc'},{id:'desc'}],select:eventProjection,take:1001})
  ]);
  if(events.length>1000)throw fail(413,'Demo period event limit exceeded');
  const cal=p.calibrations.find(c=>c.validFrom<=now&&c.validUntil>=now&&evidenceAccepted(c))??p.calibrations[0];
  const calibrationStatus=!cal||!evidenceAccepted(cal)||cal.validFrom>now?'CALIBRATION_UNKNOWN':cal.validUntil<now?'CALIBRATION_EXPIRED':'DEMO_CALIBRATION_CURRENT';
  const fresh=freshness(latest?.observedAt??null,now,p.freshnessMinutes,p.sourceType);
  const accepted=events.filter(e=>['SIMULATED_WITHIN_RANGE','SIMULATED_EXCEEDANCE'].includes(e.assessment));
  const average=accepted.length?accepted.reduce((sum,e)=>sum.add(e.value),new Prisma.Decimal(0)).div(accepted.length).toFixed(3):null;
  const recentExceedances=events.filter(e=>e.assessment==='SIMULATED_EXCEEDANCE').length;
  const alerts=[...new Set([...(fresh==='FRESH'?[]:[fresh]),...(calibrationStatus==='DEMO_CALIBRATION_CURRENT'?[]:[calibrationStatus]),...(latest&&latest.assessment!=='SIMULATED_WITHIN_RANGE'?[latest.assessment]:[]),...(recentExceedances?['SIMULATED_EXCEEDANCE_IN_PERIOD']:[])])];
  const status=fresh!=='FRESH'?fresh:calibrationStatus!=='DEMO_CALIBRATION_CURRENT'?calibrationStatus:latest?.assessment??'NO_DATA';
  sources.add(p.id);sources.add(p.deviceId);
  for(const c of p.calibrations){sources.add(c.id);sources.add(c.evidenceId)}
  for(const e of events)sources.add(e.id);if(latest)sources.add(latest.id);
  rows.push({id:p.id,deviceId:p.deviceId,deviceCode:p.device.code,deviceName:p.device.name,scope:p.device.scope,parameter:p.parameter,label:p.label,sourceType:p.sourceType,unit:p.unit,minValue:p.minValue,maxValue:p.maxValue,freshnessMinutes:p.freshnessMinutes,ruleVersion:p.ruleVersion,calibration:cal?{id:cal.id,validFrom:cal.validFrom,validUntil:cal.validUntil,evidenceId:cal.evidenceId}:null,calibrationStatus,freshness:fresh,status,alerts,latest,periodStats:{count:events.length,acceptedCount:accepted.length,quarantinedCount:events.length-accepted.length,exceedanceCount:recentExceedances,descriptiveMean:average},simulation:true});
 }
 return {asOf:now.toISOString(),period,since:since.toISOString(),rows,counts:{points:rows.length,attention:rows.filter(r=>r.alerts.length>0).length,missing:rows.filter(r=>['NO_DATA','MISSING_SAMPLE'].includes(r.freshness)).length,stale:rows.filter(r=>['STALE','OVERDUE_SAMPLE'].includes(r.freshness)).length,exceedances:rows.reduce((n,r)=>n+r.periodStats.exceedanceCount,0)},sources:[...sources],demo:true,simulation:true,productionAuthorised:false,limitations};
}
export async function readEquipment(tx:Tx,a:Scope){
 const monitored=await readMonitoring(tx,a,'24h'),devices=await tx.telemetryDevice.findMany({where:where(a),orderBy:{code:'asc'},take:101});
 if(devices.length>100)throw fail(413,'Demo device query limit exceeded');
 const rows=devices.map(d=>{
  const points=monitored.rows.filter(r=>r.deviceId===d.id),fresh=points.filter(p=>p.freshness==='FRESH');
  return {id:d.id,code:d.code,name:d.name,scope:d.scope,pointCount:points.length,freshPoints:fresh.length,status:!points.length||points.every(p=>!p.latest)?'NO_DATA':!fresh.length?'STALE_OR_UNKNOWN':points.some(p=>p.alerts.length)?'ATTENTION':'REPORTING_SIMULATED',alerts:[...new Set(points.flatMap(p=>p.alerts))],pointIds:points.map(p=>p.id),physicalOperatingState:'UNKNOWN',simulation:true,productionAuthorised:false};
 });
 return {asOf:monitored.asOf,rows,sources:[...new Set([...monitored.sources,...devices.map(d=>d.id)])],simulation:true,demo:true,productionAuthorised:false,limitations};
}
export function registerTelemetry(app:Express,db:PrismaClient,scope:(req:Request,res:Response,p:string)=>Scope){
 app.get(base+'/monitoring',async(req,res)=>{
  const a=scope(req,res,'telemetry:read'),{period}=z.object({period:periodSchema.default('24h')}).strict().parse(req.query);
  res.json(await db.$transaction(tx=>readMonitoring(tx,a,period),{isolationLevel:'RepeatableRead',timeout:30000}));
 });
 app.get(base+'/equipment',async(req,res)=>{
  const a=scope(req,res,'telemetry:read');res.json(await db.$transaction(tx=>readEquipment(tx,a),{isolationLevel:'RepeatableRead',timeout:30000}));
 });
 app.get(base+'/history',async(req,res)=>{
  const a=scope(req,res,'telemetry:read'),{pointId}=z.object({pointId:id}).strict().parse(req.query),w=where(a);
  if(!await db.monitoringPoint.findFirst({where:{...w,id:pointId}}))throw fail(404,'Monitoring point not found');
  res.json({rows:await db.telemetryEvent.findMany({where:{...w,pointId},orderBy:[{observedAt:'desc'},{id:'desc'}],take:50,select:{...eventProjection,raw:true,digest:true}}),limit:50,simulation:true});
 });
 app.post(base+'/events',async(req,res)=>{
  const a=scope(req,res,'telemetry:simulate'),d=eventSchema.parse(req.body),w=where(a),observedAt=new Date(d.observedAt),now=new Date();
  if(d.siteId!==a.siteId)throw fail(403,'Site mismatch');
  if(observedAt>now)throw fail(400,'Future observedAt is not accepted');
  const digest=hash(JSON.stringify(d));
  const result=await db.$transaction(async tx=>{
   const existing=await tx.telemetryEvent.findFirst({where:{...w,eventId:d.eventId}});
   if(existing){if(existing.digest!==digest)throw fail(409,'Event ID already exists with different payload');return {event:existing,replayed:true}}
   const p=await tx.monitoringPoint.findFirst({where:{...w,deviceId:d.deviceId,parameter:d.parameter,device:{simulation:true}}});
   if(!p)throw fail(404,'Simulated device or point not found');
   const cal=d.calibrationRef?await tx.telemetryCalibration.findFirst({where:{...w,id:d.calibrationRef,pointId:p.id},include:evidenceInclude}):null;
   const assessment=assessMeasurement({...d,observedAt},{unit:p.unit,minValue:p.minValue?.toString()??null,maxValue:p.maxValue?.toString()??null},cal?{validFrom:cal.validFrom,validUntil:cal.validUntil,evidenceAccepted:evidenceAccepted(cal)}:null);
   const recordId=randomUUID();
   const inserted=await tx.telemetryEvent.createMany({data:{id:recordId,...w,pointId:p.id,eventId:d.eventId,observedAt,receivedAt:now,value:d.value,unit:d.unit,quality:d.quality,calibrationRef:d.calibrationRef,assessment,ruleVersion:p.ruleVersion,digest,raw:d,actorId:a.userId,simulation:true},skipDuplicates:true});
   const event=await tx.telemetryEvent.findFirstOrThrow({where:{...w,eventId:d.eventId}});
   if(event.digest!==digest)throw fail(409,'Event ID already exists with different payload');
   if(inserted.count){
    await tx.auditEvent.create({data:{id:randomUUID(),...w,actorId:a.userId,traceId:res.locals.traceId,action:'TELEMETRY_SIMULATION_RECORDED',entityId:event.id}});
    await tx.outboxEvent.create({data:{id:randomUUID(),...w,type:'telemetry.simulated.recorded',payload:{id:event.id,assessment,simulation:true}}});
   }
   return {event,replayed:inserted.count===0};
  });
  res.status(result.replayed?200:201).json({id:result.event.id,eventId:result.event.eventId,assessment:result.event.assessment,replayed:result.replayed,simulation:true,productionAuthorised:false});
 });
}
