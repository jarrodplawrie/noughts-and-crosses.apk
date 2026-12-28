// Shared by the tests: serves the page, opens phone-sized browsers on it and reads what they show.
const { chromium } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path');
exports.FILE = path.join(__dirname, '../index.html');
exports.SHOTS = process.env.SHOTS ? path.join(__dirname, 'shots') : '';
if (exports.SHOTS) fs.mkdirSync(exports.SHOTS, { recursive: true });
// The page is served with its own address changed to this server's, so the links it makes open here.
exports.serve = () =>
  new Promise((r) => {
    const s = http.createServer((q, a) => {
      const base = `http://localhost:${s.address().port}/`;
      a.setHeader('content-type', 'text/html; charset=utf-8');
      a.end(fs.readFileSync(exports.FILE, 'utf8').replace(/const PAGE = '[^']*'/, `const PAGE = '${base}'`));
    });
    s.listen(0, () => r({ url: `http://localhost:${s.address().port}/`, close: () => s.close() }));
  });
exports.chromium = chromium;
exports.phone = async (browser, opt = {}) => {
  const c = await browser.newContext({
    viewport: { width: 390, height: 664 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
    ...opt,
  });
  if (!opt.noClip) await c.grantPermissions(['clipboard-read', 'clipboard-write']);
  if (opt.init) await c.addInitScript(opt.init);
  const p = await c.newPage();
  p.setDefaultTimeout(4000);
  const tap = p.tap.bind(p);
  p.tap = (q, o = {}) => tap(q, /^#c\d$/.test(q) ? { force: true, ...o } : o);
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  return p;
};
exports.see = (p) =>
  p.evaluate(() => {
    const t = (i) => document.getElementById(i),
      vis = (i) => !t(i).hidden && t(i).offsetWidth > 0;
    return {
      board: [...document.querySelectorAll('#cells button')]
        .map((b) => ({ cross: 'x', nought: 'o', empty: '.' })[b.getAttribute('aria-label').split(', ')[2]])
        .join(''),
      says: t('says').textContent,
      heard: t('heard').textContent,
      note: vis('note') ? t('note').textContent : '',
      left: t('left').innerText.replace(/\s+/g, ' ').trim(),
      draws: t('middle').innerText.replace(/\s+/g, ' ').trim(),
      right: t('right').innerText.replace(/\s+/g, ' ').trim(),
      leftMark: (t('left').className.match(/ (x|o)\b/) || [])[1] || '',
      turn: t('left').classList.contains('turn') ? 'left' : t('right').classList.contains('turn') ? 'right' : '',
      buttons: ['copy', 'again', 'paste', 'reset'].filter(vis).map((i) => t(i).innerText.trim()),
      mode: document.querySelector('[name=opponent]:checked')?.value,
      phones: vis('phones') ? document.querySelector('[name=phones]:checked')?.value : '',
      hash: location.hash,
      swipes: t('swipes').children.length,
    };
  });
let fail = 0;
exports.ok = (n, c, x = '') => {
  if (!c) fail++;
  console.log(
    (c ? 'ok   ' : 'FAIL ') + n + (!c && x !== '' ? '\n       got ' + (typeof x === 'string' ? x : JSON.stringify(x)) : ''),
  );
};
exports.done = () => process.exit(fail ? 1 : 0);
