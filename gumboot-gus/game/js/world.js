'use strict';
/* The rules of the game: Gus, everything he can touch, and the world that runs them.
   Play happens in flat space: s runs along the level, x across it (right is +), y up.
   No drawing in here beyond each thing's own draw(), which the tests never call. */

const RUN = 8, JUMP = 11.6, HOP = 10, GRAV = 29, FALL = 36, PR = .34, PH = 1.35;
const P0 = {};

/* ---------- Things in the level ---------- */
class Ent {
  constructor(w, d) { this.w = w; this.d = d; this.s = d.s; this.x = d.x || 0; this.y = d.y || 0; this.t = d.phase || 0; this.r = .5; this.h = 1; this.gone = false; this.spin = 0; }
  update() {}
  draw() {}
  touch() {}        // Gus is overlapping this
  whack() {}        // Gus's tail has hit this
  /** Model matrix at this thing's place, turned to face `a` (0 is along the level). */
  mat(a = 0, o = {}) { const p = this.w.path.at(this.s + (o.s || 0), this.x + (o.x || 0), this.y + (o.y || 0), P0); return M4.trs(p.x, p.y, p.z, Math.PI - p.h - a, o.rx || 0, o.rz || 0, o.sx || o.sc || 1, o.sy || o.sc || 1, o.sz || o.sc || 1); }
  shade(r, a) { const g = this.w.groundAt(this.s, this.x, this.y + .5); if (g > -50) { const p = this.w.path.at(this.s, this.x, g, P0); R.shadow(p.x, p.y, p.z, r * clamp(1.2 - (this.y - g) * .12, .4, 1), a); } }
}

class Opal extends Ent {
  constructor(w, d) { super(w, d); this.r = .55; this.by = this.y; this.t = d.s * .4 + this.x; if (d.pop) { this.v = d.pop; this.life = 0; } }
  update(dt, p) {
    this.t += dt;
    if (this.v) {          // thrown out of a pot: arcs up, then flies to Gus
      this.life += dt;
      if (this.life < .38) { this.s += this.v[0] * dt; this.x += this.v[1] * dt; this.y += this.v[2] * dt; this.v[2] -= 22 * dt; }
      else { const k = 1 - Math.exp(-(6 + this.life * 16) * dt); this.s = lerp(this.s, p.s, k); this.x = lerp(this.x, p.x, k); this.y = lerp(this.y, p.y + .6, k); }
      if (this.life > .4 && Math.hypot(this.s - p.s, this.x - p.x, this.y - p.y - .6) < .75) this.take();
    } else this.y = this.by + Math.sin(this.t * 3) * .07;
  }
  take() { if (this.gone) return; this.gone = true; this.w.mark(this.d); this.w.opal(this); }
  touch() { if (!this.v) this.take(); }
  draw() { const m = this.mat(this.t * 2.6, { sc: 1.15 }), k = .06 + .14 * Math.sin(this.t * 5); R.draw(Models.get('opal'), m, null, [k, k, k]); if (!this.v) this.shade(.32, .35); if (Math.sin(this.t * 2.1 + this.s * 9) > .96) { const p = this.w.path.at(this.s, this.x, this.y + .45, P0); R.sprite(p.x, p.y, p.z, .3, [1, 1, 1], T.STAR, true, this.t); } }
}

const POT_MODEL = { clay: 'clay', wobble: 'wobble', bubble: 'bubblePot', boot: 'bootPot', fizz: 'fizz', drum: 'drum', tyre: 'tyre' };
const POT_COLOUR = { clay: 0xd9743a, wobble: 0xe0a030, bubble: 0x3f9be0, boot: 0x58c06a, fizz: 0xe8323c };
class Pot extends Ent {
  constructor(w, d) {
    super(w, d); this.kind = d.kind; this.r = .55; this.h = this.kind === 'tyre' ? .5 : .92; this.vy = 0; this.wob = 0; this.hits = 0; this.fuse = 0; this.fly = null;
    this.solid = { s0: 0, s1: 0, x0: 0, x1: 0, y0: 0, y1: 0, ent: this }; this.place();
  }
  get counts() { return this.kind !== 'drum' && this.kind !== 'tyre'; }
  place() { const b = this.solid, q = this.kind === 'tyre' ? .62 : .46; b.s0 = this.s - q; b.s1 = this.s + q; b.x0 = this.x - q; b.x1 = this.x + q; b.y0 = this.y; b.y1 = this.y + this.h; }
  update(dt, p) {
    this.t += dt; this.wob = Math.max(0, this.wob - dt * 3);
    if (this.fly) {
      const f = this.fly; f.t += dt;
      if (f.home) { const k = clamp(f.t / .7, 0, 1), b = f.home; this.s = lerp(f.s, b.s, k); this.x = lerp(f.x, b.x, k); this.y = lerp(f.y, 2.8, k) + Math.sin(k * Math.PI) * 2.2; if (k >= 1) { this.gone = true; this.w.boom(this.s, this.x, this.y, 0); b.hurt(); } return; }
      this.s += f.vs * dt; this.x += f.vx * dt; this.y += Math.cos(f.t * 9) * dt;
      let hit = f.t > .75; for (const e of this.w.ents) if (e !== this && !e.gone && (e.foe || (e instanceof Pot && !e.fly)) && Math.abs(e.s - this.s) < 1 && Math.abs(e.x - this.x) < 1 && Math.abs(e.y - this.y) < 1.4) hit = true;
      if (hit) this.blow(); return;
    }
    if (this.fuse > 0) { const o = this.fuse; this.fuse -= dt; if ((o * 4 | 0) !== (this.fuse * 4 | 0)) this.w.sfx('tick', { p: 1.6 - this.fuse * .4 }); if (this.fuse <= 0) return this.blow(); }
    /* Stacked pots drop when the one below goes. */
    const g = this.d.float ? this.y : this.w.groundAt(this.s, this.x, this.y + .1, this);
    if (this.y > g + .002) { this.vy -= 30 * dt; this.y = Math.max(g, this.y + this.vy * dt); if (this.y === g) this.vy = 0; }
    this.place();
  }
  /** Gus landed on top. */
  stomp(p) {
    if (this.kind === 'tyre') { p.bounce(17.5); this.wob = 1; this.w.sfx('boing'); return; }
    if (this.kind === 'drum') { p.vy = 0; return 'land'; }
    p.bounce(p.held ? 12.4 : 8.6);
    if (this.kind === 'fizz') { if (!this.fuse) this.fuse = 1.5; this.wob = 1; this.w.sfx('boing', { p: 1.4 }); return; }
    this.smash(p, true);
  }
  whack(p) {
    if (this.kind === 'tyre') return;
    if (this.kind === 'drum') { this.wob = 1; this.w.sfx('clang'); return; }
    if (this.kind === 'fizz') {
      if (this.fly) return;
      const b = this.w.boss; this.w.sfx('fizz'); this.w.mark(this.d, true); p.safe = Math.max(p.safe, .9);
      if (b && !b.beaten) { this.fly = { t: 0, s: this.s, x: this.x, y: this.y, home: b }; this.solid.y1 = -99; return; }
      this.fly = { t: 0, vs: Math.cos(p.face) * 17, vx: Math.sin(p.face) * 17 }; this.solid.y1 = this.solid.y0 = -99; return;
    }
    this.smash(p, false);
  }
  smash(p, soft) {
    if (this.gone) return;
    if (this.kind === 'wobble' && soft && this.hits < 5) { this.hits++; this.wob = 1; this.pay(1); this.w.sfx('pling', { p: 1 + this.hits * .1 }); if (this.hits < 5) return; }
    this.gone = true; this.w.broke(this);
    if (this.kind === 'bubble') this.w.shield();
    else if (this.kind === 'boot') this.w.life(this);
    else if (this.kind === 'wobble') { if (!this.hits) this.pay(3); }
    else if (this.kind === 'clay') this.pay(this.d.n || 2 + ((this.s * 7 + this.x * 3) & 1));
  }
  pay(n) { for (let i = 0; i < n; i++) { const a = i * 2.4 + this.s; this.w.add(new Opal(this.w, { s: this.s, x: this.x, y: this.y + .5, pop: [Math.cos(a) * 2, Math.sin(a) * 2, 6 + i * .7], loot: true })); } }
  blow() { if (this.gone) return; this.gone = true; this.w.broke(this, true); this.w.boom(this.s, this.x, this.y + .4, 2.1); }
  draw() {
    const hot = this.fuse > 0, k = hot ? .5 + .5 * Math.sin(this.fuse * 30) : 0, w = Math.sin(this.t * 40) * this.wob * .09 + (hot ? Math.sin(this.t * 60) * .07 : 0), sq = 1 - this.wob * .2;
    const o = this.fly ? { rx: this.fly.t * 14, y: .4 } : { rz: w, sx: 2 - sq, sy: sq, sz: 2 - sq };
    if (this.kind === 'tyre') { o.sx = o.sz = 1 + this.wob * .15; o.sy = 1 - this.wob * .4; }
    R.draw(Models.get(this.d.model || POT_MODEL[this.kind]), this.mat((this.s * 3 + this.x) % .5 + (this.w.camAt(this.s).phi > 2 ? Math.PI : 0), o), null, hot ? [k, k * .3, k * .3] : null);
    this.shade(this.kind === 'tyre' ? .85 : .58, .42);
    if (this.fly) { const p = this.w.path.at(this.s, this.x, this.y + .4, P0); R.sprite(p.x, p.y, p.z, .7, [1, .5, .3], T.GLOW, true); }
  }
}

