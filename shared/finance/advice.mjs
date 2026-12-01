// Fixed, bilingual explanation of deterministic results; no model, prompt or external call.
import {parseMinor} from '../money.mjs';
export const ADVICE_TOPICS=Object.freeze(['budget','rescue','expenses','savings','family']);
const fact=(label,minor)=>({label,minor:parseMinor(minor).toString()});
export function explainFinance(topic,forecast,analytics,rescue){
 if(!ADVICE_TOPICS.includes(topic))throw new RangeError('Unknown topic');
 const facts=[],codes=[];
 if(topic==='budget'||topic==='rescue'){
  if(!forecast||forecast.days===0){codes.push('SET_CYCLE');return {source:'DETERMINISTIC_RULES',topic,codes,facts}}
  facts.push(fact('DAILY_LIMIT',forecast.limitMinor));
  if(topic==='budget'){facts.push(fact('STRESS_END',forecast.stressEndMinor));if(parseMinor(forecast.stressEndMinor)<0n)codes.push('STRESS_CAUTION')}
  if(forecast.risk==='SHORTFALL')codes.push('SHORTFALL');
  else if(forecast.risk==='RESERVE')codes.push('RESERVE');
  else if(forecast.risk==='UNFUNDED')codes.push('UNFUNDED');
  else codes.push('LIMIT');
  if(parseMinor(forecast.unfundedMinor)>0n)facts.push(fact('UNFUNDED',forecast.unfundedMinor));
  if(topic==='rescue'&&rescue&&parseMinor(rescue.dailyCutMinor)>0n){codes.push('CUT_DISCRETIONARY');facts.push(fact('DAILY_CUT',rescue.dailyCutMinor))}
  codes.push('INCOME_NOT_GUARANTEED');
 }else if(topic==='expenses'){
  if(analytics){facts.push(fact('NET_EXPENSE',analytics.totalMinor));codes.push(analytics.repeatedSmall.length?'REVIEW_SMALL':'REVIEW_CATEGORY');if(analytics.repeatedSmall.length)facts.push(fact('REPEAT_TOTAL',analytics.repeatedSmall.reduce((n,x)=>n+parseMinor(x.smallMinor),0n).toString()))}
  else codes.push('NO_EXPENSE_DATA');
 }else if(topic==='savings')codes.push('RESERVE_FIRST','NO_DOUBLE_COUNT');
 else codes.push('CONSENT_FIRST','CONTRIBUTION');
 return {source:'DETERMINISTIC_RULES',topic,codes,facts};
}
export function adviceSet(forecast,analytics,rescue){return ADVICE_TOPICS.map(topic=>explainFinance(topic,forecast,analytics,rescue))}
