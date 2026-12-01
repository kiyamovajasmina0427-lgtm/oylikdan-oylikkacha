import type {ForecastResult} from './forecast.mjs';
export function forecastChart(rows:ForecastResult['rows'],reserveMinor?:string):{lowMinor:string;highMinor:string;reserveY:number;zeroY:number;series:{key:string;points:{x:number;y:number}[]}[]};
