// Build 87: compact holographic military supply beacons with hex/diamond reticles.
import * as THREE from "three";

const COL = {
  health: 0xff2a2a,
  fuel: 0x1dff78,
  flares: 0xff8a18,
  shield: 0x2eb6ff,
  life: 0xf4f8fc,
  cash: 0xffd24a,
  missile: 0xb44cff,
  bomb: 0x4a5058,
  moab: 0xff8a18,
  overdrive: 0x3ce8ff,
  stealth: 0x2a2468,
  wingman: 0x7dffc8,
  rapid: 0xd41838,
  emp: 0x1ad4c8,
};

const geo = {};
function shared(name, build) { return geo[name] || (geo[name] = build()); }

function glassMat(col, opacity) {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.FrontSide,
    toneMapped: true,
    uniforms: {
      uColor: { value: new THREE.Color(col) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec3 vN; varying vec3 vWP;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWP = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying vec3 vN; varying vec3 vWP;
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vWP);
        float ndv = max(dot(N, V), 0.0);
        float fres = pow(1.0 - ndv, 2.6);
        vec3 H = normalize(V + normalize(vec3(-0.42, 0.78, 0.38)));
        float spec = pow(max(dot(N, H), 0.0), 72.0);
        vec3 tint = uColor * (0.22 + 0.38 * ndv);
        float rim = smoothstep(0.12, 0.96, fres);
        vec3 col = mix(tint, uColor * 1.05 + vec3(0.18), rim * 0.78) + vec3(1.0) * spec * 0.95;
        float alpha = clamp(0.10 + uOpacity * 0.18 + rim * 0.42 + spec * 0.22, 0.10, 0.58);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
  m.userData.own = 1;
  m.userData.baseOp = opacity;
  return m;
}

function solid(color, extras = {}) {
  const m = new THREE.MeshStandardMaterial({
    color,
    metalness: extras.metalness ?? 0.35,
    roughness: extras.roughness ?? 0.28,
    emissive: extras.emissive ?? 0x000000,
    emissiveIntensity: extras.emissiveIntensity ?? 0,
    fog: false,
    transparent: extras.transparent ?? false,
    opacity: extras.opacity ?? 1,
  });
  m.userData.own = 1;
  m.userData.baseOp = extras.opacity ?? 1;
  return m;
}

function emblemHealth() {
  const g = new THREE.Group();
  const m = solid(0xffffff, { metalness: 0.15, roughness: 0.22, emissive: 0xffffff, emissiveIntensity: 0.35 });
  const v = new THREE.Mesh(shared("plusV", () => new THREE.BoxGeometry(4.2, 16.5, 3.2)), m);
  const h = new THREE.Mesh(shared("plusH", () => new THREE.BoxGeometry(16.5, 4.2, 3.2)), m);
  g.add(v, h);
  return g;
}

function emblemFuel() {
  const g = new THREE.Group();
  const m = solid(0xf0d24a, { metalness: 0.12, roughness: 0.18, emissive: 0xc8a020, emissiveIntensity: 0.28, transparent: true, opacity: 0.92 });
  const drop = new THREE.Mesh(shared("fuelDrop", () => new THREE.SphereGeometry(6.4, 14, 12)), m);
  drop.scale.set(0.85, 1.15, 0.7);
  drop.position.y = -1.4;
  const tip = new THREE.Mesh(shared("fuelTip", () => new THREE.ConeGeometry(5.2, 9.5, 12)), m);
  tip.position.y = 6.4;
  g.add(drop, tip);
  return g;
}

function emblemFlares() {
  const g = new THREE.Group();
  const m = solid(0xffe14a, { metalness: 0.2, roughness: 0.22, emissive: 0xffc020, emissiveIntensity: 0.55 });
  const core = new THREE.Mesh(shared("flareCore", () => new THREE.SphereGeometry(3.4, 10, 8)), m);
  g.add(core);
  for (let i = 0; i < 8; i++) {
    const ray = new THREE.Mesh(shared("flareRay", () => new THREE.ConeGeometry(1.5, 9.5, 6)), m);
    const a = (i / 8) * Math.PI * 2;
    ray.position.set(Math.cos(a) * 6.2, Math.sin(a) * 6.2, 0);
    ray.rotation.z = a - Math.PI / 2;
    g.add(ray);
  }
  return g;
}

function emblemShield() {
  const g = new THREE.Group();
  const body = solid(0x3aa8ff, { metalness: 0.25, roughness: 0.22, emissive: 0x1a68c8, emissiveIntensity: 0.35 });
  const rim = solid(0xffffff, { metalness: 0.4, roughness: 0.18, emissive: 0xd8f0ff, emissiveIntensity: 0.25 });
  const sh = new THREE.Shape();
  sh.moveTo(0, 9.5);
  sh.lineTo(8.2, 6.2);
  sh.lineTo(7.2, -1.4);
  sh.quadraticCurveTo(5.2, -8.4, 0, -11);
  sh.quadraticCurveTo(-5.2, -8.4, -7.2, -1.4);
  sh.lineTo(-8.2, 6.2);
  sh.closePath();
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: false }), body);
  mesh.position.z = -1.2;
  const outline = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: false }), rim);
  outline.scale.set(1.12, 1.12, 1);
  outline.position.z = -1.6;
  g.add(outline, mesh);
  return g;
}

