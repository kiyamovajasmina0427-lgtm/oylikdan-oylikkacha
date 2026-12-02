import {Prisma,DemoPayment} from '@prisma/client';
import {signDemoEvent,verifyDemoEvent} from '../providers/demo-webhook.mjs';
import {createHash,createHmac} from 'node:crypto';
import {prisma} from './db';
import {parseMinor,checkedMinor,legacySomToMinor} from '../shared/money.mjs';
import {forecastMinor,type ForecastInput} from '../shared/finance/forecast.mjs';
import {tashkentDate} from '../shared/dates.mjs';
import {canRequestConsent,activeConsent} from '../shared/security/consent.mjs';
import {helpAmount,lessonCorrect,planFeatures,noticeCutoff} from '../shared/protection/support.mjs';
import {studentMode,classifyDestination} from '../shared/protection/policy.mjs';
import {quotePayment,guardPayment,paymentTransition,paymentLegs,SCENARIOS,DEMO_BALANCE,TARIFF_VERSION} from '../shared/payments/core.mjs';
type Tx=Prisma.TransactionClient;
export class DemoError extends Error{constructor(public status:number,message:string){super(message)}}
function reject(status:number,message:string):never{throw new DemoError(status,message)}
const str=(n:bigint)=>checkedMinor(n).toString();
const clean=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=128&&x.trim()===x;
const validKey=(x:unknown):x is string=>clean(x)&&x.length>=8&&x.length<=80&&/^[a-zA-Z0-9_-]+$/.test(x);
async function locked<T>(userId:string,fn:(tx:Tx)=>Promise<T>){
 return prisma.$transaction(async tx=>{
 const rows=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "User" WHERE id=${userId} FOR UPDATE`;
 if(!rows.length)reject(401,'Unauthorized');
 return fn(tx);
 },{timeout:10000})
}
async function audit(tx:Tx,userId:string,action:string,resourceId:string){await tx.securityAudit.create({data:{actorId:userId,action,resourceId,outcome:'SUCCESS'}})}
async function notice(tx:Tx,userId:string,eventKey:string,kind:string){
 const settings=await tx.studentProtection.findUnique({where:{userId}});
 await tx.demoNotice.deleteMany({where:{userId,createdAt:{lt:noticeCutoff(new Date())}}});
 if(settings?.notify)await tx.demoNotice.upsert({where:{userId_eventKey:{userId,eventKey}},create:{userId,eventKey,kind},update:{}});
}
async function available(tx:Tx,userId:string){
 const [posted,pending]=await Promise.all([
 tx.demoPaymentJournal.aggregate({where:{payment:{userId}},_sum:{customerMinor:true}}),
 tx.demoPayment.findMany({where:{userId,status:'UNKNOWN'},select:{amountMinor:true,feeMinor:true},take:1001})
 ]);
 if(pending.length>1000)reject(409,'Demo limit');
 const balance=checkedMinor(parseMinor(DEMO_BALANCE)+(posted._sum.customerMinor??0n));
 const held=pending.reduce((n,p)=>n+p.amountMinor+p.feeMinor,0n);
 return {balanceMinor:str(balance),heldMinor:str(held),availableMinor:str(balance-held)};
}
// Only the owner's PERSONAL workspace can inform the guard. No family data is shared.
async function budget(tx:Tx,userId:string,workspaceId:string|null):Promise<ForecastInput|null>{
 if(!workspaceId)return null;
 const rows=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "Workspace" WHERE id=${workspaceId} AND type='PERSONAL' FOR SHARE`;
 const m=await tx.$queryRaw<{role:string}[]>`SELECT role::text AS role FROM "Membership" WHERE "userId"=${userId} AND "workspaceId"=${workspaceId} FOR SHARE`;
 if(!rows.length||m[0]?.role!=='OWNER')reject(404,'Personal workspace not found');
 const [cycle,plans,sum]=await Promise.all([
 tx.financeCycle.findUnique({where:{workspaceId}}),
 tx.financePlan.findMany({where:{workspaceId,status:'PENDING'},orderBy:{id:'asc'},take:1001}),
 tx.financePosting.aggregate({where:{account:{workspaceId,kind:'WALLET'},journal:{sealed:true}},_sum:{amountMinor:true}})
 ]);
 if(plans.length>1000)reject(409,'Plan limit');
 if(cycle)return {today:tashkentDate(),payday:cycle.payday,reserveMinor:str(cycle.reserveMinor),dailySpendMinor:str(cycle.dailySpendMinor),balanceMinor:str(sum._sum.amountMinor??0n),flows:plans.map(x=>({date:x.date,kind:x.kind,amountMinor:str(x.amountMinor)}))};
 // Never combine registers. An imported or already-used V2 workspace must not fall back to stale legacy data.
 const [imported,v2Entries,v2Plans,profile,entries,legacyPlans]=await Promise.all([
 tx.financeImport.findUnique({where:{workspaceId},select:{workspaceId:true}}),
 tx.financeJournal.count({where:{workspaceId}}),tx.financePlan.count({where:{workspaceId}}),
 tx.budgetProfile.findUnique({where:{workspaceId}}),
 tx.ledgerEntry.findMany({where:{workspaceId},select:{kind:true,amount:true},take:1001}),
 tx.plannedFlow.findMany({where:{workspaceId},select:{kind:true,amount:true,date:true},orderBy:{id:'asc'},take:367})
 ]);
 if(imported||v2Entries||v2Plans||!profile)return null;
 if(entries.length>1000||legacyPlans.length>366)reject(409,'Legacy budget capacity exceeded');
 const minor=(n:number)=>str(legacySomToMinor(n));
 const balance=entries.reduce((n,e)=>n+(e.kind==='INCOME'?legacySomToMinor(e.amount):-legacySomToMinor(e.amount)),legacySomToMinor(profile.openingBalance));
 return {today:tashkentDate(),payday:profile.payday,reserveMinor:minor(profile.reserve),dailySpendMinor:minor(profile.dailySpend),balanceMinor:str(balance),flows:legacyPlans.map(p=>({date:p.date,kind:p.kind,amountMinor:minor(p.amount)}))};
}
function paymentView(p:DemoPayment){return {id:p.id,destination:p.destination,scenario:p.scenario,workspaceId:p.workspaceId,amountMinor:str(p.amountMinor),feeMinor:str(p.feeMinor),totalMinor:str(p.amountMinor+p.feeMinor),tariffVersion:p.tariffVersion,status:p.status,billerStatus:p.billerStatus,settlementStatus:p.settlementStatus,expiresAt:p.expiresAt,createdAt:p.createdAt,simulated:true}}
async function guard(tx:Tx,p:DemoPayment){
 const [settings,funds,input]=await Promise.all([tx.studentProtection.findUnique({where:{userId:p.userId}}),available(tx,p.userId),budget(tx,p.userId,p.workspaceId)]);
 const now=new Date(),result=guardPayment({destination:p.destination,totalMinor:str(p.amountMinor+p.feeMinor),settings,now,forecastInput:input,availableMinor:funds.availableMinor});
 const secret=process.env.BETTER_AUTH_SECRET;if(!secret)reject(503,'Test signing key unavailable');
 const token=createHmac('sha256',secret).update(JSON.stringify(['oylik-demo-guard-v2',p.id,p.userId,p.tariffVersion,p.expiresAt.toISOString(),p.destination,str(p.amountMinor+p.feeMinor),input,funds,settings?.blockRisk??false,settings?.pauseUntil?.toISOString()??null,result])).digest('hex');
 return {...result,token};
}
async function move(tx:Tx,p:DemoPayment,status:string){
 const states:Record<string,[string,string]>={SUCCEEDED:['CONFIRMED','SETTLED'],FAILED:['FAILED','NOT_STARTED'],UNKNOWN:['UNKNOWN','PENDING'],REFUNDED:['REVERSED','REFUNDED'],CANCELLED:['NOT_STARTED','NOT_STARTED']};
 const [billerStatus,settlementStatus]=states[status];
 const next=await tx.demoPayment.update({where:{id:p.id},data:{status,billerStatus,settlementStatus}});
 if(status==='SUCCEEDED'||status==='REFUNDED'){
 const phase=status==='SUCCEEDED'?'CAPTURE':'REFUND';
 await tx.demoPaymentJournal.create({data:{paymentId:p.id,phase,...paymentLegs(str(p.amountMinor),str(p.feeMinor),phase)}});
 }
 await audit(tx,p.userId,'DEMO_PAYMENT_'+status,p.id);
 await notice(tx,p.userId,p.id+':'+status,'PAYMENT_'+status);
 return paymentView(next);
}
export async function paymentRead(userId:string){
 return locked(userId,async tx=>{
 const [funds,items,workspaces]=await Promise.all([available(tx,userId),tx.demoPayment.findMany({where:{userId},orderBy:{createdAt:'desc'},take:1000,include:{events:true,receipts:true}}),tx.membership.findMany({where:{userId,role:'OWNER',workspace:{type:'PERSONAL'}},select:{workspace:{select:{id:true,name:true}}},take:50})]);
 const sums=await tx.demoPaymentJournal.aggregate({where:{payment:{userId}},_sum:{customerMinor:true,clearingMinor:true,feeMinor:true}});
 const mismatches=items.filter(p=>{const capture=p.events.find(e=>e.phase==='CAPTURE'),refund=p.events.find(e=>e.phase==='REFUND'),mustCapture=['SUCCEEDED','REFUNDED'].includes(p.status),mustRefund=p.status==='REFUNDED';return !!capture!==mustCapture||!!refund!==mustRefund||p.events.some(e=>{const expected=paymentLegs(str(p.amountMinor),str(p.feeMinor),e.phase);return e.customerMinor!==expected.customerMinor||e.clearingMinor!==expected.clearingMinor||e.feeMinor!==expected.feeMinor})||p.receipts.some(r=>r.outcome!==(p.status==='REFUNDED'?'SUCCEEDED':p.status))}).length;
 return {...funds,simulated:true,items:items.slice(0,100).map(paymentView),workspaces:workspaces.map(x=>x.workspace),ledgerBalanced:(sums._sum.customerMinor??0n)+(sums._sum.clearingMinor??0n)+(sums._sum.feeMinor??0n)===0n,reconciliation:{scope:'all-demo-payments-up-to-1000',mismatches,receiptCount:items.reduce((n,p)=>n+p.receipts.length,0),unknown:items.filter(x=>x.status==='UNKNOWN').length,succeeded:items.filter(x=>x.status==='SUCCEEDED').length,failed:items.filter(x=>x.status==='FAILED').length,refunded:items.filter(x=>x.status==='REFUNDED').length,heldMinor:funds.heldMinor}};
 });
}
export async function paymentWrite(userId:string,b:Record<string,unknown>){
 return locked(userId,async tx=>{
 if(b.action==='quote'){
 if(!validKey(b.key)||typeof b.destination!=='string'||typeof b.scenario!=='string'||!SCENARIOS.includes(b.scenario)||!(b.workspaceId===null||b.workspaceId===undefined||clean(b.workspaceId)))reject(400,'Invalid quote');
 const q=quotePayment(b.destination,b.amountMinor);
 const workspaceId=clean(b.workspaceId)?b.workspaceId:null, destination=b.destination as string,scenario=b.scenario as string;
 const fingerprint=createHash('sha256').update(JSON.stringify([destination,scenario,workspaceId,q.amountMinor,q.tariffVersion])).digest('hex');
 const old=await tx.demoPayment.findUnique({where:{userId_requestKey:{userId,requestKey:b.key as string}}});
 if(old){if(old.fingerprint!==fingerprint)reject(409,'Idempotency conflict');return {payment:paymentView(old),guard:old.status==='QUOTED'?await guard(tx,old):null,replayed:true}}
 if(await tx.demoPayment.count({where:{userId}})>=1000)reject(409,'Demo limit');
 const p=await tx.demoPayment.create({data:{userId,requestKey:b.key as string,fingerprint,destination,scenario,workspaceId,amountMinor:parseMinor(q.amountMinor),feeMinor:parseMinor(q.feeMinor),tariffVersion:q.tariffVersion,expiresAt:new Date(Date.now()+300000)}});
 return {payment:paymentView(p),guard:await guard(tx,p),replayed:false};
 }
 if(!clean(b.id)||typeof b.action!=='string'||!['confirm','reconcile','webhook','refund','cancel'].includes(b.action))reject(400,'Invalid action');
 const p=await tx.demoPayment.findFirst({where:{id:b.id as string,userId}});
 if(!p)reject(404,'Not found');
 const current=p!;
 if(b.action==='confirm'){
 if(['UNKNOWN','SUCCEEDED','FAILED'].includes(current.status))return {payment:paymentView(current),replayed:true};
 if(current.status!=='QUOTED'||current.expiresAt<=new Date()||current.tariffVersion!==TARIFF_VERSION)reject(409,'Quote closed or expired');
 const g=await guard(tx,current);
 if(g.risk==='KNOWN_RISK_FIXTURE'||g.risk==='UNKNOWN')await notice(tx,userId,current.id+':risk','RISK_REVIEW');
 if(g.decision==='DENY'||(g.decision==='WARN'&&(b.acknowledge!==true||b.guardToken!==g.token))){
 await audit(tx,userId,'DEMO_PAYMENT_GUARD_'+g.decision,current.id);
 return {payment:paymentView(current),guard:g,blocked:true};
 }
 }
 if(b.action==='refund'&&current.status==='REFUNDED'||b.action==='cancel'&&current.status==='CANCELLED')return {payment:paymentView(current),replayed:true};
 if(b.action==='webhook'||b.action==='reconcile'){
  // No public provider endpoint: server generates and verifies a fixed synthetic event.
  const expected=current.scenario==='UNKNOWN_SUCCESS'?'SUCCEEDED':current.scenario==='UNKNOWN_FAIL'?'FAILED':null;
  if(!expected)reject(409,'No pending provider fixture');
  const key=b.action==='reconcile'?'fixture-final':b.eventKey;
  if(!validKey(key))reject(400,'Invalid event key');
  const event=JSON.stringify(['DEMO_PROVIDER_V1',current.id,key,expected,str(current.amountMinor),str(current.feeMinor)]);
  const secret=process.env.BETTER_AUTH_SECRET;if(!secret)reject(503,'Test signing key unavailable');
  const signature=signDemoEvent(secret,event);
  if(!verifyDemoEvent(secret,event,signature))reject(403,'Invalid demo signature');
  const fingerprint=createHash('sha256').update(event).digest('hex');
  const prior=await tx.demoWebhookReceipt.findUnique({where:{paymentId_eventKey:{paymentId:current.id,eventKey:key as string}}});
  if(prior){if(prior.fingerprint!==fingerprint)reject(409,'Event conflict');return {payment:paymentView(current),replayed:true}}
  if(current.status===expected||(expected==='SUCCEEDED'&&current.status==='REFUNDED'))return {payment:paymentView(current),replayed:true};
  if(current.status!=='UNKNOWN')reject(409,'Not pending');
  await tx.demoWebhookReceipt.create({data:{paymentId:current.id,eventKey:key as string,fingerprint,outcome:expected}});
  return {payment:await move(tx,current,expected),replayed:false};
 }
 const next=paymentTransition(current.status,b.action as string,current.scenario);
 if(!next)reject(409,'Invalid transition');
 return {payment:await move(tx,current,next!),replayed:false};
 });
}
export async function protectionRead(userId:string,subjectId:string|null,scope:string|null){
 return locked(userId,async tx=>{
 const now=new Date();
 if(subjectId&&subjectId!==userId){
 if(!scope||!['finance.summary.read','student.risk.read','student.notification.read','student.help.read'].includes(scope))reject(404,'Not found');
 const [subject,recipient,grant]=await Promise.all([
 tx.demoIdentity.findUnique({where:{userId:subjectId}}),tx.demoIdentity.findUnique({where:{userId}}),
 tx.consentGrant.findFirst({where:{subjectId,recipientId:userId,scope},orderBy:{revision:'desc'}})
 ]);
 if(!grant)reject(404,'Not found');
 // Re-read under row lock: consent revocation waits only for this already-started read.
 await tx.$queryRaw`SELECT id FROM "ConsentGrant" WHERE id=${grant!.id} FOR SHARE`;
 const g=await tx.consentGrant.findUnique({where:{id:grant!.id}});
 if(!canRequestConsent(subject,recipient,scope,new Date())||!activeConsent(g,subjectId,userId,scope,new Date()))reject(404,'Not found');
 const member=await tx.membership.findFirst({where:{userId:subjectId,role:'OWNER',workspace:{type:'PERSONAL'}},orderBy:{workspaceId:'asc'}});
 const input=['student.notification.read','student.help.read'].includes(scope)?null:await budget(tx,subjectId,member?.workspaceId??null);
 const settings=await tx.studentProtection.findUnique({where:{userId:subjectId}});
 const f=input?forecastMinor(input):null;
 let data:unknown;
 if(scope==='finance.summary.read')data=input&&f?{balanceMinor:input.balanceMinor,dailyLimitMinor:f.limitMinor}:null;
 else if(scope==='student.risk.read')data={risk:f?.risk??'NO_BUDGET',mode:'STUDENT'};
 else if(scope==='student.help.read')data=(await tx.demoHelpRequest.findMany({where:{userId:subjectId,status:'OPEN',createdAt:{gte:g!.acceptedAt!}},select:{category:true,amountMinor:true,createdAt:true},take:20})).map(x=>({...x,amountMinor:str(x.amountMinor)}));
 else {if(!settings?.notify)reject(404,'Not found');data=(await tx.demoNotice.findMany({where:{userId:subjectId,kind:'RISK_REVIEW',createdAt:{gte:new Date(Math.max(g!.acceptedAt!.getTime(),noticeCutoff(new Date()).getTime()))}},select:{kind:true,createdAt:true},orderBy:{createdAt:'desc'},take:30}))}
 await audit(tx,userId,'STUDENT_SCOPED_READ',g!.id);
 return {simulated:true,scope,data};
 }
 await tx.demoNotice.deleteMany({where:{userId,createdAt:{lt:noticeCutoff(now)}}});
 const [identity,settings,notices,grants,subscription,help,lessons]=await Promise.all([tx.demoIdentity.findUnique({where:{userId}}),tx.studentProtection.findUnique({where:{userId}}),tx.demoNotice.findMany({where:{userId},orderBy:{createdAt:'desc'},take:50}),tx.consentGrant.findMany({where:{recipientId:userId,status:'ACTIVE',expiresAt:{gt:now}},select:{subjectId:true,scope:true},take:50}),tx.demoSubscription.findUnique({where:{userId}}),tx.demoHelpRequest.findMany({where:{userId},orderBy:{createdAt:'desc'},take:50}),tx.demoLessonProgress.findMany({where:{userId},select:{lessonId:true}})]);
 const mode=studentMode(identity,now);
 return {simulated:true,mode,graduation:{mode,sharingAllowed:mode==='STUDENT',selfProtectionAvailable:true},settings:settings??{blockRisk:false,pauseUntil:null,notify:false},notices,grants,subscription:planFeatures(subscription?.plan??'FREE'),help:help.map(x=>({...x,amountMinor:str(x.amountMinor)})),completedLessons:lessons.map(x=>x.lessonId)};
 });
}
export async function protectionWrite(userId:string,b:Record<string,unknown>){
 return locked(userId,async tx=>{
 if(b.action==='subscription'){
 const features=planFeatures(b.plan);
 await tx.demoSubscription.upsert({where:{userId},create:{userId,plan:features.plan},update:{plan:features.plan}});
 await audit(tx,userId,'DEMO_SUBSCRIPTION_CHANGED',userId);return features;
 }
 if(b.action==='lesson'){
 const correct=lessonCorrect(b.lessonId,b.answer);
 if(correct)await tx.demoLessonProgress.upsert({where:{userId_lessonId:{userId,lessonId:b.lessonId as string}},create:{userId,lessonId:b.lessonId as string},update:{}});
 return {correct};
 }
 if(b.action==='help'){
 if(!validKey(b.key))reject(400,'Invalid key');
 const amountMinor=helpAmount(b.category,b.amountMinor),category=b.category as string;
 const old=await tx.demoHelpRequest.findUnique({where:{userId_requestKey:{userId,requestKey:b.key as string}}});
 if(old){if(old.amountMinor!==amountMinor||old.category!==category)reject(409,'Request conflict');return {id:old.id,replayed:true}}
 if(await tx.demoHelpRequest.count({where:{userId}})>=100)reject(409,'Help limit');
 const h=await tx.demoHelpRequest.create({data:{userId,requestKey:b.key as string,category,amountMinor}});
 await audit(tx,userId,'DEMO_HELP_CREATED',h.id);await notice(tx,userId,h.id+':help','HELP_CREATED');return {id:h.id,replayed:false};
 }
 if(b.action==='closeHelp'&&clean(b.id)){
 const h=await tx.demoHelpRequest.findFirst({where:{id:b.id,userId}});if(!h)reject(404,'Not found');
 if(h!.status==='CLOSED')return {ok:true,replayed:true};
 await tx.demoHelpRequest.update({where:{id:h!.id},data:{status:'CLOSED',closedAt:new Date()}});
 await audit(tx,userId,'DEMO_HELP_CLOSED',h!.id);return {ok:true};
 }
 if(b.action==='notificationSettings'){
 if(typeof b.notify!=='boolean')reject(400,'Invalid setting');
 await tx.studentProtection.upsert({where:{userId},create:{userId,notify:b.notify},update:{notify:b.notify}});
 if(!b.notify)await tx.demoNotice.deleteMany({where:{userId}});
 await audit(tx,userId,'DEMO_NOTIFICATION_SETTINGS',userId);return {ok:true};
 }
 if(b.action==='clearNotices'){
 await tx.demoNotice.deleteMany({where:{userId}});return {ok:true};
 }
 if(b.action==='settings'){
 if(typeof b.blockRisk!=='boolean'||typeof b.notify!=='boolean'||!([0,15,60,1440] as unknown[]).includes(b.pauseMinutes))reject(400,'Invalid setting');
 const old=await tx.studentProtection.findUnique({where:{userId}});
 const pauseUntil=b.pauseMinutes===0?null:new Date(Date.now()+Number(b.pauseMinutes)*60000);
 // A chosen pause cannot be shortened via this endpoint before expiry.
 if(old?.pauseUntil&&old.pauseUntil>new Date()&&(!pauseUntil||pauseUntil<old.pauseUntil))reject(409,'Pause remains active until expiry');
 const data={blockRisk:b.blockRisk as boolean,notify:b.notify as boolean,pauseUntil};
 await tx.studentProtection.upsert({where:{userId},create:{userId,...data},update:data});
 if(!data.notify)await tx.demoNotice.deleteMany({where:{userId}});
 await audit(tx,userId,'SELF_PROTECTION_SETTINGS',userId);return {ok:true};
 }
 if(b.action==='readNotice'&&clean(b.id)){
 const changed=await tx.demoNotice.updateMany({where:{id:b.id,userId,readAt:null},data:{readAt:new Date()}});
 return {ok:true,changed:changed.count===1};
 }
 reject(400,'Invalid action');
 });
}
