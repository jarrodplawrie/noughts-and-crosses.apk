'use strict';
/* The level kit and the first world's five levels. Distances are in metres or so: Gus is 1.4 tall, runs 8 a second,
   clears about 6 with one jump and about 10 with a bubble hop. */

const hash2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v) * 2 - 1; };

const STYLE = {
  grass: { top: 0x93c95a, side: 0xb07c4c, tt: 1, t: 2, lip: 0x6fa544, u: 2 },
  plank: { top: 0xdca972, side: 0x9a6a44, tt: 3, t: 3, u: 2, posts: 1, thick: .3 },
  rock: { top: 0xa593ba, side: 0x7a6894, tt: 2, t: 6, u: 2, lip: 0x8a78a4 },
  dirt: { top: 0xe2b070, side: 0xa8713f, tt: 2, t: 2, u: 2, lip: 0xc89450 },
  metal: { top: 0xaab4cc, side: 0x6a7698, tt: 8, t: 10, u: 1.5, lip: 0xffc928, thick: 1.6 },
  junk: { top: 0xa98a9c, side: 0xffffff, tt: 8, t: 29, u: 2, lip: 0x7a5a74 },
  sand: { top: 0xffe6ac, side: 0xdcae6c, tt: 28, t: 2, u: 2, lip: 0xf0cd8c },
  jetty: { top: 0xe2cba6, side: 0x8f775a, tt: 3, t: 3, u: 2, posts: 1, thick: .3 },
  snow: { top: 0xffffff, side: 0x8fa6d0, tt: 42, t: 6, u: 2, lip: 0xf4faff },
  ice: { top: 0xa9e6ff, side: 0x6cb2e4, tt: 43, t: 43, u: 2, lip: 0xe4f8ff, ice: 1 },
  red: { top: 0xee8a52, side: 0xb2502e, tt: 2, t: 6, u: 2, lip: 0xd26a3a },
  moss: { top: 0x6fae54, side: 0x6a5138, tt: 1, t: 4, u: 2, lip: 0x4f8a42, thick: .9 },
  brick: { top: 0x9aa89e, side: 0x84685c, tt: 7, t: 7, u: 2, lip: 0xb4c0b0 },
  steel: { top: 0xc4b2a2, side: 0x8a6450, tt: 8, t: 9, u: 1.5, lip: 0xffc928, thick: 1.3 },
  deck: { top: 0xf2bf7e, side: 0xb8603e, tt: 3, t: 3, u: 2, lip: 0xfff0c8, thick: .6 },
};