function emblemLife() {
  const g = new THREE.Group();
  const m = solid(0xd8dee6, { metalness: 0.92, roughness: 0.18, emissive: 0x8899aa, emissiveIntensity: 0.18 });
  const fus = new THREE.Mesh(shared("lifeFus3", () => new THREE.CapsuleGeometry(2.1, 12, 4, 8)), m);
  fus.rotation.z = Math.PI / 2;
  const wing = new THREE.Mesh(shared("lifeWing3", () => new THREE.BoxGeometry(18, 0.7, 4.4)), m);
  const tail = new THREE.Mesh(shared("lifeTail3", () => new THREE.BoxGeometry(6.2, 0.55, 2.4)), m);
  tail.position.set(-6.4, 0.2, 0);
  const fin = new THREE.Mesh(shared("lifeFin3", () => new THREE.BoxGeometry(0.55, 4.2, 2.2)), m);
  fin.position.set(-6.2, 2.1, 0);
  g.add(fus, wing, tail, fin);
  g.rotation.y = 0.35;
  return g;
}

function emblemCash() {
  const g = new THREE.Group();
  const m = solid(0xff8a18, { metalness: 0.35, roughness: 0.22, emissive: 0xff6a00, emissiveIntensity: 0.4 });
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  x.clearRect(0, 0, 128, 128);
  x.fillStyle = "#ff8a18";
  x.font = "900 108px Arial, sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("$", 64, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  sp.scale.set(18, 18, 1);
  sp.material.userData.own = 1;
  sp.material.userData.baseOp = 1;
  g.add(sp);
  const disc = new THREE.Mesh(shared("cashDisc", () => new THREE.CylinderGeometry(8.4, 8.4, 1.6, 18)), m);
  disc.rotation.x = Math.PI / 2;
  disc.position.z = -1.4;
  g.add(disc);
  return g;
}

function emblemMissile() {
  const g = new THREE.Group();
  const body = solid(0xe8eef6, { metalness: 0.72, roughness: 0.16, emissive: 0xb8c8dc, emissiveIntensity: 0.22 });
  const nose = solid(0xf4f8fc, { metalness: 0.8, roughness: 0.12, emissive: 0xd8e4f0, emissiveIntensity: 0.18 });
  const tube = new THREE.Mesh(shared("mslTube", () => new THREE.CylinderGeometry(2.1, 2.3, 14, 10)), body);
  tube.rotation.z = Math.PI / 2;
  const tip = new THREE.Mesh(shared("mslTip", () => new THREE.ConeGeometry(2.1, 5.2, 10)), nose);
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = 9.4;
  const fin = new THREE.Mesh(shared("mslFin", () => new THREE.BoxGeometry(3.4, 0.4, 5.2)), body);
  fin.position.x = -6.2;
  g.add(tube, tip, fin);
  return g;
}

function emblemOverdrive() {
  const g = new THREE.Group();
  const m = solid(0xf4ffff, { metalness: 0.2, roughness: 0.18, emissive: 0x7af0ff, emissiveIntensity: 0.7 });
  const bolt = new THREE.Mesh(shared("odBolt", () => new THREE.ConeGeometry(3.2, 16, 3)), m);
  bolt.rotation.z = 0.35;
  const bolt2 = new THREE.Mesh(shared("odBolt2", () => new THREE.ConeGeometry(2.4, 12, 3)), m);
  bolt2.rotation.z = Math.PI + 0.35;
  bolt2.position.y = -1.2;
  g.add(bolt, bolt2);
  return g;
}

