/* PARTIAL QUOTIENTS, Mr. O's board (Lesson 6.6): the dividend in a box with a line down its right side; take away a chunk,
   write what is left (blue), the chunk's quotient in red down the right; then add the red column for the answer.
   With helpers = his path, the biggest place-value chunk each time (7,452 ÷ 6: 1,000 · 200 · 40 · 2).
   On my own = any chunk that fits (his pick 12/7). The rows are added one chunk at a time, since a kid's chunks decide them. */
(function () {
  'use strict';
  var inNode = typeof require !== 'undefined';
  var N = inNode ? require('./numbers.js') : window.MP.numbers;
  var G = inNode ? require('./grid.js') : window.MP.grid;

  function model(p) {
    var chunks = N.bigChunks(p);
    return { way: 'partial', p: p, W: String(p.dividend).length, chunks: chunks, answer: N.quotient(p), r: N.remainder(p), stages: ['Take away', 'Add'] };
  }
  function accepts() { return true; }
  function col(m, p) { return p + 3; }   // grid columns: 1 divisor, 2 ")", 3… digits, then the bar, then the chunks

  function view(m) {
    var W = m.W, h = G.at(1, 1, '<span class="dg dvs" id="dvs">' + m.p.divisor + '</span>') + G.at(1, 2, '<span class="paren">)</span>');
    N.digitsOf(m.p.dividend).forEach(function (x, i) { h += G.at(1, col(m, i), G.digit('dd' + i, x)); });
    h += '<span class="pq-top" style="grid-area:1/3/2/' + (W + 3) + '"></span>';   // the line over the dividend, as on his board
    h += bar(m, 1) + '<span class="pq-head" style="grid-area:1/' + (W + 4) + '"></span>' + chunkHtml(m, 0);
    return '<div class="vm pq" id="pqgrid" role="group" aria-label="' + N.fmt(m.p.dividend) + ' divided by ' + m.p.divisor + ', partial quotients" style="grid-template-columns:1.1em .45em repeat(' + W + ',1.2em) .5em auto">' + h + '</div>';
  }
  function bar(m, row) { return '<span class="pq-bar" style="grid-area:' + row + '/' + (m.W + 3) + '"></span>'; }

  /* the rows of chunk n (0, 1, …) */
  function chunkHtml(m, n) {
    var W = m.W, r = 2 + 3 * n, h = '';
    h += G.at(r, 2, '<span class="op take">−</span>');
    h += '<span class="cell wide" style="grid-area:' + r + '/3/' + (r + 1) + '/' + (W + 3) + '">' + G.typedRow('pr' + n, W, 'take away, chunk ' + (n + 1), 'take') + '</span>';
    h += bar(m, r) + '<span class="cell" style="grid-area:' + r + '/' + (W + 4) + ';justify-self:start">' + num('pq' + n, 'chunk ' + (n + 1) + ' on the right', 'take') + '</span>';
    h += '<span class="rule take" style="grid-area:' + (r + 1) + '/2/' + (r + 2) + '/' + (W + 3) + '"></span>' + bar(m, r + 1);
    h += '<span class="cell wide" style="grid-area:' + (r + 2) + '/3/' + (r + 3) + '/' + (W + 3) + '">' + G.typedRow('rm' + n, W, 'what is left after chunk ' + (n + 1), 'wk') + '</span>' + bar(m, r + 2);
    return h;
  }
  /* the answer: a line under the red column, the sum, and R with its box */
  function endHtml(m, n, r) {
    var row = 2 + 3 * n, c = m.W + 4;
    return '<span class="rule" style="grid-area:' + row + '/' + c + ';width:100%"></span>' +
      '<span class="cell" style="grid-area:' + (row + 1) + '/' + c + ';justify-self:start;align-items:center;gap:.2em">' + num('ans', 'the answer', 'wk ans-cell') +
      (r ? '<span class="rlab">R</span>' + G.box('rbox', 'rem', 'remainder') : '') + '</span>';
  }
  function num(id, label, cls) {
    return '<input class="num ' + (cls || '') + '" id="' + id + '" inputmode="numeric" maxlength="7" autocomplete="off" aria-label="' + label + '" disabled>';
  }
  function placeWord(k) { return N.PLACE[k]; }
  function strip(d, ch) {
    var unit = Math.pow(10, ch.k);
    return [{ ok: true, text: d + ' × ' + N.fmt(ch.q) + ' = ' + N.fmt(d * ch.q) + ' fits' },
            { ok: false, text: d + ' × ' + N.fmt(ch.q + unit) + ' = ' + N.fmt(d * (ch.q + unit)) + ' is too big' }];
  }

  /* the steps of chunk n, taken from `left`; then() adds the next chunk's rows and steps (or the answer's) */
  function chunkTasks(m, level, n, left, qs) {
    var d = m.p.divisor, help = level === 'help', big = N.biggestChunk(left, d);
    var pick = { kind: 'pq', stage: 0, cell: 'pq' + n, n: n, left: left, big: big, what: 'chunk ' + (n + 1), ghost: String(big.q),
      help: help ? strip(d, big) : null,
      dir: help ? 'Find the biggest ' + placeWord(big.k) + ' chunk that fits. Type it on the right.'
                : (n === 0 ? 'Pick a chunk that fits. Type it on the right.' : 'Pick the next chunk. Type it on the right.') };
    if (help) pick.expect = String(big.q);
    else pick.accept = function (val) { var v = Number(val); return v >= 1 && v * d <= left; };
    pick.then = function (val) {
      var q = Number(val), prod = q * d, rest = left - prod;
      var steps = [
        { kind: 'prod', stage: 0, row: 'pr' + n, expect: String(prod), q: q, hl: ['pq' + n, 'dvs'], what: d + ' × ' + q, ghost: !help,
          dir: help ? 'Multiply. ' + d + ' × ' + N.fmt(q) + ' = □. Write it under.' : 'Multiply your chunk by ' + d + '. Write it under.' },
        { kind: 'rest', stage: 0, row: 'rm' + n, expect: String(rest), hl: ['pr' + n], what: 'what is left after chunk ' + (n + 1), ghost: true,
          dir: 'Subtract. Write what is left.',
          then: function () { return rest >= d ? { html: chunkHtml(m, n + 1), into: 'pqgrid', tasks: chunkTasks(m, level, n + 1, rest, qs.concat([q])) } : finish(m, level, n + 1, rest, qs.concat([q])); } }
      ];
      return { tasks: steps };
    };
    return [pick];
  }
  function finish(m, level, n, r, qs) {
    var total = qs.reduce(function (a, b) { return a + b; }, 0);
    var steps = [{ kind: 'sum', stage: 1, cell: 'ans', expect: String(total), ghost: true, what: 'adding the chunks',
      stackShow: level === 'help' ? qs : null, dir: level === 'help' ? 'Add the chunks on the right. That is the answer.' : 'Add the chunks on the right.' }];
    if (r) steps.push({ kind: 'rem', stage: 1, boxes: ['rbox'], expect: String(r), what: 'the remainder',
      dir: level === 'help' ? r + ' is left over. Write it after the R.' : 'Write the remainder after the R.' });
    return { html: endHtml(m, n, r), into: 'pqgrid', tasks: steps };
  }
  function tasks(m, level) { return chunkTasks(m, level, 0, m.p.dividend, []); }

  function hint(m, t, val, misses, level) {
    var d = m.p.divisor, v = Number(val);
    if (t.kind === 'pq') {
      if (misses >= 2) return level === 'help' ? d + ' × ' + N.fmt(t.big.q) + ' = ' + N.fmt(d * t.big.q) + ' fits. Type ' + t.big.q + '.' : 'Try the number shown in gray.';
      if (!(v >= 1)) return 'Type how many to take away.';
      if (v * d > t.left) return level === 'help' ? 'Too big. That chunk does not fit.' : 'That chunk is too big. Try a smaller one.';
      return 'Not yet. A bigger chunk fits.';
    }
    if (t.kind === 'prod') {
      if (level === 'help') return misses >= 2 ? d + ' × ' + N.fmt(t.q) + ' = ' + N.fmt(d * t.q) + '. Type ' + d * t.q + '.' : 'Not yet. Multiply ' + d + ' × ' + N.fmt(t.q) + ' again.';
      return misses >= 2 ? 'Type the number shown in gray.' : 'Not yet. Multiply your chunk by ' + d + ' again.';
    }
    if (t.kind === 'rest') return misses >= 2 ? 'Type the number shown in gray.' : 'Not yet. Subtract again.';
    if (t.kind === 'sum') return misses >= 2 ? 'Type the number shown in gray.' : 'Not yet. Add the chunks on the right again.';
    return misses >= 2 ? 'Type ' + t.expect + '.' : 'The remainder is the number left at the bottom.';
  }

  var api = { id: 'partial', label: 'Partial Quotients', say: 'partial quotients', icon: '🧩', accepts: accepts, model: model, view: view, tasks: tasks, hint: hint,
    chunkHtml: chunkHtml, noRemainderLevel: false };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { window.MP = window.MP || {}; window.MP.ways = Object.assign(window.MP.ways || {}, { partial: api }); }
})();
