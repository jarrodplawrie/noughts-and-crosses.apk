// node tests/play.cjs [folder for screenshots] : plays the real page in Chromium with real key presses and clicks.
const { chromium } = require('playwright'), assert = require('assert'), path = require('path');
const shots = process.argv[2], url = 'file://' + path.join(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), errors = [];
  const shot = (p, n) => shots && p.screenshot({ path: path.join(shots, n + '.png') });
  const sizes = { phone: [390, 844], small: [360, 640], side: [844, 390], pane: [720, 800], wide: [1280, 800] };
  const run = async ([name, [width, height]]) => {
    const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1 })).newPage();
    p.on('pageerror', e => errors.push(name + ': ' + e.message)); p.on('console', m => m.type() === 'error' && errors.push(name + ': ' + m.text()));
    await p.goto(url); await p.waitForTimeout(500); await shot(p, name + '-title');
    const J = f => p.evaluate(f);
    await p.click('#play'); await p.waitForTimeout(200);
    // the first game opens with the instructions, read out and marked as they are read
    assert.equal(await p.textContent('#sheet h2'), 'How to play'); await p.waitForSelector('.how .reading'); await shot(p, name + '-how'); await p.click('#sheet > .main');
    assert.equal(await J(() => JustIs.mode), 'walk');
    // really walk to the first person
    await p.keyboard.down('ArrowRight'); await p.waitForFunction(() => /^Help/.test(document.getElementById('act').textContent), null, { timeout: 20000 }); await p.keyboard.up('ArrowRight');
    await shot(p, name + '-walk');
    await p.keyboard.press('Space'); await p.waitForSelector('.quote.reading'); await p.waitForTimeout(300); await shot(p, name + '-talk');
    { const who = await p.textContent('#sheet h2'); assert((await J(() => Voice.log.at(-1))).startsWith(who + '|'), 'people speak for themselves'); }
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#sheet button')].every(x => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && x.scrollWidth <= x.clientWidth + 1; }));
    assert(await fits(), name + ' sheet fits');
    const pick = kind => p.evaluate(k => { const s = JustIs.S, h = document.querySelector('#sheet h2').textContent, c = Rules.cases.find(c => c.who === h); [...document.querySelectorAll('.opts button')].find(x => x.textContent === (k === 'miss' ? c.miss[0][0] : c[k][0]) )?.click(); }, kind);
    if (name === 'phone') { // hear a whole conversation through to the last choice, in order
      await p.waitForFunction(() => document.querySelector('.opts button:last-child').classList.contains('reading'), null, { timeout: 60000 }); await shot(p, name + '-reading');
      await p.click('.again'); await p.waitForSelector('.quote.reading'); }
    await pick('miss'); await pick('right'); await p.waitForTimeout(300); await shot(p, name + '-right');
    assert(await p.locator('.good').count()); await p.click('#sheet .main');
    // jump to a breakage and mend it with the button
    const go = k => p.evaluate(k => { const i = Rules.left(JustIs.S).find(i => i.kind === k); JustIs.S.a = i.a; }, k);
    await go('broken'); await p.waitForTimeout(150); await shot(p, name + '-broken'); await p.keyboard.press('Space'); await p.waitForTimeout(400); await shot(p, name + '-repair');
    await p.evaluate(() => new Promise(r => { const f = () => Math.abs(JustIs.needle.x - .5) < .04 ? (document.querySelector('#sheet .main').click(), r()) : requestAnimationFrame(f); f(); }));
    assert(await p.locator('.good').count(), 'mended'); await p.click('#sheet .main');
    await go('litter'); await p.waitForTimeout(100); const l = await J(() => JustIs.S.items.filter(i => i.kind === 'litter').length); await p.click('#act'); assert.equal(await J(() => JustIs.S.items.filter(i => i.kind === 'litter').length), l - 1);
    // do wrong, then see the apology next day
    await go('person'); await p.waitForTimeout(100); await p.click('#act'); const before = await J(() => JustIs.S.trust); await pick('wrong'); assert(await J(() => JustIs.S.trust) < before); await p.waitForTimeout(250); await shot(p, name + '-wrong'); await p.click('#sheet .main');
    await J(() => { JustIs.S.t = .93; JustIs.S.a = 4.72; }); await p.waitForTimeout(150); await shot(p, name + '-dusk'); await J(() => { JustIs.S.t = .999; }); await p.waitForSelector('.lines'); await p.waitForTimeout(300); await shot(p, name + '-evening'); assert(await fits());
    await p.click('#sheet .main'); await J(() => { JustIs.S.coins = 400; }); await p.waitForTimeout(300); await shot(p, name + '-shop'); assert(await fits());
    await p.click('#sheet > .main'); await go('sorry'); await p.waitForTimeout(150); await p.click('#act'); await p.click('.opts button'); assert.equal(await J(() => JustIs.S.grudges.length), 0); await p.click('#sheet .main');
    // both ends of the world
    await J(() => { const s = JustIs.S; s.trust = 5; for (const k in s.m) s.m[k] = 8; s.a = 1.5; }); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(400); await shot(p, name + '-bad'); await p.keyboard.up('ArrowLeft');
    await J(() => { const s = JustIs.S; s.trust = 100; for (const k in s.m) s.m[k] = 100; s.a = 3.1; for (const q of Rules.PROJECTS) s.owned[q.id] = true; s.items = []; }); await p.waitForTimeout(800); await shot(p, name + '-good');
    assert.equal(await p.textContent('#act'), 'Finish the day'); await p.click('#act'); await p.click('#sheet .main'); await p.waitForTimeout(300); assert.match(await p.textContent('#sheet h2'), /just is/); await shot(p, name + '-win');
    await p.reload(); await p.waitForTimeout(200); assert.match(await p.textContent('#play'), /Carry on/); await p.click('#play'); assert.equal(await J(() => JustIs.mode), 'evening');
    await p.click('#sheet > .main'); assert.equal(await J(() => JustIs.mode), 'walk');
    // switching it off stops it, and it stays off
    await J(() => { JustIs.S.items = []; }); await p.click('#aloud'); const quiet = await J(() => Voice.log.length); await p.waitForTimeout(500); assert.equal(await J(() => Voice.log.length), quiet);
    await p.reload(); assert.equal(await J(() => Voice.on), false); await p.click('#read'); await p.waitForSelector('.name .reading'); assert.equal(await J(() => Voice.on), true);
    const missing = await J(() => Voice.missing); assert.deepEqual(missing, []);
    console.log(name, 'ok'); await p.close();
  };
  // Sizes don't depend on each other, so they share the work: three at a time, or fewer on a small computer.
  const queue = Object.entries(sizes), lanes = Math.max(1, Math.min(3, require('os').cpus().length - 1));
  await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) await run(queue.shift()); }));
  await b.close(); assert.deepEqual(errors, []); console.log('play ok');
})().catch(e => { console.error(e); process.exit(1); });
