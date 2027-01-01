'use strict';
/* World three, the Baron's own ground: his drains, his factory, his tip, his airships and his throne.
   The running order of all fifteen levels is at the end. */

Object.assign(STYLE, {
  tip: { top: 0xbcb298, side: 0xffffff, tt: 2, t: 29, u: 2, lip: 0x8f8a72 },
  throne: { top: 0x8a6ab0, side: 0x5a3f80, tt: 8, t: 10, u: 2, lip: 0xffc928 },
});
Object.assign(LOOKS, {
  drains: { back: 'drains', sky: [.56, .66, .68], gnd: [.3, .34, .36], sun: [.32, .32, .26], dir: [-.3, .85, .4], glow: [1.15, .9, .5], fog: [.07, .14, .15], near: 15, far: 62, gloop: [.66, 1.25, .2], clean: [.3, .85, 1.05] },
  works: { back: 'works', sky: [.66, .54, .56], gnd: [.48, .3, .24], sun: [.62, .42, .26], dir: [-.5, .7, .35], glow: [1.2, .7, .35], fog: [.36, .18, .2], near: 20, far: 78, gloop: [.6, 1.15, .2], clean: [.35, .8, 1] },
  tip: { back: 'tip', sky: [.74, .7, .78], gnd: [.46, .4, .46], sun: [.64, .5, .44], dir: [.45, .7, .4], fog: [.93, .76, .74], near: 26, far: 90, gloop: [.6, 1.05, .2], clean: [.4, .82, 1] },
  sky: { back: 'sky', sky: [.78, .84, .94], gnd: [.56, .58, .7], sun: [.62, .54, .36], dir: [-.45, .8, .4], fog: [.74, .88, .98], near: 34, far: 112, gloop: [.6, 1.1, .2], clean: [.4, .8, 1] },
  throne: { back: 'throne', sky: [.6, .52, .78], gnd: [.38, .26, .46], sun: [.6, .44, .6], dir: [-.4, .7, .5], glow: [.8, 1.1, .6], fog: [.26, .13, .34], near: 24, far: 84, gloop: [.6, 1.2, .2], clean: [.4, .85, 1.05] },
});
/** A row of steam vents right across the path. */
const ventRow = (b, s, y, phase, xs = [-2.4, -.8, .8, 2.4], per) => { for (const x of xs) b.at('jet', s, x, y, { phase, per }); };
/** Rails across the path, for a cart. */
const crossing = (b, s, hx, y, o) => { const m = b.mb(s); m.push(0, y, -s, Math.PI / 2); Decor.rails(m, -11, 11, 0, .01); m.pop(); for (const e of [-1, 1]) m.box(Math.min(e * hx, e * 11), y - .4, -s - .9, Math.max(e * hx, e * 11), y, -s + .9, { c: rgb(0x6a5a58), t: T.PLATE, u: 1.5 }); b.at('cart', s, 0, y, o); };

