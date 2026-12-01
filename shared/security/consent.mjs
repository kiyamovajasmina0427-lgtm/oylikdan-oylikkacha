import {isCivilDate,tashkentDate} from '../dates.mjs';
export const POLICY_VERSION='student-demo-v1';
export const CONSENT_SCOPES=Object.freeze(['finance.summary.read','student.risk.read','student.notification.read','student.help.read']);
export function ageAt(birth,today){
 if(!isCivilDate(birth)||!isCivilDate(today)||birth>today)return null;
 return Number(today.slice(0,4))-Number(birth.slice(0,4))-(today.slice(5)<birth.slice(5)?1:0);
}
export function eligibleStudent(identity,now){
 return identity?.status==='SIMULATED'&&identity.role==='STUDENT'&&['ONEID','MYID'].includes(identity.provider)&&[18,19,20,21].includes(ageAt(identity.birthDate,tashkentDate(now)));
}
export function consentExpiry(birth,now){
 if(!isCivilDate(birth)||!(now instanceof Date)||!Number.isFinite(now.getTime()))throw new TypeError('Invalid consent dates');
 const year=Number(birth.slice(0,4))+22;let birthday=String(year).padStart(4,'0')+birth.slice(4);
 if(!isCivilDate(birthday)){if(birth.slice(5)!=='02-29')throw new RangeError('Invalid expiry');birthday=String(year).padStart(4,'0')+'-03-01'}
 const limit=new Date(birthday+'T00:00:00+05:00');
 return new Date(Math.min(now.getTime()+90*86400000,limit.getTime()));
}
export function canRequestConsent(subject,recipient,scope,now){
 return !!subject&&!!recipient&&subject.userId!==recipient.userId&&eligibleStudent(subject,now)&&recipient.status==='SIMULATED'&&recipient.role==='SUPPORTER'&&['ONEID','MYID'].includes(recipient.provider)&&Number(ageAt(recipient.birthDate,tashkentDate(now)))>=18&&CONSENT_SCOPES.includes(scope);
}
export function activeConsent(grant,subjectId,recipientId,scope,now){
 return !!grant&&subjectId!==recipientId&&grant.subjectId===subjectId&&grant.recipientId===recipientId&&grant.scope===scope&&CONSENT_SCOPES.includes(scope)&&grant.policyVersion===POLICY_VERSION&&grant.status==='ACTIVE'&&grant.acceptedAt instanceof Date&&grant.acceptedAt<=now&&grant.revokedAt===null&&grant.expiresAt instanceof Date&&grant.expiresAt>now;
}
export function canAcceptConsent(grant,actorId,now){
 return !!grant&&grant.recipientId===actorId&&grant.subjectId!==actorId&&grant.status==='PENDING'&&grant.policyVersion===POLICY_VERSION&&CONSENT_SCOPES.includes(grant.scope)&&grant.expiresAt>now;
}
export function canRevokeConsent(grant,actorId){
 return !!grant&&['PENDING','ACTIVE'].includes(grant.status)&&(grant.subjectId===actorId||grant.recipientId===actorId);
}
