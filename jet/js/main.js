// Jet - app shell. One opening screen, then straight into play. No settings, no options.
import * as THREE from "three";
import { createGame } from "./game.js?v=239";
import { createHud } from "./hud.js?v=239";
import { createControls } from "./controls.js?v=239";
import { runLabel, PLANETS, JET_TYPES, saveScene, loadScene, titleRun, TITLE_ART, TITLE_JETS } from "./variety.js?v=73";
import { createAudio, trackFor } from "./audio.js?v=239";
import { createHaptics } from "./haptics.js?v=48";
import { createRain2D } from "./rain2d.js?v=93a";
import { readTod, writeTod } from "./tod93.js?v=204a";
import { createLoading } from "./loading.js?v=48";
import { logo3dHTML, initLogo3d } from "./logo3d.js?v=55";
import { setSurreal, tickStyle } from "./surreal.js?v=203a";
import { LANGS, getLang, langInfo, setLang, initLang, applyDom, watchDom, tr } from "./i18n.js?v=48";
import { LEVELS, BIOMES, buildLevel, levelCount, loadLevelNo, saveLevelNo } from "./levels.js?v=207";
import { SCENE_PRESETS, writeScenePreset, readScenePreset } from "./scenes89.js?v=207";

const $ = (id) => document.getElementById(id);

// ---------- build / version check ----------
// build 15: generated brushed-steel texture for the instrument plates (CSS var --brushed)
try {
  const bc = document.createElement("canvas"); bc.width = 128; bc.height = 64;
  const b = bc.getContext("2d"); let sd = 3; const rn = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { const y = rn() * 64, x = rn() * 128, l = 20 + rn() * 90; b.fillStyle = rn() < 0.5 ? `rgba(255,255,255,${0.02 + rn() * 0.07})` : `rgba(0,0,0,${0.05 + rn() * 0.12})`; b.fillRect(x, y, l, 1); b.fillRect(x - 128, y, l, 1); }
  document.documentElement.style.setProperty("--brushed", `url(${bc.toDataURL("image/png")})`);
  const wc = document.createElement("canvas"); wc.width = wc.height = 256;
  const w = wc.getContext("2d"); sd = 11;
  for (let i = 0; i < 90; i++) { const x = rn() * 256, y = rn() * 256, r = 4 + rn() * 26; const g = w.createRadialGradient(x, y, 0, x, y, r); const c = rn() < 0.45 ? "120,70,30" : "0,0,0"; g.addColorStop(0, `rgba(${c},${0.05 + rn() * 0.1})`); g.addColorStop(1, `rgba(${c},0)`); w.fillStyle = g; w.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 70; i++) { const x = rn() * 256, y = rn() * 256, a = rn() * 6.28, l = 8 + rn() * 40; w.strokeStyle = `rgba(210,215,220,${0.05 + rn() * 0.16})`; w.lineWidth = 0.6 + rn() * 0.5; w.beginPath(); w.moveTo(x, y); w.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); w.stroke(); }
  for (let i = 0; i < 500; i++) { w.fillStyle = `rgba(${rn() < 0.5 ? "255,255,255" : "0,0,0"},${0.03 + rn() * 0.08})`; w.fillRect(rn() * 256, rn() * 256, 1 + rn() * 2, 1 + rn() * 2); }
  document.documentElement.style.setProperty("--worn", `url(${wc.toDataURL("image/png")})`);
  const brn = document.createElement("canvas"); brn.width = 256; brn.height = 64;
  const br = brn.getContext("2d"); sd = 19;
  const grd = br.createLinearGradient(0, 0, 0, 64);
  grd.addColorStop(0, "#4a3423"); grd.addColorStop(0.45, "#2c1e14"); grd.addColorStop(1, "#1a110b");
  br.fillStyle = grd; br.fillRect(0, 0, 256, 64);
  for (let y = 0; y < 64; y++) {
    br.fillStyle = `rgba(255,220,160,${0.015 + rn() * 0.05})`;
    br.fillRect(0, y, 256, 1);
    if (rn() < 0.55) { br.fillStyle = `rgba(0,0,0,${0.04 + rn() * 0.10})`; br.fillRect(rn() * 256, y, 40 + rn() * 180, 1); }
  }
  document.documentElement.style.setProperty("--bronze", `url(${brn.toDataURL("image/png")})`);
} catch (e) { /* plain gradients if canvas is unavailable */ }
const BUILD = 139;
function verLabel(n) {
  const b = +n || 0;
  if (b >= 100) return "V 2." + String(b - 100).padStart(2, "0");
  return "V 1." + String(b).padStart(2, "0");
}
{ const t = $("build-tag"); if (t) t.textContent = "X-JET b" + BUILD; }
function hardReload(b) {
  const k = "jet-reload-" + b;
  try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* ignore */ }
  location.replace(location.pathname + "?b=" + b + "&t=" + Date.now());
}
function setVer(n) { if (!n) return; window.__ver = n; document.querySelectorAll("[data-ver]").forEach((e) => { e.textContent = "v" + n; }); }
setVer(BUILD);
fetch("version.json?t=" + Date.now(), { cache: "no-store" }).then((r) => r.json()).then((v) => setVer(v.build)).catch(() => {});
async function checkVersion() {
  try {
    const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
    const v = await r.json();
    const pageBuild = +(document.querySelector('meta[name="ubu-build"]')?.content || 0);
    const newest = Math.max(v.build || 0, BUILD);
    if (newest > BUILD || pageBuild < newest) { if (state === "playing" || state === "paused" || state === "loading") return; hardReload(newest); }
  } catch { /* offline: ignore */ }
}
setTimeout(checkVersion, 1500);
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkVersion(); });

setSurreal(false); // fixed illustrated-realistic look (the psychedelic signature lives in sky/clouds/trails/explosions)

// ---------- core ----------
const canvas = $("game-canvas");
const IS_TOUCH = matchMedia("(pointer: coarse)").matches || /iPhone|iPad|iPod/.test(navigator.userAgent || "");
window.__touchDev = IS_TOUCH;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
} catch (e) {
  console.warn("webgl fallback", e);
  renderer = new THREE.WebGLRenderer({ canvas: canvas || undefined, antialias: false, alpha: false });
}
// b25: phones render at <=1.5x (sharp, but ~45% fewer pixels than 2x) and the adaptive check below still steps down if fps dips
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let pixelRatio = Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 1.5 : 2);
renderer.setPixelRatio(pixelRatio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = true;
renderer.setSize(innerWidth, innerHeight, false);
let audio;
try { audio = createAudio(); } catch (e) { console.warn("audio create", e); audio = { unlock() {}, playTrack() {}, setTitle() {}, startEngine() {}, updateEngine() {}, setBurner() {}, thunder() {}, warn() {}, say() {}, click() {}, whoosh() {}, hold() {}, release() {} }; }
const controls = createControls();
function ensureHotas() {
  try {
    const stick = $("stick"), thr = $("thr");
    if (stick && !stick.querySelector(".stk-mover")) controls.mountStick(stick);
    if (thr && !thr.querySelector(".thr-mover")) controls.mountStick(stick || thr);
    for (const el of [stick, thr]) {
      if (!el) continue;
      el.hidden = false;
      el.style.visibility = "visible";
      el.style.opacity = "1";
      el.style.display = "block";
      el.style.pointerEvents = "auto";
    }
  } catch (e) { console.warn("hotas ensure", e); }
}
try { controls.mountStick($("stick")); } catch (e) { console.warn("stick mount", e); }
try { controls.bindWeapons($("weapons")); } catch (e) { console.warn("weapons bind", e); }
try { controls.bindAux($("aux")); } catch (e) { console.warn("aux bind", e); }
try { if (canvas) controls.bindLookSurface(canvas); } catch (e) { console.warn("look bind", e); }
ensureHotas();
const haptics = createHaptics();
const hud = createHud();
document.querySelectorAll("[data-logo3d]").forEach((el) => { el.outerHTML = logo3dHTML(el.dataset.logo3d); });
initLogo3d();
const loading = createLoading($("loading"));
let lastProg = 0, lastText = "";
const flashEl = (id) => { const f = $(id); f.style.transition = "none"; f.style.opacity = "1"; void f.offsetWidth; f.style.transition = "opacity .45s ease-out"; f.style.opacity = "0"; };
window.__jet = { controls };
const game = createGame({
  renderer, audio, controls, haptics,
  events: {
    toast: (m, k) => hud.toast(m, k),
    onHurt: () => hud.hurtFlash(),
    onEnd: (r) => onLevelEnd(r),
    onBoom: (k) => { const f = $("boom-flash"); f.style.transition = "none"; f.style.opacity = String(Math.min(0.75, k)); void f.offsetWidth; f.style.transition = "opacity .4s ease-out"; f.style.opacity = "0"; },
    onCrash: () => {},
    onRetry: () => { $("crash").classList.remove("hidden"); },
    onFade: (on) => { const f = $("fadeblack"); if (f) f.classList.toggle("on", !!on); },
    onEjectChute: (lv) => hud.toast(lv > 0 ? `PILOT SAFE  -  ${lv} ${lv === 1 ? "LIFE" : "LIVES"} LEFT` : "PILOT SAFE  -  NO LIVES LEFT", lv > 0 ? "good" : "bad"),
    onRespawn: () => { $("crash").classList.add("hidden"); hud.toast("BACK IN THE AIR", "good"); },
    onEmpty: (kind) => { const b = document.querySelector(kind === "bomb" ? ".w-bomb" : ".w-msl"); if (b) { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); } },
    onHit: (kill) => { const h = $("hitmark"); if (!h) return; h.classList.toggle("kill", !!kill); h.classList.remove("on"); void h.offsetWidth; h.classList.add("on"); },
    onPop: (pts, combo, kind) => {
      if (pts >= 0) { const sp = $("splash"); if (sp) { sp.textContent = `+${pts} TARGET DESTROYED`; sp.classList.remove("on"); void sp.offsetWidth; sp.classList.add("on"); } }
      const box = $("popups"); if (!box) return;
      const d = document.createElement("div"); d.className = "pop" + (pts < 0 ? " bad" : combo >= 3 ? " big" : "") + (combo >= 2 && pts >= 0 ? " streak" : "");
      const SK = ["", "", "DOUBLE KILL", "TRIPLE KILL", "QUAD KILL", "RAMPAGE", "RAMPAGE", "UNSTOPPABLE", "UNSTOPPABLE", "UNSTOPPABLE", "GODLIKE"];
      d.innerHTML = pts < 0 ? `<b>-${-pts}</b><i>FRIENDLY HIT</i>` : `<b>+${pts} TARGET DESTROYED</b>${combo >= 2 ? `<i>${SK[Math.min(combo, 10)]} - COMBO x${combo}</i>` : ""}`;
      box.appendChild(d); setTimeout(() => d.remove(), 1300); while (box.children.length > 4) box.firstChild.remove();
    },
    onLoading: (t, p) => { if (typeof p === "number") lastProg = p; if (t) lastText = t; loading.set(p, t); },
  },
});

