import {createHmac,timingSafeEqual} from 'node:crypto';
export function signDemoEvent(secret,payload){
 if(typeof secret!=='string'||!secret||typeof payload!=='string'||payload.length>4096)throw new TypeError('Invalid demo event');
 return createHmac('sha256',secret).update('oylik-demo-provider-v1\n'+payload).digest('hex');
}
export function verifyDemoEvent(secret,payload,signature){
 if(typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature)||signature.length!==64)return false;
 try{return timingSafeEqual(Buffer.from(signDemoEvent(secret,payload),'hex'),Buffer.from(signature,'hex'))}catch{return false}
}
