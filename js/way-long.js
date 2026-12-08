/* LONG DIVISION, Mr. O's board (Lesson 7.3): D M S B down the side — Divide, Multiply, Subtract, Bring down
   ("Does McDonald's Sell Burgers"). A quotient digit over every digit of the dividend, a 0 too when the divisor does not fit
   (his test review's way: 1,624 ÷ 8 → 0 2 0 3, "− 0", bring down). What is taken away in red, what is left in blue; R for a remainder. */
(function () {
  'use strict';
  var inNode = typeof require !== 'undefined';
  var N = inNode ? require('./numbers.js') : window.MP.numbers;
  var G = inNode ? require('./grid.js') : window.MP.grid;

  function model(p) {
    var D = N.digitsOf(p.dividend), L = D.length, steps = [], cur = D[0];
    for (var i = 0; i < L; i++) {
      var q = Math.floor(cur / p.divisor), prod = q * p.divisor, diff = cur - prod;
      steps.push({ i: i, cur: cur, q: q, prod: prod, diff: diff, next: i < L - 1 ? D[i + 1] : null, place: N.PLACE[L - 1 - i] });
      if (i < L - 1) cur = diff * 10 + D[i + 1];
    }
    return { way: 'long', p: p, L: L, D: D, steps: steps, answer: N.quotient(p), r: N.remainder(p), stages: steps.map(function (s) { return N.cap(s.place); }) };
  }
  function accepts() { return true; }

  /* grid: col 1 divisor, col 2 ")", cols 3… the dividend's digits (+ "R" and its box on the quotient row) */
  function view(m) {
    var L = m.L, c = function (i) { return i + 3; }, end = L + 3, h = '', rows = ['1.3em', '.25em', '1.25em'];
    m.steps.forEach(function (s) { h += G.at(1, c(s.i), G.box('q' + s.i, 'quo', 'quotient digit over the ' + s.place)); });
    if (m.r) h += G.at(1, end, '<span class="rlab">R</span>') + G.at(1, end + 1, G.box('rbox', 'rem', 'remainder'));
    h += '<span class="rule bar" style="grid-area:2/3/3/' + end + '"></span>';
    h += G.at(3, 1, '<span class="dg dvs" id="dvs">' + m.p.divisor + '</span>') + G.at(3, 2, '<span class="paren">)</span>');
    m.D.forEach(function (x, i) { h += G.at(3, c(i), G.digit('dd' + i, x)); });
    m.steps.forEach(function (s, k) {
      var r0 = 4 + 3 * k, len = String(s.prod).length, from = s.i - len + 1;
      h += G.at(r0, c(from) - 1, '<span class="op take">−</span>');
      for (var j = 0; j < len; j++) h += G.at(r0, c(from + j), G.box('p' + s.i + '_' + j, 'take', 'take away, digit ' + (j + 1)));
      if (s.next !== null) h += G.at(r0, c(s.i + 1), '<span class="arrow hidden" id="arr' + s.i + '">↓</span>');
      h += '<span class="rule take" style="grid-area:' + (r0 + 1) + '/' + (c(from) - 1) + '/' + (r0 + 2) + '/' + (c(s.i) + 1) + '"></span>';
      h += G.at(r0 + 2, c(s.i), G.box('f' + s.i, 'wk', 'what is left'));
      if (s.next !== null) h += G.at(r0 + 2, c(s.i + 1), G.box('b' + s.i, 'wk', 'the digit brought down'));
      rows.push('1.2em', '.22em', '1.2em');
    });
    h += '<span class="ring hidden" id="ring" style="grid-area:1/3/2/' + (m.r ? end + 2 : end) + '"></span>';
    return '<div class="ld-wrap"><div class="dmsb" id="dmsb" aria-hidden="true"><span data-l="D">D</span><span data-l="M">M</span><span data-l="S">S</span><span data-l="B">B</span></div>' +
      '<div class="vm ld" role="group" aria-label="' + N.fmt(m.p.dividend) + ' divided by ' + m.p.divisor + ', long division" style="grid-template-columns:1.1em .45em repeat(' + L + ',1.2em) ' +
      (m.r ? '1em 1.2em' : '') + ';grid-template-rows:' + rows.join(' ') + '">' + h + '</div></div>';
  }

  /* the facts that show whether a digit fits: "4 × 1 = 4 fits · 4 × 2 = 8 is too big" (With helpers) */
  function strip(d, q, cur) {
    var out = [];
    if (q > 0) out.push({ ok: true, text: d + ' × ' + q + ' = ' + q * d + ' fits' });
    out.push({ ok: false, text: d + ' × ' + (q + 1) + ' = ' + (q + 1) * d + ' is too big' });
    return out;
  }
  function curIds(m, s) { return s.i === 0 ? ['dd0'] : ['f' + (s.i - 1), 'b' + (s.i - 1)]; }

  function tasks(m, level) {
    var d = m.p.divisor, out = [];
    m.steps.forEach(function (s) {
      var help = level === 'help', base = { s: s, stage: s.i };
      function add(t) { out.push(Object.assign({}, base, t)); }
      var prodIds = String(s.prod).split('').map(function (x, j) { return 'p' + s.i + '_' + j; });
      add({ kind: 'div', letter: 'D', boxes: ['q' + s.i], expect: String(s.q), hl: curIds(m, s), what: 'divide ' + s.cur + ' by ' + d,
        help: help ? strip(d, s.q, s.cur) : null,
        dir: help ? 'Divide. How many ' + d + 's are in ' + s.cur + '?' : 'Divide. Write the next digit on top.' });
      add({ kind: 'mul', letter: 'M', boxes: prodIds, expect: String(s.prod), hl: ['q' + s.i, 'dvs'], what: s.q + ' × ' + d,
        dir: help ? 'Multiply. ' + s.q + ' × ' + d + ' = □. Write it under.' : 'Multiply. Write the product under.' });
      add({ kind: 'sub', letter: 'S', boxes: ['f' + s.i], expect: String(s.diff), hl: curIds(m, s).concat(prodIds), what: s.cur + ' − ' + s.prod,
        dir: help ? 'Subtract. ' + s.cur + ' − ' + s.prod + ' = □' : 'Subtract.' });
      if (s.next !== null) add({ kind: 'bring', letter: 'B', boxes: ['b' + s.i], expect: String(s.next), hl: ['dd' + (s.i + 1)], arrow: 'arr' + s.i, what: 'bringing down the ' + s.next,
        dir: help ? 'Bring down the ' + s.next + '.' : 'Bring down the next digit.' });
    });
    if (m.r) out.push({ kind: 'rem', stage: m.L - 1, boxes: ['rbox'], expect: String(m.r), hl: ['f' + (m.L - 1)], what: 'the remainder',
      dir: level === 'help' ? 'There is nothing left to bring down. ' + m.r + ' is left over. Write it after the R.' : 'Write the remainder after the R.' });
    return out;
  }

  function hint(m, t, val, misses) {
    var d = m.p.divisor, s = t.s, v = Number(val);
    if (t.kind === 'div') {
      // short sentences, each recorded once in Ava: "4 × 3 = 12." + "That is more than 9."
      if (misses >= 2) return d + ' × ' + s.q + ' = ' + s.q * d + '. That fits in ' + s.cur + '. Type ' + s.q + '.';
      if (v > s.q) return 'Too big. ' + d + ' × ' + v + ' = ' + d * v + '. That is more than ' + s.cur + '.';
      return 'Not yet. More ' + d + 's fit in ' + s.cur + '.';
    }
    if (t.kind === 'mul') return misses >= 2 ? s.q + ' × ' + d + ' = ' + s.prod + '. Type ' + s.prod + '.' : 'Not yet. Multiply ' + s.q + ' × ' + d + ' again.';
    if (t.kind === 'sub') return misses >= 2 ? s.cur + ' − ' + s.prod + ' = ' + s.diff + '. Type ' + s.diff + '.' : 'Not yet. Subtract again: ' + s.cur + ' − ' + s.prod + '.';
    if (t.kind === 'bring') return misses >= 2 ? 'Type ' + s.next + '.' : 'Not yet. Bring down the next digit of the top number.';
    return misses >= 2 ? 'Type ' + m.r + '.' : 'The remainder is the number left at the bottom.';
  }

  var api = { id: 'long', label: 'Long Division', say: 'long division', icon: '📏', accepts: accepts, model: model, view: view, tasks: tasks, hint: hint, noRemainderLevel: false };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { window.MP = window.MP || {}; window.MP.ways = Object.assign(window.MP.ways || {}, { long: api }); }
})();