let preloadReady = false;
let state = "title"; // title | loading | playing | paused | results
let levelNo = loadLevelNo();
let preload = null; // { n, promise }

function startPreload(n, run0) {
  lastProg = 0; lastText = "Loading…";
  const level = buildLevel(n, run0);
  preload = { n, level, promise: game.load(level, { seconds: level.seconds, quality: window.__touchDev ? "low" : "high" }).then(() => true).catch((e) => { console.error(e); return false; }) };
  return preload;
}

// ---------- audio / input unlock ----------
const unlock = () => {
  try { if ("audioSession" in navigator) navigator.audioSession.type = "playback"; } catch { /* ignore */ }
  if (audio.isHeld() && state !== "paused") audio.release();
  audio.unlock();
};
for (const ev of ["pointerdown", "touchstart", "touchend", "click", "keydown"]) window.addEventListener(ev, unlock, { capture: true, passive: true });
audio.playTrack("menu");
document.addEventListener("gesturestart", (e) => e.preventDefault());
document.addEventListener("touchmove", (e) => { if (e.target.closest?.(".hs-wrap, #lang-list, #panel-body, .toggles")) return; e.preventDefault(); }, { passive: false });
document.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("dblclick", (e) => e.preventDefault());
function snapNavBlack() {
  const el = document.getElementById("nav-black");
  if (!el) return;
  el.classList.add("snap");
  el.classList.remove("fade");
}
function fadeNavBlack() {
  const el = document.getElementById("nav-black");
  if (!el) return;
  el.classList.add("fade");
  el.classList.remove("snap");
  setTimeout(() => { el.classList.remove("fade"); }, 460);
}
function syncMenuNav() {
  const nav = document.getElementById("menu-nav");
  if (!nav) return;
  const panelOpen = !$("panel")?.classList.contains("hidden");
  const settingsOpen = $("settings")?.classList.contains("open") && document.body.classList.contains("on-title");
  const inGame = document.body.classList.contains("in-game");
  const sub = panelOpen || settingsOpen;
  nav.classList.toggle("hidden", !(sub || inGame));
  const back = document.getElementById("menu-back"), home = document.getElementById("menu-home");
  if (back) back.textContent = inGame && !sub ? "← BACK" : "← BACK";
  if (home) home.textContent = "⌂ HOME";
  document.body.classList.toggle("menu-sub", sub);
  document.body.classList.toggle("panel-open", panelOpen);
}
function closeMenusHome() {
  const inGame = document.body.classList.contains("in-game") && state === "playing";
  if (!inGame) snapNavBlack();
  $("panel")?.classList.add("hidden");
  document.body.classList.remove("panel-open");
  document.body.classList.remove("menu-sub");
  try { window.__settingsOpen?.(false); } catch { /* ignore */ }
  syncMenuNav();
  fadeNavBlack();
}
// every button: pressed animation + click sound + haptic tick
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest?.("button");
  if (!b || b.disabled) return;
  try { if ("audioSession" in navigator) navigator.audioSession.type = "playback"; } catch { /* ignore */ }
  try { audio.unlock(); } catch { /* ignore */ }
  try { audio.click(); } catch { /* iOS Safari */ }
  if (b.classList.contains("metal-btn")) { b.classList.add("pressed"); setTimeout(() => b.classList.remove("pressed"), 140); }
  const inGame = document.body.classList.contains("in-game");
  const navish = !inGame && (b.id === "btn-reroll" || b.id === "btn-settings" || b.id === "menu-back" || b.id === "menu-home" || b.id === "era-back" || b.id === "panel-close" || b.classList.contains("slink") || b.classList.contains("era-terrain") || b.classList.contains("era-card") || b.classList.contains("era-jet") || b.id === "era-prev" || b.id === "era-next" || b.dataset.tod || b.dataset.set);
  if (navish) snapNavBlack();
}, { capture: true });
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("button");
  if (!b) return;
  const inGame = document.body.classList.contains("in-game");
  const navish = !inGame && (b.id === "btn-reroll" || b.id === "btn-settings" || b.id === "menu-back" || b.id === "menu-home" || b.id === "era-back" || b.id === "panel-close" || b.classList.contains("slink") || b.classList.contains("era-terrain") || b.classList.contains("era-card") || b.classList.contains("era-jet") || b.id === "era-prev" || b.id === "era-next" || b.dataset.scene || b.dataset.craft || b.dataset.jet || b.dataset.set);
  if (navish) setTimeout(fadeNavBlack, 280);
  else fadeNavBlack();
  setTimeout(syncMenuNav, 0);
}, { capture: true });

// ---------- Music / Effects toggles (always available) ----------
function syncAudioButtons() {
  $("btn-music").classList.toggle("off", !audio.musicOn());
  $("btn-sfx").classList.toggle("off", !audio.sfxOn());
}
$("btn-music").addEventListener("click", () => { audio.setMusic(!audio.musicOn()); syncAudioButtons(); });
$("btn-sfx").addEventListener("click", () => { audio.setSfx(!audio.sfxOn()); syncAudioButtons(); if (audio.sfxOn()) audio.click(); });
syncAudioButtons();
function syncAssist() { $("btn-assist").classList.toggle("off", !game.assistOn()); }
$("btn-assist").addEventListener("click", () => { game.setAssist(!game.assistOn()); syncAssist(); });
syncAssist();
function syncTilt() { $("btn-tilt").classList.toggle("off", !controls.tiltOn()); }
$("btn-tilt").addEventListener("click", async () => {
  if (controls.tiltOn()) { controls.setTilt(false); syncTilt(); return; }
  // turning TILT on is the only place the iOS motion-permission prompt may appear (it is a direct tap, so iOS allows it)
  const ok = await controls.requestGyro();
  controls.setTilt(ok); controls.calibrate(); syncTilt();
});
syncTilt();
function syncInvert() { $("btn-invert").classList.toggle("off", !controls.invertOn()); }
$("btn-invert").addEventListener("click", () => { controls.setInvert(!controls.invertOn()); syncInvert(); });
syncInvert();
const lookBtn = document.createElement("button"); lookBtn.id = "btn-look-invert"; lookBtn.type = "button"; lookBtn.className = "tgl"; lookBtn.innerHTML = "↕<span>LOOK</span>"; lookBtn.setAttribute("aria-label", "Invert vertical look");
$("btn-invert").after(lookBtn);
const syncLook = () => lookBtn.classList.toggle("off", !controls.invertLookOn());
lookBtn.addEventListener("click", () => { controls.setInvertLook(!controls.invertLookOn()); syncLook(); }); syncLook();
// settings gear (top right): open on the opening screen, collapsed in play, tap the gear to open / close
{
  const st = $("settings"); let tm = 0;
  const setOpen = (v) => {
    if (v && document.body.classList.contains("on-title")) { openSettingsPanel(); return; }
    st.classList.toggle("open", v); clearTimeout(tm); if (v && document.body.classList.contains("in-game")) tm = setTimeout(() => st.classList.remove("open"), 6000); syncMenuNav();
  };
  // b28: iOS sometimes swallows the synthetic click over the 3D canvas -> act on touchend/pointerup directly (deduped)
  let lastT = 0; const gearTap = (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); const n = performance.now(); if (n - lastT < 350) return; lastT = n; setOpen(!st.classList.contains("open")); };
  const gb = $("btn-settings"); gb.addEventListener("touchend", gearTap, { passive: false }); gb.addEventListener("click", gearTap);
  gb.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
  $("btn-lang2")?.addEventListener("click", (e) => { e.stopPropagation(); setOpen(false); window.__langOpen?.(true, true); });
  for (const id of ["btn-music", "btn-sfx", "btn-tilt", "btn-invert", "btn-assist", "btn-tod"]) $(id)?.addEventListener("click", () => setOpen(true));
  window.__settingsOpen = setOpen;
}
{
  const syncTod = () => { const tod = readTod(); writeTod(tod); const lab = $("tod-lbl"); if (lab) lab.textContent = tod === "night" ? "NIGHT" : "DAY"; $("btn-tod")?.classList.toggle("off", tod === "night"); };
  $("btn-tod")?.addEventListener("click", (e) => { e.stopPropagation(); writeTod(readTod() === "night" ? "day" : "night"); syncTod(); });
  syncTod();
}

// ---------- mission time choice (opening screen): 3 / 5 / 10 minutes / Endless, remembered ----------
const timeSec = 180; // Build 24: every level is 3:00
let carryLives = 5;
let carryScore = 0;   // score carried from level to level within one run

