import {headers} from 'next/headers';import {redirect} from 'next/navigation';import {checkedSession} from '../../lib/guard';import Panel from './panel';
export const dynamic='force-dynamic';
export default async function Page(){if(!(await checkedSession(await headers())))redirect('/');return <Panel/>}
