// Plays every level from start to finish with the real rules, to prove that each one can be completed.
//   node bot.cjs [level id] [-v]
const G = require('./load.cjs')();
const verbose = process.argv.includes('-v'), only = process.argv.slice(2).find(a => a[0] !== '-');
const DT = 1 / 60;

function play(level, seed, watch) {
  const log = [], L = level.make(), falls = {};
  let shields = 0;
  const w = new G.World(L, { emit(n, v) { if (n === 'bosshp') log.push(`${w.time.toFixed(1)}s ${w.boss.name} down to ${v}`); if (n === 'die') { const p = w.player; const k = `${v}@${Math.round(p.s)}`; falls[k] = (falls[k] || 0) + 1; log.push(`${w.time.toFixed(1)}s ${v} at s=${p.s.toFixed(1)} x=${p.x.toFixed(1)} y=${p.y.toFixed(1)}`); } } });
  const bot = makeBot(w, seed); let dead = 0;
  for (const e of w.ents) e.t += seed * .83 - .83;   // start each run at a different point in every cycle
  while (w.time < 420) {
    const p = w.player;
    if (w.won > 1) return { ok: true, time: w.clock, deaths: w.deaths, falls, opals: w.opals, pots: w.pots, total: w.total, log };
    if (p.state === 'dead') { dead += DT; if (dead > 1.5) { dead = 0; w.respawn(); bot.reset(); if (w.deaths > 12) break; } }
    w.step(DT, bot.input()); if (watch) watch(w);
    if (![w.player.s, w.player.x, w.player.y].every(Number.isFinite)) throw Error('Gus is nowhere: ' + level.id);
  }
  return { ok: false, time: w.clock, deaths: w.deaths, falls, at: w.player.s, x: w.player.x, y: w.player.y, log };
}

