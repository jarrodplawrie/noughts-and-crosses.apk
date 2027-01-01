# Gumboot Gus

A 3D platform game in the style of mid-1990s consoles. Gus, a platypus in yellow gumboots, runs,
bubble-hops and tail-whacks through fifteen levels in three worlds to stop Baron Binsworth Beakley, an
ibis who hoards junk. There are mines, icy slopes, treetops, factories and airships, a ride on an emu,
two chases and three boss fights.

![The title, Emu Express, Balloon Bungle, Sir Snips, Rubbish Roll and Drop Bear Canopy](preview.png)

The hero, world, levels and music are original. It borrows a genre from the period, not any other
game's characters, names, levels or tunes. Keep it that way if you plan to sell it.

| Folder | What it is |
| --- | --- |
| `game/` | The whole game: WebGL and plain JavaScript, with no libraries and no build step. |
| `android/` | The Android app around it. Plays offline on Android 7 and newer, with no ads. |
| `tests/` | A bot that finishes every level, and browser checks. |
| `tools/` | Draws the launcher icons, and takes the Play Store pictures from the running game. |
| `store/` | Everything for the Google Play listing: `listing.md` has the words and the answers to Play's forms. |

## Play it on a computer

Serve `game/` with any web server, for example `python3 -m http.server -d game`, and open the address
it prints.

| | Touch | Keyboard | Gamepad |
| --- | --- | --- | --- |
| Move | Left thumb | Arrows or WASD | Left stick or D-pad |
| Jump, then again for a bubble hop | Jump | Space | Bottom button |
| Tail whack | Whack | X | Left button |
| Pause | Pause button | Esc | Start |

## Android app

`android/build.sh` writes `android/gumboot-gus.apk`, to install on your own phone. It has every level open and
sells nothing, so don't pass it around. The packages it needs are listed at the top of the
script; Android Studio is not required. For an update, raise `VERSION_CODE` in the script first.

The signing key is not in this repository. It belongs in `android/signing/`, which git ignores, or in
the folder that `SIGNING` names. Without it the script makes a new key, and people have to uninstall
the old app, and lose their progress, before they can install the new one. Never commit the key:
anyone who has it can sign apps as you.

For Google Play, run `android/build.sh bundle`, which also writes `android/gumboot-gus.aab`. Play accepts
each `VERSION_CODE` only once, so raise it before every upload. The key above signs the upload; by default
Google then signs what people install with a key of its own. So a copy installed from the APK cannot be
updated from Play: it has to be uninstalled first, which loses its progress.

## The full game

The copy on Google Play gives away the first world and sells the other two as one product, `full_game`.
`store/listing.md` says how to set it up in Play Console.

- `android/.../Shop.java` talks to Google Play. It remembers a purchase on the phone so that the game opens
  offline, and looks again each time the game comes to the front, which also catches refunds.
- `main.js` asks `Native.shop()` what is owned. Where there is no shop, as on the web, every level is open.
- `build.sh bundle` also writes `android/gumboot-gus-shop.apk`. Install that to try the shop, with a Google
  account that is a licence tester in Play Console, so nothing is charged.
- There is no server, so the phone decides what is unlocked. Someone determined can get around that.
- Google's library is pinned in `android/libs.txt`. Google retires each version about two years after it
  comes out, and then refuses updates that still use it.

## Where things are in `game/js`

| File | What it holds |
| --- | --- |
| `levels.js` | The builder that levels are written with, and the first world. Start here to add a level. |
| `levels2.js`, `levels3.js` | The second and third worlds. The list of every level, with its name and target time, is at the end of `levels3.js`. |
| `world.js` | The rules: Gus, the first world's enemies and hazards, the Baron. |
| `things.js` | What the later worlds add: belts, steam, updraughts, crabs, drop bears, spitters, the emu, Sir Snips. |
| `models.js`, `models2.js`, `tex.js` | Every model and texture, drawn by code. |
| `audio.js` | The instruments, sound effects and tunes, also made by code. |
| `gl.js`, `view.js` | The renderer, with its wobbly, low-resolution look, and the camera. |
| `main.js` | Menus, controls, saving, and what is for sale. |

## Tests

- `node tests/bot.cjs` plays every level three times. It needs only Node.
- `node tests/pots.cjs` checks that every pot can be reached, so that each level's pots badge can be won. It
  leaves enemies and the chase out.
- `node tests/browser.cjs` checks that every level loads and draws, and the menus, story screens,
  controls, saving and screen sizes. It needs Playwright with Chromium. Name a part to run only that.
- `android/app/src/test` holds JUnit tests for the Android side. `AssetsTest` needs only JUnit;
  `ShellTest` runs the real screen, and `ShopTest` the shop with a
  pretend Google Play, both with Robolectric 4.16.

## Fonts

Titan One and Lilita One, both under the SIL Open Font Licence. The licences are in `game/fonts`.
