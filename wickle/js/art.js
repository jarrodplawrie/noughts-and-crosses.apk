// Everything that is drawn: skies, parallax, ground, creatures and Wickle. No image files are used.
(function (root) {
  const { PIT, DX } = root.Levels, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const THEMES = {
    wood: { night: ['#07122e', '#123a5c', '#2f8a86'], dawn: ['#1d4f86', '#e2897a', '#ffd991'], lay: ['#2a6f7c', '#17505f', '#0c3044'], earth: ['#1d4a4a', '#12303c', '#0a1a2a'], rim: '#6ff0a0', rim2: '#1f9a78', glow: '#ffd76a', fly: '#c8ff9a', stone: '#25585a' },
    reef: { night: ['#151a5a', '#8a4a9c', '#ff9c8f'], dawn: ['#2a7fc4', '#8fd8e0', '#ffe9c0'], lay: ['#c06a9c', '#7d4a94', '#43347c'], earth: ['#a8527e', '#6d3672', '#3a2260'], rim: '#ffd0a8', rim2: '#ff7f8e', glow: '#ffe3a0', fly: '#ffc9ef', stone: '#c26a86', float: 1 },
    cave: { night: ['#030818', '#0a2748', '#12586e'], dawn: ['#0a1f4a', '#1c6a92', '#68d8d0'], lay: ['#11506a', '#0b3552', '#071e38'], earth: ['#1c3566', '#111f48', '#080f28'], rim: '#70e8ff', rim2: '#3a62d8', glow: '#9af4ff', fly: '#9af4ff', stone: '#2c4c8a', sparse: 1 },
    forge: { night: ['#140a1c', '#57202c', '#e0602c'], dawn: ['#5a3a68', '#f0905a', '#ffe2a0'], lay: ['#8a3a30', '#551f2a', '#2c1020'], earth: ['#6a3a34', '#3c1e28', '#1c0d18'], rim: '#ffbf78', rim2: '#c2603a', glow: '#ffb15c', fly: '#ff9a50', stone: '#8a4c3c', sparse: 1 },
    moon: { night: ['#04061a', '#1b2358', '#5866a8'], dawn: ['#3f74b8', '#f4a88c', '#fff0c0'], lay: ['#3a4688', '#262f66', '#131a42'], earth: ['#454f92', '#272e66', '#11153a'], rim: '#e6ecff', rim2: '#8492dc', glow: '#ffe6a0', fly: '#dfe6ff', stone: '#5a66ac', float: 1 },
    // These three paint with another world's shapes (paint), in their own colours
    frost: { night: ['#0a1440', '#274f88', '#7fb4dc'], dawn: ['#4a86c8', '#f2b8c0', '#fff0d8'], lay: ['#5f92c0', '#3b6a9e', '#214272'], earth: ['#3d6ba8', '#27477e', '#132a54'], bloom: .1, rim: '#e4f3ff', rim2: '#6fa8dc', glow: '#ffe3a0', fly: '#ffffff', stone: '#6a9cd4', sparse: 1, snow: 1 },
    ember: { night: ['#1c0612', '#6e1a24', '#ff7a35'], dawn: ['#4a1a3a', '#d85a3a', '#ffd070'], lay: ['#8c2f2c', '#571826', '#2c0b1a'], earth: ['#54293a', '#2f1526', '#160811'], rim: '#ffc04f', rim2: '#dc4a32', glow: '#ffb15c', fly: '#ffa050', stone: '#7c3a44', paint: 'cave', sparse: 1, cry: ['#ffb04a', '#ff5d5d'], rise: 1 },
    crown: { night: ['#2a1a64', '#b85888', '#ffbf80'], dawn: ['#4aa4e4', '#ffd6b0', '#fff8e0'], lay: ['#c48496', '#8c5a92', '#4e3c7c'], earth: ['#d99a5c', '#a05a62', '#583460'], rim: '#fffbe0', rim2: '#ffc85a', glow: '#fff0a8', fly: '#fff0b0', stone: '#f0bc78', paint: 'moon', float: 1, col: ['#ffe9b8', '#b0667a'], reed: ['#ff9f7a', '#fffbe0'] },
  };
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const mix = (a, b, k) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const rgba = (h, a) => `rgba(${hex(h).join()},${a})`;
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const glows = {};
  function glow(col) {
    if (glows[col]) return glows[col];
    const c = canvas(256, 256), g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [k, a] of [[0, 1], [.12, .72], [.3, .32], [.6, .08], [1, 0]]) r.addColorStop(k, rgba(col, a));
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); return glows[col] = c;
  }
  const blob = (c, x, y, rx, ry = rx, a = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, TAU); c.fill(); };
  const line = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => i ? p.length > 2 ? c.quadraticCurveTo(...p) : c.lineTo(...p) : c.moveTo(...p)); c.stroke(); };
  const grad = (c, y0, y1, ...cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; };

  // Gives a finished drawing volume: shaded on the side away from the moon, a lit edge on the side
  // facing it, and a fine painted grain. k is pixels per unit; wrap keeps tiling layers seamless.
  let grainTile;
  function grain() {
    if (grainTile) return grainTile; const cv = canvas(256, 256), c = cv.getContext('2d'), r = rng(77);
    for (let i = 0; i < 1500; i++) { const x = r() * 256, y = r() * 256, big = i < 60, q = big ? 14 + r() * 26 : .5 + r() * 1.5; c.fillStyle = r() > .5 ? `rgba(255,255,255,${big ? .025 : .05 + r() * .08})` : `rgba(0,0,20,${big ? .04 : .08 + r() * .12})`; for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) if (x + a > -42 && x + a < 298 && y + b > -42 && y + b < 298) blob(c, x + a, y + b, q, q * .6, i); }
    return grainTile = cv;
  }
  function finish(cv, k, light, dark, o = {}) {
    const w = cv.width, h = cv.height, c = cv.getContext('2d'), tmp = canvas(w, h), t = tmp.getContext('2d'), sw = Math.max(2, w / (9 * k)), sh = Math.max(2, h / (9 * k)), soft = canvas(sw, sh), s = soft.getContext('2d'), off = o.wrap ? [-w, 0, w] : [0];
    s.drawImage(cv, 0, 0, soft.width, soft.height);
    t.fillStyle = dark; t.fillRect(0, 0, w, h); t.globalCompositeOperation = 'destination-out'; for (const x of off) t.drawImage(soft, x + 13 * k, -9 * k, w, h);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = o.shade ?? .5; c.drawImage(tmp, 0, 0);
    t.globalCompositeOperation = 'copy'; t.drawImage(cv, 0, 0); t.globalCompositeOperation = 'destination-out'; for (const x of off) t.drawImage(cv, x - 2 * k, 1.5 * k);
    t.globalCompositeOperation = 'source-in'; t.fillStyle = light; t.fillRect(0, 0, w, h); c.globalAlpha = o.rim ?? .6; c.drawImage(tmp, 0, 0);
    c.globalAlpha = o.grain ?? .5; c.scale(k, k); c.fillStyle = c.createPattern(grain(), 'repeat'); c.fillRect(0, 0, w / k, h / k); c.restore();
  }

  // ---- Parallax layers: 1600 wide, 900 high, and they tile sideways
  const LW = 1600, LH = 900;
  function layer(theme, n, k = 1) {
    const T = THEMES[theme], P = T.paint || theme, cv = canvas(LW * k, LH * k), c = cv.getContext('2d'), r = rng(n * 977 + theme.length * 31 + theme.charCodeAt(0)), col = T.lay[n], hi = mix(col, T.night[2], .35 - n * .08);
    c.scale(k, k); c.lineCap = c.lineJoin = 'round';
    const tile = (x, f) => { for (const o of [-LW, 0, LW]) { c.save(); c.translate(x + o, 0); f(); c.restore(); } };
    const hillLine = (base, amp, fill) => { const a = 1 + (r() * 2 | 0), p = r() * 6, q = r() * 6; c.fillStyle = fill; c.beginPath(); c.moveTo(0, LH); for (let x = 0; x <= LW; x += 10) { const k = x / LW * TAU; c.lineTo(x, base - amp * (sin(k * a * 2 + p) * .5 + sin(k * 5 + q) * .3 + sin(k * 11 + p) * .12)); } c.lineTo(LW, LH); c.fill(); };
    const many = (k, f) => { for (let i = 0; i < k; i++) { const x = (i + r() * .7) / k * LW, s = r(), v = r(), w = r(), z = r(); tile(x, () => f(s, v, w, z, i)); } };
    const shade = grad(c, 250, LH, hi, col, col);
    if (P === 'wood') {
      many([13, 9, 6][n], (s, v, w, z) => {
        const wd = [16, 30, 54][n] * (.7 + s * .7), lean = (v - .5) * 90; c.fillStyle = shade;
        c.beginPath(); c.moveTo(-wd * 1.5, LH); c.quadraticCurveTo(-wd * .5, 700, lean - wd * .4, 0); c.lineTo(lean + wd * .4, 0); c.quadraticCurveTo(wd * .5, 700, wd * 1.6, LH); c.fill();
        for (let k = 0; k < 3; k++) { const y = 200 + k * 130 + w * 80, d = (k + (z > .5)) % 2 ? 1 : -1, len = (60 + s * 70) * (1 + n * .5); line(c, [[lean * (1 - y / 900), y + 30], [d * len * .5, y + 10, d * len, y - 40]], wd * .28, col); c.fillStyle = col; for (let q = 0; q < 5; q++) blob(c, d * len + (q - 2) * 20 * (1 + n * .4), y - 48 - (q % 2) * 16, 30 + n * 12, 16 + n * 6); }
        if (n) for (let k = 0; k < 3; k++) { const y = 480 + k * 46 + v * 60, d = z > .5 ? 1 : -1; c.fillStyle = mix(col, '#7affc8', .42); c.beginPath(); c.ellipse(d * wd * .6, y, 15 + n * 7, 7 + n * 2, 0, Math.PI, TAU); c.fill(); }
      });
      c.fillStyle = col; for (let i = 0; i < 44; i++) { const x = r() * LW, y = 30 + r() * 90 + (2 - n) * 20, q = 50 + r() * 60; tile(x, () => blob(c, 0, y - 60, q * 1.3, q * .8)); }
      hillLine(650 + n * 40, 70, col);
      if (n < 2) { const f = mix(col, T.night[2], .1); many(26, (s) => { c.fillStyle = f; c.beginPath(); const h = 50 + s * 90; c.moveTo(-26, 760); c.quadraticCurveTo(-6, 680, 0, 690 - h); c.quadraticCurveTo(6, 680, 26, 760); c.fill(); }); }
    } else if (P === 'reef') {
      if (n < 2) many([9, 6][n], (s, v, w, z) => {
        const y = 330 + v * 260, wd = (80 + s * 90) * (1 + n * .6); c.fillStyle = grad(c, y - 60, y + wd, hi, col);
        c.beginPath(); c.moveTo(-wd, y); c.quadraticCurveTo(-wd * .5, y - 46, 0, y - 34 - w * 30); c.quadraticCurveTo(wd * .6, y - 50, wd, y); c.quadraticCurveTo(wd * .6, y + wd * .5, wd * .1, y + wd * (.8 + z * .5)); c.quadraticCurveTo(-wd * .5, y + wd * .5, -wd, y); c.fill();
        for (let k = 0; k < 4; k++) { const x = (k - 1.5) * wd * .4, h = 50 + hash(k + s * 9) * 110; line(c, [[x, y - 10], [x + 22, y - h * .5, x - 6, y - h]], 5 + n * 3, hi); line(c, [[x, y + wd * .3], [x - 16, y + wd * .7, x + 8, y + wd + h]], 3 + n * 2, col); }
      });
      const puff = mix(col, '#ffffff', n ? .1 : .3); for (let i = 0; i < 40; i++) { const x = r() * LW, q = 50 + r() * 80, y = 720 + r() * 80 + n * 30; c.fillStyle = puff; tile(x, () => blob(c, 0, y, q, q * .62)); } c.fillStyle = puff; c.fillRect(0, 790, LW, 200);
      if (n === 2) many(7, (s, v) => { const h = 500 + s * 300; for (let y = 0; y < h; y += 34) { const x = sin(y * .012 + v * 6) * 34; c.fillStyle = col; blob(c, x + (y / 34 % 2 ? 20 : -20), LH - y, 24, 9, y / 34 % 2 ? -.5 : .5); } line(c, Array.from({ length: 22 }, (_, k) => [sin(k * h / 22 * .012 + v * 6) * 34, LH - k * h / 22]), 7, col); });
    } else if (P === 'cave') {
      hillLine(640 + n * 50, 90, shade);
      c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); for (let x = 0; x <= LW; x += 10) c.lineTo(x, 130 - n * 20 + 60 * sin(x / LW * TAU * 3 + n) + 30 * sin(x / LW * TAU * 8)); c.lineTo(LW, 0); c.fill();
      many([16, 11, 8][n], (s, v, w) => { const h = 130 + s * 220, wd = 18 + w * 22 + n * 10; c.fillStyle = grad(c, 0, 420, col, hi); c.beginPath(); c.moveTo(-wd, 60); c.quadraticCurveTo(-wd * .2, h * .7, 0, 90 + h); c.quadraticCurveTo(wd * .2, h * .7, wd, 60); c.fill(); });
      many([9, 7, 4][n], (s, v, w) => { const cc = mix(col, (T.cry || ['#7df4ff', '#b58bff'])[w > .5 ? 0 : 1], .45 - n * .1); for (let k = 0; k < 5; k++) { c.save(); c.translate((k - 2) * 15, 700 + n * 30); c.rotate((k - 2) * .24 + (v - .5) * .3); const h = (70 + hash(k + s * 50) * 150), q = 9 + n * 4; c.fillStyle = cc; c.beginPath(); c.moveTo(-q, 30); c.lineTo(-q, -h); c.lineTo(0, -h - 18); c.lineTo(0, 30); c.fill(); c.fillStyle = mix(cc, '#ffffff', .22); c.beginPath(); c.moveTo(q, 30); c.lineTo(q, -h); c.lineTo(0, -h - 18); c.lineTo(0, 30); c.fill(); c.restore(); } });
      c.fillStyle = col; c.fillRect(0, 780, LW, 200);
    } else if (P === 'forge') {
      const lit = mix(col, '#ffd27a', .75 - n * .12);
      many([14, 8, 5][n], (s, v, w, z) => {
        const wd = (34 + s * 46) * (1 + n * .6), top = 250 + v * 260; c.fillStyle = shade; c.fillRect(-wd / 2, top, wd, LH); c.beginPath(); if (z > .5) { c.moveTo(-wd * .65, top + 4); c.lineTo(0, top - wd * 1.1); c.lineTo(wd * .65, top + 4); } else { c.arc(0, top, wd / 2, Math.PI, TAU); } c.fill();
        c.fillRect(wd * .2, top - wd * 1.3, wd * .2, wd * 1.4); c.fillRect(wd * .14, top - wd * 1.36, wd * .32, wd * .12);
        c.fillStyle = lit; for (let y = top + 24; y < 700; y += 38 + n * 10) for (let k = -1; k < 2; k++) if (hash(y + k * 7 + s * 99) > .55) { const q = 5 + n * 2; c.beginPath(); c.arc(k * wd * .28, y, q, Math.PI, TAU); c.rect(k * wd * .28 - q, y, q * 2, q * 1.6); c.fill(); }
      });
      if (n) many(4, (s, v, w) => { const R = 60 + s * 70 + n * 20, y = 480 + v * 160; c.strokeStyle = c.fillStyle = mix(col, T.night[2], .1); c.save(); c.translate(0, y); c.lineWidth = R * .22; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); for (let k = 0; k < 12; k++) { c.rotate(TAU / 12); c.fillRect(-R * .11, -R * 1.3, R * .22, R * .3); if (k % 3 === 0) c.fillRect(-R * .07, -R, R * .14, R); } blob(c, 0, 0, R * .24); c.restore(); });
      c.fillStyle = col; c.fillRect(0, 730 + n * 20, LW, 300); many(3, (s) => { const y = 690 + s * 30; c.fillRect(-180, y, 360, 16 + n * 6); });
    } else if (theme === 'frost') {
      many([6, 5, 0][n], (s, v, w) => { const h = 330 + s * 210 - n * 60, wd = h * (.75 + v * .25), top = 800 - h; c.fillStyle = shade; c.beginPath(); c.moveTo(-wd, LH); c.lineTo(-wd * .34, top + h * .36); c.lineTo(0, top); c.lineTo(wd * .3, top + h * .3); c.lineTo(wd, LH); c.fill(); c.fillStyle = mix(col, '#e8f4ff', .42 - n * .16); c.beginPath(); c.moveTo(0, top); c.lineTo(wd * .3, top + h * .3); c.lineTo(wd * .17, top + h * .25); c.lineTo(wd * .08, top + h * .38); c.lineTo(-wd * .05, top + h * .24); c.lineTo(-wd * .17, top + h * .34); c.lineTo(-wd * .2, top + h * .21); c.fill(); });
      if (n) many([0, 22, 12][n], (s, v, w) => { const h = (110 + s * 110) * (n === 2 ? 1.9 : 1), base = 800 + n * 20; for (let k = 0; k < 4; k++) { const y = base - h * k / 4.4, q = h * (.34 - k * .07); c.fillStyle = mix(col, '#ffffff', .04 + k * .02); c.beginPath(); c.moveTo(-q, y); c.quadraticCurveTo(-q * .2, y - h * .1, 0, y - h * .42); c.quadraticCurveTo(q * .2, y - h * .1, q, y); c.quadraticCurveTo(0, y + 12, -q, y); c.fill(); c.fillStyle = mix(col, '#e8f4ff', .3 - n * .08); c.beginPath(); c.moveTo(-q, y); c.quadraticCurveTo(-q * .2, y - h * .1, 0, y - h * .42); c.quadraticCurveTo(-q * .1, y - h * .08, -q, y); c.fill(); } });
      hillLine(740 + n * 30, 60, mix(col, '#ffffff', .18));
    } else {
      many([10, 7, 4][n], (s, v, w, z) => { const wd = (26 + s * 34) * (1 + n * .7), top = 260 + v * 240; c.fillStyle = shade; c.beginPath(); c.moveTo(-wd, LH); c.lineTo(-wd * .5, top + 60); c.lineTo(-wd * .2, top + 40 * z); c.lineTo(0, top - 120 * w); c.lineTo(wd * .3, top + 30); c.lineTo(wd * .5, top + 80); c.lineTo(wd, LH); c.fill();
        c.strokeStyle = mix(col, '#ffffff', .2); c.lineWidth = 3 + n; if (z > .5) { c.beginPath(); c.arc(0, top + 130, wd * .32, .4, TAU - .5); c.stroke(); line(c, [[0, top + 130], [0, top + 130 - wd * .22]], 3, c.strokeStyle); line(c, [[0, top + 130], [wd * .15, top + 138]], 3, c.strokeStyle); } });
      const puff = mix(col, '#ffffff', .12); for (let i = 0; i < 36; i++) { const x = r() * LW, q = 60 + r() * 90, y = 740 + r() * 60 + n * 30; c.fillStyle = puff; tile(x, () => blob(c, 0, y, q, q * .5)); } c.fillStyle = puff; c.fillRect(0, 800, LW, 200);
    }
    cv.base = P === 'frost' ? mix(col, '#ffffff', .18) : P === 'reef' ? mix(col, '#ffffff', n ? .1 : .3) : P === 'moon' ? mix(col, '#ffffff', .12) : col;
    finish(cv, k, mix(hi, '#ffffff', .55), mix(col, '#000018', .6), { wrap: 1, shade: .42, rim: .2 + n * .07, grain: .4 + n * .12 }); return cv;
  }

  // Blurred dark shapes that slide past in front of the camera
  function front(theme) {
    const small = canvas(200, 90), c = small.getContext('2d'), r = rng(5), T = THEMES[theme], P = T.paint || theme; c.fillStyle = c.strokeStyle = mix(T.earth[2], '#000000', .35); c.lineCap = 'round';
    for (const x of [18, 96, 150]) for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .3 + r() * .2, l = 26 + r() * 30; if (P === 'cave' || P === 'forge') { c.beginPath(); c.moveTo(x - 7 + k * 3, 90); c.lineTo(x + cos(a) * l, 90 + sin(a) * l); c.lineTo(x + 7 + k * 3, 90); c.fill(); } else line(c, [[x, 92], [x + cos(a) * l * .6, 92 + sin(a) * l, x + cos(a) * l * 1.3, 92 + sin(a) * l * .8]], 5, c.strokeStyle); }
    return small;
  }

  // ---- Plants and props, drawn once into small canvases and then reused
  function props(theme, k = 2) {
    const T = THEMES[theme], P = T.paint || theme, out = [], make = (w, h, big, f) => { for (let v = 0; v < 3; v++) { const cv = canvas(w * k, h * k), c = cv.getContext('2d'); c.scale(k, k); c.translate(w / 2, h); c.lineCap = c.lineJoin = 'round'; f(c, rng(v * 71 + w), v); finish(cv, k * (big ? 1 : .5), '#ffffff', mix(T.earth[2], '#000018', .3), { shade: big ? .55 : .4, rim: big ? .28 : .42, grain: big ? .5 : .2 }); out.push({ cv, w, h, big }); } };
    const e = T.earth;
    if (P === 'wood') {
      make(300, 420, 1, (c, r) => { const t = mix(T.lay[2], T.earth[0], .5); c.fillStyle = grad(c, -420, 0, mix(t, T.night[2], .25), t); c.beginPath(); c.moveTo(-44, 4); c.quadraticCurveTo(-14, -60, -18, -210); c.quadraticCurveTo(-14, -280, -4, -330); c.lineTo(4, -330); c.quadraticCurveTo(10, -280, 14, -210); c.quadraticCurveTo(14, -70, 50, 4); c.fill(); line(c, [[0, -190], [50, -230, 84, -270]], 13, t); line(c, [[0, -170], [-50, -200, -86, -260]], 11, t); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r(); c.fillStyle = mix('#15585a', i > 15 ? '#3fb98a' : '#1d7a70', r() * .8); blob(c, cos(a) * d * 108, -300 + sin(a) * d * 66, 24 + r() * 20, 18 + r() * 12); } });
      make(70, 80, 0, (c, r, v) => { const n = v + 1; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 20, h = 26 + r() * 34, q = 12 + r() * 7; line(c, [[x, 2], [x + 4, -h * .5, x, -h]], 5, '#e9fff0'); c.fillStyle = grad(c, -h - q, -h + 4, '#ff9f7a', '#e0476a'); c.beginPath(); c.ellipse(x, -h + 2, q, q * .85, 0, Math.PI, TAU); c.quadraticCurveTo(x, -h + 9, x - q, -h + 2); c.fill(); c.fillStyle = '#ffe9c8'; blob(c, x - q * .4, -h - q * .32, 2.6, 2); blob(c, x + q * .3, -h - q * .42, 2, 1.6); } });
      make(90, 70, 0, (c, r) => { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .36, l = 38 + r() * 18, x = cos(a) * l, y = sin(a) * l; for (let k = 2; k < 9; k++) { const q = k / 9; c.fillStyle = mix('#1f8f74', '#7df0a0', q * .8); blob(c, x * q, y * q + q * q * 14, 7 * (1.1 - q), 3, a + .9); blob(c, x * q, y * q + q * q * 14, 7 * (1.1 - q), 3, a - .9); } } });
    } else if (P === 'reef') {
      make(200, 260, 1, (c, r) => { const t = mix('#ff6f8f', T.earth[0], .35), br = (x, y, a, l, w) => { if (w < 4) return; const X = x + cos(a) * l, Y = y + sin(a) * l; line(c, [[x, y], [X, Y]], w, mix(t, '#ffc0a0', (18 - w) / 26)); br(X, Y, a - .4 - r() * .2, l * .76, w * .72); br(X, Y, a + .4 + r() * .2, l * .76, w * .72); }; br(0, 4, -Math.PI / 2, 66, 18); });
      make(60, 150, 0, (c, r) => { const k2 = r() * 6; for (let y = 0; y < 128; y += 13) { const x = sin(y * .04 + k2) * 8; c.fillStyle = mix('#2aa79a', '#b4ffcf', y / 150); blob(c, x + (y / 13 % 2 ? 9 : -9), -y - 6, 11, 4.5, y / 13 % 2 ? -.5 : .5); } });
      make(80, 60, 0, (c, r) => { for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .26, l = 28 + r() * 16; line(c, [[i * 2 - 8, 2], [cos(a) * l * .5, sin(a) * l * .8, cos(a) * l, sin(a) * l]], 6, mix('#7e5cf0', '#ffb6f0', i / 9)); c.fillStyle = '#fff2c0'; blob(c, cos(a) * l, sin(a) * l, 4); } });
    } else if (P === 'cave') {
      make(170, 210, 1, (c, r, v) => { for (let i = 0; i < 6; i++) { const cc = T.cry ? T.cry[v % 2] : v % 2 ? '#8f7dff' : '#3fc4ee'; c.save(); c.rotate((i - 2.5) * .24); const h = 70 + r() * 110, q = 12 + r() * 7; c.fillStyle = grad(c, -h, 0, cc, mix(cc, e[1], .8)); c.beginPath(); c.moveTo(-q, 8); c.lineTo(-q, -h); c.lineTo(0, -h - 20); c.lineTo(0, 8); c.fill(); c.fillStyle = grad(c, -h, 0, mix(cc, '#ffffff', .5), mix(cc, e[1], .6)); c.beginPath(); c.moveTo(q, 8); c.lineTo(q, -h); c.lineTo(0, -h - 20); c.lineTo(0, 8); c.fill(); c.restore(); } });
      make(60, 50, 0, (c, r, v) => { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 13, h = 12 + r() * 24; line(c, [[x, 2], [x + 3, -h / 2, x, -h]], 3, '#bff6ff'); c.fillStyle = v % 2 ? '#c9a2ff' : '#6ff4e0'; c.beginPath(); c.ellipse(x, -h + 1, 8, 8, 0, Math.PI, TAU); c.fill(); } });
      make(80, 40, 0, (c, r) => { for (let i = 0; i < 4; i++) { c.fillStyle = mix(e[0], '#7fa8ff', r() * .4); blob(c, (i - 1.5) * 17, -4, 15 + r() * 6, 12 + r() * 8); } });
    } else if (P === 'forge') {
      make(170, 260, 1, (c, r, v) => { c.fillStyle = grad(c, -260, 0, '#7a3a34', '#40202a'); c.fillRect(-16, -220, 32, 224); c.fillRect(-24, -224, 48, 16); c.fillRect(-24, -110, 48, 12); c.strokeStyle = '#8f4a3a'; c.lineWidth = 15; c.beginPath(); c.moveTo(10, -170); c.lineTo(44, -170); c.quadraticCurveTo(64, -170, 64, -150); c.lineTo(64, 4); c.stroke(); c.fillStyle = '#ffc26a'; c.beginPath(); c.arc(0, -160, 9, 0, TAU); c.fill(); line(c, [[0, -160], [5, -165]], 2, '#40202a'); });
      make(110, 60, 0, (c) => { c.save(); c.translate(0, 6); c.strokeStyle = c.fillStyle = '#c07a48'; c.lineWidth = 11; c.beginPath(); c.arc(0, 0, 32, 0, TAU); c.stroke(); for (let k = 0; k < 10; k++) { c.rotate(TAU / 10); c.fillRect(-6, -47, 12, 12); } c.restore(); });
      make(70, 90, 0, (c) => { line(c, [[0, 2], [0, -66]], 6, '#54303a'); c.fillStyle = '#54303a'; c.beginPath(); c.moveTo(-15, -66); c.lineTo(15, -66); c.lineTo(8, -82); c.lineTo(-8, -82); c.fill(); c.fillStyle = '#ffd78a'; blob(c, 0, -58, 9, 9); });
    } else if (P === 'frost') {
      make(190, 300, 1, (c, r) => { c.fillStyle = '#3a3f74'; c.fillRect(-9, -40, 18, 44); for (let k = 0; k < 5; k++) { const y = -24 - k * 46, q = 82 - k * 13; c.fillStyle = mix('#1f5f86', '#3f93b4', k / 5); c.beginPath(); c.moveTo(-q, y); c.quadraticCurveTo(-q * .2, y - 20, 0, y - 84); c.quadraticCurveTo(q * .2, y - 20, q, y); c.quadraticCurveTo(0, y + 16, -q, y); c.fill(); c.fillStyle = '#eefaff'; c.beginPath(); c.moveTo(-q, y); c.quadraticCurveTo(-q * .2, y - 20, 0, y - 84); c.quadraticCurveTo(q * .1, y - 30, q * .35, y - 16); c.quadraticCurveTo(q * .05, y - 20, -q * .1, y - 6); c.quadraticCurveTo(-q * .5, y - 12, -q, y); c.fill(); } });
      make(90, 50, 0, (c, r) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * 24, q = 15 + r() * 9; c.fillStyle = '#4a78b4'; blob(c, x, -4, q, q * .9); c.fillStyle = '#f4fbff'; c.beginPath(); c.ellipse(x, -6, q, q * .9, 0, Math.PI, TAU); c.quadraticCurveTo(x, 1, x - q, -6); c.fill(); } });
      make(60, 60, 0, (c, r) => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .38, l = 26 + r() * 22; line(c, [[0, 2], [cos(a) * l, sin(a) * l]], 3, '#bfe6ff'); c.fillStyle = '#ff7f8e'; blob(c, cos(a) * l, sin(a) * l, 4); } });
    } else {
      make(150, 260, 1, (c, r, v) => { c.fillStyle = grad(c, -250, 0, ...(T.col || ['#aab6f0', '#3c468c'])); const h = 130 + v * 50; c.fillRect(-22, -h, 44, h + 4); c.fillRect(-32, -14, 64, 18); c.beginPath(); c.moveTo(-22, -h + 1); c.lineTo(-14, -h - 20); c.lineTo(2, -h - 8); c.lineTo(13, -h - 26); c.lineTo(22, -h + 1); c.fill(); c.fillStyle = 'rgba(20,26,70,.28)'; for (const x of [-12, 0, 12]) c.fillRect(x - 2, -h + 8, 4, h - 24); });
      make(70, 80, 0, (c, r) => { for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 8, h = 36 + r() * 34; line(c, [[x, 2], [x + 5, -h * .6, x + 11, -h]], 2.5, (T.reed || ['#aebcff'])[0]); c.fillStyle = T.reed ? T.reed[1] : '#fff6d0'; blob(c, x + 11, -h, 3.6, 6, .4); } });
    }
    return out;
  }
  // Where the plants stand in a level
  function dress(L, pr) {
    const big = pr.filter(p => p.big), small = pr.filter(p => !p.big), back = [], near = [];
    const flat = (x, w) => { const a = L.H[x / DX | 0], b = L.H[(x - w) / DX | 0], c = L.H[(x + w) / DX | 0]; return a < PIT && b < PIT && c < PIT && Math.abs(a - b) < 26 && Math.abs(a - c) < 26; };
    for (let x = 60; x < L.w - 60; x += 24) {
      const q = hash(x), y = L.H[x / DX | 0];
      if (q < .09 && flat(x, 48) && !back.some(b => b.p.big && x - b.x < 210)) back.push({ x, y: y + 6, p: big[hash(x + 1) * big.length | 0], s: .75 + hash(x + 2) * .4, f: hash(x + 3) > .5 ? 1 : -1 });
      else if (q < .5 && flat(x, 20)) { const p = small[hash(x + 4) * small.length | 0]; (q < .36 || p.h > 72 ? back : near).push({ x, y: y + 4, p, s: .65 + hash(x + 5) * .45, f: hash(x + 6) > .5 ? 1 : -1 }); }
    }
    return { back, near };
  }

  // ---- Ground
  // One entry per unbroken stretch of ground in view: its outline, and the line along its top.
  function runs(L, T, x0, x1, bottom) {
    const out = []; let c;
    const i0 = Math.max(0, (x0 / DX | 0) - 4), i1 = Math.min(L.H.length - 1, Math.ceil(x1 / DX) + 4), H = L.H;
    let i = i0;
    while (i <= i1) {
      if (H[i] >= PIT) { i++; continue; }
      let a = i; if (T.float) while (a > 0 && H[a - 1] < PIT) a--;
      let b = i; while (b < (T.float ? H.length - 1 : i1) && H[b + 1] < PIT) b++;
      const top = () => { c.moveTo(a * DX, H[a]); for (let k = a; k <= b; k++) { if (k > a && Math.abs(H[k] - H[k - 1]) > 20) c.lineTo((k - .5) * DX, H[k - 1]), c.lineTo((k - .5) * DX, H[k]); c.lineTo(k * DX, H[k]); } c.lineTo((b + 1) * DX - 1, H[b]); };
      const X0 = a * DX, X1 = (b + 1) * DX - 1, body = new Path2D();
      c = body; top();
      let low = bottom + 60;
      if (T.float) {
        const n = Math.max(8, (X1 - X0) / 40 | 0); let m = -1e5; for (let k = a; k <= b; k += 4) m = Math.max(m, H[k]); low = m;
        for (let k = 0; k <= n; k++) { const u = 1 - k / n, x = X0 + (X1 - X0) * u; body.lineTo(x + (hash(k + a) - .5) * 12, (k === 0 ? H[b] : k === n ? H[a] : m) + 34 + Math.min(230, (X1 - X0) * .42) * Math.pow(sin(Math.PI * Math.min(.98, Math.max(.02, u))), .6) + hash(k * 3 + a) * 44); }
        low = m + 300;
      } else {
        for (let y = H[b]; y < low; y += 26) body.lineTo(X1 - 7 * hash(y * .7 + b) * (y > H[b] + 10), y);
        body.lineTo(X1, low); body.lineTo(X0, low); for (let y = low - 26; y > H[a] + 12; y -= 26) body.lineTo(X0 + 7 * hash(y * .7 + a), y);
      }
      body.closePath(); const edge = new Path2D(); c = edge; top();
      let hiY = 1e5; for (let k = Math.max(a, i0); k <= Math.min(b, i1); k++) hiY = Math.min(hiY, H[k]);
      out.push({ body, edge, hiY, a: Math.max(a, i0), b: Math.min(b, i1), ea: a >= i0 ? a : -1, eb: b <= i1 ? b : -1 }); i = b + 1;
    }
    return out;
  }
  // Off-axis projection: a point at depth z slides towards the eye (vx, vy), which need not be in the
  // middle of the screen. z is 0 where Wickle walks, positive going into the picture.
  const EYE = 760, NEAR = -34, FAR = 104, depth = z => EYE / (EYE + z);
  function at(c, z, v, f) { const s = depth(z); c.save(); c.translate(v.x, v.y); c.scale(s, s); c.translate(-v.x, -v.y); f(); c.restore(); }
  function behind(c, L, T, rs, v) { // the far side, the walls and the top of the ground
    for (const [z, k] of [[FAR, .75], [FAR * .72, .62], [FAR * .44, .5], [FAR * .16, .38]]) at(c, z, v, () => { c.fillStyle = mix(T.earth[0], T.earth[2], k); for (const r of rs) c.fill(r.body); });
    const f = depth(NEAR), b = depth(FAR), m = depth(FAR * .5), X = (x, s) => v.x + (x - v.x) * s, Y = (y, s) => v.y + (y - v.y) * s;
    for (const [s0, s1, col] of [[f, b, mix(T.rim2, T.earth[0], .25)], [f, m, mix(T.rim2, T.rim, .22)]]) {
      c.fillStyle = col; c.beginPath();
      for (const r of rs) { let i = r.a; while (i < r.b) { let j = i; while (j < r.b && Math.abs(L.H[j + 1] - L.H[j]) <= 20) j++; const xi = i === r.ea || i === r.a ? i * DX : (i - .5) * DX, xj = (j + (j === r.b ? 1 : .5)) * DX;
        c.moveTo(X(xi, s0), Y(L.H[i], s0)); for (let k = i + 1; k < j; k += 2) c.lineTo(X(k * DX, s0), Y(L.H[k], s0)); c.lineTo(X(xj, s0), Y(L.H[j], s0)); c.lineTo(X(xj, s1), Y(L.H[j], s1)); for (let k = j - 1; k > i; k -= 2) c.lineTo(X(k * DX, s1), Y(L.H[k], s1)); c.lineTo(X(xi, s1), Y(L.H[i], s1)); c.closePath(); i = j + 1; } }
      c.fill();
    }
  }
  function terrain(c, L, T, rs) {
    const H = L.H; for (const { body, edge, hiY, a, b } of rs) { const i0 = a, i1 = b;
      c.fillStyle = grad(c, hiY, hiY + 420, T.earth[0], T.earth[1], T.earth[2]); c.fill(body);
      c.save(); c.clip(body); c.lineJoin = 'round';
      for (let k = Math.max(a, i0) / 7 | 0; k < Math.min(b, i1) / 7; k++) { // stones set into the soil
        const h = H[k * 7 + 3]; if (h >= PIT || h === undefined) continue;
        for (let d = 0; d < 4; d++) { const z = k * 13 + d * 5, s = hash(z); if (s < .35) continue; const X = k * 56 + hash(z + 1) * 50, Y = h + 62 + d * 62 + hash(z + 2) * 30, p = 9 + s * 17, q = 7 + s * 9, u = hash(z + 3); c.globalAlpha = .5 - d * .1; c.fillStyle = T.earth[2]; blob(c, X - 2, Y + 3, p + 1, q + 1, u); c.fillStyle = T.stone; blob(c, X, Y, p, q, u); c.globalAlpha *= .55; c.fillStyle = mix(T.stone, '#ffffff', .4); blob(c, X + p * .18, Y - q * .3, p * .62, q * .46, u); }
      }
      c.globalAlpha = 1;
      c.globalAlpha = .75; c.fillStyle = c.createPattern(grain(), 'repeat'); c.fillRect(i0 * DX - 9, hiY - 9, (i1 - i0 + 3) * DX + 9, 1500); c.globalAlpha = 1;
      // light soaking down from the surface, then the turf's shadow, body and lit lip
      for (const [w, q] of [[170, .035], [148, .04], [126, .045], [106, .05], [88, .055], [70, .06], [54, .07]]) { c.strokeStyle = rgba(T.rim2, q); c.lineWidth = w; c.stroke(edge); }
      c.strokeStyle = rgba(T.earth[2], .5); c.lineWidth = 34; c.stroke(edge); c.strokeStyle = mix(T.rim2, T.earth[1], .3); c.lineWidth = 27; c.stroke(edge);
      c.strokeStyle = T.rim2; c.lineWidth = 19; c.stroke(edge); c.strokeStyle = T.rim; c.lineWidth = 8; c.stroke(edge); c.strokeStyle = mix(T.rim, '#ffffff', .65); c.lineWidth = 2.4; c.stroke(edge); c.restore();
      // turf hanging over the edge
      c.fillStyle = T.rim2; for (let k = Math.max(a, i0); k < Math.min(b, i1); k += 3) { const h = H[k]; if (Math.abs(h - H[k + 1]) < 20) blob(c, k * DX + 8, h + 11, 9, 5 + hash(k) * 8); }
    }
  }
  function grass(c, L, T, x0, x1, t, px, seed = 0) {
    c.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? T.rim : T.rim2; c.lineWidth = pass ? 2.6 : 3.4; c.beginPath();
      for (let n = Math.ceil(x0 / 11) + pass * 0; n < x1 / 11; n++) {
        const q = hash(n * 2 + pass + seed); if (q < (T.sparse ? .72 : .25)) continue;
        const x = n * 11 + q * 9, i = x / DX | 0, y = L.H[i]; if (!(y < PIT) || Math.abs((L.H[i + 1] ?? y) - y) > 20) continue;
        const h = 7 + q * 13 - pass * 3, d = x - px, push = Math.abs(d) < 34 ? Math.sign(d) * (34 - Math.abs(d)) * .4 : 0, s = sin(t * 1.7 + x * .02) * 3 + push;
        c.moveTo(x, y + 3); c.quadraticCurveTo(x, y - h * .5, x + s + (q - .5) * 9, y - h + Math.abs(push) * .4);
      } c.stroke();
    }
  }
  function ceiling(c, L, T, x0, x1, top, flat) {
    const i0 = Math.max(0, x0 / DX | 0), i1 = Math.min(L.R.length - 1, Math.ceil(x1 / DX)); let i = i0;
    while (i <= i1) { if (L.R[i] < -9e4) { i++; continue; } let b = i; while (b < i1 && L.R[b + 1] > -9e4) b++;
      const p = new Path2D(); p.moveTo(i * DX, top - 60); for (let k = i; k <= b; k++) { const q = (k * DX / 46) % 1, s = hash(k * DX / 46 | 0); p.lineTo(k * DX, L.R[k] - 16 + (s > .5 ? 30 * s * (1 - Math.abs(q - .5) * 2) ** 2 : 0)); } p.lineTo(b * DX, top - 60);
      if (flat) { c.fillStyle = flat; c.fill(p); i = b + 1; continue; }
      c.fillStyle = grad(c, L.R[i] - 300, L.R[i], T.earth[2], T.earth[1], T.earth[0]); c.fill(p); c.save(); c.clip(p); c.strokeStyle = rgba(T.rim2, .35); c.lineWidth = 34; c.stroke(p); c.strokeStyle = rgba(T.rim, .55); c.lineWidth = 5; c.stroke(p); c.restore(); i = b + 1; }
  }

  // ---- Fire
  function flame(c, x, y, s, t, lean = 0) {
    for (const [k, col, w] of [[1, '#ff7a2e', 1], [.72, '#ffc13d', .72], [.42, '#fffbe0', .45]]) {
      const h = s * k * (1 + sin(t * 13 + k * 5) * .08), q = s * .36 * w, tx = x + lean * h + sin(t * 9 + k * 3) * s * .06;
      c.fillStyle = col; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - q * 1.7, y, x - q * 1.2, y - h * .5, tx, y - h); c.bezierCurveTo(x + q * 1.2, y - h * .5, x + q * 1.7, y, x, y); c.fill();
    }
  }

  // ---- Wickle: a paper lantern with somewhere to be
  function hero(c, p, t, sq, run, blink) {
    const INK = '#242a63', TEAL = '#18b5a5', fx = p.f, v = p.vx * fx, sp = Math.min(1, Math.abs(p.vx) / 290), air = !p.g, lean = Math.max(-.35, Math.min(.35, v / 1100)) + (p.ds > 0 ? .35 : 0);
    c.save(); c.translate(p.x, p.y); c.scale(fx, 1); c.lineCap = c.lineJoin = 'round';
    if (p.hk >= 0) c.rotate(p.swing * fx);
    const bob = p.g ? Math.abs(sin(run)) * 4 * sp + sin(t * 2.6) * 1.2 * (1 - sp) : 0, by = -31 - bob;
    const limb = (x, y, ang, l, boot) => { const kx = x + sin(ang) * l * .55, ky = y + cos(ang) * l * .55, bend = ang - (boot ? Math.max(0, -ang) * .9 + .25 * sp : -.5), ex = kx + sin(bend) * l * .5, ey = ky + cos(bend) * l * .5; line(c, [[x, y], [kx, ky, ex, ey]], 5.5, INK);
      if (boot) { c.fillStyle = TEAL; c.beginPath(); c.ellipse(ex + 3, Math.min(ey, -4 - 0), 9, 5.6, air ? .35 : 0, 0, TAU); c.fill(); c.fillStyle = '#0c7f7c'; c.fillRect(ex - 5.5, Math.min(ey, -4) - 7, 9, 5); } else { c.fillStyle = TEAL; blob(c, ex, ey, 5.8); } return [ex, ey]; };
    const swing = air ? [.75, -.5] : [sin(run) * 1.0 * sp, -sin(run) * 1.0 * sp], armUp = p.gl || p.hk >= 0;
    limb(-5, by + 17, swing[1], 17, 1);
    if (!armUp) limb(-15, by + 1, air ? -1.9 : -.35 + swing[0] * .9, 18, 0);
    limb(6, by + 17, swing[0], 17, 1);
    c.save(); c.translate(0, by); c.rotate(lean); c.scale(1 + sq, 1 - sq);
    // ribbon tail
    c.strokeStyle = '#ff4f6d'; c.lineWidth = 5; c.beginPath(); c.moveTo(-8, 15); const w = sin(t * 7) * 5; c.bezierCurveTo(-20, 18 + w * .4, -24 - sp * 12, 14 - p.vy * .012 + w, -34 - sp * 14, 20 - p.vy * .03 - w); c.stroke();
    // body
    const hot = p.chg ? Math.min(1, p.chg / .55) : 0, g = c.createRadialGradient(4, 4, 2, 0, 0, 29);
    g.addColorStop(0, '#fffdf0'); g.addColorStop(.42, hot ? mix('#ffe08a', '#fff6c8', hot) : '#ffe08a'); g.addColorStop(.82, '#ffa64a'); g.addColorStop(1, '#f2703a');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 23, 21.5, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(190,72,24,.3)'; c.lineWidth = 1.5; for (const y of [-14, -7, 0, 7, 14]) { const q = 23 * Math.sqrt(1 - (y / 21.5) ** 2); c.beginPath(); c.moveTo(-q, y); c.quadraticCurveTo(0, y + 5, q, y); c.stroke(); }
    { const sh = c.createLinearGradient(-16, 18, 12, -16); sh.addColorStop(0, 'rgba(150,30,50,.5)'); sh.addColorStop(.42, 'rgba(200,60,40,0)'); sh.addColorStop(1, 'rgba(255,255,255,.3)'); c.fillStyle = sh; blob(c, 0, 0, 23, 21.5); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 20.5, 19, 0, -1.15, -.25); c.stroke(); }
    c.fillStyle = INK; c.beginPath(); c.roundRect(-11, -25, 22, 7, 3); c.roundRect(-10, 17, 20, 6, 3); c.fill();
    flame(c, 0, -23, 19 + hot * 9 + (p.hp || 1) * 1.2, t, -v / 900 - lean * .6);
    // face
    const ex = 5, hurt = p.inv > 1.1 || p.dead;
    c.fillStyle = INK;
    if (hurt) { line(c, [[ex - 11, -6], [ex - 5, -2], [ex - 11, 2]], 2.6, INK); line(c, [[ex + 11, -6], [ex + 5, -2], [ex + 11, 2]], 2.6, INK); }
    else if (blink) { line(c, [[ex - 11, -1], [ex - 7, 1, ex - 3, -1]], 2.6, INK); line(c, [[ex + 4, -1], [ex + 8, 1, ex + 12, -1]], 2.6, INK); }
    else { const ly = p.vy < -100 ? -1.5 : p.vy > 200 ? 1.5 : 0; blob(c, ex - 7, -2 + ly, 4.3, 6.4); blob(c, ex + 8, -2 + ly, 4, 6.2); c.fillStyle = '#fff'; blob(c, ex - 5.6, -4.6 + ly, 1.7, 2.2); blob(c, ex + 9.2, -4.6 + ly, 1.6, 2); }
    c.fillStyle = 'rgba(255,90,90,.45)'; blob(c, ex - 13, 5, 3.4, 2.2); blob(c, ex + 13, 5, 3, 2.2);
    if (air && !hurt) { c.fillStyle = '#9c2f34'; blob(c, ex + 1, 8, 3.6, 4); } else line(c, [[ex - 3, 7], [ex + 1, 10.5, ex + 5, 7]], 2, '#9c2f34');
    c.restore();
    if (armUp) { const top = -96; line(c, [[13, by], [20, by - 20, 6, by - 34]], 5.5, INK); line(c, [[-13, by], [-18, by - 20, 0, by - 30]], 5.5, INK); c.fillStyle = TEAL; blob(c, 5, by - 35, 5.8); blob(c, 1, by - 29, 5.8);
      if (p.gl) { line(c, [[3, by - 26], [7, by - 50, 0, top]], 3, '#8fd96a'); for (let k = 0; k < 17; k++) { const a = -Math.PI + k / 16 * Math.PI, l = 33 + sin(t * 6 + k) * 2, x = cos(a) * l, y = top + sin(a) * l * .78; line(c, [[0, top], [x, y]], 1.2, 'rgba(255,255,255,.75)'); c.fillStyle = 'rgba(255,255,255,.95)'; blob(c, x, y, 5.6, 4.6); } c.fillStyle = '#ffe9a0'; blob(c, 0, top, 5); }
    } else limb(19, by + 8, hot ? -1.5 : air ? 2.1 : .35 - swing[0] * .9, 18, 0);
    c.restore();
  }

  // ---- Creatures and things. Each gets (context, entity, time, theme, light())
  const eye = (c, x, y, r, col = '#fff4c2', d = 0) => { c.fillStyle = col; blob(c, x, y, r, r * 1.15); c.fillStyle = '#14102e'; blob(c, x + d, y + 1, r * .45, r * .62); };
  const DRAW = {
    snuffer(c, e, t) { const s = e.big ? 1.7 : 1.05, b = Math.abs(sin(t * 6 + e.x0)) * 3; c.scale(-e.dir * s, s); c.fillStyle = '#120d2c'; blob(c, -8, -2, 7, 4); blob(c, 8, -2, 7, 4);
      const col = e.fl > 0 ? '#fff' : null; c.fillStyle = col || grad(c, -38, 0, '#5b4b96', '#1d1642'); c.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * TAU, r = 18 + (k % 2) * 3.4 + sin(t * 5 + k) * 1; c[k ? 'lineTo' : 'moveTo'](cos(a) * r, -17 - b * .4 + sin(a) * r * .9); } c.fill();
      c.fillStyle = col || grad(c, -62, -26, '#ffe6a0', '#b3702c'); c.beginPath(); c.moveTo(-17, -26 - b); c.quadraticCurveTo(0, -20 - b, 17, -26 - b); c.lineTo(3, -56 - b); c.lineTo(-3, -56 - b); c.fill(); line(c, [[0, -55 - b], [-14, -66 - b, -20, -52 - b]], 3, '#d99a48'); line(c, [[-16, -27 - b], [0, -21 - b, 16, -27 - b]], 2.5, '#fff0c0'); line(c, [[-4, -52 - b], [-12, -30 - b]], 2.6, 'rgba(255,255,255,.6)'); c.strokeStyle = 'rgba(190,175,255,.55)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -16, 18, 16, 0, -.7, 1); c.stroke();
      eye(c, -8, -17, 4.6, '#fff4c2', -1.4); eye(c, 5, -17, 4.6, '#fff4c2', -1.4); line(c, [[-13, -23], [-4, -20]], 2.4, '#120d2c'); line(c, [[10, -23], [1, -20]], 2.4, '#120d2c'); },
    moth(c, e, t) { const f = sin(t * 16 + e.x0), col = e.fl > 0 ? '#fff' : 0; for (const s of [-1, 1]) { c.save(); c.scale(s * (.45 + .55 * Math.abs(f)), 1); c.fillStyle = col || grad(c, -28, 24, '#e05aa8', '#48237c'); c.beginPath(); c.moveTo(2, 0); c.bezierCurveTo(14, -34, 42, -30, 38, -6); c.bezierCurveTo(36, 6, 18, 6, 2, 2); c.fill(); c.beginPath(); c.moveTo(2, 2); c.bezierCurveTo(18, 4, 30, 16, 20, 25); c.bezierCurveTo(10, 28, 4, 12, 2, 2); c.fill(); c.fillStyle = '#ffe08a'; blob(c, 25, -12, 6); c.fillStyle = '#48237c'; blob(c, 25, -12, 2.8); c.restore(); } c.fillStyle = '#241446'; blob(c, 0, 2, 7, 15); eye(c, -4, -9, 4); eye(c, 4, -9, 4); line(c, [[-2, -14], [-6, -24, -12, -26]], 2, '#ffb3dc'); line(c, [[2, -14], [6, -24, 12, -26]], 2, '#ffb3dc'); },
    urchin(c, e, t) { const q = 1 + sin(t * 3 + e.x0) * .06; c.scale(q, q); c.rotate(sin(t + e.x0) * .1); for (let k = 0; k < 15; k++) { c.rotate(TAU / 15); c.fillStyle = k % 2 ? '#ff5d7e' : '#c42a66'; c.beginPath(); c.moveTo(-5, -12); c.lineTo(0, -32); c.lineTo(5, -12); c.fill(); } c.fillStyle = grad(c, -18, 18, '#ff8c8c', '#8c1f5e'); blob(c, 0, 0, 18); eye(c, 0, 0, 8, '#fff4c2', sin(t) * 2); },
    spikes(c, e, t, T) { const n = e.w / 18 | 0; for (let k = 0; k < n; k++) { const x = -e.w / 2 + (k + .5) * e.w / n, h = 24 + hash(k + e.x0) * 12; c.fillStyle = k % 2 ? '#ff6f86' : '#d63a6c'; c.beginPath(); c.moveTo(x - 9, 5); c.quadraticCurveTo(x - 2, -h * .5, x + (hash(k) - .5) * 9, -h); c.quadraticCurveTo(x + 4, -h * .4, x + 9, 5); c.fill(); } },
    kettle(c, e, t, T, L, px) { const s = px < e.x ? -1 : 1, near = e.cd < .5 ? (1 - e.cd * 2) : 0; c.scale(s * (1 + near * .08), 1 - near * .1); c.fillStyle = '#120d1e'; for (const x of [-15, 0, 15]) blob(c, x, -2, 5, 5); c.fillStyle = e.fl > 0 ? '#fff' : grad(c, -52, 0, '#7f93c4', '#272f58'); blob(c, 0, -23, 29, 22); c.beginPath(); c.moveTo(20, -24); c.quadraticCurveTo(36, -28, 36, -46); c.lineTo(46, -46); c.quadraticCurveTo(46, -18, 20, -8); c.fill(); c.strokeStyle = '#3c477c'; c.lineWidth = 6; c.beginPath(); c.arc(-28, -25, 13, 1.2, 5); c.stroke(); blob(c, 0, -44, 16, 5); c.fillStyle = '#ffb14a'; blob(c, 0, -51, 5); eye(c, 3, -24, 6, '#ffd76a', 1); eye(c, 17, -24, 5, '#ffd76a', 1); line(c, [[-4, -33], [7, -29]], 3, '#161b38'); line(c, [[23, -33], [14, -29]], 3, '#161b38'); if (near) L(e.x + s * 41, e.y - 48, 40, '#ff8a3c', near * .8); },
    crush(c, e, t, T) { const b = e.k || 0, y = -e.h + b * e.h, w = e.w; c.fillStyle = '#3a1f2c'; c.fillRect(-13, -e.h - 400, 26, y + e.h + 380); c.fillStyle = '#7a4a40'; c.fillRect(-8, -e.h - 400, 6, y + e.h + 380); c.fillStyle = grad(c, y - 64, y, '#ffb266', '#8a4030'); c.beginPath(); c.roundRect(-w / 2, y - 64, w, 54, 8); c.fill(); c.fillStyle = '#2a1420'; c.beginPath(); c.roundRect(-w / 2 - 5, y - 16, w + 10, 16, 4); c.fill(); c.save(); c.beginPath(); c.roundRect(-w / 2, y - 42, w, 16, 2); c.clip(); for (let x = -w; x < w; x += 24) { c.fillStyle = '#2a1420'; c.beginPath(); c.moveTo(x, y - 24); c.lineTo(x + 14, y - 44); c.lineTo(x + 26, y - 44); c.lineTo(x + 12, y - 24); c.fill(); } c.restore(); c.fillStyle = 'rgba(255,90,60,.2)'; c.fillRect(-w / 2, -5, w, 9); },
    stal(c, e, t) { if (e.y > 9e4) return; const s = e.st > 0 && e.st < .35 ? sin(t * 70) * 2.5 : 0; c.translate(s, 0); c.fillStyle = grad(c, -50, 42, '#3a62d8', '#c8faff'); c.beginPath(); c.moveTo(-22, -52); c.lineTo(-10, 4); c.lineTo(0, 42); c.lineTo(11, 2); c.lineTo(22, -52); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(-8, -50); c.lineTo(-3, 6); c.lineTo(0, 38); c.lineTo(3, -50); c.fill(); },
    jelly(c, e, t, T, L) { const q = e.sq > 0 ? sin(e.sq * 26) * e.sq * .8 : sin(t * 2.4 + e.x0) * .03; c.scale(1 + q, 1 - q); for (let k = -2; k < 3; k++) line(c, [[k * 11, -18], [k * 11 + sin(t * 3 + k) * 6, 0, k * 13, 12]], 5, 'rgba(255,190,235,.75)'); c.fillStyle = grad(c, -50, -10, '#ffd3f2', '#e0489c'); c.beginPath(); c.ellipse(0, -16, 46, 34, 0, Math.PI, TAU); c.quadraticCurveTo(30, -8, 23, -16); c.quadraticCurveTo(12, -6, 0, -14); c.quadraticCurveTo(-12, -6, -23, -16); c.quadraticCurveTo(-32, -8, -46, -16); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; blob(c, -16, -36, 11, 5, -.4); c.fillStyle = '#fff2b0'; blob(c, 8, -30, 4); blob(c, 22, -24, 3); L(e.x, e.y - 28, 90, '#ff7ccc', .4); },
    jet(c, e, t, T, L) { const k = ((t + e.ph) % e.per) / e.per, on = k < .42, soon = k > .82 ? (k - .82) / .18 : 0, w = e.w; c.fillStyle = '#2a1420'; c.beginPath(); c.ellipse(0, 2, w * .62, 9, 0, 0, TAU); c.fill(); c.fillStyle = '#ff8a3c'; blob(c, 0, 1, w * .46, 5.5);
      if (on) { const h = e.h * Math.min(1, k * 14, (.42 - k) * 14 + .15); c.globalAlpha = .9; for (const [q, col] of [[1, '#ff5a2e'], [.7, '#ffb03d'], [.38, '#fffbe0']]) { c.fillStyle = col; c.beginPath(); c.moveTo(-w / 2 * q, 2); for (let y = 0; y <= 6; y++) c.lineTo(-w / 2 * q * (1 - y / 11) + sin(t * 22 + y * 1.7) * 5, -h * q ** .3 * y / 6); for (let y = 6; y >= 0; y--) c.lineTo(w / 2 * q * (1 - y / 11) + sin(t * 24 + y * 1.5) * 5, -h * q ** .3 * y / 6 - (y === 6 ? 14 : 0)); c.fill(); } c.globalAlpha = 1; L(e.x, e.y - h * .5, h, '#ff8a3c', .8); }
      else if (soon) { for (let n = 0; n < 4; n++) flame(c, (n - 1.5) * w * .22, 2, 12 + soon * 18, t + n); L(e.x, e.y, 70, '#ff8a3c', soon); } },
    plat(c, e, t, T, L) { const w = e.w; if (e.blink) { const k = ((t + e.ph) % e.blink) / e.blink; c.globalAlpha = k > .62 ? .16 : k > .42 ? .55 + .45 * Math.abs(cos((k - .42) * 48)) : 1; c.setLineDash([7, 7]); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.beginPath(); c.roundRect(-w / 2 - 4, -4, w + 8, 27, 9); c.stroke(); c.setLineDash([]); }
      const s = e.ft && e.ft < .55 ? sin(t * 60) * 2 : 0; c.translate(s, 0);
      if (e.k === 'leaf') { line(c, [[-w * .2, 8], [0, 40, -10, 62]], 5, '#1f8f74'); c.fillStyle = grad(c, -4, 26, '#a8ffa4', '#1a8a72'); c.beginPath(); c.moveTo(-w / 2 - 8, 2); c.quadraticCurveTo(-w * .2, -9, w * .2, -3); c.quadraticCurveTo(w * .42, -4, w / 2 + 12, 9); c.quadraticCurveTo(w * .1, 36, -w / 2 - 8, 2); c.fill(); line(c, [[-w / 2, 4], [0, 4, w / 2, 8]], 2, 'rgba(10,80,70,.5)'); }
      else if (e.k === 'puff') { c.fillStyle = '#d68fc4'; for (let k = -2; k < 3; k++) blob(c, k * w * .2, 13, w * .17, 13); c.fillStyle = '#fff0f4'; for (let k = -2; k < 3; k++) blob(c, k * w * .2, 6 + Math.abs(k) * 1, w * .17, 12 - Math.abs(k)); if (e.fall) { c.fillStyle = '#8a4a9c'; blob(c, -9, 10, 2.5, 3.5); blob(c, 9, 10, 2.5, 3.5); } }
      else if (e.k === 'glass') { c.fillStyle = grad(c, 0, 34, '#d6ffff', '#3a62d8'); c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); c.lineTo(w * .34, 15); c.lineTo(w * .08, 32); c.lineTo(-w * .2, 20); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); c.lineTo(w * .4, 6); c.lineTo(-w * .4, 6); c.fill(); if (e.fall) line(c, [[-12, 2], [-4, 12], [-10, 20]], 1.6, '#20388a'); L(e.x, e.y + 8, 80, '#70e8ff', .3); }
      else { c.fillStyle = grad(c, 0, 20, '#ffcf8a', '#8a4632'); c.beginPath(); c.roundRect(-w / 2, 0, w, 19, 6); c.fill(); c.fillStyle = '#4a2430'; for (const x of [-w / 2 + 10, w / 2 - 10]) blob(c, x, 9.5, 3.4); if (e.k === 'gear') { c.strokeStyle = '#4a2430'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 9); c.lineTo(e.x0 - e.x, e.y0 - e.y); c.stroke(); } if (e.fall) for (let x = -w / 2 + 24; x < w / 2 - 20; x += 16) line(c, [[x, 16], [x + 8, 4]], 4, '#4a2430'); } },
    bramble(c, e, t) { const r = rng(e.x0 | 0); for (let k = 0; k < 9; k++) { const x = (r() - .5) * e.w, y = -r() * e.h * .8, X = (r() - .5) * e.w * 1.3, Y = -e.h * (.3 + r() * .7); line(c, [[x, y], [x + (r() - .5) * 90, (y + Y) / 2, X, Y]], 11, k % 2 ? '#4a2a5c' : '#6d3a66'); } line(c, [[-12, 4], [-34, -e.h * .5, 0, -e.h]], 15, '#5a3264'); line(c, [[12, 4], [38, -e.h * .5, -4, -e.h + 4]], 13, '#7a4470'); for (let k = 0; k < 16; k++) { const x = (r() - .5) * e.w * 1.1, y = -8 - r() * (e.h - 16), a = r() * TAU; c.fillStyle = '#ffa0b4'; c.beginPath(); c.moveTo(x + cos(a + 1.6) * 4, y + sin(a + 1.6) * 4); c.lineTo(x + cos(a) * 13, y + sin(a) * 13); c.lineTo(x + cos(a - 1.6) * 4, y + sin(a - 1.6) * 4); c.fill(); } },
    hook(c, e, t, T, L) { const b = sin(t * 2 + e.x0) * 3; c.translate(0, b); line(c, [[0, -14], [-3, -60, 4, -130]], 3, 'rgba(210,255,245,.35)'); c.rotate(sin(t * 1.3 + e.x0) * .12); c.strokeStyle = '#fff3b8'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 16, -.6, Math.PI + .9); c.stroke(); c.fillStyle = '#ffd24d'; blob(c, 0, -15, 6); if (e.sel) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 28 + sin(t * 8) * 3, 0, TAU); c.stroke(); } L(e.x, e.y, 110, '#ffe08a', .6); },
    lantern(c, e, t, T, L) { const s = sin(t * 1.5 + e.x0) * .1; c.translate(0, -30); c.rotate(s); c.translate(0, 30); line(c, [[0, -24], [-3, -46, 0, -70]], 2.5, 'rgba(255,255,255,.35)'); c.fillStyle = e.on ? '#c43d5a' : '#39405f'; c.beginPath(); c.roundRect(-12, -27, 24, 8, 3); c.roundRect(-11, 18, 22, 6, 3); c.fill();
      c.fillStyle = e.on ? grad(c, -20, 20, '#fff6c8', '#ff8a4a') : grad(c, -20, 20, '#7885aa', '#414b72'); c.beginPath(); c.moveTo(-10, -20); c.bezierCurveTo(-30, -14, -30, 14, -10, 19); c.lineTo(10, 19); c.bezierCurveTo(30, 14, 30, -14, 10, -20); c.fill(); c.strokeStyle = e.on ? 'rgba(200,70,30,.35)' : 'rgba(20,26,60,.35)'; c.lineWidth = 1.6; for (const y of [-11, -2, 8]) { c.beginPath(); c.moveTo(-22, y); c.quadraticCurveTo(0, y + 5, 22, y); c.stroke(); }
      const k = e.on ? '#7a2434' : '#1c2346'; line(c, [[-12, 0], [-8, e.on ? -4 : 3, -4, 0]], 2.2, k); line(c, [[4, 0], [8, e.on ? -4 : 3, 12, 0]], 2.2, k); if (e.on) { line(c, [[-4, 7], [0, 11, 4, 7]], 2, k); } else { c.fillStyle = 'rgba(200,215,255,.8)'; c.font = '700 13px Grandstander,sans-serif'; const q = t % 3 / 3; c.globalAlpha = 1 - q; c.fillText('z', 18 + q * 12, -20 - q * 22); c.globalAlpha = 1; } L(e.x, e.y, e.on ? 300 : 60, e.on ? '#ffb45a' : '#9fb4ff', e.on ? .75 : .25); },
    check(c, e, t, T, L) { line(c, [[0, 2], [0, -84]], 7, '#3b3561'); line(c, [[0, -80], [22, -104, 26, -78]], 5, '#3b3561'); c.fillStyle = '#3b3561'; c.beginPath(); c.roundRect(-15, -5, 30, 9, 4); c.fill(); c.fillStyle = e.on ? '#fff0b0' : '#6a769c'; c.beginPath(); c.roundRect(15, -76, 22, 27, 7); c.fill(); c.fillStyle = '#3b3561'; c.fillRect(13, -79, 26, 5); c.fillRect(15, -51, 22, 4); if (e.on) { flame(c, 26, -52, 19, t); L(e.x + 26, e.y - 62, 260, '#ffb45a', .8); } },
    power(c, e, t, T, L) { const b = sin(t * 2.4) * 5; c.translate(0, b); c.save(); c.rotate(t * .5); c.fillStyle = 'rgba(255,240,170,.28)'; for (let k = 0; k < 8; k++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(-5, -20); c.lineTo(0, -50); c.lineTo(5, -20); c.fill(); } c.restore(); c.fillStyle = 'rgba(255,255,255,.2)'; blob(c, 0, 0, 27); c.strokeStyle = '#fff4c0'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.stroke(); icon(c, e.p, 17); L(e.x, e.y, 200, '#ffe08a', .8); },
    heart(c, e, t, T, L) { c.translate(0, sin(t * 3) * 4); flame(c, 0, 16, 34, t); L(e.x, e.y, 90, '#ff9a4a', .7); },
    gate(c, e, t, T, L) { c.strokeStyle = '#fff3d0'; c.lineCap = 'round'; c.lineWidth = 15; c.beginPath(); c.moveTo(-56, 4); c.lineTo(-56, -90); c.arc(0, -90, 56, Math.PI, TAU); c.lineTo(56, 4); c.stroke(); c.strokeStyle = '#d98a4c'; c.lineWidth = 5; c.stroke(); c.save(); c.beginPath(); c.moveTo(-50, 2); c.lineTo(-50, -90); c.arc(0, -90, 50, Math.PI, TAU); c.lineTo(50, 2); c.clip(); c.fillStyle = grad(c, -140, 0, '#fff6c8', '#ffb45a', '#ff6f6f'); c.fillRect(-60, -150, 120, 160); c.strokeStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 6; k++) { c.lineWidth = 3; c.beginPath(); c.arc(0, -72, (k * 17 + t * 24) % 102, 0, TAU); c.stroke(); } c.restore(); for (let k = 0; k < 7; k++) { const a = Math.PI + k / 6 * Math.PI; c.fillStyle = ['#ff6f7f', '#ffd24d', '#5fe0b8'][k % 3]; blob(c, cos(a) * 66, -90 + sin(a) * 66, 6 + sin(t * 4 + k)); } L(e.x, e.y - 75, 340, '#ffcf7a', .9); },
    hush(c, e, t, T, L) { const f = sin(t * 3.2), mad = e.hp < 9, dead = e.st === 'dead', k = dead ? Math.max(0, 1 - e.tm / 2.6) : 1, tilt = Math.max(-.3, Math.min(.3, (e.vx || 0) / 1600)); c.globalAlpha = k; c.rotate(tilt + (e.st === 'dizzy' ? sin(t * 9) * .1 : 0)); if (dead) c.scale(k, 1 + e.tm * .2);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(f * .16 - .05); c.fillStyle = grad(c, -130, 130, '#5a53b8', '#151138'); c.beginPath(); c.moveTo(10, -10); c.bezierCurveTo(60, -130, 180, -130, 178, -50); c.lineTo(150, -34); c.lineTo(168, -4); c.lineTo(128, 4); c.lineTo(134, 46); c.bezierCurveTo(84, 30, 40, 40, 10, 20); c.fill(); c.strokeStyle = '#a7a2ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(10, -10); c.bezierCurveTo(60, -130, 180, -130, 178, -50); c.stroke(); c.fillStyle = mad ? '#ff5d7e' : '#8fd6ff'; blob(c, 118, -58, 20, 24, .3); c.fillStyle = '#151138'; blob(c, 120, -56, 9, 13, .3); c.restore(); }
      c.fillStyle = grad(c, -60, 130, '#332c78', '#0d0a28'); c.beginPath(); c.moveTo(-46, -30); c.bezierCurveTo(-54, -86, 54, -86, 46, -30); c.bezierCurveTo(60, 50, 34, 90, 22 + f * 6, 126); c.lineTo(8, 96); c.lineTo(-6 + f * 4, 136); c.lineTo(-20, 98); c.lineTo(-34 + f * 5, 120); c.bezierCurveTo(-44, 70, -58, 40, -46, -30); c.fill();
      c.fillStyle = e.fl > 0 ? '#ff9a7a' : '#f4f1ff'; c.beginPath(); c.moveTo(0, 44); c.bezierCurveTo(-30, 30, -56, 2, -46, -28); c.bezierCurveTo(-38, -52, -10, -52, 0, -32); c.bezierCurveTo(10, -52, 38, -52, 46, -28); c.bezierCurveTo(56, 2, 30, 30, 0, 44); c.fill(); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) line(c, [[s * (40 - q * 7), -44 - q * 5], [s * (58 - q * 8), -66 - q * 9, s * (66 - q * 10), -60 - q * 14]], 4, '#8f88e8'); c.fillStyle = '#151138'; if (e.st === 'dizzy') for (const s of [-1, 1]) { c.strokeStyle = '#151138'; c.lineWidth = 3; c.beginPath(); for (let a = 0; a < 11; a += .5) c.lineTo(s * 17 + cos(a + t * 5) * a, -10 + sin(a + t * 5) * a); c.stroke(); } else for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 7, -4); c.quadraticCurveTo(s * 16, -26, s * 31, -20); c.quadraticCurveTo(s * 28, 4, s * 7, -4); c.fill(); c.fillStyle = mad ? '#ff5d7e' : '#8fd6ff'; blob(c, s * 18, -10, 4); c.fillStyle = '#151138'; } line(c, [[-7, 21], [0, 15, 7, 21]], 3, '#151138'); c.globalAlpha = 1; L(e.x, e.y, 230 * k, mad ? '#ff5d7e' : '#8f9cff', .5); },
  };
  function icon(c, p, s) {
    c.save(); c.scale(s / 17, s / 17); c.lineCap = 'round';
    if (p === 'glide') { line(c, [[0, 15], [3, 4, 0, -2]], 2.6, '#8fd96a'); for (let k = 0; k < 9; k++) { const a = -Math.PI + k / 8 * Math.PI; line(c, [[0, -2], [cos(a) * 11, -2 + sin(a) * 11]], 1, '#fff'); c.fillStyle = '#fff'; blob(c, cos(a) * 11, -2 + sin(a) * 11, 2.8); } }
    else if (p === 'thread') { c.strokeStyle = '#fff3b8'; c.lineWidth = 4; c.beginPath(); c.arc(0, -5, 7, -.6, 4); c.stroke(); line(c, [[0, 3], [5, 9, -3, 15]], 2.4, '#8ff4ff'); }
    else { c.fillStyle = '#fff'; for (const x of [-8, 1]) { c.beginPath(); c.moveTo(x - 3, -10); c.lineTo(x + 9, 0); c.lineTo(x - 3, 10); c.lineTo(x + 1, 0); c.fill(); } } c.restore();
  }
  root.Art = { finish, grain, THEMES, layer, front, props, dress, runs, behind, terrain, at, depth, NEAR, FAR, grass, ceiling, hero, DRAW, icon, flame, glow, mix, rgba, hash, canvas, blob, line, grad, LW, LH, TAU };
})(globalThis);
