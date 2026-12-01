import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
export const CODE_TTL_MS=120000;
export const TOKEN_TTL_MS=300000;
export function opaqueSecret(){return randomBytes(32).toString('base64url')}
export function validSecret(value){return typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value)&&Buffer.from(value,'base64url').toString('base64url')===value}
export function secretHash(value){if(!validSecret(value))throw Error('Invalid secret');return createHash('sha256').update(value,'ascii').digest('hex')}
export function codeChallenge(verifier){if(!validSecret(verifier))throw Error('Invalid verifier');return createHash('sha256').update(verifier,'ascii').digest('base64url')}
export function verifyChallenge(verifier,challenge){return validSecret(verifier)&&validSecret(challenge)&&timingSafeEqual(Buffer.from(codeChallenge(verifier),'ascii'),Buffer.from(challenge,'ascii'))}
export function bearerSecret(header){if(typeof header!=='string'||!header.startsWith('Bearer '))return null;const value=header.slice(7);return validSecret(value)?value:null}
