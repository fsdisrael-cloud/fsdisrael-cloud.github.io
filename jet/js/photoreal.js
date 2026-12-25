// Build 75: photoreal PBR pipeline. Loads the golden-hour sky, Kauai terrain,
// titanium jet skin and dreadnought armour, then auto-generates Sobel normal
// and roughness maps. The sky also feeds PMREM so metal reflects real clouds.
import * as THREE from "three";

const TEX = {
  sky: new URL("../assets/textures/sky_golden_equirect.webp?v=75", import.meta.url).href,
  skyJpg: new URL("../assets/textures/sky_golden_equirect.jpg?v=75", import.meta.url).href,
  terrain: new URL("../assets/textures/terrain_kauai_albedo.webp?v=75", import.meta.url).href,
  terrainJpg: new URL("../assets/textures/terrain_kauai_albedo.jpg?v=75", import.meta.url).href,
  jet: new URL("../assets/textures/jet_titanium_albedo.webp?v=75", import.meta.url).href,
  jetJpg: new URL("../assets/textures/jet_titanium_albedo.jpg?v=75", import.meta.url).href,
  boss: new URL("../assets/textures/boss_armor_albedo.webp?v=75", import.meta.url).href,
  bossJpg: new URL("../assets/textures/boss_armor_albedo.jpg?v=75", import.meta.url).href,
};

const cache = { ready: null, maps: {}, env: null, skyTex: null };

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

export async function loadPhotoreal() {
  if (cache.ready) return cache.ready;
  cache.ready = (async () => {
    const [sky, terrain, jet, boss] = await Promise.all([
      loadImage(TEX.sky, TEX.skyJpg),
      loadImage(TEX.terrain, TEX.terrainJpg),
      loadImage(TEX.jet, TEX.jetJpg),
      loadImage(TEX.boss, TEX.bossJpg),
    ]);
    cache.skyTex = albedoTex(sky, false);
    cache.skyTex.mapping = THREE.EquirectangularReflectionMapping;
    cache.maps.terrain = { map: albedoTex(terrain, true), normalMap: sobelNormalFrom(terrain, 3.1), roughnessMap: roughnessFrom(terrain, 0.72, 0.28) };
    cache.maps.jet = { map: albedoTex(jet, true), normalMap: sobelNormalFrom(jet, 2.6), roughnessMap: roughnessFrom(jet, 0.28, 0.38) };
    cache.maps.boss = { map: albedoTex(boss, true), normalMap: sobelNormalFrom(boss, 3.4), roughnessMap: roughnessFrom(boss, 0.42, 0.4) };
    cache.maps.terrain.map.repeat.set(7, 7);
    cache.maps.terrain.normalMap.repeat.set(7, 7);
    cache.maps.terrain.roughnessMap.repeat.set(7, 7);
    cache.maps.jet.map.repeat.set(2.4, 2.4);
    cache.maps.jet.normalMap.repeat.set(2.4, 2.4);
    cache.maps.jet.roughnessMap.repeat.set(2.4, 2.4);
    cache.maps.boss.map.repeat.set(3.2, 3.2);
    cache.maps.boss.normalMap.repeat.set(3.2, 3.2);
    cache.maps.boss.roughnessMap.repeat.set(3.2, 3.2);
    return cache;
  })();
  return cache.ready;
}

export function photorealMaps() { return cache.maps; }
export function photorealSky() { return cache.skyTex; }
export function photorealEnv() { return cache.env; }

export function buildEnvFromSky(renderer) {
  if (cache.env) return cache.env;
  if (!cache.skyTex) return null;
  const pm = new THREE.PMREMGenerator(renderer);
  pm.compileEquirectangularShader();
  cache.env = pm.fromEquirectangular(cache.skyTex).texture;
  pm.dispose();
  return cache.env;
}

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

export function applyJetSkin(root, env) {
  const maps = cache.maps.jet;
  if (!root || !maps) return;
  root.traverse((o) => {
    if (!o.isMesh || !o.material || o.material.transparent) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial) continue;
      if (m.userData.skipSkin) continue;
      m.metalness = Math.max(m.metalness ?? 0.7, 0.86);
      m.envMapIntensity = 1.55;
      if (env) m.envMap = env;
      patchTriplanar(m, maps, { scale: 0.22, mix: 0.88, normalScale: 1.25 });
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
            vec3 sand = vec3(0.76, 0.68, 0.48);
            vec3 basalt = vec3(0.28, 0.26, 0.24);
            sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, sand, coast * 0.72);
            sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, mix(sampledDiffuseColor.rgb, basalt, 0.55), rock);
            diffuseColor *= sampledDiffuseColor;
          #endif
        `)
        .replace("#include <fog_fragment>", `
          #ifdef USE_FOG
            float dist = length(vWPos - cameraPosition);
            float aerial = 1.0 - exp(-dist * 0.000055);
            vec3 haze = vec3(0.78, 0.70, 0.58);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, clamp(aerial, 0.0, 0.62));
          #endif
          #include <fog_fragment>
        `);
    };
    m.customProgramCacheKey = () => "terrain-kauai-75";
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
