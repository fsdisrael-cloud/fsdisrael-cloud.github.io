// Build 78: GL atmosphere helpers — procedural HDR env, volumetric cloud banks, breathing fog.
import * as THREE from "three";
import { FX } from "./tex.js?v=85a";

const NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm2(vec2 p){ float a=.5,s=0.0; for(int i=0;i<3;i++){ s+=a*n2(p); p=mat2(1.62,1.18,-1.18,1.62)*p; a*=.5;} return s; }
float h31(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x), mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x), mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y), f.z); }
float fbm3(vec3 p){ float a=.5,s=0.0; for(int i=0;i<3;i++){ s+=a*n3(p); p=p*2.07+vec3(1.7,9.2,3.1); a*=.5;} return s; }
`;

export function fogForMission(levelNo, storm, t) {
  const n = Math.max(1, levelNo || 1);
  const cycle = (n - 1) % 6;
  const base = storm ? 0.000092 : cycle === 0 ? 0.000046 : cycle === 1 ? 0.000056 : cycle === 2 ? 0.000068 : cycle === 3 ? 0.000050 : cycle === 4 ? 0.000078 : 0.000060;
  const breath = 1 + 0.18 * Math.sin((t || 0) * 0.065) + 0.07 * Math.sin((t || 0) * 0.19 + n);
  return base * breath;
}

export function fogColorFor(storm, dayish) {
  if (storm) return new THREE.Color(0x1a2230);
  if (!dayish) return new THREE.Color(0xa8cce4);
  return new THREE.Color(0xb8d4ee);
}

function skyHash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function skyNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = skyHash(ix, iy), b = skyHash(ix + 1, iy), c = skyHash(ix, iy + 1), d = skyHash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function skyFbm(x, y, oct = 5) {
  let a = 0.5, s = 0, px = x, py = y;
  for (let i = 0; i < oct; i++) {
    s += a * skyNoise(px, py);
    const nx = px * 1.72 - py * 1.18, ny = px * 1.18 + py * 1.72;
    px = nx + 1.7; py = ny + 9.2; a *= 0.5;
  }
  return s;
}

/** 2048x1024 domain-warped equirect sky with towering cumulus, horizon haze, sun and storm lightning. */
export function bakeSkyEquirect(opts = {}) {
  const storm = !!opts.storm;
  const mobile = typeof navigator !== "undefined" && ((navigator.maxTouchPoints || 0) > 1 || (typeof innerWidth === "number" && innerWidth < 900));
  const W = opts.width || (mobile ? 1024 : 2048), H = opts.height || (mobile ? 512 : 1024);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const img = g.createImageData(W, H);
  const d = img.data;
  const sunAz = opts.sunAz ?? (storm ? 4.35 : 2.55);
  const sunEl = opts.sunEl ?? (storm ? 0.08 : 0.28);
  const sd = [Math.sin(sunAz) * Math.cos(sunEl), Math.sin(sunEl), -Math.cos(sunAz) * Math.cos(sunEl)];
  for (let y = 0; y < H; y++) {
    const v = 1 - y / (H - 1);
    const el = (v - 0.5) * Math.PI;
    const cy = Math.sin(el), horiz = Math.cos(el);
    for (let x = 0; x < W; x++) {
      const az = (x / W) * Math.PI * 2;
      const dx = Math.sin(az) * horiz, dz = -Math.cos(az) * horiz;
      const nd = dx * sd[0] + cy * sd[1] + dz * sd[2];
      let r, gc, b;
      if (cy > 0) {
        const t = Math.pow(cy, 0.52);
        if (storm) {
          r = 10 + 118 * (1 - t) + 70 * Math.max(0, nd) * (1 - t);
          gc = 12 + 42 * (1 - t) + 22 * Math.max(0, nd);
          b = 22 + 28 * t;
        } else {
          r = 48 + 190 * Math.pow(1 - t, 1.05) + 36 * Math.max(0, nd) * (1 - t);
          gc = 88 + 110 * (1 - t) * 0.7 + 28 * Math.max(0, nd);
          b = 150 + 70 * t;
        }
        const wx = dx * 2.4 + skyFbm(dx * 1.6, cy * 1.8, 3) * 0.85;
        const wy = cy * 2.1 + skyFbm(dz * 1.7 + 4.2, cy * 1.4, 3) * 0.7;
        const n = skyFbm(wx * 1.8, wy * 1.8, 5);
        const n2 = skyFbm(wx * 4.2 + 3.1, wy * 3.8 - 1.7, 4);
        const band = Math.max(0, 1 - Math.abs(cy - 0.18) * 2.4);
        let dens = Math.max(0, (n * 0.72 + n2 * 0.38) - (storm ? 0.38 : 0.42));
        dens *= 0.35 + 0.65 * band;
        dens *= Math.min(1, cy * 3.2);
        if (dens > 0.02) {
          const lit = Math.max(0, nd) * 0.55 + cy * 0.45;
          const topR = storm ? 0.78 : 1.0, topG = storm ? 0.52 : 0.90, topB = storm ? 0.32 : 0.72;
          const botR = storm ? 0.16 : 0.28, botG = storm ? 0.18 : 0.36, botB = storm ? 0.26 : 0.52;
          const cr = (botR + (topR - botR) * lit) * 255;
          const cg = (botG + (topG - botG) * lit) * 255;
          const cb = (botB + (topB - botB) * lit) * 255;
          const k = Math.min(0.92, dens * 1.35);
          r = r * (1 - k) + cr * k;
          gc = gc * (1 - k) + cg * k;
          b = b * (1 - k) + cb * k;
        }
        const sun = Math.pow(Math.max(0, nd), 220);
        r += sun * 255; gc += sun * 220; b += sun * 160;
        const mie = Math.pow(Math.max(0, nd), 6) * (1 - t);
        r += mie * (storm ? 190 : 110); gc += mie * (storm ? 80 : 70); b += mie * 28;
        if (!storm) {
          const ray = Math.pow(Math.max(0, nd), 18) * Math.max(0, 0.55 - cy);
          r += ray * 70; gc += ray * 42; b += ray * 12;
        }
      } else {
        const t = Math.min(1, -cy * 2.2);
        if (storm) { r = 6 + 22 * (1 - t); gc = 8 + 14 * (1 - t); b = 16 + 18 * (1 - t); }
        else { r = 4 + 18 * (1 - t); gc = 18 + 36 * (1 - t); b = 48 + 62 * (1 - t); }
        const glitter = Math.pow(Math.max(0, nd), 16) * (1 - t);
        r += glitter * 110; gc += glitter * 78; b += glitter * 28;
      }
      const i = (y * W + x) * 4;
      d[i] = Math.min(255, r); d[i + 1] = Math.min(255, gc); d[i + 2] = Math.min(255, b); d[i + 3] = 255;
    }
  }
  if (storm) {
    g.putImageData(img, 0, 0);
    g.strokeStyle = "rgba(210,230,255,0.85)";
    g.lineWidth = 2;
    for (let bolt = 0; bolt < 3; bolt++) {
      let x = 280 + bolt * 620, y = 180 + bolt * 40;
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 10; s++) { x += (skyHash(bolt, s) - 0.45) * 46; y += 28 + skyHash(s, bolt) * 18; g.lineTo(x, y); }
      g.stroke();
    }
    const img2 = g.getImageData(0, 0, W, H);
    d.set(img2.data);
  } else {
    g.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Equirect HDR sky + ocean used by PMREM so metal reflects the real atmosphere. */
export function buildProceduralEnv(renderer, opts = {}) {
  const storm = !!opts.storm;
  const W = 1024, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const img = g.createImageData(W, H);
  const d = img.data;
  const sunAz = opts.sunAz ?? (storm ? 4.4 : 2.55);
  const sunEl = opts.sunEl ?? (storm ? 0.09 : 0.72);
  const sd = [Math.sin(sunAz) * Math.cos(sunEl), Math.sin(sunEl), -Math.cos(sunAz) * Math.cos(sunEl)];
  for (let y = 0; y < H; y++) {
    const v = 1 - y / (H - 1);
    const el = (v - 0.5) * Math.PI;
    const cy = Math.sin(el), horiz = Math.cos(el);
    for (let x = 0; x < W; x++) {
      const az = (x / W) * Math.PI * 2;
      const dx = Math.sin(az) * horiz, dz = -Math.cos(az) * horiz;
      const nd = dx * sd[0] + cy * sd[1] + dz * sd[2];
      let r, gc, b;
      if (cy > 0) {
        const t = Math.pow(cy, 0.55);
        if (storm) {
          r = 18 + 90 * (1 - t) + 40 * Math.max(0, nd);
          gc = 22 + 48 * (1 - t) + 18 * Math.max(0, nd);
          b = 38 + 40 * t;
        } else {
          r = 70 + 150 * (1 - t) + 80 * Math.max(0, nd) * (1 - t);
          gc = 130 + 90 * (1 - t) * 0.4 + 50 * Math.max(0, nd);
          b = 190 + 50 * t;
        }
        const sun = Math.pow(Math.max(0, nd), 280);
        r += sun * 255; gc += sun * 230; b += sun * 180;
        const mie = Math.pow(Math.max(0, nd), 8) * (1 - t);
        r += mie * (storm ? 180 : 90); gc += mie * (storm ? 90 : 70); b += mie * 30;
      } else {
        const t = Math.min(1, -cy * 2.2);
        if (storm) { r = 8 + 18 * (1 - t); gc = 12 + 16 * (1 - t); b = 22 + 18 * (1 - t); }
        else { r = 8 + 20 * (1 - t); gc = 42 + 40 * (1 - t); b = 78 + 50 * (1 - t); }
        const glitter = Math.pow(Math.max(0, nd), 18) * (1 - t);
        r += glitter * 90; gc += glitter * 70; b += glitter * 30;
      }
      const i = (y * W + x) * 4;
      d[i] = Math.min(255, r); d[i + 1] = Math.min(255, gc); d[i + 2] = Math.min(255, b); d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  let pm = null;
  try {
    pm = new THREE.PMREMGenerator(renderer);
    pm.compileEquirectangularShader();
    const env = pm.fromEquirectangular(tex).texture;
    tex.dispose();
    return env;
  } catch (e) {
    console.warn("procedural PMREM fallback", e);
    return tex;
  } finally {
    try { pm?.dispose?.(); } catch { /* ignore */ }
  }
}

function puffHash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function puffNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = puffHash(ix, iy), b = puffHash(ix + 1, iy), c = puffHash(ix, iy + 1), d = puffHash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function puffFbm(x, y) {
  let a = 0.5, s = 0, px = x, py = y;
  for (let i = 0; i < 5; i++) {
    s += a * puffNoise(px, py);
    const nx = px * 1.72 - py * 1.18, ny = px * 1.18 + py * 1.72;
    px = nx + 1.7; py = ny + 9.2; a *= 0.5;
  }
  return s;
}
function makeCloudPuffTex(storm) {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S * 2 - 1;
      const v = (y + 0.5) / S * 2 - 1;
      const r = Math.hypot(u, v * 1.08);
      const n = puffFbm(u * 2.15 + 2.4, v * 2.15 - 1.3);
      const n2 = puffFbm(u * 4.8 - 3.1, v * 4.6 + 5.2);
      const radial = Math.max(0, 1 - r);
      const fall = Math.pow(radial, 2.15);
      let dens = fall * (0.34 + 0.98 * n) * (0.58 + 0.55 * n2);
      dens = Math.max(0, dens - (storm ? 0.01 : 0.05));
      dens *= Math.pow(radial, 2.4) * (0.82 + 0.28 * n);
      if (storm) dens = Math.min(1, dens * 1.18);
      const top = 1 - y / (S - 1);
      const cream = storm ? [0.42, 0.48, 0.56] : [1.0, 0.95, 0.82];
      const under = storm ? [0.10, 0.13, 0.18] : [0.36, 0.44, 0.56];
      const rim = storm ? [0.62, 0.72, 0.84] : [1.0, 0.82, 0.48];
      const k = Math.min(1, top * 0.72 + n * 0.28);
      let cr = under[0] + (cream[0] - under[0]) * k;
      let cg = under[1] + (cream[1] - under[1]) * k;
      let cb = under[2] + (cream[2] - under[2]) * k;
      const edge = Math.pow(Math.max(0, r - 0.28), 1.4) * fall;
      cr += (rim[0] - cr) * edge * (storm ? 0.55 : 0.62);
      cg += (rim[1] - cg) * edge * (storm ? 0.42 : 0.42);
      cb += (rim[2] - cb) * edge * (storm ? 0.18 : 0.10);
      const i = (y * S + x) * 4;
      d[i] = Math.round(Math.min(255, cr * 255));
      d[i + 1] = Math.round(Math.min(255, cg * 255));
      d[i + 2] = Math.round(Math.min(255, cb * 255));
      d[i + 3] = Math.round(Math.min(255, dens * 255));
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createVolumetricClouds(scene) {
  const dayTex = makeCloudPuffTex(false);
  const stormTex = makeCloudPuffTex(true);
  const group = new THREE.Group();
  group.frustumCulled = true;
  scene.add(group);
    const MAX = 48;
    const PUFF_MAX = 300;
  let banks = [];
  let stormOn = false;
  let landClear = null;
  const dummy = new THREE.Object3D();
  const geo = new THREE.PlaneGeometry(1, 1);
  const rotArr = new Float32Array(PUFF_MAX);
  const fadeArr = new Float32Array(PUFF_MAX);
  fadeArr.fill(1);
  geo.setAttribute("aRot", new THREE.InstancedBufferAttribute(rotArr, 1));
  geo.setAttribute("aFade", new THREE.InstancedBufferAttribute(fadeArr, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { map: { value: dayTex }, uStorm: { value: 0 }, uOpacity: { value: 0.82 }, uCam: { value: new THREE.Vector3() } },
    ]),
    vertexShader: `
      attribute float aRot;
      attribute float aFade;
      varying vec2 vUv;
      varying float vFade;
      uniform vec3 uCam;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        float c = cos(aRot), s = sin(aRot);
        vec2 p = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
        float sx = length(instanceMatrix[0].xyz);
        float sy = length(instanceMatrix[1].xyz);
        vec3 center = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 world = center + camR * p.x * sx + camU * p.y * sy;
        float dist = length(world - uCam);
        vFade = aFade * smoothstep(48.0, 140.0, dist);
        vec4 mvPosition = viewMatrix * vec4(world, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform float uStorm, uOpacity;
      varying vec2 vUv;
      varying float vFade;
      #include <fog_pars_fragment>
      void main() {
        vec4 t = texture2D(map, vUv);
        if (t.a < 0.035 || vFade < 0.02) discard;
        vec3 lit = mix(vec3(0.30, 0.38, 0.52), vec3(1.0, 0.92, 0.72), smoothstep(0.16, 0.92, vUv.y));
        vec3 stormC = mix(vec3(0.10, 0.13, 0.18), vec3(0.38, 0.46, 0.56), vUv.y);
        vec3 col = mix(t.rgb * lit, t.rgb * stormC, uStorm);
        float rim = smoothstep(0.42, 0.92, vUv.y) * (1.0 - abs(vUv.x - 0.5) * 1.15);
        col += vec3(1.0, 0.76, 0.38) * rim * 0.34 * (1.0 - uStorm);
        col = mix(col, col * vec3(1.08, 0.96, 0.78), 0.22 * (1.0 - uStorm));
        float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        gl_FragColor = vec4(col * 1.08, min(1.0, t.a * uOpacity * vFade * 0.96 * edge));
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, PUFF_MAX);
  mesh.frustumCulled = true;
  mesh.renderOrder = 3;
  mesh.count = 0;
  group.add(mesh);
  const puffs = [];

  function clear() {
    banks = [];
    puffs.length = 0;
    mesh.count = 0;
  }

  function addBank(b) {
    const puffN = 7 + Math.floor((b.ph * 10) % 4);
    b.puffs = [];
    for (let i = 0; i < puffN && puffs.length < PUFF_MAX; i++) {
      const ang = b.ph + i * 2.15;
      const rad = (i === 0 ? 0.04 : 0.28 + (i % 3) * 0.12) * b.sx;
      const sc = (i === 0 ? 1.05 : 0.62 + (i % 4) * 0.1) * Math.max(b.sx, b.sz) * 0.92;
      const puff = {
        ox: Math.cos(ang) * rad,
        oy: ((i % 3) - 1) * b.sy * 0.16,
        oz: Math.sin(ang * 1.3) * rad * 0.72,
        sx: sc * (1.05 + (i % 2) * 0.12),
        sy: sc * (0.62 + (i % 3) * 0.06),
        rot: b.ph + i * 0.7,
      };
      b.puffs.push(puff);
      puffs.push({ bank: b, puff });
    }
    banks.push(b);
  }

  function writeInstances() {
    const n = Math.min(puffs.length, PUFF_MAX);
    mesh.count = n;
    const rot = mesh.geometry.getAttribute("aRot");
    for (let i = 0; i < n; i++) {
      const { bank, puff } = puffs[i];
      dummy.position.set(bank.cx + puff.ox, bank.cy + puff.oy, bank.cz + puff.oz);
      dummy.scale.set(puff.sx, puff.sy, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      rot.setX(i, puff.rot);
    }
    mesh.instanceMatrix.needsUpdate = true;
    rot.needsUpdate = true;
    mesh.computeBoundingSphere();
  }

  function build(count, center, half, storm, seed) {
    clear();
    stormOn = !!storm;
    mat.uniforms.map.value = stormOn ? stormTex : dayTex;
    mat.uniforms.uStorm.value = stormOn ? 1 : 0;
    let s = seed || 78;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const n = Math.min(MAX - 8, Math.max(20, count));
    for (let i = 0; i < n; i++) {
      addBank({
        cx: center.x + (rnd() * 2 - 1) * half * 1.05,
        cz: center.z + (rnd() * 2 - 1) * half * 1.05,
        cy: 168 + rnd() * 210,
        sx: 260 + rnd() * 240, sy: 150 + rnd() * 130, sz: 230 + rnd() * 210,
        ph: rnd() * 6.28,
      });
    }
    const lowN = storm ? 10 : 8;
    for (let i = 0; i < lowN && banks.length < MAX; i++) {
      addBank({
        cx: center.x + (rnd() * 2 - 1) * half * 0.8,
        cz: center.z + (rnd() * 2 - 1) * half * 0.8,
        cy: 142 + rnd() * 110,
        sx: 220 + rnd() * 140, sy: 90 + rnd() * 50, sz: 180 + rnd() * 120,
        ph: rnd() * 6.28,
      });
    }
    // b85: keep a ring of sculptural banks around the play start so chase view always flies through cumulus
    for (let i = 0; i < 8 && banks.length < MAX; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      addBank({
        cx: center.x + Math.cos(a) * (720 + (i % 3) * 280),
        cz: center.z + Math.sin(a) * (720 + (i % 3) * 280),
        cy: 188 + (i % 4) * 36,
        sx: 340 + (i % 3) * 56, sy: 210, sz: 300,
        ph: a,
      });
    }
    writeInstances();
  }

  function densityAt(p) {
    let m = 0;
    for (const b of banks) {
      const dx = (p.x - b.cx - group.position.x) / b.sx;
      const dy = (p.y - b.cy) / b.sy;
      const dz = (p.z - b.cz - group.position.z) / b.sz;
      const q = dx * dx + dy * dy + dz * dz;
      if (q < 1) m = Math.max(m, 1 - q);
    }
    return Math.min(1, m * 1.35);
  }

  function update(dt, cam) {
    group.position.x += dt * 9.5;
    group.position.z += dt * 3.8;
    // keep a few banks near the camera so every chase frame has sculptural cumulus
    if (banks.length) {
      for (let i = 0; i < Math.min(6, banks.length); i++) {
        const b = banks[i];
        const wx = b.cx + group.position.x, wz = b.cz + group.position.z;
        if (Math.hypot(wx - cam.x, wz - cam.z) > 1600) {
          const a = i * 1.047 + FX.time.value * 0.02;
          b.cx = cam.x - group.position.x + Math.cos(a) * (520 + i * 90);
          b.cz = cam.z - group.position.z + Math.sin(a) * (520 + i * 90);
          b.cy = Math.max(150, cam.y + 20 + (i % 3) * 24);
        }
      }
    }
    const t = FX.time.value;
    const span = 5200;
    for (const b of banks) {
      let wx = b.cx + group.position.x;
      let wz = b.cz + group.position.z;
      if (wx - cam.x > span) b.cx -= span * 2;
      else if (cam.x - wx > span) b.cx += span * 2;
      if (wz - cam.z > span) b.cz -= span * 2;
      else if (cam.z - wz > span) b.cz += span * 2;
      b.cyLive = b.cy + Math.sin(t * 0.18 + b.ph) * 8.5;
    }
    const n = Math.min(puffs.length, PUFF_MAX);
    mesh.count = n;
    const rot = mesh.geometry.getAttribute("aRot");
    const fade = mesh.geometry.getAttribute("aFade");
    for (let i = 0; i < n; i++) {
      const { bank, puff } = puffs[i];
      const px = bank.cx + group.position.x + puff.ox;
      const py = (bank.cyLive ?? bank.cy) + puff.oy;
      const pz = bank.cz + group.position.z + puff.oz;
      dummy.position.set(bank.cx + puff.ox, (bank.cyLive ?? bank.cy) + puff.oy, bank.cz + puff.oz);
      dummy.scale.set(puff.sx, puff.sy, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      rot.setX(i, puff.rot);
      const dist = Math.hypot(px - cam.x, py - cam.y, pz - cam.z);
      let k = dist <= 48 ? 0 : dist >= 140 ? 1 : (dist - 48) / 92;
      if (landClear) {
        const dx = px - landClear.x, dz = pz - landClear.z;
        const along = dx * landClear.fx + dz * landClear.fz;
        const side = Math.abs(-dx * landClear.fz + dz * landClear.fx);
        if (along > -80 && along < 2200 && side < 220 && py < landClear.y + 90) k = 0;
      }
      fade.setX(i, k);
    }
    mesh.instanceMatrix.needsUpdate = true;
    rot.needsUpdate = true;
    fade.needsUpdate = true;
    mesh.computeBoundingSphere();
    mat.uniforms.uOpacity.value = stormOn ? 0.46 : 0.46;
    mat.uniforms.uCam.value.copy(cam);
  }

  return {
    group, build, update, densityAt,
    setStorm(v) {
      const next = !!v;
      if (next === stormOn) return;
      stormOn = next;
      mat.uniforms.map.value = stormOn ? stormTex : dayTex;
      mat.uniforms.uStorm.value = stormOn ? 1 : 0;
    },
    setLandingClear(v) { landClear = v || null; },
  };
}

export function runwayMaps() {
  const W = 1024, H = 4096;
  const alb = document.createElement("canvas"); alb.width = W; alb.height = H;
  const nrm = document.createElement("canvas"); nrm.width = W; nrm.height = H;
  const rgh = document.createElement("canvas"); rgh.width = W; rgh.height = H;
  const a = alb.getContext("2d"), n = nrm.getContext("2d"), r = rgh.getContext("2d");
  a.fillStyle = "#3a3d42"; a.fillRect(0, 0, W, H);
  a.fillStyle = "#4a4e54"; a.fillRect(36, 0, W - 72, H);
  r.fillStyle = "#b8b8b8"; r.fillRect(0, 0, W, H);
  n.fillStyle = "#8080ff"; n.fillRect(0, 0, W, H);
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * W, y = Math.random() * H, v = 30 + Math.random() * 50;
    a.fillStyle = `rgba(${v},${v},${v + 4},${0.04 + Math.random() * 0.08})`;
    a.fillRect(x, y, 1 + Math.random() * 4, 1 + Math.random() * 2);
    r.fillStyle = `rgba(${140 + Math.random() * 80},${140},${140},.2)`;
    r.fillRect(x, y, 2, 1);
  }
  for (let i = 0; i < 48; i++) {
    const x = 380 + Math.random() * 260, y = Math.random() * H;
    a.fillStyle = "rgba(12,12,14,.28)";
    a.fillRect(x, y, 8 + Math.random() * 18, 80 + Math.random() * 260);
    r.fillStyle = "rgba(90,90,90,.45)";
    r.fillRect(x, y, 10, 90);
  }
  a.fillStyle = "#ecece4";
  a.fillRect(18, 0, 14, H); a.fillRect(W - 32, 0, 14, H);
  for (let y = 420; y < H - 420; y += 160) a.fillRect(W / 2 - 10, y, 20, 84);
  for (const base of [48, H - 48 - 280]) for (let i = 0; i < 8; i++) a.fillRect(90 + i * 108, base, 46, 260);
  a.save(); a.font = "bold 220px 'Arial Narrow', Arial"; a.textAlign = "center"; a.fillStyle = "#f4f4ee";
  a.translate(W / 2, 720); a.scale(1, -1); a.rotate(Math.PI); a.fillText("27", 0, 0); a.restore();
  a.save(); a.font = "bold 220px 'Arial Narrow', Arial"; a.textAlign = "center"; a.fillStyle = "#f4f4ee";
  a.translate(W / 2, H - 720); a.fillText("09", 0, 0); a.restore();
  const mk = (cv, srgb) => {
    const t = new THREE.CanvasTexture(cv);
    t.anisotropy = 8; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: mk(alb, true), normalMap: mk(nrm, false), roughnessMap: mk(rgh, false) };
}

export function islandTextures() {
  const mk = (paint) => {
    const c = document.createElement("canvas"); c.width = c.height = 512;
    paint(c.getContext("2d"), 512);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return t;
  };
  const rock = mk((g, S) => {
    g.fillStyle = "#cfc6b8"; g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 3) {
      const band = 168 + Math.sin(y * 0.11) * 18;
      g.fillStyle = `rgba(${band + 12},${band + 4},${band - 16},0.28)`;
      g.fillRect(0, y, S, 2);
    }
    for (let i = 0; i < 4200; i++) {
      const v = 140 + Math.random() * 70;
      g.fillStyle = `rgba(${v},${v * 0.96},${v * 0.88},${0.18 + Math.random() * 0.28})`;
      g.fillRect(Math.random() * S, Math.random() * S, 2 + Math.random() * 14, 3 + Math.random() * 18);
    }
    g.strokeStyle = "rgba(18,16,14,0.45)"; g.lineWidth = 1.4;
    for (let i = 0; i < 48; i++) {
      g.beginPath(); g.moveTo(Math.random() * S, Math.random() * S);
      g.lineTo(Math.random() * S, Math.random() * S); g.stroke();
    }
  });
  const grass = mk((g, S) => {
    g.fillStyle = "#1c4a1c"; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = `rgba(${18 + Math.random() * 42},${72 + Math.random() * 78},${16 + Math.random() * 28},${0.32})`;
      g.fillRect(Math.random() * S, Math.random() * S, 2 + Math.random() * 7, 3 + Math.random() * 12);
    }
  });
  const sand = mk((g, S) => {
    g.fillStyle = "#e6d0a0"; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) {
      const v = 190 + Math.random() * 40;
      g.fillStyle = `rgba(${v},${v * 0.90},${v * 0.68},${0.22})`;
      g.fillRect(Math.random() * S, Math.random() * S, 2 + Math.random() * 8, 1 + Math.random() * 4);
    }
  });
  return { rock, grass, sand };
}
