export const ACCOUNT_SCREENS=Object.freeze(['overview','plan','ledger','calendar','radar','goals','intelligence','family']);
const allowed=new Set(ACCOUNT_SCREENS);
export function accountScreenFromHash(hash){if(typeof hash!=='string')return 'overview';const route=hash.startsWith('#/')?hash.slice(2):hash.startsWith('#')?hash.slice(1):'';return allowed.has(route)?route:'overview'}
export function accountScreenHref(route){if(!allowed.has(route))throw new Error('Unknown account screen');return '#/'+route}
