export type MobileWorkspace={id:string;name:string;type:'PERSONAL'|'FAMILY';role:'OWNER'|'MEMBER'};
export type MobileSummary={workspace:string;balance:number;today:string;forecast:null|{limit:number;days:number}};
export type LocalMobileClient={connect():Promise<void>;connected():boolean;clear():void;list():Promise<MobileWorkspace[]>;summary(id:string):Promise<MobileSummary>;revoke():Promise<void>};
export function createLocalMobileClient(origin:string,options?:{transport?:typeof fetch;crypto?:Crypto;now?:()=>number}):LocalMobileClient;
