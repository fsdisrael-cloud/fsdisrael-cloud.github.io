// Build 90: volumetric cinema explosions, Mach-cone vapor ring, oasis sun shimmer.
import * as THREE from "three";

const BOOMS = 8;

function addMat(color, opacity = 0.9) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}

function smokeMat(color, opacity = 0.55) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, fog: true, side: THREE.DoubleSide,
  });
}

export function createCinemaFx(scene) {
  const pool = [];
  for (let i = 0; i < BOOMS; i++) {
    const g = new THREE.Group();
    g.visible = false;
    g.frustumCulled = false;
    const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), addMat(0xfff6e0, 0.98));
    flash.name = "flash";
    g.add(flash);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), addMat(0xffc060, 0.92));
    core.name = "core";
    g.add(core);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 1.0, 48), addMat(0xffe8b0, 0.85));
    ring.name = "ring";
    g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.08, 40), addMat(0xff7a28, 0.55));
    ring2.name = "ring2";
    g.add(ring2);
    const puffs = [];
    for (let k = 0; k < 10; k++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), addMat(k % 2 ? 0xff4a18 : 0xff8a28, 0.78));
      puff.name = "puff" + k;
      g.add(puff);
      puffs.push(puff);
    }
    const sparks = [];
    for (let k = 0; k < 14; k++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), addMat(k % 3 ? 0xffd080 : 0xfff2c8, 0.95));
      g.add(sp);
      sparks.push({ m: sp, v: new THREE.Vector3(), spin: Math.random() * 8 });
    }
    const smokes = [];
    for (let k = 0; k < 7; k++) {
      const sm = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), smokeMat(k % 2 ? 0x1a1614 : 0x2a221c, 0.5));
      g.add(sm);
      smokes.push(sm);
    }
    scene.add(g);
    pool.push({ g, flash, core, ring, ring2, puffs, sparks, smokes, t: 0, life: 2.4, size: 18, active: false, hold: false });
  }

  const mach = new THREE.Group();
  mach.name = "machCone90";
  const ringM = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.38, 10, 56),
    new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })
  );
  ringM.rotation.x = Math.PI / 2;
  ringM.name = "machRing";
  mach.add(ringM);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(7.6, 14.5, 28, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })
  );
  cone.rotation.x = Math.PI / 2;
  cone.position.z = 4.2;
  cone.name = "machCone";
  mach.add(cone);
  const vapor = new THREE.Mesh(
    new THREE.TorusGeometry(5.2, 0.72, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })
  );
  vapor.rotation.x = Math.PI / 2;
  vapor.position.z = -0.4;
  mach.add(vapor);
  scene.add(mach);
  let machK = 0, machWhoosh = false;

  function spawnBoom(p, size = 18, big = 1, hold = false) {
    const b = pool.find((x) => !x.active) || pool[0];
    b.active = true; b.hold = !!hold; b.t = hold ? 0.34 : 0; b.life = 2.15 + big * 0.35; b.size = size * (0.92 + big * 0.18);
    b.g.visible = true; b.g.position.copy(p);
    for (const s of b.sparks) {
      s.v.set((Math.random() - 0.5) * size * 4.2, size * (0.6 + Math.random() * 2.4), (Math.random() - 0.5) * size * 4.2);
      s.m.position.set(0, 0, 0);
      s.m.visible = true;
    }
    for (let i = 0; i < b.puffs.length; i++) {
      const a = (i / b.puffs.length) * Math.PI * 2;
      b.puffs[i].position.set(Math.cos(a) * size * 0.18, size * 0.08, Math.sin(a) * size * 0.18);
      b.puffs[i].userData.dir = new THREE.Vector3(Math.cos(a), 0.35 + Math.random() * 0.4, Math.sin(a));
    }
    return b;
  }

  function tickBooms(dt, camera) {
    for (const b of pool) {
      if (!b.active) continue;
      if (!b.hold) b.t += dt;
      const k = Math.min(1, b.t / b.life);
      const s = b.size;
      const flashK = Math.max(0, 1 - b.t / 0.12);
      b.flash.scale.setScalar(s * (0.28 + (1 - flashK) * 0.35));
      b.flash.material.opacity = 0.98 * flashK;
      b.flash.visible = flashK > 0.02;
      const coreK = Math.max(0, 1 - k * 1.35);
      b.core.scale.setScalar(s * (0.38 + k * 0.55));
      b.core.material.opacity = 0.9 * Math.max(coreK, b.hold ? 0.62 : 0);
      b.core.material.color.setHex(k < 0.22 ? 0xfff1c0 : k < 0.5 ? 0xff8a28 : 0xff3a14);
      const rk = Math.min(1, b.t / 0.55);
      b.ring.scale.setScalar(s * (0.38 + rk * 1.15));
      b.ring.material.opacity = 0.88 * Math.max(1 - rk, b.hold ? 0.78 : 0);
      b.ring2.scale.setScalar(s * (0.32 + rk * 2.3));
      b.ring2.material.opacity = 0.58 * Math.max(1 - rk, b.hold ? 0.6 : 0);
      if (camera) {
        b.ring.quaternion.copy(camera.quaternion);
        b.ring2.quaternion.copy(camera.quaternion);
      }
      for (let i = 0; i < b.puffs.length; i++) {
        const puff = b.puffs[i], dir = puff.userData.dir || new THREE.Vector3(0, 1, 0);
        const pk = Math.min(1, b.t / 0.9);
        puff.position.addScaledVector(dir, dt * s * 0.55);
        puff.position.y += dt * s * 0.18;
        puff.scale.setScalar(s * (0.38 + pk * 0.85));
        puff.material.opacity = 0.9 * Math.max(0, 1 - k * 1.05, b.hold ? 0.72 : 0);
        puff.material.color.setHex(pk < 0.35 ? 0xffb040 : pk < 0.7 ? 0xff4a18 : 0x8a1810);
      }
      for (const sp of b.sparks) {
        sp.v.y -= 28 * dt;
        sp.m.position.addScaledVector(sp.v, dt);
        sp.m.rotation.x += sp.spin * dt;
        sp.m.scale.setScalar(0.7 + Math.sin(b.t * 18 + sp.spin) * 0.25);
        sp.m.material.opacity = Math.max(0, 0.95 * (1 - k * 1.2));
      }
      for (let i = 0; i < b.smokes.length; i++) {
        const sm = b.smokes[i];
        const sk = Math.min(1, Math.max(0, (b.t - 0.12) / 1.6));
        sm.position.set(((i % 3) - 1) * s * 0.18, s * (0.2 + sk * 2.4) + i * 0.4, ((i % 2) - 0.5) * s * 0.16);
        sm.scale.setScalar(s * (0.28 + sk * 0.95));
        sm.material.opacity = 0.48 * sk * (1 - k * 0.55);
      }
      if (!b.hold && k >= 1) { b.active = false; b.g.visible = false; }
    }
  }

  function attachMach(plane) {
    if (!plane) { if (mach.parent !== scene) scene.add(mach); mach.visible = false; return; }
    if (mach.parent !== plane) plane.add(mach);
  }

  function tickMach(dt, { plane, player, throttle = 0, boost = 0, craft = "jet", crashing = false, audio } = {}) {
    const liveCraft = craft === "jet" || craft === "roadster" || craft === "spacecraft";
    const live = !!(plane && player && !crashing && liveCraft && plane.visible);
    attachMach(live ? plane : null);
    const want = live && (throttle > 0.9 || boost);
    machK += ((want ? 1 : 0) - machK) * (1 - Math.exp(-dt * (want ? 9 : 4)));
    mach.visible = machK > 0.04;
    const pulse = 0.92 + 0.08 * Math.sin((player ? player.speed : 0) * 0.04 + performance.now() * 0.012);
    ringM.material.opacity = 0.78 * machK * pulse;
    cone.material.opacity = 0.32 * machK;
    vapor.material.opacity = 0.48 * machK * pulse;
    ringM.scale.setScalar(0.92 + machK * 0.18 + (boost ? 0.08 : 0));
    vapor.scale.setScalar(1 + 0.06 * Math.sin(performance.now() * 0.02));
    if (want && !machWhoosh) {
      machWhoosh = true;
      try { audio?.sonicBoom?.(); audio?.whoosh?.(); } catch { /* ignore */ }
    }
    if (!want) machWhoosh = false;
    return { on: machK > 0.2, k: machK };
  }

  function clear() {
    for (const b of pool) { b.active = false; b.hold = false; b.g.visible = false; }
    mach.visible = false; machK = 0;
  }

  function liveBooms() { return pool.filter((b) => b.active).length; }

  return { spawnBoom, tickBooms, tickMach, attachMach, clear, liveBooms, mach };
}

