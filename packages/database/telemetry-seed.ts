import {PrismaClient} from '@prisma/client';
import {createHash} from 'node:crypto';
import {assessMeasurement} from '../domain/telemetry.ts';
export async function seedTelemetry(db:PrismaClient,tenantId:string,siteId:string){
 const w={tenantId,siteId},prefix=tenantId+'-g06-',now=new Date(),before=(minutes:number)=>new Date(now.getTime()-minutes*60000);
 if(await db.telemetryDevice.findUnique({where:{id:prefix+'stack'}}))return;
 await db.$transaction(async tx=>{
  for(const [key,name,scope] of [['stack','Illustrative stack monitor','EXISTING'],['etp','Illustrative effluent monitor','EXISTING'],['ambient','Illustrative ambient monitor','EXISTING'],['plant','Illustrative equipment gateway','EXISTING'],['expansion','Proposed expansion gateway','EXPANSION']]){
   await tx.telemetryDevice.create({data:{id:prefix+key,...w,code:'SIM-'+key.toUpperCase(),name,scope,simulation:true}});
  }
  // Arbitrary educational ranges, NOT CPCB/SPCB or permit thresholds. No real plant readings.
  for(const p of [
   {key:'stack-index',dev:'stack',parameter:'DEMO_STACK_INDEX',label:'Stack sample index',unit:'demo-index',min:'0',max:'80',fresh:60,type:'SENSOR',value:'92',age:5,expired:false},
   {key:'stack-temp',dev:'stack',parameter:'DEMO_TEMP',label:'Temperature signal',unit:'°C',min:'10',max:'70',fresh:60,type:'SENSOR',value:'42',age:7,expired:false},
   {key:'etp-ph',dev:'etp',parameter:'DEMO_PH',label:'Effluent pH sample',unit:'pH',min:'6',max:'9',fresh:1440,type:'LAB_SAMPLE',value:null,age:0,expired:false},
   {key:'etp-flow',dev:'etp',parameter:'DEMO_FLOW',label:'Effluent flow signal',unit:'m3/h',min:'0',max:'50',fresh:60,type:'SENSOR',value:'18',age:3,expired:true},
   {key:'ambient-index',dev:'ambient',parameter:'DEMO_AMBIENT_INDEX',label:'Ambient sample index',unit:'demo-index',min:'0',max:'70',fresh:60,type:'LAB_SAMPLE',value:'40',age:1560,expired:false},
   {key:'plant-heartbeat',dev:'plant',parameter:'DEMO_HEARTBEAT',label:'Gateway heartbeat',unit:'signal',min:'1',max:'1',fresh:30,type:'HEARTBEAT',value:'1',age:90,expired:false},
   {key:'expansion-heartbeat',dev:'expansion',parameter:'DEMO_HEARTBEAT',label:'Proposed gateway heartbeat',unit:'signal',min:'1',max:'1',fresh:30,type:'HEARTBEAT',value:null,age:0,expired:false},
  ]){
   const id=prefix+p.key,calibrationRef=id+'-cal',validFrom=before(10080),validUntil=p.expired?before(60):new Date(now.getTime()+30*86400000);
   await tx.monitoringPoint.create({data:{id,...w,deviceId:prefix+p.dev,parameter:p.parameter,label:p.label,sourceType:p.type,unit:p.unit,minValue:p.min,maxValue:p.max,freshnessMinutes:p.fresh,ruleVersion:'SIM-RANGE-01'}});
   await tx.telemetryCalibration.create({data:{id:calibrationRef,...w,pointId:id,validFrom,validUntil,evidenceId:tenantId+'-ops-evidence'}});
   if(p.value!==null){
    const observedAt=before(p.age),eventId='FIXTURE-'+p.key,raw={eventId,deviceId:prefix+p.dev,siteId,parameter:p.parameter,value:p.value,unit:p.unit,quality:'GOOD',calibrationRef,observedAt:observedAt.toISOString(),simulation:true};
    const assessment=assessMeasurement({...raw,observedAt},{unit:p.unit,minValue:p.min,maxValue:p.max},{validFrom,validUntil,evidenceAccepted:true});
    await tx.telemetryEvent.create({data:{id:id+'-sample',...w,pointId:id,eventId,observedAt,value:p.value,unit:p.unit,quality:'GOOD',calibrationRef,assessment,ruleVersion:'SIM-RANGE-01',digest:createHash('sha256').update(JSON.stringify(raw)).digest('hex'),raw,actorId:'maker',simulation:true}});
   }
  }
 });
}
