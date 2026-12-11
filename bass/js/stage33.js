/* X-BASS 3.5 stage: photoreal canvas rig with spring physics (60 fps rAF driven by app.js tick).
   3.4: hands rest completely still on pauses/rests, organic under-damped springs, Male/Female hands, tattoos.
   3.5: auto-detected technique (XBassTech35): slap / pop (rubber-band pull + snap-back), slides, hammer/pull, vibrato,
        strums; pluck-point string modes, I-M walking with rakes, floating thumb anchor, fret-hand anticipation. */
(function () {
  "use strict";
  const M = window.XBassMeta33;
  const G = M.geo;
  const W = G.W, TH = G.topH, GAP = G.gap, BH = G.botH, H = TH + GAP + BH;
  const BOT = TH + GAP;
  const SC = M.sc;
  const gT = G.syT[1] - G.syT[0], gB = G.syB[1] - G.syB[0];
  const IMG = "img33/";
  const V = "?v=3.6";
  const LAYERS = ["p_palm", "p_i", "p_m", "p_r", "p_p", "f_palm", "f_1", "f_2", "f_3", "f_4", "f_thumb", "slap_thumb", "slap_pop"];
  const imgs = {};
  let cv = null, ctx = null, dpr = 1, ready = false, loading = false, baseA = 1;
  let bgTop = null, bgBot = null, tinted = {};
  const look = {
    body: "", guard: "", neck: "", theme: "", matchHead: false, nail: "#d0101c", gloss: true, finish: "", skin: 1,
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
    // theme colour: re-colour the dark navy studio backdrop (neutral black pickups / strings stay untouched)
    const thC = hex(look.theme);
    if (thC) {
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2], L = 0.3 * r + 0.59 * g + 0.11 * b;
        if (L > 80 || b - r < 5 || Mk[i] + Mk[i + 1] + Mk[i + 2] > 60) continue;
        const w = clamp((80 - L) / 30, 0, 1) * clamp((b - r - 4) / 6, 0, 1), k = clamp(L / 18, 0.3, 2.4) * 0.85;
        for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * (1 - w) + clamp(thC[j] * k, 0, 255) * w;
      }
    }
    P.x.putImageData(P.d, 0, 0);
    return P.c;
  }
  const SKIN = [[1.06, 1.04, 1.04], [1, 1, 1], [0.9, 0.84, 0.8], [0.74, 0.64, 0.58], [0.55, 0.45, 0.4]];
  /* 3.6 nails: polish (gloss / matte / chipped / pattern) or "No polish" natural nails. Natural nails are rebuilt per
     pixel from the nail's own axis: translucent plate over a warm nail bed tuned per skin tone (pinkish-taupe /
     mauve-brown on deep skin), a soft lunula at the cuticle, a creamy free edge at the tip and a darker cuticle rim. */
  const NBED = [[236, 178, 172], [224, 160, 150], [200, 136, 124], [166, 110, 102], [134, 90, 88]];
  const NEDGE = [[246, 238, 228], [242, 232, 218], [236, 224, 208], [226, 212, 196], [214, 198, 184]];
  const NLUN = [[248, 228, 224], [244, 220, 212], [230, 200, 190], [204, 170, 160], [176, 144, 138]];
  function nailAxis(name, m, kx, ky) {
    let kk = null;
    if (name[0] === "f" && /^f_[1-4]$/.test(name)) kk = FK[name.slice(2)];
    else if (/^p_[imrp]$/.test(name)) kk = PK[name.slice(2)];
    else if (name === "f_thumb" && m.tip) kk = [m.x + m.w * 0.35, m.y + m.h, m.tip[0], m.tip[1] + m.y];
    if (!kk || kk.length < 4) return null;
    const K = [(kk[0] - m.x) * kx, (kk[1] - m.y) * ky], T = [(kk[2] - m.x) * kx, (kk[3] - m.y) * ky];
    const l = Math.hypot(T[0] - K[0], T[1] - K[1]) || 1;
    return { K: K, u: [(T[0] - K[0]) / l, (T[1] - K[1]) / l], len: l };
  }
  function hash2(x, y) { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function tintHand(name) {
    const im = imgs[name]; if (!im) return null;
    const P = pixels(im); const d = P.d.data;
    const m = M[name] || { x: 0, y: 0, w: P.c.width, h: P.c.height };
    const male = isMale();
    const polish = male ? null : hex(look.nail);
    const fin = look.finish || (look.gloss ? "gloss" : "matte");
    const si = clamp(look.skin | 0, 0, 4);
    const sk0 = SKIN[si];
    const sk = male ? [sk0[0] * 0.97, sk0[1] * 0.9, sk0[2] * 0.86] : sk0;
    const strictOnly = !!(M[name] && M[name].nails);
    const Wd = P.c.width, Ht = P.c.height;
    let core = null;
    if (strictOnly) {
      const m0 = new Uint8Array(Wd * Ht);
      for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (d[i + 3] > 4 && r > 120 && g < 0.32 * r && b < 0.42 * r) m0[i >> 2] = 1; }
      core = new Uint8Array(Wd * Ht);
      for (let y = 2; y < Ht - 2; y++) for (let x = 2; x < Wd - 2; x++) {
        if (!m0[y * Wd + x]) continue;
        for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) core[(y + oy) * Wd + x + ox] = 1;
      }
    }
    const nearNail = (i) => !core || core[i >> 2] === 1;
    // pass 1: nail mask + extent along the finger axis
    const mask = new Uint8Array(Wd * Ht);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 4) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (r > 120 && g < 0.55 * r && b < 0.62 * r && r - g > 60 && nearNail(i)) mask[i >> 2] = 1;
    }
    // drop stray reddish skin pixels (creases / knuckles): a nail pixel needs nail neighbours
    const iso = [];
    for (let y = 1; y < Ht - 1; y++) for (let x = 1; x < Wd - 1; x++) {
      const p = y * Wd + x; if (!mask[p]) continue;
      let n = 0; for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) n += mask[p + oy * Wd + ox];
      if (n < 5) iso.push(p);
    }
    iso.forEach((p) => { mask[p] = 0; });
    const ax = nailAxis(name, m, Wd / m.w, Ht / m.h);
    let pMin = 1e9, pMax = -1e9;
    const proj = (x, y) => ax ? (x - ax.K[0]) * ax.u[0] + (y - ax.K[1]) * ax.u[1] : y;
    if (ax) {
      const ps = [];
      for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) if (mask[y * Wd + x]) ps.push(proj(x, y));
      if (ps.length) { ps.sort((a, b) => a - b); pMin = ps[Math.floor(ps.length * 0.03)]; pMax = ps[Math.floor(ps.length * 0.985)]; }
      pMin = Math.max(pMin, pMax - 0.3 * ax.len);   // the nail is the last ~30 % of the finger: ignore stray pixels nearer the knuckle
    }
    const span = pMax - pMin;
    const perp = (x, y) => ax ? -(x - ax.K[0]) * ax.u[1] + (y - ax.K[1]) * ax.u[0] : x;
    let wMin = 0, wMax = 1;
    if (ax) {
      const ws = [];
      for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) if (mask[y * Wd + x]) ws.push(perp(x, y));
      if (ws.length) { ws.sort((a, b) => a - b); wMin = ws[Math.floor(ws.length * 0.03)]; wMax = ws[Math.floor(ws.length * 0.97)]; }
    }
    const wC = (wMin + wMax) / 2, wH = Math.max(1, (wMax - wMin) / 2);
    const bed = NBED[si].map((c, j) => male ? c * [0.98, 0.94, 0.93][j] : c), edgeC = NEDGE[si], lun = NLUN[si];
    const PC = polish || [208, 16, 28];
    const contrast = (0.3 * PC[0] + 0.59 * PC[1] + 0.11 * PC[2]) > 140 ? [34, 30, 36] : [246, 240, 232];
    function natural(i, x, y, L, spec, v, edge) {
      let c = bed.slice();
      const wq = (perp(x, y) - wC) / wH, half = Math.max(0, 1 - wq * wq);
      if (v < 0.22 && !edge) { const k = 0.38 * (1 - v / 0.22) * half; c = c.map((q, j) => q + (lun[j] - q) * k); }
      if (v > 0.78) { const k = ss((v - 0.78) / 0.2); c = c.map((q, j) => q + (edgeC[j] - q) * k); }
      const shade = edge ? clamp(L, 0.45, 0.9) : clamp(L, 0.5, 1.12);
      if (edge) spec = 0;
      let dark = 1;
      if (edge) dark = v < 0.4 ? (si >= 3 ? 0.6 : 0.74) : 0.86;
      const sheen = fin === "matte" ? 0.05 : fin === "gloss" ? 0.3 : 0.2;
      for (let j = 0; j < 3; j++) d[i + j] = clamp(c[j] * shade * dark + spec * sheen, 0, 255);
    }
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
      const p = y * Wd + x, i = p * 4;
      if (d[i + 3] < 4) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (mask[p]) {
        const L = (0.3 * r + 0.59 * g + 0.11 * b) / 70;
        const spec = Math.max(0, (g + b) / 2 - 70) * 1.6;
        const v = ax && span > 2 ? clamp((proj(x, y) - pMin) / span, 0, 1) : 0.5;
        const edge = !(x > 0 && x < Wd - 1 && y > 0 && y < Ht - 1 && mask[p - 1] && mask[p + 1] && mask[p - Wd] && mask[p + Wd]);
        if (!polish) { natural(i, x, y, L, spec, v, edge); continue; }
        if (fin === "chipped") {
          // worn polish: ragged bare patches grow toward the free edge and along the side walls
          const n = vnoise(x / 3.2, y / 3.2) * 0.75 + vnoise(x / 1.4, y / 1.4) * 0.25;
          if (n < (v - 0.62) * 2.4 || (edge && n < 0.22)) { natural(i, x, y, L, spec, v, false); continue; }
        }
        let N = PC;
        if (fin === "pattern" && v > 0.76) N = contrast;   // French-tip design in a contrasting colour
        let sp2 = spec;
        if (fin === "matte") sp2 *= 0.15;
        for (let j = 0; j < 3; j++) d[i + j] = clamp(N[j] * Math.min(L, 1.25) + sp2, 0, 255);
        if (fin === "pattern" && v > 0.72 && v <= 0.76) for (let j = 0; j < 3; j++) d[i + j] = clamp(d[i + j] * 0.7, 0, 255);
      } else if (sk[0] !== 1) {
        d[i] = clamp(r * sk[0], 0, 255); d[i + 1] = clamp(g * sk[1], 0, 255); d[i + 2] = clamp(b * sk[2], 0, 255);
      }
    }
    // anti-aliased polish fringe around each nail (not in the mask): re-tone it so no red halo survives a colour change
    if (!strictOnly) for (let y = 2; y < Ht - 2; y++) for (let x = 2; x < Wd - 2; x++) {
      const p = y * Wd + x, i = p * 4;
      if (mask[p] || d[i + 3] < 4) continue;
      let near = false;
      for (let oy = -2; oy <= 2 && !near; oy++) for (let ox = -2; ox <= 2; ox++) if (mask[p + oy * Wd + ox]) { near = true; break; }
      if (!near) continue;
      const r = d[i] / (sk[0] || 1), g = d[i + 1] / (sk[1] || 1);
      const w = clamp((r - g - 45) / 70, 0, 1);
      if (w <= 0) continue;
      const v = ax && span > 2 ? clamp((proj(x, y) - pMin) / span, 0, 1) : 0.5;
      const tgt = polish && fin !== "chipped" ? PC.map((c) => c * 0.72) : bed.map((c) => c * (v < 0.4 ? (si >= 3 ? 0.55 : 0.7) : 0.8));
      for (let j = 0; j < 3; j++) d[i + j] = clamp(d[i + j] * (1 - w) + tgt[j] * w, 0, 255);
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
  const POP_P = 22;          // rubber-band pull of a popped string (stage px)
  const pull = { s: -1, p: 0, x0: 0, fret: 0 };   // live pre-release pop pull
  const flash = [];          // snap-back / slap impact flashes
  // pluck-point modes: a string released from a triangle peaked at the pluck point u0
  function modes(u0) {
    const c = [];
    let nrm = 0;
    for (let k = 1; k <= 4; k++) { c.push(Math.sin(k * Math.PI * u0) / (k * k)); nrm += c[k - 1] * Math.sin(k * Math.PI * u0); }
    return c.map((v) => v / (nrm || 1));
  }
  function excite(string, fret, t, kind, x0, keep) {
    if (!keep) {
      for (let s = 0; s < 4; s++) ["top", "bot"].forEach((p) => vib[p][s].forEach((e) => { if (!e.mute) e.mute = t; }));
    }
    const Lt = G.LT * Math.pow(2, -fret / 12);
    const u0 = clamp(((x0 || 1060) - G.bridgeT) / Lt, 0.06, 0.94);
    const slap = kind === "slap", pop = kind === "pop";
    // pop releases from the pulled-out position (negative), slap drives the string down into the frets
    const aT = pop ? -POP_P : slap ? 6.2 : 3.4;
    vib.top[string].push({ t0: t, fret: fret, a: aT, kind: kind, x0: x0 || 1060, c: modes(u0), tau: pop || slap ? 0.6 : 0.9 });
    vib.bot[string].push({ t0: t, fret: fret, a: pop ? 4.6 : slap ? 4 : 2.4, kind: kind, tau: pop || slap ? 0.6 : 0.9 });
    ["top", "bot"].forEach((p) => { if (vib[p][string].length > 3) vib[p][string].shift(); });
    if (slap || pop) flash.push({ t0: t, s: string, x0: x0, kind: kind });
    if (flash.length > 4) flash.shift();
  }
  function envAt(e, t) {
    const dt = t - e.t0;
    if (dt < 0) return 0;
    let a = e.a * Math.exp(-dt / (e.tau || 0.9));
    if (!e.kind || e.kind === "finger") a *= 1 - Math.exp(-dt / 0.012);
    if (e.mute && t > e.mute) a *= Math.exp(-(t - e.mute) / 0.07);
    return a;
  }
  function stringPath(panel, i, t, y0, x0, x1, segs) {
    const list = vib[panel][i];
    const pts = [], lift = [];
    let maxA = 0, maxL = 0;
    const pl = panel === "top" && pull.s === i && pull.p > 0.05 ? pull : null;
    const plL = pl ? G.LT * Math.pow(2, -pl.fret / 12) : 1, plU = pl ? clamp((pl.x0 - G.bridgeT) / plL, 0.05, 0.95) : 0;
    for (let k = 0; k <= segs; k++) {
      const x = x0 + (x1 - x0) * k / segs;
      let y = y0, lf = 0;
      if (pl) {
        // rubber band: string hooked at x0 and pulled out, straight lines to bridge and fret
        const u = (x - G.bridgeT) / plL;
        if (u > 0 && u < 1) { const tri = u < plU ? u / plU : (1 - u) / (1 - plU); y -= pl.p * tri; lf = pl.p * tri; }
      }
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
        let disp;
        if (e.c) {
          // modes excited from the exact pluck / slap / pop point
          disp = 0;
          for (let m = 0; m < 4; m++) disp += e.c[m] * Math.sin((m + 1) * Math.PI * u) * Math.cos((m + 1) * (1 + 0.01 * m) * w * dt) * Math.exp(-dt * m * 3);
          disp *= A;
          if (e.kind === "slap" || e.kind === "pop") {
            // shockwave: two pulses racing away from the strike point
            const S = (e.kind === "pop" ? 5 : 6.5) * Math.exp(-dt / 0.07) * (e.mute && t > e.mute ? Math.exp(-(t - e.mute) / 0.05) : 1);
            const d1 = (x - e.x0 - 2300 * dt) / 26, d2 = (x - e.x0 + 2300 * dt) / 26;
            disp += S * (Math.exp(-d1 * d1) + Math.exp(-d2 * d2)) * Math.sin(Math.PI * u);
            if (e.kind === "pop" && dt < 0.05) lf += POP_P * (1 - dt / 0.05) * Math.max(0, disp / -POP_P);
          }
        } else {
          disp = A * (Math.sin(Math.PI * u) * Math.cos(w * dt) + 0.34 * Math.exp(-dt / 0.35) * Math.sin(2 * Math.PI * u) * Math.cos(2.03 * w * dt + 0.8) + 0.16 * Math.exp(-dt / 0.2) * Math.sin(3 * Math.PI * u) * Math.cos(3.1 * w * dt + 1.9));
        }
        y += disp;
        maxA = Math.max(maxA, Math.abs(A) * Math.sin(Math.PI * u));
      }
      if (panel === "bot" && bend.s === i && bend.a) {
        // fretted vibrato / bend: string pushed sideways behind the fretting fingertip
        const d = (x - bend.x) / 70;
        if (x < bend.x + 6) y += bend.a * Math.exp(-d * d);
      }
      pts.push(x, y); lift.push(lf); maxL = Math.max(maxL, lf);
    }
    return { pts: pts, maxA: maxA, lift: lift, maxL: maxL };
  }
  const bend = { s: -1, a: 0, x: 0 };
  function strokePts(pts) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
    ctx.stroke();
  }
  function drawStrings(t, active, only) {
    for (let p = 0; p < 2; p++) {
      const panel = p ? "bot" : "top";
      for (let i = 0; i < 4; i++) {
        if (only != null && (p || i !== only)) continue;
        const y0 = p ? BOT + G.syB[i] : G.syT[i];
        const x0 = p ? 0 : G.bridgeT, x1 = p ? G.nut + 2 : W;
        const th = (p ? G.thB[i] : G.thT[i]);
        const r = stringPath(panel, i, t, y0, x0, x1, p ? 70 : 90);
        setStage();
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(6,8,14,.42)"; ctx.lineWidth = th * 1.1;
        if (r.maxL > 0.3) {
          // lifted (popped) string: its shadow separates from it on the body
          ctx.beginPath();
          for (let k = 0; k < r.pts.length; k += 2) { const l = r.lift[k >> 1]; ctx[k ? "lineTo" : "moveTo"](r.pts[k] + 2.5 + 0.9 * l, r.pts[k + 1] + 5 + 2.2 * l); }
          ctx.globalAlpha = 0.85; ctx.stroke(); ctx.globalAlpha = 1;
        } else { ctx.save(); ctx.translate(p ? 1.5 : 2.5, p ? 3 : 5); strokePts(r.pts); ctx.restore(); }
        if (r.maxA > 0.25) {
          ctx.globalAlpha = Math.min(0.35, r.maxA * 0.09);
          ctx.strokeStyle = "#e9eef6"; ctx.lineWidth = th + r.maxA * 1.6;
          strokePts(r.pts);
          ctx.globalAlpha = 1;
        }
        if (look.glow && r.maxA > 0.3) { ctx.shadowColor = "rgba(255,90,90,.9)"; ctx.shadowBlur = 10 * fit.s * Math.min(1, r.maxA / 2); }
        const gr = ctx.createLinearGradient(0, y0 - th, 0, y0 + th);
        gr.addColorStop(0, "#6e737c"); gr.addColorStop(0.35, "#f4f6fa"); gr.addColorStop(0.6, "#b9bfc9"); gr.addColorStop(1, "#4b5059");
        ctx.strokeStyle = r.maxA > 0.3 && look.glow ? "#fff4f0" : r.maxL > 0.3 ? "#dfe4ec" : gr; ctx.lineWidth = th * (1 + 0.025 * r.maxL);
        strokePts(r.pts);
        ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
      }
    }
    if (only == null) drawFlashes(t);
  }
  function drawFlashes(t) {
    setStage();
    for (let k = 0; k < flash.length; k++) {
      const f = flash[k], dt = t - f.t0;
      if (dt < 0 || dt > 0.16) continue;
      const a = 1 - dt / 0.16, y = G.syT[f.s];
      ctx.globalCompositeOperation = "lighter";
      if (f.kind === "pop") {
        // snap-back: the string slams the fret wires under it - short bright clack along the fretboard
        const g = ctx.createLinearGradient(1180, 0, 1600, 0);
        g.addColorStop(0, "rgba(160,220,255,0)"); g.addColorStop(0.25, "rgba(190,235,255," + (0.55 * a).toFixed(3) + ")"); g.addColorStop(1, "rgba(160,220,255,0)");
        ctx.strokeStyle = g; ctx.lineWidth = 5 * a + 1.5;
        ctx.beginPath(); ctx.moveTo(1180, y); ctx.lineTo(1600, y); ctx.stroke();
        Object.keys(G.wiresT).forEach((n) => {
          const wx = G.wiresT[n]; if (wx > 1600 || wx < 1200) return;
          const r = ctx.createRadialGradient(wx, y, 0, wx, y, 9 * a + 3);
          r.addColorStop(0, "rgba(255,255,255," + (0.8 * a).toFixed(3) + ")"); r.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = r; ctx.beginPath(); ctx.arc(wx, y, 9 * a + 3, 0, 7); ctx.fill();
        });
      } else {
        // slap: warm impact bloom where the thumb hits
        const x = f.x0 || 1215, R0 = 16 + 40 * (1 - a);
        const r = ctx.createRadialGradient(x, y, 0, x, y, R0);
        r.addColorStop(0, "rgba(255,226,170," + (0.6 * a).toFixed(3) + ")"); r.addColorStop(1, "rgba(255,200,120,0)");
        ctx.fillStyle = r; ctx.beginPath(); ctx.ellipse(x, y, R0 * 1.6, R0 * 0.6, 0, 0, 7); ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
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
      if (n.t <= pick.lastT) { pick.fin[key] = pick.lastF || "i"; continue; }
      const prev = pick.lastF || "m";
      const gap = n.t - pick.lastT;
      // strum (<45 ms) and descending rakes (G->D->A->E) keep the same finger; otherwise I-M alternate
      const rake = gap < 0.045 || (pick.lastS != null && n.string < pick.lastS && gap <= 0.4);
      pick.fin[key] = rake ? prev : prev === "i" ? "m" : "i";
      pick.lastF = pick.fin[key]; pick.lastT = n.t; pick.lastS = n.string;
    }
  }
  function fingerOf(n) { return pick.fin[n.t.toFixed(3)] || "i"; }
  function pluckTargets(t, notes, still) {
    // per finger: last onset and next onset
    const out = { i: null, m: null };
    if (still) {
      // bass is silent: both fingers float back to a relaxed neutral above the A string and hold
      out.i = { y: G.syT[1] - 0.2 * gT, w: 9, fl: 0 }; out.m = { y: G.syT[1] - 0.05 * gT, w: 9, fl: 0 };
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
      let y, w = 24, fl = 0;
      const dl = last ? t - last.t : 9;
      const dn = next ? next.t - t : 9;
      // apoyando: hooked just behind the string, pull through with knuckle flexion, rest on the next string, rebound
      if (dl < 0.075) { y = prep(last.string) + (rest(last.string) - prep(last.string)) * eOut(dl / 0.07); w = 95; fl = 1 - dl / 0.075; }
      else if (dn < 0.085) { const u = 1 - dn / 0.085; y = prep(next.string) + 0.32 * gT * Math.sin(Math.PI * Math.min(1, u * 0.9)); w = 40; }
      else if (dl < 0.15) { y = rest(last.string); w = 30; }
      else if (next && dn < 0.7) { y = prep(next.string); w = 16; }
      else { y = G.syT[1] + 0.15 * gT; w = 6; }
      out[f] = { y: y, w: w, fl: fl };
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
    // floating thumb: pickup edge for E/A, rests on E for D, on A for G
    const thumbY = sp("thumbY").to(tgtS <= 1 ? G.pickTop : G.syT[tgtS - 2] - 3, still ? 8 : 13, dt, 0.86);
    const thumbX = sp("thumbX").to(G.pickJ[0] - (tgtS <= 1 ? 0 : 4), still ? 8 : 13, dt, 0.86);
    // groove sway lives only while the bass is actually sounding; it fades to zero on rests/pauses
    const act = mot.actP;
    const sway = Math.sin(2 * Math.PI * t / (beat * 2)) * 1.4 * act;
    const rot = G.pluck.rot + sp("prot").to(0, 8, dt, 0.72) + Math.sin(2 * Math.PI * t / (beat * 4)) * 0.6 * act;
    const bob = sp("bob").to(0, 11, dt, 0.7);
    const sweep = sp("sweep").to(0, 14, dt, 0.75);   // diagonal brush on strums
    const A = handA(s, rot, PK.thumb_pad[0], PK.thumb_pad[1], thumbX + sway * 0.4 + sweep, thumbY + bob + sway * 0.3 - 0.35 * sweep);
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
      const flex = f === "i" || f === "m" ? sp("fl" + f).to(tg[f].fl, 40, dt, 0.8) : 0;
      const Af = mul(A, fingerA(K, u, af[f], -5 * flex, wb));
      if (f === "i" || f === "m") pick["x" + f] = ap(Af, T)[0];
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
  function kickPluck(string, idx, strum) {
    sp("bob").v += -70;
    sp("prot").v += (idx % 2 ? 1 : -1) * 14;
    if (strum) sp("sweep").v += -260;
  }
  /* ---------------- slap rig ---------------- */
  const SLAP_K = 0.92;   // sprite frame px -> stage px
  // pop pose + rubber-band pull, computed before the strings are drawn so string and finger move as one
  const popPose = { y: 0, rot: 4, sc: 1 };
  function popPrep(t, dt, notes) {
    let last = null, next = null;
    for (let k = 0; k < notes.length; k++) { if (notes[k].t <= t + 1e-4) last = notes[k]; else { next = notes[k]; break; } }
    const kd = (n) => (n && n.tq ? n.tq.k : "finger");
    const cur = next && next.t - t < 0.13 && kd(next) !== "finger" ? next : last;
    const dl = last ? t - last.t : 9, dn = next ? next.t - t : 9;
    const xNeck = 1215;
    const popN = kd(next) === "pop" && dn < 0.24 ? next : kd(last) === "pop" && dl < 0.35 ? last : null;
    const pS = popN ? popN.string : cur ? Math.max(2, cur.string) : 3;
    const py = sp("popY").to(G.syT[pS], 26, dt, 0.85);
    let y = py - 14, rot = 4, sc = 1;
    pull.s = -1; pull.p = 0;
    if (popN && popN === next) {
      const hook = ss((0.24 - dn) / 0.08), pf = Math.pow(clamp((0.16 - dn) / 0.16, 0, 1), 1.4);
      y = py - 14 * (1 - hook) + 4 * hook - POP_P * pf; rot = 4 + 7 * pf; sc = 1 + 0.035 * pf;
      if (pf > 0) { pull.s = pS; pull.p = POP_P * pf; pull.x0 = xNeck - 20; pull.fret = popN.fret | 0; }
    } else if (popN) {
      const fly = eOut(dl / 0.05), back = ss((dl - 0.05) / 0.25);
      const y1 = py + 4 - POP_P - 10 * fly;
      y = y1 + (py - 14 - y1) * back; rot = 11 - 7 * back; sc = 1.035 - 0.035 * back;
    }
    popPose.y = y; popPose.rot = rot; popPose.sc = sc;
  }
  function drawSlap(t, dt, notes, mix) {
    let last = null, next = null;
    for (let k = 0; k < notes.length; k++) { if (notes[k].t <= t + 1e-4) last = notes[k]; else { next = notes[k]; break; } }
    const kd = (n) => (n && n.tq ? n.tq.k : "finger");
    const cur = next && kd(next) !== "finger" && next.t - t < (kd(next) === "pop" ? 0.24 : 0.13) ? next : last;
    const isPop = kd(cur) === "pop" || (kd(cur) === "finger" && cur && cur.string >= 2);
    const popMix = isPop ? 1 : 0;   // thumb <-> pop: hard cut on the fast rebound (a dissolve would double-expose the hand)
    const dl = last ? t - last.t : 9, dn = next ? next.t - t : 9;
    const s = SLAP_K, xNeck = 1215;
    // --- thumb slap: wind-down from the forearm, knuckle strikes E/A over the neck end, crisp rebound
    const slapN = kd(next) === "slap" && dn < 0.12 ? next : kd(last) === "slap" ? last : null;
    let off = -18;
    if (slapN === next) off = -18 * Math.pow(dn / 0.12, 2);
    else if (slapN && dl < 0.4) off = -18 + 18 * Math.exp(-dl / 0.03) * Math.cos(dl * 45);
    const strike = 1 + off / 18;
    const tn = M.slap_thumb.nails[0];
    const sS = slapN ? Math.min(slapN.string, 1) : cur ? Math.min(cur.string, 1) : 0;
    const sy = sp("slapY").to(G.syT[sS], 26, dt, 0.85);
    const A1 = handA(s, -5 + 8 * strike, tn[0], tn[1], xNeck, sy + off + 2);
    const pp = popPose, y = pp.y, rot = pp.rot, sc = pp.sc, pn = M.slap_pop.nails.reduce((a, b) => (b[1] > a[1] ? b : a));
    const A2 = handA(s * sc * 0.82, rot - 2, pn[0], pn[1], xNeck - 20, y);
    if (popMix < 0.98) drawLayer("slap_thumb", A1, mix * (1 - popMix), { a: 0.5, dx: 10 + 6 * (1 - strike), dy: 16 + 8 * (1 - strike) });
    if (popMix > 0.02) drawLayer("slap_pop", A2, mix * popMix, { a: 0.5, dx: 10 + 30 * (sc - 1) * 10, dy: 16 + 50 * (sc - 1) * 10 });
    // hooked string passes over the fingertip while it is pulled
    if (pull.p > 0.5 && mix > 0.5) {
      ctx.save(); setStage(); ctx.beginPath(); ctx.rect(xNeck - 90, 0, 150, TH); ctx.clip();
      drawStrings(t, null, pull.s); ctx.restore();
    }
  }
  /* ---------------- fret rig ---------------- */
  const FK = M.fk;
  const F_NEU = {};
  function fretPlan(shape, press) {
    const fr = shape.frets || [1, 2, 3, 3];
    const x = fr.map((f) => pressX(f));
    if (fr[2] === fr[3]) { const a = wireB(fr[3]), b = wireB(fr[3] - 1); x[2] = x[3] + Math.max(19, 0.4 * (b - a)); }
    // 3.6: fingers keep a natural spread (never stacked) - the pressing finger never moves, its neighbours make room
    const GP = 19, p = press >= 0 && press <= 3 ? press : 0;
    for (let i = p + 1; i < 4; i++) if (x[i - 1] - x[i] < GP) x[i] = x[i - 1] - GP;
    for (let i = p - 1; i >= 0; i--) if (x[i] - x[i + 1] < GP) x[i] = x[i + 1] + GP;
    return x;
  }
  /* 3.6 finger shading: each finger is rendered off-screen so joint creases (PIP / DIP), knuckle catch-lights and
     fingertip pressure blush are painted only on skin - an arched, multi-joint finger instead of a flat stick. */
  const fcv = {};
  function drawFingerShaded(name, A, bendK, pressK, sh) {
    const m = M[name], im = tinted[name] || imgs[name];
    if (!im || !m) return;
    if (sh) {
      const s = imgs[name + "_sh"];
      if (s) { ctx.globalAlpha = baseA * sh.a; setT(A, sh.dx, sh.dy); ctx.drawImage(s, m.x - m.shpad, m.y - m.shpad, m.w + 2 * m.shpad, m.h + 2 * m.shpad); }
    }
    let c = fcv[name];
    if (!c) c = fcv[name] = document.createElement("canvas");
    if (c.width !== im.width || c.height !== im.height) { c.width = im.width; c.height = im.height; }
    const x = c.getContext("2d");
    x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
    const kx = c.width / m.w, ky = c.height / m.h, kk = FK[name.slice(2)];
    const K = [(kk[0] - m.x) * kx, (kk[1] - m.y) * ky], T = [(kk[2] - m.x) * kx, (kk[3] - m.y) * ky];
    const b = clamp(bendK, 0, 1), pk = clamp(pressK, 0, 1);
    if (b > 0.02 || pk > 0.02) {
      x.globalCompositeOperation = "source-atop";
      const g = x.createLinearGradient(K[0], K[1], T[0], T[1]);
      const d = (a) => "rgba(34,12,8," + a.toFixed(3) + ")", l = (a) => "rgba(255,238,224," + a.toFixed(3) + ")";
      g.addColorStop(0, d(0.2 * b)); g.addColorStop(0.16, d(0.04 * b)); g.addColorStop(0.3, l(0.1 * b));
      g.addColorStop(0.4, d(0.3 * b)); g.addColorStop(0.47, l(0.2 * b)); g.addColorStop(0.56, d(0.02 * b));
      g.addColorStop(0.65, d(0.22 * b)); g.addColorStop(0.71, l(0.12 * b)); g.addColorStop(0.8, d(0));
      g.addColorStop(1, "rgba(150,40,40," + (0.12 * pk).toFixed(3) + ")");
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    }
    ctx.globalAlpha = baseA; setT(A); ctx.drawImage(c, m.x, m.y, m.w, m.h);
  }
  /* 3.6 thumb behind the neck: the pad rises over the bass-side edge of the neck, leaning toward the headstock,
     darkened by the neck's occlusion where it disappears behind the edge, with a warm rim light at the tip. */
  let tcv = null;
  function drawThumb(A, dt, s, peek, boardTop, grip, tilt) {
    const m = M.f_thumb, im = tinted.f_thumb || imgs.f_thumb;
    if (!im || !m) return;
    const k1 = ap(A, FK[1].slice(0, 2)), k2 = ap(A, FK[2].slice(0, 2));
    const kxT = 0.6 * k1[0] + 0.4 * k2[0] + 4;
    const kx = sp("thx").to(kxT, 7, dt, 0.9);
    const vis = 3 + 12 * peek;                             // how far the tip rises above the edge (stage px)
    const ang = 6 + 6 * (grip - 0.5) + 0.5 * tilt;          // tip leans toward the headstock, more when wrapped tight
    const tip = m.tip;
    const ts = s * 0.9;
    const At = handA(ts, ang, tip[0], tip[1] + m.y, kx, boardTop - vis);
    const bx0 = kx - 80, by0 = boardTop - 60, bw = 160, bh = 62;
    if (!tcv) tcv = document.createElement("canvas");
    const cw = Math.ceil(bw * fit.s), ch = Math.ceil(bh * fit.s);
    if (tcv.width !== cw || tcv.height !== ch) { tcv.width = cw; tcv.height = ch; }
    const x = tcv.getContext("2d");
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.clearRect(0, 0, cw, ch);
    const f = fit.s;
    x.setTransform(f * At[0], f * At[1], f * At[2], f * At[3], f * (At[4] - bx0), f * (At[5] - by0));
    x.drawImage(im, m.x, m.y, m.w, m.h);
    x.setTransform(f, 0, 0, f, -bx0 * f, -by0 * f);
    x.globalCompositeOperation = "source-atop";
    // occlusion: the neck's rounded back edge shades the thumb where it disappears behind it
    const g = x.createLinearGradient(0, boardTop + 1, 0, boardTop - 10);
    g.addColorStop(0, "rgba(10,6,8,.72)"); g.addColorStop(0.45, "rgba(18,10,10,.3)"); g.addColorStop(1, "rgba(18,10,10,0)");
    x.fillStyle = g; x.fillRect(bx0, boardTop - 12, bw, 14);
    // warm key-light rim on the upper (headstock-facing) side of the tip
    const tp = [kx, boardTop - vis];
    const r = x.createRadialGradient(tp[0] + 4, tp[1] + 2, 1, tp[0] + 4, tp[1] + 2, 16);
    r.addColorStop(0, "rgba(255,236,222,.22)"); r.addColorStop(1, "rgba(255,236,222,0)");
    x.fillStyle = r; x.fillRect(tp[0] - 16, tp[1] - 14, 40, 32);
    // keep only what is above the neck edge (soft 1 px edge)
    x.globalCompositeOperation = "destination-out";
    const e = x.createLinearGradient(0, boardTop - 1.2, 0, boardTop + 0.6);
    e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(1, "rgba(0,0,0,1)");
    x.fillStyle = e; x.fillRect(bx0, boardTop - 1.2, bw, bh);
    x.globalCompositeOperation = "source-over";
    const a = ss(peek / 0.22);
    // soft ambient shadow the thumb casts on the dark backdrop behind the bass
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.28 * a; ctx.filter = "blur(" + (3 * f).toFixed(1) + "px)";
    ctx.drawImage(tcv, fit.ox + (bx0 + 3) * f, fit.oy + (by0 + 2) * f);
    ctx.filter = "none";
    ctx.globalAlpha = a;
    ctx.drawImage(tcv, fit.ox + bx0 * f, fit.oy + by0 * f);
    ctx.globalAlpha = 1;
    dbg.thumb = { x: kx, vis: vis, peek: peek };
  }
  const dbg = { tips: [], tg: [], press: -1, thumb: null, tinted: () => tinted };
  function drawFret(t, dt, shapeNow, shapeAhead, onsetT, notes) {
    const s = G.fret.scale * (isMale() ? 1.05 : 1);
    const still = mot.stillF;
    const wb = isMale() ? 1.1 : 1;
    const pressNow = still ? -1 : shapeNow.press;
    let xs = fretPlan(shapeAhead, shapeAhead.press);
    // technique context for the fretting hand
    let cur = null, nxt = null, mate = null;
    for (let k = 0; k < (notes || []).length; k++) { if (notes[k].t <= t + 0.035) cur = notes[k]; else { nxt = notes[k]; break; } }
    if (cur && cur.tq && cur.tq.strum) {
      for (let k = 0; k < notes.length; k++) { const n = notes[k]; if (n !== cur && n.string !== cur.string && Math.abs(n.t - cur.t) < 0.045) mate = n; }
    }
    const dn = nxt ? nxt.t - t : 9;
    const sliding = !still && cur && nxt && nxt.tq && nxt.tq.lg === "slide" && dn < 0.16 && cur.fret > 0 && shapeNow.press >= 0;
    if (sliding) {
      const g = ss((0.16 - dn) / 0.16), d = (pressX(nxt.fret) - pressX(cur.fret)) * g;
      xs = fretPlan(shapeNow, shapeNow.press).map((x) => x + d);
    }
    const BASE = G.fret.rot + 14;                         // 3.6: forearm from lower-left - fingers lean toward the headstock
    const A0 = handA(s, BASE, 400, 500, 0, 0);
    for (let f = 1; f <= 4; f++) F_NEU[f] = ap(A0, FK[f].slice(2, 4));
    const press = pressNow;
    const string = clamp(shapeNow.string | 0, 0, 3);
    const sy = G.syB[string] + BOT;
    // hand x: the planned fingertips sit over their frets (pressing finger weighted double)
    let mx = 0, wsum = 0;
    for (let f = 1; f <= 4; f++) { const w = press === f - 1 ? 2 : 1; mx += w * (xs[f - 1] - F_NEU[f][0]); wsum += w; }
    mx /= wsum;
    const hx = sp("fhx").to(mx, sliding ? 22 : 11, dt, sliding ? 0.95 : 0.92);
    const slideV = sp("fhx").v;
    const shiftK = sliding ? 0 : clamp((Math.abs(slideV) - 60) / 500, 0, 1);   // fingers float up during a position shift
    const gripT = press >= 0 ? (string <= 1 ? 1 : 0.55) : 0.15;
    const grip = sp("grip").to(gripT, 5, dt, 0.9);
    // hand y: the knuckle line stays below the neck (palm never covers the board); it pushes up a little for the
    // bass-side strings. The fingers reach - and if the pressing finger runs out of reach, the exact solve lifts the hand.
    const wantY = press >= 0 ? BOT + 190 - 16 * (3 - string) / 3 - 4 * grip : BOT + 196;
    const hy = sp("fhy").to(wantY, 9, dt, 0.9) + Math.sin(2 * Math.PI * t / ((mot.beat || 0.5) * 2)) * 0.6 * mot.actF;
    // wrist: deeper bend at the high frets (toward the body), flatter near the nut; leans with the string and the finger used
    const highK = clamp((G.nut - (hx + 400 * s)) / 1100, 0, 1);
    const tilt = clamp(-slideV * 0.01, -4, 4) + sp("lean").to((press >= 0 ? (press === 3 ? 7 : press === 2 ? 3.5 : press === 0 ? -1.5 : 0) + (string - 1.5) * 1.6 : 0) + 6 * highK, 6, dt, 0.9);
    let A = handA(s, BASE + tilt, 400, 500, hx, hy);
    // thumb behind the neck: shows on E/A notes and mid-neck positions when the grip wraps; tucked on D/G and wide stretches
    const fr0 = (shapeNow.frets || [1])[0], span = (shapeNow.frets || [1, 1, 1, 1])[3] - fr0;
    const wrap = press >= 0 ? clamp((grip - 0.5) / 0.45, 0, 1) * (string === 0 ? 1 : string === 1 ? 0.75 : 0.12) * (fr0 <= 12 ? 1 : 0.35) * (span <= 3 ? 1 : 0.5) : 0;
    const peek = sp("peek").to(still ? 0 : wrap, 6, dt, 0.95);
    const boardTop = BOT + G.boardTopB;
    const vOn = !still && !mot.rest && cur && cur.tq && cur.tq.vib && press >= 0 ? ss((t - cur.t - 0.14) / 0.12) : 0;
    const vib5 = vOn * Math.sin(2 * Math.PI * 5.2 * (t - (cur ? cur.t : 0)));
    const ham = sp("hammer").to(0, 24, dt, 0.45), poff = sp("pulloff").to(0, 20, dt, 0.5);
    let mateI = -1;
    if (mate && press >= 0 && mate.fret > 0) {
      const fr = shapeNow.frets || [];
      let best = 2;
      for (let i = 0; i < 4; i++) { const dd = Math.abs((fr[i] | 0) - mate.fret); if (i !== press && dd < best) { best = dd; mateI = i; } }
    }
    bend.s = -1; bend.a = 0;
    // springs first (targets), geometry second so the pressing finger can be solved exactly
    const tg = [];
    for (let f = 1; f <= 4; f++) {
      const i = f - 1;
      const second = mateI === i && mateI !== press && !still;
      const pressing = press === i || second;
      const fsy = second ? BOT + G.syB[mate.string] : sy;
      const lift = Math.max(sp("lift" + f).to(pressing ? 0 : (!still && press === 3 && i === 2 && shapeNow.support) ? 0.15 : 1, pressing ? 30 : (still ? 11 : 16), dt, pressing ? 0.95 : 0.9), pressing ? 0 : 0.6 * shiftK);
      const tx = sp("fx" + f).to(second ? pressX(mate.fret) : xs[i], sliding && pressing ? 34 : 22 - 2 * i, dt, 0.9);
      // idle fingers hover in a relaxed curve just above the strings, the neighbours closest to the pressing finger lowest
      // Simandl: the ring finger braces the pinky on the same string, right behind it
      const brace = !still && press === 3 && i === 2 && shapeNow.support;
      const hoverY = brace ? sy + 1.5 : sy + (still ? 12 : press >= 0 ? 4 + 2.2 * Math.abs(i - press) : 8);
      const ty = sp("fy" + f).to(pressing ? fsy : hoverY, 22 - 2 * i, dt, 0.9) + (pressing ? 1.6 * vib5 + 0.6 * ham : 0.5 * poff * (1 - 0.5 * i / 3));
      tg.push({ f: f, pressing: pressing, second: second, lift: lift, x: tx, y: ty + 6 * lift, sy: fsy });
    }
    function solve(A) {
      return tg.map(function (q) {
        const K = FK[q.f].slice(0, 2), T = FK[q.f].slice(2, 4);
        const Ko = ap(A, K), To = ap(A, T);
        const v0 = [To[0] - Ko[0], To[1] - Ko[1]], v1 = [q.x - Ko[0], q.y - Ko[1]];
        let rot = (Math.atan2(v1[1], v1[0]) - Math.atan2(v0[1], v0[0])) * 180 / Math.PI;
        rot = q.f === 4 ? clamp(rot, -34, 34) : clamp(rot, -26, 26);
        const a = clamp(Math.hypot(v1[0], v1[1]) / Math.hypot(v0[0], v0[1]), 0.66, q.f === 4 ? 1.5 : 1.26);
        const Af = mul(A, fingerA(K, unit(K, T), a, rot, wb));
        return { f: q.f, A: Af, lift: q.lift, tip: ap(Af, T), pressing: q.pressing, sy: q.sy, fret: q.second ? mate.fret : null, a: a, want: [q.x, q.y] };
      });
    }
    let info = solve(A);
    // exact landing: if the pressing finger hit its reach limit, the whole hand moves so the pad still lands on the target
    if (press >= 0) {
      const q = info[press], ex = q.want[0] - q.tip[0], ey = q.want[1] - q.tip[1];
      if (Math.abs(ex) + Math.abs(ey) > 0.4) { A = A.slice(); A[4] += ex; A[5] += ey; info = solve(A); }
    }
    if (press >= 0 && vOn > 0) { bend.s = string; bend.a = 2.4 * vib5; bend.x = info[press].tip[0]; }
    dbg.press = press; dbg.tips = info.map((q) => q.tip.map((v) => +v.toFixed(1))); dbg.tg = tg.map((q) => [+q.x.toFixed(1), +q.y.toFixed(1)]);
    dbg.fretX = shapeNow.frets && press >= 0 ? [+wireB(shapeNow.frets[press]).toFixed(1), +wireB(shapeNow.frets[press] - 1).toFixed(1)] : null; dbg.sy = sy;
    if (peek > 0.03) { drawThumb(A, dt, s, peek, boardTop, grip, tilt); setStage(); } else dbg.thumb = null;
    drawLayer("f_palm", A, 1, { a: 0.5, dx: 9, dy: 14 });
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
    // contact: pad shadow + ambient occlusion on the board, the string pressed down to the wood behind the fret wire
    info.forEach(function (q) {
      const k = clamp(1 - q.lift / 0.6, 0, 1);
      if (k <= 0 || still || Math.abs(q.tip[1] - q.sy) > 12) return;
      const fret = q.fret != null ? q.fret : shapeNow.frets ? shapeNow.frets[q.f - 1] : 0;
      const wx = sliding && q.pressing ? q.tip[0] - 0.3 * (wireB(fret - 1) - wireB(fret)) : wireB(fret);
      const y = q.sy + (q.pressing && bend.s >= 0 && q.f - 1 === press ? bend.a : 0);
      setStage();
      const ao = ctx.createRadialGradient(q.tip[0] + 1, y + 3, 1, q.tip[0] + 1, y + 3, 15);
      ao.addColorStop(0, "rgba(3,5,10," + (0.55 * k).toFixed(3) + ")"); ao.addColorStop(1, "rgba(3,5,10,0)");
      ctx.fillStyle = ao; ctx.beginPath(); ctx.ellipse(q.tip[0] + 1, y + 3, 15, 7, 0, 0, 7); ctx.fill();
      if (!q.pressing) return;
      ctx.globalAlpha = 0.6 * k; ctx.strokeStyle = "#1a1e26"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(q.tip[0] + 16, y - 0.3); ctx.lineTo(q.tip[0] + 2, y + 1.2); ctx.lineTo(wx + 2, y + 0.5); ctx.stroke();
      ctx.globalAlpha = 0.85 * k;
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(wx + 1, y); ctx.lineTo(q.tip[0] - 6, y + 0.9); ctx.stroke();
      ctx.fillStyle = "#fff6e8"; ctx.beginPath(); ctx.arc(wx, y, 2.2, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    });
    // fingers back to front: pinky first; arched joints shaded on pressing and hovering fingers
    for (let k = 3; k >= 0; k--) {
      const q = info[k];
      const bendK = clamp(0.35 + 0.65 * (1 - q.lift) + (1 - q.a) * 1.5, 0, 1);
      drawFingerShaded("f_" + q.f, q.A, bendK, q.pressing ? 1 - q.lift : 0, { a: 0.62 - 0.26 * q.lift, dx: 2 + 8 * q.lift, dy: 3 + 12 * q.lift });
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
      // bunched fingertips (adjacent tight frets): nudge badges apart so numbers never overlap
      const bx = info.map((q) => q.tip[0]), order = [0, 1, 2, 3].sort((a, b) => bx[a] - bx[b]);
      for (let pass = 0; pass < 3; pass++) for (let k = 1; k < 4; k++) {
        const a = order[k - 1], b = order[k], gap = bx[b] - bx[a];
        if (gap < 23) { const m = (23 - gap) / 2; bx[a] -= m; bx[b] += m; }
      }
      info.forEach(function (q, qi) {
        const x = bx[qi], y = q.tip[1] - 17 - (Math.abs(bx[qi] - q.tip[0]) > 2 ? 3 : 0);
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
  let lastKey = "", lastOnset = -1e9, noteCount = 0, lastT = -1e9;
  let lastHost = "";
  function frame(o) {
    if (!cv || !ctx) return;
    const host = cv.parentNode;
    const hk = host ? host.clientWidth + "x" + host.clientHeight : "";
    if (hk !== lastHost) { lastHost = hk; resize(); }
    if (!ready) { setStage(); ctx.fillStyle = "#0b1020"; ctx.fillRect(0, 0, W, H); return; }
    const t = o.t, dt = clamp(o.dt || 0.016, 0.001, 0.05);
    const notes = (o.notes || []).filter((n) => n && !n.rest).slice().sort((a, b) => a.t - b.t);
    if (window.XBassTech35) XBassTech35.classify(notes);
    assignFingers(notes);
    restState(o, t, notes);
    mot.actF = sp("actF").to(mot.stillF ? 0 : 1, 6, dt);
    mot.actP = sp("actP").to(mot.stillP ? 0 : 1, 6, dt);
    if (mot.actF < 0.002) mot.actF = 0;
    if (mot.actP < 0.002) mot.actP = 0;
    if (o.playing === false) { for (let i = 0; i < 4; i++) { vib.top[i].length = 0; vib.bot[i].length = 0; } }
    else if (mot.rest && !mot.wasStill) { ["top", "bot"].forEach((p) => vib[p].forEach((l) => l.forEach((e) => { if (!e.mute) e.mute = t; }))); }
    mot.wasStill = mot.rest;
    // onsets: every note whose time was crossed since the last frame (strums excite each string they brush)
    const tPrev = lastT; lastT = t;
    if (o.playing !== false && t > tPrev && t - tPrev < 0.25) {
      for (let k = 0; k < notes.length; k++) {
        const n = notes[k];
        if (n.t <= tPrev + 1e-4 || n.t > t + 1e-4) continue;
        const q = n.tq || {}, kind = q.k || "finger";
        lastOnset = t; noteCount++;
        const x0 = kind === "slap" ? 1215 : kind === "pop" ? 1195 : (pick["x" + fingerOf(n)] || 1060);
        excite(n.string | 0, n.fret | 0, n.t, kind, x0, q.strum && k > 0 && n.t - notes[k - 1].t < 0.045);
        if (kind === "finger") kickPluck(n.string | 0, noteCount, q.strum);
        if (q.lg === "hammer") sp("hammer").v += 260;
        if (q.lg === "pull") sp("pulloff").v += 300;
      }
    }
    if (o.note) lastKey = o.note.key;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#070a12"; ctx.fillRect(0, 0, cv.width, cv.height);
    setStage();
    ctx.drawImage(bgTop || imgs["stage_top.webp"], 0, 0, W, TH);
    ctx.fillStyle = "#05070d"; ctx.fillRect(0, TH, W, GAP);
    ctx.drawImage(bgBot || imgs["stage_bot.webp"], 0, BOT, W, BH);
    popPrep(t, dt, notes);
    drawStrings(t, mot.rest ? null : o.note);
    // pluck hand (clip to top panel)
    // slap posture holds through a slap/pop passage (auto-detected), fingerstyle elsewhere
    let slapOn = look.slap;
    if (!slapOn && look.autoSlap) for (let k = 0; k < notes.length; k++) { const n = notes[k]; if (n.tq && n.tq.k !== "finger" && n.t > t - 0.16 && n.t < t + 0.26) { slapOn = true; break; } }
    const mix = sp("slapMix").to(slapOn ? 1 : 0, 30, dt);
    ctx.save(); setStage(); ctx.beginPath(); ctx.rect(0, 0, W, TH); ctx.clip();
    if (mix < 0.98) { ctx.globalAlpha = 1; drawPluckAlpha(t, dt, notes, o.beat || 0.5, 1 - mix); }
    if (mix > 0.02) drawSlap(t, dt, notes, mix);
    ctx.restore();
    ctx.save(); setStage(); ctx.beginPath(); ctx.rect(0, BOT, W, BH); ctx.clip();
    drawFret(t, dt, o.shape || { frets: [1, 2, 3, 3], press: -1, string: 1 }, o.shapeAhead || o.shape || { frets: [1, 2, 3, 3], press: -1, string: 1 }, lastOnset, notes);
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
    mount: mount, frame: frame, resize: resize, setLook: setLook, look: look, canvas: function () { return cv; }, geo: G, dbg: dbg,
    motion: function () { return { stillF: mot.stillF, stillP: mot.stillP, rest: mot.rest, actF: mot.actF, actP: mot.actP, energy: motionEnergy() }; }
  };
})();
