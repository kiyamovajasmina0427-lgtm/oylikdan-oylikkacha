import assert from 'node:assert/strict';import {randomUUID,createHmac} from 'node:crypto';
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3000';
assert.ok(/^http:\/\/(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}$/.test(base));
const password='Synthetic-test-password-123';
function client(){const jar=new Map();return {clear(){jar.clear()},async req(path,body,status){const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{origin:base,'content-type':'application/json',cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')},...(body===undefined?{}:{body:JSON.stringify(body)})});for(const set of r.headers.getSetCookie()){const pair=set.split(';')[0],i=pair.indexOf('=');if(i>0){const k=pair.slice(0,i),v=pair.slice(i+1);if(!v||/max-age=0(?:;|$)/i.test(set))jar.delete(k);else jar.set(k,v)}}assert.equal(r.status,status,'Unexpected status for '+path);return r.json().catch(()=>null)}}}
async function newUser(){const c=client(),email=randomUUID()+'@example.test';await c.req('/api/auth/sign-up/email',{email,name:'Synthetic',password},200);return {c,email}}
const a=await newUser(),b=await newUser(),x=await newUser();
const idA=(await a.c.req('/api/security',undefined,200)).userId,idB=(await b.c.req('/api/security',undefined,200)).userId;
await a.c.req('/api/security',{action:'simulateIdentity',role:'STUDENT',provider:'ONEID'},201);
await b.c.req('/api/security',{action:'simulateIdentity',role:'SUPPORTER',provider:'MYID'},201);
const g=await a.c.req('/api/security',{action:'requestConsent',recipientId:idB,scope:'student.risk.read'},201);
assert.equal(g.status,'PENDING');
const preview='/api/security?view=shared&subject='+encodeURIComponent(idA)+'&scope=student.risk.read';
await b.c.req(preview,undefined,404);
await a.c.req('/api/security',{action:'requestConsent',recipientId:idB,scope:'student.risk.read'},409);
await x.c.req('/api/security',{action:'acceptConsent',id:g.id},404);
await a.c.req('/api/security',{action:'acceptConsent',id:g.id},409);
await b.c.req('/api/security',{action:'acceptConsent',id:g.id},200);
assert.ok((await b.c.req('/api/security',undefined,200)).grants.find(y=>y.id===g.id).effectiveActive);
assert.equal((await b.c.req(preview,undefined,200)).fixture.risk,'ATTENTION');
await x.c.req(preview,undefined,404);
await b.c.req(preview.replace('student.risk.read','finance.summary.read'),undefined,404);
await a.c.req('/api/security',{action:'revokeConsent',id:g.id},200);
await b.c.req(preview,undefined,404);
assert.equal((await b.c.req('/api/security',undefined,200)).grants.find(y=>y.id===g.id).effectiveActive,false);
assert.equal((await x.c.req('/api/security',undefined,200)).grants.length,0);
assert.ok((await a.c.req('/api/security',undefined,200)).events.some(y=>y.action==='CONSENT_REVOKED'));
const renewal=await a.c.req('/api/security',{action:'requestConsent',recipientId:idB,scope:'student.risk.read'},201);
assert.equal(renewal.revision,2);assert.notEqual(renewal.id,g.id);
await b.c.req('/api/security',{action:'acceptConsent',id:g.id},409);
await b.c.req(preview,undefined,404);
await b.c.req('/api/security',{action:'acceptConsent',id:renewal.id},200);
assert.equal((await b.c.req(preview,undefined,200)).simulated,true);
const exported=await a.c.req('/api/security?view=export',undefined,200);
assert.equal(exported.user.id,idA);
assert.equal(exported.kind,'security-summary');
assert.ok(!Object.hasOwn(exported.user,'password'));
assert.ok(!Object.hasOwn(exported,'sessions'));
console.log('PASS persistent directional consent, scoped fixture read, revocation, renewal, export and audit');
const m=await newUser();
const setup=await m.c.req('/api/auth/two-factor/enable',{password},200);
assert.ok(setup.totpURI,'No TOTP enrollment URI');
// Generate a test-only current OTP from the synthetic enrollment secret, without logging secrets.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let acc=0,bits=0;const bytes=[];
for(const c of new URL(setup.totpURI).searchParams.get('secret').replace(/=+$/,'').toUpperCase()){const n=alphabet.indexOf(c);assert.ok(n>=0);acc=(acc<<5)|n;bits+=5;if(bits>=8){bits-=8;bytes.push((acc>>bits)&255)}}
function otp(){const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=createHmac('sha1',Buffer.from(bytes)).update(counter).digest();return String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0')}
await m.c.req('/api/auth/two-factor/verify-totp',{code:otp(),trustDevice:false},200);
assert.ok((await m.c.req('/api/security',undefined,200)).twoFactorEnabled);
const fresh=client();const login=await fresh.req('/api/auth/sign-in/email',{email:m.email,password},200);
assert.equal(login.twoFactorRedirect,true);
await fresh.req('/api/security',undefined,401);
// Use a fresh TOTP time step, never rely on reusing an enrollment OTP.
await new Promise(resolve=>setTimeout(resolve,30000-Date.now()%30000+1100));
await fresh.req('/api/auth/two-factor/verify-totp',{code:otp(),trustDevice:false},200);
assert.ok((await fresh.req('/api/security',undefined,200)).twoFactorEnabled);
console.log('PASS TOTP enrollment and challenged sign-in');
const view=await fresh.req('/api/security',undefined,200);
const other=view.sessions.find(y=>!y.current);
assert.ok(other,'Expected another own session');
await x.c.req('/api/security',{action:'revokeSession',id:other.id},404);
await fresh.req('/api/security',{action:'revokeSession',id:other.id},200);
assert.equal((await fresh.req('/api/security',undefined,200)).sessions.some(y=>y.id===other.id),false);
await m.c.req('/api/security',undefined,401);
console.log('PASS own session revoke and cross-account denial');
const limited=client(),unknown=randomUUID()+'@example.test';
// Keep all six attempts within one DB fixed window; test the application's own 429.
if(Date.now()%60000>55000)await new Promise(r=>setTimeout(r,60000-Date.now()%60000+100));
for(let i=0;i<5;i++)await limited.req('/api/auth/sign-in/email',{email:unknown,password},401);
await limited.req('/api/auth/sign-in/email',{email:unknown,password},429);
console.log('PASS shared login rate counter');
