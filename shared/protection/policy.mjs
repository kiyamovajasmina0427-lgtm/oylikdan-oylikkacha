import {eligibleStudent,ageAt} from '../security/consent.mjs';
import {tashkentDate} from '../dates.mjs';
export function studentMode(identity,now){
 if(eligibleStudent(identity,now))return 'STUDENT';
 if(identity?.status==='SIMULATED'&&identity.role==='STUDENT'&&Number(ageAt(identity.birthDate,tashkentDate(now)))>=22)return 'GRADUATED';
 return identity?.status==='SIMULATED'&&identity.role==='SUPPORTER'?'SUPPORTER':'INACTIVE';
}
export function classifyDestination(id){
 if(id==='DEMO_RISK_FIXTURE')return 'KNOWN_RISK_FIXTURE';
 if(id==='DEMO_UNKNOWN')return 'UNKNOWN';
 if(['ELECTRICITY','GAS','WATER','INTERNET','MOBILE','WASTE','TRANSFER'].includes(id))return 'ORDINARY';
 return 'UNSUPPORTED';
}
export function protectionDecision(settings,destination,now){
 const risk=classifyDestination(destination);
 if(risk==='UNSUPPORTED')return 'DENY_UNSUPPORTED';
 if(risk==='KNOWN_RISK_FIXTURE')return 'DENY_RISK_FIXTURE';
 if(settings?.pauseUntil instanceof Date&&settings.pauseUntil>now)return 'DENY_PAUSE';
 if(risk==='UNKNOWN'&&settings?.blockRisk)return 'DENY_UNCLASSIFIED';
 return risk==='UNKNOWN'?'REVIEW_UNKNOWN':'ALLOW';
}
