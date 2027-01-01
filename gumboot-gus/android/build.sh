#!/bin/bash
# Builds a signed app without Android Studio or the Android SDK.
#
#   ./build.sh            writes gumboot-gus.apk next to this script, to install on your own phone. It has
#                         every level open and sells nothing, so don't pass it around.
#   ./build.sh bundle     also writes gumboot-gus.aab, to upload to Google Play, which sells the full game,
#                         and gumboot-gus-shop.apk, the same thing to install yourself, to try the shop
#
# Needs a JDK (17 or newer), curl, zip and four Ubuntu packages:
#   sudo apt-get install aapt apksigner zipalign zip
# The compiler (Google R8), the Android 14 framework jar, Google's payment library (libs.txt) and, for a
# bundle, Google's bundletool are downloaded once to .tools.
set -euo pipefail
cd "$(dirname "$0")"

VERSION_CODE=4          # must go up by at least 1 for every update, and for every file uploaded to Play
VERSION_NAME=1.2.1
MIN_SDK=24              # Android 7
TARGET_SDK=36           # Android 16

TOOLS=${TOOLS:-.tools}
SRC=app/src/main
GAME=../game            # the game itself: the same files the web version uses
OUT=build
APK=gumboot-gus.apk
SHOP_APK=gumboot-gus-shop.apk
AAB=gumboot-gus.aab

case "${1:-}" in
    "") BUNDLE= ;;
    bundle) BUNDLE=1 ;;
    *) echo "Usage: ./build.sh [bundle]" >&2; exit 2 ;;
esac

fetch() { # file, sha256, url
    if [ ! -f "$TOOLS/$1" ]; then
        mkdir -p "$(dirname "$TOOLS/$1")"
        curl -fsSL --retry 3 -o "$TOOLS/$1.part" "$3"
        mv "$TOOLS/$1.part" "$TOOLS/$1"
    fi
    echo "$2  $TOOLS/$1" | sha256sum -c --quiet
}
fetch r8.jar 7712edbae6a71f35937ffc1bd5f4c202919ef2a5e58d3c3544015a868a3cf457 \
    https://storage.googleapis.com/r8-releases/raw/8.13.19/r8lib.jar
fetch android-34.jar 6be2218c6a53fe3c57bc22ebdc723edcb7270a8a6f187545708aa5c0ed813977 \
    https://maven-central.storage-download.googleapis.com/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar
if [ -n "$BUNDLE" ]; then
    # bundletool and the libraries it cannot run without.
    CENTRAL=https://maven-central.storage-download.googleapis.com/maven2
    GOOGLE=https://dl.google.com/dl/android/maven2/com/android/tools/build
    fetch bundletool/bundletool.jar ccad18514fd97db010856b2bbed40f481f8ba9349368c97ae54d72e3567d0171 \
        $GOOGLE/bundletool/1.18.3/bundletool-1.18.3.jar
    fetch bundletool/aapt2-proto.jar 6e45503a965ec00acd7c3b15df3c0fdad2a25d87d00b4ae380030c3ce6b526f4 \
        $GOOGLE/aapt2-proto/7.3.0-alpha07-8248216/aapt2-proto-7.3.0-alpha07-8248216.jar
    fetch bundletool/guava.jar bd7fa227591fb8509677d0d1122cf95158f3b8a9f45653f58281d879f6dc48c5 \
        $CENTRAL/com/google/guava/guava/32.0.1-jre/guava-32.0.1-jre.jar
    fetch bundletool/failureaccess.jar a171ee4c734dd2da837e4b16be9df4661afab72a41adaf31eb84dfdaf936ca26 \
        $CENTRAL/com/google/guava/failureaccess/1.0.1/failureaccess-1.0.1.jar
    fetch bundletool/protobuf-java.jar 59d388ea6a2d2d76ae8efff7fd4d0c60c6f0f464c3d3ab9be8e5add092975708 \
        $CENTRAL/com/google/protobuf/protobuf-java/3.22.3/protobuf-java-3.22.3.jar
    fetch bundletool/dagger.jar f1dd23f8ae34a8e91366723991ead0d6499d1a3e9163ce550c200b02d76a872b \
        $CENTRAL/com/google/dagger/dagger/2.28.3/dagger-2.28.3.jar
    fetch bundletool/javax.inject.jar 91c77044a50c481636c32d916fd89c9118a72195390452c81065080f957de7ff \
        $CENTRAL/javax/inject/javax.inject/1/javax.inject-1.jar
    fetch bundletool/jose4j.jar 808fb3166f3e67dad9811c331029ab1681242fd52b735bc3f33f281167fcc72e \
        $CENTRAL/org/bitbucket/b_c/jose4j/0.9.5/jose4j-0.9.5.jar
fi

# Google's payment library and everything it needs.
while read -r sum from path; do
    [[ $sum == \#* ]] && continue
    case $from in
        google) fetch "libs/$(basename "$path")" "$sum" "https://dl.google.com/dl/android/maven2/$path" ;;
        central) fetch "libs/$(basename "$path")" "$sum" "https://maven-central.storage-download.googleapis.com/maven2/$path" ;;
    esac
done < libs.txt

rm -rf "$OUT" && mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$OUT/libs" "$OUT/res"

