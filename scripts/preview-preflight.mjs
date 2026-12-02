import {deviceProxyConfigured} from '../shared/security/device-proxy.mjs';
import {isHostedPreview,isHostedDeviceTest,financialWritesAllowed,mobileProtocolTestEnabled} from '../shared/environment.mjs';
import {preflightProblems} from '../shared/security/preview-preflight.mjs';
import {inspectPreviewDatabase} from './preview-db-inspect.mjs';
if((!isHostedPreview(process.env)&&!isHostedDeviceTest(process.env))||(isHostedDeviceTest(process.env)&&!deviceProxyConfigured(process.env))||financialWritesAllowed(process.env)||mobileProtocolTestEnabled(process.env)){
 console.error('FAIL: isolated HTTPS preview configuration required');process.exit(1)
}
const {PrismaClient}=await import('@prisma/client');
const prisma=new PrismaClient({log:[]});
try{
 const state=await inspectPreviewDatabase(prisma);
 const problems=preflightProblems(state,{database:isHostedDeviceTest(process.env)?'oylik_device_test':'oylik_staging'});
 if(problems.length){for(const problem of problems)console.error('FAIL: '+problem);process.exitCode=1}
 else console.log('PASS staging database identity, TLS, schema, validated constraints and enabled triggers');
}catch{console.error('FAIL: staging database catalog inspection failed; check TLS and permissions');process.exitCode=1}
finally{await prisma.$disconnect()}
