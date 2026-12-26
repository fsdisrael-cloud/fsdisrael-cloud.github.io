// Real-world terrain: Esri World Imagery satellite tiles + AWS Terrarium elevation,
// stitched in Web-Mercator, colour-graded for the Ubu look. Procedural fallback offline.
// Adapted from /workspace/jet-game/js/terrain.js (copied, then extended).
import * as THREE from "three";

const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile";
const TERRARIUM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium";
const R = 6378137;
const HALF = Math.PI * R;
export const ATTRIBUTION = "Imagery © Esri, Maxar, Earthstar Geographics · Elevation: Mapzen/AWS Terrain Tiles";

function merc(lon, lat) {
  return { x: (R * lon * Math.PI) / 180, y: R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) };
}
function tileSize(z) { return (2 * HALF) / 2 ** z; }

function loadImg(url, timeout = 9000) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const t = setTimeout(() => { img.src = ""; reject(new Error("timeout")); }, timeout);
    img.onload = () => { clearTimeout(t); resolve(img); };
    img.onerror = () => { clearTimeout(t); reject(new Error(url)); };
    img.src = url;
  });
}

async function mosaic(urlFn, z, mxA, mxB, myBot, myTop, px = 256, fill = null) {
  const ts = tileSize(z);
  const tx0 = Math.floor((mxA + HALF) / ts), tx1 = Math.floor((mxB - 1 + HALF) / ts);
  const ty0 = Math.floor((HALF - myTop) / ts), ty1 = Math.floor((HALF - myBot - 1) / ts);
  const nx = tx1 - tx0 + 1, ny = ty1 - ty0 + 1;
  const c = document.createElement("canvas");
  c.width = nx * px; c.height = ny * px;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(0, 0, c.width, c.height); } // Jet: a missing imagery tile blends in instead of showing black
  let ok = 0;
  const jobs = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    jobs.push(loadImg(urlFn(z, tx0 + i, ty0 + j)).then((img) => { ctx.drawImage(img, i * px, j * px, px, px); ok++; }).catch(() => {}));
  }
  await Promise.all(jobs);
  // mercator bounds of the mosaic canvas
  const bx0 = tx0 * ts - HALF, by0 = HALF - ty0 * ts;
  return { canvas: c, ctx, ok, total: nx * ny, bx0, by0, ts, px, nx, ny };
}

function elevSampler(m) {
  if (!m || m.ok < m.total) return null;
  const data = m.ctx.getImageData(0, 0, m.canvas.width, m.canvas.height).data;
  const W = m.canvas.width, H = m.canvas.height;
  const scale = m.px / m.ts;
  const val = (ix, iy) => {
    ix = Math.max(0, Math.min(W - 1, ix)); iy = Math.max(0, Math.min(H - 1, iy));
    const k = (iy * W + ix) * 4;
    return data[k] * 256 + data[k + 1] + data[k + 2] / 256 - 32768;
  };
  return (mx, my) => {
    const fx = (mx - m.bx0) * scale - 0.5, fy = (m.by0 - my) * scale - 0.5;
    const ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy;
    const a = val(ix, iy), b = val(ix + 1, iy), c = val(ix, iy + 1), d = val(ix + 1, iy + 1);
    return (a * (1 - ax) + b * ax) * (1 - ay) + (c * (1 - ax) + d * ax) * ay;
  };
}