/** Anything that walks, hops or flies and can be knocked out. */
class Foe extends Ent {
  constructor(w, d) { super(w, d); this.foe = true; this.os = this.s; this.ox = this.x; this.oy = this.y; this.face = 0; this.out = 0; this.flat = 0; this.stompable = true; }
  /** Paces between two ends; returns -1..1. */
  pace(speed) { const L = (this.d.d || 1.5), T4 = 4 * L / speed, u = ((this.t / T4) % 1 + 1) % 1, v = u < .5 ? u * 4 - 1 : 3 - u * 4; if (this.d.axis === 's') { this.s = this.os + v * L; this.face = turnTo(this.face, u < .5 ? 0 : Math.PI, 12, 1 / 60); } else { this.x = this.ox + v * L; this.face = turnTo(this.face, u < .5 ? Math.PI / 2 : -Math.PI / 2, 12, 1 / 60); } return v; }
  update(dt, p) {
    this.t += dt;
    if (this.out) { this.out += dt; const v = this.v; this.s += v[0] * dt; this.x += v[1] * dt; this.y += v[2] * dt; v[2] -= 20 * dt; this.spin += dt * 15; if (this.out > 1.6) this.gone = true; return; }
    if (this.flat) { this.flat += dt; if (this.flat > .7) { this.gone = true; this.w.fx('puff', this.s, this.x, this.y + .2); } return; }
    this.act(dt, p);
  }
  act() {}
  touch(p) {
    if (this.out || this.flat) return;
    if (p.vy < -1 && p.y > this.y + this.h * .42 && this.stompable) { p.bounce(p.held ? 12.4 : 8.6); this.flat = .01; this.w.mark(this.d); this.w.sfx('squash'); this.w.fx('star', this.s, this.x, this.y + .6); return; }
    p.hurt(this.kill || 'bump', this);
  }
  whack(p) { if (this.out || this.flat) return; const a = p.face; this.out = .01; this.v = [Math.cos(a) * 13, Math.sin(a) * 13 + (this.x - p.x) * 2, 9]; this.w.mark(this.d); this.w.sfx('thwack'); this.w.fx('star', this.s, this.x, this.y + .6); }
  pose(o = {}) { if (this.out) return Object.assign(o, { rx: this.spin }); if (this.flat) return Object.assign(o, { sy: .12, sx: 1.5, sz: 1.5 }); return o; }
}
class Toad extends Foe {
  constructor(w, d) { super(w, d); this.r = .5; this.h = .9; }
  act(dt) {
    const H = .55, G = .4, c = (this.t % (H + G)), up = c < H, o = this.hop; this.hop = up ? Math.sin(c / H * Math.PI) : 0;
    const T0 = this.t; this.t = Math.floor(T0 / (H + G)) * H + Math.min(c, H); this.pace(3.1); this.t = T0;
    this.y = this.oy + this.hop * .75; if (o > 0 && !up) this.w.sfx('croak', { at: this });
  }
  draw() { const k = this.hop || 0; R.draw(Models.get('toadBody'), this.mat(this.face, this.pose({ sy: 1 + k * .22, sx: 1 - k * .1, sz: 1 - k * .1 }))); this.shade(.55, .45); }
}
class Clank extends Foe {
  constructor(w, d) { super(w, d); this.r = .55; this.h = 1.2; this.stompable = false; }
  act() { this.pace(1.9); this.y = this.oy; }
  draw() {
    const o = this.pose({ y: Math.abs(Math.sin(this.t * 7)) * .05, rz: Math.sin(this.t * 7) * .05 }), m = this.mat(this.face, o);
    R.draw(Models.get('clankBody'), m); R.draw(Models.get('clankLid'), Models.J(m, 0, 1.14, -.42, 0, -.12 - Math.abs(Math.sin(this.t * 7)) * .16));
    for (const s of [-1, 1]) R.draw(Models.get('clankLeg'), Models.J(m, s * .2, .32, 0, 0, Math.sin(this.t * 7) * .7 * s)); this.shade(.6, .45);
  }
}
class Magpie extends Foe {
  constructor(w, d) { super(w, d); this.r = .55; this.h = .7; }
  act() { const v = this.pace(4.4); this.y = this.oy + .75 + .45 * Math.cos(v * 3); if ((this.t * 60 | 0) % 200 === 0) this.w.sfx('warble', { at: this }); }
  draw() { const k = this.d.skin || 'mag', m = this.mat(this.face, this.pose({ y: .35 })), f = Math.sin(this.t * 17) * .7; R.draw(Models.get(k + 'Body'), m); R.draw(Models.get(k + 'Wing'), Models.J(m, .2, .1, 0, 0, 0, f)); R.draw(Models.get(k + 'Wing'), Models.J(m, -.2, .1, 0, Math.PI, 0, f)); this.shade(.5, .4); }
}
/** A prickly burr that rolls from side to side, or bowls down the path at Gus. */
class Burr extends Foe {
  constructor(w, d) { super(w, d); this.r = .55; this.h = 1; this.stompable = false; this.kill = 'bump'; this.roll = 0; this.on = !d.bowl; }
  act(dt, p) {
    if (!this.d.bowl) { const o = this.x; this.pace(4); this.roll += (this.x - o) * 2; }
    else if (!this.on) { if (this.s - p.s < 21 && p.s < this.s) { this.on = true; this.w.sfx('rumble', { at: this }); } }
    else { this.s -= 6 * dt; this.roll -= 12 * dt; const g = this.w.groundAt(this.s, this.x, this.y + .6); if (this.y > g) { this.vy = (this.vy || 0) - 26 * dt; this.y = Math.max(g, this.y + this.vy * dt); } else { this.vy = 0; this.y = Math.max(g, this.y); } if (this.y < -6 || this.s < this.os - 46) { this.s = this.os; this.y = this.oy; this.vy = 0; this.on = false; } }
  }
  draw() { const o = this.pose({ y: .5 }); if (this.d.bowl) o.rx = -this.roll; else { o.rz = -this.roll; } R.draw(Models.get(this.d.skin || 'burr'), this.mat(0, o)); this.shade(.55, .45); }
}

