'use strict';
/* World two, the long way round: a beach, a snowfield, an emu ride, the treetops, and a crab. */

Object.assign(LOOKS, {
  beach: { back: 'beach', sky: [.72, .78, .86], gnd: [.5, .44, .42], sun: [.66, .58, .4], dir: [-.45, .8, .4], fog: [.78, .9, .92], near: 30, far: 100, gloop: [.5, 1.1, .3], clean: [.25, .95, 1.05] },
  snow: { back: 'snow', sky: [.74, .8, .98], gnd: [.48, .52, .72], sun: [.5, .46, .42], dir: [-.5, .75, .35], fog: [.78, .86, .97], near: 24, far: 88, gloop: [.55, 1.05, .35], clean: [.5, .85, 1.1] },
  desert: { back: 'desert', sky: [.72, .64, .66], gnd: [.52, .32, .3], sun: [.72, .52, .3], dir: [-.4, .75, .45], fog: [.98, .72, .5], near: 30, far: 104, gloop: [.62, 1.05, .16], clean: [.35, .8, 1] },
  canopy: { back: 'canopy', sky: [.46, .62, .66], gnd: [.24, .3, .36], sun: [.5, .52, .34], dir: [-.3, .85, .35], glow: [.7, 1.05, .8], fog: [.14, .3, .32], near: 18, far: 72, gloop: [.6, 1.15, .2], clean: [.3, .8, 1] },
  cove: { back: 'cove', sky: [.74, .6, .7], gnd: [.5, .36, .46], sun: [.76, .5, .32], dir: [-.4, .65, .5], fog: [.98, .66, .5], near: 28, far: 92, gloop: [.5, 1.05, .3], clean: [.3, .85, 1.05] },
});

