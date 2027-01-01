// Drives the real game in Chromium: menus, keys, touch, losing, winning, saving and screen sizes.
//   node browser.cjs [part]      parts: flow worlds shop levels touch sizes; all of them if none is named
const L = require('./lib.cjs'), only = process.argv[2]; let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok' : 'FAIL'} ${what}`); if (!ok) bad++; };
const until = (page, f, a, ms = 15000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const SMALL = [[640, 360], [667, 375], [740, 360], [844, 390], [932, 430], [360, 740], [390, 844]];
/** Stands in for the Android app. What Google Play last said is in window.play, and presses are counted in window.asked. */
const APP = play => { window.play = play; window.asked = []; window.Native = { buzz() {}, shop: () => JSON.stringify(window.play), buy: () => { window.asked.push('buy'); }, restore: () => { window.asked.push('restore'); } }; };
const LOCKED = { owned: false, pending: false, price: '', note: '' };
const parts = {
  async flow() {
    const g = await L.open(), p = g.page;
    check(await p.isVisible('#title') && !(await p.isVisible('#hud')), 'opens on the title');
    await p.click('[data-go=start]'); check(await p.isVisible('#map') && await p.locator('.spot:not([disabled])').count() === 1, 'map shows one open level');
    await p.click('.spot'); check(await until(p, () => gus.state === 'play'), 'first level starts');
    await p.keyboard.down('ArrowUp'); check(await until(p, () => gus.world.player.s > 7), 'up arrow runs forward'); await p.keyboard.press('Space'); check(await until(p, () => gus.world.player.y > .8), 'space jumps'); await p.keyboard.up('ArrowUp');
    await until(p, () => gus.world.player.ground); await p.evaluate(() => { const w = gus.world; Object.assign(w.player, { s: 18.9, x: 0, y: 0, vs: 0 }); w.player.face = 0; }); await p.keyboard.press('x'); check(await until(p, () => gus.world.pots > 0), 'X smashes a pot');
    await p.keyboard.press('Escape'); const at = await p.evaluate(() => gus.world.time); await p.waitForTimeout(400); check(await p.isVisible('#pause') && at === await p.evaluate(() => gus.world.time), 'Esc pauses');
    await p.click('#pause [data-go=options]'); await p.click('[data-opt=tv]'); check(await p.evaluate(() => JSON.parse(localStorage['gumboot-gus-1']).opt.tv), 'options are saved'); await p.click('[data-go=closeoptions]'); await p.click('[data-go=resume]');
    /* Lose a life in the gloop, then come back at the bell. */
    await p.evaluate(() => { const w = gus.world; Object.assign(w.player, { s: 81, x: 0, y: 0, vy: 0 }); }); check(await until(p, () => gus.world.check), 'bell saves progress');
    await p.evaluate(() => Object.assign(gus.world.player, { s: 74, x: 3, y: 0, vy: 0, vs: 0 })); check(await until(p, () => gus.world.player.state === 'dead' && gus.world.player.how === 'gloop'), 'gloop is deadly');
    check(await until(p, () => gus.world.player.state === 'play' && gus.world.deaths === 1) && Math.abs(await p.evaluate(() => gus.world.player.s) - 81.5) < .6 && await p.evaluate(() => gus.save.lives) === 4, 'comes back at the bell, one life down');
    await p.evaluate(() => Object.assign(gus.world.player, { s: 239.6, x: 0, y: 0, vy: 0, face: 0 })); await p.keyboard.press('x'); check(await until(p, () => gus.world.won), 'valve ends the level');
    check(await until(p, () => gus.state === 'results'), 'results appear'); check(await p.evaluate(() => gus.save.open) === 2, 'next level unlocks');
    await p.click('[data-go=next]'); check(await until(p, () => gus.state === 'play' && gus.world.L.look.back === 'mine'), 'second level starts');
    await p.evaluate(() => { gus.save.lives = 0; gus.world.player.die('fall'); }); check(await until(p, () => gus.state === 'over'), 'no lives left ends the game'); await p.click('[data-go=continue]'); check(await until(p, () => gus.state === 'play' && gus.save.lives === 5), 'and it can be tried again');
    await p.reload(); await until(p, () => window.gus && gus.world); check(await p.evaluate(() => gus.save.open) === 2, 'progress survives a restart');
    check(!g.errors.length, 'no errors ' + g.errors.slice(0, 3)); await g.close();
  },
  /** The three bosses, what is said after each, and the map that joins them up. */
  async worlds() {
    const g = await L.open(), p = g.page, title = () => p.textContent('#ending h2');
    for (const [i, who, say] of [[4, 'The Baron', 'He got away!'], [9, 'Sir Snips', 'Out of the wash!'], [14, 'The Baron', 'The water runs clear!']]) {
      await p.evaluate(i => { gus.enter(i); }, i); await until(p, () => gus.state === 'play'); check(await p.textContent('#boss span') === who && await p.locator('#boss i:not(.gone)').count() === (i === 14 ? 6 : 4), `${who} has a name and a full bar`);
      await p.evaluate(() => { gus.world.god = true; gus.world.boss.hp = 1; gus.world.boss.hurt(); }); check(await until(p, () => gus.world.ents.some(e => e.constructor.name === 'Valve'), null, 20000), `beaten ${who} leaves the valve`);
      await p.evaluate(() => Object.assign(gus.world.player, { s: gus.world.ents.find(e => e.constructor.name === 'Valve').s - 1.4, x: 0, y: 0, face: 0 })); await p.keyboard.press('x'); check(await until(p, () => gus.state === 'results'), 'and the valve ends it');
      await p.click('[data-go=next]'); check(await p.isVisible('#ending') && await title() === say, `"${say}"`); await p.click('[data-go=onward]');
      if (i < 14) check(await until(p, i => gus.state === 'play' && gus.world.L.tune === (i === 4 ? 'beach' : 'drains'), i), 'then straight on to the next world'); else check(await p.isVisible('#map') && await p.locator('.spot').count() === 5, 'then back to the map');
    }
    await p.click('#worlds button:nth-child(1)'); check(await p.textContent('.spot span') !== 'Locked' && (await p.textContent('.spot')).startsWith('Reedy Creek'), 'worlds can be picked');
    /* Someone who finished the game when it had five levels. */
    await p.evaluate(() => { localStorage['gumboot-gus-1'] = JSON.stringify({ open: 5, lives: 7, bank: 12, best: { yard: { time: 50, dry: true } }, opt: { music: false, sfx: true, chunky: true, tv: false, ruby: false } }); }); await p.reload(); await until(p, () => window.gus && gus.world);
    check(await p.evaluate(() => gus.save.open === 6 && gus.save.lives === 7 && gus.save.opt.music === false), 'an old save carries on at level six'); await p.click('[data-go=start]'); check((await p.textContent('.spot.new')).startsWith('Crabapple Jetty'), 'and the map opens there');
    /* Rewards. */
    await p.evaluate(() => { for (const L of LEVELS) gus.save.best[L.id] = { time: 9, pots: true, dry: true, fast: true }; gus.map(); }); check(/All 45 badges/.test(await p.textContent('#tally')), 'all 45 badges are counted'); await p.click('#map [data-go=title]'); await p.click('#title [data-go=options]'); await p.click('[data-opt=ruby]'); await p.click('[data-opt=opal]');
    check(await p.evaluate(() => View.boots === 'opalLeg' && gus.save.opt.opal && !gus.save.opt.ruby), 'opal gumboots replace the ruby ones'); check(!g.errors.length, 'no errors ' + g.errors.slice(0, 3)); await g.close();
  },
  /** The copy on Google Play: the first world is free, and one payment opens the other two. */
  async shop() {
    const g = await L.open(), p = g.page, big = () => p.textContent('#shop .big'), shown = s => p.isVisible(s), news = o => p.evaluate(o => { Object.assign(window.play, o); window.gameShop(); }, o);
    await p.click('[data-go=options]'); check(!(await shown('#toprivacy')), 'nothing is sold outside Google Play'); await p.evaluate(() => { gus.save.open = 15; gus.enter(14); }); check(await until(p, () => gus.state === 'play' && gus.world.L.tune === 'last'), 'and there every level opens');
    await p.addInitScript(APP, LOCKED); await p.evaluate(() => localStorage.clear()); await p.reload(); await until(p, () => window.gus && gus.world);
    await p.click('[data-go=start]'); check(await p.locator('.spot:not([disabled])').count() === 1 && !(await p.locator('.sale').count()), 'the first world is not for sale');
    await p.click('#worlds button:nth-child(3)'); check(await p.locator('.sale:not([disabled])').count() === 5 && /The Last Stand/.test(await p.textContent('#cards')) && await p.evaluate(() => !gus.world.boss), 'the third world is shown as part of the full game');
    await p.click('.sale >> nth=4'); check(await shown('#shop') && await p.isDisabled('#shop .big'), 'picking one opens the shop, which waits for a price'); check(await p.evaluate(() => gus.state) === 'shop', 'and not the level');
    await news({ note: 'offline' }); check(await big() === 'Try again' && /not answering/.test(await p.textContent('#shopnote')), 'offline says so'); await p.click('#shop .big'); check(await p.evaluate(() => asked.join()) === 'buy', 'and can be tried again');
    await news({ note: '', price: 'A$4.99' }); check(await big() === 'Unlock for A$4.99' && !(await shown('#shopnote')), 'the price is the one Google Play gives'); await p.click('#shop .big'); check(await p.evaluate(() => asked.join()) === 'buy,buy', 'the button buys');
    await news({ note: 'failed' }); check(/did not go through/.test(await p.textContent('#shopnote')) && await big() === 'Unlock for A$4.99', 'a failed payment says so and can be tried again');
    await p.click('[data-go=restore]:not(.big)'); await news({ note: 'none' }); check(await p.evaluate(() => asked.join()) === 'buy,buy,restore' && /has not bought it/.test(await p.textContent('#shopnote')), 'an old purchase can be looked for');
    await news({ pending: true, note: '' }); check(!(await shown('#shop .big')) && /waiting for your payment/.test(await p.textContent('#shopnote')), 'a slow payment waits');
    await p.keyboard.press('Escape'); check(await shown('#map') && await p.evaluate(() => { gus.enter(5); return gus.state; }) === 'shop', 'and opens nothing until it clears');
    await news({ owned: true, pending: false }); check(/all yours/.test(await p.textContent('#shop h2')) && await big() === 'Back to the map' && await p.locator('#shop button:visible').count() === 1, 'once paid it says thank you'); await p.click('#shop .big');
    await p.click('#worlds button:nth-child(2)'); check(!(await p.locator('.sale').count()) && await p.locator('.spot[disabled]').count() === 5, 'paying skips no levels');
    /* Beating the first boss without having paid. */
    await news({ owned: false, price: '$3.99' }); await p.evaluate(() => { gus.enter(4); }); await until(p, () => gus.state === 'play'); await p.evaluate(() => { gus.results(); }); check(await p.evaluate(() => gus.save.open) === 6, 'beating the Baron still counts'); await p.click('[data-go=next]'); await p.click('[data-go=onward]'); check(await shown('#shop') && await big() === 'Unlock for $3.99', 'the story leads to the shop');
    await p.click('#shop [data-go=map]:not(.big)'); check(await shown('#map') && (await p.textContent('.spot')).startsWith('Reedy Creek'), 'not now goes back to the first world'); await p.click('.spot'); check(await until(p, () => gus.state === 'play'), 'which can be played for ever');
    await p.evaluate(() => gus.enter(5)); await news({ owned: true }); check(await big() === 'Play', 'buying there'); await p.click('#shop .big'); check(await until(p, () => gus.state === 'play' && gus.world.L.tune === 'beach'), 'goes straight into the next world');
    await p.keyboard.press('Escape'); await p.click('#pause [data-go=options]'); const at = await p.evaluate(() => gus.world.time); await p.click('#toprivacy'); await p.waitForTimeout(300); check(/collects nothing/.test(await p.textContent('#privacy')) && at === await p.evaluate(() => gus.world.time), 'the privacy page opens with the game still paused');
    await p.keyboard.press('Escape'); check(await shown('#options'), 'back goes to options'); await p.click('[data-go=closeoptions]'); check(await shown('#pause'), 'and from there to where it was opened');
    /* Money given back: the next level asked for is locked again. */
    await news({ owned: false }); check(await p.evaluate(() => { gus.enter(5); return gus.state; }) === 'shop' && await p.evaluate(() => gus.save.open) === 6, 'a refund locks the worlds and keeps the progress'); check(!g.errors.length, 'no errors ' + g.errors.slice(0, 3)); await g.close();
  },
  /** Every level loads, draws along its whole length and has words for its hints. */
  async levels() {
    const g = await L.open({ viewport: { width: 480, height: 270 } }), p = g.page, n = await p.evaluate(() => LEVELS.length); check(n === 15, n + ' levels');
    for (let i = 0; i < n; i++) {
      await p.evaluate(i => gus.enter(i), i); const ok = await until(p, () => gus.state === 'play');
      const bad = await p.evaluate(async i => { const w = gus.world, out = [], L = LEVELS[i], end = w.boss ? 14 : w.ents.find(e => e.constructor.name === 'Valve').s; w.god = true; for (const h of w.L.hints) { w.say(h.t); if (document.getElementById('hint').textContent === h.t) out.push('no words for ' + h.t); } if (!Sound.SONGS[w.L.tune]) out.push('no tune'); if (!L.done || !L.tip || !L.par) out.push('not fully described'); for (let k = 0; k < 9; k++) { const s = 1 + (end - 2) * k / 8; Object.assign(w.player, { s, x: 0, y: Math.max(0, w.groundAt(s, 0, 40)), vy: 0, state: 'play' }); View.cut(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); } return out; }, i);
      check(ok && !bad.length && !g.errors.length, `${i + 1}. ${await p.evaluate(i => LEVELS[i].name, i)} ${bad} ${g.errors.splice(0, 3)}`);
    }
    const bars = await p.evaluate(() => Object.entries(Sound.SONGS).flatMap(([n, s]) => s.parts.flatMap(q => q.bars.filter(b => b.length !== 16).map(() => n + ' ' + q.inst)))); check(!bars.length, 'every bar of every tune has sixteen places ' + bars); await g.close();
  },
  async touch() {
    const g = await L.open({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true }), p = g.page, cdp = await g.ctx.newCDPSession(p);
    const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
    await p.tap('[data-go=start]'); await p.tap('.spot'); await until(p, () => gus.state === 'play'); check(await p.isVisible('#b-jump') && await p.isVisible('#stick'), 'touch controls show');
    await T('touchStart', [[120, 250, 1]]); await T('touchMove', [[120, 190, 1]]); check(await until(p, () => gus.world.player.s > 6), 'thumb stick runs'); const B = await p.locator('#b-jump').boundingBox(), bx = B.x + B.width / 2, by = B.y + B.height / 2;
    await T('touchStart', [[120, 190, 1], [bx, by, 2]]); check(await until(p, () => gus.world.player.y > .8), 'jumps while running, two thumbs at once'); await T('touchEnd', [[120, 190, 1]]); await T('touchEnd', []);
    const s = await p.evaluate(() => gus.world.player.s); await p.waitForTimeout(700); const s2 = await p.evaluate(() => gus.world.player.s); await p.waitForTimeout(300); check(Math.abs(await p.evaluate(() => gus.world.player.s) - s2) < .05, 'stops when the thumb lifts');
    await p.tap('#h-pause'); check(await p.isVisible('#pause') && !(await p.isVisible('#touch')), 'pause button works'); check(!g.errors.length, 'no errors ' + g.errors.slice(0, 3)); await g.close();
  },
  async sizes() {
    const g = await L.open(), p = g.page; await p.evaluate(APP, LOCKED);
    for (const [w, h] of [[640, 320], [740, 360], [932, 430], [1280, 800], [1024, 768], [360, 640], [412, 915], [800, 1280]]) {
      await p.setViewportSize({ width: w, height: h });
      for (const id of ['title', 'map', 'pause', 'options', 'results', 'over', 'ending0', 'ending1', 'ending2', 'privacy', 'shop', 'shop offline', 'shop none', 'shop pending', 'shop owned']) {
        const why = await p.evaluate(id => { if (id === 'map') gus.map(); else if (id.startsWith('ending')) { gus.story(+id[6]); id = 'ending'; } else if (id.startsWith('shop')) { const k = id.split(' ')[1]; Object.assign(window.play, { owned: k === 'owned', pending: k === 'pending', note: k === 'offline' || k === 'none' ? k : '', price: k === 'offline' ? '' : 'Rp 79.000,00' }); window.play.owned ? window.gameShop() : gus.enter(5); id = 'shop'; } else gus.go(id); const s = document.getElementById(id), out = []; for (const e of s.querySelectorAll('button,h1,h2,p')) { if (!e.offsetParent) continue; const r = e.getBoundingClientRect(); if (r.left < -2 || r.right > innerWidth + 2) out.push(`${e.textContent.trim().slice(0, 14)} sticks out sideways`); } const bs = [...s.querySelectorAll('button')].filter(b => b.offsetParent); for (const b of bs) if (b.getBoundingClientRect().height < 40) out.push(b.textContent + ' is too small'); if (s.scrollHeight > s.clientHeight + 2 && !['map', 'options'].includes(id)) out.push('needs scrolling'); return out; }, id);
        if (why.length) check(false, `${w}x${h} ${id}: ${why}`);
      }
    }
    check(true, 'menus fit 8 screen sizes unless listed above');
    /* On a phone, nothing drawn over the boss fight may cover anything else. */
    const t = await L.open({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true });
    for (const [boss, w, h] of [4, 9, 14].flatMap(i => SMALL.map(z => [i, ...z]))) {
      if (t.at !== boss) { t.at = boss; await L.visit(t.page, boss, 5, 0, 0, 900); } await t.page.evaluate(() => gus.world.say(gus.world.L.hints[0].t, 30));
      await t.page.setViewportSize({ width: w, height: h }); await t.page.waitForTimeout(150);
      const over = await t.page.evaluate(() => { const b = ['h-opals', 'h-pots', 'h-lives', 'h-pause', 'boss', 'hint', 'stick', 'b-jump', 'b-whack'].map(i => [i, document.getElementById(i).getBoundingClientRect()]), out = []; if (b.some(([, r]) => !r.width)) out.push('something is missing'); b.forEach(([m, p], i) => b.slice(i + 1).forEach(([n, q]) => { if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) out.push(m + ' covers ' + n); })); return out; });
      check(!over.length, `boss fight ${boss + 1} is clear at ${w}x${h} ${over}`);
    }
    await t.close(); check(!g.errors.length, 'no errors ' + g.errors.slice(0, 3)); await g.close();
  },
};
(async () => { for (const n of Object.keys(parts)) if (!only || only === n) await parts[n](); process.exit(bad ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
