import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {PrismaClient} from '@prisma/client';
import {isLocalTest} from '../shared/environment.mjs';
assert.ok(isLocalTest(process.env),'Isolated DB required');
const p=new PrismaClient(),id=()=>randomUUID();
try{
 const a=await p.workspace.create({data:{name:'DB invariant test',type:'PERSONAL'}});
 const b=await p.workspace.create({data:{name:'DB invariant other',type:'PERSONAL'}});
 const [cash,equity,other,extra]=await Promise.all([
 p.financeAccount.create({data:{workspaceId:a.id,code:'CASH',label:'Cash',kind:'WALLET'}}),
 p.financeAccount.create({data:{workspaceId:a.id,code:'EQ',label:'Equity',kind:'EQUITY'}}),
 p.financeAccount.create({data:{workspaceId:b.id,code:'CASH',label:'Other',kind:'WALLET'}}),
 p.financeAccount.create({data:{workspaceId:a.id,code:'EXTRA',label:'Extra',kind:'WALLET'}})]);
 async function journal(legs,{seal=true,kind='income',reversalOfId=null}={}){
 return p.$transaction(async tx=>{
 const j=await tx.financeJournal.create({data:{workspaceId:a.id,actorId:'synthetic-db-test',requestKey:id(),fingerprint:id(),kind,date:'2026-12-01',note:'Synthetic SQL test',reversalOfId,postings:{create:legs}}});
 if(seal)await tx.financeJournal.update({where:{id:j.id},data:{sealed:true}});
 return j;
 })}
 const legs=(x,y,n,m=-n)=>[{accountId:x.id,amountMinor:n},{accountId:y.id,amountMinor:m}];
 const good=await journal(legs(cash,equity,100n));
 await assert.rejects(journal(legs(cash,equity,5n,-4n)));
 await assert.rejects(journal(legs(cash,equity,5n),{seal:false}));
 await assert.rejects(journal([]));
 await assert.rejects(journal(legs(cash,equity,0n)));
 await assert.rejects(journal(legs(cash,other,5n)));
 await assert.rejects(journal(legs(equity,cash,101n)));
 await assert.rejects(p.financePosting.create({data:{journalId:good.id,accountId:extra.id,amountMinor:1n}}));
 await assert.rejects(p.financePosting.updateMany({where:{journalId:good.id},data:{amountMinor:200n}}));
 await assert.rejects(p.financePosting.deleteMany({where:{journalId:good.id}}));
 await assert.rejects(p.financeJournal.update({where:{id:good.id},data:{note:'changed'}}));
 await assert.rejects(p.financeJournal.delete({where:{id:good.id}}));
 await assert.rejects(p.financeAccount.update({where:{id:cash.id},data:{workspaceId:b.id}}));
 await assert.rejects(journal(legs(equity,cash,99n),{kind:'reverse',reversalOfId:good.id}));
 await journal(legs(equity,cash,100n),{kind:'reverse',reversalOfId:good.id});
 await assert.rejects(journal(legs(equity,cash,100n),{kind:'reverse',reversalOfId:good.id}));
 assert.equal(await p.financeJournal.count({where:{workspaceId:a.id}}),2);
 console.log('PASS PostgreSQL sealed append-only, balanced postings, cross-workspace denial, overdraft, exact reversal and rollback');
}finally{await p.$disconnect()}
