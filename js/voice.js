/* Read aloud, the same voice and pace as QPS: the device's own English voice, rate 0.82. Leaving the page ends it. */
(function () {
  'use strict';
  var READ_RATE = 0.82, STUCK_MS = 25000;
  /* no sound by then: let the student go on. Ava's player waits 2.5 s for a recording before the device voice takes over. */
  function noVoiceMs() { return window.AvaVoice && window.AvaVoice.mode === 'play' ? 3200 : 1800; }
  var voice = null, token = 0;

  function canSpeak() { return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'; }
  function englishVoice() {
    if (voice) return voice;
    var all = (window.speechSynthesis && speechSynthesis.getVoices && speechSynthesis.getVoices()) || [];
    function isEn(v) { return /^en([-_]|$)/i.test((v && v.lang) || ''); }
    function us(v) { return /^en[-_]US$/i.test(v.lang || ''); }
    voice = all.filter(function (v) { return v.default && isEn(v); })[0] || all.filter(function (v) { return us(v) && v.localService; })[0] ||
      all.filter(us)[0] || all.filter(isEn)[0] || null;
    return voice;
  }
  /* what the voice says: signs as words, □ as "blank", no emoji or arrows */
  var spoken = window.MP.speech.spoken;
  function stop() { token++; if (canSpeak()) speechSynthesis.cancel(); }
  /* Say it; then() runs once, when the words were heard (or this device has no voice) */
  function say(text, then) {
    var mine = ++token;
    function done() { if (mine === token) { token++; if (then) then(); } }
    if (!canSpeak()) { done(); return; }
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(spoken(text)), started = false, v = englishVoice();
      u.lang = 'en-US'; u.rate = READ_RATE;
      if (v) { try { u.voice = v; } catch (e) { /* en-US still asks for English */ } }
      u.onstart = function () { started = true; };
      u.onend = done; u.onerror = done;
      speechSynthesis.speak(u);
      setTimeout(function () { if (!started) done(); }, noVoiceMs());
      setTimeout(done, STUCK_MS);
    } catch (e) { done(); }
  }
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (canSpeak()) speechSynthesis.cancel(); } });

  window.MP = window.MP || {};
  window.MP.voice = { say: say, stop: stop, spoken: spoken };
})();
