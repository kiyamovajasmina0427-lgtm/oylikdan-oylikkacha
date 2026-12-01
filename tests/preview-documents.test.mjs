import test from 'node:test';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {PREVIEW_DOCUMENTS,PREVIEW_POLICY_VERSION} from '../shared/legal/preview-documents.mjs';
import {requiresPreviewAcceptance} from '../shared/environment.mjs';
test('versioned distinct frozen test notices',()=>{assert.match(PREVIEW_POLICY_VERSION,/^preview-/);assert.deepEqual(PREVIEW_DOCUMENTS.map(d=>d.kind),['terms','privacy']);assert.ok(PREVIEW_DOCUMENTS.every(d=>Object.isFrozen(d)&&Object.isFrozen(d.sections)&&d.sections.every(Object.isFrozen)));assert.notEqual(...PREVIEW_DOCUMENTS.map(d=>createHash('sha256').update(JSON.stringify(d)).digest('hex')))});
test('isolated reader requires acceptance but original local editor does not',()=>{const e={OYLIK_RUNTIME_MODE:'test',BETTER_AUTH_URL:'http://127.0.0.1:3000',DATABASE_URL:'postgresql://u:p@127.0.0.1:5432/test'};assert.equal(requiresPreviewAcceptance(e),false);assert.equal(requiresPreviewAcceptance({...e,OYLIK_TEST_READ_ONLY:'1'}),true);assert.equal(requiresPreviewAcceptance({...e,OYLIK_RUNTIME_MODE:'demo',OYLIK_TEST_READ_ONLY:'1'}),false)});
