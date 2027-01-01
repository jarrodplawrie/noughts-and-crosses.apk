// Music and sound effects, all synthesised here. Each world has its own key, tempo and melody seed.
(function (root) {
  let ac, out, music, fx, noise, timer, song, next = 0, beat = 0, muted = false;
  const SONGS = {
    wood: { bpm: 104, root: 50, scale: [0, 2, 3, 5, 7, 9, 10], ch: [0, 5, 3, 4], seed: 3, lead: 'triangle', kick: .5 },
    reef: { bpm: 92, root: 53, scale: [0, 2, 4, 6, 7, 9, 11], ch: [0, 1, 5, 4], seed: 8, lead: 'sine', kick: .35 },
    cave: { bpm: 84, root: 45, scale: [0, 2, 3, 5, 7, 8, 10], ch: [0, 5, 2, 6], seed: 12, lead: 'sine', kick: .25 },
    forge: { bpm: 126, root: 47, scale: [0, 2, 3, 5, 7, 8, 11], ch: [0, 0, 5, 4], seed: 21, lead: 'square', kick: .9 },
    moon: { bpm: 138, root: 48, scale: [0, 1, 3, 5, 7, 8, 10], ch: [0, 5, 1, 4], seed: 30, lead: 'sawtooth', kick: 1 },
    frost: { bpm: 112, root: 52, scale: [0, 2, 4, 5, 7, 9, 11], ch: [0, 4, 5, 3], seed: 41, lead: 'sine', kick: .55 },
    ember: { bpm: 132, root: 45, scale: [0, 1, 4, 5, 7, 8, 10], ch: [0, 1, 0, 6], seed: 52, lead: 'square', kick: 1 },
    crown: { bpm: 122, root: 50, scale: [0, 2, 4, 6, 7, 9, 11], ch: [0, 4, 1, 5], seed: 63, lead: 'triangle', kick: .8 },
  };
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const h = n => { const s = Math.sin(n * 91.7 + 4.1) * 9431.17; return s - Math.floor(s); };
  function init() {
    if (ac) { ac.resume(); return; }
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch { return; }
    out = ac.createGain(); out.gain.value = muted ? 0 : .8; const comp = ac.createDynamicsCompressor(); out.connect(comp).connect(ac.destination);
    music = ac.createGain(); music.gain.value = .5; fx = ac.createGain(); fx.gain.value = .6; music.connect(out); fx.connect(out);
    const d = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain(); d.delayTime.value = .33; fb.gain.value = .38; lp.frequency.value = 1900; wet.gain.value = .35; music.connect(d); d.connect(lp).connect(fb).connect(d); lp.connect(wet).connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const b = noise.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
  }
  function tone(f, t, len, vol, type = 'triangle', to, dest = fx, att = .006) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g).connect(dest); o.start(t); o.stop(t + len + .02);
  }
  function hiss(t, len, vol, f0, f1, dest = fx, q = 1) {
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f).connect(g).connect(dest); s.start(t, h(t) * .8); s.stop(t + len);
  }
  function tick() {
    if (!ac || !song || ac.state !== 'running') return;
    if (next < ac.currentTime - .2) next = ac.currentTime + .05;
    const S = song, st = 60 / S.bpm / 4, note = (d, o = 0) => hz(S.root + 12 * o + S.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7));
    while (next < ac.currentTime + .25) {
      const s = beat % 16, bar = beat / 16 | 0, c = S.ch[bar % 4], ph = bar % 8, part = bar % 16 > 7;
      if (s === 0) for (const k of [0, 2, 4]) tone(note(c + k, 1), next, st * 17, .045, 'triangle', 0, music, .25);
      if (s % 8 === 0 || s === 6 || (S.kick > .7 && s % 4 === 2)) tone(note(c, 0), next, st * 3, .2, 'triangle', 0, music);
      if (s % 2 === 0) tone(note(c + [0, 2, 4, 7, 4, 2, 4, 2][s / 2], 2), next, .28, .05, 'sine', 0, music);
      const m = (ph % 4 === 3 ? 90 : ph % 2) * 16 + s + (part ? 400 : 0);
      if (h(m + S.seed) < (s % 4 === 0 ? .66 : s % 2 ? .07 : .36)) tone(note(c + Math.floor(h(m * 3 + S.seed) * 5) * (h(m + 9) > .3 ? 2 : 1) % 9, 2), next, .5, S.lead === 'triangle' || S.lead === 'sine' ? .13 : .045, S.lead, 0, music, .012);
      if (s % 8 === 0) tone(120, next, .16, .32 * S.kick, 'sine', 42, music);
      if (s % 8 === 4) hiss(next, .12, .13 * S.kick, 1900, 900, music);
      if (s % 2 === 0) hiss(next, .035, .05 * (s % 4 ? 1 : .5), 8000, 7000, music);
      next += st; beat++;
    }
  }
  const FX = {
    jump: t => tone(300, t, .16, .16, 'triangle', 620), land: t => tone(140, t, .08, .14, 'sine', 70), glide: t => hiss(t, .3, .12, 900, 2600),
    glim: (t, n) => { const k = [0, 2, 4, 7, 9, 12, 14, 16][n % 8]; tone(hz(79 + k), t, .22, .1, 'sine'); tone(hz(91 + k), t + .03, .18, .05, 'sine'); },
    throw: (t, big) => { tone(big ? 240 : 420, t, .2, .16, 'triangle', big ? 900 : 760); hiss(t, .2, .12, 1400, 500); }, full: t => { tone(880, t, .12, .1, 'sine'); tone(1320, t + .07, .16, .1, 'sine'); },
    tick: t => tone(520, t, .05, .05, 'sine', 300), fizz: t => hiss(t, .18, .07, 3000, 900), hit: t => { tone(210, t, .1, .2, 'square', 120); hiss(t, .08, .2, 1500, 800); }, pop: t => { tone(480, t, .22, .2, 'triangle', 90); hiss(t, .2, .2, 2400, 400); },
    stomp: t => tone(220, t, .2, .24, 'triangle', 560), hurt: t => { tone(420, t, .3, .2, 'sawtooth', 110); hiss(t, .15, .16, 900, 300); }, die: t => [67, 63, 60, 55].forEach((n, i) => tone(hz(n), t + i * .12, .3, .16, 'triangle')),
    light: t => [72, 76, 79, 84, 88].forEach((n, i) => tone(hz(n), t + i * .07, .7, .13, 'sine')), check: t => [67, 72, 79].forEach((n, i) => tone(hz(n), t + i * .08, .5, .14, 'triangle')), power: t => [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(hz(n), t + i * .09, .8, .13, 'triangle')),
    boing: t => { tone(160, t, .35, .25, 'sine', 620); tone(320, t + .05, .25, .1, 'sine', 900); }, burn: t => hiss(t, .9, .3, 500, 2600), dash: t => hiss(t, .25, .32, 600, 3400), hook: t => { tone(700, t, .14, .14, 'triangle', 1100); hiss(t, .1, .1, 4000, 2000); },
    slam: t => { tone(95, t, .35, .45, 'sine', 32); hiss(t, .25, .25, 500, 120); }, shard: t => { hiss(t, .3, .25, 5000, 1800); tone(1500, t, .2, .06, 'triangle', 700); }, creak: t => tone(150, t, .25, .08, 'sawtooth', 110), lob: t => tone(200, t, .18, .14, 'sine', 420), drip: t => tone(520, t, .14, .08, 'sine', 200), splat: t => hiss(t, .14, .14, 900, 300),
    roar: t => { tone(150, t, 1.1, .24, 'sawtooth', 48); hiss(t, 1.1, .3, 380, 120); }, heart: t => [76, 83].forEach((n, i) => tone(hz(n), t + i * .1, .4, .14, 'sine')), spawn: t => tone(260, t, .4, .12, 'sine', 780), dawn: t => FX.power(t), bossdie: t => { FX.roar(t); FX.power(t + .9); },
    jet: t => hiss(t, .6, .1, 300, 900), over: t => [64, 60, 57, 52, 45].forEach((n, i) => tone(hz(n), t + i * .16, .4, .18, 'triangle')),
    win: t => [60, 64, 67, 72, 67, 72, 76, 84].forEach((n, i) => { tone(hz(n), t + i * .12, .6, .16, 'triangle'); tone(hz(n + 12), t + i * .12, .5, .06, 'sine'); }),
  };
  root.Sound = {
    init, play(n, a) { if (ac && ac.state === 'running' && FX[n]) FX[n](ac.currentTime + .005, a); },
    song(n) { if (song === SONGS[n]) return; song = SONGS[n]; beat = 0; if (ac) next = ac.currentTime + .1; clearInterval(timer); timer = setInterval(tick, 60); },
    mute(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .03); }, hush(on) { if (ac) on ? ac.suspend() : ac.resume(); },
  };
})(globalThis);
