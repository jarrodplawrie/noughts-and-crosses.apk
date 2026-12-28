// Whole games against the computer on each level: scores, who starts, reloading and the keyboard.
const { serve, chromium, phone, see, ok, done } = require('./lib.cjs');
(async () => {
  const srv = await serve(),
    b = await chromium.launch(),
    wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const settle = async (p) => {
    for (let i = 0; i < 40; i++) {
      const s = await see(p);
      if (s.says !== "Computer's turn") return s;
      await wait(50);
    }
    throw Error('computer never moved');
  };
  const run = async (level, rounds) => {
    const p = await phone(b);
    await p.goto(srv.url);
    if (level !== 'medium') await p.tap('label:has(#op-' + level + ')');
    const tally = { you: 0, draw: 0, computer: 0 };
    let s,
      starts = [];
    for (let n = 0; n < rounds; n++) {
      s = await settle(p);
      starts.push(s.board.includes('o') ? 'computer' : 'you');
      while (!/win|draw/.test(s.says)) {
        const free = [...s.board].map((c, i) => (c === '.' ? i : -1)).filter((i) => i >= 0);
        await p.tap('#c' + free[(n * 7 + free.length * 3) % free.length]);
        s = await settle(p);
      }
      if (s.says === 'You win!') tally.you++;
      else if (s.says === 'Computer wins') tally.computer++;
      else tally.draw++;
      if (n === 0) {
        await p.tap('#c0');
        ok(level + ': hurried tap keeps the result', (await see(p)).says === s.says);
      }
      if (n === rounds - 1) break;
      await wait(720);
      if (n % 2) await p.tap('#again');
      else await p.tap('#c0');
    }
    s = await see(p);
    ok(
      `${level}: score adds up over ${rounds} rounds`,
      s.left === 'You ' + tally.you && s.draws === 'Draws ' + tally.draw && s.right === 'Computer ' + tally.computer,
      { s, tally },
    );
    ok(
      level + ': who starts alternates',
      starts.every((x, i) => x === (i % 2 ? 'computer' : 'you')),
      starts,
    );
    if (level === 'hard') ok('hard: not beaten', tally.you === 0, tally);
    await p.reload();
    const r = await see(p);
    ok(level + ': kept after a reload', r.left === s.left && r.right === s.right && r.mode === level && r.board === s.board, r);
    ok(level + ': no errors', !p.errors.length, p.errors.join());
    return p;
  };
  const [p] = await Promise.all([run('medium', 6), run('easy', 5), run('hard', 6)]);
  await p.tap('#reset');
  ok('reset names the level', (await p.textContent('#reset-text')).includes('Medium'));
  await p.tap('#reset-yes');
  let s = await see(p);
  ok('reset clears only the score', s.left === 'You 0' && s.right === 'Computer 0' && !s.buttons.includes('Reset scores'), s);
  // closing the page while the computer is thinking
  const q = await phone(b);
  await q.goto(srv.url);
  await q.tap('#c4');
  await q.reload();
  s = await settle(q);
  ok('computer still answers after a reload', (s.board.match(/o/g) || []).length === 1, s);
  // keyboard
  const k = await phone(b, { hasTouch: false, isMobile: false });
  await k.goto(srv.url);
  await k.focus('#c0');
  await k.keyboard.press('ArrowRight');
  await k.keyboard.press('ArrowDown');
  await k.keyboard.press('Enter');
  s = await see(k);
  ok('arrow keys and Enter', s.board === '....x....', s.board);
  s = await settle(k);
  ok('computer move is read out', /^Computer played row \d, column \d\. $/.test(s.heard), s.heard);
  ok('focus stays on the square', (await k.evaluate(() => document.activeElement.id)) === 'c4');
  await b.close();
  srv.close();
  done();
})().catch((e) => {
  console.error('CRASH', e);
  process.exit(1);
});
