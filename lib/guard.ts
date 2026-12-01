import {auth} from './auth';import {prisma} from './db';
import {allowTestRequest} from '../shared/environment.mjs';import {tashkentDate,isCivilDate} from '../shared/dates.mjs';
export async function session(req:Request){if(!allowTestRequest(process.env,req.url))return null;return auth.api.getSession({headers:req.headers})}
export function originOK(req:Request){const origin=req.headers.get('origin');const expected=process.env.BETTER_AUTH_URL||process.env.RENDER_EXTERNAL_URL;return !!origin&&(expected?origin===new URL(expected).origin:origin===new URL(req.url).origin)}
export async function membership(userId:string,workspaceId:string){return prisma.membership.findUnique({where:{userId_workspaceId:{userId,workspaceId}},include:{workspace:true}})}
export const fail=(error:string,status:number)=>Response.json({error},{status});
export const today=()=>tashkentDate();
export const dateOK=isCivilDate;
export function moneyOK(x:unknown,min=0):x is number{return typeof x==='number'&&Number.isInteger(x)&&x>=min&&x<=1000000000}
export function labelOK(x:unknown):x is string{return typeof x==='string'&&x.trim().length>0&&x.length<=100}
export function kindOK(x:unknown):x is 'INCOME'|'EXPENSE'{return x==='INCOME'||x==='EXPENSE'}
