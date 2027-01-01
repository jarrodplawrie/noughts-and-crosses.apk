// node tests/rules.cjs : plays hundreds of whole games by different kinds of player, and checks that honesty is the easier road.
const assert = require('assert'), R = require('../rules.js');
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

for (const c of R.cases) { assert(c.who && c.say && c.clue && c.right.length === 2 && c.miss.length === 2 && c.wrong.length === 2, c.who); }
for (const r of ['health', 'justice', 'safety']) assert.equal(R.cases.filter(c => c.role === r).length, 8);

// honest: share of decisions made honestly. skill: share of honest choices that are right first time.
function play(seed, honest, skill, days) {
  const rnd = rng(seed), s = R.newGame(rnd); let wonOn = 0, earned = 0;
  for (let d = 1; d <= days; d++) {
    // Time only passes while walking: about 1.6 laps of the planet reach everything at full speed.
    const reach = Math.min(1, R.ease(s).speed / 0.8);
    for (const i of R.left(s)) {
      if (rnd() > reach) continue;
      const good = rnd() < honest;
      if (i.kind === 'person') {
        while (!i.done) { const o = R.choices(s, i, rnd), miss = o.find(x => x.kind === 'miss'); earned += R.choose(s, i, !good ? o.find(x => x.kind === 'wrong') : miss && rnd() > skill ? miss : o.find(x => x.kind === 'right')).coins; }
      } else if (i.kind === 'sorry') { if (good) R.saySorry(s, i); }
      else if (i.kind === 'litter') { if (good) R.pickUp(s, i); }
      else if (good) { let n = 0; while (s.items.includes(i) && n++ < 50) R.mend(s, i, rnd()); } else R.bodge(s, i);
      assert(s.coins >= 0 && s.trust >= 0 && s.trust <= 100);
    }
    R.night(s); R.payBill(s, rnd() < honest);
    if (s.won && !wonOn) wonOn = d;
    for (const p of R.PROJECTS) R.buy(s, p.id);
    JSON.parse(JSON.stringify(s));
    R.startDay(s, rnd);
  }
  return { wonOn, trust: s.trust, projects: Object.keys(s.owned).length, speed: R.ease(s).speed, earned };
}
const many = (h, sk, days = 15) => { const g = Array.from({ length: 300 }, (_, i) => play(i + 1, h, sk, days)), av = f => g.reduce((a, x) => a + f(x), 0) / g.length;
  return { won: av(x => x.wonOn ? 1 : 0), day: g.filter(x => x.wonOn).reduce((a, x) => a + x.wonOn, 0) / (g.filter(x => x.wonOn).length || 1), trust: av(x => x.trust), projects: av(x => x.projects), speed: av(x => x.speed), earned: av(x => x.earned) }; };
const rows = { 'honest, clever': many(1, .9), 'honest, often unsure': many(1, .4), 'mostly honest': many(.85, .7), 'half and half': many(.5, .7), 'dishonest': many(0, .7) };
console.table(Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([a, b]) => [a, +b.toFixed(2)]))])));
assert(rows['honest, clever'].won === 1 && rows['honest, often unsure'].won > .95, 'an honest player always gets there, clever or not');
assert(rows['half and half'].won < .05 && rows.dishonest.won === 0, 'cheating does not win');
assert(rows['honest, often unsure'].speed > rows['half and half'].speed && rows['half and half'].speed > rows.dishonest.speed);

// A player who cheats for five days and then changes can still win.
{ let ok = 0; for (let k = 0; k < 100; k++) { const rnd = rng(k + 900), s = R.newGame(rnd);
  for (let d = 0; d < 40 && !s.won; d++) { const good = d >= 5;
    for (const i of R.left(s)) { if (rnd() > Math.min(1, R.ease(s).speed / .8)) continue;
      if (i.kind === 'person') R.choose(s, i, R.choices(s, i, rnd).find(x => x.kind === (good ? 'right' : 'wrong')));
      else if (good) i.kind === 'sorry' ? R.saySorry(s, i) : i.kind === 'litter' ? R.pickUp(s, i) : R.mend(s, i, .5); }
    R.night(s); R.payBill(s, good); R.startDay(s, rnd); }
  ok += s.won; } console.log('changed their ways after day 5 and still won:', ok + '%'); assert(ok === 100); }
console.log('rules ok');
