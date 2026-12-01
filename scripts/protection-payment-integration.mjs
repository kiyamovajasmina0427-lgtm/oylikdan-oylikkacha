import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {tashkentDate,addDays} from '../shared/dates.mjs';import {PrismaClient} from '@prisma/client';import {isLocalTest} from '../shared/environment.mjs';
assert.ok(isLocalTest(process.env));const db=new PrismaClient(),base=process.env.TEST_BASE_URL||'http://127.0.0.1:3000';
async function req(path,body,cookie='',status=200){const r=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{origin:base,'content-type':'application/json',cookie},...(body===undefined?{}:{body:JSON.stringify(body)})});assert.equal(r.status,status,path+' '+String(body?.action));return {data:await r.json(),cookie:r.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')}}
async function user(){return (await req('auth/sign-up/email',{name:'Synthetic B',email:randomUUID()+'@example.test',password:'Synthetic-test-password-123'})).cookie}
try{
 const a=await user(),b=await user(),x=await user();
 const p=async(body,c=a,status=200)=>(await req('demo-payments',body,c,status)).data;
 const s=async(body,c=a,status=200)=>(await req('protection',body,c,status)).data;
 const aid=(await req('security',undefined,a)).data.userId,bid=(await req('security',undefined,b)).data.userId;
 await req('security',{action:'simulateIdentity',role:'STUDENT',provider:'ONEID'},a,201);await req('security',{action:'simulateIdentity',role:'SUPPORTER',provider:'MYID'},b,201);
 await s({action:'settings',blockRisk:false,notify:true,pauseMinutes:0});
 const ws=(await req('workspaces',{type:'PERSONAL'},a)).data.id;
 const fin=async(body)=>(await req('smart-finance',{workspace:ws,...body},a)).data;
 await fin({action:'initialize'});const wallet=(await req('smart-finance?workspace='+ws,undefined,a)).data.accounts.find(x=>x.code==='CASH').id;
 await fin({action:'income',key:'b-income-test',date:tashkentDate(),note:'Synthetic',walletId:wallet,amountMinor:'50000000'});
 await fin({action:'cycle',payday:addDays(tashkentDate(),10),reserveMinor:'10000000',dailySpendMinor:'100000'});
 const share=async(scope)=>{const path='protection?subject='+aid+'&scope='+scope;await req(path,undefined,b,404);const g=(await req('security',{action:'requestConsent',recipientId:bid,scope},a,201)).data;await req(path,undefined,b,404);await req('security',{action:'acceptConsent',id:g.id},b);return {path,g}};
 const finance=await share('finance.summary.read'),risk=await share('student.risk.read'),alerts=await share('student.notification.read');
 assert.equal((await req(finance.path,undefined,b)).data.data.balanceMinor,'50000000');await req(finance.path,undefined,x,404);assert.equal((await req(risk.path,undefined,b)).data.data.risk,'OK');
 const q=async(destination,scenario,amountMinor='100000',key=randomUUID())=>p({action:'quote',key,destination,scenario,amountMinor,workspaceId:ws});
 const initial=await p(undefined);assert.equal(initial.availableMinor,'1000000000');
 const fixed='b-quote-idempotency';const v=await q('WATER','SUCCESS','100000',fixed);
 assert.equal(v.guard.decision,'ALLOW');assert.equal(v.payment.feeMinor,'400');assert.equal((await q('WATER','SUCCESS','100000',fixed)).payment.id,v.payment.id);
 await p({action:'quote',key:fixed,destination:'WATER',scenario:'SUCCESS',amountMinor:'100001',workspaceId:ws},a,409);
 await p({action:'confirm',id:v.payment.id},b,404);
 assert.equal((await p({action:'confirm',id:v.payment.id})).payment.status,'SUCCEEDED');
 assert.equal((await p({action:'confirm',id:v.payment.id})).replayed,true);
 assert.equal((await p(undefined)).availableMinor,'999899600');
 assert.equal((await p({action:'refund',id:v.payment.id})).payment.status,'REFUNDED');
 assert.equal((await p({action:'refund',id:v.payment.id})).replayed,true);assert.equal((await p(undefined)).availableMinor,initial.availableMinor);
 const unknown=await q('TRANSFER','UNKNOWN_SUCCESS');assert.equal((await p({action:'confirm',id:unknown.payment.id})).payment.status,'UNKNOWN');
 assert.equal((await p(undefined)).heldMinor,'100900');assert.equal((await p({action:'confirm',id:unknown.payment.id})).replayed,true);
 await p({action:'cancel',id:unknown.payment.id},a,409);assert.equal((await p({action:'reconcile',id:unknown.payment.id})).payment.status,'SUCCEEDED');
 assert.equal((await p(undefined)).heldMinor,'0');assert.equal((await p(undefined)).availableMinor,'999899100');
 const failed=await q('WATER','UNKNOWN_FAIL');await p({action:'confirm',id:failed.payment.id});await p({action:'reconcile',id:failed.payment.id});assert.equal((await p(undefined)).availableMinor,'999899100');
 const fixture=await q('DEMO_RISK_FIXTURE','SUCCESS');assert.equal(fixture.guard.decision,'DENY');assert.equal((await p({action:'confirm',id:fixture.payment.id,acknowledge:true})).blocked,true);
 const shared=(await req(alerts.path,undefined,b)).data.data;assert.ok(shared.some(n=>n.kind==='RISK_REVIEW'));assert.equal(Object.hasOwn(shared[0],'eventKey'),false);
 await req('security',{action:'revokeConsent',id:alerts.g.id},a);await req(alerts.path,undefined,b,404);
 await req('security',{action:'revokeConsent',id:finance.g.id},a);await req(finance.path,undefined,b,404);
 const unclassified=await q('DEMO_UNKNOWN','SUCCESS');assert.equal(unclassified.guard.reason,'UNKNOWN_CATEGORY');assert.equal((await p({action:'confirm',id:unclassified.payment.id})).blocked,true);
 await s({action:'settings',blockRisk:true,notify:true,pauseMinutes:0});assert.equal((await p({action:'confirm',id:unclassified.payment.id,acknowledge:true})).guard.reason,'DENY_UNCLASSIFIED');
 const pauseQuote=await q('WATER','SUCCESS');await s({action:'settings',blockRisk:true,notify:true,pauseMinutes:15});assert.equal((await p({action:'confirm',id:pauseQuote.payment.id})).guard.reason,'DENY_PAUSE');await s({action:'settings',blockRisk:true,notify:true,pauseMinutes:0},a,409);
 assert.equal((await req('smart-finance?workspace='+ws,undefined,a)).data.walletMinor,'50000000');assert.equal((await p(undefined)).ledgerBalanced,true);assert.equal((await p(undefined,b)).items.length,0);
 await assert.rejects(db.demoPaymentJournal.updateMany({where:{paymentId:v.payment.id},data:{feeMinor:1n}}));
 await assert.rejects(db.demoPaymentJournal.create({data:{paymentId:fixture.payment.id,phase:'CAPTURE',customerMinor:-100400n,clearingMinor:100000n,feeMinor:400n}}));
 await assert.rejects(db.demoPayment.update({where:{id:v.payment.id},data:{status:'SUCCEEDED',billerStatus:'CONFIRMED',settlementStatus:'SETTLED'}}));
 console.log('PASS B1 scoped student data and notices, revoke, guard recheck, unknown hold/reconcile, refund, isolated ledger and SQL denials');
}finally{await db.$disconnect()}
