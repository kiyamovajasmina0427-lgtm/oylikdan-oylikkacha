export function forecast({balance,reserve,today,payday,flows=[],dailySpend=0}){
 const dateOK=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T00:00:00Z"))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
 const cash=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Number.isSafeInteger(balance)||!cash(reserve)||!cash(dailySpend)||!dateOK(today)||!dateOK(payday)||!Array.isArray(flows)||flows.some(x=>!dateOK(x.date)||!cash(x.amount)||!["INCOME","EXPENSE"].includes(x.kind)))throw Error("Invalid forecast input");
 const start=Date.parse(today),days=(Date.parse(payday)-start)/86400000;
 if(days<1||days>366)return {days:0,limit:0,rows:[],risk:"NO_CYCLE",firstShortfall:null,firstReserveBreach:null,endBalance:balance,unfunded:Math.max(0,reserve-balance)};
 let expected=balance,conservative=balance,limit=Infinity,firstShortfall=null,firstReserveBreach=null;const rows=[];
 for(let i=0;i<days;i++){
 const date=new Date(start+i*86400000).toISOString().slice(0,10);
 const f=flows.filter(x=>x.date===date||(i===0&&x.date<today&&x.kind==="EXPENSE"));
 const expenses=f.filter(x=>x.kind==="EXPENSE").reduce((a,x)=>a+x.amount,0),income=f.filter(x=>x.kind==="INCOME").reduce((a,x)=>a+x.amount,0);
 conservative-=expenses;limit=Math.min(limit,Math.floor((conservative-reserve)/(i+1)));
 expected+=income-expenses-dailySpend;
 if(expected<0&&!firstShortfall)firstShortfall=date;if(expected<reserve&&!firstReserveBreach)firstReserveBreach=date;
 rows.push({date,income,expenses,balance:expected});
 }
 return {days,limit:Math.max(0,limit),rows,risk:firstShortfall?"SHORTFALL":firstReserveBreach?"RESERVE":conservative<reserve?"UNFUNDED":"OK",firstShortfall,firstReserveBreach,endBalance:expected,unfunded:Math.max(0,reserve-conservative)};
}
