# Gumboot Gus

A 3D platform game in the style of mid-1990s consoles. Gus, a platypus in yellow gumboots, runs,
bubble-hops and tail-whacks through a creek, an opal mine, a farm chase and a stormy rooftop to stop
Baron Binsworth Beakley, an ibis who hoards junk.

![The title, Stormtop Silos, Gobbler Gallop and the Baron](preview.png)

The hero, world, levels and music are original. It borrows a genre from the period, not any other
game's characters, names, levels or tunes. Keep it that way if you plan to sell it.

| Folder | What it is |
| --- | --- |
| `game/` | The whole game: WebGL and plain JavaScript, with no libraries and no build step. |
| `android/` | The Android app around it. Works offline on Android 7 and newer, with no ads and no permissions. |
| `tests/` | A bot that finishes every level, and browser checks. |
| `tools/` | Draws the launcher icons from the game's own model of Gus. |
| `store/` | The Play Store icon. |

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

`android/build.sh` writes `android/gumboot-gus.apk`. The packages it needs are listed at the top of the
script; Android Studio is not required. For an update, raise `VERSION_CODE` in the script first.

The signing key is not in this repository. It belongs in `android/signing/`, which git ignores, or in
the folder that `SIGNING` names. Without it the script makes a new key, and people have to uninstall
the old app, and lose their progress, before they can install the new one. Never commit the key:
anyone who has it can sign apps as you.

Google Play takes an app bundle (`.aab`) for a new app, not an APK, so a Play release needs one more
build step that is not here yet.

## Where things are in `game/js`

| File | What it holds |
| --- | --- |
| `levels.js` | The five levels and the builder they are written with. Start here to add a level. |
| `world.js` | The rules: Gus, enemies, hazards, the boss. |
| `models.js`, `tex.js` | Every model and texture, drawn by code. |
| `audio.js` | The instruments, sound effects and tunes, also made by code. |
| `gl.js`, `view.js` | The renderer, with its wobbly, low-resolution look, and the camera. |
| `main.js` | Menus, controls and saving. |

## Tests

- `node tests/bot.cjs` plays every level three times. It needs only Node.
- `node tests/pots.cjs` checks that every pot can be reached, so that each level's pots badge can be won. It
  leaves enemies and the chase out.
- `node tests/browser.cjs` checks the menus, controls, saving and screen sizes. It needs Playwright
  with Chromium.
- `android/app/src/test` holds JUnit tests for the Android side. `AssetsTest` needs only JUnit;
  `ShellTest` runs the real screen with Robolectric 4.16.

## Fonts

Titan One and Lilita One, both under the SIL Open Font Licence. The licences are in `game/fonts`.
