/* X-BASS 5.1.2 studio bass + drum kit.
   Distinct FINGER / PICK / SLAP amp profiles, fret-slide noise, tube warmth, cabinet + glue.
   Kit: punchy kick, snare with body + wires, closed hat with metallic partials.
   iPhone: playback audio session + silent media unlock so the Ring/Silent switch cannot mute Web Audio.
   Settings amp tone presets + bass master gain. */
(function () {
  "use strict";
  let ac = null, out = null, bassBus = null, drumBus = null;
  let waveFinger = null, wavePick = null, waveSlap = null;
  let noiseBuf = null, tube = null, tubeGain = null;
  let eqHp = null, eqLow = null, eqPunch = null, eqBody = null, eqWarm = null, eqMid = null, eqPres = null, eqCab = null;
  let silentEl = null, silentArmed = false;
  let bassVol = 1, toneName = "vintage";
  const MASTER = 1.18;
  const TONES = {
    vintage: { hp: 58, lowF: 92, lowG: 5.2, punchF: 168, punchG: 7.4, bodyF: 260, bodyG: 6.2, warmF: 410, warmG: 3.6, midF: 740, midG: -0.6, presF: 1780, presG: 3.2, cab: 5200, drive: 1.62, mix: 0.94, tube: 0.88 },
    slap: { hp: 78, lowF: 118, lowG: 1.5, punchF: 158, punchG: 2.8, bodyF: 310, bodyG: -2.8, warmF: 490, warmG: -3.8, midF: 790, midG: -5.4, presF: 2280, presG: 7.1, cab: 7400, drive: 1.22, mix: 0.76, tube: 0.94 },
    rock: { hp: 70, lowF: 128, lowG: 2.3, punchF: 188, punchG: 5.0, bodyF: 340, bodyG: 2.4, warmF: 540, warmG: 1.6, midF: 980, midG: 4.8, presF: 1760, presG: 3.6, cab: 5300, drive: 2.38, mix: 0.96, tube: 0.80 }
  };
  const voices = {};

  /* 1-sample silent WAV. Playing it from a user gesture flips iOS onto the media playback channel. */
  const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQEAAAAA";

  function setPlaybackSession() {
    try {
      if ("audioSession" in navigator) {
        try { navigator.audioSession.type = "playback"; } catch (e) {}
      }
    } catch (e) {}
  }

  function ensureSilentEl() {
    if (silentEl) return silentEl;
    try {
      silentEl = document.createElement("audio");
      silentEl.setAttribute("playsinline", "");
      silentEl.setAttribute("webkit-playsinline", "");
      silentEl.playsInline = true;
      silentEl.preload = "auto";
      silentEl.src = SILENT_WAV;
      silentEl.volume = 0.01;
      silentEl.setAttribute("aria-hidden", "true");
      silentEl.style.cssText = "position:absolute;width:1px;height:1px;opacity:0;pointer-events:none";
      (document.body || document.documentElement).appendChild(silentEl);
    } catch (e) { silentEl = null; }
    return silentEl;
  }

  function playSilentMedia() {
    const el = ensureSilentEl();
    if (!el) return;
    try {
      el.currentTime = 0;
      const p = el.play();
      if (p && p.catch) p.catch(function () {});
      silentArmed = true;
    } catch (e) {}
  }

  function resumeCtx(ctx) {
    if (!ctx) return;
    try {
      if (ctx.state === "suspended" || ctx.state === "interrupted") {
        const p = ctx.resume();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }

  function pingSilent(ctx) {
    if (!ctx) return;
    try {
      const b = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
      const s = ctx.createBufferSource();
      const g = ctx.createGain();
      g.gain.value = 0;
      s.buffer = b;
      s.connect(g);
      g.connect(ctx.destination);
      s.start(0);
    } catch (e) {}
  }

  function fillTube(shaper, drive, mix) {
    const n = 2048, curve = new Float32Array(n);
    const d = drive == null ? 1.55 : drive;
    const m = mix == null ? 0.92 : mix;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      const warm = Math.tanh(x * d);
      curve[i] = warm * m + x * (1 - m);
    }
    shaper.curve = curve;
    shaper.oversample = "2x";
  }

  function makeTube(ctx) {
    const shaper = ctx.createWaveShaper();
    fillTube(shaper, 1.55, 0.92);
    return shaper;
  }

  function applyTone() {
    const t = TONES[toneName] || TONES.vintage;
    if (eqHp) { eqHp.frequency.value = t.hp; }
    if (eqLow) { eqLow.frequency.value = t.lowF; eqLow.gain.value = t.lowG; }
    if (eqPunch) { eqPunch.frequency.value = t.punchF; eqPunch.gain.value = t.punchG; }
    if (eqBody) { eqBody.frequency.value = t.bodyF; eqBody.gain.value = t.bodyG; }
    if (eqWarm) { eqWarm.frequency.value = t.warmF; eqWarm.gain.value = t.warmG; }
    if (eqMid) { eqMid.frequency.value = t.midF; eqMid.gain.value = t.midG; }
    if (eqPres) { eqPres.frequency.value = t.presF; eqPres.gain.value = t.presG; }
    if (eqCab) { eqCab.frequency.value = t.cab; }
    if (tube) fillTube(tube, t.drive, t.mix);
    if (tubeGain) tubeGain.gain.value = t.tube;
  }

  function applyBassVol() {
    if (out) out.gain.value = MASTER * Math.max(0, Math.min(1, bassVol));
  }

  function setTone(name) {
    toneName = TONES[name] ? name : "vintage";
    if (!ac) return toneName;
    applyTone();
    return toneName;
  }

  function setBassVolume(v) {
    bassVol = Math.max(0, Math.min(1, +v || 0));
    applyBassVol();
    return bassVol;
  }

  function harmonicWave(ctx, H) {
    const re = new Float32Array(H.length), im = new Float32Array(H);
    return ctx.createPeriodicWave(re, im, { disableNormalization: false });
  }

  function build() {
    setPlaybackSession();
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { try { ac = new AC({ latencyHint: "interactive" }); } catch (e) { ac = new AC(); } } catch (e) { ac = null; return null; }

    out = ac.createGain(); out.gain.value = MASTER;
    bassBus = ac.createGain(); bassBus.gain.value = 1.12;
    drumBus = ac.createGain(); drumBus.gain.value = 1.05;

    /* Phone speakers cannot reproduce sub-50 Hz rumble. Keep the punch in the 110–450 Hz low-mids. */
    eqHp = ac.createBiquadFilter(); eqHp.type = "highpass"; eqHp.frequency.value = 72; eqHp.Q.value = 0.7;
    eqLow = ac.createBiquadFilter(); eqLow.type = "lowshelf"; eqLow.frequency.value = 140; eqLow.gain.value = 3.4;
    eqPunch = ac.createBiquadFilter(); eqPunch.type = "peaking"; eqPunch.frequency.value = 185; eqPunch.Q.value = 0.78; eqPunch.gain.value = 6.4;
    eqBody = ac.createBiquadFilter(); eqBody.type = "peaking"; eqBody.frequency.value = 280; eqBody.Q.value = 0.82; eqBody.gain.value = 5.1;
    eqWarm = ac.createBiquadFilter(); eqWarm.type = "peaking"; eqWarm.frequency.value = 420; eqWarm.Q.value = 0.9; eqWarm.gain.value = 3.2;
    eqMid = ac.createBiquadFilter(); eqMid.type = "peaking"; eqMid.frequency.value = 720; eqMid.Q.value = 0.9; eqMid.gain.value = -1.2;
    eqPres = ac.createBiquadFilter(); eqPres.type = "peaking"; eqPres.frequency.value = 1650; eqPres.Q.value = 1.05; eqPres.gain.value = 2.4;
    eqCab = ac.createBiquadFilter(); eqCab.type = "lowpass"; eqCab.frequency.value = 4600; eqCab.Q.value = 0.62;
    tube = makeTube(ac);
    tubeGain = ac.createGain(); tubeGain.gain.value = 0.86;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3.2; comp.attack.value = 0.003; comp.release.value = 0.16;

    bassBus.connect(eqHp); eqHp.connect(eqLow); eqLow.connect(eqPunch); eqPunch.connect(eqBody); eqBody.connect(eqWarm); eqWarm.connect(eqMid); eqMid.connect(eqPres); eqPres.connect(tube);
    tube.connect(tubeGain); tubeGain.connect(eqCab); eqCab.connect(comp);
    drumBus.connect(comp);
    comp.connect(out); out.connect(ac.destination);
    applyTone();
    applyBassVol();

    waveFinger = harmonicWave(ac, [0, 1, 0.62, 0.22, 0.08, 0.035, 0.016, 0.008, 0.004, 0.002, 0.001]);
    wavePick = harmonicWave(ac, [0, 1, 0.92, 0.78, 0.64, 0.52, 0.42, 0.33, 0.26, 0.20, 0.15, 0.11, 0.08, 0.05]);
    waveSlap = harmonicWave(ac, [0, 1, 0.84, 0.70, 0.58, 0.48, 0.40, 0.33, 0.27, 0.22, 0.17, 0.13, 0.09, 0.06, 0.04]);

    noiseBuf = ac.createBuffer(1, Math.round(ac.sampleRate * 0.08), ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.7);
    return ac;
  }

  function unlock() {
    try {
      setPlaybackSession();
      playSilentMedia();
      if (!ac && !build()) return false;
      resumeCtx(ac);
      pingSilent(ac);
      unlock.done = true;
      return true;
    } catch (e) { return false; }
  }
  ["pointerdown", "touchstart", "touchend", "pointerup", "keydown", "click"].forEach((ev) => window.addEventListener(ev, function () { unlock(); }, { passive: true, capture: true }));
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") { setPlaybackSession(); resumeCtx(ac); }
  });
  window.addEventListener("pageshow", function () { setPlaybackSession(); resumeCtx(ac); });

  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function techOf(o) {
    const t = String((o && o.tech) || "finger").toLowerCase();
    if (t === "pick" || t === "picked") return "pick";
    if (t === "slap" || t === "pop" || t === "thumb") return t === "pop" ? "pop" : "slap";
    return "finger";
  }

  function pluck(midi, o) {
    o = o || {};
    if (!ac) return false;
    setPlaybackSession();
    if (ac.state !== "running") resumeCtx(ac);
    const tech = techOf(o);
    const t0 = ac.currentTime + Math.max(0, o.when || 0) + 0.004;
    const f = hz(midi), vel = Math.max(0.15, Math.min(1, o.vel == null ? 0.85 : o.vel));
    const key = o.string == null ? "x" : String(o.string);
    const old = voices[key];
    if (old) { try { old.g.gain.cancelScheduledValues(t0); old.g.gain.setTargetAtTime(0, t0, 0.01); old.stop(t0 + 0.07); } catch (e) {} }

    const lowK = Math.max(0, Math.min(1, (midi - 23) / 30));
    const tau = (tech === "slap" || tech === "pop" ? 0.48 : tech === "pick" ? 0.78 : 1.62) - 0.38 * lowK;
    const dur = Math.max(0.1, Math.min(4, o.dur || 2.2));

    const g = ac.createGain(); g.gain.value = 0; g.connect(bassBus);
    const lp = ac.createBiquadFilter(); lp.type = "lowpass";
    lp.Q.value = tech === "slap" ? 6.4 : tech === "pick" ? 4.6 : 1.6;
    lp.connect(g);

    const top = Math.min(tech === "pick" ? 11200 : tech === "slap" || tech === "pop" ? 10400 : 5600, f * (tech === "finger" ? 16 : 36));
    const floor = Math.max(90, f * (tech === "finger" ? 1.35 : 4.2));
    lp.frequency.setValueAtTime(top, t0);
    lp.frequency.exponentialRampToValueAtTime(floor * (tech === "slap" ? 3.2 : tech === "pick" ? 2.6 : 1.35), t0 + (tech === "pick" ? 0.022 : tech === "finger" ? 0.14 : 0.036));
    lp.frequency.exponentialRampToValueAtTime(floor, t0 + (tech === "slap" ? 0.22 : tech === "pick" ? 0.34 : 0.92));

    const osc = ac.createOscillator();
    osc.setPeriodicWave(tech === "pick" ? wavePick : (tech === "slap" || tech === "pop") ? waveSlap : waveFinger);
    osc.frequency.value = f;
    osc.detune.setValueAtTime(tech === "slap" ? 36 : tech === "pick" ? 22 : 5, t0);
    osc.detune.exponentialRampToValueAtTime(0.4, t0 + 0.045);

    const sub = ac.createOscillator(); sub.type = "sine"; sub.frequency.value = f;
    const sg = ac.createGain(); sg.gain.value = tech === "finger" ? 0.96 : tech === "pick" ? 0.22 : 0.34;
    sub.connect(sg); sg.connect(g);
    osc.connect(lp);

    if (tech === "finger") {
      const thump = ac.createOscillator(); thump.type = "sine";
      thump.frequency.setValueAtTime(Math.max(118, f * 0.92), t0);
      thump.frequency.exponentialRampToValueAtTime(Math.max(110, f * 0.72), t0 + 0.09);
      const tg = ac.createGain();
      tg.gain.setValueAtTime(0.0001, t0);
      tg.gain.exponentialRampToValueAtTime(0.28 * vel, t0 + 0.012);
      tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.20);
      thump.connect(tg); tg.connect(bassBus);
      thump.start(t0); thump.stop(t0 + 0.18);
    }

    if (tech === "pick") {
      const growl = ac.createBiquadFilter(); growl.type = "peaking";
      growl.frequency.value = 1280; growl.Q.value = 1.35; growl.gain.value = 7.2;
      osc.disconnect(); osc.connect(growl); growl.connect(lp);
    }

    const amp = (tech === "slap" ? 0.62 : tech === "pick" ? 0.54 : 0.50) * vel;
    const atk = tech === "slap" || tech === "pop" ? 0.0008 : tech === "pick" ? 0.0011 : 0.0016;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + atk);
    g.gain.setTargetAtTime(amp * (tech === "slap" ? 0.42 : tech === "pick" ? 0.52 : 0.7), t0 + atk, tech === "slap" ? 0.028 : tech === "pick" ? 0.04 : 0.07);
    g.gain.setTargetAtTime(0.0001, t0 + 0.16, tau);
    g.gain.setTargetAtTime(0, t0 + dur, 0.045);

    const nz = ac.createBufferSource(); nz.buffer = noiseBuf;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = tech === "pick" ? 4600 + 1800 * lowK : tech === "slap" || tech === "pop" ? 2400 + 1200 * lowK : 1680 + 720 * lowK;
    bp.Q.value = tech === "slap" ? 0.55 : tech === "pick" ? 2.4 : 1.35;
    const ng = ac.createGain();
    const nPeak = (tech === "slap" || tech === "pop" ? 0.46 : tech === "pick" ? 0.38 : 0.28) * vel;
    ng.gain.setValueAtTime(nPeak, t0);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + (tech === "slap" ? 0.046 : tech === "pick" ? 0.016 : 0.028));
    nz.connect(bp); bp.connect(ng); ng.connect(bassBus);

    if (tech === "slap" || tech === "pop") {
      const thump = ac.createOscillator(); thump.type = "sine";
      thump.frequency.setValueAtTime(tech === "pop" ? 280 : 148, t0);
      thump.frequency.exponentialRampToValueAtTime(tech === "pop" ? 132 : 112, t0 + 0.058);
      const tg = ac.createGain();
      tg.gain.setValueAtTime(0.0001, t0);
      tg.gain.exponentialRampToValueAtTime((tech === "pop" ? 0.22 : 0.38) * vel, t0 + 0.002);
      tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.092);
      thump.connect(tg); tg.connect(bassBus);
      thump.start(t0); thump.stop(t0 + 0.1);

      [2480, 3720, 4960].forEach((freq, i) => {
        const m = ac.createOscillator(); m.type = "triangle"; m.frequency.value = freq * (tech === "pop" ? 1.12 : 1);
        const mg = ac.createGain();
        mg.gain.setValueAtTime(0.0001, t0);
        mg.gain.exponentialRampToValueAtTime((0.072 / (i + 1)) * vel, t0 + 0.0015);
        mg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.078);
        m.connect(mg); mg.connect(bassBus);
        m.start(t0); m.stop(t0 + 0.08);
      });
    }

    const end = t0 + dur + 0.4;
    osc.start(t0); sub.start(t0); nz.start(t0); osc.stop(end); sub.stop(end);
    const v = { g: g, stop: function (at) { try { osc.stop(at); sub.stop(at); } catch (e) {} } };
    voices[key] = v;
    osc.onended = function () { if (voices[key] === v) delete voices[key]; try { g.disconnect(); } catch (e) {} };
    return true;
  }

  function slide(fromMidi, toMidi, o) {
    o = o || {};
    if (!ac) return false;
    setPlaybackSession();
    if (ac.state !== "running") resumeCtx(ac);
    const t0 = ac.currentTime + Math.max(0, o.when || 0) + 0.002;
    const vel = Math.max(0.12, Math.min(1, o.vel == null ? 0.42 : o.vel));
    const f0 = hz(fromMidi || 28), f1 = hz(toMidi || fromMidi || 28);
    const span = Math.max(0.04, Math.min(0.22, o.dur || 0.11));

    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = "bandpass";
    bp.frequency.setValueAtTime(Math.max(420, f0 * 9), t0);
    bp.frequency.exponentialRampToValueAtTime(Math.max(420, f1 * 9), t0 + span);
    bp.Q.value = 2.4;
    const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 380;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.085 * vel, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + span + 0.04);
    src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(bassBus);
    src.start(t0); src.stop(t0 + span + 0.05);

    const scrape = ac.createOscillator(); scrape.type = "sawtooth";
    scrape.frequency.setValueAtTime(Math.max(70, f0 * 2.02), t0);
    scrape.frequency.exponentialRampToValueAtTime(Math.max(70, f1 * 2.02), t0 + span);
    const sg = ac.createGain();
    sg.gain.setValueAtTime(0.0001, t0);
    sg.gain.exponentialRampToValueAtTime(0.018 * vel, t0 + 0.01);
    sg.gain.exponentialRampToValueAtTime(0.0001, t0 + span);
    const slp = ac.createBiquadFilter(); slp.type = "bandpass"; slp.frequency.value = 1800; slp.Q.value = 1.4;
    scrape.connect(slp); slp.connect(sg); sg.connect(bassBus);
    scrape.start(t0); scrape.stop(t0 + span + 0.02);
    return true;
  }

  function envHit(g, t0, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  }

  function noiseBurst(seconds, decayPow) {
    const n = Math.max(1, Math.floor(ac.sampleRate * seconds));
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decayPow);
    const src = ac.createBufferSource(); src.buffer = buf;
    return src;
  }

  function drum(kind, when) {
    if (!ac && !build()) return false;
    setPlaybackSession();
    if (ac.state !== "running") resumeCtx(ac);
    const t0 = ac.currentTime + Math.max(0, when || 0) + 0.002;

    if (kind === "kick") {
      const o = ac.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(168, t0);
      o.frequency.exponentialRampToValueAtTime(92, t0 + 0.09);
      o.frequency.exponentialRampToValueAtTime(68, t0 + 0.22);
      const g = ac.createGain(); envHit(g, t0, 1.05, 0.003, 0.28);
      o.connect(g); g.connect(drumBus); o.start(t0); o.stop(t0 + 0.3);

      const body = ac.createOscillator(); body.type = "triangle";
      body.frequency.setValueAtTime(196, t0);
      body.frequency.exponentialRampToValueAtTime(128, t0 + 0.12);
      const bg = ac.createGain(); envHit(bg, t0, 0.42, 0.004, 0.18);
      body.connect(bg); bg.connect(drumBus); body.start(t0); body.stop(t0 + 0.2);

      const click = noiseBurst(0.018, 3.2);
      const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1800;
      const cg = ac.createGain(); envHit(cg, t0, 0.22, 0.001, 0.02);
      click.connect(hp); hp.connect(cg); cg.connect(drumBus);
      click.start(t0); click.stop(t0 + 0.02);
      return true;
    }

    if (kind === "snare") {
      const tone = ac.createOscillator(); tone.type = "triangle";
      tone.frequency.setValueAtTime(196, t0);
      tone.frequency.exponentialRampToValueAtTime(148, t0 + 0.08);
      const tg = ac.createGain(); envHit(tg, t0, 0.28, 0.002, 0.12);
      tone.connect(tg); tg.connect(drumBus); tone.start(t0); tone.stop(t0 + 0.14);

      const wires = noiseBurst(0.16, 1.35);
      const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1850; bp.Q.value = 0.75;
      const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900;
      const ng = ac.createGain(); envHit(ng, t0, 0.42, 0.0015, 0.16);
      wires.connect(bp); bp.connect(hp); hp.connect(ng); ng.connect(drumBus);
      wires.start(t0); wires.stop(t0 + 0.17);
      return true;
    }

    const hat = noiseBurst(0.055, 2.6);
    const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 7200; hp.Q.value = 0.7;
    const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 9800; bp.Q.value = 1.1;
    const hg = ac.createGain(); envHit(hg, t0, 0.18, 0.001, 0.048);
    hat.connect(hp); hp.connect(bp); bp.connect(hg); hg.connect(drumBus);
    hat.start(t0); hat.stop(t0 + 0.06);

    [6200, 8450, 11200].forEach((freq, i) => {
      const m = ac.createOscillator(); m.type = "square"; m.frequency.value = freq;
      const mg = ac.createGain(); envHit(mg, t0, 0.018 / (i + 1), 0.001, 0.03);
      m.connect(mg); mg.connect(drumBus); m.start(t0); m.stop(t0 + 0.035);
    });
    return true;
  }

  function clickDrum(when, accent) {
    if (!ac && !build()) return false;
    setPlaybackSession();
    if (ac.state !== "running") resumeCtx(ac);
    const t0 = ac.currentTime + Math.max(0, when || 0) + 0.002;
    const o = ac.createOscillator(); o.type = "triangle";
    o.frequency.value = accent ? 1680 : 1120;
    const g = ac.createGain(); envHit(g, t0, accent ? 0.34 : 0.22, 0.002, 0.055);
    o.connect(g); g.connect(drumBus); o.start(t0); o.stop(t0 + 0.06);
    const nse = noiseBurst(0.02, 2.4);
    const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = accent ? 2400 : 1750; bp.Q.value = 1.4;
    const ng = ac.createGain(); envHit(ng, t0, accent ? 0.16 : 0.1, 0.001, 0.03);
    nse.connect(bp); bp.connect(ng); ng.connect(drumBus);
    nse.start(t0); nse.stop(t0 + 0.032);
    return true;
  }

  window.XBassSynth40 = {
    unlock: unlock, pluck: pluck, slide: slide, drum: drum, click: clickDrum, hz: hz,
    ready: function () { return !!ac && ac.state === "running"; },
    ctx: function () { return ac; },
    session: function () { try { return navigator.audioSession ? navigator.audioSession.type : null; } catch (e) { return null; } },
    silentArmed: function () { return !!silentArmed; },
    master: function () { return out; },
    setTone: setTone,
    tone: function () { return toneName; },
    setBassVolume: setBassVolume,
    bassVolume: function () { return bassVol; }
  };
  window.XBassAudioUnlock = {
    session: setPlaybackSession,
    unlock: unlock,
    resume: resumeCtx
  };
})();
