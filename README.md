# Noughts & Crosses

Hand-drawn noughts and crosses (tic-tac-toe): an exercise book by day, a blackboard in dark mode.
Play the computer on Easy, Medium or Hard, or play a friend.

![The Android app in light and dark mode](preview.png)

| Folder | What it is |
| --- | --- |
| `android/` | The Android app. Works offline on Android 7 and newer, with no ads and no permissions. Two players share one phone. |
| `just-is/` | A second, separate game. See [below](#just-is). |
| `web/` | The same game as a web page, for iPhones and anything else with a browser. Two players share one phone, or use two and send each move as a link. |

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

## Just Is

A game about doing the right thing, on a planet small enough to walk around. You are its doctor, lawyer,
police officer and caretaker.

![Just Is on a phone](just-is/preview.png)

- **Honest choices** earn coins and trust. Trust makes everything easier: you walk faster, people tell you
  more, repairs are simpler, there is less litter, and you are paid a little extra.
- **Dishonest choices** cost coins and trust, so all of that gets harder. Anyone you wronged comes back, and
  you can always say sorry and put it right.
- **Looking after the planet** means picking up litter, mending lamps, pumps and roads, planting trees, and
  paying your share each evening. Skipping it brings a fine, more litter and more breakages.
- **You win** when Health, Justice, Safety and Planet are all at 90 or more at the end of a day.

Open `just-is/index.html` in a browser. It needs no internet and saves in that browser only. The people and
their stories are in `cases.js`, the rules and prices in `rules.js`, the drawings in `art.js`, and the
screen and controls in `game.js`.

`node just-is/tests/rules.cjs` plays hundreds of whole games to check that honesty is the easier road.
`node just-is/tests/play.cjs` plays the real page in Chromium on five screen sizes, and needs Playwright.

## Fonts

Just Is uses Grandstander and Nunito, also under the SIL Open Font Licence, with the licences in `just-is/fonts`.

Gochi Hand and Patrick Hand, both under the SIL Open Font Licence. The licences are in
`android/app/src/main/assets/fonts`.