/* ------------------------------------------------ 11. Drainpipe Dash */
function drains() {
  const b = new Builder({ len: 264, seed: 113, look: LOOKS.drains, gloop: -1.5, tune: 'drains', turns: [[0, 0], [40, 0], [84, -28], [146, -28], [196, 20], [264, 20]], hills: [[0, 9], [30, 8], [84, 5], [146, 5], [200, 1], [264, 0]] });
  for (const s of [3, 18, 33, 62, 76]) b.lamp(s, s & 1 ? -3 : 2.1, 0, 8, .8); for (const s of [45, 54]) b.lamp(s, -4.4, 1, 8, .7);
  for (const [s, y] of [[88, 0], [106, .8], [122, 3.2], [140, 1.6]]) b.lamp(s, -2.6, y, 8, .75); for (const [s, y] of [[154, 1.6], [170, 1.6], [190, .6], [208, 4.4], [236, .4], [250, .4]]) b.lamp(s, s % 4 ? -3 : 2.1, y, 8, .8);
  const C = { w: 5.7, h: 7.6, col: 0xa8745c, tile: T.BRICK };
  b.tunnel(-20, 82.5, C); b.tunnel(82.5, 147.5, Object.assign({}, C, { w: 6.6, h: 9.5, open: true })); b.tunnel(147.5, 290, Object.assign({}, C, { w: 5.9, h: 8.6 }));
  for (const l of b.lamps) Decor.wallLamp(b.mb(l.s), l.x - .45, l.y - 2, -l.s);
  for (let i = 0; i < 44; i++) { const s = b.r.range(-8, 262), open = s > 80 && s < 149, side = open || b.r() < .5 ? -1 : 1; Decor.pipe(b.mb(s), side * (open ? 5.6 : 4.7), b.r.range(-.6, 3.6), -s, b.r, side); }
  const edge = (s0, s1, x, y = 0) => { b.trim(s0, s1, [-x, x], .5, (m, a, y2, z, r) => Decor.tuft(m, a, y2, z, r, 0x6f9a5a), y); b.trim(s0, s1, [-x, x], .2, (m, a, y2, z, r) => Decor.fungus(m, a, y2, z, r, r.range(.25, .45)), y); };
  b.wall(-9, 41, -3.6, 3.6).wall(57, 82, -3.4, 3.4).wall(150, 177, -3.4, 3.4).wall(230, 300, -3.4, 3.4);

  b.ground(-16, 24, -3, 3, 0, 'brick'); edge(-8, 24, 2.8); b.opals(6, 12, 4, 0); b.pots('clay', [[9, -2.2], [9, 2.2]]); b.hint(6, 'steam', 4); b.at('jet', 14, 0); ventRow(b, 19, 0, 1.2); b.pots('clay', [[22, -2], [22, 2]]); b.arc(23.6, 27.4, 3);
  b.ground(27, 41, -2.5, 2.5, 0, 'brick'); edge(27, 41, 2.3); b.stack(30, -1.9, 0, ['clay', 'clay']); b.at('jet', 32.5, 0, 0, { phase: .8 }); b.at('spitter', 37.5, 0, 0, { skin: 'weed' }); b.pots('clay', [[39.6, -1.8], [39.6, 1.8]]); b.opals(28.5, 35, 4, 0);
  for (const [s, x] of [[43.8, -.9], [47.5, .9], [51.2, -.8], [54.7, .3]]) { b.at('plat', s, x, -.3, { hs: 1.25, hx: 1.25, phase: s }); b.at('opal', s, x, .35); }
  b.ground(56.8, 82.5, -3, 3, 0, 'brick'); edge(57, 82, 2.8); b.at('spitter', 62, 1.9, 0, { per: 2.8, skin: 'weed' }); b.at('bell', 65.5); b.at('burr', 79, 0, 0, { bowl: 1, skin: 'barrel' }).at('burr', 82, 1.6, 0, { bowl: 1, skin: 'barrel' }).at('burr', 81, -1.6, 0, { bowl: 1, skin: 'barrel' }); b.hint(64, 'barrel'); b.pots('clay', [[69, -2.2], [70.1, -2.2], [74, 2.2]]); b.stack(77, -2.2, 0, ['clay', 'bubble']); b.opals(67, 80, 6, s => Math.sin(s * .5) * 1.3);
  /* Side-on past the open pipes. */
  b.view(79, 0).view(91, 90, 9.8, 2.9, 1.6);
  b.ground(82.5, 92.4, -1.7, 1.7, 0, 'brick'); b.at('jet', 86.4, 0, 0, { phase: .4 }).at('jet', 89.8, 0, 0, { phase: 1.7 }); b.opals(84, 88, 3, 0);
  b.ground(94.8, 97.2, -1.3, 1.3, 1, 'brick').ground(99.8, 102.2, -1.3, 1.3, 2, 'brick'); b.at('opal', 96, 0, 1.5).at('opal', 101, 0, 2.5);
  b.ground(104.6, 114.2, -1.6, 1.6, .8, 'brick'); b.at('clank', 108, 0, .8, { axis: 's', d: 1.8 }); b.at('jet', 112.4, 0, .8); b.pots('clay', [[110.6, 0, .8]]);
  b.at('plat', 116.8, 0, 0, { to: [116.8, 0, 3.4], per: 4, hs: 1.3, hx: 1.3, model: 'metalRaft' }); b.opals(116.8, 116.8, 1, 0, 2.4).opals(116.8, 116.8, 1, 0, 4);
  b.ground(119.4, 128.6, -1.6, 1.6, 3.2, 'brick'); b.pots('clay', [[121.6, 0, 3.2], [122.7, 0, 3.2]]); b.at('spitter', 126.6, 0, 3.2, { per: 2.6, skin: 'weed' });
  for (const s of [130.5, 133.3, 136.1]) { b.at('crumble', s, 0, 3, { hs: 1, hx: 1.2 }); b.at('opal', s, 0, 3.55); }
  b.ground(138.2, 150, -1.8, 1.8, 1.6, 'brick'); b.at('toad', 142, 0, 1.6, { axis: 's', d: 1.8 }); b.at('jet', 146.4, 0, 1.6, { phase: 1 }); b.view(143, 90, 9.8, 2.9, 1.6).view(155, 0, 7.4, 4.1, 2.6);
  b.ground(150, 177, -3, 3, 1.6, 'brick'); edge(151, 176, 2.8, 1.6); b.at('bell', 153, 0, 1.6); ventRow(b, 158.5, 1.6, 0); ventRow(b, 162.5, 1.6, 1.3); ventRow(b, 166.5, 1.6, 0); b.opals(156.5, 156.5, 1, 0, 2.05).opals(160.5, 160.5, 1, 0, 2.05).opals(164.5, 164.5, 1, 0, 2.05); b.pots('clay', [[160.5, -2.2, 1.6], [160.5, 2.2, 1.6], [164.5, -2.2, 1.6], [164.5, 2.2, 1.6]]); b.at('spitter', 172, -1.5, 1.6, { skin: 'weed' }); b.stack(175, 2, 1.6, ['clay', 'clay']);
  b.at('plat', 180.2, -2, 1.3, { to: [180.2, 2, 1.3], per: 3.6, hs: 1.5, hx: 1.3 }).at('plat', 184.2, 2, 1, { to: [184.2, -2, 1], per: 3.6, hs: 1.5, hx: 1.3 }); b.at('opal', 180.2, 0, 1.9).at('opal', 184.2, 0, 1.6);
  b.ground(187.2, 203.4, -2.6, 2.6, .6, 'brick'); edge(188, 202, 2.4, .6); b.at('clank', 192, 0, .6, { d: 1.7 }); b.pots('clay', [[196, -2, .6], [196, 2, .6]]); b.hint(194, 'updraft', 4); b.at('fan', 200.6, 0, .6, { up: 5.4 }); b.opals(200.6, 200.6, 1, 0, 2.6).opals(200.6, 200.6, 1, 0, 4.2).opals(200.6, 200.6, 1, 0, 5.8);
  b.ground(203.4, 216, -2.5, 2.5, 4.6, 'brick', 7); edge(204, 215, 2.3, 4.6); b.at('bell', 206, 0, 4.6); b.at('toad', 210.5, 0, 4.6, { d: 1.7 }); b.pots('clay', [[213.6, -1.9, 4.6]]); b.at('pot', 213.6, 1.9, 4.6, { kind: 'boot' });
  b.ground(218.6, 222.2, -1.7, 1.7, 3.2, 'brick').ground(224.8, 228.4, -1.7, 1.7, 1.8, 'brick'); b.at('opal', 220.4, 0, 3.7).at('opal', 226.6, 0, 2.3);
  b.ground(230.8, 290, -3, 3, .4, 'brick'); edge(232, 262, 2.8, .4); b.at('spitter', 238, -1.6, .4, { skin: 'weed' }).at('spitter', 245, 1.6, .4, { phase: 1.1, skin: 'weed' }); ventRow(b, 241.5, .4, .6); b.pots('clay', [[235, -2.1, .4], [235, 2.1, .4], [243.4, -2.1, .4], [248, -2.1, .4], [248, 0, .4]]); b.opals(232.5, 249, 6, 0, .85); b.at('valve', 254, 0, .4);
  b.route = [[0, 0], [41, 0], [43.8, -.9], [47.5, .9], [51.2, -.8], [54.7, .3], [58, 0], [264, 0]];
  return b.build();
}

