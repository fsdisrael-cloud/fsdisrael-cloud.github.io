/* X-BASS 3.5 stage: photoreal canvas rig with spring physics (60 fps rAF driven by app.js tick).
   3.4: hands rest completely still on pauses/rests, organic under-damped springs, Male/Female hands, tattoos.
   3.5: auto-detected technique (XBassTech35): slap / pop (rubber-band pull + snap-back), slides, hammer/pull, vibrato,
        strums; pluck-point string modes, I-M walking with rakes, floating thumb anchor, fret-hand anticipation. */
(function () {
  "use strict";
  const M = window.XBassMeta33;
  const G = M.geo;
  // 4.6 real P/J layout (J moved to the bridge position, as on Fender P/J basses): the neck pickup is now the P, so the
  // plucking thumb anchors on the top edge of the P's E/A coil (pickTop is that edge, unchanged at the same height)
  // other makers keep their own neck pickup by the heel (Ibanez SR / Rickenbacker toaster at x 1158) - see anchorX()
  const PJ_FENDER = 902, PJ_HEEL = 1158;
  function isFenderPJ() { return !window.XBassHead38 || XBassHead38.model() === "fender"; }
  // 4.6 natural fingerstyle angle: the plucking hand turns ~10 deg counter-clockwise (fingers closer to perpendicular to the strings)
  G.pluck = Object.assign({}, G.pluck, { rot: G.pluck.rot - 10 });
  const W = G.W, TH = G.topH, GAP = G.gap, BH = G.botH, H = TH + GAP + BH;
  const BOT = TH + GAP;
  const SC = M.sc;
  let gT = G.syT[1] - G.syT[0], gB = G.syB[1] - G.syB[0];
  /* 3.7 dynamic strings: 4 / 5 / 6 strings spread over the same neck (centre kept, spacing tightened) */
  const BASE = { syT: G.syT.slice(), syB: G.syB.slice(), thT: G.thT.slice(), thB: G.thB.slice() };
  /* Standard Fender Jazz Bass: 20 frets, 34" scale, 12-TET spacing. Drop the extra 21–24 wires. */
  const LAST_FRET = 20;
  (function fitTwentyFrets() {
    if (!G.wiresT || !G.LT) return;
    const nutT = G.wiresT["20"] + G.LT * (1 - Math.pow(2, -20 / 12));
    const next = {};
    for (let n = 13; n <= LAST_FRET; n++) next[n] = nutT - G.LT * (1 - Math.pow(2, -n / 12));
    G.wiresT = next;
    G.lastFret = LAST_FRET;
  })();
  function boardHeelX() { return Math.max(0, wireB(LAST_FRET) - 16); }
  /* Jazz Bass nut is narrow. Keep the fretboard inside the headstock heel and sit E/G close to the edges. */
  (function fitJazzBoard() {
    const c = (G.boardTopB + G.boardBotB) / 2;
    const half = 42;
    G.boardTopB = c - half;
    G.boardBotB = c + half;
    const margin = half * 2 * 0.11;
    const top = G.boardTopB + margin, bot = G.boardBotB - margin;
    BASE.syB = [0, 1, 2, 3].map((i) => top + (bot - top) * (i / 3));
    G.syB = BASE.syB.slice();
  })();
  let NS = 4, OFF = 0;
  function setStrings(n) {
    n = n === 5 || n === 6 ? n : 4;
    if (n === NS && G.syT.length === n) return;
    NS = n; OFF = n > 4 ? 1 : 0;
    const cT = (BASE.syT[0] + BASE.syT[3]) / 2, cB = (BASE.syB[0] + BASE.syB[3]) / 2;
    const gt0 = BASE.syT[1] - BASE.syT[0], gb0 = BASE.syB[1] - BASE.syB[0];
    const kT = n === 4 ? 1 : n === 5 ? 0.82 : 0.7, kB = n === 4 ? 1 : n === 5 ? 0.82 : 0.71;
    const ga = window.XBassStrings37 ? XBassStrings37.SETS[n].names.map((k) => ({ B: 3.0, E: 2.6, A: 2.3, D: 2.0, G: 1.7, C: 1.45 })[k]) : [2.6, 2.3, 2.0, 1.7];
    G.syT = []; G.syB = []; G.thT = []; G.thB = [];
    for (let i = 0; i < n; i++) {
      G.syT.push(cT + (i - (n - 1) / 2) * gt0 * kT); G.syB.push(cB + (i - (n - 1) / 2) * gb0 * kB);
      G.thT.push(ga[i]); G.thB.push(ga[i] * 0.77);
    }
    gT = G.syT[1] - G.syT[0]; gB = G.syB[1] - G.syB[0];
    for (let i = 0; i < 6; i++) { vib.top[i] = []; vib.bot[i] = []; }
    noteMap = new WeakMap();
  }
  let noteMap = new WeakMap();
  const IMG = "img33/";
  const V = "?v=4.6";
  const LAYERS = ["p_palm", "p_i", "p_m", "p_r", "p_p", "f_palm", "f_1", "f_2", "f_3", "f_4", "f_thumb", "slap_thumb", "slap_pop"];
  const imgs = {};
  /* 4.9.2 photoreal hands: three pre-baked photo cut-outs (img/h492), same motion rig, shown in place of the old cut-up sprites */
  const ph = {};
  /* 4.9.6: new one-piece photoreal hands — right-hand pick/finger/slap (wrist at the player), left fretting hand, no rings. */
  /* 4.9.7: right-hand photos scale to the same palm / finger thickness as the fretting hand (life-size 1:1). */
  /* 5.0.0: photos already have the correct bass posture. Finger/pick forearms enter from the top;
     rotating them ~78 deg laid the hand sideways like a crab claw. Keep a small clockwise tilt so
     the forearm enters from the upper-right and the fingers stay nearly vertical across the strings. */
  const PHC = {
    pick_hand: { tip: [146, 992], thumb: [78, 820], sc: 0.42, rot: 10 },
    finger_hand: { tip: [289, 1068], thumb: [18, 804], sc: 0.40, rot: 16 },
    slap_hand: { tip: [12, 198], thumb: [18, 210], sc: 0.58, rot: -18 },
    fret_hand: { tips: [[405, 11], [251, 44], [143, 126], [49, 250]], span: 430, wrist: [360, 980] }
  };
  function phLifeSc(name) {
    const spec = PHC[name] || PHC.finger_hand;
    return spec.sc;
  }
  function phDraw(im, ax, ay, x, y, sc, rotDeg, alpha, shk) {
    if (!im || alpha <= 0.003) return;
    ctx.save(); setStage();
    const k = fit.s * (dpr || 1);
    ctx.globalAlpha = Math.min(1, alpha) * baseA;
    ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 16 * k * (shk || 1); ctx.shadowOffsetX = 5 * k; ctx.shadowOffsetY = 9 * k;
    ctx.translate(x, y); ctx.rotate(rotDeg * Math.PI / 180); ctx.scale(sc, sc);
    ctx.drawImage(im, -ax, -ay);
    ctx.restore(); ctx.globalAlpha = 1;
  }
  /* 4.9.6: warp the one-piece fretting photo so each fingertip travels to its 1-2-3-4 target without cutting the hand into sprites. */
  function phWarpFret(im, srcTips, dstTips, wrist, sc, rotDeg, anchorSrc, anchorDst) {
    if (!im) return;
    const cols = 10, rows = 14;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const r = rotDeg * Math.PI / 180, cr = Math.cos(r), sr = Math.sin(r);
    const mapRigid = (p) => {
      const dx = (p[0] - anchorSrc[0]) * sc, dy = (p[1] - anchorSrc[1]) * sc;
      return [anchorDst[0] + cr * dx - sr * dy, anchorDst[1] + sr * dx + cr * dy];
    };
    const srcCtrl = srcTips.map(mapRigid).concat([mapRigid(wrist)]);
    const dstCtrl = dstTips.concat([mapRigid(wrist)]);
    function disp(x, y) {
      let wx = 0, wy = 0, wsum = 0;
      for (let i = 0; i < srcCtrl.length; i++) {
        const dx = x - srcCtrl[i][0], dy = y - srcCtrl[i][1];
        const d2 = dx * dx + dy * dy + 36;
        const w = 1 / (d2 * d2);
        wx += (dstCtrl[i][0] - srcCtrl[i][0]) * w;
        wy += (dstCtrl[i][1] - srcCtrl[i][1]) * w;
        wsum += w;
      }
      return [x + wx / wsum, y + wy / wsum];
    }
    const grid = [];
    for (let j = 0; j <= rows; j++) {
      grid[j] = [];
      for (let i = 0; i <= cols; i++) {
        const sx = (i / cols) * iw, sy = (j / rows) * ih;
        const rig = mapRigid([sx, sy]);
        grid[j][i] = { sx: sx, sy: sy, p: disp(rig[0], rig[1]) };
      }
    }
    ctx.save(); setStage();
    ctx.globalAlpha = baseA;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i], d = grid[j + 1][i + 1];
        drawTri(im, a, b, c); drawTri(im, b, d, c);
      }
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function drawTri(im, a, b, c) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.p[0], a.p[1]); ctx.lineTo(b.p[0], b.p[1]); ctx.lineTo(c.p[0], c.p[1]); ctx.closePath();
    ctx.clip();
    const d = affineFrom(a, b, c);
    if (d) {
      ctx.transform(d[0], d[1], d[2], d[3], d[4], d[5]);
      ctx.drawImage(im, 0, 0);
    }
    ctx.restore();
  }
  function affineFrom(a, b, c) {
    const x1 = a.sx, y1 = a.sy, x2 = b.sx, y2 = b.sy, x3 = c.sx, y3 = c.sy;
    const u1 = a.p[0], v1 = a.p[1], u2 = b.p[0], v2 = b.p[1], u3 = c.p[0], v3 = c.p[1];
    const den = x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2);
    if (Math.abs(den) < 1e-4) return null;
    const m11 = (u1 * (y2 - y3) + u2 * (y3 - y1) + u3 * (y1 - y2)) / den;
    const m12 = (u1 * (x3 - x2) + u2 * (x1 - x3) + u3 * (x2 - x1)) / den;
    const m13 = (u1 * (x2 * y3 - x3 * y2) + u2 * (x3 * y1 - x1 * y3) + u3 * (x1 * y2 - x2 * y1)) / den;
    const m21 = (v1 * (y2 - y3) + v2 * (y3 - y1) + v3 * (y1 - y2)) / den;
    const m22 = (v1 * (x3 - x2) + v2 * (x1 - x3) + v3 * (x2 - x1)) / den;
    const m23 = (v1 * (x2 * y3 - x3 * y2) + v2 * (x3 * y1 - x1 * y3) + v3 * (x1 * y2 - x2 * y1)) / den;
    return [m11, m21, m12, m22, m13, m23];
  }
  let cv = null, ctx = null, dpr = 1, ready = false, loading = false, baseA = 1, lastFrame = null;
  let bgTop = null, bgBot = null, bgTopB = null, bgBotB = null, tinted = {};
  const look = {
    body: "", guard: "", neck: "", theme: "", matchHead: false, nail: "#1a4fd6", gloss: true, finish: "", skin: 1,
    numbers: true, glow: true, slap: false, autoSlap: true, rings: false, sex: "female", tats: false, bassFinish: "shell"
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
    /* 4.5 rest settle: a spring that has effectively arrived stops dead (no residual idle micro-drift on rests) */
    if (Math.abs(target - this.x) < 0.06 && Math.abs(this.v) < 0.8) { this.x = target; this.v = 0; }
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
  function loadImg(src, timeoutMs) {
    return new Promise((res) => {
      const im = new Image();
      let settled = false;
      const finish = (v) => { if (settled) return; settled = true; res(v); };
      const timer = setTimeout(() => finish(null), timeoutMs || 10000);
      im.onload = () => { clearTimeout(timer); finish(im.naturalWidth ? im : null); };
      im.onerror = () => { clearTimeout(timer); finish(null); };
      try { im.src = src; } catch (e) { clearTimeout(timer); finish(null); }
    });
  }
  function load() {
    if (loading) return; loading = true;
    const jobs = [];
    ["stage_top.webp", "stage_bot.webp", "mask_top.png", "mask_bot.png", "mask_head.png", "stage_top_gb.webp", "mask_top_gb.png", "stage_bot_gb.webp", "mask_bot_gb.png"].forEach((n) => jobs.push(loadImg(IMG + n + V).then((im) => { imgs[n] = im; })));
    LAYERS.forEach((n) => {
      jobs.push(loadImg(IMG + n + ".webp" + V).then((im) => { imgs[n] = im; }));
      jobs.push(loadImg(IMG + n + "_sh.webp" + V).then((im) => { imgs[n + "_sh"] = im; }));
    });
    jobs.push(loadImg(IMG + "f_cradle.webp" + V).then((im) => { imgs.f_cradle = im; }));
    /* 4.9.3: photoreal hands load on their own. A blocked or hung webp must not keep the stage (or the splash) waiting. */
    ["pick_hand", "finger_hand", "fret_hand", "slap_hand"].forEach((n) => {
      loadImg("img/h492/" + n + ".webp?v=5.4.4", 8000).then((im) => { if (im) ph[n] = im; });
    });
    Promise.all(jobs).then(() => { ready = true; setTimeout(retint, 0); });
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
    const orig = new Uint8ClampedArray(d);
    const finishBody = FINISH_BODY[look.bassFinish || "shell"];
    const bodyC = hex(look.body || (finishBody != null ? finishBody : "")), guardC = hex(look.guard), neckC = hex(look.neck);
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
    // theme colour: rebuild the studio backdrop from a blurred silhouette so yellow/light BGs stay smooth
    const thC = hex(look.theme);
    if (thC) {
      const wdt = P.c.width, hgt = P.c.height;
      const cover = new Float32Array(wdt * hgt);
      for (let y = 0; y < hgt; y++) {
        for (let x0 = 0; x0 < wdt; x0++) {
          const i = (y * wdt + x0) * 4;
          cover[y * wdt + x0] = Math.max(Mk[i], Mk[i + 1], Mk[i + 2], Hd ? Hd[i] : 0) / 255;
        }
      }
      const blur = new Float32Array(wdt * hgt);
      const R = 3;
      for (let y = 0; y < hgt; y++) {
        for (let x0 = 0; x0 < wdt; x0++) {
          let sum = 0, n = 0;
          for (let oy = -R; oy <= R; oy++) {
            const yy = y + oy; if (yy < 0 || yy >= hgt) continue;
            for (let ox = -R; ox <= R; ox++) {
              const xx = x0 + ox; if (xx < 0 || xx >= wdt) continue;
              sum += cover[yy * wdt + xx]; n++;
            }
          }
          blur[y * wdt + x0] = n ? sum / n : 0;
        }
      }
      for (let y = 0; y < hgt; y++) {
        for (let x0 = 0; x0 < wdt; x0++) {
          const i = (y * wdt + x0) * 4;
          const r = d[i], g = d[i + 1], b = d[i + 2], L = 0.3 * r + 0.59 * g + 0.11 * b;
          const c = blur[y * wdt + x0];
          if (c >= 0.97) continue;
          const brightString = L > 118 && Math.abs(r - g) < 28 && Math.abs(g - b) < 28;
          if (brightString && c < 0.18) continue;
          const w = clamp(1 - c, 0, 1);
          const k = clamp(0.72 + L / 90, 0.78, 1.18);
          for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * (1 - w) + clamp(thC[j] * k, 0, 255) * w;
        }
      }
    }
    P.x.putImageData(P.d, 0, 0);
    paintBassFinish(P, Mk);
    studioBass(P, Mk, Hd, bgName);
    paintBrickBackdrop(P, Mk, Hd, orig);
    cleanHardwareFringe(P, Mk);
    return upscaleSmooth(P.c);
  }
  function backdropBase() {
    return hex(look.theme) || [24, 26, 30];
  }
  function backdropCss() {
    const c = backdropBase();
    return "rgb(" + c.join(",") + ")";
  }
  function fillBrick(target, x, y, w, h) {
    if (!target || w <= 0 || h <= 0) return;
    const base = backdropBase();
    const custom = !!hex(look.theme);
    const light = (0.3 * base[0] + 0.59 * base[1] + 0.11 * base[2]) > 120;
    target.save();
    target.beginPath();
    target.rect(x, y, w, h);
    target.clip();
    const g = target.createLinearGradient(x, y, x + w * 0.15, y + h);
    const lift = light ? 1.06 : (custom ? 1.08 : 1.18);
    const fall = light ? 0.86 : (custom ? 0.72 : 0.62);
    g.addColorStop(0, "rgb(" + base.map((v) => Math.round(clamp(v * lift, 0, 255))).join(",") + ")");
    g.addColorStop(0.48, "rgb(" + base.map((v) => Math.round(v)).join(",") + ")");
    g.addColorStop(1, "rgb(" + base.map((v) => Math.round(clamp(v * fall, 0, 255))).join(",") + ")");
    target.fillStyle = g;
    target.fillRect(x, y, w, h);
    /* Fine gunmetal grain. The default stage is a dark studio wall, not a blue cyclorama. */
    target.globalAlpha = light ? 0.045 : 0.05;
    for (let i = 0; i < 90; i++) {
      const px = x + ((i * 97) % Math.max(1, w));
      const py = y + ((i * 53) % Math.max(1, h));
      target.fillStyle = i % 2 ? "rgba(210,216,224,.35)" : "rgba(0,0,0,.28)";
      target.fillRect(px, py, 1.4, 1.4);
    }
    target.globalAlpha = 1;
    const beam = target.createLinearGradient(x, y, x + w, y + h * 0.35);
    beam.addColorStop(0, "rgba(255,255,255,0)");
    beam.addColorStop(0.42, light ? "rgba(255,255,255,.16)" : "rgba(196,206,218,.07)");
    beam.addColorStop(0.58, "rgba(255,255,255,0)");
    target.fillStyle = beam;
    target.fillRect(x, y, w, h);
    const vg = target.createRadialGradient(x + w * 0.52, y + h * 0.42, Math.min(w, h) * 0.18, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.72);
    vg.addColorStop(0, light ? "rgba(255,255,255,.10)" : "rgba(168, 176, 188, .08)");
    vg.addColorStop(0.62, "rgba(0,0,0,0)");
    vg.addColorStop(1, light ? "rgba(46, 78, 112, .28)" : "rgba(0,0,0,.55)");
    target.fillStyle = vg;
    target.fillRect(x, y, w, h);
    target.restore();
  }
  function cleanHardwareFringe(P, Mk) {
    /* Pickup and pickguard masks leave a bright photo fringe. Replace those rim pixels
       with the neighboring hardware or body color, then seat a soft contact shadow. */
    if (!P || !Mk) return;
    const d = P.d.data, w = P.c.width, h = P.c.height;
    const src = new Uint8ClampedArray(d);
    const lum = (i) => 0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        const body = Mk[i] / 255, guard = Mk[i + 1] / 255;
        const L = lum(i);
        let bodyN = 0, guardN = 0, darkN = 0, dark = null, bodyC = null;
        for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) {
          if (!ox && !oy) continue;
          const xx = x + ox, yy = y + oy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const j = (yy * w + xx) * 4;
          if (Mk[j] > 140) { bodyN++; bodyC = j; }
          if (Mk[j + 1] > 140) guardN++;
          if (lum(j) < 78) { darkN++; dark = j; }
        }
        const fringe = L > 108 && (bodyN > 0 || guardN > 0) && darkN > 0 && body < 0.96 && guard < 0.96;
        if (fringe && dark != null) {
          const srcI = darkN >= bodyN || bodyC == null ? dark : bodyC;
          d[i] = src[srcI]; d[i + 1] = src[srcI + 1]; d[i + 2] = src[srcI + 2];
        } else if (L > 150 && (bodyN > 0 || guardN > 0) && body < 0.5 && guard < 0.5) {
          if (dark != null) { d[i] = src[dark]; d[i + 1] = src[dark + 1]; d[i + 2] = src[dark + 2]; }
          else if (bodyC != null) { d[i] = src[bodyC]; d[i + 1] = src[bodyC + 1]; d[i + 2] = src[bodyC + 2]; }
        }
        if (body > 0.55 && darkN > 0 && L > 40) {
          const shade = 1 - Math.min(0.28, darkN * 0.035);
          d[i] = d[i] * shade; d[i + 1] = d[i + 1] * shade; d[i + 2] = d[i + 2] * shade;
        }
      }
    }
    P.x.putImageData(P.d, 0, 0);
  }
  function paintBrickBackdrop(P, Mk, Hd, orig) {
    /* Theme paint runs before studioBass. The pink wall sits beside the body mask, so the
       fringe pass marks it as body and repaints it red. Yellow then loses the lower neck to
       the dark blend. Repaint backdrop pixels after the studio pass so the brick fills the
       whole panel. Unmasked hardware beside the instrument keeps its original pixels. */
    const base = backdropBase();
    const d = P.d.data, w = P.c.width, h = P.c.height;
    /* Backdrop is the unmasked region connected to the image border. Pickup, bridge,
       and knob holes sit inside the mask, so they stay hardware instead of turning into brick. */
    const outside = new Uint8Array(w * h);
    const solid = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        /* Photo headstock is replaced by the painted maple head. Keep it out of the solid mask so its dark rim cannot peek past the new silhouette. */
        if (Math.max(Mk[i], Mk[i + 1], Mk[i + 2]) > 36) solid[y * w + x] = 1;
      }
    }
    /* Close only short mask gaps, such as pickup holes. Wide backdrop gaps stay open.
       The neck sits below the body horn with a tall open backdrop beside it; closing that
       vertical gap painted the studio black back over the brick. */
    const MAX_GAP = 180;
    const MAX_GAP_Y = 28;
    for (let y = 0; y < h; y++) {
      let x = 0;
      while (x < w) {
        if (solid[y * w + x]) { x++; continue; }
        let x2 = x;
        while (x2 < w && !solid[y * w + x2]) x2++;
        if (x > 0 && x2 < w && x2 - x <= MAX_GAP) for (let k = x; k < x2; k++) solid[y * w + k] = 1;
        x = x2;
      }
    }
    for (let x = 0; x < w; x++) {
      let y = 0;
      while (y < h) {
        if (solid[y * w + x]) { y++; continue; }
        let y2 = y;
        while (y2 < h && !solid[y2 * w + x]) y2++;
        if (y > 0 && y2 < h && y2 - y <= MAX_GAP_Y) for (let k = y; k < y2; k++) solid[k * w + x] = 1;
        y = y2;
      }
    }
    const stack = [];
    function offer(x, y) {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const p = y * w + x;
      if (outside[p] || solid[p]) return;
      outside[p] = 1;
      stack.push(p);
    }
    for (let x = 0; x < w; x++) { offer(x, 0); offer(x, h - 1); }
    for (let y = 0; y < h; y++) { offer(0, y); offer(w - 1, y); }
    while (stack.length) {
      const p = stack.pop();
      const x = p % w, y = (p - x) / w;
      offer(x + 1, y); offer(x - 1, y); offer(x, y + 1); offer(x, y - 1);
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x, i = p * 4;
        const cover = Math.max(Mk[i], Mk[i + 1], Mk[i + 2]) / 255;
        const photoHead = Hd && Hd[i] > 36 && cover <= 0.14;
        if (photoHead) { d[i + 3] = 0; continue; }
        if (!outside[p]) {
          if (cover <= 0.14 && orig) { d[i] = orig[i]; d[i + 1] = orig[i + 1]; d[i + 2] = orig[i + 2]; }
          continue;
        }
        const edge = cover > 0.02 ? Math.min(1, cover / 0.14) : 0;
        if (edge <= 0) d[i + 3] = 0;
        else d[i + 3] = Math.round(255 * edge);
      }
    }
    P.x.putImageData(P.d, 0, 0);
  }
  function studioBass(P, Mk, Hd, bgName) {
    const d=P.d.data, w=P.c.width, h=P.c.height;
    const defaultBody=!look.body && (!look.bassFinish || look.bassFinish==="shell");
    const defaultGuard=!look.guard && defaultBody;
    const defaultNeck=!look.neck;
    const top=bgName.indexOf("top")>=0;
    const src=new Uint8ClampedArray(d);
    let seed=71;
    for(let y=0;y<h;y++){
      for(let x=0;x<w;x++){
        const i=(y*w+x)*4;
        let body=Mk[i]/255, guard=Mk[i+1]/255, neck=Mk[i+2]/255;
        // Recover the antialiased fringe omitted by the original color masks.
        if(x>1&&x<w-2&&y>1&&y<h-2 && Math.max(body,guard,neck)<.98){
          let mb=body,mg=guard,mn=neck;
          for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
            const j=((y+oy)*w+x+ox)*4;
            mb=Math.max(mb,Mk[j]/255);mg=Math.max(mg,Mk[j+1]/255);mn=Math.max(mn,Mk[j+2]/255);
          }
          const rr=d[i],gg=d[i+1],bb=d[i+2];
          const pink=rr>gg+12 && rr>bb+3 && rr>65;
          const light=rr>105 && gg>100 && bb>95;
          if(mb>.5 && pink) body=Math.max(body,.92);
          else if(mg>.5 && light && guard<.98 && body<.5) guard=Math.max(guard,.85);
          else if(mn>.5 && light && neck<.98 && body<.5 && guard<.5) neck=Math.max(neck,.85);
          body=Math.min(1,body*1.35);guard=Math.min(1,guard*1.35);neck=Math.min(1,neck*1.35);
        }
        const head=Hd?Hd[i]/255:0;
        const r=src[i],g=src[i+1],b=src[i+2];
        const L=.299*r+.587*g+.114*b;
        let out=[d[i],d[i+1],d[i+2]];
        seed=(seed*16807)%2147483647;
        const noise=(seed/2147483647-.5);
        const u=x/w, v=y/h;
        // Broad studio softbox reflections across the lacquer.
        const band=Math.exp(-Math.pow((u*.95+v*.30-.69)/.105,2));
        const band2=Math.exp(-Math.pow((u-.30-v*.18)/.035,2));
        const fall=Math.exp(-Math.pow((u-.62)/.40,2)-Math.pow((v-.30)/.95,2));
        function mix(c,a){ if(a>0) for(let k=0;k<3;k++) out[k]=out[k]*(1-a)+c[k]*a; }

        if(defaultBody && body>0){
          const detail=(L-190)*.16;
          const light= .30 + .70*fall;
          const c=[
            22+38*light+34*band+14*band2+detail*.7+noise*3,
            26+42*light+36*band+16*band2+detail*.75+noise*3,
            32+48*light+40*band+18*band2+detail*.8+noise*3
          ];
          mix(c,body);
        }
        if(defaultGuard && guard>0){
          /* Shell-pink Jazz basses keep the photo's white guard, with a soft studio falloff. */
          const light=.72+.28*fall;
          const base=214+28*light+16*band+8*band2+(L-232)*.18+noise*2;
          mix([base*.99,base*.985,base*.96],guard);
        }
        if(defaultNeck && neck>0){
          const edge=Math.sin(Math.PI*clamp(top?(y-128)/169:(y-28)/114,0,1));
          const grain=Math.sin(y*.31+Math.sin(x*.006)*1.8)*.8;
          const base=78+22*edge+10*band+8*fall+(L-140)*.10+noise*2+grain;
          mix([base*0.92,base*0.58,base*0.36],neck);
        }
        if(defaultNeck && head>0){
          const base=35+35*fall+25*band+(L-150)*.25+noise*3;
          /* Warm maple headstock so the neck join stays the same timber, with no yellow cast. */
          mix([base*1.06,base*0.90,base*0.62],head);
        }

        // Darken the original backdrop and add a subtle crimson stage light.
        const cover=Math.max(body,guard,neck,head);
        if(!look.theme && cover<.98){
          const originalBg=(r<65 && g<75 && b<100 && b>=r);
          if(originalBg){
            const glow=Math.exp(-Math.pow((u-.78)/.32,2)-Math.pow((v-.15)/.8,2));
            const cool=Math.exp(-Math.pow((u-.18)/.30,2)-Math.pow((v-.5)/.8,2));
            const c=[12+39*glow+8*cool+noise*2,14+8*glow+12*cool+noise*2,19+15*glow+19*cool+noise*2];
            mix(c,1-cover);
          }
        }

        // Bevel highlights derived from neighboring mask values.
        if(x>1&&x<w-2&&y>1&&y<h-2){
          const a=i-4, bb=i+4, up=i-w*4, dn=i+w*4;
          const cov=j=>Math.max(Mk[j],Mk[j+1],Mk[j+2],Hd?Hd[j]:0)/255;
          const dx=cov(bb)-cov(a), dy=cov(dn)-cov(up);
          const edge=Math.abs(dx)+Math.abs(dy);
          if(edge>.08){
            const lit=clamp(.5+(dx+dy)*.5,0,1);
            const add=(lit*32- (1-lit)*10)*Math.min(1,edge);
            for(let k=0;k<3;k++) out[k]+=add;
          }
          if(defaultGuard){
            const gx=(Mk[bb+1]-Mk[a+1])/255, gy=(Mk[dn+1]-Mk[up+1])/255;
            const ge=Math.abs(gx)+Math.abs(gy);
            if(ge>.1) mix([42,44,50],Math.min(.22,ge*.18));
          }
        }

        // Give the bridge and other exposed chrome stronger studio contrast.
        if(top && cover<.1 && x>390 && x<555 && y>95 && L>65){
          const c=L<128 ? L*.62 : Math.min(255,L*1.16+22);
          out=[c*.98,c,Math.min(255,c*1.03)];
        }
        d[i]=clamp(out[0],0,255);d[i+1]=clamp(out[1],0,255);d[i+2]=clamp(out[2],0,255);
      }
    }
    if (defaultBody) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = d[i], gch = d[i + 1], b = d[i + 2];
          const yellow = r > 150 && gch > 120 && b < 110 && r > b + 40 && gch > b + 30;
          if (!yellow) continue;
          const body = Mk[i] / 255, neck = Mk[i + 2] / 255;
          if (body > 0.2) { d[i] = 42; d[i + 1] = 46; d[i + 2] = 52; }
          else if (neck > 0.2 || (Hd && Hd[i] > 40)) { d[i] = 92; d[i + 1] = 58; d[i + 2] = 36; }
        }
      }
    }
    P.x.putImageData(P.d,0,0);
  }

  function upscaleSmooth(src) {
    if (!src) return src;
    const c = document.createElement("canvas");
    c.width = src.width * 2;
    c.height = src.height * 2;
    const x = c.getContext("2d");
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = "high";
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  const FINISH_BODY = { shell: "", sunburst: "", jet: "#121418", olympic: "#f3f1ea" };
  function paintBassFinish(P, Mk) {
    const fin = look.bassFinish || "shell";
    if (fin !== "sunburst" || !P || !Mk) return;
    const d = P.d.data, w = P.c.width, h = P.c.height;
    let minX = w, minY = h, maxX = 0, maxY = 0, found = false;
    for (let y = 0; y < h; y += 3) {
      for (let x = 0; x < w; x += 3) {
        const i = (y * w + x) * 4;
        if (Mk[i] < 140) continue;
        found = true;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    if (!found) return;
    const cx = (minX + maxX) * 0.52, cy = (minY + maxY) * 0.48;
    const rx = Math.max(24, (maxX - minX) * 0.52), ry = Math.max(18, (maxY - minY) * 0.58);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const i = (y * w + x) * 4;
        const m = Mk[i] / 255;
        if (m < 0.04) continue;
        const nx = (x - cx) / rx, ny = (y - cy) / ry;
        const r = Math.sqrt(nx * nx + ny * ny);
        let cr, cg, cb;
        if (r < 0.26) { cr = 246; cg = 198; cb = 74; }
        else if (r < 0.50) {
          const k = (r - 0.26) / 0.24;
          cr = 246 - 58 * k; cg = 198 - 112 * k; cb = 74 - 40 * k;
        } else if (r < 0.76) {
          const k = (r - 0.50) / 0.26;
          cr = 188 - 118 * k; cg = 86 - 58 * k; cb = 34 - 20 * k;
        } else {
          const k = Math.min(1, (r - 0.76) / 0.30);
          cr = 70 - 48 * k; cg = 28 - 16 * k; cb = 14 - 6 * k;
        }
        const L = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
        const shade = clamp(L / 168, 0.42, 1.28);
        const spec = Math.max(0, L - 188) * 0.55;
        d[i] = d[i] * (1 - m) + clamp(cr * shade + spec, 0, 255) * m;
        d[i + 1] = d[i + 1] * (1 - m) + clamp(cg * shade + spec, 0, 255) * m;
        d[i + 2] = d[i + 2] * (1 - m) + clamp(cb * shade + spec * 0.7, 0, 255) * m;
      }
    }
    /* Catch leftover shell-pink body pixels the mask misses, especially the neck-panel body horn. */
    for (let i = 0; i < d.length; i += 4) {
      const r0 = d[i], g0 = d[i + 1], b0 = d[i + 2];
      if (!(r0 > 168 && g0 > 108 && g0 < 205 && b0 > 118 && r0 > g0 + 16 && r0 > b0 + 4)) continue;
      const px = (i / 4) % w, py = Math.floor((i / 4) / w);
      const nx = (px - cx) / rx, ny = (py - cy) / ry;
      const rr = Math.sqrt(nx * nx + ny * ny);
      let cr, cg, cb;
      if (rr < 0.26) { cr = 246; cg = 198; cb = 74; }
      else if (rr < 0.50) { const k = (rr - 0.26) / 0.24; cr = 246 - 58 * k; cg = 198 - 112 * k; cb = 74 - 40 * k; }
      else if (rr < 0.76) { const k = (rr - 0.50) / 0.26; cr = 188 - 118 * k; cg = 86 - 58 * k; cb = 34 - 20 * k; }
      else { const k = Math.min(1, (rr - 0.76) / 0.30); cr = 70 - 48 * k; cg = 28 - 16 * k; cb = 14 - 6 * k; }
      const L = 0.3 * r0 + 0.59 * g0 + 0.11 * b0;
      const shade = clamp(L / 168, 0.42, 1.28);
      d[i] = clamp(cr * shade, 0, 255);
      d[i + 1] = clamp(cg * shade, 0, 255);
      d[i + 2] = clamp(cb * shade, 0, 255);
    }
    P.x.putImageData(P.d, 0, 0);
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
    /* 3.7: neighbour-nail fragments baked into the finger crops (red streaks on the plucking fingers' knuckle edges,
       red dots along the fretting pinky) are found as separate red components and erased; only the finger's own
       nail (the red blob nearest its tip) survives - for every polish colour and skin tone. */
    if (!strictOnly && name !== "p_palm" && name !== "f_thumb") {
      const red = new Uint8Array(Wd * Ht);
      const palm = !ax;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (d[i + 3] > 4 && (palm ? r > 70 && r - g > 42 && g < 0.6 * r && b < 0.66 * r : r > 120 && r - g > 78 && g < 0.46 * r && b < 0.56 * r)) red[i >> 2] = 1;
      }
      const lab = new Int32Array(Wd * Ht), comps = [];
      for (let p0 = 0; p0 < Wd * Ht; p0++) {
        if (!red[p0] || lab[p0]) continue;
        const id = comps.length + 1, st = [p0]; lab[p0] = id;
        let n = 0, sv = 0;
        while (st.length) {
          const p = st.pop(), x = p % Wd, y = (p / Wd) | 0; n++; sv += proj(x, y);
          for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
            const xx = x + ox, yy = y + oy; if (xx < 0 || yy < 0 || xx >= Wd || yy >= Ht) continue;
            const q = yy * Wd + xx; if (red[q] && !lab[q]) { lab[q] = id; st.push(q); }
          }
        }
        comps.push({ id: id, n: n, v: sv / n });
      }
      let keep = 0;
      if (ax) { let best = -1e9; comps.forEach((c) => { const sc = (c.v / ax.len > 0.55 ? 1e6 : 0) + c.n; if (sc > best) { best = sc; keep = c.id; } }); }
      const stray = new Uint8Array(Wd * Ht);
      for (let p = 0; p < Wd * Ht; p++) if (lab[p] && lab[p] !== keep) stray[p] = 1;
      for (let p = 0; p < Wd * Ht; p++) if (mask[p] && lab[p] !== keep) {
        // a mask pixel only counts if its own red component is the kept nail
        if (!lab[p] || lab[p] !== keep) mask[p] = 0;
      }
      for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
        const p = y * Wd + x, i = p * 4; if (d[i + 3] < 2) continue;
        if (stray[p]) { d[i + 3] = 0; continue; }
        let near = false;
        for (let oy = -3; oy <= 3 && !near; oy++) for (let ox = -3; ox <= 3; ox++) { const xx = x + ox, yy = y + oy; if (xx >= 0 && yy >= 0 && xx < Wd && yy < Ht && stray[yy * Wd + xx]) { near = true; break; } }
        if (!near) continue;
        const w = clamp((d[i] - d[i + 1] - 30) / 40, 0, 1);
        if (w > 0) d[i + 3] = d[i + 3] * (1 - w);
      }
    }
    /* 4.1: the plucking palm crop carries neighbour-nail fragments (a red blob where the thumb meets the index and a
       tiny red speck mid-thumb). Keep only the red component nearest the thumb pad; repaint the rest as the local skin. */
    if (!strictOnly && name === "p_palm") {
      const red = new Uint8Array(Wd * Ht);
      for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (d[i + 3] > 4 && r > 105 && r - g > 55 && g < 0.58 * r && b < 0.64 * r) red[i >> 2] = 1; }
      const lab = new Int32Array(Wd * Ht), comps = [];
      const tpx = (PK.thumb_pad[0] - m.x) * Wd / m.w, tpy = (PK.thumb_pad[1] - m.y) * Ht / m.h;
      for (let p0 = 0; p0 < Wd * Ht; p0++) {
        if (!red[p0] || lab[p0]) continue;
        const id = comps.length + 1, st = [p0]; lab[p0] = id; let n = 0, sx = 0, sy = 0;
        while (st.length) {
          const p = st.pop(), x = p % Wd, y = (p / Wd) | 0; n++; sx += x; sy += y;
          for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) { const xx = x + ox, yy = y + oy; if (xx < 0 || yy < 0 || xx >= Wd || yy >= Ht) continue; const q = yy * Wd + xx; if (red[q] && !lab[q]) { lab[q] = id; st.push(q); } }
        }
        comps.push({ id: id, n: n, d: Math.hypot(sx / n - tpx, sy / n - tpy) - Math.sqrt(n) * 0.6 });
      }
      let keep = 0, bd = 1e9; comps.forEach((c) => { if (c.n > 40 && c.d < bd) { bd = c.d; keep = c.id; } });
      // local skin: average of opaque non-red pixels in a ring around each stray component
      for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
        const p = y * Wd + x; let hit = false;
        for (let oy = -3; oy <= 3 && !hit; oy++) for (let ox = -3; ox <= 3; ox++) { const xx = x + ox, yy = y + oy; if (xx >= 0 && yy >= 0 && xx < Wd && yy < Ht) { const q = yy * Wd + xx; if (lab[q] && lab[q] !== keep) { hit = true; break; } } }
        if (!hit) continue;
        mask[p] = 0;
        let r = 0, g = 0, b = 0, n = 0;
        for (let rr = 6; rr <= 14 && n < 6; rr += 4) for (let a = 0; a < 16; a++) {
          const xx = Math.round(x + Math.cos(a * 0.3927) * rr), yy = Math.round(y + Math.sin(a * 0.3927) * rr);
          if (xx < 0 || yy < 0 || xx >= Wd || yy >= Ht) continue; const q = yy * Wd + xx, j = q * 4;
          if (d[j + 3] > 200 && !red[q] && d[j + 1] > 0.5 * d[j] && d[j + 2] > 0.4 * d[j]) { r += d[j]; g += d[j + 1]; b += d[j + 2]; n++; }
        }
        if (!n) continue; const i = p * 4;
        const w = lab[p] && lab[p] !== keep ? 1 : clamp((d[i] - d[i + 1] - 25) / 45, 0, 1);
        if (w > 0) { d[i] = d[i] * (1 - w) + r / n * w; d[i + 1] = d[i + 1] * (1 - w) + g / n * w; d[i + 2] = d[i + 2] * (1 - w) + b / n * w; }
      }
    }
    // thin semi-transparent wisps along the crop edges (neighbour-finger outlines) read as dark streaks: drop them
    if (!strictOnly && /^(p_[imrp]|f_[1-4])$/.test(name)) {
      const A0 = new Uint8Array(Wd * Ht); for (let p = 0; p < Wd * Ht; p++) A0[p] = d[p * 4 + 3];
      for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
        const p = y * Wd + x; if (A0[p] < 3 || A0[p] > 170) continue;
        let solid = 0;
        for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) { const xx = x + ox, yy = y + oy; if (xx >= 0 && yy >= 0 && xx < Wd && yy < Ht && A0[yy * Wd + xx] > 220) solid++; }
        if (solid < 6) d[p * 4 + 3] = 0;
      }
    }
    // detached slivers of neighbouring fingers in the crop: keep only the largest connected piece of skin
    if (!strictOnly && /^(p_[imrp]|f_[1-4]|f_palm)$/.test(name)) {
      const lb = new Int32Array(Wd * Ht); let bestId = 0, bestN = 0, id = 0;
      for (let p0 = 0; p0 < Wd * Ht; p0++) {
        if (lb[p0] || d[p0 * 4 + 3] < 24) continue;
        id++; let n = 0; const st = [p0]; lb[p0] = id;
        while (st.length) {
          const p = st.pop(), x = p % Wd; n++;
          const nb = [x > 0 ? p - 1 : -1, x < Wd - 1 ? p + 1 : -1, p - Wd, p + Wd];
          for (let k = 0; k < 4; k++) { const q = nb[k]; if (q >= 0 && q < Wd * Ht && !lb[q] && d[q * 4 + 3] >= 24) { lb[q] = id; st.push(q); } }
        }
        if (n > bestN) { bestN = n; bestId = id; }
      }
      for (let p = 0; p < Wd * Ht; p++) if (lb[p] && lb[p] !== bestId) d[p * 4 + 3] = 0;
    }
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
    // fill the nail plate as one clean rounded shape (the baked polish reflections left jagged holes in the mask)
    if (ax && span > 2) for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
      const p = y * Wd + x; if (mask[p] || d[p * 4 + 3] < 200) continue;
      const v = (proj(x, y) - pMin) / span; if (v < -0.07 || v > 1.02) continue;
      const tipK = v > 0.72 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.72) / 0.31, 2))) : 1;
      const cutK = v < 0.12 ? 0.7 + 0.3 * Math.max(0, v + 0.07) / 0.19 : 1;
      if (Math.abs(perp(x, y) - wC) <= wH * 1.02 * tipK * cutK) mask[p] = 1;
    }
    // 3.7 bare nails: the plate is translucent keratin over the finger's own (tinted) skin - sample that skin
    let sr = 0, sg = 0, sb = 0, sn = 0;
    for (let i = 0; i < d.length; i += 16) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (d[i + 3] > 220 && !mask[i >> 2] && r - g < 45 && r > 90) { sr += r; sg += g; sb += b; sn++; }
    }
    const skinC = sn ? [sr / sn * sk[0], sg / sn * sk[1], sb / sn * sk[2]] : [200, 150, 130];
    const KER = [[242, 182, 176], [230, 168, 158], [206, 146, 134], [168, 112, 104], [136, 86, 82]];
    const bed = skinC.map((c, j) => clamp((c * 0.32 + KER[si][j] * 0.68) * 1.03 * (male ? [0.99, 0.97, 0.96][j] : 1), 0, 255));
    const PC = polish || [208, 16, 28];
    const contrast = (0.3 * PC[0] + 0.59 * PC[1] + 0.11 * PC[2]) > 140 ? [34, 30, 36] : [246, 240, 232];
    // smooth procedural highlight (replaces the jagged baked polish reflections)
    function hiLite(x, y, v) {
      const wq = (perp(x, y) - wC) / wH;
      const a = (wq + 0.32) / 0.24;
      return Math.exp(-a * a) * Math.sin(Math.PI * clamp((v - 0.12) / 0.72, 0, 1));
    }
    function natural(i, x, y, v, edge) {
      const wq = (perp(x, y) - wC) / wH, half = Math.max(0, 1 - wq * wq);
      let c = bed.slice();
      // soft lunula near the cuticle (barely there on deep skin), thin translucent free edge at the very tip
      const lk = v < 0.26 ? 0.16 * (1 - v / 0.26) * half * (si >= 3 ? 0.45 : 1) : 0;
      if (lk > 0) c = c.map((q) => q + (255 - q) * lk);
      if (v > 0.86) { const k = 0.42 * ss((v - 0.86) / 0.14); c = c.map((q, j) => q + (Math.min(255, skinC[j] * 1.12 + 26) - q) * k); }
      let shade = (0.86 + 0.16 * Math.sqrt(half)) * (v < 0.1 ? 0.84 + 1.6 * v : 1);
      shade *= 1 + 0.008 * Math.sin(perp(x, y) * 1.3);    // faint longitudinal ridges
      const hl = hiLite(x, y, v) * (fin === "matte" ? 12 : 30);
      for (let j = 0; j < 3; j++) d[i + j] = clamp(c[j] * shade + hl, 0, 255);
      if (edge) for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * 0.45 + skinC[j] * 0.92 * 0.55;   // soft cuticle / side-wall blend
    }
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
      const p = y * Wd + x, i = p * 4;
      if (d[i + 3] < 4) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (mask[p]) {
        const L = clamp((0.3 * r + 0.59 * g + 0.11 * b) / 70, 0.62, 1.12);
        const v = ax && span > 2 ? clamp((proj(x, y) - pMin) / span, 0, 1) : 0.5;
        const edge = !(x > 0 && x < Wd - 1 && y > 0 && y < Ht - 1 && mask[p - 1] && mask[p + 1] && mask[p - Wd] && mask[p + Wd]);
        if (!polish) { natural(i, x, y, v, edge); continue; }
        if (fin === "chipped") {
          const n = vnoise(x / 3.2, y / 3.2) * 0.75 + vnoise(x / 1.4, y / 1.4) * 0.25;
          if (n < (v - 0.62) * 2.4 || (edge && n < 0.22)) { natural(i, x, y, v, false); continue; }
        }
        let N = PC;
        if (fin === "pattern" && v > 0.76) N = contrast;
        const hl = edge ? 0 : hiLite(x, y, v) * (fin === "matte" ? 14 : fin === "gloss" ? 150 : 90);
        const Ls = 0.72 + 0.28 * L;
        for (let j = 0; j < 3; j++) d[i + j] = clamp(N[j] * Ls * (edge ? 0.82 : 1) + hl, 0, 255);
        if (fin === "pattern" && v > 0.72 && v <= 0.76) for (let j = 0; j < 3; j++) d[i + j] = clamp(d[i + j] * 0.7, 0, 255);
      } else if (sk[0] !== 1) {
        d[i] = clamp(r * sk[0], 0, 255); d[i + 1] = clamp(g * sk[1], 0, 255); d[i + 2] = clamp(b * sk[2], 0, 255);
      }
    }
    // anti-aliased polish fringe around the nail (not in the mask): re-tone it so no red halo survives a colour change
    if (!strictOnly) for (let y = 2; y < Ht - 2; y++) for (let x = 2; x < Wd - 2; x++) {
      const p = y * Wd + x, i = p * 4;
      if (mask[p] || d[i + 3] < 4) continue;
      const r = d[i] / (sk[0] || 1), g = d[i + 1] / (sk[1] || 1);
      const w = clamp((r - g - 40) / 60, 0, 1);
      if (w <= 0) continue;
      let near = false;
      for (let oy = -2; oy <= 2 && !near; oy++) for (let ox = -2; ox <= 2; ox++) if (mask[p + oy * Wd + ox]) { near = true; break; }
      if (!near && r - g < 75) continue;
      const tgt = near && polish && fin !== "chipped" ? PC.map((c) => c * 0.72) : skinC.map((c) => c * 0.9);
      for (let j = 0; j < 3; j++) d[i + j] = clamp(d[i + j] * (1 - w) + tgt[j] * w, 0, 255);
    }
    // 4.1 hyper-macro skin: fine deterministic pore + micro-crease grain baked into the tinted skin (never on the nail)
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
      const p = y * Wd + x, i = p * 4; if (d[i + 3] < 30 || mask[p]) continue;
      let hsh = (x * 374761393 + y * 668265263 + name.length * 2147483647) | 0; hsh = (hsh ^ (hsh >>> 13)) * 1274126177; hsh = (hsh ^ (hsh >>> 16)) >>> 0;
      const n = (hsh & 255) / 255, pore = n > 0.93 ? -0.075 : n < 0.04 ? 0.035 : (n - 0.5) * 0.03;
      const cr = vnoise(x / 1.7, y / 6.5) < 0.12 ? -0.03 : 0;
      const k = 1 + pore + cr;
      d[i] = clamp(d[i] * k, 0, 255); d[i + 1] = clamp(d[i + 1] * (k - 0.004), 0, 255); d[i + 2] = clamp(d[i + 2] * (k - 0.006), 0, 255);
    }
    P.x.putImageData(P.d, 0, 0);
    if (look.tats) inkLayer(name, P.c);
    return P.c;
  }
  /* ---------------- tattoos (procedural ink, multiplied into skin, clipped to the sprite) ---------------- */
  /* 3.7 Tattoo Studio ink: chosen hand(s), placement spots (back of hand, fingers/knuckles, wrist, side of hand),
     style motif (or one matched from the free-text description) and custom lettering in the chosen font. */
  const TSPOT = {
    p_palm: { back: null, wrist: [405, 205, 0], side: [272, 420, -1.25] },
    f_palm: { back: null, wrist: [428, 820, 0], side: [282, 640, -1.45] }
  };
  let inkAs = null, studioInk = false;
  const FLU = { 1: 0.2, 2: 0.215, 3: 0.21, 4: 0.115 };
  const TH_P1 = [582, 414];   // 4.6 plucking-thumb proximal phalanx centre (between the web and the IP crease)
  function inkLayer(name, hc) {
    const m = M[name]; const TT = window.XBassTat37; if (!m || !TT) return;
    const tat = Object.assign({}, TT.DEF, look.tat || {});
    const handK = inkAs || (name[0] === "p" ? "pluck" : "fret");
    if (tat.hand !== "both" && tat.hand !== handK) return;
    const spots = tat.spots || [];
    const isPalm = name === "p_palm" || name === "f_palm";
    const isFinger = /^p_[imrp]$/.test(name) || /^f_[1-4]$/.test(name);
    if (!isPalm && !isFinger) return;
    const kx = hc.width / m.w, ky = hc.height / m.h, sc = Math.min(kx, ky);
    const L = (x, y) => [(x - m.x) * kx, (y - m.y) * ky];
    const T = document.createElement("canvas"); T.width = hc.width; T.height = hc.height;
    const x = T.getContext("2d");
    const colorInk = tat.ink === "color";
    TT.mode = colorInk ? "color" : "bw";
    const ink = "rgba(22,30,40,.9)";   // 4.1 aged blue-black: healed ink drifts cool and soft
    x.strokeStyle = ink; x.fillStyle = ink;
    const style = TT.sty ? TT.sty(tat, handK, false) : (tat.desc ? TT.fromDesc(tat.desc, tat.style) : tat.style);
    const armStyle = TT.sty ? TT.sty(tat, handK, true) : (tat.styleArm || style);
    const fing = TT.fingers ? TT.fingers(tat) : [];
    const text = String(tat.text || "").trim();
    let drew = false;
    // 4.0: 10-finger lettering, upside down (artist-facing across the table); slots run left pinky -> right pinky
    function letterAt(ch, c, ang, size) {
      x.save(); x.translate(c[0], c[1]); x.rotate(ang + Math.PI / 2 + Math.PI);
      x.fillStyle = ink; TT.letters(x, ch, tat.font, size * sc, size * 1.08 * sc, !!inkAs && handK === "fret");
      x.restore(); drew = true;
    }
    if (isPalm) {
      const pk = name === "p_palm";
      let backC = null, wristC = null;
      if (spots.indexOf("back") >= 0) {
        let c;
        if (pk) { const kxm = (PK.i[0] + PK.m[0] + PK.r[0]) / 3, kym = (PK.i[1] + PK.m[1] + PK.r[1]) / 3; c = L(kxm + 2, kym - 150); }
        else { const kxm = (FK[1][0] + FK[2][0] + FK[3][0]) / 3, kym = (FK[1][1] + FK[2][1] + FK[3][1]) / 3; c = L(kxm + 4, kym + 150); }
        x.save(); x.translate(c[0], c[1]); x.rotate(pk ? Math.PI - 0.12 : 0.1);
        TT.motif(x, style, 150 * sc);   // 4.3: bolder back-of-hand piece
        x.restore(); drew = true; backC = c;
      }
      const sp2 = TSPOT[name];
      if (spots.indexOf("wrist") >= 0 && !studioInk) {
        const w = sp2.wrist, c = L(w[0], w[1] + (pk ? -40 : 40));
        x.save(); x.translate(c[0], c[1]); if (pk) x.rotate(Math.PI);
        TT.motif(x, armStyle, 150 * sc);   // 4.3: sleeve piece fills the forearm
        x.restore(); drew = true; wristC = c;
      }
      // 4.5: continuous ink across the wrist - a vine + cuff bridge joins the back-of-hand piece to the sleeve
      if (backC && wristC && TT.bridge) {
        const dx = wristC[0] - backC[0], dy = wristC[1] - backC[1], dist = Math.hypot(dx, dy);
        x.save(); x.translate((backC[0] + wristC[0]) / 2, (backC[1] + wristC[1]) / 2); x.rotate(Math.atan2(-dx, dy));
        TT.bridge(x, dist / 2 + 60 * sc, 62 * sc); x.restore();
      }
      if (spots.indexOf("side") >= 0) {
        const w = sp2.side, c = L(w[0], w[1]);
        x.save(); x.translate(c[0], c[1]); x.rotate(w[2] + (pk ? Math.PI : 0));
        if (text) TT.letters(x, text, tat.font, 24 * sc, 120 * sc, !!inkAs);
        else TT.motif(x, style, 22 * sc);
        x.restore(); drew = true;
      }
      // thumb letter (slot 4 on the left hand, slot 5 on the right)
      if (pk && spots.indexOf("fingers") >= 0) {
        const ch = fing[handK === "fret" ? 4 : 5];
        if (ch) letterAt(ch, L(TH_P1[0], TH_P1[1]), Math.atan2(270, 330), 36);   // 4.6: centred on the thumb's proximal phalanx (was by the tip)
      }
    } else if (spots.indexOf("fingers") >= 0) {
      const f = name.slice(2);
      const kk = name[0] === "f" ? FK[f] : PK[f];
      const K = kk.slice(0, 2), Tp = kk.slice(2, 4);
      const at = (u) => L(K[0] + (Tp[0] - K[0]) * u, K[1] + (Tp[1] - K[1]) * u);
      const ang = Math.atan2(Tp[1] - K[1], Tp[0] - K[0]);
      const pnt = at(name[0] === "f" ? (FLU[f] || 0.2) : 0.17);   // 4.6: fretting letters centred on the proximal phalanx
      let slot;
      if (name[0] === "f") slot = { "4": 0, "3": 1, "2": 2, "1": 3 }[f];
      else if (handK === "fret") slot = { p: 0, r: 1, m: 2, i: 3 }[f];
      else slot = { i: 6, m: 7, r: 8, p: 9 }[f];
      const ch = fing[slot];
      if (ch) letterAt(ch, pnt, ang, name[0] === "f" ? 38 : 40);
    }
    TT.mode = "bw";
    if (!drew) return;
    settleInk(hc, T, sc, colorInk);
  }
  /* 4.1 lived-in tattoo: ink clipped to the skin, a wide soft epidermal bloom, the line work slightly spread and muted,
     multiplied INTO the skin so pores, creases and knuckle light show through (never a glossy sticker on top) */
  function settleInk(hc, T, sc, colorInk) {
    const x = T.getContext("2d");
    x.globalCompositeOperation = "destination-in"; x.drawImage(hc, 0, 0); x.globalCompositeOperation = "source-over";
    const h = hc.getContext("2d");
    h.save(); h.globalCompositeOperation = "multiply";
    h.globalAlpha = 0.34; h.filter = "blur(" + (2.4 * sc + 0.6).toFixed(2) + "px) saturate(" + (colorInk ? 0.7 : 0.4) + ")"; h.drawImage(T, 0, 0);
    h.globalAlpha = colorInk ? 0.88 : 0.74; h.filter = "blur(" + (0.55 * sc + 0.25).toFixed(2) + "px) saturate(" + (colorInk ? 1.05 : 0.5) + ") contrast(0.94)"; h.drawImage(T, 0, 0);
    h.filter = "none"; h.globalCompositeOperation = "soft-light"; h.globalAlpha = 0.22; h.drawImage(T, 0, 0);
    h.restore();
  }
  function retint() {
    if (!ready) return;
    try {
      bgTop = tintPanel("stage_top.webp", "mask_top.png", null);
      bgBot = tintPanel("stage_bot.webp", "mask_bot.png", "mask_head.png");
      bgTopB = imgs["stage_top_gb.webp"] && imgs["mask_top_gb.png"] ? tintPanel("stage_top_gb.webp", "mask_top_gb.png", null) : null;
      bgBotB = imgs["stage_bot_gb.webp"] && imgs["mask_bot_gb.png"] ? tintPanel("stage_bot_gb.webp", "mask_bot_gb.png", "mask_head.png") : null;
      LAYERS.forEach((n) => { tinted[n] = tintHand(n) || imgs[n]; });
    } catch (e) {
      bgTop = imgs["stage_top.webp"]; bgBot = imgs["stage_bot.webp"];
      LAYERS.forEach((n) => { tinted[n] = imgs[n]; });
    }
  }
  /* ---------------- canvas ---------------- */
  let fit = { s: 1, ox: 0, oy: 0 };
  const extendedBodies = new WeakMap();
  const featherBodies = new WeakMap();
  const lowerBodies = new WeakMap();

  function lowerBodyCanvas(img) {
    let cached=lowerBodies.get(img);
    if(cached)return cached;
    const overlap=10, extension=150;
    const sample=document.createElement("canvas");sample.width=W;sample.height=TH;
    const sx=sample.getContext("2d");sx.drawImage(img,0,0,W,TH);
    const data=sx.getImageData(0,0,W,TH).data;
    function color(x,y){
      let rr=0,gg=0,bb=0,n=0;
      for(let j=-2;j<=2;j++)for(let i=-5;i<=5;i++){
        const k=((y+j)*W+clamp(x+i,0,W-1))*4;
        rr+=data[k];gg+=data[k+1];bb+=data[k+2];n++;
      }
      return [rr/n,gg/n,bb/n];
    }
    const rgb=(c,f=1,a=1)=>"rgba("+c.map(v=>Math.round(clamp(v*f,0,255))).join(",")+","+a+")";
    const body=color(610,276), guard=color(1080,276), neck=color(1450,288);
    const c=document.createElement("canvas");c.width=W;c.height=overlap+extension;
    const x=c.getContext("2d");
    x.clearRect(0,0,W,c.height);

    // Rounded lower bout continuing the existing bass body.
    x.beginPath();
    x.moveTo(342,0);
    x.lineTo(1227,0);
    x.lineTo(1600,0);
    x.lineTo(1600,8);
    x.bezierCurveTo(1500,8,1430,12,1370,24);
    x.bezierCurveTo(1300,40,1260,66,1160,82);
    x.bezierCurveTo(990,108,650,111,490,94);
    x.bezierCurveTo(385,83,337,55,342,0);
    x.closePath();
    const bg=x.createLinearGradient(0,0,0,108);
    bg.addColorStop(0,rgb(body,.94));
    bg.addColorStop(.25,rgb(body,1.02));
    bg.addColorStop(.65,rgb(body,.91));
    bg.addColorStop(.88,rgb(body,.65));
    bg.addColorStop(1,rgb(body,.40));
    x.save();x.shadowColor="rgba(0,0,0,.65)";x.shadowBlur=12;x.shadowOffsetY=5;
    x.fillStyle=bg;x.fill();x.restore();
    x.save();x.clip();

    // Pickguard lower contour.
    x.beginPath();
    x.moveTo(758,0);
    x.lineTo(1228,0);
    x.bezierCurveTo(1228,22,1200,43,1150,54);
    x.bezierCurveTo(1040,77,875,76,805,57);
    x.bezierCurveTo(770,47,758,25,758,0);
    x.closePath();
    const pg=x.createLinearGradient(0,0,0,72);
    pg.addColorStop(0,rgb(guard,.94));pg.addColorStop(.3,rgb(guard,1));pg.addColorStop(1,rgb(guard,.78));
    x.fillStyle=pg;x.fill();
    x.strokeStyle="rgba(30,25,28,.65)";x.lineWidth=2;x.stroke();

    function hardware(x0,x1,end,metal){
      x.beginPath();
      x.moveTo(x0,0);x.lineTo(x1,0);x.lineTo(x1,end-9);
      x.quadraticCurveTo(x1,end,x1-10,end);
      x.lineTo(x0+10,end);x.quadraticCurveTo(x0,end,x0,end-9);x.closePath();
      const g=x.createLinearGradient(x0,0,x1,0);
      if(metal){
        g.addColorStop(0,"#77777a");g.addColorStop(.15,"#d5d3cf");g.addColorStop(.5,"#aaa9a7");
        g.addColorStop(.85,"#dedcd7");g.addColorStop(1,"#77777a");
      }else{
        g.addColorStop(0,"#111114");g.addColorStop(.12,"#39393b");g.addColorStop(.5,"#252527");
        g.addColorStop(.9,"#333335");g.addColorStop(1,"#101012");
      }
      x.fillStyle=g;x.fill();
      x.strokeStyle="rgba(15,12,15,.8)";x.lineWidth=1.5;x.stroke();
    }
    hardware(402,543,17,true);
    hardware(688,754,18,false);
    hardware(814,887,19,false);

    function screw(cx,cy,r){
      const g=x.createRadialGradient(cx-r*.3,cy-r*.3,0,cx,cy,r);
      g.addColorStop(0,"#f4f2ed");g.addColorStop(.55,"#aaa9a6");g.addColorStop(1,"#55545a");
      x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fill();
    }
    screw(790,48,3.5);screw(1170,42,3.5);screw(721,10,3);screw(850,11,3);
    screw(417,9,3);screw(528,9,3);

    // Two control knobs on the lower bout.
    [650,1050].forEach((cx,i)=>{
      const cy=i?83:83;
      x.save();x.shadowColor="rgba(0,0,0,.5)";x.shadowBlur=5;x.shadowOffsetY=3;
      const g=x.createRadialGradient(cx-5,cy-5,1,cx,cy,15);
      g.addColorStop(0,"#eeeeea");g.addColorStop(.45,"#a5a5a5");g.addColorStop(.75,"#55565a");g.addColorStop(1,"#d0cfca");
      x.fillStyle=g;x.beginPath();x.ellipse(cx,cy,15,12,0,0,Math.PI*2);x.fill();x.restore();
      x.fillStyle="#343438";x.beginPath();x.ellipse(cx,cy,8,6,0,0,Math.PI*2);x.fill();
    });
    x.restore();

    // Lower edge of the fretboard.
    x.fillStyle=rgb(neck,.85);
    x.fillRect(1227,0,W-1227,7);
    x.fillStyle="rgba(20,18,22,.85)";x.fillRect(1227,7,W-1227,2);

    // Blend into the original image above the boundary.
    x.globalCompositeOperation="destination-in";
    const fade=x.createLinearGradient(0,0,0,6);
    fade.addColorStop(0,"rgba(0,0,0,0)");fade.addColorStop(1,"rgba(0,0,0,1)");
    x.fillStyle=fade;x.fillRect(0,0,W,c.height);
    x.globalCompositeOperation="source-over";
    lowerBodies.set(img,c);
    return c;
  }
  let fitTop = null, fitBot = null, portraitSplit = false, detailSplit = false, landscapeSplit = false;
  function panelFit(hostW, hostH, hostY, sx, sy, sw, sh) {
    const s = (portraitSplit ? Math.max(hostW / sw, hostH / sh) : Math.min(hostW / sw, hostH / sh)) * (portraitSplit ? 0.99 : 0.92);
    const dw = sw * s, dh = sh * s;
    return {
      s: s * dpr,
      ox: ((hostW - dw) / 2 - sx * s) * dpr,
      oy: (hostY + (hostH - dh) / 2 - sy * s) * dpr,
      clip: [0, hostY, hostW, hostH]
    };
  }
  function layoutPortrait(w, h) {
    portraitSplit = true;
    const gap = 4;
    const topH = Math.round((h - gap) * 0.53);
    const botY = topH + gap;
    const botH = h - botY;
    let bw = Math.min(W, Math.max(520, TH * (w / Math.max(1, topH))));
    /* 5.0.6: keep the larger right plucking hand and pickup inside the portrait body panel. */
    const bx = clamp(980 - bw / 2, 0, W - bw);
    fitTop = panelFit(w, topH, 0, bx, 0, bw, TH);
    if (window.XBassHandsGL) {
      const model = window.XBassHead38 ? XBassHead38.model() : "fender";
      const anchor = model === "fender" ? 902 : model === "musicman" ? 712 : 1158;
      const ps = fitTop.s / dpr;
      // Place the pickup toward the right so the enlarged hand enters fully from the left.
      fitTop.ox = (w * .76 - anchor * ps) * dpr;
    }
    let nw = Math.min(W, Math.max(400, BH * (w / Math.max(1, botH))));
    /* 5.0.6: frame the portrait neck around the four fretting fingertips so frets 1–2
       never push the arched claw off the 390px right edge. */
    const pose = dbg.fretPose;
    const xs = pose && pose.xs && pose.xs.length ? pose.xs : null;
    const press = pose && pose.press >= 0 ? pose.press : -1;
    let target = zoomHX || 1088;
    if (xs && press >= 0) target = xs[press] + 28;
    else if (xs) target = Math.max.apply(null, xs) + 18;
    /* Snap the portrait neck camera onto the active fret so the 3D hand stays on the 390px screen. */
    const cam = sp("portCamX");
    cam.x = target; cam.v = 0; cam.init = true;
    const hx = target;
    let nx = clamp(hx - nw / 2, 0, W - nw);
    fitBot = panelFit(w, botH, botY, nx, BOT, nw, BH);
    const visLeft = -fitBot.ox / fitBot.s;
    const visRight = (w * dpr - fitBot.ox) / fitBot.s;
    const focus = press >= 0 && xs ? xs[press] : target;
    const lo = focus - 36;
    const hi = focus + 128;
    let shift = 0;
    if (hi > visRight) shift = hi - visRight;
    if (lo < visLeft + shift) shift += lo - (visLeft + shift);
    if (shift) {
      nx = clamp(nx + shift, 0, W - nw);
      fitBot = panelFit(w, botH, botY, nx, BOT, nw, BH);
    }
    if(window.XBassHandsGL){
      const model=window.XBassHead38 ? XBassHead38.model() : "fender";
      const anchor=model==="fender"?902:model==="musicman"?712:1158;
      const ts=Math.max(topH/365,w/1000);
      fitTop={s:ts*dpr,ox:(w*.66-anchor*ts)*dpr,oy:(topH-TH*ts)*dpr,clip:[0,0,w,topH]};
      if(fitTop.oy>0){
        // Keep the lower strings visible while leaving room above the playing hand.
        fitTop.oy=Math.min(fitTop.oy,90*ts*dpr);
      }
      const zoomN = lastFrame && lastFrame.zoom ? 1.12 : 1;
      /* Body strip: close on the pickups, strings on the midline, pickup and thumb still inside the strip. */
      const strTop = (G.syT[0] + G.syT[G.syT.length - 1]) / 2;
      const pickTop = G.pickTop != null ? G.pickTop : 107;
      const topNeed = Math.max(36, strTop - pickTop + 42);
      const tsClose = Math.min(Math.max(topH / 310, w / 820), (topH * 0.50 - 8) / topNeed) * (lastFrame && lastFrame.zoom ? 1.04 : 1);
      fitTop = { s: tsClose * dpr, ox: (w * 0.56 - anchor * tsClose) * dpr, oy: (topH * 0.50 - strTop * tsClose) * dpr, clip: [0, 0, w, topH] };
      /* Neck strip: a long neck fills the width, headstock meets the right edge, strings stay centered. */
      const strBot = BOT + (G.syB[0] + G.syB[G.syB.length - 1]) / 2;
      const headRight = G.nut + 252;
      const neckLeft = Math.max(60, G.nut - 360);
      const ns = Math.min((botH * 0.36) / Math.max(80, (G.boardBotB - G.boardTopB) || 114), (w - 8) / Math.max(1, headRight - neckLeft)) * zoomN;
      fitBot = { s: ns * dpr, ox: (w - 6) * dpr - headRight * ns * dpr, oy: (botY + botH * 0.50 - strBot * ns) * dpr, clip: [0, botY, w, botH] };
    }
    fit = fitTop;
    portraitSplit = true;
  }
  function fretCenter(o) {
    const note=o && o.note;
    const sh=o && o.shape;
    if(sh && sh.frets && sh.frets.length && note && !note.rest && (note.fret|0)>0) {
      return (pressX(sh.frets[0])+pressX(sh.frets[3]))/2;
    }
    if(note && !note.rest && (note.fret|0)>0) return pressX(note.fret|0);
    return G.nut-150;
  }

  /* Landscape views use two full-height panels, leaving room for both wrists and forearms. */
  function layoutLandscape(w,h,o) {
    const prefs=window.XBassPrefs33||{};
    if(prefs.layout==="side"){layoutDetail(w,h,o,!!(o&&o.zoom));return;}

    // Default landscape layout: bass body above, fretboard below.
    const gap=0;
    const slap=!!(o&&o.slap&&!o.pick);
    /* Body stays the upper panel. The neck panel keeps a short wood margin above the board for the fretting hand. */
    const topH=Math.round((h-gap)*.60);
    const botY=topH+gap,botH=h-botY;
    const zoom=o&&o.zoom?1.06:1;
    const model=window.XBassHead38?XBassHead38.model():"fender";
    const anchor=model==="fender"?1112:model==="musicman"?712:1158;
    const strTop=(G.syT[0]+G.syT[G.syT.length-1])/2;
    const pickTop=G.pickTop!=null?G.pickTop:107;
    const topNeed=Math.max(36,strTop-pickTop+16);
    const ts=Math.min(Math.max(topH/300,w/900),(topH*0.50-6)/topNeed)*zoom*1.08;
    /* Shift the body and neck right so the bridge and left bout stay fully inside the strip. */
    const bodyLeft=168;
    /* Crop the body about 5 mm lower at the strip split so the lower bout is not sliced short. */
    /* Crop the body about 5 mm lower at the strip split so the lower bout is not sliced short. */
    const cropLower=6;
    /* Leave a band above the body strings so the plucking wrist and forearm can enter the frame. */
    const pluckRoom=22;
    fitTop={s:ts*dpr,ox:(8-bodyLeft*ts)*dpr,oy:(topH*0.50-strTop*ts-cropLower+pluckRoom)*dpr,clip:[0,0,w,topH]};
    const strBot=BOT+(G.syB[0]+G.syB[G.syB.length-1])/2;
    const headRight=G.nut+252;
    const neckLeft=Math.max(40,G.nut-620);
    const neckH=Math.max(80,(G.boardBotB-G.boardTopB)||114);
    /* Keep the previous neck scale so the narrower Jazz board actually reads thinner on screen. */
    const bs=Math.min((botH*0.78)/114,(w-8)/Math.max(1,headRight-neckLeft))*zoom;
    const showRight=G.nut+62;
    const boardBotY=BOT+G.boardBotB;
    const oyBot=(botY+botH-4)-boardBotY*bs;
    fitBot={s:bs*dpr,ox:(w-4)*dpr-showRight*bs*dpr,oy:oyBot*dpr,clip:[0,botY,w,botH]};
    fit=fitTop;
    portraitSplit=true;
    detailSplit=false;
    landscapeSplit=true;
  }

  function layoutDetail(w, h, o, zoomed) {
    if(zoomed===undefined)zoomed=true;
    const gap=4;
    const leftW=Math.round((w-gap)*(zoomed?.48:.50));
    const rightW=w-gap-leftW;
    const model=window.XBassHead38 ? XBassHead38.model() : "fender";
    const anchor=model==="fender"?902:model==="musicman"?712:1158;

    const topRange=zoomed?385:395;
    const topS=h/topRange;
    const topStart=zoomed?-88:-94;
    fitTop={s:topS*dpr,ox:(leftW*.62-anchor*topS)*dpr,oy:(-topStart*topS)*dpr,clip:[0,0,leftW,h]};
    if(o && o.slap && !o.pick){
      // Slap view: show the neck pickup and leave room below the strings for the curled hand.
      const low=Math.max(0,G.syT.length-4);
      fitTop.ox=(leftW*.76-1215*topS)*dpr;
      fitTop.oy=(h*.36-G.syT[low]*topS)*dpr;
    }

    const botRange=zoomed?365:380;
    const bs=h/botRange;
    const fx=fretCenter(o);
    fitBot={s:bs*dpr,ox:(leftW+gap+rightW*.50-fx*bs)*dpr,
            oy:(30*bs-(BOT+G.boardTopB)*bs)*dpr,clip:[leftW+gap,0,rightW,h]};
    fit=fitTop;
    portraitSplit=true;
    detailSplit=true;
    landscapeSplit=false;
  }

  function clipPanel(panel) {
    if (!panel || !panel.clip) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    ctx.rect(panel.clip[0] * dpr, panel.clip[1] * dpr, panel.clip[2] * dpr, panel.clip[3] * dpr);
    ctx.clip();
  }
  function mount(host) {
    if (cv && cv.parentNode === host) return;
    cv = document.createElement("canvas");
    cv.id = "stage-cv";
    cv.setAttribute("aria-label", "Bass hands animation");
    host.appendChild(cv);
    ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    resize();
    window.addEventListener("resize", resize);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
    load();
  }
  function resize() {
    if (!cv) return;
    const host = cv.parentNode;
    dpr = Math.min(3, window.devicePixelRatio || 1);
    /* 4.2 fix (guitar gone after leaving the Tuner): iOS fires window / visualViewport resize while the Play view is
       display:none (Tuner open) - the canvas was shrunk to 10x10 px and, since the host size key never changed, never
       grew back. A hidden host is now ignored and re-measured on the next visible frame. */
    if (host.clientWidth < 40 || host.clientHeight < 40) { lastHost = ""; return; }
    lastHost = host.clientWidth + "x" + host.clientHeight;
    const w = host.clientWidth, h = host.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + "px"; cv.style.height = h + "px";
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    /* 4.9.6: fit the whole stage in the host so plucking wrists are never cropped on short iPhone play views */
    /* 4.9.9: upright portrait splits body + neck into two filled panels so the middle never goes empty black */
    /* 5.3.7: the play stage stays landscape even if a host is briefly taller than wide. */
    const portraitView = false && (document.documentElement.classList.contains("portrait") || h > w + 8);
    if (portraitView) {
      layoutPortrait(w, h);
      return;
    }
    portraitSplit = false;
    fitTop = fitBot = null;
    /* 5.0.2: fill the hero stage so the bass body + neck occupy the tall play area */
    const s = Math.max(w / W, h / H);
    const oy = (h - H * s) / 2;
    fit = { s: s * dpr, ox: (w - W * s) / 2 * dpr, oy: oy * dpr };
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
  const vib = { top: [[], [], [], [], [], []], bot: [[], [], [], [], [], []] };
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
      for (let s = 0; s < NS; s++) ["top", "bot"].forEach((p) => vib[p][s].forEach((e) => { if (!e.mute) e.mute = t; }));
    }
    const Lt = G.LT * Math.pow(2, -fret / 12);
    const u0 = clamp(((x0 || 1060) - G.bridgeT) / Lt, 0.06, 0.94);
    const slap = kind === "slap", pop = kind === "pop";
    // pop releases from the pulled-out position (negative), slap drives the string down into the frets
    const aT = pop ? -POP_P * 0.42 : slap ? 2.15 : 1.85;
    // 5.0.7: taut roundwound — lateral swing stays inside ~25% of one string lane
    const gk = clamp(((G.thT[string] || 2) - 1.4) / 1.5, 0, 1);
    const tau = (pop || slap ? 0.55 : 0.7) + 0.4 * gk;
    vib.top[string].push({ t0: t, fret: fret, a: aT * (0.85 + 0.35 * gk), kind: kind, x0: x0 || 1060, c: modes(u0), tau: tau });
    vib.bot[string].push({ t0: t, fret: fret, a: (pop ? 1.85 : slap ? 1.7 : 1.62) * (0.8 + 0.45 * gk), kind: kind, tau: tau });
    ["top", "bot"].forEach((p) => { if (vib[p][string].length > 3) vib[p][string].shift(); });
    if (slap || pop) flash.push({ t0: t, s: string, x0: x0, kind: kind });
    if (flash.length > 4) flash.shift();
  }
  function envAt(e, t) {
    const dt = t - e.t0;
    if (dt < 0) return 0;
    // 3.9: decays to silence over ~3 tau (0.7 - 1.1 s), then fades out to exactly zero
    let a = e.a * Math.exp(-dt / ((e.tau || 0.9) * 0.36)) * (dt > 1.25 ? Math.max(0, 1 - (dt - 1.25) / 0.2) : 1);
    if (!e.kind || e.kind === "finger") a *= 1 - Math.exp(-dt / 0.012);
    if (e.mute && t > e.mute) a *= Math.exp(-(t - e.mute) / 0.07);
    return a;
  }
  function stringPath(panel, i, t, y0, x0, x1, segs) {
    const list = vib[panel][i];
    const pts = [], lift = [], env = [];
    let maxA = 0, maxL = 0;
    const pl = panel === "top" && pull.s === i && pull.p > 0.05 ? pull : null;
    const plL = pl ? G.LT * Math.pow(2, -pl.fret / 12) : 1, plU = pl ? clamp((pl.x0 - G.bridgeT) / plL, 0.05, 0.95) : 0;
    for (let k = 0; k <= segs; k++) {
      const x = x0 + (x1 - x0) * k / segs;
      let y = y0, lf = 0, ev = 0;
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
        const gz = (panel === "top" ? G.thT[i] : G.thB[i] / 0.77) || 2;
        const dt = t - e.t0, w = 2 * Math.PI * (24 - 3.2 * gz) * Math.pow(2, e.fret / 24);
        const ampK = 0.92 + 0.28 * gz;
        let disp;
        if (e.c) {
          // modes excited from the exact pluck / slap / pop point
          disp = 0;
          for (let m = 0; m < 4; m++) disp += e.c[m] * Math.sin((m + 1) * Math.PI * u) * Math.cos((m + 1) * (1 + 0.01 * m) * w * dt) * Math.exp(-dt * m * 3);
          disp *= A * ampK;
          if (e.kind === "slap" || e.kind === "pop") {
            // shockwave: two pulses racing away from the strike point
            const S = (e.kind === "pop" ? 5 : 6.5) * Math.exp(-dt / 0.07) * (e.mute && t > e.mute ? Math.exp(-(t - e.mute) / 0.05) : 1);
            const d1 = (x - e.x0 - 2300 * dt) / 26, d2 = (x - e.x0 + 2300 * dt) / 26;
            disp += S * (Math.exp(-d1 * d1) + Math.exp(-d2 * d2)) * Math.sin(Math.PI * u);
            if (e.kind === "pop" && dt < 0.05) lf += POP_P * (1 - dt / 0.05) * Math.max(0, disp / -POP_P);
          }
        } else {
          disp = A * ampK * (Math.sin(Math.PI * u) * Math.cos(w * dt) + 0.34 * Math.exp(-dt / 0.35) * Math.sin(2 * Math.PI * u) * Math.cos(2.03 * w * dt + 0.8) + 0.16 * Math.exp(-dt / 0.2) * Math.sin(3 * Math.PI * u) * Math.cos(3.1 * w * dt + 1.9));
        }
        y += disp;
        ev += Math.abs(A) * ampK * Math.sin(Math.PI * u);
        maxA = Math.max(maxA, Math.abs(A) * Math.sin(Math.PI * u));
      }
      if (panel === "bot" && bend.s === i && bend.a) {
        // fretted vibrato / bend: string pushed sideways behind the fretting fingertip
        const d = (x - bend.x) / 70;
        if (x < bend.x + 6) y += bend.a * Math.exp(-d * d);
      }
      const lane = (panel === "top" ? gT : gB) * 0.25;
      y = clamp(y, y0 - lane, y0 + lane);
      pts.push(x, y); lift.push(lf); env.push(ev); maxL = Math.max(maxL, lf);
    }
    return { pts: pts, maxA: maxA, lift: lift, maxL: maxL, env: maxA > 0.25 ? env : null };
  }
  const bend = { s: -1, a: 0, x: 0 };
  function strokePts(pts) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
    ctx.stroke();
  }
  /* 4.3 macro hardware: wound-nickel helix on every string (fine diagonal wraps that shimmer as the string rings),
     open rosewood/maple pores along the fretboard and a soft clear-coat sheen sweeping the body. All cached patterns -
     a handful of extra strokes per frame, so iPhone Safari stays at 60 fps. */
  let windPat = null, windCan = null;
  function windings(pts, th, i, t, amp) {
    if (th < 1.6 || !pts || pts.length < 4) return;
    if (!windPat) {
      windCan = document.createElement("canvas"); windCan.width = 12; windCan.height = 12;
      const w = windCan.getContext("2d");
      for (let k = -12; k < 24; k += 3) {
        w.strokeStyle = "rgba(10,12,18,.55)"; w.lineWidth = 1.1; w.beginPath(); w.moveTo(k, 12); w.lineTo(k + 6, 0); w.stroke();
        w.strokeStyle = "rgba(255,255,255,.55)"; w.lineWidth = 0.6; w.beginPath(); w.moveTo(k + 1.1, 12); w.lineTo(k + 7.1, 0); w.stroke();
      }
      windPat = ctx.createPattern(windCan, "repeat");
    }
    const sc = Math.max(0.35, Math.min(1, th / 5));
    const off = amp > 0.25 ? (t * 46 * (1 + i * 0.13)) % 12 : 0;   // ringing: the helix highlights crawl (wound-string shimmer)
    try { windPat.setTransform(new DOMMatrix([sc, 0, 0, sc, off, 0])); } catch (e) {}
    ctx.save(); ctx.globalAlpha = amp > 0.3 ? 0.5 : 0.68; ctx.strokeStyle = windPat; ctx.lineWidth = th * 0.92; ctx.lineCap = "butt";
    strokePts(pts);
    // crisp specular line riding the crown of the windings
    ctx.globalAlpha = 0.72; ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = Math.max(0.55, th * 0.18);
    ctx.translate(0, -th * 0.22); strokePts(pts);
    ctx.restore();
  }
  let poreC = null, poreKey = "";
  function boardPores() {
    if (G.boardTopB == null || G.boardBotB == null || !G.nut) return;
    // Landscape framing can show the heel past the photo board. Keep rosewood from the left edge through the nut.
    const xs = boardHeelX();
    const y0 = BOT + G.boardTopB, h = G.boardBotB - G.boardTopB, w = G.nut - xs;
    const key = [Math.round(w), Math.round(h)].join("|");
    if (!poreC || poreKey !== key) {
      poreC = document.createElement("canvas"); poreC.width = Math.ceil(w); poreC.height = Math.ceil(h);
      const x = poreC.getContext("2d"); let sd = 7;
      const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      x.fillStyle = "rgba(48,20,12,0.28)";
      x.fillRect(0, 0, w, h);
      // long flowing rosewood grain lines
      for (let k = 0; k < 72; k++) {
        const yy = rnd() * h, a = 0.12 + rnd() * 0.16;
        x.strokeStyle = "rgba(22,8,3," + a.toFixed(3) + ")"; x.lineWidth = 0.7 + rnd() * 1.7; x.beginPath();
        for (let xx = 0; xx <= w; xx += 24) x[xx ? "lineTo" : "moveTo"](xx, yy + Math.sin(xx / (90 + k * 7) + k) * 2.4);
        x.stroke();
      }
      // open pores: short dark slits with a lit lower lip (depth)
      for (let k = 0; k < Math.round(w * h / 42); k++) {
        const px = rnd() * w, py = rnd() * h, L = 2 + rnd() * 7;
        x.fillStyle = "rgba(8,2,0," + (0.32 + rnd() * 0.38).toFixed(3) + ")"; x.fillRect(px, py, L, 0.95);
        x.fillStyle = "rgba(255,232,206," + (0.12 + rnd() * 0.14).toFixed(3) + ")"; x.fillRect(px, py + 0.9, L, 0.55);
      }
      poreKey = key;
    }
    ctx.save(); ctx.globalAlpha = 0.94; ctx.drawImage(poreC, xs, y0, w, h);
    const sheen = ctx.createLinearGradient(0, y0, 0, y0 + h);
    sheen.addColorStop(0, "rgba(226,232,238,0.14)");
    sheen.addColorStop(0.38, "rgba(255,255,255,0.06)");
    sheen.addColorStop(0.72, "rgba(0,0,0,0)");
    sheen.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = sheen; ctx.fillRect(xs, y0, w, h);
    ctx.restore();
  }
  function bodyGloss(t) {
    // Subtle, bounded studio reflection; avoid washing the whole panel in white.
    setStage();
    ctx.save();
    const mask=imgs["mask_top.png"];
    if(mask){
      if(!studioGlossCache || studioGlossCache.mask!==mask){
        const c=document.createElement("canvas");c.width=W;c.height=TH;
        const x=c.getContext("2d");
        x.drawImage(mask,0,0,W,TH);
        const data=x.getImageData(0,0,W,TH);
        for(let i=0;i<data.data.length;i+=4){
          const m=Math.max(data.data[i],data.data[i+1]);
          data.data[i]=235;data.data[i+1]=240;data.data[i+2]=250;data.data[i+3]=m;
        }
        x.putImageData(data,0,0);
        x.globalCompositeOperation="destination-in";
        const g=x.createLinearGradient(350,0,1250,TH);
        g.addColorStop(0,"rgba(0,0,0,0)");
        g.addColorStop(.32,"rgba(0,0,0,.04)");
        g.addColorStop(.46,"rgba(0,0,0,.38)");
        g.addColorStop(.52,"rgba(0,0,0,.06)");
        g.addColorStop(.64,"rgba(0,0,0,.14)");
        g.addColorStop(1,"rgba(0,0,0,0)");
        x.fillStyle=g;x.fillRect(0,0,W,TH);
        studioGlossCache={mask:mask,c:c};
      }
      ctx.globalCompositeOperation="screen";
      ctx.drawImage(studioGlossCache.c,0,0,W,TH);
    }
    ctx.restore();
    chromeHardware(t);
  }
  let studioGlossCache=null;
  function paintNarrowTopNeck() {
    if (!G.syT || !G.syT.length) return;
    const y0 = Math.min.apply(null, G.syT) - 16;
    const y1 = Math.max.apply(null, G.syT) + 16;
    /* Neck only. The body, bridge, and both pickups stay on the photo to the left of the heel. */
    const x0 = Math.max((G.pickJ && G.pickJ[0] ? G.pickJ[0] : 1158) + 36, 1194);
    setStage();
    ctx.save();
    /* Trim only the photo neck above and below the strings. Keep the rosewood and fret wires in the middle. */
    ctx.fillStyle = backdropCss();
    ctx.fillRect(x0, 0, W - x0, Math.max(0, y0));
    ctx.fillRect(x0, y1, W - x0, Math.max(0, TH - y1));
    ctx.restore();
  }
  function chromeHardware(t) {
    paintNarrowTopNeck();
    setStage();
    if (G.wiresT) {
      const y0 = Math.min.apply(null, G.syT) - 14;
      const y1 = Math.max.apply(null, G.syT) + 14;
      Object.keys(G.wiresT).forEach((n) => {
        if ((+n) < 13 || (+n) > LAST_FRET) return;
        const wx = G.wiresT[n];
        if (!isFinite(wx) || wx < 8 || wx > W - 4) return;
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = "rgba(12,14,18,.92)";
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(wx + 1.5, y0); ctx.lineTo(wx + 1.5, y1); ctx.stroke();
        ctx.globalAlpha = 0.98;
        ctx.strokeStyle = "rgba(226,234,242,.99)";
        ctx.lineWidth = 1.85;
        ctx.beginPath(); ctx.moveTo(wx, y0); ctx.lineTo(wx, y1); ctx.stroke();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = "rgba(255,255,255,.98)";
        ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.moveTo(wx - 0.45, y0); ctx.lineTo(wx - 0.45, y1); ctx.stroke();
        ctx.restore();
      });
    }
  }
  function paintJazzBoard() {
    if (G.boardTopB == null || G.boardBotB == null || !G.nut) return;
    const y0 = BOT + G.boardTopB, h = G.boardBotB - G.boardTopB, x0 = boardHeelX(), x1 = G.nut + 2;
    ctx.save();
    const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, "#4a2a1c");
    g.addColorStop(0.42, "#6a3c2a");
    g.addColorStop(1, "#3e2418");
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, x1 - x0, h);
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = "#2a140c";
    ctx.lineWidth = 1;
    for (let i = 0; i < 22; i++) {
      const yy = y0 + 2.2 + (h - 4.4) * (i / 21);
      ctx.beginPath();
      ctx.moveTo(x0, yy);
      for (let x = x0; x <= x1; x += 18) ctx.lineTo(x, yy + Math.sin(x * 0.021 + i * 0.7) * 1.35 + Math.sin(x * 0.006 + i) * 0.6);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.10;
    for (let i = 0; i < 70; i++) {
      const px = x0 + ((i * 47) % Math.max(1, x1 - x0));
      const py = y0 + 3 + ((i * 19) % Math.max(1, h - 6));
      ctx.fillStyle = i % 3 ? "rgba(20,8,4,.55)" : "rgba(255,220,190,.28)";
      ctx.fillRect(px, py, 2.2, 0.8);
    }
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = "#24140e";
    ctx.fillRect(x0, y0, x1 - x0, 1.5);
    ctx.fillRect(x0, y0 + h - 1.5, x1 - x0, 1.5);
    ctx.restore();
  }
  function fretWireSheen() {
    if (!G.nut) return;
    setStage();
    for (let n = 1; n <= LAST_FRET; n++) {
      const wx = wireB(n);
      if (!isFinite(wx) || wx < boardHeelX() - 2) continue;
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.strokeStyle = "rgba(18,14,12,.85)";
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(wx + 1.6, BOT + G.boardTopB + 2); ctx.lineTo(wx + 1.6, BOT + G.boardBotB - 2); ctx.stroke();
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = "rgba(236,242,248,.99)";
        ctx.lineWidth = 2.05;
        ctx.beginPath(); ctx.moveTo(wx, BOT + G.boardTopB + 2); ctx.lineTo(wx, BOT + G.boardBotB - 2); ctx.stroke();
        ctx.globalAlpha = 0.86;
        ctx.strokeStyle = "rgba(255,255,255,.98)";
        ctx.lineWidth = 0.62;
      ctx.beginPath(); ctx.moveTo(wx - 0.45, BOT + G.boardTopB + 2); ctx.lineTo(wx - 0.45, BOT + G.boardBotB - 2); ctx.stroke();
      ctx.restore();
    }
    const marks = [3, 5, 7, 9, 12, 15, 17, 19, 21];
    const midY = BOT + (G.boardTopB + G.boardBotB) * 0.5;
    marks.forEach((n) => {
      const a = wireB(n - 1), b = wireB(n);
      if (!isFinite(a) || !isFinite(b)) return;
      const x = (a + b) * 0.5;
      if (x < boardHeelX() - 2) return;
      ctx.save();
      ctx.fillStyle = "rgba(255,46,62,.92)";
      ctx.shadowColor = "rgba(225,6,28,.95)";
      ctx.shadowBlur = 7;
      ctx.beginPath(); ctx.arc(x, midY, n === 12 ? 3.4 : 2.6, 0, 7); ctx.fill();
      if (n === 12) { ctx.beginPath(); ctx.arc(x, midY - 9, 2.4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x, midY + 9, 2.4, 0, 7); ctx.fill(); }
      ctx.restore();
    });
  }
  function drawStrings(t, active, only) {
    for (let p = 0; p < 2; p++) {
      const panel = p ? "bot" : "top";
      for (let i = 0; i < NS; i++) {
        if (only === -1) { if (!p) continue; }
        else if (only === -2) { if (p) continue; }
        else if (only != null && (p || i !== only)) continue;
        const y0 = p ? BOT + G.syB[i] : G.syT[i];
        const x0 = p ? 0 : G.bridgeT, x1 = p ? G.nut + 2 : W;
        const th = (p ? G.thB[i] : G.thT[i]);
        const r = stringPath(panel, i, t, y0, x0, x1, p ? 70 : 90);
        setStage();
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(6,8,14,.55)"; ctx.lineWidth = th * 1.25;
        if (r.maxL > 0.3) {
          // lifted (popped) string: its shadow separates from it on the body
          ctx.beginPath();
          for (let k = 0; k < r.pts.length; k += 2) { const l = r.lift[k >> 1]; ctx[k ? "lineTo" : "moveTo"](r.pts[k] + 2.5 + 0.9 * l, r.pts[k + 1] + 5 + 2.2 * l); }
          ctx.globalAlpha = 0.85; ctx.stroke(); ctx.globalAlpha = 1;
        } else { ctx.save(); ctx.translate(p ? 1.5 : 2.5, p ? 3 : 5); strokePts(r.pts); ctx.restore(); }
        if (r.maxA > 0.25 && r.env) {
          // 5.0.7 dual-ghost shimmer stays inside the taut string lane
          const ga = Math.min(0.42, 0.12 + r.maxA * 0.08);
          const up = [], dn = [];
          const ghost = (panel === "top" ? gT : gB) * 0.12;
          for (let k = 0; k < r.pts.length; k += 2) { const e = Math.min(ghost, 0.55 * r.env[k >> 1] + ghost * 0.35); up.push(r.pts[k], y0 - e); dn.push(r.pts[k], y0 + e); }
          ctx.strokeStyle = "rgba(236,241,248," + (ga * 0.8).toFixed(3) + ")"; ctx.lineWidth = th * 0.8;
          strokePts(up); strokePts(dn);
          ctx.fillStyle = "rgba(220,228,240," + (ga * 0.22).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(up[0], up[1]);
          for (let k = 2; k < up.length; k += 2) ctx.lineTo(up[k], up[k + 1]);
          for (let k = dn.length - 2; k >= 0; k -= 2) ctx.lineTo(dn[k], dn[k + 1]);
          ctx.closePath(); ctx.fill();
        }
        if (r.maxA > 0.25) {
          /* Motion blur: a short trail follows the vibrating string. */
          ctx.globalAlpha = Math.min(0.42, r.maxA * 0.11);
          ctx.strokeStyle = "#e9eef6"; ctx.lineWidth = th + r.maxA * 1.8;
          strokePts(r.pts);
          ctx.save(); ctx.translate(0, Math.sin(t * 42) * Math.min(2.4, r.maxA * 0.7));
          ctx.globalAlpha *= 0.45; strokePts(r.pts); ctx.restore();
          ctx.globalAlpha = 1;
        }
        if (look.glow && r.maxA > 0.3) { ctx.shadowColor = "rgba(255,70,84,.95)"; ctx.shadowBlur = 6 * fit.s * Math.min(1, r.maxA / 2); }
        if (r.maxA > 0.18) {
          ctx.save(); ctx.globalAlpha = Math.min(0.72, 0.18 + r.maxA * 0.14);
          ctx.strokeStyle = "rgba(244,247,251,.98)"; ctx.lineWidth = th * 0.62;
          ctx.shadowColor = "rgba(255,255,255,.85)"; ctx.shadowBlur = 8;
          strokePts(r.pts); ctx.restore();
        }
        const gr = ctx.createLinearGradient(0, y0 - th, 0, y0 + th);
        gr.addColorStop(0, "#8e98a4"); gr.addColorStop(0.18, "#ffffff"); gr.addColorStop(0.42, "#d5dee8"); gr.addColorStop(0.72, "#6d7682"); gr.addColorStop(1, "#1c2128");
        ctx.strokeStyle = r.maxA > 0.3 && look.glow ? "#fff4f0" : r.maxL > 0.3 ? "#dfe4ec" : gr; ctx.lineWidth = th * (1.08 + 0.025 * r.maxL);
        strokePts(r.pts);
        ctx.save(); ctx.globalAlpha = 0.88; ctx.strokeStyle = "rgba(255,255,255,.98)"; ctx.lineWidth = Math.max(0.55, th * 0.28);
        ctx.translate(0, -th * 0.22); strokePts(r.pts); ctx.restore();
        ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
        windings(r.pts, th, i, t, r.maxA);
        if (p && active && !active.rest && (active.string | 0) === i) {
          const fret = active.fret | 0;
          const xL = 8, xR = fret > 0 ? pressX(fret) : G.nut;
          ctx.save();
          ctx.beginPath();
          for (let k = 0; k <= 40; k++) {
            const u = k / 40;
            const x = xL + (xR - xL) * u;
            const lane = gB * 0.25;
            const y = y0 + Math.sin(2 * Math.PI * 28 * t + u * Math.PI * 2.2) * lane * 0.82 * Math.sin(Math.PI * u);
            if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
          }
          ctx.strokeStyle = "rgba(255,236,238,.98)";
          ctx.lineWidth = Math.max(1.4, th * .65);
          ctx.shadowColor = "rgba(255,70,84,.95)";
          ctx.shadowBlur = 12;
          ctx.stroke();
          ctx.restore();
          if (fret > 0) {
            const ringAge = Math.max(0, t - (active.t || t));
            const fade = Math.max(0, 1 - ringAge / 1.35);
            const fade2 = fade * fade;
            ctx.save();
            /* Marker sits on the board; the 3D fingertip covers it from above. */
            ctx.globalCompositeOperation = "source-over";
            ctx.fillStyle = "rgba(255,59,74," + (0.12 + 0.20 * fade2).toFixed(3) + ")";
            ctx.beginPath(); ctx.arc(pressX(fret), y0, 6 + 2 * (1 - fade2), 0, 7); ctx.fill();
            ctx.strokeStyle = "rgba(255,59,74," + (0.28 + 0.48 * fade2).toFixed(3) + ")";
            ctx.lineWidth = 1.6 + 0.8 * fade2;
            ctx.shadowColor = "rgba(225,6,28," + (0.22 + 0.38 * fade2).toFixed(3) + ")";
            ctx.shadowBlur = 4 + 5 * fade2;
            ctx.beginPath(); ctx.arc(pressX(fret), y0, 7.5 + 2.5 * (1 - fade2), 0, 7); ctx.stroke();
            ctx.restore();
          }
        }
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
  /* 3.7 pluck model: every stroke is touch -> load -> pull-through -> recoil.
     The fingertip pad lands exactly on the active string (same stage Y), pre-loads it toward the thumb (the string
     visibly bends with the finger), releases through to rest on the next string (apoyando) and recoils to ready. */
  const PL = { sweet: 700, sweetHeel: 965, touch: 0.085, load: 0.035, thru: 0.055, back: 0.17, pad: 3.5, loadPx: 3.2, dwell: 0.05 };   // 4.2: rest-stroke dwell on the lower string   // 3.9: pad lands ~60-85 ms before the onset
  function evFor(f, t, notes) {
    let last = null, next = null;
    for (let k = 0; k < notes.length; k++) {
      const n = notes[k];
      if (fingerOf(n) !== f) continue;
      if (n.t <= t) last = n; else if (!next) next = n;
    }
    return { last: last, next: next, dl: last ? t - last.t : 9, dn: next ? next.t - t : 9 };
  }
  const padY = (s) => G.syT[s] + PL.pad;                     // tip y when the pad sits on string s
  const readyY = (s) => G.syT[s] + 0.36 * gT;               // poised just behind the string (G side)
  const restY = (s) => s > 0 ? G.syT[s - 1] + PL.pad + 1 : G.syT[0] - 0.42 * gT;
  function pluckPhase(f, t, notes, still) {
    if (still) return { y: f === "i" ? G.syT[1 + OFF] + 0.22 * gT : G.syT[1 + OFF] + 0.4 * gT, fl: 0, load: 0, s: -1, cu: 0.1, h: 0.6, sq: 0 };
    const e = evFor(f, t, notes);
    if (e.next && e.dn < PL.touch && (!e.last || e.dl > PL.thru)) {
      const s = e.next.string | 0;
      if (e.dn < PL.load) { const k = 1 - e.dn / PL.load; return { y: padY(s) - PL.loadPx * k, fl: 0.15 * k, load: PL.loadPx * k, s: s, cu: 0.3 + 0.4 * k, h: 0.02 * (1 - k), sq: 0.25 + 0.75 * k }; }
      const u = ss(1 - (e.dn - PL.load) / (PL.touch - PL.load));
      const from = e.last && e.dl < PL.thru + PL.back ? restY(e.last.string | 0) : readyY(s);
      return { y: from + (padY(s) - from) * u, fl: 0, load: 0, s: s, cu: 0.22 + 0.08 * u, h: 0.03 + 0.45 * (1 - u) * (1 - u), sq: 0.25 * ss((u - 0.8) / 0.2) };
    }
    if (e.last && e.dl < PL.thru) {
      const s = e.last.string | 0, k = eOut(e.dl / PL.thru);
      return { y: padY(s) - PL.loadPx + (restY(s) - padY(s) + PL.loadPx) * k, fl: 1 - k * 0.6, load: 0, s: s, cu: 1, h: s > 0 ? 0.05 + 0.2 * Math.sin(Math.PI * k) : 0.05 + 0.25 * k, sq: s > 0 ? 0.7 * (1 - k) + 0.45 * k * k : 0.7 * (1 - k) };
    }
    if (e.last && e.dl < PL.thru + PL.back) {
      const s = e.last.string | 0;
      // 4.2 rest stroke: the pad lands on the next lower string and rests there a beat before the reset
      const dw = s > 0 ? PL.dwell : 0;
      if (e.dl < PL.thru + dw) { const kd = (e.dl - PL.thru) / dw; return { y: restY(s) + 0.6 * Math.sin(Math.PI * kd), fl: 0.4, load: 0, s: s, cu: 0.7 - 0.25 * kd, h: 0.04 + 0.05 * kd, sq: 0.45 * (1 - kd) }; }
      const k = ss((e.dl - PL.thru - dw) / (PL.back - dw));
      const tgt = e.next && e.dn < 0.9 ? readyY(e.next.string | 0) : readyY(s);
      return { y: restY(s) + (tgt - restY(s)) * k, fl: 0.4 * (1 - k), load: 0, s: s, cu: -0.08 + 0.2 * (1 - k), h: 0.09 + 0.46 * ss(k * 1.4), sq: 0 };
    }
    const s = e.next && e.dn < 0.9 ? e.next.string | 0 : e.last ? e.last.string | 0 : 1 + OFF;
    return { y: readyY(s), fl: 0, load: 0, s: s, cu: 0.15, h: 0.55, sq: 0 };
  }
  function pluckTargets(t, notes, still) {
    return { i: pluckPhase("i", t, notes, still), m: pluckPhase("m", t, notes, still) };
  }
  // called before the strings are drawn: the loading finger bends its string toward the thumb
  /* 4.8 pick mode: alternate down / up strokes - each note's stroke crosses its string exactly at the onset */
  let pickOn48 = false;
  const pdir = { m: {}, lastT: -1e9, last: -1 };
  function assignPickDirs(notes) {
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i], key = n.t.toFixed(3);
      if (pdir.m[key] != null) continue;
      if (n.t < pdir.lastT - 0.5) { pdir.m = {}; pdir.lastT = -1e9; }
      let d;
      if (Math.abs(n.t - pdir.lastT) < 0.03) d = pdir.last;            // chord: one stroke
      else if (n.t - pdir.lastT > 0.75) d = 1;                          // a new phrase starts on a down stroke
      else d = -pdir.last;
      pdir.m[key] = d; pdir.last = d; pdir.lastT = n.t;
    }
  }
  function pickStroke(t, notes, still) {
    const rest = G.syT[clamp(1 + OFF, 0, NS - 1)] - 16;
    if (still || !notes.length) return rest;
    assignPickDirs(notes);
    let last = null, next = null;
    for (let k = 0; k < notes.length; k++) { if (notes[k].t <= t) last = notes[k]; else { next = notes[k]; break; } }
    const AMP = 10, Wd = 0.05, yS = (n) => G.syT[clamp(n.string | 0, 0, NS - 1)], dOf = (n) => pdir.m[n.t.toFixed(3)] || 1;
    if (last && t - last.t < Wd) return yS(last) + dOf(last) * AMP * (2 * ss(0.5 + (t - last.t) / (2 * Wd)) - 1);
    if (next && next.t - t < Wd) return yS(next) + dOf(next) * AMP * (2 * ss(0.5 - (next.t - t) / (2 * Wd)) - 1);
    const from = last ? yS(last) + dOf(last) * AMP : null, to = next && next.t - t < 1.2 ? yS(next) - dOf(next) * AMP : null;
    if (from != null && to != null) { const span = next.t - last.t - 2 * Wd; return from + (to - from) * (span > 0 ? ss((t - last.t - Wd) / span) : 1); }
    return from != null ? from : to != null ? to : rest;
  }
  // a real 1 mm tortoiseshell bass plectrum (teardrop, ~3 cm), rounded bevelled point, gloss + edge wear
  let plecTex = null;
  function plecPattern() {
    if (plecTex) return plecTex;
    const c = document.createElement("canvas"); c.width = c.height = 96; const x = c.getContext("2d"); let sd = 11;
    const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    x.fillStyle = "#5a2a0c"; x.fillRect(0, 0, 96, 96);
    for (let k = 0; k < 70; k++) {
      const px = rnd() * 96, py = rnd() * 96, r = 3 + rnd() * 14, dark = rnd() < 0.55;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, dark ? "rgba(22,8,2,.75)" : "rgba(214,130,48,.6)"); g.addColorStop(1, dark ? "rgba(22,8,2,0)" : "rgba(214,130,48,0)");
      x.fillStyle = g; x.beginPath(); x.ellipse(px, py, r * 1.6, r * 0.7, rnd() * 3, 0, 7); x.fill();
    }
    plecTex = c; return c;
  }
  function plecPath(L) {
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-0.2 * L, -0.12 * L, -0.5 * L, -0.5 * L, -0.48 * L, -0.78 * L);
    ctx.bezierCurveTo(-0.44 * L, -1.06 * L, 0.44 * L, -1.06 * L, 0.48 * L, -0.78 * L);
    ctx.bezierCurveTo(0.5 * L, -0.5 * L, 0.2 * L, -0.12 * L, 0, 0); ctx.closePath();
  }
  function drawPlectrum(tip, ang, L, a) {
    setStage(); ctx.save(); ctx.globalAlpha = baseA * a;
    // soft cast shadow on the body below
    ctx.save(); ctx.translate(tip[0] + 6, tip[1] + 9); ctx.rotate(ang); plecPath(L); ctx.fillStyle = "rgba(4,6,10,.32)"; ctx.fill(); ctx.restore();
    ctx.translate(tip[0], tip[1]); ctx.rotate(ang); plecPath(L);
    ctx.save(); ctx.clip();
    const pat = ctx.createPattern(plecPattern(), "repeat"); ctx.fillStyle = pat; ctx.fillRect(-L, -1.2 * L, 2 * L, 1.3 * L);
    const gl = ctx.createLinearGradient(-0.5 * L, -L, 0.4 * L, -0.1 * L);
    gl.addColorStop(0, "rgba(255,240,220,.28)"); gl.addColorStop(0.35, "rgba(255,240,220,.04)"); gl.addColorStop(0.55, "rgba(255,255,255,.16)"); gl.addColorStop(0.62, "rgba(255,255,255,0)"); gl.addColorStop(1, "rgba(0,0,0,.25)");
    ctx.fillStyle = gl; ctx.fillRect(-L, -1.2 * L, 2 * L, 1.3 * L);
    const tipG = ctx.createRadialGradient(0, -0.04 * L, 0, 0, -0.04 * L, 0.22 * L);
    tipG.addColorStop(0, "rgba(255,214,160,.35)"); tipG.addColorStop(1, "rgba(255,214,160,0)");
    ctx.fillStyle = tipG; ctx.fillRect(-0.3 * L, -0.3 * L, 0.6 * L, 0.32 * L);
    ctx.restore();
    ctx.lineWidth = 1.1; ctx.strokeStyle = "rgba(20,8,2,.85)"; ctx.stroke();
    ctx.lineWidth = 0.6; ctx.strokeStyle = "rgba(255,220,180,.35)"; ctx.beginPath(); ctx.moveTo(-0.15 * L, -0.12 * L); ctx.bezierCurveTo(-0.38 * L, -0.4 * L, -0.46 * L, -0.6 * L, -0.45 * L, -0.78 * L); ctx.stroke();
    ctx.restore();
  }
  function pluckPull(t, notes) {
    if (pull.s >= 0 || mot.stillP || pickOn48) return;
    ["i", "m"].forEach(function (f) {
      const q = pluckPhase(f, t, notes, false);
      if (q.load > 0.05 && q.s >= 0) {
        const e = evFor(f, t, notes);
        if (e.next && e.next.tq && e.next.tq.k && e.next.tq.k !== "finger") return;
        pull.s = q.s; pull.p = q.load; pull.x0 = pick["x" + f] || 1060; pull.fret = e.next ? e.next.fret | 0 : 0;
      }
    });
  }
  function drawPluck(t, dt, notes, beat) {
    const s = G.pluck.scale * (isMale() ? 1.05 : 1);
    const still = mot.stillP;
    // thumb: anchored on the pickup edge for E, floating on the E string for A/D (on A for G); look 120 ms ahead
    let tgtS = 0;
    for (let k = 0; k < notes.length; k++) { if (notes[k].t <= t + 0.12) tgtS = notes[k].string; else break; }
    if (still) tgtS = OFF;
    // 3.9: thumb rests on the pickup edge while plucking B / E / A, floats anchored on the lowest string for D / G / C
    // 4.6: only the lowest string(s) (E, and B on 5/6-string) keep the thumb on the neck-pickup edge; A / D float the thumb
    // on the E string, G / C on the A string (moving anchor, as real fingerstyle players do)
    const low = tgtS <= OFF;
    dbg.tgtS = tgtS;
    const thumbS = tgtS >= OFF + 3 ? OFF + 1 : OFF;
    const thumbY = sp("thumbY").to(low ? G.pickTop - (G.syT[0] < BASE.syT[0] ? BASE.syT[0] - G.syT[0] : 0) : G.syT[clamp(thumbS, 0, NS - 1)] - 4, still ? 8 : 10, dt, 1);
    // 4.2 thumb anchor glide: the thumb lifts a hair off its anchor while it slides between strings, then settles
    const tGlide = still ? 0 : clamp(Math.abs(sp("thumbY").v) / 260, 0, 1);
    const fpj = isFenderPJ();
    const thumbX = sp("thumbX").to((fpj ? PJ_FENDER : PJ_HEEL) - (low ? 0 : 4), still ? 8 : 10, dt, 1) - 2.2 * tGlide;
    const act = mot.actP;
    const sway = Math.sin(2 * Math.PI * t / (beat * 2)) * 1.0 * act;
    const reachT = sp("ptilt").to(still ? 0 : (tgtS - (OFF + 1.5)) * 0.9, 6, dt, 0.9);   // 4.0: wrist tilts reaching for low B/E vs high G/C
    const rot = G.pluck.rot + reachT + sp("prot").to(0, 8, dt, 0.8) + Math.sin(2 * Math.PI * t / (beat * 4)) * 0.4 * act;
    const bob = sp("bob").to(0, 11, dt, 0.8);
    const sweep = sp("sweep").to(0, 14, dt, 0.8);
    let A = handA(s, rot, PK.thumb_pad[0], PK.thumb_pad[1], thumbX + sway * 0.4 + sweep, thumbY + bob + sway * 0.3 - 0.35 * sweep);
    // the I/M fingertips work the sweet spot between the P and J pickups
    const tipX = (ap(A, PK.i.slice(2, 4))[0] + ap(A, PK.m.slice(2, 4))[0]) / 2;
    const hxo = sp("pxo").to((fpj ? PL.sweet : PL.sweetHeel) - tipX, 10, dt, 0.95);
    A = A.slice(); A[4] += hxo;
    const tg = pluckTargets(t, notes, still);
    // 3.9 palm micro-recoil: each pull-through kicks the palm a hair toward the thumb and back on a soft spring
    let kickT = 0;
    if (!still) ["i", "m"].forEach(function (f) { const e = evFor(f, t, notes); if (e.last && e.dl < PL.thru + 0.06) kickT = Math.max(kickT, Math.sin(Math.PI * clamp(e.dl / (PL.thru + 0.06), 0, 1))); });
    const kick = sp("recoil").to(kickT, 38, dt, 0.7);
    A[4] += 1.2 * kick; A[5] -= 2.2 * kick;
    const af = {};
    // tip y follows the stroke tightly (stiff spring, no lag at the contact)
    const ty = {};
    ["i", "m"].forEach(function (f) { ty[f] = sp("py" + f).to(tg[f].y, still ? 10 : 150, dt, 1); });
    // 4.0 articulated curl: the distal segment flexes through the pull and springs back past straight on release
    const cu = {};
    ["i", "m"].forEach(function (f) { cu[f] = clamp(sp("cu" + f).to(tg[f].cu, still ? 12 : 46, dt, still ? 0.95 : 0.42), -0.4, 1.15); });
    function solveAf(A) {
      const err = {};
      ["i", "m"].forEach(function (f) {
        const K = PK[f].slice(0, 2), T = PK[f].slice(2, 4), u = unit(K, T);
        const base = ap(A, T)[1];
        const dirY = (A[1] * u[0] + A[3] * u[1]) * u[2];
        const raw = 1 + (ty[f] - base) / dirY, sh = reach(cu[f]);
        af[f] = clamp(raw / sh, 0.66, 1.24);
        err[f] = (raw - af[f] * sh) * dirY;
      });
      return err;
    }
    let err = solveAf(A);
    // out of reach: the whole hand shifts so the working finger still lands exactly on its string
    const ei = evFor("i", t, notes), em = evFor("m", t, notes);
    const work = Math.min(ei.dn, ei.dl) <= Math.min(em.dn, em.dl) ? "i" : "m";
    if (Math.abs(err[work]) > 0.2) { A[5] += err[work]; err = solveAf(A); }
    af.r = sp("ar").to(0.96 + 0.3 * (af.m - 1), 7, dt, 0.8);
    af.p = sp("ap").to(0.965 + 0.22 * (af.m - 1), 5, dt, 0.8);
    // 4.8 Pick mode: the hand closes into a pick grip (thumb pad pins the plectrum against the curled index side, the other
    // fingers fold loosely) and the whole hand carries the pick through alternate down / up strokes over the played string
    const pkM = clamp(sp("pickMix").to(pickOn48 ? 1 : 0, 8, dt, 1), 0, 1);
    dbg.pickMix = +pkM.toFixed(3);
    let plec = null;
    if (pkM > 0.004) {
      const L = 64, ang = 0.3, dir = [Math.sin(ang), -Math.cos(ang)];
      const py = pickStroke(t, notes, still);
      const tipT = [(fpj ? PL.sweet : PL.sweetHeel) + 30, py];
      const grip = [tipT[0] + dir[0] * L * 0.52, tipT[1] + dir[1] * L * 0.52];
      const tpNow = ap(A, PK.thumb_pad);
      A[4] += (grip[0] - tpNow[0]) * pkM; A[5] += (grip[1] - tpNow[1]) * pkM;
      const cl = (f, v) => { af[f] = af[f] + (v - af[f]) * pkM; };
      cl("i", 0.56); cl("m", 0.5); cl("r", 0.5); cl("p", 0.54);
      cu.i = cu.i + (1.12 - cu.i) * pkM; cu.m = cu.m + (1.05 - cu.m) * pkM;
      const tp = ap(A, PK.thumb_pad), tip = [tp[0] - dir[0] * L * 0.52, tp[1] - dir[1] * L * 0.52];
      plec = { tip: tip, ang: ang, L: L, a: ss(pkM * 1.4), tp: tp };
      pick.xi = pick.xm = tip[0];
      dbg.pickTip = tip.map((v) => +v.toFixed(1));
    }
    if (!window.XBassHandsGL && ph.pick_hand && ph.finger_hand) {
      // photoreal hands: the finger-style hand follows the I/M stroke, the pick hand follows the plectrum tip
      const tx = (ap(A, PK.i.slice(2, 4))[0] + ap(A, PK.m.slice(2, 4))[0]) / 2, tyy = (ty.i + ty.m) / 2;
      const kPick = pkM > 0.004 && plec ? ss(pkM) : 0;
      if (!plec) { pick.xi = tx; pick.xm = tx; }
      const F = PHC.finger_hand, P = PHC.pick_hand;
      const dip = (!still && t - lastOnset < 0.09) ? Math.sin(Math.min(1, (t - lastOnset) / 0.09) * Math.PI) * 5 : 0;
      /* 5.0.0 fingerstyle: thumb anchored on the P-pickup edge, forearm from the upper-right, I/M nearly vertical */
      if (kPick < 0.999) {
        const th = F.thumb || F.tip;
        phDraw(ph.finger_hand, th[0], th[1], thumbX, thumbY + dip * 0.2, phLifeSc("finger_hand"), (F.rot || 16) + reachT * 0.35, 1);
      }
      if (kPick > 0.003) {
        /* 5.0.0 pick: same upper-right entry, pick tip on the active string, slight rock on down/up strokes */
        const stroke = notes && notes.length ? pickStroke(t, notes, still) : tyy;
        const rock = clamp((stroke - tyy) * 0.35, -8, 8);
        const py = plec.tip[1];
        phDraw(ph.pick_hand, P.tip[0], P.tip[1], plec.tip[0] + 8, py, phLifeSc("pick_hand"), (P.rot || 10) + rock, kPick);
      }
      if (pull.s >= 0 && pull.p > 0.3 && pull.p <= PL.loadPx + 0.01) {
        ctx.save(); setStage(); ctx.beginPath(); ctx.rect(pull.x0 - 9, 0, 18, TH); ctx.clip();
        drawStrings(t, null, pull.s); ctx.restore();
      }
      return A;
    }
    if (window.XBassHandsGL) {
      dbg.pluckPose = { thumbX: thumbX, thumbY: thumbY, string: tgtS, still: still, pick: pkM, t: t };
      return A;
    }
    const wb = isMale() ? 1.1 : 1;
    const order = ["r", "p", "m", "i"];
    const shadow = { a: 0.5, dx: 10, dy: 16 };
    const FI = {};
    order.forEach(function (f) {
      const K = PK[f].slice(0, 2), T = PK[f].slice(2, 4);
      const u = unit(K, T);
      const flex = f === "i" || f === "m" ? sp("fl" + f).to(tg[f].fl, 60, dt, 0.9) : 0;
      const Af = mul(A, fingerA(K, u, af[f], -4 * flex, wb));
      const c = f === "i" || f === "m" ? cu[f] : 0.12 + 0.1 * mot.actP + 0.85 * pkM;
      const ch = chainMats(K, T, c);
      if (f === "i" || f === "m") { const sq = clamp(sp("sq" + f).to(tg[f].sq || 0, still ? 10 : 80, dt, 0.75), 0, 1.1); dbg["sq" + f] = +sq.toFixed(2); if (sq > 0.02) squashTip(ch, K, T, sq); }
      const tip = ap(Af, ap(ch[ch.length - 1].M, T));
      FI[f] = { K: K, T: T, Af: Af, c: c, ch: ch, tip: tip };
      if (f === "i" || f === "m") { pick["x" + f] = tip[0]; dbg["pk" + f] = tip.map((v) => +v.toFixed(1)); dbg["pt" + f] = +tg[f].y.toFixed(1); dbg["cu" + f] = +c.toFixed(2); }
    });
    // 4.0 dynamic contact shadows: tight and dark as each pad meets its string, soft and wide as it lifts away
    ["i", "m"].forEach(function (f) { const h = clamp(sp("ph" + f).to(tg[f].h, still ? 8 : 34, dt, 0.9), 0, 1); dbg["h" + f] = +h.toFixed(2); contactShadow(FI[f].tip, h, 1); });
    ["r", "p"].forEach(function (f) { contactShadow(FI[f].tip, 0.75, 0.55); });
    const tp = ap(A, PK.thumb_pad); dbg.thumbPad = tp.map((v) => +v.toFixed(1)); dbg.hxo = +hxo.toFixed(1); contactShadow([tp[0] - 4, tp[1] + 2], 0.06 + 0.4 * tGlide, 0.85);
    drawLayer("p_palm", A, 1, shadow);
    order.forEach(function (f) {
      const q = FI[f];
      drawBent("p_" + f, q.Af, q.ch, q.K, q.T, q.c, { a: 0.45, dx: 6 + 6 * (1 - af[f]), dy: 9 + 8 * (1 - af[f]) });
      if (look.rings && f === "m") drawRing(q.Af, q.K, q.T, 0.06);
      if (af[f] < 0.95 && (f === "i" || f === "m")) {
        const tip = q.tip;
        setStage();
        const gr = ctx.createRadialGradient(tip[0], tip[1], 2, tip[0], tip[1], 22);
        gr.addColorStop(0, "rgba(40,16,12," + (0.3 * (0.95 - af[f]) / 0.3).toFixed(3) + ")");
        gr.addColorStop(1, "rgba(40,16,12,0)");
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(tip[0], tip[1], 22, 0, 7); ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      }
    });
    if (plec) {
      drawPlectrum(plec.tip, plec.ang, plec.L, plec.a);
      // the thumb pad lies over the plectrum (redraw just the thumb tip region of the palm on top, soft edge)
      ctx.save(); setStage(); ctx.beginPath(); ctx.ellipse(plec.tp[0] + 4, plec.tp[1] - 6, 30, 26, 0.3, 0, 7); ctx.clip();
      ctx.globalAlpha = plec.a; drawLayer("p_palm", A, plec.a); ctx.restore(); ctx.globalAlpha = 1;
      const g = ctx.createRadialGradient(plec.tp[0], plec.tp[1] + 10, 2, plec.tp[0], plec.tp[1] + 10, 22);
      setStage(); g.addColorStop(0, "rgba(30,10,6," + (0.22 * plec.a).toFixed(3) + ")"); g.addColorStop(1, "rgba(30,10,6,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(plec.tp[0], plec.tp[1] + 10, 22, 0, 7); ctx.fill();
    }
    // the string passes over the loading fingertip: redraw it on top for a few px around the contact
    if (pull.s >= 0 && pull.p > 0.3 && pull.p <= PL.loadPx + 0.01) {
      ctx.save(); setStage(); ctx.beginPath(); ctx.rect(pull.x0 - 9, 0, 18, TH); ctx.clip();
      drawStrings(t, null, pull.s); ctx.restore();
    }
    return A;
  }
  /* 4.0 articulated finger: a bone chain along the finger axis (PIP -> DIP -> tip). Each band of the sprite past the
     joint is rotated + foreshortened about its own boundary, so the distal segment visibly curls instead of the whole
     finger sliding like a rigid stick. Bands overlap a hair and are drawn base -> tip, so no seams. */
  const BND = [0.46, 0.55, 0.63, 0.7, 0.77, 0.84, 0.91];
  /* 4.2 pad compression: the fleshy fingertip flattens against the string - the tip bands shorten along the finger and
     spread across it about the very tip (sprite space), graded over the last two bands so there is no step. */
  function squashTip(ch, K, T, k) {
    const u = unit(K, T), d = [u[0], u[1]], n = [-u[1], u[0]];
    const P = [K[0] + (T[0] - K[0]) * 0.985, K[1] + (T[1] - K[1]) * 0.985];
    [[ch.length - 1, 1], [ch.length - 2, 0.5]].forEach(function (q) {
      const a = 1 - 0.06 * k * q[1], b = 1 + 0.055 * k * q[1];
      const S00 = a * d[0] * d[0] + b * n[0] * n[0], S01 = a * d[0] * d[1] + b * n[0] * n[1], S11 = a * d[1] * d[1] + b * n[1] * n[1];
      const Sm = [S00, S01, S01, S11, P[0] - (S00 * P[0] + S01 * P[1]), P[1] - (S01 * P[0] + S11 * P[1])];
      ch[q[0]] = { s: ch[q[0]].s, M: mul(ch[q[0]].M, Sm) };
    });
  }
  function reach(c) { return c >= 0 ? 1 - 0.085 * c : 1 - 0.03 * c; }
  function chainMats(K, T, c) {
    const u = unit(K, T), L = u[2], d = [u[0], u[1]];
    const out = [{ s: -2, M: [1, 0, 0, 1, 0, 0] }];
    let M = [1, 0, 0, 1, 0, 0];
    for (let k = 0; k < BND.length; k++) {
      const s = BND[k], B = [K[0] + d[0] * L * s, K[1] + d[1] * L * s];
      const comp = (s < 0.6 ? 0.07 : 0.2) * c, ph = (s < 0.6 ? 0.5 : 1.0) * c * Math.PI / 180;
      const S00 = 1 - comp * d[0] * d[0], S01 = -comp * d[0] * d[1], S11 = 1 - comp * d[1] * d[1];
      const cs = Math.cos(ph), sn = Math.sin(ph);
      const a = cs * S00 - sn * S01, b = sn * S00 + cs * S01, cc = cs * S01 - sn * S11, dd = sn * S01 + cs * S11;
      M = mul(M, [a, b, cc, dd, B[0] - (a * B[0] + cc * B[1]), B[1] - (b * B[0] + dd * B[1])]);
      out.push({ s: s, M: M.slice() });
    }
    return out;
  }
  const bcv = {};
  function shadedPluck(name, c) {
    const m = M[name], im = tinted[name] || imgs[name];
    if (Math.abs(c) < 0.06) return im;
    let cv2 = bcv[name]; if (!cv2) cv2 = bcv[name] = document.createElement("canvas");
    if (cv2.width !== im.width || cv2.height !== im.height) { cv2.width = im.width; cv2.height = im.height; }
    const x = cv2.getContext("2d");
    x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, cv2.width, cv2.height); x.drawImage(im, 0, 0);
    const kx = cv2.width / m.w, ky = cv2.height / m.h, kk = PK[name.slice(2)];
    const K = [(kk[0] - m.x) * kx, (kk[1] - m.y) * ky], T = [(kk[2] - m.x) * kx, (kk[3] - m.y) * ky];
    const b = clamp(c, 0, 1), hx = clamp(-c, 0, 1);
    x.globalCompositeOperation = "source-atop";
    const g = x.createLinearGradient(K[0], K[1], K[0] + (T[0] - K[0]) * 1.08, K[1] + (T[1] - K[1]) * 1.08);
    const d = (a) => "rgba(34,12,8," + a.toFixed(3) + ")", l = (a) => "rgba(255,238,224," + a.toFixed(3) + ")";
    g.addColorStop(0, d(0)); g.addColorStop(0.5, d(0.1 * b)); g.addColorStop(0.56, l(0.1 * b)); g.addColorStop(0.62, d(0.05 * b));
    g.addColorStop(0.69, d(0.26 * b)); g.addColorStop(0.73, l(0.16 * b + 0.06 * hx)); g.addColorStop(0.8, d(0.1 * b));
    g.addColorStop(1, d(0.22 * b));
    x.fillStyle = g; x.fillRect(0, 0, cv2.width, cv2.height);
    return cv2;
  }
  function drawBent(name, Af, ch, K, T, c, sh) {
    const m = M[name], im = shadedPluck(name, c);
    if (!im || !m) return;
    if (sh) {
      const s = imgs[name + "_sh"];
      if (s) { ctx.globalAlpha = baseA * sh.a; setT(mul(Af, ch[3].M), sh.dx, sh.dy); ctx.drawImage(s, m.x - m.shpad, m.y - m.shpad, m.w + 2 * m.shpad, m.h + 2 * m.shpad); }
    }
    ctx.globalAlpha = baseA;
    if (Math.abs(c) < 0.02) { setT(Af); ctx.drawImage(im, m.x, m.y, m.w, m.h); return; }
    const u = unit(K, T), L = u[2], d = [u[0], u[1]], n = [-u[1], u[0]];
    for (let k = 0; k < ch.length; k++) {
      const s0 = k === 0 ? -1.5 : ch[k].s - 0.012, s1 = k + 1 < ch.length ? ch[k + 1].s : 1.8;
      const P = (s, w) => [K[0] + d[0] * L * s + n[0] * w, K[1] + d[1] * L * s + n[1] * w];
      const a = P(s0, -260), b = P(s1, -260), cc = P(s1, 260), dd = P(s0, 260);
      ctx.save(); setT(mul(Af, ch[k].M));
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(cc[0], cc[1]); ctx.lineTo(dd[0], dd[1]); ctx.closePath(); ctx.clip();
      ctx.drawImage(im, m.x, m.y, m.w, m.h);
      ctx.restore();
    }
  }
  function contactShadow(p, h, k) {
    setStage();
    const ox = p[0] + 2 + 9 * h, oy = p[1] + 3 + 13 * h, r = 6 + 16 * h, a = (0.5 - 0.3 * h) * k * baseA;
    const g = ctx.createRadialGradient(ox, oy, 0.5, ox, oy, r * 1.25);
    g.addColorStop(0, "rgba(4,3,6," + a.toFixed(3) + ")"); g.addColorStop(0.5, "rgba(4,3,6," + (a * 0.45).toFixed(3) + ")"); g.addColorStop(1, "rgba(4,3,6,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ox, oy, r * 1.25, r, 0.55, 0, 7); ctx.fill();
  }
  /* 3.7 accessories: polished metal rings and a fine bracelet, drawn in hand space so they move with the rig */
  function drawRing(Af, K, T, u) {
    const p = ap(Af, [K[0] + (T[0] - K[0]) * u, K[1] + (T[1] - K[1]) * u]);
    const q = ap(Af, [K[0] + (T[0] - K[0]) * (u + 0.05), K[1] + (T[1] - K[1]) * (u + 0.05)]);
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
    const wd = Math.hypot(Af[0], Af[1]) * 60;   // 4.9: a touch wider than the finger so the band wraps it instead of cutting across
    setStage(); ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(ang);
    const gold = look.metal === "gold";
    const g = ctx.createLinearGradient(-wd / 2, 0, wd / 2, 0);
    if (gold) { g.addColorStop(0, "#7a5a1e"); g.addColorStop(0.45, "#f7e3a1"); g.addColorStop(0.6, "#d3a64a"); g.addColorStop(1, "#6b4e18"); }
    else { g.addColorStop(0, "#6c727c"); g.addColorStop(0.45, "#fbfcfd"); g.addColorStop(0.6, "#c4c9d1"); g.addColorStop(1, "#5d636c"); }
    // 4.6: a real band wrapping the finger - constant-width metal strip that bows around the finger's curve (no flat washer),
    // a thin occlusion line where it meets the skin, and a long specular streak along the polished crown
    const hw = wd / 2, th = Math.max(3.2, wd * 0.15), bow = wd * 0.16;
    const band = (o) => { ctx.beginPath(); ctx.moveTo(-hw, -th / 2 + o); ctx.quadraticCurveTo(0, -th / 2 + bow + o, hw, -th / 2 + o);
      ctx.quadraticCurveTo(hw + th * 0.35, o, hw, th / 2 + o); ctx.quadraticCurveTo(0, th / 2 + bow + o, -hw, th / 2 + o);
      ctx.quadraticCurveTo(-hw - th * 0.35, o, -hw, -th / 2 + o); ctx.closePath(); };
    ctx.globalAlpha = baseA * 0.3; ctx.fillStyle = "#1a0c08"; band(1.4); ctx.fill();
    ctx.globalAlpha = baseA; ctx.fillStyle = g; band(0); ctx.fill();
    ctx.globalAlpha = baseA * 0.55; ctx.strokeStyle = "rgba(20,12,10,.8)"; ctx.lineWidth = 0.5; band(0); ctx.stroke();
    ctx.globalAlpha = baseA * 0.75; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = Math.max(0.6, th * 0.22); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-hw * 0.55, -th * 0.12 + bow * 0.7); ctx.quadraticCurveTo(-hw * 0.1, -th * 0.12 + bow * 1.02, hw * 0.2, -th * 0.12 + bow * 0.95); ctx.stroke();
    ctx.restore(); ctx.globalAlpha = baseA;
  }
  /* full dorsal hand (fingers flat, forearm visible) for the Tattoo Studio table: tinted skin, nails, ink, jewellery */
  function handArt(which, k) {
    if (!ready) return null;
    const pl = which === "pluck";
    // 4.0 studio hands: longer natural fingers, full forearm down to the table edge, large forearm tattoo
    const box = [200, -340, 750, 905];
    const c = document.createElement("canvas"); k = k || 0.5;
    c.width = Math.ceil((box[2] - box[0]) * k); c.height = Math.ceil((box[3] - box[1]) * k);
    const x = c.getContext("2d");
    const I = [k, 0, 0, k, -box[0] * k, -box[1] * k];
    const FST = { i: 1.03, m: 1.03, r: 1.03, p: 1.04 };
    const FA = {};
    ["i", "m", "r", "p"].forEach((f) => { const K = PK[f].slice(0, 2), T = PK[f].slice(2, 4); FA[f] = mul(I, fingerA(K, unit(K, T), FST[f], 0, 1)); });
    const names = ["p_palm", "p_p", "p_r", "p_m", "p_i"];
    studioInk = true;
    try {
      names.forEach((n) => {
        const m = M[n]; let im = null;
        inkAs = pl ? "pluck" : "fret"; try { im = tintHand(n); } finally { inkAs = null; }
        im = im || tinted[n] || imgs[n];
        if (!m || !im) return;
        const A = n === "p_palm" ? I : FA[n.slice(2)];
        x.setTransform(A[0], A[1], A[2], A[3], A[4], A[5]);
        x.drawImage(im, m.x, m.y, m.w, m.h);
      });
    } finally { studioInk = false; }
    x.setTransform(1, 0, 0, 1, 0, 0);
    sealSeams(x, c.width, c.height);
    // forearm: extend the wrist cross-section up to the canvas edge (slight taper toward the elbow), then sculpt it
    const y0 = Math.round(-box[1] * k), row = x.getImageData(0, y0 + 3, c.width, 1).data;
    let xl = -1, xr = -1;
    for (let i = 0; i < c.width; i++) if (row[i * 4 + 3] > 200) { if (xl < 0) xl = i; xr = i; }
    if (xl >= 0) {
      const cx = (xl + xr) / 2, hw = (xr - xl) / 2;
      const st = document.createElement("canvas"); st.width = c.width; st.height = 6;
      const sx = st.getContext("2d"); sx.drawImage(c, 0, y0 + 14, c.width, 6, 0, 0, c.width, 6);
      const arm = document.createElement("canvas"); arm.width = c.width; arm.height = y0 + 16;
      const ax = arm.getContext("2d");
      for (let yy = 0; yy < y0 + 16; yy += 2) {
        const d = clamp((y0 + 15 - yy) / y0, 0, 1), s = 1 + 0.1 * d * d;
        ax.drawImage(st, 0, 2, c.width, 2, cx - cx * s, yy, c.width * s, 2.6);
      }
      ax.filter = "blur(" + (0.9).toFixed(1) + "px)"; ax.globalCompositeOperation = "copy"; ax.drawImage(arm, 0, 0); ax.filter = "none";
      ax.globalCompositeOperation = "source-atop";
      const g = ax.createLinearGradient(cx - hw * 1.1, 0, cx + hw * 1.1, 0);
      g.addColorStop(0, "rgba(40,18,12,.5)"); g.addColorStop(0.16, "rgba(40,18,12,.12)"); g.addColorStop(0.42, "rgba(255,240,228,.10)");
      g.addColorStop(0.58, "rgba(255,240,228,.06)"); g.addColorStop(0.84, "rgba(40,18,12,.14)"); g.addColorStop(1, "rgba(40,18,12,.55)");
      ax.fillStyle = g; ax.fillRect(0, 0, arm.width, arm.height);
      // soft pore texture so the extension reads as skin, not a smear
      for (let i = 0; i < 900; i++) { ax.fillStyle = "rgba(60,30,20," + (0.03 + Math.random() * 0.04).toFixed(3) + ")"; ax.fillRect(cx - hw + Math.random() * hw * 2, Math.random() * y0, 1, 1); }
      // fade the extension into the original wrist so there is no seam
      ax.globalCompositeOperation = "destination-out";
      const fg = ax.createLinearGradient(0, y0 + 4, 0, y0 + 15); fg.addColorStop(0, "rgba(0,0,0,0)"); fg.addColorStop(1, "rgba(0,0,0,1)");
      ax.fillStyle = fg; ax.fillRect(0, y0 + 4, arm.width, 13);
      x.drawImage(arm, 0, 0);
      // large forearm tattoo, upright for the viewer of the studio table
      const TT = window.XBassTat37, tat = Object.assign({}, TT ? TT.DEF : {}, look.tat || {});
      if (look.tats && TT && (tat.spots || []).indexOf("wrist") >= 0 && (tat.hand === "both" || tat.hand === which)) {
        const T2 = document.createElement("canvas"); T2.width = c.width; T2.height = c.height;
        const tx = T2.getContext("2d"); tx.fillStyle = tx.strokeStyle = "rgba(22,30,40,.9)";
        tx.translate(cx, y0 * 0.72); tx.rotate(Math.PI);
        TT.mode = tat.ink === "color" ? "color" : "bw";
        try { TT.motif(tx, TT.sty ? TT.sty(tat, which, true) : (tat.styleArm || tat.style), Math.min(hw * 0.86, y0 * 0.25)); } finally { TT.mode = "bw"; }
        tx.setTransform(1, 0, 0, 1, 0, 0);
        settleInk(c, T2, k * 2, tat.ink === "color");
      }
    }
    const saveCtx = ctx, saveFit = fit, saveBA = baseA;
    ctx = x; fit = { s: 1, ox: 0, oy: 0 }; baseA = 1;
    try {
      if (look.rings) {
        if (pl) drawRingAt(x, FA.m, PK.m.slice(0, 2), PK.m.slice(2, 4), 0.06);
        else { drawRingAt(x, FA.r, PK.r.slice(0, 2), PK.r.slice(2, 4), 0.06); drawRingAt(x, FA.i, PK.i.slice(0, 2), PK.i.slice(2, 4), 0.06); }
      }
      if (look.bracelet) { const w = TSPOT.p_palm.wrist; braceletAt(x, I, [w[0] - 108, w[1] + 28], [w[0] + 108, w[1] + 28], true); }
    } finally { ctx = saveCtx; fit = saveFit; baseA = saveBA; }
    if (!pl) { const c2 = document.createElement("canvas"); c2.width = c.width; c2.height = c.height; const y = c2.getContext("2d"); y.translate(c.width, 0); y.scale(-1, 1); y.drawImage(c, 0, 0); return c2; }
    return c;
  }
  /* 3.8: the palm and finger layers each fade out at the knuckles, so where they overlap the combined alpha dips and the
     steel table / shadow showed through as a thin line. Close any vertical alpha gap that has solid skin above AND below. */
  function sealSeams(x, w, h) {
    const id = x.getImageData(0, 0, w, h), d = id.data, R = Math.max(10, Math.round(h * 0.08)), E = 2, SOL = 250;
    const mk = x.createImageData(w, h), md = mk.data, so = x.createImageData(w, h), sd = so.data;
    const up = new Uint8Array(h), dn = new Uint8Array(h), band = new Uint8Array(h);
    let any = false;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= SOL) { sd[i] = d[i]; sd[i + 1] = d[i + 1]; sd[i + 2] = d[i + 2]; sd[i + 3] = 255; }
    for (let cx = 0; cx < w; cx++) {
      let bi = -1;
      for (let y = 0; y < h; y++) { if (d[(y * w + cx) * 4 + 3] >= SOL) bi = y; up[y] = bi >= 0 && y - bi <= R ? 1 : 0; }
      bi = -1;
      for (let y = h - 1; y >= 0; y--) { if (d[(y * w + cx) * 4 + 3] >= SOL) bi = y; dn[y] = bi >= 0 && bi - y <= R ? 1 : 0; }
      band.fill(0);
      for (let y = 0; y < h; y++) if (d[(y * w + cx) * 4 + 3] < SOL && up[y] && dn[y]) { for (let k = Math.max(0, y - E); k <= Math.min(h - 1, y + E); k++) band[k] = 1; }
      for (let y = 0; y < h; y++) if (band[y]) { md[(y * w + cx) * 4 + 3] = 255; any = true; }
    }
    if (!any) return;
    // replace the knuckle band with skin pulled in from the solid pixels just above and below it (nearest wins)
    const sc = document.createElement("canvas"); sc.width = w; sc.height = h; sc.getContext("2d").putImageData(so, 0, 0);
    const u = document.createElement("canvas"); u.width = w; u.height = h;
    const ux = u.getContext("2d");
    for (let k = R + E; k >= 1; k--) { ux.drawImage(sc, 0, -k); ux.drawImage(sc, 0, k); }
    ux.drawImage(sc, 0, 0);
    const v = document.createElement("canvas"); v.width = w; v.height = h;
    const vx = v.getContext("2d"); vx.filter = "blur(" + Math.max(0.8, R * 0.1).toFixed(1) + "px)"; vx.drawImage(u, 0, 0); vx.filter = "none";
    const mc = document.createElement("canvas"); mc.width = w; mc.height = h; mc.getContext("2d").putImageData(mk, 0, 0);
    const m2 = document.createElement("canvas"); m2.width = w; m2.height = h;
    const m2x = m2.getContext("2d"); m2x.filter = "blur(1px)"; m2x.drawImage(mc, 0, 0);
    vx.globalCompositeOperation = "destination-in"; vx.drawImage(m2, 0, 0);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(v, 0, 0); x.restore();
  }
  function drawRingAt(x, I, K, T, u) {
    x.save(); x.setTransform(I[0], I[1], I[2], I[3], I[4], I[5]);
    const p = [K[0] + (T[0] - K[0]) * u, K[1] + (T[1] - K[1]) * u], ang = Math.atan2(T[1] - K[1], T[0] - K[0]) + Math.PI / 2;
    const wd = 78; x.translate(p[0], p[1]); x.rotate(ang);
    const gold = look.metal === "gold", g = x.createLinearGradient(-wd / 2, 0, wd / 2, 0);
    if (gold) { g.addColorStop(0, "#7a5a1e"); g.addColorStop(0.45, "#f7e3a1"); g.addColorStop(0.6, "#d3a64a"); g.addColorStop(1, "#6b4e18"); }
    else { g.addColorStop(0, "#6c727c"); g.addColorStop(0.45, "#fbfcfd"); g.addColorStop(0.6, "#c4c9d1"); g.addColorStop(1, "#5d636c"); }
    x.globalAlpha = 0.35; x.fillStyle = "#000"; x.beginPath(); x.ellipse(2, 4, wd / 2, 9, 0, 0, 7); x.fill();
    x.globalAlpha = 1; x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, wd / 2, 8.5, 0, 0, 7); x.fill();
    x.fillStyle = "rgba(255,255,255,.85)"; x.beginPath(); x.ellipse(-wd * 0.12, -2, wd * 0.14, 2, 0, 0, 7); x.fill();
    x.restore();
  }
  function braceletAt(x, I, a, b, flip) {
    x.save(); x.setTransform(I[0], I[1], I[2], I[3], I[4], I[5]);
    const gold = look.metal === "gold", n = 26, dx = (b[0] - a[0]) / n, dy = (b[1] - a[1]) / n;
    for (let k = 0; k <= n; k++) {
      const sag = Math.sin(Math.PI * k / n) * 14 * (flip ? -1 : 1), px = a[0] + dx * k, py = a[1] + dy * k + sag;
      x.globalAlpha = 0.3; x.fillStyle = "#000"; x.beginPath(); x.arc(px + 3, py + 5, 6, 0, 7); x.fill(); x.globalAlpha = 1;
      const g = x.createRadialGradient(px - 2, py - 2, 0.5, px, py, 7);
      if (gold) { g.addColorStop(0, "#fff4c8"); g.addColorStop(0.5, "#d9ad52"); g.addColorStop(1, "#6e5019"); }
      else { g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, "#b9bec7"); g.addColorStop(1, "#4f555e"); }
      x.fillStyle = g; x.beginPath(); x.ellipse(px, py, 7, 5, k % 2 ? 0.6 : -0.6, 0, 7); x.fill();
    }
    x.restore();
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
    if (!window.XBassHandsGL && ph.slap_hand && ph.finger_hand) {
      const S1 = PHC.slap_hand, F1 = PHC.finger_hand;
      /* 5.0.0 slap: forearm from the upper-right, thumb parallel to the strings over the neck edge */
      if (popMix < 0.98) phDraw(ph.slap_hand, S1.tip[0], S1.tip[1], xNeck - 8, sy + off + 8, phLifeSc("slap_hand"), (S1.rot || -22) + 6 * strike, mix * (1 - popMix));
      if (popMix > 0.02) phDraw(ph.finger_hand, F1.tip[0], F1.tip[1], xNeck - 6, y, phLifeSc("finger_hand"), F1.rot || 14, mix * popMix);
      if (pull.p > 0.5 && mix > 0.5) { ctx.save(); setStage(); ctx.beginPath(); ctx.rect(xNeck - 90, 0, 150, TH); ctx.clip(); drawStrings(t, null, pull.s); ctx.restore(); }
      return;
    }
    if (window.XBassHandsGL) return;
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
  // 4.6 joint positions along K->T on each fretting-finger photo: [PIP, DIP] (pinky shows from just under its PIP)
  const FJ = { 1: [0.32, 0.69], 2: [0.35, 0.72], 3: [0.34, 0.72], 4: [0.17, 0.58] };
  function drawFingerShaded(name, A, bendK, pressK, sh) {
    const m = M[name], im = tinted[name] || imgs[name];
    if (!im || !m) return;
    if (sh) {
      const s = imgs[name + "_sh"];
      // 4.6: a finger's cast shadow only lands on the neck (wood + strings) - never floating over the palm / finger roots below it
      if (s) {
        ctx.save(); setStage();
        if (G.boardBotB != null) { ctx.beginPath(); ctx.rect(-4000, -4000, 12000, 4000 + BOT + G.boardBotB); ctx.clip(); }
        ctx.globalAlpha = baseA * sh.a; setT(A, sh.dx, sh.dy); ctx.drawImage(s, m.x - m.shpad, m.y - m.shpad, m.w + 2 * m.shpad, m.h + 2 * m.shpad);
        ctx.restore();
      }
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
      // 4.6: creases sit on each finger's real PIP / DIP joints (measured on the macro finger photos): the bent joint
      // folds into a dark wrinkle on the palm side of the knuckle with a soft catch-light on the knuckle's crown
      const J = FJ[name.slice(2)] || FJ[1], P0 = J[0], D0 = J[1];
      g.addColorStop(0, d(0.06 * b)); g.addColorStop(Math.max(0.02, P0 - 0.13), d(0.02 * b));
      g.addColorStop(P0 - 0.04, l(0.06 * b)); g.addColorStop(P0 - 0.012, d(0.17 * b)); g.addColorStop(P0 + 0.004, d(0.05 * b));
      g.addColorStop(P0 + 0.016, d(0.13 * b)); g.addColorStop(P0 + 0.05, l(0.13 * b)); g.addColorStop(P0 + 0.11, d(0.01 * b));
      g.addColorStop(D0 - 0.03, l(0.05 * b)); g.addColorStop(D0, d(0.14 * b)); g.addColorStop(D0 + 0.035, l(0.09 * b)); g.addColorStop(Math.min(0.9, D0 + 0.1), d(0));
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
    const vis = 2 + 7 * peek;                             // how far the tip rises above the edge (stage px)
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
  /* 4.1 palm cradle: between the finger bases the fleshy palm (under the index -> pinky knuckles) presses up against the
     neck's lower edge. Skin sampled from the player's own tinted hand, a contact crease where wood meets skin, the
     neck's cast shadow on the palm and a warm subsurface rim. Grip tightness pushes the flesh up a hair. */
  let cradleSkin = null, cradleKey = "";
  function skinOf() {
    const im = tinted.f_palm, m = M.f_palm; if (!im || !m) return [205, 150, 125];
    const key = (look.skin | 0) + "|" + isMale(); if (cradleSkin && cradleKey === key) return cradleSkin;
    try {
      const c = document.createElement("canvas"); c.width = c.height = 8; const y = c.getContext("2d");
      y.drawImage(im, im.width * 0.35, im.height * 0.25, im.width * 0.3, im.height * 0.12, 0, 0, 8, 8);
      const d = y.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      cradleSkin = n ? [r / n, g / n, b / n] : [205, 150, 125]; cradleKey = key;
    } catch (e) { cradleSkin = [205, 150, 125]; }
    return cradleSkin;
  }
  /* 4.2 palm cradle: a pre-baked hyper-macro palm asset (img33/f_cradle.webp - knuckle pads, interdigital webs, palmar
     digital + transverse creases, dermal ridges and pores, lit from the stage key) pressed up against the neck's lower
     edge. Tinted per skin tone (palms run lighter on deep skin), warped so each knuckle pad sits exactly under its own
     finger base, then the wood contact crease + ambient occlusion where flesh meets the neck. */
  let cradleTint = null, crKey = "";
  function cradleArt() {
    const im = imgs.f_cradle; if (!im) return null;
    const key = (look.skin | 0) + "|" + isMale(); if (cradleTint && crKey === key) return cradleTint;
    try {
      const P = pixels(im), d = P.d.data, si = clamp(look.skin | 0, 0, 4), sk0 = SKIN[si];
      const pk = si >= 3 ? (si === 3 ? 0.3 : 0.42) : 0;          // palms keep less melanin than the back of the hand
      const sk = (isMale() ? [sk0[0] * 0.97, sk0[1] * 0.9, sk0[2] * 0.86] : sk0).map((v) => v + (1 - v) * pk);
      for (let i = 0; i < d.length; i += 4) { d[i] = clamp(d[i] * sk[0], 0, 255); d[i + 1] = clamp(d[i + 1] * sk[1], 0, 255); d[i + 2] = clamp(d[i + 2] * sk[2], 0, 255); }
      P.x.putImageData(P.d, 0, 0); cradleTint = P.c; crKey = key;
    } catch (e) { cradleTint = im; crKey = key; }
    return cradleTint;
  }
  const CR_U = [0, 0.13, 0.4, 0.66, 0.89, 1];                   // 4.3: pad columns of the AI macro palm photo (pinky -> index)
  function drawCradle(A, grip, still) {
    const edge = BOT + G.boardBotB;
    const kp = [4, 3, 2, 1].map((f) => ap(A, FK[f].slice(0, 2)));
    const x0 = kp[0][0] - 16, x1 = kp[3][0] + 22, ky = (kp[0][1] + kp[3][1]) / 2;
    if (ky - edge < 6) return;
    const art = cradleArt(); if (!art) return;
    const up = 1.6 + 2.2 * grip;                                // the flesh pushes up against the wood with grip
    const top = edge - up, wd = x1 - x0;
    const hh = Math.max(BOT + BH + 74 - top, wd / 2.5);   // 4.8: runs past the panel edge so the zoomed view never shows its end
    const xs = [x0, kp[0][0], kp[1][0], kp[2][0], kp[3][0], x1];
    for (let i = 1; i < 5; i++) xs[i] = clamp(xs[i], xs[i - 1] + 4, x1 - 4 * (5 - i));
    const aw = art.width, ah = art.height;
    setStage();
    // soft contact shadow the palm throws on the dark backdrop / body under the neck
    ctx.globalAlpha = baseA * 0.35; ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.ellipse((x0 + x1) / 2 + 6, top + hh * 0.55, wd * 0.56, hh * 0.6, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = baseA;
    // 4.8: the palm pad is a rounded fleshy mound (no boxy sides): clip with wide rounded top corners
    ctx.save(); { const r = Math.min(wd * 0.3, 40), yb = top + hh + 2; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x0, top + r); ctx.quadraticCurveTo(x0, top, x0 + r, top); ctx.lineTo(x1 - r, top); ctx.quadraticCurveTo(x1, top, x1, top + r); ctx.lineTo(x1, yb); ctx.closePath(); ctx.clip(); }
    for (let i = 0; i < 5; i++) {
      const sx = CR_U[i] * aw, sw = (CR_U[i + 1] - CR_U[i]) * aw, dx = xs[i], dw = xs[i + 1] - xs[i];
      ctx.drawImage(art, sx, 0, sw, ah, dx - (i ? 0.4 : 0), top, dw + (i < 4 ? 0.8 : 0), hh);
    }
    // side shading so the mound turns away from the light instead of ending in a cut
    { const sg = ctx.createLinearGradient(x0, 0, x1, 0); sg.addColorStop(0, "rgba(20,8,6,.55)"); sg.addColorStop(0.16, "rgba(20,8,6,0)"); sg.addColorStop(0.84, "rgba(20,8,6,0)"); sg.addColorStop(1, "rgba(20,8,6,.55)"); ctx.fillStyle = sg; ctx.fillRect(x0, top, wd, hh); }
    ctx.restore();
    // the neck's cast shadow lying across the top of the palm, tighter with grip
    const sh = ctx.createLinearGradient(0, top, 0, top + 9);
    sh.addColorStop(0, "rgba(14,6,6," + (0.3 + 0.1 * grip).toFixed(2) + ")"); sh.addColorStop(1, "rgba(14,6,6,0)");
    ctx.save(); ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, top, wd * 0.46, 9, 0, 0, 7); ctx.clip();
    ctx.fillStyle = sh; ctx.fillRect(x0, top, wd, 9); ctx.restore();
    // contact crease on the wood: soft occlusion just above the edge where flesh meets the neck + a warm skin rim
    const oc = ctx.createLinearGradient(0, top - 6, 0, top + 1);
    oc.addColorStop(0, "rgba(0,0,0,0)"); oc.addColorStop(1, "rgba(0,0,0," + (still ? 0.3 : 0.42).toFixed(2) + ")");
    ctx.fillStyle = oc; ctx.fillRect(x0 + 10, top - 6, wd - 20, 7);
    ctx.strokeStyle = "rgba(255,222,200,.22)"; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(x0 + 14, top + 1.3); ctx.lineTo(x1 - 14, top + 1.3); ctx.stroke();
    dbg.cradle = [Math.round(x0), Math.round(x1), +top.toFixed(1)];
  }
  let zoomHX = 0, zoomSY = 0;
  /* 4.8 one-piece fretting hand: between every two neighbouring finger roots the back-of-hand skin continues up as an
     interdigital web (sampled from the player's own tinted hand), so the fingers grow out of one continuous hand instead of
     reading as separate strips. A soft valley shadow sits in each web and a faint highlight on each knuckle crown. */
  let webSkin = null, webKey = "";
  function fingerSkin() {
    const im = tinted.f_2 || imgs.f_2; if (!im) return skinOf();
    const key = (look.skin | 0) + "|" + isMale() + "|" + im.width; if (webSkin && webKey === key) return webSkin;
    try {
      const c = document.createElement("canvas"); c.width = c.height = 8; const y = c.getContext("2d");
      y.drawImage(im, im.width * 0.4, im.height * 0.62, im.width * 0.2, im.height * 0.14, 0, 0, 8, 8);
      const d = y.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      webSkin = n ? [r / n, g / n, b / n] : skinOf(); webKey = key;
    } catch (e) { webSkin = skinOf(); }
    return webSkin;
  }
  function drawWebs(info) {
    const sk = fingerSkin(), rgb = (k, a) => "rgba(" + sk.map((v) => Math.round(clamp(v * k, 0, 255))).join(",") + "," + a.toFixed(3) + ")";
    const L = (P, Q, u) => [P[0] + (Q[0] - P[0]) * u, P[1] + (Q[1] - P[1]) * u];
    const pts = info.map((q) => { const K = ap(q.A, FK[q.f].slice(0, 2)), T = ap(q.A, FK[q.f].slice(2, 4)); return { K: K, T: T }; });
    setStage();
    for (let k = 0; k < 3; k++) {
      const a = pts[k], b = pts[k + 1];
      const ua = k === 2 ? 0.2 : 0.17, ub = k === 2 ? 0.26 : 0.19;
      const Pa = L(a.K, a.T, ua), Pb = L(b.K, b.T, ub), Ka = L(a.K, a.T, -0.12), Kb = L(b.K, b.T, -0.12);
      const mK = [(Ka[0] + Kb[0]) / 2, (Ka[1] + Kb[1]) / 2], mP = [(Pa[0] + Pb[0]) / 2, (Pa[1] + Pb[1]) / 2];
      const Wv = L(mP, mK, 0.45);
      // skin, opaque at the knuckle line, thinning out toward the web's free edge (no flat block)
      const g = ctx.createLinearGradient(mK[0], mK[1], Wv[0], Wv[1]);
      g.addColorStop(0, rgb(0.97, 1)); g.addColorStop(0.7, rgb(0.92, 0.96)); g.addColorStop(1, rgb(0.8, 0.0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(Ka[0], Ka[1]); ctx.lineTo(Pa[0], Pa[1]); ctx.quadraticCurveTo(Wv[0], Wv[1], Pb[0], Pb[1]); ctx.lineTo(Kb[0], Kb[1]); ctx.closePath(); ctx.fill();
      const vg = ctx.createRadialGradient(Wv[0], Wv[1], 0.5, Wv[0], Wv[1], 9);
      vg.addColorStop(0, "rgba(70,26,16,.26)"); vg.addColorStop(1, "rgba(70,26,16,0)");
      ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(Wv[0], Wv[1], 9, 0, 7); ctx.fill();
    }
  }
  function drawFret(t, dt, shapeNow, shapeAhead, onsetT, notes) {
    const s = G.fret.scale * (isMale() ? 1.05 : 1);
    const still = mot.stillF;
    const wb = isMale() ? 1.1 : 1;
    const pressNow = still ? -1 : shapeNow.press;
    let xs = fretPlan(shapeAhead, shapeAhead.press);
    let glideK = 1;
    // technique context for the fretting hand
    let cur = null, nxt = null, mate = null;
    for (let k = 0; k < (notes || []).length; k++) { if (notes[k].t <= t + 0.035) cur = notes[k]; else { nxt = notes[k]; break; } }
    if (cur && cur.tq && cur.tq.strum) {
      for (let k = 0; k < notes.length; k++) { const n = notes[k]; if (n !== cur && n.string !== cur.string && Math.abs(n.t - cur.t) < 0.045) mate = n; }
    }
    const dn = nxt ? nxt.t - t : 9;
    // 3.9 anticipatory shift: the hand starts gliding toward the next position ~110 ms early and arrives just before the note
    if (!still && shapeAhead !== shapeNow && shapeNow.frets && shapeAhead.frets) {
      // 4.5: the longer the position shift, the earlier the hand starts travelling (a 1-fret step keeps ~110 ms, a 9-fret jump ~210 ms)
      const dF = Math.abs(((shapeAhead.frets || [1])[0] | 0) - ((shapeNow.frets || [1])[0] | 0)), Wg = 0.11 + 0.011 * Math.min(dF, 9);
      glideK = ss((Wg - dn) / (Wg * 0.77));
      const a = fretPlan(shapeNow, shapeNow.press), b = xs;
      xs = a.map((v, i) => v + (b[i] - v) * glideK);
    }
    const sliding = !still && cur && nxt && nxt.tq && nxt.tq.lg === "slide" && dn < 0.16 && cur.fret > 0 && shapeNow.press >= 0;
    if (sliding) {
      const g = ss((0.16 - dn) / 0.16), d = (pressX(nxt.fret) - pressX(cur.fret)) * g;
      xs = fretPlan(shapeNow, shapeNow.press).map((x) => x + d);
    }
    zoomHX = (xs[0] + xs[3]) / 2; zoomSY = G.syB[clamp(shapeNow.string | 0, 0, NS - 1)];
    const BASE = G.fret.rot + 14;                         // 3.6: forearm from lower-left - fingers lean toward the headstock
    const A0 = handA(s, BASE, 400, 500, 0, 0);
    for (let f = 1; f <= 4; f++) F_NEU[f] = ap(A0, FK[f].slice(2, 4));
    const press = pressNow;
    const string = clamp(shapeNow.string | 0, 0, NS - 1);
    const rs = string - OFF;   // relative to the E string (grip / thumb wrap logic is tuned for E-A-D-G)
    const sy = G.syB[string] + BOT;
    // hand x: the planned fingertips sit over their frets (pressing finger weighted double)
    let mx = 0, wsum = 0;
    for (let f = 1; f <= 4; f++) { const w = press === f - 1 ? 2 : 1; mx += w * (xs[f - 1] - F_NEU[f][0]); wsum += w; }
    mx /= wsum;
    const hx = sp("fhx").to(mx, sliding ? 22 : 11, dt, sliding ? 0.95 : 0.92);
    const slideV = sp("fhx").v;
    const shiftK = sliding ? 0 : clamp((Math.abs(slideV) - 60) / 500, 0, 1);   // fingers float up during a position shift
    const gripT = press >= 0 ? (rs <= 1 ? 1 : 0.55) : 0.15;
    const grip = sp("grip").to(gripT, 5, dt, 0.9);
    // hand y: the knuckle line stays below the neck (palm never covers the board); it pushes up a little for the
    // bass-side strings. The fingers reach - and if the pressing finger runs out of reach, the exact solve lifts the hand.
    // 4.1: the hand sits higher so the knuckles + palm heel visibly wrap the neck's lower edge (no fingers rising out of the air)
    const wantY = press >= 0 ? BOT + 178 - 16 * (3 - string) / 3 - 5 * grip : BOT + 186;
    const hy = sp("fhy").to(wantY, 9, dt, 0.9) + Math.sin(2 * Math.PI * t / ((mot.beat || 0.5) * 2)) * 0.6 * mot.actF;
    // wrist: deeper bend at the high frets (toward the body), flatter near the nut; leans with the string and the finger used
    const highK = clamp((G.nut - (hx + 400 * s)) / 1100, 0, 1);
    const tilt = clamp(-slideV * 0.01, -4, 4) + sp("lean").to((press >= 0 ? (press === 3 ? 7 : press === 2 ? 3.5 : press === 0 ? -1.5 : 0) + (string - 1.5) * 1.6 : 0) + 6 * highK, 6, dt, 0.9);
    let A = handA(s, BASE + tilt, 400, 500, hx, hy);
    // thumb behind the neck: shows on E/A notes and mid-neck positions when the grip wraps; tucked on D/G and wide stretches
    const fr0 = (shapeNow.frets || [1])[0], span = (shapeNow.frets || [1, 1, 1, 1])[3] - fr0;
    const wrap = press >= 0 ? clamp((grip - 0.5) / 0.45, 0, 1) * (rs <= 0 ? 1 : rs === 1 ? 0.75 : 0.12) * (fr0 <= 12 ? 1 : 0.35) * (span <= 3 ? 1 : 0.5) : 0;
    const peek = sp("peek").to(still ? 0.18 : Math.max(wrap, press >= 0 ? 0.3 : 0.2), 6, dt, 0.95);
    const boardTop = BOT + G.boardTopB;
    // 3.9: notes held longer than 0.45 s get a subtle natural vibrato even when the chart has no vibrato mark
    const held = cur && cur.fret > 0 && (nxt ? nxt.t - cur.t : 9) > 0.45 && t - cur.t > 0.22;
    const vOn = !still && !mot.rest && cur && press >= 0 ? (cur.tq && cur.tq.vib ? ss((t - cur.t - 0.14) / 0.12) : held ? 0.45 * ss((t - cur.t - 0.22) / 0.16) : 0) : 0;
    const vib5 = vOn * Math.sin(2 * Math.PI * 5.2 * (t - (cur ? cur.t : 0)));
    // 4.2 organic wrist-roll vibrato: the whole hand rocks about the wrist (the pressing pad stays pinned by the exact solve)
    if (vOn > 0) { const wp = ap(A, [430, 820]), r = 1.5 * vib5 * Math.PI / 180, c = Math.cos(r), n = Math.sin(r); A = mul([c, n, -n, c, wp[0] - (c * wp[0] - n * wp[1]), wp[1] - (n * wp[0] + c * wp[1])], A); }
    // 4.2 pad press-in: a short squeeze as each new note lands (darker contact, pad sinks a touch, blush)
    const onK = !still && cur && press >= 0 && t >= cur.t ? Math.exp(-(t - cur.t) / 0.07) : 0;
    dbg.onK = +onK.toFixed(2);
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
    // 4.0: the finger that plays next hovers low over its target ~120 ms early; open strings keep a relaxed hover
    const aheadS = clamp(shapeAhead.string | 0, 0, NS - 1);
    const anticF = !still && shapeAhead !== shapeNow && shapeAhead.press >= 0 && nxt && dn < 0.18 && nxt.fret > 0 ? shapeAhead.press : -1;
    const openH = !still && press < 0;
    for (let f = 1; f <= 4; f++) {
      const i = f - 1;
      const second = mateI === i && mateI !== press && !still;
      const pressing = press === i || second;
      const fsy = second ? BOT + G.syB[mate.string] : sy;
      const antic = anticF === i && !pressing;
      const lift = Math.max(sp("lift" + f).to(pressing ? 0 : (!still && press === 3 && i === 2 && shapeNow.support) ? 0.15 : antic ? 0.2 + 0.25 * ss((dn - 0.06) / 0.12) : openH ? 0.78 : 1, pressing ? 30 : (still ? 11 : 16), dt, pressing ? 0.95 : 0.9), pressing ? 0 : 0.6 * shiftK);
      const tx = sp("fx" + f).to(second ? pressX(mate.fret) : xs[i], sliding && pressing ? 34 : 22 - 2 * i, dt, 0.9);
      // idle fingers hover in a relaxed curve just above the strings, the neighbours closest to the pressing finger lowest
      // Simandl: the ring finger braces the pinky on the same string, right behind it
      const brace = !still && press === 3 && i === 2 && shapeNow.support;
      const hoverY = brace ? sy + 1.5 : antic ? BOT + G.syB[aheadS] + 2.5 : sy + (still ? 12 : press >= 0 ? 4 + 2.2 * Math.abs(i - press) : 7);
      const ty = sp("fy" + f).to(pressing ? fsy : hoverY, 22 - 2 * i, dt, 0.9) + (pressing ? 1.6 * vib5 + 0.6 * ham + 0.7 * onK : 0.5 * poff * (1 - 0.5 * i / 3));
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
    dbg.fretPose = { hx: hx, hy: hy, press: press, string: string, sy: sy, frets: (shapeNow.frets || [1, 2, 3, 4]).slice(), xs: xs.slice(), still: still, tilt: tilt };
    /* 5.0.0: the flat dorsal fret photo read as stiff sausages pointing straight up. Use the articulated
       fretting rig so fingers 1-2-3-4 arch over the strings, enter from below the neck, and the pressing
       pad lands just behind the fret wire. */
    const phF = null;
    let phPl = null;
    if (window.XBassHandsGL) {
      dbg.thumb = null;
    } else {
    if (peek > 0.03) { drawThumb(A, dt, s, peek, boardTop, grip, tilt); setStage(); } else dbg.thumb = null;
    drawLayer("f_palm", A, 1, { a: 0.5, dx: 9, dy: 14 });
    drawCradle(A, grip, still);
    }
    // contact: pad shadow + ambient occlusion on the board, the string pressed down to the wood behind the fret wire
    info.forEach(function (q) {
      const k = clamp(1 - q.lift / 0.6, 0, 1);
      if (!still && q.lift > 0.04) {
        // 4.0 hover shadow: offset, wide and faint when high, pulling in under the pad as the finger drops
        const hh = clamp(q.lift, 0, 1), ox = q.tip[0] + 3 + 8 * hh, oy = q.tip[1] + 4 + 10 * hh, r = 7 + 12 * hh, a = 0.4 - 0.24 * hh;
        setStage();
        const hg = ctx.createRadialGradient(ox, oy, 0.5, ox, oy, r * 1.2);
        hg.addColorStop(0, "rgba(3,5,10," + a.toFixed(3) + ")"); hg.addColorStop(1, "rgba(3,5,10,0)");
        ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(ox, oy, r * 1.2, r * 0.8, 0, 0, 7); ctx.fill();
      }
      if (k <= 0 || still || Math.abs(q.tip[1] - q.sy) > 12) return;
      const fret = q.fret != null ? q.fret : shapeNow.frets ? shapeNow.frets[q.f - 1] : 0;
      const wx = sliding && q.pressing ? q.tip[0] - 0.3 * (wireB(fret - 1) - wireB(fret)) : wireB(fret);
      const y = q.sy + (q.pressing && bend.s >= 0 && q.f - 1 === press ? bend.a : 0);
      setStage();
      const ao = ctx.createRadialGradient(q.tip[0] + 1, y + 3, 1, q.tip[0] + 1, y + 3, 15);
      ao.addColorStop(0, "rgba(3,5,10," + (Math.min(0.8, 0.55 * k * (1 + (q.pressing ? 0.45 * onK : 0)))).toFixed(3) + ")"); ao.addColorStop(1, "rgba(3,5,10,0)");
      ctx.fillStyle = ao; ctx.beginPath(); ctx.ellipse(q.tip[0] + 1, y + 3, 15, 7, 0, 0, 7); ctx.fill();
      if (!q.pressing) return;
      // 4.9.5: photoreal one-piece hands skip the old string-across-finger strokes that read as cut rings
      if (phPl) { ctx.fillStyle = "#fff6e8"; ctx.beginPath(); ctx.arc(wx, y, 2.2, 0, 7); ctx.fill(); }
      else {
      // fret-wire occlusion: the fingertip's shadow falls across the wire it presses behind
      const og = ctx.createLinearGradient(wx - 5, 0, wx + 3, 0);
      og.addColorStop(0, "rgba(0,0,0,0)"); og.addColorStop(0.6, "rgba(0,0,0," + (0.38 * k).toFixed(3) + ")"); og.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = og; ctx.fillRect(wx - 5, y - 12, 8, 24);
      ctx.globalAlpha = 0.6 * k; ctx.strokeStyle = "#1a1e26"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(q.tip[0] + 16, y - 0.3); ctx.lineTo(q.tip[0] + 2, y + 1.2); ctx.lineTo(wx + 2, y + 0.5); ctx.stroke();
      ctx.globalAlpha = 0.85 * k;
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(wx + 1, y); ctx.lineTo(q.tip[0] - 6, y + 0.9); ctx.stroke();
      ctx.fillStyle = "#fff6e8"; ctx.beginPath(); ctx.arc(wx, y, 2.2, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      }
    });
    if (window.XBassHandsGL) {
      /* 5.0.2: 3D WebGL fretting hand is composited by hands3d.js */
    } else if (phPl) phWarpFret(ph.fret_hand, PHC.fret_hand.tips, phPl.solverTips, phPl.wrist, phPl.sc, phPl.rot, phPl.a0, phPl.tgt);
    else drawWebs(info);
    // fingers back to front: pinky first; arched joints shaded on pressing and hovering fingers
    for (let k = 3; k >= 0 && !phPl && !window.XBassHandsGL; k--) {
      const q = info[k];
      const bendK = clamp(0.35 + 0.65 * (1 - q.lift) + (1 - q.a) * 1.5, 0, 1);
      drawFingerShaded("f_" + q.f, q.A, bendK, q.pressing ? Math.min(1.4, 1 - q.lift + 0.5 * onK) : 0, { a: 0.62 - 0.26 * q.lift, dx: 2 + 8 * q.lift, dy: 3 + 12 * q.lift });
      if (look.rings && (q.f === 3 || q.f === 1)) drawRing(q.A, FK[q.f].slice(0, 2), FK[q.f].slice(2, 4), q.f === 3 ? 0.1 : 0.09);
    }
    if (!window.XBassHandsGL) {
    // forearm falls off into the studio shadow at the panel's lower edge (no hard sprite cut-off)
    setStage();
    info.forEach(function (q) {
      const K = ap(q.A, FK[q.f].slice(0, 2)), T = ap(q.A, FK[q.f].slice(2, 4)), u = unit(K, T);
      const c = [K[0] + u[0] * u[2] * 0.03, K[1] + u[1] * u[2] * 0.03];
      const kg = ctx.createRadialGradient(c[0], c[1], 0.5, c[0], c[1], 12);
      kg.addColorStop(0, "rgba(255,236,222,.13)"); kg.addColorStop(1, "rgba(255,236,222,0)");
      ctx.fillStyle = kg; ctx.beginPath(); ctx.arc(c[0], c[1], 12, 0, 7); ctx.fill();
    });
    // 4.8: the fall-off starts lower and softer so the knuckles + back of the hand read as one piece with the fingers
    const fo = ctx.createLinearGradient(0, BOT + BH - 18, 0, BOT + BH + 40);
    fo.addColorStop(0, "rgba(4,6,12,0)"); fo.addColorStop(0.35, "rgba(4,6,12,.28)"); fo.addColorStop(1, "rgba(4,6,12,.9)");
    ctx.fillStyle = fo; ctx.fillRect(0, BOT + BH - 18, W, 58);
    }
    // Align finger badges with the rendered 3D fingertips.
    if (window.XBassHandsGL && window.__xbassFretTips) {
      info = info.map(function(q) {
        const tip = window.__xbassFretTips[q.f - 1];
        return tip ? Object.assign({}, q, { tip: tip.slice() }) : q;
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
    lastFrame = o || lastFrame;
    const host = cv.parentNode;
    const hk = host ? host.clientWidth + "x" + host.clientHeight : "";
    if (hk !== lastHost || cv.width < 40) resize();
    const landscape = !!(host && host.clientWidth >= 40);
    const wantDetail = !!(o && o.zoom && landscape);
    if (wantDetail) layoutLandscape(host.clientWidth, host.clientHeight, o);
    else if (landscape && window.XBassHandsGL) layoutLandscape(host.clientWidth, host.clientHeight, o);
    else if (detailSplit || landscapeSplit) {
      detailSplit=false; landscapeSplit=false; portraitSplit=false; fitTop=fitBot=null; resize();
    } else if (portraitSplit && host) layoutPortrait(host.clientWidth, host.clientHeight);
    if (!ready) { setStage(); ctx.fillStyle = "#0b1020"; ctx.fillRect(0, 0, W, H); return; }
    const t = o.t, dt = clamp(o.dt || 0.016, 0.001, 0.05);
    setStrings(window.XBassStrings37 ? XBassStrings37.n() : 4);
    const notes = (o.notes || []).filter((n) => n && !n.rest).map((n) => {
      if (!OFF) return n;
      let c = noteMap.get(n); if (!c) { c = Object.assign({}, n, { string: (n.string | 0) + OFF }); noteMap.set(n, c); }
      return c;
    }).sort((a, b) => a.t - b.t);
    if (OFF) {
      const ms = (sh) => sh ? Object.assign({}, sh, { string: (sh.string | 0) + OFF }) : sh;
      o = Object.assign({}, o, { shape: ms(o.shape), shapeAhead: ms(o.shapeAhead), note: o.note && !o.note.rest ? Object.assign({}, o.note, { string: (o.note.string | 0) + OFF }) : o.note });
    }
    if (window.XBassTech35) XBassTech35.classify(notes);
    pickOn48 = !!o.pick;
    if (o.slap) look.slap = true;
    else if (o.slap === false && window.XBassPrefs33 && !XBassPrefs33.slap) look.slap = false;
    assignFingers(notes);
    restState(o, t, notes);
    mot.actF = sp("actF").to(mot.stillF ? 0 : 1, 6, dt);
    mot.actP = sp("actP").to(mot.stillP ? 0 : 1, 6, dt);
    if (mot.actF < 0.002) mot.actF = 0;
    if (mot.actP < 0.002) mot.actP = 0;
    if (o.playing === false && !(o.keepVib)) { for (let i = 0; i < 6; i++) { vib.top[i].length = 0; vib.bot[i].length = 0; } }
    else if (mot.rest && !mot.wasStill) { ["top", "bot"].forEach((p) => vib[p].forEach((l) => l.forEach((e) => { if (!e.mute) e.mute = t; }))); }
    mot.wasStill = mot.rest;
    // onsets: every note whose time was crossed since the last frame (strums excite each string they brush)
    const tPrev = lastT; lastT = t;
    if (o.playing !== false && t > tPrev && t - tPrev >= 0.25 && o.note && !o.note.rest) {
      excite(o.note.string | 0, o.note.fret | 0, t, "finger", 1060, true);
    }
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
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const themeHex = look && look.theme;
    fillBrick(ctx, 0, 0, cv.width, cv.height);
    const pick40 = window.XBassPick40 && bgTopB && XBassPick40.wants(NS);
    const botImg = pick40 && bgBotB ? bgBotB : (bgBot || imgs["stage_bot.webp"]);
    const shapeF = o.shape || { frets: [1, 2, 3, 3], press: -1, string: 1 }, aheadF = o.shapeAhead || o.shape || { frets: [1, 2, 3, 3], press: -1, string: 1 };
    let slapOn = (look.slap || o.slap) && !pickOn48;
    if (!slapOn && look.autoSlap && !pickOn48) for (let k = 0; k < notes.length; k++) { const n = notes[k]; if (n.tq && n.tq.k !== "finger" && n.t > t - 0.9 && n.t < t + 0.3) { slapOn = true; break; } }
    const mix = sp("slapMix").to(slapOn ? 1 : 0, 70, dt);
    dbg.slapMix = +mix.toFixed(3);
    popPrep(t, dt, notes);
    pluckPull(t, notes);

    function drawBodyPanel() {
      setStage();
      ctx.save();
      ctx.beginPath();ctx.rect(0,0,W,TH);ctx.clip();
      ctx.drawImage(pick40 ? bgTopB : (bgTop || imgs["stage_top.webp"]), 0, 0, W, TH);
      if (pick40) { XBassPick40.draw(ctx, { G: G, n: NS, look: look, TH: TH }); setStage(); }
      bodyGloss(t);
      if (window.XBassHead38) { XBassHead38.drawStage(ctx, { G: G, n: NS, TH: TH, BH: BH, BOT: BOT, look: look, bgBot: botImg }); setStage(); }
      ctx.restore();
      setStage();
      /* Body strip draws only the body strings. Neck-panel strings use a different Y
         and, under the body camera, land on the brick below the bass. */
      ctx.save();
      ctx.beginPath(); ctx.rect(-40, -8, W + 80, TH + 8); ctx.clip();
      drawStrings(t, mot.rest ? null : o.note, -2);
      ctx.restore();
      ctx.save(); setStage();
      ctx.beginPath(); ctx.rect(-40, -140, W + 80, TH + 160); ctx.clip();
      if (mix < 0.98) { ctx.globalAlpha = 1; drawPluckAlpha(t, dt, notes, o.beat || 0.5, 1 - mix); }
      if (mix > 0.02) drawSlap(t, dt, notes, mix);
      ctx.restore();
      setStage();
      const vg = ctx.createLinearGradient(0, 0, 0, TH);
      if(detailSplit){
        vg.addColorStop(0,"rgba(13,16,24,0)");
        vg.addColorStop(1,"rgba(13,16,24,0)");
      }else{
        vg.addColorStop(0, "rgba(0,0,0,.28)"); vg.addColorStop(0.12, "rgba(0,0,0,0)"); vg.addColorStop(0.9, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.25)");
      }
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, TH);
    }
    function drawNeckPanel(zoomed) {
      setStage();
      ctx.save();
      ctx.beginPath();ctx.rect(0,BOT,W,BH);ctx.clip();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      fillBrick(ctx, 0, 0, cv.width, cv.height);
      ctx.restore();
      setStage();
      ctx.drawImage(botImg, 0, BOT, W, BH);
      if (pick40 && bgBotB) { XBassPick40.drawBot(ctx, { G: G, n: NS, look: look, BOT: BOT, BH: BH }); setStage(); }
      /* Trim the photo neck so the Jazz board stays narrower than the headstock heel. */
      ctx.save();
      /* Landscape neck margin is wood. Studio blue here opened a band above the board on tall iPhones. */
      ctx.fillStyle = backdropCss();
      ctx.fillRect(0, BOT, G.nut + 1, Math.max(0, G.boardTopB));
      ctx.fillStyle = backdropCss();
      ctx.fillRect(0, BOT + G.boardBotB, G.nut + 1, Math.max(0, BH - G.boardBotB));
      ctx.restore();
      paintJazzBoard();
      boardPores();
      fretWireSheen();
      if (window.XBassHead38) { XBassHead38.drawStage(ctx, { G: G, n: NS, TH: TH, BH: BH, BOT: BOT, look: look, bgBot: botImg }); setStage(); }
      if (boardHeelX() > 0) {
        /* Neck heel continues past the 20th fret with no extra wires. */
        setStage();
        const heel = ctx.createLinearGradient(0, BOT + G.boardTopB, 0, BOT + G.boardBotB);
        heel.addColorStop(0, "#4a2a1c");
        heel.addColorStop(0.42, "#6a3c2a");
        heel.addColorStop(1, "#3e2418");
        ctx.fillStyle = heel;
        ctx.fillRect(0, BOT + G.boardTopB, boardHeelX() + 2, G.boardBotB - G.boardTopB);
        ctx.fillStyle = "#24140e";
        ctx.fillRect(0, BOT + G.boardTopB, boardHeelX() + 2, 1.5);
        ctx.fillRect(0, BOT + G.boardBotB - 1.5, boardHeelX() + 2, 1.5);
      }
      ctx.restore();
      setStage();
      drawStrings(t, mot.rest ? null : o.note, -1);
      ctx.save(); setStage(); ctx.beginPath(); ctx.rect(0, BOT, W, BH + 80); ctx.clip();
      drawFret(t, dt, shapeF, aheadF, lastOnset, notes);
      ctx.restore();
    }

    if (portraitSplit) {
      function extendBackdrop(panel, img, sourceY0, sourceH) {
        if (!img) return;
        const c=panel.clip;
        ctx.save();
        ctx.setTransform(1,0,0,1,0,0);
        const x=c[0]*dpr,y=c[1]*dpr,w=c[2]*dpr,h=c[3]*dpr;
        fillBrick(ctx, x, y, w, h);
        const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
        if(iw&&ih&&sourceY0===0){
          // Continue the body above and below with a softly blurred extension.
          let ext=extendedBodies.get(img);
          if(!ext){
            // Build a smooth continuation above the body, skipping the image's uneven top border.
            const sw=800,sh=Math.max(1,Math.round(ih*sw/iw));
            const sample=document.createElement("canvas");sample.width=sw;sample.height=sh;
            const sx=sample.getContext("2d");sx.drawImage(img,0,0,sw,sh);
            const row=sx.getImageData(0,Math.round(sh*.035),sw,1).data;
            const mask=imgs["mask_top.png"];
            const mc=document.createElement("canvas");mc.width=sw;mc.height=sh;
            const mx=mc.getContext("2d");
            let md=null;
            if(mask){mx.drawImage(mask,0,0,sw,sh);md=mx.getImageData(0,Math.round(sh*.035),sw,1).data;}

            ext=document.createElement("canvas");ext.width=sw;ext.height=160;
            const ex=ext.getContext("2d");
            const out=ex.createImageData(sw,160);
            // Find a representative body color on either side of the upper horn.
            const bodyCols=[];
            for(let xx=0;xx<sw;xx++){
              if(md ? md[xx*4]>180 : row[xx*4]>row[xx*4+1]+25)bodyCols.push(xx);
            }
            for(let xx=0;xx<sw;xx++){
              let col=backdropBase();
              const isBody=md ? md[xx*4]>100 : row[xx*4]>row[xx*4+1]+25;
              if(isBody){
                // Average nearby body pixels to avoid vertical streaks.
                let rr=0,gg=0,bb=0,n=0;
                for(let k=-35;k<=35;k+=5){
                  const q=clamp(xx+k,0,sw-1);
                  if(!md || md[q*4]>180){
                    rr+=row[q*4];gg+=row[q*4+1];bb+=row[q*4+2];n++;
                  }
                }
                if(n)col=[rr/n,gg/n,bb/n];
              }
              for(let yy=0;yy<160;yy++){
                const j=(yy*sw+xx)*4;
                out.data[j]=col[0];out.data[j+1]=col[1];out.data[j+2]=col[2];out.data[j+3]=255;
              }
            }
            // Shape the continuation into the upper contours of the bass body.
            const mainLeft=350, mainRight=900;
            function sampleColor(x0,x1){
              let rr=0,gg=0,bb=0,n=0;
              for(let xx=Math.round(x0/2);xx<Math.round(x1/2);xx++){
                rr+=row[xx*4];gg+=row[xx*4+1];bb+=row[xx*4+2];n++;
              }
              return [rr/n,gg/n,bb/n];
            }
            const mainColor=sampleColor(450,850);
            const hornColor=sampleColor(1250,1450);
            for(let yy=0;yy<160;yy++){
              const up=(159-yy)/159; // 0 at the original image, 1 at the top
              for(let xx=0;xx<sw;xx++){
                const X=xx*2;
                // Main body continues upward, narrowing slightly.
                const leftEdge=mainLeft+35+up*30;
                const rightEdge=mainRight+20-up*110;
                // The upper horn tapers to a rounded tip.
                const hornT=clamp(up/.72,0,1);
                const hornCenter=1320+70*hornT;
                const hornHalf=235*(1-hornT*hornT);
                const inMain=X>=leftEdge && X<=rightEdge;
                const inHorn=up<.72 && Math.abs(X-hornCenter)<=hornHalf;
                let col=backdropBase();
                if(inMain)col=mainColor;
                else if(inHorn)col=hornColor;
                const j=(yy*sw+xx)*4;
                out.data[j]=col[0];out.data[j+1]=col[1];out.data[j+2]=col[2];out.data[j+3]=255;
              }
            }
            ex.putImageData(out,0,0);
            ext.bottomRow=document.createElement("canvas");
            ext.bottomRow.width=iw;ext.bottomRow.height=1;
            ext.bottomRow.getContext("2d").drawImage(img,0,ih-3,iw,1,0,0,iw,1);
            extendedBodies.set(img,ext);
          }
          const top=panel.oy,bottom=panel.oy+sourceH*panel.s;
          const leftX=panel.ox,ww=W*panel.s;
          if(top>y){
            ctx.drawImage(ext,leftX,y,ww,top-y+1);
          }
          if(landscapeSplit || portraitSplit){
            if(leftX>x)fillBrick(ctx,x,y,leftX-x+1,h);
            if(leftX+ww<x+w)fillBrick(ctx,leftX+ww-1,y,x+w-(leftX+ww)+1,h);
          }
          if(bottom<y+h){
            fillBrick(ctx, x, bottom - 1, w, y + h - bottom + 2);
          }
        }
        ctx.restore();
      }
      ctx.save(); clipPanel(fitTop); fit = fitTop;
      const bodyImage=pick40 ? bgTopB : (bgTop || imgs["stage_top.webp"]);
      extendBackdrop(fitTop,bodyImage,0,TH);
      drawBodyPanel();
      if(landscapeSplit && bodyImage && isFenderPJ() &&
         fitTop.oy+TH*fitTop.s < (fitTop.clip[1]+fitTop.clip[3])*dpr){
        setStage();
        ctx.drawImage(lowerBodyCanvas(bodyImage),0,TH-10,W,160);

        // Continue the neck beyond the right edge of the original image.
        const rightCss=(fitTop.ox+W*fitTop.s)/dpr;
        const panelRight=fitTop.clip[0]+fitTop.clip[2];
        if(rightCss<panelRight){
          const extra=(panelRight-rightCss)/(fitTop.s/dpr)+2;
          const iw=bodyImage.naturalWidth||bodyImage.width,ih=bodyImage.naturalHeight||bodyImage.height;
          ctx.drawImage(bodyImage,iw-8,ih*132/TH,2,ih*166/TH,W-.5,132,extra,166);
          ctx.save();
          ctx.beginPath();ctx.rect(W,120,extra,190);ctx.clip();
          setStage();
          G.syT.forEach((yy,i)=>{
            ctx.strokeStyle="rgba(6,8,14,.42)";ctx.lineWidth=G.thT[i]*1.1+1;
            ctx.beginPath();ctx.moveTo(W-1,yy+1);ctx.lineTo(W+extra,yy+1);ctx.stroke();
            ctx.strokeStyle=i<2?"rgba(205,207,211,.95)":"rgba(225,226,229,.95)";
            ctx.lineWidth=G.thT[i];
            ctx.beginPath();ctx.moveTo(W-1,yy);ctx.lineTo(W+extra,yy);ctx.stroke();
          });
          ctx.restore();
        }
      }
      // Continue the upper bass body as one curved, smoothly lit surface.
      if(bodyImage && fitTop.oy>fitTop.clip[1]*dpr+1){
        let upper=featherBodies.get(bodyImage);
        if(!upper){
          const sw=800,above=160,overlap=32,hh=above+overlap;
          const sh=Math.round(sw*TH/W);
          const sample=document.createElement("canvas");sample.width=sw;sample.height=sh;
          const sx=sample.getContext("2d");sx.drawImage(bodyImage,0,0,sw,sh);
          const src=sx.getImageData(0,0,sw,sh).data;
          const mask=bodyImage===bgTopB?imgs["mask_top_gb.png"]:imgs["mask_top.png"];
          const mc=document.createElement("canvas");mc.width=sw;mc.height=sh;
          const mx=mc.getContext("2d");
          let md=src;
          if(mask){mx.drawImage(mask,0,0,sw,sh);md=mx.getImageData(0,0,sw,sh).data;}
          const isBody=function(x,y){
            const i=(y*sw+x)*4;
            if(mask)return md[i]>110 && md[i+1]<100 && md[i+2]<100;
            return src[i]>src[i+1]+25;
          };
          const cols=new Array(sw).fill(null);
          for(let x=0;x<sw;x++){
            let rr=0,gg=0,bb=0,n=0;
            for(let y=Math.round(sh*20/TH);y<=Math.round(sh*46/TH);y++){
              if(!isBody(x,y))continue;
              const i=(y*sw+x)*4;
              rr+=src[i];gg+=src[i+1];bb+=src[i+2];n++;
            }
            if(n>=3)cols[x]=[rr/n,gg/n,bb/n];
          }
          const known=[];
          for(let x=0;x<sw;x++)if(cols[x])known.push(x);
          upper=document.createElement("canvas");upper.width=sw;upper.height=hh;
          const ux=upper.getContext("2d");
          const out=ux.createImageData(sw,hh);
          if(known.length){
            const first=known[0],last=known[known.length-1];
            let k=0;
            for(let x=0;x<sw;x++){
              if(cols[x])continue;
              while(k<known.length-1 && known[k+1]<x)k++;
              const a=known[k],b=known[Math.min(k+1,known.length-1)];
              if(x<=first)cols[x]=cols[first].slice();
              else if(x>=last)cols[x]=cols[last].slice();
              else{
                const f=(x-a)/Math.max(1,b-a);
                cols[x]=cols[a].map((v,j)=>v*(1-f)+cols[b][j]*f);
              }
            }
            const smooth=cols.map((c,x)=>{
              const acc=[0,0,0];let n=0;
              for(let q=-18;q<=18;q+=3){
                const v=cols[clamp(x+q,first,last)];
                for(let j=0;j<3;j++)acc[j]+=v[j];
                n++;
              }
              return acc.map(v=>v/n);
            });
            // Outer edges near the top of the original instrument.
            let left=first,right=last;
            const edgeY=Math.round(sh*8/TH);
            const edge=[];
            for(let x=0;x<sw;x++)if(isBody(x,edgeY))edge.push(x);
            if(edge.length>sw*.2){left=edge[0];right=edge[edge.length-1];}
            for(let yy=0;yy<hh;yy++){
              const Y=yy-above;
              for(let x=0;x<sw;x++){
                const i=(yy*sw+x)*4;
                const c=smooth[x];
                let alpha=0,shade=1;
                if(Y<0){
                  const up=-Y/above;
                  const l=left+sw*.055*up*up;
                  const r=right-sw*.09*up*up;
                  const inside=clamp(Math.min(x-l+.5,r-x+.5),0,1);
                  shade=1-.30*ss(up*1.35);
                  const brick = backdropBase();
                  for(let j=0;j<3;j++)out.data[i+j]=brick[j]*(1-inside)+c[j]*shade*inside;
                  alpha=255;
                }else{
                  const my=clamp(Math.round(Y/TH*sh),0,sh-1);
                  let body=isBody(x,my);
                  if(Y<7)body=x>=left && x<=right;
                  if(body){
                    alpha=255*(1-ss((Y-8)/(overlap-8)));
                    for(let j=0;j<3;j++)out.data[i+j]=c[j];
                  }
                }
                out.data[i+3]=alpha;
              }
            }
          }
          ux.putImageData(out,0,0);
          featherBodies.set(bodyImage,upper);
        }
        setStage();
        ctx.drawImage(upper,0,-160,W,192);
      }
      // Close the upper contour of the bass with a rounded bout and upper horn.
      if(landscapeSplit && bodyImage && isFenderPJ() && featherBodies.get(bodyImage)){
        const upper=featherBodies.get(bodyImage);
        let cap=upper.closedCap513;
        if(!cap){
          cap=document.createElement("canvas");
          cap.width=upper.width;cap.height=upper.height;
          const x=cap.getContext("2d");
          const k=cap.width/W;
          x.save();
          x.scale(k,1);
          x.translate(0,160);
          x.beginPath();
          x.moveTo(386,32);
          x.lineTo(388,0);
          x.bezierCurveTo(397,-30,445,-61,535,-70);
          x.bezierCurveTo(680,-84,850,-65,1010,-51);
          x.bezierCurveTo(1130,-41,1240,-43,1325,-61);
          x.bezierCurveTo(1380,-74,1435,-84,1460,-76);
          x.bezierCurveTo(1474,-70,1465,-35,1460,0);
          x.lineTo(1460,32);
          x.closePath();
          x.clip();
          x.setTransform(1,0,0,1,0,0);
          x.drawImage(upper,0,0);
          x.restore();
          upper.closedCap513=cap;
        }
        setStage();
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        fillBrick(ctx, 0, 0, cv.width, cv.height);
        ctx.restore();
        setStage();
        ctx.drawImage(cap,0,-160,W,192);
      }
      ctx.restore();
      ctx.save(); clipPanel(fitBot); fit = fitBot;
      extendBackdrop(fitBot,botImg,BOT,BH);
      if (landscapeSplit) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = backdropCss();
        ctx.fillRect(fitBot.clip[0] * dpr, fitBot.clip[1] * dpr, fitBot.clip[2] * dpr, fitBot.clip[3] * dpr);
        ctx.restore();
      }
      drawNeckPanel(false);
      ctx.restore();
      closeLandscapeSeam();
      hyperRealFinish(t, o);
      return;
    }

    setStage();
    ctx.drawImage(pick40 ? bgTopB : (bgTop || imgs["stage_top.webp"]), 0, 0, W, TH);
    if (pick40) { XBassPick40.draw(ctx, { G: G, n: NS, look: look, TH: TH }); setStage(); }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    fillBrick(ctx, 0, 0, cv.width, cv.height);
    ctx.restore();
    setStage();
    ctx.drawImage(botImg, 0, BOT, W, BH);
    if (pick40 && bgBotB) { XBassPick40.drawBot(ctx, { G: G, n: NS, look: look, BOT: BOT, BH: BH }); setStage(); }
    boardPores(); fretWireSheen(); bodyGloss(t);
    if (window.XBassHead38) { XBassHead38.drawStage(ctx, { G: G, n: NS, TH: TH, BH: BH, BOT: BOT, look: look, bgBot: botImg }); setStage(); }
    drawStrings(t, mot.rest ? null : o.note);
    ctx.save(); setStage();
    ctx.beginPath(); ctx.rect(-40, -140, W + 80, TH + 160); ctx.clip();
    if (mix < 0.98) { ctx.globalAlpha = 1; drawPluckAlpha(t, dt, notes, o.beat || 0.5, 1 - mix); }
    if (mix > 0.02) drawSlap(t, dt, notes, mix);
    ctx.restore();
    const zk = clamp(sp("zoomK").to(o.zoom ? 1 : 0, 6, dt, 1), 0, 1);
    dbg.zoom = +zk.toFixed(3);
    if (zk > 0.004) {
      const f0 = fit, zf = 1 + 0.33 * ss(zk);
      const cy0 = BOT + BH / 2, hy = BOT + clamp((zoomSY + 182) / 2, 0, BH);
      const hxS = sp("zoomX").to(zoomHX || W / 2, 8, dt, 1);
      const halfW = W / (2 * zf), halfH = BH / (2 * zf);
      const hyS = sp("zoomY").to(hy, 6, dt, 1);
      const fx = clamp(W / 2 + (hxS - W / 2) * ss(zk), halfW, W - halfW), fy = clamp(cy0 + (hyS - cy0) * ss(zk), BOT + halfH - 6, Math.max(BOT + halfH - 6, BOT + G.syB[0] - 14 + halfH));
      const sc = f0.s * zf, scrX = f0.ox + (W / 2) * f0.s, scrY = f0.oy + cy0 * f0.s;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(f0.ox, f0.oy + BOT * f0.s, W * f0.s, BH * f0.s); ctx.clip();
      fit = { s: sc, ox: scrX - fx * sc, oy: scrY - fy * sc }; dbg.zhx = Math.round(hxS); dbg.zfx = Math.round(fx);
      try {
        drawNeckPanel(true);
      } finally { fit = f0; ctx.restore(); }
      setStage(); ctx.save(); ctx.globalAlpha = 0.55 * zk; ctx.strokeStyle = "#d7dee8"; ctx.lineWidth = 2; ctx.strokeRect(1, BOT + 1, W - 2, BH - 2); ctx.restore();
    } else {
      ctx.save(); setStage(); ctx.beginPath(); ctx.rect(0, BOT, W, BH); ctx.clip();
      drawFret(t, dt, shapeF, aheadF, lastOnset, notes);
      ctx.restore();
    }
    setStage();
    const vg = ctx.createLinearGradient(0, 0, 0, TH);
    vg.addColorStop(0, "rgba(0,0,0,.28)"); vg.addColorStop(0.12, "rgba(0,0,0,0)"); vg.addColorStop(0.9, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.25)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, TH);
  }
  function closeLandscapeSeam() {
    if (!cv || !ctx || !fitBot || !fitBot.clip) return;
    const seam = Math.round(fitBot.clip[1] * dpr);
    const band = Math.max(12, Math.round(28 * dpr));
    const y0 = Math.max(1, seam - band);
    const y1 = Math.min(cv.height - 2, seam + band);
    if (y1 <= y0) return;
    const img = ctx.getImageData(0, y0, cv.width, y1 - y0 + 1);
    const d = img.data;
    const w = cv.width;
    const h = y1 - y0 + 1;
    const isGap = (i) => {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const lightBlue = b > r + 10 && b > 145 && g > 130 && r > 90 && r < 220;
      /* The unfilled strip can also read as a flat gray, not only studio blue. */
      const flatGray = Math.abs(r - g) < 24 && Math.abs(g - b) < 24 && r > 60 && r < 140;
      return lightBlue || flatGray;
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (!isGap(i)) continue;
        let above = -1, below = -1;
        for (let k = 1; k < 48; k++) {
          if (above < 0 && y - k >= 0 && !isGap(((y - k) * w + x) * 4)) above = ((y - k) * w + x) * 4;
          if (below < 0 && y + k < h && !isGap(((y + k) * w + x) * 4)) below = ((y + k) * w + x) * 4;
          if (above >= 0 && below >= 0) break;
        }
        const warm = (i) => {
          const r = d[i], g = d[i + 1], b = d[i + 2];
          return r > b + 6 || (r < 100 && g < 80 && b < 70);
        };
        /* Close the strip between the views. On the right the body ends early, so extend the neck upward into that gap. */
        if (below < 0 || !warm(below)) continue;
        if (above >= 0 && !warm(above) && !warm(below)) continue;
        const src = (above >= 0 && warm(above) && y < h * 0.45) ? above : below;
        d[i] = d[src]; d[i + 1] = d[src + 1]; d[i + 2] = d[src + 2];
      }
    }
    ctx.putImageData(img, 0, y0);
  }
  function hyperRealFinish(t, o) {
    if (!cv || !ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const w = cv.width, h = cv.height;
    /* Cinematic grade: cooler shadows, warmer highlights, a touch more contrast. */
    const grade = ctx.createLinearGradient(0, 0, w, h);
    grade.addColorStop(0, "rgba(168, 176, 188, .04)");
    grade.addColorStop(0.55, "rgba(255, 236, 220, .02)");
    grade.addColorStop(1, "rgba(8, 8, 10, .10)");
    ctx.fillStyle = grade;
    ctx.fillRect(0, 0, w, h);
    const note = o && o.note;
    if (note && !note.rest && o.playing) {
      const pulse = 0.35 + 0.25 * Math.sin(t * 28);
      ctx.globalAlpha = 0.18 * pulse;
      ctx.fillStyle = "rgba(255, 244, 220, .9)";
      for (let i = 0; i < 7; i++) {
        const px = w * (0.38 + ((i * 17) % 20) / 100);
        const py = h * (0.22 + ((i * 11) % 16) / 100);
        ctx.beginPath();
        ctx.arc(px, py, 1.2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    setStage();
  }
  function drawPluckAlpha(t, dt, notes, beat, alpha) {
    if (alpha >= 0.999) { drawPluck(t, dt, notes, beat); return; }
    baseA = alpha; drawPluck(t, dt, notes, beat); baseA = 1; ctx.globalAlpha = 1;
  }
  function setLook(o) {
    Object.assign(look, o || {});
    if (look.bassFinish && FINISH_BODY[look.bassFinish] != null && !look.body) look.body = FINISH_BODY[look.bassFinish];
    retint();
  }
  /* 4.0 touch -> string / fret on either panel (left-handed mode mirrors the canvas) */
  function hit(cx, cy) {
    if (!cv) return null;
    const r = cv.getBoundingClientRect(); if (!r.width) return null;
    // 4.7: upright iPhone = the app is rotated 90 deg, so screen Y is the canvas x axis
    const P = false; /* 4.9.6 upright portrait: no rotated hit mapping */
    let x = P ? cy - r.top : cx - r.left; const y = P ? r.right - cx : cy - r.top;
    const rw = P ? r.height : r.width;
    if (cv.closest && cv.closest("#view-play.lefty")) x = rw - x;
    const k = cv.width / rw;
    let use = fit;
    if (portraitSplit && fitTop && fitBot) use = detailSplit ? (x < fitBot.clip[0]*dpr ? fitTop : fitBot) : (y < (fitBot.clip ? fitBot.clip[1] : 0)) ? fitTop : fitBot;
    const sx = (x * k - use.ox) / use.s, sy = (y * k - use.oy) / use.s;
    const near = (ys, v, g) => { let bi = -1, bd = 1e9; ys.forEach((q, i) => { const d = Math.abs(q - v); if (d < bd) { bd = d; bi = i; } }); return bd <= g * 0.75 ? bi : -1; };
    if (sy >= BOT && sy <= BOT + BH) {
      const s = near(G.syB, sy - BOT, gB); if (s < 0) return null;
      if (sx >= G.nut - 2) return { panel: "bot", string: s, fret: 0 };
      for (let n = 1; n <= LAST_FRET; n++) if (sx >= wireB(n) && sx < wireB(n - 1)) return { panel: "bot", string: s, fret: n };
      return null;
    }
    if (sy >= 0 && sy <= TH) { const s = near(G.syT, sy, gT); return s < 0 ? null : { panel: "top", string: s, fret: 0 }; }
    return null;
  }
  const tapGlow = { s: -1, f: 0, until: 0 };
  function pluckNow(string, fret, kind) {
    const t = lastT > -1e8 ? lastT : 0;
    excite(string | 0, fret | 0, t, kind || "finger", 1060, true);
    tapGlow.s = string | 0; tapGlow.f = fret | 0; tapGlow.until = t + 1.15;
  }
  function drawTapGlow(t) {
    if (tapGlow.s < 0 || t > tapGlow.until) return;
    const a = Math.max(0, 1 - (tapGlow.until - 1.15 - t) / 1.15);
    const s = clamp(tapGlow.s, 0, NS - 1);
    const y = BOT + G.syB[s];
    const x = tapGlow.f > 0 ? pressX(tapGlow.f) : G.nut - 10;
    setStage();
    ctx.save();
    const judge = window.__xbassRhythm && window.__xbassRhythm.last;
    const hit = judge === "PERFECT" || judge === "GREAT" || judge === "GOOD";
    ctx.strokeStyle = hit ? "rgba(255,214,120," + (0.45 + 0.5 * a).toFixed(3) + ")" : "rgba(255,59,74," + (0.35 + 0.55 * a).toFixed(3) + ")";
    ctx.lineWidth = hit ? 4.2 : 3.2;
    ctx.shadowColor = hit ? "rgba(255,196,80,.95)" : "rgba(225,6,28,.9)"; ctx.shadowBlur = hit ? 10 : 6;
    ctx.beginPath(); ctx.arc(x, y, hit ? 11 : 8, 0, 7); ctx.stroke();
    ctx.restore();
  }
  const frame0 = frame;
  frame = function (o) {
    frame0(o);
    if (cv && ctx && o) drawTapGlow(o.t || 0);
    lastFrame = o || lastFrame;
  };
  window.XBassStage33 = {
    mount: mount, frame: frame, resize: resize, setLook: setLook, hit: hit, pluck: pluckNow, handArt: handArt, artSpots: function () { return { box: [200, -340, 750, 905], back: [(PK.i[0] + PK.m[0] + PK.r[0]) / 3 + 2, (PK.i[1] + PK.m[1] + PK.r[1]) / 3 - 150], fingers: PK.m.slice(0, 2).map((v, i) => v + (PK.m[i + 2] - v) * 0.17), wrist: [TSPOT.p_palm.wrist[0], -92], fing: ["p", "r", "m", "i"].map((f) => PK[f].slice(0, 2).map((v, i) => v + (PK[f][i + 2] - v) * 0.17 * 1.12)), thumb: TH_P1.slice(), side: TSPOT.p_palm.side, tips: [(PK.i[2] + PK.m[2]) / 2, (PK.i[3] + PK.m[3]) / 2] }; }, ready: function () { return ready; }, look: look, canvas: function () { return cv; }, geo: G, dbg: dbg,
    view: function () { return { fit: fit, fitTop: fitTop, fitBot: fitBot, portraitSplit: portraitSplit, detailSplit: detailSplit, landscapeSplit: landscapeSplit, dpr: dpr, canvas: cv, last: lastFrame, BOT: BOT, TH: TH, BH: BH, W: W, H: H, NS: NS }; },
    pressX: pressX, wireB: wireB,
    motion: function () { return { stillF: mot.stillF, stillP: mot.stillP, rest: mot.rest, actF: mot.actF, actP: mot.actP, energy: motionEnergy() }; }
  };
})();
