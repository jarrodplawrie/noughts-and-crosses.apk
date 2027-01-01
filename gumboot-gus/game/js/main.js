'use strict';
/* Menus, controls, saving, and the loop that ties the game together. */
(() => {
  const $ = id => document.getElementById(id), DT = 1 / 60, cv = $('screen');
  const SAVE = 'gumboot-gus-1', screens = [...document.querySelectorAll('.screen')];
  let save = { open: 1, lives: 5, bank: 0, best: {}, opt: { music: true, sfx: true, chunky: true, tv: false, ruby: false, opal: false } };
  try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && s.opt) save = Object.assign(save, s, { opt: Object.assign(save.opt, s.opt) }); } catch (e) { /* No storage: play on without saving. */ }
  /* Anyone who finished the first five levels before there were more can go straight on. */
  LEVELS.forEach((L, i) => { if (save.best[L.id]) save.open = Math.max(save.open, Math.min(LEVELS.length, i + 2)); });
  const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) { /* as above */ } };

  let state = 'title', world = null, level = -1, fade = 1, fadeTo = 0, after = null, acc = 0, last = 0, backTo = 'title', device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', lines = 300, slow = 0, counted = 0, hintT = 0;

  /* ---------- Words that depend on the controls in use ---------- */
  const key = n => ({ touch: { jump: 'Jump', whack: 'Whack', move: 'Slide your left thumb' }, keys: { jump: 'Space', whack: 'X', move: 'Use the arrow keys' }, pad: { jump: 'A', whack: 'X', move: 'Use the stick' } })[device][n];
  const HINTS = {
    move: () => `${key('move')} to run.`, jump: () => `<b>${key('jump')}</b> to jump. Press it again in mid-air for a bubble hop.`, whack: () => `<b>${key('whack')}</b> swings your tail. Smash those pots!`,
    stomp: () => 'Toads can be stomped or whacked.', spikes: () => 'Spiky lid! Never stomp it. Whack it.', fizz: () => 'Shaken-up fizz. Whack it away, or hop on it and run!', valve: () => 'Whack the valve to flush the gloop!',
    stomper: () => 'Wait for the thump, then go.', cart: () => 'Ore carts coming through. Look both ways.', burr: () => 'Burrs rolling downhill! Dodge them or whack them.', spark: () => 'Cross when the sparks stop, or jump right over.',
    crab: () => 'Claws up? Do not stomp! A whack always works.', spout: () => 'Jump into the spout and ride it up.', bear: () => 'Drop bears! Step under, step back, then whack.', ice: () => 'Ice! Steer early. Stopping takes a while.', snowball: () => 'Snowballs rolling down! Dodge them or whack them.',
    ride: () => `She runs, you steer. <b>${key('jump')}</b> clears the fences.`, gallop: () => `Gap ahead! <b>${key('jump')}</b>, then again in mid-air.`, level: () => 'Level crossing! Mind the cart.', spit: () => 'They spit where you are heading. Watch for the shadow.', snips: () => 'Get out of his way. Whack him when he is dizzy.',
    steam: () => 'Wait for the hiss to stop, then go.', barrel: () => 'Barrels rolling down! Dodge them or whack them.', updraft: () => 'Jump into the draught and float up.', belt: () => 'Moving belt! The arrows show which way it pulls.', ball: () => 'That is a lot of rubbish. Run towards the camera!', again: () => 'Not another one!', last: () => 'Whack the cans back. Jump the live wire.',
    run: () => 'It is coming. Run towards the camera!', baron: () => 'Dodge the shadows. Whack his cans back!',
  };
  function say(t, sec = 3) { const h = HINTS[t]; $('hint').innerHTML = h ? h() : t; $('hint').classList.toggle('low', !!world.boss); $('hint').classList.add('on'); hintT = sec; }

  /* ---------- Controls ---------- */
  const held = {}, press = { jump: false, whack: false }, stick = { x: 0, y: 0, id: null }, padWas = [];
  const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'jump', KeyZ: 'jump', KeyK: 'jump', KeyX: 'whack', KeyJ: 'whack', ShiftLeft: 'whack', ShiftRight: 'whack' };
  const use = d => { if (device !== d) { device = d; $('touch').hidden = !(d === 'touch' && state === 'play'); } };
  addEventListener('keydown', e => {
    Sound.resume(); const k = KEY[e.code]; if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); return back(); }
    if (state === 'play') { if (k) { e.preventDefault(); use('keys'); if (!e.repeat && press[k] !== undefined) press[k] = true; held[k] = true; } }
    else if (k && 'lrud'.includes(k)) { e.preventDefault(); nudge(k); }
  });
  addEventListener('keyup', e => { const k = KEY[e.code]; if (k) held[k] = false; });
  addEventListener('blur', () => { for (const k in held) held[k] = false; });
  const pad = $('pad'), nub = $('stick');
  const drag = e => { const b = stick.box, R0 = 52; let x = (e.clientX - b.x) / R0, y = (b.y - e.clientY) / R0; const m = Math.hypot(x, y); if (m > 1) { /* The ring follows a thumb that wanders. */ b.x += (x - x / m) * R0; b.y -= (y - y / m) * R0; x /= m; y /= m; nub.style.left = b.x - 66 + 'px'; nub.style.top = b.y - pad.getBoundingClientRect().top - 66 + 'px'; } stick.x = Math.abs(x) < .14 ? 0 : x; stick.y = Math.abs(y) < .14 ? 0 : y; nub.firstElementChild.style.transform = `translate(${x * 42}px,${-y * 42}px)`; };
  pad.addEventListener('pointerdown', e => { if (stick.id !== null) return; stick.id = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } const t = pad.getBoundingClientRect().top; stick.box = { x: Math.max(70, e.clientX), y: Math.min(innerHeight - 70, e.clientY) }; nub.style.bottom = 'auto'; nub.style.left = stick.box.x - 66 + 'px'; nub.style.top = stick.box.y - t - 66 + 'px'; drag(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === stick.id) drag(e); });
  const letGo = e => { if (e && e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; nub.style.cssText = ''; nub.firstElementChild.style.transform = ''; };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, letGo);
  for (const k of ['jump', 'whack']) { const b = $('b-' + k); b.addEventListener('pointerdown', e => { e.preventDefault(); press[k] = true; held['t' + k] = true; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { held['t' + k] = false; b.classList.remove('down'); }); }
  addEventListener('pointerdown', e => { Sound.resume(); if (e.pointerType === 'touch') use('touch'); }, true);
  addEventListener('contextmenu', e => e.preventDefault());
  const gp = { x: 0, y: 0, jump: false };
  function readPad() {
    gp.x = gp.y = 0; gp.jump = false; let list = []; try { list = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { /* not allowed here */ }
    for (const g of list) {
      if (!g || !g.connected) continue; const b = i => !!(g.buttons[i] && g.buttons[i].pressed), hit = i => b(i) && !padWas[i];
      const ax = g.axes[0] || 0, ay = -(g.axes[1] || 0), m = Math.hypot(ax, ay) > .2; gp.x = (m ? ax : 0) + b(15) - b(14); gp.y = (m ? ay : 0) + b(12) - b(13); gp.jump = b(0) || b(1);
      if (gp.x || gp.y || gp.jump || b(2)) use('pad');
      if (state === 'play') { if (hit(0) || hit(1)) press.jump = true; if (hit(2) || hit(3) || hit(5)) press.whack = true; if (hit(9)) back(); }
      else { const dir = ay > .5 || b(12) ? 'u' : ay < -.5 || b(13) ? 'd' : ax < -.5 || b(14) ? 'l' : ax > .5 || b(15) ? 'r' : ''; if (dir && dir !== padWas.dir) nudge(dir); padWas.dir = dir; if (hit(0) && document.activeElement && document.activeElement.click) document.activeElement.click(); if (hit(1) || hit(9)) back(); }
      for (let i = 0; i < g.buttons.length; i++) padWas[i] = b(i); return;
    }
  }
  const input = () => ({ x: clamp(stick.x + gp.x + !!held.r - !!held.l, -1, 1), y: clamp(stick.y + gp.y + !!held.u - !!held.d, -1, 1), jump: !!(held.jump || held.tjump || gp.jump), jumpPress: press.jump, whackPress: press.whack });
  /** Moves the focus between buttons with arrows or a gamepad. */
  function nudge(k) { const s = screens.find(x => !x.hidden); if (!s) return; const l = [...s.querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent); if (!l.length) return; const i = l.indexOf(document.activeElement); l[i < 0 ? 0 : (i + (k === 'u' || k === 'l' ? -1 : 1) + l.length) % l.length].focus(); Sound.sfx('ui'); }

  /* ---------- Screens ---------- */
  function show(id) { for (const s of screens) s.hidden = s.id !== id; $('hud').hidden = !['play', 'pause'].includes(state) && id !== null; $('touch').hidden = !(state === 'play' && device === 'touch'); if (state !== 'play') { letGo(); $('hint').classList.remove('on'); } const f = id && $(id).querySelector('.big'); if (f && device !== 'touch') f.focus({ preventScroll: true }); }
  const go = (s, id = s) => { state = s; show(id); };
  const fadeOut = f => { fadeTo = 1; after = f; };
  const hooks = {
    sfx: (n, o) => Sound.sfx(n, o), fx: (n, s, x, y, o) => View.fx(n, s, x, y, o), say, shake: k => { View.shake(k); if (k > .3) buzz(k > .5 ? 2 : 1); },
    music: n => n === 'hush' ? Sound.stop() : Sound.play(n),
    emit(n, v) {
      if (n === 'opal') { save.bank++; if (save.bank >= 100) { save.bank -= 100; gain(); Sound.sfx('life'); } hud('opals'); }
      else if (n === 'pot') hud('pots'); else if (n === 'life') gain(); else if (n === 'bosshp') bossBar(v);
      else if (n === 'check') { counted = world.opals; say('Checkpoint!', 1.2); } else if (n === 'spawn') { View.cut(); View.play(); hud(); if (world.boss) bossBar(world.boss.hp); }
      else if (n === 'die') { const w = world; buzz(2); setTimeout(() => { if (w === world && (state === 'play' || state === 'pause')) fadeOut(() => { if (save.lives <= 0) { save.lives = 5; store(); Sound.play('over'); return go('over'); } save.lives--; store(); world.respawn(); fadeTo = 0; }); }, 1350); }
      else if (n === 'win') { const w = world; buzz(1); setTimeout(() => { if (w === world) results(); }, 4300); }
    },
  };
  const gain = () => { save.lives = Math.min(99, save.lives + 1); hud('lives'); };
  const buzz = n => { try { if (window.Native) window.Native.buzz(n); else if (navigator.vibrate && device === 'touch') navigator.vibrate(n * 25); } catch (e) { /* no motor */ } };
  function hud(which) { const put = (id, v) => { const e = $('h-' + id), b = e.querySelector('b'); if (b.textContent !== String(v)) { b.textContent = v; if (which === id) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } } }; put('opals', save.bank); put('pots', `${world.pots}/${world.total}`); put('lives', save.lives); }
  const bossBar = n => { const b = world.boss, box = $('boss').querySelector('div'); $('boss').hidden = false; $('boss').querySelector('span').textContent = b.name; while (box.children.length > b.max) box.lastChild.remove(); while (box.children.length < b.max) box.append(document.createElement('i')); [...box.children].forEach((e, i) => e.classList.toggle('gone', i >= n)); };

  /* ---------- The full game ----------
     Only the copy on Google Play sells anything. There the first world is free, and one payment opens the rest.
     Everywhere else there is no shop to ask, so every level is open. */
  const PER = 5;
  const shop = () => { try { return JSON.parse((window.Native && window.Native.shop && window.Native.shop()) || 'null'); } catch (e) { return null; } };
  const unpaid = i => { const s = i >= PER && shop(); return !!s && !s.owned; };
  let wanted = PER;
  const TROUBLE = {
    offline: 'Google Play is not answering. Check that you are online and signed in to it.', missing: 'Google Play is not selling this just yet. Please try again later.',
    none: 'This Google account has not bought it. If you paid with another one, switch to it in Google Play.', failed: 'That did not go through: Google Play has not confirmed a payment.',
  };
  /** Offers the full game to someone who picked level i. */
  function offer(i) { wanted = i; counter(); go('shop'); }
  /** Fills in the shop from what Google Play last said. */
  function counter() {
    const s = shop() || { owned: true }, box = $('shop'), [buy, again, no] = box.querySelectorAll('button'), put = (b, t) => { b.hidden = !t; b.textContent = t; };
    box.querySelector('h2').textContent = s.owned ? 'It is all yours!' : 'Two more worlds';
    box.querySelector('.tale').innerHTML = (s.owned ? ['Thank you! Ten more levels and two more boss fights are now in your game.']
      : [`${WORLDS[0].name} is yours to keep. One payment adds ten more levels, an emu to ride and two more boss fights.`, 'Pay once through Google Play. No ads, no subscription. Levels still open as you clear the one before.']).map(p => `<p>${p}</p>`).join('');
    $('shopnote').textContent = s.owned ? '' : s.pending ? 'Google Play is waiting for your payment to clear. The new worlds open as soon as it does.' : TROUBLE[s.note] || ''; $('shopnote').hidden = !$('shopnote').textContent;
    put(buy, s.owned ? (wanted < save.open ? 'Play' : 'Back to the map') : s.pending ? '' : s.price ? `Unlock for ${s.price}` : s.note ? 'Try again' : 'Asking Google Play'); buy.disabled = !s.owned && !s.price && !s.note;
    buy.dataset.go = s.owned ? (wanted < save.open ? 'wanted' : 'map') : 'buy'; put(again, s.owned ? '' : s.pending ? 'Check again' : s.price ? 'I have already bought it' : ''); no.hidden = !!s.owned;
  }
  /** Called by the app whenever the shop has news. */
  window.gameShop = () => { if (state === 'shop') counter(); else if (state === 'map') cards(tabAt); };

  /** Builds a level while its card is up. */
  function enter(i) {
    if (unpaid(i)) return offer(i);
    level = i; const L = LEVELS[i]; $('card').querySelector('h2').textContent = L.name; $('card').querySelector('p').textContent = L.tip; go('load', 'card'); Sound.play(null);
    setTimeout(() => { const t0 = performance.now(); world = new World(L.make(), hooks); View.load(world); $('boss').hidden = true; if (world.boss) bossBar(world.boss.hp); counted = 0; if (save.lives < 0) save.lives = 5; hud(); setTimeout(() => { if (state !== 'load') return; fade = 1; fadeTo = 0; acc = 0; press.jump = press.whack = false; View.cut(); View.play(); go('play', null); $('hud').hidden = false; Sound.play(world.L.tune); }, Math.max(0, 1100 - (performance.now() - t0))); }, 60);
  }
  function toTitle(id = 'title') {
    if (level !== -1 || !world) { level = -1; world = new World(LEVELS[0].make(), {}); world.L.hints.length = 0; View.load(world); }
    world.god = true; View.title(innerWidth > innerHeight ? 1.15 : 0); View.cut(); fade = 1; fadeTo = 0; if (Sound.now !== 'title') Sound.play('title'); go(id);
  }
  const stamp = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor(s * 10 % 10)}`;
  const BADGES = [['pots', 'Clean sweep', 'Smash every pot'], ['dry', 'Dry boots', 'Lose no lives'], ['fast', 'Quick sticks', 'Beat the clock']];
  function results() {
    if (state !== 'play' && state !== 'pause') return; const L = LEVELS[level], b = save.best[L.id] || (save.best[L.id] = {}), got = { pots: world.pots >= world.total, dry: world.deaths === 0, fast: world.clock <= L.par };
    b.time = Math.min(b.time || 1e9, world.clock); for (const k in got) b[k] = b[k] || got[k]; save.open = Math.max(save.open, Math.min(LEVELS.length, level + 2)); store();
    $('results').querySelector('h2').textContent = L.done;
    $('score').innerHTML = [['Time', stamp(world.clock)], ['Target', stamp(L.par)], ['Pots', `${world.pots}/${world.total}`], ['Opals', world.opals], ['Lives lost', world.deaths]].map(([a, v]) => `<div>${v}<small>${a}</small></div>`).join('');
    $('badges').innerHTML = BADGES.map(([k, n, d]) => `<div class="${got[k] ? 'on' : ''}"><i></i><span>${n}<small>${d}</small></span></div>`).join('');
    go('results');
  }
  const badgeCount = () => Object.values(save.best).reduce((n, b) => n + !!b.pots + !!b.dry + !!b.fast, 0);
  let tabAt = 0; const thumbs = {}, RUBY = 15, OPAL = LEVELS.length * 3, tabs = WORLDS.map((W, n) => { const b = document.createElement('button'); b.textContent = W.name; b.onclick = () => { Sound.sfx('ui'); cards(n); }; $('worlds').append(b); return b; });
  /** Lays out the five levels of one world. */
  function cards(n) {
    const box = $('cards'), forSale = unpaid(n * PER); tabAt = n; box.textContent = ''; tabs.forEach((b, i) => { b.setAttribute('aria-pressed', i === n); b.classList.toggle('shut', i * PER >= save.open); });
    LEVELS.slice(n * PER, n * PER + PER).forEach((L, j) => {
      const i = n * PER + j, b = document.createElement('button'), open = i < save.open || forSale, best = save.best[L.id]; b.className = 'spot' + (forSale ? ' sale' : open && !best ? ' new' : ''); b.disabled = !open;
      const c = document.createElement('canvas'); c.width = 250; c.height = 200; c.getContext('2d').drawImage(thumbs[L.id] || (thumbs[L.id] = paintBackdrop(LOOKS[L.look || L.id].back)), L.at, 42, 200, 160, 0, 0, 250, 200); b.append(c);
      const t = document.createElement('span'); t.textContent = open ? L.name : 'Locked'; const s = document.createElement('small'); s.textContent = forSale ? 'Full game' : best ? `Best ${stamp(best.time)}` : open ? 'Not cleared yet' : 'Clear the one before'; t.append(s); b.append(t);
      const e = document.createElement('em'); for (const [k, n] of BADGES) { const d = document.createElement('i'); d.title = n; if (best && best[k]) d.className = 'on'; e.append(d); } b.append(e);
      b.onclick = () => { Sound.sfx('ok'); enter(i); }; box.append(b);
    });
    return box.querySelector('.new') || box.querySelectorAll('.sale')[Math.min(save.open - 1 - n * PER, PER - 1)] || box.querySelector('.spot:not([disabled])') || tabs[n];
  }
  /** Opens at the level just played, or the next one if that was won. */
  function map() {
    const i = level < 0 ? save.open - 1 : Math.min(LEVELS.length - 1, level + ['results', 'ending'].includes(state)), n = badgeCount(), f = cards(Math.floor(i / PER));
    $('tally').textContent = n >= OPAL ? `All ${OPAL} badges! Opal gumboots are in Options.` : n >= RUBY ? `${n} of ${OPAL} badges. Ruby gumboots are in Options. Win all ${OPAL} for opal.` : `${n} of ${OPAL} badges. Win ${RUBY} for a pair of ruby gumboots.`;
    toTitle('map'); if (device !== 'touch') f.focus({ preventScroll: true });
  }
  /** What is said once a world is beaten. */
  function story(n) {
    const E = WORLDS[n].end, s = $('ending'); s.querySelector('h2').textContent = E.title; s.querySelector('.tale').innerHTML = E.text.map(p => `<p>${p}</p>`).join(''); s.querySelector('.big').textContent = E.go; $('endtally').textContent = n === WORLDS.length - 1 ? `${badgeCount()} of ${OPAL} badges found.` : ''; go('ending');
  }
  function options() { for (const b of document.querySelectorAll('[data-opt]')) { const k = b.dataset.opt; b.querySelector('b').textContent = save.opt[k] ? 'On' : 'Off'; if (k === 'ruby') b.hidden = badgeCount() < RUBY; if (k === 'opal') b.hidden = badgeCount() < OPAL; } $('toprivacy').hidden = !shop(); Sound.set('music', save.opt.music); Sound.set('sfx', save.opt.sfx); View.boots = save.opt.opal && badgeCount() >= OPAL ? 'opalLeg' : save.opt.ruby && badgeCount() >= RUBY ? 'rubyLeg' : false; }
  const ACT = {
    start: () => map(), title: () => toTitle(), map: () => map(), options: () => { backTo = state; options(); go('options'); }, closeoptions: () => go(backTo), resume: () => { state = 'play'; show(null); }, retry: () => enter(level),
    next: () => (level + 1) % PER ? enter(level + 1) : story(Math.floor(level / PER)), onward: () => level < LEVELS.length - 1 ? enter(level + 1) : map(), continue: () => enter(level),
    buy: () => window.Native.buy(), restore: () => window.Native.restore(), wanted: () => enter(wanted), privacy: () => go('privacy'), closeprivacy: () => go('options'),
  };
  /** Escape, Start, or Android's back button. Returns false when there is nowhere further back to go. */
  function back() { Sound.sfx('ui'); if (state === 'play') { if (!world.won && world.player.state !== 'dead') go('pause'); } else if (state === 'pause') ACT.resume(); else if (state === 'options') go(backTo); else if (state === 'privacy') go('options'); else if (['map', 'results', 'over', 'ending', 'shop'].includes(state)) state === 'map' ? toTitle() : map(); else if (state === 'title') return false; return true; }
  window.gameBack = back; window.gamePause = () => { if (state === 'play' && world && !world.won) go('pause'); Sound.pause(); }; window.gameResume = () => Sound.resume();
  document.addEventListener('click', e => { const b = e.target.closest('[data-go],[data-opt]'); if (!b) return; if (b.dataset.opt) { const k = b.dataset.opt, v = save.opt[k] = !save.opt[k]; if (v && k === 'ruby') save.opt.opal = false; if (v && k === 'opal') save.opt.ruby = false; store(); options(); Sound.sfx('ok'); } else { Sound.sfx('ok'); ACT[b.dataset.go](); } });
  $('h-pause').addEventListener('click', back);
  document.addEventListener('visibilitychange', () => document.hidden ? window.gamePause() : window.gameResume());

  /* ---------- The loop ---------- */
  function resize() { const d = Math.min(devicePixelRatio || 1, 2); const w = Math.max(2, Math.round(innerWidth * d)), h = Math.max(2, Math.round(innerHeight * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; if (level === -1 && world) View.title(innerWidth > innerHeight ? 1.15 : 0); } }
  addEventListener('resize', resize);
  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (!world || state === 'load') return;
    readPad(); const live = state !== 'pause' && !(['options', 'privacy'].includes(state) && backTo === 'pause');
    if (live) { acc = Math.min(acc + dt, .1); while (acc >= DT) { world.step(DT, state === 'play' ? input() : { x: 0, y: 0 }); press.jump = press.whack = false; acc -= DT; } }
    if (hintT > 0 && live && (hintT -= dt) <= 0) $('hint').classList.remove('on');
    fade += clamp(fadeTo - fade, -dt * 3, dt * 3); if (fade >= 1 && fadeTo === 1 && after) { const f = after; after = null; f(); }
    /* Draw fewer lines on phones that cannot keep up. */
    slow = damp(slow, dt > .024 && dt < .1 ? 1 : 0, .6, dt); if (slow > .75 && lines > 200) { lines -= 30; slow = .2; }
    View.frame(live ? dt : 0, { chunky: save.opt.chunky, tv: save.opt.tv, lines: cv.height > cv.width ? Math.round(lines * 1.6) : lines }, [.11, .06, .18, fade]);
  }
  function boot() {
    $('title').querySelectorAll('.logo span').forEach((e, n) => { [...['Gumboot', 'Gus'][n]].forEach((c, i) => { const l = document.createElement('i'); l.textContent = c; l.style.transform = `translateY(${[2, -3, 1, -2, 3, -1, 2][i]}%) rotate(${[-5, 3, -2, 4, -3, 2, 6][i]}deg)`; e.append(l); }); });
    resize(); let ok = false; try { ok = R.init(cv); } catch (e) { console.error(e); } if (!ok) return show('nogl');
    const M = Models, I = M4.ident(), face = Object.assign({}, M.REST, { jaw: .45, hy: .35 });
    const pic = (id, src) => { $(id).querySelector('img').src = src; };
    pic('h-opals', R.icon(() => R.draw(M.get('opal'), M4.trs(0, .05, 0, .5, 0, 0, 1.9), null, [.25, .25, .25]), 96, 1.35)); pic('h-pots', R.icon(() => R.draw(M.get('clay'), M4.trs(0, .1, 0)), 96, 1.45));
    pic('h-lives', R.icon(() => { const h = M4.trs(0, .2, 0, -.5, .05, 0, 1.25); R.draw(M.get('gusHead'), h); R.draw(M.get('gusJaw'), M.J(h, 0, .05, .24, 0, face.jaw)); }, 96, 1.22));
    $('card').querySelector('.boot').style.backgroundImage = `url(${R.icon(() => R.draw(M.get('gusLeg'), M4.trs(-.12, 1, 0, 1.1, 0, 0, 1.9)), 128, 1.2)})`;
    options(); toTitle(); requestAnimationFrame(tick); Sound.prepare();
  }
  /* For the tests and for poking about in the console. */
  window.gus = { enter, get world() { return world; }, get state() { return state; }, get save() { return save; }, go, results, map, story, press, held, set fade(v) { fade = fadeTo = v; }, get lines() { return lines; } };
  boot();
})();
