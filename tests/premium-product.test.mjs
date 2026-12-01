import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
import {forecastMinor,rescueMinor} from '../shared/finance/forecast.mjs';
import {expenseAnalytics} from '../shared/finance/analytics.mjs';
import {adviceSet,explainFinance} from '../shared/finance/advice.mjs';
import {forecastChart} from '../shared/finance/chart.mjs';
const input={today:'2026-12-01',payday:'2026-12-06',balanceMinor:'100000',reserveMinor:'10000',dailySpendMinor:'1000'},f=forecastMinor(input),r=rescueMinor(f,input.dailySpendMinor);
const analytics=expenseAnalytics([{date:input.today,category:'Food',amountMinor:'100'},{date:input.today,category:'Food',amountMinor:'200'},{date:input.today,category:'Food',amountMinor:'300'}],input.today);
const row=(e,c,s)=>({date:input.today,expectedMinor:e,conservativeMinor:c,stressMinor:s,incomeMinor:'0',expenseMinor:'0'});
const cases=[
 ['five topics',()=>assert.equal(adviceSet(f,analytics,r).length,5)],
 ['source rules',()=>assert.equal(explainFinance('budget',f,analytics,r).source,'DETERMINISTIC_RULES')],
 ['exact limit fact',()=>assert.equal(explainFinance('budget',f,analytics,r).facts[0].minor,f.limitMinor)],
 ['no cycle',()=>assert.deepEqual(explainFinance('budget',null,null,null).codes,['SET_CYCLE'])],
 ['income caveat',()=>assert.ok(explainFinance('budget',f,analytics,r).codes.includes('INCOME_NOT_GUARANTEED'))],
 ['risk shortfall',()=>assert.ok(explainFinance('rescue',forecastMinor({...input,balanceMinor:'0'}),null,null).codes.includes('SHORTFALL'))],
 ['risk reserve',()=>assert.ok(explainFinance('rescue',forecastMinor({...input,balanceMinor:'10000'}),null,null).codes.includes('RESERVE'))],
 ['rescue cuts discretionary only',()=>{const x=forecastMinor({...input,dailySpendMinor:'30000'}),a=explainFinance('rescue',x,null,rescueMinor(x,'30000'));assert.ok(a.codes.includes('CUT_DISCRETIONARY'));assert.equal(a.facts.find(y=>y.label==='DAILY_CUT').minor,'12000')}],
 ['analytics net exact',()=>assert.equal(explainFinance('expenses',f,analytics,r).facts[0].minor,'600')],
 ['repeat suggestion',()=>assert.ok(explainFinance('expenses',f,analytics,r).codes.includes('REVIEW_SMALL'))],
 ['empty analytics',()=>assert.ok(explainFinance('expenses',f,null,r).codes.includes('NO_EXPENSE_DATA'))],
 ['consent guidance',()=>assert.ok(explainFinance('family',f,null,r).codes.includes('CONSENT_FIRST'))],
 ['no double count',()=>assert.ok(explainFinance('savings',f,null,r).codes.includes('NO_DOUBLE_COUNT'))],
 ['invalid topic',()=>assert.throws(()=>explainFinance('arbitrary prompt',f,null,r))],
 ['no raw category leakage',()=>assert.ok(!JSON.stringify(adviceSet(f,analytics,r)).includes('food'))],
 ['does not mutate snapshot',()=>{const before=JSON.stringify(f);adviceSet(f,analytics,r);assert.equal(JSON.stringify(f),before)}],
 ['chart three series',()=>assert.equal(forecastChart(f.rows,'10000').series.length,3)],
 ['chart negative domain',()=>assert.equal(forecastChart([row('100','0','-100')]).lowMinor,'-100')],
 ['chart includes reserve',()=>assert.equal(forecastChart([row('10','20','0')],'100').highMinor,'100')],
 ['chart one point',()=>assert.equal(forecastChart([row('0','0','0')]).series[0].points[0].x,50)],
 ['chart exact large bounds',()=>assert.equal(forecastChart([row('9007199254740993','0','-1')]).highMinor,'9007199254740993')],
 ['chart zero range finite',()=>assert.ok(Number.isFinite(forecastChart([row('0','0','0')]).series[0].points[0].y))],
 ['chart bounded points',()=>assert.ok(forecastChart(f.rows).series.every(s=>s.points.every(p=>p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100)))],
 ['chart rejects invalid reserve',()=>assert.throws(()=>forecastChart(f.rows,'-1'))],
 ['chart rejects oversized data',()=>assert.throws(()=>forecastChart(Array(367).fill(row('1','2','3'))))],
 ['chart empty',()=>assert.equal(forecastChart([]).series[0].points.length,0)]
];for(const [name,fn] of cases)test(name,fn);
const manifest=JSON.parse(readFileSync(new URL('../public/manifest.webmanifest',import.meta.url),'utf8'));
test('PWA manifest standalone and root scope',()=>{assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'/');assert.equal(manifest.start_url,'/');assert.equal(manifest.icons.length,2);for(const icon of manifest.icons)assert.match(readFileSync(new URL('../public'+icon.src,import.meta.url),'utf8'),/<svg/);});
function worker(online=false){
 const handlers={},calls=[],offline={offline:true},response={online:true};
 const cache={add:async path=>{calls.push(['add',path])},match:async path=>{calls.push(['match',path]);return offline}};
 const caches={open:async name=>{calls.push(['open',name]);return cache},keys:async()=>['unrelated','oylik-public-offline-v0','oylik-public-offline-v1'],delete:async name=>{calls.push(['delete',name]);return true}};
 const self={location:{origin:'https://demo.test'},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}};
 runInNewContext(readFileSync(new URL('../public/sw.js',import.meta.url),'utf8'),{self,caches,URL,Response,fetch:async(req,options)=>{calls.push(['fetch',req.url,options.cache]);if(!online)throw Error('offline');return response}});
 const fire=(name,request)=>{let promise;handlers[name]({request,waitUntil:x=>promise=x,respondWith:x=>promise=x});return promise};
 return {fire,calls,offline,response};
}
test('PWA install caches exactly public fallback',async()=>{const w=worker();await w.fire('install');assert.deepEqual(w.calls.filter(c=>c[0]==='add'),[['add','/offline.html']])});
test('PWA activation deletes only own old cache',async()=>{const w=worker();await w.fire('activate');assert.deepEqual(w.calls.filter(c=>c[0]==='delete'),[['delete','oylik-public-offline-v0']])});
test('PWA private requests never intercepted',()=>{const w=worker();for(const path of ['/api/finance','/account','/security','/demo-admin','/auth','/smart-finance','/?private=1','/protection-payment'])assert.equal(w.fire('fetch',{url:'https://demo.test'+path,method:'GET',mode:'navigate'}),undefined);assert.equal(w.fire('fetch',{url:'https://demo.test/',method:'POST',mode:'navigate'}),undefined);assert.equal(w.fire('fetch',{url:'https://demo.test/',method:'GET',mode:'cors'}),undefined);assert.equal(w.fire('fetch',{url:'https://other.test/',method:'GET',mode:'navigate'}),undefined);assert.equal(w.calls.length,0)});
test('PWA offline root fallback',async()=>{const w=worker();assert.equal(await w.fire('fetch',{url:'https://demo.test/',method:'GET',mode:'navigate'}),w.offline);assert.ok(w.calls.some(x=>x[0]==='match'&&x[1]==='/offline.html'))});
test('PWA online root not cached',async()=>{const w=worker(true);assert.equal(await w.fire('fetch',{url:'https://demo.test/',method:'GET',mode:'navigate'}),w.response);assert.deepEqual(w.calls,[['fetch','https://demo.test/','no-store']])});
