import type {ForecastInput} from '../finance/forecast.mjs';
export const TARIFF_VERSION:string;export const DESTINATIONS:readonly string[];export const SCENARIOS:readonly string[];export const DEMO_BALANCE:string;
export function quotePayment(destination:unknown,amountMinor:unknown):{amountMinor:string;feeMinor:string;totalMinor:string;bps:number;tariffVersion:string};
export function guardPayment(input:{destination:string;totalMinor:string;settings:{blockRisk:boolean;pauseUntil:Date|null}|null;now:Date;forecastInput:ForecastInput|null;availableMinor:string}):{decision:string;reason:string;afterLimitMinor:string|null;risk:string};
export function paymentTransition(status:string,action:string,scenario:string):string|null;
export function paymentLegs(amountMinor:string,feeMinor:string,phase:string):{customerMinor:bigint;clearingMinor:bigint;feeMinor:bigint};
