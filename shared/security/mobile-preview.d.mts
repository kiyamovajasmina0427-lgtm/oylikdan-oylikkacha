export const CODE_TTL_MS:number;export const TOKEN_TTL_MS:number;
export function opaqueSecret():string;
export function validSecret(value:unknown):value is string;
export function secretHash(value:string):string;
export function codeChallenge(verifier:string):string;
export function verifyChallenge(verifier:unknown,challenge:unknown):boolean;
export function bearerSecret(header:unknown):string|null;
