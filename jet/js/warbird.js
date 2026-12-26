// Build 88: vintage WW2 fighter — silver/olive warbird, spinning nose prop, bubble canopy, roundels.
import * as THREE from "three";

const PI = Math.PI;

function pbr(o) {
  return new THREE.MeshPhysicalMaterial({ envMapIntensity: 1.2, ...o });
}

function roundelTex() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = "#1d3f8a"; g.beginPath(); g.arc(64, 64, 58, 0, PI * 2); g.fill();
  g.fillStyle = "#f2f4f6"; g.beginPath(); g.arc(64, 64, 38, 0, PI * 2); g.fill();
  g.fillStyle = "#c41828"; g.beginPath(); g.arc(64, 64, 18, 0, PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}

function loftFuse() {
  const stations = [
    [-3.15, 0.18, 0.16], [-2.55, 0.42, 0.38], [-1.7, 0.52, 0.48],
    [-0.6, 0.55, 0.52], [0.5, 0.52, 0.48], [1.6, 0.42, 0.38],
    [2.45, 0.28, 0.24], [3.05, 0.12, 0.10],
  ];
  const segs = 16, pos = [], idx = [];
  for (const [z, hw, hh] of stations) {
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * PI * 2;
      pos.push(Math.cos(a) * hw, 0.08 + Math.sin(a) * hh, z);
    }
  }
  for (let k = 0; k < stations.length - 1; k++) for (let i = 0; i < segs; i++) {
    const a = k * segs + i, b = k * segs + (i + 1) % segs, c = (k + 1) * segs + i, d = (k + 1) * segs + (i + 1) % segs;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function wingGeo(span, rootC, tipC) {
  const pos = [
    -span, 0, tipC * 0.35, -span, 0, -tipC * 0.55,
    0, 0.02, -rootC * 0.55, 0, 0.02, rootC * 0.45,
    span, 0, -tipC * 0.55, span, 0, tipC * 0.35,
  ];
  const idx = [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function createWarbird() {
  const root = new THREE.Group();
  const silver = pbr({ color: 0xc8d0d6, metalness: 0.74, roughness: 0.26, clearcoat: 0.38, clearcoatRoughness: 0.2 });
  const olive = pbr({ color: 0x4c5832, metalness: 0.16, roughness: 0.52, clearcoat: 0.1 });
  const dark = pbr({ color: 0x1a1c18, metalness: 0.4, roughness: 0.45 });
  const glass = pbr({ color: 0x8ec4d4, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.4, clearcoat: 1 });
  const metal = pbr({ color: 0x6a7078, metalness: 0.8, roughness: 0.3 });
  const add = (geo, mat, pos, rot, scale, parent = root) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    parent.add(m);
    return m;
  };

  add(loftFuse(), silver, [0, 0, 0]);
  add(new THREE.SphereGeometry(0.46, 14, 10), silver, [0, 0.08, -2.62], null, [1, 0.9, 1.2]);
  add(new THREE.ConeGeometry(0.38, 1.05, 12), olive, [0, 0.08, 2.88], [PI / 2, 0, 0]);
  add(wingGeo(3.85, 1.62, 0.95), olive, [0, -0.02, 0.12]);
  add(new THREE.BoxGeometry(7.5, 0.035, 0.18), silver, [0, 0.02, -0.52]);
  add(new THREE.BoxGeometry(2.35, 0.06, 0.82), olive, [0, 0.12, 2.52]);
  add(new THREE.BoxGeometry(0.07, 1.22, 0.88), olive, [0, 0.74, 2.70]);
  add(new THREE.SphereGeometry(0.40, 14, 10), glass, [0, 0.50, -0.32], null, [0.95, 0.74, 1.28]);
  add(new THREE.BoxGeometry(0.07, 0.20, 0.68), dark, [0.36, 0.44, -0.12]);
  add(new THREE.BoxGeometry(0.07, 0.20, 0.68), dark, [-0.36, 0.44, -0.12]);

  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.40, 12), silver);
  spinner.rotation.x = -PI / 2; spinner.position.set(0, 0.08, -3.22); root.add(spinner);
  const prop = new THREE.Group(); prop.position.set(0, 0.08, -3.05); root.add(prop);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.88, 0.15), dark);
    blade.rotation.z = (i / 3) * PI * 2;
    prop.add(blade);
  }
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.88, 28),
    new THREE.MeshBasicMaterial({ color: 0xc8d0d8, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, fog: false }),
  );
  disc.position.set(0, 0.08, -3.04); root.add(disc);

  const rTex = roundelTex();
  const rMat = new THREE.MeshBasicMaterial({ map: rTex, transparent: true, fog: false, depthWrite: false });
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.CircleGeometry(0.40, 20), rMat);
    r.position.set(s * 2.28, 0.04, 0.12); r.rotation.x = -PI / 2; root.add(r);
    const r2 = r.clone(); r2.position.y = -0.07; r2.rotation.x = PI / 2; root.add(r2);
    add(new THREE.CylinderGeometry(0.042, 0.048, 0.58, 8), dark, [s * 1.12, -0.02, -1.52], [PI / 2, 0, 0]);
    add(new THREE.BoxGeometry(0.16, 0.52, 0.52), dark, [s * 1.52, -0.52, 0.32]);
    add(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12), metal, [s * 1.52, -0.80, 0.32], [0, 0, PI / 2]);
  }
  add(new THREE.BoxGeometry(0.15, 0.40, 0.40), dark, [0, -0.46, 2.32]);
  add(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 10), metal, [0, -0.66, 2.32], [0, 0, PI / 2]);

  const flashes = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    );
    f.position.set(s * 1.12, -0.02, -1.86); root.add(f); flashes.push(f);
  }

  const navL = new THREE.Object3D(); navL.position.set(-3.85, 0.02, 0.12);
  const navR = new THREE.Object3D(); navR.position.set(3.85, 0.02, 0.12);
  root.add(navL, navR);
  const flame = new THREE.Group(), core = new THREE.Group();
  root.add(flame, core);
  const cockpit = new THREE.Group(); cockpit.visible = false; root.add(cockpit);
  add(new THREE.BoxGeometry(0.7, 0.08, 0.9), dark, [0, 0.18, -0.2], null, null, cockpit);
  add(new THREE.BoxGeometry(0.55, 0.22, 0.08), dark, [0, 0.38, -0.62], null, null, cockpit);

  root.userData = {
    craft: "warbird",
    flame, core, navL, navR, cockpit, radius: 4.6,
    eye: new THREE.Vector3(0, 0.62, -0.15),
    hardMissiles: [],
    setGear() {}, gearK: () => 0, gearLen: 0.7,
    burn() {},
    flashGun(on) {
      for (const f of flashes) {
        f.material.opacity = on ? 0.95 : 0;
        f.scale.setScalar(on ? 1.1 + Math.random() * 0.6 : 1);
      }
    },
    spin(dt, power) {
      prop.rotation.z += dt * (14 + (power || 0.5) * 42);
      disc.material.opacity = 0.08 + (power || 0.5) * 0.16;
      if (flashes[0].material.opacity > 0) for (const f of flashes) f.material.opacity *= 0.72;
    },
    ctl() {},
  };
  return root;
}