// ---------- opening screen: 3 buttons ----------
// EASY TO RELABEL / REWIRE: each entry is { label, sub (optional small text), primary, run }.
// Button 1 is PLAY. Buttons 2 and 3 are PLACEHOLDERS (final function pending): change label/run here.
const HOW_HTML = `<p><b>Tilt</b> your phone like a wheel: top edge toward you = nose up, top edge away = nose down. Tilt sideways to bank and turn.</p><p>Or drag the <b>stick</b> (bottom right): pull it down (toward you) to climb, push it up to dive, like a real jet. Prefer the other way? Use the INVERT toggle in settings. Both work at once.</p><p><b>Weapons</b> are bottom left: hold GUN, tap MISSILE or BOMB. Racks of 10 reload over time; the gun cools down after it overheats.</p><p><b>Swipe</b> anywhere else to look around. It only turns your view, never the plane. Green forces are your friends.</p>`;
// Opening flow: logo + live scene while terrain loads -> HUD powers on -> tap anywhere -> CONT / NEW plates.
// CONT resumes the autosave (jet-save-v1); it is disabled when there is no save. LEVELS / HOW TO FLY are small placeholder links.
const SAVE_KEY = "jet-save-v1";
function readSave() { try { const v = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); return v && v.v === 1 && v.run && PLANETS[v.run.planetKey] ? v : null; } catch { return null; } }
function writeSave() {
  if (state !== "playing") return;
  try {
    const L = game.level(), hs = game.hudState(); if (!L?.run) return;
    const { planet, ...run } = L.run;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, n: levelNo, run, score: hs.score | 0, timeLeft: Math.max(5, Math.round(hs.timeLeft || 0)), endless: false, snap: game.snapshot(), t: Date.now() }));
  } catch { /* ignore */ }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } }
const MENU_BUTTONS = [
  { id: "cont", label: "CONTINUE", sub: "", run: () => { const sv = readSave(); if (sv) play(sv); else play(); } },
  { id: "new", label: "NEW", sub: "NEW SORTIE", primary: true, run: () => { clearSave(); play(); } },
];
const SEC_LINKS = [
  { label: "HOW TO", run: () => showPanel("How to", HOW_HTML + `<p style="text-align:center;margin-top:14px"><a class="t26-cont" style="display:inline-block;text-decoration:none" href="howto/" target="_blank" rel="noopener"><span>OPEN FULL HOW-TO GUIDE</span></a></p>`) },
  { label: "LEVELS", run: () => { showPanel("Levels", levelsHtml()); const f = document.getElementById("lv-jump"); f?.addEventListener("submit", (e) => { e.preventDefault(); const n = Math.max(1, Math.min(999, parseInt(document.getElementById("lv-num").value, 10) || 1)); levelNo = n; saveLevelNo(n); $("panel").classList.add("hidden"); document.body.classList.remove("panel-open"); clearSave(); play(); }); document.getElementById("craft-pick")?.addEventListener("click", (e) => { const b = e.target.closest("button[data-craft]"); if (!b) return; try { sessionStorage.setItem("jet-craft-session", b.dataset.craft); } catch { /* ignore */ } game.setCraft?.(b.dataset.craft); }); } },
];
function levelsHtml() {
  const d = buildLevel(Math.max(1, Math.min(999, levelNo)));
  return `<div>Mission <b>${levelNo}</b> of 999<br><small>${d.title}</small></div><form id="lv-jump" class="lv-jump"><label>MISSION <input id="lv-num" inputmode="numeric" min="1" max="999" value="${levelNo}"></label><button type="submit">GO</button></form><p>Type any mission from 1 to 999. Pick a craft below. Roadster Rocket still appears on missions 20, 40, 60… unless you choose otherwise. Missions cycle Carrier Defense, Convoy Ambush, Chopper CAS, Deep Strike, and Ace Dogfight.</p><div class="craft-pick" id="craft-pick"><button type="button" data-craft="jet">JET</button><button type="button" data-craft="wright">WRIGHT</button><button type="button" data-craft="warbird">WW2</button><button type="button" data-craft="chopper">CHOPPER</button><button type="button" data-craft="roadster">ROADSTER</button><button type="button" data-craft="spacecraft">SPACE</button></div>`;
}
function starTotal(add = 0) {
  let n = 0; try { n = parseInt(localStorage.getItem("jet-stars") || "0", 10) || 0; } catch { /* ignore */ }
  if (add) { n += add; try { localStorage.setItem("jet-stars", String(n)); } catch { /* ignore */ } }
  return n;
}
function showCelebration(opt, done) {
  const box = $("celebrate"); box.classList.remove("hidden");
  $("cel-title").textContent = opt.giant ? "MISSION 999" : "BOSS CLEAR";
  $("cel-stars").textContent = "★".repeat(opt.stars) + "☆".repeat(5 - opt.stars) + `   ${opt.total} STARS`;
  const trophy = $("cel-trophy");
  const hues = ["#ffd36a", "#9ad7ff", "#ff8a6a", "#d7ffa0", "#e0b0ff", "#fff6d0"];
  trophy.style.setProperty("--th", hues[(opt.total || 1) % hues.length]);
  trophy.dataset.kind = String((opt.total || 1) % 6);
  const cv = $("cel-cv"), ctx = cv.getContext("2d");
  let raf; const t0 = performance.now();
  const frame = (now) => {
    const t = (now - t0) / 1000; cv.width = innerWidth; cv.height = innerHeight; ctx.clearRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 48; i++) { const x = (i * 97 + t * 90) % cv.width, y = (i * 53 + t * 160) % cv.height; ctx.fillStyle = hues[i % hues.length]; ctx.fillRect(x, y, 6, 9); }
    const phase = Math.min(1, Math.max(0, (t - 1.2) / 1.3));
    const cx = cv.width / 2 + Math.sin(t * 5) * (1 - phase) * 90, cy = cv.height * 0.46;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(phase * Math.PI); ctx.fillStyle = "#e7eef6";
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(36, 10); ctx.lineTo(8, 4); ctx.lineTo(0, 18); ctx.lineTo(-8, 4); ctx.lineTo(-36, 10); ctx.closePath(); ctx.fill(); ctx.restore();
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  $("cel-next").onclick = () => { cancelAnimationFrame(raf); box.classList.add("hidden"); done(); };
}
function buildMenu() {
  const box = $("menu-buttons"); box.innerHTML = "";
  const sv = readSave();
  for (const b of MENU_BUTTONS) {
    const el = document.createElement("button");
    const off = false;
    if (b.id === "new") continue;   // TAP TO FLY starts a new sortie; CONTINUE stays on the opening screen
    el.type = "button"; el.className = "plate" + (b.primary ? " go" : "") + (off ? " off" : ""); el.disabled = off;
    if (b.id === "cont") { el.className = "t26-cont"; el.innerHTML = `<span>${b.label}</span>`; }   // b31: same style as the TAP TO FLY plate
    else el.innerHTML = `<i class="led"></i><span class="pt">${b.label}</span><em class="ps">${off ? "NO SAVE" : b.sub}</em>`;
    el.addEventListener("click", (e) => { e.stopPropagation(); b.run(); });
    box.appendChild(el);
  }
  const sl = $("sec-links"); sl.innerHTML = "";
  for (const b of SEC_LINKS) { const el = document.createElement("button"); el.type = "button"; el.className = "slink"; el.textContent = b.label; el.addEventListener("click", (e) => { e.stopPropagation(); b.run(); }); sl.appendChild(el); }
}
function showPanel(title, html) { snapNavBlack(); $("panel-title").textContent = title; $("panel-body").innerHTML = html; $("panel").classList.remove("hidden"); $("panel-close")?.classList.add("hidden"); document.body.classList.add("panel-open"); syncMenuNav(); fadeNavBlack(); }
function settingsPanelHtml() {
  const on = (id) => !$(id)?.classList.contains("off");
  const tod = readTod();
  const items = [
    ["music", "MUSIC", on("btn-music")],
    ["sfx", "EFFECTS", on("btn-sfx")],
    ["tilt", "TILT", on("btn-tilt")],
    ["invert", "INVERT", on("btn-invert")],
    ["look", "LOOK", on("btn-look-invert")],
    ["assist", "ASSIST", on("btn-assist")],
    ["lang", langInfo()[1].toUpperCase(), true],
    ["tod", tod === "night" ? "NIGHT" : "DAY", tod !== "night"],
  ];
  return `<div class="set-pick" id="set-pick"><div class="set-grid">${items.map(([id, label, lit]) => `<button type="button" class="set-opt${lit ? " on" : ""}" data-set="${id}">${label}</button>`).join("")}</div></div>`;
}
function bindSettingsPanel() {
  document.getElementById("set-pick")?.addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-set]");
    if (!b) return;
    const id = b.dataset.set;
    if (id === "lang") { window.__langOpen?.(true, true); return; }
    if (id === "tod") {
      writeTod(readTod() === "night" ? "day" : "night");
      const lab = $("tod-lbl"); if (lab) lab.textContent = readTod() === "night" ? "NIGHT" : "DAY";
      $("btn-tod")?.classList.toggle("off", readTod() === "night");
    } else $(id === "sfx" ? "btn-sfx" : id === "look" ? "btn-look-invert" : "btn-" + id)?.click();
    $("panel-body").innerHTML = settingsPanelHtml();
    bindSettingsPanel();
  });
}
function openSettingsPanel() {
  showPanel("SETTINGS", settingsPanelHtml());
  bindSettingsPanel();
}
$("panel-close").addEventListener("click", () => { $("panel").classList.add("hidden"); $("panel-close")?.classList.remove("hidden"); document.body.classList.remove("panel-open"); syncMenuNav(); });
$("menu-back")?.addEventListener("click", (e) => {
  e.stopPropagation();
  if (document.body.classList.contains("in-game") && $("panel")?.classList.contains("hidden") && !$("settings")?.classList.contains("open")) {
    $("exit-ask")?.classList.remove("hidden");
    return;
  }
  closeMenusHome();
});
$("menu-home")?.addEventListener("click", (e) => {
  e.stopPropagation();
  if (document.body.classList.contains("in-game") && $("panel")?.classList.contains("hidden")) {
    location.reload();
    return;
  }
  closeMenusHome();
});

