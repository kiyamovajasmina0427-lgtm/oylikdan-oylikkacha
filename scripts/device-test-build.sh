#!/usr/bin/env bash
# Build only. No server connection, device install, production signature or credentials.
set -euo pipefail
umask 077
[[ "$#" = 3 ]] || { echo "Usage: bash scripts/device-test-build.sh EXPECTED_COMMIT HTTPS_ORIGIN /absolute/new-output-directory" >&2; exit 1; }
sha="$1"; origin="$2"; out="$3"
root="$(git rev-parse --show-toplevel)"
cd "$root"
[[ "$sha" =~ ^[a-f0-9]{40}$ && "$(git rev-parse HEAD)" == "$sha" ]] || { echo 'Wrong source commit'; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo 'Use a clean checkout'; exit 1; }
[[ "$origin" =~ ^https://[a-z0-9.-]+\.[a-z]{2,}$ && "$origin" != *example.org && "$origin" != *example.com && "$origin" != *example.net && "$origin" != *.onrender.com && "$origin" != *.local && "$origin" != *.localhost ]] || { echo 'Explicit approved actual HTTPS hostname required'; exit 1; }
[[ "$out" = /* && ! -e "$out" ]] || { echo 'New absolute output directory required'; exit 1; }
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
[[ -x "$sdk/build-tools/35.0.0/apksigner" && -x "$sdk/build-tools/35.0.0/aapt" ]] || { echo 'Android build-tools 35.0.0 required'; exit 1; }
gradle --version | grep -Fx 'Gradle 8.11.1' >/dev/null
gradle --no-daemon -p mobile/connected-test -PdeviceTestOrigin="$origin" assembleDebug
mkdir -m 700 "$out"
apk="$out/OYLIK-device-test.apk"
cp mobile/connected-test/app/build/outputs/apk/debug/app-debug.apk "$apk"
"$sdk/build-tools/35.0.0/apksigner" verify --verbose --print-certs "$apk" > "$out/SIGNATURE.txt"
"$sdk/build-tools/35.0.0/aapt" dump badging "$apk" > "$out/APK-badging.txt"
grep -Fq "name='uz.oylikplus.connectedtest.hosted'" "$out/APK-badging.txt"
grep -Fq 'application-debuggable' "$out/APK-badging.txt"
printf '%s\n' "$sha" > "$out/SOURCE-COMMIT.txt"
printf '%s\n' "$origin" > "$out/TEST-ORIGIN.txt"
(cd "$out" && sha256sum OYLIK-device-test.apk > SHA256SUMS.txt)
echo 'PASS APK debug signature and package; actual server and real-device behavior NOT validated'
