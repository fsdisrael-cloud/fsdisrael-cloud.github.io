import { ATM, OCEAN_FRAGMENT } from "./cinema206.js?v=206";
// V 2.05: animated tropical ocean shader, sculpted limestone karst, rounded jungle canopy.
import * as THREE from "three";
import { FX } from "./tex.js?v=205a";
import { islandTextures } from "./glworld.js?v=96a";
import { makeTree, makePalm, pickTreeKind, dryLand } from "./trees93.js?v=93e";

const OCEAN_NOISE = `
vec2 h22(vec2 p){
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453123);
}
float gnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = dot(h22(i) * 2.0 - 1.0, f);
  float b = dot(h22(i + vec2(1.0, 0.0)) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float c = dot(h22(i + vec2(0.0, 1.0)) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float d = dot(h22(i + vec2(1.0, 1.0)) * 2.0 - 1.0, f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 0.5 + 0.5;
}
mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) {
    s += a * gnoise(p);
    p = rot2(2.39996323 + float(i) * 0.371) * p * 1.873 + vec2(17.13, 9.27);
    a *= 0.5;
  }
  return s;
}
`;

export function createWorldFx(scene) {
  const oceanMat = new THREE.ShaderMaterial({
    transparent: false, depthWrite: true, fog: false,
    uniforms: {
      uTime: FX.time,
      uSunD: FX.sunDir,
      uSunC: FX.sunCol,
      uCam: { value: new THREE.Vector3() },
      uStorm: { value: 0 },
      uAmp: { value: 1 },
      uFogC: { value: new THREE.Color(0xb8d4ee) },
      uHorC: { value: new THREE.Color(0xb8d4ee) },
      uFogD: { value: 0.000034 },
      uOceanR: { value: 22000 },
      uShallow: { value: new THREE.Vector3(0.045, 0.34, 0.46) },
      uDeep: { value: new THREE.Vector3(0.018, 0.10, 0.28) },
      uFoamC: { value: new THREE.Vector3(0.86, 0.93, 0.98) },
      uNeon: { value: 0 },
      uSky: { value: (() => { const t = new THREE.DataTexture(new Uint8Array([18, 48, 92, 255]), 1, 1); t.needsUpdate = true; return t; })() },
      uHasSky: { value: 0 },
      uIslandN: { value: 0 },
      uIslands: { value: Array.from({ length: 32 }, () => new THREE.Vector3()) },
    },
    vertexShader: `
      uniform float uTime, uAmp; uniform vec3 uCam;
      varying vec3 vWP; varying vec3 vN; varying float vFoam; varying float vCrest;
      vec3 swell(vec2 xz, vec2 dir, float amp, float waveLen, float speed, float fade, inout vec3 n){
        float k = 6.2831853 / waveLen;
        vec2 d = normalize(dir);
        float f = k * (dot(d, xz) - speed * uTime);
        float sf = sin(f), cf = cos(f);
        float a = amp * fade;
        n.x -= d.x * a * k * cf;
        n.z -= d.y * a * k * cf;
        n.y -= a * k * sf * 0.35;
        return vec3(d.x * a * cf * 0.18, a * sf, d.y * a * cf * 0.18);
      }
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float dist = length(wp.xz - uCam.xz);
        float fadeLo = 1.0 - smoothstep(900.0, 6200.0, dist);
        float fadeHi = 1.0 - smoothstep(280.0, 2400.0, dist);
        vec3 n = vec3(0.0, 1.0, 0.0);
        // Irrational headings (23/67/113/158/201 deg) + prime wavelengths kill periodic polka-dot interference.
        vec3 d1 = swell(wp.xz, vec2(0.9205, 0.3907), 1.38 * uAmp, 52.0, 6.4, fadeLo, n);
        vec3 d2 = swell(wp.xz, vec2(0.3907, 0.9205), 0.82 * uAmp, 31.0, 4.8, fadeLo, n);
        vec3 d3 = swell(wp.xz, vec2(-0.3907, 0.9205), 0.46 * uAmp, 18.0, 3.6, mix(fadeHi, fadeLo, 0.45), n);
        vec3 d4 = swell(wp.xz, vec2(-0.9272, 0.3746), 0.26 * uAmp, 11.5, 2.6, fadeHi, n);
        vec3 d5 = swell(wp.xz, vec2(-0.9336, -0.3584), 0.14 * uAmp, 7.2, 2.0, fadeHi * fadeHi, n);
        wp.xyz += d1 + d2 + d3 + d4 + d5;
        vWP = wp.xyz;
        vN = normalize(n);
        vCrest = clamp((d1.y + d2.y) * 0.72, 0.0, 1.0);
        vFoam = 0.0;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: OCEAN_FRAGMENT,
  });
  Object.assign(oceanMat.uniforms, ATM);
  const oceanSeg = window.__touchDev ? 160 : 224;
  const oceanGeo = new THREE.PlaneGeometry(80000, 80000, oceanSeg, oceanSeg);
  oceanGeo.rotateX(-Math.PI / 2);
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = 0.42;
  ocean.renderOrder = 1;
  ocean.frustumCulled = false;
  scene.add(ocean);

  const life = new THREE.Group();
  scene.add(life);
  const lights = [];
  const wakes = [];
  const beams = [];
  const foams = [];
  const tex = islandTextures();
  const rockMat = new THREE.MeshStandardMaterial({ map: tex.rock, color: 0x4a4038, roughness: 0.88, metalness: 0.06, vertexColors: true, emissive: 0x1a1410, emissiveIntensity: 0.18 });
  const grassMat = new THREE.MeshStandardMaterial({ map: tex.grass, color: 0x2f8a32, roughness: 0.86, metalness: 0.02, emissive: 0x0c220c, emissiveIntensity: 0.16 });
  const sandMat = new THREE.MeshStandardMaterial({ map: tex.sand, color: 0xe2c48a, roughness: 0.9, metalness: 0.03 });

  const foamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: FX.time },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float pulse = 0.5 + 0.5 * sin(uTime * 1.7 + r * 9.0);
        float n = n2(vUv * 18.0 + uTime * 0.42) * 0.55 + n2(vUv * 42.0 - uTime * 0.62) * 0.45;
        float shallow = (1.0 - smoothstep(0.04, 0.98, r));
        float foam = smoothstep(0.28, 0.42, r) * (1.0 - smoothstep(0.50, 0.92, r));
        vec3 turq = mix(vec3(0.16, 0.86, 0.74), vec3(0.06, 0.50, 0.56), r);
        vec3 col = mix(turq, vec3(0.97, 0.99, 1.0), foam * (0.78 + 0.22 * pulse));
        float a = shallow * 0.70 * (0.55 + 0.45 * n) + foam * 0.92 * (0.48 + 0.52 * n);
        if (r > 0.995) a = 0.0;
        gl_FragColor = vec4(col, a);
      }`,
  });

  const wakeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: FX.time, uOp: { value: 0.55 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime, uOp;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float x = abs(vUv.x - 0.5) * 2.0;
        float y = vUv.y;
        float wake = smoothstep(0.0, 0.18, y) * (1.0 - smoothstep(0.72, 1.0, y));
        float vshape = 1.0 - smoothstep(0.08 + y * 0.55, 0.22 + y * 0.7, x);
        float n = n2(vec2(vUv.x * 8.0, vUv.y * 14.0 - uTime * 1.4));
        float a = wake * vshape * (0.35 + 0.65 * n) * uOp;
        gl_FragColor = vec4(0.90, 0.96, 0.99, a);
      }`,
  });

  function clearLife() {
    while (life.children.length) {
      const o = life.children.pop();
      o.traverse?.((c) => { c.geometry?.dispose?.(); });
    }
    lights.length = 0;
    foams.length = 0;
    islands.length = 0;
    oceanMat.uniforms.uIslandN.value = 0;
    for (const w of wakes) scene.remove(w.mesh);
    wakes.length = 0;
    for (const b of beams) { scene.remove(b.mesh); b.mesh.geometry?.dispose?.(); }
    beams.length = 0;
  }

  function limestoneMaps(seed) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#c8b79a";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const band = 0.5 + 0.5 * Math.sin((y + seed * 3) * 0.22);
      const ochre = 168 + band * 42;
      g.fillStyle = `rgba(${ochre + 18},${ochre + 4},${ochre - 28},${0.22 + band * 0.18})`;
      g.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 900; i++) {
      const x = (i * 47 + seed * 13) % 256, y = (i * 29 + seed * 7) % 256;
      const v = 156 + ((i * 17 + seed) % 48);
      g.fillStyle = `rgba(${v + 14},${v + 8},${v - 4},${0.10 + (i % 5) * 0.03})`;
      g.fillRect(x, y, 2 + (i % 3), 1 + (i % 2));
    }
    for (let i = 0; i < 48; i++) {
      const x = (i * 37 + seed * 11) % 256;
      g.strokeStyle = `rgba(72,64,54,${0.16 + (i % 5) * 0.04})`;
      g.lineWidth = 1 + (i % 2);
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + ((i % 7) - 3) * 6, 256); g.stroke();
    }
    for (let i = 0; i < 28; i++) {
      const y = (i * 9 + seed * 5) % 256;
      g.fillStyle = i % 2 ? `rgba(176,132,78,${0.28 + (i % 3) * 0.06})` : `rgba(214,204,184,${0.22 + (i % 3) * 0.05})`;
      g.fillRect(0, y, 256, 4 + (i % 4));
    }
    for (let i = 0; i < 28; i++) {
      const x = (i * 53 + seed * 9) % 256;
      g.strokeStyle = `rgba(46,92,48,${0.18 + (i % 4) * 0.05})`;
      g.lineWidth = 2 + (i % 3);
      g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 6, 128, x - 4, 256); g.stroke();
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 8;
    map.needsUpdate = true;
    const b = document.createElement("canvas");
    b.width = 256; b.height = 256;
    const bg = b.getContext("2d");
    bg.drawImage(c, 0, 0);
    const bump = new THREE.CanvasTexture(b);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.minFilter = THREE.LinearMipmapLinearFilter;
    bump.magFilter = THREE.LinearFilter;
    bump.generateMipmaps = true;
    bump.anisotropy = 4;
    bump.needsUpdate = true;
    return { map, bump };
  }

  function cliffMesh(radius, height, seed) {
    const pos=[], col=[], uv=[], idx=[];
    const towers=4+(seed%2);
    let off=0;
    const rnd=k=>{const x=Math.sin(k*127.1+seed*311.7)*43758.5453;return x-Math.floor(x);};
    for(let t=0;t<towers;t++){
      const segs=48,rings=32;
      const ta=t*2.399+seed*0.17;
      const dist=t===0?0:radius*(0.30+rnd(t+5)*0.18);
      const ox=Math.cos(ta)*dist,oz=Math.sin(ta)*dist;
      const tr=radius*(t===0?0.57:0.30+rnd(t+7)*0.13);
      const th=height*(t===0?0.88:0.43+rnd(t+9)*0.40);
      for(let iy=0;iy<=rings;iy++){
        const v=iy/rings;
        for(let ix=0;ix<=segs;ix++){
          const u=ix/segs,ang=u*Math.PI*2;
          const flute=Math.sin(ang*5+t+seed)*0.10+Math.sin(ang*9-v*3+t)*0.055+Math.sin(ang*3+v*5+seed)*0.12;
          const dome=v<0.62?1.0-v*0.16:Math.sqrt(Math.max(0,1-Math.pow((v-0.62)/0.38,2)))*0.90;
          const base=1+0.22*Math.exp(-v*12);
          const rr=tr*dome*base*(0.91+flute);
          const lean=Math.sin(v*2.4+t)*tr*0.10*v;
          const x=ox+Math.cos(ang)*rr+lean;
          const z=oz+Math.sin(ang)*rr*0.82;
          const y=-3+(th+3)*v+(v>0.1?Math.sin(ang*4+v*8+t)*th*0.012*Math.sin(v*Math.PI):0);
          pos.push(x,y,z);uv.push(u,v);col.push(1,1,1);
        }
      }
      for(let iy=0;iy<rings;iy++)for(let ix=0;ix<segs;ix++){
        const a=off+iy*(segs+1)+ix,b=a+segs+1;
        idx.push(a,b,a+1,b,b+1,a+1);
      }
      off+=(rings+1)*(segs+1);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingBox();
    return geo;
  }
  const sharedKarst=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.92,metalness:0});
  function karstMaterial(seed){return sharedKarst;}
  const leafM=new THREE.MeshStandardMaterial({color:0x245c2c,roughness:0.92});
  const canopyGeo=new THREE.IcosahedronGeometry(1,1);
  {
    const p=canopyGeo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const k=1+0.16*Math.sin(x*8+y*5)*Math.cos(z*7-y*3)+0.08*Math.sin(z*15+x*11);
      p.setXYZ(i,x*k,y*k,z*k);
    }
    canopyGeo.computeVertexNormals();
  }
  const islands=[];
  function addKarstFoliage(parent,rock,radius,height,seed){
    const p=rock.geometry.attributes.position;
    let seedN=seed*31+7;
    const rnd=()=>((seedN=(seedN*16807)%2147483647)/2147483647);
    const count=140;
    const mesh=new THREE.InstancedMesh(canopyGeo,leafM,count);
    const m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),loc=new THREE.Vector3();
    const axis=new THREE.Vector3(0,1,0);
    for(let i=0;i<count;i++){
      const tower=i%4,per=49*33;
      const ring=tower===0?23+Math.floor(rnd()*9):21+Math.floor(rnd()*11);
      const seg=Math.floor(rnd()*48);
      loc.fromBufferAttribute(p,Math.min(p.count-1,tower*per+ring*49+seg));
      const size=radius*(0.035+rnd()*0.045);
      q.setFromAxisAngle(axis,rnd()*Math.PI*2);
      sc.set(size*1.25,size*(0.65+rnd()*0.35),size);
      m.compose(loc,q,sc);mesh.setMatrixAt(i,m);
    }
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
    mesh.rotation.copy(rock.rotation);mesh.position.copy(rock.position);
    mesh.userData.cinemaSurface="leaf";parent.add(mesh);
  }
  function addKarstIsland(x,z,radM,ht,seed,yBase){
    const g=new THREE.Group();g.name="karst-island";
    const rock=new THREE.Mesh(cliffMesh(radM,ht,seed),karstMaterial(seed));
    rock.position.y=0.4;rock.rotation.y=(seed%17)*0.21;
    rock.userData.cinemaSurface="rock";
    g.add(rock);
    addKarstFoliage(g,rock,radM,ht,seed);
    g.position.set(x,yBase||0,z);life.add(g);
    islands.push({x,z,r:radM});syncIslands();
    return g;
  }

  function syncIslands() {
    const n = Math.min(32, islands.length);
    oceanMat.uniforms.uIslandN.value = n;
    for (let i = 0; i < n; i++) oceanMat.uniforms.uIslands.value[i].set(islands[i].x, islands[i].z, islands[i].r);
  }

  function plantTree(terrain, x, z, seed, biome) {
    if (!dryLand(terrain, x, z, 0)) return null;
    const h = terrain.heightAt(x, z);
    if (h <= 1.5) return null;
    const tree = makeTree(pickTreeKind(seed, biome), seed);
    tree.position.set(x, h, z);
    tree.rotation.y = (seed * 0.73) % (Math.PI * 2);
    tree.rotation.z = ((seed % 9) - 4) * 0.03;
    tree.scale.setScalar(1.15 + (seed % 7) * 0.16);
    life.add(tree);
    return tree;
  }

  function addIslandLife(terrain) {
    clearLife();
    if (!terrain) return;
    const { center, half, heightAt, isWater } = terrain;
    let seed = 78;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.8, 0.75), fog: false });
    const radarM = new THREE.MeshStandardMaterial({ color: 0x8a9098, metalness: 0.6, roughness: 0.35 });
    const blinkM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.3, 0.2), fog: false });
    for (let i = 0; i < 70; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.82;
      const z = center.z + (rnd() * 2 - 1) * half * 0.82;
      if (isWater(x, z)) continue;
      const h = heightAt(x, z);
      if (h < 4 || h > 90) continue;
      const m = new THREE.Mesh(new THREE.SphereGeometry(2.4 + rnd() * 2.2, 6, 4), lamp);
      m.position.set(x, h + 3, z);
      life.add(m);
      lights.push(m);
    }
    for (let i = 0; i < 8; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.7;
      const z = center.z + (rnd() * 2 - 1) * half * 0.7;
      if (isWater(x, z)) continue;
      const h = heightAt(x, z);
      if (h < 40) continue;
      const tower = new THREE.Group();
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 28, 8), radarM);
      mast.position.y = 14;
      const dish = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), radarM);
      dish.position.y = 29;
      const blink = new THREE.Mesh(new THREE.SphereGeometry(1.3, 6, 4), blinkM.clone());
      blink.position.y = 33;
      tower.add(mast, dish, blink);
      tower.position.set(x, h, z);
      life.add(tower);
      lights.push(blink);
    }
    // Build 94: Krabi / Phang Nga limestone karst sea stacks in the combat bowl
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.35;
      const rad = 780 + (i % 4) * 220;
      const x = center.x + Math.cos(a) * rad;
      const z = center.z + Math.sin(a) * rad + Math.min(2800, half * 0.28);
      const radM = 78 + (i % 3) * 28;
      const ht = 148 + (i % 5) * 32;
      addKarstIsland(x, z, radM, ht, 140 + i * 19, 0);
    }
    for (let i = 0; i < 16; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.78;
      const z = center.z + (rnd() * 2 - 1) * half * 0.78;
      const h = heightAt(x, z);
      const wet = isWater(x, z) || h < 3;
      if (!wet && h > 18) continue;
      const rad = 26 + rnd() * 54;
      const ht = 48 + rnd() * 86;
      addKarstIsland(x, z, rad, ht, 90 + i * 17, 0);
    }
    for (let i = 0; i < 22; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.8;
      const z = center.z + (rnd() * 2 - 1) * half * 0.8;
      plantTree(terrain, x, z, 800 + i * 3, "tropical");
    }
    for (let i = 0; i < 36; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.8;
      const z = center.z + (rnd() * 2 - 1) * half * 0.8;
      const h = heightAt(x, z);
      if (h < 1.2 || h > 14) continue;
      if (!(isWater(x + 28, z) || isWater(x - 28, z) || isWater(x, z + 28) || isWater(x, z - 28))) continue;
      const rad = 18 + rnd() * 26;
      const foam = new THREE.Mesh(new THREE.CircleGeometry(rad * 1.55, 32), foamMat);
      foam.rotation.x = -Math.PI / 2;
      foam.position.set(x, 1.42, z);
      foam.renderOrder = 2;
    foam.visible = false;
      life.add(foam);
      foams.push(foam);
    }
    for (let i = 0; i < 8; i++) {
      const x = center.x + (rnd() * 2 - 1) * half * 0.65;
      const z = center.z + (rnd() * 2 - 1) * half * 0.65;
      if (isWater(x, z)) continue;
      const h = heightAt(x, z);
      const hx = heightAt(x + 18, z), hz = heightAt(x, z + 18);
      if (h < 70 || Math.abs(h - hx) + Math.abs(h - hz) < 18) continue;
      const fall = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 5.5, Math.min(80, h * 0.45), 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, fog: false }),
      );
      fall.position.set(x, h * 0.55, z);
      life.add(fall);
    }
  }

  function ensureWake(ship) {
    let w = wakes.find((x) => x.ship === ship);
    if (w) return w;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(28, 110, 1, 1), wakeMat.clone());
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 2;
    scene.add(mesh);
    w = { ship, mesh };
    wakes.push(w);
    return w;
  }

  function ensureBeam(ship, idx) {
    let b = beams.find((x) => x.ship === ship && x.idx === idx);
    if (b) return b;
    const geo = new THREE.ConeGeometry(16, 280, 18, 1, true);
    geo.translate(0, -140, 0);
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uCam: { value: new THREE.Vector3() }, uOp: { value: 0.12 } },
      vertexShader: `varying vec3 vWP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `varying vec3 vWP; uniform vec3 uCam; uniform float uOp;
        void main(){
          float d = length(vWP - uCam);
          float near = smoothstep(28.0, 110.0, d);
          float far = 1.0 - smoothstep(220.0, 280.0, d);
          float a = uOp * near * far;
          if (a < 0.01) discard;
          gl_FragColor = vec4(0.72, 0.88, 1.0, a);
        }`,
    }));
    mesh.renderOrder = 3;
    scene.add(mesh);
    b = { ship, idx, mesh, ph: idx * 1.7 };
    beams.push(b);
    return b;
  }

  function setGoldenHour() {
    oceanMat.uniforms.uStorm.value = 0;
    oceanMat.uniforms.uAmp.value = 1.12;
    oceanMat.uniforms.uDeep.value.set(0.028, 0.12, 0.26);
    oceanMat.uniforms.uShallow.value.set(0.08, 0.36, 0.42);
    oceanMat.uniforms.uHorC.value.set(0.48, 0.68, 0.82);
    oceanMat.uniforms.uFogC.value.set(0.46, 0.66, 0.80);
  }

  function setCityDay() {
    oceanLook = "cityDay";
    oceanMat.uniforms.uStorm.value = 0;
    oceanMat.uniforms.uAmp.value = 1.04;
    oceanMat.uniforms.uDeep.value.set(0.03, 0.16, 0.36);
    oceanMat.uniforms.uShallow.value.set(0.10, 0.40, 0.56);
    oceanMat.uniforms.uHorC.value.set(0.42, 0.68, 0.88);
    oceanMat.uniforms.uFogC.value.set(0.46, 0.70, 0.88);
  }

  function setCityNight() {
    oceanLook = "cityNight";
    oceanMat.uniforms.uStorm.value = 0;
    oceanMat.uniforms.uAmp.value = 0.92;
    oceanMat.uniforms.uDeep.value.set(0.012, 0.028, 0.078);
    oceanMat.uniforms.uShallow.value.set(0.02, 0.05, 0.12);
    oceanMat.uniforms.uHorC.value.set(0.07, 0.09, 0.22);
    oceanMat.uniforms.uFogC.value.set(0.06, 0.08, 0.18);
  }

  let oceanLook = "default";
  function setMood(storm) {
    if (oceanLook === "cityDay" && !storm) { setCityDay(); return; }
    if (oceanLook === "cityNight" && !storm) { setCityNight(); return; }
    oceanLook = storm ? "storm" : "default";
    oceanMat.uniforms.uStorm.value = storm ? 1 : 0;
    oceanMat.uniforms.uAmp.value = storm ? 1.72 : 1.08;
    oceanMat.uniforms.uFogC.value.copy(oceanMat.uniforms.uHorC.value);
    if (storm) {
      oceanMat.uniforms.uDeep.value.set(0.010, 0.026, 0.054);
      oceanMat.uniforms.uShallow.value.set(0.016, 0.038, 0.072);
    } else {
      oceanMat.uniforms.uDeep.value.set(0.018, 0.10, 0.28);
      oceanMat.uniforms.uShallow.value.set(0.045, 0.34, 0.46);
    }
  }

  function setFog(color, density) {
    if (color) oceanMat.uniforms.uFogC.value.copy(color);
    if (density != null) oceanMat.uniforms.uFogD.value = density;
  }

  function setHorizon(color) {
    if (color) {
      oceanMat.uniforms.uHorC.value.copy(color);
      oceanMat.uniforms.uFogC.value.copy(color);
    }
  }

  function setBiome(b) {
    if (!b) return;
    oceanMat.uniforms.uFoamC.value.set(b.foam[0], b.foam[1], b.foam[2]);
    oceanMat.uniforms.uNeon.value = b.neon || 0;
    oceanMat.uniforms.uFogC.value.setHex(b.fog);
    if (b.night || b.id === "night" || b.id === "volcanic") {
      oceanMat.uniforms.uDeep.value.set(0.010, 0.026, 0.054);
      oceanMat.uniforms.uShallow.value.set(0.016, 0.038, 0.072);
    } else {
      oceanMat.uniforms.uDeep.value.set(0.018, 0.10, 0.28);
      oceanMat.uniforms.uShallow.value.set(0.045, 0.34, 0.46);
    }
    if (b.id === "desert") {
      rockMat.color.setHex(0x8a3e22); grassMat.color.setHex(0x6a4a28); sandMat.color.setHex(0xc45a28);
    } else if (b.id === "tropical") {
      rockMat.color.setHex(0xc8c0b2); grassMat.color.setHex(0x3d8a38); sandMat.color.setHex(0xe2c48a);
    } else {
      rockMat.color.setHex(0xc4bdb0); grassMat.color.setHex(0x3a7a34); sandMat.color.setHex(0xdec089);
    }
  }

  function setSkyTex(tex) {
    if (!tex) { oceanMat.uniforms.uHasSky.value = 0; return; }
    oceanMat.uniforms.uSky.value = tex;
    oceanMat.uniforms.uHasSky.value = 1;
  }

  function followOcean(anchor, cam) {
    const snap = 32;
    const ax = anchor?.x ?? cam.x, az = anchor?.z ?? cam.z;
    ocean.position.x = Math.round(ax / snap) * snap;
    ocean.position.z = Math.round(az / snap) * snap;
    ocean.position.y = 0.42;
    oceanMat.uniforms.uCam.value.copy(cam);
    if (life.visible && islands.length) {
      const nearest = islands.slice().sort((a,b) => ((a.x-ax)**2+(a.z-az)**2)-((b.x-ax)**2+(b.z-az)**2)).slice(0,32);
      oceanMat.uniforms.uIslandN.value = nearest.length;
      nearest.forEach((v,i) => oceanMat.uniforms.uIslands.value[i].set(v.x,v.z,v.r));
    } else oceanMat.uniforms.uIslandN.value = 0;
  }

  function update(dt, cam, ships, strip, elapsed, storm, anchor) {
    followOcean(anchor || cam, cam);
    if (storm != null) setMood(!!storm);
    const t = elapsed || FX.time.value;
    for (let i = 0; i < lights.length; i++) {
      const m = lights[i];
      const pulse = 0.55 + 0.45 * Math.sin(t * (2.2 + (i % 5) * 0.4) + i);
      if (m.material?.color) m.material.color.setRGB(2.2 * pulse, 1.5 * pulse, 0.55 * pulse);
      m.visible = pulse > 0.28;
    }
    const live = new Set();
    const liveB = new Set();
    for (const s of ships || []) {
      if (!s?.alive || !s.pos) continue;
      live.add(s);
      const w = ensureWake(s);
      const yaw = s.yaw || 0;
      w.mesh.position.set(s.pos.x + Math.sin(yaw) * 42, 1.35, s.pos.z + Math.cos(yaw) * 42);
      w.mesh.rotation.z = -yaw;
      w.mesh.material.uniforms.uOp.value = 0.42 + 0.16 * Math.sin(t * 5.5);
      w.mesh.visible = true;
      const beamAlways = storm || true;
      if (beamAlways) {
        for (let k = 0; k < 2; k++) {
          const b = ensureBeam(s, k);
          liveB.add(b);
          const sweep = Math.sin(t * (0.35 + k * 0.12) + b.ph) * 0.95;
          b.mesh.position.set(s.pos.x, (s.pos.y || 16) + 18, s.pos.z);
          b.mesh.rotation.set(0.62 + Math.sin(t * 0.4 + k) * 0.14, yaw + sweep + k * 0.7, 0);
          const nearShip = cam.distanceTo(b.mesh.position) < 90;
          b.mesh.visible = !!storm && !nearShip;
          if (b.mesh.material.uniforms) {
            b.mesh.material.uniforms.uCam.value.copy(cam);
            b.mesh.material.uniforms.uOp.value = 0.16 + 0.06 * Math.sin(t * 3 + k);
          }
        }
      }
    }
    for (const w of wakes) if (!live.has(w.ship)) w.mesh.visible = false;
    for (const b of beams) if (!liveB.has(b)) b.mesh.visible = false;
    if (strip?.obj?.userData?.strobes) {
      const st = strip.obj.userData.strobes;
      strip.strobeT = (strip.strobeT || 0) + dt;
      for (let i = 0; i < st.length; i++) {
        const on = ((strip.strobeT * 9 + i) % st.length) < 1.15;
        st[i].visible = true;
        st[i].material.color.setRGB(on ? 4.6 : 0.28, on ? 4.2 : 0.24, on ? 3.4 : 0.18);
      }
      const beacon = strip.obj.userData.beacon;
      if (beacon) beacon.visible = Math.sin(t * 7) > 0;
    }
  }

  function addShowcaseIslands(cx, cz) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      const dist = 480 + (i % 3) * 220;
      const x = cx + Math.cos(a) * dist, z = cz + Math.sin(a) * dist;
      const radM = 90 + (i % 3) * 24;
      const ht = 158 + (i % 4) * 30;
      addKarstIsland(x, z, radM, ht, 6100 + i * 19, 0);
      islands[islands.length - 1].showcase = true;
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.12 + (i % 2) * 0.16;
      const dist = 1350 + (i % 4) * 420;
      addKarstIsland(cx + Math.cos(a) * dist, cz + Math.sin(a) * dist, 110 + (i % 4) * 32, 175 + (i % 5) * 35, 7200 + i * 23, 0);
    }
  }

  function setLifeVisible(on) { life.visible = !!on; }
  return { ocean, life, islands, addIslandLife, addShowcaseIslands, update, followOcean, clearLife, setMood, setFog, setHorizon, setBiome, setSkyTex, setGoldenHour, setCityDay, setCityNight, setLifeVisible };
}
