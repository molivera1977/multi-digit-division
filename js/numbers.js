/* The sizes and how division problems are picked. Pure: no page, no clock.
   A problem is { dividend, divisor }; remainder = 'rem' level gives every problem a remainder, 'even' none. */
(function () {
  'use strict';
  var SIZES = [
    { id: 'd21', label: '2-digit ÷ 1-digit', say: '2 digit divided by 1 digit', example: '87 ÷ 3', digits: [2] },
    { id: 'd31', label: '3-digit ÷ 1-digit', say: '3 digit divided by 1 digit', example: '936 ÷ 4', digits: [3] },
    { id: 'd41', label: '4-digit ÷ 1-digit', say: '4 digit divided by 1 digit', example: '7,452 ÷ 6', digits: [4] },
    { id: 'd0', label: 'Zero in the quotient', say: 'zero in the quotient', example: '2,436 ÷ 4', digits: [3, 4] }
  ];
  var PLACE = ['ones', 'tens', 'hundreds', 'thousands'];

  function sizeOf(id) { return SIZES.filter(function (s) { return s.id === id; })[0] || null; }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function digitsOf(n) { return String(n).split('').map(Number); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function sideways(p) { return fmt(p.dividend) + ' ÷ ' + p.divisor; }
  function keyOf(p) { return p.dividend + 'd' + p.divisor; }
  function quotient(p) { return Math.floor(p.dividend / p.divisor); }
  function remainder(p) { return p.dividend % p.divisor; }
  /* the quotient digits written over every digit of the dividend, leading zeros too (his test review's way: 1,624 ÷ 8 → 0 2 0 3) */
  function quotientDigits(p) {
    var L = String(p.dividend).length, s = String(quotient(p));
    while (s.length < L) s = '0' + s;
    return s.split('').map(Number);
  }
  function hasInnerZero(p) {
    var q = String(quotient(p));
    return q.length > 1 && q.slice(1).indexOf('0') >= 0;
  }
  /* Rough work: bigger divisors and more nonzero quotient digits = harder (a set goes easiest first) */
  function difficulty(p) {
    return p.divisor * 10 + String(quotient(p)).length * 30 + quotientDigits(p).reduce(function (t, x) { return t + x; }, 0) + (remainder(p) ? 5 : 0);
  }
  function between(low, high, random) { return low + Math.floor(random() * (high - low + 1)); }

  /* One problem of a size a way accepts. options: { random, avoid, isBanned, rem: true|false } */
  function pickOne(sizeId, accepts, options) {
    var size = sizeOf(sizeId), random = options.random || Math.random, avoid = options.avoid || {};
    for (var k = 0; k < 8000; k++) {
      var n = size.digits[between(0, size.digits.length - 1, random)], d = between(2, 9, random);
      var r = options.rem ? between(1, d - 1, random) : 0;
      var lo = Math.pow(10, n - 1), hi = Math.pow(10, n) - 1;
      var q = between(Math.ceil((lo - r) / d), Math.floor((hi - r) / d), random), p = { dividend: q * d + r, divisor: d };
      if (String(p.dividend).length !== n || q < 10) continue;
      var zero = hasInnerZero(p);
      if (sizeId === 'd0' ? !zero : zero) continue;
      if (avoid[keyOf(p)] || (options.isBanned && options.isBanned(p.dividend, p.divisor)) || !accepts(p)) continue;
      return p;
    }
    return null;
  }
  function pickSet(sizeId, count, accepts, options) {
    var seen = Object.assign({}, options.avoid), out = [];
    for (var i = 0; i < count; i++) {
      var p = pickOne(sizeId, accepts, Object.assign({}, options, { avoid: seen }));
      if (!p) p = pickOne(sizeId, accepts, Object.assign({}, options, { avoid: {} }));
      if (!p) break;
      seen = Object.assign({}, seen); seen[keyOf(p)] = true;
      out = out.concat([p]);
    }
    return out.slice().sort(function (x, y) { return difficulty(x) - difficulty(y); });
  }
  /* The biggest place-value chunks, his board's way (7,452 ÷ 6: 1,000 · 200 · 40 · 2); a place that does not fit is skipped */
  function bigChunks(p) {
    var left = p.dividend, out = [];
    for (var k = String(p.dividend).length - 1; k >= 0; k--) {
      var unit = p.divisor * Math.pow(10, k), digit = Math.floor(left / unit);
      if (digit > 0) { var q = digit * Math.pow(10, k); out.push({ k: k, digit: digit, q: q, prod: q * p.divisor, from: left, left: left - q * p.divisor }); left -= q * p.divisor; }
    }
    return out;
  }
  /* the biggest place-value chunk that fits in what is left (with helpers; and the gray suggestion after 2 misses on my own) */
  function biggestChunk(left, divisor) {
    for (var k = String(left).length - 1; k >= 0; k--) {
      var digit = Math.floor(left / (divisor * Math.pow(10, k)));
      if (digit > 0) return { k: k, digit: digit, q: digit * Math.pow(10, k) };
    }
    return null;
  }

  var api = { SIZES: SIZES, PLACE: PLACE, sizeOf: sizeOf, fmt: fmt, digitsOf: digitsOf, cap: cap, sideways: sideways, keyOf: keyOf, quotient: quotient,
    remainder: remainder, quotientDigits: quotientDigits, hasInnerZero: hasInnerZero, difficulty: difficulty, pickOne: pickOne, pickSet: pickSet,
    bigChunks: bigChunks, biggestChunk: biggestChunk };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { window.MP = window.MP || {}; window.MP.numbers = api; }
})();
