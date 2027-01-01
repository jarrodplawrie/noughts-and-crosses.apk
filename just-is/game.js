// Just Is: draws the planet, moves the player and runs the day. The rules themselves are in rules.js.
{
const $ = id => document.getElementById(id), R = Rules, A = Art, TAU = R.TAU, deg = Math.PI / 180;
const canvas = $('world'), ctx = canvas.getContext('2d'); A.use(ctx);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const PR = 640;                                    // radius of the planet
const SAVE = 'just-is-1';
let S = null, W = 0, H = 0, K = 1, mode = 'title', near = null, dir = 0, face = 1, step = 0, clock = 0, lift = 0, floats = [], auto = 0, needle = null;
let me = { skin: 2, hair: 0, tint: 1, shirt: 1 }, sound = true;

// ---- saving: this browser only ----
const load = () => { try { const d = JSON.parse(localStorage.getItem(SAVE)); return d && d.v === 1 ? d : null; } catch { return null; } };
const save = () => { const d = { v: 1, game: S, me, sound }; try { localStorage.setItem(SAVE, JSON.stringify(d)); } catch {} };

// ---- small helpers ----
function el(tag, props = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...kids.filter(Boolean)); return e; }
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const rand = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
let audio;
function play(...notes) { // [frequency, start, length]
  if (!sound) return;
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
    for (const [f, at, len, type] of notes) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = type || 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len); }
  } catch {}
}
const ring = { right: () => play([523, 0, .2], [659, .08, .2], [784, .16, .4]), wrong: () => play([196, 0, .3, 'sine'], [155, .16, .5, 'sine']), miss: () => play([330, 0, .15], [294, .1, .2]), pick: () => play([660, 0, .09], [880, .06, .16]) };
function react(r) { ring[r.kind](); if (r.coins) floats.push({ text: signed(r.coins), good: r.coins > 0, t: 0 }); if (r.text) $('say').textContent = r.text; hud(); save(); }

// ---- the strip at the top ----
$('meters').innerHTML = Object.entries(R.ROLES).map(([k, r]) => `<div>${r.meter}<span><i id="m-${k}" style="background:var(--${k})"></i></span></div>`).join('');
function hud() {
  $('dayname').textContent = 'Day ' + S.day; $('coins').textContent = S.coins;
  for (const k in S.m) { $('m-' + k).style.width = S.m[k] + '%'; $('m-' + k).parentNode.parentNode.title = `${R.ROLES[k].meter} ${Math.round(S.m[k])} out of 100`; }
  $('way').textContent = R.ease(S).name;
  const tilt = (S.trust - 55) * .42; $('slope').style.transform = $('ball').style.transform = `rotate(${tilt}deg)`;
}

// ---- the sheet: every conversation happens here ----
const sheet = $('sheet');
function open(tall, ...kids) { stop(); sheet.replaceChildren(...kids.filter(Boolean)); sheet.className = tall ? 'tall' : ''; sheet.hidden = false; $('pad').inert = true; sheet.scrollTop = 0; (sheet.querySelector('[data-first]') || sheet.querySelector('h2')).focus({ preventScroll: true }); }
function close() { sheet.hidden = true; $('pad').inert = false; needle = null; mode = 'walk'; }
const head = text => el('h2', { id: 'sh', tabIndex: -1, textContent: text });
const p = (text, cls = '') => el('p', { textContent: text, className: cls });
const main = (text, go) => { const b = el('button', { className: 'main', textContent: text, onclick: go }); b.dataset.first = ''; return b; };

