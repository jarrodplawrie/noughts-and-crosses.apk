'use strict';
/* Characters and props, built from simple shapes. Characters face +z and stand on y = 0. */

const PAL = {
  fur: 0x9050b4, furDark: 0x6a3590, belly: 0xf7e0bd, bill: 0xf59b2f, billDark: 0xc96f1c, boot: 0xffd426, bootDark: 0xd99a12, sole: 0x4a3a2a,
  scarf: 0x22c7b0, scarfDark: 0x149080, brass: 0xc8923f, lens: 0x9fefff, white: 0xffffff, black: 0x17121f,
};
const Models = (() => {
  const cache = {}, make = {};
  const get = n => cache[n] || (cache[n] = R.mesh((() => { const m = new MB(); make[n](m); return m; })()));
  const c = (k, f) => rgb(PAL[k], f);
  const shade = (hex, lo = .7, hi = 1.05) => { const a = rgb(hex); return (x, y) => { const k = lerp(lo, hi, y * .5 + .5); return [a[0] * k, a[1] * k, a[2] * k]; }; };
  const torus = (m, x, y, z, rad, tube, col, o = {}) => {
    const S = o.s || 10, Q = o.q || 5, t = o.t || 0;
    for (let i = 0; i < S; i++) for (let j = 0; j < Q; j++) {
      const P = (a, b) => { const A = a / S * TAU, Bb = b / Q * TAU, cr = rad + Math.cos(Bb) * tube; m.vert(x + Math.sin(A) * cr, y + Math.sin(Bb) * tube * (o.flat || 1), z + Math.cos(A) * cr, Math.sin(A) * Math.cos(Bb), Math.sin(Bb), Math.cos(A) * Math.cos(Bb), a * (o.us || 1), b / Q, col, t); };
      P(i, j); P(i + 1, j); P(i + 1, j + 1); P(i, j); P(i + 1, j + 1); P(i, j + 1);
    }
  };
  const cone = (m, x, y, z, r, h, col, o = {}) => m.cyl(x, y, y + h, z, r, .001, col, Object.assign({ s: 5, cap: false }, o));

  /* ---------- Gus ---------- */
  make.gusBody = m => {
    m.lathe([[.06, -.06, c('furDark')], [.27, .0, c('furDark')], [.33, .12, c('fur', .85)], [.29, .28, c('fur')], [.2, .42, c('fur', 1.05)], [.1, .48, c('fur')]], c('fur'), { s: 10, t: T.FUR, us: 3, sz: .92 });
    m.ball(0, .15, .1, .235, .23, .235, c('belly'), { s: 10, r: 6, t: T.FUR });
    torus(m, 0, .44, 0, .19, .085, c('scarf'), { s: 10, q: 5, flat: .8, t: T.CLOTH });
  };
  make.gusHead = m => {
    m.ball(0, .22, 0, .35, .31, .32, shade(PAL.fur, .72, 1.1), { s: 12, r: 8, t: T.FUR });
    m.ball(-.2, .1, .14, .15, .13, .15, c('fur')); m.ball(.2, .1, .14, .15, .13, .15, c('fur'));
    /* Bill: broad, flat and slightly turned up. */
    m.push(0, .1, .24, 0, -.12).ball(0, .02, .2, .27, .085, .33, shade(PAL.bill, .75, 1.08), { s: 12, r: 6 });
    m.ball(0, .075, .05, .2, .08, .16, c('bill')); m.ball(-.07, .1, .32, .022, .016, .03, c('billDark'), { s: 5, r: 3 }); m.ball(.07, .1, .32, .022, .016, .03, c('billDark'), { s: 5, r: 3 }); m.pop();
    /* Eyes set high and close together. */
    for (const s of [-1, 1]) {
      m.ball(s * .105, .33, .245, .1, .145, .075, c('white'), { s: 9, r: 7 });
      m.ball(s * .085, .335, .305, .042, .07, .03, c('black'), { s: 7, r: 5 });
      m.ball(s * .075, .36, .332, .014, .018, .008, c('white'), { s: 5, r: 3 });
      m.push(s * .115, .5, .25, 0, 0, s * .28).box(-.095, -.022, -.03, .095, .028, .04, { c: c('furDark', .7), dark: 1 }).pop();
    }
    /* Welding goggles pushed up on his head. */
    m.push(0, .45, -.02, 0, -.35); torus(m, 0, 0, 0, .275, .032, c('sole'), { s: 12, q: 4, flat: 1.5 });
    for (const s of [-1, 1]) { m.push(s * .12, .03, .235, 0, 1.25); m.cyl(0, -.03, .07, 0, .11, .105, c('brass'), { s: 8, top: c('lens'), lo: c('brass', .6) }); m.pop(); }
    m.pop();
    for (const [x, z, h, a, b] of [[0, -.04, .24, -.5, 0], [-.07, -.1, .19, -.75, .35], [.07, -.1, .19, -.75, -.35]]) { m.push(x, .5, z, 0, a, b); cone(m, 0, 0, 0, .06, h, c('furDark')); m.pop(); }
  };
  make.gusJaw = m => m.ball(0, 0, .17, .215, .04, .27, shade(PAL.billDark, .8, 1.15), { s: 10, r: 4 });
  make.gusArm = m => {
    m.cyl(0, -.27, .02, 0, .06, .078, c('fur'), { s: 7, lo: c('furDark') });
    m.ball(0, 0, 0, .085, .085, .085, c('fur'));
    m.ball(0, -.33, .02, .095, .1, .085, c('furDark'));
    for (const [x, z] of [[-.055, .05], [0, .075], [.055, .05]]) m.ball(x, -.41, z, .032, .055, .032, c('furDark', .85), { s: 5, r: 4 });
  };
  make.gusLeg = m => {
    m.cyl(0, -.2, .04, 0, .1, .125, c('furDark'), { s: 7 });
    m.cyl(0, -.4, -.14, 0, .125, .15, c('boot'), { s: 9, lo: c('bootDark') });
    torus(m, 0, -.135, 0, .145, .03, c('bootDark'), { s: 9, q: 4 });
    m.ball(0, -.36, .1, .15, .115, .25, shade(PAL.boot, .75, 1.1), { s: 10, r: 6 });
    m.box(-.145, -.44, -.13, .145, -.385, .33, { c: c('sole'), dark: .8 });
    m.ball(0, -.33, .24, .1, .07, .1, rgb(0xfff0a0), { s: 7, r: 4 });
  };
  const inBoots = (a, b) => m => { const k = PAL.boot, d = PAL.bootDark; PAL.boot = a; PAL.bootDark = b; make.gusLeg(m); PAL.boot = k; PAL.bootDark = d; };
  make.rubyLeg = inBoots(0xf0284e, 0xa01034); make.opalLeg = inBoots(0x8ff5e4, 0xb86ae8);
  make.gusTail = m => {
    m.ball(0, 0, -.12, .13, .09, .2, c('furDark'));
    m.ball(0, 0, -.48, .28, .06, .37, shade(0xa869c8, .7, 1.1), { s: 12, r: 6, t: T.WEAVE, us: 3, vs: 3 });
  };
  make.gusScarf = m => { for (const x of [-.06, .07]) { m.quad([x - .07, 0, 0], [x + .07, 0, 0], [x + .09, -.02, -.46], [x - .05, -.02, -.5], c('scarf'), T.CLOTH, .9, .9, [c('scarf'), c('scarf'), c('scarfDark'), c('scarfDark')]); } };
  make.whackArc = m => { const n = 14; for (let i = 0; i < n; i++) { const a = -i / n * 4.2, b = -(i + 1) / n * 4.2, k = 1 - i / n, l = 1 - (i + 1) / n, p = (q, r, y) => [Math.sin(q) * r, y, Math.cos(q) * r]; m.quad(p(a, .55, 0), p(b, .55, 0), p(b, 1.35, .12), p(a, 1.35, .12), c('white'), 0, 1, 1, [[k * .5, k * .9, k], [l * .5, l * .9, l], [l * .2, l * .5, l * .7], [k * .2, k * .5, k * .7]]); } };
  make.bubble = m => m.ball(0, 0, 0, 1, 1, 1, (x, y, z) => { const e = .25 + .75 * Math.pow(1 - Math.abs(z), 2); return [.45 * e + .1 * y, .75 * e, 1 * e]; }, { s: 14, r: 10 });

  /* ---------- Collectables and pots ---------- */
  make.opal = m => {
    const n = 6, hues = [0x18dcc0, 0x4a80ff, 0xff5cba, 0xffb83a, 0x4cf084, 0x9560ff].map(h => rgb(h));
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU, P = (q, r, y) => [Math.sin(q) * r, y, Math.cos(q) * r];
      m.tri(P(a, .2, .5), P(b, .2, .5), [0, .56, 0], rgb(0xf2fbff), 0); m.quad(P(a, .32, .34), P(b, .32, .34), P(b, .2, .5), P(a, .2, .5), hues[i], 0, 1, 1, [hues[i], hues[(i + 2) % 6], mixRgb(hues[(i + 2) % 6], [1, 1, 1], .55), mixRgb(hues[i], [1, 1, 1], .55)]);
      m.tri([0, 0, 0], P(b, .32, .34), P(a, .32, .34), hues[(i + 3) % 6], 0, null, hues[(i + 4) % 6], hues[i]);
    }
  };
  const pot = (m, col, lo) => { m.lathe([[.3, 0, rgb(lo)], [.44, .2, rgb(col)], [.46, .48, rgb(col)], [.3, .76, rgb(col, .95)], [.27, .82, rgb(lo)], [.36, .9, rgb(col, 1.1)]], rgb(col), { s: 10, t: T.CLAY, us: 2 }); m.lathe([[.34, .89, rgb(0x1c1210)], [0, .8, rgb(0x1c1210)]], rgb(0x1c1210), { s: 10 }); };
  make.clay = m => pot(m, 0xd9743a, 0x96452a);
  make.wobble = m => { pot(m, 0xe0a030, 0xa0661a); for (const s of [-1, 1]) m.push(s * .44, .45, 0, 0, 0, Math.PI / 2).lathe([[.05, -.1], [.14, 0], [.05, .1]], rgb(0xffd870), { s: 6 }).pop(); };
  make.bubblePot = m => { pot(m, 0x3f9be0, 0x2460a0); m.ball(0, 1, 0, .24, .24, .24, (x, y) => [.7 + y * .3, .95, 1], { s: 8, r: 6 }); };
  make.bootPot = m => { pot(m, 0x58c06a, 0x2f7a44); m.push(0, 1.22, -.06, 0, 0, 0, .95); make.gusLeg(m); m.pop(); };
  make.fizz = m => {
    const W = rgb(0xf4f4f4), Q = rgb(0xe8323c), G = rgb(0xb8c0c8);
    m.lathe([[.3, 0, G], [.38, .06, G], [.38, .07, Q], [.38, .42, Q], [.38, .43, W], [.38, .62, W], [.38, .63, Q], [.38, .86, Q], [.38, .87, G], [.32, .96, G], [0, .95, G]], Q, { s: 12 });
    m.box(-.05, .955, -.05, .14, .985, .05, { c: rgb(0xe0e6ec) });
    for (const a of [0, Math.PI]) { m.push(0, .5, 0, a); m.tri([-.03, .25, .4], [-.16, -.06, .4], [.03, .0, .4], rgb(0xffe030)); m.tri([.03, -.25, .4], [.16, .06, .4], [-.03, .0, .4], rgb(0xffe030)); m.pop(); }
  };
  make.drum = m => { const a = rgb(0x6f8fa8), b = rgb(0x4a6478); m.lathe([[.45, 0, b], [.45, .28, a], [.48, .3, b], [.45, .33, a], [.45, .62, a], [.48, .65, b], [.45, .68, a], [.45, .96, b]], a, { s: 12, t: T.RUST, us: 2 }); m.lathe([[.45, .95, b], [0, .93, a]], a, { s: 12, t: T.PLATE, us: 1 }); };
  make.tyre = m => { torus(m, 0, .3, 0, .48, .24, rgb(0x4a4550), { s: 12, q: 7, t: T.TYRE, flat: 1.15 }); m.lathe([[.4, .44, rgb(0xff5fa0)], [.2, .5, rgb(0xffe030)], [0, .54, rgb(0xff5fa0)]], rgb(0xff5fa0), { s: 12 }); };
  make.bell = m => {
    m.box(-.62, 0, -.1, -.46, 2.1, .1, { c: rgb(0xa9744a), t: T.PLANK, u: .8 }); m.box(.46, 0, -.1, .62, 2.1, .1, { c: rgb(0xa9744a), t: T.PLANK, u: .8 });
    m.box(-.78, 2.05, -.14, .78, 2.25, .14, { c: rgb(0x8a5a38), t: T.PLANK, u: .8 });
    for (const s of [-1, 1]) m.ball(s * .54, .06, 0, .2, .14, .22, rgb(0x8f8a84));
  };
  make.bellCup = m => { m.lathe([[.34, -.5, rgb(0xd9951f)], [.27, -.38, rgb(0xffc63a)], [.2, -.12, rgb(0xffdc6a)], [.08, 0, rgb(0xffc63a)], [0, .02, rgb(0xffc63a)]], rgb(0xffc63a), { s: 10 }); m.ball(0, -.5, 0, .08, .08, .08, rgb(0x6a4a1a)); };
  make.valveBase = m => {
    const g = rgb(0x4f8a86), d = rgb(0x356462);
    m.cyl(0, 0, 1.15, 0, .62, .62, g, { s: 12, t: T.RUST, lo: d, us: 3 }); m.cyl(0, 0, .22, 0, .84, .84, d, { s: 12, t: T.PLATE, us: 4 }); m.cyl(0, 1.1, 1.3, 0, .8, .8, d, { s: 12, t: T.PLATE, us: 4, tt: T.PLATE });
    m.cyl(0, 1.3, 1.62, 0, .16, .13, rgb(0xc8923f), { s: 8 });
    m.push(0, .6, -.4, 0, -Math.PI / 2); m.cyl(0, 0, 2.6, 0, .52, .52, g, { s: 12, t: T.RUST, us: 3 }); m.cyl(0, .9, 1.1, 0, .66, .66, d, { s: 12, t: T.PLATE, us: 4 }); m.pop();
  };
  make.valveWheel = m => { const r = rgb(0xf0383e); torus(m, 0, 0, 0, .68, .1, r, { s: 16, q: 6 }); for (let i = 0; i < 3; i++) { m.push(0, 0, 0, i * Math.PI / 3); m.box(-.66, -.05, -.06, .66, .05, .06, { c: rgb(0xc8282e), dark: .8 }); m.pop(); } m.ball(0, .02, 0, .17, .14, .17, rgb(0xffd426)); };

  /* ---------- The Baron's crew ---------- */
  make.toadBody = m => {
    const a = 0x8f8a3a; m.ball(0, .36, 0, .46, .33, .44, shade(a, .65, 1.1), { s: 10, r: 7, t: T.FUR });
    m.ball(0, .27, .12, .36, .22, .35, rgb(0xefe0a0), { s: 9, r: 6 });
    m.box(-.3, .3, .38, .3, .335, .475, { c: rgb(0x4a2a24), dark: 1 });
    for (const s of [-1, 1]) { m.ball(s * .21, .62, .2, .14, .15, .13, rgb(0x8f8a3a)); m.ball(s * .21, .65, .27, .105, .11, .09, rgb(0xffe870)); m.box(s * .21 - .07, .64, .345, s * .21 + .07, .675, .37, { c: rgb(0x201020), dark: 1 }); m.ball(s * .4, .1, -.1, .16, .15, .3, rgb(0x7a7630)); m.ball(s * .42, .05, .3, .12, .06, .17, rgb(0x7a7630)); }
    for (const [x, y, z] of [[.3, .55, -.15], [-.32, .5, -.1], [.12, .66, -.2], [-.1, .62, -.28], [.38, .4, .1]]) m.ball(x, y, z, .055, .05, .055, rgb(0xb8b04a), { s: 5, r: 3 });
    /* A sardine tin for a helmet. */
    m.cyl(0, .68, .84, -.05, .28, .25, rgb(0xaab8c4), { s: 9, t: T.PLATE, lo: rgb(0x6a7884), us: 3 }); m.cyl(0, .68, .71, -.05, .35, .35, rgb(0x8a98a4), { s: 9 });
  };
  make.clankBody = m => {
    const g = rgb(0x3d7a52), d = rgb(0x24503a);
    m.quad([-.36, .3, .32], [.36, .3, .32], [.45, 1.05, .42], [-.45, 1.05, .42], g, T.CORRUGATED, 1, 1, [d, d, g, g]); m.quad([.36, .3, -.32], [-.36, .3, -.32], [-.45, 1.05, -.42], [.45, 1.05, -.42], g, T.CORRUGATED, 1, 1, [d, d, g, g]);
    m.quad([.36, .3, .32], [.36, .3, -.32], [.45, 1.05, -.42], [.45, 1.05, .42], g, T.CORRUGATED, 1, 1, [d, d, g, g]); m.quad([-.36, .3, -.32], [-.36, .3, .32], [-.45, 1.05, .42], [-.45, 1.05, -.42], g, T.CORRUGATED, 1, 1, [d, d, g, g]);
    m.box(-.36, .28, -.32, .36, .3, .32, { c: d, under: 1 }); m.box(-.42, 1.02, -.38, .42, 1.06, .38, { c: rgb(0x120c18) });
    for (const s of [-1, 1]) { m.ball(s * .17, 1.1, .36, .1, .1, .07, rgb(0xffe23a)); m.ball(s * .15, 1.09, .42, .035, .05, .03, rgb(0x1a1020), { s: 5, r: 4 }); m.cyl(s * .36, .18, .42, -.34, .12, .12, d, { s: 7 }); }
  };
  make.clankLid = m => {
    m.box(-.5, 0, -.08, .5, .1, .86, { c: rgb(0x2f6446), t: T.PLATE, tt: T.PLATE, under: 1 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cone(m, -.32 + i * .32, .1, .1 + j * .3, .085, .36, rgb(0xe8eef4), { lo: rgb(0x8a929c), s: 5 });
  };
  make.clankLeg = m => { m.cyl(0, -.3, 0, 0, .06, .07, rgb(0x8a929c), { s: 6 }); m.ball(0, -.28, .07, .13, .07, .2, rgb(0xb5502e)); };
  make.magBody = m => {
    m.ball(0, 0, 0, .26, .25, .44, (x, y, z) => z < -.1 && y > -.3 ? rgb(0xf6f6f2) : rgb(0x1c1a2c), { s: 9, r: 7 });
    m.ball(0, .2, .36, .2, .19, .2, rgb(0x1c1a2c), { s: 8, r: 6 }); m.ball(0, .26, .2, .17, .12, .16, rgb(0xf6f6f2));
    m.push(0, .17, .52, 0, Math.PI / 2); cone(m, 0, 0, 0, .075, .34, rgb(0xbcc6d4), { lo: rgb(0x6a7488) }); m.pop();
    for (const s of [-1, 1]) { m.ball(s * .12, .25, .47, .06, .065, .05, rgb(0xff4a2e)); m.ball(s * .12, .255, .51, .024, .03, .02, rgb(0x100810), { s: 5, r: 3 }); }
    m.quad([-.14, .02, -.38], [.14, .02, -.38], [.22, .05, -.85], [-.22, .05, -.85], rgb(0x1c1a2c), 0, 1, 1, [rgb(0xf6f6f2), rgb(0xf6f6f2), rgb(0x1c1a2c), rgb(0x1c1a2c)]);
  };
  make.magWing = m => { const k = rgb(0x26243a), w = rgb(0xf6f6f2); m.quad([0, 0, .2], [.5, .03, .24], [.5, .03, -.18], [0, 0, -.2], w, 0, 1, 1, [k, w, k, k]); m.quad([.5, .03, .24], [1, 0, .05], [.92, 0, -.24], [.5, .03, -.18], k, 0, 1, 1, [w, k, k, k]); };
  make.burr = m => { m.ball(0, 0, 0, .44, .44, .44, (x, y) => mixRgb(rgb(0x6a7a2c), rgb(0xb0b848), y * .5 + .5), { s: 8, r: 6, t: T.BARK }); const r = rng(9); for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 13, a = i * 2.4; m.push(0, 0, 0, a, Math.acos(clamp(y, -1, 1))); cone(m, 0, .36, 0, .085, .34, rgb(0xefd890), { lo: rgb(0x8a7a30), s: 4 }); m.pop(); } };

  /* ---------- Hazards ---------- */
  make.stomper = m => {
    m.box(-.95, 0, -.95, .95, .5, .95, { c: rgb(0xffffff), top: rgb(0x8a8088), t: T.HAZARD, tt: T.PLATE, dark: .75, under: 1 }); m.box(-.8, .5, -.8, .8, 1.1, .8, { c: rgb(0x8c7a90), t: T.PLATE, dark: .7 });
    m.cyl(0, 1.1, 7, 0, .3, .3, rgb(0xd8dce4), { s: 8, cap: false }); m.cyl(0, 1.1, 1.4, 0, .5, .42, rgb(0xc8923f), { s: 8 });
    for (const s of [-1, 1]) for (const e of [-1, 1]) m.ball(s * .8, .25, e * .96, .09, .09, .05, rgb(0xd8dce4), { s: 6, r: 3 });
  };
  make.cart = m => {
    const a = rgb(0xb8643a), d = rgb(0x6a3424);
    for (const s of [-1, 1]) { m.quad(s > 0 ? [-.6, .35, .5] : [.6, .35, -.5], s > 0 ? [.6, .35, .5] : [-.6, .35, -.5], s > 0 ? [.85, 1.05, .68] : [-.85, 1.05, -.68], s > 0 ? [-.85, 1.05, .68] : [.85, 1.05, -.68], a, T.RUST, 1.4, 1, [d, d, a, a]); m.quad([s * .6, .35, s * .5], [s * .6, .35, -s * .5], [s * .85, 1.05, -s * .68], [s * .85, 1.05, s * .68], a, T.RUST, 1, 1, [d, d, a, a]); }
    m.box(-.7, .25, -.55, .7, .37, .55, { c: d, t: T.PLATE });
    m.glow = .7; const r = rng(4); for (let i = 0; i < 11; i++) { const h = rgb(r.pick([0x4fe8d0, 0xff8fd0, 0x8f9cff])); m.push(r.range(-.55, .55), .95, r.range(-.4, .4), r() * 6, r.range(-.5, .5), r.range(-.5, .5)); cone(m, 0, 0, 0, .18, r.range(.3, .5), h, { lo: [h[0] * .5, h[1] * .5, h[2] * .5] }); m.pop(); } m.glow = 0;
  };
  make.wheel = m => { m.push(0, 0, 0, 0, Math.PI / 2); m.cyl(0, -.07, .07, 0, .25, .25, rgb(0x4a4854), { s: 10, top: rgb(0x8a8894), lo: rgb(0x4a4854) }); m.box(-.2, -.075, -.03, .2, .085, .03, { c: rgb(0xc8c6d0) }); m.pop(); };
  make.sparkPost = m => { m.cyl(0, 0, 1.9, 0, .13, .1, rgb(0x6a7488), { s: 7, t: T.PLATE, us: 1 }); m.cyl(0, 0, .25, 0, .3, .22, rgb(0xffffff), { s: 8, t: T.HAZARD, us: 2 }); for (const y of [.7, 1.1, 1.5]) m.lathe([[.1, y], [.22, y + .07], [.1, y + .14]], rgb(0xc8704a), { s: 8 }); m.glow = .8; m.ball(0, 2, 0, .17, .17, .17, rgb(0xa8e8ff)); m.glow = 0; };
  make.bolt = m => { m.quad([0, 0, 0], [1, 0, 0], [1, 1.5, 0], [0, 1.5, 0], rgb(0xbfe8ff), T.BOLT, 1, .98, null, 0, .01); };
  make.raft = m => { m.box(-1, -.28, -1, 1, 0, 1, { c: rgb(0xb07a4c), top: rgb(0xd9a468), t: T.PLANK, tt: T.PLANK, u: 2, under: 1, dark: .5 }); };
  make.metalRaft = m => { m.box(-1, -.28, -1, 1, 0, 1, { c: rgb(0xffffff), top: rgb(0xa8b0c4), t: T.HAZARD, tt: T.PLATE, u: 1, under: 1, dark: .6 }); };
  make.lily = m => { m.lathe([[1, -.16, rgb(0x2f6a38)], [1.03, -.02, rgb(0x5aa84a)]], rgb(0x4a9a48), { s: 12 }); m.quad([-1.05, 0, 1.05], [1.05, 0, 1.05], [1.05, 0, -1.05], [-1.05, 0, -1.05], rgb(0x7cc95a), T.LILY, .98, .98, null, .01, .01); m.ball(.55, .1, -.55, .2, .16, .2, rgb(0xff9fc4), { s: 7, r: 4 }); m.ball(.55, .2, -.55, .09, .1, .09, rgb(0xffe27a), { s: 6, r: 4 }); };
  make.crumble = m => { m.box(-1, -.22, -1, 1, 0, 1, { c: rgb(0x8a6040), top: rgb(0xc08a58), t: T.PLANK, tt: T.PLANK, u: 1.6, under: 1, dark: .5 }); m.tri([-.9, .01, -.3], [.1, .01, .1], [-.2, .01, -.1], rgb(0x2a1a14)); m.tri([.9, .01, .5], [0, .01, 0], [.2, .01, .3], rgb(0x2a1a14)); m.tri([.1, .01, -.9], [.05, .01, -.1], [-.1, .01, -.2], rgb(0x2a1a14)); };

  /* The runaway harvester, "the Gobbler": 8 wide, facing +z. */
  make.gobbler = m => {
    const r = rgb(0xd8402e), d = rgb(0x8a2420), k = rgb(0x3a3440);
    m.box(-3.1, 1.1, -5.2, 3.1, 4.1, -.9, { c: r, top: rgb(0xb83428), t: T.PLATE, tt: T.PLATE, u: 1.5, dark: .6 }); m.box(-3.3, .9, -1.2, 3.3, 1.9, -.5, { c: rgb(0xffffff), t: T.HAZARD, u: 1, dark: .8 });
    m.box(-1.5, 4.1, -3.4, 1.5, 5.9, -1, { c: d, top: d, t: T.PLATE, u: 1.4 }); m.quad([-1.3, 4.35, -.98], [1.3, 4.35, -.98], [1.3, 5.6, -.98], [-1.3, 5.6, -.98], rgb(0x2a3a5a), 0, 1, 1, [rgb(0x2a3a5a), rgb(0x2a3a5a), rgb(0x8fc4e8), rgb(0x8fc4e8)]);
    /* A face: headlight eyes under angry brows and a grille of teeth. */
    m.glow = 1; for (const s of [-1, 1]) m.ball(s * 1.7, 3.1, -.85, .62, .55, .25, rgb(0xfff0a0), { s: 10, r: 6 }); m.glow = 0;
    for (const s of [-1, 1]) { m.ball(s * 1.5, 3, -.6, .2, .24, .1, rgb(0x2a1420)); m.push(s * 1.7, 3.72, -.72, 0, 0, s * .38); m.box(-.85, -.13, -.15, .85, .13, .2, { c: k }); m.pop(); }
    for (let i = 0; i < 9; i++) { const x = -2.4 + i * .6; m.tri([x - .28, 2.35, -.6], [x + .28, 2.35, -.6], [x, 1.75, -.55], rgb(0xf0f0e4)); }
    m.cyl(-2.3, 4, 6.4, -4.2, .22, .22, k, { s: 7 }); m.cyl(2.3, 4, 6.4, -4.2, .22, .22, k, { s: 7 });
    for (const s of [-1, 1]) { m.push(s * 3.4, 1.35, -2.6, 0, 0, Math.PI / 2); m.cyl(0, -.5, .5, 0, 1.35, 1.35, k, { s: 12, t: T.TYRE, us: 5, top: rgb(0xe0b030), lo: k }); m.pop(); m.box(s * 4.2 - .25, .1, -1.3, s * 4.2 + .25, 1.7, 1.2, { c: r, t: T.PLATE, dark: .6 }); }
  };
  make.reel = m => { for (let i = 0; i < 6; i++) { m.push(0, 0, 0, 0, i / 6 * TAU); m.box(-3.95, .72, -.09, 3.95, .86, .09, { c: rgb(0xe0b030), dark: .7, seg: 9 }); for (let k = 0; k < 14; k++) m.tri([-3.8 + k * .58, .84, 0], [-3.55 + k * .58, .84, 0], [-3.67 + k * .58, 1.18, .05], rgb(0xe8eef4)); for (const s of [-3.9, 0, 3.9]) m.box(s - .05, 0, -.05, s + .05, .8, .05, { c: rgb(0x8a5a20) }); m.pop(); } m.push(0, 0, 0, 0, 0, Math.PI / 2); m.cyl(0, -4, 4, 0, .16, .16, rgb(0x6a6470), { s: 7 }); m.pop(); };

  /* ---------- Baron Binsworth Beakley ---------- */
  make.baronMech = m => {
    const g = rgb(0x7a4a8a), d = rgb(0x452a58);
    m.quad([-1, .7, .85], [1, .7, .85], [1.3, 2.5, 1.1], [-1.3, 2.5, 1.1], g, T.CORRUGATED, 2, 1.5, [d, d, g, g]); m.quad([1, .7, -.85], [-1, .7, -.85], [-1.3, 2.5, -1.1], [1.3, 2.5, -1.1], g, T.CORRUGATED, 2, 1.5, [d, d, g, g]);
    m.quad([1, .7, .85], [1, .7, -.85], [1.3, 2.5, -1.1], [1.3, 2.5, 1.1], g, T.CORRUGATED, 2, 1.5, [d, d, g, g]); m.quad([-1, .7, -.85], [-1, .7, .85], [-1.3, 2.5, 1.1], [-1.3, 2.5, -1.1], g, T.CORRUGATED, 2, 1.5, [d, d, g, g]);
    m.box(-1.4, 2.4, -1.2, 1.4, 2.65, 1.2, { c: rgb(0xffffff), t: T.HAZARD, tt: T.JUNK, u: 1, dark: .8 }); m.box(-1, .62, -.85, 1, .72, .85, { c: d, under: 1 });
    m.glow = .8; m.ball(0, 1.6, .98, .38, .38, .16, rgb(0x8aff5a), { s: 10, r: 6 }); m.glow = 0; torus(m, 0, 0, 0, 0, 0, d, { s: 3, q: 3 });
    m.push(0, 1.6, 1, 0, Math.PI / 2); torus(m, 0, 0, 0, .42, .08, rgb(0xc8923f), { s: 12, q: 5 }); m.pop();
    for (const s of [-1, 1]) { m.push(s * 1.05, .45, .2, 0, 0, Math.PI / 2); m.cyl(0, -.2, .2, 0, .5, .5, rgb(0x3a3440), { s: 10, t: T.TYRE, us: 4, top: rgb(0xc8923f) }); m.pop(); m.ball(s * 1.35, 2, 0, .32, .32, .32, rgb(0xc8923f)); }
  };
  make.baronArm = m => { m.cyl(0, -1.2, 0, 0, .13, .17, rgb(0x9aa4b4), { s: 7 }); m.ball(0, -1.2, 0, .24, .24, .24, rgb(0xc8923f)); for (const a of [0, 2.1, 4.2]) { m.push(0, -1.3, 0, a, .5); m.box(-.09, -.55, -.05, .09, 0, .07, { c: rgb(0xe0b030), dark: .6 }); m.pop(); } };
  make.baronBody = m => {
    const w = 0xf4f0ea; m.ball(0, .3, 0, .52, .55, .5, shade(w, .7, 1.02), { s: 10, r: 7, t: T.FUR }); m.ball(0, .35, .22, .36, .42, .34, rgb(0xffffff));
    m.cyl(0, .6, 1.15, .1, .17, .14, rgb(0x2a2430), { s: 8 });
    m.push(0, .78, .22); m.tri([0, 0, .06], [-.28, .13, .02], [-.28, -.13, .02], rgb(0xe83a5a)); m.tri([0, 0, .06], [.28, -.13, .02], [.28, .13, .02], rgb(0xe83a5a)); m.ball(0, 0, .05, .07, .07, .05, rgb(0xff7a90)); m.pop();
  };
  make.baronHead = m => {
    const k = rgb(0x2a2430); m.ball(0, .12, .04, .26, .25, .27, k, { s: 9, r: 7 });
    /* Long down-curved beak. */
    let px = .22, py = .08, pr = .09; for (let i = 0; i < 6; i++) { const a = .1 + i * .2, nx = px + Math.cos(a) * .2, ny = py - Math.sin(a) * .2, nr = pr * .84; const A = i / 6; m.quad([-pr, py, px], [pr, py, px], [nr, ny, nx], [-nr, ny, nx], mixRgb(rgb(0x4a4050), rgb(0x8a6a5a), A)); m.quad([-pr, py - pr, px], [pr, py - pr, px], [nr, ny - nr, nx], [-nr, ny - nr, nx], k); for (const s of [-1, 1]) m.quad([s * pr, py - pr, px], [s * pr, py, px], [s * nr, ny, nx], [s * nr, ny - nr, nx], rgb(0x3a3040)); px = nx; py = ny; pr = nr; }
    for (const s of [-1, 1]) { m.ball(s * .13, .2, .21, .085, .1, .07, rgb(0xfff6d0)); m.ball(s * .125, .19, .268, .03, .04, .025, rgb(0xc02030), { s: 5, r: 4 }); m.push(s * .14, .32, .22, 0, 0, s * .45); m.box(-.11, -.02, -.02, .11, .03, .06, { c: rgb(0xf4f0ea), dark: 1 }); m.pop(); }
    m.push(.13, .2, .27, 0, Math.PI / 2); torus(m, 0, 0, 0, .12, .018, rgb(0xffd426), { s: 12, q: 4 }); m.pop();
    /* Top hat, with a bottle top for a badge. */
    m.cyl(0, .33, .37, 0, .42, .42, rgb(0x3a2050), { s: 12, top: rgb(0x4a2a64) }); m.cyl(0, .37, .95, 0, .26, .31, rgb(0x3a2050), { s: 12, t: T.CLOTH, us: 3, top: rgb(0x4a2a64) }); m.cyl(0, .38, .5, 0, .275, .28, rgb(0xe83a5a), { s: 12, cap: false });
    m.push(0, .44, .28, 0, Math.PI / 2); m.cyl(0, 0, .04, 0, .09, .09, rgb(0xffd426), { s: 8 }); m.pop();
  };
  make.junkBall = m => { m.ball(0, 0, 0, .5, .5, .5, rgb(0xffffff), { s: 7, r: 5, t: T.JUNK, us: 3, vs: 2 }); for (let i = 0; i < 7; i++) { m.push(0, 0, 0, i * 2.2, i * 1.3); m.box(-.09, .35, -.09, .09, .66, .09, { c: rgb([0xb56a3c, 0x8fa3ad, 0xc9b27a][i % 3]), t: T.RUST }); m.pop(); } };
  make.ring = m => { const n = 28; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, P = (q, r, y) => [Math.sin(q) * r, y, Math.cos(q) * r]; m.quad(P(a, 1, 0), P(b, 1, 0), P(b, .97, .5), P(a, .97, .5), rgb(0xffb060), 0, 1, 1, [rgb(0xffe0a0), rgb(0xffe0a0), rgb(0x803010), rgb(0x803010)]); m.quad(P(a, 1, 0), P(b, 1, 0), P(b, .88, .02), P(a, .88, .02), rgb(0xffb060)); } };

  /* ---------- Drawing jointed characters ---------- */
  const J = (root, x, y, z, ry, rx, rz, s) => M4.mul(root, M4.trs(x, y, z, ry, rx, rz, s));
  const REST = { y: 0, lean: 0, roll: 0, twist: 0, hx: 0, hy: 0, hz: 0, jaw: .1, alx: 0, alz: .25, arx: 0, arz: .25, ll: 0, lr: 0, lly: 0, lry: 0, tx: .12, ty: 0, sx: 1, sy: 1 };
  /** Draws Gus. p is a pose (see REST), root a matrix at his feet. */
  function gus(root, p, t, tint, emis) {
    const q = M4.mul(root, M4.trs(0, p.y, 0, p.twist, p.lean, p.roll, p.sx, p.sy, p.sx)), D = (n, m) => R.draw(get(n), m, tint, emis);
    const body = J(q, 0, .42, 0); D('gusBody', body);
    const head = J(body, 0, .44, .02, p.hy, p.hx, p.hz); D('gusHead', head); D('gusJaw', J(head, 0, .05, .24, 0, p.jaw));
    D('gusArm', J(body, -.24, .36, 0, 0, p.alx, -p.alz)); D('gusArm', J(body, .24, .36, 0, 0, p.arx, p.arz));
    const leg = View.boots || 'gusLeg'; D(leg, J(q, -.15, .44 + p.lly, 0, 0, p.ll, 0)); D(leg, J(q, .15, .44 + p.lry, 0, 0, p.lr, 0));
    D('gusTail', J(body, 0, .04, -.22, p.ty, p.tx)); D('gusScarf', J(body, .05, .45, -.17, Math.sin(t * 7) * .12, .5 + Math.sin(t * 9) * .18 - p.lean));
  }
  return { get, gus, J, REST, torus, cone, names: make };
})();

