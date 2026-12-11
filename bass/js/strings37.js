/* X-BASS 3.8 string geometry (3.7 + per-song Auto count): 4 / 5 / 6-string basses. Index 0 is always the lowest string.
   Song tabs are written for E-A-D-G (0..3); on 5/6-string basses they shift +1 so E-A-D-G stay on the real E-A-D-G. */
(function () {
  "use strict";
  const SETS = {
    4: { names: ["E", "A", "D", "G"], midi: [28, 33, 38, 43], off: 0 },
    5: { names: ["B", "E", "A", "D", "G"], midi: [23, 28, 33, 38, 43], off: 1 },
    6: { names: ["B", "E", "A", "D", "G", "C"], midi: [23, 28, 33, 38, 43, 48], off: 1 }
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  /* 3.8 Auto: each song carries (or is measured for) the string count it was originally played on; Auto follows the
     loaded song unless the player locked 4 / 5 / 6 (prefs.strAuto === false). No song loaded -> the last manual pick. */
  let songN = 0;
  function manual() { const p = window.XBassPrefs33; const v = p ? +p.strings : 4; return v === 5 || v === 6 ? v : 4; }
  function auto() { const p = window.XBassPrefs33; return !p || p.strAuto !== false; }
  function n() { return auto() && songN ? songN : manual(); }
  const OPEN4 = [28, 33, 38, 43];
  // range check: anything under E1 (MIDI 28) needs a low B (5-string); anything above the G string's 21st fret
  // (MIDI 64, E4) lives in the high-C string range (6-string)
  function detectSongStringCount(notes) {
    let lo = 999, hi = -1;
    (notes || []).forEach((q) => {
      if (!q || q.rest) return;
      const m = q.midi != null ? +q.midi : OPEN4[Math.max(0, Math.min(3, q.string | 0))] + (q.fret | 0);
      if (!isFinite(m)) return; if (m < lo) lo = m; if (m > hi) hi = m;
    });
    if (hi < 0) return 4;
    return hi > 64 ? 6 : lo < 28 ? 5 : 4;
  }
  function set() { return SETS[n()]; }
  // gauges (stage px) from low B .130 to high C .040 - thicker strings swing wider and slower
  const GAUGE = { B: 3.0, E: 2.6, A: 2.3, D: 2.0, G: 1.7, C: 1.45 };
  window.XBassStrings37 = {
    SETS: SETS, n: n, manual: manual, auto: auto, detect: detectSongStringCount, songCount: function () { return songN; },
    setSong: function (c) { c = +c; songN = c === 4 || c === 5 || c === 6 ? c : 0; return n(); },
    label: function () { return n() + (auto() && songN ? " (Auto)" : auto() ? " (Auto)" : ""); }, off: function () { return set().off; }, names: function () { return set().names.slice(); },
    midi: function () { return set().midi.slice(); }, pitch: function () { return set().midi.map(hz); },
    gauge: function () { return set().names.map((k) => GAUGE[k]); },
    map: function (s) { return (s | 0) + set().off; }   // 4-string tab index -> physical string index
  };
})();
