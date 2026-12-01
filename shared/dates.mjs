export function isCivilDate(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.startsWith("0000"))return false;const t=Date.parse(s+"T00:00:00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s}

export function dayIndex(s){if(!isCivilDate(s))throw new RangeError("Invalid civil date");return Date.parse(s+"T00:00:00Z")/86400000}

export function daysBetween(start,end){return dayIndex(end)-dayIndex(start)}

export function addDays(date,days){if(!Number.isSafeInteger(days))throw new TypeError("Integer days required");const d=new Date((dayIndex(date)+days)*86400000);if(!Number.isFinite(d.getTime()))throw new RangeError("Date overflow");const value=d.toISOString().slice(0,10);if(!isCivilDate(value))throw new RangeError("Date overflow");return value}

export function tashkentDate(now=new Date()){if(!(now instanceof Date)||!Number.isFinite(now.getTime()))throw new TypeError("Valid Date required");const p=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tashkent",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);const get=k=>p.find(x=>x.type===k)?.value;const value=`${get("year")?.padStart(4,"0")}-${get("month")}-${get("day")}`;if(!isCivilDate(value))throw new RangeError("Date outside supported range");return value}