// Crop a mosaic into a texture canvas for exact bounds + Ubu grade (saturation/contrast lift)
function gradeCrop(m, mxA, mxB, myBot, myTop, size) {
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  const scale = m.px / m.ts;
  const sx = (mxA - m.bx0) * scale, sy = (m.by0 - myTop) * scale;
  const sw = (mxB - mxA) * scale, sh = (myTop - myBot) * scale;
  ctx.drawImage(m.canvas, sx, sy, sw, sh, 0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    r = l + (r - l) * 1.28; g = l + (g - l) * 1.12; b = l + (b - l) * 1.22;
    r = 255 * Math.pow(Math.max(0, r) / 255, 0.68); g = 255 * Math.pow(Math.max(0, g) / 255, 0.78); b = 255 * Math.pow(Math.max(0, b) / 255, 0.66);
    r = (r - 128) * 1.18 + 152; g = (g - 128) * 1.06 + 138; b = (b - 128) * 1.16 + 148;
    const waterish = b > r * 1.08 && b > g * 0.92 && b > 70;
    if (waterish) { r = r * 0.55 + 18; g = g * 0.72 + 48; b = Math.min(255, b * 0.92 + 62); }
    else if (g > r * 1.08 && g > b) { r = r * 0.92 + 18; g = g * 0.86 + 10; b = b * 0.9 + 8; }
    d[i] = Math.max(0, Math.min(255, r)); d[i + 1] = Math.max(0, Math.min(255, g)); d[i + 2] = Math.max(0, Math.min(255, b));
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function proceduralCanvas(size, seed) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, size, size);
  sky.addColorStop(0, "#063044"); sky.addColorStop(0.28, "#0d6a78"); sky.addColorStop(0.42, "#d2b06a"); sky.addColorStop(0.55, "#2f6a32"); sky.addColorStop(1, "#3a2a22");
  g.fillStyle = sky; g.fillRect(0, 0, size, size);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const forest = ["#1f5a28", "#2d7430", "#3a8434", "#184820", "#4a8a38"];
  const rock = ["#5a4034", "#6e4c3a", "#4a342c", "#7a5844", "#3e2c26"];
  const sand = ["#e0c27a", "#d4b068", "#c8a45c"];
  for (let i = 0; i < 420; i++) {
    const x = size * 0.34 + rnd() * size * 0.66, y = rnd() * size;
    g.fillStyle = forest[i % forest.length];
    g.globalAlpha = 0.55 + rnd() * 0.4;
    g.beginPath(); g.ellipse(x, y, 18 + rnd() * 70, 12 + rnd() * 46, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 180; i++) {
    g.fillStyle = rock[i % rock.length];
    g.save(); g.translate(size * 0.4 + rnd() * size * 0.58, rnd() * size); g.rotate(rnd() * 3);
    g.fillRect(-20, -10, 24 + rnd() * 80, 10 + rnd() * 36); g.restore();
  }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = sand[i % sand.length];
    g.beginPath(); g.ellipse(size * 0.36 + rnd() * size * 0.08, rnd() * size, 10 + rnd() * 28, 8 + rnd() * 18, 0, 0, Math.PI * 2); g.fill();
  }
  const sea = g.createLinearGradient(0, 0, size * 0.4, 0);
  sea.addColorStop(0, "#04243e"); sea.addColorStop(0.55, "#0a6a78"); sea.addColorStop(0.86, "#1aa090"); sea.addColorStop(1, "rgba(26,160,144,0)");
  g.fillStyle = sea; g.fillRect(0, 0, size * 0.4, size);
  g.strokeStyle = "rgba(230,246,240,0.4)"; g.lineWidth = 3;
  for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(size * 0.34, rnd() * size); g.quadraticCurveTo(size * 0.38, rnd() * size, size * 0.42, rnd() * size); g.stroke(); }
  g.strokeStyle = "rgba(70,48,36,0.5)"; g.lineWidth = 2;
  for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(size * 0.42, rnd() * size); g.bezierCurveTo(rnd() * size, rnd() * size, rnd() * size, rnd() * size, size, rnd() * size); g.stroke(); }
  return c;
}

