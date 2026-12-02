# I6 — real Android / local backend bridge (synthetic test only)

Physical evidence received 2026-12-02: Android 0.3 opens on one real phone; welcome, login, identity selection, demo identity form and navigation visible. No successful account login, financial write, biometrics or remote TLS proven. OneID/MyID/SMS remain explicit unconnected demo steps. The APK points to http://127.0.0.1:3000; on a phone that is the phone itself. An Internet connection alone cannot reach the backend. Do not modify the production Render URL or relax TLS/origin checks.

## Fast USB test (no new APK or public server)
Use a trusted operator computer (Windows with Git Bash and Docker Desktop, Linux, or macOS), Git, Node.js 22, local Docker Engine, Android platform-tools/adb and curl. Use a clean dedicated checkout of this branch; never use existing .env files or production data. The app/backend source matches I5 0088da22d165c6eb89ad23694bdacb5da18c7a7b; this branch adds operator tooling only. The script creates a fresh disposable Postgres 16 container, binds database and backend only to localhost, generates new local secrets, initializes Prisma plus ledger/payment invariants, checks backend health and adds a USB reverse bridge for one authorized phone. It never installs APKs, opens public ports or connects to Hetzner/Render. It uses the mutable postgres:16 tag as in local CI; not a production deployment recipe.

1. Install the previously verified Android 0.3 local test APK. Enable developer options and USB debugging on the physical phone, connect a data-capable USB cable to the trusted computer, and approve that computer only.
2. In Git Bash/terminal:
   ```sh
   git clone --branch feature/i6-physical-backend-bridge https://github.com/kiyamovajasmina0427-lgtm/oylikdan-oylikkacha.git oylik-i6-test
   cd oylik-i6-test
   adb devices
   bash scripts/i6-local-phone.sh YOUR_USB_SERIAL
   ```
   Replace YOUR_USB_SERIAL locally using the authorized device shown by adb. Do not share serials or credentials. If port 3000 is occupied or a reverse mapping already exists, stop and inspect; do not stop unrelated services or override the mapping.
3. When PASS appears, keep the terminal and cable connected. In the app tap registration, demo identity, use the prefilled synthetic values unchanged, demo SMS 000000, name Demo Sinov, a fresh unique address ending @example.test and an invented 15–64 character password (never reuse a real password). Open personal workspace, set a nontrivial six-digit test PIN and test home/budget/transactions/profile. No real ID, phone, banking or payment data.
4. Record PASS/FAIL per I3 checklist with source/APK hashes and Android API only. Verify one test income/expense, refresh, logout/relogin, lock and cross-account isolation. This local editor mode does not establish hosted legal acceptance/TLS behavior. Do not disable FLAG_SECURE or change permissions for evidence. Do not claim provider integration.
5. Ctrl+C in the terminal shuts down the script's backend and disposable DB and removes only its own USB mapping; test data is lost. Revoke USB debugging authorization and disable debugging when finished. If the PC crashes, inspect the uniquely named container with label oylik.scope=disposable-phone-test and the mapping on that specific phone before operator-approved cleanup.

## Hosted next stage
For a wireless standalone APK use the separate device-test HTTPS mode documented in infra/hetzner/DEVICE-TEST.md. Requires authorized host access, approved DNS, trusted certs, isolated DB/expiry and an APK rebuilt for the approved origin. Current Render main is not the target; do not bypass explicit Render/loopback guards. No hosted provisioning or real physical integration has been performed by this change.