function makeBot(w, seed) {
  let jumpT = 0, rest = 0, r = seed * 7919 % 1000 / 1000, landing = null, stuck = 0, lastS = 0;
  const rnd = () => (r = (r * 9301 + .49297) % 1);
  const top = (s, x, y) => { let g = null; for (const b of near(s)) if (s >= b.s0 - .1 && s <= b.s1 + .1 && x >= b.x0 - .2 && x <= b.x1 + .2 && b.y1 <= y && b.y1 > -50 && (!g || b.y1 > g.y1)) g = b; return g; };
  const near = s => { const o = [...(w.L.grid[Math.floor(s / 4)] || [])]; for (const e of w.ents) if (e.solid && !e.gone && e.solid.y1 > -50 && e.solid.s0 < s + 4 && e.solid.s1 > s - 4) o.push(e.solid); return o; };
  return {
    reset() { jumpT = 0; landing = null; },
    input() {
      const p = w.player, inp = { x: 0, y: 0, jump: false, jumpPress: false, whackPress: false };
      if (w.boss && !w.boss.beaten) return (w.boss instanceof G.Snips ? snips : baron)(w, p, inp, rnd);
      let ds = 1, tx = w.lane(p.s + (p.ride ? 2.6 : 1.2)), wait = false, lift = null, dodge = null; const blobs = []; rest = Math.max(0, rest - DT); jumpT = Math.max(0, jumpT - DT);
      const ground = p.ground, y = p.y;
      for (const e of w.ents) {
        if (e.gone) continue; const d = e.s - p.s, dx = Math.abs(e.x - p.x);
        if (e.foe && !e.out && !e.flat && Math.hypot(d, dx) < 1.75 && Math.abs(e.y - y) < 1.5) inp.whackPress = true;
        if (e.foe && !e.out && !e.flat && d > 0 && d < 2.6 && ground && !inp.whackPress && p.cool > .1) wait = true;
        if (e instanceof G.Pot && e.counts && d > -.2 && d < 1.4 && dx < 1.3 && Math.abs(e.y - y) < 1.2) inp.whackPress = true;
        if (e instanceof G.Stomper && d > 0 && Math.abs(e.x - w.lane(e.s)) < 1.5) { const c = e.c, gap = d - .95; if (gap < 1.3 && gap > .1 && !(c > 2.25 || c < .95)) wait = true; }
        if (e instanceof G.Spark && d > 0 && d < 1.7 && d > .55 && e.c > (p.on && p.on.belt < 0 ? .5 : .85)) wait = true;
        if (e instanceof G.Cart && d > 1.1 && d < 2.1) { const c = e.t % e.per; if (c < 1.45 || c > e.per - .25) wait = true; }
        if (e instanceof G.Valve && d < 2.1 && d > -.5) { inp.whackPress = true; if (Math.abs(d) < 1.3) ds = 0; }
        if (e instanceof G.Valve && d <= -.5) { ds = -1; tx = e.x; }
      }
      for (const e of w.ents) {
        if (e.gone) continue; const d = e.s - p.s, dx = Math.abs(e.x - p.x);
        if (e instanceof G.Jet && d > .7 && d < 1.9 && Math.abs(e.x - tx) < 1 && Math.abs(e.y - y) < 1.5) { const c = e.c, rest = e.per - 1.1; if (c > rest - .5) wait = true; }
        if (e instanceof G.DropBear && (e.st === 'let' || e.st === 'fall') && d > .8 && d < 4 && Math.abs(e.x - p.x) < 1.6) wait = true;
        if (e instanceof G.DropBear && e.st === 'hang' && e.k <= .6 && d > .8 && d < 5 && dx < 2) wait = true;
        if (e instanceof G.Cart && p.ride && d > .5 && d < 1.9 && ground) press();
        /* In a column of air: stay in the middle until high enough, then go. */
        if (e instanceof G.Fan && Math.abs(d) < 1.25 && dx < 1.3 && y > e.y - .5 && y < e.y + e.up - 1) { lift = e; landing = null; ds = clampTo(d); tx = e.x; }
        /* Gloop on its way: do not stand under it. */
        if (e instanceof G.Spitter) for (const q of e.blobs) if (Math.abs(q.s1 - p.s) < 1.3 && Math.abs(q.y1 - y) < 1.5) blobs.push(q);
      }
      if (blobs.some(q => Math.hypot(q.s1 - p.s, q.x1 - p.x) < 1.35)) { let far = 9; for (let x = -1.8; x <= 1.8; x += .45) if (blobs.every(q => Math.hypot(q.s1 - p.s, q.x1 - x) > 1.35) && Math.abs(x - p.x) < far) { far = Math.abs(x - p.x); dodge = x; } }
      if (w.ents.some(e => e instanceof G.Gobbler && e.on && !e.done)) wait = wait && !w.ents.some(e => e instanceof G.Gobbler && p.s - e.s < 6);
      /* Something solid in the way: jump it. */
      if (ground) for (const b of near(p.s + (p.ride ? 1.8 : .9))) if (b.y1 > y + .34 && b.y1 < y + 2 && b.s0 < p.s + (p.ride ? 2.3 : 1.25) && b.s1 > p.s + .3 && p.x + .3 > b.x0 && p.x - .3 < b.x1 && !(b.ent && b.ent.counts)) { press(); landing = null; }
      if ((ground && jumpT < .4) || p.vy > 14) landing = null;
      if (ground && !lift && !top(p.s + .62, p.x, y + .4)) {
        /* At an edge. Find the next place to land. */
        let best = null; for (let d = .9; d < 11 && !best; d += .25) { const q = top(p.s + d, w.lane(p.s + d), y + 3); if (q && q !== p.on && q.y1 > y - 6) best = q; }
        landing = best;
        if (best) { const mv = best.ent && best.ent.d.to, gap = best.s0 - p.s, off = mv ? Math.max(0, Math.abs(best.ent.x - p.x) - best.ent.hx) : 0; if (mv && (gap > 4.2 || off > .5 || best.y1 > y + 2)) { wait = true; } else if (!wait) press(); }
        else if (p.on && p.on.ent && p.on.ent.ds !== undefined) wait = true; else if (!wait) press();
        if (p.on && p.on.ent && p.on.ent.d.to && best && (best.s0 - p.s > 4 || (Math.abs(p.on.ent.b[2] - p.on.ent.a[2]) > 1 && best.y1 > y + .9))) { wait = true; inp.jumpPress = false; }
      }
      if (!ground && !lift) {
        const chased = w.ents.some(e => e instanceof G.Gobbler && e.on && !e.done && p.s - e.s < 12);
        if (landing && landing.s1 - landing.s0 >= 3.4 && p.s >= landing.s0 && !chased) ds = clampTo(landing.s0 + 1.2 - p.s);
        if (landing) { const e = landing.ent, c = (landing.s0 + landing.s1) / 2, small = landing.s1 - landing.s0 < 3.4; if (small || p.s < landing.s0) { const d = (small ? c : landing.s0 + (chased ? 9 : 1)) - p.s; ds = Math.max(-1, Math.min(1, d * 1.4)); } tx = Math.max(landing.x0 + .4, Math.min(landing.x1 - .4, e && !e.d.v ? (landing.x0 + landing.x1) / 2 : w.lane(Math.min(c, Math.max(p.s, landing.s0) + 2)))); }
        if (p.vy < -1.5 && p.air > 0 && (!top(p.s, p.x, y + .1) || (landing && p.s < landing.s0 - .2 && p.y < landing.y1 + 1.1)) && !(landing && reaches(landing))) press();
      }
      if (dodge !== null && ground) tx = dodge;
      if (wait && ground) { ds = p.on && p.on.belt ? -p.on.belt / 8 : 0; if (p.on && p.on.ice) ds = Math.max(-1, -p.vs); }
      if (Math.abs(p.s - lastS) < .01 && !wait) stuck += DT; else { stuck = 0; lastS = p.s; } if (stuck > 1) { inp.whackPress = true; if (stuck > 1.6) { press(); stuck = .6; } }
      const dx = Math.max(-1, Math.min(1, (tx - p.x) * 1.6)), phi = w.camAt(p.s).phi, c = Math.cos(phi), n = Math.sin(phi);
      inp.x = ds * n + dx * c; inp.y = ds * c - dx * n; inp.jump = jumpT > 0; return inp;
      /** Will he come down on it without another hop? */
      function reaches(b) { const h = y - b.y1, t = (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 72 * h))) / 36; return h > 0 && p.s + Math.abs(p.vs) * t > b.s0 + .15; }
      function clampTo(d) { return Math.max(-1, Math.min(1, d * 1.4)); }
      function press() { if (rest > 0) return; inp.jumpPress = true; jumpT = .5; rest = .2; }
    },
  };
}
function baron(w, p, inp, rnd) {
  const b = w.boss; let gs = 7, gx = 0; const can = b.can && !b.can.gone && !b.can.fly ? b.can : null;
  if (can) { gs = can.s; gx = can.x; if (Math.hypot(can.s - p.s, can.x - p.x) < 1.35) inp.whackPress = true; }
  /* Head for the nearest spot that nothing is about to land on. */
  const danger = (s, x) => b.balls.some(q => !q.can && Math.hypot(q.s1 - s, q.x1 - x) < 2);
  for (const q of b.sweeps) { const d = q.s - p.s; if (d > 0 && d < 1.9 && p.ground) inp.jumpPress = true; if (!p.ground) inp.jump = true; }
  if (b.state === 'suck') { inp.y = p.s > 4 ? -1 : 0; return inp; }
  if (danger(p.s, p.x) || (danger(gs, gx) && !can)) { let best = 1e9; for (let s = 2; s <= 14; s++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(s - p.s, x - p.x) + Math.hypot(s - 7, x) * .1; if (!danger(s, x) && d < best) { best = d; gs = s; gx = x; } } }
  for (const r of b.rings) { const d = Math.hypot(p.s - r.s, p.x - r.x) - r.r; if (d > 0 && d < 1.9 && p.ground) { inp.jumpPress = true; } if (!p.ground) inp.jump = true; }
  const ds = gs - p.s, dx = gx - p.x, m = Math.max(.6, Math.hypot(ds, dx)); inp.x = dx / m; inp.y = ds / m; if (can && Math.hypot(ds, dx) < 1) inp.x = inp.y = 0; return inp;
}

