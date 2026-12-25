// Build 76: living ocean, sculpted island life, ship wakes, runway strobes.
import * as THREE from "three";
import { FX } from "./tex.js?v=76";

export function createWorldFx(scene) {
  const oceanMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: {
      uTime: FX.time,
      uSunD: FX.sunDir,
      uSunC: FX.sunCol,
      uCam: { value: new THREE.Vector3() },
    },
    vertexShader: `
      uniform float uTime; varying vec3 vWP; varying vec3 vN;
      void main(){
        vec3 p = position;
        float w1 = sin(p.x * 0.018 + uTime * 1.15) * 0.85;
        float w2 = sin(p.z * 0.023 - uTime * 0.92) * 0.62;
        float w3 = sin((p.x + p.z) * 0.041 + uTime * 1.7) * 0.28;
        p.y += w1 + w2 + w3;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWP = wp.xyz;
        float dx = cos(p.x * 0.018 + uTime * 1.15) * 0.018 * 0.85 + cos((p.x + p.z) * 0.041 + uTime * 1.7) * 0.041 * 0.28;
        float dz = cos(p.z * 0.023 - uTime * 0.92) * 0.023 * 0.62 + cos((p.x + p.z) * 0.041 + uTime * 1.7) * 0.041 * 0.28;
        vN = normalize(vec3(-dx, 1.0, -dz));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uSunD, uSunC, uCam;
      varying vec3 vWP; varying vec3 vN;
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(uCam - vWP);
        vec3 L = normalize(uSunD);
        vec3 H = normalize(L + V);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        float spec = pow(max(dot(N, H), 0.0), 180.0);
        float spark = pow(max(dot(N, H), 0.0), 420.0);
        float path = pow(max(dot(reflect(-L, N), V), 0.0), 18.0);
        float depth = clamp(length(vWP.xz - uCam.xz) / 9000.0, 0.0, 1.0);
        vec3 shallow = vec3(0.05, 0.52, 0.50);
        vec3 deep = vec3(0.01, 0.07, 0.18);
        vec3 col = mix(shallow, deep, 0.35 + depth * 0.55);
        col += uSunC * (spec * 2.4 + spark * 3.6 + path * 0.85);
        col = mix(col, vec3(0.55, 0.78, 0.92), fres * 0.28);
        float foam = smoothstep(0.72, 0.98, sin(vWP.x * 0.07 + uTime * 1.4) * 0.5 + sin(vWP.z * 0.06 - uTime) * 0.5);
        col = mix(col, vec3(0.86, 0.93, 0.95), foam * 0.12 * (1.0 - depth));
        float fade = 1.0 - smoothstep(7000.0, 14000.0, length(vWP.xz - uCam.xz));
        gl_FragColor = vec4(col, 0.92 * fade);
      }`,
  });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(28000, 28000, 96, 96), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = 0.55;
  ocean.renderOrder = 1;
  ocean.frustumCulled = false;
  scene.add(ocean);

  const life = new THREE.Group();
  scene.add(life);
  const lights = [];
  const wakes = [];
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xd8f4ff, transparent: true, opacity: 0.42, depthWrite: false, fog: false,
  });

  function clearLife() {
    while (life.children.length) {
      const o = life.children.pop();
      o.traverse?.((c) => { c.geometry?.dispose?.(); });
    }
    lights.length = 0;
    for (const w of wakes) scene.remove(w.mesh);
    wakes.length = 0;
  }

  function addIslandLife(terrain) {
    clearLife();
    if (!terrain) return;
    const { center, half, heightAt, isWater } = terrain;
    let seed = 76;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.7), fog: false });
    const radarM = new THREE.MeshStandardMaterial({ color: 0x8a9098, metalness: 0.6, roughness: 0.35 });
    const blinkM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.3, 0.2), fog: false });
    for (let i = 0; i < 90; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.82;
      const z = center.z + (rnd() * 2 - 1) * half * 0.82;
      if (isWater(x, z)) continue;
      const h = heightAt(x, z);
      if (h < 4 || h > 90) continue;
      const m = new THREE.Mesh(new THREE.SphereGeometry(2.4 + rnd() * 2.2, 6, 4), lamp);
      m.position.set(x, h + 3, z);
      life.add(m);
      lights.push(m);
    }
    for (let i = 0; i < 7; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.7;
      const z = center.z + (rnd() * 2 - 1) * half * 0.7;
      if (isWater(x, z)) continue;
      const h = heightAt(x, z);
      if (h < 40) continue;
      const tower = new THREE.Group();
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 28, 6), radarM);
      mast.position.y = 14;
      const dish = new THREE.Mesh(new THREE.SphereGeometry(3.2, 8, 6), radarM);
      dish.position.y = 29;
      const blink = new THREE.Mesh(new THREE.SphereGeometry(1.3, 6, 4), blinkM.clone());
      blink.position.y = 33;
      tower.add(mast, dish, blink);
      tower.position.set(x, h, z);
      life.add(tower);
      lights.push(blink);
    }
    for (let i = 0; i < 8; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.65;
      const z = center.z + (rnd() * 2 - 1) * half * 0.65;
      if (isWater(x, z)) continue;
      const h = heightAt(x, z);
      const hx = heightAt(x + 18, z), hz = heightAt(x, z + 18);
      if (h < 70 || Math.abs(h - hx) + Math.abs(h - hz) < 18) continue;
      const fall = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 5.5, Math.min(80, h * 0.45), 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, fog: false }),
      );
      fall.position.set(x, h * 0.55, z);
      life.add(fall);
      const mist = new THREE.Mesh(
        new THREE.SphereGeometry(10, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.22, depthWrite: false, fog: false }),
      );
      mist.position.set(x, Math.max(8, h - Math.min(80, h * 0.45)), z);
      life.add(mist);
    }
  }

  function ensureWake(ship) {
    let w = wakes.find((x) => x.ship === ship);
    if (w) return w;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 70), wakeMat.clone());
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 2;
    scene.add(mesh);
    w = { ship, mesh };
    wakes.push(w);
    return w;
  }

  function update(dt, cam, ships, strip, elapsed) {
    ocean.position.x = cam.x;
    ocean.position.z = cam.z;
    oceanMat.uniforms.uCam.value.copy(cam);
    const t = elapsed || FX.time.value;
    for (let i = 0; i < lights.length; i++) {
      const m = lights[i];
      const pulse = 0.55 + 0.45 * Math.sin(t * (2.2 + (i % 5) * 0.4) + i);
      if (m.material?.color) m.material.color.setRGB(2.2 * pulse, 1.5 * pulse, 0.55 * pulse);
      m.visible = pulse > 0.28;
    }
    const live = new Set();
    for (const s of ships || []) {
      if (!s?.alive || !s.pos) continue;
      live.add(s);
      const w = ensureWake(s);
      const yaw = s.yaw || 0;
      w.mesh.position.set(s.pos.x + Math.sin(yaw) * 28, 0.7, s.pos.z + Math.cos(yaw) * 28);
      w.mesh.rotation.z = -yaw;
      w.mesh.material.opacity = 0.28 + 0.16 * Math.sin(t * 6);
      w.mesh.visible = true;
    }
    for (const w of wakes) if (!live.has(w.ship)) w.mesh.visible = false;
    if (strip?.obj?.userData?.strobes) {
      const st = strip.obj.userData.strobes;
      strip.strobeT = (strip.strobeT || 0) + dt;
      for (let i = 0; i < st.length; i++) {
        const on = ((strip.strobeT * 9 + i) % st.length) < 1.15;
        st[i].visible = true;
        st[i].material.color.setRGB(on ? 4.2 : 0.25, on ? 4.0 : 0.22, on ? 3.2 : 0.18);
      }
      const beacon = strip.obj.userData.beacon;
      if (beacon) beacon.visible = Math.sin(t * 7) > 0;
    }
  }

  return { ocean, addIslandLife, update, clearLife };
}
