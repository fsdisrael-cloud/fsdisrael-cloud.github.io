// Huge rear-facing bosses. Built once per fight. The player's jet is not touched.
import * as THREE from "three";

function metal(color, rough = 0.4) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: Math.max(0.28, rough - 0.08), emissive: color, emissiveIntensity: 0.05 });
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

// b68: menacing armored sky-dreadnought (replaces the simple saucer / box hull). Photo-detailed armour texture,
// layered plates, bridge tower, wing sponsons with engines, and real weapon mounts (userData.mounts).
let ARMOR = null;
function armorTex() {
  if (!ARMOR) {
    ARMOR = new THREE.TextureLoader().load(new URL("../img/boss_armor.webp?v=68", import.meta.url).href);
    ARMOR.wrapS = ARMOR.wrapT = THREE.RepeatWrapping; ARMOR.colorSpace = THREE.SRGBColorSpace; ARMOR.anisotropy = 4;
  }
  return ARMOR;
}
function armor(tint, rep) {
  const t = armorTex().clone(); t.needsUpdate = true; t.repeat.set(rep, rep);
  return new THREE.MeshStandardMaterial({ fog: false, map: t, color: tint, metalness: 0.55, roughness: 0.38, bumpMap: t, bumpScale: 1.05, emissive: 0x121418 });
}
function dreadnought(g, variant, glowC) {
  const tint = [0xffffff, 0xe4f2f2, 0xffe8e2][variant] || 0xffffff;
  const hullM = armor(tint, 0.045), plateM = armor(tint, 1), darkM = armor(0x7a7e86, 1.4);
  const lamp = glow(glowC);
  const add = (geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (sx) o.scale.set(sx, sy, sz); g.add(o); return o; };
  // keel hull: arrow-shaped warship silhouette, extruded with heavy bevels
  const sh = new THREE.Shape();
  sh.moveTo(0, -66); sh.lineTo(7, -50); sh.lineTo(13, -26); sh.lineTo(15, 10); sh.lineTo(13, 38); sh.lineTo(8, 48);
  sh.lineTo(-8, 48); sh.lineTo(-13, 38); sh.lineTo(-15, 10); sh.lineTo(-13, -26); sh.lineTo(-7, -50); sh.closePath();
  const keel = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 9, bevelEnabled: true, bevelSize: 2.4, bevelThickness: 2.4, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, 5.5, 0), hullM);
  g.add(keel);
  // ventral armoured belly + keel blade
  add(new THREE.CylinderGeometry(9, 6, 70, 8, 1).rotateX(Math.PI / 2), hullM, 0, -4, 2, 1, 0.55, 1);
  add(new THREE.BoxGeometry(1.6, 7, 52), darkM, 0, -9, 6);
  // dorsal layered armour plates along the spine
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(20 - i * 0.6, 1.8, 11), plateM, 0, 7.6 + (i % 2) * 0.5, -40 + i * 13);
  // bridge tower (3 tiers) with glowing slit windows + masts
  add(new THREE.BoxGeometry(14, 6, 18), plateM, 0, 11, 14);
  add(new THREE.BoxGeometry(10, 5, 12), plateM, 0, 16.5, 16);
  add(new THREE.BoxGeometry(7, 3.5, 7), darkM, 0, 20.5, 17);
  add(new THREE.BoxGeometry(10.2, 0.7, 0.4), lamp, 0, 17.5, 9.8);
  add(new THREE.BoxGeometry(7.2, 0.6, 0.4), lamp, 0, 21, 13.4);
  for (const x of [-2.2, 2.2]) add(new THREE.CylinderGeometry(0.25, 0.35, 12, 5), darkM, x, 27, 18);
  // side armour belts with vents (visible broadside)
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(2.2, 6, 60), plateM, s * 16, 3.5, 4);
    for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.5, 1.2, 6), lamp, s * 17.2, 2.4, -18 + i * 11).material = glow(0xff5a20);
  }
  // swept wing sponsons with two engine nacelles each
  const ws = new THREE.Shape();
  ws.moveTo(0, -14); ws.lineTo(64, 8); ws.lineTo(68, 20); ws.lineTo(40, 18); ws.lineTo(0, 22); ws.closePath();
  const flames = [];
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(ws, { depth: 3, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, 4, 0), hullM);
    wing.scale.x = s; wing.position.x = s * 12; g.add(wing);
    for (const x of [30, 52]) {
      add(new THREE.CylinderGeometry(3.4, 3.8, 22, 12).rotateX(Math.PI / 2), darkM, s * x, 1.5, 10 + x * 0.22);
      add(new THREE.TorusGeometry(3.6, 0.6, 6, 14), plateM, s * x, 1.5, -1 + x * 0.22);
      flames.push(engine(g, s * x, 1.5, 21.2 + x * 0.22, 3.1));
    }
  }
  // stern: twin tail fins + main engine bank
  for (const s of [-1, 1]) { const f = add(new THREE.BoxGeometry(1.4, 14, 12), plateM, s * 7, 12, 40); f.rotation.z = s * 0.25; }
  for (const x of [-6, 0, 6]) flames.push(engine(g, x, 4.5, 49.8, 2.8));
  // bow ram
  add(new THREE.ConeGeometry(4.2, 18, 4).rotateX(-Math.PI / 2).rotateZ(Math.PI / 4), darkM, 0, 3, -72);
  // weapon mounts (local, unscaled) - the game spawns a destructible turret on each
  const mounts = [
    ["laser", 0, 23.5, 21],
    ["gun", -7.5, 9.5, -34], ["gun", 7.5, 9.5, -34],
    ["gun", -40, 6.5, 8], ["gun", 40, 6.5, 8],
    ["msl", -66, 5, 16], ["msl", 66, 5, 16],
    ["msl", 0, 9.5, -14],
  ];
  for (const m of mounts) add(new THREE.CylinderGeometry(m[0] === "laser" ? 3.2 : 3.4, 3.8, 1.4, 12), darkM, m[1], m[2] - 1.6, m[3]);
  g.userData.mounts = mounts;
  return flames;
}

