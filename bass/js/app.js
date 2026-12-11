/* X-BASS v3.6
   Note source: default eighth-note groove at the BPM, locked to media currentTime.
   A real transcription plugs in as absolute media times:
     XBass.setTrack([{t: 0.0, string: 0, fret: 0}, {t: 0.5, string: 0, fret: 3}]);
   string 0..3 = E A D G (low to high), fret 0 = open. Pass null to restore the groove.
   Notes are one bass staff. A low part is written up an octave so heads sit on the
   five lines; ledger lines are only for pitches that still fall outside.
   Per song (localStorage xbass.sync): note start offset, lyric start offset, loop markers.
*/
(function () {
  "use strict";

  const KEY = "xbass.v1";
  const STR = ["E", "A", "D", "G"];
  const PITCH = [41.2034, 55, 73.4162, 97.9989];
  // 3.5 built-in showcase groove (2 bars of eighths): fingerstyle walk + slide + vibrato + rest, then slap/pop + strum.
  // h = held (no new onset), r = rest, tech = explicit tag, dbl = second string struck 30 ms later (strum)
  const GROOVE = [
    { string: 0, fret: 3 }, { string: 1, fret: 2 }, { string: 1, fret: 5 }, { string: 1, fret: 10 },
    { string: 2, fret: 9 }, { h: 1 }, { r: 1 }, { r: 1 },
    { string: 0, fret: 3, tech: "slap" }, { string: 2, fret: 5 }, { string: 0, fret: 3, tech: "slap" }, { string: 0, fret: 5, tech: "slap" },
    { string: 1, fret: 5 }, { string: 3, fret: 7 }, { string: 1, fret: 5, dbl: [2, 7] }, { r: 1 }
  ];
  const GN = GROOVE.length;
  function grooveOnset(k) { while (k > 0 && GROOVE[k % GN].h) k--; return k; }
  function grooveNotes(k0, k1, e) {
    const out = [];
    for (let k = Math.max(0, k0); k <= k1; k++) {
      const g = GROOVE[k % GN];
      if (g.h || g.r) continue;
      out.push({ t: +(k * e).toFixed(4), string: g.string, fret: g.fret, rest: false, tech: g.tech });
      if (g.dbl) out.push({ t: +(k * e + 0.03).toFixed(4), string: g.dbl[0], fret: g.dbl[1], rest: false, tech: g.tech });
    }
    return out;
  }
  const HITS = [
    ["hit-new", 470, 416, 410, 78, "new"],
    ["hit-saved", 470, 492, 410, 76, "saved"],
    ["hit-go", 470, 564, 410, 80, "continue"],
    ["hit-gear", 1180, 14, 70, 90, "settings"]
  ];
  const GEO = { nut: 1496, scale: 1900, boardY: 256, boardH: 228, boardL: 0, strings: [286, 346, 406, 466] };
  const TOP_Y = [128, 154, 180, 206];
  const I18N = {
    en: {
      dir: "ltr",
      newPlayer: "NEW PLAYER", savedPlayers: "SAVED PLAYERS", continue: "CONTINUE",
      settings: "SETTINGS", language: "LANGUAGE", song: "SONG", play: "PLAY",
      paste: "Paste a YouTube link", upload: "Upload mp3/mp4", recent: "RECENT", songs: "SONGS",
      search: "SEARCH", searchPh: "Song or artist", searching: "Searching…",
      preparing: "Preparing…", ready: "Ready to play", noTab: "No bass tab found",
      noVideo: "No video found", noSongs: "No songs found", searchFail: "Search failed",
      sync: "Sync", synced: "Synced", syncNotes: "Sync notes", syncLyrics: "Sync lyrics",
      rotate: "Rotate your phone",
      loopStart: "Loop start", loopEnd: "Loop end",
      guitar: "GUITAR", piano: "PIANO", vocals: "VOCALS", drums: "DRUMS",
      tuner: "TUNER", flat: "FLAT", inTune: "IN TUNE", sharp: "SHARP",
      tuneUp: "TUNE UP", tuneDown: "TUNE DOWN", back: "Back", home: "Home",
      playerName: "Player name", save: "Save", emptyPlayers: "No saved players",
      emptyRecent: "No recent songs", delete: "Delete", cents: "CENTS",
      enableMic: "Enable microphone", micDenied: "Microphone unavailable",
      invalid: "That is not a YouTube link", tap: "Tap tempo", loop: "Loop", pause: "Pause"
    },
    he: {
      dir: "rtl",
      newPlayer: "נגן חדש", savedPlayers: "נגנים שמורים", continue: "המשך",
      settings: "הגדרות", language: "שפה", song: "שיר", play: "נגן",
      paste: "הדבק קישור יוטיוב", upload: "העלאת mp3/mp4", recent: "אחרונים", songs: "שירים",
      search: "חיפוש", searchPh: "שיר או אמן", searching: "מחפש…",
      preparing: "מכין…", ready: "מוכן לנגן", noTab: "לא נמצא טאב לבס",
      noVideo: "לא נמצא סרטון", noSongs: "לא נמצאו שירים", searchFail: "החיפוש נכשל",
      sync: "סנכרון", synced: "סונכרן", syncNotes: "סנכרון תווים", syncLyrics: "סנכרון מילים",
      rotate: "סובב את הטלפון",
      loopStart: "התחלת לולאה", loopEnd: "סוף לולאה",
      guitar: "גיטרה", piano: "פסנתר", vocals: "שירה", drums: "תופים",
      tuner: "טיונר", flat: "נמוך", inTune: "מכוון", sharp: "גבוה",
      tuneUp: "מתח למעלה", tuneDown: "שחרר למטה", back: "חזרה", home: "בית",
      playerName: "שם הנגן", save: "שמור", emptyPlayers: "אין נגנים שמורים",
      emptyRecent: "אין שירים אחרונים", delete: "מחק", cents: "סנט",
      enableMic: "הפעל מיקרופון", micDenied: "אין גישה למיקרופון",
      invalid: "זה לא קישור יוטיוב", tap: "קצב בהקשה", loop: "לולאה", pause: "השהה"
    }
  };

  const state = load();
  state.noteOffset = 0;
  state.lyricOffset = 0;
  state.noteSynced = false;
  state.lyricSynced = false;
  state.lyricAnchor = null;
  state.loopA = null;
  state.loopB = null;
  state.loopLock = false;
  state.songKey = "";
  state.words = [];
  state.lyricQuery = null;
  let stack = ["home"];
  let current = "home";
  let ytPlayer = null;
  let seekHold = null;
  let lyricFor = "";
  let ytApi = null;
  let mediaEl = null;
  let fileUrl = null;
  let pendingPlay = false;
  let rafId = 0;
  let lastTs = 0;
  const vis = {
    key: "", pf: "index", pluckStart: -1e9, shape: null, left: null, rY: null
  };
  const mutes = { guitar: false, piano: false, vocals: false, drums: false };
  let taps = [];
  let mediaPlaying = false;
  let markDrag = null;
  let clockOverride = null;
  let freeTime = 0;
  let freeRun = false;
  let stageReady = false;
  let tapLock = 0;

  let audioCtx = null;
  let analyser = null;
  let stream = null;
  let micPending = false;
  let tunerOn = false;
  let tunerRaf = 0;
  let lastDetect = 0;
  let needle = 0;
  let tuneDir = 0;
  const wave = new Float32Array(8192);

  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  function t(k) { return (I18N[state.lang] || I18N.en)[k] || I18N.en[k] || k; }

  function load() {
    const base = { players: [], recent: [], current: "", lang: "en", bpm: 96, stringSel: 1, speed: 1, loop: false, track: null };
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && typeof raw === "object") Object.assign(base, raw);
    } catch (e) {}
    if (base.lang !== "he" && base.lang !== "en") base.lang = "en";
    base.bpm = clamp(base.bpm | 0 || 96, 40, 220);
    base.stringSel = clamp(base.stringSel | 0, 0, 3);
    base.players = Array.isArray(base.players) ? base.players.filter((n) => typeof n === "string").slice(0, 40) : [];
    base.recent = Array.isArray(base.recent) ? base.recent.filter((r) => r && r.id).slice(0, 12) : [];
    base.track = null;
    return base;
  }
  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        players: state.players, recent: state.recent, current: state.current,
        lang: state.lang, bpm: state.bpm, stringSel: state.stringSel, speed: state.speed, loop: state.loop
      }));
    } catch (e) {}
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function applyI18n() {
    const pack = I18N[state.lang] || I18N.en;
    document.documentElement.lang = state.lang === "he" ? "he" : "en";
    document.documentElement.dir = pack.dir;
    document.querySelectorAll("[data-i]").forEach((el) => { el.textContent = pack[el.dataset.i] || el.textContent; });
    document.querySelectorAll("[data-ph]").forEach((el) => { el.placeholder = pack[el.dataset.ph] || ""; });
    document.querySelectorAll("[data-aria]").forEach((el) => { el.setAttribute("aria-label", pack[el.dataset.aria] || ""); });
    $("lang-en").classList.toggle("on", state.lang === "en");
    $("lang-he").classList.toggle("on", state.lang === "he");
    $("btn-loop").setAttribute("aria-pressed", state.loop ? "true" : "false");
  }

  function svg(name, attrs) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function fretX(f) {
    if (f <= 0) return GEO.nut;
    return GEO.nut - (1 - Math.pow(2, -f / 12)) * GEO.scale;
  }

  // Left-hand shapes. Fingers: 0 index, 1 middle, 2 ring, 3 pinky.
  // Simandl in the low positions uses 1-2-4 (ring braces the pinky) across three frets.
  // A low-position reach of four frets uses extended 1-2-4. From fret 5 up, one finger per fret.
  // Octaves (two strings and two frets) are index + pinky. Open strings press with nobody.
  function simandlShape(P) {
    P = Math.max(1, P | 0);
    return { system: "simandl", p: P, frets: [P, P + 1, P + 2, P + 2], support: true };
  }
  function extendShape(P) {
    P = Math.max(1, P | 0);
    return { system: "extend", p: P, frets: [P, P + 1, P + 2, P + 3], support: false };
  }
  function ofpfShape(P) {
    P = Math.max(1, P | 0);
    return { system: "ofpf", p: P, frets: [P, P + 1, P + 2, P + 3], support: false };
  }
  function contextNotes(time) {
    const out = [];
    if (state.track && state.track.length) {
      const a = state.track;
      let start = 0;
      while (start < a.length && a[start].t < time - 0.45) start++;
      for (let i = Math.max(0, start - 1); i < a.length && out.length < 10; i++) out.push(a[i]);
      return out;
    }
    const eighth = 60 / state.bpm / 2;
    const idx = Math.floor(Math.max(0, time) / eighth);
    return grooveNotes(idx - 1, idx + 6, eighth);
  }
  function octavePartner(note, notes, time) {
    let best = null;
    let bestDt = 1e9;
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      if (!n || n.rest || n.fret <= 0) continue;
      if (n.string === note.string && n.fret === note.fret) continue;
      const ds = n.string - note.string;
      const df = n.fret - note.fret;
      if (!((ds === 2 && df === 2) || (ds === -2 && df === -2))) continue;
      const dt = Math.abs((+n.t || 0) - time);
      if (dt <= 2 && dt < bestDt) { bestDt = dt; best = n; }
    }
    return best;
  }
  function octaveShape(note, partner) {
    const low = note.fret < partner.fret ? note : partner;
    const high = low === note ? partner : note;
    const P = low.fret;
    return {
      system: "octave",
      p: P,
      frets: [P, P + 1, P + 1, P + 2],
      support: false,
      low: { string: low.string | 0, fret: low.fret | 0 },
      high: { string: high.string | 0, fret: high.fret | 0 },
      strings: [low.string | 0, low.string | 0, high.string | 0, high.string | 0]
    };
  }
  function pressFinger(shape, note) {
    if (!note || note.rest || note.fret <= 0) return -1;
    if (shape.system === "octave") {
      if (note.string === shape.low.string && note.fret === shape.low.fret) return 0;
      if (note.string === shape.high.string && note.fret === shape.high.fret) return 3;
      return -1;
    }
    if (shape.system === "simandl") {
      if (note.fret <= shape.p) return 0;
      if (note.fret === shape.p + 1) return 1;
      if (note.fret === shape.p + 2) return 3;
      return -1;
    }
    const i = note.fret - shape.frets[0];
    if (i <= 0) return 0;
    if (i >= 3) return 3;
    return i;
  }
  function shapeCovers(shape, fret) {
    if (!shape || shape.system === "octave") return false;
    if (shape.system === "simandl") return fret >= shape.p && fret <= shape.p + 2;
    return fret >= shape.frets[0] && fret <= shape.frets[3];
  }
  function chooseNewShape(note, notes, time) {
    const frets = [note.fret];
    function add(f) {
      const loTry = Math.min.apply(null, frets.concat(f));
      const hiTry = Math.max.apply(null, frets.concat(f));
      if (hiTry - loTry > 3) return false;
      frets.push(f);
      return true;
    }
    const future = notes.filter((n) => n && !n.rest && n.fret > 0 && n.t > time + 0.02 && n.t - time < 1.6);
    future.sort((a, b) => a.t - b.t);
    for (let i = 0; i < future.length; i++) if (!add(future[i].fret)) break;
    const past = notes.filter((n) => n && !n.rest && n.fret > 0 && n.t < time - 0.02 && time - n.t < 1.2);
    past.sort((a, b) => b.t - a.t);
    for (let i = 0; i < past.length; i++) if (!add(past[i].fret)) break;
    const lo = Math.min.apply(null, frets);
    const hi = Math.max.apply(null, frets);
    const span = hi - lo;
    if (hi <= 4 && span <= 2) {
      let P = lo;
      if (span === 0) P = note.fret <= 2 ? 1 : note.fret - 2;
      return simandlShape(P);
    }
    if (hi <= 5 && span === 3 && lo <= 2) return extendShape(lo);
    let P = lo;
    if (hi - P > 3) P = hi - 3;
    if (span === 0 && note.fret >= 5) P = note.fret;
    if (note.fret > P + 3) P = note.fret - 3;
    if (P < 1) P = 1;
    return ofpfShape(P);
  }
  function planShape(note, time) {
    const notes = contextNotes(time);
    const open = !note || note.rest || (note.fret | 0) <= 0;
    if (!open) {
      const partner = octavePartner(note, notes, time);
      if (partner) {
        const shape = octaveShape(note, partner);
        shape.press = pressFinger(shape, note);
        shape.string = note.string | 0;
        return shape;
      }
    }
    if (open) {
      const base = vis.shape && vis.shape.system !== "octave" ? vis.shape : simandlShape(1);
      return {
        system: base.system, p: base.p, frets: base.frets.slice(), support: !!base.support,
        press: -1, string: clamp((note && note.string) | 0, 0, 3)
      };
    }
    if (vis.shape && shapeCovers(vis.shape, note.fret)) {
      let ahead = null;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (!n || n.rest || n.fret <= 0) continue;
        if (n.t <= time + 0.02 || n.t - time > 1.2) continue;
        if (!ahead || n.t < ahead.t) ahead = n;
      }
      const prepare = ahead && !shapeCovers(vis.shape, ahead.fret) && Math.abs(ahead.fret - note.fret) <= 3;
      if (!prepare) {
        return {
          system: vis.shape.system, p: vis.shape.p, frets: vis.shape.frets.slice(), support: !!vis.shape.support,
          press: pressFinger(vis.shape, note), string: note.string | 0
        };
      }
    }
    const shape = chooseNewShape(note, notes, time);
    shape.press = pressFinger(shape, note);
    shape.string = note.string | 0;
    return shape;
  }

  function n1(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function handSprite(href, x, y, w, h) {
    const im = svg("image", {
      href: href, x: n1(x), y: n1(y), width: n1(w), height: n1(h)
    });
    im.setAttributeNS("http://www.w3.org/1999/xlink", "href", href);
    return im;
  }
  function stringGlow(x, y) {
    const n = svg("g");
    n.appendChild(svg("circle", { cx: n1(x), cy: n1(y), r: "12", fill: "#ff4d5c", filter: "url(#glow)" }));
    n.appendChild(svg("circle", { cx: n1(x), cy: n1(y), r: "5", fill: "#ff2438" }));
    return n;
  }
  // Sprite pixels. Fret tips are index, middle, ring, pinky. Pinky is leftmost.
  const FRET_TIP = [[282, 71], [195, 32], [115, 22], [26, 88]];
  const FRET_IMG = { w: 331, h: 512, src: "img/fret-hand.png?v=3.4" };
  const PLUCK_IMG = { w: 299, h: 512, src: "img/pluck-hand.png?v=3.4", tipX: 156, tipY: 486 };

  function drawLeftHand(dt, shape) {
    const g = $("fret-hand");
    g.replaceChildren();
    const finger = shape.press >= 0 ? clamp(shape.press | 0, 0, 3) : 1;
    const fret = Math.max(1, (shape.press >= 0 ? shape.frets[finger] : shape.p) | 0);
    const tip = FRET_TIP[finger];
    const span = Math.abs(fretX(fret) - fretX(fret + 3));
    const scale = Math.max(0.7, Math.min(1.25, span / (FRET_TIP[0][0] - FRET_TIP[3][0])));
    const stringY = GEO.strings[clamp(shape.string | 0, 0, 3)];
    const x = fretX(fret) - tip[0] * scale;
    const y = stringY - tip[1] * scale;
    g.appendChild(handSprite(FRET_IMG.src, x, y, FRET_IMG.w * scale, FRET_IMG.h * scale));
    if (shape.press >= 0) g.appendChild(stringGlow(fretX(fret), stringY));
  }
  function drawRightHand(dt, note, now) {
    const g = $("pluck-hand");
    g.replaceChildren();
    const stringY = TOP_Y[clamp(note.string | 0, 0, 3)];
    const age = (now - vis.pluckStart) / 240;
    let env = 0;
    if (!note.rest && age >= 0 && age <= 1) {
      env = age < 0.28 ? Math.sin((age / 0.28) * Math.PI / 2) : Math.cos(((age - 0.28) / 0.72) * Math.PI / 2);
    }
    const scale = 0.46;
    const w = PLUCK_IMG.w * scale;
    const h = PLUCK_IMG.h * scale;
    const bob = env * 12;
    const x = 346 - PLUCK_IMG.tipX * scale;
    const y = Math.min(-4, stringY - PLUCK_IMG.tipY * scale) + bob;
    g.appendChild(handSprite(PLUCK_IMG.src, x, y, w, h));
    if (!note.rest) g.appendChild(stringGlow(x + PLUCK_IMG.tipX * scale, stringY));
  }
  function buildHands() {
    ["fret-hand", "pluck-hand"].forEach(function (id) {
      const el = $(id);
      el.removeAttribute("clip-path");
      el.removeAttribute("transform");
      el.replaceChildren();
    });
  }

  function buildStage() {
    const host = $("stage-host");
    if (host && window.XBassStage33) { XBassStage33.mount(host); return; }
    buildStageSvg();
  }
  function buildStageSvg() {
    const frets = $("top-frets");
    const nutX = 1564;
    const neckScale = 520;
    for (let n = 0; n <= 12; n++) {
      const x = nutX - (n ? (1 - Math.pow(2, -n / 12)) * neckScale : 0);
      if (x < 1100) break;
      frets.appendChild(svg("line", { x1: x, y1: 44, x2: x, y2: 208, stroke: n ? "#c5c9d0" : "#f7f4ee", "stroke-width": n ? 2 : 7 }));
      if (n === 3 || n === 5 || n === 7 || n === 9) {
        const prev = nutX - (1 - Math.pow(2, -(n - 1) / 12)) * neckScale;
        frets.appendChild(svg("circle", { cx: (x + prev) / 2, cy: 126, r: 5.5, fill: "#fffdf8" }));
      }
    }
    const pk = $("pickups");
    [210, 455].forEach((x) => {
      const g = svg("g", { transform: "translate(" + x + ",86)" });
      g.appendChild(svg("rect", { width: 44, height: 140, rx: 6, fill: "#111" }));
      g.appendChild(svg("rect", { x: 18, y: 6, width: 8, height: 128, rx: 2, fill: "#1c1c1c" }));
      for (let i = 0; i < 8; i++) {
        const cy = 14 + i * 16;
        g.appendChild(svg("circle", { cx: 12, cy: cy, r: 3.3, fill: "#f2f4f7", stroke: "#9aa", "stroke-width": 0.5 }));
        g.appendChild(svg("circle", { cx: 32, cy: cy, r: 3.3, fill: "#f2f4f7", stroke: "#9aa", "stroke-width": 0.5 }));
      }
      pk.appendChild(g);
    });
    const ts = $("top-strings");
    TOP_Y.forEach((y, i) => {
      ts.appendChild(svg("line", {
        id: "ts" + i, x1: 70, y1: y, x2: 1588, y2: y,
        stroke: "#c5ced8", "stroke-width": 1.7 + (3 - i) * 0.35, "stroke-linecap": "round"
      }));
    });

    const board = $("board");
    const y = GEO.boardY, h = GEO.boardH, left = GEO.boardL;
    board.appendChild(svg("rect", { x: left, y: y, width: GEO.nut - left + 6, height: h, rx: 16, fill: "url(#wood)" }));
    board.appendChild(svg("rect", { x: left + 7, y: y + 8, width: GEO.nut - left - 10, height: h - 16, rx: 10, fill: "none", stroke: "#f8efdf", "stroke-width": 4 }));
    for (let n = 0; n <= 24; n++) {
      const x = fretX(n);
      if (x < left + 8) break;
      board.appendChild(svg("line", {
        x1: x, y1: y + 6, x2: x, y2: y + h - 6,
        stroke: n === 0 ? "#f7f4ee" : "#aeb6c0", "stroke-width": n === 0 ? 8 : 2.6
      }));
      if (n) {
        board.appendChild(svg("line", {
          x1: x - 1, y1: y + 6, x2: x - 1, y2: y + h - 6,
          stroke: "#f7f9fb", "stroke-width": 0.9
        }));
      }
    }
    [3, 5, 7, 9, 15, 17, 19, 21].forEach((n) => {
      const x = (fretX(n) + fretX(n - 1)) / 2;
      if (x < left) return;
      board.appendChild(svg("circle", { cx: x, cy: y + h / 2, r: 8, fill: "#fffdf8" }));
    });
    const x12 = (fretX(12) + fretX(11)) / 2;
    board.appendChild(svg("circle", { cx: x12, cy: y + h / 2 - 28, r: 8, fill: "#fffdf8" }));
    board.appendChild(svg("circle", { cx: x12, cy: y + h / 2 + 28, r: 8, fill: "#fffdf8" }));
    board.appendChild(svg("path", {
      d: "M" + (GEO.nut - 2) + " " + (y + 16) + " L1520 " + (y - 6) + " L1588 " + (y + 24) + " L1588 " + (y + h - 18) + " L1520 " + (y + h + 8) + " L" + (GEO.nut - 2) + " " + (y + h - 14) + " Z",
      fill: "url(#wood2)", stroke: "#c9a06a", "stroke-width": 2
    }));
    GEO.strings.forEach((sy, i) => {
      board.appendChild(svg("line", {
        id: "bs" + i, x1: left + 12, y1: sy, x2: GEO.nut, y2: sy,
        stroke: "#d5dbe3", "stroke-width": 1.6 + (3 - i) * 0.35, "stroke-linecap": "round"
      }));
    });

    buildHands();
  }

  function buildHead() {
    const nutX = 273;
    const stringY = [124, 158, 192, 226];
    const pegs = [
      { x: 368, y: 78 },
      { x: 448, y: 68 },
      { x: 522, y: 64 },
      { x: 590, y: 74 }
    ];
    state._pegs = pegs;
    const frets = $("hs-frets");
    frets.replaceChildren();
    for (let i = 0; i < 7; i++) {
      const x = 28 + i * 34;
      frets.appendChild(svg("line", { x1: x, y1: 102, x2: x, y2: 230, stroke: "#f6f1e8", "stroke-width": 2 }));
    }
    const sg = $("hs-strings");
    const pg = $("hs-pegs");
    sg.replaceChildren();
    pg.replaceChildren();
    pegs.forEach((p, i) => {
      const y = stringY[i];
      sg.appendChild(svg("polyline", {
        id: "hss" + i,
        points: "12," + y + " " + nutX + "," + y + " " + p.x + "," + p.y,
        fill: "none",
        stroke: i === state.stringSel ? "#e1061c" : "#1c1c1c",
        "stroke-width": i === state.stringSel ? 3.4 : 1.8,
        "stroke-linecap": "round",
        "stroke-linejoin": "round"
      }));
      const g = svg("g", { id: "peg" + i, transform: "translate(" + p.x + "," + p.y + ")" });
      g.appendChild(svg("ellipse", { cx: -11, cy: 0, rx: 9, ry: 5.5, fill: "#e7edf3", stroke: "#111", "stroke-width": 1.4 }));
      g.appendChild(svg("ellipse", { cx: 11, cy: 0, rx: 9, ry: 5.5, fill: "#cfd6df", stroke: "#111", "stroke-width": 1.4 }));
      g.appendChild(svg("circle", { r: 6.5, fill: "#f7f9fb", stroke: i === state.stringSel ? "#e1061c" : "#111", "stroke-width": 1.6 }));
      g.appendChild(svg("circle", { r: 2.2, fill: "#7c8692" }));
      pg.appendChild(g);
    });
    const hand = $("hs-hand");
    hand.replaceChildren();
    hand.appendChild(svg("path", {
      fill: "#f6c7ad", stroke: "#222", "stroke-width": 2,
      d: "M-6,-78 C-28,-96 8,-124 42,-112 C74,-100 86,-68 64,-48 C96,-36 104,-4 72,6 C40,14 -8,4 -22,-18 C-40,-6 -34,-52 -6,-78 Z"
    }));
    hand.appendChild(svg("ellipse", { cx: 16, cy: 4, rx: 11, ry: 8, fill: "#e3182d", stroke: "#222" }));
    hand.appendChild(svg("ellipse", { cx: 46, cy: -8, rx: 9, ry: 7, fill: "#e3182d", stroke: "#222" }));
    const arrow = $("hs-arrow");
    arrow.replaceChildren();
    arrow.appendChild(svg("path", {
      id: "tune-arc", d: "M8,36 A26 26 0 1 1 6,58", fill: "none", stroke: "#fff",
      "stroke-width": 3, "marker-end": "url(#ah)"
    }));
    const label = svg("text", { id: "tune-dir", x: 40, y: 28, fill: "#fff", "font-size": 14, "font-weight": 700 });
    label.textContent = t("tuneUp");
    arrow.appendChild(label);
  }

  function layoutHome() {
    const view = $("view-home");
    const vw = view.clientWidth, vh = view.clientHeight;
    if (!vw || !vh) return;
    const iw = 1280, ih = 720;
    const scale = Math.max(vw / iw, vh / ih);
    const ox = (vw - iw * scale) / 2;
    const oy = (vh - ih * scale) / 2;
    HITS.forEach(([id, x, y, w, h]) => {
      const el = $(id);
      el.style.left = (ox + x * scale) + "px";
      el.style.top = (oy + y * scale) + "px";
      el.style.width = (w * scale) + "px";
      el.style.height = (h * scale) + "px";
    });
  }

  function show(name) {
    if (name === "play" || name === "tuner") ensureStage();
    const prev = current;
    current = name;
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("on", v.id === "view-" + name));
    if (prev === "play" && name !== "play") pauseMedia();
    if (name !== "tuner") tunerLeave();
    if (name === "play") startLoop(); else stopLoop();
    if (name === "players") renderPlayers();
    if (name === "song") { renderLibrary(); renderRecent(); $("song-who").textContent = state.current || ""; }
    if (name === "home") requestAnimationFrame(layoutHome);
    if (name === "tuner") tunerEnter();
    if (name === "settings") applyI18n();
  }
  function go(name) { stack.push(name); show(name); }
  function back() { if (stack.length > 1) stack.pop(); show(stack[stack.length - 1]); }
  function home() { stack = ["home"]; show("home"); }
  function toSong() {
    const i = stack.lastIndexOf("song");
    stack = i >= 0 ? stack.slice(0, i + 1) : stack.concat("song");
    show("song");
  }

  function renderPlayers() {
    const ul = $("player-list");
    ul.replaceChildren();
    if (!state.players.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = t("emptyPlayers");
      ul.appendChild(li);
      return;
    }
    state.players.forEach((name, i) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "row-main" + (name === state.current ? " on" : "");
      b.textContent = name;
      b.addEventListener("click", () => { state.current = name; persist(); go("song"); });
      const del = document.createElement("button");
      del.type = "button";
      del.className = "row-del";
      del.textContent = t("delete");
      del.addEventListener("click", () => {
        state.players.splice(i, 1);
        if (state.current === name) state.current = "";
        persist();
        renderPlayers();
      });
      li.append(b, del);
      ul.appendChild(li);
    });
  }

  // 3.4: hits may carry rests ([step, "r"]); every `brk`-th cycle is a short bass break (first half only, then silence)
  // so both hands visibly stop and come back in on the beat.
  function riffLoop(hits, step, count, bars, brk) {
    const bar = step * count;
    const out = [];
    for (let n = 0; n < bars; n++) {
      const t0 = n * bar;
      const isBreak = brk && n % brk === brk - 1;
      let restAt = -1;
      hits.forEach((h) => {
        if (isBreak && h[0] >= count / 2) { if (restAt < 0) { restAt = h[0]; out.push({ t: +(t0 + h[0] * step).toFixed(3), string: 0, fret: 0, rest: true }); } return; }
        if (h[1] === "r") out.push({ t: +(t0 + h[0] * step).toFixed(3), string: 0, fret: 0, rest: true });
        else out.push({ t: +(t0 + h[0] * step).toFixed(3), string: h[1], fret: h[2] });
      });
    }
    return out;
  }
  const LIBRARY = [
    {
      id: "dust", title: "Another One Bites the Dust", artist: "Queen", video: "rY0WxgSXdEE",
      notes: riffLoop([
        [0, 0, 0], [1, 0, 0], [2, 0, 0], [3, "r"], [6, 0, 0], [7, 0, 0], [8, 0, 0], [9, 0, 3], [10, 0, 0], [11, 0, 5], [12, "r"]
      ], 0.273, 16, 20, 4)
    },
    {
      id: "together", title: "Come Together", artist: "The Beatles", video: "45cYwDMibGo",
      notes: riffLoop([
        [0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 1, 2], [4, 1, 0], [5, 0, 3], [6, 0, 2], [7, 0, 0],
        [8, 0, 0], [9, 0, 0], [10, 0, 0], [11, 1, 2], [12, 1, 0], [13, "r"]
      ], 0.375, 16, 20, 4)
    },
    {
      id: "billie", title: "Billie Jean", artist: "Michael Jackson", video: "Zi_XLOBDo_Y",
      notes: riffLoop([
        [0, 1, 9], [1, 1, 9], [2, 1, 9], [3, 1, 9], [4, 0, 9], [5, 0, 9], [6, 0, 9], [7, 0, 9],
        [8, 1, 9], [9, 1, 9], [10, 1, 9], [11, 1, 9], [12, 1, 11], [13, 1, 12], [14, 1, 11], [15, 1, 9]
      ], 0.256, 16, 28, 4)
    },
    {
      id: "army", title: "Seven Nation Army", artist: "The White Stripes", video: "0J2QdDbelmY",
      // 3.6: listened from this exact video's audio (bass-band onsets + YIN pitch + beat tracking, 122.4 bpm):
      // E E G E D C B on the A string (7-7-10-7-5-3-2), dotted rhythm, first riff at 3.01 s; riff cycles only where heard
      notes: ([[3.01,1,7],[3.775,1,7],[4.03,1,10],[4.435,1,7],[4.83,1,5],[5.09,1,3],[6.1,1,2],[6.8,"r"],[7.04,1,7],[7.835,1,7],[8.09,1,10],[8.473,1,7],[8.83,1,5],[9.06,1,3],[10.07,1,2],[10.815,"r"],[11.06,1,7],[11.82,1,7],[12.07,1,10],[12.445,1,7],[12.815,1,5],[13.06,1,3],[14.03,1,2],[14.76,"r"],[15.0,1,7],[15.73,1,7],[15.98,1,10],[16.348,1,7],[16.715,1,5],[16.96,1,3],[17.93,1,2],[18.655,"r"],[34.23,1,7],[34.965,1,7],[35.21,1,10],[35.585,1,7],[35.95,1,5],[36.19,1,3],[37.16,1,2],[37.885,"r"],[41.97,1,7],[42.72,1,7],[42.96,1,10],[43.32,1,7],[43.675,1,5],[43.91,1,3],[44.88,1,2],[45.59,"r"],[53.83,1,7],[54.55,1,7],[54.79,1,10],[55.172,1,7],[55.54,1,5],[55.78,1,3],[56.74,1,2],[57.48,"r"],[57.72,1,7],[58.455,1,7],[58.71,1,10],[59.078,1,7],[59.45,1,5],[59.7,1,3],[60.68,1,2],[61.405,"r"],[61.64,1,7],[62.385,1,7],[62.63,1,10],[62.998,1,7],[63.36,1,5],[63.6,1,3],[64.59,1,2],[65.315,"r"],[65.55,1,7],[66.295,1,7],[66.54,1,10],[66.922,1,7],[67.295,1,5],[67.54,1,3],[68.51,1,2],[69.265,"r"],[73.55,1,7],[74.33,1,7],[74.59,1,10],[74.972,1,7],[75.36,1,5],[75.62,1,3],[76.63,1,2],[77.405,"r"],[77.64,1,7],[78.41,1,7],[78.67,1,10],[79.037,1,7],[79.42,1,5],[79.68,1,3],[80.71,1,2],[81.48,"r"],[81.72,1,7],[82.475,1,7],[82.73,1,10],[83.105,1,7],[83.47,1,5],[83.71,1,3],[84.71,1,2],[85.44,"r"],[85.69,1,7],[86.415,1,7],[86.67,1,10],[87.03,1,7],[87.395,1,5],[87.64,1,3],[88.63,1,2],[89.36,"r"],[89.59,1,7],[90.35,1,7],[90.6,1,10],[90.952,1,7],[91.315,1,5],[91.56,1,3],[92.53,1,2],[93.25,"r"],[93.49,1,7],[94.235,1,7],[94.48,1,10],[94.847,1,7],[95.22,1,5],[95.47,1,3],[96.45,1,2],[97.165,"r"],[97.41,1,7],[98.15,1,7],[98.39,1,10],[98.757,1,7],[99.115,1,5],[99.35,1,3],[100.33,1,2],[101.045,"r"],[101.27,1,7],[102.035,1,7],[102.28,1,10],[102.64,1,7],[103.0,1,5],[103.24,1,3],[104.2,1,2],[104.92,"r"],[105.16,1,7],[105.92,1,7],[106.17,1,10],[106.53,1,7],[106.89,1,5],[107.13,1,3],[108.1,1,2],[108.835,"r"],[109.07,1,7],[109.805,1,7],[110.05,1,10],[110.41,1,7],[110.77,1,5],[111.01,1,3],[111.98,1,2],[112.705,"r"],[112.94,1,7],[113.67,1,7],[113.91,1,10],[114.262,1,7],[114.62,1,5],[114.86,1,3],[115.82,1,2],[116.54,"r"],[116.78,1,7],[117.5,1,7],[117.74,1,10],[118.093,1,7],[118.45,1,5],[118.69,1,3],[119.67,1,2],[120.41,"r"],[124.69,1,7],[125.425,1,7],[125.67,1,10],[126.037,1,7],[126.405,1,5],[126.65,1,3],[127.62,1,2],[128.365,"r"],[128.61,1,7],[129.36,1,7],[129.6,1,10],[129.975,1,7],[130.35,1,5],[130.6,1,3],[131.6,1,2],[132.35,"r"],[132.59,1,7],[133.325,1,7],[133.56,1,10],[133.942,1,7],[134.31,1,5],[134.55,1,3],[135.51,1,2],[136.275,"r"],[136.52,1,7],[137.235,1,7],[137.48,1,10],[137.863,1,7],[138.25,1,5],[138.51,1,3],[139.46,1,2],[140.185,"r"],[140.45,1,7],[141.19,1,7],[141.43,1,10],[141.805,1,7],[142.16,1,5],[142.39,1,3],[143.38,1,2],[144.14,"r"],[144.38,1,7],[145.095,1,7],[145.34,1,10],[145.715,1,7],[146.1,1,5],[146.36,1,3],[147.35,1,2],[148.07,"r"],[148.3,1,7],[149.03,1,7],[149.26,1,10],[149.65,1,7],[150.01,1,5],[150.24,1,3],[151.22,1,2],[151.98,"r"],[152.22,1,7],[152.94,1,7],[153.18,1,10],[153.57,1,7],[153.94,1,5],[154.18,1,3],[155.15,1,2],[155.915,"r"],[160.23,1,7],[161.005,1,7],[161.28,1,10],[161.678,1,7],[162.075,1,5],[162.34,1,3],[163.34,1,2],[164.115,"r"],[164.36,1,7],[165.135,1,7],[165.41,1,10],[165.8,1,7],[166.18,1,5],[166.43,1,3],[167.48,1,2],[168.215,"r"],[168.45,1,7],[169.185,1,7],[169.43,1,10],[169.797,1,7],[170.165,1,5],[170.41,1,3],[171.38,1,2],[172.115,"r"],[172.36,1,7],[173.085,1,7],[173.33,1,10],[173.69,1,7],[174.055,1,5],[174.3,1,3],[175.26,1,2],[175.985,"r"],[176.22,1,7],[176.955,1,7],[177.2,1,10],[177.552,1,7],[177.915,1,5],[178.16,1,3],[179.14,1,2],[179.875,"r"],[180.12,1,7],[180.845,1,7],[181.09,1,10],[181.465,1,7],[181.825,1,5],[182.06,1,3],[183.04,1,2],[183.77,"r"],[184.01,1,7],[184.745,1,7],[184.99,1,10],[185.343,1,7],[185.71,1,5],[185.96,1,3],[186.94,1,2],[187.675,"r"],[187.92,1,7],[188.66,1,7],[188.91,1,10],[189.27,1,7],[189.635,1,5],[189.88,1,3],[190.85,1,2],[191.585,"r"],[191.83,1,7],[192.57,1,7],[192.82,1,10],[193.188,1,7],[193.555,1,5],[193.8,1,3],[194.77,1,2],[195.5,"r"],[195.74,1,7],[196.46,1,7],[196.7,1,10],[197.06,1,7],[197.425,1,5],[197.67,1,3],[198.63,1,2],[199.345,"r"],[199.58,1,7],[200.32,1,7],[200.56,1,10],[200.92,1,7],[201.285,1,5],[201.53,1,3],[202.48,1,2],[203.22,"r"],[203.46,1,7],[204.17,1,7],[204.4,1,10],[204.767,1,7],[205.13,1,5],[205.37,1,3],[206.35,1,2],[207.09,"r"],[211.33,1,7],[212.055,1,7],[212.29,1,10],[212.673,1,7],[213.04,1,5],[213.28,1,3],[214.27,1,2],[215.0,"r"],[215.24,1,7],[215.96,1,7],[216.2,1,10],[216.567,1,7],[216.92,1,5],[217.15,1,3],[218.19,1,2],[218.935,"r"],[219.17,1,7],[219.895,1,7],[220.12,1,10],[220.495,1,7],[220.855,1,5],[221.09,1,3],[222.08,1,2],[222.815,"r"],[223.05,1,7],[223.785,1,7],[224.03,1,10],[224.39,1,7],[224.76,1,5],[225.01,1,3],[225.99,1,2],[226.76,"r"],[227.01,1,7],[227.68,1,7],[227.91,1,10],[228.262,1,7],[228.62,1,5],[228.86,1,3],[229.76,1,2],[230.47,"r"]]).map((n) => n[1] === "r" ? { t: n[0], string: 0, fret: 0, rest: true } : { t: n[0], string: n[1], fret: n[2] })
    },
    {
      id: "money", title: "Money", artist: "Pink Floyd", video: "-0kcet4aPpQ",
      notes: riffLoop([
        [0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 1, 2], [4, 1, 4], [5, 1, 2], [6, 0, 0],
        [7, 0, 0], [8, 0, 0], [9, 0, 3], [10, 0, 5], [11, 0, 3], [12, "r"]
      ], 0.476, 14, 18, 4)
    }
  ];
  function playLibrary(song) {
    loadSongTiming("lib:" + song.id);
    state.lyricQuery = { artist: song.artist, title: song.title };
    state.words = [];
    lyricFor = "";
    const lyricEl = $("lyric-strip");
    if (lyricEl) lyricEl.dataset.win = "";
    window.XBass.setTrack(song.notes);
    setStatus(t("ready"));
    startYouTube(song.video, "https://youtu.be/" + song.video);
    loadLyrics(song.artist, song.title, 0);
  }
  function renderLibrary() {
    const box = $("song-list");
    if (!box) return;
    box.replaceChildren();
    LIBRARY.forEach((song) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "recent song-card";
      const img = document.createElement("img");
      img.src = "https://i.ytimg.com/vi/" + song.video + "/hqdefault.jpg";
      img.alt = "";
      const span = document.createElement("span");
      span.textContent = song.title;
      const small = document.createElement("small");
      small.textContent = song.artist;
      b.append(img, span, small);
      b.addEventListener("click", () => playLibrary(song));
      box.appendChild(b);
    });
  }

  function renderRecent() {
    const box = $("recent-list");
    box.replaceChildren();
    if (!state.recent.length) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = t("emptyRecent");
      box.appendChild(p);
      return;
    }
    state.recent.forEach((r) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "recent";
      const img = document.createElement("img");
      img.src = "https://i.ytimg.com/vi/" + r.id + "/hqdefault.jpg";
      img.alt = "";
      const span = document.createElement("span");
      span.textContent = r.title || r.id;
      b.append(img, span);
      b.addEventListener("click", () => {
        if (r.songId) prepareSong({ songId: r.songId, artist: r.artist || "", title: r.title || "" });
        else {
          state.track = null;
          state.staffFrame = null;
          loadSongTiming("yt:" + r.id);
          state.lyricQuery = null;
          state.words = [];
          lyricFor = "";
          startYouTube(r.id, r.url || ("https://youtu.be/" + r.id));
        }
      });
      box.appendChild(b);
    });
  }

  function youtubeId(raw) {
    let s = String(raw || "").trim();
    if (!s) return null;
    if (!/^https?:\/\//i.test(s)) s = "https://" + s;
    let u;
    try { u = new URL(s); } catch (e) { return null; }
    const host = u.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
    const ok = host === "youtu.be" || host === "youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com" || host.endsWith(".youtube.com");
    if (!ok) return null;
    const parts = u.pathname.split("/").filter(Boolean);
    let id = "";
    if (host === "youtu.be") id = parts[0] || "";
    else if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live" || parts[0] === "v") id = parts[1] || "";
    else id = u.searchParams.get("v") || "";
    const m = String(id).match(/^[A-Za-z0-9_-]{11}/);
    return m ? m[0] : null;
  }

  function pushRecent(id, url, meta) {
    const item = { id: id, url: url };
    if (meta && meta.songId) {
      item.songId = meta.songId;
      item.artist = meta.artist || "";
      item.title = meta.title || "";
    }
    state.recent = [item].concat(state.recent.filter((r) => r.id !== id)).slice(0, 12);
    persist();
  }

  function ensureYT() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (ytApi) return ytApi;
    ytApi = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prev === "function") prev();
        resolve();
      };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(s);
    });
    return ytApi;
  }

  function destroyYT() {
    if (ytPlayer && ytPlayer.destroy) { try { ytPlayer.destroy(); } catch (e) {} }
    ytPlayer = null;
  }
  function clearFile() {
    if (mediaEl) { mediaEl.pause(); mediaEl.remove(); mediaEl = null; }
    if (fileUrl) { URL.revokeObjectURL(fileUrl); fileUrl = null; }
  }

  function mountYouTube(id) {
    clearFile();
    const slot = $("media-slot");
    if (!$("yt-mount") || !ytPlayer) {
      destroyYT();
      slot.replaceChildren();
      const mount = document.createElement("div");
      mount.id = "yt-mount";
      slot.appendChild(mount);
    }
    ensureYT().then(() => {
      if (!state.source || state.source.type !== "yt" || state.source.id !== id) return;
      if (ytPlayer && ytPlayer.loadVideoById) {
        ytPlayer.loadVideoById({ videoId: id });
        applySpeed();
        if (pendingPlay) { ytPlayer.playVideo(); pendingPlay = false; }
        maybeLyrics();
        return;
      }
      ytPlayer = new YT.Player("yt-mount", {
        width: "100%",
        height: "100%",
        videoId: id,
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, controls: 0, fs: 0, origin: location.origin },
        events: {
          onReady: function () {
            applySpeed();
            if (pendingPlay) { ytPlayer.playVideo(); pendingPlay = false; }
            maybeLyrics();
          },
          onStateChange: function (e) {
            const PS = YT.PlayerState;
            setPlayingFlag(e.data === PS.PLAYING);
            maybeLyrics();
            if (e.data === PS.ENDED && state.loop && ytPlayer) {
              ytPlayer.seekTo(0, true);
              ytPlayer.playVideo();
            }
          }
        }
      });
    }).catch(() => {});
  }

  function mountFile(file) {
    destroyYT();
    clearFile();
    const slot = $("media-slot");
    slot.replaceChildren();
    const isVideo = /^video\//.test(file.type) || /\.(mp4|webm|mov|m4v)$/i.test(file.name);
    fileUrl = URL.createObjectURL(file);
    mediaEl = document.createElement(isVideo ? "video" : "audio");
    mediaEl.src = fileUrl;
    mediaEl.playsInline = true;
    mediaEl.setAttribute("playsinline", "");
    mediaEl.setAttribute("webkit-playsinline", "");
    mediaEl.loop = !!state.loop;
    if (!isVideo) {
      const face = document.createElement("div");
      face.className = "audio-face";
      face.textContent = "♪";
      slot.appendChild(face);
    }
    slot.appendChild(mediaEl);
    mediaEl.addEventListener("play", () => setPlayingFlag(true));
    mediaEl.addEventListener("pause", () => setPlayingFlag(false));
    const playAttempt = mediaEl.play();
    if (playAttempt && playAttempt.catch) playAttempt.catch(() => setPlayingFlag(false));
  }

  function startYouTube(id, url) {
    const slot = $("media-slot");
    if (slot) slot.dataset.video = id;
    const meta = state.lyricQuery && state.songKey && state.songKey.indexOf("ss:") === 0
      ? { songId: +state.songKey.slice(3), artist: state.lyricQuery.artist, title: state.lyricQuery.title }
      : null;
    pushRecent(id, url, meta);
    state.source = { type: "yt", id: id };
    pendingPlay = true;
    go("play");
    mountYouTube(id);
  }
  function startFile(file) {
    state.track = null;
    state.staffFrame = null;
    loadSongTiming("");
    state.lyricQuery = null;
    state.words = [];
    lyricFor = "";
    const lyrics = $("lyric-strip");
    if (lyrics) lyrics.dataset.win = "";
    state.source = { type: "file", name: file.name };
    go("play");
    mountFile(file);
  }

  function mediaTime() {
    if (clockOverride != null && isFinite(clockOverride)) return clockOverride;
    if (!state.source) return freeTime;
    let real = 0;
    try {
      if (state.source && state.source.type === "yt" && ytPlayer && ytPlayer.getCurrentTime) {
        const n = ytPlayer.getCurrentTime();
        if (typeof n === "number") real = n;
      } else if (mediaEl) real = mediaEl.currentTime || 0;
    } catch (e) {}
    if (seekHold) {
      const close = Math.abs(real - seekHold.t) < 0.35;
      const stale = performance.now() - seekHold.at > 1500;
      if (close || stale) seekHold = null;
      else return seekHold.t;
    }
    return real;
  }
  function latency() { const p = window.XBassPrefs33; return p && isFinite(+p.latency) ? (+p.latency) / 1000 : 0; }
  function noteScore() { return XBassScore.scoreTime(mediaTime() - latency(), state.noteOffset); }
  function firstBeatT() { return state.track && state.track.length ? state.track[0].t : 0; }
  function lyricScore() { return XBassScore.scoreTime(mediaTime() - latency(), state.lyricOffset); }   // 3.6: same clock as the notes
  function seekTo(sec, soft) {
    const dest = Math.max(0, sec);
    seekHold = { t: dest, at: performance.now() };
    const now = performance.now();
    if (soft && seekTo.sent && now - seekTo.sent < 90) return;
    seekTo.sent = now;
    try {
      if (state.source && state.source.type === "yt" && ytPlayer && ytPlayer.seekTo) ytPlayer.seekTo(dest, true);
    } catch (e) {}
    if (mediaEl) { try { mediaEl.currentTime = dest; } catch (e) {} }
  }
  function seekBy(delta) { seekTo(mediaTime() + delta, false); }
  function pauseMedia() {
    pendingPlay = false;
    try { if (ytPlayer && ytPlayer.pauseVideo) ytPlayer.pauseVideo(); } catch (e) {}
    if (mediaEl && !mediaEl.paused) mediaEl.pause();
    setPlayingFlag(false);
  }
  function applySpeed() {
    const r = state.speed;
    if (mediaEl) { try { mediaEl.playbackRate = r; } catch (e) {} }
    if (ytPlayer && ytPlayer.setPlaybackRate) { try { ytPlayer.setPlaybackRate(r); } catch (e) {} }
  }
  function setPlayingFlag(on) {
    mediaPlaying = !!on;
    $("btn-play").textContent = on ? "❚❚" : "▶";
    $("btn-play").setAttribute("aria-label", on ? t("pause") : t("play"));
  }
  function togglePlay() {
    const starting = state.source ? !mediaPlaying : !freeRun;
    if (starting && window.XBassSettings33 && XBassSettings33.countIn(state.bpm || 96, togglePlayRaw)) return;
    togglePlayRaw();
  }
  function togglePlayRaw() {
    if (!state.source) {
      freeRun = !freeRun;
      setPlayingFlag(freeRun);
      return;
    }
    if (state.source.type === "yt" && ytPlayer && ytPlayer.getPlayerState) {
      try {
        if (ytPlayer.getPlayerState() === YT.PlayerState.PLAYING) ytPlayer.pauseVideo();
        else ytPlayer.playVideo();
      } catch (e) {}
      return;
    }
    if (mediaEl) {
      if (mediaEl.paused) { const p = mediaEl.play(); if (p && p.catch) p.catch(() => {}); }
      else mediaEl.pause();
    }
  }

  function noteAt(time) {
    if (state.track && state.track.length) {
      const a = state.track;
      if (time < a[0].t) return { string: 0, fret: 0, key: "rest", rest: true };
      let lo = 0, hi = a.length - 1, ans = 0;
      while (lo <= hi) {
        const m = (lo + hi) >> 1;
        if (a[m].t <= time + 1e-4) { ans = m; lo = m + 1; } else hi = m - 1;
      }
      const n = a[ans];
      if (n.rest) return { string: 0, fret: 0, key: "c" + ans, rest: true };
      return { string: clamp(n.string | 0, 0, 3), fret: clamp(n.fret | 0, 0, 24), key: "c" + ans };
    }
    const eighth = 60 / state.bpm / 2;
    const idx = grooveOnset(Math.floor(Math.max(0, time) / eighth + 1e-6));
    const g = GROOVE[idx % GN];
    if (g.r) return { string: 0, fret: 0, key: "g" + idx, idx: idx, rest: true };
    return { string: g.string, fret: g.fret, key: "g" + idx, idx: idx };
  }

  function tick(dt, now) {
    holdLoop();
    if (!state.source && freeRun) freeTime += dt * (state.speed || 1);
    const noteT = noteScore();
    const note = noteAt(noteT);
    renderKaraoke(noteT, lyricScore());
    if (note.key !== vis.key) {
      vis.key = note.key;
      if (!note.rest) {
        vis.pluckStart = now;
        vis.pf = vis.pf === "index" ? "middle" : "index";
      }
    }
    const tAhead = noteT + 0.035;
    const pressNote = noteAt(tAhead);
    const shape = planShape(pressNote, tAhead);
    vis.shape = shape;
    let shapeAhead = shape;
    const slideNote = noteAt(noteT + 0.12);
    if (slideNote.key !== pressNote.key) {
      shapeAhead = planShape(slideNote, noteT + 0.12);
      vis.shape = shape;
    }
    if (window.XBassStage33) {
      const all = soundedNotes();
      const win = [];
      for (let i = 0; i < all.length; i++) {
        const n = all[i];
        if (n.t < noteT - 2) continue;
        if (n.t > noteT + 3) break;
        win.push(n);
      }
      XBassStage33.frame({ t: noteT, dt: dt, note: note, rest: !!note.rest, playing: !!(mediaPlaying || freeRun), shape: shape, shapeAhead: shapeAhead, notes: win, beat: 60 / (state.bpm || 96) });
    }
    if (window.XBassSettings33) XBassSettings33.tick(noteT, mediaPlaying || freeRun, 60 / (state.bpm || 96), firstBeatT());
  }

  function startLoop() {
    if (rafId) return;
    lastTs = 0;
    const frame = (ts) => {
      rafId = requestAnimationFrame(frame);
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      if (current === "play") tick(dt, ts);
    };
    rafId = requestAnimationFrame(frame);
  }
  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function setBpm(n) {
    state.bpm = clamp(Math.round(n), 40, 220);
    $("bpm-val").textContent = String(state.bpm);
    persist();
  }

  function selectString(i) {
    state.stringSel = i;
    persist();
    document.querySelectorAll("#str-btns button").forEach((b) => {
      b.classList.toggle("on", +b.dataset.string === i);
    });
    $("tune-name").textContent = STR[i];
    (state._pegs || []).forEach((p, n) => {
      const line = $("hss" + n);
      if (!line) return;
      const on = n === i;
      line.setAttribute("stroke", on ? "#e1061c" : "#1c1c1c");
      line.setAttribute("stroke-width", on ? 3.4 : 1.8);
      const peg = $("peg" + n);
      if (peg) peg.querySelector("circle").setAttribute("stroke", on ? "#e1061c" : "#111");
    });
    placeHand();
  }
  function placeHand() {
    const p = (state._pegs || [])[state.stringSel];
    if (!p) return;
    $("hs-hand").setAttribute("transform", "translate(" + (p.x - 10) + "," + (p.y - 8) + ") rotate(" + (tuneDir * -16) + " 20 0)");
    const show = tuneDir !== 0;
    $("hs-arrow").setAttribute("visibility", show ? "visible" : "hidden");
    $("hs-arrow").setAttribute("transform", "translate(" + (p.x + 24) + "," + (p.y - 70) + ") scale(" + (tuneDir > 0 ? -1 : 1) + ",1)");
    const label = $("tune-dir");
    if (label) label.textContent = tuneDir > 0 ? t("tuneDown") : t("tuneUp");
  }

  function detectPitch(buf, sampleRate) {
    const step = 4;
    const n = (buf.length / step) | 0;
    if (n < 64) return null;
    let energy = 0;
    const b = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = buf[i * step];
      b[i] = v;
      energy += v * v;
    }
    if (energy / n < 0.0008) return null;
    const sr = sampleRate / step;
    const minLag = Math.max(2, (sr / 500) | 0);
    const maxLag = Math.min(n - 3, (sr / 28) | 0);
    const cm = new Float32Array(maxLag + 1);
    let run = 0;
    for (let tau = 1; tau <= maxLag; tau++) {
      let sum = 0;
      const len = n - tau;
      for (let i = 0; i < len; i++) {
        const d = b[i] - b[i + tau];
        sum += d * d;
      }
      run += sum;
      cm[tau] = run > 0 ? (sum * tau) / run : 1;
    }
    const TH = 0.12;
    let tau = minLag;
    while (tau <= maxLag && cm[tau] > TH) tau++;
    if (tau > maxLag) {
      let best = minLag;
      for (let t0 = minLag; t0 <= maxLag; t0++) if (cm[t0] < cm[best]) best = t0;
      if (cm[best] > 0.35) return null;
      tau = best;
    }
    let best = tau;
    while (best + 1 <= maxLag && cm[best + 1] < cm[best]) best++;
    if (cm[best] > 0.4) return null;
    const xm = cm[best - 1], x0 = cm[best], xp = cm[best + 1] || x0;
    const denom = xm - 2 * x0 + xp;
    const shift = denom ? (xm - xp) / (2 * denom) : 0;
    const freq = sr / (best + shift);
    if (!(freq > 28 && freq < 500)) return null;
    return freq;
  }
  function foldNear(freq, target) {
    let f = freq, g = 0;
    const lim = Math.SQRT2;
    while (f > target * lim && g++ < 4) f *= 0.5;
    g = 0;
    while (f < target / lim && g++ < 4) f *= 2;
    return f;
  }

  function tunerEnter() {
    tunerOn = true;
    selectString(state.stringSel);
    needle = 0;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $("mic-btn").hidden = false;
      $("mic-msg").hidden = false;
      $("mic-msg").textContent = t("micDenied");
      return;
    }
    if (stream) { tunerLoop(); return; }
    if (micPending) return;
    micPending = true;
    $("mic-btn").hidden = true;
    $("mic-msg").hidden = true;
    const constraints = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } };
    navigator.mediaDevices.getUserMedia(constraints).catch(() => navigator.mediaDevices.getUserMedia({ audio: true }))
      .then((s) => {
        micPending = false;
        if (!tunerOn) { s.getTracks().forEach((tr) => tr.stop()); return; }
        stream = s;
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const resume = audioCtx.resume();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 8192;
        audioCtx.createMediaStreamSource(s).connect(analyser);
        Promise.resolve(resume).then(tunerLoop);
      })
      .catch(() => {
        micPending = false;
        $("mic-btn").hidden = false;
        $("mic-msg").hidden = false;
        $("mic-msg").textContent = t("micDenied");
      });
  }
  function tunerLeave() {
    tunerOn = false;
    if (tunerRaf) cancelAnimationFrame(tunerRaf);
    tunerRaf = 0;
    if (stream) { stream.getTracks().forEach((tr) => tr.stop()); stream = null; }
    if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; analyser = null; }
    micPending = false;
  }
  function tunerLoop() {
    if (!tunerOn) return;
    tunerRaf = requestAnimationFrame(tunerLoop);
    const now = performance.now();
    if (!analyser || now - lastDetect < 60) {
      paintNeedle(null, false);
      return;
    }
    lastDetect = now;
    analyser.getFloatTimeDomainData(wave);
    const raw = detectPitch(wave, audioCtx.sampleRate || 48000);
    paintNeedle(raw, !!raw);
  }
  function paintNeedle(freq) {
    const targetHz = PITCH[state.stringSel];
    let cents = null;
    if (freq) {
      const folded = foldNear(freq, targetHz);
      cents = 1200 * Math.log2(folded / targetHz);
    }
    const goal = cents == null ? 0 : clamp(cents, -50, 50);
    needle += (goal - needle) * (cents == null ? 0.08 : 0.35);
    $("needle").setAttribute("transform", "rotate(" + (needle / 50 * 78).toFixed(2) + " 200 176)");
    if (cents == null) {
      $("tune-cents").textContent = "—";
      tuneDir = 0;
    } else {
      const rounded = Math.round(cents);
      const shown = clamp(rounded, -99, 99);
      $("tune-cents").textContent = (shown > 0 ? "+" : "") + shown;
      tuneDir = rounded < -7 ? -1 : rounded > 7 ? 1 : 0;
    }
    $("lab-flat").classList.toggle("hot", tuneDir < 0);
    $("lab-ok").classList.toggle("hot", cents != null && tuneDir === 0);
    $("lab-sharp").classList.toggle("hot", tuneDir > 0);
    placeHand();
  }

  function openNew() {
    $("modal").hidden = false;
    const input = $("name-input");
    input.value = "";
    input.focus();
  }
  function savePlayer(name) {
    const n = name.trim().slice(0, 24);
    if (!n) return;
    if (!state.players.includes(n)) state.players.push(n);
    state.current = n;
    persist();
    $("modal").hidden = true;
    go("song");
  }

  window.XBass = {
    setVolume: function (v) {
      v = clamp(+v || 0, 0, 1);
      try { if (ytPlayer && ytPlayer.setVolume) ytPlayer.setVolume(Math.round(v * 100)); } catch (e) {}
      if (mediaEl) { try { mediaEl.volume = v; } catch (e) {} }
    },
    playing: function () { return state.source ? mediaPlaying : freeRun; },
    rerender: function () { const el = $("note-strip"); if (el) el.dataset.key = ""; },
    setTrack: function (notes) {
      vis.shape = null; vis.left = null; vis.rh = null; vis.key = ""; vis.rY = null;
      if (!notes) { state.track = null; state.staffFrame = null; return; }
      // 3.5: keep technique hints (tech / accent / staccato / duration / chord size) for the stage's auto-detector
      state.track = notes.map((n) => ({ t: +n.t || 0, string: n.string | 0, fret: n.fret | 0, rest: !!n.rest, tech: n.tech, accent: n.accent, stac: n.stac, d: n.d, poly: n.poly })).sort((a, b) => a.t - b.t);
      state.staffFrame = frameOf(state.track);
    },
    clearTrack: function () {
      vis.shape = null; vis.left = null; vis.rh = null; vis.key = ""; vis.rY = null;
      state.track = null; state.staffFrame = null;
    },
    getTrack: function () { return state.track; },
    setClock: function (t) { clockOverride = t == null || t === "" ? null : +t; },
    hand: function () {
      const L = vis.left;
      return {
        shape: vis.shape,
        pf: vis.pf,
        tips: L ? L.tips.map((p) => ({ x: p.x, y: p.y, press: p.press })) : null
      };
    },
    noteScore: function () { return noteScore(); },
    lyricScore: function () { return lyricScore(); },
    syncNotes: function () { syncNotes(); },
    syncLyrics: function () { syncLyrics(); },
    open: function (name) { go(name); },
    loadTiming: function (key) { loadSongTiming(key || ""); },
    offsets: function () {
      return { n: state.noteOffset, l: state.lyricOffset, ns: !!state.noteSynced, ls: !!state.lyricSynced, key: state.songKey };
    },
    setWords: function (words) {
      state.words = (words || []).map((w) => ({ t: +w.t || 0, label: String(w.label || "") }));
      const el = $("lyric-strip");
      if (el) el.dataset.win = "";
    }
  };

  function setStatus(text, kind) {
    ["status-song", "status-play"].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.textContent = text || "";
      el.classList.toggle("warn", kind === "warn");
    });
  }
  function parseMaybe(text) {
    const s = String(text || "").trim();
    try { return JSON.parse(s); } catch (e) {}
    const a = s.indexOf("{"), b = s.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(s.slice(a, b + 1));
    const a2 = s.indexOf("["), b2 = s.lastIndexOf("]");
    if (a2 >= 0 && b2 > a2) return JSON.parse(s.slice(a2, b2 + 1));
    throw new Error("parse");
  }
  async function getJson(url) {
    const opt = {};
    if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) opt.signal = AbortSignal.timeout(20000);
    try {
      const r = await fetch(url, opt);
      if (r.ok) return await r.json();
    } catch (e) {}
    const r = await fetch("https://r.jina.ai/" + url, Object.assign({ headers: { Accept: "application/json" } }, opt));
    if (!r.ok) throw new Error("net");
    const wrap = await r.json();
    if (!wrap || !wrap.data || !wrap.data.content) throw new Error("empty");
    return parseMaybe(wrap.data.content);
  }
  function isBassTrack(tr) {
    const inst = tr.instrument || "";
    const blob = (inst + " " + (tr.name || "")).toLowerCase();
    const id = tr.instrumentId | 0;
    if (/drum/.test(inst.toLowerCase())) return false;
    if (id >= 32 && id <= 39) return true;
    return blob.indexOf("bass") >= 0;
  }
  function bassIndex(tracks) {
    let best = -1, score = -1;
    (tracks || []).forEach((tr, i) => {
      if (!isBassTrack(tr)) return;
      let sc = tr.views || 0;
      const id = tr.instrumentId | 0;
      if (id >= 32 && id <= 39) sc += 1e9;
      else if ((tr.instrument || "").toLowerCase().indexOf("bass") >= 0) sc += 5e8;
      else sc += 1e8;
      if ((tr.tuning || []).length === 4) sc += 1e7;
      if (sc > score) { score = sc; best = i; }
    });
    return best;
  }
  function toBass(midi) {
    const open = [28, 33, 38, 43];
    let best = null;
    for (let s = 0; s < 4; s++) {
      const fret = midi - open[s];
      if (fret >= 0 && fret <= 22 && (!best || fret < best.fret)) best = { string: s, fret: fret };
    }
    return best;
  }
  function beatSeconds(beat, bpm, beatType) {
    const whole = (beatType || 4) * (60 / (bpm || 120));
    const dur = beat.duration;
    let frac = 0.25;
    if (dur && dur.length === 2 && dur[1]) frac = dur[0] / dur[1];
    else if (beat.type) {
      frac = 1 / beat.type;
      let dots = beat.dots || 0, add = frac;
      while (dots-- > 0) { add /= 2; frac += add; }
    }
    return frac * whole;
  }
  function tabToNotes(part, points) {
    const tuning = part.tuning || [43, 38, 33, 28];
    const measures = part.measures || [];
    const tempos = (part.automations && part.automations.tempo) || [];
    const tempoAt = {};
    tempos.forEach((tp) => { if (tp && tp.measure != null) tempoAt[tp.measure] = tp; });
    let bpm = (tempos[0] && tempos[0].bpm) || 120;
    let beatType = (tempos[0] && tempos[0].type) || 4;
    const events = [];
    let notation = 0;
    measures.forEach((measure, mi) => {
      if (tempoAt[mi]) {
        if (tempoAt[mi].bpm) bpm = tempoAt[mi].bpm;
        if (tempoAt[mi].type) beatType = tempoAt[mi].type;
      }
      const beats = (measure.voices && measure.voices[0] && measure.voices[0].beats) || [];
      let off = 0;
      const local = [];
      beats.forEach((beat) => {
        if (!beat || beat.graceNote) return;
        if (beat.tempo && beat.tempo.bpm) bpm = beat.tempo.bpm;
        const sec = beatSeconds(beat, bpm, beatType);
        const ns = beat.notes || [];
        const tied = ns.length && ns.every((n) => n && n.tie === true);
        if (beat.rest || ns.some((n) => n && n.rest)) {
          local.push({ off: off, rest: true });
        } else if (!tied) {
          let low = null;
          ns.forEach((n) => {
            if (!n || n.rest || n.tie === true || n.fret == null || n.string == null) return;
            if (n.string < 0 || n.string >= tuning.length) return;
            const midi = tuning[n.string] + n.fret;
            if (low == null || midi < low) low = midi;
          });
          const mapped = low == null ? null : toBass(low);
          const has = (re) => [beat].concat(ns).some((o) => o && Object.keys(o).some((k) => re.test(k) && o[k]));
          if (mapped) local.push({ off: off, string: mapped.string, fret: mapped.fret, tech: has(/slap/i) ? "slap" : has(/pop/i) ? "pop" : has(/slide/i) ? "slide" : has(/hammer|pullOff|legato/i) ? "hammer" : has(/vibrato|bend/i) ? "vib" : undefined, accent: has(/accent/i), stac: has(/staccato|palmMute|dead/i), poly: ns.filter((n) => n && !n.rest && n.fret != null).length });
        }
        off += sec;
      });
      local.forEach((ev) => {
        const frac = off > 0 ? ev.off / off : 0;
        let tt = notation + ev.off;
        if (points && mi < points.length && isFinite(+points[mi])) {
          const a = +points[mi];
          const b = mi + 1 < points.length && isFinite(+points[mi + 1]) ? +points[mi + 1] : a + Math.max(off, 0.2);
          tt = b > a ? a + frac * (b - a) : a;
        }
        events.push({ t: Math.max(0, tt), string: ev.string || 0, fret: ev.fret || 0, rest: !!ev.rest, tech: ev.tech, accent: ev.accent, stac: ev.stac, poly: ev.poly });
      });
      notation += off;
    });
    events.sort((a, b) => a.t - b.t);
    const out = [];
    events.forEach((ev) => {
      const prev = out[out.length - 1];
      if (prev && Math.abs(prev.t - ev.t) < 0.02 && prev.rest === ev.rest && prev.string === ev.string && prev.fret === ev.fret) return;
      out.push(ev);
    });
    return out.filter((ev) => ev.rest || ev.fret >= 0).slice(0, 6000);
  }
  function pickVideo(videos, points, partIndex, hash) {
    function featScore(f) {
      if (f === "playthrough" || !f) return 3;
      if (f === "alternative") return 2;
      if (f === "backing") return 1;
      return 0;
    }
    function onTrack(p) {
      if (Array.isArray(p.tracks) && p.tracks.indexOf(partIndex) >= 0) return true;
      if (hash && Array.isArray(p.trackHashes) && p.trackHashes.indexOf(hash) >= 0) return true;
      return false;
    }
    let best = null, bestScore = -1;
    (points || []).forEach((p) => {
      if (!p || !p.videoId || !p.points || p.points.length < 4 || p.feature === "solo") return;
      const sc = p.points.length + (onTrack(p) ? 100000 : 0) + featScore(p.feature) * 1000;
      if (sc > bestScore) { bestScore = sc; best = p; }
    });
    if (best) return { id: best.videoId, points: best.points };
    const vids = (videos || []).filter((v) => v && v.videoId && v.status !== "failed" && v.feature !== "solo");
    vids.sort((a, b) => featScore(b.feature) - featScore(a.feature));
    return vids.length ? { id: vids[0].videoId, points: null } : null;
  }
  async function youtubeSearch(q) {
    const bases = [
      "https://inv.nadeko.net/api/v1/search?type=video&q=",
      "https://invidious.privacyredirect.com/api/v1/search?type=video&q="
    ];
    const query = encodeURIComponent(q + " official audio");
    for (let i = 0; i < bases.length; i++) {
      try {
        const r = await fetch(bases[i] + query);
        if (!r.ok) continue;
        const arr = await r.json();
        const hit = (arr || []).find((v) => v && /^[A-Za-z0-9_-]{11}$/.test(v.videoId || ""));
        if (hit) return hit.videoId;
      } catch (e) {}
    }
    return null;
  }
  function renderFind(records) {
    const box = $("find-results");
    box.replaceChildren();
    if (!records.length) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = t("noSongs");
      box.appendChild(p);
      return;
    }
    records.forEach((rec) => {
      const b = document.createElement("button");
      b.type = "button";
      const title = document.createElement("div");
      title.textContent = rec.title || "";
      const sub = document.createElement("small");
      sub.textContent = rec.artist || "";
      b.append(title, sub);
      b.addEventListener("click", () => { prepareSong(rec); });
      box.appendChild(b);
    });
  }
  async function runSearch(q) {
    const query = (q || "").trim();
    if (!query) return;
    setStatus(t("searching"));
    $("find-results").replaceChildren();
    try {
      const data = await getJson("https://www.songsterr.com/api/search?size=8&pattern=" + encodeURIComponent(query));
      const records = ((data && data.records) || []).filter((r) => r && r.songId && !r.isJunk).slice(0, 8);
      renderFind(records);
      setStatus(records.length ? "" : t("noSongs"), records.length ? "" : "warn");
    } catch (e) {
      setStatus(t("searchFail"), "warn");
    }
  }
  async function officialVideo(videos, artist, title) {
    const seen = {};
    const cands = [];
    (videos || []).forEach((v) => {
      if (!v || !v.videoId || seen[v.videoId] || v.feature === "solo" || v.feature === "backing") return;
      seen[v.videoId] = 1;
      cands.push(v);
    });
    cands.sort((a, b) => ((a.feature || "") === "" || a.feature === "playthrough" ? 0 : 1) - ((b.feature || "") === "" || b.feature === "playthrough" ? 0 : 1));
    const slice = cands.slice(0, 8);
    const infos = await Promise.all(slice.map(async (v) => {
      try {
        const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + v.videoId));
        if (!r.ok) return null;
        const d = await r.json();
        return { id: v.videoId, title: d.title || "", author: d.author_name || "" };
      } catch (e) { return null; }
    }));
    const song = (title || "").toLowerCase();
    const art = (artist || "").toLowerCase();
    let best = null, bestSc = 0;
    infos.forEach((info) => {
      if (!info) return;
      const tl = info.title.toLowerCase();
      const al = info.author.toLowerCase();
      if (song && tl.indexOf(song) < 0) return;
      let sc = 20;
      if (tl.indexOf("official audio") >= 0) sc += 80;
      else if (tl.indexOf("official") >= 0) sc += 50;
      if (art && al.indexOf(art) >= 0) sc += 25;
      if (al.indexOf("topic") >= 0) sc += 30;
      if (sc > bestSc) { bestSc = sc; best = info; }
    });
    return best && bestSc >= 70 ? best.id : null;
  }
  async function prepareSong(rec) {
    setStatus(t("preparing"));
    try {
      const meta = await getJson("https://www.songsterr.com/api/meta/" + rec.songId);
      const tracks = meta.tracks || [];
      const bi = bassIndex(tracks);
      const hash = bi >= 0 ? tracks[bi].hash : "";
      let pointsList = [];
      if (meta.revisionId) {
        try { pointsList = await getJson("https://www.songsterr.com/api/video-points/" + meta.songId + "/" + meta.revisionId + "/list"); }
        catch (e) { pointsList = []; }
      }
      const syncedPick = pickVideo(meta.videos, pointsList, bi, hash);
      let chosen = syncedPick && syncedPick.points ? syncedPick : null;
      if (!chosen) {
        const officialId = await officialVideo(meta.videos, rec.artist || meta.artist, rec.title || meta.title);
        if (officialId) {
          const synced = (pointsList || []).find((p) => p && p.videoId === officialId && p.points && p.points.length > 4);
          chosen = { id: officialId, points: synced ? synced.points : null };
        } else chosen = syncedPick;
      }
      if (!chosen) {
        const id = await youtubeSearch((rec.artist || "") + " " + (rec.title || ""));
        if (id) chosen = { id: id, points: null };
      }
      if (!chosen) { setStatus(t("noVideo"), "warn"); return; }
      let notes = null;
      if (bi >= 0 && meta.image && meta.revisionId) {
        try {
          const part = await getJson("https://dqsljvtekg760.cloudfront.net/" + meta.songId + "/" + meta.revisionId + "/" + meta.image + "/" + bi + ".json");
          notes = tabToNotes(part, chosen.points);
        } catch (e) { notes = null; }
      }
      const sounded = (notes || []).filter((n) => !n.rest);
      loadSongTiming("ss:" + rec.songId);
      state.lyricQuery = { artist: rec.artist || meta.artist || "", title: rec.title || meta.title || "" };
      state.words = [];
      lyricFor = "";
      const lyricEl = $("lyric-strip");
      if (lyricEl) lyricEl.dataset.win = "";
      if (sounded.length) {
        window.XBass.setTrack(notes);
        setStatus(t("ready") + " · Songsterr");
      } else {
        window.XBass.clearTrack();
        setStatus(t("noTab"), "warn");
      }
      startYouTube(chosen.id, "https://youtu.be/" + chosen.id);
      loadLyrics(state.lyricQuery.artist, state.lyricQuery.title, 0);
    } catch (e) {
      setStatus(t("searchFail"), "warn");
    }
  }

  const PITCHES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  const PPS = 118;
  const PLAYHEAD = 150;
  function pitchName(string, fret) {
    const midi = [28, 33, 38, 43][string] + fret;
    return PITCHES[((midi % 12) + 12) % 12];
  }
  function syncMap() {
    try { return JSON.parse(localStorage.getItem("xbass.sync") || "{}") || {}; } catch (e) { return {}; }
  }
  function readSync(key) {
    if (!key) return XBassScore.unpackSync(null);
    return XBassScore.unpackSync(syncMap()[key]);
  }
  function loadSongTiming(key) {
    const s = readSync(key);
    state.songKey = key || "";
    state.noteOffset = s.n || 0;
    state.lyricOffset = s.l || 0;
    state.noteSynced = s.ns;
    state.lyricSynced = s.ls;
    state.lyricAnchor = s.lAt;
    state.loopA = s.a;
    state.loopB = s.b;
    state.loopLock = s.lock;
    paintSyncButtons();
  }
  function saveSongSync() {
    const key = state.songKey;
    if (!key) return;
    const m = syncMap();
    m[key] = XBassScore.packSync(state);
    try { localStorage.setItem("xbass.sync", JSON.stringify(m)); } catch (e) {}
  }
  function paintSyncButtons() {
    const notesBtn = $("btn-sync-notes");
    const lyricBtn = $("btn-sync-lyrics");
    if (notesBtn) notesBtn.classList.toggle("set", !!state.noteSynced);
    if (lyricBtn) lyricBtn.classList.toggle("set", !!state.lyricSynced);
  }
  function flashSync(btn) {
    if (!btn) return;
    btn.classList.add("set", "did");
    clearTimeout(btn._flash);
    btn._flash = setTimeout(() => { btn.classList.remove("did"); }, 700);
  }
  function firstNoteTime() {
    const notes = soundedNotes();
    return notes.length ? notes[0].t : 0;
  }
  function syncNotes() {
    state.noteOffset = XBassScore.syncOffset(mediaTime(), XBassScore.firstSoundTime(state.track || []));
    state.noteSynced = true;
    saveSongSync();
    flashSync($("btn-sync-notes"));
  }
  function syncLyrics() {
    const words = state.words || [];
    const now = mediaTime();
    if (words.length) {
      state.lyricOffset = XBassScore.syncOffset(now, words[0].t);
      state.lyricAnchor = null;
    } else {
      state.lyricAnchor = now;
      state.lyricOffset = now;
    }
    state.lyricSynced = true;
    saveSongSync();
    flashSync($("btn-sync-lyrics"));
  }
  function eighth() { return 60 / (state.bpm || 96) / 2; }
  function grooveFrame() {
    if (!grooveFrame.frame) grooveFrame.frame = frameOf(grooveNotes(0, GN - 1, 0.25));
    return grooveFrame.frame;
  }
  function soundedNotes() {
    if (state.track && state.track.length) return state.track.filter((n) => n && !n.rest);
    const time = noteScore();
    const e = eighth();
    const k0 = Math.floor(time / e) - 3;
    return grooveNotes(k0, k0 + 18, e);
  }
  const DEMO_LYRIC = ["one", "and", "two", "and"];
  function lyricSource(score) {
    if (state.words && state.words.length) return state.words;
    if (state.track && state.track.length) return [];
    const e = eighth();
    const k0 = Math.floor((+score || 0) / e) - 3;
    const out = [];
    for (let k = Math.max(0, k0); k <= k0 + 18; k++) {
      out.push({ t: +(k * e).toFixed(4), label: DEMO_LYRIC[((k % 4) + 4) % 4] });
    }
    return out;
  }
  function frameOf(notes) {
    const ps = [];
    (notes || []).forEach((n) => {
      if (!n || n.rest) return;
      ps.push(XBassScore.staffPos(XBassScore.midiOf(n.string, n.fret)));
    });
    return XBassScore.staffFrame(ps);
  }
  function measureWord(label, size) {
    try {
      if (!measureWord.ctx) measureWord.ctx = document.createElement("canvas").getContext("2d");
      measureWord.ctx.font = "800 " + size + "px \"Avenir Next\", \"Segoe UI\", sans-serif";
      return measureWord.ctx.measureText(String(label || "")).width || size;
    } catch (e) {
      return String(label || "").length * size * 0.55;
    }
  }
  // ---- 3.3 engraved notation (Bravura outlines): clef, key, 4/4, beams, flags, rests, barlines ----
  const SHARP_PC = [6, 1, 8, 3, 10, 5, 0];
  const FLAT_PC = [10, 3, 8, 1, 6, 11, 4];
  const SHARP_POS = [6, 3, 7, 4, 1, 5, 2];
  const FLAT_POS = [2, 5, 1, 4, 0, 3, -1];
  const DIA_SHARP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const DIA_FLAT = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  function keyOf(notes) {
    const cnt = new Array(12).fill(0);
    (notes || []).forEach((n) => { if (n && !n.rest) cnt[((XBassScore.midiOf(n.string, n.fret) % 12) + 12) % 12]++; });
    let best = { n: 0, type: "#", miss: 1e9 };
    for (let type = 0; type < 2; type++) {
      for (let n = 0; n <= 5; n++) {
        if (type === 1 && n === 0) continue;
        const scale = new Set(LETTER_PC);
        const order = type ? FLAT_PC : SHARP_PC;
        for (let i = 0; i < n; i++) { const pc = order[i]; scale.delete(type ? (pc + 1) % 12 : (pc + 11) % 12); scale.add(pc); }
        let miss = 0;
        for (let pc = 0; pc < 12; pc++) if (!scale.has(pc)) miss += cnt[pc];
        miss += n * 0.01;
        if (miss < best.miss) best = { n: n, type: type ? "b" : "#", miss: miss };
      }
    }
    return best;
  }
  function spell(midi, key) {
    const pc = ((midi % 12) + 12) % 12;
    const oct = Math.floor(midi / 12) - 1;
    const flat = key.type === "b";
    const dia = (flat ? DIA_FLAT : DIA_SHARP)[pc];
    const letterPc = LETTER_PC[dia];
    let acc = pc - letterPc; if (acc > 6) acc -= 12; if (acc < -6) acc += 12;
    const order = key.type === "b" ? FLAT_PC : SHARP_PC;
    let keyAcc = 0;
    for (let i = 0; i < key.n; i++) {
      const kp = order[i];
      const kl = key.type === "b" ? (kp + 1) % 12 : (kp + 11) % 12;
      if (kl === letterPc) keyAcc = key.type === "b" ? -1 : 1;
    }
    return { pos: oct * 7 + dia - 18, acc: acc, show: acc !== keyAcc ? (acc > 0 ? "sharp" : acc < 0 ? "flat" : "natural") : "" };
  }
  function glyph(root, name, x, y, sp, color) {
    const g = window.XBassGlyphs && XBassGlyphs.g[name];
    if (!g) return 0;
    const k = sp / 250;
    root.appendChild(svg("path", { d: g.d, fill: color, transform: "translate(" + x.toFixed(2) + "," + y.toFixed(2) + ") scale(" + k.toFixed(4) + "," + (-k).toFixed(4) + ")" }));
    return g.w * k;
  }
  function renderStaff(score, notes, curIdx) {
    const el = $("note-strip");
    if (!el) return;
    const w = Math.max(80, el.clientWidth || 300);
    const h = Math.max(64, el.clientHeight || 96);
    let root = el.querySelector("svg");
    if (!root) { root = svg("svg", { class: "staff-svg" }); el.appendChild(root); }
    root.setAttribute("viewBox", "0 0 " + w + " " + h);
    root.setAttribute("preserveAspectRatio", "none");
    while (root.firstChild) root.removeChild(root.firstChild);
    const P = window.XBassPrefs33 || {};
    const mode = P.notation || "std";
    const INK = "#eef2f8", LINE = "rgba(196,206,224,.55)", NOW = "#ff3448";
    const beat = 60 / (state.bpm || 96);
    const t0 = score - (PLAYHEAD + 28) / PPS;
    const t1 = score + (w - PLAYHEAD) / PPS + 0.45;
    const origin = state.track && state.track.length ? state.track[0].t : 0;
    const xOf = (t) => PLAYHEAD + (t - score) * PPS;
    if (mode === "tab") {
      const top = 14, bot = h - 14, gap = (bot - top) / 3;
      for (let i = 0; i < 4; i++) root.appendChild(svg("line", { x1: 6, y1: (top + i * gap).toFixed(1), x2: w, y2: (top + i * gap).toFixed(1), stroke: LINE, "stroke-width": 1.2 }));
      ["G", "D", "A", "E"].forEach((L, i) => { const tx = svg("text", { x: 10, y: (top + i * gap + 4).toFixed(1), fill: "#8ea0bd", "font-size": 11, "font-weight": 800 }); tx.textContent = L; root.appendChild(tx); });
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (n.t < t0 || n.t > t1) continue;
        const x = xOf(n.t), y = top + (3 - n.string) * gap;
        root.appendChild(svg("rect", { x: (x - 8).toFixed(1), y: (y - 8).toFixed(1), width: 16, height: 16, rx: 4, fill: "#0d1322" }));
        const tx = svg("text", { x: x.toFixed(1), y: (y + 5).toFixed(1), "text-anchor": "middle", fill: i === curIdx ? NOW : INK, "font-size": 14, "font-weight": 800 });
        tx.textContent = String(n.fret); root.appendChild(tx);
      }
      root.appendChild(svg("line", { class: "playhead", x1: PLAYHEAD, y1: 1, x2: PLAYHEAD, y2: h - 1, stroke: NOW, "stroke-width": 2 }));
      return;
    }
    const frame = state.staffFrame || grooveFrame();
    const top = mode === "both" ? 10 : 12;
    const bottom = mode === "both" ? h - 22 : h - 12;
    const yFor = (pos) => XBassScore.yOnStaff(pos, frame, top, bottom);
    const step = Math.max(3, yFor(0) - yFor(1));
    const sp = step * 2;
    XBassScore.LINES.forEach((line) => {
      const y = yFor(line);
      root.appendChild(svg("line", { class: "staff-line", "data-line": String(line), x1: 4, y1: y.toFixed(2), x2: w, y2: y.toFixed(2), stroke: LINE, "stroke-width": 1.1 }));
    });
    if (!renderStaff.key || renderStaff.keyFor !== state.track) {
      renderStaff.key = keyOf(state.track && state.track.length ? state.track : notes);
      renderStaff.keyFor = state.track;
    }
    const key = renderStaff.key;
    // barlines
    const bar = beat * 4;
    for (let b = Math.ceil((t0 - origin) / bar); origin + b * bar <= t1; b++) {
      const x = xOf(origin + b * bar) - sp * 0.9;
      root.appendChild(svg("line", { x1: x.toFixed(1), y1: yFor(8).toFixed(1), x2: x.toFixed(1), y2: yFor(0).toFixed(1), stroke: "rgba(210,220,236,.8)", "stroke-width": 1.3 }));
    }
    // classify + spell visible notes
    const vis2 = [];
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      if (n.t < t0 - 1 || n.t > t1 + 1) continue;
      const midi = XBassScore.midiOf(n.string, n.fret);
      const sp2 = spell(midi, key);
      const nextT = notes[i + 1] ? notes[i + 1].t : n.t + beat;
      const dur = Math.max(0.05, nextT - n.t) / beat;
      const kind = dur >= 3.5 ? "w" : dur >= 1.6 ? "h" : dur >= 0.75 ? "q" : dur >= 0.375 ? "8" : "16";
      vis2.push({ i: i, n: n, x: xOf(n.t), pos: sp2.pos + (frame.shift || 0), acc: sp2.show, kind: kind, color: i === curIdx ? NOW : INK, grp: Math.floor((n.t - origin + 1e-3) / (beat * 2)) });
      // rests in long gaps
      if (dur >= 1.5 && kind !== "h" && kind !== "w") {
        const rx = xOf(n.t + beat);
        glyph(root, "restQuarter", rx, yFor(4), sp, "rgba(230,236,246,.85)");
      }
    }
    // beam groups (eighths and sixteenths within each half bar)
    const groups = [];
    let cur = null;
    vis2.forEach((v) => {
      const beamable = v.kind === "8" || v.kind === "16";
      if (beamable && cur && cur.grp === v.grp && cur.items.length < 4) cur.items.push(v);
      else { cur = beamable ? { grp: v.grp, items: [v] } : null; if (cur) groups.push(cur); }
    });
    const stemLen = sp * 3.4;
    const headW = sp * 1.18;
    vis2.forEach((v) => {
      const y = yFor(v.pos);
      if (v.pos <= -2) for (let p = -2; p >= Math.floor(v.pos / 2) * 2; p -= 2) root.appendChild(svg("line", { x1: (v.x - headW * 0.85).toFixed(1), y1: yFor(p).toFixed(2), x2: (v.x + headW * 0.85).toFixed(1), y2: yFor(p).toFixed(2), stroke: INK, "stroke-width": 1.2 }));
      if (v.pos >= 10) for (let p = 10; p <= Math.floor(v.pos / 2) * 2; p += 2) root.appendChild(svg("line", { x1: (v.x - headW * 0.85).toFixed(1), y1: yFor(p).toFixed(2), x2: (v.x + headW * 0.85).toFixed(1), y2: yFor(p).toFixed(2), stroke: INK, "stroke-width": 1.2 }));
      if (v.acc) glyph(root, v.acc, v.x - headW * 0.5 - sp * 1.15, y, sp, v.color);
      const head = v.kind === "w" ? "headWhole" : v.kind === "h" ? "headHalf" : "headBlack";
      glyph(root, head, v.x - headW / 2, y, sp, v.color);
      v.y = y;
      if (mode === "both") {
        const tx = svg("text", { x: v.x.toFixed(1), y: (h - 6).toFixed(1), "text-anchor": "middle", fill: v.color === NOW ? NOW : "#9fb0cc", "font-size": 11, "font-weight": 800 });
        tx.textContent = String(v.n.fret); root.appendChild(tx);
      }
    });
    const inGroup = new Set();
    groups.forEach((g) => {
      if (g.items.length < 2) return;
      g.items.forEach((v) => inGroup.add(v));
      const avg = g.items.reduce((a, v) => a + v.pos, 0) / g.items.length;
      const up = avg < 4;
      const dir = up ? -1 : 1;
      const sx = (v) => v.x + (up ? headW / 2 - 0.6 : -headW / 2 + 0.6);
      const a = g.items[0], b = g.items[g.items.length - 1];
      let ya = a.y + dir * stemLen, yb = b.y + dir * stemLen;
      const slope = clamp(yb - ya, -sp, sp);
      const ext = up ? Math.min.apply(null, g.items.map((v) => v.y + dir * stemLen)) : Math.max.apply(null, g.items.map((v) => v.y + dir * stemLen));
      ya = ext - slope / 2; yb = ext + slope / 2;
      if (up) { const m = Math.min(ya, yb); if (m > ext) { ya -= m - ext; yb -= m - ext; } }
      const x0 = sx(a), x1 = sx(b);
      const yAt = (x) => ya + (yb - ya) * (x1 === x0 ? 0 : (x - x0) / (x1 - x0));
      const th = sp * 0.5;
      const beamColor = g.items.some((v) => v.color === NOW) ? INK : INK;
      g.items.forEach((v) => {
        const x = sx(v);
        root.appendChild(svg("line", { x1: x.toFixed(2), y1: v.y.toFixed(2), x2: x.toFixed(2), y2: yAt(x).toFixed(2), stroke: v.color, "stroke-width": Math.max(1.1, sp * 0.12) }));
      });
      const poly = (xa, xb, off) => {
        const p1 = yAt(xa) - dir * off, p2 = yAt(xb) - dir * off;
        const d = up ? th : -th;
        return "M" + xa.toFixed(2) + "," + p1.toFixed(2) + "L" + xb.toFixed(2) + "," + p2.toFixed(2) + "L" + xb.toFixed(2) + "," + (p2 + d).toFixed(2) + "L" + xa.toFixed(2) + "," + (p1 + d).toFixed(2) + "Z";
      };
      root.appendChild(svg("path", { d: poly(x0, x1, 0), fill: beamColor }));
      for (let k = 0; k < g.items.length; k++) {
        const v = g.items[k];
        if (v.kind !== "16") continue;
        const x = sx(v);
        const nx = g.items[k + 1] && g.items[k + 1].kind === "16" ? sx(g.items[k + 1]) : null;
        if (nx != null) root.appendChild(svg("path", { d: poly(x, nx, -sp * 0.75 * (up ? 1 : -1) * -1), fill: beamColor }));
        else if (!(k > 0 && g.items[k - 1].kind === "16")) root.appendChild(svg("path", { d: poly(x - sp * 0.9, x, -sp * 0.75 * (up ? 1 : -1) * -1), fill: beamColor }));
      }
    });
    vis2.forEach((v) => {
      if (inGroup.has(v) || v.kind === "w") return;
      const up = v.pos < 4, dir = up ? -1 : 1;
      const x = v.x + (up ? headW / 2 - 0.6 : -headW / 2 + 0.6);
      const ye = v.y + dir * stemLen;
      root.appendChild(svg("line", { x1: x.toFixed(2), y1: v.y.toFixed(2), x2: x.toFixed(2), y2: ye.toFixed(2), stroke: v.color, "stroke-width": Math.max(1.1, sp * 0.12) }));
      if (v.kind === "8" || v.kind === "16") glyph(root, (v.kind === "8" ? "flag8" : "flag16") + (up ? "Up" : "Down"), x - 0.4, ye, sp, v.color);
    });
    // header (clef, key, time) on glass so scrolling notes pass beneath it
    let hx = 6;
    const headerW = sp * (3.2 + key.n * 1.05 + 2.2);
    root.appendChild(svg("rect", { x: 0, y: 0, width: (headerW + 8).toFixed(1), height: h, fill: "#0d1322" }));
    XBassScore.LINES.forEach((line) => { const y = yFor(line); root.appendChild(svg("line", { x1: 4, y1: y.toFixed(2), x2: (headerW + 8).toFixed(1), y2: y.toFixed(2), stroke: LINE, "stroke-width": 1.1 })); });
    hx += glyph(root, "fClef", hx, yFor(6), sp, INK) + sp * 0.5;
    const kp = key.type === "b" ? FLAT_POS : SHARP_POS;
    for (let i = 0; i < key.n; i++) hx += glyph(root, key.type === "b" ? "flat" : "sharp", hx, yFor(kp[i] + (frame.shift || 0) * 0), sp, INK) + sp * 0.12;
    hx += sp * 0.4;
    glyph(root, "ts4", hx, yFor(6), sp, INK);
    glyph(root, "ts4", hx, yFor(2), sp, INK);
    if (frame.shift) {
      const mark = svg("text", { x: 6, y: (yFor(-1)).toFixed(1), "font-size": Math.max(9, step * 1.6), fill: INK, "font-weight": 800, "font-family": "Georgia, serif" });
      mark.textContent = frame.shift >= 14 ? "15" : "8"; root.appendChild(mark);
    }
    root.appendChild(svg("line", { class: "playhead", x1: PLAYHEAD, y1: 1, x2: PLAYHEAD, y2: h - 1, stroke: NOW, "stroke-width": 2 }));
    root.appendChild(svg("path", { d: "M" + (PLAYHEAD - 5) + ",0 L" + (PLAYHEAD + 5) + ",0 L" + PLAYHEAD + ",7 Z", fill: NOW }));
  }
  function renderLyricStrip(score) {
    const el = $("lyric-strip");
    if (!el) return;
    const words = lyricSource(score);
    if (!words.length) {
      if (el.dataset.win !== "ph") {
        el.dataset.win = "ph";
        el.replaceChildren();
        const ph = document.createElement("span");
        ph.className = "lyric-ph";
        ph.textContent = "· · ·";
        el.appendChild(ph);
      }
      return;
    }
    const width = el.clientWidth || 280;
    let cur = -1;
    for (let i = 0; i < words.length; i++) {
      if (words[i].t <= score + 1e-4) cur = i;
      else break;
    }
    el.dataset.win = "live";
    el.replaceChildren();
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const x = PLAYHEAD + (w.t - score) * PPS;
      if (x < -20 || x > width + 8) continue;
      const next = words[i + 1] ? (words[i + 1].t - w.t) * PPS : 80;
      let size = 15;
      let tw = measureWord(w.label, size);
      while (size > 11 && tw > next - 4) {
        size -= 1;
        tw = measureWord(w.label, size);
      }
      const s = document.createElement("span");
      s.className = "lyric-word" + (i === cur ? " now" : "");
      s.textContent = w.label;
      s.style.left = (x - tw / 2).toFixed(1) + "px";
      s.style.fontSize = size + "px";
      el.appendChild(s);
    }
  }
  function renderKaraoke(noteT, lyricT) {
    const notes = soundedNotes();
    let cur = -1;
    for (let i = 0; i < notes.length; i++) {
      if (notes[i].t <= noteT + 1e-4) cur = i;   // 3.4: same threshold as noteAt() -> red note == finger strike
      else break;
    }
    renderStaff(noteT, notes, cur);
    placeMarkers(noteT);
    renderLyricStrip(lyricT);
  }
  function parseLrc(text) {
    const rows = [];
    String(text || "").split(/\n/).forEach((line) => {
      const m = line.match(/\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)/);
      if (!m) return;
      const words = m[3].trim();
      if (!words) return;
      rows.push({ t: (+m[1]) * 60 + (+m[2]), text: words });
    });
    rows.sort((a, b) => a.t - b.t);
    const out = [];
    rows.forEach((row, i) => {
      const parts = row.text.split(/\s+/).filter(Boolean);
      const next = rows[i + 1] ? rows[i + 1].t : row.t + 3;
      const span = Math.max(0.4, next - row.t);
      const weight = parts.reduce((s, w) => s + Math.max(1, w.length), 0);
      let acc = 0;
      parts.forEach((w) => {
        const dur = span * (Math.max(1, w.length) / weight);
        out.push({ t: row.t + acc, label: w, line: i });
        acc += dur;
      });
    });
    return out;
  }
  async function loadLyrics(artist, title, duration) {
    const token = ++loadLyrics.token;
    const lyric = $("lyric-strip");
    if (!artist || !title || !duration) return;   // 3.6: wait for the real duration so the right recording/edit is picked
    try {
      const url = "https://lrclib.net/api/search?artist_name=" + encodeURIComponent(artist) + "&track_name=" + encodeURIComponent(title);
      const r = await fetch(url);
      if (!r.ok || token !== loadLyrics.token) return;
      const list = await r.json();
      if (!Array.isArray(list) || token !== loadLyrics.token) return;
      const want = title.toLowerCase();
      let best = null, bestD = 1e9;
      list.forEach((item) => {
        if (!item || !item.syncedLyrics) return;
        const name = (item.trackName || "").toLowerCase();
        if (name && want && name.indexOf(want.slice(0, 8)) < 0 && want.indexOf(name.slice(0, 8)) < 0) return;
        const d = duration ? Math.abs((+item.duration || 0) - duration) : 0;
        if (d < bestD) { bestD = d; best = item; }
      });
      if (!best || token !== loadLyrics.token) return;
      if (bestD > 6) { state.words = []; if (lyric) lyric.dataset.win = ""; return; }   // 3.6: wrong edit = no lyrics, never drifting ones
      state.words = parseLrc(best.syncedLyrics);
      if (state.lyricAnchor != null && state.words.length) {
        state.lyricOffset = XBassScore.syncOffset(state.lyricAnchor, state.words[0].t);
        state.lyricAnchor = null;
        saveSongSync();
      }
      if (lyric) lyric.dataset.win = "";
    } catch (e) {}
  }
  loadLyrics.token = 0;
  function maybeLyrics() {
    const q = state.lyricQuery;
    if (!q || !ytPlayer || !ytPlayer.getDuration) return;
    let dur = 0;
    try { dur = ytPlayer.getDuration() || 0; } catch (e) {}
    if (dur < 1) return;
    const key = (state.source && state.source.id) + ":" + Math.round(dur);
    if (lyricFor === key) return;
    lyricFor = key;
    loadLyrics(q.artist, q.title, dur);
  }
  function loopBounds() {
    let a = state.loopA;
    let b = state.loopB;
    if (a == null || b == null || !isFinite(a) || !isFinite(b)) {
      const t0 = firstNoteTime();
      a = t0;
      b = t0 + 8;
    }
    if (b < a) { const swap = a; a = b; b = swap; }
    if (b - a < 0.35) b = a + 0.35;
    return { a: a, b: b };
  }
  function holdLoop() {
    if (!state.loopLock || !mediaPlaying || !state.source) return;
    const bounds = loopBounds();
    const start = Math.max(0, bounds.a + (state.noteOffset || 0));
    const end = Math.max(start + 0.35, bounds.b + (state.noteOffset || 0));
    const mt = mediaTime();
    if (mt >= end - 0.04 || mt < start - 0.15) {
      if (!seekHold || Math.abs(seekHold.t - start) > 0.25) seekTo(start, false);
    }
  }
  function timeFromX(clientX) {
    const strip = $("note-strip");
    if (!strip) return noteScore();
    const rect = strip.getBoundingClientRect();
    return noteScore() + ((clientX - rect.left) - PLAYHEAD) / PPS;
  }
  function placeMarkers(score) {
    const strip = $("note-strip");
    if (!strip) return;
    const w = strip.clientWidth || 280;
    const bounds = loopBounds();
    const x1 = PLAYHEAD + (bounds.a - score) * PPS;
    const x2 = PLAYHEAD + (bounds.b - score) * PPS;
    [["loop-a", x1], ["loop-b", x2]].forEach(([id, x]) => {
      const el = $(id);
      if (!el) return;
      const shown = Math.max(0, Math.min(w - 32, x - 16));
      el.style.transform = "translate3d(" + shown.toFixed(1) + "px,0,0)";
      el.classList.toggle("locked", !!state.loopLock);
    });
    const span = $("loop-span");
    if (!span) return;
    const left = Math.max(0, Math.min(x1, x2));
    const right = Math.min(w, Math.max(x1, x2));
    span.classList.toggle("locked", !!state.loopLock);
    if (right - left < 1) {
      span.style.opacity = "0";
    } else {
      span.style.opacity = "1";
      span.style.transform = "translate3d(" + left.toFixed(1) + "px,0,0)";
      span.style.width = (right - left).toFixed(1) + "px";
    }
  }
  function toggleLoopLock() {
    const bounds = loopBounds();
    state.loopA = bounds.a;
    state.loopB = bounds.b;
    state.loopLock = !state.loopLock;
    saveSongSync();
    if (state.loopLock) seekTo(Math.max(0, bounds.a + (state.noteOffset || 0)), false);
  }
  function bindMarkers() {
    ["loop-a", "loop-b"].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        const bounds = loopBounds();
        state.loopA = bounds.a;
        state.loopB = bounds.b;
        const which = el.dataset.which === "b" ? "b" : "a";
        const cur = which === "a" ? state.loopA : state.loopB;
        markDrag = { which: which, moved: false, x: e.clientX, y: e.clientY, grab: timeFromX(e.clientX) - cur };
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
      });
    });
    window.addEventListener("pointermove", (e) => {
      if (!markDrag) return;
      const dx = e.clientX - markDrag.x;
      const dy = e.clientY - markDrag.y;
      if (!markDrag.moved && dx * dx + dy * dy < 36) return;
      markDrag.moved = true;
      if (state.loopLock) return;
      const t = timeFromX(e.clientX) - markDrag.grab;
      const gap = 0.35;
      if (markDrag.which === "a") state.loopA = Math.min(t, state.loopB - gap);
      else state.loopB = Math.max(t, state.loopA + gap);
    });
    const endDrag = (canToggle) => {
      if (!markDrag) return;
      const moved = markDrag.moved && !state.loopLock;
      const tapped = !markDrag.moved;
      markDrag = null;
      if (tapped && canToggle) toggleLoopLock();
      else if (moved) {
        const bounds = loopBounds();
        state.loopA = bounds.a;
        state.loopB = bounds.b;
        saveSongSync();
      }
    };
    window.addEventListener("pointerup", () => endDrag(true));
    window.addEventListener("pointercancel", () => endDrag(false));
  }
  function bindStrip() {
    const strip = $("note-strip");
    if (!strip) return;
    let drag = null;
    strip.addEventListener("pointerdown", (e) => {
      pauseMedia();
      drag = { x: e.clientX, t: mediaTime() };
      try { strip.setPointerCapture(e.pointerId); } catch (err) {}
    });
    strip.addEventListener("pointermove", (e) => {
      if (!drag) return;
      seekTo(drag.t - (e.clientX - drag.x) / PPS, true);
    });
    const end = (e) => {
      if (!drag) return;
      seekTo(drag.t - (e.clientX - drag.x) / PPS, false);
      drag = null;
    };
    strip.addEventListener("pointerup", end);
    strip.addEventListener("pointercancel", end);
  }

  function clickSound() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!clickSound.ctx) clickSound.ctx = new Ctx();
      const ctx = clickSound.ctx;
      if (ctx.state === "suspended") ctx.resume();
      const t0 = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(1320, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.06);
    } catch (e) {}
  }
  function runHit(kind) {
    if (kind === "new") openNew();
    else if (kind === "saved") go("players");
    else if (kind === "continue") {
      if (!state.current && state.players.length) state.current = state.players[state.players.length - 1];
      persist();
      go("song");
    } else if (kind === "settings") go("settings");
  }
  function runNav(n) {
    if (n === "back") back();
    else if (n === "home") home();
    else if (n === "song") toSong();
    else go(n);
  }
  function armHome() {
    document.querySelectorAll("#view-home .hit, #view-home [data-nav]").forEach((el) => {
      const fire = (e) => {
        if (e.type === "pointerdown" && e.button != null && e.button !== 0) return;
        const now = performance.now();
        if (now - tapLock < 350) return;
        tapLock = now;
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        el.classList.add("pressed");
        clickSound();
        const spec = HITS.find((h) => h[0] === el.id);
        const nav = el.dataset.nav;
        setTimeout(() => {
          el.classList.remove("pressed");
          if (spec) runHit(spec[5]);
          else if (nav) runNav(nav);
        }, 55);
      };
      el.addEventListener("pointerdown", fire);
      el.addEventListener("touchstart", fire, { passive: false });
    });
  }
  function ensureStage() {
    if (stageReady) return;
    stageReady = true;
    buildStage();
    buildHead();
    setBpm(state.bpm);
    $("speed").value = String(state.speed || 1);
    $("speed-val").textContent = (state.speed || 1).toFixed(2) + "×";
    $("btn-loop").classList.toggle("on", !!state.loop);
    selectString(state.stringSel);
  }
  function bindSyncTap(id, fn) {
    const el = $(id);
    if (!el) return;
    let last = 0;
    el.addEventListener("pointerdown", (e) => {
      if (e.button != null && e.button !== 0) return;
      const now = performance.now();
      if (now - last < 280) return;
      last = now;
      e.preventDefault();
      e.stopPropagation();
      fn();
    });
  }

  function boot() {
    armHome();
    layoutHome();
    applyI18n();

    document.body.addEventListener("click", (e) => {
      if (performance.now() - tapLock < 450 && e.target.closest && e.target.closest("#view-home")) return;
      const nav = e.target.closest("[data-nav]");
      if (nav) {
        runNav(nav.dataset.nav);
        return;
      }
      const hit = e.target.closest(".hit");
      if (hit) {
        const spec = HITS.find((h) => h[0] === hit.id);
        if (!spec) return;
        runHit(spec[5]);
        return;
      }
      const mute = e.target.closest("[data-mute]");
      if (mute) {
        const k = mute.dataset.mute;
        mutes[k] = !mutes[k];
        mute.classList.toggle("off", mutes[k]);
        mute.setAttribute("aria-pressed", mutes[k] ? "true" : "false");
      }
      const sb = e.target.closest("#str-btns button");
      if (sb) selectString(+sb.dataset.string);
    });

    $("name-form").addEventListener("submit", (e) => { e.preventDefault(); savePlayer($("name-input").value); });
    $("name-cancel").addEventListener("click", () => { $("modal").hidden = true; });
    $("song-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = youtubeId($("song-url").value);
      const err = $("song-error");
      if (!id) { err.hidden = false; err.textContent = t("invalid"); return; }
      err.hidden = true;
      state.track = null;
      state.staffFrame = null;
      loadSongTiming("yt:" + id);
      state.lyricQuery = null;
      state.words = [];
      lyricFor = "";
      const lyrics = $("lyric-strip");
      if (lyrics) lyrics.dataset.win = "";
      startYouTube(id, $("song-url").value.trim());
    });
    $("find-form").addEventListener("submit", (e) => {
      e.preventDefault();
      runSearch($("find-q").value);
    });
    $("upload-btn").addEventListener("click", () => $("file-input").click());
    $("file-input").addEventListener("change", () => {
      const f = $("file-input").files && $("file-input").files[0];
      $("file-input").value = "";
      if (f) startFile(f);
    });
    $("btn-play").addEventListener("click", togglePlay);
    $("btn-back").addEventListener("click", () => seekBy(-10));
    $("btn-fwd").addEventListener("click", () => seekBy(10));
    document.documentElement.style.setProperty("--ph", PLAYHEAD + "px");
    bindSyncTap("btn-sync-notes", syncNotes);
    bindSyncTap("btn-sync-lyrics", syncLyrics);
    bindStrip();
    bindMarkers();
    $("btn-loop").addEventListener("click", () => {
      state.loop = !state.loop;
      $("btn-loop").classList.toggle("on", state.loop);
      $("btn-loop").setAttribute("aria-pressed", state.loop ? "true" : "false");
      if (mediaEl) mediaEl.loop = state.loop;
      persist();
    });
    $("speed").addEventListener("input", () => {
      state.speed = +$("speed").value;
      $("speed-val").textContent = state.speed.toFixed(2) + "×";
      applySpeed();
      persist();
    });
    $("bpm-dec").addEventListener("click", () => setBpm(state.bpm - 1));
    $("bpm-inc").addEventListener("click", () => setBpm(state.bpm + 1));
    $("bpm-tap").addEventListener("click", () => {
      const now = performance.now();
      if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
      taps.push(now);
      if (taps.length >= 2) {
        const span = taps[taps.length - 1] - taps[Math.max(0, taps.length - 5)];
        const steps = Math.min(4, taps.length - 1);
        setBpm(60000 / (span / steps));
      }
    });
    $("lang-en").addEventListener("click", () => { state.lang = "en"; persist(); applyI18n(); });
    $("lang-he").addEventListener("click", () => { state.lang = "he"; persist(); applyI18n(); });
    $("mic-btn").addEventListener("click", () => { tunerLeave(); tunerOn = true; tunerEnter(); });

    window.addEventListener("resize", () => { if (current === "home") layoutHome(); });
    if (window.visualViewport) window.visualViewport.addEventListener("resize", () => { if (current === "home") layoutHome(); });
    const later = () => { ensureStage(); };
    if (window.requestIdleCallback) requestIdleCallback(later, { timeout: 500 });
    else setTimeout(later, 0);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
