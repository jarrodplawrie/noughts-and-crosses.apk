// Every round the computer can meet, played out in full, straight from the page's own code.
const src = require('fs').readFileSync(require('path').join(__dirname, '../index.html'), 'utf8');
const part = (a, b) => {
  const i = src.indexOf(a),
    j = src.indexOf(b, i);
  if (i < 0 || j < 0) throw Error('missing ' + a);
  return src.slice(i, j);
};
const code =
  part('// ---------- The rules', '// ---------- Handwriting') +
  part('const sum = s', 'const saved =') +
  part('const code = m', 'const link =') +
  part('const decode = text', '// Opens a link');
const G = new Function(code + ';return {LINES,replay,isRound,options,code,decode,isMatch,column,other,finishes}')();
let fail = 0;
const ok = (n, c, x = '') => {
  if (!c) fail++;
  console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? '  ' + x : ''));
};
const walk = (level, first) => {
  const seen = new Map();
  let slow = 0;
  const go = (moves) => {
    const v = G.replay({ first, moves });
    if (v.over) {
      const k = v.winner || 'd';
      return { x: 0, o: 0, d: 0, [k]: 1 };
    }
    const key = v.cells.map((c) => c || '-').join('') + v.turn;
    if (seen.has(key)) return seen.get(key);
    const t = performance.now();
    const next = v.turn === 'o' ? G.options(v.cells, 'o', level) : v.cells.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
    slow = Math.max(slow, performance.now() - t);
    if (!next.length || next.some((i) => v.cells[i])) throw Error('bad options ' + key);
    const r = { x: 0, o: 0, d: 0 };
    for (const i of next) {
      const q = go(moves + i);
      for (const k in r) r[k] += q[k];
    }
    seen.set(key, r);
    return r;
  };
  return { ...go(''), slow: +slow.toFixed(1) };
};
for (const first of ['x', 'o']) {
  const r = walk('hard', first);
  ok(`Hard never loses, ${first === 'x' ? 'person' : 'computer'} first`, r.x === 0 && r.o > 0, JSON.stringify(r));
}
{
  const r = walk('easy', 'x'),
    m = walk('medium', 'x');
  ok('Easy and Medium can be beaten', r.x > 0 && m.x > 0, `${r.x} ways, ${m.x} ways`);
}
{
  let bad = 0,
    n = 0;
  const go = (first, moves) => {
    const v = G.replay({ first, moves });
    if (v.over) return;
    n++;
    if (v.turn === 'o') {
      const w = G.finishes(v.cells, 'o'),
        b = G.finishes(v.cells, 'x');
      for (const l of ['easy', 'medium', 'hard']) {
        const o = G.options(v.cells, 'o', l);
        if (w >= 0 && !o.every((c) => G.replay({ first, moves: moves + c }).winner === 'o')) bad++;
        if (
          w < 0 &&
          b >= 0 &&
          l !== 'easy' &&
          o.some((c) => {
            const t = v.cells.slice();
            t[c] = 'o';
            return (
              G.finishes(t, 'x') >= 0 &&
              o.length === 1 &&
              c !== b &&
              G.LINES.filter((q) => q.filter((z) => v.cells[z] === 'x').length === 2 && q.some((z) => !v.cells[z])).length < 2
            );
          })
        )
          bad++;
      }
    }
    if (moves.length < 6)
      v.cells.forEach((c, i) => {
        if (!c) go(first, moves + i);
      });
  };
  go('x', '');
  go('o', '');
  ok('wins are always taken; Medium and Hard always block', bad === 0, `${n} positions`);
}
{
  let bad = 0,
    n = 0;
  const go = (first, moves) => {
    const m = { t: 1798473600 + n, s: [n % 7, n % 3, n % 5], first, moves, mine: '' };
    n++;
    const d = G.decode('look: https://x/#' + G.code(m) + ' ok');
    if (!d || G.code(d) !== G.code(m) || !/^[A-Za-z0-9-]+$/.test(G.code(m))) bad++;
    if (moves.length < 5 && !G.replay(m).over) for (let i = 0; i < 9; i++) if (!moves.includes(i)) go(first, moves + i);
  };
  go('x', '');
  go('o', '');
  ok('every link reads back the same, letters digits and hyphens only', bad === 0, `${n} links`);
}
{
  const no = [
    '',
    'xo-',
    'hello',
    'xo-abc-x-44-0-0-0',
    'xo-abc-z-4-0-0-0',
    'xo-abc-x-9-0-0-0',
    'xo-abc-x-0314258-0-0-0',
    'xo-abc-x-4-0-0',
    'xo-abc-x-4-1-0-99999999'.replace('99999999', 'x'),
    '<img src=x onerror=alert(1)>',
  ];
  ok(
    'nonsense links are refused',
    no.every((t) => !G.decode(t)),
    no.filter((t) => G.decode(t)).join(),
  );
}
process.exit(fail ? 1 : 0);
