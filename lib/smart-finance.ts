import {Prisma,FinanceAccountKind} from '@prisma/client';
import {createHash} from 'node:crypto';
import {prisma} from './db';
import {positiveMinor,pair,balancedLegs,reverseLegs,nextBalance,legacyPreview,type Leg} from '../shared/finance/ledger.mjs';
import {parseMinor,checkedMinor} from '../shared/money.mjs';
import {forecastMinor,rescueMinor,simulatePurchase} from '../shared/finance/forecast.mjs';
import {isCivilDate,daysBetween,tashkentDate} from '../shared/dates.mjs';
type Tx=Prisma.TransactionClient;
type Actor={userId:string;workspaceId:string};
export class FinanceError extends Error{constructor(public status:number,message:string){super(message)}}
const reject=(status:number,message:string):never=>{throw new FinanceError(status,message)};
const validKey=(v:unknown):v is string=>typeof v==='string'&&v.length>=8&&v.length<=80&&/^[A-Za-z0-9_-]+$/.test(v)&&v.trim()===v;
const text=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=100;
const str=(n:bigint)=>checkedMinor(n).toString();
const defaults:[string,string,FinanceAccountKind][]=[['CASH','Asosiy hamyon','WALLET'],['INCOME','Daromad','INCOME'],['EXPENSE','Xarajat','EXPENSE'],['EQUITY','Boshlang‘ich kapital','EQUITY'],['DEBT','Qarz','LIABILITY']];
const amount=(v:unknown)=>{const n=positiveMinor(v);if(n>100000000000000n)reject(400,'Demo amount cap');return n};
const nonnegative=(v:unknown)=>{const n=parseMinor(v);if(n<0n||n>100000000000000n)reject(400,'Invalid demo amount');return n};
// Workspace lock serializes all V2 writes. Membership lock makes role changes wait
// for already-started transactions; a revoked member is denied on the next request.
async function locked<T>(actor:Actor,fn:(tx:Tx,role:string)=>Promise<T>):Promise<T>{
 return prisma.$transaction(async tx=>{
  const w=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "Workspace" WHERE "id"=${actor.workspaceId} FOR UPDATE`;
  if(!w.length)reject(404,'Not found');
  const m=await tx.$queryRaw<{role:string}[]>`SELECT "role"::text AS role FROM "Membership" WHERE "userId"=${actor.userId} AND "workspaceId"=${actor.workspaceId} FOR SHARE`;
  if(!m.length||!['OWNER','MEMBER'].includes(m[0].role))reject(404,'Not found');
  return fn(tx,m[0].role)
 },{timeout:10000});
}
const owner=(role:string)=>{if(role!=='OWNER')reject(403,'Owner only')};
async function balances(tx:Tx,workspaceId:string){
 const accounts=await tx.financeAccount.findMany({where:{workspaceId},orderBy:{code:'asc'},take:51});
 if(accounts.length>50)reject(409,'Account limit exceeded');
 const sums=await tx.financePosting.groupBy({by:['accountId'],where:{accountId:{in:accounts.map(a=>a.id)}},_sum:{amountMinor:true}});
 const values=new Map(sums.map(x=>[x.accountId,checkedMinor(x._sum.amountMinor??0n)]));
 return accounts.map(a=>({...a,balance:values.get(a.id)??0n}));
}
async function audit(tx:Tx,actor:Actor,action:string){await tx.securityAudit.create({data:{actorId:actor.userId,action,resourceId:actor.workspaceId,outcome:'SUCCESS'}})}
export async function readSmartFinance(actor:Actor,view:string|null,purchase:string|null){
 return locked(actor,async(tx,role)=>{
 const workspaceId=actor.workspaceId;
 if(view==='legacy'){
  owner(role);
  const [p,e,g]=await Promise.all([tx.budgetProfile.findUnique({where:{workspaceId}}),tx.ledgerEntry.findMany({where:{workspaceId},select:{amount:true,kind:true},take:10001}),tx.savingsGoal.findMany({where:{workspaceId},select:{saved:true},take:10001})]);
  if(e.length>10000||g.length>10000)reject(409,'Legacy preview limit');
  return {mode:'PREVIEW_ONLY',...legacyPreview(p?.openingBalance??0,e,g)};
 }
 const a=await balances(tx,workspaceId);
 const wallet=a.filter(x=>x.kind==='WALLET').reduce((s,x)=>s+x.balance,0n);
 const savings=a.filter(x=>x.kind==='SAVINGS').reduce((s,x)=>s+x.balance,0n);
 const debt=-a.filter(x=>x.kind==='LIABILITY').reduce((s,x)=>s+x.balance,0n);
 const [cycle,plans,journals]=await Promise.all([
 tx.financeCycle.findUnique({where:{workspaceId}}),
 tx.financePlan.findMany({where:{workspaceId},orderBy:{date:'asc'},take:1001}),
 tx.financeJournal.findMany({where:{workspaceId},orderBy:[{createdAt:'desc'},{id:'desc'}],take:30,include:{postings:{select:{accountId:true,amountMinor:true}},reversedBy:{select:{id:true}}}})
 ]);
 if(plans.length>1000)reject(409,'Plan limit exceeded');
 const cycleJSON=cycle?{payday:cycle.payday,reserveMinor:str(cycle.reserveMinor),dailySpendMinor:str(cycle.dailySpendMinor)}:null;
 const planJSON=plans.map(p=>({id:p.id,name:p.name,kind:p.kind,date:p.date,amountMinor:str(p.amountMinor)}));
 const input=cycleJSON?{...cycleJSON,today:tashkentDate(),balanceMinor:str(wallet),flows:planJSON}:null;
 if(purchase!==null&&!input)reject(409,'Set cycle first');
 const forecast=input?forecastMinor(input):null;
 return {mode:'V2_TEST_ONLY',role,initialized:defaults.every(([code])=>a.some(x=>x.code===code)),walletMinor:str(wallet),savingsMinor:str(savings),debtMinor:str(debt),accounts:a.map(({id,code,label,kind,balance})=>({id,code,label,kind,balanceMinor:str(balance)})),cycle:cycleJSON,plans:planJSON,forecast,rescue:forecast&&cycleJSON?rescueMinor(forecast,cycleJSON.dailySpendMinor):null,purchase:purchase!==null&&input?simulatePurchase(input,nonnegative(purchase).toString()):null,journals:journals.map(j=>({id:j.id,kind:j.kind,date:j.date,note:j.note,reversalOfId:j.reversalOfId,reversed:!!j.reversedBy,postings:j.postings.map(p=>({accountId:p.accountId,amountMinor:str(p.amountMinor)}))}))};
 });
}
export async function writeSmartFinance(actor:Actor,b:Record<string,unknown>){
 return locked(actor,async(tx,role)=>{
 const workspaceId=actor.workspaceId,action=b.action;
 if(action==='initialize'){
  owner(role);
  for(const [code,label,kind] of defaults)await tx.financeAccount.upsert({where:{workspaceId_code:{workspaceId,code}},create:{workspaceId,code,label,kind},update:{}});
  return {ok:true};
 }
 if(action==='account'){
  owner(role);
  if(!validKey(b.key)||!text(b.name)||!['WALLET','SAVINGS'].includes(String(b.kind)))reject(400,'Invalid account');
  const code=(b.kind==='WALLET'?'W:':'S:')+b.key,kind=b.kind as FinanceAccountKind,label=(b.name as string).trim();
  const old=await tx.financeAccount.findUnique({where:{workspaceId_code:{workspaceId,code}}});
  if(old){if(old.kind!==kind||old.label!==label)reject(409,'Idempotency conflict');return {id:old.id,replayed:true}}
  if(await tx.financeAccount.count({where:{workspaceId}})>=50)reject(409,'Account limit');
  const created=await tx.financeAccount.create({data:{workspaceId,code,label,kind}});
  await audit(tx,actor,'V2_ACCOUNT_CREATED');return {id:created.id,replayed:false};
 }
 if(action==='cycle'){
  owner(role);
  if(!isCivilDate(b.payday)||daysBetween(tashkentDate(),b.payday)<1||daysBetween(tashkentDate(),b.payday)>366)reject(400,'Invalid payday');
  const data={payday:b.payday as string,reserveMinor:nonnegative(b.reserveMinor),dailySpendMinor:nonnegative(b.dailySpendMinor)};
  await tx.financeCycle.upsert({where:{workspaceId},create:{workspaceId,...data},update:data});await audit(tx,actor,'V2_CYCLE_SET');return {ok:true};
 }
 if(action==='plan'){
  owner(role);
  if(!validKey(b.key)||!text(b.name)||!isCivilDate(b.date)||!['INCOME','EXPENSE'].includes(String(b.kind))||daysBetween(tashkentDate(),b.date)<0||daysBetween(tashkentDate(),b.date)>366)reject(400,'Invalid plan');
  const data={workspaceId,requestKey:b.key as string,name:(b.name as string).trim(),kind:b.kind as 'INCOME'|'EXPENSE',date:b.date as string,amountMinor:amount(b.amountMinor)};
  const old=await tx.financePlan.findUnique({where:{workspaceId_requestKey:{workspaceId,requestKey:data.requestKey}}});
  if(old){if(old.name!==data.name||old.kind!==data.kind||old.date!==data.date||old.amountMinor!==data.amountMinor)reject(409,'Idempotency conflict');return {id:old.id,replayed:true}}
  if(await tx.financePlan.count({where:{workspaceId}})>=1000)reject(409,'Plan limit');
  const created=await tx.financePlan.create({data});await audit(tx,actor,'V2_PLAN_CREATED');return {id:created.id,replayed:false};
 }
 if(!['income','expense','transfer','save','release','borrow','repay','reverse'].includes(String(action)))reject(400,'Unknown action');
 if(!['income','expense'].includes(String(action)))owner(role);
 if(!validKey(b.key)||!isCivilDate(b.date)||b.date>tashkentDate()||!text(b.note))reject(400,'Invalid journal request');
 const key=b.key as string,date=b.date as string,note=(b.note as string).trim(),kind=String(action);
 const value=kind==='reverse'?null:amount(b.amountMinor);
 const walletId=kind==='reverse'?null:typeof b.walletId==='string'?b.walletId:null;
 const targetId=['transfer','save','release'].includes(kind)&&typeof b.targetId==='string'?b.targetId:null;
 const reversalOfId=kind==='reverse'&&typeof b.journalId==='string'?b.journalId:null;
 const fingerprint=createHash('sha256').update(JSON.stringify([actor.userId,kind,date,note,value?.toString()??null,walletId,targetId,reversalOfId])).digest('hex');
 const old=await tx.financeJournal.findUnique({where:{workspaceId_requestKey:{workspaceId,requestKey:key}}});
 if(old){if(old.fingerprint!==fingerprint)reject(409,'Idempotency conflict');return {id:old.id,replayed:true}}
 if(await tx.financeJournal.count({where:{workspaceId}})>=5000)reject(409,'Demo journal limit');
 const a=await balances(tx,workspaceId);
 const find=(id:string|null,expected?:string)=>{const v=a.find(x=>x.id===id);if(!v||expected&&v.kind!==expected)reject(404,'Account not found');return v!};
 const system=(code:string)=>{const v=a.find(x=>x.code===code);if(!v)reject(409,'Initialize workspace first');return v!.id};
 let legs:Leg[];
 if(kind==='reverse'){
  const original=await tx.financeJournal.findFirst({where:{id:reversalOfId??'',workspaceId},include:{postings:true,reversedBy:true}});
  if(!original)reject(404,'Journal not found');
  if(original!.reversedBy||original!.reversalOfId)reject(409,'Already reversed or reversal');
  if(date<original!.date)reject(400,'Reversal date precedes original');
  legs=reverseLegs(original!.postings);
 }else{
  const wallet=find(walletId,'WALLET').id,n=value!;
  if(kind==='income')legs=pair(wallet,system('INCOME'),n);
  else if(kind==='expense')legs=pair(system('EXPENSE'),wallet,n);
  else if(kind==='transfer')legs=pair(find(targetId,'WALLET').id,wallet,n);
  else if(kind==='save')legs=pair(find(targetId,'SAVINGS').id,wallet,n);
  else if(kind==='release')legs=pair(wallet,find(targetId,'SAVINGS').id,n);
  else if(kind==='borrow')legs=pair(wallet,system('DEBT'),n);
  else legs=pair(system('DEBT'),wallet,n);
 }
 balancedLegs(legs);
 for(const leg of legs){const acc=find(leg.accountId);nextBalance(acc.kind,acc.balance,leg.amountMinor)}
 const journal=await tx.financeJournal.create({data:{workspaceId,actorId:actor.userId,requestKey:key,fingerprint,kind,date,note,reversalOfId,postings:{create:legs}},select:{id:true}});
 await audit(tx,actor,'V2_JOURNAL_'+kind.toUpperCase());return {id:journal.id,replayed:false};
 });
}
