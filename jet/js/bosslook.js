// Huge rear-facing bosses. Built once per fight. The player's jet is not touched.
import * as THREE from "three";

function metal(color, rough = 0.4) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.62, roughness: rough, emissive: color, emissiveIntensity: 0.08 });
}
function glow(color) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, side: THREE.DoubleSide });
}
function outline(mesh, color = 0xff2a18) {
  const o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, toneMapped: false }));
  o.position.copy(mesh.position);
  o.quaternion.copy(mesh.quaternion);
  o.scale.copy(mesh.scale).multiplyScalar(1.045);
  o.userData.outline = true;
  return o;
}
function engine(g, x, y, z, r) {
  const e = new THREE.Mesh(new THREE.CircleGeometry(r, 12), glow(0xff7a28));
  e.position.set(x, y, z);
  g.add(e);
  const core = new THREE.Mesh(new THREE.CircleGeometry(r * 0.45, 10), glow(0xfff2c4));
  core.position.set(x, y, z + 0.2);
  g.add(core);
  return e;
}

export function createBossMesh(kind, variant = 0) {
  const g = new THREE.Group();
  const flames = [];
  if (kind === "bomber") {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(4.2, 70, 6, 12).rotateX(Math.PI / 2), metal(0x4d5a46));
    body.position.y = 3;
    g.add(body, outline(body));
    const wing = new THREE.Mesh(new THREE.BoxGeometry(120, 0.9, 22), metal(0x6a7860));
    wing.position.set(0, 3.2, -2);
    g.add(wing, outline(wing, 0xff4422));
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 14, 10), metal(0x4d5a46));
    tail.position.set(0, 10, 28);
    g.add(tail);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(28, 0.5, 8), metal(0x6a7860));
    stab.position.set(0, 16, 26);
    g.add(stab);
    for (const s of [-1, 1]) for (const x of [18, 34]) {
      const nac = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 10, 10).rotateZ(Math.PI / 2), metal(0x22262c, 0.32));
      nac.position.set(s * x, 1.6, -2);
      g.add(nac);
      flames.push(engine(g, s * x, 1.6, 6, 1.5));
    }
    g.userData.span = 62;
  } else if (kind === "citadel") {
    const sh = new THREE.Shape();
    sh.moveTo(0, -48); sh.lineTo(110, 18); sh.lineTo(90, 32); sh.lineTo(30, 16); sh.lineTo(0, 26);
    sh.lineTo(-30, 16); sh.lineTo(-90, 32); sh.lineTo(-110, 18); sh.closePath();
    const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 5, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 1 }).rotateX(Math.PI / 2), metal(0x241820, 0.46));
    g.add(wing, outline(wing, 0xff1a10));
    const cab = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8).scale(1.4, 0.45, 1.6), glow(0xff2a18));
    cab.position.set(0, 4, -18);
    g.add(cab);
    for (const x of [-40, -16, 16, 40]) flames.push(engine(g, x, 2, 20, 2.2));
    g.userData.span = 70;
  } else if (kind === "dread") {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(22, 9, 88), metal(0x12141a, 0.34));
    hull.position.y = 4;
    g.add(hull, outline(hull, 0xff1808));
    const deck = new THREE.Mesh(new THREE.BoxGeometry(150, 1.6, 36), metal(0x1a1e28, 0.4));
    deck.position.set(0, 2, 4);
    g.add(deck, outline(deck));
    const bow = new THREE.Mesh(new THREE.ConeGeometry(8, 22, 6).rotateX(-Math.PI / 2), metal(0x0c0e14));
    bow.position.set(0, 4, -52);
    g.add(bow);
    for (const s of [-1, 1]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(6, 12, 14), metal(0x4a1414, 0.36));
      tower.position.set(s * 36, 8, 6);
      g.add(tower, outline(tower));
      flames.push(engine(g, s * 18, 3, 36, 2.4));
    }
    g.userData.span = 78;
  } else if (kind === "alien") {
    const cols = [0x1a1030, 0x102028, 0x281018];
    const glowC = [0xc45cff, 0x3dffe8, 0xff5a3a][variant] || 0xc45cff;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(36, 3.2, 10, 28).rotateX(Math.PI / 2), metal(cols[variant] || cols[0], 0.28));
    g.add(ring, outline(ring, glowC));
    const core = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12), glow(glowC));
    core.position.y = 2;
    g.add(core);
    const spine = new THREE.Mesh(new THREE.CapsuleGeometry(2.2, 40, 5, 8).rotateX(Math.PI / 2), metal(0x0c0c14));
    spine.position.set(0, 1, 8);
    g.add(spine);
    for (const s of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(28, 0.6, 10), metal(cols[variant] || cols[0]));
      fin.position.set(s * 40, 1, 6);
      g.add(fin);
      flames.push(engine(g, s * 22, 0, 16, 2));
    }
    g.userData.span = 56;
  } else {
    g.userData.span = 80;
  }
  g.userData.flames = flames;
  g.traverse((o) => { o.frustumCulled = false; });
  g.userData.burn = (k) => {
    const s = 0.75 + (k || 1) * 0.45 + Math.random() * 0.12;
    for (const e of flames) e.scale.setScalar(s);
  };
  return g;
}
