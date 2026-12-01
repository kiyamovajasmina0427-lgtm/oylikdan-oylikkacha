type Env = Record<string,string|undefined>;
export function isLocalTest(env:Env):boolean;
export function allowTestRequest(env:Env,url:string):boolean;
export function externalProviderAllowed():boolean;
