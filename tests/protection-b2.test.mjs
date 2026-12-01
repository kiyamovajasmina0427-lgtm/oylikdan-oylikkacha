import {test} from 'node:test';import assert from 'node:assert/strict';
import {PLANS,HELP_CATEGORIES,LESSONS,helpAmount,lessonCorrect,planFeatures,noticeCutoff} from '../shared/protection/support.mjs';
import {signDemoEvent,verifyDemoEvent} from '../providers/demo-webhook.mjs';
import {CONSENT_SCOPES,canRequestConsent,activeConsent,consentExpiry,POLICY_VERSION} from '../shared/security/consent.mjs';
const now=new Date('2026-12-01T12:00:00Z'),student={userId:'s',role:'STUDENT',provider:'ONEID',status:'SIMULATED',birthDate:'2006-01-01'},supporter={userId:'p',role:'SUPPORTER',provider:'MYID',status:'SIMULATED',birthDate:'1986-01-01'},secret='synthetic-test-secret',payload='{"fixture":"SUCCESS"}',sig=signDemoEvent(secret,payload);
const cases=[
 ['two demo plans',()=>assert.equal(PLANS.length,2)],
 ['free protection',()=>assert.equal(planFeatures('FREE').protection,true)],
 ['free education',()=>assert.equal(planFeatures('FREE').education,true)],
 ['premium no charge',()=>assert.equal(planFeatures('PREMIUM_DEMO').chargeMinor,'0')],
 ['premium insights',()=>assert.equal(planFeatures('PREMIUM_DEMO').advancedInsights,true)],
 ['free no premium flag',()=>assert.equal(planFeatures('FREE').advancedInsights,false)],
 ['invalid plan',()=>assert.throws(()=>planFeatures('PAID'))],
 ['help categories bounded',()=>assert.equal(HELP_CATEGORIES.length,4)],
 ['exact help amount',()=>assert.equal(helpAmount('FOOD','10001'),10001n)],
 ['help zero',()=>assert.throws(()=>helpAmount('FOOD','0'))],
 ['help negative',()=>assert.throws(()=>helpAmount('FOOD','-1'))],
 ['help cap',()=>assert.throws(()=>helpAmount('FOOD','100000001'))],
 ['help no free text',()=>assert.throws(()=>helpAmount('other','100'))],
 ['lesson three',()=>assert.equal(LESSONS.length,3)],
 ['lesson correct',()=>assert.ok(lessonCorrect('reserve',true))],
 ['lesson wrong',()=>assert.equal(lessonCorrect('debt',true),false)],
 ['unknown payment education',()=>assert.ok(lessonCorrect('unknown',false))],
 ['lesson type',()=>assert.throws(()=>lessonCorrect('reserve','true'))],
 ['unknown lesson',()=>assert.throws(()=>lessonCorrect('none',true))],
 ['retention cutoff',()=>assert.equal(noticeCutoff(now).toISOString(),'2026-11-01T12:00:00.000Z')],
 ['invalid cutoff',()=>assert.throws(()=>noticeCutoff(new Date(NaN)))],
 ['signature valid',()=>assert.ok(verifyDemoEvent(secret,payload,sig))],
 ['payload tamper',()=>assert.equal(verifyDemoEvent(secret,payload+'x',sig),false)],
 ['secret mismatch',()=>assert.equal(verifyDemoEvent('another',payload,sig),false)],
 ['malformed signature',()=>assert.equal(verifyDemoEvent(secret,payload,'00'),false)],
 ['signature trailing newline',()=>assert.equal(verifyDemoEvent(secret,payload,sig+'\n'),false)],
 ['no secret',()=>assert.throws(()=>signDemoEvent('',payload))],
 ['help scoped',()=>assert.ok(CONSENT_SCOPES.includes('student.help.read'))],
 ['help eligible',()=>assert.ok(canRequestConsent(student,supporter,'student.help.read',now))],
 ['graduation closes help scope',()=>assert.equal(canRequestConsent({...student,birthDate:'2004-12-01'},supporter,'student.help.read',now),false)],
 ['graduation exact expiry',()=>assert.equal(consentExpiry('2004-12-02',now).toISOString(),'2026-12-01T19:00:00.000Z')]
];for(const [name,fn] of cases)test(name,fn);
