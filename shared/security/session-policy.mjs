export const IDLE_MS=30*60*1000;
export const HARD_MS=24*60*60*1000;
export function sessionUsable(record,now){
 if(!record||!(now instanceof Date)||!Number.isFinite(now.getTime()))return false;
 const t=now.getTime();
 return [record.createdAt,record.updatedAt,record.expiresAt].every(d=>d instanceof Date&&Number.isFinite(d.getTime()))&&record.createdAt.getTime()<=t&&record.updatedAt.getTime()<=t&&record.updatedAt.getTime()>t-IDLE_MS&&record.createdAt.getTime()>t-HARD_MS&&record.expiresAt.getTime()>t;
}
