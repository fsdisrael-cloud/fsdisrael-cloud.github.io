// Faceted glass/crystal gift pods. No Saturn rings, no flat orbs.
import * as THREE from "three";

const COL = {
  health: 0xff2a2a, fuel: 0x2dff62, shield: 0x3aa6ff, moab: 0xff8a14,
  missile: 0xd8e8ff, bomb: 0xff7a18, cash: 0xffd35a, life: 0xe7eef6,
};

const geo = {};
function shared(name, build) { return geo[name] || (geo[name] = build()); }

let symbolCache = {};
function symbolTex(kind) {
  if (symbolCache[kind]) return symbolCache[kind];
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.clearRect(0, 0, 256, 256);
  x.fillStyle = "#ffffff";
  x.strokeStyle = "#ffffff";
  x.lineJoin = "miter";
  x.lineCap = "butt";
  if (kind === "health" || kind === "fuel") {
    x.fillRect(108, 28, 40, 200);
    x.fillRect(28, 108, 200, 40);
  } else if (kind === "moab") {
    x.save();
    x.translate(128, 132);
    x.beginPath();
    x.arc(0, 0, 18, 0, Math.PI * 2);
    x.fill();
    for (let i = 0; i < 3; i++) {
      x.rotate((Math.PI * 2) / 3);
      x.beginPath();
      x.moveTo(-16, -22);
      x.arc(0, -8, 62, Math.PI * 1.16, Math.PI * 1.84);
      x.closePath();
      x.fill();
    }
    x.restore();
  } else if (kind === "missile") {
    x.beginPath();
    x.moveTo(128, 22);
    x.lineTo(162, 96);
    x.lineTo(144, 96);
    x.lineTo(144, 168);
    x.lineTo(176, 206);
    x.lineTo(128, 178);
    x.lineTo(80, 206);
    x.lineTo(112, 168);
    x.lineTo(112, 96);
    x.lineTo(94, 96);
    x.closePath();
    x.fill();
  } else if (kind === "bomb") {
    x.beginPath();
    x.ellipse(128, 148, 48, 62, 0, 0, Math.PI * 2);
    x.fill();
    x.fillRect(118, 72, 20, 30);
    x.fillRect(104, 64, 48, 12);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  symbolCache[kind] = tex;
  return tex;
}

let shadowTex = null;
function softShadowTex() {
  if (shadowTex) return shadowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, "rgba(0,0,0,0.55)");
  g.addColorStop(0.55, "rgba(0,0,0,0.22)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  shadowTex = new THREE.CanvasTexture(c);
  shadowTex.colorSpace = THREE.SRGBColorSpace;
  return shadowTex;
}

function glassMat(col, opacity) {
  const m = new THREE.MeshPhysicalMaterial({
    color: col,
    metalness: 0.04,
    roughness: 0.045,
    transmission: 0.78,
    thickness: 8.5,
    ior: 1.46,
    transparent: true,
    opacity,
    emissive: col,
    emissiveIntensity: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    iridescence: 0.48,
    iridescenceIOR: 1.38,
    specularIntensity: 1.35,
    envMapIntensity: 2.4,
    flatShading: true,
    fog: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  m.userData.own = 1;
  m.userData.baseOp = opacity;
  return m;
}

function markMat(tex, opacity = 0.92) {
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, fog: false });
  m.userData.own = 1;
  m.userData.baseOp = opacity;
  return m;
}

function addShadow(g, y, s) {
  const m = new THREE.Mesh(
    shared("shadow", () => new THREE.PlaneGeometry(1, 1)),
    new THREE.MeshBasicMaterial({ map: softShadowTex(), transparent: true, opacity: 0.22, depthWrite: false, fog: false }),
  );
  m.material.userData.own = 1;
  m.material.userData.baseOp = 0.22;
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.scale.set(s, s, 1);
  m.frustumCulled = false;
  g.add(m);
}

function addShine(g, x, y, z, s) {
  const m = new THREE.Mesh(
    shared("shine", () => new THREE.SphereGeometry(1, 10, 8)),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false, fog: false }),
  );
  m.material.userData.own = 1;
  m.material.userData.baseOp = 0.92;
  m.position.set(x, y, z);
  m.scale.set(s, s * 0.55, s * 0.38);
  m.frustumCulled = false;
  g.add(m);
}

