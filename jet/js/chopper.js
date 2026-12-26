// Build 88: dark tactical attack helicopter + collective / cyclic flight.
import * as THREE from "three";

const PI = Math.PI;

function pbr(o) {
  return new THREE.MeshPhysicalMaterial({ envMapIntensity: 1.22, ...o });
}

export function createPlayerChopper() {
  const root = new THREE.Group();
  const olive = pbr({ color: 0x2a333c, metalness: 0.32, roughness: 0.44, clearcoat: 0.22, clearcoatRoughness: 0.36, emissive: 0x12181e, emissiveIntensity: 0.16 });
  const dark = pbr({ color: 0x1a2128, metalness: 0.46, roughness: 0.38, emissive: 0x0c1014, emissiveIntensity: 0.08 });
  const glass = pbr({ color: 0x4a7080, metalness: 0.18, roughness: 0.05, transparent: true, opacity: 0.52, envMapIntensity: 1.85, clearcoat: 1, clearcoatRoughness: 0.08 });
  const metal = pbr({ color: 0x5a6268, metalness: 0.82, roughness: 0.28 });
  const pod = pbr({ color: 0x1a2026, metalness: 0.48, roughness: 0.38, emissive: 0x0c1014, emissiveIntensity: 0.08 });
  const add = (geo, mat, pos, rot, scale, parent = root) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    parent.add(m);
    return m;
  };
  add(new THREE.CapsuleGeometry(0.92, 3.55, 8, 14), olive, [0, 0.12, -0.15], [PI / 2, 0, 0]);
  add(new THREE.BoxGeometry(1.15, 0.55, 2.4), olive, [0, 0.42, 0.35]);
  add(new THREE.SphereGeometry(0.82, 16, 12), glass, [0, 0.58, -2.62], null, [0.92, 0.7, 1.42]);
  add(new THREE.SphereGeometry(0.68, 14, 10), glass, [0, 0.98, -1.08], null, [0.8, 0.6, 1.12]);
  add(new THREE.BoxGeometry(0.08, 0.42, 1.55), dark, [0.42, 0.72, -1.85]);
  add(new THREE.BoxGeometry(0.08, 0.42, 1.55), dark, [-0.42, 0.72, -1.85]);
  add(new THREE.BoxGeometry(0.62, 0.38, 0.95), dark, [0, -0.18, -3.62]);
  const chain = add(new THREE.CylinderGeometry(0.055, 0.07, 1.55, 10), metal, [-0.07, -0.88, -3.22], [PI / 2, 0, 0]);
  add(new THREE.CylinderGeometry(0.055, 0.07, 1.55, 10), metal, [0.07, -0.88, -3.22], [PI / 2, 0, 0]);
  const muz = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  muz.position.set(0, -0.88, -4.05);
  root.add(muz);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(2.85, 0.1, 0.92), olive, [s * 1.95, 0.04, 0.18]);
    add(new THREE.BoxGeometry(0.18, 0.28, 0.7), olive, [s * 3.28, -0.08, 0.18]);
    add(new THREE.CylinderGeometry(0.26, 0.3, 1.62, 12), pod, [s * 2.62, -0.32, -0.22], [PI / 2, 0, 0]);
    add(new THREE.CylinderGeometry(0.18, 0.2, 1.15, 10), pod, [s * 2.18, -0.22, 0.42], [PI / 2, 0, 0]);
    for (let k = 0; k < 4; k++) {
      add(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 6), dark, [s * 2.62, -0.32, -0.85 + k * 0.18], [PI / 2, 0, 0]);
    }
    add(new THREE.SphereGeometry(0.4, 10, 8), olive, [s * 0.82, 0.58, 1.18], null, [1, 0.82, 1.35]);
    add(new THREE.CylinderGeometry(0.055, 0.055, 0.95, 8), dark, [s * 0.7, -1.18, -1.42]);
    add(new THREE.BoxGeometry(0.42, 0.08, 0.7), dark, [s * 0.7, -1.62, -1.42]);
  }
  add(new THREE.ConeGeometry(0.4, 6.5, 12), olive, [0, 0.3, 5.45], [-PI / 2, 0, 0]);
  add(new THREE.BoxGeometry(0.1, 1.85, 1.35), olive, [0, 1.38, 8.35]);
  add(new THREE.BoxGeometry(2.7, 0.07, 0.72), olive, [0, 0.58, 7.55]);
  const rotor = new THREE.Group(); rotor.position.set(0, 1.88, 0.15); root.add(rotor);
  add(new THREE.CylinderGeometry(0.2, 0.28, 0.38, 12), metal, [0, 0, 0], null, null, rotor);
  const blades = [];
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.y = (i * PI) / 2; rotor.add(arm);
    const b = add(new THREE.BoxGeometry(0.26, 0.035, 7.7), dark, [0, 0, 3.95], null, null, arm);
    blades.push(b);
  }
  const discMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { uT: { value: 0 }, uSpin: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uT, uSpin;
      void main(){
        vec2 p = vUv * 2.0 - 1.0; float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x) + uT * 22.0 * uSpin;
        float streak = 0.28 + 0.72 * pow(abs(sin(a * 4.0)), 10.0);
        float tip = smoothstep(0.7, 0.98, r);
        float hub = 1.0 - smoothstep(0.0, 0.16, r);
        gl_FragColor = vec4(0.16, 0.18, 0.14, (0.12 + 0.26 * streak + 0.2 * tip + 0.18 * hub) * smoothstep(1.0, 0.18, r));
      }`,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(8.35, 48).rotateX(-PI / 2), discMat);
  disc.position.y = 0.04; rotor.add(disc);
  const tail = new THREE.Group(); tail.position.set(0.24, 1.48, 8.58); root.add(tail);
  for (let i = 0; i < 4; i++) {
    const b = add(new THREE.BoxGeometry(0.05, 0.88, 0.14), dark, [0, 0.44, 0], null, null, tail);
    b.rotation.x = (i * PI) / 2;
  }
  const tailDiscMat = discMat.clone();
  const tailDisc = new THREE.Mesh(new THREE.CircleGeometry(1.05, 28).rotateY(PI / 2), tailDiscMat);
  tail.add(tailDisc);
  const wash = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 8.6, 40),
    new THREE.MeshBasicMaterial({ color: 0xd8e8f0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false }),
  );
  wash.rotation.x = -PI / 2; wash.position.y = -1.6; root.add(wash);
  const navL = new THREE.Object3D(); navL.position.set(-3.2, 0.05, 0.1);
  const navR = new THREE.Object3D(); navR.position.set(3.2, 0.05, 0.1);
  root.add(navL, navR);
  const flame = new THREE.Group(), core = new THREE.Group();
  root.add(flame, core);
  root.scale.setScalar(1.0);
  root.userData = {
    craft: "chopper", rotor, tail, disc, discMat, wash, navL, navR, flame, core, chain, muz,
    radius: 12, eye: new THREE.Vector3(0, 1.15, -1.6),
    hardMissiles: [],
    setGear() {}, gearK: () => 0, gearLen: 0.6,
    burn() {},
    flashGun(on) {
      muz.material.opacity = on ? 0.95 : 0;
      muz.scale.setScalar(on ? 1.1 + Math.random() * 0.7 : 1);
    },
    spin(dt, power) {
      rotor.rotation.y += dt * (10 + power * 28);
      tail.rotation.x += dt * (16 + power * 36);
      discMat.uniforms.uT.value += dt;
      discMat.uniforms.uSpin.value = 0.4 + power;
      tailDiscMat.uniforms.uT.value += dt * 1.4;
      tailDiscMat.uniforms.uSpin.value = 0.5 + power;
      blades.forEach((b) => { b.visible = power < 0.35; });
      disc.visible = power >= 0.2;
      tailDisc.visible = power >= 0.2;
      if (muz.material.opacity > 0) muz.material.opacity *= Math.max(0, 1 - dt * 18);
    },
    setWash(k, sand) {
      wash.material.opacity = Math.max(0, Math.min(0.42, k * 0.85));
      wash.material.color.setHex(sand ? 0xc9a878 : 0xe8f4fa);
      wash.scale.setScalar(1 + k * 0.7);
    },
  };
  return root;
}

const _chopEu = new THREE.Euler(0, 0, 0, "YXZ");
export function stepChopper(player, dt, input) {
  const st = input.stick || { pitch: 0, roll: 0 };
  const collective = input.throttle ?? 0.5;
  const brake = !!input.brake;
  const g = input.groundAt(player.pos.x, player.pos.z);
  const agl = player.pos.y - g;
  player.hopT = (player.hopT || 0) + dt;
  const hoverBob = Math.sin(player.hopT * 2.5) * 0.3;
  const coll = Math.abs(collective - 0.5) < 0.08 ? 0 : (collective - 0.5) * 2;
  let vsWant = coll * (coll > 0 ? 22 : 18);
  if (agl < 16) vsWant += 1.6;
  if (Math.hypot(player.vh || 0, player.vf || 0) > 15) vsWant += 1.1;
  player.vy = (player.vy || 0) + (vsWant - (player.vy || 0)) * (1 - Math.exp(-dt / 0.6));
  const nose = -st.pitch;
  player.pitchWant = THREE.MathUtils.clamp(nose * 0.26, -0.26, 0.35);
  player.bankWant = THREE.MathUtils.clamp(st.roll * 0.44, -0.44, 0.44);
  player.pitch += (player.pitchWant - player.pitch) * (1 - Math.exp(-dt * 4.2));
  player.bank += (player.bankWant - player.bank) * (1 - Math.exp(-dt * 4.2));
  const fwdWant = THREE.MathUtils.clamp(-st.pitch, -0.7, 1) * 75;
  const latWant = st.roll * 25;
  player.vf = (player.vf || 0) + (fwdWant - (player.vf || 0)) * (1 - Math.exp(-dt / 0.6));
  player.vh = (player.vh || 0) + (latWant - (player.vh || 0)) * (1 - Math.exp(-dt / 0.6));
  if (brake) { player.vf *= Math.exp(-dt * 2.4); player.vh *= Math.exp(-dt * 2.4); }
  const cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
  player.vel.set(-sy * player.vf + cy * player.vh, player.vy, -cy * player.vf - sy * player.vh);
  player.speed = Math.hypot(player.vf, player.vh);
  const hover = Math.abs(player.vf || 0) <= 4;
  if (hover) player.yaw -= THREE.MathUtils.clamp(st.roll, -1, 1) * 1.25 * dt;
  else player.yaw -= THREE.MathUtils.clamp(player.vh * 0.012, -0.8, 0.8) * dt;
  player.pos.addScaledVector(player.vel, dt);
  const minY = g + 8, maxY = g + 600;
  if (player.pos.y < minY) { player.pos.y = minY; player.vy = Math.max(0, player.vy); }
  if (player.pos.y > maxY) { player.pos.y = maxY; player.vy = Math.min(0, player.vy); }
  player.pos.y += hoverBob * dt * 0.15;
  player.q.setFromEuler(_chopEu.set(player.pitch, player.yaw, -player.bank, "YXZ"));
  return { agl: player.pos.y - g, wash: Math.max(0, 1 - (player.pos.y - g) / 40) * (0.45 + collective * 0.55) };
}
