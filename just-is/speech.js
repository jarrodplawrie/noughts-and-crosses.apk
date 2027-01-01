// Everything the game can say out loud. The game and the recording tool both read it, so they always agree word for word.
// A line is [who, text]: who is a name from cases.js, or '' for the narrator.
const Lines = (() => {
  const cases = typeof CASES !== 'undefined' ? CASES : require('./cases.js');
  const people = typeof PEOPLE !== 'undefined' ? PEOPLE : cases.PEOPLE;
  const n = (k, one, many) => `${k} ${k === 1 ? one : many || one + 's'}`;
  const L = {
    people,
    title: 'Just Is. Doctors heal, lawyers help, police protect, and everyone looks after the planet. Do right by people, and the road gets easier. Press the yellow button to start.',
    how: [
      'Walk around the planet with the two arrow buttons, or the arrow keys.',
      'When you see someone with a bubble over their head, stop beside them and press the big yellow button.',
      'Listen to them, then choose what to do. Being honest makes the game easier. Cheating makes it harder.',
      'Pick up litter and mend what is broken before the sun goes down.',
    ],
    what: 'What will you do?', right: 'That was right.', wrong: 'That was wrong.',
    help: who => `Help ${who.replace('Two', 'two')}`, talkTo: who => `Talk to ${who.replace('Two', 'two')}`,
    unsure: who => `${who} ${who === 'Two neighbours' ? 'look unsure of you and say' : 'looks unsure of you and says'} no more.`,
    remember: who => `${who} will remember this. People trust you less, so the road gets harder.`,
    miss: (c, i) => (c.role === 'health' ? 'No harm done, because medicine here never hurts. But ' : 'That doesn’t help: ') + c.miss[i][1],
    letDown: 'You let this person down before.', hurt: 'I came to you for help, and you did me wrong.',
    sorry: cost => cost ? `Say sorry and pay back ${n(cost, 'coin')}` : 'Say sorry and promise to do better', away: 'Look away',
    owned: 'You owned up and made it good. That takes some courage.', back: 'Trust is coming back.',
    earned: k => `You earned ${n(k, 'coin')}.`, lost: k => `You lost ${n(k, 'coin')}.`, paid: k => `You paid ${n(k, 'coin')}.`,
    broken: t => `The ${t} is broken`, mend: 'Press when the marker is in the green. The more people trust you, the more of them lend a hand and the wider the green gets.',
    tighten: 'Tighten now', tape: 'Cover it with tape and say it’s fixed', loose: 'Not quite tight. Have another go.', fixed: 'Fixed properly. It will last.',
    fell: 'It fell apart as soon as you let go. It still needs mending, and people saw.',
    pick: 'Pick it up', mendIt: t => `Mend the ${t.split(' ').pop()}`, plant: 'Plant a tree', finish: 'Finish the day',
    day: d => d <= 20 ? `Day ${d} is done` : 'The day is done',
    nights: {
      person: k => `${n(k, 'person', 'people')} went home without help`, litter: k => `${n(k, 'piece')} of litter left lying`,
      broken: k => `${n(k, 'thing')} left broken`, sorry: k => `${k} ${k > 1 ? 'people are' : 'person is'} still waiting for an apology`,
      all: 'Everyone was helped and nothing was left undone', wind: 'The wind turbines ran all day',
    },
    after: 'Looking after the planet',
    bill: k => `Clean water, lamps and street sweepers cost ${k} coins today.`, owed: 'That includes what you still owed from last time.',
    have: k => k <= 60 ? `You have ${n(k, 'coin')}.` : `You have more than ${k <= 80 ? 60 : k <= 100 ? 80 : Math.min(1000, Math.floor((k - 1) / 50) * 50)} coins.`,
    share: 'Pay your share', give: 'Give what you have', ask: 'Ask the town for help this once', dont: 'Don’t pay',
    fined: k => `You were fined, and ${k} coins are added to tomorrow’s bill. Expect more litter and more breakages.`,
    gave: 'You gave what you had, and the town covered the rest. Nobody holds that against you.', good: 'Clean water, working lamps and swept streets for another day.',
    looked: 'The planet is looked after', unpaid: 'You didn’t pay your share',
    build: 'Build something for everyone.', built: 'Built', costs: k => `It costs ${k} coins.`, next: 'Start the next day',
    won: 'This is how the world just is.', world: 'Medicine heals and never hurts. The law is on the side of the truth. The police are there to help. The planet is clean, and people keep it that way.',
    days: k => k <= 40 ? `It took you ${n(k, 'day')}.` : 'It took you more than 40 days.', clean: 'You never once cheated.', slips: 'You got some things wrong, and you kept going.',
    state: (m, v) => `${m} is ${v >= 90 ? 'where it should be' : v >= 65 ? 'nearly there' : v >= 40 ? 'getting better' : 'in trouble'}.`, way: w => `The way ahead is ${w.toLowerCase()}.`,
    keep: 'Keep looking after it', carry: 'Carry on', go: 'Let’s go', on: 'I will read everything to you.',
    job: j => `You are the ${j}.`,
  };
  const to = (a, b, f) => Array.from({ length: b - a + 1 }, (_, i) => f(a + i));
  // Grouped into packs, so a game only loads the people it meets today.
  L.packs = projects => {
    const N = list => list.map(t => ['', t]), P = {};
    P.narrator = N([L.title, ...L.how, L.what, L.right, L.wrong, L.letDown, L.owned, L.back, L.away, L.sorry(0), ...['street lamp', 'water pump', 'road'].flatMap(t => [L.broken(t), L.mendIt(t)]),
      L.mend, L.tighten, L.tape, L.loose, L.fixed, L.fell, L.pick, L.plant, L.finish, L.nights.all, L.nights.wind, L.after, L.owed, L.share, L.give, L.ask, L.dont, L.gave, L.good, L.looked, L.unpaid,
      L.build, L.built, L.next, L.won, L.world, L.clean, L.slips, ...['Health', 'Justice', 'Safety', 'Planet'].flatMap(m => [0, 50, 70, 95].map(v => L.state(m, v))), ...['Downhill', 'Level', 'Uphill', 'Steep'].map(L.way), L.keep, L.carry, L.go, L.on, ...['doctor', 'lawyer', 'police officer', 'caretaker'].map(L.job), ...projects.flatMap(p => [p.name, p.does]), ...new Set(projects.map(p => L.costs(p.cost)))]);
    P.numbers = N([...new Set([...to(1, 24, L.earned), ...to(1, 40, L.lost), ...to(1, 10, L.paid), ...to(1, 10, L.sorry), ...to(1, 21, L.day), ...to(1, 41, L.days), ...to(1, 6, L.nights.person), ...to(1, 14, L.nights.litter), ...to(1, 8, L.nights.broken), ...to(1, 6, L.nights.sorry),
      ...to(20, 60, L.bill), ...to(10, 30, L.fined), ...to(0, 100, L.have), ...to(2, 21, k => L.have(k * 50 + 1))])]);
    for (const c of cases) { const w = c.who;
      P[L.file(w)] = [[w, c.say], [w, c.clue], [w, people[w].thanks], [w, L.hurt], ...N([L.help(w), L.talkTo(w), L.unsure(w), L.remember(w), c.right[0], c.right[1], c.miss[0][0], c.miss[1][0], L.miss(c, 0), L.miss(c, 1), c.wrong[0], c.wrong[1]])]; }
    return P;
  };
  L.file = w => w.normalize('NFD').replace(/[^a-z ]/gi, '').trim().toLowerCase().replace(/ /g, '-');
  return L;
})();
if (typeof module !== 'undefined') module.exports = Lines;
