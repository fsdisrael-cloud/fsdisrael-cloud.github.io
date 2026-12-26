// V 2.07: October 2026 Tesla Roadster 2 Rocket.
// Angular wedge, Ano White, Apollo gold canopy, full-width taillight, active wing,
// feathered SpaceX cold-gas thrusters, side missile launchers with visible reload.
import * as THREE from "three";

const PI = Math.PI;

function pbr(o) {
  return new THREE.MeshPhysicalMaterial({
    envMapIntensity: 2.15, clearcoat: 1, clearcoatRoughness: 0.018, ...o,
  });
}

function plume(color, op) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: op, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
  });
}

function pearlTex() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#f4f6f8"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const a = 0.04 + Math.random() * 0.08;
    g.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(210,220,230,${a})`;
    g.fillRect(x, y, 1.2, 1.2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 4);
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}

function diamondMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uT: { value: 0 }, uK: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uT, uK;
      void main(){
        float z = vUv.y;
        float cells = 7.0;
        float cz = fract(z * cells);
        vec2 q = vec2((vUv.x - 0.5) * 2.6, (cz - 0.5) * 2.15);
        float d = abs(q.x) + abs(q.y);
        float cell = smoothstep(0.82, 0.18, d);
        float rad = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float fade = (1.0 - z) * smoothstep(0.0, 0.05, z);
        vec3 core = vec3(0.78, 0.96, 1.35);
        vec3 edge = vec3(0.16, 0.52, 1.22);
        vec3 col = mix(edge, core, cell);
        float shimmer = 0.88 + 0.12 * sin(uT * 32.0 + z * 22.0);
        gl_FragColor = vec4(col * shimmer * (1.05 + cell * 1.85), fade * rad * uK);
      }`,
  });
}

function loft(stations, segs = 32, n = 8.2) {
  const pos = [], idx = [];
  const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (const [z, hw, up, dn, yc] of stations) {
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * PI * 2, cx = Math.cos(a), sy = Math.sin(a);
      pos.push(hw * pw(cx, 2 / n), yc + (sy >= 0 ? up : dn) * pw(sy, 2 / n), z);
    }
  }
  for (let k = 0; k < stations.length - 1; k++) for (let i = 0; i < segs; i++) {
    const a = k * segs + i, b = k * segs + (i + 1) % segs, c = (k + 1) * segs + i, d = (k + 1) * segs + (i + 1) % segs;
    idx.push(a, b, c, b, d, c);
  }
  const cap = (k, flip) => {
    const ci = pos.length / 3; pos.push(0, stations[k][4], stations[k][0]);
    for (let i = 0; i < segs; i++) {
      const a = k * segs + i, b = k * segs + (i + 1) % segs;
      if (flip) idx.push(ci, a, b); else idx.push(ci, b, a);
    }
  };
  cap(0, false); cap(stations.length - 1, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function wedgeBody() {
  return loft([
    [-5.08, 0.04, 0.010, 0.010, 0.00],
    [-4.78, 0.84, 0.032, 0.030, 0.000],
    [-4.32, 1.28, 0.050, 0.042, 0.002],
    [-3.70, 1.54, 0.066, 0.052, 0.004],
    [-3.02, 1.70, 0.076, 0.058, 0.006],
    [-2.28, 1.82, 0.086, 0.062, 0.006],
    [-1.42, 1.78, 0.094, 0.064, 0.006],
    [-0.48, 1.76, 0.102, 0.066, 0.006],
    [0.42, 1.80, 0.108, 0.064, 0.005],
    [1.28, 1.88, 0.106, 0.062, 0.004],
    [2.08, 1.94, 0.098, 0.058, 0.002],
    [2.78, 1.86, 0.086, 0.052, 0.000],
    [3.38, 1.62, 0.068, 0.046, -0.004],
    [3.86, 1.28, 0.048, 0.036, -0.008],
    [4.18, 0.92, 0.030, 0.026, -0.012],
    [4.38, 0.28, 0.014, 0.014, -0.016],
  ], 44, 6.4);
}

function canopyGlass() {
  return loft([
    [-1.72, 0.10, 0.016, 0.012, 0.26],
    [-1.22, 0.60, 0.12, 0.022, 0.32],
    [-0.52, 0.84, 0.22, 0.024, 0.36],
    [0.18, 0.86, 0.25, 0.024, 0.38],
    [0.86, 0.76, 0.18, 0.022, 0.34],
    [1.38, 0.44, 0.08, 0.016, 0.30],
    [1.72, 0.12, 0.022, 0.012, 0.24],
  ], 28, 3.2);
}

function makeHand(mirror, cloth, glove) {
  const g = new THREE.Group(); if (mirror) g.scale.x = -1;
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.035), glove); palm.position.set(0, 0, 0.05); g.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.05, 3, 6), glove);
    f.rotation.z = PI / 2; f.position.set(-0.055, 0.04 - i * 0.028, 0.04); g.add(f);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.04, 3, 6), glove);
  thumb.position.set(0.04, 0.05, 0.05); thumb.rotation.z = 0.6; g.add(thumb);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 4, 8), cloth);
  arm.rotation.x = PI / 2 - 0.4; arm.position.set(0.02, -0.12, 0.32); g.add(arm);
  return g;
}