/* ------------------------------------------------ 12. Clatter Works */
function works() {
  const b = new Builder({ len: 262, seed: 127, look: LOOKS.works, gloop: -2.2, tune: 'works', turns: [[0, 0], [50, 0], [92, 26], [150, 26], [204, -20], [262, -20]], hills: [[0, 0], [60, 1], [120, 2], [180, 3.5], [262, 4]] }); b.wide = 46;
  for (const [s, y] of [[2, 0], [30, 0], [49, 0], [80, 0], [103, 0], [130, 2.4], [148, 2.4], [172, 1.4], [203, 1.4], [233, 1], [250, 1]]) { b.lamp(s, -2.9, y, 8, .7); Decor.wallLamp(b.mb(s), -2.9, y, -s); }
  for (let i = 0; i < 46; i++) { const s = b.r.range(-6, 262), side = s > 82 && s < 150 ? -1 : b.r() < .5 ? -1 : 1, x = side * b.r.range(8.5, 24), k = b.r(), m = b.mb(s); if (k < .3) Decor.chimney(m, x, -3, -s, b.r); else if (k < .6) Decor.boiler(m, x, -2.4, -s, b.r); else if (k < .85) Decor.gear(m, side * b.r.range(7, 12), b.r.range(-.5, 3.5), -s, b.r, side); else Decor.pylon(m, x, -2.5, -s, b.r.range(8, 13)); }
  const press = (s, x, y, o) => { b.at('stomper', s, x, y, o); for (const e of [-1, 1]) { const m = b.mb(s), q = e * 2.9; m.box(q - .28, y - 7, -s - .35, q + .28, y + 8, -s + .35, { c: rgb(0x8a5a48), t: T.RUST, u: 1.5 }); } b.mb(s).box(-3.2, y + 7, -s - .5, 3.2, y + 7.8, -s + .5, { c: rgb(0xffffff), t: T.HAZARD, u: 1, under: 1 }); };
  b.wall(69, 84, -3.5, 3.5);

  b.ground(-16, 16, -2.8, 2.8, 0, 'steel'); b.opals(6, 12, 4, 0); b.pots('clay', [[8, -2], [8, 2]]); b.at('toad', 12.5, 0, 0, { d: 1.6 }); b.hint(11, 'belt', 4);
  b.belt(16, 27, 3.4, 0, 0, 2.2); b.opals(18, 25, 4, 0);
  b.ground(27, 34, -2.5, 2.5, 0, 'steel'); b.at('clank', 30.5, 0, 0, { d: 1.6 }); b.pots('clay', [[28.4, -1.9], [32.8, 1.9]]);
  b.belt(34, 47, -4, 0, 0, 2); b.at('spark', 41, 0, 0, { d: 2.2 }); b.opals(36, 45, 4, 0);
  b.ground(47, 53, -2.5, 2.5, 0, 'steel'); b.at('bell', 49.5); b.stack(51.4, 1.9, 0, ['clay', 'bubble']);
  b.belt(53, 66, 3.4, 0, 0, 1.9); press(57.5, 0, 0, {}); press(62, 0, 0, { phase: 1.35 }); b.opals(55, 65, 5, 0); b.arc(65.6, 69.4, 3);
  b.ground(69, 84, -3, 3, 0, 'steel'); crossing(b, 73.5, 3, 0, { per: 3.2, phase: .4 }); crossing(b, 78.5, 3, 0, { per: 3.2, phase: 1.9, rev: 1 }); b.pots('clay', [[76, -2], [76, 0], [76, 2]]); b.at('bell', 81.8); b.opals(71, 80, 4, 0);
  /* Side-on through the machine hall. */
  b.view(80, 0).view(92, 90, 9.8, 2.9, 1.6);
  b.ground(84, 90, -1.6, 1.6, 0, 'steel'); b.pots('clay', [[87, 0], [88.1, 0]]); b.belt(90, 101, -4.4, 0, 0, 1.5); b.at('magpie', 95.5, 0, 0, { axis: 's', d: 2.4 }); b.opals(91.5, 99.5, 4, 0, .6);
  b.ground(101, 105.2, -1.5, 1.5, 0, 'steel'); b.at('pot', 103.4, 0, 0, { kind: 'wobble' }); b.at('plat', 107.6, 0, -.2, { to: [107.6, 0, 3.5], per: 4, hs: 1.3, hx: 1.3, model: 'metalRaft' }); b.opals(107.6, 107.6, 1, 0, 2.2).opals(107.6, 107.6, 1, 0, 4);
  b.belt(110.2, 119, 3.4, 3.2, 0, 1.5); b.opals(112, 118, 3, 0, 3.7); for (const s of [121.2, 124]) { b.at('crumble', s, 0, 3, { hs: 1, hx: 1.2, model: 'plateCrumble' }); b.at('opal', s, 0, 3.55); }
  b.ground(126.2, 134, -1.6, 1.6, 2.4, 'steel'); b.at('stomper', 130, 0, 2.4, { phase: .5 }); b.pots('clay', [[127.4, 0, 2.4], [132.6, 0, 2.4]]);
  b.belt(134, 143, -4, 2.4, 0, 1.5); b.at('spark', 138.6, 0, 2.4, { d: 1.6, phase: .7 }); b.opals(135.5, 142, 3, 0, 2.9);
  b.ground(143, 153, -2.2, 2.2, 2.4, 'steel'); b.view(141, 90, 9.8, 2.9, 1.6).view(152, 0, 7.4, 4.1, 2.6); b.at('bell', 147.5, 0, 2.4); b.pots('clay', [[150.8, -1.6, 2.4], [150.8, 1.6, 2.4]]);
  b.belt(155.6, 161.4, -3, 2.2, -1, 1.25); b.belt(164, 169.8, 3, 1.9, 1, 1.25); b.opals(157, 160, 2, -1, 2.7).opals(165.4, 168.4, 2, 1, 2.4);
  b.ground(172.4, 187, -2.8, 2.8, 1.4, 'steel'); b.at('clank', 176, 0, 1.4, { d: 1.8 }); for (const [s, p] of [[180, .2], [184, 1.4]]) { for (const e of [-1, 1]) { b.solid(s - .6, s + .6, e < 0 ? -2.8 : 1.02, e < 0 ? -1.02 : 2.8, 1.4, 7); b.mb(s).box(e * 1.91 - .89, 1.4, -s - .6, e * 1.91 + .89, 4.8, -s + .6, { c: rgb(0x9a6a58), t: T.PLATE, u: 1.2 }); } b.at('stomper', s, 0, 1.4, { phase: p }); } b.pots('clay', [[178, -2.1, 1.4], [178, 2.1, 1.4], [182, -2.1, 1.4], [182, 2.1, 1.4]]); b.opals(174, 186, 4, 0, 1.85);
  b.belt(187, 200.5, -4, 1.4, 0, 2.2); b.at('spark', 191.5, 0, 1.4, { d: 2.4 }).at('spark', 196.5, 0, 1.4, { d: 2.4, phase: 1.25 }); b.opals(189, 199, 4, 0, 1.85);
  b.ground(200.5, 207.5, -2.5, 2.5, 1.4, 'steel'); b.at('bell', 203.5, 0, 1.4); b.pots('clay', [[205.6, -1.9, 1.4]]); b.at('pot', 205.6, 1.9, 1.4, { kind: 'boot' });
  b.at('plat', 210.8, -2, 1.3, { to: [210.8, 2, 1.3], per: 3.4, hs: 1.5, hx: 1.3, model: 'metalRaft' }).at('plat', 214.8, 2, 1.1, { to: [214.8, -2, 1.1], per: 3.4, hs: 1.5, hx: 1.3, model: 'metalRaft' }); b.at('opal', 210.8, 0, 1.9).at('opal', 214.8, 0, 1.7);
  b.belt(217.8, 231, 3.6, 1, 0, 2); press(221.8, 0, 1, { phase: .9 }); press(226.6, 0, 1, { phase: 2.2 }); b.opals(219.5, 229.5, 5, 0, 1.45);
  b.ground(231, 290, -2.8, 2.8, 1, 'steel'); b.at('clank', 236, 0, 1, { d: 1.8 }).at('toad', 239.5, 0, 1, { d: 1.8 }); b.pots('clay', [[234, -2.1, 1], [234, 2.1, 1], [242, -1.6, 1], [242, -.5, 1], [242, .6, 1], [242, 1.7, 1]]); b.opals(233, 244, 5, 0, 1.45); b.at('valve', 249, 0, 1);
  b.route = [[0, 0], [153, 0], [156, -1], [161, -1], [164.4, 1], [169.6, 1], [173, 0], [262, 0]];
  return b.build();
}

