export const IDLE_MS:number;
export const HARD_MS:number;
export function sessionUsable(record:{createdAt:Date;updatedAt:Date;expiresAt:Date}|null,now:Date):boolean;
