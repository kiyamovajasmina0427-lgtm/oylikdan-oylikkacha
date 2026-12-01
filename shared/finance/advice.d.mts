import type {ForecastResult} from './forecast.mjs';import type {AnalyticsResult} from './analytics.mjs';
export const ADVICE_TOPICS:readonly string[];
export type Advice={source:string;topic:string;codes:string[];facts:{label:string;minor:string}[]};
export function explainFinance(topic:unknown,forecast:ForecastResult|null,analytics:AnalyticsResult|null,rescue:{dailyCutMinor:string}|null):Advice;
export function adviceSet(forecast:ForecastResult|null,analytics:AnalyticsResult|null,rescue:{dailyCutMinor:string}|null):Advice[];
