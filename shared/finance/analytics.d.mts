export function splitMinor(totalMinor:string,incomesMinor:string[],mode?:string):{amountMinor:string;exceedsIncome:boolean}[];
export type ExpenseRow={date:string;category:string;amountMinor:string;reversed?:boolean};
export type AnalyticsResult={start:string;end:string;totalMinor:string;categories:{category:string;netMinor:string;count:number;smallCount:number;smallMinor:string}[];repeatedSmall:{category:string;netMinor:string;count:number;smallCount:number;smallMinor:string}[]};
export function expenseAnalytics(rows:ExpenseRow[],today:string):AnalyticsResult;
export function goalProgress(balanceMinor:string,targetMinor:string):{remainingMinor:string;percent:number};
