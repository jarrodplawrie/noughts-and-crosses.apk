'use strict';
/* What turns up in the second and third worlds: new machinery, new creatures, a mount and a crab.
   Same rules as world.js: play in flat space, with drawing kept inside draw(). */

/* ---------- Machinery ---------- */
/** A moving floor. d: half its length, hx: half its width, v: speed along the level (negative runs back at Gus). */
class Belt extends Ent {
  constructor(w, d) { super(w, d); const x = this.x, hx = d.hx || 1.6; this.hx = hx; this.solid = { s0: this.s - d.d, s1: this.s + d.d, x0: x - hx, x1: x + hx, y0: this.y - .5, y1: this.y, ent: this, belt: d.v }; }
  update(dt) { this.t += dt; }
  draw() {
    const n = Math.max(1, Math.round(this.d.d)), L = this.d.d / n, off = [0, -(this.t * Math.abs(this.d.v) / 2) % 1], a = this.d.v > 0 ? Math.PI : 0;
    for (let i = 0; i < n; i++) { const q = -this.d.d + L * (2 * i + 1); R.draw(Models.get('belt'), this.mat(a, { s: q, sx: this.hx, sz: L }), null, null, 0, off); R.draw(Models.get('beltSide'), this.mat(Math.PI, { s: q, sx: this.hx, sz: L })); }
    for (const e of [-1, 1]) R.draw(Models.get('beltEnd'), this.mat(0, { s: e * this.d.d, sx: this.hx }));
  }
}
/** A burst of steam from the floor: quiet, hiss, blast. */
class Jet extends Ent {
  constructor(w, d) { super(w, d); this.per = d.per || 2.6; this.r = .5; this.on = false; }
  get c() { return this.t % this.per; }
  update(dt, p) {
    const was = this.on; this.t += dt; const c = this.c, rest = this.per - 1.1; this.on = c > rest; this.warn = c > rest - .5 && !this.on;
    if (this.on && !was) this.w.sfx('steam', { at: this });
    if (this.on || (this.warn && Math.random() < .3)) this.w.fx('steam', this.s, this.x, this.y + .1, { k: this.on ? 1 : .35 });
    if (this.on && Math.abs(p.s - this.s) < .66 && Math.abs(p.x - this.x) < .66 && p.y < this.y + 2.3 && p.y > this.y - .5) p.hurt('bump', this);
  }
  draw() { R.draw(Models.get('grate'), this.mat(0), null, this.warn || this.on ? [.4, .15, .1] : null); }
}
/** Lifts Gus up a column of air or water, `up` metres high. With `per` it comes and goes. */
class Fan extends Ent {
  constructor(w, d) { super(w, d); this.up = d.up || 5; this.r = .9; this.on = !d.per; }
  update(dt, p) {
    const was = this.on; this.t += dt; if (this.d.per) this.on = this.t % this.d.per > this.d.per * .36;
    if (this.on && !was) this.w.sfx('gush', { at: this });
    if (this.on && Math.random() < .8) this.w.fx(this.d.model === 'spout' ? 'spray' : 'draught', this.s, this.x, this.y + .2, { up: this.up });
    if (this.on && p.state === 'play' && Math.abs(p.s - this.s) < 1 && Math.abs(p.x - this.x) < 1 && p.y > this.y - .4 && p.y < this.y + this.up) { p.vy = Math.min(8.5, Math.max(p.vy, -6) + 78 * dt); p.bounced = true; p.air = 1; p.ground = false; if (!this.lift) { this.lift = true; this.w.sfx('bubble', { p: 1.3 }); } } else if (p.ground) this.lift = false;
  }
  draw() {
    const m = this.mat(0), water = this.d.model === 'spout'; R.draw(Models.get(water ? 'spout' : 'fan'), m); if (!water) R.draw(Models.get('blades'), Models.J(m, 0, .12, 0, this.t * 16));
    if (this.on) { const k = Math.min(1, this.d.per ? (this.t % this.d.per - this.d.per * .36) * 4 : 1), h = this.up * k; R.glass(Models.get('column'), M4.mul(m, M4.trs(0, .1, 0, 0, 0, 0, 1, h / 5, 1)), [1, 1, 1, water ? .8 : .6], true, [this.t * .4, -this.t * 2.2]); if (water) R.glass(Models.get('column'), M4.mul(m, M4.trs(0, .1, 0, this.t, 0, 0, .7, h / 5, .7)), [.7, .95, 1, .7], true, [0, -this.t * 3]); }
  }
}

