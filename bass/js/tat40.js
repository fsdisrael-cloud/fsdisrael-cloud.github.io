/* X-BASS 4.0 tattoo library: 24 high-detail blackwork flash designs (dotwork-shaded ink art) with live search,
   per-zone styles (back of hand / forearm) and 10-finger lettering (left pinky -> right pinky, artist-facing). */
(function () {
  "use strict";
  const TT = window.XBassTat37; if (!TT) return;
  const LIB = [
    ["dragon", "Dragon", "dragon serpent japanese irezumi asian beast fire"], ["lion", "Lion", "lion king leo cat mane beast"],
    ["skull", "Skull", "skull death bone dead punk metal"], ["snake", "Snake", "snake serpent cobra viper"],
    ["wolf", "Wolf", "wolf dog pack howl beast"], ["eagle", "Eagle", "eagle bird hawk wings freedom america"],
    ["crown", "Crown", "crown king queen royal"], ["compass", "Compass", "compass travel north navigation map"],
    ["anchor", "Anchor", "anchor sailor nautical ship sea"], ["lotus", "Lotus", "lotus flower floral zen buddha"],
    ["tribal", "Tribal", "tribal maori polynesian blackwork band"], ["phoenix", "Phoenix", "phoenix bird fire rebirth wings"],
    ["dagger", "Dagger", "dagger knife sword blade"], ["cross", "Cross", "cross faith christian holy"],
    ["star", "Star", "star nautical stars sky north"], ["bolt", "Bolt", "lightning bolt thunder flash electric storm"],
    ["butterfly", "Butterfly", "butterfly moth wings insect"], ["koi", "Koi", "koi fish carp japanese water"],
    ["octopus", "Octopus", "octopus kraken sea tentacle ocean"], ["rose", "Rose", "rose flower floral bloom petal thorn love"],
    ["tiger", "Tiger", "tiger cat beast stripes"], ["geo", "Geometric", "geometric geometry sacred mandala flower of life dotwork"],
    ["wave", "Wave", "wave ocean sea water surf japanese hokusai"], ["clef", "Bass clef", "music note clef bass song melody"]
  ];
  const ids = LIB.map((q) => q[0]);
  const STY = TT.STYLES;
  const keep = STY.filter((s) => ids.indexOf(s.id) < 0);
  STY.length = 0;
  LIB.forEach((q) => STY.push({ id: q[0], name: q[1], short: q[1] === "Geometric" ? "Geo" : q[1] === "Bass clef" ? "Clef" : q[1], k: q[2], art: true }));
  keep.forEach((s) => STY.push(s));
  const img = {}; let left = LIB.length;
  function loaded() {
    if (--left > 0) return;
    if (window.XBassStage33 && XBassStage33.setLook) XBassStage33.setLook({});
    if (window.XBassStudio37 && XBassStudio37.redraw) XBassStudio37.redraw();
  }
  LIB.forEach((q) => { const im = new Image(); im.onload = loaded; im.onerror = loaded; im.src = "img/tat40/" + q[0] + ".webp?v=4.1"; img[q[0]] = im; });
  const tc = {};
  function tinted(id, col) {
    const k = id + "|" + col; if (tc[k]) return tc[k];
    const im = img[id], c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    return (tc[k] = c);
  }
  // 4.1 colour palettes per design [top, bottom, accent] - muted, healed tones (old-school / neo-trad ink)
  const PAL = { dragon: ["#2f6b3a", "#9c2a22", "#c99a2e"], lion: ["#a8742a", "#6e3f1a", "#d4a64a"], skull: ["#b9b2a0", "#5d4a74", "#8a2b2b"],
    snake: ["#3e7a3a", "#b48b2a", "#7a2222"], wolf: ["#55657d", "#2b3a52", "#a7b4c4"], eagle: ["#6e4420", "#c4922a", "#2c4c7a"],
    crown: ["#c49a2a", "#8a2a2a", "#2c4c7a"], compass: ["#2c4c7a", "#9c2a22", "#c49a2a"], anchor: ["#24466e", "#9c2a22", "#c49a2a"],
    lotus: ["#b0456e", "#3e7a5a", "#d48a9a"], tribal: ["#1b2028", "#2a2e36", "#1b2028"], phoenix: ["#c2491f", "#d49a28", "#8a1f1f"],
    dagger: ["#7c8796", "#8a2222", "#c49a2a"], cross: ["#6e4420", "#2c4c7a", "#c49a2a"], star: ["#9c2a22", "#24466e", "#c49a2a"],
    bolt: ["#d0a020", "#2c4c7a", "#9c2a22"], butterfly: ["#2c6a9a", "#7a3a8a", "#d49a28"], koi: ["#d05a1c", "#24466e", "#e8d2b0"],
    octopus: ["#8a2a52", "#4a2a6e", "#c45a3a"], rose: ["#a3182a", "#2f6b3a", "#d4506a"], tiger: ["#c46a1c", "#7a3a12", "#e8c07a"],
    geo: ["#24466e", "#5a2a6e", "#3a6a6e"], wave: ["#1f4f8a", "#3a7aa0", "#d8e4ee"], clef: ["#5a2a6e", "#24466e", "#a3182a"] };
  const cc = {};
  function colored(id) {
    if (cc[id]) return cc[id];
    const im = img[id], w = im.naturalWidth, h = im.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    const P = (PAL[id] || ["#24466e", "#9c2a22", "#c49a2a"]).map((s) => [1, 3, 5].map((k) => parseInt(s.substr(k, 2), 16)));
    try {
      const D = x.getImageData(0, 0, w, h), d = D.data;
      for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
        const i = (y * w + xx) * 4, a = d[i + 3] / 255; if (a < 0.01) continue;
        const lum = (d[i] + d[i + 1] + d[i + 2]) / 765, dens = Math.min(1, a * (1 - lum));
        const v = y / h, u = Math.abs(xx / w - 0.5) * 2;
        const base = P[0].map((c0, j) => c0 + (P[1][j] - c0) * v);
        const col = base.map((c0, j) => c0 + (P[2][j] - c0) * Math.max(0, 0.35 - Math.abs(u - 0.4)) * 1.2);
        const line = 0.92 * Math.pow(Math.max(0, (dens - 0.8) / 0.2), 1.4);               // dense strokes = black outline, soft dotwork = colour pack
        for (let j = 0; j < 3; j++) d[i + j] = col[j] * (1 - line) + 22 * line;
        d[i + 3] = 255 * Math.min(1, Math.pow(a, 0.75) * 1.05);
      }
      x.putImageData(D, 0, 0);
    } catch (e) {}
    return (cc[id] = c);
  }
  const old = TT.motif;
  TT.motif = function (x, id, r) {
    const im = img[id];
    if (!im || !im.complete || !im.naturalWidth) return old(x, id, r);
    const s = 2 * r / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    const col = typeof x.fillStyle === "string" ? x.fillStyle : "#101420";
    x.drawImage(TT.mode === "color" ? colored(id) : tinted(id, col), -w / 2, -h / 2, w, h);
  };
  TT.ready = (id) => !!(img[id] && img[id].complete && img[id].naturalWidth);
  TT.LIB = ids;
  /* 4.5 per-hand styles: swiping one hand stores styleL/styleR (left = fret) / styleArmL/styleArmR without touching the other hand */
  TT.sty = function (t, which, arm) {
    const k = arm ? "styleArm" : "style", o = t[k + (which === "fret" ? "L" : "R")];
    if (o) return o;
    const back = t.desc ? TT.fromDesc(t.desc, t.style) : t.style;
    return arm ? (t.styleArm || back) : back;
  };
  /* 4.5 wrist bridge: flowing vine + cuff bands that run from the back-of-hand piece across the wrist into the forearm
     sleeve, tapering out at both ends so the ink reads as one continuous piece. Local +y runs along the arm. */
  TT.bridge = function (x, hl, hw) {
    x.save(); x.lineCap = "round"; x.lineJoin = "round";
    const N = 28, fade = (u) => Math.min(1, Math.min(u, 1 - u) * 5);
    [-1, 1].forEach((sd) => {
      for (let i = 0; i < N; i++) {
        const u0 = i / N, u1 = (i + 1) / N, f = (a) => [sd * Math.sin(a * Math.PI * 3) * hw * 0.42, -hl + a * 2 * hl];
        const p0 = f(u0), p1 = f(u1);
        x.globalAlpha = 0.25 + 0.7 * fade((u0 + u1) / 2); x.lineWidth = Math.max(1.2, hw * 0.075) * (0.6 + 0.6 * fade(u0));
        x.beginPath(); x.moveTo(p0[0], p0[1]); x.lineTo(p1[0], p1[1]); x.stroke();
      }
    });
    x.globalAlpha = 0.9;
    for (let k = -2; k <= 2; k++) {
      const y = k * hl * 0.17, w = hw * (1 - Math.abs(k) * 0.14);
      x.lineWidth = Math.max(1.2, hw * (k === 0 ? 0.085 : 0.05));
      x.beginPath(); x.moveTo(-w, y - hw * 0.06); x.quadraticCurveTo(0, y + hw * 0.2, w, y - hw * 0.06); x.stroke();
    }
    for (let k = -5; k <= 5; k++) { x.beginPath(); x.arc(k * hw * 0.17, hl * 0.0 + hw * 0.27 + Math.abs(k) * 0.0, Math.max(1, hw * 0.035), 0, 7); x.fill(); }
    for (let k = -4; k <= 4; k++) { x.save(); x.translate(k * hw * 0.2, -hw * 0.3); x.rotate(Math.PI / 4); x.fillRect(-hw * 0.04, -hw * 0.04, hw * 0.08, hw * 0.08); x.restore(); }
    x.restore();
  };
  TT.cycle = function (id, d) { let i = ids.indexOf(id); if (i < 0) i = 0; return ids[(i + d + ids.length) % ids.length]; };
  // 10 finger letters in studio order: left pinky, ring, middle, index, thumb | right thumb, index, middle, ring, pinky
  TT.fingers = function (t) {
    if (t && Array.isArray(t.fing)) { const a = t.fing.slice(0, 10); while (a.length < 10) a.push(""); return a; }
    const s = String((t && t.text) || "").replace(/\s+/g, "").toUpperCase(), a = [];
    for (let i = 0; i < 10; i++) a.push("");
    // legacy 3.x text: knuckles of the four fingers on each hand
    [0, 1, 2, 3, 6, 7, 8, 9].forEach((slot, i) => { if (s.charAt(i)) a[slot] = s.charAt(i); });
    return a;
  };
})();
