# Noughts & Crosses

Hand-drawn noughts and crosses (tic-tac-toe): an exercise book by day, a blackboard in dark mode.
Play the computer on Easy, Medium or Hard, or play a friend.

![The Android app in light and dark mode](preview.png)

| Folder | What it is |
| --- | --- |
| `android/` | The Android app. Works offline on Android 7 and newer, with no ads and no permissions. Two players share one phone. |
| `web/` | The same game as a web page, for iPhones and anything else with a browser. Two players share one phone, or use two and send each move as a link. |
| `gumboot-gus/` | A separate game: a 1990s-style 3D platformer for Android and the browser. It has [its own README](gumboot-gus/README.md). |

## Android app

`android/build.sh` writes `android/noughts-and-crosses.apk`. The packages it needs are listed at the
top of the script; Android Studio is not required. For an update, raise `VERSION_CODE` in the script
first.

### The signing key is not in this repository

Android only installs an update over the top if it is signed with the same key as before. Put the
existing key in `android/signing/`, which git ignores, or point `SIGNING` at the folder it is in.
Without it the script makes a new key, and people have to uninstall the old app before they can
install the new one. Never commit the key: anyone who has it can sign apps as you.

### Tests

`android/app/src/test` holds JUnit tests. `RulesTest` needs only JUnit; `ScreenTest` runs the real
screen with Robolectric 4.18.1.

## Web page

`web/index.html` is the whole page, fonts included, and loads nothing from other websites. Game links
are built from the page's own address, so if it moves, change `PAGE` at the top of its script.

`web/tests/run.sh` checks it in Chromium and WebKit: every possible round against Hard, two phones
sending each other links, and the layout on 17 screen sizes. What it needs is listed at the top of the
script.

## Fonts

Gochi Hand and Patrick Hand, both under the SIL Open Font Licence. The licences are in
`android/app/src/main/assets/fonts`.
