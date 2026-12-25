// Build 77: living Gerstner ocean, sculpted island rocks, carrier searchlights, runway strobes.
import * as THREE from "three";
import { FX } from "./tex.js?v=77";

export function createWorldFx(scene) {
  const oceanMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: {
      uTime: FX.time,
      uSunD: FX.sunDir,
      uSunC: FX.sunCol,
      uCam: { value: new THREE.Vector3() },
      uStorm: { value: 0 },
      uAmp: { value: 1 },
    },
    vertexShader: `
      uniform float uTime, uAmp;
      varying vec3 vWP; varying vec3 vN; varying float vFoam;
      vec3 gerst(vec2 xz, vec2 dir, float steep, float waveLen, float speed, inout vec3 n){
        float k = 6.2831853 / waveLen;
        float c = sqrt(9.8 / k);
        vec2 d = normalize(dir);
        float f = k * (dot(d, xz) - c * speed * uTime);
        float a = steep / k * uAmp;
        float sf = sin(f), cf = cos(f);
        n.x -= d.x * steep * cf;
        n.z -= d.y * steep * cf;
        n.y -= steep * sf;
        return vec3(d.x * a * cf, a * sf, d.y * a * cf);
      }
      void main(){
        vec3 p = position;
        vec3 n = vec3(0.0, 1.0, 0.0);
        p += gerst(p.xz, vec2(1.0, 0.28), 0.22, 86.0, 1.05, n);
        p += gerst(p.xz, vec2(-0.42, 1.0), 0.18, 47.0, 1.22, n);
        p += gerst(p.xz, vec2(0.72, -0.64), 0.12, 23.0, 1.45, n);
        p += gerst(p.xz, vec2(-0.9, -0.3), 0.07, 11.0, 1.8, n);
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWP = wp.xyz;
        vN = normalize(n);
        vFoam = smoothstep(0.55, 1.35, p.y);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime, uStorm; uniform vec3 uSunD, uSunC, uCam;
      varying vec3 vWP; varying vec3 vN; varying float vFoam;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(uCam - vWP);
        vec3 L = normalize(uSunD);
        vec3 H = normalize(L + V);
        float dist = length(vWP.xz - uCam.xz);
        float close = 1.0 - smoothstep(40.0, 420.0, dist);
        float nse = n2(vWP.xz * 0.085 + uTime * 0.18) * 0.55 + n2(vWP.xz * 0.31 - uTime * 0.42) * 0.45;
        N = normalize(N + vec3((nse - 0.5) * 0.18 * (0.35 + close), 0.0, (n2(vWP.xz * 0.22 + 4.2) - 0.5) * 0.16 * (0.35 + close)));
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        float spec = pow(max(dot(N, H), 0.0), mix(220.0, 90.0, uStorm));
        float spark = pow(max(dot(N, H), 0.0), 520.0);
        float path = pow(max(dot(reflect(-L, N), V), 0.0), 22.0);
        float depth = clamp(dist / 9000.0, 0.0, 1.0);
        vec3 shallow = mix(vec3(0.04, 0.48, 0.52), vec3(0.03, 0.10, 0.16), uStorm);
        vec3 deep = mix(vec3(0.01, 0.08, 0.22), vec3(0.01, 0.03, 0.07), uStorm);
        vec3 col = mix(shallow, deep, 0.28 + depth * 0.62);
        col += nse * 0.04 * close;
        vec3 sunC = mix(uSunC, vec3(1.0, 0.62, 0.28), uStorm * 0.55);
        col += sunC * (spec * mix(2.6, 1.4, uStorm) + spark * 3.8 + path * mix(0.95, 0.55, uStorm));
        col = mix(col, mix(vec3(0.55, 0.78, 0.95), vec3(0.42, 0.28, 0.18), uStorm), fres * 0.32);
        float foamN = n2(vWP.xz * 0.14 + vec2(uTime * 0.35, -uTime * 0.22));
        float foam = max(vFoam, smoothstep(0.62, 0.92, foamN) * (0.25 + close * 0.55));
        col = mix(col, vec3(0.90, 0.95, 0.97), foam * mix(0.42, 0.28, uStorm) * (1.0 - depth * 0.55));
        float fade = 1.0 - smoothstep(7800.0, 15000.0, dist);
        gl_FragColor = vec4(col, mix(0.94, 0.97, uStorm) * fade);
      }`,
  });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(32000, 32000, 112, 112), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = 1.15;
  ocean.renderOrder = 1;
  ocean.frustumCulled = false;
  scene.add(ocean);

  const life = new THREE.Group();
  scene.add(life);
  const lights = [];
  const wakes = [];
  const beams = [];
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xd8f4ff, transparent: true, opacity: 0.42, depthWrite: false, fog: false,
  });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6a5a48, roughness: 0.92, metalness: 0.04, flatShading: true });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x3d6a32, roughness: 0.88, metalness: 0.02, flatShading: true });

  function clearLife() {
    while (life.children.length) {
      const o = life.children.pop();
      o.traverse?.((c) => { c.geometry?.dispose?.(); });
    }
    lights.length = 0;
    for (const w of wakes) scene.remove(w.mesh);
    wakes.length = 0;
    for (const b of beams) { scene.remove(b.mesh); b.mesh.geometry?.dispose?.(); }
    beams.length = 0;
  }

  function addIslandLife(terrain) {
    clearLife();
    if (!terrain) return;
    const { center, half, heightAt, isWater } = terrain;
    let seed = 77;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.7), fog: false });
    const radarM = new THREE.MeshStandardMaterial({ color: 0x8a9098, metalness: 0.6, roughness: 0.35 });
    const blinkM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.3, 0.2), fog: false });
    for (let i = 0; i < 70; i++) {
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
    for (let i = 0; i < 8; i++) {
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
    // sculpted rocky islets rising from the water
    for (let i = 0; i < 28; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.78;
      const z = center.z + (rnd() * 2 - 1) * half * 0.78;
      const h = heightAt(x, z);
      const wet = isWater(x, z) || h < 3;
      if (!wet && h > 18) continue;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(18 + rnd() * 42, 0), rnd() > 0.45 ? rockMat : grassMat);
      rock.position.set(x, Math.max(2, h) + 6 + rnd() * 10, z);
      rock.scale.set(1.1 + rnd() * 0.8, 0.7 + rnd() * 1.1, 1.0 + rnd() * 0.7);
      rock.rotation.set(rnd() * 0.4, rnd() * 6.2, rnd() * 0.3);
      rock.castShadow = false;
      life.add(rock);
      if (rnd() > 0.55) {
        const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(10 + rnd() * 16, 0), grassMat);
        cap.position.set(x + (rnd() - 0.5) * 8, rock.position.y + 10 + rnd() * 8, z + (rnd() - 0.5) * 8);
        cap.scale.set(1.2, 0.55, 1.1);
        life.add(cap);
      }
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

  function ensureBeam(ship, idx) {
    let b = beams.find((x) => x.ship === ship && x.idx === idx);
    if (b) return b;
    const geo = new THREE.ConeGeometry(18, 420, 10, 1, true);
    geo.translate(0, -210, 0);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: 0xfff2c8, transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    }));
    mesh.renderOrder = 3;
    scene.add(mesh);
    b = { ship, idx, mesh, ph: idx * 1.7 };
    beams.push(b);
    return b;
  }

  function setMood(storm) {
    oceanMat.uniforms.uStorm.value = storm ? 1 : 0;
    oceanMat.uniforms.uAmp.value = storm ? 1.55 : 1;
  }

  function update(dt, cam, ships, strip, elapsed, storm) {
    ocean.position.x = cam.x;
    ocean.position.z = cam.z;
    oceanMat.uniforms.uCam.value.copy(cam);
    if (storm != null) setMood(!!storm);
    const t = elapsed || FX.time.value;
    for (let i = 0; i < lights.length; i++) {
      const m = lights[i];
      const pulse = 0.55 + 0.45 * Math.sin(t * (2.2 + (i % 5) * 0.4) + i);
      if (m.material?.color) m.material.color.setRGB(2.2 * pulse, 1.5 * pulse, 0.55 * pulse);
      m.visible = pulse > 0.28;
    }
    const live = new Set();
    const liveB = new Set();
    for (const s of ships || []) {
      if (!s?.alive || !s.pos) continue;
      live.add(s);
      const w = ensureWake(s);
      const yaw = s.yaw || 0;
      w.mesh.position.set(s.pos.x + Math.sin(yaw) * 28, 0.7, s.pos.z + Math.cos(yaw) * 28);
      w.mesh.rotation.z = -yaw;
      w.mesh.material.opacity = 0.28 + 0.16 * Math.sin(t * 6);
      w.mesh.visible = true;
      if (storm) {
        for (let k = 0; k < 2; k++) {
          const b = ensureBeam(s, k);
          liveB.add(b);
          const sweep = Math.sin(t * (0.35 + k * 0.12) + b.ph) * 0.85;
          b.mesh.position.set(s.pos.x, (s.pos.y || 16) + 18, s.pos.z);
          b.mesh.rotation.set(0.55 + Math.sin(t * 0.4 + k) * 0.12, yaw + sweep + k * 0.7, 0);
          b.mesh.visible = true;
          b.mesh.material.opacity = 0.08 + 0.05 * Math.sin(t * 3 + k);
        }
      }
    }
    for (const w of wakes) if (!live.has(w.ship)) w.mesh.visible = false;
    for (const b of beams) if (!liveB.has(b)) b.mesh.visible = false;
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

  return { ocean, addIslandLife, update, clearLife, setMood };
}
