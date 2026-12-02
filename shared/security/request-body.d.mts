export function readBoundedJson(req:Request,limit?:number):Promise<{ok:false,status:number}|{ok:true,body:Record<string,any>}>;