# Unpack the libraries: compiled code, resources, and the rules that say what the shrinker must keep.
PACKAGES= CLASSPATH= RULES="--pg-conf app/proguard.txt --pg-conf $OUT/manifest-rules.txt"
for lib in $(sed -n 's/^[^#].*\///p' libs.txt); do
    dir="$OUT/libs/${lib%.*}"
    mkdir "$dir"
    if [[ $lib == *.aar ]]; then
        unzip -q "$TOOLS/libs/$lib" -d "$dir"
        if [ -d "$dir/res" ]; then
            aapt2 compile --dir "$dir/res" -o "$OUT/res/${lib%.*}.zip"
            PACKAGES+=:$(grep -oE 'package="[^"]+"' "$dir/AndroidManifest.xml" | cut -d'"' -f2)
        fi
    else
        cp "$TOOLS/libs/$lib" "$dir/classes.jar"
        unzip -q "$dir/classes.jar" 'META-INF/*' -d "$dir" 2> "$OUT/no-rules.txt" || true
    fi
    [ -f "$dir/classes.jar" ] && CLASSPATH+=:$dir/classes.jar
    for rules in "$dir/proguard.txt" "$dir"/META-INF/com.android.tools/r8/*.pro "$dir"/META-INF/proguard/androidx*.pro; do
        [ -f "$rules" ] && RULES+=" --pg-conf $rules"
    done
done

aapt2 compile --dir $SRC/res -o "$OUT/res.zip"
aapt2 compile --dir app/src/open/res -o "$OUT/open.zip"
link() { # output file, then any other options: puts the resources, game files and manifest together
    # The libraries' messages come in 80 languages and the game in one.
    aapt2 link -I "$TOOLS/android-34.jar" --manifest $SRC/AndroidManifest.xml -A "$GAME" -A $SRC/assets -c en \
        --min-sdk-version $MIN_SDK --target-sdk-version $TARGET_SDK \
        --version-code $VERSION_CODE --version-name $VERSION_NAME --auto-add-overlay \
        $(printf -- ' -R %s' "$OUT"/res/*.zip) -R "$OUT/res.zip" -o "$@"
}
link "$OUT/unsigned.apk" --java "$OUT/gen" --extra-packages "${PACKAGES#:}" --proguard "$OUT/manifest-rules.txt"

find $SRC/java "$OUT/gen" -name '*.java' > "$OUT/sources"
# The framework jar has no java.* classes, so those come from the JDK, held to Java 8.
javac -nowarn -Xlint:-options --release 8 -encoding UTF-8 \
    -cp "$TOOLS/android-34.jar$CLASSPATH" -d "$OUT/classes" @"$OUT/sources"
JDK=$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")
(cd "$OUT/classes" && zip -q -r ../classes.jar .)
java -cp "$TOOLS/r8.jar" com.android.tools.r8.R8 --release --min-api $MIN_SDK $RULES \
    --lib "$JDK" --lib "$TOOLS/android-34.jar" --output "$OUT/dex" "$OUT/classes.jar" ${CLASSPATH//:/ } \
    > "$OUT/r8.txt" 2>&1 || { cat "$OUT/r8.txt" >&2; exit 1; }

# Updates only install over the top if they are signed with the same key, which is never in the repository.
SIGNING=${SIGNING:-signing}
if [ ! -f "$SIGNING/release.p12" ]; then
    echo "No signing key in $SIGNING, so making a new one. It can't sign updates to an app that is already installed."
    mkdir -p "$SIGNING"
    (umask 077; head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' > "$SIGNING/password.txt")
    keytool -genkeypair -keystore "$SIGNING/release.p12" -storetype PKCS12 -alias release \
        -keyalg RSA -keysize 4096 -validity 12000 -dname "CN=Gumboot Gus" \
        -storepass:file "$SIGNING/password.txt"
fi
finish() { # an unsigned APK, the signed one to write
    (cd "$OUT/dex" && zip -q -X "../$(basename "$1")" classes.dex)
    zipalign -f -p 4 "$1" "$OUT/aligned.apk"
    apksigner sign --ks "$SIGNING/release.p12" --ks-key-alias release \
        --ks-pass "file:$SIGNING/password.txt" --min-sdk-version $MIN_SDK --out "$2" "$OUT/aligned.apk"
    rm -f "$2.idsig"
    apksigner verify --min-sdk-version $MIN_SDK "$2"
    echo "Built $2 ($(stat -c %s "$2") bytes)"
}
link "$OUT/open.apk" -R "$OUT/open.zip"
finish "$OUT/open.apk" "$APK"

[ -n "$BUNDLE" ] || exit 0
finish "$OUT/unsigned.apk" "$SHOP_APK"

# A bundle holds the same compiled code and the same game files, laid out the way Google Play wants them.
bundletool() { java -cp "$TOOLS/bundletool/*" com.android.tools.build.bundletool.BundleToolMain "$@"; }
link "$OUT/proto.zip" --proto-format
mkdir -p "$OUT/base/manifest" "$OUT/base/dex"
unzip -q "$OUT/proto.zip" -d "$OUT/base"
mv "$OUT/base/AndroidManifest.xml" "$OUT/base/manifest/"
cp "$OUT/dex/classes.dex" "$OUT/base/dex/"
(cd "$OUT/base" && zip -q -X -r ../base.zip .)
bundletool build-bundle --modules="$OUT/base.zip" --output="$OUT/unsigned.aab"
bundletool validate --bundle="$OUT/unsigned.aab" > "$OUT/validate.txt"

# The key that signs the first upload becomes the upload key, and Play asks for it every time after that.
jarsigner -keystore "$SIGNING/release.p12" -storepass:file "$SIGNING/password.txt" \
    -sigalg SHA256withRSA -digestalg SHA-256 -signedjar "$AAB" "$OUT/unsigned.aab" release > "$OUT/jarsigner.txt"
jarsigner -verify "$AAB" > "$OUT/verify.txt" && grep -q "^jar verified" "$OUT/verify.txt"
echo "Built $AAB ($(stat -c %s "$AAB") bytes)"
