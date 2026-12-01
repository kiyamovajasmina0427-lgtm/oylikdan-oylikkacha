import {auth} from '../../../../lib/auth';
import {toNextJsHandler} from 'better-auth/next-js';
import {allowTestRequest} from '../../../../shared/environment.mjs';
const handlers=toNextJsHandler(auth);
const denied=()=>Response.json({error:'Demo: account API disabled'},{status:403,headers:{'Cache-Control':'no-store'}});
export async function GET(req:Request){return allowTestRequest(process.env,req.url)?handlers.GET(req):denied()}
export async function POST(req:Request){return allowTestRequest(process.env,req.url)?handlers.POST(req):denied()}
