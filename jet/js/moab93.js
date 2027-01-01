// V 2.39: atomic mushroom — flash, rising fireball, billowing stem, cauliflower anvil.
import * as THREE from "three";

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

function hash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}
function fbm(x, y) {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < 5; i++) {
    v += a * noise(x * f, y * f);
    f *= 2.07;
    a *= 0.5;
  }
  return v;
}

function cloudTex(rgb) {
  return canvasTex((g, s) => {
    const img = g.createImageData(s, s);
    const cx = (s - 1) * 0.5, cy = (s - 1) * 0.5;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const nx = (x - cx) / cx, ny = (y - cy) / cy;
        const r = Math.hypot(nx, ny);
        const n = fbm(x * 0.055 + 3.1, y * 0.055 + 1.7);
        const n2 = fbm(x * 0.13 + 8.2, y * 0.13 + 4.4);
        const edge = 0.52 + n * 0.34;
        const fall = Math.max(0, 1 - r / edge);
        const a = Math.pow(fall, 1.18) * (0.72 + n2 * 0.28);
        const shade = 0.78 + n * 0.30;
        const i = (y * s + x) * 4;
        img.data[i] = Math.min(255, rgb[0] * shade);
        img.data[i + 1] = Math.min(255, rgb[1] * shade);
        img.data[i + 2] = Math.min(255, rgb[2] * shade);
        img.data[i + 3] = Math.round(Math.min(1, a) * 255);
      }
    }
    g.putImageData(img, 0, 0);
  }, 160);
}