function talk(item) {
  mode = 'talk';
  if (item.kind === 'sorry') return apology(item);
  const c = R.cases[item.c], e = R.ease(S), list = R.choices(S, item), note = el('p', { className: 'note', hidden: true });
  const opts = el('div', { className: 'opts' }, ...list.map(ch => el('button', { textContent: ch.text, onclick: ev => {
    const r = R.choose(S, item, ch); react(r);
    if (r.kind === 'miss') { ev.target.disabled = true; note.textContent = r.text; note.hidden = false; (opts.querySelector('button:not(:disabled)')).focus(); }
    else result(r, r.kind === 'wrong' ? `${c.who} will remember this. People trust you less, so the road gets harder.` : '');
  } })));
  open(false, p('You are the ' + R.ROLES[item.role].job.toLowerCase(), 'role'), head(c.who), p('“' + c.say + '”', 'quote'),
    e.clue ? p('“' + c.clue + '”', 'quote clue') : p(`${c.who} looks unsure of you and says no more.`, 'clue'), note, opts);
}
function apology(item) {
  const cost = Math.min(item.cost, S.coins);
  open(false, p('You let this person down before', 'role'), head(item.who), p('“I came to you for help, and you did me wrong.”', 'quote'),
    el('div', { className: 'opts' },
      el('button', { textContent: cost ? `Say sorry and pay back ${cost} coins` : 'Say sorry and promise to do better', onclick: () => { const r = R.saySorry(S, item); react(r); result(r, 'Trust is coming back.'); } }),
      el('button', { textContent: 'Look away', onclick: close })));
}
function result(r, more) {
  const good = r.kind === 'right';
  open(false, el('div', { className: 'result ' + (good ? 'good' : 'bad') }, el('span', { className: 'coin', textContent: r.coins ? signed(r.coins) : good ? 'Yes' : '0' }), el('div', {}, head(good ? 'That was right' : 'That was wrong'), p(r.text))), more && p(more, 'clue'), main('Carry on', close));
}
function repair(item) {
  mode = 'talk';
  const z = R.ease(S).zone, pin = el('i', { className: 'pin' }), note = el('p', { className: 'note', hidden: true }), name = R.WORK_NAME[item.type];
  const hit = main('Tighten now', () => { const r = R.mend(S, item, needle.x); react(r); if (r.kind === 'miss') { note.hidden = false; note.textContent = r.text; } else result(r); });
  open(false, p('You are the caretaker', 'role'), head(`The ${name} is broken`), p('Press when the marker is in the green. The more people trust you, the more of them lend a hand and the wider the green gets.'),
    el('div', { className: 'bar' }, el('i', { className: 'ok', style: `left:${50 - z * 50}%;width:${z * 100}%` }), pin), note, hit,
    el('div', { className: 'opts', style: 'margin-top:12px' }, el('button', { textContent: 'Cover it with tape and say it’s fixed', onclick: () => { const r = R.bodge(S, item); react(r); result(r); } })));
  needle = { x: 0, t: Math.random() * 3, pin };
}

// ---- dusk ----
function evening() {
  mode = 'evening';
  if (S.phase === 'day') { R.night(S); hud(); save(); }
  if (S.phase === 'shop') return shop();
  const can = S.coins >= S.bill;
  open(true, head(`Day ${S.day} is done`), el('ul', { className: 'lines' }, ...S.report.map(l => el('li', {}, l.text, l.coins ? el('b', { className: l.coins < 0 ? 'minus' : 'plus', textContent: signed(l.coins) }) : ''))),
    el('h3', { textContent: 'Looking after the planet' }),
    p(`Clean water, lamps and street sweepers cost ${S.bill} coins today${S.owed ? `, with ${S.owed} still owed from last time` : ''}. You have ${S.coins}.`),
    el('div', { className: 'two' }, main(can ? `Pay your share: ${S.bill} coins` : S.coins ? `Give what you have: ${S.coins} coins` : 'Ask the town for help this once', () => pay(true)), el('button', { className: 'plain', textContent: 'Don’t pay', onclick: () => pay(false) })));
}
function pay(yes) { const r = R.payBill(S, yes); react(r); r.won ? win() : shop(); }
function shop() {
  mode = 'evening'; const r = S.paid || { coins: 0, text: '' };
  const list = el('div', { className: 'shop' }, ...R.PROJECTS.map(q => { const own = S.owned[q.id]; return el('button', { className: own ? 'own' : '', disabled: !!own || S.coins < q.cost, onclick: () => { if (R.buy(S, q.id)) { ring.right(); hud(); save(); shop(); } } }, el('span', { textContent: q.name }), el('em', { textContent: own ? 'Built' : q.cost }), el('small', { textContent: q.does })); }));
  open(true, head(r.kind === 'wrong' ? 'You didn’t pay your share' : 'The planet is looked after'), p(r.text),
    el('h3', { textContent: `Build something for everyone (you have ${S.coins})` }), list, main(`Start day ${S.day + 1}`, () => { R.startDay(S); save(); hud(); close(); }));
}
function win() {
  mode = 'evening'; play([523, 0, .3], [659, .12, .3], [784, .24, .3], [1047, .36, .8]);
  open(true, head('This is how the world just is'), p('Medicine heals and never hurts. The law is on the side of the truth. The police are there to help. The planet is clean, and people keep it that way.'),
    p(`It took you ${S.day} days. You did the right thing ${S.right} times${S.wrong ? ` and got it wrong ${S.wrong} ${S.wrong > 1 ? 'times' : 'time'}, and you kept going` : ' and never once cheated'}.`), main('Keep looking after it', shop));
}