/* ------------------------------------------------ 6. Crabapple Jetty */
function jetty() {
  const b = new Builder({ len: 262, seed: 61, look: LOOKS.beach, gloop: -1.5, tune: 'beach', turns: [[0, 0], [40, 0], [84, -24], [150, -24], [200, 18], [262, 18]], hills: [[0, 0], [186, 0], [224, 1.2], [262, 1.6]] }); b.wide = 78;
  const D = { col: 0xffe2a6, col2: 0xf0c888, tile: T.SAND, foot: 0xc89a5c, rough: .5, prof: [[0, -2], [.3, .3], [2, .8], [5, 2], [10, 2.8], [18, 3.6]] };
  const dune = (bk, k = 1) => { b.grow(bk, .34 * k, 2.5, 11, Decor.pandanus); b.grow(bk, 1.3 * k, .6, 6, (m, x, y, z, r) => Decor.tuft(m, x, y, z, r, 0xc8d078)); b.grow(bk, .16 * k, .8, 5, Decor.rock); b.grow(bk, .12 * k, 1.5, 5, Decor.parasol); };
  dune(b.bank(-22, 66, Object.assign({ w: 4.9, side: 'L' }, D))); dune(b.bank(184, 284, Object.assign({ w: 4.5, side: 'L' }, D))); dune(b.bank(192, 284, Object.assign({ w: 4.5, side: 'R' }, D)), .8);
  for (const [s, x] of [[6, 11], [24, 16], [46, 10], [70, -12], [96, -16], [124, -11], [150, -17], [172, 13], [180, -13]]) Decor.dinghy(b.mb(s), x, -1.5, -s, b.r);
  for (let i = 0; i < 16; i++) { const s = b.r.range(-5, 184), x = (s > 60 && s < 156 ? -1 : 1) * b.r.range(8, 24); Decor.rock(b.mb(s), x, -1.9, -s, b.r, 0xb8a894, b.r.range(1, 2.4)); }
  const edge = (s0, s1, x) => { b.trim(s0, s1, [-x, x], .5, (m, a, y, z, r) => Decor.tuft(m, a, y, z, r, 0xd0d484)); b.trim(s0, s1, [-x, x], .35, Decor.shell); };
  b.wall(-9, 30, -4.7, 60).wall(186, 300, -4.3, 4.3);

  b.ground(-16, 30, -4.3, 4, 0, 'sand'); edge(-10, 29, 3.6); Decor.sign(b.mb(7), -3.2, 0, -7.5, .3);
  b.opals(6, 13, 5, 0); b.pots('clay', [[10, -2.7], [10, 2.7], [19, 0]]); b.at('crab', 15.5, 0, 0, { d: 2.4 }).at('crab', 24, 0, 0, { d: 2.6, phase: 1.7 }); b.hint(8, 'crab', 4); b.stack(26.5, -3.2, 0, ['clay', 'bubble']);
  b.ground(31.6, 34.4, -1.4, 1.4, -.5, 'rock'); b.at('fan', 33, 0, -.5, { up: 5.4, model: 'spout' }); b.hint(27, 'spout', 4); b.opals(33, 33, 1, 0, 2).opals(33, 33, 1, 0, 3.6).opals(33, 33, 1, 0, 5.2);
  b.ground(36.4, 48.6, -2.7, 2.7, 4, 'rock', 6.5); b.pots('clay', [[39.5, -1.7, 4], [39.5, 1.7, 4], [42, 0, 4]]); b.at('magpie', 45.5, 0, 4, { d: 1.9, skin: 'gull' }); b.arc(48.8, 52, 3, 0, 3.2, 1);
  b.ground(50.6, 66, -3.6, 3.6, 0, 'sand'); edge(51, 65, 3.3); b.at('bell', 54); b.at('crab', 60, 0, 0, { d: 2.4, phase: 1 }); b.pots('clay', [[63, 2.6], [64.1, 2.6]]);
  /* Side-on along the jetty. */
  b.view(60, 0).view(71, 90, 9.8, 2.9, 1.6);
  b.ground(66, 78.4, -1.6, 1.6, .2, 'jetty'); b.at('crab', 72, 0, .2, { axis: 's', d: 2.4 }); b.pots('clay', [[76, 0, .2]]); b.opals(68, 76, 4, 0, .7);
  b.at('plat', 81.2, 0, 0, { to: [85.8, 0, .1], per: 4.4, hs: 1.5, hx: 1.3, model: 'boat' }); b.arc(80.5, 86.5, 4, 0, .9, 1);
  b.ground(88.6, 96, -1.5, 1.5, .2, 'jetty'); b.stack(93.6, 0, .2, ['clay', 'clay']); for (const s of [97.8, 100.6, 103.4]) { b.at('crumble', s, 0, .2, { hs: 1, hx: 1.3 }); b.at('opal', s, 0, .75); }
  b.ground(105.2, 117.6, -1.5, 1.5, .2, 'jetty'); b.at('pot', 107.6, 0, .2, { kind: 'tyre' }); b.ground(109.8, 115.6, -1.2, 1.2, 4, 'jetty', .3); b.pots('clay', [[111.2, 0, 4], [112.4, 0, 4]]); b.at('pot', 114.2, 0, 4, { kind: 'boot' }); b.at('crab', 113.4, 0, .2, { axis: 's', d: 2.4, phase: .6 }); b.opals(110, 116, 4, 0, .7);
  b.ground(120, 122.8, -1.4, 1.4, -.4, 'rock'); b.at('fan', 121.4, 0, -.4, { up: 4.9, model: 'spout', per: 3.4 }); b.ground(124.8, 132, -1.7, 1.7, 3.5, 'rock', 6); b.at('magpie', 128.4, 0, 3.5, { axis: 's', d: 2, skin: 'gull' }); b.pots('clay', [[130.6, 0, 3.5]]);
  b.at('plat', 134.8, 0, 1.4, { to: [139.6, 0, .6], per: 4.4, hs: 1.5, hx: 1.3, model: 'boat' }); b.ground(142.4, 152, -1.8, 1.8, .2, 'jetty'); b.at('crab', 147.5, 0, .2, { axis: 's', d: 1.8, phase: 2 });
  b.view(141, 90, 9.8, 2.9, 1.6).view(152, 0, 7.4, 4.1, 2.6);
  b.ground(152, 172, -2.7, 2.7, .2, 'jetty'); b.at('bell', 155, 0, .2); b.at('pot', 160.5, 0, .2, { kind: 'fizz' }); b.pots('clay', [[159.5, -1.1, .2], [159.5, 1.1, .2], [161.7, -1.1, .2], [161.7, 1.1, .2]]); b.at('crab', 167, 0, .2, { d: 1.9 }); b.opals(156.5, 158.5, 2, 0, .65).opals(169, 171.5, 2, 0, .65);
  for (const [s, x] of [[174.7, -.9], [178.4, .9], [182.1, -.8], [185.7, .3]]) { b.at('plat', s, x, -.35, { model: 'lilo', hs: 1.25, hx: 1.25, phase: s }); b.at('opal', s, x, .3); }
  b.ground(187.8, 211, -3.5, 3.5, 0, 'sand'); edge(188, 210, 3.2); b.at('bell', 191); b.at('crab', 197, -.8, 0, { d: 2 }).at('crab', 202, .8, 0, { d: 2, phase: 1.3 }); b.stack(199.5, 2.8, 0, ['clay', 'clay']); b.stack(206, -2.7, 0, ['clay', 'bubble']); b.pots('clay', [[207.2, -2.7]]); b.opals(193, 208, 6, 0);
  b.at('plat', 215.2, -1.9, 0, { to: [215.2, 1.9, 0], per: 3.6, hs: 1.5, hx: 1.3, model: 'boat' }); b.arc(212, 219, 4, 0, .8, 1.3);
  b.ground(219.4, 284, -3.6, 3.6, 0, 'sand'); edge(220, 258, 3.3); b.at('magpie', 225, 0, 0, { d: 2.6, skin: 'gull' }); b.at('crab', 231, 0, 0, { d: 2.4 }).at('crab', 236, 0, 0, { d: 2.4, phase: 1.6 }); b.pots('clay', [[228, -2.7], [228, 2.7], [239, -1.1], [239, 1.1]]); b.at('pot', 239, 0, 0, { kind: 'fizz' }); b.opals(222, 241, 7, 0); b.at('valve', 250);
  b.route = [[0, 0], [172, 0], [174.7, -.9], [178.4, .9], [182.1, -.8], [185.7, .3], [189, 0], [262, 0]];
  return b.build();
}

