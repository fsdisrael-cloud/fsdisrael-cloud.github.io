// Build 89: seat every ground/sea target on the terrain and give it a naked-eye signature.
import * as THREE from "three";

const GROUND = new Set(["tank", "sam", "flak", "base", "infantry"]);
const SEA = new Set(["ship"]);

function strobeMat() {
  return new THREE.MeshBasicMaterial({ color: 0xff6a22, fog: false, toneMapped: false });
}

export function dressTarget(t, { groundAt, biomeId } = {}) {
  if (!t || !t.obj || t.dressed89) return t;
  t.dressed89 = true;
  const ground = GROUND.has(t.kind);
  const sea = SEA.has(t.kind);
  if (!ground && !sea) return t;

  const extra = 1;
  if (extra !== 1) {
    t.obj.scale.multiplyScalar(extra);
    t.radius = (t.radius || 10) * extra;
    if (t.obj.userData) t.obj.userData.radius = (t.obj.userData.radius || 10) * extra;
  }

  const sig = new THREE.Group();
  sig.name = "sig89";
  const desert = biomeId === "oasis" || biomeId === "desert";
  const inv = 1 / Math.max(0.001, t.obj.scale.x || 1);
  sig.scale.setScalar(inv);
  if (ground) {
    const padR = t.kind === "base" ? 7.2 : t.kind === "tank" ? 4.6 : 5.4;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(padR, padR * 1.04, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: desert ? 0x3a342c : 0x2a2e32, roughness: 0.88, metalness: 0.1 })
    );
    pad.position.y = 0.12;
    sig.add(pad);
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(ground ? 0.28 : 0.36, 8, 6), strobeMat());
  beacon.position.y = t.kind === "ship" ? 14 : t.kind === "base" ? 11 : 6.2;
  beacon.name = "strobe89";
  sig.add(beacon);
  const smoke = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 4.2, 7, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x6a6258, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide, fog: true })
  );
  smoke.position.set(0.6, beacon.position.y + 5, 0.2);
  smoke.name = "wisp89";
  sig.add(smoke);
  t.obj.add(sig);
  t.sig89 = sig;
  t.strobe89 = beacon;
  t.wisp89 = smoke;
  seatTarget(t, groundAt);
  return t;
}

export function seatTarget(t, groundAt) {
  if (!t || !t.obj || !groundAt) return;
  if (!(GROUND.has(t.kind) || SEA.has(t.kind))) return;
  t.obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(t.obj);
  if (!Number.isFinite(box.min.y)) return;
  const gy = t.kind === "ship" ? Math.max(0.35, groundAt(t.pos.x, t.pos.z)) : groundAt(t.pos.x, t.pos.z);
  const lift = gy + (t.kind === "ship" ? 0.15 : 0.08) - box.min.y;
  if (Number.isFinite(lift)) {
    t.obj.position.y += lift;
    t.pos.y = t.obj.position.y;
  }
  t.seatY89 = t.obj.position.y - gy;
  t.obj.visible = true;
}

export function tickTargetSignature(t, elapsed) {
  if (!t?.alive || !t.sig89) return;
  const strobe = t.strobe89;
  const wisp = t.wisp89;
  const on = Math.sin(elapsed * 8 + (t.t || 0)) > 0.05;
  if (strobe) {
    strobe.visible = true;
    strobe.material.color.setHex(on ? 0xffb040 : 0xff3a18);
    strobe.scale.setScalar(on ? 1.05 : 0.72);
  }
  if (wisp) {
    wisp.rotation.y = elapsed * 0.4;
    wisp.position.y = (strobe?.position.y || 9) + 5 + Math.sin(elapsed * 1.6) * 0.6;
    wisp.material.opacity = 0.28 + 0.12 * Math.sin(elapsed * 2.2);
  }
}

export function reseatMoving(t, groundAt) {
  if (!t?.alive || !groundAt) return;
  if (t.kind !== "tank" && t.kind !== "ship") return;
  const gy = t.kind === "ship" ? Math.max(0.35, groundAt(t.pos.x, t.pos.z)) : groundAt(t.pos.x, t.pos.z);
  if (t.seatY89 == null) seatTarget(t, groundAt);
  else {
    t.obj.position.y = gy + t.seatY89;
    t.pos.y = t.obj.position.y;
  }
}
