/* One division problem on the page: one box at a time, in order. A miss gets a hint for that step; the 2nd miss shows the number
   (said, or shown in gray in the box when it is too long to be said). Partial quotients add their rows as the kid works:
   a step can accept any answer that fits (accept) and then add the next steps and rows (then). */
(function () {
  'use strict';
  var V = window.MP.voice;
  function $(id) { return document.getElementById(id); }
  var cur = null;   // { way, m, level, tasks, i, stepMisses, firstTry, missed, heard, onDone, active, locked }

  function withBlanks(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; })
      .replace(/[\d,]+( [×+−÷] [\d,]+)+( = □)?/g, '<span class="nb">$&</span>')   // a number sentence stays on one line
      .replace(/□/g, '<span class="blank" aria-label="blank"></span>');
  }
  var said = {};
  function setText(id, text) { said[id] = text; $(id).innerHTML = withBlanks(text); }
  function showHint(text) { setText('hintText', text); $('hintBox').classList.remove('hidden'); }
  function hideHint() { $('hintBox').classList.add('hidden'); }
  function clean(v) { return String(v).replace(/\D/g, ''); }
  function withCommas(v) { return v === '' || v == null ? '' : Number(v).toLocaleString('en-US'); }

  function inputsOf(t, root) {
    var q = function (id) { return root ? root.querySelector('#' + id) : $(id); };
    if (t.row) return [q(t.row + 'in')];
    if (t.cell) return [q(t.cell)];
    return (t.boxes || []).map(q);
  }
  function skinsOf(t) { return t.row ? [$(t.row)] : inputsOf(t); }
  function isLong(t) { return !!(t.row || t.cell); }   // a whole number is typed, not one digit

  function renderRow(id, root, ghost) {
    var q = function (x) { return root ? root.querySelector('#' + x) : $(x); };
    var input = q(id + 'in'), v = input.value, W = input.maxLength, g = ghost || '';
    for (var p = 0; p < W; p++) {
      var cell = q(id + 'c' + p), ch = v.charAt(v.length - (W - p)), gh = g.charAt(g.length - (W - p));
      cell.textContent = ch || gh || '';
      cell.classList.toggle('ghost', !ch && !!gh);
    }
  }
  function setStages(stage) {
    document.querySelectorAll('#stages span').forEach(function (el, i) { el.className = i < stage ? 'ok' : i === stage ? 'now' : ''; });
  }
  function clearMarks() { document.querySelectorAll('#work .hl').forEach(function (el) { el.classList.remove('hl'); }); }
  function lock(t) {
    cur.locked = true;
    inputsOf(t).forEach(function (b) { b.disabled = true; });
    $('rowChk').disabled = true;
  }
  function unlock(t) {
    if (!cur || cur.active !== t) return;
    cur.locked = false;
    var bs = inputsOf(t);
    bs.forEach(function (b) { b.disabled = false; });
    $('rowChk').disabled = !isLong(t);
    var f = bs.filter(function (b) { return !b.value; })[0] || bs[0];
    f.focus({ preventScroll: false });
    (f.classList.contains('rin') ? f.parentNode : f).scrollIntoView({ block: 'nearest' });   // the whole box on the screen, not half of it
  }
  /* With helpers: the facts that show what fits ("4 × 1 = 4 fits · 4 × 2 = 8 is too big"), or the chunks to add, up and down */
  function helperHtml(t) {
    if (t.help) return '<div class="facts">' + t.help.map(function (f) { return '<span class="fact ' + (f.ok ? 'ok' : 'no') + '">' + f.text + (f.ok ? ' ✓' : ' ✗') + '</span>'; }).join('') + '</div>';
    if (t.stackShow) {
      var rows = t.stackShow.map(function (v, i) { return '<span class="hs-sign">' + (i === t.stackShow.length - 1 ? '+' : '') + '</span><span class="hs-num">' + withCommas(v) + '</span>'; }).join('');
      return '<div class="hstack"><div class="hs-grid">' + rows + '<span class="hs-rule"></span><span></span><span class="hs-under">?</span></div></div>';
    }
    return '';
  }

  /* A direction is read before the work the first time it comes up; after that it is read while the boxes are open */
  function shapeOf(t) { return t.kind; }

  function runTask() {
    var t = cur.tasks[cur.i];
    cur.active = t; cur.stepMisses = 0;
    clearMarks();
    (t.hl || []).forEach(function (id) { if ($(id)) $(id).classList.add('hl'); });
    if (t.cell && $(t.cell + 'wrap')) $(t.cell + 'wrap').classList.add('hl');
    if ($('dmsb')) $('dmsb').querySelectorAll('span').forEach(function (s) { s.className = s.dataset.l === t.letter ? 'now' : ''; });
    setStages(t.stage);
    $('helper').innerHTML = helperHtml(t);
    $('rowChk').classList.toggle('hidden', !isLong(t));
    inputsOf(t).forEach(function (b) { b.classList.remove('hide'); b.placeholder = ''; });
    skinsOf(t).forEach(function (b) { b.classList.add('now'); });
    setText('dirText', t.dir);
    hideHint();
    lock(t);
    var shape = shapeOf(t);
    if (cur.heard[shape]) { unlock(t); V.say(t.dir); } else V.say(t.dir, function () { cur.heard[shape] = true; unlock(t); });
  }

  function valueOf(t) { return inputsOf(t).map(function (b) { return clean(b.value); }).join(''); }
  function tryCheck(t, force) {
    if (!cur || cur.active !== t || cur.locked) return;
    var bs = inputsOf(t), val = valueOf(t);
    if (!val) return;
    if (t.accept) { if (force) { if (t.accept(val)) right(t, String(Number(val))); else wrong(t, val); } return; }   // any chunk that fits: checked on Enter / ✓
    var full = isLong(t) ? val.length >= t.expect.length : bs.every(function (b) { return b.value; });
    if (!full && !force) return;
    if (val === t.expect) right(t, val); else if (full || isLong(t)) wrong(t, val);
  }
  /* what a step leaves on the page once it is right (also used to fill the Teacher screen's worked example) */
  function settle(t, v, root) {
    var q = function (id) { return root ? root.querySelector('#' + id) : $(id); };
    if (t.cell) q(t.cell).value = withCommas(v);
    if (t.row) { q(t.row + 'in').value = v; renderRow(t.row, root); }
    if (t.fillText && q(t.fillText.id)) q(t.fillText.id).textContent = t.fillText.value;
    if (t.arrow && q(t.arrow)) q(t.arrow).classList.remove('hidden');
    if (t.then) {
      var more = t.then(v);
      if (more.html) q(more.into).insertAdjacentHTML('beforeend', more.html);
      return more.tasks || [];
    }
    return [];
  }
  function right(t, val) {
    cur.active = null;   // one right answer counts once, however fast the keys come
    inputsOf(t).forEach(function (b) { b.disabled = true; b.placeholder = ''; });
    skinsOf(t).forEach(function (b) { b.classList.remove('now', 'bad', 'focus'); b.classList.add('ok'); });
    if (cur.stepMisses === 0) cur.firstTry++;
    hideHint();
    var more = settle(t, val);
    if (more.length) cur.tasks = cur.tasks.slice(0, cur.i + 1).concat(more, cur.tasks.slice(cur.i + 1));
    $('rowChk').classList.add('hidden');
    cur.i++;
    if (cur.i < cur.tasks.length) { var mine = cur; setTimeout(function () { if (cur === mine) runTask(); }, 250); } else finish();
  }
  function wrong(t, val) {
    cur.stepMisses++;
    if (cur.stepMisses === 1) cur.missed = cur.missed.concat([{ what: t.what, typed: val, right: t.expect || t.ghost || '' }]);
    inputsOf(t).forEach(function (b) { b.value = ''; });
    skinsOf(t).forEach(function (b) { b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); });
    var shown = cur.stepMisses >= 2 && t.ghost ? (t.ghost === true ? t.expect : t.ghost) : '';
    if (t.row) renderRow(t.row, null, shown);
    else if (t.cell && shown) $(t.cell).placeholder = withCommas(shown);   // too long to say: the number shows in gray
    var text = cur.way.hint(cur.m, t, val, cur.stepMisses, cur.level);
    showHint(text);
    lock(t);
    V.say(text, function () { unlock(t); });
  }
  function finish() {
    var mine = cur;
    clearMarks();
    if ($('dmsb')) $('dmsb').querySelectorAll('span').forEach(function (s) { s.className = ''; });
    setStages(99);
    $('helper').innerHTML = '';
    if ($('ring')) $('ring').classList.remove('hidden');
    setText('dirText', 'You did every step!');
    mine.onDone({ problem: mine.m.p, ok: mine.missed.length === 0, boxes: mine.tasks.length, firstTry: mine.firstTry, missed: mine.missed });
  }

  /* options: { way, level, problem, heard (shared for a round), onDone(result) } */
  function start(options) {
    V.stop();
    var m = options.way.model(options.problem);
    cur = { way: options.way, m: m, level: options.level, tasks: options.way.tasks(m, options.level), i: 0, stepMisses: 0, firstTry: 0, missed: [],
      heard: options.heard, onDone: options.onDone, active: null, locked: true };
    $('work').innerHTML = options.way.view(m, options.level);
    $('stages').innerHTML = m.stages.map(function (s) { return '<span>' + s + '</span>'; }).join('');
    $('helper').innerHTML = '';
    $('rowChk').classList.add('hidden');
    runTask();
  }
  function stop() { cur = null; V.stop(); if ($('work')) $('work').innerHTML = ''; }

  /* Every box filled in, for the Teacher screen's worked example (a free chunk takes the biggest one) */
  function fillAll(root, way, m, level) {
    root.innerHTML = way.view(m, level);
    var list = way.tasks(m, level).slice(), steps = [];
    for (var i = 0; i < list.length; i++) {
      var t = list[i], v = t.expect || t.ghost;
      if (t.boxes) t.boxes.forEach(function (id, k) { var b = root.querySelector('#' + id); b.classList.remove('hide'); b.value = v.charAt(k); });
      var more = settle(t, v, root);
      list = list.slice(0, i + 1).concat(more, list.slice(i + 1));
      steps.push({ dir: t.dir, value: v });
    }
    root.querySelectorAll('.box.hide').forEach(function (b) { b.style.visibility = 'hidden'; });
    root.querySelectorAll('#ring').forEach(function (r) { r.classList.remove('hidden'); });
    return steps;
  }

  document.addEventListener('input', function (e) {
    var b = e.target;
    if (!cur || !cur.active || !b.classList) return;
    if (b.classList.contains('rin')) {
      b.value = clean(b.value).slice(0, b.maxLength);
      $(b.dataset.row).classList.remove('bad');
      renderRow(b.dataset.row);
    } else if (b.classList.contains('num')) {
      b.value = clean(b.value); b.classList.remove('bad');
    } else if (b.classList.contains('box')) {
      b.value = clean(b.value).slice(0, b.maxLength); b.classList.remove('bad');
      var bs = inputsOf(cur.active), i = bs.indexOf(b);
      if (b.value && i >= 0 && i < bs.length - 1) { bs[i + 1].focus(); if (!bs.every(function (x) { return x.value; })) return; }
    } else return;
    tryCheck(cur.active, false);
  });
  document.addEventListener('keydown', function (e) {
    var b = e.target;
    if (!cur || !cur.active || !b.matches || !b.matches('.box, .rin, .num')) return;
    var bs = inputsOf(cur.active), i = bs.indexOf(b);
    if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tryCheck(cur.active, true); }
    else if (e.key === 'Backspace' && b.classList.contains('box') && !b.value && i > 0) { e.preventDefault(); bs[i - 1].value = ''; bs[i - 1].focus(); }
  });
  document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('rin')) e.target.parentNode.classList.add('focus'); });
  document.addEventListener('focusout', function (e) { if (e.target.classList && e.target.classList.contains('rin')) e.target.parentNode.classList.remove('focus'); });

  function listen() {
    $('rowChk').addEventListener('click', function () { if (cur && cur.active) tryCheck(cur.active, true); });
    $('dirSay').addEventListener('click', function () { V.say(said.dirText || ''); });
    $('hintSay').addEventListener('click', function () { V.say(said.hintText || ''); });
  }

  window.MP.player = { start: start, stop: stop, fillAll: fillAll, listen: listen, withBlanks: withBlanks,
    peek: function () { return cur && { tasks: cur.tasks, i: cur.i, active: cur.active, locked: cur.locked, p: cur.m.p }; } };
})();
