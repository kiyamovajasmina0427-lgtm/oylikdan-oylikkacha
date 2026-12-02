import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateGate, REQUIRED } from '../scripts/release-gate.mjs';

const sha = 'a'.repeat(40);
const repo = { full_name: 'kiyamovajasmina0427-lgtm/oylikdan-oylikkacha' };
const good = () => Object.keys(REQUIRED).map((workflow_id, index) => ({
  workflow_id: Number(workflow_id), id: index + 1, run_number: 1, run_attempt: 1,
  head_sha: sha, repository: repo, head_repository: repo, event: 'pull_request',
  status: 'completed', conclusion: 'success'
}));

test('all seven exact-source workflows pass but never approve release', () => {
  const result = evaluateGate(sha, good());
  assert.equal(result.gates.length, 7);
  assert.equal(result.ciPassed, true);
  assert.equal(result.releaseApproved, false);
});
test('missing, skipped, failed and in-progress gates fail closed', () => {
  assert.equal(evaluateGate(sha, good().slice(1)).ciPassed, false);
  for (const conclusion of ['skipped', 'failure', 'cancelled', null]) {
    const runs = good();
    runs[0].conclusion = conclusion;
    assert.equal(evaluateGate(sha, runs).ciPassed, false);
  }
  const runs = good();
  runs[0].status = 'in_progress';
  assert.equal(evaluateGate(sha, runs).ciPassed, false);
});
test('stale commit, fork, foreign repository and push event do not count', () => {
  for (const mutation of [
    { head_sha: 'b'.repeat(40) }, { head_repository: { full_name: 'fork/repo' } },
    { repository: { full_name: 'other/repo' } }, { event: 'push' }
  ]) {
    const runs = good();
    Object.assign(runs[0], mutation);
    assert.equal(evaluateGate(sha, runs).ciPassed, false);
  }
});
test('latest run and retry supersede earlier successful evidence', () => {
  for (const change of [{ run_number: 2 }, { run_attempt: 2 }]) {
    const runs = good();
    runs.push({ ...runs[0], ...change, conclusion: 'failure' });
    assert.equal(evaluateGate(sha, runs).ciPassed, false);
  }
});
test('duplicate latest run and invalid identity block the gate', () => {
  const runs = good();
  assert.equal(evaluateGate(sha, [...runs, { ...runs[0] }]).ciPassed, false);
  runs[0].run_attempt = 0;
  assert.equal(evaluateGate(sha, runs).ciPassed, false);
  assert.throws(() => evaluateGate('abc', []), TypeError);
  assert.throws(() => evaluateGate(sha, {}), TypeError);
});
