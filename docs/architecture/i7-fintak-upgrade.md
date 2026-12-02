# I7 — Fintak product upgrade

Base: I6 physical phone candidate 80715c80. User selected family-wallet logo concept 3. I6 loopback APK and backend remain the reference for the successful user-reported physical smoke test; detailed per-feature results were not recorded.

## First slice
- Update visible Fintak naming in selected web, PWA and Android surfaces; preserve application IDs, env keys, database names, authentication cookie namespace and legacy internal identifiers for compatibility. This is not a complete rename or logo installation.
- Family and protection POST routes now use the existing bounded JSON parser. HTTP integration cases assert wrong media type, array and oversized body rejection. CI and phone validation pending.

## Product requirements / release gates
- Student: separately identifiable panel, stipend and irregular income, tuition/rent/transport/food categories, daily limit and emergency reserve, forecast to next income, goals and education. Student Protect must retain explicit consent and must not imply real identity verification. Do not infer eligibility from a UI selection.
- Family: owner/member permissions enforced on server, invite expiry/replay, member revocation, separate shared and personal data, contribution calculation, shared goals and recurring obligations. Negative tests for cross-workspace reads/writes and revoked members.
- Demo accounts: independent synthetic personal, student, family owner and family member; create only in an explicitly isolated loopback test environment, generated unique passwords, no credentials committed, no admin grants, no production login shortcut. Seed through normal authentication and membership APIs. Verify login and isolation for each role.
- UX: distinct profile navigation, separate routes, touch targets, contrast, dark mode, empty/error/loading states, Uzbek copy, approved logo in launcher/splash/web and PWA. Keep application ID until migration explicitly planned.
- Security: dependency/SAST review, session lifecycle, request bounds, origin checks, membership and consent, idempotency/ledger integrity, release signing and TLS. No real payment/identity provider claims.
- CI: unit, Prisma validation, production build, integration, Android compile/security, browser evidence and physical rerun. No release approval without evidence.
- Keep main, Render and Hetzner untouched. I6 runner intentionally rejects changed source; prepare a separately scoped I7 runner after Android/backend versions are matched. Never bypass I6 lineage check or modify a live test checkout.

## Second slice: public website and connected profiles
- Public /website explains Personal, Student and Family separately and distinguishes local test from live bank integrations. Public / remains synthetic, /account requires authenticated session and gated environment. Render is configured for main/demo only; no deployment performed.
- Web account profile context derives from the server's synthetic student identity and workspace membership. Student dashboard and suggested categories use existing PERSONAL workspace; this is a dedicated UI, not a new schema or entitlement. Family owner/member context and leave action now exposed. Android lists only the signed-in user's memberships and opens pre-provisioned family workspaces rather than creating a separate family on every member login. Backend remains authoritative.
- Added browser and authenticated membership listing checks. Selected raster logo, comprehensive UX, Android family invite/revoke, remaining owner-only control presentation, ledger migration and physical retest remain release gates.

## Third slice: family management and I7 brand
- Family invite, accept, leave and owner revocation are available in web/local Android. Workspace row locks serialize membership mutations with legacy finance writes. Limits: 50 family members, 20 outstanding invites. Roster exposes removable member IDs only to local family owners. Added revocation/replay/leave regression checks. Hosted Android still disallows family writes.
- A simplified original vector adaptation of selected family-wallet concept 3 is used in web, PWA and Android launcher/header/welcome. Exact generated raster remains separate; design review pending. Version 0.4, same package ID; do not overwrite I6 until approved physical test. Debug signatures may differ between CI runs.
- New I7 local runner: use a fresh checkout at the reviewed CI artifact SOURCE-COMMIT.txt; provide verified local APK SHA256 from SHA256SUMS.txt. Installed APK hash must match. Requires local Docker, Node 22, USB and free port 3000. Seeds four isolated synthetic accounts and prints their generated passwords only to the operator's local console, not CI. No secrets in git. Ctrl+C disposes only the I7 test database. I6 runner unchanged. Script not yet executed on physical device.

## Fourth slice: student consent and budget consistency
- Local Android now exposes synthetic identity enrollment, directional scope-specific requests, supporter acceptance, revocation and authorized summary retrieval through existing server APIs. Hosted build remains denied. No raw passwords, private transactions or automatic real provider checks. Demo family owner is a synthetic supporter; initial risk request is pending, not accepted. Legacy student demo summary regression verifies the exact balance and revocation.
- Payment guard and scoped summary use V2 cycle if present; otherwise bounded legacy budget data is converted exactly to minor UZS units, only if no V2 import/journal/plan exists. Never add two balances together. Existing V2 migration is not performed; full client migration and reconciliation remain release gates.
- Smart Finance and Demo Payment POST routes receive bounded JSON where previously unbounded. CI and physical testing remain required.
