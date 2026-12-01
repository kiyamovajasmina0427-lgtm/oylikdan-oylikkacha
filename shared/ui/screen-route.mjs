export const SCREENS=Object.freeze(['overview','plan','insight','protection','support','transactions','simulator','calendar','goals','debts','analytics','family']);
const allowed=new Set(SCREENS);
export function screenFromHash(hash){
 if(typeof hash!=='string')return 'overview';
 const name=hash.startsWith('#/')?hash.slice(2):hash.startsWith('#')?hash.slice(1):'';
 return allowed.has(name)?name:'overview';
}
export function screenHref(screen){
 if(!allowed.has(screen))throw new Error('Unknown screen');
 return '#/'+screen;
}
