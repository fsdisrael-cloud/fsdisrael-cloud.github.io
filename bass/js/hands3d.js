/* X-BASS 5.0.1: anatomical 25-joint WebGL hands (local left.glb / right.glb). */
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

  let renderer, scene, camera, canvas, host;
  let left = null, right = null, ready = false, loading = false;
  let skinMat = null;
  const restQ = { left: {}, right: {} };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function makeSkin() {
    return new THREE.MeshPhysicalMaterial({
      color: 0xd8a384,
      roughness: 0.62,
      metalness: 0.0,
      sheen: 0.42,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xffe1cc),
      clearcoat: 0.07,
      clearcoatRoughness: 0.72,
      reflectivity: 0.28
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

  function addForearm(root, bones, side) {
    const geo = new THREE.CylinderGeometry(0.024, 0.03, 0.11, 20, 1, false);
    const mesh = new THREE.Mesh(geo, skinMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = side + "-forearm";
    mesh.userData.side = side;
    scene.add(mesh);
    return mesh;
  }

  function aimForearm(mesh, wristBone, toward) {
    if (!mesh || !wristBone) return;
    const w = new THREE.Vector3();
    wristBone.getWorldPosition(w);
    const dir = toward.clone().sub(w);
    if (dir.lengthSq() < 1e-6) dir.set(0, mesh.userData.side === "left" ? -1 : 1, 0);
    dir.normalize();
    const len = 78;
    mesh.scale.set(1, 1, 1);
    mesh.position.copy(w).addScaledVector(dir, len * 0.42);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    mesh.scale.setScalar(Math.max(220, len * 4.2));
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
      scene.add(new THREE.AmbientLight(0xffe6d4, 0.58));
      const hemi = new THREE.HemisphereLight(0xfff1e4, 0x2a221c, 0.42);
      scene.add(hemi);
      const key = new THREE.DirectionalLight(0xfff4ea, 1.55);
      key.position.set(-80, 160, 220);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 10;
      key.shadow.camera.far = 800;
      key.shadow.camera.left = -400;
      key.shadow.camera.right = 400;
      key.shadow.camera.top = 400;
      key.shadow.camera.bottom = -400;
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xd7e4ff, 0.55);
      fill.position.set(140, 40, 160);
      scene.add(fill);
      const rim = new THREE.DirectionalLight(0xffffff, 0.8);
      rim.position.set(20, 30, -180);
      scene.add(rim);
      skinMat = makeSkin();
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
      loader.loadAsync("assets/hands/left.glb?v=5.0.1"),
      loader.loadAsync("assets/hands/right.glb?v=5.0.1")
    ]).then((pair) => {
      left = { root: pair[0].scene, bones: null, sign: 1 };
      right = { root: pair[1].scene, bones: null, sign: -1 };
      dress(left.root); dress(right.root);
      left.bones = reparent(left.root);
      right.bones = reparent(right.root);
      storeRest("left", left.bones);
      storeRest("right", right.bones);
      left.forearm = addForearm(left.root, left.bones, "left");
      right.forearm = addForearm(right.root, right.bones, "right");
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
    const wristTarget = stageToWorld(fit, dpr, px - 18, view.BOT + G.boardBotB + 78, hostW, hostH);
    const neckPx = (XBassStage33.geo.boardBotB - XBassStage33.geo.boardTopB) * tip.px;
    const scale = Math.max(1280 * tip.px, neckPx * 11.5);
    const pressIdx = press >= 0 ? press : 0;

    resetPose("left", left.bones);
    const still = !!(pose.still || (o && o.rest));
    FINGERS.forEach((finger, i) => {
      const active = i === pressIdx;
      const hover = still ? 0.38 : 0.46;
      curlFinger(left.bones, finger, left.sign, active ? 0.64 : hover, active ? 0.46 : hover * 0.75, active ? 0.18 : hover * 0.28);
    });
    curlFinger(left.bones, "thumb", left.sign, 0.08, 0.05, 0);
    if (left.bones["thumb-metacarpal"]) {
      left.bones["thumb-metacarpal"].rotateY(-1.15);
      left.bones["thumb-metacarpal"].rotateZ(0.55);
    }
    if (left.bones["thumb-phalanx-proximal"]) left.bones["thumb-phalanx-proximal"].rotateY(-0.45);

    left.root.scale.setScalar(scale);
    left.root.rotation.set(0.08, 0.02, Math.PI);
    left.root.position.set(wristTarget.x, wristTarget.y, 24);
    left.root.updateMatrixWorld(true);

    const tipBone = left.bones[CHAINS[FINGERS[pressIdx]][4]];
    if (tipBone) {
      const wp = new THREE.Vector3();
      tipBone.getWorldPosition(wp);
      left.root.position.x += tip.x - wp.x;
      left.root.position.y += tip.y - wp.y;
      left.root.updateMatrixWorld(true);
    }
    left.root.visible = true;
    aimForearm(left.forearm, left.bones.wrist, new THREE.Vector3(wristTarget.x - 8, wristTarget.y - 90, 10));
    window.__handDbg = window.__handDbg || {};
    window.__handDbg.left = { tip: tip, wristTarget: wristTarget, scale: scale, px: tip.px, pressIdx: pressIdx, pxStage: px, sy: sy };
    if (tipBone) {
      const wp = new THREE.Vector3();
      tipBone.getWorldPosition(wp);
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
    const thumbX = pose.thumbX != null ? pose.thumbX : 902;
    const thumbY = pose.thumbY != null ? pose.thumbY : G.pickTop;
    const thumb = stageToWorld(fit, dpr, thumbX, thumbY, hostW, hostH);
    const strY = G.syT[clamp(string, 0, G.syT.length - 1)];
    const pluck = stageToWorld(fit, dpr, 1048, strY, hostW, hostH);
    const bodyPx = 90 * thumb.px;
    const scale = Math.max(1360 * thumb.px, bodyPx * 12.5);
    const t = (o && o.t) || 0;
    const playing = !!(o && o.playing && note && !note.rest);
    const phase = playing ? Math.sin(t * 18) : 0;
    const iStroke = playing && Math.sin(t * 14) > 0;

    resetPose("right", right.bones);
    curlFinger(right.bones, "index", right.sign, iStroke ? 0.78 + 0.16 * Math.abs(phase) : 0.52, iStroke ? 0.64 : 0.42, 0.3);
    curlFinger(right.bones, "middle", right.sign, !iStroke && playing ? 0.78 + 0.16 * Math.abs(phase) : 0.54, !iStroke && playing ? 0.64 : 0.44, 0.3);
    curlFinger(right.bones, "ring", right.sign, 0.82, 0.72, 0.42);
    curlFinger(right.bones, "pinky", right.sign, 0.9, 0.78, 0.46);
    curlFinger(right.bones, "thumb", right.sign, 0.18, 0.12, 0);
    if (right.bones["thumb-metacarpal"]) right.bones["thumb-metacarpal"].rotateZ(-0.18);

    right.root.scale.setScalar(scale);
    right.root.rotation.set(0.08, 0.42, -0.18);
    right.root.position.set(thumb.x + 20, thumb.y + 30, 26);
    right.root.updateMatrixWorld(true);

    const thumbTip = right.bones["thumb-tip"];
    if (thumbTip) {
      const wp = new THREE.Vector3();
      thumbTip.getWorldPosition(wp);
      right.root.position.x += thumb.x - wp.x;
      right.root.position.y += thumb.y - wp.y;
      right.root.updateMatrixWorld(true);
    }
    const work = right.bones[iStroke ? "index-finger-tip" : "middle-finger-tip"];
    if (work) {
      const wp = new THREE.Vector3();
      work.getWorldPosition(wp);
      right.root.position.y += (pluck.y - wp.y) * (playing ? 0.55 : 0.28);
      right.root.updateMatrixWorld(true);
    }
    right.root.visible = true;
    const wristW = new THREE.Vector3();
    right.bones.wrist.getWorldPosition(wristW);
    aimForearm(right.forearm, right.bones.wrist, new THREE.Vector3(wristW.x + 70, wristW.y + 80, 10));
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
