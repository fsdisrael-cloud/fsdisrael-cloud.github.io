// Build 80: playable AH-64-style attack chopper + collective / cyclic flight.
import * as THREE from "three";

const PI = Math.PI;

function pbr(o) {
  return new THREE.MeshPhysicalMaterial({ envMapIntensity: 1.15, ...o });
}

export function createPlayerChopper() {
  const root = new THREE.Group();
  const olive = pbr({ color: 0x3a4630, metalness: 0.42, roughness: 0.48 });
  const dark = pbr({ color: 0x161a14, metalness: 0.5, roughness: 0.52 });
  const glass = pbr({ color: 0x0a1210, metalness: 1, roughness: 0.08, transparent: true, opacity: 0.88 });
  const metal = pbr({ color: 0x6a7068, metalness: 0.78, roughness: 0.32 });
  const add = (geo, mat, pos, rot, scale, parent = root) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    parent.add(m);
    return m;
  };
  add(new THREE.CapsuleGeometry(0.95, 3.4, 6, 12), olive, [0, 0.1, -0.2], [PI / 2, 0, 0]);
  add(new THREE.SphereGeometry(0.85, 14, 10), glass, [0, 0.55, -2.55], null, [0.95, 0.72, 1.45]);
  add(new THREE.SphereGeometry(0.7, 12, 8), glass, [0, 0.95, -1.05], null, [0.82, 0.62, 1.15]);
  add(new THREE.BoxGeometry(0.55, 0.42, 0.9), dark, [0, -0.15, -3.55]);
  add(new THREE.CylinderGeometry(0.08, 0.1, 1.35, 8), dark, [0, -0.85, -3.15], [PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(2.6, 0.12, 0.85), olive, [s * 1.85, 0.02, 0.15]);
    add(new THREE.CylinderGeometry(0.28, 0.32, 1.55, 10), metal, [s * 2.55, -0.28, -0.15], [PI / 2, 0, 0]);
    add(new THREE.SphereGeometry(0.42, 10, 8), olive, [s * 0.85, 0.55, 1.15], null, [1, 0.85, 1.4]);
    add(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), dark, [s * 0.72, -1.15, -1.4]);
  }
  add(new THREE.ConeGeometry(0.42, 6.4, 10), olive, [0, 0.28, 5.4], [-PI / 2, 0, 0]);
  add(new THREE.BoxGeometry(0.12, 1.8, 1.3), olive, [0, 1.35, 8.3]);
  add(new THREE.BoxGeometry(2.6, 0.08, 0.7), olive, [0, 0.55, 7.5]);
  const rotor = new THREE.Group(); rotor.position.set(0, 1.85, 0.15); root.add(rotor);
  add(new THREE.CylinderGeometry(0.22, 0.28, 0.35, 10), metal, [0, 0, 0], null, null, rotor);
  const blades = [];
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.y = (i * PI) / 2; rotor.add(arm);
    const b = add(new THREE.BoxGeometry(0.28, 0.04, 7.6), dark, [0, 0, 3.9], null, null, arm);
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
        float a = atan(p.y, p.x) + uT * 18.0 * uSpin;
        float streak = 0.35 + 0.65 * pow(abs(sin(a * 4.0)), 8.0);
        float tip = smoothstep(0.72, 0.98, r);
        gl_FragColor = vec4(0.18, 0.2, 0.16, (0.16 + 0.22 * streak + 0.18 * tip) * smoothstep(1.0, 0.2, r));
      }`,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(8.2, 40).rotateX(-PI / 2), discMat);
  disc.position.y = 0.04; rotor.add(disc);
  const tail = new THREE.Group(); tail.position.set(0.22, 1.45, 8.55); root.add(tail);
  for (let i = 0; i < 4; i++) {
    const b = add(new THREE.BoxGeometry(0.06, 0.85, 0.16), dark, [0, 0.42, 0], null, null, tail);
    b.rotation.x = (i * PI) / 2;
  }
  const wash = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 9.5, 40),
    new THREE.MeshBasicMaterial({ color: 0xd8e8f0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false }),
  );
  wash.rotation.x = -PI / 2; wash.position.y = -1.6; root.add(wash);
  const navL = new THREE.Object3D(); navL.position.set(-3.1, 0.05, 0.1);
  const navR = new THREE.Object3D(); navR.position.set(3.1, 0.05, 0.1);
  root.add(navL, navR);
  const flame = new THREE.Group(), core = new THREE.Group();
  root.add(flame, core);
  root.scale.setScalar(1.22);
  root.userData = {
    craft: "chopper", rotor, tail, disc, discMat, wash, navL, navR, flame, core,
    radius: 12, eye: new THREE.Vector3(0, 1.15, -1.6),
    hardMissiles: [],
    setGear() {}, gearK: () => 0, gearLen: 0.6,
    burn() {},
    spin(dt, power) {
      rotor.rotation.y += dt * (10 + power * 28);
      tail.rotation.x += dt * (16 + power * 36);
      discMat.uniforms.uT.value += dt;
      discMat.uniforms.uSpin.value = 0.4 + power;
      blades.forEach((b) => { b.visible = power < 0.35; });
      disc.visible = power >= 0.2;
    },
    setWash(k, sand) {
      wash.material.opacity = Math.max(0, Math.min(0.55, k));
      wash.material.color.setHex(sand ? 0xc9a878 : 0xe8f4fa);
      wash.scale.setScalar(1 + k * 0.8);
    },
  };
  return root;
}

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
  if (Math.abs(player.vf) > 4) player.yaw += THREE.MathUtils.clamp(player.vh * 0.012, -0.8, 0.8) * dt;
  player.pos.addScaledVector(player.vel, dt);
  const minY = g + 8, maxY = g + 600;
  if (player.pos.y < minY) { player.pos.y = minY; player.vy = Math.max(0, player.vy); }
  if (player.pos.y > maxY) { player.pos.y = maxY; player.vy = Math.min(0, player.vy); }
  player.pos.y += hoverBob * dt * 0.15;
  player.q.setFromEuler(new THREE.Euler(player.pitch, player.yaw, -player.bank, "YXZ"));
  return { agl: player.pos.y - g, wash: Math.max(0, 1 - (player.pos.y - g) / 40) * (0.45 + collective * 0.55) };
}
