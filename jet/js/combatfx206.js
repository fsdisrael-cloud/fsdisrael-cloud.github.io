import * as THREE from "three";

// V 2.06 combat effects. Fixed pools keep the cost bounded on iPhone.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const rand = (a, b) => a + Math.random() * (b - a);

function noiseTexture() {
  const N = 128, data = new Uint8Array(N * N * 4);
  let seed = 9173;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let ch = 0; ch < 4; ch++) {
    const acc = new Float32Array(N * N);
    let amp = 0.55, total = 0;
    for (let o = 0; o < 4; o++) {
      const cells = 4 << o;
      const grid = new Float32Array(cells * cells);
      for (let i = 0; i < grid.length; i++) grid[i] = rnd();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / N * cells, fy = y / N * cells;
        const ix = Math.floor(fx), iy = Math.floor(fy);
        let u = fx - ix, v = fy - iy;
        u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const x1 = (ix + 1) % cells, y1 = (iy + 1) % cells;
        const a = grid[iy * cells + ix], b = grid[iy * cells + x1];
        const c = grid[y1 * cells + ix], d = grid[y1 * cells + x1];
        acc[y * N + x] += amp * ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v);
      }
      total += amp; amp *= 0.52;
    }
    for (let i = 0; i < N * N; i++) data[i * 4 + ch] = Math.round(clamp((acc[i] / total - 0.5) * 1.65 + 0.5) * 255);
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

