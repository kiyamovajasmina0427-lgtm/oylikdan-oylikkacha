type Env=Record<string,string|undefined>;
export function deviceProxyConfigured(env:Env):boolean;
export function deviceProxyAuthenticated(env:Env,headers:Headers):boolean;
export function requestGateURL(env:Env,req:{url:string,headers:Headers}):string;
export function withoutDeviceProxyToken(headers:Headers):Headers;
