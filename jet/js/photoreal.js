// Build 86: photoreal sky domes + PMREM. Loads the three biome equirects and
// the titanium / terrain / armour skins, then builds environment reflections.
import * as THREE from "three";
import { buildProceduralEnv, bakeSkyEquirect } from "./glworld.js?v=205a";

const TEX = {
  skyGolden: new URL("../assets/sky_golden.jpg?v=239", import.meta.url).href,
  skyStorm: new URL("../assets/sky_storm.jpg?v=239", import.meta.url).href,
  skyDay: new URL("../assets/sky_day.jpg?v=239", import.meta.url).href,
  terrain: new URL("../assets/textures/terrain_kauai_albedo.webp?v=239", import.meta.url).href,
  terrainJpg: new URL("../assets/textures/terrain_kauai_albedo.jpg?v=239", import.meta.url).href,
  jet: new URL("../assets/textures/jet_titanium_albedo.webp?v=239", import.meta.url).href,
  jetJpg: new URL("../assets/textures/jet_titanium_albedo.jpg?v=239", import.meta.url).href,
  boss: new URL("../assets/textures/boss_armor_albedo.webp?v=239", import.meta.url).href,
  bossJpg: new URL("../assets/textures/boss_armor_albedo.jpg?v=239", import.meta.url).href,
};

const cache = { ready: null, maps: {}, env: null, skyTex: null, skies: {}, envByKey: {}, skyKey: "golden" };

function loadImage(url, fallback) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (!fallback) { reject(new Error(url)); return; }
      const img2 = new Image();
      img2.crossOrigin = "anonymous";
      img2.onload = () => resolve(img2);
      img2.onerror = () => reject(new Error(fallback));
      img2.src = fallback;
    };
    img.src = url;
  });
}

function canvasFrom(img, size) {
  const c = document.createElement("canvas");
  c.width = size || img.width; c.height = size || img.height;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0, c.width, c.height);
  return { c, g, data: g.getImageData(0, 0, c.width, c.height) };
}

function finishTex(tex, { srgb = false, repeat = false } = {}) {
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Sobel height -> tangent-space normal. RGB = N * 0.5 + 0.5. */
export function sobelNormalFrom(img, strength = 2.4) {
  const { c, data } = canvasFrom(img);
  const W = c.width, H = c.height, src = data.data;
  const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) lum[i] = (0.3 * src[i * 4] + 0.59 * src[i * 4 + 1] + 0.11 * src[i * 4 + 2]) / 255;
  const out = new Uint8Array(W * H * 4);
  const at = (x, y) => lum[((y + H) % H) * W + ((x + W) % W)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * strength, ny = -dy * strength, nz = 1;
    const inv = 1 / Math.hypot(nx, ny, nz);
    nx *= inv; ny *= inv; nz *= inv;
    const k = (y * W + x) * 4;
    out[k] = (nx * 0.5 + 0.5) * 255;
    out[k + 1] = (ny * 0.5 + 0.5) * 255;
    out[k + 2] = (nz * 0.5 + 0.5) * 255;
    out[k + 3] = 255;
  }
  const tex = new THREE.DataTexture(out, W, H, THREE.RGBAFormat);
  tex.flipY = true;
  return finishTex(tex, { repeat: true });
}

