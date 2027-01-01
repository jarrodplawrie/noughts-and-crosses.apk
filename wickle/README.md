# Wickle and the Long Night

A platform game with the feel of the 1990s console classics and modern lighting. You are Wickle, a
paper lantern, and the Hush has put every other lantern in the valley to sleep. Five levels, three
powers to find, 25 lanterns to wake and one very large shadow at the end. The characters, levels, art
and music are all original, and the game draws and plays everything in code: there are no image or sound files.

Open `index.html` in a browser. There is nothing to build or install.

| | Keyboard | Touch | Gamepad |
| --- | --- | --- | --- |
| Move | Arrows or A D | Left pad | Stick or D-pad |
| Jump, then hold again to glide | Space | Jump | Bottom button |
| Spark (hold to charge), grab a hook | X | Spark | Left button |
| Throw high | Up + X | Pad up + Spark | Up + left button |
| Dash | Shift | Dash | Right button or shoulder |
| Pause, sound | Esc, M | Pause button | Start |

Progress is kept in the browser.

## Files

- `js/levels.js`: the levels, written as short scripts
- `js/sim.js`: the rules, with no drawing in them
- `js/art.js`, `js/audio.js`: drawing and sound
- `js/game.js`: camera, light, controls and menus

## Tests

Both need only Node.

- `node tests/reach.cjs [level 0-4]` proves every gate can be reached unhurt and every lantern woken. Run it after any change to a level.
- `node tests/boss.cjs` proves the Hush can be beaten.
