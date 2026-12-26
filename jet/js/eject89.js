// Build 89: cinematic twin-rocket eject + multi-stage military parachute.
import * as THREE from "three";

export function enhanceEjectRig(rig) {
  if (!rig || rig.enhanced89) return rig;
  rig.enhanced89 = true;
  const flameM = new THREE.MeshBasicMaterial({ color: 0xff8a22, transparent: true, opacity: 0.92, fog: false, blending: THREE.AdditiveBlending, depthWrite: false });
  const coreM = new THREE.MeshBasicMaterial({ color: 0xfff4d0, transparent: true, opacity: 0.95, fog: false, blending: THREE.AdditiveBlending, depthWrite: false });
  rig.rockets = [];
  for (const x of [-0.18, 0.18]) {
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.055, 2.8, 18), flameM.clone());
    plume.position.set(x, -2.05, 0.08);
    plume.rotation.x = Math.PI;
    plume.name = "rocket89";
    rig.seat.add(plume);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.022, 1.7, 14), coreM);
    core.position.set(x, -1.72, 0.08);
    core.rotation.x = Math.PI;
    const viewFlame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 1.15, 14), flameM.clone());
    viewFlame.scale.set(1.6, 1.35, 1.6);
    viewFlame.position.set(x * 0.55, -1.55, -1.05);
    viewFlame.rotation.x = Math.PI * 0.92;
    viewFlame.name = "rocketView89";
    rig.root.add(viewFlame);
    const blast = new THREE.Mesh(new THREE.ConeGeometry(0.085, 2.35, 16), flameM.clone());
    blast.material.opacity = 0.96;
    blast.scale.set(2.35, 2.05, 2.35);
    blast.material.color.setHex(0xffb040);
    blast.position.set(x * 1.15, -1.92, -0.92);
    blast.rotation.x = Math.PI * 0.96;
    blast.name = "rocketView90";
    rig.root.add(blast);
    const blastCore = new THREE.Mesh(new THREE.ConeGeometry(0.038, 1.55, 12), coreM.clone());
    blastCore.position.set(x * 1.15, -1.72, -0.88);
    blastCore.rotation.x = Math.PI * 0.96;
    blastCore.name = "rocketView90";
    rig.root.add(blastCore);
    const smoke = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xf7f4ee, transparent: true, opacity: 0.5, depthWrite: false, fog: false })
    );
    smoke.scale.setScalar(1.8);
    smoke.position.set(x * 0.55, -2.15, -1.35);
    smoke.name = "rocketSmoke89";
    rig.root.add(smoke);
    const smoke90 = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xf4efe6, transparent: true, opacity: 0.62, depthWrite: false, fog: false })
    );
    smoke90.scale.set(2.4, 3.1, 2.4);
    smoke90.position.set(x * 1.2, -2.55, -1.15);
    smoke90.name = "rocketSmoke90";
    rig.root.add(smoke90);
    rig.seat.add(core);
    rig.rockets.push(plume);
  }
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.16), new THREE.MeshStandardMaterial({ color: 0x3a4030, roughness: 0.8 }));
  pack.position.set(0, 0.72, 0.16);
  pack.name = "pack89";
  rig.pilot.add(pack);
  addCineLegs(rig);
  hideSeatBulk(rig);
  rig.pilotChute = makePilotChute();
  rig.pilotChute.visible = false;
  rig.root.add(rig.pilotChute);
  rig.chute.userData.stage = 0;
  return rig;
}

function hideSeatBulk(rig) {
  rig.seat.traverse((o) => {
    if (!o.isMesh) return;
    if (o.name === "rocket89") return;
    o.visible = false;
  });
}

function addCineLegs(rig) {
  const suit = new THREE.MeshStandardMaterial({ color: 0x7c7254, roughness: 0.88 });
  const boot = new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.5 });
  const legs = new THREE.Group();
  legs.name = "cineLegs89";
  for (const s of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.26, 4, 8), suit);
    thigh.position.set(s * 0.16, -0.08, -0.22);
    thigh.rotation.x = 1.15;
    legs.add(thigh);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.24, 4, 8), suit);
    shin.position.set(s * 0.18, -0.22, -0.52);
    shin.rotation.x = 0.42;
    legs.add(shin);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.16), boot);
    shoe.position.set(s * 0.18, -0.34, -0.70);
    legs.add(shoe);
  }
  rig.root.add(legs);
  rig.cineLegs = legs;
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
  // Sit behind and below the seat, looking up between the knees so exhaust trails downward.
  const back = new THREE.Vector3(0.0, -0.72, -0.05).applyQuaternion(q);
  const look = new THREE.Vector3(0, 1.55, -4.1).applyQuaternion(q);
  camera.near = 0.04;
  camera.position.copy(origin).add(back);
  camera.up.set(0, 1, 0);
  camera.fov = 74;
  camera.lookAt(origin.clone().add(look));
  camera.updateProjectionMatrix();
}

export function ejectCameraChute(camera, pos, jetPos) {
  camera.position.set(pos.x + 34, pos.y + 6, pos.z + 42);
  camera.up.set(0, 1, 0);
  camera.fov = 50;
  camera.near = 0.2;
  camera.lookAt(pos.x, pos.y + 10, pos.z);
  camera.updateProjectionMatrix();
}
