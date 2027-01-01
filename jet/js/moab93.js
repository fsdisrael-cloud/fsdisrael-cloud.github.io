// V 2.16: readable atomic mushroom — flash, rising fireball, light stem, billowing cap.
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
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
      const r = s * (0.05 + Math.random() * 0.22);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.9;
      const rad = s * (0.08 + Math.random() * 0.13);
      const puff = g.createRadialGradient(x, y, rad * 0.05, x, y, rad);
      puff.addColorStop(0, stops[Math.min(2, stops.length - 1)][1]);
      puff.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = 0.22;
      g.fillStyle = puff;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    }
  });
}

const TEX = {
  flash: radialPuff([
    [0.00, "rgba(255,255,245,1)"],
    [0.16, "rgba(255,236,170,0.88)"],
    [0.38, "rgba(255,186,72,0.38)"],
    [0.68, "rgba(255,120,32,0.08)"],
    [1.00, "rgba(0,0,0,0)"],
  ]),
  fire: radialPuff([
    [0.00, "rgba(255,248,210,0.96)"],
    [0.14, "rgba(255,196,72,0.88)"],
    [0.34, "rgba(255,112,28,0.7)"],
    [0.56, "rgba(196,36,16,0.38)"],
    [0.78, "rgba(72,22,16,0.12)"],
    [1.00, "rgba(0,0,0,0)"],
  ]),
  ember: radialPuff([
    [0.00, "rgba(255,220,120,0.92)"],
    [0.28, "rgba(255,128,36,0.55)"],
    [0.62, "rgba(180,48,16,0.14)"],
    [1.00, "rgba(0,0,0,0)"],
  ]),
  smoke: radialPuff([
    [0.00, "rgba(78,68,58,0.88)"],
    [0.28, "rgba(52,46,40,0.74)"],
    [0.58, "rgba(36,32,28,0.42)"],
    [0.82, "rgba(24,22,20,0.14)"],
    [1.00, "rgba(0,0,0,0)"],
  ]),
  ash: radialPuff([
    [0.00, "rgba(214,200,178,0.92)"],
    [0.32, "rgba(156,140,120,0.78)"],
    [0.64, "rgba(86,76,66,0.38)"],
    [1.00, "rgba(0,0,0,0)"],
  ]),
  dust: radialPuff([
    [0.00, "rgba(232,196,132,0.5)"],
    [0.32, "rgba(186,132,72,0.24)"],
    [0.68, "rgba(110,82,52,0.08)"],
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
    root.scale.setScalar(1);
    scene.add(root);

    const flash = puff(root, spriteMat(TEX.flash, 0xfff4c8, 0.82, true), 48, 0, 12, 0);
    const groundFlash = new THREE.Mesh(
      new THREE.CircleGeometry(28, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: TEX.flash, color: 0xfff1c0, transparent: true, opacity: 0.62,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
      })
    );
    groundFlash.position.y = 1.1;
    root.add(groundFlash);

    const shock = new THREE.Mesh(new THREE.RingGeometry(14, 28, 72).rotateX(-Math.PI / 2), shockMat(0xffe7a0, 0.7));
    shock.position.y = 1.35;
    root.add(shock);
    const shock2 = new THREE.Mesh(new THREE.RingGeometry(8, 20, 64).rotateX(-Math.PI / 2), shockMat(0xffb060, 0.42));
    shock2.position.y = 1.7;
    root.add(shock2);
    const dustRing = new THREE.Mesh(new THREE.RingGeometry(10, 34, 64).rotateX(-Math.PI / 2), shockMat(0xd8b07a, 0.32));
    dustRing.position.y = 2.1;
    root.add(dustRing);

    const fireball = new THREE.Group();
    root.add(fireball);
    const fireBits = [];
    fireBits.push(puff(fireball, spriteMat(TEX.fire, 0xffc060, 0.82, true), 38, 0, 16, 0));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      fireBits.push(puff(fireball, spriteMat(TEX.fire, i % 2 ? 0xff7a28 : 0xff4a18, 0.64, true), 22 + (i % 3) * 3, Math.cos(a) * 8, 14 + (i % 3) * 2.2, Math.sin(a) * 8));
    }

    const stem = new THREE.Group();
    root.add(stem);
    const stemBits = [];
    const emberBits = [];
    for (let i = 0; i < 16; i++) {
      const y = 6 + i * 7.4;
      const rad = 9.5 + (i % 3) * 1.1;
      const tone = i < 5 ? 0xd2a070 : i < 10 ? 0xc4b09a : 0xb8aa9a;
      stemBits.push(puff(stem, spriteMat(TEX.ash, tone, 0.62, false), rad * 2.05, (Math.random() - 0.5) * 1.1, y, (Math.random() - 0.5) * 1.1));
      if (i < 7) emberBits.push(puff(stem, spriteMat(TEX.ember, 0xff9a40, 0.48, true), 8 + (i % 3) * 1.6, (Math.random() - 0.5) * 1.6, y + 1, (Math.random() - 0.5) * 1.6));
    }

    const cap = new THREE.Group();
    cap.position.y = 38;
    root.add(cap);
    const capBits = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      capBits.push(puff(cap, spriteMat(TEX.smoke, 0x6a5c50, 0.7, false), 24, Math.cos(a) * 26, -12, Math.sin(a) * 26));
    }
    for (let ring = 0; ring < 3; ring++) {
      const n = 12 + ring * 4;
      const r = 16 + ring * 18;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.16;
        const y = ring === 0 ? 8 : ring === 1 ? 2 : -4;
        const hot = ring === 0 && i % 4 === 0;
        capBits.push(puff(
          cap,
          spriteMat(hot ? TEX.fire : TEX.ash, hot ? 0xff9a40 : ((i + ring) % 2 ? 0xe4d4c0 : 0xf0e4d4), hot ? 0.32 : 0.78, hot),
          26 + ring * 6,
          Math.cos(a) * r,
          y,
          Math.sin(a) * r
        ));
      }
    }
    capBits.push(puff(cap, spriteMat(TEX.ash, 0xf0e4d4, 0.8, false), 36, 0, 16, 0));
    capBits.push(puff(cap, spriteMat(TEX.ash, 0xd8c8b4, 0.7, false), 30, 0, 4, 0));
    capBits.push(puff(cap, spriteMat(TEX.fire, 0xffb050, 0.26, true), 16, 0, 2, 0));

    const dustBits = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      dustBits.push(puff(root, spriteMat(TEX.dust, 0xe0c090, 0.3, true), 26, Math.cos(a) * 22, 5, Math.sin(a) * 22));
    }

    const light = new THREE.PointLight(0xffe0a0, 0, 1800, 1.4);
    light.position.y = 48;
    root.add(light);

    const fx = {
      root, flash, groundFlash, shock, shock2, dustRing, fireball, fireBits,
      stem, cap, stemBits, emberBits, capBits, dustBits, light, t: 0, life: 12.4,
    };
    live.push(fx);
    return fx;
  }

  function update(dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const f = live[i];
      f.t += dt;
      const t = f.t;
      const flashK = Math.max(0, 1 - t / 0.28);
      f.flash.material.opacity = flashK * 0.62;
      f.flash.scale.setScalar(22 + t * 42);
      f.flash.visible = flashK > 0.02;
      f.groundFlash.material.opacity = flashK * 0.7;
      f.groundFlash.scale.setScalar(1 + t * 10);
      f.groundFlash.visible = flashK > 0.02;
      f.light.intensity = flashK * 18 + Math.max(0, 7 - t * 1.4);

      const ballK = Math.max(0, 1 - t / 1.9);
      f.fireball.visible = t < 2.4;
      f.fireball.position.y = Math.min(36, t * 16);
      f.fireball.scale.setScalar(1 + Math.min(t, 1.5) * 0.7);
      for (const b of f.fireBits) {
        b.material.opacity = (b.userData.baseOp || 0.8) * Math.max(0.06, ballK);
        b.material.rotation += dt * 0.35;
      }

      const shockR = 16 + t * 92;
      f.shock.scale.setScalar(shockR / 16);
      f.shock.material.uniforms.uOpacity.value = Math.max(0, 0.78 - t * 0.16);
      f.shock2.scale.setScalar((12 + t * 118) / 12);
      f.shock2.material.uniforms.uOpacity.value = Math.max(0, 0.5 - t * 0.18);
      f.dustRing.scale.setScalar((14 + t * 128) / 14);
      f.dustRing.material.uniforms.uOpacity.value = Math.max(0, 0.38 - t * 0.1);
      for (const d of f.dustBits) {
        d.position.x *= 1 + dt * 0.42;
        d.position.z *= 1 + dt * 0.42;
        d.scale.multiplyScalar(1 + dt * 0.22);
        d.material.opacity = Math.max(0, (d.userData.baseOp || 0.36) * (1 - t * 0.2));
      }

      const rise = Math.min(1, t / 2.8);
      const riseEase = rise * rise * (3 - 2 * rise);
      f.stem.position.y = riseEase * 6;
      f.stem.scale.set(0.72 + riseEase * 0.38, 0.22 + riseEase * 1.18, 0.72 + riseEase * 0.38);
      for (const b of f.stemBits) {
        b.material.rotation += dt * 0.16;
        b.material.opacity = Math.max(0.34, (b.userData.baseOp || 0.62) - dt * 0.012);
      }
      for (const b of f.emberBits) {
        b.material.opacity = Math.max(0.04, (b.userData.baseOp || 0.48) * Math.max(0, 1 - t / 3.2));
        b.position.y += dt * 4.2;
      }

      const capK = Math.max(0, Math.min(1, (t - 0.38) / 2.4));
      const capEase = capK * capK * (3 - 2 * capK);
      f.cap.position.y = 28 + capEase * 118;
      f.cap.scale.set(0.28 + capEase * 1.72, 0.26 + capEase * 0.88, 0.28 + capEase * 1.72);
      f.cap.rotation.y += dt * 0.07;
      for (const b of f.capBits) {
        b.material.rotation += dt * 0.1;
        if (t > 7.2) b.material.opacity = Math.max(0.12, (b.userData.baseOp || 0.74) * (1 - (t - 7.2) / 5.2));
      }

      if (t > 7.4) {
        f.root.traverse((o) => {
          if (o.material && o.material.opacity != null && o.parent !== f.cap) o.material.opacity *= 0.992;
          if (o.material?.uniforms?.uOpacity) o.material.uniforms.uOpacity.value *= 0.99;
        });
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
