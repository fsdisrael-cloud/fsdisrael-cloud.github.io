// Ubu HUD: round radar (top), target markers / lock / crosshair / bomb circle (2D overlay), DOM readouts.
import * as THREE from "three";
import { placeLabel } from "./labelplace.js?v=68";
// b73: concentric lock reticle replaces square boxes and X marks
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
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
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

  /** Delicate concentric lock: outer ring closes onto the inner ring. Silhouette stays clear. */
  function lockReticle(x, y, k, locked, color) {
    const outer = 22 + (1 - Math.min(1, k)) * 28;
    const inner = 11;
    ctx.save();
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, y, outer, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, inner, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = locked ? 0.95 : 0.78;
    ctx.strokeStyle = color;
    ctx.lineWidth = locked ? 1.45 : 1.1;
    ctx.beginPath(); ctx.arc(x, y, outer, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, inner, 0, Math.PI * 2); ctx.stroke();
    if (locked) {
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }


  // ===== b26: helmet-mounted display (F-35 HMDS / JHMCS style): green symbology, amber cues, pitch ladder, tapes, designator boxes =====
  const HG = "#4dff91", HA = "#ffb52e", HC = "#3de8ff", HR = "#ff4d4d", HK = "rgba(0,12,4,0.8)";
  const _hv = new THREE.Vector3(), _hr = new THREE.Vector3(), _hu = new THREE.Vector3(), _hd = new THREE.Vector3();
  let hmdK = 0, smPitch = 0, smBank = 0;
  function hudTone(s) {
    const hull = s.hull ?? 100;
    const incoming = !!s.incoming || (s.missiles || []).some((m) => m.active && m.enemy);
    if (incoming || hull < 28 || (s.critical || 0) > 0 || s.lockTarget) return { main: HR, cue: HR, glow: "rgba(255,70,70,0.55)", name: "danger" };
    if (s.lockCand || ((s.lockTime || 0) > 0 && (s.lockTime || 0) < 1)) return { main: HA, cue: HA, glow: "rgba(255,180,60,0.5)", name: "caution" };
    if ((s.fuel ?? 1) < 0.2 || s.lowAlt) return { main: HA, cue: HA, glow: "rgba(255,180,60,0.5)", name: "caution" };
    const mach = (s.player?.speed || 0) / 340.3;
    if (s.boost || s.coldGas || mach >= 1) return { main: HC, cue: HC, glow: "rgba(60,230,255,0.55)", name: "boost" };
    return { main: HG, cue: HA, glow: "rgba(90,255,170,0.55)", name: "normal" };
  }
  function hline(x1, y1, x2, y2, col, lw = 1.6) {
    ctx.lineWidth = lw + 2; ctx.strokeStyle = HK; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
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
    ctx.save(); ctx.globalAlpha = 0.55 + 0.45 * hmdK; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.shadowColor = tone.glow; ctx.shadowBlur = 4;
    const cx = W / 2, cy = H / 2, sc = Math.min(W, H) / 420;
    const land = W > H;
    _hd.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    _hr.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
    const hp = (deg, side = 0) => { const a = deg * Math.PI / 180; _hv.copy(P.pos).addScaledVector(_hd, Math.cos(a) * 1000).addScaledVector(_hu.set(0, 1, 0), Math.sin(a) * 1000).addScaledVector(_hr, side); return project(_hv, cam); };
    // pitch ladder + artificial horizon: screen-locked, rolls with the jet, slides with pitch
    const kAtt = 1 - Math.exp(-Math.max(0.008, dt) * 14);
    smPitch += ((P.pitch || 0) - smPitch) * kAtt;
    let bankErr = (P.bank || 0) - smBank;
    if (bankErr > Math.PI) bankErr -= Math.PI * 2;
    if (bankErr < -Math.PI) bankErr += Math.PI * 2;
    smBank += bankErr * kAtt;
    const pitchDeg = smPitch * 180 / Math.PI;
    const roll = smBank;
    const ppd = (land ? 6.4 : 7.6) * sc;
    // bank-angle arc: ticks stay world-level while the aircraft pointer rolls with the jet
    ctx.save();
    ctx.translate(cx, cy - (land ? 78 : 108) * sc);
    ctx.strokeStyle = HGX; ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.arc(0, 0, 46 * sc, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
      const r0 = 46 * sc, r1 = r0 + (a % 30 === 0 ? 8 : 5) * sc;
      const ang = -Math.PI / 2 + a * Math.PI / 180;
      ctx.beginPath(); ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0); ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1); ctx.stroke();
    }
    ctx.rotate(-roll);
    ctx.fillStyle = HAX;
    ctx.beginPath(); ctx.moveTo(0, -46 * sc); ctx.lineTo(-5 * sc, -36 * sc); ctx.lineTo(5 * sc, -36 * sc); ctx.closePath(); ctx.fill();
    ctx.restore();
    // aircraft waterline stays screen-fixed so roll is read against the moving horizon
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = HAX; ctx.fillStyle = HAX; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-28 * sc, 0); ctx.lineTo(-12 * sc, 0); ctx.lineTo(-12 * sc, 6 * sc);
    ctx.moveTo(28 * sc, 0); ctx.lineTo(12 * sc, 0); ctx.lineTo(12 * sc, 6 * sc);
    ctx.moveTo(0, -5 * sc); ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 2.1 * sc, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-roll);
    for (let d = -40; d <= 40; d += 5) {
      const y = (pitchDeg - d) * ppd;
      if (Math.abs(y) > (land ? 118 : 168) * sc) continue;
      const half = (d === 0 ? 118 : Math.abs(d) % 10 === 0 ? 78 : 52) * sc;
      const gap = 22 * sc;
      if (d === 0) {
        hline(-half - 18 * sc, y, -gap, y, HGX, 1.7);
        hline(gap, y, half + 18 * sc, y, HGX, 1.7);
        continue;
      }
      const tick = (d > 0 ? 1 : -1) * 9 * sc;
      if (d < 0) {
        for (const s of [-1, 1]) {
          for (let q = 0; q < 3; q++) {
            const x0 = s * (gap + 8 * sc + q * 18 * sc), x1 = x0 + s * 11 * sc;
            hline(x0, y, x1, y, HGX, 1.35);
          }
          hline(s * half, y, s * half, y + tick, HGX, 1.4);
        }
      } else {
        hline(-half, y, -gap, y, HGX, 1.55);
        hline(gap, y, half, y, HGX, 1.55);
        hline(-half, y, -half, y + tick, HGX, 1.45);
        hline(half, y, half, y + tick, HGX, 1.45);
      }
      if (d % 10 === 0) {
        htext((d > 0 ? "+" : "") + d, -half - 16 * sc, y, HGX, 12 * sc);
        htext((d > 0 ? "+" : "") + d, half + 16 * sc, y, HGX, 12 * sc);
      }
    }
    ctx.restore();
    // heading compass tape
    const hdg = (((-P.yaw * 180 / Math.PI) % 360) + 360) % 360;
    const ty = (land ? 28 : 36) * sc, tw = Math.min(W * (land ? 0.34 : 0.56), 320 * sc);
    hline(cx - tw / 2, ty + 11 * sc, cx + tw / 2, ty + 11 * sc, HGX, 1.15);
    for (let d = Math.floor((hdg - 36) / 5) * 5; d <= hdg + 36; d += 5) {
      const x = cx + (d - hdg) / 36 * tw / 2, dd = ((d % 360) + 360) % 360, major = dd % 10 === 0;
      if (x < cx - tw / 2 - 2 || x > cx + tw / 2 + 2) continue;
      hline(x, ty + 11 * sc, x, ty + (major ? 3 : 7) * sc, HGX, 1.15);
      if (dd % 30 === 0) htext(dd === 0 ? "N" : dd === 90 ? "E" : dd === 180 ? "S" : dd === 270 ? "W" : String(dd).padStart(3, "0"), x, ty - 5 * sc, HGX, 10 * sc);
    }
    hline(cx, ty + 13 * sc, cx - 6 * sc, ty + 21 * sc, HAX, 1.5); hline(cx, ty + 13 * sc, cx + 6 * sc, ty + 21 * sc, HAX, 1.5);
    htext(String(Math.round(hdg) % 360).padStart(3, "0"), cx, ty + 32 * sc, HGX, 13 * sc);

    // scrolling airspeed / Mach tape (left) and altitude tape (right)
    const kts = P.speed * 1.94384, mach = P.speed / 340.3, alt = P.pos.y;
    const yL = cy, xL = land ? Math.max(78, W * 0.16) : Math.max(52, W * 0.16), xR = W - xL;
    const tape = (x, val, step, side, label, fmt) => {
      const hh = (land ? 78 : 92) * sc, px = 16 * sc;
      ctx.save(); ctx.beginPath(); ctx.rect(side < 0 ? x - 62 * sc : x - 4 * sc, yL - hh - 4, 66 * sc, hh * 2 + 8); ctx.clip();
      for (let k = -8; k <= 8; k++) {
        const v0 = Math.round(val / step) * step + k * step, y = yL - (v0 - val) / step * px;
        if (Math.abs(y - yL) > hh + 8) continue;
        const major = Math.abs(v0 / step) % 2 < 0.01 || Math.abs((v0 / step) % 2) > 1.99;
        hline(x, y, x + side * (major ? 9 : 5) * sc, y, HGX, 1.2);
        if (major && Math.abs(y - yL) > 13 * sc) htext(fmt(v0), x + side * 28 * sc, y, HGX, 10 * sc);
      }
      ctx.restore();
      hline(x, yL - hh, x, yL + hh, HGX, 1.15);
      const bw = 52 * sc, bh = 20 * sc, bx = side > 0 ? x + 6 * sc : x - 6 * sc - bw;
      caretBox(bx, yL, bw, bh, HGX);
      const caretX = side > 0 ? x + 2 * sc : x - 2 * sc;
      ctx.beginPath(); ctx.moveTo(caretX, yL); ctx.lineTo(caretX + side * 7 * sc, yL - 6 * sc); ctx.lineTo(caretX + side * 7 * sc, yL + 6 * sc); ctx.closePath();
      ctx.fillStyle = HGX; ctx.fill();
      htext(fmt(val), bx + bw / 2, yL, HGX, 13 * sc);
      htext(label, x + side * 18 * sc, yL - hh - 12 * sc, HGX, 9 * sc);
    };
    tape(xL, kts, 20, -1, "KTS", (v) => String(Math.max(0, Math.round(v))));
    tape(xR, alt, 50, 1, "ALT M", (v) => String(Math.max(0, Math.round(v))));
    if (mach >= 0.85 || (s.throttle || 0) > 0.92) htext("M " + mach.toFixed(2), xL - 8 * sc, yL + 22 * sc, mach >= 1 ? HAX : HGX, 11 * sc, "right");
    // vertical speed caret beside the altitude tape
    const vs = P.vel ? P.vel.y : 0, vsH = Math.max(-36, Math.min(36, vs * 0.35)) * sc;
    hline(xR + 10 * sc, yL, xR + 10 * sc, yL - vsH, vs >= 0 ? HGX : HAX, 1.6);
    hline(xR + 6 * sc, yL - vsH, xR + 14 * sc, yL - vsH, vs >= 0 ? HGX : HAX, 1.4);

    // flight-path marker / velocity vector  -(o)-  and boresight
    _hv.copy(P.pos).addScaledVector(P.vel && P.vel.lengthSq() > 1 ? _hu.copy(P.vel).normalize() : s.fwd, 600);
    const fp = project(_hv, cam);
    if (fp.on) {
      ctx.save(); ctx.translate(fp.x, fp.y); ctx.rotate(roll);
      for (const pass of [0, 1]) {
        ctx.lineWidth = pass ? 1.55 : 3.4; ctx.strokeStyle = pass ? HGX : HK;
        ctx.beginPath(); ctx.arc(0, 0, 7 * sc, 0, 7);
        ctx.moveTo(-7 * sc, 0); ctx.lineTo(-18 * sc, 0);
        ctx.moveTo(7 * sc, 0); ctx.lineTo(18 * sc, 0);
        ctx.moveTo(0, -7 * sc); ctx.lineTo(0, -14 * sc); ctx.stroke();
      }
      ctx.restore();
    }
    _hv.copy(P.pos).addScaledVector(s.fwd, 600); const bs = project(_hv, cam);
    if (bs.on) {
      hline(bs.x - 8 * sc, bs.y, bs.x - 3 * sc, bs.y, HGX, 1.25);
      hline(bs.x + 3 * sc, bs.y, bs.x + 8 * sc, bs.y, HGX, 1.25);
      hline(bs.x, bs.y - 8 * sc, bs.x, bs.y - 3 * sc, HGX, 1.25);
      hline(bs.x, bs.y + 3 * sc, bs.x, bs.y + 8 * sc, HGX, 1.25);
    }

    // box-free corner status
    const hull = Math.round(Math.max(0, Math.min(100, s.hull ?? 100)));
    const wave = (document.getElementById("hud-level")?.textContent || "LEVEL").replace("LEVEL ", "W");
    const rk = s.rockets ?? s.player.rockets ?? 0, rack = s.rack || 10;
    htext("SCORE  " + (s.score || 0), 12 * sc, (land ? 16 : 20) * sc, HGX, 11 * sc, "left");
    htext(wave, W - 12 * sc, (land ? 16 : 20) * sc, HGX, 11 * sc, "right");
    // b75: keep HULL / FUEL / MSL clear of the tactile throttle, stick, and weapon buttons
    const statusY = land ? H - (H < 430 ? 128 : 172) : 118;
    htext("HULL  " + hull + "%", 14 * sc, statusY, hull < 30 ? HR : HGX, 11 * sc, "left");
    htext("MSL  " + rk + "/" + rack, W - 58 * sc, statusY, rk <= 2 ? HAX : HGX, 11 * sc, "right");
    const fuelK = Math.max(0, Math.min(1, s.fuel ?? 1));
    htext("FUEL  " + Math.round(fuelK * 100), cx, statusY, fuelK < 0.2 ? HAX : HGX, 10 * sc);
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
  function setNV(on) { on = false; nvOn = on;   /* b36: NVG removed (black screen on iPhone) */ window.__nv = on; document.body.classList.toggle("nv", on); }
  addEventListener("keydown", (e) => { if ((e.key === "n" || e.key === "N") && document.body.classList.contains("cockpit")) setNV(!nvOn); });
  document.getElementById("nv-btn")?.addEventListener("click", () => setNV(!nvOn));

  function draw(s, dt) {
    placed.length = 0;   // b65: per-frame label layout (tags never stack)
    { const now = performance.now(); if (now - obsT > 500) { obsT = now; obs.length = 0; for (const e of document.querySelectorAll("#hud-level, .top-row > *, #fuel-dial")) { const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && e.offsetParent !== null) obs.push({ x: r.left, y: r.top, w: r.width, h: r.height }); } } for (const o of obs) placed.push(o); }   // DOM pills are obstacles too
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const eb = el("btn-eject"); if (eb) { eb.classList.toggle("hidden", !(s.critical > 0)); if (s.critical > 0) el("eject-count").textContent = Math.ceil(s.critical); }
    const cockpitView = s.viewMode === "cockpit";
    if (cockpitView !== document.body.classList.contains("cockpit")) { document.body.classList.toggle("cockpit", cockpitView); }
    paintNV(!!s.night && document.body.classList.contains("in-game"));
    if (!s.player) return;
    const cam = s.camera;
    try { drawHMD(s, dt); } catch (e) { /* never break the frame */ }
    // chase crosshair is replaced by the holographic boresight + flight-path marker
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
        if ((t === s.lockCand || t === s.lockTarget) && s.lockTime > 0) {
          const k = Math.min(1, s.lockTime / 1), R = 78 - k * 46;
          const col = k >= 1 ? "#9dffb8" : "#ffc45a";
          ctx.save(); ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 8;
          ctx.lineWidth = 1.35; ctx.beginPath(); ctx.arc(pr.x, pr.y, R, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 1.05; ctx.beginPath(); ctx.arc(pr.x, pr.y, R * 0.62, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(pr.x, pr.y, R * 0.28, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
          label(pr.x, pr.y + R + 14, (k >= 1 ? "LOCK  " : "ACQ  ") + (d < 1000 ? Math.round(d) + " m" : (d / 1000).toFixed(1) + " km"), col, 10);
        }
        if (t.kind === "bossweapon" && t.maxHp && d < 6500) {   // b68: each boss weapon shows its own health bar + name
          const w = 34, y = pr.y - Math.max(18, Math.min(40, 2600 / Math.max(d, 1) * 3)), f = Math.max(0, t.hp / t.maxHp);
          ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(pr.x - w / 2 - 1, y - 1, w + 2, 5);
          ctx.fillStyle = f > 0.5 ? "#ffb347" : f > 0.25 ? "#ff7a2e" : "#ff3b30"; ctx.fillRect(pr.x - w / 2, y, w * f, 3); ctx.restore();
          if (d < 180) label(pr.x, y - 6, ({ gun: "CANNON", msl: "MISSILES", laser: "LASER", flare: "FLARES", mine: "MINES" })[t.role] || "WEAPON", "rgba(255,200,160,0.85)", 9);
        }
        if (t.kind === "boss" && t !== s.lockTarget && t !== s.lockCand) {
          const R = Math.max(22, Math.min(48, 2800 / Math.max(d, 1)));
          ctx.save(); ctx.strokeStyle = "rgba(255,170,110,0.7)"; ctx.lineWidth = 1.15;
          ctx.beginPath(); ctx.arc(pr.x, pr.y, R, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        if (t === s.lockTarget) {
          const R = Math.max(18, Math.min(42, 2400 / Math.max(d, 1) * (t.radius / 8) + 12)), pu = 1 + 0.04 * Math.sin(s.elapsed * 8);
          const lc = air ? "#ff8a62" : t.kind === "ship" ? "#d2a0ff" : "#ffc45a";
          ctx.save(); ctx.strokeStyle = lc; ctx.shadowColor = lc; ctx.shadowBlur = 7; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(pr.x, pr.y, R * pu, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 1.05; ctx.beginPath(); ctx.arc(pr.x, pr.y, R * pu * 0.58, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(pr.x, pr.y, R * pu * 0.28, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
          if (!(s.lockTime > 0)) label(pr.x, pr.y + R * pu + 14, `${air ? "AIR" : t.kind === "ship" ? "SEA" : "GND"} ${d < 1000 ? Math.round(d) + "m" : (d / 1000).toFixed(1) + "km"}`, "rgba(255,225,200,0.9)", 11);
        } else {
          // tiny subtle tick above the model (never covers it): chevron for air, dot for ground
          const ty = pr.y - Math.max(12, Math.min(30, 1800 / Math.max(d, 1) * (t.radius / 8) + 8));
          ctx.save(); ctx.fillStyle = air ? "rgba(255,70,60,0.22)" : "rgba(255,160,70,0.2)"; ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = 1; ctx.beginPath();
          if (air) { ctx.moveTo(pr.x - 4.5, ty - 4); ctx.lineTo(pr.x + 4.5, ty - 4); ctx.lineTo(pr.x, ty + 3); ctx.closePath(); } else ctx.rect(pr.x - 2.5, ty - 2.5, 5, 5);
          ctx.stroke(); ctx.fill(); ctx.restore();
        }
      } else if (t.kind === "jet") arrows.push({ t, d: d * 0.6, dist: d, pr });
      else if (t.objective) arrows.push({ t, d, pr });
    }
    // A soft lead/pursuit cue rewards aiming ahead instead of magnetically snapping shots.
    const pursuit = s.lockTarget || s.lockCand;
    if (pursuit?.kind === "jet" && pursuit.alive) {
      v.copy(pursuit.pos).addScaledVector(pursuit.vel, Math.min(1.2, pursuit.pos.distanceTo(s.player.pos) / 650));
      const lead = project(v, cam), target = project(pursuit.pos, cam);
      if (lead.on && target.on) { ctx.save(); ctx.strokeStyle = "rgba(160,230,220,.45)"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(target.x,target.y); ctx.lineTo(lead.x,lead.y); ctx.stroke(); ctx.beginPath(); ctx.arc(lead.x, lead.y, 5.2, 0, Math.PI * 2); ctx.lineWidth = 1.15; ctx.strokeStyle = "#b8f0e6"; ctx.stroke(); ctx.restore(); }
    }
    // friendly forces: small green diamond markers (never targetable)
    for (const a of s.allies || []) {
      if (!a.alive) continue;
      const d = a.pos.distanceTo(s.player.pos);
      if (d > 7000) continue;
      const pr = project(a.pos, cam);
      if (!pr.on) continue;
      const r = Math.max(10, Math.min(30, 1800 / Math.max(d, 1) * (a.radius / 8)));
      brackets(pr.x, pr.y, r, "#3dff8b", 2.2);
      if (d < 1800) label(pr.x, pr.y - r - 8, "FRIEND", ALLY, 10);
    }
    // carrier marker
    if (s.pad) {
      const d = s.pad.pos.distanceTo(s.player.pos), pr = project(s.pad.pos, cam);
      if (pr.on) { circle(pr.x, pr.y, s.landingOpen ? 20 : 12, COL.pad, s.landingOpen ? 3.5 : 2); label(pr.x, pr.y - (s.landingOpen ? 30 : 20), s.landingOpen ? "LAND" : "CARRIER", COL.pad, 12); }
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
      if (pr.on) { circle(pr.x, pr.y, 16, COL.ring, 3); label(pr.x, pr.y - 26, "NEXT", COL.ring, 11); }
      else arrows.push({ t: { kind: "ring", pos: r.pos }, d: r.pos.distanceTo(s.player.pos), pr });
    }
    arrows.sort((a, b) => a.d - b.d);
    arrows.slice(0, 4).forEach((a, i) => {
      const lbl = i === 0 ? (a.d > 1000 ? (a.d / 1000).toFixed(1) + "k" : Math.round(a.d) + "m") : null;
      edgeArrow(a.t.pos, cam, a.t.kind === "jet" ? "#ff2a2a" : (COL[a.t.kind] || "#fff"), false, lbl, i === 0 ? 2.0 : 1.35);
    });   // b72: larger nearest-target edge arrows with distance
    /* b21: horizon cue line removed (read as stray streaks across the sky) */
    const boss=s.targets.find(t=>t.alive&&t.kind==="boss");
    if(boss){const pods=boss.pods.filter(t=>t.alive).length,hp=(boss.hp+boss.pods.reduce((n,t)=>n+(t.alive?t.hp:0),0))/(boss.maxHp+boss.pods.reduce((n,t)=>n+t.maxHp,0));const by=Math.max(H*.11,58);ctx.save();ctx.strokeStyle="rgba(255,180,110,.55)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(W*.34,by);ctx.lineTo(W*.66,by);ctx.stroke();ctx.strokeStyle="#ffb060";ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(W*.34,by);ctx.lineTo(W*.34+(W*.32)*Math.max(0,hp),by);ctx.stroke();htext(`${boss.name}   ${pods} WPNS`, W*.5, by-12, "#ffd2a8", 10);ctx.restore();}
    if(s.landingGuide){const g=s.landingGuide,cx=W*.5,cy=H*.43;ctx.save();ctx.strokeStyle="rgba(220,245,240,.6)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx-42,cy);ctx.lineTo(cx+42,cy);ctx.moveTo(cx,cy-32);ctx.lineTo(cx,cy+32);ctx.stroke();const ex=Math.max(-32,Math.min(32,-g.x*.5)),ey=Math.max(-24,Math.min(24,g.dy*.6));ctx.strokeStyle="#ffb34b";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(cx+ex,cy-25);ctx.lineTo(cx+ex,cy+25);ctx.moveTo(cx-32,cy+ey);ctx.lineTo(cx+32,cy+ey);ctx.stroke();label(cx,cy+48,g.carrier?"CARRIER APPROACH":"RUNWAY APPROACH","#ffce8b",10);ctx.restore();}
    // incoming missiles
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
        label(pr.x, pr.y - r - 6, "MSL " + dist + "m", "#ff5238", 10);
        ctx.restore();
      } else edgeArrow(m.p, cam, "#ff2222", true);
    }
    // CCIP marker
    if (s.ccip) { const pr = project(s.ccip, cam); if (pr.on) { circle(pr.x, pr.y, 9, "#ff8a2a", 3); ctx.fillStyle = "#ff8a2a"; ctx.beginPath(); ctx.arc(pr.x, pr.y, 3, 0, 7); ctx.fill(); } }
    // b21: bomb aim: line from the impact point to the snapped ground target + a bright cross on the target
    if (s.bombAim) {
      const pa = project(s.bombAim, cam), pc = s.ccip ? project(s.ccip, cam) : null;
      if (!pa.on) edgeArrow(s.bombAim, cam, s.bombKind === "ship" ? "#bd6aff" : "#ff9c35", false, s.bombDist ? (s.bombDist > 1000 ? (s.bombDist / 1000).toFixed(1) + "k" : Math.round(s.bombDist) + "m") : null, 1.45);
      if (pa.on) {
        const bc = s.bombKind === "ship" ? "#bd6aff" : "#ff9c35"; ctx.save(); ctx.strokeStyle = bc; ctx.fillStyle = bc;   // b30: sea = purple, ground = orange ctx.shadowColor = "rgba(0,0,0,.8)"; ctx.shadowBlur = 3;
        // b72: in chase view, the 3D depth-tested ccipLine draws the underbelly tether so the fuselage naturally occludes it; keep 2D line in cockpit view
        if (s.viewMode === "cockpit") {
          const fx = pc && pc.on ? pc.x : W / 2, fy = pc && pc.on ? pc.y : H * 0.62;
          ctx.lineWidth = 2.2; ctx.setLineDash([]); ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(pa.x, pa.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
        if (s.tgtFlash > 0) { ctx.lineWidth = 3; ctx.globalAlpha = Math.min(1, s.tgtFlash); ctx.beginPath(); ctx.arc(pa.x, pa.y, 24 + (1.2 - s.tgtFlash) * 40, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
        if (s.bombName) { ctx.font = "700 12px 'Black Ops One', Fredoka, sans-serif"; ctx.textAlign = "left"; ctx.fillText(`TGT ${s.bombName} ${s.bombDist > 1000 ? (s.bombDist / 1000).toFixed(1) + " km" : Math.round(s.bombDist) + " m"}`, pa.x + 22, pa.y - 14); }
        ctx.beginPath(); ctx.arc(pa.x, pa.y, s.bombLocked ? 13 : 10, 0, Math.PI * 2); ctx.lineWidth = 1.2; ctx.stroke();
        ctx.beginPath(); ctx.arc(pa.x, pa.y, 4.5, 0, Math.PI * 2); ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
    }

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

  function label(x, y, text, color, size = 13) {
    ctx.font = `900 ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
    const w = ctx.measureText(text).width + 6, h = size + 4;
    const p = placeLabel(placed, x, y - size * 0.8, w, h);   // b65: nudge away from tags already drawn this frame
    const ny = p.y + size * 0.8;
    if (Math.abs(ny - y) > 1) { ctx.save(); ctx.shadowBlur = 0; ctx.strokeStyle = color; ctx.globalAlpha = 0.45; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - size * 0.35); ctx.lineTo(p.x, ny - size * 0.35 + (ny < y ? size * 0.55 : -size * 0.9)); ctx.stroke(); ctx.restore(); }
    ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,0.9)";
    ctx.strokeText(text, p.x, ny); ctx.fillStyle = color; ctx.fillText(text, p.x, ny);
  }
  function edgeArrow(p, cam, color, warn = false, text = null, sc = 1) {
    // direction in camera space
    v.copy(p).applyMatrix4(cam.matrixWorldInverse);
    let ang = Math.atan2(-v.y, v.x);
    if (v.z > 0 && Math.abs(v.x) < 1e-3) ang = Math.PI / 2;
    const cx = W / 2, cy = H / 2, rx = W / 2 - 46, ry = H / 2 - 56;
    const x = cx + Math.cos(ang) * rx;
    const y = Math.max(H > W ? 138 : 98, Math.min(H - (H > W ? 176 : 86), cy + Math.sin(ang) * ry));
    ctx.save(); ctx.globalAlpha = 0.6; ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc * 0.85, sc * 0.85);
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -11); ctx.quadraticCurveTo(-2, 0, -8, 11); ctx.closePath();
    ctx.lineWidth = 3.5; ctx.strokeStyle = "#000"; ctx.lineJoin = "round"; ctx.stroke();
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
    if (warn) label(x, y + 24, "!", color, 16);
    if (text) label(x - Math.cos(ang) * 34, y - Math.sin(ang) * 26 + 4, text, "rgba(255,225,200,0.9)", 11);
  }

  // ---------- round radar (top left) ----------
  // Rotates with the jet heading (up = where the nose points). Red triangles = enemy planes (pointing along their heading),
  // orange squares = ground targets, orange base icon = army base, green ship icon = carrier. Sweep line + fading trail.
  const RADAR_RANGE = 6500;
  // build 15: brushed-steel bezel with machined chamfer, specular arcs, bolts and dial ticks (pre-rendered once per size)
  let bezelCv = null, bezelS = 0;
  function bezelFor(S, Ro) {
    if (bezelCv && bezelS === S) return bezelCv;
    const cv2 = document.createElement("canvas"); cv2.width = cv2.height = S; bezelS = S; bezelCv = cv2;
    const b = cv2.getContext("2d"), c = S / 2;
    b.beginPath(); b.arc(c, c, Ro, 0, 7); b.fillStyle = "#1a1f26"; b.fill();
    b.save(); b.beginPath(); b.arc(c, c, Ro, 0, 7); b.clip();
    // brushed circular grain: many hairline arcs of varying grey
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 170; i++) {
      const r = Ro * (0.7 + rnd() * 0.3), l = 60 + rnd() * 90;
      b.strokeStyle = `rgba(${l},${l + 6},${l + 14},${0.22 + rnd() * 0.25})`; b.lineWidth = 0.6 + rnd() * 0.7;
      b.beginPath(); b.arc(c, c, r, rnd() * 6.28, rnd() * 6.28 + 2); b.stroke();
    }
    // anisotropic highlight (conic) top-left + lower-right
    const cg = b.createConicGradient ? b.createConicGradient(-2.4, c, c) : null;
    if (cg) { cg.addColorStop(0, "rgba(255,255,255,.55)"); cg.addColorStop(0.1, "rgba(255,255,255,0)"); cg.addColorStop(0.42, "rgba(0,0,0,.42)"); cg.addColorStop(0.55, "rgba(255,255,255,.28)"); cg.addColorStop(0.7, "rgba(0,0,0,.4)"); cg.addColorStop(1, "rgba(255,255,255,.55)"); b.fillStyle = cg; b.fillRect(0, 0, S, S); }
    b.restore();
    // chamfer rim + inner shadow lip
    b.lineWidth = Math.max(1, Ro * 0.03); b.strokeStyle = "rgba(255,255,255,.35)"; b.beginPath(); b.arc(c, c, Ro - b.lineWidth * 0.5, 0, 7); b.stroke();
    b.lineWidth = Math.max(1.5, Ro * 0.05); b.strokeStyle = "rgba(0,0,0,.65)"; b.beginPath(); b.arc(c, c, Ro * 0.9, 0, 7); b.stroke();
    // four hex bolts
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2, x = c + Math.cos(a) * Ro * 0.93, y = c + Math.sin(a) * Ro * 0.93, r = Math.max(1.2, Ro * 0.03);
      b.beginPath(); b.arc(x, y, r, 0, 7); b.fillStyle = "#59616b"; b.fill(); b.lineWidth = 0.8; b.strokeStyle = "rgba(0,0,0,.8)"; b.stroke();
    }
    return cv2;
  }
  function drawRadar(s) {
    const S = radar.width, c = S / 2, R = c - 4 * dpr, u = dpr;
    rctx.setTransform(1, 0, 0, 1, 0, 0);
    rctx.clearRect(0, 0, S, S);
    // bezel
    let g;
    rctx.drawImage(bezelFor(S, R + 3 * u), 0, 0);
    rctx.beginPath(); rctx.arc(c, c, R - 1 * u, 0, 7); rctx.fillStyle = "#06100d"; rctx.fill();
    // scope
    rctx.save(); rctx.beginPath(); rctx.arc(c, c, R - 4 * u, 0, 7); rctx.clip();
    g = rctx.createRadialGradient(c, c, R * 0.05, c, c, R);
    g.addColorStop(0, "#0e3a2c"); g.addColorStop(1, "#04140f");
    rctx.fillStyle = g; rctx.fillRect(0, 0, S, S);
    const yaw = s.player.yaw, cs = Math.cos(yaw), sn = Math.sin(yaw);
    // range rings + cross
    rctx.strokeStyle = "rgba(120,255,190,0.28)"; rctx.lineWidth = 1.2 * u;
    for (const k of [0.33, 0.66, 0.97]) { rctx.beginPath(); rctx.arc(c, c, R * k, 0, 7); rctx.stroke(); }
    rctx.beginPath(); rctx.moveTo(c - R, c); rctx.lineTo(c + R, c); rctx.moveTo(c, c - R); rctx.lineTo(c, c + R); rctx.stroke();
    // compass ticks that turn with the heading
    const north = Math.atan2(-cs, sn);
    for (let i = 0; i < 36; i++) {
      const a = north + (i / 36) * Math.PI * 2, r1 = R * (i % 9 === 0 ? 0.84 : 0.91);
      rctx.beginPath(); rctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); rctx.lineTo(c + Math.cos(a) * R * 0.97, c + Math.sin(a) * R * 0.97);
      rctx.strokeStyle = i % 9 === 0 ? "rgba(190,255,225,0.85)" : "rgba(140,255,200,0.4)"; rctx.stroke();
    }
    rctx.font = `900 ${10 * u}px system-ui, sans-serif`; rctx.textAlign = "center"; rctx.textBaseline = "middle";
    rctx.fillStyle = "#d8fff0"; rctx.fillText("N", c + Math.cos(north) * R * 0.74, c + Math.sin(north) * R * 0.74);
    // sweep
    const sa = sweep % (Math.PI * 2);
    for (let i = 0; i < 14; i++) {
      rctx.beginPath(); rctx.moveTo(c, c); rctx.arc(c, c, R, sa - (i + 1) * 0.055, sa - i * 0.055); rctx.closePath();
      rctx.fillStyle = `rgba(110,255,180,${0.22 * (1 - i / 14)})`; rctx.fill();
    }
    rctx.beginPath(); rctx.moveTo(c, c); rctx.lineTo(c + Math.cos(sa) * R, c + Math.sin(sa) * R);
    rctx.strokeStyle = "rgba(170,255,210,0.95)"; rctx.lineWidth = 1.8 * u; rctx.stroke();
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
    for (const gft of s.gifts || []) {
      const q = toScope(gft);
      const z = 3.2 * u;
      rctx.fillStyle = gft.col || "#ffe14a";
      rctx.fillRect(q.x - z, q.y - z, z * 2, z * 2);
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
    // own jet
    rctx.save(); rctx.translate(c, c);
    rctx.beginPath(); rctx.moveTo(0, -8 * u); rctx.lineTo(5.5 * u, 6 * u); rctx.lineTo(0, 3 * u); rctx.lineTo(-5.5 * u, 6 * u); rctx.closePath();
    rctx.fillStyle = "#ffffff"; rctx.fill(); outline(1.3); rctx.restore();
    // glass glare
    g = rctx.createLinearGradient(0, 0, S, S * 0.6);
    g.addColorStop(0, "rgba(255,255,255,0.20)"); g.addColorStop(0.5, "rgba(255,255,255,0)");
    rctx.beginPath(); rctx.arc(c, c, R - 4 * u, 0, 7); rctx.fillStyle = g; rctx.fill();
    // curved glass: dark edge vignette + soft sky reflection ellipse
    g = rctx.createRadialGradient(c, c, R * 0.62, c, c, R - 3 * u);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.5)");
    rctx.beginPath(); rctx.arc(c, c, R - 4 * u, 0, 7); rctx.fillStyle = g; rctx.fill();
    rctx.save(); rctx.beginPath(); rctx.arc(c, c, R - 5 * u, 0, 7); rctx.clip();
    rctx.translate(c - R * 0.22, c - R * 0.5); rctx.rotate(-0.5); rctx.scale(1, 0.38);
    g = rctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.62); g.addColorStop(0, "rgba(220,240,255,0.16)"); g.addColorStop(1, "rgba(220,240,255,0)");
    rctx.beginPath(); rctx.arc(0, 0, R * 0.62, 0, 7); rctx.fillStyle = g; rctx.fill(); rctx.restore();
  }

  function updateDom(s) {
    const t = s.endless ? Math.floor(s.elapsed || 0) : Math.max(0, Math.ceil(s.timeLeft));
    if (dom.tlabel) dom.tlabel.textContent = s.endless ? "ENDLESS" : "TIME LEFT";
    dom.timer.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
    dom.timer.classList.toggle("urgent", !s.endless && t <= 20);
    dom.score.textContent = s.score;
    {   // b24: target counter = what is still alive in the air / on the ground / at sea, plus mission progress
      const cn = s.counts || { air: 0, gnd: 0, sea: 0 };
      const need = s.objectives.reduce((a, o) => a + (o.kind === "land" ? 0 : o.need), 0), got = s.objectives.reduce((a, o) => a + (o.kind === "land" ? 0 : Math.min(o.need, s.progress[o.kind] || 0)), 0);
      const frac = (alive, n) => `${Math.max(0, (n || 0) - (alive || 0))}/${n || 0}`;
      const html = `<div class="tally"><span class="air${cn.air ? "" : " zero"}">AIR<b>${frac(cn.air, cn.airN)}</b></span><span class="gnd${cn.gnd ? "" : " zero"}">GND<b>${frac(cn.gnd, cn.gndN)}</b></span><span class="sea${cn.sea ? "" : " zero"}">SEA<b>${frac(cn.sea, cn.seaN)}</b></span></div><div class="tally"><span>MISSION<b>${got}</b></span></div>`;
      if (html !== dom._tally) { dom._tally = html; dom.obj.innerHTML = html; }
    }
    { const hp = Math.round(Math.max(0, Math.min(100, s.hull ?? 100))), bar = el("hud-hull"); if (bar) { bar.style.width = hp + "%"; bar.classList.toggle("critical", hp < 30); bar.parentElement.setAttribute("aria-valuenow", hp); el("hud-hull-value").textContent = hp + "%"; } }
    {   // b24: 7 life squares
      const lv = Math.max(0, Math.min(s.livesMax || 5, s.lives ?? 5)), sq = dom.hp.children; dom.hp.style.setProperty("--hull", String(Math.round(Math.max(0, Math.min(100, s.hull ?? 100)))) + "%");
      for (let i = 0; i < sq.length; i++) sq[i].classList.toggle("off", i >= lv);
      dom.hp.classList.toggle("low", lv <= 2);
    }
    {   // b26: fuel dial (EMPTY..FULL), ops panel (loading / takeoff), auto-land button
      const fv = Math.max(0, Math.min(1, s.fuel ?? 1)), nd = $n("fuel-needle"), fd = $n("fuel-dial");
      if (nd) nd.style.transform = `rotate(${(-120 + fv * 240).toFixed(1)}deg)`;
      if (fd) fd.classList.toggle("low", fv < 0.22);
      const op = $n("ops-panel"), mode = s.ops;
      if (op) {
        const show = mode === "load" || mode === "reload" || mode === "ready";
        op.classList.toggle("hidden", !show);
        if (show) {
          $n("ops-title").textContent = tr(mode === "ready" ? "AIRCRAFT READY" : mode === "load" ? "LOADING AMMO + FUEL" : "REFUELING + REARMING");
          const k = s.opsK || { kf: 1, ka: 1 };
          $n("ops-fuel").style.width = (k.kf * 100).toFixed(0) + "%"; $n("ops-ammo").style.width = (k.ka * 100).toFixed(0) + "%";
          $n("btn-takeoff").classList.toggle("hidden", mode !== "ready");
        }
      }
      if (s.night && !s._nvA && !window.__nvAuto) { window.__nvAuto = 1; setNV(true); } if (!s.night) window.__nvAuto = 0; document.body.classList.toggle("night", !!s.night);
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
    ringSet(dom.bMsl, (R_ + (s.rocketRefill || 0)) / rack, R_ <= 0 ? "empty" : R_ <= 3 ? "low" : "", `${R_}/${rack}`);
    ringSet(dom.bBomb, (B_ + (s.bombRefill || 0)) / rack, B_ <= 0 ? "empty" : B_ <= 3 ? "low" : "", `${B_}/${rack}`);
    const heat = Math.max(0, Math.min(1, s.heat || 0));
    ringSet(dom.bGun, 1 - heat, s.overheated ? "hot" : heat > 0.7 ? "low" : "", s.overheated ? "COOLING" : heat > 0.02 ? `${Math.round((1 - heat) * 100)}%` : "READY");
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
