// Build 201: cinematic MOAB — golden-white shockwave, towering fiery mushroom, resonant blast.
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
    root.scale.setScalar(1.85);
    scene.add(root);

    const flash = new THREE.Mesh(new THREE.SphereGeometry(22, 18, 14), glow(0xfff8e0, 1));
    flash.scale.setScalar(1.35);
    root.add(flash);

    const fireball = new THREE.Mesh(new THREE.SphereGeometry(16, 16, 12), glow(0xffb040, 0.92));
    fireball.position.y = 10;
    root.add(fireball);

    const shock = new THREE.Mesh(new THREE.RingGeometry(10, 18, 64).rotateX(-Math.PI / 2), glow(0xffe7a0, 0.98));
    shock.position.y = 1.6;
    root.add(shock);

    const shock2 = new THREE.Mesh(new THREE.RingGeometry(6, 12, 48).rotateX(-Math.PI / 2), glow(0xffe08a, 0.82));
    shock2.position.y = 2.6;
    root.add(shock2);

    const shock3 = new THREE.Mesh(new THREE.RingGeometry(3, 7, 40).rotateX(-Math.PI / 2), glow(0xffffff, 0.7));
    shock3.position.y = 3.4;
    root.add(shock3);

    const stem = new THREE.Group();
    root.add(stem);
    const stemBits = [];
    for (let i = 0; i < 12; i++) {
      const fire = i < 7;
      const m = puff(stem, fire ? glow(i < 3 ? 0xfff0b0 : 0xff7a22, 0.82) : smokeMat(0x3a3028, 0.72), 8 + i * 0.7, (Math.random() - 0.5) * 7, 10 + i * 11, (Math.random() - 0.5) * 7, 0.72, 1.45, 0.72);
      stemBits.push(m);
    }

    const cap = new THREE.Group();
    cap.position.y = 96;
    root.add(cap);
    const capBits = [];
    const under = puff(cap, glow(0xff8a28, 0.62), 26, 0, -8, 0, 1.7, 0.58, 1.7);
    capBits.push(under);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 18 + (i % 3) * 8;
      const dark = i % 2 === 0;
      const m = puff(cap, dark ? smokeMat(0x2a2420, 0.8) : glow(0xff6a22, 0.48), 12 + (i % 4), Math.cos(a) * r, (i % 3) * 5, Math.sin(a) * r, 1.2, 0.76, 1.2);
      capBits.push(m);
    }
    puff(cap, smokeMat(0x1c1816, 0.84), 30, 0, 10, 0, 1.42, 0.74, 1.42);
    puff(cap, glow(0xffc060, 0.38), 18, 0, 2, 0, 1.5, 0.7, 1.5);

    const light = new THREE.PointLight(0xffe0a0, 0, 2200, 1.35);
    light.position.y = 48;
    root.add(light);

    const fx = { root, flash, fireball, shock, shock2, shock3, stem, cap, stemBits, capBits, light, t: 0, life: 7.8 };
    live.push(fx);
    return fx;
  }

  function update(dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const f = live[i];
      f.t += dt;
      const t = f.t;
      const flashK = Math.max(0, 1 - t / 0.32);
      f.flash.material.opacity = flashK;
      f.flash.scale.setScalar(1.35 + t * 34);
      f.flash.visible = flashK > 0.02;
      f.light.intensity = flashK * 36 + Math.max(0, 10 - t * 2.1);

      const ballK = Math.max(0, 1 - t / 1.6);
      f.fireball.visible = ballK > 0.04;
      f.fireball.material.opacity = 0.35 + ballK * 0.6;
      f.fireball.scale.setScalar(1 + t * 2.4);
      f.fireball.position.y = 10 + t * 18;

      const shockR = 14 + t * 118;
      f.shock.scale.setScalar(shockR / 14);
      f.shock.material.opacity = Math.max(0, 0.95 - t * 0.24);
      f.shock2.scale.setScalar((10 + t * 92) / 10);
      f.shock2.material.opacity = Math.max(0, 0.78 - t * 0.28);
      f.shock3.scale.setScalar((6 + t * 70) / 6);
      f.shock3.material.opacity = Math.max(0, 0.7 - t * 0.34);

      const rise = Math.min(1, t / 2.2);
      f.stem.position.y = rise * 26;
      f.stem.scale.set(0.72 + rise * 0.62, 0.42 + rise * 1.35, 0.72 + rise * 0.62);
      for (const b of f.stemBits) {
        b.rotation.y += dt * 0.4;
        if (b.material.opacity != null) b.material.opacity = Math.max(0.12, (b.material.opacity || 0.7) - dt * 0.035);
      }

      const capK = Math.max(0, Math.min(1, (t - 0.42) / 2.0));
      f.cap.position.y = 48 + capK * 96;
      f.cap.scale.setScalar(0.28 + capK * 1.72);
      f.cap.rotation.y += dt * 0.18;
      for (const b of f.capBits) b.rotation.y += dt * 0.25;

      if (t > 4.4) {
        const fade = Math.max(0, 1 - (t - 4.4) / 3.4);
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
