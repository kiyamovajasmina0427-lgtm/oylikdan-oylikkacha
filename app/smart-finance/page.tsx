import {headers} from 'next/headers';import {redirect} from 'next/navigation';import {checkedSession} from '../../lib/guard';import {prisma} from '../../lib/db';import Panel from './panel';
export const dynamic='force-dynamic';
export default async function Page(){const s=await checkedSession(await headers());if(!s)redirect('/');const m=await prisma.membership.findMany({where:{userId:s.user.id},include:{workspace:true}});return <Panel workspaces={m.map(x=>({id:x.workspaceId,name:x.workspace.name}))}/>}
