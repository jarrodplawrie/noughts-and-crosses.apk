// Takes the Play Store pictures from the running game: eight for phones, four for tablets and the banner.
//   node tools/store.cjs [phone|tablet|banner [number]]      needs Playwright with Chromium; run it again after changing how the game looks
const fs = require('fs'), path = require('path'), L = require('../tests/lib.cjs'), STORE = path.join(__dirname, '../store'), only = process.argv[2], one = +process.argv[3];
/* level, where Gus starts and (to) where he is caught, or how long to wait instead, the words, and where to hop. */
const SHOTS = [
  { level: 0, from: 12, to: 20.5, say: 'Gumboots on. Tail out.', hop: 19 },
  { level: 7, from: 36, to: 46, say: 'Hitch a ride on an emu' },
  { level: 9, from: 5, x: 2.4, wait: 2.2, say: 'Take on three big bosses' },
  { level: 2, from: 4, wait: 1.5, say: 'Outrun the harvester' },
  { level: 6, from: 24, to: 33.5, say: 'Mind the drop bears' },
  { level: 13, from: 3, to: 9.5, say: 'Fifteen levels, three worlds' },
  { level: 3, from: 38, to: 42.5, say: 'Dodge the live wires' },
  { level: 11, from: 29, to: 33.5, say: 'Chunky pixels, like the old days' },
];
const CSS = '#say { position: absolute; left: 0; right: 0; bottom: 5.5vh; text-align: center; font: 7.4vh/1 Chunk; color: #ffd426; paint-order: stroke; -webkit-text-stroke: 1.9vh #1c0f2e; text-shadow: 0 .9vh 0 #1c0f2e; } #hint { display: none !important; } #hud { zoom: 1.15; }';
const save = (p, name) => p.screenshot(name === 'banner' ? { path: path.join(STORE, 'banner.png') } : { path: path.join(STORE, name + '.jpg'), quality: 86 });
async function shots(kind, list, width, height) {
  const g = await L.open({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: 'no-preference' }), p = g.page; await p.addStyleTag({ content: CSS });
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'say'; document.body.append(d); });
  for (const s of list) {
    if (one && SHOTS[one - 1] !== s) continue;
    await p.evaluate(t => { document.getElementById('say').textContent = t; }, s.say); await L.visit(p, s.level, s.from, s.x || 0, s.y || 0, 50);
    if (s.wait) { const t = await p.evaluate(() => gus.world.time); await p.waitForFunction(t => gus.world.time > t, t + s.wait, { timeout: 40000 }); }
    else { await p.keyboard.down('ArrowUp'); if (s.hop) { await p.waitForFunction(at => gus.world.player.s > at, s.hop, { timeout: 40000 }); await p.keyboard.press('Space'); } await p.waitForFunction(at => gus.world.player.s > at, s.to, { timeout: 40000 }); }
    await save(p, `${kind}-${SHOTS.indexOf(s) + 1}`); await p.keyboard.up('ArrowUp');
  }
  if (g.errors.length) throw new Error(g.errors.join()); await g.close();
}
async function banner() {
  const g = await L.open({ viewport: { width: 1024, height: 500 } }), p = g.page;
  await p.addStyleTag({ content: '#title .menu { display: none } #title { justify-content: center; padding-left: 64px } .logo { font-size: 116px }' }); await p.evaluate(() => { View.title(1.5); View.cut(); }); await p.waitForTimeout(1200); await save(p, 'banner'); await g.close();
}
(async () => {
  fs.mkdirSync(STORE, { recursive: true }); const jobs = { phone: [() => shots('phone', SHOTS.slice(0, 3), 960, 540), () => shots('phone', SHOTS.slice(3, 6), 960, 540), () => shots('phone', SHOTS.slice(6), 960, 540)], tablet: [() => shots('tablet', SHOTS.slice(0, 2), 1024, 768), () => shots('tablet', SHOTS.slice(2, 4), 1024, 768)], banner: [banner] };
  for (const k of Object.keys(jobs)) if (!only || only === k) await Promise.all(jobs[k].map(f => f()));
})().catch(e => { console.error(e); process.exit(1); });
