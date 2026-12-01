export function isLocalTest(env){if(env.OYLIK_RUNTIME_MODE!=="test"||env.RENDER||env.RENDER_EXTERNAL_URL)return false;return /^http:\/\/(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}$/.test(env.BETTER_AUTH_URL||"")&&/^postgres(?:ql)?:\/\/[^:@/?#\s]+:[^@/?#\s]+@(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}\/(?:test|oylik_test)$/.test(env.DATABASE_URL||"")}

export function allowTestRequest(env,url){return isLocalTest(env)&&typeof url==="string"&&(url===env.BETTER_AUTH_URL||url.startsWith(env.BETTER_AUTH_URL+"/"))}

export function externalProviderAllowed(){return false}
