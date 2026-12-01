import {parseMinor} from '../money.mjs';
// Scale with BigInt first: never round monetary amounts through JS Number.
export function forecastChart(rows,reserveMinor='0'){
 if(!Array.isArray(rows)||rows.length>366)throw new RangeError('Invalid chart rows');
 const keys=['expectedMinor','conservativeMinor','stressMinor'],reserve=parseMinor(reserveMinor);
 if(reserve<0n)throw new RangeError('Invalid reserve');
 let low=0n,high=reserve;
 const values=rows.map(r=>keys.map(k=>{const n=parseMinor(r[k]);if(n<low)low=n;if(n>high)high=n;return n}));
 const span=high-low||1n;
 const y=n=>Number((high-n)*1000n/span)/10;
 return {lowMinor:low.toString(),highMinor:high.toString(),reserveY:y(reserve),zeroY:y(0n),series:keys.map((key,i)=>({key,points:values.map((v,j)=>({x:values.length===1?50:j*100/(values.length-1),y:y(v[i])}))}))};
}
