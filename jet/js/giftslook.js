// Faceted glass gift pods with a bold camera-facing icon for every gift type.
import * as THREE from "three";

const COL = {
  health: 0xff2a2a,
  fuel: 0x1dff78,
  shield: 0x2eb6ff,
  moab: 0xffb020,
  missile: 0xd8f7ff,
  bomb: 0xff8a18,
  cash: 0xffd24a,
  life: 0xf4f8fc,
};

const geo = {};
function shared(name, build) { return geo[name] || (geo[name] = build()); }

const symbolCache = {};
function hex(col) {
  return "#" + (col >>> 0).toString(16).padStart(6, "0");
}

function drawIcon(x, kind) {
  x.save();
  x.translate(128, 128);
  x.lineJoin = "round";
  x.lineCap = "round";
  x.fillStyle = "#ffffff";
  x.strokeStyle = "#071018";
  x.lineWidth = 10;
  if (kind === "health") {
    x.fillStyle = "#ffffff";
    x.strokeStyle = "#3a0000";
    x.lineWidth = 12;
    x.beginPath();
    x.rect(-18, -78, 36, 156);
    x.rect(-78, -18, 156, 36);
    x.fill();
    x.stroke();
  } else if (kind === "fuel") {
    x.fillStyle = "#ffffff";
    x.strokeStyle = "#043018";
    x.lineWidth = 10;
    x.beginPath();
    x.moveTo(0, -78);
    x.bezierCurveTo(46, -28, 52, 18, 0, 78);
    x.bezierCurveTo(-52, 18, -46, -28, 0, -78);
    x.fill();
    x.stroke();
    x.fillStyle = "#043018";
    x.beginPath();
    x.ellipse(0, 18, 16, 22, 0, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#ffffff";
    x.fillRect(34, -18, 22, 54);
    x.strokeStyle = "#043018";
    x.lineWidth = 8;
    x.strokeRect(34, -18, 22, 54);
    x.beginPath();
    x.moveTo(56, -8);
    x.quadraticCurveTo(78, 8, 58, 28);
    x.stroke();
  } else if (kind === "missile") {
    x.fillStyle = "#ffffff";
    x.strokeStyle = "#041820";
    x.lineWidth = 12;
    x.beginPath();
    x.moveTo(0, -96);
    x.lineTo(34, -30);
    x.lineTo(18, -30);
    x.lineTo(18, 46);
    x.lineTo(48, 88);
    x.lineTo(0, 64);
    x.lineTo(-48, 88);
    x.lineTo(-18, 46);
    x.lineTo(-18, -30);
    x.lineTo(-34, -30);
    x.closePath();
    x.fill();
    x.stroke();
    x.fillStyle = "#041820";
    x.fillRect(-7, -18, 14, 52);
  } else if (kind === "bomb") {
    x.fillStyle = "#ffffff";
    x.strokeStyle = "#3a1800";
    x.lineWidth = 10;
    x.beginPath();
    x.ellipse(0, 16, 46, 58, 0, 0, Math.PI * 2);
    x.fill();
    x.stroke();
    x.fillRect(-10, -62, 20, 28);
    x.strokeRect(-10, -62, 20, 28);
    x.fillRect(-24, -72, 48, 14);
    x.strokeRect(-24, -72, 48, 14);
  } else if (kind === "moab") {
    x.fillStyle = "#ffffff";
    x.strokeStyle = "#3a2200";
    x.lineWidth = 8;
    x.beginPath();
    x.arc(0, 4, 16, 0, Math.PI * 2);
    x.fill();
    x.stroke();
    for (let i = 0; i < 3; i++) {
      x.rotate((Math.PI * 2) / 3);
      x.beginPath();
      x.moveTo(-18, -18);
      x.arc(0, 4, 68, Math.PI * 1.18, Math.PI * 1.82);
      x.closePath();
      x.fill();
      x.stroke();
    }
  } else if (kind === "shield") {
    x.fillStyle = "#ffffff";
    x.strokeStyle = "#021428";
    x.lineWidth = 10;
    x.beginPath();
    x.moveTo(0, -78);
    x.lineTo(62, -52);
    x.lineTo(54, 18);
    x.quadraticCurveTo(40, 68, 0, 86);
    x.quadraticCurveTo(-40, 68, -54, 18);
    x.lineTo(-62, -52);
    x.closePath();
    x.fill();
    x.stroke();
  } else if (kind === "cash") {
    x.fillStyle = "#ffffff";
    x.strokeStyle = "#3a2800";
    x.lineWidth = 12;
    x.font = "900 148px Arial, sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.strokeText("$", 0, 8);
    x.fillText("$", 0, 8);
  } else if (kind === "life") {
    x.fillStyle = "#ffffff";
    x.strokeStyle = "#101820";
    x.lineWidth = 8;
    x.beginPath();
    x.moveTo(0, -70);
    x.lineTo(18, -18);
    x.lineTo(78, 8);
    x.lineTo(18, 16);
    x.lineTo(10, 62);
    x.lineTo(0, 48);
    x.lineTo(-10, 62);
    x.lineTo(-18, 16);
    x.lineTo(-78, 8);
    x.lineTo(-18, -18);
    x.closePath();
    x.fill();
    x.stroke();
    x.font = "900 42px Arial, sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.lineWidth = 8;
    x.strokeText("1UP", 0, 78);
    x.fillText("1UP", 0, 78);
  }
  x.restore();
}

function symbolTex(kind, col) {
  const key = kind + ":" + col;
  if (symbolCache[key]) return symbolCache[key];
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.clearRect(0, 0, 256, 256);
  const halo = x.createRadialGradient(128, 128, 28, 128, 128, 124);
  halo.addColorStop(0, "rgba(0,0,0,0.82)");
  halo.addColorStop(0.62, "rgba(0,0,0,0.55)");
  halo.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = halo;
  x.fillRect(0, 0, 256, 256);
  x.beginPath();
  x.arc(128, 128, 92, 0, Math.PI * 2);
  x.fillStyle = hex(col);
  x.fill();
  x.lineWidth = 10;
  x.strokeStyle = "#05080c";
  x.stroke();
  x.lineWidth = 4;
  x.strokeStyle = "rgba(255,255,255,0.85)";
  x.stroke();
  drawIcon(x, kind);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  symbolCache[key] = tex;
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
    transmission: 0.72,
    thickness: 8.5,
    ior: 1.46,
    transparent: true,
    opacity,
    emissive: col,
    emissiveIntensity: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    iridescence: 0.35,
    iridescenceIOR: 1.38,
    specularIntensity: 1.35,
    envMapIntensity: 2.2,
    flatShading: true,
    fog: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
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

function addMark(g, kind, col, s) {
  const mat = new THREE.SpriteMaterial({
    map: symbolTex(kind, col),
    transparent: true,
    depthWrite: false,
    depthTest: true,
    fog: false,
  });
  mat.userData.own = 1;
  mat.userData.baseOp = 1;
  const sp = new THREE.Sprite(mat);
  sp.scale.set(s, s, 1);
  sp.center.set(0.5, 0.5);
  sp.frustumCulled = false;
  sp.renderOrder = 4;
  g.add(sp);
  g.userData.mark = sp;
}

function addEdges(g, geometry, scale = 1) {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 18),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  edges.material.userData.own = 1;
  edges.material.userData.baseOp = 0.55;
  edges.scale.setScalar(scale);
  edges.frustumCulled = false;
  g.add(edges);
}

function glassMesh(geometry, col, opacity = 0.5) {
  const mesh = new THREE.Mesh(geometry, glassMat(col, opacity));
  mesh.frustumCulled = false;
  return mesh;
}

function lifeJet(col) {
  const jet = new THREE.Group();
  const body = glassMesh(shared("lifeFus", () => new THREE.CapsuleGeometry(3.2, 16, 4, 8)), col, 0.48);
  body.rotation.x = Math.PI / 2;
  jet.add(body);
  const wing = glassMesh(shared("lifeWingBox", () => new THREE.BoxGeometry(28, 1.4, 7)), col, 0.42);
  wing.position.set(0, -0.4, 1.2);
  jet.add(wing);
  const tail = glassMesh(shared("lifeTail", () => new THREE.BoxGeometry(10, 1.1, 4)), col, 0.42);
  tail.position.set(0, 0.2, 9);
  jet.add(tail);
  const fin = glassMesh(shared("lifeFin", () => new THREE.BoxGeometry(1.1, 6, 4.2)), col, 0.42);
  fin.position.set(0, 3.2, 8.4);
  jet.add(fin);
  addEdges(jet, body.geometry);
  return jet;
}

/** Glass gift. `opt.color` overrides the type colour (money tiers). */
export function createGiftObject(kind, opt = {}) {
  const col = opt.color != null ? opt.color : (COL[kind] || 0xfff2c4);
  const g = new THREE.Group();
  g.frustumCulled = false;
  let shell;
  if (kind === "health") {
    const cube = shared("giftHealthBox", () => new THREE.BoxGeometry(26, 26, 26));
    shell = glassMesh(cube, col, 0.52);
    g.add(shell);
    addEdges(g, cube);
    addShadow(g, -18, 40);
  } else if (kind === "fuel") {
    const can = shared("giftFuelCan", () => new THREE.CylinderGeometry(11, 12, 30, 16));
    shell = glassMesh(can, col, 0.5);
    g.add(shell);
    addEdges(g, can);
    const cap = glassMesh(shared("giftFuelCap", () => new THREE.CylinderGeometry(5, 5, 5, 12)), col, 0.55);
    cap.position.y = 17;
    g.add(cap);
    addShadow(g, -20, 40);
  } else if (kind === "shield") {
    const hex = shared("giftShieldHex", () => new THREE.CylinderGeometry(16, 16, 10, 6));
    shell = glassMesh(hex, col, 0.5);
    shell.rotation.x = Math.PI / 2;
    g.add(shell);
    addEdges(g, hex);
    addShadow(g, -16, 40);
  } else if (kind === "missile") {
    const pod = shared("giftMissilePod", () => new THREE.CylinderGeometry(6.2, 7.4, 34, 12));
    shell = glassMesh(pod, col, 0.5);
    shell.rotation.z = Math.PI / 2;
    g.add(shell);
    const nose = glassMesh(shared("giftMissileNose", () => new THREE.ConeGeometry(6.2, 12, 12)), col, 0.52);
    nose.rotation.z = -Math.PI / 2;
    nose.position.x = 22;
    g.add(nose);
    addEdges(g, pod);
    addShadow(g, -14, 46);
  } else if (kind === "bomb" || kind === "bombs") {
    const capsule = shared("giftBombCap", () => new THREE.CapsuleGeometry(11, 16, 6, 12));
    shell = glassMesh(capsule, col, 0.5);
    g.add(shell);
    addEdges(g, capsule);
    addShadow(g, -22, 40);
  } else if (kind === "moab") {
    const octa = shared("giftMoabOcta", () => new THREE.OctahedronGeometry(20, 0));
    shell = glassMesh(octa, col, 0.52);
    g.add(shell);
    addEdges(g, octa);
    addShadow(g, -22, 46);
  } else if (kind === "cash") {
    const coin = shared("giftCashCoin", () => new THREE.CylinderGeometry(16, 16, 5.5, 20));
    shell = glassMesh(coin, col, 0.5);
    shell.rotation.x = Math.PI / 2;
    g.add(shell);
    addEdges(g, coin);
    addShadow(g, -14, 38);
  } else if (kind === "life") {
    shell = lifeJet(col);
    g.add(shell);
    addShadow(g, -10, 36);
  } else {
    const crystal = shared("crystalPod", () => new THREE.IcosahedronGeometry(17.5, 0));
    shell = glassMesh(crystal, col, 0.5);
    g.add(shell);
    addEdges(g, crystal);
    addShadow(g, -20, 46);
  }
  addMark(g, kind === "bombs" ? "bomb" : kind, col, kind === "missile" ? 22 : kind === "life" ? 18 : 16);
  g.userData.shell = shell;
  g.userData.col = col;
  const core = new THREE.Mesh(
    shared("giftCore", () => new THREE.IcosahedronGeometry(4.4, 0)),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  core.material.userData.own = 1;
  core.material.userData.baseOp = 0.38;
  g.add(core);
  g.traverse((o) => { o.frustumCulled = false; });
  g.scale.setScalar(kind === "life" ? 0.92 : 0.78);
  return g;
}

export const GIFT_PREVIEW = ["health", "fuel", "shield", "moab", "missile", "bomb", "cash", "life"];
export const GIFT_LOOK_COL = COL;
