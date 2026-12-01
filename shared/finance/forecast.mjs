import {parseMinor,checkedMinor,feeMinor} from '../money.mjs';
import {daysBetween,addDays,isCivilDate} from '../dates.mjs';
const nonnegative=x=>{const n=parseMinor(x);if(n<0n)throw new RangeError('Negative forecast input');return n};
const max0=n=>n>0n?n:0n;
const str=n=>checkedMinor(n).toString();
export function forecastMinor({balanceMinor,reserveMinor,dailySpendMinor,today,payday,flows=[],stressBps=1000}){
 const initial=parseMinor(balanceMinor),reserve=nonnegative(reserveMinor),daily=nonnegative(dailySpendMinor),days=daysBetween(today,payday);
 if(!Number.isInteger(stressBps)||stressBps<0||stressBps>10000||!Array.isArray(flows)||flows.length>10000)throw new RangeError('Invalid forecast');
 const buckets=new Map();
 for(const f of flows){if(!isCivilDate(f.date)||!['INCOME','EXPENSE'].includes(f.kind))throw new RangeError('Invalid flow');const n=nonnegative(f.amountMinor);if(f.date>=payday||(f.date<today&&f.kind==='INCOME'))continue;const date=f.date<today?today:f.date;const x=buckets.get(date)||{income:0n,expense:0n};if(f.kind==='INCOME')x.income=checkedMinor(x.income+n);else x.expense=checkedMinor(x.expense+n);buckets.set(date,x)}
 if(days<1||days>366)return {days:0,limitMinor:'0',risk:'NO_CYCLE',firstShortfall:null,firstReserveBreach:null,unfundedMinor:str(max0(reserve-initial)),endBalanceMinor:str(initial),conservativeEndMinor:str(initial),stressEndMinor:str(initial),rows:[]};
 let expected=initial,conservative=initial,stress=initial,limit=null,firstShortfall=null,firstReserveBreach=null;const rows=[];
 for(let i=0;i<days;i++){
  const date=addDays(today,i),x=buckets.get(date)||{income:0n,expense:0n};
  conservative=checkedMinor(conservative-x.expense);
  const candidate=max0(conservative-reserve)/BigInt(i+1);limit=limit===null||candidate<limit?candidate:limit;
  // Expenses first: do not hide intraday cash shortfalls behind planned income.
  const low=checkedMinor(expected-x.expense-daily);
  if(low<0n&&!firstShortfall)firstShortfall=date;
  if(low<reserve&&!firstReserveBreach)firstReserveBreach=date;
  expected=checkedMinor(low+x.income);
  stress=checkedMinor(stress-x.expense-feeMinor(x.expense,stressBps)-daily-feeMinor(daily,stressBps));
  rows.push({date,incomeMinor:str(x.income),expenseMinor:str(x.expense),expectedMinor:str(expected),conservativeMinor:str(conservative),stressMinor:str(stress)});
 }
 const unfunded=max0(reserve-conservative);
 return {days,limitMinor:str(limit??0n),risk:firstShortfall?'SHORTFALL':firstReserveBreach?'RESERVE':unfunded>0n?'UNFUNDED':'OK',firstShortfall,firstReserveBreach,unfundedMinor:str(unfunded),endBalanceMinor:str(expected),conservativeEndMinor:str(conservative),stressEndMinor:str(stress),rows};
}
export function simulatePurchase(input,amountMinor){
 const amount=nonnegative(amountMinor),before=forecastMinor(input),after=forecastMinor({...input,balanceMinor:str(parseMinor(input.balanceMinor)-amount)});
 return {before,after,withinReserve:parseMinor(input.balanceMinor)-amount>=parseMinor(input.reserveMinor)&&after.unfundedMinor==='0'&&after.days>0};
}
export function rescueMinor(f,currentDailyMinor){
 const current=nonnegative(currentDailyMinor),limit=nonnegative(f.limitMinor),target=f.days===0?current:current<limit?current:limit,cut=current-target;
 return {status:f.days===0?'NO_CYCLE':f.unfundedMinor!=='0'?'UNFUNDED':cut>0n?'CUT_DISCRETIONARY':'KEEP',targetMinor:str(target),dailyCutMinor:str(cut),totalCutMinor:str(cut*BigInt(f.days)),unfundedMinor:f.unfundedMinor};
}