class Builder {
  constructor(o) {
    Object.assign(this, { len: o.len, start: o.start || [3, 0, 0], path: new Path(o.len, o.turns, o.hills), look: o.look, gloop: o.gloop, kill: o.kill === undefined ? o.gloop - .15 : o.kill, tune: o.tune });
    this.solidList = []; this.spawns = []; this.walls = []; this.hints = []; this.route = [[0, 0]]; this.cam = [{ s: 0, phi: 0, dist: 7.4, high: 4.1, ahead: 2.6 }]; this.chunks = new Map(); this.lamps = []; this.r = rng(o.seed || 7); this.banks = [];
    this.warp = (s, x, y) => this.path.at(s, x, y, this._w || (this._w = {}));
  }
  mb(s) { const i = Math.floor(s / 16); let m = this.chunks.get(i); if (!m) { m = new MB(this.warp); m.lights = this.lamps; this.chunks.set(i, m); } return m; }
  solid(s0, s1, x0, x1, y0, y1) { const b = { s0, s1, x0, x1, y0, y1 }; this.solidList.push(b); return b; }
  /** A walkable slab with its top at y. */
  ground(s0, s1, x0, x1, y = 0, style = 'grass', deep) {
    const k = STYLE[style], d = deep || k.thick || 3.2, b0 = this.solid(s0, s1, x0, x1, y - d, y); if (k.ice) b0.ice = true;
    const o = { c: rgb(k.side), top: rgb(k.top), t: k.t, tt: k.tt, u: k.u, under: k.thick, dark: .45 };
    for (let a = s0; a < s1 - .001; a += 8) {
      const b = Math.min(s1, a + 8), m = this.mb((a + b) / 2); m.box(x0, y - d, -b, x1, y, -a, o);
      if (k.lip) { const l = { c: rgb(k.lip), top: rgb(k.lip, 1.08), t: k.tt, u: 1, dark: .7 }; for (const [p, q] of [[x0 - .09, x0 + .12], [x1 - .12, x1 + .09]]) m.box(p, y - .22, -b, q, y + .03, -a, l); }
    }
    if (k.lip) { const l = { c: rgb(k.lip), top: rgb(k.lip, 1.08), t: k.tt, u: 1, dark: .7 }; for (const e of [s0, s1]) this.mb(e).box(x0 - .09, y - .22, -e - .09, x1 + .09, y + .03, -e + .09, l); }
    if (k.posts) for (let s = s0 + .3; s <= s1; s += Math.max(1, s1 - s0 - .6) / Math.max(1, Math.round((s1 - s0) / 4))) for (const x of [x0 + .1, x1 - .1]) this.mb(s).cyl(x, y - 4, y + .35, -s, .15, .13, rgb(0x8a6040), { s: 6, t: T.BARK, lo: rgb(0x3a2a20) });
    return this;
  }
  /** A moving floor from s0 to s1; v is its speed along the level. */
  belt(s0, s1, v, y = 0, x = 0, hx = 1.6) { for (let s = s0 + .8; s < s1; s += Math.max(3, (s1 - s0 - 1.6) / Math.max(1, Math.round((s1 - s0) / 5)))) for (const q of [-hx + .15, hx - .15]) this.mb(s).cyl(x + q, y - 6, y - .5, -s, .14, .14, rgb(0x6a5a5a), { s: 6, t: T.RUST, lo: rgb(0x2a2028) }); return this.at('belt', (s0 + s1) / 2, x, y, { d: (s1 - s0) / 2, hx, v }); }
  /** Something to go round, and something to jump. */
  block(s, x, y, hs, hx, h, f) { this.solid(s - hs, s + hs, x - hx, x + hx, y, y + h); f(this.mb(s), x, y, -s, this.r); return this; }
  hurdle(s, x0, x1, y = 0, a = 0xf4ece0, c = 0xe84a3a) { this.solid(s - .18, s + .18, x0, x1, y, y + .85); const m = this.mb(s), n = Math.max(1, Math.round((x1 - x0) / 2.4)); m.box(x0, y + .55, -s - .1, x1, y + .85, -s + .1, { c: rgb(a), t: T.PLANK, seg: 9 }); m.box(x0, y + .15, -s - .08, x1, y + .38, -s + .08, { c: rgb(c), t: T.PLANK, seg: 9 }); for (let i = 0; i <= n; i++) { const x = lerp(x0 + .2, x1 - .2, i / n); m.box(x - .1, y, -s - .14, x + .1, y + 1, -s + .14, { c: rgb(0x8a6040), t: T.PLANK }); } return this; }
  at(type, s, x = 0, y = 0, o = {}) { this.spawns.push(Object.assign({ type, s, x, y }, o)); return this; }
  pots(kind, list, y = 0) { for (const [s, x, n] of list) this.at('pot', s, x, n === undefined ? y : n, { kind }); return this; }
  stack(s, x, y, kinds) { kinds.forEach((kind, i) => this.at('pot', s, x, y + i * .92, { kind })); return this; }
  opals(s0, s1, n, x = null, y = .45) { for (let i = 0; i < n; i++) { const s = n > 1 ? lerp(s0, s1, i / (n - 1)) : s0; this.at('opal', s, typeof x === 'function' ? x(s) : x, y); } return this; }
  /** Opals in an arc, to show where to jump. */
  arc(s0, s1, n, x = 0, y = .5, h = 1.7) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : .5; this.at('opal', lerp(s0, s1, k), x, y + Math.sin(k * Math.PI) * h); } return this; }
  hint(s, t, sec) { this.hints.push({ s, t, sec }); return this; }
  view(s, phi, dist, high, ahead) { const l = this.cam[this.cam.length - 1]; this.cam.push({ s, phi: phi * Math.PI / 180, dist: dist || l.dist, high: high === undefined ? l.high : high, ahead: ahead === undefined ? l.ahead : ahead }); return this; }
  wall(s0, s1, a, b) { this.walls.push([s0, s1, a, b]); return this; }

  /** Rising ground beside the path. o: {w start, side 'L'|'R', prof [[off, height]...], col, tile, rough} */
  bank(s0, s1, o) {
    const sg = o.side === 'L' ? -1 : 1, prof = o.prof, base = (this.gloop === undefined ? -3 : this.gloop) - 1.2, tp = o.taper === undefined ? 7 : o.taper, rough = o.rough === undefined ? .7 : o.rough;
    const height = (s, off) => { let h = prof[prof.length - 1][1]; for (let i = 0; i + 1 < prof.length; i++) if (off < prof[i + 1][0]) { h = lerp(prof[i][1], prof[i + 1][1], (off - prof[i][0]) / (prof[i + 1][0] - prof[i][0])); break; } h += noise2(s * .17 + sg * 40, off * .3 + 9) * rough * Math.min(1, off * .6); const k = tp ? smooth((s - s0) / tp) * smooth((s1 - s) / tp) : 1; return lerp(base, h, k); };
    const c = rgb(o.col), c2 = rgb(o.col2 || o.col, .72), foot = rgb(o.foot || 0x6a5238);
    for (let s = s0; s < s1 - .01; s += 2.5) {
      const e = Math.min(s1, s + 2.5), m = this.mb((s + e) / 2);
      for (let i = 0; i + 1 < prof.length; i++) {
        const a = prof[i][0], b = prof[i + 1][0], P = (q, off) => [sg * (o.w + off), height(q, off), -q], K = (q, off) => off < .2 ? foot : mixRgb(c, c2, clamp(.5 + noise2(q * .4, off * .5 + 30) * .9, 0, 1));
        const A = P(s, a), B = P(s, b), C = P(e, b), D = P(e, a), k = [K(s, a), K(s, b), K(e, b), K(e, a)];
        if (sg > 0) m.quad(A, B, C, D, c, o.tile, (b - a) / 2, 1.25, k, a / 2, 0); else m.quad(B, A, D, C, c, o.tile, (b - a) / 2, 1.25, [k[1], k[0], k[3], k[2]], a / 2, 0);
      }
    }
    const bk = { s0: s0 + tp, s1: s1 - tp, w: o.w, sg, height }; this.banks.push(bk); return bk;
  }
  /** Scatters scenery over a bank. */
  grow(bk, per, a, b, f) { const n = (bk.s1 - bk.s0) * per | 0; for (let i = 0; i < n; i++) { const s = this.r.range(bk.s0, bk.s1), off = this.r.range(a, b), y = bk.height(s, off); if (this.gloop !== undefined && y < this.gloop + .1) continue; f(this.mb(s), bk.sg * (bk.w + off), y, -s, this.r); } return this; }
  /** Dressing on the walkable part, kept to its edges. */
  trim(s0, s1, xs, per, f, y = 0) { const n = (s1 - s0) * per | 0; for (let i = 0; i < n; i++) { const s = this.r.range(s0 + .3, s1 - .3), x = this.r.pick(xs) + this.r.range(-.25, .25); f(this.mb(s), x, y, -s, this.r); } return this; }
  lamp(s, x, y = 0, r = 7, k = .85) { this.lamps.push({ s, x: x + .45, y: y + 2, r, k }); return this; }

  /** Mine walls: an arch of rock over the path. open: leave the right side off for side-on stretches. */
  tunnel(s0, s1, o) {
    const W = o.w, H = o.h, n = 14, col = rgb(o.col), deep = (this.gloop || -6) - 2, R0 = (s, i) => {
      const k = i / n, seed = noise2(s * .23 + i * 3.1, i * .9 + 5), bump = 1 + seed * .16; let x, y;
      if (k < .25) { x = -W * (1.05 + seed * .12); y = lerp(deep, H * .35, k / .25); } else if (k > .75) { x = W * (1.05 + seed * .12); y = lerp(H * .35, deep, (k - .75) / .25); } else { const a = (k - .25) / .5 * Math.PI; x = -Math.cos(a) * W * bump; y = H * .35 + Math.sin(a) * H * .65 * bump; }
      return [x, y, -s];
    };
    const top = o.open ? Math.round(n * .5) : n;
    for (let s = s0; s < s1 - .01; s += 2.5) { const e = Math.min(s1, s + 2.5), m = this.mb((s + e) / 2); for (let i = 0; i < top; i++) { const A = R0(s, i), B = R0(s, i + 1), C = R0(e, i + 1), D = R0(e, i), K = (q, j) => { const g = .62 + noise2(q * .5, j * 1.3) * .3 - (j < 3 || j > n - 3 ? .18 : 0); return [col[0] * g, col[1] * g, col[2] * g]; }; m.quad(D, C, B, A, col, o.tile || T.ROCK, o.tile ? 2 : 1, 1, [K(e, i), K(e, i + 1), K(s, i + 1), K(s, i)], s / 2.5 % 4, i); } }
    return this;
  }

  /** Finishes the level. */
  build() {
    const grid = {}; for (const b of this.solidList) for (let i = Math.floor((b.s0 - .6) / 4); i <= Math.floor((b.s1 + .6) / 4); i++) (grid[i] || (grid[i] = [])).push(b);
    for (const d of this.spawns) if (d.x === null) d.x = World.prototype.lane.call({ L: this }, d.s);
    let sheet = null;
    if (this.gloop !== undefined) { sheet = new MB(this.warp); const W = this.wide || 34; for (let s = -24; s < this.len + 50; s += 3) for (let x = -W; x < W; x += W / 6) sheet.quad([x, this.gloop, -s], [x + W / 6, this.gloop, -s], [x + W / 6, this.gloop, -s - 3], [x, this.gloop, -s - 3], [1, 1, 1], T.GLOOP, W / 12, 1.5, null, x / 2, s / 2); }
    return { len: this.len, path: this.path, grid, spawns: this.spawns, walls: this.walls, hints: this.hints, route: this.route, cam: this.cam, start: this.start, gloop: this.gloop, kill: this.kill, look: this.look, tune: this.tune, chunks: [...this.chunks.values()].filter(m => m.count), sheet, rain: this.rain, moo: this.moo };
  }
}

