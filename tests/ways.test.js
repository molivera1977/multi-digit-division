const test = require('node:test');
const assert = require('node:assert');
const N = require('../js/numbers.js');
const WAYS = [require('../js/way-long.js'), require('../js/way-partial.js'), require('../js/way-area.js')];
const LEVELS = ['help', 'own'];
function rng(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

/* Work a problem the way the page does: every step typed with what it expects (a free chunk: choose(t)), the rows added by then().
   Every box a step names must be on the page (the view, plus every row added so far). Returns what the page ends with. */
function play(way, p, level, choose) {
  const m = way.model(p);
  let html = way.view(m, level), list = way.tasks(m, level).slice();
  const ids = () => new Set([...html.matchAll(/id="([^"]+)"/g)].map(x => x[1]));
  const typed = {};
  for (let i = 0; i < list.length; i++) {
    const t = list[i], have = ids();
    let v = t.expect;
    if (t.accept) { v = choose ? choose(t) : t.ghost; assert.ok(t.accept(v), `${way.id} ${N.keyOf(p)}: chunk ${v} refused`); }
    (t.boxes || []).forEach((id, k) => { assert.ok(have.has(id), `${way.id} ${N.keyOf(p)} ${level}: no box ${id}`); typed[id] = v.charAt(k); });
    if (t.boxes) assert.equal(t.boxes.length, v.length, `${t.kind}: one box per digit`);
    if (t.row) { assert.ok(have.has(t.row + 'in'), 'no row ' + t.row); typed[t.row] = v; }
    if (t.cell) { assert.ok(have.has(t.cell), 'no cell ' + t.cell); typed[t.cell] = v; }
    (t.hl || []).forEach(id => assert.ok(have.has(id), `${way.id} ${N.keyOf(p)} ${level} ${t.kind}: highlight ${id} is not on the page`));
    assert.ok(t.dir && t.what && Number.isInteger(t.stage) && t.stage < m.stages.length, `${way.id} ${t.kind}: incomplete step`);
    if (t.then) { const more = t.then(v); if (more.html) { assert.ok(have.has(more.into)); html += more.html; } list.splice(i + 1, 0, ...(more.tasks || [])); }
  }
  return { m, list, typed, html };
}
function answerOf(way, r) {
  if (way.id === 'long') return { q: Number(r.m.steps.map(s => r.typed['q' + s.i]).join('')), rem: Number(r.typed.rbox || 0) };
  if (way.id === 'partial') return { q: Number(r.typed.ans), rem: Number(r.typed.rbox || 0) };
  return { q: Number(r.typed.ans), rem: 0, check: Number(r.typed.chk) };
}

test('every size, way, level and remainder ends at the right answer, with every box on the page', () => {
  let n = 0;
  for (const size of N.SIZES) for (const way of WAYS) for (const rem of [false, true]) {
    if (rem && way.noRemainderLevel) continue;
    const random = rng(11 + n);
    for (let k = 0; k < 120; k++) {
      const p = N.pickOne(size.id, way.accepts, { random, rem });
      assert.ok(p, `${size.id} ${way.id} rem=${rem}: no problem`);
      for (const level of LEVELS) {
        const a = answerOf(way, play(way, p, level));
        assert.equal(a.q, Math.floor(p.dividend / p.divisor), `${way.id} ${level} ${N.keyOf(p)}`);
        assert.equal(a.rem, p.dividend % p.divisor, `${way.id} ${level} ${N.keyOf(p)} remainder`);
        if (way.id === 'area') assert.equal(a.check, p.dividend, 'the check gives back the dividend');
        n++;
      }
    }
  }
  assert.ok(n > 4000, 'played ' + n);
});

test('EVERY 2- and 3-digit problem, every way, ends right (not only random ones)', () => {
  let n = 0;
  for (let dividend = 10; dividend <= 999; dividend++) for (let divisor = 2; divisor <= 9; divisor++) {
    const p = { dividend, divisor };
    if (Math.floor(dividend / divisor) < 10) continue;
    for (const way of WAYS) if (way.accepts(p)) for (const level of LEVELS) {
      const a = answerOf(way, play(way, p, level));
      assert.equal(a.q, Math.floor(dividend / divisor)); assert.equal(a.rem, dividend % divisor); n++;
    }
  }
  assert.ok(n > 15000, 'checked ' + n);
});

test('his board: long division writes the 0s; the chunks are his', () => {
  const L = WAYS[0].model({ dividend: 1624, divisor: 8 });
  assert.deepEqual(L.steps.map(s => s.q), [0, 2, 0, 3]);
  assert.deepEqual(L.steps.map(s => s.prod), [0, 16, 0, 24]);
  assert.deepEqual(N.bigChunks({ dividend: 7452, divisor: 6 }).map(c => c.q), [1000, 200, 40, 2]);
  assert.deepEqual(N.bigChunks({ dividend: 3542, divisor: 7 }).map(c => c.q), [500, 6]);
  assert.deepEqual(N.bigChunks({ dividend: 1400, divisor: 8 }).map(c => c.q), [100, 70, 5]);
  const pq = play(WAYS[1], { dividend: 829, divisor: 7 }, 'help');
  assert.deepEqual(pq.list.filter(t => t.kind === 'pq').map(t => t.expect), ['100', '10', '8']);
  assert.equal(answerOf(WAYS[1], pq).rem, 3);
  assert.equal(play(WAYS[2], { dividend: 3542, divisor: 7 }, 'help').list.filter(t => t.kind === 'top').length, 2, 'no box for the 0');
  assert.equal(WAYS[2].accepts({ dividend: 97, divisor: 4 }), false, 'the area model takes only problems that come out even');
});

test('on my own, any chunk that fits is taken, and the answer still comes out right', () => {
  const random = rng(5);
  for (let k = 0; k < 400; k++) {
    const p = N.pickOne(k % 2 ? 'd41' : 'd31', () => true, { random, rem: k % 3 === 0 });
    const r = play(WAYS[1], p, 'own', t => String(1 + Math.floor(random() * Math.floor(t.left / p.divisor))));
    const a = answerOf(WAYS[1], r);
    assert.equal(a.q, Math.floor(p.dividend / p.divisor)); assert.equal(a.rem, p.dividend % p.divisor);
  }
  const t = WAYS[1].tasks(WAYS[1].model({ dividend: 165, divisor: 5 }), 'own')[0];
  assert.ok(t.accept('10') && t.accept('33') && !t.accept('34') && !t.accept('0'));
});

test('sizes: the right number of digits; zero-in-the-quotient problems have a 0 inside the quotient, the others never', () => {
  const random = rng(3);
  for (const size of N.SIZES) for (let k = 0; k < 300; k++) {
    const p = N.pickOne(size.id, () => true, { random, rem: k % 2 === 0 });
    assert.ok(size.digits.includes(String(p.dividend).length));
    assert.ok(Math.floor(p.dividend / p.divisor) >= 10);
    assert.equal(N.hasInnerZero(p), size.id === 'd0', N.keyOf(p));
    assert.equal(p.dividend % p.divisor > 0, k % 2 === 0, 'the remainder level');
  }
});

test('a set is easiest first, all different', () => {
  for (const size of N.SIZES) {
    const set = N.pickSet(size.id, 5, () => true, { random: rng(9), rem: false });
    assert.equal(new Set(set.map(N.keyOf)).size, 5);
    const d = set.map(N.difficulty); assert.deepEqual(d, d.slice().sort((a, b) => a - b));
  }
});

test('hints: each slip gets its own words; the 2nd miss gives the number (said, or in gray when it is too long to say)', () => {
  const [L, P, A] = WAYS, p = { dividend: 872, divisor: 4 };
  const at = (way, prob, level, kind, n = 0) => { const r = play(way, prob, level); const t = r.list.filter(x => x.kind === kind)[n]; return { m: r.m, t }; };
  let x = at(L, p, 'help', 'div', 1);   // 7 ÷ 4
  assert.match(L.hint(x.m, x.t, '2', 1), /Too big\. 4 × 2 = 8/);
  assert.match(L.hint(x.m, x.t, '0', 1), /More 4s fit in 7/);
  assert.match(L.hint(x.m, x.t, '0', 2), /Type 1\./);
  x = at(L, { dividend: 1624, divisor: 8 }, 'help', 'div', 0);
  assert.equal(x.t.expect, '0'); assert.match(x.t.dir, /How many 8s are in 1\?/);
  x = at(P, p, 'help', 'rest'); assert.equal(P.hint(x.m, x.t, '1', 2, 'help'), 'Type the number shown in gray.'); assert.equal(x.t.ghost, true);
  x = at(P, p, 'own', 'pq'); assert.match(P.hint(x.m, x.t, '900', 1, 'own'), /too big/);
  x = at(A, { dividend: 785, divisor: 5 }, 'help', 'top'); assert.match(A.hint(x.m, x.t, '200', 1, 'help'), /Too big/);
  for (const way of WAYS) for (const prob of [p, { dividend: 7452, divisor: 6 }, { dividend: 2436, divisor: 4 }]) for (const level of LEVELS) {
    if (!way.accepts(prob)) continue;
    const r = play(way, prob, level);
    r.list.forEach(t => {
      const second = way.hint(r.m, t, '1', 2, level).replace(/,/g, '');
      assert.ok(second === 'Type the number shown in gray.' || second === 'Try the number shown in gray.' || new RegExp(`Type ${t.expect || t.big.q}\\.`).test(second), `${way.id} ${level} ${t.kind}: ${second}`);
      if (/gray/.test(second)) assert.ok(t.ghost, `${t.kind}: says gray but shows none`);
      assert.doesNotMatch(t.dir + way.hint(r.m, t, '1', 1, level), /undefined|NaN|null/);
    });
  }
});

test('nothing said names the whole problem\'s numbers (every sentence can be recorded in Ava ahead of time)', () => {
  const random = rng(21);
  for (const way of WAYS) for (const level of LEVELS) for (let k = 0; k < 60; k++) {
    const p = N.pickOne('d41', way.accepts, { random, rem: false });
    const r = play(way, p, level, t => String(1 + Math.floor(random() * Math.floor(t.left / p.divisor))));
    const big = new RegExp('(^|[^\\d,])(' + [p.dividend, N.fmt(p.dividend), Math.floor(p.dividend / p.divisor)].join('|') + ')(?![\\d,])');
    r.list.forEach(t => { [t.dir, way.hint(r.m, t, '1', 1, level), way.hint(r.m, t, '1', 2, level)].forEach(s => assert.doesNotMatch(s, big, `${way.id} ${level} ${t.kind}: "${s}"`)); });
  }
});
