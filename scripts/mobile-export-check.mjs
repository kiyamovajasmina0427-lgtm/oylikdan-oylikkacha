import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const root='mobile/out';
assert.ok(existsSync(join(root,'index.html')),'Missing mobile index');
const html=readFileSync(join(root,'index.html'),'utf8');
assert.match(html,/Fintak/);assert.match(html,/DEMO/);assert.match(html,/Moliyaviy nazorat/);assert.match(html,/data-screen="overview"/);assert.doesNotMatch(html,/id="transactions"/);assert.match(html,/Maoshgacha prognoz/);
assert.ok(!existsSync(join(root,'api')),'Backend route exported');
const config=JSON.parse(readFileSync('mobile/native/capacitor.config.json','utf8'));
assert.equal(config.webDir,'../out');assert.equal(config.server?.url,undefined);
assert.equal(config.server?.cleartext,false);
const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(d,e.name)):[join(d,e.name)]);
for(const path of walk(root).filter(p=>/\.(html|js|json)$/.test(p))){
 const data=readFileSync(path,'utf8');
 assert.ok(!data.includes('ci-only-not-a-production-secret-123456'),'Server fixture secret leaked');
 assert.ok(!data.includes('postgresql://test:test@'),'DB fixture leaked');
 for(const marker of ['/api/mobile/preview','/account/mobile-lab','OYLIK_MOBILE_PROTOCOL_TEST','Local test origin required','Mobile test request rejected','OYLIK_PREVIEW_INVITE'])assert.ok(!data.includes(marker),'Server-only mobile lab marker in offline export: '+marker+' ('+path+')');
}
console.log('PASS isolated static mobile export');
