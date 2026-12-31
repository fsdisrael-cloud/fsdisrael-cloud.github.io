/* X-BASS 5.3.6: longer natural fingers, visible nails, open plucking reach, fretting span of 3–4 frets. */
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
      color: 0xe0b09c,
      roughness: 0.22,
      metalness: 0.0,
      clearcoat: 0.62,
      clearcoatRoughness: 0.18,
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
      if (/nail/i.test(o.name || "")) return;
      if (o.material && o.material.map) return;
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
      color: 0xf3e6c8,
      roughness: 0.30,
      metalness: 0.02,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = "bass-pick";
    mesh.castShadow = true;
    mesh.visible = false;
    mesh.renderOrder = 12;
    mesh.frustumCulled = false;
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
        color: 0xf3ddd2,
        roughness: 0.32,
        metalness: 0,
        clearcoat: 0.2,
        transparent: true,
        opacity: 0.72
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
    if (mesh.userData.skip) { mesh.visible = false; return; }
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
    if (mesh.userData.skip) { mesh.visible = false; return; }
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
    if (mesh.userData.skip) { mesh.visible = false; return; }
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
    if (mesh.userData.skip) { mesh.visible = false; return; }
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
    ["cuff", "wristPlug", "forearm", "wristBlend"].forEach((k) => { if (hand[k]) hand[k].visible = !!on && !(hand.F && (k === "wristPlug" || k === "wristBlend")) && !(k==="cuff" && hand.hideCuff); });
    if (hand.nails) hand.nails.forEach((n,i) => { n.visible = !!on && !hand.hidePolish && !(i===0 && hand.hideThumbNail); });
    if (hand.femaleNails) hand.femaleNails.forEach((n,i) => { n.visible = !!on && !!hand.hidePolish && !(i===0 && hand.hideThumbNail); });
    if (hand.naturalNails) hand.naturalNails.forEach((n,i) => { n.visible = !!on && !hand.hidePolish && !(i===0 && hand.hideThumbNail); });
    if (hand.knuckles) hand.knuckles.forEach((n) => { n.visible = !!on; });
  }

  function panelClipCss(view, which) {
    const hostW = host.clientWidth, hostH = host.clientHeight;
    if (view.portraitSplit) {
      const fit = which === "top" ? view.fitTop : view.fitBot;
      if (fit && fit.clip) {
        const rect = { x: fit.clip[0], y: fit.clip[1], w: fit.clip[2], h: fit.clip[3] };
        /* Landscape fretting wrist sits above the neck strip. Open that clip so the wrist and a short forearm stay in frame. */
        if (view.landscapeSplit && which === "bot") {
          /* Let the fretting forearm continue upward and leave through the top edge. */
          rect.h += rect.y;
          rect.y = 0;
        }
        return rect;
      }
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
    if (left && left.skin) left.skin.userData.u.uClipNeck.value = 1;
    renderer.render(scene, camera);
    setNeckClip(false);
    if (left && left.skin) left.skin.userData.u.uClipNeck.value = 0;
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
    renderer.clearDepth();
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
      const thick = Math.max(ghost ? .4 : .6, ((panel === "bot" ? G.thB[i] : G.thT[i]) || 2) * (fit.s / dpr) * (ghost ? 0.25 : 0.38));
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
      const portrait = !view.detailSplit && !view.landscapeSplit && !!(view.portraitSplit || (hostH > hostW + 8));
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
      new THREE.ShadowMaterial({ opacity: 0.32, transparent: true })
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
      x0 = -300; y0 = -300; x1 = 1900; y1 = view.TH + 300;
    } else {
      x0 = -300; y0 = view.BOT - 300; x1 = 1900; y1 = view.BOT + view.BH + 300;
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
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, premultipliedAlpha: false });
      renderer.setClearColor(0x000000, 0);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
      if (THREE.LinearFilter) {
        renderer.shadowMap.autoUpdate = true;
      }
      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
      camera.position.set(0, 0, 400);
      scene.add(new THREE.AmbientLight(0xffe6d8, 0.08));
      const hemi = new THREE.HemisphereLight(0xfff4ea, 0x2a221e, 0.14);
      scene.add(hemi);
      keyLight = new THREE.DirectionalLight(0xfff4ea, 2.08);
      keyLight.position.set(-240, 210, 260);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 900;
      keyLight.shadow.camera.left = -900;
      keyLight.shadow.camera.right = 900;
      keyLight.shadow.camera.top = 900;
      keyLight.shadow.camera.bottom = -900;
      keyLight.shadow.bias = -0.00025;
      keyLight.shadow.normalBias = 0.035;
      keyLight.shadow.radius = 4.5;
      scene.add(keyLight);
      const fill = new THREE.DirectionalLight(0xffd2be, 0.34);
      fill.position.set(170, 20, 150);
      scene.add(fill);
      const rim = new THREE.DirectionalLight(0xffe4d4, 1.42);
      rim.position.set(30, 90, -230);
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
      setupStudioEnvironment();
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
      loader.loadAsync("assets/hands/left.glb?v=5.4.2"),
      loader.loadAsync("assets/hands/right.glb?v=5.4.2")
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
      prepareNaturalHand(left, "left");
      prepareNaturalHand(right, "right");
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
      const len = Math.max(2.4, 0.0042 * (scale || 900));
      const wid = len * 0.56;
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

  function pickupAnchor(string) {
    const model = window.XBassHead38 ? XBassHead38.model() : "fender";
    const G = XBassStage33.geo;
    const ys = G.syT || [148, 192, 236, 281];
    const g = ys.length > 1 ? ys[1] - ys[0] : 40;
    /* Rest the thumb pad on the drawn TOP edge of the active maker's pickup. */
    const top = (G.pickTop != null ? G.pickTop : 107);
    const s = string | 0;
    if (model === "fender") {
      /* E/A: thumb on the neck-pickup top edge. D/G: floating thumb drops onto the E string. */
      /* Seat the pad on the contact, not above it: E string for D/G, pickup face for E/A. */
      if (s >= 2) return { x: 1088, y: ys[0] + 8 };
      /* E/A: the thumb pad rests on the drawn top edge of the neck pickup. */
      return { x: 1092, y: top + 6 };
    }
    if (model === "rick") return { x: 1158, y: Math.min(top, ys[0] - g * 0.95) };
    if (model === "ibanez") return { x: 1158, y: Math.min(top, ys[0] - g * 0.95) };
    if (model === "musicman") return { x: 712, y: ys[0] - g * 0.95 };
    return { x: 902, y: top };
  }

  function placePick(scale, visible, stroke) {
    if (!pickMesh) return;
    pickMesh.visible = !!visible;
    if (!visible || !right || !right.bones) return;
    const thumb = worldOf(right.bones["thumb-tip"]);
    const indexTip = worldOf(right.bones["index-finger-tip"]);
    const indexPad = right.bones["index-finger-phalanx-distal"]
      ? worldOf(right.bones["index-finger-phalanx-distal"]).lerp(indexTip, 0.38)
      : indexTip;
    const pinch = thumb.clone().lerp(indexPad, 0.50);
    const pickScale = Math.max(scale * 0.58, 780);
    /* Seat the pick in the pinch. The tip points down toward the active string. */
    const tipDrop = pickScale * 0.010;
    const side = thumb.x >= indexPad.x ? 1 : -1;
    pickMesh.position.set(thumb.x - side * 5.5, Math.min(thumb.y, indexPad.y) - tipDrop - 4, Math.max(thumb.z, indexPad.z, 48) + 6);
    pickMesh.rotation.set(0.08, 0.0, (stroke || 0) * 0.85);
    pickMesh.scale.set(pickScale * 0.92, pickScale * 1.16, pickScale);
    pickMesh.renderOrder = 20;
    pickMesh.material.depthTest = false;
    pickMesh.material.depthWrite = false;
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

  function legacyPoseLeft(view, o) {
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
    const portrait = !view.detailSplit && !view.landscapeSplit && !!(view.portraitSplit || (hostH > hostW + 8));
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
    const comfortable = pressing && pressFret > 0 && pressFret <= 7 && string <= 2;
    neckClip.thumbR = comfortable ? 0 : Math.max(16, scale * 0.028);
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

  function legacyPoseRight(view, o) {
    const G = XBassStage33.geo;
    const fit = panelFit(view, "top");
    if (!fit) return;
    const dpr = view.dpr || 1;
    const hostW = host.clientWidth, hostH = host.clientHeight;
    const pose = (XBassStage33.dbg && XBassStage33.dbg.pluckPose) || {};
    const note = o && o.note;
    const string = note && !note.rest ? (note.string | 0) : (pose.string | 0);
    const portrait = !view.detailSplit && !view.landscapeSplit && !!(view.portraitSplit || (hostH > hostW + 8));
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


  /* Local preview: anatomical rig, dorsal-facing playing hand, continuous wrists. */
  const V3 = THREE.Vector3;
  const vec = (x, y, z) => new V3(x || 0, y || 0, z || 0);
  const tune = window.__handTune = {
    rightScale: 1.56, leftScale: 1760,
    rightAngle: 0.08, leftAngle: 0.14, leftRoll: 0.0,
    rightRoll: 0.0, leftTilt: 0.32, leftWrist: 62
  };

  function frameQuat(dir, lateral) {
    const y = dir.clone().normalize();
    let x = lateral.clone().addScaledVector(y, -lateral.dot(y));
    if (x.lengthSq() < 1e-8) {
      x = Math.abs(y.z) < 0.9 ? vec(0, 0, 1).cross(y) : vec(1, 0, 0).cross(y);
    }
    x.normalize();
    const z = new V3().crossVectors(x, y).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }

  function rootLocal(root, obj) {
    return root.worldToLocal(obj.getWorldPosition(new V3()));
  }

  function subdivideHand(mesh) {
    const g = mesh.geometry;
    const P = g.attributes.position, UV = g.attributes.uv;
    const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
    if (!g.index || !SI || !SW) return;
    /* A rebuilt hand is already dense. Two Loop levels would multiply it past a phone budget. */
    if (P.count > 2800) return;
    let verts = [];
    const weld = new Map();
    const remap = [];
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)];
      const key = p.map(v => Math.round(v * 1e6)).join(",");
      if (!weld.has(key)) {
        const w = {};
        for (let k = 0; k < 4; k++) {
          const j = SI.getComponent(i, k), v = SW.getComponent(i, k);
          if (v > 0) w[j] = (w[j] || 0) + v;
        }
        weld.set(key, verts.length);
        verts.push({ p: p, uv: UV ? [UV.getX(i), UV.getY(i)] : [0, 0], w: w });
      }
      remap.push(weld.get(key));
    }
    let faces = [];
    for (let i = 0; i < g.index.count; i += 3) {
      const a = remap[g.index.getX(i)], b = remap[g.index.getX(i + 1)], c = remap[g.index.getX(i + 2)];
      if (a !== b && b !== c && c !== a) faces.push([a, b, c]);
    }
    function blend(list) {
      const p = [0, 0, 0], w = {};
      list.forEach(([idx, f]) => {
        const v = verts[idx];
        for (let k = 0; k < 3; k++) p[k] += v.p[k] * f;
        Object.keys(v.w).forEach(j => { w[j] = (w[j] || 0) + v.w[j] * f; });
      });
      return { p: p, uv: verts[list[0][0]].uv.slice(), w: w };
    }
    for (let level = 0; level < 2; level++) {
      const edges = new Map();
      const adj = verts.map(() => new Set());
      faces.forEach((f, fi) => {
        for (let k = 0; k < 3; k++) {
          const a = f[k], b = f[(k + 1) % 3], c = f[(k + 2) % 3];
          const key = a < b ? a + "_" + b : b + "_" + a;
          if (!edges.has(key)) edges.set(key, { a: a, b: b, opp: [] });
          edges.get(key).opp.push(c);
          adj[a].add(b); adj[b].add(a);
        }
      });
      const next = verts.map((v, i) => {
        const n = adj[i].size;
        if (!n) return v;
        const beta = n === 3 ? 3 / 16 : 3 / (8 * n);
        const list = [[i, 1 - n * beta]];
        adj[i].forEach(j => list.push([j, beta]));
        return blend(list);
      });
      edges.forEach(e => {
        e.index = next.length;
        if (e.opp.length === 2) next.push(blend([[e.a, .375], [e.b, .375], [e.opp[0], .125], [e.opp[1], .125]]));
        else next.push(blend([[e.a, .5], [e.b, .5]]));
      });
      const ei = (a, b) => edges.get(a < b ? a + "_" + b : b + "_" + a).index;
      const nf = [];
      faces.forEach(([a, b, c]) => {
        const ab = ei(a, b), bc = ei(b, c), ca = ei(c, a);
        nf.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
      });
      verts = next; faces = nf;
    }
    const pos = [], si = [], sw = [], uv = [], idx = [];
    verts.forEach(v => {
      pos.push(...v.p); uv.push(...v.uv);
      const ws = Object.keys(v.w).map(j => [+j, v.w[j]]).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = ws.reduce((s, x) => s + x[1], 0) || 1;
      for (let k = 0; k < 4; k++) {
        si.push(ws[k] ? ws[k][0] : 0);
        sw.push(ws[k] ? ws[k][1] / sum : 0);
      }
    });
    faces.forEach(f => idx.push(...f));
    const ng = new THREE.BufferGeometry();
    ng.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    ng.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    ng.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
    ng.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
    ng.setIndex(idx);
    ng.computeVertexNormals();
    mesh.geometry = ng;
  }

  function anatomicalSculpt(hand) {
    const mesh = hand.mesh;
    if (!mesh || !hand.rest || !mesh.skeleton) return;
    const g = mesh.geometry, p = g.attributes.position;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    if (!si || !sw) return;
    const bones = mesh.skeleton.bones;
    const fingerInfo = bones.map((bone) => {
      for (const f of Object.keys(CHAINS)) {
        const c = CHAINS[f];
        const j = c.indexOf(bone.name);
        if (j < 0) continue;
        const a = hand.rest[c[Math.max(0, j - (j === 0 ? 0 : 1))]].p;
        const bName = c[Math.min(j + 1, c.length - 1)];
        const b = hand.rest[bName] ? hand.rest[bName].p : a;
        return { f: f, j: j, a: a, b: b, tip: hand.rest[c[c.length - 1]].p };
      }
      return null;
    });
    const inv = hand.meshToRoot ? hand.meshToRoot.clone().invert() : null;
    for (let i = 0; i < p.count; i++) {
      let v = vec(p.getX(i), p.getY(i), p.getZ(i));
      if (hand.meshToRoot) v = v.applyMatrix4(hand.meshToRoot);
      let bestW = 0, info = null;
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k);
        if (w > bestW) { bestW = w; info = fingerInfo[si.getComponent(i, k)]; }
      }
      if (info && bestW > 0.28) {
        const axis = info.b.clone().sub(info.a);
        const len = Math.max(1e-6, axis.length());
        axis.multiplyScalar(1 / len);
        const t = clamp(v.clone().sub(info.a).dot(axis) / len, 0, 1);
        const center = info.a.clone().addScaledVector(axis, t * len);
        const radial = v.clone().sub(center);
        const alongTip = v.clone().sub(info.tip).dot(axis);
        let taper = 1;
        if (info.f !== "thumb") {
          if (info.j >= 3) taper = 0.90 - 0.10 * t;
          else if (info.j === 2) taper = 0.94 - 0.04 * t;
          else if (info.j === 1) taper = 0.98;
        } else if (info.j >= 2) {
          taper = 0.92 - 0.06 * t;
        }
        if (alongTip > -0.004 && info.j >= 2) taper *= 0.94;
        v.copy(center.addScaledVector(radial, taper));
        if (info.j === 1 || info.j === 2) {
          const knuckle = Math.exp(-Math.pow((t - 0.08) / 0.22, 2));
          v.addScaledVector(hand.D, knuckle * (info.j === 1 ? 0.0016 : 0.0011) * bestW);
        }
      } else {
        const d = v.clone().sub(hand.wrist);
        const along = d.dot(hand.F);
        if (along > 0.01 && along < 0.07) {
          const palm = Math.exp(-Math.pow((along - 0.038) / 0.022, 2));
          v.addScaledVector(hand.D, palm * 0.0014);
          v.addScaledVector(hand.T, -d.dot(hand.T) * 0.03);
        }
      }
      if (inv) v.applyMatrix4(inv);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  }

  function pressFlatGlsl() {
    const finger = (i) =>
      "{vec3 a=uTipA[" + i + "];vec3 b=uTipB[" + i + "];vec3 ab=b-a;float len=max(length(ab),0.001);vec3 dir=ab/len;vec3 rel=xbW-a;float t=dot(rel,dir);vec3 radial=rel-dir*t;float r=length(radial);if(t>len*0.18&&t<len*1.22&&r<15.0){float tipness=smoothstep(len*0.22,len*0.88,t)*(1.0-smoothstep(11.0,15.0,r));vec3 flatR=radial;flatR.x*=1.0+0.58*tipness;flatR.y*=1.0-0.46*tipness;xbW+=flatR-radial;xbW-=dir*tipness*1.8;}}";
    return "if(uPressFlat>0.5){vec3 xbW=(modelMatrix*vec4(transformed,1.0)).xyz;" +
      finger(0) + finger(1) + finger(2) + finger(3) +
      "transformed=(uInvModel*vec4(xbW,1.0)).xyz;}";
  }

  function syncPressFlat(hand, pressing) {
    const u = hand && hand.skin && hand.skin.userData.u;
    if (!u || !u.uPressFlat) return;
    const on = !!(pressing && hand.fromAbove && hand.mesh && hand.bones);
    u.uPressFlat.value = on ? 1 : 0;
    if (!on) return;
    hand.mesh.updateMatrixWorld(true);
    u.uInvModel.value.copy(hand.mesh.matrixWorld).invert();
    FINGERS.forEach((f, i) => {
      const distal = hand.bones[CHAINS[f][3]];
      const tip = hand.bones[CHAINS[f][4]];
      if (distal) distal.getWorldPosition(u.uTipA.value[i]);
      if (tip) tip.getWorldPosition(u.uTipB.value[i]);
    });
  }

  function skinMaterial(side, maps) {
    const m = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: maps && maps.map ? maps.map : null,
      normalMap: maps && maps.normalMap ? maps.normalMap : null,
      roughnessMap: maps && maps.roughnessMap ? maps.roughnessMap : null,
      vertexColors: !maps,
      roughness: maps ? 0.46 : 0.49,
      metalness: 0,
      sheen: maps ? 0.38 : 0.46,
      sheenRoughness: 0.48,
      sheenColor: new THREE.Color(maps ? 0xffc4b0 : 0xffc2ae),
      clearcoat: maps ? 0.08 : 0.035,
      clearcoatRoughness: 0.42,
      specularIntensity: maps ? 0.38 : 0.42,
      ior: 1.4
    });
    const uniforms = {
      uClipNeck: { value: 0 },
      uNeck: { value: new THREE.Vector4(0, 0, 0, 0) },
      uNeckZ: { value: 20 },
      uTattoo: { value: null },
      uTatBack: { value: 0 },
      uTatArm: { value: 0 },
      uPressFlat: { value: 0 },
      uTipA: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
      uTipB: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
      uInvModel: { value: new THREE.Matrix4() }
    };
    m.userData.u = uniforms;
    m.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float wristAlong;\nvarying float vWristAlong;\nattribute float knuckleMask;\nvarying float vKnuckle;\nattribute vec4 tatCoord;\nvarying vec4 vTatCoord;\nattribute float thumbMask;\nvarying float vThumbMask;\nvarying vec3 vSkinRest;\nvarying vec3 vSkinWorld;\nuniform float uPressFlat;\nuniform vec3 uTipA[4];\nuniform vec3 uTipB[4];\nuniform mat4 uInvModel;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkinRest = position; vTatCoord = tatCoord; vWristAlong = wristAlong; vKnuckle = knuckleMask; vThumbMask = thumbMask;")
        .replace("#include <skinning_vertex>", "#include <skinning_vertex>\n" + pressFlatGlsl())
        .replace("#include <project_vertex>", "vSkinWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vWristAlong;\nvarying float vKnuckle;\nvarying float vThumbMask;\nvarying vec3 vSkinRest;\nvarying vec3 vSkinWorld;\nuniform sampler2D uTattoo;\nuniform float uTatBack;\nuniform float uTatArm;\nvarying vec4 vTatCoord;\nuniform float uClipNeck;\nuniform vec4 uNeck;\nuniform float uNeckZ;\nuniform float uPressFlat;\nuniform vec3 uTipA[4];\nuniform vec3 uTipB[4];\nuniform mat4 uInvModel;\nfloat skinHash(vec3 p){p=fract(p*0.3183099+vec3(.11,.17,.23));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}")
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(vWristAlong < " + (maps ? "-1.85" : "-0.038") + ") discard;\nif(uClipNeck>0.5 && vThumbMask>0.38 && vSkinWorld.y < uNeck.x - 0.5 && vSkinWorld.y > uNeck.y) discard;")
        .replace("#include <color_fragment>", "#include <color_fragment>\nfloat pore=skinHash(floor(vSkinRest*2600.0));\ndiffuseColor.rgb *= 0.97+0.06*pore;\nfloat skinLum=dot(diffuseColor.rgb,vec3(0.30,0.50,0.20));\ndiffuseColor.rgb=mix(vec3(skinLum),diffuseColor.rgb,1.18);\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.06,0.78,0.72),clamp(vKnuckle,0.0,1.0)*0.55);\nfloat tipWarm=smoothstep(0.02,0.16,vWristAlong);\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,0.84,0.80),tipWarm*0.28);\nif(uTatBack+uTatArm>0.0 && vTatCoord.x>0.0 && vTatCoord.x<1.0 && vTatCoord.y>0.0 && vTatCoord.y<1.0){  vec4 ink=texture2D(uTattoo,vec2((vTatCoord.x+(vTatCoord.w>0.5?1.0:0.0))*0.5,vTatCoord.y));  float inkA=ink.a*(vTatCoord.w>0.5?uTatArm:uTatBack)*smoothstep(0.05,0.45,vTatCoord.z)*smoothstep(-0.01,0.045,vWristAlong);  diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,inkA); }")
        .replace("#include <opaque_fragment>",
          "float skinFacing=clamp(dot(normalize(normal),vec3(0.0,0.0,1.0)),0.0,1.0);\n" +
          "float skinWrap=clamp(skinFacing*0.62+0.28,0.0,1.0);\n" +
          "float skinScatter=pow(1.0-skinFacing,1.55);\n" +
          "float skinThin=pow(1.0-skinFacing,2.4);\n" +
          "float skinCrease=smoothstep(0.18,0.70,1.0-skinFacing);\n" +
          "outgoingLight *= mix(vec3(0.72,0.52,0.46), vec3(1.0), skinWrap);\n" +
          "outgoingLight += diffuseColor.rgb * vec3(0.55,0.16,0.08) * (0.08+0.85*skinScatter);\n" +
          "outgoingLight += vec3(0.42,0.08,0.04) * skinThin * 0.22;\n" +
          "outgoingLight *= 1.0 - 0.08*skinCrease - 0.08*clamp(vKnuckle,0.0,1.0);\n" +
          "#include <opaque_fragment>");
    };
    if (maps && maps.normalMap) m.normalScale = new THREE.Vector2(0.38, 0.38);
    m.customProgramCacheKey = () => maps ? "xbass-studio-skin-542c" : "xbass-natural-skin-533";
    return m;
  }

  function prepareNaturalHand(hand, side) {
    const root = hand.root, b = hand.bones;
    root.position.set(0, 0, 0);
    root.quaternion.identity();
    root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);
    hand.side = side;
    hand.rest = {};
    Object.keys(b).forEach(n => {
      hand.rest[n] = {
        p: rootLocal(root, b[n]),
        q: b[n].getWorldQuaternion(new THREE.Quaternion()),
        local: b[n].quaternion.clone()
      };
    });
    const R = n => hand.rest[n].p.clone();
    const wrist = R("wrist");
    const F = R("middle-finger-phalanx-proximal").sub(wrist).normalize();
    let T = R("index-finger-phalanx-proximal").sub(R("pinky-finger-phalanx-proximal"));
    T.addScaledVector(F, -T.dot(F)).normalize();
    const D = side === "right" ? new V3().crossVectors(F, T).normalize() : new V3().crossVectors(T, F).normalize();
    hand.F = F; hand.T = T; hand.D = D; hand.wrist = wrist;
    hand.localFrame = frameQuat(F, T);

    let mesh = null;
    root.traverse(o => {
      if (!o.isSkinnedMesh) return;
      const count = o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count : 0;
      const best = mesh && mesh.geometry && mesh.geometry.attributes.position ? mesh.geometry.attributes.position.count : 0;
      if (!mesh || count > best) mesh = o;
    });
    hand.mesh = mesh;
    const srcMat = mesh && mesh.material;
    const maps = srcMat && srcMat.map ? {
      map: srcMat.map,
      normalMap: srcMat.normalMap || null,
      roughnessMap: srcMat.roughnessMap || null
    } : null;
    if (maps && maps.map) {
      maps.map.colorSpace = THREE.SRGBColorSpace;
      maps.map.anisotropy = 8;
    }
    hand.realSkin = !!maps;
    hand.skin = skinMaterial(side, maps);
    hand.skin.side = THREE.DoubleSide;
    if (hand.realSkin) {
      ["forearm", "cuff", "wristBlend", "wristPlug"].forEach((k) => {
        if (hand[k]) { hand[k].userData.skip = true; hand[k].visible = false; }
      });
    }
    if (mesh) {
      subdivideHand(mesh);
      mesh.material = hand.skin;
      hand.meshToRoot = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
      const g = mesh.geometry, p = g.attributes.position, no = g.attributes.normal;
      const colors = new Float32Array(p.count * 3);
      const base = new THREE.Color(0xd49b79);
      const blush = new THREE.Color(0xc78368);
      const palm = new THREE.Color(0xd8a080);
      const knuckles = [];
      FINGERS.forEach(f => {
        const c = CHAINS[f];
        knuckles.push({ p: R(c[1]), r: .014, a: .48 });
        knuckles.push({ p: R(c[2]), r: .010, a: .40 });
        knuckles.push({ p: R(c[3]), r: .007, a: .25 });
      });
      knuckles.push({ p: R("thumb-phalanx-distal"), r: .011, a: .3 });
      const meshToRoot = hand.meshToRoot;
      const rootVerts = [];
      const rootNormals = [];
      for (let i = 0; i < p.count; i++) {
        const v = vec(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(meshToRoot);
        const n = vec(no.getX(i), no.getY(i), no.getZ(i)).transformDirection(meshToRoot);
        rootVerts.push(v);
        rootNormals.push(n);
      }
      /* Keep D pointing out of the true dorsal surface of this mesh. */
      (function confirmDorsal() {
        const palmIdx = [];
        rootVerts.forEach((v, i) => {
          const along = v.clone().sub(wrist).dot(F);
          if (along > .012 && along < .062) palmIdx.push(i);
        });
        if (palmIdx.length < 12) return;
        palmIdx.sort((ia, ib) => rootVerts[ib].clone().sub(wrist).dot(D) - rootVerts[ia].clone().sub(wrist).dot(D));
        const top = palmIdx.slice(0, Math.max(8, Math.floor(palmIdx.length * .18)));
        let score = 0;
        top.forEach((i) => { score += rootNormals[i].dot(D); });
        if (score < 0) D.negate();
        /* The resting thumb sits toward the palm. Keep D on the opposite, dorsal side. */
        const thumbRest = R("thumb-phalanx-distal");
        if (thumbRest.clone().sub(wrist).dot(D) > 0) D.negate();
        hand.D = D;
      })();
      if (!hand.realSkin) {
        for (let i = 0; i < p.count; i++) {
          const v = rootVerts[i], n = rootNormals[i];
          let k = 0;
          knuckles.forEach(q => {
            const d = v.distanceToSquared(q.p) / (q.r * q.r);
            k = Math.max(k, q.a * Math.exp(-d * 1.6));
          });
          const dorsal = clamp(n.dot(D) * .5 + .5, 0, 1);
          const col = palm.clone().lerp(base, dorsal).lerp(blush, Math.min(.8, k * (.75 + .65 * dorsal)));
          colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
        }
        g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      }
      const wristAlong = new Float32Array(rootVerts.length);
      const knuckleMask = new Float32Array(rootVerts.length);
      rootVerts.forEach((v,i) => {
        wristAlong[i] = v.clone().sub(wrist).dot(F);
        let k = 0;
        knuckles.forEach(q => {
          const d = v.distanceToSquared(q.p) / (q.r * q.r);
          k = Math.max(k, q.a * Math.exp(-d * 1.35));
        });
        knuckleMask[i] = Math.min(1, k);
      });
      g.setAttribute("wristAlong", new THREE.BufferAttribute(wristAlong, 1));
      g.setAttribute("knuckleMask", new THREE.BufferAttribute(knuckleMask, 1));
      hand.rootVerts = rootVerts;
      hand.rootNormals = rootNormals;
      const thumbMask = new Float32Array(p.count);
      const thumbBones = CHAINS.thumb.map(n => mesh.skeleton.bones.indexOf(b[n]));
      const tsi=g.attributes.skinIndex, tsw=g.attributes.skinWeight;
      if(side==="left") for(let i=0;i<p.count;i++){
        for(let k=0;k<4;k++) if(thumbBones.indexOf(tsi.getComponent(i,k))>=0) thumbMask[i]+=tsw.getComponent(i,k);
      }
      g.setAttribute("thumbMask",new THREE.BufferAttribute(thumbMask,1));

      /* Measure the wrist cross-section in the anatomical frame. */
      let slices = [];
      rootVerts.forEach(v => {
        const d = v.clone().sub(wrist);
        const along = d.dot(F);
        if (Math.abs(along + .002) < .004) slices.push([d.dot(T), d.dot(D)]);
      });
      if (slices.length) {
        const ts = slices.map(s => s[0]), ds = slices.map(s => s[1]);
        const t0 = Math.min(...ts), t1 = Math.max(...ts), d0 = Math.min(...ds), d1 = Math.max(...ds);
        hand.wristSize = { t: (t1 - t0) / 2, d: (d1 - d0) / 2, ct: (t1 + t0) / 2, cd: (d1 + d0) / 2 };
      } else hand.wristSize = { t: .026, d: .017, ct: 0, cd: 0 };

      /* Fit small nails to the actual dorsal surface of each distal phalanx. */
      hand.nailFit = [];
      NAIL_BONES.forEach((name, fi) => {
        const a = R(name), tip = R(name.replace("phalanx-distal", "tip"));
        const dir = tip.clone().sub(a), len = dir.length();
        dir.normalize();
        let nd = D.clone();
        if (fi === 0) {
          nd = D.clone().multiplyScalar(.65).addScaledVector(T, .75);
        }
        nd.addScaledVector(dir, -nd.dot(dir)).normalize();
        const boneIndex = mesh.skeleton.bones.indexOf(b[name]);
        const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
        if (hand.rootNormals) {
          let nScore = 0;
          for (let i = 0; i < rootVerts.length; i++) {
            let weight = 0;
            for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === boneIndex) weight += sw.getComponent(i, k);
            if (weight < .45) continue;
            nScore += hand.rootNormals[i].dot(nd);
          }
          if (nScore < 0) nd.negate();
        }
        const lateral = new V3().crossVectors(dir, nd).normalize();
        const center = a.clone().lerp(tip, .48);
        const samples = [];
        for (let i = 0; i < rootVerts.length; i++) {
          let weight = 0;
          for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === boneIndex) weight += sw.getComponent(i, k);
          if (weight < .45) continue;
          const d = rootVerts[i].clone().sub(center);
          const u = d.dot(dir), l = d.dot(lateral), h = d.dot(nd);
          if (Math.abs(u) < len * .38 && Math.abs(l) < .004 && h > 0) samples.push(h);
        }
        samples.sort((x, y) => x - y);
        const height = samples.length ? samples[Math.floor(samples.length * .75)] : .006;
        const surface = center.clone().addScaledVector(nd, height + .00005);
        const bone = b[name];
        const worldSurface = root.localToWorld(surface.clone());
        const localPos = bone.worldToLocal(worldSurface);
        const boneQ = bone.getWorldQuaternion(new THREE.Quaternion());
        const nailQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lateral, dir, nd));
        hand.nailFit.push({
          bone: bone,
          pos: localPos,
          q: boneQ.invert().multiply(nailQ),
          width: (fi === 0 ? .0052 : fi === 4 ? .0035 : .0045) * (hand.realSkin ? 1.85 : 1),
          length: len * (fi === 0 ? .34 : .36) * (hand.realSkin ? 1.7 : 1),
          nd: nd
        });
      });
    }

    /* A single smooth, elliptical forearm aligned with the wrist. */
    const ws = hand.wristSize;
    const rings = 18, sides = 40;
    const positions = [], cols = [], indices = [];
    const armColor = new THREE.Color(0xd49b79);
    for (let r = 0; r <= rings; r++) {
      const u = r / rings;
      /* Left fretting hand: a short wrist taper only. A long cylinder reads as a stiff tube arm. */
      const reach = hand.side === "left" ? 0.078 : 0.48;
      const along = -.070 + u * reach;
      const grow = Math.min(hand.side === "left" ? .028 : .16, Math.max(0, along));
      const endTaper = hand.side === "left" ? (1 - 0.46 * Math.pow(Math.max(0, (u - 0.42) / 0.58), 1.15)) : 1;
      const bury = along < .03 ? 1.14 : 1.00;
      const rt = (ws.t * bury * (1.00 + .02 * Math.min(1, grow / .03)) + grow * .048) * endTaper;
      const rd = (ws.d * bury * (1.00 + .02 * Math.min(1, grow / .03)) + grow * .032) * endTaper;
      for (let s = 0; s <= sides; s++) {
        const a = s / sides * Math.PI * 2;
        positions.push(ws.ct + Math.cos(a) * rt, along, ws.cd + Math.sin(a) * rd);
        cols.push(armColor.r, armColor.g, armColor.b);
      }
    }
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < sides; s++) {
        const a = r * (sides + 1) + s, b0 = a + sides + 1;
        indices.push(a, b0, a + 1, b0, b0 + 1, a + 1);
      }
    }
    if (hand.side === "left") {
      /* Close the short wrist stub with a rounded end so it does not read as a cut tube. */
      const tipAlong = -.022 + 0.078;
      const tipIndex = positions.length / 3;
      positions.push(ws.ct, tipAlong + 0.012, ws.cd);
      cols.push(armColor.r, armColor.g, armColor.b);
      const last = rings * (sides + 1);
      for (let s = 0; s < sides; s++) indices.push(last + s, tipIndex, last + s + 1);
    }
    const ag = new THREE.BufferGeometry();
    ag.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    ag.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    ag.setIndex(indices);
    ag.setAttribute("thumbMask", new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3), 1));
    ag.setAttribute("wristAlong", new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3).fill(1), 1));
    ag.computeVertexNormals();
    hand.forearm.geometry.dispose();
    hand.forearm.geometry = ag;
    hand.forearm.material = hand.skin;
    hand.forearm.frustumCulled = false;

    /* Dark fabric wristband, following the same elliptical cross-section. */
    const cp = [], ci = [];
    const profile = [[-.012,1.02],[ -.011,1.15],[ -.009,1.18],[.012,1.16],[.015,1.13],[.016,1.02]];
    profile.forEach(([along, mul]) => {
      for (let s = 0; s <= sides; s++) {
        const a = s / sides * Math.PI * 2;
        cp.push(ws.ct + Math.cos(a) * ws.t * mul, along + .004, ws.cd + Math.sin(a) * ws.d * mul);
      }
    });
    for (let r = 0; r < profile.length - 1; r++) for (let s = 0; s < sides; s++) {
      const a = r * (sides + 1) + s, b0 = a + sides + 1;
      ci.push(a, b0, a + 1, b0, b0 + 1, a + 1);
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute("position", new THREE.Float32BufferAttribute(cp, 3));
    cg.setIndex(ci); cg.computeVertexNormals();
    hand.cuff.geometry.dispose();
    hand.cuff.geometry = cg;
    hand.cuff.children.forEach(c => { c.visible = false; });
    hand.cuff.material.side = THREE.DoubleSide;
    hand.cuff.frustumCulled = false;

    hand.nails.forEach((n, i) => {
      if (n.userData.lunula) n.userData.lunula.visible = false;
      n.material = nailMat;
      if (hand.realSkin) {
        n.material = nailMat.clone();
        n.material.color = new THREE.Color(0xf4d2c6);
        n.material.roughness = 0.22;
        n.material.clearcoat = 0.55;
      }
    });
    initCustomization(hand);
  }

  function handDir(hand, f, t, d) {
    return hand.F.clone().multiplyScalar(f || 0)
      .addScaledVector(hand.T, t || 0)
      .addScaledVector(hand.D, d || 0).normalize();
  }

  function setBoneDirection(hand, name, childName, direction, lateral) {
    const b = hand.bones[name], child = hand.bones[childName];
    if (!b || !child) return;
    const rest = hand.rest[name];
    const restDir = hand.rest[childName].p.clone().sub(rest.p).normalize();
    const lat = lateral || hand.T;
    const restFrame = frameQuat(restDir, lat);
    const targetFrame = frameQuat(direction, lat);
    const delta = targetFrame.multiply(restFrame.invert());
    const rootQ = hand.root.getWorldQuaternion(new THREE.Quaternion());
    const desired = rootQ.multiply(delta).multiply(rest.q);
    const parentQ = b.parent.getWorldQuaternion(new THREE.Quaternion());
    b.quaternion.copy(parentQ.invert().multiply(desired));
    b.updateMatrixWorld(true);
  }

  function orientNatural(hand, Fw, Tw) {
    const world = frameQuat(Fw, Tw);
    hand.root.quaternion.copy(world.multiply(hand.localFrame.clone().invert()));
    hand.root.updateMatrixWorld(true);
    /* Camera looks down +Z: keep the anatomical back of the hand toward the viewer. */
    const dorsalW = hand.D.clone().applyQuaternion(hand.root.getWorldQuaternion(new THREE.Quaternion()));
    if (dorsalW.z < .28 && !hand.skipDorsalFlip) {
      hand.root.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Fw.clone().normalize(), Math.PI));
      hand.root.updateMatrixWorld(true);
    }
    if (hand.realSkin && hand.dorsalRoll) {
      hand.root.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Fw.clone().normalize(), hand.dorsalRoll));
      hand.root.updateMatrixWorld(true);
    }
  }

  function ensurePlayingChirality(hand, side) {
    if (!hand || !hand.bones || !hand.bones.wrist) return;
    const wrist = worldOf(hand.bones.wrist);
    const mid = worldOf(hand.bones["middle-finger-tip"] || hand.bones["middle-finger-phalanx-distal"]);
    const thumb = worldOf(hand.bones["thumb-tip"]);
    const pinky = worldOf(hand.bones["pinky-finger-tip"]);
    const fw = mid.clone().sub(wrist);
    fw.z = 0;
    if (fw.lengthSq() < 1e-6) return;
    fw.normalize();
    const across = thumb.clone().sub(pinky);
    across.z = 0;
    /* cross.z > 0 means thumb is to the left of the finger direction in screen space (Y up). */
    const crossZ = fw.x * across.y - fw.y * across.x;
    const thumbOnLeft = crossZ > 0;
    const wrong = side === "right" ? thumbOnLeft : !thumbOnLeft;
    hand.chiralityWrong = false;
    /* Keep the authored left/right meshes unmirrored so the dorsal surface stays toward the camera. */
  }

  function poseNaturalFingers(hand, curls, spreads) {
    FINGERS.forEach((f, i) => {
      const c = CHAINS[f];
      const angles = curls[i];
      let total = 0;
      const spread = spreads ? spreads[i] : 0;
      for (let j = 0; j < 3; j++) {
        total += angles[j];
        const dir = handDir(hand, Math.cos(total), spread, -Math.sin(total));
        setBoneDirection(hand, c[j + 1], c[j + 2], dir, hand.T);
      }
    });
  }

  function poseNaturalThumb(hand, dirs) {
    const c = CHAINS.thumb;
    for (let j = 0; j < 3; j++) {
      const d = dirs[j];
      const dir = handDir(hand, d[0], d[1], d[2]);
      /* Preserve the thumb's natural resting roll as far as possible by using
         successive minimal rotations from its rest direction. */
      const bone = hand.bones[c[j]];
      const restDir = hand.rest[c[j + 1]].p.clone().sub(hand.rest[c[j]].p).normalize();
      let delta;
      if (j === 0) {
        delta = new THREE.Quaternion().setFromUnitVectors(restDir, dir);
      } else {
        const prev = hand._thumbDelta;
        const carried = restDir.clone().applyQuaternion(prev);
        delta = new THREE.Quaternion().setFromUnitVectors(carried, dir).multiply(prev);
      }
      hand._thumbDelta = delta.clone();
      const desired = hand.root.getWorldQuaternion(new THREE.Quaternion()).multiply(delta).multiply(hand.rest[c[j]].q);
      const parentQ = bone.parent.getWorldQuaternion(new THREE.Quaternion());
      bone.quaternion.copy(parentQ.invert().multiply(desired));
      bone.updateMatrixWorld(true);
    }
  }

  function moveBoneTo(hand, boneName, target) {
    hand.root.updateMatrixWorld(true);
    const p = worldOf(hand.bones[boneName]);
    hand.root.position.x += target.x - p.x;
    hand.root.position.y += target.y - p.y;
    if (target.z != null) hand.root.position.z += target.z - p.z;
    hand.root.updateMatrixWorld(true);
  }

  function finishNaturalHand(hand, scale) {
    const root = hand.root;
    root.updateMatrixWorld(true);
    const rq = root.getWorldQuaternion(new THREE.Quaternion());
    const x = hand.T.clone(), y = hand.F.clone().negate();
    const z = new V3().crossVectors(x, y).normalize();
    /* The anatomical dorsal axis may be opposite to x cross y for one hand.
       Build the forearm basis and encode its dorsal coordinate accordingly. */
    const desiredZ = hand.D.clone();
    if (z.dot(desiredZ) < 0) {
      /* Keep a proper rotation; mirror isn't needed because the cross-section
         is symmetric only if its center is corrected below. */
    }
    const localQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    const q = rq.clone().multiply(localQ);
    [hand.forearm, hand.cuff].forEach(m => {
      const wrist = worldOf(hand.bones.wrist);
      m.position.copy(wrist);
      /* Keep the forearm behind the palm so it cannot cover the fretting fingers. */
      if (hand.side === "left") m.position.z = wrist.z - 1.5;
      m.quaternion.copy(q);
      m.scale.setScalar(scale);
      /* The fretting hand ends at the anatomical wrist. A cylinder past that reads as a tube arm. */
      m.visible = hand.side !== "left";
      m.renderOrder = 1;
      m.updateMatrixWorld(true);
    });
    if (hand.mesh) hand.mesh.renderOrder = 6;
    if (!hand.armBasisFixed) {
      if (z.dot(desiredZ) < 0) {
        [hand.forearm, hand.cuff].forEach(m => {
          const p = m.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i));
          p.needsUpdate = true;
          const ix = m.geometry.index;
          for (let i = 0; i < ix.count; i += 3) {
            const a = ix.getX(i + 1), b = ix.getX(i + 2);
            ix.setX(i + 1, b); ix.setX(i + 2, a);
          }
          ix.needsUpdate = true;
          m.geometry.computeVertexNormals();
        });
      }
      hand.armBasisFixed = true;
    }
    hand.wristBlend.visible = false;
    hand.wristPlug.visible = false;
    hand.knuckles.forEach(k => { k.visible = false; });
    hand.nails.forEach((n, i) => {
      const fit = hand.nailFit && hand.nailFit[i];
      if (!fit) { n.visible = false; return; }
      n.position.copy(fit.bone.localToWorld(fit.pos.clone()));
      n.quaternion.copy(fit.bone.getWorldQuaternion(new THREE.Quaternion()).multiply(fit.q));
      n.scale.set(fit.width * scale, fit.length * scale, .00065 * scale);
      const normal = vec(0, 0, 1).applyQuaternion(n.quaternion);
      n.visible = normal.z > -.15;
    });
    root.visible = true;
  }

  function orientWorldBone(hand,name,child,dirW,dorsalW) {
    const rq=hand.root.getWorldQuaternion(new THREE.Quaternion()),inv=rq.clone().invert();
    const bone=hand.bones[name],rest=hand.rest[name];
    const restDir=hand.rest[child].p.clone().sub(rest.p).normalize();
    const restD=hand.D.clone().addScaledVector(restDir,-hand.D.dot(restDir)).normalize();
    const dir=dirW.clone().normalize().applyQuaternion(inv);
    const dorsal=dorsalW.clone().applyQuaternion(inv);
    dorsal.addScaledVector(dir,-dorsal.dot(dir)).normalize();
    const delta=frameQuat(dir,new V3().crossVectors(dorsal,dir)).multiply(
      frameQuat(restDir,new V3().crossVectors(restD,restDir)).invert());
    const desired=rq.multiply(delta).multiply(rest.q);
    bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(desired));
    bone.updateMatrixWorld(true);
  }

  function aimBoneToward(hand, boneName, childName, target) {
    const bone = hand.bones[boneName], child = hand.bones[childName];
    if (!bone || !child) return;
    const from = worldOf(bone);
    const current = worldOf(child).sub(from);
    const desired = target.clone().sub(from);
    if (current.lengthSq() < 1e-8 || desired.lengthSq() < 1e-8) return;
    current.normalize();
    desired.normalize();
    const swing = new THREE.Quaternion().setFromUnitVectors(current, desired);
    const worldQ = bone.getWorldQuaternion(new THREE.Quaternion());
    const parentQ = bone.parent.getWorldQuaternion(new THREE.Quaternion());
    bone.quaternion.copy(parentQ.invert().multiply(swing.multiply(worldQ)));
    bone.updateMatrixWorld(true);
  }

  function curlPickIndex(hand) {
    const tip = hand.bones["index-finger-tip"];
    const thumb = hand.bones["thumb-tip"];
    if (!tip || !thumb) return;
    /* Curl the index back into the pinch so it does not point straight past the strings. */
    const knuckle = worldOf(hand.bones["index-finger-phalanx-proximal"] || tip);
    const target = worldOf(thumb).clone().lerp(knuckle, 0.35);
    target.y += 10;
    target.z += 8;
    for (let i = 0; i < 14; i++) {
      if (worldOf(tip).distanceTo(target) < 6) break;
      aimBoneToward(hand, "index-finger-phalanx-proximal", "index-finger-tip", target);
      aimBoneToward(hand, "index-finger-phalanx-intermediate", "index-finger-tip", target);
      aimBoneToward(hand, "index-finger-phalanx-distal", "index-finger-tip", target);
    }
  }

  function closePickGrip(hand) {
    const thumbTip = hand.bones["thumb-tip"];
    const indexTip = hand.bones["index-finger-tip"];
    const indexPad = hand.bones["index-finger-phalanx-distal"] || indexTip;
    if (!thumbTip || !indexTip) return;
    /* Keep the index curled. Only the thumb closes onto the side of that curl. */
    for (let i = 0; i < 22; i++) {
      const pad = worldOf(indexPad).lerp(worldOf(indexTip), 0.35);
      const tip = worldOf(thumbTip);
      if (tip.distanceTo(pad) < 4.5) break;
      aimBoneToward(hand, "thumb-metacarpal", "thumb-tip", pad);
      aimBoneToward(hand, "thumb-phalanx-proximal", "thumb-tip", pad);
      aimBoneToward(hand, "thumb-phalanx-distal", "thumb-tip", pad);
    }
  }

  function aimFingerTo(hand, finger, target) {
    const c = CHAINS[finger];
    if (!c || !hand.bones[c[4]]) return;
    for (let i = 0; i < 10; i++) {
      const tip = worldOf(hand.bones[c[4]]);
      if (tip.distanceTo(target) < 3.5) break;
      aimBoneToward(hand, c[1], c[4], target);
      aimBoneToward(hand, c[2], c[4], target);
      aimBoneToward(hand, c[3], c[4], target);
    }
  }

  function seatThumbBones(hand, target) {
    if (!hand.bones["thumb-tip"]) return;
    const goal = vec(target.x, target.y, 40);
    for (let i = 0; i < 8; i++) {
      const tip = worldOf(hand.bones["thumb-tip"]);
      if (Math.hypot(tip.x - goal.x, tip.y - goal.y) < 2.5) break;
      aimBoneToward(hand, "thumb-metacarpal", "thumb-tip", goal);
      aimBoneToward(hand, "thumb-phalanx-proximal", "thumb-tip", goal);
      aimBoneToward(hand, "thumb-phalanx-distal", "thumb-tip", goal);
    }
  }

  function curlIdlePluckFingers(hand, fit, dpr, idleFinger) {
    const G = XBassStage33.geo;
    const low = stageToWorld(fit, dpr, 980, G.syT[Math.min(3, G.syT.length - 1)], host.clientWidth, host.clientHeight);
    const names = ["ring", "pinky"];
    if (idleFinger && names.indexOf(idleFinger) < 0) names.unshift(idleFinger);
    names.forEach((finger, n) => {
      const knuckleBone = hand.bones[CHAINS[finger][1]];
      const tipBone = hand.bones[CHAINS[finger][4]];
      if (!knuckleBone || !tipBone) return;
      const knuckle = worldOf(knuckleBone);
      const tip = worldOf(tipBone);
      /* Idle fingers stay curled by the palm and never hang past the lowest string. */
      const tucked = tip.y > knuckle.y - 6 && tip.y > low.y + 8;
      if (finger !== idleFinger && tucked) return;
      if (finger === idleFinger && tip.y > low.y + 10 && tip.distanceTo(knuckle) < 36) return;
      const goal = vec(knuckle.x - 4 - n * 3, Math.max(low.y + 12, knuckle.y - 18), 48);
      aimFingerTo(hand, finger, goal);
    });
  }

  function seatPluckOnString(hand, fit, dpr, string, pluckX, thumb, playing, iMove, mMove, pluckFinger) {
    const G = XBassStage33.geo;
    const s = clamp(string | 0, 0, G.syT.length - 1);
    const contactY = hand.pluckStrY != null ? hand.pluckStrY : G.syT[s];
    const contact = stageToWorld(fit, dpr, pluckX, contactY, host.clientWidth, host.clientHeight);
    const goal = vec(contact.x, contact.y, 42);
    /* Chart walking chooses the finger. Geometry and joint signs stay on the v5.3.3 rest stroke. */
    const work = pluckFinger === "middle" ? "middle" : "index";
    const other = work === "index" ? "middle" : "index";
    /* Rest stroke follows through a little toward the next thicker string, then returns to the struck string. */
    const stroke = playing ? (work === "index" ? iMove : mMove) : 0;
    const followS = s > 0 ? s - 1 : s;
    const follow = stageToWorld(fit, dpr, pluckX, G.syT[followS], host.clientWidth, host.clientHeight);
    const strike = vec(
      goal.x,
      goal.y + (follow.y - goal.y) * (playing ? (1 - stroke) * 0.18 : 0),
      42
    );
    const knuckle = hand.bones[CHAINS[work][1]];
    if (knuckle) {
      const kp = worldOf(knuckle);
      /* Knuckles stay above the struck string so the finger reaches down instead of hooking back up. */
      const want = goal.y + (hand.holdKnuckle ? 2 : (hand.realSkin ? 4 : 26));
      if (kp.y < want) {
        hand.root.position.y += want - kp.y;
        hand.root.updateMatrixWorld(true);
      }
    }
    aimFingerTo(hand, work, strike);
    /* Idle fingers keep the curled rest pose. Aiming them at a neighboring string splayed them sideways. */
    curlIdlePluckFingers(hand, fit, dpr, other);
    const tipBone = hand.bones[CHAINS[work][4]];
    if (tipBone) {
      const tip = worldOf(tipBone);
      hand.root.position.x += (strike.x - tip.x) * 0.55;
      hand.root.position.y += (strike.y - tip.y);
      hand.root.updateMatrixWorld(true);
      aimFingerTo(hand, work, strike);
    }
    seatThumbBones(hand, thumb);
    if (tipBone) aimFingerTo(hand, work, strike);
    curlIdlePluckFingers(hand, fit, dpr, other);
    /* Thumb finishes on the pickup after the working finger is locked to its string. */
    poseNaturalThumb(hand, [[.62,.42,.28],[.74,.28,.22],[.80,.16,.18]]);
    seatThumbBones(hand, thumb);
    if (tipBone) aimFingerTo(hand, work, strike);
    window.__handDbg = window.__handDbg || {};
    const tip = tipBone ? worldOf(tipBone) : null;
    window.__handDbg.pluck = {
      string: s,
      work: work,
      finger: work,
      stringCssY: +contact.cssY.toFixed(1),
      tipCssY: tip ? +(host.clientHeight / 2 - tip.y).toFixed(1) : null,
      tipCssX: tip ? +(tip.x + host.clientWidth / 2).toFixed(1) : null
    };
  }

  function naturalPoseRight(view, o) {
    const hand = right, G = XBassStage33.geo;
    const fit = panelFit(view, "top");
    if (!fit) return;
    const dpr = view.dpr || 1;
    const note0 = o && o.note;
    const string0 = note0 && !note0.rest ? (note0.string | 0) : 0;
    const anchor = pickupAnchor(string0);
    const thumb = stageToWorld(fit, dpr, anchor.x, anchor.y + (window.XBassHead38 && XBassHead38.model() !== "fender" ? 12 : 5), host.clientWidth, host.clientHeight);
    const portrait = !view.detailSplit && !view.landscapeSplit && !!(view.portraitSplit || host.clientHeight > host.clientWidth + 8);
    const pickMode = !!(o && o.pick), slapMode = !!(o && o.slap) && !pickMode;
    let scale = 1040 * thumb.px * (portrait ? .96 : 1.08) * tune.rightScale * (o && o.zoom ? 1.04 : 1);
    if (portrait) scale = Math.min(Math.max(scale, (fit.clip[3] || 320) * 3.05), (fit.clip[3] || 320) * 3.35);
    if(view.landscapeSplit && !slapMode)scale=fit.clip[3]*(hand.realSkin ? 10.4 : 11.7);
    const t = (o && o.t) || 0;
    const playing = !!(o && o.playing && o.note && !o.note.rest);
    const noteId = playing ? ((o.note.t || 0) + ":" + (o.note.string | 0) + ":" + (o.note.fret | 0)) : "";
    if (hand.pluckNote !== noteId) {
      hand.pluckNote = noteId;
      hand.pluckOnset = t;
    }
    const pluckAge = Math.max(0, t - (hand.pluckOnset || 0));
    const stroke = playing ? Math.exp(-pluckAge / 0.075) : 0;
    const workNow = (o && o.pluckFinger) === "middle" ? "middle" : "index";
    const iMove = playing ? (workNow === "index" ? stroke : stroke * 0.25) : .15;
    const mMove = playing ? (workNow === "middle" ? stroke : stroke * 0.25) : .15;

    resetPose("right", hand.bones);
    hand.root.scale.setScalar(scale);
    if (slapMode) {
      naturalPoseSlap(view, o, fit, scale * ((tune.slap && tune.slap.scale) || .80));
      return;
    }
    /* True bass fingerstyle: the hand hangs down from above, perpendicular to the strings. */
    const a = view.landscapeSplit ? (tune.fingerAngle != null ? tune.fingerAngle : .22) : tune.rightAngle;
    const Fw = (view.landscapeSplit && hand.realSkin)
      ? vec(0.04, -1, -0.16).normalize()
      : vec(Math.sin(a), -Math.cos(a), view.landscapeSplit ? -.42 : -.10).normalize();
    let Tw = vec(Math.cos(a), Math.sin(a), 0).normalize();
    Tw.applyAxisAngle(Fw, tune.rightRoll);
    hand.dorsalRoll = 0;
    /* Landscape studio pluck shows the back of the hand, matching a fingerstyle stroke. */
    hand.skipDorsalFlip = !!(hand.realSkin && !view.landscapeSplit);
    orientNatural(hand, Fw, Tw);

    let curls = [
      [.18 + .16 * iMove, .52 + .14 * iMove, .32 + .10 * iMove],
      [.18 + .16 * mMove, .52 + .14 * mMove, .32 + .10 * mMove],
      [.34, .70, .40],
      [.40, .76, .44]
    ];
    if (pickMode) curls = [[1.35, 1.55, 1.15], [.82, 1.12, .70], [.88, 1.16, .74], [.92, 1.20, .78]];
    if (slapMode) curls = [[.25,.55,.30],[.65,.95,.48],[.72,1.0,.50],[.78,1.0,.50]];
    if(view.landscapeSplit && !pickMode){
      /* Rest stroke: working fingers stay long; ring and pinky stay gently curled instead of hanging past the strings. */
      curls= hand.realSkin ? [
        [.08+.06*iMove,.22+.06*iMove,.12+.04*iMove],
        [.08+.06*mMove,.22+.06*mMove,.12+.04*mMove],
        [.28,.52,.30],
        [.34,.58,.34]
      ] : [
        [.04+.08*iMove,.12+.06*iMove,.08+.04*iMove],
        [.04+.08*mMove,.12+.06*mMove,.08+.04*mMove],
        [.50,.82,.46],
        [.56,.88,.50]
      ];
    }
    poseNaturalFingers(hand, curls, pickMode ? [.22, .04, -.02, -.05] : [-.08, .00, -.02, -.05]);
    if (pickMode) {
      poseNaturalThumb(hand, [[.42,.62,-.18],[.28,.70,-.22],[.16,.74,-.26]]);
    } else if (slapMode) {
      poseNaturalThumb(hand, [[.72,.62,-.25],[.88,.40,-.22],[.94,.25,-.18]]);
    } else {
      /* Thumb stays in front of the bass and reaches the pickup, pad down. */
      poseNaturalThumb(hand, tune.rightThumb || [[.62,.42,.28],[.74,.28,.22],[.80,.16,.18]]);
    }
    moveBoneTo(hand, "thumb-phalanx-distal", { x: thumb.x, y: thumb.y, z: 36 });

    const note = o && o.note;
    const string = note && !note.rest ? (note.string | 0) : 0;
    let strY = G.syT[clamp(string, 0, G.syT.length - 1)];
    if (view.landscapeSplit && playing) {
      const prevY = hand.pluckStrY, prevT = hand.pluckStrT;
      const sdt = prevT != null ? t - prevT : 0;
      if (prevY != null && sdt > 0 && sdt < 0.55) {
        const a = 1 - Math.exp(-Math.min(sdt, 0.12) / 0.08);
        strY = prevY + (strY - prevY) * a;
      }
      hand.pluckStrY = strY;
      hand.pluckStrT = t;
    } else {
      hand.pluckStrY = strY;
      hand.pluckStrT = t;
    }
    const maker = window.XBassHead38 ? XBassHead38.model() : "fender";
    const pluckX = maker === "fender" ? 980 : maker === "musicman" ? anchor.x + 86 : anchor.x - 62;
    const pluck = stageToWorld(fit, dpr, pluckX, strY, host.clientWidth, host.clientHeight);
    let pickStroke = 0;
    if (pickMode) {
      const tTip = hand.bones["thumb-tip"], iTip = hand.bones["index-finger-tip"];
      if (tTip && iTip) {
        closePickGrip(hand);
        const indexPadBone = hand.bones["index-finger-phalanx-distal"] || iTip;
        const pinch = worldOf(tTip).lerp(worldOf(indexPadBone).lerp(worldOf(iTip), 0.42), 0.50);
        window.__handDbg = window.__handDbg || {};
        window.__handDbg.pickGap = +worldOf(tTip).distanceTo(worldOf(indexPadBone)).toFixed(1);
        pickStroke = playing ? (Math.sin(t * 14) > 0 ? 0.16 : -0.14) : 0;
        const strokeY = playing ? (Math.sin(t * 14) > 0 ? 7 : -6) : 0;
        hand.root.position.x += (pluck.x - 18) - pinch.x;
        hand.root.position.y += (pluck.y + 34) - pinch.y + strokeY;
        hand.root.updateMatrixWorld(true);
        closePickGrip(hand);
        curlPickIndex(hand);
        closePickGrip(hand);
      }
    } else if (!slapMode) {
      if (view.landscapeSplit && hand.realSkin) {
        const knuckle = hand.bones["index-finger-phalanx-proximal"];
        const pluck = stageToWorld(fit, dpr, pluckX, strY, host.clientWidth, host.clientHeight);
        if (knuckle) {
          const kp = worldOf(knuckle);
          hand.root.position.x += pluck.x - kp.x;
          hand.root.position.y += (pluck.y + 18) - kp.y;
          hand.root.updateMatrixWorld(true);
          /* Studio forearm leaves through the top edge. Do not pull the wrist back into the strip. */
        }
      }
      seatPluckOnString(hand, fit, dpr, string, pluckX, thumb, playing, iMove, mMove, o && o.pluckFinger);
    }
    hand.pickStroke = pickStroke;

    if(view.landscapeSplit){
      const clip=fit.clip;
      let maxY=-Infinity;
      Object.values(CHAINS).flat().concat(["wrist"]).forEach(n=>{
        const q=worldOf(hand.bones[n]),cy=host.clientHeight/2-q.y;
        maxY=Math.max(maxY,cy);
      });
      const margin=scale*.012+3;
      /* Life-size plucking hand may crop at the top edge, but the thumb stays inside the strip. */
      if(maxY+margin>clip[1]+clip[3])hand.root.position.y+=maxY+margin-(clip[1]+clip[3]);
      hand.root.updateMatrixWorld(true);
      const thumbCss = host.clientHeight/2 - worldOf(hand.bones["thumb-tip"]).y;
      const knuckle = hand.bones["index-finger-phalanx-proximal"] || hand.bones["index-finger-tip"];
      const knuckleCss = knuckle ? host.clientHeight/2 - worldOf(knuckle).y : thumbCss;
      /* Keep the palm and thumb in the strip. Cropping only the wrist at the top edge is enough. */
      const floor = clip[1] + (hand.realSkin ? 2 : 8);
      if (!hand.realSkin && (thumbCss < floor || knuckleCss < clip[1] + 4)) {
        hand.root.position.y -= Math.max(floor - thumbCss, (clip[1] + 4) - knuckleCss);
        hand.root.updateMatrixWorld(true);
      }
    }

    /* Keep every fingertip in front of the strings. Pick-grip curls otherwise sink into the body. */
    liftAboveStrings(hand);
    if (pickMode) {
      closePickGrip(hand);
      const tTip = hand.bones["thumb-tip"];
      const iPad = hand.bones["index-finger-phalanx-distal"] || hand.bones["index-finger-tip"];
      if (tTip && iPad) {
        const pad = worldOf(iPad);
        /* Thumb pad stays on the thumb side of the index so the pick has a visible pinch. */
        const seat = pad.clone().add(vec(thumb.x >= pad.x ? 8 : -8, 3, 5));
        for (let i = 0; i < 10; i++) {
          if (worldOf(tTip).distanceTo(seat) < 5) break;
          aimBoneToward(hand, "thumb-phalanx-proximal", "thumb-tip", seat);
          aimBoneToward(hand, "thumb-phalanx-distal", "thumb-tip", seat);
        }
      }
    }
    liftAboveStrings(hand);
    if (!pickMode && !slapMode && hand.bones["thumb-tip"]) {
      /* Fingerstyle anchor: aim the thumb bones only, so the plucking finger stays on its string. */
      poseNaturalThumb(hand, tune.rightThumb || [[.62,.42,.28],[.74,.28,.22],[.80,.16,.18]]);
      seatThumbBones(hand, thumb);
      const noteNow = o && o.note;
      const stringNow = noteNow && !noteNow.rest ? (noteNow.string | 0) : 0;
      const makerNow = window.XBassHead38 ? XBassHead38.model() : "fender";
      const pluckNow = makerNow === "fender" ? 980 : makerNow === "musicman" ? anchor.x + 86 : anchor.x - 62;
      seatPluckOnString(hand, fit, dpr, stringNow, pluckNow, thumb, playing, iMove, mMove, o && o.pluckFinger);
      /* Do not pull a landscape studio wrist back into frame. The forearm should leave through the top edge. */
      if (view.landscapeSplit) {
        const tipCss = host.clientHeight / 2 - worldOf(hand.bones["thumb-tip"]).y;
        const topLimit = fit.clip[1] + (hand.realSkin ? 1 : 10);
        if (!hand.realSkin && tipCss < topLimit) {
          hand.root.position.y -= (topLimit - tipCss);
          hand.root.updateMatrixWorld(true);
          seatPluckOnString(hand, fit, dpr, stringNow, pluckNow, thumb, playing, iMove, mMove, o && o.pluckFinger);
        }
      }
    }

    finishNaturalHand(hand, scale);
    if (pickMode) {
      curlPickIndex(hand);
      closePickGrip(hand);
    }
    if (hand.wristBlend) hand.wristBlend.visible = false;
    placePick(scale, pickMode, hand.pickStroke || 0);
    if (pickMode && hand.bones["thumb-tip"] && hand.bones["index-finger-phalanx-distal"]) {
      window.__handDbg = window.__handDbg || {};
      window.__handDbg.pickGap = +worldOf(hand.bones["thumb-tip"]).distanceTo(worldOf(hand.bones["index-finger-phalanx-distal"])).toFixed(1);
      window.__handDbg.pickPos = pickMesh ? { x: +pickMesh.position.x.toFixed(1), y: +pickMesh.position.y.toFixed(1), z: +pickMesh.position.z.toFixed(1), vis: pickMesh.visible, s: +pickMesh.scale.y.toFixed(1) } : null;
    }
    window.__handDbg = window.__handDbg || {};
    const tipBone = hand.bones["thumb-tip"] ? worldOf(hand.bones["thumb-tip"]) : null;
    window.__handDbg.right = {
      scale: scale, anchor: anchor, thumb: thumb, portrait: portrait,
      tip: tipBone ? { cssX: +(tipBone.x + host.clientWidth / 2).toFixed(1), cssY: +(host.clientHeight / 2 - tipBone.y).toFixed(1), z: +tipBone.z.toFixed(1) } : null
    };
  }

  function fretGrip(o, pressing, fret) {
    const shape=(o && o.shape) || {};
    if(!pressing) return {wide:false,span:0};
    const t=(o && o.t)||0;
    let lo=fret,hi=fret;
    const notes=(o && o.notes)||[];
    const nearby=notes.filter(n=>n && !n.rest && (n.fret|0)>0 && n.t>=t-.20 && n.t<=t+.45);
    nearby.forEach(n=>{
      const f=n.fret|0;
      if(Math.abs(f-fret)<=3){lo=Math.min(lo,f);hi=Math.max(hi,f);}
    });
    const span=hi-lo;
    const wide=span>=3 || shape.system==="octave";
    return {wide:wide,span:span};
  }

  function fingerChainLocal(hand, f, spread, base, bend) {
    const c=CHAINS[f];
    const pts=[hand.rest[c[1]].p.clone()];
    const dirs=[];
    const angles=[base,base+bend*.62,base+bend];
    for(let j=0;j<3;j++){
      const q=angles[j];
      const dir=hand.F.clone().multiplyScalar(Math.cos(q)*Math.cos(spread))
        .addScaledVector(hand.T,Math.sin(spread))
        .addScaledVector(hand.D,-Math.sin(q)*Math.cos(spread)).normalize();
      dirs.push(dir);
      const len=hand.rest[c[j+2]].p.distanceTo(hand.rest[c[j+1]].p);
      pts.push(pts[j].clone().addScaledVector(dir,len));
    }
    return {pts:pts,dirs:dirs};
  }

  function solveFretFinger(hand, f, target, initial, wide) {
    const c=CHAINS[f];
    const base=hand.rest[c[1]].p;
    const lens=[0,1,2].map(j=>hand.rest[c[j+2]].p.distanceTo(hand.rest[c[j+1]].p));
    const rq=hand.root.getWorldQuaternion(new THREE.Quaternion());
    const scale=Math.abs(hand.root.scale.x);
    const axes=[hand.F,hand.T,hand.D].map(v=>v.clone().applyQuaternion(rq).multiplyScalar(scale));
    const origin=hand.root.localToWorld(base.clone());

    function points(v){
      const cs=Math.cos(v[0]),sn=Math.sin(v[0]);
      const pts=[origin.clone()];
      for(let j=0;j<3;j++){
        const q=j===0?v[1]:j===1?v[1]+v[2]*.62:v[1]+v[2];
        const p=pts[j].clone()
          .addScaledVector(axes[0],Math.cos(q)*cs*lens[j])
          .addScaledVector(axes[1],sn*lens[j])
          .addScaledVector(axes[2],-Math.sin(q)*cs*lens[j]);
        pts.push(p);
      }
      return pts;
    }
    const pref=initial.slice();
    const unit=scale*.01;
    function cost(v){
      const p=points(v),tip=p[3];
      let e=(tip.x-target.x)**2+(tip.y-target.y)**2+(.015)*(tip.z-target.z)**2;
      for(let j=1;j<3;j++){
        if(p[j].z<30)e+=(30-p[j].z)**2*.8;
        // Keep the arch between knuckle and tip; never hook the fingertip back toward the wrist.
        if (!hand.fromAbove) {
          const excess=p[j].y-(target.y+scale*.018);
          if(excess>0)e+=excess*excess*1.8;
        }
        /* The tip settles onto the string after the arch, so it may sit slightly below the last joint. */
        if(j===2 && p[3].y > p[2].y + scale*.01) e+=(p[3].y-p[2].y)**2*1.1;
        /* Palm-up fretting lifts the joints toward the camera. A dorsal hand arches the other way. */
        if (!hand.realSkin) {
          const wantZ = target.z + scale * (j === 1 ? 0.018 : 0.012);
          if (p[j].z < wantZ) e += (wantZ - p[j].z) ** 2 * 1.15;
        }
        if (hand.fromAbove) {
          const deficit = (target.y - scale * 0.010) - p[j].y;
          if (deficit > 0) e += deficit * deficit * 1.6;
        }
      }
      if(tip.z<22)e+=(22-tip.z)**2*.8;
      if(hand.multiFret){
        const total=v[1]+v[2];
        const over=Math.max(0,total-1.75);
        e+=unit*unit*over*over*.35;
      }
      e+=unit*unit*(.04*(v[0]-pref[0])**2+.025*(v[1]-pref[1])**2+.025*(v[2]-pref[2])**2);
      return e;
    }
    const lim=wide?.70:.48;
    function descend(start){
      let x=start.slice(),best=cost(x);
      for(const step of [.30,.15,.075,.035,.017,.008]){
        for(let iter=0;iter<5;iter++){
          let improved=false;
          for(let k=0;k<3;k++){
            let chosen=null;
            for(const sign of [-1,1]){
              const v=x.slice();v[k]+=step*sign;
              if(k===0)v[k]=clamp(v[k],-lim,lim);
              if(k===1)v[k]=clamp(v[k], hand.fromAbove ? .06 : (hand.compactFret ? .42 : .05), hand.fromAbove ? .78 : (hand.compactFret ? 1.15 : 1.40));
              if(k===2)v[k]=clamp(v[k], hand.fromAbove ? .22 : (hand.compactFret ? 1.05 : .48), hand.fromAbove ? 1.08 : 2.05);
              const e=cost(v);
              if(e<best){best=e;chosen=v;}
            }
            if(chosen){x=chosen;improved=true;}
          }
          if(!improved)break;
        }
      }
      return {x:x,best:best};
    }
    let result=descend(initial);
    if(result.best>4){
      const starts = hand.fromAbove ? [
        [initial[0],.22,.70],
        [initial[0],.36,.88],
        [initial[0],.18,1.02],
        [initial[0],.48,.64],
        [initial[0],.30,.96]
      ] : [
        [initial[0],.65,1.65],
        [initial[0],1.05,1.25],
        [initial[0],-.25,2.25],
        [initial[0],.40,2.40],
        [initial[0],1.30,.65]
      ];
      for(const start of starts){
        const candidate=descend(start);
        if(candidate.best<result.best)result=candidate;
        if(result.best<2)break;
      }
    }
    const x=result.x;
    const ch=fingerChainLocal(hand,f,x[0],x[1],x[2]);
    const lateral=hand.T.clone().multiplyScalar(Math.cos(x[0])).addScaledVector(hand.F,-Math.sin(x[0]));
    for(let j=0;j<3;j++)setBoneDirection(hand,c[j+1],c[j+2],ch.dirs[j],lateral);
    return x;
  }

  function smoothMultiFinger(hand, f, target) {
    const c=CHAINS[f];
    const origin=worldOf(hand.bones[c[1]]);
    const scale=Math.abs(hand.root.scale.x);
    const lens=[0,1,2].map(j=>hand.rest[c[j+2]].p.distanceTo(hand.rest[c[j+1]].p)*scale);
    const dx=target.x-origin.x,dy=target.y-origin.y;
    const flat=Math.max(.001,Math.hypot(dx,dy));
    const ux=dx/flat,uy=dy/flat;
    const endZ=32;
    const dz=endZ-origin.z;

    // Raise the proximal phalanx toward the viewer and keep the nail bed
    // facing upward as the fingertip descends onto the string.
    function angles(v){return [v[0],v[0]-v[1],v[0]-v[1]-v[2]];}
    function cost(v){
      const ang=angles(v);
      let u=0,z=0;
      for(let j=0;j<3;j++){u+=lens[j]*Math.cos(ang[j]);z+=lens[j]*Math.sin(ang[j]);}
      let e=3*(u-flat)**2+.12*(z-dz)**2;
      const end=ang[2];
      if(end<-.85)e+=scale*scale*.0008*(end+.85)**2;
      e+=scale*scale*.000002*((v[1]-.55)**2+(v[2]-.25)**2);
      return e;
    }
    let bestV=null,bestE=Infinity;
    for(const start of [[.65,.65,.25],[1.10,.85,.25],[.25,.45,.20],[1.35,1.10,.30]]){
      let v=start.slice(),e=cost(v);
      for(const step of [.24,.12,.06,.03,.015,.007]){
        for(let it=0;it<12;it++){
          let changed=false;
          for(let k=0;k<3;k++)for(const sign of [-1,1]){
            const n=v.slice();n[k]+=step*sign;
            n[0]=clamp(n[0],-.15,1.50);
            n[1]=clamp(n[1],.10,1.65);
            n[2]=clamp(n[2],.05,.85);
            const ne=cost(n);
            if(ne<e){v=n;e=ne;changed=true;}
          }
          if(!changed)break;
        }
      }
      if(e<bestE){bestE=e;bestV=v;}
    }
    const q={angles:angles(bestV)},rotation=0;
    const inv=hand.root.getWorldQuaternion(new THREE.Quaternion()).invert();
    const lateral=vec(uy,-ux,0).applyQuaternion(inv);
    for(let j=0;j<3;j++){
      const angle=q.angles[j]+rotation;
      const dir=vec(ux*Math.cos(angle),uy*Math.cos(angle),Math.sin(angle)).applyQuaternion(inv);
      setBoneDirection(hand,c[j+1],c[j+2],dir,lateral);
    }
  }

  function worldToHandDir(hand, x, y, z) {
    const q=hand.root.getWorldQuaternion(new THREE.Quaternion()).invert();
    const v=vec(x,y,z).normalize().applyQuaternion(q);
    return [v.dot(hand.F),v.dot(hand.T),v.dot(hand.D)];
  }

  function liftHandForThumbReach(hand, topY, botY) {
    if (!hand || !hand.bones || !hand.bones.wrist || !hand.bones["thumb-metacarpal"] || !hand.bones["thumb-tip"]) return;
    const base = worldOf(hand.bones["thumb-metacarpal"]);
    const tip = worldOf(hand.bones["thumb-tip"]);
    const wrist = worldOf(hand.bones.wrist);
    const reach = Math.max(36, base.distanceTo(tip));
    const needY = topY + 10;
    const canReach = base.y + reach * 0.92;
    if (canReach >= needY) return;
    /* Raise only until the wrist still sits below the neck. The palm must stay under the fretboard. */
    const room = (botY - 10) - wrist.y;
    const dy = Math.min(needY - canReach, Math.max(0, room));
    if (dy < 1) return;
    hand.root.position.y += dy;
    hand.root.updateMatrixWorld(true);
  }

  function lengthenFrettingThumb(hand, factor) {
    if (!hand || !hand.bones) return;
    CHAINS.thumb.forEach((name, i) => {
      if (i === 0) return;
      const bone = hand.bones[name];
      if (!bone) return;
      if (!bone.userData.restPos) bone.userData.restPos = bone.position.clone();
      bone.position.copy(bone.userData.restPos).multiplyScalar(factor);
    });
    hand.root.updateMatrixWorld(true);
  }

  function seatFrettingThumb(hand, top, bot, nut, scale, pressing, targets, wide) {
    if (!hand || !hand.bones || !hand.bones["thumb-tip"]) return;
    /* Keep the knuckles under the neck. A longer thumb reaches behind the board and peeks over the top. */
    lengthenFrettingThumb(hand, hand.realSkin ? (hand.fromAbove ? 1.62 : 1.05) : 1.74);
    const knuckle = worldOf(hand.bones["middle-finger-phalanx-proximal"]);
    const room = (bot.y - Math.max(10, scale * 0.008)) - knuckle.y;
    const lift = hand.fromAbove ? 0 : clamp(room, 0, Math.max(8, scale * 0.012));
    if (lift > 0.6) {
      hand.root.position.y += lift;
      hand.root.updateMatrixWorld(true);
    }
    if (targets) {
      FINGERS.forEach((f, i) => {
        const initial = wide
          ? [[.38, .05, 1.45], [.10, .05, 1.50], [-.18, .08, 1.50], [-.45, .10, 1.40]][i]
          : [[.08, .55, 1.62], [.00, .58, 1.66], [-.05, .60, 1.64], [-.09, .18, 1.20]][i];
        solveFretFinger(hand, f, targets[i], hand.fromAbove ? fretInitial(hand, i, wide) : initial, wide);
      });
    }
    cradleFrettingThumb(hand, top, bot, nut, scale, !wide);
  }

  function fretInitial(hand, i, wide) {
    if (wide) return [[.38, .05, 1.45], [.10, .05, 1.50], [-.18, .08, 1.50], [-.45, .10, 1.40]][i];
    if (hand && hand.fromAbove) return [[.04, .26, .70], [.02, .28, .74], [-.02, .28, .72], [-.04, .24, .68]][i];
    return [[.08, .55, 1.62], [.00, .58, 1.66], [-.05, .60, 1.64], [-.09, .18, 1.20]][i];
  }

  function thumbPadWorld(hand) {
    const mesh = hand && hand.mesh;
    if (!mesh || !mesh.geometry || !mesh.skeleton) return null;
    const g = mesh.geometry;
    const pos = g.attributes.position;
    const si = g.attributes.skinIndex;
    const sw = g.attributes.skinWeight;
    if (!pos || !si || !sw) return null;
    const thumbIdx = [];
    mesh.skeleton.bones.forEach((bone, i) => {
      if (bone && bone.name && bone.name.indexOf("thumb") === 0) thumbIdx.push(i);
    });
    if (!thumbIdx.length) return null;
    mesh.skeleton.update();
    mesh.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    let best = null;
    for (let i = 0; i < pos.count; i += 3) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (thumbIdx.indexOf(si.getComponent(i, k)) >= 0) w += sw.getComponent(i, k);
      if (w < 0.55) continue;
      if (typeof mesh.getVertexPosition === "function") mesh.getVertexPosition(i, v);
      else v.fromBufferAttribute(pos, i);
      v.applyMatrix4(mesh.matrixWorld);
      if (!best || v.y > best.y) best = v.clone();
    }
    return best;
  }

  function cradleFrettingThumb(hand, top, bot, nut, scale, showPeek) {
    if (!hand || !hand.bones || !hand.bones["thumb-tip"]) return;
    const wrist = worldOf(hand.bones.wrist);
    const indexTip = hand.bones["index-finger-tip"] ? worldOf(hand.bones["index-finger-tip"]) : wrist;
    const indexKnuckle = hand.bones["index-finger-phalanx-proximal"] ? worldOf(hand.bones["index-finger-phalanx-proximal"]) : indexTip;
    const peekX = hand.fromAbove
      ? clamp(indexKnuckle.x + 4, -host.clientWidth / 2 + 28, Math.min(nut.x - 10, host.clientWidth / 2 - 32))
      : clamp(indexTip.x + scale * 0.006, -host.clientWidth / 2 + 28, Math.min(nut.x - 10, host.clientWidth / 2 - 32));
    const palmZ = worldOf(hand.bones.wrist).z;
    /* Comfortable grips let the tip peek over the top edge. Stretches tuck it behind the neck. */
    const peek = hand.fromAbove
      ? vec(peekX, (top.y + bot.y) * 0.5, Math.min(8, palmZ - 24))
      : showPeek
      ? vec(peekX, top.y + Math.max(hand.realSkin ? 6 : 10, scale * 0.010), Math.max(46, palmZ + 14))
      : vec(peekX, top.y - Math.max(10, scale * 0.008), Math.max(28, palmZ + 4));
    for (let i = 0; i < (hand.fromAbove ? 36 : 20); i++) {
      const tip = worldOf(hand.bones["thumb-tip"]);
      const settled = hand.fromAbove ? tip.distanceTo(peek) < 6 : (showPeek ? tip.y > top.y + (hand.realSkin ? 6 : 14) : tip.y < top.y - 4);
      if (settled && tip.distanceTo(peek) < (hand.fromAbove ? 6 : 12)) break;
      aimBoneToward(hand, "thumb-metacarpal", "thumb-tip", peek);
      aimBoneToward(hand, "thumb-phalanx-proximal", "thumb-tip", peek);
      aimBoneToward(hand, "thumb-phalanx-distal", "thumb-tip", peek);
    }
    if (showPeek && !hand.fromAbove) {
      const lift = vec(worldOf(hand.bones["thumb-tip"]).x, top.y + Math.max(hand.realSkin ? 8 : 14, scale * 0.012), Math.max(48, palmZ + 16));
      for (let i = 0; i < 16; i++) {
        if (worldOf(hand.bones["thumb-tip"]).y > top.y + 10) break;
        aimBoneToward(hand, "thumb-metacarpal", "thumb-tip", lift);
        aimBoneToward(hand, "thumb-phalanx-proximal", "thumb-tip", lift);
        aimBoneToward(hand, "thumb-phalanx-distal", "thumb-tip", lift);
      }
    }
    const tip = worldOf(hand.bones["thumb-tip"]);
    const boneCss = (name) => {
      const p = worldOf(hand.bones[name]);
      return [+(p.x + host.clientWidth / 2).toFixed(1), +(host.clientHeight / 2 - p.y).toFixed(1), +p.z.toFixed(1)];
    };
    hand.thumbPeek = {
      cssX: +(tip.x + host.clientWidth / 2).toFixed(1),
      cssY: +(host.clientHeight / 2 - tip.y).toFixed(1),
      over: tip.y > top.y + 4,
      chain: ["thumb-metacarpal","thumb-phalanx-proximal","thumb-phalanx-distal","thumb-tip"].map(boneCss)
    };
  }

  function keepFrettingHandOnScreen(hand, pressing, targets, wide) {
    if (!hand || !hand.bones || !host) return;
    const margin = 14;
    const pad = Math.max(26, Math.abs(hand.root.scale.x) * 0.020);
    let minX = Infinity, maxX = -Infinity;
    ["wrist", "thumb-tip", "thumb-phalanx-distal", "thumb-phalanx-proximal"].concat(FINGERS.flatMap((f) => CHAINS[f].slice(1))).forEach((name) => {
      const bone = hand.bones[name];
      if (!bone) return;
      const x = worldOf(bone).x + host.clientWidth / 2;
      minX = Math.min(minX, x - pad);
      maxX = Math.max(maxX, x + pad);
    });
    let dx = 0;
    if (maxX > host.clientWidth - margin) dx = (host.clientWidth - margin) - maxX;
    if (minX + dx < margin) dx += margin - (minX + dx);
    if (!dx) return;
    hand.root.position.x += dx;
    hand.root.updateMatrixWorld(true);
    /* Move the fret targets with the hand so the next solve does not drag the fingers back off screen. */
    targets.forEach((q) => { q.x += dx; });
    if (!targets) return;
    FINGERS.forEach((f, i) => {
      const initial = wide
        ? [[.38, .05, 1.45], [.10, .05, 1.50], [-.18, .08, 1.50], [-.45, .10, 1.40]][i]
        : [[.08, .55, 1.62], [.00, .58, 1.66], [-.05, .60, 1.64], [-.09, .18, 1.20]][i];
      solveFretFinger(hand, f, targets[i], fretInitial(hand, i, wide), wide);
    });
  }

  function fingerReach(hand, f) {
    const c = CHAINS[f];
    const scale = Math.abs(hand.root.scale.x);
    let reach = 0;
    for (let j = 0; j < 3; j++) reach += hand.rest[c[j + 2]].p.distanceTo(hand.rest[c[j + 1]].p) * scale;
    return Math.max(24, reach * 0.94);
  }

  function setWorldBoneDir(hand, name, childName, worldDir) {
    const local = worldDir.clone().normalize().applyQuaternion(hand.root.getWorldQuaternion(new THREE.Quaternion()).invert());
    setBoneDirection(hand, name, childName, local, hand.T);
  }

  function fretTipWorld(hand, finger) {
    const mesh = hand.mesh;
    const bone = hand.bones[CHAINS[finger][3]];
    const tipBone = hand.bones[CHAINS[finger][4]];
    if (!mesh || !bone || !tipBone || !mesh.skeleton) return null;
    const boneIndex = mesh.skeleton.bones.indexOf(bone);
    if (boneIndex < 0) return null;
    const g = mesh.geometry;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    if (!si || !sw || typeof mesh.getVertexPosition !== "function") return null;
    mesh.skeleton.update();
    mesh.updateMatrixWorld(true);
    const tip = worldOf(tipBone);
    const v = new THREE.Vector3();
    let best = null, bestD = Infinity;
    for (let i = 0; i < g.attributes.position.count; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === boneIndex) w += sw.getComponent(i, k);
      if (w < 0.42) continue;
      mesh.getVertexPosition(i, v);
      v.applyMatrix4(mesh.matrixWorld);
      const d = v.distanceToSquared(tip);
      if (d < bestD) { bestD = d; best = v.clone(); }
    }
    return best;
  }

  function skinnedTipSpan(hand, finger) {
    const mesh = hand.mesh;
    const bone = hand.bones[CHAINS[finger][3]];
    if (!mesh || !bone || !mesh.skeleton) return null;
    const boneIndex = mesh.skeleton.bones.indexOf(bone);
    if (boneIndex < 0) return null;
    const g = mesh.geometry;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    if (!si || !sw || typeof mesh.getVertexPosition !== "function") return null;
    mesh.skeleton.update();
    mesh.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    let minX = Infinity, maxX = -Infinity, n = 0;
    for (let i = 0; i < g.attributes.position.count; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === boneIndex) w += sw.getComponent(i, k);
      if (w < 0.35) continue;
      mesh.getVertexPosition(i, v);
      v.applyMatrix4(mesh.matrixWorld);
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      n++;
    }
    return n ? { minX: minX, maxX: maxX } : null;
  }

  function fingerFolded(hand, finger) {
    const chain = CHAINS[finger];
    const knuckle = worldOf(hand.bones[chain[1]]);
    const mid = worldOf(hand.bones[chain[2]]);
    const distal = worldOf(hand.bones[chain[3]]);
    const tip = worldOf(hand.bones[chain[4]]);
    /* A joint that climbs back toward the knuckle is a hook. */
    return mid.y > knuckle.y - 1.2 || distal.y > mid.y + 1.2 || tip.y > distal.y + 1.2;
  }

  function poseFlatFrets(hand, targets) {
    if (!hand || !hand.fromAbove || !targets) return;
    FINGERS.forEach((f, i) => {
      const target = targets[i];
      const chain = CHAINS[f];
      const knuckleBone = hand.bones[chain[1]];
      if (!target || !knuckleBone) return;
      const knuckle = worldOf(knuckleBone);
      const reach = target.clone().sub(knuckle);
      if (reach.lengthSq() < 1e-4) return;
      const straight = reach.clone().normalize();
      if (f === "pinky") {
        setWorldBoneDir(hand, chain[1], chain[2], straight);
        setWorldBoneDir(hand, chain[2], chain[3], straight);
        setWorldBoneDir(hand, chain[3], chain[4], straight);
      } else {
        straight.y = Math.min(straight.y, -0.34);
        straight.normalize();
        setWorldBoneDir(hand, chain[1], chain[2], straight);
        setWorldBoneDir(hand, chain[2], chain[3], straight);
        setWorldBoneDir(hand, chain[3], chain[4], straight);
      }
      hand.root.updateMatrixWorld(true);

      /* If the pad ran past the string, lift the last two joints together so the tip stays lowest. */
      for (let n = 0; n < 20; n++) {
        const pad = fretTipWorld(hand, f);
        if (!pad || pad.y >= target.y - 1.1) break;
        const saved = [chain[2], chain[3]].map((name) => hand.bones[name].quaternion.clone());
        const lift = pad.clone();
        lift.x += (target.x - pad.x) * 0.35;
        lift.y = Math.min(target.y, pad.y + 2.4);
        aimBoneToward(hand, chain[2], chain[4], lift);
        hand.root.updateMatrixWorld(true);
        const distal = worldOf(hand.bones[chain[3]]);
        const tip = worldOf(hand.bones[chain[4]]);
        if (tip.y > distal.y - 1.5) {
          aimBoneToward(hand, chain[3], chain[4], lift);
          hand.root.updateMatrixWorld(true);
        }
        if (fingerFolded(hand, f)) {
          hand.bones[chain[2]].quaternion.copy(saved[0]);
          hand.bones[chain[3]].quaternion.copy(saved[1]);
          hand.root.updateMatrixWorld(true);
          break;
        }
      }
      if (f === "pinky") {
        for (let n = 0; n < 8; n++) {
          const pad = fretTipWorld(hand, f);
          if (!pad || Math.hypot(target.x - pad.x, target.y - pad.y) < 2.2) break;
          aimBoneToward(hand, chain[1], chain[4], target);
          aimBoneToward(hand, chain[2], chain[4], target);
          aimBoneToward(hand, chain[3], chain[4], target);
          hand.root.updateMatrixWorld(true);
          if (fingerFolded(hand, f)) break;
        }
      }
    });
  }

  function shortenPressPad(hand, finger, target) {
    const chain = CHAINS[finger];
    if (!target || !hand.bones[chain[1]]) return;
    for (let n = 0; n < 28; n++) {
      const pad = fretTipWorld(hand, finger);
      if (!pad || pad.y >= target.y - 1.2) break;
      const saved = [chain[1], chain[2], chain[3]].map((name) => hand.bones[name].quaternion.clone());
      const tip = worldOf(hand.bones[chain[4]]);
      const lifted = tip.clone();
      lifted.y = Math.min(target.y - 1, tip.y + 4.2);
      lifted.x += (target.x - pad.x) * 0.35;
      /* Swing the whole finger up from the knuckle. Curling the tip back is what made the hooks. */
      aimBoneToward(hand, chain[1], chain[4], lifted);
      hand.root.updateMatrixWorld(true);
      const knuckle = worldOf(hand.bones[chain[1]]);
      const mid = worldOf(hand.bones[chain[2]]);
      const dist = worldOf(hand.bones[chain[3]]);
      const tipNow = worldOf(hand.bones[chain[4]]);
      if (mid.y > knuckle.y - 1 || dist.y > mid.y + 0.6 || tipNow.y > dist.y + 0.4) {
        [chain[1], chain[2], chain[3]].forEach((name, k) => hand.bones[name].quaternion.copy(saved[k]));
        hand.root.updateMatrixWorld(true);
        break;
      }
    }
  }

  function flattenPressTips(hand) {
    FINGERS.forEach((f) => {
      const bone = hand.bones[CHAINS[f][3]];
      const tipBone = hand.bones[CHAINS[f][4]];
      if (!bone || !tipBone) return;
      bone.scale.set(1, 1, 1);
      bone.updateMatrixWorld(true);
      const along = worldOf(tipBone).sub(worldOf(bone));
      if (along.lengthSq() < 1e-6) return;
      along.normalize();
      const e = bone.matrixWorld.elements;
      const axes = [0, 1, 2].map((i) => new THREE.Vector3(e[i * 4], e[i * 4 + 1], e[i * 4 + 2]).normalize());
      let alongI = 0;
      axes.forEach((axis, i) => {
        if (Math.abs(axis.dot(along)) > Math.abs(axes[alongI].dot(along))) alongI = i;
      });
      let wideI = alongI === 0 ? 1 : 0;
      axes.forEach((axis, i) => {
        if (i === alongI) return;
        if (Math.abs(axis.x) > Math.abs(axes[wideI].x)) wideI = i;
      });
      /* Slight press: a little shorter along the finger, a little wider across the pad. */
      const scale = [1, 1, 1];
      scale[alongI] = 0.9;
      scale[wideI] = 1.16;
      bone.scale.set(scale[0], scale[1], scale[2]);
    });
  }

  function hideFrettingThumb(hand, top, bot) {
    if (!hand || !hand.fromAbove || !hand.bones["thumb-tip"]) return;
    const knuckle = hand.bones["index-finger-phalanx-proximal"];
    const x = knuckle ? worldOf(knuckle).x - 6 : worldOf(hand.bones["thumb-tip"]).x;
    const goal = vec(x, (top.y + bot.y) * 0.5, -8);
    for (let i = 0; i < 40; i++) {
      const tip = worldOf(hand.bones["thumb-tip"]);
      if (tip.y < top.y - 4 && tip.y > bot.y + 4 && tip.z < 4 && Math.abs(tip.x - goal.x) < 14) break;
      aimBoneToward(hand, "thumb-metacarpal", "thumb-tip", goal);
      aimBoneToward(hand, "thumb-phalanx-proximal", "thumb-tip", goal);
      aimBoneToward(hand, "thumb-phalanx-distal", "thumb-tip", goal);
    }
  }

  function settleFretFingers(hand, targets, wide) {
    if (!targets) return;
    FINGERS.forEach((f, i) => {
      const initial = wide
        ? [[.22, .42, 1.28], [.08, .46, 1.32], [-.10, .48, 1.30], [-.24, .44, 1.26]][i]
        : hand.fromAbove
        ? [[.04, .26, .70], [.02, .28, .74], [-.02, .28, .72], [-.04, .24, .68]][i]
        : [[.08, .62, 1.42], [.02, .66, 1.46], [-.04, .64, 1.44], [-.08, .58, 1.36]][i];
      solveFretFinger(hand, f, targets[i], initial, wide);
    });
  }

  function naturalPoseLeft(view, o) {
    const hand = left, G = XBassStage33.geo;
    const fit = panelFit(view, "bot");
    if (!fit) return;
    const dpr = view.dpr || 1;
    const pose = (XBassStage33.dbg && XBassStage33.dbg.fretPose) || {};
    const shape = (o && o.shape) || { frets: [1, 2, 3, 4], press: 0, string: 0 };
    const note = o && o.note;
    const open = !note || note.rest || (note.fret | 0) <= 0;
    const press = open ? -1 : (shape.press != null ? shape.press : (pose.press | 0));
    const pressing = press >= 0;
    let idx = pressing ? clamp(press, 0, 3) : 0;
    const frets = (shape.frets || pose.frets || [1, 2, 3, 4]).slice();
    const string = note && !note.rest ? (note.string | 0) : (shape.string | 0);
    const fret = pressing ? ((note && !note.rest && (note.fret | 0) > 0) ? (note.fret | 0) : (frets[idx] || frets[0] || 1)) : 0;
    const px = pressing ? XBassStage33.pressX(fret) : G.nut - 95;
    const sy = view.BOT + G.syB[clamp(string, 0, G.syB.length - 1)];
    const tip = stageToWorld(fit, dpr, px, sy, host.clientWidth, host.clientHeight);
    const portrait = !view.detailSplit && !view.landscapeSplit && !!(view.portraitSplit || host.clientHeight > host.clientWidth + 8);
    let scale = tune.leftScale * tip.px * (portrait ? .90 : 1) * (view.landscapeSplit ? .96 : 1);
    if (portrait) scale = Math.max(scale, (fit.clip[3] || 300) * 3.35);
    const grip=fretGrip(o,pressing,fret);
    const multi=!!(o && o.slap && !o.pick && pressing && G.syB.length>=4);
    /* Landscape fretting stays inside one fret per finger. A coming octave must not yank the pinky across the neck. */
    const compact=!!view.landscapeSplit && !multi;
    hand.compactFret=compact;
    const wide=compact ? false : (grip.wide || multi);
    /* Comfortable lower-fret grips let the thumb peek over the neck; stretches and G-string reaches tuck it. */
    const peek=!wide&&(pressing?fret<=7:true);
    const toWorld=(x,y,z)=>{
      const q=stageToWorld(fit,dpr,x,y,host.clientWidth,host.clientHeight);
      return vec(q.x,q.y,z||0);
    };

    const refined=multi && view.landscapeSplit;
    if(view.landscapeSplit){
      const topClip=panelFit(view,"top").clip;
      // Life-size fretting hand across the four strings and fret spacing.
      /* Narrow Jazz neck: keep the fretting hand life-size, and smaller than the closer plucking hand. */
      /* Shorter landscape fingers stay inside the neck strip, with the tip pad on the string instead of past the top edge. */
      /* Larger fretting hand so index through pinky cover three to four frets. */
      scale=topClip[3]*(refined?9.8:9.4);
      if (hand.realSkin) scale = Math.max(fit.clip[3] * 11.2, 780);
    }
    resetPose("left", hand.bones);
    hand.fromAbove = !!(view.landscapeSplit && hand.realSkin);
    FINGERS.forEach((f) => {
      const bone = hand.bones[CHAINS[f][3]];
      if (bone) bone.scale.set(1, 1, 1);
    });
    /* A fretted grip needs the knuckles spread across the frets. Rest keeps the accepted scale. */
    if (hand.fromAbove && pressing) scale *= 1.34;
    lengthenFrettingThumb(hand, hand.realSkin ? (hand.fromAbove ? 1.62 : 1.02) : 1);
    hand.root.scale.setScalar(scale);
    const a=refined?.24:tune.leftAngle+(wide?.10:0)+(view.landscapeSplit?.04:0);
    const tilt=refined?.25:multi ? (tune.multiTilt != null ? tune.multiTilt : .48) : wide?.48:(view.landscapeSplit ? Math.max(tune.leftTilt, .34) : tune.leftTilt);
    const Fw= hand.fromAbove
      ? vec(Math.sin(a)*Math.cos(tilt), -Math.cos(a)*Math.cos(tilt), 0.18).normalize()
      : vec(Math.sin(a)*Math.cos(tilt),Math.cos(a)*Math.cos(tilt),Math.sin(tilt)).normalize();
    let Tw= hand.fromAbove ? vec(-Math.cos(a), -Math.sin(a), 0).normalize() : vec(Math.cos(a),-Math.sin(a),0).normalize();
    Tw.applyAxisAngle(Fw,tune.leftRoll);
    hand.dorsalRoll = 0;
    hand.skipDorsalFlip = false;
    orientNatural(hand,Fw,Tw);

    if(peek){
      /* Thumb stays visible beside the palm, then rises behind the neck toward the top edge. */
      poseNaturalThumb(hand,[
        worldToHandDir(hand,.42,.78,.18),
        worldToHandDir(hand,.28,.86,.22),
        worldToHandDir(hand,.12,.90,.28)
      ]);
    }else{
      poseNaturalThumb(hand,[
        worldToHandDir(hand,.38,.80,.12),
        worldToHandDir(hand,.24,.88,.16),
        worldToHandDir(hand,.10,.92,.20)
      ]);
    }

    const neckTop=view.BOT+G.boardTopB,neckBot=view.BOT+G.boardBotB;
    const wrist0=worldOf(hand.bones.wrist);
    const rel=n=>worldOf(hand.bones[n]).sub(wrist0);

    const multiStart=clamp(fret-idx,1,21);
    const multiFrets=[0,1,2,3].map(i=>multiStart+i);
    const multiStrings=[0,0,0,0];
    if(multi){
      const low=Math.max(0,G.syB.length-4);
      let order=[low,low+1,low+2,low+3];
      if(view.landscapeSplit){
        const perms=[];
        const permute=(arr,rest)=>{
          if(!rest.length){perms.push(arr);return;}
          rest.forEach((v,i)=>permute(arr.concat([v]),rest.filter((_,j)=>j!==i)));
        };
        permute([],order);
        let best=Infinity;
        for(const candidate of perms){
          if(candidate[idx]!==string)continue;
          let cost=0;
          for(let i=0;i<4;i++){
            cost+=Math.pow((candidate[i]-low)-i,2);
            for(let j=i+1;j<4;j++)if(candidate[i]>candidate[j])cost+=5;
          }
          if(cost<best){best=cost;order=candidate.slice();}
        }
        if(best===Infinity){order=[low,low+1,low+2,low+3];order[idx]=string;}
      }else if(order.indexOf(string)<0)order[idx]=string;
      else{
        const at=order.indexOf(string);
        order[at]=order[idx];order[idx]=string;
        const rest=order.filter((v,i)=>i!==idx).sort((u,v)=>u-v);
        let k=0;
        for(let i=0;i<4;i++)if(i!==idx)order[i]=rest[k++];
      }
      order.forEach((v,i)=>multiStrings[i]=v);
    }
    const targetsX=FINGERS.map((f,i)=>{
      if(multi)return XBassStage33.pressX(i===idx?fret:multiFrets[i]);
      if(compact && pressing){
        /* One finger per fret. The pressing finger stays just behind its own fret wire. */
        const home = Math.max(1, (shape.p || frets[0] || Math.max(1, fret - idx)) | 0);
        const slot = Math.min(20, home + i);
        return XBassStage33.pressX(i === idx ? fret : slot);
      }
      if(compact && !pressing){
        /* Open strings hover one finger per fret over frets 1–4. No finger presses a fret. */
        return XBassStage33.pressX(1 + i);
      }
      if(wide){
        const ff=(pressing&&i===idx)?fret:(frets[i]||fret);
        return XBassStage33.pressX(ff);
      }
      const spacing=[0,34,66,90];
      return px-(spacing[i]-spacing[idx]);
    });
    if (hand.fromAbove && !pressing && !multi && !wide) {
      /* Rest the four fingers over neighboring frets so each pad can drop onto its own string. */
      targetsX[0] = XBassStage33.pressX(2);
      targetsX[1] = XBassStage33.pressX(3);
      targetsX[2] = XBassStage33.pressX(3);
      targetsX[3] = XBassStage33.pressX(4);
    }
    if(!multi && wide && frets[2]===frets[3] && idx!==2){
      targetsX[2]=targetsX[3]+30;
    }

    // Center the palm under the requested fingering, keeping the active finger exact.
    const knuckles=FINGERS.map(f=>rel(CHAINS[f][1]));
    let wristX;
    if(wide){
      /* Octave and stretches: park the palm between the outer fingers so neither one has to straighten. */
      const targetMid=(targetsX[0]+targetsX[3])/2;
      const knuckleMid=(knuckles[0].x+knuckles[3].x)/2;
      wristX=toWorld(targetMid,0,0).x-knuckleMid;
    }else if(pressing){
      /* Put the active finger over its fret first; the other fingers follow from that grip. */
      wristX=toWorld(targetsX[idx],0,0).x-knuckles[idx].x;
      if(compact){
        const mid=(targetsX[0]+targetsX[3])/2;
        wristX=toWorld(mid,0,0).x-(knuckles[0].x+knuckles[3].x)/2;
      }
    }else{
      const targetMid=targetsX.reduce((u,v)=>u+v,0)/4;
      const knuckleMid=knuckles.reduce((u,v)=>u+v.x,0)/4;
      wristX=toWorld(targetMid,0,0).x-knuckleMid-8*tip.px;
    }

    let wristY;
    if(multi){
      const mid=rel("middle-finger-phalanx-proximal");
      wristY=toWorld(0,neckBot+(tune.multiWrist != null ? tune.multiWrist : 30),0).y-mid.y;
    }else if(peek){
      /* Wrist stays below the neck so arched fingers remain visible on the strings. */
      const mid=rel("middle-finger-phalanx-proximal");
      /* Wrist stays below the neck so arched fingers remain visible on the strings. */
      /* Drop the wrist so the fingers have to arch over the fret instead of lying flat. */
      /* Drop the wrist below the neck so each finger has to arch onto its fret instead of lying straight across the board. */
      if (hand.fromAbove) wristY=toWorld(0,neckTop-18,0).y-mid.y;
      else wristY=toWorld(0,neckBot+(portrait?(pressing ? 48 : 18):(view.landscapeSplit?28:14)),0).y-mid.y;
    }else{
      // Drop the wrist so a stretch still arches onto the string instead of lying flat across the frets.
      const mid=rel("middle-finger-phalanx-proximal");
      if (hand.fromAbove) wristY=toWorld(0,neckTop-32,0).y-mid.y;
      else wristY=toWorld(0,neckBot+(portrait?36:(view.landscapeSplit?14:26)),0).y-mid.y;
    }
    if(refined){
      // Place the knuckles below the fretboard, leaving room for every finger to arch.
      const mid=rel("middle-finger-phalanx-proximal");
      wristY=toWorld(0,neckBot+53,0).y-mid.y;
      wristX=toWorld((targetsX[0]+targetsX[3])/2-8,0,0).x-(knuckles[0].x+knuckles[3].x)/2;
    }
    const wrist=vec(wristX,wristY,refined?42:peek?34:28);
    moveBoneTo(hand,"wrist",wrist);

    const targets=FINGERS.map((f,i)=>{
      const active=pressing&&i===idx;
      let ty=sy;
      if(multi){
        ty=view.BOT+G.syB[multiStrings[i]];
      }else if(wide){
        const ss=shape.strings?shape.strings[i]:string;
        ty=view.BOT+G.syB[clamp(ss,0,G.syB.length-1)];
        if(active)ty=sy;
      }else if(!active){
        ty=sy+(compact?1:[0,1,3,5][i]);
      }
      if(!pressing)ty=sy+[2,4,6,8][i];
      /* Landscape tips stay on the sounding string, just behind the fret wire. */
      if(view.landscapeSplit && pressing && active) ty=sy+2;
      if(view.landscapeSplit && !(pressing && active)) ty=sy+4;
      /* From above, each fretting finger lands on its own string instead of one shared line. */
      if (hand.fromAbove) {
        /* Each finger keeps its own string. The pressing finger leaves that home string for the note. */
        if (!pressing) ty = view.BOT + G.syB[Math.min(i, G.syB.length - 1)];
        else if (active) ty = sy;
        else ty = view.BOT + G.syB[Math.min(i, G.syB.length - 1)];
      }
      ty=clamp(ty, neckTop+8, neckBot-4);
      return toWorld(targetsX[i],ty,active?46:52);
    });

    /* Smooth transitions between notes; seek and mode changes snap to the new pose. */
    const nowT=(o && o.t)||0;
    const prev=hand.fretMotion;
    const dt=prev ? nowT-prev.t : 0;
    const localTargets=targets.map(q=>vec(
      ((q.x+host.clientWidth/2)*dpr-fit.ox)/fit.s,
      ((host.clientHeight/2-q.y)*dpr-fit.oy)/fit.s,
      q.z));
    /* Ease fretting targets across note changes. A slow frame must still travel, and a seek snaps. */
    const seeking = !prev || !o || !o.playing || dt <= 0 || dt > 0.55;
    if(!seeking && prev.multi===multi){
      const alpha=1-Math.exp(-Math.min(dt, 0.12)/.10);
      localTargets.forEach((q,i)=>{
        q.lerpVectors(prev.targets[i],q,alpha);
        targets[i].copy(toWorld(q.x,q.y,q.z));
      });
    }
    hand.fretMotion={t:nowT,multi:multi,targets:localTargets.map(q=>q.clone()),
      moving: !seeking || !!(prev && dt===0 && prev.moving)};

    hand.multiFret=multi;
    FINGERS.forEach((f,i)=>{
      const initial=wide
        ? [[.38,.05,1.45],[.10,.05,1.50],[-.18,.08,1.50],[-.45,.10,1.40]][i]
        : fretInitial(hand, i, wide);
      if(refined)smoothMultiFinger(hand,f,targets[i]);
      else solveFretFinger(hand,f,targets[i],initial,wide);
    });
    if(pressing){
      const activeTip=worldOf(hand.bones[CHAINS[FINGERS[idx]][4]]);
      const miss=targets[idx].clone().sub(activeTip);
      if(miss.length()>5){
        hand.root.position.x+=miss.x*0.92;
        hand.root.position.y+=miss.y*0.92;
        hand.root.updateMatrixWorld(true);
        FINGERS.forEach((f,i)=>{
          const initial=wide
            ? [[.38,.05,1.45],[.10,.05,1.50],[-.18,.08,1.50],[-.45,.10,1.40]][i]
            : fretInitial(hand, i, wide);
          solveFretFinger(hand,f,targets[i],initial,wide);
        });
      }
    }

    const top=stageToWorld(fit,dpr,0,neckTop,host.clientWidth,host.clientHeight);
    const bot=stageToWorld(fit,dpr,0,neckBot,host.clientWidth,host.clientHeight);
    const nut=stageToWorld(fit,dpr,G.nut,view.BOT,host.clientWidth,host.clientHeight);
    hand.skin.userData.u.uNeck.value.set(top.y,bot.y,nut.x,0);
    if (hand.fromAbove) {
      /* Hide the fretting thumb through the whole neck panel, including the wood above the board. */
      const panelTop = stageToWorld(fit, dpr, 0, view.BOT, host.clientWidth, host.clientHeight);
      hand.skin.userData.u.uNeck.value.set(panelTop.y, bot.y, nut.x, 0);
    }
    hand.skin.userData.u.uNeckZ.value=16;
    /* Seat the palm under the neck so the thumb can wrap behind it and the tip clears the top edge. */
    seatFrettingThumb(hand, top, bot, nut, scale, pressing, targets, wide);
    cradleFrettingThumb(hand, top, bot, nut, scale, peek);
    keepFrettingHandOnScreen(hand, pressing, targets, wide);
    cradleFrettingThumb(hand, top, bot, nut, scale, peek);
    keepFrettingHandOnScreen(hand, pressing, targets, wide);
    /* Cradle can push the thumb back out. Clamp once more after the final guard. */
    if (hand.bones["thumb-tip"]) {
      const tipX = worldOf(hand.bones["thumb-tip"]).x + host.clientWidth / 2;
      const limit = host.clientWidth - 28;
      if (tipX > limit) {
        hand.root.position.x -= (tipX - limit);
        hand.root.updateMatrixWorld(true);
        if (targets) {
          FINGERS.forEach((f, i) => {
            const initial = wide
              ? [[.38, .05, 1.45], [.10, .05, 1.50], [-.18, .08, 1.50], [-.45, .10, 1.40]][i]
              : fretInitial(hand, i, wide);
            solveFretFinger(hand, f, targets[i], initial, wide);
          });
        }
      }
    }
    if (pressing && targets && targets[idx] && hand.bones[CHAINS[FINGERS[idx]][4]]) {
      const tipBone = hand.bones[CHAINS[FINGERS[idx]][4]];
      const got = worldOf(tipBone);
      hand.root.position.x += targets[idx].x - got.x;
      hand.root.position.y += targets[idx].y - got.y;
      hand.root.updateMatrixWorld(true);
      settleFretFingers(hand, targets, wide);
      /* If any finger is still past a natural reach, slide the palm instead of stretching that finger. */
      let pullX = 0, pullY = 0, pulls = 0;
      FINGERS.forEach((f, i) => {
        const knuckle = worldOf(hand.bones[CHAINS[f][1]]);
        const tipNow = worldOf(hand.bones[CHAINS[f][4]]);
        const reach = fingerReach(hand, f);
        const need = Math.hypot(targets[i].x - knuckle.x, targets[i].y - knuckle.y);
        if (need > reach * 0.96) {
          pullX += targets[i].x - tipNow.x;
          pullY += targets[i].y - tipNow.y;
          pulls++;
        }
      });
      if (pulls) {
        hand.root.position.x += pullX / pulls;
        hand.root.position.y += pullY / pulls;
        hand.root.updateMatrixWorld(true);
        settleFretFingers(hand, targets, wide);
      }
      if (compact) {
        /* Slide the palm so every finger can reach its fret. Locking only the pressing finger left the others splayed. */
        let sx = 0, sy = 0;
        FINGERS.forEach((f, i) => {
          const tipNow = worldOf(hand.bones[CHAINS[f][4]]);
          sx += targets[i].x - tipNow.x;
          sy += targets[i].y - tipNow.y;
        });
        hand.root.position.x += sx / 4;
        hand.root.position.y += sy / 4;
        hand.root.updateMatrixWorld(true);
        settleFretFingers(hand, targets, wide);
        const pressTip = worldOf(tipBone);
        hand.root.position.x += targets[idx].x - pressTip.x;
        hand.root.position.y += targets[idx].y - pressTip.y;
        hand.root.updateMatrixWorld(true);
        settleFretFingers(hand, targets, wide);
        const locked = worldOf(tipBone);
        hand.root.position.x += targets[idx].x - locked.x;
        hand.root.position.y += targets[idx].y - locked.y;
        hand.root.updateMatrixWorld(true);
        solveFretFinger(hand, FINGERS[idx], targets[idx], [.02, .76, 1.82], wide);
      } else {
        const again = worldOf(tipBone);
        hand.root.position.x += targets[idx].x - again.x;
        hand.root.position.y += targets[idx].y - again.y;
        hand.root.updateMatrixWorld(true);
        settleFretFingers(hand, targets, wide);
      }
    }
    if (hand.fromAbove && targets) {
      let lowZ = Infinity;
      FINGERS.forEach((f) => {
        const tipBone = hand.bones[CHAINS[f][4]];
        if (tipBone) lowZ = Math.min(lowZ, worldOf(tipBone).z);
      });
      if (lowZ < 34) {
        hand.root.position.z += 40 - lowZ;
        hand.root.updateMatrixWorld(true);
        settleFretFingers(hand, targets, wide);
      }
    }
    finishNaturalHand(hand,scale);
    if (hand.wristBlend) hand.wristBlend.visible = false;
    hand.cuff.visible=false;
    hand.hideCuff=true;
    const tn=hand.nails[0];
    const actualThumb=isFemale()?(hand.femaleNails&&hand.femaleNails[0]):(hand.naturalNails&&hand.naturalNails[0]);
    let thumbHidden=false;
    if(actualThumb){
      actualThumb.updateMatrixWorld(true);
      const g=actualThumb.geometry.attributes.position;
      const center=vec(g.getX(0),g.getY(0),g.getZ(0));
      actualThumb.localToWorld(center);
      thumbHidden=center.y<top.y+1 && center.y>bot.y && center.x<nut.x;
    }else if(tn){
      thumbHidden=tn.position.y<top.y && tn.position.y>bot.y && tn.position.x<nut.x;
    }
    if(tn&&thumbHidden)tn.visible=false;
    hand.hideThumbNail=thumbHidden;

    if (view.landscapeSplit) {
      const clip = fit.clip;
      let lowest = -Infinity;
      FINGERS.forEach((f) => {
        const tipBone = hand.bones[CHAINS[f][4]];
        if (!tipBone) return;
        lowest = Math.max(lowest, host.clientHeight / 2 - worldOf(tipBone).y);
      });
      /* Lift only when a fingertip has dropped below the neck strip. Do not pull fretting tips up off the lower strings. */
      const neckBotCssNow = host.clientHeight / 2 - stageToWorld(fit, dpr, 0, view.BOT + G.boardBotB, host.clientWidth, host.clientHeight).y;
      const limit = Math.min(clip[1] + clip[3] - 6, neckBotCssNow + 2);
      if (lowest > limit) {
        hand.root.position.y += lowest - limit;
        hand.root.updateMatrixWorld(true);
        if (targets) settleFretFingers(hand, targets, wide);
      }
      /* Tips stay on the fretboard. A lift that saves the wrist must not push a fingertip past the top edge. */
      const neckTopCss = host.clientHeight / 2 - stageToWorld(fit, dpr, 0, view.BOT + G.boardTopB, host.clientWidth, host.clientHeight).y;
      let highest = Infinity;
      FINGERS.forEach((f) => {
        const tipBone = hand.bones[CHAINS[f][4]];
        if (!tipBone) return;
        highest = Math.min(highest, host.clientHeight / 2 - worldOf(tipBone).y);
      });
      /* Only pull a fingertip back if it has crossed the top edge of the neck. The pressing tip stays on its string. */
      if (highest < neckTopCss + 2) {
        hand.root.position.y -= (neckTopCss + 2 - highest);
        hand.root.updateMatrixWorld(true);
        if (targets) settleFretFingers(hand, targets, wide);
        if (pressing && targets[idx]) {
          const tipBone = hand.bones[CHAINS[FINGERS[idx]][4]];
          const got = worldOf(tipBone);
          hand.root.position.x += targets[idx].x - got.x;
          hand.root.position.y += targets[idx].y - got.y;
          hand.root.updateMatrixWorld(true);
          settleFretFingers(hand, targets, wide);
        }
      }
      const topEdge = stageToWorld(fit, dpr, 0, view.BOT + G.boardTopB, host.clientWidth, host.clientHeight);
      const botEdge = stageToWorld(fit, dpr, 0, view.BOT + G.boardBotB, host.clientWidth, host.clientHeight);
      const nutEdge = stageToWorld(fit, dpr, G.nut, view.BOT, host.clientWidth, host.clientHeight);
      cradleFrettingThumb(hand, topEdge, botEdge, nutEdge, scale, peek);
      if (peek && hand.bones["thumb-tip"] && !hand.fromAbove) {
        const tipNow = worldOf(hand.bones["thumb-tip"]);
        const lift = vec(Math.min(tipNow.x, host.clientWidth / 2 - 36), topEdge.y + 18, Math.max(50, tipNow.z));
        for (let i = 0; i < 22 && worldOf(hand.bones["thumb-tip"]).y < topEdge.y + 12; i++) {
          aimBoneToward(hand, "thumb-metacarpal", "thumb-tip", lift);
          aimBoneToward(hand, "thumb-phalanx-proximal", "thumb-tip", lift);
          aimBoneToward(hand, "thumb-phalanx-distal", "thumb-tip", lift);
        }
        if (worldOf(hand.bones["thumb-tip"]).y < topEdge.y + 8) {
          hand.bones["thumb-phalanx-proximal"].rotateX(-0.35);
          hand.bones["thumb-phalanx-distal"].rotateX(-0.25);
          hand.root.updateMatrixWorld(true);
        }
      }
      /* Keep every visible fingertip under the top edge after the thumb pose. */
      let highTip = Infinity;
      FINGERS.forEach((f) => {
        const tipBone = hand.bones[CHAINS[f][4]];
        if (!tipBone) return;
        highTip = Math.min(highTip, host.clientHeight / 2 - worldOf(tipBone).y);
      });
      const topCss = host.clientHeight / 2 - topEdge.y;
      if (highTip < topCss + 8) {
        hand.root.position.y -= (topCss + 8 - highTip);
        hand.root.updateMatrixWorld(true);
        if (targets) settleFretFingers(hand, targets, wide);
      }
      /* Keep the pads on the wood without dropping the fingers off the bottom of the neck. */
      if (targets) settleFretFingers(hand, targets, wide);
      if (pressing && hand.bones[CHAINS[FINGERS[idx]][4]]) {
        const tipBone = hand.bones[CHAINS[FINGERS[idx]][4]];
        /* From above, the pad stays on the sounding string. The old +10 lock parked it below the string. */
        const lock = toWorld(XBassStage33.pressX(fret), hand.fromAbove ? sy : sy + 10, 46);
        if (targets && targets[idx]) targets[idx].copy(lock);
        for (let n = 0; n < 6; n++) {
          const got = worldOf(tipBone);
          if (Math.hypot(got.x - lock.x, got.y - lock.y) < 0.8) break;
          hand.root.position.x += lock.x - got.x;
          hand.root.position.y += lock.y - got.y;
          hand.root.updateMatrixWorld(true);
          solveFretFinger(hand, FINGERS[idx], lock, [.02, .78, 1.84], wide);
        }
      }
      /* Keep every tip on the rosewood, under the top binding and above the bottom edge. */
      const boardTop = stageToWorld(fit, dpr, 0, view.BOT + G.boardTopB, host.clientWidth, host.clientHeight);
      let drop = 0;
      FINGERS.forEach((f) => {
        const tipBone = hand.bones[CHAINS[f][4]];
        if (!tipBone) return;
        const over = worldOf(tipBone).y - (boardTop.y - 10);
        if (over > drop) drop = over;
      });
      if (drop > 0) {
        hand.root.position.y -= drop;
        hand.root.updateMatrixWorld(true);
      }
      const boardBot = stageToWorld(fit, dpr, 0, view.BOT + G.boardBotB, host.clientWidth, host.clientHeight);
      let lift = 0;
      FINGERS.forEach((f) => {
        const tipBone = hand.bones[CHAINS[f][4]];
        if (!tipBone) return;
        const under = (boardBot.y + 8) - worldOf(tipBone).y;
        if (under > lift) lift = under;
      });
      if (lift > 0) {
        hand.root.position.y += lift;
        hand.root.updateMatrixWorld(true);
      }
      if (pressing && hand.bones[CHAINS[FINGERS[idx]][4]]) {
        const tipBone = hand.bones[CHAINS[FINGERS[idx]][4]];
        const got = worldOf(tipBone);
        const fretX = toWorld(XBassStage33.pressX(fret), sy, 46).x;
        hand.root.position.x += fretX - got.x;
        hand.root.updateMatrixWorld(true);
      }
      if (hand.fromAbove && targets) {
        poseFlatFrets(hand, targets);
        hideFrettingThumb(hand, boardTop, boardBot);
        for (let dropN = 0; dropN < 3; dropN++) {
          const pinkyPad = fretTipWorld(hand, "pinky");
          if (!pinkyPad || !targets[3] || pinkyPad.y <= targets[3].y + 0.6) break;
          hand.root.position.y -= (pinkyPad.y - targets[3].y + 0.4);
          hand.root.updateMatrixWorld(true);
          poseFlatFrets(hand, targets);
        }
        if (pressing) {
          FINGERS.forEach((f, i) => shortenPressPad(hand, f, targets[i]));
          if (targets[0]) {
            const knuckle = worldOf(hand.bones[CHAINS.index[1]]);
            const pad = fretTipWorld(hand, "index");
            const sideways = pad ? Math.abs(pad.x - knuckle.x) : 0;
            const drop = pad ? Math.abs(pad.y - knuckle.y) : 1;
            if (sideways > drop * 0.9 && targets[0].x - knuckle.x > 36) {
              hand.root.position.x += (targets[0].x - 8) - knuckle.x;
              /* Lift the knuckles so the index can drop onto fret 1 instead of reaching along the string. */
              hand.root.position.y += 10;
              hand.root.updateMatrixWorld(true);
              poseFlatFrets(hand, targets);
              FINGERS.forEach((f, i) => shortenPressPad(hand, f, targets[i]));
            }
          }
          for (let dropN = 0; dropN < 3; dropN++) {
            const pinkyPad = fretTipWorld(hand, "pinky");
            if (!pinkyPad || !targets[3] || pinkyPad.y <= targets[3].y + 0.6) break;
            hand.root.position.y -= (pinkyPad.y - targets[3].y + 0.4);
            hand.root.updateMatrixWorld(true);
            poseFlatFrets(hand, targets);
            FINGERS.forEach((f, i) => shortenPressPad(hand, f, targets[i]));
          }
        }
        /* During play the index can lie across its fret. Slide the grip toward the nut until
           the index and the pressing tip both stay on the nut side of their own fret wires. */
        if (compact && pressing) {
          const home = Math.max(1, (shape.p || frets[0] || Math.max(1, fret - idx)) | 0);
          const indexFret = idx === 0 ? fret : home;
          const pressWire = toWorld(XBassStage33.wireB(fret), sy, 46).x;
          const indexWire = toWorld(XBassStage33.wireB(indexFret), sy, 46).x;
          const nutLimit = toWorld(G.nut - 18, sy, 46).x;
          const step = toWorld(2, sy, 46).x - toWorld(0, sy, 46).x;
          for (let n = 0; n < 12; n++) {
            const indexSpan = skinnedTipSpan(hand, "index");
            const pressSpan = skinnedTipSpan(hand, FINGERS[idx]);
            if (!indexSpan || !pressSpan || !(step > 0)) break;
            const indexBehind = indexSpan.minX >= indexWire + step;
            const pressBehind = pressSpan.minX >= pressWire + step;
            if (indexBehind && pressBehind) break;
            if (indexSpan.maxX + step > nutLimit) break;
            hand.root.position.x += step;
            hand.root.updateMatrixWorld(true);
          }
        }
      }
      /* Tip bones carry no skin weights. Lift until the skinned thumb pad itself clears the neck. */
      if (peek && hand.bones["thumb-tip"] && !hand.fromAbove) {
        const tipNow = worldOf(hand.bones["thumb-tip"]);
        const liftTo = vec(Math.min(tipNow.x, host.clientWidth / 2 - 36), boardTop.y + 22, Math.max(52, tipNow.z));
        for (let i = 0; i < 28; i++) {
          const pad = thumbPadWorld(hand);
          if (pad && pad.y >= boardTop.y + 11) break;
          aimBoneToward(hand, "thumb-metacarpal", "thumb-tip", liftTo);
          aimBoneToward(hand, "thumb-phalanx-proximal", "thumb-tip", liftTo);
          aimBoneToward(hand, "thumb-phalanx-distal", "thumb-tip", liftTo);
        }
        const padNow = thumbPadWorld(hand);
        if ((!padNow || padNow.y < boardTop.y + 8) && targets) {
          hand.root.position.y += 14;
          hand.root.updateMatrixWorld(true);
          settleFretFingers(hand, targets, wide);
          for (let i = 0; i < 16; i++) {
            const pad = thumbPadWorld(hand);
            if (pad && pad.y >= boardTop.y + 11) break;
            aimBoneToward(hand, "thumb-metacarpal", "thumb-tip", liftTo);
            aimBoneToward(hand, "thumb-phalanx-proximal", "thumb-tip", liftTo);
            aimBoneToward(hand, "thumb-phalanx-distal", "thumb-tip", liftTo);
          }
        }
      }
    }
    syncPressFlat(hand, pressing);
    window.__xbassFretTips=FINGERS.map(f=>{
      const p=worldOf(hand.bones[CHAINS[f][4]]);
      return [
        ((p.x+host.clientWidth/2)*dpr-fit.ox)/fit.s,
        ((host.clientHeight/2-p.y)*dpr-fit.oy)/fit.s
      ];
    });
    window.__handDbg=window.__handDbg||{};
    window.__handDbg.left={
      scale:scale,tip:tip,pressIdx:pressing?idx:-1,fret:fret,string:string,
      wide:wide,span:grip.span,peek:peek,
      thumb: hand.bones["thumb-tip"] ? (()=>{ const p=worldOf(hand.bones["thumb-tip"]); return {x:+p.x.toFixed(1), y:+p.y.toFixed(1), z:+p.z.toFixed(1), cssX:+(p.x+host.clientWidth/2).toFixed(1), cssY:+(host.clientHeight/2-p.y).toFixed(1)}; })() : null,
      thumbPeek: hand.thumbPeek || null,
      neckTopCss: +(host.clientHeight/2-top.y).toFixed(1),
      neckBotCss: +(host.clientHeight/2-bot.y).toFixed(1),
      errors:FINGERS.map((f,i)=>{
        const q=worldOf(hand.bones[CHAINS[f][4]]);
        return +Math.hypot(q.x-targets[i].x,q.y-targets[i].y).toFixed(1);
      })
    };
  }

  /* Phase 2: reversible feminine proportions, fitted polish, tattoos and accessories. */
  function customPrefs() { return window.XBassPrefs33 || {}; }
  function isFemale() { return customPrefs().sex !== "male"; }

  function restAttachment(hand, boneName, geometry, material, name) {
    const bone = hand.bones[boneName];
    const m = new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(hand.root.matrixWorld);
    geometry.applyMatrix4(m);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = hand.side + "-" + name;
    mesh.frustumCulled = false;
    bone.add(mesh);
    return mesh;
  }

  function femaleGeometry(hand) {
    const g = hand.mesh.geometry, p = g.attributes.position;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const R = n => hand.rest[n].p;
    const info = hand.mesh.skeleton.bones.map(b => {
      for (const f of Object.keys(CHAINS)) {
        const c = CHAINS[f], j = c.indexOf(b.name);
        if (j < 0) continue;
        if (f !== "thumb" && j === 0) return null;
        const k = Math.min(j, c.length - 2);
        return { f: f, j: j, a: R(c[k]), b: R(c[k + 1]) };
      }
      return null;
    });
    const out = new Float32Array(p.count * 3);
    const inv = hand.meshToRoot.clone().invert();
    for (let i = 0; i < p.count; i++) {
      const v = hand.rootVerts[i];
      const d = v.clone().sub(hand.wrist);
      const palm = v.clone()
        .addScaledVector(hand.T, -(d.dot(hand.T) - hand.wristSize.ct) * .10)
        .addScaledVector(hand.D, -(d.dot(hand.D) - hand.wristSize.cd) * .10);
      const result = vec(0, 0, 0);
      let total = 0;
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k);
        if (w <= 0) continue;
        const q = info[si.getComponent(i, k)];
        let target = palm;
        if (q) {
          const ab = q.b.clone().sub(q.a);
          const t = clamp(v.clone().sub(q.a).dot(ab) / Math.max(1e-10, ab.lengthSq()), 0, 1);
          const c = q.a.clone().addScaledVector(ab, t);
          const factor = q.f === "thumb" ? .86 : .82;
          target = c.clone().addScaledVector(v.clone().sub(c), factor);
          if (q.f === "thumb") {
            const along = v.clone().sub(hand.wrist).dot(hand.F);
            const blend = clamp((along - .004) / .030, 0, 1);
            target = palm.clone().lerp(target, blend * blend * (3 - 2 * blend));
          }
          if (q.f !== "thumb" && q.j === 1) {
            const blend = clamp(t / .65, 0, 1);
            target = palm.clone().lerp(target, blend * blend * (3 - 2 * blend));
          }
        }
        result.addScaledVector(target, w);
        total += w;
      }
      if (total > 0) result.multiplyScalar(1 / total); else result.copy(v);
      result.applyMatrix4(inv);
      out[i * 3] = result.x; out[i * 3 + 1] = result.y; out[i * 3 + 2] = result.z;
    }
    return out;
  }

  function surfaceProjector(hand, verts, triangles, center, dir, lateral, nd) {
    const projected = triangles.map(tri => tri.map(i => {
      const d = verts[i].clone().sub(center);
      return [d.dot(lateral), d.dot(dir), d.dot(nd)];
    }));
    return function (x, y) {
      let best = -Infinity;
      for (let i = 0; i < projected.length; i++) {
        const [a, b, c] = projected[i];
        if (x < Math.min(a[0], b[0], c[0]) - 1e-8 || x > Math.max(a[0], b[0], c[0]) + 1e-8 ||
            y < Math.min(a[1], b[1], c[1]) - 1e-8 || y > Math.max(a[1], b[1], c[1]) + 1e-8) continue;
        const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if (Math.abs(den) < 1e-14) continue;
        const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
        const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
        const w = 1 - u - v;
        if (u >= -1e-5 && v >= -1e-5 && w >= -1e-5) best = Math.max(best, u * a[2] + v * b[2] + w * c[2]);
      }
      return best;
    };
  }

  function makeFittedNails(hand, female) {
    const g = hand.mesh.geometry, index = g.index.array;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const verts = female ? hand.femaleVerts : hand.rootVerts;
    return NAIL_BONES.map((name, fi) => {
      const a = hand.rest[name].p.clone();
      const tip = hand.rest[name.replace("phalanx-distal", "tip")].p.clone();
      const dir = tip.clone().sub(a), len = dir.length();
      dir.normalize();
      let nd = hand.D.clone();
      if (fi === 0) nd = hand.D.clone().multiplyScalar(.65).addScaledVector(hand.T, .75);
      nd.addScaledVector(dir, -nd.dot(dir)).normalize();
      const bi = hand.mesh.skeleton.bones.indexOf(hand.bones[name]);
      const ti = hand.mesh.skeleton.bones.indexOf(hand.bones[name.replace("phalanx-distal", "tip")]);
      if (hand.rootNormals) {
        let nScore = 0, nCount = 0;
        for (let i = 0; i < verts.length; i++) {
          let w = 0;
          for (let k = 0; k < 4; k++) {
            const j = si.getComponent(i, k);
            if ((j === bi || j === ti) && sw.getComponent(i, k) > .2) w += sw.getComponent(i, k);
          }
          if (w < .2) continue;
          nScore += hand.rootNormals[i].dot(nd);
          nCount++;
        }
        if (nCount && nScore < 0) nd.negate();
      }
      if (hand.rootNormals) {
        const nAvg = vec(0, 0, 0);
        let nC = 0;
        for (let i = 0; i < verts.length; i++) {
          let w = 0;
          for (let k = 0; k < 4; k++) {
            const j = si.getComponent(i, k);
            if ((j === bi || j === ti) && sw.getComponent(i, k) > .2) w += sw.getComponent(i, k);
          }
          if (w < .2) continue;
          if (hand.rootNormals[i].dot(nd) < .15) continue;
          nAvg.add(hand.rootNormals[i]);
          nC++;
        }
        if (nC > 4) {
          nAvg.normalize();
          nAvg.addScaledVector(dir, -nAvg.dot(dir));
          if (nAvg.lengthSq() > 1e-8) nd.copy(nAvg.normalize());
        }
      }
      const lateral = new V3().crossVectors(dir, nd).normalize();
      const center = a.clone().lerp(tip, .62);
      const mask = new Uint8Array(verts.length);
      for (let i = 0; i < verts.length; i++) {
        for (let k = 0; k < 4; k++) {
          const j = si.getComponent(i, k);
          if ((j === bi || j === ti) && sw.getComponent(i, k) > .15) mask[i] = 1;
        }
      }
      const tris = [];
      for (let i = 0; i < index.length; i += 3) {
        const tri = [index[i], index[i + 1], index[i + 2]];
        if (tri.some(j => mask[j])) tris.push(tri);
      }
      // Place the nail plate on the distal end of the actual fingertip.
      let endAlong=-Infinity;
      for(let i=0;i<verts.length;i++){
        if(!mask[i])continue;
        const d=verts[i].clone().sub(a);
        if(d.length()<len*2.3)endAlong=Math.max(endAlong,d.dot(dir));
      }
      if(!isFinite(endAlong))endAlong=len;
      const length=len*(female?(fi===0?.39:.46):(fi===0?.30:.35));
      const nailEnd=endAlong-len*(fi===0?.04:.03);
      center.copy(a).addScaledVector(dir,nailEnd-length);

      const offsets=[];
      for(let i=0;i<verts.length;i++){
        if(!mask[i])continue;
        const d=verts[i].clone().sub(center);
        if(Math.abs(d.dot(dir))<len*.22 && d.length()<len*1.25)offsets.push(d.dot(lateral));
      }
      let fingerHalf=fi===0?.007:.005;
      if(offsets.length>4){
        offsets.sort((u,v)=>u-v);
        const lo=offsets[Math.floor(offsets.length*.05)],hi=offsets[Math.floor(offsets.length*.95)];
        const mid=(lo+hi)/2;
        if(Math.abs(mid)<.006)center.addScaledVector(lateral,mid);
        fingerHalf=(hi-lo)/2;
      }
      const project = surfaceProjector(hand, verts, tris, center, dir, lateral, nd);
      const width=Math.min(fingerHalf*(female?.76:.72),fi===0?.0062:.0048);
      const positions = [], indices = [];
      const rings = 8, sides = 32;
      const fallback = hand.nailFit[fi] ? .005 : .005;
      let baseH = project(0, 0);
      if (!isFinite(baseH)) baseH = fallback;

      function add(x, y, lift) {
        let h = project(x, y);
        if (!isFinite(h)) {
          let found = false;
          for (let s = .85; s > .1 && !found; s -= .15) {
            const q = project(x * s, y * s);
            if (isFinite(q)) { h = q - .0004; found = true; }
          }
          if (!found) h = baseH;
        }
        const p = center.clone().addScaledVector(lateral, x).addScaledVector(dir, y).addScaledVector(nd, h + lift);
        positions.push(p.x, p.y, p.z);
      }
      add(0, 0, .00022);
      for (let r = 1; r <= rings; r++) {
        const rr = r / rings;
        for (let s = 0; s < sides; s++) {
          const ang = s / sides * Math.PI * 2;
          const cy = Math.cos(ang), sx = Math.sin(ang);
          const taper = cy > 0 ? 1 - .12 * cy : 1 - .12 * -cy;
          // Squarer free edge follows the end of the fingertip.
          const along=cy>0?Math.pow(cy,.72):cy;
          add(sx * width * rr * taper, along * length * rr, .00014 + .00012 * (1 - rr * rr));
        }
      }
      for (let s = 0; s < sides; s++) indices.push(0, 1 + s, 1 + (s + 1) % sides);
      for (let r = 1; r < rings; r++) {
        const inner = 1 + (r - 1) * sides, outer = 1 + r * sides;
        for (let s = 0; s < sides; s++) {
          const n = (s + 1) % sides;
          indices.push(inner + s, outer + s, outer + n, inner + s, outer + n, inner + n);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const normal=geo.attributes.normal;
      let facing=0;
      for(let i=0;i<normal.count;i++)facing+=normal.getX(i)*nd.x+normal.getY(i)*nd.y+normal.getZ(i)*nd.z;
      if(facing<0){
        for(let i=0;i<indices.length;i+=3){const tmp=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=tmp;}
        geo.setIndex(indices);
        geo.computeVertexNormals();
      }
      const mesh = restAttachment(hand, name, geo, hand.polishMat, "polished-nail-" + fi);
      mesh.visible = false;
      return mesh;
    });
  }

  function initCustomization(hand) {
    if (!hand.mesh) return;
    const g = hand.mesh.geometry;
    hand.malePositions = new Float32Array(g.attributes.position.array);
    hand.maleNormals = new Float32Array(g.attributes.normal.array);
    hand.femalePositions = femaleGeometry(hand);
    hand.femaleVerts = [];
    for (let i = 0; i < hand.femalePositions.length; i += 3) {
      hand.femaleVerts.push(vec(hand.femalePositions[i], hand.femalePositions[i + 1], hand.femalePositions[i + 2]).applyMatrix4(hand.meshToRoot));
    }
    g.attributes.position.array.set(hand.femalePositions);
    g.computeVertexNormals();
    hand.femaleNormals = new Float32Array(g.attributes.normal.array);
    g.attributes.position.array.set(hand.malePositions);
    g.attributes.normal.array.set(hand.maleNormals);

    hand.polishMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a4fd6, roughness: .20, metalness: 0,
      clearcoat: 1, clearcoatRoughness: .07,
      specularIntensity: 1, ior: 1.5,
      side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8,
      depthTest: false, depthWrite: false
    });
    hand.femaleNails = makeFittedNails(hand, true);
    hand.naturalNails = makeFittedNails(hand, false);
    hand.naturalNails.forEach(n=>{
      n.material=hand.naturalNailMat || (hand.naturalNailMat=new THREE.MeshPhysicalMaterial({
        color:0xc99680,roughness:.42,clearcoat:.16,clearcoatRoughness:.35,
        side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
        depthTest:true,depthWrite:true
      }));
    });

    /* Tattoo atlas: back of hand on the left, forearm on the right. */
    const tc = document.createElement("canvas");
    tc.width = 1024; tc.height = 512;
    hand.tatCanvas = tc;
    hand.tatTexture = new THREE.CanvasTexture(tc);
    hand.tatTexture.colorSpace = THREE.SRGBColorSpace;
    const u = hand.skin.userData.u;
    u.uTattoo = { value: hand.tatTexture };
    u.uTatBack = { value: 0 };
    u.uTatArm = { value: 0 };

    const coords = new Float32Array(hand.rootVerts.length * 4);
    const palmLen = hand.rest["middle-finger-phalanx-proximal"].p.distanceTo(hand.wrist);
    const center = hand.wrist.clone().addScaledVector(hand.F, palmLen * .52);
    const no = g.attributes.normal;
    for (let i = 0; i < hand.rootVerts.length; i++) {
      const d = hand.rootVerts[i].clone().sub(center);
      const n = vec(no.getX(i), no.getY(i), no.getZ(i)).transformDirection(hand.meshToRoot);
      const tatSpan = hand.side === "left" ? 1.72 : 1;
      coords[i * 4] = .5 + d.dot(hand.T) / (.061 * tatSpan);
      coords[i * 4 + 1] = .5 + d.dot(hand.F) / (.066 * tatSpan);
      coords[i * 4 + 2] = n.dot(hand.D);
      coords[i * 4 + 3] = 0;
    }
    g.setAttribute("tatCoord", new THREE.BufferAttribute(coords, 4));

    const ag = hand.forearm.geometry, ap = ag.attributes.position;
    const ac = new Float32Array(ap.count * 4);
    const ws = hand.wristSize;
    const x = hand.T.clone(), y = hand.F.clone().negate();
    const z = new V3().crossVectors(x, y).normalize();
    const sign = z.dot(hand.D) < 0 ? -1 : 1;
    hand.armSign = sign;
    for (let i = 0; i < ap.count; i++) {
      const px = ap.getX(i), py = ap.getY(i), pz = ap.getZ(i);
      ac[i * 4] = .5 + (px - ws.ct) / .075;
      ac[i * 4 + 1] = .5 - (py - .095) / .085;
      ac[i * 4 + 2] = (pz - ws.cd) / Math.max(.001, ws.d);
      ac[i * 4 + 3] = 1;
    }
    ag.setAttribute("tatCoord", new THREE.BufferAttribute(ac, 4));
    hand.skin.needsUpdate = true;

    hand.metalMat = new THREE.MeshStandardMaterial({ color: 0xdce3ec, metalness: .85, roughness: .23 });
    hand.ringMeshes = [];
    ["ring", "index"].forEach((f, ri) => {
      const c = CHAINS[f];
      const a = hand.rest[c[1]].p, b = hand.rest[c[2]].p;
      const dir = b.clone().sub(a).normalize();
      const center = a.clone().lerp(b, ri === 0 ? .43 : .38);
      const bi = hand.mesh.skeleton.bones.indexOf(hand.bones[c[1]]);
      const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
      let lat = hand.T.clone().addScaledVector(dir, -hand.T.dot(dir)).normalize();
      const dor = new V3().crossVectors(lat, dir).normalize();
      const radii = [0, 0];
      [hand.rootVerts, hand.femaleVerts].forEach((verts, vi) => {
        let ml = 0, md = 0;
        verts.forEach((v, i) => {
          let w = 0;
          for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === bi) w += sw.getComponent(i, k);
          if (w < .5) return;
          const d = v.clone().sub(center);
          if (Math.abs(d.dot(dir)) > .0025) return;
          ml = Math.max(ml, Math.abs(d.dot(lat)));
          md = Math.max(md, Math.abs(d.dot(dor)));
        });
        radii[vi] = [ml || .009, md || .008];
      });
      radii.forEach((rad, vi) => {
        const geo = new THREE.TorusGeometry(1, .115, 10, 40);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
          const p = center.clone()
            .addScaledVector(lat, px * (rad[0] + .0005))
            .addScaledVector(dor, py * (rad[1] + .0005))
            .addScaledVector(dir, pz * .014);
          pos.setXYZ(i, p.x, p.y, p.z);
        }
        geo.computeVertexNormals();
        const ring = restAttachment(hand, c[1], geo, hand.metalMat, "ring-" + f + "-" + vi);
        ring.userData.female = vi === 1;
        ring.visible = false;
        hand.ringMeshes.push(ring);
      });
    });

    const jointGeo = new THREE.SphereGeometry(1, 32, 20);
    const jp = jointGeo.attributes.position;
    for (let i = 0; i < jp.count; i++) {
      jp.setXYZ(i,
        ws.ct + jp.getX(i) * ws.t * .98,
        .002 + jp.getY(i) * .018,
        ws.cd * sign + jp.getZ(i) * ws.d * .98);
    }
    jointGeo.computeVertexNormals();
    hand.wristJointMat = new THREE.MeshPhysicalMaterial({
      color: 0xd49b79, roughness: .49, sheen: .32,
      sheenColor: new THREE.Color(0xffc7ad), specularIntensity: .42
    });
    hand.wristJoint = new THREE.Mesh(jointGeo, hand.wristJointMat);
    hand.wristJoint.name = hand.side + "-wrist-overlap";
    hand.wristJoint.visible = false;
    hand.forearm.add(hand.wristJoint);

    hand.bracelet = new THREE.Group();
    hand.bracelet.name = hand.side + "-silver-bracelet";
    const beadGeo = new THREE.SphereGeometry(.0025, 10, 8);
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2;
      const bead = new THREE.Mesh(beadGeo, hand.metalMat);
      bead.position.set(ws.ct + Math.cos(a) * (ws.t + .003), .030, ws.cd * sign + Math.sin(a) * (ws.d + .003));
      hand.bracelet.add(bead);
    }
    hand.bracelet.visible = false;
    hand.forearm.add(hand.bracelet);
    hand.customKey = "";
  }

  function updateCustomization(hand) {
    if (!hand || !hand.mesh || !hand.femalePositions) return;
    const P = customPrefs(), female = isFemale();
    if (hand.femaleApplied !== female) {
      const g = hand.mesh.geometry;
      const useFemale = female && !hand.realSkin;
      g.attributes.position.array.set(useFemale ? hand.femalePositions : hand.malePositions);
      g.attributes.normal.array.set(useFemale ? hand.femaleNormals : hand.maleNormals);
      g.attributes.position.needsUpdate = true;
      g.attributes.normal.needsUpdate = true;
      g.computeBoundingSphere();
      hand.femaleApplied = female;
    }
    const skins = ["#f6dccb", "#e9b896", "#c98e66", "#9a6447", "#6b4430"];
    const skin = skins[P.skin] || skins[1];
    const target = new THREE.Color(skin), base = new THREE.Color(skins[1]);
    hand.skin.color.setRGB(target.r / base.r, target.g / base.g, target.b / base.b);

    const polished = !!(P.nail && P.nail !== "none");
    hand.polished = polished;
    const finish = P.finish || "gloss";
    const nailColor = polished ? (P.nail === "#d0101c" ? "#c9a090" : P.nail) : "#d9a58e";
    hand.polishMat.color.set(nailColor);
    hand.polishMat.roughness = finish === "matte" ? .65 : .19;
    hand.polishMat.clearcoat = finish === "matte" ? 0 : 1;
    hand.polishMat.emissive.set(nailColor);
    hand.polishMat.emissiveIntensity = .10;

    const metal = P.metal === "gold" ? 0xd4af62 : P.metal === "black" ? 0x30343b : 0xdce3ec;
    hand.metalMat.color.setHex(metal);
    hand.ringMeshes.forEach(r => { r.visible = false; });
    hand.bracelet.visible = !!P.bracelet;

    const TT = window.XBassTat37, tat = P.tat || (TT && TT.DEF) || {};
    const which = hand.side === "left" ? "fret" : "play";
    const allowed = !tat.hand || tat.hand === "both" || tat.hand === which || tat.hand === hand.side ||
      (hand.side === "left" && tat.hand === "left") || (hand.side === "right" && tat.hand === "right");
    const spots = Array.isArray(tat.spots) && tat.spots.length ? tat.spots : ["back"];
    const backStyle = TT && TT.sty ? TT.sty(tat, which, false) : (tat.style || "rose");
    const armStyle = TT && TT.sty ? TT.sty(tat, which, true) : (tat.styleArm || backStyle);
    const ready = TT && TT.ready ? [TT.ready(backStyle), TT.ready(armStyle)] : [];
    const key = JSON.stringify([!!P.tats, tat, backStyle, armStyle, ready]);
    if (key !== hand.customKey && TT) {
      const x = hand.tatCanvas.getContext("2d");
      x.clearRect(0, 0, 1024, 512);
      [backStyle, armStyle].forEach((style, i) => {
        x.save();
        x.beginPath(); x.rect(i * 512, 0, 512, 512); x.clip();
        x.translate(i * 512 + 256, 256);
        x.fillStyle = "#17202c"; x.strokeStyle = "#17202c";
        TT.motif(x, style, hand.side === "left" ? 168 : 205);
        if (hand.side === "left" && i === 0) {
          const word = ((tat.text || "BASS") + "").slice(0, 8) || "BASS";
          x.font = "900 96px Georgia, serif";
          x.textAlign = "center";
          x.textBaseline = "middle";
          x.lineJoin = "round";
          x.lineWidth = 12;
          x.strokeStyle = "rgba(255, 244, 228, .95)";
          x.strokeText(word, 0, 16);
          x.fillStyle = "#1a100c";
          x.fillText(word, 0, 16);
        }
        x.restore();
      });
      hand.tatTexture.needsUpdate = true;
      hand.customKey = key;
    }
    const on = !!P.tats && allowed;
    const arm = spots.some(s => s === "wrist" || s === "forearm" || s === "arm");
    /* Studio-skin wrists now stay in frame. The play-stage atlas stretches the default word across that wrist, so keep the lit skin clear. */
    const inkOn = on && !hand.realSkin;
    hand.skin.userData.u.uTatBack.value = inkOn && (spots.indexOf("back") >= 0 || !arm) ? .88 : 0;
    hand.skin.userData.u.uTatArm.value = inkOn && arm ? .88 : 0;
  }

  function seatNailsOnDorsal(hand) {
    if (!hand || !hand.bones || !hand.D) return;
    const nails = [];
    if (hand.femaleNails) hand.femaleNails.forEach((n, i) => nails.push([n, i]));
    if (hand.naturalNails) hand.naturalNails.forEach((n, i) => nails.push([n, i]));
    const dorsalW = hand.D.clone().applyQuaternion(hand.root.getWorldQuaternion(new THREE.Quaternion()));
    nails.forEach(([nail, fi]) => {
      if (!nail || !nail.geometry || nail.userData.dorsalChecked) return;
      nail.userData.dorsalChecked = true;
      const bone = hand.bones[NAIL_BONES[fi]];
      const tipBone = hand.bones[NAIL_BONES[fi].replace("phalanx-distal", "tip")];
      if (!bone || !tipBone) return;
      nail.updateMatrixWorld(true);
      nail.geometry.computeBoundingBox();
      const c = nail.geometry.boundingBox.getCenter(new THREE.Vector3());
      nail.localToWorld(c);
      const distal = worldOf(bone), tip = worldOf(tipBone);
      const axis = tip.clone().sub(distal);
      if (axis.lengthSq() < 1e-8) return;
      axis.normalize();
      const dorsal = dorsalW.clone().addScaledVector(axis, -dorsalW.dot(axis));
      if (dorsal.lengthSq() < 1e-8) return;
      dorsal.normalize();
      const off = c.clone().sub(distal);
      off.addScaledVector(axis, -off.dot(axis));
      if (off.dot(dorsal) >= -0.15) return;
      /* Mirror the nail plate across the finger mid-plane onto the dorsal nail bed. */
      const boneQ = bone.getWorldQuaternion(new THREE.Quaternion());
      const dorsalL = dorsal.clone().applyQuaternion(boneQ.clone().invert()).normalize();
      const axisL = axis.clone().applyQuaternion(boneQ.clone().invert()).normalize();
      const origin = bone.worldToLocal(distal.clone());
      const pos = nail.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const p = vec(pos.getX(i), pos.getY(i), pos.getZ(i));
        const d = p.clone().sub(origin);
        d.addScaledVector(axisL, -d.dot(axisL));
        const h = d.dot(dorsalL);
        p.addScaledVector(dorsalL, -2 * h);
        pos.setXYZ(i, p.x, p.y, p.z);
      }
      pos.needsUpdate = true;
      nail.geometry.computeVertexNormals();
    });
  }

  function placeFittedNails(hand, scale) {
    if (!hand || !hand.bones || !hand.root) return;
    const nails = hand.polished ? hand.femaleNails : hand.naturalNails;
    if (!nails) return;
    const rootQ = hand.root.getWorldQuaternion(new THREE.Quaternion());
    const dorsalW = hand.D.clone().applyQuaternion(rootQ).normalize();
    nails.forEach((nail, fi) => {
      if (!nail || !nail.visible || !nail.geometry) return;
      const bone = hand.bones[NAIL_BONES[fi]];
      const tipBone = hand.bones[NAIL_BONES[fi].replace("phalanx-distal", "tip")];
      if (!bone || !tipBone) return;
      nail.position.set(0, 0, 0);
      nail.updateMatrixWorld(true);
      nail.geometry.computeBoundingBox();
      const current = nail.geometry.boundingBox.getCenter(new THREE.Vector3());
      nail.localToWorld(current);
      const distal = worldOf(bone), tip = worldOf(tipBone);
      const axis = tip.clone().sub(distal);
      if (axis.lengthSq() < 1e-8) return;
      axis.normalize();
      let dorsal = dorsalW.clone().addScaledVector(axis, -dorsalW.dot(axis));
      if (fi === 0) {
        const thumbD = hand.D.clone().multiplyScalar(.65).addScaledVector(hand.T, .75).applyQuaternion(rootQ);
        dorsal = thumbD.addScaledVector(axis, -thumbD.dot(axis));
      }
      if (dorsal.lengthSq() < 1e-8) dorsal = vec(0, 0, 1);
      dorsal.normalize();
      if (dorsal.z < 0) dorsal.negate();
      const bed = distal.clone().lerp(tip, fi === 0 ? .62 : .68);
      const axisPoint = distal.clone().addScaledVector(axis, bed.clone().sub(distal).dot(axis));
      const radius = clamp(scale * (fi === 0 ? .0046 : .0038), 6.5, 14);
      const desired = axisPoint.addScaledVector(dorsal, radius);
      const delta = desired.sub(current);
      const localDelta = bone.worldToLocal(current.clone().add(delta)).sub(bone.worldToLocal(current.clone()));
      nail.position.copy(localDelta);
      nail.updateMatrixWorld(true);
    });
  }

  function syncFingertipNails(hand, scale) {
    if (!hand || !hand.bones || !hand.root) return;
    const nails = hand.polished ? hand.femaleNails : hand.naturalNails;
    if (!nails) return;
    if (!hand.tipNailGeo) hand.tipNailGeo = new THREE.SphereGeometry(1, 16, 12);
    const dorsalW = hand.D.clone().applyQuaternion(hand.root.getWorldQuaternion(new THREE.Quaternion()));
    nails.forEach((nail, fi) => {
      if (!nail) return;
      const boneName = NAIL_BONES[fi];
      const bone = hand.bones[boneName];
      const tipBone = hand.bones[boneName.replace("phalanx-distal", "tip")];
      if (!bone || !tipBone) { nail.visible = false; return; }
      if (fi === 0 && hand.side === "left" && hand.hideThumbNail) { nail.visible = false; return; }
      const distal = worldOf(bone), tip = worldOf(tipBone);
      const axis = tip.clone().sub(distal);
      const len = axis.length();
      if (len < 1e-5) { nail.visible = false; return; }
      axis.multiplyScalar(1 / len);
      let dorsal = dorsalW.clone().addScaledVector(axis, -dorsalW.dot(axis));
      if (dorsal.lengthSq() < 1e-8) dorsal = vec(0, 0, 1);
      dorsal.normalize();
      if (dorsal.z < 0) dorsal.negate();
      let lateral = new V3().crossVectors(axis, dorsal);
      if (lateral.lengthSq() < 1e-8) lateral = vec(1, 0, 0);
      lateral.normalize();
      dorsal.crossVectors(lateral, axis).normalize();
      if (dorsal.z < 0) { dorsal.negate(); lateral.negate(); }
      const nailMul = hand.realSkin ? 0.64 : 1;
      const halfLen = Math.max(1.5, len * (fi === 0 ? 0.20 : 0.22)) * nailMul;
      const halfWid = Math.max(1.0, len * (fi === 0 ? 0.12 : fi === 4 ? 0.09 : 0.11)) * nailMul;
      const halfThick = Math.max(0.55, len * 0.045) * (hand.realSkin ? 1.15 : 1);
      const worldPos = distal.clone().lerp(tip, fi === 0 ? 0.70 : 0.80).addScaledVector(dorsal, halfThick + Math.max(0.6, len * 0.08));
      const worldQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lateral, axis, dorsal));
      const boneQ = bone.getWorldQuaternion(new THREE.Quaternion());
      if (nail.geometry !== hand.tipNailGeo) nail.geometry = hand.tipNailGeo;
      nail.position.copy(bone.worldToLocal(worldPos.clone()));
      nail.quaternion.copy(boneQ.clone().invert().multiply(worldQ));
      const boneScale = bone.getWorldScale(new THREE.Vector3());
      const inv = 1 / Math.max(1e-6, (Math.abs(boneScale.x) + Math.abs(boneScale.y) + Math.abs(boneScale.z)) / 3);
      nail.scale.set(halfWid * inv, halfLen * inv, halfThick * inv);
      nail.renderOrder = 12;
      nail.frustumCulled = false;
      nail.visible = dorsal.z > 0.08 && tip.z > 2;
      nail.updateMatrixWorld(true);
    });
  }

  function syncFingertipNailsLegacy(hand, scale) {
    if (!hand || !hand.bones || !hand.root) return;
    const nails = hand.polished ? hand.femaleNails : hand.naturalNails;
    if (!nails) return;
    nails.forEach((nail) => {
      if (!nail) return;
      nail.visible = false;
    });
    return;
    if (!hand.tipNailGeo) {
      hand.tipNailGeo = new THREE.SphereGeometry(1, 18, 12);
    }
    const dorsalW = hand.D.clone().applyQuaternion(hand.root.getWorldQuaternion(new THREE.Quaternion()));
    nails.forEach((nail, fi) => {
      if (!nail) return;
      const boneName = NAIL_BONES[fi];
      const bone = hand.bones[boneName];
      const tipBone = hand.bones[boneName.replace("phalanx-distal", "tip")];
      if (!bone || !tipBone) { nail.visible = false; return; }
      if (fi === 0 && hand.side === "left" && hand.hideThumbNail) { nail.visible = false; return; }
      nail.visible = false;
      return;
      const distal = worldOf(bone), tip = worldOf(tipBone);
      const axis = tip.clone().sub(distal);
      const len = axis.length();
      if (len < 1e-5) { nail.visible = false; return; }
      axis.multiplyScalar(1 / len);
      let dorsal = dorsalW.clone().addScaledVector(axis, -dorsalW.dot(axis));
      if (dorsal.lengthSq() < 1e-8) dorsal = vec(0, 0, 1);
      dorsal.normalize();
      if (dorsal.z < 0) dorsal.negate();
      let lateral = new V3().crossVectors(axis, dorsal);
      if (lateral.lengthSq() < 1e-8) lateral = vec(1, 0, 0);
      lateral.normalize();
      dorsal.crossVectors(lateral, axis).normalize();
      if (dorsal.z < 0) { dorsal.negate(); lateral.negate(); }
      const halfLen = Math.max(3.4, len * (fi === 0 ? 0.34 : 0.38));
      const halfWid = Math.max(2.2, len * (fi === 0 ? 0.24 : fi === 4 ? 0.18 : 0.22));
      const halfThick = Math.max(0.7, len * 0.05);
      const worldPos = distal.clone().lerp(tip, fi === 0 ? 0.58 : 0.64).addScaledVector(dorsal, halfThick + Math.max(1.2, len * 0.18));
      const worldQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lateral, axis, dorsal));
      const boneQ = bone.getWorldQuaternion(new THREE.Quaternion());
      if (nail.geometry !== hand.tipNailGeo) nail.geometry = hand.tipNailGeo;
      nail.position.copy(bone.worldToLocal(worldPos.clone()));
      nail.quaternion.copy(boneQ.clone().invert().multiply(worldQ));
      const boneScale = bone.getWorldScale(new THREE.Vector3());
      const inv = 1 / Math.max(1e-6, (Math.abs(boneScale.x) + Math.abs(boneScale.y) + Math.abs(boneScale.z)) / 3);
      nail.scale.set(halfWid * inv, halfLen * inv, halfThick * inv);
      nail.renderOrder = 12;
      nail.visible = dorsal.z > 0.02 && tip.z > 6;
      nail.updateMatrixWorld(true);
    });
    return;
    if (!hand.tipNailGeo) hand.tipNailGeo = new THREE.SphereGeometry(1, 20, 14);
    const mesh = hand.mesh;
    const pos = mesh && mesh.geometry && mesh.geometry.attributes.position;
    const si = mesh && mesh.geometry && mesh.geometry.attributes.skinIndex;
    const sw = mesh && mesh.geometry && mesh.geometry.attributes.skinWeight;
    if (mesh) {
      mesh.updateMatrixWorld(true);
      if (mesh.skeleton) mesh.skeleton.update();
    }
    const sample = new THREE.Vector3();
    nails.forEach((nail, fi) => {
      if (!nail) return;
      const boneName = NAIL_BONES[fi];
      const bone = hand.bones[boneName];
      const tipBone = hand.bones[boneName.replace("phalanx-distal", "tip")];
      if (!bone || !tipBone) { nail.visible = false; return; }
      if (nail.geometry !== hand.tipNailGeo) nail.geometry = hand.tipNailGeo;
      nail.frustumCulled = false;
      const distal = worldOf(bone), tip = worldOf(tipBone);
      const axis = tip.clone().sub(distal);
      let axisLen = axis.length();
      const boneLen = axisLen;
      if (axisLen < 1e-6) { nail.visible = false; return; }
      axis.multiplyScalar(1 / axisLen);
      /* Seat the plate on the camera-facing nail bed at the free fingertip. */
      const skinHits = [];
      if (pos && si && sw && mesh.skeleton) {
        const boneIdx = mesh.skeleton.bones.indexOf(bone);
        const tipIdx = mesh.skeleton.bones.indexOf(tipBone);
        for (let i = 0; i < pos.count; i++) {
          let w = 0;
          for (let k = 0; k < 4; k++) {
            const j = si.getComponent(i, k);
            if (j === boneIdx || j === tipIdx) w += sw.getComponent(i, k);
          }
          if (w < .28) continue;
          sample.fromBufferAttribute(pos, i);
          if (mesh.applyBoneTransform) mesh.applyBoneTransform(i, sample);
          mesh.localToWorld(sample);
          skinHits.push({ p: sample.clone(), along: 0 });
        }
      }
      const prevName = boneName.replace("phalanx-distal", fi === 0 ? "phalanx-proximal" : "phalanx-intermediate");
      const prevBone = hand.bones[prevName];
      const prev = prevBone ? worldOf(prevBone) : distal.clone().addScaledVector(axis, -boneLen);
      /* Free end of the finger: distal skin farthest along the distal phalanx. */
      let tipSkin = tip.clone(), tipAlong = -1e9;
      skinHits.forEach(h => {
        const along = h.p.clone().sub(distal).dot(axis);
        if (along > tipAlong) { tipAlong = along; tipSkin = h.p; }
      });
      const tipDist = tipSkin.distanceToSquared(prev);
      let longAxis = tipSkin.clone().sub(distal);
      if (longAxis.lengthSq() < 1e-6) longAxis = axis.clone();
      longAxis.normalize();
      const endOn = Math.abs(longAxis.z) > .72;
      if (endOn) {
        longAxis = tipSkin.clone().sub(distal);
        longAxis.z = 0;
        if (longAxis.lengthSq() < 1e-4) longAxis = tipSkin.clone().sub(prev), longAxis.z = 0;
        if (longAxis.lengthSq() < 1e-4) longAxis = vec(0, -1, 0);
        longAxis.normalize();
      }
      const reach = Math.max(boneLen, Math.sqrt(Math.max(tipDist, 1)));
      const halfLen = boneLen * (fi === 0 ? .26 : .32);
      const bed = tipSkin.clone().addScaledVector(longAxis, -halfLen * .55);
      let crest = bed.clone(), crestZ = -1e9, found = 0, maxR = boneLen * .28;
      skinHits.forEach(h => {
        if (h.p.distanceTo(tipSkin) > reach * .36) return;
        if (h.p.z > crestZ) { crestZ = h.p.z; crest = h.p; }
        found++;
        const radial = h.p.distanceTo(tipSkin);
        if (radial > maxR && radial < reach * .5) maxR = radial;
      });
      if (found < 4) crest = tipSkin.clone();
      /* Pull the plate back onto the nail bed, just behind the free edge. */
      const crestAlong = crest.clone().sub(tipSkin).dot(longAxis);
      if (crestAlong > -halfLen * .15) crest.addScaledVector(longAxis, -halfLen * .45);
      let dorsal = vec(0, 0, 1);
      dorsal.addScaledVector(longAxis, -dorsal.dot(longAxis));
      if (dorsal.lengthSq() < 1e-6) dorsal = vec(0, 0, 1);
      dorsal.normalize();
      if (dorsal.z < 0) dorsal.negate();
      let lateral = new V3().crossVectors(longAxis, dorsal);
      if (lateral.lengthSq() < 1e-8) lateral = vec(1, 0, 0);
      lateral.normalize();
      dorsal.crossVectors(lateral, longAxis).normalize();
      if (dorsal.z < 0) { dorsal.negate(); lateral.negate(); }
      const halfWid = Math.min(Math.max(maxR * .55, boneLen * .14), boneLen * (fi === 0 ? .20 : .22));
      const halfThick = Math.max(boneLen * .045, scale * .00055);
      const worldPos = crest.clone().addScaledVector(dorsal, halfThick * .35);
      const worldQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lateral, longAxis, dorsal));
      const boneQ = bone.getWorldQuaternion(new THREE.Quaternion());
      const boneScale = bone.getWorldScale(new THREE.Vector3());
      const inv = 1 / Math.max(1e-6, (Math.abs(boneScale.x) + Math.abs(boneScale.y) + Math.abs(boneScale.z)) / 3);
      nail.position.copy(bone.worldToLocal(worldPos.clone()));
      nail.quaternion.copy(boneQ.clone().invert().multiply(worldQ));
      nail.scale.set(halfWid * inv, halfLen * inv, halfThick * inv);
      nail.renderOrder = 12;
      nail.updateMatrixWorld(true);
    });
  }

  function finishCustomization(hand, scale) {
    if (!hand.femalePositions) return;
    const P = customPrefs(), female = isFemale();
    if (hand.wristJoint) {
      hand.wristJoint.visible = false;
      const base = new THREE.Color(0xd49b79);
      hand.wristJointMat.color.setRGB(base.r * hand.skin.color.r, base.g * hand.skin.color.g, base.b * hand.skin.color.b);
    }
    if (female) {
      [hand.forearm, hand.cuff].forEach(m => {
        m.scale.set(scale, scale, scale);
        m.updateMatrixWorld(true);
      });
    }
    hand.femaleNails.forEach((n) => { n.visible = false; });
    if (hand.side === "left" && hand.femaleNails && hand.femaleNails[0] && hand.bones && hand.bones["thumb-tip"]) {
      const tip = worldOf(hand.bones["thumb-tip"]);
      if (tip.z < 8) hand.femaleNails[0].visible = false;
    }
    hand.nails.forEach(n => { n.visible = false; });
    hand.hidePolish = !!hand.polished;
    hand.naturalNails.forEach((n,i)=>{
      n.visible = false;
      if (n.material) {
        n.material.depthTest = true;
        n.material.depthWrite = true;
        n.material.color.set(hand.realSkin ? 0xc49a8c : 0xc99680);
        n.material.roughness = hand.realSkin ? 0.30 : 0.42;
        n.material.clearcoat = hand.realSkin ? 0.22 : 0.16;
        n.material.clearcoatRoughness = hand.realSkin ? 0.18 : 0.35;
        n.material.transparent = false;
        n.material.opacity = 1;
      }
    });
    syncFingertipNails(hand, scale);
    hand.cuff.visible = false;
    hand.hideCuff = true;
  }

  function poseSlapHook(hand,opts,popPull) {
    const rq=hand.root.getWorldQuaternion(new THREE.Quaternion());
    const inv=rq.clone().invert();
    FINGERS.forEach((f,i)=>{
      const c=CHAINS[f];
      if(opts.gather){
        const mid=worldOf(hand.bones["middle-finger-phalanx-proximal"]);
        const base=worldOf(hand.bones[c[0]]);
        const kn=worldOf(hand.bones[c[1]]);
        const target=kn.clone();
        const rq0=hand.root.getWorldQuaternion(new THREE.Quaternion());
        const lateralW=hand.T.clone().applyQuaternion(rq0);
        const offset=kn.clone().sub(mid).dot(lateralW);
        target.addScaledVector(lateralW,-offset*opts.gather);
        const dir0=kn.clone().sub(base).normalize();
        const dir1=target.sub(base).normalize();
        const q=new THREE.Quaternion().setFromUnitVectors(dir0,dir1);
        const bone=hand.bones[c[0]];
        const world=bone.getWorldQuaternion(new THREE.Quaternion());
        const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());
        bone.quaternion.copy(parent.invert().multiply(q.multiply(world)));
        bone.updateMatrixWorld(true);
      }
      const A=vec(...(opts.forward||[1,-.12,-.10])).normalize();
      const B=vec(...(opts.palm||[-.05,-.65,-.76]));
      B.addScaledVector(A,-B.dot(A)).normalize();
      const angles=(opts.angles||[[.15,1.65,2.85],[.22,1.72,2.90],[.28,1.78,2.95],[.34,1.82,3.00]])[i];
      for(let j=0;j<3;j++){
        let th=angles[j];
        if(i===0)th-=popPull*(j===0?1:.5);
        const dirW=A.clone().multiplyScalar(Math.cos(th)).addScaledVector(B,Math.sin(th));
        const conv=(opts.converge||[0,0,0,0])[i];
        dirW.y+=conv;
        dirW.normalize();
        const dorsalW=B.clone().multiplyScalar(-Math.cos(th)).addScaledVector(A,Math.sin(th)).normalize();
        const dir=dirW.clone().applyQuaternion(inv);
        const dorsal=dorsalW.clone().applyQuaternion(inv);
        const lateral=new V3().crossVectors(dorsal,dir).normalize();

        const name=c[j+1],child=c[j+2],bone=hand.bones[name];
        const rest=hand.rest[name];
        const restDir=hand.rest[child].p.clone().sub(rest.p).normalize();
        const restDorsal=hand.D.clone().addScaledVector(restDir,-hand.D.dot(restDir)).normalize();
        const restLat=new V3().crossVectors(restDorsal,restDir).normalize();
        const delta=frameQuat(dir,lateral).multiply(frameQuat(restDir,restLat).invert());
        const desired=rq.clone().multiply(delta).multiply(rest.q);
        const parentQ=bone.parent.getWorldQuaternion(new THREE.Quaternion());
        bone.quaternion.copy(parentQ.invert().multiply(desired));
        bone.updateMatrixWorld(true);
      }
    });
  }

  function naturalPoseSlap(view, o, fit, scale) {
    const hand = right, G = XBassStage33.geo, dpr = view.dpr || 1;
    const t = (o && o.t) || 0;
    const note = o && o.note;
    const playing = !!(o && o.playing && note && !note.rest);
    const ys = G.syT || [148, 192, 236, 281];
    const low = Math.max(0, ys.length - 4);
    const string = note && !note.rest ? clamp(note.string | 0, 0, ys.length - 1) : low;
    const pop = playing && string >= low + 2;
    const strikeString = pop ? low : clamp(string, low, Math.min(low + 1, ys.length - 1));

    const clip = fit.clip || [0, 0, host.clientWidth, host.clientHeight];
    const rightEdge = clip[0] + clip[2];
    const desired = stageToWorld(fit, dpr, 1215, ys[strikeString], host.clientWidth, host.clientHeight);

    const beat = (o && o.beat) || .5;
    let phase = 0;
    if (note && typeof note.t === "number") phase = clamp((t - note.t) / Math.max(.2, beat), 0, 1);
    else if (playing) phase = (t / beat) % 1;
    const rebound = playing ? Math.sin(Math.min(1, phase) * Math.PI) : 0;

    const S = tune.slap || {};
    if(view.landscapeSplit && !S.scale){
      // Larger playing hand, with the whole hand contained in the body panel.
      scale=clip[3]*6.45;
      hand.root.scale.setScalar(scale);
      hand.root.updateMatrixWorld(true);
    }

    /* The elbow anchors the upper forearm. Slap and pop come from a relaxed
       rotation of the forearm, like turning a doorknob. */
    const angle = (S.angle != null ? S.angle : 0) - rebound*.025;
    const roll = (S.roll != null ? S.roll : 0) + (pop ? .06 : 0) + rebound*.08;
    const Fw = vec(Math.cos(angle), Math.sin(angle), S.depth != null ? S.depth : 0).normalize();
    const Tw = vec(-Math.sin(angle), Math.cos(angle), 0).normalize();
    Tw.applyAxisAngle(Fw, roll);
    orientNatural(hand, Fw, Tw);

    // Smoothly extend and retract the popping finger without opening the fist.
    const popAmount=pop ? Math.sin(Math.min(1,phase)*Math.PI*.85+.15) : 0;
    const popPull=0;
    const fistAngles=[
      [1.15,2.65,3.85],
      [1.18,2.70,3.90],
      [1.22,2.73,3.93],
      [1.25,2.76,3.96]
    ].map(v=>v.slice());
    if(pop){
      const pi=string>=low+3?1:0;
      const hook=[.55,1.65,2.65];
      fistAngles[pi]=fistAngles[pi].map((v,j)=>v+(hook[j]-v)*popAmount);
    }
    poseSlapHook(hand,S.worldCurl||{
      gather:.45,forward:[1,0,.1],palm:[0,-.30,-.95],angles:fistAngles
    },popPull);
    poseNaturalThumb(hand,S.thumb || [
      [.88,.40,.12],[.96,.22,.10],[.98,.12,.06]
    ]);

    {
      const thumbWorld=S.thumbWorld||[[.90,.40,.02],[.48,.86,.12],[.28,.95,.12]];
      const rq=hand.root.getWorldQuaternion(new THREE.Quaternion()),inv=rq.clone().invert();
      const c=CHAINS.thumb;
      const restD=hand.D.clone().multiplyScalar(.65).addScaledVector(hand.T,.75).normalize();
      for(let j=0;j<3;j++){
        const name=c[j],bone=hand.bones[name],rest=hand.rest[name];
        const restDir=hand.rest[c[j+1]].p.clone().sub(rest.p).normalize();
        const rd=restD.clone().addScaledVector(restDir,-restD.dot(restDir)).normalize();
        const dir=vec(...thumbWorld[j]).normalize().applyQuaternion(inv);
        const nd=vec(...(S.thumbNail||[-.3,0,1])).normalize().applyQuaternion(inv);
        nd.addScaledVector(dir,-nd.dot(dir)).normalize();
        const delta=frameQuat(dir,new V3().crossVectors(nd,dir)).multiply(
          frameQuat(restDir,new V3().crossVectors(rd,restDir)).invert());
        const desired=rq.clone().multiply(delta).multiply(rest.q);
        bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(desired));
        bone.updateMatrixWorld(true);
      }
    }

    /* The side of the extended thumb rests along the E/A string,
       between the neck pickup and the end of the fretboard. */
    const proximal=worldOf(hand.bones["thumb-phalanx-proximal"]);
    const distal=worldOf(hand.bones["thumb-phalanx-distal"]);
    const thumbTip=worldOf(hand.bones["thumb-tip"]);
    const knuckle=proximal.clone().lerp(distal,.85);
    const contactX=Math.min(desired.cssX,rightEdge-clip[2]*.22);
    const contact={x:contactX-host.clientWidth/2,y:desired.y};

    // Keep the ready thumb near the upper strings while retaining the selected slap string.
    const upper=stageToWorld(fit,dpr,1215,ys[low],host.clientWidth,host.clientHeight);
    const contactY=view.landscapeSplit ? upper.y+(desired.y-upper.y)*.65 : desired.y;
    hand.root.position.x+=contact.x-knuckle.x;
    hand.root.position.y+=contactY+rebound*3*desired.px-knuckle.y;
    hand.root.position.z+=55-knuckle.z;
    hand.root.updateMatrixWorld(true);

    {
      // Contain every fingertip and the wrist within the upper panel.
      let minY=Infinity,maxY=-Infinity,maxX=-Infinity;
      Object.values(CHAINS).flat().concat(["wrist"]).forEach(n=>{
        const b=hand.bones[n];if(!b)return;
        const q=worldOf(b),cy=host.clientHeight/2-q.y;
        minY=Math.min(minY,cy);maxY=Math.max(maxY,cy);
        maxX=Math.max(maxX,q.x+host.clientWidth/2);
      });
      const margin=scale*.009+2;
      let shift=0;
      if(maxY+margin>clip[1]+clip[3])shift=clip[1]+clip[3]-(maxY+margin);
      if(minY+shift-margin<clip[1])shift=clip[1]+margin-minY;
      hand.root.position.y-=shift;
      if(maxX+margin>rightEdge)hand.root.position.x-=maxX+margin-rightEdge;
      hand.root.updateMatrixWorld(true);
    }

    finishNaturalHand(hand,scale);
    if(view.landscapeSplit){
      // A short forearm leads slightly downward to a visible elbow.
      const armAngle=(S.armAngle != null ? S.armAngle : -.015)-rebound*.025;
      const delta=armAngle-angle;
      const rot=new THREE.Quaternion().setFromAxisAngle(vec(0,0,1),delta);
      const pivot=worldOf(hand.bones.wrist);
      [hand.forearm,hand.cuff].forEach(m=>{
        m.position.sub(pivot).applyQuaternion(rot).add(pivot);
        m.quaternion.premultiply(rot);
        m.updateMatrixWorld(true);
      });
    }
    placePick(scale,false);
    window.__handDbg=window.__handDbg||{};
    window.__handDbg.right={scale:scale,slap:true,pop:pop,contact:contact,strikeString:strikeString};
  }

  /* Continuous right arm: wrist -> shorter forearm -> rounded elbow -> upper arm. */
  function updateBentRightArm(view,o) {
    const hand=right;
    if(!hand || !hand.forearm || !hand.wristSize)return;
    const m=hand.forearm,ws=hand.wristSize;
    const fit=panelFit(view,"top");
    if(!fit)return;
    const slap=!!(o&&o.slap&&!o.pick);
    const scale=Math.abs(hand.root.scale.x);
    const sides=40,rings=120;
    if(!hand.bentArm){
      const geo=new THREE.BufferGeometry();
      const count=(rings+1)*(sides+1);
      const pos=new Float32Array(count*3),cols=new Float32Array(count*3);
      const tat=new Float32Array(count*4),indices=[];
      const color=new THREE.Color(0xd49b79);
      for(let r=0;r<=rings;r++)for(let k=0;k<=sides;k++){
        const i=r*(sides+1)+k,a=k/sides*Math.PI*2;
        cols[i*3]=color.r;cols[i*3+1]=color.g;cols[i*3+2]=color.b;
        tat[i*4]=.5+Math.cos(a)*ws.t/.075;
        tat[i*4+1]=.5;
        tat[i*4+2]=Math.sin(a);
        tat[i*4+3]=1;
      }
      for(let r=0;r<rings;r++)for(let k=0;k<sides;k++){
        const a=r*(sides+1)+k,b=a+sides+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
      geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
      geo.setAttribute("color",new THREE.BufferAttribute(cols,3));
      geo.setAttribute("tatCoord",new THREE.BufferAttribute(tat,4));
      geo.setAttribute("thumbMask",new THREE.Float32BufferAttribute(new Float32Array(count),1));
      geo.setAttribute("wristAlong",new THREE.Float32BufferAttribute(new Float32Array(count).fill(1),1));
      geo.setIndex(indices);
      m.geometry.dispose();
      m.geometry=geo;
      hand.bentArm=true;
    }

    m.updateMatrixWorld(true);
    const wrist=m.localToWorld(vec(ws.ct,0,ws.cd));
    const initial=m.localToWorld(vec(ws.ct,1,ws.cd)).sub(wrist);
    const initial2=vec(initial.x,initial.y,0).normalize();
    const clip=fit.clip||[0,0,host.clientWidth,host.clientHeight];
    const topY=host.clientHeight/2-clip[1];
    const bottomY=host.clientHeight/2-(clip[1]+clip[3]);

    let fore=initial2.clone();
    let length=tune.forearmLength||.225;
    if(!slap){
      // Fingerstyle: continue the wrist upward-left, curving gradually toward
      // the elbow so the wrist does not kink.
      fore=vec(-.985,-.17,0).normalize();
      length=tune.fingerForearmLength||.20;
    }

    // Keep the elbow inside the panel without stretching the forearm.
    let elbow=wrist.clone().addScaledVector(fore,length*scale);
    const margin=scale*.039;
    if(elbow.y<bottomY+margin){
      const dy=bottomY+margin-wrist.y;
      const L=length*scale;
      const yy=clamp(dy,-L*.8,L*.8);
      fore=vec(-Math.sqrt(1-(yy/L)*(yy/L)),yy/L,0);
      elbow=wrist.clone().addScaledVector(fore,L);
    }
    if(elbow.y>topY-margin){
      const dy=topY-margin-wrist.y;
      const L=length*scale;
      const yy=clamp(dy,-L*.8,L*.8);
      fore=vec(-Math.sqrt(1-(yy/L)*(yy/L)),yy/L,0);
      elbow=wrist.clone().addScaledVector(fore,L);
    }

    const upper=vec(tune.upperArmX != null ? tune.upperArmX : -.72,1,0).normalize();
    const bendRadius=.043;
    const L=length;
    const before=wrist.clone().addScaledVector(fore,(L-bendRadius)*scale);
    const after=elbow.clone().addScaledVector(upper,bendRadius*scale);
    const total=1.25;

    let fingerCurve=null;
    function centerAt(dist){
      if(fingerCurve)return fingerCurve(dist);
      if(dist<=L-bendRadius)return wrist.clone().addScaledVector(fore,dist*scale);
      if(dist<L+bendRadius){
        const u=(dist-(L-bendRadius))/(2*bendRadius);
        return before.clone().multiplyScalar((1-u)*(1-u))
          .addScaledVector(elbow,2*(1-u)*u)
          .addScaledVector(after,u*u);
      }
      return after.clone().addScaledVector(upper,(dist-L-bendRadius)*scale);
    }

    if(!slap){
      // Fingerstyle: continue straight from the vertical hand toward the
      // upper-left edge, keeping the wrist relaxed and continuous.
      const startDir=initial2.clone();
      const fingerElbow=wrist.clone().addScaledVector(startDir,scale*.20);
      const fingerUpper=vec(-.72,1,0).normalize();
      fingerCurve=(dist)=>{
        if(dist<=.16)return wrist.clone().addScaledVector(startDir,dist*scale);
        const p0=wrist.clone().addScaledVector(startDir,scale*.16);
        const p2=fingerElbow.clone().addScaledVector(fingerUpper,scale*.04);
        if(dist<.24){
          const u=(dist-.16)/.08,v=1-u;
          return p0.multiplyScalar(v*v).addScaledVector(fingerElbow,2*v*u).addScaledVector(p2,u*u);
        }
        return p2.addScaledVector(fingerUpper,(dist-.24)*scale);
      };
      elbow.copy(fingerElbow);
    }

    // Preserve the original wrist cross-section and blend into the bent arm.
    const axisX=m.localToWorld(vec(ws.ct+1,0,ws.cd)).sub(wrist).normalize();
    const axisZ=m.localToWorld(vec(ws.ct,0,ws.cd+1)).sub(wrist).normalize();
    const geo=m.geometry,P=geo.attributes.position,T=geo.attributes.tatCoord;
    for(let r=0;r<=rings;r++){
      // More rings near the wrist and elbow.
      const u=r/rings;
      const dist=r===0?-.004:(u<.75?(u/.75)*.48:.48+(u-.75)/.25*(total-.48));
      const c=centerAt(dist);
      const tangent=centerAt(dist+.002).sub(centerAt(dist-.002)).normalize();

      // Blend the first few centimeters from the wrist into the forearm direction.
      let center=c.clone();
      const wristBlend=clamp(dist/(slap?.055:.10),0,1);
      const wb=wristBlend*wristBlend*(3-2*wristBlend);
      const straight=m.localToWorld(vec(ws.ct,dist,ws.cd));
      if(dist<.055)center=straight.clone().lerp(c,wb);

      let tx=axisX.clone().addScaledVector(tangent,-axisX.dot(tangent));
      if(tx.lengthSq()<1e-5)tx=vec(-tangent.y,tangent.x,0);
      tx.normalize();
      // Use a stable screen-plane normal for the arm width.
      let lateral=vec(-tangent.y,tangent.x,0).normalize();
      if(lateral.dot(axisX)<0)lateral.negate();
      const dorsal=vec(0,0,1);
      if(axisZ.z<0)dorsal.z=-1;

      const grow=Math.max(0,dist);
      const muscle=1-Math.exp(-grow/.105);
      let rt=ws.t*(1+.025*Math.min(1,grow/.025))+.021*muscle;
      let rd=ws.d*(1+.025*Math.min(1,grow/.025))+.014*muscle;
      const elbowBump=Math.exp(-Math.pow((dist-L)/.027,2));
      rt+=.0025*elbowBump;
      if(dist>L+.04){
        const upperGrow=clamp((dist-L-.04)/.12,0,1);
        rt+=.004*upperGrow;
        rd+=.003*upperGrow;
      }
      // Match the original wrist exactly at its seam.
      const xAxis=axisX.clone().lerp(lateral,wb).normalize();
      const zAxis=axisZ.clone().lerp(dorsal,wb).normalize();
      if(!slap){
        const a0=Math.atan2(initial2.y,initial2.x);
        const a1=Math.atan2(tangent.y,tangent.x);
        let da=a1-a0;
        while(da>Math.PI)da-=Math.PI*2;
        while(da<-Math.PI)da+=Math.PI*2;
        const turn=new THREE.Quaternion().setFromAxisAngle(vec(0,0,1),da);
        xAxis.copy(axisX).applyQuaternion(turn);
        zAxis.copy(axisZ).applyQuaternion(turn);
        center.copy(c);
        if(dist<.025){
          const f=clamp(dist/.025,0,1);
          center.copy(straight).lerp(c,f*f*(3-2*f));
        }
      }
      for(let k=0;k<=sides;k++){
        const a=k/sides*Math.PI*2,i=r*(sides+1)+k;
        const world=center.clone()
          .addScaledVector(xAxis,Math.cos(a)*rt*m.scale.x)
          .addScaledVector(zAxis,Math.sin(a)*rd*m.scale.z);
        const local=m.worldToLocal(world);
        P.setXYZ(i,local.x,local.y,local.z);
        T.setY(i,.5-(dist-.095)/.085);
      }
    }
    P.needsUpdate=true;T.needsUpdate=true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    // The wristband follows the first part of the forearm.
    const cuff=hand.cuff;
    const cuffDir=centerAt(.035).sub(wrist).normalize();
    const originalDir=initial.clone().normalize();
    const blendDir=slap?originalDir.clone().lerp(cuffDir,.5).normalize():originalDir.clone();
    const rot=new THREE.Quaternion().setFromUnitVectors(originalDir,blendDir);
    const pivot=worldOf(hand.bones.wrist);
    cuff.position.sub(pivot).applyQuaternion(rot).add(pivot);
    cuff.quaternion.premultiply(rot);
    cuff.updateMatrixWorld(true);

    window.__handDbg=window.__handDbg||{};
    window.__handDbg.arm={
      wrist:[wrist.x+host.clientWidth/2,host.clientHeight/2-wrist.y],
      elbow:[elbow.x+host.clientWidth/2,host.clientHeight/2-elbow.y],
      length:length
    };
  }

  function parseRadianceHdr(buffer) {
    const bytes = new Uint8Array(buffer);
    let pos = 0;
    const line = () => {
      let s = "";
      while (pos < bytes.length) {
        const c = bytes[pos++];
        if (c === 10) break;
        if (c !== 13) s += String.fromCharCode(c);
      }
      return s;
    };
    if (line().indexOf("#?") !== 0) throw new Error("hdr");
    let format = "";
    for (;;) {
      const row = line();
      if (!row) break;
      if (row.indexOf("FORMAT=") === 0) format = row.slice(7);
    }
    if (format !== "32-bit_rle_rgbe") throw new Error("hdr format");
    const dim = line().trim().split(/\s+/);
    if (dim[0] !== "-Y" || dim[2] !== "+X") throw new Error("hdr dim");
    const height = +dim[1], width = +dim[3];
    const rgba = new Float32Array(width * height * 4);
    const scan = new Uint8Array(width * 4);
    const put = (x, y, r, g, b, e) => {
      const f = e ? Math.pow(2, e - 136) : 0;
      const i = ((height - 1 - y) * width + x) * 4;
      rgba[i] = r * f; rgba[i + 1] = g * f; rgba[i + 2] = b * f; rgba[i + 3] = 1;
    };
    for (let y = 0; y < height; y++) {
      if (bytes[pos] === 2 && bytes[pos + 1] === 2 && ((bytes[pos + 2] << 8) | bytes[pos + 3]) === width) {
        pos += 4;
        for (let ch = 0; ch < 4; ch++) {
          let x = 0;
          while (x < width) {
            let count = bytes[pos++];
            if (count > 128) {
              count -= 128;
              const val = bytes[pos++];
              for (let k = 0; k < count; k++) scan[(x++) * 4 + ch] = val;
            } else {
              for (let k = 0; k < count; k++) scan[(x++) * 4 + ch] = bytes[pos++];
            }
          }
        }
        for (let x = 0; x < width; x++) put(x, y, scan[x * 4], scan[x * 4 + 1], scan[x * 4 + 2], scan[x * 4 + 3]);
      } else {
        for (let x = 0; x < width; x++) {
          put(x, y, bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
          pos += 4;
        }
      }
    }
    const tex = new THREE.DataTexture(rgba, width, height, THREE.RGBAFormat, THREE.FloatType);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.LinearSRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  function applyEnvironment(tex, intensity) {
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromEquirectangular(tex).texture;
    if (scene.environment) scene.environment.dispose();
    scene.environment = env;
    scene.environmentIntensity = intensity;
    pm.dispose();
  }

  function setupStudioEnvironment() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#d9dee6");
    g.addColorStop(.35, "#777f8b");
    g.addColorStop(.55, "#20242b");
    g.addColorStop(1, "#454047");
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    const box = (cx, cy, w, h, color) => {
      x.save(); x.filter = "blur(12px)"; x.fillStyle = color;
      x.fillRect(cx - w / 2, cy - h / 2, w, h); x.restore();
    };
    box(120, 75, 100, 85, "#ffffff");
    box(355, 90, 65, 120, "#e8efff");
    box(255, 35, 150, 30, "#fff1e8");
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    applyEnvironment(tex, 0.72);
    tex.dispose();
    fetch("assets/env/studio_sky_1k.hdr?v=5.4.2").then((r) => r.arrayBuffer()).then((buf) => {
      const hdr = parseRadianceHdr(buf);
      applyEnvironment(hdr, 0.78);
      hdr.dispose();
    }).catch(() => {});
  }

  window.__p2 = () => ({left,right,scene,camera,host,renderer});
  window.__previewDebug = function () {
    const out = {};
    [left, right].forEach(h => {
      if (!h || !h.F) return;
      const q = h.root.getWorldQuaternion(new THREE.Quaternion());
      const bones = {};
      ["wrist", ...Object.values(CHAINS).flat()].forEach(n => {
        const p = worldOf(h.bones[n]);
        bones[n] = [+(p.x + host.clientWidth / 2).toFixed(1), +(host.clientHeight / 2 - p.y).toFixed(1), +p.z.toFixed(1)];
      });
      out[h.side] = {
        dorsal: h.D.clone().applyQuaternion(q).toArray().map(v => +v.toFixed(3)),
        forward: h.F.clone().applyQuaternion(q).toArray().map(v => +v.toFixed(3)),
        wristSize: h.wristSize,
        vertices: h.mesh && h.mesh.geometry.attributes.position.count,
        bones: bones
      };
    });
    return out;
  };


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
      [left, right].forEach(h => {
        if (h && h.femaleNails) h.femaleNails.forEach(n => { n.visible = false; });
        if (h && h.naturalNails) h.naturalNails.forEach(n => { n.visible = false; });
      });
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
    updateCustomization(left);
    updateCustomization(right);
    naturalPoseLeft(view, o || view.last);
    naturalPoseRight(view, o || view.last);
    if (window.__handDbg && window.__handDbg.left) finishCustomization(left, window.__handDbg.left.scale);
    if (window.__handDbg && window.__handDbg.right) finishCustomization(right, window.__handDbg.right.scale);
    updateBentRightArm(view, o || view.last);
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
