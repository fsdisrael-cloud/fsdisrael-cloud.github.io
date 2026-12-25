// Build 78: GL atmosphere helpers — procedural HDR env, volumetric cloud banks, breathing fog.
import * as THREE from "three";
import { FX } from "./tex.js?v=78";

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
  if (!dayish) return new THREE.Color(0xc9a888);
  return new THREE.Color(0xa8cce4);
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
  const pm = new THREE.PMREMGenerator(renderer);
  pm.compileEquirectangularShader();
  const env = pm.fromEquirectangular(tex).texture;
  pm.dispose();
  tex.dispose();
  return env;
}

function cloudMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, side: THREE.FrontSide, fog: false,
    uniforms: {
      uTime: FX.time,
      uSunD: FX.sunDir,
      uSunC: FX.sunCol,
      uStorm: { value: 0 },
      uCam: { value: new THREE.Vector3() },
    },
    vertexShader: `
      varying vec3 vWP; varying vec3 vN; varying vec2 vUv; varying vec3 vLocal;
      void main(){
        vUv = uv; vLocal = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      varying vec3 vWP; varying vec3 vN; varying vec2 vUv; varying vec3 vLocal;
      uniform float uTime, uStorm; uniform vec3 uSunD, uSunC, uCam;
      ${NOISE}
      void main(){
        vec3 V = normalize(uCam - vWP);
        vec3 L = normalize(uSunD);
        vec3 p = vWP * 0.0036 + vec3(uTime * 0.012, 0.0, uTime * 0.007);
        float dens = fbm3(p) * 0.62 + fbm3(p * 2.3 + 4.2) * 0.38;
        float shell = 1.0 - length(vLocal) * 0.62;
        float bite = n3(p * 3.1 + 2.7);
        dens = smoothstep(0.22, 0.58, dens * 0.72 + shell * 0.46 - bite * 0.12);
        dens *= smoothstep(0.0, 0.22, shell);
        if (dens < 0.03) discard;
        float wrap = clamp(dot(normalize(vN), L) * 0.35 + 0.65, 0.0, 1.0);
        float under = smoothstep(-0.35, 0.55, vN.y);
        vec3 ivory = mix(vec3(0.86, 0.91, 0.98), vec3(1.0, 0.99, 0.96), wrap);
        vec3 slate = mix(vec3(0.46, 0.56, 0.70), vec3(0.92, 0.78, 0.62), wrap);
        vec3 base = mix(ivory, slate, uStorm);
        float scatter = 0.78 + 0.22 * wrap;
        vec3 col = base * scatter * mix(0.90, 1.08, under);
        col = max(col, mix(vec3(0.78, 0.84, 0.92), vec3(0.42, 0.50, 0.62), uStorm));
        float rim = pow(1.0 - abs(dot(normalize(vN), V)), 1.8);
        col += mix(vec3(0.72, 0.84, 1.0), uSunC, 0.45) * rim * (0.28 + 0.22 * (1.0 - uStorm));
        col += uSunC * pow(max(dot(-V, L), 0.0), 2.0) * rim * (0.35 + 0.45 * uStorm);
        float dist = length(vWP - uCam);
        float fade = smoothstep(24.0, 140.0, dist) * (1.0 - smoothstep(12000.0, 18000.0, dist));
        float alpha = smoothstep(0.03, 0.48, dens) * mix(0.70, 0.78, uStorm) * fade;
        gl_FragColor = vec4(col, alpha);
      }`,
  });
}

