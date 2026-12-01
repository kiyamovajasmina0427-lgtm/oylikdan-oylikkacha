export function isLocalTest(env){if(env.OYLIK_RUNTIME_MODE!=="test"||env.RENDER||env.RENDER_EXTERNAL_URL)return false;return /^http:\/\/(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}$/.test(env.BETTER_AUTH_URL||"")&&/^postgres(?:ql)?:\/\/[^:@/?#\s]+:[^@/?#\s]+@(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}\/(?:test|oylik_test)$/.test(env.DATABASE_URL||"")}

export function allowTestRequest(env,url){
  if(!isLocalTest(env)||typeof url!=="string"||!/^http:\/\/(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}(?:\/|$)/.test(url))return false;
  try{
    const request=new URL(url),configured=new URL(env.BETTER_AUTH_URL);
    return request.protocol===configured.protocol&&request.port===configured.port&&["localhost","127.0.0.1"].includes(request.hostname)&&!request.username&&!request.password;
  }catch{return false}
}

export function externalProviderAllowed(){return false}
