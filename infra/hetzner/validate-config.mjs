import assert from 'node:assert/strict';import fs from 'node:fs';import {smokeOrigin} from '../../shared/security/preview-preflight.mjs';
const host=process.env.PREVIEW_HOST,db=process.env.DB_TLS_HOST;
assert.ok(smokeOrigin('https://'+host),'Invalid/forbidden preview host');
assert.ok(smokeOrigin('https://'+db)&&db!==host,'Separate valid DB TLS host required');
for(const key of ['POSTGRES_IMAGE','NGINX_IMAGE'])assert.match(process.env[key]||'',/^[-a-zA-Z0-9./:_]+@sha256:[a-f0-9]{64}$/);
assert.match(process.env.APP_IMAGE||'',/^local\/oylik-preview:[a-f0-9]{40}$/);
for(const file of ['compose.yml','pg_hba.conf','nginx.conf.template'])assert.ok(fs.existsSync(new URL(file,import.meta.url)));
console.log('PASS preview configuration input format (not a connectivity or certificate check)');
