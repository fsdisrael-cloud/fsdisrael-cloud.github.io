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
  LIB.forEach((q) => { const im = new Image(); im.onload = loaded; im.onerror = loaded; im.src = "img/tat40/" + q[0] + ".webp?v=4.0"; img[q[0]] = im; });
  const tc = {};
  function tinted(id, col) {
    const k = id + "|" + col; if (tc[k]) return tc[k];
    const im = img[id], c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    return (tc[k] = c);
  }
  const old = TT.motif;
  TT.motif = function (x, id, r) {
    const im = img[id];
    if (!im || !im.complete || !im.naturalWidth) return old(x, id, r);
    const s = 2 * r / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    const col = typeof x.fillStyle === "string" ? x.fillStyle : "#101420";
    x.drawImage(tinted(id, col), -w / 2, -h / 2, w, h);
  };
  TT.ready = (id) => !!(img[id] && img[id].complete && img[id].naturalWidth);
  TT.LIB = ids;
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
