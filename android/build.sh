#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
[[ -n "$SDK" ]] || { echo "Android SDK not installed"; exit 1; }
BT="$SDK/build-tools/35.0.0"
PLATFORM="$SDK/platforms/android-35/android.jar"
[[ -f "$PLATFORM" && -x "$BT/aapt2" ]] || { echo "Install platforms;android-35 and build-tools;35.0.0"; exit 1; }
mkdir -p build/{classes,dex,res} res/drawable
cp ../assets/logo.png res/drawable/elsewhere.png
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -I "$PLATFORM" --manifest AndroidManifest.xml -o build/unsigned.apk build/res.zip
mkdir -p build/assets
cp ../src/{rooms,relay-room,ecosystem}.js device-bridge.js build/assets/
(cd build && zip -q unsigned.apk assets/{rooms,relay-room,ecosystem,device-bridge}.js)
javac --release 8 -classpath "$PLATFORM" -d build/classes $(find src -name '*.java')
"$BT/d8" --min-api 26 --lib "$PLATFORM" --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
# Ephemeral CI debug key. Not suitable for production or in-place updates across runs.
keytool -genkeypair -noprompt -keystore build/debug.jks -storepass android -keypass android -alias androiddebugkey -dname "CN=Elsewhere Debug" -keyalg RSA -keysize 2048 -validity 365
"$BT/apksigner" sign --ks build/debug.jks --ks-pass pass:android --key-pass pass:android --out build/Elsewhere-0.5.3-debug.apk build/aligned.apk
"$BT/apksigner" verify --verbose build/Elsewhere-0.5.3-debug.apk
