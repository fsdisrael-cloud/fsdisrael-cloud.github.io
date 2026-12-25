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
    if (!plane) { group.visible = false; return { mach: false, fov: 0 }; }
    attach(plane);
    const mach = speed >= 340;
    cone.visible = false;
    coneMat.opacity = 0;
    cone.scale.setScalar(0.4);
    if (mach && !machOn && elapsed - boomAt > 2.4) {
      boomAt = elapsed;
      audio?.sonicBoom?.();
    }
    machOn = mach;
    for (const r of ribbons) {
      r.visible = false;
      r.material.opacity = 0;
    }
    const hudSpd = speed * 3.6;
    const warp = THREE.MathUtils.clamp((hudSpd - 650) / 220, 0, 1) * 0.22 + boost * 0.08;
    return { mach, fov: warp * (craft === "roadster" ? 8 : 6) };
  }

  function hide() {
    group.visible = false;
  }

  return { update, hide, group, cone };
}

export function springDamp(current, target, vel, dt, stiffness = 18, damping = 7.5) {
  const a = (target - current) * stiffness - vel * damping;
  vel += a * dt;
  current += vel * dt;
  return [current, vel];
}
