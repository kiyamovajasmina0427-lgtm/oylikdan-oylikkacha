import {headers} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import {mobileProtocolTestEnabled} from '../../../shared/environment.mjs';
import {checkedSession} from '../../../lib/guard';
import {acceptedPreviewPolicy} from '../../../lib/preview-legal';
import MobileLab from './panel';
export const dynamic='force-dynamic';
export default async function Page(){if(!mobileProtocolTestEnabled(process.env))notFound();const s=await checkedSession(await headers());if(!s)redirect('/login');if(!await acceptedPreviewPolicy(s.user.id))redirect('/account/acceptance');return <MobileLab/>}
