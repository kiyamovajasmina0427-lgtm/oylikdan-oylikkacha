# E9 native emulator QA (offline candidate)
This separate draft PR downloads the already audited RC.2 artifact from build #12 (run 46765672499, commit e3910a5b773ce9cd7ef79a3911572a6f4febf2f4) and verifies its recorded source and SHA-256 sums. A GitHub Linux runner must expose KVM; Android API 35 emulator installs the exact APK, enables airplane mode, opens the Capacitor activity, verifies accessible overview and independent budget screen via UIAutomator and returns to overview. Evidence includes real emulator PNG screenshots, XML, launch result and limited error logs. No credentials or personal data, no production deployment. Failure is not ignored. This is emulator testing, not physical-device testing or Play release certification. The fixed source/run ID is intentional for this audit; update both before testing a newer artifact. New CI consumes GitHub Actions minutes subject to repository quota; no new Render or Hetzner resource is created.

## Emulator startup retry
Run #1 ended at adb wait-for-device timeout (124), before installing the APK; no application runtime verdict. Retry selects the exact verified Build #12 source, starts adb before launching the emulator on an explicit serial/port, checks acceleration and process liveness, uses bounded boot polling, and captures diagnostic logs on failure. This does not guarantee a runner boot; the emulator log will identify remaining infrastructure blockers. No weakening of application UI assertions.

## Emulator retry 2 diagnosis
Run 46764908244 confirmed KVM version 12 is installed and usable, but QEMU failed before boot with exit 127 because libpulse.so.0 was absent. The Ubuntu runner now installs explicit audio/graphics/XCB runtime dependencies and checks QEMU linkage with ldd before boot. The verified Build #12 artifact and native UI assertions are unchanged. No deployment or physical device claim.

## Retry 3 diagnosis and correction
Run 46765220986 successfully installed libpulse0 and resolved libpulse.so.0. The raw QEMU ldd gate then reported SDK-specific Qt/AndroidEmu libraries unresolved outside the launcher environment, stopping before native boot. Keep raw linkage and bundled-library inventory as diagnostics only; require the host libpulse lookup, official emulator launcher version, acceleration and actual boot/installation/UI assertions to pass. The SDK-bundled-library explanation is a hypothesis until the launcher succeeds. Integrate the already-tested recovery base without changing the fixed Build #12 artifact or claiming runtime coverage for the newer source.

## Retry 4 diagnosis
Run 46765749790: official launcher reached KVM preflight, but returned exit 11 because /dev/kvm permission was checked before the permission setup in the later boot step. Move the runner-local permission setup before the mandatory accel check. Retarget the current exact Build #12, verified by source and SHA256SUMS. Earlier build-specific notes above describe previous attempts; this retry targets e3910a5. Native test remains required.

## Retry 5 diagnosis
Run 46766797137: host libraries and KVM checks passed. Emulator exited before boot with Unknown AVD name and missing $HOME/.android/avd/oylik_api35.ini. Use explicit ANDROID_AVD_HOME and AVD path, record creation output, verify manager and launcher listings, and require both configuration files before launch. No APK runtime result yet. Build #12 provenance and UI assertions unchanged.

## Retry 6 diagnosis
Run 46767678276 booted Android API 35 and installed exact Build #12 successfully. The test reached the overview labels but failed the old window focus assertion, before navigation. Use full window and activity dumps, require visible UI nodes owned by the APK package plus independent focused/resumed activity evidence, retry transient focus changes, and preserve screenshots/XML/focus evidence even if the assertion fails. This does not mark native navigation as passed.
