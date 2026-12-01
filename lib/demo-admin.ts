import {prisma} from './db';
import {isLocalTest} from '../shared/environment.mjs';
// No self-service grant endpoint. Read-only aggregate counts; no PII, balances or transaction records.
export async function demoAdminSummary(userId:string){
 if(!isLocalTest(process.env))return null;
 return prisma.$transaction(async tx=>{
 const grants=await tx.$queryRaw<{active:boolean}[]>`SELECT active FROM "DemoAdminGrant" WHERE "userId"=${userId} FOR SHARE`;
 if(grants[0]?.active!==true)return null;
 const [users,workspaces,journals,payments,notices,help,lessons,plans]=await Promise.all([
 tx.user.count(),tx.workspace.count(),tx.financeJournal.count({where:{sealed:true}}),
 tx.demoPayment.groupBy({by:['status'],_count:{_all:true}}),tx.demoNotice.count(),
 tx.demoHelpRequest.count({where:{status:'OPEN'}}),tx.demoLessonProgress.count(),tx.demoSubscription.groupBy({by:['plan'],_count:{_all:true}})
 ]);
 await tx.securityAudit.create({data:{actorId:userId,action:'DEMO_ADMIN_AGGREGATE_READ',resourceId:'DEMO_AGGREGATES',outcome:'SUCCESS'}});
 return {simulated:true,users,workspaces,journals,payments:payments.map(p=>({status:p.status,count:p._count._all})),notices,openHelp:help,completedLessons:lessons,plans:plans.map(p=>({plan:p.plan,count:p._count._all}))};
 });
}