function makeWheel(tireM, rimM, discM, coverM) {
  const w = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 28), tireM);
  tire.rotation.z = PI / 2; w.add(tire);
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.255, 28), coverM);
  cover.rotation.z = PI / 2; w.add(cover);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 8), rimM);
  rim.rotation.z = PI / 2; w.add(rim);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16), discM);
  disc.rotation.z = PI / 2; w.add(disc);
  const calM = new THREE.MeshStandardMaterial({ color: 0xc41818, metalness: 0.35, roughness: 0.4 });
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.07), calM);
  cal.position.set(0.08, 0.12, 0); w.add(cal);
  for (let i = 0; i < 10; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.27, 0.034), rimM);
    spoke.rotation.z = PI / 2;
    spoke.rotation.x = (i / 10) * PI * 2;
    w.add(spoke);
  }
  return w;
}

function puffMesh(mat) {
  const g = new THREE.Group();
  const glowTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const ctx = c.getContext("2d");
    const grd = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    grd.addColorStop(0, "rgba(230,248,255,0.95)");
    grd.addColorStop(0.35, "rgba(140,200,255,0.38)");
    grd.addColorStop(1, "rgba(80,140,220,0)");
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  })();
  for (let i = 0; i < 5; i++) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xd8f4ff, transparent: true, opacity: 0.0,
      depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    spr.scale.setScalar(0.22 + i * 0.08);
    spr.position.set((i % 2 ? 0.03 : -0.02), 0.015 * i, 0.07 * i);
    g.add(spr);
  }
  g.visible = false;
  return g;
}

