// Build 89: cinematic twin-rocket eject + multi-stage military parachute.
import * as THREE from "three";

export function enhanceEjectRig(rig) {
  if (!rig || rig.enhanced89) return rig;
  rig.enhanced89 = true;
  const flameM = new THREE.MeshBasicMaterial({ color: 0xff8a22, transparent: true, opacity: 0.95, fog: false, blending: THREE.AdditiveBlending, depthWrite: false });
  const coreM = new THREE.MeshBasicMaterial({ color: 0xfff4d0, fog: false });
  rig.rockets = [];
  for (const x of [-0.22, 0.22]) {
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.16, 2.1, 8), flameM.clone());
    plume.position.set(x, -1.05, 0.12);
    plume.rotation.x = Math.PI;
    plume.name = "rocket89";
    rig.seat.add(plume);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.15, 6), coreM);
    core.position.set(x, -0.7, 0.12);
    core.rotation.x = Math.PI;
    rig.seat.add(core);
    rig.rockets.push(plume);
  }
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.16), new THREE.MeshStandardMaterial({ color: 0x3a4030, roughness: 0.8 }));
  pack.position.set(0, 0.72, 0.16);
  pack.name = "pack89";
  rig.pilot.add(pack);
  rig.pilotChute = makePilotChute();
  rig.pilotChute.visible = false;
  rig.root.add(rig.pilotChute);
  rig.chute.userData.stage = 0;
  return rig;
}

function makePilotChute() {
  const g = new THREE.Group();
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf4f0e4, side: THREE.DoubleSide, roughness: 0.7 })
  );
  canopy.position.y = 1.6;
  g.add(canopy);
  const lineM = new THREE.LineBasicMaterial({ color: 0xeeeae0 });
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 0.45, 1.55, Math.sin(a) * 0.45), new THREE.Vector3(0, 0.2, 0.1));
  }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineM));
  return g;
}

export function makeMilitaryChute() {
  const g = new THREE.Group();
  const cols = [0xf2f0e6, 0xe8e2d0, 0xf7f4ea, 0xd8d2c0];
  const N = 16, R = 8.6, H = 3.8;
  for (let i = 0; i < N; i++) {
    const geo = new THREE.SphereGeometry(R, 8, 10, (i / N) * Math.PI * 2, (Math.PI * 2) / N, 0, Math.PI * 0.46);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.68, metalness: 0.02, side: THREE.DoubleSide }));
    m.scale.y = H / R;
    g.add(m);
  }
  const vent = new THREE.Mesh(new THREE.CircleGeometry(1.15, 16), new THREE.MeshBasicMaterial({ color: 0x1a1c20, side: THREE.DoubleSide }));
  vent.rotation.x = -Math.PI / 2;
  vent.position.y = H * 0.92;
  g.add(vent);
  const pts = [];
  const base = R * Math.sin(Math.PI * 0.46), by = R * Math.cos(Math.PI * 0.46) * (H / R);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * base, by, Math.sin(a) * base), new THREE.Vector3((i % 2 ? 0.18 : -0.18), -8.2, 0.05));
  }
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xefece2, transparent: true, opacity: 0.9 }));
  lines.frustumCulled = false;
  g.add(lines);
  const riserL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), new THREE.MeshStandardMaterial({ color: 0xc8c2b0 }));
  riserL.position.set(-0.16, -8.6, 0); g.add(riserL);
  const riserR = riserL.clone(); riserR.position.x = 0.16; g.add(riserR);
  g.userData = { lines, stage: 0 };
  return g;
}

export function setChuteStage(chute, k) {
  if (!chute) return;
  const t = Math.max(0, Math.min(1, k));
  chute.userData.stage = t;
  const sx = 0.12 + 0.88 * t;
  const sy = 0.18 + 0.82 * t;
  chute.scale.set(sx, sy, sx);
  chute.visible = t > 0.02;
}

export function ejectCameraBetweenLegs(camera, rig, plane, t, dt) {
  if (!rig || !camera) return;
  const root = rig.root;
  root.updateMatrixWorld(true);
  const origin = new THREE.Vector3();
  root.getWorldPosition(origin);
  const q = root.quaternion;
  const back = new THREE.Vector3(0.0, -0.22, 2.35).applyQuaternion(q);
  const look = new THREE.Vector3(0, 1.55, -2.6).applyQuaternion(q);
  const desired = origin.clone().add(back);
  camera.near = 0.04;
  camera.position.copy(desired);
  camera.up.set(0, 1, 0);
  camera.fov = 72;
  camera.lookAt(origin.clone().add(look));
  if (plane) {
    // keep the damaged jet in the far field by not chasing it
  }
  camera.updateProjectionMatrix();
}
