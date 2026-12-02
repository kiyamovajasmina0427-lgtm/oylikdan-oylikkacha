import {readBoundedJson} from '../../../shared/security/request-body.mjs';
import {financialWritesAllowed} from '../../../shared/environment.mjs';
import {randomBytes,createHash} from 'node:crypto';import {prisma} from '../../../lib/db';import {session,originOK,membership,fail,domainRate} from '../../../lib/guard';
import {canInvite} from '../../../shared/security/workspace-policy.mjs';
const hash=(x:string)=>createHash('sha256').update(x).digest('hex');
export async function POST(req:Request){const s=await session(req);if(!s)return fail('Unauthorized',401);if(!financialWritesAllowed(process.env))return fail('Read-only cabinet',403);if(!originOK(req))return fail('Forbidden',403);if(!await domainRate(s.user.id,'family-write',10))return fail('Rate limited',429);const parsed=await readBoundedJson(req);if(!parsed.ok)return fail('Invalid request body',parsed.status);const b=parsed.body;if(b?.action==='invite'){if(typeof b.workspace!=='string')return fail('Invalid request',400);const m=await membership(s.user.id,b.workspace);if(!m||!canInvite(m.role,m.workspace.type))return fail('Not found',404);const token=randomBytes(24).toString('hex');await prisma.$transaction(async tx=>{await tx.familyInvite.create({data:{workspaceId:b.workspace,tokenHash:hash(token),expiresAt:new Date(Date.now()+86400000)}});await tx.securityAudit.create({data:{actorId:s.user.id,action:'FAMILY_INVITED',resourceId:b.workspace,outcome:'SUCCESS'}})});return Response.json({token,expiresHours:24},{headers:{'Cache-Control':'no-store'}})}
if(b?.action==='accept'){if(typeof b.token!=='string'||!/^[a-f0-9]{48}$/.test(b.token))return fail('Invalid invitation',400);const ok=await prisma.$transaction(async tx=>{const invite=await tx.familyInvite.findUnique({where:{tokenHash:hash(b.token)},include:{workspace:true}});if(!invite||invite.usedAt||invite.expiresAt<=new Date()||invite.workspace.type!=='FAMILY')return false;const used=await tx.familyInvite.updateMany({where:{id:invite.id,usedAt:null,expiresAt:{gt:new Date()}},data:{usedAt:new Date()}});if(!used.count)return false;await tx.membership.upsert({where:{userId_workspaceId:{userId:s.user.id,workspaceId:invite.workspaceId}},create:{userId:s.user.id,workspaceId:invite.workspaceId,role:'MEMBER'},update:{}});await tx.securityAudit.create({data:{actorId:s.user.id,action:'FAMILY_JOINED',resourceId:invite.workspaceId,outcome:'SUCCESS'}});return true});return ok?Response.json({ok:true}):fail('Invitation expired or used',400)}if(b?.action==='leave'||b?.action==='revokeMember'){
 if(typeof b.workspace!=='string'||(b.action==='revokeMember'&&typeof b.userId!=='string'))return fail('Invalid request',400);
 const result=await prisma.$transaction(async tx=>{
 const m=await tx.membership.findUnique({where:{userId_workspaceId:{userId:s.user.id,workspaceId:b.workspace}},include:{workspace:true}});
 if(!m||m.workspace.type!=='FAMILY'||(b.action==='revokeMember'&&m.role!=='OWNER'))return false;
 const target=b.action==='leave'?s.user.id:b.userId;
 const deleted=await tx.membership.deleteMany({where:{workspaceId:b.workspace,userId:target,role:'MEMBER'}});
 if(!deleted.count)return false;
 await tx.securityAudit.create({data:{actorId:s.user.id,action:b.action==='leave'?'FAMILY_LEFT':'FAMILY_MEMBER_REVOKED',resourceId:b.workspace,outcome:'SUCCESS'}});
 return true;
 });
 return result?Response.json({ok:true},{headers:{'Cache-Control':'no-store'}}):fail('Not found',404)
 }return fail('Invalid action',400)}
