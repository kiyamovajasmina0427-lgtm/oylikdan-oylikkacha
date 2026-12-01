# EPIC 00 audit — 2026-12-01
Baseline main cdecd21ec5d68dd73af7149b6aa050dda2f44efd; implementation commit b0d75527a83abb0bc1c658ef92b460a791bd37f6.

## Evidence
Node.js v22.16.0: node --test tests/*.test.mjs — 77 tests, 77 pass, 0 fail. All eight local module/test file Git blob hashes were compared with the branch's exact blobs (shared/money.mjs, shared/dates.mjs, shared/environment.mjs, tests/foundation.test.mjs, lib/finance.mjs, lib/insights.mjs, tests/finance.test.mjs, tests/insights.test.mjs). 49 new cases: 25 money, 11 date, 13 environment; 28 legacy regressions. These tests cover pure functions, not actual HTTP access or production security. A follow-up configuration change binds local dev/start to loopback and removes db push from demo startup; this does not change the eight tested files.

## Open gates
- BASE-02 blocked: npm registry DNS resolution failed in the local test environment. No generated lockfile or reproducible npm ci yet. Do not fabricate lock. CI workflow defined, but combined commit status returned no checks; no green CI claim.
- Full Next.js build, Prisma validation, local PostgreSQL HTTP integration, demo denial smoke and browser E2E not verified in this environment. Build and HTTP integration are mandatory before EPIC acceptance and before merge.
- BASE-04 is a source-level isolation implementation; verify actual requests in CI and independently provisioned sandbox. No guarantee that users cannot type real numbers into browser-only demo inputs. No real provider calls permitted. No public account API in demo branch. Main remains old MVP and is not approved for real financial or personal data.
- Existing financial DB remains whole UZS Int; new BIGINT tiyin helpers are not wired into ledger until migration EPIC. No actual migration performed. Fee rounding example is not an approved tariff.
- No deploy, database changes or paid services.

## Verdict
Partial acceptance: unit/regression gates pass; dependency-lock/build/HTTP gates open. Do not merge to main or deploy. Complete BASE-02 and validate CI before starting dependent security release work.
