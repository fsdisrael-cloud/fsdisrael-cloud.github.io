// Build 202: selectable terrains — sculpted Desert Oasis cliffs, clean lake shore, City / Island / Carrier.
import * as THREE from "three";
import { makeOasisLakeMaterial, tickOasisLake } from "./fx90.js?v=203a";
import { makeTree, pickTreeKind, dryLand } from "./trees93.js?v=93e";
import { applyTodToRun } from "./tod93.js?v=204a";
import { createTank, createSamSite } from "./models.js?v=203a";

export const SCENE_PRESETS = [
  { id: "island", name: "ISLAND ASSAULT", tag: "TROPICAL AIR WAR", biome: "tropical", carrier: false, time: "day", weather: "clear", place: { name: "Kauai coast", lat: 22.1, lon: -159.5, sea: true, biome: "valley" } },
  { id: "desert", name: "DESERT OASIS", tag: "DUNE STRIKE RUN", biome: "oasis", carrier: false, time: "day", weather: "clear", place: { name: "Wadi Rum", lat: 29.58, lon: 35.42, biome: "desert" } },
  { id: "city", name: "CITY DAY", tag: "DAYLIGHT CITY RAID", biome: "city", carrier: false, time: "day", weather: "clear", place: { name: "Hong Kong islands", lat: 22.25, lon: 114.2, sea: true, biome: "valley" } },
  { id: "citynight", name: "CITY NIGHT", tag: "NEON NIGHT STRIKE", biome: "city", carrier: false, time: "night", weather: "clear", place: { name: "Hong Kong islands", lat: 22.25, lon: 114.2, sea: true, biome: "valley" } },
  { id: "carrier", name: "STORM CARRIER", tag: "FLEET STORM DEFENSE", biome: "night", carrier: true, time: "night", weather: "storm", place: { name: "Hawaii open ocean", lat: 20.8, lon: -156.4, sea: true, biome: "valley" } },
  { id: "xitropolin", name: "XITROPOLIN", tag: "COASTAL ROADSTER CITY", biome: "city", carrier: false, time: "day", weather: "clear", place: { name: "Xitropolin coast", lat: 22.25, lon: 114.2, sea: true, biome: "valley" } },
];

const PRESET_KEY = "jet-scene-preset-v89";

export function scenePresetById(id) {
  return SCENE_PRESETS.find((p) => p.id === id) || null;
}

export function readScenePreset() {
  try {
    const q = new URLSearchParams(location.search).get("scene");
    if (q && scenePresetById(q)) return q;
  } catch { /* ignore */ }
  try {
    const s = sessionStorage.getItem(PRESET_KEY);
    if (s && scenePresetById(s)) return s;
  } catch { /* ignore */ }
  return null;
}

export function writeScenePreset(id) {
  try { if (id) sessionStorage.setItem(PRESET_KEY, id); else sessionStorage.removeItem(PRESET_KEY); } catch { /* ignore */ }
}

export function applyScenePreset(run, presetId) {
  const p = scenePresetById(presetId);
  if (!p || !run) return run;
  run.place = { ...p.place };
  run.time = p.time;
  run.weather = p.weather;
  run.scenePreset = p.id === "citynight" ? "city" : p.id === "xitropolin" ? "xitropolin" : p.id;
  applyTodToRun(run, p.id);
  if (p.id === "city" || p.id === "xitropolin") { run.time = "day"; run.weather = "clear"; }
  if (p.id === "citynight") { run.time = "night"; run.weather = "clear"; }
  run.tgt = p.id === "desert" ? "desert" : (p.id === "city" || p.id === "citynight" || p.id === "xitropolin") ? "navy" : run.tgt;
  return run;
}

function hash(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function windowTexture(night) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = night ? "#070b12" : "#8aa0b4";
  g.fillRect(0, 0, 128, 256);
  for (let y = 6; y < 250; y += 10) {
    for (let x = 6; x < 122; x += 10) {
      const lit = hash(x * 0.17, y * 0.11) > (night ? 0.18 : 0.42);
      if (night) g.fillStyle = lit ? (hash(x, y) > 0.5 ? "#ffd27a" : "#e8f6ff") : "#0a0e14";
      else g.fillStyle = lit ? (hash(x, y) > 0.45 ? "#d8eef8" : "#9ec4dc") : "#6a7c8c";
      g.fillRect(x, y, 6, 6);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function makeBuilding(w, h, d, mat, kind = "tower") {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  body.userData.cinemaBuilding = true;
  g.userData.cinemaBuilding = true;
  body.position.y = h * 0.5;
  g.add(body);
  if (kind === "tower" && h > 70) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.28, d * 0.72), mat);
    step.userData.cinemaBuilding = true;
    step.position.y = h + h * 0.12;
    g.add(step);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.38, 6, d * 0.38), new THREE.MeshStandardMaterial({ color: 0x3a424c, metalness: 0.4, roughness: 0.35 }));
    crown.position.y = h + h * 0.28;
    g.add(crown);
  } else if (kind === "mid") {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(w * 1.15, h * 0.55, d * 0.7), mat);
    wing.userData.cinemaBuilding = true;
    wing.position.set(w * 0.2, h * 0.28, 0);
    g.add(wing);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 1.1, d * 1.02), new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.7, metalness: 0.25 }));
  roof.position.y = h + 0.5;
  g.add(roof);
  return g;
}

function palmTree(seed = 1) {
  return makeTree(pickTreeKind(seed, "oasis"), seed);
}