// ---------- b26: language picker ----------
initLang();
{
  const btn = $("lang-btn"), list = $("lang-list"), cur = $("lang-cur");
  const render = () => {
    cur.textContent = langInfo()[1]; const l2 = document.querySelector("#btn-lang2 span"); if (l2) l2.textContent = langInfo()[1];
    list.innerHTML = "";
    for (const [code, name, flag] of LANGS) {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.code = code; b.setAttribute("role", "option"); b.className = code === getLang() ? "on" : "";
      b.innerHTML = `<span class="fl">${flag}</span><span class="nm"></span>`; b.querySelector(".nm").textContent = name; b.dir = "auto";
      list.appendChild(b);
    }
  };
  const open = (v, fromSettings) => { list.classList.toggle("float", !!(v && fromSettings)); if (v && fromSettings) document.body.appendChild(list); else if (list.parentNode !== btn.parentNode) btn.parentNode.appendChild(list); list.classList.toggle("hidden", !v); btn.setAttribute("aria-expanded", v ? "true" : "false"); if (v) { const on = list.querySelector(".on"); if (on) list.scrollTop = Math.max(0, on.offsetTop - 60); } };
  btn.addEventListener("click", (e) => { e.stopPropagation(); window.__langTapGuard?.(); open(list.classList.contains("hidden")); });
  list.addEventListener("click", (e) => {
    e.stopPropagation(); window.__langTapGuard?.();
    const b = e.target.closest("button[data-code]"); if (!b) return;
    setLang(b.dataset.code); render(); open(false); audio.click?.();
  });
  document.addEventListener("pointerdown", (e) => { if (!list.classList.contains("hidden") && !e.target.closest("#lang-list, #lang-btn, #btn-lang2")) { open(false); window.__langTapGuard?.(); } }, true);
  render();
  window.__langRender = render; window.__langOpen = open;
}
buildMenu(); applyDom(); watchDom();
game.attachWeaponCam($("wcam-c"));
window.__jet.game = game; window.__jet.previewResolution = () => { pixelRatio = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(pixelRatio); onResize(); }; window.__jet.audio = audio;

// ---------- start / levels ----------
async function launch(n, fromTap, sv) {
  if (state === "loading") return;
  state = "loading";
  levelNo = n; saveLevelNo(n);
  document.body.classList.remove("tp-a", "tp-b", "tp-c", "preview", "rolling"); previewOn = false; game.titleOff();
  $("results").classList.add("hidden"); $("pause").classList.add("hidden"); $("resume").classList.add("hidden"); $("crash").classList.add("hidden");
  liveLoad = !!(!sv && preload && preload.n === n && preloadReady);
  let p = !sv && preload && preload.n === n ? preload : null;
  if (p && n === 1 && p.level?.run?.time === "night") { game.quit(); p = null; preload = null; }
  { const want = buildLevel(n); if (p && (p.level?.run?.time !== want.run?.time || p.level?.run?.weather !== want.run?.weather || p.level?.place?.name !== want.place?.name)) { game.quit(); p = null; preload = null; } }
  if (!p) { game.quit(); p = startPreload(n, sv ? { ...sv.run, planet: PLANETS[sv.run.planetKey] } : undefined); } // every launch rolls a new random world
  loading.hide();
  $("loading").classList.add("hidden");
  $("loading").classList.toggle("live", liveLoad);
  if (!sv) saveScene(p.level.run);
  loading.set(lastProg, lastText);
  const ok = await p.promise;
  preload = null;
  if (!ok) { loading.set(1, "Could not load the map. Check your connection and tap PLAY again."); state = "title"; document.body.classList.add("tp-c"); setTimeout(() => loading.hide(), 2200); preload = null; return; }
  const L = game.level();
  $("hud-level").textContent = `LEVEL ${n}`;
  const nightOn = L.time === "night";
  document.body.classList.toggle("nv-on", nightOn);
  $("hud-world").textContent = runLabel(L.run);
  document.body.classList.remove("on-title"); document.body.classList.add("in-game", "gl-ready");
  { const nb = $("nav-black"); if (nb) { nb.classList.remove("snap", "fade"); nb.style.opacity = "0"; nb.style.pointerEvents = "none"; } }
  try { hud.resize(); } catch { /* ignore */ }
  $("screen-title").classList.add("hidden");
  try { audio.playTrack("techno", { seed: L.run?.seed }); } catch (e) { console.warn("launch audio", e); }
  try { controls.calibrate(); controls.resetLook(); controls.setEnabled(true); } catch (e) { console.warn("launch controls", e); }
  ensureHotas();
  fadeNavBlack();
  syncMenuNav();
  try { localStorage.setItem("jet-view", "chase"); game.setView("chase"); } catch { /* ignore */ }
  try { localStorage.removeItem("jet-craft"); localStorage.removeItem("jet-craft-pick"); localStorage.removeItem("jet-roadster"); } catch { /* ignore */ }
  try {
    const qCraft = new URLSearchParams(location.search).get("craft");
    const sess = sessionStorage.getItem("jet-craft-session");
    if (qCraft) game.setCraft?.(qCraft);
    else if (sess) game.setCraft?.(sess);
    else game.deployLevelCraft?.();
  } catch (e) { console.warn(e); }
  window.__applyThrottle?.(parseFloat(document.getElementById('thr').style.getPropertyValue('--t')) || 0.58);
  game.setTime(0);   // b26: no time limit - the run ends when the lives are gone
  game.setScore(sv ? sv.score : carryScore);
  game.dbg.setLives(carryLives);
  if (sv?.snap) { try { game.restoreSnap(sv.snap); } catch { /* ignore */ } }
  window.__settingsOpen?.(false);
  game.start(); try { controls.calibrate(); } catch { /* ignore */ }   // b35: tilt neutral = how the phone is held at launch
  { const b = $("lvl-banner"), lv = game.level?.() || {}, ob = (lv.objectives || []).map((o) => o.label).filter(Boolean)[0] || "Destroy the enemy";   // b34: clear level goal
    $("lvl-b1").textContent = `LEVEL ${n}`; $("lvl-b2").textContent = ob.toUpperCase() + ((n % 5 === 0) ? " · BOSS!" : "");
    b.classList.add("hidden"); }

  { const lt = $("lvl-title"); lt.querySelector("b").textContent = `LEVEL ${n}`; lt.querySelector("em").textContent = (game.level().title || "").replace(/^\d+\.\s*/, "").toUpperCase(); lt.classList.remove("show"); void lt.offsetWidth; lt.classList.add("show"); }
  state = "playing";
  liveLoad = false; $("loading").classList.remove("live");
  loading.hide();
}
function play(sv) {
  // single first tap: unlock audio, ask for motion permission (iOS), calibrate neutral, start.
  try { audio.unlock(); } catch (e) { console.warn("audio unlock", e); }
  try { controls.startTiltIfAllowed(); } catch (e) { console.warn("tilt", e); }   // never asks for motion permission here: only the TILT toggle does
  if (!sv) { carryScore = 0; carryLives = 5; }
  launch(sv ? sv.n : levelNo, true, sv);   // title preload is reused only when it is already a daylight/dusk scene
}

function onLevelEnd(r) {
  state = "results";
  audio.stopEngine(); controls.setEnabled(false);
  clearSave();
  const n = levelNo;
  const won = r.reason === "complete";   // survived the 3 minutes
  $("res-title").textContent = won ? `WIN LEVEL ${n}` : "GAME OVER";
  const stars = won ? Math.max(1, Math.min(5, r.stars || 1)) : 0;
  $("res-stars").textContent = won ? "★".repeat(stars) + "☆".repeat(5 - stars) : "";
  $("res-sub").textContent = won ? `Score ${r.score} · next: level ${n + 1}` : `Score ${r.score} · reached level ${n}`;
  const k = r.stats.kills || {};
  const rows = Object.entries(k).map(([a, c]) => `${c} ${a === "jet" ? "planes" : a === "base" ? "base buildings" : a + "s"}`);
  $("res-list").textContent = rows.length ? rows.join(" · ") : "";
  let next;
  if (won) { audio.win(); next = n + 1; saveLevelNo(next); carryScore = r.score; carryLives = game.dbg.lives(); }
  else { audio.lose(); carryLives = 5; next = 1; saveLevelNo(1); carryScore = 0; }
  $("res-btn-label").textContent = won ? "NEXT LEVEL" : "NEW GAME";
  $("res-btn").onclick = () => launch(next);
  setTimeout(() => { if (state === "results" && !preload) startPreload(next); }, 1800);
  // b34 arcade flow: level complete auto-advances; game over offers instant CONTINUE on the same level
  clearInterval(window.__resCd); const cdEl = $("res-count"), b2 = $("res-btn2"); b2.hidden = true; cdEl.textContent = "";
  $("results").classList.toggle("won", won); $("results").classList.toggle("lost", !won);
  if (won && (n % 5 === 0 || n >= 999)) {
    const total = starTotal(stars);
    $("results").classList.add("hidden");
    showCelebration({ giant: n >= 999, stars, total }, () => { if (n >= 999) showHighScores(r.score, () => launch(1), n); else launch(next); });
    return;
  }
  if (won) { $("results").classList.remove("hidden"); let c = 6; cdEl.textContent = `Next level in ${c}`; window.__resCd = setInterval(() => { if (state !== "results") return clearInterval(window.__resCd); if (--c <= 0) { clearInterval(window.__resCd); launch(next); } else cdEl.textContent = `Next level in ${c}`; }, 1000); return; }
  if (!won) {
    $("results").classList.remove("hidden"); $("res-title").textContent = "SHOT DOWN";
    $("res-btn-label").textContent = "RETRY LEVEL"; carryLives = 5; carryScore = 0;
    $("res-btn").onclick = () => { clearInterval(window.__resCd); saveLevelNo(n); launch(n); };
    try {
      const best = Math.max(r.score, parseInt(localStorage.getItem("jet-best") || "0", 10) || 0);
      localStorage.setItem("jet-best", String(best));
      const frac = Math.max(0, Math.min(1, r.frac || 0));
      $("res-sub").innerHTML = `Score ${r.score} · best ${best}<div class="retry-bar"><i style="width:${Math.round(frac * 100)}%"></i></div><small>Mission progress ${Math.round(frac * 100)}% — one more run</small>`;
    } catch { /* ignore */ }
    b2.hidden = false; $("res-btn2-label").textContent = "SAVE SCORE";
    b2.onclick = () => { clearInterval(window.__resCd); $("results").classList.add("hidden"); showHighScores(r.score, () => { $("results").classList.remove("hidden"); $("res-btn-label").textContent = "NEW GAME"; $("res-btn").onclick = () => launch(1); b2.hidden = true; }); };
    let c = 9; cdEl.textContent = `Continue? ${c}`; window.__resCd = setInterval(() => { if (state !== "results") return clearInterval(window.__resCd); if (--c <= 0) { clearInterval(window.__resCd); cdEl.textContent = ""; } else cdEl.textContent = `Continue? ${c}`; }, 1000);
    return;
  }
  {
    $("results").classList.remove("hidden"); $("res-btn-label").textContent = "ENTER HIGH SCORE";
    $("res-btn").onclick = () => { $("results").classList.add("hidden"); showHighScores(r.score, () => { $("results").classList.remove("hidden"); $("res-btn-label").textContent = "NEW GAME"; $("res-btn").onclick = () => launch(1); }, n); };
  }
}

