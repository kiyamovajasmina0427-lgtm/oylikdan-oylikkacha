// Server-side authorization for the legacy workspace API. Not a Student consent grant.
const ownerActions=new Set(["profile","plan","deletePlan","settlePlan","goal","updateGoal","deleteGoal"]);
const memberActions=new Set(["read","entry","deleteEntry"]);
export function workspaceAllows(role,action){
  if(role!=="OWNER"&&role!=="MEMBER")return false;
  if(memberActions.has(action))return true;
  return role==="OWNER"&&ownerActions.has(action);
}
export function canInvite(role,type){return role==="OWNER"&&type==="FAMILY"}
export function canDeleteEntry(role,userId,createdBy){
  return role==="OWNER"||(role==="MEMBER"&&typeof userId==="string"&&userId.length>0&&userId===createdBy);
}