/* ------------------------------------------------ 7. Snowgum Slide */
function snow() {
  const b = new Builder({ len: 260, seed: 71, look: LOOKS.snow, gloop: -1.6, tune: 'snow', turns: [[0, 0], [50, 0], [92, 26], [150, 26], [200, -14], [260, -14]], hills: [[0, 8], [66, 5], [100, 3.5], [170, 3.5], [224, 0], [260, 0]] }); b.snow = true;
  const S = { col: 0xffffff, col2: 0xc4d4f0, tile: T.SNOW, foot: 0x8fa6d0, prof: [[0, -2.2], [.3, .5], [1.8, 1.1], [4.5, 2.2], [9, 3], [16, 5]] };
  const drift = (bk, k = 1) => { b.grow(bk, .5 * k, 2.4, 9, (m, x, y, z, r) => Decor.gum(m, x, y, z, r, { leaf: 0xf4f8ff, low: 0x8fb0b8 })); b.grow(bk, .36 * k, 8, 15, Decor.pine); b.grow(bk, .6 * k, .5, 4, (m, x, y, z, r) => Decor.tuft(m, x, y, z, r, 0xd8e4d0)); b.grow(bk, .3 * k, .6, 6, (m, x, y, z, r) => Decor.rock(m, x, y, z, r, 0xdce6f6)); };
  drift(b.bank(-22, 96, Object.assign({ w: 4.6, side: 'L' }, S))); drift(b.bank(-22, 84, Object.assign({ w: 4.6, side: 'R' }, S))); drift(b.bank(86, 158, Object.assign({ w: 6, side: 'L' }, S)), 1.2); drift(b.bank(148, 284, Object.assign({ w: 4.8, side: 'R' }, S))); drift(b.bank(150, 284, Object.assign({ w: 4.8, side: 'L' }, S)));
  const edge = (s0, s1, x, y = 0) => { b.trim(s0, s1, [-x, x], .6, (m, a, y2, z, r) => Decor.rock(m, a, y2 - .1, z, r, 0xf0f6ff, r.range(.2, .45)), y); b.trim(s0, s1, [-x, x], .5, (m, a, y2, z, r) => Decor.tuft(m, a, y2, z, r, 0xdce8d4), y); };
  b.wall(-9, 40, -4.2, 4.2).wall(146, 187, -3.8, 3.8).wall(222, 300, -4.2, 4.2);

  b.ground(-16, 39.6, -3.5, 3.5, 0, 'snow'); edge(-12, 39, 3.3); b.opals(6, 11, 4, 0); b.pots('clay', [[9, -2.4], [9, 2.4], [10.2, 2.4]]); b.at('toad', 14, 0, 0, { d: 1.9 });
  b.hint(15.5, 'bear', 4); b.at('bear', 22, 0).at('bear', 30, -1.3).at('bear', 33.5, 1.3); b.opals(24, 28, 3, 0); b.stack(26, -2.5, 0, ['clay', 'clay']); b.stack(36, 2.4, 0, ['bubble']); b.pots('clay', [[36.6, -2.4]]);
  b.hint(38, 'ice', 4); b.arc(39.2, 42.8, 3); b.ground(42.2, 64, -2.8, 2.8, 0, 'ice'); b.opals(44, 49, 4, 0); b.at('clank', 51.5, 0, 0, { d: 1.5 }); b.pots('clay', [[55, -1.8], [55, 0], [55, 1.8]]); b.opals(57, 62, 4, s => Math.sin(s * .9) * 1.4);
  for (const [s, x] of [[66.8, -.8], [70.5, .9], [74.2, -.8], [77.8, .3]]) { b.at('plat', s, x, -.3, { model: 'floe', hs: 1.3, hx: 1.3, phase: s }); b.at('opal', s, x, .35); }
  b.ground(80, 94, -3, 3, 0, 'snow'); edge(81, 93, 2.8); b.at('bell', 83); b.at('bear', 89, 0); b.pots('clay', [[86, -2], [91.5, 2]]);
  /* Side-on past the hot springs. */
  b.view(85, 0).view(96, 90, 9.8, 2.9, 1.6);
  b.ground(94, 104.4, -1.7, 1.7, 0, 'ice'); b.at('toad', 100, 0, 0, { axis: 's', d: 1.8 }); for (const s of [106.2, 109, 111.8]) { b.at('crumble', s, 0, .3, { hs: 1, hx: 1.3, model: 'iceCrumble' }); b.at('opal', s, 0, .85); }
  b.ground(113.6, 122.4, -1.7, 1.7, .4, 'snow'); b.pots('clay', [[115.6, 0, .4], [116.8, 0, .4]]); b.at('fan', 120.2, 0, .4, { up: 5, model: 'spout', per: 3.6 }); b.opals(120.2, 120.2, 1, 0, 2.6).opals(120.2, 120.2, 1, 0, 4.6);
  b.ground(122.4, 133.6, -1.7, 1.7, 4.4, 'ice', 6.5); b.at('magpie', 127.5, 0, 4.4, { axis: 's', d: 2 }); b.pots('clay', [[130, 0, 4.4]]); b.at('pot', 131.4, 0, 4.4, { kind: 'boot' });
  b.ground(135.8, 139.6, -1.7, 1.7, 3, 'ice').ground(141.8, 145.6, -1.7, 1.7, 1.6, 'ice'); b.at('opal', 137.7, 0, 3.5).at('opal', 143.7, 0, 2.1);
  b.ground(147.6, 186, -3.3, 3.3, .2, 'snow'); edge(149, 185, 3.1, .2); b.view(143, 90, 9.8, 2.9, 1.6).view(155, 0, 7.4, 4.1, 2.6); b.at('bell', 151.5, 0, .2);
  b.at('burr', 176, 0, .2, { bowl: 1, skin: 'snowball' }).at('burr', 181, 1.6, .2, { bowl: 1, skin: 'snowball' }).at('burr', 180, -1.6, .2, { bowl: 1, skin: 'snowball' }); b.hint(153, 'snowball'); b.pots('clay', [[158, 2.4, .2], [159.2, 2.4, .2], [165, -2.4, .2], [166.2, -2.4, .2]]); b.at('pot', 167.4, -2.4, .2, { kind: 'fizz' }); b.stack(178, 2.4, .2, ['clay', 'clay']); b.opals(156, 180, 8, s => Math.sin(s * .4) * 1.5, .65);
  b.arc(185.5, 189.2, 3); b.ground(188.6, 214, -2.7, 2.7, 0, 'ice'); b.at('toad', 196, 0, 0, { d: 1.6 }); b.at('bear', 202, 0); b.at('toad', 208, 0, 0, { d: 1.6, phase: .5 }); b.pots('clay', [[199, -1.9], [199, 1.9], [205, 0]]); b.stack(211.5, 1.9, 0, ['bubble']); b.opals(190, 212, 7, 0);
  b.at('plat', 217.6, -1.9, 0, { to: [217.6, 1.9, 0], per: 3.6, hs: 1.5, hx: 1.3, model: 'floe' }); b.arc(214.5, 221, 4, 0, .8, 1.3);
  b.ground(221.4, 284, -3.5, 3.5, 0, 'snow'); edge(222, 255, 3.3); b.at('bell', 224); b.at('bear', 230, -1).at('bear', 233, 1); b.at('clank', 239, 0, 0, { d: 2 }); b.pots('clay', [[227, -2.5], [227, 2.5], [236, -2.5], [236, 2.5], [242, -2.3], [242, 2.3]]); b.opals(226, 242, 6, 0); b.at('valve', 249);
  b.route = [[0, 0], [64, 0], [66.8, -.8], [70.5, .9], [74.2, -.8], [77.8, .3], [81, 0], [260, 0]];
  return b.build();
}

