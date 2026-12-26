// Build 93: varied organic trees — brown trunks, leafy crowns, never cones or cliff blobs.
import * as THREE from "three";

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const BARK = new Map();
const LEAF = new Map();
function barkMat(seed = 1) {
  const key = seed % 7;
  if (BARK.has(key)) return BARK.get(key);
  const c = document.createElement("canvas");
  c.width = 64; c.height = 128;
  const g = c.getContext("2d");
  const tone = 78 + (key % 28);
  g.fillStyle = `rgb(${tone + 28},${tone - 8},${tone - 36})`;
  g.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${40 + (i % 20)},${24 + (i % 12)},${12},0.28)`;
    g.fillRect((i * 13) % 64, (i * 17) % 128, 2, 18 + (i % 10));
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: t, color: 0x8a5a32, roughness: 0.92, metalness: 0.02 });
  BARK.set(key, m);
  return m;
}

function leafMat(hex, shade = 0) {
  const key = hex + ":" + shade;
  if (LEAF.has(key)) return LEAF.get(key);
  const m = new THREE.MeshStandardMaterial({
    color: hex, roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide,
    emissive: shade ? 0x0a1808 : 0x102010, emissiveIntensity: 0.08,
  });
  LEAF.set(key, m);
  return m;
}

function frond(len, wid, mat) {
  const g = new THREE.Group();
  const segs = 3;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const blade = new THREE.Mesh(new THREE.PlaneGeometry(wid * (1 - t * 0.55), len / segs * 1.15), mat);
    blade.position.set(0, 0, -((i + 0.5) * len) / segs);
    blade.rotation.x = 0.55 + t * 0.85;
    g.add(blade);
  }
  return g;
}

export function makePalm(seed = 1) {
  const g = new THREE.Group();
  const bark = barkMat(seed);
  const leaf = leafMat(hash(seed) > 0.5 ? 0x3d9a38 : 0x2f7a34);
  const leaf2 = leafMat(hash(seed + 3) > 0.5 ? 0x6aaa3a : 0x4a8a30);
  const lean = (hash(seed + 1) - 0.5) * 0.38;
  const segs = 4 + (seed % 2);
  let y = 0, x = 0, z = 0;
  for (let i = 0; i < segs; i++) {
    const h = 1.55 + hash(seed + i) * 0.35;
    const r0 = 0.22 - i * 0.018, r1 = 0.18 - i * 0.016;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.08, r1), Math.max(0.1, r0), h, 7), bark);
    x += Math.sin(lean + i * 0.08) * 0.22;
    z += Math.cos(lean * 0.6) * 0.04;
    y += h * 0.92;
    seg.position.set(x, y - h * 0.45, z);
    seg.rotation.z = lean + i * 0.05;
    g.add(seg);
  }
  const crown = new THREE.Group();
  crown.position.set(x, y + 0.2, z);
  const n = 7 + (seed % 2);
  for (let i = 0; i < n; i++) {
    const f = frond(3.4 + hash(seed + i) * 1.1, 0.42 + hash(seed + i + 2) * 0.12, i % 2 ? leaf : leaf2);
    f.rotation.y = (i / n) * Math.PI * 2 + hash(seed + i) * 0.2;
    f.rotation.z = 0.15;
    crown.add(f);
  }
  g.add(crown);
  g.userData.kind = "palm";
  return g;
}

export function makeAcacia(seed = 2) {
  const g = new THREE.Group();
  const bark = barkMat(seed + 4);
  const leaf = leafMat(hash(seed) > 0.45 ? 0x4a8a32 : 0x6a7a28);
  const leafD = leafMat(0x2a5a22, 1);
  const h = 4.2 + hash(seed) * 2.4;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, h, 7), bark);
  trunk.position.y = h * 0.5;
  trunk.rotation.z = (hash(seed + 2) - 0.5) * 0.18;
  g.add(trunk);
  for (let i = 0; i < 4; i++) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 1.6 + hash(seed + i) * 0.8, 6), bark);
    const a = (i / 4) * Math.PI * 2 + hash(seed + i);
    br.position.set(Math.cos(a) * 0.55, h * 0.62 + i * 0.18, Math.sin(a) * 0.55);
    br.rotation.z = Math.cos(a) * 0.9;
    br.rotation.x = Math.sin(a) * 0.7;
    g.add(br);
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.15 + hash(seed + i) * 0.45, 8, 6), i % 2 ? leaf : leafD);
    canopy.scale.set(1.35, 0.42, 1.2);
    canopy.position.set(Math.cos(a) * 1.15, h + 0.35 + hash(seed + i) * 0.3, Math.sin(a) * 1.15);
    g.add(canopy);
  }
  const top = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 6), leaf);
  top.scale.set(1.5, 0.38, 1.45);
  top.position.y = h + 0.7;
  g.add(top);
  g.userData.kind = "acacia";
  return g;
}

export function makePine(seed = 3) {
  const g = new THREE.Group();
  const bark = barkMat(seed + 8);
  const needle = leafMat(hash(seed) > 0.5 ? 0x1f5a32 : 0x2a6a38);
  const needleD = leafMat(0x163e24, 1);
  const h = 6.4 + hash(seed) * 3.2;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, h * 0.72, 7), bark);
  trunk.position.y = h * 0.36;
  g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const layer = new THREE.Mesh(new THREE.SphereGeometry(1.55 - t * 0.85, 8, 6), i % 2 ? needle : needleD);
    layer.scale.set(1.15, 0.38, 1.15);
    layer.position.y = h * 0.42 + i * (h * 0.12);
    g.add(layer);
  }
  g.userData.kind = "pine";
  return g;
}

export function makeShrub(seed = 4) {
  const g = new THREE.Group();
  const bark = barkMat(seed + 11);
  const leaf = leafMat(hash(seed) > 0.5 ? 0x3f8a34 : 0x5a7a28);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.7, 6), bark);
  stem.position.y = 0.35;
  g.add(stem);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const clump = new THREE.Mesh(new THREE.SphereGeometry(0.42 + hash(seed + i) * 0.18, 7, 5), leaf);
    clump.scale.set(1.1, 0.7, 1.05);
    clump.position.set(Math.cos(a) * 0.38, 0.72 + hash(seed + i) * 0.15, Math.sin(a) * 0.38);
    g.add(clump);
  }
  g.userData.kind = "shrub";
  return g;
}

export function makeTree(kind, seed = 1) {
  if (kind === "acacia") return makeAcacia(seed);
  if (kind === "pine") return makePine(seed);
  if (kind === "shrub") return makeShrub(seed);
  return makePalm(seed);
}

export function pickTreeKind(seed, biome = "tropical") {
  const r = hash(seed);
  if (biome === "oasis" || biome === "desert") {
    if (r < 0.46) return "palm";
    if (r < 0.72) return "acacia";
    if (r < 0.88) return "shrub";
    return "pine";
  }
  if (r < 0.62) return "palm";
  if (r < 0.82) return "acacia";
  return "shrub";
}

export function dryLand(terrain, x, z, waterY = 0) {
  if (!terrain) return false;
  if (terrain.isWater?.(x, z)) return false;
  const h = terrain.heightAt?.(x, z) ?? 0;
  return h > waterY + 1.5;
}
