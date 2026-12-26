// Build 88: Wright 1903 Flyer — wood, cream canvas, canard elevator, twin rudders, pusher props.
import * as THREE from "three";

const PI = Math.PI;

function pbr(o) {
  return new THREE.MeshPhysicalMaterial({ envMapIntensity: 0.9, ...o });
}

function canvasTex() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#efe3c2"; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = "rgba(170,140,90,0.28)"; g.lineWidth = 1;
  for (let x = 0; x < 256; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
  for (let y = 0; y < 128; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.fillStyle = "rgba(120,90,50,0.12)";
  for (let i = 0; i < 40; i++) g.fillRect(Math.random() * 256, Math.random() * 128, 6, 2);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2);
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}

function wingGeo(span, chord, camber = 0.08) {
  const segs = 18, pos = [], idx = [], uv = [];
  for (let side = 0; side < 2; side++) {
    const yOff = side === 0 ? 0.018 : -0.012;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = -span / 2 + t * span;
      const dihedral = Math.abs(x) * 0.012;
      pos.push(x, dihedral + camber + yOff, -chord * 0.48);
      pos.push(x, dihedral + yOff, chord * 0.52);
      uv.push(t, 0, t, 1);
    }
  }
  const row = (segs + 1) * 2;
  for (let side = 0; side < 2; side++) {
    const base = side * row;
    for (let i = 0; i < segs; i++) {
      const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
      if (side === 0) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function createWrightFlyer() {
  const root = new THREE.Group();
  const map = canvasTex();
  const canvas = pbr({ color: 0xf2e6c6, map, metalness: 0.02, roughness: 0.76, clearcoat: 0.05, side: THREE.DoubleSide });
  const wood = pbr({ color: 0x8a5a2a, metalness: 0.04, roughness: 0.6 });
  const darkWood = pbr({ color: 0x5a3818, metalness: 0.05, roughness: 0.56 });
  const cloth = pbr({ color: 0xe8d8b0, metalness: 0.02, roughness: 0.82 });
  const metal = pbr({ color: 0x6a6e72, metalness: 0.7, roughness: 0.35 });
  const add = (geo, mat, pos, rot, scale, parent = root) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    parent.add(m);
    return m;
  };

  add(wingGeo(12.4, 1.95, 0.09), canvas, [0, 0.74, 0.12]);
  add(wingGeo(12.4, 1.95, 0.09), canvas, [0, -0.16, 0.12]);
  add(new THREE.BoxGeometry(12.2, 0.035, 0.07), wood, [0, 0.78, -0.78]);
  add(new THREE.BoxGeometry(12.2, 0.035, 0.07), wood, [0, -0.12, -0.78]);
  add(new THREE.BoxGeometry(12.2, 0.03, 0.06), wood, [0, 0.76, 1.08]);
  add(new THREE.BoxGeometry(12.2, 0.03, 0.06), wood, [0, -0.14, 1.08]);

  for (const x of [-5.5, -3.7, -1.85, 0, 1.85, 3.7, 5.5]) {
    add(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 7), wood, [x, 0.29, -0.58]);
    add(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 7), wood, [x, 0.29, 0.88]);
  }
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.012, 0.012, 2.55, 5), darkWood, [s * 4.3, 0.29, 0.12], [0.52, 0, s * 0.32]);
    add(new THREE.CylinderGeometry(0.012, 0.012, 2.55, 5), darkWood, [s * 2.3, 0.29, 0.12], [-0.52, 0, s * 0.32]);
    add(new THREE.CylinderGeometry(0.01, 0.01, 2.2, 4), metal, [s * 3.4, 0.29, 0.15], [0.15, 0, s * 0.55]);
  }

  const elevator = new THREE.Group(); elevator.position.set(0, 0.24, -3.22); root.add(elevator);
  add(wingGeo(4.5, 0.92, 0.05), canvas, [0, 0.30, 0], null, null, elevator);
  add(wingGeo(4.5, 0.92, 0.05), canvas, [0, -0.20, 0], null, null, elevator);
  add(new THREE.CylinderGeometry(0.028, 0.028, 0.52, 6), wood, [-1.65, 0.05, 0], null, null, elevator);
  add(new THREE.CylinderGeometry(0.028, 0.028, 0.52, 6), wood, [1.65, 0.05, 0], null, null, elevator);
  add(new THREE.BoxGeometry(0.07, 0.07, 2.35), wood, [0, 0.20, -1.88]);
  add(new THREE.BoxGeometry(0.07, 0.07, 2.35), wood, [-0.55, 0.08, -1.88]);
  add(new THREE.BoxGeometry(0.07, 0.07, 2.35), wood, [0.55, 0.08, -1.88]);

  const rudderL = new THREE.Group(); rudderL.position.set(-0.58, 0.30, 2.92); root.add(rudderL);
  const rudderR = new THREE.Group(); rudderR.position.set(0.58, 0.30, 2.92); root.add(rudderR);
  add(new THREE.BoxGeometry(0.045, 1.42, 0.78), canvas, [0, 0, 0], null, null, rudderL);
  add(new THREE.BoxGeometry(0.045, 1.42, 0.78), canvas, [0, 0, 0], null, null, rudderR);
  add(new THREE.BoxGeometry(0.03, 1.42, 0.06), wood, [0, 0, -0.38], null, null, rudderL);
  add(new THREE.BoxGeometry(0.03, 1.42, 0.06), wood, [0, 0, -0.38], null, null, rudderR);
  add(new THREE.BoxGeometry(1.35, 0.04, 0.07), wood, [0, 0.92, 2.58]);
  add(new THREE.BoxGeometry(0.055, 0.055, 2.15), wood, [-0.58, 0.24, 1.88]);
  add(new THREE.BoxGeometry(0.055, 0.055, 2.15), wood, [0.58, 0.24, 1.88]);

  add(new THREE.BoxGeometry(0.62, 0.07, 1.22), wood, [0.12, 0.02, 0.02]);
  add(new THREE.BoxGeometry(0.38, 0.08, 0.55), cloth, [0.12, 0.10, 0.08]);
  add(new THREE.SphereGeometry(0.11, 10, 8), cloth, [0.12, 0.28, -0.08]);
  add(new THREE.BoxGeometry(0.72, 0.26, 0.52), darkWood, [-0.58, 0.08, 0.32]);
  add(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 10), metal, [-0.58, 0.24, 0.32], [PI / 2, 0, 0]);

  const props = [];
  const discs = [];
  for (const s of [-1, 1]) {
    const hub = new THREE.Group(); hub.position.set(s * 1.18, 0.30, 1.58); root.add(hub);
    add(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 10), metal, [0, 0, 0], [PI / 2, 0, 0], null, hub);
    for (let i = 0; i < 2; i++) {
      const blade = add(new THREE.BoxGeometry(0.07, 1.62, 0.13), wood, [0, 0, 0.02], [0, 0, i * PI / 2], null, hub);
      blade.rotation.z = i * PI / 2;
      add(new THREE.BoxGeometry(0.04, 0.55, 0.08), darkWood, [0, 0.55, 0.02], [0, 0, i * PI / 2], null, hub);
    }
    props.push(hub);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.62, 24),
      new THREE.MeshBasicMaterial({ color: 0xd8c8a0, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, fog: false }),
    );
    disc.position.set(s * 1.18, 0.30, 1.60); root.add(disc); discs.push(disc);
    add(new THREE.CylinderGeometry(0.022, 0.022, 1.38, 6), metal, [s * 0.52, 0.18, 0.88], [0.38, 0, s * 0.48]);
  }

  add(new THREE.BoxGeometry(0.07, 0.07, 1.7), wood, [-0.38, -0.44, -0.35]);
  add(new THREE.BoxGeometry(0.07, 0.07, 1.7), wood, [0.38, -0.44, -0.35]);
  add(new THREE.BoxGeometry(0.95, 0.035, 0.11), wood, [0, -0.50, -1.08]);
  add(new THREE.BoxGeometry(0.95, 0.035, 0.11), wood, [0, -0.50, 0.42]);

  const navL = new THREE.Object3D(); navL.position.set(-6.2, 0.74, 0.12);
  const navR = new THREE.Object3D(); navR.position.set(6.2, 0.74, 0.12);
  root.add(navL, navR);
  const flame = new THREE.Group(), core = new THREE.Group();
  root.add(flame, core);

  root.userData = {
    craft: "wright",
    flame, core, navL, navR, radius: 7.2,
    eye: new THREE.Vector3(0.12, 0.48, -0.12),
    hardMissiles: [],
    setGear() {}, gearK: () => 0, gearLen: 0.5,
    burn() {},
    ctl(c) {
      elevator.rotation.x = -(c.pitch || 0) * 0.38;
      rudderL.rotation.y = -(c.yaw || c.roll || 0) * 0.42;
      rudderR.rotation.y = -(c.yaw || c.roll || 0) * 0.42;
    },
    spin(dt, power) {
      const w = 9 + (power || 0.5) * 30;
      for (const p of props) p.rotation.z += dt * w * (p.position.x > 0 ? -1 : 1);
      for (const d of discs) d.material.opacity = 0.08 + (power || 0.5) * 0.14;
    },
  };
  return root;
}