const LOOKS = {
  creek: { back: 'creek', sky: [.66, .72, .82], gnd: [.42, .36, .42], sun: [.66, .54, .36], dir: [-.45, .75, .5], fog: [.93, .79, .6], near: 24, far: 92, gloop: [.62, 1.05, .16], clean: [.32, .8, 1] },
  mine: { back: 'mine', sky: [.56, .5, .76], gnd: [.34, .26, .46], sun: [.34, .29, .42], dir: [-.3, .8, .5], glow: [1.15, .85, .5], fog: [.11, .07, .18], near: 14, far: 62, gloop: [.7, 1.25, .2], clean: [.3, .8, 1.1] },
  farm: { back: 'farm', sky: [.74, .66, .6], gnd: [.5, .36, .3], sun: [.66, .48, .26], dir: [-.5, .7, .35], fog: [.98, .69, .42], near: 26, far: 88, gloop: [.62, 1.05, .16], clean: [.4, .85, 1] },
  storm: { back: 'storm', sky: [.56, .6, .84], gnd: [.34, .28, .48], sun: [.4, .4, .58], dir: [-.4, .8, .4], glow: [.7, .9, 1.1], fog: [.38, .32, .53], near: 20, far: 80, gloop: [.55, 1.05, .25], clean: [.4, .7, 1] },
  yard: { back: 'yard', sky: [.7, .55, .64], gnd: [.42, .27, .4], sun: [.72, .46, .32], dir: [-.4, .7, .5], fog: [.88, .47, .38], near: 24, far: 80, gloop: [.62, 1.05, .16], clean: [.4, .8, 1] },
};