/** Roughness from local contrast: seams/rivets stay rough, brushed faces stay tighter. */
export function roughnessFrom(img, base = 0.38, contrast = 0.42) {
  const { c, data } = canvasFrom(img);
  const W = c.width, H = c.height, src = data.data;
  const out = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const l = (0.3 * src[i * 4] + 0.59 * src[i * 4 + 1] + 0.11 * src[i * 4 + 2]) / 255;
    const r = Math.max(0.08, Math.min(0.95, base + (0.55 - l) * contrast));
    const v = r * 255;
    out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v; out[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(out, W, H, THREE.RGBAFormat);
  tex.flipY = true;
  return finishTex(tex, { repeat: true });
}

function albedoTex(img, repeat = false) {
  const t = new THREE.Texture(img);
  t.needsUpdate = true;
  return finishTex(t, { srgb: true, repeat });
}

function healSkyHorizon(img) {
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const W = c.width, H = c.height;
  const data = g.getImageData(0, 0, W, H);
  const px = data.data;
  const rowAvg = (y) => {
    let r = 0, gc = 0, b = 0, n = 0;
    const yy = Math.max(0, Math.min(H - 1, y));
    for (let x = 0; x < W; x += 2) {
      const i = (yy * W + x) * 4; r += px[i]; gc += px[i + 1]; b += px[i + 2]; n++;
    }
    return [r / n, gc / n, b / n];
  };
  // Keep the cloud deck. Wipe only the streaked cloud-base / horizon band into a smooth haze.
  const cloudC = rowAvg(Math.floor(H * 0.34));
  const haze = [
    Math.min(196, cloudC[0] * 0.18 + 118),
    Math.min(214, cloudC[1] * 0.22 + 142),
    Math.min(236, Math.max(cloudC[2], 176) * 0.22 + 168),
  ];
  const sea = [72, 128, 184];
  const yCloud = Math.floor(H * 0.472);
  const yHor = Math.floor(H * 0.505);
  const ySea = Math.min(H - 1, Math.ceil(H * 0.74));
  const blurR = Math.max(12, Math.round(W / 48));
  const src = new Uint8ClampedArray(px);
  const sampleBlur = (x, y) => {
    let r = 0, gc = 0, b = 0, n = 0;
    const yy = Math.max(0, Math.min(H - 1, y));
    for (let dx = -blurR; dx <= blurR; dx += 2) {
      const xx = (x + dx + W) % W;
      const i = (yy * W + xx) * 4;
      r += src[i]; gc += src[i + 1]; b += src[i + 2]; n++;
    }
    return [r / n, gc / n, b / n];
  };
  for (let y = yCloud; y <= ySea; y++) {
    const toHor = Math.max(0, Math.min(1, (y - yCloud) / Math.max(1, yHor - yCloud)));
    const toSea = Math.max(0, Math.min(1, (y - yHor) / Math.max(1, ySea - yHor)));
    const wipe = y < yHor ? (0.22 + 0.78 * toHor) : 1;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const soft = sampleBlur(x, yCloud);
      const hr = haze[0] * (1 - toHor * 0.35) + sea[0] * toHor * 0.18;
      const hg = haze[1] * (1 - toHor * 0.28) + sea[1] * toHor * 0.18;
      const hb = haze[2] * (1 - toHor * 0.18) + sea[2] * toHor * 0.22;
      const tr = hr * (1 - toSea) + sea[0] * toSea;
      const tg = hg * (1 - toSea) + sea[1] * toSea;
      const tb = hb * (1 - toSea) + sea[2] * toSea;
      const keep = 1 - wipe;
      px[i] = src[i] * keep + (soft[0] * 0.18 + tr * 0.82) * wipe;
      px[i + 1] = src[i + 1] * keep + (soft[1] * 0.18 + tg * 0.82) * wipe;
      px[i + 2] = src[i + 2] * keep + (soft[2] * 0.18 + tb * 0.82) * wipe;
    }
  }
  g.putImageData(data, 0, 0);
  return c;
}

function gradeStormSky(img) {
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const W = c.width, H = c.height;
  const data = g.getImageData(0, 0, W, H);
  const px = data.data;
  for (let y = 0; y < H; y++) {
    const v = y / Math.max(1, H - 1);
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      let r = px[i], gc = px[i + 1], b = px[i + 2];
      const lum = 0.30 * r + 0.59 * gc + 0.11 * b;
      const lightning = lum > 168 && b > r + 8 && b > 150;
      if (lightning) {
        px[i] = Math.min(255, r * 0.92 + 18);
        px[i + 1] = Math.min(255, gc * 0.96 + 22);
        px[i + 2] = Math.min(255, b * 1.04 + 28);
        continue;
      }
      const orange = r > b + 10 && r > 58;
      const warm = r > b + 4 && gc > b - 4;
      if (orange || warm) {
        const k = orange ? 0.96 : 0.82;
        const slateR = 14 + lum * 0.16;
        const slateG = 22 + lum * 0.20;
        const slateB = 36 + lum * 0.28;
        r = r * (1 - k) + slateR * k;
        gc = gc * (1 - k) + slateG * k;
        b = b * (1 - k) + slateB * k;
      }
      const dark = v < 0.42 ? 0.78 : v < 0.58 ? 0.84 : 0.70;
      r = r * dark + 8;
      gc = gc * dark + 12;
      b = b * dark + 20;
      px[i] = Math.max(0, Math.min(255, r));
      px[i + 1] = Math.max(0, Math.min(255, gc));
      px[i + 2] = Math.max(0, Math.min(255, b));
    }
  }
  g.putImageData(data, 0, 0);
  return c;
}