/* ------------------------------------------------ 8. Emu Express */
function emu() {
  const b = new Builder({ len: 420, seed: 83, look: LOOKS.desert, gloop: -1.7, tune: 'emu', turns: [[0, 0], [40, 0], [100, 26], [170, -16], [250, 22], [330, -14], [420, 6]], hills: [[0, 0], [60, 0], [110, 1.5], [160, 0], [230, 2], [300, .5], [370, 2], [420, 2]] });
  b.cam[0] = { s: 0, phi: 0, dist: 7.6, high: 4.4, ahead: 2.6 }; b.view(6, 0).view(18, 0, 9.2, 5, 5.5).view(384, 0).view(394, 0, 7.4, 4.1, 2.6);
  const P = { col: 0xf09058, col2: 0xd06a3c, tile: T.DIRT, foot: 0xa04428, prof: [[0, -2.2], [.3, .2], [2, .7], [5, 1.1], [10, 1.8], [20, 3.4]] };
  for (const side of ['L', 'R']) { const bk = b.bank(-24, 444, Object.assign({ w: 5.2, side }, P)); b.grow(bk, .7, .6, 8, Decor.spinifex); b.grow(bk, .1, 2, 9, Decor.termites); b.grow(bk, .05, 5, 14, Decor.boab); b.grow(bk, .035, 15, 19, Decor.mesa); b.grow(bk, .14, .8, 8, (m, x, y, z, r) => Decor.rock(m, x, y, z, r, 0xd87a4c)); }
  b.wall(-9, 440, -4.2, 4.2);
  const D = (a, e, x0 = -3.9, x1 = 3.9) => { b.ground(a, e, x0, x1, 0, 'red'); if (x1 - x0 > 6) b.trim(a, e, [-3.5, 3.5], .5, (m, x, y, z, r) => Decor.tuft(m, x, y, z, r, 0xe8c87a)); }, mound = (s, x) => b.block(s, x, 0, .8, .85, 2.6, Decor.termites), hurdle = s => b.hurdle(s, -3.9, 3.9, 0, 0xe8d8b8, 0x3f8fb0);
  b.at('emu', 10, 0, 0, { to: 386 });
  D(-20, 62); b.opals(15, 30, 7, s => Math.sin(s * .3) * 1.8); b.pots('clay', [[35, 0], [37, 0], [39, 0]]); mound(50, -1.9); b.pots('clay', [[50, 1.9]]); b.hint(56, 'gallop', 2.5); b.arc(61.5, 66.5, 4, 0, .6, 2);
  D(66, 104); hurdle(77); b.arc(75, 79.4, 3, 0, 1, 1.4); mound(90, 1.9); mound(90, 0); b.opals(86, 92, 4, -1.9); b.at('toad', 99, 0, 0, { d: 2.2 }); b.arc(103.5, 109.5, 4, 0, .6, 2);
  D(109, 150); b.at('bell', 113, 0, 0, { r: 4 }); b.pots('clay', [[121, -1.1], [121, 0], [121, 1.1]]); hurdle(129); hurdle(139); b.arc(127, 131, 3, 0, 1, 1.4).arc(137, 141, 3, 0, 1, 1.4); b.at('pot', 146, 2, 0, { kind: 'bubble' }); b.arc(149.5, 155, 3, 0, .6, 2);
  D(155, 160.5); b.at('opal', 157.7, 0, .5); b.arc(160, 166, 4, 0, .6, 2);
  D(166, 215); mound(178, -2); mound(178, 2); b.opals(174, 181, 4, 0); mound(190, 0); b.pots('clay', [[190, -2], [190, 2]]);
  { const s = 202, m = b.mb(s); m.push(0, 0, -s, Math.PI / 2); Decor.rails(m, -12, 12, 0, .01); m.pop(); b.at('cart', s, 0, 0, { per: 3, phase: .4 }); b.arc(200, 204, 3, 0, 1.3, 1.3); b.hint(188, 'level', 2.5); } b.opals(208, 213, 3, 0); b.arc(214.5, 220.5, 4, 0, .6, 2);
  D(220, 262); b.at('bell', 224, 0, 0, { r: 4 }); hurdle(238); b.at('pot', 244, -2, 0, { kind: 'clay' }).at('pot', 244, 2, 0, { kind: 'clay' }); mound(251, -2); mound(251, 0); b.opals(247, 253, 3, 2); b.at('toad', 258, .6, 0, { d: 1.8 }); b.arc(261.5, 268.5, 5, 0, .6, 2.2);
  D(268, 320); b.at('pot', 277, 0, 0, { kind: 'tyre' }); b.opals(279, 289, 5, 0, 5); b.pots('clay', [[277, -2.2], [277, 2.2]]); hurdle(297); mound(307, 2); mound(307, 0); b.pots('clay', [[307, -2]]); b.opals(312, 318, 3, 0); b.arc(319.5, 325.5, 4, -1, .6, 2);
  D(325, 332.5, -3.2, .8); b.opals(326.5, 331, 2, -1.2); D(337.5, 345, -.8, 3.2); b.opals(339, 343.5, 2, 1.2);
  D(350, 444); b.at('bell', 353, 0, 0, { r: 4 }); b.at('clank', 364, 0, 0, { d: 2 }); hurdle(372); b.pots('clay', [[379, 0], [381, 0]]); b.at('pot', 383, 0, 0, { kind: 'boot' }); b.opals(388, 398, 5, 0); b.pots('clay', [[396, -2.4], [396, 2.4]]); b.at('valve', 405);
  b.route = [[0, 0], [41, 0], [45, 1.8], [52, 1.8], [56, 0], [80, 0], [84, -1.9], [92, -1.9], [95, 0], [184, 0], [187, -1.9], [192, -1.9], [195, 0], [244, 0], [247, 1.9], [253, 1.9], [256, 0], [300, 0], [303, -1.9], [309, -1.9], [313, 0], [320, -1], [332, -1.1], [338, 1.1], [345, 1.1], [352, 0], [420, 0]];
  return b.build();
}

