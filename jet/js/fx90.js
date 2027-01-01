// Build 96: multi-stage fiery explosions + Prandtl-Glauert vapor cone, oasis sun shimmer.
import * as THREE from "three";

const BOOMS = 8;
const MACH_OPACITY_MAX = 0.28;

function canvasTex(draw, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}

function fireballTex() {
  return canvasTex((g, s) => {
    const cx = s * 0.5, cy = s * 0.5;
    const grd = g.createRadialGradient(cx, cy, s * 0.02, cx, cy, s * 0.49);
    grd.addColorStop(0.00, "rgba(255,252,230,1)");
    grd.addColorStop(0.10, "rgba(255,236,170,0.96)");
    grd.addColorStop(0.22, "rgba(255,176,64,0.90)");
    grd.addColorStop(0.40, "rgba(255,92,28,0.78)");
    grd.addColorStop(0.58, "rgba(214,92,36,0.42)");
    grd.addColorStop(0.74, "rgba(168,112,72,0.16)");
    grd.addColorStop(0.88, "rgba(186,164,140,0.05)");
    grd.addColorStop(1.00, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * s * 0.28;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      const rad = 6 + Math.random() * 18;
      const puff = g.createRadialGradient(x, y, 0, x, y, rad);
      puff.addColorStop(0, `rgba(255,${140 + Math.random() * 80 | 0},40,${0.10 + Math.random() * 0.16})`);
      puff.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = puff;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
  });
}

function coreTex() {
  return canvasTex((g, s) => {
    const cx = s * 0.5, cy = s * 0.5;
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, s * 0.48);
    grd.addColorStop(0.00, "rgba(255,255,245,1)");
    grd.addColorStop(0.18, "rgba(255,236,180,0.92)");
    grd.addColorStop(0.42, "rgba(255,176,70,0.55)");
    grd.addColorStop(0.70, "rgba(255,90,24,0.16)");
    grd.addColorStop(1.00, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  }, 128);
}

function smokeTex() {
  return canvasTex((g, s) => {
    const cx = s * 0.5, cy = s * 0.5;
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + Math.random() * 0.4;
      const r = s * (0.08 + Math.random() * 0.22);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.86;
      const rad = s * (0.16 + Math.random() * 0.16);
      const puff = g.createRadialGradient(x, y, rad * 0.08, x, y, rad);
      const tone = 186 + Math.random() * 36;
      puff.addColorStop(0, `rgba(${tone + 12},${tone + 6},${tone - 4},${0.42 + Math.random() * 0.16})`);
      puff.addColorStop(0.55, `rgba(${tone},${tone - 2},${tone - 8},${0.20})`);
      puff.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = puff;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
    const rim = g.createRadialGradient(cx, cy, s * 0.18, cx, cy, s * 0.49);
    rim.addColorStop(0, "rgba(0,0,0,0)");
    rim.addColorStop(0.72, "rgba(120,108,96,0.08)");
    rim.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rim;
    g.fillRect(0, 0, s, s);
  });
}

function sparkTex() {
  return canvasTex((g, s) => {
    const cx = s * 0.5, cy = s * 0.5;
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, s * 0.48);
    grd.addColorStop(0.00, "rgba(255,248,210,1)");
    grd.addColorStop(0.22, "rgba(255,186,70,0.85)");
    grd.addColorStop(0.55, "rgba(255,110,28,0.28)");
    grd.addColorStop(1.00, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  }, 64);
}

function vaporConeTex() {
  return canvasTex((g, s) => {
    const img = g.createImageData(s, s);
    for (let y = 0; y < s; y++) {
      const v = y / (s - 1);
      const along = Math.sin(Math.min(1, Math.max(0, (v - 0.04) / 0.92)) * Math.PI);
      for (let x = 0; x < s; x++) {
        const u = x / (s - 1);
        const rim = Math.abs(u - 0.5) * 2;
        const feather = Math.pow(1 - rim, 1.35);
        const mist = 0.78 + 0.22 * Math.sin(u * 18 + v * 11);
        const a = Math.max(0, along * feather * mist);
        const i = (y * s + x) * 4;
        img.data[i] = 198; img.data[i + 1] = 224; img.data[i + 2] = 245; img.data[i + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
  }, 128);
}

function vaporDiskTex() {
  return canvasTex((g, s) => {
    const cx = s * 0.5, cy = s * 0.5;
    const grd = g.createRadialGradient(cx, cy, s * 0.16, cx, cy, s * 0.49);
    grd.addColorStop(0.00, "rgba(210,230,250,0)");
    grd.addColorStop(0.28, "rgba(214,232,250,0.55)");
    grd.addColorStop(0.52, "rgba(230,240,255,0.85)");
    grd.addColorStop(0.74, "rgba(200,220,240,0.28)");
    grd.addColorStop(1.00, "rgba(180,210,235,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  }, 128);
}

function spriteMat(map, blending, opacity = 1) {
  return new THREE.SpriteMaterial({
    map, transparent: true, opacity, depthWrite: false, fog: false,
    blending, toneMapped: false,
  });
}

function makeSprite(map, blending) {
  const s = new THREE.Sprite(spriteMat(map, blending, 0));
  s.frustumCulled = false;
  return s;
}

function vaporMat(map) {
  return new THREE.MeshBasicMaterial({
    map, color: 0xd7ecff, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
  });
}

export function createCinemaFx(scene) {
  const fireMap = fireballTex();
  const coreMap = coreTex();
  const smokeMap = smokeTex();
  const sparkMap = sparkTex();
  const vaporMap = vaporConeTex();
  const diskMap = vaporDiskTex();

  const pool = [];
  for (let i = 0; i < BOOMS; i++) {
    const g = new THREE.Group();
    g.visible = false;
    g.frustumCulled = false;
    const flash = makeSprite(coreMap, THREE.AdditiveBlending);
    flash.name = "flash";
    g.add(flash);
    const core = makeSprite(coreMap, THREE.AdditiveBlending);
    core.name = "core";
    g.add(core);
    const fire = makeSprite(fireMap, THREE.AdditiveBlending);
    fire.name = "fire";
    g.add(fire);
    const fire2 = makeSprite(fireMap, THREE.AdditiveBlending);
    fire2.name = "fire2";
    g.add(fire2);
    const puffs = [];
    for (let k = 0; k < 7; k++) {
      const puff = makeSprite(fireMap, THREE.AdditiveBlending);
      puff.name = "puff" + k;
      g.add(puff);
      puffs.push(puff);
    }
    const sparks = [];
    for (let k = 0; k < 14; k++) {
      const sp = makeSprite(sparkMap, THREE.AdditiveBlending);
      g.add(sp);
      sparks.push({ m: sp, v: new THREE.Vector3(), spin: Math.random() * 8 });
    }
    const smokes = [];
    for (let k = 0; k < 18; k++) {
      const sm = makeSprite(smokeMap, THREE.NormalBlending);
      g.add(sm);
      smokes.push(sm);
    }
    pool.push({ g, flash, core, fire, fire2, puffs, sparks, smokes, t: 0, life: 2.4, size: 18, active: false, hold: false });
  }

  const mach = new THREE.Group();
  mach.name = "machCone90";
  const coneMat = vaporMat(vaporMap);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(6.4, 13.8, 28, 1, true), coneMat);
  cone.rotation.x = Math.PI / 2;
  cone.position.z = 3.6;
  cone.name = "machCone";
  mach.add(cone);
  const mistMat = vaporMat(vaporMap);
  const mist = new THREE.Mesh(new THREE.ConeGeometry(5.1, 9.6, 22, 1, true), mistMat);
  mist.rotation.x = Math.PI / 2;
  mist.position.z = 2.2;
  mist.name = "machMist";
  mach.add(mist);
  const diskMat = vaporMat(diskMap);
  const disk = new THREE.Mesh(new THREE.CircleGeometry(6.6, 36), diskMat);
  disk.name = "machDisk";
  mach.add(disk);
  scene.add(mach);
  let machK = 0, machWhoosh = false;

  function spawnBoom(p, size = 18, big = 1, hold = false) {
    const b = pool.find((x) => !x.active) || pool[0];
    b.active = true; b.hold = !!hold; b.t = hold ? 0.38 : 0; b.life = 6.6 + big * 1.1; b.size = size * (1.05 + big * 0.22);
    b.g.visible = true; b.g.position.copy(p);
    if (b.g.parent !== scene) scene.add(b.g);
    for (const s of b.sparks) {
      s.v.set((Math.random() - 0.5) * size * 2.4, size * (0.4 + Math.random() * 1.2), (Math.random() - 0.5) * size * 2.4);
      s.m.position.set(0, 0, 0);
      s.m.visible = false;
    }
    for (let i = 0; i < b.puffs.length; i++) {
      const a = (i / b.puffs.length) * Math.PI * 2;
      b.puffs[i].position.set(Math.cos(a) * size * 0.18, size * 0.08, Math.sin(a) * size * 0.18);
      b.puffs[i].userData.dir = new THREE.Vector3(Math.cos(a), 0.35 + Math.random() * 0.4, Math.sin(a));
    }
    return b;
  }

  function tickBooms(dt, camera) {
    for (const b of pool) {
      if (!b.active) continue;
      if (!b.hold) b.t += dt;
      const k = Math.min(1, b.t / b.life);
      const s = b.size;
      const flashK = Math.max(0, 1 - b.t / 0.16);
      const second = Math.max(0, 1 - Math.abs(b.t - 0.22) / 0.12);
      b.flash.scale.setScalar(s * (0.52 + (1 - flashK) * 0.38 + second * 0.22));
      b.flash.material.opacity = Math.min(0.42, 0.36 * flashK + 0.10 * second);
      b.flash.visible = flashK > 0.02 || second > 0.04;
      const coreK = Math.max(0, 1 - k * 1.22);
      b.core.scale.setScalar(s * (0.42 + k * 0.38));
      b.core.material.opacity = 0.48 * Math.max(coreK, b.hold ? 0.22 : 0);
      b.core.material.color.setHex(k < 0.18 ? 0xffe8c0 : k < 0.42 ? 0xffb060 : 0xff6a28);
      const fireK = Math.max(0, 1 - k * 1.02);
      b.fire.scale.setScalar(s * (0.92 + k * 0.70));
      b.fire.material.opacity = 0.82 * Math.max(fireK, b.hold ? 0.20 : 0);
      b.fire2.scale.setScalar(s * (0.50 + k * 0.86));
      b.fire2.material.opacity = 0.40 * Math.max(fireK * 0.9, b.hold ? 0.18 : 0);
      b.fire2.material.rotation = b.t * 0.35;
      b.fire.material.rotation = -b.t * 0.22;
      for (let i = 0; i < b.puffs.length; i++) {
        const puff = b.puffs[i], dir = puff.userData.dir || new THREE.Vector3(0, 1, 0);
        const pk = Math.min(1, b.t / 0.9);
        puff.position.addScaledVector(dir, dt * s * 0.55);
        puff.position.y += dt * s * 0.18;
        puff.scale.setScalar(s * (0.42 + pk * 0.78));
        puff.material.opacity = 0.40 * Math.max(0, 1 - k * 1.05, b.hold ? 0.22 : 0);
        puff.material.color.setHex(pk < 0.35 ? 0xffc070 : pk < 0.7 ? 0xff8a38 : 0xc4a078);
      }
      for (const sp of b.sparks) {
        sp.v.y -= 28 * dt;
        sp.m.position.addScaledVector(sp.v, dt);
        sp.m.scale.setScalar(0.18);
        sp.m.material.opacity = 0;
        sp.m.visible = false;
      }
      for (let i = 0; i < b.smokes.length; i++) {
        const sm = b.smokes[i];
        const delay = 0.02 + (i % 9) * 0.038;
        const sk = Math.min(1, Math.max(0, (b.t - delay) / 3.15));
        const ease = sk * sk * (3 - 2 * sk);
        const fade = Math.max(0, 1 - Math.max(0, b.t - 4.1) / 4.6);
        const ang = i * 2.399 + b.t * (0.08 + (i % 5) * 0.012);
        const column = i < 13;
        const billow = 1 + 0.08 * Math.sin(b.t * 1.7 + i);
        const spread = s * (column ? 0.08 + ease * (0.18 + (i % 4) * 0.045) : 0.16 + ease * (0.38 + (i % 3) * 0.07));
        const rise = s * (column ? 0.06 + ease * (1.42 + i * 0.22) : 0.16 + ease * (1.10 + (i % 3) * 0.22));
        sm.position.set(Math.cos(ang) * spread, rise, Math.sin(ang) * spread * 0.82);
        sm.scale.setScalar(s * (column ? 0.38 + ease * 0.82 : 0.34 + ease * (0.68 + (i % 3) * 0.08)) * billow);
        sm.material.opacity = (column ? 0.42 : 0.30) * Math.min(1, ease * 1.35) * fade;
        sm.material.color.setHex(ease < 0.16 ? 0xf0e2cc : ease < 0.42 ? 0xd2bea4 : ease < 0.72 ? 0xb09a82 : 0x8a7a6a);
        sm.material.rotation = b.t * (0.05 + i * 0.012) + i;
      }
      if (!b.hold && k >= 1) { b.active = false; b.g.visible = false; if (b.g.parent) b.g.parent.remove(b.g); }
    }
  }

  function attachMach(plane) {
    if (!plane) { if (mach.parent !== scene) scene.add(mach); mach.visible = false; return; }
    if (mach.parent !== plane) plane.add(mach);
  }

  function tickMach(dt, { plane, player, throttle = 0, boost = 0, craft = "jet", crashing = false, audio } = {}) {
    const liveCraft = craft === "jet" || craft === "spacecraft";
    const live = !!(plane && player && !crashing && liveCraft && plane.visible);
    attachMach(live ? plane : null);
    const want = live && (throttle > 0.9 || boost);
    machK += ((want ? 1 : 0) - machK) * (1 - Math.exp(-dt * (want ? 9 : 4)));
    mach.visible = machK > 0.04;
    const t = performance.now() * 0.001;
    const pulse = 0.90 + 0.10 * Math.sin((player ? player.speed : 0) * 0.04 + t * 8);
    const k = Math.min(1, machK * pulse);
    coneMat.opacity = (craft === "roadster" ? 0.10 : MACH_OPACITY_MAX) * k;
    mistMat.opacity = (craft === "roadster" ? 0.06 : MACH_OPACITY_MAX * 0.72) * k;
    diskMat.opacity = craft === "roadster" ? 0 : MACH_OPACITY_MAX * 0.64 * k;
    cone.scale.setScalar(0.94 + machK * 0.12 + (boost ? 0.06 : 0));
    mist.scale.setScalar(1 + 0.04 * Math.sin(t * 6));
    disk.visible = craft !== "roadster";
    disk.scale.setScalar(0.96 + machK * 0.10);
    if (want && !machWhoosh) {
      machWhoosh = true;
      try { audio?.sonicBoom?.(); audio?.whoosh?.(); } catch { /* ignore */ }
    }
    if (!want) machWhoosh = false;
    return { on: machK > 0.2, k: machK, opacity: MACH_OPACITY_MAX * k };
  }

  function clear() {
    for (const b of pool) { b.active = false; b.hold = false; b.g.visible = false; if (b.g.parent) b.g.parent.remove(b.g); }
    mach.visible = false; machK = 0;
    coneMat.opacity = 0;
    mistMat.opacity = 0;
    diskMat.opacity = 0;
  }

  function liveBooms() { return pool.filter((b) => b.active).length; }

  return { spawnBoom, tickBooms, tickMach, attachMach, clear, liveBooms, mach, MACH_OPACITY_MAX };
}

export function makeOasisLakeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: new THREE.Vector3(0.42, 0.78, 0.28).normalize() },
      uCam: { value: new THREE.Vector3() },
    },
    vertexShader: `
      varying vec3 vWP; varying vec3 vN;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uSun, uCam;
      varying vec3 vWP; varying vec3 vN;
      void main(){
        vec3 V = normalize(uCam - vWP);
        vec3 N = normalize(vN);
        float ripple = sin(vWP.x * 0.085 + uTime * 1.6) * 0.5 + sin(vWP.z * 0.11 - uTime * 1.3) * 0.5;
        float shimmer = sin(vWP.x * 0.21 - uTime * 2.1) * 0.5 + sin(vWP.z * 0.19 + uTime * 1.7) * 0.5;
        N = normalize(N + vec3(ripple * 0.09 + shimmer * 0.03, 0.0, ripple * 0.07));
        vec3 H = normalize(uSun + V);
        float spec = pow(max(dot(N, H), 0.0), 180.0);
        float spark = pow(max(dot(N, H), 0.0), 640.0);
        float path = pow(max(dot(reflect(-uSun, N), V), 0.0), 22.0);
        vec3 deep = vec3(0.02, 0.46, 0.52);
        vec3 shallow = vec3(0.12, 0.86, 0.82);
        vec3 col = mix(deep, shallow, 0.54 + 0.22 * ripple + 0.08 * shimmer);
        col += vec3(1.0, 0.94, 0.74) * (spec * 2.8 + spark * 5.4 + path * 2.1);
        gl_FragColor = vec4(col, 0.95);
      }`,
  });
}

export function tickOasisLake(mesh, camera, elapsed) {
  if (!mesh?.material?.uniforms) return;
  mesh.material.uniforms.uTime.value = elapsed;
  if (camera) mesh.material.uniforms.uCam.value.copy(camera.position);
}
