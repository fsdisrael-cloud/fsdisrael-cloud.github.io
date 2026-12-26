/* X-BASS 5.0.3: flush natural nails, seamless wrists, arched fretting claw, portrait pluck centering. */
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
  let skinMat = null, nailMat = null, knuckleMat = null, keyLight = null;
  let shadowBody = null, shadowNeck = null;
  const restQ = { left: {}, right: {} };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function makeSkinTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const x = c.getContext("2d");
    x.fillStyle = "#dfa88a";
    x.fillRect(0, 0, 512, 512);
    let sd = 19;
    const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 90; i++) {
      const px = rnd() * 512, py = rnd() * 512, r = 18 + rnd() * 70;
      const g = x.createRadialGradient(px, py, 2, px, py, r);
      const warm = rnd() > 0.45;
      g.addColorStop(0, warm ? "rgba(206,118,92,0.28)" : "rgba(242,196,168,0.24)");
      g.addColorStop(1, "rgba(223,168,138,0)");
      x.fillStyle = g;
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    for (let i = 0; i < 4200; i++) {
      const px = rnd() * 512, py = rnd() * 512;
      x.fillStyle = rnd() > 0.5 ? "rgba(156,92,72,0.16)" : "rgba(255,230,210,0.16)";
      x.fillRect(px, py, 1.1, 1.1);
    }
    for (let i = 0; i < 28; i++) {
      const px = rnd() * 512, py = rnd() * 512;
      x.strokeStyle = "rgba(176,108,86,0.10)";
      x.lineWidth = 1;
      x.beginPath();
      x.arc(px, py, 6 + rnd() * 10, 0.2, 2.4);
      x.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.4, 2.4);
    tex.anisotropy = 4;
    return tex;
  }

  function makeSkin() {
    const map = makeSkinTexture();
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: map,
      bumpMap: map,
      bumpScale: 0.018,
      roughness: 0.56,
      metalness: 0.0,
      sheen: 0.48,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xffc4a4),
      clearcoat: 0.09,
      clearcoatRoughness: 0.7,
      reflectivity: 0.22
    });
  }

  function makeNail() {
    return new THREE.MeshPhysicalMaterial({
      color: 0xe6bda6,
      roughness: 0.46,
      metalness: 0.0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42,
      sheen: 0.28,
      sheenColor: new THREE.Color(0xf0c8b4),
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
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
    });
  }

  function addNails(bones, side) {
    const nails = [];
    NAIL_BONES.forEach((name) => {
      const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), nailMat);
      nail.castShadow = false;
      nail.renderOrder = 2;
      nail.name = side + "-nail-" + name;
      nail.userData.tip = name.replace("phalanx-distal", "tip");
      nail.userData.distal = name;
      scene.add(nail);
      nails.push(nail);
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
    const geo = new THREE.CapsuleGeometry(0.026, 0.16, 8, 24);
    const mesh = new THREE.Mesh(geo, skinMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = side + "-forearm";
    mesh.userData.side = side;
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

  function aimForearm(mesh, bones, scale) {
    if (!mesh || !bones || !bones.wrist) return;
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
    const len = Math.max(96, 0.28 * scale);
    mesh.scale.set(scale * 0.96, len / 0.212, scale * 0.96);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    /* Capsule wrist cap sits inside the palm so the forearm flows off the body with no cut line. */
    const bury = mesh.userData.side === "left" ? 0.22 : 0.30;
    mesh.position.copy(wrist).addScaledVector(dir, len * bury);
    mesh.visible = true;
  }

  function aimWristBlend(mesh, bones, scale) {
    if (!mesh || !bones || !bones.wrist) return;
    const wrist = new THREE.Vector3();
    const knuckle = new THREE.Vector3();
    bones.wrist.getWorldPosition(wrist);
    const mid = bones["middle-finger-metacarpal"] || bones["index-finger-metacarpal"];
    if (mid) mid.getWorldPosition(knuckle);
    else knuckle.copy(wrist);
    const intoPalm = knuckle.clone().sub(wrist).normalize();
    const r = Math.max(11.5, 0.0238 * scale);
    mesh.visible = true;
    mesh.position.copy(wrist).addScaledVector(intoPalm, r * 0.22);
    mesh.scale.set(r * 1.12, r * 0.96, r * 0.90);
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
    mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 2);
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
      scene.add(new THREE.AmbientLight(0xffe2d0, 0.46));
      const hemi = new THREE.HemisphereLight(0xfff0e4, 0x3a241c, 0.38);
      scene.add(hemi);
      keyLight = new THREE.DirectionalLight(0xfff1e4, 1.62);
      keyLight.position.set(-90, 170, 240);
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
      const fill = new THREE.DirectionalLight(0xffd2b4, 0.62);
      fill.position.set(150, 30, 170);
      scene.add(fill);
      const rim = new THREE.DirectionalLight(0xffc8a8, 0.88);
      rim.position.set(10, 40, -190);
      scene.add(rim);
      skinMat = makeSkin();
      nailMat = makeNail();
      knuckleMat = makeKnuckle();
      shadowBody = makeCatcher();
      shadowNeck = makeCatcher();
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
      loader.loadAsync("assets/hands/left.glb?v=5.0.3"),
      loader.loadAsync("assets/hands/right.glb?v=5.0.3")
    ]).then((pair) => {
      left = { root: pair[0].scene, bones: null, sign: 1 };
      right = { root: pair[1].scene, bones: null, sign: -1 };
      dress(left.root); dress(right.root);
      left.bones = reparent(left.root);
      right.bones = reparent(right.root);
      storeRest("left", left.bones);
      storeRest("right", right.bones);
      left.nails = addNails(left.bones, "left");
      right.nails = addNails(right.bones, "right");
      left.knuckles = addKnuckles("left");
      left.forearm = addForearm("left");
      right.forearm = addForearm("right");
      left.wristBlend = addWristBlend("left");
      right.wristBlend = addWristBlend("right");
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
      const tip = hand.bones[nail.userData.tip];
      const distal = hand.bones[nail.userData.distal];
      if (!tip || !distal) { nail.visible = false; return; }
      const tp = worldOf(tip);
      const dp = worldOf(distal);
      const along = tp.clone().sub(dp);
      if (along.lengthSq() < 1e-6) along.set(0, 1, 0);
      along.normalize();
      const r = Math.max(3.6, 0.0044 * scale);
      nail.visible = true;
      /* 40% smaller / flatter than v5.0.2 so the plate sits flush in the fingertip. */
      nail.scale.set(r * 0.62, r * 0.78, r * 0.07);
      nail.position.copy(tp).addScaledVector(along, -r * 0.42);
      nail.position.z += r * 0.28;
      nail.rotation.set(0, 0, Math.atan2(along.y, along.x) - Math.PI / 2);
    });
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
      mesh.position.z += r * 0.72;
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
    const scale = Math.max(fretSpan * 5.6, neckPx * 7.2, 920 * tip.px);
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
    curlFinger(left.bones, "thumb", left.sign, 0.12, 0.08, 0);
    if (left.bones["thumb-metacarpal"]) {
      left.bones["thumb-metacarpal"].rotateY(-0.85);
      left.bones["thumb-metacarpal"].rotateZ(0.35);
    }

    left.root.scale.setScalar(scale);
    /* Back of the left hand faces the viewer, with enough tilt that the arched claw reads in silhouette. */
    left.root.rotation.set(0.16, Math.PI / 2, Math.PI);
    left.root.position.set(tip.x, tip.y - neckPx * 0.55, 28);
    left.root.updateMatrixWorld(true);

    const tipBone = left.bones[CHAINS[FINGERS[pressIdx]][4]];
    if (tipBone) {
      const wp = worldOf(tipBone);
      left.root.position.x += tip.x - wp.x;
      left.root.position.y += tip.y - wp.y;
      left.root.updateMatrixWorld(true);
    }
    left.root.visible = true;
    aimForearm(left.forearm, left.bones, scale);
    aimWristBlend(left.wristBlend, left.bones, scale);
    syncNails(left, scale);
    syncKnuckles(left, scale);
    window.__handDbg = window.__handDbg || {};
    window.__handDbg.left = { tip: tip, scale: scale, px: tip.px, pressIdx: pressIdx, pxStage: px, sy: sy };
    if (tipBone) {
      const wp = worldOf(tipBone);
      window.__handDbg.left.tipWorld = { x: wp.x, y: wp.y, z: wp.z };
    }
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
    /* Portrait 390px: shift the plucking hand ~18% left so the thumb sits on the P-pickup top-left
       and both index + middle stay centered over the strings inside the screen. */
    const shiftX = portrait ? hostW * 0.18 : 0;
    const thumbX = 902;
    const thumbY = G.pickTop - 11;
    const thumb = stageToWorld(fit, dpr, thumbX, thumbY, hostW, hostH);
    thumb.x -= shiftX;
    const strY = G.syT[clamp(string, 0, G.syT.length - 1)];
    const pluck = stageToWorld(fit, dpr, 1048, strY, hostW, hostH);
    pluck.x -= shiftX;
    const bodyPx = 90 * thumb.px;
    const scale = Math.max(1280 * thumb.px, bodyPx * 11.8);
    const t = (o && o.t) || 0;
    const playing = !!(o && o.playing && note && !note.rest);
    const phase = playing ? Math.sin(t * 18) : 0;
    const iStroke = playing && Math.sin(t * 14) > 0;

    resetPose("right", right.bones);
    curlFinger(right.bones, "index", right.sign, iStroke ? 0.28 + 0.16 * Math.abs(phase) : 0.10, iStroke ? 0.22 : 0.08, 0.05);
    curlFinger(right.bones, "middle", right.sign, !iStroke && playing ? 0.28 + 0.16 * Math.abs(phase) : 0.12, !iStroke && playing ? 0.22 : 0.08, 0.05);
    curlFinger(right.bones, "ring", right.sign, 0.78, 0.68, 0.40);
    curlFinger(right.bones, "pinky", right.sign, 0.86, 0.74, 0.44);
    curlFinger(right.bones, "thumb", right.sign, 0.02, 0.01, 0);
    if (right.bones["thumb-metacarpal"]) {
      right.bones["thumb-metacarpal"].rotateZ(-1.25);
      right.bones["thumb-metacarpal"].rotateX(0.04);
      right.bones["thumb-metacarpal"].rotateY(0.55);
    }
    if (right.bones["thumb-phalanx-proximal"]) {
      right.bones["thumb-phalanx-proximal"].rotateZ(-0.38);
      right.bones["thumb-phalanx-proximal"].rotateY(0.12);
    }

    right.root.scale.setScalar(scale);
    /* Back of the right hand; fingers hang down across the strings, forearm toward the upper-right. */
    right.root.rotation.set(0.04, Math.PI / 2, 0.02);
    right.root.position.set(thumb.x + 18, thumb.y + 36, 30);
    right.root.updateMatrixWorld(true);

    const thumbTip = right.bones["thumb-tip"];
    if (thumbTip) {
      const wp = worldOf(thumbTip);
      right.root.position.x += thumb.x - wp.x;
      right.root.position.y += thumb.y - wp.y;
      right.root.updateMatrixWorld(true);
    }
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
    right.root.visible = true;
    aimForearm(right.forearm, right.bones, scale);
    aimWristBlend(right.wristBlend, right.bones, scale);
    syncNails(right, scale);
    window.__handDbg = window.__handDbg || {};
    window.__handDbg.right = { thumb: thumb, pluck: pluck, scale: scale, portrait: portrait, shiftX: shiftX };
    const iTip = right.bones["index-finger-tip"], mTip = right.bones["middle-finger-tip"], tTip = right.bones["thumb-tip"];
    if (iTip) window.__handDbg.right.index = worldOf(iTip);
    if (mTip) window.__handDbg.right.middle = worldOf(mTip);
    if (tTip) window.__handDbg.right.thumbTip = worldOf(tTip);
  }

  function frame(o) {
    const play = document.getElementById("view-play");
    if (!play || !play.classList.contains("on")) {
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