function addMark(g, kind, z, s) {
  if (kind === "shield" || kind === "cash" || kind === "life") return;
  const m = new THREE.Mesh(shared("mark", () => new THREE.PlaneGeometry(1, 1)), markMat(symbolTex(kind)));
  m.position.z = z;
  m.scale.set(s, s, 1);
  m.frustumCulled = false;
  g.add(m);
}

function addEdges(g, geometry, scale = 1) {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 18),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  edges.scale.setScalar(scale);
  edges.frustumCulled = false;
  g.add(edges);
}

/** Glass gift. `opt.color` overrides the type colour (money tiers). */
export function createGiftObject(kind, opt = {}) {
  const col = opt.color != null ? opt.color : (COL[kind] || 0xfff2c4);
  const g = new THREE.Group();
  g.frustumCulled = false;
  let shell;
  if (kind === "health") {
    const cube = shared("crystalCube", () => new THREE.OctahedronGeometry(18.5, 0));
    shell = new THREE.Mesh(cube, glassMat(col, 0.62));
    g.add(shell);
    addEdges(g, cube);
    addMark(g, kind, 12.4, 16);
    addShine(g, -6.5, 8.5, 11, 4.4);
    addShadow(g, -20, 42);
  } else if (kind === "cash") {
    const bag = shared("crystalCash", () => new THREE.DodecahedronGeometry(15.5, 0));
    shell = new THREE.Mesh(bag, glassMat(col, 0.58));
    shell.scale.set(1.05, 1.22, 0.88);
    g.add(shell);
    addEdges(g, bag, 1.02);
    addShine(g, -4.5, 8, 9, 3.6);
    addShadow(g, -18, 38);
  } else if (kind === "life") {
    const body = glassMat(col, 0.5);
    shell = new THREE.Mesh(shared("lifeBody", () => new THREE.OctahedronGeometry(8.5, 0)), body);
    shell.scale.set(0.7, 0.45, 1.6);
    g.add(shell);
    const wing = new THREE.Mesh(shared("lifeWing", () => new THREE.OctahedronGeometry(11, 0)), glassMat(col, 0.48));
    wing.scale.set(1.35, 0.18, 0.55);
    wing.position.set(0, -0.4, 1);
    g.add(wing);
    addShine(g, -2, 2.2, 4, 1.8);
    addShadow(g, -6, 28);
  } else {
    const crystal = shared("crystalPod", () => new THREE.IcosahedronGeometry(17.5, 0));
    shell = new THREE.Mesh(crystal, glassMat(col, 0.58));
    g.add(shell);
    addEdges(g, crystal);
    const inner = new THREE.Mesh(shared("innerCrystal", () => new THREE.OctahedronGeometry(8.4, 0)), glassMat(col, 0.42));
    inner.rotation.set(0.4, 0.6, 0.2);
    g.add(inner);
    addMark(g, kind, 10.2, 13);
    addShine(g, -6.2, 8.2, 10, 4.0);
    addShadow(g, -20, 46);
  }
  g.userData.shell = shell;
  g.userData.col = col;
  const core = new THREE.Mesh(
    shared("giftCore", () => new THREE.IcosahedronGeometry(5.6, 0)),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  core.userData.own = true;
  g.add(core);
  const halo = new THREE.Mesh(
    shared("giftHalo", () => new THREE.SphereGeometry(11.5, 16, 12)),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  halo.userData.own = true;
  g.add(halo);
  g.traverse((o) => { o.frustumCulled = false; });
  g.scale.setScalar(kind === "life" ? 1.45 : 1.38);
  return g;
}

export const GIFT_PREVIEW = ["health", "fuel", "shield", "moab", "missile", "bomb", "cash", "life"];
