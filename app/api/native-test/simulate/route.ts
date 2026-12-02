import {requestGateURL} from '../../../../shared/security/device-proxy.mjs';
import {readBoundedJson} from '../../../../shared/security/request-body.mjs';
import {prisma} from '../../../../lib/db';
import {session,originOK,membership,fail,domainRate,today,moneyOK} from '../../../../lib/guard';
import {allowTestRequest,allowDeviceRequest} from '../../../../shared/environment.mjs';
import {forecast} from '../../../../lib/finance.mjs';
import {workspaceAllows} from '../../../../shared/security/workspace-policy.mjs';
export const dynamic='force-dynamic';
// Local synthetic test only. Never modify the ledger, reserve or payment state.
export async function POST(req:Request){
 if(!allowTestRequest(process.env,req.url)&&!allowDeviceRequest(process.env,requestGateURL(process.env,req)))return fail('Not found',404);
 const s=await session(req);if(!s)return fail('Unauthorized',401);
 if(!originOK(req))return fail('Forbidden',403);
 if(!await domainRate(s.user.id,'native-simulate',30))return fail('Rate limited',429);
 const parsed=await readBoundedJson(req);if(!parsed.ok)return fail('Invalid request body',parsed.status);const b=parsed.body;
 if(typeof b?.workspace!=='string'||b.workspace.length>128||!moneyOK(b.amount,1))return fail('Invalid input',400);
 const m=await membership(s.user.id,b.workspace);if(!m||!workspaceAllows(m.role,'read'))return fail('Not found',404);
 const data=await prisma.workspace.findFirst({where:{id:b.workspace,members:{some:{userId:s.user.id}}},select:{profile:true,entries:{select:{kind:true,amount:true},take:1001},planned:{select:{kind:true,amount:true,date:true},take:367}}});
 if(!data?.profile)return fail('Budget required',409);if(data.entries.length>1000||data.planned.length>366)return fail('Workspace demo capacity exceeded',409);
 const balance=data.profile.openingBalance+data.entries.reduce((n,e)=>n+(e.kind==='INCOME'?e.amount:-e.amount),0);
 const afterBalance=balance-b.amount;
 const result=forecast({balance:afterBalance,reserve:data.profile.reserve,today:today(),payday:data.profile.payday,dailySpend:data.profile.dailySpend,flows:data.planned});
 if(result.days<1)return fail('Budget required',409);
 return Response.json({simulated:true,afterBalance,afterLimit:result.limit,risk:result.risk},{headers:{'Cache-Control':'no-store'}});
}
