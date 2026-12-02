import fs from 'node:fs';
const input=process.argv[2];
let report;try{report=JSON.parse(fs.readFileSync(input,'utf8'))}catch{console.error('npm audit report unavailable');process.exit(2)}
const v=report.metadata?.vulnerabilities;
if(report.error||!v||!['info','low','moderate','high','critical','total'].every(k=>Number.isInteger(v[k])&&v[k]>=0)){console.error('npm audit returned no valid vulnerability counts');process.exit(2)}
console.log(JSON.stringify({vulnerabilities:v},null,2));
if(v.high||v.critical)process.exitCode=1;
