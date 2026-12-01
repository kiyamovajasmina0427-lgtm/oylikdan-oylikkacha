import {headers} from 'next/headers';import {redirect} from 'next/navigation';import {auth} from '../../lib/auth';import {isLocalTest} from '../../shared/environment.mjs';import SecurityPanel from './panel';
export const dynamic='force-dynamic';
export default async function Page(){if(!isLocalTest(process.env)||!(await auth.api.getSession({headers:await headers()})))redirect('/');return <SecurityPanel/>}
