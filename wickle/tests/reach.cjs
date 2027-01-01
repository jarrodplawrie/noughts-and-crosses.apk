// Plays every level with a search: proves that the gate can be reached without being hurt, and that
// every lantern can be lit, using only the powers the player has by then.  node tests/reach.cjs [level]
require('../js/levels.js'); require('../js/sim.js');
const { LEVELS, build } = Levels, ACT = [{ r: 1 }, { r: 1, j: 1 }, { l: 1, j: 1 }, { l: 1 }, { j: 1 }, {}, { r: 1, a: 1 }, { r: 1, d: 1 }, { a: 1 }, { r: 1, j: 1, a: 1 }, { l: 1, a: 1 }, { a: 1, u: 1 }];
const copy = S => ({ ...S, p: { ...S.p }, pw: { ...S.pw }, ents: S.ents.map(e => e.t === 'plat' || e.t === 'snuffer' || e.t === 'stal' || e.t === 'crush' || e.t === 'moth' || e.t === 'kettle' || e.t === 'check' || e.t === 'lantern' || e.t === 'bramble' || e.t === 'power' || e.t === 'urchin' || e.t === 'jelly' ? { ...e } : e), got: S.got, em: S.em.map(m => ({ ...m })), shots: S.shots.map(m => ({ ...m })), ev: [] });
class Heap { constructor() { this.a = []; } push(n) { const a = this.a; let i = a.push(n) - 1; while (i) { const q = (i - 1) >> 1; if (a[q].c <= a[i].c) break;[a[q], a[i]] = [a[i], a[q]]; i = q; } } pop() { const a = this.a, t = a[0], e = a.pop(); if (a.length) { a[0] = e; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c].c < a[m].c) m = c; if (m === i) break;[a[m], a[i]] = [a[i], a[m]]; i = m; } } return t; } }
// Falling into a gap below both its edges is lost already, however far right it gets, unless something
// in that gap can still save it. Without this the search spends all its time at the bottom of pits.
const gaps = new Map();
function lost(L, p) {
  if (Sim.ground(L, p.x) < 9e4) return false;
  let i = p.x / 8 | 0, j = i; while (i > 0 && L.H[i] > 9e4) i--; while (L.H[j] > 9e4) j++;
  const key = L.i + ':' + i; if (!gaps.has(key)) { let y = Math.max(L.H[i], L.H[j]) + 4; for (const e of L.ents) if (e.x > i * 8 - 40 && e.x < j * 8 + 40) y = Math.max(y, e.t === 'plat' ? e.y + (e.my || 0) + (e.r || 0) + 6 : e.t === 'jelly' ? e.y : e.t === 'draft' ? Math.min(e.y, y + 106) : e.t === 'hook' ? Math.min(e.y + 250, y + 106) : 0); gaps.set(key, y); }
  return p.y > gaps.get(key);
}
function search(L, from, cost, done, max = 25000, weight = 60) {
  const open = new Heap(), seen = new Set(); open.push({ S: from, c: cost(from) }); let n = 0, best = from;
  while (open.a.length && n < max) {
    const { S } = open.pop(); if (cost(S) < cost(best)) best = S;
    // Only throw where there is something to throw at, and only dash once that power is found.
    const aim = S.p.pa || S.ents.some(e => !e.d && !e.on && (e.t === 'hook' || e.t === 'lantern' || e.t === 'bramble' || e.hp) && Math.abs(e.x - S.p.x) < 320);
    for (const k of ACT) {
      if (k.a && !aim || k.d && !S.pw.dash) continue;
      const T = copy(S); let bad = 0;
      for (let i = 0; i < 15 && !bad; i++) { Sim.step(L, T, k); bad = T.p.dead || T.p.hp < 4; if (!bad && done(T)) return { S: T, n }; }
      n++; if (bad || lost(L, T.p)) continue;
      const p = T.p, id = [p.x / 18 | 0, p.y / 18 | 0, p.vy / 160 | 0, p.vx / 150 | 0, p.gl, p.pj ? 1 : 0, p.pa ? 1 : 0, p.hk, T.em.length, T.lit, T.ents.filter(e => e.d).length, T.t / 2 | 0].join();
      if (seen.has(id)) continue; seen.add(id); open.push({ S: T, c: cost(T) + T.t * weight });
    }
  }
  return { fail: 1, best, n };
}
let bad = 0; const only = process.argv[2], one = process.argv[3], pw = { glide: 0, thread: 0, dash: 0 };
LEVELS.forEach((_, i) => {
  const L = build(i); let S = Sim.start(L, pw); for (const e of L.ents) if (e.t === 'power') pw[e.p] = 1;
  if (only != null && +only !== i) return;
  const t0 = Date.now(), lan = L.ents.filter(e => e.t === 'lantern'), end = L.arena ? L.arena[0] + 130 : L.ents.find(e => e.t === 'gate').x;
  console.log(`${L.name}: ${L.w} long, ${lan.length} lanterns, ${L.glims.length} glimmers`);
  for (const g of lan) {
    const lit = T => T.ents.some(e => e.t === 'lantern' && e.x === g.x && e.y === g.y && e.on), isLit = T => lit(T) && T.p.g;
    if (isLit(S)) { console.log('  lantern', g.x, 'lit on the way'); continue; }
    let r; for (const [w, tw] of [[1.3, 60], [4, 200], [1.3, 280]]) { r = search(L, S, T => lit(T) ? -5000 - T.p.x : Sim.hyp(T.p.x - g.x, (T.p.y - 30 - g.y) * (Math.abs(T.p.x - g.x) < 500 ? w : 0)) + (Math.abs(T.p.x - g.x) < 500 ? 0 : 2000), isLit, 25000, tw); if (!r.fail) break; }
    if (r.fail) { bad++; if (one) { const q = r.best; console.log(q.p, q.pw, q.ents.filter(e => Math.abs(e.x - q.p.x) < 500).map(e => [e.t, e.x | 0, e.y | 0].join(' '))); process.exit(1); } console.log('  FAIL lantern', g.x, g.y, 'after', r.n, 'tries, closest', r.best.p.x | 0, r.best.p.y | 0); } else { S = r.S; console.log('  lantern', g.x, 'ok at', S.t.toFixed(1) + 's', r.n); }
  }
  let r; for (const tw of [60, 220]) { r = search(L, S, T => Math.abs(end - T.p.x), T => T.win || L.arena && T.p.x > end, 30000, tw); if (!r.fail) break; }
  if (r.fail) { bad++; console.log('  FAIL gate', end, 'after', r.n, 'tries, closest', r.best.p.x | 0, r.best.p.y | 0); } else console.log('  gate ok at', r.S.t.toFixed(1) + 's,', ((Date.now() - t0) / 1000).toFixed(1) + 's to search');
});
console.log(bad ? bad + ' problems' : 'all reachable'); process.exitCode = bad ? 1 : 0;
