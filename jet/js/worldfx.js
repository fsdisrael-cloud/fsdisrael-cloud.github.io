// Build 78: cinematic Gerstner ocean, sculpted islands with surf, lit fleet wakes and searchlights.
import * as THREE from "three";
import { FX } from "./tex.js?v=78";
import { islandTextures } from "./glworld.js?v=78u";

const OCEAN_NOISE = `
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n2(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p; a *= 0.5; } return s; }
`;

export function createWorldFx(scene) {
  const oceanMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, fog: false,
    uniforms: {
      uTime: FX.time,
      uSunD: FX.sunDir,
      uSunC: FX.sunCol,
      uCam: { value: new THREE.Vector3() },
      uStorm: { value: 0 },
      uAmp: { value: 1 },
      uFogC: { value: new THREE.Color(0xa8cce4) },
      uFogD: { value: 0.000034 },
      uShallow: { value: new THREE.Vector3(0.015, 0.16, 0.34) },
      uDeep: { value: new THREE.Vector3(0.002, 0.018, 0.09) },
      uFoamC: { value: new THREE.Vector3(0.78, 0.88, 0.94) },
      uNeon: { value: 0 },
    },
    vertexShader: `
      uniform float uTime, uAmp;
      varying vec3 vWP; varying vec3 vN; varying float vFoam; varying float vCrest;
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
        vec4 base = modelMatrix * vec4(position, 1.0);
        vec3 n = vec3(0.0, 1.0, 0.0);
        vec3 p = position;
        vec2 xz = base.xz + vec2(sin(base.z * 0.007 + base.x * 0.003), cos(base.x * 0.006 - base.z * 0.004)) * 26.0;
        p += gerst(xz, vec2(0.92, 0.38), 0.18, 210.0, 0.82, n);
        p += gerst(xz, vec2(-0.34, 0.94), 0.08, 124.0, 1.04, n);
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWP = wp.xyz;
        vN = normalize(n);
        vCrest = p.y;
        vFoam = smoothstep(1.15, 2.6, p.y);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime, uStorm, uFogD, uNeon; uniform vec3 uSunD, uSunC, uCam, uFogC, uShallow, uDeep, uFoamC;
      varying vec3 vWP; varying vec3 vN; varying float vFoam; varying float vCrest;
      ${OCEAN_NOISE}
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(uCam - vWP);
        vec3 L = normalize(uSunD);
        float dist = length(vWP.xz - uCam.xz);
        float close = 1.0 - smoothstep(30.0, 520.0, dist);
        vec2 uv = vWP.xz;
        float t = uTime;
        vec2 warp = uv + vec2(fbm(uv * 0.012 + t * 0.02), fbm(uv * 0.012 - t * 0.015)) * 28.0;
        float rip = fbm(warp * 0.028 + vec2(t * 0.11, -t * 0.07));
        float rip2 = fbm(warp * 0.09 - vec2(t * 0.22, t * 0.16));
        float rip3 = n2(warp * 0.31 + vec2(-t * 0.48, t * 0.33));
        vec3 nOff = vec3((rip - 0.5) * 0.34 + (rip2 - 0.5) * 0.16, 0.0, (rip3 - 0.5) * 0.26 + (rip2 - 0.5) * 0.10);
        N = normalize(N + nOff * (0.7 + close * 0.9));
        vec3 H = normalize(L + V);
        float ndv = max(dot(N, V), 0.0);
        float fres = pow(1.0 - ndv, 3.6);
        float spec = pow(max(dot(N, H), 0.0), mix(280.0, 110.0, uStorm));
        float spark = pow(max(dot(N, H), 0.0), 720.0);
        float path = pow(max(dot(reflect(-L, N), V), 0.0), 18.0);
        float glitter = pow(max(dot(reflect(-L, N), V), 0.0), 96.0) * (0.45 + 0.55 * rip3);
        float depth = clamp(dist / 9000.0, 0.0, 1.0);
        vec3 shallow = mix(uShallow, vec3(0.025, 0.05, 0.09), uStorm);
        vec3 mid = mix(mix(uShallow, uDeep, 0.45), vec3(0.015, 0.03, 0.07), uStorm);
        vec3 deep = mix(uDeep, vec3(0.006, 0.01, 0.03), uStorm);
        vec3 col = mix(shallow, mid, 0.42 + depth * 0.28);
        col = mix(col, deep, depth * 0.78);
        col += (rip2 - 0.5) * 0.05 * close;
        vec3 sunC = mix(uSunC, vec3(1.0, 0.58, 0.22), uStorm * 0.62);
        col += sunC * (spec * mix(3.4, 1.7, uStorm) + spark * 5.2 + path * mix(1.15, 0.7, uStorm) + glitter * 1.7);
        vec3 skyR = mix(vec3(0.28, 0.52, 0.82), vec3(0.55, 0.32, 0.16), uStorm);
        vec3 horR = mix(vec3(0.62, 0.78, 0.92), vec3(0.95, 0.52, 0.22), uStorm);
        col = mix(col, mix(skyR, horR, pow(1.0 - ndv, 1.4)), fres * mix(0.28, 0.32, uStorm));
        float foamN = fbm(warp * 0.045 + vec2(t * 0.18, -t * 0.12));
        float foam = smoothstep(0.78, 0.95, foamN) * (0.18 + close * 0.28) * smoothstep(0.4, 1.8, vCrest);
        col = mix(col, uFoamC, foam * mix(0.52, 0.28, uStorm));
        if (uNeon > 0.5) {
          float streak = pow(max(0.0, sin(vWP.x * 0.035 + t * 0.4) * sin(vWP.z * 0.028 - t * 0.3)), 8.0);
          col += vec3(1.0, 0.45, 0.18) * streak * 0.22 + vec3(0.2, 0.8, 1.0) * streak * 0.12;
        }
        float fogF = 1.0 - exp(-dist * uFogD * 1.05);
        col = mix(col, uFogC, clamp(fogF, 0.0, 0.88));
        float fade = 1.0 - smoothstep(5000.0, 6800.0, dist);
        gl_FragColor = vec4(col, fade);
      }`,
  });
  const oceanGeo = new THREE.PlaneGeometry(12000, 12000, 180, 180);
  oceanGeo.rotateX(-Math.PI / 2);
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = 0.42;
  ocean.renderOrder = 1;
  ocean.frustumCulled = false;
  scene.add(ocean);

  const life = new THREE.Group();
  scene.add(life);
  const lights = [];
  const wakes = [];
  const beams = [];
  const foams = [];
  const tex = islandTextures();
  const rockMat = new THREE.MeshStandardMaterial({ map: tex.rock, color: 0xc8b49a, roughness: 0.92, metalness: 0.04 });
  const grassMat = new THREE.MeshStandardMaterial({ map: tex.grass, color: 0x8fbf72, roughness: 0.88, metalness: 0.02 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xc2b089, roughness: 0.95, metalness: 0.02 });

  const foamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: FX.time },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ring = smoothstep(0.62, 0.78, r) * (1.0 - smoothstep(0.86, 1.02, r));
        float n = n2(vUv * 18.0 + uTime * 0.35) * 0.55 + n2(vUv * 42.0 - uTime * 0.5) * 0.45;
        float a = ring * (0.35 + 0.65 * n);
        gl_FragColor = vec4(0.92, 0.96, 0.98, a * 0.85);
      }`,
  });

  const wakeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: FX.time, uOp: { value: 0.55 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime, uOp;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float x = abs(vUv.x - 0.5) * 2.0;
        float y = vUv.y;
        float wake = smoothstep(0.0, 0.18, y) * (1.0 - smoothstep(0.72, 1.0, y));
        float vshape = 1.0 - smoothstep(0.08 + y * 0.55, 0.22 + y * 0.7, x);
        float n = n2(vec2(vUv.x * 8.0, vUv.y * 14.0 - uTime * 1.4));
        float a = wake * vshape * (0.35 + 0.65 * n) * uOp;
        gl_FragColor = vec4(0.90, 0.96, 0.99, a);
      }`,
  });

  function clearLife() {
    while (life.children.length) {
      const o = life.children.pop();
      o.traverse?.((c) => { c.geometry?.dispose?.(); });
    }
    lights.length = 0;
    foams.length = 0;
    for (const w of wakes) scene.remove(w.mesh);
    wakes.length = 0;
    for (const b of beams) { scene.remove(b.mesh); b.mesh.geometry?.dispose?.(); }
    beams.length = 0;
  }

  function cliffMesh(radius, height, seed) {
    const geo = new THREE.CylinderGeometry(radius * 0.55, radius, height, 10, 5, false);
    const pos = geo.attributes.position;
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const k = 0.78 + rnd() * 0.38;
      pos.setXYZ(i, x * k, y + (rnd() - 0.5) * height * 0.08, z * k);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function addIslandLife(terrain) {
    clearLife();
    if (!terrain) return;
    const { center, half, heightAt, isWater } = terrain;
    let seed = 78;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.8, 0.75), fog: false });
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
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 28, 8), radarM);
      mast.position.y = 14;
      const dish = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), radarM);
      dish.position.y = 29;
      const blink = new THREE.Mesh(new THREE.SphereGeometry(1.3, 6, 4), blinkM.clone());
      blink.position.y = 33;
      tower.add(mast, dish, blink);
      tower.position.set(x, h, z);
      life.add(tower);
      lights.push(blink);
    }
    for (let i = 0; i < 32; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.78;
      const z = center.z + (rnd() * 2 - 1) * half * 0.78;
      const h = heightAt(x, z);
      const wet = isWater(x, z) || h < 3;
      if (!wet && h > 18) continue;
      const rad = 22 + rnd() * 48;
      const ht = 18 + rnd() * 46;
      const rock = new THREE.Mesh(cliffMesh(rad, ht, 90 + i * 17), rnd() > 0.42 ? rockMat : grassMat);
      rock.position.set(x, Math.max(1.2, h) + ht * 0.28, z);
      rock.rotation.y = rnd() * 6.2;
      life.add(rock);
      const beach = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.15, rad * 1.35, 3.2, 12), sandMat);
      beach.position.set(x, 1.4, z);
      life.add(beach);
      if (rnd() > 0.4) {
        const cap = new THREE.Mesh(cliffMesh(rad * 0.55, ht * 0.35, 40 + i), grassMat);
        cap.position.set(x + (rnd() - 0.5) * 10, rock.position.y + ht * 0.38, z + (rnd() - 0.5) * 10);
        life.add(cap);
      }
      const foam = new THREE.Mesh(new THREE.RingGeometry(rad * 1.05, rad * 1.55, 28), foamMat);
      foam.rotation.x = -Math.PI / 2;
      foam.position.set(x, 1.55, z);
      foam.renderOrder = 2;
      life.add(foam);
      foams.push(foam);
    }
    for (let i = 0; i < 8; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.65;
      const z = center.z + (rnd() * 2 - 1) * half * 0.65;
      if (isWater(x, z)) continue;
      const h = heightAt(x, z);
      const hx = heightAt(x + 18, z), hz = heightAt(x, z + 18);
      if (h < 70 || Math.abs(h - hx) + Math.abs(h - hz) < 18) continue;
      const fall = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 5.5, Math.min(80, h * 0.45), 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, fog: false }),
      );
      fall.position.set(x, h * 0.55, z);
      life.add(fall);
    }
  }

  function ensureWake(ship) {
    let w = wakes.find((x) => x.ship === ship);
    if (w) return w;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(28, 110, 1, 1), wakeMat.clone());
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
    const geo = new THREE.ConeGeometry(16, 280, 18, 1, true);
    geo.translate(0, -140, 0);
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uCam: { value: new THREE.Vector3() }, uOp: { value: 0.12 } },
      vertexShader: `varying vec3 vWP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `varying vec3 vWP; uniform vec3 uCam; uniform float uOp;
        void main(){
          float d = length(vWP - uCam);
          float near = smoothstep(28.0, 110.0, d);
          float far = 1.0 - smoothstep(220.0, 280.0, d);
          float a = uOp * near * far;
          if (a < 0.01) discard;
          gl_FragColor = vec4(1.0, 0.94, 0.78, a);
        }`,
    }));
    mesh.renderOrder = 3;
    scene.add(mesh);
    b = { ship, idx, mesh, ph: idx * 1.7 };
    beams.push(b);
    return b;
  }

  function setMood(storm) {
    oceanMat.uniforms.uStorm.value = storm ? 1 : 0;
    oceanMat.uniforms.uAmp.value = storm ? 1.72 : 1.08;
    oceanMat.uniforms.uFogC.value.setHex(storm ? 0x1a2230 : 0xa8cce4);
  }

  function setFog(color, density) {
    if (color) oceanMat.uniforms.uFogC.value.copy(color);
    if (density != null) oceanMat.uniforms.uFogD.value = density;
  }

  function setBiome(b) {
    if (!b) return;
    oceanMat.uniforms.uShallow.value.set(b.waterShallow[0], b.waterShallow[1], b.waterShallow[2]);
    oceanMat.uniforms.uDeep.value.set(b.waterDeep[0], b.waterDeep[1], b.waterDeep[2]);
    oceanMat.uniforms.uFoamC.value.set(b.foam[0], b.foam[1], b.foam[2]);
    oceanMat.uniforms.uNeon.value = b.neon || 0;
    oceanMat.uniforms.uFogC.value.setHex(b.fog);
  }

  function update(dt, cam, ships, strip, elapsed, storm) {
    ocean.position.x = cam.x;
    ocean.position.z = cam.z;
    ocean.position.y = 0.42;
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
      w.mesh.position.set(s.pos.x + Math.sin(yaw) * 42, 1.35, s.pos.z + Math.cos(yaw) * 42);
      w.mesh.rotation.z = -yaw;
      w.mesh.material.uniforms.uOp.value = 0.42 + 0.16 * Math.sin(t * 5.5);
      w.mesh.visible = true;
      const beamAlways = storm || true;
      if (beamAlways) {
        for (let k = 0; k < 2; k++) {
          const b = ensureBeam(s, k);
          liveB.add(b);
          const sweep = Math.sin(t * (0.35 + k * 0.12) + b.ph) * 0.95;
          b.mesh.position.set(s.pos.x, (s.pos.y || 16) + 18, s.pos.z);
          b.mesh.rotation.set(0.62 + Math.sin(t * 0.4 + k) * 0.14, yaw + sweep + k * 0.7, 0);
          const nearShip = cam.distanceTo(b.mesh.position) < 90;
          b.mesh.visible = !!storm && !nearShip;
          if (b.mesh.material.uniforms) {
            b.mesh.material.uniforms.uCam.value.copy(cam);
            b.mesh.material.uniforms.uOp.value = 0.08 + 0.04 * Math.sin(t * 3 + k);
          }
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
        st[i].material.color.setRGB(on ? 4.6 : 0.28, on ? 4.2 : 0.24, on ? 3.4 : 0.18);
      }
      const beacon = strip.obj.userData.beacon;
      if (beacon) beacon.visible = Math.sin(t * 7) > 0;
    }
  }

  return { ocean, addIslandLife, update, clearLife, setMood, setFog, setBiome };
}