/* ------------------------------------------------ 1. Reedy Creek */
function creek() {
  const b = new Builder({ len: 250, seed: 11, look: LOOKS.creek, gloop: -1.5, tune: 'creek', turns: [[0, 0], [30, 0], [72, 28], [140, 28], [185, -22], [250, -8]], hills: [[0, 0], [42, 0], [60, .8], [78, 0], [146, 0], [172, 1.6], [194, 1.2], [222, 2.4]] });
  const G = { col: 0x8cbf55, col2: 0x6aa04c, tile: T.GRASS, prof: [[0, -2.2], [.25, .5], [1.6, 1], [4, 1.9], [8, 2.6], [15, 4.4]] };
  const plant = (bk, k = 1) => { b.grow(bk, 1.5 * k, .3, 2.6, Decor.reeds); b.grow(bk, 1.2 * k, .5, 5, Decor.fern); b.grow(bk, .5 * k, 3, 9, Decor.gum); b.grow(bk, .28 * k, 9, 15, Decor.gum); b.grow(bk, .5 * k, .6, 4, Decor.flowers); b.grow(bk, .18 * k, .5, 5, Decor.rock); };
  plant(b.bank(-22, 90, Object.assign({ w: 4.3, side: 'L' }, G))); plant(b.bank(-22, 80, Object.assign({ w: 4.3, side: 'R' }, G)));
  plant(b.bank(84, 160, Object.assign({ w: 6.5, side: 'L' }, G)), 1.15);
  plant(b.bank(150, 272, Object.assign({ w: 4.6, side: 'R' }, G))); plant(b.bank(153, 272, Object.assign({ w: 4.6, side: 'L' }, G)));
  const edge = (s0, s1, x) => { b.trim(s0, s1, [-x, x], 1.1, Decor.tuft); b.trim(s0, s1, [-x, x], .35, Decor.flowers); };
  b.wall(-9, 84, -4.2, 4.2).wall(84, 146, -3, 3).wall(146, 300, -4.4, 4.4);

  b.ground(-16, 26, -3.3, 3.3); edge(-12, 26, 3); Decor.sign(b.mb(6), -2.5, 0, -7.5, .3);
  b.opals(7, 15, 5, 0); b.pots('clay', [[20, -1.6], [20, 0], [20, 1.6]]); b.arc(25, 29.4, 4);
  b.hint(1, 'move'); b.hint(12.5, 'whack', 3.5); b.hint(21.5, 'jump', 4);
  b.ground(28.6, 34.5, -1.7, 1.7, 0, 'plank'); b.ground(37, 42.6, -1.7, 1.7, 0, 'plank'); b.opals(30, 33.5, 3, 0); b.arc(34, 37.4, 3);
  b.ground(42.6, 62, -3.3, 3.3); edge(43, 62, 3); b.hint(43, 'stomp');
  b.at('toad', 50, 0, 0, { d: 1.9 }); b.pots('clay', [[46, 2.4], [47, 2.4], [55, 2.3], [56, 2.3]]); b.stack(55.5, -2.3, 0, ['clay', 'bubble']); b.at('pot', 59, 0, 0, { kind: 'tyre' }); b.opals(59, 59, 1, 0, 3.4).opals(59, 59, 1, 0, 4.4).opals(59, 59, 1, 0, 5.3);
  for (const [s, x] of [[64.6, -.9], [68.3, .9], [72, -.8], [75.6, .3]]) { b.at('plat', s, x, -.35, { model: 'lily', hs: 1.25, hx: 1.25, phase: s }); b.at('opal', s, x, .3); }
  b.ground(77.6, 91, -3, 3); edge(78, 90, 2.7); b.at('bell', 81.5); b.pots('clay', [[85, -2.2], [86.5, -2.2], [88, -2.2]]);
  /* Side-on over the pylons. */
  b.view(82, 0).view(93, 90, 9.8, 2.9, 1.6);
  b.ground(91, 97.5, -1.4, 1.4, 0, 'plank'); b.opals(92, 96.5, 4, 0);
  b.ground(99.6, 101.8, -1.1, 1.1, .7, 'plank').ground(104, 106.2, -1.1, 1.1, 1.5, 'plank'); b.at('opal', 100.7, 0, 1.2).at('opal', 105.1, 0, 2);
  b.ground(108.4, 128.4, -1.4, 1.4, .6, 'plank'); b.at('clank', 113, 0, .6, { axis: 's', d: 2.2 }); b.hint(108, 'spikes');
  b.at('pot', 118.6, 0, .6, { kind: 'tyre' }); b.ground(120.6, 126, -1.2, 1.2, 4.1, 'plank', .3); b.pots('clay', [[122, 0, 4.1], [123.2, 0, 4.1]]); b.at('pot', 124.6, 0, 4.1, { kind: 'boot' }); b.at('toad', 124.5, 0, .6, { axis: 's', d: 2.2 }); b.opals(121, 127.5, 5, 0, 1.05);
  b.at('plat', 131, 0, .4, { to: [136.4, 0, .4], per: 4.4, hs: 1.5, hx: 1.3 }); b.arc(130.5, 137, 4, 0, 1, 1);
  b.ground(139.2, 147, -1.4, 1.4, .4, 'plank');
  b.view(139, 90, 9.8, 2.9, 1.6).view(150, 0, 7.4, 4.1, 2.6);
  b.ground(147, 177, -3.4, 3.4); edge(148, 176, 3.1); b.at('bell', 151);
  b.at('pot', 158, 0, 0, { kind: 'fizz' }); b.pots('clay', [[157, -1.1], [157, 1.1], [159.2, -1.1], [159.2, 1.1], [159.3, 0]]); b.hint(152.5, 'fizz', 4);
  b.at('clank', 165.5, 0, 0, { d: 2.2 }); b.opals(162, 169, 4, -1.8); b.at('magpie', 172, 0, 0, { d: 2.6 }); b.pots('clay', [[174.5, 2.4], [174.5, -2.4]]);
  for (let i = 0; i < 6; i++) { b.at('crumble', 178.7 + i * 2.75, [0, .5, 0, -.5, 0, 0][i], 0, { hs: 1.05, hx: 1.3 }); if (i & 1) b.at('opal', 178.7 + i * 2.75, 0, .5); }
  b.ground(194.2, 213, -3.4, 3.4); edge(195, 212.5, 3.1); b.at('toad', 199.5, -1, 0, { d: 1.6 }).at('toad', 204, 1, 0, { d: 1.6, phase: .5 }); b.stack(196.5, 2.5, 0, ['clay', 'clay']); b.pots('clay', [[208, -2.4], [209.1, -2.4], [210.2, -2.4]]); b.stack(210.5, 2.4, 0, ['bubble']); b.opals(197, 210, 6, 0);
  b.at('plat', 217.4, -1.9, 0, { to: [217.4, 1.9, 0], per: 3.8, hs: 1.5, hx: 1.3 }); b.arc(214, 221.5, 4, 0, .8, 1.3);
  b.ground(221.6, 270, -3.4, 3.4); edge(222, 250, 3.1); b.pots('clay', [[226, -2.3], [226, 2.3], [229, -2.3], [229, 2.3]]); b.at('clank', 231, 0, 0, { d: 1.8 }); b.opals(224, 236, 6, 0); b.at('valve', 241); b.hint(234, 'valve');
  for (const s of [225, 232]) { Decor.lantern(b.mb(s), -3, 0, -s); }
  b.route = [[0, 0], [62, 0], [64.6, -.9], [68.3, .9], [72, -.8], [75.6, .3], [79, 0], [250, 0]];
  return b.build();
}

