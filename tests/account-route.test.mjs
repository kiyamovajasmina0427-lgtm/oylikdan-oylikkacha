import test from 'node:test';
import assert from 'node:assert/strict';
import {ACCOUNT_SCREENS,accountScreenFromHash,accountScreenHref} from '../shared/ui/account-route.mjs';
test('eight account screens round-trip including legacy anchors',()=>{assert.equal(new Set(ACCOUNT_SCREENS).size,8);for(const r of ACCOUNT_SCREENS){assert.equal(accountScreenFromHash(accountScreenHref(r)),r);assert.equal(accountScreenFromHash('#'+r),r)}});
test('unknown account routes stay on overview',()=>{for(const r of [undefined,null,{},'#//evil.test','#/../plan','#/constructor','#/ledger?x=1','#/%6cedger','#/security'])assert.equal(accountScreenFromHash(r),'overview');assert.throws(()=>accountScreenHref('https://evil.test'))});
