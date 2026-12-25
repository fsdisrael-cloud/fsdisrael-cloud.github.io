// Build 77: high-detail White Tesla Roadster Rocket.
// 2nd-gen coupe silhouette, wide rear haunches, swept panoramic glass,
// thin crimson tail-light blade, recessed SpaceX cold-gas nozzles.
import * as THREE from "three";

const PI = Math.PI;

function pbr(o) {
  return new THREE.MeshPhysicalMaterial({
    envMapIntensity: 1.7, clearcoat: 1, clearcoatRoughness: 0.028, ...o,
  });
}

function plume(color, op) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: op, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
  });
}

function loft(stations, segs = 28, n = 5.4) {
  const pos = [], idx = [];
  const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (const [z, hw, up, dn, yc] of stations) {
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * PI * 2, cx = Math.cos(a), sy = Math.sin(a);
      pos.push(hw * pw(cx, 2 / n), yc + (sy >= 0 ? up : dn) * pw(sy, 2 / n), z);
    }
  }
  for (let k = 0; k < stations.length - 1; k++) for (let i = 0; i < segs; i++) {
    const a = k * segs + i, b = k * segs + (i + 1) % segs, c = (k + 1) * segs + i, d = (k + 1) * segs + (i + 1) % segs;
    idx.push(a, b, c, b, d, c);
  }
  const cap = (k, flip) => {
    const ci = pos.length / 3; pos.push(0, stations[k][4], stations[k][0]);
    for (let i = 0; i < segs; i++) {
      const a = k * segs + i, b = k * segs + (i + 1) % segs;
      if (flip) idx.push(ci, a, b); else idx.push(ci, b, a);
    }
  };
  cap(0, false); cap(stations.length - 1, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function coupeBody() {
  // Low Tesla Roadster 2nd-gen: needle nose, long hood, cabin peak, wide rear deck.
  return loft([
    [-4.86, 0.06, 0.03, 0.02, 0.00],
    [-4.52, 0.62, 0.10, 0.07, 0.01],
    [-4.05, 1.08, 0.16, 0.10, 0.02],
    [-3.42, 1.38, 0.22, 0.12, 0.02],
    [-2.62, 1.52, 0.28, 0.14, 0.03],
    [-1.78, 1.58, 0.36, 0.15, 0.04],
    [-0.92, 1.62, 0.50, 0.16, 0.06],
    [-0.12, 1.64, 0.58, 0.16, 0.07],
    [0.72, 1.66, 0.54, 0.16, 0.07],
    [1.52, 1.70, 0.46, 0.16, 0.06],
    [2.28, 1.74, 0.38, 0.15, 0.04],
    [2.98, 1.62, 0.30, 0.14, 0.03],
    [3.52, 1.38, 0.22, 0.12, 0.02],
    [3.92, 1.08, 0.14, 0.09, 0.01],
    [4.18, 0.72, 0.08, 0.06, 0.00],
  ], 32, 4.6);
}

function canopyGlass() {
  return loft([
    [-1.72, 0.18, 0.04, 0.02, 0.34],
    [-1.28, 0.78, 0.22, 0.04, 0.40],
    [-0.62, 1.02, 0.34, 0.05, 0.46],
    [0.08, 1.06, 0.36, 0.05, 0.48],
    [0.78, 0.98, 0.30, 0.05, 0.44],
    [1.38, 0.72, 0.18, 0.04, 0.38],
    [1.78, 0.28, 0.06, 0.02, 0.32],
  ], 24, 3.4);
}

function makeHand(mirror, cloth, glove) {
  const g = new THREE.Group(); if (mirror) g.scale.x = -1;
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.035), glove); palm.position.set(0, 0, 0.05); g.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.05, 3, 6), glove);
    f.rotation.z = PI / 2; f.position.set(-0.055, 0.04 - i * 0.028, 0.04); g.add(f);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.04, 3, 6), glove);
  thumb.position.set(0.04, 0.05, 0.05); thumb.rotation.z = 0.6; g.add(thumb);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 4, 8), cloth);
  arm.rotation.x = PI / 2 - 0.4; arm.position.set(0.02, -0.12, 0.32); g.add(arm);
  return g;
}

function makeWheel(tireM, rimM, discM) {
  const w = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 22), tireM);
  tire.rotation.z = PI / 2; w.add(tire);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.25, 10), rimM);
  rim.rotation.z = PI / 2; w.add(rim);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), discM);
  disc.rotation.z = PI / 2; w.add(disc);
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.22, 0.04), rimM);
    spoke.rotation.z = PI / 2;
    spoke.rotation.x = (i / 5) * PI * 2;
    w.add(spoke);
  }
  return w;
}

