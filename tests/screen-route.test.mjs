import test from 'node:test';
import assert from 'node:assert/strict';
import {SCREENS,screenFromHash,screenHref} from '../shared/ui/screen-route.mjs';
test('every demo screen has a unique, round-trip route',()=>{
 assert.equal(new Set(SCREENS).size,12);
 for(const screen of SCREENS){assert.equal(screenFromHash(screenHref(screen)),screen);assert.equal(screenFromHash('#'+screen),screen)}
});
test('unknown, malformed or external routes fail closed to overview',()=>{
 for(const hash of ['',null,{},'#//evil.com','#/../plan','#/transactions?x=1','#/unknown','#/constructor','#/%70lan'])assert.equal(screenFromHash(hash),'overview');
 assert.throws(()=>screenHref('https://example.test'));
});
