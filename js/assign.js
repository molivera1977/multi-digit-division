/* 📌 ASSIGNMENTS (Marcos 12/3 for Multi-Digit Multiplication, the same here for division).
   Same rules as Math Fact Review: at sign-in a student with an open assignment sees only its banner, does their list one at a time
   in order, and the whole site opens after the last one. A wrong problem never counts against them; the try limit ends one that
   is too hard. A problem counts as right when no box in it was wrong.

   THE SHEET: tab div-assign, one row per assignment (the shape of facts-assign, so the Apps Script did not change):
     name   '<student> #<order>'      sessionId  'MA-<ms>-<n>'      score  the ms it was written (a newer 'None' row = taken away)
     form   '3-digit ÷ 1-digit · Long Division · Get 3 right · With helpers · No remainder · Stop after 6 tries'
     correct · total · wrongQuestions · elapsed · done   the student's progress, written back by this page
   The sheet stores the score in Correct when Correct is 0, so a Correct equal to the score means 0. */
(function () {
  'use strict';
  var inNode = typeof module !== 'undefined' && module.exports;
  var N = inNode ? require('./numbers.js') : window.MP.numbers;
  var GAME = 'div-assign', CACHE = 'div_assign_v1', WAIT_MS = 10000, LATE_MS = 60000, MAX_KEY = 1e15;
  var WAY_IDS = { 'Long Division': 'long', 'Partial Quotients': 'partial', 'Area Model': 'area' };
  var REMS = { 'No remainder': false, 'With remainders': true };
  var LEVELS = { 'With helpers': 'help', 'On my own': 'own', 'Either': 'either' };

  function formOf(a) {
    return [a.sizeLabel, a.wayLabel, 'Get ' + a.goal + ' right', a.how, a.remLabel].concat(a.limit ? ['Stop after ' + a.limit + ' tries'] : []).join(' · ');
  }
  /* A sheet row → this student's assignment, or null (someone else's, taken away or unreadable: it never locks a student out) */
  function parse(row, student) {
    if (!row || !row.sessionId || typeof row.form !== 'string' || typeof row.name !== 'string') return null;
    var place = /^(.*) #(-?\d+)$/.exec(row.name);
    if (!place || place[1] !== student) return null;
    var f = row.form.split('·').map(function (p) { return p.trim(); });
    var size = N.SIZES.filter(function (s) { return s.label === f[0]; })[0];
    var want = /^Get (\d+) right$/.exec(f[2] || ''), limit = /^Stop after (\d+) tries$/.exec(f[5] || '');
    if (!size || !WAY_IDS[f[1]] || !LEVELS[f[3]] || !(f[4] in REMS) || !want || Number(want[1]) < 1 || Number(want[1]) > 20 || (f[5] && !limit) || (limit && Number(limit[1]) > 40)) return null;
    var key = Number(row.score) || 0, right = Number(row.correct) === key ? 0 : Math.max(0, Number(row.correct) || 0);
    return { id: String(row.sessionId), rowName: row.name, form: row.form, key: key, order: Number(place[2]),
      size: size.id, sizeLabel: size.label, way: WAY_IDS[f[1]], wayLabel: f[1], how: f[3], level: LEVELS[f[3]], remLabel: f[4], rem: REMS[f[4]] && WAY_IDS[f[1]] !== 'area', goal: Number(want[1]), limit: limit ? Number(limit[1]) : 0,
      right: right, answered: Math.max(right, Number(row.total) || 0), missed: String(row.wrongQuestions || '').split(' | ').filter(Boolean),
      elapsed: Number(row.elapsedSeconds) || 0, done: row.done === true || row.done === 'true' };
  }
  function stopped(a) { return a.limit > 0 && a.answered >= a.limit && a.right < a.goal; }
  function finished(a) { return a.done || a.right >= a.goal || stopped(a); }
  function valid(a) {
    return !!(a && typeof a.id === 'string' && typeof a.rowName === 'string' && N.sizeOf(a.size) && LEVELS[a.how] && a.goal >= 1 &&
      [a.limit, a.order, a.right, a.answered].every(Number.isFinite) && Array.isArray(a.missed));
  }
  /* The sheet's row and this device's copy of the same one: the most progress wins */
  function merge(a, saved) {
    if (!saved || saved.id !== a.id) return a;
    return Object.assign({}, a, { right: Math.max(a.right, saved.right), answered: Math.max(a.answered, saved.answered),
      missed: a.missed.concat(saved.missed.filter(function (m) { return a.missed.indexOf(m) < 0; })), elapsed: Math.max(a.elapsed, saved.elapsed), done: a.done || saved.done });
  }
  function listOf(rows, student, saved) {
    return rows.map(function (r) { return parse(r, student); }).filter(Boolean)
      .sort(function (x, y) { return x.order - y.order || x.key - y.key; })
      .map(function (a) { return merge(a, (saved || []).filter(function (s) { return s.id === a.id; })[0]); });
  }
  /* one finished problem added to an assignment */
  function withResult(a, result, id, seconds) {
    var miss = result.missed.map(function (m) { return id + ': ' + m.what + ' (' + m.typed + ')'; });
    return Object.assign({}, a, { right: a.right + (result.ok ? 1 : 0), answered: a.answered + 1, missed: a.missed.concat(miss).slice(-40), elapsed: seconds });
  }
  function firstOpen(list) { return list.filter(function (a) { return !finished(a); })[0] || null; }

  var pure = { GAME: GAME, LEVELS: LEVELS, WAY_IDS: WAY_IDS, REMS: REMS, parse: parse, formOf: formOf, stopped: stopped, finished: finished, merge: merge, listOf: listOf, withResult: withResult, firstOpen: firstOpen, valid: valid };
  if (inNode) { module.exports = pure; return; }

  /* ── the page's part ── */
  function saved(name) { try { var l = JSON.parse(localStorage.getItem(CACHE + ':' + name) || '[]'); return Array.isArray(l) ? l.filter(valid) : []; } catch (e) { return []; } }
  function keep(name, list) { try { localStorage.setItem(CACHE + ':' + name, JSON.stringify(list)); } catch (e) { /* no room: the sheet has it */ } }
  function post(a) {
    return window.MP.saving.post({ action: 'submit', game: GAME, sessionId: a.id, name: a.rowName, form: a.form, score: a.key, maxScore: MAX_KEY, correct: a.right, total: a.answered,
      percent: a.answered ? Math.round(a.right / a.answered * 100) : 0, done: finished(a), elapsed: a.elapsed, minSecs: 0, tabSwitches: 0, wrongQuestions: a.missed.join(' | ') });
  }
  /* The whole tab. null = the sheet could not be reached in time. */
  function read(ms) {
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, ms || LATE_MS);
    return fetch(window.MP.saving.SHEET_URL + '?action=leaderboard&game=' + GAME, { cache: 'no-store', signal: stop.signal })
      .then(function (r) { return r.json(); }).then(function (rows) { return Array.isArray(rows) ? rows : null; })
      .catch(function () { return null; }).then(function (rows) { clearTimeout(timer); return rows; });
  }
  /* At sign-in: the student's list. A slow sheet is waited for 10 s, then what this device saw last is used; if the read still
     comes (up to a minute), onLate(list) gets it. */
  function load(name, onLate) {
    var reading = read(LATE_MS), waited = false;
    function fromRows(rows) {
      var list = listOf(rows, name, saved(name));
      rows.forEach(function (r) { var a = parse(r, name); if (a && !a.done) { var now = list.filter(function (x) { return x.id === a.id; })[0]; if (finished(now)) post(Object.assign({}, now, { done: true })); } });
      keep(name, list);
      return list;
    }
    return Promise.race([reading, new Promise(function (ok) { setTimeout(function () { waited = true; ok('waited'); }, WAIT_MS); })]).then(function (rows) {
      if (rows === 'waited') { reading.then(function (late) { if (late && onLate) onLate(fromRows(late)); }); return saved(name); }
      return rows === null ? saved(name) : fromRows(rows);
    });
  }
  window.MP.assign = Object.assign({ load: load, read: read, keep: keep, saved: saved, post: post }, pure);
})();