class Stomper extends Ent {
  constructor(w, d) { super(w, d); this.y0 = this.y; this.up = d.up || 3.1; this.solid = { s0: this.s - .95, s1: this.s + .95, x0: this.x - .95, x1: this.x + .95, y0: -99, y1: -98, ent: this }; this.r = .9; this.lift = this.up; }
  /** Seconds into the 2.7 second cycle: hang 0-1.15, shake -1.5, slam -1.62, rest -2.1, rise. */
  get c() { return this.t % 2.7; }
  update(dt, p) {
    const was = this.c; this.t += dt; const c = this.c;
    this.lift = c < 1.5 ? this.up : c < 1.62 ? lerp(this.up, 0, (c - 1.5) / .12) : c < 2.1 ? 0 : lerp(0, this.up, smooth((c - 2.1) / .6));
    if (was < 1.62 && c >= 1.62) { this.w.sfx('stomp', { at: this }); this.w.fx('dust', this.s, this.x, this.y0 + .1); this.w.shake(.25, this); }
    const under = Math.abs(p.s - this.s) < .95 + PR * .6 && Math.abs(p.x - this.x) < .95 + PR * .6;
    if (c >= 1.5 && c < 1.75 && under && p.y < this.y0 + this.lift + .4 && p.y + PH > this.y0 + this.lift) p.hurt('flat', this);
    const b = this.solid; if (this.lift < 1.3 && !(under && p.y < this.y0 + this.lift + .3)) { b.y0 = this.y0 + this.lift; b.y1 = b.y0 + 9; } else { b.y0 = -99; b.y1 = -98; }
  }
  draw() { const c = this.c, k = c > 1.15 && c < 1.5 ? Math.sin(c * 90) * .05 : 0; R.draw(Models.get('stomper'), this.mat(0, { y: this.lift, x: k })); const p = this.w.path.at(this.s, this.x, this.y0, P0); R.shadow(p.x, p.y, p.z, 1.35, .6 - this.lift * .1); }
}
class Spark extends Ent {
  constructor(w, d) { super(w, d); this.w2 = d.d || 2.5; this.on = false; }
  get c() { return this.t % 2.5; }
  update(dt, p) {
    const was = this.on; this.t += dt; const c = this.c; this.on = c > 1.35; this.warn = c > .9 && c <= 1.35;
    if (this.on && !was) this.w.sfx('zap', { at: this });
    if (this.on && Math.abs(p.s - this.s) < .5 && Math.abs(p.x - this.x) < this.w2 && p.y < this.y + 1.6 && p.y > this.y - 1.3) p.hurt('zap', this);
  }
  draw() {
    for (const s of [-1, 1]) R.draw(Models.get('sparkPost'), this.mat(0, { x: s * this.w2 }), null, this.on ? [.3, .4, .5] : null);
    if (this.on || (this.warn && Math.sin(this.t * 50) > .4)) { const m = this.mat(Math.PI, { x: this.w2, sx: -this.w2 * 2, y: .15, sy: this.on ? 1 : .5, sz: 1 }); const f = [Math.floor(this.t * 24) * .37, Math.floor(this.t * 24) & 1 ? .5 : 0]; if (this.w.L.look.back === 'sky') R.glass(Models.get('bolt'), m, [.5, .05, .75, 1], false, f); /* White on white cloud would be unfair. */ else R.glass(Models.get('bolt'), m, [1, 1, 1, 1], true, f); }
  }
}
class Cart extends Ent {
  constructor(w, d) { super(w, d); this.per = d.per || 3.6; this.span = 11; this.r = 1; this.x = -99; }
  update(dt, p) {
    const was = this.t % this.per; this.t += dt; const c = this.t % this.per, k = c / 1.9;
    if (was > c || (was < .01 && c >= .01)) this.w.sfx('rails', { at: { s: this.s, x: 0, y: this.y } });
    this.x = k < 1 ? lerp(-this.span, this.span, k) * (this.d.rev ? -1 : 1) : -99; this.k = k;
    if (Math.abs(this.x - p.x) < 1.1 + PR && Math.abs(this.s - p.s) < .6 + PR && p.y < this.y + 1.1 && p.y > this.y - 1) p.hurt('flat', this);
  }
  draw() { if (this.x < -50) return; const m = this.mat(0, { y: Math.sin(this.t * 40) * .02 }); R.draw(Models.get('cart'), m, null, [.15, .12, .1]); for (const a of [-.5, .5]) for (const b of [-.5, .5]) R.draw(Models.get('wheel'), Models.J(m, a, .25, b, 0, 0, -this.x * 3)); this.shade(1.2, .5); }
}