// ---------- arcade high scores: top 10, 5-letter name entry, saved in localStorage (jet-scores-v1) ----------
const SCORE_KEY = "jet-scores-v1";
function loadScores() {
  try {
    const v = JSON.parse(localStorage.getItem(SCORE_KEY));
    if (v && Array.isArray(v.list)) {
      const seen = new Set();
      v.list = v.list.filter((e) => { const k = `${e.n}|${e.s}|${e.lv || 1}`; if (seen.has(k)) return false; seen.add(k); return true; });
      return v;
    }
  } catch { /* ignore */ }
  return { list: [], last: "ACE" };
}
// Build 15: endless leaderboard (every score kept). Entry is prefilled with the last name; CLEAR NAME wipes it; OK saves,
// then the list scrolls to your rank and highlights it. TOP jumps to #1, HOME returns to the starting page.
function showHighScores(score, done, lv = 1) {
  const box = $("hs"), card = box.querySelector(".hs-card"), data = loadScores(), wrap = $("hs-wrap");
  const hsTitle = box.querySelector(".hs-title"); if (hsTitle) hsTitle.innerHTML = `<small>X-JET COMMAND · ${starTotal()} STARS</small>HIGH SCORES`;
  const entering = score > 0;
  if (!entering && !data.list.length) { done(); return; }
  let mine = null;
  const CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .-";
  let letters = (data.last || "ACE").toUpperCase().padEnd(6, " ").slice(0, 6).split("");
  let cur = 0, finished = false;
  const esc = (t) => String(t).replace(/[<>&"]/g, "");
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const dstr = (t) => { if (!t) return ""; const d = new Date(t); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getFullYear()).slice(2)}`; };
  const renderList = () => {
    if (!data.list.length) { $("hs-list").innerHTML = `<li class="empty">NO RECORDS ON FILE</li>`; return; }
    $("hs-list").innerHTML = data.list.map((e, i) => `<li class="${e === mine ? "me" : ""}${i < 3 ? " top" + (i + 1) : ""}"><span>${i + 1}</span><em>${esc(e.n.trim() || "-----")}</em><i>L${e.lv || 1}</i><b>${fmt(e.s)}</b><u>${dstr(e.d)}</u></li>`).join("");
  };
  const renderEntry = () => {
    $("hs-entry").innerHTML = letters.map((c, i) => `<div class="hs-slot${i === cur ? " on" : ""}" data-i="${i}"><button type="button" data-d="1" aria-label="up">&#9650;</button><b>${c === " " ? "&nbsp;" : c}</b><button type="button" data-d="-1" aria-label="down">&#9660;</button></div>`).join("");
  };
  const jumpTop = () => wrap.scrollTo({ top: 0, behavior: "smooth" });
  const jumpMine = (smooth) => {
    const el = $("hs-list").querySelector("li.me"); if (!el) return;
    const top = el.offsetTop - (wrap.clientHeight - el.offsetHeight) / 2;
    wrap.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "auto" });
  };
  const toList = () => { card.classList.remove("entry"); $("hs-new").classList.add("hidden"); $("hs-btn").classList.remove("hidden"); renderList(); wrap.scrollTop = 0; setTimeout(() => jumpMine(true), 250); };
  const commit = () => {
    if (!entering || mine) return;
    const name = letters.join("").trim().toUpperCase() || "-----";
    mine = { n: name, s: score, d: Date.now(), lv };
    if (!data.list.some((e) => e.n === name && e.s === score && (e.lv || 1) === lv)) data.list.push(mine);
    else mine = data.list.find((e) => e.n === name && e.s === score && (e.lv || 1) === lv);
    data.list.sort((a, b) => b.s - a.s); if (data.list.length > 20000) data.list.length = 20000;
    if (name !== "-----") data.last = name;
    try { localStorage.setItem(SCORE_KEY, JSON.stringify(data)); } catch { /* storage full or blocked: keep playing */ }
    toList();
  };
  const leave = () => { if (finished) return; finished = true; box.classList.add("hidden"); window.removeEventListener("keydown", keyH, true); };
  const finish = () => { leave(); done(); };
  const keyH = (e) => {
    if (box.classList.contains("hidden")) return;
    if (!card.classList.contains("entry")) { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); finish(); } return; }
    const k = e.key;
    if (k === "Enter") commit();
    else if (k === "Backspace") { letters[cur] = " "; cur = Math.max(0, cur - 1); renderEntry(); }
    else if (k === "ArrowLeft") { cur = Math.max(0, cur - 1); renderEntry(); }
    else if (k === "ArrowRight") { cur = Math.min(5, cur + 1); renderEntry(); }
    else if (k === "ArrowUp" || k === "ArrowDown") { const i = CH.indexOf(letters[cur]); letters[cur] = CH[(i + (k === "ArrowUp" ? 1 : -1) + CH.length) % CH.length]; renderEntry(); }
    else if (k.length === 1 && /[a-zA-Z0-9]/.test(k)) { letters[cur] = k.toUpperCase(); cur = Math.min(5, cur + 1); renderEntry(); }
    else return;
    e.preventDefault(); e.stopPropagation();
  };
  $("hs-score").textContent = fmt(score);
  card.classList.toggle("entry", entering);
  $("hs-new").classList.toggle("hidden", !entering);
  $("hs-btn").classList.toggle("hidden", entering);
  if (entering) renderEntry(); else renderList();
  $("hs-entry").onclick = (e) => {
    const slot = e.target.closest(".hs-slot"); if (!slot) return;
    cur = +slot.dataset.i; const btn = e.target.closest("button");
    if (btn) { const i = CH.indexOf(letters[cur]); letters[cur] = CH[(i + +btn.dataset.d + CH.length) % CH.length]; }
    renderEntry();
  };
  $("hs-clear").onclick = () => { letters = [" ", " ", " ", " ", " ", " "]; cur = 0; renderEntry(); };
  $("hs-ok").onclick = commit; $("hs-btn").onclick = finish; $("hs-top").onclick = jumpTop;
  $("hs-home").onclick = () => { leave(); location.href = location.pathname; };
  window.addEventListener("keydown", keyH, true);
  setTimeout(() => box.classList.remove("hidden"), 700);
}

// ---------- throttle lever (under the view toggle): drag up = faster ----------
{
  const track = $("thr-track"); let thr = 0.58;
  try { const v = parseFloat(localStorage.getItem("jet-throttle")); if (v >= 0 && v <= 1) thr = v; } catch { /* ignore */ }
  const apply = (v, save) => { thr = Math.max(0, Math.min(1, v)); game.setThrottle(thr); $("thr").style.setProperty("--t", thr.toFixed(3)); if (save) { try { localStorage.setItem("jet-throttle", thr.toFixed(2)); } catch { /* ignore */ } } };
  const fromY = (y) => { const r = (track && track.getBoundingClientRect().height > 8 ? track : $("thr")).getBoundingClientRect(); return 1 - (y - r.top) / Math.max(1, r.height); };
  let drag = false, dragId = null;
  const thrEl = $("thr");
  if (thrEl) {
  const beginThr = (id, y) => { drag = true; dragId = id; apply(fromY(y)); };
  const moveThr = (id, y) => { if (drag && (dragId == null || id === dragId)) apply(fromY(y)); };
  const endThr = (id) => { if (drag && (dragId == null || id === dragId)) { drag = false; dragId = null; apply(thr, true); } };
  thrEl.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") return; e.stopPropagation(); try { thrEl.setPointerCapture(e.pointerId); } catch { /* ignore */ } beginThr("p" + e.pointerId, e.clientY); });
  thrEl.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; if (drag) { e.stopPropagation(); moveThr("p" + e.pointerId, e.clientY); } });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) thrEl.addEventListener(t, (e) => { if (e.pointerType === "touch") return; endThr("p" + e.pointerId); });
  thrEl.addEventListener("touchstart", (e) => { for (const t of e.changedTouches) beginThr("t" + t.identifier, t.clientY); if (e.cancelable) e.preventDefault(); e.stopPropagation(); }, { passive: false });
  window.addEventListener("touchmove", (e) => { if (!drag) return; for (const t of e.changedTouches) if ("t" + t.identifier === dragId) { moveThr(dragId, t.clientY); if (e.cancelable) e.preventDefault(); } }, { passive: false });
  for (const n of ["touchend", "touchcancel"]) window.addEventListener(n, (e) => {
    for (const t of e.changedTouches) endThr("t" + t.identifier);
    if (drag && dragId && String(dragId).startsWith("t")) {
      const want = String(dragId).slice(1);
      let alive = false;
      for (const t of e.touches || []) if (String(t.identifier) === want) alive = true;
      if (!alive || !e.touches || e.touches.length === 0) endThr(dragId);
    }
  }, { passive: false, capture: true });
  window.addEventListener("blur", () => { if (drag) endThr(dragId); });
  window.addEventListener("pointercancel", (e) => { if (drag && e.pointerType === "touch") endThr(dragId); }, true);
  window.addEventListener("keydown", (e) => { if (e.key === "w" || e.key === "W") apply(thr + 0.08, true); if (e.key === "q" || e.key === "Q") apply(thr - 0.08, true); });
  window.__applyThrottle = apply;
  apply(thr);
  game.onReady = () => game.setThrottle(thr);
  }
}