/* ---------- Creatures ---------- */
/** Scuttles, then stops and snaps. Never stomp it with its claws up. */
class Crab extends Foe {
  constructor(w, d) { super(w, d); this.r = .62; this.h = .75; this.walk = d.phase || 0; }
  act(dt) {
    const up = this.t % 3.2 > 2; if (up && !this.up) this.w.sfx('snip', { at: this }); this.up = up; this.stompable = !up;
    if (!up) { const T0 = this.t; this.walk += dt; this.t = this.walk; this.pace(4.2); this.t = T0; }
  }
  draw() {
    const a = this.d.axis === 's' ? Math.PI / 2 : Math.PI, run = this.up || this.out ? 0 : 1, m = this.mat(a, this.pose({ y: Math.abs(Math.sin(this.t * 16)) * .05 * run, rz: Math.sin(this.t * 16) * .05 * run }));
    R.draw(Models.get('crabBody'), m); for (const s of [-1, 1]) R.draw(Models.get('crabClaw'), Models.J(m, s * .5, .38, .25, 0, this.up ? -1.5 + Math.sin(this.t * 30) * .12 : -.1, s * (this.up ? .25 : .5))); this.shade(.65, .45);
  }
}
/** Hangs overhead until Gus is nearly underneath. */
class DropBear extends Foe {
  constructor(w, d) { super(w, d); this.r = .6; this.h = .95; this.up = d.up || 4.7; this.y = this.oy + this.up; this.st = 'hang'; this.k = 1; this.v1 = 0; }
  go(s) { this.st = s; this.k = 0; }
  act(dt, p) {
    this.k += dt; const d = this.s - p.s;
    if (this.st === 'hang') { this.y = this.oy + this.up; if (this.k > .6 && d < 4.6 && d > -1.5 && Math.abs(this.x - p.x) < 3 && p.y < this.oy + 2.6 && p.y > this.oy - 2) { this.go('let'); this.w.sfx('growl', { at: this }); } }
    else if (this.st === 'let') { if (this.k > .2) { this.v1 = 0; this.go('fall'); } }
    else if (this.st === 'fall') {
      this.v1 += 55 * dt; this.y -= this.v1 * dt; const under = Math.abs(p.s - this.s) < .9 && Math.abs(p.x - this.x) < .9;
      if (under && p.y + PH > this.y && p.y < this.y + .4) p.hurt('flat', this);
      if (this.y <= this.oy) { this.y = this.oy; this.go('sit'); this.w.sfx('stomp', { at: this, p: 1.3 }); this.w.fx('dust', this.s, this.x, this.oy + .1); this.w.shake(.22, this); }
    } else if (this.st === 'sit') { if (this.k > 2) this.go('climb'); }
    else { this.y += 3.4 * dt; if (this.y >= this.oy + this.up) this.go('hang'); }
    this.stompable = this.st === 'sit' || this.st === 'climb';
  }
  /** Only the drop hurts. Afterwards it is too dizzy to fight. */
  touch(p) { if (this.st === 'fall') p.hurt('flat', this); else if (p.vy < -1) super.touch(p); }
  draw() {
    const sit = this.st === 'sit', o = this.pose({ rz: this.st === 'let' ? Math.sin(this.t * 60) * .12 : sit ? Math.sin(this.t * 7) * .1 : 0, sy: sit ? 1 - .35 * Math.max(0, 1 - this.k * 5) : 1 }); R.draw(Models.get(this.st === 'fall' ? 'bearDrop' : 'bear'), this.mat(Math.PI, o));
    if (!sit && !this.out && !this.flat) { const p = this.w.path.at(this.s, this.x, this.oy + this.up + 1, P0); R.draw(Models.get('branch'), M4.trs(p.x, p.y, p.z, Math.PI - p.h)); }
    if (sit) for (let i = 0; i < 3; i++) { const p = this.w.path.at(this.s + Math.cos(this.t * 5 + i * 2.1) * .5, this.x + Math.sin(this.t * 5 + i * 2.1) * .5, this.y + 1.2, P0); R.sprite(p.x, p.y, p.z, .13, [1, .9, .4], T.STAR, true, this.t * 3); }
    const g = this.w.path.at(this.s, this.x, this.oy, P0); R.shadow(g.x, g.y, g.z, this.st === 'hang' ? .6 : .95, this.st === 'hang' ? .35 : .7);
  }
}
/** Lobs a blob of gloop at wherever Gus is heading. */
class Spitter extends Foe {
  constructor(w, d) { super(w, d); this.r = .55; this.h = 1.1; this.per = d.per || 2.3; this.k = d.phase || 0; this.blobs = []; this.face = Math.PI; this.puff = 0; }
  update(dt, p) {
    super.update(dt, p);
    for (const b of this.blobs) { b.t += dt; const k = b.t / b.T; if (k < 1) { b.s = lerp(b.s0, b.s1, k); b.x = lerp(b.x0, b.x1, k); b.y = lerp(b.y0, b.y1, k) + Math.sin(k * Math.PI) * 2.6; } else { b.gone = true; this.w.sfx('splat', { at: b }); this.w.fx('splat', b.s1, b.x1, b.y1); if (Math.hypot(p.s - b.s1, p.x - b.x1) < 1 && Math.abs(p.y - b.y1) < 1.1) p.hurt('bump', { s: b.s1, x: b.x1 }); } }
    this.blobs = this.blobs.filter(b => !b.gone);
  }
  act(dt, p) {
    this.y = this.oy; const d = this.s - p.s; this.puff = Math.max(0, this.puff - dt * 3); this.face = turnTo(this.face, Math.atan2(p.x - this.x, p.s - this.s), 5, dt);
    if (Math.abs(d) < 15 && d > -4) this.k += dt; if (this.k < this.per || d < 2) return; this.k = 0; this.puff = 1;
    const s1 = p.s + p.vs * .35, x1 = p.x + p.vx * .25; this.w.sfx('spit', { at: this }); this.blobs.push({ t: 0, T: .85 + Math.abs(d) * .03, s0: this.s, x0: this.x, y0: this.y + 1, s1, x1, y1: Math.max(-20, this.w.groundAt(s1, x1, p.y + 1)), s: this.s, x: this.x, y: this.y + 1 });
  }
  draw() {
    const q = this.puff; R.draw(Models.get(this.d.skin || 'spitter'), this.mat(this.face, this.pose({ sx: 1 + q * .25, sz: 1 + q * .25, sy: 1 - q * .2 + Math.sin(this.t * 4) * .03 }))); this.shade(.6, .45);
    const c = this.w.L.look.gloop, k = [c[0] * .9, c[1] * .9, c[2] * .9, 1]; for (const b of this.blobs) { const p = this.w.path.at(b.s, b.x, b.y, P0); R.draw(Models.get('blob'), M4.trs(p.x, p.y, p.z, b.t * 4, b.t * 6), k, [.2, .3, .1]); if (b.y1 > -19) { const g = this.w.path.at(b.s1, b.x1, b.y1, P0); R.shadow(g.x, g.y, g.z, lerp(.4, 1.05, b.t / b.T), .65); } }
  }
}

