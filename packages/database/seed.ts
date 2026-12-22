import {PrismaClient} from '@prisma/client';
import {hashPassword} from './password.ts';
import {createHash} from 'node:crypto';
import {seedTelemetry} from './telemetry-seed.ts';
import {seedCommercial} from './commercial-seed.ts';
import {seedOperations} from './ops-seed.ts';
const db=new PrismaClient();
const password=process.env.DEMO_PASSWORD;
if(!password||password.length<14||password.startsWith('REPLACE'))throw new Error('Set DEMO_PASSWORD (14+ characters)');
const roles={
 maker:['permit:read','permit:write','rule:read','rule:write','evidence:read','evidence:write','project:read','project:write','ops:read','ops:write','safety:read','safety:write','finance:read','finance:write','report:read','report:write'],
 reviewer:['permit:read','permit:review','rule:read','rule:review','evidence:read','evidence:review','evidence:hold','audit:read','project:read','project:approve','ops:read','ops:review','safety:read','safety:review','finance:read','finance:review','report:read','report:review'],
 admin:['permit:read','rule:read','evidence:read','audit:read','membership:manage','project:read','ops:read','admin:guide','backup:tenant','finance:read','report:read'],
 auditor:['permit:read','rule:read','evidence:read','audit:read','project:read','ops:read','finance:read','report:read']
};
try{
 for(const [id,permissions] of Object.entries(roles))await db.role.upsert({where:{id},update:{permissions:[...permissions,'mcp:use','telemetry:read',...(id==='maker'?['telemetry:simulate']:[])]},create:{id,permissions:[...permissions,'mcp:use','telemetry:read',...(id==='maker'?['telemetry:simulate']:[])]}});
 for(const tenantId of ['ayush-demo','other-demo']){
  await db.tenant.upsert({where:{id:tenantId},update:{},create:{id:tenantId,name:tenantId==='ayush-demo'?'Ayush Envirotech — synthetic demo':'Isolation test tenant'}});
  const companyName='Synthetic demonstration',companyId='company-'+createHash('md5').update(companyName).digest('hex');
  const company=await db.company.upsert({where:{tenantId_name:{tenantId,name:companyName}},update:{},create:{tenantId,id:companyId,name:companyName}});
  for(const siteId of ['site-01','site-02'])await db.site.upsert({where:{tenantId_id:{tenantId,id:siteId}},update:{},create:{tenantId,id:siteId,name:siteId==='site-01'?'Demo facility':'Separate test facility',companyName,companyId:company.id}});
  for(const roleId of Object.keys(roles)){
   const userId=roleId,email=roleId+'@'+tenantId+'.invalid';
   await db.user.upsert({where:{email},update:{passwordHash:hashPassword(password)},create:{id:userId,tenantId,email,passwordHash:hashPassword(password)}});
   for(const siteId of roleId==='admin'?['site-01','site-02']:['site-01'])await db.membership.upsert({where:{tenantId_userId_siteId_roleId:{tenantId,userId,siteId,roleId}},update:{},create:{tenantId,userId,siteId,roleId}});
  }
  const siteId='site-01',eid=tenantId+'-evidence';
  await db.evidence.createMany({skipDuplicates:true,data:{id:eid,tenantId,siteId,sha256:createHash('sha256').update('synthetic placeholder').digest('hex'),objectKey:'demo-placeholder-not-uploaded',createdBy:'maker',retainUntil:new Date('2035-01-01')}});
  await db.permit.upsert({where:{id:tenantId+'-permit'},update:{},create:{id:tenantId+'-permit',tenantId,siteId,kind:'BMW',scope:'EXPANSION',status:'DRAFT',validFrom:new Date('2026-01-01'),validUntil:new Date('2027-12-31'),capacityKgHr:1000,createdBy:'maker',evidenceId:eid}});
  const projectId=tenantId+'-demo-expansion',workId=projectId+'-civil',equipmentId=projectId+'-equipment',budgetId=projectId+'-budget-v1',orderId=projectId+'-po';
  if(!await db.project.findUnique({where:{id:projectId}}))await db.$transaction(async tx=>{
   const w={tenantId,siteId,projectId};
   await tx.project.create({data:{id:projectId,tenantId,siteId,code:'DEMO-EXP',name:'Illustrative facility expansion',description:'Synthetic planning scenario; proposed capacity is not authorised.',proposedCapacity:1000,createdBy:'maker'}});
   await tx.workPackage.createMany({data:[{id:workId,...w,code:'1.0',name:'Civil works & utilities',owner:'Demo project coordinator',startAt:new Date('2026-12-01'),dueAt:new Date('2027-02-28'),progress:35},{id:equipmentId,...w,code:'2.0',name:'Treatment equipment installation',owner:'Demo engineering lead',startAt:new Date('2027-01-01'),dueAt:new Date('2027-04-30'),progress:0}]});
   await tx.projectBudget.create({data:{id:budgetId,...w,version:1,status:'APPROVED',createdBy:'maker',approvedBy:'reviewer',approvedAt:new Date()}});
   await tx.projectBudgetLine.createMany({data:[{id:budgetId+'-civil',...w,budgetId,workId,amount:'16000000.00'},{id:budgetId+'-equipment',...w,budgetId,workId:equipmentId,amount:'24000000.00'}]});
   await tx.projectOrder.create({data:{id:orderId,...w,workId,number:'DEMO-PO-001',vendor:'Illustrative civil contractor',amount:'5000000.00',createdBy:'maker'}});
   await tx.projectCost.create({data:{id:projectId+'-cost',...w,workId,orderId,reference:'DEMO-COST-001',amount:'2000000.00',createdBy:'maker'}});
   await tx.projectCondition.createMany({data:['TOR','EIA','HEARING','EC','CTE','CTO','BMW'].map(kind=>({id:projectId+'-'+kind,...w,kind,description:'Confirm applicability, obtain actual documentation and review '+kind,owner:'Demo EHS coordinator',dueAt:new Date('2027-02-28'),scope:'EXPANSION',createdBy:'maker'}))});
  });

  await seedOperations(db,tenantId,siteId);
  await seedCommercial(db,tenantId,siteId);
  await seedTelemetry(db,tenantId,siteId);
 }
 // Deployment administrator is separate from every business tenant and disabled by default.
 if(process.env.DEVOPS_ADMIN_ENABLED==='true'){
  const email=(process.env.DEVOPS_ADMIN_EMAIL??'').toLowerCase(),devopsPassword=process.env.DEVOPS_ADMIN_PASSWORD;
  if(!/^[^\s@]+@[^\s@]+\.invalid$/.test(email)||!devopsPassword||devopsPassword.length<18||devopsPassword===password||devopsPassword.startsWith('REPLACE'))throw Error('Set a separate synthetic DEVOPS_ADMIN_EMAIL (.invalid) and unique 18+ character DEVOPS_ADMIN_PASSWORD');
  const tenantId='platform-demo',userId='devops',siteId='platform-site',companyId='platform-company';
  await db.role.upsert({where:{id:'devops'},create:{id:'devops',permissions:['admin:guide','backup:full']},update:{permissions:['admin:guide','backup:full']}});
  await db.tenant.upsert({where:{id:tenantId},create:{id:tenantId,name:'Deployment administration (demo)'},update:{}});
  await db.company.upsert({where:{tenantId_id:{tenantId,id:companyId}},create:{id:companyId,tenantId,name:'Ratxen deployment demo'},update:{}});
  await db.site.upsert({where:{tenantId_id:{tenantId,id:siteId}},create:{id:siteId,tenantId,companyId,companyName:'Ratxen deployment demo',name:'Platform administration'},update:{}});
  const byEmail=await db.user.findUnique({where:{email}});if(byEmail&&(byEmail.tenantId!==tenantId||byEmail.id!==userId))throw Error('DevOps email already belongs to another user');
  await db.user.upsert({where:{tenantId_id:{tenantId,id:userId}},create:{id:userId,tenantId,email,passwordHash:hashPassword(devopsPassword)},update:{email,passwordHash:hashPassword(devopsPassword),active:true}});
  await db.membership.upsert({where:{tenantId_userId_siteId_roleId:{tenantId,userId,siteId,roleId:'devops'}},create:{tenantId,userId,siteId,roleId:'devops'},update:{}});
 }
}finally{await db.$disconnect()}