/** Platforms that carry Gus. kind: raft, metalRaft, lily. */
class Plat extends Ent {
  constructor(w, d) { super(w, d); this.hs = d.hs || 1.3; this.hx = d.hx || 1.3; this.a = [this.s, this.x, this.y]; this.b = d.to || this.a; this.per = d.per || 4; this.solid = { ent: this }; this.dip = 0; this.ds = this.dx = this.dy = 0; this.model = d.model || 'raft'; this.update(0); this.ds = this.dx = this.dy = 0; }
  update(dt) {
    this.t += dt; const k = .5 - .5 * Math.cos(this.t / this.per * TAU), o = [this.s, this.x, this.y], on = this.w.player && this.w.player.on === this.solid;
    this.dip = damp(this.dip, on ? (this.d.to ? .06 : .16) : 0, 8, dt);
    this.s = lerp(this.a[0], this.b[0], k); this.x = lerp(this.a[1], this.b[1], k); this.y = lerp(this.a[2], this.b[2], k) - this.dip + (this.d.to ? 0 : Math.sin(this.t * 1.7) * .05);
    this.ds = this.s - o[0]; this.dx = this.x - o[1]; this.dy = this.y - o[2];
    const b = this.solid; b.s0 = this.s - this.hs; b.s1 = this.s + this.hs; b.x0 = this.x - this.hx; b.x1 = this.x + this.hx; b.y0 = this.y - .28; b.y1 = this.y;
  }
  draw() { R.draw(Models.get(this.model), this.mat(Math.PI, { sx: this.hx, sz: this.hs, rz: this.model === 'lily' ? Math.sin(this.t) * .03 : 0 })); }
}
class Crumble extends Ent {
  constructor(w, d) { super(w, d); this.hs = d.hs || 1; this.hx = d.hx || 1.4; this.solid = { ent: this }; this.st = 0; this.v = 0; this.y0 = this.y; this.box(); }
  box() { const b = this.solid; b.s0 = this.s - this.hs; b.s1 = this.s + this.hs; b.x0 = this.x - this.hx; b.x1 = this.x + this.hx; b.y0 = this.y - .25; b.y1 = this.y; }
  update(dt) {
    this.t += dt;
    if (!this.st) { if (this.w.player.on === this.solid) { this.st = .001; this.w.sfx('creak'); } return; }
    this.st += dt;
    if (this.st > .62 && this.st < 3) { this.v -= 26 * dt; this.y += this.v * dt; this.solid.y0 = -99; this.solid.y1 = -98; }
    if (this.st >= 3) { this.st = 0; this.v = 0; this.y = this.y0; this.box(); this.w.fx('puff', this.s, this.x, this.y); }
  }
  draw() { const k = this.st && this.st < .62 ? Math.sin(this.t * 70) * .05 : 0; if (this.y > this.y0 - 14) R.draw(Models.get(this.d.model || 'crumble'), this.mat(Math.PI, { sx: this.hx, sz: this.hs, x: k, rz: this.st > .62 ? (this.st - .62) * .9 : 0 })); }
}

class Bell extends Ent {
  constructor(w, d) { super(w, d); this.r = d.r || 1.1; this.h = 2; this.rung = w.check && w.check.s >= this.s - .1; this.sw = 0; }
  update(dt) { this.t += dt; this.sw = Math.max(0, this.sw - dt * .5); }
  touch() { if (this.rung) return; this.rung = true; this.sw = 1; this.w.checkpoint(this); }
  whack() { this.touch(); }
  draw() { const back = this.w.camAt(this.s).phi > 2 ? Math.PI : 0, m = this.mat(Math.PI + back); R.draw(Models.get('bell'), m); R.draw(Models.get('bellCup'), Models.J(m, 0, 2.02, 0, 0, Math.sin(this.t * 13) * this.sw * .9), null, this.rung ? [.25, .2, .05] : null); this.shade(.9, .35); }
}
class Valve extends Ent {
  constructor(w, d) { super(w, d); this.r = .85; this.h = 1.7; this.solid = { s0: this.s - .7, s1: this.s + .7, x0: this.x - .7, x1: this.x + .7, y0: this.y, y1: this.y + 1.35, ent: this }; this.turn = 0; this.hit = 0; }
  update(dt) { this.t += dt; if (this.hit) { this.hit += dt; this.turn += dt * 11 * Math.max(0, 1 - this.hit / 2.4); } }
  whack(p) { if (this.hit) return; this.hit = .01; this.w.win(this); }
  stomp(p) { p.bounce(9); this.whack(p); }
  draw() { const m = this.mat(Math.PI), k = this.hit ? 0 : .5 + .5 * Math.sin(this.t * 5); R.draw(Models.get('valveBase'), m); R.draw(Models.get('valveWheel'), Models.J(m, 0, 1.66, 0, this.turn, .0), null, [k * .35, k * .2, k * .1]); this.shade(1.2, .5); }
}

/** The Gobbler: a runaway harvester that chases Gus towards the camera. With `ball`, a rolling mountain of rubbish instead. */
class Gobbler extends Ent {
  constructor(w, d) { super(w, d); this.from = d.s; this.to = d.to; this.start = w.check && w.check.s > d.s ? w.check.s : d.s; this.s = this.start - 15; this.on = false; this.done = false; this.spin = 0; this.v = 0; this.up = d.drop ? 16 : 0; if (w.check && w.check.s > d.to) { this.done = true; this.s = d.to; this.gone = !!d.ball; } }
  update(dt, p) {
    this.t += dt;
    if (!this.on) { if (p.s > this.start + 1.5 && !this.done) { this.on = true; this.w.sfx(this.d.ball ? 'rumble' : 'horn'); } this.spin += dt * 2; return; }
    if (this.up > 0) { this.up -= dt * 30; if (this.up > 0) return; this.up = 0; this.w.sfx('stomp'); this.w.shake(.7); this.w.fx('dust', this.s, 0, .2); }
    if (this.done) { this.v = Math.max(0, this.v - dt * 20); this.spin += dt * this.v; return; }
    const gap = p.s - this.s; this.v = p.state === 'dead' ? 2 : (gap > 15 ? 9.5 : gap > 10 ? 7.3 : 6.1) + (this.d.v || 0); this.s += this.v * dt; this.spin += dt * 9;
    if (this.s > this.to) { this.done = true; this.w.boom(this.s + 1, 0, 1, 0); this.w.sfx('crash'); this.w.shake(.8); if (this.d.ball) { this.gone = true; for (let i = 0; i < 6; i++) this.w.fx('smash', this.s + (i % 3 - 1) * 2, (i - 2.5) * 1.2, 1 + i % 2 * 2, { c: [0xb56a3c, 0x8fa3ad, 0xc9b27a][i % 3] }); } return; }
    if (gap < 2.2 && p.y < 5) p.hurt('flat', this, true);
    for (const e of this.w.ents) if (!e.gone && e.s < this.s + 2 && e.s > this.s - 3) { if (e instanceof Pot) { e.gone = true; this.w.fx('smash', e.s, e.x, e.y + .4, { c: 0xe0b050 }); this.w.sfx('smash', { v: .4 }); } else if (e.foe && !e.out) { e.gone = true; this.w.fx('puff', e.s, e.x, e.y + .4); } }
    if ((this.t * 60 | 0) % 7 === 0) this.w.fx('chaff', this.s + 1, (Math.random() - .5) * 8, .5);
    if ((this.t * 60 | 0) % 40 === 0) this.w.shake(.07);
  }
  draw() {
    if (this.d.ball) { if (this.d.drop && !this.on) return; R.draw(Models.get('bigBall'), this.mat(0, { y: 3.2 + this.up, rx: this.s / 3.2 }), null, [.1, .09, .1]); return this.shade(3.4, .6); }
    const m = this.mat(0, { y: Math.sin(this.t * 30) * .04, rz: Math.sin(this.t * 7) * .012 }); R.draw(Models.get('gobbler'), m, null, [.08, .06, .05]); R.draw(Models.get('reel'), Models.J(m, 0, 1.25, .75, 0, this.spin), null, [.1, .08, .05]); }
}

