import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_BASE_URL||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Run only against isolated local test DB');
async function req(path,body,cookie=''){return fetch(base+path,{method:body===undefined?'GET':'POST',headers:{origin:base,'content-type':'application/json',cookie},...(body===undefined?{}:{body:JSON.stringify(body)})})}
async function json(r,status){assert.equal(r.status,status,await r.clone().text());return r.json()}
async function user(){const email=randomUUID()+'@example.test';const r=await req('/api/auth/sign-up/email',{name:'Test',email,password:'Test-password-123456'});assert.equal(r.status,200,await r.clone().text());const cookie=r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');assert.ok(cookie,'No session cookie');return cookie}
const a=await user(),b=await user();console.log('PASS registration');
const create=async(type,cookie)=>(await json(await req('/api/workspaces',{type},cookie),200)).id;
const personal=await create('PERSONAL',a),family=await create('FAMILY',a);
assert.equal(await create('PERSONAL',a),personal);
assert.equal((await req('/api/finance?workspace='+personal,undefined,b)).status,404);
assert.equal((await req('/api/finance?workspace='+family)).status,401);
console.log('PASS isolation and auth');
const {token}=await json(await req('/api/family',{action:'invite',workspace:family},a),200);
await json(await req('/api/family',{action:'accept',token},b),200);
assert.equal((await req('/api/family',{action:'accept',token},b)).status,400);
assert.equal((await req('/api/finance?workspace='+personal,undefined,b)).status,404);
const date=new Date(Date.now()+5*3600000).toISOString().slice(0,10),payday=new Date(Date.now()+10*86400000+5*3600000).toISOString().slice(0,10);
const profile={workspace:family,action:'profile',openingBalance:5000000,reserve:500000,payday,dailySpend:100000};
assert.equal((await req('/api/finance',profile,b)).status,403);
await json(await req('/api/finance',profile,a),200);
await json(await req('/api/finance',{workspace:family,action:'entry',name:'Test expense',category:'Food',kind:'EXPENSE',amount:200000,date},b),200);
const data=await json(await req('/api/finance?workspace='+family,undefined,a),200);
assert.equal(data.balance,4800000);assert.equal(data.forecast.days,10);
assert.equal((await req('/api/finance',{workspace:personal,action:'deleteEntry',id:data.entries[0].id},a)).status,404);
console.log('PASS family roles, one-time invite and ledger');
const plan={workspace:family,action:'plan',name:'Bill',amount:300000,date:payday,kind:'EXPENSE'};
await json(await req('/api/finance',plan,a),200);
const d=await json(await req('/api/finance?workspace='+family,undefined,a),200);
const id=d.planned[0].id;
await json(await req('/api/finance',{workspace:family,action:'settlePlan',id},a),200);
assert.equal((await req('/api/finance',{workspace:family,action:'settlePlan',id},a)).status,404);
assert.equal((await json(await req('/api/finance?workspace='+family,undefined,a),200)).balance,4500000);
const ai=await json(await req('/api/assistant',{workspace:family,topic:'budget',useGemini:false},b),200);assert.equal(ai.source,'rules');
console.log('PASS settlement and local assistant');
