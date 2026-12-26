// Build 93: multi-stage MOAB mushroom cloud — flash, shockwave, stem, billowing cap.
import * as THREE from "three";

function glow(hex, op = 0.9) {
  return new THREE.MeshBasicMaterial({
    color: hex, transparent: true, opacity: op, blending: THREE.AdditiveBlending,
    depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
  });
}

function smokeMat(hex, op = 0.72) {
  return new THREE.MeshLambertMaterial({
    color: hex, transparent: true, opacity: op, depthWrite: false, fog: false,
  });
}

export function createMoabFx(scene) {
  const live = [];

  function puff(parent, mat, r, x, y, z, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  }

  function detonate(pos, groundY) {
    const root = new THREE.Group();
    root.position.set(pos.x, groundY, pos.z);
    root.scale.setScalar(2.15);
    scene.add(root);

    const flash = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 12), glow(0xfff6d0, 1));
    flash.scale.setScalar(1.2);
    root.add(flash);

    const shock = new THREE.Mesh(new THREE.RingGeometry(8, 14, 48).rotateX(-Math.PI / 2), glow(0xffe08a, 0.85));
    shock.position.y = 1.4;
    root.add(shock);

    const shock2 = new THREE.Mesh(new THREE.RingGeometry(4, 9, 40).rotateX(-Math.PI / 2), glow(0xff9a40, 0.7));
    shock2.position.y = 2.2;
    root.add(shock2);

    const stem = new THREE.Group();
    root.add(stem);
    const stemBits = [];
    for (let i = 0; i < 10; i++) {
      const fire = i < 5;
      const m = puff(stem, fire ? glow(i < 2 ? 0xfff0b0 : 0xff7a22, 0.78) : smokeMat(0x3a3028, 0.7), 7 + i * 0.6, (Math.random() - 0.5) * 6, 8 + i * 9, (Math.random() - 0.5) * 6, 0.7, 1.35, 0.7);
      stemBits.push(m);
    }

    const cap = new THREE.Group();
    cap.position.y = 78;
    root.add(cap);
    const capBits = [];
    const under = puff(cap, glow(0xff8a28, 0.55), 22, 0, -6, 0, 1.6, 0.55, 1.6);
    capBits.push(under);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 16 + (i % 3) * 7;
      const dark = i % 2 === 0;
      const m = puff(cap, dark ? smokeMat(0x2a2420, 0.78) : glow(0xff6a22, 0.42), 11 + (i % 4), Math.cos(a) * r, (i % 3) * 4, Math.sin(a) * r, 1.15, 0.72, 1.15);
      capBits.push(m);
    }
    puff(cap, smokeMat(0x1c1816, 0.82), 26, 0, 8, 0, 1.35, 0.7, 1.35);

    const light = new THREE.PointLight(0xffe0a0, 0, 1800, 1.4);
    light.position.y = 40;
    root.add(light);

    const fx = { root, flash, shock, shock2, stem, cap, stemBits, capBits, light, t: 0, life: 7.4 };
    live.push(fx);
    return fx;
  }

  function update(dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const f = live[i];
      f.t += dt;
      const t = f.t;
      const flashK = Math.max(0, 1 - t / 0.28);
      f.flash.material.opacity = flashK;
      f.flash.scale.setScalar(1.2 + t * 28);
      f.flash.visible = flashK > 0.02;
      f.light.intensity = flashK * 28 + Math.max(0, 8 - t * 2);

      const shockR = 12 + t * 92;
      f.shock.scale.setScalar(shockR / 12);
      f.shock.material.opacity = Math.max(0, 0.9 - t * 0.28);
      f.shock2.scale.setScalar((8 + t * 70) / 8);
      f.shock2.material.opacity = Math.max(0, 0.7 - t * 0.32);

      const rise = Math.min(1, t / 2.4);
      f.stem.position.y = rise * 18;
      f.stem.scale.set(0.7 + rise * 0.55, 0.4 + rise * 1.15, 0.7 + rise * 0.55);
      for (const b of f.stemBits) {
        b.rotation.y += dt * 0.4;
        if (b.material.opacity != null) b.material.opacity = Math.max(0.12, (b.material.opacity || 0.7) - dt * 0.04);
      }

      const capK = Math.max(0, Math.min(1, (t - 0.55) / 2.1));
      f.cap.position.y = 42 + capK * 78;
      f.cap.scale.setScalar(0.25 + capK * 1.55);
      f.cap.rotation.y += dt * 0.18;
      for (const b of f.capBits) b.rotation.y += dt * 0.25;

      if (t > 4.2) {
        const fade = Math.max(0, 1 - (t - 4.2) / 3.2);
        f.root.traverse((o) => { if (o.material && o.material.opacity != null) o.material.opacity *= 0.985; });
        f.root.scale.setScalar(1 + (1 - fade) * 0.15);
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
