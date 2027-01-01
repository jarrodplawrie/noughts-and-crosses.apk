// The loop, camera, light, particles, controls and menus.
(function () {
  const { STEP, ground, clamp } = Sim, { THEMES, TAU, glow, mix, rgba, hash, blob, line } = Art, $ = id => document.getElementById(id);
  const out = $('post'), cv = $('view'), cx = cv.getContext('2d', { alpha: false }), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const SAVE = 'wickle-save-1';
  let save = { open: 1, best: {}, pw: {}, mute: 0 }; try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE)) }; } catch { /* private window */ }
  const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch { /* play on without saving */ } };

  for (const i in save.best) save.open = Math.max(save.open, Math.min(Levels.LEVELS.length, +i + 2)); // saves from before there were eight levels
  if (save.depth === undefined) save.depth = calm.matches ? 0 : 1;
  const eye = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, tilt = { x: 0, y: 0 }, V = { x: 0, y: 0 };

  let L, S, T, lays, fg, dress, mode = 'title', W = 960, H = 540, Z = 1, Q = 1, cam = { x: 0, y: 0 }, tv = 0, acc = 0, last = 0, shake = 0, freeze = 0, flash = 0, dawn = 0, run = 0, sq = 0, slow = 0, glimN = 0, glimT = 0, touch = matchMedia('(pointer: coarse)').matches;
  const parts = [], lights = [], light = (x, y, r, col, a = 1) => lights.push(x, y, r, col, a);
  const lo = document.createElement('canvas'), lc = lo.getContext('2d'), bl = document.createElement('canvas'), bc = bl.getContext('2d');

  function size() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 3.5), full = Math.min(dpr, 3840 / Math.max(w, h)), d = Math.min(dpr, 2880 / Math.max(w, h)) * Q; cv.width = Math.max(2, Math.round(w * d)); cv.height = Math.max(2, Math.round(h * d));
    if (gpu) gpu.size(Math.max(2, Math.round(w * full)), Math.max(2, Math.round(h * full)));
    const near = mode === 'title'; H = near ? 400 : 560; W = H * w / h; if (W < (near ? 430 : 600)) { W = near ? 430 : 600; H = W * h / w; } Z = cv.width / W;
    lo.width = Math.ceil(W / 5); lo.height = Math.ceil(H / 5); bl.width = Math.ceil(cv.width / 8); bl.height = Math.ceil(cv.height / 8);
    document.body.classList.toggle('tall', h > w * 1.1);
  }
  addEventListener('resize', () => { size(); if (mode === 'pause') draw(tv, 0); });

  // ---- Picture quality. Auto starts at the screen's full resolution and only steps down if the phone can't
  // keep up; the finishing pass sharpens whatever is left. It tries a step up again on the next level.
  const STEPS = [[1, 1], [.85, 1], [.72, 1], [.72, 0], [.58, 0]];
  let gpu = null, tried = false, step = 0;
  function quality(n) {
    step = clamp(n, 0, STEPS.length - 1); Q = STEPS[step][0]; const want = STEPS[step][1];
    if (want && !tried) { tried = true; try { gpu = Post.make(out); } catch { gpu = null; } spare = gpu; } gpu = want && spare && !spare.lost ? spare : null; out.hidden = !gpu; cv.style.visibility = gpu ? 'hidden' : ''; size();
  }
  let spare = null;
  // Android can take the graphics chip away while the game is in the background; show the plain canvas until it is back.
  const redraw = () => { quality(step); if (mode === 'pause') draw(tv, 0); };
  out.addEventListener('webglcontextlost', e => { e.preventDefault(); redraw(); });
  out.addEventListener('webglcontextrestored', () => { tried = false; redraw(); });

  const cache = {};
  function load(i) {
    L = Levels.build(i); const pw = { ...save.pw }; Levels.LEVELS.slice(0, i).forEach((_, n) => Levels.build(n).ents.forEach(e => { if (e.t === 'power') pw[e.p] = 1; })); S = Sim.start(L, pw); T = THEMES[L.theme]; L.paint = T.paint || L.theme;
    // Scenery is painted at the sharpness this screen can show. Only one world is kept, to save memory.
    const sharp = clamp(cv.height / Q / (H > W ? 1100 : 560), 1, 2.6), key = L.theme + sharp.toFixed(1); if (!cache[key]) for (const o in cache) delete cache[o];
    const k = cache[key] ||= { lays: [0, 1, 2].map(n => Art.layer(L.theme, n, Math.max(1, sharp * [.62, .8, .92][n]))), fg: Art.front(L.theme), props: Art.props(L.theme, Math.max(2, sharp * 1.15)) };
    lays = k.lays; fg = k.fg; dress = Art.dress(L, k.props); parts.length = 0; dawn = 0; run = 0; camTo(true); hud(true);
  }

  // ---- Particles
  function part(o) { if (parts.length < 420) parts.push({ vx: 0, vy: 0, g: 0, life: .6, r: 5, k: 'dot', col: '#fff', drag: 0, ...o, max: o.life || .6 }); }
  function burst(x, y, n, col, sp = 200, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random() * .8); part({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, col: Array.isArray(col) ? col[i % col.length] : col, r: 3 + Math.random() * 5, life: .35 + Math.random() * .5, drag: 2, ...o }); } }
  const ring = (x, y, r, col, life = .5) => part({ x, y, r, col, life, k: 'ring' });
  const dust = (x, y, n) => { for (let i = 0; i < n; i++) part({ x: x + (Math.random() - .5) * 24, y: y - 3, vx: (Math.random() - .5) * 130, vy: -Math.random() * 50, r: 6 + Math.random() * 7, col: T.rim, k: 'puff', life: .3 + Math.random() * .25, drag: 3 }); };
  const quake = n => { if (!calm.matches) shake = Math.max(shake, n); };
  const FIRE = ['#ffd24d', '#ff8a3c', '#fff6d0'];
  const EV = {
    jump(x, y) { sq = -.2; dust(x, y, 5); }, land(x, y, v) { if (v > 120) { sq = Math.min(.3, v / 2400); dust(x, y, Math.min(10, v / 70)); } },
    glide(x, y) { burst(x, y, 7, '#ffffff', 70, { g: 40, life: .9 }); }, glim(x, y) { burst(x, y, 6, ['#fff6c0', T.glow], 110, { k: 'glow', r: 9 }); },
    throw(x, y) { burst(x, y, 6, FIRE, 120, { k: 'glow', r: 10 }); sq = .1; }, tick(x, y) { burst(x, y, 3, FIRE, 90, { k: 'glow', r: 8 }); }, fizz(x, y) { burst(x, y, 6, FIRE, 90, { k: 'glow', r: 9 }); },
    full(x, y) { ring(x, y, 50, '#fff3b0', .35); }, hit(x, y, k) { burst(x, y, 9, FIRE, 240, { k: 'glow', r: 12 }); freeze = k === 'hush' ? .04 : .03; quake(k === 'hush' ? 7 : 3); },
    pop(x, y) { burst(x, y, 16, ['#8b76e0', '#ffd24d', '#ff7ab8'], 260, { g: 500, r: 6 }); ring(x, y, 70, '#fff3d0'); freeze = .05; quake(5); }, stomp(x, y) { ring(x, y, 46, '#fff'); sq = .3; },
    hurt(x, y) { burst(x, y, 16, FIRE, 260, { k: 'glow', r: 12 }); quake(11); freeze = .08; flash = .35; }, die(x, y) { burst(x, y, 26, FIRE, 300, { k: 'glow', r: 14, life: 1 }); quake(9); if (L.tries) toast(S.tries ? `${S.tries} attempt${S.tries > 1 ? 's' : ''} left` : 'No attempts left'); }, over() { setTimeout(() => { if (mode === 'play') { const i = L.i; play(i); card('Out of attempts', `Back to the start of ${L.name}.`); } }, 250); }, spawn(x, y) { ring(x, y, 80, '#fff3b0'); burst(x, y, 12, FIRE, 140, { k: 'glow', r: 10 }); },
    light(x, y) { ring(x, y, 130, '#ffe08a', .8); ring(x, y, 220, '#ffb45a', 1.1); burst(x, y, 26, ['#ffd24d', '#ff8a6a', '#fff6d0', '#8ff0c8'], 260, { g: 120, life: 1.2 }); flash = .2; toast(`Lantern awake: ${S.lit} of ${lanterns()}`); },
    check(x, y) { ring(x + 26, y + 30, 90, '#ffd24d', .7); burst(x + 26, y + 30, 14, FIRE, 160, { k: 'glow', r: 11 }); toast('Lamp post lit'); }, burn(x, y, h) { for (let i = 0; i < 34; i++) part({ x: x + (Math.random() - .5) * 60, y: y + (Math.random() - .5) * h, vx: (Math.random() - .5) * 90, vy: -60 - Math.random() * 190, r: 10 + Math.random() * 16, col: FIRE[i % 3], k: 'glow', life: .5 + Math.random() * .7 }); quake(5); },
    boing(x, y) { ring(x, y, 70, '#ffc0ec'); burst(x, y, 8, '#ffc0ec', 160); sq = -.3; }, dash(x, y, f) { for (let i = 0; i < 12; i++) part({ x: x - f * i * 3, y: y + (Math.random() - .5) * 34, vx: -f * (80 + Math.random() * 260), r: 11, col: FIRE[i % 3], k: 'glow', life: .25 + Math.random() * .25 }); quake(3); },
    hook(x, y) { ring(x, y, 44, '#ffe08a'); }, slam(x, y) { quake(9); dust(x - 30, y, 8); dust(x + 30, y, 8); }, shard(x, y) { burst(x, y, 14, ['#c8faff', '#70a8ff'], 220, { g: 800 }); quake(3); }, splat(x, y) { burst(x, y, 9, L.arena ? '#a7a2ff' : '#ff9a5a', 150, { g: 500 }); },
    power(x, y, p) { ring(x, y, 190, '#ffe08a', 1); burst(x, y, 34, ['#fff6c0', '#ffd24d', '#8ff0c8'], 300, { k: 'glow', r: 14, life: 1.1 }); flash = .5; freeze = .15; save.pw[p] = 1; store(); const k = keys(); card({ glide: 'Dandelion', thread: 'Silk thread', dash: 'Flare dash' }[p], { glide: `In the air, press and hold ${k.jump} to float.`, thread: `Near a golden hook, press ${k.spark} to swing. ${k.jump} lets go.`, dash: `Press ${k.dash} to burst forward, even through enemies.` }[p]); document.body.dataset.dash = S.pw.dash || ''; },
    heart(x, y) { burst(x, y, 12, FIRE, 140, { k: 'glow', r: 12 }); }, roar() { quake(13); if (L.chase && S.ch !== null) card('Run!', 'The Hush is right behind you.'); }, dawn() { flash = .6; card('Clear!', 'The Hush has lost your trail.'); },
    bossdie(x, y) { flash = 1; quake(22); freeze = .25; for (let i = 0; i < 5; i++) ring(x, y, 120 + i * 90, FIRE[i % 3], 1 + i * .25); burst(x, y, 70, [...FIRE, '#a7a2ff'], 480, { k: 'glow', r: 20, life: 1.8 }); }, win() { setTimeout(() => mode === 'play' && finish(), 1500); flash = .5; },
  };

  // ---- Camera
  function camTo(now, dt = 0) {
    const p = S.p, look = p.f * 70 + p.vx * .22, boss = S.lock, ty = p.y - H * (boss ? .24 : H > 700 ? .02 : .1) + clamp(p.vy * .08, -20, 60);
    let tx = p.x + look; if (boss) tx = (L.arena[0] + L.arena[1]) / 2 * .75 + p.x * .25; if (S.ch !== null) tx = Math.min(tx, S.ch + W * .5 + 130);
    const kx = now ? 1 : 1 - Math.exp(-dt * 4), ky = now ? 1 : 1 - Math.exp(-dt * (p.g || p.vy > 350 ? 6 : 2.6));
    cam.x += (tx - cam.x) * kx; cam.y += (ty - cam.y) * ky; cam.y = clamp(cam.y, p.y - H * .34, p.y + H * .3); cam.x = clamp(cam.x, W / 2, L.w - W / 2); cam.y = Math.min(cam.y, L.low + (H > 700 ? H * .2 : 200) - H * .28);
  }

  // ---- Drawing
  const GL = (c, x, y, r, col, a) => { c.globalAlpha = a; c.drawImage(glow(col), x - r, y - r, r * 2, r * 2); };
  function sky(t) {
    const c = cx, g = c.createLinearGradient(0, 0, 0, H), n = T.night, d = T.dawn, s = [0, 1, 2].map(i => mix(n[i], d[i], dawn)); g.addColorStop(0, s[0]); g.addColorStop(.5, s[1]); g.addColorStop(.95, s[2]);
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (L.paint !== 'cave') {
      c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const x = (hash(i) * 1800 - cam.x * .02 % 1800 + eye.x + 3600) % 1800 - 60; if (x > W) continue; c.globalAlpha = (1 - dawn) * (.3 + .6 * hash(i + 200)) * (.6 + .4 * Math.sin(t * 2 + i)); const r = .7 + hash(i + 99) * 1.3; c.fillRect(x, hash(i + 50) * H * .62, r * 1.6, r * 1.6); }
      const mx = W * .74 + eye.x, my = H * .25 + eye.y * .7, mr = L.paint === 'moon' ? 74 : 42; c.globalCompositeOperation = 'lighter'; GL(c, mx, my, mr * 7, mix('#9fc0ff', '#ffc27a', dawn), .5); c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1; c.fillStyle = mix('#eef2ff', '#fff3cf', dawn); blob(c, mx, my, mr); c.globalAlpha = .13 * (1 - dawn); c.fillStyle = '#5566aa'; blob(c, mx - mr * .3, my - mr * .2, mr * .24); blob(c, mx + mr * .35, my + mr * .25, mr * .16); blob(c, mx + mr * .1, my - mr * .5, mr * .12);
    } else { c.globalCompositeOperation = 'lighter'; GL(c, W * .6 + eye.x, H * .55, H * .8, L.theme === 'ember' ? '#ff6a2e' : '#2fa8c8', .28 + dawn * .2); c.globalCompositeOperation = 'source-over'; }
    lays.forEach((l, i) => {
      const par = [.1, .24, .44][i], x0 = -(((cam.x * par - eye.x * (1 - par)) % Art.LW) + Art.LW) % Art.LW, y = H * .5 + 370 - Art.LH - clamp((cam.y - 400) * par * .5, -130, 130) + eye.y * (1 - par) * .7;
      c.globalAlpha = 1; for (let x = x0; x < W; x += Art.LW) c.drawImage(l, x, y, Art.LW + 1, Art.LH); c.fillStyle = l.base; if (y + Art.LH < H) c.fillRect(0, y + Art.LH - 1, W, H);
      if ((L.paint === 'cave' || L.paint === 'wood') && y > 0) c.fillRect(0, 0, W, y + 1);
      const f = c.createLinearGradient(0, H * .25, 0, H * .95); f.addColorStop(0, rgba(s[2], 0)); f.addColorStop(1, rgba(s[2], [.5, .36, .2][i])); c.fillStyle = f; c.fillRect(0, 0, W, H);
      if (i < 2) { const w = 1500, v = [7, 16][i], X = -(((cam.x * par - eye.x * (1 - par) + t * v + i * 600) % w) + w) % w, Y = H * (.44 + i * .12) + eye.y * (1 - par) * .7; c.globalAlpha = (L.paint === 'cave' ? .2 : .34) + .08 * Math.sin(t * .3 + i); for (let x = X; x < W; x += w) c.drawImage(fog(s[2]), x, Y, w + 1, 300); c.globalAlpha = 1; }
    });
    if (L.paint !== 'cave') { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = W * (.2 + i * .2) - (cam.x * .06 % 120) + eye.x * .5; c.save(); c.globalAlpha = (.07 + .1 * dawn) * (.65 + .35 * Math.sin(t * .5 + i * 2)); c.translate(x + 150, -30); c.rotate(.42); c.drawImage(shaft(), -60 - i * 9, 0, 120 + i * 18, H * 1.15); c.restore(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
  const fogs = {}; // soft drifting banks of mist, in the colour of the horizon
  function fog(col) {
    const key = [1, 3, 5].map(i => parseInt(col.substr(i, 2), 16) >> 4).join(); if (fogs[key]) return fogs[key]; const ks = Object.keys(fogs); if (ks.length > 5) delete fogs[ks[0]];
    const f = Art.canvas(375, 75), c = f.getContext('2d'); for (let i = 0; i < 26; i++) { const x = hash(i * 3) * 375, r = 26 + hash(i * 7) * 30; for (const o of [-375, 0, 375]) { c.save(); c.translate(x + o, 30 + hash(i) * 16); c.scale(1.9, .55); GL(c, 0, 0, r, mix(col, '#ffffff', .1), .28); c.restore(); } } return fogs[key] = f;
  }
  let shaftTile; function shaft() { if (shaftTile) return shaftTile; shaftTile = Art.canvas(64, 256); const c = shaftTile.getContext('2d'), g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 256); c.globalCompositeOperation = 'destination-in'; const v = c.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, 64, 256); return shaftTile; }
  const prop = (b, t, z = 0) => { const c = cx, p = b.p, k = Art.depth(z); c.save(); c.translate(V.x + (b.x - V.x) * k, V.y + (b.y - V.y) * k); c.scale(k, k); c.transform(b.f * b.s, 0, Math.sin(t * 1.2 + b.x) * (p.big ? .012 : .05), b.s, 0, 0); c.drawImage(p.cv, -p.w / 2, -p.h, p.w, p.h); c.restore(); };

  // A platform has a far edge and a top too
  const SLAB = { leaf: '#2f9f78', puff: '#eec6e2', glass: '#8fd4ee', iron: '#a85a3e', gear: '#a85a3e' };
  function slab(c, e, t) {
    const f = 1, b = Art.depth(74), w = e.w / 2 - (e.k === 'puff' || e.k === 'leaf' ? 12 : 2), X = (x, s) => V.x + (x - V.x) * s, Y = (y, s) => V.y + (y - V.y) * s, h = e.k === 'leaf' ? 7 : 17;
    c.globalAlpha = e.blink ? e.off ? .1 : 1 : e.k === 'glass' ? .8 : 1; c.fillStyle = mix(SLAB[e.k], T.earth[2], .45); c.beginPath(); c.roundRect(X(e.x - w, b), Y(e.y, b), w * 2 * b, h * b, 6); c.fill();
    for (const s of [-1, 1]) { const x = e.x + s * w; c.beginPath(); c.moveTo(X(x, f), e.y); c.lineTo(X(x, b), Y(e.y, b)); c.lineTo(X(x, b), Y(e.y + h, b)); c.lineTo(X(x, f), e.y + h); c.fill(); }
    if (e.y > V.y) { c.fillStyle = SLAB[e.k]; c.beginPath(); c.moveTo(e.x - w, e.y + 2); c.lineTo(X(e.x - w, b), Y(e.y, b)); c.lineTo(X(e.x + w, b), Y(e.y, b)); c.lineTo(e.x + w, e.y + 2); c.fill(); }
    c.globalAlpha = 1;
  }
  // Still water (or lava) in the gaps of worlds that stand on the ground. It mirrors the sky behind it.
  const pool = () => L.low + 84;
  function water(c, t, ox, oy, x0) {
    if (T.float) return; const y = pool(), sy = y - oy; if (sy > H) return; const hot = L.theme === 'ember' || L.theme === 'forge', h = Math.min(H - sy, sy, 260);
    if (sy > 8 && h > 1 && !hot) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(0, sy * Z, cv.width, h * Z); c.clip(); c.translate(0, sy * Z * 2); c.scale(1, -1); c.globalAlpha = .8; c.drawImage(cv, 0, Math.max(0, (sy - h) * Z), cv.width, h * Z, 0, (sy - h) * Z, cv.width, h * Z); c.restore(); }
    const a = hot ? '#ff9238' : mix(T.night[1], T.dawn[1], dawn), b = hot ? '#8f1d22' : T.night[0], g = c.createLinearGradient(0, y, 0, y + 260); g.addColorStop(0, rgba(a, hot ? 1 : .3)); g.addColorStop(1, rgba(b, hot ? 1 : .92)); c.fillStyle = g; c.fillRect(x0 - 20, y, W + 80, H * 2);
    c.lineCap = 'round'; c.strokeStyle = hot ? '#fff0b0' : mix(T.night[2], '#ffffff', .5); for (let r = 0; r < 6; r++) { const Y = y + 5 + r * r * 5 + r * 5, sp = 74 + r * 34; c.globalAlpha = (hot ? .7 : .5) * (1 - r / 7); c.lineWidth = 1.4 + r * .35; c.beginPath(); for (let n = Math.floor(x0 / sp); n * sp < x0 + W + 60; n++) { const X = n * sp + Math.sin(t * .7 + n * 2.1 + r) * 15 + (r % 2) * sp / 2, l = (10 + r * 5) * (.6 + .4 * Math.sin(t * 1.3 + n * 1.7 + r)); c.moveTo(X - l, Y); c.lineTo(X + l, Y); } c.stroke(); }
    c.globalAlpha = .9; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 - 20, y); c.lineTo(x0 + W + 60, y); c.stroke(); c.globalAlpha = 1;
  }
  function shadow(c, x, y, g, k = 1) { const d = g ? 0 : ground(L, x) - y; if (d < -4 || d > 260) return; c.globalAlpha = .34 * (1 - d / 260); c.fillStyle = '#060420'; blob(c, x, y + d, (24 - d * .04) * k, 6 * k); c.globalAlpha = 1; }

  function draw(t, dt) {
    const c = cx, p = S.p, sx = shake * (Math.random() - .5), sy = shake * (Math.random() - .5); lights.length = 0;
    c.setTransform(Z, 0, 0, Z, 0, 0); sky(t);
    const ox = cam.x - W / 2 + sx, oy = cam.y - H / 2 + sy, x0 = ox - 20, x1 = ox + W + 20, seen = (x, m = 220) => x > x0 - m && x < x1 + m;
    c.save(); c.translate(-ox, -oy); c.globalAlpha = 1;
    // The eye looks down a little, and moves with the mouse, the tilt of the phone and Wickle's own steps
    V.x = cam.x + eye.x; V.y = cam.y - 130 + eye.y; const rs = Art.runs(L, T, x0 - 60, x1 + 60, oy + H + 90);
    water(c, t, ox, oy, x0);
    // mist at the bottom of every gap
    const fy = L.low + 110, mist = c.createLinearGradient(0, fy, 0, fy + 260), mc = mix(T.night[2], T.dawn[2], dawn); mist.addColorStop(0, rgba(mc, 0)); mist.addColorStop(1, rgba(mc, T.float ? .9 : .5)); c.fillStyle = mist; c.fillRect(x0, fy, W + 60, H * 2);
    for (const e of S.ents) if (e.t === 'draft' && seen(e.x)) { const g = c.createLinearGradient(0, e.y - e.h, 0, e.y); g.addColorStop(0, 'rgba(220,255,250,0)'); g.addColorStop(.6, 'rgba(220,255,250,.16)'); g.addColorStop(1, 'rgba(220,255,250,0)'); c.fillStyle = g; c.fillRect(e.x - e.w / 2, e.y - e.h, e.w, e.h); c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const k = (t * .5 + hash(i)) % 1, y = e.y - k * e.h, x = e.x + (hash(i + 5) - .5) * e.w * .8; c.globalAlpha = Math.sin(k * Math.PI) * .6; line(c, [[x, y], [x + 9 * Math.sin(y * .03), y - 22, x, y - 46]], 2.4, '#eafffa'); } c.globalAlpha = 1; }
    Art.at(c, Art.FAR, V, () => Art.ceiling(c, L, T, x0 - 90, x1 + 90, oy - 90, mix(T.earth[1], T.earth[2], .6)));
    Art.behind(c, L, T, rs, V); Art.at(c, Art.FAR - 6, V, () => Art.grass(c, L, T, x0 - 90, x1 + 90, t, -1e4, 700));
    for (const b of dress.back) if (b.p.big && seen(b.x)) prop(b, t, 84);
    const behind = { hook: 1, lantern: 1, check: 1, gate: 1, crush: 1, stal: 1, plat: 1, jet: 1, power: 1, heart: 1, spikes: 1, bramble: 1 }, one = e => { if (e.d || !Art.DRAW[e.t] || !seen(e.x)) return; c.save(); c.translate(e.x, e.y); c.lineCap = c.lineJoin = 'round'; Art.DRAW[e.t](c, e, e.t === 'jet' || e.blink ? S.t : t, T, light, p.x); c.restore(); };
    let sel = null, sd = 250; if (S.pw.thread && p.hk < 0) for (const e of S.ents) if (e.t === 'hook') { e.sel = 0; const dx = e.x - p.x, d = Math.hypot(dx, e.y - p.y + 30) + (dx * p.f < -30 ? 60 : 0); if (d < sd && e.y < p.y - 50) { sd = d; sel = e; } } if (sel) sel.sel = 1;
    for (const e of S.ents) if (e.t === 'plat' && seen(e.x)) slab(c, e, t);
    for (const b of dress.back) if (!b.p.big && seen(b.x, 80)) prop(b, t, 52);
    for (const e of S.ents) if (behind[e.t] && e.t !== 'spikes' && e.t !== 'bramble') one(e);
    for (const e of S.ents) if (e.t === 'spikes' || e.t === 'bramble') one(e);
    shadow(c, p.x, p.y, p.g); for (const e of S.ents) if (!e.d && (e.t === 'snuffer' || e.t === 'kettle') && seen(e.x)) shadow(c, e.x, e.y, 1, e.big ? 1.6 : 1);
    Art.at(c, Art.NEAR, V, () => { Art.terrain(c, L, T, rs); Art.ceiling(c, L, T, x0, x1, oy - 30); });
    for (let i = 0; i < L.glims.length; i++) { if (S.got[i]) continue; const [gx, gy] = L.glims[i]; if (!seen(gx, 40)) continue; const y = gy + Math.sin(t * 3 + gx * .03) * 4, w = Math.abs(Math.cos(t * 2.4 + gx * .02)) * .6 + .4; c.fillStyle = '#ffb938'; c.beginPath(); c.moveTo(gx, y - 11); c.quadraticCurveTo(gx + 2 * w, y - 2, gx + 9 * w, y); c.quadraticCurveTo(gx + 2 * w, y + 2, gx, y + 11); c.quadraticCurveTo(gx - 2 * w, y + 2, gx - 9 * w, y); c.quadraticCurveTo(gx - 2 * w, y - 2, gx, y - 11); c.fill(); c.fillStyle = '#fffbe0'; blob(c, gx, y, 3.6 * w, 4.4); light(gx, y, 34, T.glow, .55); }
    for (const e of S.ents) if (!behind[e.t]) one(e);
    if (p.hk >= 0) { const h = S.ents[p.hk]; p.swing = Math.atan2(h.x - p.x, p.y - 60 - h.y) || 0; line(c, [[h.x, h.y + 16], [p.x + Math.sin(p.swing) * 68, p.y - 30 - Math.cos(p.swing) * 36]], 3, '#c8fff6'); }
    if (!p.dead) { const blink = t % 3.4 < .12, show = !(p.inv > 0 && p.inv < 1.15 && (t * 16 | 0) % 2); if (show) Art.hero(c, p, t, sq, run, blink); const pow = .55 + p.hp * .1, hot = Math.min(1, p.chg / .55); light(p.x, p.y - 34, 170 + p.hp * 22 + hot * 60, '#ffb45a', pow * .62); if (hot > .15) { const hx = p.x + p.f * 24, hy = p.y - 44; Art.flame(c, hx, hy + 8, 12 + hot * 16, t); light(hx, hy, 50 + hot * 50, '#ffe08a', hot); } }
    for (const m of S.em) { const r = m.big ? 17 : 9; c.fillStyle = '#ff8a3c'; blob(c, m.x, m.y, r); c.fillStyle = '#ffe08a'; blob(c, m.x, m.y, r * .74); c.fillStyle = '#fff'; blob(c, m.x, m.y, r * .4); light(m.x, m.y, m.big ? 170 : 90, '#ffb45a', .95); }
    for (const s of S.shots) { if (s.k === 'wave') { c.fillStyle = '#a7a2ff'; c.beginPath(); c.moveTo(s.x - 26, s.y + 18); c.quadraticCurveTo(s.x, s.y - 52, s.x + Math.sign(s.vx) * 16, s.y - 32); c.quadraticCurveTo(s.x + Math.sign(s.vx) * 8, s.y, s.x + 26, s.y + 18); c.fill(); light(s.x, s.y, 80, '#8f9cff', .8); } else { c.fillStyle = s.k === 'ink' ? '#1a1446' : '#5a1d2a'; blob(c, s.x, s.y, s.r + 2); c.fillStyle = s.k === 'ink' ? '#a7a2ff' : '#ff8a4a'; blob(c, s.x - 2, s.y - 2, s.r * .68); light(s.x, s.y, 55, s.k === 'ink' ? '#8f9cff' : '#ff8a4a', .8); } }
    Art.at(c, Art.NEAR, V, () => Art.grass(c, L, T, x0, x1, t, p.g ? p.x : -1e4));
    for (const b of dress.near) if (seen(b.x, 80)) prop(b, t, -24);
    // particles
    for (const q of parts) { const k = q.life / q.max; if (q.k === 'glow') light(q.x, q.y, q.r * (1 + k) * 1.4, q.col, k); else if (q.k === 'ring') { c.globalAlpha = k; c.strokeStyle = q.col; c.lineWidth = 7 * k + .5; c.beginPath(); c.arc(q.x, q.y, q.r * (1 - k * k), 0, TAU); c.stroke(); } else { c.globalAlpha = q.k === 'puff' ? k * .45 : Math.min(1, k * 2); c.fillStyle = q.col; blob(c, q.x, q.y, q.k === 'puff' ? q.r * (1.5 - k * .6) : q.r * k); } } c.globalAlpha = 1;
    if (S.ch !== null) { const X = S.ch, g = c.createLinearGradient(X - 240, 0, X + 30, 0); g.addColorStop(0, '#07041a'); g.addColorStop(.7, 'rgba(20,10,54,.96)'); g.addColorStop(1, 'rgba(40,24,100,0)'); c.fillStyle = '#07041a'; c.fillRect(x0 - 400, oy - 50, X - 240 - x0 + 401, H + 100); c.fillStyle = g; c.fillRect(X - 240, oy - 50, 270, H + 100); for (let i = 0; i < 12; i++) { const y = oy + (i + .5) * H / 12 + Math.sin(t * 2 + i) * 16, l = 46 + Math.sin(t * 5 + i * 1.9) * 30; c.fillStyle = '#150c3c'; c.beginPath(); c.moveTo(X - 90, y - 44); c.quadraticCurveTo(X + l * .3, y - 16, X + l - 20, y + Math.sin(t * 7 + i) * 14); c.quadraticCurveTo(X + l * .2, y + 22, X - 90, y + 44); c.fill(); } for (let i = 0; i < 5; i++) { const y = oy + H * (.18 + i * .16) + Math.sin(t * 1.4 + i) * 14, x = X - 66 - hash(i) * 60; if ((t * .7 + i * .37) % 1 < .1) continue; c.fillStyle = '#ff5d7e'; blob(c, x - 9, y, 5.5, 8, .3); blob(c, x + 13, y, 5.5, 8, -.3); light(x, y, 60, '#ff5d7e', .6); } }
    c.restore();

    // Darkness, with holes burnt in it by every light
    const dark = L.dark * (1 - dawn * .35); if (dark) { const k = lo.width / W; lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1; lc.clearRect(0, 0, lo.width, lo.height); lc.fillStyle = `rgba(3,5,24,${dark})`; lc.fillRect(0, 0, lo.width, lo.height); lc.globalCompositeOperation = 'destination-out'; for (let i = 0; i < lights.length; i += 5) { const r = lights[i + 2] * 1.5 * k; GL(lc, (lights[i] - ox) * k, (lights[i + 1] - oy) * k, r, '#ffffff', Math.min(1, lights[i + 4] * 1.5)); } c.globalAlpha = 1; c.drawImage(lo, 0, 0, W, H); }
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < lights.length; i += 5) GL(c, lights[i] - ox, lights[i + 1] - oy, lights[i + 2], lights[i + 3], lights[i + 4] * .46);
    for (let i = 0; i < 26; i++) { const z = .5 + hash(i) * .8, x = ((hash(i + 9) * 1400 + t * 14 * (hash(i + 3) - .5) - cam.x * z) % (W + 80) + W + 80) % (W + 80) - 40, y = ((hash(i + 17) * 900 - t * (T.snow ? -60 : T.rise || L.theme === 'forge' ? 46 : 9) * z - cam.y * z * .6) % (H + 40) + H + 40) % (H + 40) - 20; GL(c, x + Math.sin(t + i) * 14, y + Math.cos(t * .8 + i) * 10, 7 * z, T.fly, .35 + .45 * Math.sin(t * 2.2 + i * 1.7) ** 2); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = .93; { const w = 1500, h = 250, x = -((cam.x * 1.45 + eye.x * .45) % w + w) % w; for (let X = x; X < W; X += w) c.drawImage(fg, X, H - h * .42 + clamp((L.low - 120 - cam.y) * .35, -30, 120), w * .999, h); }
    // Bloom: keep only the bright parts of a small copy, then add it back soft
    if (!gpu) { bc.globalCompositeOperation = 'source-over'; bc.globalAlpha = 1; bc.drawImage(cv, 0, 0, bl.width, bl.height); bc.globalCompositeOperation = 'multiply'; bc.drawImage(bl, 0, 0); bc.drawImage(bl, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = T.bloom || .34; c.drawImage(bl, -6, -6, W + 12, H + 12); c.globalCompositeOperation = 'source-over'; }
    if (!gpu) { const v = c.createRadialGradient(W / 2, H * .48, Math.min(W, H) * .45, W / 2, H / 2, Math.hypot(W, H) * .58); v.addColorStop(0, 'rgba(4,4,22,0)'); v.addColorStop(1, 'rgba(4,4,22,.5)'); c.globalAlpha = 1; c.fillStyle = v; c.fillRect(0, 0, W, H); }
    if (flash > 0) { c.globalAlpha = flash * .5; c.fillStyle = '#fff3d0'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (gpu) { if (gpu.lost) return quality(3); gpu.draw(cv, { t, bloom: T.bloom ? .3 : .42, kick: calm.matches ? 0 : Math.min(1, shake / 14 + (p.ds > 0 ? .25 : 0)), deep: L.theme === 'cave' ? -.24 : .34, cool: T.night[1], warm: T.glow }); }
  }

  // ---- Input
  const held = {}, tap = {}, MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', Space: 'j', KeyZ: 'j', KeyX: 'a', KeyJ: 'a', KeyK: 'd', KeyC: 'd', ShiftLeft: 'd', ShiftRight: 'd' };
  const keys = () => touch ? { move: 'Slide the left pad', jump: 'Jump', spark: 'Spark', dash: 'Dash', up: 'push the pad up and' } : { move: 'Arrow keys or A D', jump: 'Space', spark: 'X', dash: 'Shift', up: 'hold up and' };
  addEventListener('keydown', e => { if (e.repeat && MAP[e.code]) { if (mode === 'play') e.preventDefault(); return; } if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); return; } if (e.code === 'KeyM') return mute(); if (MAP[e.code] && mode === 'play') { held[MAP[e.code]] = 1; touch = false; document.body.classList.remove('touch'); e.preventDefault(); } });
  addEventListener('keyup', e => { if (MAP[e.code]) held[MAP[e.code]] = 0; }); addEventListener('blur', () => { for (const k in held) held[k] = 0; });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { touch = true; document.body.classList.add('touch'); } }); if (touch) document.body.classList.add('touch');
  const pad = $('pad'), nub = $('nub'); const padMove = e => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; tap.l = x < -.16 ? 1 : 0; tap.r = x > .16 ? 1 : 0; tap.u = y < -.5 ? 1 : 0; nub.style.transform = `translate(${clamp(x, -1, 1) * 42}px,${clamp(y, -1, 1) * 26}px)`; };
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); padMove(e); }); pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) padMove(e); }); for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, () => { tap.l = tap.r = tap.u = 0; nub.style.transform = ''; });
  for (const [id, k] of [['bj', 'j'], ['ba', 'a'], ['bd', 'd']]) { const b = $(id); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); tap[k] = 1; b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { tap[k] = 0; b.classList.remove('on'); }); } addEventListener('contextmenu', e => mode === 'play' && e.preventDefault());
  let padStart = 0; function input() { const k = {}; for (const n of 'lrujad') k[n] = held[n] || tap[n] ? 1 : 0; const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (g) { const b = i => g.buttons[i]?.pressed; if (g.axes[0] < -.35 || b(14)) k.l = 1; if (g.axes[0] > .35 || b(15)) k.r = 1; if (g.axes[1] < -.5 || b(12)) k.u = 1; if (b(0)) k.j = 1; if (b(2)) k.a = 1; if (b(1) || b(5) || b(7)) k.d = 1; if (b(9) && !padStart) pause(); padStart = b(9); } return k; }

  // ---- HUD and menus
  const FL = '<svg viewBox="0 0 24 30"><path d="M12 1c2 6 9 9 9 17a9 9 0 0 1-18 0c0-5 3-7 4-10 2 2 3 3 3 5 2-3 3-7 2-12z"/></svg>', lanterns = () => L.ents.filter(e => e.t === 'lantern').length; let hudKey = '';
  function hud(force) { const b = S.ents.find(e => e.t === 'hush'), on = b && b.st !== 'wait' && b.st !== 'dead', k = [S.p.hp, S.glim, S.lit, on && b.hp, L.i, S.tries].join(); if (k === hudKey && !force) return; hudKey = k; $('hp').innerHTML = [0, 1, 2, 3].map(i => `<i class="${i < S.p.hp ? 'on' : ''}">${FL}</i>`).join(''); $('hp').setAttribute('aria-label', `${S.p.hp} of 4 flames`); $('glim').textContent = S.glim; $('lan').innerHTML = S.ents.filter(e => e.t === 'lantern').map((e, i) => `<i class="${i < S.lit ? 'on' : ''}"></i>`).join(''); $('lan').setAttribute('aria-label', `${S.lit} of ${lanterns()} lanterns awake`); $('tries').hidden = !L.tries; if (L.tries) { $('tries').innerHTML = 'Tries' + [0, 1, 2].map(i => `<i class="${i < S.tries ? 'on' : ''}"></i>`).join(''); $('tries').setAttribute('aria-label', `${S.tries} of 3 attempts left`); } $('boss').hidden = !on; if (on) $('bossbar').style.width = Math.max(0, b.hp / 26 * 100) + '%'; }
  let toastT, cardT; function toast(s) { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 1900); }
  function card(a, b) { $('card').innerHTML = '<b></b><span></span>'; $('card').firstChild.textContent = a; $('card').lastChild.textContent = b; $('card').classList.add('on'); clearTimeout(cardT); cardT = setTimeout(() => $('card').classList.remove('on'), 4200); }
  function hint() { const k = keys(), e = S.ents.find(e => e.t === 'hint' && Math.abs(e.x - S.p.x) < 170 && Math.abs(e.y - S.p.y) < 240), s = e && { move: `${k.move} to walk.`, jump: `${k.jump} to jump. Hold it to go higher.`, spark: `${k.spark} throws a spark. Wake the sleeping lantern!`, lob: `To throw high, ${k.up} press ${k.spark}.`, burn: `Brambles burn. Hold ${k.spark} for a bigger spark.`, glide: `Jump, then press and hold ${k.jump} again to float across.`, thread: `Stand near a golden hook and press ${k.spark}. ${k.jump} lets go.`, dash: `${k.dash} bursts through enemies.`, run: 'Take a breath. Then run, and do not stop.', tries: 'Up here you get 3 attempts. Lose them all and the level starts again.', ice: 'Ice! It takes longer to stop.', jet: 'Wait for the fire to die down, then go.', blink: 'These fade in and out. Watch the flicker.' }[e.s]; if (s) $('hint').textContent = s; $('hint').classList.toggle('on', !!s && !$('card').classList.contains('on')); }
  const show = id => { size(); for (const s of ['title', 'map', 'pause', 'done']) $(s).hidden = s !== id; $('hud').hidden = id !== null; $('pads').hidden = id !== null; if (id) { $('hint').classList.remove('on'); $('card').classList.remove('on'); $(id).querySelector('.go')?.focus({ preventScroll: true }); } };
  function map() {
    mode = 'map'; if (L.i) load(0); show('map'); const tot = Object.values(save.best).reduce((a, b) => a + b.lit, 0); $('tally').textContent = `${tot} of ${Levels.LEVELS.length * 5} lanterns awake`;
    $('nodes').innerHTML = Levels.LEVELS.map((d, i) => { const b = save.best[i], ok = i < save.open, t = d.theme; return `<li><button ${ok ? '' : 'disabled'} class="${i === save.open - 1 ? 'go' : ''}" data-i="${i}"><canvas width="480" height="270" data-t="${t}" aria-hidden="true"></canvas><b>${d.name}</b><span>${ok ? b ? `${b.lit}/5 lanterns, ${b.glim} glimmers` : i > 4 ? 'You get 3 attempts.' : d.blurb : 'Still dark'}</span></button></li>`; }).join('');
    for (const n of $('nodes').querySelectorAll('canvas')) n.getContext('2d').drawImage(thumb(n.dataset.t), 0, 0);
    $('nodes').querySelector('.go')?.focus({ preventScroll: true });
  }
  const thumbs = {};
  function thumb(name) {
    if (thumbs[name]) return thumbs[name]; const t = THEMES[name], n = Art.canvas(480, 270), c = n.getContext('2d'); c.fillStyle = Art.grad(c, 0, 270, mix(t.night[0], t.dawn[0], .25), mix(t.night[1], t.dawn[1], .25), mix(t.night[2], t.dawn[2], .25)); c.fillRect(0, 0, 480, 270);
    if ((t.paint || name) !== 'cave') { c.globalCompositeOperation = 'lighter'; GL(c, 350, 76, 150, '#bcd0ff', .6); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#f4f4ff'; blob(c, 350, 76, 24); }
    for (let i = 0; i < 3; i++) { c.globalAlpha = 1; c.drawImage(Art.layer(name, i, .6), 120, 222, 480, 270, 0, 0, 480, 270); c.fillStyle = Art.grad(c, 60, 270, rgba(t.night[2], 0), rgba(t.night[2], .34 - i * .1)); c.fillRect(0, 0, 480, 270); }
    return thumbs[name] = n;
  }
  $('nodes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) play(+b.dataset.i); });
  function play(i) { Sound.init(); real = null; if (!save.gfx && step > 0 && settle < Infinity && i !== L.i) quality(step - 1); if (settle < Infinity) settle = tv + 2; bad = slowest = 0; load(i); document.body.dataset.dash = S.pw.dash || ''; Sound.song(L.theme); mode = 'play'; for (const k in held) held[k] = 0; for (const k in tap) tap[k] = 0; show(null); card(L.name, L.blurb); last = 0; cv.focus({ preventScroll: true }); }
  function pause() { if (mode !== 'play') return; mode = 'pause'; show('pause'); $('hud').hidden = false; Sound.hush(true); }
  function resume() { mode = 'play'; show(null); Sound.hush(false); last = 0; }
  function finish() {
    mode = 'done'; const i = L.i, b = save.best[i] || { lit: 0, glim: 0 }; save.best[i] = { lit: Math.max(b.lit, S.lit), glim: Math.max(b.glim, S.glim) }; save.open = Math.max(save.open, Math.min(Levels.LEVELS.length, i + 2)); store(); show('done');
    const all = S.lit === lanterns(), end = i === Levels.LEVELS.length - 1, boss = i === 4; $('donet').textContent = end ? 'Morning, for good' : boss ? 'The Hush is gone' : `${L.name} is awake`; $('donep').textContent = end ? 'The highest lamp catches, and every window in the valley turns gold. Wickle yawns, and goes home to breakfast.' : boss ? 'It comes apart like fog. But up on the high pass three last places are still dark, and there you only get 3 attempts.' : all ? 'Every lantern found. The sky is turning pink.' : 'Some lanterns are still asleep here. You can come back for them.';
    $('dones').innerHTML = `<li><b>${S.lit}/${lanterns()}</b>lanterns</li><li><b>${S.glim}/${L.glims.length}</b>glimmers</li><li><b>${Math.floor(S.t / 60)}:${String(Math.floor(S.t % 60)).padStart(2, '0')}</b>time</li>`; $('next').textContent = end ? 'Back to the map' : 'Next level'; $('next').onclick = () => end ? map() : play(i + 1);
  }
  function mute() { save.mute = save.mute ? 0 : 1; Sound.mute(!!save.mute); store(); for (const b of document.querySelectorAll('.mute')) { b.textContent = save.mute ? 'Sound is off' : 'Sound is on'; b.setAttribute('aria-pressed', !save.mute); } }
  function depth() { for (const b of document.querySelectorAll('.depth')) { b.textContent = save.depth ? '3D view moves' : '3D view is still'; b.setAttribute('aria-pressed', !!save.depth); } }
  const GFX = { '': 'Graphics: auto', best: 'Graphics: sharpest', smooth: 'Graphics: smoothest' };
  function gfx() { for (const b of document.querySelectorAll('.gfx')) b.textContent = GFX[save.gfx || '']; }
  gfx(); for (const b of document.querySelectorAll('.gfx')) b.addEventListener('click', () => { const ks = Object.keys(GFX); save.gfx = ks[(ks.indexOf(save.gfx || '') + 1) % 3]; save.step = 0; store(); gfx(); quality(save.gfx === 'smooth' ? 3 : 0); draw(tv, 0); });
  depth(); for (const b of document.querySelectorAll('.depth')) b.addEventListener('click', () => { save.depth = save.depth ? 0 : 1; store(); depth(); });
  save.mute = save.mute ? 0 : 1; mute();
  const on = (id, f) => $(id).addEventListener('click', f);
  on('start', () => { Sound.init(); Sound.song('wood'); Object.keys(save.best).length ? map() : play(0); }); on('levels', () => { Sound.init(); Sound.song('wood'); map(); }); on('pz', pause); on('res', resume); on('retry', () => { Sound.hush(false); play(L.i); }); on('quit', () => { Sound.hush(false); map(); }); on('again', () => play(L.i)); on('tomap', map); on('back', () => { mode = 'title'; show('title'); });
  for (const b of document.querySelectorAll('.mute')) b.addEventListener('click', mute);
  function sleep(on) { if (on) { pause(); Sound.hush(true); } else if (mode !== 'pause') Sound.hush(false); last = 0; }
  document.addEventListener('visibilitychange', () => sleep(document.hidden));

  // ---- Where the eye is, for the off-axis view
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { aim.x = (e.clientX / innerWidth * 2 - 1) * 150; aim.y = (e.clientY / innerHeight * 2 - 1) * 60; } });
  // Turning the phone moves the eye the other way. The leak lets any resting angle become the middle.
  addEventListener('devicemotion', e => {
    const r = e.rotationRate; if (!r || r.beta === null || window.PhoneTilt) return; const a = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180, dt = Math.min(.05, (e.interval || 16) / 1000) * Math.PI / 180;
    const x = (r.alpha || 0) * dt, y = (r.beta || 0) * dt; turn(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), dt * 180 / Math.PI);
  });
  function turn(rx, ry, dt) { const k = Math.exp(-dt * .5); tilt.x = clamp(tilt.x * k - ry * 620, -190, 190); tilt.y = clamp(tilt.y * k - rx * 420, -80, 80); }
  function look(dt) { const k = Math.min(1, dt * 7), p = S.p, on = save.depth; eye.x += ((on ? clamp(aim.x + tilt.x + (mode === 'play' ? p.vx * .16 : Math.sin(tv * .4) * 50), -200, 200) : 0) - eye.x) * k; eye.y += ((on ? clamp(aim.y + tilt.y, -85, 85) : 0) - eye.y) * k; }
  function back() { // the phone's back button; false means there is nothing left to go back to
    if (mode === 'play') pause(); else if (mode === 'pause') $('quit').click(); else if (mode === 'done') map(); else if (mode === 'map') $('back').click(); else return false; return true;
  }

  // ---- Loop
  let bad = 0, settle = 0, real = null, pace = 1 / 60, slowest = 0;
  // Called for each frame of play while the picture quality is on auto.
  function judge(raw) {
    pace += (raw - pace) * .04; if (raw <= .024) { if (bad > 0) bad -= .5; return; } if (++bad <= 50) return;
    bad = 0; settle = tv + 1.5; slowest ||= pace; if (step < STEPS.length - 1) { quality(step + 1); save.step = step; return store(); }
    // Simpler pictures made no difference, so the screen itself is held at a low rate (battery saver): be sharp instead.
    if (pace > slowest * .85) { settle = Infinity; quality(1); save.step = 1; store(); }
  }
  function frame(now) {
    requestAnimationFrame(frame); const raw = last ? (now - last) / 1000 : 1 / 60; last = now; let dt = Math.min(.05, raw); for (const f of [60, 90, 120, 144]) if (Math.abs(dt - 1 / f) < .0009) dt = 1 / f; // steady frames, steady motion
    if (mode === 'pause') return;
    if (mode === 'play' && !save.gfx && tv > settle && raw < .2) judge(raw);
    tv += dt; look(dt); update(dt, mode === 'play' ? input() : {}); draw(tv, dt);
  }
  function pose() { // the title picture: Wickle beside a sleeping lantern
    const p = S.p, tall = H > W; p.x = 2010; p.y = ground(L, p.x); p.f = -1; cam.x = p.x - (tall ? 10 : W * .2) + Math.sin(tv * .25) * 8; cam.y = p.y - (tall ? H * .24 : H * .31);
  }
  let wet = false; function splash() { const y = pool(), p = S.p, now = !T.float && p.y > y; if (now && !wet && mode === 'play') { const hot = L.theme === 'ember' || L.theme === 'forge'; for (let i = 0; i < 22; i++) part({ x: p.x + (Math.random() - .5) * 30, y, vx: (Math.random() - .5) * 240, vy: -120 - Math.random() * 320, g: 900, r: 3 + Math.random() * 5, col: hot ? FIRE[i % 3] : mix(T.night[2], '#ffffff', .6), life: .5 + Math.random() * .5 }); ring(p.x, y, 60, hot ? '#ffd27a' : '#ffffff'); Sound.play('splat'); } wet = now; }
  function update(dt, k) {
    { const p = S.p; if (real && p.x === real.vx && p.y === real.vy) { p.x = real.x; p.y = real.y; } real = null; }
    let bx = S.p.x, by = S.p.y;
    if (freeze > 0) freeze -= dt; else if (mode !== 'map') { acc += dt; while (acc >= STEP) { acc -= STEP; bx = S.p.x; by = S.p.y; Sim.step(L, S, k); if (freeze > 0) { acc = 0; break; } } }
    for (const e of S.ev) { if (EV[e[0]] && mode !== 'title') EV[e[0]](e[1], e[2], e[3]); if (e[0] === 'glim') { glimN = tv - glimT < .6 ? glimN + 1 : 0; glimT = tv; } if (mode === 'play') Sound.play(e[0], e[0] === 'glim' ? glimN : e[3]); } S.ev.length = 0;
    const p = S.p; splash();
    // Draw Wickle between the last two steps, so fast screens see smooth movement
    if (mode === 'play' && freeze <= 0 && Math.abs(p.x - bx) < 12 && Math.abs(p.y - by) < 12) { const q = acc / STEP; real = { x: p.x, y: p.y, vx: bx + (p.x - bx) * q, vy: by + (p.y - by) * q }; p.x = real.vx; p.y = real.vy; }
    run += Math.abs(p.vx) * dt * .045; if (p.g && Math.abs(p.vx) > 200 && Math.random() < dt * 9) dust(p.x - p.f * 10, p.y, 1);
    for (const m of S.em) if (Math.random() < dt * 60) part({ x: m.x, y: m.y, vx: (Math.random() - .5) * 40, vy: -Math.random() * 50, r: m.big ? 16 : 9, col: FIRE[Math.random() * 3 | 0], k: 'glow', life: .35 });
    for (let i = parts.length; i--;) { const q = parts[i]; q.life -= dt; if (q.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } q.vy += q.g * dt; if (q.drag) { const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy *= d; } q.x += q.vx * dt; q.y += q.vy * dt; }
    sq += -sq * Math.min(1, dt * 11); shake *= Math.exp(-dt * 9); if (shake < .3) shake = 0; flash = Math.max(0, flash - dt * 1.4);
    const goal = mode === 'title' || mode === 'map' ? .12 : S.win ? 1 : Math.min(1, S.lit / lanterns() * .6 + clamp(p.x / L.w, 0, 1) * .3); dawn += (goal - dawn) * Math.min(1, dt * 1.2);
    if (mode === 'title' || mode === 'map') pose(); else camTo(false, dt);
    if (mode === 'play') { hud(); hint(); }
  }
  quality(save.gfx === 'best' ? 0 : save.gfx === 'smooth' ? 3 : save.step || 0); load(0); show('title'); requestAnimationFrame(frame);

  // A new version of the page reloads it: pick the level up again at the last lamp post.
  const hot = window.claude?.hot; hot?.snapshot?.(() => mode === 'play' || mode === 'pause' ? { i: L.i, cp: S.cp, tries: S.tries, lit: S.ents.map(e => e.on || 0), glim: S.glim, got: S.got } : {});
  hot?.ready?.(d => { if (d?.cp && Levels.LEVELS[d.i]) { play(d.i); S.cp = d.cp; S.p.x = d.cp[0]; S.p.y = d.cp[1]; S.ents.forEach((e, n) => { if (d.lit?.[n]) e.on = 1; }); S.lit = S.ents.filter(e => e.t === 'lantern' && e.on).length; S.glim = d.glim; S.tries = d.tries || S.tries; S.got = d.got; camTo(true); pause(); } });
  window.Wickle = { get S() { return S; }, get L() { return L; }, play, update, draw, eye, turn, back, sleep, held, show, get cam() { return cam; }, camTo, map, finish, get mode() { return mode; }, get gpu() { return !!gpu; }, get step() { return step; }, quality };
})();
