import {test} from 'node:test';import assert from 'node:assert/strict';
import {quotePayment,guardPayment,paymentTransition,paymentLegs,DESTINATIONS} from '../shared/payments/core.mjs';
import {classifyDestination,studentMode,protectionDecision} from '../shared/protection/policy.mjs';
const now=new Date('2026-12-01T12:00:00Z'),student={userId:'s',role:'STUDENT',provider:'ONEID',status:'SIMULATED',birthDate:'2006-01-01'};
const base={destination:'WATER',totalMinor:'10000',settings:null,now,availableMinor:'100000',forecastInput:{today:'2026-12-01',payday:'2026-12-06',balanceMinor:'100000',reserveMinor:'10000',dailySpendMinor:'1000'}};
const cases=[
 ['utility fee',()=>assert.equal(quotePayment('WATER','100000').feeMinor,'400')],
 ['transfer fee',()=>assert.equal(quotePayment('TRANSFER','100000').feeMinor,'900')],
 ['upward rounding',()=>assert.equal(quotePayment('WATER','1').feeMinor,'1')],
 ['amount cap',()=>assert.throws(()=>quotePayment('WATER','100000001'))],
 ['zero denied',()=>assert.throws(()=>quotePayment('WATER','0'))],
 ['negative denied',()=>assert.throws(()=>quotePayment('WATER','-1'))],
 ['no card identifier',()=>assert.throws(()=>quotePayment('CARD123','100'))],
 ['six utilities plus transfer',()=>assert.equal(DESTINATIONS.length,9)],
 ['student 20',()=>assert.equal(studentMode(student,now),'STUDENT')],
 ['graduation 22',()=>assert.equal(studentMode({...student,birthDate:'2004-12-01'},now),'GRADUATED')],
 ['minor inactive',()=>assert.equal(studentMode({...student,birthDate:'2009-01-01'},now),'INACTIVE')],
 ['unverified inactive',()=>assert.equal(studentMode({...student,status:'VERIFIED'},now),'INACTIVE')],
 ['unknown not gambling',()=>assert.equal(classifyDestination('DEMO_UNKNOWN'),'UNKNOWN')],
 ['risk fixture denied',()=>assert.equal(protectionDecision(null,'DEMO_RISK_FIXTURE',now),'DENY_RISK_FIXTURE')],
 ['unsupported denied',()=>assert.equal(protectionDecision(null,'other',now),'DENY_UNSUPPORTED')],
 ['active pause',()=>assert.equal(protectionDecision({pauseUntil:new Date(now.getTime()+1)},'WATER',now),'DENY_PAUSE')],
 ['expired pause',()=>assert.equal(protectionDecision({pauseUntil:now},'WATER',now),'ALLOW')],
 ['opt-in unknown deny',()=>assert.equal(protectionDecision({blockRisk:true},'DEMO_UNKNOWN',now),'DENY_UNCLASSIFIED')],
 ['no opt-in unknown review',()=>assert.equal(protectionDecision(null,'DEMO_UNKNOWN',now),'REVIEW_UNKNOWN')],
 ['budget safe',()=>assert.equal(guardPayment(base).decision,'ALLOW')],
 ['no budget warning',()=>assert.equal(guardPayment({...base,forecastInput:null}).decision,'WARN')],
 ['balance insufficient',()=>assert.equal(guardPayment({...base,availableMinor:'1'}).decision,'DENY')],
 ['reserve warning',()=>assert.equal(guardPayment({...base,totalMinor:'95000'}).decision,'WARN')],
 ['unknown warning',()=>assert.equal(guardPayment({...base,destination:'DEMO_UNKNOWN'}).reason,'UNKNOWN_CATEGORY')],
 ['success',()=>assert.equal(paymentTransition('QUOTED','confirm','SUCCESS'),'SUCCEEDED')],
 ['fail',()=>assert.equal(paymentTransition('QUOTED','confirm','FAIL'),'FAILED')],
 ['unknown',()=>assert.equal(paymentTransition('QUOTED','confirm','UNKNOWN_SUCCESS'),'UNKNOWN')],
 ['unknown never retry',()=>assert.equal(paymentTransition('UNKNOWN','confirm','UNKNOWN_SUCCESS'),null)],
 ['unknown no cancel',()=>assert.equal(paymentTransition('UNKNOWN','cancel','UNKNOWN_SUCCESS'),null)],
 ['reconcile success',()=>assert.equal(paymentTransition('UNKNOWN','reconcile','UNKNOWN_SUCCESS'),'SUCCEEDED')],
 ['reconcile fail',()=>assert.equal(paymentTransition('UNKNOWN','reconcile','UNKNOWN_FAIL'),'FAILED')],
 ['refund full',()=>assert.equal(paymentTransition('SUCCEEDED','refund','SUCCESS'),'REFUNDED')],
 ['failed no refund',()=>assert.equal(paymentTransition('FAILED','refund','FAIL'),null)],
 ['capture balanced',()=>{const p=paymentLegs('100','1','CAPTURE');assert.equal(p.customerMinor+p.clearingMinor+p.feeMinor,0n)}],
 ['refund opposite',()=>{const p=paymentLegs('100','1','CAPTURE'),r=paymentLegs('100','1','REFUND');for(const k of Object.keys(p))assert.equal(p[k]+r[k],0n)}],
 ['negative fee denied',()=>assert.throws(()=>paymentLegs('100','-1','CAPTURE'))]
];for(const [name,fn] of cases)test(name,fn);
