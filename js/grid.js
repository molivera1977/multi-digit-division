/* Little pieces of the up-and-down picture (strings of HTML). Every number in them is made by the site itself. */
(function () {
  'use strict';
  var N = typeof require !== 'undefined' ? require('./numbers.js') : window.MP.numbers;

  function box(id, cls, label) {
    return '<input class="box ' + cls + '" id="' + id + '" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="' + label + '" disabled>';
  }
  /* a number typed as one number that fills in from the ones box (like a calculator), so the places line up */
  function typedRow(id, W, label, extra) {
    var cells = '';
    for (var p = 0; p < W; p++) cells += '<span class="pc" id="' + id + 'c' + p + '"></span>';
    return '<span class="prow ' + (extra || '') + '" id="' + id + '" style="grid-template-columns:repeat(' + W + ',1.2em)">' + cells +
      '<input class="rin" id="' + id + 'in" data-row="' + id + '" inputmode="numeric" maxlength="' + W + '" autocomplete="off" aria-label="' + label + '" disabled></span>';
  }
  function at(row, col, body) { return '<span class="cell" style="grid-area:' + row + '/' + col + '">' + body + '</span>'; }
  function digit(id, value, cls) { return '<span class="dg ' + (cls || '') + '" id="' + id + '">' + value + '</span>'; }
  function rule(row, lastCol) { return '<span class="rule" style="grid-area:' + row + '/1/' + (row + 1) + '/' + lastCol + '"></span>'; }
  function ring(row, lastCol) { return '<span class="ring hidden" id="ring" style="grid-area:' + row + '/2/' + (row + 1) + '/' + lastCol + '"></span>'; }
  function op(row, sign) { return '<span class="op" style="grid-area:' + row + '/1">' + sign + '</span>'; }
  /* a whole number, right-aligned in W digit columns; digit ids = prefix + column */
  function number(row, value, W, prefix, cls) {
    var s = String(value), out = '';
    for (var p = 0; p < W; p++) { var i = s.length - (W - p); if (i >= 0) out += at(row, p + 2, digit(prefix + p, s.charAt(i), cls)); }
    return out;
  }
  /* the answer row: one box per digit */
  function answer(row, W) {
    var out = '';
    for (var p = 0; p < W; p++) out += at(row, p + 2, box('w' + p, 'ans', 'answer, ' + N.PLACE[W - 1 - p] + ' place'));
    return out;
  }
  /* regrouped numbers from ADDING: small dashed boxes over the top row; each shows up when it is needed */
  function addCarries(row, W) {
    var out = '';
    for (var p = 0; p < W - 1; p++) out += at(row, p + 2, box('k' + p, 'carry hide', 'regrouped number over the ' + N.PLACE[W - 1 - p]));
    return out;
  }
  function frame(cls, W, rows, body, label, notes) {
    return '<div class="vm ' + cls + '" role="group" aria-label="' + label + '" style="grid-template-columns:1.05em repeat(' + W + ',1.2em)' +
      (notes ? ' auto' : '') + ';grid-template-rows:' + rows.join(' ') + '">' + body + '</div>';
  }

  var api = { box: box, typedRow: typedRow, at: at, digit: digit, rule: rule, ring: ring, op: op, number: number, answer: answer, addCarries: addCarries, frame: frame };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { window.MP = window.MP || {}; window.MP.grid = api; }
})();
