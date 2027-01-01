// node tests/voices.cjs : every line the game can say has a recording, and nothing it says in hundreds of games is off the script.
const assert = require('assert'), fs = require('fs'), path = require('path'), R = require('../rules.js'), L = require('../speech.js');
const have = {}; global.VOICE = (n, c) => { have[n] = c; };
for (const f of fs.readdirSync(path.join(__dirname, '../voice'))) new Function('VOICE', fs.readFileSync(path.join(__dirname, '../voice', f), 'utf8'))(global.VOICE);
const packs = L.packs(R.PROJECTS), script = new Set(Object.values(packs).flat().map(x => x.join('|'))), lack = [];
for (const [p, l] of Object.entries(packs)) for (const x of l) if (!have[p]?.[x.join('|')]) lack.push(x.join('|'));
const say = (...x) => x.forEach(t => assert(script.has('|' + t), 'not in the script: ' + t));
assert.deepEqual(Object.keys(L.people).sort(), R.cases.map(c => c.who).sort());
for (let g = 0; g < 400; g++) { const s = R.newGame(), honest = g % 5 / 4;
  for (let d = 0; d < 45; d++) { const said = r => { say(r.text || L.pick); if (r.coins) say((r.coins > 0 ? L.earned : L.lost)(Math.abs(r.coins))); };
    for (const i of R.left(s)) { if (Math.random() < .2) continue; const good = Math.random() < honest;
      if (i.kind === 'person') { if (Math.random() < .3) said(R.choose(s, i, { kind: 'miss', i: 0 })); said(R.choose(s, i, { kind: good ? 'right' : 'wrong' })); }
      else if (i.kind === 'sorry') { if (good) { say(L.sorry(Math.min(i.cost, s.coins))); const r = R.saySorry(s, i); say(r.text); if (r.coins) say(L.paid(-r.coins)); } }
      else if (i.kind === 'broken') said(good ? R.mend(s, i, .5) : R.bodge(s, i)); else if (good) R.pickUp(s, i); }
    for (const l of R.night(s)) { say(l.text); if (l.coins) say((l.coins < 0 ? L.lost : L.earned)(Math.abs(l.coins))); }
    say(L.day(s.day), L.bill(s.bill), L.have(s.coins), L.way(R.ease(s).name), L.days(s.day)); for (const k in s.m) say(L.state(R.ROLES[k].meter, s.m[k]));
    say(R.payBill(s, Math.random() < honest).text); if (g % 2) for (const q of R.PROJECTS) R.buy(s, q.id); say(L.have(s.coins)); R.startDay(s); } }
console.log(`${script.size} lines, ${lack.length} without a recording`); assert.equal(lack.length, 0, lack.slice(0, 5).join('\n'));
console.log('voices ok');
