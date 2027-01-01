// Every picture in the game, drawn in code. Each thing stands at (0,0) with up being negative y; light comes from the upper left.
const Art = (() => {
  const TAU = Math.PI * 2;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const memo = new Map();
  const mix = (a, b, t) => { t = Math.round(Math.max(0, Math.min(1, t)) * 50) / 50; const k = a + b + t; let v = memo.get(k);
    if (!v) { const A = hex(a), B = hex(b); v = '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join(''); memo.set(k, v); } return v; };
  let c;
  const use = ctx => { c = ctx; };
  const fill = (f, col) => { c.fillStyle = col; c.beginPath(); f(c); c.fill(); };
  const line = (f, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); f(c); c.stroke(); };
  const rect = (x, y, w, h, col, r = 0) => fill(p => r ? p.roundRect(x, y, w, h, r) : p.rect(x, y, w, h), col);
  const dot = (x, y, r, col, ry = r) => fill(p => p.ellipse(x, y, r, ry, 0, 0, TAU), col);
  const poly = (pts, col) => fill(p => { pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); }, col);
  const shade = '#2f164026', shadow = w => dot(w * .12, 1, w, '#1b0b2640', 5);

  // ---- signs ----
  const sign = {
    health(s, col) { fill(p => { p.moveTo(0, s * .9); p.bezierCurveTo(-s * 1.5, -s * .1, -s * .8, -s * 1.15, 0, -s * .4); p.bezierCurveTo(s * .8, -s * 1.15, s * 1.5, -s * .1, 0, s * .9); }, col); },
    justice(s, col) { const w = s * .2; line(p => { p.moveTo(0, -s * .9); p.lineTo(0, s * .8); p.moveTo(-s * .5, s * .85); p.lineTo(s * .5, s * .85); p.moveTo(-s * .8, -s * .6); p.lineTo(s * .8, -s * .6); }, col, w);
      for (const k of [-1, 1]) fill(p => { p.arc(k * s * .78, s * .02, s * .42, 0, Math.PI); p.closePath(); }, col); },
    safety(s, col) { fill(p => { p.moveTo(0, -s); p.quadraticCurveTo(s * .5, -s * .62, s * .9, -s * .65); p.quadraticCurveTo(s * .95, s * .55, 0, s); p.quadraticCurveTo(-s * .95, s * .55, -s * .9, -s * .65); p.quadraticCurveTo(-s * .5, -s * .62, 0, -s); }, col); },
    planet(s, col) { fill(p => { p.moveTo(-s * .8, s * .8); p.quadraticCurveTo(-s * 1.1, -s * .8, s * .9, -s * .9); p.quadraticCurveTo(s * .9, s * .9, -s * .8, s * .8); }, col); },
    sorry(s, col) { dot(-s * .45, 0, s * .45, col); dot(s * .05, -s * .3, s * .58, col); dot(s * .55, .05 * s, s * .42, col); rect(-s * .5, 0, s * 1.1, s * .46, col, s * .2);
      line(p => { for (const x of [-.4, .05, .5]) { p.moveTo(x * s, s * .7); p.lineTo(x * s - s * .12, s); } }, col, s * .16); },
  };
  const INK = { health: '#f2545b', justice: '#8450dc', safety: '#2f7de1', planet: '#2f9e57', sorry: '#756a7c' };
  const at = (x, y, f) => { c.save(); c.translate(x, y); f(); c.restore(); };

  // ---- people ----
  const SKIN = ['#f6cfae', '#e0a57a', '#b97a4f', '#96603d', '#7a4a30'], HAIR = ['#3a2230', '#17101c', '#8a4b22', '#d99a3c', '#d9d4dc'];
  const SHIRT = ['#ff8f5a', '#2aa7a0', '#f2c230', '#d9569b', '#5a7be0', '#7bb661'];
  // o: look, job, walk 0..1 (how fast), step (phase), face -1/1, mood, t, small
  function person(o) {
    const L = o.look, skin = SKIN[L.skin], hair = HAIR[L.tint], f = o.face || 1, sw = Math.sin(o.step || 0) * 9 * (o.walk || 0), t = o.t || 0;
    const hop = o.mood === 'happy' ? Math.abs(Math.sin(t * 5)) * 9 : Math.abs(Math.cos(o.step || 0)) * 2.5 * (o.walk || 0);
    const coat = { health: '#ffffff', justice: '#4b2f86', safety: '#2563c4', planet: '#f08a24' }[o.job], shirt = coat || SHIRT[L.shirt];
    shadow(17);
    c.save(); c.scale(f * (o.size || 1), o.size || 1); c.translate(0, o.seat ? 0 : -hop);
    if (o.seat) { line(p => { p.moveTo(-15, -46); p.lineTo(-14, -18); p.lineTo(13, -18); p.lineTo(17, -4); p.lineTo(23, -4); }, '#3a4a6b', 3.5); line(p => { p.moveTo(-15, -46); p.lineTo(-22, -46); }, '#3a4a6b', 3.5); dot(14, -3, 4, '#3a4a6b'); }
    const leg = o.job === 'safety' ? '#16305e' : o.job === 'justice' ? '#2b1a4d' : '#4a3a63';
    if (o.seat) { line(p => { p.moveTo(-4, -21); p.lineTo(13, -21); p.lineTo(17, -8); }, leg, 8); line(p => { p.moveTo(17, -7); p.lineTo(21, -7); }, '#22122e', 6); }
    else line(p => { p.moveTo(-5, -22); p.lineTo(-5 + sw, -3); p.moveTo(5, -22); p.lineTo(5 - sw, -3); }, leg, 8);
    if (!o.seat) line(p => { p.moveTo(-5 + sw, -2); p.lineTo(-1 + sw, -2); p.moveTo(5 - sw, -2); p.lineTo(9 - sw, -2); }, '#22122e', 6);
    line(p => { p.moveTo(-12, -42); o.mood === 'happy' ? p.lineTo(-22, -62) : p.lineTo(-15 - sw * .8, -27); }, mix(shirt, '#2f1640', .22), 7);
    const long = o.job === 'health' || o.job === 'justice';
    fill(p => { p.moveTo(-13, -46); p.quadraticCurveTo(0, -56, 13, -46); p.lineTo(long ? 17 : 14, long ? -13 : -19); p.quadraticCurveTo(0, long ? -9 : -16, long ? -17 : -14, long ? -13 : -19); p.closePath(); }, shirt);
    fill(p => { p.moveTo(4, -51); p.quadraticCurveTo(10, -50, 13, -46); p.lineTo(long ? 17 : 14, long ? -13 : -19); p.lineTo(5, long ? -11 : -17); p.closePath(); }, shade);
    if (o.job === 'health') { line(p => { p.moveTo(-6, -50); p.quadraticCurveTo(-5, -34, 3, -34); p.quadraticCurveTo(8, -36, 7, -50); }, '#3a4a5c', 2.4); dot(3, -32, 3.4, '#3a4a5c'); at(-7, -24, () => sign.health(4, INK.health)); }
    if (o.job === 'justice') { poly([[-5, -51], [6, -51], [1, -33]], '#fff'); rect(14 - sw * .6, -27, 18, 13, '#a4602a', 3); line(p => { p.arc(23 - sw * .6, -28, 4, Math.PI, 0); }, '#a4602a', 2.5); }
    if (o.job === 'safety') { rect(-14, -25, 28, 5, '#16305e'); at(6, -38, () => sign.safety(5, '#ffbf3f')); }
    if (o.job === 'planet') { rect(-13.5, -36, 27, 5, '#fff3b0'); line(p => { p.moveTo(18 - sw * .5, -50); p.lineTo(20 - sw * .5, -6); }, '#8a5a2b', 3.5); poly([[13 - sw * .5, -8], [27 - sw * .5, -8], [29 - sw * .5, 1], [11 - sw * .5, 1]], '#e6c15a'); }
    line(p => { p.moveTo(12, -42); o.mood === 'happy' ? p.lineTo(22, -63) : p.lineTo(16 + sw * .8, -28); }, mix(shirt, '#2f1640', .06), 7);
    dot(o.mood === 'happy' ? 22 : 16 + sw * .8, o.mood === 'happy' ? -65 : -26, 4, skin);
    if (o.seat) { line(p => p.arc(-5, -13, 13.5, 0, TAU), '#3a4a6b', 3.2); line(p => { for (let i = 0; i < 3; i++) { const a = i * TAU / 6; p.moveTo(-5 - Math.cos(a) * 12, -13 - Math.sin(a) * 12); p.lineTo(-5 + Math.cos(a) * 12, -13 + Math.sin(a) * 12); } }, '#8f9bb0', 1.4); dot(-5, -13, 3, '#f2545b'); }
    // head
    const y = -66 + (o.mood === 'sad' ? 3 : 0);
    if (L.hair === 2) dot(0, y - 5, 22, hair); if (L.hair === 3) rect(-17, y - 10, 30, 34, hair, 13); if (L.hair === 1) dot(-9, y - 19, 8, hair);
    dot(0, y, 15.5, skin, 15);
    fill(p => { p.arc(0, y, 15.3, -.9, 1.5); p.quadraticCurveTo(9, y + 4, 9.6, y - 12); }, '#2f164018');
    if (L.hair === 4) { fill(p => { p.ellipse(0, y, 18, 18, 0, 0, TAU); p.ellipse(4, y + 1, 11, 12, 0, 0, TAU, true); }, SHIRT[(L.shirt + 2) % 6]); rect(-11, y + 12, 20, 9, SHIRT[(L.shirt + 2) % 6], 5); }
    else fill(p => { p.arc(0, y - 1, 16.3, Math.PI * .93, -.25); p.quadraticCurveTo(6, y - 9, -5, y - 8); p.quadraticCurveTo(-11, y - 6, -13, y + 3); }, hair);
    const blink = (t * .37 + L.shirt * .3) % 1 > .97;
    for (const x of [2, 10]) blink ? line(p => { p.moveTo(x - 1.5, y); p.lineTo(x + 1.5, y); }, '#2b1438', 1.6) : (dot(x, y, 2.2, '#2b1438', 2.9), dot(x + .6, y - 1, .8, '#fff'));
    dot(-1.5, y + 6, 3, '#f2545b40', 2);
    line(p => { o.mood === 'sad' ? p.arc(6, y + 11, 4, Math.PI * 1.15, Math.PI * 1.85) : o.mood === 'ask' ? (p.moveTo(3.5, y + 8), p.lineTo(8.5, y + 7.5)) : p.arc(6, y + 4.5, 4.2, .25, Math.PI * .8); }, '#2b1438', 1.9);
    if (o.job === 'safety') { fill(p => { p.moveTo(-17, y - 8); p.quadraticCurveTo(-20, y - 24, 0, y - 24); p.quadraticCurveTo(19, y - 24, 16, y - 8); }, '#2563c4'); rect(-17, y - 11, 33, 5, '#16305e'); fill(p => { p.moveTo(6, y - 8); p.quadraticCurveTo(24, y - 9, 25, y - 3); p.lineTo(8, y - 4); }, '#16305e'); at(2, y - 17, () => sign.safety(4.5, '#ffbf3f')); }
    if (o.job === 'planet') { dot(1, y - 10, 25, '#e6b94a', 5.5); fill(p => { p.arc(0, y - 11, 13.5, Math.PI, 0); }, '#f4d06a'); rect(-13.5, y - 14, 27, 4, '#d9553b'); }
    c.restore();
  }
  function bubble(kind, t, near) {
    at(0, -112 + Math.sin(t * 2.6) * 3, () => {
      const k = near ? 1.22 : 1; c.scale(k, k);
      fill(p => { p.ellipse(0, 0, 21, 19, 0, 0, TAU); }, '#2f164030');
      const col = near ? '#ffe08a' : '#fff';
      poly([[-6, 14], [7, 14], [0, 27]], col); dot(0, -2, 21, col, 19);
      at(0, -2, () => sign[kind](10.5, INK[kind]));
    });
  }

  // ---- buildings ----
  const win = (x, y, w, h, lit, r = 3) => { rect(x, y, w, h, mix('#9fd9ee', '#ffdf7a', lit), r); rect(x, y, w, h * .4, '#ffffff38', r); };
  const door = (x, w, h, col) => { fill(p => { p.moveTo(x - w / 2, 0); p.lineTo(x - w / 2, -h + w / 2); p.arc(x, -h + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w / 2, 0); }, col); dot(x + w * .26, -h * .42, 2.2, '#ffe08a'); };
  const board = (x, y, text, w, col = '#fff', ink = '#2b1438') => { rect(x - w / 2, y - 13, w, 24, col, 6); c.fillStyle = ink; c.font = '800 16px Grandstander, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + .5); };
  const build = {
    health(lit, s) {
      if (s.owned.clinic) { rect(88, -72, 74, 78, '#ffe3dd'); rect(140, -72, 22, 78, shade); rect(84, -80, 82, 11, '#f2545b', 5); win(99, -56, 24, 22, lit); win(130, -56, 24, 22, lit); door(126, 24, 30, '#e88a7f'); }
      rect(-92, -98, 184, 104, '#fff6f0', 4); rect(52, -98, 40, 104, shade); rect(-44, -142, 88, 50, '#ffe3dd', 6); rect(20, -142, 24, 50, shade, 6);
      rect(-98, -106, 196, 13, '#f2545b', 6); rect(-50, -149, 100, 12, '#f2545b', 6);
      dot(0, -121, 18, '#fff'); at(0, -121, () => sign.health(11, INK.health));
      for (const x of [-78, -48, 26, 56]) { win(x, -80, 21, 24, lit); rect(x - 2, -56, 25, 5, '#f2b5a8', 2); }
      door(0, 38, 52, '#f2545b'); win(-12, -42, 10, 18, lit); win(3, -42, 10, 18, lit);
      board(0, -72, 'Clinic', 72); for (const x of [-66, 70]) { dot(x, -6, 15, '#3fa45a', 12); dot(x - 4, -10, 4, '#ff9bb0'); dot(x + 6, -7, 4, '#fff'); }
    },
    justice(lit, s) {
      if (s.owned.library) { rect(96, -66, 70, 72, '#c98a4b'); rect(146, -66, 20, 72, shade); poly([[90, -66], [131, -92], [172, -66]], '#8450dc'); win(106, -52, 20, 26, lit); win(134, -52, 20, 26, lit); ['#f2545b', '#ffbf3f', '#2aa7a0', '#fff'].forEach((k, i) => rect(108 + i * 11, -20, 9, 20, k, 2)); }
      rect(-88, -92, 176, 98, '#f3cf86'); rect(54, -92, 34, 98, shade); rect(-80, -84, 160, 80, '#d9a851');
      door(0, 40, 62, '#6d3fbe'); win(-54, -62, 17, 30, lit, 8); win(38, -62, 17, 30, lit, 8);
      for (const x of [-82, -34, 21, 69]) { rect(x, -88, 14, 86, '#fff0cc', 3); rect(x + 9, -88, 5, 86, shade); rect(x - 4, -94, 22, 9, '#fff0cc', 3); }
      poly([[-102, -94], [0, -150], [102, -94]], '#f8dfa6'); poly([[0, -150], [102, -94], [50, -94]], shade); poly([[-78, -99], [0, -141], [78, -99]], '#d9a851'); at(0, -113, () => sign.justice(15, '#6d3fbe'));
      rect(-98, -9, 196, 7, '#f8dfa6', 2); rect(-106, -4, 212, 9, '#e6bd6a', 2); board(0, -82, 'Law office', 104);
    },
    safety(lit, s) {
      if (s.owned.club) { rect(-172, -62, 78, 68, '#ffcf5c'); rect(-116, -62, 22, 68, shade); rect(-178, -70, 90, 12, '#2aa7a0', 5); door(-148, 26, 40, '#2aa7a0');
        fill(p => { p.moveTo(-128, -28); p.quadraticCurveTo(-118, -48, -104, -34); p.lineTo(-98, -42); p.lineTo(-98, -26); p.quadraticCurveTo(-116, -14, -128, -28); }, '#3d8bf0'); dot(-121, -31, 1.8, '#fff'); }
      rect(-84, -104, 168, 110, '#4f93ec', 4); rect(50, -104, 34, 110, shade); rect(-92, -113, 184, 14, '#1f4fa3', 5);
      rect(-26, -150, 52, 42, '#6ba8f5', 4); rect(12, -150, 14, 42, shade); fill(p => { p.moveTo(-34, -148); p.quadraticCurveTo(0, -186, 34, -148); }, '#1f4fa3'); dot(0, -128, 13, '#fff'); line(p => { p.moveTo(0, -136); p.lineTo(0, -128); p.lineTo(6, -125); }, '#1f4fa3', 2.4);
      fill(p => { p.moveTo(-28, 0); p.lineTo(-28, -40); p.arc(0, -40, 28, Math.PI, 0); p.lineTo(28, 0); }, '#dbeaff'); door(0, 42, 60, '#1f4fa3');
      for (const x of [-72, 48]) { win(x, -88, 24, 24, lit); win(x, -48, 24, 24, lit); } board(0, -86, 'Police', 74);
      for (const x of [-36, 36]) { rect(x - 2, -46, 4, 12, '#1f4fa3'); dot(x, -50, 7, mix('#bfe0ff', '#fff3a8', lit)); }
    },
    planet(lit) {
      rect(-92, -58, 62, 64, '#b5653a'); rect(-50, -58, 20, 64, shade); poly([[-100, -56], [-61, -88], [-22, -56]], '#7d3f2a'); door(-61, 28, 42, '#f08a24');
      line(p => { p.moveTo(-92, -6); }, '#000', 1);
      fill(p => { p.moveTo(-18, 4); p.lineTo(-18, -52); p.quadraticCurveTo(-14, -118, 36, -122); p.quadraticCurveTo(86, -118, 90, -52); p.lineTo(90, 4); }, mix('#c9f1e6', '#ffe9a0', lit * .7));
      for (const [x, h, k] of [[0, 34, '#3fa45a'], [20, 56, '#2f8a4c'], [44, 44, '#58bb6c'], [68, 36, '#2f8a4c']]) { line(p => { p.moveTo(x, 0); p.lineTo(x, -h); }, k, 4); dot(x - 6, -h, 10, k, 7); dot(x + 7, -h + 10, 10, k, 7); dot(x, -h - 8, 8, k); dot(x + 4, -h + 1, 4, x % 20 ? '#f2545b' : '#ffbf3f'); }
      line(p => { p.moveTo(-18, 2); p.lineTo(-18, -52); p.quadraticCurveTo(-14, -118, 36, -122); p.quadraticCurveTo(86, -118, 90, -52); p.lineTo(90, 2); p.moveTo(-18, -52); p.lineTo(90, -52); p.moveTo(36, -122); p.lineTo(36, 0); p.moveTo(8, -111); p.lineTo(8, 0); p.moveTo(64, -111); p.lineTo(64, 0); }, '#ffffff', 4);
      board(36, -66, 'Greenhouse', 110);
    },
  };
  function house(k, lit) {
    const wall = ['#ffd1a8', '#bfe3d0', '#f7b7c5', '#ffe39a'][k % 4], roof = ['#d9553b', '#3a7ca5', '#8450dc', '#c9652a'][k % 4], h = 56 + (k % 3) * 12;
    rect(38, -h - 40, 12, 34, '#9a5a48'); rect(-38, -h, 76, h + 5, wall); rect(18, -h, 20, h + 5, shade);
    poly([[-48, -h + 2], [0, -h - 38], [48, -h + 2]], roof); poly([[0, -h - 38], [48, -h + 2], [22, -h + 2]], shade);
    win(-28, -h + 12, 18, 20, lit); win(10, -h + 12, 18, 20, lit); door(k % 2 ? -14 : 14, 20, 32, roof);
  }
  function tree(k, g) { // g: 0 bare and brown, 1 lush
    const s = .85 + (k % 4) * .12; c.save(); c.scale(s, s); shadow(22);
    line(p => { p.moveTo(0, 2); p.quadraticCurveTo(-3, -28, 0, -56); p.moveTo(0, -34); p.lineTo(15, -56); p.moveTo(0, -42); p.lineTo(-14, -62); }, '#8a5636', 8);
    const a = mix('#a58a4a', k % 2 ? '#3fae62' : '#2f9a6a', g), b = mix('#b99c56', k % 2 ? '#62cc78' : '#4fbd82', g), r = 15 + 14 * g;
    if (k % 3 === 0) { for (const [y, w] of [[-34, 34], [-58, 27], [-80, 19]]) { const W = w * (.55 + .45 * g); fill(p => { p.moveTo(-W, y + 12); p.quadraticCurveTo(-4, y - 8, 0, y - 32); p.quadraticCurveTo(4, y - 8, W, y + 12); p.quadraticCurveTo(0, y + 20, -W, y + 12); }, a); fill(p => { p.moveTo(-W, y + 12); p.quadraticCurveTo(-4, y - 8, 0, y - 32); p.quadraticCurveTo(-2, y, -W * .3, y + 15); }, b); } }
    else { dot(16, -62, r * .85, a); dot(-15, -64, r * .85, a); dot(0, -78, r, a); dot(-6, -82, r * .68, b); dot(-20, -67, r * .42, b); if (g > .75 && k % 4 === 1) for (const [x, y] of [[-10, -62], [10, -78], [19, -58], [-20, -74]]) dot(x, y, 4, '#ff7a5c'); }
    c.restore();
  }
  function flower(k, g) { const h = 10 + k % 3 * 4; line(p => { p.moveTo(0, 0); p.lineTo(0, -h); }, '#2f8a4c', 2); const col = ['#ff8fb0', '#fff', '#ffbf3f', '#b48cf2'][k % 4]; for (let i = 0; i < 5; i++) dot(Math.cos(i * 1.257) * 3.6, -h + Math.sin(i * 1.257) * 3.6, 2.8, col); dot(0, -h, 2.2, '#f08a24'); }

  // ---- things to look after ----
  function work(type, broken, lit, t) {
    if (type === 'lamp') {
      shadow(9); c.save(); if (broken) c.rotate(.16);
      rect(-3, -104, 6, 106, '#3a4a6b', 2); rect(-7, -8, 14, 10, '#3a4a6b', 3); line(p => { p.moveTo(0, -102); p.quadraticCurveTo(2, -116, 18, -114); }, '#3a4a6b', 5);
      if (!broken && lit > .1) fill(p => { p.moveTo(10, -102); p.lineTo(-22, 0); p.lineTo(62, 0); p.lineTo(28, -102); }, `rgba(255,232,140,${lit * .3})`);
      poly([[8, -102], [30, -102], [25, -116], [13, -116]], '#3a4a6b'); dot(19, -101, 8, broken ? '#6a6f80' : mix('#fff6cf', '#ffe07a', lit), 6);
      if (broken) { const f = Math.sin(t * 17) > .5; if (f) line(p => { p.moveTo(18, -94); p.lineTo(13, -86); p.lineTo(20, -84); p.lineTo(15, -75); }, '#ffbf3f', 2.5); }
      c.restore();
    } else if (type === 'pump') {
      shadow(20); rect(-20, -6, 40, 9, '#8f9bb0', 3); rect(-8, -50, 16, 46, '#d9553b', 4); rect(3, -50, 5, 46, shade); rect(-11, -56, 22, 9, '#b8432c', 4);
      line(p => { p.moveTo(-6, -52); p.quadraticCurveTo(-26, -58, -27, -32); }, '#8f9bb0', 5); line(p => { p.moveTo(6, -38); p.lineTo(20, -38); p.lineTo(20, -31); }, '#8f9bb0', 7);
      if (broken) { for (let i = 0; i < 7; i++) { const q = (t * 1.1 + i / 7) % 1, d = i % 2 ? 1 : -1; dot(d * q * 32, -50 - 60 * q + 110 * q * q, 3.4, '#5cc4f2'); } dot(6, 2, 36, '#5cc4f2cc', 5); }
      else { dot(20, -12, 2.6, '#5cc4f2', 3.6); rect(11, -12, 18, 12, '#3a7ca5', 3); }
    } else {
      if (!broken) return;
      fill(p => { p.moveTo(-34, -1); p.lineTo(-24, 8); p.lineTo(-10, 6); p.lineTo(2, 14); p.lineTo(16, 7); p.lineTo(34, -1); p.closePath(); }, '#22122e');
      for (const x of [-44, 44]) { poly([[x - 10, 1], [x + 10, 1], [x + 3, -28], [x - 3, -28]], '#ff7a3c'); poly([[x - 7, -9], [x + 7, -9], [x + 4.5, -18], [x - 4.5, -18]], '#fff'); }
      line(p => { p.moveTo(-40, -20); p.lineTo(40, -20); }, '#ffbf3f', 3.5);
    }
  }
  function litter(k) {
    shadow(12);
    if (k === 0) { c.save(); c.rotate(-.25); rect(-9, -13, 20, 12, '#e2483d', 3); rect(-9, -10, 20, 4, '#fff'); rect(-11, -13, 4, 12, '#c9cfda', 2); c.restore(); }
    else if (k === 1) { fill(p => { p.moveTo(-15, 1); p.quadraticCurveTo(-18, -17, -4, -19); p.lineTo(-8, -28); p.lineTo(0, -23); p.lineTo(7, -28); p.lineTo(4, -19); p.quadraticCurveTo(18, -16, 15, 1); }, '#4a4358'); fill(p => { p.moveTo(-11, -3); p.quadraticCurveTo(-12, -14, -5, -16); p.quadraticCurveTo(-8, -9, -7, -3); }, '#7d7590'); }
    else { c.save(); c.rotate(.12); rect(-14, -9, 20, 9, '#8fd6c9', 4); rect(5, -7, 9, 5, '#8fd6c9', 2); rect(12, -8, 4, 7, '#2aa7a0', 1); rect(-9, -9, 8, 9, '#fff'); c.restore(); }
  }
  const project = {
    bikes(lit, t) { shadow(36); for (const x of [-22, 18]) { for (const d of [-11, 11]) line(p => p.arc(x + d, -9, 8.5, 0, TAU), '#2b1438', 2.4); line(p => { p.moveTo(x - 11, -9); p.lineTo(x - 4, -23); p.lineTo(x + 8, -23); p.lineTo(x + 11, -9); p.moveTo(x - 4, -23); p.lineTo(x + 1, -9); p.lineTo(x + 8, -23); p.lineTo(x + 7, -29); p.lineTo(x + 12, -30); p.moveTo(x - 7, -27); p.lineTo(x - 1, -27); }, x < 0 ? '#f2545b' : '#2aa7a0', 2.8); } },
    recycle() { shadow(48); ['#3d8bf0', '#3fb56a', '#ffbf3f'].forEach((k, i) => { const x = -44 + i * 31; rect(x, -40, 27, 42, k, 4); rect(x + 18, -40, 9, 42, shade, 4); rect(x - 2, -46, 31, 9, mix(k, '#2f1640', .25), 4); rect(x + 7, -33, 13, 5, '#2b1438', 2); at(x + 13, -14, () => sign.planet(6, '#fff')); }); },
    wind(lit, t) { for (const [x, h, o] of [[-34, 190, 0], [30, 150, 1]]) { poly([[x - 5, 3], [x + 5, 3], [x + 2, -h], [x - 2, -h]], '#f4f7fa'); poly([[x, 3], [x + 5, 3], [x + 2, -h], [x, -h]], shade); at(x, -h, () => { c.rotate(t * 1.3 + o); for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); fill(p => { p.moveTo(-3, 0); p.quadraticCurveTo(-7, -24, 0, -62); p.quadraticCurveTo(4, -24, 3, 0); }, '#fff'); } dot(0, 0, 5, '#f2545b'); }); } },
  };
  const cloud = (x, y, s, col) => { dot(x, y, 34 * s, col, 20 * s); dot(x - 30 * s, y + 7 * s, 24 * s, col, 14 * s); dot(x + 32 * s, y + 6 * s, 27 * s, col, 15 * s); dot(x + 10 * s, y - 13 * s, 22 * s, col, 18 * s); };
  const bird = (x, y, t, s = 1) => line(p => { const w = Math.sin(t * 7) * 5 * s; p.moveTo(x - 11 * s, y - w); p.quadraticCurveTo(x - 4 * s, y - 4 * s, x, y); p.quadraticCurveTo(x + 4 * s, y - 4 * s, x + 11 * s, y - w); }, '#2f1640', 2.6);
  return { use, mix, person, bubble, build, house, tree, flower, work, litter, project, cloud, bird, dot, rect, fill, line, sign, at, INK };
})();