export function createRoadster() {
  const root = new THREE.Group();
  const pearlMap = pearlTex();
  const pearl = pbr({ color: 0xf7f8fa, map: pearlMap, metalness: 0.18, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.018 });
  const dark = pbr({ color: 0x0a0c10, metalness: 0.62, roughness: 0.32, clearcoat: 0.22 });
  const glass = pbr({ color: 0xd4a03a, metalness: 0.94, roughness: 0.05, transparent: true, opacity: 0.80, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x7a5414, emissiveIntensity: 0.22 });
  const carbon = pbr({ color: 0x101318, metalness: 0.5, roughness: 0.38, clearcoat: 0.12 });
  const chrome = pbr({ color: 0xd8dee6, metalness: 1, roughness: 0.08 });
  const rubber = pbr({ color: 0x0c0c0c, metalness: 0.04, roughness: 0.9, clearcoat: 0 });
  const rimM = pbr({ color: 0x2c3138, metalness: 0.94, roughness: 0.2 });
  const coverM = pbr({ color: 0x1a1e24, metalness: 0.78, roughness: 0.28, clearcoat: 0.4 });
  const discM = pbr({ color: 0x8a9098, metalness: 0.85, roughness: 0.28 });
  const led = new THREE.MeshBasicMaterial({ color: 0xff1522, toneMapped: false, fog: false });
  const ledGlow = new THREE.MeshBasicMaterial({ color: 0xff3a44, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const cyan = plume(0x6ec8ff, 0.62);
  const cyanCore = plume(0xd8f4ff, 0.78);
  const puffM = plume(0xd8f6ff, 0.0);
  const glowTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, "rgba(180,230,255,0.85)");
    grd.addColorStop(0.45, "rgba(90,170,255,0.28)");
    grd.addColorStop(1, "rgba(40,90,160,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  })();
  const steamM = new THREE.SpriteMaterial({ map: glowTex, color: 0xb8e4ff, transparent: true, opacity: 0.0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const whiteSuit = pbr({ color: 0xf2f4f6, metalness: 0.04, roughness: 0.62, clearcoat: 0.15 });
  const glove = pbr({ color: 0xe8eaee, metalness: 0.08, roughness: 0.38 });
  const seatM = pbr({ color: 0xf7f8fa, metalness: 0.05, roughness: 0.55 });
  const yokeM = pbr({ color: 0x1a1d22, metalness: 0.35, roughness: 0.4 });
  const lampW = new THREE.MeshBasicMaterial({ color: 0xf4fbff, toneMapped: false, fog: false });

  const body = new THREE.Mesh(wedgeBody(), pearl);
  root.add(body);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(1.18, 24, 12, 0, PI * 2, 0, PI * 0.42), pearl);
  hood.scale.set(1.08, 0.12, 1.22); hood.position.set(0, 0.06, -2.62); hood.rotation.x = 0.06; root.add(hood);
  const creaseL = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 1.85, 4, 8), dark);
  creaseL.position.set(-0.70, 0.20, -2.52); creaseL.rotation.x = PI / 2 + 0.055; root.add(creaseL);
  const creaseR = creaseL.clone(); creaseR.position.x = 0.70; root.add(creaseR);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.05, 22, 12, 0, PI * 2, 0, PI * 0.38), pearl);
  nose.scale.set(1.08, 0.16, 0.42); nose.position.set(0, 0.04, -4.42); nose.rotation.x = 0.22; root.add(nose);
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.26, 7.2, 24), dark);
  lower.rotation.x = PI / 2; lower.scale.set(1.08, 1, 0.12); lower.position.set(0, -0.20, -0.08); root.add(lower);

  for (const s of [-1, 1]) {
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), pearl);
    haunch.scale.set(0.62, 0.58, 1.72); haunch.position.set(s * 1.58, 0.08, 2.16); root.add(haunch);
    const fenderF = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), pearl);
    fenderF.scale.set(0.55, 0.52, 1.18); fenderF.position.set(s * 1.52, 0.04, -2.42); root.add(fenderF);
    const intake = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), dark);
    intake.scale.set(0.38, 0.58, 1.62); intake.position.set(s * 1.62, 0.02, -0.42); root.add(intake);
    const wellF = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.22, 18, 1, true), dark);
    wellF.rotation.z = PI / 2; wellF.position.set(s * 1.48, -0.10, -2.46); root.add(wellF);
    const wellR = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.50, 0.24, 18, 1, true), dark);
    wellR.rotation.z = PI / 2; wellR.position.set(s * 1.52, -0.08, 2.30); root.add(wellR);
    const intakeLip = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 16, PI), carbon);
    intakeLip.rotation.y = PI / 2; intakeLip.position.set(s * 1.66, 0.05, -0.48); root.add(intakeLip);
    const archF = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.032, 10, 20, PI), dark);
    archF.rotation.y = PI / 2; archF.position.set(s * 1.54, -0.08, -2.46); root.add(archF);
    const archR = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.034, 10, 20, PI), dark);
    archR.rotation.y = PI / 2; archR.position.set(s * 1.58, -0.06, 2.30); root.add(archR);
    const skirt = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 3.2, 4, 8), dark);
    skirt.rotation.x = PI / 2; skirt.position.set(s * 1.62, -0.18, -0.02); root.add(skirt);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.018), lampW);
    lamp.position.set(s * 0.58, 0.055, -4.68); lamp.rotation.z = s * 0.22; root.add(lamp);
    const lampGlow = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.02, 0.016), plume(0xd8f0ff, 0.22));
    lampGlow.position.set(s * 0.58, 0.055, -4.70); root.add(lampGlow);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.08), pearl);
    mirror.position.set(s * 1.18, 0.28, -1.22); root.add(mirror);
  }

  const canopy = new THREE.Group(); root.add(canopy);
  canopy.add(new THREE.Mesh(canopyGlass(), glass));
  const header = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.012, 0.04), dark);
  header.position.set(0, 0.46, -1.46); canopy.add(header);

  const splitter = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.32, 0.04, 24), carbon);
  splitter.rotation.x = PI / 2; splitter.scale.set(1.02, 1, 0.18); splitter.position.set(0, -0.23, -4.50); root.add(splitter);
  const diffuser = new THREE.Mesh(loft([
    [3.52, 1.18, 0.04, 0.10, -0.16],
    [3.78, 1.22, 0.05, 0.14, -0.18],
    [4.04, 1.16, 0.04, 0.16, -0.20],
    [4.22, 0.92, 0.03, 0.12, -0.18],
  ], 28, 3.6), carbon);
  root.add(diffuser);
  for (let i = 0; i < 7; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.12, 0.42), dark);
    fin.position.set(-0.90 + i * 0.30, -0.20, 3.90); fin.rotation.x = 0.18; root.add(fin);
  }

  const wheels = [];
  for (const [x, z] of [[-1.42, -2.46], [1.42, -2.46], [-1.46, 2.30], [1.46, 2.30]]) {
    const w = makeWheel(rubber, rimM, discM, coverM);
    w.position.set(x, -0.30, z); root.add(w); wheels.push(w);
  }

  const bar = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.028, 0.03), led);
  bar.position.set(0, 0.12, 3.98); root.add(bar);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.04, 0.022), ledGlow);
  glow.position.set(0, 0.12, 4.00); root.add(glow);
  const valance = new THREE.Mesh(new THREE.SphereGeometry(1.18, 20, 10, 0, PI * 2, PI * 0.42, PI * 0.28), dark);
  valance.scale.set(1.04, 0.20, 0.16); valance.position.set(0, 0.05, 3.94); root.add(valance);

  const spoiler = new THREE.Group(); spoiler.position.set(0, 0.15, 3.18); root.add(spoiler);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.020, 0.26), carbon);
  wing.position.z = 0.06; spoiler.add(wing);
  const wingLip = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.012, 0.045), dark);
  wingLip.position.set(0, 0.012, 0.20); spoiler.add(wingLip);
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.06, 0.04), dark);
    st.position.set(s * 0.84, -0.03, 0.02); spoiler.add(st);
  }

  const rearNoz = [], diamonds = [], plumes = [], steam = [];
  for (let i = 0; i < 4; i++) {
    const x = -0.54 + i * 0.36;
    const recess = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.10, 18), dark);
    recess.rotation.x = PI / 2; recess.position.set(x, -0.07, 4.04); root.add(recess);
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.078, 0.16, 18), chrome);
    n.rotation.x = PI / 2; n.position.set(x, -0.07, 4.12); root.add(n); rearNoz.push(n);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.009, 6, 18), chrome);
    ring.position.set(x, -0.07, 4.20); root.add(ring);
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.048, 1.85, 10, 1, true), cyan.clone());
    p.rotation.x = -PI / 2; p.position.set(x, -0.07, 5.12); root.add(p); plumes.push(p);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.022, 1.25, 8, 1, true), cyanCore.clone());
    c.rotation.x = -PI / 2; c.position.set(x, -0.07, 4.86); root.add(c); plumes.push(c);
    const dMat = diamondMat();
    const d = new THREE.Mesh(new THREE.ConeGeometry(0.058, 2.25, 12, 1, true), dMat);
    d.rotation.x = -PI / 2; d.position.set(x, -0.07, 5.38); root.add(d); diamonds.push(d);
  }

  const attitude = [];
  const addAtt = (x, y, z, rx, ry, rz) => {
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.065, 10), dark);
    n.position.set(x, y, z); n.rotation.set(rx, ry, rz); root.add(n);
    const p = puffMesh(puffM.clone());
    p.position.set(x, y, z); p.rotation.set(rx, ry, rz); root.add(p);
    attitude.push(p);
  };
  addAtt(-1.50, -0.10, -2.08, PI, 0, 0.55);
  addAtt(1.50, -0.10, -2.08, PI, 0, -0.55);
  addAtt(-1.54, -0.10, 2.08, PI, 0, 0.55);
  addAtt(1.54, -0.10, 2.08, PI, 0, -0.55);
  addAtt(-1.18, 0.00, -3.88, 0, PI / 2, PI / 2);
  addAtt(1.18, 0.00, -3.88, 0, -PI / 2, -PI / 2);
  addAtt(-1.62, 0.02, 0.10, PI, 0, 0.2);
  addAtt(1.62, 0.02, 0.10, PI, 0, -0.2);

  const navL = new THREE.Object3D(); navL.position.set(-1.72, 0.06, 0.3);
  const navR = new THREE.Object3D(); navR.position.set(1.72, 0.06, 0.3);
  root.add(navL, navR);

  const hardMissiles = [];
  const launchers = [];
  const mslMat = pbr({ color: 0xd8dee6, metalness: 0.55, roughness: 0.28 });
  const bayMat = pbr({ color: 0x12151a, metalness: 0.4, roughness: 0.45 });
  for (const s of [-1, 1]) {
    const bay = new THREE.Group();
    bay.position.set(s * 1.78, 0.02, 0.15);
    root.add(bay);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 1.55), bayMat);
    bay.add(rail);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 1.35), pearl);
    door.position.set(s * 0.10, 0.02, 0); bay.add(door);
    const msl = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.72, 4, 8), mslMat);
    msl.rotation.x = Math.PI / 2; msl.position.set(s * 0.12, 0.02, 0.08);
    bay.add(msl);
    hardMissiles.push(msl);
    launchers.push({ bay, door, msl, side: s, reload: 0, hide: 0 });
  }

  const flame = new THREE.Group(); const core = new THREE.Group();
  root.add(flame, core);
  const pilot = new THREE.Group(); pilot.visible = false; root.add(pilot);
  const seatPilot = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.26, 4, 8), whiteSuit);
  seatPilot.position.set(0, 0.40, -0.18); pilot.add(seatPilot);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), whiteSuit);
  helm.position.set(0, 0.66, -0.24); pilot.add(helm);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), glass);
  visor.scale.set(1.05, 0.7, 0.7); visor.position.set(0, 0.66, -0.34); pilot.add(visor);

  const cockpit = new THREE.Group(); cockpit.visible = false; root.add(cockpit);
  const cabin = new THREE.PointLight(0xfff4e8, 1.8, 4.5, 1.3); cabin.position.set(0, 0.95, 0.05); cockpit.add(cabin);
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 1.62), dark); tub.position.set(0, 0.18, -0.12); cockpit.add(tub);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.14), dark); dash.position.set(0, 0.38, -1.08); cockpit.add(dash);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.02), new THREE.MeshBasicMaterial({ color: 0x163044, fog: false }));
  screen.position.set(0, 0.46, -1.00); cockpit.add(screen);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.54), seatM); seat.position.set(0, 0.28, 0.04); cockpit.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.1), seatM); back.position.set(0, 0.58, 0.28); cockpit.add(back);
  const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), seatM); headrest.position.set(0, 0.92, 0.28); cockpit.add(headrest);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.04, 0.02), new THREE.MeshBasicMaterial({ color: 0xff2030, fog: false }));
  stripe.position.set(0, 0.86, 0.34); cockpit.add(stripe);

  const carbonCock = pbr({ color: 0x101318, metalness: 0.42, roughness: 0.38, envMapIntensity: 0.8 });
  const pearlCock = pbr({ color: 0xf2f4f7, metalness: 0.18, roughness: 0.28, envMapIntensity: 1.4, clearcoat: 1 });
  const tubW = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.05, 1.70), pearlCock); tubW.position.set(0, 0.22, -0.10); cockpit.add(tubW);
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 1.55), carbonCock); railL.position.set(-0.62, 0.34, -0.12); cockpit.add(railL);
  const railR = railL.clone(); railR.position.x = 0.62; cockpit.add(railR);
  const yoke = new THREE.Group(); yoke.position.set(0, 0.50, -0.70); yoke.scale.setScalar(1.28); cockpit.add(yoke);
  const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.035, 0.07), carbonCock); yoke.add(yokeBar);
  const yokeL = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.20, 0.07), carbonCock); yokeL.position.set(-0.24, -0.06, 0); yokeL.rotation.z = 0.18; yoke.add(yokeL);
  const yokeR = yokeL.clone(); yokeR.position.x = 0.24; yokeR.rotation.z = -0.18; yoke.add(yokeR);
  const yokeHub = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.08), pearlCock); yoke.add(yokeHub);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.30, 8), carbonCock);
  column.rotation.x = PI / 2; column.position.z = 0.12; yoke.add(column);
  const telem = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.045, 0.02), new THREE.MeshBasicMaterial({ color: 0x3cf0ff, fog: false, toneMapped: false }));
  telem.position.set(0, 0.54, -1.02); telem.name = "thrusterTelem"; cockpit.add(telem);
  const telemGlow = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.01), new THREE.MeshBasicMaterial({ color: 0x3cf0ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  telemGlow.position.set(0, 0.54, -1.015); cockpit.add(telemGlow);

  const thr = new THREE.Group(); thr.position.set(-0.38, 0.4, -0.55); cockpit.add(thr);
  const tbar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), chrome); tbar.position.y = 0.08; thr.add(tbar);
  const tgrip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.1), dark); tgrip.position.y = 0.18; thr.add(tgrip);

  const rh = makeHand(false, whiteSuit, glove); rh.position.set(0.16, 0.02, 0.02); rh.scale.setScalar(0.58); yoke.add(rh);
  const lh = makeHand(true, whiteSuit, glove); lh.position.set(-0.16, 0.02, 0.02); lh.scale.setScalar(0.58); yoke.add(lh);

  const gas = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.18), chrome); gas.position.set(0.1, 0.2, -0.95); cockpit.add(gas);
  const brakeP = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.16), chrome); brakeP.position.set(-0.1, 0.2, -0.95); cockpit.add(brakeP);
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.13, 0.28, -0.08); cockpit.add(hip);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.32, 4, 10), whiteSuit);
    thigh.rotation.x = PI / 2 - 0.18; thigh.position.set(0, 0, -0.20); hip.add(thigh);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), whiteSuit); knee.position.set(0, -0.02, -0.40); hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.30, 4, 10), whiteSuit);
    shin.rotation.x = PI / 2 + 0.22; shin.position.set(0, -0.05, -0.58); hip.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.24), glove); boot.position.set(0, -0.04, -0.78); hip.add(boot);
    legs.push({ hip, s, knee });
  }

  const bodyMeshes = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (let q = o; q; q = q.parent) if (q === canopy || q === pilot || q === cockpit) return;
    bodyMeshes.push(o);
  });

  let spoilerK = 0, tNow = 0;
  const stick = { pitch: 0, roll: 0, yaw: 0, brake: 0, boost: 0 };
  root.userData = {
    craft: "roadster",
    flame, core, navL, navR, canopy, pilot, cockpit, radius: 5.6,
    eye: new THREE.Vector3(0, 0.86, 0.34),
    hardMissiles,
    bodyMeshes,
    setGear() {},
    gearK: () => 0,
    gearLen: 0.4,
    hands: {
      update(dt, st, thrK, fire, eject) {
        yoke.rotation.z = -st.roll * 0.52;
        yoke.rotation.x = st.pitch * 0.34;
        const tk = Math.min(1, 0.35 + (thrK || 0) * 0.65);
        telem.material.color.setRGB(0.18 + tk * 0.15, 0.78 + tk * 0.18, 1);
        telem.scale.x = 0.72 + tk * 0.28;
        thr.rotation.x = (0.45 - thrK) * 0.7;
        gas.rotation.x = 0.15 + thrK * 0.55;
        gas.position.y = 0.2 - thrK * 0.035;
        const br = fire ? 0.15 : Math.max(0, 0.22 - thrK);
        brakeP.rotation.x = 0.1 + br * 0.7;
        brakeP.position.y = 0.2 - br * 0.03;
        for (const lg of legs) {
          lg.hip.rotation.x = -thrK * 0.18 + (lg.s > 0 ? thrK * 0.22 : br * 0.22);
        }
        if (eject > 0.001) yoke.position.y = 0.52 + eject * 0.2;
      },
    },
    burn(fl, boost) {
      tNow += 0.016;
      const k = Math.min(1.55, 0.42 + fl * 0.72 + boost * 0.85);
      spoilerK += ((boost || fl > 0.85 ? 1 : 0.18) - spoilerK) * 0.12;
      spoiler.rotation.x = -0.04 - spoilerK * 0.28;
      spoiler.position.y = 0.15 + spoilerK * 0.08;
      bar.material.color.setRGB(1, 0.08 + boost * 0.1, 0.12);
      for (const p of plumes) {
        p.scale.set(0.82 + k * 0.28, 0.62 + k * 0.72, 0.82 + k * 0.28);
        p.material.opacity = 0.38 + k * 0.38;
        p.visible = k > 0.18;
      }
      for (const d of diamonds) {
        d.material.uniforms.uT.value = tNow;
        d.material.uniforms.uK.value = Math.max(0.35, (k - 0.12) * 1.15);
        d.scale.set(0.95 + k * 0.32, 0.85 + k * 0.95, 0.95 + k * 0.32);
        d.visible = k > 0.18;
      }
      for (const s of steam) s.visible = false;
      const firing = [
        stick.pitch > 0.16 || stick.roll < -0.16 || boost > 0.35,
        stick.pitch > 0.16 || stick.roll > 0.16 || boost > 0.35,
        stick.pitch < -0.16 || stick.roll < -0.16 || boost > 0.35,
        stick.pitch < -0.16 || stick.roll > 0.16 || boost > 0.35,
        stick.roll < -0.14 || stick.yaw < -0.10 || boost > 0.5,
        stick.roll > 0.14 || stick.yaw > 0.10 || boost > 0.5,
        stick.roll < -0.12 || boost > 0.42,
        stick.roll > 0.12 || boost > 0.42,
      ];
      attitude.forEach((p, i) => {
        const on = !!firing[i];
        p.visible = on;
        const s = on ? 0.95 + Math.random() * 0.18 + boost * 0.16 : 0.2;
        p.scale.setScalar(s);
        p.traverse((m) => { if (m.material && m.material.opacity != null) m.material.opacity = on ? 0.18 + Math.random() * 0.16 : 0; });
      });
      for (const L of launchers) {
        if (L.hide > 0) {
          L.hide = Math.max(0, L.hide - 0.016);
          L.msl.visible = false;
          L.door.rotation.z = L.side * 0.9;
        } else if (L.reload > 0) {
          L.reload = Math.max(0, L.reload - 0.016);
          const k = 1 - L.reload / 1.15;
          L.door.rotation.z = L.side * (0.9 * (1 - k));
          L.msl.visible = k > 0.35;
          L.msl.position.x = L.side * (0.02 + 0.10 * k);
          L.msl.position.z = 0.08 - (1 - k) * 0.55;
        } else {
          L.msl.visible = true;
          L.door.rotation.z = 0;
          L.msl.position.set(L.side * 0.12, 0.02, 0.08);
        }
      }
      for (const w of wheels) w.rotation.x -= 0.18 + fl * 0.22;
    },
    fireSideMissile(i) {
      const L = launchers[i % launchers.length];
      if (!L) return;
      L.hide = 0.18; L.reload = 1.15; L.msl.visible = false;
    },
    ctl(c) {
      stick.pitch = c.pitch || 0;
      stick.roll = c.roll || 0;
      stick.yaw = c.yaw || 0;
      stick.brake = c.brake || 0;
      stick.boost = c.boost || c.burn || 0;
      spoiler.rotation.x = -0.04 - (c.burn || 0) * 0.28 - (c.brake || 0) * 0.10;
    },
    spin() {},
  };
  return root;
}

export function setRoadsterCockpit(plane, on) {
  const u = plane?.userData;
  if (!plane || !u) return;
  const playerMesh = plane;
  if (on) {
    playerMesh.visible = false;
    return;
  }
  playerMesh.visible = true;
  if (u.canopy) u.canopy.visible = true;
  if (u.pilot) u.pilot.visible = false;
  if (u.cockpit) u.cockpit.visible = false;
  if (u.flame) u.flame.visible = true;
  if (u.core) u.core.visible = true;
  plane.traverse((o) => { if (o.isMesh) o.visible = true; });
  if (u.pilot) u.pilot.visible = false;
}