function gradeDaySky(img) {
  const healed = healSkyHorizon(img);
  const c = document.createElement("canvas");
  c.width = healed.width; c.height = healed.height;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(healed, 0, 0);
  const W = c.width, H = c.height;
  const data = g.getImageData(0, 0, W, H);
  const px = data.data;
  const lumAt = (x, y) => {
    const xx = Math.max(0, Math.min(W - 1, x)), yy = Math.max(0, Math.min(H - 1, y));
    const i = (yy * W + xx) * 4;
    return 0.30 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2];
  };
  const sunX = W * 0.72, sunY = H * 0.38;
  for (let y = 0; y < H; y++) {
    const v = y / Math.max(1, H - 1);
    if (v > 0.58) continue;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      let r = px[i], gc = px[i + 1], b = px[i + 2];
      const lum = 0.30 * r + 0.59 * gc + 0.11 * b;
      const cloud = lum > 132 && r > 108 && gc > 108;
      if (cloud) {
        const edge = Math.max(0, lum - lumAt(x + 2, y)) + Math.max(0, lum - lumAt(x - 2, y)) + Math.max(0, lum - lumAt(x, y + 2)) + Math.max(0, lum - lumAt(x, y - 2));
        const rim = Math.min(1, edge / 28);
        const k = 0.28 + rim * 0.52;
        r = r * (1 - k) + 255 * k;
        gc = gc * (1 - k) + 222 * k;
        b = b * (1 - k) + 148 * k;
      }
      const dx = (x - sunX) / W, dy = (y - sunY) / H;
      const ang = Math.atan2(dy, dx);
      const dist = Math.hypot(dx * 1.15, dy);
      const ray = Math.pow(Math.max(0, 0.5 + 0.5 * Math.sin(ang * 11.0 + dist * 8.0)), 4.2);
      const shaft = ray * Math.max(0, 1 - dist * 1.55) * (v < 0.5 ? 1 : 0.35);
      r = Math.min(255, r + shaft * 28);
      gc = Math.min(255, gc + shaft * 18);
      b = Math.min(255, b + shaft * 6);
      px[i] = r; px[i + 1] = gc; px[i + 2] = b;
    }
  }
  g.putImageData(data, 0, 0);
  return c;
}

