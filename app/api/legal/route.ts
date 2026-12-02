import {requestGateURL} from '../../../shared/security/device-proxy.mjs';
import {readBoundedJson} from '../../../shared/security/request-body.mjs';
import {allowAccountRequest,requiresPreviewAcceptance} from '../../../shared/environment.mjs';
import {checkedSession,originOK,fail,domainRate} from '../../../lib/guard';
import {previewPolicy,matchesPolicy,acceptedPreviewPolicy} from '../../../lib/preview-legal';
import {prisma} from '../../../lib/db';
import {PREVIEW_DOCUMENTS} from '../../../shared/legal/preview-documents.mjs';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
async function eligible(req:Request){if(!requiresPreviewAcceptance(process.env)||!allowAccountRequest(process.env,requestGateURL(process.env,req)))return null;return checkedSession(req.headers)}
export async function GET(req:Request){const s=await eligible(req);if(!s)return fail('Unauthorized',401);if(!await domainRate(s.user.id,'preview-policy-read',60))return fail('Rate limited',429);return reply({...previewPolicy,documents:PREVIEW_DOCUMENTS,accepted:await acceptedPreviewPolicy(s.user.id)})}
export async function POST(req:Request){
 const s=await eligible(req);if(!s)return fail('Unauthorized',401);if(!originOK(req))return fail('Forbidden',403);
 if(!await domainRate(s.user.id,'preview-policy-write',15))return fail('Rate limited',429);
 const parsed=await readBoundedJson(req);if(!parsed.ok)return fail('Invalid request body',parsed.status);const b=parsed.body;if(!matchesPolicy(b))return fail('Current terms acceptance and privacy acknowledgment required',409);
 const row=await prisma.previewAcceptance.upsert({where:{userId_version:{userId:s.user.id,version:previewPolicy.version}},create:{userId:s.user.id,...previewPolicy},update:{}});
 if(row.termsHash!==previewPolicy.termsHash||row.privacyHash!==previewPolicy.privacyHash)return fail('Policy version conflict',409);
 return reply({accepted:true,version:row.version,acceptedAt:row.acceptedAt});
}
