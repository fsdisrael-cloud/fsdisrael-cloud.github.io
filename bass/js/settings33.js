/* X-BASS 3.4 Settings v3: single no-scroll page. Player & hands (Sex, Tattoos on top), guitar design (live tint), app preferences. */
(function () {
  "use strict";
  const KEY = "xbass.prefs33";
  const DEF = {
    sex: "female", tats: true, body: "", guard: "", neck: "", theme: "", matchHead: false, nail: "none", gloss: true, finish: "", skin: 1, hand: "right",
    strings: 4, strAuto: true, hs: "fender", rings: false, bracelet: false, metal: "silver", tat: null, autoSlap: true, slap: false, maker: "fender", pickup: "pj",
    notation: "std", lyrics: true, numbers: true, glow: true, metronome: false, countIn: 0,
    mix: 1, overlay: true, latency: 0, bassAudio: true, synthOverSong: false, bassFinish: "shell",
    ampTone: "vintage", songVol: 1, bassVol: 1
  };
  const AMP_TONES = {
    vintage: "VINTAGE P-BASS",
    slap: "MODERN SLAP",
    rock: "ROCK DRIVE"
  };
  function normTone(v) { return AMP_TONES[v] ? v : "vintage"; }
  function clamp01(v, fallback) {
    const n = +v;
    return isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
  }
  const BASS_FINISH = {
    shell: { label: "Shell Pink", body: "" },
    sunburst: { label: "Classic Sunburst", body: "" },
    jet: { label: "Jet Black", body: "#121418" },
    olympic: { label: "Olympic White", body: "#f3f1ea" }
  };
  function normFinish(v) { return BASS_FINISH[v] ? v : "shell"; }
  /* 3.7: settings are remembered per player ("default" when no player is named); the old global prefs seed them once */
  function curPlayer() { try { const a = JSON.parse(localStorage.getItem("xbass.v1") || "null"); return (a && a.current) || ""; } catch (e) { return ""; } }
  const pkey = (name) => KEY + "@" + (name || "default");
  let who = curPlayer();
  function readProfile(name) {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(pkey(name)) || "null"); } catch (e) {}
    if (!d) { try { d = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {} }
    return d && typeof d === "object" ? d : {};
  }
  let P = Object.assign({}, DEF);
  Object.assign(P, readProfile(who));
  if ([4, 5, 6].indexOf(+P.strings) < 0) P.strings = 4;
  if (P.strAuto == null) P.strAuto = +P.strings === 4;   // 3.8: a 3.7 manual 5/6 pick stays locked
  if (!P.tat && window.XBassTat37) P.tat = Object.assign({}, XBassTat37.DEF);
  if (!P.finish) P.finish = P.gloss === false ? "matte" : "gloss";   // 3.6: finish replaces the old gloss toggle
  P.bassFinish = normFinish(P.bassFinish);
  P.ampTone = normTone(P.ampTone);
  P.songVol = clamp01(P.songVol != null ? P.songVol : P.mix, 1);
  P.bassVol = clamp01(P.bassVol, 1);
  P.mix = P.songVol;
  if (!P.nail || P.nail === "#d0101c") P.nail = "none";
  window.XBassPrefs33 = P;
  const MAKERS = {
    fender: { name: "Fender", sub: "4 in line", body: "", guard: "", neck: "" },
    musicman: { name: "Music Man", sub: "colour preset", body: "#17171b", guard: "#f1f1f1", neck: "#8d939c" },
    ibanez: { name: "Ibanez", sub: "colour preset", body: "#1d3f8f", guard: "#121318", neck: "#3a2c25" },
    rick: { name: "Rickenbacker", sub: "colour preset", body: "#b3121b", guard: "#f3efe4", neck: "#2c1f18" }
  };
  const SKINS = ["#f6dccb", "#e9b896", "#c98e66", "#9a6447", "#6b4430"];
  function save() { try { localStorage.setItem(pkey(who), JSON.stringify(P)); localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} }
  function loadProfile(name) {
    who = name || "";
    let d = null;
    try { d = JSON.parse(localStorage.getItem(pkey(who)) || "null"); } catch (e) {}
    Object.keys(P).forEach((k) => { delete P[k]; });
    Object.assign(P, DEF, d && typeof d === "object" ? d : {});
    if ([4, 5, 6].indexOf(+P.strings) < 0) P.strings = 4;
    if (d && d.strAuto == null) P.strAuto = +P.strings === 4;
    if (!P.tat && window.XBassTat37) P.tat = Object.assign({}, XBassTat37.DEF);
    if (!P.finish) P.finish = P.gloss === false ? "matte" : "gloss";
    P.bassFinish = normFinish(P.bassFinish);
    P.ampTone = normTone(P.ampTone);
    P.songVol = clamp01(P.songVol != null ? P.songVol : P.mix, 1);
    P.bassVol = clamp01(P.bassVol, 1);
    P.mix = P.songVol;
    if (!P.nail || P.nail === "#d0101c") P.nail = "none";
    const el = $("set33"); if (el) refresh(el);
    apply();
  }
  function $(id) { return document.getElementById(id); }
  function apply() {
    if (window.XBassStage33) XBassStage33.setLook({
      body: P.body || (BASS_FINISH[normFinish(P.bassFinish)] || {}).body || "", guard: P.guard, neck: P.neck, theme: P.theme, matchHead: P.matchHead, nail: P.nail, gloss: P.finish !== "matte", finish: P.finish, bassFinish: normFinish(P.bassFinish),
      skin: P.skin, numbers: P.numbers, glow: P.glow, slap: P.slap, autoSlap: P.autoSlap, rings: P.rings, bracelet: P.bracelet, metal: P.metal, tat: P.tat,
      sex: P.sex === "male" ? "male" : "female", tats: !!P.tats
    });
    const v = $("view-play");
    themeUI(v);
    if (v) {
      v.classList.toggle("no-lyrics", !P.lyrics);
      v.classList.toggle("no-overlay", !P.overlay);
      v.classList.toggle("lefty", P.hand === "left");
    }
    P.songVol = clamp01(P.songVol != null ? P.songVol : P.mix, 1);
    P.bassVol = clamp01(P.bassVol, 1);
    P.mix = P.songVol;
    P.ampTone = normTone(P.ampTone);
    if (window.XBass && XBass.setVolume) XBass.setVolume(P.songVol);
    try {
      if (window.XBassSynth40) {
        if (XBassSynth40.setBassVolume) XBassSynth40.setBassVolume(P.bassVol);
        if (XBassSynth40.setTone) XBassSynth40.setTone(P.ampTone);
      }
    } catch (e) {}
    save();
  }
  // 3.5: theme colour tints the stage background (via the stage tint) and the play-view backdrop
  function shade(hexc, k) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hexc || ""); if (!m) return null;
    const v = parseInt(m[1], 16), c = [v >> 16 & 255, v >> 8 & 255, v & 255].map((x) => Math.max(0, Math.min(255, Math.round(x * k))));
    return "rgb(" + c.join(",") + ")";
  }
  function themeUI(v) {
    if (!v) return;
    v.style.background = P.theme ? "radial-gradient(120% 90% at 55% 45%, " + shade(P.theme, 1.25) + " 0%, " + shade(P.theme, 0.8) + " 55%, " + shade(P.theme, 0.4) + " 100%)" : "";
  }
  const SW = {
    body: [["", "#f4a7bf"], ["#17171b", 0], ["#f1f1f1", 0], ["#1d3f8f", 0], ["#b3121b", 0], ["#1f6b4a", 0]],
    guard: [["", "#f2f0ec"], ["#121318", 0], ["#f3efe4", 0], ["#c8a24a", 0], ["#3a6fd8", 0], ["#b3121b", 0]],
    neck: [["", "#949aa4"], ["#2c1f18", 0], ["#c89a5b", 0], ["#3a2c25", 0], ["#8d939c", 0], ["#e7d3a8", 0]],
    theme: [["", "#9abed8"], ["#1d4ed8", 0], ["#0a0a0d", 0], ["#2a1740", 0], ["#10301f", 0], ["#3a1018", 0], ["#14343f", 0]]
  };
  function swRow(name, label) {
    const cur = P[name] || "";
    const known = SW[name].some((o) => o[0].toLowerCase() === cur.toLowerCase());
    return '<div class="s3-swrow" data-sr="' + name + '"><b>' + label + "</b><div class=\"s3-sw2\">" +
      SW[name].map((o) => '<button type="button" data-sw="' + name + '" data-val="' + o[0] + '" aria-label="' + label + " " + (o[0] || "original") + '" style="background:' + (o[0] || o[1]) + '"' + (cur.toLowerCase() === o[0] ? ' class="on"' : "") + "></button>").join("") +
      '<label class="s3-cc' + (cur && !known ? " on" : "") + '"><input type="color" data-c="' + name + '" value="' + (cur || SW[name][0][1]) + '" aria-label="' + label + ' custom colour"></label></div></div>';
  }
  /* ---------- audio: metronome + count-in ---------- */
  let ac = null;
  function audio() {
    try { if (window.XBassAudioUnlock && XBassAudioUnlock.session) XBassAudioUnlock.session(); else if ("audioSession" in navigator) navigator.audioSession.type = "playback"; } catch (e) {}
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac && (ac.state === "suspended" || ac.state === "interrupted")) ac.resume();
    return ac;
  }
  function click(at, accent) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = "triangle"; o.frequency.value = accent ? 1680 : 1120;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(accent ? 0.38 : 0.24, at + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.055);
    o.connect(g); g.connect(a.destination); o.start(at); o.stop(at + 0.06);
    const n = Math.max(1, Math.floor(a.sampleRate * 0.02));
    const buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4);
    const src = a.createBufferSource(); src.buffer = buf;
    const bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = accent ? 2400 : 1750; bp.Q.value = 1.4;
    const ng = a.createGain(); ng.gain.setValueAtTime(accent ? 0.22 : 0.14, at); ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
    src.connect(bp); bp.connect(ng); ng.connect(a.destination); src.start(at); src.stop(at + 0.032);
  }
  let lastBeat = null;
  function tick(t, playing, beat, origin) {
    if (!P.metronome || !playing) { lastBeat = null; return; }
    const b = Math.floor((t - origin) / beat + 1e-4);
    if (lastBeat !== null && b !== lastBeat && b >= 0) { const a = audio(); if (a) click(a.currentTime + 0.005, ((b % 4) + 4) % 4 === 0); }
    lastBeat = b;
  }
  let counting = false;
  function hatAt(delay, accent) {
    try {
      if (window.XBassSynth40 && XBassSynth40.unlock) XBassSynth40.unlock();
      if (window.XBassSynth40 && XBassSynth40.drum) { XBassSynth40.drum("hat", delay); return; }
    } catch (e) {}
    const a = audio(); if (!a) return;
    const at = a.currentTime + Math.max(0, delay || 0);
    const n = Math.max(1, Math.floor(a.sampleRate * 0.05));
    const buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
    const src = a.createBufferSource(); src.buffer = buf;
    const hp = a.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 7200;
    const bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 9800; bp.Q.value = 1.1;
    const g = a.createGain();
    g.gain.setValueAtTime(accent ? 0.28 : 0.18, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(a.destination);
    src.start(at); src.stop(at + 0.055);
  }
  function countIn(bpm, cb) {
    const on = (P.countIn | 0) > 0;
    if (!on || counting) return false;
    const a = audio(); if (!a) return false;
    counting = true;
    const beat = 60 / (bpm || 96), n = 4, t0 = 0.08;
    for (let i = 0; i < n; i++) hatAt(t0 + i * beat, i === 0);
    setTimeout(() => { counting = false; cb(); }, (t0 + n * beat) * 1000 - 20);
    return true;
  }
  /* ---------- UI ---------- */
  function seg(name, opts, val) {
    return '<div class="s3-seg" data-k="' + name + '">' + opts.map((o) => '<button type="button" data-v="' + o[0] + '"' + (String(val) === String(o[0]) ? ' class="on"' : "") + ">" + o[1] + "</button>").join("") + "</div>";
  }
  function tog(name, val) { return '<button type="button" class="s3-tog' + (val ? " on" : "") + '" data-t="' + name + '" aria-pressed="' + (val ? "true" : "false") + '"><i></i></button>'; }
  function row(label, ctl, sub) { return '<div class="s3-row"><div><b>' + label + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</div>" + ctl + "</div>"; }
  function color(name, label, val, fallback) {
    return '<label class="s3-col">' + (label ? "<span>" + label + "</span>" : "") + '<input type="color" data-c="' + name + '" value="' + (val || fallback) + '"><em>' + (val ? val.toUpperCase() : "Original") + "</em>" + '<button type="button" class="s3-reset" data-r="' + name + '">↺</button></label>';
  }
  // 3.6 nail picker: "Natural" (no polish) first, polish presets, full custom colour, then the finish
  const NAILS = ["#1a4fd6", "#0d0d10", "#d9a08c", "#f3efe8"];
  function ampToneRow() {
    const cur = normTone(P.ampTone);
    return '<div class="s3-amptone" data-sr="ampTone"><b>Amp Tone</b><div class="s3-amppills">' +
      Object.keys(AMP_TONES).map((k) => '<button type="button" data-amptone="' + k + '" aria-label="' + AMP_TONES[k] + '"' + (cur === k ? ' class="on"' : "") + ">" + AMP_TONES[k] + "</button>").join("") +
      "</div></div>";
  }
  function mixRow(label, key, val) {
    const pct = Math.round(clamp01(val, 1) * 100);
    return '<div class="s3-row s3-mixrow"><div><b>' + label + '</b></div><div class="s3-mixctl"><input type="range" min="0" max="100" step="1" data-vol="' + key + '" value="' + pct + '" aria-label="' + label + '"><em data-volpct="' + key + '">' + pct + "%</em></div></div>";
  }
  function bassFinishRow() {
    const cur = normFinish(P.bassFinish);
    const sw = {
      shell: "#f4a7bf",
      sunburst: "radial-gradient(circle at 50% 45%, #e8b03e 0 28%, #c45a18 52%, #5a220e 78%, #1a0c08 100%)",
      jet: "#121418",
      olympic: "#f3f1ea"
    };
    return '<div class="s3-swrow s3-bassfin" data-sr="bassFinish"><b>Bass Finish</b><div class="s3-sw2">' +
      Object.keys(BASS_FINISH).map((k) => '<button type="button" data-bassfinish="' + k + '" aria-label="' + BASS_FINISH[k].label + '" title="' + BASS_FINISH[k].label + '" style="background:' + sw[k] + '"' + (cur === k ? ' class="on"' : "") + "></button>").join("") +
      "</div></div>";
  }
  function nailRow() {
    const cur = (P.nail || "").toLowerCase(), known = cur === "none" || NAILS.indexOf(cur) >= 0;
    return '<div class="s3-swrow s3-nails" data-sr="nail"><b>Nails</b><div class="s3-sw2">' +
      '<button type="button" class="s3-nat' + (cur === "none" ? " on" : "") + '" data-sw="nail" data-val="none" aria-label="No polish (natural nails)"><i></i>Natural</button>' +
      NAILS.map((c) => '<button type="button" data-sw="nail" data-val="' + c + '" aria-label="Nail polish ' + c + '" style="background:' + c + '"' + (cur === c ? ' class="on"' : "") + "></button>").join("") +
      '<label class="s3-cc' + (!known ? " on" : "") + '"><input type="color" data-c="nail" value="' + (cur && cur !== "none" ? cur : "#1a4fd6") + '" aria-label="Nail polish custom colour"></label></div></div>' +
      '<div class="s3-fin">' + seg("finish", [["gloss", "Gloss"], ["matte", "Matte"], ["chipped", "Chipped"], ["pattern", "Pattern"]], P.finish) + "</div>";
  }
  function strSub() {
    const S = window.XBassStrings37, n = S ? S.n() : 4;
    return (P.strAuto !== false ? n + " (Auto) · " : n + " locked · ") + (n === 4 ? "E-A-D-G" : n === 5 ? "B-E-A-D-G" : "B-E-A-D-G-C");
  }
  // 3.8: the Auto pill shows the count it picked for the loaded song, e.g. "Auto 4"
  function autoLbl() { const S = window.XBassStrings37; return "Auto" + (P.strAuto !== false && S ? ' <i class="s3-autoN">' + S.n() + "</i>" : ""); }
  function curModel() { return MAKERS[P.maker] ? P.maker : MAKERS[P.hs] ? P.hs : "fender"; }
  function makerSub(k) { return window.XBassHead38 ? XBassHead38.label(k, window.XBassStrings37 ? XBassStrings37.n() : 4) : MAKERS[k].sub; }
  function mini(label, name) { return '<div class="s3-mini"><b>' + label + "</b>" + tog(name, P[name]) + "</div>"; }
  function build() {
    const el = document.createElement("div");
    el.id = "set33"; el.className = "set33"; el.hidden = true;
    el.innerHTML =
      '<div class="s3-head"><button type="button" class="s3-back nav-btn nav-chip" data-x="1" aria-label="Back"><span>← BACK</span></button>' +
      '<button type="button" class="nav-btn nav-chip" data-nav="home" data-s3home="1" aria-label="Home"><span>⌂ HOME</span></button>' +
      '<div class="s3-title"><span class="s3-gear" aria-hidden="true">⚙</span><h2>Settings</h2><small>X-BASS 5.3.6 · Player &amp; rig profile</small></div>' +
      '<button type="button" class="play-go" data-tuner="1">TUNER</button>' +
      '<button type="button" class="s3-done" data-x="1">Done</button></div>' +
      '<div class="s3-grid">' +
      '<section class="s3-card"><h3>Player &amp; Hands</h3>' +
      row("Hands", seg("sex", [["female", "Female"], ["male", "Male"]], P.sex)) +
      row("Tattoos", '<div class="s3-tatctl">' + seg("tats", [[true, "On"], [false, "Off"]], P.tats) + '<button type="button" class="s3-studio" data-studio="1"><i aria-hidden="true"></i>Studio</button></div>') +
      row("Accessories", '<div class="s3-chips"><button type="button" class="s3-chip' + (P.rings ? " on" : "") + '" data-chip="rings"><i class="ic-ring"></i>Rings</button><button type="button" class="s3-chip' + (P.bracelet ? " on" : "") + '" data-chip="bracelet"><i class="ic-brace"></i>Bracelets</button></div>') +
      row("Skin tone", '<div class="s3-sw">' + SKINS.map((c, i) => '<button type="button" data-skin="' + i + '" style="background:' + c + '"' + (P.skin === i ? ' class="on"' : "") + "></button>").join("") + "</div>") +
      nailRow() +
      row("Playing hand", seg("hand", [["right", "Right"], ["left", "Left"]], P.hand)) +
      '<div class="s3-tri s3-duo">' + mini("Slap mode", "slap") + mini("Auto slap", "autoSlap") + "</div>" +
      '<div class="s3-tri" id="s3-learn">' +
        '<button type="button" class="s3-chip" data-learn="finger">FINGER</button>' +
        '<button type="button" class="s3-chip" data-learn="pick">PICK</button>' +
        '<button type="button" class="s3-chip" data-learn="slap">SLAP</button>' +
        '<button type="button" class="s3-chip" data-learn="zoom">ZOOM</button>' +
        '<button type="button" class="s3-chip" data-learn="slow">SLOW-MO</button>' +
      "</div>" +
      '<div class="s3-lbl">Play tools</div>' +
      '<div class="s3-playtools">' +
        '<button type="button" data-tool="start">START</button>' +
        '<button type="button" data-tool="finish">FINISH</button>' +
        '<button type="button" data-tool="syncn">SYNC</button>' +
        '<button type="button" data-tool="syncw">LYRIC</button>' +
        '<button type="button" data-tool="back">−10</button>' +
        '<button type="button" data-tool="fwd">+10</button>' +
        '<button type="button" data-tool="loop">LOOP</button>' +
        '<button type="button" data-tool="metro">METRO</button>' +
        '<button type="button" data-mute="guitar">GUITAR</button>' +
        '<button type="button" data-mute="piano">PIANO</button>' +
        '<button type="button" data-mute="vocals">VOCALS</button>' +
        '<button type="button" data-mute="drums">DRUMS</button>' +
      "</div>" +
      "</section>" +
      '<section class="s3-card s3-mid"><h3>Guitar Design</h3>' +
      '<div class="s3-prev"><canvas id="s3-prev" width="640" height="206"></canvas><span class="s3-live">● LIVE PREVIEW</span></div>' +
      bassFinishRow() + ampToneRow() + swRow("body", "Body") + swRow("guard", "Pickguard") + swRow("neck", "Neck") + swRow("theme", "Theme / BG") +
      row("Matching headstock", tog("matchHead", P.matchHead)) +
      '<div class="s3-lbl">Guitar maker</div><div class="s3-makers">' + Object.keys(MAKERS).map((k) => '<button type="button" data-maker="' + k + '"' + (curModel() === k ? ' class="on"' : "") + "><b>" + MAKERS[k].name + "</b><small>" + makerSub(k) + "</small></button>").join("") + "</div>" +
      "</section>" +
      '<section class="s3-card"><h3>App Preferences</h3>' +
      row("Bass strings", seg("strings", [["auto", autoLbl()], [4, "4"], [5, "5"], [6, "6"]], P.strAuto !== false ? "auto" : P.strings), '<span id="s3-strsub">' + strSub() + "</span>") +
      row("Notation", seg("notation", [["std", "Std"], ["tab", "Tab"], ["both", "Both"]], P.notation)) +
      '<div class="s3-tri">' + mini("Lyrics", "lyrics") + mini("Fingers", "numbers") + mini("Glow", "glow") + "</div>" +
      '<div class="s3-tri">' + mini("Metronome", "metronome") + mini("Video", "overlay") + mini("Synth Bass", "synthOverSong") + "</div>" +
      row("4-Beat Count-In", seg("countIn", [[0, "OFF"], [1, "ON"]], (P.countIn | 0) > 0 ? 1 : 0), "Hi-hat count before bar 1 in Learn") +
      '<div class="s3-lbl">Mix Balance</div>' +
      mixRow("Song Volume", "songVol", P.songVol) +
      mixRow("Bass Synth Volume", "bassVol", P.bassVol) +
      row("Sync &amp; latency", '<div class="s3-step"><button type="button" data-lat="-10">−</button><span id="s3-lat">' + (P.latency > 0 ? "+" : "") + P.latency + ' ms</span><button type="button" data-lat="10">+</button></div>') +
      "</section></div>";
    document.getElementById("app").appendChild(el);
    el.addEventListener("click", onClick);
    el.addEventListener("input", onInput);
    return el;
  }
  function refresh(el) {
    el.querySelectorAll(".s3-seg").forEach((s) => { const k = s.dataset.k, cur = k === "strings" && P.strAuto !== false ? "auto" : k === "countIn" ? String((P.countIn | 0) > 0 ? 1 : 0) : String(P[k]); s.querySelectorAll("button").forEach((b) => b.classList.toggle("on", cur === b.dataset.v)); });
    const ss = $("s3-strsub"); if (ss) ss.textContent = strSub();
    const ab = el.querySelector('.s3-seg[data-k="strings"] [data-v="auto"]'); if (ab) ab.innerHTML = autoLbl();
    el.querySelectorAll(".s3-tog").forEach((b) => { b.classList.toggle("on", !!P[b.dataset.t]); b.setAttribute("aria-pressed", P[b.dataset.t] ? "true" : "false"); });
    el.querySelectorAll("[data-skin]").forEach((b) => b.classList.toggle("on", +b.dataset.skin === P.skin));
    el.querySelectorAll("[data-chip]").forEach((b) => b.classList.toggle("on", !!P[b.dataset.chip]));
    el.querySelectorAll("[data-maker]").forEach((b) => { b.classList.toggle("on", b.dataset.maker === curModel()); const sm = b.querySelector("small"); if (sm) sm.textContent = makerSub(b.dataset.maker); });
    el.querySelectorAll("[data-bassfinish]").forEach((b) => b.classList.toggle("on", b.dataset.bassfinish === normFinish(P.bassFinish)));
    el.querySelectorAll("[data-amptone]").forEach((b) => b.classList.toggle("on", b.dataset.amptone === normTone(P.ampTone)));
    el.querySelectorAll("[data-vol]").forEach((inp) => {
      const k = inp.dataset.vol, pct = Math.round(clamp01(P[k], 1) * 100);
      inp.value = String(pct);
      const em = el.querySelector('[data-volpct="' + k + '"]');
      if (em) em.textContent = pct + "%";
    });
    el.querySelectorAll(".s3-col").forEach((l) => { const i = l.querySelector("input"); const k = i.dataset.c; if (P[k]) i.value = P[k]; l.querySelector("em").textContent = P[k] ? P[k].toUpperCase() : "Original"; });
    el.querySelectorAll(".s3-swrow").forEach((r) => {
      if (r.dataset.sr === "bassFinish") return;
      const k = r.dataset.sr, cur = (P[k] || "").toLowerCase(); let known = false;
      r.querySelectorAll("[data-sw]").forEach((b) => { const on = b.dataset.val === cur; if (on) known = true; b.classList.toggle("on", on); });
      const cc = r.querySelector(".s3-cc"); if (!cc) return;
      const inp = cc.querySelector("input"); cc.classList.toggle("on", !!cur && !known); if (cur && cur !== "none") inp.value = cur;
    });
    const lat = $("s3-lat"); if (lat) lat.textContent = (P.latency > 0 ? "+" : "") + P.latency + " ms";
    const tg = window.XBass && XBass.toggles ? XBass.toggles() : { pick: false, zoom: false, slow: false };
    el.querySelectorAll("[data-learn]").forEach((b) => b.classList.toggle("on", !!tg[b.dataset.learn]));
  }
  function onClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    const el = $("set33");
    e.stopPropagation();
    audio();
    if (b.dataset.s3home) { close(); try { if (window.XBass) XBass.home ? XBass.home() : XBass.open("home"); } catch (err) {} return; }
    if (b.dataset.x) { close(); return; }
    if (b.dataset.studio) { if (window.XBassStudio37) XBassStudio37.open(); return; }
    if (b.dataset.tuner) { close(); try { if (window.XBass) XBass.open("tuner"); } catch (err) {} return; }
    if (b.dataset.tool) {
      const map = { start: "btn-focus-a", finish: "btn-focus-b", syncn: "btn-sync-notes", syncw: "btn-sync-lyrics", back: "btn-back", fwd: "btn-fwd", loop: "btn-loop", metro: "btn-metro" };
      const t = document.getElementById(map[b.dataset.tool]);
      if (t) t.click();
      refresh(el); return;
    }
    if (b.dataset.mute) {
      const f = document.querySelector('.fader[data-mute="' + b.dataset.mute + '"]');
      if (f) f.click();
      b.classList.toggle("on", f && f.classList.contains("off"));
      return;
    }
    if (b.dataset.learn && window.XBass) {
      if (b.dataset.learn === "finger" && XBass.toggleFinger) XBass.toggleFinger();
      if (b.dataset.learn === "pick" && XBass.togglePick) XBass.togglePick();
      if (b.dataset.learn === "slap" && XBass.toggleSlap) XBass.toggleSlap();
      if (b.dataset.learn === "zoom" && XBass.toggleZoom) XBass.toggleZoom();
      if (b.dataset.learn === "slow" && XBass.toggleSlow) XBass.toggleSlow();
      refresh(el); return;
    }
    if (b.dataset.chip) { P[b.dataset.chip] = !P[b.dataset.chip]; refresh(el); apply(); return; }
    if (b.dataset.bassfinish) {
      P.bassFinish = normFinish(b.dataset.bassfinish);
      P.body = (BASS_FINISH[P.bassFinish] || {}).body || "";
      P.maker = "";
      refresh(el); apply(); return;
    }
    if (b.dataset.amptone) {
      P.ampTone = normTone(b.dataset.amptone);
      refresh(el); apply(); return;
    }
    if (b.parentNode.classList.contains("s3-seg")) {
      const k = b.parentNode.dataset.k; let v = b.dataset.v;
      if (v === "true") v = true; else if (v === "false") v = false; else if (/^\d+$/.test(v)) v = +v;
      if (k === "strings" && window.XBass && XBass.setStrings) { XBass.setStrings(v); refresh(el); return; }
      if (k === "countIn") v = (v | 0) > 0 ? 1 : 0;
      P[k] = v;
      if (k === "notation" && window.XBass && XBass.rerender) XBass.rerender();
    } else if (b.dataset.t) P[b.dataset.t] = !P[b.dataset.t];
    else if (b.dataset.skin != null) P.skin = +b.dataset.skin;
    else if (b.dataset.sw) { P[b.dataset.sw] = b.dataset.val; if (b.dataset.sw !== "theme" && b.dataset.sw !== "nail") P.maker = ""; if (b.dataset.sw === "body") P.bassFinish = "shell"; }
    else if (b.dataset.maker) { const m = MAKERS[b.dataset.maker]; P.maker = b.dataset.maker; P.hs = b.dataset.maker; P.body = m.body; P.guard = m.guard; P.neck = m.neck; }
    else if (b.dataset.r) P[b.dataset.r] = b.dataset.r === "nail" ? "#1a4fd6" : "";
    else if (b.dataset.lat) P.latency = Math.max(-300, Math.min(300, P.latency + +b.dataset.lat));
    else return;
    refresh(el); apply();
  }
  let tintT = 0;
  function onInput(e) {
    const i = e.target;
    if (i.dataset.c) { P[i.dataset.c] = i.value; if (i.dataset.c !== "theme" && i.dataset.c !== "nail") P.maker = ""; refresh($("set33")); clearTimeout(tintT); tintT = setTimeout(apply, 60); }
    else if (i.dataset.vol) {
      P[i.dataset.vol] = clamp01((+i.value) / 100, 1);
      if (i.dataset.vol === "songVol") P.mix = P.songVol;
      apply();
      const em = $("set33") && $("set33").querySelector('[data-volpct="' + i.dataset.vol + '"]');
      if (em) em.textContent = Math.round(P[i.dataset.vol] * 100) + "%";
    }
    else if (i.dataset.n) { P[i.dataset.n] = +i.value; apply(); }
  }
  let raf = 0;
  function preview() {
    raf = requestAnimationFrame(preview);
    const c = $("s3-prev"), src = window.XBassStage33 && XBassStage33.canvas();
    if (!c || !src || !src.width) return;
    const x = c.getContext("2d");
    x.fillStyle = "#070a12"; x.fillRect(0, 0, c.width, c.height);
    const s = Math.min(c.width / src.width, c.height / src.height) * 1.0;
    const w = src.width * s, h = src.height * s;
    x.drawImage(src, (c.width - w) / 2, (c.height - h) / 2, w, h);
  }
  function overlayGuard(on) {
    const home = $("view-home");
    if (home) home.style.pointerEvents = on ? "none" : "";
    document.documentElement.classList.toggle("s3-open", !!on);
  }
  function open() {
    let el = $("set33") || build();
    refresh(el); el.hidden = false;
    overlayGuard(true);
    if (!raf) preview();
  }
  function close() {
    const el = $("set33"); if (el) el.hidden = true;
    overlayGuard(false);
    if (raf) cancelAnimationFrame(raf); raf = 0;
  }
  function boot() {
    const g = $("btn-gear33"); if (g) g.addEventListener("click", open);
    const sheet = document.querySelector("#view-settings .sheet");
    if (sheet && !$("open-rig33")) {
      const b = document.createElement("button");
      b.id = "open-rig33"; b.type = "button"; b.className = "play-go block"; b.textContent = "Player & rig (3.5)";
      b.addEventListener("click", open); sheet.appendChild(b);
    }
    setTimeout(apply, 0);
  }
  window.XBassSettings33 = { open: open, close: close, tick: tick, countIn: countIn, prefs: P, apply: apply, loadProfile: loadProfile, refresh: function () { const e = $("set33"); if (e) refresh(e); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
