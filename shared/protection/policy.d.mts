type Identity={userId:string;role:string;provider:string;birthDate:string;status:string};
export function studentMode(identity:Identity|null,now:Date):string;
export function classifyDestination(id:unknown):string;
export function protectionDecision(settings:{blockRisk:boolean;pauseUntil:Date|null}|null,destination:unknown,now:Date):string;
