#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME to an Android SDK directory}"
: "${KEYSTORE:?Specify your private signing keystore outside this repository}"
: "${SIGN_PASS_FILE:?Specify an external file containing its password}"
bt="$ANDROID_HOME/build-tools/36.0.0"
sdk="$ANDROID_HOME/platforms/android-36/android.jar"
build="$PWD/build"
mkdir -p "$build"
rm -rf "$build/classes" "$build/generated" "$build/assets" "$build/dex" "$build/res"
mkdir -p "$build"/{classes,generated,assets,dex,res/drawable-nodpi}
node --experimental-strip-types bundle.mjs
aar="${ORT_AAR:-$build/onnxruntime-android-1.22.0.aar}"
if [ ! -f "$aar" ]; then
  curl -fsSL --retry 2 -o "$aar" https://repo.maven.apache.org/maven2/com/microsoft/onnxruntime/onnxruntime-android/1.22.0/onnxruntime-android-1.22.0.aar
fi
echo "04a4617a9c797cf49225595e45b5546081cb34c86ac817581141577d3b7dbfe2  $aar" | sha256sum -c -
unzip -oq "$aar" classes.jar 'jni/*' -d "$build/generated"
mv "$build/generated/jni" "$build/generated/lib"
cp ../lib/strings.json "$build/assets/strings.json"
cp -R "$build/site" "$build/assets/site"
printf '%s' "${APP_WEB_URL:-}" > "$build/assets/online.txt"
cp -R res/. "$build/res/"
cp ../public/icon-512.png "$build/res/drawable-nodpi/farm_mark.png"
"$bt/aapt2" compile --dir "$build/res" -o "$build/resources.zip"
"$bt/aapt2" link -I "$sdk" --manifest AndroidManifest.xml -A "$build/assets" \
  -o "$build/app-unsigned.apk" "$build/resources.zip"
if [ -n "${ECJ_JAR:-}" ]; then
  java -jar "$ECJ_JAR" -proc:none -source 1.8 -target 1.8 -encoding UTF-8 \
    -classpath "$build/generated/classes.jar" -bootclasspath "$sdk:$bt/core-lambda-stubs.jar" -d "$build/classes" src/*.java
else
  javac -source 8 -target 8 -encoding UTF-8 -classpath "$build/generated/classes.jar" -bootclasspath "$sdk:$bt/core-lambda-stubs.jar" \
    -d "$build/classes" src/*.java
fi
"$bt/d8" --release --min-api 26 --lib "$sdk" --output "$build/dex" "$build"/classes/app/annadata/*.class "$build/generated/classes.jar"
(cd "$build/dex" && zip -q -0 "$build/app-unsigned.apk" classes*.dex)
(cd "$build/generated" && zip -qr -5 "$build/app-unsigned.apk" lib)
"$bt/zipalign" -f -p 4 "$build/app-unsigned.apk" "$build/aligned.apk"
apk="$build/Hu_Annadata.apk"
"$bt/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "${KEY_ALIAS:-annadata}" \
  --ks-pass "file:$SIGN_PASS_FILE" --v4-signing-enabled false \
  --out "$apk" "$build/aligned.apk"
"$bt/apksigner" verify --verbose "$apk"
"$bt/zipalign" -c -p 4 "$apk"
sha256sum "$apk"
