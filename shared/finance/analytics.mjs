import {parseMinor,checkedMinor} from '../money.mjs';
import {addDays,isCivilDate} from '../dates.mjs';
const str=n=>checkedMinor(n).toString();
export function splitMinor(totalMinor,incomesMinor,mode='proportional'){
 const total=parseMinor(totalMinor);
 if(total<0n||!Array.isArray(incomesMinor)||incomesMinor.length<2||incomesMinor.length>20||!['equal','proportional'].includes(mode))throw new RangeError('Invalid contribution');
 const incomes=incomesMinor.map(parseMinor);if(incomes.some(x=>x<0n))throw new RangeError('Negative income');
 const weights=mode==='equal'?incomes.map(()=>1n):incomes,sum=weights.reduce((a,b)=>a+b,0n);
 if(sum===0n)throw new RangeError('Zero total income');
 const rows=weights.map((w,i)=>({i,amount:total*w/sum,remainder:total*w%sum}));
 const left=Number(total-rows.reduce((a,b)=>a+b.amount,0n));
 const order=[...rows].sort((a,b)=>a.remainder===b.remainder?a.i-b.i:a.remainder>b.remainder?-1:1);
 for(let i=0;i<left;i++)order[i].amount++;
 return rows.map((r,i)=>({amountMinor:str(r.amount),exceedsIncome:r.amount>incomes[i]}));
}
export function expenseAnalytics(rows,today){
 if(!isCivilDate(today)||!Array.isArray(rows)||rows.length>10000)throw new RangeError('Invalid analytics');
 const start=addDays(today,-29),groups=new Map();let total=0n;
 for(const r of rows){
  if(!isCivilDate(r.date)||typeof r.category!=='string')throw new RangeError('Invalid expense');
  const n=parseMinor(r.amountMinor);if(r.date<start||r.date>today)continue;
  const category=r.category.trim().toLocaleLowerCase('uz').slice(0,100)||'boshqa';
  const x=groups.get(category)||{category,net:0n,count:0,small:0,smallAmount:0n};
  x.net+=n;total+=n;
  if(n>0n&&!r.reversed){x.count++;if(n<=5000000n){x.small++;x.smallAmount+=n}}
  groups.set(category,x)
 }
 const categories=[...groups.values()].sort((a,b)=>a.net===b.net?a.category.localeCompare(b.category):a.net>b.net?-1:1).map(x=>({category:x.category,netMinor:str(x.net),count:x.count,smallCount:x.small,smallMinor:str(x.smallAmount)}));
 return {start,end:today,totalMinor:str(total),categories,repeatedSmall:categories.filter(x=>x.smallCount>=3)};
}
export function goalProgress(balanceMinor,targetMinor){
 const balance=parseMinor(balanceMinor),target=parseMinor(targetMinor);
 if(balance<0n||target<=0n)throw new RangeError('Invalid goal');
 return {remainingMinor:str(target>balance?target-balance:0n),percent:Number(balance>=target?100n:balance*100n/target)};
}
