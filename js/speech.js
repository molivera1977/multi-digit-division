/* What the voice is handed for a line on the screen: signs as words, □ as "blank", big numbers with commas, no emoji or arrows.
   Pure, so tools/ava_lines.js makes the Ava recordings from exactly these words. */
(function () {
  'use strict';
  function spoken(text) {
    return String(text).replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/−/g, ' minus ').replace(/\+/g, ' plus ').replace(/=/g, ' equals ').replace(/□/g, ' blank ')
      .replace(/[←→📌🔒✓✏️🧩🟦🎉👍🤝💪⏳▶️🔄📋🏁]/gu, ' ').replace(/\bMr\. O\b/g, 'Mister O').replace(/ · /g, ', ')
      .replace(/\b\d{4,}\b/g, function (n) { return Number(n).toLocaleString('en-US'); })   // "Type 6048." is said "six thousand forty-eight"
      .replace(/\s+/g, ' ').replace(/\s+([.?!,:])/g, '$1').trim();
  }
  /* Cut a line into sentences the way ava-voice.js does (after . ! ? and a space) */
  var CUT = /[.!?]["”’)]?\s+/g;
  function sentences(t) {
    var out = [], from = 0, m;
    CUT.lastIndex = 0;
    while ((m = CUT.exec(t))) { out.push(t.slice(from, m.index + m[0].length).trim()); from = m.index + m[0].length; }
    if (t.slice(from).trim()) out.push(t.slice(from).trim());
    return out;
  }
  function canon(t) { t = String(t).trim(); return /[.!?:,]["”’]?$/.test(t) ? t : t + '.'; }
  var api = { spoken: spoken, sentences: sentences, canon: canon };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { window.MP = window.MP || {}; window.MP.speech = api; }
})();
