// Public-only, no credentials, no writes, no redirects followed.
import assert from 'node:assert/strict';
import {smokeOrigin} from '../shared/security/preview-preflight.mjs';
const base=smokeOrigin(process.env.OYLIK_PREVIEW_SMOKE_ORIGIN);
if(!base)throw Error('Set an explicit separate HTTPS staging origin; live service is forbidden');
async function get(path,status){
 const r=await fetch(base+path,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(20000)});
 assert.equal(r.status,status,'Unexpected status at '+path);return r
}
const health=await get('/api/health',200);assert.equal((await health.json()).status,'ok');
const website=await get('/website',200);assert.match(await website.text(),/FINTECH/);
const login=await get('/login',200);assert.match(await login.text(),/Tizimga kirish/);
const register=await get('/register',200);assert.match(await register.text(),/Sinov taklif kodi/);
for(const path of ['/api/finance','/api/legal','/api/security','/api/smart-finance','/api/demo-payments','/api/demo-admin']){
 const r=await get(path,401);assert.match(r.headers.get('cache-control')||'',/no-store/);
}
await get('/api/mobile/preview',404);
const account=await get('/account',307);
const target=new URL(account.headers.get('location')||'/',base);
assert.equal(target.origin,base);assert.equal(target.pathname,'/auth');
assert.match(account.headers.get('cache-control')||'',/no-store/);
console.log('PASS HTTPS public smoke: website, login, invitation UI, private-route and API denial');
