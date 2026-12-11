/* X-BASS 3.7 tattoo engine: procedural ink motifs + lettering shared by the stage hands and the Tattoo Studio.
   Every motif is drawn centred at (0,0) with radius r in the current canvas transform, in the current fillStyle/strokeStyle. */
(function () {
  "use strict";
  const STYLES = [
    { id: "rose", name: "Rose", k: "rose flower floral bloom petal thorn love" },
    { id: "skull", name: "Skull", k: "skull death bone dead punk metal" },
    { id: "tribal", name: "Tribal", k: "tribal maori polynesian blackwork band" },
    { id: "dragon", name: "Dragon", k: "dragon serpent snake japanese irezumi" },
    { id: "geo", name: "Geometric", short: "Geo", k: "geometric geometry sacred triangle hexagon cube lines dotwork mandala" },
    { id: "wave", name: "Wave", k: "wave ocean sea water surf japanese" },
    { id: "cross", name: "Cross", k: "cross faith christian holy" },
    { id: "star", name: "Star", k: "star nautical stars sky" },
    { id: "bolt", name: "Lightning", short: "Bolt", k: "lightning bolt thunder flash electric storm" },
    { id: "heart", name: "Heart", k: "heart love valentine" },
    { id: "compass", name: "Compass", short: "Compass", k: "compass travel north navigation map" },
    { id: "anchor", name: "Anchor", k: "anchor sailor nautical ship" },
    { id: "moon", name: "Moon", k: "moon crescent night lunar witch" },
    { id: "minimal", name: "Minimal", k: "minimal fine line simple small dot tiny" },
    { id: "clef", name: "Bass clef", short: "Clef", k: "music note clef bass song melody" },
    { id: "flame", name: "Flames", k: "fire flame flames hot burn" }
  ];
  const FONTS = {
    gothic: { name: "Gothic", css: "'UnifrakturMaguntia', 'Old English Text MT', 'Copperplate', serif", w: 400 },
    script: { name: "Script", css: "'Great Vibes', 'Snell Roundhand', 'Brush Script MT', cursive", w: 400 },
    bold: { name: "Bold", css: "'Anton', 'Impact', 'Arial Black', sans-serif", w: 700 },
    type: { name: "Typewriter", css: "'Special Elite', 'American Typewriter', 'Courier New', monospace", w: 400 }
  };
  function match(q) {
    q = String(q || "").toLowerCase().trim();
    if (!q) return STYLES.slice();
    const words = q.split(/[^a-z]+/).filter(Boolean);
    return STYLES.map((s) => {
      let sc = 0;
      words.forEach((w) => {
        if (s.name.toLowerCase().startsWith(w)) sc += 3;
        else if (s.k.split(" ").some((k) => k.startsWith(w))) sc += 2;
        else if (w.length > 2 && s.k.indexOf(w) >= 0) sc += 1;
      });
      return { s: s, sc: sc };
    }).filter((o) => o.sc > 0).sort((a, b) => b.sc - a.sc).map((o) => o.s);
  }
  // free-text description -> the motif it most clearly asks for (e.g. "small rose with thorns" -> rose)
  function fromDesc(desc, fallback) { const m = match(desc); return m.length && desc ? m[0].id : fallback; }
  function P(x, pts) { x.beginPath(); pts.forEach((p, i) => x[i ? "lineTo" : "moveTo"](p[0], p[1])); }
  function motif(x, id, r) {
    x.save(); x.lineCap = "round"; x.lineJoin = "round";
    const lw = Math.max(0.6, r * 0.075);
    x.lineWidth = lw;
    switch (id) {
      case "rose": {
        for (let k = 0; k < 5; k++) { const a = k * 1.2566; x.beginPath(); x.ellipse(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.42, r * 0.3, a, 0, 7); x.stroke(); }
        x.beginPath(); for (let t = 0; t < 12; t += 0.2) { const rr = r * 0.05 * t * 0.5; x.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); } x.stroke();
        x.beginPath(); x.moveTo(r * 0.5, r * 0.65); x.quadraticCurveTo(r * 0.95, r * 1.05, r * 0.7, r * 1.5); x.stroke();
        x.beginPath(); x.ellipse(r * 0.95, r * 1.0, r * 0.28, r * 0.12, -0.6, 0, 7); x.fill();
        break;
      }
      case "skull": {
        x.beginPath(); x.arc(0, -r * 0.15, r * 0.72, Math.PI * 0.85, Math.PI * 2.15); x.lineTo(r * 0.45, r * 0.55); x.lineTo(r * 0.3, r * 0.85); x.lineTo(-r * 0.3, r * 0.85); x.lineTo(-r * 0.45, r * 0.55); x.closePath(); x.stroke();
        x.beginPath(); x.ellipse(-r * 0.28, 0, r * 0.2, r * 0.24, 0, 0, 7); x.ellipse(r * 0.28, 0, r * 0.2, r * 0.24, 0, 0, 7); x.fill();
        P(x, [[0, r * 0.25], [-r * 0.1, r * 0.45], [r * 0.1, r * 0.45]]); x.closePath(); x.fill();
        for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(k * r * 0.12, r * 0.62); x.lineTo(k * r * 0.12, r * 0.85); x.stroke(); }
        break;
      }
      case "tribal": {
        for (let s = -1; s <= 1; s += 2) {
          x.beginPath(); x.moveTo(0, -r); x.bezierCurveTo(s * r * 0.9, -r * 0.7, s * r * 1.1, r * 0.1, s * r * 0.35, r * 0.45);
          x.bezierCurveTo(s * r * 0.75, -r * 0.05, s * r * 0.4, -r * 0.55, 0, -r * 0.55); x.closePath(); x.fill();
          x.beginPath(); x.moveTo(0, r * 1.05); x.bezierCurveTo(s * r * 0.7, r * 0.95, s * r * 0.95, r * 0.5, s * r * 0.95, r * 0.1);
          x.bezierCurveTo(s * r * 0.7, r * 0.55, s * r * 0.35, r * 0.75, 0, r * 0.72); x.closePath(); x.fill();
        }
        break;
      }
      case "dragon": {
        x.lineWidth = lw * 1.6; x.beginPath();
        for (let t = 0; t <= 1.001; t += 0.02) { const a = t * Math.PI * 2.4; x.lineTo(Math.sin(a) * r * 0.55 * (1 - 0.3 * t), -r + t * 2 * r); } x.stroke();
        x.lineWidth = lw * 0.7;
        for (let t = 0.1; t < 1; t += 0.09) { const a = t * Math.PI * 2.4, px = Math.sin(a) * r * 0.55 * (1 - 0.3 * t), py = -r + t * 2 * r; x.beginPath(); x.moveTo(px - r * 0.1, py); x.lineTo(px, py - r * 0.12); x.lineTo(px + r * 0.1, py); x.stroke(); }
        P(x, [[0, -r * 1.22], [r * 0.22, -r * 0.98], [r * 0.05, -r * 0.9], [-r * 0.2, -r * 1.0]]); x.closePath(); x.fill();
        break;
      }
      case "geo": {
        const tri = (s, rot) => { x.beginPath(); for (let k = 0; k < 3; k++) { const a = rot + k * 2.0944; x.lineTo(Math.cos(a) * s, Math.sin(a) * s); } x.closePath(); x.stroke(); };
        tri(r, -Math.PI / 2); tri(r, Math.PI / 2); x.beginPath(); x.arc(0, 0, r * 0.5, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, r * 0.1, 0, 7); x.fill();
        for (let k = 0; k < 6; k++) { const a = k * 1.0472 - Math.PI / 2; x.beginPath(); x.arc(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12, r * 0.05, 0, 7); x.fill(); }
        break;
      }
      case "wave": {
        x.beginPath(); x.arc(-r * 0.1, r * 0.1, r * 0.8, Math.PI * 1.05, Math.PI * 2.1); x.stroke();
        x.beginPath(); x.arc(r * 0.2, -r * 0.05, r * 0.4, Math.PI * 1.1, Math.PI * 2.5); x.stroke();
        x.beginPath(); x.arc(r * 0.35, r * 0.05, r * 0.18, Math.PI, Math.PI * 2.6); x.stroke();
        for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(-r, r * (0.55 + k * 0.2)); x.quadraticCurveTo(-r * 0.5, r * (0.4 + k * 0.2), 0, r * (0.55 + k * 0.2)); x.quadraticCurveTo(r * 0.5, r * (0.7 + k * 0.2), r, r * (0.55 + k * 0.2)); x.stroke(); }
        break;
      }
      case "cross": {
        x.fillRect(-r * 0.12, -r, r * 0.24, r * 2); x.fillRect(-r * 0.6, -r * 0.5, r * 1.2, r * 0.24);
        x.beginPath(); x.arc(0, -r * 0.38, r * 0.5, 0, 7); x.lineWidth = lw * 0.6; x.stroke();
        break;
      }
      case "star": {
        x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.42 : r; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.stroke();
        for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; P(x, [[0, 0], [Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a + 0.63) * r * 0.42, Math.sin(a + 0.63) * r * 0.42]]); x.closePath(); x.fill(); }
        break;
      }
      case "bolt": { P(x, [[r * 0.25, -r], [-r * 0.45, r * 0.1], [-r * 0.02, r * 0.1], [-r * 0.3, r], [r * 0.5, -r * 0.18], [r * 0.06, -r * 0.18], [r * 0.38, -r]]); x.closePath(); x.fill(); break; }
      case "heart": {
        x.beginPath(); x.moveTo(0, r * 0.85); x.bezierCurveTo(-r * 1.2, 0, -r * 0.7, -r * 1.0, 0, -r * 0.45); x.bezierCurveTo(r * 0.7, -r * 1.0, r * 1.2, 0, 0, r * 0.85); x.stroke();
        x.beginPath(); x.moveTo(-r * 1.1, r * 0.5); x.lineTo(r * 1.1, -r * 0.5); x.stroke(); P(x, [[r * 1.1, -r * 0.5], [r * 0.82, -r * 0.48], [r * 0.98, -r * 0.25]]); x.closePath(); x.fill();
        break;
      }
      case "compass": {
        x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.lineWidth = lw * 0.5; x.beginPath(); x.arc(0, 0, r * 0.78, 0, 7); x.stroke();
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, l = k % 2 ? 0.8 : 1.3, w = k % 2 ? 0.16 : 0.2; P(x, [[Math.cos(a) * r * l, Math.sin(a) * r * l], [Math.cos(a + w * 2) * r * 0.22, Math.sin(a + w * 2) * r * 0.22], [Math.cos(a - w * 2) * r * 0.22, Math.sin(a - w * 2) * r * 0.22]]); x.closePath(); if (k % 2) x.stroke(); else x.fill(); }
        break;
      }
      case "anchor": {
        x.lineWidth = lw * 1.4; x.beginPath(); x.moveTo(0, -r * 0.7); x.lineTo(0, r * 0.95); x.stroke();
        x.beginPath(); x.arc(0, -r * 0.82, r * 0.16, 0, 7); x.stroke(); x.beginPath(); x.moveTo(-r * 0.4, -r * 0.45); x.lineTo(r * 0.4, -r * 0.45); x.stroke();
        x.beginPath(); x.arc(0, r * 0.25, r * 0.7, Math.PI * 0.15, Math.PI * 0.85); x.stroke();
        break;
      }
      case "moon": { x.beginPath(); x.arc(0, 0, r * 0.85, 0.5, 5.8); x.arc(r * 0.35, -r * 0.1, r * 0.62, 5.2, 1.2, true); x.closePath(); x.fill(); x.beginPath(); x.arc(r * 0.7, -r * 0.75, r * 0.08, 0, 7); x.arc(r * 0.95, -r * 0.35, r * 0.05, 0, 7); x.fill(); break; }
      case "minimal": { x.lineWidth = lw * 0.7; x.beginPath(); x.moveTo(-r, r * 0.3); x.quadraticCurveTo(0, -r * 0.7, r, r * 0.3); x.stroke(); x.beginPath(); x.arc(0, -r * 0.16, r * 0.09, 0, 7); x.fill(); break; }
      case "clef": {
        x.lineWidth = lw * 1.5; x.beginPath(); x.arc(-r * 0.15, -r * 0.15, r * 0.5, Math.PI * 1.1, Math.PI * 2.25); x.quadraticCurveTo(r * 0.2, r * 0.6, -r * 0.6, r * 0.95); x.stroke();
        x.beginPath(); x.arc(-r * 0.5, -r * 0.05, r * 0.14, 0, 7); x.fill(); x.beginPath(); x.arc(r * 0.6, -r * 0.35, r * 0.08, 0, 7); x.arc(r * 0.6, r * 0.12, r * 0.08, 0, 7); x.fill();
        break;
      }
      case "flame": {
        for (let k = -1; k <= 1; k++) { const s = k === 0 ? 1 : 0.7; x.beginPath(); x.moveTo(k * r * 0.45, r * 0.9); x.bezierCurveTo(k * r * 0.45 - r * 0.5 * s, r * 0.2, k * r * 0.45 + r * 0.2 * s, -r * 0.3 * s, k * r * 0.45, -r * s); x.bezierCurveTo(k * r * 0.45 + r * 0.55 * s, -r * 0.2, k * r * 0.45 + r * 0.45 * s, r * 0.5, k * r * 0.45, r * 0.9); x.fill(); }
        break;
      }
      default: x.beginPath(); x.arc(0, 0, r * 0.5, 0, 7); x.stroke();
    }
    x.restore();
  }
  function letters(x, text, font, size, maxW, mirror) {
    const f = FONTS[font] || FONTS.gothic;
    if (mirror) x.scale(-1, 1);
    let s = size;
    x.font = f.w + " " + s + "px " + f.css;
    if (maxW) { const w = x.measureText(text).width; if (w > maxW) { s = s * maxW / w; x.font = f.w + " " + s + "px " + f.css; } }
    x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, 0, 0);
  }
  // web fonts for lettering (fall back to iOS system faces if offline)
  try {
    const l = document.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=UnifrakturMaguntia&family=Great+Vibes&family=Anton&family=Special+Elite&display=swap";
    document.head.appendChild(l);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (window.XBassStage33 && XBassStage33.setLook) XBassStage33.setLook({}); });
  } catch (e) {}
  const DEF = { hand: "both", spots: ["back"], style: "rose", font: "gothic", text: "", desc: "" };
  window.XBassTat37 = { STYLES: STYLES, FONTS: FONTS, match: match, fromDesc: fromDesc, motif: motif, letters: letters, DEF: DEF };
})();
