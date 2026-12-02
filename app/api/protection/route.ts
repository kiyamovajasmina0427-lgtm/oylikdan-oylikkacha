import {readBoundedJson} from '../../../shared/security/request-body.mjs';
import {session,originOK,domainRate,fail} from '../../../lib/guard';
import {protectionRead,protectionWrite,DemoError} from '../../../lib/protection-payment';
export const dynamic='force-dynamic';
const reply=(x:unknown)=>Response.json(x,{headers:{'Cache-Control':'no-store'}});
function error(e:unknown){if(e instanceof DemoError)return fail(e.message,e.status);if(e instanceof RangeError||e instanceof TypeError)return fail('Invalid demo request',400);throw e}
export async function GET(req:Request){const s=await session(req);if(!s)return fail('Unauthorized',401);if(!await domainRate(s.user.id,'protectionRead',120))return fail('Rate limited',429);try{return reply(await protectionRead(s.user.id,new URL(req.url).searchParams.get('subject'),new URL(req.url).searchParams.get('scope')))}catch(e){return error(e)}}
export async function POST(req:Request){const s=await session(req);if(!s)return fail('Unauthorized',401);if(!originOK(req))return fail('Forbidden',403);if(!await domainRate(s.user.id,'protectionWrite',60))return fail('Rate limited',429);const parsed=await readBoundedJson(req);if(!parsed.ok)return fail('Invalid request body',parsed.status);const b=parsed.body;if(!b||typeof b!=='object'||Array.isArray(b))return fail('Invalid request',400);try{return reply(await protectionWrite(s.user.id,b))}catch(e){return error(e)}}
