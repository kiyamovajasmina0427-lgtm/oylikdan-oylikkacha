import {headers} from 'next/headers';import {redirect} from 'next/navigation';import {checkedSession} from '../../lib/guard';import {isLocalTest} from '../../shared/environment.mjs';import SecurityPanel from './panel';
export const dynamic='force-dynamic';
export default async function Page(){if(!isLocalTest(process.env)||!(await checkedSession(await headers())))redirect('/');return <SecurityPanel/>}