function stylizedFromHeight(grid, rawGrid, SEG, seed, biome = "tropical") {
  const size = 1024, N = SEG + 1;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const img = g.createImageData(size, size), d = img.data;
  let s = seed || 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const sample = (arr, fx, fz) => {
    const i = Math.max(0, Math.min(SEG - 1, Math.floor(fx))), j = Math.max(0, Math.min(SEG - 1, Math.floor(fz)));
    const ax = fx - i, az = fz - j;
    const a = arr[j * N + i], b0 = arr[j * N + i + 1], c0 = arr[(j + 1) * N + i], d0 = arr[(j + 1) * N + i + 1];
    return (a * (1 - ax) + b0 * ax) * (1 - az) + (c0 * (1 - ax) + d0 * ax) * az;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size * SEG, fz = y / size * SEG;
    const h = sample(grid, fx, fz), raw = sample(rawGrid, fx, fz);
    const slope = Math.abs(sample(grid, Math.min(SEG, fx + 1), fz) - h) + Math.abs(sample(grid, fx, Math.min(SEG, fz + 1)) - h);
    const nse = Math.sin(x * 0.071 + y * 0.053) * 0.5 + Math.sin(x * 0.019 - y * 0.027) * 0.5;
    let r, gg, b;
    if (biome === "city") {
      const gx = Math.abs(((x * 0.085) % 1 + 1) % 1 - 0.5);
      const gz = Math.abs(((y * 0.085) % 1 + 1) % 1 - 0.5);
      const avenue = gx < 0.07 || gz < 0.07;
      const block = gx > 0.12 && gz > 0.12;
      if (raw < 0.2 || h < 0.4) { r = 18; gg = 78 + nse * 6; b = 148 + nse * 8; }
      else if (avenue) { r = 28 + nse * 3; gg = 30 + nse * 2; b = 34; }
      else if (block) { r = 46 + nse * 4; gg = 48 + nse * 3; b = 52; }
      else { r = 36 + nse * 3; gg = 38; b = 42; }
    } else if (biome === "oasis" || biome === "desert") {
      const strata = Math.sin(h * 0.28 + nse * 3.1);
      const scrub = Math.sin(x * 0.037 + y * 0.029) * 0.5 + Math.sin(x * 0.011 - y * 0.041) * 0.5;
      if (raw < 0.2 || h < 0.4) { r = 42; gg = 24 + nse * 3; b = 16; }
      else if (slope > 10 || h > 118) { r = 132 + slope * 0.42 + nse * 5; gg = 54 + nse * 3; b = 26; }
      else if (h > 72) { r = 176 + nse * 6 + strata * 16; gg = 74 + nse * 3; b = 32; }
      else if (scrub > 0.22) { r = 118 + nse * 4; gg = 72 + nse * 3; b = 32; }
      else if (h < 8) { r = 214 + nse * 6; gg = 164 + nse * 4; b = 78; }
      else { r = 206 + nse * 7 + strata * 14; gg = 150 + nse * 4; b = 72 + strata * 6; }
      if (slope > 6) { r = 168 + nse * 4; gg = 72 + nse * 3; b = 36; }
      if (biome === "oasis") {
        const dOasis = Math.hypot((fx / SEG - 0.5) * 2, (fz / SEG - 0.5) * 2);
        if (dOasis < 0.12) { r = 16; gg = 168 + nse * 8; b = 164 + nse * 6; }
        else if (dOasis < 0.16) { r = 52; gg = 128; b = 56; }
        else { r = 198 + nse * 8; gg = 142 + nse * 5; b = 58 + nse * 4; }
      }
    } else if (raw < 0.2 || h < 0.4) { r = 18; gg = 92 + nse * 6; b = 118 + nse * 8; }
    else if (h < 4.6) { r = 118 + nse * 4; gg = 132 + nse * 4; b = 138 + nse * 5; }
    else if (h < 8) { r = 142 + nse * 4; gg = 146 + nse * 4; b = 142 + nse * 4; }
    else {
      const strata = Math.sin(h * 0.42 + nse * 2.4);
      const fissure = Math.sin(x * 0.11 + y * 0.03) * 0.5 + Math.sin(x * 0.027 - y * 0.09) * 0.5;
      const lime = 168 + nse * 8 + strata * 16;
      r = lime - 2; gg = lime + 1; b = lime + 6;
      if (slope > 9 || fissure > 0.35) { r *= 0.78; gg *= 0.76; b *= 0.72; }
      if (h > 96 && fissure < -0.2) { r = 46 + nse * 4; gg = 92 + nse * 4; b = 38; }
    }
    const k = (y * size + x) * 4;
    d[k] = Math.max(0, Math.min(255, r)); d[k + 1] = Math.max(0, Math.min(255, gg)); d[k + 2] = Math.max(0, Math.min(255, b)); d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

function bumpFrom(canvas) {
  const c = document.createElement("canvas");
  c.width = canvas.width; c.height = canvas.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    d[i] = d[i + 1] = d[i + 2] = l;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export async function buildTerrain(lat, lon, { quality = "high", biome = "tropical", onProgress } = {}) {
  const c = merc(lon, lat);
  const k = Math.cos((lat * Math.PI) / 180); // mercator -> true metres
  const Z = 13, N = quality === "low" ? 5 : 6;
  const ts = tileSize(Z);
  const tcx = (c.x + HALF) / ts, tcy = (HALF - c.y) / ts;
  const tx0 = Math.round(tcx - N / 2), ty0 = Math.round(tcy - N / 2);
  const mxA = tx0 * ts - HALF, mxB = mxA + N * ts;
  const myTop = HALF - ty0 * ts, myBot = myTop - N * ts;
  // far ring
  const ZF = 10, NF = 4, tsF = tileSize(ZF);
  const fx0 = Math.round((c.x + HALF) / tsF - NF / 2), fy0 = Math.round((HALF - c.y) / tsF - NF / 2);
  const fA = fx0 * tsF - HALF, fB = fA + NF * tsF, fTop = HALF - fy0 * tsF, fBot = fTop - NF * tsF;

  const esri = (z, x, y) => `${ESRI}/${z}/${y}/${x}`;
  const terr = (z, x, y) => `${TERRARIUM}/${z}/${x}/${y}.png`;
  onProgress?.(0.1);
  const [el, elF] = await Promise.all([
    mosaic(terr, 11, mxA, mxB, myBot, myTop),
    mosaic(terr, 8, fA, fB, fBot, fTop),
  ]);
  onProgress?.(0.8);
  const imageryOk = false;
  const elev = elevSampler(el);
  const elevF = elevSampler(elF);

  const toWorld = (mx, my) => ({ x: (mx - c.x) * k, z: -(my - c.y) * k });
  const toMerc = (x, z) => ({ mx: c.x + x / k, my: c.y - z / k });

  // procedural height fallback: sea in the west, rolling hills east
  const procH = (x, z) => {
    const coast = x + 2400 + Math.sin(z * 0.0008) * 900;
    if (coast < 0) return -20 + coast * 0.01;
    return Math.min(coast * 0.05, 30) + 60 * Math.max(0, Math.sin(x * 0.0011) * Math.cos(z * 0.0009)) + 18 * Math.sin(x * 0.004 + z * 0.003);
  };
  const rawAt = (x, z) => {
    if (elev) { const m = toMerc(x, z); return elev(m.mx, m.my); }
    return procH(x, z);
  };

  // --- detail mesh ---
  const W = (mxB - mxA) * k; // true metres
  const SEG = (quality === "low" || window.__touchDev) ? 144 : 160;
  const geo = new THREE.PlaneGeometry(W, W, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const p0 = toWorld(mxA, myTop), p1 = toWorld(mxB, myBot);
  const cx = (p0.x + p1.x) / 2, cz = (p0.z + p1.z) / 2;
  const pos = geo.attributes.position;
  const grid = new Float32Array((SEG + 1) * (SEG + 1));
  const rawGrid = new Float32Array((SEG + 1) * (SEG + 1));
  let maxH = 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, z = pos.getZ(i) + cz;
    const raw = rawAt(x, z);
    const h = Math.max(0, raw);
    rawGrid[i] = raw; grid[i] = h;
    if (h > maxH) maxH = h;
    pos.setY(i, h);
  }
  // Jet: soften needle-thin DEM peaks (arcade-friendly mountains): two light blur passes, sea stays at 0
  {
    const N = SEG + 1, tmp = new Float32Array(N * N);
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const c = grid[j * N + i], l = grid[j * N + Math.max(0, i - 1)], r = grid[j * N + Math.min(N - 1, i + 1)];
        tmp[j * N + i] = (l + 2 * c + r) / 4;
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const c = tmp[j * N + i], u = tmp[Math.max(0, j - 1) * N + i], d = tmp[Math.min(N - 1, j + 1) * N + i];
        grid[j * N + i] = (u + 2 * c + d) / 4;
      }
    }
    for (let i = 0; i < pos.count; i++) pos.setY(i, grid[i]);
  }
  // b81: multi-octave ridge noise — rocky mountain ridges and volcanic / Mediterranean peaks
  {
    const N = SEG + 1;
    let peak = 1;
    for (let i = 0; i < grid.length; i++) if (grid[i] > peak) peak = grid[i];
    const hash = (x, z) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
    const noise = (x, z) => {
      const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
      const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
      const a = hash(ix, iz), b0 = hash(ix + 1, iz), c0 = hash(ix, iz + 1), d0 = hash(ix + 1, iz + 1);
      return a + (b0 - a) * ux + (c0 - a) * uz + (a - b0 - c0 + d0) * ux * uz;
    };
    const ridgeN = (x, z) => {
      let a = 0.52, s = 0, px = x, pz = z;
      for (let o = 0; o < 5; o++) {
        const n = 1 - Math.abs(noise(px, pz) * 2 - 1);
        s += a * n * n;
        const nx = px * 2.07 - pz * 1.18, nz = px * 1.18 + pz * 2.07;
        px = nx + 1.7; pz = nz + 9.2; a *= 0.5;
      }
      return s;
    };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, h = grid[k];
      if (h < 3.2) continue;
      const t = h / peak;
      const rdg = ridgeN(i * 0.092, j * 0.092);
      const cliff = Math.pow(Math.max(0, rdg - 0.22), 1.18);
      grid[k] = h + Math.pow(t, 1.12) * 52 + cliff * (34 + h * 0.62) + Math.pow(rdg, 2.4) * 28;
      if (biome === "desert" && grid[k] > 18) {
        const mesa = Math.floor(grid[k] / 22) * 22;
        grid[k] = mesa + (grid[k] - mesa) * 0.28 + cliff * 10;
      }
    }
    for (let i = 0; i < pos.count; i++) pos.setY(i, grid[i]);
  }
  // b76: guarantee a living ocean + sculpted island silhouette even on inland tiles
  {
    const N = SEG + 1;
    let waterN = 0;
    for (let i = 0; i < rawGrid.length; i++) if (rawGrid[i] < 0.15) waterN++;
    if (waterN < rawGrid.length * 0.48) {
      const hash = (x, z) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
      const noise = (x, z) => {
        const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
        const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
        const a = hash(ix, iz), b0 = hash(ix + 1, iz), c0 = hash(ix, iz + 1), d0 = hash(ix + 1, iz + 1);
        return a + (b0 - a) * ux + (c0 - a) * uz + (a - b0 - c0 + d0) * ux * uz;
      };
      const fbm = (x, z) => {
        let a = 0.5, s = 0, px = x, pz = z;
        for (let o = 0; o < 5; o++) { s += a * noise(px, pz); const nx = px * 1.91 - pz * 1.27, nz = px * 1.27 + pz * 1.91; px = nx + 2.3; pz = nz + 7.1; a *= 0.52; }
        return s;
      };
      const ridgeN = (x, z) => {
        let a = 0.55, s = 0, px = x, pz = z;
        for (let o = 0; o < 5; o++) { const n = 1 - Math.abs(noise(px, pz) * 2 - 1); s += a * n * n; const nx = px * 2.11 - pz * 1.09, nz = px * 1.09 + pz * 2.11; px = nx + 1.4; pz = nz + 8.6; a *= 0.5; }
        return s;
      };
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = j * N + i;
        const x = pos.getX(k), z = pos.getZ(k);
        const d = Math.hypot(x, z) / (W * 0.5);
        const island = 1 - Math.min(1, Math.max(0, (d - 0.42) / 0.28));
        if (island <= 0.02) {
          rawGrid[k] = -12; grid[k] = 0; pos.setY(k, 0);
        } else {
          const warpX = i + fbm(i * 0.031, j * 0.027) * 18;
          const warpZ = j + fbm(i * 0.023 + 4.2, j * 0.029 - 2.7) * 18;
          const mass = fbm(warpX * 0.018, warpZ * 0.016);
          const ridge = ridgeN(warpX * 0.041, warpZ * 0.037);
          const valley = Math.max(0, 0.42 - fbm(warpX * 0.012 + 9, warpZ * 0.013));
          const peak = Math.pow(island, 1.55) * (22 + 78 * Math.pow(ridge, 1.15) * (0.4 + mass) + 36 * Math.pow(mass, 1.45) - 28 * valley);
          const beach = Math.max(0, 1 - island) * 0;
          const h = Math.max(grid[k] * island * 0.55, Math.max(3.2, peak) * 0.62 + grid[k] * 0.18 + beach);
          grid[k] = h; rawGrid[k] = h; pos.setY(k, h);
        }
      }
    }
    for (let i = 0; i < pos.count; i++) pos.setY(i, grid[i]);
  }
  // Build 89: sculpt City Bombing waterfront plateau and Desert Oasis dunes + lake
  if (biome === "city" || biome === "oasis") {
    const N = SEG + 1;
    const hash = (x, z) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
    const noise = (x, z) => {
      const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
      const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
      const a = hash(ix, iz), b0 = hash(ix + 1, iz), c0 = hash(ix, iz + 1), d0 = hash(ix + 1, iz + 1);
      return a + (b0 - a) * ux + (c0 - a) * uz + (a - b0 - c0 + d0) * ux * uz;
    };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i;
      const x = pos.getX(k), z = pos.getZ(k);
      const d = Math.hypot(x, z) / (W * 0.5);
      if (biome === "city") {
        const coast = x + W * 0.08 + Math.sin(z * 0.0007) * 420;
        if (coast < 0 || d > 0.78) { rawGrid[k] = -14; grid[k] = 0; pos.setY(k, 0); }
        else {
          const urban = 10 + noise(i * 0.04, j * 0.04) * 8 + Math.max(0, 0.55 - d) * 10;
          grid[k] = urban; rawGrid[k] = urban; pos.setY(k, urban);
        }
      } else {
        const oasisD = Math.hypot(x - 80, z + 40);
        if (d > 0.92) { rawGrid[k] = -10; grid[k] = 0; pos.setY(k, 0); }
        else if (oasisD < 332) { rawGrid[k] = -2.6; grid[k] = 0; pos.setY(k, 0); }
        else if (oasisD < 410) { const h = 2.4 + noise(i * 0.05, j * 0.05) * 1.1; grid[k] = h; rawGrid[k] = h; pos.setY(k, h); }
        else {
          const dune = 8 + 16 * Math.abs(Math.sin(x * 0.0026 + z * 0.0012)) + 12 * noise(i * 0.026, j * 0.024) + 16 * Math.max(0, noise(i * 0.01, j * 0.009) - 0.52);
          const ridge = 14 * Math.max(0, noise(i * 0.015 + 3, j * 0.013) - 0.58);
          const h = dune + ridge;
          grid[k] = h; rawGrid[k] = h; pos.setY(k, h);
        }
      }
    }
  }
  // Build 96: sink water under the infinite ocean so the terrain square never draws a horizon seam.
  for (let i = 0; i < pos.count; i++) {
    if (rawGrid[i] < 1.2 || grid[i] < 1.4) pos.setY(i, -4.2);
  }
  geo.computeVertexNormals();
  const texSize = quality === "low" ? 1024 : 2048;
  const detailCanvas = stylizedFromHeight(grid, rawGrid, SEG, 76, biome);
  const tex = new THREE.CanvasTexture(detailCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const bump = bumpFrom(detailCanvas);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: bump, bumpScale: 14, roughness: 0.86, metalness: 0.06, envMapIntensity: 0.28 });
  const detail = new THREE.Mesh(geo, mat);
  detail.position.set(cx, 0, cz);

  // --- far mesh ---
  const WF = (fB - fA) * k;
  const fgeo = new THREE.PlaneGeometry(WF, WF, 48, 48);
  fgeo.rotateX(-Math.PI / 2);
  const q0 = toWorld(fA, fTop), q1 = toWorld(fB, fBot);
  const fcx = (q0.x + q1.x) / 2, fcz = (q0.z + q1.z) / 2;
  const fpos = fgeo.attributes.position;
  const halfD = W / 2;
  for (let i = 0; i < fpos.count; i++) {
    const x = fpos.getX(i) + fcx, z = fpos.getZ(i) + fcz;
    let h;
    if (elevF) { const m = toMerc(x, z); h = Math.max(0, elevF(m.mx, m.my)); } else h = Math.max(0, procH(x, z));
    const inside = Math.abs(x - cx) < halfD + 200 && Math.abs(z - cz) < halfD + 200;
    // Build 95: sink far-ring water so the infinite ocean meets the sky with no beige seam.
    fpos.setY(i, inside ? -400 : (h < 14 ? -28 : h - 4));
  }
  fgeo.computeVertexNormals();
  const fCanvas = proceduralCanvas(512, 3);
  const ftex = new THREE.CanvasTexture(fCanvas);
  ftex.colorSpace = THREE.SRGBColorSpace;
  const fmat = new THREE.MeshStandardMaterial({ map: ftex, bumpMap: bumpFrom(fCanvas), bumpScale: 8, roughness: 0.84, metalness: 0.04, envMapIntensity: 0.22, color: 0x8aa8b8 });
  const far = new THREE.Mesh(fgeo, fmat);
  far.position.set(fcx, 0, fcz);

  // --- samplers on detail grid (bilinear) ---
  const x0 = cx - W / 2, z0 = cz - W / 2, cell = W / SEG;
  function bil(arr, x, z) {
    const fx = (x - x0) / cell, fz = (z - z0) / cell;
    if (fx < 0 || fz < 0 || fx >= SEG || fz >= SEG) return null;
    const i = Math.floor(fx), j = Math.floor(fz), ax = fx - i, az = fz - j;
    const r = SEG + 1;
    const a = arr[j * r + i], b = arr[j * r + i + 1], c2 = arr[(j + 1) * r + i], d = arr[(j + 1) * r + i + 1];
    return (a * (1 - ax) + b * ax) * (1 - az) + (c2 * (1 - ax) + d * ax) * az;
  }
  const heightAt = (x, z) => { const h = bil(grid, x, z); return h == null ? Math.max(0, rawAt(x, z)) : h; };
  const rawHeight = (x, z) => { const h = bil(rawGrid, x, z); return h == null ? rawAt(x, z) : h; };
  // b24: lakes = blue, perfectly flat water in the imagery above sea level (ships sail on them, the shader shades them like sea)
  const LS = 256, lakeArr = new Uint8Array(LS * LS);
  let lakeTex = null, lakeCells = 0;
  if (imageryOk) {
    try {
      const sc = document.createElement("canvas"); sc.width = sc.height = LS;
      const sctx = sc.getContext("2d", { willReadFrequently: true }); sctx.drawImage(detailCanvas, 0, 0, LS, LS);
      const dd = sctx.getImageData(0, 0, LS, LS).data, raw = new Uint8Array(LS * LS);
      for (let j = 0; j < LS; j++) for (let i = 0; i < LS; i++) {
        const k = (j * LS + i) * 4, r = dd[k], g2 = dd[k + 1], b2 = dd[k + 2], l = 0.3 * r + 0.59 * g2 + 0.11 * b2;
        if (b2 > r * 1.22 && b2 > g2 * 1.04 && b2 > 55 && l < 135) {
          const x = x0 + (i + 0.5) / LS * W, z = z0 + (j + 0.5) / LS * W, h = rawHeight(x, z);
          if (h > 0.15 && Math.abs(rawHeight(x + 60, z) - h) < 2 && Math.abs(rawHeight(x, z + 60) - h) < 2 && Math.abs(rawHeight(x - 60, z) - h) < 2 && Math.abs(rawHeight(x, z - 60) - h) < 2) raw[j * LS + i] = 1;
        }
      }
      for (let j = 1; j < LS - 1; j++) for (let i = 1; i < LS - 1; i++) {
        let n = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) n += raw[(j + dj) * LS + i + di];
        if (raw[j * LS + i] && n >= 5) { lakeArr[j * LS + i] = 255; lakeCells++; }
      }
      if (lakeCells > 12) { lakeTex = new THREE.DataTexture(lakeArr, LS, LS, THREE.RedFormat); lakeTex.magFilter = lakeTex.minFilter = THREE.LinearFilter; lakeTex.needsUpdate = true; }
    } catch (e) { lakeTex = null; }
  }
  const isLake = (x, z) => { if (!lakeCells) return false; const i = Math.floor((x - x0) / W * LS), j = Math.floor((z - z0) / W * LS); return i >= 0 && j >= 0 && i < LS && j < LS && lakeArr[j * LS + i] > 127; };
  const isWater = (x, z) => rawHeight(x, z) < 0.15 || isLake(x, z);   // b23: same test as the water shader (sea level), so seas without bathymetry still count

  onProgress?.(1);
  return {
    detail, far, heightAt, rawHeight, isWater, isLake, maxH, lake: lakeTex ? { tex: lakeTex, x0, z0, W, cells: lakeCells } : null,
    half: W / 2 - 300, center: new THREE.Vector3(cx, 0, cz),
    imageryOk, hasElevation: !!elev,
    materials: [mat, fmat],
    dispose() { geo.dispose(); fgeo.dispose(); tex.dispose(); ftex.dispose(); bump.dispose(); mat.dispose(); fmat.dispose(); },
  };
}