/* ------------------------------------------------ 2. Opal Diggings */
function mine() {
  const b = new Builder({ len: 236, seed: 23, look: LOOKS.mine, gloop: -4.6, tune: 'mine', turns: [[0, 0], [40, 0], [86, -32], [140, -32], [190, 16], [236, 16]], hills: [[0, 0], [24, 0], [62, -3], [88, -4], [146, -4], [178, -1], [204, -3]] });
  const lampAt = (s, x, y = 0) => b.lamp(s, x, y, 8, .8);
  for (const [s, x] of [[4, -2.7], [14, 2.1], [36, -1.9], [52, 1.5], [62, -3], [78, 2.3], [92, -1.6], [103, -1.5], [119, -1.5], [139, -1.5], [150, -3], [164, 2.5], [178, -3], [204, -2.6], [214, 2.1], [224, -2.6]]) lampAt(s, x, s > 99 && s < 107 ? 2.4 : s > 116 && s < 123 ? 1 : 0);
  b.tunnel(-22, 84, { w: 6.6, h: 8.6, col: 0x9a82b8 }).tunnel(84, 142, { w: 8, h: 10, col: 0x8f7ab0, open: true }).tunnel(142, 262, { w: 6.8, h: 8.6, col: 0x9a7fb0 });
  for (const s of [2, 22, 44, 64, 80, 148, 168, 200, 220]) Decor.arch(b.mb(s), s > 60 ? -2 : -1.5, -s, 4.6, 7.4);
  const gems = [0x4fe8d0, 0xff8fd0, 0x8f9cff, 0xffc46b];
  for (let i = 0; i < 120; i++) { const s = b.r.range(-5, 240), side = s > 82 && s < 144 ? -1 : b.r() < .5 ? -1 : 1, w = s > 82 && s < 144 ? 7.3 : 5.9, y = b.r.range(-3.4, 3.4); const m = b.mb(s); m.push(side * w, y, -s, 0, 0, side * 1.1); Decor.crystal(m, 0, 0, 0, b.r, b.r.pick(gems), b.r.range(.4, 1.05)); m.pop(); }
  for (const l of b.lamps) Decor.lantern(b.mb(l.s), l.x - .45, l.y - 2, -l.s);
  const edge = (s0, s1, x, y = 0) => { b.trim(s0, s1, [-x, x], .5, (m, a, y2, z, r) => Decor.rock(m, a, y2, z, r, 0x8a7aa0, r.range(.15, .4)), y); b.trim(s0, s1, [-x, x], .25, (m, a, y2, z, r) => Decor.crystal(m, a, y2, z, r, r.pick(gems), r.range(.25, .5)), y); };
  b.wall(-9, 32, -4, 4).wall(146, 180, -3.8, 3.8);

  b.ground(-16, 25, -3.2, 3.2, 0, 'rock'); edge(0, 24, 3); Decor.rails(b.mb(4), -24, 8, 0, .01);
  b.opals(6, 16, 5, 0); b.stack(12, -2.2, 0, ['clay', 'clay']); b.stack(13.2, -2.2, 0, ['clay']); b.at('toad', 18, 0, 0, { d: 1.8 }); b.pots('clay', [[22, 2.2], [22, -2.2]]);
  b.ground(27.5, 32, -1.5, 1.5, 0, 'plank'); b.arc(24.6, 28, 3);
  b.ground(34.4, 58, -2, 2, 0, 'rock'); edge(35, 57, 1.9); b.at('stomper', 40).at('stomper', 46, 0, 0, { phase: 1.1 }).at('stomper', 49, 0, 0, { phase: 1.5 }); b.hint(34, 'stomper');
  b.opals(36, 38, 2, 0).opals(42.5, 43.5, 2, 0).opals(52, 56, 3, 0); b.at('pot', 54, 1.4, 0, { kind: 'bubble' }); b.pots('clay', [[43, 1.5], [43, -1.5]]);
  b.ground(60.4, 84, -3.3, 3.3, 0, 'rock'); edge(61, 83, 3.1); b.arc(57.5, 60.9, 3);
  for (const [s, rev, ph] of [[67, 0, .4], [73, 1, 2]]) { const m = b.mb(s); m.push(0, 0, -s, Math.PI / 2); Decor.rails(m, -6.4, 6.4, 0, .01); m.pop(); for (const x of [-6.2, 6.2]) { m.push(x, 1.3, -s, 0, 0, Math.PI / 2); m.ball(0, 0, 0, 1.5, .5, 1.4, rgb(0x0a0612), { s: 10, r: 4 }); m.pop(); } b.solid(s - .7, s + .7, -7, 7, -.5, 0); b.mb(s).box(3.3, -.5, -s - .8, 6.6, 0, -s + .8, { c: rgb(0x7a6894), t: T.ROCK }); b.mb(s).box(-6.6, -.5, -s - .8, -3.3, 0, -s + .8, { c: rgb(0x7a6894), t: T.ROCK }); b.at('cart', s, 0, 0, { rev, phase: ph, per: 3.4 }); }
  b.wall(60, 84, -3.7, 3.7); b.pots('clay', [[64, -2.2], [64, 2.2], [70, 0], [70, -1.1], [70, 1.1]]); b.opals(62, 77, 6, 0); b.at('bell', 79.5); b.hint(61, 'cart');
  /* Side-on through the great cavern. */
  b.view(81, 0).view(92, 90, 9.8, 2.9, 1.6);
  b.ground(84, 95, -1.8, 1.8, 0, 'rock'); b.pots('clay', [[90, 0], [91.1, 0]]); b.stack(92.2, 0, 0, ['clay', 'clay']);
  b.at('plat', 97.8, 0, -.6, { to: [97.8, 0, 2.6], per: 4, hs: 1.3, hx: 1.3, model: 'metalRaft' }); b.opals(97.8, 97.8, 1, 0, 2).opals(97.8, 97.8, 1, 0, 3.2).opals(97.8, 97.8, 1, 0, 4.2);
  b.ground(100.4, 107.4, -1.6, 1.6, 2.4, 'rock'); b.at('clank', 104, 0, 2.4, { axis: 's', d: 1.8 }); b.at('pot', 106.6, 0, 2.4, { kind: 'fizz' });
  for (const s of [109.3, 112, 114.7]) { b.at('crumble', s, 0, 2.4, { hs: 1, hx: 1.2 }); b.at('opal', s, 0, 2.95); }
  b.ground(117, 123.6, -1.6, 1.6, 1, 'rock'); b.at('stomper', 120.4, 0, 1, { phase: .3 }); b.at('pot', 122.7, 0, 1, { kind: 'clay' }); b.at('pot', 118, 0, 1, { kind: 'clay' });
  b.at('plat', 126.2, 0, .8, { to: [132.6, 0, .2], per: 4.6, hs: 1.4, hx: 1.3, model: 'metalRaft' }); b.arc(125.5, 133, 4, 0, 1.5, .8);
  b.ground(135.2, 147, -1.8, 1.8, 0, 'rock'); b.at('toad', 139.5, 0, 0, { axis: 's', d: 1.8 });
  b.view(140, 90, 9.8, 2.9, 1.6).view(151, 0, 7.2, 4, 2.6);
  b.ground(147, 180, -3.2, 3.2, 0, 'rock'); edge(148, 179, 3); b.at('bell', 150.5);
  b.at('burr', 174, 0, 0, { bowl: 1 }).at('burr', 179, 1.6, 0, { bowl: 1 }).at('burr', 178, -1.6, 0, { bowl: 1 }); b.hint(151.5, 'burr');
  b.pots('clay', [[157, 2.3], [158.1, 2.3], [159.2, 2.3], [165, -2.3], [166.1, -2.3]]); b.at('pot', 167.2, -2.3, 0, { kind: 'fizz' }); b.stack(174, 2.3, 0, ['clay', 'clay', 'boot']); b.opals(154, 176, 8, s => Math.sin(s * .4) * 1.6);
  [[183, -1], [186.5, 1], [190, -1], [193.5, 1], [197, 0]].forEach(([s, x], i) => { b.ground(s - 1.15, s + 1.15, x - 1.15, x + 1.15, i * .15, 'rock', 6); b.at('opal', s, x, i * .15 + .5); });
  b.ground(199.6, 256, -3, 3, 0, 'rock'); edge(200, 232, 2.8); b.at('pot', 202, 2.1, 0, { kind: 'bubble' }); b.at('clank', 205, 0, 0, { d: 1.7 });
  for (const [s, p] of [[208.4, 0], [212, .5], [215.6, 1]]) { b.solid(s - .6, s + .6, -3, -1.02, 0, 5).s0 = s - .6; b.solid(s - .6, s + .6, 1.02, 3, 0, 5); for (const x of [-2.05, 2.05]) b.mb(s).box(x - .98, 0, -s - .6, x + .98, 3.4, -s + .6, { c: rgb(0x8c7a90), t: T.PLATE, u: 1.2 }); b.at('stomper', s, 0, 0, { phase: p }); }
  b.opals(208, 217, 5, 0); b.pots('clay', [[219, -2], [219, 2], [220.2, -2], [220.2, 2]]); b.at('valve', 226);
  b.route = [[0, 0], [180, 0], [183, -1], [186.5, 1], [190, -1], [193.5, 1], [197, 0], [236, 0]];
  return b.build();
}