/** Baron Binsworth Beakley in his wheelie-bin war machine. Whack his own fizz cans back at him. */
class Baron extends Ent {
  constructor(w, d) { super(w, d); this.name = 'The Baron'; this.two = !!d.two; this.max = this.two ? 6 : 4; this.hp = w.bossHp || this.max; this.state = 'taunt'; this.st = 0; this.n = 0; this.balls = []; this.rings = []; this.beaten = false; this.arm = 0; this.hitT = 0; w.boss = this; this.can = null; this.hopY = 0; this.sweeps = []; this.turn = 0; }
  go(s) { this.state = s; this.st = 0; }
  /** 0 at first, rising towards 4 as he loses. */
  get rage() { return (this.max - this.hp) * 4 / this.max; }
  update(dt, p) {
    const w = this.w; this.t += dt; this.st += dt; this.hitT = Math.max(0, this.hitT - dt); this.arm = Math.max(0, this.arm - dt * 2.5);
    w.pull = 0;
    if (this.beaten) {
      if (this.st < 2.4) { if ((this.st * 60 | 0) % 14 === 0) w.boom(this.s + (Math.random() - .5) * 2, this.x + (Math.random() - .5) * 3, 1 + Math.random() * 2, 0); }
      else if (!this.out) { this.out = .01; w.sfx('squawk', { p: 1.3 }); w.boom(this.s, this.x, 2, 0); w.shake(.8); w.add(new Valve(w, { s: d2(this), x: 0, y: 0 })); w.fx('puff', d2(this), 0, .5); w.say('The valve! Whack it!'); }
      else this.out += dt;
    } else {
      if (this.state !== 'hurt') this.x = damp(this.x, this.state === 'suck' ? 0 : Math.sin(this.t * (.7 + this.rage * .15)) * 4.5, 3, dt);
      const gapT = 1.25 - this.rage * .17;
      if (this.state === 'taunt' && this.st > 2) this.go('throw');
      if (this.state === 'throw' && this.st > gapT) { this.st = 0; this.lob(p); if (++this.n >= 3 + this.rage) { this.n = 0; this.go(this.two ? ['sweep', 'slam', 'suck'][this.turn++ % 3] : this.rage >= 1 ? 'slam' : 'can'); } }
      if (this.state === 'slam') { this.hopY = this.st < .9 ? Math.sin(this.st / .9 * Math.PI) * 2.4 : 0; if (this.st > .9) { w.sfx('stomp'); w.shake(.4); this.rings.push({ s: this.s, x: this.x, r: 1, hit: false }); if (this.rage >= 2.6 && !this.twice) { this.twice = true; this.go('slam'); } else { this.twice = false; this.go('can'); } } }
      /* Second time round: a live wire dragged across the floor, and a vacuum that pulls Gus at the electric fence. */
      if (this.state === 'sweep') { const k = this.rage > 1.9 ? 3 : 2; if (this.n < k && this.st > .5 + this.n * 1.05) { this.n++; this.arm = 1; w.sfx('zap'); this.sweeps.push({ s: 15.4, hit: false }); } if (this.st > 1.6 + k * 1.05) { this.n = 0; this.go('can'); } }
      if (this.state === 'suck') { if (this.st < .05) w.say('Run! He has got a vacuum!', 2); if (this.st > .7 && this.st < 3.3) { w.pull = 5 + this.rage * .25; if ((this.st * 60 | 0) % 50 === 0) w.sfx('rumble'); if ((this.st * 60 | 0) % 3 === 0) w.fx('suck', p.s + (Math.random() - .5) * 8, (Math.random() - .5) * 12, Math.random() * 2); if (p.s > 14.4) p.hurt('zap', this); } if (this.st > 3.7) this.go('can'); }
      if (this.state === 'can' && this.st > 1.1) { const q = { s: clamp(p.s + (p.s > 8 ? -3.5 : 3.5), 3, 13), x: clamp(-p.x * .5 + (Math.random() - .5) * 3, -5, 5) }; this.toss(q); this.go('wait'); }
      if (this.state === 'wait' && (!this.can || this.can.gone) && this.st > 1.5) this.go('throw');
      if (this.state === 'hurt') { this.hopY = 0; if (this.st > 1.7) { if (this.hp <= 0) { this.beaten = true; this.st = 0; w.music('hush'); } else this.go('throw'); } }
    }
    for (const b of this.balls) {
      b.t += dt; const k = b.t / b.T;
      if (k < 1) { b.s = lerp(b.s0, b.s1, k); b.x = lerp(b.x0, b.x1, k); b.y = lerp(4, .4, k) + Math.sin(k * Math.PI) * 4; }
      else { b.gone = true; if (b.can) { this.can = new Pot(w, { kind: 'fizz', s: b.s1, x: b.x1, y: 0, boss: true }); this.can.fuse = 4.6 - this.rage * .35; w.add(this.can); w.sfx('clang'); w.say('Whack the can back!', 2); } else { w.sfx('smash', { v: .6 }); w.fx('smash', b.s1, b.x1, .3, { c: 0x8a8494 }); w.shake(.12); if (Math.hypot(p.s - b.s1, p.x - b.x1) < 1.15 && p.y < 1.2) p.hurt('bump', { s: b.s1, x: b.x1 }); } }
    }
    this.balls = this.balls.filter(b => !b.gone);
    for (const r of this.rings) { r.r += dt * 7.5; const d = Math.hypot(p.s - r.s, p.x - r.x); if (!r.hit && Math.abs(d - r.r) < .5 && p.y < .55) { r.hit = true; p.hurt('zap', r); } }
    this.rings = this.rings.filter(r => r.r < 24);
    for (const q of this.sweeps) { q.s -= dt * 7.5; if (!q.hit && Math.abs(p.s - q.s) < .45 && p.y < .6) { q.hit = true; p.hurt('zap', q); } }
    this.sweeps = this.sweeps.filter(q => q.s > -3);
  }
  lob(p) { const lead = .35 + Math.random() * .3; this.arm = 1; this.w.sfx('throw'); this.balls.push({ t: 0, T: 1.15 - this.rage * .07, s: this.s, x: this.x, y: 3, s0: this.s, x0: this.x, s1: clamp(p.s + p.vs * lead, 1, 15), x1: clamp(p.x + p.vx * lead, -6.3, 6.3) }); }
  toss(q) { this.arm = 1; this.w.sfx('throw', { p: 1.4 }); this.balls.push({ can: true, t: 0, T: 1.1, s: this.s, x: this.x, y: 3, s0: this.s, x0: this.x, s1: q.s, x1: q.x }); }
  hurt() { if (this.beaten || this.state === 'hurt') return; this.hp--; this.w.bossHp = this.hp; this.hitT = 1.7; this.go('hurt'); this.n = 0; this.w.sfx('squawk'); this.w.shake(.6); this.w.emit('bosshp', this.hp); }
  draw() {
    const w = this.w, f = Math.PI, hit = this.hitT > 0, j = hit ? Math.sin(this.t * 50) * .12 : 0, e = hit && Math.sin(this.t * 40) > 0 ? [.8, .3, .2] : null;
    const m = this.mat(f, { sc: 1.4, y: this.hopY, x: j, rz: Math.sin(this.t * 3) * .03 + (this.beaten ? Math.sin(this.t * 30) * .05 : 0) });
    if (!this.out || this.out < .1) R.draw(Models.get('baronMech'), m, null, e); else if (this.out) R.draw(Models.get('baronMech'), this.mat(f, { sx: 1.4, sy: .6, sz: 1.4, rz: .25 }), [.35, .32, .35, 1]);
    if (this.two && !this.out) R.draw(Models.get('baronKit'), m, null, this.state === 'suck' ? [.3 + .2 * Math.sin(this.t * 30), .1, 0] : e);
    if (!this.out) for (const s of [-1, 1]) R.draw(Models.get('baronArm'), Models.J(m, s * 1.35, 2, 0, 0, s > 0 ? -2.6 * this.arm - .5 : -.5 + Math.sin(this.t * 4) * .3, s * .35), null, e);
    const fl = this.out ? { sc: 1.4, y: 3.6 + this.out * 11 - this.out * this.out * 1.2, s: this.out * 9, rx: this.out * 7 } : null;
    if (!fl || this.out < 3) { const b = fl ? this.mat(f, fl) : Models.J(m, 0, 2.55, 0); R.draw(Models.get('baronBody'), b, null, e); const ha = this.state === 'taunt' || this.state === 'wait' ? Math.sin(this.t * 14) * .14 : 0; R.draw(Models.get('baronHead'), Models.J(b, 0, 1.14, .12, Math.sin(this.t * 1.9) * .35, ha + (hit ? -.5 : .08)), null, e); }
    for (const b of this.balls) { const p = w.path.at(b.s, b.x, b.y, P0); R.draw(Models.get(b.can ? 'fizz' : 'junkBall'), M4.trs(p.x, p.y, p.z, b.t * 5, b.t * 7)); const g = w.path.at(b.s1, b.x1, 0, P0); R.shadow(g.x, g.y, g.z, lerp(.5, 1.35, b.t / b.T), .7); }
    for (const r of this.rings) { const p = w.path.at(r.s, r.x, .05, P0); R.glass(Models.get('ring'), M4.trs(p.x, p.y, p.z, 0, 0, 0, r.r, 1.3, r.r), [1, 1, 1, .9], true); }
    for (const q of this.sweeps) { const p = w.path.at(q.s, 7, .05, P0), f = Math.floor(this.t * 24) * .37; R.glass(Models.get('bolt'), M4.trs(p.x, p.y, p.z, Math.PI, 0, 0, 14, .55, 1), [1, 1, 1, 1], true, [f, 0]); }
    if (!this.out) { const g = w.path.at(this.s, this.x, this.y, P0); R.shadow(g.x, g.y, g.z, 2.6, .5); }
  }
}
const d2 = () => 12;

