export type ForecastInput={balanceMinor:string;reserveMinor:string;dailySpendMinor:string;today:string;payday:string;flows?:{date:string;kind:string;amountMinor:string}[];stressBps?:number};
export type ForecastResult={days:number;limitMinor:string;risk:string;firstShortfall:string|null;firstReserveBreach:string|null;unfundedMinor:string;endBalanceMinor:string;conservativeEndMinor:string;stressEndMinor:string;rows:{date:string;incomeMinor:string;expenseMinor:string;expectedMinor:string;conservativeMinor:string;stressMinor:string}[]};
export function forecastMinor(input:ForecastInput):ForecastResult;
export function simulatePurchase(input:ForecastInput,amountMinor:string):{before:ForecastResult;after:ForecastResult;withinReserve:boolean};
export function rescueMinor(f:ForecastResult,currentDailyMinor:string):{status:string;targetMinor:string;dailyCutMinor:string;totalCutMinor:string;unfundedMinor:string};