function camelMesh() {
  const g = new THREE.Group();
  const hide = new THREE.MeshStandardMaterial({ color: 0xc4a06a, roughness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 2.6, 4, 8), hide);
  body.rotation.z = Math.PI / 2; body.position.y = 2.3; g.add(body);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 6), hide);
  hump.position.set(0, 3.35, 0.15); g.add(hump);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.8, 6), hide);
  neck.position.set(0, 3.3, -1.7); neck.rotation.x = 0.7; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), hide);
  head.position.set(0, 4.15, -2.45); g.add(head);
  for (const [x, z] of [[-0.55, -0.9], [0.55, -0.9], [-0.55, 0.95], [0.55, 0.95]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.1, 5), dark);
    leg.position.set(x, 1.05, z); g.add(leg);
  }
  g.scale.setScalar(2.4);
  return g;
}

function gazelleMesh() {
  const g = new THREE.Group();
  const hide = new THREE.MeshStandardMaterial({ color: 0xd8b070, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.1, 3, 6), hide);
  body.rotation.z = Math.PI / 2; body.position.y = 1.15; g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 5), hide);
  neck.position.set(0, 1.55, -0.7); neck.rotation.x = 0.6; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), hide);
  head.position.set(0, 1.9, -1.05); g.add(head);
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.45, 4), new THREE.MeshStandardMaterial({ color: 0x3a2a18 }));
    horn.position.set(s * 0.08, 2.15, -1.02); horn.rotation.z = s * 0.25; g.add(horn);
  }
  g.scale.setScalar(2.1);
  return g;
}

function birdMesh() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), m);
  g.add(body);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.45), m);
    wing.position.set(s * 0.85, 0.05, 0); wing.name = s < 0 ? "wingL" : "wingR"; g.add(wing);
  }
  g.scale.setScalar(3.2);
  return g;
}

function craneMesh() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xc45a18, metalness: 0.45, roughness: 0.4 });
  const mast = new THREE.Mesh(new THREE.BoxGeometry(2.2, 38, 2.2), steel);
  mast.position.y = 19; g.add(mast);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(42, 1.6, 1.6), steel);
  boom.position.set(16, 37, 0); g.add(boom);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 3.4), new THREE.MeshStandardMaterial({ color: 0x2a3038 }));
  cab.position.set(0, 36, 0); g.add(cab);
  return g;
}

