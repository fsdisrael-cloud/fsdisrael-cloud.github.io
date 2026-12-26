// Build 88: orbital spaceplane — white/black thermal tiles, delta wing, cyan plasma engines.
import * as THREE from "three";

const PI = Math.PI;

function pbr(o) {
  return new THREE.MeshPhysicalMaterial({ envMapIntensity: 1.4, ...o });
}

function tileTex() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#eceff2"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#2a2e34"; g.lineWidth = 2;
  for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) {
    g.strokeRect(x + 0.5, y + 0.5, 15, 15);
    if (((x + y) / 16) % 5 === 0) { g.fillStyle = "#1a1d22"; g.fillRect(x + 1, y + 1, 14, 14); g.fillStyle = "#eceff2"; }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 6);
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}

function plasmaMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uT: { value: 0 }, uK: { value: 0.6 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uT, uK;
      void main(){
        float z = vUv.y;
        float rad = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float pulse = 0.75 + 0.25 * sin(uT * 18.0 + z * 14.0);
        vec3 core = vec3(0.55, 1.15, 1.45);
        vec3 edge = vec3(0.12, 0.45, 1.15);
        vec3 col = mix(edge, core, rad * rad);
        float fade = (1.0 - z) * smoothstep(0.0, 0.08, z);
        gl_FragColor = vec4(col * pulse * 1.45, fade * rad * uK);
      }`,
  });
}

function fuseLoft() {
  const stations = [
    [-3.85, 0.12, 0.10], [-3.15, 0.42, 0.32], [-2.2, 0.62, 0.48],
    [-0.8, 0.72, 0.55], [0.6, 0.74, 0.52], [1.9, 0.68, 0.46],
    [2.85, 0.52, 0.34], [3.35, 0.32, 0.22],
  ];
  const segs = 18, pos = [], idx = [];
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

export function createSpacecraft() {
  const root = new THREE.Group();
  const tiles = tileTex();
  const white = pbr({ color: 0xeef2f5, map: tiles, metalness: 0.22, roughness: 0.4, clearcoat: 0.22 });
  const black = pbr({ color: 0x14171c, metalness: 0.35, roughness: 0.48 });
  const glass = pbr({ color: 0x6ab0c8, metalness: 0.15, roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1 });
  const metal = pbr({ color: 0x8a929c, metalness: 0.85, roughness: 0.22 });
  const add = (geo, mat, pos, rot, scale, parent = root) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    parent.add(m);
    return m;
  };

  add(fuseLoft(), white, [0, 0, 0]);
  add(new THREE.BoxGeometry(1.22, 0.16, 5.6), black, [0, -0.44, 0.1]);
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.15, -1.4); wingShape.lineTo(5.55, 1.85); wingShape.lineTo(5.15, 2.65); wingShape.lineTo(0.15, 1.55); wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.09, bevelEnabled: false });
  wingGeo.rotateX(-PI / 2);
  const wingL = new THREE.Mesh(wingGeo, white); wingL.position.set(0.35, -0.04, 0.1); root.add(wingL);
  const wingR = wingL.clone(); wingR.scale.x = -1; wingR.position.x = -0.35; root.add(wingR);
  add(new THREE.BoxGeometry(0.07, 1.42, 1.22), black, [0, 0.88, 2.82]);
  add(new THREE.SphereGeometry(0.52, 14, 10), glass, [0, 0.54, -1.62], null, [0.95, 0.7, 1.38]);
  add(new THREE.BoxGeometry(1.28, 0.20, 0.62), black, [0, 0.02, 3.18]);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.08, 0.55, 0.7), black, [s * 0.72, 0.42, 2.95]);
  }

  const engines = [];
  for (const x of [-0.40, 0.40]) {
    add(new THREE.CylinderGeometry(0.22, 0.28, 0.55, 14), metal, [x, 0.02, 3.38], [PI / 2, 0, 0]);
    const mat = plasmaMat();
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.55, 14, 1, true), mat);
    plume.rotation.x = -PI / 2; plume.position.set(x, 0.02, 4.95); root.add(plume);
    engines.push(plume);
  }

  const navL = new THREE.Object3D(); navL.position.set(-5.3, 0.02, 1.7);
  const navR = new THREE.Object3D(); navR.position.set(5.3, 0.02, 1.7);
  root.add(navL, navR);
  const flame = new THREE.Group(), core = new THREE.Group();
  root.add(flame, core);
  let tNow = 0;
  root.userData = {
    craft: "spacecraft",
    flame, core, navL, navR, radius: 6.2,
    eye: new THREE.Vector3(0, 0.72, -1.15),
    hardMissiles: [],
    setGear() {}, gearK: () => 0, gearLen: 0.6,
    burn(fl, boost) {
      tNow += 0.016;
      const k = 0.45 + (fl || 0) * 0.7 + (boost || 0) * 0.8;
      for (const e of engines) {
        e.material.uniforms.uT.value = tNow;
        e.material.uniforms.uK.value = k;
        e.scale.set(0.9 + k * 0.35, 0.85 + k * 1.05, 0.9 + k * 0.35);
        e.visible = true;
      }
    },
    spin() {},
    ctl() {},
  };
  return root;
}
