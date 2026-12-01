export function analyzeExpenses(entries,today){
 const start=new Date(Date.parse(today)-29*86400000).toISOString().slice(0,10),groups=new Map();let total=0;
 for(const e of entries){if(e.kind!=="EXPENSE"||e.date<start||e.date>today)continue;const category=e.category.trim().toLocaleLowerCase("uz")||"boshqa";const row=groups.get(category)||{category,amount:0,count:0,smallAmount:0,smallCount:0};row.amount+=e.amount;row.count++;if(e.amount<=50000){row.smallAmount+=e.amount;row.smallCount++}groups.set(category,row);total+=e.amount}
 const categories=[...groups.values()].sort((a,b)=>b.amount-a.amount).map(x=>({...x,share:total?x.amount/total:0}));return {start,end:today,total,categories,repeatedSmall:categories.filter(x=>x.smallCount>=3).sort((a,b)=>b.smallAmount-a.smallAmount)};
}
export function splitContribution(total,incomes,mode="proportional"){
 if(!Number.isSafeInteger(total)||total<0||!Array.isArray(incomes)||incomes.length<2||incomes.length>20||incomes.some(n=>!Number.isSafeInteger(n)||n<0||n>1000000000)||total>1000000000||!["equal","proportional"].includes(mode))throw Error("Invalid amounts");
 const weights=mode==="equal"?incomes.map(()=>1):incomes,sum=weights.reduce((a,b)=>a+BigInt(b),0n);if(sum===0n)throw Error("Income is zero");
 const shares=weights.map((w,i)=>{const n=BigInt(total)*BigInt(w);return {i,amount:Number(n/sum),remainder:n%sum}});
 let left=total-shares.reduce((a,b)=>a+b.amount,0);const order=[...shares].sort((a,b)=>a.remainder===b.remainder?a.i-b.i:a.remainder>b.remainder?-1:1);for(let i=0;i<left;i++)order[i].amount++;
 return shares.map((x,i)=>({amount:x.amount,exceedsIncome:x.amount>incomes[i]}));
}
export function rescuePlan(forecast,currentDaily){
 if(!forecast||forecast.days===0)return {status:"NO_CYCLE",targetDaily:0,dailyCut:0,totalCut:0,unfunded:0};
 const targetDaily=Math.min(currentDaily,forecast.limit),dailyCut=Math.max(0,currentDaily-targetDaily);
 return {status:forecast.unfunded>0?"UNFUNDED":dailyCut>0?"CUT":"KEEP",targetDaily,dailyCut,totalCut:dailyCut*forecast.days,unfunded:forecast.unfunded};
}
