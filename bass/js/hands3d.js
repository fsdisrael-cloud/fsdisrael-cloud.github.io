/* X-BASS 5.1.2: dorsal playing hand, smooth skin, pickup-anchored thumb, open-string lift, crisp studio shadows. */
(function () {
  "use strict";
  window.XBassHandsGL = true;

  const CHAINS = {
    thumb: ["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"],
    index: ["index-finger-metacarpal", "index-finger-phalanx-proximal", "index-finger-phalanx-intermediate", "index-finger-phalanx-distal", "index-finger-tip"],
    middle: ["middle-finger-metacarpal", "middle-finger-phalanx-proximal", "middle-finger-phalanx-intermediate", "middle-finger-phalanx-distal", "middle-finger-tip"],
    ring: ["ring-finger-metacarpal", "ring-finger-phalanx-proximal", "ring-finger-phalanx-intermediate", "ring-finger-phalanx-distal", "ring-finger-tip"],
    pinky: ["pinky-finger-metacarpal", "pinky-finger-phalanx-proximal", "pinky-finger-phalanx-intermediate", "pinky-finger-phalanx-distal", "pinky-finger-tip"]
  };
  const FINGERS = ["index", "middle", "ring", "pinky"];
  const NAIL_BONES = [
    "thumb-phalanx-distal",
    "index-finger-phalanx-distal",
    "middle-finger-phalanx-distal",
    "ring-finger-phalanx-distal",
    "pinky-finger-phalanx-distal"
  ];

  let renderer, scene, camera, canvas, host;
  let left = null, right = null, ready = false, loading = false;
  let skinMat = null, nailMat = null, knuckleMat = null, cuffMat = null, claspMat = null, keyLight = null;
  let shadowBody = null, shadowNeck = null;
  let pluckRing = null, pluckGlow = null, fretHalo = null, fretCore = null, pickMesh = null;
  let stringGroup = null, stringMeshes = [];
  let scaleDots = [], scaleRootMat = null, scaleToneMat = null;
  let lastNoteKey = "", lastOnsetT = -1e9;
  const restQ = { left: {}, right: {} };
  const neckClip = { on: 0, top: 0, face: 0, bot: 0, cutX: 0, hookX: 0, thumbX: 0, thumbY: 0, thumb2X: 0, thumb2Y: 0, thumbR: 0 };
  const clipShaders = [];
  const FRETBOARD_TOP_Y = 4;
  const STRING_PLANE_Z = 18;
  const HAND_CLEAR_Z = 38;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function makeSkinTexture() {
    const S = 1024;
    const c = document.createElement("canvas");
    c.width = S; c.height = S;
    const x = c.getContext("2d");
    x.fillStyle = "#e2b396";
    x.fillRect(0, 0, S, S);
    let sd = 19;
    const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    /* Soft warm blush only — no tendon bands, knuckle wells, or stripe strokes. */
    for (let i = 0; i < 90; i++) {
      const px = rnd() * S, py = rnd() * S, r = 40 + rnd() * 140;
      const g = x.createRadialGradient(px, py, 4, px, py, r);
      const warm = rnd() > 0.5;
      g.addColorStop(0, warm ? "rgba(206,128,102,0.10)" : "rgba(248,214,190,0.10)");
      g.addColorStop(1, "rgba(226,179,150,0)");
      x.fillStyle = g;
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    for (let i = 0; i < 9000; i++) {
      const px = rnd() * S, py = rnd() * S;
      x.fillStyle = rnd() > 0.5 ? "rgba(168,108,88,0.045)" : "rgba(255,236,220,0.05)";
      x.fillRect(px, py, 1.05, 1.05);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.6, 1.6);
    tex.anisotropy = 8;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeNormalTexture(srcCanvas) {
    const S = srcCanvas.width || 1024;
    const c = document.createElement("canvas");
    c.width = S; c.height = S;
    const x = c.getContext("2d");
    const src = srcCanvas.getContext("2d").getImageData(0, 0, S, S).data;
    const out = x.createImageData(S, S);
    const h = (ix, iy) => {
      const px = ((ix + S) % S), py = ((iy + S) % S);
      const i = (py * S + px) * 4;
      return (src[i] * 0.3 + src[i + 1] * 0.5 + src[i + 2] * 0.2) / 255;
    };
    for (let y = 0; y < S; y++) {
      for (let x0 = 0; x0 < S; x0++) {
        const dx = h(x0 + 1, y) - h(x0 - 1, y);
        const dy = h(x0, y + 1) - h(x0, y - 1);
        const i = (y * S + x0) * 4;
        out.data[i] = Math.max(0, Math.min(255, 128 - dx * 240));
        out.data[i + 1] = Math.max(0, Math.min(255, 128 - dy * 240));
        out.data[i + 2] = 255;
        out.data[i + 3] = 255;
      }
    }
    x.putImageData(out, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.6, 1.6);
    tex.anisotropy = 8;
    return tex;
  }

  function makeRoughTexture(srcCanvas) {
    const S = srcCanvas.width || 1024;
    const c = document.createElement("canvas");
    c.width = S; c.height = S;
    const x = c.getContext("2d");
    const src = srcCanvas.getContext("2d").getImageData(0, 0, S, S).data;
    const out = x.createImageData(S, S);
    for (let i = 0; i < src.length; i += 4) {
      const lum = (src[i] * 0.3 + src[i + 1] * 0.5 + src[i + 2] * 0.2) / 255;
      const rough = Math.max(90, Math.min(210, 168 - (lum - 0.55) * 90));
      out.data[i] = out.data[i + 1] = out.data[i + 2] = rough;
      out.data[i + 3] = 255;
    }
    x.putImageData(out, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.6, 1.6);
    tex.anisotropy = 4;
    return tex;
  }

  function makeSkin() {
    const map = makeSkinTexture();
    const nrm = makeNormalTexture(map.image);
    const rough = makeRoughTexture(map.image);
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: map,
      bumpMap: map,
      bumpScale: 0.008,
      normalMap: nrm,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: rough,
      roughness: 0.58,
      metalness: 0.0,
      sheen: 0.22,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(0xffd8c6),
      clearcoat: 0.06,
      clearcoatRoughness: 0.7,
      ior: 1.4,
      reflectivity: 0.16
    });
  }

  function attachNeckClip(mat) {
    if (!mat || mat.userData.neckClip) return mat;
    mat.userData.neckClip = true;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uNeckClip = { value: neckClip.on };
      shader.uniforms.uNeckTop = { value: neckClip.top };
      shader.uniforms.uNeckFace = { value: neckClip.face };
      shader.uniforms.uNeckBot = { value: neckClip.bot };
      shader.uniforms.uThumbCutX = { value: neckClip.cutX };
      shader.uniforms.uHookCutX = { value: neckClip.hookX };
      shader.uniforms.uThumbX = { value: neckClip.thumbX };
      shader.uniforms.uThumbY = { value: neckClip.thumbY };
      shader.uniforms.uThumb2X = { value: neckClip.thumb2X };
      shader.uniforms.uThumb2Y = { value: neckClip.thumb2Y };
      shader.uniforms.uThumbR = { value: neckClip.thumbR };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vXbWorld;")
        .replace("#include <skinning_vertex>", "#include <skinning_vertex>\nvXbWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;")
        .replace("#include <project_vertex>", "vXbWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vXbWorld;\nuniform float uNeckClip;\nuniform float uNeckTop;\nuniform float uNeckFace;\nuniform float uNeckBot;\nuniform float uThumbCutX;\nuniform float uHookCutX;\nuniform float uThumbX;\nuniform float uThumbY;\nuniform float uThumb2X;\nuniform float uThumb2Y;\nuniform float uThumbR;")
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nfloat xbThumbD = min(distance(vXbWorld.xy, vec2(uThumbX, uThumbY)), distance(vXbWorld.xy, vec2(uThumb2X, uThumb2Y)));\nif (uNeckClip > 0.5 && xbThumbD < uThumbR && vXbWorld.y < uNeckFace && vXbWorld.y > uNeckBot) discard;\nif (uNeckClip > 0.5 && xbThumbD < uThumbR && vXbWorld.y >= uNeckFace && vXbWorld.y < uNeckTop && vXbWorld.x < uHookCutX) discard;");
      clipShaders.push(shader);
      mat.userData.shader = shader;
    };
    mat.customProgramCacheKey = () => "xbass-neck-clip-thumb7";
    return mat;
  }

  function setNeckClip(on) {
    neckClip.on = on ? 1 : 0;
    clipShaders.forEach((shader) => {
      if (!shader || !shader.uniforms) return;
      shader.uniforms.uNeckClip.value = neckClip.on;
      shader.uniforms.uNeckTop.value = neckClip.top;
      shader.uniforms.uNeckFace.value = neckClip.face;
      shader.uniforms.uNeckBot.value = neckClip.bot;
      shader.uniforms.uThumbCutX.value = neckClip.cutX;
      shader.uniforms.uHookCutX.value = neckClip.hookX;
      if (shader.uniforms.uThumbX) shader.uniforms.uThumbX.value = neckClip.thumbX;
      if (shader.uniforms.uThumbY) shader.uniforms.uThumbY.value = neckClip.thumbY;
      if (shader.uniforms.uThumb2X) shader.uniforms.uThumb2X.value = neckClip.thumb2X;
      if (shader.uniforms.uThumb2Y) shader.uniforms.uThumb2Y.value = neckClip.thumb2Y;
      if (shader.uniforms.uThumbR) shader.uniforms.uThumbR.value = neckClip.thumbR;
    });
  }

  function makeNail() {
    return new THREE.MeshPhysicalMaterial({
      color: 0xe4bba8,
      roughness: 0.34,
      metalness: 0.0,
      clearcoat: 0.28,
      clearcoatRoughness: 0.32,
      sheen: 0.12,
      sheenColor: new THREE.Color(0xffe4d8),
      ior: 1.38,
      transparent: false,
      opacity: 1,
      depthWrite: true
    });
  }

  function makeKnuckle() {
    return new THREE.MeshPhysicalMaterial({
      color: 0xb56d58,
      roughness: 0.78,
      metalness: 0.0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
  }

  function boneMap(root) {
    const m = {};
    root.traverse((o) => { if (o.isBone) m[o.name] = o; });
    return m;
  }

  function reparent(root) {
    const b = boneMap(root);
    root.updateMatrixWorld(true);
    const wrist = b.wrist;
    Object.keys(CHAINS).forEach((finger) => {
      const chain = CHAINS[finger];
      wrist.attach(b[chain[0]]);
      for (let i = 1; i < chain.length; i++) b[chain[i - 1]].attach(b[chain[i]]);
    });
    root.updateMatrixWorld(true);
    return b;
  }

  function storeRest(side, bones) {
    restQ[side] = {};
    Object.keys(bones).forEach((name) => {
      restQ[side][name] = bones[name].quaternion.clone();
    });
  }

  function resetPose(side, bones) {
    Object.keys(bones).forEach((name) => {
      if (restQ[side][name]) bones[name].quaternion.copy(restQ[side][name]);
    });
  }

  function curlFinger(bones, finger, sign, prox, mid, dist) {
    const chain = CHAINS[finger];
    const bend = (name, ang) => {
      if (!bones[name] || !ang) return;
      bones[name].rotateX(sign * ang);
    };
    if (finger === "thumb") {
      bend(chain[0], prox * 0.35);
      bend(chain[1], prox);
      bend(chain[2], mid);
    } else {
      bend(chain[1], prox);
      bend(chain[2], mid);
      bend(chain[3], dist);
    }
  }

  function dress(root) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.material = skinMat;
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      o.renderOrder = 5;
    });
  }

  function makePick() {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.014);
    shape.quadraticCurveTo(0.011, 0.004, 0.007, -0.008);
    shape.quadraticCurveTo(0, -0.013, -0.007, -0.008);
    shape.quadraticCurveTo(-0.011, 0.004, 0, 0.014);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.0018, bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0004, bevelSegments: 1 });
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xf0d7a4,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.62,
      clearcoatRoughness: 0.22
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = "bass-pick";
    mesh.castShadow = true;
    mesh.visible = false;
    mesh.renderOrder = 4;
    scene.add(mesh);
    return mesh;
  }

  function addNails(side) {
    const nails = [];
    NAIL_BONES.forEach((boneName) => {
      const geo = new THREE.SphereGeometry(1, 14, 10);
      const mesh = new THREE.Mesh(geo, nailMat);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.name = side + "-nail-" + boneName;
      mesh.userData.bone = boneName;
      mesh.userData.tip = boneName.replace("phalanx-distal", "tip");
      mesh.renderOrder = 7;
      const lunula = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({
        color: 0xedd0c2,
        roughness: 0.4,
        metalness: 0,
        clearcoat: 0.12,
        transparent: true,
        opacity: 0.42
      }));
      lunula.name = mesh.name + "-lunula";
      mesh.add(lunula);
      mesh.userData.lunula = lunula;
      scene.add(mesh);
      nails.push(mesh);
    });
    return nails;
  }

  function addKnuckles(side) {
    const knuckles = [];
    FINGERS.forEach((finger) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), knuckleMat);
      mesh.castShadow = false;
      mesh.name = side + "-knuckle-" + finger;
      mesh.userData.bone = finger + "-finger-phalanx-proximal";
      scene.add(mesh);
      knuckles.push(mesh);
    });
    return knuckles;
  }

  function addForearm(side) {
    /* Anatomically tapered forearm: narrow at the wrist, fuller toward the elbow, no puffy cuff bulge.
       +Y maps toward the elbow, so radiusTop is the elbow and radiusBottom is the wrist. */
    const geo = THREE.CylinderGeometry
      ? new THREE.CylinderGeometry(0.0356, 0.0248, 0.268, 36, 12, false)
      : new THREE.CylinderGeometry(0.033, 0.024, 0.24, 28, 8, false);
    const mesh = new THREE.Mesh(geo, skinMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = side + "-forearm";
    mesh.userData.side = side;
    mesh.userData.tapered = !!THREE.CylinderGeometry;
    scene.add(mesh);
    return mesh;
  }

  function addWristBlend(side) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), skinMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = side + "-wrist";
    mesh.userData.side = side;
    scene.add(mesh);
    return mesh;
  }

  function makeCuffMat() {
    return new THREE.MeshPhysicalMaterial({
      color: 0x0c0d10,
      roughness: 0.78,
      metalness: 0.04,
      clearcoat: 0.05,
      clearcoatRoughness: 0.74,
      sheen: 0.16,
      sheenColor: new THREE.Color(0x2c3036)
    });
  }

  function makeClaspMat() {
    return new THREE.MeshPhysicalMaterial({
      color: 0xc5ced8,
      roughness: 0.28,
      metalness: 0.84,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22
    });
  }

  function addWristPlug(side) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), skinMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = side + "-wrist-plug";
    mesh.userData.side = side;
    scene.add(mesh);
    return mesh;
  }

  function addWristCuff(side) {
    /* Snug closed leather/fabric studio wristband wrapping the wrist-to-forearm join. */
    const geo = new THREE.CylinderGeometry(1.04, 1.08, 1.0, 40, 1, false);
    const mesh = new THREE.Mesh(geo, cuffMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = side + "-cuff";
    mesh.userData.side = side;
    mesh.userData.torus = false;
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.12, 36, 1, false), cuffMat);
    lip.position.y = 0.42;
    lip.name = side + "-cuff-lip";
    mesh.add(lip);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.10), claspMat);
    clasp.position.set(0, 0.02, 1.08);
    clasp.name = side + "-clasp";
    clasp.castShadow = true;
    mesh.add(clasp);
    mesh.userData.clasp = clasp;
    scene.add(mesh);
    return mesh;
  }

  function wristDir(mesh, bones) {
    const wrist = new THREE.Vector3();
    const knuckle = new THREE.Vector3();
    bones.wrist.getWorldPosition(wrist);
    const mid = bones["middle-finger-metacarpal"] || bones["index-finger-metacarpal"];
    if (mid) mid.getWorldPosition(knuckle);
    else knuckle.copy(wrist).add(new THREE.Vector3(0, mesh.userData.side === "left" ? 1 : -1, 0));
    const dir = wrist.clone().sub(knuckle);
    if (dir.lengthSq() < 1e-8) dir.set(0, mesh.userData.side === "left" ? -1 : 1, 0);
    if (mesh.userData.side === "right") {
      /* Photo entry: forearm comes in from the top-left, not straight down the panel. */
      dir.set(-0.74, 0.62, 0.22);
    }
    if (mesh.userData.side === "left") dir.x -= Math.abs(dir.y) * 0.04;
    dir.normalize();
    return { wrist: wrist, knuckle: knuckle, dir: dir };
  }

  function aimForearm(mesh, bones, scale) {
    if (!mesh || !bones || !bones.wrist) return;
    const aim = wristDir(mesh, bones);
    const len = Math.max(mesh.userData.side === "right" ? 148 : 102, (mesh.userData.side === "right" ? 0.42 : 0.30) * scale);
    const thick = scale * 0.90;
    if (mesh.userData.tapered) {
      mesh.scale.set(thick, len / 0.24, thick);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim.dir);
      /* Overlap the wrist end under the studio wristband so the join has no rim, gap, or hole. */
      mesh.position.copy(aim.wrist).addScaledVector(aim.dir, len * 0.455);
    } else {
      mesh.scale.set(thick, len / 0.212, thick);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim.dir);
      const bury = mesh.userData.side === "left" ? 0.50 : 0.30;
      mesh.position.copy(aim.wrist).addScaledVector(aim.dir, len * bury);
    }
    mesh.visible = true;
  }

  function aimWristBlend(mesh, bones, scale) {
    if (!mesh || !bones || !bones.wrist) return;
    const aim = wristDir(mesh, bones);
    const intoPalm = aim.knuckle.clone().sub(aim.wrist);
    if (intoPalm.lengthSq() < 1e-8) intoPalm.set(0, mesh.userData.side === "left" ? 1 : -1, 0);
    intoPalm.normalize();
    const r = Math.max(10.8, 0.0222 * scale);
    mesh.visible = true;
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim.dir);
    mesh.position.copy(aim.wrist).addScaledVector(intoPalm, r * 0.04);
    mesh.scale.set(r * 1.08, r * 1.06, r * 1.02);
  }

  function aimWristPlug(mesh, bones, scale) {
    if (!mesh || !bones || !bones.wrist) return;
    const aim = wristDir(mesh, bones);
    const r = Math.max(12.4, 0.0254 * scale);
    mesh.visible = true;
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim.dir);
    mesh.position.copy(aim.wrist).addScaledVector(aim.dir, r * 0.06);
    mesh.position.z += r * 0.06;
    mesh.scale.set(r * 1.18, r * 1.12, r * 1.14);
  }

  function aimWristCuff(mesh, bones, scale) {
    if (!mesh || !bones || !bones.wrist) return;
    const aim = wristDir(mesh, bones);
    const r = Math.max(12.8, 0.0260 * scale);
    mesh.visible = true;
    mesh.position.copy(aim.wrist).addScaledVector(aim.dir, r * 0.10);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim.dir);
    mesh.scale.set(r * 1.14, r * 0.78, r * 1.14);
  }

  function makeNoteFx() {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe8ea,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xff3b4a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    pluckRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 1.0, 40), ringMat);
    pluckGlow = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.72, 36), glowMat.clone());
    fretHalo = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.0, 40), glowMat);
    fretCore = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), new THREE.MeshBasicMaterial({
      color: 0xfff4f2,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending
    }));
    [pluckRing, pluckGlow].forEach((m) => {
      m.renderOrder = 6;
      m.visible = false;
      scene.add(m);
    });
    /* Fret glow sits flush on the rosewood plane so the 3D fingertip occludes it. */
    [fretHalo, fretCore].forEach((m) => {
      m.renderOrder = 0;
      m.material.depthTest = true;
      m.material.depthWrite = false;
      m.visible = false;
      scene.add(m);
    });
    makeScaleDots();
  }

  const SCALE_PCS = {
    "E MINOR": { root: 4, pcs: [4, 6, 7, 9, 11, 0, 2] },
    "E BLUES": { root: 4, pcs: [4, 7, 9, 10, 11, 2] },
    "A MINOR": { root: 9, pcs: [9, 11, 0, 2, 4, 5, 7] },
    "G MAJOR": { root: 7, pcs: [7, 9, 11, 0, 2, 4, 6] }
  };

  function makeScaleDots() {
    scaleRootMat = new THREE.MeshBasicMaterial({
      color: 0xe1061c,
      transparent: true,
      opacity: 0.62,
      depthTest: true,
      depthWrite: false
    });
    scaleToneMat = new THREE.MeshBasicMaterial({
      color: 0xe8c98a,
      transparent: true,
      opacity: 0.48,
      depthTest: true,
      depthWrite: false
    });
    scaleDots = [];
    for (let i = 0; i < 6 * 18; i++) {
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 20), scaleToneMat);
      mesh.renderOrder = 0;
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      scaleDots.push(mesh);
    }
  }

  function hideScaleDots() {
    scaleDots.forEach((m) => { m.visible = false; });
  }

  function updateScaleGuide(view, o) {
    if (!scaleDots.length || !view) { hideScaleDots(); return; }
    const play = document.getElementById("view-play");
    const jam = !!(o && o.jam) || !!(play && play.classList.contains("jam-mode"));
    const name = (o && o.scale) || window.__xbassJamScale || "OFF";
    const spec = SCALE_PCS[name];
    if (!jam || !spec) { hideScaleDots(); return; }
    const botFit = panelFit(view, "bot");
    if (!botFit || !window.XBassStage33) { hideScaleDots(); return; }
    const G = XBassStage33.geo;
    const dpr = view.dpr || 1;
    const hostW = host.clientWidth, hostH = host.clientHeight;
    const S = window.XBassStrings37;
    const open = S ? S.midi() : [28, 33, 38, 43];
    const NS = Math.min(open.length, (G.syB && G.syB.length) || 4);
    let n = 0;
    for (let s = 0; s < NS; s++) {
      for (let f = 0; f <= 15; f++) {
        const midi = (open[s] || 28) + f;
        const pc = ((midi % 12) + 12) % 12;
        if (spec.pcs.indexOf(pc) < 0) continue;
        const mesh = scaleDots[n++];
        if (!mesh) break;
        const px = f > 0 ? XBassStage33.pressX(f) : (G.nut - 10);
        const sy = view.BOT + G.syB[s];
        const spot = stageToWorld(botFit, dpr, px, sy, hostW, hostH);
        const r = Math.max(3.4, 5.2 * spot.px);
        mesh.material = pc === spec.root ? scaleRootMat : scaleToneMat;
        mesh.visible = true;
        mesh.position.set(spot.x, spot.y, FRETBOARD_TOP_Y + 0.003);
        mesh.scale.set(r, r * 0.78, 1);
        mesh.rotation.set(0, 0, 0);
      }
    }
    for (; n < scaleDots.length; n++) scaleDots[n].visible = false;
  }

  function setHandTreeVisible(hand, on) {
    if (!hand) return;
    if (hand.root) hand.root.visible = !!on;
    ["cuff", "wristPlug", "forearm", "wristBlend"].forEach((k) => { if (hand[k]) hand[k].visible = !!on; });
    if (hand.nails) hand.nails.forEach((n) => { n.visible = !!on; });
    if (hand.knuckles) hand.knuckles.forEach((n) => { n.visible = !!on; });
  }

  function panelClipCss(view, which) {
    const hostW = host.clientWidth, hostH = host.clientHeight;
    if (view.portraitSplit) {
      const fit = which === "top" ? view.fitTop : view.fitBot;
      if (fit && fit.clip) return { x: fit.clip[0], y: fit.clip[1], w: fit.clip[2], h: fit.clip[3] };
    }
    const fit = view.fit;
    if (!fit) return { x: 0, y: 0, w: hostW, h: hostH };
    const dpr = view.dpr || 1;
    const y0 = which === "top" ? 0 : view.BOT;
    const y1 = which === "top" ? view.TH : (view.BOT + view.BH);
    const top = (fit.oy + y0 * fit.s) / dpr;
    const bot = (fit.oy + y1 * fit.s) / dpr;
    /* Leave room under the neck panel so the fretting wristband can enter from below. */
    const wristRoom = which === "bot" ? 72 : 0;
    return { x: 0, y: Math.max(0, top), w: hostW, h: Math.max(1, Math.min(hostH, bot + wristRoom) - Math.max(0, top)) };
  }

  function applyScissor(rect) {
    if (!renderer || !host) return;
    const H = host.clientHeight;
    renderer.setViewport(0, 0, host.clientWidth, H);
    renderer.setScissor(rect.x, H - (rect.y + rect.h), rect.w, rect.h);
    renderer.setScissorTest(true);
  }

  function renderClipped(view) {
    const top = panelClipCss(view, "top");
    const bot = panelClipCss(view, "bot");
    renderer.autoClear = false;
    renderer.setScissorTest(false);
    renderer.clear();
    const topStrings = stringMeshes.filter((m) => m.userData.panel === "top").map((m) => m.visible);
    const botStrings = stringMeshes.filter((m) => m.userData.panel === "bot").map((m) => m.visible);
    const pickWas = !!(pickMesh && pickMesh.visible);
    const ringWas = !!(pluckRing && pluckRing.visible);
    const glowWas = !!(pluckGlow && pluckGlow.visible);
    const haloWas = !!(fretHalo && fretHalo.visible);
    const coreWas = !!(fretCore && fretCore.visible);
    setHandTreeVisible(right, false);
    if (pickMesh) pickMesh.visible = false;
    if (shadowBody) shadowBody.visible = false;
    stringMeshes.forEach((m) => { if (m.userData.panel === "top") m.visible = false; });
    if (pluckRing) pluckRing.visible = false;
    if (pluckGlow) pluckGlow.visible = false;
    applyScissor(bot);
    setNeckClip(true);
    renderer.render(scene, camera);
    setNeckClip(false);
    setHandTreeVisible(left, false);
    hideScaleDots();
    if (shadowNeck) shadowNeck.visible = false;
    if (fretHalo) fretHalo.visible = false;
    if (fretCore) fretCore.visible = false;
    stringMeshes.forEach((m) => { if (m.userData.panel === "bot") m.visible = false; });
    setHandTreeVisible(right, true);
    if (shadowBody) shadowBody.visible = true;
    stringMeshes.filter((m) => m.userData.panel === "top").forEach((m, i) => { m.visible = topStrings[i]; });
    if (pickMesh) pickMesh.visible = pickWas;
    if (pluckRing) pluckRing.visible = ringWas;
    if (pluckGlow) pluckGlow.visible = glowWas;
    applyScissor(top);
    renderer.render(scene, camera);
    stringMeshes.filter((m) => m.userData.panel === "bot").forEach((m, i) => { m.visible = botStrings[i]; });
    if (fretHalo) fretHalo.visible = haloWas;
    if (fretCore) fretCore.visible = coreWas;
    renderer.setScissorTest(false);
    renderer.autoClear = true;
    setHandTreeVisible(left, true);
    setHandTreeVisible(right, true);
    if (shadowNeck) shadowNeck.visible = true;
  }

  function makeStringMeshes() {
    stringGroup = new THREE.Group();
    stringGroup.name = "bass-strings-3d";
    stringMeshes = [];
    const segs = 36;
    for (let p = 0; p < 2; p++) {
      for (let i = 0; i < 6; i++) {
        for (let g = 0; g < 3; g++) {
          const geo = new THREE.BufferGeometry();
          const pos = new Float32Array((segs + 1) * 2 * 3);
          const idx = [];
          for (let k = 0; k < segs; k++) {
            const a = k * 2, b = a + 1, c = a + 2, d = a + 3;
            idx.push(a, b, c, b, d, c);
          }
          geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
          geo.setIndex(idx);
          const mat = new THREE.MeshBasicMaterial({
            color: g ? 0xffe8ea : 0xf4f7fb,
            transparent: true,
            opacity: 0.0,
            depthWrite: false,
            depthTest: true,
            side: THREE.DoubleSide
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.frustumCulled = false;
          mesh.renderOrder = 2;
          mesh.visible = false;
          mesh.userData.panel = p ? "bot" : "top";
          mesh.userData.string = i;
          mesh.userData.segs = segs;
          mesh.userData.ghost = g;
          stringGroup.add(mesh);
          stringMeshes.push(mesh);
        }
      }
    }
    scene.add(stringGroup);
  }

  function update3DStrings(view, o) {
    if (!stringMeshes.length || !view) return;
    const life = noteLife(o);
    const G = XBassStage33.geo;
    const dpr = view.dpr || 1;
    const hostW = host.clientWidth, hostH = host.clientHeight;
    const NS = (view.NS || (G.syT && G.syT.length) || 4);
    const active = life.playing ? (life.note.string | 0) : -1;
    const t = life.t || 0;
    stringMeshes.forEach((mesh) => {
      const panel = mesh.userData.panel;
      const i = mesh.userData.string;
      if (i >= NS) { mesh.visible = false; return; }
      const fit = panelFit(view, panel);
      if (!fit) { mesh.visible = false; return; }
      const ringing = life.playing && i === active && life.fade > 0.02;
      if (!ringing) { mesh.visible = false; mesh.material.opacity = 0; return; }
      const y0 = panel === "bot" ? view.BOT + G.syB[i] : G.syT[i];
      const x0 = panel === "bot" ? 8 : G.bridgeT;
      const x1 = panel === "bot" ? G.nut + 2 : WSafe(G);
      const fret = life.note.fret | 0;
      const xFret = panel === "bot" && fret > 0 ? XBassStage33.pressX(fret) : x1;
      const segs = mesh.userData.segs;
      const pos = mesh.geometry.attributes.position.array;
      const spacing = Math.abs(panel === "bot"
        ? ((G.syB[1] || 0) - (G.syB[0] || 0))
        : ((G.syT[1] || 0) - (G.syT[0] || 0))) || 23;
      /* Taut roundwound: max lateral excursion stays inside ~25% of one string lane. */
      const lane = spacing * 0.25;
      const ghost = mesh.userData.ghost | 0;
      const amp = lane * (ghost ? 0.18 : 0.86) * life.fade * (0.90 + 0.10 * life.pulse);
      const thick = Math.max(ghost ? 1.1 : 2.0, ((panel === "bot" ? G.thB[i] : G.thT[i]) || 2) * (fit.s / dpr) * (ghost ? 0.42 : 0.72));
      const w = 2 * Math.PI * (58 + i * 3.2);
      const shimmer = ghost ? Math.sin(life.age * (92 + ghost * 17) + ghost) * lane * 0.12 * life.fade : 0;
      for (let k = 0; k <= segs; k++) {
        const u = k / segs;
        const xStage = panel === "bot" ? (x0 + (Math.min(x1, xFret) - x0) * u) : (x0 + (x1 - x0) * u);
        const uu = panel === "bot" && fret > 0 ? clamp((xStage - 8) / Math.max(1, xFret - 8), 0, 1) : u;
        const standing = Math.sin(Math.PI * uu) * Math.cos(w * life.age) + 0.22 * Math.sin(2 * Math.PI * uu) * Math.cos(2.08 * w * life.age);
        let yStage = y0 + standing * amp + shimmer * Math.sin(Math.PI * uu);
        yStage = clamp(yStage, y0 - lane, y0 + lane);
        const world = stageToWorld(fit, dpr, xStage, yStage, hostW, hostH);
        const o0 = k * 6;
        pos[o0] = world.x; pos[o0 + 1] = world.y + thick; pos[o0 + 2] = 18;
        pos[o0 + 3] = world.x; pos[o0 + 4] = world.y - thick; pos[o0 + 5] = 18;
      }
      mesh.geometry.attributes.position.needsUpdate = true;
      mesh.geometry.computeBoundingSphere();
      const pulse = 0.42 + 0.5 * life.pulse;
      if (ghost) {
        mesh.material.color.setRGB(1, 0.86, 0.88);
        mesh.material.opacity = (0.16 + 0.22 * life.pulse) * life.fade;
      } else {
        mesh.material.color.setRGB(1, 0.78 + 0.18 * life.pulse, 0.80 + 0.16 * life.pulse);
        mesh.material.opacity = pulse;
      }
      mesh.visible = true;
    });
  }

  function WSafe(G) { return (G && G.W) || 1600; }

  function noteLife(o) {
    const note = o && o.note;
    const t = (o && o.t) || 0;
    const playing = !!(o && o.playing && note && !note.rest);
    const key = playing ? ((note.key || "") + ":" + (note.string | 0) + ":" + (note.fret | 0) + ":" + (note.t != null ? note.t : t).toFixed(3)) : "";
    if (playing && key !== lastNoteKey) {
      lastNoteKey = key;
      lastOnsetT = t;
    }
    if (!playing) return { playing: false, age: 9, fade: 0, pulse: 0, t: t, note: note };
    const age = Math.max(0, t - lastOnsetT);
    const fade = Math.max(0, 1 - age / 1.35);
    const pulse = Math.max(0, 1 - age / 0.28);
    return { playing: true, age: age, fade: fade * fade, pulse: pulse, t: t, note: note };
  }

  function placeFx(mesh, x, y, z, sx, sy) {
    if (!mesh) return;
    mesh.visible = true;
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy || sx, 1);
    mesh.rotation.set(0, 0, 0);
  }

  function updateNoteFx(view, o) {
    if (!pluckRing || !view) return;
    const life = noteLife(o);
    const hide = () => {
      [pluckRing, pluckGlow, fretHalo, fretCore].forEach((m) => { if (m) { m.visible = false; m.material.opacity = 0; } });
    };
    if (!life.playing || life.fade <= 0.01) { hide(); return; }
    const G = XBassStage33.geo;
    const dpr = view.dpr || 1;
    const hostW = host.clientWidth, hostH = host.clientHeight;
    const note = life.note;
    const string = note.string | 0;
    const fret = note.fret | 0;

    const topFit = panelFit(view, "top");
    if (topFit) {
      const portrait = !!(view.portraitSplit || (hostH > hostW + 8));
      const shiftX = portrait ? hostW * 0.18 : 0;
      const strY = G.syT[clamp(string, 0, G.syT.length - 1)];
      const pluck = stageToWorld(topFit, dpr, 1048, strY, hostW, hostH);
      pluck.x -= shiftX;
      const ringR = Math.max(10, 18 * pluck.px) * (1 + (1 - life.pulse) * 0.85);
      const ringA = 0.22 + 0.62 * life.pulse;
      placeFx(pluckRing, pluck.x, pluck.y, 46, ringR, ringR * 0.72);
      pluckRing.material.opacity = ringA;
      placeFx(pluckGlow, pluck.x, pluck.y, 45, ringR * 0.78, ringR * 0.52);
      pluckGlow.material.opacity = 0.18 + 0.42 * life.pulse;
    } else {
      pluckRing.visible = false;
      pluckGlow.visible = false;
    }

    const botFit = panelFit(view, "bot");
    if (botFit && fret > 0) {
      const px = XBassStage33.pressX(fret);
      const sy = view.BOT + G.syB[clamp(string, 0, G.syB.length - 1)];
      const spot = stageToWorld(botFit, dpr, px, sy, hostW, hostH);
      const haloR = Math.max(8, 11 * spot.px) * (1.02 + 0.10 * Math.sin(life.age * 7.5) * life.fade);
      /* Flush on the rosewood: fingertip depth sits above this plane, so the pad covers the glow. */
      const glowZ = FRETBOARD_TOP_Y + 0.002;
      placeFx(fretHalo, spot.x, spot.y, glowZ, haloR, haloR * 0.72);
      fretHalo.material.opacity = 0.20 + 0.52 * life.fade;
      fretHalo.material.depthTest = true;
      placeFx(fretCore, spot.x, spot.y, glowZ, haloR * 0.38, haloR * 0.30);
      fretCore.material.opacity = 0.14 + 0.32 * life.fade;
      fretCore.material.depthTest = true;
    } else {
      fretHalo.visible = false;
      fretCore.visible = false;
    }
  }

  function makeCatcher() {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShadowMaterial({ opacity: 0.22, transparent: true })
    );
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    scene.add(mesh);
    return mesh;
  }

  function placeCatcher(mesh, view, which) {
    if (!mesh || !host) return;
    const fit = panelFit(view, which);
    if (!fit) { mesh.visible = false; return; }
    const dpr = view.dpr || 1;
    const hostW = host.clientWidth, hostH = host.clientHeight;
    const G = XBassStage33.geo;
    let x0, y0, x1, y1;
    if (which === "top") {
      x0 = 420; y0 = 18; x1 = 1280; y1 = view.TH - 8;
    } else {
      x0 = 40; y0 = view.BOT + (G.boardTopB || 20); x1 = G.nut + 20; y1 = view.BOT + (G.boardBotB || 150);
    }
    const a = stageToWorld(fit, dpr, x0, y0, hostW, hostH);
    const b = stageToWorld(fit, dpr, x1, y1, hostW, hostH);
    mesh.visible = true;
    mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, FRETBOARD_TOP_Y);
    mesh.scale.set(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1);
  }

  function ensureCanvas() {
    const stage = window.XBassStage33;
    const cv = stage && stage.canvas && stage.canvas();
    host = cv && cv.parentNode;
    if (!host) return false;
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "hands-gl";
      canvas.setAttribute("aria-hidden", "true");
      host.appendChild(canvas);
    } else if (canvas.parentNode !== host) {
      host.appendChild(canvas);
    }
    const w = host.clientWidth, h = host.clientHeight;
    if (w < 40 || h < 40) return false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, premultipliedAlpha: false });
      renderer.setClearColor(0x000000, 0);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      if (THREE.LinearFilter) {
        renderer.shadowMap.autoUpdate = true;
      }
      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
      camera.position.set(0, 0, 400);
      scene.add(new THREE.AmbientLight(0xffe2d0, 0.34));
      const hemi = new THREE.HemisphereLight(0xfff0e4, 0x3a241c, 0.32);
      scene.add(hemi);
      keyLight = new THREE.DirectionalLight(0xffe0c4, 1.88);
      keyLight.position.set(-120, 190, 250);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 900;
      keyLight.shadow.camera.left = -460;
      keyLight.shadow.camera.right = 460;
      keyLight.shadow.camera.top = 460;
      keyLight.shadow.camera.bottom = -460;
      keyLight.shadow.bias = -0.00025;
      keyLight.shadow.normalBias = 0.035;
      keyLight.shadow.radius = 4.5;
      scene.add(keyLight);
      const fill = new THREE.DirectionalLight(0xffd2b4, 0.48);
      fill.position.set(150, 30, 170);
      scene.add(fill);
      const rim = new THREE.DirectionalLight(0xffd8c0, 1.18);
      rim.position.set(40, 70, -210);
      scene.add(rim);
      const rimCool = new THREE.DirectionalLight(0xc9dcff, 0.42);
      rimCool.position.set(-30, -20, -180);
      scene.add(rimCool);
      skinMat = attachNeckClip(makeSkin());
      nailMat = attachNeckClip(makeNail());
      knuckleMat = attachNeckClip(makeKnuckle());
      cuffMat = makeCuffMat();
      claspMat = makeClaspMat();
      shadowBody = makeCatcher();
      shadowNeck = makeCatcher();
      makeNoteFx();
      makeStringMeshes();
      pickMesh = makePick();
    }
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
    return true;
  }

  function loadHands() {
    if (loading || ready || !window.THREE || !window.GLTFLoader) return;
    loading = true;
    const loader = new GLTFLoader();
    Promise.all([
      loader.loadAsync("assets/hands/left.glb?v=5.1.2"),
      loader.loadAsync("assets/hands/right.glb?v=5.1.2")
    ]).then((pair) => {
      left = { root: pair[0].scene, bones: null, sign: 1 };
      right = { root: pair[1].scene, bones: null, sign: -1 };
      dress(left.root); dress(right.root);
      left.bones = reparent(left.root);
      right.bones = reparent(right.root);
      storeRest("left", left.bones);
      storeRest("right", right.bones);
      left.nails = addNails("left");
      right.nails = addNails("right");
      left.knuckles = addKnuckles("left");
      right.knuckles = addKnuckles("right");
      left.forearm = addForearm("left");
      right.forearm = addForearm("right");
      left.wristBlend = addWristBlend("left");
      right.wristBlend = addWristBlend("right");
      left.wristPlug = addWristPlug("left");
      right.wristPlug = addWristPlug("right");
      left.cuff = addWristCuff("left");
      right.cuff = addWristCuff("right");
      scene.add(left.root);
      scene.add(right.root);
      ready = true;
    }).catch((err) => {
      loading = false;
      console.error("X-BASS 3D hands failed", err);
    });
  }

  function stageToWorld(fit, dpr, x, y, hostW, hostH) {
    const cssX = (fit.ox + x * fit.s) / dpr;
    const cssY = (fit.oy + y * fit.s) / dpr;
    return { x: cssX - hostW / 2, y: hostH / 2 - cssY, cssX: cssX, cssY: cssY, px: fit.s / dpr };
  }

  function panelFit(view, which) {
    if (view.portraitSplit) return which === "top" ? view.fitTop : view.fitBot;
    return view.fit;
  }

  function worldOf(bone) {
    const p = new THREE.Vector3();
    if (bone) bone.getWorldPosition(p);
    return p;
  }

  function syncNails(hand, scale) {
    if (!hand || !hand.nails) return;
    hand.nails.forEach((nail) => {
      const bone = hand.bones[nail.userData.bone];
      const tipBone = hand.bones[nail.userData.tip];
      if (!bone || !tipBone) { nail.visible = false; return; }
      const a = worldOf(bone), b = worldOf(tipBone);
      const dir = b.clone().sub(a);
      if (dir.lengthSq() < 1e-8) { nail.visible = false; return; }
      dir.normalize();
      const dorsal = new THREE.Vector3(0, 0, 1);
      const side = new THREE.Vector3().crossVectors(dir, dorsal);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize();
      const up = new THREE.Vector3().crossVectors(side, dir).normalize();
      if (up.z < 0) up.negate();
      const len = Math.max(2.1, 0.0036 * (scale || 900));
      const wid = len * 0.52;
      const thick = len * 0.12;
      nail.visible = true;
      /* Tiny skin-toned plate flush on the dorsal tip — never a pale oval facing the camera. */
      nail.position.copy(a).lerp(b, 0.78).addScaledVector(up, thick * 1.15 + 0.6);
      const m = new THREE.Matrix4().makeBasis(side, dir, up);
      nail.quaternion.setFromRotationMatrix(m);
      nail.scale.set(wid, len, thick);
      const lunula = nail.userData.lunula;
      if (lunula) {
        lunula.position.set(0, -0.38, 0.08);
        lunula.scale.set(0.48, 0.22, 0.28);
      }
    });
  }

  function minFingerZ(hand) {
    let minZ = 1e9;
    if (!hand || !hand.bones) return minZ;
    Object.keys(CHAINS).forEach((finger) => {
      CHAINS[finger].forEach((name) => {
        const bone = hand.bones[name];
        if (!bone) return;
        const z = worldOf(bone).z;
        if (z < minZ) minZ = z;
      });
    });
    return minZ;
  }

  function liftAboveStrings(hand) {
    if (!hand || !hand.root) return;
    const minZ = minFingerZ(hand);
    if (minZ < HAND_CLEAR_Z) {
      hand.root.position.z += (HAND_CLEAR_Z - minZ);
      hand.root.updateMatrixWorld(true);
    }
  }

  function pickupAnchor() {
    const model = window.XBassHead38 ? XBassHead38.model() : "fender";
    const G = XBassStage33.geo;
    const ys = G.syT || [148, 192, 236, 281];
    const g = ys.length > 1 ? ys[1] - ys[0] : 40;
    /* Rest the thumb pad on the drawn TOP edge of the active maker's pickup. */
    const top = (G.pickTop != null ? G.pickTop : 107);
    if (model === "fender") return { x: 902, y: top };
    if (model === "rick") return { x: 1158, y: Math.min(top, ys[0] - g * 0.95) };
    if (model === "ibanez") return { x: 1158, y: Math.min(top, ys[0] - g * 0.95) };
    if (model === "musicman") return { x: 712, y: ys[0] - g * 0.95 };
    return { x: 902, y: top };
  }

  function placePick(scale, visible) {
    if (!pickMesh) return;
    pickMesh.visible = !!visible;
    if (!visible || !right || !right.bones) return;
    const thumb = worldOf(right.bones["thumb-tip"]);
    const index = worldOf(right.bones["index-finger-tip"]);
    pickMesh.position.set(thumb.x * 0.48 + index.x * 0.52, thumb.y * 0.48 + index.y * 0.52 - 0.8, (thumb.z + index.z) * 0.5 + 1.2);
    const dx = index.x - thumb.x, dy = index.y - thumb.y;
    pickMesh.rotation.set(0.02, 0.42, Math.atan2(dy, dx) + Math.PI / 2);
    pickMesh.scale.setScalar(Math.max(430, scale * 0.86));
  }

  function syncKnuckles(hand, scale) {
    if (!hand || !hand.knuckles) return;
    hand.knuckles.forEach((mesh) => {
      const bone = hand.bones[mesh.userData.bone];
      if (!bone) { mesh.visible = false; return; }
      const p = worldOf(bone);
      const r = Math.max(5.0, 0.0064 * scale);
      mesh.visible = false;
      mesh.position.copy(p);
      mesh.position.z += r * 0.92;
      mesh.scale.set(r * 1.22, r * 0.78, r * 0.42);
    });
  }

  function poseLeft(view, o) {
    const G = XBassStage33.geo;
    const fit = panelFit(view, "bot");
    if (!fit) return;
    const dpr = view.dpr || 1;
    const hostW = host.clientWidth, hostH = host.clientHeight;
    const pose = (XBassStage33.dbg && XBassStage33.dbg.fretPose) || {};
    const shape = (o && o.shape) || { frets: [1, 2, 3, 4], press: 0, string: 0 };
    const liveNote = o && o.note;
    const openNote = !liveNote || liveNote.rest || (liveNote.fret | 0) <= 0;
    const press = openNote ? -1 : (shape.press != null ? shape.press : (pose.press | 0));
    const frets = shape.frets || pose.frets || [1, 2, 3, 4];
    const string = liveNote && !liveNote.rest ? (liveNote.string | 0) : (shape.string != null ? shape.string | 0 : (pose.string | 0));
    const pressing = press >= 0;
    const pressIdx = pressing ? clamp(press, 0, 3) : 0;
    const pressFret = pressing ? (frets[pressIdx] || frets[0] || 1) : 0;
    /* Open strings hover just left of the nut — never plant a finger on fret 1. */
    const px = pressing ? XBassStage33.pressX(pressFret) : (G.nut - 18);
    const sy = view.BOT + G.syB[clamp(string, 0, G.syB.length - 1)];
    const tip = stageToWorld(fit, dpr, px, sy, hostW, hostH);
    const fretSpan = Math.abs(XBassStage33.pressX(4) - XBassStage33.pressX(1)) * tip.px;
    const neckPx = (G.boardBotB - G.boardTopB) * tip.px;
    const portrait = !!(view.portraitSplit || (hostH > hostW + 8));
    let scale = Math.max(fretSpan * 6.2, neckPx * 7.6, 980 * tip.px);
    if (portrait) scale = Math.min(scale, Math.max(fretSpan * 4.4, neckPx * 4.2, 680 * tip.px));
    scale *= 0.84;

    resetPose("left", left.bones);
    const still = !!(pose.still || (o && o.rest));
    FINGERS.forEach((finger, i) => {
      const active = pressing && i === pressIdx;
      const hover = !pressing || still;
      /* Fingers rise from below and curve onto the string; the pressing tip lands behind the fret wire. */
      const prox = hover ? 0.38 : (active ? 0.50 : 0.44);
      const mid = hover ? 0.52 : (active ? 0.64 : 0.58);
      const dist = hover ? 0.18 : (active ? 0.22 : 0.20);
      curlFinger(left.bones, finger, left.sign, prox, mid, dist);
      const chain = CHAINS[finger];
      if (left.bones[chain[0]]) left.bones[chain[0]].rotateX(left.sign * (active ? 0.08 : 0.04));
      if (left.bones[chain[1]]) left.bones[chain[1]].rotateZ((i - 1.5) * 0.04);
      if (finger === "pinky" && left.bones[chain[1]]) left.bones[chain[1]].rotateZ(-0.18);
    });
    /* Thumb tucks behind the UPPER back of the neck, matching the fretting-hand photo. */
    curlFinger(left.bones, "thumb", left.sign, 0.42, 0.28, 0);
    if (left.bones["thumb-metacarpal"]) {
      left.bones["thumb-metacarpal"].rotateZ(-3.1);
      left.bones["thumb-metacarpal"].rotateX(left.sign * 0.5);
      left.bones["thumb-metacarpal"].rotateY(-0.2);
    }
    if (left.bones["thumb-phalanx-proximal"]) {
      left.bones["thumb-phalanx-proximal"].rotateZ(-0.6);
      left.bones["thumb-phalanx-proximal"].rotateX(left.sign * 0.4);
    }
    if (left.bones["thumb-phalanx-distal"]) {
      left.bones["thumb-phalanx-distal"].rotateX(left.sign * 0.22);
    }

    left.root.scale.setScalar(scale);
    /* Photo match: wrist enters from below, fingers curl over the board, thumb stays behind the upper neck. */
    left.root.rotation.set(-0.12, 1.22, Math.PI - 0.42);
    left.root.position.set(tip.x, tip.y - neckPx * 0.50, 22);
    left.root.updateMatrixWorld(true);

    const tipBone = left.bones[CHAINS[FINGERS[pressIdx]][4]];
    if (tipBone) {
      const wp = worldOf(tipBone);
      left.root.position.x += tip.x - wp.x;
      left.root.position.y += tip.y - wp.y + (pressing ? 0 : neckPx * 0.10);
      left.root.position.z += (pressing ? HAND_CLEAR_Z : HAND_CLEAR_Z + 10) - wp.z;
      left.root.updateMatrixWorld(true);
    }
    /* Keep the pressing tip on the fret. The thumb stays in its tucked pose behind the neck. */
    if (tipBone) {
      const reseatTip = worldOf(tipBone);
      left.root.position.x += tip.x - reseatTip.x;
      left.root.position.y += tip.y - reseatTip.y + (pressing ? 0 : neckPx * 0.10);
      left.root.updateMatrixWorld(true);
    }
    liftAboveStrings(left);
    /* Hide the fretting thumb where it crosses the face of the neck so it reads as tucked behind the upper edge. */
    const boardTopW = stageToWorld(fit, dpr, px, view.BOT + G.boardTopB + 1, hostW, hostH);
    const boardBotW = stageToWorld(fit, dpr, px, view.BOT + G.boardBotB - 1, hostW, hostH);
    let fingerMinX = 1e9;
    FINGERS.forEach((finger) => {
      const bone = left.bones[CHAINS[finger][4]];
      if (bone) fingerMinX = Math.min(fingerMinX, worldOf(bone).x);
    });
    let thumbMaxX = -1e9;
    ["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"].forEach((name) => {
      const bone = left.bones[name];
      if (bone) thumbMaxX = Math.max(thumbMaxX, worldOf(bone).x);
    });
    const cutPad = Math.max(7, scale * 0.011);
    neckClip.face = boardTopW.y;
    /* Hide only the thumb hook that rises over the top edge, left of the pressing fingers. */
    const hookLift = Math.max(52, (boardTopW.y - boardBotW.y) * 0.40);
    neckClip.top = boardTopW.y + hookLift;
    /* Hide the thumb hook over the top edge, and leave the pressing fingers intact. */
    neckClip.hookX = fingerMinX + (portrait ? Math.max(16, scale * 0.010) : Math.max(12, scale * 0.010));
    /* Hide a leftover thumb hook under the board without covering the wrist that enters from below. */
    neckClip.bot = boardBotW.y - Math.max(110, scale * 0.12);
    neckClip.cutX = Math.max(fingerMinX + 5, Math.min(fingerMinX + cutPad, thumbMaxX + cutPad * 0.72));
    const thumbTipBone = left.bones["thumb-tip"];
    const thumbMidBone = left.bones["thumb-phalanx-proximal"] || left.bones["thumb-metacarpal"];
    const thumbTipW = thumbTipBone ? worldOf(thumbTipBone) : null;
    const thumbMidW = thumbMidBone ? worldOf(thumbMidBone) : thumbTipW;
    neckClip.thumbX = thumbTipW ? thumbTipW.x : -1e6;
    neckClip.thumbY = thumbTipW ? thumbTipW.y : -1e6;
    neckClip.thumb2X = thumbMidW ? thumbMidW.x : neckClip.thumbX;
    neckClip.thumb2Y = thumbMidW ? thumbMidW.y : neckClip.thumbY;
    neckClip.thumbR = Math.max(16, scale * 0.028);
    window.__handDbg = window.__handDbg || {};
    window.__handDbg.neckClip = { top: neckClip.top, face: neckClip.face, bot: neckClip.bot, cutX: neckClip.cutX, hookX: neckClip.hookX, fingerMinX: fingerMinX, portrait: portrait, boardTopY: boardTopW.y, boardBotY: boardBotW.y, thumbR: neckClip.thumbR };
    left.root.visible = true;
    aimForearm(left.forearm, left.bones, scale);
    aimWristBlend(left.wristBlend, left.bones, scale);
    aimWristPlug(left.wristPlug, left.bones, scale);
    aimWristCuff(left.cuff, left.bones, scale);
    syncNails(left, scale);
    syncKnuckles(left, scale);
    window.__handDbg = window.__handDbg || {};
    window.__handDbg.left = { tip: tip, scale: scale, px: tip.px, pressIdx: pressing ? pressIdx : -1, press: press, pressFret: pressFret, string: string, pxStage: px, sy: sy };
    if (tipBone) {
      const wp = worldOf(tipBone);
      window.__handDbg.left.tipWorld = { x: wp.x, y: wp.y, z: wp.z };
    }
    window.__handDbg.left.tips = {};
    FINGERS.forEach((finger) => {
      const bone = left.bones[CHAINS[finger][4]];
      if (bone) window.__handDbg.left.tips[finger] = worldOf(bone);
    });
    const thumbTip = left.bones["thumb-tip"];
    const wristB = left.bones.wrist;
    if (thumbTip) window.__handDbg.left.thumbTip = worldOf(thumbTip);
    if (wristB) window.__handDbg.left.wrist = worldOf(wristB);
    if (left.cuff) window.__handDbg.left.cuff = { vis: left.cuff.visible, x: left.cuff.position.x, y: left.cuff.position.y, z: left.cuff.position.z, sx: left.cuff.scale.x, sy: left.cuff.scale.y };
    if (left.forearm) window.__handDbg.left.forearm = { vis: left.forearm.visible, x: left.forearm.position.x, y: left.forearm.position.y, z: left.forearm.position.z };
  }

  function poseRight(view, o) {
    const G = XBassStage33.geo;
    const fit = panelFit(view, "top");
    if (!fit) return;
    const dpr = view.dpr || 1;
    const hostW = host.clientWidth, hostH = host.clientHeight;
    const pose = (XBassStage33.dbg && XBassStage33.dbg.pluckPose) || {};
    const note = o && o.note;
    const string = note && !note.rest ? (note.string | 0) : (pose.string | 0);
    const portrait = !!(view.portraitSplit || (hostH > hostW + 8));
    const pickMode = !!(o && o.pick);
    const slapMode = !!(o && o.slap) && !pickMode;
    /* Keep the thumb on the pickup in both orientations; portrait framing must not slide it off the coil. */
    const shiftX = 0;
    const anchor = pickupAnchor();
    const thumb = stageToWorld(fit, dpr, anchor.x, anchor.y, hostW, hostH);
    thumb.x -= shiftX;
    const strY = G.syT[clamp(string, 0, G.syT.length - 1)];
    const maker = window.XBassHead38 ? XBassHead38.model() : "fender";
    const pluckX = maker === "fender" ? anchor.x + 78 : maker === "musicman" ? anchor.x + 86 : anchor.x - 62;
    const pluck = stageToWorld(fit, dpr, pluckX, strY, hostW, hostH);
    pluck.x -= shiftX;
    const bodyPx = 90 * thumb.px;
    const scale = Math.max(1040 * thumb.px, bodyPx * 9.6) * (portrait ? 0.92 : 1.08) * (pickMode ? 0.90 : 1);
    const t = (o && o.t) || 0;
    const playing = !!(o && o.playing && note && !note.rest);
    const phase = playing ? Math.sin(t * 18) : 0;
    const iStroke = playing && Math.sin(t * 14) > 0;
    const downStroke = playing && Math.sin(t * 16) > 0;

    resetPose("right", right.bones);
    const slapBounce = slapMode && playing ? Math.max(0, Math.sin(t * 14)) : 0;
    if (slapMode) {
      const slapThumb = playing && (string <= 1);
      curlFinger(right.bones, "thumb", right.sign, slapThumb ? 0.0 + 0.42 * slapBounce : 0.0, slapThumb ? 0.0 + 0.22 * slapBounce : 0.0, 0);
      curlFinger(right.bones, "index", right.sign, !slapThumb && playing ? 0.28 + 0.42 * Math.abs(phase) : 1.08, !slapThumb && playing ? 0.18 : 0.92, 0.52);
      curlFinger(right.bones, "middle", right.sign, 1.12, 0.96, 0.58);
      curlFinger(right.bones, "ring", right.sign, 1.16, 1.00, 0.62);
      curlFinger(right.bones, "pinky", right.sign, 1.18, 1.04, 0.64);
    } else if (pickMode) {
      curlFinger(right.bones, "thumb", right.sign, 0.62, 0.48, 0);
      curlFinger(right.bones, "index", right.sign, 0.78 + (downStroke ? 0.06 : 0.0), 0.64, 0.30);
      curlFinger(right.bones, "middle", right.sign, 1.08, 0.92, 0.58);
      curlFinger(right.bones, "ring", right.sign, 1.42, 1.26, 0.88);
      curlFinger(right.bones, "pinky", right.sign, 1.48, 1.32, 0.92);
    } else {
      /* Photo posture: index/middle curve down over the strings; palm faces the bass, back faces camera. */
      const rp = 0.84;
      const rm = 0.60;
      const rd = 0.28;
      curlFinger(right.bones, "index", right.sign, iStroke ? rp + 0.08 + 0.08 * Math.abs(phase) : rp, iStroke ? rm + 0.08 : rm, rd);
      curlFinger(right.bones, "middle", right.sign, !iStroke && playing ? rp + 0.04 + 0.08 * Math.abs(phase) : rp + 0.04, !iStroke && playing ? rm + 0.08 : rm + 0.04, rd + 0.02);
      curlFinger(right.bones, "ring", right.sign, rp + 0.18, rm + 0.16, rd + 0.10);
      curlFinger(right.bones, "pinky", right.sign, rp + 0.22, rm + 0.20, rd + 0.12);
      curlFinger(right.bones, "thumb", right.sign, 0.28, 0.14, 0);
    }
    if (right.bones["thumb-metacarpal"]) {
      right.bones["thumb-metacarpal"].rotateZ(pickMode ? -0.92 : slapMode ? -0.22 : -0.72);
      right.bones["thumb-metacarpal"].rotateX(pickMode ? 0.48 : slapMode ? 0.55 : 0.22);
      right.bones["thumb-metacarpal"].rotateY(pickMode ? 0.22 : slapMode ? 0.95 : 0.38);
    }
    if (right.bones["thumb-phalanx-proximal"]) {
      right.bones["thumb-phalanx-proximal"].rotateZ(pickMode ? -0.38 : slapMode ? 0.04 : -0.42);
      right.bones["thumb-phalanx-proximal"].rotateY(pickMode ? 0.30 : slapMode ? 0.22 : 0.18);
      right.bones["thumb-phalanx-proximal"].rotateX(pickMode ? 0 : slapMode ? 0 : 0.16);
    }
    if (pickMode && right.bones["index-finger-phalanx-proximal"]) {
      right.bones["index-finger-phalanx-proximal"].rotateZ(-0.38);
      right.bones["index-finger-phalanx-proximal"].rotateY(0.34);
    }
    if (pickMode && right.bones["index-finger-phalanx-intermediate"]) {
      right.bones["index-finger-phalanx-intermediate"].rotateZ(-0.18);
      right.bones["index-finger-phalanx-intermediate"].rotateY(0.16);
    }

    /* Mirror X for a true right hand, flip Z so the BACK of the hand faces the camera. */
    right.root.scale.set(-scale, scale, -scale);
    if (slapMode) right.root.rotation.set(1.02, -Math.PI / 2, 0.58);
    else if (pickMode) right.root.rotation.set(0.16, -Math.PI / 2, -0.14);
    else {
      right.root.rotation.set(0.26, -Math.PI / 2, -0.14);
    }
    right.root.position.set(thumb.x - 18, thumb.y + (pickMode ? 40 : 26), 42);
    right.root.updateMatrixWorld(true);

    const thumbTip = right.bones["thumb-tip"];
    if (thumbTip) {
      const wp = worldOf(thumbTip);
      right.root.position.x += thumb.x - wp.x;
      right.root.position.y += thumb.y - wp.y;
      right.root.updateMatrixWorld(true);
    }
    if (!pickMode && !slapMode) {
      const work = right.bones[iStroke ? "index-finger-tip" : "middle-finger-tip"];
      if (work) {
        const wp = worldOf(work);
        const dy = pluck.y - wp.y;
        if (Math.abs(dy) > 3) {
          const finger = iStroke ? "index" : "middle";
          curlFinger(right.bones, finger, right.sign, dy > 0 ? -0.10 : 0.16, dy > 0 ? -0.06 : 0.12, 0.04);
          right.root.updateMatrixWorld(true);
        }
        const tipNow = worldOf(work);
        right.root.position.y += (pluck.y - tipNow.y) * 0.28;
        right.root.updateMatrixWorld(true);
        const thumbNow = worldOf(right.bones["thumb-tip"]);
        right.root.position.x += thumb.x - thumbNow.x;
        right.root.position.y += thumb.y - thumbNow.y;
        right.root.updateMatrixWorld(true);
      }
    } else if (pickMode) {
      const tTip = right.bones["thumb-tip"];
      const iTip = right.bones["index-finger-tip"];
      if (tTip && iTip) {
        const gapOf = () => {
          const a = worldOf(tTip), b = worldOf(iTip);
          return Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.85);
        };
        for (let n = 0; n < 10; n++) {
          const before = gapOf();
          if (before <= 4.2) break;
          curlFinger(right.bones, "index", right.sign, 0.10, 0.08, 0.06);
          curlFinger(right.bones, "thumb", right.sign, 0.08, 0.06, 0);
          right.root.updateMatrixWorld(true);
          if (gapOf() > before + 0.4) {
            curlFinger(right.bones, "index", right.sign, -0.10, -0.08, -0.06);
            curlFinger(right.bones, "thumb", right.sign, -0.08, -0.06, 0);
            right.root.updateMatrixWorld(true);
            break;
          }
        }
        /* CCD: swing index and thumb joints so the two pads clamp the plectrum. */
        const chains = [CHAINS.index, CHAINS.thumb];
        const tips = [iTip, tTip];
        for (let it = 0; it < 14; it++) {
          const before = gapOf();
          if (before <= 3.6) break;
          for (let c = 0; c < chains.length; c++) {
            const chain = chains[c];
            const tipBone = tips[c];
            const targetBone = tips[1 - c];
            for (let j = chain.length - 2; j >= 1; j--) {
              const bone = right.bones[chain[j]];
              if (!bone) continue;
              const tipP = worldOf(tipBone), boneP = worldOf(bone), target = worldOf(targetBone);
              const v1x = tipP.x - boneP.x, v1y = tipP.y - boneP.y;
              const v2x = target.x - boneP.x, v2y = target.y - boneP.y;
              const ang = Math.atan2(v1x * v2y - v1y * v2x, v1x * v2x + v1y * v2y);
              bone.rotateX(right.sign * clamp(ang, -0.24, 0.24));
              right.root.updateMatrixWorld(true);
            }
          }
          if (gapOf() > before + 0.6) break;
        }
        const pinch = worldOf(tTip);
        const pinchI = worldOf(iTip);
        right.root.position.x += pluck.x - (pinch.x + pinchI.x) * 0.5;
        right.root.position.y += pluck.y - (pinch.y + pinchI.y) * 0.5 + (downStroke ? 4 : -3);
        right.root.updateMatrixWorld(true);
        /* Tuck ring/pinky toward the palm so they stay inside the top viewport. */
        curlFinger(right.bones, "ring", right.sign, 0.28, 0.22, 0.16);
        curlFinger(right.bones, "pinky", right.sign, 0.32, 0.26, 0.18);
        right.root.updateMatrixWorld(true);
        const pinch2 = worldOf(tTip);
        const pinchI2 = worldOf(iTip);
        right.root.position.x += pluck.x - (pinch2.x + pinchI2.x) * 0.5;
        right.root.position.y += pluck.y - (pinch2.y + pinchI2.y) * 0.5 + (downStroke ? 4 : -3);
        right.root.updateMatrixWorld(true);
      }
    } else if (slapMode) {
      const work = right.bones[string <= 1 ? "thumb-tip" : "index-finger-tip"];
      if (work) {
        const wp = worldOf(work);
        right.root.position.x += (pluck.x - wp.x) * 0.78;
        right.root.position.y += (pluck.y - wp.y) * 0.94 + (playing ? (slapBounce * 18 - 8) : -2);
        right.root.updateMatrixWorld(true);
      }
    }
    liftAboveStrings(right);
    right.root.visible = true;
    aimForearm(right.forearm, right.bones, scale);
    aimWristBlend(right.wristBlend, right.bones, scale);
    aimWristPlug(right.wristPlug, right.bones, scale);
    aimWristCuff(right.cuff, right.bones, scale);
    syncNails(right, scale);
    syncKnuckles(right, scale);
    placePick(scale, pickMode);
    window.__handDbg = window.__handDbg || {};
    window.__handDbg.right = {
      thumb: thumb, pluck: pluck, scale: scale, portrait: portrait, shiftX: shiftX,
      pick: pickMode, slap: slapMode, pickVisible: !!(pickMesh && pickMesh.visible),
      anchor: anchor,
      wristDir: (function () {
        const aim = wristDir(right.forearm, right.bones);
        return { side: right.forearm && right.forearm.userData.side, x: +aim.dir.x.toFixed(3), y: +aim.dir.y.toFixed(3), z: +aim.dir.z.toFixed(3), wx: +aim.wrist.x.toFixed(1), wy: +aim.wrist.y.toFixed(1), kx: +aim.knuckle.x.toFixed(1), ky: +aim.knuckle.y.toFixed(1) };
      })()
    };
    const iTip = right.bones["index-finger-tip"], mTip = right.bones["middle-finger-tip"], tTip = right.bones["thumb-tip"];
    if (iTip) window.__handDbg.right.index = worldOf(iTip);
    if (mTip) window.__handDbg.right.middle = worldOf(mTip);
    if (tTip) window.__handDbg.right.thumbTip = worldOf(tTip);
  }

  function frame(o) {
    const play = document.getElementById("view-play");
    if (!play || !play.classList.contains("on")) {
      if (pickMesh) pickMesh.visible = false;
      stringMeshes.forEach((m) => { m.visible = false; });
      if (left && left.cuff) left.cuff.visible = false;
      if (right && right.cuff) right.cuff.visible = false;
      if (left && left.wristPlug) left.wristPlug.visible = false;
      if (right && right.wristPlug) right.wristPlug.visible = false;
      if (left && left.forearm) left.forearm.visible = false;
      if (right && right.forearm) right.forearm.visible = false;
      if (left && left.wristBlend) left.wristBlend.visible = false;
      if (right && right.wristBlend) right.wristBlend.visible = false;
      if (left && left.nails) left.nails.forEach((n) => { n.visible = false; });
      if (right && right.nails) right.nails.forEach((n) => { n.visible = false; });
      hideScaleDots();
      if (renderer) renderer.clear();
      return;
    }
    if (!ensureCanvas()) return;
    loadHands();
    if (!ready) return;
    const view = XBassStage33.view();
    if (!view || !view.fit) return;
    placeCatcher(shadowBody, view, "top");
    placeCatcher(shadowNeck, view, "bot");
    poseLeft(view, o || view.last);
    poseRight(view, o || view.last);
    updateNoteFx(view, o || view.last);
    update3DStrings(view, o || view.last);
    updateScaleGuide(view, o || view.last);
    renderClipped(view);
  }

  function hook() {
    if (!window.XBassStage33 || XBassStage33.__hands3d) return;
    const orig = XBassStage33.frame;
    XBassStage33.frame = function (o) {
      orig(o);
      try { frame(o); } catch (e) { console.error(e); }
    };
    XBassStage33.__hands3d = true;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hook);
  else hook();
  window.addEventListener("load", hook);
  window.XBassHands3D = { frame: frame, ready: function () { return ready; }, scale: function () { return window.__xbassJamScale || "OFF"; } };
})();