/* ---------- The emu ---------- */
/** Gus hops on as he reaches it, and it does not stop until `to`. */
class Emu extends Ent {
  constructor(w, d) { super(w, d); this.always = true; this.v = d.v || 11; this.to = d.to; this.run = 0; this.left = 0; this.face = 0; }
  update(dt, p) {
    this.t += dt;
    if (p.ride === this) {
      this.s = p.s; this.x = p.x; this.y = p.y; if (p.state === 'dead') { p.ride = null; this.left = .01; return; }
      if (p.s >= this.to) { p.ride = null; this.left = .01; p.vy = 7; p.ground = false; this.w.sfx('honk'); return; }
      const o = this.run; this.run += p.vs * dt; if (p.ground && Math.floor(this.run / 2.2) !== Math.floor(o / 2.2)) this.w.fx('step', p.s - .3, p.x, p.y);
    } else if (this.left) { this.left += dt; this.s += 12 * dt; this.run += 12 * dt; this.x += 3.5 * dt; const g = this.w.groundAt(this.s, this.x, this.y + 1); this.y = Math.max(g, this.y - 12 * dt); if (this.left > 2.6 || this.y < -4) this.gone = true; }
    else if (p.state === 'play' && p.s > this.d.s - 1 && p.s < this.to) { p.ride = this; p.safe = .6; this.w.sfx('honk'); this.w.say('ride', 4); }
  }
  draw() {
    const on = this.w.player.ride === this, p = this.w.player; if (on) { this.s = p.s; this.x = p.x; this.y = p.y; this.face = p.face; }
    const go = on || this.left, a = this.run * 1.05, air = on && !p.ground, k = go ? 1 : 0, bob = Math.abs(Math.sin(a)) * .12 * k * (air ? 0 : 1), m = this.mat(this.face, { y: bob, rx: air ? -.15 : .04 * k });
    R.draw(Models.get('emuBody'), m); R.draw(Models.get('emuNeck'), Models.J(m, 0, 1.45, .5, Math.sin(this.t * 1.3) * (1 - k) * .5, .1 + .35 * k + Math.sin(a * 2) * .07 * k)); for (const s of [-1, 1]) R.draw(Models.get('emuLeg'), Models.J(m, s * .2, 1, -.05, 0, air ? s * .7 : Math.sin(a + (s > 0 ? Math.PI : 0)) * .95 * k)); this.shade(.85, .5);
  }
}

