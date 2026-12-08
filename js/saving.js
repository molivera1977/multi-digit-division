/* One row per round on Mr. O's sheet (tab div-practice), written over as the student works:
   score / total = problems with no wrong box / problems finished; events = every answer in order for the dashboard's Right Now. */
(function () {
  'use strict';
  var SHEET_URL = 'https://script.google.com/macros/s/AKfycbzv8CWv1yyi8NeH04now9UxVL4IZm5yMqqsEGMcgGdrcAOWVB-aSp5siTvSSJXIUpzFMA/exec';
  var GAME = 'div-practice', LOG_MAX = 200;
  var s = null;

  function activeSeconds() {
    if (!s) return 0;
    return Math.round((s.activeMs + (s.activeSince !== null ? Date.now() - s.activeSince : 0)) / 1000);
  }
  function pause() { if (s && s.activeSince !== null) s = Object.assign({}, s, { activeMs: s.activeMs + Date.now() - s.activeSince, activeSince: null }); }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause();
    else if (s && !s.sent && s.activeSince === null) s = Object.assign({}, s, { activeSince: Date.now() });
  });

  function begin(name, form) {
    var now = Date.now();
    s = { id: 'M-' + now + '-' + Math.random().toString(36).slice(2, 7).toUpperCase(), name: name, form: form, startedAt: new Date(now).toISOString(),
      right: 0, total: 0, boxes: 0, firstTry: 0, missed: [], log: [], sent: false, activeMs: 0, activeSince: document.hidden ? null : now };
  }
  function record(result, id) {
    if (!s) return;
    s = Object.assign({}, s, {
      right: s.right + (result.ok ? 1 : 0), total: s.total + 1, boxes: s.boxes + result.boxes, firstTry: s.firstTry + result.firstTry,
      missed: s.missed.concat(result.missed.map(function (m) { return '[' + id + '] ' + m.what + ' (picked: ' + m.typed + ') (right: ' + m.right + ')'; })),
      log: s.log.concat([{ e: 'answer', id: id, ok: result.ok, at: new Date().toISOString(), a: result.answer, boxes: result.boxes, first: result.firstTry }]).slice(-LOG_MAX)
    });
  }
  function post(body) {
    return fetch(SHEET_URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .catch(function () { /* offline: the next row carries everything so far */ });
  }
  /* on = { q, of } while working; done = the round is over */
  function send(done, on) {
    if (!s || s.sent || !s.name) return;
    if (done && s.total === 0 && !s.opened) return;
    if (done) { pause(); s = Object.assign({}, s, { sent: true }); }
    else s = Object.assign({}, s, { opened: true });
    post({ action: 'submit', game: GAME, sessionId: s.id, name: s.name, form: s.form, score: s.right, correct: s.right, total: s.total,
      percent: s.total ? Math.round(s.right / s.total * 100) : 0, done: !!done, elapsed: activeSeconds(), minSecs: 0, tabSwitches: 0,
      startedAt: s.startedAt, finishedAt: done ? new Date().toISOString() : '', wrongQuestions: s.missed.join(' | '),
      events: JSON.stringify(on ? s.log.concat([{ e: 'on', q: on.q, of: on.of }]) : s.log) });
  }
  function totals() { return s && { right: s.right, total: s.total, boxes: s.boxes, firstTry: s.firstTry }; }

  window.MP.saving = { SHEET_URL: SHEET_URL, GAME: GAME, begin: begin, record: record, send: send, totals: totals, post: post, seconds: activeSeconds,
    end: function () { s = null; } };
})();
