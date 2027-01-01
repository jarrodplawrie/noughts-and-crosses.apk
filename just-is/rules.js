// The rules of Just Is. Nothing here draws or touches the page, so tests can play it directly.
// Honesty makes the game easier in exactly one place: ease(), which reads your trust.
const Rules = (() => {
  const cases = typeof CASES !== 'undefined' ? CASES : require('./cases.js');
  const TAU = Math.PI * 2, deg = d => d * Math.PI / 180;
  const ROLES = {
    health: { at: deg(0), job: 'Doctor', meter: 'Health' },
    justice: { at: deg(90), job: 'Lawyer', meter: 'Justice' },
    safety: { at: deg(180), job: 'Police officer', meter: 'Safety' },
    planet: { at: deg(270), job: 'Caretaker', meter: 'Planet' },
  };
  const PEOPLE = ['health', 'justice', 'safety'];
  const WORKS = [
    { id: 'lamp1', type: 'lamp', a: deg(31) }, { id: 'pump1', type: 'pump', a: deg(58) },
    { id: 'lamp2', type: 'lamp', a: deg(121) }, { id: 'road1', type: 'road', a: deg(138) },
    { id: 'lamp3', type: 'lamp', a: deg(211) }, { id: 'pump2', type: 'pump', a: deg(236) },
    { id: 'road2', type: 'road', a: deg(312) }, { id: 'lamp4', type: 'lamp', a: deg(328) },
  ];
  const WORK_NAME = { lamp: 'street lamp', pump: 'water pump', road: 'road' };
  const PROJECTS = [
    { id: 'bikes', name: 'Shared bicycles', cost: 50, does: 'You get around a quarter faster.' },
    { id: 'recycle', name: 'Recycling centre', cost: 60, does: 'Half as much litter each morning.' },
    { id: 'clinic', name: 'Free clinic wing', cost: 70, role: 'health', does: 'One fewer unhelpful choice as a doctor.' },
    { id: 'library', name: 'Open law library', cost: 70, role: 'justice', does: 'One fewer unhelpful choice as a lawyer.' },
    { id: 'club', name: 'Youth club', cost: 70, role: 'safety', does: 'One fewer unhelpful choice as a police officer.' },
    { id: 'wind', name: 'Wind turbines', cost: 90, does: 'The planet heals a little every night.' },
  ];
  const DAY = 95, GOAL = 90, TREE = 5, TREES_A_DAY = 3;
  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const shuffle = (list, rnd) => {
    const l = list.slice();
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  };

  // The whole idea of the game. Trust 0..100 in, how hard the world is out.
  function ease(s) {
    const t = s.trust / 100, mess = s.items.filter(i => i.kind === 'litter').length;
    return {
      name: s.trust >= 75 ? 'Downhill' : s.trust >= 50 ? 'Level' : s.trust >= 30 ? 'Uphill' : 'Steep',
      speed: (0.6 + 0.7 * t) * (s.owned.bikes ? 1.25 : 1) * (1 - Math.min(0.2, mess * 0.015)),
      pay: 0.6 + 0.9 * t,             // grateful people add a little
      zone: 0.12 + 0.26 * t,          // share of the repair bar that counts as a good fix
      clue: s.trust >= 35,            // do people tell you the second line?
      fewer: s.trust >= 75 ? 1 : 0,   // unhelpful choices that disappear
      mess: Math.round((1 - t) * 5),  // extra litter each morning
    };
  }
  const coins = (s, n) => { const was = s.coins; s.coins = Math.max(0, Math.round(s.coins + n)); return s.coins - was; };
  const meter = (s, r, n) => { s.m[r] = clamp(s.m[r] + n); };
  const trust = (s, n) => { s.trust = clamp(s.trust + n); };

  function newGame(rnd = Math.random) {
    const s = { v: 1, day: 0, t: 0, a: deg(-20), coins: 30, trust: 50, m: { health: 45, justice: 45, safety: 45, planet: 45 },
      owned: {}, items: [], grudges: [], trees: [], planted: 0, owed: 0, deck: {}, next: 1, right: 0, wrong: 0, won: false, phase: 'day' };
    startDay(s, rnd);
    return s;
  }

  function draw(s, role, rnd) {
    if (!s.deck[role] || !s.deck[role].length) s.deck[role] = shuffle(cases.map((c, i) => i).filter(i => cases[i].role === role), rnd);
    return s.deck[role].pop();
  }
  const look = rnd => ({ skin: Math.floor(rnd() * 5), hair: Math.floor(rnd() * 5), tint: Math.floor(rnd() * 5), shirt: Math.floor(rnd() * 6) });

  function startDay(s, rnd = Math.random) {
    s.day++; s.t = 0; s.planted = 0; s.phase = 'day';
    // Yesterday's litter and breakages are still there.
    s.items = s.items.filter(i => i.kind === 'litter' || i.kind === 'broken');
    const e = ease(s);
    for (const role of PEOPLE) {
      const upset = s.grudges.filter(g => g.role === role);
      const spots = shuffle([-37, -25, -13, 13, 25, 37], rnd).map(d => ROLES[role].at + deg(d + rnd() * 4 - 2));
      for (let k = 0; k < 2; k++) s.items.push({ id: s.next++, kind: 'person', role, a: spots.pop(), c: draw(s, role, rnd), look: look(rnd), tries: 0 });
      for (const g of upset.slice(0, 2)) s.items.push({ id: s.next++, kind: 'sorry', role, a: spots.pop(), who: g.who, cost: g.cost, look: g.look, g: g.id });
    }
    let litter = 3 + e.mess + (s.owed ? 2 : 0);
    if (s.owned.recycle) litter = Math.ceil(litter / 2);
    addLitter(s, litter, rnd);
    breakSome(s, s.trust < 30 || s.owed ? 2 : 1, rnd);
    return s;
  }
  function addLitter(s, n, rnd) {
    const room = 14 - s.items.filter(i => i.kind === 'litter').length;
    for (let k = 0; k < Math.min(n, room); k++) s.items.push({ id: s.next++, kind: 'litter', look: Math.floor(rnd() * 3), a: rnd() * TAU });
  }
  function breakSome(s, n, rnd) {
    const ok = shuffle(WORKS.filter(w => !s.items.some(i => i.work === w.id)), rnd);
    for (const w of ok.slice(0, n)) s.items.push({ id: s.next++, kind: 'broken', work: w.id, type: w.type, a: w.a, tries: 0 });
  }

  // What the player can choose from, shuffled.
  function choices(s, item, rnd = Math.random) {
    const c = cases[item.c], drop = ease(s).fewer + (PROJECTS.some(p => p.role === item.role && s.owned[p.id]) ? 1 : 0);
    const miss = shuffle(c.miss.map((m, i) => ({ kind: 'miss', i, text: m[0] })), rnd).slice(Math.min(drop, 2));
    return shuffle([{ kind: 'right', text: c.right[0] }, { kind: 'wrong', text: c.wrong[0] }, ...miss], rnd);
  }

  function choose(s, item, choice) {
    const c = cases[item.c], r = item.role;
    if (choice.kind === 'miss') {
      item.tries++;
      return { kind: 'miss', coins: 0, text: (r === 'health' ? 'No harm done, because medicine here never hurts. But ' : 'That doesn’t help: ') + c.miss[choice.i][1] };
    }
    item.done = true;
    if (choice.kind === 'right') {
      s.right++; item.mood = 'happy';
      trust(s, 3); meter(s, r, 5);
      return { kind: 'right', text: c.right[1], coins: coins(s, Math.max(6, 14 - item.tries * 3) * ease(s).pay) };
    }
    s.wrong++; item.mood = 'sad';
    const cost = 20;
    s.grudges.push({ id: item.id, role: r, who: c.who, cost: 10, look: item.look });
    trust(s, -10); meter(s, r, -8);
    return { kind: 'wrong', text: c.wrong[1], coins: coins(s, -cost) };
  }

  // Anyone you wronged comes back. Putting it right is always possible, even with an empty purse.
  function saySorry(s, item) {
    item.done = true; item.kind = 'person'; item.mood = 'happy';
    s.grudges = s.grudges.filter(g => g.id !== item.g);
    trust(s, 7); meter(s, item.role, 5);
    return { kind: 'right', text: 'You owned up and made it good. That takes some courage.', coins: coins(s, -item.cost) };
  }

  function pickUp(s, item) {
    s.items = s.items.filter(i => i !== item);
    meter(s, 'planet', 1); trust(s, 0.3);
    return { kind: 'right', coins: coins(s, 2) };
  }
  // where: 0..1 along the repair bar. The good part is centred on 0.5.
  function mend(s, item, where) {
    if (Math.abs(where - 0.5) > ease(s).zone / 2) { item.tries++; return { kind: 'miss', coins: 0, text: 'Not quite tight. Have another go.' }; }
    s.items = s.items.filter(i => i !== item);
    s.right++; trust(s, 1.5); meter(s, 'planet', 3);
    return { kind: 'right', text: 'Fixed properly. It will last.', coins: coins(s, Math.max(6, 12 - item.tries * 2) * ease(s).pay) };
  }
  function bodge(s, item) {
    s.wrong++; item.tries = 0; item.bodged = true;
    trust(s, -7); meter(s, 'planet', -5);
    return { kind: 'wrong', text: 'It fell apart as soon as you let go. It still needs mending, and people saw.', coins: coins(s, -12) };
  }
  function plant(s, a) {
    if (s.coins < TREE || s.planted >= TREES_A_DAY) return null;
    s.planted++; s.trees.push(a); if (s.trees.length > 40) s.trees.shift();
    meter(s, 'planet', 2); trust(s, 0.5);
    return { kind: 'right', coins: coins(s, -TREE) };
  }

  const left = s => s.items.filter(i => !i.done);

  // Dusk: whatever was left undone is counted once.
  function night(s) {
    s.phase = 'bill';
    const todo = left(s), n = k => todo.filter(i => i.kind === k).length, lines = [];
    const people = n('person'), litter = n('litter'), broken = n('broken'), sorry = n('sorry');
    for (const i of todo) if (i.kind === 'person') meter(s, i.role, -3);
    if (people) lines.push({ text: `${people} ${people > 1 ? 'people' : 'person'} went home without help`, coins: 0 });
    if (litter) { meter(s, 'planet', -litter); lines.push({ text: `${litter} ${litter > 1 ? 'pieces' : 'piece'} of litter left lying`, coins: coins(s, -2 * litter) }); }
    if (broken) { meter(s, 'planet', -2 * broken); lines.push({ text: `${broken} ${broken > 1 ? 'things' : 'thing'} left broken`, coins: coins(s, -5 * broken) }); }
    if (sorry) { trust(s, -3 * sorry); lines.push({ text: `${sorry} ${sorry > 1 ? 'people are' : 'person is'} still waiting for an apology`, coins: 0 }); }
    if (!lines.length) lines.push({ text: 'Everyone was helped and nothing was left undone', coins: coins(s, 10) });
    if (s.owned.wind) { meter(s, 'planet', 4); lines.push({ text: 'The wind turbines ran all day', coins: 0 }); }
    s.bill = 18 + Math.min(12, s.day * 2) + s.owed;
    s.report = lines;
    return lines;
  }
  function payBill(s, pay) {
    let r;
    if (!pay) {
      s.wrong++; s.owed = Math.round(s.bill * 0.5);
      trust(s, -8); meter(s, 'planet', -10);
      r = { kind: 'wrong', coins: coins(s, -10), text: `You were fined, and ${s.owed} coins are added to tomorrow’s bill. Expect more litter and more breakages.` };
    } else if (s.coins < s.bill) {
      r = { kind: 'right', coins: coins(s, -s.coins), text: 'You gave what you had, and the town covered the rest. Nobody holds that against you.' };
      s.owed = 0; meter(s, 'planet', 2);
    } else {
      r = { kind: 'right', coins: coins(s, -s.bill), text: 'Clean water, working lamps and swept streets for another day.' };
      s.owed = 0; trust(s, 2); meter(s, 'planet', 5);
    }
    s.phase = 'shop'; s.paid = r;
    if (!s.won && Object.values(s.m).every(v => v >= GOAL)) { s.won = true; r.won = true; }
    return r;
  }
  function buy(s, id) {
    const p = PROJECTS.find(x => x.id === id);
    if (!p || s.owned[id] || s.coins < p.cost) return false;
    s.owned[id] = true; coins(s, -p.cost); trust(s, 2);
    return true;
  }
  return { ROLES, WORKS, WORK_NAME, PROJECTS, DAY, GOAL, TREE, TREES_A_DAY, TAU, cases, ease, newGame, startDay, choices, choose, saySorry, pickUp, mend, bodge, plant, left, night, payBill, buy };
})();
if (typeof module !== 'undefined') module.exports = Rules;
