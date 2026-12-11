/* X-BASS 3.7 string geometry: 4 / 5 / 6-string basses. Index 0 is always the lowest string.
   Song tabs are written for E-A-D-G (0..3); on 5/6-string basses they shift +1 so E-A-D-G stay on the real E-A-D-G. */
(function () {
  "use strict";
  const SETS = {
    4: { names: ["E", "A", "D", "G"], midi: [28, 33, 38, 43], off: 0 },
    5: { names: ["B", "E", "A", "D", "G"], midi: [23, 28, 33, 38, 43], off: 1 },
    6: { names: ["B", "E", "A", "D", "G", "C"], midi: [23, 28, 33, 38, 43, 48], off: 1 }
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function n() { const p = window.XBassPrefs33; const v = p ? +p.strings : 4; return v === 5 || v === 6 ? v : 4; }
  function set() { return SETS[n()]; }
  // gauges (stage px) from low B .130 to high C .040 - thicker strings swing wider and slower
  const GAUGE = { B: 3.0, E: 2.6, A: 2.3, D: 2.0, G: 1.7, C: 1.45 };
  window.XBassStrings37 = {
    SETS: SETS, n: n, off: function () { return set().off; }, names: function () { return set().names.slice(); },
    midi: function () { return set().midi.slice(); }, pitch: function () { return set().midi.map(hz); },
    gauge: function () { return set().names.map((k) => GAUGE[k]); },
    map: function (s) { return (s | 0) + set().off; }   // 4-string tab index -> physical string index
  };
})();
