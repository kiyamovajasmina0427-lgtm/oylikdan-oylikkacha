import {betterAuth} from 'better-auth';
import {prismaAdapter} from 'better-auth/adapters/prisma';
import {prisma} from './db';
export const auth=betterAuth({
 database:prismaAdapter(prisma,{provider:'postgresql'}),
 emailAndPassword:{enabled:true,minPasswordLength:15,maxPasswordLength:64,revokeSessionsOnPasswordReset:true},
 session:{expiresIn:86400,disableSessionRefresh:true,cookieCache:{enabled:false}},
 secret:process.env.BETTER_AUTH_SECRET,
 baseURL:process.env.BETTER_AUTH_URL||process.env.RENDER_EXTERNAL_URL
});