export function makeOasisLakeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: new THREE.Vector3(0.42, 0.78, 0.28).normalize() },
      uCam: { value: new THREE.Vector3() },
    },
    vertexShader: `
      varying vec3 vWP; varying vec3 vN;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uSun, uCam;
      varying vec3 vWP; varying vec3 vN;
      void main(){
        vec3 V = normalize(uCam - vWP);
        vec3 N = normalize(vN);
        float ripple = sin(vWP.x * 0.085 + uTime * 1.6) * 0.5 + sin(vWP.z * 0.11 - uTime * 1.3) * 0.5;
        N = normalize(N + vec3(ripple * 0.08, 0.0, ripple * 0.06));
        vec3 H = normalize(uSun + V);
        float spec = pow(max(dot(N, H), 0.0), 180.0);
        float spark = pow(max(dot(N, H), 0.0), 640.0);
        float path = pow(max(dot(reflect(-uSun, N), V), 0.0), 22.0);
        vec3 deep = vec3(0.04, 0.38, 0.40);
        vec3 shallow = vec3(0.12, 0.72, 0.68);
        vec3 col = mix(deep, shallow, 0.45 + 0.2 * ripple);
        col += vec3(1.0, 0.92, 0.72) * (spec * 2.4 + spark * 4.8 + path * 1.8);
        gl_FragColor = vec4(col, 0.94);
      }`,
  });
}

export function tickOasisLake(mesh, camera, elapsed) {
  if (!mesh?.material?.uniforms) return;
  mesh.material.uniforms.uTime.value = elapsed;
  if (camera) mesh.material.uniforms.uCam.value.copy(camera.position);
}
