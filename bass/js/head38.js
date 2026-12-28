/* X-BASS 3.8 hardware: per-model headstocks (Fender / Music Man / Ibanez / Rickenbacker), cloverleaf & butterfly
   tuning keys in the real 4-in-line / 3+1 / 2+2 ... arrangements for 4, 5 and 6 strings, string routing nut -> post,
   and a matching 4/5/6-saddle bridge. One canvas painter feeds both the playing stage and the Tuner page.
   Canonical headstock space: nut at x=0, neck centre y=0, neck edges y=+-57 (stage px), headstock grows to +x. */
(function () {
  "use strict";
  /* 4.0 sculpted silhouettes: Fender swooping scroll with the stepped notch + lower bulb, compact StingRay with the flat
     angled treble edge and tucked lower ear, sharp angular Ibanez SR with a pointed bevelled tip, Rickenbacker cresting wave */
  const PATHS = {
    fender: "M0,-57 C10,-57 16,-60 24,-66 C30,-70 40,-71 54,-71 L292,-71 C314,-71 328,-62 332,-45 C335,-30 329,-13 317,-5 C307,2 301,12 305,25 C309,38 320,47 320,63 C320,84 301,99 275,100 C246,101 216,93 188,82 C152,69 114,63 80,63 C52,63 30,60 0,57 Z",
    musicman: "M0,-57 C10,-58 18,-64 28,-70 C44,-80 72,-83 112,-83 C152,-83 188,-79 208,-69 C224,-61 230,-49 228,-37 L214,42 C208,72 190,94 160,100 C130,106 102,101 86,92 C70,82 56,67 36,62 C22,59 10,57 0,57 Z",
    ibanez: "M0,-57 C14,-58 26,-62 40,-68 L66,-77 L214,-77 C226,-77 234,-73 242,-67 L284,-34 C292,-27 292,-17 286,-10 L234,72 C227,83 217,100 200,100 L78,100 C63,100 51,93 41,85 L22,67 C14,60 8,57 0,57 Z",
    rick: "M0,-57 C14,-57 24,-62 34,-70 C52,-82 80,-76 108,-70 C140,-64 168,-86 196,-102 C226,-118 262,-110 280,-86 C296,-64 300,-30 300,0 C300,30 296,64 280,86 C262,110 226,118 196,102 C168,86 140,64 108,70 C80,76 52,82 34,70 C24,62 14,57 0,57 Z"
  };
  // pegs per side [top, bottom] and post x positions (top row: lowest string nearest the nut; bottom row: highest string nearest the nut)
  const LAY = {
    fender: { 4: [4, 0], 5: [4, 1], 6: [4, 2], top: { 4: [58, 112, 166, 220] }, bot: { 1: [270], 2: [232, 284] }, key: "clover", name: "Fender" },
    musicman: { 4: [3, 1], 5: [4, 1], 6: [4, 2], top: { 3: [62, 114, 166], 4: [52, 96, 140, 184] }, bot: { 1: [116], 2: [96, 152] }, key: "clover", name: "Music Man" },
    ibanez: { 4: [2, 2], 5: [3, 2], 6: [3, 3], top: { 2: [76, 140], 3: [62, 116, 170] }, bot: { 2: [80, 144], 3: [66, 120, 174] }, key: "fly", name: "Ibanez" },
    rick: { 4: [2, 2], 5: [3, 2], 6: [3, 3], top: { 2: [160, 236], 3: [140, 196, 252] }, bot: { 2: [160, 236], 3: [140, 196, 252] }, key: "fly", name: "Rickenbacker" }
  };
  const PY = 52, PYB = 74, KY = 90, KYB = 112;   // post / key distance from the neck centre (top, bottom)
  function P() { return window.XBassPrefs33 || {}; }
  function model() { const p = P(); const m = p.maker || p.hs || "fender"; return LAY[m] ? m : "fender"; }
  function count(n) { n = +n; return n === 5 || n === 6 ? n : 4; }
  function label(m, n) { const L = LAY[m] || LAY.fender, s = L[count(n)]; return s[1] ? s[0] + "+" + s[1] : s[0] + " in line"; }
  /* posts for n strings; string ys (canonical) -> [{s, side, x, y, kx, ky}] */
  function layout(m, n) {
    const L = LAY[m] || LAY.fender, s = L[count(n)], out = [];
    const tx = L.top[s[0]], bx = s[1] ? L.bot[s[1]] : [];
    // 4.1 Rickenbacker 3+3 / 3+2: the posts follow the cresting-wave edge inward so strings fan cleanly (no post crossings)
    const fan = m === "rick" ? 9 : 0;
    // the wide cresting-wave head would hide the keys: on the Rick they stand out past its edge (as on the real 4003)
    const kT = m === "rick" ? 132 : KY, kB = m === "rick" ? 132 : KYB;
    for (let k = 0; k < s[0]; k++) out.push({ s: k, side: -1, x: tx[k], y: -PY + fan * k, kx: tx[k], ky: -kT });
    for (let k = 0; k < s[1]; k++) out.push({ s: count(n) - 1 - k, side: 1, x: bx[k], y: PYB - fan * k, kx: bx[k], ky: kB });
    return out.sort((a, b) => a.s - b.s);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hex(c) { const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); if (!m) return null; const v = parseInt(m[1], 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  function rgb(c, k, a) { return "rgba(" + c.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(",") + "," + (a == null ? 1 : a) + ")"; }
  function headColor(look) {
    look = look || {};
    // 4.1: with no neck colour picked the headstock is the model's real natural wood (maple / dark satin / walnut-maple)
    const NAT = { fender: "#d8a45e", musicman: "#d39c58", ibanez: "#4a3426", rick: "#c98c4e" };
    const m = model();
    if (m === "fender" && !look.neck && !look.matchHead) return hex(NAT.fender);
    const body = look.body || "#8f1828", neck = look.neck || NAT[m] || "#d8a45e";
    return hex(look.matchHead ? (look.body || look.neck || body) : neck) || hex(NAT.fender);
  }
  const HW = { chrome: ["#f7f9fc", "#c9cfd8", "#7d858f", "#3a4048"], black: ["#8a8f98", "#3b3f46", "#1d2026", "#08090b"] };
  function hwOf(m) { return m === "ibanez" ? HW.black : HW.chrome; }
  /* ---------- painters (current transform = canonical space) ---------- */
  function metalGrad(x, x0, y0, x1, y1, C) {
    const g = x.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, C[2]); g.addColorStop(0.28, C[0]); g.addColorStop(0.5, C[1]); g.addColorStop(0.78, C[3]); g.addColorStop(1, C[2]);
    return g;
  }
  function cloverPath(x, w, h) {
    // classic 4-lobe cloverleaf, key axis along +y (outward), centred at 0
    x.beginPath();
    x.moveTo(-3.2, -h * 0.55);
    x.bezierCurveTo(-w * 0.18, -h * 0.62, -w * 0.52, -h * 0.66, -w * 0.5, -h * 0.18);
    x.bezierCurveTo(-w * 0.62, -h * 0.02, -w * 0.62, h * 0.36, -w * 0.4, h * 0.46);
    x.bezierCurveTo(-w * 0.2, h * 0.58, -w * 0.06, h * 0.5, 0, h * 0.4);
    x.bezierCurveTo(w * 0.06, h * 0.5, w * 0.2, h * 0.58, w * 0.4, h * 0.46);
    x.bezierCurveTo(w * 0.62, h * 0.36, w * 0.62, -h * 0.02, w * 0.5, -h * 0.18);
    x.bezierCurveTo(w * 0.52, -h * 0.66, w * 0.18, -h * 0.62, 3.2, -h * 0.55);
    x.closePath();
  }
  function flyPath(x, w, h) {
    // modern butterfly / elephant-ear key: two swept wings
    x.beginPath();
    x.moveTo(-3, -h * 0.55);
    x.bezierCurveTo(-w * 0.3, -h * 0.5, -w * 0.56, -h * 0.1, -w * 0.5, h * 0.24);
    x.bezierCurveTo(-w * 0.44, h * 0.52, -w * 0.14, h * 0.56, 0, h * 0.44);
    x.bezierCurveTo(w * 0.14, h * 0.56, w * 0.44, h * 0.52, w * 0.5, h * 0.24);
    x.bezierCurveTo(w * 0.56, -h * 0.1, w * 0.3, -h * 0.5, 3, -h * 0.55);
    x.closePath();
  }
  function drawKey(x, p, kind, C, hot) {
    const dir = p.side;                       // -1 = top edge (key points up), +1 = bottom edge
    x.save(); x.translate(p.kx, p.ky); if (dir < 0) x.scale(1, -1);
    // shaft from the gear housing under the headstock to the key
    x.fillStyle = metalGrad(x, -3.5, 0, 3.5, 0, C);
    x.fillRect(-3.2, -(p.ky * dir - Math.abs(p.y)) , 6.4, (p.ky * dir - Math.abs(p.y)) - 8);
    // soft contact shadow of the key on the backdrop
    x.save(); x.translate(3, 5); x.globalAlpha = 0.5; x.filter = "blur(3px)"; x.fillStyle = "#000"; (kind === "fly" ? flyPath : cloverPath)(x, 36, 31); x.fill(); x.restore();
    const w = 36, h = 31;   // 4.9: real cloverleaf proportion vs the 0.74 headstock (was 30x26 - read as tiny blobs)
    (kind === "fly" ? flyPath : cloverPath)(x, w, h);
    const g = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, C[0]); g.addColorStop(0.35, C[1]); g.addColorStop(0.55, C[2]); g.addColorStop(0.8, C[1]); g.addColorStop(1, C[3]);
    x.fillStyle = g; x.fill();
    x.lineWidth = 1.1; x.strokeStyle = "rgba(0,0,0,.7)"; x.stroke();
    // 4.9 pressed-steel dish: darker rim falling off toward the edge, bright centre (real stamped cloverleaf)
    { const dg = x.createRadialGradient(-2, -2, 2, 0, 0, w * 0.6); dg.addColorStop(0, "rgba(255,255,255,.18)"); dg.addColorStop(0.7, "rgba(0,0,0,0)"); dg.addColorStop(1, "rgba(0,0,0,.35)"); x.save(); x.clip(); x.fillStyle = dg; x.fillRect(-w, -h, 2 * w, 2 * h); x.restore(); }
    // 4.1 brushed metal: fine concentric turning marks + a sharp environment reflection band
    x.save(); x.clip();
    for (let r = 2; r < 20; r += 1.1) { x.beginPath(); x.arc(-1, -2, r, 0, 7); x.lineWidth = 0.45; x.strokeStyle = r % 2.2 < 1.1 ? "rgba(255,255,255,.09)" : "rgba(0,0,0,.08)"; x.stroke(); }
    const rb = x.createLinearGradient(-w / 2, h / 2, w / 2, -h / 2); rb.addColorStop(0.44, "rgba(255,255,255,0)"); rb.addColorStop(0.5, "rgba(255,255,255,.5)"); rb.addColorStop(0.56, "rgba(255,255,255,0)");
    x.fillStyle = rb; x.fillRect(-w, -h, 2 * w, 2 * h);
    x.restore();
    // embossed rim + specular
    x.save(); x.clip(); x.lineWidth = 2.2; x.strokeStyle = "rgba(255,255,255,.35)"; x.translate(-0.8, -0.8); (kind === "fly" ? flyPath : cloverPath)(x, w - 3, h - 3); x.stroke(); x.restore();
    x.fillStyle = "rgba(255,255,255,.75)"; x.beginPath(); x.ellipse(-w * 0.22, h * 0.1, 4, 1.6, -0.6, 0, 7); x.fill();
    // gear housing peeking out from under the headstock edge (cast metal with a parting line)
    const hy0 = -(p.ky * dir - Math.abs(p.y)) + 2;
    x.save(); x.fillStyle = metalGrad(x, -9, 0, 9, 0, C); x.beginPath(); x.roundRect ? x.roundRect(-9, hy0, 18, 10, 2.5) : x.rect(-9, hy0, 18, 10); x.fill();
    x.strokeStyle = "rgba(0,0,0,.45)"; x.lineWidth = 0.7; x.stroke(); x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(-7, hy0 + 1.5, 14, 1); x.restore();
    // collar
    x.fillStyle = metalGrad(x, -5, 0, 5, 0, C); x.beginPath(); x.roundRect ? x.roundRect(-5, -h * 0.66, 10, 6, 2) : x.rect(-5, -h * 0.66, 10, 6); x.fill();
    if (hot) { x.lineWidth = 2.4; x.strokeStyle = "#ff2a3c"; x.shadowColor = "rgba(255,40,60,.9)"; x.shadowBlur = 8; (kind === "fly" ? flyPath : cloverPath)(x, w + 6, h + 6); x.stroke(); x.shadowBlur = 0; }
    x.restore();
  }
  function drawPost(x, p, C, hot) {
    x.save(); x.translate(p.x, p.y);
    // drop shadow on the headstock face
    x.save(); x.globalAlpha = 0.45; x.filter = "blur(2.5px)"; x.fillStyle = "#000"; x.beginPath(); x.arc(2.5, 3.5, 12, 0, 7); x.fill(); x.restore();
    // bushing / washer
    let g = x.createRadialGradient(-4, -4, 1, 0, 0, 12.5);
    g.addColorStop(0, C[0]); g.addColorStop(0.55, C[1]); g.addColorStop(0.85, C[2]); g.addColorStop(1, C[3]);
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 12, 0, 7); x.fill();
    x.lineWidth = 0.8; x.strokeStyle = "rgba(0,0,0,.5)"; x.stroke();
    for (let a = 0; a < 6.28; a += 0.26) { x.beginPath(); x.moveTo(Math.cos(a) * 10.6, Math.sin(a) * 10.6); x.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); x.lineWidth = 0.6; x.strokeStyle = a % 0.52 < 0.26 ? "rgba(0,0,0,.35)" : "rgba(255,255,255,.3)"; x.stroke(); }
    // string wraps (wound steel coils around the post)
    for (let r = 9.6; r > 6; r -= 1.25) {
      x.beginPath(); x.arc(0, 0, r, 0, 7); x.lineWidth = 1.3; x.strokeStyle = hot ? "#ff5a64" : "#d9dee6"; x.stroke();
      x.beginPath(); x.arc(0.4, 0.5, r, 0.2, 2.4); x.lineWidth = 0.7; x.strokeStyle = "rgba(0,0,0,.45)"; x.stroke();
    }
    // post top with string slot
    g = x.createRadialGradient(-1.8, -1.8, 0.5, 0, 0, 5.6);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, C[1]); g.addColorStop(1, C[2]);
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 5.4, 0, 7); x.fill();
    x.strokeStyle = "rgba(0,0,0,.55)"; x.lineWidth = 1.3; x.beginPath(); x.moveTo(-3.6, 1.2); x.lineTo(3.6, -1.2); x.stroke();
    x.restore();
  }
  let noise = null;
  function noisePat(x) {
    if (!noise) {
      noise = document.createElement("canvas"); noise.width = noise.height = 96;
      const n = noise.getContext("2d"), d = n.createImageData(96, 96);
      for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 60; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      n.putImageData(d, 0, 0);
    }
    return x.createPattern(noise, "repeat");
  }
  /* 4.1 macro wood: long flowing grain lines, medullary flecks, open pores (dark satin) or flame figure (maple),
     baked once per model + colour into a texture that is multiplied into the painted face */
  const grainC = {};
  function grain(m, hc) {
    const key = m + hc.join(","); if (grainC[key]) return grainC[key];
    const c = document.createElement("canvas"); c.width = 720; c.height = 480; const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, 720, 480);
    let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const dark = m === "ibanez", rick = m === "rick";
    const lines = dark ? 150 : 110;
    for (let i = 0; i < lines; i++) {
      const y0 = R() * 520 - 20, amp = 3 + R() * (rick ? 14 : 9), fr = 0.004 + R() * 0.008, ph = R() * 6.3;
      const a = dark ? 0.1 + R() * 0.22 : 0.05 + R() * (rick ? 0.2 : 0.13);
      x.strokeStyle = "rgba(" + (dark ? "20,12,8," : "120,70,30,") + a.toFixed(3) + ")"; x.lineWidth = 0.6 + R() * (rick ? 2.6 : 1.6);
      x.beginPath();
      for (let xx = -10; xx <= 730; xx += 12) { const y = y0 + Math.sin(xx * fr + ph) * amp + Math.sin(xx * fr * 3.1 + ph * 2) * amp * 0.25; xx < 0 ? x.moveTo(xx, y) : x.lineTo(xx, y); }
      x.stroke();
    }
    if (!dark && !rick) for (let i = 0; i < 26; i++) { // faint flame / birdseye figure in the maple
      const cx = R() * 720, cy = R() * 480, r = 1 + R() * 2.2; x.fillStyle = "rgba(140,80,35,.16)"; x.beginPath(); x.ellipse(cx, cy, r * 1.6, r, 0, 0, 7); x.fill();
    }
    for (let i = 0; i < (dark ? 2600 : 900); i++) { // pores / flecks
      x.fillStyle = dark ? "rgba(8,5,3," + (0.15 + R() * 0.35).toFixed(2) + ")" : "rgba(110,60,25," + (0.05 + R() * 0.12).toFixed(2) + ")";
      x.fillRect(R() * 720, R() * 480, 1 + R() * (dark ? 4 : 2.5), 0.7);
    }
    return (grainC[key] = c);
  }
  /* full headstock: keys (under), shadow, painted wood face with gloss + bevel, nut, strings nut->post, posts */
  function paintHead(x, o) {
    const m = o.model, C = hwOf(m), kind = LAY[m].key, pegs = layout(m, o.n), path = new Path2D(PATHS[m]);
    const hc = o.color;
    pegs.forEach((p) => drawKey(x, p, kind, C, o.hot === p.s));
    if (!o.flat) {
      x.save(); x.filter = "blur(9px)"; x.globalAlpha = 0.6; x.translate(7, 11); x.fillStyle = "#000"; x.fill(path); x.restore();
      x.save(); x.translate(1.4, 2.6); x.fillStyle = rgb(hc, 0.3); x.fill(path); x.restore();
    }
    x.save(); x.clip(path);
    let g = x.createLinearGradient(0, -100, 0, 104);
    g.addColorStop(0, rgb(hc, 0.78)); g.addColorStop(0.22, rgb(hc, 1.06)); g.addColorStop(0.55, rgb(hc, 1.0)); g.addColorStop(1, rgb(hc, 0.7));
    x.fillStyle = g; x.fillRect(-10, -120, 360, 240);
    x.globalAlpha = 0.05; x.globalCompositeOperation = "overlay"; x.fillStyle = noisePat(x); x.fillRect(-10, -120, 360, 240);
    x.globalCompositeOperation = "multiply"; x.globalAlpha = m === "ibanez" ? 0.85 : 0.9; x.drawImage(grain(m, hc), -10, -120, 360, 240);
    x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
    // lacquer depth: a deep amber/clear-coat body tone pooling toward the lower edge
    g = x.createRadialGradient(130, -30, 20, 130, -10, 230);
    g.addColorStop(0, "rgba(255,240,210,0)"); g.addColorStop(1, m === "ibanez" ? "rgba(0,0,0,.28)" : "rgba(90,40,10,.22)");
    x.fillStyle = g; x.fillRect(-10, -120, 360, 240);
    // clear-coat gloss: broad soft sheen + a crisp highlight streak
    g = x.createLinearGradient(40, -90, 150, 90);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.42, "rgba(255,255,255,.16)"); g.addColorStop(0.5, "rgba(255,255,255,.34)"); g.addColorStop(0.58, "rgba(255,255,255,.12)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.globalAlpha = m === "ibanez" ? 0.45 : 1; x.fillStyle = g; x.fillRect(-10, -120, 360, 240); x.globalAlpha = 1;
    if (m === "rick") {
      // neck-through laminate: darker centre stripe with pale glue lines running through the headstock
      x.fillStyle = rgb(hc, 0.55); x.fillRect(-10, -7, 360, 14);
      x.fillStyle = "rgba(255,240,215,.35)"; x.fillRect(-10, -8, 360, 1.4); x.fillRect(-10, 6.6, 360, 1.4);
    }
    if (m === "ibanez") { x.globalAlpha = 0.09; x.globalCompositeOperation = "overlay"; x.fillStyle = noisePat(x); x.fillRect(-10, -120, 360, 240); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; }
    // near-nut darkening where the neck meets the headstock + rim light / bevel
    g = x.createLinearGradient(0, 0, 34, 0); g.addColorStop(0, "rgba(0,0,0,.22)"); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, -120, 40, 240);
    // 4.1 rounded-over bevel: the face edge rolls off - lit from upper-left, falling into shadow lower-right
    x.save(); x.lineWidth = 16;
    g = x.createLinearGradient(0, -110, 60, 110); g.addColorStop(0, "rgba(255,248,232,.30)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,.42)");
    x.strokeStyle = g; x.stroke(path); x.restore();
    // sculpted edge: dark inner bevel, then a crisp lacquer rim light on the upper-left facing edges
    x.lineWidth = 9; x.strokeStyle = "rgba(0,0,0,.26)"; x.stroke(path);
    x.lineWidth = 3.5; x.strokeStyle = "rgba(0,0,0,.22)"; x.save(); x.translate(1.5, 2); x.stroke(path); x.restore();
    x.translate(-1.2, -1.6); x.lineWidth = 2.4; x.strokeStyle = m === "ibanez" ? "rgba(255,255,255,.22)" : "rgba(255,255,255,.42)"; x.stroke(path);
    x.restore();
    if (m === "fender") {
      x.save();
      x.fillStyle = "rgba(42, 24, 12, .82)";
      x.font = "700 15px Georgia, 'Times New Roman', serif";
      x.textAlign = "center";
      x.fillText("Fender", 168, -18);
      x.font = "600 9px Georgia, 'Times New Roman', serif";
      x.fillText("JAZZ BASS", 168, -6);
      x.restore();
    }
    // outer edge thickness (the headstock's side wall catches a thin dark line below / right)
    if (m === "rick") {
      // classic white triangular truss-rod cover with two screws
      x.save(); x.translate(10, 0);
      x.save(); x.filter = "blur(2px)"; x.globalAlpha = 0.5; x.fillStyle = "#000"; x.beginPath(); x.moveTo(2, -27); x.lineTo(64, 2); x.lineTo(2, 31); x.closePath(); x.fill(); x.restore();
      let tg = x.createLinearGradient(0, -26, 0, 26); tg.addColorStop(0, "#ffffff"); tg.addColorStop(1, "#d9d6cc");
      x.fillStyle = tg; x.beginPath(); x.moveTo(0, -26); x.quadraticCurveTo(-2, -28, 2, -26); x.lineTo(60, -1.5); x.quadraticCurveTo(63, 0, 60, 1.5); x.lineTo(2, 26); x.quadraticCurveTo(-2, 28, 0, 24); x.closePath(); x.fill();
      x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 1; x.stroke();
      [[10, -15], [10, 15]].forEach((q) => { const sg = x.createRadialGradient(q[0] - 1, q[1] - 1, 0.4, q[0], q[1], 3.2); sg.addColorStop(0, "#fff"); sg.addColorStop(1, "#7d858f"); x.fillStyle = sg; x.beginPath(); x.arc(q[0], q[1], 3, 0, 7); x.fill(); });
      x.restore();
    }
    x.lineWidth = 1.1; x.strokeStyle = rgb(hc, 0.38); x.stroke(path);
    // bone nut
    g = x.createLinearGradient(-4, 0, 6, 0); g.addColorStop(0, "#cfc2a8"); g.addColorStop(0.45, "#fbf6ea"); g.addColorStop(1, "#bfb196");
    x.fillStyle = g; x.fillRect(-4, -59, 9, 118);
    x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(5, -59, 1.5, 118);
    // strings: nut -> post (shadow, steel body, specular)
    const ys = o.ys;
    pegs.forEach((p) => {
      const y0 = ys[p.s], th = (o.gauge && o.gauge[p.s]) || 2;
      const ex = p.x - 6.5 * Math.sign(p.x) * 0.2, ey = p.y - p.side * 7.4;
      const hot = o.hot === p.s;
      if (o.skipStrings) return;
      x.lineCap = "round";
      x.strokeStyle = "rgba(0,0,0,.4)"; x.lineWidth = th * 1.15; x.beginPath(); x.moveTo(2, y0 + 3); x.lineTo(ex + 2, ey + 3); x.stroke();
      x.strokeStyle = hot ? "#ff2a3c" : "#c3c9d2"; x.lineWidth = th; x.beginPath(); x.moveTo(-6, y0); x.lineTo(ex, ey); x.stroke();
      x.strokeStyle = hot ? "rgba(255,190,190,.8)" : "rgba(255,255,255,.7)"; x.lineWidth = th * 0.35; x.beginPath(); x.moveTo(-6, y0 - th * 0.22); x.lineTo(ex, ey - th * 0.22); x.stroke();
    });
    pegs.forEach((p) => drawPost(x, p, C, o.hot === p.s));
    // string retainer (Fender round tree on the D/G strings, Music Man bar) - chrome, sitting on the strings
    if ((m === "fender" || m === "musicman") && pegs.length >= 4 && !o.skipStrings) {
      const nn = pegs.length, a = pegs[nn - 2], b = pegs[nn - 1];
      const tx = m === "fender" ? 118 : 128;
      const yAt = (p) => { const y0 = ys[p.s], ey = p.y - p.side * 7.4; return y0 + (ey - y0) * clamp(tx / p.x, 0, 1); };
      if (a.side < 0 && b.side < 0 && b.x > tx && a.x > tx) {
        const ya = yAt(a), yb = yAt(b), cy = (ya + yb) / 2;
        x.save(); x.filter = "blur(2px)"; x.globalAlpha = 0.5; x.fillStyle = "#000"; x.beginPath(); x.ellipse(tx + 2.5, cy + 3.5, m === "fender" ? 8 : 6, Math.abs(yb - ya) / 2 + 6, 0, 0, 7); x.fill(); x.restore();
        const gg = x.createRadialGradient(tx - 2, cy - 3, 1, tx, cy, 10); gg.addColorStop(0, "#ffffff"); gg.addColorStop(0.5, C[1]); gg.addColorStop(1, C[3]);
        x.fillStyle = gg; x.beginPath();
        if (m === "fender") x.arc(tx, cy, 7.5, 0, 7); else x.roundRect ? x.roundRect(tx - 5, Math.min(ya, yb) - 5, 10, Math.abs(yb - ya) + 10, 4) : x.rect(tx - 5, Math.min(ya, yb) - 5, 10, Math.abs(yb - ya) + 10);
        x.fill(); x.strokeStyle = "rgba(0,0,0,.5)"; x.lineWidth = 0.8; x.stroke();
        x.fillStyle = "#2a2e35"; x.beginPath(); x.arc(tx, cy, 1.8, 0, 7); x.fill();
      }
    }
    return pegs;
  }
  /* ---------- playing stage ---------- */
  const cache = { bot: null, botKey: "", top: null, topKey: "" };
  const SS = 3;   // offscreen supersampling (4.9: 3x for crisp keys / posts on 3x iPhones)
  function sample(src, sx, sy) {
    try { const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d"); x.drawImage(src, sx, sy, 1, 1, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return "rgb(" + d[0] + "," + d[1] + "," + d[2] + ")"; } catch (e) { return "#0e1420"; }
  }
  function stageBot(G, look, n, bgBot, botH) {
    const m = model(), hc = headColor(look), CY = (G.boardTopB + G.boardBotB) / 2;
    const key = [m, n, hc.join(","), look.theme || "", G.syB.join(",")].join("|");
    if (cache.bot && cache.botKey === key) return cache.bot;
    const X0 = Math.floor(G.nut) - 6, w = 1600 - X0;
    const c = document.createElement("canvas"); c.width = w * SS; c.height = botH * SS;
    const x = c.getContext("2d"); x.scale(SS, SS);
    // studio backdrop matching the photo (sampled from the tinted panel just left of the nut)
    /* Leave the headstock canvas transparent so the brick wall continues behind it. */
    x.clearRect(0, 0, w, botH);
    // keep the photo's neck (left of the nut) and blend into it
    x.save(); x.translate(G.nut - X0, CY);
    x.save(); x.beginPath(); x.rect(-4, -CY, w, botH); x.clip();
    const ys = G.syB.map((v) => v - CY), gauge = G.thB.slice();
    // 4.2: the Rickenbacker crest (300 px) ran past the 281 px left of the frame - compacted along the head so the tip,
    // posts and keys sit cleanly inside the playing screen (strings still meet the nut exactly)
    if (m === "rick") x.scale((1600 - G.nut - 30) / 300, 1);
    // 4.9: the whole headstock + tuning keys drawn at 0.74 about the nut so the keys never clip on the panel edges;
    // string positions are pre-scaled so the strings still meet the nut exactly
    const HK = 0.78; x.scale(HK, HK);
    paintHead(x, { model: m, n: n, color: hc, ys: ys.map((v) => v / HK), gauge: gauge.map((v) => v / HK), flat: true });
    x.restore(); x.restore();
    cache.bot = { c: c, x0: X0, w: w }; cache.botKey = key;
    return cache.bot;
  }
  /* bridge: chrome (black on Ibanez) base plate with one barrel saddle per string, aligned to the live strings */
  function stageTop(G, n, TH) {
    const m = model(), C = hwOf(m);
    const key = [m, n, G.syT.join(",")].join("|");
    if (cache.top && cache.topKey === key) return cache.top;
    const X0 = 380, X1 = 560, w = X1 - X0, ys = G.syT, sp = n > 1 ? ys[1] - ys[0] : 40;
    const c = document.createElement("canvas"); c.width = w * SS; c.height = TH * SS;
    const x = c.getContext("2d"); x.scale(SS, SS); x.translate(-X0, 0);
    const top = Math.min(104, ys[0] - sp * 0.85), L = 392, R = 548, BT = G.bridgeT;
    const plate = new Path2D(); plate.roundRect ? plate.roundRect(L, top, R - L, TH - top + 12, 7) : plate.rect(L, top, R - L, TH - top + 12);
    x.save(); x.filter = "blur(8px)"; x.globalAlpha = 0.55; x.translate(6, 9); x.fillStyle = "#000"; x.fill(plate); x.restore();
    let g = x.createLinearGradient(L, 0, R, 0);
    g.addColorStop(0, C[2]); g.addColorStop(0.08, C[0]); g.addColorStop(0.16, C[1]); g.addColorStop(0.6, C[1]); g.addColorStop(0.9, C[2]); g.addColorStop(1, C[3]);
    x.fillStyle = g; x.fill(plate);
    // brushed finish
    x.save(); x.clip(plate); x.globalAlpha = 0.06; x.fillStyle = noisePat(x); x.fillRect(L, top, R - L, TH);
    // 4.3 brushed micro-grain: hundreds of hairline scratches along the plate (cached, free at runtime)
    for (let k = 0, sd = 11; k < 260; k++) { sd = (sd * 16807) % 2147483647; const yy = top + (sd / 2147483647) * (TH - top); sd = (sd * 16807) % 2147483647; const xx = L + (sd / 2147483647) * (R - L); x.globalAlpha = 0.05 + (k % 5) * 0.025; x.strokeStyle = k % 2 ? "#ffffff" : "#000000"; x.lineWidth = 0.4; x.beginPath(); x.moveTo(xx - 30, yy); x.lineTo(xx + 30, yy); x.stroke(); }
    x.globalAlpha = 1; x.lineWidth = 2.4; x.strokeStyle = "rgba(255,255,255,.45)"; x.translate(-1, -1); x.stroke(plate); x.restore();
    x.lineWidth = 1; x.strokeStyle = "rgba(0,0,0,.6)"; x.stroke(plate);
    // rear lip (string-through holes) and mounting screws
    g = x.createLinearGradient(L, 0, L + 16, 0); g.addColorStop(0, C[3]); g.addColorStop(0.4, C[0]); g.addColorStop(1, C[2]);
    x.fillStyle = g; x.fillRect(L + 1, top + 2, 15, TH - top);
    function screw(sx, sy, r) {
      const q = x.createRadialGradient(sx - r * 0.3, sy - r * 0.3, 0.5, sx, sy, r);
      q.addColorStop(0, "#fff"); q.addColorStop(0.5, C[1]); q.addColorStop(1, C[3]);
      x.fillStyle = q; x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill();
      x.strokeStyle = "rgba(0,0,0,.6)"; x.lineWidth = 1.1; x.beginPath(); x.moveTo(sx - r * 0.7, sy + r * 0.2); x.lineTo(sx + r * 0.7, sy - r * 0.2); x.moveTo(sx - r * 0.2, sy - r * 0.7); x.lineTo(sx + r * 0.2, sy + r * 0.7); x.stroke();
    }
    screw(R - 13, top + 13, 5.2);
    const sw = Math.min(34, sp * 0.84);
    for (let i = 0; i < n; i++) {
      const y = ys[i], th = (G.thT && G.thT[i]) || 2;
      // intonation screw + spring from the rear lip to the saddle
      x.fillStyle = metalGrad(x, 0, y - 2.4, 0, y + 2.4, C); x.fillRect(L + 14, y - 2.2, 34, 4.4);
      x.strokeStyle = "rgba(20,22,28,.75)"; x.lineWidth = 1;
      for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(L + 30 + k * 2.6, y - 3.6); x.lineTo(L + 31.5 + k * 2.6, y + 3.6); x.stroke(); }
      screw(L + 8, y, 4.2);
      // saddle block: knurled barrel with two height screws
      const sx0 = L + 48, sx1 = BT + 3, sy0 = y - sw / 2;
      x.save(); x.filter = "blur(2.5px)"; x.globalAlpha = 0.55; x.fillStyle = "#000"; x.fillRect(sx0 + 3, sy0 + 4, sx1 - sx0, sw); x.restore();
      g = x.createLinearGradient(0, sy0, 0, sy0 + sw);
      g.addColorStop(0, C[2]); g.addColorStop(0.2, C[0]); g.addColorStop(0.45, C[1]); g.addColorStop(0.75, C[2]); g.addColorStop(1, C[3]);
      x.fillStyle = g; x.beginPath(); x.roundRect ? x.roundRect(sx0, sy0, sx1 - sx0, sw, 3) : x.rect(sx0, sy0, sx1 - sx0, sw); x.fill();
      x.strokeStyle = "rgba(0,0,0,.55)"; x.lineWidth = 0.8; x.stroke();
      // 4.3 cast saddle micro-grain: fine sand-cast stipple + a crisp machined edge highlight
      x.save(); x.beginPath(); x.rect(sx0, sy0, sx1 - sx0, sw); x.clip();
      for (let k = 0, sd = 31 + i; k < 140; k++) { sd = (sd * 16807) % 2147483647; const px = sx0 + (sd / 2147483647) * (sx1 - sx0); sd = (sd * 16807) % 2147483647; const py = sy0 + (sd / 2147483647) * sw; x.fillStyle = k % 3 ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.35)"; x.fillRect(px, py, 0.7, 0.7); }
      x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = 0.6; x.beginPath(); x.moveTo(sx0 + 2, sy0 + 1); x.lineTo(sx1 - 2, sy0 + 1); x.stroke();
      x.restore();
      x.save(); x.beginPath(); x.rect(sx0 + 4, sy0, 40, sw); x.clip(); x.strokeStyle = "rgba(0,0,0,.22)"; x.lineWidth = 0.8;
      for (let k = sx0 + 5; k < sx0 + 44; k += 2.2) { x.beginPath(); x.moveTo(k, sy0); x.lineTo(k, sy0 + sw); x.stroke(); }
      x.restore();
      [-0.27, 0.27].forEach((f) => { const hx = sx0 + 62, hy = y + f * sw; x.fillStyle = "#16181c"; x.beginPath(); x.arc(hx, hy, Math.min(4, sw * 0.13), 0, 7); x.fill(); x.fillStyle = "rgba(255,255,255,.25)"; x.beginPath(); x.arc(hx - 0.8, hy - 0.8, 1.2, 0, 7); x.fill(); });
      // string groove + ball end, string from the rear lip over the saddle crown
      x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(sx0 + 40, y - th * 0.7, sx1 - sx0 - 40, th * 1.4);
      x.fillStyle = "#b5893a"; x.beginPath(); x.arc(L + 2, y, 3.6, 0, 7); x.fill();
      x.lineCap = "round"; x.strokeStyle = "rgba(0,0,0,.45)"; x.lineWidth = th * 1.1; x.beginPath(); x.moveTo(L + 4, y + 3); x.lineTo(BT, y + 3); x.stroke();
      x.strokeStyle = "#c9cfd8"; x.lineWidth = th; x.beginPath(); x.moveTo(L + 4, y); x.lineTo(BT, y); x.stroke();
      x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = th * 0.35; x.beginPath(); x.moveTo(L + 4, y - th * 0.25); x.lineTo(BT, y - th * 0.25); x.stroke();
    }
    cache.top = { c: c, x0: X0, w: w }; cache.topKey = key;
    return cache.top;
  }
  function drawStage(ctx, o) {
    const G = o.G;
    try {
      const t = stageTop(G, o.n, o.TH);
      ctx.drawImage(t.c, t.x0, 0, t.w, o.TH);
      const b = stageBot(G, o.look, o.n, o.bgBot, o.BH);
      ctx.drawImage(b.c, b.x0, o.BOT, b.w, o.BH);
    } catch (e) { /* hardware overlay is cosmetic */ }
  }
  /* ---------- tuner page: returns an image + peg geometry in tuner SVG space ---------- */
  function tunerArt(o) {
    const m = model(), S = o.S, ox = o.nutX, oy = o.cy, k = 2.4;
    const X0 = -12, Y0 = -162, w = 352, h = 324;
    const c = document.createElement("canvas"); c.width = Math.round(w * S * k); c.height = Math.round(h * S * k);
    const x = c.getContext("2d"); x.scale(S * k, S * k); x.translate(-X0, -Y0);
    const pegs = paintHead(x, { model: m, n: o.n, color: headColor(o.look), ys: o.ys, gauge: o.ys.map((_, i) => 2.6 - i * 0.22), skipStrings: true, hot: -1 });
    return {
      url: c.toDataURL("image/png"), x: ox + X0 * S, y: oy + Y0 * S, w: w * S, h: h * S, model: m,
      pegs: pegs.map((p) => ({ s: p.s, side: p.side, x: ox + p.x * S, y: oy + p.y * S, kx: ox + p.kx * S, ky: oy + p.ky * S, ex: ox + (p.x - 1.3) * S, ey: oy + (p.y - p.side * 7.4) * S }))
    };
  }
  window.XBassHead38 = { model: model, layout: layout, label: label, LAY: LAY, drawStage: drawStage, tunerArt: tunerArt, headColor: headColor };
})();
