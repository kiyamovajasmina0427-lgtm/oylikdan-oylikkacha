import {auth} from '../../../../lib/auth';
import {toNextJsHandler} from 'better-auth/next-js';
import {allowTestRequest} from '../../../../shared/environment.mjs';
import {consumeRate} from '../../../../lib/security-rate';
const handlers=toNextJsHandler(auth);
const denied=()=>Response.json({error:'Demo: account API disabled'},{status:403,headers:{'Cache-Control':'no-store'}});
export async function GET(req:Request){return allowTestRequest(process.env,req.url)?handlers.GET(req):denied()}
export async function POST(req:Request){
 if(!allowTestRequest(process.env,req.url))return denied();
 const path=new URL(req.url).pathname;
 const body=await req.clone().json().catch(()=>null);
 const deniedRate=()=>Response.json({error:'Too many test requests'},{status:429,headers:{'Cache-Control':'no-store','Retry-After':'60'}});
 if(!(await consumeRate('auth-global','test',120)))return deniedRate();
 if(path.endsWith('/sign-in/email')&&typeof body?.email==='string'&&!(await consumeRate('signin',body.email.trim().toLowerCase().slice(0,254),5)))return deniedRate();
 if(path.endsWith('/sign-up/email')&&!(await consumeRate('signup','test',20)))return deniedRate();
 if(path.includes('/two-factor/')&&body?.trustDevice===true)return Response.json({error:'Trusted devices are disabled in test mode'},{status:400,headers:{'Cache-Control':'no-store'}});
 if(path.endsWith('/sign-up/email')){
  const b=await req.clone().json().catch(()=>null);
  if(typeof b?.email!=='string'||!b.email.toLowerCase().endsWith('@example.test'))return Response.json({error:'Only synthetic test accounts permitted'},{status:400,headers:{'Cache-Control':'no-store'}});
 }
 return handlers.POST(req)
}
