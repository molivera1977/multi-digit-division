/* AREA MODEL, Mr. O's board (Lessons 6.4–6.5) — his own way, not the book's: the quotient parts across the top (300 · 20 · 1),
   the divisor down the left side, and inside each box what is left minus the product (852 − 800 = 52 | 52 − 40 = 12 | 12 − 12 = 0).
   One box per quotient digit that is not 0 (2,436 ÷ 4 → 600 and 9). Then the check: the answer × the divisor. Always comes out even. */
(function () {
  'use strict';
  var inNode = typeof require !== 'undefined';
  var N = inNode ? require('./numbers.js') : window.MP.numbers;
  var G = inNode ? require('./grid.js') : window.MP.grid;

  function model(p) {
    return { way: 'area', p: p, chunks: N.bigChunks(p), answer: N.quotient(p), r: 0,
      stages: N.bigChunks(p).map(function (c) { return N.cap(N.PLACE[c.k]); }).concat(['Answer', 'Check']) };
  }
  function accepts(p) { return N.remainder(p) === 0; }
  function num(id, label, cls, len) {
    return '<input class="num ' + (cls || '') + '" id="' + id + '" inputmode="numeric" maxlength="' + ((len || 5) + 2) + '" autocomplete="off" aria-label="' + label + '" disabled>';
  }

  function view(m) {
    var n = m.chunks.length, d = m.p.divisor;
    var h = '<span></span>';
    m.chunks.forEach(function (c, i) { h += '<span class="top">' + num('top' + i, 'top part ' + (i + 1), 'wk part-in', String(c.q).length) + '</span>'; });
    h += '<span class="sidep take">' + d + '</span>';
    m.chunks.forEach(function (c, i) {
      // a little subtraction, ones under ones: the numbers share one right edge, commas and all (7,464 over 6,000 over 1,464)
      h += '<span class="abox dbox" id="bx' + i + 'wrap"><span class="wk cur" id="cur' + i + '">' + (i === 0 ? N.fmt(m.p.dividend) : '') + '</span>' +
        '<span class="take sign">−</span>' + num('pr' + i, 'take away in box ' + (i + 1), 'take', String(c.prod).length) + '<span class="rule take"></span>' +
        num('rm' + i, 'what is left in box ' + (i + 1), 'wk', String(c.left).length) + '</span>';
    });
    var weight = function (c) { return 0.6 + 0.2 * N.fmt(c.from).length; };   // a box as wide as its biggest number
    var cols = m.chunks.map(function (c) { return 'minmax(0,' + weight(c) + 'fr)'; }).join(' ');
    var check = '<div class="hs-grid check" aria-label="check: the answer times ' + d + '"><span></span><span class="wk" id="chkq"></span><span>×</span>' +
      '<span class="circ-d">' + d + '</span><span class="hs-rule"></span><span></span><span class="hs-under">' + num('chk', 'the check', 'wk', String(m.p.dividend).length) + '</span></div>';
    return '<div class="area-wrap da"><div class="problem-line">' + N.sideways(m.p) + ' = ' + num('ans', 'the answer', 'wk ans-cell', String(m.answer).length) + '</div>' +
      '<div class="area" style="grid-template-columns:auto ' + cols + '">' + h + '</div>' + check + '</div>';
  }
  function strip(d, c) {
    var unit = Math.pow(10, c.k);
    return [{ ok: true, text: d + ' × ' + N.fmt(c.q) + ' = ' + N.fmt(d * c.q) + ' fits' },
            { ok: false, text: d + ' × ' + N.fmt(c.q + unit) + ' = ' + N.fmt(d * (c.q + unit)) + ' is too big' }];
  }

  function tasks(m, level) {
    var d = m.p.divisor, help = level === 'help', out = [];
    m.chunks.forEach(function (c, i) {
      var place = N.PLACE[c.k];
      out.push({ kind: 'top', stage: i, cell: 'top' + i, expect: String(c.q), c: c, hl: ['cur' + i], what: 'the ' + place + ' part on top', help: help ? strip(d, c) : null,
        dir: (i === 0 ? '' : 'Next box. ') + (help ? 'Find the biggest ' + place + ' part that fits. Type it on top.' : 'Type the ' + place + ' part on top.') });
      out.push({ kind: 'prod', stage: i, cell: 'pr' + i, expect: String(c.prod), c: c, hl: ['top' + i], what: d + ' × ' + c.q,
        dir: help ? 'Multiply. ' + d + ' × ' + N.fmt(c.q) + ' = □. Take it away.' : 'Multiply the top part by ' + d + '. Take it away.' });
      out.push({ kind: 'rest', stage: i, cell: 'rm' + i, expect: String(c.left), c: c, ghost: true, what: 'what is left in box ' + (i + 1),
        fillText: i < m.chunks.length - 1 ? { id: 'cur' + (i + 1), value: N.fmt(c.left) } : null, dir: 'Subtract. Write what is left.' });
    });
    out.push({ kind: 'ans', stage: m.chunks.length, cell: 'ans', expect: String(m.answer), ghost: true, what: 'adding the top parts',
      hl: m.chunks.map(function (c, i) { return 'top' + i; }), fillText: { id: 'chkq', value: N.fmt(m.answer) },
      dir: 'Add the top parts. That is the answer.' });
    out.push({ kind: 'chk', stage: m.chunks.length + 1, cell: 'chk', expect: String(m.p.dividend), ghost: true, what: 'the check',
      dir: help ? 'Check. Multiply the answer by ' + d + '. You should get the number you started with.' : 'Check. Multiply the answer by ' + d + '.' });
    return out;
  }

  function hint(m, t, val, misses, level) {
    var d = m.p.divisor, v = Number(val);
    if (t.kind === 'top') {
      if (misses >= 2) return d + ' × ' + N.fmt(t.c.q) + ' = ' + N.fmt(t.c.prod) + ' fits. Type ' + t.c.q + '.';
      return v * d > t.c.from ? 'Too big. That part does not fit.' : 'Not yet. A bigger ' + N.PLACE[t.c.k] + ' part fits.';
    }
    if (t.kind === 'prod') return misses >= 2 ? d + ' × ' + N.fmt(t.c.q) + ' = ' + N.fmt(t.c.prod) + '. Type ' + t.c.prod + '.' : 'Not yet. Multiply ' + d + ' × ' + N.fmt(t.c.q) + ' again.';
    if (t.kind === 'rest') return misses >= 2 ? 'Type the number shown in gray.' : 'Not yet. Subtract again.';
    if (t.kind === 'ans') return misses >= 2 ? 'Type the number shown in gray.' : 'Not yet. Add the top parts again.';
    return misses >= 2 ? 'Type the number shown in gray.' : 'Not yet. Multiply the answer by ' + d + ' again.';
  }

  var api = { id: 'area', label: 'Area Model', say: 'area model', icon: '🟦', accepts: accepts, model: model, view: view, tasks: tasks, hint: hint, noRemainderLevel: true };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { window.MP = window.MP || {}; window.MP.ways = Object.assign(window.MP.ways || {}, { area: api }); }
})();
