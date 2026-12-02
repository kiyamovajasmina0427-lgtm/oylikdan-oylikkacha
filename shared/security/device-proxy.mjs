import {timingSafeEqual} from 'node:crypto';
import {isHostedDeviceTest} from '../environment.mjs';
// Only the isolated device-test reverse proxy has this independent secret.
// Never derive trust from an incoming forwarded host alone.
export function deviceProxyConfigured(env){
 const key=env.OYLIK_DEVICE_PROXY_TOKEN||'';
 return /^[a-f0-9]{64}$/.test(key)&&new Set(key).size>=8&&key!==env.BETTER_AUTH_SECRET&&key!==env.OYLIK_PREVIEW_INVITE;
}
export function deviceProxyAuthenticated(env,headers){
 if(!isHostedDeviceTest(env)||!deviceProxyConfigured(env))return false;
 const expected=new URL(env.BETTER_AUTH_URL).host;
 const key=headers.get('x-oylik-device-proxy')||'';
 return /^[a-f0-9]{64}$/.test(key)&&timingSafeEqual(Buffer.from(key),Buffer.from(env.OYLIK_DEVICE_PROXY_TOKEN))&&
 headers.get('host')===expected&&headers.get('x-forwarded-host')===expected&&headers.get('x-forwarded-proto')==='https'&&headers.get('x-forwarded-port')==='443';
}
export function requestGateURL(env,req){
 if(!isHostedDeviceTest(env))return req.url;
 if(!deviceProxyAuthenticated(env,req.headers))return '';
 try{
  const u=new URL(req.url);
  if(u.username||u.password||u.hash)return '';
  // Next may construct the absolute URL from its private listen address.
  // The exact configured external origin is authoritative, never the forwarded header value.
  if(u.origin!==env.BETTER_AUTH_URL&&
     !(['http:','https:'].includes(u.protocol)&&['0.0.0.0','127.0.0.1','localhost','app'].includes(u.hostname)&&u.port==='3000'))return '';
  const out=new URL(env.BETTER_AUTH_URL);out.pathname=u.pathname;out.search=u.search;return out.href;
 }catch{return ''}
}
export function withoutDeviceProxyToken(headers){const copy=new Headers(headers);copy.delete('x-oylik-device-proxy');return copy}
