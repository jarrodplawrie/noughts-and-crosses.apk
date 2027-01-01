// Level data. Each level is a little script that walks a cursor from left to right, laying down
// ground and placing things relative to it. Distances are in world units; the hero is 50 tall,
// jumps about 125 high and 210 across, and glides about 500.
(function (root) {
  const DX = 8, PIT = 1e5;

  function Builder(y) {
    const H = [], R = [], ents = [], glims = [];
    let roof = null;
    const b = {
      H, R, ents, glims, y, get x() { return H.length * DX; }, extra: {},
      push(v) { H.push(v); if (roof) { roof.i++; const k = Math.min(1, roof.i / roof.n), e = k * k * (3 - 2 * k); R.push(roof.a + (roof.b - roof.a) * e); } else R.push(-PIT); },
      flat(w) { for (let i = 0; i < w / DX; i++) b.push(b.y); return b; },
      slope(w, dy) { const n = Math.round(w / DX), a = b.y; for (let i = 1; i <= n; i++) { const k = i / n; b.push(a + dy * (k * k * (3 - 2 * k))); } b.y = a + dy; return b; },
      hills(w, amp, waves) { const n = Math.round(w / DX); for (let i = 1; i <= n; i++) b.push(b.y - amp * (1 - Math.cos(i / n * waves * 2 * Math.PI)) / 2); return b; },
      step(dy) { b.y += dy; return b; },
      gap(w) { for (let i = 0; i < w / DX; i++) b.push(PIT); return b; },
      // Ceiling height above the current ground, easing to it over w units.
      roof(h, w = 240) { const to = b.y - h; roof = { a: roof ? R[R.length - 1] : to, b: to, n: w / DX, i: 0 }; return b; },
      noroof() { roof = null; return b; },
      put(t, dx, h = 0, o = {}) { ents.push(Object.assign({ t, x: b.x + dx, y: b.y - h }, o)); return b; },
      row(dx, h, n, gap = 36) { for (let i = 0; i < n; i++) glims.push([b.x + dx + i * gap, b.y - h]); return b; },
      arc(dx, h, w, rise, n) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : .5; glims.push([b.x + dx + w * k, b.y - h - rise * 4 * k * (1 - k)]); } return b; },
      ring(dx, h, r, n) { for (let i = 0; i < n; i++) glims.push([b.x + dx + Math.cos(i / n * 6.283) * r, b.y - h + Math.sin(i / n * 6.283) * r]); return b; },
    };
    return b;
  }

  const LEVELS = [
    { name: 'Mothlight Hollow', theme: 'wood', blurb: 'The lanterns went out at supper time.', make() {
      const b = Builder(560);
      b.put('hint', 200, 0, { s: 'move' }).row(330, 30, 4).put('hint', 600, 0, { s: 'jump' }).flat(680);
      b.step(-56).row(60, 30, 4).flat(256).step(-56).flat(200);
      b.slope(320, 96).row(20, 30, 3).flat(160).arc(0, 50, 130, 70, 5).gap(128);
      b.put('hint', 90, 0, { s: 'spark' }).put('lantern', 230, 78).flat(360);
      b.put('snuffer', 120, 0, { range: 110 }).flat(260);
      b.slope(264, -72).put('snuffer', 160, 0, { range: 120 });
      b.put('plat', 170, 105, { w: 120, k: 'leaf' }).put('plat', 340, 205, { w: 120, k: 'leaf' }).row(300, 240, 3).put('lantern', 480, 290).put('hint', 250, 205, { s: 'lob' }).flat(600);
      b.put('check', 70).flat(160).arc(0, 50, 160, 80, 5).gap(160).flat(144);
      b.put('plat', 150, 20, { w: 110, k: 'leaf', mx: 70, per: 4 }).arc(20, 70, 260, 50, 6).gap(304);
      b.hills(640, 60, 2).put('moth', -300, 120, { rx: 90, ry: 30 }).put('snuffer', -130, 0, { range: 90 });
      b.put('bramble', 80, 0, { w: 50, h: 170 }).put('hint', -60, 0, { s: 'burn' }).row(150, 30, 3).flat(300);
      b.step(-96).put('power', 90, 44, { p: 'glide' }).flat(200).put('hint', 60, 0, { s: 'glide' }).flat(184);
      b.step(120).arc(20, 110, 360, 20, 8).gap(384).put('check', 90).flat(260);
      b.put('jelly', 100, 0).row(100, 130, 1).row(100, 190, 1).row(100, 250, 1).put('plat', 270, 270, { w: 150, k: 'leaf' }).row(215, 305, 4).put('lantern', 420, 330).flat(480);
      b.slope(320, -110).put('snuffer', 140, 0, { range: 110 }).put('snuffer', 290, 0, { range: 90 }).flat(400);
      b.put('spikes', 110, 0, { w: 130 }).arc(30, 60, 160, 70, 5).flat(300);
      b.put('draft', 190, -160, { w: 130, h: 470 }).row(190, 90, 1).row(190, 150, 1).row(190, 210, 1).row(190, 270, 1).put('plat', 340, 250, { w: 120, k: 'leaf' }).put('lantern', 350, 320).gap(384);
      b.put('check', 80).flat(300).put('moth', 100, 130, { rx: 120, ry: 40 }).hills(560, 80, 1);
      b.put('snuffer', 220, 0, { range: 120, big: 1 }).put('plat', 120, 110, { w: 110, k: 'leaf' }).put('plat', 260, 210, { w: 110, k: 'leaf' }).put('plat', 410, 300, { w: 110, k: 'leaf' }).put('lantern', 420, 365).row(380, 330, 2).flat(520);
      b.step(-60).row(30, 30, 5).flat(240).put('gate', 120).flat(420);
      return b; } },

    { name: 'The Kelp Above', theme: 'reef', blurb: 'A sea that forgot to come down.', make() {
      const b = Builder(560);
      b.row(260, 30, 5).flat(520).arc(10, 60, 180, 60, 5).gap(176);
      b.put('jelly', 160, 0).row(160, 140, 1).row(160, 200, 1).flat(232).step(-200).put('lantern', 130, 76).put('snuffer', 220, 0, { range: 90 }).flat(360);
      b.arc(10, 70, 380, 30, 8).step(80).gap(400).put('check', 80).flat(260);
      b.put('plat', 130, 10, { w: 120, k: 'puff', my: 70, per: 3.6 }).put('plat', 330, 30, { w: 120, k: 'puff', my: 70, per: 3.6, ph: 2 }).put('moth', 240, 170, { rx: 130, ry: 25 }).row(100, 120, 3).row(300, 130, 3).gap(480);
      b.put('urchin', 170, 22).arc(90, 60, 160, 80, 5).flat(360);
      b.put('draft', 130, -200, { w: 140, h: 600 }).row(130, 60, 5, 0).row(130, 140, 1).row(130, 220, 1).row(130, 300, 1).gap(264);
      b.step(-250).put('snuffer', 180, 0, { range: 110 }).flat(260).put('plat', -40, 105, { w: 110, k: 'puff' }).put('lantern', -40, 175).flat(120);
      b.ring(260, 30, 60, 10).step(220).gap(480).put('check', 70).flat(200);
      b.put('jelly', 110, 20).put('jelly', 330, 20).put('jelly', 550, 20).arc(110, 120, 220, 110, 5).arc(330, 120, 220, 110, 5).put('lantern', 330, 270).gap(664);
      b.hills(480, 70, 1).put('kettle', -80, 0).row(-330, 130, 3).flat(200);
      b.put('bramble', 40, 0, { w: 50, h: 170 }).put('snuffer', 210, 0, { range: 90 }).flat(320).put('check', 60).flat(140);
      b.put('plat', 120, 30, { w: 110, k: 'puff', fall: 1 }).put('plat', 290, 80, { w: 110, k: 'puff', fall: 1 }).put('plat', 460, 130, { w: 110, k: 'puff', fall: 1 }).row(100, 65, 2).row(270, 115, 2).row(440, 165, 2).gap(560);
      b.step(-130).put('urchin', 250, 22).flat(440);
      b.put('draft', 170, -240, { w: 130, h: 620 }).put('moth', 170, 250, { rx: 40, ry: 90 }).put('plat', 370, 320, { w: 130, k: 'puff' }).put('lantern', 400, 395).row(330, 355, 3).put('draft', 560, -240, { w: 130, h: 470 }).row(560, 70, 1).row(560, 150, 1).gap(720);
      b.put('check', 80).flat(240).put('snuffer', 140, 0, { range: 110, big: 1 }).put('moth', 260, 140, { rx: 100, ry: 30 }).flat(420);
      b.arc(20, 90, 420, 30, 9).put('urchin', 230, -10).gap(448).put('lantern', 220, 150).put('plat', 120, 90, { w: 100, k: 'puff' }).row(260, 30, 4).flat(460).put('gate', 100).flat(400);
      return b; } },

    { name: 'Deep Glass', theme: 'cave', dark: .8, blurb: 'Something down here hums back.', make() {
      const b = Builder(560);
      b.roof(420).row(260, 30, 4).flat(420).put('power', 90, 44, { p: 'thread' }).flat(260).put('hint', 20, 0, { s: 'thread' }).flat(120);
      b.put('hook', 180, 230).arc(40, 60, 280, -20, 6).gap(360).put('lantern', 180, 80).flat(300);
      b.slope(400, 180).put('snuffer', 120, 0, { range: 90 }).roof(330).flat(280);
      b.put('stal', 90, 300).put('stal', 230, 300).put('stal', 370, 300).row(60, 30, 10, 40).flat(480).put('check', 60).flat(140);
      b.roof(460).put('hook', 170, 250).put('hook', 470, 250).put('hook', 770, 250).ring(320, 190, 30, 6).ring(620, 190, 30, 6).gap(944);
      b.put('urchin', 220, 22).put('snuffer', 380, 0, { range: 90 }).flat(520);
      b.put('bramble', 60, 0, { w: 50, h: 200 }).put('lantern', 200, 80).flat(280).put('check', 60).flat(120);
      b.put('plat', 120, 20, { w: 100, k: 'glass', fall: 1 }).put('plat', 270, 80, { w: 100, k: 'glass', fall: 1 }).put('plat', 420, 140, { w: 100, k: 'glass', fall: 1 }).row(250, 115, 2).row(400, 175, 2).roof(560).gap(496);
      b.step(-150).roof(420).put('moth', 240, 120, { rx: 130, ry: 40 }).flat(200).put('spikes', 130, 0, { w: 180 }).arc(20, 70, 220, 70, 6).flat(360);
      b.put('plat', 120, 105, { w: 110, k: 'glass' }).put('hook', 300, 340).put('plat', 490, 190, { w: 120, k: 'glass' }).put('lantern', 500, 262).row(460, 225, 3).put('snuffer', 300, 0, { range: 150, big: 1 }).flat(640);
      b.slope(480, 260).row(-380, 60, 7, 50).roof(360).put('check', 80).flat(200);
      b.put('jelly', 130, 0).put('plat', 300, 200, { w: 120, k: 'glass' }).put('lantern', 320, 270).flat(440);
      b.put('hook', 190, 240).put('moth', 340, 110, { rx: 50, ry: 60 }).put('hook', 500, 240).gap(680).put('stal', 130, 330).put('stal', 260, 330).put('snuffer', 320, 0, { range: 100 }).flat(460);
      b.put('check', 60).flat(140).roof(520).put('draft', 160, -200, { w: 130, h: 560 }).row(160, 100, 1).row(160, 180, 1).row(160, 260, 1).gap(304).step(-280).roof(380);
      b.put('urchin', 180, 22).put('plat', 180, 130, { w: 90, k: 'glass' }).row(145, 165, 3).put('lantern', 330, 190).flat(480).put('gate', 100).flat(400);
      return b; } },

    { name: 'Copper Heights', theme: 'forge', blurb: 'Where the dark is bottled and sold.', make() {
      const b = Builder(560);
      b.flat(360).put('power', 60, 44, { p: 'dash' }).flat(220).put('hint', 0, 0, { s: 'dash' }).put('snuffer', 200, 0, { range: 80 }).put('snuffer', 290, 0, { range: 70 }).flat(420);
      b.put('crush', 120, 0, { w: 90, h: 260, per: 2.8 }).put('crush', 320, 0, { w: 90, h: 260, per: 2.8, ph: 1.4 }).row(90, 30, 3).row(290, 30, 3).flat(440).put('lantern', 60, 90).flat(160);
      b.put('plat', 220, 20, { w: 100, k: 'gear', r: 110, per: 7 }).put('plat', 220, 20, { w: 100, k: 'gear', r: 110, per: 7, ph: 3.1416 }).ring(220, 20, 50, 8).gap(440);
      b.put('check', 70).flat(200).put('kettle', 280, 0).step(-90).put('kettle', 380, 0).flat(480).put('lantern', -60, 90);
      b.step(-90).put('spikes', 200, 0, { w: 230 }).put('plat', 200, 100, { w: 100, k: 'iron', mx: 90, per: 4 }).row(120, 150, 5).flat(400);
      b.put('hook', 180, 250).put('hook', 480, 270).ring(330, 200, 30, 6).gap(660).put('check', 80).flat(240);
      b.put('plat', 90, 105, { w: 110, k: 'iron' }).put('plat', 240, 205, { w: 110, k: 'iron' }).put('lantern', 380, 300).put('snuffer', 300, 0, { range: 140, big: 1 }).put('moth', 400, 130, { rx: 80, ry: 40 }).flat(560);
      b.put('crush', 110, 0, { w: 90, h: 260, per: 2.2 }).put('crush', 250, 0, { w: 90, h: 260, per: 2.2, ph: .5 }).put('crush', 390, 0, { w: 90, h: 260, per: 2.2, ph: 1 }).row(80, 30, 9, 44).flat(520);
      b.arc(20, 90, 400, 30, 8).gap(440).put('lantern', 150, 90).put('check', 260).put('hint', 420, 0, { s: 'run' }).flat(520);
      b.extra.chase = { x0: b.x - 60, v: 228 };
      b.row(20, 30, 6, 50).flat(360).step(-70).flat(240).step(-70).row(40, 30, 4, 50).flat(260).arc(0, 60, 180, 60, 5).gap(184).flat(260).put('spikes', 60, 0, { w: 110 }).arc(-20, 60, 160, 70, 4).flat(300);
      b.step(60).put('jelly', 250, 0).flat(312).step(-210).row(30, 30, 5, 50).flat(320).put('snuffer', -60, 0, { range: 50 });
      b.put('plat', 130, 10, { w: 110, k: 'iron', fall: 1 }).put('plat', 310, 10, { w: 110, k: 'iron', fall: 1 }).put('plat', 490, 10, { w: 110, k: 'iron', fall: 1 }).row(110, 50, 2).row(290, 50, 2).row(470, 50, 2).gap(600);
      b.flat(300).put('bramble', 20, 0, { w: 50, h: 170 }).slope(400, 120).row(-380, 40, 8, 50).put('hook', 190, 220).gap(384).flat(200);
      b.extra.chase.x1 = b.x;
      b.put('check', 60).put('plat', 220, 105, { w: 110, k: 'iron' }).put('lantern', 330, 200).row(190, 140, 3).flat(460).put('gate', 100).flat(400);
      return b; } },

    { name: 'The Long Night', theme: 'moon', dark: .35, blurb: 'The Hush is waiting at the top of the sky.', make() {
      const b = Builder(560);
      b.row(240, 30, 5).flat(460).put('lantern', -60, 84).put('plat', 130, 40, { w: 110, k: 'glass', mx: 60, per: 4 }).put('hook', 380, 290).gap(560);
      b.put('snuffer', 160, 0, { range: 80 }).put('snuffer', 260, 0, { range: 70 }).flat(400).put('lantern', -40, 90);
      b.put('draft', 150, -200, { w: 140, h: 560 }).row(150, 90, 1).row(150, 170, 1).gap(304).step(-260).put('urchin', 180, 22).put('lantern', 280, 110).put('kettle', 380, 0).flat(480);
      b.ring(240, 40, 60, 10).step(160).gap(480).put('lantern', 120, 90).put('heart', 220, 40).flat(300).put('check', 20).flat(160);
      const ax = b.x; b.put('lantern', 60, 84);
      b.flat(1120); b.extra.arena = [ax, ax + 1100];
      b.put('hush', -500, 300).step(-600).flat(400);
      return b; } },

    // ---- The last three: three attempts each, then the level starts over (extra.tries)
    { name: 'Frostlight Pass', theme: 'frost', blurb: 'Three lamps left. Three attempts at each.', make() {
      const b = Builder(560); b.extra.tries = 3; b.extra.ice = 1;
      b.put('hint', 210, 0, { s: 'tries' }).row(330, 30, 6).put('hint', 560, 0, { s: 'ice' }).flat(680).arc(0, 50, 200, 70, 5).gap(200);
      b.put('snuffer', 190, 0, { range: 90 }).put('lantern', 250, 84).flat(360);
      b.step(-80).put('spikes', 210, 0, { w: 120 }).arc(130, 60, 160, 70, 5).flat(440);
      b.put('plat', 130, 20, { w: 110, k: 'glass', mx: 50, per: 3.6 }).put('plat', 350, 50, { w: 110, k: 'glass', mx: 50, per: 3.6, ph: 2 }).put('moth', 240, 170, { rx: 80, ry: 30 }).row(100, 100, 3).row(320, 130, 3).gap(480);
      b.put('check', 80).flat(200).roof(380).flat(120).put('stal', 60, 330).put('stal', 200, 330).put('stal', 340, 330).put('snuffer', 270, 0, { range: 80 }).row(40, 30, 8, 50).flat(480);
      b.slope(320, 130).put('lantern', 130, 80).flat(240).noroof();
      b.put('draft', 150, -200, { w: 130, h: 580 }).row(150, 90, 1).row(150, 170, 1).row(150, 250, 1).gap(304).step(-250);
      b.put('snuffer', 170, 0, { range: 100 }).put('kettle', 380, 0).flat(520);
      b.put('hook', 170, 240).put('hook', 470, 250).put('moth', 320, 60, { rx: 40, ry: 60 }).ring(320, 190, 30, 6).gap(664).put('check', 70).flat(240);
      b.put('plat', 130, 10, { w: 100, k: 'glass', fall: 1 }).put('plat', 300, 50, { w: 100, k: 'glass', fall: 1 }).put('plat', 470, 90, { w: 100, k: 'glass', fall: 1 }).row(115, 50, 2).row(285, 90, 2).row(455, 130, 2).gap(600).step(-60);
      b.put('snuffer', 240, 0, { range: 140, big: 1 }).put('plat', 170, 105, { w: 110, k: 'glass' }).put('plat', 320, 205, { w: 110, k: 'glass' }).put('lantern', 440, 290).row(285, 240, 3).flat(620);
      b.arc(20, 90, 400, 30, 8).put('urchin', 220, -20).gap(424).put('check', 80).flat(260);
      b.put('jelly', 130, 0).row(130, 140, 1).row(130, 210, 1).flat(264).step(-220).put('urchin', 190, 22).flat(400);
      b.hills(640, 110, 2).put('moth', -430, 190, { rx: 90, ry: 40 }).put('snuffer', -300, 0, { range: 70 }).put('lantern', -150, 210).flat(160);
      b.put('draft', 150, -200, { w: 130, h: 560 }).put('draft', 450, -200, { w: 130, h: 560 }).put('moth', 300, 150, { rx: 40, ry: 90 }).row(150, 150, 1).row(450, 150, 1).gap(600);
      b.put('lantern', 190, 90).row(60, 30, 5).flat(360).put('gate', 100).flat(400);
      return b; } },

    { name: 'Ember Deeps', theme: 'ember', dark: .4, blurb: 'Mind the floor. It breathes.', make() {
      const b = Builder(560); b.extra.tries = 3;
      b.roof(440).row(240, 30, 5).put('hint', 420, 0, { s: 'jet' }).flat(560);
      b.put('jet', 80, 0, { w: 70, h: 230, per: 3 }).put('jet', 300, 0, { w: 70, h: 230, per: 3, ph: 1.5 }).row(60, 30, 2).row(170, 30, 2).row(280, 30, 2).flat(420).put('lantern', 30, 84).flat(200);
      b.put('plat', 140, 10, { w: 110, k: 'iron', blink: 3.4 }).put('plat', 330, 40, { w: 110, k: 'iron', blink: 3.4, ph: 1.2 }).put('hint', -60, 0, { s: 'blink' }).row(120, 50, 2).row(310, 80, 2).gap(464);
      b.put('check', 70).flat(200).slope(400, 180).put('snuffer', -190, 0, { range: 90 }).put('kettle', 160, 0).flat(320);
      b.put('hook', 180, 240).put('jet', 180, -140, { w: 80, h: 150, per: 2.6 }).put('hook', 480, 240).ring(330, 190, 30, 6).gap(664).put('lantern', 130, 84).flat(260);
      b.put('crush', 110, 0, { w: 90, h: 260, per: 2.4 }).put('jet', 250, 0, { w: 70, h: 200, per: 2.4, ph: 1 }).put('crush', 390, 0, { w: 90, h: 260, per: 2.4, ph: .8 }).row(90, 30, 8, 46).flat(540);
      b.put('check', 70).flat(180).step(-100).put('spikes', 210, 0, { w: 220 }).put('plat', 210, 100, { w: 100, k: 'iron', mx: 90, per: 3.6 }).row(130, 150, 5).flat(420).step(-90).put('urchin', 160, 22).flat(300);
      b.put('plat', 130, 20, { w: 100, k: 'gear', r: 90, per: 6 }).put('plat', 330, 20, { w: 100, k: 'gear', r: 90, per: 6, ph: 3.14 }).ring(230, 60, 34, 7).put('lantern', 230, 190).gap(464);
      b.put('snuffer', 200, 0, { range: 130, big: 1 }).put('moth', 330, 140, { rx: 90, ry: 30 }).flat(460).put('check', 60).put('hint', 120, 0, { s: 'run' }).flat(240);
      b.extra.chase = { x0: b.x - 40, v: 236 };
      b.row(40, 30, 6, 50).flat(360).step(-70).put('jet', 180, 0, { w: 60, h: 90, per: 2.2 }).flat(340).arc(0, 60, 180, 60, 5).gap(184).flat(240).step(70).put('spikes', 130, 0, { w: 110 }).arc(50, 60, 160, 70, 5).flat(380);
      b.put('plat', 130, 10, { w: 110, k: 'iron', fall: 1 }).put('plat', 310, 10, { w: 110, k: 'iron', fall: 1 }).row(110, 50, 2).row(290, 50, 2).gap(440).put('bramble', 200, 0, { w: 50, h: 180 }).row(40, 30, 3).flat(360).slope(320, -90).row(-300, 50, 6, 50);
      b.put('hook', 190, 230).gap(384).flat(200); b.extra.chase.x1 = b.x;
      b.put('check', 50).flat(160).put('jelly', 100, 0).put('plat', 270, 210, { w: 120, k: 'iron' }).put('lantern', 300, 285).row(235, 245, 3).flat(440).put('jet', 60, 0, { w: 70, h: 230, per: 2.6 }).put('lantern', 190, 90).flat(300).put('gate', 110).flat(400);
      return b; } },

    { name: 'The Crown of Dawn', theme: 'crown', blurb: 'The highest lamp of all.', make() {
      const b = Builder(560); b.extra.tries = 3;
      b.row(260, 30, 5).flat(520).put('plat', 120, 30, { w: 110, k: 'puff', blink: 3.2 }).put('plat', 300, 70, { w: 110, k: 'puff', blink: 3.2, ph: 1 }).put('plat', 480, 110, { w: 110, k: 'puff', blink: 3.2, ph: 2 }).row(100, 70, 2).row(280, 110, 2).row(460, 150, 2).gap(600).step(-90);
      b.put('snuffer', 180, 0, { range: 90 }).put('snuffer', 290, 0, { range: 80 }).put('lantern', 250, 190).flat(420);
      b.put('draft', 150, -220, { w: 130, h: 620 }).put('urchin', 300, 240).put('draft', 450, -220, { w: 130, h: 620 }).row(150, 180, 1).row(450, 180, 1).gap(600).put('check', 70).flat(240);
      b.put('jelly', 120, 20).put('jelly', 340, 20).put('jelly', 560, 20).arc(120, 130, 220, 100, 5).arc(340, 130, 220, 100, 5).put('lantern', 340, 280).gap(680).step(-120);
      b.put('kettle', 330, 0).put('spikes', 180, 0, { w: 110 }).arc(100, 60, 160, 70, 5).flat(440);
      b.put('hook', 180, 250).put('hook', 490, 280).put('hook', 800, 250).put('moth', 340, 130, { rx: 40, ry: 50 }).put('moth', 650, 130, { rx: 40, ry: 50 }).ring(340, 200, 30, 6).ring(650, 200, 30, 6).gap(984).put('check', 80).flat(260);
      b.put('jet', 120, 0, { w: 70, h: 230, per: 2.4 }).put('jet', 280, 0, { w: 70, h: 230, per: 2.4, ph: .8 }).put('jet', 440, 0, { w: 70, h: 230, per: 2.4, ph: 1.6 }).row(100, 30, 2).row(260, 30, 2).row(420, 30, 2).flat(560).put('lantern', 30, 90).flat(120);
      b.put('plat', 200, 20, { w: 100, k: 'gear', r: 110, per: 6 }).put('plat', 200, 20, { w: 100, k: 'gear', r: 110, per: 6, ph: 3.1416 }).put('plat', 480, 60, { w: 110, k: 'puff', my: 80, per: 3.4 }).ring(200, 20, 50, 8).row(460, 160, 2).gap(624).step(-100);
      b.put('snuffer', 220, 0, { range: 140, big: 1 }).put('plat', 160, 105, { w: 110, k: 'puff' }).put('plat', 310, 205, { w: 110, k: 'puff' }).put('lantern', 420, 290).row(275, 240, 3).flat(560).put('check', 70).put('hint', 150, 0, { s: 'run' }).flat(280);
      b.extra.chase = { x0: b.x - 40, v: 242 };
      b.row(40, 30, 6, 50).flat(360).arc(0, 60, 180, 60, 5).gap(184).flat(240).step(-80).put('urchin', 170, 22).arc(90, 60, 160, 80, 5).flat(340);
      b.put('plat', 120, 10, { w: 110, k: 'puff', fall: 1 }).put('plat', 290, 30, { w: 110, k: 'puff', fall: 1 }).put('plat', 460, 50, { w: 110, k: 'puff', fall: 1 }).row(100, 50, 2).row(270, 70, 2).row(440, 90, 2).gap(584);
      b.flat(240).put('jelly', 60, 0).flat(120).step(-200).row(40, 30, 5, 50).flat(360).step(90).flat(200).put('hook', 190, 230).gap(384).flat(260); b.extra.chase.x1 = b.x;
      b.put('check', 50).flat(200).put('lantern', 130, 90).ring(330, 90, 50, 10).flat(420).put('gate', 120).flat(420);
      return b; } },
  ];

  root.Levels = { LEVELS, DX, PIT, build(i) {
    const d = LEVELS[i], b = d.make(), solid = b.H.filter(v => v < PIT);
    return { i, name: d.name, theme: d.theme, dark: d.dark || 0, blurb: d.blurb, H: b.H, R: b.R, w: b.H.length * DX,
      low: Math.max(...solid), high: Math.min(...solid), spawn: [90, b.H[11]], ents: b.ents, glims: b.glims, ...b.extra };
  } };
})(globalThis);
