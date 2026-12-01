import {Prisma,DemoPayment} from '@prisma/client';
import {createHash} from 'node:crypto';
import {prisma} from './db';
import {parseMinor,checkedMinor} from '../shared/money.mjs';
import {forecastMinor,type ForecastInput} from '../shared/finance/forecast.mjs';
import {tashkentDate} from '../shared/dates.mjs';
import {canRequestConsent,activeConsent} from '../shared/security/consent.mjs';
import {studentMode,classifyDestination} from '../shared/protection/policy.mjs';
import {quotePayment,guardPayment,paymentTransition,paymentLegs,SCENARIOS,DEMO_BALANCE,TARIFF_VERSION} from '../shared/payments/core.mjs';
type Tx=Prisma.TransactionClient;
export class DemoError extends Error{constructor(public status:number,message:string){super(message)}}
const reject=(status:number,message:string):never=>{throw new DemoError(status,message)};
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
 tx.financePlan.findMany({where:{workspaceId,status:'PENDING'},take:1001}),
 tx.financePosting.aggregate({where:{account:{workspaceId,kind:'WALLET'},journal:{sealed:true}},_sum:{amountMinor:true}})
 ]);
 if(plans.length>1000)reject(409,'Plan limit');
 return cycle?{today:tashkentDate(),payday:cycle.payday,reserveMinor:str(cycle.reserveMinor),dailySpendMinor:str(cycle.dailySpendMinor),balanceMinor:str(sum._sum.amountMinor??0n),flows:plans.map(x=>({date:x.date,kind:x.kind,amountMinor:str(x.amountMinor)}))}:null;
}
function paymentView(p:DemoPayment){return {id:p.id,destination:p.destination,scenario:p.scenario,workspaceId:p.workspaceId,amountMinor:str(p.amountMinor),feeMinor:str(p.feeMinor),totalMinor:str(p.amountMinor+p.feeMinor),tariffVersion:p.tariffVersion,status:p.status,billerStatus:p.billerStatus,settlementStatus:p.settlementStatus,expiresAt:p.expiresAt,createdAt:p.createdAt,simulated:true}}
async function guard(tx:Tx,p:DemoPayment){
 const [settings,funds,input]=await Promise.all([tx.studentProtection.findUnique({where:{userId:p.userId}}),available(tx,p.userId),budget(tx,p.userId,p.workspaceId)]);
 return guardPayment({destination:p.destination,totalMinor:str(p.amountMinor+p.feeMinor),settings,now:new Date(),forecastInput:input,availableMinor:funds.availableMinor});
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
 const [funds,items,workspaces]=await Promise.all([available(tx,userId),tx.demoPayment.findMany({where:{userId},orderBy:{createdAt:'desc'},take:100}),tx.membership.findMany({where:{userId,role:'OWNER',workspace:{type:'PERSONAL'}},select:{workspace:{select:{id:true,name:true}}},take:50})]);
 const sums=await tx.demoPaymentJournal.aggregate({where:{payment:{userId}},_sum:{customerMinor:true,clearingMinor:true,feeMinor:true}});
 return {...funds,simulated:true,items:items.map(paymentView),workspaces:workspaces.map(x=>x.workspace),ledgerBalanced:(sums._sum.customerMinor??0n)+(sums._sum.clearingMinor??0n)+(sums._sum.feeMinor??0n)===0n};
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
 if(!clean(b.id)||typeof b.action!=='string'||!['confirm','reconcile','refund','cancel'].includes(b.action))reject(400,'Invalid action');
 const p=await tx.demoPayment.findFirst({where:{id:b.id as string,userId}});
 if(!p)reject(404,'Not found');
 const current=p!;
 if(b.action==='confirm'){
 if(['UNKNOWN','SUCCEEDED','FAILED'].includes(current.status))return {payment:paymentView(current),replayed:true};
 if(current.status!=='QUOTED'||current.expiresAt<=new Date()||current.tariffVersion!==TARIFF_VERSION)reject(409,'Quote closed or expired');
 const g=await guard(tx,current);
 if(g.decision==='DENY'||(g.decision==='WARN'&&b.acknowledge!==true)){
 await audit(tx,userId,'DEMO_PAYMENT_GUARD_'+g.decision,current.id);
 if(g.risk==='KNOWN_RISK_FIXTURE'||g.risk==='UNKNOWN')await notice(tx,userId,current.id+':risk','RISK_REVIEW');
 return {payment:paymentView(current),guard:g,blocked:true};
 }
 }
 if(b.action==='refund'&&current.status==='REFUNDED'||b.action==='cancel'&&current.status==='CANCELLED'||b.action==='reconcile'&&current.scenario.startsWith('UNKNOWN')&&['SUCCEEDED','FAILED'].includes(current.status))return {payment:paymentView(current),replayed:true};
 const next=paymentTransition(current.status,b.action as string,current.scenario);
 if(!next)reject(409,'Invalid transition');
 return {payment:await move(tx,current,next!),replayed:false};
 });
}
export async function protectionRead(userId:string,subjectId:string|null,scope:string|null){
 return locked(userId,async tx=>{
 const now=new Date();
 if(subjectId&&subjectId!==userId){
 if(!scope||!['finance.summary.read','student.risk.read','student.notification.read'].includes(scope))reject(404,'Not found');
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
 const input=scope==='student.notification.read'?null:await budget(tx,subjectId,member?.workspaceId??null);
 const settings=await tx.studentProtection.findUnique({where:{userId:subjectId}});
 const f=input?forecastMinor(input):null;
 let data:unknown;
 if(scope==='finance.summary.read')data=input&&f?{balanceMinor:input.balanceMinor,dailyLimitMinor:f.limitMinor}:null;
 else if(scope==='student.risk.read')data={risk:f?.risk??'NO_BUDGET',mode:'STUDENT'};
 else {if(!settings?.notify)reject(404,'Not found');data=(await tx.demoNotice.findMany({where:{userId:subjectId,kind:'RISK_REVIEW',createdAt:{gte:g!.acceptedAt!}},select:{kind:true,createdAt:true},orderBy:{createdAt:'desc'},take:30}))}
 await audit(tx,userId,'STUDENT_SCOPED_READ',g!.id);
 return {simulated:true,scope,data};
 }
 const [identity,settings,notices,grants]=await Promise.all([tx.demoIdentity.findUnique({where:{userId}}),tx.studentProtection.findUnique({where:{userId}}),tx.demoNotice.findMany({where:{userId},orderBy:{createdAt:'desc'},take:50}),tx.consentGrant.findMany({where:{recipientId:userId,status:'ACTIVE',expiresAt:{gt:now}},select:{subjectId:true,scope:true},take:50})]);
 return {simulated:true,mode:studentMode(identity,now),settings:settings??{blockRisk:false,pauseUntil:null,notify:false},notices,grants};
 });
}
export async function protectionWrite(userId:string,b:Record<string,unknown>){
 return locked(userId,async tx=>{
 if(b.action==='settings'){
 if(typeof b.blockRisk!=='boolean'||typeof b.notify!=='boolean'||!([0,15,60,1440] as unknown[]).includes(b.pauseMinutes))reject(400,'Invalid setting');
 const old=await tx.studentProtection.findUnique({where:{userId}});
 const pauseUntil=b.pauseMinutes===0?null:new Date(Date.now()+Number(b.pauseMinutes)*60000);
 // A chosen pause cannot be shortened via this endpoint before expiry.
 if(old?.pauseUntil&&old.pauseUntil>new Date()&&(!pauseUntil||pauseUntil<old.pauseUntil))reject(409,'Pause remains active until expiry');
 const data={blockRisk:b.blockRisk as boolean,notify:b.notify as boolean,pauseUntil};
 await tx.studentProtection.upsert({where:{userId},create:{userId,...data},update:data});
 await audit(tx,userId,'SELF_PROTECTION_SETTINGS',userId);return {ok:true};
 }
 if(b.action==='readNotice'&&clean(b.id)){
 const changed=await tx.demoNotice.updateMany({where:{id:b.id,userId,readAt:null},data:{readAt:new Date()}});
 return {ok:true,changed:changed.count===1};
 }
 reject(400,'Invalid action');
 });
}
