// Checks that every pot can be smashed, so that the "all pots" badge can be won in each level.
// It starts from places where the bot really stood, then tries walking, jumping and hopping to each pot.
//   node pots.cjs [level id]
const { G, play } = require('./bot.cjs'), only = process.argv[2], DT = 1 / 60; let bad = 0;
for (const level of G.LEVELS) {
  if (only && level.id !== only) continue;
  const stood = new Map();
  for (const seed of [1, 2, 3]) play(level, seed, w => { const p = w.player; if (p.ground && p.state === 'play') { const k = `${Math.round(p.s * 2)},${Math.round(p.x)},${Math.round(p.y * 2)}`; if (!stood.has(k)) stood.set(k, [p.s, p.x, p.y]); } });
  const fresh = () => { const w = new G.World(level.make()); w.god = true; return w; }, missed = []; let n = 0;
  const count = fresh().ents.filter(e => e instanceof G.Pot && e.counts && !e.d.boss).length;
  for (let i = 0; i < count; i++) {
    const at = fresh().ents.filter(e => e instanceof G.Pot && e.counts && !e.d.boss)[i], from = [...stood.values()].filter(q => Math.hypot(q[0] - at.s, q[1] - at.x) < 9).sort((a, b) => Math.hypot(a[0] - at.s, a[1] - at.x) - Math.hypot(b[0] - at.s, b[1] - at.x));
    let ok = false; for (const q of from) { for (const plan of [[99, 99], [0, 99], [.1, .3], [.1, .45], [.3, 99], [.3, .6], [.5, .9]]) if (reach(fresh(), i, q, plan)) { ok = true; break; } if (ok) break; }
    if (ok) n++; else missed.push(`${at.kind} at s=${at.s.toFixed(1)} x=${at.x.toFixed(1)} y=${at.y.toFixed(1)}`);
  }
  if (missed.length) bad++;
  console.log(`${missed.length ? 'FAIL' : 'ok  '} ${level.name}: ${n}/${count} pots can be smashed`); for (const m of missed) console.log('     ' + m);
}
process.exit(bad ? 1 : 0);

/** Walks from q to pot i, jumping and hopping at the planned times; true if it breaks and Gus lands safely. */
function reach(w, i, q, [jump, hop]) {
  const p = w.player, pot = w.ents.filter(e => e instanceof G.Pot && e.counts && !e.d.boss)[i]; w.ents = w.ents.filter(e => e.solid || e instanceof G.Plat); Object.assign(p, { s: q[0], x: q[1], y: q[2], ground: true });
  let t = 0, broke = 0;
  for (; t < 4; t += DT) {
    const ds = pot.s - p.s, dx = pot.x - p.x, d = Math.hypot(ds, dx), c = w.camAt(p.s).phi, cs = Math.cos(c), sn = Math.sin(c), go = broke || d < .9 ? 0 : 1 / Math.max(d, .01);
    const press = a => t >= a && t < a + DT;
    w.step(DT, { x: (ds * sn + dx * cs) * go, y: (ds * cs - dx * sn) * go, jump: t >= jump, jumpPress: press(jump) || press(hop), whackPress: d < 1.5 && !broke });
    if (p.state === 'dead') return false; if (pot.gone && !broke) broke = t + DT; if (broke && p.ground) return true;
  }
  return false;
}