/* ------------------------------------------------ 13. Rubbish Roll */
function roller() {
  const b = new Builder({ len: 346, seed: 131, start: [4, 0, 0], look: LOOKS.tip, gloop: -1.6, tune: 'roll', turns: [[0, 0], [36, 0], [70, -24], [112, 14], [150, 14], [200, -18], [250, 20], [300, -10], [346, -10]], hills: [[0, 22], [60, 17], [118, 13], [165, 12], [230, 6], [296, 0], [346, 0]] });
  b.cam[0] = { s: 0, phi: Math.PI, dist: 8.6, high: 4.7, ahead: 1.2 };
  const P = { col: 0xa89c86, col2: 0x7f7a80, tile: T.JUNK, foot: 0x5a5058, rough: .9, prof: [[0, -2], [.2, .2], [1.6, .9], [4, 2], [9, 3.2], [18, 5]] };
  const heap = bk => { b.grow(bk, .3, 1.5, 7, (m, x, y, z, r) => Decor.junk(m, x, y - .4, z, r, r.range(.8, 1.9))); b.grow(bk, .12, 4, 12, Decor.wreck); b.grow(bk, .9, .3, 4, (m, x, y, z, r) => Decor.tuft(m, x, y, z, r, 0xa8b070)); b.grow(bk, .04, 9, 14, (m, x, y, z, r) => Decor.pylon(m, x, y, z, r.range(7, 10))); };
  heap(b.bank(-50, 124, Object.assign({ w: 4.2, side: 'L' }, P))); heap(b.bank(-50, 120, Object.assign({ w: 4.2, side: 'R' }, P))); heap(b.bank(118, 172, Object.assign({ w: 5.6, side: 'L' }, P))); heap(b.bank(160, 370, Object.assign({ w: 4.2, side: 'L' }, P))); heap(b.bank(164, 370, Object.assign({ w: 4.2, side: 'R' }, P)));
  b.wall(-9, 121, -3.9, 3.9).wall(162.8, 400, -3.9, 3.9);
  const D = (a, e, x0 = -3.9, x1 = 3.9, y = 0) => { b.ground(a, e, x0, x1, y, 'tip'); b.trim(a, e, [x0 + .3, x1 - .3], .7, (m, x, y2, z, r) => Decor.tuft(m, x, y2, z, r, 0xa8b070), y); };
  const pile = (s, x) => b.block(s, x, 0, .75, .9, 1.9, Decor.crates), hurdle = s => b.hurdle(s, -3.9, 3.9, 0, 0xffe08a, 0x7a4a8a);

  b.at('gobbler', 6, 0, 0, { to: 115.5, ball: 1, v: .2 }); b.hint(0, 'ball', 3);
  D(-46, 28); b.opals(9, 17, 5, 0); b.pots('clay', [[20, -1.1], [20, 0], [20, 1.1]]); b.arc(27.6, 31.4, 3);
  D(31, 46); pile(37, -2); pile(37, 0); b.opals(35, 39, 3, 2); pile(43, 2); b.pots('clay', [[43, -1.6]]); b.arc(45.6, 49.6, 3);
  D(49.2, 66); hurdle(54); b.arc(52.6, 55.4, 3, 0, .8, 1.2); ventRow(b, 60.5, 0, 0, [-2.9, -1.4, .1], 2); b.opals(58, 63, 4, 2.2); b.at('pot', 64.4, -2, 0, { kind: 'bubble' }); b.arc(65.6, 69.8, 3);
  D(69.4, 84); b.at('bell', 72, 0, 0, { r: 4 }); b.at('toad', 77, 0, 0, { d: 2 }); hurdle(81); b.pots('clay', [[78.8, -2.4], [78.8, 2.4]]); b.arc(83.6, 87.6, 3, -1, .6, 1.8);
  D(87.2, 94, -3.9, -.3); b.opals(88.5, 93, 3, -2); D(97.2, 104, .3, 3.9); b.opals(98.5, 103, 3, 2); D(107.2, 119, -3.9, 3.9); hurdle(111.5); b.opals(108, 110, 2, 0); b.pots('clay', [[114, -1.1], [114, 1.1]]); b.arc(118.6, 122.8, 4, 0, .6, 1.8);
  /* A breather, side-on. */
  b.view(119, 180, 8.6, 4.7, 1.2).view(131, 90, 9.8, 3, 1.6);
  D(122.4, 136, -2, 2); b.at('bell', 126); b.at('clank', 130, 0, 0, { axis: 's', d: 1.6 }); b.at('fan', 134.4, 0, 0, { up: 5.2 }); b.opals(134.4, 134.4, 1, 0, 2.4).opals(134.4, 134.4, 1, 0, 4);
  b.ground(137, 146.6, -1.7, 1.7, 4.2, 'tip', 7); b.pots('clay', [[139.4, 0, 4.2], [140.5, 0, 4.2], [141.6, 0, 4.2]]); b.at('pot', 143.2, 0, 4.2, { kind: 'boot' }); b.at('magpie', 144.6, 0, 4.4, { axis: 's', d: 1.4 });
  b.ground(149, 153.4, -1.7, 1.7, 2.8, 'tip').ground(155.8, 160.2, -1.7, 1.7, 1.4, 'tip'); b.at('opal', 151.2, 0, 3.3).at('opal', 158, 0, 1.9);
  /* And off again, faster. */
  b.view(155, 90, 9.8, 3, 1.6).view(167, 180, 8.6, 4.7, 1.2);
  b.at('gobbler', 173, 0, 0, { to: 293, ball: 1, v: .5, drop: 1 }); b.hint(168, 'again', 2);
  D(162.8, 186); b.at('bell', 169, 0, 0, { r: 4 }); b.opals(174, 180, 4, 0); b.pots('clay', [[183, -1.1], [183, 1.1]]); b.arc(185.6, 189.8, 3);
  D(189.4, 204); hurdle(194); pile(200, -2); pile(200, 0); b.opals(197.5, 202, 3, 2); b.arc(203.6, 207.8, 3, 1, .6, 1.8);
  D(207.4, 212.6); b.at('opal', 210, 0, .5); b.arc(212.2, 216.4, 3);
  D(216, 232); ventRow(b, 221.5, 0, 0, [2.9, 1.4, -.1], 2); b.opals(219, 224, 4, -2.2); b.at('toad', 227.5, .6, 0, { d: 1.8 }); b.pots('clay', [[230, 1.6], [230, -1.6]]); b.arc(231.6, 235.8, 3);
  D(235.4, 250.4); b.at('bell', 238, 0, 0, { r: 4 }); hurdle(243); hurdle(247.6); b.arc(250, 254, 3, -1, .6, 1.8);
  D(253.6, 259.2, -3.9, -.2); b.opals(255, 258, 2, -2); D(262.4, 268, .2, 3.9); b.opals(263.6, 267, 2, 2); D(271.2, 276.8, -3.9, -.2); b.opals(272.4, 275.6, 2, -2);
  D(280, 296.4); pile(285.5, 0); pile(285.5, 2); b.pots('clay', [[285.5, -2.2]]); hurdle(290); b.arc(295.8, 300.4, 4, 0, .6, 1.9);
  D(300, 372); b.view(297, 180, 8.6, 4.7, 1.2).view(309, 90, 9.8, 3.4, 1.6).view(321, 0, 7.4, 4.1, 2.6); b.at('bell', 305, 0, 0, { r: 2 }); b.pots('clay', [[311, 0], [312.1, 0], [313.2, 0]]); b.at('clank', 319, 0, 0, { d: 2 }); b.opals(315, 328, 6, 0); b.pots('clay', [[325, -2.4], [325, 2.4]]); b.at('pot', 325, 0, 0, { kind: 'fizz' }); b.at('valve', 334);
  b.route = [[0, 0], [33, 0], [35, 2], [39, 2], [41, -1.6], [45, -1.6], [48, 0], [57, 0], [58.6, 2.3], [62.4, 2.3], [65, 0], [84, 0], [88, -2], [94, -2], [97.5, 2], [104, 2], [108, 0], [196, 0], [198, 2], [202, 2], [205, 0], [217, 0], [219.4, -2.3], [223.4, -2.3], [226, 0], [250, 0], [254, -2], [259, -2], [262.6, 2], [268, 2], [271.4, -2], [277, -2], [280, -1], [283.5, -2], [287.5, -2], [290, 0], [346, 0]];
  return b.build();
}