/* ---------- Sir Snips ---------- */
/** Ends a boss fight: bangs, then the valve. */
function blowUp(b, dt, cry) {
  const w = b.w; if (b.st < 2.2) { if ((b.st * 60 | 0) % 14 === 0) w.boom(b.s + (Math.random() - .5) * 2, b.x + (Math.random() - .5) * 2, .6 + Math.random() * 1.6, 0); return; }
  if (!b.out) { b.out = .01; w.sfx(cry, { p: .8 }); w.boom(b.s, b.x, 1.4, 0); w.shake(.8); w.add(new Valve(w, { s: d2(b), x: 0, y: 0 })); w.fx('puff', d2(b), 0, .5); w.say('The valve! Whack it!'); } else b.out += dt;
}
/** A hermit crab in a washing machine. Let him charge, get out of the way, and whack him while he is dizzy. */
class Snips extends Ent {
  constructor(w, d) { super(w, d); this.name = 'Sir Snips'; this.max = 4; this.hp = w.bossHp || 4; w.boss = this; this.r = 1.5; this.h = 2.2; this.state = 'idle'; this.st = -1; this.face = Math.PI; this.rings = []; this.balls = []; this.beaten = false; this.chain = 0; this.n = 0; this.drum = 0; this.hitT = 0; this.dir = [-1, 0]; }
  get rage() { return 4 - this.hp; }
  go(s) { this.state = s; this.st = 0; }
  update(dt, p) {
    const w = this.w, rage = this.rage; this.t += dt; this.st += dt; this.hitT = Math.max(0, this.hitT - dt); this.drum += dt * (this.state === 'spin' ? 22 : this.state === 'charge' ? 14 : 2);
    const look = k => { this.face = turnTo(this.face, Math.atan2(p.x - this.x, p.s - this.s), k, dt); };
    if (this.beaten) blowUp(this, dt, 'squawk');
    else if (this.state === 'idle') { look(4); this.x = damp(this.x, clamp(this.x, -4.5, 4.5) * .7, 1.5, dt); this.s = damp(this.s, Math.max(this.s, 9.5), 1.2, dt); if (this.st > 1.3 - rage * .2) { this.chain = rage >= 2 ? 1 : 0; this.go('aim'); w.sfx('snip'); } }
    else if (this.state === 'aim') { const T0 = (this.again ? .62 : 1.1) - rage * .05; if (this.st < T0 - .28) look(9); if (this.st > T0) { this.dir = [Math.cos(this.face), Math.sin(this.face)]; this.go('charge'); w.sfx('rumble'); } }
    else if (this.state === 'charge') {
      const v = 12.5 + rage * 1.3; this.s += this.dir[0] * v * dt; this.x += this.dir[1] * v * dt; if ((this.st * 60 | 0) % 5 === 0) w.fx('step', this.s - this.dir[0], this.x - this.dir[1], .1);
      if (Math.hypot(p.s - this.s, p.x - this.x) < 1.62 && p.y < 1.75) p.hurt('flat', this);
      const S = clamp(this.s, 1.9, 14), X = clamp(this.x, -5.3, 5.3); if (S !== this.s || X !== this.x) {
        this.s = S; this.x = X; w.sfx('crash', { v: .8 }); w.shake(.5); w.fx('dust', S, X, .2); if (rage >= 1) this.rings.push({ s: S, x: X, r: 1.2, hit: false });
        if (this.chain > 0) { this.chain--; this.again = true; this.go('aim'); } else { this.again = false; this.go('dizzy'); w.say('He is dizzy! Whack him!', 1.6); }
      }
    } else if (this.state === 'dizzy') { this.face += dt * 1.6; if (this.st > 3 - rage * .2) this.go('spin'); }
    else if (this.state === 'hurt') { this.face += dt * 9 * Math.max(0, 1 - this.st); if (this.st > 1.5) { if (this.hp <= 0) { this.beaten = true; this.st = 0; w.music('hush'); } else this.go('spin'); } }
    else if (this.state === 'spin') { look(3); if (this.st > .5 + this.n * (.6 - rage * .06) && this.n < 3 + rage) { this.n++; w.sfx('spit'); const a = .3 + Math.random() * .3; this.balls.push({ t: 0, T: 1.05, s0: this.s, x0: this.x, s1: clamp(p.s + p.vs * a, 1, 15), x1: clamp(p.x + p.vx * a, -6.3, 6.3), s: this.s, x: this.x, y: 1.6 }); } if (this.n >= 3 + rage && this.st > 1.4 + this.n * .6) { this.n = 0; this.go('idle'); } }
    for (const b of this.balls) { b.t += dt; const k = b.t / b.T; if (k < 1) { b.s = lerp(b.s0, b.s1, k); b.x = lerp(b.x0, b.x1, k); b.y = lerp(1.6, .3, k) + Math.sin(k * Math.PI) * 3.4; } else { b.gone = true; w.sfx('pop'); w.fx('pop', b.s1, b.x1, .5); if (Math.hypot(p.s - b.s1, p.x - b.x1) < 1.05 && p.y < 1.1) p.hurt('bump', { s: b.s1, x: b.x1 }); } }
    this.balls = this.balls.filter(b => !b.gone);
    for (const r of this.rings) { r.r += dt * 7; const d = Math.hypot(p.s - r.s, p.x - r.x); if (!r.hit && Math.abs(d - r.r) < .45 && p.y < .55) { r.hit = true; p.hurt('bump', r); } } this.rings = this.rings.filter(r => r.r < 20);
  }
  whack() { if (this.beaten || this.state === 'hurt') return; if (this.state === 'dizzy') this.hurt(); else this.w.sfx('clang'); }
  touch(p) { if (!this.beaten && this.state !== 'dizzy' && this.state !== 'hurt' && this.state !== 'charge') p.hurt('bump', this); }
  hurt() { if (this.beaten || this.state === 'hurt') return; this.hp--; this.w.bossHp = this.hp; this.hitT = 1.4; this.n = 0; this.go('hurt'); this.w.sfx('clang'); this.w.sfx('squawk', { p: .7 }); this.w.fx('star', this.s, this.x, 1.4); this.w.shake(.6); this.w.emit('bosshp', this.hp); }
  draw() {
    const w = this.w, run = this.state === 'charge', aim = this.state === 'aim', dizzy = this.state === 'dizzy', e = this.hitT > 0 && Math.sin(this.t * 40) > 0 ? [.8, .3, .2] : aim ? [.25 + .2 * Math.sin(this.t * 30), 0, 0] : null, j = aim ? Math.sin(this.t * 55) * .07 : 0;
    const m = this.mat(this.face, { sc: 1.25, x: j, y: run ? Math.abs(Math.sin(this.t * 24)) * .12 : 0, rz: dizzy ? Math.sin(this.t * 5) * .14 : this.beaten ? Math.sin(this.t * 30) * .06 : 0, rx: run ? .14 : 0 });
    if (this.out) { R.draw(Models.get('snipsShell'), this.mat(this.face, { sx: 1.3, sy: .55, sz: 1.3, rz: .3 }), [.4, .38, .4, 1]); if (this.out < 2.2) R.draw(Models.get('snipsBody'), this.mat(this.face, { sc: 1, s: this.out * 10, y: this.out * 9 - this.out * this.out * 4, rx: this.out * 9 })); }
    else {
      R.draw(Models.get('snipsShell'), m, null, e); R.draw(Models.get('snipsDoor'), Models.J(m, 0, 1.5, .84, 0, 0, this.drum), null, e); R.draw(Models.get('snipsBody'), Models.J(m, 0, 0, dizzy ? .1 : 0, 0, dizzy ? .15 : 0), null, e);
      for (const s of [-1, 1]) R.draw(Models.get('snipsClaw'), Models.J(m, s * .95, .7, .75, s * (run ? -.1 : .25), run ? -.1 : aim ? -1.1 + Math.sin(this.t * 30) * .1 : dizzy ? .5 : -.45 + Math.sin(this.t * 3 + s) * .15, s * .15), null, e);
    }
    if (dizzy) for (let i = 0; i < 5; i++) { const a = this.t * 4 + i * 1.257, p = w.path.at(this.s + Math.cos(a) * 1.3, this.x + Math.sin(a) * 1.3, 3.5, P0); R.sprite(p.x, p.y, p.z, .24, [1, .9, .4], T.STAR, true, this.t * 3); }
    for (const b of this.balls) { const p = w.path.at(b.s, b.x, b.y, P0); R.glass(Models.get('bubble'), M4.trs(p.x, p.y, p.z, b.t * 4, 0, 0, .55), [1, 1, 1, .9], true); const g = w.path.at(b.s1, b.x1, 0, P0); R.shadow(g.x, g.y, g.z, lerp(.4, 1.1, b.t / b.T), .6); }
    for (const r of this.rings) { const p = w.path.at(r.s, r.x, .05, P0); R.glass(Models.get('ring'), M4.trs(p.x, p.y, p.z, 0, 0, 0, r.r, 1.2, r.r), [1, 1, 1, .9], true); }
    if (!this.out) { const g = w.path.at(this.s, this.x, 0, P0); R.shadow(g.x, g.y, g.z, 2, .55); }
  }
}

Object.assign(KINDS, { belt: Belt, jet: Jet, fan: Fan, crab: Crab, bear: DropBear, spitter: Spitter, emu: Emu, snips: Snips });
