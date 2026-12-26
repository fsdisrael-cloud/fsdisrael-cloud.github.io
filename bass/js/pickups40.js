/* X-BASS 4.0 per-maker body hardware on the top (plucking) panel, aligned to the live 4 / 5 / 6 strings:
   Fender P/J split-coil (neck position) + J bridge pickup on the body by the bridge (4.6: real P/J order), Music Man StingRay oversized dual-row humbucker
   on the oval guard, Ibanez SR dual matte soapbars (no guard), Rickenbacker 4003 chrome-bezel bridge pickup + toaster
   neck pickup on the two-tier white guard. Painted once per look into a 2x cache over the cleaned body plate. */
(function () {
  "use strict";
  const FENDER_GUARD = "M761,296 L1228,296 L1226,295 L1226,129 L1227,128 L1344,127 L1351,121 L1350,120 L1354,115 L1364,95 L1367,92 L1372,76 L1371,61 L1366,53 L1360,48 L1348,44 L1337,44 L1321,47 L1318,49 L1307,51 L1274,61 L1265,62 L1252,66 L1240,67 L1236,69 L1227,70 L1222,69 L1215,71 L1198,71 L1197,72 L1196,71 L1195,72 L1174,72 L1173,71 L1168,72 L1162,70 L1152,70 L1129,67 L1126,65 L1107,62 L1105,60 L1088,57 L1086,55 L1053,46 L998,26 L991,25 L963,16 L933,10 L913,8 L901,8 L900,9 L885,8 L854,13 L832,21 L831,25 L824,28 L806,40 L792,54 L781,70 L773,89 L768,117 L768,141 L767,142 L768,144 L768,154 L767,155 L767,188 L768,189 L767,192 L768,196 L767,197 L767,220 L766,221 L766,247 L763,272 L764,278 Z";
  const SS = 2, X0 = 560, X1 = 1420;
  const cache = { c: null, key: "" };
  let neckMask = null;
  (function () { const im = new Image(); im.onload = () => { neckMask = im; cache.key = ""; }; im.src = "img33/mask_neck_top.png?v=4.0"; })();
  function hex(c) { const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); if (!m) return null; const v = parseInt(m[1], 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  function rgb(c, k, a) { return "rgba(" + c.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(",") + "," + (a == null ? 1 : a) + ")"; }
  function model() { return window.XBassHead38 ? XBassHead38.model() : "fender"; }
  // the photo already carries a perfect 4-string Fender P/J: repaint only when the maker or string count differs
  function wants(n) { return model() !== "fender" || n !== 4; }
  let noise = null;
  function noisePat(x) {
    if (!noise) {
      noise = document.createElement("canvas"); noise.width = noise.height = 128;
      const n = noise.getContext("2d"), d = n.createImageData(128, 128);
      for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 70; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      n.putImageData(d, 0, 0);
    }
    return x.createPattern(noise, "repeat");
  }
  function rr(x, X, Y, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h); }
  function shadow(x, draw, dx, dy, blur, a) { x.save(); x.filter = "blur(" + blur + "px)"; x.globalAlpha = a; x.translate(dx, dy); x.fillStyle = "#000"; draw(); x.fill(); x.restore(); }
  function screw(x, sx, sy, r, chrome) {
    const g = x.createRadialGradient(sx - r * 0.35, sy - r * 0.35, 0.4, sx, sy, r);
    if (chrome) { g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, "#c3c9d2"); g.addColorStop(1, "#5a6069"); } else { g.addColorStop(0, "#9aa0a8"); g.addColorStop(0.5, "#3c4048"); g.addColorStop(1, "#0d0e10"); }
    x.save(); x.globalAlpha = 0.45; x.fillStyle = "#000"; x.beginPath(); x.arc(sx + 1, sy + 1.6, r, 0, 7); x.fill(); x.restore();
    x.fillStyle = g; x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill();
    x.strokeStyle = "rgba(0,0,0,.55)"; x.lineWidth = 0.9; x.beginPath(); x.moveTo(sx - r * 0.65, sy + r * 0.25); x.lineTo(sx + r * 0.65, sy - r * 0.25); x.moveTo(sx - r * 0.25, sy - r * 0.65); x.lineTo(sx + r * 0.25, sy + r * 0.65); x.stroke();
  }
  function pole(x, px, py, r) {
    const g = x.createRadialGradient(px - r * 0.4, py - r * 0.45, 0.3, px, py, r);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, "#dfe3ea"); g.addColorStop(0.75, "#8b929c"); g.addColorStop(1, "#3c4148");
    x.fillStyle = "rgba(0,0,0,.6)"; x.beginPath(); x.arc(px + 0.5, py + 0.8, r + 1, 0, 7); x.fill();
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    // 4.3 lathe micro-grain: concentric machining rings on the pole face
    x.lineWidth = 0.35; for (let k = 0.3; k < 0.95; k += 0.16) { x.strokeStyle = "rgba(0,0,0," + (0.1 + k * 0.12).toFixed(2) + ")"; x.beginPath(); x.arc(px, py, r * k, 0, 7); x.stroke(); }
    x.fillStyle = "rgba(255,255,255,.85)"; x.beginPath(); x.ellipse(px - r * 0.35, py - r * 0.4, r * 0.32, r * 0.18, -0.5, 0, 7); x.fill();
  }
  /* guard: soft drop shadow, tinted face (pearl shimmer on light colours), 3-ply bevelled edge, screws */
  function guard(x, path, col, screws, ply) {
    const L = 0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2];
    shadow(x, () => { x.beginPath(); }, 0, 0, 0, 0);
    x.save(); x.filter = "blur(5px)"; x.globalAlpha = 0.5; x.translate(4, 6); x.fillStyle = "#000"; x.fill(path); x.restore();
    x.save(); x.clip(path);
    let g = x.createLinearGradient(X0, 0, X1, 297);
    g.addColorStop(0, rgb(col, 1.04)); g.addColorStop(0.45, rgb(col, 1.0)); g.addColorStop(1, rgb(col, 0.86));
    x.fillStyle = g; x.fillRect(X0, -10, X1 - X0, 320);
    if (L > 150) {
      // pearloid: soft milky clouds + fine grain
      for (let i = 0; i < 26; i++) { const cx = X0 + ((i * 97) % (X1 - X0)), cy = (i * 53) % 297, r = 30 + (i * 37) % 60; const q = x.createRadialGradient(cx, cy, 2, cx, cy, r); q.addColorStop(0, i % 3 ? "rgba(255,255,255,.18)" : "rgba(200,205,220,.16)"); q.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = q; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    }
    x.globalAlpha = 0.05; x.globalCompositeOperation = "overlay"; x.fillStyle = noisePat(x); x.fillRect(X0, -10, X1 - X0, 320); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
    // broad clear-coat sheen
    g = x.createLinearGradient(X0 + 200, -40, X0 + 420, 330); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.48, "rgba(255,255,255,.12)"); g.addColorStop(0.55, "rgba(255,255,255,.2)"); g.addColorStop(0.62, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(X0, -10, X1 - X0, 320);
    // bevel: dark ply line just inside the edge + bright chamfer
    if (ply) { x.lineWidth = 7; x.strokeStyle = "rgba(12,12,14,.55)"; x.stroke(path); x.lineWidth = 4; x.strokeStyle = rgb(col, L > 150 ? 0.97 : 1.25); x.stroke(path); }
    x.lineWidth = 2; x.strokeStyle = "rgba(255,255,255,.55)"; x.save(); x.translate(-1, -1.2); x.stroke(path); x.restore();
    x.restore();
    x.lineWidth = 1; x.strokeStyle = "rgba(0,0,0,.45)"; x.stroke(path);
    (screws || []).forEach((s) => screw(x, s[0], s[1], 4.6, true));
  }
  function blackBody(x, X, Y, w, h, r, satin) {
    shadow(x, () => rr(x, X, Y, w, h, r), 4, 6, 4, 0.6);
    let g = x.createLinearGradient(X, 0, X + w, 0);
    g.addColorStop(0, "#26272b"); g.addColorStop(0.18, "#3a3b40"); g.addColorStop(0.5, "#1b1c20"); g.addColorStop(1, "#0b0b0d");
    rr(x, X, Y, w, h, r); x.fillStyle = g; x.fill();
    x.save(); rr(x, X, Y, w, h, r); x.clip();
    if (satin) { x.globalAlpha = 0.12; x.globalCompositeOperation = "overlay"; x.fillStyle = noisePat(x); x.fillRect(X, Y, w, h); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; }
    g = x.createLinearGradient(0, Y, 0, Y + 26); g.addColorStop(0, "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(X, Y, w, 26);
    x.lineWidth = 2; x.strokeStyle = "rgba(255,255,255,.16)"; x.translate(-0.8, -0.8); rr(x, X + 1, Y + 1, w - 2, h - 2, r); x.stroke();
    x.restore();
    rr(x, X, Y, w, h, r); x.lineWidth = 1; x.strokeStyle = "rgba(0,0,0,.8)"; x.stroke();
  }
  function chromeBody(x, X, Y, w, h, r) {
    shadow(x, () => rr(x, X, Y, w, h, r), 4, 6, 4, 0.55);
    const g = x.createLinearGradient(X, 0, X + w, 0);
    g.addColorStop(0, "#5d636c"); g.addColorStop(0.12, "#f7f9fc"); g.addColorStop(0.3, "#b8bfc9"); g.addColorStop(0.55, "#eef1f5"); g.addColorStop(0.8, "#868d97"); g.addColorStop(1, "#3d424a");
    rr(x, X, Y, w, h, r); x.fillStyle = g; x.fill();
    x.save(); rr(x, X, Y, w, h, r); x.clip(); x.globalAlpha = 0.07; x.fillStyle = noisePat(x); x.fillRect(X, Y, w, h); x.restore();
    rr(x, X, Y, w, h, r); x.lineWidth = 1; x.strokeStyle = "rgba(0,0,0,.6)"; x.stroke();
  }
  function span(ys, g, a, b) { return [ys[0] - g * a, ys[ys.length - 1] + g * b]; }
  /* ---------- per-maker layouts ---------- */
  function fender(x, ys, g, col) {
    guard(x, new Path2D(FENDER_GUARD), col, [[786, 122], [1040, 60], [1352, 66], [792, 262]], true);
    const n = ys.length, h = Math.ceil(n / 2);
    const up = ys.slice(0, h), lo = ys.slice(h);
    [[up, 873, 62], [lo, 812, 62]].forEach((q, k) => {
      const yy = q[0]; if (!yy.length) return;
      const y0 = yy[0] - g * 0.62, y1 = yy[yy.length - 1] + g * 0.62;
      // mounting ears
      [[q[1] - 9, y0 + 16], [q[1] + q[2] + 9, k ? y1 - 16 : y1 - 16]].forEach((e) => { x.fillStyle = "#131316"; x.beginPath(); x.arc(e[0], e[1], 7, 0, 7); x.fill(); screw(x, e[0], e[1], 3.4, true); });
      blackBody(x, q[1], y0, q[2], y1 - y0, 9);
      yy.forEach((sy) => { pole(x, q[1] + q[2] / 2, sy - g * 0.2, 5.2); pole(x, q[1] + q[2] / 2, sy + g * 0.2, 5.2); });
    });
    // 4.6: the J is the BRIDGE pickup on a real P/J (~1.9" before the P's D/G coil, on the body just off the guard edge)
    const JX = 718, y0 = Math.min(107, ys[0] - g * 0.95), y1 = ys[n - 1] + g * 0.8;
    blackBody(x, JX - 32, y0, 64, y1 - y0, 9);
    [[JX, y0 - 7]].forEach((e) => screw(x, e[0], e[1], 3.6, true));
    [[JX - 37, (y0 + y1) / 2 - g * 0.6], [JX + 37, (y0 + y1) / 2 + g * 0.6]].forEach((e) => screw(x, e[0], e[1], 3.4, true));
    ys.forEach((sy) => { pole(x, JX - 13, sy, 5); pole(x, JX + 13, sy, 5); });
  }
  function musicman(x, ys, g, col) {
    const p = new Path2D("M640,330 C600,262 590,150 626,84 C652,38 712,20 790,18 C880,16 990,26 1090,22 C1170,20 1236,24 1282,46 C1322,66 1336,104 1326,150 C1318,190 1302,250 1296,330 Z");
    guard(x, p, col, [[640, 150], [700, 46], [880, 26], [1080, 32], [1290, 72]], false);
    const n = ys.length, y0 = ys[0] - g * 0.95, y1 = ys[n - 1] + g * 0.95, cx = 712, w = 118;
    // dual-row humbucker: oval-ended cover, chrome mounting ears, big exposed poles in two rows
    [[cx, y0 - 10]].forEach((e) => screw(x, e[0], e[1], 4.4, true));
    blackBody(x, cx - w / 2, y0, w, y1 - y0, 34);
    x.save(); rr(x, cx - w / 2 + 8, y0 + 8, w - 16, y1 - y0 - 16, 28); x.strokeStyle = "rgba(255,255,255,.07)"; x.lineWidth = 1.5; x.stroke(); x.restore();
    ys.forEach((sy) => { pole(x, cx - 25, sy, 8.6); pole(x, cx + 25, sy, 8.6); });
  }
  function ibanez(x, ys, g) {
    const n = ys.length, y0 = Math.min(107, ys[0] - g * 0.95), y1 = ys[n - 1] + g * 0.9;
    [[700, 74], [1158, 70]].forEach((q) => {
      blackBody(x, q[0] - q[1] / 2, y0, q[1], y1 - y0, 22, true);
      // subtle centre parting line of the moulded cover + height screws
      x.strokeStyle = "rgba(0,0,0,.45)"; x.lineWidth = 1; x.beginPath(); x.moveTo(q[0], y0 + 16); x.lineTo(q[0], y1 - 16); x.stroke();
      x.strokeStyle = "rgba(255,255,255,.06)"; x.beginPath(); x.moveTo(q[0] + 1, y0 + 16); x.lineTo(q[0] + 1, y1 - 16); x.stroke();
      screw(x, q[0], y0 + 13, 3.6, false);
    });
  }
  function rick(x, ys, g, col) {
    const lower = new Path2D("M600,330 C590,250 600,150 640,96 C680,48 760,30 860,30 L1250,30 C1300,30 1330,60 1330,110 L1330,330 Z");
    guard(x, lower, col, [[640, 140], [760, 50], [1000, 40], [1250, 44]], false);
    const upper = new Path2D("M880,330 L880,150 C880,100 912,62 966,56 L1236,56 C1280,56 1300,84 1300,124 L1300,330 Z");
    guard(x, upper, col.map((v) => v * 0.985), [[930, 90], [1270, 86]], false);
    const n = ys.length, y0 = ys[0] - g * 0.95, y1 = ys[n - 1] + g * 0.95;
    // bridge pickup in its chrome bezel surround
    chromeBody(x, 640, y0 - 18, 104, y1 - y0 + 36, 18);
    x.save(); rr(x, 652, y0 - 6, 80, y1 - y0 + 12, 12); x.fillStyle = "#0c0d10"; x.fill(); x.restore();
    blackBody(x, 670, y0 + 2, 44, y1 - y0 - 4, 10);
    ys.forEach((sy) => pole(x, 692, sy, 5.6));
    screw(x, 692, y0 - 10, 4, true);
    // toaster neck pickup: chrome cover, two long slots and a raised centre strip
    const tx = 1158, tw = 60;
    chromeBody(x, tx - tw / 2, Math.min(107, y0), tw, y1 - Math.min(107, y0), 24);
    [-15, 15].forEach((o) => { x.save(); rr(x, tx + o - 3.5, Math.min(107, y0) + 22, 7, y1 - Math.min(107, y0) - 44, 3.5); x.fillStyle = "#16181c"; x.fill(); x.restore(); });
    const hl = x.createLinearGradient(tx - 8, 0, tx + 8, 0); hl.addColorStop(0, "rgba(255,255,255,0)"); hl.addColorStop(0.5, "rgba(255,255,255,.6)"); hl.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = hl; x.fillRect(tx - 8, Math.min(107, y0) + 18, 16, y1 - Math.min(107, y0) - 36);
  }
  const DEFG = { fender: "#f2f1ec", musicman: "#f1f1f1", rick: "#f3efe4", ibanez: "#121318" };
  function draw(ctx, o) {
    const m = model(), n = o.n, G = o.G;
    if (!wants(n)) return false;
    const col = hex(o.look.guard) || ((!o.look.body && (!o.look.bassFinish || o.look.bassFinish === "shell")) ? [43,46,53] : hex(DEFG[m]));
    const key = [m, n, col.join(","), G.syT.map((v) => v.toFixed(1)).join(","), !!neckMask].join("|");
    if (!cache.c || cache.key !== key) {
      const c = cache.c || document.createElement("canvas"); c.width = (X1 - X0) * SS; c.height = o.TH * SS;
      const x = c.getContext("2d"); x.setTransform(SS, 0, 0, SS, -X0 * SS, 0); x.clearRect(X0, 0, X1 - X0, o.TH);
      const ys = G.syT.slice(), g = ys.length > 1 ? ys[1] - ys[0] : 40;
      try {
        if (m === "musicman") musicman(x, ys, g, col); else if (m === "ibanez") ibanez(x, ys, g); else if (m === "rick") rick(x, ys, g, col); else fender(x, ys, g, col);
      } catch (e) { /* cosmetic */ }
      // the neck end always stays on top of the body hardware
      if (neckMask) { x.setTransform(SS, 0, 0, SS, -X0 * SS, 0); x.globalCompositeOperation = "destination-out"; x.drawImage(neckMask, 0, 0, 1600, o.TH); x.globalCompositeOperation = "source-over"; }
      cache.c = c; cache.key = key;
    }
    ctx.drawImage(cache.c, X0, 0, X1 - X0, o.TH);
    return true;
  }

  /* 4.0 lower (fretting) panel: the body corner by the neck heel gets the same maker's guard + neck pickup */
  let gBot = null;
  (function () { const im = new Image(); im.onload = () => { gBot = im; cacheB.key = ""; }; im.src = "img33/guard_bot.png?v=4.0"; })();
  const cacheB = { c: null, key: "" };
  function drawBot(ctx, o) {
    const m = model(), n = o.n, G = o.G;
    if (!wants(n)) return false;
    const col = hex(o.look.guard) || ((!o.look.body && (!o.look.bassFinish || o.look.bassFinish === "shell")) ? [43,46,53] : hex(DEFG[m]));
    const key = [m, n, col.join(","), G.syB.map((v) => v.toFixed(1)).join(","), !!gBot].join("|");
    if (!cacheB.c || cacheB.key !== key) {
      const BW = 260, c = cacheB.c || document.createElement("canvas"); c.width = BW * SS; c.height = o.BH * SS;
      const x = c.getContext("2d"); x.setTransform(SS, 0, 0, SS, 0, 0); x.clearRect(0, 0, BW, o.BH);
      const ys = G.syB.slice(), g = ys.length > 1 ? ys[1] - ys[0] : 23;
      try {
        if (m !== "ibanez" && gBot) {
          const t = document.createElement("canvas"); t.width = BW; t.height = o.BH; const tx = t.getContext("2d");
          tx.drawImage(gBot, 0, 0, BW, o.BH); tx.globalCompositeOperation = "source-in";
          const gr = tx.createLinearGradient(0, 0, BW, o.BH); gr.addColorStop(0, rgb(col, 1.03)); gr.addColorStop(1, rgb(col, 0.88)); tx.fillStyle = gr; tx.fillRect(0, 0, BW, o.BH);
          x.save(); x.filter = "blur(3px)"; x.globalAlpha = 0.5; x.drawImage(t, 3, 4); x.restore();
          x.drawImage(t, 0, 0);
        }
        const y0 = ys[0] - g * 0.9, y1 = ys[ys.length - 1] + g * 0.9, cx = 154;
        if (m === "ibanez") { blackBody(x, cx - 17, y0, 34, y1 - y0, 12, true); x.strokeStyle = "rgba(0,0,0,.45)"; x.lineWidth = 0.8; x.beginPath(); x.moveTo(cx, y0 + 9); x.lineTo(cx, y1 - 9); x.stroke(); }
        else if (m === "rick") { chromeBody(x, cx - 15, y0, 30, y1 - y0, 12); [-7, 7].forEach((d) => { x.fillStyle = "#16181c"; rr(x, cx + d - 2, y0 + 11, 4, y1 - y0 - 22, 2); x.fill(); }); }
        // 4.6: fender P/J has no pickup by the neck heel (the J lives at the bridge) - plain guard there
      } catch (e) { /* cosmetic */ }
      cacheB.c = c; cacheB.key = key;
    }
    ctx.drawImage(cacheB.c, 0, o.BOT, 260, o.BH);
    return true;
  }
  window.XBassPick40 = { wants: wants, draw: draw, drawBot: drawBot };
})();
