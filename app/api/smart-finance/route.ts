import {readBoundedJson} from '../../../shared/security/request-body.mjs';
import {session,originOK,domainRate,fail} from '../../../lib/guard';
import {readSmartFinance,writeSmartFinance,FinanceError} from '../../../lib/smart-finance';
export const dynamic='force-dynamic';
const reply=(data:unknown)=>Response.json(data,{headers:{'Cache-Control':'no-store'}});
const validId=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=128;
function error(e:unknown){if(e instanceof FinanceError)return fail(e.message,e.status);if(e instanceof RangeError||e instanceof TypeError)return fail('Invalid or out-of-range financial request',400);throw e}
export async function GET(req:Request){
 const s=await session(req);if(!s)return fail('Unauthorized',401);
 if(!await domainRate(s.user.id,'v2-read',120))return fail('Rate limited',429);
 const q=new URL(req.url).searchParams,workspaceId=q.get('workspace');
 if(!validId(workspaceId))return fail('Invalid workspace',400);
 try{return reply(await readSmartFinance({userId:s.user.id,workspaceId},q.get('view'),q.get('purchaseMinor')))}catch(e){return error(e)}
}
export async function POST(req:Request){
 const s=await session(req);if(!s)return fail('Unauthorized',401);
 if(!originOK(req))return fail('Forbidden',403);
 if(!await domainRate(s.user.id,'v2-write',40))return fail('Rate limited',429);
 const parsed=await readBoundedJson(req);if(!parsed.ok)return fail('Invalid request body',parsed.status);const b=parsed.body;
 if(!b||typeof b!=='object'||Array.isArray(b)||!validId(b.workspace))return fail('Invalid request',400);
 try{return reply(await writeSmartFinance({userId:s.user.id,workspaceId:b.workspace},b))}catch(e){return error(e)}
}
