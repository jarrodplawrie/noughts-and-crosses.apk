// Serves the game folder and opens it in Chromium, for the browser tests.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../game'), TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
exports.serve = () => new Promise(ok => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0, () => ok(s)); });
exports.open = async (o = {}) => {
  const server = await exports.serve(), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 860, height: 400 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }, o)), page = await ctx.newPage(), errors = []; page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(String(e.stack || e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${server.address().port}/`); await page.waitForFunction(() => window.gus && gus.world, null, { timeout: 20000 });
  return { page, errors, browser, ctx, close: async () => { await browser.close(); server.close(); } };
};
/** Jumps into a level and stands Gus at a spot. */
exports.visit = async (page, i, s, x = 0, y = 0, wait = 700) => {
  await page.evaluate(n => { if (gus.state !== 'play' || gus.at !== n) { gus.enter(n); gus.at = n; } }, i);
  await page.waitForFunction(() => gus.state === 'play', null, { timeout: 20000 });
  await page.evaluate(([s, x, y]) => { const w = gus.world, p = w.player; w.god = true; Object.assign(p, { s, x, y, vy: 0, vs: 0, vx: 0, groundY: y, state: 'play' }); View.cut(); gus.fade = 0; }, [s, x, y]);
  await page.waitForTimeout(wait);
};
