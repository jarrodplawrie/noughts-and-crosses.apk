'use strict';
/* All sound is made here: a few instruments are worked out once as short samples, then a small
   sequencer plays them, much as the old consoles did. Tunes are written for this game. */

const Sound = (() => {
  const SR = 22050; let ac, master, musicBus, sfxBus, echo, bufs = {}, song = null, step = 0, nextT = 0, timer = 0, want = null, on = { music: true, sfx: true };
  const wave = (sec, f) => { const n = sec * SR | 0, b = new AudioBuffer({ length: n, sampleRate: SR, numberOfChannels: 1 }), d = b.getChannelData(0); let s = {}; for (let i = 0; i < n; i++) d[i] = clamp(f(i / SR, i, s), -1, 1) * Math.min(1, (n - i) / 200); return b; };
  const sin = (f, t) => Math.sin(TAU * f * t), noise = () => Math.random() * 2 - 1, C4 = 261.63, C2 = 65.41;

  const INST = {   // each is recorded at its own C; `mid` is that note's number
    mar: { mid: 60, make: () => wave(.7, t => .8 * sin(C4, t) * Math.exp(-6 * t) + .32 * sin(C4 * 3.93, t) * Math.exp(-17 * t) + .12 * sin(C4 * 9.2, t) * Math.exp(-40 * t) + (t < .004 ? noise() * .3 : 0)) },
    bell: { mid: 72, make: () => wave(1.2, t => .45 * sin(C4 * 2, t) * Math.exp(-3.5 * t) + .25 * sin(C4 * 5.52, t) * Math.exp(-6 * t) + .15 * sin(C4 * 8.1, t) * Math.exp(-10 * t)) },
    bass: { mid: 36, make: () => wave(.6, t => { let v = 0; for (let n = 1; n < 8; n++) v += sin(C2 * n, t) / n * Math.exp(-t * (2.5 + n * 1.8)); return v * .75 * Math.min(1, t * 400); }) },
    didge: { mid: 36, make: () => wave(1.1, t => { let v = 0; const w = .5 + .5 * Math.sin(t * 17); for (let n = 1; n < 14; n++) { const f = n * C2, k = Math.exp(-Math.pow((f - 260 - w * 420) / 190, 2)) + (n < 3 ? .5 : .06); v += sin(f, t) / Math.sqrt(n) * k; } return v * .5 * Math.min(1, t * 20) * Math.min(1, (1.1 - t) * 6); }) },
    pluck: { mid: 60, make: () => wave(.8, (t, i, s) => { const N = Math.round(SR / C4); if (!s.b) { s.b = Array.from({ length: N }, noise); s.p = 0; } const k = i % N, j = (k + 1) % N, v = s.b[k]; s.b[k] = (s.b[k] + s.b[j]) * .4965; return v * .8; }) },
    pipe: { mid: 72, make: () => wave(.75, (t, i, s) => { s.n = (s.n || 0) * .8 + noise() * .2; const e = Math.min(1, t * 22) * Math.exp(-1.6 * t), v = 1 + .004 * Math.sin(t * 34); return e * (.6 * sin(C4 * 2 * v, t) + .12 * sin(C4 * 4 * v, t) + .05 * sin(C4 * 6, t) + s.n * .5); }) },
    reed: { mid: 60, make: () => wave(.5, t => { let v = 0; for (let n = 1; n < 10; n++) v += (sin(C4 * n * 1.003, t) + sin(C4 * n * .997, t)) / (n & 1 ? n : n * 2.4); return v * .3 * Math.min(1, t * 60) * Math.exp(-2.5 * t); }) },
    saw: { mid: 60, make: () => wave(.5, t => { let v = 0; for (let n = 1; n < 14; n++) v += sin(C4 * n, t) / n * Math.exp(-t * n * .7); return v * .45 * Math.min(1, t * 200); }) },
    pan: { mid: 72, make: () => wave(.8, t => (.5 * sin(C4 * 2, t) * Math.exp(-4.5 * t) + .3 * sin(C4 * 4.01, t + .0004 * Math.sin(t * 40)) * Math.exp(-7 * t) + .14 * sin(C4 * 6.02, t) * Math.exp(-12 * t)) * Math.min(1, t * 500)) },
    twang: { mid: 60, make: () => wave(.7, t => { let v = 0; const b = C4 * (1 + .012 * Math.exp(-t * 14)); for (let n = 1; n < 12; n++) v += Math.sin(n * 1.9) * sin(b * n, t) / Math.sqrt(n) * Math.exp(-t * (3 + n * 1.3)); return v * .5 * Math.min(1, t * 600); }) },
    brass: { mid: 60, make: () => wave(.55, t => { let v = 0; const o = Math.min(1, t * 26); for (let n = 1; n < 12; n++) v += sin(C4 * n * (1 + .002 * Math.sin(t * 32)), t) / n * Math.pow(o, n * .7); return v * .42 * o * Math.exp(-1.6 * t); }) },
    kick: { make: () => wave(.3, t => Math.sin(TAU * (48 * t + 9 * (1 - Math.exp(-t * 32)))) * Math.exp(-11 * t)) },
    snare: { make: () => wave(.2, t => noise() * .55 * Math.exp(-22 * t) + sin(185, t) * .5 * Math.exp(-28 * t)) },
    hat: { make: () => wave(.07, (t, i, s) => { const n = noise(), v = n - (s.p || 0); s.p = n; return v * .35 * Math.exp(-60 * t); }) },
    shake: { make: () => wave(.1, (t, i, s) => { const n = noise(), v = n - (s.p || 0); s.p = n; return v * .28 * Math.min(1, t * 60) * Math.exp(-34 * t); }) },
    tom: { make: () => wave(.35, t => Math.sin(TAU * (105 * t + 4 * (1 - Math.exp(-t * 18)))) * Math.exp(-9 * t) * .9) },
    clave: { make: () => wave(.08, t => sin(1900, t) * Math.exp(-55 * t) * .5) },
  };

  /* Effects: [seconds, function of time]. Sweeps are written as phase so they stay smooth. */
  const sweep = (a, b, k) => t => TAU * (b * t + (a - b) * (1 - Math.exp(-k * t)) / k), sq = x => Math.sign(Math.sin(x));
  const FXS = {
    jump: [.2, t => Math.sin(sweep(260, 760, 9)(t)) * .5 * Math.exp(-9 * t)], hop: [.24, t => (Math.sin(sweep(900, 1700, 14)(t)) * .4 + Math.sin(sweep(300, 1100, 12)(t)) * .3) * Math.exp(-13 * t)],
    land: [.09, t => (noise() * .25 + sin(95, t) * .5) * Math.exp(-40 * t)], whack: [.24, (t, i, s) => { s.v = (s.v || 0) + (noise() - (s.v || 0)) * (.12 + .5 * Math.sin(t / .24 * Math.PI)); return s.v * 1.1 * Math.sin(t / .24 * Math.PI); }],
    thwack: [.25, t => (noise() * .5 * Math.exp(-40 * t) + Math.sin(sweep(520, 120, 16)(t)) * .7 * Math.exp(-12 * t))], squash: [.28, t => Math.sin(sweep(700, 150, 12)(t) + Math.sin(t * 90) * 2) * .55 * Math.exp(-9 * t)],
    bounce: [.16, t => Math.sin(sweep(220, 520, 14)(t)) * .4 * Math.exp(-13 * t)], boing: [.5, t => Math.sin(sweep(140, 430, 7)(t) + Math.sin(t * 75) * 1.6 * Math.exp(-4 * t)) * .6 * Math.exp(-5 * t)],
    smash: [.36, (t, i) => (noise() * .5 * Math.exp(-26 * t) + (sin(1900, t) + sin(2730, t) + sin(3510, t)) * .11 * Math.exp(-17 * t) + (t > .06 ? noise() * .2 * Math.exp(-30 * (t - .06)) : 0))], opal: [.34, t => (sin(1318, t) * .3 + sin(1976, t) * (t > .05 ? .32 : 0) + sin(3952, t) * .08) * Math.exp(-10 * t)],
    pling: [.3, t => sin(880, t) * .4 * Math.exp(-11 * t)], bubble: [.5, t => Math.sin(sweep(260, 980, 3)(t) + Math.sin(t * 42) * 1.2) * .45 * Math.exp(-4 * t)], pop: [.3, t => (noise() * .6 * Math.exp(-50 * t) + Math.sin(sweep(1400, 200, 20)(t)) * .5 * Math.exp(-14 * t))],
    life: [.9, t => { const n = [523, 659, 784, 1047, 1319][Math.min(4, t / .09 | 0)], u = t < .36 ? t % .09 : t - .36; return (sin(n, t) * .35 + sin(n * 2, t) * .15) * Math.exp(-(t < .36 ? 9 : 5) * u); }], bell: [1.3, t => (sin(660, t) * .35 + sin(1663, t) * .2 + sin(2475, t) * .12 + sin(3900, t) * .05) * Math.exp(-3.4 * t) + (t > .22 ? (sin(880, t) * .3 + sin(2217, t) * .14) * Math.exp(-4 * (t - .22)) : 0)],
    ouch: [.55, t => sq(sweep(620, 110, 5)(t) + Math.sin(t * 55) * 1.4) * .24 * Math.exp(-4 * t)], glug: [.8, t => Math.sin(sweep(420, 90, 3)(t) + Math.sin(t * 48) * 3) * .5 * Math.exp(-2.5 * t) * (Math.sin(t * 38) > -.3 ? 1 : .1)], fall: [1.1, t => Math.sin(sweep(1150, 160, 1.7)(t)) * .32 * Math.min(1, (1.1 - t) * 4)],
    zapped: [.7, t => (sq(TAU * 110 * t) * .2 + noise() * .22) * (Math.sin(t * 190) > 0 ? 1 : .15) * Math.exp(-2.5 * t)], zap: [.4, t => (sq(TAU * 84 * t) * .12 + noise() * .16) * (Math.sin(t * 230) > -.2 ? 1 : .2) * Math.exp(-5 * t)], boom: [.9, (t, i, s) => { s.v = (s.v || 0) * .86 + noise() * .32; return (s.v * 1.1 + sin(48, t) * .6) * Math.exp(-5 * t); }],
    stomp: [.4, (t, i, s) => { s.v = (s.v || 0) * .8 + noise() * .3; return (s.v + Math.sin(sweep(130, 38, 14)(t)) * .9) * Math.exp(-11 * t); }], clang: [.5, t => (sin(412, t) + sin(1063, t) * .7 + sin(1711, t) * .5) * .25 * Math.exp(-9 * t)], tick: [.06, t => sin(1500, t) * .5 * Math.exp(-50 * t)],
    fizz: [.5, (t, i, s) => { const n = noise(), v = n - (s.p || 0); s.p = n; return v * .35 * Math.min(1, t * 40) * Math.exp(-4 * t) + Math.sin(sweep(300, 1400, 5)(t)) * .25 * Math.exp(-5 * t); }], croak: [.24, t => sq(TAU * 92 * t) * .16 * (Math.sin(t * 210) > 0 ? 1 : .25) * Math.sin(t / .24 * Math.PI)], warble: [.5, t => Math.sin(TAU * 1500 * t + Math.sin(t * 60) * 9) * .14 * Math.sin(t / .5 * Math.PI)],
    creak: [.3, t => sq(sweep(190, 260, 6)(t) + noise() * .8) * .12 * Math.sin(t / .3 * Math.PI)], rumble: [.9, (t, i, s) => { s.v = (s.v || 0) * .93 + noise() * .2; return s.v * 1.2 * Math.sin(t / .9 * Math.PI); }], rails: [.9, t => (noise() * .1 + sin(310, t) * .1) * (Math.sin(t * 62) > .3 ? 1 : .2) * Math.sin(t / .9 * Math.PI)],
    horn: [1, t => (sq(TAU * 147 * t) + sq(TAU * 185 * t)) * .17 * Math.min(1, t * 30) * Math.min(1, (1 - t) * 5)], crash: [1.3, (t, i, s) => { s.v = (s.v || 0) * .7 + noise() * .4; return (s.v + (sin(260, t) + sin(417, t) + sin(803, t)) * .2) * Math.exp(-3.4 * t); }], squawk: [.5, t => sq(sweep(950, 420, 5)(t) + Math.sin(t * 130) * 2.5) * .24 * Math.sin(Math.min(1, t / .5) * Math.PI)],
    throw: [.3, t => Math.sin(sweep(300, 900, 4)(t)) * .3 * Math.sin(t / .3 * Math.PI)], bonk: [.14, t => sin(190, t) * .6 * Math.exp(-28 * t)], flush: [2.2, (t, i, s) => { const k = .05 + .25 * Math.sin(Math.min(1, t / 2.2) * Math.PI); s.v = (s.v || 0) + (noise() - (s.v || 0)) * k; return (s.v * 1.5 + Math.sin(sweep(160, 420, .8)(t) + Math.sin(t * 31) * 2) * .14) * Math.sin(Math.min(1, t / 2.2) * Math.PI); }],
    steam: [1.05, (t, i, s) => { const n = noise(), v = n - (s.p || 0); s.p = n; return v * .32 * Math.min(1, t * 30) * Math.min(1, (1.05 - t) * 5); }], gush: [.8, (t, i, s) => { s.v = (s.v || 0) + (noise() - (s.v || 0)) * (.08 + .3 * Math.min(1, t * 3)); return s.v * 1.1 * Math.sin(t / .8 * Math.PI); }],
    snip: [.2, t => (sin(2300, t) + sin(3460, t) * .6) * .2 * (Math.exp(-60 * t) + (t > .09 ? Math.exp(-50 * (t - .09)) : 0))], growl: [.45, t => sq(sweep(120, 70, 4)(t) + Math.sin(t * 170) * 1.2) * .2 * Math.sin(t / .45 * Math.PI)], spit: [.22, t => (noise() * .3 * Math.exp(-30 * t) + Math.sin(sweep(260, 720, 12)(t)) * .4 * Math.exp(-12 * t))],
    splat: [.3, (t, i, s) => { s.v = (s.v || 0) * .75 + noise() * .35; return (s.v + Math.sin(sweep(380, 90, 14)(t)) * .5) * Math.exp(-13 * t); }], honk: [.5, t => (sq(sweep(150, 118, 5)(t)) * .14 + Math.sin(sweep(300, 236, 5)(t) + Math.sin(t * 90) * .8) * .3) * (t < .2 ? Math.sin(t / .2 * Math.PI) : t < .25 ? 0 : Math.sin((t - .25) / .25 * Math.PI))],
    ui: [.1, t => sin(740, t) * .35 * Math.exp(-32 * t)], ok: [.22, t => (t < .07 ? sin(740, t) : sin(1110, t)) * .35 * Math.exp(-11 * (t % .07 + (t > .07 ? t - .07 : 0)))],
  };

  /* Tunes. `chords` are scale steps, one a bar. Riffs (`r`) follow the chord; leads (`l`) are written bar by bar.
     Sixteen places to a bar; a dot is a rest; drums use x for a hit and o for a soft one. */
  const MIX = [0, 2, 4, 5, 7, 9, 10], DOR = [0, 2, 3, 5, 7, 9, 10], MIN = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11], MAJ = [0, 2, 4, 5, 7, 9, 11];
  const SONGS = {
    title: { bpm: 104, key: 50, scale: MIX, swing: .1, chords: [0, 0, 6, 3, 0, 0, 3, 4], parts: [
      ['didge', .34, 0, 'r', '0 . . . . . . . 0 . . . . . . .'], ['bass', .5, 0, 'r', '0 . . . . . 0 . . . 4 . 0 . . .'], ['mar', .3, 1, 'r', '0 . 4 . 2 . 4 . 0 . 4 . 5 . 4 .'],
      ['pluck', .42, 1, 'l', '4 . . 2 . . 0 . . . 2 . 4 . . .|5 . . 4 . . 2 . 0 . . . . . . .|3 . . 5 . . 6 . 8 . . 6 . . 5 .|5 . . . 3 . 5 . . . . . . . . .|7 . . 5 . . 4 . . . 2 . 4 . . .|5 . 4 . 2 . 0 . 2 . . . . . . .|3 . 5 . 7 . . 5 . . 3 . 5 . . .|4 . . 6 . . 8 . . . . . . . . .'],
      ['kick', .55, 0, 'd', 'x . . . . . . . x . . . . . . .'], ['shake', .5, 0, 'd', '. . x . . . x . . . x . . . x o'], ['clave', .2, 0, 'd', 'x . . x . . x . . . x . x . . .']] },
    creek: { bpm: 120, key: 50, scale: MIX, swing: .14, chords: [0, 0, 3, 0, 4, 3, 0, 4], parts: [
      ['bass', .6, 0, 'r', '0 . . 0 . . 4 . 0 . . 2 . 4 . .'], ['mar', .34, 1, 'r', '0 . 2 . 4 . 2 0 . 2 . 4 . 2 4 .'],
      ['pluck', .42, 1, 'l', '4 . . 5 4 . 2 . 0 . . 2 . . . .|2 . 4 . 5 . 7 . 5 . 4 . 2 . . .|5 . . 7 5 . 3 . 5 . . 3 . . 2 .|0 . . . 2 . 4 . 0 . . . . . . .|4 . 6 . 8 . 6 . 4 . . 6 . . . .|7 . 5 . 3 . 5 . 7 . . 5 . 3 . .|4 . 2 . 0 . 2 . 4 . 5 . 4 . 2 .|1 . . 1 . . 2 . 1 . . . . . . .', 'a'],
      ['pipe', .3, 1, 'l', '. . . . 7 . . . . . 9 . 8 . 7 .|4 . . . . . . . . . . . 5 . 4 .|3 . . . . . 5 . . . 7 . . . 5 .|4 . . . . . . . . . . . . . . .|8 . . . . . 6 . . . 4 . . . 6 .|7 . . . . . 5 . . . 3 . . . . .|4 . . . 5 . . . 7 . . . 9 . . .|8 . . . . . . . . . . . . . . .', 'b'],
      ['kick', .7, 0, 'd', 'x . . . . . x . . . x . . . . .'], ['tom', .4, 0, 'd', '. . . . x . . . . . . . x . . o'], ['shake', .55, 0, 'd', 'x . o . x . o . x . o . x . o o'], ['clave', .22, 0, 'd', 'x . . x . . x . . . x . x . . .']] },
    mine: { bpm: 102, key: 45, scale: DOR, swing: .08, chords: [0, 0, 3, 3, 0, 0, 5, 4], parts: [
      ['bass', .62, 0, 'r', '0 . . . . 0 . . 2 . . . 4 . . .'], ['mar', .3, 2, 'r', '0 . . 4 . . 2 . . 4 . . 7 . 4 .'], ['didge', .22, 0, 'r', '0 . . . . . . . . . . . . . . .'],
      ['bell', .26, 2, 'l', '4 . . . . . 2 . . . . . . . . .|0 . . . . . . . . . 2 . 4 . . .|5 . . . . . 3 . . . . . . . . .|3 . . . 5 . . . 7 . . . . . . .|4 . . . . . 7 . . . . . 6 . . .|4 . . . . . . . . . . . . . . .|5 . . . 7 . . . 9 . . . 7 . . .|8 . . . . . . . . . . . . . . .'],
      ['pipe', .24, 1, 'l', '. . . . . . . . 4 . 5 . 4 . 2 .|0 . . . . . . . . . . . . . . .|. . . . . . . . 5 . 6 . 7 . 5 .|3 . . . . . . . . . . . . . . .|. . . . . . . . 7 . 6 . 4 . 2 .|4 . . . . . . . . . . . . . . .|5 . . . . . 4 . 2 . . . . . . .|1 . . . . . . . . . . . . . . .', 'b'],
      ['kick', .6, 0, 'd', 'x . . . . . . x . . x . . . . .'], ['clave', .34, 0, 'd', '. . . . x . . . . . . . x . . x'], ['shake', .35, 0, 'd', '. . x . . . x . . . x . . . x .'], ['tom', .4, 0, 'd', '. . . . . . . . . . . . . x . x']] },
    farm: { bpm: 164, key: 55, scale: MAJ, swing: 0, chords: [0, 0, 3, 0, 5, 1, 4, 4], parts: [
      ['bass', .62, -1, 'r', '0 . . . 4 . . . 0 . . . 4 . 2 .'], ['pluck', .36, 0, 'r', '0 2 4 7 2 4 0 4 0 2 4 7 4 2 4 2'],
      ['reed', .28, 1, 'l', '4 . 4 . 2 . 4 . 7 . . . 4 . . .|2 . 2 . 0 . 2 . 4 . . . . . . .|5 . 5 . 3 . 5 . 7 . . . 9 . . .|7 . 5 . 4 . 2 . 4 . . . . . . .|5 . 7 . 9 . 7 . 5 . . . 2 . . .|3 . 5 . 8 . 5 . 3 . . . 1 . . .|4 . 6 . 8 . 6 . 4 . 6 . 8 . 10 .|11 . . . 8 . . . 6 . . . . . . .', 'a'],
      ['pipe', .28, 0, 'l', '7 . . . . . 9 . 7 . . . 4 . . .|. . . . 2 . 4 . 7 . . . . . . .|10 . . . . . 9 . 7 . . . 5 . . .|4 . . . . . . . . . . . . . . .|9 . . . . . 7 . 5 . . . 7 . . .|8 . . . . . 5 . 3 . . . . . . .|4 . . . 6 . . . 8 . . . 6 . . .|4 . . . . . . . . . . . . . . .', 'b'],
      ['kick', .66, 0, 'd', 'x . . . x . . . x . . . x . . .'], ['snare', .34, 0, 'd', 'o . x . o . x o o . x . o . x o'], ['hat', .3, 0, 'd', 'x x x x x x x x x x x x x x x x']] },
    storm: { bpm: 134, key: 40, scale: MIN, swing: 0, chords: [0, 0, 5, 6, 0, 0, 3, 4], parts: [
      ['bass', .6, 1, 'r', '0 . 0 . 7 . 0 . 0 . 0 7 . 0 4 .'], ['mar', .28, 2, 'r', '0 . . 2 . . 4 . . 7 . . 4 . 2 .'],
      ['saw', .2, 1, 'l', '0 . . . . . 2 . 4 . . . . . 3 .|2 . . . . . 0 . . . . . . . . .|5 . . . . . 4 . 2 . . . 4 . . .|6 . . . . . 4 . 6 . . . 8 . . .|7 . . . . . 4 . 2 . . . . . 3 .|4 . . . . . . . 2 . . . 0 . . .|3 . . . 5 . . . 7 . . . 5 . . .|8 . . . 6 . . . 4 . . . . . . .'],
      ['bell', .2, 2, 'l', '. . 4 . . . . . . . 7 . . . . .|. . 4 . . . 2 . . . . . . . . .|. . 5 . . . . . . . 7 . . . . .|. . 6 . . . 8 . . . . . . . . .|. . 4 . . . . . . . 9 . . . . .|. . 7 . . . 4 . . . . . . . . .|. . 5 . . . . . . . 3 . . . . .|. . 4 . . . 6 . . . 8 . . . . .', 'b'],
      ['kick', .72, 0, 'd', 'x . . . . . x . x . . . . . . .'], ['snare', .4, 0, 'd', '. . . . x . . . . . . . x . . o'], ['hat', .32, 0, 'd', 'x . x . x . x x x . x . x . x .'], ['tom', .45, 0, 'd', '. . . . . . . . . . . x . x . .']] },
    boss: { bpm: 128, key: 48, scale: HAR, swing: 0, chords: [0, 0, 4, 0, 3, 0, 4, 0], parts: [
      ['bass', .7, -1, 'r', '0 . . . 4 . . . 0 . . . 4 . . 4'], ['reed', .2, 0, 'r', '. . 2 . . . 2 . . . 2 . . 4 2 .'], ['reed', .2, 0, 'r', '. . 4 . . . 4 . . . 4 . . 7 4 .'],
      ['saw', .24, 1, 'l', '0 . 0 1 2 . . . 4 . . 3 2 . 1 .|0 . . . . . 2 . 0 . . . . . . .|4 . 4 5 6 . . . 8 . . 6 5 . 4 .|7 . . . 4 . . . 2 . . . . . . .|3 . 3 4 5 . . . 7 . . 5 4 . 3 .|2 . . . 4 . . . 7 . . . . . . .|6 . 5 . 4 . 3 . 1 . 3 . 4 . 6 .|7 . . . 4 . . . 0 . . . . . . .'],
      ['kick', .7, 0, 'd', 'x . . . . . . . x . . . . . x .'], ['snare', .42, 0, 'd', '. . . . x . . x . . . . x . x .'], ['hat', .26, 0, 'd', '. . x . . . x . . . x . . . x .'], ['tom', .4, 0, 'd', '. . . x . . . . . . . x . . . .']] },
    beach: { bpm: 126, key: 53, scale: MAJ, swing: .12, chords: [0, 3, 4, 0, 5, 3, 4, 4], parts: [
      ['bass', .6, 0, 'r', '0 . . 0 . . 4 . . . 0 . 2 . 4 .'], ['mar', .24, 1, 'r', '0 . 4 2 . 4 . 2 0 . 4 2 . 4 . 2'],
      ['pan', .46, 1, 'l', '4 . 2 . 4 . 7 . . 4 . 2 4 . . .|5 . 3 . 5 . 7 . . 5 . 3 5 . . .|6 . 4 . 6 . 8 . . 6 . 4 6 . . .|7 . . 4 . . 2 . 0 . . . . . . .|5 . 7 . 9 . 7 . . 5 . 7 9 . . .|7 . 5 . 3 . 5 . . 7 . 5 3 . . .|4 . 6 . 8 . 6 . 4 . 6 . 8 . 9 .|8 . . 6 . . 4 . 1 . . . . . . .', 'a'],
      ['pipe', .28, 0, 'l', '7 . . . . . 9 . 7 . . . 4 . . .|5 . . . . . . . 7 . . . 5 . . .|6 . . . . . 8 . 6 . . . 4 . . .|4 . . . . . . . . . . . 2 . 4 .|9 . . . . . 7 . 5 . . . 7 . . .|10 . . . . . 9 . 7 . . . 5 . . .|8 . . . 9 . . . 8 . . . 6 . . .|8 . . . . . . . . . . . . . . .', 'b'],
      ['kick', .62, 0, 'd', 'x . . . . . x . x . . . . . x .'], ['clave', .26, 0, 'd', 'x . . x . . x . . . x . x . . .'], ['shake', .5, 0, 'd', 'x . o x . o x . x . o x . o x o'], ['tom', .34, 0, 'd', '. . . . x . . . . . . . x . x .']] },
    snow: { bpm: 116, key: 57, scale: MAJ, swing: .18, chords: [0, 5, 3, 4, 0, 5, 1, 4], parts: [
      ['bass', .55, -1, 'r', '0 . . . 4 . . . 0 . . . 4 . 2 .'], ['pluck', .26, 0, 'r', '. . 2 . . . 4 . . . 2 . . . 4 .'], ['bell', .16, 1, 'r', '0 . 4 . 2 . 4 . 7 . 4 . 2 . 4 .'],
      ['bell', .34, 1, 'l', '7 . . 4 . . 2 . 4 . . . . . . .|5 . . 7 . . 9 . 7 . . . . . . .|5 . . 3 . . 5 . 7 . . 5 . . 3 .|4 . . . 6 . . . 8 . . . . . . .|9 . . 7 . . 4 . 7 . . . . . . .|5 . . 2 . . 5 . 9 . . . 7 . . .|8 . . 5 . . 3 . 5 . . 3 . . 1 .|4 . . . 1 . . . 4 . . . . . . .', 'a'],
      ['pipe', .28, 0, 'l', '4 . . . . . . . 7 . . . 4 . . .|5 . . . . . 4 . 2 . . . . . . .|3 . . . . . 5 . 7 . . . 5 . . .|6 . . . . . . . 4 . . . . . . .|7 . . . . . 9 . 11 . . . 9 . . .|9 . . . . . 7 . 5 . . . . . . .|5 . . . . . 3 . 1 . . . 3 . . .|4 . . . . . . . . . . . . . . .', 'b'],
      ['kick', .5, 0, 'd', 'x . . . . . . . x . . . . . o .'], ['shake', .6, 0, 'd', 'x . o . x . o . x . o . x . x o'], ['clave', .18, 0, 'd', '. . . . x . . . . . . . x . . x']] },
    emu: { bpm: 178, key: 52, scale: MIX, swing: 0, chords: [0, 0, 6, 0, 3, 0, 6, 0], parts: [
      ['bass', .62, 0, 'r', '0 . . . 4 . . . 0 . . . 4 . 2 .'], ['pluck', .32, 1, 'r', '0 . 2 4 2 . 4 2 0 . 2 4 2 . 4 7'],
      ['twang', .4, 1, 'l', '0 . . . 2 . . . 4 . . 2 . . 4 .|7 . . . . . 6 . 4 . . . . . . .|6 . . . 4 . . . 3 . . 1 . . 3 .|4 . . . . . . . . . 2 . 1 . 0 .|3 . . . 5 . . . 7 . . 5 . . 7 .|9 . . . . . 7 . 4 . . . . . . .|8 . . . 6 . . . 3 . . 1 . . 3 .|0 . . . . . . . . . . . . . . .', 'a'],
      ['brass', .26, 1, 'l', '7 . . . 7 . . 6 7 . . . 9 . . .|7 . . . . . . . 4 . . . . . . .|6 . . . 6 . . 5 6 . . . 8 . . .|7 . . . . . . . . . . . . . . .|10 . . . 10 . . 9 7 . . . 5 . . .|4 . . . . . . . 7 . . . . . . .|8 . . . 6 . . . 3 . . . 6 . . .|7 . . . . . . . . . . . . . . .', 'b'],
      ['clave', .3, 0, 'd', 'x . o x x . o x x . o x x . o x'], ['kick', .62, 0, 'd', 'x . . . x . . . x . . . x . . .'], ['snare', .28, 0, 'd', '. . x . . . x . . . x . . . x x'], ['shake', .4, 0, 'd', 'x . x x x . x x x . x x x . x x']] },
    canopy: { bpm: 98, key: 47, scale: DOR, swing: .1, chords: [0, 0, 3, 0, 5, 4, 3, 4], parts: [
      ['didge', .26, 0, 'r', '0 . . . . . . . 0 . . . . . . .'], ['bass', .5, 0, 'r', '0 . . . . . 4 . . . 0 . . . 2 .'], ['mar', .32, 1, 'r', '0 . 4 . 7 . 4 2 . 4 . 2 7 . 4 .'],
      ['pipe', .32, 1, 'l', '4 . . . . . 5 . 4 . 2 . 0 . . .|. . . . 2 . 4 . 7 . . . . . . .|5 . . . . . 7 . 5 . 3 . 2 . . .|4 . . . . . . . . . . . . . . .|7 . . . . . 9 . 7 . 5 . 4 . . .|6 . . . 4 . . . 1 . . . . . . .|3 . . . 5 . . . 7 . . . 9 . . .|8 . . . . . . . . . . . . . . .'],
      ['bell', .2, 2, 'l', '. . 7 . . . . . . . 4 . . . . .|. . . . . . 9 . . . . . 7 . . .|. . 5 . . . . . . . 7 . . . . .|. . . . . . 4 . . . . . 2 . . .|. . 9 . . . . . . . 7 . . . . .|. . . . . . 8 . . . . . 6 . . .|. . 7 . . . . . . . 5 . . . . .|. . . . . . 8 . . . . . . . . .', 'b'],
      ['tom', .5, 0, 'd', 'x . . o . . x . . o . . x . o .'], ['clave', .24, 0, 'd', '. . x . . . . x . . x . . . . .'], ['shake', .42, 0, 'd', 'o . x . o . x . o . x . o . x o']] },
    drains: { bpm: 110, key: 43, scale: MIN, swing: .16, chords: [0, 0, 5, 4, 0, 3, 5, 4], parts: [
      ['bass', .66, 0, 'r', '0 . . 0 . 1 . 2 . . 0 . . . 4 .'], ['mar', .24, 1, 'r', '. . 4 . . . 2 . . . 4 . . 7 . .'],
      ['reed', .22, 1, 'l', '0 . 2 . 4 . . . 3 . 2 . 0 . . .|. . . . 4 . 3 . 2 . . . . . . .|5 . 4 . 2 . . . 5 . 7 . 5 . . .|4 . . . . . 6 . 4 . . . 1 . . .|7 . 4 . 2 . . . 4 . 2 . 0 . . .|3 . . . 5 . . . 7 . 5 . 3 . . .|5 . 7 . 9 . . . 7 . 5 . 2 . . .|4 . . . 3 . . . 1 . . . . . . .', 'a'],
      ['bell', .28, 1, 'l', '. . . . 7 . . . . . . . . . 4 .|. . . . . . . . 9 . . . . . . .|. . . . 5 . . . . . . . . . 9 .|. . . . . . . . 8 . . . . . . .|. . . . 7 . . . . . . . . . 11 .|. . . . . . . . 10 . . . . . . .|. . . . 9 . . . . . . . . . 7 .|. . . . . . . . 6 . . . . . . .'],
      ['kick', .62, 0, 'd', 'x . . . . . . x . . x . . . . .'], ['snare', .26, 0, 'd', '. . . . x . . . . . . . x . . o'], ['clave', .26, 0, 'd', '. . x . . x . . . . x . . . . x'], ['hat', .26, 0, 'd', 'x . x . x . x . x . x . x . x x']] },
    works: { bpm: 140, key: 45, scale: DOR, swing: 0, chords: [0, 0, 1, 0, 0, 3, 4, 4], parts: [
      ['bass', .66, 0, 'r', '0 . 0 0 . 0 . 0 0 . 0 0 . 4 . 2'], ['saw', .15, 1, 'r', '0 . 4 . 0 . 4 . 0 . 4 . 2 . 4 .'],
      ['brass', .28, 1, 'l', '0 . . 2 . . 4 . . . 4 . 5 . 4 .|2 . . . . . 0 . . . . . . . . .|1 . . 3 . . 5 . . . 5 . 7 . 5 .|4 . . . . . . . . . . . . . . .|7 . . 4 . . 2 . . . 4 . 7 . 9 .|10 . . . 9 . . . 7 . . . 5 . . .|8 . . 6 . . 4 . . . 6 . 8 . 6 .|4 . . . 6 . . . 8 . . . . . . .', 'a'],
      ['bell', .22, 1, 'l', '7 . 7 . . . . . 9 . 7 . . . . .|4 . 4 . . . . . 7 . 4 . . . . .|8 . 8 . . . . . 10 . 8 . . . . .|7 . . . . . . . . . . . . . . .|11 . 11 . . . . . 9 . 7 . . . . .|10 . 10 . . . . . 7 . 5 . . . . .|8 . . 6 . . 4 . . . 6 . . . 8 .|8 . . . . . . . . . . . . . . .', 'b'],
      ['kick', .72, 0, 'd', 'x . . . x . . . x . . . x . . .'], ['snare', .36, 0, 'd', '. . . . x . . . . . . . x . . .'], ['clave', .34, 0, 'd', 'x . x . . . x . x . . x . . x .'], ['hat', .34, 0, 'd', '. . x . . . x . . . x . . . x x'], ['tom', .46, 0, 'd', '. . . . . . . x . . . . . . x x']] },
    roll: { bpm: 170, key: 50, scale: HAR, swing: 0, chords: [0, 0, 3, 4, 0, 5, 3, 4], parts: [
      ['bass', .68, -1, 'r', '0 . . . 4 . . . 0 . . . 4 . 2 .'], ['pluck', .3, 0, 'r', '0 2 4 2 7 4 2 4 0 2 4 2 7 4 2 4'],
      ['reed', .27, 1, 'l', '4 . 3 . 4 . . . 7 . . . 4 . . .|2 . 1 . 2 . . . 4 . . . 0 . . .|3 . 2 . 3 . . . 5 . . . 7 . . .|6 . . . 4 . . . 8 . . . . . . .|7 . 6 . 7 . . . 9 . . . 7 . . .|5 . 4 . 5 . . . 9 . . . 7 . . .|5 . 3 . 5 . 7 . 10 . . . 7 . . .|8 . 6 . 4 . 3 . 1 . . . . . . .', 'a'],
      ['brass', .26, 1, 'l', '0 . . . 2 . . . 4 . . . 7 . . .|4 . . . . . . . 2 . . . . . . .|5 . . . 3 . . . 7 . . . 5 . . .|4 . . . . . . . 6 . . . . . . .|7 . . . 9 . . . 11 . . . 9 . . .|9 . . . . . . . 7 . . . . . . .|10 . . . 7 . . . 5 . . . 3 . . .|4 . . . . . . . . . . . . . . .', 'b'],
      ['kick', .68, 0, 'd', 'x . . . x . . . x . . . x . . .'], ['snare', .34, 0, 'd', '. . x . . . x . . . x . . o x o'], ['hat', .28, 0, 'd', 'x x x x x x x x x x x x x x x x'], ['tom', .46, 0, 'd', 'x . . x . . x . . . . . . . . .']] },
    sky: { bpm: 132, key: 55, scale: MAJ, swing: .06, chords: [0, 4, 5, 3, 0, 4, 3, 4], parts: [
      ['bass', .55, -1, 'r', '0 . . . . . 0 . 4 . . . 2 . . .'], ['pluck', .3, 0, 'r', '0 . 2 . 4 . 7 . 4 . 2 . 4 . 7 .'],
      ['pipe', .32, 0, 'l', '4 . . . . . 5 . 7 . . . . . . .|8 . . . . . 6 . 4 . . . . . . .|9 . . . . . 7 . 5 . . . 7 . . .|5 . . . . . . . 3 . . . 5 . . .|7 . . . . . 9 . 11 . . . . . . .|8 . . . . . 11 . 8 . . . 6 . . .|7 . . . 5 . . . 3 . . . 5 . . .|6 . . . . . . . 8 . . . . . . .'],
      ['bell', .22, 1, 'l', '7 . . 4 . . 7 . . . . . . . . .|6 . . 4 . . 8 . . . . . . . . .|9 . . 5 . . 7 . . . . . . . . .|7 . . 5 . . 3 . . . . . . . . .|7 . . 9 . . 11 . . . . . . . . .|8 . . 6 . . 4 . . . . . . . . .|5 . . 7 . . 10 . . . . . . . . .|8 . . 6 . . 8 . . . . . . . . .', 'b'],
      ['kick', .58, 0, 'd', 'x . . . . . x . x . . . . . . .'], ['snare', .22, 0, 'd', '. . . . x . . . . . . . x . . .'], ['shake', .46, 0, 'd', 'x . o . x . o . x . o . x . o o'], ['clave', .16, 0, 'd', '. . . x . . x . . . . x . . x .']] },
    last: { bpm: 146, key: 45, scale: HAR, swing: 0, chords: [0, 0, 5, 4, 0, 3, 4, 4], parts: [
      ['bass', .7, 0, 'r', '0 . 0 . 7 . 0 . 0 . 0 . 7 . 4 2'], ['saw', .16, 1, 'r', '. . 2 . . . 4 . . . 2 . . . 4 2'], ['didge', .22, 0, 'r', '0 . . . . . . . . . . . . . . .'],
      ['brass', .32, 1, 'l', '0 . 0 1 2 . . . 4 . . 3 2 . 1 .|0 . . . 4 . . . 7 . . . . . . .|5 . 5 6 7 . . . 9 . . 7 5 . 4 .|6 . . . 4 . . . 1 . . . . . . .|7 . 7 6 7 . . . 9 . . 7 4 . 2 .|3 . . . 5 . . . 7 . . . 10 . . .|8 . 8 7 6 . . . 4 . . 3 4 . 6 .|8 . . . 6 . . . 4 . . . . . . .', 'a'],
      ['reed', .28, 1, 'l', '7 . . . . . 6 . 7 . . . 4 . . .|2 . . . . . 4 . 0 . . . . . . .|9 . . . . . 8 . 7 . . . 5 . . .|4 . . . . . 6 . 8 . . . . . . .|11 . . . . . 9 . 7 . . . 9 . . .|10 . . . . . 7 . 5 . . . 3 . . .|4 . . . 6 . . . 8 . . . 11 . . .|8 . . . . . . . . . . . . . . .', 'b'],
      ['kick', .74, 0, 'd', 'x . . . x . . . x . . . x . x .'], ['snare', .44, 0, 'd', '. . . . x . . o . . . . x . x x'], ['hat', .3, 0, 'd', 'x . x . x . x . x . x . x . x .'], ['tom', .46, 0, 'd', '. . . x . . x . . . . x . . . .']] },
    win: { bpm: 132, key: 50, scale: MAJ, swing: .1, once: true, chords: [0, 3, 4, 0], parts: [
      ['bass', .6, 0, 'r', '0 . . 0 . . 4 . 0 . . . . . . .'], ['mar', .4, 1, 'r', '0 . 2 . 4 . 7 . 4 . 2 . 4 . . .'], ['pluck', .5, 1, 'l', '4 . 4 4 7 . . . 9 . 7 . . . . .|5 . 5 5 7 . . . 10 . 9 . . . . .|8 . 6 . 8 . 11 . . . 8 . . . . .|7 . . 9 . . 11 . 14 . . . . . . .'], ['kick', .6, 0, 'd', 'x . . . x . . . x . . . x . . .'], ['shake', .5, 0, 'd', 'x . x . x . x . x . x . x . x .']] },
    over: { bpm: 84, key: 45, scale: HAR, swing: .1, once: true, chords: [0, 3, 4, 0], parts: [['bass', .5, 0, 'r', '0 . . . . . . . 0 . . . . . . .'], ['reed', .25, 1, 'l', '7 . . . 6 . . . 4 . . . 2 . . .|3 . . . 5 . . . 3 . . . . . . .|1 . . . 4 . . . 6 . . . 4 . . .|0 . . . . . . . . . . . . . . .'], ['mar', .3, 1, 'r', '0 . . 2 . . 4 . . . . . . . . .']] },
  };
  for (const s of Object.values(SONGS)) s.parts = s.parts.map(([inst, vol, oct, kind, text, sect]) => ({ inst, vol, oct, kind, sect, bars: text.split('|').map(b => b.trim().split(/\s+/)) }));

  /* Working out the samples takes a moment, so it is done a little at a time while the title shows. */
  const todo = [...Object.entries(INST).map(([n, i]) => [n, i.make]), ...Object.entries(FXS).map(([n, [d, f]]) => ['fx' + n, () => wave(d, f)])];
  const makeNext = () => { const [n, f] = todo.shift(); bufs[n] = f(); };
  function prepare() { if (!window.AudioBuffer) return; const t = performance.now(); while (todo.length && performance.now() - t < 5) makeNext(); if (todo.length) setTimeout(prepare, 20); }
  function init() {
    if (ac) return;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A({ latencyHint: 'interactive' }); master = ac.createDynamicsCompressor(); master.threshold.value = -12; master.ratio.value = 5; master.connect(ac.destination);
    musicBus = ac.createGain(); sfxBus = ac.createGain(); musicBus.connect(master); sfxBus.connect(master); levels();
    echo = ac.createDelay(1); echo.delayTime.value = .27; const fb = ac.createGain(), wet = ac.createGain(), lp = ac.createBiquadFilter(); fb.gain.value = .32; wet.gain.value = .26; lp.type = 'lowpass'; lp.frequency.value = 2400; echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(wet); wet.connect(musicBus);
    while (todo.length) makeNext();
    timer = setInterval(pump, 40); if (want) play(want);
  }
  const levels = () => { if (!ac) return; musicBus.gain.setTargetAtTime(on.music ? .5 : 0, ac.currentTime, .05); sfxBus.gain.setTargetAtTime(on.sfx ? .8 : 0, ac.currentTime, .02); };
  function hit(buf, when, vol, rate, bus, wet) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(bus); if (wet) g.connect(echo); s.start(when); }
  function pump() {
    if (!song || !ac || ac.state !== 'running') return;
    if (nextT < ac.currentTime - .3) nextT = ac.currentTime + .05;
    const len = 60 / song.bpm / 4;
    while (nextT < ac.currentTime + .14) {
      const bar = Math.floor(step / 16), i = step % 16, nb = song.chords.length, turn = Math.floor(bar / nb), sect = ['a', 'b', 'a', ''][turn % 4], ch = song.chords[bar % nb];
      if (song.once && bar >= nb) { song = null; return; }
      const at = nextT + (i & 1 ? song.swing * len : 0);
      for (const p of song.parts) {
        if (p.sect && !song.once && p.sect !== sect) continue;
        const tk = p.bars[bar % p.bars.length][i]; if (!tk || tk === '.') continue;
        if (p.kind === 'd') { hit(bufs[p.inst], at, p.vol * (tk === 'o' ? .45 : 1), .97 + Math.random() * .06, musicBus); continue; }
        const d = +tk + (p.kind === 'r' ? ch : 0), n = song.scale.length, mid = song.key + p.oct * 12 + song.scale[((d % n) + n) % n] + 12 * Math.floor(d / n);
        hit(bufs[p.inst], at, p.vol * (.9 + Math.random() * .15), Math.pow(2, (mid - INST[p.inst].mid) / 12), musicBus, p.kind === 'l');
      }
      step++; nextT += len;
    }
  }
  function play(name) { want = name; if (!ac) return; song = SONGS[name] || null; step = 0; nextT = ac.currentTime + .08; }
  let streak = 0, last = 0;
  function sfx(name, o = {}) {
    if (!ac || ac.state !== 'running' || !on.sfx) return; const b = bufs['fx' + name]; if (!b) return; let p = o.p || .97 + Math.random() * .06;
    if (name === 'opal') { const now = ac.currentTime; streak = now - last < .6 ? Math.min(streak + 1, 12) : 0; last = now; p = Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21][streak] / 12) * .8; }
    hit(b, 0, o.v === undefined ? .8 : o.v * .8, p, sfxBus);
  }
  return { init, prepare, play, sfx, get left() { return todo.length; }, resume() { init(); if (ac && ac.state !== 'running') ac.resume(); }, pause() { if (ac && ac.state === 'running') ac.suspend(); }, set(k, v) { on[k] = v; levels(); }, stop() { want = song = null; }, get now() { return want; }, SONGS, FXS };
})();
