import {createHash} from 'node:crypto';
import {prisma} from './db';
import {PREVIEW_DOCUMENTS,PREVIEW_POLICY_VERSION} from '../shared/legal/preview-documents.mjs';
const digest=(kind:string)=>createHash('sha256').update(JSON.stringify(PREVIEW_DOCUMENTS.find(d=>d.kind===kind))).digest('hex');
export const previewPolicy=Object.freeze({version:PREVIEW_POLICY_VERSION,termsHash:digest('terms'),privacyHash:digest('privacy')});
export function matchesPolicy(body:unknown):boolean{
 if(!body||typeof body!=='object')return false;
 const b=body as Record<string,unknown>;
 return b.version===previewPolicy.version&&b.termsHash===previewPolicy.termsHash&&b.privacyHash===previewPolicy.privacyHash&&b.termsAccepted===true&&b.privacyAcknowledged===true;
}
export async function acceptedPreviewPolicy(userId:string){
 const row=await prisma.previewAcceptance.findUnique({where:{userId_version:{userId,version:previewPolicy.version}}});
 return !!row&&row.termsHash===previewPolicy.termsHash&&row.privacyHash===previewPolicy.privacyHash;
}
