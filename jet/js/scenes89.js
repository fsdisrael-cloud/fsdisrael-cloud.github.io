// Build 89: selectable terrains — City Bombing, Desert Oasis, Island Archipelago, Storm Carrier.
import * as THREE from "three";

export const SCENE_PRESETS = [
  { id: "island", name: "ISLAND ARCHIPELAGO", biome: "tropical", carrier: false, time: "day", weather: "clear", place: { name: "Kauai coast", lat: 22.1, lon: -159.5, sea: true, biome: "valley" } },
  { id: "carrier", name: "STORM CARRIER", biome: "night", carrier: true, time: "dusk", weather: "storm", place: { name: "Hawaii open ocean", lat: 20.8, lon: -156.4, sea: true, biome: "valley" } },
  { id: "city", name: "CITY BOMBING", biome: "city", carrier: false, time: "dusk", weather: "clear", place: { name: "Hong Kong islands", lat: 22.25, lon: 114.2, sea: true, biome: "valley" } },
  { id: "desert", name: "DESERT OASIS", biome: "oasis", carrier: false, time: "day", weather: "clear", place: { name: "Wadi Rum", lat: 29.58, lon: 35.42, biome: "desert" } },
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
  run.scenePreset = p.id;
  run.tgt = p.id === "desert" ? "desert" : p.id === "city" ? "navy" : run.tgt;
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
  g.fillStyle = night ? "#12161c" : "#2a3138";
  g.fillRect(0, 0, 128, 256);
  for (let y = 6; y < 250; y += 10) {
    for (let x = 6; x < 122; x += 10) {
      const lit = hash(x * 0.17, y * 0.11) > (night ? 0.28 : 0.55);
      g.fillStyle = lit ? (hash(x, y) > 0.5 ? "#ffe7a0" : "#9ad8ff") : "#1a222c";
      g.fillRect(x, y, 6, 6);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function makeBuilding(w, h, d, mat) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  body.position.y = h * 0.5;
  g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, 1.4, d * 1.04), new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.7, metalness: 0.25 }));
  roof.position.y = h + 0.6;
  g.add(roof);
  return g;
}

function palmTree() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 11, 7), new THREE.MeshStandardMaterial({ color: 0x6a4a28, roughness: 0.9 }));
  trunk.position.y = 5.5;
  g.add(trunk);
  const leafM = new THREE.MeshStandardMaterial({ color: 0x2f8a32, roughness: 0.7, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.55, 6.4, 5), leafM);
    const a = (i / 8) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 2.1, 11.1, Math.sin(a) * 2.1);
    leaf.rotation.z = Math.cos(a) * 0.95;
    leaf.rotation.x = Math.sin(a) * 0.95;
    g.add(leaf);
  }
  return g;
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

function mesaMesh(r, h) {
  const geo = new THREE.CylinderGeometry(r * 0.72, r, h, 8, 1);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xa34428, roughness: 0.92, metalness: 0.04 }));
  m.position.y = h * 0.5;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r * 0.74, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x8a3820, roughness: 0.9 }));
  cap.position.y = h + 1.2;
  const g = new THREE.Group(); g.add(m, cap);
  return g;
}