// ---------- camera: CAM toggles chase / first-person cockpit ----------
{
  const camBtn = $("btn-cam");
  let camT = 0;
  const flipCam = (e) => {
    e?.preventDefault?.(); e?.stopPropagation?.();
    if (state !== "playing") return;
    const now = performance.now(); if (now - camT < 280) return; camT = now;
    const next = game.view() === "cockpit" ? "chase" : "cockpit";
    game.setView(next);
    if (camBtn) camBtn.textContent = next === "cockpit" ? "CHASE" : "CAM";
  };
  camBtn?.addEventListener("pointerup", flipCam);
  camBtn?.addEventListener("click", flipCam);
}

// ---------- pause when the tab is hidden ----------
function goBackground() { audio.hold(); writeSave(); if (state === "playing") { state = "paused"; game.pause(); controls.setEnabled(false); $("resume").classList.remove("hidden"); } }
document.addEventListener("visibilitychange", () => { if (document.hidden) goBackground(); });
window.addEventListener("pagehide", goBackground);
// CONT / NEW must always work: change game state first, audio afterwards in try/catch (iOS audio calls can throw or hang)
let _rsT = 0; const rsOnce = () => { const n = performance.now(); if (n - _rsT < 500) return false; _rsT = n; return true; };
const safe = (fn) => { try { const r = fn(); if (r && r.catch) r.catch(() => {}); } catch (e) { console.warn(e); } };
function doCont(e) { e?.preventDefault?.(); if (!rsOnce()) return; $("resume").classList.add("hidden"); state = "playing"; safe(() => { game.resume(); controls.setEnabled(true); controls.calibrate(); }); safe(() => audio.release()); safe(() => audio.unlock()); safe(() => audio.startEngine()); }
function doNew(e) { e?.preventDefault?.(); if (!rsOnce()) return; $("resume").classList.add("hidden"); clearSave(); state = "title"; safe(() => audio.release()); safe(() => audio.unlock()); safe(() => play()); }
for (const [id, fn] of [["rs-cont", doCont], ["rs-new", doNew]]) { $(id).addEventListener("pointerup", fn); $(id).addEventListener("click", fn); }
$("pause-btn").addEventListener("click", () => { $("pause").classList.add("hidden"); state = "playing"; game.resume(); controls.calibrate(); });

// ---------- resize ----------
function syncVisualViewport() {
  const vv = window.visualViewport;
  const top = vv ? vv.offsetTop : 0;
  const h = vv ? vv.height : innerHeight;
  const bottom = Math.max(0, innerHeight - (top + h));
  const root = document.documentElement;
  root.style.setProperty("--vv-top", top + "px");
  root.style.setProperty("--vv-bottom", bottom + "px");
  root.style.setProperty("--vvh", h + "px");
}
function onResize() {
  syncVisualViewport();
  const w = Math.round(innerWidth || document.documentElement.clientWidth || 1);
  const h = Math.round(innerHeight || document.documentElement.clientHeight || 1);
  renderer.setSize(w, h, false);
  const cv = renderer.domElement;
  if (cv) { cv.style.width = "100%"; cv.style.height = "100%"; cv.style.left = "0"; cv.style.top = "0"; }
  hud.resize();
}
window.addEventListener("resize", onResize);
window.addEventListener("orientationchange", () => setTimeout(onResize, 250));
if (window.visualViewport) {
  visualViewport.addEventListener("resize", onResize);
  visualViewport.addEventListener("scroll", onResize);
}
syncVisualViewport();

// ---------- loop (adaptive resolution) ----------
let liveLoad = false, previewOn = false, saveT = 0, last = performance.now(), fpsAcc = 0, fpsN = 0, slowT = 0;
const hudCv = document.getElementById("hud-canvas");
const rainCv = $("rain-canopy"), rain2d = createRain2D(rainCv); let lastKc = 0, inCloudS = false;
// b23: one-time hint the first time each control is used
const HINTS = { stick: "Drag the stick: a small push = gentle turn, a full push = hard turn", gun: "Hold GUN to shoot. Let go to stop", missile: "MISSILE: tap to fire at the locked target", bomb: "BOMB: drops on the orange TGT marker. Fly over the target", tgt: "SWITCH picks the next target. You can also tap a target" };
let hintsSeen = {}; try { hintsSeen = JSON.parse(localStorage.getItem("jet-hints") || "{}") || {}; } catch { /* ignore */ }
let hintTO = 0;
window.addEventListener("jet-ctl", (e) => {
  const k = e.detail; if (state !== "playing" || !HINTS[k] || hintsSeen[k]) return;
  hintsSeen[k] = 1; try { localStorage.setItem("jet-hints", JSON.stringify(hintsSeen)); } catch { /* ignore */ }
  const h = $("hint"); if (!h) return; h.textContent = HINTS[k]; h.classList.add("on"); clearTimeout(hintTO); hintTO = setTimeout(() => h.classList.remove("on"), 3200);
});
function frame(now) {
  requestAnimationFrame(frame);
  try {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try { tickStyle(now / 1000); } catch { /* ignore */ }
    if (rainCv && state !== "playing" && rainCv.style.opacity !== "0") rainCv.style.opacity = "0";
    if (hudCv) { const hv = (state === "playing" || state === "paused" || state === "results") ? "" : "hidden"; if (hudCv.style.visibility !== hv) { hudCv.style.visibility = hv; if (hv) hud.clear?.(); } }   // no gameplay markers on the menu / loading screens
    if (state === "playing") {
      try { game.update(dt); } catch (e) { if (!window.__updErr) { window.__updErr = 1; console.warn("b65 update guard", e); } }   // b65: a bad tick never skips the render
      try { game.render(); } catch (e) { if (!window.__rndErr) { window.__rndErr = 1; console.warn("b93 render guard", e); } }
      ensureHotas();
      fadeNavBlack();
      const nb = $("nav-black"); if (nb) { nb.classList.remove("snap"); nb.style.opacity = "0"; nb.style.pointerEvents = "none"; }
      if ((saveT += dt) > 4) { saveT = 0; try { writeSave(); } catch { /* ignore */ } }
      try {
        const hs = game.hudState(); hud.draw(hs, dt);
        const wx = game.weather(), spd = hs.player ? hs.player.speed : 150;
        rain2d.update(dt, wx === "rain" || wx === "storm" ? 1 : 0, game.view(), spd);
        const kc = game.killCount(); if (kc !== lastKc) { lastKc = kc; const k = $("hud-kl"); if (k) k.textContent = String(kc); }
        const ci = game.cloudIn(); if (ci > 0.35 && !inCloudS) { inCloudS = true; try { audio.whoosh(); } catch { /* ignore */ } } else if (ci < 0.12) inCloudS = false;
      } catch (e) { if (!window.__hudErr) { window.__hudErr = 1; console.warn("b93 hud guard", e); } }
      fpsAcc += dt; fpsN++;
      if (fpsAcc > 2) {
        const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
        window.__b82fps = fps;
        if (fps < 46 && pixelRatio > 1.25) { if (++slowT >= 2) { pixelRatio = Math.max(1.25, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); onResize(); slowT = 0; } }
        else slowT = 0;
      }
    } else if (state === "title") {
      if (previewOn || preloadReady) {
        try { game.titleFrame(dt); } catch (e) { if (!window.__titleErr) { window.__titleErr = 1; console.warn("b93 title guard", e); } }
        if (!document.body.classList.contains("gl-ready")) document.body.classList.add("gl-ready");
      }
    } else if (state === "loading" && liveLoad) {
      try { game.render(); } catch { /* ignore */ }
    } else if (state === "paused" || state === "results") {
      try { game.render(); } catch { /* ignore */ }
    }
  } catch (e) { if (!window.__frameErr) { window.__frameErr = 1; console.warn("b93 frame guard", e); } }
}
requestAnimationFrame(frame);

