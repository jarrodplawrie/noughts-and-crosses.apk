// The same page in WebKit, the engine behind Safari and every in-app browser on an iPhone. Two separate browsers stand in for two phones.
const { spawn } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  { serve, ok, done, SHOTS } = require('./lib.cjs'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const MB = process.env.MINIBROWSER || '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser',
  kids = [],
  home = fs.mkdtempSync(path.join(os.tmpdir(), 'webkit-test-'));
const env = {
  ...process.env,
  LIBGL_ALWAYS_SOFTWARE: '1',
  WEBKIT_DISABLE_DMABUF_RENDERER: '1',
  GTK_A11Y: 'none',
  NO_AT_BRIDGE: '1',
  GDK_BACKEND: 'x11',
};
const run = (c, a, o = {}) => {
  const k = spawn(c, a, { stdio: 'ignore', env, ...o });
  kids.push(k);
  return k;
};
// Waits for something to become true, however busy the machine is.
const until = async (what, test) => {
  for (let i = 0; i < 150; i++) {
    if (await test()) return;
    await wait(100);
  }
  throw Error('gave up waiting: ' + what);
};
const quit = async () => {
  for (const k of kids.reverse()) k.kill('SIGTERM');
  await wait(300);
  fs.rmSync(home, { recursive: true, force: true });
};
const browser = async (n) => {
  const disp = ':' + (90 + n),
    port = 4470 + n;
  run('Xvfb', [disp, '-screen', '0', '1300x1000x24', '-nolisten', 'tcp']);
  await until('screen ready', () => fs.existsSync('/tmp/.X11-unix/X' + (90 + n)));
  run('WebKitWebDriver', ['--port=' + port], {
    env: {
      ...env,
      DISPLAY: disp,
      XDG_RUNTIME_DIR: fs.mkdtempSync(path.join(home, 'run-')),
      HOME: fs.mkdtempSync(path.join(home, 'home-')),
    },
  });
  await until('browser driver ready', () =>
    fetch(`http://127.0.0.1:${port}/status`).then(
      () => true,
      () => false,
    ),
  );
  const call = async (m, p, b) => {
    const r = await fetch(`http://127.0.0.1:${port}${p}`, {
      method: m,
      body: b ? JSON.stringify(b) : undefined,
      signal: AbortSignal.timeout(15000),
    });
    const j = await r.json();
    if (j.value?.error) throw Error(p.split('/').pop() + ': ' + j.value.error + ' ' + (j.value.message || '').slice(0, 200));
    return j.value;
  };
  const s = await call('POST', '/session', {
      capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: MB, args: ['--automation'] } } },
    }),
    q = '/session/' + s.sessionId;
  const w = {
    version: s.capabilities.browserVersion,
    js: (f, ...a) => call('POST', q + '/execute/sync', { script: `return (${f})(...arguments)`, args: a }),
    go: (u) => call('POST', q + '/url', { url: u }),
    click: async (sel) => {
      const e = await call('POST', q + '/element', { using: 'css selector', value: sel });
      await call('POST', q + '/element/' + Object.values(e)[0] + '/click', {});
    },
    size: (x, y) => call('POST', q + '/window/rect', { width: x, height: y }),
    shot: async (f) => fs.writeFileSync(f, Buffer.from(await call('GET', q + '/screenshot'), 'base64')),
    end: () => call('DELETE', q).catch(() => {}),
  };
  w.see = () =>
    w.js(
      `()=>{const t=i=>document.getElementById(i),vis=i=>!t(i).hidden&&t(i).offsetWidth>0;return{board:[...document.querySelectorAll('#cells button')].map(b=>({cross:'x',nought:'o',empty:'.'})[b.getAttribute('aria-label').split(', ')[2]]).join(''),says:t('says').textContent,note:vis('note')?t('note').textContent:'',left:t('left').textContent.replace(/\\s+/g,' ').trim(),right:t('right').textContent.replace(/\\s+/g,' ').trim(),hash:location.hash,buttons:['copy','again','paste','reset'].filter(vis).map(i=>t(i).textContent.trim()),inner:innerWidth+'x'+innerHeight,over:document.documentElement.scrollWidth-innerWidth,scroll:document.documentElement.scrollHeight-innerHeight,sw:t('swipes').children.length,fonts:document.fonts.check('20px Hand')&&document.fonts.check('20px Digits'),errs:window.__errs||[]}}`,
    );
  return w;
};
(async () => {
  const srv = await serve();
  const [A, B] = await Promise.all([browser(1), browser(2)]);
  console.log('WebKit', A.version, await A.js('()=>navigator.userAgent'));
  const shot = (w, name) => SHOTS && w.shot(`${SHOTS}/${name}.png`);
  const watch = (w) =>
    w.js(
      `()=>{window.__errs=[];addEventListener('error',e=>__errs.push(e.message));addEventListener('unhandledrejection',e=>__errs.push(String(e.reason)))}`,
    );
  await Promise.all(
    [A, B].map(async (w) => {
      await w.size(390, 760);
      await w.go(srv.url);
      await watch(w);
    }),
  );
  let a = await A.see();
  console.log('window', a.inner);
  ok('opens', a.says === 'Your turn' && a.board === '.........' && a.fonts && a.over <= 0, a);
  await shot(A, 'webkit-start');
  await A.click('#c4');
  await until('the computer to reply', async () => (await A.see()).board.includes('o'));
  a = await A.see();
  ok('computer replies', (a.board.match(/o/g) || []).length === 1 && a.says === 'Your turn', a);
  await A.click('#op-friend');
  a = await A.see();
  ok('Friend, two phones', a.note.startsWith('Make a move') && a.board === '.........', a);
  const pass = async (from, to, c) => {
    await from.click('#c' + c);
    await until('the link to be copied', async () => (await from.see()).note.startsWith('Link copied'));
    const s = await from.see();
    await to.go('about:blank');
    await to.go(srv.url + s.hash);
    await watch(to);
    return s;
  };
  let s = await pass(A, B, 4);
  ok('a move copies its link', s.note === 'Link copied. Paste it into Snapchat.', s);
  let b = await B.see();
  ok('friend gets it', b.board === '....x....' && b.says === 'Your turn' && b.left.startsWith('You'), b);
  await wait(500);
  await shot(B, 'webkit-link');
  await pass(B, A, 0);
  await pass(A, B, 2);
  await pass(B, A, 8);
  s = await pass(A, B, 6);
  await wait(900);
  ok('win', s.says === 'You win!' && s.sw === 1 && s.left === 'You1', s);
  await shot(A, 'webkit-won');
  b = await B.see();
  ok('friend sees the win', b.says === 'Friend wins' && b.buttons[0] === 'Play again', b);
  await B.click('#again');
  b = await B.see();
  ok('next round', b.board === '.........' && b.says === 'Your turn', b);
  await B.js(`()=>{document.documentElement.dataset.theme='dark'}`);
  await B.click('#c4');
  await wait(500);
  await shot(B, 'webkit-dark');
  await B.click('#copy');
  await wait(100);
  ok('Copy link says Copied', (await B.js(`()=>document.querySelector('#copy span').textContent`)) === 'Copied');
  await B.js(`()=>{navigator.clipboard.writeText=()=>Promise.reject(Error('no'))}`).catch(() => {});
  await B.click('#paste');
  ok('paste box opens', await B.js(`()=>document.getElementById('ask-paste').open`));
  await wait(150);
  await shot(B, 'webkit-dialog');
  await B.click('#paste-no');
  for (const [n, w] of [
    ['A', A],
    ['B', B],
  ]) {
    const e = (await w.see()).errs;
    ok('no errors on ' + n, !e.length, e);
  }
  await Promise.all([A.end(), B.end()]);
  srv.close();
  await quit();
  done();
})().catch(async (e) => {
  console.error('CRASH', e);
  await quit();
  process.exit(1);
});
