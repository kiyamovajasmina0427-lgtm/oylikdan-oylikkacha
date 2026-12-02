# I4 — final CI evidence gate (not release approval)

The integrated candidate is kept on feature/i3-device-test-readiness because the existing seven PR workflows explicitly recognize that branch. No merge, deployment, signing, emulator or server access is performed by this gate.

## Operator procedure

1. Read the current candidate head from GitHub; record its full 40-character SHA.
2. With an authorized read-only GitHub CLI session, export **all** workflow-run pages for that exact SHA. Example (replace SHA with the reviewed head):

```sh
SHA=REPLACE_WITH_REVIEWED_40_CHARACTER_SHA
set -o pipefail
gh api --paginate "repos/kiyamovajasmina0427-lgtm/oylikdan-oylikkacha/actions/runs?head_sha=$SHA&event=pull_request&per_page=100" --jq '.workflow_runs[]' | jq -s . > workflow-runs.json
node scripts/release-gate.mjs "$SHA" workflow-runs.json
```

3. Exit 0 means the latest exact-source same-repository PR runs for all seven required workflow IDs succeeded. Exit 1 means missing, skipped, incomplete, failed or ambiguous evidence. Exit 2 means invalid input. The script does not authenticate the exported file; use fresh trusted API data and inspect job/step-level results, artifact checksums and the actual branch head separately. Never use hand-written evidence. Do not commit the export (it may contain user metadata).
4. Review the seven gates: general checks, native compile/R8/lint, preview config, security hardening, dependency remediation, source/history audit, isolated TLS/restore drill. The two intentionally skipped offline-demo and emulator-connected workflows are not part of this candidate's seven CI gates. A skip in any required gate blocks.
5. Run unit tests with `node --test tests/release-gate.test.mjs` (also included by npm test). Recheck latest branch head after collecting evidence. Any source change requires new evidence.

## Independent release blockers

- Actual approved HTTPS host, isolated synthetic DB, DNS/certificate/firewall and off-host restore verification.
- Physical Android test per I3 checklist, including biometrics, backup/transfer, session expiry, recovery and data parity.
- Exact hosted debug APK signature/hash and real target verification; example.org template and unsigned AAB are not distributable production builds.
- Production signing, legal/brand/provider review, independent security assessment and authorized branch protection/merge approval.

The previous exact SHA 35c7ed13fb442fb7ec71880a2e4b0ff6fa60f301 passed seven CI workflows; do not transfer that PASS to new commits. Main cdecd21ec5d68dd73af7149b6aa050dda2f44efd and Render remain unchanged. Hetzner is outside current authorization.
