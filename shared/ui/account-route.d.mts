export type AccountScreen='overview'|'plan'|'ledger'|'calendar'|'radar'|'goals'|'intelligence'|'family';
export const ACCOUNT_SCREENS:readonly AccountScreen[];
export function accountScreenFromHash(hash:unknown):AccountScreen;
export function accountScreenHref(route:AccountScreen):string;