const KINDS = { opal: Opal, pot: Pot, toad: Toad, clank: Clank, magpie: Magpie, burr: Burr, stomper: Stomper, spark: Spark, cart: Cart, plat: Plat, crumble: Crumble, bell: Bell, valve: Valve, gobbler: Gobbler, baron: Baron };

/* ---------- Gus ---------- */
class Player {
  constructor(w, s, x, y) {
    Object.assign(this, { w, s, x, y, vs: 0, vx: 0, vy: 0, face: 0, state: 'play', st: 0, on: null, ground: true, coyote: 0, buffer: 0, air: 1, whackT: 0, cool: 0, whackId: 0, safe: 0, shield: 0, held: false, bounced: false, run: 0, land: 0, hopT: 0, groundY: y, idle: 0, sank: 0, ride: null });
  }
  bounce(v) { this.vy = v; this.bounced = true; this.ground = false; this.on = null; this.air = 1; this.coyote = 0; this.w.sfx('bounce'); }
  hurt(how, by, sure) {
    if (this.state !== 'play' || this.w.won || this.w.god) return;
    if (this.safe > 0 && !sure) return;
    if (this.shield > 0 && !sure) { this.shield--; this.safe = 1.7; this.w.sfx('pop'); this.w.fx('pop', this.s, this.x, this.y + .7); const d = by ? Math.atan2(this.x - by.x, this.s - by.s) : this.face + Math.PI; this.vs = Math.cos(d) * 7; this.vx = Math.sin(d) * 7; this.vy = 6; this.ground = false; this.w.shake(.25); return; }
    this.die(how);
  }
  die(how) { if (this.state === 'dead') return; this.state = 'dead'; this.st = 0; this.how = how; this.vy = how === 'bump' ? 9 : 0; this.vs = this.vx = 0; this.w.sfx(how === 'gloop' ? 'glug' : how === 'zap' ? 'zapped' : how === 'fall' ? 'fall' : 'ouch'); this.w.shake(.3); if (how === 'gloop') this.w.fx('splat', this.s, this.x, this.w.L.gloop); this.w.emit('die', how); }

