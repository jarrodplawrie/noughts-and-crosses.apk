// Two phones sending each other links, including old links, a browser that forgets everything and one that can't copy.
const { serve, chromium, phone, see, ok, done } = require('./lib.cjs');
(async () => {
  const srv = await serve(),
    b = await chromium.launch(),
    clip = (p) => p.evaluate(() => navigator.clipboard.readText()),
    wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const open = async (p, l) => {
    await p.goto('about:blank');
    await p.goto(l);
    await p.waitForTimeout(60);
  };
  // Plays a square and waits for its link to be copied.
  const play = async (p, c) => {
    await p.tap('#c' + c);
    await p.waitForFunction(() => document.getElementById('note').textContent.startsWith('Link copied'));
  };
  const A = await phone(b),
    B = await phone(b);
  await A.goto(srv.url);
  let a = await see(A);
  ok(
    'opens on a game against the computer',
    a.mode === 'medium' && a.says === 'Your turn' && a.board === '.........' && a.phones === '',
    a,
  );
  await A.tap('label:has(#op-friend)');
  a = await see(A);
  ok(
    'Friend starts on two phones',
    a.phones === 'two' && a.note === 'Make a move, then send your friend the link.' && a.buttons.join() === 'Paste reply',
    a,
  );
  await play(A, 4);
  a = await see(A);
  let l = await clip(A);
  ok('a move copies its own link', l.startsWith(srv.url + '#xo-') && /-x-4-0-0-0$/.test(l), l);
  ok(
    'and says what to do next',
    a.says === "Friend's turn" &&
      a.note === 'Link copied. Paste it into Snapchat.' &&
      a.buttons.join() === 'Copy link,Start again,Paste reply' &&
      a.leftMark === 'x' &&
      a.turn === 'right',
    a,
  );
  await A.tap('#c0');
  a = await see(A);
  ok('no second go', a.board === '....x....', a.board);
  await open(B, l);
  let s = await see(B);
  ok(
    'friend opens it: my cross, their turn as noughts',
    s.board === '....x....' &&
      s.says === 'Your turn' &&
      s.leftMark === 'o' &&
      s.phones === 'two' &&
      s.heard === 'Friend played row 2, column 2. ' &&
      s.turn === 'left',
    s,
  );
  await play(B, 1);
  l = await clip(B);
  await open(A, l);
  a = await see(A);
  ok(
    'reply comes back',
    a.board === '.o..x....' &&
      a.says === 'Your turn' &&
      a.leftMark === 'x' &&
      a.note === 'Make your move, then send the link back.' &&
      a.buttons.join() === 'Start again',
    a,
  );
  await play(A, 0);
  await open(B, await clip(A));
  await play(B, 2);
  await open(A, await clip(B));
  await play(A, 8);
  a = await see(A);
  l = await clip(A);
  ok(
    'winning move: win shown, highlighted, scored, copied',
    a.says === 'You win!' &&
      a.left === 'You 1' &&
      a.right === 'Friend 0' &&
      a.swipes === 1 &&
      a.note === 'Link copied. Send it so they can go next.' &&
      a.buttons.join() === 'Copy link,Paste reply,Reset scores',
    a,
  );
  await open(B, l);
  s = await see(B);
  ok(
    'friend sees how it ended and goes next',
    s.says === 'Friend wins' &&
      s.left === 'You 0' &&
      s.right === 'Friend 1' &&
      s.swipes === 1 &&
      s.note === 'You start the next round.' &&
      s.buttons.join() === 'Play again,Reset scores',
    s,
  );
  await B.tap('#c5');
  s = await see(B);
  ok('a hurried tap does not wipe the result', s.says === 'Friend wins', s.says);
  await wait(750);
  await B.tap('#again');
  s = await see(B);
  ok(
    'next round: noughts first, score kept',
    s.board === '.........' && s.says === 'Your turn' && s.leftMark === 'o' && s.right === 'Friend 1',
    s,
  );
  await play(B, 4);
  l = await clip(B);
  ok('score travels in the link', /-o-4-1-0-0$/.test(l), l);
  await open(A, l);
  a = await see(A);
  ok('round two arrives', a.board === '....o....' && a.says === 'Your turn' && a.leftMark === 'x' && a.left === 'You 1', a);
  // a draw, then who starts
  for (const [p, q, c] of [
    [A, B, 0],
    [B, A, 2],
    [A, B, 6],
    [B, A, 3],
    [A, B, 5],
    [B, A, 1],
    [A, B, 7],
  ]) {
    await p.tap('#c' + c);
    await wait(70);
    await open(q, await clip(p));
  }
  s = await see(B);
  await play(B, 8);
  s = await see(B);
  ok('draw counted', s.says === "It's a draw" && s.draws === 'Draws 1' && s.swipes === 0, s);
  l = await clip(B);
  await open(A, l);
  a = await see(A);
  ok(
    'draw arrives, other player starts',
    a.says === "It's a draw" && a.draws === 'Draws 1' && a.left === 'You 1' && a.buttons[0] === 'Play again',
    a,
  );
  // links tapped out of order
  await wait(750);
  await A.tap('#c0');
  await play(A, 0);
  const l1 = await clip(A);
  await open(B, l1);
  await play(B, 4);
  const l2 = await clip(B);
  await open(B, l1);
  s = await see(B);
  ok(
    'tapping an old link shows the latest',
    s.board === 'x...o....' && s.note === 'That was an older link. This is the latest.' && s.buttons[0] === 'Copy link',
    s,
  );
  await open(B, l2);
  s = await see(B);
  ok('tapping your own link still knows it is yours', s.says === "Friend's turn" && s.leftMark === 'o', s);
  // own link opened in a browser that knows nothing (chat app versus normal browser), then the real reply
  const C = await phone(b);
  await open(C, l1);
  await play(C, 8);
  await open(C, l2);
  s = await see(C);
  ok(
    'a stray move on your own link never locks you out',
    s.says === 'Your turn' && s.leftMark === 'x' && s.board === 'x...o....',
    s,
  );
  await play(C, 8);
  s = await see(C);
  ok('and you can play on', s.board === 'x...o...x' && s.says === "Friend's turn", s);
  // switching away and back
  await C.tap('label:has(#op-hard)');
  s = await see(C);
  ok('computer game while waiting', s.mode === 'hard' && s.board === '.........' && s.note === '' && s.hash === '', s);
  await C.reload();
  s = await see(C);
  ok('reload stays on it', s.mode === 'hard', s.mode);
  await C.tap('label:has(#op-friend)');
  s = await see(C);
  ok('friend game still there', s.board === 'x...o...x' && s.says === "Friend's turn" && s.hash.startsWith('#xo-'), s);
  await C.reload();
  s = await see(C);
  ok('and after a reload', s.board === 'x...o...x' && s.says === "Friend's turn" && s.leftMark === 'x', s);
  await C.tap('label:has(#ph-one)');
  s = await see(C);
  ok('one phone', s.says === 'Crosses to play' && s.phones === 'friend' && s.left === 'Crosses 0', s);
  await C.tap('#c0');
  await C.tap('#c1');
  s = await see(C);
  ok('one phone takes turns', s.board === 'xo.......' && s.says === 'Crosses to play', s);
  await C.tap('label:has(#op-easy)');
  await C.tap('label:has(#op-friend)');
  s = await see(C);
  ok('Friend remembers one phone', s.phones === 'friend', s);
  // starting over while waiting, and resetting
  await C.tap('label:has(#ph-two)');
  await C.tap('#again');
  s = await see(C);
  ok(
    'start again keeps the score and gives you the first go',
    s.board === '.........' && s.says === 'Your turn' && s.left === 'You 1' && s.leftMark === 'x',
    s,
  );
  await play(C, 4);
  await open(B, await clip(C));
  s = await see(B);
  ok('the restarted round reaches the friend', s.board === '....x....' && s.says === 'Your turn' && s.right === 'Friend 1', s);
  await B.tap('#reset');
  ok('reset asks first', await B.isVisible('#ask-reset'));
  await B.tap('#reset-no');
  s = await see(B);
  ok('cancel keeps scores', s.right === 'Friend 1', s);
  await B.tap('#reset');
  await B.tap('#reset-yes');
  s = await see(B);
  ok(
    'reset starts from nil',
    s.left === 'You 0' && s.right === 'Friend 0' && s.draws === 'Draws 0' && s.board === '.........' && s.says === 'Your turn',
    s,
  );
  await play(B, 4);
  await open(C, await clip(B));
  s = await see(C);
  ok('fresh match reaches the other phone', s.left === 'You 0' && s.board === '....x....' && s.leftMark === 'o', s);
  // pasting
  await play(C, 0);
  const l3 = await clip(C);
  await open(B, l3);
  await play(B, 8);
  const l4 = await clip(B);
  await C.tap('#paste');
  await C.fill('#link-in', 'no game here');
  await C.tap('#paste-yes');
  ok('nonsense is refused kindly', (await C.textContent('#wrong')).includes('no game'));
  await C.fill('#link-in', 'your go mate ' + l4 + ' lol');
  await C.tap('#paste-yes');
  s = await see(C);
  ok('a pasted message opens', s.board === 'o...x...x' && s.says === 'Your turn' && !(await C.isVisible('#ask-paste')), s);
  // a link landing in a tab that is already open
  await play(C, 1);
  const l5 = await clip(C);
  await B.evaluate((h) => {
    location.hash = h;
  }, l5.split('#')[1]);
  await wait(80);
  s = await see(B);
  ok('a link opened over the same tab', s.board === 'oo..x...x' && s.says === 'Your turn', s);
  // browsers that will not store anything or copy anything
  const D = await phone(b, {
    init: () => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked');
        },
      });
      if (navigator.clipboard) navigator.clipboard.writeText = () => Promise.reject(new Error('no'));
      const e = document.execCommand;
      window.__exec = false;
      document.execCommand = function () {
        return window.__exec ? e.apply(document, arguments) : false;
      };
    },
  });
  await open(D, l5);
  await D.tap('#c6');
  await wait(80);
  s = await see(D);
  ok(
    'no storage, no clipboard: still plays, no pop-up',
    s.board === 'oo..x.x.x' && s.note === 'Copy the link and paste it into Snapchat.' && !(await D.isVisible('#ask-copy')),
    s,
  );
  await D.tap('#copy');
  await wait(80);
  ok(
    'Copy link shows the link to copy by hand',
    (await D.isVisible('#ask-copy')) && /-x-40816-0-0-0$|-x-408[0-9]+-0-0-0$/.test(await D.inputValue('#link-out')),
    await D.inputValue('#link-out'),
  );
  await D.tap('#copy-done');
  await D.evaluate(() => {
    window.__exec = true;
  });
  await D.tap('#copy');
  await wait(80);
  s = await see(D);
  ok('older way of copying works too', !(await D.isVisible('#ask-copy')) && s.note.startsWith('Link copied'), s);
  for (const [n, p] of Object.entries({ A, B, C, D })) ok('no errors on ' + n, p.errors.length === 0, p.errors.join(' | '));
  await b.close();
  srv.close();
  done();
})().catch((e) => {
  console.error('CRASH', e);
  process.exit(1);
});
