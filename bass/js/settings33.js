/* X-BASS 3.3 Settings v2: player & hands, guitar design (live tint), app preferences. */
(function () {
  "use strict";
  const KEY = "xbass.prefs33";
  const DEF = {
    body: "", guard: "", neck: "", matchHead: false, nail: "#d0101c", gloss: true, skin: 1, hand: "right",
    rings: false, autoSlap: true, slap: false, maker: "fender", pickup: "pj",
    notation: "std", lyrics: true, numbers: true, glow: true, metronome: false, countIn: 0,
    mix: 1, overlay: true, latency: 0
  };
  let P = Object.assign({}, DEF);
  try { Object.assign(P, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  window.XBassPrefs33 = P;
  const MAKERS = {
    fender: { name: "Fender", sub: "P/J · 4 in line", body: "", guard: "", neck: "" },
    musicman: { name: "Music Man", sub: "colour preset", body: "#17171b", guard: "#f1f1f1", neck: "#8d939c" },
    ibanez: { name: "Ibanez", sub: "colour preset", body: "#1d3f8f", guard: "#121318", neck: "#3a2c25" },
    rick: { name: "Rickenbacker", sub: "colour preset", body: "#b3121b", guard: "#f3efe4", neck: "#2c1f18" }
  };
  const SKINS = ["#f6dccb", "#e9b896", "#c98e66", "#9a6447", "#6b4430"];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function apply() {
    if (window.XBassStage33) XBassStage33.setLook({
      body: P.body, guard: P.guard, neck: P.neck, matchHead: P.matchHead, nail: P.nail, gloss: P.gloss,
      skin: P.skin, numbers: P.numbers, glow: P.glow, slap: P.slap, autoSlap: P.autoSlap, rings: P.rings
    });
    const v = $("view-play");
    if (v) {
      v.classList.toggle("no-lyrics", !P.lyrics);
      v.classList.toggle("no-overlay", !P.overlay);
      v.classList.toggle("lefty", P.hand === "left");
    }
    if (window.XBass && XBass.setVolume) XBass.setVolume(P.mix);
    save();
  }
  /* ---------- audio: metronome + count-in ---------- */
  let ac = null;
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac && ac.state === "suspended") ac.resume();
    return ac;
  }
  function click(at, accent) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = "square"; o.frequency.value = accent ? 1760 : 1180;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(accent ? 0.35 : 0.22, at + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    o.connect(g); g.connect(a.destination); o.start(at); o.stop(at + 0.06);
  }
  let lastBeat = null;
  function tick(t, playing, beat, origin) {
    if (!P.metronome || !playing) { lastBeat = null; return; }
    const b = Math.floor((t - origin) / beat + 1e-4);
    if (lastBeat !== null && b !== lastBeat && b >= 0) { const a = audio(); if (a) click(a.currentTime + 0.005, ((b % 4) + 4) % 4 === 0); }
    lastBeat = b;
  }
  let counting = false;
  function countIn(bpm, cb) {
    const bars = P.countIn | 0;
    if (!bars || counting) return false;
    const a = audio(); if (!a) return false;
    counting = true;
    const beat = 60 / bpm, n = bars * 4, t0 = a.currentTime + 0.08;
    for (let i = 0; i < n; i++) click(t0 + i * beat, i % 4 === 0);
    setTimeout(() => { counting = false; cb(); }, (0.08 + n * beat) * 1000 - 20);
    return true;
  }
  /* ---------- UI ---------- */
  function seg(name, opts, val) {
    return '<div class="s3-seg" data-k="' + name + '">' + opts.map((o) => '<button type="button" data-v="' + o[0] + '"' + (String(val) === String(o[0]) ? ' class="on"' : "") + ">" + o[1] + "</button>").join("") + "</div>";
  }
  function tog(name, val) { return '<button type="button" class="s3-tog' + (val ? " on" : "") + '" data-t="' + name + '" aria-pressed="' + (val ? "true" : "false") + '"><i></i></button>'; }
  function row(label, ctl, sub) { return '<div class="s3-row"><div><b>' + label + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</div>" + ctl + "</div>"; }
  function color(name, label, val, fallback) {
    return '<label class="s3-col"><span>' + label + '</span><input type="color" data-c="' + name + '" value="' + (val || fallback) + '"><em>' + (val ? val.toUpperCase() : "Original") + "</em>" + '<button type="button" class="s3-reset" data-r="' + name + '">↺</button></label>';
  }
  function build() {
    const el = document.createElement("div");
    el.id = "set33"; el.className = "set33"; el.hidden = true;
    el.innerHTML =
      '<div class="s3-head"><button type="button" class="s3-back" data-x="1" aria-label="Back">‹</button>' +
      '<div class="s3-title"><span class="s3-gear" aria-hidden="true">⚙</span><h2>Settings</h2><small>X-BASS 3.3 · Player &amp; rig profile</small></div>' +
      '<button type="button" class="s3-done" data-x="1">Done</button></div>' +
      '<div class="s3-grid">' +
      '<section class="s3-card"><h3>Player &amp; Hands</h3>' +
      row("Skin tone", '<div class="s3-sw">' + SKINS.map((c, i) => '<button type="button" data-skin="' + i + '" style="background:' + c + '"' + (P.skin === i ? ' class="on"' : "") + "></button>").join("") + "</div>") +
      row("Nail color", seg("gloss", [[true, "Gloss"], [false, "Matte"]], P.gloss)) +
      '<div class="s3-row s3-wide">' + color("nail", "Nails", P.nail, "#d0101c") + "</div>" +
      row("Playing hand", seg("hand", [["right", "Right"], ["left", "Left"]], P.hand)) +
      '<h4>Accessories</h4>' + row("Rings", tog("rings", P.rings), "Silver band, fretting ring finger") +
      '<h4>Technique</h4>' + row("Auto slap / finger", tog("autoSlap", P.autoSlap), "Follows T / P notes") + row("Slap mode", tog("slap", P.slap), "Thumb slap on E/A, pop on D/G") +
      "</section>" +
      '<section class="s3-card s3-mid"><h3>Guitar Design</h3>' +
      '<div class="s3-prev"><canvas id="s3-prev" width="640" height="206"></canvas><span class="s3-live">● LIVE PREVIEW</span></div>' +
      '<div class="s3-lbl">Guitar maker</div><div class="s3-makers">' + Object.keys(MAKERS).map((k) => '<button type="button" data-maker="' + k + '"' + (P.maker === k ? ' class="on"' : "") + "><b>" + MAKERS[k].name + "</b><small>" + MAKERS[k].sub + "</small></button>").join("") + "</div>" +
      '<div class="s3-lbl">Pickup design</div><div class="s3-makers">' + [["pj", "P / J", "combo"], ["p", "Split-coil", "soon"], ["jj", "Single-coil J/J", "soon"], ["hb", "Humbucker", "soon"]].map((o) => '<button type="button" data-pickup="' + o[0] + '"' + (o[0] === "pj" ? ' class="on"' : " disabled") + "><b>" + o[1] + "</b><small>" + o[2] + "</small></button>").join("") + "</div>" +
      '<div class="s3-cols">' + color("body", "Body primary", P.body, "#f4a7bf") + color("guard", "Pickguard", P.guard, "#f2f0ec") + color("neck", "Neck / fretboard", P.neck, "#949aa4") + "</div>" +
      row("Matching headstock", tog("matchHead", P.matchHead), "On: headstock follows body colour") +
      "</section>" +
      '<section class="s3-card"><h3>App Preferences</h3>' +
      row("Notation", seg("notation", [["std", "Std"], ["tab", "Tab"], ["both", "Both"]], P.notation)) +
      row("Lyrics lane", tog("lyrics", P.lyrics)) + row("Finger numbers", tog("numbers", P.numbers)) + row("Glow", tog("glow", P.glow)) +
      '<h4>Playback</h4>' + row("Metronome", tog("metronome", P.metronome)) +
      row("Count-in", seg("countIn", [[0, "Off"], [1, "1 bar"], [2, "2 bars"]], P.countIn)) +
      row("Music volume", '<input type="range" min="0" max="1" step="0.05" data-n="mix" value="' + P.mix + '">') +
      row("Video overlay", tog("overlay", P.overlay)) +
      row("Sync &amp; latency", '<div class="s3-step"><button type="button" data-lat="-10">−</button><span id="s3-lat">' + (P.latency > 0 ? "+" : "") + P.latency + ' ms</span><button type="button" data-lat="10">+</button></div>') +
      "</section></div>";
    document.getElementById("app").appendChild(el);
    el.addEventListener("click", onClick);
    el.addEventListener("input", onInput);
    return el;
  }
  function refresh(el) {
    el.querySelectorAll(".s3-seg").forEach((s) => { const k = s.dataset.k; s.querySelectorAll("button").forEach((b) => b.classList.toggle("on", String(P[k]) === b.dataset.v)); });
    el.querySelectorAll(".s3-tog").forEach((b) => { b.classList.toggle("on", !!P[b.dataset.t]); b.setAttribute("aria-pressed", P[b.dataset.t] ? "true" : "false"); });
    el.querySelectorAll("[data-skin]").forEach((b) => b.classList.toggle("on", +b.dataset.skin === P.skin));
    el.querySelectorAll("[data-maker]").forEach((b) => b.classList.toggle("on", b.dataset.maker === P.maker));
    el.querySelectorAll(".s3-col").forEach((l) => { const i = l.querySelector("input"); const k = i.dataset.c; if (P[k]) i.value = P[k]; l.querySelector("em").textContent = P[k] ? P[k].toUpperCase() : "Original"; });
    const lat = $("s3-lat"); if (lat) lat.textContent = (P.latency > 0 ? "+" : "") + P.latency + " ms";
  }
  function onClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    const el = $("set33");
    audio();
    if (b.dataset.x) { close(); return; }
    if (b.parentNode.classList.contains("s3-seg")) {
      const k = b.parentNode.dataset.k; let v = b.dataset.v;
      if (v === "true") v = true; else if (v === "false") v = false; else if (/^\d+$/.test(v)) v = +v;
      P[k] = v;
      if (k === "notation" && window.XBass && XBass.rerender) XBass.rerender();
    } else if (b.dataset.t) P[b.dataset.t] = !P[b.dataset.t];
    else if (b.dataset.skin != null) P.skin = +b.dataset.skin;
    else if (b.dataset.maker) { const m = MAKERS[b.dataset.maker]; P.maker = b.dataset.maker; P.body = m.body; P.guard = m.guard; P.neck = m.neck; }
    else if (b.dataset.r) P[b.dataset.r] = b.dataset.r === "nail" ? "#d0101c" : "";
    else if (b.dataset.lat) P.latency = Math.max(-300, Math.min(300, P.latency + +b.dataset.lat));
    else return;
    refresh(el); apply();
  }
  let tintT = 0;
  function onInput(e) {
    const i = e.target;
    if (i.dataset.c) { P[i.dataset.c] = i.value; refresh($("set33")); clearTimeout(tintT); tintT = setTimeout(apply, 60); }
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
  function open() {
    let el = $("set33") || build();
    refresh(el); el.hidden = false;
    if (!raf) preview();
  }
  function close() {
    const el = $("set33"); if (el) el.hidden = true;
    if (raf) cancelAnimationFrame(raf); raf = 0;
  }
  function boot() {
    const g = $("btn-gear33"); if (g) g.addEventListener("click", open);
    const sheet = document.querySelector("#view-settings .sheet");
    if (sheet && !$("open-rig33")) {
      const b = document.createElement("button");
      b.id = "open-rig33"; b.type = "button"; b.className = "play-go block"; b.textContent = "Player & rig (3.3)";
      b.addEventListener("click", open); sheet.appendChild(b);
    }
    setTimeout(apply, 0);
  }
  window.XBassSettings33 = { open: open, close: close, tick: tick, countIn: countIn, prefs: P, apply: apply };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