/** Side-steps the charges and hits the crab while it is dizzy. */
function snips(w, p, inp) {
  const b = w.boss, dist = Math.hypot(b.s - p.s, b.x - p.x); let gs = p.s, gx = p.x;
  if (b.state === 'dizzy') { b.dodge = 0; gs = b.s; gx = b.x; if (dist < 1.9) inp.whackPress = true; }
  else if (b.state === 'charge' || (b.state === 'aim' && b.st > (b.again ? .34 : .82) - b.rage * .05)) {
    const d = b.state === 'charge' ? b.dir : [Math.cos(b.face), Math.sin(b.face)], ps = p.s - b.s, px = p.x - b.x, off = d[0] * px - d[1] * ps, along = d[0] * ps + d[1] * px;
    /* Pick the roomier side once, and stick to it. */
    if (!b.dodge) { const room = k => Math.min(p.s - d[1] * k * 3.5 - 1, 15 - p.s + d[1] * k * 3.5, 6.5 - Math.abs(p.x + d[0] * k * 3.5)); b.dodge = room(1) > room(-1) ? 1 : -1; }
    if (along > -1 && off * b.dodge < 2.4) { gs = p.s - d[1] * b.dodge * 3; gx = p.x + d[0] * b.dodge * 3; if (b.state === 'charge' && along < 3.2 && along > 0 && Math.abs(off) < 1.7 && p.ground) inp.jumpPress = true; if (!p.ground) inp.jump = true; }
  } else { b.dodge = 0; gs = b.s > 8 ? 4 : 11; gx = b.x > 0 ? -2.5 : 2.5; }
  const danger = (s, x) => b.balls.some(q => Math.hypot(q.s1 - s, q.x1 - x) < 1.8) || (b.state !== 'dizzy' && Math.hypot(b.s - s, b.x - x) < 2.6);
  if (b.state !== 'charge' && (danger(p.s, p.x) || danger(gs, gx))) { let best = 1e9; for (let s = 2; s <= 14; s++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(s - p.s, x - p.x) + Math.hypot(s - gs, x - gx) * .1; if (!danger(s, x) && d < best) { best = d; gs = s; gx = x; } } }
  for (const r of b.rings) { const d = Math.hypot(p.s - r.s, p.x - r.x) - r.r; if (d > 0 && d < 1.7 && p.ground) inp.jumpPress = true; if (!p.ground) inp.jump = true; }
  const ds = gs - p.s, dx = gx - p.x, m = Math.max(.6, Math.hypot(ds, dx)); inp.x = dx / m; inp.y = ds / m; return inp;
}

module.exports = { G, play };
if (require.main === module) {
  let bad = 0;
  for (const level of G.LEVELS) {
    if (only && level.id !== only) continue;
    const runs = [1, 2, 3].map(s => play(level, s)), ok = runs.every(r => r.ok), best = runs[0]; if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${level.name}: ${runs.map(r => r.ok ? `${r.time.toFixed(0)}s, ${r.deaths} lost` : `stuck at ${r.at.toFixed(1)}`).join(' | ')}  (${best.opals || 0} opals, ${best.pots || 0}/${best.total || '?'} pots)`);
    if (verbose) for (const r of runs) console.log('   ', JSON.stringify(r.falls), r.ok ? '' : r.log.slice(-4));
  }
  process.exit(bad ? 1 : 0);
}
