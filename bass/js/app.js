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
      settings: "SETTINGS", language: "LANGUAGE", song: "SONG SELECT", play: "PLAY",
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
  state.autoLyric501 = true;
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
  let ytQueue = [];
  let ytQueueAt = 0;
  let seekHold = null;
  let lyricFor = "";
  let ytApi = null;
  let mediaEl = null;
  let fileUrl = null;
  let pendingPlay = false;
  let rafId = 0;
  let lastTs = 0;
  const vis = {
    key: "", pf: "index", lastPluck: null, pluckString: 0, pluckStart: -1e9, shape: null, left: null, rY: null
  };
  const mutes = { guitar: false, piano: false, vocals: false, drums: false };
  let taps = [];
  let mediaPlaying = false;
  let chartFallback = false;
  let chartFallbackAt = 0;
  let chartFallbackBase = 0;
  let chartHold = null;
  let coachHoldT = null;
  let coachArmedKey = "";
  let studioMode = "play";
  let markDrag = null;
  let clockOverride = null;
  let freeTime = 0;
  let freeRun = false;
  let stageReady = false;
  let tapLock = 0;
  let lastChartT = 0;
  let lastClockSeen = -1;
  let clockMovedAt = 0;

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
    base.stringSel = clamp(base.stringSel | 0, 0, 5);
    base.players = Array.isArray(base.players) ? base.players.filter((n) => typeof n === "string").slice(0, 40) : [];
    base.recent = Array.isArray(base.recent) ? base.recent.filter((r) => r && r.id).slice(0, 12) : [];
    base.track = null;
    return base;
  }
  function persist() {
    try { if (typeof persistPlayer === "function") persistPlayer(); } catch (e) {}
    try {
      localStorage.setItem(KEY, JSON.stringify({
        players: state.players, recent: state.recent, current: state.current,
        lang: state.lang, bpm: state.bpm, stringSel: state.stringSel, speed: state.speed, loop: state.loop
      }));
    } catch (e) {}
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function paintSongSelectLabel() {
    const pack = I18N[state.lang] || I18N.en;
    const narrow = window.innerWidth < 520;
    const songBtn = $("btn-song");
    if (songBtn) songBtn.textContent = narrow ? (pack.songs || "SONGS") : (pack.song || "SONG SELECT");
    const songHead = document.querySelector("#view-song h1[data-i='song']");
    if (songHead) songHead.textContent = pack.song || "SONG SELECT";
  }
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
    paintSongSelectLabel();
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
  // One finger per fret: index covers the position fret, then middle, ring, pinky.
  // Frets 1-4 stay in first position, so fret 2 is the middle finger and fret 4 is the pinky.
  // Octaves (two strings and two frets) are index + pinky. Open strings press with nobody.
  function simandlShape(P) {
    P = Math.max(1, P | 0);
    return { system: "ofpf", p: P, frets: [P, P + 1, P + 2, P + 3], support: false };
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
      /* Only a chord sounding with this note is an octave grip. A later octave leap stays one finger per fret. */
      if (dt <= 0.045 && dt < bestDt) { bestDt = dt; best = n; }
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
    const i = (note.fret | 0) - (shape.p || shape.frets[0] || 1);
    if (i < 0 || i > 3) return -1;
    return i;
  }
  function shapeCovers(shape, fret) {
    if (!shape || shape.system === "octave") return false;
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
    /* Frets 1-4 stay in first position: index on 1, middle on 2, ring on 3, pinky on 4. */
    if ((note.fret | 0) <= 4) return ofpfShape(1);
    /* Higher notes shift so one finger still owns one fret. Fret 5 sits under the pinky from second position. */
    let P = lo;
    if (note.fret < P) P = note.fret;
    if (note.fret > P + 3) P = note.fret - 3;
    if (hi > P + 3) P = Math.max(1, hi - 3);
    if (P < 1) P = 1;
    if (P > note.fret) P = note.fret;
    return ofpfShape(P);
  }
  function pluckStateAt(time) {
    const notes = (state.track && state.track.length) ? state.track : [];
    let prev = null;
    let pf = "index";
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      if (!n || n.t > time + 1e-4) break;
      if (n.rest) continue;
      const stringNow = n.string | 0;
      /* Walking alternates index and middle. A drop to a lower string rakes with the same finger. */
      if (!prev) pf = "index";
      else if (stringNow < prev.string) pf = prev.finger;
      else pf = prev.finger === "index" ? "middle" : "index";
      prev = { string: stringNow, finger: pf };
    }
    return { pf: pf, lastPluck: prev };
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
    /* A fret inside 1-4 is always first position, even if the previous note sat higher up the neck. */
    if ((note.fret | 0) >= 1 && (note.fret | 0) <= 4) {
      const shape = ofpfShape(1);
      shape.press = pressFinger(shape, note);
      shape.string = note.string | 0;
      return shape;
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
    if (host && window.XBassStage33) {
      XBassStage33.mount(host);
      if (!host.dataset.tap40) { host.dataset.tap40 = "1"; host.addEventListener("pointerdown", practiceTap); }
      return;
    }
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
    for (let n = 0; n <= 20; n++) {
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
    [3, 5, 7, 9, 15, 17, 19].forEach((n) => {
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
    // 3.8: model-specific headstock (Fender / Music Man / Ibanez / Rickenbacker) with real 4/5/6 peg layouts,
    // painted by XBassHead38; each string runs nut -> its own post, the hand targets that string's key
    const NSt = window.XBassStrings37 ? XBassStrings37.n() : 4;
    const S = 1.1, nutX = 270, CY = 170;
    const G = window.XBassStage33 && XBassStage33.geo;
    const gap = G && G.syB.length === NSt && NSt > 1 ? G.syB[1] - G.syB[0] : (NSt === 6 ? 16.5 : NSt === 5 ? 19.1 : 23.3);
    const ysC = []; for (let i = 0; i < NSt; i++) ysC.push((i - (NSt - 1) / 2) * gap);
    const stringY = ysC.map((v) => CY + v * S);
    const look = Object.assign({}, window.XBassPrefs33 || {});
    let art = null;
    try { art = window.XBassHead38 ? XBassHead38.tunerArt({ n: NSt, ys: ysC, S: S, nutX: nutX, cy: CY, look: look }) : null; } catch (e) { art = null; }
    const pegs = art ? art.pegs : [];
    if (state.stringSel >= NSt) state.stringSel = NSt - 1;
    buildHead.n = NSt;
    const sb = $("str-btns");
    if (sb) { const nm = window.XBassStrings37 ? XBassStrings37.names() : STR; sb.innerHTML = nm.map((L, i) => '<button type="button" data-string="' + i + '"' + (i === state.stringSel ? ' class="on"' : "") + ">" + L + "</button>").join(""); }
    state._pegs = pegs.map((p) => ({ x: p.kx, y: p.ky, side: p.side }));
    const board = $("hs-board");
    if (board) { board.setAttribute("y", CY - 57 * S); board.setAttribute("height", 114 * S); }
    const frets = $("hs-frets");
    frets.replaceChildren();
    for (let i = 0; i < 7; i++) {
      const x = 28 + i * 34;
      frets.appendChild(svg("line", { x1: x, y1: CY - 57 * S + 3, x2: x, y2: CY + 57 * S - 3, stroke: "#e9e2d4", "stroke-width": 2.2 }));
    }
    const hi = $("hs-img");
    if (hi && art) { hi.setAttribute("href", art.url); hi.setAttribute("x", art.x); hi.setAttribute("y", art.y); hi.setAttribute("width", art.w); hi.setAttribute("height", art.h); }
    const sg = $("hs-strings");
    const pg = $("hs-pegs");
    sg.replaceChildren();
    pg.replaceChildren();
    pegs.forEach((p) => {
      const i = p.s, y = stringY[i];
      sg.appendChild(svg("polyline", {
        id: "hss" + i,
        points: "12," + y + " " + nutX + "," + y + " " + p.ex.toFixed(1) + "," + p.ey.toFixed(1),
        fill: "none",
        stroke: i === state.stringSel ? "#e1061c" : "#c6ccd5",
        "stroke-width": i === state.stringSel ? 3.4 : 2.2 - i * 0.15,
        "stroke-linecap": "round",
        "stroke-linejoin": "round"
      }));
      const g = svg("g", { id: "peg" + i, transform: "translate(" + p.kx.toFixed(1) + "," + p.ky.toFixed(1) + ")" });
      g.appendChild(svg("circle", { r: 20, fill: "none", stroke: i === state.stringSel ? "#e1061c" : "transparent", "stroke-width": 2.6 }));
      pg.appendChild(g);
    });
    buildTunerHand(true);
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

  function homeFit(vw, vh) {
    const portrait = vh > vw + 8, iw = 1280, ih = 720;
    const padX = portrait ? 14 : 18;
    const padTop = portrait ? 54 : 10;
    const maxH = portrait ? vh * 0.46 : vh - 16;
    const scale = Math.min((vw - padX * 2) / iw, maxH / ih);
    const dw = iw * scale, dh = ih * scale;
    return { portrait: portrait, scale: scale, ox: (vw - dw) / 2, oy: portrait ? padTop : (vh - dh) / 2, dw: dw, dh: dh };
  }
  function layoutHome() {
    const view = $("view-home");
    const vw = view.clientWidth, vh = view.clientHeight;
    if (!vw || !vh) return;
    const fit = homeFit(vw, vh);
    const bg = view.querySelector(".home-bg");
    const hide = $("home-btn-hide");
    if (bg) {
      bg.style.left = fit.ox + "px";
      bg.style.top = fit.oy + "px";
      bg.style.width = fit.dw + "px";
      bg.style.height = fit.dh + "px";
      bg.style.maxWidth = "100%";
      bg.style.objectFit = "contain";
    }
    if (hide) {
      hide.style.left = (fit.ox + 448 * fit.scale) + "px";
      hide.style.top = (fit.oy + 398 * fit.scale) + "px";
      hide.style.width = (460 * fit.scale) + "px";
      hide.style.height = (268 * fit.scale) + "px";
    }
    if (fit.portrait) {
      const bw = Math.min(320, Math.max(220, vw - 36));
      const bh = 52;
      const left = Math.round((vw - bw) / 2);
      const top0 = Math.round(Math.min(vh - 3 * (bh + 10) - 36, fit.oy + fit.dh + 22));
      ["hit-new", "hit-saved", "hit-go"].forEach((id, i) => {
        const el = $(id);
        if (!el) return;
        el.style.left = left + "px";
        el.style.top = (top0 + i * (bh + 10)) + "px";
        el.style.width = bw + "px";
        el.style.height = bh + "px";
        el.style.right = "auto";
      });
    } else {
      HITS.forEach(([id, x, y, w, h]) => {
        const el = $(id);
        if (!el || id === "hit-gear") return;
        el.style.left = (fit.ox + x * fit.scale) + "px";
        el.style.top = (fit.oy + y * fit.scale) + "px";
        el.style.width = Math.max(44, w * fit.scale) + "px";
        el.style.height = Math.max(44, h * fit.scale) + "px";
        el.style.right = "auto";
      });
    }
    const gear = $("hit-gear");
    if (gear) {
      gear.style.left = "auto";
      gear.style.right = "max(10px, env(safe-area-inset-right))";
      gear.style.top = "max(10px, env(safe-area-inset-top))";
      gear.style.width = "48px";
      gear.style.height = "48px";
    }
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
    /* stage images (including h492 hands) start only after the splash is left, and never block the tap */
    if (name !== "home") setTimeout(ensureStage, 0);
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
      b.addEventListener("click", () => { state.current = name; loadPlayer(name); persist(); go("song"); });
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
  function riffLoop(hits, step, count, bars, brk, start) {
    const bar = step * count;
    const tStart = +start || 0;
    const out = [];
    for (let n = 0; n < bars; n++) {
      const t0 = tStart + n * bar;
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
  function lyricCues(rows) {
    const out = [];
    (rows || []).forEach((row, line) => {
      const t0 = +row[0] || 0;
      const parts = String(row[1] || "").split(/\s+/).filter(Boolean);
      const next = rows[line + 1] ? +rows[line + 1][0] : t0 + 6;
      const span = Math.max(0.8, next - t0);
      parts.forEach((w, i) => {
        out.push({ t: +(t0 + span * (i / Math.max(1, parts.length))).toFixed(3), label: w, line: line });
      });
    });
    return out;
  }
  const LIBRARY = [
    {
      id: "dust", originalStrings: 4, title: "Another One Bites the Dust", artist: "Queen", video: "25_FVu2eDvw",
      videos: ["25_FVu2eDvw", "Plxq4k4k0A4"], firstBassNoteSec: 2.48, vocalLyricSec: 19.75,
      // 3.7: listened from this exact video (bass-band onsets, YIN pitch, bar-by-bar onset lock, 109.9 bpm, open E then G and A on the E string (0-0-0-0-0-3-5) locked to the video onsets); riff only where heard
      notes: ([[2.52,0,0],[3.066,0,0],[3.475,0,0],[3.612,0,0],[3.884,0,0],[4.157,0,3],[4.567,0,5],[4.976,"r"],[6.886,0,0],[7.432,0,0],[7.841,0,0],[7.978,0,0],[8.251,0,0],[8.524,0,3],[8.933,0,5],[9.069,0,0],[9.615,0,0],[10.025,0,0],[10.161,0,0],[10.434,0,0],[10.707,0,3],[11.116,0,5],[11.253,0,0],[11.798,0,0],[12.208,0,0],[12.344,0,0],[12.617,0,0],[12.89,0,3],[13.299,0,5],[13.436,0,0],[13.981,0,0],[14.391,0,0],[14.527,0,0],[14.8,0,0],[15.073,0,3],[15.482,0,5],[15.619,0,0],[16.165,0,0],[16.574,0,0],[16.71,0,0],[16.983,0,0],[17.256,0,3],[17.666,0,5],[17.802,0,0],[18.348,0,0],[18.757,0,0],[18.894,0,0],[19.166,0,0],[19.439,0,3],[19.849,0,5],[20.258,"r"],[26.535,0,0],[27.08,0,0],[27.49,0,0],[27.626,0,0],[27.899,0,0],[28.172,0,3],[28.581,0,5],[28.99,"r"],[37.45,0,0],[37.996,0,0],[38.405,0,0],[38.542,0,0],[38.815,0,0],[39.088,0,3],[39.497,0,5],[39.906,"r"],[44.0,0,0],[44.545,0,0],[44.955,0,0],[45.091,0,0],[45.364,0,0],[45.637,0,3],[46.046,0,5],[46.455,"r"],[48.366,0,0],[48.912,0,0],[49.321,0,0],[49.457,0,0],[49.73,0,0],[50.003,0,3],[50.413,0,5],[50.822,"r"],[52.732,0,0],[53.278,0,0],[53.687,0,0],[53.824,0,0],[54.097,0,0],[54.37,0,3],[54.779,0,5],[54.915,0,0],[55.461,0,0],[55.87,0,0],[56.007,0,0],[56.28,0,0],[56.553,0,3],[56.962,0,5],[57.371,"r"],[59.282,0,0],[59.827,0,0],[60.237,0,0],[60.373,0,0],[60.646,0,0],[60.919,0,3],[61.328,0,5],[61.737,"r"],[68.014,0,0],[68.56,0,0],[68.969,0,0],[69.106,0,0],[69.379,0,0],[69.652,0,3],[70.061,0,5],[70.47,"r"],[83.296,0,0],[83.842,0,0],[84.251,0,0],[84.388,0,0],[84.661,0,0],[84.933,0,3],[85.343,0,5],[85.752,"r"],[94.212,0,0],[94.758,0,0],[95.167,0,0],[95.303,0,0],[95.576,0,0],[95.849,0,3],[96.259,0,5],[96.395,0,0],[96.941,0,0],[97.35,0,0],[97.487,0,0],[97.759,0,0],[98.032,0,3],[98.442,0,5],[98.851,"r"],[100.761,0,0],[101.307,0,0],[101.716,0,0],[101.853,0,0],[102.126,0,0],[102.399,0,3],[102.808,0,5],[103.217,"r"],[107.311,0,0],[107.856,0,0],[108.266,0,0],[108.402,0,0],[108.675,0,0],[108.948,0,3],[109.357,0,5],[109.494,0,0],[110.04,0,0],[110.449,0,0],[110.585,0,0],[110.858,0,0],[111.131,0,3],[111.541,0,5],[111.95,"r"],[124.776,0,0],[125.322,0,0],[125.731,0,0],[125.867,0,0],[126.14,0,0],[126.413,0,3],[126.822,0,5],[126.959,0,0],[127.505,0,0],[127.914,0,0],[128.05,0,0],[128.323,0,0],[128.596,0,3],[129.006,0,5],[129.415,"r"],[131.325,0,0],[131.871,0,0],[132.28,0,0],[132.417,0,0],[132.69,0,0],[132.963,0,3],[133.372,0,5],[133.781,"r"],[137.875,0,0],[138.42,0,0],[138.83,0,0],[138.966,0,0],[139.239,0,0],[139.512,0,3],[139.921,0,5],[140.058,0,0],[140.604,0,0],[141.013,0,0],[141.149,0,0],[141.422,0,0],[141.695,0,3],[142.104,0,5],[142.513,"r"],[161.889,0,0],[162.435,0,0],[162.844,0,0],[162.981,0,0],[163.254,0,0],[163.526,0,3],[163.936,0,5],[164.345,"r"],[170.622,0,0],[171.167,0,0],[171.577,0,0],[171.713,0,0],[171.986,0,0],[172.259,0,3],[172.668,0,5],[173.077,"r"],[181.537,0,0],[182.083,0,0],[182.493,0,0],[182.629,0,0],[182.902,0,0],[183.175,0,3],[183.584,0,5],[183.993,"r"],[190.27,0,0],[190.816,0,0],[191.225,0,0],[191.362,0,0],[191.634,0,0],[191.907,0,3],[192.317,0,5],[192.726,"r"],[196.819,0,0],[197.365,0,0],[197.774,0,0],[197.911,0,0],[198.184,0,0],[198.457,0,3],[198.866,0,5],[199.275,"r"],[201.186,0,0],[201.731,0,0],[202.141,0,0],[202.277,0,0],[202.55,0,0],[202.823,0,3],[203.232,0,5],[203.641,"r"],[205.552,0,0],[206.098,0,0],[206.507,0,0],[206.643,0,0],[206.916,0,0],[207.189,0,3],[207.599,0,5],[208.008,"r"],[209.918,0,0],[210.464,0,0],[210.873,0,0],[211.01,0,0],[211.283,0,0],[211.556,0,3],[211.965,0,5],[212.101,0,0],[212.647,0,0],[213.056,0,0],[213.193,0,0],[213.466,0,0],[213.739,0,3],[214.148,0,5],[214.557,"r"],[220.834,0,0],[221.38,0,0],[221.789,0,0],[221.925,0,0],[222.198,0,0],[222.471,0,3],[222.881,0,5],[223.29,"r"]]).map((n) => n[1] === "r" ? { t: n[0], string: 0, fret: 0, rest: true } : { t: n[0], string: n[1], fret: n[2] }),
      bpm: 109.93, difficulty: "EASY",
      lyrics: lyricCues([[19.75, "Let's go!"], [26.5, "Verse pocket stays on the E string"], [52.7, "Same riff, keep the fretting hand quiet"], [94.2, "Chorus drive, open E then G and A"], [161.8, "Last ride, lock with the kick"]])
    },
    {
      id: "together", originalStrings: 4, title: "Come Together", artist: "The Beatles", video: "_pzmjv9XPZg",
      videos: ["_pzmjv9XPZg", "SYVcUwVtNC0"], firstBassNoteSec: 5.82, vocalLyricSec: 0.05,
      // McCartney intro riff: A-string frets 5-5, D-string 5 hammer to 7, G-string fret 10, D-string fret 12.
      notes: riffLoop([[0, 1, 5], [1, 1, 5], [2, 2, 5], [3, 2, 7], [4, 3, 10], [5, 2, 12]], 0.3627, 8, 88, 8, 5.82),
      bpm: 82.72, difficulty: "MEDIUM",
      lyrics: lyricCues([[0.05, "Shoot me"], [11.83, "Here come old flat-top"], [20.3, "Walk A to D, keep fingers close"], [46.4, "Riff returns, slide the 12th fret"], [92.8, "Stay loose, one finger per fret"], [147.9, "Bridge walk, same eight-note cell"], [223.4, "Outro groove, land on D"]])
    },
    {
      id: "billie", originalStrings: 4, title: "Billie Jean", artist: "Michael Jackson", video: "r0MZ13IPigU",
      videos: ["r0MZ13IPigU", "fV2NqPSkWxg"], firstBassNoteSec: 1.12, vocalLyricSec: 27.83,
      // 3.7: listened from this exact video (bass-band onsets, YIN pitch, bar-by-bar onset lock, 116 bpm, F#-C#-E-F#-E-C#-B-C# 8ths (E2 A4 D2 D4 D2 A4 A2 A4)); riff only where heard
      notes: ([[1.12,0,2],[1.379,1,4],[1.637,2,2],[1.896,2,4],[2.155,2,2],[2.414,1,4],[2.672,1,2],[2.931,1,4],[3.319,"r"],[5.26,0,2],[5.519,1,4],[5.777,2,2],[6.036,2,4],[6.295,2,2],[6.554,1,4],[6.812,1,2],[7.071,1,4],[7.459,"r"],[9.4,0,2],[9.658,1,4],[9.917,2,2],[10.176,2,4],[10.435,2,2],[10.693,1,4],[10.952,1,2],[11.211,1,4],[11.599,"r"],[13.539,0,2],[13.798,1,4],[14.057,2,2],[14.316,2,4],[14.574,2,2],[14.833,1,4],[15.092,1,2],[15.351,1,4],[15.739,"r"],[19.749,0,2],[20.008,1,4],[20.267,2,2],[20.525,2,4],[20.784,2,2],[21.043,1,4],[21.302,1,2],[21.56,1,4],[21.948,"r"],[23.889,0,2],[24.148,1,4],[24.407,2,2],[24.665,2,4],[24.924,2,2],[25.183,1,4],[25.441,1,2],[25.7,1,4],[26.088,"r"],[34.239,0,2],[34.497,1,4],[34.756,2,2],[35.015,2,4],[35.274,2,2],[35.532,1,4],[35.791,1,2],[36.05,1,4],[36.438,"r"],[44.588,0,2],[44.847,1,4],[45.106,2,2],[45.364,2,4],[45.623,2,2],[45.882,1,4],[46.141,1,2],[46.399,1,4],[46.787,"r"],[50.798,0,2],[51.057,1,4],[51.315,2,2],[51.574,2,4],[51.833,2,2],[52.092,1,4],[52.35,1,2],[52.609,1,4],[52.997,"r"],[54.938,0,2],[55.196,1,4],[55.455,2,2],[55.714,2,4],[55.973,2,2],[56.231,1,4],[56.49,1,2],[56.749,1,4],[57.137,"r"],[65.287,0,2],[65.546,1,4],[65.805,2,2],[66.063,2,4],[66.322,2,2],[66.581,1,4],[66.84,1,2],[67.098,1,4],[67.486,"r"],[75.637,0,2],[75.896,1,4],[76.154,2,2],[76.413,2,4],[76.672,2,2],[76.93,1,4],[77.189,1,2],[77.448,1,4],[77.836,"r"],[81.847,0,2],[82.105,1,4],[82.364,2,2],[82.623,2,4],[82.881,2,2],[83.14,1,4],[83.399,1,2],[83.658,1,4],[84.046,"r"],[85.986,0,2],[86.245,1,4],[86.504,2,2],[86.763,2,4],[87.021,2,2],[87.28,1,4],[87.539,1,2],[87.798,1,4],[88.186,"r"],[90.126,0,2],[90.385,1,4],[90.644,2,2],[90.902,2,4],[91.161,2,2],[91.42,1,4],[91.679,1,2],[91.937,1,4],[92.325,"r"],[96.336,0,2],[96.595,1,4],[96.853,2,2],[97.112,2,4],[97.371,2,2],[97.63,1,4],[97.888,1,2],[98.147,1,4],[98.535,"r"],[100.476,0,2],[100.734,1,4],[100.993,2,2],[101.252,2,4],[101.511,2,2],[101.769,1,4],[102.028,1,2],[102.287,1,4],[102.675,"r"],[106.685,0,2],[106.944,1,4],[107.203,2,2],[107.462,2,4],[107.72,2,2],[107.979,1,4],[108.238,1,2],[108.497,1,4],[108.885,"r"],[110.825,0,2],[111.084,1,4],[111.343,2,2],[111.602,2,4],[111.86,2,2],[112.119,1,4],[112.378,1,2],[112.636,1,4],[113.024,"r"],[121.175,0,2],[121.434,1,4],[121.692,2,2],[121.951,2,4],[122.21,2,2],[122.469,1,4],[122.727,1,2],[122.986,1,4],[123.374,"r"],[127.385,0,2],[127.643,1,4],[127.902,2,2],[128.161,2,4],[128.42,2,2],[128.678,1,4],[128.937,1,2],[129.196,1,4],[129.584,"r"],[137.734,0,2],[137.993,1,4],[138.252,2,2],[138.51,2,4],[138.769,2,2],[139.028,1,4],[139.287,1,2],[139.545,1,4],[139.933,"r"],[141.874,0,2],[142.133,1,4],[142.391,2,2],[142.65,2,4],[142.909,2,2],[143.168,1,4],[143.426,1,2],[143.685,1,4],[144.073,"r"],[152.224,0,2],[152.482,1,4],[152.741,2,2],[153.0,2,4],[153.258,2,2],[153.517,1,4],[153.776,1,2],[154.035,1,4],[154.423,"r"],[168.783,0,2],[169.042,1,4],[169.3,2,2],[169.559,2,4],[169.818,2,2],[170.077,1,4],[170.335,1,2],[170.594,1,4],[170.982,"r"],[172.923,0,2],[173.181,1,4],[173.44,2,2],[173.699,2,4],[173.958,2,2],[174.216,1,4],[174.475,1,2],[174.734,1,4],[175.122,"r"],[189.482,0,2],[189.741,1,4],[189.999,2,2],[190.258,2,4],[190.517,2,2],[190.776,1,4],[191.034,1,2],[191.293,1,4],[191.681,"r"],[193.622,0,2],[193.88,1,4],[194.139,2,2],[194.398,2,4],[194.657,2,2],[194.915,1,4],[195.174,1,2],[195.433,1,4],[195.821,"r"],[214.321,0,2],[214.58,1,4],[214.838,2,2],[215.097,2,4],[215.356,2,2],[215.615,1,4],[215.873,1,2],[216.132,1,4],[216.52,"r"],[220.531,0,2],[220.789,1,4],[221.048,2,2],[221.307,2,4],[221.566,2,2],[221.824,1,4],[222.083,1,2],[222.342,1,4],[222.73,"r"],[224.67,0,2],[224.929,1,4],[225.188,2,2],[225.447,2,4],[225.705,2,2],[225.964,1,4],[226.223,1,2],[226.482,1,4],[226.87,"r"],[230.88,0,2],[231.139,1,4],[231.398,2,2],[231.656,2,4],[231.915,2,2],[232.174,1,4],[232.433,1,2],[232.691,1,4],[233.079,"r"],[241.23,0,2],[241.488,1,4],[241.747,2,2],[242.006,2,4],[242.265,2,2],[242.523,1,4],[242.782,1,2],[243.041,1,4],[243.429,"r"],[245.37,0,2],[245.628,1,4],[245.887,2,2],[246.146,2,4],[246.404,2,2],[246.663,1,4],[246.922,1,2],[247.181,1,4],[247.569,"r"],[251.579,0,2],[251.838,1,4],[252.097,2,2],[252.355,2,4],[252.614,2,2],[252.873,1,4],[253.132,1,2],[253.39,1,4],[253.778,"r"],[261.929,0,2],[262.188,1,4],[262.446,2,2],[262.705,2,4],[262.964,2,2],[263.223,1,4],[263.481,1,2],[263.74,1,4],[264.128,"r"],[266.069,0,2],[266.327,1,4],[266.586,2,2],[266.845,2,4],[267.104,2,2],[267.362,1,4],[267.621,1,2],[267.88,1,4],[268.268,"r"],[272.278,0,2],[272.537,1,4],[272.796,2,2],[273.055,2,4],[273.313,2,2],[273.572,1,4],[273.831,1,2],[274.09,1,4],[274.478,"r"],[276.418,0,2],[276.677,1,4],[276.936,2,2],[277.194,2,4],[277.453,2,2],[277.712,1,4],[277.971,1,2],[278.229,1,4],[278.617,"r"]]).map((n) => n[1] === "r" ? { t: n[0], string: 0, fret: 0, rest: true } : { t: n[0], string: n[1], fret: n[2] }),
      bpm: 115.95, difficulty: "MEDIUM",
      lyrics: lyricCues([[27.83, "She was more like a beauty queen"], [34.2, "Same cell, mute unused strings"], [75.6, "Stay in the pocket with the kick"], [121.1, "Do not rush the C sharp return"], [214.3, "Final vamp, fingers 1 2 4"]])
    },
    {
      id: "army", originalStrings: 4, title: "Seven Nation Army", artist: "The White Stripes", video: "cgW0zllNXiE",
      videos: ["cgW0zllNXiE", "P1h5dAuVD1g", "2YaKH_wK81s"], firstBassNoteSec: 3.01, vocalLyricSec: 15.76,
      // 3.6: listened from this exact video's audio (bass-band onsets + YIN pitch + beat tracking, 122.4 bpm):
      // E E G E D C B on the A string (7-7-10-7-5-3-2), dotted rhythm, first riff at 3.01 s; riff cycles only where heard
      notes: ([[3.01,1,7],[3.775,1,7],[4.03,1,10],[4.435,1,7],[4.83,1,5],[5.09,1,3],[6.1,1,2],[6.8,"r"],[7.04,1,7],[7.835,1,7],[8.09,1,10],[8.473,1,7],[8.83,1,5],[9.06,1,3],[10.07,1,2],[10.815,"r"],[11.06,1,7],[11.82,1,7],[12.07,1,10],[12.445,1,7],[12.815,1,5],[13.06,1,3],[14.03,1,2],[14.76,"r"],[15.0,1,7],[15.73,1,7],[15.98,1,10],[16.348,1,7],[16.715,1,5],[16.96,1,3],[17.93,1,2],[18.655,"r"],[34.23,1,7],[34.965,1,7],[35.21,1,10],[35.585,1,7],[35.95,1,5],[36.19,1,3],[37.16,1,2],[37.885,"r"],[41.97,1,7],[42.72,1,7],[42.96,1,10],[43.32,1,7],[43.675,1,5],[43.91,1,3],[44.88,1,2],[45.59,"r"],[53.83,1,7],[54.55,1,7],[54.79,1,10],[55.172,1,7],[55.54,1,5],[55.78,1,3],[56.74,1,2],[57.48,"r"],[57.72,1,7],[58.455,1,7],[58.71,1,10],[59.078,1,7],[59.45,1,5],[59.7,1,3],[60.68,1,2],[61.405,"r"],[61.64,1,7],[62.385,1,7],[62.63,1,10],[62.998,1,7],[63.36,1,5],[63.6,1,3],[64.59,1,2],[65.315,"r"],[65.55,1,7],[66.295,1,7],[66.54,1,10],[66.922,1,7],[67.295,1,5],[67.54,1,3],[68.51,1,2],[69.265,"r"],[73.55,1,7],[74.33,1,7],[74.59,1,10],[74.972,1,7],[75.36,1,5],[75.62,1,3],[76.63,1,2],[77.405,"r"],[77.64,1,7],[78.41,1,7],[78.67,1,10],[79.037,1,7],[79.42,1,5],[79.68,1,3],[80.71,1,2],[81.48,"r"],[81.72,1,7],[82.475,1,7],[82.73,1,10],[83.105,1,7],[83.47,1,5],[83.71,1,3],[84.71,1,2],[85.44,"r"],[85.69,1,7],[86.415,1,7],[86.67,1,10],[87.03,1,7],[87.395,1,5],[87.64,1,3],[88.63,1,2],[89.36,"r"],[89.59,1,7],[90.35,1,7],[90.6,1,10],[90.952,1,7],[91.315,1,5],[91.56,1,3],[92.53,1,2],[93.25,"r"],[93.49,1,7],[94.235,1,7],[94.48,1,10],[94.847,1,7],[95.22,1,5],[95.47,1,3],[96.45,1,2],[97.165,"r"],[97.41,1,7],[98.15,1,7],[98.39,1,10],[98.757,1,7],[99.115,1,5],[99.35,1,3],[100.33,1,2],[101.045,"r"],[101.27,1,7],[102.035,1,7],[102.28,1,10],[102.64,1,7],[103.0,1,5],[103.24,1,3],[104.2,1,2],[104.92,"r"],[105.16,1,7],[105.92,1,7],[106.17,1,10],[106.53,1,7],[106.89,1,5],[107.13,1,3],[108.1,1,2],[108.835,"r"],[109.07,1,7],[109.805,1,7],[110.05,1,10],[110.41,1,7],[110.77,1,5],[111.01,1,3],[111.98,1,2],[112.705,"r"],[112.94,1,7],[113.67,1,7],[113.91,1,10],[114.262,1,7],[114.62,1,5],[114.86,1,3],[115.82,1,2],[116.54,"r"],[116.78,1,7],[117.5,1,7],[117.74,1,10],[118.093,1,7],[118.45,1,5],[118.69,1,3],[119.67,1,2],[120.41,"r"],[124.69,1,7],[125.425,1,7],[125.67,1,10],[126.037,1,7],[126.405,1,5],[126.65,1,3],[127.62,1,2],[128.365,"r"],[128.61,1,7],[129.36,1,7],[129.6,1,10],[129.975,1,7],[130.35,1,5],[130.6,1,3],[131.6,1,2],[132.35,"r"],[132.59,1,7],[133.325,1,7],[133.56,1,10],[133.942,1,7],[134.31,1,5],[134.55,1,3],[135.51,1,2],[136.275,"r"],[136.52,1,7],[137.235,1,7],[137.48,1,10],[137.863,1,7],[138.25,1,5],[138.51,1,3],[139.46,1,2],[140.185,"r"],[140.45,1,7],[141.19,1,7],[141.43,1,10],[141.805,1,7],[142.16,1,5],[142.39,1,3],[143.38,1,2],[144.14,"r"],[144.38,1,7],[145.095,1,7],[145.34,1,10],[145.715,1,7],[146.1,1,5],[146.36,1,3],[147.35,1,2],[148.07,"r"],[148.3,1,7],[149.03,1,7],[149.26,1,10],[149.65,1,7],[150.01,1,5],[150.24,1,3],[151.22,1,2],[151.98,"r"],[152.22,1,7],[152.94,1,7],[153.18,1,10],[153.57,1,7],[153.94,1,5],[154.18,1,3],[155.15,1,2],[155.915,"r"],[160.23,1,7],[161.005,1,7],[161.28,1,10],[161.678,1,7],[162.075,1,5],[162.34,1,3],[163.34,1,2],[164.115,"r"],[164.36,1,7],[165.135,1,7],[165.41,1,10],[165.8,1,7],[166.18,1,5],[166.43,1,3],[167.48,1,2],[168.215,"r"],[168.45,1,7],[169.185,1,7],[169.43,1,10],[169.797,1,7],[170.165,1,5],[170.41,1,3],[171.38,1,2],[172.115,"r"],[172.36,1,7],[173.085,1,7],[173.33,1,10],[173.69,1,7],[174.055,1,5],[174.3,1,3],[175.26,1,2],[175.985,"r"],[176.22,1,7],[176.955,1,7],[177.2,1,10],[177.552,1,7],[177.915,1,5],[178.16,1,3],[179.14,1,2],[179.875,"r"],[180.12,1,7],[180.845,1,7],[181.09,1,10],[181.465,1,7],[181.825,1,5],[182.06,1,3],[183.04,1,2],[183.77,"r"],[184.01,1,7],[184.745,1,7],[184.99,1,10],[185.343,1,7],[185.71,1,5],[185.96,1,3],[186.94,1,2],[187.675,"r"],[187.92,1,7],[188.66,1,7],[188.91,1,10],[189.27,1,7],[189.635,1,5],[189.88,1,3],[190.85,1,2],[191.585,"r"],[191.83,1,7],[192.57,1,7],[192.82,1,10],[193.188,1,7],[193.555,1,5],[193.8,1,3],[194.77,1,2],[195.5,"r"],[195.74,1,7],[196.46,1,7],[196.7,1,10],[197.06,1,7],[197.425,1,5],[197.67,1,3],[198.63,1,2],[199.345,"r"],[199.58,1,7],[200.32,1,7],[200.56,1,10],[200.92,1,7],[201.285,1,5],[201.53,1,3],[202.48,1,2],[203.22,"r"],[203.46,1,7],[204.17,1,7],[204.4,1,10],[204.767,1,7],[205.13,1,5],[205.37,1,3],[206.35,1,2],[207.09,"r"],[211.33,1,7],[212.055,1,7],[212.29,1,10],[212.673,1,7],[213.04,1,5],[213.28,1,3],[214.27,1,2],[215.0,"r"],[215.24,1,7],[215.96,1,7],[216.2,1,10],[216.567,1,7],[216.92,1,5],[217.15,1,3],[218.19,1,2],[218.935,"r"],[219.17,1,7],[219.895,1,7],[220.12,1,10],[220.495,1,7],[220.855,1,5],[221.09,1,3],[222.08,1,2],[222.815,"r"],[223.05,1,7],[223.785,1,7],[224.03,1,10],[224.39,1,7],[224.76,1,5],[225.01,1,3],[225.99,1,2],[226.76,"r"],[227.01,1,7],[227.68,1,7],[227.91,1,10],[228.262,1,7],[228.62,1,5],[228.86,1,3],[229.76,1,2],[230.47,"r"]]).map((n) => n[1] === "r" ? { t: n[0], string: 0, fret: 0, rest: true } : { t: n[0], string: n[1], fret: n[2] }),
      bpm: 122.4, difficulty: "EASY",
      lyrics: lyricCues([[15.76, "I'm gonna fight 'em all"], [53.8, "Hold the dotted rhythm"], [97.4, "Keep the pinky ready for G"], [148.3, "Same seven notes, stay relaxed"], [211.3, "Last cycles, land on B"]])
    },
    {
      id: "money", originalStrings: 4, title: "Money", artist: "Pink Floyd", video: "Q2ldJXzyc90",
      videos: ["Q2ldJXzyc90", "Xs3mxq7acQU"], firstBassNoteSec: 19.81, vocalLyricSec: 40.57,
      // 3.7: listened from this exact video (bass-band onsets, YIN pitch, bar-by-bar onset lock, 126.1 bpm 7/4, B1 B2 B1 F#1 A1 B1 D2 (A2 G4 A2 E2 E5 A2 A5) from YIN pitch histogram); riff only where heard
      // 3.9: restored the F#2 eighth (D4) between the octave B2 and the low B1 - the real Money riff is B1 B2-F#2 B1 F#1 A1 B1 D2 in 7/4
      notes: ([[19.81,1,2],[20.286,3,4],[20.523,2,4],[20.761,1,2],[21.237,0,2],[21.713,1,0],[22.189,1,2],[22.664,1,5],[23.14,1,2],[23.616,3,4],[23.854,2,4],[24.091,1,2],[24.567,0,2],[25.043,1,0],[25.519,1,2],[25.994,1,5],[26.47,1,2],[26.946,3,4],[27.184,2,4],[27.421,1,2],[27.897,0,2],[28.373,1,0],[28.849,1,2],[29.324,1,5],[29.8,1,2],[30.276,3,4],[30.514,2,4],[30.751,1,2],[31.227,0,2],[31.703,1,0],[32.179,1,2],[32.654,1,5],[33.011,"r"],[36.46,1,2],[36.936,3,4],[37.174,2,4],[37.411,1,2],[37.887,0,2],[38.363,1,0],[38.839,1,2],[39.314,1,5],[39.671,"r"],[43.12,1,2],[43.596,3,4],[43.834,2,4],[44.072,1,2],[44.547,0,2],[45.023,1,0],[45.499,1,2],[45.974,1,5],[46.45,1,2],[46.926,3,4],[47.164,2,4],[47.402,1,2],[47.877,0,2],[48.353,1,0],[48.829,1,2],[49.304,1,5],[49.661,"r"],[53.11,1,2],[53.586,3,4],[53.824,2,4],[54.062,1,2],[54.537,0,2],[55.013,1,0],[55.489,1,2],[55.965,1,5],[56.322,"r"],[59.77,1,2],[60.246,3,4],[60.484,2,4],[60.722,1,2],[61.197,0,2],[61.673,1,0],[62.149,1,2],[62.625,1,5],[62.982,"r"],[66.43,1,2],[66.906,3,4],[67.144,2,4],[67.382,1,2],[67.857,0,2],[68.333,1,0],[68.809,1,2],[69.285,1,5],[69.76,1,2],[70.236,3,4],[70.474,2,4],[70.712,1,2],[71.188,0,2],[71.663,1,0],[72.139,1,2],[72.615,1,5],[73.09,1,2],[73.566,3,4],[73.804,2,4],[74.042,1,2],[74.518,0,2],[74.993,1,0],[75.469,1,2],[75.945,1,5],[76.302,"r"],[79.75,1,2],[80.226,3,4],[80.464,2,4],[80.702,1,2],[81.178,0,2],[81.653,1,0],[82.129,1,2],[82.605,1,5],[82.962,"r"],[86.411,1,2],[86.886,3,4],[87.124,2,4],[87.362,1,2],[87.838,0,2],[88.313,1,0],[88.789,1,2],[89.265,1,5],[89.622,"r"],[93.071,1,2],[93.546,3,4],[93.784,2,4],[94.022,1,2],[94.498,0,2],[94.973,1,0],[95.449,1,2],[95.925,1,5],[96.282,"r"],[99.731,1,2],[100.206,3,4],[100.444,2,4],[100.682,1,2],[101.158,0,2],[101.633,1,0],[102.109,1,2],[102.585,1,5],[102.942,"r"],[109.721,1,2],[110.196,3,4],[110.434,2,4],[110.672,1,2],[111.148,0,2],[111.624,1,0],[112.099,1,2],[112.575,1,5],[112.932,"r"],[116.381,1,2],[116.856,3,4],[117.094,2,4],[117.332,1,2],[117.808,0,2],[118.284,1,0],[118.759,1,2],[119.235,1,5],[119.592,"r"],[126.371,1,2],[126.847,3,4],[127.084,2,4],[127.322,1,2],[127.798,0,2],[128.274,1,0],[128.749,1,2],[129.225,1,5],[129.582,"r"],[133.031,1,2],[133.507,3,4],[133.745,2,4],[133.982,1,2],[134.458,0,2],[134.934,1,0],[135.41,1,2],[135.885,1,5],[136.242,"r"],[139.691,1,2],[140.167,3,4],[140.404,2,4],[140.642,1,2],[141.118,0,2],[141.594,1,0],[142.07,1,2],[142.545,1,5],[143.021,1,2],[143.497,3,4],[143.735,2,4],[143.972,1,2],[144.448,0,2],[144.924,1,0],[145.4,1,2],[145.875,1,5],[146.232,"r"],[149.681,1,2],[150.157,3,4],[150.395,2,4],[150.633,1,2],[151.108,0,2],[151.584,1,0],[152.06,1,2],[152.535,1,5],[152.892,"r"],[156.341,1,2],[156.817,3,4],[157.055,2,4],[157.293,1,2],[157.768,0,2],[158.244,1,0],[158.72,1,2],[159.195,1,5],[159.552,"r"],[166.331,1,2],[166.807,3,4],[167.045,2,4],[167.283,1,2],[167.758,0,2],[168.234,1,0],[168.71,1,2],[169.186,1,5],[169.543,"r"],[172.991,1,2],[173.467,3,4],[173.705,2,4],[173.943,1,2],[174.418,0,2],[174.894,1,0],[175.37,1,2],[175.846,1,5],[176.321,1,2],[176.797,3,4],[177.035,2,4],[177.273,1,2],[177.748,0,2],[178.224,1,0],[178.7,1,2],[179.176,1,5],[179.651,1,2],[180.127,3,4],[180.365,2,4],[180.603,1,2],[181.078,0,2],[181.554,1,0],[182.03,1,2],[182.506,1,5],[182.981,1,2],[183.457,3,4],[183.695,2,4],[183.933,1,2],[184.409,0,2],[184.884,1,0],[185.36,1,2],[185.836,1,5],[186.311,1,2],[186.787,3,4],[187.025,2,4],[187.263,1,2],[187.739,0,2],[188.214,1,0],[188.69,1,2],[189.166,1,5],[189.523,"r"],[199.632,1,2],[200.107,3,4],[200.345,2,4],[200.583,1,2],[201.059,0,2],[201.534,1,0],[202.01,1,2],[202.486,1,5],[202.962,1,2],[203.437,3,4],[203.675,2,4],[203.913,1,2],[204.389,0,2],[204.864,1,0],[205.34,1,2],[205.816,1,5],[206.292,1,2],[206.767,3,4],[207.005,2,4],[207.243,1,2],[207.719,0,2],[208.194,1,0],[208.67,1,2],[209.146,1,5],[209.503,"r"],[229.602,1,2],[230.078,3,4],[230.315,2,4],[230.553,1,2],[231.029,0,2],[231.505,1,0],[231.98,1,2],[232.456,1,5],[232.932,1,2],[233.408,3,4],[233.645,2,4],[233.883,1,2],[234.359,0,2],[234.835,1,0],[235.31,1,2],[235.786,1,5],[236.143,"r"],[242.922,1,2],[243.398,3,4],[243.635,2,4],[243.873,1,2],[244.349,0,2],[244.825,1,0],[245.3,1,2],[245.776,1,5],[246.252,1,2],[246.728,3,4],[246.966,2,4],[247.203,1,2],[247.679,0,2],[248.155,1,0],[248.631,1,2],[249.106,1,5],[249.463,"r"],[256.242,1,2],[256.718,3,4],[256.956,2,4],[257.193,1,2],[257.669,0,2],[258.145,1,0],[258.621,1,2],[259.096,1,5],[259.572,1,2],[260.048,3,4],[260.286,2,4],[260.523,1,2],[260.999,0,2],[261.475,1,0],[261.951,1,2],[262.426,1,5],[262.783,"r"],[269.562,1,2],[270.038,3,4],[270.276,2,4],[270.514,1,2],[270.989,0,2],[271.465,1,0],[271.941,1,2],[272.416,1,5],[272.773,"r"]]).map((n) => n[1] === "r" ? { t: n[0], string: 0, fret: 0, rest: true } : { t: n[0], string: n[1], fret: n[2] }),
      bpm: 126.12, difficulty: "PRO",
      lyrics: lyricCues([[40.57, "Money, get away"], [79.75, "Keep the 7/4 count honest"], [126.37, "Same cash groove, index and pinky"], [176.3, "Long vamp, stay even"], [256.24, "Outro riff, lock the last B"]])
    },
    {
      id: "superstition", originalStrings: 4, title: "Superstition", artist: "Stevie Wonder", video: "Oz4m9Tb6bys",
      videos: ["Oz4m9Tb6bys", "XxR3RUNldJA", "7t3wdCbtGn0"], firstBassNoteSec: 0.3, vocalLyricSec: 29.25,
      // Concert pitch in standard tuning. The record is a half step down, so the low Eb root sits on A-string fret 6 (Eb2) and the published 7-5-7 / D5 shape drops one fret: A6-A4-A6, D4, then E4-E6 and A4-A6.
      notes: riffLoop([[0, 1, 6], [1, 1, 6], [2, 1, 4], [3, 1, 6], [4, 2, 4], [5, 1, 4], [6, 1, 6], [7, 1, 4], [8, 0, 4], [9, 0, 6], [10, 1, 4], [11, 1, 6], [12, 2, 4], [13, 1, 4], [14, 1, 6], [15, 1, 4]], 0.15, 16, 48, 8, 0.3),
      bpm: 100, difficulty: "MEDIUM",
      lyrics: lyricCues([[29.25, "Very superstitious, wash your face"], [43.5, "Mute unused strings, stay in the pocket"], [67.5, "Chorus drive, do not rush the return to E"], [96.3, "Last vamp, land on open E"]])
    },
    {
      id: "goodtimes", originalStrings: 4, title: "Good Times", artist: "Chic", video: "Vbp1m8ND8sY",
      videos: ["Vbp1m8ND8sY", "fk0pbbyo3sA"], firstBassNoteSec: 0.27, vocalLyricSec: 15.64,
      // Bernard Edwards intro: open E, climb E2-E3-E5, A2-A4-A5, D2, then open A and the D4-D5-D4 turnaround.
      notes: riffLoop([[0, 0, 0], [2, 0, 0], [4, 0, 0], [6, 0, 0], [8, 0, 0], [9, 0, 2], [10, 0, 3], [11, 0, 5], [12, 1, 2], [13, 1, 4], [14, 1, 5], [15, 2, 2], [16, 1, 0], [18, 1, 0], [20, 1, 0], [22, 1, 0], [24, 1, 0], [26, 2, 4], [27, 2, 5], [28, 2, 4], [30, 1, 0], [31, 0, 3]], 0.13635, 32, 24, 8, 0.27),
      bpm: 110, difficulty: "MEDIUM",
      lyrics: lyricCues([[15.64, "Good times, these are the good times"], [26.4, "Keep the disco bounce even"], [46.6, "Walk down to D on fret 5, then back"], [72.2, "Same cell, mute between octaves"], [104.8, "Outro groove, lock with the kick"]])
    },
    {
      id: "pressure", originalStrings: 4, title: "Under Pressure", artist: "Queen & David Bowie", video: "z1_qUHhFLts",
      videos: ["z1_qUHhFLts", "GyF9dMzgUow"], firstBassNoteSec: 0.26, vocalLyricSec: 30.99,
      // Deacon intro, high position: D-string fret 12 six times, then one A-string fret 12.
      notes: riffLoop([[0, 2, 12], [1, 2, 12], [2, 2, 12], [3, 2, 12], [4, 2, 12], [5, 2, 12], [6, 1, 12]], 0.2632, 8, 48, 8, 0.26),
      bpm: 114, difficulty: "EASY",
      lyrics: lyricCues([[30.99, "This is Under Pressure"], [34.67, "Pushing down on me"], [45.2, "Keep the eighths square with the kick"], [70.4, "Same two-chord cell, stay relaxed"], [101.6, "Last cycles, land on open A"]])
    },
    {
      id: "standby", originalStrings: 4, title: "Stand By Me", artist: "Ben E. King", video: "LnP4VwDoMYU",
      videos: ["LnP4VwDoMYU", "-GgGqVZsYuc"], firstBassNoteSec: 0.25, vocalLyricSec: 16.35,
      // A - F#m - D - E: A-string 0 / E-string 2 / A-string 5 / A-string 7, fingers  open / 1 / 4
      notes: riffLoop([[0, 1, 0], [1, 1, 0], [2, 1, 0], [3, 1, 0], [4, 0, 2], [5, 0, 2], [6, 0, 2], [7, 0, 2], [8, 1, 5], [9, 1, 5], [10, 1, 5], [11, 1, 5], [12, 1, 7], [13, 1, 7], [14, 1, 7], [15, 1, 7]], 0.254, 16, 24, 8, 0.25),
      bpm: 118, difficulty: "EASY",
      lyrics: lyricCues([[16.35, "When the night has come"], [28.8, "Same four-bar cycle, even eighths"], [45.2, "Stay close to the neck, one finger per fret"], [68.0, "Last chorus, land on open A"]])
    },
    {
      id: "feelgood", originalStrings: 4, title: "Feel Good Inc.", artist: "Gorillaz", video: "hPXVnwYCMVY",
      videos: ["hPXVnwYCMVY", "XRk6LuFoZQM"], firstBassNoteSec: 19.05, vocalLyricSec: 6.33,
      // Iconic D-string cell: 0-0-0-0-3-3-2-0. Official-length video keeps the laugh/drum intro, so the bass cell starts at 19.05s.
      notes: riffLoop([[0, 2, 0], [1, 2, 0], [2, 2, 0], [3, 2, 0], [4, 2, 3], [5, 2, 3], [6, 2, 2], [7, 2, 0]], 0.216, 8, 40, 8, 19.05),
      bpm: 139, difficulty: "EASY",
      lyrics: lyricCues([[6.33, "Feel good"], [19.05, "Bass cell enters on the D string"], [29.4, "Same eight-note cell, mute unused strings"], [46.6, "Do not rush the return to open D"], [69.2, "Outro vamp, land on open D"]])
    },
    {
      id: "wantyou", originalStrings: 4, title: "I Want You Back", artist: "The Jackson 5", video: "UM35RWiUs3k",
      videos: ["UM35RWiUs3k", "ecKpeuCBCkI"], firstBassNoteSec: 0.3, vocalLyricSec: 20.03,
      // Wilton Felder intro, column-aligned to the published tab: E4 E7 E8 A6 A8 E9, then E6 E8 E9 and the A5-A6-A7-A8 run, closing on A8 and D6.
      notes: riffLoop([[0, 0, 4], [1, 0, 7], [2, 0, 8], [3, 1, 6], [4, 1, 8], [5, 0, 9], [6, 0, 6], [7, 0, 8], [8, 0, 9], [9, 1, 5], [10, 1, 6], [11, 1, 7], [12, 1, 8], [13, 0, 8], [14, 0, 9], [15, 0, 4], [16, 0, 6], [17, 1, 6], [18, 0, 4], [19, 1, 6], [20, 1, 8], [21, 2, 6], [22, 1, 8], [23, 2, 6], [24, 1, 8]], 0.1515, 25, 28, 7, 0.3),
      bpm: 99, difficulty: "MEDIUM",
      lyrics: lyricCues([[20.03, "Uh-huh, let me tell ya now"], [30.07, "When I had you to myself"], [34.2, "Same Motown cell, stay in the pocket"], [52.8, "Keep the right hand even on every eighth"], [78.4, "Last climb, land on D flat"]])
    },
    {
      id: "comeasyou", originalStrings: 4, title: "Come As You Are", artist: "Nirvana", video: "pix3zxqGUPs",
      videos: ["pix3zxqGUPs", "FB0esOFtBOE", "stVdDOJWRlk"], firstBassNoteSec: 8.05, vocalLyricSec: 16.98,
      // E-string riff: 0-0-3-3-5-5-3-3. Guitar intro first; bass cell enters at 8.05s.
      notes: riffLoop([[0, 0, 0], [1, 0, 0], [2, 0, 3], [3, 0, 3], [4, 0, 5], [5, 0, 5], [6, 0, 3], [7, 0, 3]], 0.25, 8, 40, 8, 8.05),
      bpm: 120, difficulty: "EASY",
      lyrics: lyricCues([[16.98, "Come as you are, as you were"], [32.6, "Same four-note cell, even eighths"], [51.0, "Mute unused strings, stay relaxed"], [74.8, "Last cycles, land on open E"]])
    },
    {
      id: "psycho", originalStrings: 4, title: "Psycho Killer", artist: "Talking Heads", video: "jF2SQJ6bN9Y",
      videos: ["jF2SQJ6bN9Y", "JjbzEseq-ic", "eauZzwt8Ci8", "CJ54eImz88w"], firstBassNoteSec: 1.2, vocalLyricSec: 16.4,
      // Tina Weymouth verse: open A eighths, then the turn to open E and G on E-string fret 3.
      notes: riffLoop([[0, 1, 0], [1, 1, 0], [2, 1, 0], [3, 1, 0], [4, 1, 0], [5, 1, 0], [6, 0, 0], [7, 0, 3]], 0.25, 8, 56, 8, 1.2),
      bpm: 120, difficulty: "MEDIUM",
      lyrics: lyricCues([[16.4, "I can't seem to face up to the facts"], [24.4, "I'm tense and nervous and I can't relax"], [40.2, "Psycho killer, qu'est-ce que c'est"], [56.8, "Fa fa fa fa, better run run run away"], [88.5, "Same A to C cell, stay even"]])
    },
    {
      id: "superfreak", originalStrings: 4, title: "Super Freak", artist: "Rick James", video: "NRpa3Y1IIZs",
      videos: ["NRpa3Y1IIZs", "35CT78Wgn0M", "QYHxGBH6o4M"], firstBassNoteSec: 0.8, vocalLyricSec: 15.4,
      // Funk cell on the E string: 0-0-3-5-3-0-3-5, fingers open / 3 / 4.
      notes: riffLoop([[0, 0, 0], [1, 0, 0], [2, 0, 3], [3, 0, 5], [4, 0, 3], [5, 0, 0], [6, 0, 3], [7, 0, 5]], 0.2273, 8, 40, 8, 0.8),
      bpm: 132, difficulty: "MEDIUM",
      lyrics: lyricCues([[15.4, "She's a very kinky girl"], [22.6, "The kind you don't take home to mother"], [48.2, "That girl is pretty wild now"], [54.8, "The girl's a super freak"], [92.4, "Keep the 16th bounce, land on E"]])
    },
    {
      id: "hysteria", originalStrings: 4, title: "Hysteria", artist: "Muse", video: "casWc1zTSuw",
      videos: ["casWc1zTSuw", "DqJRw2iRjmE", "yqZIhA7Fys4", "3dm_5qWWDV8"], firstBassNoteSec: 1.05, vocalLyricSec: 27.6,
      // Wolstenholme main riff, one-string form: A 0-0-10-0-10-12-0-10-7-8-8-7-5-7, then E and D string answers.
      notes: riffLoop([[0, 1, 0], [1, 1, 0], [2, 1, 10], [3, 1, 0], [4, 1, 10], [5, 1, 12], [6, 1, 0], [7, 1, 10], [8, 1, 7], [9, 1, 8], [10, 1, 8], [11, 1, 7], [12, 1, 5], [13, 1, 7], [14, 0, 0], [15, 0, 0], [16, 0, 10], [17, 0, 0], [18, 0, 10], [19, 0, 12], [20, 0, 15], [21, 0, 15], [22, 0, 12], [23, 0, 15], [24, 0, 15], [25, 0, 12], [26, 0, 15], [27, 0, 17], [28, 2, 0], [29, 2, 0], [30, 2, 10], [31, 2, 0], [32, 2, 10], [33, 2, 12], [34, 2, 0], [35, 2, 10], [36, 2, 10], [37, 2, 9], [38, 2, 0], [39, 2, 9], [40, 2, 8], [41, 2, 0], [42, 2, 8]], 0.1596, 43, 18, 6, 1.05),
      bpm: 94, difficulty: "PRO",
      lyrics: lyricCues([[27.6, "It's bugging me, grating me"], [33.4, "And twisting me around"], [48.6, "Cause I want it now"], [62.2, "Give me your heart and your soul"], [96.8, "Keep the 16ths even, land on D"]])
    },
    {
      id: "longview", originalStrings: 4, title: "Longview", artist: "Green Day", video: "--LgiQ6vEbk",
      videos: ["--LgiQ6vEbk", "2XjmcO8oV9E", "42BBdzzgPNM"], firstBassNoteSec: 1.15, vocalLyricSec: 18.4,
      // Mike Dirnt intro: G G G G G G A G then E E E E E E F# E on the E string (3-3-3-3-3-3-5-3 / 0-0-0-0-0-0-2-0).
      notes: riffLoop([[0, 0, 3], [1, 0, 3], [2, 0, 3], [3, 0, 3], [4, 0, 3], [5, 0, 3], [6, 0, 5], [7, 0, 3], [8, 0, 0], [9, 0, 0], [10, 0, 0], [11, 0, 0], [12, 0, 0], [13, 0, 0], [14, 0, 2], [15, 0, 0]], 0.375, 16, 24, 8, 1.15),
      bpm: 80, difficulty: "MEDIUM",
      lyrics: lyricCues([[18.4, "I sit around and watch the tube"], [24.8, "But nothing's on"], [36.2, "I change the channels for an hour or two"], [52.6, "Bite my lip and close my eyes"], [78.4, "Same G to E cell, stay lazy and even"]])
    },
    {
      id: "sunshine", originalStrings: 4, title: "Sunshine of Your Love", artist: "Cream", video: "s0ne7VgNp9A",
      videos: ["s0ne7VgNp9A", "lGsGBHWZLbM", "zt51rITH3EA", "y_u1eu6Lpds"], firstBassNoteSec: 0.9, vocalLyricSec: 18.4,
      // Jack Bruce riff: D D F D, then C C A G (D0 D0 D3 D0 / A3 A3 A0 E3).
      notes: riffLoop([[0, 2, 0], [1, 2, 0], [2, 2, 3], [3, 2, 0], [4, 1, 3], [5, 1, 3], [6, 1, 0], [7, 0, 3]], 0.2586, 8, 36, 8, 0.9),
      bpm: 116, difficulty: "MEDIUM",
      lyrics: lyricCues([[18.4, "It's getting near dawn"], [23.6, "When lights close their tired eyes"], [40.8, "I've been waiting so long"], [47.2, "In the sunshine of your love"], [84.6, "Same D riff, land on G"]])
    },
    {
      id: "withyou", originalStrings: 4, title: "With or Without You", artist: "U2", video: "AAFXK-H44y0",
      videos: ["AAFXK-H44y0", "6Q2mFw4VYBo", "ujNeHIo7oTE", "WZKnQRkWzLI"], firstBassNoteSec: 1.05, vocalLyricSec: 28.6,
      // Adam Clayton roots: D A B G as eighths (D0 / A0 / A2 / E3).
      notes: riffLoop([[0, 2, 0], [1, 2, 0], [2, 2, 0], [3, 2, 0], [4, 1, 0], [5, 1, 0], [6, 1, 0], [7, 1, 0], [8, 1, 2], [9, 1, 2], [10, 1, 2], [11, 1, 2], [12, 0, 3], [13, 0, 3], [14, 0, 3], [15, 0, 3]], 0.2727, 16, 24, 8, 1.05),
      bpm: 110, difficulty: "EASY",
      lyrics: lyricCues([[28.6, "See the stone set in your eyes"], [34.8, "See the thorn twist in your side"], [48.2, "With or without you"], [62.4, "Through the storm we reach the shore"], [96.8, "Same four roots, land on G"]])
    }
  ];
  function autoSyncSong(song) {
    const notes = (song && song.notes) || state.track || [];
    let first = 0;
    for (let i = 0; i < notes.length; i++) {
      if (notes[i] && !notes[i].rest) { first = +notes[i].t || 0; break; }
    }
    if (song && song.firstBassNoteSec != null) first = +song.firstBassNoteSec || first;
    state.firstBassNoteSec = first;
    /* Library charts are timed to the verified embeddable video. Offset 0 locks the first bass note
       to that exact timestamp; lyrics keep their own vocal-entry times. */
    state.noteOffset = 0;
    state.lyricOffset = 0;
    state.noteSynced = true;
    state.lyricSynced = true;
  }
  function playLibrary(song) {
    resetRhythm();
    state.jam50 = false;
    const playView = $("view-play"); if (playView) playView.classList.remove("jam-mode");
    paintJamDrums();
    paintJamScale();
    loadSongTiming("lib37:" + song.id);   // 3.7 notes are new - old manual offsets for the old riffs no longer apply
    autoSyncSong(song);
    if (song.bpm) setBpm(song.bpm);
    setPlayTitle(song.title);
    state.lyricQuery = { artist: song.artist, title: song.title };
    state.words = (song.lyrics && song.lyrics.length) ? song.lyrics.slice() : [];
    lyricFor = "";
    const lyricEl = $("lyric-strip");
    if (lyricEl) lyricEl.dataset.win = "";
    window.XBass.setTrack(song.notes, song.originalStrings);
    maybeShowIntro();
    setStatus(t("ready"));
    ytQueue = ((song.videos && song.videos.length) ? song.videos : [song.video]).filter(Boolean);
    ytQueueAt = 0;
    startYouTube(ytQueue[0] || song.video, "https://youtu.be/" + (ytQueue[0] || song.video));
    loadLyrics(song.artist, song.title, 0);
    maybeLyrics();
    armYtWatch();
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
      const meta = document.createElement("span");
      meta.className = "song-meta";
      const diff = document.createElement("i");
      const level = String(song.difficulty || "MEDIUM").toUpperCase();
      diff.className = "diff-pill diff-" + level.toLowerCase();
      diff.textContent = level;
      const bpm = document.createElement("i");
      bpm.className = "bpm-pill";
      bpm.textContent = Math.round(song.bpm || 0) + " BPM";
      meta.append(diff, bpm);
      b.append(img, span, small, meta);
        b.dataset.songId = song.id;
      b.dataset.diff = level;
      b.dataset.bpm = String(Math.round(song.bpm || 0));
      b.addEventListener("pointerdown", () => {
        try { if (window.XBassSynth40 && XBassSynth40.unlock) XBassSynth40.unlock(); } catch (e) {}
      });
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
      slot.classList.remove("pip-live");
      const poster = document.createElement("img");
      poster.className = "pip-poster";
      poster.alt = "";
      poster.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
      slot.appendChild(poster);
      const mount = document.createElement("div");
      mount.id = "yt-mount";
      slot.appendChild(mount);
    }
    bindPipToggle();
    ensureYT().then(() => {
      if (!state.source || state.source.type !== "yt" || state.source.id !== id) return;
      if (ytPlayer && ytPlayer.loadVideoById) {
        ytPlayer.loadVideoById({ videoId: id });
        vsyncApplied = "";
        mountFirstBtn();
        applySpeed();
        if (pendingPlay) { ytForcePlay(); pendingPlay = false; setPlayingFlag(true); }
        maybeLyrics();
        hardenYtIframe();
        return;
      }
      ytPlayer = new YT.Player("yt-mount", {
        width: "100%",
        height: "100%",
        videoId: id,
        host: "https://www.youtube.com",
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, controls: 1, fs: 0, origin: location.origin, enablejsapi: 1, mute: 0 },
        events: {
          onReady: function () {
            hardenYtIframe();
            mountFirstBtn();
            applyVideoSync(false);
            applySpeed();
            if (pendingPlay) { ytForcePlay(); pendingPlay = false; setPlayingFlag(true); }
            maybeLyrics();
            armYtWatch();
          },
          onError: function (e) {
            const code = e && e.data;
            setTimeout(function () {
              let dur = 0, st = -1;
              try { dur = ytPlayer && ytPlayer.getDuration ? ytPlayer.getDuration() || 0 : 0; } catch (err) {}
              try { st = ytPlayer && ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1; } catch (err) {}
              if (dur > 1 && (st === 1 || st === 3)) return;
              if ((code === 2 || code === 5 || code === 100 || code === 101 || code === 150 || code === 153) && tryYtFallback()) return;
              startChartFallback();
            }, 400);
          },
          onStateChange: function (e) {
            const PS = YT.PlayerState;
            if (e.data === PS.PLAYING) {
              if (window.__xbassWantAudio) {
                try { ytPlayer.unMute(); } catch (err) {}
              }
              const slotLive = $("media-slot");
              if (slotLive) slotLive.classList.add("pip-live");
              let ytT = 0;
              try { ytT = ytPlayer.getCurrentTime ? ytPlayer.getCurrentTime() || 0 : 0; } catch (err) {}
              /* A stuck embed can report PLAYING at time 0. Keep the chart clock until the song time actually moves. */
              if (chartFallback) maybeTakeYouTubeClock();
              else if (ytT >= 0.05) {
                mountFirstBtn(); applyVideoSync(false); hideTapAudio(); lockSongClock();
              }
            }
            /* Only follow the embed after the player asked for playback. */
            if ((e.data === PS.PLAYING || e.data === PS.BUFFERING) && (window.__xbassWantAudio || chartFallback || pendingPlay)) setPlayingFlag(true);
            else if (e.data === PS.PAUSED || e.data === PS.ENDED || e.data === PS.CUED || e.data === PS.UNSTARTED) {
              if (!chartFallback && !window.__xbassWantAudio) setPlayingFlag(false);
              if (!chartFallback && window.__xbassWantAudio && chartHold == null && (e.data === PS.CUED || e.data === PS.UNSTARTED)) {
                try { ytForcePlay(); } catch (err) {}
              }
            }
            maybeLyrics();
            if (e.data === PS.ENDED && state.loop && ytPlayer) {
              ytPlayer.seekTo(0, true);
              ytForcePlay();
            }
          }
        }
      });
    }).catch(() => { startChartFallback(); });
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

  function tryYtFallback() {
    if (!ytQueue.length || ytQueueAt >= ytQueue.length - 1) return false;
    ytQueueAt += 1;
    const next = ytQueue[ytQueueAt];
    if (!next) return false;
    if (state.source) state.source.id = next;
    const slot = $("media-slot");
    if (slot) slot.dataset.video = next;
    pendingPlay = true;
    destroyYT();
    mountYouTube(next);
    armYtWatch();
    return true;
  }
  function bindPipToggle() {
    const slot = $("media-slot");
    if (!slot || slot.dataset.pipBound) return;
    slot.dataset.pipBound = "1";
    slot.setAttribute("role", "button");
    slot.setAttribute("aria-label", "Song video");
    slot.style.pointerEvents = "auto";
    slot.addEventListener("click", (e) => {
      if (e.target && e.target.closest && e.target.closest("#btn-first46, #ad-pill46, #tap-audio-badge, iframe, video")) return;
      slot.classList.toggle("pip-collapsed");
      slot.setAttribute("aria-expanded", slot.classList.contains("pip-collapsed") ? "false" : "true");
    });
  }
  function hardenYtIframe() {
    const slot = $("media-slot");
    if (slot) slot.style.pointerEvents = "auto";
    const iframe = slot && slot.querySelector("iframe");
    if (!iframe) return;
    iframe.setAttribute("playsinline", "1");
    iframe.setAttribute("webkit-playsinline", "1");
    iframe.setAttribute("allow", "autoplay; encrypted-media; fullscreen");
    iframe.setAttribute("allowfullscreen", "true");
    iframe.style.pointerEvents = "auto";
    iframe.style.width = "100%";
    iframe.style.height = "100%";
    iframe.style.display = "block";
    iframe.style.border = "0";
    iframe.style.overflow = "hidden";
    iframe.style.position = "absolute";
    iframe.style.inset = "0";
  }
  function ytForcePlay() {
    try {
      if (window.XBassSynth40 && XBassSynth40.unlock) XBassSynth40.unlock();
    } catch (e) {}
    try {
      if (!ytPlayer) return;
      /* Never gate unMute on isMuted(): iOS Safari reports false negatives. */
      if (ytPlayer.unMute) ytPlayer.unMute();
      if (ytPlayer.setVolume) ytPlayer.setVolume(100);
      if (ytPlayer.playVideo) ytPlayer.playVideo();
      try {
        const p = window.XBassPrefs33;
        const v = p && p.songVol != null ? +p.songVol : (p && p.mix != null ? +p.mix : 1);
        if (isFinite(v) && v < 0.999 && ytPlayer.setVolume) {
          setTimeout(function () { try { ytPlayer.setVolume(Math.round(Math.max(0, Math.min(1, v)) * 100)); } catch (err) {} }, 180);
        }
      } catch (e2) {}
    } catch (e) {}
    hardenYtIframe();
    armTapAudio();
    armClockWatch();
  }
  function armClockWatch() {
    if (armClockWatch.t) return;
    const started = mediaTimeRaw();
    armClockWatch.t = setTimeout(function () {
      if (!state.source || state.source.type !== "yt") return;
      if (!(mediaPlaying || pendingPlay || window.__xbassWantAudio)) return;
      let st = -1, nowT = 0;
      try { st = ytPlayer && ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1; } catch (e) {}
      try { nowT = mediaTimeRaw(); } catch (e) {}
      armClockWatch.t = 0;
      if (st === 1 && nowT > started + 0.12) {
        hideTapAudio();
        if (chartFallback) maybeTakeYouTubeClock();
        else lockSongClock();
        armClockWatch.tries = 0;
        return;
      }
      /* The embed clock is stuck. Advance the chart now and keep asking YouTube to play. */
      if (!chartFallback) startChartFallback();
      try { ytForcePlay(); } catch (e) {}
      armClockWatch.tries = (armClockWatch.tries || 0) + 1;
      if (armClockWatch.tries < 8) armClockWatch();
    }, 650);
  }
  function maybeTakeYouTubeClock() {
    if (!chartFallback || !ytPlayer || chartHold != null) return;
    let st = -1, ytT = 0;
    try { st = ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1; } catch (e) {}
    try { ytT = ytPlayer.getCurrentTime ? ytPlayer.getCurrentTime() || 0 : 0; } catch (e) {}
    if (st !== 1 || ytT < 0.12) return;
    const chartT = mediaTime();
    if (Math.abs(chartT - ytT) > 0.28) {
      try { ytPlayer.seekTo(chartT, true); } catch (e) {}
      return;
    }
    stopChartFallback();
    lockSongClock();
    hideTapAudio();
  }
  function hideTapAudio() {
    const el = $("tap-audio-badge");
    if (el) el.hidden = true;
    clearTimeout(armTapAudio.t);
  }
  function showTapAudio() {
    const slot = $("media-slot");
    if (!slot) return;
    let el = $("tap-audio-badge");
    if (!el) {
      el = document.createElement("button");
      el.id = "tap-audio-badge";
      el.type = "button";
      el.className = "tap-audio-badge";
      el.textContent = "TAP FOR AUDIO";
      el.setAttribute("aria-label", "Tap for song audio");
      el.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        e.stopPropagation();
        ytForcePlay();
      });
      slot.appendChild(el);
    }
    el.hidden = false;
  }
  function armTapAudio() {
    clearTimeout(armTapAudio.t);
    armTapAudio.t = setTimeout(function () {
      if (!state.source || state.source.type !== "yt" || chartFallback) { hideTapAudio(); return; }
      if (!(mediaPlaying || pendingPlay || window.__xbassWantAudio)) { hideTapAudio(); return; }
      let st = -1;
      try { st = ytPlayer && ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1; } catch (e) {}
      if (st === 1) { hideTapAudio(); return; }
      showTapAudio();
      try { ytForcePlay(); } catch (e) {}
    }, 1500);
  }
  function lockSongClock() {
    try {
      if (state.source && state.source.type === "yt" && ytPlayer && ytPlayer.getCurrentTime) {
        const now = ytPlayer.getCurrentTime();
        if (typeof now === "number" && isFinite(now)) {
          ck.t = now; ck.at = performance.now() / 1000; ck.last = now;
        }
      }
    } catch (e) {}
    if (state.firstBassNoteSec != null && !state.noteOffset) {
      /* Library charts are timed to the embeddable video; scoreTime follows getCurrentTime() from firstBassNoteSec. */
      state.noteSynced = true;
    }
  }
  function startYouTube(id, url) {
    const slot = $("media-slot");
    if (slot) {
      slot.dataset.video = id;
      slot.classList.remove("pip-collapsed");
    }
    const meta = state.lyricQuery && state.songKey && state.songKey.indexOf("ss:") === 0
      ? { songId: +state.songKey.slice(3), artist: state.lyricQuery.artist, title: state.lyricQuery.title }
      : null;
    pushRecent(id, url, meta);
    state.source = { type: "yt", id: id };
    pendingPlay = false;
    setPlayingFlag(false);
    setPlayTitle((state.lyricQuery && state.lyricQuery.title) || "LEARN");
    go("play");
    mountYouTube(id);
    armYtWatch();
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

  /* 4.6 pre-roll ad gate: while YouTube plays an ad (other video id, or an ad-length clip while the chart is longer),
     the chart, hands and lyrics hold at 0:00 and a small AD pill shows; it vanishes the instant the song starts. */
  let adOn = false;
  let vsyncApplied = "";
  function adCheck() {
    let ad = false;
    try {
      const want = state.source && state.source.id;
      const vd = ytPlayer.getVideoData ? ytPlayer.getVideoData() : null;
      const got = vd && vd.video_id;
      if (got && want && got !== want) ad = true;
      const dur = ytPlayer.getDuration ? ytPlayer.getDuration() || 0 : 0;
      const ons = (state.track || []).filter((n) => n && !n.rest);
      const lastT = ons.length ? ons[ons.length - 1].t : 0;
      if (!ad && dur > 3 && dur <= 65 && lastT > dur + 8) ad = true;
    } catch (e) {}
    if (ad !== adOn) { adOn = ad; paintAd(); if (!ad) applyVideoSync(true); }
    return ad;
  }
  function paintAd() {
    let el = $("ad-pill46");
    if (!el) {
      el = document.createElement("div");
      el.id = "ad-pill46";
      el.className = "ad-pill46";
      el.textContent = "AD \u00b7 waiting for song\u2026";
      const slot = $("media-slot");
      (slot || document.body).appendChild(el);
    }
    el.classList.toggle("on", adOn);
  }
  function vsyncMap() {
    try { return JSON.parse(localStorage.getItem("xbass.vsync") || "{}") || {}; } catch (e) { return {}; }
  }
  function saveVideoSync() {
    const id = state.source && state.source.type === "yt" && state.source.id;
    if (!id) return;
    const m = vsyncMap();
    m[id] = { n: +state.noteOffset || 0, l: +state.lyricOffset || 0 };
    try { localStorage.setItem("xbass.vsync", JSON.stringify(m)); } catch (e) {}
  }
  function applyVideoSync(force) {
    const id = state.source && state.source.type === "yt" && state.source.id;
    if (!id || (!force && vsyncApplied === id)) return;
    const v = vsyncMap()[id];
    vsyncApplied = id;
    if (!v) return;
    state.noteOffset = +v.n || 0;
    state.lyricOffset = +v.l || 0;
    state.noteSynced = true;
    state.lyricSynced = true;
    state.lyricAnchor = null;
    paintSyncButtons();
  }
  /* 4.6 one-tap lock: tap on the first bass note; notes snap to this instant, lyrics move by the same delta,
     and the offset is stored for this YouTube video so every future play applies it at once. */
  function syncFirst() {
    const now = mediaTime() - latency();
    const before = +state.noteOffset || 0;
    state.noteOffset = +(now - firstNoteTime()).toFixed(3);
    const delta = state.noteOffset - before;
    if (state.words && state.words.length) state.lyricOffset = +((+state.lyricOffset || 0) + delta).toFixed(3);
    else { state.lyricAnchor = now; state.lyricOffset = now; }
    state.noteSynced = true;
    state.lyricSynced = true;
    saveSongSync();
    flashSync($("btn-first46"));
  }
  function mountFirstBtn() {
    const slot = $("note-card") || $("media-slot");
    if (!slot || $("btn-first46")) return;
    const b = document.createElement("button");
    b.id = "btn-first46";
    b.type = "button";
    b.className = "first46";
    b.textContent = "1ST NOTE";
    b.setAttribute("aria-label", "Sync first note");
    let last1 = 0;
    const fire1 = (e) => { const now = performance.now(); if (now - last1 < 350) return; last1 = now; if (e.cancelable) e.preventDefault(); e.stopPropagation(); syncFirst(); };
    b.addEventListener("pointerdown", fire1);
    b.addEventListener("touchstart", fire1, { passive: false });
    slot.appendChild(b);
  }
  function setPlayTitle(text) {
    const el = $("play-title");
    if (el) el.textContent = text || "LEARN";
  }
  function showBackingFace(on) {
    const pill = $("backing-pill");
    if (pill) pill.hidden = !on;
    const slot = $("media-slot");
    if (!slot) return;
    const face = $("backing-face");
    if (face) face.remove();
    /* 5.0.7: keep the compact top-right song player visible even if chart fallback starts. */
    slot.style.display = "";
    slot.querySelectorAll("iframe").forEach((fr) => { fr.style.visibility = ""; });
  }
  function armYtWatch() {
    clearTimeout(armYtWatch.t);
    armYtWatch.t = setTimeout(function () {
      if (!state.source || state.source.type !== "yt" || chartFallback) return;
      let st = -1, dur = 0;
      try { st = ytPlayer && ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1; } catch (e) {}
      try { dur = ytPlayer && ytPlayer.getDuration ? ytPlayer.getDuration() || 0 : 0; } catch (e) {}
      if (dur > 1 && (st === 1 || st === 3 || st === 2 || st === 5)) return;
      try { ytForcePlay(); } catch (e) {}
      /* Fallback only after a real embed error. A slow or challenged player must keep the current ID. */
      if (dur < 1 && st !== 1 && st !== 3) startChartFallback();
    }, 12000);
  }
  function startChartFallback() {
    let base = 0;
    try { base = chartHold != null ? chartHold : (chartFallback ? mediaTime() : mediaTimeRaw()); } catch (e) { base = chartHold || 0; }
    chartFallback = true;
    chartFallbackAt = performance.now();
    chartFallbackBase = base;
    chartHold = null;
    if (window.XBassSynth40 && XBassSynth40.unlock) try { XBassSynth40.unlock(); } catch (e) {}
    showBackingFace(true);
    setPlayingFlag(true);
    maybeLyrics();
    if (state.lyricQuery) loadLyrics(state.lyricQuery.artist, state.lyricQuery.title, 0);
  }
  function stopChartFallback() {
    chartFallback = false;
    showBackingFace(false);
  }
  function mediaTimeRaw() {
    let real = 0;
    try {
      if (state.source && state.source.type === "yt" && ytPlayer && ytPlayer.getCurrentTime) {
        const n = ytPlayer.getCurrentTime();
        if (typeof n === "number" && isFinite(n)) real = n;
      } else if (mediaEl) real = mediaEl.currentTime || 0;
    } catch (e) {}
    return real;
  }
  function mediaTime() {
    if (clockOverride != null && isFinite(clockOverride)) return clockOverride;
    if (chartFallback) {
      if (seekHold && performance.now() - seekHold.at > 1500) seekHold = null;
      const rate = state.speed || 1;
      return chartFallbackBase + ((performance.now() - chartFallbackAt) / 1000) * rate;
    }
    if (chartHold != null && isFinite(chartHold)) return chartHold;
    if (!state.source) return freeTime;
    let real = 0;
    try {
      if (state.source && state.source.type === "yt" && ytPlayer && ytPlayer.getCurrentTime) {
        const n = ytPlayer.getCurrentTime();
        if (typeof n === "number" && isFinite(n)) real = n;
        if (adCheck()) return 0;
      } else if (mediaEl) real = mediaEl.currentTime || 0;
    } catch (e) {}
    if (seekHold) {
      const close = Math.abs(real - seekHold.t) < 0.35;
      const stale = performance.now() - seekHold.at > 1500;
      if (close || stale) seekHold = null;
      else return seekHold.t;
    }
    return lockClock(real);
  }
  /* 3.7 clock lock: players report currentTime in coarse, jittery steps. A local clock runs on performance.now()
     while playing and is pulled toward the reported time (PLL): small errors are slewed out, real jumps snap. */
  const ck = { t: 0, at: 0, last: -1 };
  function lockClock(real) {
    const now = performance.now() / 1000, playing = mediaPlaying;
    const rate = playbackRate() || state.speed || 1;
    if (!ck.at || !playing) { ck.t = real; ck.at = now; ck.last = real; ck.rate = rate; publishClock(real, real, rate); return real; }
    if (ck.rate !== rate) { ck.t = real; ck.at = now; ck.last = real; ck.rate = rate; publishClock(real, real, rate); return real; }
    /* A blocked or buffering embed can keep reporting 0 while the lesson is already playing.
       Keep the local clock moving instead of snapping the chart back toward 0.1s. */
    if (playing && real < 0.05 && ck.t > 0.06) {
      const held = ck.t + (now - ck.at) * rate;
      ck.t = held; ck.at = now;
      publishClock(real, held, rate);
      return held;
    }
    /* YouTube reports currentTime in coarse steps. Advance on the animation clock and only slew when a fresh sample arrives. */
    let est = ck.t + (now - ck.at) * rate;
    const err = real - est;
    if (real !== ck.last) {
      /* Ignore a stale YouTube sample that jumps backward while the song is still playing. */
      if (err < -0.08 && err > -0.55) {
        ck.last = real;
      } else if (Math.abs(err) > 0.05) {
        est = real;
        ck.last = real;
      } else {
        est += err * 0.28;
        ck.last = real;
      }
    } else if (Math.abs(err) > 0.12) {
      est = real;
    }
    ck.t = est; ck.at = now;
    publishClock(real, est, rate);
    return est;
  }
  function publishClock(real, est, rate) {
    window.__xbassClock = { real: real, est: est, rate: rate, at: performance.now() };
  }
  function playbackRate() {
    try { if (state.source && state.source.type === "yt" && ytPlayer && ytPlayer.getPlaybackRate) return ytPlayer.getPlaybackRate(); if (mediaEl) return mediaEl.playbackRate; } catch (e) {}
    return 1;
  }
  function latency() { const p = window.XBassPrefs33; return p && isFinite(+p.latency) ? (+p.latency) / 1000 : 0; }
  function audioClock() {
    if (state.source && !chartFallback && chartHold == null && clockOverride == null) {
      const raw = mediaTimeRaw();
      if (raw > 0.02) {
        const locked = mediaTime();
        return Math.abs(raw - locked) > 0.04 ? raw : locked;
      }
    }
    return mediaTime();
  }
  function noteScore() {
    const audio = audioClock();
    let chart = XBassScore.scoreTime(audio - latency(), state.noteOffset);
    if (studioMode === "coach" && coachHoldT != null) chart = Math.min(chart, coachHoldT);
    window.__xbassSync = { audio: audio, chart: chart, delta: +(chart - audio).toFixed(4) };
    return chart;
  }
  function paintStudioModes() {
    document.querySelectorAll("#studio-modes [data-studio]").forEach((btn) => {
      btn.classList.toggle("on", btn.dataset.studio === studioMode);
    });
    const gridBtn = $("btn-grid545");
    const grid = $("fret-grid545");
    if (gridBtn && grid) gridBtn.setAttribute("aria-pressed", grid.hidden ? "false" : "true");
  }
  function setStudioMode(mode) {
    studioMode = mode || "play";
    coachHoldT = null;
    if (studioMode === "jam") {
      startJam();
      paintStudioModes();
      return;
    }
    if (state.jam50) {
      state.jam50 = false;
      const playView = $("view-play");
      if (playView) playView.classList.remove("jam-mode");
    }
    paintStudioModes();
    const pill = $("live-pill");
    if (pill && studioMode === "listen") pill.textContent = "LISTEN · watch the hands";
    if (pill && studioMode === "coach") pill.textContent = "COACH · tap the highlighted fret";
    if (pill && studioMode === "play") pill.textContent = "PLAY · tap on the beat";
  }
  function paintFretGrid(note) {
    const grid = $("fret-grid545");
    if (!grid || grid.hidden) return;
    const names = window.XBassStrings37 ? XBassStrings37.names() : ["E", "A", "D", "G"];
    const open = window.XBassStrings37 ? XBassStrings37.midi() : [28, 33, 38, 43];
    const pitch = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
    if (!grid.dataset.ready) {
      grid.replaceChildren();
      for (let s = names.length - 1; s >= 0; s--) {
        for (let f = 0; f <= 4; f++) {
          const cell = document.createElement("button");
          cell.type = "button";
          cell.dataset.string = String(s);
          cell.dataset.fret = String(f);
          cell.innerHTML = "<b></b><small>" + names[s] + f + "</small>";
          grid.appendChild(cell);
        }
      }
      grid.dataset.ready = "1";
    }
    [...grid.children].forEach((cell) => {
      const s = +cell.dataset.string, f = +cell.dataset.fret;
      cell.querySelector("b").textContent = pitch[(open[s] + f) % 12];
      const on = note && !note.rest && (note.string | 0) === s && (note.fret | 0) === f;
      cell.classList.toggle("target", !!on);
    });
  }
  function firstBeatT() { return state.track && state.track.length ? state.track[0].t : 0; }
  function lyricScore() {
    const off = state.lyricSynced ? state.lyricOffset : state.noteOffset;
    return XBassScore.scoreTime(mediaTime() - latency(), off);
  }
  function seekTo(sec, soft) {
    if (!soft) resetRhythm();
    const dest = Math.max(0, sec);
    seekHold = { t: dest, at: performance.now() };
    const now = performance.now();
    if (soft && seekTo.sent && now - seekTo.sent < 90) return;
    seekTo.sent = now;
    try {
      if (state.source && state.source.type === "yt" && ytPlayer && ytPlayer.seekTo) ytPlayer.seekTo(dest, true);
    } catch (e) {}
    if (mediaEl) { try { mediaEl.currentTime = dest; } catch (e) {} }
    if (chartFallback) { chartFallbackBase = dest; chartFallbackAt = performance.now(); }
    if (chartHold != null) chartHold = dest;
  }
  function seekBy(delta) { seekTo(mediaTime() + delta, false); }
  function pauseMedia() {
    pendingPlay = false;
    stopChartFallback();
    try { if (ytPlayer && ytPlayer.pauseVideo) ytPlayer.pauseVideo(); } catch (e) {}
    if (mediaEl && !mediaEl.paused) mediaEl.pause();
    freeRun = false;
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
    if (starting && !state.jam50 && window.XBassSettings33 && XBassSettings33.countIn(state.bpm || 96, togglePlayRaw)) return;
    togglePlayRaw();
  }
  function togglePlayRaw() {
    window.__xbassWantAudio = true;
    if (window.XBassSynth40 && XBassSynth40.unlock) try { XBassSynth40.unlock(); } catch (e) {}
    if (!state.source) {
      freeRun = !freeRun;
      setPlayingFlag(freeRun);
      return;
    }
    if (state.source.type === "yt") {
      try {
        if (chartFallback || mediaPlaying) {
          /* Freeze the chart clock where it is. YouTube may still be at 0 if the embed never started. */
          const held = mediaTime();
          window.__xbassWantAudio = false;
          try { if (ytPlayer && ytPlayer.pauseVideo) ytPlayer.pauseVideo(); } catch (e) {}
          stopChartFallback();
          chartHold = held;
          hideTapAudio();
          setPlayingFlag(false);
          return;
        }
        pendingPlay = true;
        window.__xbassWantAudio = true;
        if (chartHold != null) {
          chartFallback = true;
          chartFallbackBase = chartHold;
          chartFallbackAt = performance.now();
          chartHold = null;
        }
        ytForcePlay();
        pendingPlay = false;
        setPlayingFlag(true);
        /* Do not wait on a silent embed. The chart clock starts with the tap. */
        startChartFallback();
        armClockWatch();
      } catch (e) { pendingPlay = true; ytForcePlay(); }
      return;
    }
    if (mediaEl) {
      if (mediaEl.paused) { const p = mediaEl.play(); if (p && p.catch) p.catch(() => {}); }
      else mediaEl.pause();
    }
  }

  function noteAt(time) {
    if (state.jam50) {
      const cur = pracNoteAt(prac.t);
      if (cur && prac.t < prac.until + 0.05) return { string: cur.string, fret: cur.fret, key: cur.key };
      return { string: 0, fret: 0, key: "jam-rest", rest: true };
    }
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
      return { string: clamp(n.string | 0, 0, 5), fret: clamp(n.fret | 0, 0, 24), key: "c" + ans };
    }
    const eighth = 60 / state.bpm / 2;
    const idx = grooveOnset(Math.floor(Math.max(0, time) / eighth + 1e-6));
    const g = GROOVE[idx % GN];
    if (g.r) return { string: 0, fret: 0, key: "g" + idx, idx: idx, rest: true };
    return { string: g.string, fret: g.fret, key: "g" + idx, idx: idx };
  }

  /* 4.0 bass synth + touchable fretboard practice */
  const prac = { t: 0, until: -1, notes: [] };
  let synthPrevT = null;
  const synthLastFret = {};
  function synthPref() { const p = window.XBassPrefs33; return !p || p.bassAudio !== false; }
  function synthOverSong() { const p = window.XBassPrefs33; return !!(p && p.synthOverSong); }
  function chartSynthOn() {
    /* Song playback uses the video's own bass. The generated synth stays for fallback/solo, or when Synth Bass is explicitly on. */
    if (!synthOverSong() && state.source && !chartFallback && (mediaPlaying || pendingPlay || window.__xbassWantAudio)) return false;
    if (songAudible() && !synthOverSong()) return false;
    return synthPref() || !songAudible();
  }
  function songAudible() {
    if (!state.source) return false;
    const p = window.XBassPrefs33; if (p && +(p.songVol != null ? p.songVol : p.mix) === 0) return false;
    if (chartFallback) return false;
    try {
      if (state.source.type === "yt" && ytPlayer) {
        const st = ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1;
        if (st !== 1 && st !== 3) return false;
        if (ytPlayer.getVolume && ytPlayer.getVolume() === 0) return false;
        /* Song audio is playing: keep the generated bass muted even in the first moments of the clock. */
        return true;
      }
    } catch (e) {}
    if (mediaEl) return !(mediaEl.muted || mediaEl.volume === 0);
    return false;
  }
  function midiOf(n) {
    if (n.midi != null && isFinite(+n.midi)) return +n.midi;
    const S = window.XBassStrings37, phys = S ? S.map(n.string | 0) : (n.string | 0), open = S ? S.midi() : [28, 33, 38, 43];
    return (open[clamp(phys, 0, open.length - 1)] || 28) + (n.fret | 0);
  }
  let drumPrevT = null;
  const JAM_DRUMS = ["ROCK", "FUNK", "CLICK", "OFF"];
  const JAM_SCALES = ["OFF", "E MINOR", "E BLUES", "A MINOR", "G MAJOR"];
  function paintJamDrums() {
    const b = $("btn-drums");
    if (!b) return;
    const on = !!state.jam50;
    b.hidden = !on;
    const mode = JAM_DRUMS.indexOf(state.jamDrums) >= 0 ? state.jamDrums : "ROCK";
    state.jamDrums = mode;
    const label = b.querySelector("span") || b;
    const narrow = window.innerWidth < 520;
    label.textContent = narrow ? mode : ("DRUMS " + mode);
    b.setAttribute("aria-label", "Jam drum groove " + mode);
    b.classList.toggle("on", on && mode !== "OFF");
    b.setAttribute("aria-pressed", on && mode !== "OFF" ? "true" : "false");
  }
  function cycleJamDrums() {
    const i = Math.max(0, JAM_DRUMS.indexOf(state.jamDrums || "ROCK"));
    state.jamDrums = JAM_DRUMS[(i + 1) % JAM_DRUMS.length];
    paintJamDrums();
    drumPrevT = null;
  }
  function paintJamScale() {
    const b = $("btn-scale");
    if (!b) return;
    const on = !!state.jam50;
    b.hidden = !on;
    const mode = JAM_SCALES.indexOf(state.jamScale) >= 0 ? state.jamScale : "OFF";
    state.jamScale = mode;
    const label = b.querySelector("span") || b;
    const narrow = window.innerWidth < 520;
    const compact = { OFF: "SCALE", "E MINOR": "Em", "E BLUES": "Blues", "A MINOR": "Am", "G MAJOR": "G" };
    label.textContent = narrow ? (compact[mode] || mode) : (mode === "OFF" ? "SCALE OFF" : mode);
    b.setAttribute("aria-label", "Jam fretboard scale guide " + (mode === "OFF" ? "SCALE OFF" : mode));
    b.classList.toggle("on", on && mode !== "OFF");
    b.setAttribute("aria-pressed", on && mode !== "OFF" ? "true" : "false");
    window.__xbassJamScale = on ? mode : "OFF";
  }
  function cycleJamScale() {
    const i = Math.max(0, JAM_SCALES.indexOf(state.jamScale || "OFF"));
    state.jamScale = JAM_SCALES[(i + 1) % JAM_SCALES.length];
    paintJamScale();
  }
  function drumTick(noteT, playing) {
    const jamGroove = !!(state.jam50 && playing);
    const jamMode = state.jamDrums || "ROCK";
    if (!window.XBassSynth40 || !XBassSynth40.drum || !playing || !(chartFallback || jamGroove)) { drumPrevT = noteT; return; }
    if (jamGroove && jamMode === "OFF") { drumPrevT = noteT; return; }
    if (drumPrevT != null && noteT > drumPrevT && noteT - drumPrevT < 0.35) {
      if (jamGroove && jamMode === "CLICK") {
        const beat = 60 / (state.bpm || 96);
        const i0 = Math.floor(Math.max(0, drumPrevT) / beat + 1e-6);
        const i1 = Math.floor(Math.max(0, noteT) / beat + 1e-6);
        for (let i = i0 + 1; i <= i1; i++) {
          if (XBassSynth40.click) XBassSynth40.click(0, ((i % 4) + 4) % 4 === 0);
          else XBassSynth40.drum("hat", 0);
        }
      } else if (jamGroove && jamMode === "FUNK") {
        const sixteenth = 60 / (state.bpm || 96) / 4;
        const i0 = Math.floor(Math.max(0, drumPrevT) / sixteenth + 1e-6);
        const i1 = Math.floor(Math.max(0, noteT) / sixteenth + 1e-6);
        for (let i = i0 + 1; i <= i1; i++) {
          const step = ((i % 16) + 16) % 16;
          if (step === 0 || step === 6 || step === 10) XBassSynth40.drum("kick", 0);
          if (step === 4 || step === 12) XBassSynth40.drum("snare", 0);
          XBassSynth40.drum("hat", 0);
        }
      } else {
        const eighth = 60 / (state.bpm || 96) / 2;
        const i0 = Math.floor(Math.max(0, drumPrevT) / eighth + 1e-6);
        const i1 = Math.floor(Math.max(0, noteT) / eighth + 1e-6);
        for (let i = i0 + 1; i <= i1; i++) {
          const step = ((i % 8) + 8) % 8;
          if (step % 2 === 0) XBassSynth40.drum(step % 4 === 0 ? "kick" : "snare", 0);
          XBassSynth40.drum("hat", 0);
        }
      }
    }
    drumPrevT = noteT;
  }
  function synthTick(noteT, playing) {
    if (!window.XBassSynth40 || !playing || !chartSynthOn()) { synthPrevT = noteT; return; }
    if (synthPrevT != null && noteT > synthPrevT && noteT - synthPrevT < 0.25) {
      const all = soundedNotes();
      for (let i = 0; i < all.length; i++) {
        const n = all[i]; if (n.t <= synthPrevT || n.t > noteT) continue;
        const nx = all[i + 1], dur = n.d || (nx ? Math.min(2.4, Math.max(0.12, nx.t - n.t)) : 1.2);
        const tech = state.pick48 ? "pick" : (state.slap48 || (n.tech === "slap" || (n.tq && n.tq.k === "slap")) ? "slap" : (n.tq && n.tq.k === "pop" ? "pop" : "finger"));
        const str = n.string | 0, fret = n.fret | 0, midi = midiOf(n);
        const prevFret = synthLastFret[str];
        if (XBassSynth40.slide && prevFret != null && prevFret > 0 && fret > 0 && prevFret !== fret) {
          const open = midi - fret;
          XBassSynth40.slide(open + prevFret, midi, { string: str, dur: Math.min(0.18, Math.abs(fret - prevFret) * 0.028), vel: n.tq && n.tq.lg === "slide" ? 0.55 : 0.34 });
        }
        synthLastFret[str] = fret;
        XBassSynth40.pluck(midi, { string: str, dur: dur / (state.speed || 1), vel: (n.accent ? 1 : 0.92) * (songAudible() ? 0.96 : 1), tech: tech });
      }
    }
    synthPrevT = noteT;
  }
  function pracShape(note) {
    if (!note || note.fret <= 0) {
      const base = vis.shape && vis.shape.system !== "octave" ? vis.shape : simandlShape(1);
      return { system: base.system, p: base.p, frets: base.frets.slice(), support: !!base.support, press: -1, string: note ? note.string | 0 : 0 };
    }
    const src = vis.shape && shapeCovers(vis.shape, note.fret) ? vis.shape : chooseNewShape(note, [], 0);
    const sh = Object.assign({}, src, { frets: src.frets.slice() });
    sh.press = pressFinger(sh, note); sh.string = note.string | 0;
    return sh;
  }
  function pracNoteAt(t) { let c = null; for (let i = 0; i < prac.notes.length; i++) { if (prac.notes[i].t <= t + 1e-4) c = prac.notes[i]; else break; } return c; }
  function pitchOctave(midi) {
    const names = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
    return names[((midi % 12) + 12) % 12] + Math.floor(midi / 12 - 1);
  }
  function noteFretLabel(midi, fret) {
    const n = fret | 0;
    return pitchOctave(midi) + (n <= 0 ? " · OPEN" : " · FRET " + n);
  }
  function showFretReadout(string, fret, midi) {
    const el = $("fret-readout");
    const label = noteFretLabel(midi, fret);
    if (el) { el.hidden = false; el.classList.add("on"); el.textContent = label; }
    const badge = $("note-badge");
    if (badge) badge.textContent = label;
    const live = $("now-live");
    if (live && !(mediaPlaying || freeRun || chartFallback)) live.textContent = "TAP " + label;
  }
  const rhythm = { score: 0, combo: 0, best: 0, hits: 0, misses: 0, judged: {}, last: "", coach: true, graded: false };
  function streakMult() {
    if (rhythm.combo >= 30) return 4;
    if (rhythm.combo >= 20) return 3;
    if (rhythm.combo >= 10) return 2;
    return 1;
  }
  function chartEndT() {
    const notes = soundedNotes();
    let end = 0;
    for (let i = 0; i < notes.length; i++) end = Math.max(end, notes[i].t || 0);
    return end;
  }
  function gradeLetter(acc) {
    if (acc >= 0.95) return "S";
    if (acc >= 0.88) return "A";
    if (acc >= 0.75) return "B";
    if (acc >= 0.60) return "C";
    return "D";
  }
  function showGrade() {
    if (rhythm.graded) return;
    rhythm.graded = true;
    const total = rhythm.hits + rhythm.misses;
    const acc = total ? rhythm.hits / total : 0;
    const grade = gradeLetter(acc);
    const box = $("grade-screen");
    if (box) {
      box.hidden = false;
      const g = $("grade-letter"), s = $("grade-score"), c = $("grade-combo"), a = $("grade-acc");
      if (g) g.textContent = grade;
      if (s) s.textContent = String(rhythm.score);
      if (c) c.textContent = String(rhythm.best);
      if (a) a.textContent = Math.round(acc * 100) + "%";
    }
    window.__xbassGrade = { grade: grade, score: rhythm.score, best: rhythm.best, acc: acc, hits: rhythm.hits, misses: rhythm.misses };
  }
  function hideGrade() {
    const box = $("grade-screen");
    if (box) box.hidden = true;
  }
  function maybeShowIntro() {
    const box = $("intro-steps");
    if (!box) return;
    let seen = false;
    try { seen = localStorage.getItem("xbass.intro544") === "1"; } catch (e) {}
    box.hidden = seen;
    box.dataset.step = "1";
    paintIntro();
  }
  function paintIntro() {
    const box = $("intro-steps");
    if (!box || box.hidden) return;
    const step = +(box.dataset.step || 1);
    const title = $("intro-title"), body = $("intro-body"), next = $("intro-next");
    const copy = [
      ["1 / 3", "Pick a song", "Open SONG SELECT and choose a track."],
      ["2 / 3", "Tap PLAY", "The chart and the hands follow the audio clock."],
      ["3 / 3", "Tap the fret on the beat", "Hit the lit fret as the note crosses the red line."]
    ][Math.max(0, Math.min(2, step - 1))];
    if (title) title.textContent = copy[0] + "  " + copy[1];
    if (body) body.textContent = copy[2];
    if (next) next.textContent = step >= 3 ? "START" : "NEXT";
  }
  function advanceIntro() {
    const box = $("intro-steps");
    if (!box) return;
    const step = +(box.dataset.step || 1);
    if (step >= 3) {
      box.hidden = true;
      try { localStorage.setItem("xbass.intro544", "1"); } catch (e) {}
      return;
    }
    box.dataset.step = String(step + 1);
    paintIntro();
  }
  const HIT_PERFECT = 0.07;
  const HIT_GREAT = 0.11;
  const HIT_GOOD = 0.17;
  function rhythmKey(n) { return (n.t || 0).toFixed(3) + ":" + (n.string | 0) + ":" + (n.fret | 0); }
  function paintRhythm(judge) {
    const hud = $("rhythm-hud");
    if (!hud) return;
    hud.hidden = false;
    const scoreEl = $("rhythm-score"), comboEl = $("rhythm-combo"), judgeEl = $("rhythm-judge");
    if (scoreEl) scoreEl.textContent = String(rhythm.score);
    if (comboEl) comboEl.textContent = "COMBO " + rhythm.combo + "  x" + streakMult();
    if (hud) hud.classList.toggle("on-fire", rhythm.combo >= 8);
    if (judgeEl) {
      judgeEl.textContent = judge || "";
      judgeEl.dataset.judge = judge || "";
    }
    window.__xbassRhythm = { score: rhythm.score, combo: rhythm.combo, best: rhythm.best, hits: rhythm.hits, misses: rhythm.misses, last: rhythm.last };
  }
  function resetRhythm() {
    rhythm.score = 0; rhythm.combo = 0; rhythm.best = 0; rhythm.hits = 0; rhythm.misses = 0;
    rhythm.judged = {}; rhythm.last = ""; rhythm.coach = true; rhythm.graded = false;
    hideGrade();
    paintRhythm("");
  }
  function judgeLiveTap(string, fret) {
    const t = noteScore();
    const notes = soundedNotes();
    let best = null, bestAbs = 1e9;
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      if (!n || n.rest) continue;
      if ((n.string | 0) !== (string | 0) || (n.fret | 0) !== (fret | 0)) continue;
      const key = rhythmKey(n);
      if (rhythm.judged[key]) continue;
      const dt = Math.abs((n.t || 0) - t);
      if (dt < bestAbs) { bestAbs = dt; best = n; }
    }
    let judge = "MISS";
    if (best && bestAbs <= HIT_PERFECT) judge = "PERFECT";
    else if (best && bestAbs <= HIT_GREAT) judge = "GREAT";
    else if (best && bestAbs <= HIT_GOOD) judge = "GOOD";
    if (best && judge !== "MISS") rhythm.judged[rhythmKey(best)] = judge;
    if (judge === "MISS") {
      rhythm.combo = 0;
      rhythm.misses++;
    } else {
      rhythm.combo++;
      rhythm.best = Math.max(rhythm.best, rhythm.combo);
      rhythm.hits++;
      rhythm.score += ((judge === "PERFECT" ? 100 : judge === "GREAT" ? 80 : 60) + Math.min(40, rhythm.combo)) * streakMult();
      rhythm.coach = false;
    }
    rhythm.last = judge;
    paintRhythm(judge);
    const pill = $("live-pill");
    if (pill && judge !== "MISS") pill.textContent = judge + " · COMBO " + rhythm.combo;
  }
  function judgeMisses(noteT) {
    const notes = soundedNotes();
    let missed = false;
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      if (!n || n.rest) continue;
      if ((n.t || 0) > noteT - HIT_GOOD) continue;
      if ((n.t || 0) < noteT - 1.2) continue;
      const key = rhythmKey(n);
      if (rhythm.judged[key]) continue;
      rhythm.judged[key] = "MISS";
      rhythm.combo = 0;
      rhythm.misses++;
      rhythm.last = "MISS";
      missed = true;
    }
    if (missed) paintRhythm("MISS");
    else if (rhythm.coach) {
      const pill = $("live-pill");
      if (pill && noteT < 8) pill.textContent = "TAP THE FRET ON THE BEAT";
    }
  }
  function practiceTap(e) {
    if (!window.XBassStage33 || !XBassStage33.hit) return;
    const h = XBassStage33.hit(e.clientX, e.clientY); if (!h) return;
    window.__xbassWantAudio = true;
    if (window.XBassSynth40) XBassSynth40.unlock();
    const S = window.XBassStrings37, off = S ? S.off() : 0, open = S ? S.midi() : [28, 33, 38, 43];
    const midi = (open[h.string] || 28) + h.fret;
    const lead = 0.045;
    const tech = state.pick48 ? "pick" : state.slap48 ? "slap" : "finger";
    if (window.XBassSynth40 && synthPref()) {
      const prevFret = synthLastFret[h.string];
      if (XBassSynth40.slide && prevFret != null && prevFret > 0 && h.fret > 0 && prevFret !== h.fret) {
        XBassSynth40.slide(midi - h.fret + prevFret, midi, { string: h.string, dur: 0.1, vel: 0.32 });
      }
      synthLastFret[h.string] = h.fret;
      XBassSynth40.pluck(midi, { string: h.string, when: lead, dur: 2.2, vel: 0.9, tech: tech });
    }
    try { if (XBassStage33.pluck) XBassStage33.pluck(h.string, h.fret, tech); } catch (err) {}
    showFretReadout(h.string, h.fret, midi);
    window.__xbassLastTap = { string: h.string, fret: h.fret, midi: midi, tech: tech, t: prac.t };
    const livePlay = mediaPlaying || freeRun || chartFallback;
    if (livePlay && !state.jam50) {
      if (studioMode !== "listen") judgeLiveTap(h.string, h.fret);
      if (studioMode === "coach") {
        const cur = noteAt(noteScore());
        if (cur && !cur.rest && (cur.string | 0) === (h.string | 0) && (cur.fret | 0) === (h.fret | 0)) coachHoldT = null;
      }
      return;
    }
    if (prac.t > prac.until + 0.5) prac.notes = [];
    prac.notes = prac.notes.filter((n) => n.t > prac.t - 2.5);
    prac.notes.push({ t: prac.t + lead, string: h.string - off, fret: h.fret, midi: midi, key: "p" + Math.round(prac.t * 1000) });
    prac.until = prac.t + 2.6;
  }
  function startJam() {
    state.jam50 = true;
    state.jamDrums = state.jamDrums && JAM_DRUMS.indexOf(state.jamDrums) >= 0 ? state.jamDrums : "ROCK";
    state.jamScale = state.jamScale && JAM_SCALES.indexOf(state.jamScale) >= 0 ? state.jamScale : "OFF";
    state.source = null;
    state.track = null;
    state.lyricQuery = null;
    state.words = [];
    prac.t = 0; prac.until = -1; prac.notes = [];
    drumPrevT = null;
    freeTime = 0;
    freeRun = true;
    setPlayingFlag(true);
    setPlayTitle("JAM / FREE PLAY");
    const jam = $("btn-jam"); if (jam) { jam.classList.add("on"); jam.setAttribute("aria-pressed", "true"); }
    try { if (window.XBassSynth40) XBassSynth40.unlock(); } catch (e) {}
    go("play");
    const playView = $("view-play"); if (playView) playView.classList.add("jam-mode");
    paintJamDrums();
    paintJamScale();
    paintLive({ rest: true }, 0, true);
    const pill = $("live-pill"); if (pill) pill.textContent = "JAM · tap any fret · " + state.jamDrums;
    const badge = $("note-badge"); if (badge) badge.textContent = "JAM · tap any fret";
  }
  function practiceFrame(dt) {
    prac.t += dt;
    const t = prac.t, cur = pracNoteAt(t + 0.035), ahead = pracNoteAt(t + 0.12);
    const shape = pracShape(cur), shapeAhead = ahead && ahead !== cur ? pracShape(ahead) : shape;
    if (cur && cur.fret > 0) vis.shape = shape;
    const note = cur ? { string: cur.string, fret: cur.fret, key: cur.key } : { string: 0, fret: 0, key: "rest", rest: true };
      XBassStage33.frame({ zoom: !!state.zoom47, pick: !!state.pick48, slap: !!state.slap48, t: t, dt: dt, note: note, rest: !cur, playing: t < prac.until, keepVib: true, shape: shape, shapeAhead: shapeAhead, notes: prac.notes, beat: 60 / (state.bpm || 96), jam: !!state.jam50, scale: state.jam50 ? (state.jamScale || "OFF") : "OFF" });
  }
  function chartLive(noteT) {
    if (freeRun || mediaPlaying || chartFallback || chartHold != null || clockOverride != null) return true;
    if (lastClockSeen >= 0 && noteT > lastClockSeen + 0.0008) clockMovedAt = performance.now();
    lastClockSeen = noteT;
    return performance.now() - clockMovedAt < 280;
  }
  function paintLive(note, noteT, live) {
    const el = $("now-live");
    if (!el) return;
    if (!live) {
      el.textContent = "READY · tap PLAY";
      const pill0 = $("live-pill");
      if (pill0) pill0.textContent = "READY · tap PLAY";
      const badge0 = $("note-badge");
      if (badge0) badge0.textContent = "READY · tap PLAY";
      return;
    }
    const names = window.XBassStrings37 ? XBassStrings37.names() : STR;
    const off = window.XBassStrings37 ? XBassStrings37.off() : 0;
    let finger = "—";
    if (note && !note.rest && (note.fret | 0) <= 0) finger = "open";
    else if (vis.shape && vis.shape.press >= 0) finger = String((vis.shape.press | 0) + 1);
    const openMidi = (window.XBassStrings37 ? XBassStrings37.midi() : [28, 33, 38, 43]);
    const midiNow = note && !note.rest ? ((openMidi[clamp((note.string | 0) + off, 0, openMidi.length - 1)] || 28) + (note.fret | 0)) : 0;
    const stringName = note && !note.rest ? (names[clamp((note.string | 0) + off, 0, names.length - 1)] || "E") : "";
    const pitch = note && !note.rest ? noteFretLabel(midiNow, note.fret | 0) : "REST";
    const pluckName = vis.pf === "middle" ? "M" : "I";
    const words = lyricSource(lyricScore());
    let lyric = "";
    for (let i = 0; i < words.length; i++) { if (words[i].t <= lyricScore() + 1e-4) lyric = words[i].label; else break; }
    const tech = state.pick48 ? "PICK" : (state.slap48 || (note && note.tech === "slap") ? "SLAP" : "FINGER");
    el.textContent = (live ? "LIVE " : "") + pitch + (stringName ? " · " + stringName : "") + " · finger " + finger + (note && !note.rest ? " · pluck " + pluckName : "") + " · " + tech + (lyric ? " · " + lyric : "");
    el.dataset.note = pitch;
    el.dataset.finger = finger;
    el.dataset.string = stringName;
    el.dataset.pluck = note && !note.rest ? pluckName : "";
    el.dataset.lyric = lyric;
    el.dataset.t = noteT.toFixed(3);
    const pill = $("live-pill");
    if (pill) {
      if (rhythm.coach && noteT < 8) pill.textContent = "TAP THE FRET ON THE BEAT";
      else pill.textContent = (lyric ? lyric + " • " : "") + pitch;
    }
    const badge = $("note-badge");
    if (badge) {
      if (!note || note.rest) badge.textContent = "REST";
      else badge.textContent = pitch;
    }
  }
  function tick(dt, now) {
    tickRewindReplay();
    holdLoop();
    if (!state.source && freeRun) freeTime += dt * (state.speed || 1);
    const noteT = noteScore();
    lastChartT = noteT;
    const note = noteAt(noteT);
    renderKaraoke(noteT, lyricScore());
    if (note.key !== vis.key) {
      vis.key = note.key;
      if (!note.rest) vis.pluckStart = now;
    }
    /* Derive the walking finger from the chart so a seek cannot leave the wrong finger on the string. */
    const pluckNow = pluckStateAt(noteT);
    vis.pf = pluckNow.pf;
    vis.lastPluck = pluckNow.lastPluck;
    vis.pluckString = note && !note.rest ? (note.string | 0) : vis.pluckString;
    const pressNote = note;
    const shape = planShape(pressNote, noteT);
    vis.shape = shape;
    let shapeAhead = shape;
    const slideNote = noteAt(noteT + 0.04);
    if (slideNote.key !== pressNote.key) {
      shapeAhead = planShape(slideNote, noteT + 0.04);
      vis.shape = shape;
    }
    if (shapeAhead === shape && !pressNote.rest && noteAt(noteT + 0.04).key === pressNote.key) {
      const far = noteAt(noteT + 0.08);
      if (far.key !== pressNote.key && !far.rest && Math.abs((far.fret | 0) - (pressNote.fret | 0)) >= 3) { shapeAhead = planShape(far, noteT + 0.08); vis.shape = shape; }
    }
    const live = chartLive(noteT);
    if (live && state.source && state.source.type === "yt" && ytPlayer && (!ytForcePlay.at || performance.now() - ytForcePlay.at > 900)) {
      ytForcePlay.at = performance.now();
      try {
        if (ytPlayer.unMute) ytPlayer.unMute();
        const p = window.XBassPrefs33;
        const v = p && p.songVol != null ? +p.songVol : 1;
        if (ytPlayer.setVolume && v > 0.001) ytPlayer.setVolume(Math.round(Math.max(0, Math.min(1, v)) * 100));
        const st = ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1;
        if (window.__xbassWantAudio && st !== 1 && ytPlayer.playVideo) ytPlayer.playVideo();
        maybeTakeYouTubeClock();
      } catch (e) {}
    }
    if (state.jam50) {
      drumTick(noteT, true);
      if (window.XBassStage33) practiceFrame(dt);
      const cur = pracNoteAt(prac.t);
      const jamNote = cur && prac.t < prac.until + 0.05 ? { string: cur.string, fret: cur.fret, key: cur.key } : { string: 0, fret: 0, key: "jam-rest", rest: true };
      paintLive(jamNote, prac.t, true);
      const pill = $("live-pill");
      if (pill) {
        const tap = window.__xbassLastTap;
        pill.textContent = tap ? ("JAM · " + noteFretLabel(tap.midi, tap.fret) + " · DRUMS " + (state.jamDrums || "ROCK")) : ("JAM · tap any fret · DRUMS " + (state.jamDrums || "ROCK"));
      }
      if (window.XBassSettings33) XBassSettings33.tick(noteT, true, 60 / (state.bpm || 96), 0);
      return;
    }
    synthTick(noteT, live);
    drumTick(noteT, live);
    if (studioMode === "coach" && live && note && !note.rest) {
      if (note.key !== coachArmedKey) {
        coachArmedKey = note.key;
        coachHoldT = noteT;
      }
    } else if (studioMode !== "coach") {
      coachHoldT = null;
      coachArmedKey = "";
    }
    paintFretGrid(note);
    if (live && !state.jam50 && studioMode === "play") judgeMisses(noteT);
    if (live && !state.jam50 && !seekHold && chartEndT() > 1 && noteT > chartEndT() + 1.6 && (rhythm.hits + rhythm.misses) > 0) showGrade();
    if (window.XBassStage33 && !live && prac.until > 0 && prac.t < prac.until + 1.2) { practiceFrame(dt); }
    else if (window.XBassStage33) {
      const all = soundedNotes();
      const win = [];
      for (let i = 0; i < all.length; i++) {
        const n = all[i];
        if (n.t < noteT - 2) continue;
        if (n.t > noteT + 3) break;
        win.push(n);
      }
      XBassStage33.frame({ zoom: zoomWanted(noteT), pick: !!state.pick48, slap: !!state.slap48, t: noteT, dt: dt, note: note, rest: !!note.rest, playing: live || !!state.jam50, keepVib: true, shape: shape, shapeAhead: shapeAhead, notes: win, beat: 60 / (state.bpm || 96), jam: !!state.jam50, scale: state.jam50 ? (state.jamScale || "OFF") : "OFF", pluckFinger: vis.pf || "index" });
    }
    paintLive(note, noteT, live);
    if (window.XBassSettings33) XBassSettings33.tick(noteT, live, 60 / (state.bpm || 96), firstBeatT());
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
    $("tune-name").textContent = (window.XBassStrings37 ? XBassStrings37.names() : STR)[i] || "";
    (state._pegs || []).forEach((p, n) => {
      const line = $("hss" + n);
      if (!line) return;
      const on = n === i;
      line.setAttribute("stroke", on ? "#e1061c" : "#c6ccd5");
      line.setAttribute("stroke-width", on ? 3.4 : 2.2 - n * 0.15);
      const peg = $("peg" + n);
      if (peg) peg.querySelector("circle").setAttribute("stroke", on ? "#e1061c" : "transparent");
    });
    placeHand();
  }
  /* 3.9 Tuner hand: the player's own realistic stage hand (skin tone, nails, rings, tattoos from Settings), rendered from
     the studio art and pinching the active key between its fingertips. Top-edge keys: it reaches down from above with
     the forearm fading out off the top; bottom-edge keys: it comes in from the right so the string buttons stay clear. */
  const TH39 = { key: "", url: "", w: 0, h: 0, tip: [0, 0], tries: 0 };
  /* 4.1 real pinch grip: a pre-baked hyper-real photo hand turns the key the way bassists actually do - the flat paddle
     pinched between the thumb pad and the side of the curled index finger (door-key grip), middle/ring/pinky curled
     beneath. Tinted to the player's skin tone, polish on the visible thumb nail, real-size against the key. */
  const PINCH = { src: "img/tune_pinch41.webp?v=4.1", pt: [287, 745], nail: [309, 698, 21, 31, -0.12], img: null, ok: false };
  const SKIN41 = [[1.06, 1.04, 1.04], [1, 1, 1], [0.9, 0.84, 0.8], [0.74, 0.64, 0.58], [0.55, 0.45, 0.4]];
  function buildTunerHand(force) {
    const hand = $("hs-hand");
    if (!hand) return false;
    const P = window.XBassPrefs33 || {};
    const key = handKey();
    if (!force && TH39.url && TH39.key === key && hand.firstChild) return true;
    if (!PINCH.img) { PINCH.img = new Image(); PINCH.img.onload = () => { PINCH.ok = true; if (buildTunerHand(true)) placeHand(); }; PINCH.img.src = PINCH.src; }
    if (!PINCH.ok) { hand.replaceChildren(); return false; }
    const im = PINCH.img, c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    const male = P.sex === "male", sk0 = SKIN41[Math.max(0, Math.min(4, P.skin == null ? 1 : P.skin | 0))];
    const sk = male ? [sk0[0] * 0.97, sk0[1] * 0.9, sk0[2] * 0.86] : sk0;
    try {
      if (sk[0] !== 1 || sk[1] !== 1 || sk[2] !== 1) {
        const D = x.getImageData(0, 0, c.width, c.height), d = D.data;
        for (let i = 0; i < d.length; i += 4) { d[i] = Math.min(255, d[i] * sk[0]); d[i + 1] = Math.min(255, d[i + 1] * sk[1]); d[i + 2] = Math.min(255, d[i + 2] * sk[2]); }
        x.putImageData(D, 0, 0);
      }
    } catch (e) {}
    const pol = !male && /^#[0-9a-f]{6}$/i.test(P.nail || "") ? P.nail : null;
    if (pol) {
      const n = PINCH.nail;
      x.save(); x.globalCompositeOperation = "source-atop"; x.translate(n[0], n[1]); x.rotate(n[4]);
      x.beginPath(); x.ellipse(0, 2, n[2], n[3], 0, 0, 7); x.clip();
      x.fillStyle = pol; x.globalAlpha = 0.94; x.fillRect(-40, -40, 80, 80);
      const g = x.createLinearGradient(-n[2], 0, n[2], 0); g.addColorStop(0, "rgba(0,0,0,.35)"); g.addColorStop(0.35, "rgba(255,255,255,.0)"); g.addColorStop(0.5, "rgba(255,255,255,.45)"); g.addColorStop(0.62, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,.4)");
      x.globalAlpha = P.finish === "matte" ? 0.4 : 1; x.fillStyle = g; x.fillRect(-40, -40, 80, 80);
      x.restore();
    }
    TH39.key = key; TH39.url = c.toDataURL("image/png"); TH39.w = c.width; TH39.h = c.height; TH39.tip = PINCH.pt.slice();
    hand.replaceChildren();
    // real-size: the photo's key paddle is ~100 px wide, the painted key is 33 svg units -> ~0.36 svg units per px
    const sc = 0.36, w = TH39.w * sc, h = TH39.h * sc, ox = -TH39.tip[0] * sc, oy = -TH39.tip[1] * sc;
    // 4.2: the photo is a right hand - mirrored about the pinch point it is the fretting LEFT hand of a right-handed
    // player (thumb on the far side of the key, index curled on the near side); lefty players get the photo's right hand
    // 4.3: lefty mode mirrors the whole headstock drawing (#head-svg.lefty) like a real left-handed bass, so the same
    // mirrored left-hand photo shows up as the lefty player's RIGHT hand on a mirrored head
    const flip = svg("g", { id: "hs-hand-flip", transform: "scale(-1,1)" });
    flip.appendChild(svg("ellipse", { cx: 10, cy: -40, rx: 52, ry: 90, fill: "rgba(0,0,0,.34)", filter: "url(#th39blur)" }));
    const ie = svg("image", { x: ox, y: oy, width: w, height: h, preserveAspectRatio: "none", filter: "url(#th39shadow)" });
    ie.setAttribute("href", TH39.url);
    flip.appendChild(ie);
    hand.appendChild(flip);
    return true;
  }
  function handKey() { const P = window.XBassPrefs33 || {}; return JSON.stringify([P.skin, P.nail, P.nailFin, P.rings, P.bracelet, P.tats, P.tat, P.male, P.sex, P.hand === "left"]); }
  /* 4.2 live twist demo on the active key: a vector butterfly / cloverleaf drawn over the painted key that really turns
     about its shaft (foreshortened, the reflection band sliding across), a 3D direction ring wrapped around the wings
     (green = tighten / pitch up, amber = loosen / pitch down) and the pinch hand rocking with each twist stroke, then
     re-gripping - the way a bassist actually turns a key. */
  const TW = { raf: 0, phi: 0, last: 0, peg: null };
  window.XBassTW43 = TW;   // 4.3: read-only hook for the twist-direction checks
  function keyPathD(kind, w, h) {
    const P = (x, y) => (+x).toFixed(2) + "," + (-y).toFixed(2);   // outward = -y
    if (kind === "fly") return "M" + P(-3, -h * 0.55) + " C" + P(-w * 0.3, -h * 0.5) + " " + P(-w * 0.56, -h * 0.1) + " " + P(-w * 0.5, h * 0.24) +
      " C" + P(-w * 0.44, h * 0.52) + " " + P(-w * 0.14, h * 0.56) + " " + P(0, h * 0.44) + " C" + P(w * 0.14, h * 0.56) + " " + P(w * 0.44, h * 0.52) + " " + P(w * 0.5, h * 0.24) +
      " C" + P(w * 0.56, -h * 0.1) + " " + P(w * 0.3, -h * 0.5) + " " + P(3, -h * 0.55) + " Z";
    return "M" + P(-3.2, -h * 0.55) + " C" + P(-w * 0.18, -h * 0.62) + " " + P(-w * 0.52, -h * 0.66) + " " + P(-w * 0.5, -h * 0.18) +
      " C" + P(-w * 0.62, -h * 0.02) + " " + P(-w * 0.62, h * 0.36) + " " + P(-w * 0.4, h * 0.46) + " C" + P(-w * 0.2, h * 0.58) + " " + P(-w * 0.06, h * 0.5) + " " + P(0, h * 0.4) +
      " C" + P(w * 0.06, h * 0.5) + " " + P(w * 0.2, h * 0.58) + " " + P(w * 0.4, h * 0.46) + " C" + P(w * 0.62, h * 0.36) + " " + P(w * 0.62, -h * 0.02) + " " + P(w * 0.5, -h * 0.18) +
      " C" + P(w * 0.52, -h * 0.66) + " " + P(w * 0.18, -h * 0.62) + " " + P(3.2, -h * 0.55) + " Z";
  }
  function buildLiveKey() {
    ["hs-live", "hs-live2"].forEach((id) => { const o = $(id); if (o) o.remove(); });
    const p = (state._pegs || [])[state.stringSel]; TW.peg = p || null;
    if (!p) return;
    const P = window.XBassPrefs33 || {}, m = P.maker || P.hs || "fender";
    const kind = m === "ibanez" || m === "rick" ? "fly" : "clover", black = m === "ibanez";
    const svgEl = $("head-svg"), defs = svgEl.querySelector("defs");
    if (!$("kmet42")) {
      const lg = svg("linearGradient", { id: "kmet42", x1: "0", y1: "0", x2: "1", y2: "0" });
      [["0", "#59606a"], ["0.3", "#d9dee5"], ["0.46", "#ffffff"], ["0.54", "#aab1bb"], ["0.8", "#e8ecf1"], ["1", "#4a5058"]].forEach((q) => lg.appendChild(svg("stop", { id: "kms" + q[0].replace(".", ""), offset: q[0], "stop-color": q[1] })));
      defs.appendChild(lg);
      const mk = svg("marker", { id: "ah42", markerWidth: "13", markerHeight: "13", refX: "4", refY: "6.5", orient: "auto", markerUnits: "userSpaceOnUse" });
      mk.appendChild(svg("path", { id: "ah42p", d: "M0 0 L12 6.5 L0 13 L3 6.5 Z", fill: "#39d353", stroke: "rgba(0,0,0,.7)", "stroke-width": 1 })); defs.appendChild(mk);
    }
    const stops = black ? ["#26292f", "#5a5f68", "#9aa0aa", "#3a3e45", "#6d727b", "#101215"] : ["#59606a", "#d9dee5", "#ffffff", "#aab1bb", "#e8ecf1", "#4a5058"];
    $("kmet42").querySelectorAll("stop").forEach((st, i) => st.setAttribute("stop-color", stops[i]));
    const g = svg("g", { id: "hs-live", transform: "translate(" + p.x.toFixed(1) + "," + p.y.toFixed(1) + ")" + (p.side > 0 ? " scale(1,-1)" : "") });
    const w = 33, h = 29, cy = -1;
    // hide the painted key under the live one (tuner backdrop is pure black)
    g.appendChild(svg("ellipse", { cx: 0, cy: cy - 1, rx: 22, ry: 19, fill: "#000" }));
    // back half of the direction ring (behind the key)
    g.appendChild(svg("path", { id: "tw-back", d: "", fill: "none", stroke: "#39d353", "stroke-width": 2.4, opacity: 0.5, "stroke-dasharray": "5 4" }));
    // the shaft collar the key turns on
    g.appendChild(svg("rect", { x: -4.5, y: h * 0.48, width: 9, height: 7, rx: 2, fill: "url(#kmet42)" }));
    const spin = svg("g", { id: "tw-spin" });
    spin.appendChild(svg("ellipse", { cx: 3, cy: cy + 4, rx: w * 0.5, ry: h * 0.46, fill: "rgba(0,0,0,.45)", filter: "url(#th39blur)" }));
    spin.appendChild(svg("path", { id: "tw-edge", d: keyPathD(kind, w, h), fill: black ? "#08090b" : "#4d535b", transform: "translate(1.6,0)" }));
    spin.appendChild(svg("path", { id: "tw-face", d: keyPathD(kind, w, h), fill: "url(#kmet42)", stroke: "rgba(0,0,0,.6)", "stroke-width": 0.9 }));
    spin.appendChild(svg("path", { d: keyPathD(kind, w - 5, h - 5), fill: "none", stroke: "rgba(255,255,255,.35)", "stroke-width": 1.4, transform: "translate(-0.6,-0.6)" }));
    g.appendChild(spin);
    svgEl.insertBefore(g, $("hs-hand"));
    // front half of the ring + arrow head and the label ride IN FRONT of the pinching hand, so the direction always reads
    const g2 = svg("g", { id: "hs-live2", transform: g.getAttribute("transform") });
    g2.appendChild(svg("path", { id: "tw-front-sh", d: "", fill: "none", stroke: "rgba(0,0,0,.75)", "stroke-width": 6.4, "stroke-linecap": "round" }));
    g2.appendChild(svg("path", { id: "tw-front", d: "", fill: "none", stroke: "#39d353", "stroke-width": 3.4, "stroke-linecap": "round", "marker-end": "url(#ah42)", "stroke-dasharray": "10 5" }));
    const lefty = (window.XBassPrefs33 || {}).hand === "left";
    const lab = svg("g", { id: "tw-lab", transform: (p.side > 0 ? "scale(1,-1) translate(-80,-36)" : "translate(-80,-32)") + (lefty ? " scale(-1,1)" : "") });
    lab.appendChild(svg("rect", { id: "tw-lab-bg", x: -58, y: -12, width: 116, height: 22, rx: 11, fill: "rgba(8,12,18,.9)", stroke: "#39d353", "stroke-width": 1.6 }));
    const tx = svg("text", { id: "tw-lab-t", x: 0, y: 4, fill: "#fff", "font-size": 11.5, "font-weight": 800, "text-anchor": "middle", "letter-spacing": "0.6" });
    lab.appendChild(tx); g2.appendChild(lab);
    svgEl.insertBefore(g2, $("hs-arrow"));
  }
  function twistLoop(ts) {
    if (!tunerOn || !$("hs-live")) { TW.raf = 0; return; }
    TW.raf = requestAnimationFrame(twistLoop);
    const dt = TW.last ? Math.min(0.05, (ts - TW.last) / 1000) : 0.016; TW.last = ts;
    const dir = tuneDir > 0 ? -1 : 1;                         // flat / unknown: tighten; sharp: loosen
    TW.dir = dir;
    const cyc = (ts / 1000) % 1.25, stroke = cyc < 0.8;       // 0.8 s twist stroke, 0.45 s re-grip
    const sk = stroke ? Math.sin(Math.PI * cyc / 0.8) : 0;
    TW.phi += dir * (stroke ? 1.6 * sk * sk : 0) * dt * 2.2;
    const c = Math.cos(TW.phi), sn = Math.sin(TW.phi), sx = Math.max(0.1, Math.abs(c));
    const spin = $("tw-spin"); if (spin) spin.setAttribute("transform", "matrix(" + sx.toFixed(3) + "," + (0.07 * sn).toFixed(3) + ",0,1,0,0)");
    // 4.3 physics fix: the rim (edge thickness) shows on the wing swinging TOWARD the viewer. phi > 0 turns the key so its
    // near side runs left -> right (same as the ring's front arc) = counter-clockwise seen from the button end on a top-edge
    // key; the group's scale(1,-1) mirror makes the same motion clockwise from the button end on a bottom-edge key.
    const edge = $("tw-edge"); if (edge) edge.setAttribute("transform", "translate(" + (-1.6 * Math.sign(sn || 1) / sx).toFixed(2) + ",0)");
    const band = 0.46 + 0.32 * sn;                            // reflection slides across the wings as the key turns
    const st = $("kmet42"); if (st) { const s = st.querySelectorAll("stop"); s[1].setAttribute("offset", Math.max(0.05, band - 0.16).toFixed(2)); s[2].setAttribute("offset", band.toFixed(2)); s[3].setAttribute("offset", Math.min(0.95, band + 0.08).toFixed(2)); }
    const col = dir > 0 ? "#39d353" : "#ffb020";
    const RX = 38, RY = 12.5, front = dir > 0 ? "M-" + RX + ",-1 A" + RX + " " + RY + " 0 0 0 " + (RX - 3) + ",3" : "M" + RX + ",-1 A" + RX + " " + RY + " 0 0 1 -" + (RX - 3) + ",3",
      backD = dir > 0 ? "M" + RX + ",-1 A" + RX + " " + RY + " 0 0 0 -" + RX + ",-1" : "M-" + RX + ",-1 A" + RX + " " + RY + " 0 0 1 " + RX + ",-1";
    [["tw-front", front], ["tw-front-sh", front], ["tw-back", backD]].forEach((q) => { const e = $(q[0]); if (e) { if (q[0] !== "tw-front-sh") e.setAttribute("stroke", col); e.setAttribute("stroke-dashoffset", (-(ts / 1000) * 26 * dir).toFixed(1)); e.setAttribute("d", q[1]); } });
    const ah = $("ah42p"); if (ah) ah.setAttribute("fill", col);
    const lb = $("tw-lab-bg"); if (lb) lb.setAttribute("stroke", col);
    // 4.3 rotation glyph as seen from the key's button end: top-edge keys tighten counter-clockwise, bottom-edge keys
    // clockwise (real 4-in-line / 2+2 / 3+1 worm gears, strings wound on the inside of the post); a lefty head mirrors both
    const pg = TW.peg || {}, lfy = (window.XBassPrefs33 || {}).hand === "left";
    const ccw = ((pg.side > 0) !== (dir > 0)) !== lfy;
    TW.rot = ccw ? "ccw" : "cw";
    const lt = $("tw-lab-t"); if (lt) lt.textContent = (dir > 0 ? t("tuneUp") + " ↑" : t("tuneDown") + " ↓") + (ccw ? "  ↺" : "  ↻");
    // the pinch hand rocks with the stroke and lifts a hair to re-grip
    const b = TH39.base; if (b) {
      const rr = dir * 9 * (stroke ? Math.sin(0.5 * Math.PI * Math.min(1, cyc / 0.8)) : 1 - (cyc - 0.8) / 0.45);
      const lift = stroke ? 0 : Math.sin(Math.PI * (cyc - 0.8) / 0.45) * 2.5;
      // 4.3: the pinching fingertips also travel with the key's near side (left -> right while tightening)
      const slide = dir * 3.2 * (stroke ? Math.sin(Math.PI * Math.min(1, cyc / 0.8) - Math.PI / 2) : 1 - 2 * (cyc - 0.8) / 0.45);
      $("hs-hand").setAttribute("transform", "translate(" + (b.x + slide).toFixed(2) + "," + (b.y - b.fl * lift) + ") rotate(" + (b.rot + rr) + ")");
    }
  }
  function placeHand() {
    const p = (state._pegs || [])[state.stringSel];
    if (!p) return;
    const fl = p.side > 0 ? -1 : 1;   // keys on the bottom edge of the headstock
    if (!$("hs-hand").firstChild || TH39.key !== handKey()) buildTunerHand(true);
    // top keys: fingertips pinch the key from above, forearm leaning toward the headstock tip;
    // bottom keys: the hand comes in from the right, fingers pointing at the key (never over the string buttons)
    const rot = fl > 0 ? -14 : 78;
    TH39.base = { x: p.x + (fl > 0 ? 1 : 3), y: p.y + (fl > 0 ? 3 : 0), rot: rot, fl: fl };
    $("hs-hand").setAttribute("transform", "translate(" + TH39.base.x + "," + TH39.base.y + ") rotate(" + rot + ")");
    buildLiveKey();
    if (!TW.raf && tunerOn) { TW.last = 0; TW.raf = requestAnimationFrame(twistLoop); }
    $("hs-hand").setAttribute("visibility", "visible");
    document.querySelectorAll("#hs-pegs g").forEach((g) => g.classList.toggle("hot", g.id === "peg" + state.stringSel));
    $("hs-arrow").setAttribute("visibility", "hidden");   // 4.2: replaced by the live twist ring on the key itself
    $("hs-arrow").setAttribute("transform", "translate(" + (p.x + 24) + "," + (fl > 0 ? p.y - 70 : p.y + 16) + ") scale(" + (tuneDir > 0 ? -1 : 1) + ",1)");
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

  function paintCount() {
    const n = window.XBassStrings37 ? XBassStrings37.n() : 4;
    const au = window.XBassStrings37 ? XBassStrings37.auto() : false;
    document.querySelectorAll("#tuner-count [data-sc]").forEach((b) => b.classList.toggle("on", b.dataset.sc === "auto" ? au : +b.dataset.sc === n));
    const tag = $("tuner-auto"); if (tag) tag.textContent = au ? n + " (Auto)" : "STRINGS";
  }
  function tunerEnter() {
    tunerOn = true;
    buildHead();   // 3.8: rebuild every visit - maker, string count and headstock colour may have changed
    const hsv = $("head-svg"); if (hsv) hsv.classList.toggle("lefty", (window.XBassPrefs33 || {}).hand === "left");
    paintCount();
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
        try { if (window.XBassAudioUnlock && XBassAudioUnlock.session) XBassAudioUnlock.session(); else if ("audioSession" in navigator) navigator.audioSession.type = "playback"; } catch (e) {}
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
    const targetHz = (window.XBassStrings37 ? XBassStrings37.pitch() : PITCH)[state.stringSel] || PITCH[1];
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
    document.querySelectorAll("#tune-leds button").forEach((b, i) => {
      const on = i === state.stringSel;
      b.classList.toggle("on", on);
      b.classList.toggle("hot", on && cents != null);
      b.classList.toggle("in", on && cents != null && tuneDir === 0);
    });
    const meter = $("tune-meter");
    if (meter) {
      const leds = meter.querySelectorAll("i");
      const n = leds.length;
      const mid = (n - 1) / 2;
      const pos = cents == null ? -1 : mid + (clamp(cents, -50, 50) / 50) * mid;
      leds.forEach((led, i) => {
        const dist = pos < 0 ? 99 : Math.abs(i - pos);
        led.classList.toggle("on", dist < 0.85);
        led.classList.toggle("in", cents != null && Math.abs(cents) <= 7 && Math.abs(i - mid) < 1.2);
      });
    }
    if (freq && freq >= 28 && freq <= 220) {
      const midi = Math.round(69 + 12 * Math.log2(freq / 440));
      $("tune-name").textContent = pitchOctave(midi);
    }
    placeHand();
  }
  function playTuneRef(i) {
    try {
      if (window.XBassSynth40) {
        XBassSynth40.unlock();
        const midi = (window.XBassStrings37 ? XBassStrings37.midi() : [28, 33, 38, 43])[i] || 33;
        XBassSynth40.pluck(midi, { string: i, dur: 2.4, vel: 0.95, tech: "finger" });
      }
    } catch (e) {}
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
    reloadFocus47: function () { loadFocus(); },
    home: function () { home(); },
    player: function () { return state.current || ""; },
    selectPlayer: function (name) { state.current = name || ""; loadPlayer(state.current); persist(); },
    setStrings: function (n) { setStringCount(n); }, refreshStrings: function () { refreshStrings(); },
    setVolume: function (v) {
      v = clamp(+v || 0, 0, 1);
      try { if (ytPlayer && ytPlayer.setVolume) ytPlayer.setVolume(Math.round(v * 100)); } catch (e) {}
      if (mediaEl) { try { mediaEl.volume = v; } catch (e) {} }
    },
    playing: function () { return chartFallback || (state.source ? mediaPlaying : freeRun); },
    rhythm: function () { return window.__xbassRhythm || null; },
    rerender: function () { const el = $("note-strip"); if (el) el.dataset.key = ""; },
    setTrack: function (notes, orig) {
      vis.shape = null; vis.left = null; vis.rh = null; vis.key = ""; vis.rY = null; vis.pf = "index"; vis.lastPluck = null;
      if (!notes) { state.track = null; state.staffFrame = null; return; }
      // 3.5: keep technique hints (tech / accent / staccato / duration / chord size) for the stage's auto-detector
      state.track = notes.map((n) => ({ t: +n.t || 0, string: n.string | 0, fret: n.fret | 0, rest: !!n.rest, tech: n.tech, accent: n.accent, stac: n.stac, d: n.d, poly: n.poly })).sort((a, b) => a.t - b.t);
      state.staffFrame = frameOf(state.track);
      // 3.8: Auto string count from the song's original bass (metadata, else measured from the note range)
      if (window.XBassStrings37 && XBassStrings37.setSong) {
        const before = XBassStrings37.n();
        XBassStrings37.setSong(orig || XBassStrings37.detect(notes));
        if (XBassStrings37.n() !== before) refreshStrings();
      }
    },
    clearTrack: function () {
      vis.shape = null; vis.left = null; vis.rh = null; vis.key = ""; vis.rY = null;
      state.track = null; state.staffFrame = null;
    },
    getTrack: function () { return state.track; },
    setClock: function (t) { clockOverride = t == null || t === "" ? null : +t; },
    practice: function () { return { t: prac.t, until: prac.until, notes: prac.notes.slice() }; },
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
    mediaTime: function () { return mediaTime(); },
    clock: function () { return window.__xbassClock || null; },
    seekTo: function (t) { seekTo(+t || 0, false); },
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
    },
    togglePick: function () { togglePick(); },
    toggleFinger: function () { setPlayMode("finger"); },
    toggleSlap: function () { toggleSlap(); },
    toggleZoom: function () { toggleZoom(); },
    toggleSlow: function () { toggleSlow(); },
    toggles: function () { return { pick: !!state.pick48, slap: !!state.slap48, finger: !state.pick48 && !state.slap48, zoom: !!state.zoom47, slow: !!state.slow47 }; },
    live: function () {
      const note = noteAt(noteScore());
      return {
        t: noteScore(),
        playing: chartLive(noteScore()),
        note: note,
        finger: vis.shape && vis.shape.press >= 0 ? (vis.shape.press | 0) + 1 : ((note && !note.rest && (note.fret | 0) <= 0) ? 0 : -1),
        shape: vis.shape,
        lyric: ($("now-live") && $("now-live").dataset.lyric) || "",
        pick: !!state.pick48,
        slap: !!state.slap48,
        firstBassNoteSec: state.firstBassNoteSec || firstNoteTime()
      };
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
      if (/music video|official video|\blive\b|lyric video|visuali[sz]er|remix|cover|karaoke|reaction|teaser|trailer/.test(tl) && tl.indexOf("official audio") < 0) sc -= 45;   // 4.6: avoid cinematic intros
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
    if (!key) { saveVideoSync(); return; }
    const m = syncMap();
    m[key] = XBassScore.packSync(state);
    try { localStorage.setItem("xbass.sync", JSON.stringify(m)); } catch (e) {}
    saveVideoSync();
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
  /* 3.7 Beat-Lock: a tap snaps the NEAREST note (not only the first) onto this instant, and the lyrics move by the
     same delta, so notes, TAB, fingers, plucked string and the lyric word stay on one shared beat. */
  function nearestOnset(list, t, win) {
    let best = null, bd = win;
    for (let i = 0; i < list.length; i++) { const d = Math.abs(list[i] - t); if (d < bd) { bd = d; best = list[i]; } }
    return best;
  }
  function tapSyncBeat() {
    const now = mediaTime() - latency();
    const wall = performance.now();
    const taps = tapSyncBeat.taps || (tapSyncBeat.taps = []);
    taps.push(wall);
    if (taps.length > 6) taps.shift();
    if (taps.length >= 2) {
      let sum = 0;
      for (let i = 1; i < taps.length; i++) sum += (taps[i] - taps[i - 1]) / 1000;
      const avg = sum / (taps.length - 1);
      if (avg > 0.28 && avg < 1.4) setBpm(clamp(Math.round(60 / avg), 40, 220));
    }
    const ons = (state.track || []).filter((n) => n && !n.rest).map((n) => n.t);
    const cur = XBassScore.scoreTime(now, state.noteOffset);
    let near = nearestOnset(ons, cur, 0.75);
    if (near == null) {
      const beat = 60 / (state.bpm || 96);
      const origin = firstNoteTime();
      near = origin + Math.round((cur - origin) / beat) * beat;
    }
    state.noteOffset = +(now - near).toFixed(3);
    state.lyricOffset = state.noteOffset;
    state.noteSynced = true;
    state.lyricSynced = true;
    saveSongSync();
    flashSync($("btn-sync-notes"));
    flashSync($("btn-sync-lyrics"));
  }
  function syncNotes() { tapSyncBeat(); }
  function syncLyrics() { tapSyncBeat(); }
  function eighth() { return 60 / (state.bpm || 96) / 2; }
  function grooveFrame() {
    if (!grooveFrame.frame) grooveFrame.frame = frameOf(grooveNotes(0, GN - 1, 0.25));
    return grooveFrame.frame;
  }
  function soundedNotes() {
    if (state.jam50) return (prac.notes || []).filter((n) => n && !n.rest);
    if (state.track && state.track.length) return state.track.filter((n) => n && !n.rest);
    const time = lastChartT;
    const e = eighth();
    const k0 = Math.floor(time / e) - 3;
    return grooveNotes(k0, k0 + 18, e);
  }
  const DEMO_LYRIC = ["one", "and", "two", "and"];
  function lyricSource(score) {
    if (state.jam50) return [];
    if (state.words && state.words.length) return state.words;
    if (state.track && state.track.length) {
      const song = LIBRARY.find((s) => state.lyricQuery && s.title === state.lyricQuery.title);
      return song && song.lyrics ? song.lyrics : [];
    }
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
    const h = Math.max(20, el.clientHeight || 28);
    let root = el.querySelector("svg");
    if (!root) { root = svg("svg", { class: "staff-svg" }); el.appendChild(root); }
    root.setAttribute("viewBox", "0 0 " + w + " " + h);
    root.setAttribute("preserveAspectRatio", "none");
    while (root.firstChild) root.removeChild(root.firstChild);
    const P = window.XBassPrefs33 || {};
    const mode = P.notation || "std";
    const INK = "#eef2f8", LINE = "rgba(226,234,246,.94)", NOW = "#ff3448";
    const beat = 60 / (state.bpm || 96);
    const t0 = score - (PLAYHEAD + 28) / PPS;
    const t1 = score + (w - PLAYHEAD) / PPS + 0.45;
    const origin = state.track && state.track.length ? state.track[0].t : 0;
    const xOf = (t) => PLAYHEAD + (t - score) * PPS;
    if (mode === "tab") {
      // 3.7: 4 / 5 / 6-string TAB (high string on top); E-A-D-G tabs sit on the real E-A-D-G lines
      const SN = window.XBassStrings37 ? XBassStrings37.names() : ["E", "A", "D", "G"], NSx = SN.length, OFFx = NSx > 4 ? 1 : 0;
      const top = 12, bot = h - 12, gap = (bot - top) / (NSx - 1);
      for (let i = 0; i < NSx; i++) root.appendChild(svg("line", { x1: 6, y1: (top + i * gap).toFixed(1), x2: w, y2: (top + i * gap).toFixed(1), stroke: LINE, "stroke-width": 1.2 }));
      SN.slice().reverse().forEach((L, i) => { const tx = svg("text", { x: 10, y: (top + i * gap + 4).toFixed(1), fill: "#8ea0bd", "font-size": NSx > 4 ? 9 : 11, "font-weight": 800 }); tx.textContent = L; root.appendChild(tx); });
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (n.t < t0 || n.t > t1) continue;
        const x = xOf(n.t), y = top + (NSx - 1 - (n.string + OFFx)) * gap;
        root.appendChild(svg("rect", { x: (x - 8).toFixed(1), y: (y - 8).toFixed(1), width: 16, height: 16, rx: 4, fill: "#0d1322" }));
        const tx = svg("text", { x: x.toFixed(1), y: (y + 5).toFixed(1), "text-anchor": "middle", fill: i === curIdx ? NOW : INK, "font-size": 16, "font-weight": 800 });
        tx.textContent = String(n.fret); root.appendChild(tx);
      }
      root.appendChild(svg("rect", { class: "hit-zone", x: PLAYHEAD - 10, y: 1, width: 20, height: h - 2, fill: "rgba(225,6,28,.16)" }));
      root.appendChild(svg("line", { class: "playhead", x1: PLAYHEAD, y1: 1, x2: PLAYHEAD, y2: h - 1, stroke: NOW, "stroke-width": 2.4 }));
      return;
    }
    const rawFrame = state.staffFrame || grooveFrame();
    const shortRail = h < 34;
    const frame = shortRail ? { lo: -4, hi: 12, shift: rawFrame.shift || 0 } : rawFrame;
    const top = shortRail ? 10 : (mode === "both" ? 10 : 12);
    const bottom = shortRail ? h - 6 : (mode === "both" ? h - 22 : h - 12);
    const yFor = (pos) => XBassScore.yOnStaff(pos, frame, top, bottom);
    const step = Math.max(2.2, yFor(0) - yFor(1));
    const sp = shortRail ? 3.4 : step * 2;
    XBassScore.LINES.forEach((line) => {
      const y = yFor(line);
      root.appendChild(svg("line", { class: "staff-line", "data-line": String(line), x1: 2, y1: y.toFixed(2), x2: w - 2, y2: y.toFixed(2), stroke: LINE, "stroke-width": shortRail ? 1.6 : 2.2 }));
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
    const stemLen = shortRail ? 4.2 : sp * 3.4;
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
    root.appendChild(svg("rect", { class: "hit-zone", x: PLAYHEAD - 10, y: 1, width: 20, height: h - 2, fill: "rgba(225,6,28,.16)" }));
    root.appendChild(svg("line", { class: "playhead", x1: PLAYHEAD, y1: 1, x2: PLAYHEAD, y2: h - 1, stroke: NOW, "stroke-width": 2.4 }));
    root.appendChild(svg("path", { d: "M" + (PLAYHEAD - 5) + ",0 L" + (PLAYHEAD + 5) + ",0 L" + PLAYHEAD + ",7 Z", fill: NOW }));
  }
  function renderLyricStrip(score) {
    const el = $("lyric-strip");
    if (!el) return;
    const words = lyricSource(score);
    if (!words.length) {
      if (el.dataset.win !== "ph" || !el.querySelector(".lyric-ph")) {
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
    let lastRight = -1e9;
    let shown = 0;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const x = PLAYHEAD + (w.t - score) * PPS;
      if (x < -20 || x > width + 8) continue;
      shown++;
      // 3.7: centred words must fit between BOTH neighbours (no "whoclaims" collisions)
      const next = words[i + 1] ? (words[i + 1].t - w.t) * PPS : 80;
      const prev = i > 0 ? (w.t - words[i - 1].t) * PPS : 80;
      const room = Math.min(next, prev);
      let size = 15;
      let tw = measureWord(w.label, size);
      while (size > 10 && tw > room - 6) {
        size -= 1;
        tw = measureWord(w.label, size);
      }
      let left = x - tw / 2;
      if (left < lastRight + 5) left = lastRight + 5;   // last resort: nudge right a hair rather than overlap
      lastRight = left + tw;
      const s = document.createElement("span");
      s.className = "lyric-word" + (i === cur ? " now" : "");
      s.textContent = w.label;
      s.style.left = left.toFixed(1) + "px";
      s.style.fontSize = size + "px";
      el.appendChild(s);
    }
    if (!shown) {
      const current = cur >= 0 ? words[cur] : words[0];
      const s = document.createElement("span");
      s.className = "lyric-word" + (cur >= 0 ? " now" : "");
      s.textContent = current ? current.label : "";
      s.style.left = Math.max(8, PLAYHEAD - 8).toFixed(1) + "px";
      if (s.textContent) el.appendChild(s);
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
    paintLyricNow(lyricT);
  }
  function paintLyricNow(score) {
    const el = $("lyric-now");
    if (!el) return;
    const words = lyricSource(score);
    if (!words.length) {
      el.textContent = state.lyricQuery ? "Listening for synced lyrics…" : "Lyrics sync with the bass line";
      const nextEl = $("lyric-next");
      if (nextEl) nextEl.textContent = "";
      return;
    }
    let cur = -1;
    for (let i = 0; i < words.length; i++) {
      if (words[i].t <= score + 1e-4) cur = i;
      else break;
    }
    if (cur < 0) {
      el.textContent = "· · ·";
      el.dataset.line = "";
      const nextEl0 = $("lyric-next");
      if (nextEl0) nextEl0.textContent = words[0] ? words[0].label : "";
      return;
    }
    const idx = cur;
    const line = words[idx].line;
    const text = line == null
      ? words[idx].label
      : words.filter((w) => w.line === line).map((w) => w.label).join(" ");
    el.textContent = text;
    el.dataset.line = text;
    const pill = $("live-pill");
    if (pill && text && (mediaPlaying || freeRun || chartFallback || clockOverride != null)) {
      const badge = $("note-badge");
      const noteBit = badge && badge.textContent && badge.textContent.indexOf("READY") < 0 ? badge.textContent : "";
      pill.textContent = text + (noteBit ? " • " + noteBit : "");
    }
    const nextEl = $("lyric-next");
    if (nextEl) {
      const nextLine = line == null ? null : line + 1;
      const nextText = nextLine == null ? "" : words.filter((w) => w.line === nextLine).map((w) => w.label).join(" ");
      nextEl.textContent = nextText;
    }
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
    if (!artist || !title) return;   // 4.9.5: fetch lyrics immediately; duration only refines the edit match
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
      if (!best || token !== loadLyrics.token) return;   // keep built-in timed cues when the live lyric fetch misses
      const introGap = duration ? duration - (+best.duration || 0) : 0;   // 4.6: video longer than the studio cut = intro before the music
      const introOk = introGap > 3 && introGap <= 12;
      if (duration && bestD > 6 && !introOk) { if (lyric) lyric.dataset.win = ""; return; }   // keep built-in cues rather than drifting live lyrics
      state.words = parseLrc(best.syncedLyrics);
      if (state.lyricAnchor != null && state.words.length) {
        state.lyricOffset = XBassScore.syncOffset(state.lyricAnchor, state.words[0].t);
        state.lyricAnchor = null;
        saveSongSync();
      }
      /* 4.6 auto intro offset: no saved offset for this video yet -> shift lyrics and notes by the duration gap */
      let saved = false;
      try { saved = !!(state.source && vsyncMap()[state.source.id]); } catch (e) {}
      if (introOk && !saved && !state.lyricSynced && !state.noteSynced && state.words.length) {
        state.lyricOffset = +introGap.toFixed(3);
        state.noteOffset = +introGap.toFixed(3);
      }
      if (state.noteSynced && state.firstBassNoteSec != null) {
        /* Keep library charts locked to YouTube currentTime from firstBassNoteSec. */
        if (!saved) state.noteOffset = 0;
      }
      if (lyric) lyric.dataset.win = "";
    } catch (e) {}
  }
  loadLyrics.token = 0;
  function maybeLyrics() {
    const q = state.lyricQuery;
    if (!q) return;
    let dur = 0;
    try { if (ytPlayer && ytPlayer.getDuration) dur = ytPlayer.getDuration() || 0; } catch (e) {}
    if (dur < 1 && !chartFallback && ytPlayer) return;
    const key = (state.source && state.source.id) + ":" + Math.round(dur) + ":" + (chartFallback ? "fb" : "yt");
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
    if (!state.loopLock) return;
    if (!(mediaPlaying || chartFallback || freeRun)) return;
    if (!state.source && !chartFallback && !freeRun) return;
    const bounds = loopBounds();
    const start = Math.max(0, bounds.a + (state.noteOffset || 0));
    const end = Math.max(start + 0.35, bounds.b + (state.noteOffset || 0));
    const mt = mediaTime();
    if (mt >= end - 0.04 || mt < start - 0.15) {
      if (!seekHold || Math.abs(seekHold.t - start) > 0.25) seekTo(start, false);
    }
  }
  /* 4.9.6: portrait is an upright layout (no 90° rotate), so strip scrub stays on clientX. */
  function isPortrait() { return false; }
  function axisPos(e) { return e.clientX; }
  function timeFromEv(e) {
    const strip = $("note-strip");
    if (!strip) return noteScore();
    const rect = strip.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    return noteScore() + (lx - PLAYHEAD) / PPS;
  }
  /* 4.7 yellow focus range (zoom / slow-mo learning window), kept per song */
  function focusKey() { return state.songKey || (state.source && state.source.id) || "free"; }
  function focusMap() { try { return JSON.parse(localStorage.getItem("xbass.focus47") || "{}") || {}; } catch (e) { return {}; } }
  function loadFocus() { const f = focusMap()[focusKey()]; state.focusA = f ? f[0] : null; state.focusB = f ? f[1] : null; state.focusFor = focusKey(); }
  function saveFocus() { const m = focusMap(); if (state.focusA == null) delete m[focusKey()]; else m[focusKey()] = [+state.focusA.toFixed(3), +state.focusB.toFixed(3)]; try { localStorage.setItem("xbass.focus47", JSON.stringify(m)); } catch (e) {} }
  function focusBounds() {
    if (state.focusFor !== focusKey()) loadFocus();
    let a = state.focusA, b = state.focusB;
    if (a == null || b == null || !isFinite(a) || !isFinite(b)) return null;
    if (b < a) { const s = a; a = b; b = s; }
    if (b - a < 0.35) b = a + 0.35;
    return { a: a, b: b };
  }
  function focusShown(score) { const f = focusBounds(); return f ? { a: f.a, b: f.b, set: true } : { a: score + 0.6, b: score + 3.6, set: false }; }
  function setFocusEdge(which) {
    const now = noteScore(), f = focusBounds();
    if (which === "a") { state.focusA = now; state.focusB = f && f.b > now + 0.35 ? f.b : now + 4; }
    else { state.focusB = now; state.focusA = f && f.a < now - 0.35 ? f.a : Math.max(0, now - 4); }
    saveFocus(); flashSync($(which === "a" ? "btn-focus-a" : "btn-focus-b"));
    const bounds = loopBounds();
    if (which === "a") {
      state.loopA = now;
      state.loopB = bounds.b > now + 0.35 ? bounds.b : now + 8;
    } else {
      state.loopB = now;
      state.loopA = bounds.a < now - 0.35 ? bounds.a : Math.max(0, now - 8);
      state.loopLock = true;
    }
    saveSongSync();
    $("btn-loop").classList.toggle("on", !!state.loopLock);
    $("btn-loop").setAttribute("aria-pressed", state.loopLock ? "true" : "false");
  }
  function zoomWanted(score) {
    if (!state.zoom47) return false;
    const f = focusBounds();
    return !f || (score >= f.a - 0.25 && score <= f.b + 0.25);
  }
  function placeFocus(score, wMax) {
    const f = focusShown(score), w = wMax;
    const x1 = PLAYHEAD + (f.a - score) * PPS, x2 = PLAYHEAD + (f.b - score) * PPS;
    [["focus-a", x1], ["focus-b", x2]].forEach(([id, x]) => {
      const el = $(id); if (!el) return;
      el.style.transform = "translate3d(" + Math.max(0, Math.min(w - 40, x - 20)).toFixed(1) + "px,0,0)";
      el.classList.toggle("unset", !f.set);
    });
    const span = $("focus-span"); if (!span) return;
    const l = Math.max(0, Math.min(x1, x2)), r = Math.min(w, Math.max(x1, x2));
    span.classList.toggle("unset", !f.set);
    if (r - l < 1) span.style.opacity = "0";
    else { span.style.opacity = ""; span.style.transform = "translate3d(" + l.toFixed(1) + "px,0,0)"; span.style.width = (r - l).toFixed(1) + "px"; }
  }
  function bindFocus() {
    let fd = null;
    ["focus-a", "focus-b"].forEach((id) => {
      const el = $(id); if (!el) return;
      el.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        const f = focusShown(noteScore());
        state.focusA = f.a; state.focusB = f.b;
        const which = el.dataset.which === "b" ? "b" : "a";
        fd = { which: which, moved: false, x: e.clientX, y: e.clientY, grab: timeFromEv(e) - (which === "a" ? f.a : f.b) };
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
      });
    });
    window.addEventListener("pointermove", (e) => {
      if (!fd) return;
      const dx = e.clientX - fd.x, dy = e.clientY - fd.y;
      if (!fd.moved && dx * dx + dy * dy < 25) return;
      fd.moved = true;
      const t = timeFromEv(e) - fd.grab;
      if (fd.which === "a") state.focusA = Math.max(0, Math.min(t, state.focusB - 0.35));
      else state.focusB = Math.max(t, state.focusA + 0.35);
    });
    const end = () => {
      if (!fd) return;
      const tapped = !fd.moved; fd = null;
      saveFocus();
      if (tapped) { const f = focusBounds(); if (f) seekTo(Math.max(0, f.a + (state.noteOffset || 0)), false); }
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }
  function paintToggles() {
    const z = $("btn-zoom47"), s = $("btn-slow47");
    if (z) { z.classList.toggle("on", !!state.zoom47); z.setAttribute("aria-pressed", state.zoom47 ? "true" : "false"); }
    if (s) {
      const rate = state.speed || 1;
      s.classList.toggle("on", rate < 0.99);
      s.setAttribute("aria-pressed", rate < 0.99 ? "true" : "false");
      const lab = s.querySelector("span") || s;
      lab.textContent = rate.toFixed(rate === 1 || rate === 0.5 || rate === 0.75 ? 2 : 2).replace(/0$/, "") + "×";
      if (rate === 1) lab.textContent = "1.0×";
      else if (Math.abs(rate - 0.75) < 0.01) lab.textContent = "0.75×";
      else if (Math.abs(rate - 0.5) < 0.01) lab.textContent = "0.5×";
    }
    const pk = $("btn-pick47");
    if (pk) { pk.classList.toggle("on", !!state.pick48); pk.setAttribute("aria-pressed", state.pick48 ? "true" : "false"); }
    const fg = $("btn-finger47");
    if (fg) { const on = !state.pick48 && !state.slap48; fg.classList.toggle("on", on); fg.setAttribute("aria-pressed", on ? "true" : "false"); }
    const sl = $("btn-slap47");
    if (sl) { sl.classList.toggle("on", !!state.slap48); sl.setAttribute("aria-pressed", state.slap48 ? "true" : "false"); }
  }
  function setSpeedUI(v) {
    state.speed = v;
    $("speed").value = String(v);
    $("speed-val").textContent = v.toFixed(2) + "×";
    applySpeed();
    persist();
  }
  function toggleSlow() {
    const cur = state.speed || 1;
    const next = cur < 0.99 ? 1 : 0.5;
    state.slow47 = next < 0.99;
    state.speedBefore47 = 1;
    setSpeedUI(next);
    paintToggles();
  }
  const rewindHold = { top: null, bot: null, origin: null, until: 0, rate: 1 };
  function rewindButton(which) {
    return $(which === "top" ? "btn-rewind-top" : "btn-rewind-bot");
  }
  function paintRewind(which, text) {
    const b = rewindButton(which);
    if (!b) return;
    const lab = b.querySelector("span") || b;
    lab.textContent = text || "HOLD";
    b.classList.toggle("on", !!text);
  }
  function beginRewind(which, ev) {
    if (ev) { ev.preventDefault(); ev.stopPropagation(); }
    const now = mediaTime();
    rewindHold[which] = { at: performance.now(), origin: now };
    if (rewindHold.origin == null) rewindHold.origin = now;
    paintRewind(which, "-0.0s");
    clearInterval(beginRewind.t);
    beginRewind.t = setInterval(function () {
      const hold = rewindHold[which];
      if (!hold) return;
      const back = Math.max(0, (performance.now() - hold.at) / 1000);
      const dest = Math.max(0, hold.origin - back);
      paintRewind(which, "-" + back.toFixed(1) + "s");
      seekTo(dest, true);
    }, 80);
  }
  function endRewind(which) {
    const hold = rewindHold[which];
    if (!hold) return;
    clearInterval(beginRewind.t);
    rewindHold[which] = null;
    paintRewind(which, "");
    const back = Math.max(0.15, (performance.now() - hold.at) / 1000);
    const dest = Math.max(0, hold.origin - back);
    rewindHold.origin = hold.origin;
    rewindHold.rate = state.speed || 1;
    rewindHold.until = hold.origin;
    seekTo(dest, false);
    state.speedBefore47 = rewindHold.rate;
    setSpeedUI(0.5);
    state.slow47 = true;
    paintToggles();
    if (!mediaPlaying) togglePlayRaw();
  }
  function tickRewindReplay() {
    if (rewindHold.until == null || rewindHold.origin == null) return;
    if (rewindHold.top || rewindHold.bot) return;
    if (mediaTime() + 0.02 < rewindHold.until) return;
    const rate = rewindHold.rate || 1;
    rewindHold.until = 0;
    rewindHold.origin = null;
    setSpeedUI(rate);
    state.slow47 = rate < 0.99;
    paintToggles();
  }
  function bindRewind(id, which) {
    const b = $(id);
    if (!b || b.dataset.bound) return;
    b.dataset.bound = "1";
    const down = function (e) {
      try { b.setPointerCapture(e.pointerId); } catch (err) {}
      beginRewind(which, e);
    };
    const up = function (e) { if (e) { e.preventDefault(); e.stopPropagation(); } endRewind(which); };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
  }
  function toggleZoom() { state.zoom47 = !state.zoom47; paintToggles(); }
  function persistHands() {
    try {
      localStorage.setItem("xbass.pick48", state.pick48 ? "1" : "0");
      localStorage.setItem("xbass.slap48", state.slap48 ? "1" : "0");
    } catch (e) {}
    try {
      if (window.XBassPrefs33) {
        XBassPrefs33.slap = !!state.slap48;
        if (window.XBassSettings33 && XBassSettings33.apply) XBassSettings33.apply();
      }
    } catch (e) {}
  }
  function setPlayMode(mode) {
    state.pick48 = mode === "pick";
    state.slap48 = mode === "slap";
    persistHands();
    paintToggles();
  }
  function togglePick() { setPlayMode(state.pick48 ? "finger" : "pick"); }
  function toggleSlap() { setPlayMode("slap"); }
  function placeMarkers(score) {
    const strip = $("note-strip");
    if (!strip) return;
    const w = strip.clientWidth || 280;
    // 4.6: loop markers never park under the video box (it overlays the right end of the strip)
    let wMax = w;
    const slot = $("media-slot");
    if (slot && slot.childElementCount && slot.offsetWidth) {
      const lx = (el) => { let x = 0; while (el && el.id !== "view-play") { x += el.offsetLeft; el = el.offsetParent; } return x; };
      const cut = lx(strip) + w - lx(slot) + 4;
      if (cut > 0 && cut < w - 64) wMax = w - cut;
    }
    const bounds = loopBounds();
    const x1 = PLAYHEAD + (bounds.a - score) * PPS;
    const x2 = PLAYHEAD + (bounds.b - score) * PPS;
    [["loop-a", x1], ["loop-b", x2]].forEach(([id, x]) => {
      const el = $(id);
      if (!el) return;
      const shown = Math.max(0, Math.min(wMax - 40, x - 20));
      el.style.transform = "translate3d(" + shown.toFixed(1) + "px,0,0)";
      el.classList.toggle("locked", !!state.loopLock);
    });
    placeFocus(score, wMax);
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
        markDrag = { which: which, moved: false, x: e.clientX, y: e.clientY, grab: timeFromEv(e) - cur };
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
      const t = timeFromEv(e) - markDrag.grab;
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
  function pulsePlayhead() {
    const box = $("strip-box");
    if (!box) return;
    let pulse = box.querySelector(".staff-pulse");
    if (!pulse) {
      pulse = document.createElement("i");
      pulse.className = "staff-pulse";
      pulse.setAttribute("aria-hidden", "true");
      box.appendChild(pulse);
    }
    pulse.style.left = PLAYHEAD + "px";
    pulse.classList.remove("on");
    void pulse.offsetWidth;
    pulse.classList.add("on");
    box.classList.remove("staff-scrub");
    void box.offsetWidth;
    box.classList.add("staff-scrub");
    clearTimeout(pulsePlayhead.t);
    pulsePlayhead.t = setTimeout(function () { box.classList.remove("staff-scrub"); pulse.classList.remove("on"); }, 340);
  }
  function mediaFromStaffEvent(e) {
    const strip = $("note-strip");
    if (!strip) return mediaTime();
    const rect = strip.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const scoreT = noteScore() + (lx - PLAYHEAD) / PPS;
    return Math.max(0, scoreT + (state.noteOffset || 0) + latency());
  }
  function bindStrip() {
    const strip = $("note-strip");
    const box = $("strip-box") || strip;
    if (!strip || !box) return;
    let drag = null;
    const seekFrom = (e, soft) => {
      seekTo(mediaFromStaffEvent(e), soft);
      pulsePlayhead();
    };
    box.addEventListener("pointerdown", (e) => {
      if (e.button != null && e.button !== 0) return;
      if (e.target.closest && e.target.closest(".loop-mark, .focus-mark")) return;
      e.preventDefault();
      drag = { id: e.pointerId };
      try { box.setPointerCapture(e.pointerId); } catch (err) {}
      seekFrom(e, true);
    });
    box.addEventListener("pointermove", (e) => {
      if (!drag) return;
      seekFrom(e, true);
    });
    const end = (e) => {
      if (!drag) return;
      seekFrom(e, false);
      drag = null;
    };
    box.addEventListener("pointerup", end);
    box.addEventListener("pointercancel", end);
  }

  function clickSound() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try { if (window.XBassAudioUnlock && XBassAudioUnlock.session) XBassAudioUnlock.session(); else if ("audioSession" in navigator) navigator.audioSession.type = "playback"; } catch (e) {}
      if (!clickSound.ctx) clickSound.ctx = new Ctx();
      const ctx = clickSound.ctx;
      if (ctx.state === "suspended" || ctx.state === "interrupted") { const p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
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
      try {
        if (!state.current && state.players.length) state.current = state.players[state.players.length - 1];
        persist();
      } catch (e) {}
      try { if (window.XBassSynth40 && XBassSynth40.unlock) XBassSynth40.unlock(); } catch (e) {}
      go("song");
    } else if (kind === "settings") {
      if (window.XBassSettings33) XBassSettings33.open();
      else go("settings");
    }
  }
  function runNav(n) {
    if (n === "back") back();
    else if (n === "home") home();
    else if (n === "song") toSong();
    else go(n);
  }
  function homeTapLock() {
    const now = performance.now();
    if (now - tapLock < 350) return false;
    tapLock = now;
    return true;
  }
  function overlayOpen() {
    const set = document.getElementById("set33");
    const studio = document.getElementById("studio37");
    return !!((set && !set.hidden) || (studio && !studio.hidden));
  }
  function armHome() {
    const nodes = document.querySelectorAll("#view-home .hit, #view-home [data-nav]");
    const armSwallow = () => {
      window.__xbassSwallowClick = true;
      clearTimeout(armSwallow.t);
      armSwallow.t = setTimeout(() => { window.__xbassSwallowClick = false; }, 400);
    };
    const activate = (el, swallow) => {
      if (overlayOpen()) return;
      if (!el || !homeTapLock()) return;
      if (swallow !== false) armSwallow();
      el.classList.add("pressed");
      setTimeout(() => el.classList.remove("pressed"), 140);
      const spec = HITS.find((h) => h[0] === el.id);
      const nav = el.dataset.nav;
      try {
        if (spec) runHit(spec[5]);
        else if (nav) runNav(nav);
      } catch (e) {}
      setTimeout(clickSound, 0);
    };
    /* shared with the inline splash binder so Continue works before this file loads, and only once */
    window.__xbassHomeAction = (kind, fromClick) => {
      if (overlayOpen()) return;
      if (!homeTapLock()) return;
      if (!fromClick) armSwallow();
      try { runHit(kind); } catch (e) {}
      setTimeout(clickSound, 0);
    };
    nodes.forEach((el) => {
      const fire = (e) => {
        if (e.type === "pointerdown" && e.button != null && e.button !== 0) return;
        if (e.type === "pointerup" && e.button != null && e.button !== 0) return;
        activate(el, e.type !== "click");
      };
      el.addEventListener("pointerup", fire);
      el.addEventListener("touchend", fire);
      el.addEventListener("click", fire);
    });
    /* iOS can deliver the touch to whatever sits under a rotated layer; the visual box still counts */
    const fromPoint = (e) => {
      if (overlayOpen()) return;
      const home = $("view-home");
      if (!home || !home.classList.contains("on")) return;
      const t = e.changedTouches && e.changedTouches[0];
      const x = t ? t.clientX : e.clientX;
      const y = t ? t.clientY : e.clientY;
      if (x == null || y == null) return;
      let found = null;
      nodes.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) found = el;
      });
      if (found) activate(found, true);
    };
    document.addEventListener("pointerup", fromPoint);
    document.addEventListener("touchend", fromPoint);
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
    let usedTouch = false;
    const fire = (e) => {
      const now = performance.now();
      if (now - last < 500) return;
      last = now;
      if (e && e.cancelable) e.preventDefault();
      if (e) e.stopPropagation();
      fn();
    };
    /* One action per tap: iPhone can deliver pointerup and touchend more than 1s apart. */
    el.addEventListener("touchend", (e) => {
      usedTouch = true;
      fire(e);
      setTimeout(() => { usedTouch = false; }, 900);
    }, { passive: false });
    el.addEventListener("click", (e) => {
      if (usedTouch) { e.preventDefault(); e.stopPropagation(); return; }
      fire(e);
    });
    el.addEventListener("pointerdown", () => {
      try { if (window.XBassSynth40 && XBassSynth40.unlock) XBassSynth40.unlock(); } catch (err) {}
    });
  }

  function setStringCount(n) {
    const P = window.XBassPrefs33; if (!P) return;
    if (n === "auto") P.strAuto = true;
    else { P.strings = n === 5 || n === 6 ? n : 4; P.strAuto = false; }   // 3.8: a manual pick locks the count
    refreshStrings();
  }
  function refreshStrings() {
    const n = window.XBassStrings37 ? XBassStrings37.n() : 4;
    if (window.XBassSettings33) { XBassSettings33.apply(); if (XBassSettings33.refresh) XBassSettings33.refresh(); }
    buildHead(); selectString(Math.min(state.stringSel, n - 1)); paintCount();
    const el = $("note-strip"); if (el) el.dataset.key = "";
  }
  /* 3.7 per-player memory: tempo, speed, loop, language and tuner string are saved per player name */
  const PKEY = (name) => KEY + "@" + (name || "default");
  function persistPlayer() {
    try { localStorage.setItem(PKEY(state.current), JSON.stringify({ lang: state.lang, bpm: state.bpm, stringSel: state.stringSel, speed: state.speed, loop: state.loop })); } catch (e) {}
  }
  function loadPlayer(name) {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(PKEY(name)) || "null"); } catch (e) {}
    if (d && typeof d === "object") {
      if (d.lang === "en" || d.lang === "he") state.lang = d.lang;
      if (d.bpm) state.bpm = clamp(d.bpm | 0, 40, 220);
      if (d.speed) state.speed = +d.speed || 1;
      state.loop = !!d.loop; state.stringSel = clamp(d.stringSel | 0, 0, 5);
      try { applyI18n(); $("speed").value = String(state.speed); $("speed-val").textContent = state.speed.toFixed(2) + "×"; } catch (e) {}
    }
    if (window.XBassSettings33 && XBassSettings33.loadProfile) XBassSettings33.loadProfile(name);
  }
  function boot() {
    document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("#tuner-count [data-sc]"); if (b) setStringCount(b.dataset.sc === "auto" ? "auto" : +b.dataset.sc); });
    armHome();
    layoutHome();
    applyI18n();

    // iOS grants audio permission on touchend/click as well as pointerdown.
    ["touchend", "click"].forEach(function (type) {
      document.addEventListener(type, function (e) {
        const target = e.target && e.target.closest ? e.target : null;
        if (!target) return;
        const play = $("view-play");
        if (!play || !play.classList.contains("on")) return;
        if (target.closest("#btn-play, [data-nav], .song-card")) return;
        try { if (window.XBassSynth40 && XBassSynth40.unlock) XBassSynth40.unlock(); } catch (err) {}
        if (!window.__xbassWantAudio || !state.source) return;
        if (state.source.type === "yt" && ytPlayer) {
          try {
            const st = ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1;
            if (st === 1 || st === 3 || mediaPlaying || pendingPlay) {
              const muted = ytPlayer.isMuted ? ytPlayer.isMuted() : false;
              if (muted || chartFallback) {
                ytPlayer.unMute();
                const prefs = window.XBassPrefs33 || {};
                const vol = prefs.songVol != null ? +prefs.songVol : 1;
                ytPlayer.setVolume(Math.round(Math.max(0, Math.min(1, vol)) * 100));
                if (chartFallback) {
                  const at = mediaTime();
                  ytPlayer.seekTo(at, true);
                  ytPlayer.playVideo();
                }
                if (st === 1) { hideTapAudio(); lockSongClock(); }
              }
            }
          } catch (err) {}
        } else if (mediaEl && mediaPlaying) {
          mediaEl.muted = false;
        }
      }, true);
    });

    document.body.addEventListener("pointerdown", (e) => {
      const sb = e.target.closest && e.target.closest("#str-btns button, #tune-leds button, #btn-play, .song-card, #stage-host");
      if (!sb) return;
      window.__xbassWantAudio = true;
      try { if (window.XBassSynth40 && XBassSynth40.unlock) XBassSynth40.unlock(); } catch (err) {}
    }, true);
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
      const sb = e.target.closest("#str-btns button, #tune-leds button");
      if (sb) {
        try { if (window.XBassSynth40 && XBassSynth40.unlock) XBassSynth40.unlock(); } catch (err) {}
        selectString(+sb.dataset.string);
        playTuneRef(+sb.dataset.string);
      }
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
    $("btn-play").addEventListener("pointerdown", function () {
      window.__xbassWantAudio = true;
      try { if (window.XBassSynth40 && XBassSynth40.unlock) XBassSynth40.unlock(); } catch (e) {}
      /* iPhone Safari grants audible playback only inside the tap. Start the embed here, before click toggles play. */
      try {
        if (state.source && state.source.type === "yt" && !mediaPlaying && !chartFallback) ytForcePlay();
      } catch (e) {}
    });
    $("btn-play").addEventListener("click", togglePlay);
    if ($("intro-next")) $("intro-next").addEventListener("click", advanceIntro);
    if ($("grade-close")) $("grade-close").addEventListener("click", hideGrade);
    document.querySelectorAll("#studio-modes [data-studio]").forEach((btn) => {
      btn.addEventListener("click", () => setStudioMode(btn.dataset.studio));
    });
    if ($("btn-grid545")) $("btn-grid545").addEventListener("click", () => {
      const grid = $("fret-grid545");
      if (!grid) return;
      grid.hidden = !grid.hidden;
      paintStudioModes();
      paintFretGrid(noteAt(noteScore()));
    });
    if ($("fret-grid545")) $("fret-grid545").addEventListener("click", (e) => {
      const cell = e.target.closest("button");
      if (!cell || !window.XBassStage33) return;
      const string = +cell.dataset.string, fret = +cell.dataset.fret;
      const cv = $("stage-cv");
      if (!cv) return;
      const r = cv.getBoundingClientRect();
      for (let y = r.top + r.height * 0.42; y < r.bottom - 2; y += 3) {
        for (let x = r.left + 4; x < r.right - 4; x += 5) {
          const h = XBassStage33.hit(x, y);
          if (h && h.panel === "bot" && (h.string | 0) === string && (h.fret | 0) === fret) {
            practiceTap({ clientX: x, clientY: y });
            return;
          }
        }
      }
    });
    paintStudioModes();
    $("btn-back").addEventListener("click", () => seekBy(-10));
    $("btn-fwd").addEventListener("click", () => seekBy(10));
    document.documentElement.style.setProperty("--ph", PLAYHEAD + "px");
    bindSyncTap("btn-sync-notes", syncNotes);
    bindSyncTap("btn-sync-lyrics", syncLyrics);
    bindSyncTap("btn-focus-a", () => setFocusEdge("a"));
    bindSyncTap("btn-focus-b", () => setFocusEdge("b"));
    bindSyncTap("btn-zoom47", toggleZoom);
    bindSyncTap("btn-slow47", toggleSlow);
    bindRewind("btn-rewind-top", "top");
    bindRewind("btn-rewind-bot", "bot");
    bindSyncTap("btn-pick47", togglePick);
    bindSyncTap("btn-finger47", function () { setPlayMode("finger"); });
    bindSyncTap("btn-slap47", toggleSlap);
    try { state.pick48 = localStorage.getItem("xbass.pick48") === "1"; } catch (e) {}
    try { state.slap48 = localStorage.getItem("xbass.slap48") === "1"; } catch (e) {}
    if (state.pick48 && state.slap48) state.slap48 = false;
    paintToggles();
    bindStrip();
    bindMarkers();
    bindFocus();
    $("btn-loop").addEventListener("click", () => {
      toggleLoopLock();
      $("btn-loop").classList.toggle("on", !!state.loopLock);
      $("btn-loop").setAttribute("aria-pressed", state.loopLock ? "true" : "false");
      persist();
    });
    const jamSong = $("btn-jam-song"); if (jamSong) jamSong.addEventListener("click", startJam);
    bindSyncTap("btn-jam", startJam);
    bindSyncTap("btn-drums", cycleJamDrums);
    bindSyncTap("btn-scale", cycleJamScale);
    paintJamDrums();
    paintJamScale();
    bindSyncTap("btn-metro", function () {
      const P = window.XBassPrefs33; if (!P) return;
      P.metronome = !P.metronome;
      const b = $("btn-metro");
      if (b) { b.classList.toggle("on", !!P.metronome); b.setAttribute("aria-pressed", P.metronome ? "true" : "false"); }
      if (window.XBassSettings33 && XBassSettings33.apply) XBassSettings33.apply();
    });
    $("speed").addEventListener("input", () => {
      state.speed = +$("speed").value;
      if (state.slow47 && state.speed !== 0.5) { state.slow47 = false; paintToggles(); }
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

    window.addEventListener("resize", () => { paintSongSelectLabel(); paintJamDrums(); paintJamScale(); if (current === "home") layoutHome(); });
    window.addEventListener("orientationchange", () => { setTimeout(() => { if (current === "home") layoutHome(); }, 80); });
    if (window.visualViewport) window.visualViewport.addEventListener("resize", () => { if (current === "home") layoutHome(); });
    window.__xbassBooted = true;
    if (window.__xbassContinued) go("song");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
