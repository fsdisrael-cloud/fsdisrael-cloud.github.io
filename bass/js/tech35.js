/* X-BASS 3.5 technique detector: reads the note window and tags every note with how it is played.
   n.tq = { k: "finger" | "slap" | "pop", lg: "slide" | "hammer" | "pull" | null, vib, strum, dur, from }
   Works on built-in grooves and on any loaded/analysed song (explicit tags win, then musical patterns). */
(function () {
  "use strict";
  const OPEN = [0, 5, 10, 15];   // E A D G in semitones above low E
  const pitch = (n) => OPEN[n.string | 0] + (n.fret | 0);
  const SLAP = /^(slap|slapped|thumb|t)$/i, POP = /^(pop|popped|pluck|p)$/i;
  function tag(n) {
    const v = String(n.tech || "");
    if (SLAP.test(v)) return "slap";
    if (POP.test(v)) return "pop";
    return null;
  }
  function classify(notes) {
    const L = notes.length;
    for (let i = 0; i < L; i++) notes[i].tq = { k: "finger", lg: null, vib: false, strum: false, dur: 0, from: null, src: null };
    for (let i = 0; i < L; i++) {
      const n = notes[i], q = n.tq;
      const ex = tag(n);
      if (ex) { q.k = ex; q.src = "tag"; }
      // next onset on a later time (chord partners share an onset)
      let nx = null;
      for (let j = i + 1; j < L; j++) if (notes[j].t - n.t > 0.045) { nx = notes[j]; break; }
      q.dur = n.d || (nx ? nx.t - n.t : 0.5);
      // strum / double-stop: another string sounding within 45 ms, or a collapsed tab chord
      for (let j = Math.max(0, i - 3); j < Math.min(L, i + 4); j++) {
        if (j !== i && notes[j].string !== n.string && Math.abs(notes[j].t - n.t) < 0.045) q.strum = true;
      }
      if ((n.poly | 0) > 1) q.strum = true;
      // octave pop: low E/A, then D/G exactly +12 within 340 ms
      for (let j = i + 1; j < L && notes[j].t - n.t <= 0.34; j++) {
        const m = notes[j];
        if (n.string <= 1 && m.string >= 2 && pitch(m) - pitch(n) === 12 && m.t > n.t) {
          if (!ex) { q.k = "slap"; q.src = "octave"; }
          if (!tag(m)) m._pop = true;
        }
      }
      if (n._pop && !ex) { q.k = "pop"; q.src = "octave"; }
      delete n._pop;
      // short percussive accents: thumb on E/A, snap on D/G
      if (!ex && q.k === "finger" && n.accent && (n.stac || q.dur < 0.16)) { q.k = n.string <= 1 ? "slap" : "pop"; q.src = "accent"; }
      // legato on the same string
      let pv = null;
      for (let j = i - 1; j >= 0; j--) if (n.t - notes[j].t > 0.045) { pv = notes[j]; break; }
      if (pv && pv.string === n.string) {
        const gap = n.t - pv.t, df = (n.fret | 0) - (pv.fret | 0), ad = Math.abs(df);
        const lt = String(n.tech || "").toLowerCase();
        if (lt === "slide" || (ad >= 3 && gap <= 0.45 && pv.fret > 0 && n.fret > 0)) q.lg = "slide";
        else if (lt === "hammer" || lt === "pull" || (ad >= 1 && ad <= 3 && gap < 0.2)) q.lg = df > 0 ? "hammer" : "pull";
        if (q.lg) q.from = { fret: pv.fret | 0, t: pv.t };
      }
      if ((n.fret | 0) > 0 && (q.dur > 0.42 || /vib|bend/i.test(String(n.tech || "")))) q.vib = true;
    }
    // slap passages stay slapped: an E/A note right next to a slap/pop is thumbed too
    for (let i = 0; i < L; i++) {
      const n = notes[i];
      if (n.tq.k !== "finger" || n.string > 1 || n.tq.strum) continue;
      const near = (m) => m && m.tq.k !== "finger" && m.tq.src !== "spread" && Math.abs(m.t - n.t) <= 0.36;
      if (near(notes[i - 1]) || near(notes[i + 1])) { n.tq.k = "slap"; n.tq.src = "spread"; }
    }
    return notes;
  }
  window.XBassTech35 = { classify: classify, pitch: pitch };
})();
