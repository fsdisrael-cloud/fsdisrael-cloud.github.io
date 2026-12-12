/* X-BASS 4.0 Tattoo Studio: full-screen top-down studio table. Both hands rest face-down on brushed steel with live ink.
   4.0: proportional hands with full forearms, 24 high-detail flash designs with instant live search, large back-of-hand
   and forearm pieces you swipe left/right (or tap the arrows) to cycle, and live 10-finger lettering typed upside down
   (artist-facing): left pinky -> right pinky, Space skips a finger, Backspace steps back. Done never leaves a black screen. */
(function () {
  "use strict";
  const TT = window.XBassTat37;
  const $ = (id) => document.getElementById(id);
  const S = () => window.XBassSettings33 && XBassSettings33.prefs;
  const SPOTS = [["back", "Back of hand"], ["fingers", "Fingers"], ["wrist", "Forearm"], ["side", "Side"]];
  const ZWS = "\u200b\u200b";
  const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="tsg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5a6e"/><stop offset="1" stop-color="#7a5cff"/></linearGradient></defs>' +
    '<circle cx="32" cy="32" r="29" fill="#0d1220" stroke="url(#tsg)" stroke-width="3"/>' +
    '<g transform="rotate(-35 32 32)"><rect x="27" y="11" width="10" height="20" rx="3" fill="#cfd6e2"/><rect x="25" y="16" width="14" height="4" rx="1.5" fill="#8a93a3"/>' +
    '<rect x="28.5" y="31" width="7" height="13" rx="2" fill="#9aa3b2"/><path d="M30.6 44h2.8l-1.4 9z" fill="#e8edf5"/></g>' +
    '<path d="M44 40c0 4-3 6.5-6 6.5S32 44 32 40c0-3.6 6-10 6-10s6 6.4 6 10z" fill="url(#tsg)"/></svg>';
  let el = null, cv = null, art = { pluck: null, fret: null }, dirty = true, hot = [], zones = [], arrows = [], fingPts = [], tT = 0;
  let zone = "back", cur = 0, drag = null;
  function tat() {
    const P = S(); if (!P.tat) P.tat = Object.assign({}, TT.DEF);
    const t = P.tat;
    if (!Array.isArray(t.fing)) t.fing = TT.fingers ? TT.fingers(t) : ["", "", "", "", "", "", "", "", "", ""];
    if (!t.styleArm) t.styleArm = "lion";
    return t;
  }
  function build() {
    el = document.createElement("div"); el.id = "studio37"; el.className = "studio37"; el.hidden = true;
    el.innerHTML =
      '<div class="ts-bg"></div><div class="ts-head">' +
      '<button type="button" class="ts-nav" data-tsnav="home" aria-label="Home">⌂</button>' +
      '<button type="button" class="ts-nav" data-tsnav="back" aria-label="Back">‹</button>' +
      '<div class="ts-logo">' + LOGO + '<div><b>TATTOO STUDIO</b><small>X-BASS 4.2 · INK YOUR PLAYING HANDS</small></div></div>' +
      '<button type="button" class="ts-nav ts-gear" data-tsnav="settings" aria-label="Settings">⚙</button>' +
      '<button type="button" class="ts-done" data-tsnav="done">Done</button></div>' +
      '<div class="ts-body"><div class="ts-table"><canvas id="ts-cv"></canvas><span class="ts-live">● LIVE · swipe a tattoo</span></div>' +
      '<div class="ts-panel">' +
      '<div class="ts-row"><b>Hand</b><div class="ts-seg" data-k="hand"><button data-v="fret">Left</button><button data-v="pluck">Right</button><button data-v="both">Both</button></div></div>' +
      '<div class="ts-row"><b>Place</b><div class="ts-chips" id="ts-spots">' + SPOTS.map((s) => '<button data-spot="' + s[0] + '">' + s[1] + "</button>").join("") + "</div></div>" +
      '<div class="ts-row ts-col"><label class="ts-search"><i aria-hidden="true"></i><input id="ts-q" type="search" placeholder="Search: dragon, lion, skull, koi…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><em id="ts-zone">Back of hand</em></label>' +
      '<div class="ts-styles" id="ts-styles"></div></div>' +
      '<div class="ts-row"><b>Font</b><div class="ts-seg ts-fonts" data-k="font">' + Object.keys(TT.FONTS).map((k) => '<button data-v="' + k + '" style="font-family:' + TT.FONTS[k].css.replace(/"/g, "&quot;") + '">' + TT.FONTS[k].name + "</button>").join("") + "</div></div>" +
      '<div class="ts-row"><b>Fingers</b><div class="ts-slots" id="ts-slots">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => '<span data-slot="' + i + '"></span>').join("") +
      '<input id="ts-text" class="ts-type" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" aria-label="Type finger letters"></div>' +
      '<button type="button" class="ts-clr" data-clr="1" aria-label="Clear letters">✕</button></div>' +
      '<div class="ts-row ts-foot"><b>Ink</b><div class="ts-seg" data-k="tats"><button data-v="on">On</button><button data-v="off">Off</button></div><div class="ts-seg ts-ink" data-k="ink"><button data-v="bw">B&amp;W</button><button data-v="color">Color</button></div></div>' +
      "</div></div>";
    document.getElementById("app").appendChild(el);
    cv = $("ts-cv");
    el.addEventListener("click", onClick);
    el.addEventListener("input", onInput);
    const ti = $("ts-text"); ti.value = ZWS;
    ti.addEventListener("focus", () => { setTimeout(() => { try { ti.setSelectionRange(ZWS.length, ZWS.length); } catch (e) {} }, 0); slots(); });
    ti.addEventListener("blur", slots);
    cv.addEventListener("pointerdown", onDown);
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerup", onUp);
    cv.addEventListener("pointercancel", () => { drag = null; });
    window.addEventListener("resize", () => { if (!el.hidden) { dirty = true; draw(); } });
  }
  function icon(c, id) { const x = c.getContext("2d"); x.clearRect(0, 0, c.width, c.height); x.translate(22, 22); x.fillStyle = x.strokeStyle = "#e9eef7"; TT.mode = tat().ink === "color" ? "color" : "bw"; try { TT.motif(x, id, 19); } finally { TT.mode = "bw"; } x.setTransform(1, 0, 0, 1, 0, 0); }
  function curStyle() { const t = tat(); return zone === "wrist" ? t.styleArm : t.style; }
  function styles() {
    const q = $("ts-q").value;
    let list = TT.match(q).filter((s) => s.art);
    if (!list.length) list = TT.STYLES.filter((s) => s.art);
    const box = $("ts-styles"), on = curStyle();
    box.innerHTML = list.slice(0, 9).map((s) => '<button data-style="' + s.id + '"' + (on === s.id ? ' class="on"' : "") + '><canvas width="44" height="44" data-ico="' + s.id + '"></canvas>' + (s.short || s.name) + "</button>").join("");
    box.querySelectorAll("canvas").forEach((c) => icon(c, c.dataset.ico));
  }
  function slots() {
    if (!el) return;
    const t = tat(), focus = document.activeElement === $("ts-text");
    el.querySelectorAll("[data-slot]").forEach((s) => { const i = +s.dataset.slot; s.textContent = t.fing[i] || ""; s.classList.toggle("cur", focus && i === cur); s.classList.toggle("gap", i === 5); });
  }
  function refresh() {
    const P = S(), t = tat();
    el.querySelectorAll(".ts-seg").forEach((sg) => {
      const k = sg.dataset.k, v = k === "tats" ? (P.tats ? "on" : "off") : k === "ink" ? (t.ink === "color" ? "color" : "bw") : t[k];
      sg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    });
    el.querySelectorAll("[data-spot]").forEach((b) => b.classList.toggle("on", t.spots.indexOf(b.dataset.spot) >= 0));
    const on = curStyle();
    el.querySelectorAll("[data-style]").forEach((b) => b.classList.toggle("on", b.dataset.style === on));
    $("ts-zone").textContent = zone === "wrist" ? "Forearm" : "Back of hand";
    slots();
  }
  function commit(now) {
    clearTimeout(tT);
    const go = () => { XBassSettings33.apply(); if (XBassSettings33.refresh) XBassSettings33.refresh(); dirty = true; draw(); };
    if (now) go(); else tT = setTimeout(go, 90);
  }
  function setStyle(id, z) {
    const t = tat(); z = z || zone;
    if (z === "wrist") t.styleArm = id; else t.style = id;
    if (t.spots.indexOf(z) < 0) t.spots.push(z);
    S().tats = true;
  }
  function onClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    const P = S(), t = tat();
    if (b.dataset.tsnav) { nav(b.dataset.tsnav); return; }
    if (b.dataset.clr) { t.fing = ["", "", "", "", "", "", "", "", "", ""]; cur = 0; refresh(); commit(true); return; }
    if (b.parentNode.classList.contains("ts-seg")) {
      const k = b.parentNode.dataset.k;
      if (k === "tats") P.tats = b.dataset.v === "on"; else { t[k] = b.dataset.v; if (k === "ink") P.tats = true; }
      if (k === "ink") { styles(); if (window.XBassSettings33 && XBassSettings33.save) XBassSettings33.save(); }
    } else if (b.dataset.spot) {
      const i = t.spots.indexOf(b.dataset.spot); if (i >= 0) t.spots.splice(i, 1); else t.spots.push(b.dataset.spot);
      if (b.dataset.spot === "back" || b.dataset.spot === "wrist") zone = b.dataset.spot;
      P.tats = true; styles();
    } else if (b.dataset.style) setStyle(b.dataset.style);
    else return;
    refresh(); commit(true);
  }
  function typeAt(ch) {
    const t = tat();
    if (t.spots.indexOf("fingers") < 0) t.spots.push("fingers");
    S().tats = true;
    if (ch === null) { cur = Math.max(0, cur - 1); t.fing[cur] = ""; }
    else { if (cur > 9) cur = 0; t.fing[cur] = ch === " " ? "" : ch.toUpperCase(); cur = Math.min(10, cur + 1); }
    t.text = "";
  }
  function onInput(e) {
    const i = e.target;
    if (i.id === "ts-q") {
      const q = i.value.trim(), m = TT.match(q).filter((s) => s.art);
      if (q && m.length) setStyle(m[0].id);
      styles(); refresh(); commit(false); return;
    }
    if (i.id === "ts-text") {
      const v = i.value;
      if (v.length < ZWS.length) typeAt(null);
      else { const add = v.replace(/\u200b/g, ""); for (const ch of add) typeAt(ch); }
      i.value = ZWS; try { i.setSelectionRange(ZWS.length, ZWS.length); } catch (er) {}
      refresh(); commit(false);
    }
  }
  function layout() {
    const host = cv.parentNode, dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = host.clientWidth, h = host.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + "px"; cv.style.height = h + "px"; }
    return { w: w, h: h, dpr: dpr };
  }
  function arrowAt(x, gx, gy, dir, a) {
    x.save(); x.globalAlpha = a; x.translate(gx, gy);
    x.fillStyle = "rgba(8,10,16,.55)"; x.beginPath(); x.arc(0, 0, 11, 0, 7); x.fill();
    x.strokeStyle = "rgba(255,255,255,.92)"; x.lineWidth = 2.2; x.lineCap = "round"; x.lineJoin = "round";
    x.beginPath(); x.moveTo(-3 * dir, -5); x.lineTo(3 * dir, 0); x.lineTo(-3 * dir, 5); x.stroke(); x.restore();
  }
  function draw() {
    if (!el || el.hidden || !window.XBassStage33 || !XBassStage33.handArt) return;
    if (!XBassStage33.ready()) { setTimeout(draw, 200); return; }
    if (dirty) { art.pluck = XBassStage33.handArt("pluck", 0.5); art.fret = XBassStage33.handArt("fret", 0.5); dirty = false; }
    const L = layout(), x = cv.getContext("2d");
    x.setTransform(L.dpr, 0, 0, L.dpr, 0, 0); x.clearRect(0, 0, L.w, L.h);
    const sp = XBassStage33.artSpots(), box = sp.box, bw = box[2] - box[0], bh = box[3] - box[1];
    // scale: fingertips just under the top edge, wrist low on the table, forearm running off the near edge
    const S2 = Math.min(L.h * 0.56 / 700, L.w * 0.32 / 470);
    const t = tat(), P = S(); hot = []; zones = []; arrows = []; fingPts = [];
    const focus = document.activeElement === $("ts-text");
    [["fret", L.w * 0.56, Math.PI - 0.05], ["pluck", L.w * 0.845, Math.PI + 0.05]].forEach(function (q) {
      const im = art[q[0]]; if (!im) return;
      const W = bw * S2, H = bh * S2, rot = q[2];
      const cx = q[1], cy = L.h * 0.035 + (box[3] - (box[1] + bh / 2)) * S2;
      x.save(); x.translate(cx, cy); x.rotate(rot);
      x.save(); x.filter = "blur(" + Math.max(3, 16 * S2).toFixed(1) + "px)"; x.globalAlpha = 0.55; x.drawImage(shadowOf(q[0], im), -W / 2 - 7, -H / 2 - 12, W, H); x.restore();
      x.save(); x.filter = "blur(2px)"; x.globalAlpha = 0.5; x.drawImage(shadowOf(q[0], im), -W / 2 - 1.5, -H / 2 - 2.5, W, H); x.restore();
      x.drawImage(im, -W / 2, -H / 2, W, H);
      x.restore();
      const map = (p) => {
        let px = (p[0] - box[0]) / bw, py = (p[1] - box[1]) / bh;
        if (q[0] === "fret") px = 1 - px;
        const lx = -W / 2 + px * W, ly = -H / 2 + py * H;
        return [cx + Math.cos(rot) * lx - Math.sin(rot) * ly, cy + Math.sin(rot) * lx + Math.cos(rot) * ly];
      };
      const on = P.tats && (t.hand === "both" || t.hand === q[0]);
      [["back", sp.back, 62 * S2 * 1.9], ["wrist", sp.wrist, 62 * S2 * 1.5]].forEach((z) => {
        const g = map(z[1]); zones.push({ x: g[0], y: g[1], r: z[2], zone: z[0], hand: q[0] });
        if (on && t.spots.indexOf(z[0]) >= 0 && zone === z[0]) {
          const ax = z[2] * 1.05;
          arrows.push({ x: g[0] - ax, y: g[1], d: -1, zone: z[0] }, { x: g[0] + ax, y: g[1], d: 1, zone: z[0] });
          arrowAt(x, g[0] - ax, g[1], -1, 0.8); arrowAt(x, g[0] + ax, g[1], 1, 0.8);
        }
      });
      SPOTS.forEach(function (s) {
        const p = sp[s[0]]; if (!p) return;
        const g = map(p); hot.push({ x: g[0], y: g[1], spot: s[0], hand: q[0] });
        const sel = on && t.spots.indexOf(s[0]) >= 0;
        if (sel && (s[0] === "back" || s[0] === "wrist")) return;
        if (g[1] > 4 && g[1] < L.h - 4) {
          x.save(); x.globalAlpha = sel ? 0.9 : 0.55;
          x.strokeStyle = sel ? "#ff4d6a" : "rgba(255,255,255,.85)"; x.lineWidth = 1.6; x.setLineDash(sel ? [] : [3, 3]);
          x.beginPath(); x.arc(g[0], g[1], 9, 0, 7); x.stroke();
          x.fillStyle = sel ? "#ff4d6a" : "rgba(255,255,255,.9)"; x.beginPath(); x.arc(g[0], g[1], 2.6, 0, 7); x.fill(); x.restore();
        }
      });
      // finger slots (left: pinky..index + thumb = 0..4, right: thumb + index..pinky = 5..9)
      const fp = sp.fing.map(map), th = map(sp.thumb);
      const order = q[0] === "fret" ? fp.concat([th]) : [th].concat(fp.slice().reverse());
      order.forEach((g, i) => fingPts[(q[0] === "fret" ? 0 : 5) + i] = g);
    });
    if (focus && fingPts[Math.min(cur, 9)]) {
      const g = fingPts[Math.min(cur, 9)];
      x.save(); x.strokeStyle = "#4fb4ff"; x.lineWidth = 2; x.shadowColor = "rgba(79,180,255,.9)"; x.shadowBlur = 8;
      x.beginPath(); x.arc(g[0], g[1], 12, 0, 7); x.stroke(); x.restore();
    }
  }
  const shc = {};
  function shadowOf(k, im) {
    let c = shc[k];
    if (!c || c.src !== im) { c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const y = c.getContext("2d"); y.drawImage(im, 0, 0); y.globalCompositeOperation = "source-in"; y.fillStyle = "#0a0c10"; y.fillRect(0, 0, c.width, c.height); c.src = im; shc[k] = c; }
    return c;
  }
  function pt(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function zoneAt(p) { let best = null, bd = 1e9; zones.forEach((z) => { const d = Math.hypot(z.x - p[0], z.y - p[1]); if (d < z.r * 1.15 && d < bd) { bd = d; best = z; } }); return best; }
  function onDown(e) { const p = pt(e); drag = { x: p[0], y: p[1], z: zoneAt(p) }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
  function onMove(e) { if (drag) drag.mx = pt(e)[0] - drag.x; }
  function cycle(z, d) {
    const t = tat(); zone = z;
    setStyle(TT.cycle(z === "wrist" ? t.styleArm : t.style, d), z);
    styles(); refresh(); commit(true);
  }
  function onUp(e) {
    if (!drag) return;
    const p = pt(e), dx = p[0] - drag.x, dy = p[1] - drag.y, d0 = drag; drag = null;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      const z = d0.z ? d0.z.zone : zone;
      cycle(z, dx < 0 ? 1 : -1); return;
    }
    // tap: arrows first, then the tattoo zone itself (select it), then the small hotspots
    for (const a of arrows) if (Math.hypot(a.x - p[0], a.y - p[1]) < 16) { cycle(a.zone, a.d); return; }
    let best = null, bd = 24;
    hot.forEach((h) => { const d = Math.hypot(h.x - p[0], h.y - p[1]); if (d < bd) { bd = d; best = h; } });
    const t = tat(), P = S();
    if (best) {
      const i = t.spots.indexOf(best.spot);
      if (best.spot === "back" || best.spot === "wrist") { zone = best.spot; if (i < 0) t.spots.push(best.spot); }
      else if (i >= 0 && (t.hand === "both" || t.hand === best.hand)) t.spots.splice(i, 1); else if (i < 0) t.spots.push(best.spot);
      if (t.hand !== "both" && t.hand !== best.hand) t.hand = "both";
      P.tats = true; styles(); refresh(); commit(true); return;
    }
    if (d0.z) { zone = d0.z.zone; if (t.spots.indexOf(zone) < 0) t.spots.push(zone); P.tats = true; styles(); refresh(); commit(true); }
  }
  /* 4.0 black-screen fix: iOS scrolls the whole page to keep the focused field above the keyboard; on Done the app
     stayed scrolled off-screen (black). Blur the field, reset every scroll offset and force a fresh layout + frame. */
  function unscroll() {
    try { window.scrollTo(0, 0); } catch (e) {}
    [document.documentElement, document.body, $("app")].forEach((n) => { if (n) { n.scrollTop = 0; n.scrollLeft = 0; } });
  }
  function settle() {
    const a = document.activeElement; if (a && a.blur && a !== document.body) a.blur();
    unscroll();
    [40, 160, 420].forEach((ms) => setTimeout(() => { unscroll(); try { window.dispatchEvent(new Event("resize")); } catch (e) {} if (window.XBassStage33 && XBassStage33.resize) XBassStage33.resize(); }, ms));
  }
  function nav(n) {
    close();
    if (n === "home") { if (window.XBassSettings33) XBassSettings33.close(); if (window.XBass && XBass.home) XBass.home(); }
    else if (n === "done") { if (window.XBassSettings33) XBassSettings33.close(); }
    else if (n === "settings" || n === "back") { if (window.XBassSettings33) XBassSettings33.open(); }
    settle();
  }
  function open() {
    if (!el) build();
    el.hidden = false; tat(); styles(); refresh(); dirty = true;
    requestAnimationFrame(draw);
  }
  function close() { if (el) el.hidden = true; }
  window.XBassStudio37 = { open: open, close: close, redraw: function () { if (!el) return; dirty = true; draw(); if (!el.hidden) styles(); }, nav: nav, state: function () { return { zone: zone, cur: cur, t: tat() }; } };
})();