export function createRoadster() {
  const root = new THREE.Group();
  const pearl = pbr({ color: 0xe6e9ee, metalness: 0.48, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04 });
  const dark = pbr({ color: 0x0c0e12, metalness: 0.55, roughness: 0.38, clearcoat: 0.2 });
  const glass = pbr({ color: 0x020406, metalness: 1, roughness: 0.03, transparent: true, opacity: 0.88, clearcoat: 1, clearcoatRoughness: 0.015 });
  const carbon = pbr({ color: 0x12151a, metalness: 0.48, roughness: 0.42, clearcoat: 0.15 });
  const chrome = pbr({ color: 0xd8dee6, metalness: 1, roughness: 0.12 });
  const rubber = pbr({ color: 0x101010, metalness: 0.04, roughness: 0.86, clearcoat: 0 });
  const discM = pbr({ color: 0x8a9098, metalness: 0.85, roughness: 0.28 });
  const led = new THREE.MeshBasicMaterial({ color: 0xff1522, toneMapped: false, fog: false });
  const ledGlow = new THREE.MeshBasicMaterial({ color: 0xff3a44, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const cyan = plume(0xeaf6ff, 0.78);
  const cyanCore = plume(0xffffff, 0.94);
  const whiteSuit = pbr({ color: 0xf2f4f6, metalness: 0.04, roughness: 0.62, clearcoat: 0.15 });
  const glove = pbr({ color: 0xe8eaee, metalness: 0.08, roughness: 0.38 });
  const seatM = pbr({ color: 0xf7f8fa, metalness: 0.05, roughness: 0.55 });
  const yokeM = pbr({ color: 0x1a1d22, metalness: 0.35, roughness: 0.4 });
  const lampW = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, toneMapped: false, fog: false });

  const body = new THREE.Mesh(coupeBody(), pearl);
  root.add(body);

  // sculpted fenders / rear haunches
  for (const s of [-1, 1]) {
    const front = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), pearl);
    front.scale.set(0.72, 0.42, 1.05); front.position.set(s * 1.42, 0.02, -2.42); root.add(front);
    const rear = new THREE.Mesh(new THREE.SphereGeometry(0.78, 16, 12), pearl);
    rear.scale.set(0.86, 0.50, 1.18); rear.position.set(s * 1.48, 0.06, 2.22); root.add(rear);
    const archF = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.035, 8, 16, PI), dark);
    archF.rotation.y = PI / 2; archF.position.set(s * 1.50, -0.10, -2.42); root.add(archF);
    const archR = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.038, 8, 16, PI), dark);
    archR.rotation.y = PI / 2; archR.position.set(s * 1.54, -0.08, 2.22); root.add(archR);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 3.4), dark);
    skirt.position.set(s * 1.58, -0.16, -0.05); root.add(skirt);
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), pearl);
    mirror.scale.set(1.4, 0.55, 0.8); mirror.position.set(s * 1.62, 0.40, -1.18); root.add(mirror);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.06), lampW);
    lamp.position.set(s * 0.62, 0.10, -4.52); root.add(lamp);
  }

  const canopy = new THREE.Group(); root.add(canopy);
  const glassMesh = new THREE.Mesh(canopyGlass(), glass);
  canopy.add(glassMesh);
  const header = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.03, 0.08), dark);
  header.position.set(0, 0.62, -1.55); canopy.add(header);

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.04, 0.48), carbon);
  splitter.position.set(0, -0.20, -4.42); root.add(splitter);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 0.62), carbon);
  diffuser.position.set(0, -0.14, 3.78); root.add(diffuser);
  for (let i = 0; i < 5; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.52), dark);
    fin.position.set(-0.72 + i * 0.36, -0.16, 3.78); root.add(fin);
  }

  const wheels = [];
  for (const [x, z] of [[-1.38, -2.42], [1.38, -2.42], [-1.42, 2.22], [1.42, 2.22]]) {
    const w = makeWheel(rubber, chrome, discM);
    w.position.set(x, -0.30, z); root.add(w); wheels.push(w);
  }

  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.07, 0.06), led);
  bar.position.set(0, 0.30, 4.10); root.add(bar);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.14, 0.05), ledGlow);
  glow.position.set(0, 0.30, 4.14); root.add(glow);
  const valance = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.22, 0.18), dark);
  valance.position.set(0, 0.08, 3.96); root.add(valance);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.02), dark);
  plate.position.set(0, 0.04, 4.02); root.add(plate);

  const spoiler = new THREE.Group(); spoiler.position.set(0, 0.38, 3.28); root.add(spoiler);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.03, 0.34), carbon);
  wing.position.z = 0.08; spoiler.add(wing);
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.18, 0.06), dark);
    st.position.set(s * 0.82, -0.08, 0); spoiler.add(st);
  }

  const rearNoz = [], vertNoz = [], plumes = [];
  for (let i = 0; i < 4; i++) {
    const x = -0.54 + i * 0.36;
    const recess = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.10, 14), dark);
    recess.rotation.x = PI / 2; recess.position.set(x, -0.04, 3.98); root.add(recess);
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.078, 0.16, 14), chrome);
    n.rotation.x = PI / 2; n.position.set(x, -0.04, 4.04); root.add(n); rearNoz.push(n);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.01, 6, 14), chrome);
    ring.position.set(x, -0.04, 4.12); root.add(ring);
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.055, 1.35, 12, 1, true), cyan.clone());
    p.rotation.x = -PI / 2; p.position.set(x, -0.04, 4.78); root.add(p); plumes.push(p);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.9, 8, 1, true), cyanCore.clone());
    c.rotation.x = -PI / 2; c.position.set(x, -0.04, 4.55); root.add(c); plumes.push(c);
  }
  for (const [x, z] of [[-0.72, -1.55], [0.72, -1.55], [-0.74, 1.48], [0.74, 1.48]]) {
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.08, 12), dark);
    n.position.set(x, -0.28, z); root.add(n); vertNoz.push(n);
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.35, 10, 1, true), cyan.clone());
    p.rotation.x = PI; p.position.set(x, -0.98, z); root.add(p); plumes.push(p);
  }

  for (const s of [-1, 1]) {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.62, 8), dark);
    gun.rotation.x = PI / 2; gun.position.set(s * 0.48, -0.02, -4.38); root.add(gun);
    const sideN = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 10), dark);
    sideN.rotation.z = PI / 2; sideN.position.set(s * 1.62, -0.02, 0.2); root.add(sideN);
    const sideP = new THREE.Mesh(new THREE.ConeGeometry(0.05, 1.1, 10, 1, true), cyan.clone());
    sideP.rotation.z = s * PI / 2; sideP.position.set(s * 2.15, -0.02, 0.2); root.add(sideP); plumes.push(sideP);
  }
  const bay = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.95), dark);
  bay.position.set(0, -0.26, 0.12); root.add(bay);

  const navL = new THREE.Object3D(); navL.position.set(-1.68, 0.06, 0.3);
  const navR = new THREE.Object3D(); navR.position.set(1.68, 0.06, 0.3);
  root.add(navL, navR);

  const flame = new THREE.Group(); const core = new THREE.Group();
  root.add(flame, core);
  const pilot = new THREE.Group(); root.add(pilot);
  const seatPilot = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.26, 4, 8), whiteSuit);
  seatPilot.position.set(0, 0.40, -0.28); pilot.add(seatPilot);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), whiteSuit);
  helm.position.set(0, 0.64, -0.34); pilot.add(helm);

  const cockpit = new THREE.Group(); cockpit.visible = false; root.add(cockpit);
  const cabin = new THREE.PointLight(0xfff4e8, 1.8, 4.5, 1.3); cabin.position.set(0, 0.95, 0.05); cockpit.add(cabin);
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 1.62), dark); tub.position.set(0, 0.18, -0.12); cockpit.add(tub);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.20, 0.16), dark); dash.position.set(0, 0.46, -1.00); cockpit.add(dash);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.20, 0.02), new THREE.MeshBasicMaterial({ color: 0x163044, fog: false }));
  screen.position.set(0, 0.56, -0.92); cockpit.add(screen);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.12, 0.52), seatM); seat.position.set(0, 0.28, 0.04); cockpit.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.52, 0.1), seatM); back.position.set(0, 0.54, 0.26); cockpit.add(back);

  const yoke = new THREE.Group(); yoke.position.set(0, 0.48, -0.58); yoke.scale.setScalar(1.35); cockpit.add(yoke);
  const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.05), yokeM); yoke.add(yokeBar);
  const yokeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), yokeM); yokeL.position.set(-0.2, -0.04, 0); yoke.add(yokeL);
  const yokeR = yokeL.clone(); yokeR.position.x = 0.2; yoke.add(yokeR);
  const yokeHub = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), yokeM); yoke.add(yokeHub);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.28, 8), yokeM);
  column.rotation.x = PI / 2; column.position.z = 0.12; yoke.add(column);

  const thr = new THREE.Group(); thr.position.set(-0.38, 0.4, -0.55); cockpit.add(thr);
  const tbar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), chrome); tbar.position.y = 0.08; thr.add(tbar);
  const tgrip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.1), dark); tgrip.position.y = 0.18; thr.add(tgrip);

  const rh = makeHand(false, whiteSuit, glove); rh.position.set(0.16, 0.02, 0.02); rh.scale.setScalar(1.15); yoke.add(rh);
  const lh = makeHand(true, whiteSuit, glove); lh.position.set(-0.16, 0.02, 0.02); lh.scale.setScalar(1.15); yoke.add(lh);

  const gas = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.18), chrome); gas.position.set(0.1, 0.2, -0.95); cockpit.add(gas);
  const brakeP = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.16), chrome); brakeP.position.set(-0.1, 0.2, -0.95); cockpit.add(brakeP);
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.13, 0.28, -0.08); cockpit.add(hip);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.32, 4, 10), whiteSuit);
    thigh.rotation.x = PI / 2 - 0.18; thigh.position.set(0, 0, -0.20); hip.add(thigh);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), whiteSuit); knee.position.set(0, -0.02, -0.40); hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.30, 4, 10), whiteSuit);
    shin.rotation.x = PI / 2 + 0.22; shin.position.set(0, -0.05, -0.58); hip.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.24), glove); boot.position.set(0, -0.04, -0.78); hip.add(boot);
    legs.push({ hip, s, knee });
  }

  const bodyMeshes = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (let q = o; q; q = q.parent) if (q === canopy || q === pilot || q === cockpit) return;
    bodyMeshes.push(o);
  });

  let spoilerK = 0;
  root.userData = {
    craft: "roadster",
    flame, core, navL, navR, canopy, pilot, cockpit, radius: 5.6,
    eye: new THREE.Vector3(0, 0.76, 0.06),
    hardMissiles: [],
    bodyMeshes,
    setGear() {},
    gearK: () => 0,
    gearLen: 0.4,
    hands: {
      update(dt, st, thrK, fire, eject) {
        yoke.rotation.z = -st.roll * 0.45;
        yoke.rotation.x = st.pitch * 0.28;
        thr.rotation.x = (0.45 - thrK) * 0.7;
        gas.rotation.x = 0.15 + thrK * 0.55;
        gas.position.y = 0.2 - thrK * 0.035;
        const br = fire ? 0.15 : Math.max(0, 0.22 - thrK);
        brakeP.rotation.x = 0.1 + br * 0.7;
        brakeP.position.y = 0.2 - br * 0.03;
        for (const lg of legs) {
          lg.hip.rotation.x = -thrK * 0.18 + (lg.s > 0 ? thrK * 0.22 : br * 0.22);
        }
        if (eject > 0.001) yoke.position.y = 0.52 + eject * 0.2;
      },
    },
    burn(fl, boost) {
      const k = Math.min(1.55, 0.42 + fl * 0.75 + boost * 0.9);
      spoilerK += ((boost || fl > 0.85 ? 1 : 0.18) - spoilerK) * 0.12;
      spoiler.rotation.x = -0.08 - spoilerK * 0.38;
      spoiler.position.y = 0.38 + spoilerK * 0.12;
      bar.material.color.setRGB(1, 0.08 + boost * 0.1, 0.12);
      for (const p of plumes) {
        p.scale.set(0.75 + k * 0.45, k * 1.25, 0.75 + k * 0.45);
        p.material.opacity = 0.34 + k * 0.48;
        p.visible = true;
      }
      for (const w of wheels) w.rotation.x -= 0.18 + fl * 0.22;
    },
    ctl(c) {
      spoiler.rotation.x = -0.08 - (c.burn || 0) * 0.4 - (c.brake || 0) * 0.15;
    },
  };
  return root;
}

export function setRoadsterCockpit(plane, on) {
  const u = plane.userData;
  if (u.canopy) u.canopy.visible = !on;
  if (u.pilot) u.pilot.visible = !on;
  if (u.cockpit) u.cockpit.visible = on;
  if (u.flame) u.flame.visible = !on;
  if (u.core) u.core.visible = !on;
  for (const m of u.bodyMeshes || []) m.visible = !on;
}
