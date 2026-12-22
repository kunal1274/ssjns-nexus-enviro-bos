// Local operator only. Run against a verified recovery DB, never the live DB.
import {PrismaClient} from '@prisma/client';
import {hashPassword} from '../packages/database/password.ts';
import {randomUUID} from 'node:crypto';
const url=process.env.RECOVERY_DATABASE_URL,email=process.env.RECOVERY_USER_EMAIL?.toLowerCase(),tenantId=process.env.RECOVERY_TENANT_ID,password=process.env.RECOVERY_USER_PASSWORD;
if(!url||!email||!tenantId||tenantId==='platform-demo'||!password||password.length<18||password.startsWith('REPLACE'))throw Error('Set recovery URL, tenant, user email and unique 18+ character recovery password');
const u=new URL(url),source=new URL(process.env.DATABASE_URL??'');
if(u.host!==source.host||u.search||u.hash||u.pathname===source.pathname||!/^\/enviro_recovery_[a-z0-9_]{1,38}$/.test(u.pathname))throw Error('Isolated recovery database only');
const db=new PrismaClient({datasourceUrl:url});
try{
 const [where]=await db.$queryRaw<{name:string}[]>`SELECT current_database() AS name`;if(!/^enviro_recovery_[a-z0-9_]{1,38}$/.test(where.name))throw Error('Not a recovery database');
 const user=await db.user.findFirst({where:{email,tenantId},include:{memberships:true}});if(!user||!user.memberships.length||user.memberships.some(m=>m.roleId==='devops'))throw Error('Existing recovered tenant account required');
 await db.$transaction(async tx=>{
  await tx.user.update({where:{tenantId_id:{tenantId,id:user.id}},data:{active:true,passwordHash:hashPassword(password)}});
  await tx.auditEvent.create({data:{id:randomUUID(),tenantId,siteId:user.memberships[0].siteId,actorId:'local-recovery-operator',action:'RECOVERY_ACCOUNT_REPROVISIONED',entityId:user.id,traceId:randomUUID()}});
 });
 console.log('Account reprovisioned in isolated recovery database only.');
}finally{await db.$disconnect()}
