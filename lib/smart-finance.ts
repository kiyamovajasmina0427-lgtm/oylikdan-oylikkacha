import {Prisma,FinanceAccountKind} from '@prisma/client';
import {createHash} from 'node:crypto';
import {prisma} from './db';
import {positiveMinor,pair,balancedLegs,reverseLegs,nextBalance,legacyPreview,type Leg} from '../shared/finance/ledger.mjs';
import {adviceSet} from '../shared/finance/advice.mjs';
import {expenseAnalytics,goalProgress} from '../shared/finance/analytics.mjs';
import {parseMinor,checkedMinor,legacySomToMinor} from '../shared/money.mjs';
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
async function snapshot(tx:Tx,workspaceId:string){
 const [p,e,g,plans]=await Promise.all([
 tx.budgetProfile.findUnique({where:{workspaceId}}),
 tx.ledgerEntry.findMany({where:{workspaceId},orderBy:{id:'asc'},take:10001}),
 tx.savingsGoal.findMany({where:{workspaceId},orderBy:{id:'asc'},take:10001}),
 tx.plannedFlow.findMany({where:{workspaceId},orderBy:{id:'asc'},take:1001})
 ]);
 if(e.length>10000||g.length>45||plans.length>1000)reject(409,'Legacy preview limit');
 const preview=legacyPreview(p?.openingBalance??0,e,g);
 const sourceHash=createHash('sha256').update(JSON.stringify([p,e,g,plans])).digest('hex');
 return {p,e,g,plans,preview,sourceHash};
}
async function seal(tx:Tx,id:string){await tx.financeJournal.update({where:{id},data:{sealed:true}})}
async function init(tx:Tx,workspaceId:string){for(const [code,label,kind] of defaults)await tx.financeAccount.upsert({where:{workspaceId_code:{workspaceId,code}},create:{workspaceId,code,label,kind},update:{}})}
export async function readSmartFinance(actor:Actor,view:string|null,purchase:string|null){
 return locked(actor,async(tx,role)=>{
 const workspaceId=actor.workspaceId;
 if(view==='legacy'||view==='reconcile'){
  owner(role);
  const snap=await snapshot(tx,workspaceId),record=await tx.financeImport.findUnique({where:{workspaceId},include:{openingJournal:{include:{postings:{include:{account:true}}}}}});
  if(view==='legacy')return {mode:'PREVIEW_ONLY',...snap.preview,sourceHash:snap.sourceHash,imported:!!record,planCount:snap.plans.length,goalCount:snap.g.length};
  const a=await balances(tx,workspaceId),trial=a.reduce((sum,x)=>sum+x.balance,0n);
  const importedCash=record?.openingJournal?.postings.filter(p=>p.account.code==='CASH').reduce((sum,p)=>sum+p.amountMinor,0n)??0n;
  return {mode:'RECONCILIATION',imported:!!record,sourceMatches:!!record&&record.sourceHash===snap.sourceHash,openingMatches:!!record&&record.openingMinor===importedCash&&record.openingMinor.toString()===snap.preview.balanceMinor,trialBalanced:trial===0n,legacyBalanceMinor:snap.preview.balanceMinor,importedOpeningMinor:record?str(record.openingMinor):null};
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
 const planJSON=plans.map(p=>({id:p.id,name:p.name,kind:p.kind,date:p.date,amountMinor:str(p.amountMinor),status:p.status}));
 const input=cycleJSON?{...cycleJSON,today:tashkentDate(),balanceMinor:str(wallet),flows:planJSON.filter(p=>p.status==='PENDING')}:null;
 if(purchase!==null&&!input)reject(409,'Set cycle first');
 const forecast=input?forecastMinor(input):null;
 const expensePostings=await tx.financePosting.findMany({where:{account:{workspaceId,kind:'EXPENSE'},journal:{sealed:true}},include:{journal:{include:{reversedBy:{select:{id:true}}}}},take:10001});
 const analytics=expenseAnalytics(expensePostings.map(p=>({date:p.journal.date,category:p.journal.category,amountMinor:str(p.amountMinor),reversed:!!p.journal.reversedBy})),tashkentDate());
 const rescue=forecast&&cycleJSON?rescueMinor(forecast,cycleJSON.dailySpendMinor):null;
 return {mode:'V2_TEST_ONLY',advice:adviceSet(forecast,analytics,rescue),role,initialized:defaults.every(([code])=>a.some(x=>x.code===code)),walletMinor:str(wallet),savingsMinor:str(savings),debtMinor:str(debt),analytics,accounts:a.map(({id,code,label,kind,balance,targetMinor})=>({id,code,label,kind,balanceMinor:str(balance),targetMinor:targetMinor===null?null:str(targetMinor),goal:targetMinor===null?null:goalProgress(str(balance),str(targetMinor))})),cycle:cycleJSON,plans:planJSON,forecast,rescue,purchase:purchase!==null&&input?simulatePurchase(input,nonnegative(purchase).toString()):null,journals:journals.map(j=>({id:j.id,kind:j.kind,date:j.date,note:j.note,reversalOfId:j.reversalOfId,reversed:!!j.reversedBy,postings:j.postings.map(p=>({accountId:p.accountId,amountMinor:str(p.amountMinor)}))}))};
 });
}
export async function writeSmartFinance(actor:Actor,b:Record<string,unknown>){
 return locked(actor,async(tx,role)=>{
 const workspaceId=actor.workspaceId,action=b.action;
 if(action==='initialize'){
  owner(role);
  await init(tx,workspaceId);
  return {ok:true};
 }
 if(action==='importLegacy'){
  owner(role);
  const old=await tx.financeImport.findUnique({where:{workspaceId}});
  if(old){if(old.sourceHash!==b.sourceHash)reject(409,'Import fingerprint conflict');return {ok:true,replayed:true}}
  if(typeof b.sourceHash!=='string'||!/^[a-f0-9]{64}$/.test(b.sourceHash))reject(400,'Preview required');
  if(await tx.financeJournal.count({where:{workspaceId}})||await tx.financePlan.count({where:{workspaceId}})||await tx.financeCycle.findUnique({where:{workspaceId}})||await tx.financeAccount.count({where:{workspaceId,code:{notIn:defaults.map(x=>x[0])}}}))reject(409,'V2 not empty');
  const s=await snapshot(tx,workspaceId);
  if(s.sourceHash!==b.sourceHash)reject(409,'Legacy changed; refresh preview');
  const opening=parseMinor(s.preview.balanceMinor);
  if(opening<0n)reject(409,'Negative closing balance requires review');
  await init(tx,workspaceId);
  const a=await balances(tx,workspaceId),cash=a.find(x=>x.code==='CASH')!,equity=a.find(x=>x.code==='EQUITY')!;
  let openingJournalId:string|null=null;
  if(opening>0n){
   const legs=pair(cash.id,equity.id,opening);
   const j=await tx.financeJournal.create({data:{workspaceId,actorId:actor.userId,requestKey:'import:opening',fingerprint:s.sourceHash,kind:'opening',date:tashkentDate(),note:'Legacy closing balance',postings:{create:legs}},select:{id:true}});
   await seal(tx,j.id);openingJournalId=j.id;
  }
  for(const p of s.plans){if(!isCivilDate(p.date)||p.amount<=0)reject(409,'Invalid legacy plan');await tx.financePlan.create({data:{workspaceId,requestKey:'import:'+p.id,name:p.name,kind:p.kind,date:p.date,amountMinor:legacySomToMinor(p.amount)}})}
  for(const g of s.g){if(g.target<=0||g.saved<0||g.saved>g.target)reject(409,'Invalid legacy goal');await tx.financeAccount.create({data:{workspaceId,code:'S:import:'+g.id,label:g.name,kind:'SAVINGS',targetMinor:legacySomToMinor(g.target)}})}
  if(s.p&&isCivilDate(s.p.payday)&&daysBetween(tashkentDate(),s.p.payday)>0&&daysBetween(tashkentDate(),s.p.payday)<=366)await tx.financeCycle.create({data:{workspaceId,payday:s.p.payday,reserveMinor:legacySomToMinor(s.p.reserve),dailySpendMinor:legacySomToMinor(s.p.dailySpend)}});
  await tx.financeImport.create({data:{workspaceId,sourceHash:s.sourceHash,openingMinor:opening,legacyGoalClaimsMinor:parseMinor(s.preview.unfundedGoalClaimsMinor),entryCount:s.e.length,planCount:s.plans.length,goalCount:s.g.length,openingJournalId}});
  await audit(tx,actor,'V2_LEGACY_IMPORTED');return {ok:true,replayed:false};
 }
 if(action==='settlePlan'||action==='cancelPlan'){
  owner(role);
  if(typeof b.planId!=='string')reject(400,'Invalid plan');
  const p=await tx.financePlan.findFirst({where:{id:b.planId as string,workspaceId}});
  if(!p)reject(404,'Plan not found');
  if(action==='cancelPlan'){
   if(p!.status==='CANCELLED')return {ok:true,replayed:true};
   if(p!.status!=='PENDING')reject(409,'Plan closed');
   await tx.financePlan.update({where:{id:p!.id},data:{status:'CANCELLED'}});await audit(tx,actor,'V2_PLAN_CANCELLED');return {ok:true};
  }
  if(p!.status==='SETTLED'){
   const j=await tx.financeJournal.findUnique({where:{id:p!.settledJournalId!},include:{postings:{include:{account:true}}}});
   if(!j?.postings.some(x=>x.account.kind==='WALLET'&&x.accountId===b.walletId))reject(409,'Settlement conflict');
   return {id:p!.settledJournalId,replayed:true};
  }
  if(p!.status!=='PENDING')reject(409,'Plan closed');
  const a=await balances(tx,workspaceId),wallet=a.find(x=>x.id===b.walletId&&x.kind==='WALLET'),counter=a.find(x=>x.code===p!.kind);
  if(!wallet||!counter)reject(404,'Account not found');
  const legs=p!.kind==='INCOME'?pair(wallet!.id,counter!.id,p!.amountMinor):pair(counter!.id,wallet!.id,p!.amountMinor);
  for(const leg of legs){const acc=a.find(x=>x.id===leg.accountId)!;nextBalance(acc.kind,acc.balance,leg.amountMinor)}
  const j=await tx.financeJournal.create({data:{workspaceId,actorId:actor.userId,requestKey:'settle:'+p!.id,fingerprint:createHash('sha256').update(p!.id+':'+wallet!.id).digest('hex'),kind:p!.kind==='INCOME'?'income':'expense',category:'Rejalashtirilgan',date:tashkentDate(),note:p!.name,postings:{create:legs}},select:{id:true}});
  await seal(tx,j.id);await tx.financePlan.update({where:{id:p!.id},data:{status:'SETTLED',settledJournalId:j.id}});await audit(tx,actor,'V2_PLAN_SETTLED');return {id:j.id,replayed:false};
 }
 if(action==='account'){
  owner(role);
  if(!validKey(b.key)||!text(b.name)||!['WALLET','SAVINGS'].includes(String(b.kind)))reject(400,'Invalid account');
  const code=(b.kind==='WALLET'?'W:':'S:')+b.key,kind=b.kind as FinanceAccountKind,label=(b.name as string).trim();
  const targetMinor=b.targetMinor===undefined?null:kind==='SAVINGS'?amount(b.targetMinor):reject(400,'Only savings targets');
  const old=await tx.financeAccount.findUnique({where:{workspaceId_code:{workspaceId,code}}});
  if(old){if(old.kind!==kind||old.label!==label||old.targetMinor!==targetMinor)reject(409,'Idempotency conflict');return {id:old.id,replayed:true}}
  if(await tx.financeAccount.count({where:{workspaceId}})>=50)reject(409,'Account limit');
  const created=await tx.financeAccount.create({data:{workspaceId,code,label,kind,targetMinor}});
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
 let category=b.category===undefined?'Boshqa':text(b.category)?(b.category as string).trim():reject(400,'Invalid category');
 const value=kind==='reverse'?null:amount(b.amountMinor);
 const walletId=kind==='reverse'?null:typeof b.walletId==='string'?b.walletId:null;
 const targetId=['transfer','save','release'].includes(kind)&&typeof b.targetId==='string'?b.targetId:null;
 const reversalOfId=kind==='reverse'&&typeof b.journalId==='string'?b.journalId:null;
 const fingerprint=createHash('sha256').update(JSON.stringify([actor.userId,kind,date,note,category,value?.toString()??null,walletId,targetId,reversalOfId])).digest('hex');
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
  if(original!.reversedBy||original!.reversalOfId||original!.kind==='opening')reject(409,'Already reversed or reversal');
  if(date<original!.date)reject(400,'Reversal date precedes original');
  category=original!.category;legs=reverseLegs(original!.postings);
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
 const journal=await tx.financeJournal.create({data:{workspaceId,actorId:actor.userId,requestKey:key,fingerprint,kind,date,note,category,reversalOfId,postings:{create:legs}},select:{id:true}});
 await seal(tx,journal.id);
 if(reversalOfId)await tx.financePlan.updateMany({where:{workspaceId,settledJournalId:reversalOfId,status:'SETTLED'},data:{status:'REVERSED'}});
 await audit(tx,actor,'V2_JOURNAL_'+kind.toUpperCase());return {id:journal.id,replayed:false};
 });
}
