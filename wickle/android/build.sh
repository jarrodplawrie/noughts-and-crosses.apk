#!/bin/bash
# Builds a signed, installable APK without Android Studio or the Android SDK.
#
#   ./build.sh            writes wickle.apk next to this script
#
# Needs a JDK (17 or newer), curl, zip and four Ubuntu packages:
#   sudo apt-get install aapt apksigner zipalign zip
# The compiler (Google R8) and the Android 14 framework jar are downloaded once, and shared with the
# noughts and crosses app. The game itself is copied in from the folder above, so there is one copy to edit.
set -euo pipefail
cd "$(dirname "$0")"

VERSION_CODE=3          # must go up by at least 1 for every update
VERSION_NAME=1.1
MIN_SDK=24              # Android 7
TARGET_SDK=36           # Android 16

TOOLS=${TOOLS:-../../android/.tools}
SRC=app/src/main
OUT=build
APK=wickle.apk

fetch() { # file, sha256, url
    if [ ! -f "$TOOLS/$1" ]; then
        mkdir -p "$TOOLS"
        curl -fL --retry 3 -o "$TOOLS/$1.part" "$3"
        mv "$TOOLS/$1.part" "$TOOLS/$1"
    fi
    echo "$2  $TOOLS/$1" | sha256sum -c --quiet
}
fetch r8.jar 7712edbae6a71f35937ffc1bd5f4c202919ef2a5e58d3c3544015a868a3cf457 \
    https://storage.googleapis.com/r8-releases/raw/8.13.19/r8lib.jar
fetch android-34.jar 6be2218c6a53fe3c57bc22ebdc723edcb7270a8a6f187545708aa5c0ed813977 \
    https://maven-central.storage-download.googleapis.com/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar

rm -rf "$OUT" && mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$OUT/assets"
cp -r ../index.html ../js ../fonts "$OUT/assets/"

aapt2 compile --dir $SRC/res -o "$OUT/res.zip"
aapt2 link -I "$TOOLS/android-34.jar" --manifest $SRC/AndroidManifest.xml -A "$OUT/assets" \
    --min-sdk-version $MIN_SDK --target-sdk-version $TARGET_SDK \
    --version-code $VERSION_CODE --version-name $VERSION_NAME \
    --java "$OUT/gen" -o "$OUT/unsigned.apk" "$OUT/res.zip"

find $SRC/java "$OUT/gen" -name '*.java' > "$OUT/sources"
# The framework jar has no java.* classes, so those come from the JDK, held to Java 8.
javac -nowarn -Xlint:-options --release 8 -encoding UTF-8 \
    -cp "$TOOLS/android-34.jar" -d "$OUT/classes" @"$OUT/sources"
JDK=$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")
java -cp "$TOOLS/r8.jar" com.android.tools.r8.D8 --release --min-api $MIN_SDK \
    --lib "$JDK" --lib "$TOOLS/android-34.jar" --output "$OUT/dex" \
    $(find "$OUT/classes" -name '*.class')

(cd "$OUT/dex" && zip -q -X ../unsigned.apk classes.dex)
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

# Updates only install over the top if they are signed with the same key, which is never in the repository.
SIGNING=${SIGNING:-signing}
if [ ! -f "$SIGNING/release.p12" ]; then
    echo "No signing key in $SIGNING, so making a new one. It can't sign updates to an app that is already installed."
    mkdir -p "$SIGNING"
    (umask 077; head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' > "$SIGNING/password.txt")
    keytool -genkeypair -keystore "$SIGNING/release.p12" -storetype PKCS12 -alias release \
        -keyalg RSA -keysize 4096 -validity 12000 -dname "CN=Wickle" \
        -storepass:file "$SIGNING/password.txt"
fi
apksigner sign --ks "$SIGNING/release.p12" --ks-key-alias release \
    --ks-pass "file:$SIGNING/password.txt" --min-sdk-version $MIN_SDK --out "$APK" "$OUT/aligned.apk"
rm -f "$APK.idsig"
apksigner verify --min-sdk-version $MIN_SDK "$APK"
echo "Built $APK ($(stat -c %s "$APK") bytes)"
