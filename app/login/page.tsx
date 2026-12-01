import {redirect} from 'next/navigation';import {isLocalTest} from '../../shared/environment.mjs';import Auth from '../auth/form';
export const dynamic='force-dynamic';
export default function LoginPage(){if(!isLocalTest(process.env))redirect('/');return <Auth initialMode="login" separate/>}
