import {parseMinor,feeMinor,checkedMinor} from '../money.mjs';
import {simulatePurchase} from '../finance/forecast.mjs';
import {classifyDestination,protectionDecision} from '../protection/policy.mjs';
export const TARIFF_VERSION='DEMO-1';
export const DESTINATIONS=Object.freeze(['ELECTRICITY','GAS','WATER','INTERNET','MOBILE','WASTE','TRANSFER','DEMO_UNKNOWN','DEMO_RISK_FIXTURE']);
export const SCENARIOS=Object.freeze(['SUCCESS','FAIL','UNKNOWN_SUCCESS','UNKNOWN_FAIL']);
export const DEMO_BALANCE='1000000000';
export function quotePayment(destination,amountMinor){
 if(!DESTINATIONS.includes(destination))throw new RangeError('Unsupported destination');
 const amount=parseMinor(amountMinor);if(amount<=0n||amount>100000000n)throw new RangeError('Demo amount limit');
 const bps=destination==='TRANSFER'?90:40,fee=feeMinor(amount,bps);
 return {amountMinor:amount.toString(),feeMinor:fee.toString(),totalMinor:checkedMinor(amount+fee).toString(),bps,tariffVersion:TARIFF_VERSION};
}
export function guardPayment({destination,totalMinor,settings,now,forecastInput,availableMinor}){
 const total=parseMinor(totalMinor),available=parseMinor(availableMinor);
 if(total<=0n)throw new RangeError('Invalid total');
 const policy=protectionDecision(settings,destination,now);
 if(policy.startsWith('DENY'))return {decision:'DENY',reason:policy,afterLimitMinor:null,risk:classifyDestination(destination)};
 if(total>available)return {decision:'DENY',reason:'DEMO_BALANCE',afterLimitMinor:null,risk:classifyDestination(destination)};
 if(!forecastInput)return {decision:'WARN',reason:'NO_BUDGET',afterLimitMinor:null,risk:classifyDestination(destination)};
 const sim=simulatePurchase(forecastInput,totalMinor);
 const warning=policy==='REVIEW_UNKNOWN'||!sim.withinReserve||sim.after.risk!=='OK';
 return {decision:warning?'WARN':'ALLOW',reason:policy==='REVIEW_UNKNOWN'?'UNKNOWN_CATEGORY':warning?'BUDGET_RISK':'WITHIN_BUDGET',afterLimitMinor:sim.after.limitMinor,risk:classifyDestination(destination)};
}
export function paymentTransition(status,action,scenario){
 if(!SCENARIOS.includes(scenario))throw new RangeError('Invalid fixture');
 if(status==='QUOTED'&&action==='confirm')return scenario.startsWith('UNKNOWN')?'UNKNOWN':scenario==='SUCCESS'?'SUCCEEDED':'FAILED';
 if(status==='UNKNOWN'&&action==='reconcile')return scenario==='UNKNOWN_SUCCESS'?'SUCCEEDED':scenario==='UNKNOWN_FAIL'?'FAILED':null;
 if(status==='SUCCEEDED'&&action==='refund')return 'REFUNDED';
 if(status==='QUOTED'&&action==='cancel')return 'CANCELLED';
 return null;
}
export function paymentLegs(amountMinor,feeMinor,phase){
 const amount=parseMinor(amountMinor),fee=parseMinor(feeMinor);
 if(amount<=0n||fee<0n||!['CAPTURE','REFUND'].includes(phase))throw new RangeError('Invalid posting');
 const sign=phase==='CAPTURE'?1n:-1n;
 return {customerMinor:checkedMinor(-sign*(amount+fee)),clearingMinor:sign*amount,feeMinor:sign*fee};
}