/* ------------------------------------------------ 9. Drop Bear Canopy */
function canopy() {
  const b = new Builder({ len: 252, seed: 97, look: LOOKS.canopy, kill: -11, tune: 'canopy', turns: [[0, 0], [42, 0], [86, -30], [142, -30], [192, 20], [252, 20]], hills: [[0, 0], [60, 2], [120, 4], [180, 6], [252, 7]] }); b.gloop = undefined;
  /* Each platform is a mossy ledge round a great tree. Seen side-on, ferns grow only on the far edge. */
  const P = (a, e, x0, x1, y = 0, tree = true) => { b.ground(a, e, x0, x1, y, 'moss'); const m = b.mb((a + e) / 2), n = Math.max(1, Math.round((e - a) / 12)); for (let i = 0; i < n; i++) { const s = lerp(a, e, (i + .5) / n); m.push((x0 + x1) / 2, y - 26, -s); m.lathe([[2.3, 0, rgb(0x14282c)], [1.5, 14, rgb(0x3a3a34)], [1.1, 25.2, rgb(0x7a6248)]], rgb(0x7a6248), { s: 8, t: T.BARK, us: 4, vs: 6 }); m.pop(); } b.trim(a, e, a > 66 && a < 146 ? [x0 + .2] : [x0 + .2, x1 - .2], .9, (k, x, y2, z, r) => Decor.fern(k, x, y2, z, r, 0x5fae5a), y); b.trim(a, e, [x0 + .2, x1 - .2], .35, (k, x, y2, z, r) => Decor.fungus(k, x, y2, z, r, r.range(.3, .6)), y); };
  for (let i = 0; i < 46; i++) { const s = b.r.range(-8, 262), side = s > 68 && s < 142 ? -1 : b.r() < .5 ? -1 : 1; Decor.bigTree(b.mb(s), side * b.r.range(7.5, 19), -24, -s, b.r); }
  for (let i = 0; i < 20; i++) { const s = b.r.range(-6, 250), side = s > 68 && s < 142 ? -1 : b.r() < .5 ? -1 : 1; Decor.vine(b.mb(s), side * b.r.range(3.8, 7), 9, -s, b.r); }
  for (const s of [4, 38, 62, 101, 141, 172, 198, 232]) b.lamp(s, -2.4, s > 60 ? 4 : 0, 7, .5);

  P(-12, 18, -2.9, 2.9); b.opals(5, 10, 4, 0); b.pots('clay', [[7, -2], [7, 2], [8.2, 2]]); b.at('bear', 13, 0); b.hint(5, 'bear'); b.pots('clay', [[16, -2]]);
  for (let i = 0; i < 4; i++) { b.at('crumble', 20 + i * 2.75, 0, 0, { hs: 1.05, hx: 1.2 }); if (i & 1) b.at('opal', 20 + i * 2.75, 0, .5); }
  P(30.2, 44, -2.5, 2.5); b.hint(29, 'spit', 4); b.at('spitter', 40.5, 0); b.stack(33.5, -1.9, 0, ['clay', 'clay']); b.pots('clay', [[42.5, 1.8], [42.5, -1.8]]); b.opals(32, 38, 4, 0); b.arc(43.5, 47.2, 3);
  P(46.6, 59, -2.4, 2.4); b.at('bear', 51, -.8).at('bear', 54, .9); b.at('pot', 57.2, 0, 0, { kind: 'tyre', model: 'mushroom' }); b.opals(58.6, 58.6, 1, 0, 3.6).opals(60, 60, 1, 0, 5);
  P(60.4, 75, -2.3, 2.3, 4); b.at('bell', 63, 0, 4); b.at('toad', 68.5, 0, 4, { d: 1.5 }); b.pots('clay', [[66, -1.8, 4], [66, 1.8, 4]]); b.stack(72, 1.7, 4, ['bubble']);
  /* Side-on through the high branches. */
  b.view(66, 0).view(77, 90, 9.8, 2.9, 1.6);
  P(77.6, 82.6, -1.4, 1.4, 4.5); b.at('opal', 80, 0, 5); b.at('plat', 85.2, 0, 4.4, { to: [90, 0, 5], per: 4.4, hs: 1.4, hx: 1.3, model: 'leaf' }); b.arc(84.5, 91, 4, 0, 5.3, .9);
  P(92.6, 103.6, -1.6, 1.6, 4.6); b.at('bear', 97, 0, 4.6, { up: 4 }); b.at('spitter', 101.6, 0, 4.6, { per: 2.6 }); b.pots('clay', [[94.6, 0, 4.6]]);
  for (const s of [105.4, 108.2, 111]) { b.at('crumble', s, 0, 4.3, { hs: 1, hx: 1.2 }); b.at('opal', s, 0, 4.85); } b.at('magpie', 108.2, 0, 4.5, { axis: 's', d: 2.6 });
  P(112.8, 121.4, -1.6, 1.6, 3.8); b.at('toad', 116, 0, 3.8, { axis: 's', d: 1.2 }); b.at('pot', 119.8, 0, 3.8, { kind: 'tyre', model: 'mushroom' }); b.opals(121, 121, 1, 0, 7).opals(122.4, 122.4, 1, 0, 8.8);
  P(123, 133, -1.6, 1.6, 7.8); b.pots('clay', [[126, 0, 7.8], [127.1, 0, 7.8], [128.2, 0, 7.8]]); b.at('pot', 130.4, 0, 7.8, { kind: 'boot' });
  P(135.2, 147, -2.1, 2.1, 5.4); b.view(135, 90, 9.8, 2.9, 1.6).view(147, 0, 7.4, 4.1, 2.6); b.at('bell', 142, 0, 5.4); b.pots('clay', [[145.4, -1.5, 5.4], [145.4, 1.5, 5.4]]);
  [[150, -1.1, 5.6], [153.6, 1.1, 5.8], [157.2, -1.1, 6]].forEach(([s, x, y]) => { P(s - 1.25, s + 1.25, x - 1.25, x + 1.25, y); b.at('opal', s, x, y + .5); });
  P(160, 180, -2.6, 2.6, 6); b.at('bear', 164.5, 0, 6); b.at('spitter', 171, -1.5, 6).at('spitter', 177, 1.5, 6, { phase: 1.1 }); b.pots('clay', [[167.4, 2, 6], [168.5, 2, 6], [174, -2, 6]]); b.stack(178, -2, 6, ['clay', 'clay']); b.opals(162, 176, 6, 0, 6.45);
  for (let i = 0; i < 5; i++) b.at('crumble', 182 + i * 2.7, [0, .7, 0, -.7, 0][i], 6, { hs: 1, hx: 1.2 }); b.opals(184.7, 190.1, 3, 0, 6.5);
  P(194.8, 205, -2.5, 2.5, 6); b.at('bell', 196.5, 0, 6); b.at('bear', 201, 0, 6); b.pots('clay', [[203.6, -1.9, 6], [203.6, 1.9, 6]]);
  b.at('plat', 208.4, -2.1, 6, { to: [208.4, 2.1, 6], per: 3.4, hs: 1.4, hx: 1.2, model: 'leaf' }).at('plat', 212.2, 2.1, 6, { to: [212.2, -2.1, 6], per: 3.4, hs: 1.4, hx: 1.2, model: 'leaf' }); b.at('opal', 208.4, 0, 6.6).at('opal', 212.2, 0, 6.6);
  P(215.2, 262, -2.9, 2.9, 6); b.at('clank', 220, 0, 6, { d: 1.8 }); b.at('spitter', 228, 0, 6, { per: 2 }); b.at('bear', 232, -1, 6).at('bear', 234, 1.2, 6); b.pots('clay', [[224, -2.1, 6], [224, 2.1, 6], [230, -2.1, 6], [230, 2.1, 6]]); b.opals(217, 236, 7, 0, 6.45); b.at('valve', 241, 0, 6);
  b.route = [[0, 0], [147, 0], [150, -1.1], [153.6, 1.1], [157.2, -1.1], [161, 0], [252, 0]];
  return b.build();
}

