// Stable server/browser/WebView formatting, independent of installed ICU/CLDR.
import {parseMinor} from '../money.mjs';
const suffix=ru=>ru?' сум':' so‘m';
const group=x=>x.toString().replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0');
export function formatWholeSom(value,ru=false){
 if(!Number.isSafeInteger(value))throw new RangeError('Unsafe whole-som display');
 const n=BigInt(value);return (n<0n?'−':'')+group(n<0n?-n:n)+suffix(ru);
}
export function formatMinor(value,ru=false){
 const n=parseMinor(value),x=n<0n?-n:n;
 return (n<0n?'−':'')+group(x/100n)+','+String(x%100n).padStart(2,'0')+suffix(ru);
}
