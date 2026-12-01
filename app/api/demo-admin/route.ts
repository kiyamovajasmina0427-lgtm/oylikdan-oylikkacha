import {session,domainRate,fail} from '../../../lib/guard';import {demoAdminSummary} from '../../../lib/demo-admin';
export const dynamic='force-dynamic';
export async function GET(req:Request){const s=await session(req);if(!s)return fail('Unauthorized',401);if(!await domainRate(s.user.id,'demo-admin-read',20))return fail('Rate limited',429);const result=await demoAdminSummary(s.user.id);return result?Response.json(result,{headers:{'Cache-Control':'no-store'}}):fail('Not found',404)}
