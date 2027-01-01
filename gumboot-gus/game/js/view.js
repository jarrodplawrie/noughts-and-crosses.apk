'use strict';
/* Everything you see during play: the camera, Gus's animation, sparks and splashes, and the order things are drawn in. */

const View = (() => {
  let w = null, sheet = null, sheetMat = null, chunks = [], cam = null, pose = null, parts = [], t = 0, shake = 0, clean = 0, flash = 0, nextFlash = 4, look = null, spare = {}, mode = 'play', boots = false;
  const Q = {};

  function load(world) {
    for (const c of chunks) R.free(c.m); if (sheet) R.free(sheet);
    w = world; chunks = w.L.chunks.map(m => ({ m: R.mesh(m), lo: m.lo, hi: m.hi })); w.L.chunks.length = 0;
    sheet = w.L.sheet ? R.mesh(w.L.sheet) : null; w.L.sheet = null; look = Object.assign({}, w.L.look); parts = []; clean = 0; cam = null; pose = Object.assign({}, Models.REST); flash = 0; mode = 'play';
  }

  /* ---------- Particles, kept in world space ---------- */
  function emit(s, x, y, o) { if (parts.length > 700) return; const p = w.path.at(s, x, y, Q); parts.push(Object.assign({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, g: 0, life: .6, age: 0, size: .2, end: 0, col: [1, 1, 1], tile: T.GLOW, add: false, rot: 0, vr: 0 }, o)); }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const burst = (n, s, x, y, f) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rnd(.5, 1); emit(s, x, y, Object.assign({ vx: Math.cos(a) * v, vz: Math.sin(a) * v }, f(a, v))); } };
  const scale = (o, k) => { o.vx *= k; o.vz *= k; return o; };
  const FX = {
    puff: (s, x, y) => burst(9, s, x, y, (a, v) => ({ vx: Math.cos(a) * v * 2.4, vz: Math.sin(a) * v * 2.4, vy: rnd(.5, 2), life: rnd(.35, .6), size: rnd(.25, .45), tile: T.PUFF, col: [1, .97, .92], vr: rnd(-3, 3) })),
    step: (s, x, y) => burst(4, s, x, y + .1, (a, v) => ({ vx: Math.cos(a) * v * 1.7, vz: Math.sin(a) * v * 1.7, vy: rnd(.2, .9), life: .32, size: rnd(.12, .22), tile: T.PUFF, col: [.95, .88, .78] })),
    dust: (s, x, y) => burst(14, s, x, y, (a, v) => ({ vx: Math.cos(a) * v * 5, vz: Math.sin(a) * v * 5, vy: rnd(.3, 1.4), life: rnd(.35, .6), size: rnd(.25, .5), tile: T.PUFF, col: [.8, .74, .84] })),
    star: (s, x, y) => { burst(9, s, x, y, (a, v) => ({ vx: Math.cos(a) * v * 5, vz: Math.sin(a) * v * 5, vy: rnd(1, 6), g: 9, life: rnd(.35, .6), size: rnd(.16, .34), tile: T.STAR, add: true, col: [1, .9, .4], vr: rnd(-8, 8) })); emit(s, x, y, { life: .2, size: .9, end: 1.6, tile: T.RING, add: true, col: [1, .95, .7] }); },
    glint: (s, x, y) => { for (let i = 0; i < 4; i++) emit(s, x, y, { vx: rnd(-1.5, 1.5), vz: rnd(-1.5, 1.5), vy: rnd(.5, 2.6), life: .4, size: rnd(.12, .24), tile: T.STAR, add: true, col: [[.5, 1, .9], [1, .7, .9], [.8, .8, 1]][i % 3], vr: 5 }); emit(s, x, y, { life: .22, size: .55, tile: T.GLOW, add: true, col: [.7, 1, .95] }); },
    smash: (s, x, y, o) => { const c = rgb(o.c || 0xd9743a); burst(15, s, x, y, (a, v) => ({ vx: Math.cos(a) * v * 5, vz: Math.sin(a) * v * 5, vy: rnd(2, 7), g: 20, life: rnd(.5, .8), size: rnd(.1, .25), tile: T.SHARD, col: [c[0] * rnd(.7, 1.15), c[1] * rnd(.7, 1.15), c[2] * rnd(.7, 1.15)], rot: a, vr: rnd(-12, 12) })); FX.step(s, x, y); },
    bubbles: (s, x, y) => { emit(s, x, y - .1, { life: .28, size: .75, end: 1.25, tile: T.BUBBLE, add: true, col: [.6, .95, 1] }); burst(7, s, x, y, (a, v) => ({ vx: Math.cos(a) * v * 2.5, vz: Math.sin(a) * v * 2.5, vy: rnd(-1, 1.6), g: -2, life: rnd(.4, .7), size: rnd(.08, .18), tile: T.BUBBLE, add: true, col: [.7, .95, 1] })); },
    pop: (s, x, y) => { FX.bubbles(s, x, y); emit(s, x, y, { life: .25, size: 1, end: 2, tile: T.RING, add: true, col: [.6, .9, 1] }); },
    splat: (s, x, y) => { const c = look.gloop; burst(20, s, x, y, (a, v) => ({ vx: Math.cos(a) * v * 3, vz: Math.sin(a) * v * 3, vy: rnd(3, 9), g: 20, life: rnd(.5, .9), size: rnd(.12, .34), tile: T.SPLAT, col: [c[0] * .9, c[1] * .9, c[2] * .9] })); },
    boom: (s, x, y) => { emit(s, x, y, { life: .3, size: 1.2, end: 3.4, tile: T.GLOW, add: true, col: [1, .75, .35] }); emit(s, x, y, { life: .35, size: .8, end: 3.2, tile: T.RING, add: true, col: [1, .8, .5] }); burst(16, s, x, y, (a, v) => ({ vx: Math.cos(a) * v * 5, vz: Math.sin(a) * v * 5, vy: rnd(0, 5), life: rnd(.4, .8), size: rnd(.35, .8), tile: T.PUFF, col: Math.random() < .5 ? [1, .6, .25] : [.5, .44, .5], vr: rnd(-3, 3) })); },
    steam: (s, x, y, o) => { const k = o && o.k || 1; for (let i = 0; i < (k < 1 ? 1 : 2); i++) emit(s, x, y, { vx: rnd(-.35, .35), vz: rnd(-.35, .35), vy: rnd(4.5, 7) * k, life: rnd(.3, .42), size: .2, end: .6 * k, tile: T.PUFF, col: (c => [c, c * .98, c * .97])(rnd(.66, 1)), rot: rnd(0, 6), vr: rnd(-3, 3) }); },
    spray: (s, x, y, o) => { const h = o.up; emit(s + rnd(-.4, .4), x + rnd(-.4, .4), y + (Math.random() < .5 ? h - .5 : 0), { vx: rnd(-1.6, 1.6), vz: rnd(-1.6, 1.6), vy: rnd(2, 4.5), g: 14, life: rnd(.35, .6), size: rnd(.1, .22), tile: T.BUBBLE, add: true, col: [.7, .95, 1] }); },
    draught: (s, x, y, o) => emit(s + rnd(-.7, .7), x + rnd(-.7, .7), y + rnd(0, o.up * .5), { vy: rnd(5, 8), life: .5, size: rnd(.05, .1), sy: .3, tile: T.GLOW, add: true, col: [.7, .9, 1] }),
    suck: (s, x, y) => { const a = w.path.at(s, x, y, {}), b = w.path.at(w.boss.s - 1, w.boss.x, 1.2, {}), T0 = .55; emit(s, x, y, { vx: (b.x - a.x) / T0, vy: (b.y - a.y) / T0, vz: (b.z - a.z) / T0, life: T0, size: rnd(.1, .22), end: .05, tile: Math.random() < .4 ? T.SHARD : T.PUFF, col: [.95, .88, .8], vr: 9 }); },
    chaff: (s, x, y) => burst(3, s, x, y, (a, v) => ({ vx: Math.cos(a) * 2, vz: Math.sin(a) * 2, vy: rnd(4, 8), g: 12, life: .9, size: rnd(.08, .2), tile: T.SHARD, col: [1, .85, .4], vr: 9 })),
  };
  /* Weather and atmosphere around the camera. */
  function air(dt) {
    if (!cam || look.back === undefined) return; const k = look.back, p = w.player;
    const near = (o, sp = 12) => emit(p.s + rnd(-4, 26) * (w.camAt(p.s).phi > 2 ? -.5 : 1), p.x * .5 + rnd(-sp, sp), rnd(-1, 7), o);
    if (k === 'creek' && Math.random() < dt * 9) near({ vx: rnd(-.5, .5), vy: rnd(-.4, .3), vz: rnd(-.5, .5), life: 3, size: rnd(.05, .09), tile: T.GLOW, add: true, col: [1, 1, .6], fade: 1 });
    if (k === 'mine' && Math.random() < dt * 8) near({ vy: .25, life: 3, size: rnd(.04, .09), tile: T.STAR, add: true, col: [[.3, .9, .8], [.9, .5, .7], [.5, .6, 1]][Math.random() * 3 | 0], vr: 1, fade: 1 }, 6);
    if (k === 'farm' && Math.random() < dt * 12) near({ vx: rnd(-2.5, -1), vy: rnd(-.5, .4), life: 2.5, size: rnd(.04, .1), tile: T.SHARD, col: [1, .86, .45], vr: 5 });
    if (k === 'yard' && Math.random() < dt * 10) near({ vx: rnd(-.6, .6), vy: rnd(.6, 1.8), life: 2.6, size: rnd(.04, .08), tile: T.GLOW, add: true, col: [1, .55, .2], fade: 1 });
    if ((k === 'beach' || k === 'cove') && Math.random() < dt * 9) near({ vx: rnd(.4, 1.4), vy: rnd(-.1, .5), life: 2.6, size: rnd(.04, .08), tile: T.GLOW, add: true, col: k === 'cove' ? [1, .8, .5] : [.9, 1, 1], fade: 1 });
    if (k === 'snow') for (let i = 0; i < 2; i++) if (Math.random() < dt * 26) emit(p.s + rnd(-3, 22) * (w.camAt(p.s).phi > 2 ? -.5 : 1), p.x * .5 + rnd(-11, 11), p.groundY + rnd(3, 8), { vx: rnd(-1.4, -.3), vy: rnd(-2.2, -1.3), life: 3.2, size: rnd(.04, .09), end: .04, tile: T.GLOW, col: [1, 1, 1], add: true, fade: 1 });
    if (k === 'desert' && Math.random() < dt * 9) near({ vx: rnd(-3.5, -1.5), vy: rnd(-.1, .5), life: 2, size: rnd(.1, .3), tile: T.PUFF, col: [.95, .6, .38], fade: 1 });
    if (k === 'canopy' && Math.random() < dt * 10) near(Math.random() < .5 ? { vx: rnd(-.7, .7), vy: rnd(-1, -.5), vz: rnd(-.5, .5), life: 3.4, size: rnd(.06, .12), tile: T.SHARD, col: [[.5, .8, .3], [.9, .7, .3], [.3, .7, .5]][Math.random() * 3 | 0], vr: 3 } : { vy: rnd(-.2, .3), life: 3, size: rnd(.05, .1), tile: T.GLOW, add: true, col: [.7, 1, .5], fade: 1 });
    if (k === 'drains' && Math.random() < dt * 9) near({ vy: -9, life: .7, size: .03, sy: .16, tile: T.GLOW, add: true, col: [.5, .9, .7] }, 4);
    if ((k === 'works' || k === 'throne') && Math.random() < dt * 12) near({ vx: rnd(-.6, .6), vy: rnd(.8, 2.2), life: 2.4, size: rnd(.04, .09), tile: T.GLOW, add: true, col: k === 'works' ? [1, .5, .15] : [.6, 1, .4], fade: 1 });
    if (k === 'tip' && Math.random() < dt * 9) near({ vx: rnd(-2.4, -.8), vy: rnd(-.6, .6), life: 2.6, size: rnd(.06, .13), tile: T.SHARD, col: [[.9, .9, .95], [.9, .7, .5], [.6, .8, .9]][Math.random() * 3 | 0], vr: 5 });
    if (k === 'sky' && Math.random() < dt * 7) near({ vx: rnd(-3, -1.5), life: 2.6, size: rnd(.15, .4), tile: T.PUFF, col: [1, 1, 1], fade: 1 });
    if (w.L.rain) for (let i = 0; i < 4; i++) { const q = w.path.at(p.s, p.x, 0, Q); parts.length < 420 && parts.push({ x: q.x + rnd(-15, 15), y: q.y + rnd(5, 13), z: q.z + rnd(-20, 11), vx: -3, vy: -27, vz: 0, g: 0, life: .42, age: 0, size: .018, sy: .5, end: .018, col: [.5, .58, .8], tile: T.WHITE, add: true, rot: -.1, vr: 0 }); }
    if (w.L.rain) { nextFlash -= dt; if (nextFlash < 0) { flash = 1; nextFlash = rnd(5, 12); Sound.sfx('boom', { v: .35, p: .5 }); } flash = Math.max(0, flash - dt * 3.2); look.flash = flash * (Math.sin(t * 60) > -.3 ? 1 : .2); }
  }

  /* ---------- Camera ---------- */
  function moveCam(dt) {
    const p = w.player, c = w.camAt(p.s); let phi = c.phi, dist = c.dist, high = c.high, ahead = c.ahead, tx = p.x * (Math.abs(Math.sin(phi)) > .7 ? .3 : .62), ts = p.s, ly = 1.05;
    if (!cam) cam = { s: p.s, x: tx, y: p.groundY, phi, dist, high, ahead, ly };
    if (mode === 'title') { phi = Math.PI + .5 + Math.sin(t * .3) * .12; dist = 3.7; high = 1.2; ahead = 0; ly = .95; tx = p.x + (spare.side || 0); }
    else if (w.won && p.state === 'win') { phi = Math.PI * .6; dist = 4; high = 1.9; ahead = -.3; ly = .9; tx = p.x; }
    const snap = cam.snap === undefined; cam.snap = 1; const D = (a, b, k) => snap ? b : damp(a, b, k, dt), slow = w.won ? 2 : 9;
    let gy = p.ground || p.y < cam.y ? p.y : p.groundY; if (p.y > cam.y + 2.6) gy = p.y - 2.2; if (p.state === 'dead') gy = cam.y;
    cam.s = D(cam.s, ts, 14); cam.x = D(cam.x, tx, 6); cam.y = D(cam.y, gy, 5); cam.phi = D(cam.phi, phi, slow); cam.dist = D(cam.dist, dist, slow * .6); cam.high = D(cam.high, high, slow * .6); cam.ahead = D(cam.ahead, ahead, 5); cam.ly = D(cam.ly, ly, 5);
    shake = Math.max(0, shake - dt * 1.4); const q = shake * shake * .9, n = Math.sin(cam.phi), o = Math.cos(cam.phi);
    const e = w.path.at(cam.s - o * cam.dist, cam.x + n * cam.dist, cam.y + cam.high, {}), g = w.path.at(cam.s + o * cam.ahead + n * (mode === 'title' || w.won ? 0 : 1.3), cam.x * (1 - Math.abs(n) * .4), cam.y + cam.ly, {});
    return { x: e.x + rnd(-q, q), y: e.y + rnd(-q, q), z: e.z + rnd(-q, q), tx: g.x, ty: g.y + rnd(-q, q) * .5, tz: g.z, fov: mode === 'title' ? .72 : .9 };
  }

  /* ---------- Gus ---------- */
  function animate(dt) {
    const p = w.player, q = Object.assign({}, Models.REST), sp = Math.hypot(p.vs, p.vx), run = clamp(sp / RUN, 0, 1); let k = 14;
    if (p.state === 'win') {
      const b = t * 7.4, up = Math.abs(Math.sin(b)); q.y = up * .22; q.alz = 2.5 + Math.sin(b) * .3; q.arz = 2.5 - Math.sin(b) * .3; q.ll = Math.sin(b) > 0 ? -.9 : 0; q.lr = Math.sin(b) > 0 ? 0 : -.9; q.hz = Math.sin(b) * .18; q.jaw = .55; q.tx = .6 + Math.sin(b * 2) * .4; q.roll = Math.sin(b) * .1; q.hx = -.12;
    } else if (p.ride && p.state === 'play') {
      /* In the saddle: knees up, one hand for the reins and one for his balance. */
      const a = p.ride.run * 1.05; q.ll = q.lr = -1.3; q.alx = -1.25; q.alz = .5; q.arz = p.ground ? .7 : 2.2; q.arx = p.ground ? -1.1 : 0; q.lean = p.ground ? .18 : -.2; q.tx = .5 + Math.abs(Math.sin(a)) * .5; q.hx = -.1; q.jaw = p.ground ? .15 : .55; q.y = 1.33 + (p.ground ? Math.abs(Math.sin(a)) * .17 : 0); k = 24;
    } else if (!p.ground && p.state === 'play') {
      if (p.vy > 2) { q.ll = -.95; q.lr = .5; q.alz = 2.1; q.arz = 1.5; q.lean = .12; q.sy = 1.08; q.sx = .95; q.tx = -.3; q.hx = -.15; }
      else { q.ll = .35; q.lr = -.45; q.alz = 1.9 + Math.sin(t * 24) * .4; q.arz = 1.9 - Math.sin(t * 24) * .4; q.lean = -.08; q.tx = .9; q.jaw = .5; q.hx = .2; }
    } else if (run > .08) {
      const a = p.run * 1.45, s = Math.sin(a); q.ll = -s * 1.15 * run; q.lr = s * 1.15 * run; q.lly = Math.max(0, Math.cos(a)) * .1 * run; q.lry = Math.max(0, -Math.cos(a)) * .1 * run; q.y = Math.abs(Math.cos(a)) * .09 * run; q.alx = s * 1.25 * run; q.arx = -s * 1.25 * run; q.alz = q.arz = .35 + .25 * run; q.lean = .3 * run; q.twist = s * .16 * run; q.roll = Math.cos(a) * .05 * run; q.hx = -.18 * run; q.tx = .45 + Math.abs(s) * .25; q.ty = s * .3; q.jaw = .18; k = 30;
    } else {
      const b = Math.sin(t * 2.6); q.sy = 1 + b * .018; q.hx = b * .03; q.ty = Math.sin(t * 1.7) * .25; q.alz = q.arz = .3 + b * .04; q.jaw = .06;
      if (p.idle > 2.4) { const c = (p.idle - 2.4) % 9; if (c < 4) { q.lr = -.28 - Math.max(0, Math.sin(t * 13)) * .3; q.arz = 1; q.arx = -.9; q.alz = 1; q.alx = -.9; q.hz = .12; q.hy = -.2; } else if (c < 6.5) { q.hy = Math.sin(c * 2.6) * .9; } else { q.alz = 2.7; q.arz = 2.5; q.jaw = .75 * Math.sin(clamp((c - 6.5) / 2, 0, 1) * Math.PI); q.hx = -.3; q.lean = -.15; } }
    }
    if (mode === 'title') { const b = t * 5.2; q.hz = Math.sin(b * .5) * .12; q.y = Math.abs(Math.sin(b * .5)) * .05; q.lr = -.15 - Math.max(0, Math.sin(b)) * .4; q.alz = 1.15; q.alx = -.75; q.arz = 2.3 + Math.sin(b) * .25; q.arx = 0; q.jaw = .25 + Math.sin(b * .5) * .12; q.ty = Math.sin(b * .5) * .5; q.hy = Math.sin(t * .8) * .3; }
    if (p.land > 0) { q.sy *= 1 - p.land * .24; q.sx *= 1 + p.land * .2; }
    for (const n in q) pose[n] = damp(pose[n], q[n], n === 'sy' || n === 'sx' ? 24 : k, dt);
  }
  function drawGus() {
    const p = w.player, at = w.path.at(p.s, p.x, p.y, {}), ry = Math.PI - at.h - p.face; let root = M4.trs(at.x, at.y, at.z, ry), tint = null, emis = null; const d = p.st;
    if (p.state === 'dead') {
      if (p.how === 'gloop') { const g = w.path.at(p.s, p.x, w.L.gloop, {}), b = Math.sin(t * 3) * .07, rise = smooth((d - .35) * 2.2); if (d < .3) Models.gus(root, pose, t); else for (const s of [-1, 1]) R.draw(Models.get(boots || 'gusLeg'), M4.mul(M4.trs(g.x, g.y - .45 + rise * .5 + b * s, g.z, ry, 0, Math.PI + s * .22 + b), M4.trs(s * .17, 0, 0, 0, Math.sin(t * 9 + s) * .15))); if (Math.random() < .2) emit(p.s, p.x + rnd(-.4, .4), w.L.gloop, { vy: 1, life: .5, size: .13, tile: T.BUBBLE, add: true, col: [.7, 1, .4] }); return; }
      if (p.how === 'flat') root = M4.mul(root, M4.trs(0, .02, 0, 0, 0, 0, 1.45, .07, 1.45));
      if (p.how === 'bump') root = M4.mul(root, M4.trs(0, .5, 0, d * 9 * Math.max(0, 1 - d), -Math.min(1.5, d * 5), 0)), root = M4.mul(root, M4.trs(0, -.5, 0));
      if (p.how === 'fall') root = M4.mul(root, M4.trs(0, .7, 0, 0, d * 6, d * 2)), root = M4.mul(root, M4.trs(0, -.7, 0));
      if (p.how === 'zap') { const z = Math.sin(d * 55) > 0; if (d < .75) { tint = z ? [.05, .05, .08, 1] : [2, 2, 2, 1]; emis = z ? null : [.6, .8, 1]; root = M4.mul(root, M4.trs(rnd(-.06, .06), 0, rnd(-.06, .06))); } else { tint = [.22, .2, .22, 1]; if (Math.random() < .3) emit(p.s, p.x, p.y + 1.2, { vy: 1.4, life: .7, size: .16, end: .4, tile: T.PUFF, col: [.35, .33, .36] }); } }
    } else {
      if (p.safe > 0 && Math.sin(t * 38) > .35) return shadow(p);
      if (p.hopT > 0 && p.state === 'play' && !p.ride) { root = M4.mul(root, M4.trs(0, .75, 0, 0, smooth(1 - p.hopT / .45) * TAU)); root = M4.mul(root, M4.trs(0, -.75, 0)); }
      if (p.whackT > 0) { const k = smooth(1 - p.whackT / .42), a = k * TAU; root = M4.mul(root, M4.trs(0, 0, 0, a)); pose.tx = .1; pose.alz = pose.arz = 1.5; pose.jaw = .5; R.glass(Models.get('whackArc'), M4.trs(at.x, at.y + .5, at.z, ry + a + Math.PI), [1, 1, 1, clamp(p.whackT * 5, 0, 1)], true); }
    }
    const g = Models.gus; g(root, pose, t, tint, emis); shadow(p);
    if (p.shield > 0) for (let i = 0; i < p.shield; i++) { const s = (p.ride ? 1.5 : .98) + i * .16 + Math.sin(t * 4 + i) * .03; R.glass(Models.get('bubble'), M4.trs(at.x, at.y + (p.ride ? 1.35 : .75), at.z, Math.PI - at.h - cam.phi, 0, t * .6 + i, s, s * (1 + Math.sin(t * 5) * .03), s), [1, 1, 1, .5], true); }
  }
  function shadow(p) { const g = w.groundAt(p.s, p.x, p.y + .3), q = w.path.at(p.s, p.x, g, {}); if (g > -50 && (w.L.gloop === undefined || g > w.L.gloop + .01)) R.shadow(q.x, q.y, q.z, .52, .62); }

  /* ---------- One picture ---------- */
  function frame(dt, opt, fade) {
    t += dt; animate(dt); const c = moveCam(dt), p = w.player; air(dt);
    if (w.won && look.clean) { clean = Math.min(1, clean + dt * .55); if (w.won > .3 && w.won < 3 && Math.random() < .5) emit(p.s + rnd(-4, 9), rnd(-5, 5), 0, { vy: rnd(3, 7), g: 9, life: 1, size: rnd(.15, .3), tile: T.STAR, add: true, col: [[.5, .9, 1], [1, .9, .5], [1, .6, .8]][Math.random() * 3 | 0], vr: 4 }); }
    R.begin(c, look, t, opt); const s = cam.s, back = Math.cos(cam.phi);
    const lo = s - (back > .3 ? 14 : 62 - Math.abs(Math.sin(cam.phi)) * 22), hi = s + (back < -.3 ? 16 : 92 - Math.abs(Math.sin(cam.phi)) * 50);
    for (const k of chunks) if (k.hi > lo && k.lo < hi) R.draw(k.m);
    if (sheet) { const a = look.gloop, b = look.clean; R.draw(sheet, null, [lerp(a[0], b[0], clean), lerp(a[1], b[1], clean), lerp(a[2], b[2], clean), 1], look.back === 'mine' ? [.5, .5, .45] : null, .07, [Math.sin(t * .2) * .6, t * .05]); }
    for (const e of w.ents) if (!e.gone && e.s > lo && e.s < hi + 4) e.draw();
    drawGus(); R.flushShadows();
    for (let i = parts.length - 1; i >= 0; i--) { const o = parts[i]; o.age += dt; if (o.age > o.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } o.vy -= o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rot += o.vr * dt; const k = o.age / o.life, z = o.sy ? o.size : o.fade ? o.size * Math.sin(k * Math.PI) : lerp(o.size, o.end, k), c2 = o.add && !o.fade ? [o.col[0] * (1 - k), o.col[1] * (1 - k), o.col[2] * (1 - k)] : o.col; R.sprite(o.x, o.y, o.z, z, c2, o.tile, o.add, o.rot, o.sy || z); }
    R.end(fade);
  }
  return { load, frame, fx(n, s, x, y, o) { if (FX[n] && w) FX[n](s, x, y, o); }, shake(k) { shake = Math.min(1, Math.max(shake, k)); }, cut() { cam = null; }, title(side) { mode = 'title'; spare.side = side; }, play() { mode = 'play'; }, get boots() { return boots; }, set boots(v) { boots = v; }, get cam() { return cam; } };
})();
