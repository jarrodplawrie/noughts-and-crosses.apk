// Fights the Hush with a simple look-ahead player, to prove it can be beaten.  node tests/boss.cjs
require('../js/levels.js'); require('../js/sim.js');
const L = Levels.build(4), S = Sim.start(L, { glide: 1, thread: 1, dash: 1 }), cp = L.ents.filter(e => e.t === 'check').pop();
S.p.x = cp.x; S.p.y = Sim.ground(L, cp.x); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const copy = s => ({ ...s, p: { ...s.p }, pw: s.pw, ents: s.ents.filter(e => e.x > L.arena[0] - 200).map(e => ({ ...e })), got: [...s.got], em: s.em.map(m => ({ ...m })), shots: s.shots.map(m => ({ ...m })), ev: [] });
const boss = s => s.ents.find(e => e.t === 'hush'), pick = () => { const d = rnd(); return { l: d < .35 ? 1 : 0, r: d > .65 ? 1 : 0, j: rnd() < .4 ? 1 : 0, a: rnd() < .55 ? 1 : 0, u: rnd() < .4 ? 1 : 0, d: rnd() < .08 ? 1 : 0 }; };
const t0 = Date.now(); let hits = 0;
while (!S.win && S.t < 240 && Date.now() - t0 < 50000) {
  let best = null, top = -1e9;
  for (let n = 0; n < 22; n++) {
    const T = copy(S), plan = [0, 0, 0, 0, 0, 0].map(pick); let pen = 0;
    for (const k of plan) for (let i = 0; i < 20; i++) Sim.step(L, T, k);
    const b = boss(T); pen = (T.p.hp - S.p.hp) * 12 - (T.p.dead ? 60 : 0) + (boss(S).hp - b.hp) * 4 - (b.st === 'wait' ? Math.abs(T.p.x - L.arena[0] - 300) * .1 : Math.abs(T.p.x - b.x) * .004);
    if (pen > top) { top = pen; best = plan[0]; }
  }
  const hp = S.p.hp; for (let i = 0; i < 20; i++) Sim.step(L, S, best); if (S.p.hp < hp) hits++; S.ev = [];
}
console.log(S.win ? `beaten in ${S.t.toFixed(0)}s of play, hit ${hits} times, ${S.deaths} deaths` : `NOT beaten: boss ${boss(S).hp}, t ${S.t.toFixed(0)}, deaths ${S.deaths}`); process.exitCode = S.win ? 0 : 1;