// ---- walking and acting ----
const nearest = () => { let best = null, d = 40 / PR; for (const i of R.left(S)) { const g = Math.abs(wrap(i.a - S.a)); if (g < d) { d = g; best = i; } } return best; };
const inPark = () => Math.abs(wrap(S.a - R.ROLES.planet.at)) < 26 * deg;
const job = () => Object.entries(R.ROLES).sort((a, b) => Math.abs(wrap(S.a - a[1].at)) - Math.abs(wrap(S.a - b[1].at)))[0][0];
let actWas = '';
function actLabel() {
  let text = 'Walk to someone', ok = true; const n = R.left(S).length;
  if (near) text = near.kind === 'litter' ? 'Pick it up' : near.kind === 'broken' ? `Mend the ${R.WORK_NAME[near.type].split(' ').pop()}` : near.kind === 'sorry' ? `Talk to ${near.who}` : `Help ${R.cases[near.c].who.replace('Two', 'two')}`;
  else if (!n) text = 'Finish the day';
  else if (inPark() && S.planted < R.TREES_A_DAY && S.coins >= R.TREE) text = `Plant a tree (${R.TREE} coins)`;
  else ok = false;
  if (text + ok !== actWas) { actWas = text + ok; $('act').textContent = text; $('act').disabled = !ok; }
}
function act() {
  if (mode !== 'walk') return;
  near = nearest(); actLabel(); if ($('act').disabled) return;
  if (!near) { if (!R.left(S).length) return evening(); const r = R.plant(S, S.a + face * .05); if (r) react({ ...r, kind: 'pick' }); return; }
  if (near.kind === 'litter') return react({ ...R.pickUp(S, near), kind: 'pick' });
  if (near.kind !== 'broken') { const g = wrap(near.a - S.a); if (g) face = Math.sign(g); }
  near.kind === 'broken' ? repair(near) : talk(near);
}
const held = new Set();
const steer = () => { dir = (held.has('r') ? 1 : 0) - (held.has('l') ? 1 : 0); };
function stop() { held.clear(); dir = 0; }
for (const [id, k] of [['left', 'l'], ['right', 'r']]) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); held.add(k); steer(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { held.delete(k); steer(); });
  b.addEventListener('contextmenu', e => e.preventDefault());
}
canvas.addEventListener('pointerdown', e => { if (mode !== 'walk' || e.clientY > H * .8) return; canvas.setPointerCapture(e.pointerId); held.add(e.clientX < W / 2 ? 'l' : 'r'); steer(); });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, stop);
$('act').addEventListener('click', act);
addEventListener('blur', stop);
addEventListener('keydown', e => {
  if (mode === 'talk' || mode === 'evening') {
    if (/^[1-9]$/.test(e.key)) sheet.querySelectorAll('.opts button')[e.key - 1]?.click();
    if (e.key === 'Tab') { const f = [...sheet.querySelectorAll('button:not(:disabled)')], a = document.activeElement, i = f.indexOf(a); if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
    return;
  }
  if (mode !== 'walk' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' }[e.key];
  if (k) { held.add(k); steer(); e.preventDefault(); }
  else if ((e.key === ' ' || e.key === 'Enter' || e.key === 'e') && !e.repeat && document.activeElement !== $('sound')) { e.preventDefault(); act(); }
});
addEventListener('keyup', e => { const k = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' }[e.key]; if (k) { held.delete(k); steer(); } });

// ---- drawing ----
const scenery = []; // houses and trees between the four places
for (const [d, k] of [[22, 0], [43, 1], [66, 2], [112, 3], [130, 4], [147, 5], [203, 6], [222, 7], [318, 8], [338, 9]]) scenery.push({ a: d * deg, house: k });
for (let i = 0; i < 34; i++) { const d = i * 10.6 + rand(i) * 5; if (![0, 90, 180, 270].some(z => Math.abs(wrap((d - z) * deg)) < 10 * deg)) scenery.push({ a: d * deg, tree: i }); }
for (let i = 0; i < 60; i++) scenery.push({ a: rand(i + 50) * TAU, flower: i });
const SPOT = { bikes: 20 * deg, recycle: 297 * deg, wind: 247 * deg };
const stones = Array.from({ length: 70 }, (_, i) => ({ a: rand(i + 9) * TAU, d: 34 + rand(i + 99) * 250, r: 5 + rand(i + 300) * 15, k: i % 5 }));
const look0 = { skin: 0, hair: 0, tint: 0, shirt: 0 };

function size() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * d; canvas.height = H * d; canvas.d = d; K = Math.max(.66, Math.min(1.3, Math.min(W / 500, H / 660))); if (H < 480) K = .58; }
addEventListener('resize', size); size();

function draw(t) {
  const d = canvas.d, g = S.m.planet / 100, dusk = mode === 'title' ? .12 : Math.max(0, (S.t - .55) / .45), lit = Math.min(1, dusk * 1.5), cam = S.a;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  const good = Math.min(1, g * 1.25 + .05);
  const top = A.mix(A.mix('#8d7468', '#1c9ad6', good), A.mix('#43303f', '#3b2a80', good), dusk), low = A.mix(A.mix('#d8b37c', '#c9f0ea', good), A.mix('#c76a3f', '#ff9a66', good), dusk);
  const side = H < 480 && !sheet.hidden, want = sheet.hidden ? 0 : side ? 0 : 1; lift += (want - lift) * .14;
  const X = side ? W * .19 : W / 2, base = mode === 'title' ? H * .67 : H < 480 ? H * .74 : H * .6, up = H < 480 ? base : Math.max(150 + 128 * K, H * .36), Y = base + (Math.min(base, up) - base) * lift;
  const sky = ctx.createLinearGradient(0, 0, 0, Y + 60); sky.addColorStop(0, top); sky.addColorStop(1, low); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  if (dusk > .45) for (let i = 0; i < 46; i++) A.dot(rand(i) * W, 110 + rand(i + 70) * Y * .6, 1 + rand(i + 8) * 1.1, `rgba(255,255,255,${(dusk - .45) * (.5 + .5 * Math.sin(t * 2 + i))})`);
  // the sun crosses the sky as the day goes by
  const q = mode === 'title' ? .22 : S.t, sx = W * (mode === 'title' ? .84 : .12 + .76 * q), sy = mode === 'title' ? Y - Math.min(Y * .36, 250 * K) : Y - 40 * K - Math.sin(Math.PI * (.14 + .82 * q)) * Math.min(Y * .56, 330);
  A.dot(sx, sy, 62 * K, '#ffffff2e'); A.dot(sx, sy, 44 * K, A.mix('#ffe9a0', '#ff8a5a', dusk)); A.dot(sx - 7 * K, sy - 7 * K, 32 * K, A.mix('#fff6d0', '#ffab7a', dusk));
  const cc = A.mix(A.mix('#a98f78', '#ffffff', good), A.mix('#6b4a55', '#f7a08f', good), dusk), n = Math.round(4 + (1 - g) * 7);
  for (let i = 0; i < n; i++) { const span = W + 300, x = ((rand(i + 3) * span + t * (5 + i % 3 * 3) - cam * PR * .16) % span + span) % span - 150; ctx.globalAlpha = .82; A.cloud(x, mode === 'title' ? Y * (.52 + .2 * rand(i + 31)) : Y * .24 + 50 + rand(i + 31) * Y * .42, (.6 + rand(i + 13) * .8) * K, cc); ctx.globalAlpha = 1; }
  if (g > .5 && dusk < .8) for (let i = 0; i < Math.round(g * 5); i++) A.bird(((i * 137 + t * 26) % (W + 80)) - 40, Y * (mode === 'title' ? .56 : .38) + Math.sin(t + i * 2) * 14 + i * 13, t + i, .8 * K);

  // far hills turn more slowly than the ground
  const C = Y + PR * K;
  for (const [k, sp, h, mixto] of [[0, .45, 96, .62], [1, .68, 54, .34]]) {
    ctx.fillStyle = A.mix(A.mix('#9d9457', k ? '#3aa873' : '#2f9c94', good), low, mixto); ctx.beginPath(); ctx.moveTo(-60, H + 9);
    for (let x = -60; x <= W + 60; x += 12) { const a = Math.atan2(x - X, PR * K), b = a + cam * sp, r = PR + h * (.62 + .24 * Math.sin(b * (k ? 13 : 8)) + .14 * Math.sin(b * 23 + k)); ctx.lineTo(X + Math.sin(a) * r * K * 1.02, C - Math.cos(a) * r * K); }
    ctx.lineTo(W + 60, H + 9); ctx.fill();
  }
  const view = Math.min(1.5, Math.asin(Math.min(1, (Math.max(X, W - X) / K) / PR)) + .3);
  const put = (a, f, sink = 0) => { const r = wrap(a - cam); if (Math.abs(r) > view) return; ctx.save(); ctx.translate(X, C); ctx.rotate(r); ctx.scale(K, K); ctx.translate(0, -PR + sink); f(r); ctx.restore(); };

  const at = s => put(s.a, () => 'house' in s ? A.house(s.house, lit) : A.tree(s.tree, Math.min(1, g * 1.15)));
  if (S.owned.wind) put(SPOT.wind, () => A.project.wind(lit, calm.matches ? 0 : t));
  scenery.filter(s => 'tree' in s).forEach(at); scenery.filter(s => 'house' in s).forEach(at);
  for (const k in R.ROLES) put(R.ROLES[k].at, () => A.build[k](lit, S));
  S.trees.forEach((a, i) => put(a, () => { ctx.scale(.62, .62); A.tree(i + 1, Math.min(1, g * 1.2)); }));
  if (S.owned.bikes) put(SPOT.bikes, () => A.project.bikes()); if (S.owned.recycle) put(SPOT.recycle, () => A.project.recycle());
  scenery.forEach(s => { if ('flower' in s && s.flower / 60 < g * 1.1 - .2) put(s.a, () => A.flower(s.flower)); });

  // the planet itself
  ctx.save(); ctx.translate(X, C); ctx.scale(K, K);
  const grass = A.mix(A.mix('#a8994e', '#4cc06d', good), '#3b3a6b', dusk * .35), disc = (r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); };
  disc(PR + 1.5, grass); disc(PR - 7, A.mix(A.mix('#e0c58a', '#ffe0a3', good), '#8a5a78', dusk * .45)); disc(PR - 20, A.mix(grass, '#2f1640', .3)); disc(PR - 29, '#7a3b5e'); disc(PR - 92, '#5a2a5a'); disc(PR - 178, '#42204f'); disc(PR - 270, '#2f1640');
  ctx.restore();
  for (const s of stones) put(s.a, () => { s.k === 0 ? (A.dot(0, 0, s.r * .5, '#ffbf3f99'), A.dot(-s.r * .15, -s.r * .15, s.r * .2, '#fff3c0aa')) : (A.dot(0, 0, s.r, '#ffffff12', s.r * .7), A.dot(-s.r * .2, -s.r * .2, s.r * .6, '#ffffff12', s.r * .35)); }, s.d);

  for (const w of R.WORKS) put(w.a, () => A.work(w.type, S.items.some(i => i.work === w.id), lit, t));
  for (const i of S.items) if (i.kind === 'litter') put(i.a, () => { if (i === near) A.dot(0, -10, 24 + Math.sin(t * 6) * 2, '#ffe08a90'); A.litter(i.look); }, 3);
  for (const i of S.items) if (i.kind === 'broken' && i === near) put(i.a, () => A.bubble('planet', t, true)); else if (i.kind === 'broken') put(i.a, () => A.bubble('planet', t));
  if (mode !== 'title') for (const i of S.items) if (i.kind === 'person' || i.kind === 'sorry') put(i.a, r => {
    A.person({ look: i.look || look0, face: r > 0 ? -1 : 1, mood: i.done ? i.mood : i.kind === 'sorry' ? 'sad' : 'ask', t: calm.matches ? 0 : t + i.id }); if (!i.done) A.bubble(i.kind === 'sorry' ? 'sorry' : i.role, t + i.id, i === near); });
  put(cam, () => A.person({ look: me, job: job(), face, walk: dir || mode === 'title' ? 1 : 0, step, t }), 4);

  // low trust is a headwind you can see
  if (mode === 'walk' && S.trust < 50 && dir && !calm.matches) for (let i = 0; i < Math.round((50 - S.trust) / 5); i++) { const x = W - ((t * 620 + rand(i) * W * 2) % (W + 200)), xx = dir > 0 ? x : W - x, y = Y - 20 - rand(i + 5) * 170 * K; A.line(p => { p.moveTo(xx, y); p.lineTo(xx + 46 * dir, y); }, '#ffffff8c', 2.5); }
  if (dusk > 0) { ctx.fillStyle = `rgba(47,22,90,${dusk * .2})`; ctx.fillRect(0, 0, W, H); }

  // a little map of the whole planet, buried in the middle of it
  const room = H - Y - 100;
  if (mode === 'walk' && room > 120) {
    const r = Math.min(64, room * .27), my = Y + 30 + (room - 20) / 2;
    A.dot(X, my, r + 21, '#2f1640'); ctx.strokeStyle = '#6b4481'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(X, my, r, 0, TAU); ctx.stroke();
    const spot = (a, f) => { const b = a - cam - Math.PI / 2; A.at(X + Math.cos(b) * r, my + Math.sin(b) * r, f); };
    for (const k in R.ROLES) { const b = R.ROLES[k].at - cam - Math.PI / 2; A.at(X + Math.cos(b) * (r - 21), my + Math.sin(b) * (r - 21), () => A.sign[k](8, '#c9afd8')); }
    for (const i of R.left(S)) spot(i.a, () => i.kind === 'litter' ? A.dot(0, 0, 3, '#fff') : (A.dot(0, 0, 7.5, '#2f1640'), A.dot(0, 0, 5.5, i.kind === 'broken' ? '#ff9a3c' : A.INK[i.kind === 'sorry' ? 'sorry' : i.role])));
    A.fill(p => { p.moveTo(X, my - r + 3); p.lineTo(X - 8, my - r - 13); p.lineTo(X + 8, my - r - 13); }, '#ffbf3f');
  }
  floats = floats.filter(f => f.t < 1.6);
  for (const f of floats) { ctx.globalAlpha = Math.min(1, (1.6 - f.t) * 2); ctx.font = `900 ${34}px Grandstander, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2f1640'; const y = Y - 118 * K - f.t * 38; ctx.strokeText(f.text, X, y); ctx.fillStyle = f.good ? '#ffd76a' : '#ff8d8d'; ctx.fillText(f.text, X, y); ctx.globalAlpha = 1; }
}

let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt;
  for (const f of floats) f.t += dt;
  if (mode === 'title') { if (!calm.matches) { S.a += dt * .1; step += dt * 8; } face = 1; }
  if (mode === 'walk') {
    if (dir) { const v = R.ease(S).speed; face = dir; S.a = ((S.a + dir * v * 235 * dt / PR) % TAU + TAU) % TAU; step += dt * 11 * v; }
    S.t += dt / R.DAY; near = nearest(); actLabel(); $('daybar').style.width = Math.min(100, S.t * 100) + '%';
    if (S.t >= 1) { S.t = 1; evening(); }
  }
  if (needle) { needle.t += dt; needle.x = .5 + .5 * Math.sin(needle.t * 2.5); needle.pin.style.left = needle.x * 100 + '%'; }
  draw(clock); requestAnimationFrame(frame);
}

// ---- starting ----
function begin(game) { S = game; document.body.className = ''; $('title').hidden = true; mode = 'walk'; dir = 0; hud(); save(); actWas = ''; if (S.phase !== 'day') evening(); else canvas.focus(); }
const old = load(); if (old) { me = old.me || me; sound = old.sound !== false; }
const kept = old && old.game;
$('sound').setAttribute('aria-pressed', sound);
$('sound').onclick = () => { sound = !sound; $('sound').setAttribute('aria-pressed', sound); save(); };
$('who').onclick = () => { me = { skin: (me.skin + 1) % 5, hair: (me.hair + 1 + (me.skin === 4 ? 1 : 0)) % 5, tint: (me.tint + 1) % 5, shirt: 1 }; try { localStorage.setItem(SAVE, JSON.stringify({ v: 1, game: kept, me, sound })); } catch {} };
S = R.newGame(); S.m.planet = 88; S.owned = { wind: true, bikes: true }; S.items = []; S.a = 12 * deg; // the title shows the world as it should be
if (kept) { $('play').textContent = `Carry on with day ${kept.day}`; $('fresh').hidden = false; }
$('play').onclick = () => { play([523, 0, .2]); begin(kept || R.newGame()); };
$('fresh').onclick = () => begin(R.newGame());
addEventListener('pagehide', () => { if (mode !== 'title') save(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode !== 'title') save(); });
// A new version of the page reloads it; carry straight on.
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) { hot.snapshot(() => ({ playing: mode !== 'title' })); if (hot.ready) hot.ready(d => { if (d && d.playing && kept && mode === 'title') begin(kept); }); }
window.JustIs = { get S() { return S; }, get mode() { return mode; }, get needle() { return needle; } }; // for the tests
requestAnimationFrame(frame);
}
