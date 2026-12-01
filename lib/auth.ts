import {betterAuth} from 'better-auth';
import {prismaAdapter} from 'better-auth/adapters/prisma';
import {prisma} from './db';
import {twoFactor} from 'better-auth/plugins';
import {isLocalTest} from '../shared/environment.mjs';
export const auth=betterAuth({
 database:prismaAdapter(prisma,{provider:'postgresql'}),
 emailAndPassword:{enabled:true,minPasswordLength:15,maxPasswordLength:64,revokeSessionsOnPasswordReset:true},
 plugins:[twoFactor({issuer:'OYLIK+ Demo',skipVerificationOnEnable:false,totpOptions:{digits:6,period:30}})],
 // Isolated integration tests use multiple synthetic accounts from one loopback IP.
 // Our DB-backed global and per-principal limits still apply; default rules remain elsewhere.
 rateLimit:{enabled:true,...(isLocalTest(process.env)?{customRules:{'/sign-up/email':{window:60,max:18},'/sign-in/email':{window:60,max:20}}}:{})},
 session:{expiresIn:86400,disableSessionRefresh:true,cookieCache:{enabled:false}},
 secret:process.env.BETTER_AUTH_SECRET,
 baseURL:process.env.BETTER_AUTH_URL||process.env.RENDER_EXTERNAL_URL
});
