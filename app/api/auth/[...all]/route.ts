import {requestGateURL,withoutDeviceProxyToken} from '../../../../shared/security/device-proxy.mjs';
import {readBoundedJson} from '../../../../shared/security/request-body.mjs';
import {auth} from '../../../../lib/auth';
import {toNextJsHandler} from 'better-auth/next-js';
import {allowAccountAuth,isHostedPreview,isHostedDeviceTest,syntheticPreviewEmail} from '../../../../shared/environment.mjs';
import {timingSafeEqual} from 'node:crypto';
import {consumeRate} from '../../../../lib/security-rate';
const handlers=toNextJsHandler(auth);
const denied=()=>Response.json({error:'Demo: account API disabled'},{status:403,headers:{'Cache-Control':'no-store'}});
export async function GET(req:Request){const url=requestGateURL(process.env,req);return allowAccountAuth(process.env,url,'GET')?handlers.GET(new Request(url,{headers:withoutDeviceProxyToken(req.headers)})):denied()}
export async function POST(req:Request){
 const url=requestGateURL(process.env,req);if(!allowAccountAuth(process.env,url,'POST'))return denied();
 const preview=isHostedPreview(process.env)||isHostedDeviceTest(process.env);
 if(preview&&req.headers.get('origin')!==process.env.BETTER_AUTH_URL)return denied();
 const path=new URL(url).pathname;
 const parsed=await readBoundedJson(req);if(!parsed.ok)return Response.json({error:'Invalid request body'},{status:parsed.status,headers:{'Cache-Control':'no-store'}});const body=parsed.body;
 const headers=withoutDeviceProxyToken(req.headers);headers.delete('content-length');headers.delete('transfer-encoding');
 const validated=new Request(url,{method:'POST',headers,body:JSON.stringify(body)});
 const deniedRate=()=>Response.json({error:'Too many test requests'},{status:429,headers:{'Cache-Control':'no-store','Retry-After':'60'}});
 if(!(await consumeRate('auth-global','test',120)))return deniedRate();
 if(path.endsWith('/sign-in/email')&&typeof body?.email==='string'&&!(await consumeRate('signin',body.email.trim().toLowerCase().slice(0,254),5)))return deniedRate();
 if(path.endsWith('/sign-up/email')&&!(await consumeRate('signup','test',20)))return deniedRate();
 if(path.includes('/two-factor/')&&body?.trustDevice===true)return Response.json({error:'Trusted devices are disabled in test mode'},{status:400,headers:{'Cache-Control':'no-store'}});
 if(preview&&(path.endsWith('/sign-up/email')||path.endsWith('/sign-in/email'))&&!syntheticPreviewEmail(body?.email))return denied();
 if(preview&&path.endsWith('/sign-up/email')){
  const supplied=req.headers.get('x-oylik-preview-invite')||'',expected=process.env.OYLIK_PREVIEW_INVITE||'';
  if(!/^[a-f0-9]{64}$/.test(supplied)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return denied();
 }
 if(path.endsWith('/sign-up/email')){
  const b=body;
  if(typeof b?.email!=='string'||!b.email.toLowerCase().endsWith('@example.test'))return Response.json({error:'Only synthetic test accounts permitted'},{status:400,headers:{'Cache-Control':'no-store'}});
 }
 return handlers.POST(validated)
}
