// Ubu HUD: round radar (top), target markers / lock / crosshair / bomb circle (2D overlay), DOM readouts.
import * as THREE from "three";
import { placeLabel } from "./labelplace.js?v=203b";
import { paintAceBar, showComboHud } from "./combat90.js?v=204a";

// V 2.39: Ace Combat / Metalstorm lock — brackets open around the contact, then shrink to hug it.
const placed = [], obs = []; let obsT = -1e9;
import { LABEL } from "./missions.js?v=48";
import { tr } from "./i18n.js?v=48";

const ALLY = "#3dff8b";
const COL = { boss:"#ff3b3b", bossweapon:"#ff8a40", jet: "#ff3b3b", tank: "#ff9c35", flak: "#ff9c35", sam: "#ff9c35", base: "#ff9c35", ship: "#bd6aff", pad: "#3dff8b", ring: "#ffe14d" };
const v = new THREE.Vector3(), _ub = new THREE.Vector3(), _dn = new THREE.Vector3();

export function createHud() {
  const cv = document.getElementById("hud-canvas");
  const ctx = cv.getContext("2d");
  const radar = document.getElementById("radar");
  const rctx = radar.getContext("2d");
  const el = (id) => document.getElementById(id);
  const $n = (id) => document.getElementById(id);
  const dom = { timer: el("hud-timer"), score: el("hud-score"), obj: el("hud-obj"), hp: el("hud-lives"), spd: el("hud-spd"), thr: el("thr-spd"), alt: el("hud-alt"), fl: el("hud-fl"), trk: el("hud-track"), alert: el("alert"), toasts: el("toasts"), flash: el("hit-flash"), low: el("low-alt"), edge: el("low-edge"),
    tlabel: el("hud-time-label"), heat: el("hud-heat"), heatRow: document.querySelector(".statrow.heat"),
    bGun: document.querySelector(".w-gun"), bMsl: document.querySelector(".w-msl"), bBomb: document.querySelector(".w-bomb") };
  let dpr = 1, W = 0, H = 0, domT = 0, radarT = 0, sweep = 0;

  function resize() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const vv = window.visualViewport;
    W = Math.round(vv ? vv.width : innerWidth); H = Math.round(vv ? vv.height : innerHeight);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const rs = radar.getBoundingClientRect().width || 120;
    radar.width = radar.height = Math.round(rs * dpr);
  }

  function project(p, cam) {
    v.copy(p).project(cam);
    const behind = v.z > 1;
    return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, behind, on: !behind && v.x > -1 && v.x < 1 && v.y > -1 && v.y < 1 };
  }

  function circle(x, y, r, color, lw = 3) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = lw + 3; ctx.strokeStyle = "rgba(0,0,0,0.85)"; ctx.stroke();
    ctx.lineWidth = lw; ctx.strokeStyle = color; ctx.stroke();
  }

  let safeProbe = null;
  function safeTopPx() {
    if (!safeProbe) {
      safeProbe = document.createElement("div");
      safeProbe.setAttribute("aria-hidden", "true");
      safeProbe.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;padding-top:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none;z-index:-1";
      document.body.appendChild(safeProbe);
    }
    const envN = parseFloat(getComputedStyle(safeProbe).paddingTop);
    const varN = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-t"));
    return Math.max(Number.isFinite(envN) ? envN : 0, Number.isFinite(varN) ? varN : 0);
  }

  function lockOuterRing(x, y, r, color) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(0,0,0,0.42)";
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function lockKindColor(t) {
    if (!t) return "#ffc45a";
    if (t.kind === "jet" || t.kind === "boss" || t.kind === "bossweapon" || t.heli) return "#ff3b3b";
    if (t.kind === "ship" || t.kind === "sub") return "#bd6aff";
    return "#ff9c35";
  }
  /** Ace Combat / Metalstorm lock: corner brackets open around the contact, then shrink to hug it. */
  function lockReticle(x, y, inner, k, locked, color, elapsed) {
    const kk = Math.max(0, Math.min(1, k));
    const ease = kk * kk * (3 - 2 * kk);
    const pulse = locked ? 1 + 0.035 * Math.sin((elapsed || 0) * 9.2) : 1;
    const hug = Math.max(12, Math.min(24, inner));
    const openR = Math.max(52, hug * 2.35 + 10);
    const r = (locked ? hug : openR + (hug - openR) * ease) * pulse;
    ctx.save();
    ctx.lineCap = "square";
    ctx.lineJoin = "miter";
    ctx.globalAlpha = 1;
    hbracket(x, y, r, color, locked ? 2.6 : 2.15);
    if (locked) {
      ctx.beginPath();
      ctx.moveTo(x - 6.5, y); ctx.lineTo(x - 2.2, y);
      ctx.moveTo(x + 2.2, y); ctx.lineTo(x + 6.5, y);
      ctx.moveTo(x, y - 6.5); ctx.lineTo(x, y - 2.2);
      ctx.moveTo(x, y + 2.2); ctx.lineTo(x, y + 6.5);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.restore();
    return r;
  }
  function lockHugPx(tg, cam, dist) {
    const vis = tg.obj ? Math.max(0.5, tg.obj.scale.x || 1) : 1;
    const span = Math.max(6.5, (tg.radius || 11) * vis * 0.72);
    const fov = ((cam && cam.fov) || 58) * Math.PI / 180;
    const px = (span / Math.max(dist, 22)) / Math.tan(fov * 0.5) * (H * 0.5);
    return Math.max(11, Math.min(26, px * 1.08 + 4.0));
  }
  function drawLockOverlay(s) {
    const cam = s.camera, P = s.player;
    const tg = (s.lockTarget && s.lockTarget.alive) ? s.lockTarget : ((s.lockCand && s.lockCand.alive) ? s.lockCand : null);
    if (!tg || !cam || !P) return;
    const pr = project(tg.pos, cam);
    const lockedNow = !!(s.lockTarget && s.lockTarget.alive && tg === s.lockTarget);
    const kNow = lockedNow ? 1 : Math.min(1, (s.lockTime || 0) / Math.max(0.2, s.lockNeed || 0.72));
    const dist = tg.pos.distanceTo(P.pos);
    const inner = lockHugPx(tg, cam, dist);
    let x = pr.x, y = pr.y;
    const padX = 28, padTop = H > W ? 132 : 78, padBot = H > W ? 168 : 84;
    const onScreen = pr.on && !pr.behind && pr.x > 22 && pr.x < W - 22 && pr.y > padTop && pr.y < H - padBot;
    const color = "#ff2a2a";
    if (!onScreen) {
      const cx = W / 2, cy = H / 2;
      let ang = Math.atan2(pr.y - cy, pr.x - cx);
      if (pr.behind) ang += Math.PI;
      x = cx + Math.cos(ang) * (W * 0.5 - padX);
      y = cy + Math.sin(ang) * (H * 0.5 - 78);
      x = Math.max(padX, Math.min(W - padX, x));
      y = Math.max(padTop, Math.min(H - padBot, y));
      threatPip(x, y, ang + Math.PI / 2, color);
      const tag = `${Math.round(dist)}M`;
      ctx.save();
      ctx.font = '800 12px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.88)";
      ctx.strokeText(tag, x, y + 22);
      ctx.fillStyle = "#ffe2a8";
      ctx.fillText(tag, x, y + 22);
      ctx.restore();
      return;
    }
    const drawn = lockReticle(x, y, inner, kNow, lockedNow, color, s.elapsed || performance.now() / 1000);
    const tag = `${lockedNow ? "LOCK" : "LOCKING"} ${Math.round(dist)}M`;
    ctx.save();
    ctx.font = '800 12px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(0,0,0,0.88)";
    ctx.strokeText(tag, x, y + drawn + 16);
    ctx.fillStyle = lockedNow ? "#ffd0c4" : "#ffe2a8";
    ctx.fillText(tag, x, y + drawn + 16);
    ctx.restore();
  }
  function threatPip(x, y, ang, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-7.2, 6.4); ctx.lineTo(0, -7.4); ctx.lineTo(7.2, 6.4);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }


  // ===== b26: helmet-mounted display (F-35 HMDS / JHMCS style): green symbology, amber cues, pitch ladder, tapes, designator boxes =====
  const HG = "#4dff91", HA = "#ffb52e", HC = "#3de8ff", HR = "#ff4d4d", HK = "rgba(0,12,4,0.8)";
  const _hv = new THREE.Vector3(), _hr = new THREE.Vector3(), _hu = new THREE.Vector3(), _hd = new THREE.Vector3();
  let hmdK = 0, smPitch = 0, smBank = 0;
  function hudTone(s) {
    return { main: "#f3e6c4", cue: HA, glow: "rgba(0,0,0,0.35)", name: "normal" };
  }
  function hline(x1, y1, x2, y2, col, lw = 1.6) {
    ctx.lineWidth = lw + 1; ctx.strokeStyle = HK; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function htext(t, x, y, col = HG, size = 12, al = "center") {
    ctx.font = `700 ${size}px "Share Tech Mono", "Courier New", monospace`; ctx.textAlign = al; ctx.textBaseline = "middle";
    ctx.lineWidth = 3; ctx.strokeStyle = HK; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y);
  }
  function hbracket(x, y, r, col, lw = 1.8) {
    const c = r * 0.45; ctx.lineWidth = lw + 2; ctx.strokeStyle = HK;
    for (const pass of [0, 1]) {
      if (pass) { ctx.lineWidth = lw; ctx.strokeStyle = col; }
      ctx.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(x + sx * r, y + sy * (r - c)); ctx.lineTo(x + sx * r, y + sy * r); ctx.lineTo(x + sx * (r - c), y + sy * r); }
      ctx.stroke();
    }
  }
  function caretBox(x, y, w, h, col) {
    ctx.save(); ctx.lineJoin = "miter";
    ctx.beginPath();
    ctx.moveTo(x, y - h / 2); ctx.lineTo(x + w * 0.18, y - h / 2); ctx.lineTo(x + w * 0.18, y - h / 2);
    ctx.moveTo(x, y - h / 2); ctx.lineTo(x + w, y - h / 2); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x, y + h / 2); ctx.closePath();
    ctx.lineWidth = 3.2; ctx.strokeStyle = HK; ctx.stroke();
    ctx.lineWidth = 1.35; ctx.strokeStyle = col; ctx.stroke();
    ctx.restore();
  }
  function drawHMD(s, dt = 0.016) {
    const P = s.player, cam = s.camera; if (!P || s.crashing) return;
    hmdK = Math.min(1, hmdK + 0.05);
    const tone = hudTone(s);
    const HGX = tone.main, HAX = tone.cue;
    const SPD = "#3de8ff", ALT = "#ffc45a";
    ctx.save(); ctx.globalAlpha = 0.55 + 0.45 * hmdK; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.shadowColor = tone.glow; ctx.shadowBlur = 1;
    const cx = W / 2, sc = Math.min(W, H) / 420;
    const land = W > H;
    const cy = land ? H / 2 : H / 2 - H * 0.035;

    // b83: restore the Build 74-75 gun-bore + crosshair. No empty center circle.
    const zoom = document.getElementById("lock-zoom");
    if (zoom) zoom.dataset.live = "0";
    _hv.copy(P.pos).addScaledVector(s.fwd || _hd.set(-Math.sin(P.yaw), Math.sin(P.pitch || 0), -Math.cos(P.yaw)), 300);
    const bs = project(_hv, cam);
    const ax = bs.on ? bs.x : cx, ay = bs.on ? bs.y : cy;
    const locked = !!(s.lockTarget && s.lockTarget.alive);
    const acquiring = !locked && !!(s.lockCand && s.lockTime > 0);
    const bore = locked ? "#ff3b3b" : acquiring ? "#ffb52e" : "#7dffb4";
    const gap = 5.2 * sc, arm = 15.5 * sc;
    hline(ax - arm, ay, ax - gap, ay, bore, locked ? 1.9 : 1.55);
    hline(ax + gap, ay, ax + arm, ay, bore, locked ? 1.9 : 1.55);
    hline(ax, ay - arm, ax, ay - gap, bore, locked ? 1.9 : 1.55);
    hline(ax, ay + gap, ax, ay + arm, bore, locked ? 1.9 : 1.55);
    // Lock range and name live on the shrinking target bracket, not on the gun bore.
    if (s.viewMode === "cockpit") {
      const pitch = (P.pitch || 0) * 180 / Math.PI;
      const bank = P.bank || 0;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-bank);
      for (let p = -40; p <= 40; p += 5) {
        if (p === 0) continue;
        const y = (pitch - p) * 3.35 * sc;
        if (Math.abs(y) > 86 * sc) continue;
        const major = p % 10 === 0;
        const w = (major ? (p % 20 === 0 ? 38 : 26) : 14) * sc;
        hline(-w, y, -8 * sc, y, "#7dffb4", major ? 1.35 : 0.9);
        hline(8 * sc, y, w, y, "#7dffb4", major ? 1.35 : 0.9);
        if (major) htext(String(Math.abs(p)), w + 12 * sc, y, "#7dffb4", 8.4 * sc);
      }
      hline(-46 * sc, pitch * 3.35 * sc, 46 * sc, pitch * 3.35 * sc, "#9dffc8", 1.45);
      ctx.restore();
      if (locked) {
        const dmd = 11 * sc;
        ctx.save();
        ctx.strokeStyle = "#ff4a3a"; ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(cx, cy - dmd); ctx.lineTo(cx + dmd, cy); ctx.lineTo(cx, cy + dmd); ctx.lineTo(cx - dmd, cy); ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    }
    // lock bracket is drawn last so it stays visible over the rest of the HUD

    // delicate emerald compass + SCORE, kept below the iPhone status bar / Dynamic Island
    const hdg = (((-P.yaw * 180 / Math.PI) % 360) + 360) % 360;
    const ty = safeTopPx() + (land ? 10 : 14), tw = Math.min(W * (land ? 0.26 : 0.38), 220 * sc);
    hline(cx - tw / 2, ty + 12 * sc, cx + tw / 2, ty + 12 * sc, HGX, 1.05);
    for (let d = Math.floor((hdg - 40) / 5) * 5; d <= hdg + 40; d += 5) {
      const x = cx + (d - hdg) / 40 * tw / 2, dd = ((d % 360) + 360) % 360, major = dd % 15 === 0;
      if (x < cx - tw / 2 - 2 || x > cx + tw / 2 + 2) continue;
      hline(x, ty + 12 * sc, x, ty + (major ? 3 : 7) * sc, HGX, 1.05);
      if (dd % 15 === 0) {
        const lab = dd === 0 ? "N" : dd === 45 ? "NE" : dd === 90 ? "E" : dd === 135 ? "SE" : dd === 180 ? "S" : dd === 225 ? "SW" : dd === 270 ? "W" : dd === 315 ? "NW" : String(dd);
        htext(lab, x, ty - 4 * sc, HGX, 9 * sc);
      }
    }
    ctx.fillStyle = HGX;
    ctx.beginPath(); ctx.moveTo(cx, ty + 14 * sc); ctx.lineTo(cx - 5 * sc, ty + 21 * sc); ctx.lineTo(cx + 5 * sc, ty + 21 * sc); ctx.closePath(); ctx.fill();
    htext(String(Math.max(0, s.score | 0)).padStart(6, "0").replace(/\B(?=(\d{3})+(?!\d))/g, ","), cx, ty + (land ? 36 : 34) * sc, HGX, 10 * sc);
    {
      const mission = String(s.missionName || "").toUpperCase();
      const obj = String(s.missionObj || "").toUpperCase();
      if (mission && (s.elapsed == null || s.elapsed < 5)) htext(mission, cx, ty + (land ? 50 : 48) * sc, HA, 9 * sc);
      if (obj && (s.elapsed == null || s.elapsed < 5)) htext(obj, cx, ty + (land ? 62 : 60) * sc, HGX, 8 * sc);
    }

    const spd = P.speed * 3.6, alt = P.pos.y;
    const yL = cy + (land ? 62 : 8), xL = land ? W * 0.29 : 16, xR = land ? W - Math.max(248, W * 0.29) : W - 78;
    const tape = (x, val, step, side, label, fmt, digit) => {
      const tx = x + side * 18 * sc;
      ctx.save();
      ctx.fillStyle = "rgba(35,24,15,0.48)";
      ctx.strokeStyle = "rgba(220,184,112,0.55)";
      ctx.lineWidth = 1;
      const bw = 66 * sc, bh = 34 * sc;
      ctx.beginPath();
      ctx.roundRect(tx - bw / 2, yL - bh / 2, bw, bh, 4 * sc);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      htext(label, tx, yL - 8 * sc, "#e6d5ad", 8 * sc);
      htext(fmt(val), tx, yL + 5 * sc, "#fff6df", 14 * sc);
    };
    tape(xL, spd, 50, 1, "SPEED", (v) => String(Math.max(0, Math.round(v))), SPD);
    tape(xR, alt, 250, -1, "ALT", (v) => String(Math.max(0, Math.round(v))) + "M", ALT);
    {
      const fuel = Math.max(0, Math.min(1, s.fuel ?? 1));
      const hh = (land ? 92 : 118) * sc;
      const segs = 8, gap = 2 * sc, barW = (land ? 58 : 52) * sc, barH = 8 * sc;
      const fx = Math.max(8, Math.min(W - barW - (land ? 8 : 86), xR - barW + 6 * sc));
      const fy = land ? yL + 25 * sc : yL + 25 * sc;
      const sw = (barW - gap * (segs - 1)) / segs;
      const lit = Math.round(fuel * segs);
      ctx.save();
      ctx.globalAlpha = 1;
      for (let i = 0; i < segs; i++) {
        const on = i < lit;
        ctx.fillStyle = on ? (fuel < 0.25 ? "#ffb84a" : i < segs * 0.45 ? "#ffe08a" : "#3dff9a") : "rgba(8,12,14,0.55)";
        ctx.strokeStyle = on ? "rgba(255, 220, 140, 0.95)" : "rgba(255, 196, 90, 0.45)";
        ctx.lineWidth = 1;
        const x = fx + i * (sw + gap);
        ctx.fillRect(x, fy, sw, barH);
        ctx.strokeRect(x, fy, sw, barH);
      }
      ctx.fillStyle = "#ffe7a8";
      ctx.font = `800 ${Math.max(9, 10 * sc)}px "Share Tech Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.shadowColor = "rgba(0,0,0,0.8)";
      ctx.shadowBlur = 3;
      ctx.fillText("FUEL", fx + barW / 2, fy + barH + 3 * sc);
      ctx.restore();
    }
    ctx.restore();
  }
  function paintNV(on) {
    const c = document.getElementById("nv-cv");
    if (!c) return;
    if (!on) { c.style.display = "none"; return; }
    c.style.display = "block";
    const w = Math.max(2, c.clientWidth || innerWidth), h = Math.max(2, c.clientHeight || innerHeight);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext("2d");
    g.clearRect(0, 0, w, h);
    g.fillStyle = "rgba(70, 255, 130, 0.26)";
    g.fillRect(0, 0, w, h);
    const y = h * 0.5, band = g.createLinearGradient(0, y - h * 0.045, 0, y + h * 0.045);
    band.addColorStop(0, "rgba(180,255,200,0)");
    band.addColorStop(0.5, "rgba(220,255,230,0.7)");
    band.addColorStop(1, "rgba(180,255,200,0)");
    g.fillStyle = band; g.fillRect(0, y - h * 0.045, w, h * 0.09);
    const vig = g.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.2, w * 0.5, h * 0.48, Math.max(w, h) * 0.68);
    vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(0,30,12,0.34)");
    g.fillStyle = vig; g.fillRect(0, 0, w, h);
  }
  let nvOn = false;
  function setNV(on) { nvOn = !!on; window.__nv = nvOn; document.body.classList.toggle("nv", nvOn); document.body.classList.toggle("nv-on", nvOn); document.body.classList.toggle("nvg-green", nvOn); }
  addEventListener("keydown", (e) => { if ((e.key === "n" || e.key === "N") && document.body.classList.contains("cockpit")) setNV(!nvOn); });
  document.getElementById("nv-btn")?.addEventListener("click", () => setNV(!nvOn));

  function draw(s, dt) {
    placed.length = 0;   // b65: per-frame label layout (tags never stack)
    { const now = performance.now(); if (now - obsT > 500) { obsT = now; obs.length = 0; for (const e of document.querySelectorAll("#hud-level, .top-row > *, #fuel-dial, #b90-callout, #btn-cam, #radar")) { const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && e.offsetParent !== null) obs.push({ x: r.left, y: r.top, w: r.width, h: r.height }); } } for (const o of obs) placed.push(o); }   // DOM pills are obstacles too
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const eb = el("btn-eject"); if (eb) { eb.classList.toggle("hidden", !(s.critical > 0)); if (s.critical > 0) el("eject-count").textContent = Math.ceil(s.critical); }
    const cockpitView = s.viewMode === "cockpit";
    if (cockpitView !== document.body.classList.contains("cockpit")) { document.body.classList.toggle("cockpit", cockpitView); }
    document.body.classList.toggle("roadster", s.craft === "roadster");
    const camBtn = document.getElementById("btn-cam");
    if (camBtn) {
      const lab = cockpitView ? "CHASE" : "CAM";
      if (camBtn.textContent !== lab) camBtn.textContent = lab;
    }
    paintNV(false);
    if (!s.player) return;
    const cam = s.camera;
    try { drawHMD(s, dt); } catch (e) { /* never break the frame */ }
    // gun-bore + is drawn in drawHMD; lock brackets track the contact
    v.copy(s.player.pos).addScaledVector(s.fwd, 500);
    const ch = project(v, cam);
    // targets
    const arrows = [];
    for (const t of s.targets) {
      if (!t.alive) continue;
      const d = t.pos.distanceTo(s.player.pos);
      const pr = project(t.pos, cam);
      const color = COL[t.kind] || "#fff";
      if (pr.on && d < 9000) {
        const air = t.kind === "jet" || t.kind === "boss" || t.kind === "bossweapon";
        if (t === s.lockTarget || t === s.lockCand) {
          const locked = t === s.lockTarget;
          if (false && !overJet && (locked || k > 0.35) && ch.on) {
            ctx.save();
            const dx = pr.x - ch.x, dy = pr.y - ch.y, len = Math.hypot(dx, dy) || 1;
            const cut = Math.min(len * 0.42, 28);
            ctx.strokeStyle = locked ? col : "rgba(255,196,90,0.88)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(ch.x + dx / len * 18, ch.y + dy / len * 18);
            ctx.lineTo(pr.x - dx / len * cut, pr.y - dy / len * cut);
            ctx.stroke();
            ctx.restore();
          }
        }
        if (t.kind === "bossweapon" && t.maxHp && d < 6500) {   // b68: each boss weapon shows its own health bar + name
          const w = 34, y = pr.y - Math.max(18, Math.min(40, 2600 / Math.max(d, 1) * 3)), f = Math.max(0, t.hp / t.maxHp);
          ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(pr.x - w / 2 - 1, y - 1, w + 2, 5);
          ctx.fillStyle = f > 0.5 ? "#ffb347" : f > 0.25 ? "#ff7a2e" : "#ff3b30"; ctx.fillRect(pr.x - w / 2, y, w * f, 3); ctx.restore();
          if (d < 180) label(pr.x, y - 6, ({ gun: "CANNON", msl: "MISSILES", laser: "LASER", flare: "FLARES", mine: "MINES" })[t.role] || "WEAPON", "rgba(255,200,160,0.85)", 9);
        }
        if (t.kind === "boss" && t !== s.lockTarget && t !== s.lockCand) {
          threatPip(pr.x, pr.y - 10, 0, "rgba(255,170,110,0.7)");
        }
        if (t === s.lockTarget || t === s.lockCand) {
          // lock reticle already drawn above — never stamp a second bracket
        }
      } else if (t.kind !== "ally" && t.kind !== "balloon") arrows.push({ t, d, dist: d, pr });
    }
    // A soft lead/pursuit cue rewards aiming ahead instead of magnetically snapping shots.
    const pursuit = s.lockTarget || s.lockCand;
    if (pursuit?.kind === "jet" && pursuit.alive) {
      v.copy(pursuit.pos).addScaledVector(pursuit.vel, Math.min(1.2, pursuit.pos.distanceTo(s.player.pos) / 650));
      const lead = project(v, cam), target = project(pursuit.pos, cam);
      if (lead.on && target.on) { ctx.save(); ctx.strokeStyle = "rgba(160,230,220,.45)"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(target.x,target.y); ctx.lineTo(lead.x,lead.y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(lead.x, lead.y - 4.2); ctx.lineTo(lead.x + 4.2, lead.y); ctx.lineTo(lead.x, lead.y + 4.2); ctx.lineTo(lead.x - 4.2, lead.y); ctx.closePath(); ctx.lineWidth = 1.15; ctx.strokeStyle = "#b8f0e6"; ctx.stroke(); ctx.restore(); }
    }
    {
      const near = [];
      for (const t of s.targets) {
        if (!t.alive || t.submerged || t === s.lockTarget || t === s.lockCand) continue;
        const d = t.pos.distanceTo(s.player.pos);
        if (d > 6500) continue;
        const pr = project(t.pos, cam);
        const air = t.kind === "jet" || t.kind === "boss" || t.kind === "bossweapon" || t.heli;
        const sea = t.kind === "ship" || t.kind === "sub";
        const col = air ? "rgba(255,70,70,0.78)" : sea ? "rgba(80,210,230,0.7)" : "rgba(255,210,120,0.62)";
        near.push({ t, d, pr, col });
      }
      near.sort((a, b) => a.d - b.d);
      for (const n of near) {
        if (!n.pr.on) continue;
        const air = n.t.kind === "jet" || n.t.kind === "boss" || n.t.heli;
        if (air && n.d < 5200) {
          const box = Math.max(11, Math.min(26, 2400 / Math.max(n.d, 50)));
          ctx.save();
          ctx.strokeStyle = "rgba(255,42,42,0.94)";
          ctx.lineWidth = 1.7;
          ctx.strokeRect(n.pr.x - box, n.pr.y - box * 0.62, box * 2, box * 1.24);
          ctx.restore();
        }
      }
      for (const n of near.slice(0, 3)) {
        if (n.pr.on) {
          const ang = Math.atan2(n.pr.y - H * 0.5, n.pr.x - W * 0.5) + Math.PI / 2;
          threatPip(n.pr.x, n.pr.y, ang, n.col);
        }
      }
    }
    // friendly forces: tiny green pips only
    for (const a of s.allies || []) {
      if (!a.alive) continue;
      const d = a.pos.distanceTo(s.player.pos);
      if (d > 7000) continue;
      const pr = project(a.pos, cam);
      if (!pr.on) continue;
      threatPip(pr.x, pr.y, 0, "rgba(61,255,139,0.7)");
    }
    // carrier marker
    if (s.pad) {
      const d = s.pad.pos.distanceTo(s.player.pos), pr = project(s.pad.pos, cam);
      if (pr.on) { circle(pr.x, pr.y, s.landingOpen ? 16 : 9, COL.pad, 1.15); }
      else if (s.landingOpen) arrows.push({ t: { kind: "pad", pos: s.pad.pos }, d, pr });
    }
    // gifts are the glass objects themselves: no circle, no letters. Off-screen ones get a plain arrow.
    const gifts = (s.gifts || []).map((g) => ({ g, d: Math.hypot(g.x - s.player.pos.x, g.y - s.player.pos.y, g.z - s.player.pos.z) })).sort((a, b) => a.d - b.d).slice(0, 6);
    for (const { g, d } of gifts) {
      if (d > 4500 || d < 80) continue;
      const pr = project(v.set(g.x, g.y, g.z), cam);
      if (!pr.on && d < 2400) edgeArrow(v.set(g.x, g.y, g.z), cam, g.col || "#ffe14a", false, null, 1);
    }
    // rings
    if (s.rings.next) {
      const r = s.rings.next;
      const pr = project(r.pos, cam);
      if (pr.on) { threatPip(pr.x, pr.y, 0, COL.ring); }
      else arrows.push({ t: { kind: "ring", pos: r.pos }, d: r.pos.distanceTo(s.player.pos), pr });
    }
    arrows.sort((a, b) => a.d - b.d);
    arrows.slice(0, 3).forEach((a) => {
      const air = a.t.kind === "jet" || a.t.kind === "boss" || a.t.heli;
      const sea = a.t.kind === "ship" || a.t.kind === "sub";
      edgeArrow(a.t.pos, cam, air ? "#ff2a2a" : sea ? "#3de8ff" : a.t.kind === "ring" || a.t.kind === "pad" ? "#7dffb4" : "#ffd24a");
    });
    // Build 89: always-on threat chevron for locked / nearest jet
    {
      const threat = (s.lockTarget && s.lockTarget.alive ? s.lockTarget : null) || s.targets.filter((t) => t.alive && (t.kind === "jet" || t.heli)).sort((a, b) => a.pos.distanceTo(s.player.pos) - b.pos.distanceTo(s.player.pos))[0];
      if (threat) {
        const pr = project(threat.pos, cam);
        if (!pr.on || Math.hypot(pr.x - W * 0.5, pr.y - H * 0.5) > Math.min(W, H) * 0.28) threatChevron(threat.pos, cam);
      }
    }
    // gun lead pip when locked in gun range
    if (s.lockTarget?.alive && s.lockTarget.kind === "jet") {
      const d = s.lockTarget.pos.distanceTo(s.player.pos);
      if (d < 1400) {
        v.copy(s.lockTarget.pos).addScaledVector(s.lockTarget.vel || v.set(0, 0, 0), Math.min(0.85, d / 720));
        const lead = project(v, cam);
        if (lead.on) {
          ctx.save();
          ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(lead.x, lead.y, 7.5, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(lead.x - 11, lead.y); ctx.lineTo(lead.x - 4, lead.y); ctx.moveTo(lead.x + 4, lead.y); ctx.lineTo(lead.x + 11, lead.y);
          ctx.moveTo(lead.x, lead.y - 11); ctx.lineTo(lead.x, lead.y - 4); ctx.moveTo(lead.x, lead.y + 4); ctx.lineTo(lead.x, lead.y + 11);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    /* b21: horizon cue line removed (read as stray streaks across the sky) */
    const boss=s.targets.find(t=>t.alive&&t.kind==="boss");
    if(boss){const pods=boss.pods.filter(t=>t.alive).length,hp=(boss.hp+boss.pods.reduce((n,t)=>n+(t.alive?t.hp:0),0))/(boss.maxHp+boss.pods.reduce((n,t)=>n+t.maxHp,0));const by=Math.max(H*.11,58);ctx.save();ctx.strokeStyle="rgba(255,180,110,.55)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(W*.34,by);ctx.lineTo(W*.66,by);ctx.stroke();ctx.strokeStyle="#ffb060";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(W*.34,by);ctx.lineTo(W*.34+(W*.32)*Math.max(0,hp),by);ctx.stroke();htext(`${boss.name}   ${pods} WPNS`, W*.5, by-12, "#ffd2a8", 10);ctx.restore();}
    try { paintAceBar(s.redAce || null); } catch { /* ignore */ }
    try { showComboHud(s.combo || 0); } catch { /* ignore */ }
    if(s.landingGuide){const g=s.landingGuide,cx=W*.5,cy=H*.43;ctx.save();ctx.strokeStyle="rgba(220,245,240,.6)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx-42,cy);ctx.lineTo(cx+42,cy);ctx.moveTo(cx,cy-32);ctx.lineTo(cx,cy+32);ctx.stroke();const ex=Math.max(-32,Math.min(32,-g.x*.5)),ey=Math.max(-24,Math.min(24,g.dy*.6));ctx.strokeStyle="#ffb34b";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(cx+ex,cy-25);ctx.lineTo(cx+ex,cy+25);ctx.moveTo(cx-32,cy+ey);ctx.lineTo(cx+32,cy+ey);ctx.stroke();label(cx,cy+48,g.carrier?"CARRIER APPROACH":"RUNWAY APPROACH","#ffce8b",10);ctx.restore();}
    // incoming missiles + directional warning arc
    for (const m of s.missiles) if (m.active) {
      const pr = project(m.p, cam);
      if (pr.on) {
        const dist = Math.round(m.p.distanceTo(s.player.pos));
        const pulse = 0.65 + 0.35 * Math.sin(performance.now() * 0.018);
        const r = Math.max(9, Math.min(18, 22 - dist * 0.008));
        ctx.save();
        ctx.strokeStyle = `rgba(255, 58, 34, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pr.x, pr.y - r); ctx.lineTo(pr.x + r, pr.y);
        ctx.lineTo(pr.x, pr.y + r); ctx.lineTo(pr.x - r, pr.y);
        ctx.closePath(); ctx.stroke();
        ctx.restore();
      } else edgeArrow(m.p, cam, "#ff4a4a");
      missileArc(m.p, cam);
    }
    // CCIP marker
    if (s.ccip) { const pr = project(s.ccip, cam); if (pr.on) { ctx.save(); ctx.shadowColor = "rgba(80,255,160,.85)"; ctx.shadowBlur = 10; circle(pr.x, pr.y, 11, "rgba(255,240,200,0.75)", 1.2); ctx.fillStyle = "#eafff2"; ctx.beginPath(); ctx.arc(pr.x, pr.y, 2.6, 0, 7); ctx.fill(); ctx.restore(); } }
    // b21: bomb aim: line from the impact point to the snapped ground target + a bright cross on the target
    if (s.bombAim) {
      const pa = project(s.bombAim, cam), pc = s.ccip ? project(s.ccip, cam) : null;
      if (!pa.on) edgeArrow(s.bombAim, cam, "#7dffb4");
      if (pa.on) {
        const bc = s.bombKind === "ship" ? "#bd6aff" : "#ff9c35"; ctx.save(); ctx.strokeStyle = bc; ctx.fillStyle = bc;   // b30: sea = purple, ground = orange ctx.shadowColor = "rgba(0,0,0,.8)"; ctx.shadowBlur = 3;
        // b72: in chase view, the 3D depth-tested ccipLine draws the underbelly tether so the fuselage naturally occludes it; keep 2D line in cockpit view
        if (s.viewMode === "cockpit") {
          const fx = pc && pc.on ? pc.x : W / 2, fy = pc && pc.on ? pc.y : H * 0.62;
          ctx.lineWidth = 2.2; ctx.setLineDash([]); ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(pa.x, pa.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
        if (s.tgtFlash > 0) { ctx.lineWidth = 3; ctx.globalAlpha = Math.min(1, s.tgtFlash); ctx.beginPath(); ctx.arc(pa.x, pa.y, 24 + (1.2 - s.tgtFlash) * 40, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
        ctx.beginPath(); ctx.arc(pa.x, pa.y, s.bombLocked ? 13 : 10, 0, Math.PI * 2); ctx.lineWidth = 1.2; ctx.stroke();
        ctx.beginPath(); ctx.arc(pa.x, pa.y, 4.5, 0, Math.PI * 2); ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
    }

    try { drawLockOverlay(s); } catch { /* lock overlay must never break the frame */ }
    domT -= dt;
    if (domT <= 0) { domT = 0.12; updateDom(s); }
    radarT -= dt; sweep += dt * 2.6;
    if (radarT <= 0) { radarT = 1 / 20; drawRadar(s); }
  }

  // corner brackets (red = enemy, green = friendly)
  function brackets(x, y, r, color, w) {
    r *= 1.2; w = Math.min(w || 1.2, 1.2); const k = r * 0.32;   // b30: subtle corners OUTSIDE the silhouette, never covering it
    ctx.save(); ctx.globalAlpha = 0.6; ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const [lw, st] of [[w + 1.6, "rgba(0,0,0,.18)"], [w, color]]) {
      ctx.lineWidth = lw; ctx.strokeStyle = st; ctx.beginPath();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ctx.moveTo(x + sx * r, y + sy * (r - k)); ctx.lineTo(x + sx * r, y + sy * r); ctx.lineTo(x + sx * (r - k), y + sy * r); }
      ctx.stroke();
    }
    ctx.restore();
  }

  function diamond(x, y, R, color) {
    // b30: air targets: 4 thin diamond tips only (open centre), drawn outside the jet's shape
    const r = R * 1.25, k = r * 0.3; ctx.save(); ctx.globalAlpha = 0.6; ctx.lineCap = "round"; ctx.lineWidth = 1.1; ctx.strokeStyle = color; ctx.beginPath();
    for (const [ax, ay] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const px = x + ax * r * (ax ? 0.85 : 1), py = y + ay * r; const tx = ay ? 1 : 0, ty = ax ? 1 : 0; ctx.moveTo(px - tx * k - ax * k * 0.6, py - ty * k - ay * k * 0.6); ctx.lineTo(px, py); ctx.lineTo(px + tx * k - ax * k * 0.6, py + ty * k - ay * k * 0.6); }
    ctx.stroke(); ctx.restore();
  }
  // artificial horizon cue: a faint line through the world horizon, rolling with the camera; flashes when auto-leveling
  const _h = new THREE.Vector3();
  function horizon(s, cam) {
    const pp = s.player.pos, f = s.fwd; const fl = Math.hypot(f.x, f.z) || 1; const fx = f.x / fl, fz = f.z / fl;
    const pts = [];
    for (let k = -7; k <= 7; k++) { const a = k * 0.13, c = Math.cos(a), sn = Math.sin(a); _h.set(pp.x + (fx * c - fz * sn) * 30000, pp.y, pp.z + (fx * sn + fz * c) * 30000); pts.push(project(_h, cam)); }
    const al = 0.32 + 0.5 * Math.min(1, (s.recover || 0) * 2);
    ctx.save(); ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      ctx.beginPath(); let on = false;
      for (let i = 0; i < pts.length; i++) { const k = i - 7; if (k * side < 1 || pts[i].behind) { on = false; continue; } if (!on) { ctx.moveTo(pts[i].x, pts[i].y); on = true; } else ctx.lineTo(pts[i].x, pts[i].y); }
      ctx.lineWidth = 4.5; ctx.strokeStyle = `rgba(0,0,0,${al * 0.5})`; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(190,255,220,${al})`; ctx.stroke();
    }
    ctx.restore();
    if ((s.recover || 0) > 0.25) label(W / 2, H * 0.3, "LEVELING", "#9dffc4", 15);
  }

  function label(x, y, text, color, size = 13, skipIfBlocked = false) {
    if (Math.hypot(x - W * 0.5, y - H * 0.48) < 36) return;   // never stamp tags over the aiming reticle
    if (y < (H > W ? 128 : 108) && Math.abs(x - W * 0.5) < 168) return;   // keep the top tally / kill flash clear
    ctx.font = `900 ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
    const w = ctx.measureText(text).width + 6, h = size + 4;
    const p = placeLabel(placed, x, y - size * 0.8, w, h, 10, true);   // skip rather than stack overlapping tags
    if (!p) return;
    const ny = p.y + size * 0.8;
    if (Math.abs(ny - y) > 1) { ctx.save(); ctx.shadowBlur = 0; ctx.strokeStyle = color; ctx.globalAlpha = 0.45; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - size * 0.35); ctx.lineTo(p.x, ny - size * 0.35 + (ny < y ? size * 0.55 : -size * 0.9)); ctx.stroke(); ctx.restore(); }
    ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,0.9)";
    ctx.strokeText(text, p.x, ny); ctx.fillStyle = color; ctx.fillText(text, p.x, ny);
  }
  function edgeArrow(p, cam, color) {
    v.copy(p).applyMatrix4(cam.matrixWorldInverse);
    let ang = Math.atan2(-v.y, v.x);
    if (v.z > 0 && Math.abs(v.x) < 1e-3) ang = Math.PI / 2;
    const cx = W / 2, cy = H / 2, rx = W / 2 - 28, ry = H / 2 - 36;
    let x = cx + Math.cos(ang) * rx;
    let y = Math.max(H > W ? 142 : 108, Math.min(H - (H > W ? 168 : 88), cy + Math.sin(ang) * ry));
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4.5, -4.2); ctx.lineTo(-2.2, 0); ctx.lineTo(-4.5, 4.2); ctx.closePath();
    ctx.lineWidth = 2.2; ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineJoin = "round"; ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function threatChevron(p, cam) {
    v.copy(p).applyMatrix4(cam.matrixWorldInverse);
    let ang = Math.atan2(-v.y, v.x);
    if (v.z > 0 && Math.abs(v.x) < 1e-3) ang = Math.PI / 2;
    const cx = W / 2, cy = H / 2, rx = W / 2 - 34, ry = H / 2 - 42;
    const x = cx + Math.cos(ang) * rx;
    const y = Math.max(H > W ? 148 : 112, Math.min(H - (H > W ? 172 : 92), cy + Math.sin(ang) * ry));
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath();
    ctx.fillStyle = "rgba(255,70,50,0.92)"; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = "#ffe0a0"; ctx.stroke();
    ctx.restore();
  }
  function missileArc(p, cam) {
    v.copy(p).applyMatrix4(cam.matrixWorldInverse);
    let ang = Math.atan2(-v.y, v.x);
    const cx = W / 2, cy = H * 0.46, R = Math.min(W, H) * 0.28;
    ctx.save();
    ctx.strokeStyle = "rgba(255,70,40,0.9)"; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(cx, cy, R, ang - 0.42, ang + 0.42); ctx.stroke();
    ctx.restore();
  }

  // ---------- round radar (top left) ----------
  // Rotates with the jet heading (up = where the nose points). Red triangles = enemy planes (pointing along their heading),
  // orange squares = ground targets, orange base icon = army base, green ship icon = carrier. Sweep line + fading trail.
  const RADAR_RANGE = 4200;
  function drawRadar(s) {
    const css = radar.getBoundingClientRect().width || 86;
    const want = Math.max(64, Math.round(css * dpr));
    if (radar.width !== want || radar.height !== want) radar.width = radar.height = want;
    const S = radar.width, c = S / 2, R = c - 3.4 * dpr, u = dpr;
    rctx.setTransform(1, 0, 0, 1, 0, 0);
    rctx.clearRect(0, 0, S, S);
    let g;
    rctx.beginPath(); rctx.arc(c, c, R, 0, 7);
    g = rctx.createRadialGradient(c, c, R * 0.06, c, c, R);
    g.addColorStop(0, "rgba(12, 56, 36, 0.58)");
    g.addColorStop(1, "rgba(2, 14, 10, 0.78)");
    rctx.fillStyle = g; rctx.fill();
    rctx.lineWidth = 1.7 * u; rctx.strokeStyle = "rgba(126, 255, 188, 0.92)"; rctx.stroke();
    rctx.beginPath(); rctx.arc(c, c, R - 2.2 * u, 0, 7);
    rctx.lineWidth = 0.8 * u; rctx.strokeStyle = "rgba(70, 210, 140, 0.35)"; rctx.stroke();
    rctx.save(); rctx.beginPath(); rctx.arc(c, c, R - 2.6 * u, 0, 7); rctx.clip();
    const yaw = s.player.yaw, cs = Math.cos(yaw), sn = Math.sin(yaw);
    rctx.strokeStyle = "rgba(140,255,196,0.48)"; rctx.lineWidth = 1.15 * u;
    for (const k of [0.33, 0.66, 0.96]) { rctx.beginPath(); rctx.arc(c, c, R * k, 0, 7); rctx.stroke(); }
    rctx.beginPath(); rctx.moveTo(c - R, c); rctx.lineTo(c + R, c); rctx.moveTo(c, c - R); rctx.lineTo(c, c + R); rctx.stroke();
    const north = Math.atan2(-cs, sn);
    for (let i = 0; i < 36; i++) {
      const a = north + (i / 36) * Math.PI * 2, r1 = R * (i % 9 === 0 ? 0.84 : 0.91);
      rctx.beginPath(); rctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); rctx.lineTo(c + Math.cos(a) * R * 0.97, c + Math.sin(a) * R * 0.97);
      rctx.strokeStyle = i % 9 === 0 ? "rgba(210,255,230,0.92)" : "rgba(140,255,200,0.42)"; rctx.lineWidth = (i % 9 === 0 ? 1.35 : 1) * u; rctx.stroke();
    }
    rctx.font = `800 ${10 * u}px "Share Tech Mono", system-ui, sans-serif`; rctx.textAlign = "center"; rctx.textBaseline = "middle";
    rctx.fillStyle = "#e8fff4"; rctx.font = `800 ${8 * u}px "Share Tech Mono", system-ui, sans-serif`; rctx.fillText("N", c + Math.cos(north) * R * 0.78, c + Math.sin(north) * R * 0.78);
    const sa = sweep % (Math.PI * 2);
    for (let i = 0; i < 20; i++) {
      rctx.beginPath(); rctx.moveTo(c, c); rctx.arc(c, c, R, sa - (i + 1) * 0.046, sa - i * 0.046); rctx.closePath();
      rctx.fillStyle = `rgba(86,255,168,${0.34 * (1 - i / 20)})`; rctx.fill();
    }
    rctx.beginPath(); rctx.moveTo(c, c); rctx.lineTo(c + Math.cos(sa) * R, c + Math.sin(sa) * R);
    rctx.strokeStyle = "rgba(196,255,224,0.98)"; rctx.lineWidth = 2.15 * u; rctx.stroke();
    const toScope = (p) => {
      const dx = p.x - s.player.pos.x, dz = p.z - s.player.pos.z;
      let px = (dx * cs - dz * sn) / RADAR_RANGE, pz = (dx * sn + dz * cs) / RADAR_RANGE;
      const l = Math.hypot(px, pz), edge = l > 0.92;
      if (edge) { px *= 0.92 / l; pz *= 0.92 / l; }
      return { x: c + px * R, y: c + pz * R, edge };
    };
    const outline = (w = 1.4) => { rctx.lineWidth = w * u; rctx.strokeStyle = "#000"; rctx.stroke(); };
    // carrier
    if (s.pad) {
      const q = toScope(s.pad.pos), pulse = s.landingOpen ? 0.5 + 0.5 * Math.sin(s.elapsed * 6) : 0;
      const fx_ = Math.sin(s.pad.heading), fz_ = Math.cos(s.pad.heading);
      const rx = fx_ * cs - fz_ * sn, rz = fx_ * sn + fz_ * cs; // carrier heading on the scope
      rctx.save(); rctx.translate(q.x, q.y); rctx.rotate(Math.atan2(rx, -rz));
      if (s.landingOpen) { rctx.beginPath(); rctx.arc(0, 0, (10 + 5 * pulse) * u, 0, 7); rctx.strokeStyle = `rgba(110,255,150,${0.9 - pulse * 0.5})`; rctx.lineWidth = 2 * u; rctx.stroke(); }
      rctx.beginPath(); rctx.moveTo(0, -9 * u); rctx.lineTo(4 * u, -3 * u); rctx.lineTo(4 * u, 8 * u); rctx.lineTo(-4 * u, 8 * u); rctx.lineTo(-4 * u, -3 * u); rctx.closePath();
      rctx.fillStyle = "#3dff8b"; rctx.fill(); outline(1.3);
      rctx.fillStyle = "#06331a"; rctx.fillRect(-1.2 * u, -2 * u, 2.4 * u, 8 * u);
      rctx.restore();
    }
    // base icons (while any building of the base is alive)
    for (const bc of s.baseCenters || []) {
      let alive = false;
      for (const t of s.targets) if (t.alive && t.kind === "base" && Math.abs(t.pos.x - bc.x) < 90 && Math.abs(t.pos.z - bc.z) < 90) { alive = true; break; }
      if (!alive) continue;
      const q = toScope(bc);
      rctx.beginPath(); const r = 7 * u;
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5236; rctx[i ? "lineTo" : "moveTo"](q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); }
      rctx.closePath(); rctx.strokeStyle = "#ff9c35"; rctx.lineWidth = 2 * u; rctx.stroke();
      rctx.beginPath(); rctx.moveTo(q.x - 3.4 * u, q.y + 2.4 * u); rctx.lineTo(q.x, q.y - 3.2 * u); rctx.lineTo(q.x + 3.4 * u, q.y + 2.4 * u); rctx.closePath(); rctx.fillStyle = "#ff9c35"; rctx.fill();
    }
    // ground targets: orange squares (flak / SAM slightly redder)
    for (const t of s.targets) {
      if (!t.alive || ["jet","boss","bossweapon"].includes(t.kind)) continue;
      const q = toScope(t.pos), z = (t.kind === "base" ? 2.6 : 3.6) * u;
      rctx.beginPath(); rctx.rect(q.x - z, q.y - z, z * 2, z * 2);
      rctx.fillStyle = t.kind === "ship" ? "#bd6aff" : "#ff9c35"; rctx.fill(); outline(1.2);
    }
    /* b38: runways / carrier deck = short green lines along their heading */
    for (const r of (s.runways || [])) { const L = 420, dx = -Math.sin(r.hd) * L, dz = -Math.cos(r.hd) * L, qa = toScope({ x: r.x - dx, y: 0, z: r.z - dz }), qb = toScope({ x: r.x + dx, y: 0, z: r.z + dz }); rctx.save(); rctx.lineCap = "round"; rctx.strokeStyle = "#062b14"; rctx.lineWidth = 5.5 * u; rctx.beginPath(); rctx.moveTo(qa.x, qa.y); rctx.lineTo(qb.x, qb.y); rctx.stroke(); rctx.strokeStyle = "#4dff8a"; rctx.lineWidth = 3 * u; rctx.stroke(); rctx.restore(); }
    // b30: incoming enemy missiles = small yellow dot + thin yellow trail
    for (const m of s.missiles) if (m.active) { const q = toScope(m.p), v = m.v || m.vel; if (v) { const tq = toScope({ x: m.p.x - v.x * 2.2, y: m.p.y, z: m.p.z - v.z * 2.2 }); rctx.beginPath(); rctx.moveTo(tq.x, tq.y); rctx.lineTo(q.x, q.y); rctx.strokeStyle = "rgba(255,225,77,.85)"; rctx.lineWidth = 1.1 * u; rctx.stroke(); } rctx.beginPath(); rctx.arc(q.x, q.y, 2.4 * u, 0, 7); rctx.fillStyle = "#ffe14d"; rctx.fill(); }
    // enemy planes: red triangles pointing along their heading
    for (const t of s.targets) {
      if (!t.alive || !["jet","boss","bossweapon"].includes(t.kind)) continue;
      const q = toScope(t.pos);
      const hx = -Math.sin(t.yaw), hz = -Math.cos(t.yaw);
      const rx = hx * cs - hz * sn, rz = hx * sn + hz * cs;
      rctx.save(); rctx.translate(q.x, q.y); rctx.rotate(Math.atan2(rx, -rz));
      const bossBlip = t.kind === "boss";
      const z = (bossBlip ? 14 : 8.4) * u;
      rctx.beginPath(); rctx.moveTo(0, -z * 1.15); rctx.lineTo(z * 0.85, z * 0.8); rctx.lineTo(-z * 0.85, z * 0.8); rctx.closePath();
      rctx.fillStyle = bossBlip ? "#ffd23a" : "#ff2e2e"; rctx.fill(); outline(2); rctx.strokeStyle = "rgba(255,255,255,0.9)"; rctx.lineWidth = 1.2 * u; rctx.stroke();
      if (bossBlip) { rctx.beginPath(); rctx.arc(0, 0, z * 1.8, 0, 7); rctx.strokeStyle = "#ffd23a"; rctx.lineWidth = 2 * u; rctx.stroke(); }
      rctx.beginPath(); rctx.arc(0, 0, z * (1.3 + 0.35 * Math.sin(s.elapsed * 6)), 0, 7); rctx.strokeStyle = "rgba(255,60,60,0.55)"; rctx.stroke(); rctx.restore();
    }
    // FRIENDLY forces (green): jets = triangles pointing along their heading, ground forces = squares, ships = diamonds
    for (const a of s.allies || []) {
      if (!a.alive) continue;
      const q = toScope(a.pos);
      if (a.kind === "jet") {
        const hx = -Math.sin(a.yaw), hz = -Math.cos(a.yaw);
        const rx = hx * cs - hz * sn, rz = hx * sn + hz * cs;
        rctx.save(); rctx.translate(q.x, q.y); rctx.rotate(Math.atan2(rx, -rz));
        const z = 6 * u;
        rctx.beginPath(); rctx.moveTo(0, -z * 1.15); rctx.lineTo(z * 0.85, z * 0.8); rctx.lineTo(-z * 0.85, z * 0.8); rctx.closePath();
        rctx.fillStyle = ALLY; rctx.fill(); outline(1.4); rctx.restore();
      } else if (a.kind === "tank") {
        const z = 3.6 * u; rctx.beginPath(); rctx.rect(q.x - z, q.y - z, z * 2, z * 2); rctx.fillStyle = ALLY; rctx.fill(); outline(1.2);
      } else {
        const z = 5.6 * u; rctx.beginPath(); rctx.moveTo(q.x, q.y - z); rctx.lineTo(q.x + z, q.y); rctx.lineTo(q.x, q.y + z); rctx.lineTo(q.x - z, q.y); rctx.closePath(); rctx.fillStyle = ALLY; rctx.fill(); outline(1.3);
      }
    }
    rctx.restore();
    rctx.save(); rctx.translate(c, c);
    rctx.beginPath(); rctx.moveTo(0, -5.4 * u); rctx.lineTo(1.05 * u, 3.1 * u); rctx.lineTo(0, 1.45 * u); rctx.lineTo(-1.05 * u, 3.1 * u); rctx.closePath();
    rctx.fillStyle = "#ffffff"; rctx.fill();
    rctx.lineWidth = 0.7 * u; rctx.strokeStyle = "rgba(255,255,255,0.95)"; rctx.stroke();
    rctx.restore();
    g = rctx.createRadialGradient(c - R * 0.28, c - R * 0.34, 0, c, c, R);
    g.addColorStop(0, "rgba(220,255,236,0.16)"); g.addColorStop(0.45, "rgba(220,255,236,0)");
    rctx.beginPath(); rctx.arc(c, c, R - 2.4 * u, 0, 7); rctx.fillStyle = g; rctx.fill();
  }

  function updateDom(s) {
    const t = s.endless ? Math.floor(s.elapsed || 0) : Math.max(0, Math.ceil(s.timeLeft));
    if (dom.tlabel) dom.tlabel.textContent = s.endless ? "ENDLESS" : "TIME LEFT";
    dom.timer.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
    dom.timer.classList.toggle("urgent", !s.endless && t <= 20);
    dom.score.textContent = String(Math.max(0, s.score | 0)).padStart(6, "0");
    {   // b24: target counter = what is still alive in the air / on the ground / at sea, plus mission progress
      const cn = s.counts || { air: 0, gnd: 0, sea: 0 };
      const need = s.objectives.reduce((a, o) => a + (o.kind === "land" ? 0 : o.need), 0), got = s.objectives.reduce((a, o) => a + (o.kind === "land" ? 0 : Math.min(o.need, s.progress[o.kind] || 0)), 0);
      const frac = (alive, n) => `${Math.max(0, (n || 0) - (alive || 0))}/${n || 0}`;
      const html = `<div class="tally"><span class="air${cn.air ? "" : " zero"}">AIR<b>${frac(cn.air, cn.airN)}</b></span><span class="gnd${cn.gnd ? "" : " zero"}">GND<b>${frac(cn.gnd, cn.gndN)}</b></span><span class="sea${cn.sea ? "" : " zero"}">SEA<b>${frac(cn.sea, cn.seaN)}</b></span></div><div class="tally"><span>MISSION<b>${got}</b></span></div>`;
      if (html !== dom._tally) { dom._tally = html; if (dom.obj) dom.obj.innerHTML = html; }
      const setN = (id, n) => { const node = el(id); if (node && node.textContent !== String(n)) node.textContent = String(n); };
      setN("tally-air", Math.max(0, cn.air || 0));
      setN("tally-gnd", Math.max(0, cn.gnd || 0));
      setN("tally-sea", Math.max(0, cn.sea || 0));
      const tally = el("tgt-tally");
      if (tally) {
        tally.querySelector(".air")?.classList.toggle("zero", !(cn.air > 0));
        tally.querySelector(".gnd")?.classList.toggle("zero", !(cn.gnd > 0));
        tally.querySelector(".sea")?.classList.toggle("zero", !(cn.sea > 0));
      }
    }
    { const hp = Math.round(Math.max(0, Math.min(100, s.hull ?? 100))), bar = el("hud-hull"); if (bar) { bar.style.width = hp + "%"; bar.classList.toggle("critical", hp < 30); bar.parentElement.setAttribute("aria-valuenow", hp); const hv = el("hud-hull-value"); if (hv) hv.textContent = hp + "%"; }
      const hm = el("health-fill"); if (hm) { hm.style.width = hp + "%"; hm.classList.toggle("critical", hp < 30); }
      const hv2 = el("health-val"); if (hv2) hv2.textContent = hp + "%";
      const segs = el("hud-hull-seg");
      if (segs) {
        segs.setAttribute("aria-valuenow", String(hp));
        segs.classList.toggle("amber", hp <= 60 && hp > 30);
        segs.classList.toggle("red", hp <= 30);
        const lit = Math.max(0, Math.min(10, Math.round(hp / 10)));
        const cells = segs.children;
        for (let i = 0; i < cells.length; i++) cells[i].classList.toggle("on", i < lit);
      }
    }
    {   // remaining aircraft: tiny jet silhouettes
      const lv = Math.max(0, Math.min(s.livesMax || 5, s.lives ?? 5));
      if (dom.hp) {
        const sq = dom.hp.children; dom.hp.style.setProperty("--hull", String(Math.round(Math.max(0, Math.min(100, s.hull ?? 100)))) + "%");
        for (let i = 0; i < sq.length; i++) sq[i].classList.toggle("off", i >= lv);
        dom.hp.classList.toggle("low", lv <= 2);
      }
      const jets = el("hud-life-jets");
      if (jets) {
        const ic = jets.children;
        for (let i = 0; i < ic.length; i++) ic[i].classList.toggle("off", i >= lv);
        jets.classList.toggle("low", lv <= 2);
      }
    }
    {   // b26: fuel dial (EMPTY..FULL), ops panel (loading / takeoff), auto-land button
      const fv = Math.max(0, Math.min(1, s.fuel ?? 1)), nd = $n("fuel-needle"), fd = $n("fuel-dial");
      if (nd) nd.style.transform = `rotate(${(-120 + fv * 240).toFixed(1)}deg)`;
      if (fd) fd.classList.toggle("low", fv < 0.22);
      const fb = $n("hud-fuelbar-fill"); if (fb) fb.style.width = (fv * 100).toFixed(0) + "%";
      const op = $n("ops-panel"), mode = s.ops;
      if (op) {
        const show = mode === "load" || mode === "reload" || mode === "ready";
        op.classList.toggle("hidden", !show);
        if (show) {
          $n("ops-title").textContent = `${s.missionName ? s.missionName + " · " : ""}${tr(mode === "ready" ? "AIRCRAFT READY · FUEL & WEAPONS LOADED" : mode === "load" ? "LOADING AMMO + FUEL" : "REFUELING + REARMING")}`;
          const k = s.opsK || { kf: 1, ka: 1 };
          $n("ops-fuel").style.width = (k.kf * 100).toFixed(0) + "%"; $n("ops-ammo").style.width = (k.ka * 100).toFixed(0) + "%";
          $n("btn-takeoff").classList.toggle("hidden", mode !== "ready");
        }
      }
      if (s.night) { window.__nvAuto = 1; setNV(true); } else { window.__nvAuto = 0; setNV(false); } document.body.classList.toggle("night", !!s.night);
      { const sx = $n("btn-six"); if (sx) sx.classList.toggle("warn", !!s.six); }
      const al = $n("btn-autoland");
      if (al) { const approach = mode === "app" || mode === "final", dry = fv <= 0 || !!s.crashing; al.classList.remove("hidden"); al.disabled = dry; al.classList.toggle("dead", dry); al.classList.toggle("urgent", approach && !dry); al.textContent = approach ? "GO AROUND" : "AUTO LAND"; }
      const mb = $n("btn-moab"), sb = $n("btn-shield");
      if (mb) { const n = s.moabs ?? 0; mb.classList.toggle("empty", n <= 0); const c = mb.querySelector(".cnt"); if (c) c.textContent = String(n); }
      if (sb) { sb.classList.toggle("on", (s.shieldT || 0) > 0); const c = sb.querySelector(".cnt"); if (c) c.textContent = (s.shieldT || 0) > 0 ? s.shieldT.toFixed(1) : String(s.shields ?? 0); }
    }
    dom.spd.textContent = Number.isFinite(s.player.speed) ? Math.round(s.player.speed * 3.6) : "0"; if (dom.thr) dom.thr.textContent = dom.spd.textContent;
    dom.alt.textContent = Number.isFinite(s.player.pos.y) ? Math.round(s.player.pos.y) : "0"; if (dom.fl) dom.fl.textContent = s.player.flares ?? 0; if (dom.trk) dom.trk.classList.toggle("on", !!s.track);
    // weapons: the same ring (arc = how much is ready) on all three buttons
    const rack = s.rack || 10;
    const ringSet = (b, p, cls, cnt) => {
      if (!b) return;
      b.style.setProperty("--p", String(Math.round(Math.max(0, Math.min(1, p)) * 100)));
      for (const k of ["empty", "low", "hot"]) b.classList.toggle(k, k === cls);
      const c = b.querySelector(".cnt"); if (c && c.textContent !== cnt) c.textContent = cnt;
    };
    const R_ = s.player.rockets, B_ = s.player.bombs;
    ringSet(dom.bMsl, (R_ + (s.rocketRefill || 0)) / rack, R_ <= 0 ? "empty" : R_ <= 3 ? "low" : "", String(R_));
    ringSet(dom.bBomb, (B_ + (s.bombRefill || 0)) / rack, B_ <= 0 ? "empty" : B_ <= 3 ? "low" : "", String(B_));
    const heat = Math.max(0, Math.min(1, s.heat || 0));
    ringSet(dom.bGun, 1 - heat, s.overheated ? "hot" : heat > 0.7 ? "low" : "", s.overheated ? "COOL" : "");
    if (dom.heat) { dom.heat.style.width = Math.round(heat * 100) + "%"; dom.heat.style.background = s.overheated ? "#ff3b3b" : heat > 0.7 ? "#ffb02e" : "#38e8ff"; }
    dom.heatRow?.classList.toggle("hot", !!s.overheated);
    const lo = !!s.lowAlt && !s.crashing;
    dom.low?.classList.toggle("on", lo); dom.edge?.classList.toggle("on", lo);
    if (s.alert) { dom.alert.textContent = s.alert; dom.alert.classList.remove("hidden"); } else dom.alert.classList.add("hidden");
  }

  // b26: short, transparent, colour-coded messages (green = good, amber = warning, red = danger, blue-grey = info); max 2 on screen, ~1.3 s
  function toast(msg, kind) {
    let k = typeof kind === "string" ? kind : "";
    if (!k) k = /eject|crash|destroy|shot down|lost|damage|hit!|collision|flak|critical|no lives|empty/i.test(msg) ? "bad" : /warn|low|fuel|ammo|incoming|lock|missile!|danger|overheat|pull up/i.test(msg) ? "warn" : /\+|got|complete|clear|life|safe|back|good|ready|refuel|landed|kill|splash|target/i.test(msg) ? "good" : "info";
    const d = document.createElement("div");
    d.className = "toast t-" + k;
    d.textContent = tr(String(msg)).toUpperCase();
    dom.toasts.appendChild(d);
    while (dom.toasts.children.length > 2) dom.toasts.firstChild.remove();
    setTimeout(() => d.remove(), k === "bad" ? 1800 : 1250);
  }
  function hurtFlash() { dom.flash.style.opacity = "1"; setTimeout(() => { dom.flash.style.opacity = "0"; }, 160); }
  function clear() { dom.low?.classList.remove("on"); dom.edge?.classList.remove("on");
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); }

  resize();
  return { draw, resize, toast, hurtFlash, clear };
}
