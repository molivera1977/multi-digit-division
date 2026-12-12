/* Screens: sign in → (📌 an assignment) → pick a size, a way, a level, remainders → the round → how it went. */
// A refresh opens at the top of the page (Marcos 12/10, a picture of a refreshed page cut off at the top: "when i
// refresh, why is it starting there … im referring to the spot on the page"; 12/11 "Yes, all 38"). Chrome otherwise
// puts a refreshed page back near where it was scrolled.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
(function () {
  'use strict';
  var MP = window.MP, N = MP.numbers, A = MP.assign, LOGIN_KEY = 'mult_student_v1';
  var WAYS = ['long', 'partial', 'area'];
  /* 🔒 Not taught yet (12/3): students cannot pick these on their own. Mr. O can still assign them, and the Teacher screen and guests
     see everything. Take a pair off this list when the lesson is done: 2-digit partial products = 8.4, the 2-digit short way = 8.5. */
  var LOCKED_WAYS = [];   // e.g. ['long'] until Lesson 7.3 is taught; Mr. O can still assign a locked way
  var WAY_LINES = { long: 'Divide, multiply, subtract, bring down', partial: 'Take away chunks', area: 'Fill in the boxes' };
  function $(id) { return document.getElementById(id); }
  var name = '', list = [], turn = 0, pick = {}, today = [], busy = false;

  var SCREENS = ['login', 'assign', 'menu', 'play', 'end', 'teacher', 'key'];
  function show(which) {
    SCREENS.forEach(function (s) { $(s + '-screen').classList.toggle('hidden', s !== which); });
    window.scrollTo(0, 0);
  }
  function isLocked(size, way) { return LOCKED_WAYS.indexOf(way) >= 0; }
  function niceName(n) { return n.indexOf(',') > 0 ? n.split(',')[1].trim() + ' ' + n.split(',')[0].trim() : n; }
  function firstName(n) { return niceName(n); }

  /* ── sign in ── */
  function fillRoster() {
    var sel = $('name-select');
    function option(value, text) { var o = document.createElement('option'); o.value = value; o.textContent = text; sel.appendChild(o); return o; }
    MP.roster.ROSTER.forEach(function (s) { option(s.name, s.name); });
    option('', '── Guest Slots ──').disabled = true;
    Object.keys(MP.roster.GUEST_SLOTS).forEach(function (code) { option('GUEST:' + code, '🙋 ' + MP.roster.GUEST_SLOTS[code]); });
  }
  function nameChosen() {
    var v = $('name-select').value, guest = v.indexOf('GUEST:') === 0;
    $('login-error').textContent = '';
    $('pin-section').classList.toggle('hidden', !v);
    $('guest-name-section').classList.toggle('hidden', !guest);
    $('pin-label').textContent = guest ? '🔒 Enter guest code:' : '🔒 Enter your student number:';
    if (v) $('student-pin').focus();
  }
  function tryLogin() {
    var v = $('name-select').value, pin = $('student-pin').value.trim(), err = $('login-error');
    err.textContent = '';
    if (!v) { err.textContent = '⚠️ Please select your name.'; return; }
    if (!pin) { err.textContent = '⚠️ Please enter your student number.'; return; }
    if (v.indexOf('GUEST:') === 0) {
      var first = $('guest-display-name').value.trim();
      if (pin !== v.replace('GUEST:', '')) { err.textContent = '❌ Incorrect guest code. Try again.'; return; }
      if (!first) { err.textContent = '⚠️ Please enter your first name.'; return; }
      $('student-pin').value = '';
      signIn(first + ' (Guest)');
      return;
    }
    var s = MP.roster.ROSTER.filter(function (x) { return x.name === v; })[0];
    if (!s || s.id !== pin) { err.textContent = '❌ Incorrect student number. Try again.'; return; }
    $('student-pin').value = '';
    signIn(v);
  }
  function isStudent(n) { return n !== MP.roster.TEACHER_NAME && MP.roster.ROSTER.some(function (s) { return s.name === n; }); }
  function setName(n) {
    name = n; today = []; list = []; turn++;
    document.querySelectorAll('.student-name').forEach(function (el) { el.textContent = firstName(n); });
  }
  function signIn(n) {
    setName(n);
    try { sessionStorage.setItem(LOGIN_KEY, n); } catch (e) { /* asked again after a reload */ }
    if (!isStudent(n)) { home(); return; }
    var mine = turn;
    showChecking();
    A.load(n, function (late) { if (mine === turn) gotLate(late); }).then(function (l) { if (mine === turn) { list = l; home(); } });
  }
  function signInGuest() { setName('Guest'); if (window.SHARE_MODE) return; name = 'Guest'; }
  function signOut() {
    MP.round.leave(); turn++;
    if (window.SHARE_MODE) { show('login'); return; }
    name = ''; list = [];
    try { sessionStorage.removeItem(LOGIN_KEY); } catch (e) { /* nothing kept */ }
    $('name-select').value = ''; nameChosen(); show('login');
  }

  /* ── 📌 assignments ── */
  function open() { return A.firstOpen(list); }
  /* A read that came after the student was let in: still choosing → the banner shows now; in a round → at its end */
  function gotLate(l) { list = l; if (!busy && open()) home(); }
  function line(id, text) {
    $(id).textContent = '';
    if (!text) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'say small'; b.dataset.say = text; b.setAttribute('aria-label', 'Listen'); b.textContent = '🔊';
    $(id).append(b, document.createTextNode(' ' + text));
  }
  function showChecking() { $('assign-checking').classList.remove('hidden'); $('assign-body').classList.add('hidden'); show('assign'); }
  function showBanner(a) {
    $('assign-checking').classList.add('hidden'); $('assign-body').classList.remove('hidden');
    line('assign-eyebrow', '📌 Assignment from Mr. O');
    line('assign-what', [a.sizeLabel, a.wayLabel, MP.ways[a.way].noRemainderLevel ? '' : a.remLabel].filter(Boolean).join(' · '));
    line('assign-goal', 'Get ' + a.goal + (a.goal === 1 ? ' problem' : ' problems') + ' right, with no wrong boxes.');
    line('assign-how', a.level === 'help' ? 'You will have helpers.' : a.level === 'own' ? 'Do it on your own.' : 'You pick: with helpers, or on your own.');
    $('assign-progress').classList.toggle('hidden', !a.answered);
    $('assign-bar').style.width = Math.min(100, Math.round(a.right / a.goal * 100)) + '%';
    line('assign-count', a.answered ? 'You have ' + a.right + ' of ' + a.goal + ' right so far.' : '');
    var more = list.filter(function (x) { return !A.finished(x); }).length - 1;
    line('assign-more', more > 0 ? 'After this one, you have ' + more + ' more.' : '');
    $('assign-go').textContent = a.answered ? '▶️ Keep Going' : '▶️ Start';
    show('assign');
  }
  function startAssigned() {
    var a = open();
    if (!a) { home(); return; }
    if (a.level === 'either') { pick = { size: a.size, way: a.way, rem: a.rem, assigned: a }; menuLevels(); return; }
    startRound({ size: a.size, way: a.way, level: a.level, rem: a.rem, assigned: a });
  }
  function assignMoved(a) {
    list = list.map(function (x) { return x.id === a.id ? a : x; });
    A.keep(name, list);
    A.post(a);
  }

  /* ── the menu: size, then way, then level ── */
  function home() { MP.voice.stop(); busy = false; var a = open(); if (a) showBanner(a); else menuSizes(); }
  function menu(title, sayText, choices, backText, back) {
    $('menu-title').textContent = title;
    $('menu-say').dataset.say = sayText;
    $('menu-choices').innerHTML = '';
    choices.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'choice ' + (c.cls || ''); b.disabled = !!c.locked;
      [['ic', c.icon], ['name', c.name], ['line', c.locked ? '🔒 Mr. O will open this one.' : c.line]].forEach(function (p) {
        var s = document.createElement('span'); s.className = p[0]; s.textContent = p[1]; b.appendChild(s);
      });
      b.addEventListener('click', c.go);
      $('menu-choices').appendChild(b);
    });
    $('menu-back').classList.toggle('hidden', !back);
    $('menu-back').textContent = backText || '';
    $('menu-back').onclick = back || null;
    $('today').classList.toggle('hidden', !today.length || !!back);
    show('menu');
  }
  function menuSizes() {
    pick = {};
    menu('Pick the size:', 'Pick the size of the numbers. ' + N.SIZES.map(function (s) { return s.say; }).join('. ') + '.', N.SIZES.map(function (s) {
      return { icon: s.example, cls: 'size', name: s.label, line: '', go: function () { pick = { size: s.id }; menuWays(); } };
    }));
    $('today-list').innerHTML = today.map(function (t) { return '<p>' + t.text + ' — <b>' + t.right + ' of ' + t.total + '</b> with no wrong boxes</p>'; }).join('');
  }
  function menuWays() {
    menu('Pick the way:', 'Pick the way. Long division. Partial quotients. Or the area model.', WAYS.map(function (w) {
      return { icon: MP.ways[w].icon, name: MP.ways[w].label, line: WAY_LINES[w], locked: !window.SHARE_MODE && isLocked(pick.size, w),
        go: function () { pick = Object.assign({}, pick, { way: w }); menuLevels(); } };
    }), '⬅️ Back to the sizes', menuSizes);
  }
  function menuLevels() {
    var assigned = pick.assigned;
    menu('Pick how:', 'Pick how. With helpers, or on your own.', [
      { icon: '🤝', name: 'With helpers', line: 'The site shows you each step.', go: function () { levelPicked('help'); } },
      { icon: '💪', name: 'On my own', line: 'You do each step yourself.', go: function () { levelPicked('own'); } }
    ], assigned ? '⬅️ Back to my assignment' : '⬅️ Back to the ways', assigned ? home : menuWays);
  }

  /* remainders are a choice too (his pick 12/7), except in the area model, which always comes out even */
  function levelPicked(level) {
    pick = Object.assign({}, pick, { level: level });
    if (pick.assigned || MP.ways[pick.way].noRemainderLevel) { startRound(Object.assign({}, pick, { rem: pick.assigned ? pick.rem : false })); return; }
    menu('Pick one:', 'Pick one. No remainder, or with remainders.', [
      { icon: '🎯', name: 'No remainder', line: 'Every problem comes out even.', go: function () { startRound(Object.assign({}, pick, { rem: false })); } },
      { icon: '➕', name: 'With remainders', line: 'Something is left over: R.', go: function () { startRound(Object.assign({}, pick, { rem: true })); } }
    ], '⬅️ Back to helpers or on my own', menuLevels);
  }

  /* ── a round ── */
  function startRound(x) {
    busy = true;
    pick = { size: x.size, way: x.way, level: x.level, rem: !!x.rem };
    show('play');
    MP.round.start({ name: window.SHARE_MODE ? '' : name, size: x.size, way: x.way, level: x.level, rem: !!x.rem, assigned: x.assigned || null, onAssign: assignMoved, onEnd: ended });
  }
  function ended(s) {
    busy = false;
    var a = s.assignment, next = open();
    $('end-title').textContent = a ? (A.stopped(a) ? '👍 You practiced ' + a.answered + ' problems. Mr. O will help you with the rest.' : '🎉 Assignment done! You got ' + a.goal + ' right.')
      : s.total ? '🎉 You finished ' + s.total + (s.total === 1 ? ' problem.' : ' problems.') : 'No problems finished yet.';
    $('end-right').textContent = s.total ? s.right + ' of ' + s.total + ' with no wrong boxes' : '';
    $('end-boxes').textContent = s.total ? s.firstTry + ' of ' + s.boxes + ' boxes right the first time (' + Math.round(s.firstTry / s.boxes * 100) + '%)' : '';
    $('end-list').innerHTML = s.done.map(function (d) { return '<p>' + (d.ok ? '✓' : '✗') + ' ' + d.id + ' = ' + d.answer + (d.ok ? '' : ' <span>' + (d.boxes - d.firstTry) + ' wrong ' + (d.boxes - d.firstTry === 1 ? 'box' : 'boxes') + '</span>') + '</p>'; }).join('');
    if (s.total) today = [{ text: N.sizeOf(s.size).label + ' · ' + MP.ways[s.way].label, right: s.right, total: s.total }].concat(today);
    var again = $('again-btn'), back = $('menu-btn');
    again.classList.toggle('hidden', !!a || !!next);
    back.innerHTML = next ? '📌 Next Assignment<span class="btn-sub">You have ' + list.filter(function (x) { return !A.finished(x); }).length + ' more.</span>'
      : '📋 Back to My Menu<span class="btn-sub">Pick something else.' + (window.SHARE_MODE ? '' : ' You stay signed in.') + '</span>';   // a guest never signs in (12/11)
    show('end');
    MP.voice.say($('end-title').textContent + (a || !s.total ? '' : ' ' + $('end-right').textContent + '.'));
    if (a) refreshList();
  }
  /* after an assignment the tab is read again, so one Mr. O added meanwhile comes next */
  function refreshList() {
    var mine = turn, who = name;
    A.read().then(function (rows) {
      if (!rows || mine !== turn || who !== name || busy) return;
      list = A.listOf(rows, name, list);
      A.keep(name, list);
      if (open() && !$('end-screen').classList.contains('hidden')) { $('again-btn').classList.add('hidden'); $('menu-btn').innerHTML = '📌 Next Assignment<span class="btn-sub">You have ' + list.filter(function (x) { return !A.finished(x); }).length + ' more.</span>'; }
    });
  }

  function listen() {
    $('name-select').addEventListener('change', nameChosen);
    $('sign-in').addEventListener('click', tryLogin);
    ['student-pin', 'guest-display-name'].forEach(function (id) { $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') tryLogin(); }); });
    document.querySelectorAll('.js-signout').forEach(function (b) { b.addEventListener('click', signOut); });
    document.addEventListener('click', function (e) { var b = e.target.closest('.say[data-say]'); if (b) MP.voice.say(b.dataset.say); });
    $('assign-go').addEventListener('click', startAssigned);
    $('again-btn').addEventListener('click', function () { startRound(pick); });
    $('menu-btn').addEventListener('click', home);
    $('guest-start').addEventListener('click', function () { signInGuest(); menuSizes(); });
    // a card on the cover, before signing in: sign in first (a guest: the start button)
    document.querySelectorAll('[data-art]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (window.SHARE_MODE) { $('guest-start').focus(); return; }
        $('name-select').focus();
        $('login-error').textContent = '👆 Sign in first, then pick what to practice!';
      });
    });
  }
  function begin() {
    fillRoster(); listen(); MP.player.listen(); MP.round.listen(); MP.teacher.listen();
    var kept = '';
    try { kept = sessionStorage.getItem(LOGIN_KEY) || ''; } catch (e) { /* none */ }
    if (window.SHARE_MODE) {
      document.querySelector('#finish-btn .btn-sub').textContent = 'See how you did.';   // a guest's work is not saved
      document.querySelector('.login-box').classList.add('hidden');
      document.querySelectorAll('.js-signout').forEach(function (b) { b.classList.add('hidden'); });
      $('guest-start').classList.remove('hidden');
      if (!MP.teacher.tryFromLink()) show('login');
    } else if (location.hash === '#teacher' && MP.teacher.unlocked()) MP.teacher.open();
    else if (isStudent(kept) || kept === MP.roster.TEACHER_NAME || / \(Guest\)$/.test(kept)) signIn(kept);
    else show('login');
    if (window.SHARE_TEACHER) window.SHARE_OPEN_TEACHER = MP.teacher.open;
  }
  MP.app = { show: show, isLocked: isLocked, signInGuest: signInGuest, startRound: startRound };
  begin();
})();
