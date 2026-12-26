// V 2.07: geofenced coastal city Xitropolin for Roadster Rocket.
import * as THREE from "three";

const CITY_R = 1680;
const SEA_R = 2680;
const BLOCK = 92;

function hash(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function windowTex(night) {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = night ? "#0b1018" : "#9eb4c6";
  g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 124; y += 8) {
    for (let x = 4; x < 60; x += 8) {
      const lit = hash(x, y) > (night ? 0.28 : 0.5);
      g.fillStyle = night ? (lit ? "#ffd27a" : "#10151c") : (lit ? "#e8f4fc" : "#6d8294");
      g.fillRect(x, y, 5, 5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function signTex(label, bg, fg) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 48;
  const g = c.getContext("2d");
  g.fillStyle = bg; g.fillRect(0, 0, 128, 48);
  g.fillStyle = fg; g.font = "700 18px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(label, 64, 26);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function carMesh(color, kind) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 3.6), new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.4 }));
  body.position.y = 0.48; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 1.6), new THREE.MeshStandardMaterial({ color: 0x1a2430, metalness: 0.2, roughness: 0.2, transparent: true, opacity: 0.7 }));
  cabin.position.set(0, 0.92, -0.15); g.add(cabin);
  if (kind === "emergency") {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.28), new THREE.MeshBasicMaterial({ color: 0xff2030 }));
    bar.position.set(0, 1.22, 0); g.add(bar);
  }
  if (kind === "weapon") {
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 1.4), new THREE.MeshStandardMaterial({ color: 0x2a2e32, metalness: 0.6, roughness: 0.35 }));
    gun.position.set(0, 1.05, 0.2); g.add(gun);
  }
  g.userData.radius = 3.2;
  return g;
}

function personMesh(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 3, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
  body.position.y = 0.7; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8c8a0 }));
  head.position.y = 1.18; g.add(head);
  return g;
}

function bikeMesh() {
  const g = personMesh(0x2a6ad4);
  const wheelM = new THREE.MeshStandardMaterial({ color: 0x1a1d22 });
  for (const z of [-0.42, 0.42]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 12), wheelM);
    w.rotation.y = Math.PI / 2; w.position.set(0.22, 0.22, z); g.add(w);
  }
  return g;
}

