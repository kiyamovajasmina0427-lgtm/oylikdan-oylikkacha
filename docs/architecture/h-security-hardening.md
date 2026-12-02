# H security hardening — mentor review candidate
Scope: synthetic hackathon test application only, not a production financial service. Branch feature/h-security-hardening; keep Main and Render unchanged. No server connection, real PII or real payments.
 
## Threat model
Trust boundaries: untrusted Android/browser input -> HTTPS proxy -> authenticated application -> workspace authorization -> isolated PostgreSQL. Threats: stolen session, account enumeration/brute force, cross-workspace access, injection, replay, resource exhaustion, overlay/screen capture, dependency compromise, misconfiguration/secret exposure, loss of backups. Real providers deliberately disabled.
 
## Implemented changes and expected evidence
- Native all-screen FLAG_SECURE, Android 12+ overlay hiding, obscured-touch filtering, pause interaction guard and confirmation dismissal; request/response bounds, JSON response type; logout distinguishes acknowledged remote success from local-only closure. PIN is process-session HMAC/Keystore, no persistence; biometric still not cryptographically bound.
- Backend stream-counted 16 KiB JSON parser, content-type and object validation for auth/legal/finance/workspace/assistant/simulation/contribution. Finance read caps and write caps fail explicitly, never silently truncate financial totals. Workspace create rate limited.
- CI targeted source/secret patterns, npm audit high/critical gate, CycloneDX SBOM, regression unit tests, source commit evidence. Targeted scanner does not constitute full SAST, secret-history scan or independent penetration test. npm advisory report depends on registry availability. Failed/unavailable checks are not a security pass.
- Existing CI tests cover synthetic auth, TOTP, revoke, rate counter, consent, cross-workspace access, SQL constraints and read-only preview.
 
## Open release gates
Main protection not changed: connector lacks branch protection action; owner must enable required reviews/status checks and disallow force push/deletion. Review GitHub alerts and run full history secret scan + broad SAST with approved tools. Audit dependency findings, patch safely and rerun. Legacy entry retry/idempotency, canonical V2 ledger migration, per-user quotas, complete transactional membership read locking, API body limits on local-only endpoints and security logging/monitoring remain open. Do not treat debug APK or synthetic mode as production. Test physical Android lifecycle/PIN/biometric, real TLS and origin/auth/consent integration, backup restore, restricted role permissions, firewall and threat model independently. Full MASVS/ASVS compliance not asserted. No release until relevant gates satisfied.
