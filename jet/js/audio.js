// Ubu audio: looped music files (pre-rendered offline by tools/make_music.py, one style
// per scene/weather) + procedural WebAudio sound effects. Separate music / SFX toggles.
const TRACK_FOR = {
  menu: "m15/menu", day: "day", dawn: "dawn", dusk: "dusk", night: "night",
  rain: "rain", fog: "fog", snow: "snow", storm: "storm",
};
export function trackFor(time, weather) {
  if (weather === "rain" || weather === "fog" || weather === "snow" || weather === "storm") return weather;
  return time;
}

// build 15: original offline-rendered melodic techno / trance tracks (tools/make_techno15.py), one random per game
const GAME_TRACKS = ["afterburn", "vector", "redline", "skyline", "nightfall", "zenith"];

export function createAudio() {
  let ctx = null, master, musicGain, musicLP = null, sfxGain, noiseBuf = null, rwrN = null, intensity = 0;
  let musicOn = true, sfxOn = true, titleMix = false;
  // V 2.03: iOS Safari defaults Web Audio to the ambient channel, which the Ring/Silent switch mutes.
  // Force the playback session BEFORE any AudioContext is created or resumed, and re-assert on every gesture.
  function assertPlayback() {
    if ("audioSession" in navigator) {
      try { navigator.audioSession.type = "playback"; } catch (e) { /* ignore */ }
    }
  }
  assertPlayback();
  try {
    const s = JSON.parse(localStorage.getItem("jet-audio") || "{}");
    if (typeof s.music === "boolean") musicOn = s.music;
    if (typeof s.sfx === "boolean") sfxOn = s.sfx;
  } catch { /* ignore */ }
  const save = () => { try { localStorage.setItem("jet-audio", JSON.stringify({ music: musicOn, sfx: sfxOn })); } catch { /* ignore */ } };
  const buffers = new Map();
  const loading = new Map();
  let current = null; // { name, src, gain }
  let wanted = null;
  let engine = null;
  let lastGun = 0;
  // iOS robustness: cap simultaneous one-shot voices, remember whether the app wants sound running
  let active = 0, sessionSet = false, wantRunning = false, lastEngineT = 0;
  // build 15: while the app is in the background / exited, ALL audio is held (context suspended); only release() lets it run again
  let held = false, techFile = null;
  const pickTrack = () => {
    let last = null; try { last = sessionStorage.getItem("jet-last-track"); } catch { /* ignore */ }
    const pool = GAME_TRACKS.filter((n) => n !== last);
    const n = pool[Math.floor(Math.random() * pool.length)];
    try { sessionStorage.setItem("jet-last-track", n); } catch { /* ignore */ }
    return n;
  };
  const MAX_VOICES = 12;

  function ensure() {
    if (ctx && ctx.state !== "closed") return ctx;
    if (ctx && ctx.state === "closed") { ctx = null; current = null; engine = null; }
    assertPlayback();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch { ctx = null; return null; }
    try {
      ctx.onstatechange = () => {
        if (!ctx) return;
        if (held && ctx.state === "running") { try { ctx.suspend(); } catch { /* ignore */ } return; }
        if (ctx.state !== "running" && wantRunning && !document.hidden && !held) kick();
      };
      master = ctx.createGain(); master.gain.value = 0.96; master.connect(ctx.destination);
      const comp = ctx.createDynamicsCompressor();
      // iPhone speakers: keep punch without clipping; lift the quiet combat bed.
      comp.threshold.value = -16; try { comp.knee.value = 8; } catch { /* ignore */ } comp.ratio.value = 3.2; comp.attack.value = 0.004; comp.release.value = 0.18; comp.connect(master);
      rwrN = null; intensity = 0;
      musicLP = ctx.createBiquadFilter(); musicLP.type = "lowpass"; musicLP.frequency.value = 2600; musicLP.Q.value = 0.7; musicLP.connect(master);   // b24: music opens up in fights
      musicGain = ctx.createGain(); musicGain.gain.value = musicOn ? 0.55 : 0; musicGain.connect(musicLP);
      sfxGain = ctx.createGain(); sfxGain.gain.value = sfxOn ? 1.08 : 0; sfxGain.connect(comp);
      noiseBuf = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * 2), ctx.sampleRate || 22050);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch {
      try { ctx.close(); } catch { /* ignore */ }
      ctx = null;
      return null;
    }
    return ctx;
  }

  /** Try to get the context running again (works without a gesture after an iOS interruption ends). */
  function kick() {
    assertPlayback();
    if (!ctx || held) return;
    if (ctx.state === "closed") { ensure(); tech = null; if (wanted) playTrack(wanted, { ...(wantedOpts || {}), again: true }); return; }
    if (ctx.state !== "running") { try { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); } catch { /* ignore */ } }
  }
  function gestureUnlock() {
    assertPlayback();
    keepAlive(true);
    if (!ctx) ensure();
    kick();
  }
  // resume synchronously on every touch / click / visibility change + a light watchdog while the page is visible
  for (const ev of ["touchstart", "touchend", "pointerdown", "click", "keydown"]) window.addEventListener(ev, gestureUnlock, { capture: true, passive: true });
  // leaving the app (home button, app switch, lock, tab change, window blur, page exit): silence everything NOW
  // iOS: a silent looping <audio> element switches the page to the "playback" audio category (ringer switch no longer mutes WebAudio)
  let keep = null;
  const SILENT = "data:audio/wav;base64,UklGRmQfAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YUAfAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
  function keepAlive(on) {
    try {
      if (on) {
        if (!keep) {
          keep = new Audio(SILENT);
          keep.loop = true;
          keep.setAttribute("playsinline", "");
          keep.setAttribute("webkit-playsinline", "");
          keep.playsInline = true;
          keep.volume = 0.01;
        }
        keep.muted = false; const r = keep.play(); if (r && r.catch) r.catch(() => {});
      } else if (keep) { keep.pause(); keep.muted = true; }
    } catch { /* ignore */ }
  }
  function hold() {
    held = true;
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    rwrN = null;
    keepAlive(false);
    for (const el of document.querySelectorAll("audio,video")) { try { el.pause(); el.muted = true; } catch { /* ignore */ } }
    if (!ctx) return;
    const c = ctx;
    try { master.gain.cancelScheduledValues(0); master.gain.setValueAtTime(0, c.currentTime); } catch { /* ignore */ }
    if (tech) { try { clearInterval(tech.timer); } catch { /* ignore */ } tech = null; }
    if (engine) { try { engine.o.stop(); engine.n.stop(); engine.o2 && engine.o2.stop(); engine.wh && engine.wh.stop(); engine.wh2 && engine.wh2.stop(); engine.w && engine.w.stop(); engine.tw && engine.tw.stop(); engine.b && engine.b.stop(); engine.lfo && engine.lfo.stop(); engine.cr && engine.cr.stop(); engine.ab && engine.ab.n.stop(); } catch { /* ignore */ } engine = null; }
    if (current) { try { current.src.stop(); } catch { /* ignore */ } current = null; }
    // suspend first (instant), then close the context for good; a fresh one is built on CONT / NEW (inside the tap)
    try { const r = c.suspend(); if (r && r.then) r.then(() => { try { return c.close(); } catch { /* ignore */ } }).catch(() => {}); } catch { /* ignore */ }
  }
  function release() {
    if (!held) return;
    held = false;
    for (const el of document.querySelectorAll("audio,video")) { try { el.muted = false; } catch { /* ignore */ } }
    if (!ctx) return;
    if (ctx.state === "closed" || ctx.state === "suspended") { if (ctx.state === "closed") { ensure(); if (wanted) playTrack(wanted, { ...(wantedOpts || {}), again: true }); } }
    else { try { master.gain.cancelScheduledValues(0); master.gain.setValueAtTime(0.96, ctx.currentTime); } catch { /* ignore */ } }
    kick();
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) hold(); });
  document.addEventListener("webkitvisibilitychange", () => { if (document.hidden || document.webkitHidden) hold(); });
  window.addEventListener("pagehide", hold);
  window.addEventListener("freeze", hold);
  window.addEventListener("blur", hold);
  setInterval(() => {
    if (!ctx || held || document.hidden || !wantRunning) return;
    if (ctx.state !== "running") kick();
    // music source died (iOS can drop sources after an interruption): restart it
    if (wanted && !tech && ctx.state === "running" && (!current || current.dead)) { current = null; playTrack(wanted, { ...(wantedOpts || {}), again: true }); }
  }, 1000);

  async function load(name) {
    if (buffers.has(name)) return buffers.get(name);
    if (loading.has(name)) return loading.get(name);
    const p = (async () => {
      const res = await fetch(`audio/${name}.mp3`);
      const ab = await res.arrayBuffer();
      const buf = await new Promise((ok, bad) => ctx.decodeAudioData(ab, ok, bad));
      buffers.set(name, buf);
      return buf;
    })();
    loading.set(name, p);
    try { return await p; } finally { loading.delete(name); }
  }

  // ---------- procedural techno: a new random fast track every run ----------
  let tech = null, wantedOpts = null;
  function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function stopTechno() {
    if (!tech) return;
    const t = tech; tech = null;
    clearInterval(t.timer);
    try { t.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.25); } catch { /* ignore */ }
    setTimeout(() => { try { t.bus.disconnect(); t.fb.disconnect(); t.delay.disconnect(); } catch { /* ignore */ } }, 1500);
  }
  function startTechno(o = {}) {
    stopTechno();
    const r = mulberry(((o.seed || 0) ^ ((Math.random() * 4294967295) >>> 0)) >>> 0);
    const bpm = 136 + Math.floor(r() * 5);                        // b35: trance tempo 136-140
    const step = 60 / bpm / 4;
    const root = 31 + Math.floor(r() * 9);                        // low bass root
    const scales = [[0, 2, 3, 5, 7, 8, 10], [0, 1, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10]];
    const sc = scales[Math.floor(r() * scales.length)];
    const prog = [[0, 0, 5, 3], [0, 3, 5, 4], [0, 0, 3, 6], [0, 5, 3, 4]][Math.floor(r() * 4)]; // scale degrees per bar
    const deg = (d) => sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    const bassPat = Array.from({ length: 16 }, (_, i) => (i % 4 === 0 ? 0 : 1));   // b35: rolling trance bass (every 16th off the kick)
    const bassOct = r() < 0.3 ? 12 : 0;
    const arpPat = Array.from({ length: 16 }, () => (r() < 0.7 ? 1 + Math.floor(r() * 3) : 0)); // 0 = rest, else a chord tone index
    const arpDeg = [0, 2, 4, 7, 9, 11, 14];
    const leadWave = ["sawtooth", "square", "sawtooth"][Math.floor(r() * 3)];
    const hatSwing = r() < 0.5;
    const bus = ctx.createGain(); bus.gain.value = 0; bus.gain.setTargetAtTime(0.78, ctx.currentTime, 0.4); bus.connect(musicGain);
    const duck = ctx.createGain(); duck.connect(bus);
    const delay = ctx.createDelay(1); delay.delayTime.value = step * 3; const fb = ctx.createGain(); fb.gain.value = 0.32;
    const dwet = ctx.createGain(); dwet.gain.value = 0.35; delay.connect(fb); fb.connect(delay); delay.connect(dwet); dwet.connect(duck);
    let next = ctx.currentTime + 0.1, idx = 0;
    const noise = (t, dur, type, f, g0, q = 0.7) => {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = f; flt.Q.value = q;
      const g = ctx.createGain(); env(g, t, 0.002, g0, dur); src.connect(flt); flt.connect(g); g.connect(bus); src.start(t, Math.random()); src.stop(t + dur + 0.02);
    };
    const kick = (t, g0 = 0.95) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine";
      o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
      env(g, t, 0.003, g0, 0.32); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.36);
      duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(0.3, t); duck.gain.linearRampToValueAtTime(1, t + step * 3.2);
    };
    const bass = (t, m, len) => {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = "sawtooth"; o.frequency.value = mtof(m);
      f.type = "lowpass"; f.Q.value = 6; f.frequency.setValueAtTime(900 + r() * 500, t); f.frequency.exponentialRampToValueAtTime(140, t + len);
      env(g, t, 0.005, 0.36, len); o.connect(f); f.connect(g); g.connect(duck); o.start(t); o.stop(t + len + 0.03);
    };
    const lead = (t, m, len, vol) => {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = leadWave; o.frequency.value = mtof(m);
      o.detune.value = (r() - 0.5) * 14; f.type = "lowpass"; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + len); f.Q.value = 3;
      env(g, t, 0.004, vol, len); o.connect(f); f.connect(g); g.connect(duck); g.connect(delay); o.start(t); o.stop(t + len + 0.03);
    };
    const pad = (t, m, len, vol) => {
      const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "lowpass"; f.frequency.value = 1900; f.Q.value = 0.5;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + len);
      f.connect(g); g.connect(duck); g.connect(delay);
      for (const d of [0, sc[2], sc[4]]) for (const dt of [-11, 0, 11]) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = mtof(m + d); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + len + 0.05); }
    };
    const tick = () => {
      if (!ctx || tech == null) return;
      while (next < ctx.currentTime + 0.18) {
        const s = idx % 16, bar = Math.floor(idx / 16), ph = bar % 16, t = next;
        const breakdown = ph === 8 || ph === 9, riser = ph === 15;
        const bd = deg(prog[bar % 4]);
        if (!breakdown && s % 4 === 0) kick(t);
        if (!breakdown && ph >= 0 && (s === 4 || s === 12)) { noise(t, 0.16, "bandpass", 1700, 0.5, 1.2); noise(t + 0.012, 0.1, "bandpass", 2300, 0.3, 1.2); }
        if (ph >= 1 && (s % 4 === 2)) noise(t, 0.16, "highpass", 7500, 0.22);
        else if (ph >= 2 && s % 2 === 1 && !breakdown) noise(t + (hatSwing && s % 4 === 3 ? 0.012 : 0), 0.045, "highpass", 9000, 0.1 + r() * 0.08);
        if (ph >= 2 && !breakdown && bassPat[s]) bass(t, root + sc[0] + bd + bassOct, step * 0.85);
        if (ph >= 4 && arpPat[s] && !(ph === 15 && s > 8)) lead(t, root + 24 + bd + deg(arpDeg[(arpPat[s] * 2 + (s >> 2)) % arpDeg.length]), step * 1.5, breakdown ? 0.14 : 0.09);
        if (s === 0 && ph >= 2) pad(t, root + 12 + bd, step * 16, breakdown ? 0.05 : 0.028);   // b35: supersaw trance pad
        if (breakdown && s === 0) { for (const d of [0, 2, 4]) lead(t, root + 24 + deg(d + bd), step * 14, 0.07); }
        if (riser && s % 2 === 0) noise(t, step * 2, "highpass", 1500 + s * 380, 0.1 + s * 0.012);
        if (riser && s >= 12 && s % 1 === 0) kick(t, 0.5);
        if (ph === 0 && s === 0 && bar > 0) noise(t, 0.7, "highpass", 3500, 0.2);
        next += step; idx++;
      }
    };
    tech = { timer: setInterval(tick, 25), bus, fb, delay, bpm };
    tick();
  }

  async function playTrack(name, opts) {
    try {
    wanted = name; wantedOpts = opts || null;
    if (!musicOn) return;
    stopTechno();
    if (!ctx) return;
    let file = TRACK_FOR[name] || "m15/menu";
    if (name === "techno") {
      if (!(opts && opts.again) || !techFile) techFile = pickTrack();
      file = "m15/" + techFile;
    }
    if (current && !current.dead && current.name === name && current.file === file) return;
    let buf;
    try { buf = await load(file); } catch (e) {
      console.warn("music load failed", e);
      if (name === "techno" && wanted === name && ctx) startTechno(opts || {});   // offline fallback: old synth
      return;
    }
    if (wanted !== name || held || !ctx) return;
    if (current && !current.dead && current.name === name && current.file === file) return;
    const t = ctx.currentTime;
    if (current) {
      const old = current;
      old.gain.gain.setTargetAtTime(0, t, 0.4);
      old.retired = true;
      setTimeout(() => { try { old.src.stop(); } catch { /* ignore */ } }, 2500);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const g = ctx.createGain(); g.gain.value = 0;
    const entry = { name, file, src, gain: g, dead: false };
    src.onended = () => { entry.dead = true; try { src.disconnect(); g.disconnect(); } catch { /* ignore */ } };
    g.gain.setTargetAtTime(1, t, 0.5);
    src.connect(g); g.connect(musicGain);
    src.start();
    current = entry;
    } catch (e) { console.warn("playTrack", e); }
  }

  function env(g, t, a, peak, dur) {
    peak = Math.max(0.0002, peak || 0); a = Math.max(0.001, a); dur = Math.max(a + 0.01, dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function noise({ dur = 0.3, peak = 0.5, type = "lowpass", f0 = 1000, f1 = null, q = 1, a = 0.005, rate = 1, dest = null, delay = 0, prio = 1 }) {
    if (!ctx || !sfxOn || ctx.state !== "running") return;
    if (active >= MAX_VOICES || (prio < 1 && active >= MAX_VOICES * 0.6)) return;
    try {
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.playbackRate.value = rate;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); f.Q.value = q;
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, a, peak, dur);
    src.connect(f); f.connect(g); g.connect(dest || sfxGain);
    const maxOff = Math.max(0, noiseBuf.duration - dur * rate - 0.05);
    src.start(t, Math.random() * Math.min(1.5, maxOff)); src.stop(t + dur + 0.05);
    active++;
    src.onended = () => { active--; try { src.disconnect(); f.disconnect(); g.disconnect(); } catch { /* ignore */ } };
    } catch (e) { /* never let audio break the game loop */ }
  }
  const _gt = {}; const gate = (k, ms) => { const n = performance.now(); if (n - (_gt[k] || 0) < ms) return false; _gt[k] = n; return true; };
  function tone({ f0 = 440, f1 = null, dur = 0.2, peak = 0.2, type = "sine", a = 0.005, delay = 0, prio = 1 }) {
    if (!ctx || !sfxOn || ctx.state !== "running") return;
    if (active >= MAX_VOICES || (prio < 1 && active >= MAX_VOICES * 0.6)) return;
    try {
    const t = ctx.currentTime + delay; a = Math.max(a, 0.015); if (type === "square" || type === "sawtooth") type = "sine";
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, a, peak, dur);
    o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + dur + 0.05);
    active++;
    o.onended = () => { active--; try { o.disconnect(); g.disconnect(); } catch { /* ignore */ } };
    } catch (e) { /* never let audio break the game loop */ }
  }

  // ---- build 17: layered synthesized SFX (pre-rendered once into AudioBuffers; no samples to license) ----
  let SFX = null;
  function buildSfx() {
    const sr = ctx.sampleRate, rnd = Math.random, TAU = Math.PI * 2;
    const mk = (sec, fn) => { const b = ctx.createBuffer(1, Math.floor(sr * sec), sr); const d = b.getChannelData(0); fn(d, sr); let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); const k = 0.95 / (pk || 1); for (let i = 0; i < d.length; i++) d[i] *= k; return b; };
    const boom = (sec, seed) => mk(sec, (d) => {
      let y = 0, y2 = 0, ph = 0, cr = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr, n = rnd() * 2 - 1;
        const crack = n * Math.exp(-t / 0.012) * 1.1;
        const k = 0.22 * Math.exp(-t / 0.45) + 0.014; y += k * (n - y);
        const body = y * 5.5 * (1 - Math.exp(-t / 0.005)) * Math.exp(-t / (0.85 + seed * 0.3));
        y2 += 0.006 * (n - y2); const rum = y2 * 14 * Math.exp(-t / 1.7) * (1 - Math.exp(-t / 0.08));
        ph += TAU * (24 + 52 * Math.exp(-t / 0.9)) / sr; const sub = Math.sin(ph) * Math.exp(-t / 1.15) * (1 - Math.exp(-t / 0.004)) * 1.1;
        if (rnd() < (110 * Math.exp(-t / 1.3) + 6) / sr) cr = 0.55 + rnd() * 0.45; const crk = cr * (rnd() * 2 - 1) * 0.5; cr *= 0.9;
        const deb = (t > 0.35 && rnd() < 26 * Math.exp(-(t - 0.35) / 1.1) / sr) ? 0.5 : 0;
        d[i] = crack + body + rum + sub + crk * Math.min(1, t * 8) + deb * (rnd() * 2 - 1);
      }
    });
    const shot = (d, at, amp) => {
      const L = Math.floor(sr * 0.016); let ring = 0;
      for (let j = 0; j < L; j++) {
        const t = j / sr, n = rnd() * 2 - 1;
        const v = (n * Math.exp(-t / 0.0016) * 0.9 + Math.sin(TAU * (130 - 3000 * t) * t) * Math.exp(-t / 0.0045) * 0.9 + Math.sin(TAU * 720 * t) * Math.exp(-t / 0.004) * 0.35 + Math.sin(TAU * 1540 * t) * Math.exp(-t / 0.0025) * 0.2) * amp;
        d[(at + j) % d.length] += v;
      }
    };
    SFX = {
      boomA: boom(3.8, 0), boomB: boom(3.4, 1),
      // build 19: layered, smoothed synthesis (low-end thump + body + short crack + soft metallic rattle; no raw high noise)
      gun: mk(0.6, (d) => {
        const per = Math.floor(sr / 66); let bed = 0, hp = 0;
        const lp = (x, st, k) => st + k * (x - st);
        for (let p = 0; p * per < d.length; p++) {
          const at = p * per, amp = 0.85 + rnd() * 0.3, L = Math.floor(sr * 0.028); let b1 = 0, b2 = 0, c1 = 0;
          for (let j = 0; j < L; j++) {
            const t = j / sr, n = rnd() * 2 - 1;
            b1 = lp(n, b1, 0.22); b2 = lp(n, b2, 0.05); c1 = lp(n, c1, 0.5);
            const thump = Math.sin(TAU * (48 + 70 * Math.exp(-t / 0.007)) * t) * Math.exp(-t / 0.011) * 0.8;
            const body = (b1 - b2) * 3.2 * Math.exp(-t / 0.0045);
            const crack = (n - c1) * 0.55 * Math.exp(-t / 0.0012);
            const rattle = (Math.sin(TAU * 2350 * t) * 0.5 + Math.sin(TAU * 3480 * t) * 0.3) * Math.exp(-t / 0.0016) * (0.1 + 0.08 * rnd());
            d[(at + j) % d.length] += (thump + body + crack + rattle) * amp;
          }
        }
        for (let i = 0; i < d.length; i++) { bed = lp(rnd() * 2 - 1, bed, 0.02); d[i] += bed * 2.5; }
        let y = 0; for (let i = 0; i < d.length; i++) { y = lp(d[i], y, 0.62); d[i] = y; }   // tame the top end
      }),
      rocket: mk(3.0, (d) => {
        const lp = (x, st, k) => st + k * (x - st);
        let a = 0, b = 0, c = 0, m = 0, r = 0, ph = 0, y = 0, y2 = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr, n = rnd() * 2 - 1;
          // ignition thud + rail clank
          const ign = Math.sin(TAU * (62 + 90 * Math.exp(-t / 0.05)) * t) * Math.exp(-t / 0.09) * (1 - Math.exp(-t / 0.003)) * 1.3;
          // whoosh: band that opens up as the motor spools
          const kk = 0.015 + 0.2 * (1 - Math.exp(-t / 0.35)); a = lp(n, a, kk); b = lp(n, b, 0.01);
          const whoosh = (a - b) * 4.2 * (1 - Math.exp(-t / 0.08)) * Math.exp(-Math.max(0, t - 0.35) / 0.9);
          // roar: low rumbling burn, crackle-modulated, long trailing tail
          c = lp(n, c, 0.05); m = lp(n, m, 0.002);
          const env = (1 - Math.exp(-t / 0.12)) * Math.exp(-Math.max(0, t - 0.45) / 1.25);
          const roar = (c * 3.4 + b * 5.0) * (0.75 + 0.5 * Math.abs(m) * 70) * env;
          ph += TAU * (58 + 10 * Math.sin(t * 9)) / sr; const sub = Math.sin(ph) * 0.5 * env;
          const v = ign + whoosh + roar + sub;
          y = lp(v, y, 0.5); y2 = lp(y, y2, 0.6); d[i] = y2;
        }
      }),
      clunk: mk(0.45, (d) => {
        let y = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr, n = rnd() * 2 - 1;
          const v = Math.sin(TAU * 74 * t) * Math.exp(-t / 0.05) * 1.1 + (Math.sin(TAU * 255 * t) * 0.55 + Math.sin(TAU * 418 * t) * 0.35 + Math.sin(TAU * 931 * t) * 0.12) * Math.exp(-t / 0.035) + n * Math.exp(-t / 0.004) * 0.5;
          y += 0.5 * (v - y); d[i] = y;
        }
      }),
      bomb: mk(2.6, (d) => {
        // falling whistle: smooth tone + airy noise, rising loudness as it nears the ground (pitch glides down)
        let ph = 0, ph2 = 0, a = 0, y = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr, n = rnd() * 2 - 1, g = Math.pow(Math.min(1, t / 2.2), 1.6) * 0.8 + 0.2 * Math.min(1, t * 4);
          const f = 1500 * Math.exp(-t / 1.4) + 520 + 14 * Math.sin(t * 17); ph += TAU * f / sr; ph2 += TAU * f * 1.51 / sr;
          a += 0.12 * (n - a);
          const v = (Math.sin(ph) * 0.45 + Math.sin(ph2) * 0.12 + a * 0.5) * g * Math.min(1, t * 8);
          y += 0.6 * (v - y); d[i] = y;
        }
      }),
      pass: mk(3.0, (d) => {
        let a = 0, b = 0, ph = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr, n = rnd() * 2 - 1; a += 0.14 * (n - a); b += 0.02 * (n - b);
          const bell = Math.exp(-Math.pow((t - 1.25) / 0.62, 2)), tail = t > 1.25 ? 1 : 0;
          ph += TAU * (780 + 520 * bell) / sr;
          const roar = ((a - b) * 4.0 + b * 3.0) * bell * (0.8 + 0.4 * Math.abs(Math.sin(t * 71)));
          d[i] = roar + Math.sin(ph) * 0.22 * bell + n * 0.12 * bell * bell - tail * 0;
        }
      }),
      hit: mk(0.14, (d) => { for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd() * 2 - 1; d[i] = n * Math.exp(-t / 0.004) * 0.8 + (Math.sin(TAU * 1850 * t) * 0.5 + Math.sin(TAU * 2740 * t) * 0.3 + Math.sin(TAU * 4100 * t) * 0.2) * Math.exp(-t / 0.03); } }),
    };
  }
  /** play a pre-rendered buffer: rate = pitch (end rate gives a doppler glide), lp = lowpass (Hz, optional glide), delay = seconds */
  function play(name, { gain = 0.8, rate = 1, rate2 = null, lp = 18000, lp2 = null, delay = 0, dur = null, prio = 1, loop = false } = {}) {
    if (!ctx || !sfxOn || ctx.state !== "running") return null;
    if (active >= MAX_VOICES || (prio < 1 && active >= MAX_VOICES * 0.6)) return null;
    try {
      if (!SFX) buildSfx();
      const t = ctx.currentTime + delay, b = SFX[name]; if (!b) return null;
      const src = ctx.createBufferSource(); src.buffer = b; src.loop = loop;
      src.playbackRate.setValueAtTime(rate, t); if (rate2 != null) src.playbackRate.linearRampToValueAtTime(rate2, t + (dur || b.duration));
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(lp, t); if (lp2 != null) f.frequency.exponentialRampToValueAtTime(Math.max(200, lp2), t + (dur || b.duration));
      const g = ctx.createGain(); g.gain.setValueAtTime(gain, t);
      src.connect(f); f.connect(g); g.connect(sfxGain);
      src.start(t); if (dur && !loop) src.stop(t + dur + 0.05);
      active++;
      src.onended = () => { active--; try { src.disconnect(); f.disconnect(); g.disconnect(); } catch { /* ignore */ } };
      return { src, g, f };
    } catch (e) { return null; }
  }
  function duck(depth = 0.45, rel = 0.5) {
    if (!ctx || !musicGain || !musicOn) return;
    try { const n = ctx.currentTime, base = 0.55; musicGain.gain.cancelScheduledValues(n); musicGain.gain.setTargetAtTime(base * depth, n, 0.015); musicGain.gain.setTargetAtTime(base, n + 0.25, rel * 0.5); } catch { /* ignore */ }
  }
  let gunV = null, gunT = 0, gunTimer = 0;
  function gunStop() {
    gunTimer = 0; const v = gunV; gunV = null; if (!v || !ctx) return;
    try { const n = ctx.currentTime; v.g.gain.cancelScheduledValues(n); v.g.gain.setTargetAtTime(0, n, 0.03); v.src.stop(n + 0.2); } catch { /* ignore */ }
  }

  let seekerNode = null;
  return {
    hold, release, isHeld: () => held,
    async unlock() {
      try {
      if (held) return;
      assertPlayback();
      const c = ensure();
      if (!c) return;
      keepAlive(true);
      wantRunning = true;
      sessionSet = true;
      assertPlayback();
      if (c.state !== "running") {
        try { const r = c.resume(); if (r && r.catch) r.catch(() => {}); } catch { /* ignore */ }
        // iOS: play a silent buffer inside the gesture
        try { const b = c.createBuffer(1, 1, 22050); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch { /* ignore */ }
      }
      if (!held && wanted && !tech && (!current || current.name !== wanted)) playTrack(wanted, { ...(wantedOpts || {}), again: true });
      } catch (e) { console.warn("audio unlock", e); }
    },
    sessionType: () => { try { return navigator.audioSession?.type || "none"; } catch { return "none"; } },
    silentEl: () => !!(keep && !keep.paused),
    unlocked: () => !!ctx && ctx.state === "running",
    state: () => (ctx ? ctx.state : "none"),
    voices: () => active,
    techno: () => (tech ? { bpm: tech.bpm } : null),
    playTrack, preload(name) { if (ctx) load(TRACK_FOR[name] || name).catch(() => {}); },
    trackFile: () => techFile,
    currentTrack: () => current?.name || null,
    setMusic(v) {
      musicOn = !!v; save();
      if (!ctx || !musicGain) return;
      musicGain.gain.setTargetAtTime(musicOn ? 0.55 : 0, ctx.currentTime, 0.12);
      if (!musicOn) {
        stopTechno();
        if (current && !current.dead) {
          const old = current; current = null; old.dead = true;
          try { old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => { try { old.src.stop(); } catch { /* ignore */ } }, 700); } catch { /* ignore */ }
        }
      } else if (wanted) playTrack(wanted, { ...(wantedOpts || {}), again: true });
    },
    /** Logo / title: missile, bomb and blast cues stay silent. Engine is driven separately, very quiet. */
    setTitle(on) { titleMix = !!on; },
    setSfx(v) { sfxOn = !!v; save(); if (sfxGain) sfxGain.gain.setTargetAtTime(sfxOn ? 1.08 : 0, ctx.currentTime, 0.05); },
    musicOn: () => musicOn, sfxOn: () => sfxOn,
    startEngine() {
      if (!ctx || engine) return;
      try {
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = 70;
      const of = ctx.createBiquadFilter(); of.type = "lowpass"; of.frequency.value = 300;
      const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
      const nf = ctx.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = 900; nf.Q.value = 0.6;
      const g = ctx.createGain(); g.gain.value = 0;
      const og = ctx.createGain(); og.gain.value = 0.22; const ng = ctx.createGain(); ng.gain.value = 1.9;   // b35: real jet = turbine roar (noise) + whine, not a buzzy saw
      o.connect(of); of.connect(og); og.connect(g); n.connect(nf); nf.connect(ng); ng.connect(g); g.connect(sfxGain);
      o.start(); n.start();
      // b25: layered turbofan: detuned sub oscillator (deep growl) + a rising compressor whine that follows the throttle
      const o2 = ctx.createOscillator(); o2.type = "triangle"; o2.frequency.value = 38; const o2g = ctx.createGain(); o2g.gain.value = 0.7; o2.connect(o2g); o2g.connect(of); o2.start();
      const o3 = ctx.createOscillator(); o3.type = "sawtooth"; o3.frequency.value = 74; const o3g = ctx.createGain(); o3g.gain.value = 0.18; o3.connect(o3g); o3g.connect(of); o3.start();
      const wh = ctx.createOscillator(); wh.type = "sine"; wh.frequency.value = 900; const whg = ctx.createGain(); whg.gain.value = 0; wh.connect(whg); whg.connect(g); wh.start(); const wh2 = ctx.createOscillator(); wh2.type = "sine"; wh2.frequency.value = 1400; const wh2g = ctx.createGain(); wh2g.gain.value = 0.45; wh2.connect(wh2g); wh2g.connect(whg); wh2.start();
      // wind / airflow: rush that rises with speed, plus a low buffet that pulses with G-load
      const w = ctx.createBufferSource(); w.buffer = noiseBuf; w.loop = true; w.playbackRate.value = 0.83;
      const wf = ctx.createBiquadFilter(); wf.type = "bandpass"; wf.frequency.value = 500; wf.Q.value = 0.45;
      const wg = ctx.createGain(); wg.gain.value = 0; w.connect(wf); wf.connect(wg); wg.connect(sfxGain);
      const b = ctx.createBufferSource(); b.buffer = noiseBuf; b.loop = true; b.playbackRate.value = 0.5;
      const bf = ctx.createBiquadFilter(); bf.type = "lowpass"; bf.frequency.value = 260;
      const bg = ctx.createGain(); bg.gain.value = 0; const lfo = ctx.createOscillator(); lfo.frequency.value = 9; const lg = ctx.createGain(); lg.gain.value = 0;
      lfo.connect(lg); lg.connect(bg.gain); b.connect(bf); bf.connect(bg); bg.connect(sfxGain);
      // b72: continuous turn-wind rush (starts low, swells smoothly, stabilizes during constant turn, fades on release)
      const tw = ctx.createBufferSource(); tw.buffer = noiseBuf; tw.loop = true; tw.playbackRate.value = 0.92;
      const twf = ctx.createBiquadFilter(); twf.type = "bandpass"; twf.frequency.value = 300; twf.Q.value = 0.85;
      const twg = ctx.createGain(); twg.gain.value = 0;
      tw.connect(twf); twf.connect(twg); twg.connect(sfxGain); tw.start();
      w.start(); b.start(0, 0.7); lfo.start();
      // b92: crackle / blade-slap layer (bandpassed noise gated by the LFO)
      const cr = ctx.createBufferSource(); cr.buffer = noiseBuf; cr.loop = true; cr.playbackRate.value = 1.15;
      const crf = ctx.createBiquadFilter(); crf.type = "bandpass"; crf.frequency.value = 1800; crf.Q.value = 0.7;
      const crg = ctx.createGain(); crg.gain.value = 0;
      cr.connect(crf); crf.connect(crg); crg.connect(g); cr.start();
      engine = { o, of, n, nf, g, w, wf, wg, tw, twf, twg, b, bg, lfo, lg, ab: null, o2, o3, wh, whg, wh2, cr, crf, crg, lastTurn: 0, lastThr: 0 };
      nf.Q.value = 0.35;
      } catch { engine = null; }
    },
    updateEngine(throttle, cockpit, speed = 150, load = 0, gainK = 1, turnLoad = 0, craft = "jet") {
      if (!engine || !ctx) return;
      const t = ctx.currentTime;
      if (t - lastEngineT < 0.1) return; // 10 Hz is plenty; avoids piling up AudioParam events (WebKit)
      lastEngineT = t;
      try {
        const set = (p, v, tc) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tc); };
        const gK = Math.max(0, gainK);
        const thr = Math.max(0, Math.min(1, throttle));
        const abK = Math.max(0, (thr - 0.72) / 0.28);
        const sk = Math.max(0, Math.min(1, (speed - 100) / 260)), ld = Math.max(0, Math.min(1, load));
        if (craft === "chopper") {
          set(engine.o.frequency, 16 + thr * 9, 0.12);
          set(engine.o2.frequency, 32 + thr * 12, 0.12);
          set(engine.nf.frequency, 70 + thr * 70, 0.14);
          set(engine.of.frequency, 58 + thr * 36, 0.16);
          set(engine.g.gain, (0.055 + thr * 0.09) * gK, 0.12);
          set(engine.nf.Q, 1.05, 0.18);
          set(engine.wh.frequency, 90 + thr * 40, 0.12);
          if (engine.wh2) set(engine.wh2.frequency, 180 + thr * 50, 0.12);
          set(engine.whg.gain, (0.004 + thr * 0.006) * gK, 0.14);
          set(engine.wf.frequency, 120 + sk * 70, 0.15);
          set(engine.wg.gain, (0.018 + sk * 0.035) * gK, 0.15);
          set(engine.bg.gain, (0.12 + thr * 0.14 + ld * 0.08) * gK, 0.1);
          set(engine.lg.gain, 0.34 + thr * 0.22, 0.08);
          set(engine.lfo.frequency, 11.5 + thr * 5.5, 0.1);
          if (engine.crg) { set(engine.crf.frequency, 240 + thr * 80, 0.12); set(engine.crg.gain, (0.08 + thr * 0.1) * gK, 0.1); }
          if (engine.twg) set(engine.twg.gain, 0.02 * gK, 0.2);
          return;
        }
        if (craft === "wright" || craft === "warbird") {
          const radial = craft === "warbird";
          set(engine.o.frequency, (radial ? 38 : 24) + thr * (radial ? 78 : 54), 0.1);
          set(engine.o2.frequency, (radial ? 76 : 48) + thr * (radial ? 96 : 68), 0.1);
          set(engine.nf.frequency, (radial ? 180 : 120) + thr * (radial ? 260 : 170), 0.12);
          set(engine.of.frequency, (radial ? 150 : 100) + thr * 100, 0.14);
          set(engine.g.gain, (0.05 + thr * 0.085) * gK, 0.12);
          set(engine.nf.Q, 0.85, 0.16);
          set(engine.wh.frequency, (radial ? 160 : 110) + thr * 90, 0.12);
          if (engine.wh2) set(engine.wh2.frequency, (radial ? 320 : 220) + thr * 100, 0.12);
          set(engine.whg.gain, (0.012 + thr * 0.02) * gK, 0.14);
          set(engine.wf.frequency, 170 + sk * 90, 0.15);
          set(engine.wg.gain, (0.02 + sk * 0.032) * gK, 0.15);
          set(engine.bg.gain, (0.07 + thr * 0.1) * gK, 0.1);
          set(engine.lg.gain, 0.22 + thr * 0.16, 0.08);
          set(engine.lfo.frequency, radial ? 32 + thr * 14 : 16 + thr * 10, 0.1);
          if (engine.crg) { set(engine.crf.frequency, radial ? 420 : 280, 0.12); set(engine.crg.gain, (0.03 + thr * 0.04) * gK, 0.12); }
          if (engine.twg) set(engine.twg.gain, 0.015 * gK, 0.2);
          return;
        }
        if (craft === "spacecraft") {
          set(engine.o.frequency, 48 + thr * 120 + sk * 50, 0.12);
          set(engine.o2.frequency, 28 + thr * 70, 0.12);
          set(engine.nf.frequency, 420 + thr * 980, 0.12);
          set(engine.of.frequency, 280 + thr * 420, 0.14);
          set(engine.g.gain, (0.028 + thr * 0.06 + abK * 0.04) * gK, 0.12);
          set(engine.nf.Q, 0.7, 0.16);
          set(engine.wh.frequency, 380 + thr * 420, 0.1);
          if (engine.wh2) set(engine.wh2.frequency, 760 + thr * 540, 0.1);
          set(engine.whg.gain, (0.01 + thr * 0.02) * gK, 0.12);
          set(engine.wf.frequency, 900 + sk * 700, 0.12);
          set(engine.wg.gain, (0.03 + sk * 0.08) * gK, 0.12);
          set(engine.bg.gain, 0.02 * gK, 0.15);
          set(engine.lg.gain, 0.04, 0.15);
          set(engine.lfo.frequency, 14, 0.2);
          if (engine.crg) { set(engine.crf.frequency, 1600 + abK * 900, 0.12); set(engine.crg.gain, (0.012 + thr * 0.03 + abK * 0.05) * gK, 0.12); }
          if (engine.twg) set(engine.twg.gain, (0.03 + (turnLoad || 0) * 0.08) * gK, 0.16);
          return;
        }
        if (craft === "roadster") {
          set(engine.o.frequency, 70 + thr * 90 + sk * 40, 0.12);
          set(engine.o2.frequency, 140 + thr * 80, 0.12);
          set(engine.nf.frequency, 2200 + thr * 1600, 0.1);
          set(engine.of.frequency, 1400 + thr * 600, 0.12);
          set(engine.g.gain, (0.022 + thr * 0.05 + abK * 0.04) * gK, 0.12);
          set(engine.nf.Q, 0.55, 0.14);
          set(engine.wh.frequency, 1800 + thr * 900, 0.1);
          if (engine.wh2) set(engine.wh2.frequency, 3200 + thr * 800, 0.1);
          set(engine.whg.gain, (0.008 + thr * 0.016) * gK, 0.12);
          set(engine.wf.frequency, 2600 + sk * 900, 0.1);
          set(engine.wg.gain, (0.045 + sk * 0.09 + (turnLoad || 0) * 0.05) * gK, 0.12);
          set(engine.bg.gain, 0.012 * gK, 0.15);
          set(engine.lg.gain, 0.02, 0.15);
          set(engine.lfo.frequency, 18, 0.2);
          if (engine.crg) { set(engine.crf.frequency, 3400, 0.1); set(engine.crg.gain, (0.02 + thr * 0.04 + abK * 0.06) * gK, 0.1); }
          if (engine.twg) {
            const tl = Math.max(0, Math.min(1, turnLoad));
            set(engine.twf.frequency, 2800 + tl * 900, 0.14);
            set(engine.twg.gain, (0.05 + tl * 0.12) * gK, 0.14);
            if (tl > 0.42 && (engine.lastTurn || 0) <= 0.42) this.rcsPuff?.();
            engine.lastTurn = tl;
          }
          return;
        }
        // jet turbine + afterburner crackle
        set(engine.o.frequency, 28 + thr * 64 + thr * thr * 92 + abK * 34, 0.15);
        set(engine.o2.frequency, 16 + thr * 32 + abK * 18, 0.15);
        if (engine.o3) set(engine.o3.frequency, 31 + thr * 70 + thr * thr * 96 + abK * 30, 0.15);
        set(engine.nf.frequency, 140 + thr * 500 + thr * thr * 620 + abK * 320, 0.14);
        set(engine.of.frequency, (cockpit ? 110 : 160) + thr * 290 + thr * thr * 240 + abK * 180, 0.16);
        set(engine.g.gain, ((cockpit ? 0.068 : 0.098) + thr * 0.13 + thr * thr * 0.16 + abK * 0.15) * gK * 0.92, 0.12);
        set(engine.nf.Q, 0.3 + thr * 0.58 + abK * 0.4, 0.18);
        set(engine.wh.frequency, 150 + thr * 280 + thr * thr * 250, 0.12);
        if (engine.wh2) set(engine.wh2.frequency, (220 + thr * 400 + thr * thr * 360) * 1.5, 0.12);
        set(engine.whg.gain, ((cockpit ? 0.003 : 0.005) + thr * thr * 0.016) * gK * 0.28, 0.14);
        set(engine.wf.frequency, 300 + sk * sk * 900 + ld * 300, 0.15);
        set(engine.wg.gain, ((cockpit ? 0.025 : 0.04) + sk * sk * 0.16 + ld * 0.07) * gK * 0.7 * 0.35, 0.15);
        if (engine.twg) {
          const tl = Math.max(0, Math.min(1, turnLoad));
          const tc = tl > 0.04 ? 0.24 : 0.30;
          set(engine.twf.frequency, 280 + tl * 640 + sk * 180, 0.2);
          set(engine.twg.gain, tl * tl * (cockpit ? 0.14 : 0.18) * gK, tc);
        }
        set(engine.bg.gain, (0.02 + sk * 0.05 + ld * 0.12) * gK, 0.15);
        set(engine.lg.gain, ld * 0.12 + sk * 0.02, 0.15);
        set(engine.lfo.frequency, 7 + sk * 6 + ld * 5, 0.2);
        if (engine.crg) { set(engine.crf.frequency, 1400 + abK * 1200, 0.12); set(engine.crg.gain, (0.014 + thr * 0.028 + abK * 0.10) * gK, 0.12); }
        if (thr >= 0.9 && (engine.lastThr || 0) < 0.9) this.sonicBoom?.();
        engine.lastThr = thr;
      } catch { /* ignore */ }
    },
    stopEngine() {
      if (!engine) return;
      const e = engine; engine = null;
      try { e.g.gain.cancelScheduledValues(ctx.currentTime); e.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); } catch { /* ignore */ }
      setTimeout(() => { try { e.o.stop(); e.o2 && e.o2.stop(); e.o3 && e.o3.stop(); e.wh && e.wh.stop(); e.wh2 && e.wh2.stop(); e.n.stop(); e.w.stop(); e.tw && e.tw.stop(); e.b.stop(); e.lfo.stop(); e.cr && e.cr.stop(); e.g.disconnect(); e.wg.disconnect(); e.twg && e.twg.disconnect(); e.bg.disconnect(); e.crg && e.crg.disconnect(); if (e.ab) { e.ab.n.stop(); e.ab.g.disconnect(); } } catch { /* ignore */ } }, 400);
    },
    gun(craft) {
      if (!ctx || !sfxOn || ctx.state !== "running") return; const now = ctx.currentTime; gunT = now;
      if (!gunV) {
        const chop = craft === "chopper";
        gunV = play("gun", { gain: 0.0001, loop: true, prio: 2, lp: chop ? 2400 : 9800, rate: chop ? 0.62 : 1.42 });
        if (gunV) { gunV.g.gain.setValueAtTime(0.0001, now); gunV.g.gain.linearRampToValueAtTime(chop ? 0.96 : 1.18, now + 0.004); }
        if (!chop) {
          noise({ dur: 0.010, peak: 1.0, type: "highpass", f0: 7800, f1: 1600, a: 0.0001, prio: 2 });
          noise({ dur: 0.07, peak: 1.0, type: "bandpass", f0: 2100, f1: 120, q: 1.05, a: 0.00018, prio: 2 });
          tone({ f0: 520, f1: 42, dur: 0.058, peak: 0.96, type: "square", a: 0.00018, prio: 2 });
          tone({ f0: 140, f1: 24, dur: 0.14, peak: 0.72, type: "sine", a: 0.0004, prio: 2 });
          tone({ f0: 38, f1: 12, dur: 0.28, peak: 0.54, type: "sine", a: 0.0007, prio: 2 });
        }
      } else if (craft !== "chopper" && gate("gunpunch", 68)) {
        noise({ dur: 0.008, peak: 0.72, type: "highpass", f0: 5200, f1: 1400, a: 0.00012, prio: 2 });
        tone({ f0: 360, f1: 70, dur: 0.042, peak: 0.42, type: "square", a: 0.0002, prio: 2 });
        tone({ f0: 96, f1: 28, dur: 0.08, peak: 0.34, type: "sine", a: 0.0004, prio: 2 });
      }
      if (!gunTimer) { const chk = () => { if (!ctx || ctx.currentTime - gunT > 0.14) gunStop(); else gunTimer = setTimeout(chk, 50); }; gunTimer = setTimeout(chk, 90); }
    },
    rocket() {
      if (titleMix) return;
      noise({ dur: 0.045, peak: 0.86, type: "highpass", f0: 3200, f1: 1400, a: 0.0005, prio: 2 });
      noise({ dur: 0.22, peak: 0.78, type: "bandpass", f0: 2600, f1: 380, q: 0.9, a: 0.001, prio: 2 });
      noise({ dur: 0.62, peak: 0.46, type: "lowpass", f0: 1100, f1: 140, a: 0.008, prio: 2 });
      play("rocket", { gain: 1.34, rate: 1.08, rate2: 0.7, lp: 8600, lp2: 1500, prio: 2 });
      tone({ f0: 148, f1: 36, dur: 0.28, peak: 0.42, type: "sine", a: 0.002, prio: 2 });
      tone({ f0: 64, f1: 22, dur: 0.42, peak: 0.28, type: "sine", a: 0.004, delay: 0.03, prio: 2 });
    },
    /** enemy jet streaking past: doppler roar (pitch falls as it passes); gain by closeness */
    flyby(gain = 0.7) { play("pass", { gain, rate: 1.28, rate2: 0.72, lp: 14000, lp2: 3000, prio: 2 }); },
    bomb() { if (titleMix) return; play("bomb", { gain: 0.55, rate: 0.96, rate2: 0.8, lp: 4800, lp2: 1800, prio: 2 }); },
    /** release: heavy clunk of the rack, then the falling whistle */
    bombRelease() {
      if (titleMix) return;
      noise({ dur: 0.032, peak: 0.86, type: "bandpass", f0: 980, f1: 240, q: 1.5, a: 0.0004, prio: 2 });
      tone({ f0: 150, f1: 42, dur: 0.14, peak: 0.46, type: "sine", a: 0.0008, prio: 2 });
      play("clunk", { gain: 1.18, prio: 2, lp: 4600 });
      play("bomb", { gain: 0.7, rate: 1.02, rate2: 0.72, lp: 5200, lp2: 1600, delay: 0.12, prio: 2 });
      tone({ f0: 980, f1: 240, dur: 0.55, peak: 0.12, type: "sine", a: 0.02, delay: 0.16, prio: 2 });
    },
    moabBoom() {
      if (titleMix) return;
      try { duck(0.22, 1.6); } catch { /* ignore */ }
      tone({ f0: 28, f1: 12, dur: 1.55, peak: 0.62, type: "sine", a: 0.012, prio: 2 });
      tone({ f0: 46, f1: 18, dur: 1.15, peak: 0.38, type: "sine", a: 0.008, delay: 0.04, prio: 2 });
      noise({ dur: 0.55, peak: 0.42, type: "lowpass", f0: 220, f1: 36, a: 0.004, prio: 2 });
      play("boomA", { gain: 1.05, rate: 0.62, lp: 2400, lp2: 280, prio: 2 });
    },
    shieldOn() {
      if (titleMix) return;
      tone({ f0: 420, f1: 980, dur: 0.22, peak: 0.16, type: "sine", a: 0.01, prio: 2 });
      tone({ f0: 880, f1: 1480, dur: 0.28, peak: 0.10, type: "triangle", a: 0.012, delay: 0.04, prio: 2 });
    },
    explosion(big = 1, dist = 0) {
      if (titleMix) return;
      if (dist < 1800 && big >= 0.9) duck(big >= 1.5 ? 0.28 : 0.5, big >= 1.5 ? 1.3 : 0.75);
      const d = Math.max(0, dist), v = Math.max(0.12, 1 - d / 3500), lpf = Math.max(900, 17000 * Math.exp(-d / 1100));
      const rate = Math.max(0.62, 1.12 - 0.22 * Math.min(2.5, big));
      const delay = Math.min(1.4, d / 2600);
      noise({ dur: 0.018, peak: 1.0 * v, type: "highpass", f0: 5600, f1: 1100, a: 0.00016, delay, prio: 2 });
      noise({ dur: 0.28, peak: 0.96 * v, type: "bandpass", f0: 620, f1: 48, q: 0.7, a: 0.0005, delay, prio: 2 });
      tone({ f0: 280, f1: 28, dur: 0.20, peak: 0.74 * v, type: "square", a: 0.0004, delay, prio: 2 });
      play(Math.random() < 0.5 ? "boomA" : "boomB", { gain: Math.min(1.28, (0.58 + 0.64 * Math.min(2, big)) * v * 1.62), rate: rate * (0.88 + Math.random() * 0.1), lp: lpf, lp2: lpf * 0.32, delay, prio: 2 });
      tone({ f0: 92, f1: 26, dur: 0.55, peak: 0.58 * v, type: "sine", a: 0.002, delay, prio: 2 });
      tone({ f0: 180, f1: 48, dur: 0.18, peak: 0.28 * v, type: "square", a: 0.001, delay, prio: 2 });
      if (big >= 0.8) tone({ f0: 48, f1: 16, dur: 0.95, peak: 0.46 * v, type: "sine", a: 0.005, delay, prio: 2 });
      if (big >= 1) tone({ f0: 28, f1: 12, dur: 1.35, peak: 0.38 * v, type: "sine", a: 0.012, delay: delay + 0.04, prio: 2 });
      if (big >= 1) noise({ dur: 0.42, peak: 0.4 * v, type: "lowpass", f0: 280, f1: 42, a: 0.002, delay, prio: 2 });
      if (big >= 1.2 && d < 2500) play(Math.random() < 0.5 ? "boomB" : "boomA", { gain: 0.55 * v, rate: rate * 0.68, lp: lpf * 0.6, delay: 0.06 + delay, prio: 2 });
    },
    /** enemy rounds striking you: quieter, more distant, rate-limited */
    hitFar() { if (!gate("hitfar", 380)) return; play("hit", { gain: 0.1, rate: 0.7 + Math.random() * 0.2, lp: 2200, prio: 0 }); },
    hit() { if (!gate("hit", 140)) return; play("hit", { gain: 0.52, rate: 0.92 + Math.random() * 0.28, prio: 0 }); tone({ f0: 2140, f1: 640, dur: 0.055, peak: 0.22, type: "square", a: 0.001, prio: 2 }); tone({ f0: 180, f1: 70, dur: 0.08, peak: 0.14, type: "triangle", a: 0.002, prio: 2 }); },
    hurt() { if (!gate("hurt", 450)) return; noise({ dur: 0.28, peak: 0.28, type: "lowpass", f0: 600, f1: 250, a: 0.012 }); tone({ f0: 120, f1: 70, dur: 0.22, peak: 0.12, a: 0.015 }); },
    acquire() {
      if (!gate("acq", 90)) return;
      tone({ f0: 1240, dur: 0.034, peak: 0.36, type: "square", a: 0.0008, prio: 2 });
      tone({ f0: 1860, dur: 0.026, peak: 0.24, type: "triangle", a: 0.0008, delay: 0.009, prio: 2 });
    },
    seeker(on) {
      if (!ctx || held || ctx.state !== "running") return;
      if (!seekerNode) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "square"; o.frequency.value = 980; g.gain.value = 0; o.connect(g); g.connect(sfxGain); o.start(); seekerNode = { o, g }; }
      const pulse = on && sfxOn ? (0.045 + 0.055 * (0.5 + 0.5 * Math.sin(ctx.currentTime * 28))) : 0;
      seekerNode.o.frequency.setTargetAtTime(on ? 860 + 220 * (0.5 + 0.5 * Math.sin(ctx.currentTime * 14)) : 860, ctx.currentTime, 0.03);
      seekerNode.g.gain.setTargetAtTime(pulse, ctx.currentTime, 0.015);
    },
    lock() {
      if (!gate("lock", 700)) return;
      tone({ f0: 1560, dur: 0.032, peak: 1.0, type: "square", a: 0.0002 });
      tone({ f0: 2340, dur: 0.040, peak: 0.98, type: "square", a: 0.0002, delay: 0.024 });
      tone({ f0: 3120, dur: 0.060, peak: 0.94, type: "triangle", a: 0.0004, delay: 0.052 });
      tone({ f0: 3720, dur: 1.15, peak: 0.96, type: "sine", a: 0.0008, delay: 0.09 });
      tone({ f0: 2480, dur: 0.82, peak: 0.64, type: "sine", a: 0.0012, delay: 0.12 });
      tone({ f0: 1860, dur: 0.48, peak: 0.42, type: "triangle", a: 0.0016, delay: 0.15 });
      noise({ dur: 0.022, peak: 0.72, type: "highpass", f0: 5600, f1: 1800, a: 0.00016, prio: 2 });
    },
    rwr(v = 0.2, f = 980) {
      if (!ctx || !sfxOn || held || ctx.state !== "running") return;
      const peak = Math.min(0.22, Math.max(0.18, v || 0.2));
      try {
        const t = ctx.currentTime;
        const o = ctx.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(f, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.07);
      } catch { /* ignore */ }
    },
    /** b83: constant radar-lock growl removed; missile warning is the short rwr() chirp only */
    rwrLock() {
      if (!ctx || !rwrN) return;
      try { rwrN.g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); } catch { /* ignore */ }
    },
    /** b24: music intensity 0..1 (rises in dogfights): filter opens, tempo creeps up */
    setIntensity(x) {
      if (!ctx || !musicLP) return; const t = ctx.currentTime;
      if (Math.abs(x - intensity) < 0.02) return; intensity = x;
      try { musicLP.frequency.setTargetAtTime(2400 + x * x * 17000, t, 0.4); if (current && !current.dead) current.src.playbackRate.setTargetAtTime(1 + 0.04 * x, t, 0.8); musicGain.gain.setTargetAtTime((musicOn ? 0.5 + 0.2 * x : 0), t, 0.3); } catch { /* ignore */ }
    },
    /** b24: afterburner roar layer */
    setBurner(on) {
      if (!engine || !ctx) return;
      try {
        if (!engine.ab) { const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.playbackRate.value = 0.6; const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 520; const g = ctx.createGain(); g.gain.value = 0; n.connect(f); f.connect(g); g.connect(sfxGain); n.start(); engine.ab = { n, g }; }
        engine.ab.g.gain.setTargetAtTime(on ? 0.74 : 0, ctx.currentTime, on ? 0.1 : 0.32); if (on && !engine.abKick) { engine.abKick = true; try { const n2 = ctx.currentTime; const k = ctx.createOscillator(); k.type = 'sine'; k.frequency.setValueAtTime(78, n2); k.frequency.exponentialRampToValueAtTime(28, n2 + 0.78); const kg = ctx.createGain(); kg.gain.setValueAtTime(0.0001, n2); kg.gain.exponentialRampToValueAtTime(0.58, n2 + 0.05); kg.gain.exponentialRampToValueAtTime(0.0001, n2 + 0.82); k.connect(kg); kg.connect(sfxGain); k.start(n2); k.stop(n2 + 0.9); } catch {} } if (!on) engine.abKick = false;
      } catch { /* ignore */ }
    },
    /** b24: cockpit voice: "MISSILE" and wingman callouts (speech synthesis; cancelled when you leave the app) */
    say(text) {
      if (!sfxOn || held || document.hidden || !("speechSynthesis" in window)) return;
      const key = /^missile/i.test(text) ? "say-msl" : "say";
      if (!gate(key, key === "say-msl" ? 2200 : 6000)) return;
      try { const u = new SpeechSynthesisUtterance(text); u.rate = key === "say-msl" ? 1.25 : 1.05; u.pitch = 0.55; u.volume = 1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* ignore */ }
    },
    warn() { if (!gate("warn", 2000)) return; for (let i = 0; i < 3; i++) { tone({ f0: 620, f1: 480, dur: 0.14, peak: 0.22, type: "sine", a: 0.008, delay: i * 0.28 }); noise({ dur: 0.08, peak: 0.12, type: "bandpass", f0: 1400, q: 1.2, a: 0.004, delay: i * 0.28 }); } },
    pullUp() { if (!gate("pullup", 2400)) return; try { const u = new SpeechSynthesisUtterance("Pull up. Pull up."); u.rate = 1.05; u.pitch = 0.55; u.volume = 1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* ignore */ } },   /* b38: old voice style */
    stall() { if (!gate("stall", 900)) return; for (let i = 0; i < 3; i++) tone({ f0: 740, f1: 520, dur: 0.09, peak: 0.16, type: "sine", a: 0.006, delay: i * 0.12 }); },
    /** b26: landing-gear actuator: electric motor whine that rises while the legs travel, then a heavy mechanical clunk when they lock */
    gearMotor(dur = 1.3, down = true) {
      tone({ f0: down ? 95 : 150, f1: down ? 160 : 90, dur, peak: 0.07, type: "sawtooth", a: 0.08, prio: 2 });
      tone({ f0: down ? 190 : 300, f1: down ? 320 : 180, dur, peak: 0.03, type: "square", a: 0.1, prio: 1 });
      noise({ dur, peak: 0.07, type: "bandpass", f0: 900, f1: 1500, q: 2, a: 0.1 });
      setTimeout(() => this.gearClunk(), dur * 1000);
    },
    gearClunk() { play("clunk", { gain: 1.0, rate: 0.7, prio: 2, lp: 3500 }); tone({ f0: 62, f1: 40, dur: 0.22, peak: 0.45, a: 0.002, prio: 2 }); noise({ dur: 0.06, peak: 0.3, type: "bandpass", f0: 2400, q: 3, a: 0.001 }); },
    /** touchdown: tyre chirp + thud, then a rolling rumble */
    touchdown() { noise({ dur: 0.7, peak: 0.34, type: "highpass", f0: 2600, f1: 1400, a: 0.004, prio: 2 }); tone({ f0: 75, f1: 38, dur: 0.35, peak: 0.5, a: 0.002, prio: 2 }); noise({ dur: 2.6, peak: 0.12, type: "lowpass", f0: 260, f1: 90, a: 0.05 }); },
    /** b26: target-switch lever: crisp two-click detent + rising blip (its own unmistakable sound) */
    tgtSwitch() { noise({ dur: 0.018, peak: 0.78, type: "bandpass", f0: 3200, q: 2.8, a: 0.00022, prio: 2 }); tone({ f0: 1280, f1: 520, dur: 0.062, peak: 0.52, type: "square", a: 0.0006, delay: 0.006, prio: 2 }); tone({ f0: 280, f1: 86, dur: 0.07, peak: 0.34, type: "sine", a: 0.0008, prio: 2 }); tone({ f0: 2140, dur: 0.036, peak: 0.38, type: "triangle", a: 0.0005, delay: 0.026, prio: 2 }); },
    /** ejection seat fire: sharp bang + rocket hiss */
    seatFire() { noise({ dur: 0.18, peak: 0.6, type: "lowpass", f0: 3000, f1: 300, a: 0.001, prio: 2 }); tone({ f0: 90, f1: 30, dur: 0.4, peak: 0.5, a: 0.001, prio: 2 }); noise({ dur: 1.1, peak: 0.25, type: "bandpass", f0: 1400, f1: 3200, q: 0.8, a: 0.04 }); },
    chuteOpen() { noise({ dur: 0.35, peak: 0.4, type: "bandpass", f0: 600, f1: 200, q: 0.7, a: 0.01, prio: 2 }); tone({ f0: 140, f1: 55, dur: 0.3, peak: 0.25, a: 0.004 }); },
    thunder() { noise({ dur: 3.6, peak: 0.62, type: "lowpass", f0: 280, f1: 48, a: 0.12, rate: 0.42 }); tone({ f0: 48, f1: 24, dur: 2.8, peak: 0.32, type: "sine", a: 0.14 }); noise({ dur: 2.2, peak: 0.28, type: "lowpass", f0: 160, f1: 40, a: 0.2, delay: 0.45, rate: 0.38 }); },
    sonicBoom() { if (!gate("boom", 1800)) return; noise({ dur: 0.42, peak: 0.62, type: "lowpass", f0: 1600, f1: 70, a: 0.001, prio: 2 }); tone({ f0: 78, f1: 24, dur: 0.62, peak: 0.5, type: "sine", a: 0.002 }); tone({ f0: 36, f1: 18, dur: 0.9, peak: 0.28, type: "sine", a: 0.01, delay: 0.04 }); },
    crash() {
      duck(0.15, 2.2);
      play("boomA", { gain: 1.0, rate: 0.62, lp: 16000, lp2: 700, prio: 2 }); play("boomB", { gain: 0.9, rate: 0.85, delay: 0.12, prio: 2 });
      play("boomA", { gain: 0.8, rate: 0.75, delay: 0.45, lp: 5000, prio: 2 }); play("boomB", { gain: 0.6, rate: 0.7, delay: 0.9, lp: 3000, prio: 2 });
      tone({ f0: 70, f1: 24, dur: 2.2, peak: 0.5, type: "sine", a: 0.01 });
    },
    flare() {
      // b72: realistic rapid multi-flare salvo (6 staggered crisp ejector pops/crackles + brief magnesium hisses)
      const delays = [0, 0.058, 0.118, 0.182, 0.25, 0.32];
      for (let i = 0; i < delays.length; i++) {
        const d = delays[i], v = 0.85 + (i % 3) * 0.12;
        noise({ dur: 0.045, peak: 0.48 * v, type: "highpass", f0: 1900 + i * 140, a: 0.001, delay: d, prio: 2 });
        tone({ f0: 135 + (i % 2) * 30, f1: 48, dur: 0.075, peak: 0.34 * v, a: 0.002, delay: d, prio: 2 });
        noise({ dur: 0.24, peak: 0.22 * v, type: "bandpass", f0: 1400 + i * 160, f1: 2800, q: 0.85, a: 0.008, delay: d + 0.012, prio: 1 });
      }
      noise({ dur: 0.95, peak: 0.18, type: "highpass", f0: 3000, f1: 1100, a: 0.04, delay: 0.08, prio: 1 });
    },
    hiss() { noise({ dur: 0.9, peak: 0.2, type: "highpass", f0: 4500, f1: 2200, a: 0.03 }); },
    /** subtle rack-reload tick (missile / bomb back in the rack) and empty-rack click; both respect the Effects toggle */
    gift() {
      noise({ dur: 0.16, peak: 0.22, type: "bandpass", f0: 420, f1: 1900, q: 0.7, a: 0.012, prio: 1 });
      noise({ dur: 0.05, peak: 0.32, type: "highpass", f0: 2400, a: 0.001, delay: 0.07, prio: 1 });
      tone({ f0: 480, f1: 140, dur: 0.11, peak: 0.1, type: "sine", a: 0.002, delay: 0.06, prio: 1 });
      this.chime?.();
    },
    chime() {
      if (!gate("chime", 700)) return;
      tone({ f0: 784, dur: 0.18, peak: 0.09, type: "sine", a: 0.008, prio: 1 });
      tone({ f0: 1175, dur: 0.28, peak: 0.08, type: "sine", a: 0.01, delay: 0.09, prio: 1 });
      tone({ f0: 1568, dur: 0.36, peak: 0.06, type: "sine", a: 0.012, delay: 0.18, prio: 1 });
    },
    killConfirm(kind = "kill") {
      if (!gate("killcfm", 180)) return;
      const ace = kind === "ace" || kind === "streak";
      tone({ f0: ace ? 988 : 880, dur: 0.09, peak: 0.22, type: "sine", a: 0.004, prio: 2 });
      tone({ f0: ace ? 1480 : 1318, dur: 0.14, peak: 0.18, type: "triangle", a: 0.005, delay: 0.07, prio: 2 });
      tone({ f0: ace ? 1976 : 1760, dur: 0.22, peak: 0.14, type: "sine", a: 0.006, delay: 0.14, prio: 2 });
      noise({ dur: 0.05, peak: 0.16, type: "highpass", f0: 2400, a: 0.001, prio: 2 });
    },
    rcsPuff() {
      if (!gate("rcs", 90)) return;
      noise({ dur: 0.045, peak: 0.28, type: "highpass", f0: 2800, f1: 1400, a: 0.001, prio: 1 });
      tone({ f0: 420, f1: 180, dur: 0.05, peak: 0.08, type: "sine", a: 0.002, prio: 1 });
    },
    reload(kind = "missile") { if (!gate("rl", 600)) return; tone({ f0: kind === "bomb" ? 330 : 560, dur: 0.1, peak: 0.03, a: 0.02, prio: 0 }); },
    empty() { if (!gate("em", 700)) return; tone({ f0: 200, dur: 0.08, peak: 0.035, prio: 0 }); },
    cool() { if (!gate("cool", 2000)) return; tone({ f0: 760, f1: 980, dur: 0.18, peak: 0.04, a: 0.03 }); },
    whoosh() { noise({ dur: 1.15, peak: 0.34, type: "bandpass", f0: 280, f1: 1800, q: 0.7, a: 0.18 }); tone({ f0: 90, f1: 42, dur: 0.28, peak: 0.18, type: "sine", a: 0.004 }); },
    respawn() { [0, 7, 12, 19].forEach((s, i) => tone({ f0: 659.25 * 2 ** (s / 12), dur: 0.25, peak: 0.09, type: "sine", delay: i * 0.07 })); noise({ dur: 0.6, peak: 0.15, type: "highpass", f0: 6000, a: 0.05 }); },
    /** Cockpit voice "Altitude, altitude, pull up, pull up" (pre-rendered with flite TTS -> audio/pullup.mp3). */
    voicePullUp() {
      if (!sfxOn) return;
      if (!ensure()) return;
      const buf = buffers.get("pullup");
      if (buf) {
        if (ctx.state !== "running") return;
        try {
          const src = ctx.createBufferSource(); src.buffer = buf;
          const g = ctx.createGain(); g.gain.value = 1.1;
          src.connect(g); g.connect(sfxGain); src.start();
          src.onended = () => { try { src.disconnect(); g.disconnect(); } catch { /* ignore */ } };
        } catch { /* ignore */ }
        return;
      }
      if (this._vl) return; this._vl = true;
      load("pullup").then(() => { this._vl = false; }, () => {
        this._vl = false;
        if (!("speechSynthesis" in window)) return;
        try { const u = new SpeechSynthesisUtterance("Altitude, altitude, pull up, pull up"); u.rate = 1.1; u.pitch = 0.7; speechSynthesis.speak(u); } catch { /* ignore */ }
      });
    },
    preloadVoice() { if (ensure()) load("pullup").catch(() => {}); },
    click() {
      try {
        if (!gate("click", 70)) return;
        noise({ dur: 0.012, peak: 0.62, type: "highpass", f0: 3200, f1: 1800, a: 0.0006, prio: 2 });
        tone({ f0: 1480, f1: 420, dur: 0.028, peak: 0.16, type: "triangle", a: 0.0008, prio: 2 });
        tone({ f0: 190, f1: 70, dur: 0.046, peak: 0.28, type: "sine", a: 0.0008, delay: 0.004, prio: 2 });
        noise({ dur: 0.018, peak: 0.30, type: "bandpass", f0: 980, q: 3.4, a: 0.0008, delay: 0.008, prio: 2 });
        tone({ f0: 86, f1: 42, dur: 0.05, peak: 0.18, type: "sine", a: 0.001, delay: 0.01, prio: 2 });
      } catch { /* iOS Safari may reject a click transient */ }
    },
    win() { [0, 4, 7, 12, 16].forEach((s, i) => tone({ f0: 523.25 * 2 ** (s / 12), dur: 0.35, peak: 0.13, type: "sine", delay: i * 0.11 })); this.chime?.(); },
    lose() { [7, 4, 0].forEach((s, i) => tone({ f0: 392 * 2 ** (s / 12), dur: 0.4, peak: 0.12, type: "sine", delay: i * 0.16 })); },
  };
}
