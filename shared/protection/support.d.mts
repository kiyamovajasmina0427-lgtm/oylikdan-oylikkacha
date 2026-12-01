export const PLANS:readonly string[];export const HELP_CATEGORIES:readonly string[];
export const LESSONS:readonly {id:string;uz:string;ru:string;bodyUz:string;bodyRu:string;questionUz:string;questionRu:string;correct:boolean}[];
export function helpAmount(category:unknown,value:unknown):bigint;
export function lessonCorrect(id:unknown,answer:unknown):boolean;
export function planFeatures(plan:unknown):{plan:string;simulated:boolean;chargeMinor:string;protection:boolean;education:boolean;advancedInsights:boolean};
export function noticeCutoff(now:Date):Date;
