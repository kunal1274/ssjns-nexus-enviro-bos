import {PrismaClient} from '@prisma/client';
import {hashPassword} from './password.ts';
import {createHash} from 'node:crypto';
const db=new PrismaClient();
const password=process.env.DEMO_PASSWORD;
if(!password||password.length<14||password.startsWith('REPLACE'))throw new Error('Set DEMO_PASSWORD (14+ characters)');
const roles={
 maker:['permit:read','permit:write','rule:read','rule:write','evidence:read','evidence:write'],
 reviewer:['permit:read','permit:review','rule:read','rule:review','evidence:read','evidence:review','evidence:hold','audit:read'],
 admin:['permit:read','rule:read','evidence:read','audit:read','membership:manage'],
 auditor:['permit:read','rule:read','evidence:read','audit:read']
};
try{
 for(const [id,permissions] of Object.entries(roles))await db.role.upsert({where:{id},update:{permissions},create:{id,permissions}});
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
 }
}finally{await db.$disconnect()}
