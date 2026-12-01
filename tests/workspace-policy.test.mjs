import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workspaceAllows,canInvite,canDeleteEntry} from '../shared/security/workspace-policy.mjs';
for(const action of ["profile","plan","deletePlan","settlePlan","goal","updateGoal","deleteGoal"]){
 test("owner allowed "+action,()=>assert.equal(workspaceAllows("OWNER",action),true));
 test("member denied "+action,()=>assert.equal(workspaceAllows("MEMBER",action),false));
}
for(const role of ["OWNER","MEMBER"])for(const action of ["read","entry","deleteEntry"])
 test(role+" allowed "+action,()=>assert.equal(workspaceAllows(role,action),true));
for(const role of [null,undefined,"ADMIN","PARENT","STUDENT","UNKNOWN"])
 test("unrecognized role denied "+role,()=>assert.equal(workspaceAllows(role,"read"),false));
test("unknown action denied",()=>assert.equal(workspaceAllows("OWNER","unknown"),false));
test("owner family invite",()=>assert.equal(canInvite("OWNER","FAMILY"),true));
test("member invite denied",()=>assert.equal(canInvite("MEMBER","FAMILY"),false));
test("personal invite denied",()=>assert.equal(canInvite("OWNER","PERSONAL"),false));
test("owner delete allowed",()=>assert.equal(canDeleteEntry("OWNER","a","b"),true));
test("member own delete allowed",()=>assert.equal(canDeleteEntry("MEMBER","a","a"),true));
test("member other delete denied",()=>assert.equal(canDeleteEntry("MEMBER","a","b"),false));
test("empty principal denied",()=>assert.equal(canDeleteEntry("MEMBER","",""),false));
test("student relationship not membership",()=>assert.equal(canDeleteEntry("PARENT","a","a"),false));
