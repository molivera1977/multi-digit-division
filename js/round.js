/* A round: 5 problems, easiest first; a problem with a wrong box brings 2 more like it. An assignment keeps going until its goal or
   its try limit. One row per round goes to the sheet. */
(function () {
  'use strict';
  var MP = window.MP, N = MP.numbers, SET = 5, FOLLOW_UPS = 2;
  function $(id) { return document.getElementById(id); }
  var r = null, seen = {};   // seen: problems done on this visit, so a new round has new numbers

  function options(rem) { return { isBanned: MP.banned.isBanned, avoid: seen, rem: !!rem }; }
  function mark(p) { seen = Object.assign({}, seen); seen[N.keyOf(p)] = true; }
  function levelText(level) { return level === 'help' ? 'With helpers' : 'On my own'; }
  function remText(x) { return MP.ways[x.way].noRemainderLevel ? '' : x.rem ? 'With remainders' : 'No remainder'; }
  function formText(x) { return [N.sizeOf(x.size).label, MP.ways[x.way].label, levelText(x.level), remText(x)].filter(Boolean).concat(x.assigned ? ['Assigned'] : []).join(' · '); }
  function answerOf(p) { var r = N.remainder(p); return N.fmt(N.quotient(p)) + (r ? ' R ' + r : ''); }

  /* x = { name, size, way, level, rem (with remainders), assigned: an assignment or null, onEnd(summary), onAssign(assignment) } */
  function start(x) {
    var way = MP.ways[x.way];
    r = Object.assign({}, x, { assignment: x.assigned || null, queue: N.pickSet(x.size, x.assigned ? 8 : SET, way.accepts, options(x.rem)).map(function (p) { return { p: p, follow: 0 }; }),
      done: [], heard: {}, number: 0, item: null, baseSeconds: x.assigned ? x.assigned.elapsed : 0 });
    r.queue.forEach(function (q) { mark(q.p); });
    MP.saving.begin(x.name, formText({ size: x.size, way: x.way, level: x.level, rem: x.rem, assigned: !!x.assigned }));
    $('play-sub').textContent = formText({ size: x.size, way: x.way, level: x.level, rem: x.rem });
    $('finish-btn').classList.toggle('hidden', !!x.assigned);
    next();
  }
  function goalMet() { return r.assignment && MP.assign.finished(r.assignment); }

  function next() {
    if (!r.queue.length && r.assignment && !goalMet()) {
      r.queue = N.pickSet(r.size, 4, MP.ways[r.way].accepts, options(r.rem)).map(function (p) { return { p: p, follow: 0 }; });
      r.queue.forEach(function (q) { mark(q.p); });
    }
    if (!r.queue.length || goalMet()) { end(); return; }
    r.item = r.queue[0]; r.queue = r.queue.slice(1);
    if (!r.item.follow) r.number++;
    $('tag').textContent = r.item.follow ? 'One more like it · ' + r.item.follow + ' of ' + FOLLOW_UPS
      : r.assignment ? '📌 Problem ' + r.number : 'Problem ' + r.number + ' of ' + SET;
    $('tag').className = 'tag' + (r.item.follow ? ' follow' : '');
    showScore();
    $('done-box').classList.add('hidden');
    $('next-btn').classList.add('hidden');
    MP.saving.send(false, { q: r.done.length + 1, of: r.assignment ? r.assignment.limit || r.done.length + 1 : r.done.length + r.queue.length + 1 });
    window.scrollTo(0, 0);
    MP.player.start({ way: MP.ways[r.way], level: r.level, problem: r.item.p, heard: r.heard, onDone: problemDone });
  }
  function showScore() {
    $('score').textContent = r.assignment ? '📌 ' + r.assignment.right + ' of ' + r.assignment.goal + ' right' : '';
  }

  function problemDone(result) {
    var id = N.sideways(result.problem), mine = r, answer = answerOf(result.problem);
    result = Object.assign({}, result, { answer: answer });
    r.done = r.done.concat([Object.assign({ id: id }, result)]);
    MP.saving.record(result, id);
    if (r.assignment) {
      r.assignment = MP.assign.withResult(r.assignment, result, id, r.baseSeconds + MP.saving.seconds());
      r.onAssign(r.assignment);
      showScore();
    } else if (!result.ok && !r.item.follow) {
      var more = N.pickSet(r.size, FOLLOW_UPS, MP.ways[r.way].accepts, options(r.rem));
      more.forEach(mark);
      r.queue = more.map(function (p, i) { return { p: p, follow: i + 1 }; }).concat(r.queue);
    }
    $('result').innerHTML = id + ' = <span class="ans">' + answer + '</span>';
    $('stats').textContent = result.ok ? 'No wrong boxes!' : result.firstTry + ' of ' + result.boxes + ' boxes right the first time.';
    $('done-box').classList.remove('hidden');
    $('finish-btn').classList.add('hidden');
    var last = r.assignment ? MP.assign.finished(r.assignment) : !r.queue.length;
    $('next-btn').textContent = last ? 'See how I did →' : 'Next problem →';
    MP.voice.say('You did every step!', function () {   // Ava (12/3): the answer is on the screen; a recording can't hold every answer
      if (r !== mine) return;
      $('finish-btn').classList.toggle('hidden', !!r.assignment || last);
      $('next-btn').classList.remove('hidden');
      $('next-btn').focus();
    });
    if (last) MP.saving.send(true); else MP.saving.send(false, { q: r.done.length + 1, of: r.done.length + r.queue.length });
  }

  function summary() {
    var t = MP.saving.totals() || { right: 0, total: 0, boxes: 0, firstTry: 0 };
    return Object.assign({ size: r.size, way: r.way, level: r.level, done: r.done, assignment: r.assignment }, t);
  }
  function end() {
    var x = r, s = summary();
    MP.player.stop();
    MP.saving.send(true);
    r = null;
    x.onEnd(s);
  }
  /* leaving without an end screen (sign out, closing the tab) still saves what was finished */
  function leave() { if (r) { MP.player.stop(); MP.saving.send(true); r = null; } }
  window.addEventListener('pagehide', function () { if (r) { if (r.assignment && r.done.length) MP.assign.post(r.assignment); MP.saving.send(true); } });
  function listen() {
    $('next-btn').addEventListener('click', function () { if (r && !$('next-btn').classList.contains('hidden')) { $('next-btn').classList.add('hidden'); next(); } });
    $('finish-btn').addEventListener('click', function () { if (r) end(); });
  }
  MP.round = { start: start, leave: leave, listen: listen, levelText: levelText, formText: formText, remText: remText, answerOf: answerOf };
})();