export function createXitropolin(scene) {
  const root = new THREE.Group();
  root.name = "xitropolin";
  scene.add(root);
  const buildings = [];
  const traffic = [];
  const vru = [];
  let built = false;
  let night = false;
  let origin = new THREE.Vector3();

  function clear() {
    while (root.children.length) {
      const o = root.children.pop();
      o.traverse?.((n) => { if (n.geometry) n.geometry.dispose?.(); });
    }
    buildings.length = 0; traffic.length = 0; vru.length = 0;
    built = false;
  }

  function addBuilding(x, z, w, h, d, mat, y0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y0 + h * 0.5, z);
    mesh.userData.cinemaBuilding = true;
    mesh.castShadow = false;
    root.add(mesh);
    buildings.push({ x, z, w, d, h, y0 });
    return mesh;
  }

  function build(terrain, isNight = false) {
    clear();
    night = !!isNight;
    origin.copy(terrain.center);
    const y0 = Math.max(1.4, terrain.heightAt(origin.x, origin.z));
    const tex = windowTex(night);
    const mats = [
      new THREE.MeshStandardMaterial({ map: tex, color: night ? 0x1a2230 : 0xd8e4ee, roughness: 0.42, metalness: 0.28, emissive: night ? 0xffc868 : 0x223040, emissiveIntensity: night ? 0.85 : 0.06 }),
      new THREE.MeshStandardMaterial({ map: tex, color: night ? 0x16120e : 0xe8dcc8, roughness: 0.55, metalness: 0.12, emissive: night ? 0xffd090 : 0x2a2418, emissiveIntensity: night ? 0.7 : 0.04 }),
      new THREE.MeshStandardMaterial({ color: night ? 0x1c2420 : 0xc8d0c4, roughness: 0.62, metalness: 0.08 }),
    ];
    const asphalt = new THREE.MeshStandardMaterial({ color: night ? 0x121418 : 0x3a3e44, roughness: 0.94 });
    const walk = new THREE.MeshStandardMaterial({ color: night ? 0x2a2c30 : 0xb8b2a6, roughness: 0.88 });
    const sand = new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.95 });
    const lampM = new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.5, roughness: 0.4 });
    const lampGlow = new THREE.MeshBasicMaterial({ color: night ? 0xffe2a0 : 0xfff4d0 });

    const ground = new THREE.Mesh(new THREE.CircleGeometry(CITY_R + 40, 48), asphalt);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(origin.x, y0 + 0.04, origin.z);
    root.add(ground);

    const shore = new THREE.Mesh(new THREE.RingGeometry(CITY_R - 30, CITY_R + 90, 48), sand);
    shore.rotation.x = -Math.PI / 2;
    shore.position.set(origin.x, y0 + 0.02, origin.z);
    root.add(shore);

    const shops = ["CAFE", "MART", "BANK", "HOTEL", "CLINIC", "AUTO", "PHARM", "DELI"];
    const span = 14;
    for (let ix = -span; ix <= span; ix++) {
      for (let iz = -span; iz <= span; iz++) {
        const x = origin.x + ix * BLOCK;
        const z = origin.z + iz * BLOCK;
        const r = Math.hypot(x - origin.x, z - origin.z);
        if (r > CITY_R - 70) continue;
        const roadX = new THREE.Mesh(new THREE.BoxGeometry(BLOCK, 0.08, 16), asphalt);
        roadX.position.set(x, y0 + 0.08, z + BLOCK * 0.5);
        root.add(roadX);
        const roadZ = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, BLOCK), asphalt);
        roadZ.position.set(x + BLOCK * 0.5, y0 + 0.08, z);
        root.add(roadZ);
        if (ix === 0 || iz === 0) {
          const cross = new THREE.Mesh(new THREE.BoxGeometry(18, 0.1, 18), asphalt);
          cross.position.set(x, y0 + 0.1, z);
          root.add(cross);
        }
        const lot = new THREE.Mesh(new THREE.BoxGeometry(BLOCK - 22, 0.12, BLOCK - 22), walk);
        lot.position.set(x, y0 + 0.1, z);
        root.add(lot);

        const downtown = Math.exp(-(ix * ix + iz * iz) / 48);
        const h = 14 + hash(ix, iz) * 28 + downtown * (70 + hash(iz, ix) * 90);
        const w = 22 + hash(ix + 2, iz) * 16;
        const d = 20 + hash(ix, iz + 3) * 14;
        const kind = hash(ix + 4, iz + 1);
        addBuilding(x, z, w, h, d, mats[kind > 0.66 ? 0 : kind > 0.33 ? 1 : 2], y0);

        if (hash(ix, iz + 8) > 0.62) {
          const shop = shops[Math.floor(hash(ix, iz) * shops.length)];
          const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.4), new THREE.MeshBasicMaterial({ map: signTex(shop, night ? "#1a1208" : "#f4efe4", night ? "#ffd27a" : "#2a2010") }));
          sign.position.set(x, y0 + 4.2, z + d * 0.52);
          root.add(sign);
        }
        if ((ix + iz) % 2 === 0) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 7.2, 6), lampM);
          pole.position.set(x + BLOCK * 0.42, y0 + 3.6, z + BLOCK * 0.42);
          root.add(pole);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), lampGlow);
          bulb.position.set(x + BLOCK * 0.42, y0 + 7.3, z + BLOCK * 0.42);
          root.add(bulb);
        }
        if (hash(ix + 9, iz) > 0.78) {
          const stop = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: signTex("STOP", "#b01018", "#fff") }));
          stop.position.set(x + 10, y0 + 2.6, z + 10);
          root.add(stop);
        }
      }
    }

    const colors = [0xd8dde4, 0x2a4a78, 0x8a2020, 0x2e6a3a, 0xc8a040, 0x3a3a40];
    for (let i = 0; i < 18; i++) {
      const friendly = i % 5 !== 0;
      const kind = !friendly ? "weapon" : i % 7 === 0 ? "emergency" : "civil";
      const mesh = carMesh(kind === "emergency" ? 0xf2f4f8 : kind === "weapon" ? 0x3a4030 : colors[i % colors.length], kind);
      const lane = ((i % 6) - 2.5) * BLOCK;
      mesh.position.set(origin.x + lane, y0 + 0.2, origin.z - CITY_R * 0.55 + (i % 5) * 40);
      mesh.rotation.y = (i % 2) * Math.PI;
      root.add(mesh);
      traffic.push({ obj: mesh, friendly, kind, lane, dir: i % 2 ? 1 : -1, spd: 10 + (i % 4) * 2, axis: i % 3 === 0 ? "x" : "z" });
    }
    for (let i = 0; i < 16; i++) {
      const bike = i % 3 === 0;
      const mesh = bike ? bikeMesh() : personMesh(i % 2 ? 0xc45a3a : 0x3a6aaa);
      const a = (i / 16) * Math.PI * 2;
      mesh.position.set(origin.x + Math.cos(a) * (180 + i * 18), y0 + 0.1, origin.z + Math.sin(a) * (160 + i * 14));
      root.add(mesh);
      vru.push({ obj: mesh, a, r: 180 + i * 16, spd: bike ? 0.35 : 0.18, bike });
    }
    built = true;
    return { buildings, origin, y0, cityR: CITY_R, seaR: SEA_R };
  }

  function update(dt, elapsed) {
    if (!built) return;
    for (const c of traffic) {
      if (c.axis === "z") {
        c.obj.position.z += c.dir * c.spd * dt;
        if (Math.abs(c.obj.position.z - origin.z) > CITY_R - 80) c.dir *= -1;
        c.obj.rotation.y = c.dir > 0 ? 0 : Math.PI;
      } else {
        c.obj.position.x += c.dir * c.spd * dt;
        if (Math.abs(c.obj.position.x - origin.x) > CITY_R - 80) c.dir *= -1;
        c.obj.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
    }
    for (const p of vru) {
      p.a += p.spd * dt;
      p.obj.position.x = origin.x + Math.cos(p.a) * p.r;
      p.obj.position.z = origin.z + Math.sin(p.a) * p.r;
      p.obj.rotation.y = p.a + Math.PI / 2;
      p.obj.position.y = (p.obj.position.y || 1.5) + Math.sin(elapsed * (p.bike ? 8 : 5)) * 0.01;
    }
  }

  function hitBuilding(x, y, z, pad = 8) {
    for (const b of buildings) {
      if (Math.abs(x - b.x) < b.w * 0.5 + pad && Math.abs(z - b.z) < b.d * 0.5 + pad && y < b.y0 + b.h + 4 && y > b.y0 - 2) return b;
    }
    return null;
  }

  function avoid(pos, vel, lookAhead = 70) {
    const fx = vel.x, fz = vel.z;
    const len = Math.hypot(fx, fz) || 1;
    const ax = pos.x + (fx / len) * lookAhead;
    const az = pos.z + (fz / len) * lookAhead;
    const hit = hitBuilding(ax, pos.y, az, 14) || hitBuilding(pos.x, pos.y, pos.z, 10);
    if (!hit) return null;
    const dx = pos.x - hit.x, dz = pos.z - hit.z;
    const side = Math.abs(dx) > Math.abs(dz) ? { x: Math.sign(dx) || 1, z: 0 } : { x: 0, z: Math.sign(dz) || 1 };
    return { hit, side, climb: pos.y < hit.y0 + hit.h + 18 };
  }

  function clampGeofence(pos) {
    const dx = pos.x - origin.x, dz = pos.z - origin.z;
    const r = Math.hypot(dx, dz);
    if (r <= SEA_R) return false;
    const k = SEA_R / r;
    pos.x = origin.x + dx * k;
    pos.z = origin.z + dz * k;
    return true;
  }

  function roadHeight(x, z, groundAt) {
    const y0 = Math.max(1.4, groundAt ? groundAt(origin.x, origin.z) : 2);
    const r = Math.hypot(x - origin.x, z - origin.z);
    if (r < CITY_R + 20) return y0 + 0.55;
    return (groundAt ? groundAt(x, z) : y0) + 0.4;
  }

  function trafficList() { return traffic; }
  function vruList() { return vru; }

  return {
    root, build, update, clear, hitBuilding, avoid, clampGeofence, roadHeight,
    trafficList, vruList, buildings: () => buildings, origin: () => origin,
    cityR: CITY_R, seaR: SEA_R, ready: () => built, night: () => night,
  };
}
