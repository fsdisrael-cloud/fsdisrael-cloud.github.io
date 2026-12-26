/* X-BASS 4.0 bass synth: zero-dependency, low-latency Web Audio electric bass (iOS Safari safe).
   Roundwound tone: custom harmonic wave (strong 2nd / 3rd) + sine sub body, resonant low-pass pluck envelope,
   pick/finger transient, slight pitch settle, mono per string, gentle amp-cabinet warmth + glue compressor.
   The AudioContext is created / resumed inside the first user gesture (required on iPhone). */
(function () {
  "use strict";
  let ac = null, out = null, wave = null, noiseBuf = null;
  const voices = {};
  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { try { ac = new AC({ latencyHint: "interactive" }); } catch (e) { ac = new AC(); } } catch (e) { ac = null; return null; }
    out = ac.createGain(); out.gain.value = 0.85;
    const low = ac.createBiquadFilter(); low.type = "lowshelf"; low.frequency.value = 110; low.gain.value = 4.5;
    const mid = ac.createBiquadFilter(); mid.type = "peaking"; mid.frequency.value = 650; mid.Q.value = 0.8; mid.gain.value = -2.5;
    const pres = ac.createBiquadFilter(); pres.type = "peaking"; pres.frequency.value = 1800; pres.Q.value = 1.1; pres.gain.value = 1.5;
    const cab = ac.createBiquadFilter(); cab.type = "lowpass"; cab.frequency.value = 4600; cab.Q.value = 0.5;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
    out.connect(low); low.connect(mid); mid.connect(pres); pres.connect(cab); cab.connect(comp); comp.connect(ac.destination);
    // roundwound harmonic recipe: fundamental + rich 2nd / 3rd, a soft upper series
    const H = [0, 1, 0.68, 0.5, 0.26, 0.2, 0.12, 0.09, 0.06, 0.045, 0.03, 0.02];
    const re = new Float32Array(H.length), im = new Float32Array(H);
    wave = ac.createPeriodicWave(re, im, { disableNormalization: false });
    noiseBuf = ac.createBuffer(1, Math.round(ac.sampleRate * 0.03), ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    return ac;
  }
  function unlock() {
    try {
    if (!ac && !build()) return false;
    if (ac && ac.state !== "running") { try { const p = ac.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    if (!unlock.done) { try { const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(0); unlock.done = true; } catch (e) {} }
    return true;
    } catch (e) { return false; }
  }
  /* bubble, not capture: the splash Continue handler runs first and is never blocked by audio startup */
  ["touchend", "pointerup", "keydown", "click"].forEach((ev) => window.addEventListener(ev, function () { unlock(); }, { passive: true }));
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function pluck(midi, o) {
    o = o || {};
    if (!ac) return false;
    if (ac.state !== "running") { try { ac.resume(); } catch (e) {} }
    const t0 = ac.currentTime + Math.max(0, o.when || 0) + 0.005, f = hz(midi), vel = Math.max(0.15, Math.min(1, o.vel == null ? 0.85 : o.vel));
    const key = o.string == null ? "x" : String(o.string);
    const old = voices[key];
    if (old) { try { old.g.gain.cancelScheduledValues(t0); old.g.gain.setTargetAtTime(0, t0, 0.012); old.stop(t0 + 0.08); } catch (e) {} }
    const lowK = Math.max(0, Math.min(1, (midi - 23) / 30));           // 0 = low B, 1 = high C
    const tau = 1.25 - 0.55 * lowK, dur = Math.max(0.12, Math.min(4, o.dur || 2.2));
    const g = ac.createGain(); g.gain.value = 0; g.connect(out);
    const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 2.2; lp.connect(g);
    const top = Math.min(7500, f * 22), floor = Math.max(180, f * 3.2);
    lp.frequency.setValueAtTime(top, t0); lp.frequency.exponentialRampToValueAtTime(floor * 1.8, t0 + 0.09); lp.frequency.exponentialRampToValueAtTime(floor, t0 + 0.6);
    const osc = ac.createOscillator(); osc.setPeriodicWave(wave); osc.frequency.value = f;
    osc.detune.setValueAtTime(14, t0); osc.detune.exponentialRampToValueAtTime(0.5, t0 + 0.05);
    const sub = ac.createOscillator(); sub.type = "sine"; sub.frequency.value = f;
    const sg = ac.createGain(); sg.gain.value = 0.42; sub.connect(sg); sg.connect(g);
    osc.connect(lp);
    const amp = 0.34 * vel;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(amp, t0 + 0.004);
    g.gain.setTargetAtTime(amp * 0.62, t0 + 0.004, 0.06); g.gain.setTargetAtTime(0.0001, t0 + 0.18, tau);
    g.gain.setTargetAtTime(0, t0 + dur, 0.05);
    // finger / string transient
    const nz = ac.createBufferSource(); nz.buffer = noiseBuf;
    const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1500 + 900 * lowK; bp.Q.value = 1.4;
    const ng = ac.createGain(); ng.gain.value = 0.16 * vel; nz.connect(bp); bp.connect(ng); ng.connect(out);
    const end = t0 + dur + 0.4;
    osc.start(t0); sub.start(t0); nz.start(t0); osc.stop(end); sub.stop(end);
    const v = { g: g, stop: function (at) { try { osc.stop(at); sub.stop(at); } catch (e) {} } };
    voices[key] = v;
    osc.onended = function () { if (voices[key] === v) delete voices[key]; try { g.disconnect(); } catch (e) {} };
    return true;
  }
  function envHit(g, t0, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  }
  function drum(kind, when) {
    if (!ac && !build()) return false;
    if (ac.state !== "running") { try { ac.resume(); } catch (e) {} }
    const t0 = ac.currentTime + Math.max(0, when || 0) + 0.002;
    if (kind === "kick") {
      const o = ac.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(128, t0); o.frequency.exponentialRampToValueAtTime(38, t0 + 0.14);
      const g = ac.createGain(); envHit(g, t0, 0.72, 0.004, 0.22);
      o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 0.24);
      return true;
    }
    const n = Math.max(1, Math.floor(ac.sampleRate * (kind === "hat" ? 0.045 : 0.12)));
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, kind === "hat" ? 2.4 : 1.6);
    const src = ac.createBufferSource(); src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = kind === "hat" ? "highpass" : "bandpass";
    bp.frequency.value = kind === "hat" ? 6500 : 1800;
    bp.Q.value = kind === "hat" ? 0.7 : 0.9;
    const g = ac.createGain();
    envHit(g, t0, kind === "hat" ? 0.16 : 0.38, 0.002, kind === "hat" ? 0.05 : 0.14);
    src.connect(bp); bp.connect(g); g.connect(out);
    src.start(t0); src.stop(t0 + (kind === "hat" ? 0.06 : 0.16));
    return true;
  }
  window.XBassSynth40 = { unlock: unlock, pluck: pluck, drum: drum, hz: hz, ready: function () { return !!ac && ac.state === "running"; }, ctx: function () { return ac; } };
})();