/* Scenery that is baked into a level. Every function takes the builder, a spot, and a random generator. */
const Decor = {
  gum(m, x, y, z, r, o = {}) {
    const h = o.h || r.range(5, 8.5), lean = r.range(-.12, .12), w = h * .045, leaf = rgb(o.leaf || 0x7ba05a), low = rgb(o.low || 0x3f6a44);
    m.push(x, y, z, r() * TAU, lean * .6, lean);
    m.lathe([[w * 1.9, -.4, rgb(0xb8a894)], [w * 1.2, .5, rgb(0xe8dccc)], [w, h * .5, rgb(0xfff4e6)], [w * .55, h * .85, rgb(0xd8c8b4)]], rgb(0xfff4e6), { s: 6, t: T.PAPERBARK, us: 2, vs: 3 });
    for (let i = 0; i < 3; i++) { m.push(0, h * (.5 + i * .11), 0, i * 2.1 + r(), 0, .85); m.cyl(0, 0, h * .3, 0, w * .5, w * .25, rgb(0xe8dccc), { s: 4, cap: false }); m.pop(); }
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + r(), d = i ? h * r.range(.14, .28) : 0, yy = h * r.range(.72, 1.02), s = h * r.range(.26, .38), k = r.range(.85, 1.1), cc = [leaf[0] * k, leaf[1] * k, leaf[2] * k]; for (const q of [0, 1.05, 2.1]) m.card(Math.sin(a) * d, yy - s * .5, Math.cos(a) * d, s, s * .85, cc, T.LEAF, q + a, low); }
    m.pop();
  },
  fern(m, x, y, z, r, col = 0x6fb04a) { const s = r.range(.9, 1.7), k = rgb(col, r.range(.85, 1.1)), a = r() * 3; for (const q of [0, 1.05, 2.1]) m.card(x, y - .05, z, s * 1.5, s, k, T.FROND, a + q); },
  reeds(m, x, y, z, r, col = 0xa8b85a) { const s = r.range(1.1, 2.1), k = rgb(col, r.range(.85, 1.15)), a = r() * 3; for (const q of [0, 1.57]) m.card(x, y - .05, z, s, s * 1.15, k, T.REED, a + q); },
  tuft(m, x, y, z, r, col = 0x9cc056) { const s = r.range(.5, .95), a = r() * 3; for (const q of [0, 1.57]) m.card(x, y - .03, z, s * 1.2, s, rgb(col, r.range(.85, 1.15)), T.TUFT, a + q); },
  flowers(m, x, y, z, r) { const s = r.range(.6, .95), a = r() * 3; for (const q of [0, 1.57]) m.card(x, y - .03, z, s, s, [1, 1, 1], T.FLOWER, a + q, [.7, .7, .7]); },
  wheat(m, x, y, z, r) { const s = r.range(1.5, 2.1); m.card(x, y - .1, z, s * 1.4, s, [1, .95, .8], T.WHEAT, r() * 3, [.6, .5, .35]); },
  rock(m, x, y, z, r, col = 0xa89c8c, s = r.range(.4, 1.2)) { const k = rgb(col), o = r() * 9; m.push(x, y, z, r() * TAU); m.ball(0, s * .25, 0, s, s * .75, s * .85, (a, b, c) => { const q = .8 + .25 * b + .12 * Math.sin(a * 7 + o) * Math.cos(c * 6); return [k[0] * q, k[1] * q, k[2] * q]; }, { s: 6, r: 4, t: T.ROCK, us: 2, vs: 1 }); m.pop(); },
  crystal(m, x, y, z, r, col, s = r.range(.5, 1.5)) { const k = rgb(col); m.glow = .95; for (let i = 0; i < 4; i++) { const h = s * r.range(.7, 1.5), w = s * .2; m.push(x + r.range(-.3, .3) * s, y - .1, z + r.range(-.3, .3) * s, r() * 6, r.range(-.55, .55), r.range(-.55, .55)); m.lathe([[w, 0, rgb(col, .35)], [w * 1.15, h * .7, k], [0, h, [1, 1, 1]]], k, { s: 5 }); m.pop(); } m.glow = 0; },
  lantern(m, x, y, z) { m.box(x - .08, y, z - .08, x + .08, y + 2.5, z + .08, { c: rgb(0x8a6040), t: T.PLANK }); m.box(x - .08, y + 2.35, z - .08, x + .55, y + 2.5, z + .08, { c: rgb(0x8a6040), t: T.PLANK }); m.glow = 1; m.ball(x + .45, y + 2, z, .17, .22, .17, rgb(0xffd88a), { s: 7, r: 5 }); m.glow = 0; m.cyl(x + .45, y + 2.18, y + 2.34, z, .2, .06, rgb(0x5a4a3a), { s: 7 }); },
  arch(m, y, z, w, h) { const c0 = { c: rgb(0xa07048), t: T.PLANK, u: 1.2, dark: .6 }; m.box(-w - .2, y, z - .2, -w + .2, y + h, z + .2, c0); m.box(w - .2, y, z - .2, w + .2, y + h, z + .2, c0); m.box(-w - .5, y + h, z - .25, w + .5, y + h + .45, z + .25, Object.assign({ under: 1 }, c0)); for (const s of [-1, 1]) { m.push(s * (w - .55), y + h - .5, z, 0, 0, s * .78); m.box(-.12, -.7, -.12, .12, .7, .12, c0); m.pop(); } },
  rails(m, z0, z1, x, y) { for (const s of [-.45, .45]) m.box(x + s - .05, y, z0, x + s + .05, y + .1, z1, { c: rgb(0xb0a8b8), t: 0 }); for (let z = z0 + .3; z < z1; z += .9) m.box(x - .75, y, z - .12, x + .75, y + .05, z + .12, { c: rgb(0x7a5238), t: T.PLANK }); },
  bale(m, x, y, z, r) { m.push(x, y, z, r() * TAU); m.push(0, .75, 0, 0, 0, Math.PI / 2); m.cyl(0, -.7, .7, 0, .75, .75, rgb(0xe8c060), { s: 10, t: T.WHEAT, us: 3, vs: .6, lo: rgb(0xc89a40), top: rgb(0xf4d888), tt: T.DIRT }); m.pop(); m.pop(); },
  scarecrow(m, x, y, z, r) { m.push(x, y, z, r.range(-.4, .4)); m.box(-.07, 0, -.07, .07, 2, .07, { c: rgb(0x8a6040), t: T.PLANK }); m.box(-.9, 1.4, -.06, .9, 1.52, .06, { c: rgb(0x8a6040), t: T.PLANK }); m.box(-.35, .8, -.18, .35, 1.55, .18, { c: rgb(0x4a7ab8), t: T.CLOTH }); m.ball(0, 1.85, 0, .26, .28, .26, rgb(0xe8c88a), { t: T.CLOTH }); m.cyl(0, 2, 2.05, 0, .48, .48, rgb(0xc89a40), { s: 9 }); m.cyl(0, 2.05, 2.35, 0, .26, .2, rgb(0xd8aa50), { s: 9 }); m.pop(); },
  fence(m, z0, z1, x, y, col = 0xc8b090) { for (let z = z0; z <= z1; z += 2) m.box(x - .09, y - .3, z - .09, x + .09, y + 1.15, z + .09, { c: rgb(col), t: T.PLANK }); for (const h of [.5, .95]) m.box(x - .05, y + h, z0, x + .05, y + h + .14, z1, { c: rgb(col), t: T.PLANK }); },
  sign(m, x, y, z, ry = 0) { m.push(x, y, z, ry); m.box(-.07, 0, -.07, .07, 1.3, .07, { c: rgb(0x8a6040), t: T.PLANK }); m.box(-.6, .9, .02, .6, 1.6, .12, { c: rgb(0xd8a868), t: T.PLANK, u: 2 }); m.quad([-.5, .95, .13], [.5, .95, .13], [.5, 1.55, .13], [-.5, 1.55, .13], rgb(0xe8c088), T.ARROW, .98, .98, null, .01, .01); m.pop(); },
  junk(m, x, y, z, r, s = r.range(1.5, 3.5)) { m.push(x, y, z, r() * TAU); m.ball(0, 0, 0, s, s * r.range(.6, 1), s, [1, 1, 1], { s: 8, r: 5, t: T.JUNK, us: 4, vs: 3, to: .55 }); for (let i = 0; i < 4; i++) { m.push(r.range(-s, s) * .6, s * r.range(.3, .7), r.range(-s, s) * .6, r() * 6, r.range(-.9, .9), r.range(-.9, .9)); const k = r() * 4 | 0; if (k === 0) m.box(-.5, -.3, -.3, .5, .3, .3, { c: rgb(0xc8d0d8), t: T.PLATE }); else if (k === 1) Models.torus(m, 0, 0, 0, .5, .2, rgb(0x4a4550), { t: T.TYRE, s: 9 }); else if (k === 2) m.cyl(0, -.6, .6, 0, .35, .35, rgb(0xc86a3a), { s: 8, t: T.RUST }); else m.box(-.07, -1.2, -.07, .07, 1.2, .07, { c: rgb(0xb0a8a0), t: T.RUST }); m.pop(); } m.pop(); },
  wreck(m, x, y, z, r) { const k = rgb(r.pick([0x5a9ac0, 0xc86a5a, 0xd8b04a, 0x7aa86a])); m.push(x, y, z, r() * TAU, 0, r.range(-.12, .12)); m.box(-1, .3, -2.1, 1, 1, 2.1, { c: k, t: T.RUST, dark: .55 }); m.box(-.85, 1, -1.1, .85, 1.7, .9, { c: k, t: T.RUST }); m.box(-.87, 1.1, -.9, .87, 1.55, .7, { c: rgb(0x2a2a3a) }); for (const a of [-1, 1]) for (const b of [-1.3, 1.3]) { m.push(a, .35, b, 0, 0, Math.PI / 2); m.cyl(0, -.16, .16, 0, .38, .38, rgb(0x3a3640), { s: 8 }); m.pop(); } m.pop(); },
  pylon(m, x, y, z, h) { const c0 = { c: rgb(0x8a94b0), t: T.PLATE, dark: .6 }; for (const a of [-1, 1]) for (const b of [-1, 1]) { m.push(x + a * .8, y, z + b * .8, 0, -b * .07, a * .07); m.box(-.1, 0, -.1, .1, h, .1, c0); m.pop(); } for (let i = 1; i < 5; i++) { const w = .85 - i * .1; m.box(x - w, y + h * i / 5, z - w, x + w, y + h * i / 5 + .12, z + w, c0); } for (const k of [.8, .95]) m.box(x - 2, y + h * k, z - .1, x + 2, y + h * k + .15, z + .1, c0); },
  tank(m, x, y, z, r) { const s = r.range(1.2, 2.1); m.cyl(x, y, y + s * 2.4, z, s, s, rgb(r.pick([0x8a94b0, 0x6a7a9a, 0xa07a8a])), { s: 12, t: T.CORRUGATED, us: 8, vs: 2, lo: rgb(0x3a4060) }); m.cyl(x, y + s * 2.4, y + s * 2.9, z, s * 1.05, .1, rgb(0x7a84a0), { s: 12, t: T.PLATE, us: 6, cap: false }); },
  windmill(m, x, y, z, r) { this.pylon(m, x, y, z, 6); m.push(x, y + 6.3, z + .3, 0, 0, r() * 2); for (let i = 0; i < 10; i++) { m.push(0, 0, 0, 0, 0, i / 10 * TAU); m.quad([-.1, .3, 0], [.1, .3, 0], [.34, 1.7, .1], [-.3, 1.7, -.05], rgb(0xc8d0e0), T.PLATE, .5, .9); m.pop(); } m.ball(0, 0, 0, .25, .25, .25, rgb(0xc86a5a)); m.pop(); },
};
