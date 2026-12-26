// Build 202: volumetric MOAB — thermal flash, terrain shockwave, billowing fireball, smoky stem, mushroom cap.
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

function radialPuff(stops) {
  return canvasTex((g, s) => {
    const cx = s * 0.5, cy = s * 0.5;
    g.clearRect(0, 0, s, s);
    const grd = g.createRadialGradient(cx, cy, s * 0.02, cx, cy, s * 0.49);
    for (const [t, col] of stops) grd.addColorStop(t, col);
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      const r = s * (0.06 + Math.random() * 0.22);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.9;
      const rad = s * (0.10 + Math.random() * 0.16);
      const puff = g.createRadialGradient(x, y, rad * 0.05, x, y, rad);
      puff.addColorStop(0, stops[Math.min(2, stops.length - 1)][1]);
      puff.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = 0.28;
      g.fillStyle = puff;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    }
  });
}

const TEX = {
  flash: radialPuff([
    [0.00, "rgba(255,255,245,1)"],
    [0.16, "rgba(255,236,170,0.92)"],
    [0.38, "rgba(255,186,72,0.48)"],
    [0.68, "rgba(255,120,32,0.12)"],
    [1.00, "rgba(0,0,0,0)"],
  ]),
  fire: radialPuff([
    [0.00, "rgba(255,248,210,0.98)"],
    [0.14, "rgba(255,196,72,0.92)"],
    [0.34, "rgba(255,112,28,0.78)"],
    [0.56, "rgba(196,36,16,0.46)"],
    [0.78, "rgba(72,22,16,0.16)"],
    [1.00, "rgba(0,0,0,0)"],
  ]),
  ember: radialPuff([
    [0.00, "rgba(255,220,120,0.95)"],
    [0.28, "rgba(255,128,36,0.62)"],
    [0.62, "rgba(180,48,16,0.18)"],
    [1.00, "rgba(0,0,0,0)"],
  ]),
  smoke: radialPuff([
    [0.00, "rgba(78,68,60,0.72)"],
    [0.28, "rgba(52,46,42,0.58)"],
    [0.58, "rgba(36,32,30,0.28)"],
    [0.82, "rgba(24,22,20,0.08)"],
    [1.00, "rgba(0,0,0,0)"],
  ]),
  dust: radialPuff([
    [0.00, "rgba(255,214,140,0.55)"],
    [0.32, "rgba(214,150,78,0.28)"],
    [0.68, "rgba(120,86,52,0.10)"],
    [1.00, "rgba(0,0,0,0)"],
  ]),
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
        float ang = 0.86 + 0.14 * sin(vUv.x * 48.0);
        float a = radial * ang * uOpacity;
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
    parent.add(s);
    return s;
  }

  function detonate(pos, groundY) {
    const root = new THREE.Group();
    root.position.set(pos.x, groundY, pos.z);
    root.scale.setScalar(2.05);
    scene.add(root);

    const flash = puff(root, spriteMat(TEX.flash, 0xfff4c8, 1, true), 78, 0, 12, 0);
    const groundFlash = new THREE.Mesh(
      new THREE.CircleGeometry(22, 48).rotateX(-Math.PI / 2),
      spriteMat(TEX.flash, 0xffe8a0, 0.95, true)
    );
    groundFlash.material = new THREE.MeshBasicMaterial({
      map: TEX.flash, color: 0xfff1c0, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
    });
    groundFlash.position.y = 1.1;
    root.add(groundFlash);

    const shock = new THREE.Mesh(new THREE.RingGeometry(10, 22, 72).rotateX(-Math.PI / 2), shockMat(0xffe7a0, 0.95));
    shock.position.y = 1.35;
    root.add(shock);
    const shock2 = new THREE.Mesh(new THREE.RingGeometry(6, 16, 64).rotateX(-Math.PI / 2), shockMat(0xffb060, 0.72));
    shock2.position.y = 1.7;
    root.add(shock2);
    const dustRing = new THREE.Mesh(new THREE.RingGeometry(8, 28, 64).rotateX(-Math.PI / 2), shockMat(0xd8b07a, 0.55));
    dustRing.position.y = 2.1;
    root.add(dustRing);

    const fireball = new THREE.Group();
    root.add(fireball);
    const fireBits = [];
    fireBits.push(puff(fireball, spriteMat(TEX.fire, 0xffc060, 0.98, true), 62, 0, 16, 0));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      fireBits.push(puff(fireball, spriteMat(TEX.fire, i % 2 ? 0xff7a28 : 0xff4a18, 0.88, true), 34 + (i % 3) * 6, Math.cos(a) * 10, 14 + (i % 3) * 4, Math.sin(a) * 10));
    }
    const smokeCore = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      smokeCore.push(puff(fireball, spriteMat(TEX.smoke, i % 2 ? 0x3a342e : 0x4a4038, 0.74, false), 38 + (i % 4) * 4, Math.cos(a) * 16, 18 + (i % 3) * 5, Math.sin(a) * 16));
    }

    const stem = new THREE.Group();
    root.add(stem);
    const stemBits = [];
    const emberBits = [];
    for (let i = 0; i < 14; i++) {
      const y = 8 + i * 6.4;
      const smoke = puff(stem, spriteMat(TEX.smoke, i < 6 ? 0x5a4030 : 0x3a342e, 0.78, false), 24 + i * 1.1, (Math.random() - 0.5) * 6, y, (Math.random() - 0.5) * 6);
      stemBits.push(smoke);
      if (i < 9) emberBits.push(puff(stem, spriteMat(TEX.ember, 0xff9a40, 0.86, true), 16 + (i % 3) * 3, (Math.random() - 0.5) * 3, y + 1, (Math.random() - 0.5) * 3));
    }

    const cap = new THREE.Group();
    cap.position.y = 72;
    root.add(cap);
    const capBits = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      capBits.push(puff(cap, spriteMat(TEX.fire, 0xff6a22, 0.72, true), 40, Math.cos(a) * 12, -10, Math.sin(a) * 12));
    }
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const r = 20 + (i % 4) * 8;
      capBits.push(puff(cap, spriteMat(TEX.smoke, i % 2 ? 0x2e2a26 : 0x4a4038, 0.80, false), 34 + (i % 5) * 4, Math.cos(a) * r, (i % 3) * 5, Math.sin(a) * r));
    }
    capBits.push(puff(cap, spriteMat(TEX.smoke, 0x2a2622, 0.82, false), 58, 0, 12, 0));
    capBits.push(puff(cap, spriteMat(TEX.fire, 0xffb050, 0.55, true), 42, 0, 2, 0));

    const dustBits = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      dustBits.push(puff(root, spriteMat(TEX.dust, 0xe0c090, 0.45, true), 22, Math.cos(a) * 16, 4, Math.sin(a) * 16));
    }

    const light = new THREE.PointLight(0xffe0a0, 0, 2200, 1.35);
    light.position.y = 48;
    root.add(light);

    const fx = {
      root, flash, groundFlash, shock, shock2, dustRing, fireball, fireBits, smokeCore,
      stem, cap, stemBits, emberBits, capBits, dustBits, light, t: 0, life: 7.8,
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
      f.flash.material.opacity = flashK;
      f.flash.scale.setScalar(78 + t * 210);
      f.flash.visible = flashK > 0.02;
      f.groundFlash.material.opacity = flashK * 0.95;
      f.groundFlash.scale.setScalar(1 + t * 18);
      f.groundFlash.visible = flashK > 0.02;
      f.light.intensity = flashK * 36 + Math.max(0, 10 - t * 2.1);

      const ballK = Math.max(0, 1 - t / 2.8);
      f.fireball.visible = ballK > 0.03 || t < 3.2;
      f.fireball.position.y = t * 16;
      f.fireball.scale.setScalar(1 + t * 1.15);
      for (const b of f.fireBits) {
        b.material.opacity = (b.userData.baseOp || 0.8) * Math.max(0.08, ballK);
        b.material.rotation += dt * 0.4;
      }
      for (const b of f.smokeCore) {
        b.material.opacity = (b.userData.baseOp || 0.6) * Math.max(0.18, 1 - t * 0.12);
        b.position.y += dt * 6;
      }

      const shockR = 14 + t * 128;
      f.shock.scale.setScalar(shockR / 14);
      f.shock.material.uniforms.uOpacity.value = Math.max(0, 0.95 - t * 0.22);
      f.shock2.scale.setScalar((10 + t * 98) / 10);
      f.shock2.material.uniforms.uOpacity.value = Math.max(0, 0.72 - t * 0.26);
      f.dustRing.scale.setScalar((12 + t * 110) / 12);
      f.dustRing.material.uniforms.uOpacity.value = Math.max(0, 0.55 - t * 0.16);
      for (const d of f.dustBits) {
        d.position.x *= 1 + dt * 0.55;
        d.position.z *= 1 + dt * 0.55;
        d.scale.multiplyScalar(1 + dt * 0.35);
        d.material.opacity = Math.max(0, (d.userData.baseOp || 0.45) * (1 - t * 0.28));
      }

      const rise = Math.min(1, t / 2.2);
      f.stem.position.y = rise * 16;
      f.stem.scale.set(0.82 + rise * 0.42, 0.55 + rise * 0.85, 0.82 + rise * 0.42);
      for (const b of f.stemBits) {
        b.material.rotation += dt * 0.25;
        b.material.opacity = Math.max(0.14, (b.userData.baseOp || 0.66) - dt * 0.03);
      }
      for (const b of f.emberBits) {
        b.material.opacity = Math.max(0.08, (b.userData.baseOp || 0.7) * Math.max(0, 1 - t / 3.4));
        b.position.y += dt * 4.5;
      }

      const capK = Math.max(0, Math.min(1, (t - 0.42) / 2.0));
      f.cap.position.y = 42 + capK * 58;
      f.cap.scale.setScalar(0.30 + capK * 1.78);
      f.cap.rotation.y += dt * 0.16;
      for (const b of f.capBits) b.material.rotation += dt * 0.18;

      if (t > 4.4) {
        const fade = Math.max(0, 1 - (t - 4.4) / 3.4);
        f.root.traverse((o) => {
          if (o.material && o.material.opacity != null) o.material.opacity *= 0.985;
          if (o.material?.uniforms?.uOpacity) o.material.uniforms.uOpacity.value *= 0.985;
        });
        f.root.scale.setScalar(2.05 * (1 + (1 - fade) * 0.15));
      }
      if (t >= f.life) {
        scene.remove(f.root);
        f.root.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
        live.splice(i, 1);
      }
    }
  }

  function clear() {
    for (const f of live) {
      scene.remove(f.root);
      f.root.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    }
    live.length = 0;
  }

  return { detonate, update, clear, live: () => live.length, latest: () => live[live.length - 1] || null };
}