export function createBossMesh(kind, variant = 0) {
  const g = new THREE.Group();
  const flames = [];
  if (kind === "bomber") {
    // b69: heavy armored Stratofortress dreadnought with distributed weapon hardpoints along its full span
    const hullM = armor(0xc8d2c4, 0.85), plateM = armor(0xe2e8de, 0.65), darkM = armor(0x707872, 0.9);
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    add(new THREE.BoxGeometry(16, 8.5, 76), hullM, 0, 3.5, 0);
    add(new THREE.ConeGeometry(8.5, 22, 6).rotateX(-Math.PI / 2), darkM, 0, 3.2, -49);
    add(new THREE.BoxGeometry(11, 5.5, 20), plateM, 0, 9.2, -16);
    add(new THREE.BoxGeometry(10.5, 1.8, 4.5), glow(0xff4a24), 0, 10.6, -24.5);
    const ws = new THREE.Shape();
    ws.moveTo(0, -14); ws.lineTo(68, 6); ws.lineTo(64, 22); ws.lineTo(28, 18); ws.lineTo(0, 20); ws.closePath();
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.ExtrudeGeometry(ws, { depth: 3.4, bevelEnabled: true, bevelSize: 0.9, bevelThickness: 0.9, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, 4.5, 0), hullM);
      w.scale.x = s; w.position.x = s * 7.5; g.add(w);
      for (const x of [24, 46]) {
        add(new THREE.CylinderGeometry(3.1, 3.5, 20, 12).rotateX(Math.PI / 2), darkM, s * x, 1.2, 6 + x * 0.16);
        add(new THREE.TorusGeometry(3.3, 0.5, 6, 14), plateM, s * x, 1.2, -4 + x * 0.16);
        flames.push(engine(g, s * x, 1.2, 16.5 + x * 0.16, 2.8));
      }
      add(new THREE.BoxGeometry(1.8, 15, 13), plateM, s * 6.5, 12.5, 34);
    }
    for (const x of [-4, 4]) flames.push(engine(g, x, 3.8, 39.5, 2.4));
    const mounts = [
      ["laser", 0, 13.2, -14],
      ["gun", -8, 8.8, -30], ["gun", 8, 8.8, -30],
      ["gun", -34, 6.2, 4], ["gun", 34, 6.2, 4],
      ["msl", -58, 5.4, 12], ["msl", 58, 5.4, 12],
      ["msl", 0, 8.8, 16],
    ];
    for (const m of mounts) add(new THREE.CylinderGeometry(3.1, 3.5, 1.4, 12), darkM, m[1], m[2] - 1.5, m[3]);
    g.userData.mounts = mounts;
    g.userData.span = 70;
  } else if (kind === "citadel") {
    // b69: stealth obsidian flying-wing citadel with 8 distributed gun/missile/laser turrets
    const hullM = armor(0xb8a8c4, 0.85), plateM = armor(0xd8cce0, 0.65), darkM = armor(0x5a5064, 0.92);
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    const sh = new THREE.Shape();
    sh.moveTo(0, -44); sh.lineTo(74, 10); sh.lineTo(64, 24); sh.lineTo(24, 14); sh.lineTo(0, 26);
    sh.lineTo(-24, 14); sh.lineTo(-64, 24); sh.lineTo(-74, 10); sh.closePath();
    const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 5.5, bevelEnabled: true, bevelSize: 1.3, bevelThickness: 1.3, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, 4.5, 0), hullM);
    g.add(wing);
    add(new THREE.BoxGeometry(20, 6.5, 36), plateM, 0, 8, -4);
    add(new THREE.BoxGeometry(15, 2.0, 5), glow(0xff2a18), 0, 9.8, -22);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(8, 1.2, 2.2), glow(0xff3a1c), s * (16 + i * 13), 5.6, -12 + i * 6);
    }
    for (const x of [-38, -14, 14, 38]) flames.push(engine(g, x, 3.2, 18, 2.7));
    const mounts = [
      ["laser", 0, 12.6, -6],
      ["gun", -18, 7.6, -18], ["gun", 18, 7.6, -18],
      ["gun", -42, 6.4, 2], ["gun", 42, 6.4, 2],
      ["msl", -62, 5.8, 11], ["msl", 62, 5.8, 11],
      ["msl", 0, 7.8, 16],
    ];
    for (const m of mounts) add(new THREE.CylinderGeometry(3.1, 3.5, 1.4, 12), darkM, m[1], m[2] - 1.5, m[3]);
    g.userData.mounts = mounts;
    g.userData.span = 72;
  } else if (kind === "dread" || kind === "alien") {
    const glowC = kind === "dread" ? 0xff3a1c : ([0xc45cff, 0x3dffe8, 0xff5a3a][variant] || 0xc45cff);
    flames.push(...dreadnought(g, kind === "dread" ? 0 : variant, glowC));
    g.userData.span = 70;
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

// b68: detailed destructible weapon turrets for the boss (twin cannon / missile pod / laser emitter)
export function createBossTurret(role) {
  const g = new THREE.Group(), pivot = new THREE.Group(), elev = new THREE.Group(), tips = [];
  const A = armor(0xf0f2f6, 0.6), D = armor(0x9a9ea6, 0.8);
  const mk = (geo, m, x, y, z, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); (parent || g).add(o); return o; };
  g.add(pivot); pivot.add(elev);
  let lens = null;
  if (role === "gun") {
    mk(new THREE.CylinderGeometry(2.7, 3.1, 1.6, 14), D, 0, 0, 0);
    mk(new THREE.SphereGeometry(2.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1.25), A, 0, 0.6, 0.3, pivot);
    mk(new THREE.BoxGeometry(3.4, 1.8, 1.6), A, 0, 1.4, -2.4, pivot);
    elev.position.set(0, 1.4, -2.6);
    for (const x of [-0.85, 0.85]) {
      mk(new THREE.CylinderGeometry(0.34, 0.4, 9, 10).rotateX(Math.PI / 2), D, x, 0, -4.5, elev);
      mk(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 10).rotateX(Math.PI / 2), A, x, 0, -8.6, elev);
      const t = new THREE.Object3D(); t.position.set(x, 0, -9.6); elev.add(t); tips.push(t);
    }
  } else if (role === "msl") {
    mk(new THREE.CylinderGeometry(2.4, 2.8, 1.4, 12), D, 0, 0, 0);
    elev.position.set(0, 2.4, 0);
    mk(new THREE.BoxGeometry(6.4, 3.4, 5.4), A, 0, 0, 0, elev);
    mk(new THREE.BoxGeometry(6.8, 0.5, 5.8), D, 0, 1.9, 0, elev);
    const hole = new THREE.MeshBasicMaterial({ color: 0x0a0a0c }), rim = glow(0xff5020);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const x = (i - 1) * 2, y = (j - 0.5) * 1.5;
      mk(new THREE.RingGeometry(0.5, 0.68, 12), rim, x, y, -2.72, elev);
      mk(new THREE.CircleGeometry(0.5, 12), hole, x, y, -2.71, elev).rotation.y = Math.PI;
    }
    const t = new THREE.Object3D(); t.position.set(0, 0, -3.4); elev.add(t); tips.push(t);
  } else {
    mk(new THREE.CylinderGeometry(3, 3.4, 1.6, 16), D, 0, 0, 0);
    mk(new THREE.CylinderGeometry(1.3, 1.8, 3.4, 10), A, 0, 2.2, 0, pivot);
    elev.position.set(0, 4.4, 0);
    mk(new THREE.CapsuleGeometry(1.5, 6, 4, 12).rotateX(Math.PI / 2), A, 0, 0, -1, elev);
    for (let i = 0; i < 3; i++) mk(new THREE.TorusGeometry(1.75, 0.28, 6, 16), glow(0xff3020), 0, 0, -1.6 - i * 1.4, elev);
    lens = mk(new THREE.SphereGeometry(0.95, 14, 10), glow(0xffd0b0), 0, 0, -5.4, elev);
    const t = new THREE.Object3D(); t.position.set(0, 0, -6.2); elev.add(t); tips.push(t);
  }
  g.userData = { pivot, elev, tips, lens, turret: role };
  g.traverse((o) => { o.frustumCulled = false; });
  return g;
}