/* ------------------------------------------------ 14. Balloon Bungle */
function blimp() {
  const b = new Builder({ len: 264, seed: 139, look: LOOKS.sky, kill: -11, tune: 'sky', turns: [[0, 0], [42, 0], [84, 28], [146, 28], [194, -22], [264, -22]], hills: [[0, 0], [60, 1], [264, 3]] }); b.gloop = undefined;
  const COL = [0xf0584a, 0x3fa8d8, 0xf2b63a, 0x9a6ad0, 0x4cc08a]; let n = 0;
  /* Each deck rides on an airship. */
  const P = (a, e, x0, x1, y = 0) => { b.ground(a, e, x0, x1, y, 'deck'); const k = Math.max(1, Math.round((e - a) / 15)); for (let i = 0; i < k; i++) { const p = lerp(a, e, i / k), q = lerp(a, e, (i + 1) / k); Decor.airship(b.mb((p + q) / 2), (x0 + x1) / 2, y - .5, -(p + q) / 2, (x1 - x0) / 2, (q - p) / 2, COL[n++ % COL.length]); } for (const s of [a + .2, e - .2]) for (const x of [x0 + .1, x1 - .1]) Decor.pennant(b.mb(s), x, y, -s, b.r, COL[(n + (x > 0 ? 1 : 2)) % COL.length]); };
  for (let i = 0; i < 64; i++) { const s = b.r.range(-10, 268), side = s > 70 && s < 146 ? -1 : b.r() < .5 ? -1 : 1, y = s / 264 * 13; if (i % 3) Decor.cloud(b.mb(s), side * b.r.range(9, 30), y + b.r.range(-12, 5), -s, b.r); else Decor.balloon(b.mb(s), side * b.r.range(10, 26), y + b.r.range(-7, 6), -s, b.r, b.r.pick(COL)); }

  P(-12, 14, -2.8, 2.8); b.opals(5, 11, 4, 0); b.pots('clay', [[8, -2], [8, 2]]); b.at('toad', 10.5, 0, 0, { d: 1.7 });
  b.at('plat', 17.3, 0, 0, { to: [17.3, 0, 1.6], per: 3.6, hs: 1.35, hx: 1.35, model: 'balloon' }).at('plat', 21.5, -1.6, .8, { to: [21.5, 1.6, .8], per: 3.4, hs: 1.4, hx: 1.35, model: 'balloon' }); b.at('opal', 17.3, 0, 2.3).at('opal', 21.5, 0, 1.5);
  P(24.6, 38, -2.5, 2.5, .8); b.at('magpie', 28, 0, .8, { d: 2, skin: 'gull' }); b.at('spark', 31.6, 0, .8, { d: 2.5 }); b.stack(29.6, -2, .8, ['clay', 'clay']); b.pots('clay', [[33.6, 2, .8]]); b.hint(31, 'updraft', 3); b.at('fan', 36, 0, .8, { up: 5.2 }); b.opals(36, 36, 1, 0, 3).opals(36, 36, 1, 0, 4.6);
  P(39.2, 51.6, -2.4, 2.4, 5); b.at('clank', 44, 0, 5, { d: 1.6 }); b.stack(48, 1.8, 5, ['clay', 'bubble']); b.pots('clay', [[48, -1.8, 5]]); b.opals(41, 50, 4, 0, 5.45);
  for (let i = 0; i < 4; i++) { b.at('crumble', 53.7 + i * 2.8, [0, .8, 0, -.8][i], 5, { hs: 1.05, hx: 1.2, model: 'cloudCrumble' }); b.at('opal', 53.7 + i * 2.8, [0, .8, 0, -.8][i], 5.55); }
  P(64.4, 78, -2.4, 2.4, 5); b.at('bell', 66.5, 0, 5); ventRow(b, 71, 5, .5, [-1.6, 0, 1.6]); ventRow(b, 74.5, 5, 1.8, [-1.6, 0, 1.6]); b.pots('clay', [[72.8, -1.8, 5], [72.8, 1.8, 5]]);
  /* Side-on between the airships. */
  b.view(70, 0).view(81, 90, 9.8, 2.9, 1.6);
  b.at('plat', 80.6, 0, 4.8, { to: [80.6, 0, 7.6], per: 4, hs: 1.35, hx: 1.3, model: 'balloon' }).at('plat', 84.8, 0, 7.4, { to: [89, 0, 7], per: 4.2, hs: 1.4, hx: 1.3, model: 'balloon' }); b.at('opal', 80.6, 0, 7).arc(84.5, 89.5, 3, 0, 8, .7);
  P(91.8, 100.2, -1.6, 1.6, 7); b.at('spark', 95.6, 0, 7, { d: 1.6, phase: .5 }); b.pots('clay', [[93.2, 0, 7], [98, 0, 7]]);
  P(102.4, 105, -1.3, 1.3, 6); b.at('fan', 103.7, 0, 6, { up: 6 }); b.opals(103.7, 103.7, 1, 0, 8.4).opals(103.7, 103.7, 1, 0, 10.2);
  P(106.8, 116, -1.6, 1.6, 10.6); b.at('magpie', 110.5, 0, 10.6, { axis: 's', d: 2, skin: 'gull' }); b.pots('clay', [[112.6, 0, 10.6]]); b.at('pot', 114.2, 0, 10.6, { kind: 'boot' });
  for (const s of [118, 120.8, 123.6]) { b.at('crumble', s, 0, 10.2, { hs: 1.05, hx: 1.2, model: 'cloudCrumble' }); b.at('opal', s, 0, 10.75); } b.at('magpie', 120.8, 0, 10.4, { axis: 's', d: 2.6, phase: 1, skin: 'gull' });
  P(125.8, 136, -1.7, 1.7, 8.6); b.at('clank', 129.4, 0, 8.6, { axis: 's', d: 1.7 }); b.at('spark', 133.6, 0, 8.6, { d: 1.7 });
  b.at('plat', 138.6, 0, 8.4, { to: [143.4, 0, 8], per: 4.2, hs: 1.4, hx: 1.3, model: 'balloon' }); b.arc(138, 144, 4, 0, 9.1, .8);
  P(146.2, 156.4, -2.2, 2.2, 8); b.view(145, 90, 9.8, 2.9, 1.6).view(156, 0, 7.4, 4.1, 2.6); b.at('bell', 150, 0, 8); b.pots('clay', [[153.6, -1.7, 8], [153.6, 1.7, 8]]);
  [[159, -1.2, 8.2], [162.6, 1.2, 8.5], [166.2, -1.2, 8.8]].forEach(([s, x, y]) => { P(s - 1.2, s + 1.2, x - 1.2, x + 1.2, y); b.at('opal', s, x, y + .5); });
  P(168.8, 172, -1.6, 1.6, 8.8); b.at('fan', 170.4, 0, 8.8, { up: 5 }); b.opals(170.4, 170.4, 1, 0, 11).opals(170.4, 170.4, 1, 0, 12.8);
  P(173.6, 184.4, -2.5, 2.5, 12.8); b.at('spark', 177, 0, 12.8, { d: 2.5 }).at('spark', 181, 0, 12.8, { d: 2.5, phase: 1.25 }); b.stack(179, 2, 12.8, ['clay', 'clay']); b.stack(179, -2, 12.8, ['clay', 'clay']);
  P(186.8, 189.4, -1.3, 1.3, 11.4); b.at('fan', 188.1, 0, 11.4, { up: 5.4 }); P(191.4, 194, -1.3, 1.3, 11.8); b.at('fan', 192.7, 0, 11.8, { up: 5.4 }); b.at('opal', 188.1, 0, 14.6).at('opal', 190.4, 0, 16.8).at('opal', 192.7, 0, 15.2);
  P(195.8, 206, -2.4, 2.4, 13.6); b.at('bell', 198, 0, 13.6); b.at('toad', 202, 0, 13.6, { d: 1.6 }); b.pots('clay', [[204.4, -1.9, 13.6], [204.4, 1.9, 13.6]]);
  b.at('plat', 209.2, -2, 13.5, { to: [209.2, 2, 13.5], per: 3.3, hs: 1.4, hx: 1.3, model: 'balloon' }).at('plat', 213.2, 2, 13.5, { to: [213.2, -2, 13.5], per: 3.3, hs: 1.4, hx: 1.3, model: 'balloon' }); b.at('opal', 209.2, 0, 14.1).at('opal', 213.2, 0, 14.1);
  for (let i = 0; i < 4; i++) { b.at('crumble', 216.4 + i * 2.8, [0, -.8, 0, .8][i], 13.5, { hs: 1.05, hx: 1.2, model: 'cloudCrumble' }); b.at('opal', 216.4 + i * 2.8, [0, -.8, 0, .8][i], 14.05); }
  P(227.2, 272, -2.8, 2.8, 13.5); b.at('spark', 231, 0, 13.5, { d: 2.8 }).at('spark', 234, 0, 13.5, { d: 2.8, phase: .6 }); b.at('clank', 238, 0, 13.5, { d: 1.8 }); ventRow(b, 242, 13.5, .9, [-2.2, -.75, .75, 2.2]); b.pots('clay', [[236, -2.1, 13.5], [236, 2.1, 13.5], [240, -2.1, 13.5], [240, 2.1, 13.5], [245, -1.1, 13.5], [245, 0, 13.5], [245, 1.1, 13.5]]); b.opals(229, 243, 5, 0, 13.95); b.at('valve', 251, 0, 13.5);
  b.route = [[0, 0], [52, 0], [53.7, 0], [56.5, .8], [59.3, 0], [62.1, -.8], [65, 0], [156, 0], [159, -1.2], [162.6, 1.2], [166.2, -1.2], [169.4, 0], [215, 0], [216.4, 0], [219.2, -.8], [222, 0], [224.8, .8], [228, 0], [264, 0]];
  return b.build();
}