function sandstoneStrataTexture(seed = 1) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#b86a3c";
  g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y++) {
    const wave = Math.sin(y * 0.045 + seed) * 10 + Math.sin(y * 0.11 + seed * 1.7) * 6;
    const r = 168 + wave + hash(y, seed) * 16;
    const gg = 92 + wave * 0.45 + hash(y, seed + 2) * 12;
    const b = 48 + hash(y, seed + 4) * 10;
    g.fillStyle = `rgba(${r | 0},${gg | 0},${b | 0},0.55)`;
    g.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 90; i++) {
    const x = hash(i, seed) * 256, y = hash(i + 3, seed) * 512;
    const w = 8 + hash(i, 7) * 28, h = 10 + hash(i, 9) * 36;
    g.fillStyle = `rgba(${120 + hash(i, 2) * 50 | 0},${58 + hash(i, 4) * 30 | 0},28,${0.10 + hash(i, 5) * 0.16})`;
    g.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(78,36,18,${0.12 + hash(i, seed) * 0.16})`;
    g.lineWidth = 1 + hash(i, 3);
    g.beginPath();
    const x = hash(i, 8) * 256;
    g.moveTo(x, 0);
    g.bezierCurveTo(x + 12, 160, x - 10, 340, x + 6, 512);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.2, 1.8);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

function sandstoneMaterial(seed = 1) {
  const map = sandstoneStrataTexture(seed);
  const m = new THREE.MeshStandardMaterial({
    map, color: 0xffffff, roughness: 0.94, metalness: 0.02, bumpMap: map, bumpScale: 9.5,
  });
  m.userData.own = 1;
  return m;
}

function displaceRock(geo, seed, amp, ridgeFreq = 5) {
  const pos = geo.attributes.position;
  geo.computeBoundingBox();
  const y0 = geo.boundingBox.min.y, y1 = geo.boundingBox.max.y;
  const span = Math.max(1, y1 - y0);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const rad = Math.hypot(x, z);
    if (rad < 0.04) continue;
    const ang = Math.atan2(z, x);
    const yn = (y - y0) / span;
    const n1 = hash(Math.floor((ang + Math.PI) * 6.4) + seed, Math.floor(yn * 9) + seed);
    const n2 = hash(Math.floor((ang + Math.PI) * 14.2) - seed, Math.floor(yn * 13) + 3);
    const ridge = Math.sin(ang * ridgeFreq + seed * 0.7) * 0.18
      + Math.sin(ang * (ridgeFreq + 3.4) - yn * 4.2) * 0.11
      + Math.sin(ang * 2.2 + yn * 6.5 + seed) * 0.08;
    const taperJitter = 1 - yn * 0.08;
    const k = (1 + ridge + (n1 - 0.5) * amp + (n2 - 0.5) * amp * 0.55) * taperJitter;
    const yLift = (n2 - 0.5) * amp * 7.5 + Math.sin(ang * 3.1 + seed) * amp * 3.2;
    pos.setXYZ(i, x * k, y + yLift, z * k);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function sculptedButteGeometry(r, h, seed = 1) {
  const radial = 40, stacks = 18;
  const topR = r * 0.58, botR = r * 1.38;
  const geo = new THREE.CylinderGeometry(topR, botR, h, radial, stacks, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const rad0 = Math.hypot(x, z);
    const yn = (y + h * 0.5) / h;
    if (rad0 < 0.02) {
      pos.setY(i, y + Math.sin(seed) * 1.2);
      continue;
    }
    const ang = Math.atan2(z, x);
    const lobe = 0.14 * Math.sin(ang * 3.0 + seed) + 0.09 * Math.sin(ang * 5.6 - yn * 2.4 + seed);
    const crack = 0.06 * Math.sin(ang * 8.5 + yn * 5.0);
    const n = (hash(Math.floor((ang + Math.PI) * 7) + seed, Math.floor(yn * 10) + 2) - 0.5) * 0.16;
    const k = 1 + lobe + crack + n;
    const yy = y + Math.sin(ang * 3.4 + seed) * h * 0.025;
    pos.setXYZ(i, Math.cos(ang) * rad0 * k, yy, Math.sin(ang) * rad0 * k);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function mesaMesh(r, h, seed = 1) {
  const g = new THREE.Group();
  g.name = "sandstoneButte202";
  const mat = sandstoneMaterial(seed);
  const body = new THREE.Mesh(sculptedButteGeometry(r, h, seed), mat);
  body.rotation.y = hash(seed, 2) * 0.8;
  g.add(body);
  const spur = new THREE.Mesh(sculptedButteGeometry(r * 0.46, h * 0.62, seed + 11), mat);
  spur.position.set(r * 0.72, 0, r * 0.18);
  spur.rotation.y = 0.7;
  g.add(spur);
  for (let i = 0; i < 3; i++) {
    const hr = r * (0.16 + hash(seed, i + 8) * 0.10);
    const hh = h * (0.34 + hash(seed, i + 9) * 0.28);
    const hoodoo = new THREE.Mesh(sculptedButteGeometry(hr, hh, seed + 40 + i), mat);
    const a = 0.6 + i * 1.9 + hash(seed, i) * 0.4;
    hoodoo.position.set(Math.cos(a) * r * 1.18, 0, Math.sin(a) * r * 1.05);
    g.add(hoodoo);
  }
  g.userData.foot = r * 1.85;
  return g;
}

function tentMesh(seed = 1) {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: seed % 2 ? 0xc4a06a : 0xb88850, roughness: 0.86 });
  const canvas = new THREE.Mesh(new THREE.ConeGeometry(7.4, 6.2, 4, 1), cloth);
  canvas.position.y = 3.1;
  canvas.rotation.y = Math.PI / 4;
  g.add(canvas);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 6.6, 5), new THREE.MeshStandardMaterial({ color: 0x5a3a22 }));
  pole.position.y = 3.3;
  g.add(pole);
  g.userData.kind = "tent";
  return g;
}

function boulderMesh(seed = 1) {
  const geo = displaceRock(new THREE.DodecahedronGeometry(3.4 + hash(seed, 2) * 2.8, 1), seed + 5, 0.28, 4);
  const m = new THREE.Mesh(geo, sandstoneMaterial(seed + 3));
  m.scale.set(1.15, 0.72 + hash(seed, 4) * 0.28, 1.05);
  m.userData.kind = "boulder";
  return m;
}

function duneMesh(len, h, w, col = 0xd8a85a) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color: col, roughness: 0.93, metalness: 0.02 })
  );
  m.scale.set(len, h, w);
  return m;
}

function radarStation() {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(16, 18, 1.4, 16), new THREE.MeshStandardMaterial({ color: 0x6a5a40, roughness: 0.82 }));
  pad.position.y = 0.7; g.add(pad);
  const bunker = new THREE.Mesh(new THREE.BoxGeometry(14, 5.2, 10), new THREE.MeshStandardMaterial({ color: 0x8a7450, roughness: 0.78 }));
  bunker.position.set(-6, 3.2, 2); g.add(bunker);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 18, 8), new THREE.MeshStandardMaterial({ color: 0x8a9098, metalness: 0.55, roughness: 0.35 }));
  mast.position.set(4, 10, -2); g.add(mast);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(5.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ color: 0xc8d0d6, metalness: 0.62, roughness: 0.28 }));
  dish.position.set(4, 18.4, -2); dish.rotation.x = 0.55; g.add(dish);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a22, fog: false }));
  lamp.position.set(4, 20.2, -2); g.add(lamp);
  return g;
}

export function createSceneDressing(scene) {
  const root = new THREE.Group();
  root.name = "scene89";
  scene.add(root);
  const animals = [];
  const tracers = [];
  const beacons = [];
  let oasis = null;
  let biomeId = "";

  function clear() {
    while (root.children.length) {
      const o = root.children.pop();
      o.traverse?.((m) => { m.geometry?.dispose?.(); if (m.material && m.material.userData?.own) m.material.dispose?.(); });
    }
    animals.length = 0; tracers.length = 0; beacons.length = 0; oasis = null;
  }

  function addCity(terrain, night = false) {
    const { center, half, heightAt, isWater } = terrain;
    const tex = windowTexture(night);
    const mats = night ? [
      new THREE.MeshStandardMaterial({ map: tex, color: 0x121820, roughness: 0.52, metalness: 0.34, emissive: 0xffc868, emissiveIntensity: 1.55, emissiveMap: tex }),
      new THREE.MeshStandardMaterial({ map: tex, color: 0x10161e, roughness: 0.48, metalness: 0.38, emissive: 0x9fe8ff, emissiveIntensity: 1.35, emissiveMap: tex }),
      new THREE.MeshStandardMaterial({ map: tex, color: 0x16140f, roughness: 0.62, metalness: 0.16, emissive: 0xffd090, emissiveIntensity: 1.18, emissiveMap: tex }),
    ] : [
      new THREE.MeshStandardMaterial({ map: tex, color: 0xd4e4f0, roughness: 0.12, metalness: 0.78, emissive: 0x2a4054, emissiveIntensity: 0.12 }),
      new THREE.MeshStandardMaterial({ map: tex, color: 0xe8e2d4, roughness: 0.48, metalness: 0.12, emissive: 0x3a3428, emissiveIntensity: 0.04 }),
      new THREE.MeshStandardMaterial({ map: tex, color: 0xddd6c6, roughness: 0.46, metalness: 0.14, emissive: 0x2e2a22, emissiveIntensity: 0.03 }),
    ];
    mats.forEach((m, i) => { m.userData.own = 1; m.userData.cinemaTint = [0.9, 0.15, 0.48][i]; });
    const streetM = new THREE.MeshStandardMaterial({ color: night ? 0x0a0c10 : 0x2a2e34, roughness: 0.92, metalness: 0.06, emissive: night ? 0x1a140c : 0x000000, emissiveIntensity: night ? 0.05 : 0 });
    streetM.userData.own = 1;
    const lots = [];
    const asphalt = new THREE.MeshStandardMaterial({ color: night ? 0x0c0e12 : 0x777365, roughness: 0.96, metalness: 0.05 });
    asphalt.userData.own = 1;
    const poolM = night ? new THREE.MeshBasicMaterial({ color: 0xffc878, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }) : null;
    if (poolM) poolM.userData = { own: 1 };
    const laneM = new THREE.MeshBasicMaterial({ color: night ? 0xd8dce0 : 0xf2f4f6, fog: false });
    laneM.userData = { own: 1 };
    const gridSpan = 12, block = 86;
    if (night) {
      const groundM = new THREE.MeshStandardMaterial({ color: 0x090b0e, roughness: 0.97, metalness: 0.04, emissive: 0x050608, emissiveIntensity: 0.04 });
      groundM.userData.own = 1;
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(gridSpan * block * 2.35, gridSpan * block * 2.35), groundM);
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(center.x, Math.max(1.2, heightAt(center.x, center.z) + 0.04), center.z);
      root.add(ground);
    }
    for (let ix = -gridSpan; ix <= gridSpan; ix++) {
      for (let iz = -gridSpan; iz <= gridSpan; iz++) {
        const x = center.x + ix * block + (hash(ix + 20, iz) - 0.5) * 8;
        const z = center.z + iz * block + (hash(ix, iz + 9) - 0.5) * 8;
        if (isWater(x, z)) continue;
        const h = heightAt(x, z);
        if (h < 2) continue;
        const plaza = new THREE.Mesh(new THREE.BoxGeometry(block * 0.78, 0.35, block * 0.78), asphalt);
        plaza.position.set(x, h + 0.18, z);
        root.add(plaza);
        const kindN = hash(ix + 3, iz + 5);
        const kind = kindN > 0.72 ? "tower" : kindN > 0.38 ? "mid" : "ware";
        const w = kind === "tower" ? 28 + hash(ix, iz) * 22 : kind === "mid" ? 34 + hash(iz, ix) * 18 : 42 + hash(ix, iz + 2) * 16;
        const d = kind === "tower" ? 26 + hash(iz, ix) * 18 : kind === "mid" ? 28 + hash(ix, iz) * 14 : 24 + hash(iz, ix + 1) * 12;
        const downtown = 0.55 + 0.65 * Math.exp(-((ix - 2) ** 2 + (iz + 1) ** 2) / 65);
        const ht = (kind === "tower" ? 88 + hash(ix, iz + 4) * 150 : kind === "mid" ? 36 + hash(iz, ix + 3) * 42 : 16 + hash(ix, iz) * 14) * downtown;
        const b = makeBuilding(w, ht, d, mats[(ix + iz + 20) % mats.length], kind);
        b.position.set(x, h, z);
        b.rotation.y = (hash(ix, iz) - 0.5) * 0.18;
        root.add(b);
        lots.push({ x, z, h, ht, w, d });
      }
    }
    {
      const infill = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats[1], lots.length * 2);
      const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: night ? 0x10251b : 0x315b2b, roughness: 0.95 }), lots.length * 3);
      const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
      let ni = 0, nt = 0;
      lots.forEach((lot, i) => {
        for (let k = 0; k < 2; k++) {
          const r = hash(i + 11, k + 71);
          const h = 12 + r * r * 48;
          const side = k === 0 ? -1 : 1;
          pos.set(lot.x + side * 27, lot.h + h / 2, lot.z + (k === 0 ? 21 : -21));
          sc.set(13 + r * 7, h, 20 + hash(i, k + 9) * 10);
          mat4.compose(pos, q, sc); infill.setMatrixAt(ni++, mat4);
        }
        for (let k = 0; k < 3; k++) {
          const r = hash(i + 31, k + 17);
          pos.set(lot.x - 25 + k * 23, lot.h + 4, lot.z - 32);
          sc.set(3.5 + r * 2, 4.5 + r * 2, 3.5 + r * 2);
          mat4.compose(pos, q, sc); trees.setMatrixAt(nt++, mat4);
        }
      });
      infill.userData.cinemaBuilding = true;
      infill.computeBoundingSphere(); trees.computeBoundingSphere();
      root.add(infill, trees);
      const outer = [];
      const outerSpan = 34;
      for (let ix = -outerSpan; ix <= outerSpan; ix++) {
        for (let iz = -outerSpan; iz <= outerSpan; iz++) {
          if (Math.abs(ix) <= gridSpan && Math.abs(iz) <= gridSpan) continue;
          const ox = center.x + ix * block, oz = center.z + iz * block;
          if (isWater(ox, oz)) continue;
          const oy = heightAt(ox, oz);
          if (oy < 2) continue;
          const r = hash(ix + 101, iz - 37);
          const oh = 10 + r * r * 65;
          pos.set(ox, oy + oh / 2, oz);
          sc.set(30 + r * 25, oh, 28 + hash(iz, ix + 83) * 26);
          outer.push(new THREE.Matrix4().compose(pos, q, sc));
        }
      }
      const outskirts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats[2], outer.length);
      outer.forEach((m, i) => outskirts.setMatrixAt(i, m));
      outskirts.userData.cinemaBuilding = true;
      outskirts.computeBoundingSphere();
      root.add(outskirts);
    }
    for (let i = -gridSpan; i <= gridSpan; i++) {
      const h = heightAt(center.x, center.z);
      const roadX = new THREE.Mesh(new THREE.BoxGeometry(16, 0.28, gridSpan * block * 2.1), streetM);
      roadX.position.set(center.x + i * block - block * 0.5, h + 0.22, center.z);
      root.add(roadX);
      const roadZ = new THREE.Mesh(new THREE.BoxGeometry(gridSpan * block * 2.1, 0.28, 16), streetM);
      roadZ.position.set(center.x, h + 0.22, center.z + i * block - block * 0.5);
      root.add(roadZ);
      const laneX = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.04, gridSpan * block * 2.05), laneM);
      laneX.position.set(center.x + i * block - block * 0.5, h + 0.38, center.z);
      root.add(laneX);
      const laneZ = new THREE.Mesh(new THREE.BoxGeometry(gridSpan * block * 2.05, 0.04, 0.35), laneM);
      laneZ.position.set(center.x, h + 0.38, center.z + i * block - block * 0.5);
      root.add(laneZ);
      for (let k = -gridSpan; k <= gridSpan; k += 2) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(night ? 1.15 : 0.45, 6, 5), new THREE.MeshBasicMaterial({ color: night ? 0xffd27a : 0xf4f0e4, fog: false }));
        lamp.position.set(center.x + i * block - block * 0.5 + 7, h + 6.4, center.z + k * block);
        root.add(lamp);
        if (night) {
          const glow = new THREE.PointLight(0xffd090, 1.7, 42, 2);
          glow.position.copy(lamp.position); glow.visible = false; root.add(glow);
          if (poolM) {
            const pool = new THREE.Mesh(new THREE.CircleGeometry(9.5, 14), poolM);
            pool.rotation.x = -Math.PI / 2;
            pool.position.set(lamp.position.x, h + 0.42, lamp.position.z);
            root.add(pool);
          }
        }
      }
    }
    const quay = new THREE.Mesh(new THREE.BoxGeometry(half * 0.7, 2.2, 28), new THREE.MeshStandardMaterial({ color: night ? 0x12151a : 0x3a4046, roughness: 0.86 }));
    quay.position.set(center.x, 2.4, center.z + half * 0.34);
    root.add(quay);
    // elevated highway
    const hwY = 28;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(28, 2.2, half * 0.7), new THREE.MeshStandardMaterial({ color: night ? 0x14181e : 0x3a4048, roughness: 0.78 }));
    deck.position.set(center.x + 180, hwY, center.z);
    root.add(deck);
    for (let i = -6; i <= 6; i++) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, hwY, 3.2), new THREE.MeshStandardMaterial({ color: 0x4a5058 }));
      pier.position.set(center.x + 180, hwY * 0.5, center.z + i * 90);
      root.add(pier);
    }
    // docks + cranes along water
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = center.x + Math.cos(a) * half * 0.38, z = center.z + Math.sin(a) * half * 0.38;
      if (!isWater(x, z) && !isWater(x + 40, z) && !isWater(x, z + 40)) continue;
      const dock = new THREE.Mesh(new THREE.BoxGeometry(70, 2.4, 22), new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 0.8 }));
      dock.position.set(x, 2.2, z); root.add(dock);
      const crane = craneMesh(); crane.position.set(x + 10, 2.4, z); crane.rotation.y = a; root.add(crane);
    }
    // rooftop SAM / radar scenery
    for (let i = 0; i < Math.min(10, lots.length); i++) {
      const lot = lots[i * 7 % lots.length];
      const sam = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x2a3034, metalness: 0.4, roughness: 0.45 }));
      base.position.y = 0.7; sam.add(base);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 6.5), new THREE.MeshStandardMaterial({ color: 0x3a4038, metalness: 0.5 }));
      tube.position.set(0, 2.2, 0); tube.rotation.x = -0.45; sam.add(tube);
      const dish = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a9098, metalness: 0.6, roughness: 0.3 }));
      dish.position.set(3.2, 3.4, 0); sam.add(dish);
      sam.position.set(lot.x, lot.h + lot.ht + 1.4, lot.z);
      root.add(sam);
    }
    for (let i = 0; i < Math.min(18, lots.length); i++) {
      const lot = lots[(i * 5) % lots.length];
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 3.2), new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.45, roughness: 0.4 }));
      hvac.position.set(lot.x + 6, lot.h + lot.ht + 1.4, lot.z - 4); root.add(hvac);
      if (i % 3 === 0) {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.7 }));
        pad.position.set(lot.x - 4, lot.h + lot.ht + 0.7, lot.z + 3); root.add(pad);
        const hMark = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.45), new THREE.MeshBasicMaterial({ color: 0xf2f4f6, fog: false }));
        hMark.position.set(lot.x - 4, lot.h + lot.ht + 0.82, lot.z + 3); root.add(hMark);
      }
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6a7078, metalness: 0.6 }));
      mast.position.set(lot.x + lot.w * 0.2, lot.h + lot.ht + 5, lot.z); root.add(mast);
      if (night) {
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff3a28 : 0x5ce8ff, fog: false }));
        beacon.position.set(lot.x + lot.w * 0.2, lot.h + lot.ht + 9.2, lot.z);
        beacon.userData.blink = i * 0.37;
        root.add(beacon); beacons.push(beacon);
        const halo = new THREE.PointLight(i % 2 ? 0xff4a30 : 0x66e8ff, 1.6, 28, 2);
        halo.position.copy(beacon.position); halo.visible = false; root.add(halo);
      }
    }
    // AA tracer streaks
    const trM = new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0.85, fog: false });
    for (let i = 0; i < 14; i++) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.05, 90, 5), trM.clone());
      tr.userData = { t: i * 0.4, ox: center.x + (hash(i, 21) * 2 - 1) * 900, oz: center.z + (hash(i, 23) * 2 - 1) * 900 };
      root.add(tr); tracers.push(tr);
    }
    return lots;
  }

  function addDesert(terrain) {
    const { center, half, heightAt, isWater } = terrain;
    const oasisR = 320;
    const lakeMargin = 56;
    const ox = center.x + 80, oz = center.z - 40;
    const lakeKeep = oasisR + lakeMargin;
    const inLake = (x, z, extra = 0) => Math.hypot(x - ox, z - oz) <= lakeKeep + extra;
    const drySpot = (x, z, extra = 0) => !inLake(x, z, extra) && !isWater(x, z) && dryLand(terrain, x, z, 1.45);
    const lake = new THREE.Mesh(
      new THREE.CircleGeometry(oasisR, 72),
      makeOasisLakeMaterial()
    );
    lake.name = "oasisLake90";
    lake.userData.shore = 1;
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(ox, 1.45, oz);
    root.add(lake);
    oasis = { x: ox, z: oz, r: oasisR, lake, margin: lakeMargin };
    const wetSand = new THREE.Mesh(new THREE.RingGeometry(oasisR * 0.98, oasisR + 18, 72), new THREE.MeshStandardMaterial({ color: 0xc4a066, roughness: 0.88 }));
    wetSand.rotation.x = -Math.PI / 2; wetSand.position.set(ox, 1.52, oz); wetSand.userData.shore = 1; wetSand.name = "oasisWetSand"; root.add(wetSand);
    const shore = new THREE.Mesh(new THREE.RingGeometry(oasisR + 12, oasisR + 46, 72), new THREE.MeshStandardMaterial({ color: 0x3f9a3a, roughness: 0.82 }));
    shore.rotation.x = -Math.PI / 2; shore.position.set(ox, 1.56, oz); shore.userData.shore = 1; shore.name = "oasisPalmBand"; root.add(shore);
    const sandShelf = new THREE.Mesh(new THREE.RingGeometry(oasisR + 38, oasisR + 118, 72), new THREE.MeshStandardMaterial({ color: 0xd8b06a, roughness: 0.94 }));
    sandShelf.rotation.x = -Math.PI / 2; sandShelf.position.set(ox, 1.62, oz); sandShelf.userData.shore = 1; sandShelf.name = "oasisSandBank"; root.add(sandShelf);
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2 + hash(i, 2) * 0.22;
      const r = lakeKeep + 8 + hash(i, 4) * 52;
      const x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r;
      if (!drySpot(x, z)) continue;
      const h = heightAt(x, z);
      if (h <= 1.5) continue;
      const tree = palmTree(i + 11);
      tree.position.set(x, h, z);
      tree.rotation.y = a + hash(i, 7) * 1.4;
      tree.rotation.z = (hash(i, 8) - 0.5) * 0.16;
      tree.scale.setScalar(1.45 + hash(i, 6) * 1.05);
      tree.userData.kind = "palm";
      root.add(tree);
    }
    for (let c = 0; c < 8; c++) {
      const a0 = (c / 8) * Math.PI * 2 + 0.18;
      for (let k = 0; k < 4; k++) {
        const a = a0 + (k - 1.5) * 0.07;
        const r = lakeKeep + 14 + k * 7;
        const x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r;
        if (!drySpot(x, z)) continue;
        const tree = palmTree(80 + c * 5 + k);
        tree.position.set(x, Math.max(1.7, heightAt(x, z)), z);
        tree.rotation.y = a;
        tree.scale.setScalar(1.7 + hash(c, k) * 0.7);
        tree.userData.kind = "palm";
        root.add(tree);
      }
    }
    for (let i = 0; i < 28; i++) {
      const a = hash(i, 31) * Math.PI * 2;
      const rad = 480 + hash(i, 32) * 1100;
      const x = center.x + Math.cos(a) * rad, z = center.z + Math.sin(a) * rad;
      if (!drySpot(x, z, 40)) continue;
      const dune = duneMesh(120 + hash(i, 33) * 150, 18 + hash(i, 34) * 22, 58 + hash(i, 35) * 70, i % 2 ? 0xc48432 : 0xd49a40);
      dune.position.set(x, Math.max(1.2, heightAt(x, z) - 0.6), z);
      dune.rotation.y = a + hash(i, 36);
      dune.userData.kind = "dune";
      root.add(dune);
    }
    for (let i = 0; i < 36; i++) {
      const a = hash(i, 8) * Math.PI * 2, r = lakeKeep + 4 + hash(i, 9) * 18;
      const x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r;
      if (inLake(x, z, -8)) continue;
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.4 + hash(i, 10) * 1.6, 4), new THREE.MeshStandardMaterial({ color: 0x4a8a32 }));
      reed.position.set(x, 2.6, z);
      reed.userData.kind = "reed";
      root.add(reed);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.28;
      const rad = 620 + (i % 4) * 170;
      const x = center.x + Math.cos(a) * rad, z = center.z + Math.sin(a) * rad;
      const mesaR = 118 + (i % 3) * 26;
      if (!drySpot(x, z, mesaR * 1.7)) continue;
      const mesa = mesaMesh(mesaR, 188 + (i % 4) * 28, i + 3);
      mesa.position.set(x, heightAt(x, z), z);
      mesa.rotation.y = a * 0.4;
      mesa.userData.kind = "mesa";
      root.add(mesa);
    }
    const vista = [
      [ox - 40, oz - 560, 132, 236, 31],
      [ox + 280, oz - 520, 124, 214, 32],
      [ox - 340, oz - 500, 118, 198, 33],
      [ox + 520, oz + 80, 112, 186, 34],
    ];
    for (const [x, z, mesaR, mh, seed] of vista) {
      if (!drySpot(x, z, mesaR * 1.95)) continue;
      const mesa = mesaMesh(mesaR, mh, seed);
      mesa.position.set(x, heightAt(x, z), z);
      mesa.rotation.y = hash(seed, 2) * 1.4;
      mesa.userData.kind = "mesa";
      root.add(mesa);
    }
    // fortified desert airbase + radar / tank / SAM batteries
    const bx = center.x - 520, bz = center.z + 380, bh = heightAt(bx, bz);
    if (!inLake(bx, bz, 90)) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(180, 1.2, 90), new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 0.8 }));
      pad.position.set(bx, bh + 0.6, bz); pad.userData.kind = "base"; root.add(pad);
      const hang = new THREE.Mesh(new THREE.BoxGeometry(48, 16, 28), new THREE.MeshStandardMaterial({ color: 0x6a5a40, roughness: 0.7 }));
      hang.position.set(bx - 30, bh + 8, bz); hang.userData.kind = "base"; root.add(hang);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(8, 22, 8), new THREE.MeshStandardMaterial({ color: 0x5a5040 }));
      tower.position.set(bx + 50, bh + 11, bz + 20); tower.userData.kind = "base"; root.add(tower);
    }
    const placeRadar = (rx, rz, yaw = 0) => {
      if (!drySpot(rx, rz, 24)) return;
      const radar = radarStation();
      radar.position.set(rx, heightAt(rx, rz), rz);
      radar.rotation.y = yaw;
      radar.userData.kind = "radar";
      root.add(radar);
    };
    placeRadar(center.x + 460, center.z + 280, 0);
    placeRadar(center.x - 280, center.z - 520, 0.8);
    for (let i = 0; i < 4; i++) {
      try {
        const tx = bx + 70 + (i % 2) * 28, tz = bz - 50 - Math.floor(i / 2) * 26;
        if (!drySpot(tx, tz, 12)) continue;
        const tank = createTank(false);
        tank.position.set(tx, heightAt(tx, tz), tz);
        tank.rotation.y = 0.4 + i * 0.3;
        tank.scale.multiplyScalar(1.15);
        tank.userData.kind = "tank";
        root.add(tank);
      } catch { /* ignore */ }
    }
    for (let i = 0; i < 3; i++) {
      try {
        const sx = center.x + 220 + i * 70, sz = center.z + 520;
        if (!drySpot(sx, sz, 16)) continue;
        const sam = createSamSite();
        sam.position.set(sx, heightAt(sx, sz), sz);
        sam.rotation.y = -0.4 + i * 0.25;
        sam.userData.kind = "sam";
        root.add(sam);
      } catch { /* ignore */ }
    }
    for (let i = 0; i < 6; i++) {
      const a = 0.4 + i * 1.02;
      const r = lakeKeep + 70 + hash(i, 41) * 90;
      const x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r;
      if (!drySpot(x, z, 10)) continue;
      const tent = tentMesh(i + 2);
      tent.position.set(x, heightAt(x, z), z);
      tent.rotation.y = a + 0.4;
      root.add(tent);
    }
    for (let i = 0; i < 18; i++) {
      const a = hash(i, 51) * Math.PI * 2;
      const r = lakeKeep + 24 + hash(i, 52) * 260;
      const x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r;
      if (!drySpot(x, z, 8)) continue;
      const b = boulderMesh(i + 7);
      b.position.set(x, heightAt(x, z) + 1.1, z);
      b.rotation.y = a;
      root.add(b);
    }

    const walkR = lakeKeep + 18;
    for (let i = 0; i < 5; i++) {
      const c = camelMesh();
      const a = (i / 5) * Math.PI * 2;
      c.position.set(ox + Math.cos(a) * walkR, 1.6, oz + Math.sin(a) * walkR);
      c.scale.multiplyScalar(2.6);
      c.userData.kind = "camel";
      root.add(c);
      animals.push({ obj: c, kind: "camel", a, r: walkR + i * 4, spd: 0.08 + i * 0.01, ox, oz });
    }
    const shoreCamels = [
      [ox - (lakeKeep + 28), oz + 36],
      [ox - (lakeKeep + 52), oz - 18],
      [ox + (lakeKeep + 34), oz + 22],
      [ox + (lakeKeep + 60), oz - 40],
    ];
    for (const [cx, cz] of shoreCamels) {
      if (!drySpot(cx, cz, 8)) continue;
      const c = camelMesh();
      c.position.set(cx, Math.max(1.6, heightAt(cx, cz)), cz);
      c.scale.multiplyScalar(2.8);
      c.rotation.y = 1.1;
      c.userData.kind = "camel";
      root.add(c);
    }
    for (const [gx, gz] of [[ox - (lakeKeep + 40), oz + 70], [ox + (lakeKeep + 46), oz + 64]]) {
      if (!drySpot(gx, gz, 8)) continue;
      const gzMesh = gazelleMesh();
      gzMesh.position.set(gx, Math.max(1.6, heightAt(gx, gz)), gz);
      gzMesh.scale.multiplyScalar(2.6);
      gzMesh.userData.kind = "gazelle";
      root.add(gzMesh);
    }
    for (let i = 0; i < 3; i++) {
      const gz = gazelleMesh();
      gz.scale.multiplyScalar(3.6);
      gz.userData.kind = "gazelle";
      root.add(gz);
      animals.push({ obj: gz, kind: "gazelle", a: 1.55 + i * 0.18, r: walkR + 8, spd: 0.07, ox, oz });
    }
    for (let i = 0; i < 6; i++) {
      const gz = gazelleMesh();
      const a = (i / 6) * Math.PI * 2 + 0.5;
      gz.position.set(ox + Math.cos(a) * (walkR + 28), 1.6, oz + Math.sin(a) * (walkR + 28));
      gz.scale.multiplyScalar(2.8);
      gz.userData.kind = "gazelle";
      root.add(gz);
      animals.push({ obj: gz, kind: "gazelle", a, r: walkR + 26 + i * 5, spd: 0.16 + i * 0.02, ox, oz });
    }
    for (let i = 0; i < 8; i++) {
      const b = birdMesh();
      b.userData.kind = "bird";
      root.add(b);
      animals.push({ obj: b, kind: "bird", a: i, r: 90 + i * 18, spd: 0.35 + i * 0.04, ox, oz, y: 38 + i * 4 });
    }
  }

  function build(terrain, id) {
    clear();
    biomeId = id || "";
    if (!terrain) return;
    if (id === "city") addCity(terrain, arguments[2] === true || arguments[2] === "night");
    else if (id === "oasis" || id === "desert") addDesert(terrain);
  }

  function update(dt, elapsed, camera) {
    try { if (oasis?.lake) tickOasisLake(oasis.lake, camera, elapsed); } catch { /* ignore */ }
    for (const a of animals) {
      a.a += a.spd * dt;
      if (a.kind === "bird") {
        a.obj.position.set(a.ox + Math.cos(a.a) * a.r, a.y + Math.sin(elapsed * 2 + a.a) * 3, a.oz + Math.sin(a.a) * a.r);
        a.obj.rotation.y = a.a + Math.PI / 2;
        const flap = Math.sin(elapsed * 10 + a.a) * 0.55;
        const wL = a.obj.getObjectByName("wingL"), wR = a.obj.getObjectByName("wingR");
        if (wL) wL.rotation.z = flap; if (wR) wR.rotation.z = -flap;
      } else {
        a.obj.position.set(a.ox + Math.cos(a.a) * a.r, 1.5, a.oz + Math.sin(a.a) * a.r);
        a.obj.rotation.y = a.a + Math.PI / 2;
        a.obj.position.y = 1.5 + Math.abs(Math.sin(elapsed * (a.kind === "camel" ? 3 : 6))) * 0.15;
      }
    }
    for (const tr of tracers) {
      tr.userData.t += dt;
      const k = (tr.userData.t % 2.4) / 2.4;
      tr.visible = k < 0.72;
      tr.position.set(tr.userData.ox, 20 + k * 420, tr.userData.oz);
      tr.rotation.z = 0.18;
      tr.material.opacity = 0.9 * (1 - k);
    }
    for (const b of beacons) {
      const on = Math.sin(elapsed * 5.2 + (b.userData.blink || 0)) > 0.15;
      b.visible = on;
    }
  }

  function oasisAudit() {
    if (!oasis) return { inWater: -1, checked: 0 };
    let inWater = 0, checked = 0;
    const hits = [];
    for (const child of root.children) {
      if (child.userData?.shore || child.name === "oasisLake90") continue;
      if (child.userData?.kind === "bird") continue;
      const x = child.position.x, z = child.position.z;
      const d = Math.hypot(x - oasis.x, z - oasis.z);
      checked++;
      if (d <= oasis.r + 8) {
        inWater++;
        hits.push({ kind: child.userData?.kind || child.name || child.type, d: +d.toFixed(1) });
      }
    }
    return { inWater, checked, hits, lakeR: oasis.r, margin: oasis.margin };
  }

  return { root, build, update, clear, oasis: () => oasis, biome: () => biomeId, oasisAudit };
}
