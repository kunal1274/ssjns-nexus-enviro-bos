import {PrismaClient} from '@prisma/client';
import {createHash} from 'node:crypto';
import {taxonomyVersion} from '../domain/operations.ts';
// Repeat-safe historical demonstration, independent from current G03 sample journeys.
export async function seedCommercial(db:PrismaClient,tenantId:string,siteId:string){
 const scope={tenantId,siteId},prefix=tenantId+'-g04-',year=new Date().getUTCFullYear()-1;
 if(await db.opsCustomer.findUnique({where:{id:prefix+'customer'}}))return;
 const started=new Date(Date.UTC(year,0,1)),ended=new Date(Date.UTC(year,11,31,23,59,59,999)),collectedAt=new Date(Date.UTC(year,5,10,9)),evidenceId=prefix+'coverage';
 const content='G04-COVERAGE:'+year+':OPERATIONAL_DATASET_ONLY — Synthetic historical fixture coverage only; not a regulator report or actual customer evidence.';
 await db.$transaction(async tx=>{
  await tx.evidence.create({data:{...scope,id:evidenceId,sha256:createHash('sha256').update(content).digest('hex'),objectKey:'db-demo:'+evidenceId,createdBy:'maker',retainUntil:new Date('2035-01-01')}});
  await tx.evidencePayload.create({data:{...scope,evidenceId,content}});
  await tx.evidenceReview.create({data:{...scope,evidenceId,reviewerId:'reviewer',outcome:'ACCEPTED',reason:'Synthetic historical dataset only'}});
  await tx.opsCustomer.create({data:{...scope,id:prefix+'customer',code:'DEMO-HCF-G04',name:'Illustrative historical clinic',serviceZone:'DEMO-ZONE-A',contactRef:'Fictional demo coordinator'}});
  for(const [key,method,rate] of [['kg','PER_KG','25.00'],['visit','PER_COLLECTION','180.00'],['monthly','FIXED_MONTHLY','1200.00']] as const){
   const contractId=prefix+key,collectionId=prefix+'collection-'+key,wasteId=prefix+'waste-'+key;
   await tx.opsContract.create({data:{...scope,id:contractId,customerId:prefix+'customer',reference:'DEMO-G04-'+key.toUpperCase(),starts:started,ends:ended,chargingMethod:method,demoRate:rate,categories:['DEMO_BLUE']}});
   await tx.opsCollection.create({data:{...scope,id:collectionId,contractId,tripId:tenantId+'-ops-trip',reference:'DEMO-G04-COL-'+key.toUpperCase(),dueAt:collectedAt,status:'COLLECTED',createdBy:'maker'}});
   await tx.opsWaste.create({data:{...scope,id:wasteId,collectionId,barcode:'DEMO-G04-'+key.toUpperCase()+'-001',barcodeSource:'LOCAL_DEMO',category:'DEMO_BLUE',taxonomyVersion,generatedAt:new Date(collectedAt.getTime()-3600000),collectedAt,collectedKg:'8.000',createdBy:'maker'}});
   for(const [kind,weight,residue,offset] of [['COLLECTED','8.000',null,0],['RECEIPT','8.000',null,1000],['TREATMENT','8.000','2.000',2000],['DISPOSAL','2.000',null,3000]] as const){
    await tx.opsWasteEvent.create({data:{...scope,id:wasteId+'-'+kind.toLowerCase(),wasteId,kind,weight,residue,createdBy:'maker',createdAt:new Date(collectedAt.getTime()+offset),evidenceId:['TREATMENT','DISPOSAL'].includes(kind)?evidenceId:null,recipientId:kind==='DISPOSAL'?tenantId+'-ops-recipient':null,data:{demoOnly:true,fixture:'G04 historical operational dataset',reference:'DEMO-'+kind}}});
   }
  }
 });
}
