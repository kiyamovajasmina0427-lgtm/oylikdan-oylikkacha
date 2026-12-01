export function checkedMinor(n){if(typeof n!=="bigint"||n<-(2n**63n)||n>2n**63n-1n)throw new RangeError("Minor units outside signed BIGINT");return n}

export function parseMinor(s){if(typeof s!=="string"||s.length>20||s.trim()!==s||!/^(0|-?[1-9]\d*)$/.test(s))throw new TypeError("Canonical integer string required");return checkedMinor(BigInt(s))}

export function serializeMinor(n){return checkedMinor(n).toString()}

export function somToMinor(s){if(typeof s!=="string"||s.length>24||s.trim()!==s||! /^-?(0|[1-9]\d*)(\.\d{1,2})?$/.test(s))throw new TypeError("Exact decimal UZS string required");const negative=s.startsWith("-");const [whole,fraction=""]=s.replace(/^-/,"").split(".");const result=BigInt(whole)*100n+BigInt(fraction.padEnd(2,"0"));return checkedMinor(negative?-result:result)}

export function legacySomToMinor(n){if(!Number.isSafeInteger(n))throw new TypeError("Legacy whole UZS integer required");return checkedMinor(BigInt(n)*100n)}

export function addMinor(a,b){return checkedMinor(checkedMinor(a)+checkedMinor(b))}

export function feeMinor(amount,basisPoints){checkedMinor(amount);if(amount<0n||!Number.isInteger(basisPoints)||basisPoints<0||basisPoints>10000)throw new RangeError("Invalid fee");return checkedMinor((amount*BigInt(basisPoints)+9999n)/10000n)}
