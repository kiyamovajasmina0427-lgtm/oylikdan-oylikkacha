// Run explicitly on a separate preview server after a synthetic user has registered.
// No public provisioning route. Never use on main or a production DB.
import {isHostedPreview,syntheticPreviewEmail} from '../shared/environment.mjs';
import {tashkentDate,addDays} from '../shared/dates.mjs';
if(!isHostedPreview(process.env))throw Error('Separate configured HTTPS preview required');
const email=process.argv[2];
if(!syntheticPreviewEmail(email)||process.argv.length!==3)throw Error('Usage: node scripts/seed-hosted-preview.mjs tester@example.test');
const {PrismaClient,Prisma}=await import('@prisma/client');
const db=new PrismaClient();
try{
 const today=tashkentDate(),payday=addDays(today,12);
 const id=await db.$transaction(async tx=>{
  const user=await tx.user.findUnique({where:{email:email.toLowerCase()},select:{id:true}});
  if(!user)throw Error('Synthetic user must register first');
  await tx.$queryRaw`SELECT id FROM "User" WHERE id=${user.id} FOR UPDATE`;
  if(await tx.membership.findFirst({where:{userId:user.id}}))throw Error('Existing workspace: refusing to overwrite or append data');
  const workspace=await tx.workspace.create({data:{name:'Sun’iy sinov budjeti',type:'PERSONAL',members:{create:{userId:user.id,role:'OWNER'}},profile:{create:{openingBalance:5000000,reserve:650000,dailySpend:100000,payday}},entries:{create:[{createdBy:user.id,name:'Uy va kommunal',category:'Uy',amount:1200000,kind:'EXPENSE',date:today},{createdBy:user.id,name:'Oziq-ovqat',category:'Oziq-ovqat',amount:1050000,kind:'EXPENSE',date:today},{createdBy:user.id,name:'Transport',category:'Transport',amount:550000,kind:'EXPENSE',date:today}]},goals:{create:{name:'Favqulodda zaxira',target:1000000,saved:0}}},select:{id:true}});
  await tx.securityAudit.create({data:{actorId:user.id,action:'PREVIEW_FIXTURE_PROVISIONED',resourceId:workspace.id,outcome:'SUCCESS'}});
  return workspace.id;
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
 console.log('Synthetic workspace provisioned:',id);
}finally{await db.$disconnect()}
