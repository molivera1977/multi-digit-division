/* The Teacher screen: pick a size, a way, a level and remainders, then try it as a student or see a worked example. */
(function () {
  'use strict';
  var MP = window.MP, N = MP.numbers, KEY = 'div_teacher', PICK = 'div_teacher_pick', LEVELS = ['help', 'own'], WAYS = ['long', 'partial', 'area'], REMS = ['even', 'rem'];
  function $(id) { return document.getElementById(id); }
  function get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* private window: asked again */ } }
  function unlocked() { return get(KEY) === '1'; }
  function readPick(text) {
    var p = String(text || '').split('.');
    if (!(N.sizeOf(p[0]) && WAYS.indexOf(p[1]) >= 0 && LEVELS.indexOf(p[2]) >= 0)) return null;
    return { size: p[0], way: p[1], level: p[2], rem: p[3] === 'rem' && !MP.ways[p[1]].noRemainderLevel };
  }
  function pickNow() { return readPick(get(PICK)) || { size: 'd21', way: 'long', level: 'help', rem: false }; }
  function pickText(p) { return [p.size, p.way, p.level, p.rem ? 'rem' : 'even'].join('.'); }
  function pickName(p) { return MP.round.formText(p); }

  function render(p) {
    set(PICK, pickText(p));
    function row(id, list, part, label) {
      $(id).innerHTML = list.map(function (v) {
        return '<button type="button" class="t-pick' + (p[part] === v ? ' on' : '') + '" aria-pressed="' + (p[part] === v) + '" data-part="' + part + '" data-value="' + v + '">' + label(v) + '</button>';
      }).join('');
    }
    row('t-sizes', N.SIZES.map(function (s) { return s.id; }), 'size', function (v) { return N.sizeOf(v).label; });
    row('t-ways', WAYS, 'way', function (v) { return MP.ways[v].label; });
    row('t-levels', LEVELS, 'level', MP.round.levelText);
    var even = MP.ways[p.way].noRemainderLevel;
    $('t-rems').innerHTML = REMS.map(function (v) { var on = (v === 'rem') === !!p.rem, off = even && v === 'rem';
      return '<button type="button" class="t-pick' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-part="rem" data-value="' + v + '"' + (off ? ' disabled title="The area model always comes out even."' : '') + '>' + (v === 'rem' ? 'With remainders' : 'No remainder') + '</button>'; }).join('');
    $('t-picked').textContent = pickName(p);
    $('t-locked').textContent = MP.app.isLocked(p.size, p.way) ? '🔒 Students cannot pick this one yet. You can still assign it.' : '';
  }
  function open() { $('pin-modal').classList.add('hidden'); MP.player.stop(); $('key-work').innerHTML = ''; render(pickNow()); MP.app.show('teacher'); }

  function example() {
    var p = pickNow(), way = MP.ways[p.way];
    var problem = N.pickOne(p.size, way.accepts, { isBanned: MP.banned.isBanned, rem: p.rem }), m = way.model(problem);
    $('work').innerHTML = '';
    $('key-title').textContent = '✅ Worked example';
    $('key-print-head').textContent = 'Multi-Digit Division — ' + pickName(Object.assign({}, p, { level: p.level }));
    var steps = MP.player.fillAll($('key-work'), way, m, p.level);
    $('key-problem').textContent = N.sideways(problem);
    $('key-answer').textContent = MP.round.answerOf(problem);
    $('key-steps').innerHTML = steps.map(function (t) { var right = '<b class="key-right">' + N.fmt(t.value) + '</b>', blank = t.dir.indexOf('□') >= 0;   // a blank in the words is filled in; else the answer comes after
      return '<li>' + (blank ? t.dir.replace('□', right) : t.dir + ' ' + right) + '</li>'; }).join('');
    MP.app.show('key');
  }
  function askPin(then) {
    $('pin-modal-input').value = ''; $('pin-modal-error').textContent = '';
    $('pin-modal').classList.remove('hidden');
    $('pin-modal-input').focus();
    $('pin-ok').onclick = function () {
      var me = MP.roster.ROSTER.filter(function (s) { return s.name === MP.roster.TEACHER_NAME; })[0];
      if (me && $('pin-modal-input').value.trim() === me.id) { $('pin-modal').classList.add('hidden'); then(); }
      else { $('pin-modal-error').textContent = '❌ Incorrect PIN. Try again.'; $('pin-modal-input').value = ''; $('pin-modal-input').focus(); }
    };
  }
  /* A Try-it link (?share=…&teach=d31.short.help): the guest view, started on that pick */
  function tryFromLink() {
    var p = window.SHARE_MODE ? readPick(new URLSearchParams(location.search).get('teach')) : null;
    if (!p) return false;
    MP.app.signInGuest();
    $('teach-what').textContent = '👀 Trying ' + pickName(p) + ' as a student · nothing is saved';
    $('teach-bar').classList.remove('hidden');
    document.body.classList.add('teach-on');
    MP.app.startRound(p);
    return true;
  }
  function listen() {
    $('teacher-screen').addEventListener('click', function (e) {
      var b = e.target.closest('.t-pick');
      if (b && !b.disabled) { var n = {}; n[b.dataset.part] = b.dataset.part === 'rem' ? b.dataset.value === 'rem' : b.dataset.value; var next = Object.assign({}, pickNow(), n); if (MP.ways[next.way].noRemainderLevel) next.rem = false; render(next); }
    });
    $('pin-cancel').addEventListener('click', function () { $('pin-modal').classList.add('hidden'); });
    $('pin-modal-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('pin-ok').click(); if (e.key === 'Escape') $('pin-cancel').click(); });
  }
  window.app = {
    promptTeacherReview: function () { if (unlocked()) open(); else askPin(function () { set(KEY, '1'); open(); }); },
    openTeacher: open, teacherKey: example, newExample: example,
    teacherTry: function () { location.href = location.pathname + window.SHARE_LINK + '&teach=' + encodeURIComponent(pickText(pickNow())); },
    backToTeacher: function () { location.href = location.pathname + (window.SHARE_TEACHER ? window.SHARE_LINK : '') + '#teacher'; },
    exitTeacher: function () { set(KEY, null); if (location.hash) history.replaceState(null, '', location.pathname + location.search); MP.app.show('login'); }
  };
  MP.teacher = { listen: listen, unlocked: unlocked, open: open, tryFromLink: tryFromLink, readPick: readPick };
})();
