// Loads the game's rules (no graphics, no sound) into Node and returns them.
const fs = require('fs'), vm = require('vm'), path = require('path');
module.exports = () => {
  const ctx = vm.createContext({ console, Math, performance });
  for (const f of ['core', 'models', 'models2', 'world', 'things', 'levels', 'levels2', 'levels3']) {
    let src = fs.readFileSync(path.join(__dirname, '../game/js', f + '.js'), 'utf8');
    if (f === 'models') src = `const T=${tiles()};\n` + src;   // models only need the tile numbers until they are drawn
    if (f === 'levels3') src += '\n;globalThis.G={World,Player,LEVELS,LOOKS,Plat,Pot,Foe,Stomper,Spark,Cart,Gobbler,Baron,Crumble,Opal,Valve,Belt,Jet,Fan,Crab,DropBear,Spitter,Emu,Snips,Burr,WORLDS,PR,PH,RUN};';
    vm.runInContext(src, ctx, { filename: f + '.js' });
  }
  return ctx.G;
};
function tiles() { const m = fs.readFileSync(path.join(__dirname, '../game/js/tex.js'), 'utf8').match(/const T = (\{[\s\S]*?\});/); return m[1]; }