// start loading the first level right away; the opening screen shows only the logo until it is ready
{
  const body = document.body;
  body.classList.add("title-ready");
  let sceneHist = [], sceneIdx = -1;
  const forced = /[?&](time|planet|place|weather|season)=/.test(location.search);
  const p0 = startPreload(levelNo, forced ? undefined : titleRun("f35"));
  p0.promise.then((ok) => { preloadReady = ok; });
  const t0 = performance.now();
  function setArtFor(jet) { const A = TITLE_ART[jet] || TITLE_ART.viper, s = document.documentElement.style, u = `url("${new URL("img/art/" + A.img, location.href).href}")`; s.setProperty("--title-p", u, "important"); s.setProperty("--title-l", `url("${new URL("img/art/" + A.img.replace(".jpg", "_l.jpg"), location.href).href}")`, "important"); }   // b33/b35
  setArtFor("f35"); setTimeout(() => { for (const k of TITLE_JETS) { const im = new Image(); im.src = "img/art/" + TITLE_ART[k].img.replace(".jpg", innerWidth > innerHeight ? "_l.jpg" : ".jpg"); } }, 2500);
  const CRAFT_ERAS = [
    { id: "jet", era: "MODERN", name: "X-JET STEALTH" },
    { id: "wright", era: "1903", name: "WRIGHT FLYER" },
    { id: "warbird", era: "WW2", name: "VINTAGE FIGHTER" },
    { id: "chopper", era: "CAS", name: "ATTACK HELI" },
    { id: "roadster", era: "ROCKET", name: "TESLA ROADSTER" },
    { id: "spacecraft", era: "ORBIT", name: "SPACEPLANE" },
  ];
  function currentCraft() {
    try { return sessionStorage.getItem("jet-craft-session") || new URLSearchParams(location.search).get("craft") || "jet"; } catch { return "jet"; }
  }
  function openSceneJet(e) {
    e?.preventDefault?.(); e?.stopPropagation?.();
    const n = performance.now();
    if (n - (openSceneJet.at || 0) < 280) return;
    openSceneJet.at = n;
    const cur = currentCraft();
    const thumbs = {
      jet: `<svg viewBox="0 0 120 64" aria-hidden="true"><path d="M10 36 L46 30 L78 18 L112 32 L78 36 L50 46 Z" fill="#c9d3de"/><path d="M46 30 L58 14 L70 30" fill="#8a97a6"/></svg>`,
      wright: `<svg viewBox="0 0 120 64" aria-hidden="true"><rect x="18" y="28" width="84" height="6" fill="#d8c39a"/><rect x="28" y="20" width="64" height="4" fill="#efe2c4"/><path d="M56 34 L64 48 L52 48 Z" fill="#b08958"/></svg>`,
      warbird: `<svg viewBox="0 0 120 64" aria-hidden="true"><path d="M12 34 L50 30 L86 22 L110 32 L84 36 L48 44 Z" fill="#8f9a62"/><circle cx="96" cy="32" r="4" fill="#2a2e22"/></svg>`,
      chopper: `<svg viewBox="0 0 120 64" aria-hidden="true"><ellipse cx="58" cy="34" rx="28" ry="10" fill="#6d7a58"/><rect x="18" y="22" width="84" height="3" fill="#cfd6c4"/><rect x="82" y="32" width="22" height="3" fill="#9aa38c"/></svg>`,
      roadster: `<svg viewBox="0 0 120 64" aria-hidden="true"><path d="M8 40 L28 28 L78 24 L108 34 L112 42 L18 46 Z" fill="#f3f1ea"/><path d="M34 28 C48 16 78 16 90 28 L86 34 L40 34 Z" fill="#c8922a"/><circle cx="36" cy="46" r="7" fill="#1a1d22"/><circle cx="92" cy="46" r="7" fill="#1a1d22"/></svg>`,
      spacecraft: `<svg viewBox="0 0 120 64" aria-hidden="true"><path d="M16 40 L60 16 L104 40 L60 48 Z" fill="#d7e6f5"/><path d="M60 16 L68 40 L52 40 Z" fill="#7aa0c8"/></svg>`,
    };
    const craftTags = { jet: "STEALTH AIR FRAME", wright: "FIRST POWERED FLIGHT", warbird: "WW2 PROP FIGHTER", chopper: "CLOSE AIR SUPPORT", roadster: "ROCKET ROADSTER", spacecraft: "ORBITAL SPACEPLANE" };
    const sceneThumb = {
      island: "linear-gradient(180deg,#7ec8e8,#2f7a4a 62%,#1d4d78)",
      desert: "linear-gradient(180deg,#f0c27a,#c4843a 55%,#6a8f4a)",
      city: "linear-gradient(180deg,#8ec4e8,#6a7c90 50%,#3a4654)",
      citynight: "linear-gradient(180deg,#12183a,#1a2458 50%,#0a1024)",
      carrier: "linear-gradient(180deg,#1a2430,#243848 55%,#0c141c)",
      xitropolin: "linear-gradient(180deg,#8ec4e8,#c2b280 58%,#3a6a88)",
    };
    const cards = CRAFT_ERAS.map((c) => `<button type="button" class="era-card sj-card${c.id === cur ? " on" : ""}" data-craft="${c.id}"><i class="sj-thumb">${thumbs[c.id] || ""}</i><small>${c.era}</small><b>${c.id === "roadster" ? "2026 TESLA ROADSTER ROCKET" : c.name}</b><em>${craftTags[c.id] || c.era}</em></button>`).join("");
    const curScene = readScenePreset() || "island";
    const scenes = SCENE_PRESETS.map((s) => `<button type="button" class="era-terrain sj-card${s.id === curScene ? " on" : ""}" data-scene="${s.id}"><i class="sj-thumb" style="background:${sceneThumb[s.id] || "#243040"}"></i><b>${s.name}</b><em>${s.tag || ""}</em></button>`).join("");
    showPanel("SCENE & JET", `<div class="era-pick sj-pick" id="era-pick"><div class="era-head"><b>SCENE &amp; JET</b></div><div class="sj-tabs"><button type="button" class="sj-tab on" data-tab="scenes">SCENES</button><button type="button" class="sj-tab" data-tab="aircraft">AIRCRAFT</button></div><div class="sj-panel" data-panel="scenes"><div class="era-terrains sj-grid" id="era-terrains">${scenes}</div></div><div class="sj-panel hidden" data-panel="aircraft"><div class="era-grid sj-grid">${cards}</div></div><button type="button" class="sj-fly" id="era-fly">FLY NOW</button></div>`);
    const close = () => { $("panel").classList.add("hidden"); document.body.classList.remove("panel-open"); syncMenuNav(); };
    document.getElementById("era-pick")?.addEventListener("click", (ev) => {
      const tabBtn = ev.target.closest("button[data-tab]");
      const sceneBtn = ev.target.closest("button[data-scene]");
      const craftBtn = ev.target.closest("button[data-craft]");
      const flyBtn = ev.target.closest("#era-fly");
      if (tabBtn) {
        document.querySelectorAll("#era-pick .sj-tab").forEach((b) => b.classList.toggle("on", b === tabBtn));
        document.querySelectorAll("#era-pick .sj-panel").forEach((p) => p.classList.toggle("hidden", p.dataset.panel !== tabBtn.dataset.tab));
        return;
      }
      if (sceneBtn) {
        writeScenePreset(sceneBtn.dataset.scene);
        if (sceneBtn.dataset.scene === "citynight" || sceneBtn.dataset.scene === "carrier") writeTod("night");
        else writeTod("day");
        document.querySelectorAll("#era-pick .era-terrain").forEach((b) => b.classList.toggle("on", b.dataset.scene === sceneBtn.dataset.scene));
        return;
      }
      if (craftBtn) {
        const id = craftBtn.dataset.craft;
        try { sessionStorage.setItem("jet-craft-session", id); } catch { /* ignore */ }
        if (id === "roadster") writeScenePreset("xitropolin");
        game.setCraft?.(id);
        document.querySelectorAll("#era-pick .era-card").forEach((b) => b.classList.toggle("on", b.dataset.craft === id));
        return;
      }
      if (flyBtn) {
        ev.preventDefault();
        snapNavBlack();
        close();
        (async () => {
          try { await reroll(1); } catch { /* ignore */ }
          for (let i = 0; i < 80 && !(preloadReady && state === "title"); i++) await new Promise((r) => setTimeout(r, 100));
          if (preloadReady && state === "title") { clearSave(); play(); }
        })();
      }
    });
  }
  const pickScene = (e) => openSceneJet(e);
  $("scene-label")?.addEventListener("pointerup", pickScene);
  $("scene-label")?.addEventListener("click", pickScene);
  const setLabel = () => { const r = preload?.level?.run; if (r) setArtFor(r.jet); document.body.classList.toggle("nv-on", r?.time === "night"); const jn = JET_TYPES[r?.jet]?.name || "", j0 = jn.split(" ")[0]; $("scene-label").textContent = r ? `${r.place?.name || runLabel(r)} · ${/\d/.test(j0) ? j0 : jn}`.toUpperCase() : "";   /* b72: sync green night-vision preview on title screen */ };
  // dir 0 / 1: a new random scene; -1: step back to the previous scene; swiping left/right on the menu calls this
  async function reroll(dir = 0) {
    if (state !== "title" || body.classList.contains("rolling")) return;
    let run0;
    if (dir < 0) { if (sceneIdx <= 0) return; sceneIdx--; run0 = sceneHist[sceneIdx]; }
    else if (sceneIdx < sceneHist.length - 1) { sceneIdx++; run0 = sceneHist[sceneIdx]; }
    body.classList.add("rolling"); previewOn = false; preloadReady = false;
    try { game.titleOff(); } catch { /* ignore */ }
    game.quit(); const cj = preload?.level?.run?.jet; let fav = null; try { fav = sessionStorage.getItem("jet-title-jet"); } catch { /* ignore */ } const nj = (fav && TITLE_JETS.includes(fav)) ? fav : TITLE_JETS[(Math.max(0, TITLE_JETS.indexOf(cj)) + 1) % TITLE_JETS.length]; try { sessionStorage.removeItem("jet-title-jet"); } catch { /* ignore */ } const p = startPreload(levelNo, run0 || titleRun(nj));
    setLabel();
    const ok0 = await Promise.all([p.promise, new Promise((r) => setTimeout(r, 700))]);
    if (state !== "title") return;
    preloadReady = !!ok0[0];
    if (!run0) { sceneHist = sceneHist.slice(0, sceneIdx + 1); sceneHist.push(p.level.run); sceneIdx = sceneHist.length - 1; }
    saveScene(p.level.run);
    setLabel(); body.classList.remove("rolling"); previewOn = true;
  }
  // Art variants follow scene changes; never reveal the rejected live/plain menu.
  let art = window.__titleArt ?? 0;   // b30: ONE art per session, chosen in <head> before first paint

  $("tap-fly").addEventListener("click", (e) => { e.stopPropagation(); if (preloadReady && state === "title") { clearSave(); play(); } });
  $("btn-title-settings")?.addEventListener("click", (e) => { e.stopPropagation(); window.__settingsOpen?.(true); });
  $("btn-reroll").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("btn-reroll").addEventListener("pointerup", pickScene);
  $("btn-reroll").addEventListener("click", pickScene);
  window.__openSceneJet = openSceneJet;
  // swipe left = next scene, swipe right = previous scene (title menu only, never starting a swipe on a button)
  { let sw = null; const T = $("screen-title");
    T.addEventListener("pointerdown", (e) => { sw = body.classList.contains("tp-c") && !e.target.closest("button") ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
    T.addEventListener("pointerup", (e) => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; const ok = Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5 && performance.now() - sw.t < 900; sw = null; if (ok) reroll(dx < 0 ? 1 : -1); }); }
  window.__ubuReroll = reroll;
  p0.promise.then(async (ok) => {
    if (state !== "title") return;
    try { $("hud-timer").textContent = timeSec ? `${Math.floor(timeSec / 60)}:00` : "0:00"; } catch { /* ignore */ }
    setLabel(); previewOn = ok; body.classList.toggle("preview", !!ok); body.classList.add("gl-live");
    if (ok) { try { game.titleFrame(0.016); } catch { /* first live frame */ } body.classList.add("gl-ready"); }
    if (ok) { sceneHist = [preload.level.run]; sceneIdx = 0; saveScene(preload.level.run); }
    body.classList.remove("tp-a", "tp-b", "tp-c");
    body.classList.add("title-ready");
  });
  // b26: TAP TO FLY (or a tap anywhere that is not a control) starts the sortie directly
  let tapGuard = 0;
  $("screen-title").addEventListener("click", (e) => {
    if (state !== "title" || !(body.classList.contains("tp-b") || body.classList.contains("tp-c") || body.classList.contains("title-ready"))) return;
    if (e.target.closest("button, #settings, #lang-btn, #lang-list, .slink, .plate, #panel, .menu-buttons, .sec-links")) return;
    if (performance.now() < tapGuard) return;
    clearSave(); play();
  });
  window.__langTapGuard = () => { tapGuard = performance.now() + 350; };
}

// test hook for the headless verification scripts
setInterval(() => { if (state === "playing" && !document.hidden) writeSave(); }, 4000);
window.addEventListener("jet-tap", (e) => { try { const d = e.detail; if (!(d && typeof d.x === "number" && game.tapSelect(d.x, d.y))) game.lockNearest(); } catch { /* ignore */ } });
window.addEventListener("keydown", (e) => { if (e.code === "KeyT" && !e.repeat) { try { game.lockNearest(); } catch { /* ignore */ } } });
$("btn-eject")?.addEventListener("click", () => game.ejectNow?.() || game.eject());
{ const h = $("eject-handles");
  if (h) {
    let y0 = 0, fired = false;
    const fire = (e) => { if (fired) return; fired = true; e?.preventDefault?.(); e?.stopPropagation?.(); h.classList.add("pull"); game.ejectNow?.(); setTimeout(() => { fired = false; h.classList.remove("pull"); }, 600); };
    const down = (e) => { e.preventDefault(); e.stopPropagation(); const p = e.touches ? e.touches[0] : e; y0 = p.clientY; try { if (e.pointerId != null) h.setPointerCapture(e.pointerId); } catch { /* ignore */ } };
    const move = (e) => { const p = e.touches ? e.touches[0] : e; if (y0 && y0 - p.clientY > 16) fire(e); };
    const end = (e) => { e?.preventDefault?.(); e?.stopPropagation?.(); y0 = 0; };
    h.addEventListener("pointerdown", down); h.addEventListener("pointermove", move); h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end);
    h.addEventListener("touchstart", down, { passive: false }); h.addEventListener("touchmove", move, { passive: false }); h.addEventListener("touchend", end, { passive: false }); h.addEventListener("touchcancel", end, { passive: false });
  }
}
function bindTap(id, fn) {
  const b = $(id); if (!b) return;
  let last = 0;
  const fire = (e) => {
    e.preventDefault(); e.stopPropagation();
    const n = performance.now();
    if (n - last < 320) return;
    last = n;
    fn();
  };
  b.addEventListener("pointerdown", fire);
  b.addEventListener("touchstart", fire, { passive: false });
}
bindTap("btn-moab", () => { try { controls.selectWeapon?.("moab"); } catch { /* ignore */ } game.dropMoab?.(); });
bindTap("btn-shield", () => { try { controls.selectWeapon?.("shield"); } catch { /* ignore */ } game.armShield?.(); });
$("btn-exit")?.addEventListener("click", (e) => { e.stopPropagation(); $("exit-ask").classList.remove("hidden"); });
$("exit-no")?.addEventListener("click", () => $("exit-ask").classList.add("hidden"));
$("exit-yes")?.addEventListener("click", () => location.reload());
$("btn-takeoff")?.addEventListener("click", () => { controls.calibrate(); game.takeoff(); });   // b31: tilt neutral = how you hold the phone at takeoff
bindTap("btn-autoland", () => game.autoLand());
{
  const chute = $("eject-status");
  const skip = (e) => { e?.preventDefault?.(); e?.stopPropagation?.(); try { game.dbg.skipEject?.(); } catch { /* ignore */ } };
  chute?.addEventListener("pointerup", skip);
  chute?.addEventListener("click", skip);
}
{
  $("btn-roll")?.remove();
}
window.addEventListener("keydown", (e) => { if (e.code === "Enter" && !e.repeat) game.takeoff(); if (e.code === "KeyL" && !e.repeat) game.autoLand(); });
window.__ubu = { goBackground, readSave, writeSave, game, controls, audio, hud, loading, state: () => state, play, launch, levelNo: () => levelNo };
// b32: version on title (V 1.<build>)
{ const e = document.getElementById("t32-ver"); if (e) e.textContent = verLabel(BUILD); }
fetch("version.json?t=" + Date.now()).then(r => r.json()).then(j => { const e = document.getElementById("t32-ver"); if (e && j && j.build) e.textContent = verLabel(j.build); }).catch(() => {});
// b32: SCENERY button = new scene + new jet; localized label
{ const L = { en:"SCENE & JET", he:"נוף ומטוס", es:"ESCENA Y AVIÓN", fr:"DÉCOR ET AVION", de:"SZENE & JET", ar:"المشهد والطائرة", ru:"СЦЕНА И САМОЛЁТ", pt:"CENÁRIO E AVIÃO", it:"SCENA E JET" };
  const up = () => { const e = document.getElementById("reroll-lbl"); if (e) e.textContent = L[(document.documentElement.lang || "en").slice(0, 2)] || L.en; };
  up(); new MutationObserver(up).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] }); }
