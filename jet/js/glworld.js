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
      const fall = Math.pow(radial, 1.55);
      let dens = fall * (0.38 + 0.92 * n) * (0.62 + 0.5 * n2);
      dens = Math.max(0, dens - (storm ? 0.01 : 0.04));
      dens *= radial * radial * (0.85 + 0.3 * n);
      if (storm) dens = Math.min(1, dens * 1.18);
      const top = 1 - y / (S - 1);
      const cream = storm ? [0.78, 0.74, 0.70] : [1.0, 0.98, 0.94];
      const under = storm ? [0.22, 0.30, 0.42] : [0.62, 0.74, 0.86];
      const rim = storm ? [1.0, 0.72, 0.42] : [0.86, 0.93, 1.0];
      const k = Math.min(1, top * 0.72 + n * 0.28);
      let cr = under[0] + (cream[0] - under[0]) * k;
      let cg = under[1] + (cream[1] - under[1]) * k;
      let cb = under[2] + (cream[2] - under[2]) * k;
      const edge = Math.pow(Math.max(0, r - 0.28), 1.4) * fall;
      cr += (rim[0] - cr) * edge * (storm ? 0.55 : 0.22);
      cg += (rim[1] - cg) * edge * (storm ? 0.42 : 0.18);
      cb += (rim[2] - cb) * edge * (storm ? 0.18 : 0.12);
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
  group.frustumCulled = false;
  scene.add(group);
  const MAX = 36;
  let banks = [];
  let stormOn = false;

  function clear() {
    while (group.children.length) group.remove(group.children[0]);
    banks = [];
  }

  function addBank(b) {
    const bank = new THREE.Group();
    bank.position.set(b.cx, b.cy, b.cz);
    bank.frustumCulled = false;
    const puffs = 5 + Math.floor((b.ph * 10) % 5);
    const mat = new THREE.SpriteMaterial({
      map: stormOn ? stormTex : dayTex,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
        opacity: stormOn ? 0.98 : 0.92,
    });
    b.mat = mat;
    b.sprites = [];
    for (let i = 0; i < puffs; i++) {
      const sp = new THREE.Sprite(mat);
      const ang = b.ph + i * 2.15;
      const rad = (i === 0 ? 0.04 : 0.28 + (i % 3) * 0.12) * b.sx;
      sp.position.set(Math.cos(ang) * rad, ((i % 3) - 1) * b.sy * 0.16, Math.sin(ang * 1.3) * rad * 0.72);
      const sc = (i === 0 ? 1.05 : 0.62 + (i % 4) * 0.1) * Math.max(b.sx, b.sz) * 0.92;
      sp.scale.set(sc * (1.05 + (i % 2) * 0.12), sc * (0.62 + (i % 3) * 0.06), 1);
      sp.material.rotation = b.ph + i * 0.7;
      sp.renderOrder = 3;
      sp.frustumCulled = false;
      bank.add(sp);
      b.sprites.push(sp);
    }
    group.add(bank);
    b.mesh = bank;
    banks.push(b);
  }

  function build(count, center, half, storm, seed) {
    clear();
    stormOn = !!storm;
    let s = seed || 78;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const n = Math.min(MAX - 8, Math.max(20, count));
    for (let i = 0; i < n; i++) {
      addBank({
        cx: center.x + (rnd() * 2 - 1) * half * 1.05,
        cz: center.z + (rnd() * 2 - 1) * half * 1.05,
        cy: (storm ? 250 : 360) + rnd() * 240,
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
      b.mesh.scale.set(k, 1 + (k - 1) * 0.5, k);
      const dist = Math.hypot(wx - cam.x, b.mesh.position.y - cam.y, wz - cam.z);
      const fade = Math.max(0, Math.min(1, (dist - 40) / 160)) * (1 - Math.max(0, Math.min(1, (dist - 14000) / 4000)));
      if (b.mat) b.mat.opacity = (stormOn ? 0.96 : 0.86) * fade;
    }
  }

  return {
    group, build, update, densityAt,
    setStorm(v) {
      const next = !!v;
      if (next === stormOn) return;
      stormOn = next;
      const map = stormOn ? stormTex : dayTex;
      for (const b of banks) if (b.mat) { b.mat.map = map; b.mat.needsUpdate = true; }
    },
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
