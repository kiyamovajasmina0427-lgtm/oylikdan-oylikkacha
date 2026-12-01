import {checkedMinor,parseMinor,legacySomToMinor} from '../money.mjs';
export const ASSET_KINDS=Object.freeze(['WALLET','SAVINGS']);
export function positiveMinor(value){const n=parseMinor(value);if(n<=0n)throw new RangeError('Amount must be positive');return n}
export function balancedLegs(legs){
 if(!Array.isArray(legs)||legs.length<2||legs.length>20)throw new RangeError('Invalid posting count');
 const ids=new Set();let total=0n;
 for(const leg of legs){if(typeof leg.accountId!=='string'||!leg.accountId||ids.has(leg.accountId)||checkedMinor(leg.amountMinor)===0n)throw new RangeError('Invalid posting');ids.add(leg.accountId);total+=leg.amountMinor}
 if(total!==0n)throw new RangeError('Unbalanced journal');return legs;
}
export function pair(debit,credit,amount){
 checkedMinor(amount);if(amount<=0n)throw new RangeError('Nonpositive amount');
 return balancedLegs([{accountId:debit,amountMinor:amount},{accountId:credit,amountMinor:-amount}])
}
export function reverseLegs(legs){return balancedLegs(legs.map(x=>({accountId:x.accountId,amountMinor:checkedMinor(-x.amountMinor)})))}
export function nextBalance(kind,balance,delta){
 const n=checkedMinor(checkedMinor(balance)+checkedMinor(delta));
 if(ASSET_KINDS.includes(kind)&&n<0n)throw new RangeError('Insufficient tracked funds');
 if(kind==='LIABILITY'&&n>0n)throw new RangeError('Repayment exceeds debt');
 return n;
}
export function legacyPreview(opening,entries,goals=[]){
 const start=legacySomToMinor(opening);let income=0n,expense=0n,claimed=0n;
 for(const e of entries){const n=legacySomToMinor(e.amount);if(n<=0n||!['INCOME','EXPENSE'].includes(e.kind))throw new RangeError('Invalid legacy entry');if(e.kind==='INCOME')income+=n;else expense+=n}
 for(const g of goals){const n=legacySomToMinor(g.saved);if(n<0n)throw new RangeError('Invalid legacy goal');claimed+=n}
 return {openingMinor:start.toString(),incomeMinor:checkedMinor(income).toString(),expenseMinor:checkedMinor(expense).toString(),balanceMinor:checkedMinor(start+income-expense).toString(),unfundedGoalClaimsMinor:checkedMinor(claimed).toString(),entries:entries.length};
}