// b33: hold LOOK BACK to glance behind (gentle bandit-behind cue lights it up)
{ const b = document.getElementById("btn-six"); if (b) { const on = (e) => { e.preventDefault(); e.stopPropagation(); controls.lookBack = true; }, off = () => { controls.lookBack = false; };
  b.addEventListener("pointerdown", on); b.addEventListener("touchstart", on, { passive: false }); b.addEventListener("pointerdown", (e) => { try { b.setPointerCapture(e.pointerId); } catch { /* ignore */ } }); for (const ev of ["pointerup", "pointercancel", "touchend", "touchcancel"]) b.addEventListener(ev, off); } }

// b34: WebGL context lost (iOS memory) -> clear message + one-tap reload instead of a black screen
renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); const d = document.createElement("div"); d.style.cssText = "position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;background:#070c12;color:#ffd36a;font:800 20px system-ui;text-align:center"; d.textContent = "Graphics reset - tap to continue"; d.id = "gl-lost"; d.onclick = () => location.reload(); document.body.appendChild(d); });
renderer.domElement.addEventListener("webglcontextrestored", () => { document.getElementById("gl-lost")?.remove(); try { onResize(); } catch { /* ignore */ } });
document.addEventListener("visibilitychange", () => {
  try { controls?._joy?.(null); } catch { /* ignore */ }
  try { if (window.__applyThrottle) window.__applyThrottle(parseFloat(document.getElementById("thr")?.style.getPropertyValue("--t") || "0.58") || 0.58, false); } catch { /* ignore */ }
});
window.addEventListener("pointercancel", () => { try { controls?._joy?.(null); } catch { /* ignore */ } }, true);
window.addEventListener("touchcancel", () => { try { controls?._joy?.(null); } catch { /* ignore */ } }, true);
// b35: title layout - caption + SCENE & JET live in a row directly above TAP TO FLY (flow layout, never overlaps)
(function titleRow() {
  const lab = document.getElementById("scene-label"), rr = document.getElementById("btn-reroll"), tap = document.getElementById("tap-fly");
  if (!lab || !rr || !tap) return;
  const row = document.createElement("div"); row.className = "t35-row"; const top = document.querySelector(".t26-top"); (top || tap.parentElement).append(row); row.append(lab, rr);   /* b36: caption row under the logo */
  document.body.appendChild(tap); { const al = document.getElementById("btn-autoland"), hud = document.getElementById("hud"); if (al && hud) hud.appendChild(al); }   /* b83: keep AUTO LAND on the live HUD, not inside the hidden top bar */ { const by = document.querySelector(".t26-by"), vv = document.getElementById("t32-ver"); if (by) document.body.appendChild(by); if (vv) document.body.appendChild(vv); row.prepend(rr); } /* b36: tap-fly out of transformed parent */
  document.getElementById("btn-craft")?.remove();
})();
// b35: iOS forgets motion permission each session - re-ask on the first tap if TILT was left on
addEventListener("click", () => { let pref = false; try { pref = localStorage.getItem("jet-tilt-v2") === "1"; } catch { /* ignore */ }
  if (pref && controls.needsPermission() && !controls.tiltOn()) controls.requestGyro().then((ok) => { controls.setTilt(ok); controls.calibrate(); try { syncTilt(); } catch { /* ignore */ } }); }, { once: true, capture: true });