/* ------------------------------------------------ 3. Gobbler Gallop */
function farm() {
  const b = new Builder({ len: 250, seed: 31, start: [4, 0, 0], look: LOOKS.farm, gloop: -1.5, tune: 'farm', turns: [[0, 0], [30, 0], [70, 22], [110, -12], [150, -12], [190, 14], [250, 14]], hills: [[0, 0], [50, 1], [100, 0], [170, 0], [200, 1.5], [230, 1.5]] });
  b.cam[0] = { s: 0, phi: Math.PI, dist: 8.6, high: 4.7, ahead: 1.2 };
  const P = { col: 0xf0c45c, col2: 0xd8a040, tile: T.GRASS, foot: 0xa8713f, rough: .35, prof: [[0, -2], [.2, .1], [1.4, .3], [3, .7], [8, 1.2], [18, 2.2]] };
  const crop = (bk, far = 1) => { b.grow(bk, 5, .2, 1.3, Decor.wheat); b.grow(bk, 4, 1.3, 4, Decor.wheat); b.grow(bk, 2 * far, 4, 10, Decor.wheat); b.grow(bk, .09, 3, 8, Decor.scarecrow); b.grow(bk, .12, 4, 12, (m, x, y, z, r) => Decor.gum(m, x, y, z, r, { leaf: 0xc8a84a, low: 0x7a6430 })); b.grow(bk, .12, 2, 8, Decor.bale); b.grow(bk, .05, 7, 14, (m, x, y, z, r) => Decor.windmill(m, x, y, z, r)); };
  crop(b.bank(-50, 158, Object.assign({ w: 4, side: 'L' }, P))); crop(b.bank(-50, 152, Object.assign({ w: 4, side: 'R' }, P)));
  crop(b.bank(154, 274, Object.assign({ w: 5.4, side: 'L' }, P))); crop(b.bank(206, 274, Object.assign({ w: 4.4, side: 'R' }, P)));
  b.wall(-9, 156, -3.9, 3.9).wall(156, 205, -3.2, 3.2).wall(205, 300, -4.2, 4.2);
  const D = (a, e) => { b.ground(a, e, -3.9, 3.9, 0, 'dirt'); b.trim(a, e, [-3.6, 3.6], .8, (m, x, y, z, r) => Decor.tuft(m, x, y, z, r, 0xe0c060)); };
  D(-46, 31); D(33.6, 50); D(52.8, 71); D(74, 97); D(100, 120); D(123, 152);
  const bale = (s, x) => { b.solid(s - .75, s + .75, x - .85, x + .85, 0, 1.45); b.mb(s).push(x, 0, -s, Math.PI / 2); Decor.bale(b.mb(s), 0, 0, 0, () => 0); b.mb(s).pop(); };
  const hurdle = s => { b.solid(s - .18, s + .18, -3.9, 3.9, 0, .85); const m = b.mb(s); m.box(-3.9, .55, -s - .1, 3.9, .85, -s + .1, { c: rgb(0xf4ece0), t: T.PLANK, seg: 9 }); m.box(-3.9, .15, -s - .08, 3.9, .38, -s + .08, { c: rgb(0xe84a3a), t: T.PLANK, seg: 9 }); for (const x of [-3.7, -1.25, 1.25, 3.7]) m.box(x - .1, 0, -s - .14, x + .1, 1, -s + .14, { c: rgb(0x8a6040), t: T.PLANK }); };
  b.at('gobbler', 6, 0, 0, { to: 149.5 }); b.hint(0, 'run', 3);
  b.opals(9, 20, 6, 0); b.pots('clay', [[22, 0], [26, -2], [26, 2]]); b.arc(30.6, 34, 3);
  bale(38, -2); bale(43, 2); b.opals(36, 39, 3, 1.8).opals(42, 45, 3, -1.8); b.pots('clay', [[47, 0], [47, 1.1]]); b.arc(49.6, 53.2, 3);
  hurdle(58); b.arc(56.8, 59.4, 3, 0, .8, 1.1); bale(63.5, 0); b.pots('clay', [[63.5, 2.4]]); b.at('pot', 63.5, -2.4, 0, { kind: 'bubble' }); b.opals(66, 69, 3, 0); b.arc(70.6, 74.4, 3);
  b.at('bell', 77); b.at('toad', 84, 0, 0, { d: 2 }); b.pots('clay', [[88, -1.1], [88, 0], [88, 1.1]]); hurdle(92.5); b.arc(96.6, 100.4, 3);
  bale(104, -1.1); bale(104, -2.9); b.opals(102, 106, 4, 1.7); bale(109, 1.1); bale(109, 2.9); b.opals(107.5, 111, 3, -1.7); b.pots('clay', [[114, 0], [115.1, 0], [116.2, 0]]); b.arc(119.5, 123.5, 3);
  hurdle(128); hurdle(132.5); b.at('toad', 137, -1.4, 0, { d: 1.3 }); b.at('pot', 140, 2, 0, { kind: 'clay' }); b.opals(135, 148, 6, 1); b.arc(151.5, 156.6, 4, 0, .6, 1.8);
  /* Safe over the ditch: the camera swings round for the second half. */
  b.view(153, 180, 8.6, 4.7, 1.2).view(165, 90, 9.8, 3, 1.6);
  b.ground(156, 172, -2.2, 2.2, 0, 'dirt'); b.at('bell', 160); b.pots('clay', [[163, 0], [164.1, 0]]); b.stack(165.2, 0, 0, ['clay', 'clay']); b.at('magpie', 168.5, 0, 0, { axis: 's', d: 2 });
  b.ground(174.6, 177, -1.3, 1.3, .9, 'plank').ground(179.4, 181.8, -1.3, 1.3, 1.9, 'plank'); b.at('opal', 175.8, 0, 1.4).at('opal', 180.6, 0, 2.4);
  b.ground(184, 196, -1.6, 1.6, .6, 'dirt'); b.at('pot', 186, 0, .6, { kind: 'tyre' }); b.ground(188, 194, -1.3, 1.3, 4.2, 'plank', .3); b.pots('clay', [[189, 0, 4.2], [190.1, 0, 4.2], [191.2, 0, 4.2]]); b.at('pot', 192.6, 0, 4.2, { kind: 'boot' }); b.at('clank', 191, 0, .6, { axis: 's', d: 2.4 });
  b.at('plat', 198.6, 0, .4, { to: [203.4, 0, .9], per: 4, hs: 1.4, hx: 1.4 });
  b.ground(206, 272, -3.6, 3.6, .4, 'dirt'); b.view(203, 90, 9.8, 3, 1.6).view(215, 0, 7.4, 4.1, 2.6); b.at('bell', 210, 0, .4);
  b.at('burr', 216, 0, .4, { d: 2.6 }).at('burr', 220, 0, .4, { d: 2.6, phase: .7 }).at('burr', 224, 0, .4, { d: 2.6, phase: 1.4 }); b.opals(213, 227, 7, 0, .85); b.pots('clay', [[218, 2.5, .4], [222, -2.5, .4], [229, -2.3, .4], [229, -1.2, .4], [229, 1.2, .4], [229, 2.3, .4]]); b.at('pot', 229, 0, .4, { kind: 'fizz' }); b.at('toad', 233, 0, .4, { d: 1.8 }); b.at('valve', 240, 0, .4);
  b.trim(206, 250, [-3.3, 3.3], .8, (m, x, y, z, r) => Decor.tuft(m, x, y, z, r, 0xe0c060), .4);
  b.route = [[0, 0], [22, 0], [35, 0], [37, 1.6], [39.5, 1.6], [41, 0], [42, -1.6], [45, -1.6], [47, 0], [60, 0], [62, 1.5], [65, 1.5], [67, 0], [101, 0], [102.5, 1.5], [105.5, 1.5], [107.5, -1.5], [110.5, -1.5], [113, 0], [250, 0]];
  return b.build();
}

