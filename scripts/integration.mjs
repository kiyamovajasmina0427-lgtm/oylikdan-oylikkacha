import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_BASE_URL||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Run only against isolated local test DB');
async function req(path,body,cookie='',key=null){return fetch(base+path,{method:body===undefined?'GET':'POST',headers:{origin:base,'content-type':'application/json',cookie,...(key?{'idempotency-key':key}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})})}
async function json(r,status){assert.equal(r.status,status,await r.clone().text());return r.json()}
async function user(){const email=randomUUID()+'@example.test';const r=await req('/api/auth/sign-up/email',{name:'Test',email,password:'Test-password-123456'});assert.equal(r.status,200,await r.clone().text());const cookie=r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');assert.ok(cookie,'No session cookie');return cookie}
const a=await user(),b=await user();console.log('PASS registration');
const create=async(type,cookie)=>(await json(await req('/api/workspaces',{type},cookie),200)).id;
const personal=await create('PERSONAL',a),family=await create('FAMILY',a);
assert.equal(await create('PERSONAL',a),personal);
assert.equal((await req('/api/finance?workspace='+personal,undefined,b)).status,404);
assert.equal((await req('/api/finance?workspace='+family)).status,401);
console.log('PASS isolation and auth');
for(const [body,contentType,status] of [['{}','text/plain',415],['[]','application/json',400],[JSON.stringify({padding:'x'.repeat(17000)}),'application/json',413]]){
 for(const path of ['/api/family','/api/protection']){
  const response=await fetch(base+path,{method:'POST',headers:{origin:base,'content-type':contentType,cookie:a},body});
  assert.equal(response.status,status,path+' bounded JSON');
 }
}
console.log('PASS family and protection bounded JSON');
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
const simPath='/api/native-test/simulate';
const purchase={workspace:family,amount:500000};
assert.equal((await req(simPath,purchase)).status,401);
assert.equal((await req(simPath,{workspace:personal,amount:500000},b)).status,404);
assert.equal((await req(simPath,{workspace:family,amount:0},a)).status,400);
assert.equal((await req(simPath,{workspace:personal,amount:1},a)).status,409);
const sim=await json(await req(simPath,purchase,b),200);
assert.equal(sim.simulated,true);
assert.equal(sim.afterBalance,4300000);
assert.equal(sim.afterLimit,380000);
const unchanged=await json(await req('/api/finance?workspace='+family,undefined,a),200);
assert.equal(unchanged.balance,data.balance);
assert.deepEqual(unchanged.entries,data.entries);
assert.deepEqual(unchanged.profile,data.profile);
console.log('PASS native purchase simulation, access isolation and no writes');
const split='/api/native-test/contribution',splitBody={totalMinor:'100000001',incomesMinor:['300000000','200000000'],mode:'proportional'};
assert.equal((await req(split,splitBody)).status,401);
const splitResult=await json(await req(split,splitBody,a),200);
assert.deepEqual(splitResult.rows.map(r=>r.amountMinor),['60000001','40000000']);
assert.equal((await req(split,{...splitBody,incomesMinor:['0','0']},a)).status,400);
assert.equal((await req(split,{...splitBody,totalMinor:'-1'},a)).status,400);
console.log('PASS native contribution exact allocation and auth');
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
const key=randomUUID(),entry={workspace:personal,action:'entry',name:'Idempotent expense',category:'Test',kind:'EXPENSE',amount:1234,date};
const results=await Promise.all([req('/api/finance',entry,a,key),req('/api/finance',entry,a,key)]);
const responses=await Promise.all(results.map(r=>json(r,200)));
assert.equal(responses.filter(r=>r.replayed===true).length,1);
assert.equal((await req('/api/finance',{...entry,amount:1235},a,key)).status,409);
assert.equal((await req('/api/finance',entry,b,key)).status,404);
assert.equal((await req('/api/finance',entry,a,'invalid')).status,400);
const once=await json(await req('/api/finance?workspace='+personal,undefined,a),200);
assert.equal(once.balance,-1234);assert.equal(once.entries.length,1);
console.log('PASS concurrent replay, changed payload conflict, membership isolation and exactly-once keyed mutation');
