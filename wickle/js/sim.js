// The rules of the game, with no drawing in them. State is plain data, so the tests can copy it and
// search ahead. Anything the player should see or hear is pushed to S.ev for the renderer.
(function (root) {
  const { DX, PIT } = root.Levels, STEP = 1 / 120, G = 1900, RUN = 290, JUMP = 700, HW = 13, HH = 48;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;

  function field(A, x, off) {
    const f = x / DX, i = Math.floor(f);
    if (i < 0) return off < 0 ? A[0] : -PIT;
    if (i >= A.length - 1) return A[A.length - 1];
    const a = A[i], b = A[i + 1], k = f - i;
    return Math.abs(a - b) > 20 ? (k < .5 ? a : b) : a + (b - a) * k;
  }
  const ground = (L, x) => field(L.H, x, 1), roof = (L, x) => field(L.R, x, -1);

  function start(L, powers) {
    const ents = L.ents.map(e => ({ ...e, x0: e.x, y0: e.y, ph: e.ph || 0 }));
    for (const e of ents) {
      if (e.t === 'snuffer') { e.dir = -1; e.hp = e.big ? 3 : 1; }
      if (e.t === 'kettle') { e.hp = 2; e.cd = 1; }
      if (e.t === 'hush') { e.hp = 26; e.st = 'wait'; e.tm = 0; e.vx = e.vy = 0; }
    }
    return { t: 0, ents, got: L.glims.map(() => 0), glim: 0, lit: 0, shots: [], em: [], ev: [], cp: [...L.spawn], ch: null, chd: 0, win: 0, over: 0, tries: L.tries || 0, deaths: 0,
      pw: { glide: 0, thread: 0, dash: 0, ...powers },
      p: { x: L.spawn[0], y: L.spawn[1], vx: 0, vy: 0, f: 1, hp: 4, g: 1, on: -1, co: 0, buf: 0, gl: 0, cut: 0, chg: 0, inv: 0, hk: -1, len: 0, ds: 0, dcd: 0, dok: 1, pj: 0, pa: 0, pd: 0, dead: 0, stun: 0 } };
  }

  function hurt(L, S, dir, n = 1) {
    const p = S.p;
    if (p.inv > 0 || p.ds > 0 || p.dead || S.win) return;
    p.hp -= n; p.inv = 1.4; p.hk = -1; p.gl = 0; p.stun = .22; p.vx = dir * 260; p.vy = -380; p.g = 0; p.on = -1; p.cut = 1;
    S.ev.push(['hurt', p.x, p.y - 25]);
    if (p.hp <= 0) die(S);
  }
  function die(S) { const p = S.p; if (p.dead || S.win) return; p.dead = 1; p.hk = -1; p.tm = 1.1; S.deaths++; if (S.tries) { S.tries--; if (!S.tries) S.over = 1; } S.ev.push(['die', p.x, p.y - 25]); }
  function respawn(S) {
    const p = S.p;
    Object.assign(p, { x: S.cp[0], y: S.cp[1], vx: 0, vy: 0, dead: 0, inv: 1, g: 1, on: -1, gl: 0, chg: 0, ds: 0, f: 1, hp: p.hp > 0 ? p.hp : 4 });
    S.shots = []; S.em = []; S.ch = null;
    for (const e of S.ents) { if (e.fall) { e.ft = 0; e.y = e.y0; } if (e.t === 'hush' && e.st !== 'wait' && e.st !== 'dead') { e.st = 'hover'; e.tm = 1.5; e.x = e.x0; e.y = e.y0; e.hp = Math.min(26, e.hp + 4); } }
    S.ev.push(['spawn', p.x, p.y - 25]);
  }
  function foe(S, e, dmg) {
    e.hp -= dmg; e.fl = .15;
    S.ev.push([e.hp <= 0 ? 'pop' : 'hit', e.x, e.y - 20, e.t]);
    if (e.hp <= 0) e.d = 1;
  }
  const rectOf = e => e.t === 'bramble' && !e.d ? [e.x - e.w / 2, e.y - e.h, e.x + e.w / 2, e.y] : null;

  function pressY(S, e) { // how far down a piston is: 0 up, 1 on the floor
    const k = ((S.t + e.ph) % e.per) / e.per;
    return k < .5 ? 0 : k < .56 ? ((k - .5) / .06) ** 2 : k < .7 ? 1 : 1 - (k - .7) / .3;
  }

  const jetOn = (S, e) => ((S.t + e.ph) % e.per) / e.per < .42;      // flame jets: on, then off
  const blinkOff = (S, e) => ((S.t + e.ph) % e.blink) / e.blink > .62; // platforms that come and go

  function moveEnts(L, S) {
    const dt = STEP, p = S.p;
    for (let i = 0; i < S.ents.length; i++) {
      const e = S.ents[i];
      if (e.d || Math.abs(e.x - p.x) > 1300) continue;
      if (e.fl > 0) e.fl -= dt;
      const dx = p.x - e.x, dy = (p.y - 24) - e.y;
      switch (e.t) {
        case 'plat': {
          const ox = e.x, oy = e.y, w = 2 * Math.PI / (e.per || 1);
          if (e.r) { e.x = e.x0 + Math.cos(S.t * w + e.ph) * e.r; e.y = e.y0 + Math.sin(S.t * w + e.ph) * e.r; }
          else if (e.mx || e.my) { const s = Math.sin(S.t * w + e.ph); e.x = e.x0 + s * (e.mx || 0); e.y = e.y0 + s * (e.my || 0); }
          if (e.blink) e.off = blinkOff(S, e) ? 1 : 0;
          if (e.fall) {
            if (p.on === i && !e.ft) { e.ft = .001; S.ev.push(['creak', e.x, e.y]); }
            if (e.ft) { e.ft += dt; if (e.ft > .55) e.y += (e.ft - .55) * 900 * dt; if (e.ft > 3) { e.ft = 0; e.y = e.y0; } }
          }
          if (p.on === i) { p.x += e.x - ox; p.y += e.y - oy; }
          break; }
        case 'snuffer': {
          const v = e.big ? 42 : 58, nx = e.x + e.dir * v * dt, gy = ground(L, nx + e.dir * 16);
          if (Math.abs(nx - e.x0) > e.range || Math.abs(gy - e.y) > 22) e.dir *= -1; else { e.x = nx; e.y = ground(L, nx); }
          const r = e.big ? 34 : 21, top = e.big ? 74 : 46;
          if (Math.abs(dx) < r + HW - 3 && p.y > e.y - top && p.y - HH < e.y && !p.dead) {
            if (p.ds > 0) foe(S, e, 3);
            else if (p.vy > 60 && p.y < e.y - top * .35) { foe(S, e, 1); p.vy = -560; p.cut = 1; p.gl = 0; p.dok = 1; S.ev.push(['stomp', e.x, e.y - top]); }
            else hurt(L, S, dx < 0 ? -1 : 1);
          }
          break; }
        case 'moth':
          e.hp = e.hp || 1; e.x = e.x0 + Math.cos(S.t * 1.25 + e.x0) * e.rx; e.y = e.y0 + Math.sin(S.t * 2.1 + e.x0) * e.ry;
          if (Math.abs(dx) < 30 && Math.abs(dy) < 36 && !p.dead) {
            if (p.ds > 0) foe(S, e, 1);
            else if (p.vy > 60 && p.y < e.y + 8) { foe(S, e, 1); p.vy = -560; p.cut = 1; p.gl = 0; p.dok = 1; S.ev.push(['stomp', e.x, e.y]); }
            else hurt(L, S, dx < 0 ? -1 : 1);
          }
          break;
        case 'urchin': if (Math.abs(dx) < 32 && Math.abs(dy) < 42) hurt(L, S, dx < 0 ? -1 : 1); break;
        case 'spikes': if (Math.abs(dx) < e.w / 2 && p.y > e.y - 20 && p.y < e.y + 20) hurt(L, S, p.vx > 0 ? -1 : 1); break;
        case 'kettle':
          e.cd -= dt;
          if (e.cd < 0 && Math.abs(dx) < 560 && Math.abs(dy) < 320) {
            e.cd = 2.3; const T = .95; S.shots.push({ k: 'glob', x: e.x, y: e.y - 50, vx: clamp(dx / T, -380, 380), vy: -430, g: 900, r: 11, life: 3 }); S.ev.push(['lob', e.x, e.y - 50]);
          }
          if (Math.abs(dx) < 36 && p.y > e.y - 50 && p.y - HH < e.y && !p.dead) {
            if (p.ds > 0) foe(S, e, 2); else if (p.vy > 60 && p.y < e.y - 22) { foe(S, e, 1); p.vy = -560; p.cut = 1; p.gl = 0; S.ev.push(['stomp', e.x, e.y - 50]); } else hurt(L, S, dx < 0 ? -1 : 1);
          }
          break;
        case 'crush': {
          const k = pressY(S, e), was = e.k || 0; e.k = k;
          if (k === 1 && was < 1) S.ev.push(['slam', e.x, e.y]);
          const bottom = e.y - e.h + k * e.h;
          if (Math.abs(dx) < e.w / 2 + 6 && p.y - HH < bottom - 4 && p.y > e.y - e.h) hurt(L, S, dx < 0 ? -1 : 1);
          break; }
        case 'jet': { const o = jetOn(S, e); if (o && !e.was) S.ev.push(['jet', e.x, e.y]); e.was = o; } if (Math.abs(dx) < e.w / 2 + 4 && p.y > e.y - e.h && p.y - HH < e.y && e.was) hurt(L, S, dx < 0 ? -1 : 1); break;
        case 'stal':
          if (!e.st && Math.abs(dx) < 70 && dy > 0) { e.st = .001; S.ev.push(['creak', e.x, e.y]); }
          if (e.st) { e.st += dt; if (e.st > .35) { e.vy = (e.vy || 0) + 1500 * dt; e.y += e.vy * dt; }
            if (e.y > ground(L, e.x) - 30 && e.st < 90) { S.ev.push(['shard', e.x, e.y + 20]); e.st = 100; e.y = PIT; }
            if (e.st > 104) { e.st = 0; e.vy = 0; e.y = e.y0; } }
          if (Math.abs(dx) < 24 && Math.abs(dy) < 46 && e.vy) hurt(L, S, dx < 0 ? -1 : 1);
          break;
        case 'jelly':
          if (e.sq > 0) e.sq -= dt;
          if (p.vy > 0 && Math.abs(dx) < 46 && p.y > e.y - 46 && p.y < e.y - 8 && !p.dead) { p.vy = -1010; p.g = 0; p.on = -1; p.cut = 1; p.gl = 0; p.co = 0; p.dok = 1; e.sq = .5; S.ev.push(['boing', e.x, e.y - 40]); }
          break;
        case 'check': if (!e.on && Math.abs(dx) < 34 && Math.abs(dy) < 90) { e.on = 1; S.cp = [e.x, e.y]; if (p.hp < 4) p.hp++; S.ev.push(['check', e.x, e.y - 96]); } break;
        case 'power': if (Math.abs(dx) < 36 && Math.abs(dy) < 400) /* tall, so it can't be jumped over */ { e.d = 1; S.pw[e.p] = 1; S.ev.push(['power', e.x, e.y, e.p]); } break;
        case 'heart': if (Math.abs(dx) < 34 && Math.abs(dy) < 44) { e.d = 1; p.hp = Math.min(4, p.hp + 2); S.ev.push(['heart', e.x, e.y]); } break;
        case 'gate': if (Math.abs(dx) < 30 && Math.abs(dy) < 110 && !S.win && !p.dead) { S.win = 1; S.ev.push(['win', e.x, e.y - 60]); } break;
        case 'hush': hush(L, S, e, dx, dy); break;
      }
    }
  }

  function hush(L, S, e, dx, dy) {
    const dt = STEP, p = S.p, [a0, a1] = L.arena, floor = ground(L, a0 + 100), rage = e.hp < 9 ? 2 : e.hp < 18 ? 1 : 0;
    const go = (x, y, k) => { e.vx += ((x - e.x) * k - e.vx * 3.2) * dt; e.vy += ((y - e.y) * k - e.vy * 3.2) * dt; };
    const set = (st, tm) => { e.st = st; e.tm = tm; e.n = 0; };
    if (e.st === 'wait') { if (p.x > a0 + 150) { set('hover', 2.2); S.ev.push(['roar', e.x, e.y]); } return; }
    if (e.st === 'dead') { e.tm += dt; e.y += 20 * dt; if (e.tm > 2.6 && !S.win) { S.win = 1; S.ev.push(['win', e.x, e.y]); } return; }
    e.tm -= dt;
    if (e.st === 'hover') {
      go(clamp(p.x + Math.sin(S.t * .9) * 260, a0 + 120, a1 - 120), floor - 330 + Math.sin(S.t * 2) * 24, 5);
      if (e.tm < 0) { e.q = ((e.q || 0) + 1) % 4; set(['rain', 'swoop', 'wave', 'swoop'][e.q], e.q === 0 ? 2.4 : e.q === 2 ? 1.5 : .8); if (rage === 2 && e.q === 2) for (const s of [-1, 1]) S.ents.push({ t: 'moth', x: e.x, y: floor - 130, x0: clamp(p.x + s * 320, a0 + 80, a1 - 80), y0: floor - 130, rx: 60, ry: 34, ph: 0 }); }
    } else if (e.st === 'rain') {
      go(clamp(p.x, a0 + 120, a1 - 120), floor - 350, 3);
      e.n -= dt; if (e.n <= 0) { e.n = .42 - rage * .07; S.shots.push({ k: 'ink', x: e.x + Math.sin(S.t * 9) * 90, y: e.y + 40, vx: clamp(dx * .5, -120, 120), vy: 60, g: 420, r: 12, life: 4 }); S.ev.push(['drip', e.x, e.y]); }
      if (e.tm < 0) set('hover', 1.3 - rage * .3);
    } else if (e.st === 'swoop') {
      if (e.n === 0) { go(p.x < (a0 + a1) / 2 ? a1 - 90 : a0 + 90, floor - 300, 12); if (e.tm < 0) { e.n = e.x > (a0 + a1) / 2 ? -1 : 1; e.tm = 2; e.sx = e.x; S.ev.push(['roar', e.x, e.y]); } }
      else { const k = clamp(Math.abs(e.x - e.sx) / (a1 - a0 - 200), 0, 1); e.vx = e.n * (520 + rage * 70); e.vy = 0; e.y = floor - 300 + Math.sin(k * Math.PI) * 236;
        if (k >= 1 || e.tm < 0) { e.vx *= .3; set('dizzy', 2 - rage * .3); } }
    } else if (e.st === 'dizzy') { go(clamp(e.x, a0 + 130, a1 - 130), floor - 105, 14); if (e.tm < 0) set('hover', 1.2 - rage * .3);
    } else if (e.st === 'wave') {
      go(clamp(e.x, a0 + 200, a1 - 200), e.tm > .5 ? floor - 360 : floor - 90, e.tm > .5 ? 8 : 60);
      if (e.tm < .12 && !e.n) { e.n = 1; for (const s of [-1, 1]) S.shots.push({ k: 'wave', x: e.x, y: floor - 16, vx: s * (330 + rage * 50), vy: 0, g: 0, r: 17, life: 4 }); S.ev.push(['slam', e.x, floor]); }
      if (e.tm < 0) set('hover', 1.4 - rage * .3);
    }
    e.x = clamp(e.x + e.vx * dt, a0 + 40, a1 - 40); e.y += e.vy * dt;
    if (hyp(dx, dy) < 78 && !p.dead) {
      if (p.ds > 0) return;
      if (p.vy > 60 && p.y < e.y - 10) { p.vy = -640; p.cut = 1; p.gl = 0; bossHit(S, e, 2); S.ev.push(['stomp', p.x, p.y]); } else hurt(L, S, dx < 0 ? -1 : 1);
    }
  }
  function bossHit(S, e, n) {
    if (e.st === 'wait' || e.st === 'dead' || e.fl > 0) return;
    e.hp -= e.st === 'dizzy' ? n * 1.5 : n; e.fl = .2; S.ev.push(['hit', e.x, e.y, 'hush']);
    if (e.hp <= 0) { e.st = 'dead'; e.tm = 0; S.shots = []; for (const m of S.ents) if (m.t === 'moth') m.d = 1; S.ev.push(['bossdie', e.x, e.y]); }
  }

  function embers(L, S) {
    const dt = STEP;
    for (const m of S.em) {
      m.life -= dt; if (!m.big) m.vy += 1000 * dt;
      const ox = m.x; m.x += m.vx * dt; m.y += m.vy * dt;
      const g = ground(L, m.x);
      if (m.y > g - 7) {
        if (g < ground(L, ox) - 22 && m.y > g + 8) { m.x = ox; m.vx *= -.6; if (m.big) m.life = 0; }
        else { m.y = g - 7; m.vy = m.big ? 0 : -Math.abs(m.vy) * .66; if (!m.big) { m.n++; S.ev.push(['tick', m.x, m.y]); } if (m.n > 3) m.life = 0; }
      }
      if (m.y < roof(L, m.x) + 6) m.vy = Math.abs(m.vy);
      const R = m.big ? 24 : 12;
      for (const e of S.ents) {
        if (e.d || Math.abs(e.x - m.x) > 130) continue;
        const near = (r, h) => hyp(e.x - m.x, e.y - h - m.y) < r + R;
        let hit = 0;
        if (e.t === 'snuffer' && near(e.big ? 32 : 20, e.big ? 34 : 20) || e.t === 'moth' && near(20, 0) || e.t === 'kettle' && near(26, 24)) { if (m.last === e.x0) continue; hit = 1; m.last = e.x0; foe(S, e, m.big ? 3 : 1); }
        else if (e.t === 'lantern' && !e.on && near(26, 0)) { e.on = 1; S.lit++; S.ev.push(['light', e.x, e.y]); }
        else if (e.t === 'bramble' && Math.abs(e.x - m.x) < e.w / 2 + R && m.y > e.y - e.h && m.y < e.y + 4) { e.d = 1; hit = 1; S.ev.push(['burn', e.x, e.y - e.h / 2, e.h]); }
        else if (e.t === 'urchin') { if (near(20, 0)) { if (m.big) { e.d = 1; S.ev.push(['pop', e.x, e.y, 'urchin']); } else hit = 1; } }
        else if (e.t === 'hush' && near(52, 0)) { bossHit(S, e, m.big ? 3 : 1); m.life = 0; }
        if (hit && !m.big) m.life = 0;
      }
      if (m.life <= 0) S.ev.push(['fizz', m.x, m.y]);
    }
    S.em = S.em.filter(m => m.life > 0);
    const p = S.p;
    for (const s of S.shots) {
      s.life -= dt; s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (hyp(s.x - p.x, s.y - p.y + 24) < s.r + 20) { hurt(L, S, s.vx < 0 ? -1 : 1); if (s.k !== 'wave') s.life = 0; }
      if (s.k !== 'wave' && s.y > ground(L, s.x) - 6) { s.life = 0; S.ev.push(['splat', s.x, s.y]); }
      if (L.arena && (s.x < L.arena[0] - 60 || s.x > L.arena[1])) s.life = 0;
    }
    S.shots = S.shots.filter(s => s.life > 0);
  }

  function support(L, x, y) {
    let best = ground(L, x);
    for (const o of [-10, 10]) { const s = ground(L, x + o); if (best - s > 24 && y <= s + 6) best = s; }
    return best;
  }

  function step(L, S, k) {
    const dt = STEP, p = S.p; S.t += dt;
    if (p.dead) { p.tm -= dt; moveEnts(L, S); if (p.tm <= 0) { if (!S.over) respawn(S); else if (S.over === 1) { S.over = 2; S.ev.push(['over', p.x, p.y]); } } return; }
    moveEnts(L, S); embers(L, S);
    if (p.dead) return;
    const jp = k.j && !p.pj, ap = k.a && !p.pa, ar = !k.a && p.pa, dp = k.d && !p.pd; p.pj = k.j; p.pa = k.a; p.pd = k.d;
    let dir = (k.r ? 1 : 0) - (k.l ? 1 : 0);
    if (S.win) dir = 0;
    for (const n of ['inv', 'dcd', 'stun', 'buf', 'co']) if (p[n] > 0) p[n] -= dt;
    if (p.stun > 0) dir = 0; else if (dir) p.f = dir;

    // Threads: swing from a moonhook
    if (ap && S.pw.thread && p.hk < 0 && !S.win) {
      let best = 250, id = -1;
      S.ents.forEach((e, i) => { if (e.t !== 'hook') return; const dx = e.x - p.x, d = hyp(dx, e.y - p.y + 30) + (dx * p.f < -30 ? 60 : 0); if (d < best && e.y < p.y - 50) { best = d; id = i; } });
      if (id >= 0) { const e = S.ents[id]; p.hk = id; p.len = hyp(e.x - p.x, e.y - p.y + 30); p.on = -1; p.g = 0; p.gl = 0; p.ds = 0; p.chg = 0; p.skip = 1; S.ev.push(['hook', e.x, e.y]); }
    }
    if (p.hk >= 0) {
      const h = S.ents[p.hk]; if (p.len > 125) p.len -= 170 * dt;
      p.vy += G * .7 * dt; p.vx += dir * 620 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      let dx = p.x - h.x, dy = p.y - 30 - h.y, d = hyp(dx, dy) || 1;
      if (d > p.len) { dx /= d; dy /= d; p.x = h.x + dx * p.len; p.y = h.y + 30 + dy * p.len; const r = p.vx * dx + p.vy * dy; if (r > 0) { p.vx -= r * dx; p.vy -= r * dy; } }
      const sp = hyp(p.vx, p.vy); if (sp > 640) { p.vx *= 640 / sp; p.vy *= 640 / sp; }
      const g = support(L, p.x, p.y); if (p.y > g) { p.y = g; p.vy = Math.min(0, p.vy); }
      if (ground(L, p.x + Math.sign(p.vx) * HW) < p.y - 24) { p.x -= p.vx * dt; p.vx *= -.3; }
      if (jp) { p.hk = -1; p.vy = Math.min(p.vy, 0) * .6 - 470; p.cut = 1; p.dok = 1; S.ev.push(['jump', p.x, p.y]); }
      collect(L, S); return;
    }

    // Dash
    if (dp && S.pw.dash && p.dok && p.dcd <= 0 && p.stun <= 0 && !S.win) { p.ds = .17; p.dcd = .5; p.dok = 0; p.gl = 0; p.g = 0; p.on = -1; S.ev.push(['dash', p.x, p.y - 25, p.f]); }
    // Sparks: hold to charge, let go to throw
    if (ap) p.skip = 0;
    if (k.a && !p.skip) { const was = p.chg; p.chg += dt; if (was < .55 && p.chg >= .55) S.ev.push(['full', p.x, p.y - 30]); }
    if (ar && !p.skip && !S.win) {
      const big = p.chg >= .55;
      S.em.push(big ? { big: 1, x: p.x + p.f * 20, y: p.y - 26, vx: k.u ? p.f * 420 : p.f * 760, vy: k.u ? -620 : 0, life: .85, n: 0 } : { big: 0, x: p.x + p.f * 18, y: p.y - 30, vx: k.u ? p.f * 230 + p.vx * .3 : p.f * 520 + p.vx * .3, vy: k.u ? -640 : -170, life: 1.5, n: 0 });
      S.ev.push(['throw', p.x + p.f * 18, p.y - 28, big]); p.chg = 0;
    }
    if (!k.a) p.chg = 0;

    if (p.ds > 0) { p.ds -= dt; p.vx = p.f * 780; p.vy = 0; if (p.ds <= 0) p.vx = p.f * 330; }
    else {
      const tgt = dir * RUN, ac = (p.g ? L.ice ? 1050 : 2600 : p.stun > 0 ? 300 : 1900) * dt;
      p.vx += clamp(tgt - p.vx, -ac, ac);
      p.vy += G * dt;
    }
    if (jp) p.buf = .12;
    if (p.buf > 0 && (p.g || p.co > 0) && p.stun <= 0 && !S.win) { p.vy = -JUMP; p.g = 0; p.on = -1; p.co = 0; p.buf = 0; p.cut = 0; p.ds = 0; S.ev.push(['jump', p.x, p.y]); }
    else if (jp && !p.g && S.pw.glide && p.stun <= 0) { p.gl = 1; S.ev.push(['glide', p.x, p.y - 60]); }
    if (!k.j) { p.gl = 0; if (!p.cut && p.vy < -260) p.vy = -260; }
    for (const e of S.ents) if (e.t === 'draft' && Math.abs(e.x - p.x) < e.w / 2 + 8 && p.y < e.y && p.y > e.y - e.h) {
      if (p.gl) p.vy += (-330 - p.vy) * 6 * dt + -G * dt; else if (p.vy > 200) p.vy -= 1500 * dt;
    }
    if (p.gl && p.vy > 85) p.vy += (85 - p.vy) * 16 * dt - G * dt;
    if (p.vy > 900) p.vy = 900;

    // Sideways, then down
    const ox = p.x, oy = p.y;
    p.x += p.vx * dt;
    const s = Math.sign(p.vx);
    if (s && ground(L, p.x + s * HW) < p.y - 18) { p.x = ox; p.vx = 0; }
    for (const o of [-10, 10]) if (ground(L, p.x + o) < p.y - 24) p.x -= Math.sign(o) * 140 * dt;
    p.x = clamp(p.x, 20, L.w - 20);
    if (L.arena && p.x > L.arena[0] + 120) S.lock = 1;
    if (S.lock) p.x = clamp(p.x, L.arena[0] + 24, L.arena[1] - 24);
    for (const e of S.ents) { const r = rectOf(e); if (r && p.x + HW > r[0] && p.x - HW < r[2] && p.y > r[1] + 8 && p.y - HH < r[3]) { p.x = p.x < e.x ? r[0] - HW : r[2] + HW; p.vx = 0; } }

    const wasG = p.g; p.y += p.vy * dt;
    if (p.y - HH < roof(L, p.x)) { p.y = roof(L, p.x) + HH; if (p.vy < 0) p.vy = 0; }
    let land = null, on = -1;
    const g = support(L, p.x, oy);
    if (p.vy >= 0) {
      if (p.y >= g && oy <= g + 24 || wasG && p.on < 0 && g - p.y < 14 && g > p.y - 1) land = g;
      S.ents.forEach((e, i) => {
        let top = null, hw = 0;
        if (e.t === 'plat' && !e.off) { top = e.y; hw = e.w / 2; } else if (e.t === 'bramble' && !e.d) { top = e.y - e.h; hw = e.w / 2; }
        if (top === null || Math.abs(p.x - e.x) > hw + 9 || land !== null && land <= top) return;
        if (oy <= top + 6 && p.y >= top - .5 || p.on === i && Math.abs(p.y - top) < 12) { land = top; on = i; }
      });
    }
    if (land !== null) { if (!wasG) S.ev.push(['land', p.x, land, p.vy]); p.y = land; p.vy = 0; p.g = 1; p.on = on; p.gl = 0; p.dok = 1; p.co = .1; }
    else { p.g = 0; p.on = -1; }

    if (p.y > L.low + 300) { p.hp--; p.inv = 0; if (p.hp < 0) p.hp = 0; die(S); }
    if (L.chase && !S.chd) {
      if (S.ch === null && p.x > L.chase.x0) { S.ch = p.x - 620; S.ev.push(['roar', S.ch, p.y]); }
      if (S.ch !== null) { S.ch = Math.max(S.ch + L.chase.v * dt, p.x - 640); if (p.x < S.ch + 10) { p.hp--; die(S); } if (p.x > L.chase.x1) { S.chd = 1; S.ch = null; S.ev.push(['dawn', p.x, p.y]); } }
    }
    collect(L, S);
  }

  function collect(L, S) {
    const p = S.p;
    for (let i = 0; i < L.glims.length; i++) {
      if (S.got[i]) continue; const g = L.glims[i];
      if (Math.abs(g[0] - p.x) < 32 && Math.abs(g[1] - p.y + 24) < 40) { S.got[i] = 1; S.glim++; S.ev.push(['glim', g[0], g[1]]); if (S.glim % 50 === 0 && p.hp < 4) { p.hp++; S.ev.push(['heart', p.x, p.y]); } }
    }
  }

  root.Sim = { STEP, start, step, ground, roof, pressY, jetOn, blinkOff, hyp, clamp };
})(globalThis);