/* ------------------------------------------------ 15. The Baron's Last Stand */
function throne() {
  const b = new Builder({ len: 60, seed: 149, look: LOOKS.throne, gloop: -1.6, tune: 'last', turns: [[0, 0]], hills: [[0, 0]] });
  b.cam[0] = { s: 0, phi: 0, dist: 7.2, high: 5.4, ahead: 8.5 }; b.cam[1] = { s: 16, phi: 0, dist: 10.5, high: 5.8, ahead: 6 };
  for (const [s, x] of [[1, -7.4], [1, 7.4], [8, -7.4], [8, 7.4], [15, -7.4], [15, 7.4]]) b.lamp(s, x, .4, 7, .6);
  b.ground(0, 16, -7, 7, 0, 'throne'); b.wall(-9, 80, -7, 7); b.ground(17.6, 22.6, -7.5, 7.5, 0, 'throne'); b.solid(15.7, 16, -7, 7, 0, 9); const r = b.r;
  for (let x = -6.6; x <= 6.7; x += 2.2) b.mb(15.8).box(x - .8, 0, -15.95, x + .8, .35, -15.7, { c: [1, 1, 1], t: T.HAZARD, u: 1 });
  for (const l of b.lamps) Decor.torch(b.mb(l.s), l.x - .45, l.y - 2, -l.s);
  for (let i = 0; i < 30; i++) { const s = r.range(-8, 44), x = s > 25 ? r.range(-24, 24) : (r() < .5 ? -1 : 1) * r.range(11, 24); if (i % 3 === 0) Decor.chimney(b.mb(s), x, -3, -s, r); else if (i % 3 === 1) Decor.gear(b.mb(s), x, r.range(-1, 3), -s, r, 0); else Decor.junk(b.mb(s), x, -1.8, -s, r, r.range(2, 5)); }
  Decor.statue(b.mb(28), -9, -1.6, -28); Decor.statue(b.mb(28), 9, -1.6, -28);
  b.at('baron', 20, 0, 0, { always: 1, two: 1 }); b.pots('clay', [[2, -4], [2, 4], [3.2, -5], [3.2, 5]]); b.pots('bubble', [[2, -2], [2, 2]]); b.hint(1, 'last', 4);
  b.route = [[0, 0], [60, 0]]; return b.build();
}

