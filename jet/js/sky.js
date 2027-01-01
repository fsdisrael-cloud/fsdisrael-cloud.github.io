import { ATM, SKY_FRAGMENT } from "./cinema206.js?v=206";
// Time of day + weather: sky dome, sun/moon, stars, lights, fog, toon clouds, rain/snow, lightning.
import { FX } from "./tex.js?v=85a";
import * as THREE from "three";
import { PartBuilder, G, getGradientMap, outlineMaterial } from "./toon.js?v=68";
import { style, skyHueChunk } from "./surreal.js?v=203a";
import { createVolumetricClouds } from "./glworld.js?v=203a";

export const TIMES = ["dawn", "day", "dusk", "night"];
export const WEATHERS = ["clear", "cloudy", "rain", "fog", "snow", "storm"];

const TOD = {
      day: { elev: 16, az: 248, top: 0x0a2f78, hor: 0xb8d4ee, bot: 0x1a4a78, sun: 0xffc878, sunI: 2.55, hs: 0xd8ecf8, hg: 0x1a3a58, hI: 1.05, fog: 0xb8d4ee, tint: 0xffe2c0, cloud: 0xffe6c4, exp: 0.94, stars: 0 },
  dawn: { elev: 11, az: 85, top: 0x2a3a78, hor: 0xff9a62, bot: 0xffc090, sun: 0xffb070, sunI: 1.95, hs: 0xffd8c0, hg: 0x5a4a50, hI: 0.9, fog: 0xf0bc9c, tint: 0xffe2cc, cloud: 0xffd2bc, exp: 1.02, stars: 0.12 },
  dusk: { elev: 5, az: 252, top: 0x050814, hor: 0xff6e2c, bot: 0x0c1018, sun: 0xff9a48, sunI: 1.85, hs: 0x8aa0b8, hg: 0x1a1814, hI: 1.05, fog: 0x141820, tint: 0xc8b8a8, cloud: 0xc5ced8, exp: 0.98, stars: 0.35 },
  night: { elev: 22, az: 200, top: 0x040814, hor: 0x0c1730, bot: 0x050910, sun: 0x8aa0c0, sunI: 0.38, hs: 0x1a2838, hg: 0x080c12, hI: 0.28, fog: 0x0c1730, tint: 0x4a5564, cloud: 0x1a2430, exp: 0.64, stars: 1.0 },
};
const WX = {
  clear: { over: 0.0, near: 9000, far: 42000, clouds: 38, sunK: 1, rain: 0, snow: 0, lightning: false },
  cloudy: { over: 0.08, near: 9000, far: 40000, clouds: 28, sunK: 0.95, rain: 0, snow: 0, lightning: false },
  rain: { over: 0.12, near: 9000, far: 40000, clouds: 18, sunK: 0.88, rain: 0.32, snow: 0, lightning: false },
  fog: { over: 0.04, near: 9000, far: 40000, clouds: 12, sunK: 0.94, rain: 0, snow: 0, lightning: false },
  snow: { over: 0.05, near: 9000, far: 40000, clouds: 12, sunK: 0.94, rain: 0, snow: 0.28, lightning: false },
  storm: { over: 0.42, near: 7000, far: 28000, clouds: 26, sunK: 0.72, rain: 0.55, snow: 0, lightning: true },
};

function grey(c, amt, lum = null) {
  const l = lum ?? (0.3 * c.r + 0.59 * c.g + 0.11 * c.b);
  return c.clone().lerp(new THREE.Color(l, l, l * 1.04), amt);
}

// Psychedelic signature: shared uniforms (time + strength) used by the sky dome and the clouds.
export const psy = { uPsy: { value: 0 }, uPsyAmt: { value: 1 } };

function hemiSkyColor(T, k) { return new THREE.Color(T.hs).multiplyScalar(0.7 * k); }

