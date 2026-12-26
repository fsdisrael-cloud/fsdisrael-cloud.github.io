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

  const extra = ground ? 1.28 : 1.22;
  t.obj.scale.multiplyScalar(extra);
  t.radius = (t.radius || 10) * extra;
  if (t.obj.userData) t.obj.userData.radius = (t.obj.userData.radius || 10) * extra;

  const sig = new THREE.Group();
  sig.name = "sig89";
  const desert = biomeId === "oasis" || biomeId === "desert";
  if (ground) {
    const padR = t.kind === "base" ? 22 : t.kind === "tank" ? 14 : 16;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(padR, padR * 1.05, 0.7, 16),
      new THREE.MeshStandardMaterial({ color: desert ? 0x2a2420 : 0x1c2024, roughness: 0.9, metalness: 0.08 })
    );
    pad.position.y = 0.2;
    sig.add(pad);
    if (desert) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(padR * 0.92, padR * 1.18, 20), new THREE.MeshBasicMaterial({ color: 0x1a1410, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.58; sig.add(ring);
    }
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(ground ? 1.35 : 1.8, 8, 6), strobeMat());
  beacon.position.y = t.kind === "ship" ? 18 : t.kind === "base" ? 16 : 9;
  beacon.name = "strobe89";
  sig.add(beacon);
  const glow = new THREE.PointLight(0xff7a28, 1.6, 90, 2);
  glow.position.copy(beacon.position);
  sig.add(glow);
  const smoke = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 7.5, 7, 1, true),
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
    strobe.scale.setScalar(on ? 1.25 : 0.7);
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
