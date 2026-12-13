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
      '<div class="ts-logo">' + LOGO + '<div><b>TATTOO STUDIO</b><small>X-BASS 4.6 · INK YOUR PLAYING HANDS</small></div></div>' +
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
  function curStyle() { const t = tat(); return TT.sty(t, t.hand === "pluck" ? "pluck" : "fret", zone === "wrist"); }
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
    const k = z === "wrist" ? "styleArm" : "style";
    // 4.5: Left / Right pick only that hand; Both sets the shared design and clears per-hand overrides
    if (t.hand === "fret" || t.hand === "pluck") t[k + (t.hand === "fret" ? "L" : "R")] = id;
    else { t[k] = id; delete t[k + "L"]; delete t[k + "R"]; }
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

  /* 4.3 photoreal studio hands: one AI-generated macro photo of a relaxed left hand lying flat palm-down (natural knuckles,
     tapered fingers, wide solid dorsum, real wrist -> forearm), mirrored for the right hand. Tinted per skin tone, nail
     polish painted on the real nails, ink settled INTO the skin. The forearms enter from the bottom corners with the
     elbows wide apart and angle inward (~12 deg) so both hands rest naturally toward the centre of the table. */
  const PH = { img: null, ok: false, cache: {} };
  // landmarks in the cut photo (374 x 1097): tips / knuckles pinky -> index, thumb, dorsum, wrist, side
  const LM = { w: 374, h: 1097, tips: [[21, 130], [87, 48], [150, 15], [218, 48]], knu: [[46, 298], [96, 273], [155, 273], [215, 286]],
    thumbTip: [352, 248], thumbL: [315, 317], back: [152, 392], wrist: [148, 536], sleeve: [146, 650], side: [36, 400],
    nails: [[21, 140, 9, 12, 0.18], [87, 58, 10, 13, 0.05], [150, 26, 10, 13, 0], [218, 57, 10, 13, -0.05], [350, 255, 11, 13, -0.75]], ring: [94, 236, 27] };
  const SK43 = [[1.06, 1.04, 1.04], [1, 1, 1], [0.88, 0.8, 0.74], [0.7, 0.58, 0.5], [0.5, 0.39, 0.33]];
  function photo() {
    if (!PH.img) { PH.img = new Image(); PH.img.onload = () => { PH.ok = true; dirty = true; draw(); }; PH.img.src = "img/studio_hand43.webp?v=4.5"; }
    return PH.ok ? PH.img : null;
  }
  function settle43(c, T, colorInk) {
    const x = T.getContext("2d");
    x.globalCompositeOperation = "destination-in"; x.drawImage(c, 0, 0); x.globalCompositeOperation = "source-over";
    const h = c.getContext("2d");
    h.save(); h.globalCompositeOperation = "multiply";
    h.globalAlpha = 0.34; h.filter = "blur(3px) saturate(" + (colorInk ? 0.7 : 0.4) + ")"; h.drawImage(T, 0, 0);
    h.globalAlpha = colorInk ? 0.9 : 0.8; h.filter = "blur(0.7px) saturate(" + (colorInk ? 1.05 : 0.5) + ") contrast(0.94)"; h.drawImage(T, 0, 0);
    h.filter = "none"; h.globalCompositeOperation = "soft-light"; h.globalAlpha = 0.22; h.drawImage(T, 0, 0);
    h.restore();
  }
  function handCanvas(which, P, t) {
    const im = photo(); if (!im) return null;
    const right = which === "pluck";
    const on = P.tats && (t.hand === "both" || t.hand === which);
    const key = JSON.stringify([which, P.skin, P.sex, P.nail, P.finish, P.rings, on ? t : 0]);
    if (PH.cache[which] && PH.cache[which].key === key) return PH.cache[which].c;
    const W = LM.w, H = LM.h, c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    if (right) { x.translate(W, 0); x.scale(-1, 1); }
    x.drawImage(im, 0, 0, W, H); x.setTransform(1, 0, 0, 1, 0, 0);
    const mx = (p) => [right ? W - p[0] : p[0], p[1]];
    const male = P.sex === "male", s0 = SK43[Math.max(0, Math.min(4, P.skin == null ? 1 : P.skin | 0))];
    const sk = male ? [s0[0] * 0.97, s0[1] * 0.9, s0[2] * 0.86] : s0;
    try {
      if (sk[0] !== 1 || sk[1] !== 1 || sk[2] !== 1) {
        const D = x.getImageData(0, 0, W, H), d = D.data;
        for (let i = 0; i < d.length; i += 4) { d[i] = Math.min(255, d[i] * sk[0]); d[i + 1] = Math.min(255, d[i + 1] * sk[1]); d[i + 2] = Math.min(255, d[i + 2] * sk[2]); }
        x.putImageData(D, 0, 0);
      }
    } catch (e) {}
    const pol = !male && /^#[0-9a-f]{6}$/i.test(P.nail || "") ? P.nail : null;
    if (pol) LM.nails.forEach((n) => {
      const q = mx(n), ang = right ? -n[4] : n[4];
      x.save(); x.globalCompositeOperation = "source-atop"; x.translate(q[0], q[1]); x.rotate(ang);
      x.beginPath(); x.ellipse(0, 0, n[2], n[3], 0, 0, 7); x.clip();
      x.globalAlpha = 0.93; x.fillStyle = pol; x.fillRect(-20, -20, 40, 40);
      const g = x.createLinearGradient(-n[2], 0, n[2], 0); g.addColorStop(0, "rgba(0,0,0,.35)"); g.addColorStop(0.38, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,.5)"); g.addColorStop(0.62, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,.4)");
      x.globalAlpha = P.finish === "matte" ? 0.35 : 1; x.fillStyle = g; x.fillRect(-20, -20, 40, 40); x.restore();
    });
    if (on) {
      const T = document.createElement("canvas"); T.width = W; T.height = H;
      const y = T.getContext("2d"), ink = "rgba(22,30,40,.9)", colorInk = t.ink === "color";
      y.fillStyle = y.strokeStyle = ink; TT.mode = colorInk ? "color" : "bw";
      const style = TT.sty(t, which, false), armStyle = TT.sty(t, which, true);
      const sp = t.spots || [];
      try {
        // sleeve first, then the back-of-hand piece overlapping it across the wrist so the two flow into one
        if (sp.indexOf("wrist") >= 0) { const q = mx(LM.sleeve); y.save(); y.translate(q[0], q[1]); TT.motif(y, armStyle, 150); y.restore(); }
        if (sp.indexOf("back") >= 0) { const q = mx(LM.back); y.save(); y.translate(q[0], q[1]); y.rotate(right ? 0.04 : -0.04); TT.motif(y, style, 126); y.restore(); }
        // 4.5: vine + cuff bridge across the wrist so back-of-hand and forearm ink read as one continuous piece
        if (sp.indexOf("back") >= 0 && sp.indexOf("wrist") >= 0 && TT.bridge) { const a = mx(LM.back), b = mx(LM.sleeve); y.save(); y.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 4); TT.bridge(y, 150, 52); y.restore(); }
        if (sp.indexOf("side") >= 0) {
          const q = mx(LM.side), txt = String(t.text || "").trim(); y.save(); y.translate(q[0], q[1]); y.rotate(right ? Math.PI / 2 : -Math.PI / 2);
          if (txt) TT.letters(y, txt, t.font, 22, 110, false); else TT.motif(y, style, 22); y.restore();
        }
        if (sp.indexOf("fingers") >= 0) {
          const fing = TT.fingers ? TT.fingers(t) : [];
          const letter = (ch, p, ang, size) => { if (!ch) return; y.save(); y.translate(p[0], p[1]); y.rotate(ang + Math.PI / 2 + Math.PI); y.fillStyle = ink; TT.letters(y, ch, t.font, size, size * 1.08, false); y.restore(); };
          for (let f = 0; f < 4; f++) {
            const K = mx(LM.knu[f]), Tp = mx(LM.tips[f]), ang = Math.atan2(Tp[1] - K[1], Tp[0] - K[0]);
            const p = [K[0] + (Tp[0] - K[0]) * 0.36, K[1] + (Tp[1] - K[1]) * 0.36];
            letter(fing[right ? 9 - f : f], p, ang, 40);
          }
          const tp = mx(LM.thumbL), tt = mx(LM.thumbTip);
          letter(fing[right ? 5 : 4], tp, Math.atan2(tt[1] - tp[1], tt[0] - tp[0]), 36);
        }
      } finally { TT.mode = "bw"; }
      settle43(c, T, colorInk);
    }
    if (P.rings) {
      const q = mx(LM.ring), r = LM.ring[2];
      x.save(); x.globalCompositeOperation = "source-atop";
      const g = x.createLinearGradient(q[0] - r, 0, q[0] + r, 0); g.addColorStop(0, "#6b4a12"); g.addColorStop(0.3, "#f6d27a"); g.addColorStop(0.5, "#fff2c4"); g.addColorStop(0.75, "#c79a3a"); g.addColorStop(1, "#5a3c0c");
      x.fillStyle = g; x.fillRect(q[0] - r, q[1] - 5, 2 * r, 10); x.restore();
    }
    PH.cache[which] = { key: key, c: c };
    return c;
  }
  function drawPhoto(L, x, t, P, focus) {
    if (!photo()) return false;
    const S2 = L.h * 0.47 / (LM.wrist[1] - LM.tips[2][1]);       // fingertip -> wrist = 47% of the table height (real size)
    const gap = 610 * S2, wy = L.h * 0.2 + (LM.wrist[1] - LM.tips[2][1]) * S2;
    const lx = Math.min(L.w - gap - 150 * S2, Math.max(L.w * 0.56 - gap * 0.5, 0.3 * L.w + 70 * S2)), ANG = 0.21;   // ~12 deg inward, elbows wide apart
    [["fret", lx, ANG], ["pluck", lx + gap, -ANG]].forEach(function (q) {
      const c = handCanvas(q[0], P, t); if (!c) return;
      const right = q[0] === "pluck", pv = right ? [LM.w - LM.wrist[0], LM.wrist[1]] : LM.wrist;
      const map = (p0) => { const p = [right ? LM.w - p0[0] : p0[0], p0[1]]; const lx2 = (p[0] - pv[0]) * S2, ly2 = (p[1] - pv[1]) * S2; return [q[1] + Math.cos(q[2]) * lx2 - Math.sin(q[2]) * ly2, wy + Math.sin(q[2]) * lx2 + Math.cos(q[2]) * ly2]; };
      x.save(); x.translate(q[1], wy); x.rotate(q[2]); x.translate(-pv[0] * S2, -pv[1] * S2);
      x.save(); x.filter = "blur(" + Math.max(4, 22 * S2).toFixed(1) + "px)"; x.globalAlpha = 0.5; x.drawImage(shadowOf(q[0] + "43", c), 8, 14, LM.w * S2, LM.h * S2); x.restore();
      x.save(); x.filter = "blur(2px)"; x.globalAlpha = 0.45; x.drawImage(shadowOf(q[0] + "43", c), 1.5, 3, LM.w * S2, LM.h * S2); x.restore();
      x.drawImage(c, 0, 0, LM.w * S2, LM.h * S2);
      x.restore();
      const on = P.tats && (t.hand === "both" || t.hand === q[0]);
      [["back", LM.back, 120 * S2], ["wrist", LM.sleeve, 120 * S2]].forEach((z) => {
        const g = map(z[1]); zones.push({ x: g[0], y: g[1], r: z[2], zone: z[0], hand: q[0] });
        if (on && t.spots.indexOf(z[0]) >= 0 && zone === z[0]) {
          const ax = z[2] * 1.05;
          arrows.push({ x: g[0] - ax, y: g[1], d: -1, zone: z[0], hand: q[0] }, { x: g[0] + ax, y: g[1], d: 1, zone: z[0], hand: q[0] });
          arrowAt(x, g[0] - ax, g[1], -1, 0.8); arrowAt(x, g[0] + ax, g[1], 1, 0.8);
        }
      });
      const fl = (f) => [LM.knu[f][0] + (LM.tips[f][0] - LM.knu[f][0]) * 0.36, LM.knu[f][1] + (LM.tips[f][1] - LM.knu[f][1]) * 0.36];
      const spots = { back: LM.back, fingers: fl(2), wrist: LM.sleeve, side: LM.side };
      SPOTS.forEach(function (s) {
        const g = map(spots[s[0]]); hot.push({ x: g[0], y: g[1], spot: s[0], hand: q[0] });
      });
      // 4.4 zone outlines: dashed shapes that follow each selectable tattoo area
      const ZO = {
        fingers: [[8, 150], [18, 78], [62, 28], [92, 8], [128, 2], [168, 18], [214, 36], [246, 78], [250, 150], [236, 250], [214, 292], [150, 286], [70, 300], [28, 250]],
        back: [[36, 292], [120, 286], [214, 292], [268, 318], [286, 392], [262, 478], [196, 512], [110, 512], [48, 470], [28, 390]],
        wrist: [[52, 530], [140, 518], [236, 530], [250, 620], [232, 760], [214, 900], [150, 930], [78, 900], [62, 740], [46, 620]],
        side: [[6, 330], [34, 318], [58, 360], [54, 470], [30, 520], [8, 470], [2, 390]]
      };
      // 4.5 zone outlines: clean thin solid red lines; chosen zones brighten, the active Place zone is strongest
      x.save();
      x.translate(q[1], wy); x.rotate(q[2]); x.translate(-pv[0] * S2, -pv[1] * S2);
      x.setLineDash([]); x.lineJoin = "round";
      SPOTS.forEach(function (s) {
        const pts = ZO[s[0]]; if (!pts) return;
        const inSp = on && t.spots.indexOf(s[0]) >= 0, act = inSp && zone === s[0];
        x.beginPath();
        pts.forEach(function (p0, i) {
          const px = (right ? LM.w - p0[0] : p0[0]) * S2, py = p0[1] * S2;
          if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
        });
        x.closePath();
        x.lineWidth = act ? 1.6 : inSp ? 1.3 : 1;
        x.strokeStyle = act ? "rgba(235, 45, 58, 1)" : inSp ? "rgba(235, 45, 58, .82)" : "rgba(235, 45, 58, .42)";
        x.shadowBlur = 0; x.stroke();
      });
      x.restore();
      const fp = [0, 1, 2, 3].map((f) => map(fl(f))), th = map(LM.thumbL);
      const order = right ? [th].concat(fp.slice().reverse()) : fp.concat([th]);
      order.forEach((g, i) => fingPts[(right ? 5 : 0) + i] = g);
    });
    if (focus && fingPts[Math.min(cur, 9)]) {
      const g = fingPts[Math.min(cur, 9)];
      x.save(); x.strokeStyle = "#4fb4ff"; x.lineWidth = 2; x.shadowColor = "rgba(79,180,255,.9)"; x.shadowBlur = 8;
      x.beginPath(); x.arc(g[0], g[1], 12, 0, 7); x.stroke(); x.restore();
    }
    return true;
  }
  function draw() {
    if (!el || el.hidden || !window.XBassStage33 || !XBassStage33.handArt) return;
    if (!XBassStage33.ready()) { setTimeout(draw, 200); return; }
    if (dirty && !PH.ok) { art.pluck = XBassStage33.handArt("pluck", 0.5); art.fret = XBassStage33.handArt("fret", 0.5); dirty = false; }
    const L = layout(), x = cv.getContext("2d");
    x.setTransform(L.dpr, 0, 0, L.dpr, 0, 0); x.clearRect(0, 0, L.w, L.h);
    { const t0 = tat(), P0 = S(); hot = []; zones = []; arrows = []; fingPts = []; if (drawPhoto(L, x, t0, P0, document.activeElement === $("ts-text"))) return; }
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
  function pt(e) { const r = cv.getBoundingClientRect(); return document.documentElement.classList.contains("portrait") ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top]; }
  function zoneAt(p) { let best = null, bd = 1e9; zones.forEach((z) => { const d = Math.hypot(z.x - p[0], z.y - p[1]); if (d < z.r * 1.15 && d < bd) { bd = d; best = z; } }); return best; }
  function onDown(e) { const p = pt(e); drag = { x: p[0], y: p[1], z: zoneAt(p) }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
  function onMove(e) { if (drag) drag.mx = pt(e)[0] - drag.x; }
  function cycle(z, d, which) {
    const t = tat(); zone = z;
    if (which === "fret" || which === "pluck") {
      // 4.5: swiping directly on one hand cycles only that hand's design; the other hand keeps its own
      const arm = z === "wrist", k = arm ? "styleArm" : "style", other = which === "fret" ? "pluck" : "fret";
      if (!t[k + (other === "fret" ? "L" : "R")]) t[k + (other === "fret" ? "L" : "R")] = TT.sty(t, other, arm);
      t[k + (which === "fret" ? "L" : "R")] = TT.cycle(TT.sty(t, which, arm), d);
      if (t.spots.indexOf(z) < 0) t.spots.push(z);
      t.hand = "both"; S().tats = true;
    } else setStyle(TT.cycle(z === "wrist" ? t.styleArm : t.style, d), z);
    styles(); refresh(); commit(true);
  }
  function onUp(e) {
    if (!drag) return;
    const p = pt(e), dx = p[0] - drag.x, dy = p[1] - drag.y, d0 = drag; drag = null;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      const z = d0.z ? d0.z.zone : zone;
      cycle(z, dx < 0 ? 1 : -1, d0.z ? d0.z.hand : null); return;
    }
    // tap: arrows first, then the tattoo zone itself (select it), then the small hotspots
    for (const a of arrows) if (Math.hypot(a.x - p[0], a.y - p[1]) < 16) { cycle(a.zone, a.d, a.hand); return; }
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
