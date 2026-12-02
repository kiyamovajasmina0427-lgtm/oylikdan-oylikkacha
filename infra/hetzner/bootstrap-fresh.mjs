import {execFileSync} from 'node:child_process';
import {isHostedPreview,isHostedDeviceTest} from '../../shared/environment.mjs';
import {PrismaClient} from '@prisma/client';
if(process.argv.length!==3||process.argv[2]!=='--confirm-new-empty-preview'||(!isHostedPreview(process.env)&&!isHostedDeviceTest(process.env))||new URL(process.env.DATABASE_URL).username!=='oylik_bootstrap')throw Error('Refusing bootstrap: explicit isolated preview owner and confirmation required');
const db=new PrismaClient({log:[]});
try{
 const [id]=await db.$queryRaw`SELECT current_database() AS db, current_user AS actor, COALESCE((SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()),false) AS tls`;
 const rows=await db.$queryRaw`SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname='public' LIMIT 1`;
 if(id.db!==(isHostedDeviceTest(process.env)?'oylik_device_test':'oylik_staging')||id.actor!=='oylik_bootstrap'||id.tls!==true||rows.length)throw Error('Refusing nonempty or unexpected database');
}finally{await db.$disconnect()}
for(const args of [['db','push'],['db','execute','--schema','prisma/schema.prisma','--file','infra/ledger-invariants.sql'],['db','execute','--schema','prisma/schema.prisma','--file','infra/payment-invariants.sql']])execFileSync('node_modules/.bin/prisma',args,{stdio:'inherit'});
execFileSync(process.execPath,['scripts/preview-preflight.mjs'],{stdio:'inherit'});
console.log('Fresh isolated schema ready; configure restricted runtime role before starting app.');