  step(dt, inp) {
    const w = this.w; this.st += dt;
    this.safe = Math.max(0, this.safe - dt); this.cool -= dt; this.whackT = Math.max(0, this.whackT - dt); this.land = Math.max(0, this.land - dt * 4); this.hopT = Math.max(0, this.hopT - dt);
    if (this.state === 'dead') { if (this.how === 'bump') { this.vy -= 22 * dt; this.y = Math.max(this.y + this.vy * dt, this.groundY); } if (this.how === 'fall') { this.vy -= 20 * dt; this.y += this.vy * dt; } if (this.how === 'gloop') this.sank += dt; return; }
    /* Ride whatever he is standing on. */
    const ride = this.on && this.on.ent; if (ride && ride.ds !== undefined) { this.s += ride.ds; this.x += ride.dx; if (this.ground) this.y = this.on.y1; }

    let ix = inp.x, iy = inp.y; const mag = Math.hypot(ix, iy); if (mag > 1) { ix /= mag; iy /= mag; }
    if (this.state === 'win') { ix = iy = 0; this.face = turnTo(this.face, 1.15, 5, dt); }
    const phi = w.camAt(this.s).phi, c = Math.cos(phi), n = Math.sin(phi), ts = (ix * n + iy * c) * RUN; let tx = (ix * c - iy * n) * RUN;
    const moving = (mag > .12 || this.ride) && this.state === 'play', emu = this.ride; if (emu) tx = ix * 7.2;
    /* In side-on stretches, ease back to the middle of the path. */
    if (Math.abs(n) > .7 && Math.abs(iy) < .35) tx = clamp((w.lane(this.s) - this.x) * 4, -4, 4);
    const a = (this.ground ? (this.on && this.on.ice && !emu ? 13 : 62) : 44) * dt, to = (v, t) => v + clamp(t - v, -a, a); this.vs = emu && this.state === 'play' ? Math.min(emu.v, this.vs + 16 * dt) : to(this.vs, moving ? ts : 0); this.vx = to(this.vx, moving || Math.abs(n) > .7 ? tx : 0);
    if (emu) this.face = turnTo(this.face, this.vx * .05, 16, dt); else if (moving) { this.face = turnTo(this.face, Math.atan2(Math.abs(n) > .7 && Math.abs(iy) < .35 ? 0 : tx, ts), 16, dt); this.idle = 0; } else this.idle += dt;
    this.run += Math.hypot(this.vs, this.vx) * dt;

    this.held = inp.jump; this.buffer = inp.jumpPress ? .14 : this.buffer - dt; this.coyote = this.ground ? .11 : this.coyote - dt;
    if (this.buffer > 0 && this.state === 'play') {
      if (this.ground || this.coyote > 0) { this.vy = emu ? 12.4 : JUMP; this.ground = false; this.on = null; this.coyote = 0; this.buffer = 0; this.air = 1; this.bounced = false; w.sfx('jump'); w.fx('step', this.s, this.x, this.y); }
      else if (this.air > 0) { this.vy = Math.max(HOP, this.vy); this.air--; this.buffer = 0; this.bounced = false; this.hopT = .45; w.sfx('hop'); w.fx('bubbles', this.s, this.x, this.y); }
    }
    if (inp.whackPress && this.cool <= 0 && this.state === 'play') { this.whackT = .42; this.cool = .5; this.whackId++; w.sfx('whack'); }
    const g = this.vy > 0 ? (this.held || this.bounced ? GRAV : 66) : FALL;
    this.vy = Math.max(this.vy - g * dt, this.whackT > 0 ? -7 : -23);

    this.slide(dt); const wasUp = !this.ground; this.drop(dt, wasUp);
    const b = w.bounds(this.s); this.x = clamp(this.x, b[0], b[1]); this.s = clamp(this.s, 1, w.L.len - 1);
    if (this.ground) this.groundY = this.y;
    if (this.y < w.L.kill) return this.die(w.L.gloop !== undefined ? 'gloop' : 'fall');

    for (const e of w.ents) {
      if (e.gone) continue;
      const ds = Math.abs(e.s - this.s), dx = Math.abs(e.x - this.x); if (ds > 3 || dx > 3) continue;
      const dy = e.y - this.y;
      if (this.whackT > 0 && e.hitBy !== this.whackId && Math.hypot(ds, dx) < 1.25 + e.r * .6 && dy < PH + .3 && dy > -e.h - .35) { const v = e.whack(this); if (v !== 'miss') e.hitBy = this.whackId; if (e.gone || e.out) continue; }
      if (ds < e.r + PR - .08 && dx < e.r + PR - .08 && dy < PH && dy > -e.h) e.touch(this);
      if (this.state !== 'play') break;
    }
  }
  /** Sideways movement with walls and small steps. */
  slide(dt) {
    const drift = (this.ground && this.on && this.on.belt || 0) + (this.ground && this.w.pull || 0);
    for (const ax of ['s', 'x']) {
      const v = (ax === 's' ? this.vs + drift : this.vx) * dt; if (!v) continue; this[ax] += v;
      for (const b of this.w.solids(this.s)) {
        if (this.s + PR <= b.s0 || this.s - PR >= b.s1 || this.x + PR <= b.x0 || this.x - PR >= b.x1 || this.y + PH <= b.y0 || this.y >= b.y1 - .02) continue;
        if (b.y1 - this.y < .36 && this.vy <= 0) { this.y = b.y1; continue; }
        /* At a gallop, pots burst and anything harder ends the ride. */
        if (this.ride && ax === 's') { const e = b.ent; if (e && e.smash) { if (e.counts) e.kind === 'fizz' ? e.whack(this) : e.smash(this, false); continue; } return this.die('bump'); }
        const lo = b[ax + '0'], hi = b[ax + '1'], from = this[ax] - v;
        if (from <= (lo + hi) / 2) this[ax] = Math.min(this[ax], lo - PR - .001); else this[ax] = Math.max(this[ax], hi + PR + .001);
        if (ax === 's') this.vs = 0; else this.vx = 0;
      }
    }
  }
  drop(dt, wasUp) {
    const y0 = this.y, y1 = y0 + this.vy * dt; let best = null, r = PR + .04;
    if (this.vy <= 0) {
      for (const b of this.w.solids(this.s)) if (this.s + r > b.s0 && this.s - r < b.s1 && this.x + r > b.x0 && this.x - r < b.x1 && y0 >= b.y1 - .12 && y1 <= b.y1 && (!best || b.y1 > best.y1)) best = b;
      if (best) {
        this.y = best.y1; const e = best.ent, fall = this.vy;
        if (e && e.stomp && wasUp) { if (e.stomp(this) !== 'land') return; }
        this.vy = 0; if (wasUp) { this.land = clamp(-fall / 16, 0, 1); if (fall < -7) { this.w.sfx('land'); this.w.fx('step', this.s, this.x, this.y); } } this.ground = true; this.on = best; this.air = 1; this.bounced = false; return;
      }
    } else {
      for (const b of this.w.solids(this.s)) if (this.s + PR * .8 > b.s0 && this.s - PR * .8 < b.s1 && this.x + PR * .8 > b.x0 && this.x - PR * .8 < b.x1 && y0 + PH <= b.y0 + .05 && y1 + PH > b.y0) { this.vy = -1; this.y = b.y0 - PH; this.w.sfx('bonk'); if (b.ent && b.ent.smash && b.ent.counts && b.ent.kind !== 'fizz') b.ent.smash(this, true); return; }
    }
    this.y = y1; this.ground = false; this.on = null;
  }
}