function emblemStealth() {
  const g = new THREE.Group();
  const ring = solid(0x8aa0ff, { metalness: 0.35, roughness: 0.22, emissive: 0x4050c8, emissiveIntensity: 0.4 });
  const slash = solid(0xf0f4ff, { metalness: 0.2, roughness: 0.2, emissive: 0xc8d4ff, emissiveIntensity: 0.45 });
  const dish = new THREE.Mesh(shared("stDish", () => new THREE.TorusGeometry(7.2, 0.7, 8, 20)), ring);
  const bar = new THREE.Mesh(shared("stSlash", () => new THREE.BoxGeometry(18, 1.5, 1.2)), slash);
  bar.rotation.z = -0.7;
  g.add(dish, bar);
  return g;
}

function emblemWingman() {
  const g = new THREE.Group();
  const m = solid(0xd8ffe8, { metalness: 0.7, roughness: 0.2, emissive: 0x3dff9a, emissiveIntensity: 0.22 });
  const jet = (x) => {
    const j = new THREE.Group();
    const fus = new THREE.Mesh(shared("wmFus", () => new THREE.CapsuleGeometry(1.3, 8, 3, 8)), m);
    fus.rotation.z = Math.PI / 2;
    const wing = new THREE.Mesh(shared("wmWing", () => new THREE.BoxGeometry(11, 0.45, 2.6)), m);
    j.add(fus, wing);
    j.position.x = x;
    return j;
  };
  g.add(jet(-4.2), jet(4.2));
  return g;
}

function emblemRapid() {
  const g = new THREE.Group();
  const m = solid(0xffe08a, { metalness: 0.55, roughness: 0.18, emissive: 0xffb020, emissiveIntensity: 0.4 });
  for (let i = -1; i <= 1; i++) {
    const b = new THREE.Mesh(shared("rfBullet", () => new THREE.CapsuleGeometry(1.15, 8.5, 3, 8)), m);
    b.rotation.z = Math.PI / 2;
    b.position.set(0, i * 4.2, 0);
    g.add(b);
  }
  return g;
}

function emblemEmp() {
  const g = new THREE.Group();
  const m = solid(0xd8fffa, { metalness: 0.25, roughness: 0.18, emissive: 0x3dfff0, emissiveIntensity: 0.55 });
  for (const r of [3.2, 6.2, 9.2]) {
    const ring = new THREE.Mesh(shared("empR" + r, () => new THREE.TorusGeometry(r, 0.45, 8, 22)), m);
    g.add(ring);
  }
  return g;
}

function emblemBomb() {
  const g = new THREE.Group();
  const m = solid(0x121418, { metalness: 0.55, roughness: 0.28, emissive: 0x08090c, emissiveIntensity: 0.08 });
  const body = new THREE.Mesh(shared("bombBody", () => new THREE.SphereGeometry(6.2, 14, 12)), m);
  body.scale.set(0.85, 1.25, 0.85);
  const cap = new THREE.Mesh(shared("bombCap", () => new THREE.CylinderGeometry(1.6, 2.1, 3.2, 8)), m);
  cap.position.y = 8.2;
  const fin = new THREE.Mesh(shared("bombFin", () => new THREE.BoxGeometry(7.4, 0.45, 2.2)), m);
  fin.position.y = 9.4;
  g.add(body, cap, fin);
  return g;
}

function emblemMoab() {
  const g = new THREE.Group();
  const m = solid(0xffffff, { metalness: 0.2, roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.45 });
  const core = new THREE.Mesh(shared("nukeCore", () => new THREE.SphereGeometry(2.6, 12, 10)), m);
  g.add(core);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(shared("nukeBlade", () => new THREE.CylinderGeometry(7.6, 7.6, 1.5, 18, 1, false, 0, Math.PI * 0.72)), m);
    blade.rotation.z = (i / 3) * Math.PI * 2;
    blade.rotation.x = Math.PI / 2;
    g.add(blade);
  }
  return g;
}

function makeEmblem(kind) {
  if (kind === "health") return emblemHealth();
  if (kind === "fuel") return emblemFuel();
  if (kind === "flares") return emblemFlares();
  if (kind === "shield") return emblemShield();
  if (kind === "life") return emblemLife();
  if (kind === "cash") return emblemCash();
  if (kind === "missile") return emblemMissile();
  if (kind === "bomb" || kind === "bombs") return emblemBomb();
  if (kind === "moab") return emblemMoab();
  if (kind === "overdrive") return emblemOverdrive();
  if (kind === "stealth") return emblemStealth();
  if (kind === "wingman") return emblemWingman();
  if (kind === "rapid") return emblemRapid();
  if (kind === "emp") return emblemEmp();
  return emblemHealth();
}

