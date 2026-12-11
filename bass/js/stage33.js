/* X-BASS 3.4 stage: photoreal canvas rig with spring physics (60 fps rAF driven by app.js tick).
   3.4: hands rest completely still on pauses/rests, organic under-damped springs, Male/Female hands, tattoos. */
(function () {
  "use strict";
  const M = window.XBassMeta33;
  const G = M.geo;
  const W = G.W, TH = G.topH, GAP = G.gap, BH = G.botH, H = TH + GAP + BH;
  const BOT = TH + GAP;
  const SC = M.sc;
  const gT = G.syT[1] - G.syT[0], gB = G.syB[1] - G.syB[0];
  const IMG = "img33/";
  const V = "?v=3.4";
  const LAYERS = ["p_palm", "p_i", "p_m", "p_r", "p_p", "f_palm", "f_1", "f_2", "f_3", "f_4", "f_thumb", "slap_thumb", "slap_pop"];
  const imgs = {};
  let cv = null, ctx = null, dpr = 1, ready = false, loading = false, baseA = 1;
  let bgTop = null, bgBot = null, tinted = {};
  const look = {
    body: "", guard: "", neck: "", matchHead: false, nail: "#d0101c", gloss: true, skin: 1,
    numbers: true, glow: true, slap: false, autoSlap: true, rings: false, sex: "female", tats: false
  };
  const isMale = () => look.sex === "male";
  /* ---------------- springs ---------------- */
  function Spring(x) { this.x = x; this.v = 0; this.init = false; }
  Spring.prototype.to = function (target, w, dt, z) {
    if (!this.init) { this.x = target; this.v = 0; this.init = true; return this.x; }
    const zz = z || 1;
    let n = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / n;
    while (n--) {
      const a = w * w * (target - this.x) - 2 * zz * w * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
    return this.x;
  };
  const S = {};
  function sp(name, x) { if (!S[name]) S[name] = new Spring(x || 0); return S[name]; }
  /* ---------------- math helpers ---------------- */
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function ss(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function eOut(x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
  // affine [a,b,c,d,e,f]: x' = a x + c y + e ; y' = b x + d y + f
  function handA(s, deg, ax, ay, ox, oy) {
    const r = deg * Math.PI / 180, c = Math.cos(r) * s, n = Math.sin(r) * s;
    return [c, n, -n, c, ox - (c * ax - n * ay), oy - (n * ax + c * ay)];
  }
  function fingerA(K, u, a, rotDeg, wb) {
    const r = rotDeg * Math.PI / 180, c = Math.cos(r), n = Math.sin(r);
    const b = (wb || 1) - 1;
    const s00 = 1 + (a - 1) * u[0] * u[0] + b * u[1] * u[1], s01 = (a - 1 - b) * u[0] * u[1], s11 = 1 + (a - 1) * u[1] * u[1] + b * u[0] * u[0];
    const l00 = c * s00 - n * s01, l01 = c * s01 - n * s11, l10 = n * s00 + c * s01, l11 = n * s01 + c * s11;
    return [l00, l10, l01, l11, K[0] - (l00 * K[0] + l01 * K[1]), K[1] - (l10 * K[0] + l11 * K[1])];
  }
  function mul(A, B) {
    return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
      A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
  }
  function ap(A, p) { return [A[0] * p[0] + A[2] * p[1] + A[4], A[1] * p[0] + A[3] * p[1] + A[5]]; }
  function unit(K, T) { const dx = T[0] - K[0], dy = T[1] - K[1], l = Math.hypot(dx, dy); return [dx / l, dy / l, l]; }
  /* ---------------- fret geometry (34" scale, log spacing) ---------------- */
  function wireB(n) { return n <= 0 ? G.nut : G.nut - G.LB * (1 - Math.pow(2, -n / 12)); }
  function pressX(n) { if (n <= 0) return G.nut - 14; const a = wireB(n), b = wireB(n - 1); return a + 0.24 * (b - a); }
  /* ---------------- loading & tint ---------------- */
  function loadImg(src) {
    return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  }
  function load() {
    if (loading) return; loading = true;
    const jobs = [];
    ["stage_top.webp", "stage_bot.webp", "mask_top.png", "mask_bot.png", "mask_head.png"].forEach((n) => jobs.push(loadImg(IMG + n + V).then((im) => { imgs[n] = im; })));
    LAYERS.forEach((n) => {
      jobs.push(loadImg(IMG + n + ".webp" + V).then((im) => { imgs[n] = im; }));
      jobs.push(loadImg(IMG + n + "_sh.webp" + V).then((im) => { imgs[n + "_sh"] = im; }));
    });
    Promise.all(jobs).then(() => { ready = true; retint(); });
  }
  function hex(c) { const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); if (!m) return null; const v = parseInt(m[1], 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  function pixels(im) {
    const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0); return { c: c, x: x, d: x.getImageData(0, 0, c.width, c.height) };
  }
  function tintPanel(bgName, maskName, headName) {
    const P = pixels(imgs[bgName]);
    const Mk = pixels(imgs[maskName]).d.data;
    const Hd = headName && imgs[headName] ? pixels(imgs[headName]).d.data : null;
    const d = P.d.data;
    const bodyC = hex(look.body), guardC = hex(look.guard), neckC = hex(look.neck);
    const headC = look.matchHead ? (bodyC || neckC) : neckC;
    const chans = [[0, bodyC], [1, guardC], [2, neckC]];
    if (Hd) chans.push([3, headC]);
    chans.forEach(function (pair) {
      const ch = pair[0], C = pair[1];
      if (!C) return;
      let sum = 0, cnt = 0;
      for (let i = 0; i < d.length; i += 16) {
        const m = ch === 3 ? Hd[i] : Mk[i + ch];
        if (m > 200) { sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; cnt++; }
      }
      const ref = cnt ? sum / cnt : 180;
      const lumC = 0.3 * C[0] + 0.59 * C[1] + 0.11 * C[2];
      for (let i = 0; i < d.length; i += 4) {
        const m = (ch === 3 ? Hd[i] : Mk[i + ch]) / 255;
        if (m < 0.01) continue;
        const L = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
        const k = L / ref;
        const spec = Math.max(0, L - ref * 1.12) * (lumC < 90 ? 0.9 : 0.5);
        for (let j = 0; j < 3; j++) {
          const v = C[j] * k + spec;
          d[i + j] = d[i + j] * (1 - m) + clamp(v, 0, 255) * m;
        }
      }
    });
    P.x.putImageData(P.d, 0, 0);
    return P.c;
  }
  const SKIN = [[1.06, 1.04, 1.04], [1, 1, 1], [0.9, 0.84, 0.8], [0.74, 0.64, 0.58], [0.55, 0.45, 0.4]];
  function tintHand(name) {
    const im = imgs[name]; if (!im) return null;
    const P = pixels(im); const d = P.d.data;
    const male = isMale();
    const N = male ? [196, 140, 124] : (hex(look.nail) || [208, 16, 28]);
    const sk0 = SKIN[clamp(look.skin | 0, 0, 4)];
    // male: slightly deeper, ruddier, less luminous skin
    const sk = male ? [sk0[0] * 0.97, sk0[1] * 0.9, sk0[2] * 0.86] : sk0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 4) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const nail = r > 120 && g < 0.55 * r && b < 0.62 * r && r - g > 60;
      if (nail) {
        const L = (0.3 * r + 0.59 * g + 0.11 * b) / 70;
        let spec = Math.max(0, (g + b) / 2 - 70) * 1.6;
        if (!look.gloss || male) spec *= male ? 0.08 : 0.15;
        for (let j = 0; j < 3; j++) d[i + j] = clamp(N[j] * Math.min(male ? L * 0.92 : L, 1.25) + spec, 0, 255);
      } else if (sk[0] !== 1) {
        d[i] = clamp(r * sk[0], 0, 255); d[i + 1] = clamp(g * sk[1], 0, 255); d[i + 2] = clamp(b * sk[2], 0, 255);
      }
    }
    P.x.putImageData(P.d, 0, 0);
    if (look.tats) inkLayer(name, P.c);
    return P.c;
  }
  /* ---------------- tattoos (procedural ink, multiplied into skin, clipped to the sprite) ---------------- */
  const SYMS = { f_1: "star", f_2: "x", f_3: "dia", f_4: "moon" };
  function inkLayer(name, hc) {
    const m = M[name]; if (!m) return;
    const isPalm = name === "p_palm" || name === "f_palm";
    const isFinger = /^p_[imr]$/.test(name) || /^f_[1-4]$/.test(name);
    if (!isPalm && !isFinger) return;
    const kx = hc.width / m.w, ky = hc.height / m.h;
    const L = (x, y) => [(x - m.x) * kx, (y - m.y) * ky];
    const T = document.createElement("canvas"); T.width = hc.width; T.height = hc.height;
    const x = T.getContext("2d");
    const ink = "rgba(22,30,44,.86)";
    x.strokeStyle = ink; x.fillStyle = ink; x.lineCap = "round"; x.lineJoin = "round";
    const sc = Math.min(kx, ky);
    if (isPalm) {
      // compass rose on the back of the hand, centred between the knuckles and the wrist
      const pk = name === "p_palm" ? PK : null;
      let c;
      if (pk) { const kxm = (pk.i[0] + pk.m[0] + pk.r[0]) / 3, kym = (pk.i[1] + pk.m[1] + pk.r[1]) / 3; c = L(kxm + 6, kym - 78); }
      else { const kxm = (FK[1][0] + FK[2][0] + FK[3][0]) / 3, kym = (FK[1][1] + FK[2][1] + FK[3][1]) / 3; c = L(kxm + 4, kym + 78); }
      const R0 = 50 * sc;
      x.save(); x.translate(c[0], c[1]); x.rotate(pk ? -0.35 : 0.1);
      x.lineWidth = 3.2 * sc; x.beginPath(); x.arc(0, 0, R0, 0, 7); x.stroke();
      x.lineWidth = 1.6 * sc; x.beginPath(); x.arc(0, 0, R0 * 0.78, 0, 7); x.stroke();
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4, long = k % 2 === 0 ? 1.32 : 0.82, wdt = k % 2 === 0 ? 0.2 : 0.16;
        x.beginPath(); x.moveTo(Math.cos(a) * R0 * long, Math.sin(a) * R0 * long);
        x.lineTo(Math.cos(a + wdt * 2) * R0 * 0.22, Math.sin(a + wdt * 2) * R0 * 0.22);
        x.lineTo(Math.cos(a - wdt * 2) * R0 * 0.22, Math.sin(a - wdt * 2) * R0 * 0.22); x.closePath();
        if (k % 2 === 0) { x.fill(); } else { x.lineWidth = 1.8 * sc; x.stroke(); }
      }
      for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; x.beginPath(); x.arc(Math.cos(a) * R0 * 0.89, Math.sin(a) * R0 * 0.89, 1.5 * sc, 0, 7); x.fill(); }
      x.fillStyle = "rgba(120,20,26,.55)"; x.beginPath(); x.arc(0, 0, R0 * 0.12, 0, 7); x.fill();
      x.restore();
    } else {
      // finger ink: small knuckle symbols on the fretting hand, bands + dots on the plucking fingers
      const f = name.slice(2);
      const kk = name[0] === "f" ? FK[f] : PK[f];
      const K = kk.slice(0, 2), Tp = kk.slice(2, 4);
      const at = (u) => L(K[0] + (Tp[0] - K[0]) * u, K[1] + (Tp[1] - K[1]) * u);
      const ang = Math.atan2(Tp[1] - K[1], Tp[0] - K[0]);
      const p = at(name[0] === "f" ? 0.46 : 0.4);
      x.save(); x.translate(p[0], p[1]); x.rotate(ang + (name[0] === "f" ? Math.PI / 2 : -Math.PI / 2));
      if (name[0] === "f") {
        // one small symbol per finger (no letters): star, X, diamond, crescent
        const r = 15 * sc; x.lineWidth = 3 * sc;
        const kind = SYMS[name];
        x.beginPath();
        if (kind === "star") { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; x[k ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); }
        else if (kind === "x") { x.moveTo(-r * 0.8, -r * 0.8); x.lineTo(r * 0.8, r * 0.8); x.moveTo(r * 0.8, -r * 0.8); x.lineTo(-r * 0.8, r * 0.8); x.stroke(); }
        else if (kind === "dia") { x.moveTo(0, -r); x.lineTo(r * 0.65, 0); x.lineTo(0, r); x.lineTo(-r * 0.65, 0); x.closePath(); x.stroke(); x.beginPath(); x.arc(0, 0, 2.4 * sc, 0, 7); x.fill(); }
        else { x.arc(0, 0, r * 0.8, 0.6, 5.7); x.arc(r * 0.35, 0, r * 0.6, 5.2, 1.1, true); x.closePath(); x.fill(); }
      } else {
        x.lineWidth = 3 * sc; x.beginPath(); x.moveTo(-26 * sc, -8 * sc); x.lineTo(26 * sc, -8 * sc); x.stroke();
        x.beginPath(); x.moveTo(-24 * sc, 8 * sc); x.lineTo(24 * sc, 8 * sc); x.stroke();
        for (let k = -1; k <= 1; k++) { x.beginPath(); x.arc(k * 12 * sc, 0, 2.6 * sc, 0, 7); x.fill(); }
      }
      x.restore();
    }
    // clip the ink to the hand pixels, then multiply so pores and knuckle light show through
    x.globalCompositeOperation = "destination-in"; x.drawImage(hc, 0, 0);
    const h = hc.getContext("2d");
    h.save(); h.globalCompositeOperation = "multiply"; h.globalAlpha = 0.82; h.drawImage(T, 0, 0); h.restore();
  }
  function retint() {
    if (!ready) return;
    try {
      bgTop = tintPanel("stage_top.webp", "mask_top.png", null);
      bgBot = tintPanel("stage_bot.webp", "mask_bot.png", "mask_head.png");
      LAYERS.forEach((n) => { tinted[n] = tintHand(n) || imgs[n]; });
    } catch (e) {
      bgTop = imgs["stage_top.webp"]; bgBot = imgs["stage_bot.webp"];
      LAYERS.forEach((n) => { tinted[n] = imgs[n]; });
    }
  }
  /* ---------------- canvas ---------------- */
  let fit = { s: 1, ox: 0, oy: 0 };
  function mount(host) {
    if (cv && cv.parentNode === host) return;
    cv = document.createElement("canvas");
    cv.id = "stage-cv";
    cv.setAttribute("aria-label", "Bass hands animation");
    host.appendChild(cv);
    ctx = cv.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
    load();
  }
  function resize() {
    if (!cv) return;
    const host = cv.parentNode;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(10, host.clientWidth), h = Math.max(10, host.clientHeight);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + "px"; cv.style.height = h + "px";
    const s = Math.min(w / W, (h / H) * 1.2);
    fit = { s: s * dpr, ox: (w - W * s) / 2 * dpr, oy: (h - H * s) / 2 * dpr };
  }
  function setT(A, dx, dy) {
    const s = fit.s;
    ctx.setTransform(A[0] * s, A[1] * s, A[2] * s, A[3] * s, (A[4] + (dx || 0)) * s + fit.ox, (A[5] + (dy || 0)) * s + fit.oy);
  }
  function setStage() { ctx.setTransform(fit.s, 0, 0, fit.s, fit.ox, fit.oy); }
  function drawLayer(name, A, alpha, sh) {
    const m = M[name], im = tinted[name] || imgs[name];
    if (!im || !m) return;
    if (sh) {
      const s = imgs[name + "_sh"];
      if (s) {
        ctx.globalAlpha = baseA * sh.a * (alpha == null ? 1 : alpha);
        setT(A, sh.dx, sh.dy);
        ctx.drawImage(s, m.x - m.shpad, m.y - m.shpad, m.w + 2 * m.shpad, m.h + 2 * m.shpad);
      }
    }
    ctx.globalAlpha = baseA * (alpha == null ? 1 : alpha);
    setT(A);
    ctx.drawImage(im, m.x, m.y, m.w, m.h);
    ctx.globalAlpha = baseA;
  }
  /* ---------------- strings ---------------- */
  const vib = { top: [[], [], [], []], bot: [[], [], [], []] };
  function excite(string, fret, t) {
    for (let s = 0; s < 4; s++) {
      ["top", "bot"].forEach((p) => vib[p][s].forEach((e) => { if (!e.mute) e.mute = t; }));
    }
    vib.top[string].push({ t0: t, fret: fret, a: 3.4 });
    vib.bot[string].push({ t0: t, fret: fret, a: 2.4 });
    ["top", "bot"].forEach((p) => { if (vib[p][string].length > 3) vib[p][string].shift(); });
  }
  function envAt(e, t) {
    const dt = t - e.t0;
    if (dt < 0) return 0;
    let a = e.a * Math.exp(-dt / 0.9) * (1 - Math.exp(-dt / 0.012));
    if (e.mute && t > e.mute) a *= Math.exp(-(t - e.mute) / 0.07);
    return a;
  }
  function stringPath(panel, i, t, y0, x0, x1, segs) {
    const list = vib[panel][i];
    const pts = [];
    let maxA = 0;
    for (let k = 0; k <= segs; k++) {
      const x = x0 + (x1 - x0) * k / segs;
      let y = y0;
      for (let q = 0; q < list.length; q++) {
        const e = list[q];
        const A = envAt(e, t);
        if (A < 0.02) continue;
        let u;
        if (panel === "top") {
          u = (x - G.bridgeT) / (G.LT * Math.pow(2, -e.fret / 12));
        } else {
          const b = G.nut - G.LB, f = e.fret > 0 ? wireB(e.fret) : G.nut;
          if (x > f) continue;
          u = (x - b) / (f - b);
        }
        if (u <= 0 || u >= 1) continue;
        const dt = t - e.t0, w = 2 * Math.PI * 17;
        const disp = A * (Math.sin(Math.PI * u) * Math.cos(w * dt) + 0.34 * Math.exp(-dt / 0.35) * Math.sin(2 * Math.PI * u) * Math.cos(2.03 * w * dt + 0.8) + 0.16 * Math.exp(-dt / 0.2) * Math.sin(3 * Math.PI * u) * Math.cos(3.1 * w * dt + 1.9));
        y += disp;
        maxA = Math.max(maxA, A * Math.sin(Math.PI * u));
      }
      pts.push(x, y);
    }
    return { pts: pts, maxA: maxA };
  }
  function strokePts(pts) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
    ctx.stroke();
  }
  function drawStrings(t, active) {
    for (let p = 0; p < 2; p++) {
      const panel = p ? "bot" : "top";
      for (let i = 0; i < 4; i++) {
        const y0 = p ? BOT + G.syB[i] : G.syT[i];
        const x0 = p ? 0 : G.bridgeT, x1 = p ? G.nut + 2 : W;
        const th = p ? G.thB[i] : G.thT[i];
        const r = stringPath(panel, i, t, y0, x0, x1, p ? 60 : 40);
        setStage();
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(6,8,14,.42)"; ctx.lineWidth = th * 1.1;
        ctx.save(); ctx.translate(p ? 1.5 : 2.5, p ? 3 : 5); strokePts(r.pts); ctx.restore();
        if (r.maxA > 0.25) {
          ctx.globalAlpha = Math.min(0.35, r.maxA * 0.09);
          ctx.strokeStyle = "#e9eef6"; ctx.lineWidth = th + r.maxA * 1.6;
          strokePts(r.pts);
          ctx.globalAlpha = 1;
        }
        if (look.glow && r.maxA > 0.3) { ctx.shadowColor = "rgba(255,90,90,.9)"; ctx.shadowBlur = 10 * fit.s * Math.min(1, r.maxA / 2); }
        const gr = ctx.createLinearGradient(0, y0 - th, 0, y0 + th);
        gr.addColorStop(0, "#6e737c"); gr.addColorStop(0.35, "#f4f6fa"); gr.addColorStop(0.6, "#b9bfc9"); gr.addColorStop(1, "#4b5059");
        ctx.strokeStyle = r.maxA > 0.3 && look.glow ? "#fff4f0" : gr; ctx.lineWidth = th;
        strokePts(r.pts);
        ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
      }
    }
  }
  /* ---------------- pluck rig ---------------- */
  const PK = M.pk;
  const pick = { list: [], lastT: -1e9, fin: {} };
  function assignFingers(notes) {
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      const key = n.t.toFixed(3);
      if (pick.fin[key]) continue;
      if (n.t < pick.lastT - 0.5) { pick.fin = {}; pick.lastT = -1e9; }
      if (n.t <= pick.lastT) { pick.fin[key] = "i"; continue; }
      const prev = pick.lastF || "m";
      pick.fin[key] = prev === "i" ? "m" : "i";
      pick.lastF = pick.fin[key]; pick.lastT = n.t;
    }
  }
  function fingerOf(n) { return pick.fin[n.t.toFixed(3)] || "i"; }
  function pluckTargets(t, notes, still) {
    // per finger: last onset and next onset
    const out = { i: null, m: null };
    if (still) {
      // bass is silent: both fingers float back to a relaxed neutral above the A string and hold
      out.i = { y: G.syT[1] - 0.2 * gT, w: 9 }; out.m = { y: G.syT[1] - 0.05 * gT, w: 9 };
      return out;
    }
    ["i", "m"].forEach(function (f) {
      let last = null, next = null;
      for (let k = 0; k < notes.length; k++) {
        const n = notes[k];
        if (fingerOf(n) !== f) continue;
        if (n.t <= t) last = n; else if (!next) next = n;
      }
      const prep = (s) => G.syT[s] + 0.42 * gT;
      const rest = (s) => s > 0 ? G.syT[s - 1] + 0.05 * gT : G.syT[0] - 0.55 * gT;
      let y, w = 24;
      const dl = last ? t - last.t : 9;
      const dn = next ? next.t - t : 9;
      if (dl < 0.075) { y = prep(last.string) + (rest(last.string) - prep(last.string)) * eOut(dl / 0.07); w = 95; }
      else if (dn < 0.085) { const u = 1 - dn / 0.085; y = prep(next.string) + 0.32 * gT * Math.sin(Math.PI * Math.min(1, u * 0.9)); w = 40; }
      else if (dl < 0.15) { y = rest(last.string); w = 30; }
      else if (next && dn < 0.7) { y = prep(next.string); w = 16; }
      else { y = G.syT[1] + 0.15 * gT; w = 6; }
      out[f] = { y: y, w: w };
    });
    return out;
  }
  function drawPluck(t, dt, notes, beat) {
    const s = G.pluck.scale * (isMale() ? 1.05 : 1);
    const still = mot.stillP;
    // thumb anchor: pickup top edge for E/A, E string for D/G; look 120 ms ahead
    let tgtS = 0;
    for (let k = 0; k < notes.length; k++) { if (notes[k].t <= t + 0.12) tgtS = notes[k].string; else break; }
    if (still) tgtS = 0;   // neutral: thumb back on the pickup top edge
    const thumbY = sp("thumbY").to(tgtS <= 1 ? G.pickTop : G.syT[0] - 3, still ? 8 : 13, dt, 0.86);
    const thumbX = sp("thumbX").to(G.pickJ[0] - (tgtS <= 1 ? 0 : 4), still ? 8 : 13, dt, 0.86);
    // groove sway lives only while the bass is actually sounding; it fades to zero on rests/pauses
    const act = mot.actP;
    const sway = Math.sin(2 * Math.PI * t / (beat * 2)) * 1.4 * act;
    const rot = G.pluck.rot + sp("prot").to(0, 8, dt, 0.72) + Math.sin(2 * Math.PI * t / (beat * 4)) * 0.6 * act;
    const bob = sp("bob").to(0, 11, dt, 0.7);
    const A = handA(s, rot, PK.thumb_pad[0], PK.thumb_pad[1], thumbX + sway * 0.4, thumbY + bob + sway * 0.3);
    const tg = pluckTargets(t, notes, still);
    const af = {};
    ["i", "m"].forEach(function (f) {
      const K = PK[f].slice(0, 2), T = PK[f].slice(2, 4);
      const u = unit(K, T);
      const ty = sp("py" + f).to(tg[f].y, tg[f].w, dt, tg[f].w > 60 ? 0.9 : 0.8);
      const base = ap(A, T)[1];
      const dirY = (A[1] * u[0] + A[3] * u[1]) * u[2];
      af[f] = clamp(1 + (ty - base) / dirY, 0.6, 1.18);
    });
    // ring + pinky follow the middle finger a beat later (shared tendons), softly under-damped
    af.r = sp("ar").to(0.96 + 0.3 * (af.m - 1), 7, dt, 0.78);
    af.p = sp("ap").to(0.965 + 0.22 * (af.m - 1), 5, dt, 0.78);
    const wb = isMale() ? 1.1 : 1;
    const order = ["r", "p", "m", "i"];
    // shadows first (whole hand)
    const shadow = { a: 0.5, dx: 10, dy: 16 };
    drawLayer("p_palm", A, 1, shadow);
    order.forEach(function (f) {
      const K = PK[f].slice(0, 2), T = PK[f].slice(2, 4);
      const u = unit(K, T);
      const Af = mul(A, fingerA(K, u, af[f], 0, wb));
      drawLayer("p_" + f, Af, 1, { a: 0.45, dx: 6 + 6 * (1 - af[f]), dy: 9 + 8 * (1 - af[f]) });
      if (af[f] < 0.95 && (f === "i" || f === "m")) {
        // curled fingertip turns under: darken toward tip
        const tip = ap(Af, T), kn = ap(Af, K);
        setStage();
        const gr = ctx.createRadialGradient(tip[0], tip[1], 2, tip[0], tip[1], 26);
        gr.addColorStop(0, "rgba(40,16,12," + (0.38 * (0.95 - af[f]) / 0.3).toFixed(3) + ")");
        gr.addColorStop(1, "rgba(40,16,12,0)");
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(tip[0], tip[1], 26, 0, 7); ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        void kn;
      }
    });
    return A;
  }
  function kickPluck(string, idx) {
    sp("bob").v += -70;
    sp("prot").v += (idx % 2 ? 1 : -1) * 14;
  }
  /* ---------------- slap rig ---------------- */
  const SLAP_K = 0.92;   // sprite frame px -> stage px
  function drawSlap(t, dt, notes, mix) {
    let last = null, next = null;
    for (let k = 0; k < notes.length; k++) { if (notes[k].t <= t) last = notes[k]; else { next = notes[k]; break; } }
    const cur = next && next.t - t < 0.1 ? next : last;
    const pop = cur ? cur.string >= 2 : false;
    const popMix = sp("popMix").to(pop ? 1 : 0, 14, dt);
    const dl = last ? t - last.t : 9;
    const strike = dl < 0.06 ? 1 - dl / 0.06 : 0;
    const hit = sp("slapHit").to(strike, 40, dt);
    const s = SLAP_K;
    const xNeck = 1215;
    // slap thumb strikes E/A string near the neck end
    const tn = M.slap_thumb.nails[0];
    const sy = G.syT[cur ? Math.min(cur.string, 1) : 0];
    const A1 = handA(s, -3 + 4 * hit, tn[0], tn[1], xNeck, sy - 10 + 12 * hit - 10 * (1 - hit));
    const pn = M.slap_pop.nails.reduce((a, b) => (b[1] > a[1] ? b : a));
    const py = G.syT[cur ? Math.max(2, cur.string) : 3];
    const A2 = handA(s, 4 - 6 * hit, pn[0], pn[1], xNeck - 20, py + 4 - 16 * hit);
    if (popMix < 0.98) drawLayer("slap_thumb", A1, mix * (1 - popMix), { a: 0.5, dx: 10, dy: 16 });
    if (popMix > 0.02) drawLayer("slap_pop", A2, mix * popMix, { a: 0.5, dx: 10, dy: 16 });
  }
  /* ---------------- fret rig ---------------- */
  const FK = M.fk;
  const F_NEU = {};
  function fretPlan(shape) {
    const fr = shape.frets || [1, 2, 3, 3];
    const x = fr.map((f) => pressX(f));
    if (fr[2] === fr[3]) { const a = wireB(fr[3]), b = wireB(fr[3] - 1); x[2] = x[3] + 0.36 * (b - a); }
    return x;
  }
  function drawFret(t, dt, shapeNow, shapeAhead, onsetT) {
    const s = G.fret.scale * (isMale() ? 1.05 : 1);
    const still = mot.stillF;
    const wb = isMale() ? 1.1 : 1;
    const xs = fretPlan(shapeAhead);
    // neutral tips at hand origin
    const A0 = handA(s, G.fret.rot, 400, 500, 0, 0);
    let mx = 0;
    for (let f = 1; f <= 4; f++) { const T = FK[f].slice(2, 4); F_NEU[f] = ap(A0, T); mx += xs[f - 1] - F_NEU[f][0]; }
    mx /= 4;
    const press = still ? -1 : shapeNow.press;   // silence: every finger lifts off the strings
    const string = clamp(shapeNow.string | 0, 0, 3);
    const sy = G.syB[string] + BOT;
    const hx = sp("fhx").to(mx, 9, dt, 0.82);
    const slideV = sp("fhx").v;
    // grip: tight when pressing low strings or stretching, loose on open strings
    const gripT = press >= 0 ? (string <= 1 ? 1 : 0.55) : 0.15;
    const grip = sp("grip").to(gripT, 5, dt, 0.9);
    const tipYs = [1, 2, 3, 4].map((f) => F_NEU[f][1]);
    const meanTip = tipYs.reduce((a, b) => a + b, 0) / 4;
    const wantY = (press >= 0 ? sy : BOT + (G.syB[1] + G.syB[2]) / 2) - meanTip + 10 - 4 * grip;
    // no idle bob: the hand only breathes with the groove while notes sound, and is dead still on rests
    const hy = sp("fhy").to(wantY, 8, dt, 0.84) + Math.sin(2 * Math.PI * t / ((mot.beat || 0.5) * 2)) * 0.7 * mot.actF;
    const tilt = clamp(-slideV * 0.012, -4, 4) + sp("lean").to(press >= 0 ? (press - 1.5) * 1.2 : 0, 7, dt, 0.85);
    const A = handA(s, G.fret.rot + tilt, 400, 500, hx, hy);
    // thumb behind neck: subtle peek only when the grip wraps high
    const peekT = grip > 0.6 && string <= 1 ? 4 + 7 * (grip - 0.6) / 0.4 : 0;
    const peek = sp("peek").to(peekT, 9, dt);
    const boardTop = BOT + G.boardTopB;
    if (peek > 0.4) {
      const kx = (ap(A, FK[2].slice(0, 2))[0] + ap(A, FK[3].slice(0, 2))[0]) / 2;
      const tip = M.f_thumb.tip;
      const At = handA(s * 1.0, -14, tip[0], tip[1] + M.f_thumb.y, kx, boardTop - peek);
      ctx.save(); setStage(); ctx.beginPath(); ctx.rect(0, BOT, W, boardTop - BOT + 0.5); ctx.clip();
      drawLayer("f_thumb", At, 0.96, { a: 0.35, dx: 2, dy: 3 });
      ctx.restore();
    }
    // palm
    drawLayer("f_palm", A, 1, { a: 0.5, dx: 9, dy: 14 });
    const info = [];
    for (let f = 1; f <= 4; f++) {
      const i = f - 1;
      const pressing = press === i;
      // press fast and firm, release with a slower, softer ease (finger pads peel off the string)
      const lift = sp("lift" + f).to(pressing ? 0 : 1, pressing ? 30 : (still ? 11 : 16), dt, pressing ? 0.95 : 0.88);
      const tx = sp("fx" + f).to(xs[i], 20 - 2 * i, dt, 0.82);
      const hoverY = sy + (still ? 13 : 9);
      const ty = sp("fy" + f).to(pressing ? sy : hoverY, 20 - 2 * i, dt, 0.86);
      const K = FK[f].slice(0, 2), T = FK[f].slice(2, 4);
      const Ko = ap(A, K), To = ap(A, T);
      const tgt = [tx, ty + 6 * lift];
      const v0 = [To[0] - Ko[0], To[1] - Ko[1]], v1 = [tgt[0] - Ko[0], tgt[1] - Ko[1]];
      let rot = (Math.atan2(v1[1], v1[0]) - Math.atan2(v0[1], v0[0])) * 180 / Math.PI;
      rot = clamp(rot, -24, 24);
      let a = clamp(Math.hypot(v1[0], v1[1]) / Math.hypot(v0[0], v0[1]), 0.74, 1.3);
      a *= 1 - 0.03 * (1 - lift);
      const u = unit(K, T);
      const Af = mul(A, fingerA(K, u, a, rot, wb));
      info.push({ f: f, A: Af, lift: lift, tip: ap(Af, T), pressing: pressing });
    }
    // inner palm depth between finger spaces when arching
    const arch = 1 - info.reduce((m, q) => Math.min(m, q.lift), 1);
    if (arch > 0.05 || grip > 0.3) {
      setStage();
      for (let f = 1; f < 4; f++) {
        const a = ap(A, FK[f].slice(0, 2)), b = ap(A, FK[f + 1].slice(0, 2));
        const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 - 18;
        const gr = ctx.createRadialGradient(cx, cy, 1, cx, cy, 22);
        gr.addColorStop(0, "rgba(30,10,8," + (0.22 * arch + 0.1 * grip).toFixed(3) + ")");
        gr.addColorStop(1, "rgba(30,10,8,0)");
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, 22, 0, 7); ctx.fill();
      }
    }
    // contact cues under fingers
    info.forEach(function (q) {
      if (q.lift > 0.6 || still) return;
      const fret = shapeNow.frets ? shapeNow.frets[q.f - 1] : 0;
      const wx = wireB(fret);
      const k = 1 - q.lift;
      setStage();
      ctx.globalAlpha = 0.5 * k;
      ctx.fillStyle = "#05070c";
      ctx.beginPath(); ctx.ellipse(q.tip[0] + 1, sy + 3, 9, 4, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.85 * k;
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(wx + 1, sy); ctx.lineTo(q.tip[0] - 6, sy + 0.8); ctx.stroke();
      ctx.fillStyle = "#fff6e8"; ctx.beginPath(); ctx.arc(wx, sy, 2.4, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    });
    // fingers back to front: pinky first
    for (let k = 3; k >= 0; k--) {
      const q = info[k];
      drawLayer("f_" + q.f, q.A, 1, { a: 0.62 - 0.26 * q.lift, dx: 2 + 8 * q.lift, dy: 3 + 12 * q.lift });
      if (look.rings && q.f === 3) {
        const K = FK[3].slice(0, 2), T = FK[3].slice(2, 4);
        const p = ap(q.A, [K[0] + (T[0] - K[0]) * 0.22, K[1] + (T[1] - K[1]) * 0.22]);
        setStage();
        const gr = ctx.createLinearGradient(p[0] - 14, 0, p[0] + 14, 0);
        gr.addColorStop(0, "#7d848e"); gr.addColorStop(0.5, "#f6f7f9"); gr.addColorStop(1, "#6b727c");
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(p[0], p[1], 15, 4.5, 0, 0, 7); ctx.fill();
      }
    }
    // finger badges
    if (look.numbers) {
      info.forEach(function (q) {
        const x = q.tip[0], y = q.tip[1] - 17;
        setStage();
        if (q.lift < 0.5 && !still) {
          const age = Math.max(0, t - onsetT);
          const pulse = 1 + 0.4 * Math.exp(-age / 0.12);
          const g = ctx.createRadialGradient(x, y, 2, x, y, 22 * pulse);
          g.addColorStop(0, "rgba(255,60,60,.55)"); g.addColorStop(1, "rgba(255,60,60,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 22 * pulse, 0, 7); ctx.fill();
          ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 11.5 * pulse, 0, 7); ctx.fill();
          ctx.fillStyle = "#e01426"; ctx.beginPath(); ctx.arc(x, y, 9.5 * pulse, 0, 7); ctx.fill();
          ctx.fillStyle = "#fff";
        } else {
          ctx.globalAlpha = 0.75;
          ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
          ctx.fillStyle = "#2b3140"; ctx.beginPath(); ctx.arc(x, y, 7.5, 0, 7); ctx.fill();
          ctx.fillStyle = "#fff";
        }
        ctx.font = "800 12px -apple-system, 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String(q.f), x, y + 0.5);
        ctx.globalAlpha = 1;
      });
    }
  }
  /* ---------------- silence / rest detection ---------------- */
  // stillF / stillP: the fretting / plucking hand should be lifted and dead still right now.
  const mot = { stillF: false, stillP: false, actF: 1, actP: 1, beat: 0.5, rest: false, wasStill: false };
  function restState(o, t, notes) {
    let last = null, next = null;
    for (let k = 0; k < notes.length; k++) { if (notes[k].t <= t + 1e-4) last = notes[k]; else { next = notes[k]; break; } }
    const beat = o.beat || 0.5;
    const gapNext = next ? next.t - t : 9;
    const since = last ? t - last.t : 9;
    // a note rings until the next one, unless the gap is long (>= 2 beats): then it rings ~1 beat and the bass rests
    const span = last && next ? next.t - last.t : 9;
    const dur = last ? (last.d || (span >= 2 * beat ? beat : span)) : 0;
    const explicitRest = !!(o.note && o.note.rest) || o.rest === true;
    const silent = o.playing === false || explicitRest || !last || (since > dur && gapNext > 0.35);
    mot.rest = silent;
    mot.beat = beat;
    mot.stillF = o.playing === false || (silent && gapNext > 0.12);
    mot.stillP = o.playing === false || (silent && gapNext > 0.08);
  }
  function motionEnergy() {
    let e = 0;
    ["fhx", "fhy", "grip", "lean", "peek", "lift1", "lift2", "lift3", "lift4", "fx1", "fx2", "fx3", "fx4", "fy1", "fy2", "fy3", "fy4"].forEach((k) => { if (S[k]) e += Math.abs(S[k].v); });
    return e;
  }
  /* ---------------- frame ---------------- */
  let lastKey = "", lastOnset = -1e9, noteCount = 0;
  let lastHost = "";
  function frame(o) {
    if (!cv || !ctx) return;
    const host = cv.parentNode;
    const hk = host ? host.clientWidth + "x" + host.clientHeight : "";
    if (hk !== lastHost) { lastHost = hk; resize(); }
    if (!ready) { setStage(); ctx.fillStyle = "#0b1020"; ctx.fillRect(0, 0, W, H); return; }
    const t = o.t, dt = clamp(o.dt || 0.016, 0.001, 0.05);
    const notes = (o.notes || []).filter((n) => n && !n.rest).slice().sort((a, b) => a.t - b.t);
    assignFingers(notes);
    restState(o, t, notes);
    mot.actF = sp("actF").to(mot.stillF ? 0 : 1, 6, dt);
    mot.actP = sp("actP").to(mot.stillP ? 0 : 1, 6, dt);
    if (mot.actF < 0.002) mot.actF = 0;
    if (mot.actP < 0.002) mot.actP = 0;
    if (o.playing === false) { for (let i = 0; i < 4; i++) { vib.top[i].length = 0; vib.bot[i].length = 0; } }
    else if (mot.rest && !mot.wasStill) { ["top", "bot"].forEach((p) => vib[p].forEach((l) => l.forEach((e) => { if (!e.mute) e.mute = t; }))); }
    mot.wasStill = mot.rest;
    if (o.playing !== false && o.note && !o.note.rest && o.note.key !== lastKey) {
      lastKey = o.note.key; lastOnset = t; noteCount++;
      excite(o.note.string | 0, o.note.fret | 0, t);
      kickPluck(o.note.string | 0, noteCount);
    } else if (o.note && o.note.rest) lastKey = o.note.key;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#070a12"; ctx.fillRect(0, 0, cv.width, cv.height);
    setStage();
    ctx.drawImage(bgTop || imgs["stage_top.webp"], 0, 0, W, TH);
    ctx.fillStyle = "#05070d"; ctx.fillRect(0, TH, W, GAP);
    ctx.drawImage(bgBot || imgs["stage_bot.webp"], 0, BOT, W, BH);
    drawStrings(t, mot.rest ? null : o.note);
    // pluck hand (clip to top panel)
    const slapOn = look.slap || (look.autoSlap && o.note && (o.note.tech === "T" || o.note.tech === "P"));
    const mix = sp("slapMix").to(slapOn ? 1 : 0, 9, dt);
    ctx.save(); setStage(); ctx.beginPath(); ctx.rect(0, 0, W, TH); ctx.clip();
    if (mix < 0.98) { ctx.globalAlpha = 1; drawPluckAlpha(t, dt, notes, o.beat || 0.5, 1 - mix); }
    if (mix > 0.02) drawSlap(t, dt, notes, mix);
    ctx.restore();
    ctx.save(); setStage(); ctx.beginPath(); ctx.rect(0, BOT, W, BH); ctx.clip();
    drawFret(t, dt, o.shape || { frets: [1, 2, 3, 3], press: -1, string: 1 }, o.shapeAhead || o.shape || { frets: [1, 2, 3, 3], press: -1, string: 1 }, lastOnset);
    ctx.restore();
    // panel vignette for studio depth
    setStage();
    const vg = ctx.createLinearGradient(0, 0, 0, TH);
    vg.addColorStop(0, "rgba(0,0,0,.28)"); vg.addColorStop(0.12, "rgba(0,0,0,0)"); vg.addColorStop(0.9, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.25)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, TH);
  }
  function drawPluckAlpha(t, dt, notes, beat, alpha) {
    if (alpha >= 0.999) { drawPluck(t, dt, notes, beat); return; }
    baseA = alpha; drawPluck(t, dt, notes, beat); baseA = 1; ctx.globalAlpha = 1;
  }
  function setLook(o) { Object.assign(look, o || {}); retint(); }
  window.XBassStage33 = {
    mount: mount, frame: frame, resize: resize, setLook: setLook, look: look, canvas: function () { return cv; }, geo: G,
    motion: function () { return { stillF: mot.stillF, stillP: mot.stillP, rest: mot.rest, actF: mot.actF, actP: mot.actP, energy: motionEnergy() }; }
  };
})();
