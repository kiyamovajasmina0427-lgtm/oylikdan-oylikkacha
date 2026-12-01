import {prisma} from '../../../../lib/db';
import {session,originOK,fail,domainRate,today} from '../../../../lib/guard';
import {acceptedPreviewPolicy} from '../../../../lib/preview-legal';
import {allowTestRequest,mobileProtocolTestEnabled,syntheticPreviewEmail} from '../../../../shared/environment.mjs';
import {sessionUsable} from '../../../../shared/security/session-policy.mjs';
import {opaqueSecret,validSecret,secretHash,verifyChallenge,bearerSecret,CODE_TTL_MS,TOKEN_TTL_MS} from '../../../../shared/security/mobile-preview.mjs';
import {forecast} from '../../../../lib/finance.mjs';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const enabled=(req:Request)=>mobileProtocolTestEnabled(process.env)&&allowTestRequest(process.env,req.url);
const include={session:{include:{user:{select:{id:true,email:true}}}}} as const;
async function validSource(source:{createdAt:Date;updatedAt:Date;expiresAt:Date;user:{id:string;email:string}},now:Date){return sessionUsable(source,now)&&syntheticPreviewEmail(source.user.email)&&await acceptedPreviewPolicy(source.user.id)}
async function mobileGrant(req:Request){
 if(req.headers.has('cookie'))return null;
 const token=bearerSecret(req.headers.get('authorization'));if(!token)return null;
 const g=await prisma.mobilePreviewGrant.findUnique({where:{tokenHash:secretHash(token)},include});
 const now=new Date();
 if(!g||!g.usedAt||g.revokedAt||!g.tokenExpiresAt||g.tokenExpiresAt<=now||!await validSource(g.session,now))return null;
 return g
}
export async function POST(req:Request){
 if(!enabled(req))return fail('Mobile experiment disabled',404);
 const b=await req.json().catch(()=>null);
 if(b?.action==='issue'){
  if(!originOK(req)||req.headers.has('authorization'))return fail('Forbidden',403);
  const s=await session(req);if(!s||!syntheticPreviewEmail(s.user.email))return fail('Unauthorized',401);
  if(!await domainRate(s.user.id,'mobile-preview-issue',5))return fail('Rate limited',429);
  if(!validSecret(b.challenge))return fail('Invalid S256 challenge',400);
  const code=opaqueSecret(),expiresAt=new Date(Date.now()+CODE_TTL_MS);
  await prisma.mobilePreviewGrant.create({data:{sessionId:s.session.id,codeHash:secretHash(code),challenge:b.challenge,expiresAt}});
  return reply({code,expiresIn:CODE_TTL_MS/1000,scope:'finance.read',simulated:true});
 }
 if(b?.action==='exchange'){
  if(req.headers.has('cookie')||req.headers.has('authorization'))return fail('Forbidden',403);
  if(!await domainRate('local-fixture','mobile-preview-exchange',60))return fail('Rate limited',429);
  if(!validSecret(b.code)||!validSecret(b.verifier))return fail('Invalid grant',400);
  const g=await prisma.mobilePreviewGrant.findUnique({where:{codeHash:secretHash(b.code)},include});
  const now=new Date();
  if(!g||g.usedAt||g.revokedAt||g.expiresAt<=now||!verifyChallenge(b.verifier,g.challenge)||!await validSource(g.session,now))return fail('Invalid grant',401);
  const token=opaqueSecret(),tokenExpiresAt=new Date(Math.min(now.getTime()+TOKEN_TTL_MS,g.session.expiresAt.getTime()));
  const changed=await prisma.mobilePreviewGrant.updateMany({where:{id:g.id,usedAt:null,revokedAt:null,expiresAt:{gt:now}},data:{usedAt:now,tokenHash:secretHash(token),tokenExpiresAt}});
  if(changed.count!==1)return fail('Invalid grant',401);
  return reply({accessToken:token,tokenType:'Bearer',expiresIn:Math.floor((tokenExpiresAt.getTime()-now.getTime())/1000),scope:'finance.read',simulated:true});
 }
 if(b?.action==='revoke'){
  const g=await mobileGrant(req);if(!g)return fail('Unauthorized',401);
  await prisma.mobilePreviewGrant.updateMany({where:{id:g.id,revokedAt:null},data:{revokedAt:new Date()}});
  return reply({revoked:true});
 }
 return fail('Unsupported action',400)
}
export async function GET(req:Request){
 if(!enabled(req))return fail('Mobile experiment disabled',404);
 const g=await mobileGrant(req);if(!g)return fail('Unauthorized',401);
 const userId=g.session.user.id;
 if(!await domainRate(userId,'mobile-preview-read',60))return fail('Rate limited',429);
 const workspace=new URL(req.url).searchParams.get('workspace');
 if(workspace===null){const rows=await prisma.membership.findMany({where:{userId},select:{role:true,workspace:{select:{id:true,name:true,type:true}}},take:100});return reply({simulated:true,scope:'finance.read',workspaces:rows.map(r=>({...r.workspace,role:r.role}))})}
 if(!workspace||workspace.length>128)return fail('Not found',404);
 const data=await prisma.workspace.findFirst({where:{id:workspace,members:{some:{userId}}},select:{id:true,name:true,profile:{select:{openingBalance:true,reserve:true,payday:true,dailySpend:true}},entries:{select:{kind:true,amount:true}},planned:{select:{kind:true,amount:true,date:true}}}});
 if(!data)return fail('Not found',404);
 const balance=(data.profile?.openingBalance??0)+data.entries.reduce((sum,e)=>sum+(e.kind==='INCOME'?e.amount:-e.amount),0);
 const date=today(),result=data.profile?forecast({balance,reserve:data.profile.reserve,today:date,payday:data.profile.payday,dailySpend:data.profile.dailySpend,flows:data.planned}):null;
 return reply({simulated:true,scope:'finance.read',workspace:data.id,balance,forecast:result,today:date})
}
