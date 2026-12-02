import {deviceProxyAuthenticated,requestGateURL,withoutDeviceProxyToken} from '../shared/security/device-proxy.mjs';
import {auth} from './auth';import {prisma} from './db';
import {allowAccountRequest,accountEnabled,syntheticPreviewEmail,requiresPreviewAcceptance} from '../shared/environment.mjs';import {tashkentDate,isCivilDate} from '../shared/dates.mjs';
import {isLocalTest,isHostedDeviceTest} from '../shared/environment.mjs';
import {IDLE_MS,HARD_MS,sessionUsable} from '../shared/security/session-policy.mjs';
import {consumeRate} from './security-rate';
import {acceptedPreviewPolicy} from './preview-legal';
export async function checkedSession(headers:Headers){
 if(!accountEnabled(process.env)||(isHostedDeviceTest(process.env)&&!deviceProxyAuthenticated(process.env,headers)))return null;
 const s=await auth.api.getSession({headers:withoutDeviceProxyToken(headers)});if(!s||(!isLocalTest(process.env)&&!syntheticPreviewEmail(s.user.email)))return null;
 const now=new Date();
 const record=await prisma.session.findUnique({where:{id:s.session.id},select:{createdAt:true,updatedAt:true,expiresAt:true}});
 if(!sessionUsable(record,now))return null;
 const changed=await prisma.session.updateMany({where:{id:s.session.id,userId:s.user.id,expiresAt:{gt:now},createdAt:{gt:new Date(now.getTime()-HARD_MS)},updatedAt:{gt:new Date(now.getTime()-IDLE_MS)}},data:{updatedAt:now}});
 return changed.count===1?s:null;
}
export async function session(req:Request){if(!allowAccountRequest(process.env,requestGateURL(process.env,req)))return null;const s=await checkedSession(req.headers);if(!s)return null;if(requiresPreviewAcceptance(process.env)&&!await acceptedPreviewPolicy(s.user.id))return null;return s}
export async function domainRate(userId:string,group:string,limit:number){return consumeRate(group,userId,limit)}
export function originOK(req:Request){const origin=req.headers.get('origin');const expected=process.env.BETTER_AUTH_URL||process.env.RENDER_EXTERNAL_URL;return !!origin&&(expected?origin===new URL(expected).origin:origin===new URL(req.url).origin)}
export async function membership(userId:string,workspaceId:string){return prisma.membership.findUnique({where:{userId_workspaceId:{userId,workspaceId}},include:{workspace:true}})}
export const fail=(error:string,status:number)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
export const today=()=>tashkentDate();
export const dateOK=isCivilDate;
export function moneyOK(x:unknown,min=0):x is number{return typeof x==='number'&&Number.isInteger(x)&&x>=min&&x<=1000000000}
export function labelOK(x:unknown):x is string{return typeof x==='string'&&x.trim().length>0&&x.length<=100}
export function kindOK(x:unknown):x is 'INCOME'|'EXPENSE'{return x==='INCOME'||x==='EXPENSE'}
