import {redirect} from 'next/navigation';import {accountEnabled,isHostedPreview,isHostedDeviceTest} from '../../shared/environment.mjs';import Auth from '../auth/form';
export const dynamic='force-dynamic';
export default function RegisterPage(){if(!accountEnabled(process.env))redirect('/');return <Auth preview={isHostedPreview(process.env)||isHostedDeviceTest(process.env)} initialMode="register" separate/>}
