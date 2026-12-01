import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3000';
assert.ok(/^http:\/\/(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}$/.test(base));
const register=(email,password)=>fetch(base+'/api/auth/sign-up/email',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({name:'Synthetic test',email,password})});
assert.equal((await register(randomUUID()+'@example.test','short')).status,400);
assert.equal((await register('synthetic@example.invalid','Synthetic-test-password-123')).status,400);
console.log('PASS synthetic signup and minimum password policy');