const VERT = `
attribute vec3 iA;
attribute vec3 iB;
attribute vec4 iP;
attribute vec4 iC;
varying vec2 vUv;
varying vec4 vP;
varying vec4 vC;
varying float vDepth;
void main() {
  vUv = position.xy;
  vP = iP; vC = iC;
  vec4 mv;
  float kind = iP.w;
  if (kind > 1.5 && kind < 2.5) {
    // Camera-facing streak from tail (iB) to head (iA).
    vec4 a = modelViewMatrix * vec4(iA, 1.0);
    vec4 b = modelViewMatrix * vec4(iB, 1.0);
    if (b.z > -1.0 && a.z < -1.0) b = mix(a, b, (-1.0 - a.z) / (b.z - a.z));
    float along = position.y * 0.5 + 0.5;
    mv = mix(b, a, along);
    vec4 ca = projectionMatrix * a, cb = projectionMatrix * b;
    vec2 sa = ca.xy / max(0.001, ca.w), sb = cb.xy / max(0.001, cb.w);
    sa.x *= projectionMatrix[1][1] / projectionMatrix[0][0];
    sb.x *= projectionMatrix[1][1] / projectionMatrix[0][0];
    vec2 d = sa - sb;
    d = length(d) > 0.00001 ? normalize(d) : vec2(0.0, 1.0);
    float depth = max(0.5, -mv.z);
    float w = max(iP.x, depth * 0.0048);
    mv.xy += vec2(-d.y, d.x) * position.x * w * (0.35 + 0.65 * along);
  } else {
    mv = modelViewMatrix * vec4(iA, 1.0);
    float depth = max(0.0, -mv.z);
    float size = iP.x;
    if (kind < 0.5) size = max(size, depth * 0.0092);
    else size = max(size, depth * (kind > 2.5 && kind < 3.5 ? 0.0 : 0.0045));
    float ang = kind < 0.5 ? iP.z * 6.283185 + iC.w * 0.32 : (kind > 2.5 && kind < 3.5 ? iP.z : iP.z * 6.283185);
    vec2 q = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * position.xy;
    mv.xy += q * size;
  }
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

const SMOKE_FRAG = `
uniform sampler2D uNoise;
uniform float uNight;
uniform vec3 uFog;
uniform float uFogDensity;
varying vec2 vUv;
varying vec4 vP;
varying vec4 vC;
varying float vDepth;
void main() {
  float age = vC.w;
  float seed = vP.z;
  vec2 uv = vUv;
  vec2 off = vec2(seed * 7.13, seed * 3.71);
  vec4 n1 = texture2D(uNoise, uv * 0.34 + off + vec2(age * 0.025, -age * 0.035));
  vec4 n2 = texture2D(uNoise, uv * 0.71 - off.yx + vec2(-age * 0.04, age * 0.02));
  vec2 warp = uv + (n1.rg - 0.5) * (0.30 + 0.25 * clamp(age / 4.0, 0.0, 1.0));
  float r = length(warp);
  float billow = n1.r * 0.58 + n2.g * 0.28 + n2.b * 0.14;
  float body = 1.0 - smoothstep(0.30, 0.98, r + (0.5 - billow) * 0.95);
  float erosion = clamp(age / 5.5, 0.0, 1.0);
  body *= smoothstep(0.10 + erosion * 0.32, 0.50 + erosion * 0.30, billow + body * 0.48);
  body *= 1.0 - smoothstep(0.78, 1.0, length(uv));
  float nearFade = smoothstep(8.0, 28.0, vDepth);
  float a = clamp(body * vP.y * nearFade, 0.0, 0.94);
  if (a < 0.003) discard;

  // Approximate a lit, self-shadowed volume from the billboard normal and noise.
  vec3 nrm = vec3(warp, sqrt(max(0.05, 1.0 - min(1.0, dot(warp, warp)))));
  float light = clamp(0.62 + dot(normalize(nrm), normalize(vec3(-0.35, 0.65, 0.68))) * 0.30, 0.0, 1.0);
  float detail = 0.76 + 0.34 * billow;
  vec4 nl = texture2D(uNoise, (uv + vec2(-0.10, 0.13)) * 0.34 + off + vec2(age * 0.025, -age * 0.035));
  float relief = clamp((n1.r - nl.r) * 2.8, -0.35, 0.35);
  vec3 col = vC.rgb * (0.43 + 0.65 * light + relief) * (0.65 + 0.55 * billow);
  col *= mix(1.0, 0.43, uNight);
  // Warm light from the rocket motor on freshly emitted smoke.
  float hot = exp(-age * 15.0);
  col += vec3(1.0, 0.43, 0.10) * hot * 0.65;
  float fog = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
  col = mix(col, uFog, clamp(fog, 0.0, 0.75));
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const GLOW_FRAG = `
uniform sampler2D uNoise;
varying vec2 vUv;
varying vec4 vP;
varying vec4 vC;
varying float vDepth;
void main() {
  float kind = vP.w;
  float r = length(vUv);
  float a = 0.0;
  vec3 col = vC.rgb;
  if (kind > 1.5 && kind < 2.5) {
    float across = abs(vUv.x);
    float along = vUv.y * 0.5 + 0.5;
    float core = exp(-across * across * 13.0);
    float halo = exp(-across * across * 3.2) * 0.38;
    float ends = smoothstep(0.0, 0.55, along) * (1.0 - smoothstep(0.88, 1.0, along));
    a = (core + halo) * ends;
    col = mix(col, vec3(1.0, 0.93, 0.72), core * along * 0.65);
  } else if (kind > 2.5 && kind < 3.5) {
    float ang = atan(vUv.y, vUv.x);
    float rays = pow(abs(cos(ang * 2.5)), 9.0);
    float star = exp(-r * (5.5 - 3.3 * rays)) * (1.0 - smoothstep(0.65, 1.0, r));
    float core = exp(-r * r * 18.0);
    a = star * 0.72 + core * 0.65;
    col = mix(col, vec3(1.0, 0.88, 0.60), core * 0.65);
  } else if (kind > 3.5) {
    vec4 n = texture2D(uNoise, vUv * 0.38 + vec2(vP.z * 5.1, vP.z * 2.3 - vC.w * 0.15));
    float f = 1.0 - smoothstep(0.05, 1.0, r + (0.5 - n.r) * 0.85);
    a = f * f;
    col = mix(col, vec3(1.0, 0.88, 0.58), clamp(f * (1.0 - vC.w) * 0.8, 0.0, 1.0));
  } else {
    float core = exp(-r * r * 16.0);
    float halo = exp(-r * r * 4.5) * 0.42;
    a = (core + halo) * (1.0 - smoothstep(0.75, 1.0, r));
    col = mix(col, vec3(1.0, 0.94, 0.78), core * 0.65);
  }
  a *= vP.y * smoothstep(2.0, 9.0, vDepth);
  if (a < 0.002) discard;
  gl_FragColor = vec4(col * 1.65, clamp(a, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createCombatFx(scene) {
  const mobile = !!window.__touchDev;
  const MAX_S = mobile ? 1100 : 1600;
  const MAX_G = mobile ? 520 : 800;
  const noise = noiseTexture();
  const uniforms = {
    uNoise: { value: noise }, uNight: { value: 0 },
    uFog: { value: new THREE.Color(0.5, 0.6, 0.7) }, uFogDensity: { value: 0 }
  };

  function batch(name, cap, additive) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3));
    g.setIndex([0,1,2, 0,2,3]);
    const attrs = {};
    for (const [k, n] of [["iA",3],["iB",3],["iP",4],["iC",4]]) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, a); attrs[k] = a;
    }
    g.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({
      uniforms, vertexShader: VERT, fragmentShader: additive ? GLOW_FRAG : SMOKE_FRAG,
      transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = name; mesh.frustumCulled = false;
    mesh.renderOrder = additive ? 9 : 8;
    mesh.visible = false;
    scene.add(mesh);
    return { g, mesh, attrs, cap, n: 0 };
  }
  const sb = batch("combat206-smoke", MAX_S, false);
  const gb = batch("combat206-glow", MAX_G + 260, true);

  const pool = n => Array.from({ length: n }, () => ({
    alive: false, x:0, y:0, z:0, vx:0, vy:0, vz:0,
    t:0, life:1, s0:1, s1:1, a:1, seed:0, shade:1,
    r:1, g:1, b:1, drag:0, grav:0, kind:0,
    attach:null, lx:0, ly:0, lz:0, depth:0
  }));
  const smoke = pool(MAX_S), glow = pool(MAX_G);
  let si = 0, gi = 0, time = 0;
  let source = null;
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), col = new THREE.Color();

  function take(list, isSmoke) {
    // Ring allocation: oldest particles are replaced first if the pool is full.
    const idx = isSmoke ? si : gi;
    if (isSmoke) si = (si + 1) % list.length; else gi = (gi + 1) % list.length;
    return list[idx];
  }

  function spawn(isSmoke, x, y, z, vx, vy, vz, s0, s1, life, a, color, kind = 0, drag = 0.5, grav = 0) {
    const p = take(isSmoke ? smoke : glow, isSmoke);
    p.alive = true; p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.t = 0; p.life = life; p.s0 = s0; p.s1 = s1; p.a = a;
    p.seed = Math.random(); p.kind = kind; p.drag = drag; p.grav = grav;
    p.attach = null;
    col.setHex(color);
    p.r = col.r; p.g = col.g; p.b = col.b;
    return p;
  }

  function put(b, ax, ay, az, bx, by, bz, size, alpha, seed, kind, r, g, bl, extra) {
    if (b.n >= b.cap || alpha <= 0.001) return;
    const i = b.n++, A = b.attrs;
    A.iA.array[i*3] = ax; A.iA.array[i*3+1] = ay; A.iA.array[i*3+2] = az;
    A.iB.array[i*3] = bx; A.iB.array[i*3+1] = by; A.iB.array[i*3+2] = bz;
    A.iP.array[i*4] = size; A.iP.array[i*4+1] = alpha; A.iP.array[i*4+2] = seed; A.iP.array[i*4+3] = kind;
    A.iC.array[i*4] = r; A.iC.array[i*4+1] = g; A.iC.array[i*4+2] = bl; A.iC.array[i*4+3] = extra;
  }

  function emitSmoke(x, y, z, age, seed, enemy = false) {
    const ph = age * 8.0 + seed;
    const swirl = enemy ? 0.65 : 1;
    const light = Math.random();
    const color = light < 0.50 ? 0xf4f2ed : light < 0.82 ? 0xd5d5d2 : 0xaaaeb0;
    spawn(true, x + Math.cos(ph) * 0.22, y + Math.sin(ph) * 0.22, z,
      0.22 + Math.cos(ph) * 0.38 * swirl + rand(-0.14, 0.14),
      rand(0.34, 0.92),
      0.14 + Math.sin(ph) * 0.38 * swirl + rand(-0.14, 0.14),
      (enemy ? 0.55 : 0.78) * rand(0.94, 1.08),
      (enemy ? 2.6 : 4.4) * rand(0.94, 1.08),
      (enemy ? 1.85 : 2.55) * rand(0.94, 1.08),
      enemy ? 0.18 : rand(0.28, 0.40), color, 0, 0.08, -0.02);
  }

  function launch(r) {
    if (!r.fxLast) r.fxLast = new THREE.Vector3();
    r.fxLast.copy(r.p);
    r.fxCarry = 0;
    r.fxSeed = Math.random() * 6.28;
    r.fxActive = true;
    for (let i = 0; i < 5; i++) {
      spawn(true, r.p.x + rand(-0.5,0.5), r.p.y + rand(-0.4,0.4), r.p.z + rand(-0.5,0.5),
        rand(-3,3), rand(0.2,2.2), rand(-3,3),
        rand(0.45,0.72), rand(1.6,2.4), rand(0.85,1.35), 0.16, 0xe8e6e0, 0, 1.4, -0.15);
    }
    spawn(false, r.p.x, r.p.y, r.p.z, 0, 0, 0, 2.4, 3.4, 0.12, 0.95, 0xffc078, 1);
  }

  function trail(r, enemy = false) {
    if (!r.fxLast) {
      r.fxLast = new THREE.Vector3().copy(r.p);
      r.fxCarry = 0; r.fxSeed = Math.random() * 6.28;
    }
    const from = r.fxLast, to = r.p;
    const d = from.distanceTo(to);
    if (d > 400) { from.copy(to); return; }
    const age = r.age || 0;
    // Soft overlapping smoke puffs plus the ribbon: expand, then fade.
    const spacing = enemy ? 4.2 : 2.8;
    let carry = (r.fxCarry || 0) + d;
    if (d > 0.0001) {
      let used = spacing - (r.fxCarry || 0);
      let count = 0;
      while (used <= d && count < 80) {
        const f = used / d;
        emitSmoke(from.x + (to.x-from.x)*f, from.y + (to.y-from.y)*f, from.z + (to.z-from.z)*f, age, r.fxSeed, enemy);
        used += spacing; count++;
      }
      carry = carry % spacing;
    }
    r.fxCarry = carry;
    from.copy(to);
  }

  function muzzle(plane, lx, ly, lz, color = 0xffb347) {
    if (!plane) return;
    const p = spawn(false, 0, 0, 0, 0, 0, 0, rand(0.78,0.92), rand(0.95,1.12), 0.085, 1.0, color, 3, 0, 0);
    p.attach = plane; p.lx = lx; p.ly = ly; p.lz = lz;
    p.seed = rand(-0.5, 0.5);
  }

  function impact(p, strength = 1, vel = null) {
    const n = Math.round(5 + 3 * strength);
    spawn(false, p.x,p.y,p.z, 0,0,0, 3.2*strength, 5.2*strength, 0.10, 1, 0xffd28a, 1);
    spawn(false, p.x,p.y,p.z, 0,2,0, 1.8*strength, 4.4*strength, 0.22, 0.8, 0xff8a2a, 4, 1.5, 0);
    for (let i=0;i<n;i++) {
      tmp.set(rand(-1,1), rand(-0.5,1), rand(-1,1)).normalize().multiplyScalar(rand(35,95));
      if (vel) tmp.addScaledVector(vel, 0.35);
      spawn(false,p.x,p.y,p.z,tmp.x,tmp.y,tmp.z,rand(0.22,0.42),0.08,rand(0.22,0.52),1,
        i%3===0 ? 0xfff0bd : 0xffa238,2,1.2,48);
    }
    if (Math.random() < 0.55) {
      spawn(true,p.x,p.y,p.z,rand(-2,2),rand(2,5),rand(-2,2),1.4,5.5,rand(0.65,1.1),0.36,0x77736e,0,1.0,-0.5);
    }
  }

  let lastBlast = -10;
  const lastBlastPos = new THREE.Vector3(1e9,1e9,1e9);
  function blast(p, size, big) {
    // A single missile kill triggers several existing explosion layers at once.
    // Add one coherent extra layer instead of multiplying every layer.
    if (time - lastBlast < 0.08 && lastBlastPos.distanceToSquared(p) < 2500) return;
    lastBlast = time; lastBlastPos.copy(p);
    const s = clamp(size, 6, 100);
    spawn(false,p.x,p.y,p.z,0,0,0,s*0.65,s*1.45,0.16,0.95,0xffd9a0,1);
    const nf = mobile ? 7 : 10;
    for (let i=0;i<nf;i++) {
      tmp.set(rand(-1,1),rand(-0.4,1),rand(-1,1)).normalize().multiplyScalar(s*rand(0.5,1.8));
      spawn(false,p.x+tmp.x*0.08,p.y+tmp.y*0.08,p.z+tmp.z*0.08,tmp.x,tmp.y+s*0.25,tmp.z,
        s*rand(0.28,0.45),s*rand(0.75,1.15),rand(0.35,0.75),0.78,i%2?0xff8c24:0xffb347,4,2.4,-4);
    }
    const ns = mobile ? 10 : 16;
    for (let i=0;i<ns;i++) {
      tmp.set(rand(-1,1),rand(-0.3,1),rand(-1,1)).normalize().multiplyScalar(s*rand(2.0,4.8));
      spawn(false,p.x,p.y,p.z,tmp.x,tmp.y,tmp.z,clamp(s*0.018,0.3,1.1),0.12,rand(0.45,1.05),1,
        i%3?0xff9d32:0xffe2a0,2,0.8,38);
    }
    const nm = big >= 1 ? (mobile ? 5 : 7) : 2;
    for (let i=0;i<nm;i++) {
      spawn(true,p.x+rand(-0.3,0.3)*s,p.y+rand(-0.1,0.3)*s,p.z+rand(-0.3,0.3)*s,
        rand(-0.6,0.6)*s,rand(0.25,0.8)*s,rand(-0.6,0.6)*s,
        s*rand(0.30,0.45),s*rand(1.0,1.45),rand(2.2,3.6),0.52,
        i%3===0?0xd8c8b0:i%3===1?0xe4d6c4:0xeee4d6,0,1.25,-1.2);
    }
  }

  function step(list, dt) {
    for (let i=0;i<list.length;i++) {
      const p=list[i]; if(!p.alive) continue;
      p.t += dt;
      if(p.t>=p.life){p.alive=false;p.attach=null;continue;}
      const dr=Math.exp(-p.drag*dt);
      p.vx*=dr;p.vy=p.vy*dr-p.grav*dt;p.vz*=dr;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    }
  }
  function update(dt) {
    if (!(dt > 0)) return;
    time += dt;
    step(smoke,dt); step(glow,dt);
  }

  const sorted = [];
  function prepare(cam, level) {
    sb.n=0; gb.n=0;
    uniforms.uNight.value = level?.time === "night" ? 1 : 0;
    if (scene.fog) {
      uniforms.uFog.value.copy(scene.fog.color);
      uniforms.uFogDensity.value = scene.fog.density || 0;
    } else uniforms.uFogDensity.value=0;
    sorted.length=0;
    const cp=cam.position;
    for(let i=0;i<smoke.length;i++){
      const p=smoke[i]; if(!p.alive)continue;
      const dx=p.x-cp.x,dy=p.y-cp.y,dz=p.z-cp.z;
      p.depth=dx*dx+dy*dy+dz*dz;
      sorted.push(p);
    }
    sorted.sort((a,b)=>b.depth-a.depth);
    for(const p of sorted){
      const k=p.t/p.life;
      const grow=1-Math.exp(-k*2.6);
      const size=p.s0+(p.s1-p.s0)*(grow/0.926);
      const fadeIn=clamp(p.t/0.12+0.18);
      const fade=Math.pow(1-k,1.55);
      const ageShade=1-0.16*Math.sin(Math.PI*Math.min(1,k*1.4));
      put(sb,p.x,p.y,p.z,0,0,0,size,p.a*fadeIn*fade,p.seed,0,p.r*ageShade,p.g*ageShade,p.b*ageShade,p.t);
    }

    if(source){
      const {rockets,missiles,bullets}=source;
      for(let pass=0;pass<2;pass++){
        const list=pass===0?rockets:missiles;
        for(const r of list){
          if(!r.active||!r.o.visible)continue;
          const d=r.p.distanceTo(cp);
          const flick=0.90+0.07*Math.sin(time*71+r.fxSeed||0)+0.05*Math.sin(time*113+1.7);
          tmp.copy(r.v).normalize();
          tmp2.copy(r.p).addScaledVector(tmp,-1.8);
          const custom=pass===0 && source.style && source.style.kind!=="std";
          col.setHex(custom?source.style.fx:pass===1?0xff7b35:0xffa044);
          const base=pass===0?2.4:1.15;
          put(gb,tmp2.x,tmp2.y,tmp2.z,0,0,0,Math.max(base,d*(pass===0?0.0062:0.0034))*flick,pass===0?0.82:0.55,0.2,1,col.r,col.g,col.b,0);
          const tailLen=pass===0?8.2:2.6;
          const tx=tmp2.x-tmp.x*tailLen,ty=tmp2.y-tmp.y*tailLen,tz=tmp2.z-tmp.z*tailLen;
          put(gb,tmp2.x,tmp2.y,tmp2.z,tx,ty,tz,pass===0?1.05:0.42,pass===0?0.88:0.48,0,2,col.r,col.g,col.b,0);
        }
      }
      const custom=source.style && source.style.kind!=="std";
      for(const b of bullets){
        if(b.enemy||b.ally)continue;
        const sp=b.v.length()||1;
        const traveled=b.fxTravel==null?30:b.fxTravel;
        const len=Math.min(b.laser?42:36,Math.max(8,traveled));
        const inv=len/sp;
        col.setHex(custom?source.style.fx:b.laser?0x65dfff:0xff9d24);
        put(gb,b.p.x,b.p.y,b.p.z,b.p.x-b.v.x*inv,b.p.y-b.v.y*inv,b.p.z-b.v.z*inv,
          b.laser?1.35:1.45,1.0,0,2,col.r,col.g,col.b,0);
      }
    }

    for(let i=0;i<glow.length;i++){
      const p=glow[i];if(!p.alive)continue;
      const k=p.t/p.life;
      let x=p.x,y=p.y,z=p.z;
      if(p.attach){
        if(!p.attach.visible||!p.attach.parent)continue;
        tmp.set(p.lx,p.ly,p.lz).applyMatrix4(p.attach.matrixWorld);
        x=tmp.x;y=tmp.y;z=tmp.z;
      }
      const size=p.s0+(p.s1-p.s0)*k;
      const a=p.a*(p.kind===3?(1-k*k):Math.pow(1-k,1.25));
      if(p.kind===2){
        put(gb,x,y,z,x-p.vx*0.055,y-p.vy*0.055,z-p.vz*0.055,size,a,p.seed,2,p.r,p.g,p.b,k);
      }else{
        put(gb,x,y,z,0,0,0,size,a,p.seed,p.kind,p.r,p.g,p.b,p.kind===4?k:p.t);
      }
    }
    for(const b of [sb,gb]){
      b.g.instanceCount=b.n;
      b.mesh.visible=b.n>0;
      if(b.n>0)for(const key in b.attrs){
        const at=b.attrs[key];
        at.clearUpdateRanges?.();
        at.addUpdateRange?.(0,b.n*at.itemSize);
        at.needsUpdate=true;
      }
    }
  }

  function clear(){
    for(const p of smoke){p.alive=false;p.attach=null;}
    for(const p of glow){p.alive=false;p.attach=null;}
    sb.n=gb.n=0;sb.g.instanceCount=gb.g.instanceCount=0;
    sb.mesh.visible=gb.mesh.visible=false;
    lastBlast=-10;
  }

  return {
    bind(s){source=s;}, launch,trail,muzzle,impact,blast,update,prepare,clear,
    state(){return {smoke:smoke.reduce((n,p)=>n+(p.alive?1:0),0),glow:glow.reduce((n,p)=>n+(p.alive?1:0),0),tracers:source?source.bullets.filter(b=>!b.enemy&&!b.ally).length:0};}
  };
}
