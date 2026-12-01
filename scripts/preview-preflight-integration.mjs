import assert from 'node:assert/strict';
import {isLocalTest} from '../shared/environment.mjs';
import {preflightProblems} from '../shared/security/preview-preflight.mjs';
import {inspectPreviewDatabase} from './preview-db-inspect.mjs';
assert.ok(isLocalTest(process.env),'Isolated local test database required');
const {PrismaClient}=await import('@prisma/client');const prisma=new PrismaClient({log:[]});
try{
 const state=await inspectPreviewDatabase(prisma);
 const expected=new URL(process.env.DATABASE_URL).pathname.slice(1);
 assert.deepEqual(preflightProblems(state,{database:expected,requireTls:false}),[]);
 assert.ok(preflightProblems(state,{database:'oylik_staging'}).includes('Unexpected database identity'));
 console.log('PASS read-only catalog inspection in isolated CI database');
}finally{await prisma.$disconnect()}
