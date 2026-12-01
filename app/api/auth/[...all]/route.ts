import {auth} from '../../../../lib/auth';
import {toNextJsHandler} from 'better-auth/next-js';
import {allowTestRequest} from '../../../../shared/environment.mjs';
const handlers=toNextJsHandler(auth);
const denied=()=>Response.json({error:'Demo: account API disabled'},{status:403,headers:{'Cache-Control':'no-store'}});
export async function GET(req:Request){return allowTestRequest(process.env,req.url)?handlers.GET(req):denied()}
export async function POST(req:Request){
 if(!allowTestRequest(process.env,req.url))return denied();
 if(new URL(req.url).pathname.endsWith('/sign-up/email')){
  const b=await req.clone().json().catch(()=>null);
  if(typeof b?.email!=='string'||!b.email.toLowerCase().endsWith('@example.test'))return Response.json({error:'Only synthetic test accounts permitted'},{status:400,headers:{'Cache-Control':'no-store'}});
 }
 return handlers.POST(req)
}