/* ------------------------------------------------ 4. Stormtop Silos */
function storm() {
  const b = new Builder({ len: 240, seed: 47, look: LOOKS.storm, kill: -11, tune: 'storm', turns: [[0, 0], [40, 0], [80, 30], [130, 30], [180, -18], [240, -18]], hills: [[0, 0], [60, 1], [120, 4], [180, 7], [240, 9]] });
  b.rain = true; b.gloop = undefined;
  const P = (a, e, x0, x1, y = 0) => { b.ground(a, e, x0, x1, y, 'metal'); const m = b.mb((a + e) / 2), n = Math.max(1, Math.round((e - a) / 9)); for (let i = 0; i < n; i++) { const s = lerp(a, e, (i + .5) / n); m.cyl((x0 + x1) / 2, y - 24, y - 1.5, -s, 1.1, .8, rgb(0x5a6488), { s: 8, t: T.CORRUGATED, us: 5, vs: 9, lo: rgb(0x1c1e40) }); } };
  for (let i = 0; i < 40; i++) { const s = b.r.range(-5, 246), side = s > 66 && s < 130 ? -1 : b.r() < .5 ? -1 : 1, x = side * b.r.range(8, 20), y = b.r.range(-10, -4), k = b.r(), m = b.mb(s); if (k < .5) Decor.tank(m, x, y, -s, b.r); else if (k < .8) Decor.pylon(m, x, y, -s, b.r.range(8, 13)); else Decor.windmill(m, x, y + 3, -s, b.r); m.cyl(x, y - 20, y + .1, -s, 1.6, 1.6, rgb(0x3a406a), { s: 7, t: T.CORRUGATED, us: 6, vs: 8, lo: rgb(0x16183a) }); }
  P(-12, 15, -2.8, 2.8); b.opals(6, 13, 4, 0); b.pots('clay', [[9, 2], [9, -2], [10.1, 2], [10.1, -2]]);
  for (const s of [1, 12]) { b.lamp(s, -2.9, 0, 7, .5); Decor.lantern(b.mb(s), -2.55, 0, -s); }
  P(18, 30, -2.5, 2.5); b.arc(14.6, 18.4, 3); b.at('spark', 24, 0, 0, { d: 2.5 }); b.hint(17, 'spark'); b.opals(20, 22, 2, 0).opals(26, 28.5, 2, 0);
  b.at('plat', 33.6, -2, 0, { to: [33.6, 2, 0], per: 3.8, hs: 1.5, hx: 1.3, model: 'metalRaft' }); b.at('opal', 33.6, 0, .6);
  P(37, 49, -2.5, 2.5); b.at('clank', 41, 0, 0, { d: 1.7 }); b.at('spark', 46, 0, 0, { d: 2.5, phase: 1 }); b.stack(43.5, 2, 0, ['clay', 'clay']); b.stack(43.5, -2, 0, ['bubble']);
  b.at('plat', 51.8, 0, 0, { to: [58.2, 0, .5], per: 4.6, hs: 1.5, hx: 1.4, model: 'metalRaft' }); b.arc(51.5, 58.5, 4, 0, .9, .9);
  P(61, 76, -2.4, 2.4, .5); b.at('bell', 64, 0, .5); b.pots('clay', [[68, -1.8, .5], [68, 1.8, .5]]); b.at('toad', 70, 0, .5, { d: 1.4 });
  /* Side-on along the gantry. */
  b.view(66, 0).view(77, 90, 9.8, 2.9, 1.6);
  P(78.6, 82, -1.4, 1.4, 1.2); b.at('opal', 80.3, 0, 1.7); b.at('plat', 84.8, 0, .6, { to: [84.8, 0, 4], per: 4, hs: 1.3, hx: 1.3, model: 'metalRaft' }); b.opals(84.8, 84.8, 1, 0, 3).opals(84.8, 84.8, 1, 0, 4.6);
  P(87.4, 97, -1.5, 1.5, 3.4); b.at('spark', 91, 0, 3.4, { d: 1.5 }); b.pots('clay', [[93.5, 0, 3.4], [94.6, 0, 3.4]]); b.at('pot', 95.8, 0, 3.4, { kind: 'wobble' });
  for (const s of [99, 101.8, 104.6]) b.at('crumble', s, 0, 3.4, { hs: 1, hx: 1.2 }); b.at('magpie', 101.8, 0, 3.6, { axis: 's', d: 2.6 }); b.opals(99, 104.6, 3, 0, 3.9);
  P(107, 113, -1.5, 1.5, 2.4); b.at('stomper', 110, 0, 2.4, { phase: .8 }); b.at('plat', 115.8, 0, 2.2, { to: [121.4, 0, 1], per: 4.2, hs: 1.4, hx: 1.3, model: 'metalRaft' });
  P(124, 142, -2, 2, .6); b.at('clank', 130, 0, .6, { axis: 's', d: 1.8 }); b.view(128, 90, 9.8, 2.9, 1.6).view(139, 0, 7.4, 4.1, 2.6); b.at('bell', 136, 0, .6); b.pots('clay', [[139.6, -1.4, .6], [139.6, 1.4, .6]]);
  [[145, -1.1, .9], [148.6, 1.1, 1.4], [152.2, -1.1, 1.9]].forEach(([s, x, y]) => { P(s - 1.2, s + 1.2, x - 1.2, x + 1.2, y); b.at('opal', s, x, y + .5); });
  P(154.6, 168, -2.5, 2.5, 2); b.at('spark', 159.6, 0, 2, { d: 2.5 }).at('spark', 163.6, 0, 2, { d: 2.5, phase: 1.25 }); b.stack(161.6, 2, 2, ['clay', 'clay']); b.stack(161.6, -2, 2, ['clay', 'clay']); b.at('pot', 166.4, 0, 2, { kind: 'tyre' }); b.opals(167.5, 167.5, 1, 0, 5).opals(168.6, 168.6, 1, 0, 6.3);
  P(169.6, 180, -2.4, 2.4, 5); b.at('toad', 174, 0, 5, { d: 1.6 }); b.pots('clay', [[177, -1.8, 5], [177, 1.8, 5]]); b.at('pot', 178.4, 0, 5, { kind: 'bubble' });
  for (let i = 0; i < 5; i++) b.at('crumble', 181.8 + i * 2.7, [0, .7, 0, -.7, 0][i], 5, { hs: 1, hx: 1.2 }); b.opals(184.5, 190, 3, 0, 5.5);
  P(194.6, 202, -2.4, 2.4, 5); b.at('bell', 196.5, 0, 5); b.at('plat', 205.4, -2.2, 5, { to: [205.4, 2.2, 5], per: 3.4, hs: 1.4, hx: 1.2, model: 'metalRaft' }); b.at('plat', 209.2, 2.2, 5, { to: [209.2, -2.2, 5], per: 3.4, hs: 1.4, hx: 1.2, model: 'metalRaft' }); b.at('opal', 205.4, 0, 5.6).at('opal', 209.2, 0, 5.6);
  P(212.2, 246, -2.8, 2.8, 5); b.at('spark', 216, 0, 5, { d: 2.8 }).at('spark', 219, 0, 5, { d: 2.8, phase: .6 }); b.at('clank', 223, 0, 5, { d: 1.8 }); b.pots('clay', [[226, -2, 5], [226, -.9, 5], [226, .9, 5], [226, 2, 5]]); b.at('pot', 221, 2.2, 5, { kind: 'boot' }); b.opals(214, 227, 5, 0, 5.45); b.at('valve', 233, 0, 5);
  b.route = [[0, 0], [142, 0], [145, -1.1], [148.6, 1.1], [152.2, -1.1], [156, 0], [240, 0]];
  return b.build();
}

