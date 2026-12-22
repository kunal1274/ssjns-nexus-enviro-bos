import {PrismaClient} from '@prisma/client';
import {createHash} from 'node:crypto';
import {taxonomyVersion} from '../domain/operations.ts';
export async function seedOperations(db:PrismaClient,tenantId:string,siteId:string){
 const scope={tenantId,siteId},prefix=tenantId+'-ops-',now=new Date(),before=new Date(now.getTime()-3600000),future=new Date(now.getTime()+180*86400000);
 if(await db.opsCustomer.findUnique({where:{id:prefix+'customer'}}))return;
 await db.$transaction(async tx=>{
  const evidenceId=prefix+'evidence',content='Synthetic L0 fixture only: reviewed demo label, receipt, quality and closure evidence. Not an actual permit, measurement or notification.';
  await tx.evidence.create({data:{id:evidenceId,...scope,sha256:createHash('sha256').update(content).digest('hex'),objectKey:'db-demo:'+evidenceId,createdBy:'maker',retainUntil:new Date('2035-01-01')}});
  await tx.evidencePayload.create({data:{evidenceId,...scope,content}});
  await tx.evidenceReview.create({data:{evidenceId,...scope,reviewerId:'reviewer',outcome:'ACCEPTED',reason:'Synthetic fixture review only'}});
  await tx.opsCustomer.create({data:{id:prefix+'customer',...scope,code:'DEMO-HCF-01',name:'Illustrative City Clinic',serviceZone:'DEMO-ZONE-A',contactRef:'Synthetic coordinator — no personal details'}});
  await tx.opsContract.create({data:{id:prefix+'contract',...scope,customerId:prefix+'customer',reference:'DEMO-CONTRACT-01',starts:new Date(now.getTime()-30*86400000),ends:future,chargingMethod:'PER_KG',demoRate:'25.00',categories:['DEMO_YELLOW','DEMO_RED','DEMO_WHITE','DEMO_BLUE']}});
  await tx.opsTrip.create({data:{id:prefix+'trip',...scope,reference:'DEMO-TRIP-01',vehicleRef:'SIM-VEHICLE-A',driverRef:'SIM-DRIVER-A',serviceZone:'DEMO-ZONE-A',gpsLat:0,gpsLon:0,labelEvidenceId:evidenceId}});
  await tx.opsTrip.create({data:{id:prefix+'trip-unknown',...scope,reference:'DEMO-TRIP-02',vehicleRef:'SIM-VEHICLE-B',driverRef:'SIM-DRIVER-B',serviceZone:'DEMO-ZONE-A',labelEvidenceId:evidenceId}});
  await tx.opsRecipient.createMany({data:[{id:prefix+'recipient',...scope,name:'Synthetic residual recipient — current',scope:'DEMO_RESIDUE',validUntil:future,evidenceId},{id:prefix+'expired',...scope,name:'Synthetic residual recipient — expired',scope:'DEMO_RESIDUE',validUntil:before,evidenceId}]});
  await tx.opsWorkerCheck.create({data:{id:prefix+'worker',...scope,workerRef:'DEMO-WORKER-01',trainingUntil:future,ppeReady:true,healthFitness:'DEMO_READY',vaccinationStatus:'DEMO_RECORDED',createdBy:'maker'}});
  for(const [suffix,barcode,category,collected,received,residue,closed] of [
   ['routine','DEMO-ROUTINE-001','DEMO_YELLOW','10.000',null,null,false],
   ['variance','DEMO-VARIANCE-001','DEMO_RED','12.000','11.500',null,false],
   ['complete','DEMO-COMPLETE-001','DEMO_BLUE','8.000','8.000','2.000',true]
  ] as const){
   const collectionId=prefix+'collection-'+suffix,wasteId=prefix+'waste-'+suffix;
   await tx.opsCollection.create({data:{id:collectionId,...scope,contractId:prefix+'contract',tripId:prefix+(suffix==='variance'?'trip-unknown':'trip'),reference:'DEMO-COL-'+suffix.toUpperCase(),dueAt:before,status:'COLLECTED',createdBy:'maker'}});
   await tx.opsWaste.create({data:{id:wasteId,...scope,collectionId,barcode,barcodeSource:'LOCAL_DEMO',category,taxonomyVersion,generatedAt:before,collectedAt:before,collectedKg:collected,createdBy:'maker'}});
   await tx.opsWasteEvent.create({data:{id:wasteId+'-collected',...scope,wasteId,kind:'COLLECTED',weight:collected,data:{demo:true,taxonomyVersion},createdBy:'maker',createdAt:before}});
   if(received)await tx.opsWasteEvent.create({data:{id:wasteId+'-receipt',...scope,wasteId,kind:'RECEIPT',weight:received,data:{reference:'DEMO-RECEIPT-'+suffix,varianceKg:suffix==='variance'?'-0.500':'0.000'},createdBy:'maker',createdAt:new Date(before.getTime()+1000)}});
   if(closed&&residue&&received){
    await tx.opsWasteEvent.create({data:{id:wasteId+'-treatment',...scope,wasteId,kind:'TREATMENT',weight:received,residue,evidenceId,data:{method:'SIM_D',equipmentRef:'SIM-EQUIPMENT',workerRef:'DEMO-WORKER-01',procedureVersion:'SIM-01',measurementRef:'SIM-QA',testOutcome:'DEMO_ACCEPTED',demoOnly:true},createdBy:'maker',createdAt:new Date(before.getTime()+2000)}});
    await tx.opsWasteEvent.create({data:{id:wasteId+'-disposal',...scope,wasteId,kind:'DISPOSAL',weight:residue,recipientId:prefix+'recipient',evidenceId,data:{acknowledgement:'SIM-ACK-01',demoOnly:true},createdBy:'maker',createdAt:new Date(before.getTime()+3000)}});
   }
  }
  await tx.opsCollection.create({data:{id:prefix+'collection-missed',...scope,contractId:prefix+'contract',tripId:prefix+'trip',reference:'DEMO-COL-MISSED',dueAt:before,status:'SCHEDULED',createdBy:'maker'}});
  await tx.opsSafetyCase.create({data:{id:prefix+'incident',...scope,reference:'DEMO-INC-001',kind:'INCIDENT',severity:'MAJOR',description:'Synthetic incident scenario for notification and corrective-action workflow only.',owner:'Demo EHS coordinator',occurredAt:before,notificationDueAt:new Date(before.getTime()+86400000),dueAt:new Date(now.getTime()+3*86400000),createdBy:'maker'}});
  await tx.opsSafetyCase.create({data:{id:prefix+'inspection',...scope,reference:'DEMO-INSP-001',kind:'INSPECTION',severity:'NORMAL',description:'Synthetic inspection observation — verify training record and corrective action.',owner:'Demo safety coordinator',occurredAt:before,dueAt:new Date(now.getTime()+3*86400000),createdBy:'maker'}});
 });
}