function markSprite(kind, col) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.clearRect(0, 0, 256, 256);
  x.translate(128, 128);
  x.lineJoin = "round";
  x.lineCap = "round";
  if (kind === "health") {
    x.fillStyle = "#ffffff";
    x.fillRect(-16, -70, 32, 140);
    x.fillRect(-70, -16, 140, 32);
  } else if (kind === "fuel") {
    x.fillStyle = "#f0d24a";
    x.beginPath();
    x.moveTo(0, -78);
    x.bezierCurveTo(48, -20, 50, 28, 0, 78);
    x.bezierCurveTo(-50, 28, -48, -20, 0, -78);
    x.fill();
  } else if (kind === "flares") {
    x.fillStyle = "#ffe14a";
    x.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 28 : 78;
      x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    x.closePath();
    x.fill();
  } else if (kind === "shield") {
    x.fillStyle = "#ffffff";
    x.beginPath();
    x.moveTo(0, -78);
    x.lineTo(62, -50);
    x.lineTo(52, 16);
    x.quadraticCurveTo(36, 68, 0, 86);
    x.quadraticCurveTo(-36, 68, -52, 16);
    x.lineTo(-62, -50);
    x.closePath();
    x.fill();
    x.fillStyle = "#2eb6ff";
    x.beginPath();
    x.moveTo(0, -62);
    x.lineTo(46, -40);
    x.lineTo(38, 12);
    x.quadraticCurveTo(26, 52, 0, 68);
    x.quadraticCurveTo(-26, 52, -38, 12);
    x.lineTo(-46, -40);
    x.closePath();
    x.fill();
  } else if (kind === "life") {
    x.fillStyle = "#e8eef4";
    x.beginPath();
    x.moveTo(0, -62);
    x.lineTo(16, -14);
    x.lineTo(74, 8);
    x.lineTo(16, 16);
    x.lineTo(8, 58);
    x.lineTo(0, 44);
    x.lineTo(-8, 58);
    x.lineTo(-16, 16);
    x.lineTo(-74, 8);
    x.lineTo(-16, -14);
    x.closePath();
    x.fill();
  } else if (kind === "cash") {
    x.fillStyle = "#ff8a18";
    x.font = "900 150px Arial, sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("$", 0, 10);
  } else if (kind === "missile") {
    x.fillStyle = "#e8eef6";
    x.beginPath();
    x.moveTo(0, -90);
    x.lineTo(28, -28);
    x.lineTo(16, -28);
    x.lineTo(16, 42);
    x.lineTo(42, 82);
    x.lineTo(0, 60);
    x.lineTo(-42, 82);
    x.lineTo(-16, 42);
    x.lineTo(-16, -28);
    x.lineTo(-28, -28);
    x.closePath();
    x.fill();
  } else if (kind === "bomb" || kind === "bombs") {
    x.fillStyle = "#121418";
    x.beginPath();
    x.ellipse(0, 14, 42, 54, 0, 0, Math.PI * 2);
    x.fill();
    x.fillRect(-8, -58, 16, 24);
    x.fillRect(-22, -68, 44, 12);
  } else if (kind === "moab") {
    x.fillStyle = "#ffffff";
    x.beginPath();
    x.arc(0, 4, 16, 0, Math.PI * 2);
    x.fill();
    for (let i = 0; i < 3; i++) {
      x.rotate((Math.PI * 2) / 3);
      x.beginPath();
      x.moveTo(-16, -16);
      x.arc(0, 4, 64, Math.PI * 1.18, Math.PI * 1.82);
      x.closePath();
      x.fill();
    }
  } else if (kind === "overdrive") {
    x.fillStyle = "#f4ffff";
    x.beginPath();
    x.moveTo(8, -78);
    x.lineTo(-28, 4);
    x.lineTo(2, 4);
    x.lineTo(-10, 78);
    x.lineTo(30, -6);
    x.lineTo(0, -6);
    x.closePath();
    x.fill();
  } else if (kind === "stealth") {
    x.strokeStyle = "#c8d4ff";
    x.lineWidth = 10;
    x.beginPath();
    x.arc(0, 0, 52, 0.2, Math.PI * 1.7);
    x.stroke();
    x.beginPath();
    x.moveTo(-62, 48);
    x.lineTo(62, -48);
    x.stroke();
  } else if (kind === "wingman") {
    x.fillStyle = "#e8fff4";
    for (const ox of [-36, 36]) {
      x.beginPath();
      x.moveTo(ox, -28);
      x.lineTo(ox + 10, 4);
      x.lineTo(ox + 34, 10);
      x.lineTo(ox + 10, 16);
      x.lineTo(ox, 36);
      x.lineTo(ox - 10, 16);
      x.lineTo(ox - 34, 10);
      x.lineTo(ox - 10, 4);
      x.closePath();
      x.fill();
    }
  } else if (kind === "rapid") {
    x.fillStyle = "#ffe08a";
    for (const oy of [-36, 0, 36]) {
      x.beginPath();
      x.ellipse(0, oy, 54, 12, 0, 0, Math.PI * 2);
      x.fill();
    }
  } else if (kind === "emp") {
    x.strokeStyle = "#d8fffa";
    x.lineWidth = 8;
    for (const r of [22, 42, 64]) {
      x.beginPath();
      x.arc(0, 0, r, 0, Math.PI * 2);
      x.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
  mat.userData.own = 1;
  mat.userData.baseOp = 1;
  const sp = new THREE.Sprite(mat);
  sp.scale.set(22, 22, 1);
  sp.renderOrder = 4;
  sp.frustumCulled = false;
  return sp;
}

function beaconRingMat(col, opacity) {
  const m = new THREE.MeshBasicMaterial({
    color: col, transparent: true, opacity, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  m.userData.own = 1;
  m.userData.baseOp = opacity;
  return m;
}

function hexRing(radius, tube, col, opacity) {
  const mesh = new THREE.Mesh(shared("hex" + radius + tube, () => new THREE.TorusGeometry(radius, tube, 5, 6)), beaconRingMat(col, opacity));
  mesh.rotation.x = Math.PI / 2;
  mesh.frustumCulled = false;
  return mesh;
}

/** Compact holographic supply beacon. `opt.color` overrides the type colour. */
export function createGiftObject(kind, opt = {}) {
  const k = kind === "bombs" ? "bomb" : kind;
  const warm = k === "fuel" || k === "cash" || k === "flares" || k === "moab" || k === "rapid";
  const col = opt.color != null ? opt.color : (warm ? 0xffc24a : 0x3ce8ff);
  const g = new THREE.Group();
  g.frustumCulled = false;
  const shell = hexRing(5.4, 0.22, col, 0.92);
  g.add(shell);
  const rim = hexRing(4.15, 0.09, warm ? 0xffe2a0 : 0xb8f6ff, 0.55);
  rim.rotation.z = Math.PI / 6;
  g.add(rim);
  const diamond = new THREE.Mesh(shared("giftDia", () => new THREE.TorusGeometry(3.15, 0.08, 4, 4)), beaconRingMat(col, 0.62));
  diamond.rotation.x = Math.PI / 2;
  diamond.rotation.z = Math.PI / 4;
  diamond.frustumCulled = false;
  g.add(diamond);
  const discMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.10, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  discMat.userData.own = 1;
  discMat.userData.baseOp = 0.10;
  const disc = new THREE.Mesh(shared("giftDisc", () => new THREE.CircleGeometry(3.6, 6)), discMat);
  disc.rotation.x = -Math.PI / 2;
  g.add(disc);
  const emblem = makeEmblem(k);
  emblem.scale.setScalar(0.28);
  g.add(emblem);
  const mark = markSprite(k, col);
  mark.visible = false;
  mark.scale.set(7.2, 7.2, 1);
  g.add(mark);
  if (k === "life") {
    const halo = hexRing(6.3, 0.08, 0xf7fbff, 0.34);
    g.add(halo);
    g.userData.halo = halo;
  }
  g.userData.shell = shell;
  g.userData.emblem = emblem;
  g.userData.mark = mark;
  g.userData.col = col;
  g.traverse((o) => { o.frustumCulled = false; });
  g.scale.setScalar(2.55);
  return g;
}

export function faceGiftCamera(mesh, camera) {
  if (!mesh || !camera) return;
  const e = mesh.userData.emblem;
  if (e) e.lookAt(camera.position);
}

export const GIFT_PREVIEW = ["health", "fuel", "flares", "shield", "life", "cash", "missile", "bomb", "moab", "overdrive", "stealth", "wingman", "rapid", "emp"];
export const GIFT_LOOK_COL = COL;
