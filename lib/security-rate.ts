import {prisma} from './db';
import {createHmac} from 'node:crypto';
// Fixed-window DB counter; global fallback protects the isolated test service.
export async function consumeRate(group:string,principal:string,limit:number,now=Date.now()){
 const secret=process.env.BETTER_AUTH_SECRET;
 if(!secret)return false;
 // Bounded opportunistic cleanup; no unbounded scan or separate paid scheduler.
 await prisma.$executeRaw`DELETE FROM "SecurityRateBucket" WHERE "key" IN (SELECT "key" FROM "SecurityRateBucket" WHERE "expiresAt"<${new Date(now)} ORDER BY "expiresAt" LIMIT 32 FOR UPDATE SKIP LOCKED)`;
 const window=Math.floor(now/60000);
 const key=createHmac('sha256',secret).update(JSON.stringify([group,principal,window])).digest('hex');
 const expiresAt=new Date((window+2)*60000);
 const rows=await prisma.$queryRaw<{count:number}[]>`INSERT INTO "SecurityRateBucket" ("key","count","expiresAt") VALUES (${key},1,${expiresAt}) ON CONFLICT ("key") DO UPDATE SET "count"=LEAST("SecurityRateBucket"."count"+1,${limit+1}) RETURNING "count"`;
 return rows.length===1&&rows[0].count<=limit;
}
