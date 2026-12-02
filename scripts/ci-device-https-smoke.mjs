// Only the disposable GitHub Actions TLS stack. Never sends requests to a real domain.
import assert from 'node:assert/strict';
import https from 'node:https';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {tashkentDate,addDays} from '../shared/dates.mjs';
import {PREVIEW_DOCUMENTS} from '../shared/legal/preview-documents.mjs';
const host='device-test.example.org',origin='https://'+host;
if(process.env.GITHUB_ACTIONS!=='true'||process.env.RUNNER_ENVIRONMENT!=='github-hosted'||process.env.OYLIK_CI_TLS_DRILL!=='1')throw Error('Disposable hosted CI only');
const ca=fs.readFileSync(process.env.OYLIK_CI_CA),invite=fs.readFileSync(process.env.OYLIK_CI_INVITE,'utf8').trim();
assert.match(invite,/^[a-f0-9]{64}$/);
function request(path,body,jar=new Map(),extra={}){
 return new Promise((resolve,reject)=>{
  const payload=body===undefined?null:JSON.stringify(body);
  const req=https.request({hostname:host,servername:host,port:443,path,method:payload===null?'GET':'POST',ca,rejectUnauthorized:true,agent:false,
   lookup:(name,options,cb)=>options.all?cb(null,[{address:'127.0.0.1',family:4}]):cb(null,'127.0.0.1',4),
   headers:{origin,'content-type':'application/json',...(payload!==null?{'content-length':Buffer.byteLength(payload)}:{}),...(jar.size?{cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')}:{}),...extra}},res=>{
    let text='';res.setEncoding('utf8');res.on('data',chunk=>{text+=chunk;if(text.length>2000000)req.destroy(Error('Response too large'))});
    res.on('error',reject);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text,json:()=>JSON.parse(text)}));
  });
  req.setTimeout(12000,()=>req.destroy(Error('Timeout')));req.on('error',reject);req.end(payload??undefined);
 });
}
function json(r,expected){if(r.status!==expected){let category='other';try{if(r.json().error==='Demo: account API disabled')category='application origin/mode/invite gate';}catch{}throw Error('Unexpected HTTP status '+r.status+' expected '+expected+' category '+category)}return r.json()}
function applyCookies(r,jar){
 for(const line of r.headers['set-cookie']??[]){
  assert.match(line,/;\s*secure(?:;|$)/i,'Hosted auth cookie must be Secure');
  const pair=line.split(';')[0],index=pair.indexOf('=');
  assert.ok(index>0);const name=pair.slice(0,index),value=pair.slice(index+1);
  if(!value||/;\s*max-age=0(?:;|$)/i.test(line))jar.delete(name);else jar.set(name,value);
 }
}
async function signup(){
 const jar=new Map(),email=randomUUID()+'@example.test',password='Synthetic-CI-'+randomUUID();
 const body={name:'Synthetic TLS Test',email,password};
 assert.equal((await request('/api/auth/sign-up/email',body,jar,{'x-oylik-preview-invite':'0'.repeat(64)})).status,403);
 const r=await request('/api/auth/sign-up/email',body,jar,{'x-oylik-preview-invite':invite,'x-oylik-device-proxy':'external-spoof-must-be-overwritten','x-forwarded-host':'wrong.example.org','x-forwarded-proto':'http'});json(r,200);applyCookies(r,jar);assert.ok(jar.size);
 assert.equal((await request('/api/workspaces',{type:'PERSONAL'},jar)).status,401);
 const notice=json(await request('/api/legal',undefined,jar),200);assert.equal(notice.accepted,false);assert.deepEqual(notice.documents,PREVIEW_DOCUMENTS);
 const acceptance={version:notice.version,termsHash:notice.termsHash,privacyHash:notice.privacyHash,termsAccepted:true,privacyAcknowledged:true};
 assert.equal((await request('/api/legal',acceptance,jar,{origin:'https://wrong.example.org'})).status,403);
 assert.equal(json(await request('/api/legal',acceptance,jar),200).accepted,true);
 const id=json(await request('/api/workspaces',{type:'PERSONAL'},jar),200).id;
 return {jar,id,email,password};
}
const health=json(await request('/api/health'),200);assert.equal(health.status,'ok');
assert.equal((await request('/api/finance?workspace=unknown')).status,401);
const a=await signup(),b=await signup();
const date=tashkentDate(),payday=addDays(date,10),profile={workspace:a.id,action:'profile',openingBalance:2000000,reserve:500000,dailySpend:50000,payday};
assert.equal((await request('/api/finance',profile,a.jar)).status,400);
assert.equal((await request('/api/finance',profile,b.jar,{'idempotency-key':randomUUID()})).status,404);
json(await request('/api/finance',profile,a.jar,{'idempotency-key':randomUUID()}),200);
const entry={workspace:a.id,action:'entry',name:'CI TLS expense',category:'Food',kind:'EXPENSE',amount:200000,date},key=randomUUID();
json(await request('/api/finance',entry,a.jar,{'idempotency-key':key}),200);
assert.equal(json(await request('/api/finance',entry,a.jar,{'idempotency-key':key}),200).replayed,true);
assert.equal((await request('/api/finance',{...entry,amount:200001},a.jar,{'idempotency-key':key})).status,409);
const path='/api/finance?workspace='+encodeURIComponent(a.id),summary=json(await request(path,undefined,a.jar),200);
assert.equal(summary.balance,1800000);assert.equal(summary.entries.length,1);
assert.equal((await request(path,undefined,b.jar)).status,404);
const browser=new Map(),login=await request('/api/auth/sign-in/email',{email:a.email,password:a.password},browser);json(login,200);applyCookies(login,browser);assert.ok(browser.size);
const reader=json(await request(path,undefined,browser),200);assert.deepEqual(reader.forecast,summary.forecast);assert.equal(reader.balance,summary.balance);
const page=await request('/account',undefined,browser);assert.equal(page.status,200);assert.match(page.text,/data-testid="readonly-cabinet"/);
assert.equal((await request('/api/protection',undefined,a.jar)).status,401);
assert.equal((await request('/api/smart-finance?workspace='+a.id,undefined,a.jar)).status,401);
const logout=await request('/api/auth/sign-out',{},a.jar);json(logout,200);assert.equal((await request(path,undefined,a.jar)).status,401);
console.log('PASS real CI-only HTTPS proxy, secure cookies, invite, consent, workspace isolation, replay, web/finance parity and logout');
