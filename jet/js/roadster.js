// Build 76: sculpted White Tesla Roadster Rocket.
// Angular pearl-white wedge, panoramic glass, full-width crimson lightbar,
// carbon spoiler, 4 rear + 4 vertical cold-gas nozzles, center-seat yoke cockpit.
import * as THREE from "three";

const PI = Math.PI;

function pbr(o) {
  return new THREE.MeshPhysicalMaterial({
    envMapIntensity: 1.55, clearcoat: 1, clearcoatRoughness: 0.035, ...o,
  });
}

function plume(color, op) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: op, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
  });
}

function loftWedge() {
  // Sharp Tesla wedge: low nose, wide haunches, truncated tail.
  const st = [
    [-4.72, 0.04, 0.03, 0.02, 0.00],
    [-4.28, 0.78, 0.14, 0.08, 0.02],
    [-3.42, 1.28, 0.22, 0.12, 0.03],
    [-2.28, 1.52, 0.28, 0.16, 0.03],
    [-1.05, 1.62, 0.46, 0.18, 0.06],
    [0.22, 1.66, 0.54, 0.18, 0.07],
    [1.42, 1.64, 0.50, 0.18, 0.06],
    [2.52, 1.54, 0.36, 0.16, 0.03],
    [3.38, 1.34, 0.24, 0.14, 0.01],
    [3.92, 1.08, 0.14, 0.10, 0.00],
  ];
  const seg = 20, n = 7.2;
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
  const pearl = pbr({ color: 0xf7f8fa, metalness: 0.38, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.03 });
  const dark = pbr({ color: 0x0d1014, metalness: 0.72, roughness: 0.28, clearcoat: 0.45 });
  const glass = pbr({ color: 0x070b10, metalness: 1, roughness: 0.03, transparent: true, opacity: 0.78, clearcoat: 1, clearcoatRoughness: 0.02 });
  const carbon = pbr({ color: 0x16191e, metalness: 0.58, roughness: 0.36 });
  const chrome = pbr({ color: 0xd5dde6, metalness: 1, roughness: 0.1 });
  const led = new THREE.MeshBasicMaterial({ color: 0xff1420, toneMapped: false, fog: false });
  const ledGlow = new THREE.MeshBasicMaterial({ color: 0xff3a44, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const cyan = plume(0x6af4ff, 0.82);
  const cyanCore = plume(0xffffff, 0.92);
  const whiteSuit = pbr({ color: 0xf2f4f6, metalness: 0.04, roughness: 0.62, clearcoat: 0.15 });
  const glove = pbr({ color: 0xe8eaee, metalness: 0.08, roughness: 0.38 });
  const seatM = pbr({ color: 0xf7f8fa, metalness: 0.05, roughness: 0.55 });
  const yokeM = pbr({ color: 0x1a1d22, metalness: 0.35, roughness: 0.4 });

  const body = new THREE.Mesh(loftWedge(), pearl);
  body.castShadow = false;
  root.add(body);

  const canopy = new THREE.Group(); root.add(canopy);
  const glassMesh = new THREE.Mesh(new THREE.SphereGeometry(1.08, 24, 16, 0, PI * 2, 0, PI * 0.5), glass);
  glassMesh.scale.set(1.22, 0.58, 1.72); glassMesh.position.set(0, 0.40, -0.42); canopy.add(glassMesh);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.04, 2.15), glass);
  roof.position.set(0, 0.62, -0.15); canopy.add(roof);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.05, 3.55), dark); belt.position.set(0, 0.26, -0.15); root.add(belt);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 0.62), carbon); splitter.position.set(0, -0.18, -4.28); root.add(splitter);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.1, 0.78), carbon); diffuser.position.set(0, -0.16, 3.62); root.add(diffuser);
  for (const s of [-1, 1]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.72), dark);
    vent.position.set(s * 1.48, 0.02, -2.15); root.add(vent);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 12, PI), dark);
    arch.rotation.y = PI / 2; arch.position.set(s * 1.42, -0.08, -2.35); root.add(arch);
    const archR = arch.clone(); archR.position.z = 2.15; root.add(archR);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.12), pearl);
    mirror.position.set(s * 1.58, 0.38, -1.15); root.add(mirror);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.08), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, toneMapped: false }));
    lamp.position.set(s * 0.72, 0.12, -4.42); root.add(lamp);
  }

  const tireM = pbr({ color: 0x111111, metalness: 0.05, roughness: 0.82, clearcoat: 0 });
  const wheels = [];
  for (const [x, z] of [[-1.28, -2.35], [1.28, -2.35], [-1.32, 2.15], [1.32, 2.15]]) {
    const w = new THREE.Group(); w.position.set(x, -0.28, z); root.add(w);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.30, 18), tireM); tire.rotation.z = PI / 2; w.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.32, 8), chrome); rim.rotation.z = PI / 2; w.add(rim);
    wheels.push(w);
  }

  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.12, 0.10), led); bar.position.set(0, 0.30, 3.92); root.add(bar);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.22, 0.08), ledGlow); glow.position.set(0, 0.30, 3.98); root.add(glow);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.03), dark); plate.position.set(0, 0.02, 3.90); root.add(plate);

  const spoiler = new THREE.Group(); spoiler.position.set(0, 0.40, 3.22); root.add(spoiler);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.045, 0.46), carbon); wing.position.z = 0.1; spoiler.add(wing);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.08), dark); st.position.set(s * 0.92, -0.1, 0); spoiler.add(st); }

  const rearNoz = [], vertNoz = [], plumes = [];
  for (let i = 0; i < 4; i++) {
    const x = -0.57 + i * 0.38;
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.18, 12), chrome);
    n.rotation.x = PI / 2; n.position.set(x, -0.02, 3.96); root.add(n); rearNoz.push(n);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 12), chrome);
    ring.position.set(x, -0.02, 4.05); root.add(ring);
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.08, 2.15, 12, 1, true), cyan.clone());
    p.rotation.x = -PI / 2; p.position.set(x, -0.02, 5.05); root.add(p); plumes.push(p);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 1.45, 8, 1, true), cyanCore.clone());
    c.rotation.x = -PI / 2; c.position.set(x, -0.02, 4.72); root.add(c); plumes.push(c);
  }
  for (const [x, z] of [[-0.78, -1.7], [0.78, -1.7], [-0.78, 1.55], [0.78, 1.55]]) {
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.16, 12), chrome);
    n.position.set(x, -0.30, z); root.add(n); vertNoz.push(n);
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.09, 1.7, 10, 1, true), cyan.clone());
    p.rotation.x = PI; p.position.set(x, -1.15, z); root.add(p); plumes.push(p);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.04, 1.15, 8, 1, true), cyanCore.clone());
    c.rotation.x = PI; c.position.set(x, -0.92, z); root.add(c); plumes.push(c);
  }

  for (const s of [-1, 1]) {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.7, 8), dark);
    gun.rotation.x = PI / 2; gun.position.set(s * 0.55, -0.02, -4.28); root.add(gun);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 1.15), carbon);
    pod.position.set(s * 1.52, -0.02, 0.2); root.add(pod);
    const msl = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.7, 3, 8), pearl);
    msl.rotation.x = PI / 2; msl.position.set(s * 1.52, -0.16, 0.2); root.add(msl);
  }
  const bay = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 1.1), dark); bay.position.set(0, -0.26, 0.15); root.add(bay);

  const navL = new THREE.Object3D(); navL.position.set(-1.62, 0.05, 0.4);
  const navR = new THREE.Object3D(); navR.position.set(1.62, 0.05, 0.4);
  root.add(navL, navR);

  const flame = new THREE.Group(); const core = new THREE.Group();
  root.add(flame, core);
  const pilot = new THREE.Group(); root.add(pilot);
  const seatPilot = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 4, 8), whiteSuit);
  seatPilot.position.set(0, 0.42, -0.35); pilot.add(seatPilot);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), whiteSuit);
  helm.position.set(0, 0.68, -0.42); pilot.add(helm);

  const cockpit = new THREE.Group(); cockpit.visible = false; root.add(cockpit);
  const cabin = new THREE.PointLight(0xfff4e8, 1.8, 4.5, 1.3); cabin.position.set(0, 0.95, 0.05); cockpit.add(cabin);
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 1.7), dark); tub.position.set(0, 0.18, -0.15); cockpit.add(tub);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, 0.18), dark); dash.position.set(0, 0.48, -1.05); cockpit.add(dash);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.02), new THREE.MeshBasicMaterial({ color: 0x163044, fog: false }));
  screen.position.set(0, 0.58, -0.96); cockpit.add(screen);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.55), seatM); seat.position.set(0, 0.28, 0.05); cockpit.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.55, 0.1), seatM); back.position.set(0, 0.55, 0.28); cockpit.add(back);

  const yoke = new THREE.Group(); yoke.position.set(0, 0.50, -0.62); yoke.scale.setScalar(1.35); cockpit.add(yoke);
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
      const k = Math.min(1.55, 0.42 + fl * 0.75 + boost * 0.9);
      spoilerK += ((boost || fl > 0.85 ? 1 : 0.18) - spoilerK) * 0.12;
      spoiler.rotation.x = -0.08 - spoilerK * 0.38;
      spoiler.position.y = 0.40 + spoilerK * 0.12;
      bar.material.color.setRGB(1, 0.08 + boost * 0.1, 0.12);
      for (const p of plumes) {
        p.scale.set(0.75 + k * 0.45, k * 1.25, 0.75 + k * 0.45);
        p.material.opacity = 0.34 + k * 0.48;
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
