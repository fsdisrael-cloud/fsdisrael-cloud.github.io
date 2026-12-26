// Build 200: whisper-thin translucent wingtip vapor wisps, Mach diamonds, LEX vapor, sonic boom.
import * as THREE from "three";

const LEX_SEGS = 36;

function ribbonMesh(color, wisp = false) {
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
    blending: wisp ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { uOp: { value: 0 }, uT: { value: 0 }, uCol: { value: new THREE.Color(color) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: wisp ? `
      varying vec2 vUv; uniform float uOp, uT; uniform vec3 uCol;
      void main(){
        float edge = smoothstep(0.0, 0.28, vUv.x) * smoothstep(1.0, 0.72, vUv.x);
        float along = smoothstep(0.0, 0.04, vUv.y) * (1.0 - smoothstep(0.42, 1.0, vUv.y));
        float twist = 0.70 + 0.30 * sin(vUv.y * 18.0 + uT * 5.4 + vUv.x * 3.2);
        gl_FragColor = vec4(uCol * 1.04, min(0.35, uOp) * edge * along * twist);
      }` : `
      varying vec2 vUv; uniform float uOp, uT; uniform vec3 uCol;
      void main(){
        float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float along = smoothstep(0.0, 0.06, vUv.y) * (1.0 - smoothstep(0.78, 1.0, vUv.y));
        float twist = 0.62 + 0.38 * sin(vUv.y * 16.0 + uT * 5.4 + vUv.x * 3.2);
        gl_FragColor = vec4(uCol * 1.12, uOp * edge * along * twist);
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
        float spacing = 0.155 * (1.0 + 0.28 * uAlt);
        float cz = fract(z / spacing + uT * 0.42);
        vec2 q = vec2((vUv.x - 0.5) * 2.35, (cz - 0.5) * 2.15);
        float d = diamond(q);
        float cell = smoothstep(0.70, 0.14, d);
        float pulse = 0.78 + 0.22 * sin(uT * 16.0 + z * 18.0);
        float shimmer = 0.90 + 0.10 * sin(uT * 22.0 + z * 14.0);
        float rad = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float coreR = pow(max(rad, 0.0), 2.2);
        vec3 ice = vec3(0.18, 0.58, 1.72);
        vec3 core = vec3(0.42, 0.78, 1.70);
        vec3 hot = vec3(1.72, 0.62, 0.12);
        vec3 sheath = vec3(1.78, 0.52, 0.08);
        vec3 inner = mix(ice, core, cell) * pulse;
        vec3 outer = mix(sheath, hot, coreR);
        vec3 col = mix(outer, inner, smoothstep(0.22, 0.78, coreR) * (0.70 + 0.30 * cell));
        float fade = (1.0 - z) * smoothstep(0.0, 0.08, z) * (1.0 - smoothstep(0.72, 1.0, z));
        gl_FragColor = vec4(col * shimmer * (0.78 + cell * 0.85), fade * rad * uK * 0.72);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 8.4, 16, 1, true), mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(0, -0.02, 10.2);
  mesh.frustumCulled = false;
  return mesh;
}

export function createJetFx(scene) {
  const lexL = ribbonMesh(0xf4fbff, false);
  const lexR = ribbonMesh(0xf4fbff, false);
  const tipL = ribbonMesh(0xf7fbff, true);
  const tipR = ribbonMesh(0xf7fbff, true);
  scene.add(lexL, lexR, tipL, tipR);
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
  const histTL = [];
  const histTR = [];
  let lexOp = 0, tipOp = 0, boomT = 0, boomCd = 0, lastMach = false;
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _r = new THREE.Vector3(), _f = new THREE.Vector3();

  function writeRibbon(mesh, hist, origin, right, width0, thin = false) {
    const pos = mesh.geometry.attributes.position.array;
    const n = Math.min(LEX_SEGS, hist.length);
    for (let i = 0; i < LEX_SEGS; i++) {
      const p = hist[Math.min(i, n - 1)] || origin;
      const w = thin ? width0 * (0.55 + 0.20 * (i / (LEX_SEGS - 1))) : width0 * (0.35 + 0.9 * (i / (LEX_SEGS - 1)));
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

  function gloadLike(state) { return (state?.gload || 0) > 0.42 || Math.abs(state?.bank || 0) > 0.48 || Math.abs(state?.pitch || 0) > 0.32; }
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
    const bankAbs = Math.abs(state?.bank || 0);
    const pitchAbs = Math.abs(state?.pitch || 0);
    const turning = bankAbs > 0.22 || pitchAbs > 0.22 || Math.abs(state?.gload || 0) > 0.34;
    const wantTip = live && humidity > 0.12 && turning;
    const tipWant = wantTip ? Math.min(0.32, 0.12 + bankAbs * 0.18 + pitchAbs * 0.10 + Math.max(0, (state?.gload || 0) - 0.28) * 0.12) * humidity : 0;
    tipOp += (tipWant - tipOp) * (1 - Math.exp(-dt * (wantTip ? 9.2 : 2.4)));
    tipL.material.uniforms.uOp.value = tipOp;
    tipR.material.uniforms.uOp.value = tipOp;
    tipL.material.uniforms.uT.value = elapsed;
    tipR.material.uniforms.uT.value = elapsed;
    tipL.visible = tipR.visible = tipOp > 0.02;
    if (live && (lexOp > 0.02 || tipOp > 0.02)) {
      plane.updateMatrixWorld(true);
      _f.set(0, 0, -1).applyQuaternion(plane.quaternion);
      _r.set(1, 0, 0).applyQuaternion(plane.quaternion);
      if (lexOp > 0.02) {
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
      if (tipOp > 0.02) {
        const navL = plane.userData.navL, navR = plane.userData.navR;
        if (navL && navR) {
          navL.getWorldPosition(_a); navR.getWorldPosition(_b);
        } else {
          _a.set(-5.8, -0.05, 2.6).applyMatrix4(plane.matrixWorld);
          _b.set(5.8, -0.05, 2.6).applyMatrix4(plane.matrixWorld);
        }
        histTL.unshift(_a.clone()); histTR.unshift(_b.clone());
        if (histTL.length > LEX_SEGS) histTL.length = LEX_SEGS;
        if (histTR.length > LEX_SEGS) histTR.length = LEX_SEGS;
        writeRibbon(tipL, histTL, _a, _r, 0.27 + bankAbs * 0.18 + pitchAbs * 0.08, true);
        writeRibbon(tipR, histTR, _b, _r, 0.27 + bankAbs * 0.18 + pitchAbs * 0.08, true);
      } else {
        histTL.length = 0; histTR.length = 0;
      }
    } else {
      histL.length = 0; histR.length = 0; histTL.length = 0; histTR.length = 0;
    }

    const ab = live && (boost || throttle > 0.38);
    const altN = player ? THREE.MathUtils.clamp(player.pos.y / 4000, 0, 1) : 0;
    for (const d of diamonds) {
      d.visible = !!ab;
      d.material.uniforms.uT.value = elapsed;
      d.material.uniforms.uK.value = ab ? 1.05 + 0.62 * (boost ? 1 : 0.72) + throttle * 0.18 : 0;
      d.material.uniforms.uAlt.value = altN;
      d.scale.set(0.72 * (ab ? 1.08 : 1), 1, 0.92 + throttle * 0.72 + boost * 0.48);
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

    if (craft === "jet") {
      lexL.visible = lexR.visible = tipL.visible = tipR.visible = false;
      for (const d of diamonds) d.visible = false;
    }
    return {
      lex: lexOp,
      diamonds: !!ab,
      boom: boomT > 0,
      gVig: THREE.MathUtils.clamp((gload - 0.7) / 0.3, 0, 1) * 0.35,
      redout: pull < -0.55 ? 0.2 : 0,
    };
  }

  function hide() {
    lexOp = 0; tipOp = 0; boomT = 0;
    histL.length = 0; histR.length = 0; histTL.length = 0; histTR.length = 0;
    lexL.visible = lexR.visible = tipL.visible = tipR.visible = false;
    lexL.material.uniforms.uOp.value = 0;
    lexR.material.uniforms.uOp.value = 0;
    tipL.material.uniforms.uOp.value = 0;
    tipR.material.uniforms.uOp.value = 0;
    for (const d of diamonds) { d.visible = false; d.material.uniforms.uK.value = 0; }
    boom.visible = false;
    groupHideSafe();
  }
  function groupHideSafe() {
    try { lexL.geometry.attributes.position.needsUpdate = true; } catch { /* ignore */ }
  }

  function dispose() {
    scene.remove(lexL, lexR, tipL, tipR, boom);
  }

  return { update, attach, hide, dispose, diamonds };
}