export function createSky(scene, renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 8;
  sun.shadow.camera.far = 900;
  sun.shadow.camera.left = -90;
  sun.shadow.camera.right = 90;
  sun.shadow.camera.top = 90;
  sun.shadow.camera.bottom = -90;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  sun.shadow.camera.updateProjectionMatrix();
  const amb = new THREE.AmbientLight(0xffffff, 0.2);
  scene.add(hemi, sun, sun.target, amb);
  scene.fog = null;

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() },
      stars: { value: 0 }, night: { value: 0 }, over: { value: 0 }, flash: { value: 0 }, uCam: { value: new THREE.Vector3() }, uT: { value: 0 }, uSur: style.uSur, uTime: style.uTime, uPsy: psy.uPsy, uPsyAmt: psy.uPsyAmt,
      uSky: { value: (() => { const t = new THREE.DataTexture(new Uint8Array([120, 170, 220, 255]), 1, 1); t.needsUpdate = true; return t; })() }, uPhoto: { value: 0 },
      uBiome: { value: 0 }, uLava: { value: 0 }, uNeon: { value: 0 }, uSpace: { value: 0 },
      uFogC: { value: new THREE.Color(0xb8d4ee) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 top, hor, bot, sunCol, sunDir, uCam; uniform float stars, night, over, flash, uSur, uTime, uPsy, uPsyAmt, uT, uPhoto, uBiome, uLava, uNeon, uSpace;
      uniform sampler2D uSky; uniform vec3 uFogC;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm2(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
      ${skyHueChunk()}
      float hash(vec3 p){ p = fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        if (uPhoto > 0.5) {
          float uu = atan(d.z, d.x) * 0.15915494 + 0.5;
          float vv = asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5;
          float nearHor = 1.0 - smoothstep(0.0, 0.16, abs(d.y));
          vec3 photo = texture2D(uSky, vec2(uu, vv)).rgb;
          vec3 blur = photo;
          blur += texture2D(uSky, vec2(uu + 0.012, vv)).rgb;
          blur += texture2D(uSky, vec2(uu - 0.012, vv)).rgb;
          blur += texture2D(uSky, vec2(uu + 0.026, vv)).rgb;
          blur += texture2D(uSky, vec2(uu - 0.026, vv)).rgb;
          photo = mix(photo, blur * 0.2, min(1.0, nearHor * 1.2));
          float lum = dot(photo, vec3(0.30, 0.59, 0.11));
          photo *= mix(1.28, 1.04, smoothstep(0.08, 0.42, lum));
          photo += vec3(0.02, 0.022, 0.028) * (1.0 - smoothstep(0.05, 0.28, lum));
          vec3 horSample = texture2D(uSky, vec2(uu, 0.48)).rgb;
          horSample += texture2D(uSky, vec2(uu + 0.03, 0.48)).rgb;
          horSample += texture2D(uSky, vec2(uu - 0.03, 0.48)).rgb;
          horSample *= 0.3333;
          float horLum = dot(horSample, vec3(0.30, 0.59, 0.11));
          horSample *= mix(1.18, 1.02, smoothstep(0.08, 0.42, horLum));
          float horBeige = smoothstep(0.04, 0.16, horSample.r - horSample.b);
          horSample = mix(horSample, uFogC, horBeige);
          vec3 atmos = mix(uFogC, horSample, 0.34);
          float horizonBand = 1.0 - smoothstep(-0.04, 0.042, d.y);
          photo = mix(photo, atmos, horizonBand * 0.48);
          if (d.y < 0.0) photo = mix(atmos, mix(uFogC, atmos, 0.70), smoothstep(0.0, -0.16, d.y));
          float stormSky = 1.0 - smoothstep(0.10, 0.28, dot(uFogC, vec3(0.30, 0.59, 0.11)));
          float warmPx = smoothstep(0.03, 0.16, photo.r - photo.b);
          vec3 slatePx = vec3(0.06 + photo.b * 0.22, 0.09 + photo.g * 0.28, 0.14 + max(photo.b, photo.g) * 0.42);
          photo = mix(photo, mix(photo, slatePx, warmPx), stormSky);
          photo = mix(photo, mix(photo, uFogC, 0.35), stormSky * horizonBand);
          photo += vec3(0.85, 0.9, 1.0) * flash;
          gl_FragColor = vec4(photo, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          return;
        }
        vec3 col = h > 0.0 ? mix(hor, top, pow(smoothstep(0.0, 0.75, h), 0.8)) : mix(hor, bot, smoothstep(0.0, -0.25, h));
        float sdot = max(dot(d, normalize(sunDir)), 0.0);
        if (uSur < 0.5) {
          // realistic: Rayleigh-style gradient (pale near the horizon, deeper at the zenith), horizon haze, Mie forward glow
          float hh = max(h, 0.0);
          col = h > 0.0 ? mix(hor, top, pow(1.0 - exp(-hh * 3.6), 1.15)) : mix(hor, bot, smoothstep(0.0, -0.2, h));
          col *= 1.0 - 0.16 * pow(hh, 0.7) * (1.0 - over);
          float hz = exp(-abs(h) * 7.0);
          col = mix(col, hor * 1.04, hz * 0.16);
          float sunSide = pow(sdot, 3.0);
          col += sunCol * sunSide * hz * 0.38 * (1.0 - over * 0.7);
          float g = 0.78; float mie = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * sdot, 1.5);
          col += sunCol * mie * 0.022 * (1.0 - over * 0.85) * (0.35 + 0.65 * smoothstep(-0.05, 0.4, h));
          float hazeVol = exp(-abs(h) * 4.2) * (0.55 + 0.45 * fbm2(d.xz * 3.4 + uT * 0.02));
          col = mix(col, mix(hor, sunCol, 0.18) * 0.92, hazeVol * 0.12 * (1.0 - night));
          // b65: multi-band scattering - deep ozone blue at the zenith, warm golden low band on the sun side when the sun is low
          vec3 sd = normalize(sunDir);
          float lowSun = (1.0 - smoothstep(0.08, 0.55, sd.y)) * (1.0 - night);
          col = mix(col, col * vec3(0.72, 0.88, 1.22), smoothstep(0.22, 1.0, hh) * (1.0 - night) * 0.92);
          if (uBiome < 0.5) {
            col = mix(col, col * vec3(1.06, 0.94, 0.78), exp(-hh * 5.2) * 0.34);
            col += sunCol * vec3(1.0, 0.68, 0.32) * exp(-hh * 7.4) * 0.18;
          }
          if (uBiome > 0.5 && uBiome < 1.5) {
            col = mix(col, col * vec3(1.12, 0.92, 0.72), exp(-hh * 4.6) * 0.42);
            col += sunCol * vec3(1.0, 0.62, 0.28) * exp(-hh * 8.0) * 0.12;
          }
          float az = max(dot(normalize(d.xz + 1e-4), normalize(sd.xz + 1e-4)), 0.0);
          col += sunCol * vec3(1.0, 0.56, 0.26) * exp(-hh * 11.0) * pow(az, 2.2) * 0.16 * lowSun * (1.0 - over * 0.7);
          col = mix(col, col * vec3(1.06, 0.9, 1.08), exp(-hh * 5.0) * (1.0 - az) * lowSun * 0.35);
          // soft horizon haze line
          col = mix(col, mix(hor, sunCol, 0.38 * az) * 1.04, exp(-abs(h) * 9.5) * 0.48 * (1.0 - night * 0.7));
          // golden sun shafts radiating from the disc (slowly breathing)
          vec3 t1 = normalize(cross(sd, vec3(0.0, 1.0, 0.0001))); vec3 t2 = cross(sd, t1);
          float ra = atan(dot(d, t2), dot(d, t1));
          float rays = pow(0.5 + 0.5 * sin(ra * 19.0 + sin(ra * 5.0 + uT * 0.05) * 2.6), 3.0) * (0.6 + 0.4 * n2(vec2(ra * 6.0, uT * 0.1)));
          col += sunCol * vec3(1.0, 0.82, 0.55) * rays * pow(sdot, 12.0) * 0.078 * (1.0 - over * 0.8) * (0.35 + lowSun) * (1.0 - night);
          // b65: two layered cloud decks drifting with parallax (high cirrus streaks + a lower altocumulus bank)
          if (h > 0.0) {
            vec2 pl = d.xz / (h + 0.06);
            float fadeH = smoothstep(0.0, 0.16, h);
            vec2 q1 = pl * vec2(0.5, 1.6) + uCam.xz * 0.000015 + vec2(uT * 0.004, uT * 0.0015);
            float ci = smoothstep(0.48, 0.78, fbm2(q1 * 1.55 + fbm2(q1 * 0.85) * 0.9));
            vec2 q2 = pl * 1.35 + uCam.xz * 0.00006 + vec2(uT * 0.009, -uT * 0.004);
            float ac = smoothstep(0.50, 0.74, fbm2(q2 * 1.7 + 3.7));
            float cu = smoothstep(0.46, 0.70, fbm2(q2 * 2.4 + vec2(uT * 0.012, 1.7)));
            float sl = pow(sdot, 4.0);
            vec3 litC = mix(vec3(1.0), sunCol * 1.15, 0.35 + 0.5 * lowSun);
            vec3 shC = mix(hor, top, 0.28) * (0.92 + 0.08 * lowSun);
            vec3 cirC = mix(shC, litC, 0.65 + 0.35 * sl) + sunCol * sl * 0.45;
            vec3 accC = mix(shC * 0.92, litC, 0.35 + 0.5 * fbm2(q2 * 3.1) + sl * 0.3) + sunCol * pow(sdot, 12.0) * 0.6;
            if (night > 0.5) { cirC = vec3(0.07, 0.09, 0.12); accC = vec3(0.05, 0.065, 0.085); }
            float k = (1.0 - over * 0.6) * fadeH;
            // b66: volumetric shading - sample the bank a step toward the sun: thick parts darken underneath, edges facing the sun get a silver-gold lining
            float acS = smoothstep(0.55, 0.8, fbm2(q2 * 1.4 + 3.7 + normalize(sd.xz + 1e-4) * 0.09));
            float thick = smoothstep(0.0, 0.5, acS - ac * 0.4);
            accC *= 1.0 - 0.32 * thick * (1.0 - night);
            accC += sunCol * vec3(1.0, 0.80, 0.48) * clamp(ac - acS, 0.0, 1.0) * (1.15 + 1.35 * lowSun) * (1.0 - night);
            col = mix(col, cirC, ci * 0.10 * k);
            col = mix(col, accC, ac * 0.08 * k * (1.0 - smoothstep(0.35, 0.8, h)));
            col = mix(col, mix(shC * 0.88, litC, 0.42 + 0.4 * fbm2(q2 * 3.6) + sl * 0.28), cu * 0.06 * k * (1.0 - smoothstep(0.22, 0.62, h)));
            float bank = smoothstep(0.44, 0.72, fbm2(q2 * 0.7 + 9.1));
            col = mix(col, mix(shC, litC, 0.55), bank * 0.04 * k * (1.0 - smoothstep(0.2, 0.7, h)));
          }
        }
        if (night > 0.5) {
          float hzBand = exp(-abs(h) * 14.0);
          col = mix(col, vec3(0.028, 0.042, 0.092), hzBand * 0.62);
          col = max(col, vec3(0.010, 0.016, 0.038));
          if (uBiome > 4.5 && uBiome < 5.5) {
            col = mix(vec3(0.012, 0.018, 0.048), col, 0.42);
            col = mix(col, vec3(0.018, 0.028, 0.078), hzBand * 0.55);
            col += vec3(0.18, 0.08, 0.03) * hzBand * 0.10;
          }
        }
        if (over > 0.28) {
          col = mix(col, top * 1.18, smoothstep(0.03, 0.38, h) * 0.82);
          col = mix(col, hor, exp(-abs(h) * 18.0) * 0.7);
          col = mix(col, bot, smoothstep(0.0, -0.18, h) * 0.55);
        }
        // ---- psychedelic signature: slowly shifting iridescent gradient + aurora ribbons (sky only) ----
        {
          float ang = atan(d.z, d.x);
          vec3 rb = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + h * 0.9 + ang * 0.16 + uPsy * 0.022));
          float up = smoothstep(-0.1, 0.55, h);
          col = mix(col, col * (0.62 + 0.8 * rb), 0.42 * uPsyAmt * (0.35 + 0.65 * up));
          float w1 = sin(ang * 3.0 + uPsy * 0.09 + h * 5.0) * 0.5 + 0.5;
          float w2 = sin(ang * 5.0 - uPsy * 0.06 + h * 9.0 + sin(uPsy * 0.04) * 2.5) * 0.5 + 0.5;
          float band = pow(w1 * w2, 1.6) * smoothstep(0.02, 0.22, h) * (1.0 - smoothstep(0.5, 0.95, h));
          col += rb * band * 0.55 * uPsyAmt * (1.0 - over * 0.7);
        }
        float s = sdot;
        float disc = smoothstep(0.99885, 0.99955, s);
        float ring = smoothstep(0.9972, 0.9984, s) - disc;
        vec3 glow = sunCol * (pow(s, 8.0) * 0.32 + pow(s, 90.0) * 0.62 + pow(s, 520.0) * 1.35) * (1.0 - over * 0.75) * (night > 0.5 ? 0.18 : 1.0);
        col += glow;
        vec3 discCol = night > 0.5 ? vec3(0.78, 0.84, 0.95) : vec3(1.35, 1.18, 0.88);
        float discK = night > 0.5 ? 0.28 : 1.0;
        col = mix(col, discCol * 1.35, disc * discK * (1.0 - over));
        col += sunCol * pow(s, 180.0) * 0.55 * (1.0 - over) * (night > 0.5 ? 0.2 : 1.0);
        col = mix(col, vec3(0.08), ring * 0.6 * (1.0 - over) * step(0.5, uSur));
        if (stars > 0.0 && h > 0.0) {
          vec3 g = floor(d * 520.0);
          vec3 f = fract(d * 520.0) - 0.5;
          float r = hash(g);
          float st = step(0.9962, r) * smoothstep(0.22, 0.02, length(f)) * smoothstep(0.0, 0.22, h);
          col += vec3(st) * stars * (1.0 - over) * (0.55 + 0.45 * hash(g + 3.1));
        }
        col += vec3(0.8, 0.85, 1.0) * flash;
        if (uSur > 0.5) {
          col = ubuHue(col, sin(uTime * 0.12 + d.x * 1.5 + d.z) * 0.6);
          float sw = sin(d.x * 9.0 + uTime * 0.4) * sin(d.z * 7.0 - uTime * 0.3) * smoothstep(0.0, 0.5, h);
          col += vec3(0.08, 0.05, 0.1) * sw;
        }
        if (h > 0.02) {
          float dust = fbm2(d.xz * 4.2 + vec2(uT * 0.03, -uT * 0.018));
          col += sunCol * vec3(1.0, 0.62, 0.38) * dust * exp(-abs(h) * 3.4) * 0.10 * (1.0 - night);
          float aur = pow(0.5 + 0.5 * sin(atan(d.z, d.x) * 4.0 + uT * 0.18 + h * 8.0), 3.0);
          col += vec3(0.18, 0.85, 0.72) * aur * smoothstep(0.18, 0.55, h) * (1.0 - smoothstep(0.7, 0.95, h)) * 0.08 * (1.0 - over);
        }
        if (uLava > 0.5) {
          col = mix(col, col * vec3(1.18, 0.72, 0.48), 0.28);
          col += vec3(0.55, 0.16, 0.04) * exp(-abs(h) * 6.0) * 0.22;
        }
        if (uNeon > 0.5) {
          float city = exp(-abs(h) * 14.0);
          col += vec3(1.0, 0.42, 0.18) * city * 0.18;
          col += vec3(0.2, 0.85, 1.0) * city * 0.08 * (0.5 + 0.5 * sin(atan(d.z, d.x) * 18.0));
        }
        if (uSpace > 0.001) {
          col = mix(col, vec3(0.012, 0.01, 0.055), uSpace);
          float st = 0.0;
          if (h > 0.0) {
            vec3 g = floor(d * 640.0); vec3 f = fract(d * 640.0) - 0.5;
            st = step(0.994, hash(g)) * smoothstep(0.2, 0.02, length(f));
          }
          col += vec3(st) * uSpace * 1.1;
          col += vec3(0.18, 0.38, 0.72) * exp(-abs(h) * 18.0) * (1.0 - uSpace) * 0.0;
          col = mix(col, col + vec3(0.12, 0.28, 0.55) * exp(-abs(h) * 22.0), uSpace * 0.65);
        }
        col += (hash(d * 913.7) - 0.5) / 120.0;   // dither against banding
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  Object.assign(skyMat.uniforms, ATM);
  skyMat.fragmentShader = SKY_FRAGMENT;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), skyMat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  // Clouds: one merged geometry of puffy toon spheres (2 draw calls)
  const cloudMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: getGradientMap(), color: 0xffffff, emissive: 0x000000 });
  cloudMat.onBeforeCompile = (sh) => {
    sh.uniforms.uPsy = psy.uPsy; sh.uniforms.uPsyAmt = psy.uPsyAmt;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; uniform float uPsy, uPsyAmt;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += (0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + vWp.x * 0.00035 + vWp.y * 0.0009 + vWp.z * 0.0003 + uPsy * 0.035))) * 0.30 * uPsyAmt;");
  };
  const cloudOutline = outlineMaterial(0x51627e, 0.8);
  // build 16: realistic soft volumetric-looking clouds (fbm-eroded, sun-lit with silver lining) for the realistic style
  const cloudReal = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, vertexColors: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uCol: { value: new THREE.Color(1, 1, 1) }, uSunD: FX.sunDir, uSunC: FX.sunCol, uAmb: { value: new THREE.Color(0.55, 0.62, 0.75) }, uDark: { value: 0 } }]),
    vertexShader: `
      varying vec3 vWp; varying vec3 vN; varying vec3 vC;
      #include <fog_pars_vertex>
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0); vWp = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); vC = color;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec3 vWp; varying vec3 vN; varying vec3 vC;
      uniform vec3 uCol, uSunD, uSunC, uAmb; uniform float uDark;
      #include <fog_pars_fragment>
      float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){
        vec3 N = normalize(vN), V = normalize(cameraPosition - vWp), L = normalize(uSunD);
        float f = abs(dot(N, V));
        vec3 q = vWp * 0.011;
        float n = n3(q) * 0.55 + n3(q * 2.3 + 7.0) * 0.3 + n3(q * 5.1 + 3.0) * 0.15;
        float dens = smoothstep(0.12, 0.62, f * 0.95 + n * 0.62 - 0.3);
        float wrap = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
        float lit = pow(wrap, 1.35) * (0.55 + 0.45 * n);
        float under = smoothstep(-0.7, 0.5, N.y);
        vec3 base = uCol * vC;
        vec3 shade = mix(uAmb * 0.55, vec3(1.0), under) * mix(0.55, 1.0, uDark * 0.0 + 1.0 - uDark * 0.4);
        vec3 col = base * (shade * 0.62 + uSunC * 0.55 * lit);
        float silver = pow(1.0 - f, 3.0) * pow(max(dot(-V, L), 0.0), 3.0);
        col += uSunC * silver * 0.5;
        float nearF = smoothstep(25.0, 260.0, distance(cameraPosition, vWp));
        gl_FragColor = vec4(col, dens * 0.94 * nearF);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const volClouds = createVolumetricClouds(scene);
  let cloudGroup = volClouds.group; let CP = new Float32Array(0);
  function cloudDensityAt(p) { return volClouds.densityAt(p); }
  function buildClouds(count, center, half, dark, seed, fogBanks = 0) {
    volClouds.build(Math.max(count, 22) + Math.floor(fogBanks * 0.4), center, half, !!dark, seed);
    cloudGroup = volClouds.group;
  }

  // Rain (GPU-animated line segments)
  const RAIN_N = 2200, BOX = 180;
  const rainGeo = new THREE.BufferGeometry();
  const rp = new Float32Array(RAIN_N * 6), rEnd = new Float32Array(RAIN_N * 2);
  for (let i = 0; i < RAIN_N; i++) {
    const x = Math.random() * BOX, y = Math.random() * BOX, z = Math.random() * BOX;
    rp.set([x, y, z, x, y, z], i * 6); rEnd[i * 2] = 0; rEnd[i * 2 + 1] = 1;
  }
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  rainGeo.setAttribute("aEnd", new THREE.BufferAttribute(rEnd, 1));
  const rainMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color(0xcfe0ff) }, uOp: { value: 0.45 }, uLen: { value: 1 } },
    vertexShader: `
      attribute float aEnd; uniform float uTime, uLen; uniform vec3 uCam, uVel; varying float vA;
      void main(){
        vec3 p = position; float B = ${BOX.toFixed(1)};
        p.y -= uTime * 78.0; p.x += uTime * 22.0; p.z += uTime * 6.0;
        p = mod(p - uCam, B) - B * 0.5 + uCam;
        vec3 streak = vec3(-22.0, 78.0, -6.0) * 0.028 * uLen + uVel * 0.02;
        p += streak * aEnd;
        vA = 1.0 - aEnd * 0.6;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform vec3 uCol; uniform float uOp; varying float vA; void main(){ gl_FragColor = vec4(uCol, uOp * vA); }`,
  });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false; rain.visible = false;
  scene.add(rain);

  // Snow (GPU points)
  const SNOW_N = 1600;
  const sg = new THREE.BufferGeometry();
  const sp = new Float32Array(SNOW_N * 3);
  for (let i = 0; i < SNOW_N * 3; i++) sp[i] = Math.random() * BOX;
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const snowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uPx: { value: 4 } },
    vertexShader: `
      uniform float uTime, uPx; uniform vec3 uCam;
      void main(){
        vec3 p = position; float B = ${BOX.toFixed(1)};
        p.y -= uTime * 9.0; p.x += sin(uTime * 0.7 + position.y) * 3.0;
        p = mod(p - uCam, B) - B * 0.5 + uCam;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(uPx * 60.0 / -mv.z, 1.0, 14.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard; gl_FragColor = vec4(1.0, 1.0, 1.0, smoothstep(0.5, 0.3, d) * 0.9); }`,
  });
  const snow = new THREE.Points(sg, snowMat);
  snow.frustumCulled = false; snow.visible = false;
  scene.add(snow);

  let state = { time: "day", weather: "clear" };
  let flash = 0, nextBolt = 5, baseHemi = 1, baseSun = 1, baseAmb = 0.2;
  let terrainMats = [];
  let onThunder = null, onBolt = null;
  const t0 = performance.now();

  let lastArgs = null;
  function apply(time, weather, opts = {}) {
    lastArgs = [time, weather, opts];
    const { center = new THREE.Vector3(), half = 12000, seed = 1, terrain = [] } = opts;
    state = { time, weather };
    terrainMats = terrain;
    const T = TOD[time] || TOD.day, W = WX[weather] || WX.clear;
    const over = W.over;
    const top = new THREE.Color(T.top), hor = new THREE.Color(T.hor), bot = new THREE.Color(T.bot);
    const fogCol = new THREE.Color(T.hor);
    if (style.surreal) {
      const n = time === "night" ? 0.45 : 1;
      top.setHex(0xa98bff).multiplyScalar(n); hor.setHex(0xffc2ea).multiplyScalar(n); bot.setHex(0xc4fff0).multiplyScalar(n);
      fogCol.setHex(time === "night" ? 0x5a4a8a : 0xf6d8ff).lerp(new THREE.Color(0xd8d0e8), over * 0.4);
      if (weather === "fog") { hor.copy(fogCol); bot.copy(fogCol); }
    }
    const pl = opts.planet && opts.planet.top != null ? opts.planet : null, se = !pl && opts.season ? opts.season : null;
    const nK = time === "night" ? 0.72 : time === "dawn" || time === "dusk" ? 0.82 : 1;
    if (pl) {
      top.setHex(pl.top).multiplyScalar(nK); hor.setHex(pl.hor).multiplyScalar(nK); bot.setHex(pl.bot).multiplyScalar(nK);
      fogCol.setHex(pl.fog).multiplyScalar(nK);
      if (weather === "fog") { hor.copy(fogCol); bot.copy(fogCol); }
    }
    skyMat.uniforms.top.value.copy(top);
    skyMat.uniforms.hor.value.copy(hor);
    skyMat.uniforms.bot.value.copy(bot);
    skyMat.uniforms.sunCol.value.setHex(pl ? pl.sun : T.sun);
    skyMat.uniforms.stars.value = T.stars;
    skyMat.uniforms.night.value = time === "night" ? 1 : 0;
    skyMat.uniforms.over.value = over;
    psy.uPsyAmt.value = style.surreal ? (time === "night" ? 0.75 : 1) * (1 - over * 0.45) : 0;
    const el = THREE.MathUtils.degToRad(T.elev), az = THREE.MathUtils.degToRad(T.az);
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    skyMat.uniforms.sunDir.value.copy(dir);
    FX.sunDir.value.copy(dir); FX.sunCol.value.setHex(pl ? pl.sun : T.sun).multiplyScalar(Math.min(1.6, T.sunI * 0.55) * (1 - over * 0.85));
    sun.position.copy(dir).multiplyScalar(5000);
    sun.color.setHex(T.sun);
    baseSun = T.sunI * W.sunK;
    sun.intensity = baseSun;
    hemi.color.setHex(T.hs); hemi.groundColor.setHex(T.hg);
    baseHemi = T.hI * (0.75 + 0.25 * (1 - over));
    hemi.intensity = baseHemi;
    baseAmb = time === "night" ? 0.16 : 0.24;
    amb.intensity = baseAmb;
    scene.fog = null;
    renderer.toneMappingExposure = T.exp;
    renderer.setClearColor(fogCol);
    skyMat.uniforms.uFogC.value.copy(fogCol);
    const tint = new THREE.Color(style.surreal ? (time === "night" ? 0xb0a0e0 : 0xffffff) : T.tint);
    if (weather === "snow") tint.lerp(new THREE.Color(0xeef4ff), 0.12);
    if (se && se.snowOk) tint.multiplyScalar(1.0);   // b67b: winter tint itself is now [0.78, 0.83, 0.90]   // b67: less glowy snow, keep terrain contrast readable
    if (over > 0.4) tint.multiplyScalar(1 - over * 0.15);
    if (pl) tint.multiply(new THREE.Color(pl.tint[0], pl.tint[1], pl.tint[2]));
    else if (se && se.tint) tint.multiply(new THREE.Color(se.tint[0], se.tint[1], se.tint[2]));
    for (const m of terrain) m.color.copy(tint);
    const ct = new THREE.Color(style.surreal ? 0xffd6f4 : T.cloud);
    if (over > 0.5) ct.multiplyScalar(1 - (over - 0.5) * 0.6);
    if (pl) ct.setHex(pl.cloud).multiplyScalar(nK);
    cloudMat.color.copy(ct); cloudReal.uniforms.uCol.value.copy(ct); cloudReal.uniforms.uDark.value = over > 0.5 ? 1 : 0; cloudReal.uniforms.uAmb.value.copy(hemiSkyColor(T, nK));
    cloudMat.emissive.copy(ct).multiplyScalar(time === "night" ? 0.08 : 0.28);
    buildClouds(Math.max(W.clouds, 28), center, half, weather === "storm" || over > 0.35 || time === "dusk", seed, 14);
    rain.visible = W.rain > 0;
    rainMat.uniforms.uOp.value = weather === "storm" ? 0.42 : 0.16 + 0.1 * Math.min(1, W.rain - 0.5);
    rainMat.uniforms.uLen.value = weather === "storm" ? 1.55 : 1;
    rainMat.uniforms.uCol.value.setHex(weather === "storm" ? 0xc5dcff : time === "night" ? 0x8aa0d0 : 0xd8e4ff);
    snow.visible = W.snow > 0;
    nextBolt = 5.5 + Math.random() * 7.5;
    return { fogColor: fogCol, sunDir: dir };
  }

  function update(dt, camPos, camVel) {
    sky.position.copy(camPos); skyMat.uniforms.uCam.value.copy(camPos); skyMat.uniforms.uT.value += dt;
    volClouds.update(dt, camPos);
    volClouds.setStorm(state.weather === "storm" || state.time === "dusk");
    const t = (performance.now() - t0) / 1000;
    psy.uPsy.value = t; FX.time.value = t;
    rainMat.uniforms.uTime.value = t; rainMat.uniforms.uCam.value.copy(camPos);
    if (camVel) rainMat.uniforms.uVel.value.copy(camVel).multiplyScalar(-1);
    snowMat.uniforms.uTime.value = t; snowMat.uniforms.uCam.value.copy(camPos);
    sun.target.position.copy(camPos);
    sun.position.copy(skyMat.uniforms.sunDir.value).multiplyScalar(5000).add(camPos);
    if (WX[state.weather]?.lightning) {
      nextBolt -= dt;
      if (nextBolt <= 0) {
        flash = 0.62; nextBolt = state.weather === "storm" ? 6.4 + Math.random() * 8.5 : 12 + Math.random() * 14;
        try { onBolt?.(camPos); } catch { /* ignore */ }
        const delay = 0.35 + Math.random() * 1.9;
        setTimeout(() => onThunder?.(), delay * 1000);
      }
    }
    if (flash > 0) {
      flash = Math.max(0, flash - dt * 1.05);
      const f = flash * flash;
      skyMat.uniforms.flash.value = f * 0.42;
      hemi.intensity = baseHemi + f * 1.15;
      amb.intensity = baseAmb + f * 0.55;
    } else if (skyMat.uniforms.flash.value) {
      skyMat.uniforms.flash.value = 0; hemi.intensity = baseHemi; amb.intensity = baseAmb;
    }
  }

  function cinema(night, storm) {
    const dir = ATM.aSun.value;
    skyMat.uniforms.sunDir.value.copy(dir);
    FX.sunDir.value.copy(dir);
    sun.position.copy(sky.position).addScaledVector(dir, 5000);
    sun.target.position.copy(sky.position);
    sun.color.setHex(night ? 0x9bb8ff : storm ? 0xb8c4d0 : 0xffe2b8);
    sun.intensity = night ? 0.65 : storm ? 1.1 : 3.5;
    hemi.color.setHex(night ? 0x7896d8 : 0xb9dcff);
    hemi.groundColor.setHex(night ? 0x182033 : 0x6b6250);
    hemi.intensity = night ? 0.40 : 0.85;
    amb.intensity = night ? 0.16 : 0.12;
    baseSun = sun.intensity; baseHemi = hemi.intensity; baseAmb = amb.intensity;
    volClouds.group.visible = false;
  }
  return {
    cinema, apply, update, state: () => state, cloudDensityAt, cloudAt: (i) => CP.length > i * 6 ? [CP[i * 6], CP[i * 6 + 1], CP[i * 6 + 2]] : null, cloudColor: () => cloudReal.uniforms.uCol.value,
    setPhotoSky(tex) {
      if (tex) {
        tex.mapping = THREE.EquirectangularReflectionMapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        skyMat.uniforms.uSky.value = tex;
        skyMat.uniforms.uPhoto.value = 1;
        scene.background = null;
        sky.visible = true;
      } else {
        skyMat.uniforms.uPhoto.value = 0;
        sky.visible = true;
        scene.background = null;
      }
      volClouds.group.visible = !tex || state.weather === "storm";
    },
    reapply() { if (lastArgs) apply(...lastArgs); },
    setThunderHandler(fn) { onThunder = fn; },
    setBoltHandler(fn) { onBolt = fn; },
    forceFlash() { flash = 1; skyMat.uniforms.flash.value = 0.85; },
    isNight: () => state.time === "night",
    applyBiome(b) {
      if (!b) return;
      skyMat.uniforms.top.value.setHex(b.top);
      skyMat.uniforms.hor.value.setHex(b.hor);
      skyMat.uniforms.bot.value.setHex(b.bot);
      skyMat.uniforms.sunCol.value.setHex(b.sun);
      skyMat.uniforms.night.value = b.night ? 1 : 0;
      skyMat.uniforms.stars.value = b.night ? 0.9 : 0;
      skyMat.uniforms.uBiome.value = ["tropical", "desert", "arctic", "night", "volcanic", "city", "oasis"].indexOf(b.id);
      skyMat.uniforms.uLava.value = b.lava || 0;
      skyMat.uniforms.uNeon.value = b.neon || 0;
      renderer.setClearColor(b.fog);
      skyMat.uniforms.uFogC.value.setHex(b.fog);
      sun.color.setHex(b.sun);
      FX.sunCol.value.setHex(b.sun).multiplyScalar(1.35);
    },
    setSpace(k) { skyMat.uniforms.uSpace.value = Math.max(0, Math.min(1, k || 0)); skyMat.uniforms.stars.value = Math.max(skyMat.uniforms.stars.value, k || 0); },
    setLandingClear(v) { volClouds.setLandingClear?.(v); },
  };
}
