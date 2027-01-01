'use strict';
/* Every texture in the game, painted in code: a 512px sheet of 64px tiles, and one backdrop per level.
   Most tiles are light grey so that the colour of the model shows through them. */

const T = {
  WHITE: 0, GRASS: 1, DIRT: 2, PLANK: 3, BARK: 4, PAPERBARK: 5, ROCK: 6, BRICK: 7,
  PLATE: 8, RUST: 9, CORRUGATED: 10, WHEAT: 11, GLOOP: 12, LEAF: 13, FROND: 14, REED: 15,
  TUFT: 16, FLOWER: 17, HAZARD: 18, WEAVE: 19, GLOW: 20, STAR: 21, PUFF: 22, BUBBLE: 23,
  SHADOW: 24, CLAY: 25, TYRE: 26, SPLAT: 27, SAND: 28, JUNK: 29, SHARD: 30, ARROW: 31,
  CONE: 32, CLOTH: 33, FUR: 34, LILY: 35, MESH: 36, BOLT: 37, WATER: 38, RING: 39, CANE: 40, MESHWIRE: 41,
};

function paintAtlas() {
  const S = 64, cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
  /* Runs f with the origin at the tile, clipped to it. */
  const tile = (id, f) => { const r = rng(id * 977 + 5); g.save(); g.translate(id % 8 * S, (id >> 3) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); f(r); g.restore(); };
  const fill = c => { g.fillStyle = c; g.fillRect(0, 0, S, S); };
  /* Speckle that wraps at the edges, so tiles repeat without a seam. */
  const speck = (r, n, lo, hi, w, h, a = .5) => { for (let i = 0; i < n; i++) { g.fillStyle = grey(r.range(lo, hi), a); const x = r() * S | 0, y = r() * S | 0, ww = 1 + r() * w | 0, hh = 1 + r() * h | 0; g.fillRect(x, y, ww, hh); g.fillRect(x - S, y, ww, hh); g.fillRect(x, y - S, ww, hh); } };
  const blob = (x, y, rad, c) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx, y + dy, rad, 0, TAU); g.fill(); } };

  tile(T.WHITE, () => fill('#fff'));
  tile(T.GRASS, r => { fill(grey(205)); speck(r, 90, 165, 235, 6, 6, .5); for (let i = 0; i < 150; i++) { const x = r() * S, y = r() * S, v = r.range(140, 255); g.strokeStyle = grey(v, .8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + r.range(-2, 2), y - r.range(3, 7)); g.stroke(); } });
  tile(T.DIRT, r => { fill(grey(215)); for (let i = 0; i < 26; i++) blob(r() * S, r() * S, r.range(3, 9), grey(r.range(190, 240), .35)); speck(r, 130, 160, 250, 3, 2, .55); for (let i = 0; i < 9; i++) { const x = r() * S, y = r() * S, q = r.range(1.5, 3); blob(x, y + 1, q, grey(140, .8)); blob(x, y, q, grey(245)); } });
  tile(T.PLANK, r => { for (let i = 0; i < 4; i++) { const y = i * 16; g.fillStyle = grey(r.range(195, 235)); g.fillRect(0, y, S, 16); for (let k = 0; k < 9; k++) { g.fillStyle = grey(r.range(150, 250), .45); g.fillRect(r() * S - 12, y + 1 + r() * 13 | 0, 8 + r() * 34, 1); } g.fillStyle = grey(70); g.fillRect(0, y + 15, S, 1); g.fillStyle = grey(252, .8); g.fillRect(0, y, S, 1); g.fillStyle = grey(85); for (const x of [5, 57]) g.fillRect(x, y + 7, 2, 2); } });
  tile(T.BARK, r => { fill(grey(185)); for (let i = 0; i < 46; i++) { g.fillStyle = grey(r.range(110, 245), .6); const x = r() * S | 0, y = r() * S | 0, h = 8 + r() * 26; g.fillRect(x, y, 1 + r() * 2, h); g.fillRect(x, y - S, 1 + r() * 2, h); } });
  tile(T.PAPERBARK, r => { fill(grey(238)); for (let i = 0; i < 20; i++) { const x = r() * S, y = r() * S | 0, w = 8 + r() * 22, h = 2 + r() * 5; g.fillStyle = r() < .5 ? '#c9a98c' : '#f8efe2'; g.fillRect(x, y, w, h); g.fillRect(x - S, y, w, h); g.fillStyle = '#7d6655'; g.fillRect(x, y + h, w, 1); g.fillRect(x - S, y + h, w, 1); } });
  tile(T.ROCK, r => { const p = []; for (let i = 0; i < 13; i++) p.push([r() * S, r() * S, r.range(165, 245)]); for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) { let a = 1e9, b = 1e9, v = 0; for (const q of p) { const dx = Math.min(Math.abs(x - q[0]), S - Math.abs(x - q[0])), dy = Math.min(Math.abs(y - q[1]), S - Math.abs(y - q[1])), d = Math.hypot(dx, dy * 1.3); if (d < a) { b = a; a = d; v = q[2]; } else if (d < b) b = d; } g.fillStyle = grey(b - a < 2 ? 115 : v - a * 1.6 + r() * 14); g.fillRect(x, y, 2, 2); } });
  tile(T.BRICK, r => { fill(grey(110)); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * 32 + (j & 1) * 16, v = r.range(185, 245); g.fillStyle = grey(v); g.fillRect(x + 1, j * 16 + 1, 30, 14); g.fillStyle = grey(v - 35); g.fillRect(x + 1, j * 16 + 12, 30, 3); } speck(r, 60, 130, 255, 3, 2, .3); });
  tile(T.PLATE, r => { fill(grey(205)); speck(r, 50, 180, 235, 14, 1, .5); g.strokeStyle = grey(110); g.strokeRect(.5, .5, 63, 63); g.strokeStyle = grey(250); g.beginPath(); g.moveTo(1.5, 62); g.lineTo(1.5, 1.5); g.lineTo(62, 1.5); g.stroke(); for (const x of [7, 32, 57]) for (const y of [7, 57]) { blob(x, y + 1, 2.4, grey(95)); blob(x, y, 2, grey(252)); } });
  tile(T.RUST, r => { fill('#c9c2ba'); for (let i = 0; i < 24; i++) blob(r() * S, r() * S, r.range(3, 10), r.pick(['rgba(178,88,38,.5)', 'rgba(120,58,30,.45)', 'rgba(215,130,62,.45)'])); speck(r, 90, 70, 200, 3, 3, .3); });
  tile(T.CORRUGATED, r => { for (let x = 0; x < S; x++) { g.fillStyle = grey(195 + 55 * Math.sin(x / 8 * TAU)); g.fillRect(x, 0, 1, S); } for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(150,80,40,.28)'; g.fillRect(r() * S | 0, r() * 40 | 0, 2 + r() * 5, 10 + r() * 30); } g.fillStyle = grey(90); for (let x = 2; x < S; x += 16) g.fillRect(x, 5, 2, 2); });
  tile(T.WHEAT, r => { for (let i = 0; i < 120; i++) { const x = r() * S, h = r.range(30, 60), v = r.range(.65, 1); g.strokeStyle = `rgb(${255 * v},${212 * v},${105 * v})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - h * .6, x + r.range(-6, 6), S - h); g.stroke(); g.fillStyle = `rgb(${255 * v},${228 * v},${140 * v})`; g.fillRect(x + r.range(-4, 4), S - h, 2, 7); } g.fillStyle = '#b98a35'; g.globalCompositeOperation = 'destination-over'; g.fillRect(0, 26, S, S); });
  tile(T.GLOOP, r => { fill(grey(190)); for (let i = 0; i < 20; i++) blob(r() * S, r() * S, r.range(4, 11), grey(r.range(150, 225), .55)); for (let i = 0; i < 9; i++) { const x = r() * S, y = r() * S, q = r.range(2, 4.5); blob(x, y, q, grey(125)); blob(x - .6, y - .8, q - 1, grey(235)); blob(x - 1, y - 1.5, 1, grey(255)); } });
  tile(T.WATER, r => { fill(grey(200)); for (let i = 0; i < 34; i++) { g.strokeStyle = grey(r.range(165, 255), .6); g.lineWidth = 1.5; const x = r() * S, y = r() * S, w = r.range(5, 12); for (const dx of [0, -S]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + w / 2, y - 3, x + dx + w, y); g.stroke(); } } });
  tile(T.LEAF, r => { for (let i = 0; i < 130; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 25, x = 32 + Math.cos(a) * d, y = 32 + Math.sin(a) * d * .95, v = r.range(120, 255) - y * .9 + 20; g.fillStyle = grey(clamp(v, 90, 255)); g.save(); g.translate(x, y); g.rotate(r() * TAU); g.beginPath(); g.ellipse(0, 0, 6, 2.4, 0, 0, TAU); g.fill(); g.restore(); } });
  tile(T.FROND, r => { g.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = lerp(-1.25, 1.25, i / 8), L = r.range(40, 60); const ex = 32 + Math.sin(a) * L * .8, ey = 64 - Math.cos(a) * L; g.strokeStyle = grey(r.range(150, 250)); g.beginPath(); g.moveTo(32, 64); g.quadraticCurveTo(32 + Math.sin(a) * L * .25, 64 - L * .9, ex, ey); g.stroke(); for (let k = .3; k < 1; k += .09) { const x = lerp(32, ex, k), y = lerp(64, ey, k) - Math.sin(k * 3.1) * 7; g.fillStyle = grey(r.range(150, 255)); g.fillRect(x - 3, y, 7, 2); } } });
  tile(T.REED, r => { for (let i = 0; i < 17; i++) { const x = r.range(3, 61), h = r.range(28, 60), v = r.range(135, 245); g.strokeStyle = grey(v); g.lineWidth = 2; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - h * .5, x + r.range(-7, 7), S - h); g.stroke(); } for (let i = 0; i < 4; i++) { const x = r.range(8, 56), h = r.range(38, 50); g.fillStyle = grey(190); g.fillRect(x, S - h, 1.5, h); g.fillStyle = '#7a4a26'; g.fillRect(x - 1.5, S - h - 10, 5, 12); } });
  tile(T.TUFT, r => { for (let i = 0; i < 26; i++) { const x = r.range(14, 50), h = r.range(18, 46); g.strokeStyle = grey(r.range(140, 255)); g.lineWidth = 2; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - h * .6, x + (x - 32) * .6 + r.range(-4, 4), S - h); g.stroke(); } });
  tile(T.FLOWER, r => { for (let i = 0; i < 6; i++) { const x = r.range(8, 56), y = r.range(8, 40); g.fillStyle = '#5c8a3a'; g.fillRect(x, y, 2, 64); g.fillStyle = r.pick(['#ff8fb8', '#ffd84d', '#fff4e0', '#ff7a4d']); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.beginPath(); g.arc(x + 1 + Math.cos(a) * 4, y + Math.sin(a) * 4, 3, 0, TAU); g.fill(); } g.fillStyle = '#8a4a1e'; g.beginPath(); g.arc(x + 1, y, 2.2, 0, TAU); g.fill(); } });
  tile(T.HAZARD, () => { fill('#ffc928'); g.fillStyle = '#2a2530'; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 64); g.lineTo(i * 32 + 16, 64); g.lineTo(i * 32 + 80, 0); g.lineTo(i * 32 + 64, 0); g.fill(); } });
  tile(T.WEAVE, () => { fill(grey(225)); g.strokeStyle = grey(140); g.lineWidth = 2; for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } });
  const radial = stops => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 31); for (const [p, c] of stops) q.addColorStop(p, c); fill(q); };
  tile(T.GLOW, () => radial([[0, 'rgba(255,255,255,1)'], [.3, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]));
  tile(T.SHADOW, () => radial([[0, 'rgba(255,255,255,1)'], [.55, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]));
  tile(T.STAR, () => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i & 1 ? 6 : 30; g.lineTo(32 + Math.cos(a) * q, 32 + Math.sin(a) * q); } g.fill(); });
  tile(T.PUFF, r => { for (let i = 0; i < 13; i++) { const a = r() * TAU, d = r() * 15; g.fillStyle = grey(r.range(205, 255)); g.beginPath(); g.arc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r.range(8, 14), 0, TAU); g.fill(); } });
  tile(T.BUBBLE, () => { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 27, 0, TAU); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 18, 3.5, 4.5); g.stroke(); });
  tile(T.RING, () => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.stroke(); });
  tile(T.CLAY, r => { fill(grey(225)); speck(r, 70, 180, 245, 8, 1, .5); g.fillStyle = '#fff3d8'; g.fillRect(0, 20, S, 4); g.fillRect(0, 40, S, 4); g.strokeStyle = '#fff3d8'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(i * 8, i & 1 ? 27 : 37); g.stroke(); });
  tile(T.TYRE, () => { fill(grey(200)); g.fillStyle = grey(110); for (let i = 0; i < 8; i++) { g.fillRect(i * 8, 0, 3, 30); g.fillRect(i * 8 + 4, 34, 3, 30); } g.fillRect(0, 31, S, 2); });
  tile(T.SPLAT, r => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 15, 0, TAU); g.fill(); for (let i = 0; i < 11; i++) { const a = r() * TAU, d = r.range(14, 27); g.beginPath(); g.arc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r.range(2, 5), 0, TAU); g.fill(); } });
  tile(T.SAND, r => { fill(grey(225)); speck(r, 190, 185, 255, 2, 1, .5); for (let y = 5; y < S; y += 16) { g.strokeStyle = grey(180, .6); g.beginPath(); for (let x = 0; x <= S; x += 4) g.lineTo(x, y + Math.sin(x / S * TAU) * 3); g.stroke(); } });
  tile(T.JUNK, r => { fill('#6b6470'); for (let i = 0; i < 46; i++) { g.save(); g.translate(r() * S, r() * S); g.rotate(r() * TAU); g.fillStyle = r.pick(['#b56a3c', '#8fa3ad', '#c9b27a', '#55606e', '#a84848', '#4d8a86', '#d8d2c4', '#7a5a8a']); const w = r.range(5, 17), h = r.range(4, 11); g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-w / 2, h / 2 - 2, w, 2); g.restore(); } });
  tile(T.SHARD, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(8, 50); g.lineTo(28, 8); g.lineTo(56, 34); g.lineTo(40, 58); g.fill(); });
  tile(T.ARROW, () => { fill(grey(225)); g.fillStyle = '#5a3418'; g.beginPath(); g.moveTo(10, 24); g.lineTo(34, 24); g.lineTo(34, 10); g.lineTo(58, 32); g.lineTo(34, 54); g.lineTo(34, 40); g.lineTo(10, 40); g.fill(); });
  tile(T.CONE, () => { fill('#ff7a2e'); g.fillStyle = '#fff'; g.fillRect(0, 22, S, 14); });
  tile(T.CLOTH, r => { fill(grey(225)); for (let y = 0; y < S; y += 4) { g.fillStyle = grey(y & 4 ? 205 : 245, .6); g.fillRect(0, y, S, 2); } });
  tile(T.FUR, r => { fill(grey(228)); for (let i = 0; i < 130; i++) { g.fillStyle = grey(r.range(185, 255), .7); g.fillRect(r() * S | 0, r() * S | 0, 1, 2 + r() * 5); } });
  tile(T.LILY, r => { g.fillStyle = grey(210); g.beginPath(); g.moveTo(32, 32); g.arc(32, 32, 31, .25, TAU - .25); g.fill(); g.strokeStyle = grey(150); g.lineWidth = 1.5; for (let i = 1; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * 29, 32 + Math.sin(a) * 29); g.stroke(); } });
  tile(T.MESH, () => { fill(grey(235)); g.fillStyle = grey(150); for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 8) g.fillRect(x + 2, y + 2, 4, 4); });
  tile(T.MESHWIRE, () => { g.strokeStyle = grey(225); g.lineWidth = 2; for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } });
  tile(T.BOLT, r => { g.strokeStyle = '#fff'; g.lineWidth = 4; for (const y0 of [18, 44]) { g.beginPath(); g.moveTo(0, y0); for (let x = 8; x < S; x += 8) g.lineTo(x, y0 + r.range(-12, 12)); g.lineTo(S, y0); g.stroke(); } });
  tile(T.CANE, r => { for (let x = 0; x < S; x += 8) { g.fillStyle = grey(r.range(195, 245)); g.fillRect(x, 0, 7, S); g.fillStyle = grey(110); g.fillRect(x + 7, 0, 1, S); const y = r() * S | 0; g.fillRect(x, y, 7, 2); } });
  /* Hard edges for cut-outs, like the old hardware; soft ones only for glows and shadows. */
  const im = g.getImageData(0, 0, 512, 512), d = im.data, soft = [T.GLOW, T.SHADOW];
  for (let i = 0; i < 512 * 512; i++) { const id = ((i / 512 | 0) >> 6) * 8 + ((i % 512) >> 6); if (!soft.includes(id)) d[i * 4 + 3] = d[i * 4 + 3] > 110 ? 255 : 0; }
  g.putImageData(im, 0, 0);
  return cv;
}

/** Paints the scenery behind a level: 1024 x 256, repeating sideways. The horizon is at y = 168. */
function paintBackdrop(kind) {
  const W = 1024, H = 256, HZ = 168, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), r = rng(kind.length * 991 + kind.charCodeAt(0));
  const sky = stops => { const q = g.createLinearGradient(0, 0, 0, HZ + 10); stops.forEach(([p, c]) => q.addColorStop(p, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  /* Rolling or jagged outline that joins up at both ends. */
  const hills = (base, amp, col, waves, jag = 0) => {
    const ph = waves.map(() => r() * TAU); g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) { let y = 0; waves.forEach((w, i) => { const t = x / W * TAU * w + ph[i]; y += (jag ? Math.abs(Math.sin(t)) * 2 - 1 : Math.sin(t)) / (i + 1); }); g.lineTo(x, base - y * amp); }
    g.lineTo(W, H); g.fill();
  };
  const cloud = (x, y, s, c1, c2) => { for (const dx of [0, -W]) for (const [c, o] of [[c2, 3], [c1, 0]]) { g.fillStyle = c; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x + dx + (i - 2.5) * s * .8, y + o + Math.abs(i - 2.5) * s * .12, s * (1.1 - Math.abs(i - 2.5) * .22), s * (.62 - Math.abs(i - 2.5) * .12), 0, 0, TAU); g.fill(); } } };
  const gum = (x, base, h, c) => { g.fillStyle = c; g.fillRect(x, base - h, 2 + h / 18, h); for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(x + r.range(-h * .3, h * .35), base - h * r.range(.8, 1.15), h * r.range(.14, .24), h * r.range(.08, .14), 0, 0, TAU); g.fill(); } };
  const below = c => { g.fillStyle = c; g.fillRect(0, HZ + 12, W, H); };

  if (kind === 'creek') {
    sky([[0, '#3f7fc4'], [.5, '#8cc4de'], [.82, '#ffe3b0'], [1, '#ffc58c']]);
    g.fillStyle = '#fff3c9'; g.beginPath(); g.arc(300, 112, 22, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,240,190,.3)'; g.beginPath(); g.arc(300, 112, 40, 0, TAU); g.fill();
    for (let i = 0; i < 9; i++) cloud(r() * W, r.range(28, 105), r.range(14, 30), '#fff6e6', '#e8c9b8');
    hills(HZ - 16, 15, '#9aaecb', [2, 5, 9]); hills(HZ - 4, 10, '#7f9f9a', [3, 7, 12]);
    for (let i = 0; i < 70; i++) gum(r() * W, HZ + 10, r.range(18, 46), '#56805f');
    hills(HZ + 10, 5, '#41684c', [5, 11, 23]); below('#41684c');
  } else if (kind === 'mine') {
    sky([[0, '#0b0a18'], [.6, '#1a1430'], [1, '#2c1c40']]);
    for (let i = 0; i < 60; i++) { const x = r() * W, h = r.range(20, 90), w = r.range(10, 34); g.fillStyle = r.pick(['#140f24', '#1c1530', '#100c1c']); g.beginPath(); g.moveTo(x - w, 0); g.lineTo(x + w, 0); g.lineTo(x, h); g.fill(); g.beginPath(); g.moveTo(x - w, H); g.lineTo(x + w, H); g.lineTo(x, H - h - 40); g.fill(); }
    for (let i = 0; i < 90; i++) { const x = r() * W, y = r.range(40, 200); g.fillStyle = r.pick(['#4fd8c4', '#ff8fc0', '#8f9cff', '#ffc46b']); g.fillRect(x, y, 2, 2); if (r() < .3) { g.globalAlpha = .25; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); g.globalAlpha = 1; } }
  } else if (kind === 'farm') {
    sky([[0, '#5aa0c8'], [.45, '#f2cf8a'], [.8, '#ffab5c'], [1, '#ff8d4a']]);
    for (let i = 0; i < 6; i++) cloud(r() * W, r.range(25, 90), r.range(18, 34), '#ffe9c4', '#f0a870');
    hills(HZ - 10, 14, '#c98a5e', [2, 3, 7]); hills(HZ + 2, 8, '#d9a14c', [3, 5, 13]);
    for (let i = 0; i < 9; i++) { const x = r() * W, b = HZ + 6; g.fillStyle = '#8a5a3a'; g.fillRect(x, b - 40, 2, 40); g.fillRect(x - 1, b - 40, 4, 3); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.fillRect(x + Math.cos(a) * 8 - 1, b - 40 + Math.sin(a) * 8 - 1, 3, 3); } }
    for (let i = 0; i < 26; i++) gum(r() * W, HZ + 10, r.range(14, 34), '#8f6a3c');
    hills(HZ + 10, 4, '#e0b04c', [7, 15, 31]); below('#e0b04c');
  } else if (kind === 'storm') {
    sky([[0, '#151a38'], [.5, '#2f3a68'], [.85, '#6a5a92'], [1, '#a8709a']]);
    for (let i = 0; i < 22; i++) cloud(r() * W, r.range(6, 110), r.range(22, 54), r.pick(['#3a4270', '#454a7c', '#2b3158']), '#1b2044');
    g.strokeStyle = '#f4ecff'; g.lineWidth = 2; for (const x0 of [190, 655, 880]) { g.beginPath(); let x = x0, y = 60; g.moveTo(x, y); while (y < HZ - 10) { x += r.range(-13, 13); y += r.range(8, 18); g.lineTo(x, y); } g.stroke(); }
    hills(HZ + 2, 14, '#2a2c54', [3, 8, 13], 1);
    for (let i = 0; i < 26; i++) { const x = r() * W, h = r.range(18, 62); g.fillStyle = '#20224a'; g.fillRect(x, HZ + 12 - h, r.range(6, 20), h); if (r() < .6) { g.fillStyle = '#ffca6b'; g.fillRect(x + 3, HZ + 16 - h, 2, 3); } }
    below('#1b1d40');
  } else {
    sky([[0, '#3a1f52'], [.45, '#a33f6c'], [.8, '#ff8a52'], [1, '#ffc56b']]);
    g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(512, 142, 44, 0, TAU); g.fill();
    for (let i = 0; i < 12; i++) cloud(r() * W, r.range(16, 100), r.range(16, 36), '#d4607a', '#7c3264');
    hills(HZ - 6, 22, '#6e2f5a', [3, 7, 11], 1);
    for (let i = 0; i < 12; i++) { const x = r() * W, h = r.range(40, 90); g.fillStyle = '#4a2048'; g.fillRect(x, HZ + 10 - h, 5, h); g.fillRect(x - 30, HZ + 10 - h, 52, 4); g.fillRect(x - 28, HZ + 10 - h, 1, 24); }
    hills(HZ + 10, 13, '#3a1a3e', [6, 13, 29], 1); below('#3a1a3e');
  }
  return cv;
}