function skyTextureFrom(img, heal = true, storm = false, day = false) {
  const graded = storm ? healSkyHorizon(gradeStormSky(img)) : day ? gradeDaySky(img) : healSkyHorizon(img);
  const canvas = storm || heal || day;
  const t = canvas ? new THREE.CanvasTexture(graded) : new THREE.Texture(graded);
  t.needsUpdate = true;
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function skyKeyForMood({ title = false, time = "day", weather = "clear", biomeId = "", carrier = false, sceneId = "" } = {}) {
  if (title) return "golden";
  if (sceneId === "carrier" || carrier || weather === "storm") return "storm";
  if (time === "night") return "night";
  if (sceneId === "city" || biomeId === "city") return "day";
  if (sceneId === "desert" || biomeId === "oasis" || biomeId === "desert") return "golden";
  if (sceneId === "island" || biomeId === "tropical" || time === "day") return "day";
  if (time === "dawn") return "golden";
  return "day";
}

export async function loadPhotoreal() {
  if (cache.ready) return cache.ready;
  cache.ready = (async () => {
    const jobs = [
      ["golden", TEX.skyGolden],
      ["storm", TEX.skyStorm],
      ["day", TEX.skyDay],
    ];
    await Promise.all(jobs.map(async ([key, url]) => {
      try {
        const img = await loadImage(url);
        cache.skies[key] = skyTextureFrom(img, true, key === "storm", key === "day");
      } catch (e) { console.warn("sky load", key, e); }
    }));
    cache.skyTex = cache.skies.golden || cache.skies.day || cache.skies.storm || null;
    try {
      const jetImg = await loadImage(TEX.jet, TEX.jetJpg);
      cache.maps.jet = { map: albedoTex(jetImg, true), normalMap: sobelNormalFrom(jetImg, 2.1), roughnessMap: roughnessFrom(jetImg, 0.36, 0.48) };
    } catch (e) { console.warn("jet skin", e); cache.maps.jet = null; }
    try {
      const terrImg = await loadImage(TEX.terrain, TEX.terrainJpg);
      cache.maps.terrain = { map: albedoTex(terrImg, true), normalMap: sobelNormalFrom(terrImg, 1.8), roughnessMap: roughnessFrom(terrImg, 0.82, 0.22) };
    } catch (e) { cache.maps.terrain = null; }
    try {
      const bossImg = await loadImage(TEX.boss, TEX.bossJpg);
      cache.maps.boss = { map: albedoTex(bossImg, true), normalMap: sobelNormalFrom(bossImg, 2.4), roughnessMap: roughnessFrom(bossImg, 0.34, 0.4) };
    } catch (e) { cache.maps.boss = null; }
    return cache;
  })();
  return cache.ready;
}

export function photorealMaps() { return cache.maps; }
export function photorealSky(key) {
  if (key === "night") return null;
  return (key && cache.skies[key]) || cache.skyTex;
}
export function photorealEnv() { return cache.env; }
export function photorealSkyKey() { return cache.skyKey; }

function halfFloatOk(renderer) {
  try {
    const gl = renderer?.getContext?.();
    if (!gl) return false;
    if (renderer.capabilities?.isWebGL2) return true;
    return !!(gl.getExtension("OES_texture_half_float") || gl.getExtension("EXT_color_buffer_half_float"));
  } catch { return false; }
}

function safePmrem(renderer, tex) {
  if (!renderer || !tex) return tex || null;
  if (!halfFloatOk(renderer)) return tex;
  let pm = null;
  try {
    pm = new THREE.PMREMGenerator(renderer);
    pm.compileEquirectangularShader();
    const env = pm.fromEquirectangular(tex).texture;
    return env || tex;
  } catch (e) {
    console.warn("PMREM fallback", e);
    return tex;
  } finally {
    try { pm?.dispose?.(); } catch { /* ignore */ }
  }
}

export function buildEnvFromSky(renderer, opts = {}) {
  const key = opts.key || cache.skyKey || "golden";
  if (cache.envByKey[key] && !opts.force) {
    cache.env = cache.envByKey[key];
    cache.skyTex = cache.skies[key] || cache.skyTex;
    cache.skyKey = key;
    return cache.env;
  }
  const photo = cache.skies[key] || cache.skies.golden || cache.skies.day || cache.skies.storm;
  if (photo && renderer) {
    const env = safePmrem(renderer, photo);
    if (env) {
      cache.envByKey[key] = env;
      cache.env = env;
      cache.skyTex = photo;
      cache.skyKey = key;
      return env;
    }
  }
  if (cache.env && !opts.force) return cache.env;
  try {
    cache.skyTex = bakeSkyEquirect(opts);
    cache.env = safePmrem(renderer, cache.skyTex) || cache.skyTex;
    return cache.env;
  } catch (e) { console.warn("baked sky env", e); }
  try {
    cache.env = buildProceduralEnv(renderer, opts);
    return cache.env;
  } catch (e) { console.warn("procedural env", e); }
  return cache.env;
}

export function setPhotorealEnv(env) { cache.env = env; }

/** Object-space triplanar sample so lofted meshes without UVs still show the photo skin. */
export function patchTriplanar(mat, maps, opts = {}) {
  if (!mat || !maps || mat.userData.triplanar) return mat;
  mat.userData.triplanar = true;
  const scale = opts.scale ?? 0.18;
  const nScale = opts.normalScale ?? 1.15;
  const mixK = opts.mix ?? 0.92;
  mat.map = maps.map;
  mat.normalMap = maps.normalMap;
  mat.roughnessMap = maps.roughnessMap;
  if (mat.normalScale) mat.normalScale.set(nScale, nScale);
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, renderer) => {
    if (prev) prev(sh, renderer);
    sh.uniforms.uTriS = { value: scale };
    sh.uniforms.uTriK = { value: mixK };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTriP; varying vec3 vTriN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTriP = transformed; vTriN = objectNormal;");
    const tri = `
      varying vec3 vTriP; varying vec3 vTriN; uniform float uTriS; uniform float uTriK;
      vec3 triBlend(vec3 n){ vec3 b = abs(n); b = pow(b, vec3(4.0)); return b / max(1e-4, b.x + b.y + b.z); }
      vec4 triSample(sampler2D t, vec3 p, vec3 n){
        vec3 b = triBlend(n);
        return texture2D(t, p.zy) * b.x + texture2D(t, p.xz) * b.y + texture2D(t, p.xy) * b.z;
      }
    `;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + tri)
      .replace("#include <map_fragment>", `
        #ifdef USE_MAP
          vec4 sampledDiffuseColor = triSample(map, vTriP * uTriS, normalize(vTriN));
          diffuseColor *= mix(vec4(1.0), sampledDiffuseColor, uTriK);
        #endif
      `)
      .replace("#include <roughnessmap_fragment>", `
        float roughnessFactor = roughness;
        #ifdef USE_ROUGHNESSMAP
          roughnessFactor *= triSample(roughnessMap, vTriP * uTriS, normalize(vTriN)).g;
        #endif
      `)
      .replace("#include <normal_fragment_maps>", `
        #ifdef USE_NORMALMAP
          vec3 nTex = triSample(normalMap, vTriP * uTriS, normalize(vTriN)).xyz * 2.0 - 1.0;
          normal = normalize(normal + nTex * 0.55);
        #endif
      `);
  };
  const pk = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => "";
  mat.customProgramCacheKey = () => pk() + "|tri75";
  mat.needsUpdate = true;
  return mat;
}

