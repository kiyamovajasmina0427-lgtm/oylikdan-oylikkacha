import {test} from 'node:test';import assert from 'node:assert/strict';
import {IDLE_MS,HARD_MS,sessionUsable} from '../shared/security/session-policy.mjs';
const now=new Date('2026-12-01T12:00:00Z'),at=n=>new Date(now.getTime()+n);
const s={createdAt:at(-10000),updatedAt:at(-1000),expiresAt:at(1000)};
for(const [name,record,result] of [
 ['fresh',s,true],['null',null,false],['idle boundary',{...s,updatedAt:at(-IDLE_MS)},false],['before idle boundary',{...s,updatedAt:at(-IDLE_MS+1)},true],['hard boundary',{...s,createdAt:at(-HARD_MS)},false],['expiry exact',{...s,expiresAt:now},false],['future creation',{...s,createdAt:at(1)},false],['future update',{...s,updatedAt:at(1)},false],['invalid date',{...s,updatedAt:new Date(NaN)},false],['malformed',{...s,expiresAt:'tomorrow'},false]
])test('session '+name,()=>assert.equal(sessionUsable(record,now),result));