/* ------------------------------------------------ 10. Sir Snips */
function cove() {
  const b = new Builder({ len: 60, seed: 103, look: LOOKS.cove, gloop: -1.6, tune: 'boss', turns: [[0, 0]], hills: [[0, 0]] }); b.wide = 78;
  b.cam[0] = { s: 0, phi: 0, dist: 7.2, high: 5.6, ahead: 7.5 }; b.cam[1] = { s: 16, phi: 0, dist: 10.5, high: 6, ahead: 6 };
  b.ground(0, 16, -7, 7, 0, 'sand'); b.wall(-9, 80, -7, 7); b.solid(15.7, 16, -7, 7, 0, 9); const r = b.r;
  for (let i = 0; i < 26; i++) { const a = i / 26, s = a < .5 ? 16.9 : lerp(0, 16, (a - .5) * 2), x = a < .5 ? lerp(-8, 8, a * 2) : (i & 1 ? 1 : -1) * 8; Decor.rock(b.mb(s), x, -.5, -s, r, 0xa88a80, r.range(.8, 1.5)); }
  for (let i = 0; i < 26; i++) { const s = r.range(-4, 46), x = s > 20 ? r.range(-26, 26) : (r() < .5 ? -1 : 1) * r.range(12, 24); Decor.rock(b.mb(s), x, -2, -s, r, 0x9a7a78, r.range(1.4, 4)); }
  for (const [s, x] of [[24, -11], [27, 9], [33, -4], [20, 15]]) Decor.dinghy(b.mb(s), x, -1.5, -s, r); for (const [s, x] of [[19.5, -9.5], [21, 8.5], [6, -11], [9, 11.5]]) { Decor.rock(b.mb(s), x, -1.6, -s, r, 0xa88a80, 2.4); Decor.pandanus(b.mb(s), x, -.2, -s, r); }
  b.trim(0, 15, [-6.6, 6.6], 1, Decor.shell);
  b.at('snips', 11, 0, 0); b.pots('clay', [[2, -4.5], [2, 4.5], [3.2, -5.5], [3.2, 5.5]]); b.at('pot', 1.9, 0, 0, { kind: 'bubble' }); b.hint(1, 'snips', 4);
  b.route = [[0, 0], [60, 0]]; return b.build();
}
