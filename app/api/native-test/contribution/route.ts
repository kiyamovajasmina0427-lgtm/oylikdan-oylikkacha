import {requestGateURL} from '../../../../shared/security/device-proxy.mjs';
import {readBoundedJson} from '../../../../shared/security/request-body.mjs';
import {session,originOK,domainRate,fail} from '../../../../lib/guard';
import {allowTestRequest,allowDeviceRequest} from '../../../../shared/environment.mjs';
import {splitMinor} from '../../../../shared/finance/analytics.mjs';
export const dynamic='force-dynamic';
export async function POST(req:Request){
 if(!allowTestRequest(process.env,req.url)&&!allowDeviceRequest(process.env,requestGateURL(process.env,req)))return fail('Not found',404);
 const s=await session(req);if(!s)return fail('Unauthorized',401);
 if(!originOK(req))return fail('Forbidden',403);
 if(!await domainRate(s.user.id,'native-contribution',30))return fail('Rate limited',429);
 const parsed=await readBoundedJson(req);if(!parsed.ok)return fail('Invalid request body',parsed.status);const b=parsed.body;
 const valid=(x:unknown):x is string=>typeof x==='string'&&/^(0|[1-9][0-9]{0,11})$/.test(x)&&BigInt(x)<=100000000000n;
 if(!valid(b?.totalMinor)||!Array.isArray(b.incomesMinor)||b.incomesMinor.length<2||b.incomesMinor.length>20||!b.incomesMinor.every(valid)||!['equal','proportional'].includes(b.mode))return fail('Invalid input',400);
 try{return Response.json({rows:splitMinor(b.totalMinor,b.incomesMinor,b.mode),simulated:true},{headers:{'Cache-Control':'no-store'}})}catch(e){if(e instanceof RangeError||e instanceof TypeError)return fail('Invalid contribution',400);throw e}
}