/* ---------- The world ---------- */
class World {
  /** L is a built level; hooks: {sfx, fx, emit, say, shake, music}. */
  constructor(L, hooks = {}) { this.L = L; this.path = L.path; this.hooks = hooks; this.time = 0; this.clock = 0; this.opals = 0; this.pots = 0; this.deaths = 0; this.check = null; this.won = 0; this.done = new Set(); this.pend = new Set(); this.bossHp = 0; this.total = L.spawns.filter(d => d.type === 'pot' && !['drum', 'tyre'].includes(d.kind)).length; this.spawn(); }
  spawn() {
    this.pend.clear(); this.boss = null; this.pull = 0; this.pots = 0; for (const d of this.done) if (d.type === 'pot') this.pots++;
    this.ents = []; this.player = null; const c = this.check || { s: this.L.start[0], x: this.L.start[1], y: this.L.start[2] };
    for (const d of this.L.spawns) if (!this.done.has(d)) this.ents.push(new KINDS[d.type](this, d));
    this.player = new Player(this, c.s, c.x, c.y); this.hintAt = this.hintAt || 0;
  }
  respawn() { this.deaths++; this.spawn(); this.emit('spawn'); }
  add(e) { this.ents.push(e); }
  /** Remembers that something is used up, for good once a bell is rung. */
  mark(d) { if (d && d.type) this.pend.add(d); }
  sfx(n, o) { if (this.hooks.sfx) { if (o && o.at) { const g = Math.abs(o.at.s - this.player.s); if (g > 16) return; o = Object.assign({}, o, { v: (o.v || 1) * (1 - g / 18) }); } this.hooks.sfx(n, o || {}); } }
  fx(n, s, x, y, o) { if (this.hooks.fx) this.hooks.fx(n, s, x, y, o || {}); }
  emit(n, v) { if (this.hooks.emit) this.hooks.emit(n, v); }
  say(t, sec) { if (this.hooks.say) this.hooks.say(t, sec); }
  shake(k, at) { if (this.hooks.shake && (!at || Math.abs(at.s - this.player.s) < 12)) this.hooks.shake(k); }
  music(n) { if (this.hooks.music) this.hooks.music(n); }

  opal(e) { this.opals++; this.sfx('opal'); this.fx('glint', e.s, e.x, e.y + .3); this.emit('opal'); }
  life(e) { this.sfx('life'); this.fx('star', e.s, e.x, e.y + .8); this.emit('life'); }
  shield() { const p = this.player; if (p.shield < 2) { p.shield++; this.sfx('bubble'); } else for (let i = 0; i < 5; i++) this.add(new Opal(this, { s: p.s, x: p.x, y: p.y + 1, pop: [Math.cos(i) * 3, Math.sin(i) * 3, 7] })); }
  broke(e, silent) { if (!e.d.boss) { this.pots++; this.mark(e.d); } if (!silent) this.sfx('smash'); this.fx('smash', e.s, e.x, e.y + .4, { c: POT_COLOUR[e.kind] }); this.emit('pot'); }
  boom(s, x, y, rad) {
    this.sfx('boom'); this.fx('boom', s, x, y); this.shake(.45); if (!rad) return;
    const p = this.player, d = Math.hypot(p.s - s, p.x - x, p.y + .5 - y); if (d < rad - .3) p.hurt('bump', { s, x });
    for (const e of this.ents) { if (e.gone || e.fly) continue; if (Math.hypot(e.s - s, e.x - x, e.y - y) < rad + .3) { if (e instanceof Pot) { if (e.kind === 'fizz') { if (!e.fuse) e.fuse = .12; } else if (e.counts) e.smash(p, false); } else if (e.foe && !e.out) { const a = Math.atan2(e.x - x, e.s - s); e.out = .01; e.v = [Math.cos(a) * 9, Math.sin(a) * 9, 9]; this.mark(e.d); } } }
  }
  checkpoint(b) { for (const d of this.pend) this.done.add(d); this.pend.clear(); this.check = { s: b.s, x: this.lane(b.s), y: b.y }; this.sfx('bell'); this.fx('star', b.s, b.x, b.y + 2); this.emit('check'); }
  win() { this.won = .001; this.player.state = 'win'; this.player.st = 0; this.sfx('flush'); this.music('win'); this.emit('win'); }

  /** Everything solid near a place. */
  solids(s) { if (this._s === s && this._t === this.time) return this._l; const l = [], k = this.L.grid[Math.floor(s / 4)]; if (k) l.push(...k); for (const e of this.ents) if (e.solid && !e.gone && e.solid.s0 < s + 1.5 && e.solid.s1 > s - 1.5) l.push(e.solid); this._s = s; this._t = this.time; return this._l = l; }
  groundAt(s, x, y, not) { let g = this.L.gloop !== undefined ? this.L.gloop : -99; const k = this.L.grid[Math.floor(s / 4)]; if (k) for (const b of k) if (s >= b.s0 && s <= b.s1 && x >= b.x0 && x <= b.x1 && b.y1 <= y && b.y1 > g) g = b.y1; for (const e of this.ents) { const b = e.solid; if (b && e !== not && !e.gone && s >= b.s0 && s <= b.s1 && x >= b.x0 && x <= b.x1 && b.y1 <= y && b.y1 > g) g = b.y1; } return g; }
  /** Where the camera sits at a point of the level: {phi, dist, high, ahead}. */
  camAt(s) { const L = this.L.cam, o = {}; let i = 0; while (i + 1 < L.length && L[i + 1].s <= s) i++; const a = L[i], b = L[i + 1]; const k = b ? smooth((s - a.s) / (b.s - a.s)) : 0; for (const n of ['phi', 'dist', 'high', 'ahead']) o[n] = b ? lerp(a[n], b[n], k) : a[n]; return o; }
  lane(s) { const L = this.L.route; if (s <= L[0][0]) return L[0][1]; for (let i = 0; i + 1 < L.length; i++) if (s < L[i + 1][0]) return lerp(L[i][1], L[i + 1][1], (s - L[i][0]) / (L[i + 1][0] - L[i][0])); return L[L.length - 1][1]; }
  bounds(s) { for (const b of this.L.walls) if (s >= b[0] && s < b[1]) return [b[2] + PR, b[3] - PR]; return [-60, 60]; }

  step(dt, inp) {
    this.time += dt; const p = this.player;
    if (!this.won && p.state === 'play') this.clock += dt; if (this.won) this.won += dt;
    for (const e of this.ents) if (!e.gone && (Math.abs(e.s - p.s) < 46 || e.always || e instanceof Plat || e instanceof Gobbler)) e.update(dt, p);
    p.step(dt, inp);
    if (this.ents.some(e => e.gone)) this.ents = this.ents.filter(e => !e.gone);
    for (const h of this.L.hints) if (!h.said && p.s > h.s && p.state === 'play') { h.said = true; this.say(h.t, h.sec || 3.2); }
  }
}