/** The three worlds. end: what is said once the last level of each is beaten. */
const WORLDS = [
  { name: 'Reedy Creek', end: { title: 'He got away!', text: ['The bin is in bits and the creek runs clear. But the Baron has hopped it up the coast, and he has left the tap running the whole way.', 'Pull your gumboots up.'], go: 'After him!' } },
  { name: 'The Long Way Round', end: { title: 'Out of the wash!', text: ['Sir Snips has gone back to being a small, quiet crab. In his washing machine was a map: every drain, every chimney and every airship the Baron owns.', 'Time to pay him a visit.'], go: 'To the Baron’s!' } },
  { name: 'Baron’s Ground', end: { title: 'The water runs clear!', text: ['The Baron was last seen head-first in a skip. From the creek to the coast the water is sweet, the frogs are singing, and Gus has gone for a paddle.'], go: 'Back to the map' } },
];
/** In playing order, five to a world. par is the target time in seconds, tip the line on the loading
    card, done the headline at the end, look the scenery if it is not named after the level, and at where on the backdrop to cut the map's picture. */
const LEVELS = [
  { id: 'creek', name: 'Reedy Creek', make: creek, par: 75, at: 180, done: 'Creek cleaned!', tip: 'Somebody has turned the creek to gloop.' },
  { id: 'mine', name: 'Opal Diggings', make: mine, par: 80, at: 120, done: 'Mine flushed!', tip: 'Mind your head. And your tail.' },
  { id: 'farm', name: 'Gobbler Gallop', make: farm, par: 70, at: 300, done: 'Crops saved!', tip: 'Run at the camera. Do not look back.' },
  { id: 'storm', name: 'Stormtop Silos', make: storm, par: 85, at: 560, done: 'Storm weathered!', tip: 'Rubber boots are good against lightning. Mostly.' },
  { id: 'yard', name: 'The Bin Baron', make: yard, par: 90, at: 390, done: 'Baron binned!', tip: 'Return to sender.' },
  { id: 'jetty', look: 'beach', name: 'Crabapple Jetty', make: jetty, par: 75, at: 300, done: 'Beach unblocked!', tip: 'Keep your toes in your boots.' },
  { id: 'snow', name: 'Snowgum Slide', make: snow, par: 80, at: 200, done: 'Snow cleared!', tip: 'Ice is quick. Stopping is not.' },
  { id: 'emu', look: 'desert', name: 'Emu Express', make: emu, par: 50, at: 420, done: 'First class!', tip: 'She does not do brakes.' },
  { id: 'canopy', name: 'Drop Bear Canopy', make: canopy, par: 90, at: 300, done: 'Treetops tidied!', tip: 'Look up. No, really. Look up.' },
  { id: 'cove', name: 'Sir Snips', make: cove, par: 75, at: 390, done: 'Crab cleaned!', tip: 'A heavy load on a fast spin.' },
  { id: 'drains', name: 'Drainpipe Dash', make: drains, par: 90, at: 120, done: 'Drains unblocked!', tip: 'Wait for the hiss to stop.' },
  { id: 'works', name: 'Clatter Works', make: works, par: 95, at: 300, done: 'Works switched off!', tip: 'The floor has plans of its own.' },
  { id: 'roller', look: 'tip', name: 'Rubbish Roll', make: roller, par: 75, at: 260, done: 'Rolled flat!', tip: 'It is all downhill from here.' },
  { id: 'blimp', look: 'sky', name: 'Balloon Bungle', make: blimp, par: 95, at: 200, done: 'Skies cleared!', tip: 'Do not look down.' },
  { id: 'throne', name: 'The Last Stand', make: throne, par: 150, at: 390, done: 'Baron beaten!', tip: 'He has been saving the good stuff.' },
];
