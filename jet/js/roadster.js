// Build 75: playable White Tesla Roadster Rocket.
// Angular pearl-white wedge, scissor-ready canopy, red lightbar, active spoiler,
// 4 rear + 4 vertical cold-gas thrusters, center-seat yoke cockpit.
import * as THREE from "three";

const PI = Math.PI;

function pbr(o) {
  return new THREE.MeshPhysicalMaterial({
    envMapIntensity: 1.35, clearcoat: 0.85, clearcoatRoughness: 0.08, ...o,
  });
}

function plume(color, op) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: op, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
  });
}

function loftWedge() {
  // stations: z, halfWidth, roof, belly, yCenter  — low angular Tesla wedge
  const st = [
    [-4.55, 0.08, 0.04, 0.03, 0.02],
    [-4.15, 0.72, 0.18, 0.10, 0.04],
    [-3.35, 1.18, 0.28, 0.16, 0.05],
    [-2.35, 1.38, 0.34, 0.20, 0.04],
    [-1.15, 1.48, 0.52, 0.22, 0.08],
    [0.15, 1.52, 0.62, 0.24, 0.10],
    [1.35, 1.50, 0.58, 0.24, 0.08],
    [2.45, 1.42, 0.42, 0.22, 0.04],
    [3.35, 1.22, 0.28, 0.18, 0.02],
    [3.85, 0.92, 0.16, 0.12, 0.00],
  ];
  const seg = 18, n = 5.4;
  const pos = [], idx = [];
  const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (const [z, hw, up, dn, yc] of st) {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * PI * 2, cx = Math.cos(a), sy = Math.sin(a);
      pos.push(hw * pw(cx, 2 / n), yc + (sy >= 0 ? up : dn) * pw(sy, 2 / n), z);
    }
  }
  for (let k = 0; k < st.length - 1; k++) for (let i = 0; i < seg; i++) {
    const a = k * seg + i, b = k * seg + (i + 1) % seg, c = (k + 1) * seg + i, d = (k + 1) * seg + (i + 1) % seg;
    idx.push(a, b, c, b, d, c);
  }
  const cap = (k, flip) => {
    const ci = pos.length / 3; pos.push(0, st[k][4], st[k][0]);
    for (let i = 0; i < seg; i++) { const a = k * seg + i, b = k * seg + (i + 1) % seg; if (flip) idx.push(ci, a, b); else idx.push(ci, b, a); }
  };
  cap(0, false); cap(st.length - 1, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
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

export function createRoadster() {
  const root = new THREE.Group();
  const pearl = pbr({ color: 0xf4f6f8, metalness: 0.42, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04 });
  const dark = pbr({ color: 0x111418, metalness: 0.7, roughness: 0.32, clearcoat: 0.4 });
  const glass = pbr({ color: 0x0a1016, metalness: 1, roughness: 0.04, transparent: true, opacity: 0.72, clearcoat: 1, clearcoatRoughness: 0.02 });
  const carbon = pbr({ color: 0x1a1d22, metalness: 0.55, roughness: 0.4 });
  const chrome = pbr({ color: 0xcfd6de, metalness: 1, roughness: 0.12 });
  const led = new THREE.MeshBasicMaterial({ color: 0xff1a22, toneMapped: false, fog: false });
  const cyan = plume(0x9af6ff, 0.72);
  const cyanCore = plume(0xffffff, 0.85);
  const whiteSuit = pbr({ color: 0xf2f4f6, metalness: 0.04, roughness: 0.62, clearcoat: 0.15 });
  const glove = pbr({ color: 0xe8eaee, metalness: 0.08, roughness: 0.38 });
  const seatM = pbr({ color: 0xf7f8fa, metalness: 0.05, roughness: 0.55 });
  const yokeM = pbr({ color: 0x1a1d22, metalness: 0.35, roughness: 0.4 });

  const body = new THREE.Mesh(loftWedge(), pearl); root.add(body);
  const canopy = new THREE.Group(); root.add(canopy);
  const glassMesh = new THREE.Mesh(new THREE.SphereGeometry(1.05, 22, 14, 0, PI * 2, 0, PI * 0.52), glass);
  glassMesh.scale.set(1.15, 0.62, 1.55); glassMesh.position.set(0, 0.42, -0.55); canopy.add(glassMesh);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.06, 3.4), dark); belt.position.set(0, 0.28, -0.2); root.add(belt);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.06, 0.55), carbon); splitter.position.set(0, -0.16, -4.15); root.add(splitter);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.7), carbon); diffuser.position.set(0, -0.14, 3.55); root.add(diffuser);

  // wheels
  const tireM = pbr({ color: 0x111111, metalness: 0.05, roughness: 0.82, clearcoat: 0 });
  const rimM = chrome;
  const wheels = [];
  for (const [x, z] of [[-1.18, -2.35], [1.18, -2.35], [-1.22, 2.15], [1.22, 2.15]]) {
    const w = new THREE.Group(); w.position.set(x, -0.28, z); root.add(w);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16), tireM); tire.rotation.z = PI / 2; w.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 10), rimM); rim.rotation.z = PI / 2; w.add(rim);
    wheels.push(w);
  }

  // rear lightbar + ROADSTER plate
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.045, 0.05), led); bar.position.set(0, 0.22, 3.72); root.add(bar);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.03), dark); plate.position.set(0, 0.02, 3.78); root.add(plate);

  // active aero spoiler
  const spoiler = new THREE.Group(); spoiler.position.set(0, 0.38, 3.15); root.add(spoiler);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.05, 0.42), pearl); wing.position.z = 0.1; spoiler.add(wing);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), dark); st.position.set(s * 0.85, -0.1, 0); spoiler.add(st); }

  // 4 rear cold-gas nozzles + 4 vertical belly nozzles
  const rearNoz = [], vertNoz = [], plumes = [];
  const nozM = chrome;
  for (let i = 0; i < 4; i++) {
    const x = -0.54 + i * 0.36;
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.16, 10), nozM);
    n.rotation.x = PI / 2; n.position.set(x, -0.02, 3.82); root.add(n); rearNoz.push(n);
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.09, 1.6, 10, 1, true), cyan.clone());
    p.rotation.x = -PI / 2; p.position.set(x, -0.02, 4.55); root.add(p); plumes.push(p);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.04, 1.05, 8, 1, true), cyanCore.clone());
    c.rotation.x = -PI / 2; c.position.set(x, -0.02, 4.35); root.add(c); plumes.push(c);
  }
  for (const [x, z] of [[-0.7, -1.6], [0.7, -1.6], [-0.7, 1.5], [0.7, 1.5]]) {
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 10), nozM);
    n.position.set(x, -0.28, z); root.add(n); vertNoz.push(n);
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1.35, 10, 1, true), cyan.clone());
    p.rotation.x = PI; p.position.set(x, -0.95, z); root.add(p); plumes.push(p);
  }

  // weapons: nose guns, side missiles, belly bomb bay
  const gunM = dark;
  for (const s of [-1, 1]) {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.7, 8), gunM);
    gun.rotation.x = PI / 2; gun.position.set(s * 0.55, -0.02, -4.15); root.add(gun);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 1.15), carbon);
    pod.position.set(s * 1.42, -0.02, 0.2); root.add(pod);
    const msl = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.7, 3, 8), pearl);
    msl.rotation.x = PI / 2; msl.position.set(s * 1.42, -0.16, 0.2); root.add(msl);
  }
  const bay = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 1.1), dark); bay.position.set(0, -0.26, 0.15); root.add(bay);

  const navL = new THREE.Object3D(); navL.position.set(-1.5, 0.05, 0.4);
  const navR = new THREE.Object3D(); navR.position.set(1.5, 0.05, 0.4);
  root.add(navL, navR);

  // dummy jet-compat groups
  const flame = new THREE.Group(); const core = new THREE.Group();
  root.add(flame, core);
  const pilot = new THREE.Group(); root.add(pilot);
  const seatPilot = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 4, 8), whiteSuit);
  seatPilot.position.set(0, 0.42, -0.35); pilot.add(seatPilot);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), whiteSuit);
  helm.position.set(0, 0.68, -0.42); pilot.add(helm);

  // first-person cockpit: center seat, Tesla yoke, throttle, gas/brake, SpaceX suit
  const cockpit = new THREE.Group(); cockpit.visible = false; root.add(cockpit);
  const cabin = new THREE.PointLight(0xfff4e8, 1.8, 4.5, 1.3); cabin.position.set(0, 0.95, 0.05); cockpit.add(cabin);
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 1.7), dark); tub.position.set(0, 0.18, -0.15); cockpit.add(tub);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, 0.18), dark); dash.position.set(0, 0.48, -1.05); cockpit.add(dash);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.02), new THREE.MeshBasicMaterial({ color: 0x163044, fog: false }));
  screen.position.set(0, 0.58, -0.96); cockpit.add(screen);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.55), seatM); seat.position.set(0, 0.28, 0.05); cockpit.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.55, 0.1), seatM); back.position.set(0, 0.55, 0.28); cockpit.add(back);

  const yoke = new THREE.Group(); yoke.position.set(0, 0.50, -0.62); yoke.scale.setScalar(1.35); cockpit.add(yoke);
  const yokeRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 20, PI * 1.15), yokeM);
  yokeRim.rotation.x = PI / 2; yokeRim.rotation.z = PI; yoke.add(yokeRim);
  const yokeHub = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), yokeM); yoke.add(yokeHub);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.28, 8), yokeM);
  column.rotation.x = PI / 2; column.position.z = 0.12; yoke.add(column);

  const thr = new THREE.Group(); thr.position.set(-0.38, 0.4, -0.55); cockpit.add(thr);
  const tbar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), chrome); tbar.position.y = 0.08; thr.add(tbar);
  const tgrip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.1), dark); tgrip.position.y = 0.18; thr.add(tgrip);

  const rh = makeHand(false, whiteSuit, glove); rh.position.set(0.12, 0.02, 0.02); rh.scale.setScalar(1.15); yoke.add(rh);
  const lh = makeHand(true, whiteSuit, glove); lh.position.set(-0.12, 0.02, 0.02); lh.scale.setScalar(1.15); yoke.add(lh);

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
    flame, core, navL, navR, canopy, pilot, cockpit, radius: 5.2,
    eye: new THREE.Vector3(0, 0.78, 0.08),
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
      const k = Math.min(1.4, 0.35 + fl * 0.7 + boost * 0.8);
      spoilerK += ((boost || fl > 0.85 ? 1 : 0.15) - spoilerK) * 0.12;
      spoiler.rotation.x = -0.08 - spoilerK * 0.38;
      spoiler.position.y = 0.38 + spoilerK * 0.12;
      for (const p of plumes) {
        p.scale.set(0.7 + k * 0.5, k * 1.15, 0.7 + k * 0.5);
        p.material.opacity = 0.28 + k * 0.42;
        p.visible = true;
      }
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