export function createVolumetricClouds(scene) {
  const mat = cloudMaterial();
  const group = new THREE.Group();
  group.frustumCulled = false;
  scene.add(group);
  const geo = new THREE.SphereGeometry(1, 14, 10);
  {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const n = Math.sin(x * 7.1 + z * 3.3) * 0.08 + Math.sin(y * 9.4 + x * 4.2) * 0.06 + Math.cos(z * 11.0 - y * 5.5) * 0.05;
      const k = 1 + n;
      pos.setXYZ(i, x * k, y * (0.92 + n * 0.6), z * k);
    }
    geo.computeVertexNormals();
  }
  const MAX = 36;
  let banks = [];

  function clear() {
    while (group.children.length) {
      const o = group.children.pop();
      o.geometry = null;
    }
    banks = [];
  }

  function addBank(b) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(b.cx, b.cy, b.cz);
    mesh.scale.set(b.sx, b.sy, b.sz);
    mesh.rotation.y = b.ph;
    mesh.renderOrder = 3;
    mesh.frustumCulled = false;
    group.add(mesh);
    b.mesh = mesh;
    banks.push(b);
  }

  function build(count, center, half, storm, seed) {
    clear();
    mat.uniforms.uStorm.value = storm ? 1 : 0;
    let s = seed || 78;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const n = Math.min(MAX - 8, Math.max(20, count));
    for (let i = 0; i < n; i++) {
      addBank({
        cx: center.x + (rnd() * 2 - 1) * half * 1.05,
        cz: center.z + (rnd() * 2 - 1) * half * 1.05,
        cy: (storm ? 300 : 360) + rnd() * 240,
        sx: 240 + rnd() * 220, sy: 140 + rnd() * 120, sz: 210 + rnd() * 200,
        ph: rnd() * 6.28,
      });
    }
    const lowN = storm ? 8 : 6;
    for (let i = 0; i < lowN && banks.length < MAX; i++) {
      addBank({
        cx: center.x + (rnd() * 2 - 1) * half * 0.8,
        cz: center.z + (rnd() * 2 - 1) * half * 0.8,
        cy: 230 + rnd() * 180,
        sx: 220 + rnd() * 140, sy: 90 + rnd() * 50, sz: 180 + rnd() * 120,
        ph: rnd() * 6.28,
      });
    }
  }

  function densityAt(p) {
    let m = 0;
    for (const b of banks) {
      const dx = (p.x - b.mesh.position.x - group.position.x) / b.sx;
      const dy = (p.y - b.mesh.position.y) / b.sy;
      const dz = (p.z - b.mesh.position.z - group.position.z) / b.sz;
      const q = dx * dx + dy * dy + dz * dz;
      if (q < 1) m = Math.max(m, 1 - q);
    }
    return Math.min(1, m * 1.35);
  }

  function update(dt, cam) {
    mat.uniforms.uCam.value.copy(cam);
    group.position.x += dt * 9.5;
    group.position.z += dt * 3.8;
    const t = FX.time.value;
    const span = 5200;
    for (const b of banks) {
      let wx = b.cx + group.position.x;
      let wz = b.cz + group.position.z;
      if (wx - cam.x > span) b.cx -= span * 2;
      else if (cam.x - wx > span) b.cx += span * 2;
      if (wz - cam.z > span) b.cz -= span * 2;
      else if (cam.z - wz > span) b.cz += span * 2;
      b.mesh.position.x = b.cx;
      b.mesh.position.z = b.cz;
      b.mesh.position.y = b.cy + Math.sin(t * 0.18 + b.ph) * 8.5;
      const k = 1 + Math.sin(t * 0.11 + b.ph) * 0.04;
      b.mesh.scale.set(b.sx * k, b.sy * (1 + (k - 1) * 0.5), b.sz * k);
    }
  }

  return { group, build, update, densityAt, setStorm(v) { mat.uniforms.uStorm.value = v ? 1 : 0; }, material: mat };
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
    g.fillStyle = "#5a4a3a"; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2400; i++) {
      const v = 60 + Math.random() * 70;
      g.fillStyle = `rgba(${v},${v * 0.86},${v * 0.68},${0.18 + Math.random() * 0.3})`;
      g.fillRect(Math.random() * S, Math.random() * S, 2 + Math.random() * 10, 2 + Math.random() * 8);
    }
  });
  const grass = mk((g, S) => {
    g.fillStyle = "#2f5a28"; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2800; i++) {
      g.fillStyle = `rgba(${30 + Math.random() * 50},${80 + Math.random() * 70},${28 + Math.random() * 30},${0.25})`;
      g.fillRect(Math.random() * S, Math.random() * S, 2 + Math.random() * 6, 3 + Math.random() * 10);
    }
  });
  return { rock, grass };
}
