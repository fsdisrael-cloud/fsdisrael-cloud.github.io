// Ubu game world: flight model, camera, targets, AI, weapons, effects, objectives.
import { createCinemaVisuals } from "./cinema206.js?v=206";
import { createCombatFx } from "./combatfx206.js?v=239";
import { createPost } from "./post.js?v=239";
import * as THREE from "three";
import { buildTerrain } from "./terrain.js?v=203a";
import { createSky } from "./sky.js?v=239";
import { createPilot, createSeat, createChute, createAirstrip, STRIP, createPlayerJet, setCockpitMode, createEnemyJet, createAllyJet, createTank, createJeep, createShip, createWarship, createSub, createSamSite, createRocket, createHeli, createBomb, puffGeometry, initEnv, setEnvTexture, createCarrier, CARRIER, createBaseBuilding, createFlakGun, HARDPOINTS, setTargetStyle, glowSprite } from "./models.js?v=239";
import { loadPhotoreal, buildEnvFromSky, photorealSky, photorealEnv, applyJetSkin, applyBossSkin, applyTerrainSkin, applyEnvToScene, skyKeyForMood } from "./photoreal.js?v=239";
import { createRoadster, setRoadsterCockpit } from "./roadster.js?v=207";
import { createWrightFlyer } from "./wright.js?v=88c";
import { createWarbird } from "./warbird.js?v=88c";
import { createSpacecraft } from "./spacecraft.js?v=207";
import { createCinema } from "./cinema.js?v=85a";
import { createWorldFx } from "./worldfx.js?v=206";
import { fogForMission, fogColorFor } from "./glworld.js?v=203a";
import { JET_TYPES, FOE_TYPES, SEASONS, runLabel } from "./variety.js?v=239";
import { createRing, createBalloon, createPracticeTarget, createDrone } from "./entities.js?v=68";
import { toonMaterial, outlineMaterial, toonModel, PartBuilder, G, outlineUniforms } from "./toon.js?v=68";
import { POINTS, LABEL, LABEL1, mulberry32 } from "./missions.js?v=95d";
import { setQuality, FX as FXQ } from "./tex.js?v=205a";
import { style, patchTerrain, waveAt, createDreamShapes, onStyle, setLake } from "./surreal.js?v=203a";
import { createGiftObject, faceGiftCamera } from "./giftslook.js?v=87d";
import { giftPoints, giftHighPoint } from "./giftspawn.js?v=89a";
import { stepBody, coastRates, chaseSlot, frontalMissile, bankToTurn, inducedDrag } from "./flightstep.js?v=82gl";
import { biomeForLevel } from "./biomes.js?v=203a";
import { createSceneDressing } from "./scenes89.js?v=207";
import { createXitropolin } from "./xitropolin.js?v=207";
import { dressTarget, seatTarget, tickTargetSignature, reseatMoving } from "./targets89.js?v=89p";
import { attachJetSignature, tickJetSignature, addGiftShaft, tickGiftShaft, corridorGiftPoint } from "./combat89.js?v=239";
import { enhanceEjectRig, makeMilitaryChute, setChuteStage, ejectCameraBetweenLegs, ejectCameraChute } from "./eject89.js?v=204c";
import { createCinemaFx } from "./fx90.js?v=239";
import { dressRedAce, tickRedAce, killCallout, showArcadeCallout, showComboHud, wavePlan, rankForWave, saveBestRun, showWaveBanner, hideWaveBanner } from "./combat90.js?v=204a";

import { noseCamPose, noseCamFov, boomCamPose } from "./mslcam90.js?v=90a";
import { createJetFx } from "./jetfx.js?v=205a";
import { createStormCarrierFx } from "./storm92.js?v=203a";
import { createMoabFx } from "./moab93.js?v=239";
import { readTod } from "./tod93.js?v=204a";
import { createPlayerChopper, stepChopper } from "./chopper.js?v=88a";
import { spawnCasForces, updateCasForces, soldierMesh } from "./groundcas.js?v=81gl";
import { bossPlan } from "./bossplan.js?v=59";
import { createBossMesh, createBossTurret } from "./bosslook.js?v=75";

const V = () => new THREE.Vector3();
const tA = V(), tB = V(), tC = V(), tD = V(), tE = V();
const UP = new THREE.Vector3(0, 1, 0);
const _camR = V(), _camU = V(), _camF = V();
  const HP = { tank: 6, sam: 6, ship: 14, jet: 4, drone: 2, target: 2, balloon: 1, flak: 4, base: 8, infantry: 2 };
const GRAV = 22;

function wrapPi(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
function fwdFrom(yaw, pitch, out) { const c = Math.cos(pitch); return out.set(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c); }
function segSphere(p0, p1, c, r) {
  // closest distance from segment p0-p1 to c <= r
  tA.subVectors(p1, p0); tB.subVectors(c, p0);
  const L2 = tA.lengthSq();
  let t = L2 > 0 ? tB.dot(tA) / L2 : 0; t = Math.max(0, Math.min(1, t));
  tC.copy(p0).addScaledVector(tA, t);
  return tC.distanceToSquared(c) <= r * r;
}

export function createGame({ renderer, audio, controls, haptics, events }) {
  const scene = new THREE.Scene();
  // b23: one pooled point light that flashes orange on every explosion (created at start so no shader recompile hitch mid-flight)
  const boomLight = new THREE.PointLight(0xff9a48, 0, 400, 2); boomLight.position.set(0, -500, 0); scene.add(boomLight);
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 32000);
  const sky = createSky(scene, renderer);
  const jetHemi = new THREE.HemisphereLight(0x7ab4ee, 0x1a3048, 1.42);
  const jetKey = new THREE.DirectionalLight(0xffc878, 2.55);
  const jetFill = new THREE.DirectionalLight(0x3a6cb8, 1.18);
  const jetRim = new THREE.DirectionalLight(0xffb060, 1.95);
  const jetBack = new THREE.DirectionalLight(0x6aa0e0, 1.22);
  const jetNose = new THREE.PointLight(0xfff6ea, 1.8, 28, 1.6);
  const jetCabin = new THREE.PointLight(0xd8f0ff, 1.35, 22, 1.7);
  const camFill = new THREE.PointLight(0xf4f8ff, 0, 140, 1.35);
  scene.add(jetHemi, jetKey, jetFill, jetRim, jetBack, jetNose, jetCabin, camFill, jetKey.target, jetFill.target, jetRim.target, jetBack.target);
  function tickJetLights() {
    const p = plane ? plane.position : (player ? player.pos : camera.position);
    const lightRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const lightBack = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
    jetKey.position.copy(p).addScaledVector(lightRight, -20).addScaledVector(lightBack, 18); jetKey.position.y += 26;
    jetFill.position.copy(p).addScaledVector(lightRight, 24).addScaledVector(lightBack, 12); jetFill.position.y += 8;
    jetRim.position.copy(p).addScaledVector(lightBack, -26).addScaledVector(lightRight, 12); jetRim.position.y += 12;
    jetBack.position.set(p.x - 10, p.y + 14, p.z - 18);
    jetKey.target.position.copy(p); jetFill.target.position.copy(p); jetRim.target.position.copy(p); jetBack.target.position.copy(p);
    jetNose.position.set(p.x, p.y + 3.2, p.z - 6);
    jetCabin.position.set(p.x, p.y + 4.4, p.z + 1.5);
    const night = !!(L && L.time === "night");
    const dusk = !!(L && (L.time === "dusk" || L.time === "dawn"));
    jetKey.color.setHex(night ? 0xa9c4ff : 0xffe4bd);
    jetFill.color.setHex(0x9fc5ff);
    jetRim.color.setHex(night ? 0x7fa8ff : 0xffd6a0);
    jetHemi.intensity = night ? 0.48 : 0.22;
    jetKey.intensity = night ? 1.15 : 1.0;
    jetFill.intensity = night ? 0.55 : 0.30;
    jetRim.intensity = night ? 1.0 : 0.75;
    jetBack.intensity = night ? 0.25 : 0.15;
    jetNose.intensity = window.__touchDev ? 0 : (night ? 0.28 : 1.12);
    jetCabin.intensity = window.__touchDev ? 0 : (night ? 0.22 : 0.92);
    tickNavLeds(elapsed);
    if (window.__touchDev) { jetFill.intensity *= 0.72; jetBack.intensity *= 0.7; }
    // Camera fill keeps the rear three-quarter jet readable on the title and in chase view.
    camFill.position.copy(camera.position);
    camFill.intensity = TS.on ? 6.2 : 0;
    camFill.distance = TS.on ? 140 : 120;
  }
  function tickNavLeds(t) {
    const u = plane?.userData;
    if (!u?.navL || !u?.navR) return;
    const blink = (Math.sin((t || 0) * 7.4) > 0.15) ? 1 : 0.28;
    const ledL = u.navL.getObjectByName?.("navLedL") || u.navL.children?.[0];
    const ledR = u.navR.getObjectByName?.("navLedR") || u.navR.children?.[0];
    if (ledL) { ledL.visible = true; ledL.scale.setScalar(0.046 * (0.92 + 0.08 * blink)); }
    if (ledR) { ledR.visible = true; ledR.scale.setScalar(0.046 * (0.92 + 0.08 * blink)); }
  }
  sky.setThunderHandler(() => audio.thunder());
  const stormFx = createStormCarrierFx(scene);
  const moabFx = createMoabFx(scene);
  function applyTerrainSky(skyKey, stormMood, biome80) {
    const storm = skyKey === "storm" || !!stormMood;
    const night = !storm && (skyKey === "night" || L?.time === "night");
    const cityNight = night && (biome80?.id === "city" || L?.scenePreset === "city" || L?.biome80?.id === "city");
    if (storm) {
      photoEnv = buildEnvFromSky(renderer, { force: true, storm: true, key: "storm" });
      const skyTex = photorealSky("storm");
      if (photoEnv) { setEnvTexture(photoEnv); applyEnvToScene(scene, photoEnv); scene.environment = photoEnv; }
      if (skyTex) { sky.setPhotoSky?.(skyTex); scene.background = null; worldFx.setSkyTex?.(skyTex); }
      else { sky.setPhotoSky?.(null); scene.background = null; worldFx.setSkyTex?.(null); }
      try {
        sky.applyBiome?.({
          id: "night",
          top: 0x070b12, hor: 0x141c26, bot: 0x080c12, fog: 0x101820,
          sun: 0x8aa0b8, night: 0.22, neon: 0, lava: 0,
        });
      } catch { /* ignore */ }
      if (terrain?.materials) {
        for (const m of terrain.materials) {
          if (m?.color) m.color.setHex(0x10161c);
          if (m?.emissive) { m.emissive.setHex(0x06080c); m.emissiveIntensity = 0.03; }
          if (m.envMapIntensity != null) m.envMapIntensity = 0.08;
          m.needsUpdate = true;
        }
      }
      if (terrain?.far) terrain.far.visible = false;
      const carrierStorm = !!(L?.carrier || L?.scenePreset === "carrier");
      if (carrierStorm && terrain?.detail) terrain.detail.visible = false;
      try { worldFx.setLifeVisible?.(!carrierStorm); } catch { /* ignore */ }
    } else if (night) {
      try {
        sky.applyBiome?.({
          ...(biome80 || {}),
          id: cityNight ? "city" : (biome80?.id || "night"),
          top: cityNight ? 0x070b22 : 0x040814,
          hor: cityNight ? 0x12183a : 0x0c1730,
          bot: cityNight ? 0x080c1c : 0x050910,
          fog: cityNight ? 0x0c1230 : 0x08101c,
          sun: 0x8aa0c0, night: 1, neon: cityNight || biome80?.id === "city" ? 1 : 0,
        });
      } catch { /* ignore */ }
      sky.setPhotoSky?.(null);
      scene.background = null;
      scene.environment = null;
      worldFx.setSkyTex?.(null);
      renderer.setClearColor(cityNight ? 0x070b22 : 0x040814);
      if (terrain?.detail) terrain.detail.visible = true;
      try { worldFx.setLifeVisible?.(true); } catch { /* ignore */ }
    }
    const envKey = skyKey === "night" ? "storm" : (skyKey || "day");
    if (!storm && !night) {
      photoEnv = buildEnvFromSky(renderer, { force: true, storm: !!stormMood, key: envKey });
      const skyTex = photorealSky(skyKey);
      if (photoEnv) { setEnvTexture(photoEnv); applyEnvToScene(scene, photoEnv); scene.environment = photoEnv; }
      if (skyTex) { sky.setPhotoSky?.(skyTex); scene.background = null; scene.environment = photoEnv; worldFx.setSkyTex?.(skyTex); }
      else { sky.setPhotoSky?.(null); }
      if (terrain?.detail) terrain.detail.visible = true;
      try { worldFx.setLifeVisible?.(true); } catch { /* ignore */ }
    }
    try { cinemaVisuals.invalidate(); } catch {}
    const cityDay = !night && !storm && (biome80?.id === "city" || L?.scenePreset === "city" || L?.biome80?.id === "city");
    const horHex = skyKey === "storm" ? 0x1a2430 : cityNight ? 0x12183a : night ? 0x0c1730 : cityDay ? 0x7eb8e0 : skyKey === "day" ? 0x7eafd0 : 0x8ab6d4;
    worldFx.setHorizon?.(new THREE.Color(horHex));
    if (scene.fog) scene.fog.color.setHex(horHex);
    worldFx.setFog?.(new THREE.Color(horHex));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = stormMood ? 0.78 : cityNight ? 0.62 : night ? 0.52 : cityDay ? 1.16 : 1.08;
    if (cityNight && terrain?.materials) {
      for (const m of terrain.materials) {
        if (m?.color) m.color.setHex(0x0a0c10);
        if (m?.emissive) { m.emissive.setHex(0x040506); m.emissiveIntensity = 0.03; }
        m.needsUpdate = true;
      }
    }
    if (cityDay) {
      try { worldFx.setCityDay?.(); } catch { /* ignore */ }
    }
    if (cityNight) {
      try { worldFx.setCityNight?.(); } catch { /* ignore */ }
    }
  }
  sky.setBoltHandler?.((camPos) => { try { stormFx.spawnBolt(camPos || camera.position); } catch { /* ignore */ } });
  const cinema = createCinema(scene);
  const worldFx = createWorldFx(scene);
  const sceneDress = createSceneDressing(scene);
  const xitro = createXitropolin(scene);
  const xitroOn = () => !!(L && (L.scenePreset === "xitropolin" || craft === "roadster" && xitro.ready()));
  const jetFx = createJetFx(scene);
  const cinemaFx = createCinemaFx(scene);
  let waveN = 1, aceSpawned = false, waveCool = 0;
  let waveKills = 0, waveMaxCombo = 1, waveHold = false, waveDmg0 = 0, waveClearPending = null;
  const CRAFT_IDS = ["jet", "wright", "warbird", "chopper", "roadster", "spacecraft"];
  const isCraftId = (id) => CRAFT_IDS.includes(id);
  function craftScale(id = craft) {
    if (id === "roadster") return 1.36;
    if (id === "chopper") return 1.08;
    if (id === "wright") return 0.62;
    if (id === "warbird") return 1.02;
    if (id === "spacecraft") return 1.04;
    return 0.30;
  }
  let craft = "jet";
  let craftPick = null;
  try { const q = new URLSearchParams(location.search).get("craft"); if (isCraftId(q)) craftPick = q; } catch { /* ignore */ }
  try { const s = sessionStorage.getItem("jet-craft-session"); if (!craftPick && isCraftId(s)) craftPick = s; } catch { /* ignore */ }
  function craftForLevel(n) {
    if (isCraftId(craftPick)) return craftPick;
    if (((n || 1) % 20 === 0)) return "roadster";
    if (L?.casMission || ((n || 1) % 5 === 3)) return "chopper";
    return "jet";
  }
  let photoEnv = null;
  let camLagX = 0, camLagY = 0, camLagZ = 0, killCamT = 0;

  let terrain = null, L = null, rng = Math.random;
  let player = null, plane = null;
  const targets = [];
  const rings = [];
  let heliT = 22, jetSpawner = null, groundWave = { t: 6, n: 0 }, allDone = false;
  let viewMode = "chase";
  let running = false, ended = false;
  let timeLeft = 180, elapsed = 0, score = 0;
  const progress = {};
  const stats = { shots: 0, hits: 0, rockets: 0, bombs: 0, kills: {}, rings: 0, damage: 0, crashes: 0, loops: 0 };
  let sixT = 0, throttle = 0.58, combo = 0, lastKillT = -99, waveT = 0; const fires = [];
  function showThr(v) { throttle = Math.max(0, Math.min(1, v)); const el = document.getElementById("thr"); if (el) el.style.setProperty("--t", throttle.toFixed(3)); }
  let lockBeepT = 0, serviceAt = 0, criticalUntil = 0, bossSpawned = false;
  const LOCK_NEED = 0.68;
  let slowT = 0, lastDamage = -10, shake = 0, lockTarget = null, lockTime = 0, lockCand = null, lockLostT = 0;
  let alertMsg = null, alertTimer = 0, warnTimer = 0, pullUpTimer = 0, stallAt = 0, lastYaw = 0, orbitAccum = 0;
  let hardIdx = 0; const hpReload = [0, 0, 0, 0]; let ccip = null, muzzleFlip = 0, gunCool = 0, rocketRegen = 0, bombRegen = 0, rocketSide = 1;
  // weapon racks: 10 missiles + 10 bombs, one round is restored every N seconds; short delay between launches.
  const RACK = 10, MSL_MAX = 20, ROCKET_REGEN = 1.7, BOMB_REGEN = 2.4, ROCKET_GAP = 0.28, BOMB_GAP = 0.45;
  let rocketCd = 0, bombCd = 0, moabCd = 0, emptyT = 0;
  // gun heat: fills in ~4 s of firing, overheats at 100%, must cool below 30% before firing again
  const HEAT_UP = 4, HEAT_DOWN = 2.5, HEAT_RESUME = 0.3;
  let assist = true; try { assist = localStorage.getItem("jet-assist") !== "0"; } catch { /* ignore */ }
  let aP = 0, aR = 0, assistDanger = 0, chaseDirT = 10, turnTgt = null;
  const MAX_BANK = 1.2; // b64: legacy, unused. Roll is unlimited: full 360 barrel rolls, no clamp anywhere.
  let endless = false;
  const allies = [];
  let half = 10000, center = new THREE.Vector3();
  // full 6-DOF attitude (quaternion), loop autopilot, crash + respawn, gun heat
  let lives = 5; const LIVES_MAX = 5;
  let tailAid = null, moabs = 1, shieldT = 0, shieldFade = 0, laserT = 0, prizeT = 18, shieldFx = null;
  let overdriveT = 0, stealthT = 0, wingmanT = 0, rapidT = 0, stealthFx = null, wingAlly = null, stealthOn = false;
  const prizes = [];
  let maneuver = null, crashing = null, invulnUntil = 0, lowAlt = false, voiceT = 0;
  let heat = 0, overheated = false;
  const camQ = new THREE.Quaternion();
  const _qa = new THREE.Quaternion(), _qL = new THREE.Quaternion(), _eu = new THREE.Euler(0, 0, 0, "YXZ");
  const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZN = new THREE.Vector3(0, 0, -1);
  const _flightQ = [0, 0, 0, 1];
  const _coast = { pitch: 0, roll: 0 };
  const _levelQ = new THREE.Quaternion();
  const _levelE = new THREE.Euler(0, 0, 0, "YXZ");
  const SOLID = { tank: 1, ship: 1, sam: 1, jet: 1, target: 1, drone: 1, flak: 1, base: 1 };
  const groundAt = (x, z) => terrain.heightAt(x, z) + waveAt(x, z);
  const dream = createDreamShapes(scene);
  onStyle((on) => { dream.setVisible(on); sky.reapply(); });

  // ---------- pools ----------
  const MAXB = 140;
  const tracerGeo = new THREE.CapsuleGeometry(0.92, 16, 2, 6).rotateX(Math.PI / 2).translate(0, 0, -8.2);   // b99: crisp glowing cannon bolts
  // b65: supersonic tracers - hot HDR core (feeds bloom) + a soft additive halo that shares the core's instance matrices
  const trMat = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
  const pTracers = new THREE.InstancedMesh(tracerGeo, trMat(0xffd070, 2.1), MAXB);
  const eTracers = new THREE.InstancedMesh(tracerGeo, trMat(0xff4a28, 4.6), MAXB);
  const aTracers = new THREE.InstancedMesh(tracerGeo, trMat(0x8dffb8, 3.4), MAXB);
  const haloGeo = new THREE.CapsuleGeometry(2.35, 16, 2, 6).rotateX(Math.PI / 2).translate(0, 0, -9.2);
  const trHalo = [[pTracers, 0xff9a28, 0.28], [eTracers, 0xff3018, 0.64], [aTracers, 0x40ff90, 0.36]].map(([core, hex, op]) => { const h = new THREE.InstancedMesh(haloGeo, new THREE.MeshBasicMaterial({ color: hex, blending: THREE.AdditiveBlending, transparent: true, opacity: op, depthWrite: false }), MAXB); h.instanceMatrix = core.instanceMatrix; h.count = 0; h.frustumCulled = false; h.userData.core = core; scene.add(h); return h; });
  for (const m of [pTracers, eTracers, aTracers]) { m.count = 0; m.frustumCulled = false; scene.add(m); }
  const bullets = []; // {p, v, life, enemy}

  const PUFFS = 520;   // b32: lighter
  const puffGeo = puffGeometry();
  // smoke: soft, translucent, lit puffs (no cartoon outline) - realistic smoke trails and explosion plumes
  const smokeGeo = puffGeo.clone();
  const aCol = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 3), 3), aAlp = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS), 1);
  smokeGeo.setAttribute("aCol", aCol); smokeGeo.setAttribute("aA", aAlp);
  const smokeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uLight: { value: 1 } },
    vertexShader: `attribute vec3 aCol; attribute float aA; varying vec2 vUv; varying vec3 vC; varying float vA;
      void main(){
        vUv = uv; vC = aCol; vA = aA;
        vec3 center = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float sx = length(instanceMatrix[0].xyz);
        vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 world = center + camR * position.x * sx + camU * position.y * sx;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }`,
    fragmentShader: `uniform float uLight; varying vec2 vUv; varying vec3 vC; varying float vA;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vUv * 2.0 - 1.0; float r = length(p);
        float n = n2(vUv * 3.4) * 0.55 + n2(vUv * 7.2 + 2.1) * 0.45;
        float dens = smoothstep(1.0, 0.18, r) * (0.55 + 0.45 * n);
        float lit = 0.62 + 0.38 * (1.0 - r);
        gl_FragColor = vec4(vC * lit * uLight, vA * dens);
      }`,
  });
  const puffMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, PUFFS);
  const puffOutline = new THREE.InstancedMesh(puffGeo, outlineMaterial(0x2a2a2a, 0.55), PUFFS);
  for (const m of [puffMesh, puffOutline]) { m.count = 0; m.frustumCulled = false; scene.add(m); }
  puffOutline.visible = false; puffMesh.renderOrder = 4;
  const puffs = [], puffFree = [];
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(), _c = new THREE.Color();

  // additive glow particles (fire, sparks, prismatic trails) - cheap, one draw call
  const FX = 420;
  // b26: soft billboard glow sprites with a noisy edge (fireballs, sparks, flashes) instead of hard 3D discs
  const fxMat = new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    vertexShader: `varying vec2 vUv; varying vec3 vC; varying vec2 vS;
      void main(){ vec4 ctr = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float s = length(instanceMatrix[0].xyz); ctr.xy += position.xy * s * 1.45;
        vUv = position.xy; vC = instanceColor; vS = instanceMatrix[3].xz * 0.37;
        gl_Position = projectionMatrix * ctr; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vC; varying vec2 vS;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){ float r = length(vUv); if (r > 1.0) discard;
        float n = vn(vUv * 2.6 + vS) * 0.6 + vn(vUv * 5.5 - vS) * 0.4;
        float edge = 1.0 - smoothstep(0.35 + n * 0.25, 1.0, r);
        float core = pow(1.0 - r, 2.2);
        float a = edge * (0.55 + 0.45 * n) + core * 0.9;
        gl_FragColor = vec4(vC * a, 1.0); }`,
  });
  const fxMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), fxMat, FX);
  fxMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(FX * 3), 3);
  fxMesh.count = 0; fxMesh.frustumCulled = false; fxMesh.renderOrder = 6; scene.add(fxMesh);
  const fxs = [];
  const FIRE0 = new THREE.Color(0.6, 0.36, 0.1), FIRE1 = new THREE.Color(0.5, 0.07, 0.015);
  // b66: crisp gun impact - short white flash, amber burst, and a spray of falling sparks (small, fast, no lingering glow on the target)
  function gunSpark(p) {
    combatFx.impact(p, 1);
    fx(p, null, 4.2, 1.2, 0.07, 0xfff6e4, 0, 0); fx(p, null, 6.5, 2.0, 0.11, 0xff9a3a, 0, 0);
    for (let i = 0; i < 7; i++) fx(p, V((Math.random() - 0.5) * 2, Math.random() * 1.2 - 0.2, (Math.random() - 0.5) * 2).normalize().multiplyScalar(45 + Math.random() * 70), 0.9, 0.12, 0.28 + Math.random() * 0.22, 0xffc260, 38, 1.6);
  }
  function fx(p, v, s0, s1, life, color, grav = 0, drag = 1.2) {
    if (fxs.length >= FX) fxs.shift();
    fxs.push({ p: p.clone(), v: v ? v.clone() : V(), s0, s1, life, t: 0, c: color == null ? null : new THREE.Color(color), g: grav, d: drag });
  }
  const prismHex = (t, off = 0) => _c.setHSL(((t * 0.18 + off) % 1 + 1) % 1, 0.9, 0.62).getHex();
  // chromatic shockwave rings (billboards, rainbow rim)
  const shocks = [];
  {
    const geo = new THREE.PlaneGeometry(2, 2);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
        uniforms: { uK: { value: 0 }, uHue: { value: 0 }, uCol: { value: new THREE.Color(1, 0.7, 0.4) }, uMix: { value: 0 } },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: `varying vec2 vUv; uniform float uK, uHue, uMix; uniform vec3 uCol;
          vec3 hsv(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); }
          void main(){ float r = length(vUv); float a = atan(vUv.y, vUv.x) / 6.2832;
            float ring = smoothstep(0.58, 0.82, r) * (1.0 - smoothstep(0.86, 1.0, r));
            vec3 c = mix(uCol, hsv(fract(a * 2.0 + uHue + r * 0.8)), uMix);
            float fade = (1.0 - uK); gl_FragColor = vec4(c * 1.15 * ring * fade * fade, ring * fade * 0.95); }`,
      });
      const m = new THREE.Mesh(geo, mat); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; scene.add(m);
      shocks.push({ m, mat, t: 0, life: 0.7, size: 30, active: false });
    }
  }
  function shock(p, size) {
    const s = shocks.find((x) => !x.active) || shocks[0];
    s.active = true; s.t = 0; s.life = 0.55 + size * 0.004; s.size = size; s.m.visible = true; s.m.position.copy(p); s.mat.uniforms.uHue.value = Math.random();
    if (WS.kind === "std") { s.mat.uniforms.uCol.value.setRGB(1.15, 0.82, 0.38); s.mat.uniforms.uMix.value = 0; } else { s.mat.uniforms.uCol.value.setHex(WS.fx).multiplyScalar(1.4); s.mat.uniforms.uMix.value = 0.0; }
  }
  const explosions = [];
  for (let i = 0; i < 14; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
    const g = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat);
    g.visible = false; scene.add(g);
    explosions.push({ g, mat, t: 0, life: 1, size: 10, active: false });
  }
  const debris = [];
  {
    const geos = [new THREE.BoxGeometry(1, 1, 1), new THREE.SphereGeometry(0.55, 8, 6), new THREE.BoxGeometry(1.2, 0.4, 0.7), new THREE.ConeGeometry(0.4, 1.1, 6)];
    const cols = [0x6d7480, 0x3b3f46, 0x9aa3ad, 0xf2c94c];
    for (let i = 0; i < 40; i++) {
      const g = new THREE.Mesh(geos[i % geos.length], new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.55, metalness: 0.28 }));
      g.visible = false; scene.add(g);
      debris.push({ g, p: V(), v: V(), spin: V(), life: 0, active: false });
    }
  }
  const rockets = [];
  // player missiles: realistic body
  for (let i = 0; i < 24; i++) {
    const o = new THREE.Group(), model = createRocket(0xe6e9ec, 0x2b3036), glow = glowSprite(0xffffff, 4.2, 0.42);
    model.scale.multiplyScalar(1.18);
    const motor = glowSprite(0xff8a22, 3.4, 0.72); motor.position.set(0, 0, 2.4); motor.visible = false;
    glow.visible = false; o.add(model, glow, motor); o.visible = false; scene.add(o);
    rockets.push({ o, model, glow, motor, active: false, p: V(), v: V() });
  }
  const missiles = [];
  for (let i = 0; i < 6; i++) { const o = createRocket(0xe8eaee, 0x3a4048); o.scale.multiplyScalar(1.55); o.traverse((ch) => { if (ch.isSprite) { ch.scale.multiplyScalar(0.42); if (ch.material) ch.material.opacity = Math.min(ch.material.opacity, 0.42); } if (ch.isMesh && ch.material && ch.material.blending === THREE.AdditiveBlending) ch.scale.multiplyScalar(0.55); }); o.visible = false; scene.add(o); missiles.push({ o, active: false, p: V(), v: V() }); }
  const bombs = [];
  for (let i = 0; i < 12; i++) {
    const o = new THREE.Group(), model = createBomb(), glow = glowSprite(0xffffff, 14, 0.95);
    const core = new THREE.Mesh(G.sphereLo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false })); core.scale.setScalar(1.3);
    glow.visible = false; core.visible = false; o.add(model, glow, core); o.visible = false; scene.add(o);
    bombs.push({ o, model, glow, core, active: false, p: V(), v: V() });
  }
  // weapon style for this world: std = realistic missiles and bombs, (Earth only)
  const WS = { kind: "std", fx: 0xffffff };
  function applyWeaponStyle(planet) {
    WS.kind = planet?.weapon || "std"; WS.fx = planet?.fx || 0xffffff;
    pTracers.material.color.setHex(WS.kind === "std" ? 0xffb040 : WS.fx).multiplyScalar(2.6);
    for (const r of rockets) { r.model.visible = WS.kind === "std"; r.glow.visible = WS.kind !== "std"; r.glow.material.color.setHex(WS.fx); if (r.motor) r.motor.visible = false; }
    for (const b of bombs) { b.model.visible = WS.kind === "std"; b.glow.visible = b.core.visible = WS.kind !== "std"; b.glow.material.color.setHex(WS.fx); b.core.material.color.setHex(0xffffff); }
    for (const e of explosions) { e.mat.color.setHex(WS.kind === "std" ? 0xffc040 : WS.fx); }
  }
  const muzzle = new THREE.Mesh(G.sphereLo, new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  muzzle.visible = false; muzzle.name = "muzzleFlash"; muzzle.userData.muzzleFlash = true;
  const muzzleL = new THREE.Mesh(G.sphereLo, new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const muzzleR = muzzleL.clone();
  muzzleL.visible = muzzleR.visible = false;
  muzzleL.name = "muzzleFlashL"; muzzleR.name = "muzzleFlashR";
  muzzleL.userData.muzzleFlash = true; muzzleR.userData.muzzleFlash = true;
  function hideMuzzleFlash() {
    muzzle.visible = false; muzzleL.visible = false; muzzleR.visible = false;
  }
  // b81: sleek thin tactical HUD target reticle (replaces the thick flat orange ring)
  const ccipRing = new THREE.Group();
  {
    const thin = new THREE.MeshBasicMaterial({ color: 0x7dffb4, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(11.4, 12.15, 40).rotateX(-Math.PI / 2), thin);
    ccipRing.add(ring);
    const tickMat = new THREE.LineBasicMaterial({ color: 0x9dffc8, transparent: true, opacity: 0.95 });
    const ticks = [];
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ticks.push(new THREE.Vector3(ax * 8.2, 0.05, az * 8.2), new THREE.Vector3(ax * 13.4, 0.05, az * 13.4));
    }
    ccipRing.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticks), tickMat));
    const box = [];
    const s = 7.2;
    box.push(new THREE.Vector3(-s, 0.05, -s), new THREE.Vector3(-s * 0.45, 0.05, -s), new THREE.Vector3(-s, 0.05, -s), new THREE.Vector3(-s, 0.05, -s * 0.45));
    box.push(new THREE.Vector3(s, 0.05, -s), new THREE.Vector3(s * 0.45, 0.05, -s), new THREE.Vector3(s, 0.05, -s), new THREE.Vector3(s, 0.05, -s * 0.45));
    box.push(new THREE.Vector3(-s, 0.05, s), new THREE.Vector3(-s * 0.45, 0.05, s), new THREE.Vector3(-s, 0.05, s), new THREE.Vector3(-s, 0.05, s * 0.45));
    box.push(new THREE.Vector3(s, 0.05, s), new THREE.Vector3(s * 0.45, 0.05, s), new THREE.Vector3(s, 0.05, s), new THREE.Vector3(s, 0.05, s * 0.45));
    ccipRing.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(box), tickMat));
  }
  ccipRing.visible = false; scene.add(ccipRing);
  const ccipLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0xff9c35, transparent: true, opacity: 0.92, depthWrite: false, depthTest: true, fog: false }));
  ccipLine.frustumCulled = false; ccipLine.visible = false; scene.add(ccipLine);

  // ---------- effects ----------
  const combatFx = createCombatFx(scene);
  combatFx.bind({ rockets, missiles, bullets, style: WS });
  function puff(p, v, s0, s1, life, color, big) {
    // b32: recycle puff objects (no per-puff allocations -> fewer GC stutters)
    const o = puffs.length >= PUFFS ? puffs.shift() : (puffFree.pop() || { p: V(), v: V() });
    o.p.copy(p); if (v) o.v.copy(v); else o.v.set(0, 0, 0); o.s0 = s0; o.s1 = s1; o.life = life; o.t = 0; o.color = color; o.big = big;
    puffs.push(o);
  }
  // ---------- ribbon trails: continuous soft tubes (camera-facing 3-vertex strips), never particles / beads ----------
  const RB_N = 168, rbPool = [[], []], rbLive = [], _rbA = new THREE.Vector3(), _rbB = new THREE.Vector3(), _rbS = new THREE.Vector3();
  function rbCreate(add) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(RB_N * 9), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(RB_N * 12), 4).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < RB_N - 1; i++) { const a = i * 3, b = a + 3; idx.push(a, a + 1, b + 1, a, b + 1, b, a + 1, a + 2, b + 2, a + 1, b + 2, b + 1); }
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !add });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh);
    return { mesh, geo, pts: [], add };
  }
  /** o: { life, w0, w1 (half width start/end, m), r,g,b, a (peak alpha), add, rise (smoke buoyancy), spread } */
  function rbStart(o) {
    const rb = rbPool[o.add ? 1 : 0].pop() || rbCreate(!!o.add);
    rb.o = o; rb.pts.length = 0; rb.emit = true; rb.mesh.visible = true; rb.side = null; rbLive.push(rb);
    return rb;
  }
  function rbEmit(rb, p, k = 1) {
    if (!rb || !rb.emit) return;
    const last = rb.pts[0];
    if (last && k > 0 && last.k > 0 && last.p.distanceToSquared(p) < 0.16) return;
    const o = rb.o, sp = o.spread || 0;
    rb.pts.unshift({ p: p.clone(), t: 0, k, vx: (Math.random() - 0.5) * sp, vy: (o.rise || 0) * (0.5 + Math.random() * 0.5), vz: (Math.random() - 0.5) * sp });
    if (rb.pts.length > RB_N) rb.pts.length = RB_N;
  }
  function rbStop(rb) { if (rb) rb.emit = false; }
  function rbClear() { for (const rb of rbLive) { rb.mesh.visible = false; rb.pts.length = 0; rbPool[rb.add ? 1 : 0].push(rb); } rbLive.length = 0; }
  function rbUpdate(dt) {
    for (let li = rbLive.length - 1; li >= 0; li--) {
      const rb = rbLive[li], o = rb.o, pts = rb.pts;
      for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; q.t += dt; if (q.t >= o.life) pts.length = i; else { q.p.x += q.vx * dt; q.p.y += q.vy * dt; q.p.z += q.vz * dt; } }
      if (!rb.emit && pts.length < 2) { rb.mesh.visible = false; rbLive.splice(li, 1); rbPool[rb.add ? 1 : 0].push(rb); continue; }
      const n = pts.length; if (n < 2) { rb.geo.setDrawRange(0, 0); continue; }
      const pos = rb.geo.attributes.position.array, col = rb.geo.attributes.color.array, cp = camera.position;
      const fov = ((camera.fov || 62) * Math.PI) / 180;
      const viewH = Math.max(320, innerHeight || 844);
      if (!rb.side) rb.side = new THREE.Vector3(1, 0, 0);
      for (let i = 0; i < n; i++) {
        const q = pts[i], a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(n - 1, i + 1)].p;
        _rbA.subVectors(a, b); _rbB.subVectors(cp, q.p);
        _rbS.crossVectors(_rbA, _rbB);
        if (_rbS.lengthSq() < 1e-6) { _rbS.set(0, 1, 0).cross(_rbA); if (_rbS.lengthSq() < 1e-8) _rbS.set(1, 0, 0); }
        _rbS.normalize();
        if (_rbS.dot(rb.side) < 0) _rbS.negate();
        rb.side.copy(_rbS);
        const k = q.t / o.life;
        const distCam = cp.distanceTo(q.p);
        const grow = o.w0 + (o.w1 - o.w0) * Math.pow(Math.min(1, k * 1.15), 0.62);
        const minPx = o.add ? 1.6 : (o.soft ? 0.85 : (o.a < 0.22 ? 1.8 : 3.1));
        const minW = distCam * Math.tan(fov * 0.5) * 2 / viewH * minPx;
        const floor = o.soft ? grow : Math.max(grow, distCam * (o.add ? 0.012 : 0.014));
        const w = Math.max(minW, Math.min(floor, grow * (i === 0 ? 0.42 : 1)));
        const near = o.add ? 1 : Math.max(0.28, Math.min(1, (distCam - 6) / 28));
        const al = o.a * q.k * Math.pow(1 - k, o.fade || 1.4) * Math.min(1, q.t / 0.05 + (i === 0 ? 0.15 : 1) * 0.4) * near;
        const j = i * 9, c = i * 12;
        pos[j] = q.p.x - _rbS.x * w; pos[j + 1] = q.p.y - _rbS.y * w; pos[j + 2] = q.p.z - _rbS.z * w;
        pos[j + 3] = q.p.x; pos[j + 4] = q.p.y; pos[j + 5] = q.p.z;
        pos[j + 6] = q.p.x + _rbS.x * w; pos[j + 7] = q.p.y + _rbS.y * w; pos[j + 8] = q.p.z + _rbS.z * w;
        col[c] = o.r; col[c + 1] = o.g; col[c + 2] = o.b; col[c + 3] = 0;
        col[c + 4] = o.r; col[c + 5] = o.g; col[c + 6] = o.b; col[c + 7] = al;
        col[c + 8] = o.r; col[c + 9] = o.g; col[c + 10] = o.b; col[c + 11] = 0;
      }
      rb.geo.attributes.position.needsUpdate = true; rb.geo.attributes.color.needsUpdate = true;
      rb.geo.setDrawRange(0, (n - 1) * 12);
    }
  }
  const hexRGB = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
  const SMOKE_CORE_206 = { life: 3.35, w0: 0.62, w1: 5.6, r: 0.93, g: 0.93, b: 0.92, a: 0.38, rise: 0.78, spread: 1.15, fade: 1.55, soft: true };
  const JET_TRAIL = { life: 3.8, w0: 0.42, w1: 5.4, r: 0.97, g: 0.98, b: 1.0, a: 0.20, rise: 0.28, spread: 0.32, fade: 1.85 };
  const SMOKE_RB = { life: 5.2, w0: 1.85, w1: 8.4, r: 0.92, g: 0.92, b: 0.94, a: 0.94, rise: 1.18, spread: 1.35, fade: 0.92 };
  const FLAME_RB = { life: 0.28, w0: 0.78, w1: 0.10, r: 1, g: 0.50, b: 0.10, a: 1.0, add: true, fade: 0.62 };
  const EMISS_RB = { life: 3.4, w0: 0.5, w1: 4.2, r: 0.78, g: 0.8, b: 0.84, a: 0.7, rise: 1.2, spread: 1.0, fade: 1.2 };
  const BOMB_RB = { life: 2.8, w0: 0.7, w1: 4.6, r: 0.86, g: 0.86, b: 0.84, a: 0.42, rise: 0.8, spread: 1.1, fade: 1.15 };
  const TIP_RB = { life: 1.45, w0: 0.13, w1: 0.48, r: 0.96, g: 0.98, b: 1.0, a: 0.28, add: false, fade: 2.05 };
  let wtRb = [null, null], wtOn = false, dbgG = 0, dbgCam = null;
  function spawnDebris(p, n, speed, inherit) {
    let k = 0;
    for (const d of debris) {
      if (k >= n) break;
      if (d.active) continue;
      k++;
      d.active = true; d.life = 2.2 + Math.random() * 1.2;
      d.p.copy(p).add(tA.set((Math.random() - 0.5) * 4, 1 + Math.random() * 3, (Math.random() - 0.5) * 4));
      d.v.set((Math.random() - 0.5) * speed, speed * 0.3 + Math.random() * speed * 0.6, (Math.random() - 0.5) * speed);
      if (inherit) d.v.addScaledVector(inherit, 0.25);
      d.spin.set(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6);
      d.g.scale.setScalar(0.8 + Math.random() * 1.6);
      d.g.position.copy(d.p); d.g.visible = true;
    }
  }
  function explode(p, size = 12, big = 1) {
    combatFx.blast(p, size * 0.72, big * 0.7);
    size *= 1.12;
    { const d0 = camera.position.distanceTo(p); if (d0 < 90) size *= Math.max(0.28, d0 / 90); }
    const e = explosions.find((x) => !x.active) || explosions[0];
    e.active = false; e.g.visible = false;
    const std = WS.kind === "std";
    const nf = Math.round(5 + big * 3);
    for (let i = 0; i < nf; i++) {
      tA.set(rng() - 0.5, rng() * 0.8 - 0.05, rng() - 0.5).normalize().multiplyScalar(size * (0.28 + rng() * 1.1));
      fx(tB.copy(p).addScaledVector(tA, 0.1), tA, size * 0.22, size * (0.42 + rng() * 0.28), 0.38 + rng() * 0.28, std ? (rng() < 0.35 ? 0xffe0a0 : rng() < 0.6 ? 0xff8a28 : 0xff4a14) : (rng() < 0.4 ? 0xffffff : WS.fx), -3, 1.8);
    }
    const ns = Math.round(4 + big * 2);
    for (let i = 0; i < ns; i++) {
      tA.set(rng() - 0.5, rng() * 0.9, rng() - 0.5).normalize().multiplyScalar(size * (2.2 + rng() * 3.4));
      fx(p, tA, Math.max(0.28, size * 0.03), 0.08, 0.28 + rng() * 0.35, std ? (rng() < 0.5 ? 0xffb040 : 0xff6a20) : (rng() < 0.5 ? 0xffffff : WS.fx), GRAV * 0.6, 0.5);
    }
    fx(p, null, size * 0.08, size * 0.14, 0.05, 0xfff4d0, 0, 0);
    fx(p, null, size * 0.12, size * 0.20, 0.10, 0xffc878, 0, 0);
    fx(p, null, size * 0.16, size * 0.26, 0.14, std ? 0xff8a30 : WS.fx, 0, 0);
    const sm = std ? 6 + big * 2 : 3;
    for (let i = 0; i < sm; i++) {
      tA.set(rng() - 0.5, 0.35 + rng() * 0.8, rng() - 0.5).multiplyScalar(size * 0.85);
      tA.y += size * (0.55 + big * 0.22);
      puff(tB.copy(p).add(tA.clone().multiplyScalar(0.18)), tA.multiplyScalar(0.42), size * 0.16, size * (0.72 + rng() * 0.32), std ? 5.2 + rng() * 1.8 : 1.6, std ? (rng() < 0.5 ? 0xf0e2cc : 0xe4d6c2) : WS.fx, false);
    }
    if (big >= 1.4) spawnDebris(p, 3 + Math.round(big * 2), size * 2.4);
    if (std) {
      fx(p, null, size * 0.22, size * 0.38, 0.05, 0xffe0a8, 0, 0);
      fx(p, null, size * 0.32, size * 0.52, 0.12, 0xff7a22, 0, 0);
      const nd = Math.round(3 + big * 2);
      for (let i = 0; i < nd; i++) { tA.set(rng() - 0.5, rng() * 0.8 + 0.1, rng() - 0.5).normalize().multiplyScalar(size * (4 + rng() * 4)); fx(p, tA, Math.max(0.35, size * 0.04), 0.1, 0.35 + rng() * 0.3, rng() < 0.5 ? 0xffd080 : 0xff8030, GRAV * 0.8, 0.3); }
    }
    const d = camera.position.distanceTo(p);
    audio.explosion(big, d);
    boomLight.position.copy(p); boomLight.position.y += size * 0.5; boomLight.distance = size * 18; boomLight.intensity = Math.max(boomLight.intensity, Math.min(48, size * (2.4 + big * 1.6)));
    try { const bp = p.clone(); if (terrain.isWater(bp.x, bp.z)) bp.y += Math.max(6, size * 0.42); cinemaFx.spawnBoom(bp, size, big); } catch { /* ignore */ }
    if (big >= 1.35) {
      try { cinemaFx.spawnBoom(tB.copy(p).add(tA.set((rng() - 0.5) * size * 0.35, size * 0.18, (rng() - 0.5) * size * 0.35)), size * 0.42, big * 0.5); } catch { /* ignore */ }
    }
  }

  // ---------- player ----------
  function makePlayer(colorKey) {
    if (plane) scene.remove(plane);
    shieldFx = null;
    const env = photoEnv || initEnv(renderer);
    if (craft === "roadster") {
      plane = createRoadster();
      plane.scale.setScalar(craftScale());
    } else if (craft === "chopper") {
      plane = createPlayerChopper();
      plane.scale.setScalar(craftScale());
      plane.traverse((o) => {
        if (!o.isMesh || !o.material || o.material.isMeshBasicMaterial) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m) continue;
          m.fog = false;
          if (m.envMapIntensity != null) m.envMapIntensity = 1.25;
          m.needsUpdate = true;
        }
      });
    } else if (craft === "wright") {
      plane = createWrightFlyer();
      plane.scale.setScalar(craftScale());
    } else if (craft === "warbird") {
      plane = createWarbird();
      plane.scale.setScalar(craftScale());
    } else if (craft === "spacecraft") {
      plane = createSpacecraft();
      plane.scale.setScalar(craftScale());
    } else {
      plane = createPlayerJet(colorKey, JET_TYPES[colorKey] || null);
      plane.scale.setScalar(craftScale());
      try { applyJetSkin(plane, env); } catch (e) { console.warn(e); }
      plane.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      plane.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m) continue;
          m.fog = false;
          if (m.isMeshBasicMaterial) continue;
          if (m.transparent && (m.opacity == null || m.opacity < 0.98)) {
            if (m.envMapIntensity != null) m.envMapIntensity = 1.05;
            continue;
          }
          if (m.metalness != null) m.metalness = 0.55;
          if (m.roughness != null) m.roughness = 0.42;
          if (m.envMapIntensity != null) m.envMapIntensity = 0.92;
          if (m.clearcoat != null) m.clearcoat = 0.18;
          m.normalMap = null;
          m.roughnessMap = null;
          m.bumpMap = null;
          if (m.emissive) { m.emissive.setHex(0x1c232e); m.emissiveIntensity = 0.05; }
          m.needsUpdate = true;
        }
      });
    }
    muzzle.scale.setScalar(0.5);
    plane.add(muzzle);
    muzzleL.position.set(-1.55, -0.22, -7.4); muzzleR.position.set(1.55, -0.22, -7.4);
    muzzleL.scale.setScalar(0.55); muzzleR.scale.setScalar(0.55);
    plane.add(muzzleL, muzzleR);
    hideMuzzleFlash();
    scene.add(plane);
    setCockpitMode(plane, viewMode === "cockpit");
    hideMuzzleFlash();
    if (craft === "roadster") setRoadsterCockpit(plane, viewMode === "cockpit");
    if (plane) plane.visible = viewMode !== "cockpit";
    if (plane?.userData?.setGear) plane.userData.setGear(gearAnim);
    if (photoEnv) { try { applyEnvToScene(scene, photoEnv); } catch { /* ignore */ } }
  }
  function deployLevelCraft() {
    if (!L) return craft;
    craft = craftForLevel(L.n);
    makePlayer(L.run?.jet || "viper");
    if (player && plane) { plane.position.copy(player.pos); plane.quaternion.copy(player.q); }
    if (craft === "roadster") events.toast?.("ROADSTER ROCKET DEPLOYED", "good");
    if (craft === "chopper") events.toast?.("CHOPPER CAS DEPLOYED", "good");
    if (craft === "wright") events.toast?.("WRIGHT 1903 FLYER", "good");
    if (craft === "warbird") events.toast?.("WW2 WARBIRD", "good");
    if (craft === "spacecraft") events.toast?.("ORBITAL SPACECRAFT", "good");
    return craft;
  }
  function setCraft(next) {
    craftPick = isCraftId(next) ? next : craftPick;
    try { if (craftPick) sessionStorage.setItem("jet-craft-session", craftPick); } catch { /* ignore */ }
    craft = craftForLevel(L?.n);
    try { if (craftPick) localStorage.setItem("jet-craft-pick", craftPick); } catch { /* ignore */ }
    try {
      if (plane) {
        const keep = player ? { p: player.pos.clone(), q: player.q.clone() } : null;
        makePlayer(L?.run?.jet || "viper");
        if (keep) { plane.position.copy(keep.p); plane.quaternion.copy(keep.q); }
        setCockpitMode(plane, viewMode === "cockpit");
        hideMuzzleFlash();
        if (craft === "roadster") setRoadsterCockpit(plane, viewMode === "cockpit");
      }
    } catch (e) {
      console.warn("setCraft", e);
      try { craft = "jet"; makePlayer(L?.run?.jet || "viper"); } catch { /* keep previous craft if rebuild fails */ }
    }
    const names = { roadster: "ROADSTER ROCKET DEPLOYED", chopper: "CHOPPER CAS DEPLOYED", wright: "WRIGHT 1903 FLYER", warbird: "WW2 WARBIRD", spacecraft: "ORBITAL SPACECRAFT", jet: "FIGHTER JET" };
    events.toast?.(names[craft] || "FIGHTER JET", "good");
    return craft;
  }

  // ---------- spawning helpers ----------
  function landSpot(cx, cz, rMin, rMax, tries = 60) {
    for (let i = 0; i < tries; i++) {
      const a = rng() * Math.PI * 2, r = rMin + rng() * (rMax - rMin);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (Math.abs(x - center.x) > half - 500 || Math.abs(z - center.z) > half - 500) continue;
      if (terrain.isWater(x, z)) continue;
      const h = groundAt(x, z);
      const sl = Math.abs(groundAt(x + 25, z) - h) + Math.abs(groundAt(x, z + 25) - h);
      if (sl > 42) continue;
      return new THREE.Vector3(x, h, z);
    }
    return null;
  }
  function waterSpot(cx, cz, rMax, ext = 120) {
    for (let i = 0; i < 420; i++) {
      const a = rng() * Math.PI * 2, r = 300 + rng() * rMax;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (Math.abs(x - center.x) > half - 400 || Math.abs(z - center.z) > half - 400) continue;
      let ok = true;
      for (const [dx, dz] of [[0, 0], [ext, 0], [-ext, 0], [0, ext], [0, -ext]]) if (!terrain.isWater(x + dx, z + dz)) { ok = false; break; }
      if (ok) return new THREE.Vector3(x, 0, z);
    }
    for (let i = 0; i < 80; i++) {
      const a = (i / 80) * Math.PI * 2, r = Math.min(rMax, half * 0.72);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (terrain.isWater(x, z)) return new THREE.Vector3(x, 0, z);
    }
    for (let z = center.z - half + 700; z <= center.z + half - 700; z += 260) {
      for (let x = center.x - half + 700; x <= center.x + half - 700; x += 260) {
        if (terrain.isWater(x, z) && terrain.isWater(x + 90, z) && terrain.isWater(x - 90, z) && terrain.isWater(x, z + 90)) return new THREE.Vector3(x, 0, z);
      }
    }
    return null;
  }
  // silhouette glow: back-face shell expanded in SCREEN space (constant pixel width whatever the model scale); faint close up, strong far away
  let aimPos = null;   // where the bomb aim marker sits (snapped target or raw impact point)
  let bombLock = null;   // ground target the bomb aim marker is snapped to
  const GLOW_KINDS = new Set(["jet", "tank", "sam", "ship", "drone", "flak"]);
  const glowVp = { value: new THREE.Vector2(innerWidth, innerHeight) };
  function addGlow(t) {
    if (!GLOW_KINDS.has(t.kind)) return;
    const mat = new THREE.MeshBasicMaterial({ color: t.kind === "jet" || t.kind === "drone" ? 0xff4a38 : t.kind === "ship" ? 0xb86cff : 0xff9a3a, side: THREE.BackSide, transparent: true, opacity: 0.08, blending: THREE.NormalBlending, depthWrite: false, fog: false });
    const u = { value: 1 }; mat.userData.px = u;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uPx = u; sh.uniforms.uVp = glowVp;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uPx; uniform vec2 uVp;").replace("#include <project_vertex>", "#include <project_vertex>\n{ vec3 gn = normalize(normalMatrix * normal); vec2 go = (projectionMatrix * vec4(gn, 0.0)).xy; if (length(go) > 1e-4) gl_Position.xy += normalize(go) * uPx * 2.0 / uVp * gl_Position.w; }");
    };
    const ms = [];
    t.obj.traverse((m) => { if (m.isMesh && m.geometry && m.geometry.attributes.normal && !m.material.transparent) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); ms.push([m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z), m]); } });
    ms.sort((a, b) => b[0] - a[0]);
    for (const [, m] of ms.slice(0, 10)) { const c = new THREE.Mesh(m.geometry, mat); c.renderOrder = 2; c.frustumCulled = false; m.add(c); }
    t.glow = mat;
  }
  function updateGlows() {
    glowVp.value.set(innerWidth, innerHeight);
    const night = !!(L && L.time === "night");
    for (const t of targets) {
      if (!t.glow) continue;
      const d = camera.position.distanceTo(t.pos);
      // Long range: a thin edge trace. Close in: fade the outline so the lit 3D shape reads.
      const u = THREE.MathUtils.clamp((d - 260) / 1500, 0, 1);
      const k = u * u * (3 - 2 * u);
      const air = t.kind === "jet" || t.kind === "boss" || t.kind === "bossweapon" || t.kind === "drone";
      const sea = t.kind === "ship";
      const col = air ? 0xff3a2a : sea ? 0xb86cff : 0xff9a3a;
      t.glow.color.setHex(col);
      t.glow.blending = THREE.NormalBlending;
      // Enemy jets keep a readable red rim at every combat range so the lock can sit on a visible aircraft.
      t.glow.opacity = air ? (night ? 0.62 : 0.48) : (night ? 0.22 : 0.16) * k;
      t.glow.userData.px.value = air ? (night ? 2.1 : 1.7) : (0.35 + (night ? 1.15 : 0.95) * k);
      const b = t.obj?.userData?.beacon;
      if (b) { b.visible = true; b.scale.setScalar(air ? (night ? 1.35 : 0.72) : (night ? 1.15 : 0.18)); }
      t.obj?.traverse?.((o) => {
        if (o.isSprite && o.material && o !== b) {
          o.material.opacity = (night ? 0.28 : 0.08) * Math.max(0.15, k);
          o.scale.setScalar((night ? 8 : 4.2) * (0.45 + 0.55 * k));
        }
      });
    }
    for (const a of allies) {
      if (!a.alive || !a.obj) continue;
      const b = a.obj.userData?.beacon;
      if (b) { b.visible = true; b.scale.setScalar(night ? 1.8 : 0.35); }
      a.obj.traverse((o) => { if (o.isSprite && o.material) { o.scale.setScalar(night ? 28 : 15); o.material.opacity = night ? 1 : 0.85; o.material.color.setHex(0x3dff8b); } });
    }
  }
  function addTarget(kind, obj, pos, extra = {}) {
    obj.position.copy(pos);
    scene.add(obj);
    const gsc = { tank: 2.05, base: 2.25, flak: 2.2, sam: 2.25, ship: 2.8, jet: 2.6, infantry: 2.4 }[kind] || 1;   // readable military scale; pads stay base-sized
    if (gsc !== 1) { obj.scale.multiplyScalar(gsc); obj.userData.radius = (obj.userData.radius || 10) * gsc; }
    const t = { kind, obj, pos: obj.position, vel: V(), hp: extra.hp || HP[kind] || 5, alive: true, radius: (obj.userData.radius || 10) * 1.6, objective: progress[kind] != null, heading: rng() * Math.PI * 2, cool: 2 + rng() * 4, t: rng() * 10, ...extra };
    t.maxHp = t.hp;
    targets.push(t); addGlow(t);
    try { dressTarget(t, { groundAt, biomeId: L?.biome80?.id || L?.biome }); } catch (e) { console.warn("dress", e); }
    if (kind === "jet" && !extra.heli) try { attachJetSignature(t); } catch { /* ignore */ }
    return t;
  }

  const baseCenters = [];
  function spawnBases(count, zoneC) {
    // army bases: compact clusters of buildings on flat ground
    const subs = ["hangar", "fuel", "radar", "bunker", "fuel", "bunker", "hangar", "radar"];
    let placed = 0, guard = 0;
    while (placed < count && guard++ < 12) {
      let c = null;
      for (let k = 0; k < 40 && !c; k++) {
        const q = landSpot(zoneC.x, zoneC.z, 500, 5600, 20);
        if (!q) continue;
        let flat = true;
        for (const [dx, dz] of [[60, 0], [-60, 0], [0, 60], [0, -60]]) if (Math.abs(groundAt(q.x + dx, q.z + dz) - q.y) > 9) { flat = false; break; }
        if (flat) c = q;
      }
      if (!c) continue;
      baseCenters.push(c);
      const n = Math.min(count - placed, 4 + Math.floor(rng() * 2));
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2 + rng() * 0.4, r = 55 + rng() * 55;
        const p = new THREE.Vector3(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r);
        if (terrain.isWater(p.x, p.z)) continue;
        p.y = groundAt(p.x, p.z) + 0.1;
        const sub = subs[(placed + j) % subs.length];
        const t = addTarget("base", createBaseBuilding(sub), p, { sub });
        t.obj.rotation.y = rng() * Math.PI * 2; t.pos.y = p.y; placed++;
      }
    }
    return placed;
  }
  function nearBase(rMin, rMax) {
    if (baseCenters.length) { const c = baseCenters[Math.floor(rng() * baseCenters.length)]; const p = landSpot(c.x, c.z, rMin, rMax, 40); if (p) return p; }
    return null;
  }
  function spawnGround(kind, count, zoneC) {
    if (!count) return 0;
    let placed = 0;
    if (kind === "tank") {
      let i = 0, guard = 0;
      while (i < count && guard++ < 24) {
        const c = nearBase(120, 1100) || landSpot(zoneC.x, zoneC.z, 300, 4600);
        if (!c) continue;
        const hd = rng() * Math.PI * 2;
        for (let j = 0; j < 3 && i < count; j++, i++) {
          const p = c.clone().add(new THREE.Vector3(Math.sin(hd) * j * 70, 0, Math.cos(hd) * j * 70));
          if (terrain.isWater(p.x, p.z)) continue;
          p.y = groundAt(p.x, p.z);
          const jp = rng() < 0.4;
          const t = addTarget("tank", jp ? createJeep() : createTank(), p, { heading: hd });
          t.speed = (jp ? 6 + rng() * 4 : 3 + rng() * 3) * (1 - 0.5 * ezv()); placed++;
        }
      }
      return placed;
    }
    if (kind === "flak" || kind === "sam") {
      for (let i = 0; i < count; i++) {
        const p = nearBase(90, 900) || landSpot(zoneC.x, zoneC.z, 500, 5200);
        if (!p) continue;
        addTarget(kind, kind === "flak" ? createFlakGun() : createSamSite(), p); placed++;
      }
      return placed;
    }
    return 0;
  }
  function spawnGroundAhead(wave) {
    const kinds = ["tank", "tank", "flak"]; if (wave >= 3) kinds.push("sam", "tank"); if (wave >= 6) kinds.push("sam", "flak");
    const kind = kinds[Math.floor(rng() * kinds.length)];
    for (let tries = 0; tries < 30; tries++) {
      const a = -player.yaw - Math.PI / 2 + (rng() - 0.5) * 1.9, r = 2300 + rng() * 1700;
      const x = player.pos.x + Math.cos(a) * r, z = player.pos.z + Math.sin(a) * r;
      if (Math.abs(x - center.x) > half - 600 || Math.abs(z - center.z) > half - 600 || terrain.isWater(x, z)) continue;
      const h = groundAt(x, z); if (Math.abs(groundAt(x + 25, z) - h) + Math.abs(groundAt(x, z + 25) - h) > 16) continue;
      const p = new THREE.Vector3(x, h, z);
      if (kind === "tank") {
        const hd = rng() * Math.PI * 2;
        for (let j = 0; j < 2; j++) { const q = p.clone().add(new THREE.Vector3(Math.sin(hd) * j * 40, 0, Math.cos(hd) * j * 40)); q.y = groundAt(q.x, q.z); const jp = rng() < 0.4; const t = addTarget("tank", jp ? createJeep() : createTank(), q, { heading: hd }); t.speed = (jp ? 6 + rng() * 4 : 3 + rng() * 3) * (1 - 0.5 * ezv()); }
      } else addTarget(kind, kind === "flak" ? createFlakGun() : createSamSite(), p);
      return true;
    }
    return false;
  }
  // aircraft carrier: a friendly landing deck on open water
  let pad = null, landingOpen = false, landing = null;
  // b23: enemy warships (bow wake, mast, guns) and submarines that surface and dive. They count as kills but are never mission objectives.
  let chaseOn = false;
  function chaseTarget() {
    if (nearPad || landing || maneuver || crashing || ops) return null;
    let best = null, bd = 2200; const f = fwdFrom(player.yaw, player.pitch, V());
    for (const t of targets) { if (!t.alive || t.kind !== "jet" || t.heli) continue; tA.subVectors(t.pos, player.pos); const d = tA.length(); if (d < 80 || d > bd) continue; if (tA.normalize().dot(f) < 0.86) continue; best = t; bd = d; }
    return best;
  }
  function spawnQuotaShip() {
    const c = waterSpot(player.pos.x, player.pos.z, 4200) || waterSpot(center.x, center.z, half * 0.7); if (!c) return false;
    c.y = groundAt(c.x, c.z) + 0.5; const t = addTarget("ship", createWarship(), c, { heading: rng() * Math.PI * 2, speed: 3 + rng() * 2, hp: 12, sea: "war", quota: true }); t.objective = true;
    events.toast?.("Enemy warship spotted!", "warn"); return true;
  }
  // b32: a shot-down jet falls burning and its pilot ejects under a chute
  const wrecks = [];
  function addWreck(t) {
    const o = t.obj; scene.add(o);
    const chute = new THREE.Group();
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xf2f2f2, side: THREE.DoubleSide }));
    canopy.position.y = 7; chute.add(canopy);
    { /* b38: little pilot: olive flight suit, white helmet + dark visor, limbs, harness risers */
      const suit = new THREE.MeshLambertMaterial({ color: 0x4f5a34 }), helm = new THREE.MeshLambertMaterial({ color: 0xe8e8e2 }), vis = new THREE.MeshLambertMaterial({ color: 0x15181c }), boot = new THREE.MeshLambertMaterial({ color: 0x1b1b1b });
      const man = new THREE.Group(), add = (g, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.z = rz; man.add(o); return o; };
      add(new THREE.CapsuleGeometry(0.34, 0.75, 3, 8), suit, 0, 0, 0);
      add(new THREE.SphereGeometry(0.3, 10, 8), helm, 0, 0.82, 0); add(new THREE.SphereGeometry(0.2, 8, 6).scale(1.1, 0.6, 0.6), vis, 0, 0.82, -0.18);
      add(new THREE.CapsuleGeometry(0.11, 0.6, 2, 6), suit, -0.42, 0.48, 0, 0.5); add(new THREE.CapsuleGeometry(0.11, 0.6, 2, 6), suit, 0.42, 0.48, 0, -0.5);
      add(new THREE.CapsuleGeometry(0.13, 0.7, 2, 6), suit, -0.17, -0.85, 0, 0.12); add(new THREE.CapsuleGeometry(0.13, 0.7, 2, 6), suit, 0.17, -0.85, 0, -0.12);
      add(new THREE.BoxGeometry(0.2, 0.14, 0.32), boot, -0.22, -1.32, -0.06); add(new THREE.BoxGeometry(0.2, 0.14, 0.32), boot, 0.22, -1.32, -0.06);
      const rm = new THREE.LineBasicMaterial({ color: 0xdddddd }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) chute.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(sx * 0.3, 0.9, 0), V(sx * 3.4, 7, sz * 2.2)]), rm));
      man.scale.setScalar(1.25); chute.add(man); }
    chute.position.copy(t.pos).add(tA.set(0, 6, 0)); chute.visible = false; scene.add(chute);
    wrecks.push({ o, v: t.vel.clone().multiplyScalar(0.6), spin: (Math.random() - 0.5) * 3, t: 0, chute, cv: V(t.vel.x * 0.2, 14, t.vel.z * 0.2) });
  }
  function updateWrecks(dt) {
    for (let i = wrecks.length - 1; i >= 0; i--) {
      const w = wrecks[i]; w.t += dt;
      w.v.y -= 22 * dt; w.o.position.addScaledVector(w.v, dt); w.o.rotation.z += w.spin * dt; w.o.rotation.x += 0.5 * dt;
      if (Math.random() < dt * 30) puff(w.o.position, null, 3, 12, 2.2, Math.random() < 0.4 ? 0xff8a30 : 0x2a2a2a);
      if (w.t > 0.6) { w.chute.visible = true; w.cv.y += (-6 - w.cv.y) * Math.min(1, dt * 1.5); w.cv.x *= 0.98; w.cv.z *= 0.98; w.chute.position.addScaledVector(w.cv, dt); w.chute.rotation.z = Math.sin(w.t * 1.3) * 0.12; }
      const g = groundAt(w.o.position.x, w.o.position.z);
      if (w.o.visible && w.o.position.y < g + 3) { explode(w.o.position.clone(), 18, 1.4); w.o.visible = false; scene.remove(w.o); }
      if (w.chute.position.y < groundAt(w.chute.position.x, w.chute.position.z) + 1 || w.t > 60) { scene.remove(w.chute); w.chute.traverse((m) => { m.geometry?.dispose?.(); m.material?.dispose?.(); }); wrecks.splice(i, 1); }
    }
  }
  function spawnSea() {
    const n = (L && L.n) || 1;
    const ships = L.sea || 2, subs = n < 8 ? 0 : 1;
    let placed = 0;
    const spot = () => waterSpot(center.x, center.z, half * 0.7) || waterSpot(center.x, center.z, half * 0.7, 55);   // open sea first, then lakes
    for (let i = 0; i < ships; i++) {
      const c = spot(); if (!c) break;
      c.y = groundAt(c.x, c.z) + 0.5; const t = addTarget("ship", createWarship(), c, { heading: rng() * Math.PI * 2, speed: 3 + rng() * 2, hp: 12, sea: "war" }); t.objective = false; placed++;
    }
    for (let i = 0; i < subs; i++) {
      const c = spot(); if (!c) break;
      c.y = groundAt(c.x, c.z) + 0.4; const t = addTarget("ship", createSub(), c, { heading: rng() * Math.PI * 2, speed: 2 + rng() * 1.5, hp: 6, sea: "sub", ph: rng() * 32 }); t.objective = false; placed++;
    }
    return placed;
  }
  function spawnCarrier(zoneC) {
    const offs = [[0, 0], [0, 110], [0, -110], [0, 190], [0, -190], [45, 0], [-45, 0], [45, 150], [-45, -150]];
    for (let k = 0; k < 500; k++) {
      const wide = k > 250;
      const a = rng() * Math.PI * 2, r = 600 + rng() * (wide ? half - 800 : 4200);
      const cx = (wide ? center.x : zoneC.x) + Math.cos(a) * r, cz = (wide ? center.z : zoneC.z) + Math.sin(a) * r;
      if (Math.abs(cx - center.x) > half - 900 || Math.abs(cz - center.z) > half - 900) continue;
      const hd = Math.floor(rng() * 8) * Math.PI / 4;
      const sx = Math.sin(hd), sz = Math.cos(hd);
      let ok = true;
      for (const [dx, dz] of offs) { // dz along heading, dx sideways
        const x = cx + sx * dz + sz * dx, z = cz + sz * dz - sx * dx;
        if (!terrain.isWater(x, z)) { ok = false; break; }
      }
      if (!ok) continue;
      const obj = createCarrier();
      obj.position.set(cx, 0.4, cz);
      obj.rotation.y = hd + Math.PI;
      scene.add(obj);
      pad = { obj, pos: obj.position, heading: hd, speed: 5, deckTop: CARRIER.deckY + 0.4, t: 0 };
      try { stormFx.attach(obj); } catch (e) { console.warn("storm92", e); }
      for (const [ex, ez] of [[-90, 80], [95, -70], [-70, -160], [110, 150]]) {
        const sx = cx + Math.sin(hd) * ez + Math.cos(hd) * ex;
        const sz = cz + Math.cos(hd) * ez - Math.sin(hd) * ex;
        if (!terrain.isWater(sx, sz)) continue;
        const ship = createWarship();
        const t = addTarget("ship", ship, new THREE.Vector3(sx, 0.5, sz), { heading: hd, speed: 4.2, hp: 12, sea: "war" });
        t.objective = false;
      }
      return true;
    }
    return false;
  }

  // b30: spawn in front of the player, 1.2-2.8 km, inside the view cone; chase = flying away (catchable, jinking left-right)
  function spawnXitroForces() {
    if (!player || !xitro.ready()) return;
    const o = xitro.origin();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = new THREE.Vector3(o.x + Math.cos(a) * 420, 0, o.z + Math.sin(a) * 420);
      p.y = Math.max(groundAt(p.x, p.z) + 70, 90);
      addTarget("drone", createDrone(), p, { hp: 2, speed: 70, yaw: a });
    }
    for (let i = 0; i < 3; i++) {
      try { spawnHeli(player.pos); } catch { /* ignore */ }
    }
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Vector3(o.x + ((i % 2) * 2 - 1) * 160, 0, o.z + (i - 1.5) * 140);
      p.y = groundAt(p.x, p.z) + 0.4;
      addTarget("tank", createJeep(), p, { hp: 5, heading: rng() * 6.28, weaponTruck: true });
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const p = new THREE.Vector3(o.x + Math.cos(a) * 2100, 0, o.z + Math.sin(a) * 2100);
      p.y = groundAt(p.x, p.z) + 0.5;
      addTarget("ship", createShip(false), p, { hp: 10 });
    }
  }
  function spawnJetAhead(near, chase) {
    const t = spawnJet(near), f = fwdFrom(player.yaw, 0, V()); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); else f.normalize();
    const a = (rng() - 0.5) * 0.22, d = chase ? 720 + rng() * 120 : 820 + rng() * 140, c = Math.cos(a), sn = Math.sin(a);
    const dir = V().set(f.x * c - f.z * sn, 0, f.x * sn + f.z * c);
    t.pos.set(near.x + dir.x * d, 0, near.z + dir.z * d); t.pos.y = Math.max(groundAt(t.pos.x, t.pos.z) + 420, near.y + (rng() - 0.5) * 80); t.holdY = t.pos.y;
    if (chase) { t.mode = "flee"; t.baseYaw = t.yaw = player.yaw; t.engageAt = 9 + rng() * 3; t.speed = THREE.MathUtils.clamp(player.speed * 0.96, 168, 236); t.jink = 1; t.passed = false; }
    else { t.baseYaw = t.yaw = Math.atan2(-(near.x - t.pos.x), -(near.z - t.pos.z)); t.mode = "head"; t.passed = false; t.slal = 0; t.speed = Math.max(t.speed || 0, 940); t.engageAt = 8; }
    return t;
  }
  function spawnJet(near) {
    const fw = fwdFrom(player.yaw, 0, V()); fw.y = 0; if (fw.lengthSq() < 1e-6) fw.set(0, 0, -1); else fw.normalize();
    const spread = (rng() - 0.5) * 1.15;
    const c = Math.cos(spread), sn = Math.sin(spread);
    const dirx = fw.x * c - fw.z * sn, dirz = fw.x * sn + fw.z * c;
    const r = 780 + rng() * 160;
    const p = V().set(near.x + dirx * r, 0, near.z + dirz * r);
    // Do not clamp to the map edge: that collapses distant spawns onto the player.
    p.y = Math.max(groundAt(p.x, p.z) + 550, near.y + (rng() - 0.5) * 160);
    const mode = "head", baseYaw = Math.atan2(-(near.x - p.x), -(near.z - p.z));
    const t = addTarget("jet", createEnemyJet(L.run?.foe, FOE_TYPES[L.run?.foe]), p, { yaw: Math.atan2(-(near.x - p.x), -(near.z - p.z)), pitch: 0, bank: 0, speed: (112 + L.difficulty * 40) * (assist ? 0.84 + 0.16 * skill : 1) * (1 - 0.38 * ezv()), burst: 0, mcool: 6 + rng() * 5, flyby: rng() < 0.6, off: (rng() < 0.5 ? -1 : 1) * (55 + rng() * 90), fb: 0, ct: 0 });
    { const nn = (L && L.n) || 1; t.hp = t.maxHp = nn <= 3 ? 3 : nn <= 8 ? 4.6 : 6; }
    t.objective = progress.jet != null;
    t.waveId = waveN;
    t.mode = mode;
    if (mode === "flee" || mode === "cross" || mode === "head") {
      t.flyby = false; t.baseYaw = baseYaw; t.yaw = baseYaw; t.ph = rng() * 6.28; t.holdY = p.y; t.life = 0;
      t.engageAt = mode === "cross" ? 10 : mode === "head" ? 8 : 30 + rng() * 15;
      t.passed = false; t.slal = 0;
      t.speed = mode === "head" ? 920 + rng() * 80 : mode === "cross" ? 292 * (1 - 0.18 * ezv()) : THREE.MathUtils.clamp(player.speed * (1.08 - 0.06 * ezv()), 188, 286);
    }
    return t;
  }
  // evasive jet: weaves gently, never shoots, speed stays below the player's so it can be caught; later it turns to fight
  // an enemy that sees your missile coming may break hard and / or pop flares (more often on higher levels)
  function jetThreat(t, dt) {
    t.breakT = Math.max(0, (t.breakT || 0) - dt); t.flareCd = Math.max(0, (t.flareCd || 0) - dt);
    for (const r of rockets) {
      if (!r.active || r.target !== t || r.seen) continue;
      const d = r.p.distanceTo(t.pos);
      if (d > 1100) continue;
      r.seen = true;
      if (d < 380) continue;   // too late to react
      const n = (L && L.n) || 1, pD = THREE.MathUtils.clamp(0.1 + 0.06 * (n - 1), 0.1, 0.62), pF = THREE.MathUtils.clamp(0.08 + 0.05 * (n - 1), 0.08, 0.5);
      if (Math.random() < pD) { t.breakT = 1.7 + Math.random() * 0.7; t.breakDir = Math.random() < 0.5 ? -1 : 1; t.pull = Math.random() < 0.5 ? -1 : 1; }
      if (t.flareCd <= 0 && Math.random() < pF) { t.flareCd = 3; enemyFlares(t, r); }
    }
  }
  function settleChase(t) {
    if (!player || t.kind !== "jet" || t.heli) return;
    const f = fwdFrom(player.yaw, player.pitch, tA);
    const e = fwdFrom(t.yaw, t.pitch, tB);
    const slot = chaseSlot(
      { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw, fx: f.x, fy: f.y, fz: f.z },
      { x: t.pos.x, y: t.pos.y, z: t.pos.z, fx: e.x, fy: e.y, fz: e.z }
    );
    if (t.mode === "head" && !t.passed) return;
    if (t.mode === "flee" && t.life < 3.2) return;
    if (!slot.merge) return;
    t.mode = "flee";
    t.jink = 1;
    t.breakT = Math.max(t.breakT || 0, 1.9);
    t.breakDir = t.breakDir || (Math.random() < 0.5 ? -1 : 1);
    t.pull = Math.random() < 0.45 ? -1 : 1;
    t.speed = Math.max(t.speed, player.speed * 0.92);
    t.holdY = Math.max(t.pos.y + 40, groundAt(t.pos.x, t.pos.z) + 420);
    t.engageAt = Math.min(t.engageAt || 8, t.life + 2.4);
  }
  function updateEvader(t, dt) {
    settleChase(t);
    if (t.mode === "head") {
      const closing = tA.subVectors(player.pos, t.pos).dot(t.vel);
      if (!t.passed && closing < 0 && tA.length() > 90) { t.passed = true; t.life = 0; t.engageAt = 4.2; }
      if (!t.passed) t.life = 0;
    }
    if (t.mode === "head") {
      t.sp0 = t.sp0 || t.speed;
      if (!t.lane) t.lane = (Math.random() < 0.5 ? -1 : 1) * (70 + Math.random() * 50);
      if (!t.passed) {
        t.baseYaw = Math.atan2(-(player.pos.x - t.pos.x), -(player.pos.z - t.pos.z));
        t.speed += (Math.max(t.sp0 * 1.34, player.speed * 1.55 + 220) - t.speed) * Math.min(1, dt * 3.8);
        const rt = tD.set(Math.cos(t.yaw), 0, -Math.sin(t.yaw));
        t.pos.addScaledVector(rt, t.lane * dt * 0.12);
        if (t.pos.distanceTo(player.pos) < 70) t.pos.addScaledVector(rt, Math.sign(t.lane || 1) * 40 * dt);
      } else if (!t.slal) { t.slal = 1; t.mode = "flee"; t.jink = true; t.baseYaw = t.yaw; t.life = 0; t.engageAt = 4.2; t.holdY = Math.max(t.pos.y, groundAt(t.pos.x, t.pos.z) + 420); events.toast?.("BREAK TURN - CHASE HIM!"); }
      if (t.passed && Math.abs(controls.stick.roll) > 0.62) tailAid = t;
    }
    jetThreat(t, dt);
    const dist = t.pos.distanceTo(player.pos);   // b30: was undefined (crashed every chase / flee jet)
    t.life += dt; dogfightCues(t, dist);
    if (t.mode === "flee") {
      const dd = t.pos.distanceTo(player.pos);
      const keep = dd < 280 ? player.speed + 16 : dd < 620 ? player.speed * 0.94 : player.speed * 0.88;
      t.speed += (keep - t.speed) * Math.min(1, dt * (dd < 280 ? 2.2 : 1.1));
      if (dd > 780) t.baseYaw = Math.atan2(-(player.pos.x - t.pos.x), -(player.pos.z - t.pos.z));
    }
    const edge = half - 1100;
    if (Math.abs(t.pos.x - center.x) > edge || Math.abs(t.pos.z - center.z) > edge) t.baseYaw = Math.atan2(-(center.x - t.pos.x), -(center.z - t.pos.z));
    const wantYaw = t.baseYaw + (t.mode === "flee" ? (t.jink ? Math.sin(t.t * 1.25 + t.ph) * 2.1 + Math.sin(t.t * 2.6 + t.ph * 2) * 0.5 : Math.sin(t.t * 0.6 + t.ph) * 0.9) : Math.sin(t.t * 0.8 + t.ph) * 0.12);   // b30: chase target slaloms left-right
    let yr = THREE.MathUtils.clamp(wrapPi(wantYaw - t.yaw) * (t.jink ? 2.2 : 1.2), -(t.jink ? 1.1 : 0.6 - 0.3 * ezv()), t.jink ? 1.1 : 0.6 - 0.3 * ezv());
    if (t.breakT > 0) yr = t.breakDir * 2.2;
    t.yaw += yr * dt;
    t.bank += (THREE.MathUtils.clamp(-yr / 0.45, -1.15, 1.15) * 1.05 - t.bank) * dt * 3.6;
    if (t.mode === "flee") {   // b35: escape tricks: barrel rolls + flares when you lock him
      t.rollCd = (t.rollCd ?? 3 + Math.random() * 4) - dt;
      if (t.rollCd <= 0 && !t.rollT) { t.rollT = 1.1; t.rollDir = Math.random() < 0.5 ? -1 : 1; t.rollCd = 5 + Math.random() * 5; }
      if (t.rollT) { t.rollT = Math.max(0, t.rollT - dt); t.rollA = (t.rollA || 0) + t.rollDir * dt * Math.PI * 2 / 1.1; if (!t.rollT) t.rollA = 0; }
      if (lockTarget === t && (t.flCd = (t.flCd ?? 2) - dt) <= 0) { t.flCd = 4 + Math.random() * 3; try { enemyFlares(t, null); } catch { /* ignore */ } }
    }
    let wantPitch = THREE.MathUtils.clamp((t.holdY - t.pos.y) * 0.004 + Math.sin(t.t * 0.7 + t.ph) * (t.mode === "flee" ? 0.2 : 0.07), -0.35, 0.35);   // b35: fleeing jets jink up/down too
    if (t.breakT > 0) wantPitch = t.pull * 0.45;
    if (t.pos.y - groundAt(t.pos.x, t.pos.z) < 400) wantPitch = 0.4;
    t.pitch += THREE.MathUtils.clamp((wantPitch - t.pitch) * 1.2, -0.55, 0.55) * dt;   // b68: rate-limited pitch (no lurches)
    const pf = fwdFrom(player.yaw, player.pitch, V()), onSix = pf.dot(tD.subVectors(t.pos, player.pos).normalize()) > 0.65 && pf.dot(fwdFrom(t.yaw, t.pitch, V())) > 0.3;
    if (t.mode !== "head" && onSix && dist < 1500) { const desired = THREE.MathUtils.clamp(player.speed * (dist > 700 ? 0.9 : 0.98), 120, 230); t.speed += (desired - t.speed) * Math.min(1, dt * 0.8); t.cruise = t.speed; }
    fwdFrom(t.yaw, t.pitch, t.vel).multiplyScalar(t.speed);
    t.pos.addScaledVector(t.vel, dt);
    t.obj.rotation.set(t.pitch, t.yaw, -t.bank - (t.rollA || 0), "YXZ");
    t.obj.userData.beacon.visible = Math.sin(t.t * 7) > 0;
    t.obj.userData.burn?.(1, 0.85);
    try { tickJetSignature(t, scene, elapsed, puff); } catch { /* ignore */ }
    if (!t.rb) t.rb = rbStart(JET_TRAIL);
    tD.set(0, 0.2, 8.2).applyEuler(t.obj.rotation).add(t.pos);
    rbEmit(t.rb, tD);
    if (t.life > t.engageAt) t.mode = "chase";
  }


  // ---------- friendly forces ----------
  // Allied jets, tanks and ships fight the enemy next to the player. They live in `allies` (NOT in `targets`), so no player
  // weapon (gun, missile, bomb blast, flak) can ever damage them: there is no friendly fire by construction.
  const ALLY_HP = { jet: 10, tank: 14, ship: 30 };
  function addAlly(kind, obj, pos, extra = {}) {
    obj.position.copy(pos);
    scene.add(obj);
    const a = { kind, obj, pos: obj.position, vel: V(), hp: ALLY_HP[kind], maxHp: ALLY_HP[kind], alive: true, radius: kind === "ship" ? 22 : kind === "tank" ? 9 : 7,
      yaw: 0, pitch: 0, bank: 0, speed: 190, cool: 1 + rng() * 2, t: rng() * 10, heading: rng() * Math.PI * 2, burst: 0, bc: 0, slot: 0, respawnAt: 0, ...extra };
    allies.push(a);
    return a;
  }
  function spawnAllies(spec, nearP) {
    const n = spec || {};
    for (let i = 0; i < (n.jet || 0); i++) {
      const side = i % 2 ? 1 : -1, k = Math.floor(i / 2) + 1;
      const p = new THREE.Vector3(nearP.x + side * 150 * k, nearP.y + 10 * k, nearP.z - 260 - 80 * k);
      const a = addAlly("jet", createAllyJet(), p, { slot: side * k, speed: 195 });
      a.obj.rotation.set(0, 0, 0);
    }
    for (let i = 0, guard = 0; i < (n.tank || 0) && guard++ < 30;) {
      const c = landSpot(nearP.x, nearP.z - 500, 300, 2600, 30);
      if (!c) continue;
      const hd = Math.PI * (0.85 + rng() * 0.3); // roughly north, toward the enemy
      for (let j = 0; j < 2 && i < n.tank; j++, i++) {
        const q = c.clone().add(new THREE.Vector3(j * 36, 0, 0)); q.y = groundAt(q.x, q.z);
        addAlly("tank", createTank(true), q, { heading: hd, speed: 5 });
      }
    }
    for (let i = 0; i < (n.ship || 0); i++) {
      const c = waterSpot(center.x, center.z, half * 0.55);
      if (!c) break;
      c.y = 0.5;
      addAlly("ship", createShip(true), c, { heading: rng() * Math.PI * 2, speed: 4 });
    }
  }
  function nearestEnemy(pos, maxD, jetsOnly) {
    let best = null, bd = maxD;
    for (const t of targets) {
      if (!t.alive || (jetsOnly && t.kind !== "jet") || t.kind === "balloon") continue;
      const d = t.pos.distanceTo(pos);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  function allyShoot(origin, tgt, spread, speed = 900, dmg = 0.8) {
    const lead = origin.distanceTo(tgt.pos) / speed;
    tA.copy(tgt.pos).addScaledVector(tgt.vel, lead).sub(origin).normalize();
    tA.x += (Math.random() - 0.5) * spread * 2; tA.y += (Math.random() - 0.5) * spread * 2; tA.z += (Math.random() - 0.5) * spread * 2;
    bullets.push({ p: origin.clone(), v: tA.normalize().multiplyScalar(speed), life: 2.8, enemy: false, ally: true, dmg });
  }
  // FRIENDLY FIRE: stray gun rounds, missiles and bomb splash hurt allies and cost points (never locked or aimed at)
  function friendlyHit(a, n, pen) {
    if (!a.alive) return;
    if (elapsed - (a.ffT ?? -9) > 0.4) {
      a.ffT = elapsed; const p = Math.min(score, pen);
      score -= p; combo = 0; lastKillT = -99;
      events.onPop?.(-pen, 0, "friendly"); audio.hit?.();
    }
    a.byPlayer = true; damageAlly(a, n);
  }
  function damageAlly(a, n) {
    if (!a.alive) return;
    a.hp -= n;
    if (a.hp <= 0) killAlly(a);
  }
  function killAlly(a) {
    if (a.byPlayer) { const p = Math.min(score, 400); score -= p; events.onPop?.(-400, 0, "friendly"); }
    a.alive = false; a.obj.visible = false;
    explode(a.pos.clone().add(tA.set(0, a.kind === "ship" ? 6 : 3, 0)), a.kind === "ship" ? 28 : 15, a.kind === "ship" ? 1.8 : 1.1);
    if (a.kind === "jet") { spawnDebris(a.pos, 4, 55, a.vel); a.respawnAt = elapsed + 14; }
    events.toast?.(a.kind === "jet" ? "Ally jet down - reinforcements in 14s" : a.kind === "tank" ? "Ally tank lost" : "Ally ship lost");
  }
  function updateAllies(dt) {
    const hostile = L.calm ? 0 : L.hostile;
    for (const a of allies) {
      if (!a.alive) {
        if (a.kind === "jet" && a.respawnAt && elapsed >= a.respawnAt) {
          const ang = rng() * Math.PI * 2;
          a.pos.set(player.pos.x + Math.cos(ang) * 2200, player.pos.y + 60, player.pos.z + Math.sin(ang) * 2200);
          a.pos.x = THREE.MathUtils.clamp(a.pos.x, center.x - half + 800, center.x + half - 800);
          a.pos.z = THREE.MathUtils.clamp(a.pos.z, center.z - half + 800, center.z + half - 800);
          a.pos.y = Math.max(a.pos.y, groundAt(a.pos.x, a.pos.z) + 400);
          a.yaw = Math.atan2(-(player.pos.x - a.pos.x), -(player.pos.z - a.pos.z)); a.pitch = 0; a.hp = a.maxHp; a.alive = true; a.respawnAt = 0; a.obj.visible = true;
          events.toast?.("Ally jet back in the fight");
        }
        continue;
      }
      a.t += dt;
      if (a.kind === "jet") updateAllyJet(a, dt);
      else if (a.kind === "tank") {
        const tgt = nearestEnemy(a.pos, 4200, false);
        let want = a.heading;
        if (tgt) {
          const dx = tgt.pos.x - a.pos.x, dz = tgt.pos.z - a.pos.z;
          want = Math.atan2(dx, dz);
          const d = Math.hypot(dx, dz);
          a.speed = d > 1100 ? 6 : 0;
          if (d < 1700 && (a.cool -= dt) <= 0) { a.cool = 1.1 + Math.random() * 0.6; allyShoot(tA.copy(a.pos).add(tB.set(0, 4, 0)).clone(), tgt, 0.012, 800, 2.6); }
        } else a.speed = 4;
        a.heading += THREE.MathUtils.clamp(wrapPi(want - a.heading), -0.6 * dt, 0.6 * dt);
        const nx = a.pos.x + Math.sin(a.heading) * a.speed * dt, nz = a.pos.z + Math.cos(a.heading) * a.speed * dt;
        if (terrain.isWater(nx, nz) || Math.abs(nx - center.x) > half - 400 || Math.abs(nz - center.z) > half - 400) a.heading += Math.PI * 0.5 * dt * 4;
        else { a.vel.set(nx - a.pos.x, 0, nz - a.pos.z).divideScalar(Math.max(dt, 1e-3)); a.pos.x = nx; a.pos.z = nz; }
        a.pos.y = groundAt(a.pos.x, a.pos.z);
        a.obj.rotation.y = a.heading + Math.PI;
      } else if (a.kind === "ship") {
        const nx = a.pos.x + Math.sin(a.heading) * a.speed * dt, nz = a.pos.z + Math.cos(a.heading) * a.speed * dt;
        const ax = a.pos.x + Math.sin(a.heading) * 200, az = a.pos.z + Math.cos(a.heading) * 200;
        if (!terrain.isWater(ax, az)) a.heading += dt * 0.6;
        else { a.vel.set(nx - a.pos.x, 0, nz - a.pos.z).divideScalar(Math.max(dt, 1e-3)); a.pos.x = nx; a.pos.z = nz; }
        a.pos.y = 0.5 + Math.sin(a.t * 0.8) * 0.4 + waveAt(a.pos.x, a.pos.z);
        a.obj.rotation.set(Math.sin(a.t * 0.7) * 0.02, a.heading + Math.PI, Math.sin(a.t) * 0.03);
        if (rng() < dt * 2) puff(tA.copy(a.pos).add(tB.set(-Math.sin(a.heading) * 20, 1, -Math.cos(a.heading) * 20)), null, 3, 9, 1.8, 0xffffff);
        const tgt = nearestEnemy(a.pos, 2600, false);
        if (tgt && (a.cool -= dt) <= 0) { a.cool = 0.5; allyShoot(tA.copy(a.pos).add(tB.set(0, 10, 0)).clone(), tgt, 0.02, 800, 1.6); }
      }
    }
    // enemy fire at allies (separate from the fire at the player): ground and air enemies shoot the nearest ally in range
    if (hostile > 0) {
      for (const t of targets) {
        if (!t.alive || !(t.kind === "jet" || t.kind === "tank" || t.kind === "flak")) continue;
        t.ac = (t.ac || (0.5 + rng() * 1.5)) - dt;
        if (t.ac > 0) continue;
        t.ac = 1.2 + rng() * 1.2;
        let best = null, bd = t.kind === "jet" ? 1100 : 1500;
        for (const a of allies) { if (!a.alive) continue; const d = a.pos.distanceTo(t.pos); if (d < bd) { bd = d; best = a; } }
        if (!best) continue;
        const lead = bd / 800;
        tA.copy(best.pos).addScaledVector(best.vel, lead).sub(t.pos).normalize();
        tA.x += (Math.random() - 0.5) * 0.08; tA.y += (Math.random() - 0.5) * 0.08; tA.z += (Math.random() - 0.5) * 0.08;
        bullets.push({ p: t.pos.clone().add(tB.set(0, 4, 0)), v: tA.normalize().multiplyScalar(800), life: 1.9, enemy: true, atAlly: true });
      }
    }
  }
  function updateAllyJet(a, dt) {
    const tgt = nearestEnemy(a.pos, 3600, true) || nearestEnemy(a.pos, 2800, false);
    let goal = tB, speedT = 195;
    fwdFrom(a.yaw, a.pitch, tC);
    let dist = 0;
    if (tgt) {
      tA.subVectors(tgt.pos, a.pos); dist = tA.length();
      goal = tB.copy(tgt.pos).addScaledVector(tgt.vel, Math.min(1.5, dist / 700));
      if (tgt.kind !== "jet") goal.y = Math.max(goal.y + 150, groundAt(tgt.pos.x, tgt.pos.z) + 190);
      if (dist < 260 && tC.dot(tA) > 0) goal = tB.copy(a.pos).addScaledVector(tC, 320).add(tD.set(Math.cos(a.t) * 380, 140, Math.sin(a.t) * 380));
      speedT = 150;
    } else {
      fwdFrom(player.yaw, 0, tD);
      goal = tB.copy(player.pos).addScaledVector(tD, 380).addScaledVector(tA.set(tD.z, 0, -tD.x), a.slot * 150);
      goal.y = player.pos.y + 10;
      dist = goal.distanceTo(a.pos);
      speedT = THREE.MathUtils.clamp(player.speed + (dist - 120) * 0.5, 85, 200);
    }
    const gx = goal.x - a.pos.x, gz = goal.z - a.pos.z, gy = goal.y - a.pos.y;
    if (Math.max(Math.abs(a.pos.x - center.x), Math.abs(a.pos.z - center.z)) > half - 600) { tA.set(center.x - a.pos.x, 0, center.z - a.pos.z); a.yaw += THREE.MathUtils.clamp(wrapPi(Math.atan2(-tA.x, -tA.z) - a.yaw), -0.9 * dt, 0.9 * dt); }
    else {
      const wantYaw = Math.atan2(-gx, -gz), turn = 1.0;
      const yr = THREE.MathUtils.clamp(wrapPi(wantYaw - a.yaw) * 1.5, -turn, turn);
      a.yaw += yr * dt;
      a.bank += (THREE.MathUtils.clamp(-yr / turn, -1, 1) * 1.05 - a.bank) * dt * 2.5;
    }
    let wantPitch = THREE.MathUtils.clamp(Math.atan2(gy, Math.hypot(gx, gz)), -0.5, 0.5);
    const g = groundAt(a.pos.x, a.pos.z);
    if (a.pos.y - g < 170) wantPitch = 0.5;
    a.pitch += (wantPitch - a.pitch) * dt * 1.4;
    a.speed += (speedT - a.speed) * dt * 0.8;
    fwdFrom(a.yaw, a.pitch, a.vel).multiplyScalar(a.speed);
    a.pos.addScaledVector(a.vel, dt);
    a.obj.rotation.set(a.pitch, a.yaw, -a.bank, "YXZ");
    a.obj.userData.beacon.visible = Math.sin(a.t * 7) > 0;
    a.obj.userData.burn?.(1, 0);
    // shoot the target in short bursts
    if (tgt && dist < 950) {
      fwdFrom(a.yaw, a.pitch, tC);
      const ang = tC.angleTo(tA.subVectors(tgt.pos, a.pos).normalize());
      a.cool -= dt;
      if (ang < 0.18 && a.cool <= 0) { a.burst = 7; a.cool = 1.4 + Math.random(); }
      if (a.burst > 0 && (a.bc -= dt) <= 0) { a.burst--; a.bc = 0.08; allyShoot(tD.copy(a.pos).addScaledVector(tC, 6).clone(), tgt, 0.03, 950, 0.9); }
    }
  }

  function buildRings(spec, start, yaw0) {
    const night = L.time === "night";
    let p = start.clone(), yaw = yaw0;
    const n = (L.objectives.find((o) => o.kind === "ring") || { need: 6 }).need + 2;
    const step = spec.tight ? 560 : 700;
    for (let i = 0; i < n; i++) {
      yaw += (rng() - 0.5) * (spec.tight ? 0.9 : 0.5);
      const toC = Math.atan2(-(center.x - p.x), -(center.z - p.z));
      if (Math.hypot(p.x - center.x, p.z - center.z) > half * 0.6) yaw += wrapPi(toC - yaw) * 0.5;
      const prev = p.clone();
      p = p.clone().add(new THREE.Vector3(-Math.sin(yaw) * step, 0, -Math.cos(yaw) * step));
      const g = groundAt(p.x, p.z);
      let alt = start.y + (spec.tight ? (i % 2 ? 1 : -1) * (60 + rng() * 90) : (rng() - 0.5) * 50);
      p.y = Math.max(g + 140, alt);
      const ring = createRing(night);
      const r = spec.size / 2;
      ring.scale.setScalar(r);
      ring.position.copy(p);
      const dir = p.clone().sub(prev).normalize();
      ring.lookAt(p.clone().add(dir));
      scene.add(ring);
      rings.push({ obj: ring, pos: ring.position, n: dir, r, passed: false, popT: 0 });
    }
  }

  // ---------- load a level ----------
  async function load(level, opts = {}) {
    L = level;
    rng = mulberry32(level.seed ^ 0x5eed);
    clearWorld();
    events.onLoading?.("Loading " + level.place.name + "…", 0.05);
    try { await loadPhotoreal(); photoEnv = buildEnvFromSky(renderer, { force: true, key: "golden" }); if (photoEnv) setEnvTexture(photoEnv); } catch (e) { console.warn("photoreal", e); photoEnv = null; }
    terrain = await buildTerrain(level.place.lat, level.place.lon, { quality: opts.quality, biome: (level.biome80 || biomeForLevel(level.n))?.id, onProgress: (f) => events.onLoading?.(null, 0.05 + 0.75 * f) });
    terrain.getTerrainHeight = terrain.heightAt;
    events.onLoading?.("Deploying forces…", 0.85);
    scene.add(terrain.detail, terrain.far);
    // Build 95: the far ring reads as a cream horizon seam; the infinite ocean carries the skyline.
    if (terrain.far) terrain.far.visible = false;
    try { /* Build 82: keep procedural terrain; no pasted photo wallpaper. */ } catch (e) { console.warn(e); }
    half = terrain.half; center.copy(terrain.center);
    style.uCenter.value.set(center.x, center.z);
    style.uDesert.value = ((level.biome80 || biomeForLevel(level.n))?.id === "desert" || level.biome === "desert") ? 1 : 0;
    setQuality(opts.quality); for (const m of terrain.materials) { patchTerrain(m); m.needsUpdate = true; } setLake(terrain.lake);
    smokeMat.uniforms.uLight.value = level.time === "night" ? 0.3 : level.time === "dusk" || level.time === "dawn" ? 0.75 : 1;
    const biome80 = level.biome80 || biomeForLevel(level.n);
    level.biome80 = biome80;
    style.uDesert.value = biome80?.id === "desert" ? 1 : 0;
    if (!/[?&](time|weather)=/.test(location.search) && biome80 && !level.scenePreset) {
      level.time = biome80.time;
      level.weather = biome80.weather;
      if (level.run) { level.run.time = level.time; level.run.weather = level.weather; }
    }
    sky.apply(level.time, level.weather, { center, half, seed: (level.seed % 100000) + 1, terrain: terrain.materials, planet: level.run?.planet, season: level.run?.planetKey === "earth" ? SEASONS[level.run.season] : null });
    try { if (level.time !== "night") sky.applyBiome?.(biome80); } catch (e) { console.warn(e); }
    if (biome80?.id === "desert" || biome80?.id === "oasis") {
      style.uDesert.value = 1;
      for (const m of terrain.materials) { if (m?.color) m.color.setHex(biome80.id === "oasis" ? 0xc9923e : 0xc46a38); m.needsUpdate = true; }
    }
    if (biome80?.id === "city") {
      for (const m of terrain.materials) { if (m?.color) m.color.setHex(0xffffff); m.needsUpdate = true; }
    }
    const stormMood = level.weather === "storm" || !!level.carrier;
    const skyKey = skyKeyForMood({ title: false, time: level.time, weather: level.weather, biomeId: biome80?.id, carrier: !!level.carrier, sceneId: level.scenePreset || "" });
    const fogHex = skyKey === "storm" ? 0x1a2430 : (skyKey === "night" || level.time === "night") ? (biome80?.id === "city" || level.scenePreset === "city" ? 0x12183a : 0x0c1730) : biome80?.id === "city" ? 0x8ec4e8 : (biome80?.fog || fogColorFor(stormMood, level.time === "day" || level.time === "dawn").getHex());
    const fogC = new THREE.Color(fogHex);
    const fogD = (biome80?.haze || fogForMission(level.n, stormMood || level.weather === "fog", 0)) * (level.weather === "fog" ? 6.4 : (biome80?.id === "desert" ? 0.72 : 0.72));
    scene.fog = new THREE.FogExp2(fogC.getHex(), fogD);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMappingExposure = stormMood ? 0.78 : (level.time === "night" ? 0.52 : 1.08);
    if (biome80?.id === "city" || biome80?.id === "oasis") worldFx.clearLife?.();
    try { worldFx.setMood?.(stormMood); worldFx.setBiome?.(biome80); worldFx.setFog?.(fogC, fogD); if (biome80?.id !== "city" && biome80?.id !== "oasis") worldFx.addIslandLife(terrain); } catch (e) { console.warn(e); }
    try { sceneDress.build(terrain, biome80?.id, level.time === "night"); } catch (e) { console.warn("scene89", e); }
    try {
      const wantXitro = level.scenePreset === "xitropolin" || craftForLevel(level.n) === "roadster";
      if (wantXitro) { xitro.build(terrain, level.time === "night"); sceneDress.root.visible = false; }
      else xitro.clear();
    } catch (e) { console.warn("xitropolin", e); }
    try { applyTerrainSky(skyKey, stormMood, biome80); } catch (e) { console.warn(e); }

    for (const o of level.objectives) progress[o.kind] = 0;
    setTargetStyle(level.run?.tgt || "army");
    applyWeaponStyle(level.run?.planet);
    craft = craftForLevel(level.n);
    makePlayer(level.run?.jet || "viper");
    if (craft === "roadster") events.toast?.("ROADSTER ROCKET DEPLOYED", "good");
    if (craft === "chopper") events.toast?.("CHOPPER CAS DEPLOYED", "good");
    if (craft === "wright") events.toast?.("WRIGHT 1903 FLYER", "good");
    if (craft === "warbird") events.toast?.("WW2 WARBIRD", "good");
    if (craft === "spacecraft") events.toast?.("ORBITAL SPACECRAFT", "good");
    { const env = photoEnv || initEnv(renderer); for (const m of terrain.materials) { m.envMap = env; m.needsUpdate = true; } try { applyEnvToScene(scene, env); } catch (e) { console.warn(e); } }

    // spawn: south of centre heading north, biased toward the coast so ocean and islands read in chase view
    const sp = new THREE.Vector3(center.x, 0, center.z + Math.min(4000, half * 0.45));
    { const coast = waterSpot(center.x, center.z, half * 0.62); if (coast) { sp.x = coast.x; sp.z = coast.z; } }
    { const dx = sp.x - center.x, dz = sp.z - center.z, reach = Math.max(Math.abs(dx), Math.abs(dz)), maxR = Math.max(1800, half - 2200);
      if (reach > maxR) {
        const s = maxR / reach; sp.x = center.x + dx * s; sp.z = center.z + dz * s;
        if (!terrain.isWater(sp.x, sp.z)) { const wet = waterSpot(sp.x, sp.z, 2400); if (wet) { sp.x = wet.x; sp.z = wet.z; } }
      }
    }
    let maxH = 0;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; for (const r of [0, 800, 1800]) maxH = Math.max(maxH, groundAt(sp.x + Math.cos(a) * r, sp.z + Math.sin(a) * r)); }
    sp.y = Math.max(groundAt(sp.x, sp.z) + 168, Math.min(maxH + 90, 260), 188);
    player = { pos: sp, vel: V(), q: new THREE.Quaternion(), yaw: 0, pitch: 0, bank: 0, inverted: false, speed: 125, hp: 100, rockets: RACK, bombs: RACK, boost: 0, flares: 12 };
    try { if (L?.biome80?.id !== "city" && L?.biome80?.id !== "oasis") worldFx.addShowcaseIslands?.(sp.x, sp.z); } catch (e) { console.warn(e); }
    {
      let best = null, bd = 1e9;
      for (let r = 280; r <= 3600; r += 220) {
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          const lx = sp.x + Math.cos(a) * r, lz = sp.z + Math.sin(a) * r;
          if (terrain.isWater(lx, lz)) continue;
          const h = groundAt(lx, lz);
          if (h < 10) continue;
          const d = r - h * 2;
          if (d < bd) { bd = d; best = { x: lx, z: lz }; }
        }
        if (best) break;
      }
      if (best) player.yaw = Math.atan2(-(best.x - sp.x), -(best.z - sp.z));
    }
    rocketCd = bombCd = moabCd = 0; rocketRegen = bombRegen = 0; maneuver = null; crashing = null; wrecks.length = 0; lives = LIVES_MAX; moabs = 1; shields = 1; shieldT = 0; shieldFade = 0; laserT = 0; overdriveT = 0; stealthT = 0; wingmanT = 0; rapidT = 0; stealthOn = false; stealthFx = null; wingAlly = null; ejClean(); invulnUntil = 0; heat = 0; overheated = false; lowAlt = false; voiceT = 0;
    landing = null; landingOpen = false; pad = null; baseCenters.length = 0;
    plane.visible = true;
    const zone = new THREE.Vector3(center.x, 0, center.z - 1800);

    // army bases first, then the units that defend them
    const g = level.ground;
    spawnBases(g.base || 0, zone);
    spawnGround("tank", g.tank || 0, zone);
    spawnGround("flak", g.flak || 0, zone);
    spawnGround("sam", g.sam || 0, zone);
    try { spawnSea(); } catch (e) { console.warn(e); }
    try { spawnCasForces({ addTarget, landSpot, groundAt, zone, rng, player: { pos: sp }, missionKind: level.missionKind }); } catch (e) { console.warn("cas", e); }
    for (const o of level.objectives) {
      if (o.kind === "land" || o.kind === "jet") continue;
      const have = targets.filter((t) => t.kind === o.kind).length;
      if (have < o.need) { o.need = Math.max(1, have); o.label = o.label.replace(/\d+/, String(o.need)); }
    }
    // Count exactly what successfully spawned, including sea targets; no impossible quotas.
    for (const kind of ["base", "tank", "flak", "sam", "ship", "infantry"]) {
      const need = targets.filter(t => t.kind === kind && t.alive).length;
      const i = level.objectives.findIndex(o => o.kind === kind);
      const wanted = i >= 0;
      if (i >= 0) level.objectives.splice(i, 1);
      if (wanted && need) { level.objectives.push({ kind, need, label: kind === "infantry" ? `Clear ${need} infantry` : `Destroy ${need} ${kind} targets` }); progress[kind] = 0; }
      else delete progress[kind];
    }
    for (const t of targets) { t.objective = progress[t.kind] != null; try { seatTarget(t, groundAt); } catch { /* ignore */ } }
    // carrier (only where there is open sea); otherwise drop the landing objective
    if (level.carrier && !spawnCarrier(zone)) {
      const i = level.objectives.findIndex((o) => o.kind === "land");
      if (i >= 0) level.objectives.splice(i, 1);
      delete progress.land;
    }
    // jets
    jetSpawner = null;
    {
      const need = progress.jet != null ? level.objectives.find((o) => o.kind === "jet").need : (level.jets || 2);
      const atOnce = Math.min(need + 2, 3 + Math.round(level.difficulty * 4));
      const early = (level.n || 1) < 6 ? 2 : (level.n || 1) < 15 ? 3 : 4;
      jetSpawner = { remaining: need, atOnce: Math.min(need, early), n: 0 };
    }
    groundWave = { t: 32, n: 0 }; allDone = false; waveT = -14; heliT = 22;
    spawnAllies(level.allies, sp);
    if (strip) { scene.remove(strip.obj); strip = null; } ops = null; camCut = null; fuelV = 1; fuelWarn = 0;
    if (!level.carrierOnly) { try { spawnStrip(sp); } catch (e) { console.warn(e); } }
    viewMode = "chase";
    setCockpitMode(plane, false);
    hideMuzzleFlash();
    controls.setLookMode(viewMode);
    timeLeft = opts.seconds || 150; elapsed = 0; score = 0; ended = false;
    Object.assign(stats, { shots: 0, hits: 0, rockets: 0, bombs: 0, kills: {}, rings: 0, damage: 0, crashes: 0, loops: 0 });
    criticalUntil = 0; bossSpawned = false; lastDamage = -10; serviceAt = 0; flareAt = -9;
    combo = 0; lastKillT = -99; waveT = -14; fires.length = 0; orbitAccum = 0; lastYaw = 0; lockTarget = null; lockCand = null; lockTime = 0;
    waveN = 1; aceSpawned = false; waveCool = 0; waveKills = 0; waveMaxCombo = 1; waveHold = false; waveDmg0 = 0;
    try { hideWaveBanner(); } catch { /* ignore */ }
    try { cinemaFx.clear(); } catch { /* ignore */ }
    plane.position.copy(player.pos);
    updatePlaneTransform();
    if (craft === "chopper") {
      ops = null; camCut = null; gearAnim = gearWant = 0;
      const land = landSpot(player.pos.x, player.pos.z, 40, 1400) || landSpot(center.x, center.z, 200, 2800);
      if (land) { player.pos.x = land.x; player.pos.z = land.z; }
      player.pos.y = groundAt(player.pos.x, player.pos.z) + 118;
      player.speed = 22; player.vf = 18; player.vh = 0; player.vy = 0;
      player.pitch = -0.16; player.q.setFromEuler(_eu.set(-0.16, player.yaw, 0, "YXZ"));
      updatePlaneTransform();
      try {
        const ahead = landSpot(player.pos.x, player.pos.z, 90, 260);
        if (ahead) {
          for (let s = 0; s < 8; s++) {
            const p = ahead.clone(); p.x += (s % 4) * 8; p.z += Math.floor(s / 4) * 10; p.y = groundAt(p.x, p.z);
            addTarget("infantry", soldierMesh(false), p, { hp: 2, heading: player.yaw, squad: 9, role: s === 7 ? "manpads" : s === 6 ? "rpg" : "rifle" });
          }
        }
      } catch (e) { console.warn(e); }
    } else if (strip && !opts.noTakeoff) { reseatStrip(); parkAtStart(); } else { gearAnim = gearWant = 0; plane.userData.setGear?.(0); }
    if (xitro.ready() && player) {
      const o = xitro.origin();
      player.pos.set(o.x, xitro.roadHeight(o.x, o.z + 180, groundAt) + 86, o.z + 180);
      player.yaw = 0; player.pitch = 0; player.bank = 0;
      player.q.setFromEuler(_eu.set(0, 0, 0, "YXZ"));
      try { spawnXitroForces(); } catch (e) { console.warn("xitro forces", e); }
    }
    scatterGifts();
    snapCamera();
    events.onLoading?.("Ready", 1);
    return {};
  }

  function clearWorld() {
    if (TS.on) { TS.on = false; tsClear(); }
    for (const t of targets) scene.remove(t.obj);
    targets.length = 0;
    if (stealthOn) cloakPlane(false);
    clearWingman();
    overdriveT = stealthT = wingmanT = rapidT = 0;
    for (const a of allies) scene.remove(a.obj);
    allies.length = 0;
    for (const r of rings) scene.remove(r.obj);
    rings.length = 0;
    if (pad) { scene.remove(pad.obj); pad = null; }
    try { stormFx.clear(); } catch { /* ignore */ }
    try { moabFx.clear(); } catch { /* ignore */ }
    if (strip) { scene.remove(strip.obj); strip = null; } ops = null; camCut = null;
    combatFx.clear();
    fxs.length = 0; for (const sh of shocks) { sh.active = false; sh.m.visible = false; }
    for (const k of Object.keys(progress)) delete progress[k];
    bullets.length = 0; puffs.length = 0; rbClear(); wtRb = [null, null]; wtOn = false; for (const f of flares) scene.remove(f.spr); flares.length = 0; WC.state = "idle"; WC.obj = null; wcStandby(); hardIdx = 0;
    for (const p of [...rockets, ...missiles, ...bombs]) { p.active = false; p.o.visible = false; }
    for (const e of explosions) { e.active = false; e.g.visible = false; }
    for (const d of debris) { d.active = false; d.g.visible = false; }
    try { cinemaFx.clear(); } catch { /* ignore */ }
    for (const z of prizes) scene.remove(z.mesh); prizes.length = 0;
    if (terrain) { scene.remove(terrain.detail, terrain.far); terrain.dispose(); terrain = null; }
    try { sceneDress.clear(); } catch { /* ignore */ }
  }

  // ---------- flight ----------
  // b25: cheap soft ground shadow of the jet (no shadow maps: smooth on iPhone). Grows and fades with altitude, follows the jet's heading.
  let blobSh = null;
  function updateBlobShadow() {
    if (!blobSh) {
      const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
      x.translate(32, 32);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, "rgba(0,0,0,.85)"); g.addColorStop(0.45, "rgba(0,0,0,.5)"); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 30, 30, 0, 0, 7); x.fill();
      const tex = new THREE.CanvasTexture(c);
      blobSh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      blobSh.renderOrder = 2; blobSh.frustumCulled = false; scene.add(blobSh);
    }
    if (!plane || !player || crashing || viewMode === "cockpit") { blobSh.visible = false; return; }
    const gy = groundAt(player.pos.x, player.pos.z), alt = player.pos.y - gy;
    const k = THREE.MathUtils.clamp(1 - alt / 900, 0, 1);
    blobSh.visible = k > 0.02;
    blobSh.position.set(player.pos.x, gy + 0.6, player.pos.z); blobSh.rotation.y = player.yaw;
    blobSh.scale.set(12 + alt * 0.018, 1, 18 + alt * 0.024);
    blobSh.material.opacity = 0.28 * k * k;
  }
  const visQ = new THREE.Quaternion();
  let visQReady = false;
  function updatePlaneTransform() {
    plane.position.copy(player.pos);
    if (!visQReady) { visQ.copy(player.q); visQReady = true; }
    visQ.slerp(player.q, 1 - Math.exp(-Math.max(0.008, frameDt) * 11.4));
    plane.quaternion.copy(visQ);
    { const lowK = THREE.MathUtils.clamp((0.4 - throttle) / 0.4, 0, 1); visLow += (lowK - visLow) * 0.08; if (visLow > 0.01 && !landing && !crashing) plane.quaternion.multiply(_qa.setFromAxisAngle(AX, 0.12 * visLow)); }
    if (!ops && !landing && !crashing) {
      const st = controls.stick || { pitch: 0, roll: 0 };
      plane.userData.ctl?.({
        pitch: st.pitch || 0,
        roll: st.roll || 0,
        yaw: (st.roll || 0) * 0.42,
        brake: (controls.brake && controls.brake()) ? 1 : 0,
        flap: 0,
        burn: (controls.boost && controls.boost()) || throttle > 0.9 ? 1 : 0,
        dt: frameDt,
      });
    }
    updateBlobShadow();
  }
  const rotBody = (axis, ang) => { player.q.multiply(_qa.setFromAxisAngle(axis, ang)); };
  const rotWorld = (axis, ang) => { player.q.premultiply(_qa.setFromAxisAngle(axis, ang)); };
  /** Derive yaw / pitch / bank (for HUD, AI, weapons, camera) from the quaternion. No clamps anywhere. */
  function syncAngles() {
    player.q.normalize();
    const f = tA.set(0, 0, -1).applyQuaternion(player.q);
    player.pitch = Math.asin(THREE.MathUtils.clamp(f.y, -1, 1));
    if (Math.hypot(f.x, f.z) > 1e-4) player.yaw = Math.atan2(-f.x, -f.z);
    const up = tB.set(0, 1, 0).applyQuaternion(player.q), right = tC.set(1, 0, 0).applyQuaternion(player.q);
    player.bank = Math.atan2(-right.y, up.y); // 0 level, +right wing down, ±PI upside-down
    player.inverted = up.y < 0;
  }
  /** Wings level, nose on the horizon, same heading. */
  function levelQuat(out) { return out.setFromEuler(_eu.set(0, player.yaw, 0, "YXZ")); }

  const maneuverSafe = () => !!(maneuver && maneuver.kind === "roll" && player.pos.y - groundAt(player.pos.x, player.pos.z) > 120);
  function startRoll(dir) {
    if (maneuver || crashing) return;
    // Evasion roll starts immediately and finishes upright. No settle-first delay.
    maneuver = { kind: "roll", dir, phase: "loop", t: 0, ang: 0 }; controls.resetLook?.();
    smYawR = 0;
    audio.whoosh();
    events.toast?.(dir > 0 ? "Barrel roll right!" : "Barrel roll left!");
  }
  function startLoop(dir) {
    if (maneuver || crashing) return;
    const agl = player.pos.y - groundAt(player.pos.x, player.pos.z);
    if (dir < 0 && agl < 320) { events.toast?.("Climb higher for an outside loop!"); return; }
    if (dir > 0 && agl < 60) { events.toast?.("Too low! Climb a bit first"); return; }
    maneuver = { kind: "loop", dir, phase: "level", t: 0, ang: 0 };
    audio.whoosh();
    events.toast?.(dir > 0 ? "Inside loop!" : "Outside loop!");
  }
  function runManeuver(dt) {
    const m = maneuver;
    m.t += dt;
    if (m.phase === "level") {
      levelQuat(_qL);
      player.q.slerp(_qL, 1 - Math.exp(-dt * 6));
      if (player.q.angleTo(_qL) < 0.03 || m.t > 1.1) { player.q.copy(_qL); m.phase = "loop"; m.t = 0; }
    } else if (m.phase === "loop") {
      const TWO = Math.PI * 2, edge = 0.5;
      const roll = m.kind === "roll";
      const env = Math.max(roll ? 0.78 : 0.3, Math.min(1, m.ang / edge, (TWO - m.ang) / edge));
      let d = (roll ? 8.4 : 1.55) * env * dt;
      if (m.ang + d >= TWO) { d = TWO - m.ang; m.phase = "exit"; m.t = 0; stats.loops++; score += roll ? 10 : 25; events.toast?.(roll ? "Roll done! +10" : "Loop done! +25"); }
      m.ang += d;
      if (roll) { player.q.multiply(_qa.setFromAxisAngle(tD.set(0, 0, -1), m.dir * d)); rotBody(AX, 0.12 * d); }
      else rotBody(AX, m.dir * d);
    } else {
      levelQuat(_qL);
      player.q.slerp(_qL, 1 - Math.exp(-dt * 5));
      if (m.t > 0.5) maneuver = null;
    }
  }

  // ---------- build 18: adaptive skill, recovery, wisps ----------
  let skill = 0.35; try { const v = parseFloat(localStorage.getItem("jet-skill")); if (v >= 0 && v <= 1) skill = v; } catch { /* ignore */ }
  const akv = () => (assist ? 1 - skill * 0.55 : 0);   // assist strength 1 (beginner) .. 0.45 (expert)
  const tierOf = () => (akv() > 0.82 ? "HIGH" : akv() > 0.62 ? "MEDIUM" : "LOW");
  function bumpSkill(d) {
    const t0 = tierOf(); skill = THREE.MathUtils.clamp(skill + d, 0, 1);
    try { localStorage.setItem("jet-skill", skill.toFixed(3)); } catch { /* ignore */ }
    if (assist && tierOf() !== t0) events.toast?.(`Flight assist: ${tierOf()}`);
  }
  let invT = 0, ndT = 0, recover = 0, gload = 0, tapTarget = null, tapT = 0, inCloud = 0, vaporT = 0, wispT = 0, accT = 0, accS = 0, accH = 0, prevQ = new THREE.Quaternion(), rescueAt = -9;
  let wisps = null;
  function updateWisps(dt) {
    if (!wisps) {
      const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(0.5, "rgba(255,255,255,0.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; wisps = [];
      for (let i = 0; i < 34; i++) { const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, fog: false }); const sp = new THREE.Sprite(m); sp.visible = false; scene.add(sp); wisps.push({ sp, life: 0, max: 1, s: 100 }); }
    }
    const cc = sky.cloudColor();
    wispT -= dt;
    if (inCloud > 0.04 && wispT <= 0) {
      wispT = 1.15 / (6 + inCloud * 10);
      const w = wisps.find((q) => q.life <= 0);
      if (w) { fwdFrom(player.yaw, player.pitch, tD); w.sp.position.copy(camera.position).addScaledVector(tD, 120 + Math.random() * 520).add(tB.set((Math.random() - 0.5) * 260, (Math.random() - 0.5) * 140, (Math.random() - 0.5) * 260)); w.max = w.life = 0.8 + Math.random() * 0.6; w.s = 90 + Math.random() * 140; w.sp.visible = true; w.sp.material.color.copy(cc); }
    }
    for (const w of wisps) { if (w.life <= 0) continue; w.life -= dt; if (w.life <= 0) { w.sp.visible = false; continue; } const k = w.life / w.max; w.sp.material.opacity = Math.min(0.22, Math.sin(Math.PI * (1 - k)) * 0.22); w.sp.scale.setScalar(w.s * (1.15 - k * 0.25)); }
  }
  function lockNearest() {
    if (!player || crashing || ended) return false;
    let best = null, bd = 1e9;
    for (const t of targets) { if (!t.alive || t.submerged || t.kind === "ally") continue; const d = t.pos.distanceTo(player.pos); const k = d * (t.kind === "jet" ? 0.5 : 1); if (d < 5200 && k < bd) { bd = k; best = t; } }
    if (!best) return false;
    tapTarget = best; tapT = 5; lockTarget = null; lockCand = null; lockTime = 0; audio.seeker?.(false); events.toast?.("Target selected - align to lock"); return true;
  }

  // ---------- FLIGHT ASSIST (default on): damped curved input, soft pitch/bank limits, auto-level, terrain avoidance, gentle aim ----------
  const _qI = new THREE.Quaternion(), _vB = new THREE.Vector3(), _vA = new THREE.Vector3();
  // build 19: child-friendly factor. 1 = beginner (levels 1-3), eases gently to ~0.64 at level 10 and on toward 0 after that
  const ezv = () => { const n = (L && L.n) || 1; return n <= 10 ? 1 - Math.max(0, n - 3) * 0.0514 : Math.max(0, 0.64 - (n - 10) * 0.08); };
  let cpP = 0, cpPV = 0, cpB = 0, cpBV = 0;
  // ---------- AUTO-FOLLOW (TRACK): with a locked target ahead and the stick near centre / pointing toward it, the copilot flies the jet
  // after the target and keeps it in the reticle. A firm push the other way, or a quick flick, breaks it instantly (never fights the player).
  let centT = 0, trackOn = false, trackBlock = 0, prevRoll = 0, prevPitch = 0;
  const _trkSt = { pitch: 0, roll: 0, yaw: 0 };
  function trackStick(dt, st) {
    const raw = st, t = lockTarget;
    const dr = Math.abs(raw.roll - prevRoll), dp = Math.abs(raw.pitch - prevPitch); prevRoll = raw.roll; prevPitch = raw.pitch;
    const flick = Math.hypot(dr, dp) / Math.max(dt, 1e-3) > 7 && Math.max(Math.abs(raw.roll), Math.abs(raw.pitch)) > 0.5;
    trackBlock = Math.max(0, trackBlock - dt);
    if (!t || !t.alive || t.kind === "ally" || nearPad || landing || maneuver || crashing || assistDanger > 0.35) { trackOn = false; return st; }
    _vA.subVectors(t.pos, player.pos); const dist = _vA.length();
    if (dist < 90 || dist > 4200) { trackOn = false; return st; }
    const yawErr = -wrapPi(Math.atan2(-_vA.x, -_vA.z) - player.yaw),   // > 0: target is to the RIGHT
       pitErr = Math.atan2(_vA.y, Math.hypot(_vA.x, _vA.z)) - player.pitch;
    if (Math.abs(yawErr) > 1.25 || Math.abs(pitErr) > 0.9) { trackOn = false; return st; }
    // opposite deflection (stick pushed away from the target) beyond ~50 %, or a flick, hands control straight back
    const opp = (raw.roll * yawErr < 0 && Math.abs(raw.roll) > 0.5 && Math.abs(yawErr) > 0.04) || (raw.pitch * pitErr < 0 && Math.abs(raw.pitch) > 0.5 && Math.abs(pitErr) > 0.04);
    const magR = Math.max(Math.abs(raw.roll), Math.abs(raw.pitch));
    if (opp || flick || magR > 0.3) { if (trackOn) trackBlock = 0.8; trackOn = false; }   // b22: any real stick input = full manual authority
    centT = magR < 0.12 ? centT + dt : 0;
    if (!trackOn) {
      if (trackBlock <= 0 && !opp && !flick && centT > 1.5) trackOn = true;   // only after the stick has rested (and the nose has levelled) for 1.5 s
    }
    if (!trackOn) return st;
    // virtual stick: bank toward the target's heading, nose toward its elevation; blended with whatever the player adds in the same direction
    const k = Math.min(1, dist / 400);
    _trkSt.roll = THREE.MathUtils.clamp(yawErr * 2.1 * k + (raw.roll * yawErr > 0 ? raw.roll * 0.5 : 0), -0.9, 0.9);
    _trkSt.pitch = THREE.MathUtils.clamp(pitErr * 3.2, -0.7, 0.7);
    _trkSt.yaw = raw.yaw;
    return _trkSt;
  }
  const aero = { pitch: 0, yaw: 0 };
  let relT = 0, loopT = 0, holdT = 0, brkV = 0, smPR = 0, smRR = 0, smYawR = 0, stickIdle = 0;
  // V 2.04: stick left/right banks the jet crisply to ±70°, then returns to level on release.
  const ROLL_MAX = 5.6, ROLL_EDGE = 0.93, ROLL_HOLD = 0.34, BANK_MAX = 1.22;
  let rollRate = 0, edgeHold = 0, rollAcc = 0, wasRolling = false;
  // ---------- build 54: arcade flight. Heading rate comes from the stick, not from leftover bank.
  // Hands off = straight and wings-level. A released turn eases out. Upside-down always rolls upright.
  // A ground or sea target near the nose gets a gentle aim nudge. Evasion rolls are the flick maneuver.
  const ARC_YAW = 1.72;   // rad/s at full stick
  const ARC_PITCH = 1.38;
  function expoStick(v, p) {
    const a = Math.min(1, Math.abs(v));
    if (a < 0.001) return 0;
    const u = a <= 0.3 ? a : 0.3 + ((a - 0.3) / 0.7) ** Math.max(1, p) * 0.7;
    return Math.sign(v) * u;
  }
  function headingErr(t) {
    tB.subVectors(t.pos, player.pos);
    return -wrapPi(Math.atan2(-tB.x, -tB.z) - player.yaw); // > 0: target is to the right
  }
  function surfaceAim() {
    const prefer = selTgt && selTgt.alive && !selTgt.submerged && !GROUND_NO[selTgt.kind] ? selTgt : null;
    let best = null, be = prefer ? 0.8 : 0.62;
    const pool = prefer ? [prefer] : targets;
    for (const t of pool) {
      if (!t.alive || t.submerged || GROUND_NO[t.kind]) continue;
      const dist = Math.hypot(t.pos.x - player.pos.x, t.pos.z - player.pos.z);
      if (dist < 70 || dist > 4800) continue;
      const e = Math.abs(headingErr(t));
      if (e < be) { be = e; best = t; }
    }
    return best;
  }
  function arcadeFlight(dt, st) {
    trackOn = false; recover = 0; turnTgt = null;
    const brk = (controls.brake && controls.brake()) ? 1 : 0;
    brkV += (brk - brkV) * (1 - Math.exp(-dt * 5));
    aP = st.pitch; aR = st.roll;
    let danger = 0;
    // b73: earlier PULL UP with longer lookahead and higher ridge clearance
    if (!nearPad) {
      for (let k = 1; k <= 8; k++) {
        const t = k * 1.15, px = player.pos.x + player.vel.x * t, pz = player.pos.z + player.vel.z * t, py = player.pos.y + player.vel.y * t;
        const clear = py - groundAt(px, pz);
        danger = Math.max(danger, THREE.MathUtils.clamp((175 - clear) / 175, 0, 1) * (1 - (k - 1) * 0.06));
      }
      const agl0 = player.pos.y - groundAt(player.pos.x, player.pos.z);
      if (agl0 < 85) danger = Math.max(danger, 1);
    }
    assistDanger += (danger - assistDanger) * (1 - Math.exp(-dt * 9));
    if (assistDanger > 0.52) { setAlert("PULL UP", 0.45); if (elapsed - rescueAt > 2.4) { rescueAt = elapsed; audio.pullUp(); } }

    // Coordinated flight: critically damped angular motion with continuous momentum.
    const spring = (key, value, target, omega) => {
      const y = value - target, v = aero[key] || 0;
      const e = Math.exp(-omega * dt), c = v + omega * y;
      aero[key] = (v - omega * c * dt) * e;
      return target + (y + c * dt) * e;
    };
    const smooth = (a, b, x) => THREE.MathUtils.smoothstep(Math.abs(x), a, b);
    const curve = v => {
      const x = THREE.MathUtils.clamp(v || 0, -1, 1);
      const a = Math.abs(x);
      if (a < 0.02) return 0;
      // Stick input is already shaped in controls; keep this curve light so half-stick still turns.
      const u = (a - 0.02) / 0.98;
      return Math.sign(x) * (0.72 * u + 0.28 * u * u);
    };
    const stickMag = Math.hypot(st.pitch, st.roll);
    if (stickMag > 0.05) stickIdle = 0; else stickIdle += dt;

    // A short input filter removes touch jitter without making the jet feel delayed.
    const inputK = 1 - Math.exp(-dt * 52);
    aero.inPitch = (aero.inPitch || 0) + (curve(st.pitch) - (aero.inPitch || 0)) * inputK;
    aero.inRoll = (aero.inRoll || 0) + (curve(st.roll) - (aero.inRoll || 0)) * inputK;
    const pitchW = smooth(0.025, 0.16, st.pitch || 0);
    const rollW = smooth(0.025, 0.16, st.roll || 0);
    const pitchInput = aero.inPitch * (1 - 0.45 * brkV);

    const rollInput = aero.inRoll;
    const rollHold = Math.abs(st.roll || 0) > 0.07;
    const pitchHold = Math.abs(st.pitch || 0) > 0.07;
    const rollCmd = rollInput * 7.1;
    rollRate += (rollCmd - rollRate) * (1 - Math.exp(-dt * (rollHold ? 34 : 13)));
    if (!rollHold) {
      const b = player.bank || 0;
      if (Math.abs(b) > 0.03 && Math.abs(Math.abs(b) - Math.PI) > 0.35) {
        rollRate += ((-Math.sign(b) * Math.min(4.2, Math.abs(b) * 5.4)) - rollRate) * (1 - Math.exp(-dt * 11));
      }
    }
    const rolling = Math.abs(rollRate) > 0.3;
    wasRolling = rolling;
    if (pitchHold) smPR = spring("pitch", smPR, pitchInput * 2.35, 16.2);
    else {
      const noseY = tA.set(0, 0, -1).applyQuaternion(player.q).y;
      smPR = spring("pitch", smPR, THREE.MathUtils.clamp(-noseY * 1.05, -0.72, 0.72), 4.4);
    }

    const bankSin = Math.sin(player.bank);
    const airSpeed = THREE.MathUtils.clamp(220 / Math.max(120, player.speed || 180), 0.72, 1.18);
    // The wings establish the bank first; the nose then carves through the turn.
    const pullTurn = Math.max(0, aero.inPitch);
    const bankTurn = -bankSin * (2.05 + pullTurn * 0.62) * airSpeed;
    const yawCmd = -rollInput * 1.22 * (1 - 0.12 * brkV) + bankTurn;
    smYawR = spring("yaw", smYawR, yawCmd, THREE.MathUtils.lerp(9.4, 13.2, rollW));
    // b72: smoother target-finding & alignment assist (works for air lock OR nearest ground orange lock)
    const easy = ((L && L.n) || 1) <= 10;
    const aimTgt = (lockTarget && lockTarget.alive) ? lockTarget : (lockCand && lockCand.alive ? lockCand : (bombLock && bombLock.alive ? bombLock : null));
    if (aimTgt && stickMag >= 0.08 && stickMag < 0.62) {
      tB.subVectors(aimTgt.pos, player.pos);
      const dist = tB.length();
      if (dist > 80 && dist < 4000) {
        const nose = fwdFrom(player.yaw, player.pitch, tD);
        if (tB.dot(nose) / dist > 0.72) {
          const gain = easy ? 1.65 : 1.05;
          const ye = headingErr(aimTgt);
          const pe = Math.atan2(tB.y, Math.hypot(tB.x, tB.z)) - player.pitch;
          smYawR += -THREE.MathUtils.clamp(ye, -0.55, 0.55) * dt * 1.2 * gain;
          smPR += THREE.MathUtils.clamp(pe, -0.35, 0.35) * dt * 1.9 * gain;
        }
      }
    }
    const q = player.q;
    _flightQ[0] = q.x; _flightQ[1] = q.y; _flightQ[2] = q.z; _flightQ[3] = q.w;
    stepBody(_flightQ, dt, smPR, 0);
    q.set(_flightQ[0], _flightQ[1], _flightQ[2], _flightQ[3]);
    rotWorld(AY, smYawR * dt);
    syncAngles();
    // b71: always integrate the roll rate about the nose axis (quaternion only, no Euler, no clamp).
    rotBody(AZN, rollRate * dt);
    rollAcc += rollRate * dt;
    if (Math.abs(rollAcc) >= Math.PI * 2) { rollAcc -= Math.sign(rollAcc) * Math.PI * 2; stats.loops++; score += 10; events.toast?.("360\u00b0 roll! +10"); haptics.pulse?.(); }
    if (rolling) stickIdle = Math.min(stickIdle, 0.35);
    else if (Math.abs(rollRate) < 0.05) rollAcc *= Math.exp(-dt * 2.5);
    syncAngles();
  }
  const loopPull_ = false;

  function flight(dt) {
    const st = controls.stick;
    const loopReq = controls.consumeLoop();
    if (loopReq === 2 || loopReq === -2) startRoll(loopReq / 2);
    else if (loopReq) startLoop(loopReq);
    syncAngles();
    let pull = st.pitch;
    if (maneuver || landing || crashing) { rollRate = 0; edgeHold = 0; }
    if (maneuver) {
      runManeuver(dt);
      pull = maneuver && maneuver.kind === "loop" ? maneuver.dir : 0;
    } else {
      if (!landing && !crashing && player.vel) { const agl2 = player.pos.y - groundAt(player.pos.x, player.pos.z), vy = player.vel.y; if (vy < -8 && agl2 < 320 && agl2 / -vy < 6.4) { if ((pullUpTimer -= dt) <= 0) { pullUpTimer = 5.2; setAlert("PULL UP", 1.6); audio.pullUp(); } } }
      if (!landing && !crashing) {
        if (craft === "chopper") {
          const hop = stepChopper(player, dt, { stick: st, throttle, brake: !!(controls.brake && controls.brake()), groundAt });
          plane.userData.spin?.(dt, 0.55 + throttle * 0.45);
          const sand = !!(L && (L.biome === "desert" || L.biome === "volcanic"));
          plane.userData.setWash?.(hop.wash, sand);
        } else arcadeFlight(dt, st);
      }
    }
    nearPad = pad && landingOpen && Math.hypot(player.pos.x - pad.pos.x, player.pos.z - pad.pos.z) < 520;
    // bounds: steer back toward the map centre around world-up
    const dx = player.pos.x - center.x, dz = player.pos.z - center.z;
    const reach = Math.max(Math.abs(dx), Math.abs(dz));
    const stickOn = Math.max(Math.abs(controls.stick.pitch), Math.abs(controls.stick.roll)) > 0.03;
    if (!maneuver && reach > half - 420) {
      const outbound = (dx * (player.vel?.x || 0) + dz * (player.vel?.z || 0)) > 0 || reach > half - 80;
      if (outbound) {
        const want = Math.atan2(dx, dz);
        const err = wrapPi(want - player.yaw);
        const k = THREE.MathUtils.clamp((reach - (half - 420)) / 420, 0.12, 1);
        rotWorld(AY, THREE.MathUtils.clamp(err, -0.22, 0.22) * dt * 0.45 * k);
      }
    }
    syncAngles();
    // speed
    const boost = (controls.boost() || throttle > 0.94 || overdriveT > 0) ? 1 : 0;
    if (aero.boost == null) aero.boost = boost;
    aero.boost += (boost - aero.boost) * (1 - Math.exp(-dt * (boost > aero.boost ? 7.5 : 3.2)));
    if (aero.throttle == null) aero.throttle = throttle;
    aero.throttle += (throttle - aero.throttle) * (1 - Math.exp(-dt * 9));
    let target = ((window.__touchDev ? 98 : 84) + throttle * (window.__touchDev ? 248 : 226)) * (assist ? 1 - 0.12 * ezv() : 1) + boost * (craft === "roadster" || craft === "spacecraft" ? 156 : 138) - Math.sin(player.pitch) * 55;
    if (craft === "roadster" && xitro.ready()) target = 42 + throttle * 78 + boost * 36;
    if (craft === "wright") target *= 0.46;
    if (craft === "warbird") target *= 0.78;
    if (craft === "spacecraft") target *= 1.14;
    // b32 ARCADE CHASE: an enemy close ahead -> auto match its speed (sit ~250 m behind) and softly slide in behind it (height + line)
    { const ct = (lockTarget && lockTarget.alive && (lockTarget.kind === "jet" || lockTarget.heli)) ? lockTarget : null; if (ct && !boost && stickOn) { tB.subVectors(ct.pos, player.pos); const ex = -wrapPi(Math.atan2(-tB.x, -tB.z) - player.yaw); rotWorld(AY, -THREE.MathUtils.clamp(ex, -0.18, 0.18) * 0.28 * dt); chaseOn = true; } else chaseOn = false; }
    target *= 1 - 0.68 * brkV; target -= 16 * Math.min(1, Math.max(Math.abs(aP), Math.abs(aR) * 0.5)) * (1 - boost);
    target -= inducedDrag(Math.max(0, st.pitch), player.bank, brkV) * 40;
    if (maneuver && maneuver.kind === "loop") target = Math.max(target, 140);
    if (nearPad) target = Math.min(target, 100);
    if (fuelV <= 0) target = Math.min(target, 64);
    if (craft !== "chopper") {
      const speedK = craft === "roadster" || craft === "spacecraft" ? 3.4 : craft === "wright" ? 1.1 : 2.35 + 3.4 * brkV + 1.35 * aero.boost;
      player.speed += (target - player.speed) * (craft === "jet" ? 1 - Math.exp(-dt * speedK) : dt * speedK);
      player.speed = Math.max(assist ? 52 - 14 * brkV : 62, player.speed);
    }
    { const dq = Math.min(1, Math.abs(player.q.dot(prevQ))); const om = dt > 0 ? 2 * Math.acos(dq) / dt : 0; prevQ.copy(player.q); gload += (THREE.MathUtils.clamp(om / 1.25, 0, 1) - gload) * (1 - Math.exp(-dt * 6)); }
    if (craft !== "chopper") player.vel.set(0, 0, -1).applyQuaternion(player.q).multiplyScalar(player.speed);
    if (craft === "roadster") {
      const right = tA.set(1, 0, 0).applyQuaternion(player.q);
      player.vel.addScaledVector(right, controls.stick.roll * 38);
      if (controls.brake && controls.brake()) player.vel.y += 18;
      player.speed = Math.max(player.speed, xitro.ready() ? 22 : 48);
    }
    const prevFlyX = player.pos.x, prevFlyY = player.pos.y, prevFlyZ = player.pos.z;
    if (craft !== "chopper") player.pos.addScaledVector(player.vel, dt);
    if (xitro.ready()) {
      xitro.clampGeofence(player.pos);
      const avoid = xitro.avoid(player.pos, player.vel, craft === "roadster" ? 86 : 120);
      if (avoid) {
        player.pos.x += avoid.side.x * 18 * dt * 8;
        player.pos.z += avoid.side.z * 18 * dt * 8;
        if (avoid.climb) player.pos.y += 22 * dt;
        player.vel.x += avoid.side.x * 28;
        player.vel.z += avoid.side.z * 28;
      }
      if (craft === "roadster") {
        const rh = xitro.roadHeight(player.pos.x, player.pos.z, groundAt);
        const aglR = player.pos.y - rh;
        if (aglR < 7.5 && throttle < 0.42 && Math.abs(player.pitch) < 0.28) {
          player.pos.y += (rh - player.pos.y) * Math.min(1, dt * 8);
          player.vel.y = 0;
          player.pitch *= 0.82;
          player.q.setFromEuler(_eu.set(player.pitch * 0.2, player.yaw, player.bank * 0.15, "YXZ"));
        }
      }
    }
    const g2 = groundAt(player.pos.x, player.pos.z);
    const ceil = craft === "roadster" || craft === "spacecraft" ? 14000 : craft === "chopper" ? 600 : craft === "wright" ? 1800 : craft === "warbird" ? 4200 : 5000;
    if (player.pos.y > g2 + ceil) player.pos.y = g2 + ceil;
    if (craft === "roadster" || craft === "spacecraft") {
      const alt = player.pos.y - g2;
      const spaceK = THREE.MathUtils.clamp((alt - 5000) / 9000, 0, 1);
      try { sky.setSpace?.(spaceK); } catch { /* ignore */ }
    } else try { sky.setSpace?.(0); } catch { /* ignore */ }
    // b32: no invisible floor - you CAN crash   // assist: the ground is a soft floor, you cannot plough into it
    const agl = player.pos.y - g2;
    // gentle terrain avoidance: easy and fun, never a surprise crash while skimming
    if (!maneuver && !nearPad && agl < 25 && player.vel.y < 0) rotBody(AX, (1 - agl / 55) * 2.2 * Math.max(0, Math.cos(player.bank)) * dt);
    if (assist && !maneuver && !nearPad && !landing && craft !== "chopper" && agl < 42) {
      const floor = g2 + 42;
      player.pos.y += (floor - player.pos.y) * (1 - Math.exp(-dt * 3.6));
      if (player.vel && player.vel.y < 0) player.vel.y *= 0.28;
    }
    // low-altitude warning (no auto-correction): < 120 m while descending, or anything below 60 m
    lowAlt = craft !== "chopper" && !maneuverSafe() && !nearPad && !landing && elapsed > invulnUntil && ((agl < 120 && player.vel.y < -4 && agl / Math.max(0.2, -player.vel.y) < 5.2) || agl < 70);
    updatePlaneTransform();
    // b26: fly low and aligned over the airstrip and the landing assist takes you down
    if (strip && !maneuver && !landing) {
      const ls = stripLocal(player.pos), dirA = Math.abs(wrapPi(player.yaw - strip.hd)), dirB = Math.abs(wrapPi(player.yaw - strip.hd - Math.PI));
      if (!landArm && (ls.y > 260 || Math.hypot(ls.x, ls.z) > 2800)) landArm = true;   // not right after lift-off
      if (landArm && Math.abs(ls.x) < 130 && Math.abs(ls.z) < STRIP.len / 2 + 500 && ls.y > 3 && ls.y < 150 && player.speed < 215 && Math.min(dirA, dirB) < 0.5) startLanding(false);
    }
    // ---- crash checks (ground / water / solid objects) ----
    if (pad && checkDeck()) return;
    const boss = targets.find((t) => t.alive && t.kind === "boss");
    if (boss && !ops && !crashing && boss.pos.distanceTo(player.pos) < 3600) {
      if (!camCut || camCut.kind !== "boss") camCut = { kind: "boss", t: 0, dur: 1e9, at: boss.pos };
      else camCut.at = boss.pos;
    } else if (camCut && camCut.kind === "boss") camCut = null;
    if (!landing && !ops && !nearPad) {
      const driving = !!(xitro.ready() && craft === "roadster" && agl < 8 && throttle < 0.45);
      let hit = driving ? false : agl <= 2;
      if (!hit) {
        for (let i = 1; i <= 6; i++) {
          const a = i / 6;
          const x = prevFlyX + (player.pos.x - prevFlyX) * a;
          const z = prevFlyZ + (player.pos.z - prevFlyZ) * a;
          const y = prevFlyY + (player.pos.y - prevFlyY) * a;
          if (y <= groundAt(x, z) + 2) { hit = true; break; }
        }
      }
      if (hit && !bossTop) { crash(player.pos.clone().setY(g2 + 2), terrain.isWater(player.pos.x, player.pos.z) ? "water" : "ground"); return; }
    }
    avoidPlayerAircraft(dt);
    if (elapsed > invulnUntil) {
      for (const t of targets) {
        if (!t.alive || !SOLID[t.kind] || t.kind === "jet" || t.heli || t.kind === "drone") continue;
        if (t.pos.distanceTo(player.pos) < t.radius * 0.85 + 5) {
          if (assist && player.hp > 28) { damagePlayer(LIFE * 1.5, "Collision!", true); kill(t); player.pos.y += 25; continue; }
          crash(player.pos.clone(), t.kind); return;
        }
      }
    }
    // flame + nav lights + vapour
    const u = plane.userData;
    {
      if (craft === "jet") {
        const th = aero.throttle == null ? throttle : aero.throttle;
        const ab = aero.boost || 0;
        u.burn(0.72 + 0.55 * th + 0.28 * ab, Math.max(ab, 0.55 * THREE.MathUtils.smoothstep(th, 0.30, 0.55)), 0);
      } else u.burn(0.72 + 0.55 * throttle + 0.28 * boost, Math.max(boost, throttle > 0.42 ? 0.55 : 0), 0);
      if (stealthOn) dimStealthBurn();
    }
    if (craft !== "jet") u.ctl?.({ pitch: st.pitch, roll: st.roll, yaw: st.roll, brake: controls.brake?.() ? 1 : 0, burn: boost, boost });
    u.spin?.(dt, 0.4 + throttle * 0.6);
    if ((boost || throttle > 0.9) && player.speed > 210 && Math.random() < dt * 8) {
      tA.set(0, 0.1, 1.2).applyMatrix4(plane.matrixWorld);
      puff(tA, tB.set((Math.random() - 0.5) * 6, 1.5, (Math.random() - 0.5) * 6), 3.2, 11, 0.45, 0xe8f2ff);
    }
    {   // b26 FUEL: burns faster with throttle + afterburner; empty = glide, never an instant loss
      if (overdriveT <= 0) fuelV = Math.max(0, fuelV - dt * (0.0015 + throttle * 0.0030 + boost * 0.0040) * (1 - 0.3 * ezv()));
      if (fuelV < 0.25 && fuelWarn < 1) { fuelWarn = 1; events.toast?.("LOW FUEL - AUTO LAND", "warn"); audio.warn?.(); }
      if (fuelV < 0.1 && fuelWarn < 2) { fuelWarn = 2; setAlert("FUEL CRITICAL - AUTO LAND", 4); audio.say?.("Fuel critical"); }
      if (fuelV <= 0) {
        if (fuelWarn < 3) { fuelWarn = 3; fuelDead = 0; }
        fuelDead += dt;
        tA.set(0, 0.2, 6).applyMatrix4(plane.matrixWorld);
        fx(tA, tB.set((Math.random() - 0.5) * 4, 2, 4), 4, 0.6, 0.4, 0xff6a20, 0, 1);
        puff(tA, tC.set(0, 3, 2), 5, 16, 1.4, 0x2a2a2e);
        if (Math.floor(fuelDead) !== Math.floor(fuelDead - dt) && Math.floor(fuelDead) % 4 === 0) { audio.warn?.(); setAlert("ENGINE FIRE - EJECT", 1.2); }
        if (fuelDead > 7 && !crashing) crash(player.pos.clone(), "ground");
      }
      if (fuelV > 0.3) fuelWarn = 0;
    }
    u.ctl?.({ dt, pitch: craft === "jet" ? THREE.MathUtils.clamp(smPR / 1.05, -1, 1) * 0.72 : aP, roll: craft === "jet" ? THREE.MathUtils.clamp(rollRate * 0.22 + aR * 0.28, -0.78, 0.78) : aR, yaw: craft === "jet" ? THREE.MathUtils.clamp(-smYawR * 0.32, -0.62, 0.62) : st.yaw, brake: Math.max(brkV, THREE.MathUtils.clamp((0.22 - throttle) / 0.15, 0, 1)), flap: THREE.MathUtils.clamp((95 - player.speed) / 40, 0, 1), burn: boost });
    trailT -= dt;
    if (craft !== "jet" && trailT <= 0 && viewMode !== "cockpit") {
      trailT = 0.03;
      for (const s of [-1, 1]) fx(tA.set(s * 6.2, -0.15, 3.2).applyMatrix4(plane.matrixWorld), null, 0.55, 1.6, 0.7 + Math.min(0.5, Math.abs(pull)), prismHex(elapsed, s * 0.12), 0, 0);
    }
  }
  let trailT = 0, nearPad = false, autoGun = false;
  // carrier deck: lenient arrest zone above the flight deck
  function padLocal(p) {
    const th = pad.obj.rotation.y, c = Math.cos(th), sn = Math.sin(th);
    const wx = p.x - pad.pos.x, wz = p.z - pad.pos.z;
    return { x: wx * c - wz * sn, z: wx * sn + wz * c, y: p.y - (pad.pos.y + CARRIER.deckY) };
  }
  function checkDeck() {
    if (landing || crashing || ops) return false;
    const l = padLocal(player.pos);
    if (Math.abs(l.x) > (CARRIER.width / 2) + 6 || Math.abs(l.z) > (CARRIER.len / 2)) return false;
    if (l.y > 34 || l.y < -22) return false;
    if (l.y < 7) {
      if (player.pitch < -0.35 || l.y < -2) { crash(player.pos.clone(), "carrier"); return true; }
      landing = { t: 0, from: player.pos.clone(), l0: l, sp: player.speed };
      events.onLanding?.();
      return true;
    }
    return false;
  }
  function updateLanding(dt) {
    landing.t += dt;
    const k = Math.min(1, landing.t / 1.6), e = 1 - (1 - k) * (1 - k);
    const th = pad.obj.rotation.y, c = Math.cos(th), sn = Math.sin(th);
    const lz = landing.l0.z + ((CARRIER.len / 2) * 0.35 - landing.l0.z) * e * 0.6;
    const lx = landing.l0.x * (1 - e);
    player.pos.set(pad.pos.x + lx * c + lz * sn, pad.pos.y + CARRIER.deckY + 1.4 + (landing.l0.y - 1.4) * (1 - e), pad.pos.z - lx * sn + lz * c);
    player.q.slerp(_qa.setFromAxisAngle(AY, pad.heading + Math.PI), 0.08);
    player.speed = landing.sp * (1 - e);
    if (Math.random() < 0.7) { fx(tA.set(0, -0.8, 3).applyMatrix4(plane.matrixWorld), V().set((Math.random() - 0.5) * 8, Math.random() * 6, (Math.random() - 0.5) * 8), 0.5, 0.1, 0.5, 0xffc060, GRAV * 0.4, 0.5); }
    updatePlaneTransform();
    if (landing.t > 2.3) {
      const land = landing; landing = null; player.speed = 0; player.vel.set(0,0,0);
      ops = { carrier:true, mode:"reload", park:padLocal(player.pos), t:0, kf:0, ka:0, fuel0:fuelV, r0:player.rockets, b0:player.bombs, h0:player.hp, fl0:player.flares };
      gearSet(1); opsHud(); serviceAt = elapsed;
      score += 500;
      progress.land = 1;
      events.toast?.("TRAPPED! +500");
      try { offerWaveClear(true); } catch { /* ignore */ }
      checkDone();
    }
  }


  // ---------- b26 AIRFIELD: takeoff, landing, refuel/rearm, landing gear, orbit-cam cuts ----------
  const GEAR_H = 2.7;
  let strip = null, ops = null, camCut = null, gearWant = 0, gearAnim = 0, fuelWarn = 0, fuelDead = 0, bossTop = null, lastMoab = null;
  const camTmp = new THREE.PerspectiveCamera();
  function flightStrip() { return ops?.carrier && pad ? { pos:pad.pos, y:pad.pos.y + CARRIER.deckY, hd:pad.heading + Math.PI } : strip; }
  function flightLen() { return ops?.carrier ? CARRIER.len : STRIP.len; }
  function stripWorld(lx, ly, lz, out) { const d = flightStrip(), c = Math.cos(d.hd), sn = Math.sin(d.hd); return out.set(d.pos.x + lx * c + lz * sn, d.y + ly, d.pos.z - lx * sn + lz * c); }
  function stripLocal(p) { const d = flightStrip(), c = Math.cos(d.hd), sn = Math.sin(d.hd), wx = p.x - d.pos.x, wz = p.z - d.pos.z; return { x: wx * c - wz * sn, z: wx * sn + wz * c, y: p.y - d.y }; }
  function spawnStrip(sp) {
    const L2 = STRIP.len;
    let best = null;
    for (let k = 0; k < 160; k++) {
      const a = rng() * Math.PI * 2, r = 700 + rng() * (k < 70 ? 3200 : 6800);
      const cx = sp.x + Math.cos(a) * r, cz = sp.z + Math.sin(a) * r;
      if (Math.abs(cx - center.x) > half - 1800 || Math.abs(cz - center.z) > half - 1800) continue;
      const hd = Math.floor(rng() * 16) * Math.PI / 8;
      const c = Math.cos(hd), sn = Math.sin(hd);
      let mn = 1e9, mx = -1e9, sum = 0, n = 0, water = false;
      for (let i = 0; i <= 12 && !water; i++) for (const lx of [-60, 0, 60]) {
        const lz = (i / 12 - 0.5) * (L2 + 100), x = cx + lx * c + lz * sn, z = cz - lx * sn + lz * c;
        if (terrain.isWater(x, z)) { water = true; break; }
        const h = groundAt(x, z); mn = Math.min(mn, h); mx = Math.max(mx, h); sum += h; n++;
      }
      if (water) continue;
      const score = mx - mn; if (!best || score < best.score) best = { cx, cz, hd, y: mx + 1.2, score };
      if (score < 6) break;
    }
    if (!best || best.score > 90) {
      for (let z = center.z - half + 2400; z <= center.z + half - 2400 && (!best || best.score > 90); z += 420) {
        for (let x = center.x - half + 2400; x <= center.x + half - 2400; x += 420) {
          const hd = 0, c = 1, sn = 0;
          let mn = 1e9, mx = -1e9, water = false;
          for (let i = 0; i <= 12 && !water; i++) for (const lx of [-60, 0, 60]) {
            const lz = (i / 12 - 0.5) * (L2 + 100), px = x + lx * c + lz * sn, pz = z - lx * sn + lz * c;
            if (terrain.isWater(px, pz)) { water = true; break; }
            const h = groundAt(px, pz); mn = Math.min(mn, h); mx = Math.max(mx, h);
          }
          if (water || mx < 2) continue;
          const score = mx - mn;
          if (!best || score < best.score) best = { cx: x, cz: z, hd, y: mx + 1.2, score };
          if (score < 18) break;
        }
      }
    }
    if (!best) return false;
    const obj = createAirstrip();
    obj.position.set(best.cx, best.y, best.cz); obj.rotation.y = best.hd; scene.add(obj);
    strip = { obj, pos: obj.position, hd: best.hd, y: best.y, strobeT: 0 };
    reseatStrip();
    return true;
  }
  function reseatStrip() {
    if (!strip) return;
    const L2 = STRIP.len, c = Math.cos(strip.hd), sn = Math.sin(strip.hd);
    let mx = -1e9;
    for (let i = 0; i <= 16; i++) for (const lx of [-70, 0, 70]) {
      const lz = (i / 16 - 0.5) * (L2 + 120);
      const x = strip.pos.x + lx * c + lz * sn, z = strip.pos.z - lx * sn + lz * c;
      mx = Math.max(mx, groundAt(x, z));
    }
    const y = mx + 1.4;
    if (y > strip.y + 0.35) { strip.y = y; strip.pos.y = y; strip.obj.position.y = y; }
  }
  let landArm = true;
  function parkAtStart() {
    ops = null; landArm = false;
    stripWorld(0, GEAR_H, STRIP.len / 2 - 90, player.pos);
    player.yaw = strip.hd; player.pitch = 0; player.bank = 0; player.q.setFromEuler(_eu.set(0, strip.hd, 0, "YXZ")); player.speed = 0; player.vel.set(0, 0, 0);
    syncAngles();
    gearAnim = 1; gearWant = 1; plane.userData.setGear?.(1);
    ops = { mode: "load", t: 0, kf: 0, ka: 0, kh: 1, fuel0: fuelV, r0: player.rockets, b0: player.bombs };
    camCut = { kind: "beauty", t: 0, dur: 1e9, dir: 1 };
    updatePlaneTransform(); snapCamera(); opsHud();
  }
  function opsHud() { events.onOps?.(ops ? { mode: ops.mode, kf: ops.kf, ka: ops.ka } : { mode: null }); }
  function takeoff() {
    if (!ops || ops.mode !== "ready") return false;
    landArm = false;
    ops = { carrier: !!ops.carrier, mode: "roll", t: 0, v: 0, pitch: 0, air: 0, vy: 0 };
    showThr(1);
    camCut = { kind: "lift", t: 0, dur: 1e9, dir: 1, hold: true };   // low chase on the runway, orbit cut at lift-off
    camCut = null;
    audio.startEngine?.(); events.toast?.("TAKEOFF", "good"); opsHud();
    return true;
  }
  function goAround(msg) {
    ops = null; camCut = null; gearSet(0); landArm = false;
    if (player) {
      player.pitch = Math.max(player.pitch || 0, 0.22);
      player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
      player.speed = Math.max(player.speed || 0, 150);
      syncAngles();
      player.vel.set(-Math.sin(player.yaw) * player.speed, player.speed * 0.25, -Math.cos(player.yaw) * player.speed);
    }
    showThr(0.95); setAlert(msg && /GO AROUND/i.test(msg) ? "GO AROUND!" : (msg || "GO AROUND!"), 3); opsHud();
    audio.updateEngine?.(0.8, false, 160, 0.2);
  }
  function startLanding(auto) {
    if (!player || ended || crashing) return false;
    if (fuelV <= 0) { setAlert("FUEL EMPTY - EJECT", 2); return false; }
    if (ops && ["app", "final"].includes(ops.mode)) { goAround("GO AROUND - CLIMB"); return true; }
    if (landing) landing = null;
    if (ops) { ops = null; camCut = null; opsHud(); }
    if (!strip && !pad) { try { spawnStrip(player.pos); } catch { /* ignore */ } }
    if (!strip && !pad) { setAlert("NO RUNWAY", 2); return false; }
    const carrier = !!pad && (!strip || pad.pos.distanceTo(player.pos) < strip.pos.distanceTo(player.pos));
    ops = { carrier }; const deck = flightStrip(), len = flightLen();
    const f = fwdFrom(player.yaw, 0, V()), dx = -Math.sin(deck.hd), dz = -Math.cos(deck.hd);
    const sgn = carrier ? 1 : f.x * dx + f.z * dz >= 0 ? 1 : -1;
    const zTouch = sgn * (len / 2 - (carrier ? len * 0.32 : 420)), approach = carrier ? 1800 : 2500;
    const T = stripWorld(0, GEAR_H, zTouch, V()), F = stripWorld(0, carrier ? 130 : 205, zTouch + sgn * approach, V());
    const ly = deck.hd + (sgn > 0 ? 0 : Math.PI);
    // b72: sample terrain along approach legs so auto-land plans safely above mountains/ridges
    const safeLegY = (p, minH) => {
      let maxG = groundAt(p.x, p.z);
      for (const ox of [-120, 0, 120]) for (const oz of [-120, 0, 120]) maxG = Math.max(maxG, groundAt(p.x + ox, p.z + oz));
      return Math.max(p.y, maxG + minH);
    };
    const leg = (lx, lz, h, sp, minH = 150) => { const p = stripWorld(lx, 180, lz, V()).clone(); p.y = safeLegY(p, minH); return { p, hd: h, sp }; };
    const legs = [
      leg(420, zTouch - sgn * 900, ly + Math.PI, 145, 165),
      leg(420, zTouch + sgn * 40, ly + Math.PI / 2, 105, 140),
      leg(0, zTouch + sgn * 700, ly, 72, 110),
    ];
    ops = { carrier, zTouch, approach, mode: "app", t: 0, T, F, sgn, ly, dir: new THREE.Vector3(dx * sgn, 0, dz * sgn), v: Math.max(110, player.speed), bk: 0, biasP: 0, biasR: 0, legs, leg: 0 };
    maneuver = null; hideMuzzleFlash(); lowAlt = false; opsHud();
    events.toast?.(carrier ? "CARRIER APPROACH" : auto ? "AUTO LAND" : "LANDING ASSIST", "good"); audio.say?.("Auto land");
    return true;
  }
  function gearSet(want) { if (want === gearWant) return; gearWant = want; audio.gearMotor?.(1.25, want === 1); }
  function updateGear(dt) {
    if (!plane || !plane.userData.setGear) return;
    if (gearAnim === gearWant) return;
    gearAnim += Math.sign(gearWant - gearAnim) * dt / 1.25;
    if (Math.abs(gearWant - gearAnim) < dt / 1.25) gearAnim = gearWant;
    plane.userData.setGear(gearAnim);
  }
  function groundFx(dt, v, hard) {
    const sp = Math.min(1, v / 100);
    if (Math.random() < dt * (10 + 40 * sp)) for (const sd of [-1, 1]) {
      tA.set(sd * 1.85, -GEAR_H + 0.4, 1.3).applyMatrix4(plane.matrixWorld);
      puff(tA, tB.set((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3), 2.2 * (0.6 + sp), 9, 0.9, 0xcfcfcf);
      if (hard && Math.random() < 0.6) fx(tA, tB.set((Math.random() - 0.5) * 14, 3 + Math.random() * 8, (Math.random() - 0.5) * 14), 0.6, 0.35, 0.4, 0xffb050, GRAV * 0.6, 1);
    }
  }
  let lastGood = null;
  function sanePlayer() {
    if (!player) return;
    const q = player.q;
    const nums = [player.pos.x, player.pos.y, player.pos.z, player.speed, player.yaw, player.pitch, player.bank, q.x, q.y, q.z, q.w];
    if (!nums.every(Number.isFinite)) {
      if (lastGood) {
        player.pos.copy(lastGood.p); player.q.copy(lastGood.q); player.speed = lastGood.sp;
        player.yaw = lastGood.yaw; player.pitch = 0; player.bank = 0;
      } else {
        player.pos.set(center.x, groundAt(center.x, center.z) + 400, center.z);
        player.q.identity(); player.speed = 120; player.yaw = 0; player.pitch = 0; player.bank = 0;
      }
      player.vel.set(0, 0, -1).applyQuaternion(player.q).multiplyScalar(player.speed);
    } else {
      player.speed = THREE.MathUtils.clamp(player.speed, 0, 400);
      if (!lastGood) lastGood = { p: new THREE.Vector3(), q: new THREE.Quaternion(), sp: player.speed, yaw: player.yaw };
      lastGood.p.copy(player.pos); lastGood.q.copy(player.q); lastGood.sp = player.speed; lastGood.yaw = player.yaw;
    }
    if (camera && ![camera.position.x, camera.position.y, camera.position.z].every(Number.isFinite)) {
      camera.position.set(player.pos.x, player.pos.y + 12, player.pos.z + 28);
      camera.up.set(0, 1, 0); camera.lookAt(player.pos);
    }
  }
  function updateOps(dt) {
    const o = ops, u = plane.userData, input = controls.stick, deck = flightStrip(), len = flightLen();
    if (o.carrier && (o.mode === "app" || o.mode === "final")) { stripWorld(0,GEAR_H,o.zTouch,o.T); stripWorld(0,130,o.zTouch + o.sgn * o.approach,o.F); o.ly = deck.hd; }
    try {
      if (o.carrier && (o.mode === "app" || o.mode === "final") && pad) {
        sky.setLandingClear?.({ x: pad.pos.x, y: (pad.deckTop || 16) + 8, z: pad.pos.z, fx: -Math.sin(deck.hd), fz: -Math.cos(deck.hd) });
      } else sky.setLandingClear?.(null);
    } catch (e) { /* clouds stay live if the sky helper is missing */ }
    if (o.carrier && ["load","reload","ready"].includes(o.mode)) { const l = o.park || {x:0,z:0}; stripWorld(l.x,GEAR_H,l.z,player.pos); player.yaw = deck.hd; player.q.setFromEuler(_eu.set(0,deck.hd,0,"YXZ")); player.speed = 0; player.vel.set(0,0,0); }
    o.t += dt;
    const ease = (x) => x * x * (3 - 2 * x), cl = (x) => Math.max(0, Math.min(1, x));
    const dirx = -Math.sin(deck.hd), dirz = -Math.cos(deck.hd);
    if (!o.carrier && ["reload","ready"].includes(o.mode)) { player.yaw = deck.hd; player.q.setFromEuler(_eu.set(0, deck.hd, 0, "YXZ")); }
    if (o.mode === "load" || o.mode === "reload") {
      const dur = o.mode === "load" ? 3.0 : 4.6;
      o.kf = ease(cl(o.t / (dur * 0.75))); o.ka = ease(cl((o.t - 0.5) / (dur * 0.75)));
      if (o.mode === "reload") {
        fuelV = o.fuel0 + (1 - o.fuel0) * o.kf; player.rockets = Math.min(MSL_MAX, Math.max(o.r0, Math.round(o.r0 + (RACK - o.r0) * o.ka))); player.bombs = Math.round(o.b0 + (RACK - o.b0) * o.ka);
        player.hp = Math.min(100, o.h0 + (100 - o.h0) * o.ka); player.flares = Math.round(o.fl0 + (12 - o.fl0) * o.ka);
        if (Math.random() < dt * 4) audio.reload?.(Math.random() < 0.5 ? "bomb" : "missile");
      }
      if (o.t >= dur) { serviceAt = elapsed; o.mode = "ready"; o.kf = o.ka = 1; fuelV = Math.max(fuelV, 1); events.toast?.("READY FOR TAKEOFF", "good"); audio.respawn?.(); }
      u.burn(0.08, 0); audio.updateEngine?.(0.08, false, 0, 0); audio.setBurner?.(false);
      opsHud();
    } else if (o.mode === "ready") {
      u.burn(0.1, 0); audio.updateEngine?.(0.12, false, 0, 0); opsHud();
    } else if (o.mode === "roll") {
      o.v += (o.carrier ? 95 : 15 + 11 * (1 - Math.min(1, o.v / 150))) * dt;
      const tp = o.v > 64 ? THREE.MathUtils.clamp((o.v - 64) * 0.007 + input.pitch * 0.18, o.air ? -0.06 : 0, 0.42) : Math.max(0, input.pitch) * 0.06; o.pitch += (tp - o.pitch) * Math.min(1, dt * 3.4);
      player.pos.x += dirx * o.v * dt; player.pos.z += dirz * o.v * dt;
      if (o.air === 0 && o.v > 128 && o.pitch > 0.12) { o.air = 0.001; o.vy = 5; camCut = { kind: "lift", t: 0, dur: 3.1, dir: 1 }; audio.whoosh?.(); shake = Math.max(shake, 0.5); }
      if (o.air > 0) { o.air += dt; o.vy += dt * 7; player.pos.y += o.vy * dt; if ((player.pos.y - groundAt(player.pos.x, player.pos.z)) > 25) gearSet(0); }
      else { player.pos.y = deck.y + GEAR_H; groundFx(dt, o.v, false); shake = Math.max(shake, 0.12 + 0.2 * Math.min(1, o.v / 140)); }
      const skid = o.air ? 22 : 8;
      player.pos.x += Math.cos(deck.hd) * input.roll * dt * skid; player.pos.z -= Math.sin(deck.hd) * input.roll * dt * skid;
      if (o.air) {
        const ahead = groundAt(player.pos.x + dirx * Math.max(80, o.v) * 2.2, player.pos.z + dirz * Math.max(80, o.v) * 2.2);
        const clear = player.pos.y - ahead;
        if (clear < 42) { o.vy = Math.max(o.vy, 16); player.pos.y = Math.max(player.pos.y, ahead + 36); }
      }
      player.yaw = deck.hd; player.q.setFromEuler(_eu.set(o.pitch, deck.hd + input.roll * 0.035, -input.roll * (o.air ? 0.14 : 0.025), "YXZ")); player.speed = o.v; player.vel.set(dirx * o.v, o.vy || 0, dirz * o.v);
      if (o.air > 1.1) showThr(1 - Math.min(1, (o.air - 1.1) / 1.3) * 0.45);
      u.burn(1.15, 1); audio.updateEngine?.(o.air ? 0.85 : 1, false, Math.min(o.v, 180), 0.4); audio.setBurner?.(o.air < 1.4);
      trailT -= dt; if (trailT <= 0) { trailT = 0.03; for (const s2 of [-0.9, 0.9]) { tA.set(s2, 0.0, 7).applyMatrix4(plane.matrixWorld); fx(tA, null, 1.6, 0.8, 0.5, 0xffb060, 0, 1); } }
      const clearNow = player.pos.y - groundAt(player.pos.x, player.pos.z);
      if ((o.air > 2.2 && clearNow > 48) || (o.air > 0.8 && player.pos.y - deck.y > 90 && clearNow > 40)) {
        ops = null; syncAngles(); player.speed = Math.max(o.v, 150); showThr(0.55); invulnUntil = elapsed + 1.5; opsHud(); audio.setBurner?.(false);
      }
    } else if (o.mode === "app" && o.legs && o.leg < o.legs.length) {
      const fast = o.leg < o.legs.length - 1;
      const dtL = dt * (fast ? 7 : 1);
      const lg = o.legs[o.leg];
      const dxL = lg.p.x - player.pos.x, dzL = lg.p.z - player.pos.z, distL = Math.hypot(dxL, dzL) || 1;
      const want = Math.atan2(-dxL, -dzL);
      let err = wrapPi(want - player.yaw);
      player.yaw += THREE.MathUtils.clamp(err, -1.8 * dtL, 1.8 * dtL);
      err = wrapPi(want - player.yaw);
      const align = Math.max(0, Math.cos(err));
      const stepL = Math.min(distL, lg.sp * dtL * align);
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      // b72: look ahead along corridor for mountains/ridges; steer slightly toward lower side and climb safely above terrain
      let maxAhead = groundAt(player.pos.x, player.pos.z);
      for (let k = 1; k <= 6; k++) {
        const s = k * 110;
        maxAhead = Math.max(maxAhead, groundAt(player.pos.x + fx * s, player.pos.z + fz * s));
      }
      const gL = groundAt(player.pos.x - fz * 160 + fx * 280, player.pos.z + fx * 160 + fz * 280);
      const gR = groundAt(player.pos.x + fz * 160 + fx * 280, player.pos.z - fx * 160 + fz * 280);
      if (maxAhead + 110 > player.pos.y && Math.abs(gL - gR) > 35) player.yaw += (gL < gR ? 0.55 : -0.55) * dtL;
      const fx2 = -Math.sin(player.yaw), fz2 = -Math.cos(player.yaw);
      player.pos.x += fx2 * stepL; player.pos.z += fz2 * stepL;
      const safeY = Math.max(lg.p.y, maxAhead + 135);
      player.pos.y += THREE.MathUtils.clamp(safeY - player.pos.y, -35 * dtL, 60 * dtL);
      player.pitch = THREE.MathUtils.clamp((player.pos.y - lg.p.y) * -0.002, -0.16, 0.1);
      player.bank = THREE.MathUtils.clamp(err * 0.7, -0.55, 0.55);
      player.q.setFromEuler(_eu.set(player.pitch, player.yaw, -player.bank, "YXZ"));
      { const wantSp = lg.sp * (0.82 + 0.18 * align); player.speed += (wantSp - player.speed) * Math.min(1, dtL * 2.4); }
      player.vel.set(fx * player.speed, 0, fz * player.speed);
      showThr(fast ? 0.42 : 0.2); gearSet(o.leg >= o.legs.length - 1 ? 1 : 0);
      if (distL < (fast ? 90 : 55) && Math.abs(err) < 0.45) { o.leg++; if (o.leg >= o.legs.length) { o.mode = "final"; o.t = 0; gearSet(1); showThr(0.16); } }
      u.burn(0.32, 0); audio.updateEngine?.(0.38, false, lg.sp, 0.08); updatePlaneTransform(); sanePlayer(); return;
    } else if (o.mode === "app" || o.mode === "final") {
      const T = o.T;
      if (T && Number.isFinite(T.x) && Number.isFinite(T.z)) {
        const dx = T.x - player.pos.x, dz = T.z - player.pos.z, dist = Math.hypot(dx, dz) || 1;
        const want = dist > 20 ? Math.atan2(-dx, -dz) : o.ly;
        player.yaw += THREE.MathUtils.clamp(wrapPi(want - player.yaw), -1.2 * dt, 1.2 * dt);
        const err = wrapPi(want - player.yaw), align = Math.max(0, Math.cos(err));
        const spd = THREE.MathUtils.lerp(58, 92, THREE.MathUtils.clamp((dist - 80) / 720, 0, 1)), step = Math.min(dist, Math.max(player.speed, 40) * dt * align);
        const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
        player.pos.x += fx * step; player.pos.z += fz * step;
        // b72: final approach terrain clearance check so we climb above any ridge before descending to the runway
        let maxFin = groundAt(player.pos.x, player.pos.z);
        if (dist > 140) {
          for (let k = 1; k <= 5; k++) {
            const s = Math.min(dist - 60, k * 120);
            if (s > 0) maxFin = Math.max(maxFin, groundAt(player.pos.x + fx * s, player.pos.z + fz * s));
          }
        }
        const clearM = dist > 450 ? 115 : Math.max(16, (dist - 120) * 0.25);
        const yDes = Math.max(deck.y + GEAR_H + Math.min(dist, 700) * 0.034, dist > 140 ? maxFin + clearM : 0);
        player.pos.y += THREE.MathUtils.clamp(yDes - player.pos.y, -18 * dt, 55 * dt);
        player.pitch = -0.06; player.bank = THREE.MathUtils.clamp(err * 0.5, -0.25, 0.25);
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, -player.bank, "YXZ"));
        { const wantSp = spd * (0.86 + 0.14 * align); player.speed += (wantSp - player.speed) * Math.min(1, dt * 2.2); }
        player.vel.set(fx * player.speed, 0, fz * player.speed);
        showThr(dist > 800 ? 0.28 : 0.14); gearSet(1);
        u.burn(0.22, 0); audio.updateEngine?.(0.32, false, spd, 0.08); audio.setBurner?.(false);
        if (dist < 42) {
          player.pos.set(T.x, deck.y + GEAR_H, T.z); player.yaw = o.ly; player.pitch = 0; player.bank = 0;
          player.q.setFromEuler(_eu.set(0, o.ly, 0, "YXZ"));
          o.mode = "rollout"; o.v = Math.max(42, player.speed); o.t = 0; o.pitch = 0; o.bk = 0;
          player.speed = o.v;
          audio.touchdown?.(); shake = Math.max(shake, 1.1); setAlert("TOUCHDOWN", 2.2); events.toast?.("TOUCHDOWN", "good");
        }
      }
      updatePlaneTransform(); sanePlayer(); return;
    } else if (o.mode === "rollout") {
      o.v = Math.max(0, o.v - dt * (o.carrier ? 55 + o.v * 0.7 : 11 + o.v * 0.4));
      const ddx = -Math.sin(player.yaw), ddz = -Math.cos(player.yaw);
      player.pos.x += ddx * o.v * dt; player.pos.z += ddz * o.v * dt; player.pos.y = deck.y + GEAR_H;
      o.pitch += (0 - o.pitch) * Math.min(1, dt * 3.5); o.bk += (0 - o.bk) * Math.min(1, dt * 3);
      player.pitch = o.pitch; player.q.setFromEuler(_eu.set(o.pitch, player.yaw, 0, "YXZ")); player.speed = o.v; player.vel.set(ddx * o.v, 0, ddz * o.v);
      groundFx(dt, o.v, o.t < 1.2); shake = Math.max(shake, Math.min(0.5, o.v / 160));
      u.burn(0.06, 0); audio.updateEngine?.(0.1, false, o.v, 0);
      if (o.v < 1.5) {
        player.speed = 0; player.vel.set(0, 0, 0); lives = LIVES_MAX;
        if (Math.abs(wrapPi(deck.hd - player.yaw)) > 0.35) { o.mode = "turn"; o.t = 0; events.toast?.("TURNING FOR TAKEOFF", "info"); }
        else {
          ops = { carrier: o.carrier, park: stripLocal(player.pos), mode: "reload", t: 0, kf: 0, ka: 0, fuel0: fuelV, r0: player.rockets, b0: player.bombs, h0: player.hp, fl0: player.flares };
          camCut = null; events.toast?.("REFUEL + REARM", "info"); opsHud();
        }
      }
    } else if (o.mode === "turn") {
      const err = wrapPi(deck.hd - player.yaw);
      player.yaw += THREE.MathUtils.clamp(err, -0.36 * dt, 0.36 * dt);
      player.pitch = 0; player.bank = Math.sign(err || 1) * 0.18;
      player.q.setFromEuler(_eu.set(0, player.yaw, -player.bank, "YXZ"));
      player.speed = 0; player.vel.set(0, 0, 0); player.pos.y = deck.y + GEAR_H;
      u.burn(0.14, 0); audio.updateEngine?.(0.24, false, 0, 0);
      if (Math.abs(err) < 0.08 || o.t > 16) {
        player.yaw = deck.hd; player.bank = 0; player.q.setFromEuler(_eu.set(0, deck.hd, 0, "YXZ"));
        ops = { carrier: o.carrier, park: stripLocal(player.pos), mode: "reload", t: 0, kf: 0, ka: 0, fuel0: fuelV, r0: player.rockets, b0: player.bombs, h0: player.hp, fl0: player.flares };
        events.toast?.("REFUEL + REARM", "info"); opsHud();
      }
    }
    if (!ops) return;
    const o2 = ops;
    plane.position.copy(player.pos); plane.quaternion.copy(player.q);
    const turnS = o2.mode === "turn" ? Math.sign(wrapPi(deck.hd - player.yaw) || 1) : 0;
    plane.userData.ctl?.({ pitch: 0, roll: turnS * 0.55, yaw: turnS * 0.7, brake: o2.mode === "rollout" || o2.mode === "turn" ? 1 : 0, flap: (o2.mode === "app" || o2.mode === "final" || o2.mode === "rollout") ? 0.8 : 0, burn: 0 });
    updatePlaneTransform();
  }
  function camOverlay(dt) {
    const c = camCut; if (!c) return;
    c.t += dt;
    if (c.kind === "boss") {
      const b = c.at;
      const back = fwdFrom(player.yaw, 0, tA);
      const side = tB.set(-back.z, 0, back.x);
      camera.position.set(player.pos.x - back.x * 64 + side.x * 26, player.pos.y + 34, player.pos.z - back.z * 64 + side.z * 26);
      const gy = groundAt(camera.position.x, camera.position.z) + 8;
      if (camera.position.y < gy) camera.position.y = gy;
      camera.up.set(0, 1, 0);
      const boss = targets.find((t) => t.alive && t.kind === "boss");
      const look = boss && boss.obj ? boss.obj.position : b;
      camera.lookAt(look.x, look.y + 8, look.z);
      camera.fov = 62;
      camera.updateProjectionMatrix();
      return;
    }
    if (c.kind === "moab") {
      const hard = Math.hypot(controls.stick.pitch, controls.stick.roll) > 0.98;
      if (hard || c.t >= c.dur) { camCut = null; return; }
      const gy = groundAt(c.at.x, c.at.z);
      const side = tB.set(1, 0, 0).applyQuaternion(player.q); side.y = 0; if (side.lengthSq() < 1e-4) side.set(1, 0, 0); else side.normalize();
      const rise = Math.min(1, c.t / 4.6);
      const dist = innerHeight > innerWidth ? 448 : 372;
      camera.position.set(c.at.x + side.x * dist * 0.94, gy + 78 + rise * 54, c.at.z + side.z * dist * 0.94);
      camera.up.set(0, 1, 0); camera.lookAt(c.at.x, gy + 96 + rise * 148, c.at.z); camera.fov = 46; camera.updateProjectionMatrix();
      return;
    }
    if (c.kind === "bomb") {
      const hard = Math.hypot(controls.stick.pitch, controls.stick.roll) > 0.98;
      if (hard || c.t >= c.dur) { camCut = null; return; }
      const gy = groundAt(c.at.x, c.at.z);
      const lift = Math.min(1, c.t / 2.4);
      camera.position.set(c.at.x + 228, gy + 78 + lift * 86, c.at.z + 268);
      camera.up.set(0, 1, 0);
      camera.lookAt(c.at.x, gy + 42 + lift * 88, c.at.z);
      camera.fov = 50; camera.updateProjectionMatrix();
      return;
    }
    let w, az, r, el, fov;
    if (c.kind === "beauty") { w = Math.min(1, c.t / 0.5); w = w * w * (3 - 2 * w); az = Math.PI * 0.72 + c.t * 0.06; r = 28; el = 0.12; fov = 46; }
    else {
      const u2 = Math.min(1, c.t / c.dur), e = u2 * u2 * (3 - 2 * u2);
      const a = Math.min(1, c.t / 0.12), b = Math.min(1, Math.max(0, (c.dur - c.t) / 0.7));
      w = a * a * (3 - 2 * a) * b * b * (3 - 2 * b);
      az = c.dir * (c.kind === "lift" ? 1.0 + e * 2.3 : 0.35 + e * 2.7); r = (c.kind === "lift" ? 20 : 17) + e * 16; el = (c.kind === "lift" ? 0.04 : 0.07) + e * 0.2; fov = 54;
      if (c.t >= c.dur) { camCut = null; return; }
    }
    const ce = Math.cos(el), cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
    const ox = Math.sin(az) * ce * r, oy = Math.sin(el) * r, oz = Math.cos(az) * ce * r;
    camTmp.position.set(plane.position.x + ox * cy + oz * sy, plane.position.y + oy, plane.position.z - ox * sy + oz * cy);
    const gy = Math.max(groundAt(camTmp.position.x, camTmp.position.z), strip ? strip.y : -1e9) + 2.2; if (camTmp.position.y < gy) camTmp.position.y = gy;
    camTmp.up.set(0, 1, 0); camTmp.lookAt(tC.copy(plane.position).add(tB.set(0, c.kind === "beauty" ? -1.6 : 1.4, 0)));
    camera.position.lerp(camTmp.position, w); camera.quaternion.slerp(camTmp.quaternion, w);
    camera.fov += (fov - camera.fov) * w; camera.updateProjectionMatrix();
  }

  // ---------- crash ----------

  // ---------- b26 EJECTION: before EVERY respawn the pilot ejects (movie style: camera revolves + zooms out, canopy blows, seat rockets, chute opens) ----------
  let fuelV = 1;
  let ejRig = null, ejCan = null;
  function hideDetachedJetFx() {
    try {
      const u = plane && plane.userData;
      if (u) {
        u.burn?.(0, 0, 0);
        if (u.flame) u.flame.visible = false;
        if (u.core) u.core.visible = false;
      }
      if (plane) plane.traverse((o) => {
        if (!o) return;
        if (o === u?.flame || o === u?.core) { o.visible = false; return; }
        const n = o.name || "";
        if (/flame|burn|plume|abFlame|afterburn|vapor|ribbon|contrail|mach/i.test(n)) o.visible = false;
        if (o.isSprite && o.parent === plane) o.visible = false;
      });
      if (u?.flame) u.flame.visible = false;
      if (u?.core) u.core.visible = false;
    } catch { /* ignore */ }
    try { cinema.hide(); } catch { /* ignore */ }
    try { jetFx.hide?.(); } catch { /* ignore */ }
    try { cinemaFx.tickMach?.(0.016, { plane, player, throttle: 0, boost: 0, craft, crashing: true }); cinemaFx.clear?.(); } catch { /* ignore */ }
  }
  function clearDetachedJetTrails() {
    try { rbClear(); wtRb = [null, null]; wtOn = false; } catch { /* ignore */ }
  }
  function showJetFx() {
    try {
      const u = plane && plane.userData;
      if (u) {
        if (u.flame) u.flame.visible = true;
        if (u.core) u.core.visible = true;
      }
      if (plane) plane.traverse((o) => { if (o?.isSprite && o.parent === plane) o.visible = true; });
    } catch { /* ignore */ }
  }
  function ejBuild() {
    if (ejRig) return ejRig;
    const root = new THREE.Group(), seat = createSeat(), pilot = createPilot(), chute = makeMilitaryChute();
    pilot.position.set(0, 0.25, 0); seat.position.set(0, 0, 0.1); chute.position.set(0, 8.4, 0);
    root.add(seat, pilot, chute); root.scale.setScalar(2.35); root.visible = false; root.traverse((o) => { o.frustumCulled = false; });
    scene.add(root);
    ejRig = enhanceEjectRig({ root, seat, pilot, chute });
    return ejRig;
  }
  function ejClean() {
    if (ejRig) ejRig.root.visible = false;
    if (ejCan) { scene.remove(ejCan.m); ejCan = null; }
    if (plane) { plane.visible = viewMode !== "cockpit"; const u = plane.userData; if (u.canopy) u.canopy.visible = viewMode !== "cockpit"; if (u.pilot) u.pilot.visible = craft === "roadster" ? false : viewMode !== "cockpit"; }
    showJetFx();
    events.onFade?.(false);
    try {
      document.body.classList.remove("eject-cine");
      document.body.classList.remove("eject-chute");
      for (const id of ["stick", "thr", "weapons", "aux", "btn-autoland", "eject-handles", "btn-eject", "btn-six", "hud-canvas", "settings"]) {
        const el = document.getElementById(id); if (el) { el.style.removeProperty("display"); }
      }
    } catch { /* ignore */ }
  }
  function ejInit(c, fireAt, chuteAt, endAt, shot) {
    lives = Math.max(0, lives - 1); c.last = lives <= 0;
    c.ej = { fireAt, chuteAt, st: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), chuteK: 0, land: false };
    c.cp = viewMode === "cockpit" ? 1.25 : 0;
    c.endAt = Math.max(endAt, 9.6); c.ang0 = Math.random() * 6.28; c.foc = c.p.clone(); c.camR = 30;
    setAlert(lives > 0 ? "EJECT! EJECT!" : "EJECT!", 2.4); audio.say?.("eject"); events.toast?.("EJECT!", "bad");
    hideDetachedJetFx();
    clearDetachedJetTrails();
    try { controls.setEnabled(false); } catch { /* ignore */ }
    try {
      document.body.classList.add("eject-cine");
      for (const id of ["stick", "thr", "weapons", "aux", "btn-autoland", "eject-handles", "btn-eject", "btn-six", "hud-canvas", "settings"]) {
        const el = document.getElementById(id); if (el) { el.dataset.ejHide = el.style.display || ""; el.style.setProperty("display", "none", "important"); }
      }
    } catch { /* ignore */ }
  }
  function startEject() {
    if (crashing || ended) return;
    wcSlow = 1;
    landing = null;
    criticalUntil = 0; ops = null; camCut = null; opsHud();
    crashing = { t: 0, p: player.pos.clone(), what: "shot", booms: [], shot: true, boomed: false, pv: player.vel.clone().multiplyScalar(0.9), last: false };
    crashing.pv.y = Math.min(crashing.pv.y, 6);
    ejInit(crashing, 0.08, 1.20, 9.8, true);
    stats.crashes++; bumpSkill(-0.1);
    lowAlt = false; maneuver = null; hideMuzzleFlash();
    plane.quaternion.copy(player.q); plane.position.copy(player.pos);
    plane.visible = true;
    for (const m of missiles) if (m.enemy) { m.active = false; m.o.visible = false; }
    events.onCrash?.("shot");
  }
  function ejUpdate(c, dt) {
    const e = c.ej, T = c.t;
    if (c.shot && !c.boomed) {   // the stricken jet: burning, rolling, nose dropping
      c.pv.y -= 38 * dt; c.pv.multiplyScalar(1 - 0.02 * dt);
      c.pv.addScaledVector(fwdFrom(player.yaw, player.pitch, tA), -18 * dt);
      plane.position.addScaledVector(c.pv, dt); player.pos.copy(plane.position); player.vel.copy(c.pv);
      plane.visible = !(c.ej && c.ej.st >= 2);
      hideDetachedJetFx();
      if (!(c.cp > 0 && T < c.cp)) { plane.rotateZ(dt * (2.6 + T * 1.6)); plane.rotateX(-dt * 0.55); }
      c.p.copy(plane.position);
      if (c.cp > 0 && T < c.cp) { /* still in the cockpit: no fireball in your face yet */ } else {
      tA.set(0, 0, 4).applyQuaternion(plane.quaternion).add(plane.position);
      if (Math.random() < 0.45) fx(tA, tB.set((Math.random() - 0.5) * 6, 3 + Math.random() * 5, (Math.random() - 0.5) * 6), 6 + Math.random() * 5, 0.5, 0xff8a2a, 0, 1);
      if (Math.random() < 0.35) puff(tA, tC.set((Math.random() - 0.5) * 4, 5, (Math.random() - 0.5) * 4), 6, 22, 2.2, Math.random() < 0.5 ? 0x222226 : 0x45454a);
      }
      const gy = groundAt(plane.position.x, plane.position.z);
      if (e.st >= 1 && T < e.fireAt + 1.6) { plane.position.y -= 28 * dt; plane.position.addScaledVector(fwdFrom(player.yaw, 0, tB), -36 * dt); }
      if (plane.position.y < gy + 3 || T > 8.8) crash(plane.position.clone(), terrain.isWater?.(plane.position.x, plane.position.z) ? "water" : "ground");
    }
    if (e.st === 0 && T >= e.fireAt) {   // canopy blows, seat rockets out
      const rig = ejBuild(); rig.root.visible = true; rig.seat.visible = true; rig.chute.visible = false; rig.pilot.rotation.set(0, 0, 0);
      const base = c.shot ? plane.position : c.p;
      e.pos.copy(base).add(tA.set(0, 5, 0));
      e.vel.set((Math.random() - 0.5) * 4, 92, (Math.random() - 0.5) * 4); if (c.shot) e.vel.addScaledVector(c.pv, 0.25);
      e.vel.add(fwdFrom(player.yaw, 0.35, tB).multiplyScalar(28));
      rig.root.quaternion.copy(c.shot ? plane.quaternion : _qI.identity());
      const u = plane.userData;
      if (u && u.canopy && u.canopy.visible && c.shot) {   // the glass canopy flies off
        ejCan = { m: u.canopy.clone(), v: new THREE.Vector3((Math.random() - 0.5) * 6, 28, 18).applyQuaternion(plane.quaternion).add(c.pv), sp: new THREE.Vector3(3.6, 1.8, 4.2) };
        u.canopy.updateWorldMatrix(true, false); ejCan.m.matrixAutoUpdate = true; u.canopy.matrixWorld.decompose(ejCan.m.position, ejCan.m.quaternion, ejCan.m.scale); scene.add(ejCan.m);
        u.canopy.visible = false; if (u.pilot) u.pilot.visible = false;
      }
      fx(e.pos, null, 16, 34, 0.12, 0xfff0c8, 0, 0); shock(e.pos, 22);
      for (let i = 0; i < 14; i++) puff(e.pos, tB.set((Math.random() - 0.5) * 40, Math.random() * 20, (Math.random() - 0.5) * 40), 4, 12, 1.4, 0xd8d8d8);
      audio.seatFire?.(); shake = Math.max(shake, 1.6); haptics.pulse?.();
      e.st = 1;
    }
    if (ejCan) {
      ejCan.v.y -= 26 * dt; ejCan.m.position.addScaledVector(ejCan.v, dt); ejCan.m.rotation.x += ejCan.sp.x * dt; ejCan.m.rotation.y += ejCan.sp.y * dt; ejCan.m.rotation.z += ejCan.sp.z * dt;
      if (ejCan.m.position.y < groundAt(ejCan.m.position.x, ejCan.m.position.z) || T > e.fireAt + 3) { scene.remove(ejCan.m); ejCan = null; }
    }
    if (e.st >= 1) {
      const rig = ejRig;
      if (e.st === 1 || e.st === 1.5) {
        e.vel.y -= 24 * dt; e.pos.addScaledVector(e.vel, dt);
        if (T < e.fireAt + 1.12) { tA.set(0, -3.4, 0.2).applyQuaternion(rig.root.quaternion).add(e.pos); fx(tA, tB.set(0, -28, 0), 3.2, 0.6, 0.28, 0xff7a22, 0, 1); fx(tA, tB.set(0, -18, 0), 1.8, 0.4, 0.18, 0xfff0c0, 0, 1); puff(tA, tC.set((Math.random() - 0.5) * 3, -10, (Math.random() - 0.5) * 3), 2.4, 9, 1.6, 0xf2f2f2); }
        if (rig.rockets) for (const rk of rig.rockets) { rk.visible = T < e.fireAt + 1.12; rk.scale.setScalar(0.72); }
        rig.root.traverse((o) => { if (o.name === "rocketView89" || o.name === "rocketSmoke89" || o.name === "rocket89" || o.name === "rocketView90" || o.name === "rocketSmoke90") { if (e.st >= 1.5 || T >= e.fireAt + 1.12) o.visible = false; } });
        rig.root.rotation.x = 0.12; rig.root.rotation.z *= Math.exp(-dt * 3);
        e.vel.y += 18 * dt;
        e.vel.addScaledVector(fwdFrom(player.yaw, 0.2, tB), 22 * dt);
        if (T >= e.chuteAt && e.st === 1) {
          e.st = 1.5; e.puffAt = T; e.chuteK = 0;
          rig.seat.visible = true;
          if (rig.pilot) rig.pilot.visible = true;
          if (rig.pilotChute) rig.pilotChute.visible = true;
          for (let i = 0; i < 16; i++) puff(tA.copy(e.pos).add(tB.set(0, 1.2, 0.2)), tC.set((Math.random() - 0.5) * 8, 4 + Math.random() * 6, (Math.random() - 0.5) * 8), 2.4, 9, 1.1, 0xffffff);
        }
        if (e.st === 1.5 && T >= (e.puffAt || e.chuteAt) + 0.80) {   // drogue then main canopy stream
          e.st = 2; rig.seat.visible = true; if (rig.pilot) rig.pilot.visible = true; rig.chute.visible = true; e.chuteK = 0;
          rig.root.rotation.set(0, rig.root.rotation.y, 0);
          rig.pilot.rotation.set(0.0, 0, 0);
          events.onEjectChute?.(lives); audio.chuteOpen?.();
        }
      } else {
        e.chuteK = Math.min(1, e.chuteK + dt / 1.35);
        const k = e.chuteK;
        setChuteStage(rig.chute, k < 0.28 ? k / 0.28 * 0.22 : k < 0.62 ? 0.22 + (k - 0.28) / 0.34 * 0.46 : 0.68 + (k - 0.62) / 0.38 * 0.32);
        if (rig.pilotChute) { rig.pilotChute.visible = k < 0.85; rig.pilotChute.position.set(0, 10 + k * 4, 0); }
        if (rig.cineLegs) rig.cineLegs.visible = false;
        rig.root.traverse((o) => { if (o.name === "rocketView89" || o.name === "rocketSmoke89" || o.name === "rocket89" || o.name === "rocketView90" || o.name === "rocketSmoke90") o.visible = false; });
        try { document.body.classList.add("eject-chute"); const st = document.getElementById("eject-status"); if (st) st.textContent = "CHUTE OPEN"; } catch { /* ignore */ }
        if (plane) plane.visible = false;
        hideDetachedJetFx();
        if (ejRig) ejRig.root.traverse((o) => {
          if (!o) return;
          if (o.name === "rocket89" || o.name === "rocketView89" || o.name === "rocketView90" || o.name === "rocketSmoke89" || o.name === "rocketSmoke90") o.visible = false;
          if (o.isMesh && o.geometry && /ConeGeometry/i.test(o.geometry.type || "")) o.visible = false;
        });
        if (ejRig?.rockets) for (const rk of ejRig.rockets) rk.visible = false;
        if (ejRig?.pilotChute) ejRig.pilotChute.visible = false;
        e.vel.y += (-6.4 - e.vel.y) * (1 - Math.exp(-dt * 1.7)); e.vel.x *= Math.exp(-dt * 0.72); e.vel.z *= Math.exp(-dt * 0.72); e.vel.x += 2.1 * dt; e.vel.z += 1.15 * dt;
        if (!e.land) {
          e.pos.addScaledVector(e.vel, dt);
          const gy = groundAt(e.pos.x, e.pos.z) + 1.8; if (e.pos.y <= gy) { e.pos.y = gy; e.land = true; e.vel.set(0, 0, 0); }
        } else rig.chute.scale.multiplyScalar(Math.max(0.7, 1 - dt * 0.8));
        rig.root.rotation.z = Math.sin(T * 1.7) * 0.12; rig.root.rotation.x = Math.cos(T * 1.3) * 0.07; rig.root.rotation.y += dt * 0.2;
      }
      rig.root.position.copy(e.pos);
      c.foc.lerp(e.pos, 1 - Math.exp(-dt * 2.2));
    } else c.foc.lerp(c.p, 1 - Math.exp(-dt * 3));
    if (c.endAt - T < 0.7 && !c.fading) { c.fading = true; events.onFade?.(true); }
  }
  function ejCamera(c, dt) {
    const chuteOn = !!(c.ej && c.ej.st >= 2);
    const rocketPhase = !!(c.ej && c.ej.st >= 1 && c.ej.st < 1.5);
    const droguePhase = !!(c.ej && c.ej.st === 1.5);
    if (c.ej && c.t < 0.35 && ejRig) {
      try { cinema.hide(); } catch { /* ignore */ }
      ejectCameraBetweenLegs(camera, ejRig, plane, c.t, dt);
      return;
    }
    if ((rocketPhase || droguePhase) && ejRig && c.ej) {
      try { cinema.hide(); } catch { /* ignore */ }
      const p = c.ej.pos;
      camera.position.set(p.x + 16, p.y + 4, p.z + 22);
      camera.up.set(0, 1, 0);
      camera.fov = 52;
      camera.near = 0.12;
      camera.lookAt(p.x, p.y + 1.4, p.z);
      camera.updateProjectionMatrix();
      return;
    }
    if (chuteOn && c.ej) {
      ejectCameraChute(camera, c.ej.pos, plane && plane.visible ? plane.position : null);
      return;
    }
    camera.near = 0.5;
    const focus = c.ej && c.ej.st >= 1 ? c.ej.pos : (plane ? plane.position : c.p);
    const jetP = plane && plane.visible ? plane.position : c.p;
    if (c.ejCamYaw == null) c.ejCamYaw = c.ang0 || 0;
    const back = chuteOn ? 26 : 18;
    const ox = Math.sin(c.ejCamYaw) * back, oz = Math.cos(c.ejCamYaw) * back;
    tA.set(focus.x + ox, focus.y + (chuteOn ? 4.2 : 5.4), focus.z + oz);
    camera.position.lerp(tA, c.camInit ? 1 - Math.exp(-dt * 4.6) : 1); c.camInit = true;
    const gy = groundAt(camera.position.x, camera.position.z) + 6; if (camera.position.y < gy) camera.position.y = gy;
    tC.copy(focus); tC.y -= chuteOn ? 8.5 : 1.2;
    if (chuteOn && jetP) tC.lerp(jetP, 0.08);
    camera.up.set(0, 1, 0); camera.fov = chuteOn ? 50 : 52; camera.lookAt(tC);
    camera.updateProjectionMatrix();
  }
  function crash(p, what) {
    if ((crashing && !(crashing.shot && !crashing.boomed)) || ended) return;
    if (crashing) { crashing.boomed = true; crashing.p.copy(p); crashing.what = what; crashing.booms = [0.12, 0.28, 0.46, 0.7, 0.95, 1.25].map((x) => crashing.t + x); }
    else { crashing = { t: 0, p: p.clone(), what, booms: [0.08, 0.22, 0.4, 0.62, 0.88, 1.18, 1.52] }; ejInit(crashing, 0.28, 2.35, 9.4, false); }
    lowAlt = false; alertMsg = null; alertTimer = 0;
    stats.crashes++; stats.damage += 15; bumpSkill(-0.14);
    maneuver = null;
    plane.visible = false; hideMuzzleFlash();
    explode(p, 62, 4.4); shake = 4.4; slowT = Math.max(slowT, 0.72); events.onBoom?.(1);
    shock(tA.copy(p).setY(p.y + 4), 280); shock(tA, 420); shock(tA, 560); fx(p, null, 200, 300, 0.18, 0xfff0c8, 0, 0);
    fx(p, null, 90, 180, 0.55, 0xff6a18, 0, 1);
    for (let i = 0; i < 22; i++) { tB.set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize().multiplyScalar(60 + Math.random() * 160); fx(p, tB, 5 + Math.random() * 9, 1, 0.8 + Math.random() * 1.1, Math.random() < 0.5 ? 0xff8a2a : 0xffd070, GRAV * 0.5, 0.6); }
    // debris chunks
    for (const d of debris) {
      d.active = true; d.life = 2.6 + Math.random();
      d.p.copy(p).add(tA.set((Math.random() - 0.5) * 6, 2 + Math.random() * 4, (Math.random() - 0.5) * 6));
      d.v.set((Math.random() - 0.5) * 120, 40 + Math.random() * 80, (Math.random() - 0.5) * 120).addScaledVector(player.vel, 0.25);
      d.spin.set(Math.random() * 10 - 5, Math.random() * 10 - 5, Math.random() * 10 - 5);
      d.g.scale.setScalar(1.2 + Math.random() * 2.2);
      d.g.position.copy(d.p); d.g.visible = true;
    }
    // a column of dark smoke + a white splash on water
    for (let i = 0; i < 42; i++) puff(tA.copy(p).add(tB.set((Math.random() - 0.5) * 48, Math.random() * 32, (Math.random() - 0.5) * 36)), tC.set((Math.random() - 0.5) * 6, 12 + Math.random() * 18, (Math.random() - 0.5) * 6), 10, 32 + Math.random() * 18, 4.2 + Math.random() * 2.4, i % 3 ? 0x1a1a1e : 0x3a3a40);
    if (what === "water") for (let i = 0; i < 10; i++) puff(p, tA.set((Math.random() - 0.5) * 50, 40 + Math.random() * 60, (Math.random() - 0.5) * 50), 4, 14, 1.6, 0xffffff);
    for (const m of missiles) { m.active = false; m.o.visible = false; }
    for (let i = bullets.length - 1; i >= 0; i--) if (bullets[i].enemy && !bullets[i].atAlly) bullets.splice(i, 1);
    lockTarget = null; lockCand = null; ccipRing.visible = false;
    audio.crash(); haptics.crash ? haptics.crash() : haptics.pulse();
    shake = 1.8;
    events.onCrash?.(what);
  }
  function respawn() {
    const p = crashing.p;
    const x = THREE.MathUtils.clamp(p.x, center.x - half + 1500, center.x + half - 1500);
    const z = THREE.MathUtils.clamp(p.z, center.z - half + 1500, center.z + half - 1500);
    let maxH = 0;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; for (const r of [0, 600, 1300]) maxH = Math.max(maxH, groundAt(x + Math.cos(a) * r, z + Math.sin(a) * r)); }
    player.pos.set(x, maxH + 420, z);
    // keep heading, but face the map centre if we were near the edge
    let yaw = player.yaw;
    if (Math.max(Math.abs(p.x - center.x), Math.abs(p.z - center.z)) > half - 1600) yaw = Math.atan2(p.x - center.x, p.z - center.z);
    player.q.setFromEuler(_eu.set(0, yaw, 0, "YXZ"));
    syncAngles();
    player.speed = 115; player.hp = 100; ejClean(); ops = null; camCut = null; gearAnim = gearWant = 0; plane.userData.setGear?.(0); fuelV = Math.max(fuelV, 0.6);
    player.vel.set(0, 0, -1).applyQuaternion(player.q).multiplyScalar(player.speed);
    plane.visible = true;
    showJetFx();
    updatePlaneTransform();
    invulnUntil = elapsed + 2.5;
    crashing = null;
    try { controls.setEnabled(true); controls.resetLook(); controls._joy?.(null); } catch { /* ignore */ }
    snapCamera();
    audio.respawn();
    if (strip) parkAtStart();
    events.onRespawn?.();
  }
  function updateCrash(dt) {
    crashing.t += dt;
    const c = crashing;
    while (c.booms.length && c.t > c.booms[0]) {
      c.booms.shift();
      explode(tA.copy(c.p).add(tB.set((Math.random() - 0.5) * 60, 6 + Math.random() * 26, (Math.random() - 0.5) * 60)), 20 + Math.random() * 16, 1.4); shake = Math.max(shake, 1.8);
    }
    if (Math.random() < dt * 10) puff(tA.copy(c.p).add(tB.set((Math.random() - 0.5) * 22, 4, (Math.random() - 0.5) * 22)), tC.set((Math.random() - 0.5) * 4, 18 + Math.random() * 8, 0), 5, 18, 2.4, Math.random() < 0.5 ? 0x2a2a2e : 0x4a4a50);
    if (Math.random() < dt * 14) fx(tA.copy(c.p).add(tB.set((Math.random() - 0.5) * 16, 2, (Math.random() - 0.5) * 16)), tC.set(0, 14, 0), 9, 2, 0.5, 0xff8a2a, 0, 1);
    if (c.ej) ejUpdate(c, dt);
    if (c.t >= (c.endAt || 2.7) - 0.85 && !c.retryShown) { c.retryShown = true; events.onRetry?.(); }
    if (c.t >= (c.endAt || 2.7)) { if (c.last) { crashing = null; finish("down"); } else respawn(); }
  }

  // ---------- camera ----------
  let camSurge = 0.35, visLow = 0, inspectDist = 0, fovAb = 0, camBank = 0, camShakeT = 0;
  function snapCamera() { camQ.copy(player.q); updateCamera(0.016, true); }
  function updateCamera(dt, snap = false) {
    sanePlayer();
    updateCameraBase(dt, snap);
    const activeOps = ops && ["roll", "app", "final", "rollout", "turn"].includes(ops.mode);
    if (camCut && viewMode !== "cockpit" && !crashing && !activeOps) {
      const lookBusy = Math.abs(controls.look.yaw) + Math.abs(controls.look.pitch) >= 0.08;
      if (camCut.kind === "bomb" || camCut.kind === "moab" || !lookBusy) camOverlay(dt);
    }
    if (!camCut && waveClearPending) {
      const landed = waveClearPending === "land";
      waveClearPending = null;
      try { offerWaveClear(landed); } catch { /* ignore */ }
    }
    if (ops && viewMode !== "cockpit") {
      let rise = Math.max(0, groundAt(camera.position.x, camera.position.z) + 3 - camera.position.y);
      for (let k = 1; k < 12; k++) { const a = k / 12, x = player.pos.x + (camera.position.x - player.pos.x) * a, z = player.pos.z + (camera.position.z - player.pos.z) * a;
        rise = Math.max(rise, (groundAt(x, z) + 1.2 - player.pos.y - (camera.position.y - player.pos.y) * a) / a); }
      if (rise > 0) { camera.position.y += Math.min(rise, 22); camera.lookAt(player.pos); }
    }
  }
  function updateCameraBase(dt, snap = false) {
    const look = controls.look;
    const portrait = innerHeight > innerWidth;
    const cpre = !!(crashing && crashing.ej && crashing.cp > 0 && crashing.t < crashing.cp);   // b26: first-person eject: the hand pulls the handle, then the camera cuts out
    if (crashing && crashing.ej && !cpre) { if (crashing.cp > 0) { setCockpitMode(plane, false); hideMuzzleFlash(); crashing.cp = 0; } hideDetachedJetFx(); ejCamera(crashing, dt); }
    else if (crashing && !cpre) {
      // hold the camera, look at the fireball and drift back a little
      camera.near = 0.5;
      tA.subVectors(camera.position, crashing.p);
      if (tA.length() < 140) camera.position.addScaledVector(tA.normalize(), dt * 22);
      const gy = groundAt(camera.position.x, camera.position.z) + 4;
      if (camera.position.y < gy) camera.position.y = gy;
      camera.up.set(0, 1, 0);
      camera.lookAt(tC.copy(crashing.p).add(tB.set(0, 8, 0)));
    } else if (viewMode === "cockpit") {
      cinema.hide();
      camera.near = 0.12;
      const boostK = (controls.boost() || throttle > 0.94) ? 1 : 0;
      const abWantC = Math.max(boostK, THREE.MathUtils.clamp((throttle - 0.78) / 0.22, 0, 1));
      fovAb += (abWantC - fovAb) * (1 - Math.exp(-dt * 3.4));
      camera.fov = (portrait ? 88 : (craft === "roadster" ? 74 : 66)) + fovAb * (craft === "roadster" || craft === "spacecraft" ? 12 : 8) + Math.max(0, player.speed - 220) * 0.04;
      const eye = plane.userData.eye || tA.set(0, 1.05, -2.15);
      plane.updateMatrixWorld(true);
      tA.copy(eye).applyMatrix4(plane.matrixWorld);
      // b75: G-force head lean; sit slightly aft of the canopy bow so the HUD stays unclipped
      tA.x += controls.stick.roll * 0.08; tA.y -= Math.max(0, gload) * 0.05;
      camera.position.copy(tA);
      { const ek = cpre ? Math.min(1, crashing.t / (crashing.cp - 0.1)) : 0; const dip = craft === "roadster" ? 0.10 : 0.16; _eu.set(look.pitch - dip - 0.5 * ek * ek * (3 - 2 * ek) + gload * 0.04, look.yaw, -controls.stick.roll * 0.08, "YXZ"); _q.setFromEuler(_eu); }
      camera.quaternion.copy(plane.quaternion).multiply(_q);
      camQ.copy(player.q);
      plane.userData.hands?.update(dt, controls.stick, throttle, controls.gunHeld() ? 1 : 0, cpre ? Math.min(1, crashing.t / (crashing.cp - 0.1)) : 0);
    } else {
      // V 2.04: locked chase camera. No roll lag, no sway, no FOV surge. Jet stays middle-lower and visibly banks.
      camera.near = 0.5;
      cinema.update({ plane, speed: player.speed, boost: 0, rolling: false, craft, elapsed, audio, inCloud });
      const spdK = player ? THREE.MathUtils.clamp((player.speed - 140) / 160, 0, 1) : 0;
      camera.fov = (portrait ? 58 : (craft === "jet" ? 56 : 54)) + spdK * 5 + (controls.boost() ? 2 : 0);
      const dist0 = inspectDist > 0 ? inspectDist : (craft === "roadster" ? (portrait ? 11.4 : 10.0) : craft === "chopper" ? (portrait ? 34 : 28) : craft === "wright" ? (portrait ? 16.8 : 14.6) : craft === "spacecraft" ? (portrait ? 15.4 : 13.4) : craft === "warbird" ? (portrait ? 14.2 : 12.4) : (portrait ? 20.4 : 17.6));
      const dist = inspectDist > 0 ? dist0 : dist0 * (portrait ? 1.86 : (craft === "jet" ? 1.68 : 1.48));
      _eu.set(player.pitch || 0, player.yaw || 0, 0, "YXZ");
      camQ.setFromEuler(_eu);
      const lead = THREE.MathUtils.clamp((controls.stick?.roll || 0) * 0.16, -0.18, 0.18);
      let el = (craft === "chopper" ? 0.28 : craft === "jet" ? 0.22 : 0.26) - look.pitch, az = look.yaw + lead;
      if (killCamT > 0) { killCamT -= dt; az += 0.35; }
      const ce = Math.cos(el);
      tA.set(Math.sin(az) * ce, Math.sin(el), Math.cos(az) * ce).multiplyScalar(dist).applyQuaternion(camQ);
      camera.position.copy(player.pos).add(tA);
      camera.position.y += portrait ? 2.35 : 1.70;
      const gy = groundAt(camera.position.x, camera.position.z) + 4;
      if (camera.position.y < gy) camera.position.y = gy;
      camera.up.set(0, 1, 0);
      _camF.set(0, 0, -1).applyQuaternion(player.q);
      if (_camF.lengthSq() < 1e-6) _camF.set(0, 0, -1).applyQuaternion(camQ);
      tC.copy(player.pos).addScaledVector(_camF, 26 * Math.max(0, 1 - Math.abs(look.yaw)));
      tC.y += portrait ? 1.15 : (craft === "jet" ? 0.85 : 0.90);
      camera.lookAt(tC);
      camBank = 0;
      fovAb = 0;
    }
    if (shake > 0.015) {
      camera.position.x += (Math.random() - 0.5) * shake * 0.62;
      camera.position.y += (Math.random() - 0.5) * shake * 0.48;
      camera.position.z += (Math.random() - 0.5) * shake * 0.62;
      shake *= Math.exp(-dt * 7.2);
      camShakeT = shake;
    } else { shake = 0; camShakeT = 0; }
    if (boomLight.intensity > 0.5) boomLight.intensity *= Math.exp(-dt * 4.5); else if (boomLight.intensity) boomLight.intensity = 0;
    if (ops && ["roll", "app", "final", "rollout", "turn"].includes(ops.mode) && viewMode !== "cockpit") {
      let rise = 0;
      for (let k = 1; k < 10; k++) { const a = k / 10, x = player.pos.x + (camera.position.x - player.pos.x) * a, z = player.pos.z + (camera.position.z - player.pos.z) * a;
        const y = player.pos.y + (camera.position.y - player.pos.y) * a; rise = Math.max(rise, (groundAt(x, z) + 2 - y) / a); }
      if (rise > 0) { camera.position.y += Math.min(rise, 22); camera.lookAt(player.pos); }
    }
    if (ops && ops.mode === "roll" && viewMode !== "cockpit" && player) {
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      camera.near = 1.8;
      camera.position.set(player.pos.x - fx * 124, player.pos.y + 26, player.pos.z - fz * 124);
      const gy = Math.max(groundAt(camera.position.x, camera.position.z), strip ? strip.y : -1e9) + 4.2;
      if (camera.position.y < gy) camera.position.y = gy;
      camera.up.set(0, 1, 0);
      camera.lookAt(player.pos.x + fx * 10, player.pos.y - 7.5, player.pos.z + fz * 10);
      camera.fov = innerHeight > innerWidth ? 56 : 50;
    }
    if (dbgCam) dbgCam(camera);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }

  function setView(m) {
    viewMode = m === "cockpit" ? "cockpit" : "chase";
    try { localStorage.setItem("jet-view", viewMode); } catch { /* ignore */ }
    const cock = viewMode === "cockpit";
    const playerMesh = plane;
    if (playerMesh) playerMesh.visible = !cock;
    setCockpitMode(plane, cock);
    hideMuzzleFlash();
    if (craft === "roadster") setRoadsterCockpit(plane, cock);
    if (playerMesh) playerMesh.visible = !cock;
    controls.setLookMode(viewMode);
    camera.near = cock ? 0.12 : 0.5;
    camera.updateProjectionMatrix();
    try { snapCamera(); } catch { /* ignore */ }
    events.onView?.(viewMode);
  }

  // ---------- damage / kills ----------
  const LIFE = 100 / 7;   // b24: 7 lives shown as squares
  let lifeAcc = 0, lifePts = 150;
  function damagePlayer(n, msg, raw) {
    if (ended || crashing || elapsed < invulnUntil) return;
    if (shieldT > 0) return;
    if (ops) n *= 0.28; // airfield/carrier protection reduces, never eliminates, danger
    if (assist && !raw) n *= (0.8 * (1 - 0.45 * ezv())) * (1 + 0.12 * Math.max(0, ((L && L.n) || 1) - 3));
    if (n < 0.6) { lastDamage = elapsed; player.hp -= n; if (player.hp > 0 && player.hp <= 20 && !criticalUntil) criticalUntil = elapsed + 5; stats.damage += n; if (player.hp <= 0) { player.hp = 0; startEject("shot"); } return; }   // scratch damage: no hurt sound / flinch
    player.hp -= n; if (player.hp > 0 && player.hp <= 20 && !criticalUntil) criticalUntil = elapsed + 5; stats.damage += n; lastDamage = elapsed; bumpSkill(-0.004 * n); invulnUntil = Math.max(invulnUntil, elapsed + 0.35);
    shake = Math.max(shake, 0.5);
    audio.hurt(); haptics.hit?.(); events.onHurt?.(); audio.setHurt?.();
    if (msg) events.toast?.(msg);
    if (player.hp <= 0) { player.hp = 0; startEject("shot"); }
  }
  function damageTarget(t, n, by) {
    if (!t.alive) return;
    if (t.friendly || t.kind === "ally" || t.vru) { events.toast?.("FRIENDLY — HOLD FIRE", "warn"); return; }
    if (t.kind === "boss" && t.pods.some(p => p.alive)) { const pod = t.pods.find(p => p.alive); damageTarget(pod, n * 0.85, by); return; }
    t.hp -= n;
    if (by === "ally" && t.hp > 0) { if (Math.random() < 0.2) puff(t.pos.clone().add(tA.set((Math.random() - 0.5) * t.radius, Math.random() * t.radius * 0.6, (Math.random() - 0.5) * t.radius)), null, 1, 4, 0.5, 0xffe08a); }
    if (by === "gun") {
      stats.hits++;
      haptics.hit?.();
      shake = Math.max(shake, 0.28);
      combatFx.impact?.(t.pos, 0.7, t.vel);
      puff(t.pos.clone().add(tA.set((Math.random() - 0.5) * t.radius, Math.random() * t.radius * 0.6, (Math.random() - 0.5) * t.radius)), null, 1.6, 5.4, 0.38, 0xfff1c2);
    }
    if (by === "rocket" || by === "bomb") {
      gunSpark(t.pos);
      audio.hit?.();
    }
    if (by !== "ally") events.onHit?.(t.hp <= 0);
    if (t.kind === "jet" && t.hp > 0 && t.hp <= 2 && !t.heli && !t.doom && Math.random() < 0.55) { t.doom = 5 + Math.random() * 3; events.toast?.("ENEMY CRITICAL"); }
    if (t.hp <= 0) { shake = Math.max(shake, t.kind === "jet" ? 1.35 : 0.95); kill(t, by === "ally"); }
  }
  // b33: water explosion: white column + spray + foam ring (light: ~30 puffs)
  function waterSplash(at, k = 1) {
    const y = (typeof SEA_Y !== "undefined" ? SEA_Y : at.y) ;
    const c = V(at.x, Math.min(at.y, y + 1), at.z);   /* b38: own vector */
    for (let i = 0; i < 10; i++) puff(c, tA.set((Math.random() - 0.5) * 8, (40 + Math.random() * 50) * k, (Math.random() - 0.5) * 8), 4 * k, 14 * k, 2.2 + Math.random(), 0xf4f8ff, true);
    for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283; puff(c, tA.set(Math.cos(a) * 30 * k, 12 + Math.random() * 20, Math.sin(a) * 30 * k), 2, 7 * k, 1.4, 0xe6f0ff); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; puff(c, tA.set(Math.cos(a) * 22 * k, 0.5, Math.sin(a) * 22 * k), 5 * k, 16 * k, 3.5, 0xdfeaf2); }
    /* b72: tall, unmistakable white/foam naval geyser column scaled by ship size */
    for (let i = 0; i < 26; i++) puff(tA.set(c.x + (Math.random() - 0.5) * 11 * k, c.y + i * 7.2 * k, c.z + (Math.random() - 0.5) * 11 * k), tB.set((Math.random() - 0.5) * 12, (88 + i * 7) * k, (Math.random() - 0.5) * 12), 8 * k, 30 * k, 3.5 + Math.random() * 1.2, 0xffffff, true);
    for (let i = 0; i < 22; i++) { const a = Math.random() * 6.283, r = 14 + Math.random() * 24; puff(tA.set(c.x, c.y + 45 * k, c.z), tB.set(Math.cos(a) * r * k, (32 + Math.random() * 44) * k, Math.sin(a) * r * k), 2.4 * k, 7 * k, 2.9, 0xf4f9ff); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; puff(tA.set(c.x, c.y + 1, c.z), tB.set(Math.cos(a) * 58 * k, 3, Math.sin(a) * 58 * k), 8 * k, 34 * k, 5.0, 0xe4eff7); }
    { const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); ring.position.set(c.x, c.y + 0.4, c.z); scene.add(ring);
      const t0 = performance.now(); const step = () => { const q = (performance.now() - t0) / 1400; if (q >= 1) { scene.remove(ring); ring.geometry.dispose(); ring.material.dispose(); return; } ring.scale.setScalar(4 + q * 90 * k); ring.material.opacity = 0.8 * (1 - q); requestAnimationFrame(step); }; step(); }
  }
  const bossFalls = [];
  function bossBreak(t) {
    const o = t.obj; if (t.beam) t.beam.visible = false;
    const parts = [new THREE.Group(), new THREE.Group()];
    for (const q of parts) { q.position.copy(o.position); q.quaternion.copy(o.quaternion); q.scale.copy(o.scale); scene.add(q); }
    for (const c of [...o.children]) parts[c.position.z < -8 ? 0 : 1].add(c);
    scene.remove(o);
    const fw = fwdFrom(o.rotation.y, 0, V());
    parts.forEach((q, i) => bossFalls.push({ g: q, v: V().copy(t.vel || V()).multiplyScalar(0.5).addScaledVector(fw, i ? 26 : -26).add(V(0, 12, 0)), spin: (i ? 1 : -1) * (0.22 + Math.random() * 0.2), life: 7 }));
  }
  function updateBossFalls(dt) {
    for (let i = bossFalls.length - 1; i >= 0; i--) {
      const f = bossFalls[i], P = f.g.position; f.life -= dt; f.v.y -= 24 * dt;
      P.addScaledVector(f.v, dt); f.g.rotateZ(f.spin * dt); f.g.rotateX(f.spin * 0.35 * dt);
      if (Math.random() < dt * 14) puff(P, V(0, 10, 0), 10, 46, 3.2, 0x222226);
      if (Math.random() < dt * 16) fx(V().copy(P).add(V((Math.random() - 0.5) * 60, 0, (Math.random() - 0.5) * 60)), V(0, 6, 0), 8, 3, 0.4, 0xff7020);
      if (f.life <= 0 || P.y < groundAt(P.x, P.z) + 6) { explode(P.clone(), 60, 2.4); scene.remove(f.g); bossFalls.splice(i, 1); }
    }
  }
  function kill(t, byAlly = false) {
    t.alive = false;
    if (t.rb) { rbStop(t.rb); t.rb = null; }
    if (t.kind === "bossweapon" && t.owner && t.owner.alive && !t.owner._dying && t.owner.pods.every((p) => !p.alive)) {
      t.owner._dying = true; t.owner.hp = 0; kill(t.owner, byAlly);
    }
    if (t.kind === "bossweapon" && t.owner && t.local) { (t.owner.scars = t.owner.scars || []).push(t.local.clone()); explode(t.pos.clone(), 26, 1.6); spawnDebris(t.pos, 6, 60, t.vel); }   // b68
    if (t.kind === "ship") { const sk = Math.max(1.4, Math.min(2.8, (t.radius || 22) / 13)); waterSplash(t.pos, sk); for (let i = 0; i < 18; i++) puff(tA.copy(t.pos).add(tB.set((Math.random() - 0.5) * 24, 5 + Math.random() * 8, (Math.random() - 0.5) * 24)), tB.set((Math.random() - 0.5) * 6, 14 + Math.random() * 14, (Math.random() - 0.5) * 6), 8, 36, 5.5 + Math.random() * 3, i % 3 ? 0x1c1c1e : 0xff7a20); }   /* b72: ship-scaled water plume + fire */
    if (!byAlly && !GROUND_NO[t.kind] && (selTgt === t || lockTarget === t || tapTarget === t)) {   // b33: lock jumps to the nearest next ground/sea target
      let nb = null, nd = 4500 * 4500; for (const o of targets) { if (o === t || !o.alive || o.submerged || GROUND_NO[o.kind] || o.kind === "balloon") continue; const d = o.pos.distanceToSquared(t.pos); if (d < nd) { nd = d; nb = o; } }
      if (nb) { setTimeout(() => { if (nb.alive) { tapTarget = nb; tapT = 6; tgtFlash = 1.2; lockTarget = null; lockCand = null; lockTime = 0; } }, 0); }
    }
    if (t.kind === "ship" && t.sea !== "sub") t.sink = 4.6;
    else if (t.kind === "boss") bossBreak(t);   // b68: dreadnought breaks in two and falls
    else scene.remove(t.obj);
    if (t.kind === "jet" && !t.heli && !byAlly && wrecks.length < 4 && Math.random() < 0.6) addWreck(t);
    const isVolatile = t.kind === "base" && (t.sub === "fuel" || t.sub === "ammo" || t.sub === "hq");
    const size = t.kind === "boss" ? 82 : t.kind === "ship" ? Math.max(36, (t.radius || 22) * 1.6) : t.kind === "jet" ? 20 : t.kind === "base" ? (isVolatile ? 52 : 34) : 22;
    if (t.kind === "balloon") { audio.click(); for (let i = 0; i < 8; i++) puff(t.pos, tA.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(40), 2, 5, 0.6, 0xffffff); }
    else {
      const big = t.kind === "boss" ? 3.2 : t.kind === "ship" ? 2.4 : t.kind === "base" ? (isVolatile ? 3.1 : 2.1) : t.kind === "jet" ? 1.5 : 1.4;
      explode(t.pos.clone().add(tA.set(0, t.kind === "ship" ? 8 : 4, 0)), size, big);
      if (isVolatile) {
        shock(t.pos.clone(), size * 5.2);
        explode(t.pos.clone().add(tA.set(14, 10, -10)), size * 0.72, 2.2);
        blast(t.pos, 110, 18);
      }
      if (t.kind === "jet") { slowT = Math.max(slowT, 0.55); spawnDebris(t.pos, 8, 64, t.vel); for (let i = 0; i < 10; i++) puff(t.pos, tA.set((Math.random() - 0.5) * 16, 6 + Math.random() * 12, (Math.random() - 0.5) * 16), 3.2, 18, 3.6, i < 4 ? 0xe4d0b0 : 0xd2c6b6); try { placeGift(t.redAce ? "moab" : pickGiftKind(), t.pos.clone().add(tA.set(0, 40, 0))); } catch { /* gift drop */ } }
      if (t.kind === "boss" || t.kind === "bossweapon") { slowT = Math.max(slowT, 0.55); }
      if (t.kind === "boss") {
        for (let i = 0; i < 6; i++) explode(t.pos.clone().add(tA.set((Math.random() - 0.5) * 80, Math.random() * 30, (Math.random() - 0.5) * 50)), 48, 2.2);
        try { navigator.vibrate?.([90, 40, 140, 50, 220, 40, 320]); } catch { /* iOS no-ops */ }
        haptics.pulse?.();
        events.toast?.("TROPHY - BOSS DOWN", "good");
        score += 2500;
      }
    }
    if (!byAlly) stats.kills[t.kind] = (stats.kills[t.kind] || 0) + 1;
    if (!byAlly) bumpSkill(t.kind === "jet" ? 0.05 : 0.03);
    if (tapTarget === t) { tapTarget = null; tapT = 0; }
    if (!byAlly) { combo = (elapsed - lastKillT < 4.5) ? combo + 1 : 1; lastKillT = elapsed; waveMaxCombo = Math.max(waveMaxCombo, combo); }
    if (!byAlly && (t.kind === "jet" || t.heli || t.redAce)) { waveKills++; try { offerWaveClear(false); } catch { /* ignore */ } }
    const aceBonus = t.redAce ? 4200 : 0;
    const pts = byAlly ? 0 : Math.round((t.kind === "boss" ? 1500 : t.kind === "bossweapon" ? 180 : POINTS[t.kind] || 50) * Math.min(4, 1 + (combo - 1) * 0.25)) + aceBonus;
    score += pts;

    if (!byAlly) {
      events.onPop?.(pts, combo, t.kind);
      try {
        const tag = killCallout(t.kind, t.redAce, combo, pts);
        const kind = t.redAce || combo >= 3 ? "ace" : combo === 2 ? "double" : "good";
        showComboHud(combo);
        showArcadeCallout(tag, kind);
        audio.killConfirm?.(t.redAce || combo >= 3 ? "ace" : combo === 2 ? "double" : "kill");
      } catch { /* ignore */ }
      if (t.redAce) {
        events.toast?.("ACE DOWN", "good");
        try { placeGift("overdrive", t.pos.clone().add(tA.set(18, 50, -12))); placeGift("shield", t.pos.clone().add(tA.set(-16, 46, 10))); } catch { /* ignore */ }
      }
    }
    if (t.kind !== "balloon" && t.kind !== "jet") { fires.push({ pos: t.pos.clone(), t: 0, life: 16 + Math.random() * 12, e: 0, big: t.kind === "ship" || (t.kind === "base" && t.sub === "fuel") ? 2 : 1 }); try { placeGift(pickGiftKind(), t.pos.clone().setY(Math.max(t.pos.y + 80, (player?.pos.y || 200)))); } catch { /* gift drop */ } }
    const qk = t.kind === "ship" && t.quota ? "jet" : t.kind;   // b32: enemy warships count in the enemy quota
    if (progress[qk] != null) {
      const o = L.objectives.find((x) => x.kind === qk);
      progress[qk] = Math.min(o.need, progress[qk] + 1);
      events.toast?.(byAlly ? `Ally got a ${(LABEL1[t.kind] || t.kind).toLowerCase()} ${progress[qk]}/${o.need}` : `${LABEL1[t.kind] || t.kind} ${progress[qk]}/${o.need}  +${pts}`);
    } else events.toast?.(byAlly ? `Ally got a ${(LABEL1[t.kind] || t.kind).toLowerCase()}` : `${LABEL1[t.kind] || t.kind}  +${pts}`);
    if (lockTarget === t) lockTarget = null;
    checkDone();
  }
  function enemiesAlive() {
    let n = 0;
    for (const t of targets) {
      if (!t.alive) continue;
      const k = t.kind;
      if (k === "jet" || k === "tank" || k === "flak" || k === "sam" || k === "ship" || k === "base" || k === "boss" || k === "bossweapon" || k === "infantry") n++;
    }
    return n;
  }
  function nextWave() {
    waveHold = false;
    waveN += 1;
    waveKills = 0; waveMaxCombo = 1; waveDmg0 = stats.damage || 0;
    const plan = wavePlan(waveN);
    if (jetSpawner) {
      jetSpawner.atOnce = Math.max(jetSpawner.atOnce, plan.atOnce);
      jetSpawner.remaining = Math.max(jetSpawner.remaining, plan.quota);
    }
    try { hideWaveBanner(); } catch { /* ignore */ }
    events.toast?.(plan.toast, "warn");
    try { showArcadeCallout(plan.toast, "warn"); } catch { /* ignore */ }
    if (player) {
      for (let i = 0; i < Math.min(3, plan.atOnce); i++) spawnJet(player.pos);
    }
    saveBestRun(score, waveN);
  }
  function offerWaveClear(landed) {
    if (waveHold || ended || crashing || !player) return null;
    if ((camCut && (camCut.kind === "moab" || camCut.kind === "bomb")) || moabFx.live() > 0) { waveClearPending = landed ? "land" : "air"; try { hideWaveBanner(); } catch { /* ignore */ } return null; }
    const plan = wavePlan(waveN);
    if (!landed && waveKills < plan.quota) return null;
    waveHold = true;
    const dmg = Math.max(0, (stats.damage || 0) - waveDmg0);
    const rank = rankForWave({ kills: Math.max(waveKills, landed ? 1 : 0), maxCombo: waveMaxCombo, damage: dmg, landed: !!landed });
    const bonus = plan.bonus + (landed ? 500 : 0);
    score += bonus;
    saveBestRun(score, waveN);
    try { audio.chime?.(); } catch { /* ignore */ }
    showWaveBanner({
      wave: waveN, rank, kills: waveKills, maxCombo: waveMaxCombo, score, bonus, landed: !!landed,
    }, () => nextWave());
    return { rank, bonus, wave: waveN };
  }
  function checkDone() {
    if (ended || !L) return;
    if (waveHold) return;
    const more = !!(jetSpawner && jetSpawner.remaining > 0);
    if (!more && enemiesAlive() === 0 && elapsed > 2.5) {
      if (!aceSpawned) { aceSpawned = true; spawnRedAce(); return; }
      if ((L.n || 0) % 5 === 0 && !bossSpawned) { bossSpawned = true; spawnBoss(); events.toast?.("BOSS INBOUND", "warn"); return; }
      finish("complete");
    }
  }
  function finish(reason) {
    if (ended) return;
    ended = true; running = false; audio.seeker?.(false); audio.rwrLock?.(false);
    const total = L.objectives.reduce((s, o) => s + o.need, 0);
    const got = L.objectives.reduce((s, o) => s + Math.min(o.need, progress[o.kind] || 0), 0);
    const frac = total ? got / total : 1;
    if (reason === "complete" && !endless) score += 150 + 50 * ((L && L.n) || 1);   // b24: survival bonus
    const perf = reason !== "complete" ? 0 : Math.max(1, Math.min(5, (stats.damage < 15 ? 5 : stats.damage < 40 ? 4 : stats.damage < 80 ? 3 : 2) - (lives < 2 ? 1 : 0)));
    const stars = perf;
    controls.setEnabled(false);
    events.onEnd?.({ reason, score, stars: Math.min(5, stars), boss: !!((L.n || 0) % 5 === 0), frac, stats: { ...stats }, progress: { ...progress }, timeLeft, elapsed, level: L, lives });
  }

  // ---------- weapons ----------
  function fireGun(dt) {
    gunCool -= dt;
    if (gunCool > 0) return;
    const cadence = rapidT > 0 ? 1 / 36 : 1 / 18;   // rapid-fire gift doubles the gun cadence
    gunCool = Math.max(gunCool, -cadence) + cadence;
    if (gunCool <= 0) gunCool = cadence;
    muzzleFlip = 1 - muzzleFlip;
    const origin = tA.set(0, -0.28, -8.1).applyMatrix4(plane.matrixWorld).clone(); // the cannon sits in the nose
    const dir = fwdFrom(player.yaw, player.pitch, V());
    // aim assist (7 degree cone)
    let best = null, bestA = (((L && L.n) || 1) <= 10 ? 0.30 : 0.20) + (assist ? 0.08 * ezv() : 0);
    for (const t of targets) {
      if (!t.alive) continue;
      tB.subVectors(t.pos, origin);
      const d = tB.length();
      if (d > 2600) continue;
      const a = tB.normalize().angleTo(dir);
      if (a < bestA) { bestA = a; best = t; }
    }
    if (best) {
      const tt = origin.distanceTo(best.pos) / 1250;
      tC.copy(best.pos).addScaledVector(best.vel, tt).sub(origin).normalize();
      dir.lerp(tC, ((L && L.n) || 1) <= 10 ? 0.92 : 0.78).normalize();
    }
    dir.x += (Math.random() - 0.5) * 0.0035; dir.y += (Math.random() - 0.5) * 0.0035;
    // b66: twin wing-root cannons fire alternately and converge on the aim point - the tracer streams read from the chase camera instead of hiding behind the canopy
    { const conv = V().copy(origin).addScaledVector(dir, 520); origin.copy(tA.set(muzzleFlip ? 1.55 : -1.55, -0.22, -7.4).applyMatrix4(plane.matrixWorld)); dir.subVectors(conv, origin).normalize(); }
    const v = dir.multiplyScalar(1250).add(player.vel);
    bullets.push({ p: origin, v, life: laserT > 0 ? 1.1 : 1.6, enemy: false, laser: laserT > 0, fxTravel: 0 });
    stats.shots++;
    audio.gun(craft);
    muzzle.visible = true; muzzle.position.set(0, craft === "chopper" ? -0.88 : -0.28 / 1.15, craft === "chopper" ? -4.05 : -8.6 / 1.15); muzzle.scale.setScalar((craft === "chopper" ? 1.15 : 0.30) + Math.random() * 0.18);
    muzzleL.visible = muzzleFlip === 0; muzzleR.visible = muzzleFlip === 1;
    muzzleL.scale.setScalar(0.28 + Math.random() * 0.12); muzzleR.scale.setScalar(0.28 + Math.random() * 0.12);
    if (craft === "chopper" || craft === "warbird") plane.userData.flashGun?.(true);
    combatFx.muzzle(plane, muzzleFlip ? 1.55 : -1.55, -0.22, -7.4, WS.kind === "std" ? 0xffb347 : WS.fx);
  }
  function fireRocket() {
    if (rocketCd > 0) return false;
    if (player.rockets <= 0) { if (emptyT <= 0) { emptyT = 0.5; audio.empty(); events.onEmpty?.("missile"); } return true; }
    const r = rockets.find((x) => !x.active);
    if (!r) return false;
    rocketCd = ROCKET_GAP;
    player.rockets--; stats.rockets++;
    const hi = hardIdx; hardIdx = (hardIdx + 1) % HARDPOINTS.length;
    const hp = HARDPOINTS[hi];
    const locked = !!(lockTarget && lockTarget.alive);
    const groundPick = selTgt && selTgt.alive && !selTgt.submerged && !GROUND_NO[selTgt.kind] ? selTgt : null;
    let aimT = locked ? lockTarget : (lockCand && lockCand.alive && lockTime > 0.18 ? lockCand : null);
    if (!aimT) {
      let bestScore = 1e9;
      const fw0 = fwdFrom(player.yaw, player.pitch, V());
      for (const t of targets) {
        if (!t.alive || t.submerged || t.kind === "ally" || t.friendly) continue;
        const d = t.pos.distanceTo(player.pos);
        if (d > 7200 || d < 40) continue;
        const a = fw0.angleTo(V().subVectors(t.pos, player.pos).normalize());
        if (a > 1.75 && d > 700) continue;
        const score = a * 700 + d * 0.18 + (t.kind === "jet" || t.heli ? -120 : 0) + (t === groundPick ? -40 : 0);
        if (score < bestScore) { bestScore = score; aimT = t; }
      }
    }
    if (!aimT) aimT = groundPick;
    const aim = aimT ? fwdFrom(player.yaw, player.pitch, V()).angleTo(V().subVectors(aimT.pos, player.pos).normalize()) : 1.2;
    const q = locked ? THREE.MathUtils.clamp(1 - aim / 0.4, 0.45, 1) : Math.min(0.3, lockTime * 0.3);
    const surface = !!(aimT && aimT.kind !== "jet" && !aimT.heli && aimT.kind !== "boss" && aimT.kind !== "bossweapon");
    r.active = true; r.life = surface ? 68 : 64; r.target = aimT || null; r.trail = 0; r.arm = surface ? 0.12 : 0.22; r.hp = hi; r.result = null; r.seen = false; r.lost = false;
    r.lockQ = surface ? 1 : q;
    r.hitChance = surface ? 0.98 : locked ? THREE.MathUtils.clamp(0.72 + 0.24 * q - Math.max(0, aim - 0.18) * 0.7, 0.55, 0.97) : THREE.MathUtils.clamp(0.28 + lockTime * 0.28 - aim * 0.08, 0.18, 0.62);
    r.seekerGood = !!(r.target) || surface || locked || !!(aimT && aim < 0.92) || Math.random() < r.hitChance; r.missAt = surface ? 30 : locked ? 18 : 160 + Math.random() * 120;
    r.p.copy(tA.set(hp[0], hp[1] - 0.2, hp[2]).applyMatrix4(plane.matrixWorld));
    const fw = fwdFrom(player.yaw, player.pitch, V());
    const side = hp[0] < 0 ? -1 : 1;
    const launchRight = V(1, 0, 0).applyQuaternion(player.q);
    r.age = 0; r.side = side; r.steerOn = false; r.missDrift = 0;
    r.launchDist = r.target ? r.p.distanceTo(r.target.pos) : 1800;
    r.v.copy(fw).multiplyScalar(player.speed + 115);
    r.v.addScaledVector(launchRight, side * 7);
    r.v.y -= 5; // brief separation from the rail before motor ignition
    r.o.visible = true;
    if (r.motor) { r.motor.visible = true; r.motor.material.opacity = 0.95; }
    const mm = plane.userData.hardMissiles?.[hi]; if (mm) { mm.visible = false; hpReload[hi] = 2.4; }
    try { plane.userData.fireSideMissile?.(hi); } catch { /* ignore */ }
    combatFx.launch(r);
    watchWeapon(r, "MSL " + (hi + 1));
    audio.rocket();
    return true;
  }
  // b23: ground-target selection. Nearest is automatic; the TGT rocker (or a tap on a target) picks another one without firing.
  let selTgt = null, tgtFlash = 0;
  const GROUND_NO = { boss:1, bossweapon:1, jet: 1, drone: 1, ally: 1, balloon: 1 };
  function groundList() {
    const l = [];
    for (const t of targets) { if (!t.alive || GROUND_NO[t.kind] || t.submerged) continue; const d = t.pos.distanceTo(player.pos); if (d > 5200 || d < 60) continue; l.push([d, t]); }
    l.sort((a, b) => a[0] - b[0]);
    return l.map((x) => x[1]);
  }
  const KIND_NAME = { heli: "CHOPPER", tank: "TANK", jeep: "TANK", flak: "FLAK", sam: "SAM", base: "BASE", jet: "JET", ship: "SHIP", sub: "SUB", drone: "DRONE" };
  const kindName = (t) => (t.heli ? "CHOPPER" : t.kind === "ship" && t.sea === "sub" ? "SUB" : KIND_NAME[t.kind] || String(t.kind).toUpperCase());
  function cycleTgt(dir) {
    if (!player || crashing || ops) return;
    const all = targets.filter((t) => t.alive && !t.submerged && t.kind !== "ally" && t.kind !== "balloon" && t.pos.distanceTo(player.pos) < 7200);
    const air = all.filter((t) => t.kind === "jet" || t.heli || t.kind === "drone" || t.kind === "boss");
    const pool = air.length ? air : all;
    const fw = fwdFrom(player.yaw, player.pitch, tD);
    const onScreen = (t) => {
      if (!camera) return false;
      tC.copy(t.pos).project(camera);
      return tC.z > -1 && tC.z < 1 && Math.abs(tC.x) < 1.28 && Math.abs(tC.y) < 1.08;
    };
    const nearby = pool.filter((t) => onScreen(t) || t.pos.distanceTo(player.pos) < 3200);
    const visible = nearby.length ? nearby : pool;
    const cur = lockTarget?.alive ? lockTarget : lockCand?.alive ? lockCand : tapTarget?.alive ? tapTarget : selTgt;
    const ranked = visible.slice().sort((a, b) => {
      tC.copy(a.pos).project(camera); const ax = tC.x, ay = tC.y;
      tC.copy(b.pos).project(camera);
      return (ax - tC.x) || (ay - tC.y);
    });
    const others = ranked.filter((t) => t !== cur);
    if (!others.length) { events.toast?.("NO OTHER TARGET", "warn"); audio.empty?.(); return; }
    const step = dir < 0 ? -1 : 1;
    let i = ranked.findIndex((t) => t === cur);
    const t = i < 0 ? others[0] : ranked[(i + step + ranked.length) % ranked.length];
    if (t === cur) { events.toast?.("NO OTHER TARGET", "warn"); audio.empty?.(); return; }
    if (!GROUND_NO[t.kind]) selTgt = t;
    tapTarget = t; tapT = 5.6;
    lockTarget = null; lockCand = t; lockTime = 0.02; audio.seeker?.(true); tgtFlash = 1.2;
    audio.tgtSwitch?.(); haptics.pulse?.();
    events.toast?.(`TGT ${kindName(t)} ${Math.round(t.pos.distanceTo(player.pos))} M`, t.kind === "jet" || t.kind === "heli" ? "bad" : "warn");
  }
  function tapSelect(x, y) {
    if (!player || crashing || !camera) return false;
    let best = null, bd = 110;
    for (const t of targets) {
      if (!t.alive || t.submerged) continue;
      tC.copy(t.pos).project(camera); if (tC.z > 1 || tC.z < -1) continue;
      const sx = (tC.x * 0.5 + 0.5) * innerWidth, sy = (0.5 - tC.y * 0.5) * innerHeight, d = Math.hypot(sx - x, sy - y);
      if (d < bd) { bd = d; best = t; }
    }
    if (!best) return false;
    if (!GROUND_NO[best.kind]) { selTgt = best; tgtFlash = 1.2; }
    tapTarget = best; tapT = 8;
    lockTarget = null; lockCand = best; lockTime = 0; audio.seeker?.(true);
    events.toast?.(`${kindName(best)} selected`);
    return true;
  }
  function pickBombLock(cc) {
    if (selTgt && (!selTgt.alive || selTgt.submerged || bombs.some((b) => b.active && b.target === selTgt) || selTgt.pos.distanceTo(player.pos) > 7200)) selTgt = null;
    if (selTgt) return selTgt;
    const fw = fwdFrom(player.yaw, player.pitch, tD); let best = null, bs = 1e9, nearAny = null, nearD = 1e9;
    for (const t of targets) {
      if (!t.alive || GROUND_NO[t.kind] || t.submerged) continue;
      if (bombs.some((b) => b.active && b.target === t)) continue;
      tB.subVectors(t.pos, player.pos); const d = tB.length(); if (d > 7500 || d < 60) continue;
      if (d < nearD) { nearD = d; nearAny = t; }
      const ang = tB.normalize().angleTo(fw);
      if (ang > 2.2) continue;
      const sc = d * (1 + ang * 0.55) * (t === bombLock ? 0.5 : 1);
      if (sc < bs) { bs = sc; best = t; }
    }
    // b72: almost always keep orange ground target locked on nearest alive target if one exists nearby
    return best || (nearD < 6000 ? nearAny : null);
  }
  function dropMoab() {
    if (moabs <= 0 || moabCd > 0) { if (moabs <= 0) events.toast?.("NO MOAB"); return false; }
    moabs--; moabCd = 0.45;
    const b = bombs.find((x) => !x.active) || bombs[0];
    b.active = true; b.life = 20; b.moab = true; b.result = null; b.target = null; b.freeT = 0.7;
    plane.updateMatrixWorld(true);
    { const down = tA.set(0, -1, 0).applyQuaternion(plane.quaternion); const nose = tB.set(0, 0, -1).applyQuaternion(plane.quaternion); b.p.copy(plane.position).addScaledVector(down, 2.55).addScaledVector(nose, -0.2); }
    b.v.copy(player.vel).multiplyScalar(0.96);
    b.v.y -= 22;
    b.o.visible = true; b.o.scale.setScalar(0.54);
    b.model.visible = true; b.glow.visible = false; b.core.visible = false;
    b.o.position.copy(b.p);
    watchWeapon(b, "BOMB");
    audio.bombRelease(); events.toast?.("MOAB AWAY", "bad");
    return true;
  }
  function armShield() {
    if (shields <= 0 || shieldT > 0) { if (shields <= 0) events.toast?.("NO SHIELD"); return false; }
    shields--; shieldT = 5; shieldFade = 1; events.toast?.("ENERGY SHIELD", "good"); audio.say?.("shield");
    try { audio.shieldOn?.(); } catch { /* ignore */ }
    return true;
  }
  let shields = 1, giftGot = 0, giftLine = false;
  const GIFT_COL = { bomb: 0x4a5058, bombs: 0x4a5058, missile: 0xb44cff, shield: 0x2eb6ff, health: 0xff2a2a, fuel: 0x1dff78, flares: 0xff8a18, moab: 0xff8a18, cash: 0xffd24a, life: 0xf4f8fc, overdrive: 0x3ce8ff, stealth: 0x2a2468, wingman: 0x7dffc8, rapid: 0xd41838, emp: 0x1ad4c8 };
  const GIFT_MARK = { health: "+", fuel: "fuel", flares: "flares", shield: "shield", moab: "nuke", missile: "missile", bomb: "bomb", cash: "$", life: "1UP", overdrive: "OD", stealth: "STL", wingman: "WM", rapid: "RF", emp: "EMP" };
  const GIFT_RARE = ["flares", "shield", "missile", "bomb", "moab", "cash", "overdrive", "stealth", "wingman", "rapid", "emp"];
  const GIFT_POOL = ["health", "fuel", ...GIFT_RARE, "life"];
  const GIFT_BTN = { missile: ".w-msl", bomb: ".w-bomb", bombs: ".w-bomb", shield: "#btn-shield", health: ".hull-row", fuel: "#fuel-dial", flares: ".a-flare", moab: "#btn-moab", cash: ".score-pill", life: "#hud-lives" };
  function pickGiftKind() {
    const r = Math.random();
    if (r < 0.34) return "fuel";
    if (r < 0.62) return "health";
    if (r < 0.655) return "life";
    return GIFT_RARE[Math.floor(Math.random() * GIFT_RARE.length)];
  }
  function giftMesh(kind, worth) {
    const col = kind === "cash" ? (worth >= 5000 ? 0xfff6c0 : worth >= 2000 ? 0xffc24a : worth >= 1000 ? 0xffd35a : 0xf0e0a0) : (GIFT_COL[kind] || 0xfff2c4);
    return createGiftObject(kind === "bombs" ? "bomb" : kind, { color: col });
  }
  function placeGift(kind, p, worth) {
    const mesh = giftMesh(kind, worth);
    mesh.position.copy(p); scene.add(mesh);
    try { addGiftShaft(mesh); } catch { /* ignore */ }
    prizes.push({ kind, p, mesh, t: Math.random() * 4, worth: worth || 0, col: mesh.userData.col });
  }
  function giftAhead(i) {
    const o = player ? player : { pos: center, yaw: 0 };
    const p = corridorGiftPoint(o, groundAt, i);
    return new THREE.Vector3(p.x, p.y, p.z);
  }
  function giftScatter() {
    return giftAhead(prizes.length + Math.floor(Math.random() * 4));
  }
  function scatterGifts() {
    for (const z of prizes) scene.remove(z.mesh);
    prizes.length = 0;
    giftLine = true;
    let placed = 0;
    const cn = countTargets();
    const busy = (cn.gnd || 0) + (cn.sea || 0) >= 6;
    for (let i = 0; i < 8; i++) {
      let kind = i < 2 ? "fuel" : i < 4 ? "health" : (busy && i === 4 ? "moab" : pickGiftKind());
      if (kind === "life" && prizes.some((z) => z.kind === "life")) kind = "cash";
      try {
        placeGift(kind, giftScatter(), kind === "cash" ? cashWorth() : 0);
        placed++;
      } catch (e) { console.warn("gift", e); }
    }
    ensureFuelGifts(3);
    if (!placed) console.warn("gifts: none spawned");
    prizeT = 12 + Math.random() * 6;
  }
  function fuelGiftCount() { return prizes.filter((z) => z.kind === "fuel" && !z.popping).length; }
  function ensureFuelGifts(min) {
    let n = fuelGiftCount();
    let guard = 0;
    while (n < min && prizes.length < 9 && guard++ < 8) {
      try { placeGift("fuel", giftScatter()); n++; } catch (e) { console.warn("gift", e); break; }
    }
  }
  function cashWorth() { const r = Math.random(); return r < 0.46 ? 500 : r < 0.76 ? 1000 : r < 0.93 ? 2000 : 5000; }
  function spawnPrize() {
    if (!player || prizes.length >= 16) return;
    let kind = fuelGiftCount() < 3 || fuelV < 0.5 ? "fuel" : pickGiftKind();
    if (kind === "life" && (lives >= LIVES_MAX || prizes.some((z) => z.kind === "life"))) kind = "cash";
    try { placeGift(kind, giftScatter(), kind === "cash" ? cashWorth() : 0); } catch (e) { console.warn("gift", e); }
  }
  function flashGift(kind) {
    const el = document.querySelector(GIFT_BTN[kind] || ".w-msl");
    if (!el) return;
    el.classList.remove("gift-flash");
    void el.offsetWidth;
    el.classList.add("gift-flash");
  }
  function collectGift(z) {
    if (z.popping) return;
    z.popping = true;
    z.pop = 0.34;
    giftGot++;
    if (z.kind === "moab") { moabs = Math.min(3, moabs + 1); events.toast?.("MOAB +1", "good"); }
    else if (z.kind === "shield") { shields = Math.min(3, shields + 1); events.toast?.("SHIELD +1 - TAP SHIELD", "good"); }   // b71: a shield gift only adds a charge; the shield turns on ONLY from the shield button
    else if (z.kind === "missile") { player.rockets = MSL_MAX; events.toast?.("20 MISSILES", "good"); }
    else if (z.kind === "bomb" || z.kind === "bombs") { player.bombs = RACK; events.toast?.("BOMBS", "good"); }
    else if (z.kind === "fuel") { fuelV = 1; events.toast?.("FUEL", "good"); }
    else if (z.kind === "flares") { player.flares = Math.min(24, (player.flares || 0) + 8); events.toast?.("FLARES +8", "good"); }
    else if (z.kind === "health") { player.hp = Math.min(100, player.hp + 50); events.toast?.("REPAIR", "good"); }
    else if (z.kind === "life") { lives = Math.min(LIVES_MAX, lives + 1); events.toast?.("EXTRA LIFE", "good"); }
    else if (z.kind === "cash") { const w = z.worth || 500; score += w; events.toast?.("+" + w, "good"); }
    else if (z.kind === "overdrive") { overdriveT = 15; events.toast?.("OVERDRIVE 15s", "good"); }
    else if (z.kind === "stealth") { stealthT = 12; events.toast?.("STEALTH 12s", "good"); }
    else if (z.kind === "wingman") { wingmanT = 20; spawnWingman(); events.toast?.("WINGMAN 20s", "good"); }
    else if (z.kind === "rapid") { rapidT = 15; events.toast?.("RAPID FIRE 15s", "good"); }
    else if (z.kind === "emp") { empPulse(); events.toast?.("EMP", "good"); }
    else { score += 1000; events.toast?.("+1000", "good"); }
    audio.gift?.();
    flashGift(z.kind);
    try { showArcadeCallout("SUPPLY ACQUIRED", "good"); } catch { /* ignore */ }
  }
  function retireGift(z) {
    const m = z.mesh; if (!m) return;
    scene.remove(m);
    m.traverse((o) => {
      if (!o.material) return;
      if (o.userData.ownMat) { o.material.map?.dispose(); o.material.dispose(); }
      else if (o.material.userData && o.material.userData.own) o.material.dispose();
    });
  }
  function spawnWingman() {
    if (!player || (wingAlly && wingAlly.alive)) return;
    const p = player.pos.clone();
    p.x += 90; p.y += 10; p.z += 36;
    try { wingAlly = addAlly("jet", createAllyJet(), p, { slot: 1.2, speed: 200, giftWing: true }); } catch (e) { console.warn("wingman", e); }
  }
  function clearWingman() {
    if (!wingAlly) return;
    wingAlly.alive = false;
    if (wingAlly.obj) { wingAlly.obj.visible = false; scene.remove(wingAlly.obj); }
    const i = allies.indexOf(wingAlly);
    if (i >= 0) allies.splice(i, 1);
    wingAlly = null;
  }
  function empPulse() {
    if (!player) return;
    for (const m of missiles) {
      if (m.active && m.enemy && m.p.distanceTo(player.pos) < 1800) { m.active = false; m.o.visible = false; }
    }
    for (const t of targets) if (t.alive && t.pos.distanceTo(player.pos) < 1800) t.elk = 0;
    lockCand = null;
  }
  function cloakPlane(on) {
    if (!plane) return;
    plane.traverse((o) => {
      if (!o.isMesh || !o.material || o.userData.shieldPart) return;
      if (!o.userData.cloakCloned) {
        o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
        o.userData.cloakCloned = true;
      }
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.blending === THREE.AdditiveBlending) continue;
        if (m.userData.st0 == null) m.userData.st0 = { transparent: !!m.transparent, opacity: m.opacity == null ? 1 : m.opacity, depthWrite: m.depthWrite !== false, emissive: m.emissive ? m.emissive.getHex() : null, ei: m.emissiveIntensity, col: m.color ? m.color.getHex() : null, clearcoat: m.clearcoat, env: m.envMapIntensity };
        if (on) { m.transparent = true; m.opacity = 0.43; m.depthWrite = false; if (m.clearcoat != null) m.clearcoat = 0.35; if (m.envMapIntensity != null) m.envMapIntensity = 0.55; if (m.color && m.userData.st0.col != null) { m.color.setHex(m.userData.st0.col); } if (m.emissive) { m.emissive.setHex(0x1a6aaa); m.emissiveIntensity = 0.08; } }
        else { m.transparent = m.userData.st0.transparent; m.opacity = m.userData.st0.opacity; m.depthWrite = m.userData.st0.depthWrite; if (m.clearcoat != null && m.userData.st0.clearcoat != null) m.clearcoat = m.userData.st0.clearcoat; if (m.envMapIntensity != null && m.userData.st0.env != null) m.envMapIntensity = m.userData.st0.env; if (m.color && m.userData.st0.col != null) m.color.setHex(m.userData.st0.col); if (m.emissive && m.userData.st0.emissive != null) { m.emissive.setHex(m.userData.st0.emissive); m.emissiveIntensity = m.userData.st0.ei; } }
        m.needsUpdate = true;
      }
    });
    if (on && !stealthFx) {
      const g = new THREE.Group();
      const n = 28, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        pos[i * 3] = (Math.random() - 0.5) * (i < 12 ? 11.4 : 2.8);
        pos[i * 3 + 1] = (Math.random() - 0.5) * 1.55;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 16.4;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const sparkMap = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"); const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(170,230,255,0.85)"); g.addColorStop(1, "rgba(80,180,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t; })();
      const mat = new THREE.PointsMaterial({ map: sparkMap, color: 0x7ae4ff, size: 1.15, transparent: true, opacity: 0.95, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      pts.renderOrder = 8;
      g.add(pts);
      for (let i = 0; i < 16; i++) {
        const sp = glowSprite(0x6ad8ff, 0.85, 0.95);
        sp.position.set((Math.random() - 0.5) * (i < 8 ? 10.6 : 2.4), (Math.random() - 0.45) * 1.25, (Math.random() - 0.5) * 15.2);
        sp.renderOrder = 9;
        g.add(sp);
      }
      plane.add(g);
      stealthFx = { g, pts, mat };
    }
    if (stealthFx) stealthFx.g.visible = !!on;
    stealthOn = !!on;
    if (!on) dimStealthBurn(false);
  }
  function dimStealthBurn(on = true) {
    if (!plane) return;
    plane.traverse((o) => {
      if (!o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m || m.blending !== THREE.AdditiveBlending) continue;
        if (m.userData.cloakOp == null) m.userData.cloakOp = m.opacity;
        m.opacity = on ? Math.min(m.userData.cloakOp, 0.08) : m.userData.cloakOp;
      }
    });
  }
  function tickStealthFx() {
    const on = stealthT > 0 && !!plane && !crashing;
    if (on !== stealthOn) cloakPlane(on);
    else if (on) { cloakPlane(true); dimStealthBurn(true); }
    if (!on || !stealthFx) return;
    const attr = stealthFx.pts.geometry.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      if (Math.random() < 0.18) {
        attr.setXYZ(i, (Math.random() - 0.5) * (i < 12 ? 11.2 : 2.6), (Math.random() - 0.5) * 1.45, (Math.random() - 0.5) * 16.2);
      }
    }
    attr.needsUpdate = true;
    stealthFx.mat.opacity = 0.62 + Math.random() * 0.32;
    stealthFx.mat.size = 1.02 + Math.random() * 0.28;
  }
  function tickSpecial(dt) {
    shieldT = Math.max(0, shieldT - dt); laserT = Math.max(0, laserT - dt);
    overdriveT = Math.max(0, overdriveT - dt); stealthT = Math.max(0, stealthT - dt);
    wingmanT = Math.max(0, wingmanT - dt); rapidT = Math.max(0, rapidT - dt);
    if (wingmanT <= 0) clearWingman();
    tickStealthFx();
    const hold = ops && ["load", "ready", "reload", "app", "final", "rollout", "turn"].includes(ops.mode);
    if (!hold && !crashing && !ended && player) {
      let nearAhead = 0;
      const fwG = fwdFrom(player.yaw, 0, tD);
      for (const z of prizes) {
        tB.subVectors(z.p, player.pos); const d = tB.length();
        if (d < 1600 && tB.dot(fwG) > 0) nearAhead++;
      }
      prizeT -= dt;
      if (fuelGiftCount() < 2) ensureFuelGifts(fuelV < 0.4 ? 3 : 2);
      if (prizeT <= 0 && prizes.length < 8) {
        prizeT = 12 + Math.random() * 6;
        const cn = countTargets();
        const busy = (cn.gnd || 0) + (cn.sea || 0) >= 6;
        const wantFuel = fuelGiftCount() < 3 || fuelV < 0.55 || Math.random() < 0.28;
        const k = wantFuel ? "fuel" : (player.hp < 70 ? "health" : (busy && Math.random() < 0.34 ? "moab" : pickGiftKind()));
        placeGift(k === "life" && (lives >= LIVES_MAX || prizes.some((z) => z.kind === "life")) ? "cash" : k, giftScatter(), k === "cash" ? cashWorth() : 0);
      }
    }
    for (let i = prizes.length - 1; i >= 0; i--) {
      const z = prizes[i]; z.t += dt;
      if (z.popping) {
        z.pop -= dt;
        const k = THREE.MathUtils.clamp(1 - z.pop / 0.34, 0, 1);
        z.mesh.scale.setScalar(1 + k * 1.45);
        z.mesh.traverse((o) => {
          const mat = o.material;
          if (mat && mat.userData && mat.userData.baseOp != null) { mat.opacity = mat.userData.baseOp * (1 - k); if (mat.uniforms && mat.uniforms.uOpacity) mat.uniforms.uOpacity.value = mat.userData.baseOp * (1 - k); }
        });
        z.mesh.position.copy(z.p);
        if (z.pop <= 0) { retireGift(z); prizes.splice(i, 1); }
        continue;
      }
      if (player) {
        const d = z.p.distanceTo(player.pos);
        const flyY = Math.max(groundAt(z.p.x, z.p.z) + 48, player.pos.y);
        z.p.y += (flyY - z.p.y) * Math.min(1, dt * 4.2);
        if (d < 36) { collectGift(z); continue; }
      }
      z.mesh.position.copy(z.p);
      z.mesh.position.y += Math.sin(z.t * 1.6) * 1.4;
      const shell = z.mesh.userData.shell;
      if (shell) shell.rotation.y += dt * 0.28;
      try { faceGiftCamera(z.mesh, camera); tickGiftShaft(z.mesh, z.t); } catch { /* emblem stays readable */ }
    }
    tickShieldFx(dt);
  }
  function tickShieldFx(dt = 0.016) {
    if (!plane) return;
    if (shieldFx && shieldFx.g.parent !== plane) shieldFx = null;
    if (shieldT > 0) shieldFade = 1;
    else if (shieldFade > 0) shieldFade = Math.max(0, shieldFade - dt / 0.48);
    if (shieldT <= 0 && shieldFade <= 0.01) { if (shieldFx) shieldFx.g.visible = false; return; }
    if (!shieldFx) {
      const g = new THREE.Group();
      const shMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
        blending: THREE.NormalBlending,
        toneMapped: false,
        uniforms: {
          uTime: { value: 0 }, uCam: { value: new THREE.Vector3() },
          uPulse: { value: 1 }, uFade: { value: 1 },
        },
        vertexShader: `
          varying vec3 vN; varying vec3 vWP; varying vec3 vL;
          void main(){
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWP = wp.xyz; vL = position; vN = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }`,
        fragmentShader: `
          uniform float uTime; uniform vec3 uCam; uniform float uPulse; uniform float uFade;
          varying vec3 vN; varying vec3 vWP; varying vec3 vL;
          float hexDist(vec2 p){
            p = abs(p);
            return max(p.x * 0.866025 + p.y * 0.5, p.y);
          }
          void main(){
            vec3 N = normalize(vN);
            vec3 V = normalize(uCam - vWP);
            float ndv = abs(dot(N, V));
            float fres = pow(1.0 - ndv, 3.15);
            vec3 n = normalize(vL);
            float lon = atan(n.z, n.x) + uTime * 0.18;
            float lat = asin(clamp(n.y, -1.0, 1.0));
            vec2 hp = vec2(lon * 2.45, lat * 3.25);
            vec2 cell = hp * 2.25;
            vec2 f = fract(cell) - 0.5;
            float hd = hexDist(f);
            float hex = smoothstep(0.48, 0.36, hd) * (1.0 - smoothstep(0.36, 0.24, hd));
            float scan = 0.5 + 0.5 * sin(lat * 18.0 - uTime * 3.4);
            float hexMask = hex * (0.05 + 0.95 * fres);
            vec3 cyan = vec3(0.10, 0.86, 1.18);
            vec3 ice = vec3(0.42, 0.98, 1.28);
            vec3 col = mix(cyan, ice, fres * 0.82 + hexMask * 0.18);
            col += ice * hexMask * 0.72;
            col += ice * scan * fres * 0.08;
            float alpha = mix(0.09, 0.82, fres);
            alpha += hexMask * 0.06;
            alpha *= uPulse * uFade;
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
          }`,
      });
      const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(8.6, 3), shMat);
      dome.scale.set(1.18, 0.78, 1.42);
      dome.userData.shieldPart = true;
      dome.frustumCulled = false;
      dome.renderOrder = 8;
      const rim = new THREE.Mesh(
        new THREE.IcosahedronGeometry(8.85, 3),
        new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, side: THREE.BackSide, fog: false,
          blending: THREE.AdditiveBlending, toneMapped: false,
          uniforms: { uCam: { value: new THREE.Vector3() }, uFade: { value: 1 } },
          vertexShader: `
            varying vec3 vN; varying vec3 vWP;
            void main(){
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
              gl_Position = projectionMatrix * viewMatrix * wp;
            }`,
          fragmentShader: `
            uniform vec3 uCam; uniform float uFade;
            varying vec3 vN; varying vec3 vWP;
            void main(){
              vec3 N = normalize(vN);
              vec3 V = normalize(uCam - vWP);
              float fres = pow(1.0 - abs(dot(N, V)), 2.6);
              vec3 col = vec3(0.35, 0.95, 1.25);
              gl_FragColor = vec4(col, fres * 0.72 * uFade);
            }`,
        }),
      );
      rim.scale.copy(dome.scale);
      rim.userData.shieldPart = true;
      rim.frustumCulled = false;
      g.add(dome, rim);
      g.userData.shieldPart = true;
      g.frustumCulled = false;
      plane.add(g);
      shieldFx = { g, dome, rim, mat: shMat, rimMat: rim.material };
    }
    const pulse = 0.86 + 0.14 * Math.sin(performance.now() * 0.0064);
    const fade = Math.max(0, Math.min(1, shieldFade));
    shieldFx.g.visible = fade > 0.01;
    shieldFx.g.scale.setScalar(1 + 0.035 * Math.sin(performance.now() * 0.0052));
    if (shieldFx.mat?.uniforms) {
      shieldFx.mat.uniforms.uTime.value = performance.now() * 0.001;
      shieldFx.mat.uniforms.uCam.value.copy(camera.position);
      shieldFx.mat.uniforms.uPulse.value = pulse;
      shieldFx.mat.uniforms.uFade.value = fade;
    }
    if (shieldFx.rimMat?.uniforms) {
      shieldFx.rimMat.uniforms.uCam.value.copy(camera.position);
      shieldFx.rimMat.uniforms.uFade.value = fade * pulse;
    } else if (shieldFx.rim?.material && shieldFx.rim.material.opacity != null) {
      shieldFx.rim.material.opacity = 0.04 + 0.06 * pulse * fade;
    }
  }
  function landCombat(dt) {
    const allowed = L.weapons;
    if (controls.gunHeld() && allowed.includes("gun") && !overheated) { fireGun(dt); heat = Math.min(1, heat + dt / HEAT_UP); }
    else heat = Math.max(0, heat - dt / HEAT_DOWN);
    if (controls.consumeRocket() && allowed.includes("rocket")) fireRocket();
    if (controls.consumeBomb() && allowed.includes("bomb")) dropBomb();
    if (controls.consumeFlare && controls.consumeFlare() && player.flares > 0 && elapsed - flareAt > 0.45) deployFlares(null, true);
  }
  function dropBomb() {
    if (bombCd > 0) return false;
    if (player.bombs <= 0) { if (emptyT <= 0) { emptyT = 0.5; audio.empty(); events.onEmpty?.("bomb"); } return true; }
    const b = bombs.find((x) => !x.active) || bombs.reduce((a, c) => (c.life < a.life ? c : a), bombs[0]);   // b26: never refuse a drop because the pool is busy
    bombCd = BOMB_GAP;
    player.bombs--; stats.bombs++;
    b.active = true; b.life = 30; b.result = null; b.moab = false; b.freeT = 0.72; b.o.scale.setScalar(0.46);
    b.model.visible = true; b.glow.visible = false; b.core.visible = false;
    plane.updateMatrixWorld(true);
    { const down = tA.set(0, -1, 0).applyQuaternion(plane.quaternion); const nose = tB.set(0, 0, -1).applyQuaternion(plane.quaternion); b.p.copy(plane.position).addScaledVector(down, 2.55).addScaledVector(nose, -0.15); }
    b.v.copy(player.vel).multiplyScalar(0.98);
    b.v.y -= 22;
    // guided: lock the target under the nose (or the current ground lock)
    const groundLocked = !!(lockTarget && lockTarget.alive && !GROUND_NO[lockTarget.kind]);
    let bt = (bombLock && bombLock.alive) ? bombLock : (groundLocked ? lockTarget : null);
    let guide = bt ? 1 : 0;
    bombLock = null;
    b.target = guide > 0 ? bt : null;
    b.guide = guide;
    b.o.visible = true;
    watchWeapon(b, "BOMB");
    b.o.position.copy(b.p);
    audio.bombRelease(); events.toast?.("BOMB AWAY");
    puff(b.p, tB.set(0, 1.2, 0), 0.4, 1.6, 0.45, 0xd8d4cc);
    return true;
  }
  function blast(p, radius, dmg) {
    for (const a of allies) {
      if (!a.alive) continue;
      const d = a.pos.distanceTo(p) - a.radius;
      if (d < radius) friendlyHit(a, dmg * (d < radius * 0.4 ? 1 : 0.55), dmg > 20 ? 300 : 150);
    }
    for (const t of targets) {
      if (!t.alive) continue;
      const d = t.pos.distanceTo(p) - t.radius;
      if (d < radius) damageTarget(t, dmg * (d < radius * 0.4 ? 1 : 0.55), "blast");
    }
  }
  function launchSam(site, from) {
    if (landing || (ops && (ops.mode === "rollout" || ops.mode === "turn"))) return;
    if (!player) return;
    const nose = fwdFrom(player.yaw, player.pitch, tC);
    const shot = frontalMissile(
      { x: site.pos.x, y: site.pos.y, z: site.pos.z },
      { x: player.pos.x, y: player.pos.y, z: player.pos.z, fx: nose.x, fy: nose.y, fz: nose.z }
    );
    if (!shot) return;
    const m = missiles.find((x) => !x.active);
    if (!m) return;
    m.active = true; m.enemy = true; m.life = 14; m.decoy = null;
    m.p.set(shot.x, shot.y, shot.z);
    m.v.set(shot.vx, shot.vy, shot.vz);
    m.o.visible = true;
    m.o.scale.setScalar(1.62);
    if (elapsed - (launchSam.said || 0) > 2.2) { launchSam.said = elapsed; audio.warn(); setAlert("MISSILE INCOMING", 1.6); }
    for (let i = 0; i < 4; i++) puff(tA.copy(m.p), tB.set((Math.random() - 0.5) * 8, from === "jet" ? 0 : 2 + Math.random() * 5, (Math.random() - 0.5) * 8), from === "jet" ? 1.6 : 3.2, from === "jet" ? 4.2 : 8.4, 2.4, 0xe4e2dc);
    fx(m.p, null, from === "jet" ? 6 : 14, 1, 0.25, 0xffd890, 0, 0);
  }
  // ---------- automatic defensive flares: bright magnesium flares fan out in an angel-wing pattern and decoy incoming missiles ----------
  let flareAt = -9, flareRegen = 0;
  const flares = [], FLARE_MAX = 12;
  let flareTex = null;
  function flareSprite() {
    if (!flareTex) {
      const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.18, "rgba(255,248,215,1)"); g.addColorStop(0.42, "rgba(255,170,60,0.85)"); g.addColorStop(0.75, "rgba(255,110,20,0.25)"); g.addColorStop(1, "rgba(255,90,10,0)");
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); flareTex = new THREE.CanvasTexture(c); flareTex.colorSpace = THREE.SRGBColorSpace;
    }
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.95, depthWrite: false, fog: false });
    const sp = new THREE.Mesh(new THREE.SphereGeometry(1.35, 8, 6), mat);
    sp.userData.flareMesh = true;
    return sp;
  }
  const FLARE_SMOKE = { life: 3.2, w0: 0.5, w1: 3.2, r: 0.8, g: 0.81, b: 0.84, a: 0.8, rise: 0.4, spread: 0.3, fade: 1.2 };
  const FLARE_FIRE = { life: 0.4, w0: 1.1, w1: 0.15, r: 1, g: 0.62, b: 0.18, a: 0.95, fade: 0.9 };
  // decoy success per burst: ~95% on level 1, ~90% on level 10, easing down to ~60% on later levels
  const flareOk = () => Math.max(0.78, 0.96 - ((L.n || 1) - 1) * 0.012);
  function flareFan(pos, vel, fwd, pairs) {
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), fresh = [];
    for (const side of [-1, 1]) for (let k = 0; k < pairs; k++) {
      const spr = flareSprite(); scene.add(spr);
      const f = { p: pos.clone().addScaledVector(fwd, -8.5).addScaledVector(right, side * (1.6 + k * 0.55)).add(new THREE.Vector3(0, -1.1, 0)), v: vel.clone().multiplyScalar(0.72).addScaledVector(fwd, -18 - k * 4).addScaledVector(right, side * (11 + k * 6)), life: 4.2, max: 4.2, spr, rb: rbStart(FLARE_SMOKE), rf: rbStart(FLARE_FIRE) };
      f.v.y -= 7 + k * 3.5;
      flares.push(f); fresh.push(f);
    }
    return fresh;
  }
  function deployFlares(m, manual) {
    flareAt = elapsed; player.flares = Math.max(0, player.flares - 1);
    const fwd = fwdFrom(player.yaw, player.pitch, tD).clone();
    const fresh = flareFan(player.pos, player.vel, fwd, 3);
    setTimeout(() => { if (player && !crashing) flareFan(player.pos, player.vel, fwdFrom(player.yaw, player.pitch, tD).clone(), 3); }, 120);
    audio.flare(); events.toast?.("Flares!");
    const turnAway = Math.abs(controls.stick.roll) > 0.35 || Math.abs(player.bank) > 0.4;
    const cand = m ? [m] : missiles.filter((x) => x.active && !x.decoy && x.p.distanceTo(player.pos) < 2200);
    for (const mm of cand) if (!mm.decoy && Math.random() < Math.min(0.99, flareOk() * (turnAway ? 1.08 : 1))) { let b = null, bd = 1e9; for (const f of fresh) { const d = f.p.distanceTo(mm.p); if (d < bd) { bd = d; b = f; } } mm.decoy = b; }
  }
  // enemy jets also pop flares: a fan behind the jet, and the incoming missile may chase one of them instead
  function enemyFlares(t, r) {
    fwdFrom(t.yaw, t.pitch, tD); const fresh = flareFan(t.pos, t.vel, tD.clone(), 2);
    if (r && (r.lockQ || 0) < 0.7 && Math.random() < 0.16) { const f = fresh[Math.floor(Math.random() * fresh.length)]; r.target = { kind: "flare", alive: true, pos: f.p, vel: f.v, radius: 4, flareRef: f, hp: 1 }; }
  }
  function updateFlares(dt) {
    for (let i = flares.length - 1; i >= 0; i--) {
      const f = flares[i]; f.life -= dt;
      f.ign = (f.ign ?? 0.1) - dt;
      f.v.multiplyScalar(Math.exp(-1.6 * dt)); f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt);
      const k = Math.max(0, f.life / f.max);
      const lit = f.ign <= 0;
      f.spr.position.copy(f.p); f.spr.scale.setScalar(lit ? (1.15 + Math.random() * 0.25) * (0.55 + 0.45 * Math.min(1, k * 2.5)) : 0.7); if (f.spr.material) f.spr.material.opacity = lit ? Math.min(1, k * 3) * (0.85 + 0.15 * Math.sin(elapsed * 28)) : 0.25;
      if (lit && f.life > 0.2) { rbEmit(f.rb, f.p); rbEmit(f.rf, f.p); }
      if (f.life <= 0) { rbStop(f.rb); rbStop(f.rf); scene.remove(f.spr); f.spr.material.dispose?.(); flares.splice(i, 1); }
    }
    if (player.flares < FLARE_MAX) { flareRegen += dt; if (flareRegen > 6) { flareRegen = 0; player.flares++; } } else flareRegen = 0;
  }
  let rwrT = 0;
  function rwrUpdate(dt) {
    audio.rwrLock?.(false);
    let dm = 1e9;
    for (const m of missiles) {
      if (!m.active || m.decoy) continue;
      tA.copy(player.pos).sub(m.p);
      const d = tA.length();
      if (d < 1 || d > 2600) continue;
      tA.multiplyScalar(1 / d);
      tB.copy(m.v);
      if (tB.lengthSq() < 1e-4) continue;
      if (tB.normalize().dot(tA) < 0.12) continue;
      if (d < dm) dm = d;
    }
    if (dm > 2600 || crashing) { rwrT = 0; return; }
    rwrT -= dt;
    if (rwrT <= 0) {
      const k = THREE.MathUtils.clamp(dm / 2600, 0, 1);
      rwrT = 0.14 + k * 0.52;
      audio.rwr?.(0.18 + (1 - k) * 0.04, 920 + (1 - k) * 180);
    }
  }
  function threatAhead(pos) {
    if (!player || !pos) return false;
    const c = Math.cos(player.pitch);
    const fx = -Math.sin(player.yaw) * c, fy = Math.sin(player.pitch), fz = -Math.cos(player.yaw) * c;
    const dx = pos.x - player.pos.x, dy = pos.y - player.pos.y, dz = pos.z - player.pos.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    return d > 220 && d < 3200 && (dx * fx + dy * fy + dz * fz) / d > 0.14;
  }
  function canEnemyShoot(t, maxD = 1800) {
    if (!t || !t.alive || t.submerged || !t.obj || !t.obj.visible || !player) return false;
    const d = t.pos.distanceTo(player.pos);
    if (d > maxD || d < 80) return false;
    const fw = fwdFrom(player.yaw, player.pitch, tE);
    tB.subVectors(t.pos, player.pos).divideScalar(d);
    return tB.dot(fw) > -0.15;   // b72: only visible targets within sight range shoot at the player
  }
  const maxMsl = () => (((L && L.n) || 1) >= 10 ? 3 : 2);
  const airMissiles = () => missiles.reduce((n, m) => n + (m.active ? 1 : 0), 0);
  // flak: shells that burst near the player (fuse set from range)
  function flakShot(origin, spread, burstsAt) {
    const dist = origin.distanceTo(player.pos);
    const speed = 560, lead = dist / speed;
    tA.copy(player.pos).addScaledVector(player.vel, lead).sub(origin);
    const d2 = tA.length();
    tA.normalize();
    tA.x += (Math.random() - 0.5) * spread; tA.y += (Math.random() - 0.5) * spread; tA.z += (Math.random() - 0.5) * spread;
    bullets.push({ p: origin.clone(), v: tA.normalize().multiplyScalar(speed), life: Math.max(0.3, d2 / speed), enemy: true, flak: true });
  }
  function flakBurst(p) {
    fx(p, null, 7, 16, 0.35, null, 0, 0); fx(p, null, 3, 9, 0.15, 0xfff0c0, 0, 0);
    for (let i = 0; i < 3; i++) puff(p, tA.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14), 4, 16, 1.8, 0x25252b);
    const d = p.distanceTo(player.pos);
    audio.explosion(0.3, d);
    if (d < 55 && !crashing && elapsed > invulnUntil) { damagePlayer((Math.round(7 * Math.max(0.5, L.hostile) * (1 - d / 80)) + 2) * gunDmgK(), ezv() >= 0.6 ? null : "Flak!"); shake = Math.max(shake, 0.8); }
  }

  // ---------- per-frame update ----------
  const rk = { hit: 0, hitJet: 0, miss: 0 };
  let rockReq = 0, bombReq = 0, fightI = 0, calledAt = -99;
  let frameDt = 0.016;
  function update(dt) {
    if (!running) return;
    dt = Math.min(0.05, Math.max(0.001, Number.isFinite(dt) ? dt : 0.016));
    const rdt = dt;
    frameDt = rdt;
    if (slowT > 0) { slowT -= dt; dt *= 0.3; }
    dt *= wcSlow;
    elapsed += dt;
    if (L.baseHostile === undefined) L.baseHostile = L.hostile;
    L.hostile = L.baseHostile * Math.min(1, 0.2 + elapsed / 150 + L.difficulty * 0.55) * (1 - 0.75 * ezv());
    if (criticalUntil) {
      if (player.hp > 30 || crashing) criticalUntil = 0;
      else { setAlert(`CRITICAL - EJECT ${Math.max(0, Math.ceil(criticalUntil - elapsed))}`, 0.3); if (Math.floor(elapsed * 2) !== Math.floor((elapsed - dt) * 2)) audio.warn?.(); if (elapsed >= criticalUntil) { criticalUntil = 0; startEject(); } }
    }
    if (!criticalUntil && !crashing && elapsed - lastDamage > 12) player.hp = Math.min(100, player.hp + dt * 0.22);
    checkDone(); if (ended) return;
    tickSpecial(dt);
    rwrUpdate(dt); updateGlows();
    controls.update(dt);
    if (crashing) {
      audio.seeker?.(false);
      // timer paused while the crash plays; level progress is kept
      controls.consumeLoop(); controls.consumeRocket(); controls.consumeBomb(); controls.consumeView();
      controls.consumeMoab?.(); controls.consumeShield?.();
      heat = Math.max(0, heat - dt / HEAT_DOWN);
      hideDetachedJetFx();
      updateCrash(dt);
      hideDetachedJetFx();
      updateEffects(dt);
      if (alertTimer > 0) { alertTimer -= dt; if (alertTimer <= 0) alertMsg = null; }
      try { cinema.hide(); } catch { /* ignore */ }
      updateCamera(dt);
      sky.update(dt, camera.position, player.vel);
      return;
    }
    if (!endless) { timeLeft -= dt; if (timeLeft <= 0) { timeLeft = 0; finish("complete"); return; } }
    if (controls.consumeView()) setView(viewMode === "cockpit" ? "chase" : "cockpit");
    if (player && craft !== "chopper" && craft !== "roadster") {
      const aglGear = player.pos.y - groundAt(player.pos.x, player.pos.z);
      const onDeck = !!(ops && ["load", "reload", "ready", "rollout"].includes(ops.mode));
      const takeoffGear = !!(ops && ops.mode === "roll" && aglGear <= 25);
      const landGear = !!(landing || (ops && ["app", "final"].includes(ops.mode)));
      if (onDeck || takeoffGear || landGear || aglGear <= 25) gearSet(1);
      else gearSet(0);
    }
    updateGear(dt);
    for (const t of targets) if (t.obj?.userData?.setGear && (t.kind === "jet" || t.kind === "bossweapon")) t.obj.userData.setGear(0);
    for (const a of allies) if (a.obj?.userData?.setGear) a.obj.userData.setGear(0);
    if (ops) {
      // b70: weapons enabled the moment the jet lifts off on takeoff (roll + airborne), no climb/altitude wait
      const fight = ops.mode === "app" || ops.mode === "final" || ops.mode === "roll";   // b71: weapons live from the takeoff roll / the instant the wheels leave the ground
      if (!fight) { controls.consumeLoop(); controls.consumeRocket(); controls.consumeBomb(); }
      updateOps(dt);
      if (ops && (ops.mode === "app" || ops.mode === "final" || ops.mode === "rollout" || ops.mode === "roll" || ops.mode === "turn")) { updateTargets(dt); updateProjectiles(dt); }
      if (fight && ops && !crashing) landCombat(dt);
      updateEffects(dt); updateCamera(dt); sky.update(dt, camera.position, player.vel);
      try { const fleet = targets.filter((t) => t.alive && t.kind === "ship"); if (pad?.obj) fleet.push({ alive: true, pos: pad.pos, yaw: pad.heading || 0 }); worldFx.update(dt, camera.position, fleet, strip || pad, elapsed, L?.weather === "storm" || L?.time === "dusk", player?.pos); } catch (e) { /* keep flying */ }
      try { stormFx.update(dt, camera.position, elapsed, L?.weather === "storm" || !!pad); } catch { /* ignore */ }
      return;
    }
    if (!bossSpawned && L && (L.n || 0) % 5 === 0 && elapsed > 0.6) {
      bossSpawned = true;
      spawnBoss();
      const b = targets.find((t) => t.alive && t.kind === "boss");
      if (b && player) {
        // b73: duel start. Player sits behind the boss on the same heading, with a clear chase view.
        const pf = fwdFrom(player.yaw, 0, V());
        player.pos.copy(b.pos).addScaledVector(pf, -DUEL_GAP);
        player.pos.y = Math.max(b.pos.y - 6, groundAt(player.pos.x, player.pos.z) + 170);
        player.q.setFromEuler(_eu.set(0.03, player.yaw, 0, "YXZ"));
        syncAngles();
        player.speed = Math.max(player.speed, 150);
        player.vel.set(0, 0, -1).applyQuaternion(player.q).multiplyScalar(player.speed);
        b.obj.position.copy(b.pos); b.obj.rotation.set(0, b.yaw, 0, "YXZ"); b.obj.updateMatrixWorld(true);
      }
    }
    if (landing) {
      controls.consumeLoop(); controls.consumeRocket(); controls.consumeBomb(); controls.consumeView();
      updateLanding(dt);
      updateTargets(dt); updateProjectiles(dt); updateEffects(dt);
      audio.updateEngine(0.15, false);
      updateCamera(dt); sky.update(dt, camera.position, player.vel);
      return;
    }
    flight(dt);
    if (crashing) { updateEffects(dt); updateCamera(dt); return; }

    const allowed = L.weapons;
    hideMuzzleFlash();
    // machine gun: unlimited ammo, but it heats up (full in ~4 s) and cools (~2.5 s from full)
    const wantGun = controls.gunHeld() && allowed.includes("gun");   // b23: push-to-fire only
    if (wantGun && !overheated) { fireGun(dt); heat = Math.min(1, heat + dt / HEAT_UP); }
    if (wantGun && assist && player) {
      let best = null, bd = 1e9;
      const fw = fwdFrom(player.yaw, player.pitch, tD);
      for (const t of targets) {
        if (!t.alive || t.kind === "ally" || t.friendly) continue;
        tA.subVectors(t.pos, player.pos);
        const d = tA.length();
        if (d > 1900 || d < 35) continue;
        if (tA.clone().normalize().angleTo(fw) > 0.42) continue;
        if (d < bd) { bd = d; best = t; }
      }
      if (best) {
        const ye = headingErr(best);
        rotWorld(AY, -THREE.MathUtils.clamp(ye, -0.42, 0.42) * 2.1 * dt);
        const pe = Math.atan2(best.pos.y - player.pos.y, Math.hypot(best.pos.x - player.pos.x, best.pos.z - player.pos.z)) - player.pitch;
        rotBody(AX, THREE.MathUtils.clamp(pe, -0.28, 0.28) * 1.6 * dt);
      }
    }
    if (!wantGun) heat = Math.max(0, heat - dt / HEAT_DOWN);
    if (!overheated && heat >= 1) { overheated = true; audio.hiss(); events.onOverheat?.(true); }
    else if (overheated && heat < HEAT_RESUME) { overheated = false; audio.cool(); events.onOverheat?.(false); }
    rocketCd -= rdt; bombCd -= rdt; moabCd -= rdt; emptyT -= rdt; tgtFlash = Math.max(0, tgtFlash - dt);
    // b24: a missile / bomb request is remembered for 0.4 s, so a press during a cooldown or right after the other weapon is never lost
    if (controls.consumeRocket()) rockReq = 0.4; if (controls.consumeBomb()) bombReq = 1.0;
    rockReq -= rdt; bombReq -= rdt;
    if (rockReq > 0 && allowed.includes("rocket") && fireRocket()) {
      rockReq = 0;
      const hunt = lockTarget || lockCand;
      if (!hunt) {
        let best = null, bd = 1e9;
        for (const t of targets) {
          if (!t.alive || t.kind === "ally" || t.friendly) continue;
          const d = t.pos.distanceTo(player.pos);
          if (d < bd && d < 3200) { bd = d; best = t; }
        }
        if (best) {
          const ye = headingErr(best);
          rotWorld(AY, -THREE.MathUtils.clamp(ye, -0.9, 0.9) * 0.55);
        }
      }
    }
    if (bombReq > 0 && allowed.includes("bomb") && dropBomb()) bombReq = 0;
    if (controls.consumeMoab?.()) dropMoab();
    if (controls.consumeShield?.()) armShield();
    if (controls.consumeFlare && controls.consumeFlare()) { if (player.flares > 0 && elapsed - flareAt > 0.45) deployFlares(null, true); else if (player.flares <= 0) { audio.empty(); events.toast?.("No flares left"); } }
    { const tg = controls.consumeTgt ? controls.consumeTgt() : 0; if (tg) cycleTgt(tg); }
    // slow refill, one at a time, whenever below max (timer only runs while below max)
    if (player.rockets < RACK) { rocketRegen += dt; if (rocketRegen >= ROCKET_REGEN) { rocketRegen = 0; player.rockets++; audio.reload("missile"); } } else rocketRegen = 0;
    if (player.bombs < RACK) { bombRegen += dt; if (bombRegen >= BOMB_REGEN) { bombRegen = 0; player.bombs++; audio.reload("bomb"); } } else bombRegen = 0;

    // auto-fire the gun while an enemy sits in the gun cone
    autoGun = false;
    { const fw = fwdFrom(player.yaw, player.pitch, tD); for (const t of targets) { if (!t.alive) continue; tA.subVectors(t.pos, player.pos); const d = tA.length(); if (d > 1500 || d < 40) continue; if (tA.normalize().angleTo(fw) < (assist ? 0.11 + 0.1 * akv() : 0.11)) { autoGun = true; break; } } }
    // Metalstorm / Ace Combat: lock the visible contact inside the targeting circle.
    const fwd = fwdFrom(player.yaw, player.pitch, tD);
    const lockCone = 0.64;
    const onScreenContact = (t) => {
      if (!camera || !t) return false;
      tC.copy(t.pos).project(camera);
      return tC.z > -1 && tC.z < 1 && Math.abs(tC.x) < 1.02 && Math.abs(tC.y) < 0.92;
    };
    const contactAngle = (t) => {
      tA.subVectors(t.pos, player.pos);
      const d = tA.length();
      return d < 1 ? 0 : tA.normalize().angleTo(fwd);
    };
    let cand = null, candScore = 1e9;
    for (const t of targets) {
      if (!t.alive || t.submerged || t.kind === "ally" || t.friendly || t.vru) continue;
      const d = t.pos.distanceTo(player.pos);
      if (d > 7200 || d < 30) continue;
      if (!onScreenContact(t)) continue;
      const a = contactAngle(t) - (t.objective ? 0.04 : 0);
      if (a > lockCone) continue;
      const score = a * 2800 + Math.hypot(tC.x, tC.y) * 900 + d * 0.03;
      if (score < candScore) { candScore = score; cand = t; }
    }
    if (tapT > 0) {
      tapT -= dt;
      if (tapTarget?.alive) {
        const d = tapTarget.pos.distanceTo(player.pos);
        if (d >= 7600) tapT = 0;
        else cand = tapTarget;
      } else tapT = 0;
    }
    if (lockTarget?.alive && !(tapTarget?.alive && tapT > 0 && onScreenContact(tapTarget))) {
      const holdD = lockTarget.pos.distanceTo(player.pos);
      const holdA = contactAngle(lockTarget);
      if (holdD < 7200 && holdD > 18 && onScreenContact(lockTarget) && holdA < 0.58) cand = lockTarget;
      else lockTarget = null;
    } else if (tapTarget?.alive && tapT > 0 && (onScreenContact(tapTarget) || contactAngle(tapTarget) < 0.70)) {
      cand = tapTarget;
    }
    if (!cand && lockCand?.alive && lockTime > 0) {
      lockLostT += dt;
      if (lockLostT < 0.22 && onScreenContact(lockCand)) {
        const d = lockCand.pos.distanceTo(player.pos);
        if (d < 7600 && d > 16) cand = lockCand;
      }
    } else lockLostT = 0;
    if (cand && cand === lockCand) {
      lockTime += dt;
      if (lockTime >= LOCK_NEED && lockTarget !== cand) { lockTarget = cand; if (allowed.includes("rocket")) audio.lock(); }
    } else if (cand) { lockCand = cand; lockTime = lockTarget === cand ? lockTime : 0.02; if (lockTarget !== cand) lockTarget = null; }
    else if (!(lockTarget && lockTarget.alive)) { lockCand = null; lockTime = 0; lockTarget = null; }

    lockBeepT -= dt;
    if (lockCand && !lockTarget && lockBeepT <= 0) { lockBeepT = 0.11; audio.seeker?.(true); audio.acquire?.(); }
    else audio.seeker?.(!!(lockCand && !lockTarget));

    // camera orbit objective
    if (progress.orbit != null && progress.orbit < 1 && viewMode === "chase") {
      orbitAccum += Math.abs(wrapPi(controls.look.yaw - lastYaw));
      if (orbitAccum > Math.PI * 1.8) { progress.orbit = 1; events.toast?.("Camera orbit! ✓"); audio.lock(); checkDone(); }
    }
    lastYaw = controls.look.yaw;
    if (progress.view === 1) checkDone();

    updateTargets(dt);
    updateProjectiles(dt);
    updateRings(dt);
    updateEffects(dt);

    // CCIP
    ccip = null;
    const diveBomb = player.pitch < -0.08 || player.vel.y < -8;
    const wantCcip = allowed.includes("bomb") && (player.bombs > 0 || moabs > 0 || diveBomb);
    if (wantCcip) {
      tA.copy(player.pos); tB.copy(player.vel).add(tC.set(0, -6, 0));
      for (let i = 0; i < 160; i++) {
        tB.y -= GRAV * 0.1; tA.addScaledVector(tB, 0.1);
        const gh = groundAt(tA.x, tA.z);
        if (tA.y <= gh) { tA.y = gh; ccip = tA.clone(); break; }
      }
    }
    // bomb auto-lock: the ground target closest to the impact point (or to the nose) gets the aim marker; bombs are guided onto it
    bombLock = (wantCcip && !crashing && !nearPad) ? pickBombLock(ccip) : null;
    const aimP = bombLock ? bombLock.pos : ccip; aimPos = aimP ? aimP.clone() : null;
    ccipRing.visible = !!aimP && aimP.distanceTo(player.pos) < 5600;
    if (ccipRing.visible) { ccipRing.position.copy(aimP).add(tA.set(0, bombLock ? bombLock.radius * 0.4 + 2 : 2, 0)).add(tA.set(0, 2, 0)); ccipRing.scale.setScalar(1.15 + 0.22 * Math.sin(elapsed * 7.4)); ccipRing.traverse((o) => { if (o.material?.color) o.material.color.setHex(bombLock ? 0xffc14a : 0x7dffb4); }); }
    // b72: 3D depth-tested underbelly tether line so the jet fuselage naturally hides/occludes it when above
    if (aimP && viewMode !== "cockpit" && player && plane) {
      tA.set(0, -1.65, 0).applyQuaternion(player.q).add(player.pos);
      const a = ccipLine.geometry.attributes.position;
      a.setXYZ(0, tA.x, tA.y, tA.z);
      a.setXYZ(1, aimP.x, aimP.y + 2, aimP.z);
      a.needsUpdate = true;
      ccipLine.material.color.setHex(bombLock && bombLock.kind === "ship" ? 0xbd6aff : 0xff9c35);
      ccipLine.visible = viewMode === "cockpit";
    } else ccipLine.visible = false;

    if (!ops && !landing && player.speed < 58 && player.pitch > 0.6 && player.vel.y < -10 && player.pos.y - groundAt(player.pos.x, player.pos.z) > 90) {
      setAlert("STALL - ADD THROTTLE", 0.3); if ((warnTimer -= dt) < 0) { audio.pullUp(); warnTimer = 6; }
    }
    if (lowAlt) {
      setAlert("PULL UP", 0.2);
      if ((warnTimer -= dt) < 0) { audio.pullUp(); warnTimer = 1.5; }
      if ((voiceT -= dt) <= 0) { audio.voicePullUp(); voiceT = 3; }
    } else voiceT = 0;
    if (alertTimer > 0) { alertTimer -= dt; if (alertTimer <= 0) alertMsg = null; }

    dream.update(dt, player.pos);
    const stMagNow = Math.hypot(controls.stick.pitch, controls.stick.roll);
    const turnLoad = Math.min(1, (Math.abs(smYawR) * 0.45 + Math.abs(rollRate) * 0.18 + Math.abs(smPR) * 0.4) * (stMagNow > 0.05 ? 1 : 0.25));
    audio.updateEngine(Math.min(1, 0.5 * throttle + 0.5 * Math.max(0, (player.speed - 90) / 230) + (controls.boost() ? 0.25 : 0)), viewMode === "cockpit", player.speed, gload, 1, turnLoad, craft);
    {   // b24: fight intensity drives the music; wingman callouts for new bandits
      let near = 1e9; _qI.copy(player.q).invert();
      for (const t of targets) {
        if (!t.alive || t.kind !== "jet") continue;
        const d = t.pos.distanceTo(player.pos); if (d < near) near = d;
        if (!t.called && d < 2300 && elapsed - calledAt > 7) {
          t.called = true; calledAt = elapsed;
          tA.subVectors(t.pos, player.pos).applyQuaternion(_qI);
          const hr = ((Math.round(Math.atan2(tA.x, -tA.z) / (Math.PI / 6)) + 12) % 12) || 12;
          const msg = hr === 6 ? "Bandit six o'clock!" : hr === 12 ? "Bandit twelve o'clock" : `Bandit ${hr} o'clock`;
          events.toast?.(msg); audio.say?.(msg);
        }
      }
      const inten = Math.max(THREE.MathUtils.clamp(1.25 - near / 2200, 0, 1), airMissiles() > 0 ? 0.9 : 0, elapsed - lastDamage < 2.5 ? 1 : 0, controls.gunHeld() ? 0.5 : 0);
      fightI += (inten - fightI) * (1 - Math.exp(-dt * 1.4));
      audio.setIntensity?.(fightI); audio.setBurner?.(controls.boost() ? 1 : 0);
    }
    updateCamera(dt);
    {
      const cd = sky.cloudDensityAt(camera.position); inCloud += (cd - inCloud) * (1 - Math.exp(-dt * 5));
      updateWisps(dt);
      accT += dt; if (accT > 15) { accT = 0; const ds = stats.shots + stats.rockets - accS; if (ds >= 20) { const acc = (stats.hits - accH) / ds; bumpSkill(THREE.MathUtils.clamp((acc - 0.22) * 0.12, -0.03, 0.04)); } accS = stats.shots + stats.rockets; accH = stats.hits; }
      // wingtip vapour: one continuous ribbon per wing tip, fades in with g-load / cloud
      {
        const u = plane && plane.userData, hardG = gload + dbgG > 0.36 || Math.abs(player.bank) > 0.42 || Math.abs(player.pitch) > 0.28;
        const want = !!(craft !== "jet" && u && !crashing && plane.visible && hardG && player.speed > 80);
        const kk = want ? Math.min(0.32, 0.10 + (gload + dbgG) * 0.16 + Math.abs(player.bank) * 0.10) : 0;
        const tips = u ? [u.navL, u.navR] : [];
        for (let ti = 0; ti < 2; ti++) {
          const n = tips[ti]; if (!n) continue;
          if (!wtRb[ti]) wtRb[ti] = rbStart(TIP_RB);
          n.getWorldPosition(tA);
          if (kk > 0.02 && !wtOn) rbEmit(wtRb[ti], tA, 0);   // break marker so a new streak never bridges to an old one
          if (kk > 0.02 || wtOn) rbEmit(wtRb[ti], tA, kk > 0.02 ? kk : 0);
        }
        wtOn = kk > 0.02;
      }
      updateFlares(dt);
      rbUpdate(dt);
    }
    try {
      jetFx.update(dt, {
        plane, player, gload, throttle, boost: (controls.boost() || throttle > 0.94) ? 1 : 0,
        humidity: L?.biome80?.humidity ?? 1, speedMax: 320, crashing: !!crashing, craft, elapsed, bank: player?.bank || 0, pitch: player?.pitch || 0,
        pull: Math.max(0, controls.stick.pitch),
        onBoom: () => { try { audio.sonicBoom?.(); } catch { /* ignore */ } },
      });
    } catch (e) { /* keep flying */ }
    try { updateCasForces(targets, dt, player, { enemyShot, launchSam, groundAt, elapsed }); } catch (e) { /* ignore */ }
    try { cinemaFx.tickMach(dt, { plane, player, throttle, boost: (controls.boost() || throttle > 0.9) ? 1 : 0, craft, crashing: !!crashing, audio }); } catch { /* ignore */ }
    try { cinemaFx.tickBooms(dt, camera); } catch { /* ignore */ }
    sky.update(dt, camera.position, player.vel);
    tickJetLights();
    tickCinema(dt);
    try { const fleet = targets.filter((t) => t.alive && t.kind === "ship"); if (pad?.obj) fleet.push({ alive: true, pos: pad.pos, yaw: pad.heading || 0 }); worldFx.update(dt, camera.position, fleet, strip || pad, elapsed, L?.weather === "storm" || L?.time === "dusk", player?.pos); } catch (e) { /* keep flying */ }
    try { stormFx.update(dt, camera.position, elapsed, L?.weather === "storm" || !!pad); } catch { /* ignore */ }
    try { sceneDress.update(dt, elapsed, camera); } catch { /* ignore */ }
    try { if (xitro.ready()) xitro.update(dt, elapsed); } catch { /* ignore */ }
    if (scene.fog && L) {
      const stormMood = L.weather === "storm" || L.time === "dusk";
      scene.fog.density = fogForMission(L.n, stormMood || L.weather === "fog", elapsed) * (L.weather === "fog" ? 6.4 : 1.45);
      if (L.time === "night" || L.run?.time === "night") scene.fog.color.setHex((L.biome80?.id === "city" || L.scenePreset === "city") ? 0x12183a : 0x0c1730);
      else if (L.weather === "storm" || L.carrier) scene.fog.color.setHex(0x1a2430);
      try { worldFx.setFog?.(scene.fog.color, scene.fog.density); } catch (e) { /* ignore */ }
    }
  }
  function setAlert(m, t) { alertMsg = m; alertTimer = Math.max(alertTimer, t); }

  function updateTargets(dt) {
    const hostile = L.calm ? 0 : L.hostile;
    if (pad) {
      pad.t += dt;
      const sx = Math.sin(pad.heading), sz = Math.cos(pad.heading);
      const ax = pad.pos.x + sx * 260, az = pad.pos.z + sz * 260;
      if (!terrain.isWater(ax, az) || Math.abs(ax - center.x) > half - 600 || Math.abs(az - center.z) > half - 600) { pad.heading += Math.PI; pad.obj.rotation.y = pad.heading + Math.PI; }
      pad.pos.x += Math.sin(pad.heading) * pad.speed * dt; pad.pos.z += Math.cos(pad.heading) * pad.speed * dt;
      pad.pos.y = 0.4 + Math.sin(pad.t * 0.7) * 0.25;
      if (pad.obj?.userData?.dish) pad.obj.userData.dish.rotation.y += dt * 1.35;
    }
    updateFires(dt); updateWrecks(dt);
    if (!ended) {
      // Jets keep the path they are already flying. Nothing is yanked to a new spot every few seconds.
    }
    // endless reinforcement waves of enemy jets
    if (false && jetSpawner && !ended) {
      waveT += dt; sixT -= dt;
      const aliveJ = targets.filter((t) => t.kind === "jet" && t.alive).length;
      const esc = Math.min(6, Math.floor(elapsed / (48 + 60 * ezv())));
      if (waveT > Math.max(5, 9.5 - esc * 0.7) && aliveJ < jetSpawner.atOnce + 1 + esc) { waveT = 0; const nW = 1 + (esc >= 2 ? 1 : 0) + (esc >= 5 ? 1 : 0); for (let i = 0; i < nW; i++) spawnJet(player.pos); events.toast?.(esc >= 3 ? "Heavy enemy wave inbound!" : "Enemy wave incoming!"); }
      // ground reinforcements: new tanks / flak / SAMs arrive ahead of the player at long range, escalating all round
      if (!crashing && !landing) {
        groundWave.t -= dt;
        if (groundWave.t <= 0) {
          groundWave.n++; groundWave.t = Math.max(8, 18 - groundWave.n * 0.7);
          const gAlive = targets.filter((t) => t.alive && (t.kind === "tank" || t.kind === "flak" || t.kind === "sam")).length;
          if (gAlive < 18 - Math.round(10 * ezv())) {
            const cnt = Math.max(1, Math.round(Math.min(5, 1 + Math.floor(groundWave.n / 3)) * (1 - 0.5 * ezv())));
            for (let i = 0; i < cnt; i++) spawnGroundAhead(groundWave.n);
            events.toast?.("New ground targets ahead!");
          }
        }
      }
    }
    // b26: attack choppers arrive every ~30 s (one at a time early on, up to three later)
    if (false && jetSpawner && !ended && !crashing && !landing && !ops) {
      heliT -= dt;
      if (heliT <= 0) {
        heliT = 26 + Math.random() * 12;
        const aliveH = targets.filter((t) => t.heli && t.alive).length, esc2 = Math.min(2, Math.floor(elapsed / 90));
        if (aliveH < 1 + esc2) { spawnHeli(player.pos); events.toast?.("Enemy chopper inbound!", "warn"); }
      }
    }
    // jet waves
    if (jetSpawner) {
      waveCool -= dt;
      const plan = wavePlan(waveN);
      if (!waveHold && waveCool <= 0 && waveKills === 0 && elapsed > 1.2 && waveN === 1 && !targets.some((t) => t.alive && t.kind === "jet")) {
        waveCool = 8;
      }
      const alive = targets.filter((t) => t.kind === "jet" && t.alive).length;
      const airborne = player && elapsed > 1.4 && player.pos.y > groundAt(player.pos.x, player.pos.z) + 80;
      if (!waveHold && airborne && alive < jetSpawner.atOnce && jetSpawner.remaining > 0) {
        const first = jetSpawner.n < jetSpawner.atOnce, k = jetSpawner.n++ % 3;
        // opening group: right ahead (one is a chase target); every replacement: random 360 deg bearing at the radar edge, flying in
        if (!first && ((L && L.n) || 1) >= 6 && jetSpawner.n % 5 === 0 && spawnQuotaShip()) { /* b32: a warship joins the mix */ }
        else if (first) (k === 2 ? spawnHeli : spawnJetAhead)(player.pos, k === 1);
        else if (k === 2) { const h = spawnHeli(player.pos), a = rng() * Math.PI * 2, r = 2400 + rng() * 700; events.toast?.("Enemy chopper inbound!"); h.pos.set(player.pos.x + Math.cos(a) * r, 0, player.pos.z + Math.sin(a) * r); h.pos.y = h.hoverY = Math.max(groundAt(h.pos.x, h.pos.z) + 260, 60); h.yaw = Math.atan2(-(player.pos.x - h.pos.x), -(player.pos.z - h.pos.z)); }
        else spawnJet(player.pos);
        jetSpawner.remaining--;
      }
    }
    if (bossFalls.length) updateBossFalls(dt);
    for (const t of targets) {
      if (t.sink > 0) {
        t.sink -= dt;
        t.obj.rotation.z = Math.sin(t.sink * 3) * 0.08;
        t.obj.rotation.x = Math.min(1.15, t.obj.rotation.x + dt * 0.22);
        t.obj.position.y -= dt * (1.6 + (4.6 - t.sink) * 2.4);
        t.pos.y = t.obj.position.y;
        if (Math.random() < dt * 6) puff(t.pos.clone(), V(0, 2, 0), 3, 10, 1.4, 0xe8f2ff);
        if (t.sink <= 0) { scene.remove(t.obj); t.sink = 0; }
        continue;
      }
      if (!t.alive) continue;
      t.t += dt;
      switch (t.kind) {
        case "tank": {
          const nx = t.pos.x + Math.sin(t.heading) * t.speed * dt, nz = t.pos.z + Math.cos(t.heading) * t.speed * dt;
          if (terrain.isWater(nx, nz) || Math.abs(nx - center.x) > half - 400 || Math.abs(nz - center.z) > half - 400) t.heading += Math.PI * 0.6;
          else { t.vel.set(nx - t.pos.x, 0, nz - t.pos.z).divideScalar(dt); t.pos.x = nx; t.pos.z = nz; }
          t.pos.y = groundAt(t.pos.x, t.pos.z);
          t.obj.rotation.y = t.heading + Math.PI;
          try { reseatMoving(t, groundAt); if ((t.sigTick = (t.sigTick || 0) + dt) > 0.08) { t.sigTick = 0; tickTargetSignature(t, elapsed); } } catch { /* ignore */ }
          if (rng() < dt * 0.3) puff(tA.copy(t.pos).add(tB.set(0, 2, 0)), tC.set(0, 4, 0), 2, 6, 1.4, 0xb9a986);
          if (hostile > 0 && canEnemyShoot(t, 1650)) {
            t.cool -= dt * hostile;
            if (t.cool <= 0) { t.cool = 3.4 * fireK(); flakShot(tA.copy(t.pos).add(tB.set(0, 4, 0)), 0.05); }
          }
          break;
        }
        case "ship": {
          const nx = t.pos.x + Math.sin(t.heading) * t.speed * dt, nz = t.pos.z + Math.cos(t.heading) * t.speed * dt;
          const ax = t.pos.x + Math.sin(t.heading) * 90, az = t.pos.z + Math.cos(t.heading) * 90;
          if (!terrain.isWater(ax, az)) t.heading += dt * 0.9;
          else { t.vel.set(nx - t.pos.x, 0, nz - t.pos.z).divideScalar(dt); t.pos.x = nx; t.pos.z = nz; }
          t.pos.y = groundAt(t.pos.x, t.pos.z) + 0.5 + Math.sin(t.t * 0.8) * 0.4;
          t.obj.rotation.set(Math.sin(t.t * 0.7) * 0.02, t.heading + Math.PI, Math.sin(t.t) * 0.03);
          try { reseatMoving(t, groundAt); if ((t.sigTick = (t.sigTick || 0) + dt) > 0.08) { t.sigTick = 0; tickTargetSignature(t, elapsed); } } catch { /* ignore */ }
          if (t.sea === "sub") {   // surface / dive cycle: dives (untargetable) for ~10 s, leaving a bubble trail
            const cyc = (t.t + t.ph) % 32, dep = cyc < 14 ? 0 : cyc < 18 ? (cyc - 14) / 4 : cyc < 26 ? 1 : 1 - (cyc - 26) / 6;
            const was = t.submerged; t.submerged = dep > 0.55; t.obj.visible = dep < 0.6;
            t.pos.y = groundAt(t.pos.x, t.pos.z) + 0.3 - dep * 4;
            const wk = t.obj.getObjectByName("wake"); if (wk) wk.visible = dep < 0.3;
            if (was !== t.submerged && (cyc < 14 || cyc > 14)) for (let i = 0; i < 6; i++) puff(tA.copy(t.pos).add(tB.set((rng() - 0.5) * 8, 1, (rng() - 0.5) * 14)), null, 2, 9, 1.6, 0xffffff);
            if (t.submerged && rng() < dt * 1.5) puff(tA.copy(t.pos).add(tB.set(0, 0.8, 0)), null, 1.5, 5, 1.4, 0xdff0ff);
            break;
          }
          if (rng() < dt * 2) puff(tA.copy(t.pos).add(tB.set(-Math.sin(t.heading) * 20, 1, -Math.cos(t.heading) * 20)), null, 3, 9, 1.8, 0xffffff);
          // anti-air tracers
          const d = t.pos.distanceTo(player.pos);
          if (hostile > 0 && canEnemyShoot(t, 1500)) { t.cool -= dt; if (t.cool <= 0) { t.cool = 0.12 * fireK() * 1.4; if (Math.sin(t.t * 2) > 0.2) enemyShot(tA.copy(t.pos).add(tB.set(0, 10, 0)), 0.09 * (1.6 - hostile)); } }
          break;
        }
        case "sam": {
          try { if ((t.sigTick = (t.sigTick || 0) + dt) > 0.1) { t.sigTick = 0; tickTargetSignature(t, elapsed); } } catch { /* ignore */ }
          const la = t.obj.userData.launcher;
          tA.subVectors(player.pos, t.pos);
          la.rotation.y = Math.atan2(-tA.x, -tA.z);
          const d = tA.length();
          if (hostile > 0 && d < 3600) {
            t.cool -= dt * Math.max(0.6, hostile);
            const lk = lockRamp(t, dt, gload < 2.2);   // b72: SAMs actively lock and launch slow cinematic dodgeable missiles
            if (stealthT <= 0 && t.cool <= 0 && lk && threatAhead(t.pos) && airMissiles() < maxMsl()) { t.cool = Math.max(4.5, (7.5 - L.difficulty * 1.1) * (1.1 + 0.5 * ezv())); launchSam(t); }
          }
          break;
        }
        case "flak": {
          try { if ((t.sigTick = (t.sigTick || 0) + dt) > 0.1) { t.sigTick = 0; tickTargetSignature(t, elapsed); } } catch { /* ignore */ }
          tA.subVectors(player.pos, t.pos);
          const d = tA.length();
          const ud = t.obj.userData;
          if (ud.pivot) { ud.pivot.rotation.order = "YXZ"; ud.pivot.rotation.y = Math.atan2(-tA.x, -tA.z); ud.pivot.rotation.x = Math.atan2(tA.y, Math.hypot(tA.x, tA.z)); }
          if (hostile > 0 && canEnemyShoot(t, 1850)) {
            t.cool -= dt * hostile;
            if (t.cool <= 0) {
              if (!t.burst) t.burst = 4;
              t.burst--; t.cool = (t.burst > 0 ? 0.22 : 2.4) * fireK();
              flakShot(tA.copy(t.pos).add(tB.set(0, 5, 0)), 0.035 * (1.7 - hostile));
            }
          }
          break;
        }
        case "base": try { if ((t.sigTick = (t.sigTick || 0) + dt) > 0.12) { t.sigTick = 0; tickTargetSignature(t, elapsed); } } catch { /* ignore */ } break;
        case "infantry": break;
        case "jet": updateJet(t, dt, hostile); break;
        case "boss": updateBoss(t, dt); break;
        case "balloon":
          t.pos.y = t.base + Math.sin(t.t * 0.9) * 6;
          t.obj.rotation.y += dt * 0.3;
          if (t.pos.distanceTo(player.pos) < t.radius + 12) kill(t);
          break;
        case "drone": {
          t.ang += dt * 22 / t.rad;
          const nx = t.c.x + Math.cos(t.ang) * t.rad, nz = t.c.z + Math.sin(t.ang) * t.rad;
          t.vel.set(nx - t.pos.x, 0, nz - t.pos.z).divideScalar(dt);
          t.pos.set(nx, t.c.y + Math.sin(t.t * 1.3) * 10, nz);
          t.obj.rotation.y = -t.ang;
          break;
        }
        case "target":
          t.obj.lookAt(player.pos.x, t.pos.y, player.pos.z);
          break;
      }
      if (t.kind === "jet" && !t.heli && t.obj && camera) {
        const dCam = t.pos.distanceTo(camera.position);
        // Arcade readability: enemy jets stay large enough to see, lock, and chase on a phone.
        // Distant jets stay readable on a phone; close passes shrink toward true size so they never fill the screen.
        const closeK = THREE.MathUtils.smoothstep(dCam, 22, 170);
        const farS = THREE.MathUtils.clamp(1.42 + dCam / 310, 1.42, 2.95);
        t.obj.scale.setScalar(THREE.MathUtils.lerp(0.58, farS, closeK));
        if (t.obj.userData.beacon) t.obj.userData.beacon.scale.setScalar(1.05 + Math.min(1.1, dCam / 980));
      }
    }
    updateAllies(dt);
    avoidPlayerAircraft(dt);
  }

  // Keep enemy and friendly aircraft from flying through the player.
  function avoidPlayerAircraft(dt) {
    if (!player || crashing) return;
    const steer = (ac) => {
      if (!ac || !ac.alive) return;
      const dx = ac.pos.x - player.pos.x, dy = ac.pos.y - player.pos.y, dz = ac.pos.z - player.pos.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > 120) return;
      const k = Math.min(1, (120 - d) / 120);
      let nx = dx, nz = dz, h = Math.hypot(nx, nz);
      if (h < 0.8) { nx = Math.cos(ac.yaw || 0); nz = -Math.sin(ac.yaw || 0); h = 1; }
      nx /= h; nz /= h;
      const side = (nx * Math.cos(ac.yaw || 0) - nz * Math.sin(ac.yaw || 0)) >= 0 ? 1 : -1;
      if (ac.yaw != null) ac.yaw += side * (1.7 + 2.6 * k) * dt;
      if (ac.pitch != null) {
        const wantP = (dy >= 0 ? 0.46 : -0.4) * k;
        ac.pitch += (wantP - ac.pitch) * Math.min(1, dt * (2.4 + 3.2 * k));
      }
      if (ac.bank != null) ac.bank += ((-side) * 0.85 * k - ac.bank) * Math.min(1, dt * 4);
      const push = (26 + 78 * k) * dt;
      ac.pos.x += nx * push;
      ac.pos.z += nz * push;
      ac.pos.y += (dy >= 0 ? 1 : -1) * (14 + 38 * k) * dt;
      const floor = groundAt(ac.pos.x, ac.pos.z) + (ac.heli ? 32 : 58);
      if (ac.pos.y < floor) ac.pos.y = floor;
      if (ac.vel) {
        ac.vel.x += nx * (40 + 90 * k) * dt;
        ac.vel.z += nz * (40 + 90 * k) * dt;
        ac.vel.y += (dy >= 0 ? 1 : -1) * (18 + 40 * k) * dt;
      }
      if (ac.obj) ac.obj.rotation.set(ac.pitch || 0, ac.yaw || 0, -(ac.bank || 0), "YXZ");
    };
    for (const t of targets) if (t.alive && (t.kind === "jet" || t.heli || t.kind === "drone")) steer(t);
    for (const a of allies) if (a.alive && a.kind === "jet") steer(a);
  }



  // b26: dogfight call-outs: who is on whose tail
  let cueT = 0; const _c1 = V(), _c2 = V(), _c3 = V();
  function dogfightCues(t, dist) {
    if (dist > 800 || crashing || landing || elapsed < cueT) return;
    fwdFrom(player.yaw, player.pitch, _c1); fwdFrom(t.yaw, t.pitch, _c2);
    _c3.subVectors(t.pos, player.pos).normalize();            // player -> enemy
    const pf = _c1.dot(_c3), ef = _c2.dot(_c3);               // pf>0: enemy ahead of me. ef<0: enemy heading toward me (it is facing me)
    if (pf < -0.55 && ef < -0.6 && dist < 650) { cueT = elapsed + 7; events.toast?.("Bandit behind - hold LOOK BACK"); }
    else if (pf > 0.9 && ef > 0.6 && dist < 650) { cueT = elapsed + 9; events.toast?.("ON HIS TAIL - FIRE!", "good"); }
  }
  // ---------- b26: enemy attack choppers (count as air targets: lock, missiles, radar, AIR counter all work) ----------
  function spawnHeli(near) {
    const f = fwdFrom(player.yaw, 0, V()); f.y = 0; f.normalize(); const sd = V(-f.z, 0, f.x), sg = rng() < 0.5 ? -1 : 1;
    const p = near.clone().addScaledVector(f, 900 + rng() * 700).addScaledVector(sd, sg * (150 + rng() * 500));
    p.x = THREE.MathUtils.clamp(p.x, center.x - half + 700, center.x + half - 700); p.z = THREE.MathUtils.clamp(p.z, center.z - half + 700, center.z + half - 700);
    p.y = Math.max(groundAt(p.x, p.z) + 240 + rng() * 140, 60);   // b33: choppers fly where the fight is (visible)
    const o = createHeli(false);
    const t = addTarget("jet", o, p, { yaw: Math.atan2(-(near.x - p.x), -(near.z - p.z)), pitch: 0, bank: 0, speed: 0, burst: 0, mcool: 99, flyby: false, heli: true, hoverY: p.y, ph: rng() * 6.28 });
    t.hp = 6; t.mode = "heli"; t.objective = progress.jet != null;
    o.scale.multiplyScalar(1.15 / 2.0 * 2.0);   // heli model is bigger than a jet unit
    t.radius = Math.max(t.radius, 14);
    return t;
  }
  function updateHeli(t, dt, hostile) {
    const ud = t.obj.userData;
    if (ud.rotor) ud.rotor.rotation.y += 38 * dt; if (ud.tail) ud.tail.rotation.x += 46 * dt;
    tA.subVectors(player.pos, t.pos); const dist = tA.length();
    const want = Math.atan2(-tA.x, -tA.z);
    const yr = THREE.MathUtils.clamp(wrapPi(want - t.yaw) * 1.4, -0.9, 0.9);
    t.yaw += yr * dt;
    // creep toward the player until ~450 m, then strafe around him; a hit or a missile makes it dive and bank away
    const desired = dist > 2600 ? 120 : dist > 1300 ? 55 : dist < 1000 ? -45 : 0;   /* b36: choppers keep ~1.1 km away */
    t.speed += (desired - t.speed) * Math.min(1, dt * 0.8);
    tD.set(-Math.sin(t.yaw), 0, -Math.cos(t.yaw));
    t.vel.copy(tD).multiplyScalar(t.speed);
    if (dist < 1500) { tE.set(-tD.z, 0, tD.x); t.vel.addScaledVector(tE, Math.sin(t.t * 0.6 + t.ph) * 22); }
    t.pos.addScaledVector(t.vel, dt);
    const gh = groundAt(t.pos.x, t.pos.z);
    t.hoverY = Math.max(t.hoverY + (Math.sin(t.t * 0.3 + t.ph) * 0.8) * dt, gh + 45);
    t.pos.y += (t.hoverY - t.pos.y) * Math.min(1, dt * 1.5);
    t.pitch = THREE.MathUtils.clamp(-t.speed / 62 * 0.14, -0.2, 0.1); t.bank += (-yr * 0.25 - t.bank) * Math.min(1, dt * 2);
    t.obj.rotation.set(t.pitch, t.yaw, -t.bank, "YXZ");
    // cannon bursts when facing the player
    if (hostile > 0 && dist < 1300) {
      fwdFrom(t.yaw, t.pitch, tC); const ang = tC.angleTo(tA.normalize());
      t.cool -= dt;
      if (ang < 0.35 && t.cool <= 0) { t.burst = assist ? 3 : 5; t.cool = (3.2 - hostile) * fireK(); }
      if (t.burst > 0 && canEnemyShoot(t, 1750) && ((t.bc = (t.bc || 0) - dt) <= 0)) { t.bc = 0.1; t.burst--; tD.set(0, -1, -4.4).applyEuler(t.obj.rotation).add(t.pos); enemyShot(tD, 0.05 * (1.8 - hostile)); }
    }
  }
  // Heavy end-of-sector threat: four independently destructible rear-facing weapon pods.
  function createFlyingWing(type) {
    const g = new THREE.Group(), col = [0x2a313c, 0x2a2638, 0x2d3631][type];
    const skin = new THREE.MeshStandardMaterial({ color: col, metalness: 0.6, roughness: 0.42 }), dark = new THREE.MeshStandardMaterial({ color: 0x15181e, metalness: 0.7, roughness: 0.35 });
    const sh = new THREE.Shape(); sh.moveTo(0, -38); sh.lineTo(95, 22); sh.lineTo(80, 30); sh.lineTo(40, 18); sh.lineTo(20, 28); sh.lineTo(0, 20); sh.lineTo(-20, 28); sh.lineTo(-40, 18); sh.lineTo(-80, 30); sh.lineTo(-95, 22); sh.closePath();
    const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: true, bevelSize: 1.5, bevelThickness: 1.5, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, 2, 0), skin); g.add(wing);
    const hump = new THREE.Mesh(new THREE.SphereGeometry(14, 14, 8).scale(1, 0.38, 1.9), skin); hump.position.set(0, 3, -4); g.add(hump);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(4, 10, 6).scale(1.3, 0.5, 1.8), new THREE.MeshBasicMaterial({ color: 0xff4020, toneMapped: false })); glass.position.set(0, 7.5, -22); g.add(glass);
    for (const x of [-62, -46, -30, -14, 14, 30, 46, 62]) {   // gun turrets + missile racks along the span
      const tur = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 2.4, 8), dark); tur.position.set(x, 5.2, 6 + Math.abs(x) * 0.18); g.add(tur);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 7, 6).rotateX(Math.PI / 2), dark); bar.position.set(x, 6, 2 + Math.abs(x) * 0.18); g.add(bar);
      for (const k of [-2.2, 2.2]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 8, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8d8d0, metalness: 0.3, roughness: 0.5 })); m.position.set(x + k, -1.5, 4 + Math.abs(x) * 0.18); g.add(m); }
    }
    const fl = []; for (const x of [-12, -4, 4, 12]) { const e = new THREE.Mesh(new THREE.CircleGeometry(2.4, 10), new THREE.MeshBasicMaterial({ color: 0xff8a30, toneMapped: false, side: THREE.DoubleSide })); e.position.set(x, 2.5, 28.5); g.add(e); fl.push(e); }
    for (const x of [-95, 95]) { const l = new THREE.Mesh(new THREE.SphereGeometry(1.4, 6, 4), new THREE.MeshBasicMaterial({ color: x < 0 ? 0xff2020 : 0x20ff40, toneMapped: false })); l.position.set(x, 3, 22); g.add(l); }
    g.userData.burn = (k) => { for (const e of fl) e.scale.setScalar(0.8 + (k || 1) * 0.4 + Math.random() * 0.15); };
    return g;
  }
  function bossHull(kind) {
    const g = new THREE.Group(), mat = (c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.62, roughness: 0.38 });
    const add = (geo, color, p, s) => { const m = new THREE.Mesh(geo, mat(color)); if (p) m.position.set(p[0], p[1], p[2]); if (s) m.scale.set(s[0], s[1], s[2]); g.add(m); return m; };
    if (kind === "b52") {
      add(new THREE.CapsuleGeometry(3.1, 48, 5, 10).rotateX(Math.PI / 2), 0x3e4a3a, [0, 2.2, 0]);
      add(new THREE.BoxGeometry(86, 0.7, 16), 0x55624c, [0, 2.4, -4]);
      add(new THREE.BoxGeometry(1.4, 11, 9), 0x3e4a3a, [0, 8, 20]);
      add(new THREE.BoxGeometry(18, 0.45, 7), 0x55624c, [0, 12, 18]);
      for (const s of [-1, 1]) for (const x of [14, 26]) add(new THREE.CylinderGeometry(1.15, 1.15, 8, 8).rotateZ(Math.PI / 2), 0x22262a, [s * x, 1.3, -3]);
      g.userData.span = 46;
    } else if (kind === "wing") {
      g.add(createFlyingWing(1)); g.userData.span = 52;
    } else if (kind === "dread") {
      add(new THREE.BoxGeometry(18, 7, 62), 0x14161c, [0, 3, 0]);
      add(new THREE.BoxGeometry(78, 1.3, 24), 0x101218, [0, 1.4, 2]);
      add(new THREE.ConeGeometry(6, 16, 5).rotateX(-Math.PI / 2), 0x0c0e12, [0, 3, -36]);
      for (const s of [-1, 1]) add(new THREE.BoxGeometry(5, 9, 12), 0x3a1212, [s * 22, 6, 8]);
      g.userData.span = 40;
    } else {
      add(new THREE.CapsuleGeometry(2.2, 40, 5, 8).rotateX(Math.PI / 2), 0x2a1218, [0, 2, 0]);
      for (const s of [-1, 1]) add(new THREE.CapsuleGeometry(1.5, 30, 4, 8).rotateX(Math.PI / 2), 0x1a0c12, [s * 16, 1.2, 6]);
      add(new THREE.TorusGeometry(18, 1.1, 8, 18).rotateX(Math.PI / 2), 0x401820, [0, 2, 0]);
      g.userData.span = 30;
    }
    return g;
  }
  const DUEL_GAP = 520, DUEL_TURN = 0.52;   // three-quarter chase so decks, wings and turrets read
  function spawnRedAce() {
    const t = spawnJetAhead(player.pos, false);
    t.redAce = true; t.hp = t.maxHp = 14; t.speed = 176; t.mode = "chase"; t.flyby = false;
    t.name = "RED ACE";
    try { dressRedAce(t.obj); attachJetSignature(t); } catch { /* ignore */ }
    const f = fwdFrom(player.yaw, player.pitch, V());
    t.pos.copy(player.pos).addScaledVector(f, 520); t.pos.y += 28;
    t.yaw = player.yaw + Math.PI; t.obj.position.copy(t.pos);
    events.toast?.("RED ACE INBOUND", "bad");
    try { showArcadeCallout("RED ACE INBOUND", "ace"); } catch { /* ignore */ }
    return t;
  }
  function spawnBoss() {
    const plan = bossPlan(L.n || 5) || { kind: "bomber", name: "STRATOFORTRESS", variant: 0 };
    const kind = plan.kind === "seven" ? "form" : plan.kind;
    const rank = Math.max(1, Math.round((L.n || 5) / 5));
    const obj = createBossMesh(plan.kind, plan.variant || 0);
    { const env = photoEnv || initEnv(renderer); obj.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) { o.material.envMap = env; o.material.needsUpdate = true; } }); try { applyBossSkin(obj, env); } catch (e) { console.warn(e); } }
    const scale = plan.kind === "seven" ? 1.45 : plan.kind === "bomber" ? 2.72 : obj.userData.mounts ? 2.55 : 3.7;
    obj.scale.setScalar(scale);
    obj.userData.radius = 96;
    const p = player.pos.clone().addScaledVector(fwdFrom(player.yaw, 0, V()), DUEL_GAP);
    p.y = Math.max(p.y + 36, groundAt(p.x, p.z) + 280);
    const b = addTarget("boss", obj, p, { hp: 52 + rank * 8, maxHp: 52 + rank * 8, yaw: player.yaw + DUEL_TURN, pitch: 0, speed: 120, clock: 0, missileAt: 4, anchor: p.clone(), laserDir: new THREE.Vector3(0, 0, 1), pods: [], name: plan.name, objective: true, form: kind === "form" });
    progress.boss = 0; L.objectives.push({ kind: "boss", need: 1, label: `Destroy ${b.name}` });
    const span = obj.userData.span || 40;
    const slots = [
      ["laser", 0, 3, span * 0.35],
      ["gun", -span * 0.45, 1, 2], ["gun", span * 0.45, 1, 2],
      ["msl", -span * 0.78, -1, 0], ["msl", span * 0.78, -1, 0],
      ["flare", -span * 0.22, -1, span * 0.2], ["flare", span * 0.22, -1, span * 0.2],
      ["mine", -span * 0.12, -2, -4], ["mine", span * 0.12, -2, -4],
    ];
    if (obj.userData.mounts) slots.splice(0, slots.length, ...obj.userData.mounts.map((m) => [m[0], m[1], m[2], m[3]]));   // b68: weapons sit on the dreadnought's real mounts
    if (plan.kind === "seven") {
      const keys = ["red", "camo", "black", "sand", "red", "camo", "black"];
      for (let i = 0; i < 7; i++) {
        const jet = createEnemyJet(keys[i], FOE_TYPES[keys[i]]);
        const t = addTarget("bossweapon", jet, p.clone(), { hp: 12 + rank, maxHp: 12 + rank, radius: 9, owner: b, local: V((i - 3) * 96, 0, 20), role: "gun", lane: i - 3, cool: 1 + i * 0.3, objective: false });
        b.pods.push(t);
      }
    } else {
      slots.forEach((s, i) => {
        let pod;
        if (s[0] === "gun" || s[0] === "msl" || s[0] === "laser") { pod = createBossTurret(s[0]); pod.scale.setScalar(Math.max(1.15, scale * 0.62)); }
        else {
        const pod = new THREE.Group(), metal = new THREE.Mesh(new THREE.CylinderGeometry(s[0] === "laser" ? 1.6 : 1.1, 1.4, s[0] === "msl" ? 8 : 5, 8).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: s[0] === "laser" ? 0xff2a20 : 0x3a414c, metalness: 0.7, roughness: 0.35 }));
        pod.add(metal);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: s[0] === "flare" ? 0xffe14d : s[0] === "mine" ? 0x66ffcc : 0xff5c21, toneMapped: false }));
        eye.position.z = 3; pod.add(eye);
        }
        const hp0 = (s[0] === "laser" ? 16 : s[0] === "msl" ? 12 : 10) + rank;
        const t = addTarget("bossweapon", pod, p.clone(), { hp: hp0, maxHp: hp0, radius: s[0] === "laser" ? 26 : s[0] === "gun" || s[0] === "msl" ? 22 : 16, owner: b, local: V(s[1], s[2], s[3]), role: s[0], cool: 1.2 + i * 0.25, objective: false });
        if (s[0] === "laser") b.laserPod = t;
        b.pods.push(t);
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1600, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3520, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      beam.visible = false; beam.scale.setScalar(1 / scale); obj.add(beam); b.beam = beam;   // b68: beam is placed at the emitter every frame
    }
    setAlert("BOSS - DESTROY EVERY WEAPON", 5); events.toast?.(b.name, "bad"); audio.warn?.();
  }
  function updateBoss(b, dt) {
    b.clock += dt;
    const pf = fwdFrom(player.yaw, 0, V()), ahead = b.pos.clone().sub(player.pos).dot(pf);
    const desired = THREE.MathUtils.clamp(player.speed * (ahead > 700 ? 0.8 : 1.02), 110, 190);
    b.speed += (desired - b.speed) * dt * 0.35;
    b.yaw += wrapPi(player.yaw + DUEL_TURN + Math.sin(b.clock * 0.4) * 0.05 - b.yaw) * dt * 0.35;   // b73: stays ahead, slightly yawed so the hull reads
    b.pitch = Math.sin(b.clock * 0.5) * 0.04;
    const A = b.anchor;   // b63: b.pos is the mesh position, so the sway/bob offsets must not be integrated into it
    if (A.y < groundAt(A.x, A.z) + 220) b.pitch = 0.25;
    fwdFrom(player.yaw, b.pitch, b.vel).multiplyScalar(b.speed); A.addScaledVector(b.vel, dt);   // b63: it travels along your heading while turned sideways
    { const dx = A.x - player.pos.x, dz = A.z - player.pos.z, d = Math.hypot(dx, dz);
      if (d > 950) { const k = Math.min(1, (d - 950) / 600) * dt * 0.6; A.x -= (dx - pf.x * DUEL_GAP) * k; A.z -= (dz - pf.z * DUEL_GAP) * k; } }   // never leaves you searching for it
    const sway = Math.sin(b.clock * 0.62) * 70;
    const bob = Math.sin(b.clock * 0.85) * 26;
    const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);   // b63: sway is left-right across your view
    b.obj.position.set(A.x + rx * sway, A.y + bob, A.z + rz * sway);
    b.obj.rotation.set(b.pitch, b.yaw, Math.sin(b.clock * 0.62) * 0.07, "YXZ");
    b.obj.userData.burn?.(1);
    if (b.obj.userData.dish) b.obj.userData.dish.rotation.y += dt * 1.6;
    b.obj.updateMatrixWorld(true);
    const turn = Math.floor(b.clock / 2.8) % 5, order = ["gun", "msl", "flare", "mine", "laser"];
    if (b.pods.length && !b.pods.some((q) => q.role === "flare") && (b.flT = (b.flT ?? 7) - dt) <= 0) { b.flT = 10; enemyFlares(b, null); }   // b68: hull flares
    if (b.scars) for (const sc of b.scars) {   // b68: knocked-out weapons burn and smoke on the hull
      const w = V().copy(sc).multiplyScalar(b.obj.scale.x || 1).applyEuler(b.obj.rotation).add(b.obj.position);
      if (Math.random() < dt * 22) puff(w, V((Math.random() - 0.5) * 8, 18, (Math.random() - 0.5) * 8), 10, 42, 3.6, Math.random() < 0.45 ? 0x1c1c20 : 0x4a4038);
      if (Math.random() < dt * 24) fx(w, V(0, 12, 0), 10, 3.2, 0.5, Math.random() < 0.5 ? 0xff6a18 : 0xffc060);
      if (Math.random() < dt * 10) fx(w, V((Math.random() - 0.5) * 4, 6, (Math.random() - 0.5) * 4), 6, 1.4, 0.35, 0xff3a12);
    }
    for (const p of b.pods) if (p.alive) {
      if (b.form) {
        const w = b.clock * 0.9 + p.lane;
        { const lx = p.lane * 96 + Math.sin(w) * 28, lz = 24 + Math.sin(w * 0.7) * 16; p.local.set(-lz, Math.cos(w * 1.3) * 24, lx); }   // b63: squadron stays spread across your view
        p.obj.rotation.set(Math.sin(w) * 0.2, b.yaw + Math.cos(w) * 0.4, Math.sin(w) * 0.5, "YXZ");
      }
      p.pos.copy(p.local).multiplyScalar(b.obj.scale.x || 1).applyEuler(b.obj.rotation).add(b.obj.position);
      if (!b.form) p.obj.rotation.copy(b.obj.rotation);
      p.obj.position.copy(p.pos); p.vel.copy(b.vel); p.cool -= dt;
      if (p.obj.userData.pivot) {   // b68: turrets track you
        p.obj.updateMatrixWorld(true); const lc = p.obj.worldToLocal(V().copy(player.pos)), pv = p.obj.userData.pivot;
        pv.rotation.y += wrapPi(Math.atan2(-lc.x, -lc.z) - pv.rotation.y) * Math.min(1, dt * 2.5);
        p.obj.userData.elev.rotation.x = THREE.MathUtils.clamp(Math.atan2(lc.y, Math.hypot(lc.x, lc.z)), -0.35, 0.9);
        p.obj.updateMatrixWorld(true);
      }
      const role = p.role || "gun";
      if (p.cool > 0 || order[turn] !== role) continue;
      p.cool = 2.4 + Math.random();
      const tp = p.obj.userData.tips;   // b68: every weapon fires from its own barrel / tube
      if (role === "gun" && tp) for (const tip of tp) { const o = tip.getWorldPosition(V()); enemyShot(o, 0.08); fx(o, null, 7, 16, 0.14, 0xffc070); }
      else if (role === "gun" || role === "mine") enemyShot(p.pos, role === "mine" ? 0.16 : 0.08);
      else if (role === "msl" && threatAhead(b.pos) && airMissiles() < maxMsl()) { const o = tp ? tp[0].getWorldPosition(V()) : p.pos.clone(); launchSam({ pos: o, vel: b.vel, speed: b.speed }, "jet"); puff(o, V(0, 6, 0), 6, 22, 1.6, 0xd8d8d8); fx(o, null, 9, 20, 0.2, 0xffa040); }
      else if (role === "flare") enemyFlares(b, null);
    }
    const lp = b.laserPod && b.laserPod.alive, phase = b.clock % 14, laser = lp && phase > 12.2, charge = lp && phase > 10.5 && phase <= 12.2;
    if (b.beam) b.beam.visible = !!laser;
    if (lp) {   // b68: the beam comes out of the laser emitter, charging first
      const lo = b.laserPod.obj.userData, ep = lo.tips ? lo.tips[0].getWorldPosition(V()) : b.laserPod.pos.clone();
      if (lo.lens) lo.lens.scale.setScalar(charge ? 1 + (phase - 10.5) * 1.5 : laser ? 2.4 + Math.random() * 0.4 : 1);
      if (!laser) b.laserDir.copy(V().subVectors(player.pos, ep).normalize());
      if (b.beam) {
        b.beam.position.copy(b.obj.worldToLocal(V().copy(ep).addScaledVector(b.laserDir, 800)));
        b.beam.quaternion.copy(b.obj.quaternion).invert().multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.laserDir));
      }
      if (charge) { setAlert("BOSS LASER - BREAK AWAY", 0.3); if (Math.random() < dt * 25) fx(ep, null, 3, 9, 0.18, 0xff5030); }
      if (laser) {
        const dir = b.laserDir, rel = V().subVectors(player.pos, ep), along = rel.dot(dir);
        if (along > 0 && along < 1600 && rel.addScaledVector(dir, -along).length() < 28) damagePlayer(16 * dt, null, true);
      }
    }
  }
  function updateJet(t, dt, hostile) {
    if (t.doom) {
      t.doom -= dt; t.pitch -= dt * 0.07; t.bank += dt * 0.9;
      fwdFrom(t.yaw, t.pitch, t.vel).multiplyScalar(t.speed); t.vel.y -= 18;
      t.pos.addScaledVector(t.vel, dt); t.obj.rotation.set(t.pitch, t.yaw, -t.bank, "YXZ");
      if (Math.random() < dt * 18) { puff(t.pos.clone(), V(0,12,0), 4, 15, 2.5, 0xc4b49a); fx(t.pos.clone(), V(0,6,0), 5, 1, 0.5, 0xff8228, 0, 1); }
      if (t.doom <= 0 || t.pos.y < groundAt(t.pos.x,t.pos.z) + 4) kill(t);
      return;
    }
    if (t.heli) { updateHeli(t, dt, hostile); return; }
    if (t.mode === "flee" || t.mode === "cross" || t.mode === "head") { updateEvader(t, dt); return; }
    jetThreat(t, dt);
    tA.subVectors(player.pos, t.pos);
    const dist = tA.length(); hostile *= assist ? 0.55 + 0.45 * skill : 1; dogfightCues(t, dist);
    let goal = tB.copy(player.pos).addScaledVector(player.vel, Math.min(0.5, dist / Math.max(400, t.speed + 600)) * (1 - 0.35 * ezv()));   // b68: smooth lead-pursuit (intercept time), still weaker for beginners
    fwdFrom(t.yaw, t.pitch, tC);
    const inFront = tC.dot(tA) > 0;
    if (t.flyby) {
      // fly a close pass by the player's wing, then turn around for a dogfight
      tE.set(-player.vel.z, 0, player.vel.x).normalize();
      goal = tB.copy(player.pos).addScaledVector(player.vel, Math.min(1.4, dist / 350)).addScaledVector(tE, t.off); goal.y += (t.off > 0 ? 25 : -20);
      if (!inFront && dist < 500) t.flyby = false;
      const rel = tD.copy(t.vel).sub(player.vel), clos = rel.dot(tA) / Math.max(1, dist);
      if (t.fb === 0 && dist < 1500 && clos > 150 && dist / clos < 1.15) { t.fb = 1; audio.flyby(Math.min(1, 1.2 - dist / 1800)); }
      if (t.fb === 1 && dist < 130 && !t.cc) { t.cc = 1; events.toast?.("Close call!"); }
    } else if (dist < 220 && inFront) { goal = tB.copy(t.pos).addScaledVector(tC, 300).add(tD.set(Math.cos(t.t) * 400, 120, Math.sin(t.t) * 400)); }
    const gx = goal.x - t.pos.x, gz = goal.z - t.pos.z, gy = goal.y - t.pos.y;
    // b24: they jink left and right in a dogfight; you follow with small corrections
    t.jinkT = (t.jinkT || 0) - dt; if (t.jinkT <= 0) { t.jinkT = 1.2 + Math.random() * 1.8; t.jinkDir = Math.random() < 0.5 ? -1 : 1; t.jinkAmp = 0.2 + Math.random() * 0.35; }
    const jk = dist < 1100 ? 1 : 0.3;
    t.jinkS = (t.jinkS || 0) + (t.jinkDir * t.jinkAmp * jk * (inFront ? 0.5 : 1) - (t.jinkS || 0)) * Math.min(1, dt * 1.4);   // b68: jinks flow as swooping S-curves, no snapping
    const wantYaw = Math.atan2(-gx, -gz) + t.jinkS;
    const turn = (0.58 + L.difficulty * 0.3) * (1 - 0.5 * ezv()) * (t.redAce ? 1.85 : 1);   // beginners: the jets turn slower than the player can
    let yr = THREE.MathUtils.clamp(wrapPi(wantYaw - t.yaw) * 1.3, -turn, turn);
    if (t.breakT > 0) yr = t.breakDir * (t.redAce ? 3.1 : 2.2);
    if (!t.breakT && dist < 900 && t.speed < player.speed * 0.92) { t.scissor = (t.scissor || 0) + dt; yr += Math.sin(t.scissor * 2.4) * 0.85; }
    t.yr = (t.yr || 0) + (yr - (t.yr || 0)) * Math.min(1, dt * 3.2);   // b68: turn rate builds up and eases off like a real airframe (roll-in, then pull)
    t.yaw += t.yr * dt;
    { const bk = THREE.MathUtils.clamp(Math.atan(t.speed * t.yr / 9.81 * 0.09), -1.3, 1.3);   // b68: bank follows the coordinated-turn angle
      t.bank += (-bk - t.bank) * Math.min(1, dt * 3); }
    t.cruise = t.cruise || t.speed; t.speed += ((t.cruise * (1 - 0.1 * Math.min(1, Math.abs(t.yr) / Math.max(0.3, turn)))) - t.speed) * Math.min(1, dt * 0.6);   // b68: bleeds a little speed in hard turns
    let wantPitch = THREE.MathUtils.clamp(Math.atan2(gy, Math.hypot(gx, gz)), -0.5, 0.5);
    if (t.breakT > 0) wantPitch = t.pull * 0.45;
    const g = groundAt(t.pos.x, t.pos.z);
    if (t.pos.y - g < 160) wantPitch = 0.45;
    t.pitch += (wantPitch - t.pitch) * dt * 1.2;
    const pf = fwdFrom(player.yaw, player.pitch, V()), onSix = pf.dot(tD.subVectors(t.pos, player.pos).normalize()) > 0.65 && pf.dot(fwdFrom(t.yaw, t.pitch, V())) > 0.3;
    if (onSix && dist < 1500) { const desired = THREE.MathUtils.clamp(player.speed * (dist > 700 ? 0.9 : 0.98), 120, 230); t.speed += (desired - t.speed) * Math.min(1, dt * 0.8); t.cruise = t.speed; }
    else if (dist > 820) { const desired = THREE.MathUtils.clamp(player.speed * 0.92, 140, 240); t.speed += (desired - t.speed) * Math.min(1, dt * 0.7); t.cruise = t.speed; }
    fwdFrom(t.yaw, t.pitch, t.vel).multiplyScalar(t.speed);
    t.pos.addScaledVector(t.vel, dt);
    { const d = t.pos.distanceTo(player.pos); if (d < 86) { tA.subVectors(t.pos, player.pos); if (tA.lengthSq() < 1) tA.set(1, 0.25, 0); t.pos.copy(player.pos).addScaledVector(tA.normalize(), 86); t.breakT = Math.max(t.breakT || 0, 0.9); t.breakDir = t.breakDir || 1; } }
    t.obj.rotation.set(t.pitch, t.yaw, -t.bank, "YXZ");
    t.obj.userData.beacon.visible = Math.sin(t.t * 7) > 0;
    t.obj.userData.burn?.(1, 0.9);
    try { tickJetSignature(t, scene, elapsed, puff); } catch { /* ignore */ }
    if (!t.rb) t.rb = rbStart(JET_TRAIL);
    tD.set(0, 0.2, 8.2).applyEuler(t.obj.rotation).add(t.pos);
    rbEmit(t.rb, tD);
    if (t.redAce) { try { tickRedAce(t, dt, player, (ac) => enemyFlares(ac, null)); } catch { /* ignore */ } }
    if (t.obj.userData.beacon) { t.obj.userData.beacon.visible = true; if (t.obj.userData.beacon.material?.color) t.obj.userData.beacon.material.color.setRGB(4.2, 0.35, 0.22); }
    t.manT = (t.manT || 0) - dt;
    if (t.manT <= 0 && dist < 1400) {
      t.manT = 2.4 + Math.random() * 2.2;
      const pick = Math.random();
      if (pick < 0.34) { t.rollT = 1.05; t.rollDir = Math.random() < 0.5 ? -1 : 1; }
      else if (pick < 0.67) { t.breakT = 1.4; t.breakDir = Math.random() < 0.5 ? -1 : 1; t.pull = 1; }
      else { t.breakT = 1.1; t.breakDir = Math.random() < 0.5 ? -1 : 1; t.pull = -0.4; }
    }
    if (t.rollT) { t.rollT = Math.max(0, t.rollT - dt); t.rollA = (t.rollA || 0) + (t.rollDir || 1) * dt * Math.PI * 2 / 1.05; if (!t.rollT) t.rollA = 0; }
    t.obj.rotation.z = -t.bank - (t.rollA || 0);
    if (!t.flyby && hostile > 0 && dist < 3600) {   // Build 89: aggressive dogfight missiles
      const ang = tC.angleTo(tA.normalize());
      t.cool -= dt;
      const headOn = tB.subVectors(t.pos, player.pos).dot(fwdFrom(player.yaw, player.pitch, tD)) > 0;
      if (dist < 1800 && ang < 0.38 && t.cool <= 0) { t.burst = assist ? 4 : 7; t.cool = (1.3 - hostile * 0.35) * (assist ? 1.15 : 1) * fireK(); }
      const lkJ = lockRamp(t, dt, hostile > 0.1 && dist > 280 && dist < 3600 && ang < 0.95 && gload < 2.1);
      if (t.elk > 0.5 && tB.subVectors(t.pos, player.pos).dot(fwdFrom(player.yaw, player.pitch, tD)) < 0) sixT = 1.2;   // b33: bandit locking from behind
      t.mcool = (t.mcool ?? 5) - dt;
      if (stealthT <= 0 && (lkJ || (headOn && dist < 2600 && ang < 0.7) || dist < 1500) && t.mcool <= 0 && airMissiles() < maxMsl()) { t.mcool = headOn ? 6 + Math.random() * 4 : 8 + Math.random() * 5; launchSam({ pos: t.pos, vel: t.vel, speed: t.speed }, "jet"); setAlert("INCOMING MISSILE", 1.8); events.toast?.("INCOMING MISSILE", "bad"); try { audio.warn?.(); } catch { /* ignore */ } }
      if (t.burst > 0 && canEnemyShoot(t, 2200) && (t.bc = (t.bc || 0) - dt) <= 0) { t.burst--; t.bc = 0.07; enemyShot(tD.copy(t.pos).addScaledVector(tC, 6), 0.04 * (1.7 - hostile) * (assist ? 1.4 : 1)); }
    }
  }
  // b21: enemies fire far less: slower rates (x3 on levels 1-3, x2.4 at level 10, easing back to x1.3), fewer live shots at once
  // beginner levels: enemy guns / flak are basically harmless; missiles are the only real threat
  function gunDmgK() { return ezv() >= 0.6 ? 0.55 : 0.92; }
  // enemy missile lock: builds slowly while the player flies straight and level at them, decays 3x faster when he turns
  function lockRamp(t, dt, cond) { if (stealthT > 0) { t.elk = 0; return false; } t.elk = cond ? (t.elk || 0) + dt : Math.max(0, (t.elk || 0) - dt * 2.2); return t.elk >= (1.0 + 1.1 * ezv()); }
  function fireK() { return 1.3 + 1.7 * ezv(); }
  function enemyShot(origin, spread) {
    if (landing || (ops && (ops.mode === "rollout" || ops.mode === "turn"))) return;
    // b69: Visible, dodgeable incoming tracer streams from enemy jets, AA, ground guns & boss turrets
    { let live = 0; for (const b of bullets) if (b.enemy && !b.atAlly) live++; if (live >= (ezv() > 0.5 ? 28 : 42)) return; }
    const spd = 560;
    const lead = origin.distanceTo(player.pos) / spd;
    tA.copy(player.pos).addScaledVector(player.vel, lead * 0.65).sub(origin).normalize();
    spread *= 1 + 3.8 * ezv();
    tA.x += (Math.random() - 0.5) * spread * 2; tA.y += (Math.random() - 0.5) * spread * 2; tA.z += (Math.random() - 0.5) * spread * 2;
    bullets.push({ p: origin.clone(), v: tA.normalize().multiplyScalar(spd), life: 2.6, enemy: true });
    fx(origin, null, 2.6, 0.45, 0.07, 0xff5a28, 0, 0);
    fx(origin, null, 1.2, 0.22, 0.04, 0xffd090, 0, 0);
  }

  // ---------- weapon camera (green circle under the radar) ----------
  // A small off-screen render of the latest missile / bomb, chasing it until it hits (explosion hold) or misses (fade out).
  const WC = { state: "idle", obj: null, label: "", t: 0, canvas: null, ctx: null, rt: null, buf: null, img: null, lastDraw: 0, lastP: V(), lastV: V(), camP: V(), cam: null, lut: null, dist: 0, flash: 0 };
  let WCS = 160;   // b21: resized to the on-screen size x device pixel ratio (sharp, no low-res render target)
  let wcSlow = 1;   // slow-mo factor for the last moments before a weapon hits
  function attachWeaponCam(canvas) {
    WC.canvas = canvas; canvas.width = canvas.height = WCS; WC.ctx = canvas.getContext("2d");
    WC.cam = new THREE.PerspectiveCamera(62, 1, 0.18, 20000);
    wcResize(true);
    WC.lut = new Uint8Array(256); for (let i = 0; i < 256; i++) WC.lut[i] = Math.min(255, Math.round(255 * Math.pow(Math.min(1, (i / 255) * 1.5), 0.45)));
    wcStandby();
  }
  function wcResize(force) {
    const css = WC.canvas.clientWidth || 120, want = Math.max(220, Math.min(440, Math.round(css * Math.min(3, window.devicePixelRatio || 1))));
    if (!force && want === WCS) return;
    WCS = want; WC.canvas.width = WC.canvas.height = WCS;
  }
  const ST = { maskScene: null, maskCam: null, ringScene: null, ring: null, saved: [] };
  function ensureStencilKit() {
    if (ST.maskScene) return;
    ST.maskCam = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.05, 2);
    const maskMat = new THREE.MeshBasicMaterial({
      colorWrite: false, depthWrite: false, depthTest: false, fog: false,
      stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilRef: 1,
      stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp,
    });
    ST.maskScene = new THREE.Scene();
    const maskMesh = new THREE.Mesh(new THREE.CircleGeometry(0.498, 64), maskMat);
    maskMesh.position.z = -0.5;
    ST.maskScene.add(maskMesh);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x4dff84, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide,
    });
    ST.ring = new THREE.Mesh(new THREE.RingGeometry(0.455, 0.498, 64), ringMat);
    ST.ring.position.z = -0.5;
    ST.ringScene = new THREE.Scene();
    ST.ringScene.add(ST.ring);
  }
  function setSceneStencil(on) {
    if (on) {
      ST.saved.length = 0;
      scene.traverse((o) => {
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
        if (!mats) return;
        for (const m of mats) {
          if (!m) continue;
          ST.saved.push(m, m.stencilWrite, m.stencilFunc, m.stencilRef, m.stencilFuncMask, m.stencilFail, m.stencilZFail, m.stencilZPass);
          // Three.js only enables STENCIL_TEST when stencilWrite is true; Keep ops leave the circle mask intact.
          m.stencilWrite = true;
          m.stencilFunc = THREE.EqualStencilFunc;
          m.stencilRef = 1;
          m.stencilFuncMask = 0xff;
          m.stencilFail = THREE.KeepStencilOp;
          m.stencilZFail = THREE.KeepStencilOp;
          m.stencilZPass = THREE.KeepStencilOp;
        }
      });
    } else {
      for (let i = 0; i < ST.saved.length; i += 8) {
        const m = ST.saved[i];
        m.stencilWrite = ST.saved[i + 1];
        m.stencilFunc = ST.saved[i + 2];
        m.stencilRef = ST.saved[i + 3];
        m.stencilFuncMask = ST.saved[i + 4];
        m.stencilFail = ST.saved[i + 5];
        m.stencilZFail = ST.saved[i + 6];
        m.stencilZPass = ST.saved[i + 7];
      }
      ST.saved.length = 0;
    }
  }
  const BLIT = { rt: null, scene: null, cam: null, mesh: null, mat: null };
  function ensureCircleBlit() {
    if (BLIT.mesh) return;
    BLIT.mat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
      uniforms: { tMap: { value: null }, uRim: { value: new THREE.Color(0x4dff84) } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `varying vec2 vUv; uniform sampler2D tMap; uniform vec3 uRim;
        void main(){
          vec2 p = vUv * 2.0 - 1.0; float r = length(p);
          if (r > 1.0) discard;
          vec3 src = texture2D(tMap, vUv).rgb;
          float lum = dot(src, vec3(0.30, 0.59, 0.11));
          vec3 cold = vec3(0.02, 0.10, 0.04);
          vec3 mid = vec3(0.10, 0.52, 0.16);
          vec3 hot = vec3(0.82, 1.0, 0.58);
          vec3 col = lum < 0.42 ? mix(cold, mid, lum / 0.42) : mix(mid, hot, (lum - 0.42) / 0.58);
          float scan = 0.86 + 0.14 * sin(vUv.y * 240.0);
          col *= scan;
          float rim = smoothstep(0.86, 0.935, r) * (1.0 - smoothstep(0.965, 1.0, r));
          col = mix(col, uRim * 1.28, rim * 0.92);
          gl_FragColor = vec4(col, 1.0 - smoothstep(0.972, 1.0, r));
        }`,
    });
    BLIT.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), BLIT.mat);
    BLIT.mesh.frustumCulled = false;
    BLIT.scene = new THREE.Scene();
    BLIT.scene.add(BLIT.mesh);
    BLIT.cam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  }
  function insetTarget(cssW) {
    const pr = renderer.getPixelRatio();
    const size = Math.max(128, Math.min(512, Math.round(cssW * pr)));
    if (!BLIT.rt || BLIT.rt.width !== size) {
      BLIT.rt?.dispose();
      BLIT.rt = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
    }
    return BLIT.rt;
  }
  function renderInset(cam, cssX, cssY, cssW, cssH, rimHex = 0x4dff84) {
    ensureCircleBlit();
    const canvas = renderer.domElement;
    const cssWdt = canvas.clientWidth || innerWidth;
    const cssHgt = canvas.clientHeight || innerHeight;
    const rt = insetTarget(Math.max(cssW, cssH));
    const prevTM = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(rt);
    renderer.setScissorTest(false);
    // Render-target viewport is already in target pixels. setViewport() would scale by pixelRatio again.
    renderer.clear();
    renderer.render(scene, cam);
    renderer.setRenderTarget(null);
    renderer.toneMapping = prevTM;
    BLIT.cam.left = 0; BLIT.cam.right = cssWdt; BLIT.cam.top = cssHgt; BLIT.cam.bottom = 0;
    BLIT.cam.updateProjectionMatrix();
    BLIT.mesh.position.set(cssX + cssW / 2, cssHgt - cssY - cssH / 2, 0);
    BLIT.mesh.scale.set(cssW, cssH, 1);
    BLIT.mat.uniforms.tMap.value = rt.texture;
    BLIT.mat.uniforms.uRim.value.setHex(rimHex);
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, cssWdt, cssHgt);
    renderer.render(BLIT.scene, BLIT.cam);
    renderer.autoClear = auto;
  }
  function wcStandby() {
    const c = WC.ctx; if (!c) return;
    c.fillStyle = "#03140a"; c.fillRect(0, 0, WCS, WCS);
    c.fillStyle = "rgba(90,255,150,0.08)";
    for (let y = 0; y < WCS; y += 4) c.fillRect(0, y, WCS, 1);
    c.strokeStyle = "rgba(70,255,140,0.55)"; c.lineWidth = 1.4;
    c.beginPath(); c.arc(WCS / 2, WCS / 2, WCS * 0.22, 0, Math.PI * 2); c.stroke();
    c.fillStyle = "rgba(180,255,190,0.92)"; c.font = "bold 11px monospace"; c.textAlign = "center";
    c.fillText("MSL CAM", WCS / 2, WCS / 2 - 4); c.fillText("STANDBY", WCS / 2, WCS / 2 + 14);
    if (WC.canvas) { WC.canvas.style.opacity = 1; WC.canvas.dataset.live = "0"; WC.canvas.style.background = "#04140c"; if (WC.canvas.parentElement) { WC.canvas.parentElement.classList.add("live"); WC.canvas.parentElement.style.background = "#04140c"; } }
  }
  const wcQ = [];
  function weaponGap(o) {
    const tg = camTarget(o);
    return tg && o?.p ? tg.pos.distanceTo(o.p) : 1e9;
  }
  function wcNext() {
    let best = -1, bd = 1e9;
    for (let i = 0; i < wcQ.length; i++) {
      const q = wcQ[i];
      if (!(q.obj.active || q.obj.result == null)) continue;
      const d = weaponGap(q.obj);
      if (d < bd) { bd = d; best = i; }
    }
    if (best < 0) { wcQ.length = 0; return false; }
    const q = wcQ.splice(best, 1)[0];
    wcStart(q.obj, q.label);
    return true;
  }
  function watchWeapon(obj, label) {
    if ((WC.state === "follow" || WC.state === "boom") && WC.obj) {
      if (WC.state === "follow" && weaponGap(obj) + 8 < weaponGap(WC.obj)) { wcQ.push({ obj: WC.obj, label: WC.label }); wcStart(obj, label); }
      else wcQ.push({ obj, label });
    } else wcStart(obj, label);
  }
  function wcStart(obj, label) { wcResize(false); WC.obj = obj; WC.label = label === "BOMB" ? "BOMB CAM" : "MSL CAM"; WC.state = "follow"; WC.t = 0; WC.lastP.copy(obj.p); WC.lastV.copy(obj.v); WC.camP.copy(obj.p); WC.boomP = WC.boomP || V(); WC.boomP.copy(obj.p); if (WC.canvas?.parentElement) WC.canvas.parentElement.classList.add("live"); }
  function previewTarget() {
    const ok = (t) => t && t.alive && !t.submerged && t.kind !== "ally" && t.kind !== "balloon" && t.pos.distanceTo(player.pos) < 14000;
    if (ok(lockTarget)) return lockTarget;
    if (ok(lockCand)) return lockCand;
    if (ok(selTgt)) return selTgt;
    if (ok(bombLock)) return bombLock;
    return null;
  }
  function camTarget(o) {
    if (o?.target && o.target.alive) return o.target;
    const preview = previewTarget();
    if (preview) return preview;
    let best = null, bd = 1e9;
    const origin = o?.p || player.pos;
    for (const t of targets) {
      if (!t.alive || t.submerged || t.kind === "ally" || t.kind === "balloon") continue;
      const d = t.pos.distanceTo(origin);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  function placeBoomCam() {
    boomCamPose(WC.boomP || WC.lastP, WC.lastV, WC.camP);
    const gy = groundAt(WC.camP.x, WC.camP.z) + 5;
    if (WC.camP.y < gy) WC.camP.y = gy;
  }
  function updateWeaponCam(dt) {
    // slow-mo for the last ~0.45 s (game time) before impact, and briefly into the explosion
    { let want = 1; if (WC.state === "follow" && WC.obj && WC.obj.active && WC.tgt && WC.tgt.alive) { const sp = Math.max(60, WC.obj.v.length()); if (WC.dist / sp < 0.45) want = 0.38; } else if (WC.state === "boom" && WC.t < 0.45) want = 0.45;
      wcSlow += (want - wcSlow) * Math.min(1, 6 * dt / Math.max(0.05, wcSlow)); }
    if (WC.state === "pre") {
      const tg = previewTarget();
      if (tg) { WC.tgt = tg; WC.label = "MSL CAM"; }
      else { WC.state = "idle"; if (WC.canvas) wcStandby(); }
    }
    if (WC.state === "idle" || !WC.canvas) {
      const tg = WC.canvas ? previewTarget() : null;
      if (tg) { WC.state = "pre"; WC.tgt = tg; WC.label = "MSL CAM"; }
      else { if (WC.canvas) wcStandby(); return; }
    }
    WC.t += (WC.state === "boom" || WC.state === "fade") ? frameDt : dt;
    if (WC.state === "follow") {
      const o = WC.obj;
      if (o.active) {
        WC.lastP.copy(o.p); WC.lastV.copy(o.v);
        WC.tgt = camTarget(o); WC.dist = WC.tgt ? WC.tgt.pos.distanceTo(o.p) : 0;
        if (WC.tgt) {
          noseCamPose(o, WC.tgt, WC.camP, WC.boomP);
          WC.boomP.copy(WC.tgt.pos);
        } else {
          noseCamPose(o, null, WC.camP, WC.boomP || (WC.boomP = V()));
        }
      } else {
        WC.boomP.copy(WC.tgt?.pos || WC.lastP);
        placeBoomCam();
        WC.state = o.result === "hit" ? "boom" : "fade"; WC.t = 0; if (WC.state === "fade" && wcNext()) return;
      }
    } else if (WC.state === "boom") {
      placeBoomCam();
      if (WC.t > 0.6) { if (!wcNext()) { WC.state = "fade"; WC.t = 0; } }
    }
    else if (WC.state === "fade") { if (WC.t > 0.9) { if (!wcNext()) { WC.state = "idle"; wcStandby(); } } }
  }
  const LZ = { canvas: null, ctx: null, cam: null, last: 0 };
  function renderLockZoom() {
    const canvas = LZ.canvas || (LZ.canvas = document.getElementById("lock-zoom"));
    if (canvas) canvas.dataset.live = "0";
  }
  function renderWeaponCam() {
    if (!WC.canvas) return;
    const now = performance.now();
    if (now - (WC.lastDraw || 0) < 55) return;
    WC.lastDraw = now;
    if (WC.state === "idle") { wcStandby(); return; }
    const pre = WC.state === "pre";
    if (pre) {
      const tg = WC.tgt; if (!tg || !tg.alive) { WC.state = "idle"; wcStandby(); return; }
    }
    const c = WC.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#03140a";
    c.fillRect(0, 0, WCS, WCS);
    const K = WCS / 160;
    const cx = WCS / 2, cy = WCS / 2;
    c.fillStyle = "rgba(70,255,140,0.07)";
    for (let y = 0; y < WCS; y += Math.max(2, 3 * K)) c.fillRect(0, y, WCS, Math.max(1, K));
    const distM = WC.dist > 0 ? WC.dist : (WC.tgt && WC.obj ? WC.tgt.pos.distanceTo(WC.obj.p || WC.lastP) : (WC.tgt && player ? WC.tgt.pos.distanceTo(player.pos) : 0));
    if (WC.tgt && WC.tgt.alive) {
      const sc = Math.max(0.42, Math.min(1.45, 820 / Math.max(160, distM || 820)));
      const air = WC.tgt.kind === "jet" || WC.tgt.heli;
      c.save();
      c.translate(cx, cy + 3 * K);
      c.scale(sc, sc);
      c.fillStyle = "rgba(150,255,175,0.88)";
      c.strokeStyle = "rgba(210,255,220,0.95)";
      c.lineWidth = 1.3 * K;
      if (air) {
        c.beginPath();
        c.moveTo(0, -16 * K); c.lineTo(3.2 * K, -4 * K); c.lineTo(18 * K, 2 * K); c.lineTo(18 * K, 5 * K);
        c.lineTo(4 * K, 4 * K); c.lineTo(3 * K, 14 * K); c.lineTo(8 * K, 16 * K); c.lineTo(8 * K, 18 * K);
        c.lineTo(0, 15 * K); c.lineTo(-8 * K, 18 * K); c.lineTo(-8 * K, 16 * K); c.lineTo(-3 * K, 14 * K);
        c.lineTo(-4 * K, 4 * K); c.lineTo(-18 * K, 5 * K); c.lineTo(-18 * K, 2 * K); c.lineTo(-3.2 * K, -4 * K);
        c.closePath(); c.fill(); c.stroke();
      } else {
        c.fillRect(-12 * K, -6 * K, 24 * K, 12 * K);
        c.strokeRect(-12 * K, -6 * K, 24 * K, 12 * K);
      }
      c.restore();
    }
    c.save();
    c.translate(cx, cy);
    c.rotate(elapsed * 1.85);
    c.strokeStyle = "rgba(70,255,140,0.98)";
    c.lineWidth = 1.8 * K;
    c.beginPath(); c.arc(0, 0, 28 * K, 0.18, 1.22); c.stroke();
    c.beginPath(); c.arc(0, 0, 28 * K, 1.92, 2.96); c.stroke();
    c.beginPath(); c.arc(0, 0, 28 * K, 3.32, 4.36); c.stroke();
    c.beginPath(); c.arc(0, 0, 28 * K, 5.06, 6.10); c.stroke();
    c.beginPath();
    c.moveTo(-22 * K, 0); c.lineTo(-8 * K, 0); c.moveTo(8 * K, 0); c.lineTo(22 * K, 0);
    c.moveTo(0, -22 * K); c.lineTo(0, -8 * K); c.moveTo(0, 8 * K); c.lineTo(0, 22 * K);
    c.stroke();
    c.restore();
    c.strokeStyle = "rgba(120,255,170,0.55)";
    c.lineWidth = 1.1 * K;
    c.beginPath(); c.arc(cx, cy, 36 * K, 0, Math.PI * 2); c.stroke();
    c.fillStyle = "rgba(232,244,240,0.96)";
    c.font = "bold " + Math.round(9 * K) + "px monospace";
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(WC.label || "MSL CAM", cx, 14 * K);
    if ((WC.state === "follow" || pre) && WC.tgt && WC.tgt.alive) {
      const tag = WC.tgt.kind === "jet" || WC.tgt.heli ? "AIR" : WC.tgt.kind === "ship" ? "SHIP" : WC.tgt.kind === "sam" ? "SAM" : WC.tgt.kind === "base" ? "BASE" : WC.tgt.kind === "tank" || WC.tgt.kind === "jeep" ? "TANK" : kindName(WC.tgt);
      c.fillStyle = "rgba(180,255,190,1)"; c.font = "bold " + Math.round(9 * K) + "px monospace"; c.fillText(tag, cx, 30 * K);
    }
    let foot = "LOST";
    if (WC.state === "follow") {
      const spd = Math.max(90, WC.obj?.v?.length?.() || 420);
      const tti = distM > 0 ? distM / spd : 0;
      foot = distM > 0 ? ("T-" + tti.toFixed(1) + "  " + Math.round(distM) + " M") : "TRACKING";
    } else if (pre) {
      foot = distM > 0 ? Math.round(distM) + " M" : "TRACKING";
    } else if (WC.state === "boom") {
      const flash = Math.max(0, 1 - WC.t / 0.55);
      c.fillStyle = "rgba(170,255,150," + (0.62 * flash).toFixed(3) + ")";
      c.fillRect(0, 0, WCS, WCS);
      foot = "IMPACT";
    }
    c.fillStyle = WC.state === "boom" ? "rgba(210,255,180,1)" : "rgba(170,255,190,0.96)";
    c.font = "bold " + Math.round(9 * K) + "px monospace";
    c.fillText(foot, cx, WCS - 12 * K);
    WC.canvas.dataset.live = "1";
    WC.canvas.style.background = "#04140c";
    if (WC.canvas.parentElement) { WC.canvas.parentElement.style.visibility = ""; WC.canvas.parentElement.classList.add("live"); WC.canvas.parentElement.style.background = "#04140c"; }
    WC.canvas.style.opacity = WC.state === "fade" ? Math.max(0, 1 - WC.t / 0.9).toFixed(2) : 1;
  }

  function updateProjectiles(dt) {
    updateWeaponCam(dt);
    let pc = 0, ec = 0, ac = 0;
    const p0 = V();
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      p0.copy(b.p);
      if (craft === "chopper" && !b.enemy) b.v.y -= 18 * dt;
      b.p.addScaledVector(b.v, dt);
      if (!b.enemy && !b.ally) b.fxTravel = (b.fxTravel || 0) + b.v.length() * dt;
      b.life -= dt;
      let dead = b.life <= 0;
      if (!dead) {
        if (b.flak) {
          if (b.p.distanceTo(player.pos) < 26) dead = true;
        } else if (b.atAlly) {
          for (const a of allies) if (a.alive && segSphere(p0, b.p, a.pos, a.radius * 1.2 + 2)) { damageAlly(a, 1.1); dead = true; break; }
        } else if (b.ally) {
          for (const t of targets) if (t.alive && segSphere(p0, b.p, t.pos, t.radius * 1.3 + 2)) { damageTarget(t, b.dmg || 0.8, "ally"); dead = true; break; }
          if (!dead && b.p.y < groundAt(b.p.x, b.p.z)) dead = true;
        } else if (b.enemy) {
          if (segSphere(p0, b.p, player.pos, assist ? 6.2 : 9.5)) { dead = true; damagePlayer(2.6 * Math.max(0.55, L.hostile) * gunDmgK()); audio.hitFar?.(); }
        } else {
          for (const t of targets) {
            if (t.alive && !t.submerged && segSphere(p0, b.p, t.pos, t.radius * 2.4 + 10)) { gunSpark(tA.copy(b.p).lerp(t.pos, 0.6)); damageTarget(t, (b.laser ? 8 : 2.2) * (rapidT > 0 ? 2 : 1), "gun"); audio.hit(); dead = true; break; }
          }
          if (!dead) for (const a of allies) if (a.alive && segSphere(p0, b.p, a.pos, a.radius * 1.2 + 2)) { friendlyHit(a, 0.8, 60); dead = true; break; }
          if (!dead) {
            const gh = groundAt(b.p.x, b.p.z);
            if (b.p.y < gh) { dead = true; if (Math.random() < 0.35) fx(tA.copy(b.p).setY(gh + 1), null, 3.2, 0.8, 0.08, 0xffd9a0, 0, 0); if (Math.random() < 0.3) puff(b.p.setY(gh + 1), tA.set(0, 6, 0), 1.5, 5, 0.7, terrain.isWater(b.p.x, b.p.z) ? 0xffffff : 0xc8b48a); }
          }
        }
      }
      if (dead) { if (b.flak) flakBurst(b.p); bullets.splice(i, 1); continue; }
      const mesh = b.ally ? aTracers : b.enemy ? eTracers : pTracers;
      const idx = b.ally ? ac++ : b.enemy ? ec++ : pc++;
      if (idx < MAXB) {
        _m.lookAt(tA.copy(b.p).add(b.v), b.p, UP);
        { b.tr = (b.tr || 0) + dt * 950; const ek = b.enemy ? 2.15 : 1.35; const kw = Math.min(5.4, Math.max(1.15, b.p.distanceTo(camera.position) / 90)) * ek, zs = Math.min(8.2, Math.max(1.1, b.tr / 12)) * (b.enemy ? 1.45 : 1.35); _m.scale(_s.set(kw, kw, zs * (1 + (kw - 1) * 0.35))); }
        _m.setPosition(b.p);
        mesh.setMatrixAt(idx, _m);
      }
    }
    pTracers.count = 0; // Player rounds stay on the combatFx streaks so additive meshes do not wash out the jet.
    eTracers.count = Math.min(MAXB, ec); aTracers.count = Math.min(MAXB, ac);
    pTracers.instanceMatrix.needsUpdate = true; eTracers.instanceMatrix.needsUpdate = true; aTracers.instanceMatrix.needsUpdate = true;
    for (const h of trHalo) h.count = h.userData.core.count;

    for (let i = 0; i < 4; i++) if (hpReload[i] > 0 && (hpReload[i] -= dt) <= 0) { const mm = plane?.userData.hardMissiles?.[i]; if (mm) mm.visible = craft === "roadster"; }
    for (const r of rockets) {
      if (!r.active) { if (r.rb) { rbStop(r.rb); rbStop(r.rf); r.rb = r.rf = null; } if (r.motor) r.motor.visible = false; continue; }
      r.life -= dt;
      r.age = (r.age || 0) + dt;
      const age = r.age;
      if (r.arm > 0) r.arm -= dt;
      {
        const sp = Math.max(1, r.v.length());
        const tg = r.target && r.target.alive && !(r.target.flareRef && r.target.flareRef.life <= 0) ? r.target : null;
        const surface = !!(tg && tg.kind !== "jet" && !tg.heli && !tg.flareRef && tg.kind !== "boss" && tg.kind !== "bossweapon");
        const maxSpeed = tg ? (surface ? 1680 : 1980) : 1540;
        const ignition = THREE.MathUtils.smoothstep(age, 0.025, 0.16);
        const accel = (tg ? 720 : 300) * (0.18 + 0.82 * ignition);
        const nextSpeed = Math.min(maxSpeed, sp + dt * accel);
        tB.copy(r.v).normalize();

        if (tg) {
          const leadT = THREE.MathUtils.clamp(tg.pos.distanceTo(r.p) / Math.max(180, nextSpeed), 0.05, 0.85);
          tA.copy(tg.pos).addScaledVector(tg.vel, leadT).sub(r.p);
          const dist = tA.length();
          tA.normalize();
          if (!surface && !r.seekerGood && !tg.flareRef && dist < r.missAt) {
            r.target = null; r.lost = true;
            r.missDrift = r.side || 1;
          }
          let tail = 0.9;
          if (tg.kind === "jet" || tg.flareRef) {
            const tv = tg.vel.length();
            if (tv > 5) tail = THREE.MathUtils.clamp(0.5 + 0.5 * tg.vel.dot(tA) / tv, 0, 1);
          }
          const aLat = (surface ? 980 : (260 + 420 * ezv()) * (0.5 + 0.5 * tail)) * (tg.kind === "jet" && tg.breakT > 0 ? 0.7 : 1);
          const terminal = 1 - THREE.MathUtils.smoothstep(dist, 100, 420);
          const maxTurn = surface ? 5.2 + terminal * 2.0 : (r.seekerGood ? 5.6 + terminal * 1.8 : Math.min(3.4, aLat / Math.max(110, sp)));
          const cone = surface ? 2.6 : 0.95 + 0.55 * tail;
          const directAng = tB.angleTo(tA);
          if (directAng > cone && dist > 90 && !r.seekerGood) { r.target = null; r.lost = true; }

          if (r.target) {
            // Separate outward, rise into a shallow arc, then converge smoothly on the target.
            const fade = THREE.MathUtils.smoothstep(dist, 120, Math.max(300, Math.min(1100, (r.launchDist || 1800) * 0.65)));
            const climb = THREE.MathUtils.smoothstep(age, 0.04, 0.24) * Math.exp(-Math.max(0, age - 0.24) * 1.65);
            const spread = Math.exp(-age * 3.8);
            const hx = -tA.z, hz = tA.x, hl = Math.hypot(hx, hz) || 1;
            const side = r.side || 1;
            let lift = (-0.055 * (1 - THREE.MathUtils.smoothstep(age, 0.0, 0.10)) + 0.12 * climb) * fade;
            if (surface && dist > 240) {
              const ahead = groundAt(r.p.x + tA.x * 200, r.p.z + tA.z * 200);
              const low = Math.max(ahead + 110 - r.p.y, tg.pos.y + 60 - r.p.y);
              if (low > 0) lift += 0.32 * THREE.MathUtils.clamp(low / 90, 0, 1) * fade;
            }
            const lateral = side * (0.16 * spread + 0.055 * climb) * fade;
            tD.copy(tA);
            tD.x += hx / hl * lateral;
            tD.z += hz / hl * lateral;
            tD.y += lift;
            tD.normalize();

            const authority = THREE.MathUtils.lerp(0.30, 1, THREE.MathUtils.smoothstep(age, 0.035, 0.20));
            const desiredRate = (5.0 + terminal * 9.0) * authority;
            // Smooth the steering vector itself so guidance corrections do not kink the trail.
            if (!r.steer) r.steer = new THREE.Vector3();
            if (!r.steerOn) { r.steer.copy(tB); r.steerOn = true; }
            r.steer.lerp(tD, 1 - Math.exp(-dt * (12 + terminal * 12))).normalize();
            const ang = tB.angleTo(r.steer);
            if (ang > 1e-5) {
              const turn = Math.min(ang * (1 - Math.exp(-desiredRate * dt)), maxTurn * dt);
              // Slerp-like normalized interpolation, stable for nearly opposite directions.
              if (ang > 3.0) {
                tD.set(hx / hl, 0.2, hz / hl).normalize();
                tB.addScaledVector(tD, turn).normalize();
              } else {
                const sinA = Math.sin(ang);
                tB.multiplyScalar(Math.sin(ang - turn) / sinA).addScaledVector(r.steer, Math.sin(turn) / sinA).normalize();
              }
            }
          }
        } else if (r.lost && r.missDrift) {
          tD.set(-tB.z, 0.25, tB.x).normalize();
          tB.addScaledVector(tD, r.missDrift * dt * 0.65).normalize();
          r.missDrift *= Math.exp(-dt * 2.5);
        } else if (!tg && age > 0.08) {
          // Unguided rocket: gentle initial rise followed by a shallow ballistic descent.
          const lift = age < 0.65 ? 0.16 * (1 - age / 0.65) : -0.055;
          tB.y += lift * dt;
          tB.normalize();
        }
        r.v.copy(tB).multiplyScalar(nextSpeed);
      }
      p0.copy(r.p);
      r.p.addScaledVector(r.v, dt);
      r.o.position.copy(r.p);
      r.o.lookAt(tA.copy(r.p).add(r.v));
      r.o.rotateY(Math.PI);
      combatFx.trail(r);
      if (!r.rb) r.rb = rbStart(SMOKE_CORE_206);
      rbEmit(r.rb, r.p);
      if (r.motor) {
        const d = r.p.distanceTo(camera.position);
        const flick = 1 + Math.sin(elapsed * 61 + (r.fxSeed || 0)) * 0.06 + Math.sin(elapsed * 97) * 0.035;
        r.motor.visible = true;
        r.motor.material.color.setHex(WS.kind === "std" ? 0xffa040 : WS.fx);
        r.motor.scale.setScalar(Math.max(0.72, Math.min(1.85, d * 0.0022)) * flick);
        r.motor.material.opacity = 0.62;
      }
      if (r.target && r.target.flareRef && r.p.distanceTo(r.target.pos) < 28) { r.active = false; r.o.visible = false; r.result = "miss"; r.target.flareRef.life = Math.min(r.target.flareRef.life, 0.25); explode(r.p.clone(), 5, 0.3); events.toast?.("Decoyed by flares"); continue; }
      let hit = null;
      for (const t of targets) {
        if (!t.alive || t.submerged) continue;
        if (r.target && r.target.alive && (r.target.kind === "jet" || r.target.heli) && t !== r.target && t.kind !== "jet" && !t.heli) continue;
        if (segSphere(p0, r.p, t.pos, t.radius + (t.kind === "jet" || t.heli ? 52 : 70))) { hit = t; break; }
      }
      if (!hit && r.target && r.target.alive && r.p.distanceTo(r.target.pos) < (r.target.radius || 12) + 78) hit = r.target;
      if (!hit && !(r.target && r.target.alive)) for (const a of allies) if (a.alive && segSphere(p0, r.p, a.pos, a.radius + 6)) { friendlyHit(a, 12, 250); r.life = Math.max(r.life, 0.01); r.p.copy(a.pos); hit = { fake: true }; break; }
      const gh = groundAt(r.p.x, r.p.z);
      if (!hit && r.p.y < gh + 8) {
        let bd = 130;
        for (const t of targets) {
          if (!t.alive || t.submerged || t.kind === "jet" || t.heli || t.kind === "boss") continue;
          const d = Math.hypot(t.pos.x - r.p.x, t.pos.z - r.p.z) - t.radius;
          if (d < bd) { bd = d; hit = t; }
        }
      }
      if (hit || r.p.y < gh || r.life <= 0) {
        r.active = false; r.o.visible = false;
        r.result = r.life > 0 ? "hit" : "miss";
        rk[r.result === "hit" && hit && hit.kind === "jet" ? "hitJet" : r.result]++;
        if (hit && !hit.fake) {
          stats.hits++;
          const nn = (L && L.n) || 1, q = r.lockQ == null ? 0.7 : r.lockQ;
          const head = hit.kind === "jet" && hit.vel && tA.subVectors(player.pos, hit.pos).dot(hit.vel) > 0;
          const pool = hit.maxHp || hit.hp;
          const sturdy = hit.kind === "ship" || hit.kind === "base" || hit.kind === "boss" || !!hit.heli;
          const full = nn <= 3 ? pool * (sturdy ? 0.72 : 1.05) : nn <= 8 ? pool * (sturdy ? 0.48 : 0.55) : pool * (sturdy ? 0.38 : 0.52);
          const poor = nn <= 3 ? pool * 0.42 : pool * 0.32;
          let dmg = poor + (full - poor) * q;
          if (head) dmg *= 0.8;
          if (hit.kind === "ship" || hit.kind === "tank" || hit.kind === "sam" || hit.kind === "flak") dmg = Math.max(dmg, (hit.hp || 1) + 4);
          if ((hit.kind === "jet" || hit.heli) && r.seekerGood) dmg = Math.max(dmg, (hit.hp || 1) + 2);
          damageTarget(hit, dmg, "rocket");
          if (hit.kind === "ship") waterSplash(hit.pos, 0.7);
        }
        if (r.life > 0) {
          explode(r.p.clone(), hit && hit.kind === "jet" ? 18 : 14, hit && hit.kind === "jet" ? 1.35 : 1.0);
          explode(r.p.clone().add(tA.set(5, 3, -3)), 10, 0.9);
          blast(r.p, 42, 8);
        }
      }
    }
    for (const m of missiles) {
      if (!m.active) { if (m.rb) { rbStop(m.rb); rbStop(m.rf); m.rb = m.rf = null; } m.fxLast = null; continue; }
      m.life -= dt; if (Math.random() < dt * 18) { puff(m.p.clone(), null, 0.55, 1.7, 1.15, 0xd8d4cc, true); fx(m.p, null, 1.1, 0.32, 0.10, 0xff6a28, 0, 0); fx(m.p, null, 0.5, 0.16, 0.07, 0xffe0a0, 0, 0); }
      if (assist && !m.decoy && elapsed - flareAt > 1.3 && player.flares > 0 && m.p.distanceTo(player.pos) < 420 && !crashing) deployFlares(m);
      if (m.decoy && m.decoy.life <= 0) { m.active = false; m.o.visible = false; explode(m.p.clone(), 6, 0.4); continue; }
      tA.copy(m.decoy ? m.decoy.p : player.pos).sub(m.p);
      const d = tA.length();
      tA.normalize();
      const sp = Math.min(112, m.v.length() + dt * 6);   // b72: slow, graceful, dodgeable incoming missiles
      { const nn = (L && L.n) || 1, mt = Math.min(0.9, (0.28 + 0.03 * nn) * (nn <= 10 ? 0.7 : 1)) * (m.decoy ? 2.2 : 1) * (d < 280 ? 0.35 : 1);
        tB.copy(m.v).normalize(); const ang = tB.angleTo(tA); if (ang > 1e-4) tB.lerp(tA, Math.min(1, mt * dt / Math.max(ang, 0.05))).normalize(); }

      m.v.copy(tB).multiplyScalar(sp);
      const closing = tA.dot(m.v) > 0;
      m.p.addScaledVector(m.v, dt);
      m.o.position.copy(m.p);
      m.o.lookAt(tC.copy(m.p).add(m.v)); m.o.rotateY(Math.PI);
      combatFx.trail(m, true);
      if (false) { m.trail = 0.04; puff(m.p, tB.set((Math.random() - 0.5) * 2, 0.8, (Math.random() - 0.5) * 2), 1.0, 7, 3.6, 0xe4e4e8); puff(m.p, null, 1.8, 11, 5.2, 0xb8bcc4); fx(m.p, null, 3.2, 0.8, 0.12, 0xff7a30, 0, 0); fx(m.p, null, 1.5, 0.4, 0.1, 0xfff0c0, 0, 0); m.o.rotateZ(Math.sin(elapsed * 17) * 0.3); }
      if (d < 30 && m.decoy) { m.active = false; m.o.visible = false; explode(m.p.clone(), 8, 0.5); }
      else if (d < 8 && closing) { m.active = false; m.o.visible = false; explode(m.p.clone(), 10, 0.8); { const nn = (L && L.n) || 1; damagePlayer(LIFE * (nn <= 4 ? 0.7 : nn <= 8 ? 1 : 1.4), "Missile hit!", true); } }
      else if (m.life <= 0 || m.p.y < groundAt(m.p.x, m.p.z)) { m.active = false; m.o.visible = false; puff(m.p, null, 4, 14, 1.5, 0x888888); }
    }
    for (const b of bombs) {
      if (!b.active) { if (b.rb) { rbStop(b.rb); b.rb = null; } continue; }
      b.v.y -= (b.moab ? 34 : (b.freeT > 0 ? 22 : 36)) * dt;
      if (b.freeT > 0) b.freeT -= dt;
      if (b.target && b.target.alive && !(b.freeT > 0)) {
        // guided: steer the fall so it lands on the locked target (limited fin authority)
        const h = Math.max(1, b.p.y - b.target.pos.y), vy = Math.max(0, -b.v.y);
        const tf = Math.max(0.4, (vy + Math.sqrt(vy * vy + 2 * GRAV * h)) / GRAV);
        tA.set((b.target.pos.x + b.target.vel.x * tf - b.p.x) / tf, 0, (b.target.pos.z + b.target.vel.z * tf - b.p.z) / tf);
        tB.set(tA.x - b.v.x, 0, tA.z - b.v.z);
        const g = b.guide == null ? 1 : b.guide;
        const mx = 980 * g * dt, l = tB.length(); if (l > mx) tB.multiplyScalar(mx / l);
        b.v.x += tB.x * Math.min(6.5, g * 4.2); b.v.z += tB.z * Math.min(6.5, g * 4.2);
      }
      if (b.glow.visible) b.core.scale.setScalar(1.1 + 0.4 * Math.sin(elapsed * 40 + b.p.x));
      if (!b.rb) b.rb = rbStart(BOMB_RB);
      rbEmit(b.rb, b.p);
      if ((b.trail = (b.trail || 0) - dt) <= 0) { b.trail = 0.09; puff(b.p, tB.set((Math.random() - 0.5) * 0.8, 0.4, (Math.random() - 0.5) * 0.8), 0.35, 1.8, 1.1, 0xe4e2dc); }
      b.p.addScaledVector(b.v, dt);
      b.o.position.copy(b.p);
      b.o.lookAt(tA.copy(b.p).add(b.v)); b.o.rotateY(Math.PI);
      const gh = groundAt(b.p.x, b.p.z);
      let near = false;
      for (const t of targets) if (t.alive && !t.submerged && t.kind !== "jet" && !t.heli && Math.hypot(t.pos.x - b.p.x, t.pos.z - b.p.z) < t.radius + 170 && b.p.y < Math.max(gh, t.pos.y) + 70) { near = true; break; }
      if (WS.kind !== "std" && (b.trail = (b.trail || 0) - dt) <= 0) { b.trail = 0.03; fx(b.p, tB.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10), 1.6, 0.2, 0.3, WS.fx, 0, 1); }
      if (b.p.y <= gh + 1 || (near && b.p.y < gh + 28)) {
        b.active = false; b.o.visible = false; b.result = "hit";
        b.p.y = Math.max(b.p.y, gh + 1);
        if (b.moab) {
          b.moab = false; b.o.scale.setScalar(0.28);
          shock(b.p.clone(), 180);
          try { combatFx.clear(); } catch { /* ignore */ }
          try { moabFx.detonate(b.p, gh); } catch { /* ignore */ }
          shake = Math.max(shake, 1.15);
          blast(b.p, 860, 200); audio.moabBoom?.(); audio.explosion(3.6, 0); audio.sonicBoom?.();
          try { hideWaveBanner(); } catch { /* ignore */ }
          camCut = { kind: "moab", t: 0, dur: 13.4, at: b.p.clone() };
          continue;
        }
        explode(b.p.clone(), 28, 1.45);
        camCut = { kind: "bomb", t: 0, dur: 5.6, at: b.p.clone() };
        for (let i = 0; i < 18; i++) {
          const rise = 5 + i * 5.2 + Math.random() * 3.4;
          const spread = 8 + i * 0.7;
          puff(tB.copy(b.p).add(tA.set((Math.random() - 0.5) * spread, rise * 0.48, (Math.random() - 0.5) * spread)), tA.set((Math.random() - 0.5) * 3.2, 10 + Math.random() * 8, (Math.random() - 0.5) * 3.2), 6.4 + i * 0.28, 16 + i * 0.55, 6.4 + Math.random() * 1.2, i < 6 ? 0xf6ead6 : i < 12 ? 0xe0ccb0 : 0xb8a48c, true);
        }
        const water = terrain.isWater(b.p.x, b.p.z);
        if (water) waterSplash(b.p, 0.16);
        if (b.target && b.target.alive) { const dx = b.target.pos.x - b.p.x, dz = b.target.pos.z - b.p.z; if (Math.hypot(dx, dz) < 220) { b.p.x += dx * 0.9; b.p.z += dz * 0.9; } }
        const before = stats.kills ? Object.values(stats.kills).reduce((a, c) => a + c, 0) : 0;
        blast(b.p, 340, 120);
        const after = Object.values(stats.kills).reduce((a, c) => a + c, 0);
        if (after > before) stats.hits++;
      }
    }
  }

  function updateRings(dt) {
    let next = null, nd = Infinity;
    for (const r of rings) {
      if (r.passed) {
        if (r.popT < 1) { r.popT += dt * 3; r.obj.scale.setScalar(r.r * (1 + r.popT * 0.6)); if (r.popT >= 1) r.obj.visible = false; }
        continue;
      }
      tA.subVectors(player.pos, r.pos);
      const along = tA.dot(r.n);
      const prevAlong = tB.subVectors(tC.copy(player.pos).addScaledVector(player.vel, -dt), r.pos).dot(r.n);
      if (prevAlong < 0 && along >= 0) {
        const radial = tA.addScaledVector(r.n, -along).length();
        if (radial < r.r * 1.15) {
          r.passed = true; stats.rings++;
          audio.lock();
          if (progress.ring != null) {
            const o = L.objectives.find((x) => x.kind === "ring");
            progress.ring = Math.min(o.need, progress.ring + 1);
            score += POINTS.ring;
            events.toast?.(`Ring ${progress.ring}/${o.need}  +${POINTS.ring}`);
            checkDone();
          }
          continue;
        }
      }
      const d = r.pos.distanceTo(player.pos);
      if (d < nd) { nd = d; next = r; }
      r.obj.rotation.z += dt * 0.5;
    }
    rings.next = next;
    // if a ring was missed far behind, move it ahead so the course can always be finished
    if (progress.ring != null && next && nd > 6000) {
      next.pos.copy(player.pos).addScaledVector(fwdFrom(player.yaw, 0, tA), 900);
      next.pos.y = Math.max(groundAt(next.pos.x, next.pos.z) + 150, player.pos.y);
      next.n.copy(fwdFrom(player.yaw, 0, tA));
      next.obj.lookAt(tB.copy(next.pos).add(next.n));
    }
  }

  function updateEffects(dt) {
    combatFx.update(dt);
    let n = 0;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.t += dt;
      if (p.t >= p.life) { puffs.splice(i, 1); if (puffFree.length < 400) puffFree.push(p); continue; }
    }
    for (const p of puffs) {
      const k = p.t / p.life;
      p.p.addScaledVector(p.v, dt);
      p.v.multiplyScalar(1 - dt * 0.8);
      const grow = 1 - Math.pow(1 - k, 1.55);
      const s = (p.s0 + (p.s1 - p.s0) * grow) * Math.min(1, Math.max(0.18, (p.p.distanceTo(camera.position) - 8) / 40));
      _m.compose(p.p, camera.quaternion, _s.set(s, s, s));
      puffMesh.setMatrixAt(n, _m);
      _c.setHex(p.color); aCol.setXYZ(n, _c.r, _c.g, _c.b);
      aAlp.setX(n, (p.big ? 0.32 : 0.36) * Math.pow(1 - k, 1.42) * Math.min(1, p.t / 0.18));
      n++;
    }
    try { cinemaFx.tickBooms(dt, camera); } catch { /* ignore */ }
    puffMesh.count = puffOutline.count = n;
    puffMesh.instanceMatrix.needsUpdate = puffOutline.instanceMatrix.needsUpdate = true;
    aCol.needsUpdate = aAlp.needsUpdate = true;
    try { moabFx.update(dt); } catch { /* ignore */ }
    for (const d of debris) {
      if (!d.active) continue;
      d.life -= dt;
      if (d.life <= 0) { d.active = false; d.g.visible = false; continue; }
      d.v.y -= GRAV * dt;
      d.p.addScaledVector(d.v, dt);
      const gh = groundAt(d.p.x, d.p.z);
      if (d.p.y < gh + 1) { d.p.y = gh + 1; d.v.multiplyScalar(0.45); d.v.y = Math.abs(d.v.y) * 0.5; d.spin.multiplyScalar(0.6); }
      d.g.position.copy(d.p);
      d.g.rotation.x += d.spin.x * dt; d.g.rotation.y += d.spin.y * dt; d.g.rotation.z += d.spin.z * dt;
      if (Math.random() < dt * 10) puff(d.p, null, 1.6, 6.4, 1.4, 0xe8dcc8);
    }
    { // additive glow particles
      let m = 0;
      for (let i = fxs.length - 1; i >= 0; i--) {
        const f = fxs[i];
        f.t += dt;
        if (f.t >= f.life) { fxs.splice(i, 1); continue; }
      }
      for (const f of fxs) {
        const k = f.t / f.life;
        f.v.y -= f.g * dt; f.v.multiplyScalar(Math.max(0, 1 - f.d * dt));
        f.p.addScaledVector(f.v, dt);
        const nearK = Math.min(1, Math.max(0, (f.p.distanceTo(camera.position) - 16) / 60)); // keep particles that pass the lens from becoming huge blobs
        const sz = (f.s0 + (f.s1 - f.s0) * k) * (0.15 + 0.85 * nearK);
        _m.compose(f.p, _q.identity(), _s.set(sz, sz, sz));
        fxMesh.setMatrixAt(m, _m);
        const fade = Math.pow(1 - k, 1.4);
        if (f.c) _c.copy(f.c); else _c.copy(FIRE0).lerp(FIRE1, Math.min(1, k * 1.4));
        fxMesh.setColorAt(m, _c.multiplyScalar(fade * nearK));
        m++;
      }
      fxMesh.count = m; fxMesh.instanceMatrix.needsUpdate = true; if (fxMesh.instanceColor) fxMesh.instanceColor.needsUpdate = true;
      for (const sh of shocks) {
        if (!sh.active) continue;
        sh.t += dt;
        const k = sh.t / sh.life;
        if (k >= 1) { sh.active = false; sh.m.visible = false; continue; }
        sh.mat.uniforms.uK.value = k;
        sh.m.scale.setScalar(sh.size * (0.15 + 0.85 * (1 - (1 - k) * (1 - k))));
        sh.m.quaternion.copy(camera.quaternion);
      }
    }
    for (const e of explosions) {
      if (!e.active) continue;
      e.t += dt;
      const k = e.t / e.life;
      if (k >= 1) { e.active = false; e.g.visible = false; continue; }
      const s = e.size * (k < 0.25 ? k / 0.25 : 1 - (k - 0.25) * 0.9);
      e.g.scale.setScalar(Math.max(0.01, s));
      e.mat.color.setHex(k < 0.3 ? 0xfff1a0 : k < 0.6 ? 0xffa030 : 0xff6020);
      e.mat.opacity = Math.max(0, 0.95 * (1 - k));
    }
  }

  // burning wrecks: smoke columns and flames
  function updateFires(dt) {
    for (let i = fires.length - 1; i >= 0; i--) {
      const f = fires[i]; f.t += dt; f.e -= dt;
      if (f.t > f.life) { fires.splice(i, 1); continue; }
      if (f.e <= 0) {
        f.e = 0.1 + f.t / f.life * 0.25;
        puff(tA.copy(f.pos).add(tB.set((Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3)), tC.set((Math.random() - 0.5) * 2, 9 + Math.random() * 5, 0), 4 * f.big, 7, 2.4, f.t < f.life * 0.5 ? 0x1c1a18 : 0x4a4640);
        if (f.t < f.life * 0.6) { for (let q = 0; q < 2; q++) fx(tA.copy(f.pos).add(tB.set((Math.random() - 0.5) * 3 * f.big, 0.5 + Math.random() * 1.5, (Math.random() - 0.5) * 3 * f.big)), tC.set((Math.random() - 0.5) * 2, 5 + Math.random() * 5, (Math.random() - 0.5) * 2), 2.4 * f.big, 0.6, 0.45 + Math.random() * 0.3, null, -2, 0.5); }
      }
    }
  }

  function countTargets() {
    const c = { air: 0, gnd: 0, sea: 0, airN: 0, gndN: 0, seaN: 0 };
    for (const t of targets) {
      if (t.friendly || t.kind === "ally" || t.vru) continue;
      const k = (t.kind === "jet" || t.heli || t.kind === "drone" || t.kind === "boss") ? "air" : t.kind === "ship" ? "sea" : (t.kind === "tank" || t.kind === "base" || t.kind === "flak" || t.kind === "sam" || t.kind === "infantry") ? "gnd" : "";
      if (!k) continue;
      c[k + "N"]++; if (t.alive) c[k]++;
    }
    return c;
  }
  // ---------- HUD data ----------
  function hudState() {
    return {
      throttle, combo, recover, gload, tier: tierOf(), player, targets, rings, progress, objectives: L?.objectives || [], timeLeft, score, viewMode,
      landingGuide: ops && ["app","final"].includes(ops.mode) ? {x:stripLocal(player.pos).x,dy:player.pos.y-ops.T.y-Math.max(0,(stripLocal(player.pos).z-stripLocal(ops.T).z)*ops.sgn)*.065,carrier:!!ops.carrier} : null,
      critical: criticalUntil ? Math.max(0, criticalUntil - elapsed) : 0,
      six: sixT > 0, night: L?.run?.time === "night", lockTarget, lockCand, lockTime, lockNeed: LOCK_NEED, track: trackOn, counts: countTargets(), lives, livesMax: LIVES_MAX, moabs, shields, shieldT, laserT, giftGot, gifts: prizes.map((z) => ({ x: z.p.x, y: z.p.y, z: z.p.z, kind: z.kind, worth: z.worth || 0, mark: GIFT_MARK[z.kind] || "+", col: "#" + ((z.col || GIFT_COL[z.kind] || 0xfff2c4).toString(16).padStart(6, "0")) })), ops: ops ? ops.mode : null, opsK: ops ? { kf: ops.kf || 0, ka: ops.ka || 0 } : null, hasStrip: !!(strip || pad), runways: [strip && { x: strip.pos.x, z: strip.pos.z, hd: strip.hd }, pad && { x: pad.pos.x, z: pad.pos.z, hd: pad.heading }].filter(Boolean), hull: player ? Math.max(0, player.hp) : 100, fuel: fuelV,  ccip, bombAim: aimPos, bombLocked: !!bombLock, bombKind: bombLock ? bombLock.kind : (selTgt ? selTgt.kind : ""), bombName: bombLock ? kindName(bombLock) : "", bombDist: bombLock ? bombLock.pos.distanceTo(player.pos) : 0, bombSel: !!selTgt, tgtFlash, alert: alertMsg, camera, missiles, half, center, elapsed,
      elapsed, missionName: L?.missionName || "", missionObj: L?.missionObj || (L?.objectives || []).map((o) => o.label).filter(Boolean)[0] || "",
      combo, wave: waveN, redAce: targets.find((q) => q.alive && q.redAce) || null,
      fwd: player ? fwdFrom(player.yaw, player.pitch, V()) : null,
      boost: !!(controls.boost() || throttle > 0.94), craft, incoming: missiles.some((m) => m.active && m.enemy),
      coldGas: craft === "roadster" && (Math.abs(controls.stick.roll) > 0.18 || Math.abs(controls.stick.pitch) > 0.18 || !!(controls.brake && controls.brake()) || throttle > 0.9),
      heat, overheated, crashing: !!crashing, pad, baseCenters, landingOpen, landing: !!landing, autoGun, rack: RACK, rockets: player ? player.rockets : 0, bombs: player ? player.bombs : 0,
      rocketRefill: player && player.rockets < RACK ? rocketRegen / ROCKET_REGEN : 0, bombRefill: player && player.bombs < RACK ? bombRegen / BOMB_REGEN : 0, rocketCd: Math.max(0, rocketCd), bombCd: Math.max(0, bombCd), endless, allies, lowAlt, maneuver: maneuver ? maneuver.dir : 0,
    };
  }


  // ================= b26: cinematic title show (slow-mo live battle around the hero jet) =================
  const TS = { on: false, t: 0, F: V(), R: 460, hy: 0, A: [], M: [], built: false, hiddenT: [], nextShot: 1.2, nextBlast: 0.6, cam: V(), look: V(), ang: 0, hp: V(), hq: new THREE.Quaternion(), rb: [null, null], shotIdx: 0, fov0: 60 };
  const TSLOW = 0.26;
  const _tq = new THREE.Quaternion(), _tq2 = new THREE.Quaternion(), _fw = V();
  function tsFrameQ(yaw, bank, pitch, out) { return out.setFromEuler(_eu.set(pitch, yaw, bank, "YXZ")); }
  function tsClear() {
    for (const a of TS.A) scene.remove(a.obj);
    TS.A.length = 0;
    for (const m of TS.M) { scene.remove(m.o); rbStop(m.rb); rbStop(m.rf); }
    TS.M.length = 0;
    for (const r of TS.rb) rbStop(r); TS.rb = [null, null];
    TS.built = false;
  }
  function tsAdd(kind, obj, o = {}) { const a = { kind, obj, alive: true, hide: 0, pos: obj.position, vel: V(), fall: false, ...o }; obj.userData.__a = a; scene.add(obj); TS.A.push(a); return a; }
  function tsBuild() {
    tsClear();
    if (!terrain || !plane) return;
    // 1) a coast: land next to sea, flat land for the tanks
    let best = null, bs = -1e9;
    for (let i = 0; i < 300; i++) {
      const x = center.x + (rng() - 0.5) * half * 1.2, z = center.z + (rng() - 0.5) * half * 1.2;
      if (terrain.isWater(x, z) || Math.abs(x - center.x) > half - 1800 || Math.abs(z - center.z) > half - 1800) continue;
      let w = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (terrain.isWater(x + Math.cos(a) * 950, z + Math.sin(a) * 950)) w++; }
      const h = groundAt(x, z), sl = Math.abs(groundAt(x + 60, z) - h) + Math.abs(groundAt(x, z + 60) - h);
      const sc = (w >= 2 && w <= 5 ? 8 : w > 0 ? 3 : 0) - sl * 0.25 - Math.max(0, h - 300) * 0.02 + rng();
      if (sc > bs) { bs = sc; best = new THREE.Vector3(x, h, z); }
    }
    const seaHero = waterSpot(center.x, center.z, half * 0.52);
    if (seaHero) { TS.F.set(seaHero.x, 0, seaHero.z); TS.R = 780; }
    else { TS.F.copy(best || center); TS.F.y = groundAt(TS.F.x, TS.F.z); TS.R = 460; }
    const F = TS.F;
    const foe = L.run?.foe;
    // 2) ground battle: tanks (enemy + a few allies), flak
    let n = 0;
    for (let i = 0; i < 9; i++) {
      const c = landSpot(F.x, F.z, 60, 520, 40); if (!c) continue;
      const ally = i % 4 === 3;
      const o = createTank(ally); o.position.copy(c); o.rotation.y = rng() * 6.28; o.scale.multiplyScalar(1.5);
      tsAdd("tank", o, { ally, home: c.clone(), rev: 0 }); n++;
    }
    // sea: warships
    for (let i = 0; i < 2; i++) {
      const c = waterSpot(F.x, F.z, 1500); if (!c) break;
      c.y = groundAt(c.x, c.z) + 0.5;
      const o = createWarship(); o.position.copy(c); o.rotation.y = rng() * 6.28; o.scale.multiplyScalar(1.5);
      tsAdd("ship", o, { home: c.clone(), hdg: o.rotation.y });
    }
    // 3) air: wingman, enemy choppers, enemy jets (formation offsets in the hero frame: x right, y up, z back)
    tsAdd("ally", createAllyJet(), { off: new THREE.Vector3(16, 4, 18), ph: 0.5 });
    tsAdd("ally", createAllyJet(), { off: new THREE.Vector3(-18, 6, 22), ph: 2.2 });
    const hs = [[-26, 14, -6, false], [28, 16, 4, false], [-32, 10, 12, false], [30, 8, 16, true]];
    hs.forEach(([x, y, z, al], i) => tsAdd("heli", createHeli(al), { ally: al, off: new THREE.Vector3(x, y, z), ph: i * 1.7 }));
    for (let i = 0; i < 2; i++) tsAdd("jet", createEnemyJet(foe, FOE_TYPES[foe]), { off: new THREE.Vector3(i ? 24 : -22, 12 + i * 4, -16), ph: i * 3.1 });
    for (const a of TS.A) { a.hp0 = 1; if (a.kind === "jet" || a.kind === "ally") { a.obj.userData.burn?.(1.2, 0.4); a.obj.userData.setGear?.(0); } }
    // hero
    TS.ang = rng() * 6.28; TS.t = 0; TS.nextShot = 1.5; TS.nextBlast = 0.5; TS.shotIdx = 0;
    TS.rb = [null, null];
    TS.built = true;
  }
  function tsHeroPose(t) {
    const F = TS.F, ang = TS.ang + t * (0.074);
    const x = F.x + Math.cos(ang) * TS.R, z = F.z + Math.sin(ang) * TS.R;
    let gy = -1e9; for (const [dx, dz] of [[0, 0], [250, 0], [-250, 0], [0, 250], [0, -250]]) gy = Math.max(gy, groundAt(x + dx, z + dz));
    const y = Math.max(gy + 240, F.y + 268) + Math.sin(t * 0.33) * 8;
    const yaw = Math.atan2(Math.sin(ang), -Math.cos(ang)) + Math.PI; // tangent of a counter-clockwise circle (heading is -z at yaw 0)
    return { x, y, z, yaw: -(ang + Math.PI / 2) + Math.PI + Math.PI };
  }
  function tsRel(off, out) { return out.copy(off).applyQuaternion(TS.hq).add(TS.hp); }
  function tsLaunch(from, target, speed = 230) {
    const m = TS.M.find((x) => !x.on) || (() => { const o = createRocket(0xe6e9ec, 0x2b3036); o.scale.setScalar(2.6); o.visible = false; scene.add(o); const q = { o, on: false, p: V(), v: V(), tg: null, t: 0, rb: null, rf: null }; TS.M.push(q); return q; })();
    m.on = true; m.o.visible = true; m.p.copy(from); m.tg = target; m.t = 0; m.sp = speed;
    tA.subVectors(target.position, from).normalize();
    m.v.copy(tA).multiplyScalar(speed);
    m.rb = rbStart(SMOKE_RB); m.rf = rbStart(FLAME_RB);
    fx(from, null, 5, 9, 0.5, 0xffd890, 0, 0); puff(from, null, 3, 10, 2.2, 0xcfcfcf);
    // Title launch is visual only; menu music remains audible.
    return m;
  }
  function tsHit(a, p) {
    if (!a.alive) return;
    if (a.kind === "heli" || a.kind === "jet") {
      explode(p, a.kind === "jet" ? 16 : 20, 1);
      a.fall = true; a.fallT = 0; a.vel.copy(tsFwd(a)).multiplyScalar(a.kind === "jet" ? 55 : 22); a.vel.y = 4; a.spin = (Math.random() - 0.5) * 3.2; a.alive = false;
      a.rbf = rbStart(EMISS_RB);
    } else if (a.kind === "tank") {
      explode(p, 15, 1); a.alive = false; a.rev = 28; fires.push({ pos: a.pos.clone(), t: 0, life: 40, e: 0, big: 1.4 });
      a.obj.traverse((m) => { if (m.isMesh && m.material && m.material.color && !m.userData.__d) { m.userData.__d = 1; m.material = m.material.clone(); m.material.color.multiplyScalar(0.18); } });
    } else if (a.kind === "ship") {
      explode(p, 24, 1.5); fires.push({ pos: p.clone(), t: 0, life: 30, e: 0, big: 2 });
    }
  }
  const tsFwd = (a) => _fw.set(0, 0, -1).applyQuaternion(a.obj.quaternion).clone();
  function tsUpdate(dtr) {
    const dt = dtr * TSLOW;
    TS.t += dt;
    const t = TS.t, hp = tsHeroPose(t);
    // hero: banked orbit, nose a touch up, twin afterburners
    const ang = TS.ang + t * 0.074;
    const yaw = Math.PI - ang;
    TS.hp.set(hp.x, hp.y, hp.z);
    tsFrameQ(yaw, -0.32 + Math.sin(t * 0.5) * 0.06, 0.07, TS.hq);
    plane.position.copy(TS.hp); plane.quaternion.copy(TS.hq); plane.scale.setScalar(craftScale()); plane.visible = true; plane.userData.setGear?.(0);
    plane.userData.burn?.(0.95 + Math.sin(t * 9) * 0.06, 1.0);
    plane.userData.spin?.(dt, 0.95);
    plane.userData.ctl?.({ pitch: 0.12, roll: Math.sin(t * 0.7) * 0.35, yaw: Math.sin(t * 0.7) * 0.2, boost: 1, burn: 1 });
    if (plane.userData.flame) plane.userData.flame.visible = true;
    if (plane.userData.core) plane.userData.core.visible = true;
    if (blobSh) blobSh.visible = false;
    // soft tapered afterburner ribbons, fading behind the title jet
    for (let i = 0; i < 2; i++) { if (TS.rb[i]) rbStop(TS.rb[i]); TS.rb[i] = null; }
    // formation actors
    for (const a of TS.A) {
      const o = a.obj;
      if (a.kind === "ally" || a.kind === "heli" || a.kind === "jet") {
        if (a.fall) {
          a.fallT += dt; a.vel.y -= GRAV * 1.3 * dt; a.pos.addScaledVector(a.vel, dt);
          o.rotation.z += a.spin * dt; o.rotation.x -= 0.5 * dt;
          rbEmit(a.rbf, o.position);
          if (Math.random() < dt * 40) fx(o.position, null, 6, 2, 0.5, 0xff8a30, 0, 1);
          if (a.kind === "heli") o.userData.rotor.rotation.y += 9 * dtr;
          const gh = groundAt(a.pos.x, a.pos.z);
          if (a.pos.y < gh + 4 || a.fallT > 7) { explode(tA.set(a.pos.x, Math.max(gh, a.pos.y), a.pos.z), 22, 1.5); fires.push({ pos: tA.clone(), t: 0, life: 26, e: 0, big: 1.4 }); o.visible = false; a.fall = false; a.hide = 7 + Math.random() * 3; rbStop(a.rbf); }
          continue;
        }
        if (!a.alive) {
          a.hide -= dt;
          if (a.hide <= 0) { a.alive = true; o.visible = true; o.rotation.set(0, 0, 0); a.ph += 2; }
          else continue;
        }
        const w = a.ph + t * (a.kind === "jet" ? 0.5 : 0.9);
        const off = tB.copy(a.off); off.x += Math.sin(w) * (a.kind === "jet" ? 90 : 26); off.y += Math.sin(w * 1.3) * 10; off.z += Math.cos(w * 0.7) * (a.kind === "jet" ? 60 : 18);
        tsRel(off, o.position);
        const wob = Math.cos(w) * (a.kind === "jet" ? 0.6 : 0.16);
        tsFrameQ(yaw + (a.kind === "jet" ? Math.cos(w) * 0.25 : a.kind === "heli" ? 0.5 + Math.sin(w) * 0.4 : 0), -0.3 + wob * -1, a.kind === "heli" ? -0.06 : 0.05, o.quaternion);
        if (a.kind === "heli") { o.userData.rotor.rotation.y += 11 * dtr; o.userData.tail.rotation.x += 14 * dtr; }
        else o.userData.burn?.(1.1 + Math.sin(t * 8 + a.ph) * 0.06, 0.4);
      } else if (a.kind === "tank") {
        if (!a.alive && a.rev > 0) { a.rev -= dt; if (a.rev <= 0) { a.alive = true; a.obj.traverse((m) => { if (m.userData.__d) { m.userData.__d = 0; m.material.color.multiplyScalar(1 / 0.18); } }); } }
      } else if (a.kind === "ship") {
        a.pos.x += Math.sin(a.hdg) * 3 * dt; a.pos.z += Math.cos(a.hdg) * 3 * dt; o.rotation.y = a.hdg + Math.PI;
      }
    }
    // missile salvos
    TS.nextShot -= dt;
    if (TS.nextShot <= 0) {
      TS.nextShot = 1.1 + Math.random() * 1.1;
      const foes = TS.A.filter((a) => a.alive && !a.fall && !a.ally && (a.kind === "heli" || a.kind === "jet" || a.kind === "tank" || a.kind === "ship"));
      const shooters = TS.A.filter((a) => a.alive && !a.fall && (a.kind === "ally" || (a.kind === "heli" && a.ally) || (a.kind === "tank" && a.ally)));
      const tgt = foes[Math.floor(Math.random() * foes.length)];
      const heroShot = TS.shotIdx++ % 2 === 0;
      if (tgt) {
        if (heroShot) { const side = TS.shotIdx % 4 < 2 ? 1 : -1; const from = tA.set(side * 3.4, -0.9, -2.4).applyQuaternion(TS.hq).add(TS.hp); const m = tsLaunch(from, tgt.obj, 260); const nose = tB.set(0, 0, -1).applyQuaternion(TS.hq); m.v.copy(nose).multiplyScalar(240); }
        else if (shooters.length) { const s = shooters[Math.floor(Math.random() * shooters.length)]; tsLaunch(tB.copy(s.obj.position).add(tA.set(0, 4, 0)), tgt.obj, 220); }
      }
      // an enemy chopper fires back at the ground
      if (Math.random() < 0.55) {
        const eh = TS.A.filter((a) => a.kind === "heli" && !a.ally && a.alive && !a.fall)[0], gt = TS.A.filter((a) => a.kind === "tank" && a.alive && a.ally)[0];
        if (eh && gt) tsLaunch(tB.copy(eh.obj.position), gt.obj, 190);
      }
    }
    // missiles in flight
    for (const m of TS.M) {
      if (!m.on) { if (m.fade > 0) { m.fade -= dt; if (m.rb) rbEmit(m.rb, m.p); if (m.fade <= 0) { rbStop(m.rb); rbStop(m.rf); m.rb = m.rf = null; } } continue; }
      m.t += dt;
      const tg = m.tg, d = tA.subVectors(tg.position, m.p), dist = d.length();
      const want = d.normalize().multiplyScalar(m.sp), k = Math.min(1, dt * 2.6);
      m.v.lerp(want, k); m.v.setLength(m.sp * Math.min(1, 0.4 + m.t * 0.9));
      m.p.addScaledVector(m.v, dt);
      m.o.position.copy(m.p); m.o.quaternion.setFromUnitVectors(tB.set(0, 0, -1), tC.copy(m.v).normalize());
      rbEmit(m.rb, m.p); rbEmit(m.rf, m.p);
      if (dist < 16 + m.sp * dt || m.t > 9) {
        m.on = false; m.o.visible = false; m.fade = 1.4;
        const a = tg.userData.__a; if (a && a.alive) tsHit(a, tg.position); else explode(m.p, 10, 0.5);
      }
    }
    // constant ground fighting: shells and rocket hits around the tank cluster
    TS.nextBlast -= dt;
    if (TS.nextBlast <= 0) {
      TS.nextBlast = 0.5 + Math.random() * 0.8;
      const tk = TS.A.filter((a) => a.kind === "tank"), a = tk[Math.floor(Math.random() * tk.length)];
      if (a) { tA.copy(a.home).add(tB.set((Math.random() - 0.5) * 140, 0, (Math.random() - 0.5) * 140)); tA.y = groundAt(tA.x, tA.z) + 2; explode(tA, 7 + Math.random() * 9, Math.random() < 0.4 ? 1 : 0); }
    }
    updateFires(dt); updateEffects(dt); rbUpdate(dt);
    if (boomLight.intensity > 0.5) boomLight.intensity *= Math.exp(-dt * 4.5); else if (boomLight.intensity) boomLight.intensity = 0;
    sky.update(dt, camera.position, tA.set(0, 0, 0));
    // Same rear three-quarter framing that kept the jet under the title plate.
    const portrait = innerWidth < innerHeight;
    const az = (158 + Math.sin(t * 0.12) * 2.4) * Math.PI / 180, el = (portrait ? 16 : 18) * Math.PI / 180;
    const dist = (portrait ? 31.2 : 28.4) * (craft === "chopper" ? 1.55 : craft === "wright" ? 1.28 : craft === "roadster" ? 1.18 : craft === "spacecraft" ? 1.12 : 1);
    tA.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(dist).applyQuaternion(TS.hq).add(TS.hp);
    TS.cam.lerp(tA, TS.camInit ? Math.min(1, dtr * 2.4) : 1); TS.camInit = true;
    camera.position.copy(TS.cam);
    tB.set(0, portrait ? -2.05 : -2.2, portrait ? -1.85 : -2.0).applyQuaternion(TS.hq).add(TS.hp);
    TS.look.copy(tB);
    camera.up.set(0, 1, 0); camera.lookAt(TS.look); camera.fov = portrait ? 52 : 38; camera.aspect = innerWidth / innerHeight;
    camera.clearViewOffset(); camera.updateProjectionMatrix();
    camera.position.y = Math.max(camera.position.y, TS.hp.y + 5.2, groundAt(camera.position.x, camera.position.z) + 24);
    for (const a of TS.A) {
      if (!a.obj) continue;
      if (a.kind === "tank" || a.kind === "ally" || a.kind === "jet" || a.kind === "heli" || a.kind === "ship") { a.obj.visible = false; continue; }
      if (a.obj.position.distanceTo(camera.position) < 28) a.obj.visible = false;
      else if (a.alive && !a.fall) a.obj.visible = true;
    }
  }
  function titleOn() {
    if (TS.on) return;
    TS.on = true; TS.camInit = false; cinema.hide();
    try {
      const skyTex = photorealSky("golden");
      const env = buildEnvFromSky(renderer, { key: "golden" });
      if (env) { photoEnv = env; setEnvTexture(env); applyEnvToScene(scene, env); scene.environment = env; }
      if (skyTex) { sky.setPhotoSky?.(skyTex); scene.background = null; worldFx.setSkyTex?.(skyTex); worldFx.setMood?.(false); worldFx.setHorizon?.(new THREE.Color(0xb8d4ee)); worldFx.setGoldenHour?.(); worldFx.setFog?.(new THREE.Color(0xb8d4ee)); }
      renderer.toneMappingExposure = 1.16;
    } catch (e) { console.warn(e); }
    for (const t of targets) { t.obj.visible = false; }
    for (const a of allies) a.obj.visible = false;
    if (pad) pad.obj.visible = false;
    try { if (terrain?.detail) terrain.detail.visible = false; if (terrain?.far) terrain.far.visible = false; } catch { /* title ocean only */ }
    try { if (sceneDress?.root) sceneDress.root.visible = false; } catch { /* title hides city/oasis dressing */ }
    try { worldFx.setLifeVisible?.(false); } catch { /* title hides showcase islands */ }
    {
      const want = craftForLevel(L?.n);
      if (craft !== want || !plane) { craft = want; makePlayer(L?.run?.jet || "viper"); }
    }
    tsBuild();
    if (!TS.islands) {
      try { if (TS.F) worldFx.addShowcaseIslands?.(TS.F.x, TS.F.z); TS.islands = true; } catch (e) { console.warn(e); }
    }
  }
  function titleOff() {
    audio.setTitle?.(false);
    if (!TS.on) return;
    TS.on = false; tsClear();
    try { if (terrain?.detail) terrain.detail.visible = true; if (terrain?.far) terrain.far.visible = false; } catch { /* restore terrain after title */ }
    try { if (sceneDress?.root) sceneDress.root.visible = true; } catch { /* restore dressing after title */ }
    try { worldFx.setLifeVisible?.(L?.biome80?.id !== "city" && L?.biome80?.id !== "oasis"); } catch { /* restore islands after title */ }
    try {
      const biome80 = L?.biome80;
      const stormMood = L && (L.weather === "storm" || !!L.carrier);
      const skyKey = skyKeyForMood({ title: false, time: L?.time, weather: L?.weather, biomeId: biome80?.id, carrier: !!L?.carrier, sceneId: L?.scenePreset || "" });
      applyTerrainSky(skyKey, stormMood, biome80);
      worldFx.setMood?.(!!stormMood);
    } catch (e) { console.warn(e); }
    for (const t of targets) { if (t.alive) t.obj.visible = true; }
    for (const a of allies) a.obj.visible = true;
    if (pad) pad.obj.visible = true;
    camera.fov = 60; camera.clearViewOffset(); camera.updateProjectionMatrix();
    if (player && plane) { plane.scale.setScalar(craftScale()); if (plane.userData.flame) plane.userData.flame.visible = true; if (plane.userData.core) plane.userData.core.visible = true; updatePlaneTransform(); snapCamera(); }
    for (const e of explosions) { e.active = false; e.g.visible = false; }
    combatFx.clear();
    fxs.length = 0; puffs.length = 0; rbClear(); boomLight.intensity = 0;
  }
  function titleFrame(dtr) {
    if (!TS.on) titleOn();
    try { audio.setTitle?.(true); audio.startEngine?.(); audio.updateEngine?.(0.16, false, 48, 0, 0.11, 0, craft); audio.setBurner?.(false); } catch { /* title audio never blocks the frame */ }
    if (!TS.built) return;
    cinema.hide();
    try { jetFx.update(dtr, { plane, player: null, crashing: true, craft }); } catch (e) { /* title: no LEX / condensation */ }
    tsUpdate(Math.min(dtr, 0.05));
    hideMuzzleFlash();
    tickJetLights();
    tickNavLeds(TS.t);
    try { if (sceneDress?.root) sceneDress.root.visible = false; worldFx.setLifeVisible?.(false); worldFx.setGoldenHour?.(); worldFx.update(dtr, camera.position, TS.A.filter((a) => a.kind === "ship" && a.alive), null, TS.t, null, camera.position); } catch (e) { /* title ocean follows the camera */ }
    render();
  }

  const cinemaVisuals = createCinemaVisuals({ scene, renderer, sky, worldFx });
  let cinemaDt = 0;
  let post = null, postTried = false; const _hz = new THREE.Vector3(), _pp = new THREE.Vector3();
  function tickCinema(dt) {
    try { cinemaVisuals.update(dt, {
      plane, player, level: L, terrain, sceneDress, camera, throttle,
      crashing: !!crashing, craft, view: viewMode, boost: !!(controls.boost() || throttle > 0.94 || overdriveT > 0), title: !!TS.on
    }); } catch (e) { console.warn("cinema", e); }
  }
  function render() {
    tickCinema(0);
    if (plane) plane.updateMatrixWorld(true);
    combatFx.prepare(camera, L);
    try { worldFx.followOcean?.(player?.pos || camera.position, camera.position); } catch { /* ocean stays under the craft */ }
    outlineUniforms.uRes.value.set(innerWidth, innerHeight);
      if (!postTried) { postTried = true; try { post = (/[?&]nopost/.test(location.search) || window.__touchDev) ? null : createPost(renderer, { hi: false }); } catch (e) { post = null; } }
    { const gl = renderer.getContext(); if (gl && gl.isContextLost && gl.isContextLost()) return; }   // b65: context-loss guard
    { const cssW = renderer.domElement.clientWidth || innerWidth, cssH = renderer.domElement.clientHeight || innerHeight; renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.setViewport(0, 0, cssW, cssH); }
    try { if (post) {
      const p = { time: elapsed, sunDir: FXQ.sunDir.value, bloom: (L && L.run && L.run.season === "winter" ? 0.08 : 0.14), vig: 0.20, thr: 1.18 };
      const sp = player ? player.speed : 150;
      p.blur = player ? THREE.MathUtils.clamp((sp - 150) / 110, 0, 1) * 0.55 + (controls.boost() ? 0.15 : 0) : 0;
      if (player && plane && viewMode === "chase" && !crashing) {
        post.project(tA.set(0, 0, 9).applyMatrix4(plane.matrixWorld), camera, _hz);
        if (_hz.z < 1) p.haze = { x: _hz.x, y: _hz.y, z: 0.5 + (controls.boost() ? 0.7 : 0) };
      }
      if (inCloud > 0.02) { p.white = Math.min(0.22, inCloud * 0.22); p.whiteCol = sky.cloudColor(); }
      p.hurt = player ? Math.max(0, 1 - (elapsed - lastDamage) / 0.45) * 0.5 : 0;
      p.nv = !!(window.__nv || L?.time === "night" || L?.run?.time === "night") && !crashing;
      p.flare = TS.on ? 0 : 1;
      if (TS.on) p.bloom = 0.22;
      if (shieldT > 0) p.bloom = Math.min(p.bloom, 0.06);
      if (renderer.toneMapping === THREE.NoToneMapping) renderer.toneMapping = THREE.ACESFilmicToneMapping;
      post.render(scene, camera, p);
    } else {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = (L && L.weather === "storm" && !TS.on) ? 0.95 : (L && L.time === "night" && !TS.on) ? 1.15 : 0.94;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    } } catch (e) { console.warn("b65 render fallback", e); post = null; try { renderer.setRenderTarget(null); renderer.render(scene, camera); } catch (e2) { /* next frame */ } }
    try { renderLockZoom(); } catch (e) { console.warn("lock zoom", e); }
    renderWeaponCam();
  }

  return {
    scene, camera, load, update, render, hudState, titleFrame, titleOff, advance(sec) { const n = Math.round(sec / 0.04); for (let i = 0; i < n; i++) update(0.04); }, titleAdvance(sec) { if (!TS.on) titleOn(); const n = Math.round(sec / 0.05); for (let i = 0; i < n; i++) tsUpdate(0.05); }, attachWeaponCam, runLabel,
    /** seconds > 0 = mission countdown; 0 / null = endless (timer counts up) */
    weather: () => (sky.state ? sky.state().weather : "clear"), cloudIn: () => inCloud,
    lockNearest, tapSelect, cycleTgt, killCount: () => Object.values(stats.kills).reduce((a, c) => a + c, 0), skillInfo: () => ({ skill, tier: tierOf() }),
    setThrottle(v) { throttle = Math.max(0, Math.min(1, v)); },
    getThrottle: () => throttle,
    snapshot() {
      if (!player || crashing) return null;
      const nj = targets.filter((t) => t.kind !== "jet");
      return { p: [player.pos.x, player.pos.y, player.pos.z], q: [player.q.x, player.q.y, player.q.z, player.q.w], sp: player.speed, hp: player.hp, rk: player.rockets, bb: player.bombs, thr: throttle,
        dead: nj.map((t, i) => (t.alive ? -1 : i)).filter((i) => i >= 0),
        deadAt: targets.filter((t) => !t.alive && t.kind !== "jet").map((t) => [t.kind, Math.round(t.pos.x), Math.round(t.pos.z)]),
        prog: { ...progress }, score, combo, lives, flares:player.flares, fuel:fuelV, moabs, shields };
    },
    restoreSnap(sn) {
      if (!sn || !player) return;
      const nj = targets.filter((t) => t.kind !== "jet");
      for (const i of sn.dead || []) { const t = nj[i]; if (t && t.alive) { t.alive = false; t.hp = 0; scene.remove(t.obj); } }
      for (const rec of sn.deadAt || []) {
        const kind = rec[0], x = rec[1], z = rec[2];
        const t = targets.find((o) => o.alive && o.kind === kind && Math.abs(o.pos.x - x) < 40 && Math.abs(o.pos.z - z) < 40);
        if (t) { t.alive = false; t.hp = 0; if (!t.sink) scene.remove(t.obj); }
      }
      Object.assign(progress, sn.prog || {});
      if (sn.moabs != null) moabs = sn.moabs;
      if (sn.shields != null) shields = sn.shields;
      lives = Math.max(1, Math.min(5, sn.lives ?? lives)); player.flares = sn.flares ?? 12; fuelV = sn.fuel ?? 1;
      if (jetSpawner) { const quota = L.objectives.find(o => o.kind === "jet")?.need || 0; jetSpawner.remaining = Math.max(0, quota - (progress.jet || 0)); }
      ops = null; camCut = null; gearAnim = gearWant = 0; plane.userData.setGear?.(0);
      player.pos.set(...sn.p); player.q.set(...sn.q); player.q.normalize(); player.speed = sn.sp || 150; player.hp = sn.hp ?? 100; player.rockets = Math.min(MSL_MAX, sn.rk ?? player.rockets); player.bombs = sn.bb ?? player.bombs;
      throttle = sn.thr ?? throttle; syncAngles(); player.vel.set(0, 0, -1).applyQuaternion(player.q).multiplyScalar(player.speed); updatePlaneTransform(); invulnUntil = elapsed + 3; snapCamera();
    },
    takeoff, autoLand: () => startLanding(true), opsMode: () => (ops ? ops.mode : null), fuel: () => fuelV, setFuel: (v) => { fuelV = v; },
    setTime(sec) { endless = !sec; timeLeft = sec || 0; },
    setAssist(v) { assist = !!v; aP = aR = 0; try { localStorage.setItem("jet-assist", assist ? "1" : "0"); } catch { /* ignore */ } },
    assistOn() { return assist; },
    setScore(v) { score = Math.max(0, v | 0); },
    start() { running = true; ended = false; controls.setEnabled(true); audio.startEngine(); },
    pause() { running = false; },
    resume() { if (!ended) running = true; },
    running: () => running,
    ended: () => ended,
    setView, view: () => viewMode,
    setCraft, craft: () => craft, deployLevelCraft, biome: () => L?.biome80 || null,
    barrelRoll: (d = 1) => startRoll(d),
    quit() { audio.seeker?.(false); audio.rwrLock?.(false); running = false; ended = true; controls.setEnabled(false); audio.stopEngine(); },
    level: () => L,
    debug: () => ({ rollRate, rollAcc, lowAlt, player, maneuver, crashing, heat, overheated, stats, timeLeft, camUp: camera.up.clone(), camPos: camera.position.clone(), groundBelow: player ? groundAt(player.pos.x, player.pos.z) : 0 }),
    loop: (d) => startLoop(d),
    roll: (d) => startRoll(d),
    eject() { if (criticalUntil > elapsed) startEject(); },
    ejectNow() { if (running && !crashing && player) { if (ops) { ops = null; opsHud(); } startEject(); } },
    dropMoab, armShield, moabLiveFx: () => moabFx.live(), counts() { return { moabs, shields, shieldT, laserT }; },
    stats: () => stats,
    dbg: { stealth: () => { stealthT = 12; tickStealthFx(); return { stealthT, opacity: plane?.children?.[0]?.material?.opacity ?? null }; }, landDist: () => ops && ops.F ? Math.round(Math.hypot(ops.F.x - player.pos.x, ops.F.z - player.pos.z)) : null, sam: () => { launchSam({ pos: player.pos.clone().add(V(300, -250, -700)), vel: V() }, "site"); return true; }, boss: () => { spawnBoss(); return true; }, bossNear: (g = 300) => { const b = targets.find((t) => t.alive && t.kind === "boss"); if (!b) return null; b.anchor.copy(player.pos).addScaledVector(fwdFrom(player.yaw, 0, V()), g); b.anchor.y = player.pos.y + 40; return true; }, bossHit: (n = 1) => { const b = targets.find((t) => t.alive && t.kind === "boss"); if (!b) return null; let k = 0; for (const q of b.pods) if (q.alive && k < n) { k++; q.hp = 0; kill(q); } return k; }, bossLaser: () => { const b = targets.find((t) => t.alive && t.kind === "boss"); if (!b) return null; b.clock = 15.3; return true; }, beamOn: () => { const b = targets.find((t) => t.alive && t.kind === "boss"); return b ? b.beam.visible : null; }, dive: () => { player.pos.y = groundAt(player.pos.x, player.pos.z) + 320; player.q.setFromEuler(_eu.set(-0.75, player.yaw, 0, "YXZ")); player.vel.set(0, -150, 0); }, slow: () => { player.speed = 70; }, opsMode: () => ops ? ops.mode : null, proj: () => { const out = []; const add = (t, k) => { const v = t.pos.clone().project(camera); if (v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95) out.push({ k, x: Math.round((v.x + 1) / 2 * innerWidth), y: Math.round((1 - v.y) / 2 * innerHeight), d: Math.round(t.pos.distanceTo(player.pos)) }); }; for (const t of targets) if (t.alive) add(t, t.heli ? "heli" : t.kind); for (const a of allies) if (a.alive) add(a, "ally"); return out; },
      hopCas: () => {
        if (!player) return null;
        const land = landSpot(player.pos.x, player.pos.z, 40, 1400);
        if (land) { player.pos.x = land.x; player.pos.z = land.z; }
        player.pos.y = groundAt(player.pos.x, player.pos.z) + 92;
        player.pitch = -0.22; player.q.setFromEuler(_eu.set(-0.22, player.yaw, 0, "YXZ"));
        player.speed = 22; player.vf = 18;
        const f = fwdFrom(player.yaw, 0, V());
        for (let s = 0; s < 10; s++) {
          const p = player.pos.clone().addScaledVector(f, 36 + (s % 5) * 6);
          p.x += ((s % 5) - 2) * 8; p.y = groundAt(p.x, p.z);
          if (terrain.isWater(p.x, p.z)) continue;
          addTarget("infantry", soldierMesh(false), p, { hp: 2, heading: player.yaw, squad: 11, role: s === 9 ? "rpg" : "rifle" });
        }
        const vp = player.pos.clone().addScaledVector(f, 58); vp.x += 14; vp.y = groundAt(vp.x, vp.z);
        if (!terrain.isWater(vp.x, vp.z)) addTarget("tank", createJeep(), vp, { heading: player.yaw, hp: 5, cas: "tech" });
        updatePlaneTransform(); snapCamera(); return craft;
      },
      hopIsland: () => {
        if (!player) return null;
        let land = landSpot(player.pos.x, player.pos.z, 80, 2800);
        for (let i = 0; i < 10 && land && land.y < 18; i++) land = landSpot(land.x, land.z, 120, 900) || land;
        if (!land) {
          for (let r = 200; r < 4200 && !land; r += 160) {
            for (let i = 0; i < 24; i++) {
              const a = (i / 24) * Math.PI * 2;
              const x = player.pos.x + Math.cos(a) * r, z = player.pos.z + Math.sin(a) * r;
              if (!terrain.isWater(x, z) && groundAt(x, z) > 8) { land = new THREE.Vector3(x, groundAt(x, z), z); break; }
            }
          }
        }
        if (land) { player.pos.x = land.x; player.pos.z = land.z; }
        player.pos.y = Math.max(groundAt(player.pos.x, player.pos.z) + 240, 200);
        ops = null; camCut = null; gearAnim = gearWant = 0; plane.userData.setGear?.(0);
        let peak = null, ph = -1;
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2, x = player.pos.x + Math.cos(a) * 700, z = player.pos.z + Math.sin(a) * 700;
          const h = groundAt(x, z); if (h > ph) { ph = h; peak = { x, z }; }
        }
        if (peak) player.yaw = Math.atan2(-(peak.x - player.pos.x), -(peak.z - player.pos.z));
        player.q.copy(levelQuat(_q)); syncAngles(); player.speed = 180;
        updatePlaneTransform(); snapCamera();
        return Math.round(player.pos.y - groundAt(player.pos.x, player.pos.z));
      },
      stage: () => { const f = fwdFrom(player.yaw, player.pitch, V()), r = V(-f.z, 0, f.x).normalize(); const put = (t, df, dr, du) => { t.pos.copy(player.pos).addScaledVector(f, df).addScaledVector(r, dr); t.pos.y += du; t.yaw = player.yaw + Math.PI; };
        let js = targets.filter((t) => t.alive && t.kind === "jet" && !t.heli); if (!js[0]) { spawnJetAhead(player.pos, false); js = targets.filter((t) => t.alive && t.kind === "jet" && !t.heli); } if (js[0]) put(js[0], 620, 36, 18); let h = targets.find((t) => t.alive && t.heli) || spawnHeli(player.pos); put(h, 720, -260, -40); h.hoverY = h.pos.y;
        let a = allies.find((x) => x.alive && x.kind === "jet") || addAlly("jet", createAllyJet(), player.pos.clone()); put(a, 420, -120, 90); a.yaw = player.yaw; },
      shieldOn: () => {
        if (!player) return 0;
        ops = null; shieldT = 8; shieldFade = 1;
        setView("chase");
        player.yaw = 0.22; player.pitch = 0.08; player.bank = 0.18;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.18, "YXZ"));
        player.speed = 188; throttle = 0.72;
        inspectDist = 14;
        updatePlaneTransform(); snapCamera();
        tickShieldFx(0.016);
        const f = fwdFrom(player.yaw, player.pitch, V()), r = V().set(-f.z, 0, f.x);
        camera.position.copy(player.pos).addScaledVector(f, -22).addScaledVector(r, 16);
        camera.position.y += 6.2;
        camera.lookAt(player.pos.x + f.x * 4, player.pos.y + 0.6, player.pos.z + f.z * 4);
        camera.fov = 48; camera.updateProjectionMatrix();
        return shieldT;
      }, shieldOff: () => { shieldT = 0; shieldFade = 0; tickShieldFx(); return 0; },
      muzzleState: () => ({ muzzle: !!muzzle.visible, left: !!muzzleL.visible, right: !!muzzleR.visible }),
      hideMuzzle: () => { hideMuzzleFlash(); return true; },       lockOn: () => { player.yaw = 0; player.pitch = 0; player.bank = 0; player.q.copy(levelQuat(_q)); syncAngles(); updatePlaneTransform(); let t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli); if (!t) { spawnJetAhead(player.pos, false); t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli); } if (!t) return false; const f = fwdFrom(player.yaw, player.pitch, V()); t.pos.copy(player.pos).addScaledVector(f, 420); t.pos.y += 22; t.yaw = player.yaw; t.vel.copy(f).multiplyScalar(t.speed || 160); tapTarget = t; tapT = 24; lockTarget = t; lockCand = t; lockTime = 1.6; WC.state = "pre"; WC.tgt = t; WC.label = "MSL CAM"; return t.kind; }, giftNear: () => { if (!player) return null; shieldT = 0; stealthT = 0; tickShieldFx(); tickStealthFx(); player.yaw = 0; player.pitch = 0.02; player.q.setFromEuler(_eu.set(0.02, 0, 0, "YXZ")); const kinds = ["fuel", "health", "shield"]; const shown = []; player.pos.y = Math.max(player.pos.y, groundAt(player.pos.x, player.pos.z) + 860); const y = player.pos.y + 36; const spread = innerWidth < innerHeight ? 78 : 110; for (let i = 0; i < kinds.length; i++) { let z = prizes.find((q) => q.mesh && q.kind === kinds[i] && !shown.includes(q)); if (!z) { placeGift(kinds[i], player.pos.clone(), 0); z = prizes[prizes.length - 1]; } z.p.set(player.pos.x + (i - 1) * spread, y + (innerWidth < innerHeight ? 118 : 78), player.pos.z - (innerWidth < innerHeight ? 280 : 300)); z.mesh.position.copy(z.p); shown.push(z); } player.speed = 180; syncAngles(); snapCamera();
      const spread2 = innerWidth < innerHeight ? 72 : 96; for (let i = 0; i < kinds.length; i++) { const z = shown[i]; z.p.set(player.pos.x + (i - 1) * spread2, y + (innerWidth < innerHeight ? 168 : 132), player.pos.z - (innerWidth < innerHeight ? 360 : 390)); z.mesh.position.copy(z.p); }
      return { kind: shown[0].kind, y: Math.round(shown[0].p.y), n: prizes.length, shown: shown.map((z) => z.kind) }; },
      b89Seat: () => targets.filter((t) => t.alive && ["tank","sam","flak","base","ship"].includes(t.kind)).map((t) => { seatTarget(t, groundAt); const box = new THREE.Box3().setFromObject(t.obj); return { kind: t.kind, y: +t.pos.y.toFixed(1), minY: +box.min.y.toFixed(1), g: +groundAt(t.pos.x, t.pos.z).toFixed(1), buried: box.min.y < groundAt(t.pos.x, t.pos.z) - 1.2 }; }),
      b89Look: (pitch = -0.42) => { if (!player) return null; ops = null; player.pitch = pitch; player.q.setFromEuler(_eu.set(pitch, player.yaw, 0, "YXZ")); player.speed = 170; updatePlaneTransform(); snapCamera(); return true; },
      b89Goto: (kind = "city") => {
        if (!player) return null;
        ops = null;
        const w = terrain?.center || center;
        if (kind === "desert") { player.pos.set(w.x + 40, 0, w.z + 420); player.yaw = 0.12; }
        else { player.pos.set(w.x - 40, 0, w.z + 460); player.yaw = 0.08; }
        player.pos.y = Math.max(groundAt(player.pos.x, player.pos.z) + (kind === "desert" ? 118 : 190), kind === "desert" ? 128 : 210);
        player.pitch = kind === "desert" ? -0.28 : -0.26; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
        player.speed = 165; updatePlaneTransform(); snapCamera();
        if (kind === "desert") {
          camera.position.set(player.pos.x - 18, player.pos.y + 22, player.pos.z + 86);
          camera.lookAt(w.x + 80, 8, w.z - 40);
          camera.fov = 54; camera.updateProjectionMatrix();
        }
        const f = fwdFrom(player.yaw, 0, V()), r = V().set(-f.z, 0, f.x);
        let n = 0;
        for (const t of targets) {
          if (!t.alive || !["tank", "sam", "flak", "base"].includes(t.kind)) continue;
          t.pos.x = player.pos.x + f.x * (220 + n * 48) + r.x * ((n % 3) - 1) * 55;
          t.pos.z = player.pos.z + f.z * (220 + n * 48) + r.z * ((n % 3) - 1) * 55;
          t.pos.y = groundAt(t.pos.x, t.pos.z);
          try { seatTarget(t, groundAt); } catch { /* ignore */ }
          n++; if (n >= 6) break;
        }
        return { x: Math.round(player.pos.x), y: Math.round(player.pos.y), z: Math.round(player.pos.z), placed: n };
      },
      b89Dogfight: () => {
        if (!player) return null;
        ops = null; crashing = null;
        let js = targets.filter((t) => t.alive && t.kind === "jet" && !t.heli);
        if (!js[0]) { spawnJetAhead(player.pos, false); js = targets.filter((t) => t.alive && t.kind === "jet" && !t.heli); }
        const f = fwdFrom(player.yaw, player.pitch, new THREE.Vector3()), r = new THREE.Vector3(-f.z, 0, f.x).normalize();
        if (js[0]) { js[0].pos.copy(player.pos).addScaledVector(f, 190).addScaledVector(r, 52); js[0].pos.y += 14; js[0].yaw = player.yaw + Math.PI; js[0].pitch = 0.02; js[0].mode = "chase"; js[0].speed = 20; attachJetSignature(js[0]); js[0].obj.position.copy(js[0].pos); js[0].obj.rotation.set(0.02, js[0].yaw, -0.28, "YXZ"); }
        for (let i = 1; i < js.length; i++) { js[i].pos.copy(player.pos).addScaledVector(f, 520 + i * 40).addScaledVector(r, 260 + i * 30); js[i].pos.y += 36; js[i].yaw = player.yaw + 1.2; js[i].mode = "chase"; js[i].speed = 20; js[i].obj.position.copy(js[i].pos); }
        lockTarget = js[0] || lockTarget; lockCand = lockTarget; lockTime = 1.4;
        const m = missiles.find((x) => !x.active);
        if (m) { m.active = true; m.enemy = true; m.life = 12; m.decoy = null; m.p.copy(player.pos).addScaledVector(f, 110).addScaledVector(r, 36); m.p.y += 8; m.v.copy(f).multiplyScalar(-40); m.o.visible = true; m.o.scale.setScalar(1.62); m.o.position.copy(m.p); }
        try { deployFlares(m, true); } catch { /* ignore */ }
        if (!prizes.length) placeGift("fuel", player.pos.clone().addScaledVector(f, 150).addScaledVector(r, -62).add(V(0, 10, 0)));
        else { prizes[0].p.copy(player.pos).addScaledVector(f, 125).addScaledVector(r, -72); prizes[0].p.y += 28; prizes[0].mesh.position.copy(prizes[0].p); prizes[0].mesh.visible = true; prizes[0].mesh.scale.setScalar(1.05); }
        player.pitch = 0.04; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
        player.speed = 190; updatePlaneTransform(); snapCamera();
        return { jets: js.length, gifts: prizes.length, missiles: missiles.filter((x) => x.active).length };
      },
      b89EjectCam: (mode = "rockets") => {
        if (!crashing || !ejRig) return false;
        const p = crashing.ej?.pos || player.pos;
        if (mode === "chute") {
          ejectCameraChute(camera, p, plane && plane.visible ? plane.position : null);
        } else {
          ejectCameraBetweenLegs(camera, ejRig, plane, crashing.t, 0.016);
        }
        camera.updateProjectionMatrix();
        return true;
      },
      b90Boom: () => {
        if (!player) return null;
        ops = null;
        let js = targets.filter((t) => t.alive && t.kind === "jet" && !t.heli);
        if (!js[0]) { spawnJetAhead(player.pos, false); js = targets.filter((t) => t.alive && t.kind === "jet" && !t.heli); }
        const f = fwdFrom(player.yaw, player.pitch, V()), r = V().set(-f.z, 0, f.x).normalize();
        if (js[0]) { js[0].pos.copy(player.pos).addScaledVector(f, 210).addScaledVector(r, 36); js[0].pos.y += 10; js[0].obj.position.copy(js[0].pos); lockTarget = js[0]; lockCand = js[0]; lockTime = 1.6; }
        combo = 3; lastKillT = elapsed;
        try { showComboHud(3); showArcadeCallout("SPLASH ONE", "good"); } catch { /* ignore */ }
        const boomP = player.pos.clone().addScaledVector(f, 92).addScaledVector(r, -28); boomP.y += 4;
        cinemaFx.spawnBoom(boomP, 26, 2.4, true);
        try { cinemaFx.tickBooms(0.05, camera); } catch { /* ignore */ }
        try { fireRocket(); } catch { /* ignore */ }
        const live = rockets.find((x) => x.active);
        if (live && js[0]) { live.p.copy(player.pos).addScaledVector(f, 78).addScaledVector(r, 18); live.p.y += 2; live.v.subVectors(js[0].pos, live.p).normalize().multiplyScalar(240); live.target = js[0]; live.o.position.copy(live.p); watchWeapon(live, "MSL 1"); updateWeaponCam(0.016); }
        player.pitch = -0.04; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
        player.speed = 190; updatePlaneTransform(); snapCamera();
        events.onHit?.(true);
        try { const h = document.getElementById("hitmark"); if (h) { h.classList.add("on", "kill"); } } catch { /* ignore */ }
        return { combo, wc: WC.state, jets: js.length, boom: cinemaFx.liveBooms() };
      },
      b90Ace: () => {
        if (!player) return null;
        ops = null;
        let ace = targets.find((t) => t.alive && t.redAce) || spawnRedAce();
        const f = fwdFrom(player.yaw, player.pitch, V()), r = V().set(-f.z, 0, f.x).normalize();
        ace.pos.copy(player.pos).addScaledVector(f, 118).addScaledVector(r, 38); ace.pos.y -= 6;
        ace.yaw = player.yaw + 2.15; ace.obj.position.copy(ace.pos); ace.obj.rotation.set(0.04, ace.yaw, -0.55, "YXZ");
        ace.obj.visible = true;
        lockTarget = ace; lockCand = ace; lockTime = 1.8; tapTarget = ace;
        player.pitch = -0.16; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
        player.speed = 188; updatePlaneTransform(); snapCamera();
        return { ace: true, hp: ace.hp, maxHp: ace.maxHp, mission: L?.missionName, obj: L?.missionObj };
      },
      b90Mach: () => {
        if (!player) return null;
        ops = null;
        const w = waterSpot(player.pos.x, player.pos.z, 2800) || waterSpot(center.x, center.z, half * 0.55);
        if (w) { player.pos.x = w.x; player.pos.z = w.z; }
        player.pos.y = Math.max(groundAt(player.pos.x, player.pos.z) + 210, 240);
        player.yaw = 1.05; player.pitch = -0.04; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.18, "YXZ"));
        player.speed = 310; throttle = 0.98;
        lowAlt = false;
        updatePlaneTransform(); snapCamera();
        try { cinemaFx.tickMach(0.2, { plane, player, throttle: 0.98, boost: 1, craft, crashing: false, audio }); } catch { /* ignore */ }
        return { throttle, speed: player.speed, craft, water: !!(w) };
      },
      b91Cockpit: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("roadster"); } catch { /* ignore */ }
        setView("cockpit");
        player.pitch = -0.02; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.22, "YXZ"));
        player.speed = 210; throttle = 0.92;
        try { controls.stick.roll = 0.38; controls.stick.pitch = -0.12; } catch { /* ignore */ }
        updatePlaneTransform(); snapCamera();
        try { plane.userData.hands?.update(0.016, { roll: 0.42, pitch: -0.18, yaw: 0 }, 0.92, 0, 0); } catch { /* ignore */ }
        return { craft, view: viewMode, yoke: !!plane?.userData?.cockpit };
      },
      b92Storm: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("jet"); } catch { /* ignore */ }
        setView("chase");
        if (L) {
          L.time = "night"; L.weather = "storm";
          if (L.run) { L.run.time = "night"; L.run.weather = "storm"; }
          try { sky.apply("night", "storm", { center, half, seed: (L.seed % 100000) + 1, terrain: terrain?.materials || [] }); } catch { /* ignore */ }
          try { applyTerrainSky("storm", true, L.biome80); } catch { /* ignore */ }
          try { worldFx.setMood?.(true); } catch { /* ignore */ }
        }
        if (pad?.obj) {
          try { stormFx.attach(pad.obj); } catch { /* ignore */ }
          const hd = pad.heading || 0;
          const back = 470;
          player.pos.set(pad.pos.x + Math.sin(hd) * back, (pad.deckTop || 16) + 168, pad.pos.z + Math.cos(hd) * back);
          player.yaw = hd + Math.PI; player.pitch = -0.04;
          player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.05, "YXZ"));
        } else {
          player.pos.y = Math.max(player.pos.y, 120);
          player.pitch = -0.12; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
        }
        player.speed = 168; throttle = 0.72;
        inspectDist = 16;
        updatePlaneTransform(); snapCamera();
        try {
          const skyP = (pad?.pos || camera.position).clone();
          skyP.y += 40;
          stormFx.spawnBolt(skyP, true);
          stormFx.spawnBolt(skyP.clone().add(V(80, 10, -40)), true);
        } catch { /* ignore */ }
        try { stormFx.update(0.05, camera.position, elapsed, true); } catch { /* ignore */ }
        return { carrier: !!pad, lights: stormFx.lightCount(), bolts: stormFx.liveBolts(), meatball: stormFx.hasMeatball(), weather: L?.weather, sky: sky.state?.().weather };
      },
      b93Ready: () => {
        if (!player) return null;
        try { if (strip) parkAtStart(); } catch { /* ignore */ }
        ops = { mode: "ready", t: 4, kf: 1, ka: 1, kh: 1, fuel0: 1, r0: player.rockets, b0: player.bombs };
        camCut = { kind: "beauty", t: 0, dur: 1e9, dir: 1 };
        opsHud();
        updatePlaneTransform(); snapCamera();
        return { ops: ops?.mode || null };
      },
      b94Karst: () => {
        if (!player) return null;
        ops = null;
        setView("chase");
        const w = waterSpot(player.pos.x, player.pos.z, 900) || { x: player.pos.x, z: player.pos.z };
        player.pos.set(w.x, Math.max(90, groundAt(w.x, w.z) + 110), w.z);
        player.yaw = 0.55; player.pitch = -0.18;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.04, "YXZ"));
        player.speed = 160; throttle = 0.7;
        inspectDist = 18;
        updatePlaneTransform(); snapCamera();
        camera.position.set(player.pos.x - 30, 78, player.pos.z + 210);
        camera.lookAt(player.pos.x + 10, 55, player.pos.z - 80);
        camera.fov = 46;
        camera.updateProjectionMatrix();
        return { karst: true, view: viewMode };
      },
      b96Horizon: () => {
        if (!player) return null;
        ops = null;
        setView("chase");
        const w = waterSpot(center.x, center.z, Math.min(1800, half * 0.35)) || waterSpot(player.pos.x, player.pos.z, 1400) || { x: player.pos.x, z: player.pos.z };
        player.pos.set(w.x, Math.max(130, groundAt(w.x, w.z) + 150), w.z);
        player.yaw = 0.22; player.pitch = -0.08;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.03, "YXZ"));
        player.speed = 176; throttle = 0.76;
        inspectDist = 20;
        updatePlaneTransform(); snapCamera();
        camera.position.set(player.pos.x - 20, player.pos.y + 12, player.pos.z + 42);
        camera.lookAt(player.pos.x + 24, player.pos.y - 10, player.pos.z - 340);
        camera.fov = 56;
        camera.updateProjectionMatrix();
        try { worldFx.followOcean?.(player.pos, camera.position); } catch { /* ignore */ }
        let js = targets.filter((t) => t.alive && t.kind === "jet" && !t.heli);
        if (!js[0]) spawnJetAhead(player.pos, false);
        js = targets.filter((t) => t.alive && t.kind === "jet" && !t.heli);
        if (js[0]) {
          const f = fwdFrom(player.yaw, player.pitch, V());
          js[0].pos.copy(player.pos).addScaledVector(f, 520);
          js[0].pos.y += 18;
          js[0].obj.position.copy(js[0].pos);
        }
        return { horizon: true, view: viewMode };
      },
      b96Combat: () => {
        if (!player) return null;
        ops = null;
        setView("chase");
        let t = targets.find((q) => q.alive && (q.kind === "jet" || q.kind === "tank" || q.kind === "ship"));
        if (!t) { spawnJetAhead(player.pos, false); t = targets.find((q) => q.alive); }
        if (t) {
          const f = fwdFrom(player.yaw, player.pitch, V());
          t.pos.copy(player.pos).addScaledVector(f, 340);
          t.pos.y = t.kind === "jet" ? player.pos.y + 10 : groundAt(t.pos.x, t.pos.z);
          tapTarget = t; tapT = 24; lockTarget = t; lockCand = t; lockTime = 1.6;
        }
        try { fireRocket(); } catch { /* ignore */ }
        for (let i = 0; i < 8; i++) updateProjectiles(0.04);
        if (t && !t._b96boomed) {
          t._b96boomed = true;
          explode(t.pos.clone().add(tA.set(0, 8, 0)), 16, 1.25);
          try { cinemaFx.tickBooms(0.10, camera); } catch { /* ignore */ }
        }
        const aim = t?.pos || player.pos;
        camera.position.set(aim.x + 78, aim.y + 34, aim.z + 110);
        camera.lookAt(aim.x, aim.y + 10, aim.z);
        camera.fov = 48;
        camera.updateProjectionMatrix();
        try { cinemaFx.tickBooms(0.08, camera); } catch { /* ignore */ }
        return { combat: true, lock: !!(lockTarget && lockTarget.alive), rockets: rockets.filter((r) => r.active).length };
      },
      b95Horizon: () => {
        if (!player) return null;
        ops = null;
        setView("chase");
        const w = waterSpot(player.pos.x, player.pos.z, 1400) || { x: player.pos.x, z: player.pos.z };
        player.pos.set(w.x, Math.max(120, groundAt(w.x, w.z) + 140), w.z);
        player.yaw = 0.18; player.pitch = -0.06;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.02, "YXZ"));
        player.speed = 172; throttle = 0.74;
        inspectDist = 22;
        updatePlaneTransform(); snapCamera();
        camera.position.set(player.pos.x - 18, player.pos.y + 8, player.pos.z + 36);
        camera.lookAt(player.pos.x + 40, player.pos.y - 18, player.pos.z - 420);
        camera.fov = 52;
        camera.updateProjectionMatrix();
        return { horizon: true, view: viewMode };
      },
      b93Cockpit: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("jet"); } catch { /* ignore */ }
        setView("cockpit");
        player.pitch = 0.06; player.bank = 0.18;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.18, "YXZ"));
        player.speed = 196; throttle = 0.78;
        updatePlaneTransform(); snapCamera();
        let hidden = 0, shown = 0;
        plane.traverse((o) => { if (!o.isMesh) return; if (o.visible) shown++; else hidden++; });
        return { craft, view: viewMode, hidden, shown, canopy: true };
      },
      b93Ccip: () => {
        if (!player) return null;
        ops = null;
        setView("chase");
        player.pitch = -0.28; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
        player.speed = 168;
        const f = fwdFrom(player.yaw, 0, V());
        let n = 0;
        for (const t of targets) {
          if (!t.alive || !["tank", "sam", "flak", "base", "ship"].includes(t.kind)) continue;
          t.pos.x = player.pos.x + f.x * (260 + n * 40);
          t.pos.z = player.pos.z + f.z * (260 + n * 40);
          t.pos.y = groundAt(t.pos.x, t.pos.z);
          n++; if (n >= 5) break;
        }
        updatePlaneTransform(); snapCamera();
        return { ccip: !!ccip, bombs: player.bombs, moabs };
      },
      b202OasisAudit: () => sceneDress.oasisAudit?.() || { inWater: -1 },
      b202Desert: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("jet"); } catch { /* ignore */ }
        setView("chase");
        const w = terrain?.center || center;
        player.pos.set(w.x + 40, 0, w.z + 460);
        player.pos.y = Math.max(groundAt(player.pos.x, player.pos.z) + 132, 140);
        player.yaw = 0.08; player.pitch = -0.30; player.bank = 0.06;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.06, "YXZ"));
        player.speed = 168; throttle = 0.7;
        gearWant = 0; gearAnim = 0; plane.userData.setGear?.(0);
        hideMuzzleFlash();
        updatePlaneTransform();
        const ox = w.x + 80, oz = w.z - 40;
        camera.position.set(ox - 160, 48, oz + 410);
        camera.up.set(0, 1, 0);
        camera.fov = 52;
        camera.lookAt(ox + 20, 70, oz - 180);
        camera.updateProjectionMatrix();
        return { oasis: true, y: Math.round(player.pos.y), audit: sceneDress.oasisAudit?.() };
      },
      b202Shield: () => {
        if (!player) return null;
        ops = null; shieldT = 8; shieldFade = 1;
        setView("chase");
        player.yaw = 0.22; player.pitch = 0.08; player.bank = 0.18;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.18, "YXZ"));
        player.speed = 188; throttle = 0.72;
        inspectDist = 14;
        hideMuzzleFlash();
        updatePlaneTransform(); snapCamera();
        tickShieldFx(0.016);
        const f = fwdFrom(player.yaw, player.pitch, V()), r = V().set(-f.z, 0, f.x);
        camera.position.copy(player.pos).addScaledVector(f, -22).addScaledVector(r, 16);
        camera.position.y += 6.2;
        camera.lookAt(player.pos.x + f.x * 4, player.pos.y + 0.6, player.pos.z + f.z * 4);
        camera.fov = 48; camera.updateProjectionMatrix();
        return { shield: shieldT, fade: shieldFade };
      },
      b202Moab: () => {
        if (!player) return null;
        ops = null;
        setView("chase");
        const w = terrain?.center || center;
        const p = new THREE.Vector3(w.x - 180, 0, w.z + 160);
        p.y = Math.max(2, groundAt(p.x, p.z));
        try { moabFx.clear?.(); } catch { /* ignore */ }
        try { moabFx.detonate(p, p.y); } catch { /* ignore */ }
        blast(p, 520, 140);
        try { moabFx.update(1.72); } catch { /* ignore */ }
        camCut = null;
        camera.position.set(p.x + 520, p.y + 168, p.z + 640);
        camera.up.set(0, 1, 0);
        camera.fov = 46;
        camera.lookAt(p.x, p.y + 148, p.z);
        camera.updateProjectionMatrix();
        lastMoab = p.clone();
        return { live: moabFx.live(), at: p.toArray() };
      },
      b202MoabCam: () => {
        const p = lastMoab;
        if (!p) return null;
        camera.position.set(p.x + 520, p.y + 168, p.z + 640);
        camera.up.set(0, 1, 0);
        camera.fov = 46;
        camera.lookAt(p.x, p.y + 148, p.z);
        camera.updateProjectionMatrix();
        return { live: moabFx.live(), at: p.toArray() };
      },
      b203Cam: () => ({ view: viewMode, fov: camera.fov, near: camera.near, throttle, fovAb }),
      b204State: () => {
        const p = plane ? plane.position.clone().project(camera) : null;
        return {
          bank: player?.bank || 0,
          roll: player?.bank || 0,
          pitch: player?.pitch || 0,
          rockets: player?.rockets ?? 0,
          bombs: player?.bombs ?? 0,
          shots: stats.shots,
          fov: camera.fov,
          camUpY: camera.up.y,
          jetNdcX: p ? p.x : 0,
          jetNdcY: p ? p.y : 0,
          crashing: !!crashing,
          chute: !!(crashing && crashing.ej && crashing.ej.st >= 2),
          flame: !!(plane?.userData?.flame?.visible),
          shake,
          camShakeT,
        };
      },
      b204Roll: (dir = 1) => {
        if (!player) return null;
        ops = null;
        setView("chase");
        controls._joy?.(dir * 0.92, 0);
        return true;
      },
      skipEject: () => {
        if (crashing) crashing.t = (crashing.endAt || 9.6) - 0.02;
        return true;
      },
      previewSetup: (kind = "island") => {
        if (!player) return null;
        ops = null; camCut = null; setView("chase");
        inspectDist = 0;
        const yaw = 0.55;
        const f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.sin(0) - Math.cos(yaw));
        f.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        if (kind === "island") {
          const isl = (worldFx.islands || []).filter(v => v.showcase);
          const c = isl.length ? isl.reduce((v, q) => v.add(new THREE.Vector3(q.x / isl.length, 0, q.z / isl.length)), new THREE.Vector3()) : new THREE.Vector3(center.x, 0, center.z);
          player.pos.set(c.x, 285, c.z).addScaledVector(f, -500).addScaledVector(right, 80);
        } else {
          const c = terrain?.center || center;
          const x = c.x + 180, z = c.z + 600;
          player.pos.set(x, Math.max(350, groundAt(x, z) + 330), z);
        }
        player.yaw = kind === "island" ? yaw + 0.25 : 0.48;
        player.pitch = kind === "island" ? 0.025 : 0.0;
        player.bank = 0;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
        player.speed = 190; throttle = 0.78;
        player.vel.set(0, 0, -1).applyQuaternion(player.q).multiplyScalar(player.speed);
        rollRate = 0; smYawR = 0; smPR = 0; aero.pitch = 0; aero.yaw = 0; aero.inPitch = 0; aero.inRoll = 0;
        assistDanger = 0; alertTimer = 0; alertMsg = null; lowAlt = false;
        if (elapsed < 6) elapsed = 6;
        gearWant = 0; gearAnim = 0; plane.userData.setGear?.(0);
        hideMuzzleFlash();
        updatePlaneTransform(); snapCamera();
        cinemaVisuals.invalidate();
        return { pos: player.pos.toArray(), ground: groundAt(player.pos.x, player.pos.z), ahead: [1,3,5,7].map(k => groundAt(player.pos.x + player.vel.x*k, player.pos.z + player.vel.z*k)), islands: (worldFx.islands || []).length, biome: L?.biome80?.id };
      },
      previewState: () => ({ ...cinemaVisuals.state(), bank: player?.bank, pitch: player?.pitch, yaw: player?.yaw, rollRate, smYawR, smPR }),
      b205Ocean: () => {
        if (!player) return null;
        ops = null;
        setView("chase");
        const w = waterSpot(player.pos.x, player.pos.z, 1600) || waterSpot(center.x, center.z, half * 0.45) || { x: player.pos.x, z: player.pos.z };
        player.pos.set(w.x, Math.max(156, groundAt(w.x, w.z) + 172), w.z);
        player.yaw = 0.55; player.pitch = -0.11; player.bank = 0.02;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.02, "YXZ"));
        player.speed = 186; throttle = 0.82;
        inspectDist = 18;
        updatePlaneTransform(); snapCamera();
        try { worldFx.followOcean?.(player.pos, camera.position); } catch { /* ignore */ }
        return { ocean: true, y: +player.pos.y.toFixed(1) };
      },
      b205SeatCam: () => {
        if (!ejRig?.root) return null;
        const p = new THREE.Vector3();
        ejRig.root.getWorldPosition(p);
        camera.position.set(p.x + 5.8, p.y + 3.4, p.z - 7.2);
        camera.up.set(0, 1, 0);
        camera.fov = 38;
        camera.near = 0.08;
        camera.lookAt(p.x, p.y + 1.35, p.z);
        camera.updateProjectionMatrix();
        return { seat: true, visible: !!ejRig.seat?.visible, x: +p.x.toFixed(1), y: +p.y.toFixed(1) };
      },
      b205Mats: () => {
        let n = 0, rough = 0, metal = 0, noisy = 0;
        plane?.traverse((o) => {
          if (!o.isMesh || !o.material || o.material.transparent) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (!m || m.userData?.skipSkin) continue;
            if (m.roughness == null) continue;
            n++; rough += m.roughness; metal += m.metalness || 0;
            if (m.normalMap || m.bumpMap) noisy++;
          }
        });
        return { n, roughness: n ? +(rough / n).toFixed(3) : 0, metalness: n ? +(metal / n).toFixed(3) : 0, noisy };
      },
      b203CityNight: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("jet"); } catch { /* ignore */ }
        setView("chase");
        const w = terrain?.center || center;
        player.pos.set(w.x - 30, 0, w.z + 420); player.yaw = 0.06;
        player.pos.y = Math.max(groundAt(player.pos.x, player.pos.z) + 168, 188);
        player.pitch = -0.10; player.bank = 0.08;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.08, "YXZ"));
        player.speed = 186; throttle = 0.92;
        gearWant = 0; gearAnim = 0; plane.userData.setGear?.(0);
        hideMuzzleFlash();
        updatePlaneTransform(); snapCamera();
        camera.position.set(player.pos.x - 18, player.pos.y + 28, player.pos.z + 62);
        camera.lookAt(w.x + 10, 92, w.z - 40);
        camera.fov = 52;
        camera.updateProjectionMatrix();
        try { applyTerrainSky("night", false, { id: "city" }); } catch { /* ignore */ }
        if (scene.fog) scene.fog.color.setHex(0x12183a);
        renderer.toneMappingExposure = 0.64;
        try { worldFx.setHorizon?.(new THREE.Color(0x12183a)); worldFx.setFog?.(new THREE.Color(0x0c1230)); worldFx.setSkyTex?.(null); worldFx.setCityNight?.(); } catch { /* ignore */ }
        let t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli);
        if (!t) { spawnJetAhead(player.pos, false); t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli); }
        if (t) {
          const f = fwdFrom(player.yaw, player.pitch, V());
          t.pos.copy(player.pos).addScaledVector(f, 380);
          t.pos.y += 12;
          t.obj.position.copy(t.pos);
          try { t.obj.userData.burn?.(1, 1); attachJetSignature(t); tickJetSignature(t, scene, elapsed, puff); } catch { /* ignore */ }
          tapTarget = t; tapT = 24; lockTarget = t; lockCand = t; lockTime = 1.6;
        }
        try { plane.userData.burn?.(1, 1); } catch { /* ignore */ }
        return { cityNight: true, lock: !!(lockTarget && lockTarget.alive), view: viewMode };
      },
      b203CityDay: () => {
        if (!player) return null;
        ops = null;
        setView("chase");
        const w = terrain?.center || center;
        player.pos.set(w.x - 40, 0, w.z + 480); player.yaw = 0.1;
        player.pos.y = Math.max(groundAt(player.pos.x, player.pos.z) + 150, 170);
        player.pitch = -0.14; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.04, "YXZ"));
        player.speed = 172; throttle = 0.7;
        updatePlaneTransform(); snapCamera();
        camera.position.set(player.pos.x - 10, player.pos.y + 22, player.pos.z + 42);
        camera.lookAt(w.x, 48, w.z - 20);
        camera.fov = 54;
        camera.updateProjectionMatrix();
        try { applyTerrainSky("day", false, { id: "city" }); } catch { /* ignore */ }
        try { worldFx.setCityDay?.(); } catch { /* ignore */ }
        return { cityDay: true };
      },
      b203Kill: () => {
        if (!player) return null;
        if (window.__b203KillDone) {
          try { hideWaveBanner(); } catch { /* ignore */ }
          try { showArcadeCallout("TARGET DESTROYED +500", "good"); } catch { /* ignore */ }
          return { kill: true, score, flash: document.getElementById("b90-callout")?.textContent || "", rockets: rockets.filter((r) => r.active).length };
        }
        window.__b203KillDone = true;
        ops = null;
        setView("chase");
        player.yaw = 0; player.pitch = 0.02; player.bank = 0.04;
        player.q.copy(levelQuat(_q)); syncAngles();
        player.speed = 188; throttle = 0.86;
        hideMuzzleFlash();
        updatePlaneTransform();
        let t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli);
        if (!t) { spawnJetAhead(player.pos, false); t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli); }
        if (!t) return { kill: false };
        const f = fwdFrom(player.yaw, player.pitch, V());
        t.pos.copy(player.pos).addScaledVector(f, 340);
        t.pos.y += 16;
        t.yaw = player.yaw; t.vel.copy(f).multiplyScalar(t.speed || 150);
        t.obj.position.copy(t.pos);
        tapTarget = t; tapT = 24; lockTarget = t; lockCand = t; lockTime = 1.6;
        try { fireRocket(); } catch { /* ignore */ }
        for (let i = 0; i < 10; i++) updateProjectiles(0.04);
        const before = score;
        waveKills = 0;
        if (t.alive) { t.hp = 0; kill(t); }
        waveHold = false;
        try { hideWaveBanner(); } catch { /* ignore */ }
        camera.position.copy(player.pos).addScaledVector(f, -18);
        camera.position.y += 7.2;
        camera.lookAt(player.pos.x + f.x * 70, player.pos.y + 2, player.pos.z + f.z * 70);
        camera.fov = 56;
        camera.updateProjectionMatrix();
        try { showArcadeCallout(killCallout("jet", false, 1, Math.max(500, score - before)), "good"); } catch { /* ignore */ }
        return { kill: true, score, flash: document.getElementById("b90-callout")?.textContent || "", rockets: rockets.filter((r) => r.active).length };
      },
      b203Storm: () => {
        const pose = (() => {
          if (!player) return null;
          ops = null;
          if (L) {
            L.time = "night"; L.weather = "storm";
            if (L.run) { L.run.time = "night"; L.run.weather = "storm"; }
            try { sky.apply("night", "storm", { center, half, seed: (L.seed % 100000) + 1, terrain: terrain?.materials || [] }); } catch { /* ignore */ }
            try { applyTerrainSky("storm", true, L.biome80); } catch { /* ignore */ }
            try { worldFx.setMood?.(true); } catch { /* ignore */ }
          }
          if (pad?.obj) {
            try { stormFx.attach(pad.obj); } catch { /* ignore */ }
            const hd = pad.heading || 0;
            player.pos.set(pad.pos.x + Math.sin(hd) * 240, (pad.deckTop || 16) + 128, pad.pos.z + Math.cos(hd) * 240);
            player.yaw = hd + Math.PI; player.pitch = -0.08;
            player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.02, "YXZ"));
            camera.position.set(pad.pos.x + Math.sin(hd) * 168, (pad.deckTop || 16) + 86, pad.pos.z + Math.cos(hd) * 168);
            camera.lookAt(pad.pos.x - Math.sin(hd) * 36, (pad.deckTop || 16) + 58, pad.pos.z - Math.cos(hd) * 36);
            camera.fov = 52;
            camera.updateProjectionMatrix();
          }
          player.speed = 198; throttle = 1;
          updatePlaneTransform();
          try { plane.userData.burn?.(1, 1); } catch { /* ignore */ }
          try {
            const skyP = (pad?.pos || camera.position).clone();
            skyP.y += 80;
            stormFx.spawnBolt(skyP, true);
            stormFx.spawnBolt(skyP.clone().add(V(-120, 40, -80)), true);
            stormFx.spawnBolt(skyP.clone().add(V(180, 70, -30)), true);
          } catch { /* ignore */ }
          try { stormFx.update(0.08, camera.position, elapsed, true); } catch { /* ignore */ }
          return { carrier: !!pad, lights: stormFx.lightCount(), bolts: stormFx.liveBolts() };
        })();
        return pose;
      },
      b201Desert: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("jet"); } catch { /* ignore */ }
        setView("chase");
        const w = terrain?.center || center;
        player.pos.set(w.x + 40, 0, w.z + 460);
        player.pos.y = Math.max(groundAt(player.pos.x, player.pos.z) + 132, 140);
        player.yaw = 0.08; player.pitch = -0.30; player.bank = 0.06;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.06, "YXZ"));
        player.speed = 168; throttle = 0.7;
        gearWant = 0; gearAnim = 0; plane.userData.setGear?.(0);
        hideMuzzleFlash();
        updatePlaneTransform();
        const ox = w.x + 80, oz = w.z - 40;
        camera.position.set(ox - 40, 156, oz + 540);
        camera.up.set(0, 1, 0);
        camera.fov = 52;
        camera.lookAt(ox, 14, oz);
        camera.updateProjectionMatrix();
        return { oasis: true, y: Math.round(player.pos.y) };
      },
      b201Shield: () => {
        if (!player) return null;
        ops = null; shieldT = 8; shieldFade = 1;
        setView("chase");
        player.yaw = 0.22; player.pitch = 0.08; player.bank = 0.18;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.18, "YXZ"));
        player.speed = 188; throttle = 0.72;
        inspectDist = 14;
        hideMuzzleFlash();
        updatePlaneTransform(); snapCamera();
        tickShieldFx(0.016);
        const f = fwdFrom(player.yaw, player.pitch, V()), r = V().set(-f.z, 0, f.x);
        camera.position.copy(player.pos).addScaledVector(f, -22).addScaledVector(r, 16);
        camera.position.y += 6.2;
        camera.lookAt(player.pos.x + f.x * 4, player.pos.y + 0.6, player.pos.z + f.z * 4);
        camera.fov = 48; camera.updateProjectionMatrix();
        return { shield: shieldT, fade: shieldFade };
      },
      b93Moab: () => {
        if (!player) return null;
        ops = null;
        setView("chase");
        const w = terrain?.center || center;
        const p = new THREE.Vector3(w.x - 180, 0, w.z + 160);
        p.y = Math.max(2, groundAt(p.x, p.z));
        try { moabFx.clear?.(); } catch { /* ignore */ }
        try { moabFx.detonate(p, p.y); } catch { /* ignore */ }
        blast(p, 520, 140);
        try { moabFx.update(1.55); } catch { /* ignore */ }
        camCut = null;
        camera.position.set(p.x + 170, p.y + 62, p.z + 280);
        camera.up.set(0, 1, 0);
        camera.fov = 52;
        camera.lookAt(p.x, p.y + 58, p.z);
        camera.updateProjectionMatrix();
        lastMoab = p.clone();
        return { live: moabFx.live(), at: p.toArray() };
      },
      b93MoabCam: () => {
        const p = lastMoab;
        if (!p) return null;
        camera.position.set(p.x + 170, p.y + 62, p.z + 280);
        camera.up.set(0, 1, 0);
        camera.fov = 52;
        camera.lookAt(p.x, p.y + 58, p.z);
        camera.updateProjectionMatrix();
        return { live: moabFx.live(), at: p.toArray() };
      },
      b93Msl: () => {
        if (!player) return null;
        ops = null;
        let t = targets.find((q) => q.alive && (q.kind === "tank" || q.kind === "jet" || q.kind === "ship" || q.kind === "sam" || q.kind === "base"));
        if (!t) { spawnJetAhead(player.pos, false); t = targets.find((q) => q.alive); }
        if (t) {
          const f = fwdFrom(player.yaw, player.pitch, V());
          t.pos.copy(player.pos).addScaledVector(f, 380);
          t.pos.y = t.kind === "jet" ? player.pos.y + 8 : groundAt(t.pos.x, t.pos.z);
          tapTarget = t; tapT = 24; lockTarget = t; lockCand = t; lockTime = 1.6;
          WC.state = "pre"; WC.tgt = t; WC.label = "MSL CAM";
        }
        return { kind: t?.kind || null, wc: WC.state };
      },
      b99Vapor: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("jet"); } catch { /* ignore */ }
        gearWant = 0; gearAnim = 0; plane.userData.setGear?.(0);
        setView("chase");
        const hold = player.pos.clone();
        player.pos.y = Math.max(player.pos.y, groundAt(player.pos.x, player.pos.z) + 420);
        player.yaw = 0.18; player.pitch = 0.16; player.bank = 0.98;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.98, "YXZ"));
        player.speed = 228; throttle = 0.94; dbgG = 1.18;
        for (const r of rockets) { if (r.active) { r.active = false; r.o.visible = false; if (r.rb) { rbStop(r.rb); rbStop(r.rf); r.rb = r.rf = null; } } }
        if (wtRb[0]) { rbStop(wtRb[0]); wtRb[0] = null; }
        if (wtRb[1]) { rbStop(wtRb[1]); wtRb[1] = null; }
        wtOn = false;
        inspectDist = 16;
        updatePlaneTransform(); snapCamera();
        try { plane.userData.burn?.(1, 1); } catch { /* ignore */ }
        const u = plane.userData;
        if (u?.navL && u?.navR) {
          if (!wtRb[0]) wtRb[0] = rbStart(TIP_RB);
          if (!wtRb[1]) wtRb[1] = rbStart(TIP_RB);
          for (let i = 0; i < 42; i++) {
            player.yaw += 0.038;
            player.bank = 0.94 + Math.sin(i * 0.16) * 0.05;
            player.q.setFromEuler(_eu.set(player.pitch, player.yaw, player.bank, "YXZ"));
            const fw = fwdFrom(player.yaw, player.pitch, V());
            player.pos.addScaledVector(fw, 8.2);
            updatePlaneTransform();
            u.navL.getWorldPosition(tA); rbEmit(wtRb[0], tA, 1);
            u.navR.getWorldPosition(tA); rbEmit(wtRb[1], tA, 1);
          }
          wtOn = true;
          try { rbUpdate(0.16); } catch { /* ignore */ }
          try {
            for (let k = 0; k < 18; k++) {
              jetFx.update(0.04, {
                plane, player, gload: 1.22, throttle, boost: 1, humidity: 1, speedMax: 320,
                crashing: false, craft, elapsed: elapsed + k * 0.04, bank: player.bank, pitch: player.pitch, pull: 0.85,
              });
            }
          } catch { /* ignore */ }
        }
        let t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli);
        if (!t) { spawnJetAhead(player.pos, false); t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli); }
        if (t) {
          const f = fwdFrom(player.yaw, player.pitch, V());
          t.pos.copy(player.pos).addScaledVector(f, 420);
          t.pos.y += 12;
          t.obj.position.copy(t.pos);
          t.obj.userData.burn?.(1.15, 1);
          tapTarget = t; tapT = 24; lockTarget = t; lockCand = t; lockTime = 1.6;
        }
        try { fireRocket(); } catch { /* ignore */ }
        const live = rockets.find((r) => r.active);
        if (live) {
          const f = fwdFrom(player.yaw, player.pitch, V()), rt = V().set(-f.z, 0, f.x);
          live.p.copy(player.pos).addScaledVector(f, 18).addScaledVector(rt, 10);
          live.p.y -= 1.5;
          for (let i = 0; i < 28; i++) {
            live.p.addScaledVector(f, 9.5);
            live.p.addScaledVector(rt, 0.55);
            live.p.y += Math.sin(i * 0.42) * 0.35;
            live.o.position.copy(live.p);
            live.o.lookAt(tA.copy(live.p).add(f));
            live.o.rotateY(Math.PI);
            if (!live.rb) { live.rb = rbStart(SMOKE_RB); live.rf = rbStart(FLAME_RB); }
            rbEmit(live.rb, live.p); if (live.rf) rbEmit(live.rf, live.p);
            if (live.motor) { live.motor.visible = true; live.motor.scale.setScalar(9.4); }
            puff(live.p, tB.set(Math.cos(i) * 1.6, 0.5, Math.sin(i) * 1.6), 0.8, 5.2, 3.6, 0xe8e8ec);
          }
          try { rbUpdate(0.14); } catch { /* ignore */ }
        }
        const fCam = fwdFrom(player.yaw, player.pitch, V()), rCam = V().set(-fCam.z, 0, fCam.x);
        camera.position.copy(player.pos).addScaledVector(fCam, -26).addScaledVector(rCam, 18);
        camera.position.y += 5.5;
        camera.lookAt(player.pos.x + fCam.x * 10, player.pos.y + 0.4, player.pos.z + fCam.z * 10);
        camera.fov = 50;
        camera.updateProjectionMatrix();
        void hold;
        return { vapor: true, rockets: rockets.filter((r) => r.active).length, bank: player.bank };
      },
      b99Dogfight: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("jet"); } catch { /* ignore */ }
        setView("chase");
        player.yaw = 0.08; player.pitch = 0.02; player.bank = 0.22;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.22, "YXZ"));
        player.speed = 210; throttle = 0.9;
        inspectDist = 15;
        updatePlaneTransform(); snapCamera();
        try { plane.userData.burn?.(1, 1); } catch { /* ignore */ }
        let t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli);
        if (!t) { spawnJetAhead(player.pos, false); t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli); }
        if (t) {
          const f = fwdFrom(player.yaw, player.pitch, V()), r = V().set(-f.z, 0, f.x);
          t.pos.copy(player.pos).addScaledVector(f, 92).addScaledVector(r, 18);
          t.pos.y += 8;
          t.yaw = player.yaw + 0.18; t.pitch = -0.02; t.bank = -0.28;
          t.obj.position.copy(t.pos);
          t.obj.rotation.set(t.pitch, t.yaw, -t.bank, "YXZ");
          t.obj.userData.burn?.(1.35, 1);
          tapTarget = t; tapT = 24; lockTarget = t; lockCand = t; lockTime = 1.6;
        }
        gunCool = 0;
        for (let i = 0; i < 10; i++) { gunCool = 0; try { fireGun(0.05); } catch { /* ignore */ } }
        muzzle.visible = true; muzzleL.visible = true; muzzleR.visible = true;
        muzzleL.scale.setScalar(1.05); muzzleR.scale.setScalar(1.05);
        if (t) {
          for (let i = 0; i < 6; i++) {
            const o = t.pos.clone().add(V((i - 2.5) * 1.4, -0.4, -8 - i * 7));
            enemyShot(o, 0.01);
          }
        }
        try { updateEffects(0.016); } catch { /* ignore */ }
        camera.position.set(player.pos.x - 11, player.pos.y + 5.4, player.pos.z + 18);
        camera.lookAt((t?.pos.x || player.pos.x + 20), (t?.pos.y || player.pos.y) + 1.2, (t?.pos.z || player.pos.z - 40));
        camera.fov = 46;
        camera.updateProjectionMatrix();
        return { dogfight: true, bullets: bullets.length, enemy: !!t };
      },
      b99Clouds: () => {
        if (!player) return null;
        ops = null;
        setView("chase");
        const w = waterSpot(center.x, center.z, Math.min(1800, half * 0.35)) || { x: player.pos.x, z: player.pos.z };
        player.pos.set(w.x, Math.max(150, groundAt(w.x, w.z) + 170), w.z);
        player.yaw = 0.18; player.pitch = 0.06;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.04, "YXZ"));
        player.speed = 176; throttle = 0.78;
        inspectDist = 18;
        updatePlaneTransform(); snapCamera();
        camera.position.set(player.pos.x - 10, player.pos.y + 8, player.pos.z + 28);
        camera.lookAt(player.pos.x + 30, player.pos.y + 78, player.pos.z - 220);
        camera.fov = 58;
        camera.updateProjectionMatrix();
        try { worldFx.followOcean?.(player.pos, camera.position); } catch { /* ignore */ }
        return { clouds: true };
      },
      b99City: () => {
        if (!player) return null;
        ops = null;
        const w = terrain?.center || center;
        player.pos.set(w.x - 40, 0, w.z + 460); player.yaw = 0.08;
        player.pos.y = Math.max(groundAt(player.pos.x, player.pos.z) + 190, 210);
        player.pitch = -0.16; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
        player.speed = 175; updatePlaneTransform(); snapCamera();
        camera.position.set(player.pos.x - 6, player.pos.y + 28, player.pos.z + 48);
        camera.lookAt(w.x, 22, w.z - 20);
        camera.fov = 56;
        camera.updateProjectionMatrix();
        try { applyTerrainSky("night", false, { id: "city" }); } catch { /* ignore */ }
        if (scene.fog) scene.fog.color.setHex(0x12183a);
        renderer.toneMappingExposure = 0.62;
        try { worldFx.setHorizon?.(new THREE.Color(0x12183a)); worldFx.setFog?.(new THREE.Color(0x0c1230)); worldFx.setSkyTex?.(null); worldFx.setCityNight?.(); } catch { /* ignore */ }
        if (terrain?.materials) {
          for (const m of terrain.materials) {
            if (m?.color) m.color.setHex(0x0a0c10);
            if (m?.emissive) { m.emissive.setHex(0x040506); m.emissiveIntensity = 0.03; }
            m.needsUpdate = true;
          }
        }
        return { cityNight: true };
      },
      b97Afterburner: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("jet"); } catch { /* ignore */ }
        setView("chase");
        player.yaw = 0.12; player.pitch = 0.04; player.bank = 0.06;
        player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.06, "YXZ"));
        player.speed = 248; throttle = 1;
        inspectDist = 14;
        updatePlaneTransform(); snapCamera();
        try { plane.userData.burn?.(1, 1); } catch { /* ignore */ }
        camera.position.set(player.pos.x - 2.4, player.pos.y + 3.6, player.pos.z + 18.5);
        camera.lookAt(player.pos.x, player.pos.y + 0.4, player.pos.z - 6);
        camera.fov = 42;
        camera.updateProjectionMatrix();
        let t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli);
        if (!t) { spawnJetAhead(player.pos, false); t = targets.find((q) => q.alive && q.kind === "jet" && !q.heli); }
        if (t) {
          const f = fwdFrom(player.yaw, player.pitch, V());
          t.pos.copy(player.pos).addScaledVector(f, 640);
          t.pos.y += 16;
          tapTarget = t; tapT = 24; lockTarget = t; lockCand = t; lockTime = 1.6;
          WC.state = "pre"; WC.tgt = t; WC.label = "MSL CAM";
        }
        WC.lastDraw = 0;
        try { renderWeaponCam(); } catch { /* ignore */ }
        return { afterburner: true, lock: !!(lockTarget && lockTarget.alive), throttle };
      },
      b97Carrier: () => {
        const snap = (() => { try { return null; } catch { return null; } })();
        void snap;
        if (!player) return null;
        ops = null;
        if (L) {
          L.time = "night"; L.weather = "storm";
          if (L.run) { L.run.time = "night"; L.run.weather = "storm"; }
          try { sky.apply("night", "storm", { center, half, seed: (L.seed % 100000) + 1, terrain: terrain?.materials || [] }); } catch { /* ignore */ }
          try { applyTerrainSky("storm", true, L.biome80); } catch { /* ignore */ }
          try { worldFx.setMood?.(true); } catch { /* ignore */ }
        }
        if (pad?.obj) {
          try { stormFx.attach(pad.obj); } catch { /* ignore */ }
          const hd = pad.heading || 0;
          player.pos.set(pad.pos.x + Math.sin(hd) * 240, (pad.deckTop || 16) + 128, pad.pos.z + Math.cos(hd) * 240);
          player.yaw = hd + Math.PI; player.pitch = -0.08;
          player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.02, "YXZ"));
          camera.position.set(pad.pos.x + Math.sin(hd) * 168, (pad.deckTop || 16) + 86, pad.pos.z + Math.cos(hd) * 168);
          camera.lookAt(pad.pos.x - Math.sin(hd) * 36, (pad.deckTop || 16) + 58, pad.pos.z - Math.cos(hd) * 36);
          camera.fov = 52;
          camera.updateProjectionMatrix();
        }
        player.speed = 168; throttle = 0.86;
        updatePlaneTransform();
        try {
          const skyP = (pad?.pos || camera.position).clone();
          skyP.y += 80;
          stormFx.spawnBolt(skyP, true);
          stormFx.spawnBolt(skyP.clone().add(V(-120, 40, -80)), true);
          stormFx.spawnBolt(skyP.clone().add(V(180, 70, -30)), true);
        } catch { /* ignore */ }
        try { stormFx.update(0.08, camera.position, elapsed, true); } catch { /* ignore */ }
        return { carrier: !!pad, lights: stormFx.lightCount(), bolts: stormFx.liveBolts() };
      },
      b97Roadster: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("roadster"); } catch { /* ignore */ }
        setView("chase");
        player.pitch = -0.02; player.q.setFromEuler(_eu.set(player.pitch, player.yaw + 0.95, 0.04, "YXZ"));
        player.speed = 210; throttle = 0.96;
        inspectDist = 7.6;
        updatePlaneTransform(); snapCamera();
        const rf = fwdFrom(player.yaw, 0, V());
        camera.position.set(player.pos.x - rf.x * 8.8 + 5.4, player.pos.y + 1.55, player.pos.z - rf.z * 8.8);
        camera.lookAt(player.pos.x + rf.x * 0.6, player.pos.y + 0.05, player.pos.z + rf.z * 0.6);
        camera.fov = 32;
        camera.updateProjectionMatrix();
        try { plane.userData.burn?.(1, 1); } catch { /* ignore */ }
        return { craft, view: viewMode };
      },
      b97City: () => {
        if (!player) return null;
        ops = null;
        const w = terrain?.center || center;
        player.pos.set(w.x - 40, 0, w.z + 460); player.yaw = 0.08;
        player.pos.y = Math.max(groundAt(player.pos.x, player.pos.z) + 190, 210);
        player.pitch = -0.12; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
        player.speed = 175; updatePlaneTransform(); snapCamera();
        camera.position.set(player.pos.x - 8, player.pos.y + 18, player.pos.z + 36);
        camera.lookAt(w.x, 70, w.z - 40);
        camera.fov = 52;
        camera.updateProjectionMatrix();
        try { applyTerrainSky("night", false, { id: "city" }); } catch { /* ignore */ }
        if (scene.fog) scene.fog.color.setHex(0x12183a);
        renderer.toneMappingExposure = 0.62;
        try { worldFx.setHorizon?.(new THREE.Color(0x12183a)); worldFx.setFog?.(new THREE.Color(0x0c1230)); worldFx.setSkyTex?.(null); worldFx.setCityNight?.(); } catch { /* ignore */ }
        if (terrain?.materials) {
          for (const m of terrain.materials) {
            if (m?.color) m.color.setHex(0x0a0c10);
            if (m?.emissive) { m.emissive.setHex(0x040506); m.emissiveIntensity = 0.03; }
            m.needsUpdate = true;
          }
        }
        return { cityNight: true };
      },
      b93Roadster: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("roadster"); } catch { /* ignore */ }
        setView("chase");
        player.pitch = -0.04; player.q.setFromEuler(_eu.set(player.pitch, player.yaw + 0.7, 0.08, "YXZ"));
        player.speed = 210; throttle = 0.96;
        inspectDist = 8.4;
        updatePlaneTransform(); snapCamera();
        const rf = fwdFrom(player.yaw, 0, V());
        camera.position.set(player.pos.x - rf.x * 10.6 + 6.2, player.pos.y + 1.8, player.pos.z - rf.z * 10.6);
        camera.lookAt(player.pos.x + rf.x * 1.1, player.pos.y + 0.1, player.pos.z + rf.z * 1.1);
        camera.fov = 34;
        camera.updateProjectionMatrix();
        try { plane.userData.burn?.(1, 1); } catch { /* ignore */ }
        return { craft, view: viewMode };
      },
      b93Eject: () => {
        if (!player) return null;
        ops = null;
        if (!crashing) startEject();
        if (crashing) {
          crashing.t = 0;
          try { ejBuild(); } catch { /* ignore */ }
          for (let i = 0; i < 66; i++) {
            crashing.t += 0.04;
            try { ejUpdate(crashing, 0.04); } catch { /* ignore */ }
          }
          if (crashing.ej) { crashing.ej.st = 2; crashing.ej.chuteK = 1; crashing.ej.chuteAt = 1.2; }
          try { ejUpdate(crashing, 0.016); } catch { /* ignore */ }
          if (ejRig) {
            ejRig.root.visible = true;
            ejRig.chute.visible = true;
            setChuteStage(ejRig.chute, 1);
            const ep = crashing.ej?.pos || player.pos;
            camera.position.set(ep.x + 7.5, ep.y + 1.6, ep.z + 11);
            camera.up.set(0, 1, 0);
            camera.fov = 40;
            camera.lookAt(ep.x, ep.y + 5.5, ep.z);
            camera.updateProjectionMatrix();
          }
        }
        return { eject: !!crashing, chute: !!(ejRig && ejRig.chute?.visible) };
      },
      b92Cockpit: () => {
        if (!player) return null;
        ops = null;
        try { setCraft("jet"); } catch { /* ignore */ }
        setView("cockpit");
        player.pitch = -0.04; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0.04, "YXZ"));
        player.speed = 196; throttle = 0.78;
        updatePlaneTransform(); snapCamera();
        return { craft, view: viewMode, canopy: true };
      },
      b91Wave: () => {
        if (!player) return null;
        ops = null;
        waveKills = Math.max(waveKills, 6, wavePlan(waveN).quota);
        waveMaxCombo = Math.max(waveMaxCombo, 4);
        combo = Math.max(combo, 4);
        score = Math.max(score, 4200);
        try { showComboHud(combo); } catch { /* ignore */ }
        if (waveHold) {
          const plan = wavePlan(waveN);
          const rank = rankForWave({ kills: waveKills, maxCombo: waveMaxCombo, damage: 0 });
          showWaveBanner({ wave: waveN, rank, kills: waveKills, maxCombo: waveMaxCombo, score, bonus: plan.bonus, landed: false }, () => nextWave());
        }
        const s = waveHold ? { rank: rankForWave({ kills: waveKills, maxCombo: waveMaxCombo, damage: 0 }), bonus: wavePlan(waveN).bonus, wave: waveN } : offerWaveClear(false);
        return { ...(s || {}), hold: waveHold, best: (() => { try { return localStorage.getItem("jet-best"); } catch { return null; } })(), waveBest: (() => { try { return localStorage.getItem("jet-best-wave"); } catch { return null; } })() };
      },
      b90City: () => {
        if (!player) return null;
        ops = null;
        try { /* reuse city pose */ } catch { /* ignore */ }
        const w = terrain?.center || center;
        player.pos.set(w.x - 40, 0, w.z + 460); player.yaw = 0.08;
        player.pos.y = Math.max(groundAt(player.pos.x, player.pos.z) + 190, 210);
        player.pitch = -0.22; player.q.setFromEuler(_eu.set(player.pitch, player.yaw, 0, "YXZ"));
        player.speed = 175; updatePlaneTransform(); snapCamera();
        if (L?.time === "night" || L?.run?.time === "night") {
          try { applyTerrainSky("night", false, { id: "city" }); } catch { /* ignore */ }
          if (scene.fog) scene.fog.color.setHex(0x12183a);
          renderer.toneMappingExposure = 0.62;
          try { worldFx.setHorizon?.(new THREE.Color(0x12183a)); worldFx.setFog?.(new THREE.Color(0x0c1230)); worldFx.setSkyTex?.(null); worldFx.setCityNight?.(); } catch { /* ignore */ }
        }
        let n = 0;
        const f = fwdFrom(player.yaw, 0, V()), r = V().set(-f.z, 0, f.x);
        for (const t of targets) {
          if (!t.alive || !["tank", "sam", "flak", "base"].includes(t.kind)) continue;
          t.pos.x = player.pos.x + f.x * (220 + n * 48) + r.x * ((n % 3) - 1) * 55;
          t.pos.z = player.pos.z + f.z * (220 + n * 48) + r.z * ((n % 3) - 1) * 55;
          t.pos.y = groundAt(t.pos.x, t.pos.z);
          try { seatTarget(t, groundAt); } catch { /* ignore */ }
          n++; if (n >= 6) break;
        }
        let js = targets.filter((t) => t.alive && t.kind === "jet" && !t.heli);
        if (!js[0]) spawnJetAhead(player.pos, false);
        js = targets.filter((t) => t.alive && t.kind === "jet" && !t.heli);
        if (js[0]) { js[0].pos.copy(player.pos).addScaledVector(f, 280).addScaledVector(r, 40); js[0].pos.y += 20; js[0].obj.position.copy(js[0].pos); }
        return { mission: L?.missionName, obj: L?.missionObj, placed: n };
      },
      combat: () => ({ score, lock: !!(lockTarget && lockTarget.alive), lockCand: !!(lockCand && lockCand.alive), lockTime, lockNeed: LOCK_NEED, lockKind: lockTarget?.kind || lockCand?.kind || null, lockId: lockTarget ? targets.indexOf(lockTarget) : (lockCand ? targets.indexOf(lockCand) : -1), pitch: player?.pitch, bank: player?.bank, yaw: player?.yaw, speed: player?.speed, scale: plane ? +plane.scale.x.toFixed(3) : 0, rockets: player?.rockets, bombs: player?.bombs, flares: player?.flares, flareLive: flares.length, bullets: bullets.filter((b) => b.life > 0 && !b.enemy).length, incoming: missiles.filter((m) => m.active).length, decoyed: missiles.filter((m) => m.active && m.decoy).length, live: targets.filter((t) => t.alive).length, rocketsLive: rockets.filter((r) => r.active).length, bombsLive: bombs.filter((b) => b.active).length, bombY: bombs.find((b) => b.active)?.p.y ?? null, bombP: bombs.find((b) => b.active)?.p.toArray() ?? null, bombGlow: !!bombs.find((b) => b.active)?.glow?.visible, bombScale: bombs.find((b) => b.active)?.o.scale.x ?? null, planeY: player?.pos.y ?? null, planeP: player?.pos.toArray() ?? null, moabLive: bombs.some((b) => b.active && b.moab), camCut: camCut ? camCut.kind : null, moabFx: (() => { try { return moabFx.live(); } catch { return 0; } })(), msl: rockets.filter((r) => r.active).slice(0, 4).map((r) => ({ tgt: !!(r.target && r.target.alive), kind: r.target?.kind || null, d: r.target ? Math.round(r.p.distanceTo(r.target.pos)) : -1, seek: !!r.seekerGood, life: +r.life.toFixed(1) })) }),
      inspectCam: (d = 9.5) => { inspectDist = d; snapCamera(); return inspectDist; },
      inspectOff: () => { inspectDist = 0; snapCamera(); return 0; },
      liveTargets: () => targets, hitTarget: (t,n,by="gun") => damageTarget(t,n,by), hurtPlayer: (n) => damagePlayer(n, "Test impact", true), facility: () => ({ carrier:!!ops?.carrier, mode:ops?.mode, runway:strip?.pos.toArray(), pad:pad?.pos.toArray() }), skipOps: () => { ops = null; camCut = null; gearAnim = gearWant = 0; plane.userData.setGear?.(0); player.speed = 180; player.q.copy(levelQuat(_q)); syncAngles(); player.pos.y = groundAt(player.pos.x, player.pos.z) + 420; updatePlaneTransform(); opsHud(); snapCamera(); }, holdFly: () => { if (!player) return null; ops = null; camCut = null; gearAnim = gearWant = 0; plane.userData.setGear?.(0); player.q.copy(levelQuat(_q)); syncAngles(); player.speed = 180; player.pos.y = Math.max(player.pos.y, groundAt(player.pos.x, player.pos.z) + 420); updatePlaneTransform(); snapCamera(); return Math.round(player.pos.y - groundAt(player.pos.x, player.pos.z)); }, gear: () => ({ k: plane?.userData?.gearK?.() ?? gearAnim, want: gearWant, anim: +gearAnim.toFixed(3), agl: player ? +(player.pos.y - groundAt(player.pos.x, player.pos.z)).toFixed(1) : 0, ops: ops?.mode || null }), eject: () => startEject(), lives: () => lives, crashT: () => (crashing ? +crashing.t.toFixed(2) : null), setLives: (n) => { lives = n; }, flares: () => flares.map((f) => ({ p: f.p.toArray().map(Math.round), life: +f.life.toFixed(2), sc: f.spr.scale.x, op: f.spr.material.opacity, vis: f.spr.visible })), cam: () => camera.position.toArray().map(Math.round), spawnJet: () => spawnJetAhead(player.pos, false), rk, setLevelN: (n) => { if (L) L.n = n; }, lockClear: () => { lockTarget = null; lockCand = null; lockTime = 0; }, sky, wsp: () => { const c = waterSpot(center.x, center.z, half * 0.6); return [half, center.x, center.z, terrain.isWater(center.x, center.z), c && [c.x, c.z]]; }, tg: () => targets.map((t) => ({ kind: t.kind, sea: t.sea, alive: t.alive })), selTgt: () => selTgt && selTgt.kind, wcState: () => WC.state, fire: () => fireRocket(), dropBomb: () => dropBomb(), dropMoab: () => dropMoab(), cycleTgt: (d = 1) => cycleTgt(d), moabLiveFx: () => { try { return moabFx.live?.() || 0; } catch { return 0; } }, flareN: () => flares.length, spawnMissile: () => { const m = missiles.find((x) => !x.active); if (!m) return false; m.active = true; m.life = 12; m.decoy = null; m.p.copy(player.pos).addScaledVector(fwdFrom(player.yaw, 0, V()), -900); m.p.y += 30; m.v.copy(player.vel).setLength(260); m.o.visible = true; return true; }, missilesLive: () => missiles.filter((x) => x.active).length, setG: (v) => { dbgG = v; }, setCam: (f) => { dbgCam = f; }, rockets: () => rockets.filter((r) => r.active).map((r) => ({ p: r.p.clone(), v: r.v.clone() })), tips: () => { const u = plane.userData; return [u.navL, u.navR].map((n) => n.getWorldPosition(new THREE.Vector3())); }, plane: () => plane, fl: () => ({ t: elapsed, pitch: player.pitch, bank: player.bank, speed: player.speed, y: player.pos.y, agl: player.pos.y - groundAt(player.pos.x, player.pos.z), hp: player.hp, yaw: player.yaw, crashing }), jets: () => targets.filter((t) => t.kind === "jet" && t.alive).map((t) => { const f = fwdFrom(player.yaw, 0, V()); const d = tA.subVectors(t.pos, player.pos); return { mode: t.mode, dist: Math.round(d.length()), ahead: Math.round(d.dot(f)), side: Math.round(d.x * f.z - d.z * f.x), sp: Math.round(t.speed) }; }), warpAt: (t, d) => { player.pos.set(t.pos.x, t.pos.y + d * 0.12 + 20, t.pos.z + d); player.q.setFromEuler(new THREE.Euler(-0.1, 0, 0, "YXZ")); return true; }, inCloud: () => inCloud, agl: () => player.pos.y - groundAt(player.pos.x, player.pos.z), warpNear: (kinds) => { const c = targets.filter((t) => t.alive && kinds.includes(t.kind)).sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos))[0]; if (!c) return false; player.pos.set(c.pos.x, c.pos.y + 340, c.pos.z + 700); player.q.setFromEuler(new THREE.Euler(-0.3, 0, 0, "YXZ")); return true; }, hurtAlly: () => { const a = allies.find((x) => x.alive); if (a) friendlyHit(a, 1, 250); return !!a; }, killNear: (n) => targets.filter((t) => t.alive).sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos)).slice(0, n).forEach((t) => kill(t)), hardState: () => ({ idx: hardIdx, rockets: player.rockets, live: rockets.filter((r) => r.active).map((r) => r.hp), wc: WC.state, world: L.run ? runLabel(L.run) : "" }), finish: (r) => finish(r), targets, allies, bullets, damageAlly: (a, n) => damageAlly(a, n), get player() { return player; }, get pad() { return pad; }, fxCount: () => fxs.length, openLanding() { landingOpen = true; }, explodeAt: (p, s, b) => explode(p, s, b), get landing() { return !!landing; }, get progress() { return progress; } },
  };
}
