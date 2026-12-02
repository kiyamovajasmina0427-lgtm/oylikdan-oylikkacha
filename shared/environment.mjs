export function isLocalTest(env){if(env.OYLIK_RUNTIME_MODE!=="test"||env.RENDER||env.RENDER_EXTERNAL_URL)return false;return /^http:\/\/(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}$/.test(env.BETTER_AUTH_URL||"")&&/^postgres(?:ql)?:\/\/[^:@/?#\s]+:[^@/?#\s]+@(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}\/(?:test|oylik_test)$/.test(env.DATABASE_URL||"")}

export function allowTestRequest(env,url){
  if(!isLocalTest(env)||typeof url!=="string"||!/^http:\/\/(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}(?:\/|$)/.test(url))return false;
  try{
    const request=new URL(url),configured=new URL(env.BETTER_AUTH_URL);
    return request.protocol===configured.protocol&&request.port===configured.port&&["localhost","127.0.0.1"].includes(request.hostname)&&!request.username&&!request.password;
  }catch{return false}
}

export function externalProviderAllowed(){return false}

// Hosted preview is opt-in and synthetic-only. Never reuse the production database.
export function isHostedPreview(env){
 if(env.OYLIK_RUNTIME_MODE!=='preview'||env.OYLIK_PREVIEW_ENABLED!=='1')return false;
 const secret=env.BETTER_AUTH_SECRET||'',invite=env.OYLIK_PREVIEW_INVITE||'';
 if(!/^[a-f0-9]{64}$/.test(secret)||!/^[a-f0-9]{64}$/.test(invite)||secret===invite||new Set(secret).size<8||new Set(invite).size<8)return false;
 try{
  const origin=new URL(env.BETTER_AUTH_URL||''),db=new URL(env.DATABASE_URL||'');
  if(origin.protocol!=='https:'||origin.origin!==env.BETTER_AUTH_URL||origin.username||origin.password||!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(origin.hostname)||origin.hostname.endsWith('.local')||origin.hostname.endsWith('.localhost'))return false;
  if(origin.hostname==='oylik-plus-s64z.onrender.com')return false;
  if(env.RENDER_EXTERNAL_URL&&env.RENDER_EXTERNAL_URL!==origin.origin)return false;
  if(!['postgres:','postgresql:'].includes(db.protocol)||!db.hostname||!db.username||!db.password||db.pathname!=='/oylik_staging'||db.hash)return false;
  const entries=[...db.searchParams.entries()];
  return entries.length===2&&db.searchParams.get('sslmode')==='require'&&db.searchParams.get('sslaccept')==='strict';
 }catch{return false}
}
// Separate, short-lived, operator-approved synthetic phone test. Never enable on Render.
export function isHostedDeviceTest(env){
 if(env.OYLIK_RUNTIME_MODE!=='device-test'||env.OYLIK_DEVICE_TEST_ENABLED!=='1'||env.OYLIK_PREVIEW_ENABLED==='1'||env.RENDER||env.RENDER_EXTERNAL_URL)return false;
 if(typeof env.OYLIK_DEVICE_TEST_UNTIL!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(env.OYLIK_DEVICE_TEST_UNTIL))return false;
 const end=Date.parse(env.OYLIK_DEVICE_TEST_UNTIL),remaining=end-Date.now();
 if(!Number.isFinite(end)||remaining<=0||remaining>48*3600000)return false;
 try{
  const origin=new URL(env.BETTER_AUTH_URL||''),db=new URL(env.DATABASE_URL||'');
  if(origin.origin!==env.OYLIK_DEVICE_TEST_ORIGIN||origin.port||origin.hostname.endsWith('.onrender.com')||db.pathname!=='/oylik_device_test')return false;
  db.pathname='/oylik_staging';
  return isHostedPreview({...env,OYLIK_RUNTIME_MODE:'preview',OYLIK_PREVIEW_ENABLED:'1',DATABASE_URL:db.toString()});
 }catch{return false}
}
export function accountEnabled(env){return isLocalTest(env)||isHostedPreview(env)||isHostedDeviceTest(env)}
function previewURL(env,url){
 if(!isHostedPreview(env)&&!isHostedDeviceTest(env))return null;
 try{const u=new URL(url);return u.origin===env.BETTER_AUTH_URL&&!u.username&&!u.password?u:null}catch{return null}
}
const previewDataPaths=new Set(['/api/finance','/api/workspaces','/api/family','/api/assistant','/api/legal']);
const devicePaths=new Set(['/api/finance','/api/workspaces','/api/assistant','/api/legal','/api/native-test/simulate','/api/native-test/contribution']);
export function allowDeviceRequest(env,url){return isHostedDeviceTest(env)&&devicePaths.has(previewURL(env,url)?.pathname)}
export function allowAccountRequest(env,url){return allowTestRequest(env,url)||allowDeviceRequest(env,url)||(isHostedPreview(env)&&previewDataPaths.has(previewURL(env,url)?.pathname))}
export function nativeFinanceWritesAllowed(env){return financialWritesAllowed(env)||isHostedDeviceTest(env)}
const previewAuthPost=new Set(['/api/auth/sign-up/email','/api/auth/sign-in/email','/api/auth/sign-out','/api/auth/two-factor/verify-totp','/api/auth/two-factor/verify-backup-code']);
export function allowAccountAuth(env,url,method){
 if(allowTestRequest(env,url))return true;
 const u=previewURL(env,url);
 return !!u&&(method==='GET'?u.pathname==='/api/auth/get-session':method==='POST'&&previewAuthPost.has(u.pathname));
}
export function syntheticPreviewEmail(value){return typeof value==='string'&&/^[a-z0-9][a-z0-9._+-]{0,63}@example\.test$/i.test(value)}

// No client-controlled headers or claims can enable financial writes.
// The local integration editor remains available; hosted accounts are read-only.
export function financialWritesAllowed(env){return isLocalTest(env)&&env.OYLIK_TEST_READ_ONLY!=='1'}

export function requiresPreviewAcceptance(env){return accountEnabled(env)&&!financialWritesAllowed(env)}

// This experiment does NOT enable hosted or production native authentication.
export function mobileProtocolTestEnabled(env){return isLocalTest(env)&&env.OYLIK_TEST_READ_ONLY==='1'&&env.OYLIK_MOBILE_PROTOCOL_TEST==='1'}