function satinPanelMaps() {
  if (cache.maps.satin) return cache.maps.satin;
  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#2a3038";
  g.fillRect(0, 0, S, S);
  g.strokeStyle = "rgba(18,22,26,0.55)";
  g.lineWidth = 1.6;
  for (let i = 0; i <= 8; i++) {
    const p = (i / 8) * S + 0.5;
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(S, p); g.stroke();
  }
  g.strokeStyle = "rgba(210,218,226,0.10)";
  g.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    const p = (i / 8) * S + 2.4;
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(S, p); g.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  cache.maps.satin = { map };
  return cache.maps.satin;
}

export function applyJetSkin(root, env) {
  if (!root) return;
  const maps = satinPanelMaps();
  root.traverse((o) => {
    if (!o.isMesh || !o.material || o.material.transparent) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial) continue;
      if (m.userData.skipSkin) continue;
      m.metalness = 0.62;
      m.roughness = 0.34;
      m.envMapIntensity = 1.12;
      m.normalMap = null;
      m.roughnessMap = null;
      m.bumpMap = null;
      m.map = maps.map;
      if (m.color && !m.userData.stealthTint) { m.color.setHex(0x2a3038); m.userData.stealthTint = 1; }
      if (m.clearcoat != null) { m.clearcoat = 0.18; m.clearcoatRoughness = 0.38; }
      if (env) m.envMap = env;
      m.needsUpdate = true;
    }
  });
}

export function applyBossSkin(root, env) {
  const maps = cache.maps.boss;
  if (!root || !maps) return;
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m.isMeshStandardMaterial) continue;
      m.metalness = 0.82;
      m.envMapIntensity = 1.7;
      if (env) m.envMap = env;
      patchTriplanar(m, maps, { scale: 0.085, mix: 0.95, normalScale: 1.6 });
    }
  });
}

export function applyTerrainSkin(materials, env) {
  const maps = cache.maps.terrain;
  if (!maps) return;
  for (const m of materials || []) {
    if (!m) continue;
    m.map = maps.map;
    m.normalMap = maps.normalMap;
    m.roughnessMap = maps.roughnessMap;
    m.roughness = 0.86;
    m.metalness = 0.04;
    m.bumpMap = null;
    if (m.normalScale) m.normalScale.set(1.35, 1.35);
    if (env) { m.envMap = env; m.envMapIntensity = 0.35; }
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, renderer) => {
      if (prev) prev(sh, renderer);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vElev; varying vec3 vWPos;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvElev = transformed.y; vWPos = (modelMatrix * vec4(transformed,1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vElev; varying vec3 vWPos;")
        .replace("#include <map_fragment>", `
          #ifdef USE_MAP
            vec4 sampledDiffuseColor = texture2D(map, vMapUv);
            float coast = 1.0 - smoothstep(1.5, 18.0, vElev);
            float rock = smoothstep(90.0, 280.0, vElev);
            vec3 sand = vec3(0.24, 0.23, 0.20);
            vec3 basalt = vec3(0.28, 0.26, 0.24);
            sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, sand, coast * 0.55);
            sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, mix(sampledDiffuseColor.rgb, basalt, 0.55), rock);
            diffuseColor *= sampledDiffuseColor;
          #endif
        `)
        .replace("#include <fog_fragment>", `
          #ifdef USE_FOG
            float dist = length(vWPos - cameraPosition);
            float aerial = 1.0 - exp(-dist * 0.000055);
            vec3 haze = vec3(0.72, 0.83, 0.93);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, clamp(aerial, 0.0, 0.62));
          #endif
          #include <fog_fragment>
        `);
    };
    m.customProgramCacheKey = () => "terrain-kauai-95";
    m.needsUpdate = true;
  }
}

export function applyEnvToScene(scene, env) {
  if (!scene || !env) return;
  scene.environment = env;
  scene.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
        m.envMap = env;
        m.needsUpdate = true;
      }
    }
  });
}
