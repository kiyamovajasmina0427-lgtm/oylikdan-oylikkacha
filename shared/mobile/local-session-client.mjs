// Browser/native transport experiment. Local loopback only, never ship in the offline APK.
const scope='finance.read',path='/api/mobile/preview';
const canonical=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(v);
const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export function createLocalMobileClient(origin,{transport=globalThis.fetch.bind(globalThis),crypto=globalThis.crypto,now=Date.now}={}){
 if(typeof origin!=='string'||!/^http:\/\/(127\.0\.0\.1|localhost):[1-9]\d{0,4}$/.test(origin)||new URL(origin).origin!==origin)throw Error('Local test origin required');
 let token=null,expires=0,generation=0,busy=false;
 const clear=()=>{generation++;token=null;expires=0;busy=false};
 function connected(){if(!token)return false;if(now()>=expires){clear();return false}return true}
 async function request({body,auth,workspace,credentials='omit'}={}){
  const url=new URL(path,origin);
  if(workspace!==undefined)url.searchParams.set('workspace',workspace);
  const headers={Accept:'application/json',...(body?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:'Bearer '+auth}:{})};
  const response=await transport(url.href,{method:body?'POST':'GET',headers,credentials,cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok)throw Object.assign(new Error('Mobile test request rejected'),{status:response.status});
  return response.json()
 }
 async function connect(){
  if(busy||connected())throw Error('Session already active');
  const gen=++generation;busy=true;const check=()=>{if(gen!==generation)throw Error('Session cancelled')};
  try{
   const verifier=base64url(crypto.getRandomValues(new Uint8Array(32)));
   const challenge=base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));check();
   const grant=await request({body:{action:'issue',challenge},credentials:'same-origin'});check();
   if(grant?.simulated!==true||grant.scope!==scope||!canonical(grant.code)||!Number.isInteger(grant.expiresIn)||grant.expiresIn<1||grant.expiresIn>120)throw Error('Invalid grant');
   const start=now(),result=await request({body:{action:'exchange',code:grant.code,verifier}});check();
   if(result?.simulated!==true||result.scope!==scope||result.tokenType!=='Bearer'||!canonical(result.accessToken)||!Number.isInteger(result.expiresIn)||result.expiresIn<1||result.expiresIn>300||now()>=start+result.expiresIn*1000)throw Error('Invalid access token');
   token=result.accessToken;expires=start+result.expiresIn*1000;
  }catch(e){if(gen===generation)clear();throw e}finally{if(gen===generation)busy=false}
 }
 async function read(workspace){
  if(!connected())throw Error('Mobile test session expired');
  const gen=generation,auth=token;
  try{
   const r=await request({auth,workspace});
   if(gen!==generation||!connected())throw Error('Session cancelled');
   if(r?.simulated!==true||r.scope!==scope)throw Error('Invalid response scope');
   return r;
  }catch(e){if(gen===generation)clear();throw e}
 }
 return Object.freeze({
  connect,connected,clear,
  async list(){const r=await read();if(!Array.isArray(r.workspaces)||r.workspaces.length>100||r.workspaces.some(w=>typeof w?.id!=='string'||w.id.length<1||w.id.length>128||typeof w.name!=='string'||!['PERSONAL','FAMILY'].includes(w.type)||!['OWNER','MEMBER'].includes(w.role))){clear();throw Error('Invalid workspace list')}return r.workspaces},
  async summary(id){if(typeof id!=='string'||id.length<1||id.length>128)throw Error('Invalid workspace');const r=await read(id);if(r.workspace!==id||!Number.isSafeInteger(r.balance)||typeof r.today!=='string'||(r.forecast!==null&&(!Number.isSafeInteger(r.forecast?.limit)||r.forecast.limit<0||!Number.isSafeInteger(r.forecast?.days)||r.forecast.days<0||r.forecast.days>366))){clear();throw Error('Invalid summary')}return {workspace:id,balance:r.balance,today:r.today,forecast:r.forecast===null?null:{limit:r.forecast.limit,days:r.forecast.days}}},
  async revoke(){const auth=connected()?token:null;clear();if(auth){const r=await request({body:{action:'revoke'},auth});if(r?.revoked!==true)throw Error('Revocation unconfirmed')}}
 })
}
