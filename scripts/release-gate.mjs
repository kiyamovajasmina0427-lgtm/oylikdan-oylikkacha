import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const REPOSITORY = 'kiyamovajasmina0427-lgtm/oylikdan-oylikkacha';
export const REQUIRED = Object.freeze({
  436917090: 'General CI',
  437682273: 'Native compile / R8 / lint',
  437698417: 'Preview configuration',
  437709038: 'Security hardening',
  437710616: 'Dependency remediation',
  437847239: 'Source and history audit',
  437856217: 'Isolated TLS and restore drill'
});

// Offline consistency check only. Input must come from the authenticated
// GitHub API, including all pages for this exact SHA. Never author evidence.
export function evaluateGate(sha, runs) {
  if (!/^[0-9a-f]{40}$/.test(sha) || !Array.isArray(runs)) {
    throw new TypeError('Expected full lowercase commit SHA and workflow_runs array');
  }
  const gates = Object.entries(REQUIRED).map(([id, name]) => {
    const matches = runs.filter(run =>
      run && String(run.workflow_id) === id && run.head_sha === sha &&
      run.repository?.full_name === REPOSITORY &&
      run.head_repository?.full_name === REPOSITORY &&
      run.event === 'pull_request');
    if (!matches.length) return { name, pass: false, reason: 'missing exact-source PR run' };
    if (matches.some(run => !Number.isSafeInteger(run.run_number) || run.run_number < 1 ||
      !Number.isSafeInteger(run.run_attempt) || run.run_attempt < 1 ||
      !Number.isSafeInteger(run.id) || run.id < 1)) {
      return { name, pass: false, reason: 'invalid run identity' };
    }
    matches.sort((a, b) => b.run_number - a.run_number || b.run_attempt - a.run_attempt);
    const latest = matches[0];
    if (matches.slice(1).some(run => run.run_number === latest.run_number &&
      run.run_attempt === latest.run_attempt)) {
      return { name, pass: false, reason: 'ambiguous latest run' };
    }
    const pass = latest.status === 'completed' && latest.conclusion === 'success';
    return { name, pass, run: latest.id, attempt: latest.run_attempt,
      reason: pass ? 'success' : String(latest.status) + '/' + String(latest.conclusion) };
  });
  return { sha, ciPassed: gates.every(gate => gate.pass), gates, releaseApproved: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 4) throw new Error('Usage: node scripts/release-gate.mjs COMMIT_SHA workflow-runs.json');
    const [sha, file] = process.argv.slice(2);
    const evidence = JSON.parse(readFileSync(file, 'utf8'));
    const result = evaluateGate(sha, Array.isArray(evidence) ? evidence : evidence.workflow_runs);
    console.log(JSON.stringify(result, null, 2));
    console.error('CI evidence only. Physical device, actual hosted TLS, signing and production approval remain separate gates.');
    process.exitCode = result.ciPassed ? 0 : 1;
  } catch (error) {
    console.error('Invalid release-gate input: ' + error.message);
    process.exitCode = 2;
  }
}
