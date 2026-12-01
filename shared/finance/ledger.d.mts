export const ASSET_KINDS:readonly string[];
export type Leg={accountId:string;amountMinor:bigint};
export function positiveMinor(value:unknown):bigint;
export function balancedLegs(legs:Leg[]):Leg[];
export function pair(debit:string,credit:string,amount:bigint):Leg[];
export function reverseLegs(legs:Leg[]):Leg[];
export function nextBalance(kind:string,balance:bigint,delta:bigint):bigint;
export function legacyPreview(opening:number,entries:{amount:number;kind:string}[],goals?:{saved:number}[]):{openingMinor:string;incomeMinor:string;expenseMinor:string;balanceMinor:string;unfundedGoalClaimsMinor:string;entries:number};