export function createSceneDressing(scene) {
  const root = new THREE.Group();
  root.name = "scene89";
  scene.add(root);
  const animals = [];
  const tracers = [];
  let oasis = null;
  let biomeId = "";

  function clear() {
    while (root.children.length) {
      const o = root.children.pop();
      o.traverse?.((m) => { m.geometry?.dispose?.(); if (m.material && m.material.userData?.own) m.material.dispose?.(); });
    }
    animals.length = 0; tracers.length = 0; oasis = null;
  }

  function addCity(terrain) {
    const { center, half, heightAt, isWater } = terrain;
    const night = true;
    const tex = windowTexture(night);
    const mats = [
      new THREE.MeshStandardMaterial({ map: tex, color: 0x8a9098, roughness: 0.55, metalness: 0.28, emissive: 0x221808, emissiveIntensity: 0.35 }),
      new THREE.MeshStandardMaterial({ map: tex, color: 0x6a727c, roughness: 0.5, metalness: 0.32, emissive: 0x181410, emissiveIntensity: 0.3 }),
      new THREE.MeshStandardMaterial({ map: tex, color: 0x9aa0a4, roughness: 0.48, metalness: 0.22, emissive: 0x201808, emissiveIntensity: 0.28 }),
    ];
    mats.forEach((m) => { m.userData.own = 1; });
    const streetM = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.85, metalness: 0.1, emissive: 0x3a2a10, emissiveIntensity: 0.18 });
    streetM.userData.own = 1;
    let placed = 0;
    const lots = [];
    for (let i = 0; i < 220 && placed < 96; i++) {
      const x = center.x + ((hash(i, 2.2) * 2 - 1) * half * 0.42);
      const z = center.z + ((hash(i, 7.7) * 2 - 1) * half * 0.42);
      if (isWater(x, z)) continue;
      const h = heightAt(x, z);
      if (h < 2) continue;
      const w = 18 + hash(i, 1) * 22, d = 16 + hash(i, 3) * 20, ht = 42 + hash(i, 4) * 110;
      const b = makeBuilding(w, ht, d, mats[i % mats.length]);
      b.position.set(x, h, z);
      b.rotation.y = hash(i, 9) * 0.4;
      root.add(b);
      lots.push({ x, z, h, ht, w, d });
      placed++;
    }
    for (let i = 0; i < 18; i++) {
      const x = center.x + (hash(i, 11) * 2 - 1) * half * 0.38;
      const z = center.z + (hash(i, 13) * 2 - 1) * half * 0.38;
      if (isWater(x, z)) continue;
      const h = heightAt(x, z);
      const road = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 220), streetM);
      road.position.set(x, h + 0.25, z);
      road.rotation.y = (i % 2) * Math.PI * 0.5;
      root.add(road);
      for (let k = -4; k <= 4; k++) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false }));
        lamp.position.set(x + (i % 2 ? k * 22 : 8), h + 7.5, z + (i % 2 ? 8 : k * 22));
        root.add(lamp);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 7, 5), streetM);
        pole.position.set(lamp.position.x, h + 3.5, lamp.position.z);
        root.add(pole);
      }
    }
    // elevated highway
    const hwY = 28;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(28, 2.2, half * 0.7), new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.7 }));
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
    const oasisR = 210;
    const ox = center.x + 80, oz = center.z - 40;
    const lake = new THREE.Mesh(
      new THREE.CircleGeometry(oasisR, 48),
      new THREE.MeshStandardMaterial({ color: 0x1ec8c0, roughness: 0.18, metalness: 0.35, emissive: 0x0a4a48, emissiveIntensity: 0.25, transparent: true, opacity: 0.92 })
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(ox, 1.35, oz);
    root.add(lake);
    oasis = { x: ox, z: oz, r: oasisR };
    const shore = new THREE.Mesh(new THREE.RingGeometry(oasisR * 0.92, oasisR * 1.18, 48), new THREE.MeshStandardMaterial({ color: 0x3d8a38, roughness: 0.85 }));
    shore.rotation.x = -Math.PI / 2; shore.position.set(ox, 1.5, oz); root.add(shore);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + hash(i, 2) * 0.2;
      const r = oasisR * (0.95 + hash(i, 4) * 0.22);
      const x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r;
      const palm = palmTree();
      palm.position.set(x, Math.max(1.4, heightAt(x, z)), z);
      palm.rotation.y = a;
      palm.scale.setScalar(1.3 + hash(i, 6) * 0.6);
      root.add(palm);
    }
    for (let i = 0; i < 40; i++) {
      const a = hash(i, 8) * Math.PI * 2, r = oasisR * (0.7 + hash(i, 9) * 0.28);
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.4 + hash(i, 10) * 1.6, 4), new THREE.MeshStandardMaterial({ color: 0x4a8a32 }));
      reed.position.set(ox + Math.cos(a) * r, 2.6, oz + Math.sin(a) * r);
      root.add(reed);
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      const rad = 780 + (i % 3) * 260;
      const x = center.x + Math.cos(a) * rad, z = center.z + Math.sin(a) * rad;
      if (isWater(x, z)) continue;
      const mesa = mesaMesh(70 + (i % 3) * 28, 55 + (i % 4) * 22);
      mesa.position.set(x, heightAt(x, z), z);
      root.add(mesa);
    }
    // fortified desert airbase
    const bx = center.x - 520, bz = center.z + 380, bh = heightAt(bx, bz);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(180, 1.2, 90), new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 0.8 }));
    pad.position.set(bx, bh + 0.6, bz); root.add(pad);
    const hang = new THREE.Mesh(new THREE.BoxGeometry(48, 16, 28), new THREE.MeshStandardMaterial({ color: 0x6a5a40, roughness: 0.7 }));
    hang.position.set(bx - 30, bh + 8, bz); root.add(hang);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(8, 22, 8), new THREE.MeshStandardMaterial({ color: 0x5a5040 }));
    tower.position.set(bx + 50, bh + 11, bz + 20); root.add(tower);

    for (let i = 0; i < 5; i++) {
      const c = camelMesh();
      const a = (i / 5) * Math.PI * 2;
      c.position.set(ox + Math.cos(a) * (oasisR + 18), 1.5, oz + Math.sin(a) * (oasisR + 18));
      root.add(c);
      animals.push({ obj: c, kind: "camel", a, r: oasisR + 16 + i * 4, spd: 0.08 + i * 0.01, ox, oz });
    }
    for (let i = 0; i < 6; i++) {
      const gz = gazelleMesh();
      const a = (i / 6) * Math.PI * 2 + 0.5;
      gz.position.set(ox + Math.cos(a) * (oasisR + 55), 1.5, oz + Math.sin(a) * (oasisR + 55));
      root.add(gz);
      animals.push({ obj: gz, kind: "gazelle", a, r: oasisR + 48 + i * 6, spd: 0.16 + i * 0.02, ox, oz });
    }
    for (let i = 0; i < 8; i++) {
      const b = birdMesh();
      root.add(b);
      animals.push({ obj: b, kind: "bird", a: i, r: 90 + i * 18, spd: 0.35 + i * 0.04, ox, oz, y: 38 + i * 4 });
    }
  }

  function build(terrain, id) {
    clear();
    biomeId = id || "";
    if (!terrain) return;
    if (id === "city") addCity(terrain);
    else if (id === "oasis" || id === "desert") addDesert(terrain);
  }

  function update(dt, elapsed) {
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
  }

  return { root, build, update, clear, oasis: () => oasis, biome: () => biomeId };
}
