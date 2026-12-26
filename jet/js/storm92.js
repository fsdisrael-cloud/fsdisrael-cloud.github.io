// Build 92: cinematic Storm Carrier — sweeping searchlights, forked lightning, OLS meatball, deck lights.
import * as THREE from "three";

const CONE_VS = `
  varying vec3 vWP; varying vec3 vN; varying vec2 vUv;
  void main(){
    vUv = uv; vN = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const CONE_FS = `
  varying vec3 vWP; varying vec3 vN; varying vec2 vUv;
  uniform vec3 uCam; uniform float uOp; uniform vec3 uCol;
  void main(){
    float d = length(vWP - uCam);
    float near = smoothstep(18.0, 70.0, d);
    float far = 1.0 - smoothstep(260.0, 420.0, d);
    float rim = pow(1.0 - abs(vN.z), 1.35);
    float shaft = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
    float a = uOp * near * far * (0.22 + 0.78 * rim) * shaft;
    if (a < 0.012) discard;
    gl_FragColor = vec4(uCol, a);
  }`;

function glowMat(hex, k = 2.4) {
  const c = new THREE.Color(hex).multiplyScalar(k);
  return new THREE.MeshBasicMaterial({ color: c, toneMapped: false, fog: false, transparent: true, opacity: 0.96 });
}

function makeCone(len, rad, col) {
  const geo = new THREE.ConeGeometry(rad, len, 22, 1, true);
  geo.translate(0, -len * 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, fog: false,
    uniforms: {
      uCam: { value: new THREE.Vector3() },
      uOp: { value: 0.42 },
      uCol: { value: new THREE.Color(col) },
    },
    vertexShader: CONE_VS, fragmentShader: CONE_FS,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  return mesh;
}

function jaggedBolt(from, to, forks = 2) {
  const pts = [from.clone()];
  const segs = 11;
  const dir = to.clone().sub(from);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const p = from.clone().addScaledVector(dir, t);
    const j = (1 - Math.abs(t - 0.5) * 1.2) * 18;
    p.x += (Math.random() - 0.5) * j;
    p.z += (Math.random() - 0.5) * j;
    p.y += (Math.random() - 0.5) * 8;
    pts.push(p);
  }
  pts.push(to.clone());
  const group = new THREE.Group();
  const boltMat = new THREE.MeshBasicMaterial({
    color: 0xf4fbff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending,
    depthWrite: false, fog: false,
  });
  boltMat.userData.baseOp = 0.98;
  const glowMatBolt = new THREE.MeshBasicMaterial({
    color: 0x8fd0ff, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending,
    depthWrite: false, fog: false,
  });
  glowMatBolt.userData.baseOp = 0.42;
  const up = new THREE.Vector3(0, 1, 0);
  const mk = (arr, w) => {
    for (let i = 0; i < arr.length - 1; i++) {
      const a = arr[i], b = arr[i + 1];
      const dir = b.clone().sub(a);
      const len = Math.max(0.4, dir.length());
      const core = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.55, w * 0.55, len, 5), boltMat);
      const halo = new THREE.Mesh(new THREE.CylinderGeometry(w * 1.7, w * 1.7, len, 5), glowMatBolt);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
      core.position.copy(mid); halo.position.copy(mid);
      core.quaternion.copy(q); halo.quaternion.copy(q);
      core.frustumCulled = false; halo.frustumCulled = false;
      group.add(core); group.add(halo);
    }
  };
  mk(pts, 2);
  for (let f = 0; f < forks; f++) {
    const i = 3 + Math.floor(Math.random() * 5);
    const a = pts[Math.min(i, pts.length - 2)].clone();
    const b = a.clone().add(new THREE.Vector3((Math.random() - 0.5) * 70, -28 - Math.random() * 40, (Math.random() - 0.5) * 70));
    const mid = a.clone().lerp(b, 0.5);
    mid.x += (Math.random() - 0.5) * 16; mid.z += (Math.random() - 0.5) * 16;
    mk([a, mid, b], 1);
  }
  return group;
}

export function createStormCarrierFx(scene) {
  const root = new THREE.Group();
  root.name = "storm92";
  scene.add(root);

  const lights = [];
  const bolts = [];
  let carrier = null;
  let deck = null;
  let flash = 0;
  let flashLight = new THREE.PointLight(0xc8e4ff, 0, 2400, 1.4);
  flashLight.position.set(0, 420, 0);
  scene.add(flashLight);

  function clearDeck() {
    if (deck) {
      deck.traverse((o) => { o.geometry?.dispose?.(); if (o.material && o.material !== deck.userData?.keep) o.material?.dispose?.(); });
      if (deck.parent) deck.parent.remove(deck);
      deck = null;
    }
    lights.length = 0;
  }

  function attach(obj) {
    if (!obj) return null;
    if (carrier === obj && deck) return deck;
    clearDeck();
    carrier = obj;
    deck = new THREE.Group();
    deck.name = "storm92-deck";
    obj.add(deck);

    const amber = glowMat(0xffb040, 2.8);
    const green = glowMat(0x3dff8a, 2.6);
    const red = glowMat(0xff3a32, 2.7);
    const white = glowMat(0xfff2c8, 2.2);
    const sph = new THREE.SphereGeometry(0.55, 8, 6);

    // Deck edge: port red, starboard green, stern amber.
    for (let i = 0; i < 22; i++) {
      const z = -140 + i * 13.2;
      const L = new THREE.Mesh(sph, red); L.position.set(-33.4, 16.7, z); L.scale.setScalar(0.95); deck.add(L);
      const R = new THREE.Mesh(sph, green); R.position.set(33.4, 16.7, z); R.scale.setScalar(0.95); deck.add(R);
    }
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(sph, amber); m.position.set(-24 + i * 5.3, 16.75, 146); m.scale.setScalar(0.8); deck.add(m);
    }
    // Illuminated centerline / approach strip.
    const stripM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.4, 0.7), toneMapped: false, fog: false });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 268), stripM);
    strip.position.set(0, 16.28, -4); deck.add(strip);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(sph, white); m.position.set(0, 16.55, -128 + i * 16); m.scale.setScalar(0.62); deck.add(m);
    }

    // Optical landing system meatball, port side of the landing area.
    const ols = new THREE.Group();
    ols.position.set(-30.5, 18.4, 78);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.2, 1.6), new THREE.MeshLambertMaterial({ color: 0x1a1e24 }));
    ols.add(box);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), glowMat(0xffc040, 4.2));
    ball.position.set(-0.9, 0.15, 0); ols.add(ball);
    const ballGlow = new THREE.PointLight(0xffb040, 2.4, 48, 2); ballGlow.position.copy(ball.position); ols.add(ballGlow);
    for (const y of [-2.4, 2.4]) {
      const d = new THREE.Mesh(sph, green); d.position.set(-0.85, y, 0); d.scale.setScalar(0.7); ols.add(d);
    }
    deck.add(ols);
    deck.userData.meatball = ball;

    // Three sweeping volumetric searchlights on island + deck.
    const mounts = [
      { x: 25.2, y: 38.5, z: -9, yaw: 0.2, pitch: 0.28, len: 380, rad: 26, col: 0xd8eeff, spd: 0.28 },
      { x: 22.4, y: 32.2, z: -18, yaw: -0.55, pitch: 0.22, len: 340, rad: 22, col: 0xc8e4ff, spd: 0.22 },
      { x: 8.0, y: 17.6, z: 132, yaw: 3.05, pitch: 0.26, len: 320, rad: 20, col: 0xfff1c8, spd: 0.18 },
    ];
    for (let i = 0; i < mounts.length; i++) {
      const m = mounts[i];
      const pivot = new THREE.Group();
      pivot.position.set(m.x, m.y, m.z);
      const cone = makeCone(m.len, m.rad, m.col);
      cone.rotation.x = m.pitch;
      pivot.add(cone);
      const lamp = new THREE.Mesh(sph, glowMat(m.col, 3.4));
      lamp.scale.setScalar(1.35); pivot.add(lamp);
      const spot = new THREE.SpotLight(m.col, 3.2, 520, 0.28, 0.55, 1.1);
      spot.position.set(0, 0, 0);
      spot.target.position.set(0, -80, -40);
      pivot.add(spot); pivot.add(spot.target);
      deck.add(pivot);
      lights.push({ pivot, cone, spot, baseYaw: m.yaw, spd: m.spd, ph: i * 1.7, pitch: m.pitch });
    }
    return deck;
  }

  function spawnBolt(camPos, force = false) {
    if (!camPos) return null;
    const origin = camPos.clone();
    const dist = force ? 220 : 380 + Math.random() * 520;
    const ang = force ? 0.18 : Math.random() * Math.PI * 2;
    origin.x += Math.sin(ang) * dist * (force ? 0.35 : 1);
    origin.z -= force ? dist * 0.55 : dist;
    origin.y += force ? 210 : 260 + Math.random() * 180;
    const end = origin.clone();
    end.y -= force ? 150 : 160 + Math.random() * 90;
    end.x += (Math.random() - 0.5) * 80;
    end.z += (Math.random() - 0.5) * 80;
    const g = jaggedBolt(origin, end, 2 + (Math.random() * 2 | 0));
    g.userData.life = force ? 1.15 : 0.28 + Math.random() * 0.18;
    scene.add(g);
    bolts.push(g);
    flash = 1;
    flashLight.position.copy(origin);
    flashLight.intensity = 18;
    return g;
  }

  function update(dt, cam, elapsed, storm) {
    const t = elapsed || 0;
    if (deck) deck.visible = !!storm || !!carrier;
    for (const L of lights) {
      const sweep = Math.sin(t * L.spd + L.ph) * 0.85;
      L.pivot.rotation.y = L.baseYaw + sweep;
      L.cone.rotation.x = L.pitch + Math.sin(t * 0.35 + L.ph) * 0.08;
      if (L.cone.material?.uniforms) {
        L.cone.material.uniforms.uCam.value.copy(cam);
        L.cone.material.uniforms.uOp.value = (storm ? 0.48 : 0.18) + 0.08 * Math.sin(t * 2.4 + L.ph) + flash * 0.22;
      }
      L.spot.intensity = storm ? 2.6 + flash * 4 : 0.8;
      L.cone.visible = !!storm;
    }
    if (flash > 0) {
      flash = Math.max(0, flash - dt * 3.2);
      flashLight.intensity = flash * 22;
    } else flashLight.intensity = 0;
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.userData.life -= dt;
      const a = Math.max(0, Math.min(1, b.userData.life * 2.4));
      b.traverse((o) => { if (o.material && o.material.opacity != null) o.material.opacity = (o.material.userData?.baseOp ?? 1) * a; });
      if (b.userData.life <= 0) {
        scene.remove(b);
        b.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
        bolts.splice(i, 1);
      }
    }
  }

  function clear() {
    clearDeck();
    carrier = null;
    for (const b of bolts) {
      scene.remove(b);
      b.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    }
    bolts.length = 0;
    flash = 0; flashLight.intensity = 0;
  }

  return {
    attach, update, spawnBolt, clear,
    liveBolts: () => bolts.length,
    lightCount: () => lights.length,
    hasMeatball: () => !!deck?.userData?.meatball,
    flash: () => flash,
  };
}
