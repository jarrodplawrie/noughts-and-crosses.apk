# Wickle and the Long Night

A platform game with the feel of the 1990s console classics and modern lighting. You are Wickle, a
paper lantern, and the Hush has put every other lantern in the valley to sleep. Eight levels,
three powers to find, 40 lanterns to wake and one very large shadow. In the last three levels you get 3
attempts before the level starts over. The characters, levels, art
and music are all original, and the game draws and plays everything in code: there are no image or sound files.

For the web, open `index.html` in a browser; there is nothing to build. For Android, see below.

| | Keyboard | Touch | Gamepad |
| --- | --- | --- | --- |
| Move | Arrows or A D | Left pad | Stick or D-pad |
| Jump, then hold again to glide | Space | Jump | Bottom button |
| Spark (hold to charge), grab a hook | X | Spark | Left button |
| Throw high | Up + X | Pad up + Spark | Up + left button |
| Dash | Shift | Dash | Right button or shoulder |
| Pause, sound | Esc, M | Pause button | Start |

Progress is kept in the browser, or in the app.

## Off-axis view

The screen is treated as a window: every layer, and the far edge of the ground and platforms, is projected
towards an eye that need not be in the middle (`behind` and `at` in `js/art.js`). The eye follows phone
tilt, the mouse and Wickle's steps (`look` and `turn` in `js/game.js`). "3D view" on the pause screen
turns the movement off, and it starts off for people who ask their device for less motion.

## Picture quality

The game draws at the screen's own resolution, up to 2880 pixels on the long side, and paints its scenery to
match. `js/post.js` then finishes each frame with WebGL: sharpening, soft bloom, colour grading and a vignette.
Without WebGL the game shows its plain canvas. "Graphics" on the pause screen picks auto, sharpest or smoothest;
auto starts at full quality and steps down only if the device can't keep up (`judge` in `js/game.js`).

## Android app

`android/build.sh` writes `android/wickle.apk`: the same game, offline, for Android 7 and newer, with no
ads and no permissions. Like the noughts and crosses app, updates only install over the top if they are
signed with the same key. Keep `android/signing/` safe and never commit it. Raise `VERSION_CODE` in the
script for each update.

## Files

- `js/levels.js`: the levels, written as short scripts
- `js/sim.js`: the rules, with no drawing in them
- `js/art.js`, `js/audio.js`: drawing and sound
- `js/post.js`: the finishing pass on the graphics chip
- `js/game.js`: camera, light, controls and menus

## Tests

The first two need only Node.

- `node tests/reach.cjs [level 0-7]` proves every gate can be reached unhurt and every lantern woken. Run it after any change to a level.
- `node tests/boss.cjs` proves the Hush can be beaten.
- `android/app/src/test` opens the app's screen on several Android versions with JUnit and Robolectric 4.18.1.

Font: Grandstander, under the SIL Open Font License in `fonts/Grandstander-OFL.txt`.
