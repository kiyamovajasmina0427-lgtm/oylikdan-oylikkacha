type Env = Record<string,string|undefined>;
export function isLocalTest(env:Env):boolean;
export function allowTestRequest(env:Env,url:string):boolean;
export function externalProviderAllowed():boolean;
export function isHostedPreview(env:Env):boolean;
export function accountEnabled(env:Env):boolean;
export function allowAccountRequest(env:Env,url:string):boolean;
export function allowAccountAuth(env:Env,url:string,method:string):boolean;
export function syntheticPreviewEmail(value:unknown):boolean;
