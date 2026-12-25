// Huge rear-facing bosses. Built once per fight. The player's jet is not touched.
import * as THREE from "three";

function metal(color, rough = 0.4) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.78, roughness: rough, emissive: color, emissiveIntensity: 0.08, envMapIntensity: 1.15 });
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
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#6d7680"; g.fillRect(0, 0, 512, 512);
    ARMOR = new THREE.CanvasTexture(c);
    ARMOR.wrapS = ARMOR.wrapT = THREE.RepeatWrapping; ARMOR.colorSpace = THREE.SRGBColorSpace; ARMOR.anisotropy = 4;
    const img = new Image();
    img.onload = () => {
      g.drawImage(img, 0, 0, 512, 512);
      const d = g.getImageData(0, 0, 512, 512), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        p[i] = Math.min(255, p[i] * 1.85 + 48);
        p[i + 1] = Math.min(255, p[i + 1] * 1.85 + 52);
        p[i + 2] = Math.min(255, p[i + 2] * 1.9 + 58);
      }
      g.putImageData(d, 0, 0);
      ARMOR.needsUpdate = true;
    };
    img.src = new URL("../assets/textures/boss_armor_albedo.webp?v=75", import.meta.url).href;
  }
  return ARMOR;
}
function armor(tint, rep) {
  const t = armorTex().clone(); t.needsUpdate = true; t.repeat.set(rep, rep);
  const dark = tint === 0x707872 || tint === 0x7a7e86 || tint === 0x5a5064;
  return new THREE.MeshStandardMaterial({ fog: false, map: t, color: dark ? 0x8b949e : 0xc5ced6, metalness: 0.78, roughness: 0.32, bumpMap: t, bumpScale: 1.55, emissive: 0x2a3038, emissiveIntensity: 0.16, envMapIntensity: 1.55 });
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
  const keel = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 11, bevelEnabled: true, bevelSize: 3.2, bevelThickness: 3.0, bevelSegments: 3 }).rotateX(Math.PI / 2).translate(0, 6.2, 0), hullM);
  g.add(keel);
  // sloped glacis + ventral keel
  add(new THREE.CylinderGeometry(10, 6.4, 74, 14, 1).rotateX(Math.PI / 2), hullM, 0, -3.4, 2, 1, 0.52, 1);
  add(new THREE.ConeGeometry(5.2, 16, 8).rotateX(-Math.PI / 2), darkM, 0, 1.2, -68);
  add(new THREE.BoxGeometry(1.4, 6.2, 54), darkM, 0, -9, 6);
  for (let i = 0; i < 7; i++) {
    const plate = add(new THREE.BoxGeometry(21 - i * 0.7, 1.5, 10), plateM, 0, 8.2 + (i % 2) * 0.45, -42 + i * 12);
    plate.rotation.x = -0.08;
  }
  // reactor cores along the spine — bloom picks these up
  const coreM = glow(0xff6a22);
  for (const z of [-18, 2, 22]) {
    add(new THREE.SphereGeometry(2.4, 14, 10), coreM, 0, 9.4, z);
    add(new THREE.TorusGeometry(3.1, 0.28, 8, 18), glow(0xffc070), 0, 9.4, z);
  }
  add(new THREE.CylinderGeometry(5.2, 6.4, 8, 10), plateM, 0, 12.2, 14);
  add(new THREE.CylinderGeometry(3.8, 5.0, 6, 10), plateM, 0, 18.2, 16);
  add(new THREE.CylinderGeometry(2.6, 3.6, 4, 8), darkM, 0, 22.4, 17);
  add(new THREE.SphereGeometry(1.8, 12, 10), glow(0xff3a18), 0, 24.6, 17);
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
  for (const s of [-1, 1]) { const f = add(new THREE.BoxGeometry(1.2, 16, 14), plateM, s * 7.4, 13, 40); f.rotation.z = s * 0.32; f.rotation.y = s * 0.08; }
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
    // Tall multi-deck armored flying dreadnought. Height and stacked decks keep the silhouette from reading as a grey bar.
    const hullM = armor(0xa8b4be, 0.8), plateM = armor(0xd5dee6, 0.58), darkM = armor(0x3a4652, 1.0), seamM = armor(0x1a2026, 1.15), gunM = armor(0x2a333c, 0.9);
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    const hull = new THREE.Shape();
    hull.moveTo(0, -78); hull.lineTo(8, -58); hull.lineTo(14, -28); hull.lineTo(16, 10); hull.lineTo(14, 40); hull.lineTo(8, 56);
    hull.lineTo(-8, 56); hull.lineTo(-14, 40); hull.lineTo(-16, 10); hull.lineTo(-14, -28); hull.lineTo(-8, -58); hull.closePath();
    const keel = new THREE.Mesh(new THREE.ExtrudeGeometry(hull, { depth: 14, bevelEnabled: true, bevelSize: 2.6, bevelThickness: 2.6, bevelSegments: 4 }).rotateX(Math.PI / 2).translate(0, 8.4, 0), hullM);
    g.add(keel);
    add(new THREE.BoxGeometry(22, 7.5, 92), plateM, 0, 12.4, -2);
    add(new THREE.BoxGeometry(18, 5.2, 70), darkM, 0, 17.6, 2);
    add(new THREE.BoxGeometry(14, 4.4, 48), plateM, 0, 22.2, 6);
    add(new THREE.CylinderGeometry(9.4, 6.2, 78, 12).rotateX(Math.PI / 2), darkM, 0, -2.4, 2).scale.set(1.05, 0.62, 1);
    add(new THREE.BoxGeometry(2.2, 9.4, 62), seamM, 0, -10.4, 4);
    for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(20.5 - i * 0.35, 1.7, 8.8), plateM, 0, 10.6 + (i % 2) * 0.55, -46 + i * 11);
    for (let i = -8; i <= 8; i++) {
      add(new THREE.BoxGeometry(28.4, 0.18, 0.32), seamM, 0, 9.2, i * 5.6);
      add(new THREE.BoxGeometry(0.22, 6.4, 0.22), seamM, 10.6, 6.4, i * 5.6);
      add(new THREE.BoxGeometry(0.22, 6.4, 0.22), seamM, -10.6, 6.4, i * 5.6);
    }
    add(new THREE.BoxGeometry(16, 8.2, 20), plateM, 0, 18.4, 10);
    add(new THREE.BoxGeometry(12, 6.4, 14), plateM, 0, 25.2, 12);
    add(new THREE.BoxGeometry(8.2, 4.6, 9), darkM, 0, 30.2, 13);
    add(new THREE.BoxGeometry(13.4, 0.7, 0.4), glow(0xff3a18), 0, 25.8, 4.6);
    add(new THREE.BoxGeometry(8.6, 0.55, 0.35), glow(0xff7a30), 0, 30.6, 8.4);
    for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(1.1, 1.4, 0.28), glow(0xffc070), -5 + i * 2.5, 26.4, 4.7);
    const dish = add(new THREE.CylinderGeometry(6.2, 6.8, 0.7, 24), plateM, 0, 34.2, 2);
    dish.rotation.x = 0.48;
    const dishSpin = add(new THREE.TorusGeometry(4.8, 0.28, 8, 24), glow(0xff6a30), 0, 34.8, 2);
    dishSpin.rotation.x = 0.48;
    g.userData.dish = dishSpin;
    add(new THREE.CylinderGeometry(0.28, 0.38, 12, 8), darkM, 0, 39.4, 3);
    add(new THREE.SphereGeometry(0.7, 10, 8), glow(0xff4a22), 0, 45.6, 3);
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(3.2, 9.4, 72), plateM, s * 17.4, 5.4, 0);
      add(new THREE.BoxGeometry(2.2, 4.6, 54), darkM, s * 19.2, 11.2, 2);
      for (let i = 0; i < 8; i++) add(new THREE.BoxGeometry(0.5, 1.4, 5.6), glow(0xff5a20), s * 19.4, 4.4, -24 + i * 8);
      add(new THREE.BoxGeometry(8, 6, 18), gunM, s * 12, 8.4, -28);
    }
    const ws = new THREE.Shape();
    ws.moveTo(0, -22); ws.lineTo(62, 0); ws.lineTo(78, 12); ws.lineTo(70, 30); ws.lineTo(30, 26); ws.lineTo(0, 28); ws.closePath();
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.ExtrudeGeometry(ws, { depth: 4.2, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, 5.2, 0), hullM);
      w.scale.x = s; w.position.x = s * 12; g.add(w);
      add(new THREE.BoxGeometry(64, 0.34, 1.1), seamM, s * 42, 7.4, 6);
      add(new THREE.BoxGeometry(50, 0.26, 0.8), seamM, s * 36, 6.8, 16);
      add(new THREE.BoxGeometry(8, 3.4, 22), plateM, s * 28, 8.6, 8);
      for (const x of [26, 46, 64]) {
        add(new THREE.CylinderGeometry(3.4, 4.0, 22, 18).rotateX(Math.PI / 2), darkM, s * x, 1.2, 4 + x * 0.1);
        add(new THREE.TorusGeometry(3.7, 0.48, 8, 18), plateM, s * x, 1.2, -7 + x * 0.1);
        add(new THREE.CircleGeometry(2.5, 16).rotateY(Math.PI), glow(0xff6a28), s * x, 1.2, 15.2 + x * 0.1);
        flames.push(engine(g, s * x, 1.2, 16.4 + x * 0.1, 2.7));
        const plume = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 12).rotateX(Math.PI / 2), glow(0xff8a3a));
        plume.position.set(s * x, 1.2, 24 + x * 0.1); plume.material.transparent = true; plume.material.opacity = 0.62; g.add(plume);
        const core = new THREE.Mesh(new THREE.ConeGeometry(1.2, 10, 10).rotateX(Math.PI / 2), glow(0xb8e4ff));
        core.position.set(s * x, 1.2, 21 + x * 0.1); core.material.transparent = true; core.material.opacity = 0.7; g.add(core);
      }
      const fin = add(new THREE.BoxGeometry(1.6, 22, 16), plateM, s * 8.2, 20.4, 38);
      fin.rotation.z = s * 0.24;
      add(new THREE.BoxGeometry(0.32, 18, 1.3), seamM, s * 8.2, 20.4, 38);
      add(new THREE.BoxGeometry(0.4, 8, 0.4), glow(0xff4a22), s * 8.2, 28.4, 38);
    }
    add(new THREE.ConeGeometry(4.4, 20, 8).rotateX(-Math.PI / 2), plateM, 0, 5.4, -86);
    add(new THREE.BoxGeometry(10, 3.2, 8), darkM, 0, 8.2, -70);
    for (const x of [-6.4, 0, 6.4]) {
      flames.push(engine(g, x, 5.2, 58, 2.8));
      const plume = new THREE.Mesh(new THREE.ConeGeometry(2.4, 14, 10).rotateX(Math.PI / 2), glow(0xff7a28));
      plume.position.set(x, 5.2, 66); plume.material.transparent = true; plume.material.opacity = 0.58; g.add(plume);
    }
    const mounts = [
      ["laser", 0, 32.4, 14],
      ["gun", -10.5, 14.6, -32], ["gun", 10.5, 14.6, -32],
      ["gun", -42, 9.4, 4], ["gun", 42, 9.4, 4],
      ["msl", -70, 8.2, 14], ["msl", 70, 8.2, 14],
      ["msl", 0, 14.8, 22],
    ];
    for (const m of mounts) {
      add(new THREE.CylinderGeometry(3.1, 3.8, 2.4, 16), darkM, m[1], m[2] - 1.8, m[3]);
      add(new THREE.TorusGeometry(3.2, 0.38, 8, 16), glow(0xff4a22), m[1], m[2] - 0.4, m[3]);
      add(new THREE.SphereGeometry(1.15, 10, 8), glow(0xff8a40), m[1], m[2] + 0.4, m[3]);
    }
    g.userData.mounts = mounts;
    g.userData.span = 82;
  } else if (kind === "citadel") {
    // b69: stealth obsidian flying-wing citadel with 8 distributed gun/missile/laser turrets
    const hullM = armor(0xb8a8c4, 0.85), plateM = armor(0xd8cce0, 0.65), darkM = armor(0x5a5064, 0.92);
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    const sh = new THREE.Shape();
    sh.moveTo(0, -44); sh.lineTo(74, 10); sh.lineTo(64, 24); sh.lineTo(24, 14); sh.lineTo(0, 26);
    sh.lineTo(-24, 14); sh.lineTo(-64, 24); sh.lineTo(-74, 10); sh.closePath();
    const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 5.5, bevelEnabled: true, bevelSize: 1.3, bevelThickness: 1.3, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, 4.5, 0), hullM);
    g.add(wing);
    add(new THREE.CylinderGeometry(8.4, 10.2, 36, 10).rotateX(Math.PI / 2), plateM, 0, 8, -4);
    add(new THREE.SphereGeometry(3.1, 14, 10), glow(0xff2a18), 0, 10.2, -22);
    add(new THREE.TorusGeometry(4.0, 0.3, 8, 18), glow(0xff8040), 0, 10.2, -22);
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
  const A = armor(0x6a727a, 0.55), D = armor(0x2c3238, 0.75);
  const mk = (geo, m, x, y, z, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); (parent || g).add(o); return o; };
  g.add(pivot); pivot.add(elev);
  let lens = null;
  if (role === "gun") {
    mk(new THREE.CylinderGeometry(3.2, 3.8, 2.1, 16), D, 0, 0, 0);
    mk(new THREE.TorusGeometry(3.4, 0.32, 8, 16), glow(0xff4a22), 0, 0.9, 0);
    mk(new THREE.SphereGeometry(3.1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.82, 1.28), A, 0, 0.7, 0.3, pivot);
    mk(new THREE.BoxGeometry(4.0, 2.2, 2.0), A, 0, 1.6, -2.6, pivot);
    mk(new THREE.BoxGeometry(1.2, 0.4, 0.3), glow(0xff6a30), 0, 2.4, -1.6, pivot);
    elev.position.set(0, 1.6, -2.8);
    for (const x of [-0.95, 0.95]) {
      mk(new THREE.CylinderGeometry(0.38, 0.46, 10.5, 10).rotateX(Math.PI / 2), D, x, 0, -5.2, elev);
      mk(new THREE.CylinderGeometry(0.62, 0.62, 1.6, 10).rotateX(Math.PI / 2), A, x, 0, -10.1, elev);
      const t = new THREE.Object3D(); t.position.set(x, 0, -11.1); elev.add(t); tips.push(t);
    }
  } else if (role === "msl") {
    mk(new THREE.CylinderGeometry(2.8, 3.3, 1.8, 14), D, 0, 0, 0);
    mk(new THREE.TorusGeometry(3.0, 0.28, 8, 14), glow(0xff5a22), 0, 0.8, 0);
    elev.position.set(0, 2.8, 0);
    mk(new THREE.BoxGeometry(7.2, 4.0, 6.2), A, 0, 0, 0, elev);
    mk(new THREE.BoxGeometry(7.6, 0.55, 6.6), D, 0, 2.2, 0, elev);
    mk(new THREE.BoxGeometry(6.4, 0.28, 0.28), glow(0xff7a30), 0, 2.5, -3.1, elev);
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
