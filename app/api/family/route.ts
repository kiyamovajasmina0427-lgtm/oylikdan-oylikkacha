import {readBoundedJson} from '../../../shared/security/request-body.mjs';
import {financialWritesAllowed} from '../../../shared/environment.mjs';
import {randomBytes,createHash} from 'node:crypto';
import {prisma} from '../../../lib/db';
import {session,originOK,fail,domainRate} from '../../../lib/guard';
import {canInvite} from '../../../shared/security/workspace-policy.mjs';
const hash=(x:string)=>createHash('sha256').update(x).digest('hex');
const clean=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=128;
const reply=(body:unknown)=>Response.json(body,{headers:{'Cache-Control':'no-store'}});
export async function POST(req:Request){
 const s=await session(req);if(!s)return fail('Unauthorized',401);
 if(!financialWritesAllowed(process.env))return fail('Read-only cabinet',403);
 if(!originOK(req))return fail('Forbidden',403);
 if(!await domainRate(s.user.id,'family-write',10))return fail('Rate limited',429);
 const parsed=await readBoundedJson(req);if(!parsed.ok)return fail('Invalid request body',parsed.status);const b=parsed.body;
 if(b.action==='invite'){
  if(!clean(b.workspace))return fail('Invalid request',400);
  const id=b.workspace,token=randomBytes(24).toString('hex');
  return prisma.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM "Workspace" WHERE id=${id} FOR UPDATE`;
   const m=await tx.membership.findUnique({where:{userId_workspaceId:{userId:s.user.id,workspaceId:id}},include:{workspace:true}});
   if(!m||!canInvite(m.role,m.workspace.type))return fail('Not found',404);
   if(await tx.membership.count({where:{workspaceId:id}})>=50)return fail('Family capacity exceeded',409);
   if(await tx.familyInvite.count({where:{workspaceId:id,usedAt:null,expiresAt:{gt:new Date()}}})>=20)return fail('Invitation capacity exceeded',409);
   await tx.familyInvite.create({data:{workspaceId:id,tokenHash:hash(token),expiresAt:new Date(Date.now()+86400000)}});
   await tx.securityAudit.create({data:{actorId:s.user.id,action:'FAMILY_INVITED',resourceId:id,outcome:'SUCCESS'}});
   return reply({token,expiresHours:24});
  });
 }
 if(b.action==='accept'){
  if(typeof b.token!=='string'||!/^[a-f0-9]{48}$/.test(b.token))return fail('Invalid invitation',400);
  const tokenHash=hash(b.token);
  return prisma.$transaction(async tx=>{
   const invite=await tx.familyInvite.findUnique({where:{tokenHash},include:{workspace:true}});
   if(!invite||invite.usedAt||invite.expiresAt<=new Date()||invite.workspace.type!=='FAMILY')return fail('Invitation expired or used',400);
   const id=invite.workspaceId;
   await tx.$queryRaw`SELECT id FROM "Workspace" WHERE id=${id} FOR UPDATE`;
   if(await tx.membership.findUnique({where:{userId_workspaceId:{userId:s.user.id,workspaceId:id}}}))return fail('Already a member',409);
   if(await tx.membership.count({where:{workspaceId:id}})>=50)return fail('Family capacity exceeded',409);
   if(await tx.membership.count({where:{userId:s.user.id}})>=100)return fail('Workspace demo capacity exceeded',409);
   const used=await tx.familyInvite.updateMany({where:{id:invite.id,usedAt:null,expiresAt:{gt:new Date()}},data:{usedAt:new Date()}});
   if(!used.count)return fail('Invitation expired or used',400);
   await tx.membership.create({data:{userId:s.user.id,workspaceId:id,role:'MEMBER'}});
   await tx.securityAudit.create({data:{actorId:s.user.id,action:'FAMILY_JOINED',resourceId:id,outcome:'SUCCESS'}});
   return reply({ok:true,workspaceId:id});
  });
 }
 if(b.action==='leave'||b.action==='revokeMember'){
  if(!clean(b.workspace)||(b.action==='revokeMember'&&!clean(b.userId)))return fail('Invalid request',400);
  const id=b.workspace,target=b.action==='leave'?s.user.id:b.userId;
  return prisma.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM "Workspace" WHERE id=${id} FOR UPDATE`;
   const m=await tx.membership.findUnique({where:{userId_workspaceId:{userId:s.user.id,workspaceId:id}},include:{workspace:true}});
   if(!m||m.workspace.type!=='FAMILY'||(b.action==='revokeMember'&&m.role!=='OWNER'))return fail('Not found',404);
   const deleted=await tx.membership.deleteMany({where:{workspaceId:id,userId:target,role:'MEMBER'}});
   if(!deleted.count)return fail('Not found',404);
   await tx.securityAudit.create({data:{actorId:s.user.id,action:b.action==='leave'?'FAMILY_LEFT':'FAMILY_MEMBER_REVOKED',resourceId:id,outcome:'SUCCESS'}});
   return reply({ok:true});
  });
 }
 return fail('Invalid action',400);
}
