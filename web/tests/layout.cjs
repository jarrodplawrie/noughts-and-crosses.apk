// The layout on every size of screen, light and dark, at five points in a game: nothing cut off, off-screen or too small to tap.
const { serve, chromium, phone, ok, done, SHOTS } = require('./lib.cjs');
const SIZES = [
  [390, 664],
  [390, 600],
  [390, 570],
  [390, 540],
  [390, 500],
  [375, 560],
  [360, 640],
  [360, 560],
  [320, 480],
  [412, 780],
  [430, 850],
  [720, 800],
  [820, 1180],
  [844, 340],
  [700, 320],
  [1200, 800],
  [1600, 900],
];
(async () => {
  const srv = await serve(),
    b = await chromium.launch();
  const one = async ([w, h], theme) => {
    const p = await phone(b, {
      viewport: { width: w, height: h },
      colorScheme: theme,
      deviceScaleFactor: theme === 'dark' ? 1 : 2,
      isMobile: w < 800,
      hasTouch: true,
    });
    const out = [];
    for (const st of ['start', 'mine', 'waiting', 'won', 'sent']) {
      await p.goto('about:blank');
      await p.goto(
        srv.url +
          {
            start: '',
            mine: '#xo-t9k2ab-x-408-2-1-3',
            waiting: '#xo-t9k2ab-x-408-2-1-3',
            won: '#xo-t9k2ab-x-40286-2-1-3',
            sent: '#xo-t9k2ac-x-4081-2-1-3',
          }[st],
      );
      await p.evaluate(() => document.fonts.ready);
      if (st === 'waiting') await p.tap('#c2');
      if (st === 'sent') await p.tap('#c7');
      await p.waitForTimeout(st === 'start' || st === 'mine' ? 60 : 720);
      const m = await p.evaluate(() => {
        const vis = (e) => e.offsetWidth > 0,
          r = (e) => e.getBoundingClientRect(),
          W = innerWidth;
        const words = [...document.querySelectorAll('.btn span,.choice span,.name span,#says,#note')].filter(vis);
        return {
          over: document.documentElement.scrollWidth - W,
          scroll: document.documentElement.scrollHeight - innerHeight,
          board: r(document.getElementById('board')).width,
          fits: r(document.getElementById('board')).bottom <= innerHeight + 1 && r(document.getElementById('board')).top >= 0,
          cut: words
            .filter((e) => e.closest('.btn,.choice') && r(e).width > r(e.closest('.btn,.choice')).width - 4)
            .map((e) => e.textContent),
          out: words.filter((e) => r(e).left < 0 || r(e).right > W + 0.5).map((e) => e.textContent),
          wraps: words.filter((e) => r(e).height > parseFloat(getComputedStyle(e).fontSize) * 1.9).map((e) => e.textContent),
          font: document.fonts.check('20px Hand') && document.fonts.check('20px Digits'),
          small: [...document.querySelectorAll('.btn,.choice,#cells button')]
            .filter(vis)
            .filter((e) => r(e).height < 44 || r(e).width < 44).length,
          squares: (() => {
            const g = getComputedStyle(document.getElementById('page')),
              q = parseFloat(g.getPropertyValue('--sq')),
              a = r(document.getElementById('board')),
              o = r(document.getElementById('page'));
            return Math.abs((((a.left - o.left - parseFloat(g.getPropertyValue('--ox'))) % q) + q) % q) % q < 1.01;
          })(),
        };
      });
      out.push({ st, ...m });
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/${w}x${h}-${theme}-${st}.png` });
    }
    const bad = out.filter((o) => o.over > 0 || o.cut.length || o.out.length || !o.font || o.small || !o.fits);
    ok(
      `${w}x${h} ${theme}  board ${[...new Set(out.map((o) => o.board))].join('/')}  scroll ${out.map((o) => o.scroll).join('/')}  wraps ${[...new Set(out.flatMap((o) => o.wraps))].join('; ') || 'none'}`,
      !bad.length,
      bad,
    );
    ok(`${w}x${h} ${theme} no errors`, !p.errors.length, p.errors.join());
    await p.context().close();
  };
  const jobs = SIZES.flatMap((z) => [
    [z, 'light'],
    [z, 'dark'],
  ]);
  await Promise.all(
    [0, 1, 2, 3, 4].map(async () => {
      while (jobs.length) await one(...jobs.shift());
    }),
  );
  await b.close();
  srv.close();
  done();
})().catch((e) => {
  console.error('CRASH', e);
  process.exit(1);
});
