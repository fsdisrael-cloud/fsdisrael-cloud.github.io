/* X-BASS 5.0.9: larger plucking hand, fingers above the strings, sealed wrists, visible fretting thumb, natural nails. */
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
  let skinMat = null, nailMat = null, knuckleMat = null, cuffMat = null, keyLight = null;
  let shadowBody = null, shadowNeck = null;
  let pluckRing = null, pluckGlow = null, fretHalo = null, fretCore = null, pickMesh = null;
  let stringGroup = null, stringMeshes = [];
  let lastNoteKey = "", lastOnsetT = -1e9;
  const restQ = { left: {}, right: {} };
  const FRETBOARD_TOP_Y = 4;
  const STRING_PLANE_Z = 18;
  const HAND_CLEAR_Z = 38;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function makeSkinTexture() {
    const S = 1024;
    const c = document.createElement("canvas");
    c.width = S; c.height = S;
    const x = c.getContext("2d");
    x.fillStyle = "#e0b094";
    x.fillRect(0, 0, S, S);
    let sd = 19;
    const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 160; i++) {
      const px = rnd() * S, py = rnd() * S, r = 28 + rnd() * 120;
      const g = x.createRadialGradient(px, py, 2, px, py, r);
      const warm = rnd() > 0.42;
      g.addColorStop(0, warm ? "rgba(198,112,88,0.30)" : "rgba(246,206,180,0.26)");
      g.addColorStop(1, "rgba(224,176,148,0)");
      x.fillStyle = g;
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    for (let i = 0; i < 14000; i++) {
      const px = rnd() * S, py = rnd() * S;
      x.fillStyle = rnd() > 0.5 ? "rgba(150,88,70,0.14)" : "rgba(255,232,214,0.15)";
      x.fillRect(px, py, 1.15, 1.15);
    }
    for (let i = 0; i < 48; i++) {
      const px = rnd() * S, py = rnd() * S;
      x.strokeStyle = "rgba(176,108,86,0.11)";
      x.lineWidth = 1.2;
      x.beginPath();
      x.arc(px, py, 8 + rnd() * 16, 0.2, 2.4);
      x.stroke();
    }
    /* Soft tendon ridges and knuckle wells so the normal/bump map reads as living skin. */
    for (let i = 0; i < 14; i++) {
      const x0 = 40 + i * 70;
      x.strokeStyle = "rgba(168,96,78,0.14)";
      x.lineWidth = 9;
      x.beginPath();
      x.moveTo(x0, 40);
      x.bezierCurveTo(x0 + 14, 340, x0 - 10, 680, x0 + 8, 1000);
      x.stroke();
      x.strokeStyle = "rgba(255,226,206,0.11)";
      x.lineWidth = 2.6;
      x.beginPath();
      x.moveTo(x0 + 5, 46);
      x.bezierCurveTo(x0 + 16, 346, x0 - 6, 686, x0 + 10, 996);
      x.stroke();
    }
    for (let i = 0; i < 20; i++) {
      const px = 90 + (i % 5) * 180, py = 120 + Math.floor(i / 5) * 220;
      const g = x.createRadialGradient(px, py, 3, px, py, 36);
      g.addColorStop(0, "rgba(168,92,74,0.26)");
      g.addColorStop(1, "rgba(224,176,148,0)");
      x.fillStyle = g;
      x.beginPath(); x.arc(px, py, 36, 0, Math.PI * 2); x.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.2, 2.2);
    tex.anisotropy = 8;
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
    tex.repeat.set(2.2, 2.2);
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
    tex.repeat.set(2.2, 2.2);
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
      bumpScale: 0.034,
      normalMap: nrm,
      normalScale: new THREE.Vector2(0.78, 0.78),
      roughnessMap: rough,
      roughness: 0.52,
      metalness: 0.0,
      sheen: 0.28,
      sheenRoughness: 0.52,
      sheenColor: new THREE.Color(0xffd5c2),
      clearcoat: 0.12,
      clearcoatRoughness: 0.58,
      ior: 1.4,
      reflectivity: 0.22
    });
  }

  function makeNail() {
    return new THREE.MeshPhysicalMaterial({
      color: 0xf3d2c4,
      roughness: 0.18,
      metalness: 0.0,
      clearcoat: 0.62,
      clearcoatRoughness: 0.16,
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
        color: 0xf7e6dc,
        roughness: 0.28,
        metalness: 0,
        clearcoat: 0.22,
        transparent: true,
        opacity: 0.78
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
    /* Wrist-end radius is smaller so the forearm tapers into the wrist pivot instead of a hard cylinder step. */
    const geo = THREE.CylinderGeometry
      ? new THREE.CylinderGeometry(0.0235, 0.0315, 0.24, 32, 8, false)
      : new THREE.CylinderGeometry(0.026, 0.03, 0.22, 28, 6, false);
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
      color: 0x14161a,
      roughness: 0.82,
      metalness: 0.06,
      clearcoat: 0.08,
      clearcoatRoughness: 0.7,
      sheen: 0.12,
      sheenColor: new THREE.Color(0x2a2e34)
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
    const geo = THREE.TorusGeometry
      ? new THREE.TorusGeometry(1, 0.28, 12, 28)
      : new THREE.CylinderGeometry(1.08, 1.08, 0.42, 24, 1, true);
    const mesh = new THREE.Mesh(geo, cuffMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = side + "-cuff";
    mesh.userData.side = side;
    mesh.userData.torus = !!THREE.TorusGeometry;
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
    if (mesh.userData.side === "right") dir.x += Math.abs(dir.y) * 0.42;
    if (mesh.userData.side === "left") dir.x -= Math.abs(dir.y) * 0.04;
    dir.normalize();
    return { wrist: wrist, knuckle: knuckle, dir: dir };
  }

  function aimForearm(mesh, bones, scale) {
    if (!mesh || !bones || !bones.wrist) return;
    const aim = wristDir(mesh, bones);
    const len = Math.max(96, 0.28 * scale);
    const thick = scale * 0.96;
    if (mesh.userData.tapered) {
      mesh.scale.set(thick, len / 0.22, thick);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim.dir);
      /* Seat the narrow wrist end just inside the joint so SLAP rotation never opens a cylindrical gap. */
      mesh.position.copy(aim.wrist).addScaledVector(aim.dir, len * 0.46);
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
    const r = Math.max(11.5, 0.0238 * scale);
    mesh.visible = true;
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim.dir);
    mesh.position.copy(aim.wrist).addScaledVector(intoPalm, r * 0.08);
    mesh.scale.set(r * 1.18, r * 1.12, r * 1.08);
  }

  function aimWristPlug(mesh, bones, scale) {
    if (!mesh || !bones || !bones.wrist) return;
    const aim = wristDir(mesh, bones);
    const r = Math.max(13.2, 0.0274 * scale);
    mesh.visible = true;
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim.dir);
    mesh.position.copy(aim.wrist).addScaledVector(aim.dir, r * 0.02);
    mesh.position.z += r * 0.18;
    mesh.scale.set(r * 1.38, r * 1.12, r * 1.32);
  }

  function aimWristCuff(mesh, bones, scale) {
    if (!mesh || !bones || !bones.wrist) return;
    const aim = wristDir(mesh, bones);
    const r = Math.max(12.4, 0.0256 * scale);
    mesh.visible = true;
    mesh.position.copy(aim.wrist).addScaledVector(aim.dir, r * 0.22);
    if (mesh.userData.torus) {
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), aim.dir);
      mesh.scale.set(r * 1.02, r * 1.02, r * 0.92);
    } else {
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim.dir);
      mesh.scale.set(r * 1.04, r * 0.42, r * 1.04);
    }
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
      new THREE.ShadowMaterial({ opacity: 0.46, transparent: true })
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
      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
      camera.position.set(0, 0, 400);
      scene.add(new THREE.AmbientLight(0xffe2d0, 0.34));
      const hemi = new THREE.HemisphereLight(0xfff0e4, 0x3a241c, 0.32);
      scene.add(hemi);
      keyLight = new THREE.DirectionalLight(0xffe0c4, 1.88);
      keyLight.position.set(-120, 190, 250);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 900;
      keyLight.shadow.camera.left = -460;
      keyLight.shadow.camera.right = 460;
      keyLight.shadow.camera.top = 460;
      keyLight.shadow.camera.bottom = -460;
      keyLight.shadow.bias = -0.0008;
      keyLight.shadow.radius = 3.5;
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
      skinMat = makeSkin();
      nailMat = makeNail();
      knuckleMat = makeKnuckle();
      cuffMat = makeCuffMat();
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
      loader.loadAsync("assets/hands/left.glb?v=5.0.9"),
      loader.loadAsync("assets/hands/right.glb?v=5.0.9")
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
      const len = Math.max(4.6, 0.0092 * (scale || 900));
      const wid = len * 0.58;
      const thick = len * 0.18;
      nail.visible = true;
      nail.position.copy(a).lerp(b, 0.64).addScaledVector(up, thick * 2.4 + 3.2);
      const m = new THREE.Matrix4().makeBasis(side, dir, up);
      nail.quaternion.setFromRotationMatrix(m);
      nail.scale.set(wid, len, thick);
      const lunula = nail.userData.lunula;
      if (lunula) {
        lunula.position.set(0, -0.42, 0.18);
        lunula.scale.set(0.62, 0.28, 0.55);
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
    if (model === "fender") return { x: 902, y: (XBassStage33.geo.pickTop || 107) - 8 };
    if (model === "rick") return { x: 1158, y: (XBassStage33.geo.pickTop || 107) - 4 };
    if (model === "ibanez") return { x: 1158, y: (XBassStage33.geo.pickTop || 107) - 2 };
    return { x: 980, y: (XBassStage33.geo.pickTop || 107) - 6 };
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
      mesh.visible = true;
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
    const press = pose.press != null ? pose.press : (shape.press | 0);
    const frets = pose.frets || shape.frets || [1, 2, 3, 4];
    const string = pose.string != null ? pose.string : (shape.string | 0);
    const pressFret = frets[clamp(press, 0, 3)] || frets[0] || 1;
    const px = XBassStage33.pressX(pressFret > 0 ? pressFret : 1);
    const sy = view.BOT + G.syB[clamp(string, 0, G.syB.length - 1)];
    const tip = stageToWorld(fit, dpr, px, sy, hostW, hostH);
    const fretSpan = Math.abs(XBassStage33.pressX(4) - XBassStage33.pressX(1)) * tip.px;
    const neckPx = (G.boardBotB - G.boardTopB) * tip.px;
    const portrait = !!(view.portraitSplit || (hostH > hostW + 8));
    let scale = Math.max(fretSpan * 5.6, neckPx * 7.2, 920 * tip.px);
    /* Portrait neck zoom made the claw so large the pressing pad missed the fret glow. */
    if (portrait) scale = Math.min(scale, Math.max(fretSpan * 4.8, neckPx * 4.4, 700 * tip.px));
    const pressIdx = press >= 0 ? press : 0;

    resetPose("left", left.bones);
    const still = !!(pose.still || (o && o.rest));
    FINGERS.forEach((finger, i) => {
      const active = i === pressIdx;
      /* Arched bassist claw: proximal, intermediate, and distal joints curl toward the fretboard. */
      const prox = still ? (active ? 0.72 : 0.58) : (active ? 0.82 : 0.68);
      const mid = still ? (active ? 0.92 : 0.76) : (active ? 1.04 : 0.86);
      const dist = still ? (active ? 0.44 : 0.34) : (active ? 0.52 : 0.40);
      curlFinger(left.bones, finger, left.sign, prox, mid, dist);
      const chain = CHAINS[finger];
      if (left.bones[chain[0]]) left.bones[chain[0]].rotateX(left.sign * (active ? 0.16 : 0.12));
      if (left.bones[chain[1]]) left.bones[chain[1]].rotateZ((i - 1.5) * 0.038);
    });
    /* Authentic bassist grip: thumb wraps the back/top edge of the neck so the pad and knuckle peek over the top. */
    curlFinger(left.bones, "thumb", left.sign, 0.18, 0.12, 0);
    if (left.bones["thumb-metacarpal"]) {
      left.bones["thumb-metacarpal"].rotateZ(1.35);
      left.bones["thumb-metacarpal"].rotateX(left.sign * -0.72);
      left.bones["thumb-metacarpal"].rotateY(-0.12);
    }
    if (left.bones["thumb-phalanx-proximal"]) {
      left.bones["thumb-phalanx-proximal"].rotateZ(0.36);
      left.bones["thumb-phalanx-proximal"].rotateX(left.sign * -0.22);
      left.bones["thumb-phalanx-proximal"].rotateY(0.08);
    }
    if (left.bones["thumb-phalanx-distal"]) {
      left.bones["thumb-phalanx-distal"].rotateX(left.sign * 0.10);
      left.bones["thumb-phalanx-distal"].rotateZ(0.06);
    }

    left.root.scale.setScalar(scale);
    /* Back of the left hand faces the viewer, with enough tilt that the arched claw reads in silhouette. */
    left.root.rotation.set(0.16, Math.PI / 2, Math.PI);
    left.root.position.set(tip.x, tip.y - neckPx * 0.55, 22);
    left.root.updateMatrixWorld(true);

    const tipBone = left.bones[CHAINS[FINGERS[pressIdx]][4]];
    if (tipBone) {
      const wp = worldOf(tipBone);
      left.root.position.x += tip.x - wp.x;
      left.root.position.y += tip.y - wp.y;
      /* Seat the visual pad on the fret marker so the glow sits under the fingertip. */
      left.root.position.x += portrait ? 0 : 2;
      left.root.position.y += portrait ? 0 : 0;
      /* Keep the pressing pad in front of the strings so the fingertip never sinks under the steel. */
      left.root.position.z += HAND_CLEAR_Z - wp.z;
      left.root.updateMatrixWorld(true);
    }
    liftAboveStrings(left);
    left.root.visible = true;
    aimForearm(left.forearm, left.bones, scale);
    aimWristBlend(left.wristBlend, left.bones, scale);
    aimWristPlug(left.wristPlug, left.bones, scale);
    aimWristCuff(left.cuff, left.bones, scale);
    syncNails(left, scale);
    syncKnuckles(left, scale);
    window.__handDbg = window.__handDbg || {};
    window.__handDbg.left = { tip: tip, scale: scale, px: tip.px, pressIdx: pressIdx, pxStage: px, sy: sy };
    if (tipBone) {
      const wp = worldOf(tipBone);
      window.__handDbg.left.tipWorld = { x: wp.x, y: wp.y, z: wp.z };
    }
    const thumbTip = left.bones["thumb-tip"];
    const wristB = left.bones.wrist;
    if (thumbTip) window.__handDbg.left.thumbTip = worldOf(thumbTip);
    if (wristB) window.__handDbg.left.wrist = worldOf(wristB);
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
    /* Keep the larger right hand inside portrait by easing the old 18% left shift. */
    const shiftX = portrait ? hostW * 0.10 : 0;
    const anchor = pickupAnchor();
    const thumb = stageToWorld(fit, dpr, anchor.x, anchor.y, hostW, hostH);
    thumb.x -= shiftX;
    const strY = G.syT[clamp(string, 0, G.syT.length - 1)];
    const pluckX = anchor.x + (window.XBassHead38 && XBassHead38.model() !== "fender" ? -70 : 146);
    const pluck = stageToWorld(fit, dpr, pluckX, strY, hostW, hostH);
    pluck.x -= shiftX;
    const bodyPx = 90 * thumb.px;
    /* 5.0.9: +38% over 5.0.8 so the plucking hand fills the top close-up over the P-bass pickup. */
    const scale = Math.max(1280 * thumb.px, bodyPx * 11.8) * 1.35 * 1.38;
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
      curlFinger(right.bones, "middle", right.sign, 0.78, 0.64, 0.36);
      curlFinger(right.bones, "ring", right.sign, 0.88, 0.74, 0.42);
      curlFinger(right.bones, "pinky", right.sign, 0.94, 0.80, 0.46);
    } else {
      const hook = portrait ? 0.18 : 0;
      curlFinger(right.bones, "index", right.sign, (iStroke ? 0.92 + 0.12 * Math.abs(phase) : 0.78) + hook, (iStroke ? 0.78 : 0.66) + hook, 0.42 + hook * 0.4);
      curlFinger(right.bones, "middle", right.sign, (!iStroke && playing ? 0.92 + 0.12 * Math.abs(phase) : 0.80) + hook, (!iStroke && playing ? 0.78 : 0.68) + hook, 0.44 + hook * 0.4);
      curlFinger(right.bones, "ring", right.sign, 0.78, 0.68, 0.40);
      curlFinger(right.bones, "pinky", right.sign, 0.86, 0.74, 0.44);
      curlFinger(right.bones, "thumb", right.sign, 0.02, 0.01, 0);
    }
    if (right.bones["thumb-metacarpal"]) {
      right.bones["thumb-metacarpal"].rotateZ(pickMode ? -0.92 : slapMode ? -0.22 : -1.25);
      right.bones["thumb-metacarpal"].rotateX(pickMode ? 0.48 : slapMode ? 0.55 : 0.04);
      right.bones["thumb-metacarpal"].rotateY(pickMode ? 0.22 : slapMode ? 0.95 : 0.55);
    }
    if (right.bones["thumb-phalanx-proximal"]) {
      right.bones["thumb-phalanx-proximal"].rotateZ(pickMode ? -0.38 : slapMode ? 0.04 : -0.38);
      right.bones["thumb-phalanx-proximal"].rotateY(pickMode ? 0.30 : slapMode ? 0.22 : 0.12);
    }
    if (pickMode && right.bones["index-finger-phalanx-proximal"]) {
      right.bones["index-finger-phalanx-proximal"].rotateZ(-0.38);
      right.bones["index-finger-phalanx-proximal"].rotateY(0.34);
    }
    if (pickMode && right.bones["index-finger-phalanx-intermediate"]) {
      right.bones["index-finger-phalanx-intermediate"].rotateZ(-0.18);
      right.bones["index-finger-phalanx-intermediate"].rotateY(0.16);
    }

    /* Mirror the mesh so the visible plucking hand is a true right hand: thumb toward the neck/pickup,
       pinky toward the bridge, fingers ordered index → middle → ring → pinky. */
    right.root.scale.set(-scale, scale, scale);
    if (slapMode) right.root.rotation.set(1.02, -Math.PI / 2, 0.58);
    else if (pickMode) right.root.rotation.set(0.04, -Math.PI / 2, -0.02);
    else right.root.rotation.set(0.04, -Math.PI / 2, -0.02);
    right.root.position.set(thumb.x - 18, thumb.y + 36, 42);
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
        if (Math.abs(dy) > 4) {
          const finger = iStroke ? "index" : "middle";
          curlFinger(right.bones, finger, right.sign, dy > 0 ? -0.08 : 0.18, dy > 0 ? -0.04 : 0.12, 0.04);
          right.root.updateMatrixWorld(true);
        }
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
      anchor: anchor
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
    renderer.render(scene, camera);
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
  window.XBassHands3D = { frame: frame, ready: function () { return ready; } };
})();
