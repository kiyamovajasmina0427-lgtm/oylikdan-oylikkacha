import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {tashkentDate,addDays} from '../shared/dates.mjs';
const editor='http://127.0.0.1:3000',reader='http://127.0.0.1:3004';
if(process.env.OYLIK_RUNTIME_MODE!=='test'||process.env.TEST_BASE_URL!==editor)throw Error('Isolated local test only');
const password='Synthetic-test-password-123',email=randomUUID()+'@example.test';
async function request(base,path,body,cookie='',headers={}){return fetch(base+path,{method:body===undefined?'GET':'POST',redirect:'manual',headers:{origin:base,'content-type':'application/json',cookie,...headers},...(body===undefined?{}:{body:JSON.stringify(body)})})}
async function json(r,status){assert.equal(r.status,status,await r.clone().text());return r.json()}
function cookies(r){const c=r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');assert.ok(c);return c}
const signup=await request(editor,'/api/auth/sign-up/email',{name:'Synthetic Reader',email,password});assert.equal(signup.status,200);const editorCookie=cookies(signup);
const workspace=(await json(await request(editor,'/api/workspaces',{type:'PERSONAL'},editorCookie),200)).id;
const date=tashkentDate(),payday=addDays(date,10);
await json(await request(editor,'/api/finance',{workspace,action:'profile',openingBalance:1800000,reserve:600000,payday,dailySpend:50000},editorCookie),200);
await json(await request(editor,'/api/finance',{workspace,action:'entry',kind:'EXPENSE',name:'Synthetic expense',category:'Food',amount:100000,date},editorCookie),200);
const login=await request(reader,'/api/auth/sign-in/email',{email,password});assert.equal(login.status,200,await login.clone().text());const cookie=cookies(login);
const path='/api/finance?workspace='+encodeURIComponent(workspace);
assert.equal((await request(reader,path)).status,401);
assert.equal((await request(reader,path,undefined,cookie)).status,401,'No data before acceptance');
const gated=await request(reader,'/account',undefined,cookie);assert.equal(gated.status,307);assert.match(gated.headers.get('location')||'',/\/account\/acceptance$/);
assert.equal((await request(reader,'/api/legal')).status,401);
const notice=await json(await request(reader,'/api/legal',undefined,cookie),200);assert.equal(notice.accepted,false);
const {version,termsHash,privacyHash}=notice,acceptance={version,termsHash,privacyHash,termsAccepted:true,privacyAcknowledged:true};
await json(await request(reader,'/api/legal',{...acceptance,version:'old'},cookie),409);
await json(await request(reader,'/api/legal',{...acceptance,privacyAcknowledged:false},cookie),409);
await json(await request(reader,'/api/legal',acceptance,cookie,{origin:'https://evil.example'}),403);
assert.equal((await request(reader,path,undefined,cookie)).status,401);
const first=await json(await request(reader,'/api/legal',acceptance,cookie),200);assert.equal(first.accepted,true);
const duplicate=await json(await request(reader,'/api/legal',acceptance,cookie),200);assert.equal(duplicate.acceptedAt,first.acceptedAt);
assert.equal((await json(await request(reader,'/api/legal',undefined,cookie),200)).accepted,true);
const before=await json(await request(reader,path,undefined,cookie),200);
assert.equal(before.balance,1700000);assert.equal(before.forecast.limit,110000);assert.equal(before.entries[0].canDelete,false);
for(const [url,body] of [['/api/finance',{workspace,action:'entry',kind:'EXPENSE',name:'Must fail',category:'Food',amount:1,date}],['/api/finance',{workspace,action:'deleteEntry',id:before.entries[0].id}],['/api/finance',{workspace,action:'profile',openingBalance:0,reserve:0,payday,dailySpend:0}],['/api/workspaces',{type:'FAMILY'}],['/api/family',{action:'invite',workspace}],['/api/family',{action:'accept',token:'a'.repeat(48)}]])await json(await request(reader,url,body,cookie,{'x-oylik-client':'android','x-oylik-write':'1'}),403);
const after=await json(await request(reader,path,undefined,cookie),200);assert.deepEqual(after,before);
const advice=await json(await request(reader,'/api/assistant',{workspace,topic:'budget',useGemini:true},cookie),200);assert.equal(advice.source,'rules');
const page=await request(reader,'/account',undefined,cookie);assert.equal(page.status,200);const html=await page.text();assert.match(html,/data-testid="readonly-cabinet"/);assert.doesNotMatch(html,/>\+ Shaxsiy muhit</);
console.log('PASS authenticated read-only cabinet, write denial, header spoof denial, no mutation and local advice');
