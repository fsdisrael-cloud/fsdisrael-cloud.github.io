/* X-BASS 3.7 Tattoo Studio: full-screen top-down studio table. Both hands rest face-down on brushed steel with live ink;
   pick the hand, placement spots (tap the glowing hotspots too), style (live search), font, lettering and a description. */
(function () {
  "use strict";
  const TT = window.XBassTat37;
  const $ = (id) => document.getElementById(id);
  const S = () => window.XBassSettings33 && XBassSettings33.prefs;
  const SPOTS = [["back", "Back of hand"], ["fingers", "Knuckles"], ["wrist", "Wrist"], ["side", "Side"]];
  const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="tsg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5a6e"/><stop offset="1" stop-color="#7a5cff"/></linearGradient></defs>' +
    '<circle cx="32" cy="32" r="29" fill="#0d1220" stroke="url(#tsg)" stroke-width="3"/>' +
    '<g transform="rotate(-35 32 32)"><rect x="27" y="11" width="10" height="20" rx="3" fill="#cfd6e2"/><rect x="25" y="16" width="14" height="4" rx="1.5" fill="#8a93a3"/>' +
    '<rect x="28.5" y="31" width="7" height="13" rx="2" fill="#9aa3b2"/><path d="M30.6 44h2.8l-1.4 9z" fill="#e8edf5"/></g>' +
    '<path d="M44 40c0 4-3 6.5-6 6.5S32 44 32 40c0-3.6 6-10 6-10s6 6.4 6 10z" fill="url(#tsg)"/></svg>';
  let el = null, cv = null, art = { pluck: null, fret: null }, dirty = true, hot = [], tT = 0;
  function tat() { const P = S(); if (!P.tat) P.tat = Object.assign({}, TT.DEF); return P.tat; }
  function build() {
    el = document.createElement("div"); el.id = "studio37"; el.className = "studio37"; el.hidden = true;
    el.innerHTML =
      '<div class="ts-bg"></div><div class="ts-head">' +
      '<button type="button" class="ts-nav" data-nav="home" aria-label="Home">⌂</button>' +
      '<button type="button" class="ts-nav" data-nav="back" aria-label="Back">‹</button>' +
      '<div class="ts-logo">' + LOGO + '<div><b>TATTOO STUDIO</b><small>X-BASS 3.8 · INK YOUR PLAYING HANDS</small></div></div>' +
      '<button type="button" class="ts-nav ts-gear" data-nav="settings" aria-label="Settings">⚙</button>' +
      '<button type="button" class="ts-done" data-nav="done">Done</button></div>' +
      '<div class="ts-body"><div class="ts-table"><canvas id="ts-cv"></canvas><span class="ts-live">● LIVE</span></div>' +
      '<div class="ts-panel">' +
      '<div class="ts-row"><b>Hand</b><div class="ts-seg" data-k="hand"><button data-v="fret">Fretting</button><button data-v="pluck">Plucking</button><button data-v="both">Both</button></div></div>' +
      '<div class="ts-row"><b>Place</b><div class="ts-chips" id="ts-spots">' + SPOTS.map((s) => '<button data-spot="' + s[0] + '">' + s[1] + "</button>").join("") + "</div></div>" +
      '<div class="ts-row ts-col"><label class="ts-search"><i aria-hidden="true"></i><input id="ts-q" type="search" placeholder="Search style: rose, skull, dragon…" autocomplete="off" enterkeyhint="search"></label>' +
      '<div class="ts-styles" id="ts-styles"></div></div>' +
      '<div class="ts-row"><b>Font</b><div class="ts-seg ts-fonts" data-k="font">' + Object.keys(TT.FONTS).map((k) => '<button data-v="' + k + '" style="font-family:' + TT.FONTS[k].css.replace(/"/g, "&quot;") + '">' + TT.FONTS[k].name + "</button>").join("") + "</div></div>" +
      '<div class="ts-row"><b>Letters</b><input id="ts-text" class="ts-in" maxlength="14" placeholder="Lettering, e.g. BASS or Nia" autocomplete="off"></div>' +
      '<div class="ts-row"><b>Idea</b><input id="ts-desc" class="ts-in" maxlength="60" placeholder="Describe it: small rose with thorns…" autocomplete="off"></div>' +
      '<div class="ts-row ts-foot"><b>Ink</b><div class="ts-seg" data-k="tats"><button data-v="on">On</button><button data-v="off">Off</button></div><span class="ts-hint">Tap the glowing spots on the hands</span></div>' +
      "</div></div>";
    document.getElementById("app").appendChild(el);
    cv = $("ts-cv");
    el.addEventListener("click", onClick);
    el.addEventListener("input", onInput);
    cv.addEventListener("pointerdown", onTap);
    window.addEventListener("resize", () => { if (!el.hidden) { dirty = true; draw(); } });
  }
  function styles() {
    const q = $("ts-q").value, t = tat();
    let list = TT.match(q);
    if (!list.length) list = TT.STYLES.slice(0, 6);
    const box = $("ts-styles");
    box.innerHTML = list.slice(0, 9).map((s) => '<button data-style="' + s.id + '"' + (t.style === s.id ? ' class="on"' : "") + '><canvas width="44" height="44" data-ico="' + s.id + '"></canvas>' + (s.short || s.name) + "</button>").join("");
    box.querySelectorAll("canvas").forEach((c) => {
      const x = c.getContext("2d"); x.translate(22, 22); x.fillStyle = x.strokeStyle = "#e9eef7"; TT.motif(x, c.dataset.ico, 14);
    });
  }
  function refresh() {
    const P = S(), t = tat();
    el.querySelectorAll(".ts-seg").forEach((sg) => {
      const k = sg.dataset.k, v = k === "tats" ? (P.tats ? "on" : "off") : t[k];
      sg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    });
    el.querySelectorAll("[data-spot]").forEach((b) => b.classList.toggle("on", t.spots.indexOf(b.dataset.spot) >= 0));
    el.querySelectorAll("[data-style]").forEach((b) => b.classList.toggle("on", b.dataset.style === t.style));
    if (document.activeElement !== $("ts-text")) $("ts-text").value = t.text || "";
    if (document.activeElement !== $("ts-desc")) $("ts-desc").value = t.desc || "";
  }
  function commit(now) {
    clearTimeout(tT);
    const go = () => { XBassSettings33.apply(); if (XBassSettings33.refresh) XBassSettings33.refresh(); dirty = true; draw(); };
    if (now) go(); else tT = setTimeout(go, 260);
  }
  function onClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    const P = S(), t = tat();
    if (b.dataset.nav) {
      const n = b.dataset.nav; close();
      if (n === "home") { if (window.XBassSettings33) XBassSettings33.close(); if (window.XBass && XBass.home) XBass.home(); }
      else if (n === "done") { if (window.XBassSettings33) XBassSettings33.close(); }
      return;
    }
    if (b.parentNode.classList.contains("ts-seg")) {
      const k = b.parentNode.dataset.k;
      if (k === "tats") P.tats = b.dataset.v === "on"; else t[k] = b.dataset.v;
    } else if (b.dataset.spot) {
      const i = t.spots.indexOf(b.dataset.spot); if (i >= 0) t.spots.splice(i, 1); else t.spots.push(b.dataset.spot);
      P.tats = true;
    } else if (b.dataset.style) { t.style = b.dataset.style; P.tats = true; }
    else return;
    refresh(); commit(true);
  }
  function onInput(e) {
    const i = e.target, t = tat();
    if (i.id === "ts-q") { styles(); const m = TT.match(i.value); if (m.length && i.value.trim()) { t.style = m[0].id; S().tats = true; refresh(); commit(false); } return; }
    if (i.id === "ts-text") { t.text = i.value; S().tats = true; commit(false); }
    if (i.id === "ts-desc") { t.desc = i.value; S().tats = true; commit(false); }
  }
  function layout() {
    const host = cv.parentNode, dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = host.clientWidth, h = host.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + "px"; cv.style.height = h + "px"; }
    return { w: w, h: h, dpr: dpr };
  }
  function draw() {
    if (!el || el.hidden || !window.XBassStage33 || !XBassStage33.handArt) return;
    if (!XBassStage33.ready()) { setTimeout(draw, 200); return; }
    if (dirty) { art.pluck = XBassStage33.handArt("pluck", 0.5); art.fret = XBassStage33.handArt("fret", 0.5); dirty = false; }
    const L = layout(), x = cv.getContext("2d");
    x.setTransform(L.dpr, 0, 0, L.dpr, 0, 0); x.clearRect(0, 0, L.w, L.h);
    const sp = XBassStage33.artSpots(), box = sp.box, bw = box[2] - box[0], bh = box[3] - box[1];
    // hands rest fingers-up (toward the artist), forearms toward you; left = fretting, right = plucking
    // the table sits left of the panel: hands rest on it, fingertips toward the artist, forearms off the near edge
    const hS = Math.min((L.h * 0.86) / (bh * 0.5), (L.w * 0.36) / (bw * 0.5));
    const t = tat(), P = S(); hot = [];
    [["fret", L.w * 0.53], ["pluck", L.w * 0.82]].forEach(function (q) {
      const im = art[q[0]]; if (!im) return;
      const W = im.width * hS, H = im.height * hS, cx = q[1], cy = L.h - H / 2 + H * 0.06;
      const rot = q[0] === "pluck" ? Math.PI + 0.06 : Math.PI - 0.06;
      x.save(); x.translate(cx, cy); x.rotate(rot);
      // contact shadow on the steel + soft ambient occlusion
      x.save(); x.filter = "blur(" + Math.max(2, 9 * hS * 2).toFixed(1) + "px)"; x.globalAlpha = 0.6; x.drawImage(shadowOf(q[0], im), -W / 2 - 6, -H / 2 - 10, W, H); x.restore();
      x.drawImage(im, -W / 2, -H / 2, W, H);
      // hotspots for this hand
      const on = P.tats && (t.hand === "both" || t.hand === q[0]);
      SPOTS.forEach(function (s) {
        let p = sp[s[0]]; if (!p) return;
        let px = (p[0] - box[0]) / bw, py = (p[1] - box[1]) / bh;
        if (q[0] === "fret") px = 1 - px;
        const lx = -W / 2 + px * W, ly = -H / 2 + py * H;
        const gx = cx + Math.cos(rot) * lx - Math.sin(rot) * ly, gy = cy + Math.sin(rot) * lx + Math.cos(rot) * ly;
        hot.push({ x: gx, y: gy, spot: s[0], hand: q[0] });
        const sel = on && t.spots.indexOf(s[0]) >= 0;
        x.save(); x.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
        if (gy > 4 && gy < L.h - 4) {
          x.globalAlpha = sel ? 0.95 : 0.6;
          x.strokeStyle = sel ? "#ff4d6a" : "rgba(255,255,255,.85)"; x.lineWidth = 2; x.setLineDash(sel ? [] : [3, 3]);
          x.beginPath(); x.arc(gx, gy, 11, 0, 7); x.stroke();
          x.fillStyle = sel ? "#ff4d6a" : "rgba(255,255,255,.9)"; x.beginPath(); x.arc(gx, gy, 3, 0, 7); x.fill();
        }
        x.restore();
      });
      x.restore();
    });
  }
  const shc = {};
  function shadowOf(k, im) {
    let c = shc[k];
    if (!c || c.src !== im) { c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const y = c.getContext("2d"); y.drawImage(im, 0, 0); y.globalCompositeOperation = "source-in"; y.fillStyle = "#0a0c10"; y.fillRect(0, 0, c.width, c.height); c.src = im; shc[k] = c; }
    return c;
  }
  function onTap(e) {
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    let best = null, bd = 26;
    hot.forEach((h) => { const d = Math.hypot(h.x - px, h.y - py); if (d < bd) { bd = d; best = h; } });
    if (!best) return;
    const t = tat(), P = S();
    const i = t.spots.indexOf(best.spot);
    if (i >= 0 && (t.hand === "both" || t.hand === best.hand)) t.spots.splice(i, 1); else if (i < 0) t.spots.push(best.spot);
    if (t.hand !== "both" && t.hand !== best.hand) t.hand = "both";
    P.tats = true; refresh(); commit(true);
  }
  function open() {
    if (!el) build();
    el.hidden = false; styles(); refresh(); dirty = true;
    requestAnimationFrame(draw);
  }
  function close() { if (el) el.hidden = true; }
  window.XBassStudio37 = { open: open, close: close, redraw: function () { dirty = true; draw(); } };
})();
