# OYLIK+ Mobile-First — accepted 2026-12-01
Supersedes the web-only release scope, not the six approved packages or the 84 existing task IDs. Android APK is mandatory for hackathon; signed AAB is a release artifact, not proof of Play publication. No paid services or main/Render changes.
## Architecture
Web/PWA: existing Next.js 15 backend and UI. Mobile: independent static React client, first export via Next.js in mobile/, then Capacitor 8 Android wrapper. Share browser-safe UI and pure domain helpers; never bundle Prisma, server auth or secrets. Demo APK works locally with synthetic in-memory state; no live endpoints, persistent personal data or real provider calls. Production native client later uses HTTPS API, explicit native OAuth/OIDC authorization code with PKCE via system browser (subject to provider support), exact redirect URIs, Android Keystore-backed token storage, short sessions and server-side consent checks; do not reuse cookie/Origin checks as native authentication. Device biometrics are local unlock, not legal identity. No production CORS expansion in this increment.
## Package updates
1 Master Architecture: separate mobile build target, common API contract.
2 Security & Identity: mobile threat model, secure storage, logout/revoke, no sensitive cache or logs, TLS and release signing.
3 Smart Finance: shared calculations and consistent API results; real balances server-authoritative.
4 Student Protect: same server consent and age lifecycle; no sensitive push payload.
5 Smart Pay: same quotes/idempotency/reconciliation; no secret keys, PIN/CVV/OTP in APK; demo only.
6 Quality & Launch: responsive 360/390/768/desktop, Android emulator and physical phone, signed APK/AAB, PWA validation and rollback.
## Backlog
Original 84 tasks unchanged. Add 10 distinct mobile tasks (94 total, 5 previously accepted = 5.32%; these are counts, not effort).
MOB-01 shared mobile static UI build, no server bundle (stage 01)
MOB-02 Capacitor Android bootstrap, locked dependencies and debug build (05; deferred by owner)
MOB-03 native auth contract and threat model, demo isolation (01)
MOB-04 mobile finance, reconciliation and offline read policy (02)
MOB-05 mobile consent/Student Protect, revocation, notification privacy (03)
MOB-06 mobile quote/guard/payment lifecycle and safe retry (04)
MOB-07 Android emulator and physical phone testing, accessibility and offline demo (05)
MOB-08 signed demo APK, signing integrity and install verification (05)
MOB-09 AAB build, release signing, versioning and artifact verification (05)
MOB-10 Play publishing, current target SDK, policies and production native integration audit (06)
Stage allocation: 00 BASE01–05=5; 01 SEC01–08 UX01/04/06 MOB01/03=13; 02 LED01–08 FIN01–09 UX02–03 MOB04=20; 03 STU01–10 NTF01–02 MOB05=13; 04 PAY01–12 BILL01–02 MOB06=15; 05 AI01–03 UX05/07/08 QA01–09 MOB02/07–09=19; 06 COM01–08 MOB10=9. Total 94; hackathon target 85/94 before commercial. Tests follow each stage, no stage acceptance without evidence.
## Stage 01 slice A
Shared UI + standalone export + scoped workspace role policy + stronger test auth config. Native bootstrap, persistent consent/audit, MFA, distributed rate limit, identity adapters and privacy center remain open. No claims of signed APK/AAB or production native auth. Keep original lockfile unchanged. CI must validate both web and static export. Use official Capacitor v8 docs; choose exact patch and generate separate reviewed lockfile before installing native dependencies. Native signing keys never in Git or AI prompts. No Google Play purchase without owner approval.

## Owner change: defer native packaging
No automatic APK/AAB builds during stages 01–04. Keep root web and mobile static export CI. Native workflow is reserved for the Stage 05 release branch and explicit manual runs. Earlier Android debug build is historical only. No release signing or artifact acceptance now.