function fireTex() {
  return canvasTex((g, s) => {
    const cx = s * 0.5, cy = s * 0.5;
    const grd = g.createRadialGradient(cx, cy, s * 0.02, cx, cy, s * 0.48);
    grd.addColorStop(0.00, "rgba(255,252,230,1)");
    grd.addColorStop(0.16, "rgba(255,214,110,0.92)");
    grd.addColorStop(0.38, "rgba(255,128,36,0.62)");
    grd.addColorStop(0.64, "rgba(180,62,18,0.22)");
    grd.addColorStop(1.00, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * s * 0.22;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      const rad = 8 + Math.random() * 16;
      const puff = g.createRadialGradient(x, y, 0, x, y, rad);
      puff.addColorStop(0, `rgba(255,${150 + Math.random() * 70 | 0},40,0.22)`);
      puff.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = puff;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
  }, 128);
}

function flashTex() {
  return canvasTex((g, s) => {
    const cx = s * 0.5, cy = s * 0.5;
    const grd = g.createRadialGradient(cx, cy, s * 0.02, cx, cy, s * 0.48);
    grd.addColorStop(0.00, "rgba(255,255,248,1)");
    grd.addColorStop(0.18, "rgba(255,236,170,0.88)");
    grd.addColorStop(0.42, "rgba(255,168,64,0.32)");
    grd.addColorStop(0.72, "rgba(255,96,28,0.06)");
    grd.addColorStop(1.00, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  }, 128);
}

const TEX = {
  flash: flashTex(),
  fire: fireTex(),
  cream: cloudTex([246, 238, 226]),
  ash: cloudTex([196, 176, 152]),
  soot: cloudTex([78, 64, 52]),
  dust: cloudTex([186, 148, 102]),
};

function spriteMat(map, hex, op, additive = false) {
  return new THREE.SpriteMaterial({
    map, color: hex, transparent: true, opacity: op,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false, fog: false, toneMapped: !additive,
  });
}

function shockMat(hex, op) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: {
      uColor: { value: new THREE.Color(hex) },
      uOpacity: { value: op },
    },
    vertexShader: `
      varying vec2 vUv;
      void main(){
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vUv;
      void main(){
        float radial = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));
        float a = radial * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
}

export function createMoabFx(scene) {
  const live = [];

  function puff(parent, mat, scale, x, y, z) {
    const s = new THREE.Sprite(mat);
    s.scale.set(scale, scale, 1);
    s.position.set(x, y, z);
    s.userData.baseOp = mat.opacity;
    s.userData.baseScale = scale;
    s.userData.phase = Math.random() * Math.PI * 2;
    s.userData.ox = x;
    s.userData.oy = y;
    s.userData.oz = z;
    parent.add(s);
    return s;
  }

  function detonate(pos, groundY) {
    const root = new THREE.Group();
    root.position.set(pos.x, groundY, pos.z);
    scene.add(root);

    const flash = puff(root, spriteMat(TEX.flash, 0xfff4c8, 0.9, true), 78, 0, 22, 0);
    const groundFlash = new THREE.Mesh(
      new THREE.CircleGeometry(42, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: TEX.flash, color: 0xfff1c0, transparent: true, opacity: 0.78,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
      })
    );
    groundFlash.position.y = 1.1;
    root.add(groundFlash);

    const shock = new THREE.Mesh(new THREE.RingGeometry(16, 38, 64).rotateX(-Math.PI / 2), shockMat(0xffe7a0, 0.7));
    shock.position.y = 1.4;
    root.add(shock);
    const shock2 = new THREE.Mesh(new THREE.RingGeometry(10, 26, 56).rotateX(-Math.PI / 2), shockMat(0xffb060, 0.42));
    shock2.position.y = 1.8;
    root.add(shock2);

    const fireBits = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const rad = 4 + (i % 4) * 3.4;
      fireBits.push(puff(root, spriteMat(TEX.fire, i % 2 ? 0xffc070 : 0xff8a32, 0.82, true), 32 + (i % 3) * 8, Math.cos(a) * rad, 18 + (i % 5) * 3.6, Math.sin(a) * rad));
    }
    fireBits.push(puff(root, spriteMat(TEX.fire, 0xfff0c0, 0.9, true), 42, 0, 24, 0));

    const stemBits = [];
    for (let i = 0; i < 26; i++) {
      const y = 8 + i * 8.2;
      const rad = 28 + (i % 4) * 4.4 + (i > 16 ? 8 : 0);
      const ox = Math.sin(i * 1.17) * (4.2 + (i % 3));
      const oz = Math.cos(i * 0.93) * (4.0 + (i % 4) * 0.7);
      const tone = i < 8 ? 0xf4e6d0 : i < 16 ? 0xe0c8aa : 0xc4a888;
      stemBits.push(puff(root, spriteMat(i < 10 ? TEX.cream : TEX.ash, tone, 0.88, false), rad, ox, y, oz));
    }

    const capBits = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const ring = 46 + (i % 3) * 14;
      capBits.push(puff(root, spriteMat(i % 3 ? TEX.cream : TEX.ash, i % 2 ? 0xf6ecde : 0xd8c4aa, 0.9, false), 62 + (i % 4) * 8, Math.cos(a) * ring, 214 + (i % 3) * 8, Math.sin(a) * ring));
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.3;
      capBits.push(puff(root, spriteMat(TEX.cream, 0xf2e6d4, 0.86, false), 54, Math.cos(a) * 26, 236 + (i % 3) * 6, Math.sin(a) * 26));
    }
    const underBits = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      underBits.push(puff(root, spriteMat(TEX.soot, 0x5a4636, 0.78, false), 52, Math.cos(a) * 58, 188, Math.sin(a) * 58));
    }

    const dustBits = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      dustBits.push(puff(root, spriteMat(TEX.dust, 0xe0bc88, 0.46, false), 36, Math.cos(a) * 30, 8, Math.sin(a) * 30));
    }

    const light = new THREE.PointLight(0xffe0a0, 0, 2400, 1.4);
    light.position.y = 64;
    root.add(light);

    const fx = {
      root, flash, groundFlash, shock, shock2, fireBits, stemBits, capBits, underBits, dustBits, light,
      t: 0, life: 16.8,
    };
    live.push(fx);
    return fx;
  }

  function update(dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const f = live[i];
      f.t += dt;
      const t = f.t;
      const flashK = Math.max(0, 1 - t / 0.34);
      f.flash.material.opacity = flashK * 0.86;
      f.flash.scale.setScalar(30 + t * 58);
      f.flash.visible = flashK > 0.02;
      f.groundFlash.material.opacity = flashK * 0.72;
      f.groundFlash.scale.setScalar(1 + t * 10);
      f.groundFlash.visible = flashK > 0.02;
      f.light.intensity = flashK * 18 + Math.max(0, 7 - t * 1.15);

      const ballK = Math.max(0, 1 - t / 1.18);
      for (const b of f.fireBits) {
        const rise = Math.min(88, t * 34);
        const billow = 1 + 0.08 * Math.sin(t * 3.4 + (b.userData.phase || 0));
        const sc = (b.userData.baseScale || 24) * (1 + Math.min(t, 1.6) * 0.85) * billow;
        b.position.y = (b.userData.oy || 16) + rise;
        b.position.x = (b.userData.ox || 0) * (1 + t * 0.18);
        b.position.z = (b.userData.oz || 0) * (1 + t * 0.18);
        b.scale.set(sc, sc * 0.92, 1);
        b.material.opacity = Math.max(0, (b.userData.baseOp || 0.8) * ballK);
        b.material.rotation += dt * 0.18;
        b.visible = t < 1.35;
      }

      f.shock.scale.setScalar((18 + t * 78) / 18);
      f.shock.material.uniforms.uOpacity.value = Math.max(0, 0.46 - t * 0.4);
      f.shock2.scale.setScalar((14 + t * 92) / 14);
      f.shock2.material.uniforms.uOpacity.value = Math.max(0, 0.26 - t * 0.28);
      for (const d of f.dustBits) {
        d.position.x *= 1 + dt * 0.42;
        d.position.z *= 1 + dt * 0.42;
        d.position.y += dt * 3.4;
        d.scale.multiplyScalar(1 + dt * 0.14);
        d.material.opacity = Math.max(0, (d.userData.baseOp || 0.34) * (1 - t * 0.11));
        d.material.rotation += dt * 0.05;
      }

      const rise = Math.min(1, t / 2.8);
      const riseEase = rise * rise * (3 - 2 * rise);
      for (let n = 0; n < f.stemBits.length; n++) {
        const b = f.stemBits[n];
        const delay = n * 0.032;
        const k = Math.max(0, Math.min(1, (t - 0.04 - delay * 0.55) / 1.7));
        const ease = k * k * (3 - 2 * k);
        const billow = 1 + 0.08 * Math.sin(t * 1.8 + (b.userData.phase || 0));
        const sc = (b.userData.baseScale || 14) * (0.62 + ease * 0.92) * billow;
        b.visible = k > 0.02;
        b.position.y = (b.userData.oy || 8) * (0.28 + riseEase * 0.92);
        b.position.x = (b.userData.ox || 0) * (0.75 + riseEase * 0.5) + Math.sin(t * 0.7 + n) * 1.6;
        b.position.z = (b.userData.oz || 0) * (0.75 + riseEase * 0.5) + Math.cos(t * 0.6 + n) * 1.6;
        b.scale.set(sc, sc * 1.22, 1);
        b.material.opacity = Math.max(0.42, (b.userData.baseOp || 0.7) * (0.58 + 0.42 * ease));
        b.material.rotation += dt * 0.06;
      }

      const capK = Math.max(0, Math.min(1, (t - 0.42) / 1.85));
      const capEase = capK * capK * (3 - 2 * capK);
      const capY = 78 + capEase * 156;
      for (let n = 0; n < f.capBits.length; n++) {
        const b = f.capBits[n];
        const billow = 1 + 0.07 * Math.sin(t * 1.5 + (b.userData.phase || 0));
        const sc = (b.userData.baseScale || 28) * (0.34 + capEase * 0.96) * billow;
        b.visible = capK > 0.02;
        b.position.y = capY + ((b.userData.oy || 214) - 214) * capEase;
        b.position.x = (b.userData.ox || 0) * (0.28 + capEase * 0.92);
        b.position.z = (b.userData.oz || 0) * (0.28 + capEase * 0.92);
        b.scale.set(sc, sc * 0.74, 1);
        b.material.opacity = Math.max(0.28, (b.userData.baseOp || 0.7) * (0.42 + 0.58 * capEase));
        b.material.rotation += dt * 0.04;
      }
      for (const b of f.underBits) {
        const billow = 1 + 0.05 * Math.sin(t * 1.3 + (b.userData.phase || 0));
        const sc = (b.userData.baseScale || 28) * (0.34 + capEase * 0.9) * billow;
        b.visible = capK > 0.04;
        b.position.y = capY - 22;
        b.position.x = (b.userData.ox || 0) * (0.34 + capEase * 0.86);
        b.position.z = (b.userData.oz || 0) * (0.34 + capEase * 0.86);
        b.scale.set(sc, sc * 0.52, 1);
        b.material.opacity = Math.max(0.22, (b.userData.baseOp || 0.65) * capEase);
      }

      const fade = t > 12.2 ? Math.max(0.12, 1 - (t - 12.2) / 4.4) : 1;
      f.root.traverse((o) => {
        if (o.isSprite && o.material && o !== f.flash) {
          o.material.opacity = Math.min(o.material.opacity, (o.userData.baseOp || o.material.opacity) * fade + 0.02);
        }
      });
      if (t >= f.life) {
        scene.remove(f.root);
        f.root.traverse((o) => { o.material?.dispose?.(); });
        live.splice(i, 1);
      }
    }
  }

  function clear() {
    for (const f of live) {
      scene.remove(f.root);
      f.root.traverse((o) => { o.material?.dispose?.(); });
    }
    live.length = 0;
  }

  return { detonate, update, clear, live: () => live.length, latest: () => live[live.length - 1] || null };
}
