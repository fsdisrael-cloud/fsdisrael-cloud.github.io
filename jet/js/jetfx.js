// Build 80: LEX vapor, shock-diamond afterburner, sonic-boom ring, G vignette hook.
import * as THREE from "three";

const LEX_SEGS = 24;

function ribbonMesh(color) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(LEX_SEGS * 2 * 3);
  const uv = new Float32Array(LEX_SEGS * 2 * 2);
  const idx = [];
  for (let i = 0; i < LEX_SEGS; i++) {
    const u = i / (LEX_SEGS - 1);
    uv[i * 4] = 0; uv[i * 4 + 1] = u;
    uv[i * 4 + 2] = 1; uv[i * 4 + 3] = u;
    if (i < LEX_SEGS - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uOp: { value: 0 }, uT: { value: 0 }, uCol: { value: new THREE.Color(color) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uOp, uT; uniform vec3 uCol;
      void main(){
        float edge = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float along = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
        float twist = 0.55 + 0.45 * sin(vUv.y * 18.0 + uT * 6.0 + vUv.x * 4.0);
        gl_FragColor = vec4(uCol, uOp * edge * along * twist);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return mesh;
}

function diamondCone() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uT: { value: 0 }, uK: { value: 0 }, uAlt: { value: 0 },
    },
    vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; varying vec3 vP; uniform float uT, uK, uAlt;
      float diamond(vec2 p){ p = abs(p); return p.x + p.y; }
      void main(){
        float z = vUv.y;
        float cells = 5.0;
        float spacing = 0.18 * (1.0 + 0.35 * uAlt);
        float cz = fract(z / spacing);
        vec2 q = vec2((vUv.x - 0.5) * 2.2, (cz - 0.5) * 2.0);
        float d = diamond(q);
        float cell = smoothstep(0.72, 0.18, d);
        float shimmer = 0.92 + 0.08 * sin(uT * 20.0 + z * 12.0);
        vec3 core = vec3(0.42, 0.62, 1.0);
        vec3 edge = vec3(0.28, 0.48, 1.0);
        vec3 hot = vec3(1.0, 0.52, 0.14);
        vec3 sheath = vec3(1.0, 0.42, 0.12);
        vec3 col = mix(sheath, mix(edge, core, cell), cell);
        col = mix(col, hot, (1.0 - cell) * 0.42 + smoothstep(0.55, 1.0, z) * 0.28);
        float fade = (1.0 - z) * smoothstep(0.0, 0.08, z);
        float rad = 1.0 - abs(vUv.x - 0.5) * 2.0;
        gl_FragColor = vec4(col * shimmer * (0.72 + cell * 1.7), fade * rad * uK * 1.05);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 7.2, 16, 1, true), mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(0, -0.02, 9.4);
  mesh.frustumCulled = false;
  return mesh;
}

export function createJetFx(scene) {
  const lexL = ribbonMesh(0xf4fbff);
  const lexR = ribbonMesh(0xf4fbff);
  scene.add(lexL, lexR);
  const diamonds = [diamondCone(), diamondCone()];
  diamonds[0].position.x = -0.9;
  diamonds[1].position.x = 0.9;
  const boom = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.18, 48),
    new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  );
  boom.frustumCulled = false;
  scene.add(boom);
  const histL = [];
  const histR = [];
  let lexOp = 0, boomT = 0, boomCd = 0, lastMach = false;
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _r = new THREE.Vector3(), _f = new THREE.Vector3();

  function writeRibbon(mesh, hist, origin, right, width0) {
    const pos = mesh.geometry.attributes.position.array;
    const n = Math.min(LEX_SEGS, hist.length);
    for (let i = 0; i < LEX_SEGS; i++) {
      const p = hist[Math.min(i, n - 1)] || origin;
      const w = width0 * (0.35 + 0.9 * (i / (LEX_SEGS - 1)));
      pos[i * 6] = p.x - right.x * w; pos[i * 6 + 1] = p.y - right.y * w; pos[i * 6 + 2] = p.z - right.z * w;
      pos[i * 6 + 3] = p.x + right.x * w; pos[i * 6 + 4] = p.y + right.y * w; pos[i * 6 + 5] = p.z + right.z * w;
    }
    mesh.geometry.attributes.position.needsUpdate = true;
  }

  function attach(plane) {
    if (!plane) return;
    for (const d of diamonds) {
      if (d.parent !== plane) plane.add(d);
    }
  }

  function gloadLike(state) { return (state?.gload || 0) > 0.62 || Math.abs(state?.bank || 0) > 0.72; }
  function update(dt, state) {
    const {
      plane, player, gload = 0, throttle = 0, boost = 0, humidity = 1,
      speedMax = 320, crashing = false, craft = "jet", elapsed = 0,
    } = state || {};
    const live = !!(plane && player && !crashing && craft === "jet" && plane.visible);
    attach(live ? plane : null);
    const pull = Math.max(0, state?.pull || 0);
    const spd = player ? player.speed : 0;
    const aoa = pull * (1 - spd / Math.max(80, speedMax));
    const bankK = Math.abs(state?.bank || 0);
    const wantLex = live && gloadLike(state) && humidity > 0.2;
    lexOp += ((wantLex ? Math.min(0.32, 0.12 + Math.max(0, (state?.gload || 0) - 0.55) * 0.4) * humidity : 0) - lexOp) * (1 - Math.exp(-dt * (wantLex ? 8 : 3.2)));
    lexL.material.uniforms.uOp.value = lexOp;
    lexR.material.uniforms.uOp.value = lexOp;
    lexL.material.uniforms.uT.value = elapsed;
    lexR.material.uniforms.uT.value = elapsed;
    lexL.visible = lexR.visible = lexOp > 0.02;
    if (live && lexOp > 0.02) {
      plane.updateMatrixWorld(true);
      _f.set(0, 0, -1).applyQuaternion(plane.quaternion);
      _r.set(1, 0, 0).applyQuaternion(plane.quaternion);
      _a.set(-0.55, 0.18, -2.4).applyMatrix4(plane.matrixWorld);
      _b.set(0.55, 0.18, -2.4).applyMatrix4(plane.matrixWorld);
      histL.unshift(_a.clone()); histR.unshift(_b.clone());
      if (histL.length > LEX_SEGS) histL.length = LEX_SEGS;
      if (histR.length > LEX_SEGS) histR.length = LEX_SEGS;
      writeRibbon(lexL, histL, _a, _r, 0.55);
      writeRibbon(lexR, histR, _b, _r, 0.55);
    } else {
      histL.length = 0; histR.length = 0;
    }

    const ab = live && (boost || throttle > 0.9);
    const altN = player ? THREE.MathUtils.clamp(player.pos.y / 4000, 0, 1) : 0;
    for (const d of diamonds) {
      d.visible = !!ab && craft !== "jet";
      d.material.uniforms.uT.value = elapsed;
      d.material.uniforms.uK.value = ab ? 0.78 + 0.42 * (boost ? 1 : 0.6) : 0;
      d.material.uniforms.uAlt.value = altN;
      d.scale.set(1.08 * (ab ? 1.08 : 1), 1, 0.7 + throttle * 0.7 + boost * 0.5);
    }

    boomCd = Math.max(0, boomCd - dt);
    const mach = live && spd > 0.92 * speedMax && humidity > 0.35;
    if (mach && !lastMach && boomCd <= 0) {
      boomT = 0.35; boomCd = 6;
      boom.position.copy(player.pos);
      boom.quaternion.copy(plane.quaternion);
      state?.onBoom?.();
    }
    lastMach = mach;
    if (boomT > 0) {
      boomT -= dt;
      const k = 1 - Math.max(0, boomT) / 0.35;
      boom.visible = true;
      boom.position.copy(player.pos);
      boom.quaternion.copy(plane.quaternion);
      boom.scale.setScalar(1.0 + k * 1.2);
      boom.material.opacity = 0.5 * (1 - k);
    } else boom.visible = false;

    return {
      lex: lexOp,
      diamonds: !!ab,
      boom: boomT > 0,
      gVig: THREE.MathUtils.clamp((gload - 0.7) / 0.3, 0, 1) * 0.35,
      redout: pull < -0.55 ? 0.2 : 0,
    };
  }

  function dispose() {
    scene.remove(lexL, lexR, boom);
  }

  return { update, attach, dispose, diamonds };
}
