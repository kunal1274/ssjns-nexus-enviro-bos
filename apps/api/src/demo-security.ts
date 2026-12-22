import type {Request,Response,NextFunction} from 'express';
import {createHmac,randomUUID} from 'node:crypto';
import jwt from 'jsonwebtoken';
import {z} from 'zod';

// Single-process, deliberately local demo session registry. No persistent bearer credentials in backups.
type Identity={id:string;tenantId:string;passwordHash:string;active:boolean;email:string};
type Session={id:string;tenantId:string;userId:string;credentialTag:string;expiresAt:number};
const TTL=15*60,MAX_SESSIONS=5000;
const fail=(status:number,message:string)=>Object.assign(Error(message),{status});
const validClaims=z.object({sub:z.string(),tenantId:z.string(),jti:z.uuid(),iat:z.number(),exp:z.number(),iss:z.literal('enviro-demo'),aud:z.literal('enviro-api')}).strict();
export function createDemoSessions(secret:string){
 const sessions=new Map<string,Session>();
 const tag=(u:Identity)=>createHmac('sha256',secret).update(u.passwordHash).digest('hex');
 const enabled=(u:Identity)=>u.active&&(u.tenantId!=='platform-demo'||(u.id==='devops'&&process.env.DEVOPS_ADMIN_ENABLED==='true'&&!!process.env.DEVOPS_ADMIN_EMAIL&&u.email===process.env.DEVOPS_ADMIN_EMAIL.toLowerCase()));
 function cleanup(){const now=Date.now();for(const [id,s] of sessions)if(s.expiresAt<=now)sessions.delete(id)}
 function issue(u:Identity){
  if(!enabled(u))throw fail(401,'Invalid credentials');
  cleanup();if(sessions.size>=MAX_SESSIONS)throw fail(503,'Local demo session capacity reached');
  const id=randomUUID(),expiresAt=Date.now()+TTL*1000;
  const token=jwt.sign({tenantId:u.tenantId,sub:u.id},secret,{algorithm:'HS256',issuer:'enviro-demo',audience:'enviro-api',jwtid:id,expiresIn:TTL});
  sessions.set(id,{id,tenantId:u.tenantId,userId:u.id,credentialTag:tag(u),expiresAt});
  return {token,expiresIn:TTL};
 }
 function authenticate(raw:string|undefined){
  if(!raw?.startsWith('Bearer ')||raw.length>4096)throw fail(401,'Authentication required');
  let claims:z.infer<typeof validClaims>;
  try{claims=validClaims.parse(jwt.verify(raw.slice(7),secret,{algorithms:['HS256'],issuer:'enviro-demo',audience:'enviro-api'}))}catch{throw fail(401,'Invalid or expired session')}
  const session=sessions.get(claims.jti);
  if(!session||session.expiresAt<=Date.now()||session.tenantId!==claims.tenantId||session.userId!==claims.sub){if(session&&session.expiresAt<=Date.now())sessions.delete(session.id);throw fail(401,'Invalid or expired session')}
  return session;
 }
 function verifyIdentity(s:Session,u:Identity|null){
  if(!u||!enabled(u)||s.credentialTag!==tag(u)){sessions.delete(s.id);throw fail(401,'Inactive or changed session')}
 }
 function revoke(s:Session){sessions.delete(s.id)}
 return {issue,authenticate,verifyIdentity,revoke,enabled};
}
export function localRequestGuard(port:number){
 const hosts=new Set(['localhost','127.0.0.1','[::1]','api'].map(x=>x+':'+port).concat(['localhost:5173','127.0.0.1:5173','[::1]:5173']));
 const origins=new Set(['http://localhost','http://127.0.0.1','http://[::1]'].flatMap(x=>[x+':'+port,x+':5173']));
 return (req:Request,res:Response,next:NextFunction)=>{
  const host=req.get('host')?.toLowerCase()??'',origin=req.get('origin');
  if(!hosts.has(host)||(origin&&!origins.has(origin))){res.status(403).json({error:'Local demo host or origin denied',traceId:res.locals.traceId});return}
  next();
 };
}
