// Draws the launcher icons and the Play Store pictures from the game's own models.
//   node tools/icons.cjs      needs Playwright with Chromium; run it again after changing Gus
const fs = require('fs'), path = require('path'), L = require('../tests/lib.cjs'), RES = path.join(__dirname, '../android/app/src/main/res'), STORE = path.join(__dirname, '../store');
(async () => {
  const g = await L.open({ viewport: { width: 1024, height: 500 } }), p = g.page;
  const out = await p.evaluate(async () => {
    const M = Models, head = R.icon(() => { const h = M4.trs(.02, .3, 0, -.42, .04, .05, 1.18); R.draw(M.get('gusHead'), h); R.draw(M.get('gusJaw'), M.J(h, 0, .05, .24, 0, .3)); }, 1024, 1);
    const im = new Image(); im.src = head; await im.decode();
    const back = (g, s) => { g.fillStyle = '#22b5a4'; g.fillRect(0, 0, s, s); g.fillStyle = '#3ad0bb'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(s / 2, s / 2); g.arc(s / 2, s / 2, s, a, a + Math.PI / 12); g.fill(); } };
    const face = (g, s, k) => { g.imageSmoothingQuality = 'high'; const w = s * k; g.drawImage(im, (s - w) / 2, (s - w) / 2, w, w); };
    const make = (s, f) => { const c = document.createElement('canvas'); c.width = c.height = s; f(c.getContext('2d'), s); return c.toDataURL(); }, o = {};
    for (const [n, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
      o[`mipmap-${n}/ic_foreground.png`] = make(108 * k, (g, s) => face(g, s, 1.3)); o[`mipmap-${n}/ic_background.png`] = make(108 * k, back);
      o[`mipmap-${n}/ic_launcher.png`] = make(48 * k, (g, s) => { g.beginPath(); g.roundRect(s * .04, s * .04, s * .92, s * .92, s * .2); g.clip(); back(g, s); face(g, s, 1.75); });
    }
    o.store = make(512, (g, s) => { back(g, s); face(g, s, 1.72); }); return o;
  });
  for (const [n, d] of Object.entries(out)) fs.writeFileSync(n === 'store' ? path.join(STORE, 'icon-512.png') : path.join(RES, n), Buffer.from(d.split(',')[1], 'base64'));
  await g.close(); console.log('wrote', Object.keys(out).length, 'pictures');
})();
