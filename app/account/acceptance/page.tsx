import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {requiresPreviewAcceptance} from '../../../shared/environment.mjs';
import {checkedSession} from '../../../lib/guard';
import {acceptedPreviewPolicy,previewPolicy} from '../../../lib/preview-legal';
import AcceptanceForm from './form';
export const dynamic='force-dynamic';
export default async function AcceptancePage(){if(!requiresPreviewAcceptance(process.env))redirect('/');const s=await checkedSession(await headers());if(!s)redirect('/login');if(await acceptedPreviewPolicy(s.user.id))redirect('/account');return <AcceptanceForm policy={previewPolicy}/>}
