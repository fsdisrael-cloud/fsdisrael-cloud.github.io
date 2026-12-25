// Build 75: cinematic flight FX — Mach condensation cone, wingtip ribbons,
// speed-line FOV warp, and a brief kill-cam punch.
import * as THREE from "three";

export function createCinema(scene) {
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xf4f8ff, transparent: true, opacity: 0, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(3.6, 9.5, 28, 1, true), coneMat);
  cone.rotation.x = Math.PI / 2;
  cone.position.z = 0.4;
  cone.visible = false;
  cone.frustumCulled = false;

  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0xe8f6ff, transparent: true, opacity: 0, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
  });
  const ribbons = [-1, 1].map((s) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 7.5), ribbonMat.clone());
    m.position.set(s * 5.6, -0.1, 2.4);
    m.rotation.y = s * 0.08;
    m.visible = false;
    return m;
  });

  const streakCanvas = document.createElement("canvas");
  streakCanvas.width = 256; streakCanvas.height = 256;
  const sg = streakCanvas.getContext("2d");
  sg.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    sg.strokeStyle = `rgba(210,240,255,${0.08 + (i % 5) * 0.03})`;
    sg.lineWidth = 1.2;
    sg.beginPath();
    sg.moveTo(128 + Math.cos(a) * 28, 128 + Math.sin(a) * 28);
    sg.lineTo(128 + Math.cos(a) * 126, 128 + Math.sin(a) * 126);
    sg.stroke();
  }
  const streakTex = new THREE.CanvasTexture(streakCanvas);
  const streakEl = document.createElement("div");
  streakEl.id = "speed-streaks";
  streakEl.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:6;opacity:0;mix-blend-mode:screen;background:center/cover no-repeat;";
  streakEl.style.backgroundImage = `url(${streakCanvas.toDataURL("image/png")})`;
  document.body.appendChild(streakEl);

  let machOn = false, boomAt = -99;
  const group = new THREE.Group();
  group.add(cone, ...ribbons);
  group.visible = false;

  function attach(plane) {
    if (!plane) return;
    if (group.parent !== plane) plane.add(group);
    group.visible = true;
  }

  function update({ plane, speed, boost, rolling, craft, elapsed, audio }) {
    if (!plane) { group.visible = false; streakEl.style.opacity = "0"; return { mach: false, fov: 0 }; }
    attach(plane);
    const mach = speed >= 340;
    const coneK = THREE.MathUtils.clamp((speed - 380) / 80, 0, 1);
    cone.visible = false;
    coneMat.opacity = 0;
    cone.scale.setScalar(0.4);
    if (mach && !machOn && elapsed - boomAt > 2.4) {
      boomAt = elapsed;
      audio?.sonicBoom?.();
    }
    machOn = mach;
    const rib = rolling || boost > 0.4 || speed > 260;
    for (const r of ribbons) {
      r.visible = rib;
      r.material.opacity = rib ? 0.28 + boost * 0.25 : 0;
    }
    const hudSpd = speed * 3.6;
    const streakAt = window.__touchDev ? 520 : 650;
    const warp = THREE.MathUtils.clamp((hudSpd - streakAt) / 220, 0, 1) * 0.78 + boost * 0.32;
    const cloud = Math.max(0, arguments[0]?.inCloud || 0);
    streakEl.style.opacity = String(Math.min(0.78, warp * (craft === "roadster" ? 1.15 : 0.95) + Math.min(0.18, cloud * 0.18)));
    streakEl.style.transform = `scale(${1 + warp * 0.08})`;
    return { mach, fov: warp * (craft === "roadster" ? 16 : 12) };
  }

  function hide() {
    group.visible = false;
    streakEl.style.opacity = "0";
  }

  return { update, hide, group, cone };
}

export function springDamp(current, target, vel, dt, stiffness = 18, damping = 7.5) {
  const a = (target - current) * stiffness - vel * damping;
  vel += a * dt;
  current += vel * dt;
  return [current, vel];
}
