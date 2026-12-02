import {readBoundedJson} from '../../../shared/security/request-body.mjs';
import {prisma} from '../../../lib/db';
import {session,originOK} from '../../../lib/guard';
import {consumeRate} from '../../../lib/security-rate';
import {POLICY_VERSION,canRequestConsent,consentExpiry,canAcceptConsent,canRevokeConsent,activeConsent} from '../../../shared/security/consent.mjs';
import {tashkentDate} from '../../../shared/dates.mjs';
import {Prisma} from '@prisma/client';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
type Tx=Prisma.TransactionClient;
const audit=(tx:Tx,actorId:string,action:string,resourceId:string)=>tx.securityAudit.create({data:{actorId,action,resourceId,outcome:'SUCCESS'}});
const clean=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=128;
export async function GET(req:Request){
 const s=await session(req);if(!s)return reply({error:'Unauthorized'},401);
 if(!(await consumeRate('security-read',s.user.id,120)))return reply({error:'Rate limited'},429);
 const userId=s.user.id,now=new Date();
 const url=new URL(req.url);
 if(url.searchParams.get('view')==='shared'){
  const id=url.searchParams.get('subject'),scope=url.searchParams.get('scope');
  if(!clean(id)||!clean(scope)||['student.notification.read','student.help.read'].includes(scope)||id===userId)return reply({error:'Not found'},404);
  return await prisma.$transaction(async tx=>{
   const [subject,recipient,g]=await Promise.all([
    tx.demoIdentity.findUnique({where:{userId:id}}),
    tx.demoIdentity.findUnique({where:{userId}}),
    tx.consentGrant.findFirst({where:{subjectId:id,recipientId:userId,scope},orderBy:{revision:'desc'}})
   ]);
   const time=new Date();
   if(!canRequestConsent(subject,recipient,scope,time)||!activeConsent(g,id,userId,scope,time))return reply({error:'Not found'},404);
   // Explicitly synthetic fixture only: do not query the subject's workspace or transactions.
   const fixture=scope==='student.risk.read'?{risk:'ATTENTION',reason:'DEMO_BUDGET_PRESSURE'}:{balanceMinor:'175000000',dailyLimitMinor:'2500000'};
   await audit(tx,userId,'SYNTHETIC_CONSENT_READ',g!.id);
   return reply({simulated:true,scope,fixture});
  });
 }
 if(url.searchParams.get('view')==='export'){
  // Minimal own security-data export, not a full regulatory data portability export.
  const [user,identity,grants,events,memberships]=await Promise.all([
   prisma.user.findUnique({where:{id:userId},select:{id:true,name:true,email:true,createdAt:true,twoFactorEnabled:true}}),
   prisma.demoIdentity.findUnique({where:{userId}}),
   prisma.consentGrant.findMany({where:{OR:[{subjectId:userId},{recipientId:userId}]},orderBy:{requestedAt:'desc'},take:100}),
   prisma.securityAudit.findMany({where:{actorId:userId},orderBy:{createdAt:'desc'},take:100}),
   prisma.membership.findMany({where:{userId},select:{workspaceId:true,role:true},take:100})
  ]);
  await prisma.securityAudit.create({data:{actorId:userId,action:'SECURITY_EXPORT',resourceId:userId,outcome:'SUCCESS'}});
  return reply({simulated:true,kind:'security-summary',limitPerCollection:100,user,identity,grants,events,memberships});
 }
 const [identity,grants,sessions,events]=await Promise.all([
 prisma.demoIdentity.findUnique({where:{userId}}),
 prisma.consentGrant.findMany({where:{OR:[{subjectId:userId},{recipientId:userId}]},orderBy:{requestedAt:'desc'},take:100}),
 prisma.session.findMany({where:{userId,expiresAt:{gt:now}},select:{id:true,createdAt:true,expiresAt:true},take:100}),
 prisma.securityAudit.findMany({where:{actorId:userId},orderBy:{createdAt:'desc'},take:100})
 ]);
 return reply({userId,identity,grants:grants.map(g=>({...g,effectiveActive:activeConsent(g,g.subjectId,g.recipientId,g.scope,now)})),sessions:sessions.map(x=>({...x,current:x.id===s.session.id})),events,twoFactorEnabled:!!s.user.twoFactorEnabled,simulated:true});
}
export async function POST(req:Request){
 const s=await session(req);if(!s)return reply({error:'Unauthorized'},401);
 if(!originOK(req))return reply({error:'Forbidden'},403);
 if(!(await consumeRate('security-write',s.user.id,30)))return reply({error:'Rate limited'},429);
 const parsed=await readBoundedJson(req);if(!parsed.ok)return reply({error:'Invalid request body'},parsed.status);const b=parsed.body;
 const actor=s.user.id,now=new Date();
 try{
 if(b.action==='simulateIdentity'){
  if(!['STUDENT','SUPPORTER'].includes(b.role)||!['ONEID','MYID'].includes(b.provider))return reply({error:'Invalid fixture'},400);
  const year=Number(tashkentDate(now).slice(0,4))-(b.role==='STUDENT'?20:40);
  const identity=await prisma.$transaction(async tx=>{const x=await tx.demoIdentity.create({data:{userId:actor,role:b.role,provider:b.provider,birthDate:year+'-01-01',status:'SIMULATED'}});await audit(tx,actor,'IDENTITY_SIMULATED',actor);return x});
  return reply(identity,201);
 }
 if(b.action==='requestConsent'){
  if(!clean(b.recipientId)||typeof b.scope!=='string'||b.recipientId===actor)return reply({error:'Invalid request'},400);
  return await prisma.$transaction(async tx=>{
   const [subject,recipient]=await Promise.all([tx.demoIdentity.findUnique({where:{userId:actor}}),tx.demoIdentity.findUnique({where:{userId:b.recipientId}})]);
   if(!canRequestConsent(subject,recipient,b.scope,now)||!subject)return reply({error:'Consent not available'},403);
   const previous=await tx.consentGrant.findFirst({where:{subjectId:actor,recipientId:b.recipientId,scope:b.scope},orderBy:{revision:'desc'}});
   if(previous&&['PENDING','ACTIVE'].includes(previous.status)&&previous.expiresAt>now)return reply({error:'Existing request or active grant'},409);
   const expiresAt=consentExpiry(subject.birthDate,now);
   const g=await tx.consentGrant.create({data:{subjectId:actor,recipientId:b.recipientId,scope:b.scope,revision:(previous?.revision??0)+1,policyVersion:POLICY_VERSION,status:'PENDING',expiresAt}});
   await audit(tx,actor,'CONSENT_REQUESTED',g.id);return reply(g,201);
  });
 }
 if(b.action==='acceptConsent'||b.action==='revokeConsent'){
  if(!clean(b.id))return reply({error:'Invalid request'},400);
  return await prisma.$transaction(async tx=>{
   const g=await tx.consentGrant.findUnique({where:{id:b.id}});
   if(!g||(g.subjectId!==actor&&g.recipientId!==actor))return reply({error:'Not found'},404);
   const accept=b.action==='acceptConsent';
   if(!(accept?canAcceptConsent(g,actor,now):canRevokeConsent(g,actor)))return reply({error:'Invalid transition'},409);
   if(accept){
    const [subject,recipient,latest]=await Promise.all([tx.demoIdentity.findUnique({where:{userId:g.subjectId}}),tx.demoIdentity.findUnique({where:{userId:g.recipientId}}),tx.consentGrant.findFirst({where:{subjectId:g.subjectId,recipientId:g.recipientId,scope:g.scope},orderBy:{revision:'desc'}})]);
    if(latest?.id!==g.id||!canRequestConsent(subject,recipient,g.scope,new Date()))return reply({error:'Consent unavailable'},409);
   }
   const changed=await tx.consentGrant.updateMany({where:{id:g.id,status:g.status,...(accept?{recipientId:actor,expiresAt:{gt:new Date()}}:{})},data:accept?{status:'ACTIVE',acceptedAt:now}:{status:'REVOKED',revokedAt:now}});
   if(changed.count!==1)return reply({error:'State changed'},409);
   await audit(tx,actor,accept?'CONSENT_ACCEPTED':'CONSENT_REVOKED',g.id);return reply({ok:true});
  });
 }
 if(b.action==='revokeSession'){
  if(!clean(b.id)||b.id===s.session.id)return reply({error:'Use sign out for current session'},400);
  return await prisma.$transaction(async tx=>{
   const removed=await tx.session.deleteMany({where:{id:b.id,userId:actor}});
   if(!removed.count)return reply({error:'Not found'},404);
   await audit(tx,actor,'SESSION_REVOKED',b.id);return reply({ok:true});
  });
 }
 return reply({error:'Invalid action'},400);
 }catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002')return reply({error:'Conflicting request; reload before retry'},409);throw e}
}