/* ------------------------------------------------ 5. The Bin Baron */
function yard() {
  const b = new Builder({ len: 60, seed: 53, start: [3, 0, 0], look: LOOKS.yard, gloop: -1.6, tune: 'boss', turns: [[0, 0]], hills: [[0, 0]] });
  b.cam[0] = { s: 0, phi: 0, dist: 7.2, high: 5.4, ahead: 8.5 }; b.cam[1] = { s: 16, phi: 0, dist: 10.5, high: 5.8, ahead: 6 };
  b.ground(0, 16, -7, 7, 0, 'junk'); b.wall(-9, 80, -7, 7); b.ground(17.6, 22.4, -7.5, 7.5, 0, 'junk'); b.solid(15.7, 16, -7, 7, 0, 9);
  for (let x = -6.6; x <= 6.7; x += 2.2) b.mb(15.8).box(x - .8, 0, -15.95, x + .8, .35, -15.7, { c: [1, 1, 1], t: T.HAZARD, u: 1 });
  const r = b.r; for (let i = 0; i < 70; i++) { const s = r.range(-9, 44), side = s > 24 ? r.range(-22, 22) : (r() < .5 ? -1 : 1) * r.range(10, 22); Decor.junk(b.mb(s), side, -1.8, -s, r, r.range(1.8, s > 26 ? 6 : 4)); }
  for (let i = 0; i < 14; i++) { const s = r.range(0, 36), side = (r() < .5 ? -1 : 1) * r.range(9, 13); Decor.wreck(b.mb(s), side, -.9 + r() * 1.5, -s, r); }
  Decor.pylon(b.mb(30), -14, -1, -30, 12); Decor.pylon(b.mb(32), 15, -1, -32, 14);
  for (const [s, x] of [[2, -6.3], [2, 6.3], [13.5, -6.3], [13.5, 6.3]]) { b.lamp(s, x, 0, 6, .5); Decor.lantern(b.mb(s), x, 0, -s); }
  b.at('baron', 20, 0, 0, { always: 1 }); b.pots('clay', [[2, -4], [2, 4], [3.2, -5], [3.2, 5]]); b.at('pot', 2, 0, 0, { kind: 'bubble' }); b.hint(1, 'baron', 4);
  b.route = [[0, 0], [60, 0]];
  return b.build();
}
