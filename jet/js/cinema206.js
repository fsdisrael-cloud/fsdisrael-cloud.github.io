import * as THREE from "three";
export const ATM = {
 aSun:{value:new THREE.Vector3(-0.72,0.50,-0.48).normalize()},
 aNight:{value:0}, aStorm:{value:0}, aTime:{value:0}, aCity:{value:0}
};
export const ATM_GLSL = "\nuniform vec3 aSun; uniform float aNight, aStorm, aTime, aCity;\nfloat ah(vec2 p){ vec3 p3=fract(vec3(p.xyx)*0.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }\nfloat an(vec2 p){ vec2 i=floor(p),f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(ah(i),ah(i+vec2(1,0)),u.x),mix(ah(i+vec2(0,1)),ah(i+vec2(1,1)),u.x),u.y); }\nfloat af(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){s+=a*an(p);p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(7.1,3.7);a*=0.5;} return s; }\nfloat af3(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<3;i++){s+=a*an(p);p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(7.1,3.7);a*=0.5;} return s; }\nvec3 aHorizon(vec3 d){\n  vec2 a=normalize(d.xz+vec2(0.00001)), b=normalize(aSun.xz);\n  float s=max(dot(a,b),0.0);\n  vec3 day=mix(vec3(0.25,0.46,0.64),vec3(0.72,0.57,0.38),pow(s,5.0)*0.65);\n  day=mix(day,vec3(0.48,0.64,0.76),aCity*0.35);\n  day=mix(day,vec3(0.16,0.20,0.25),aStorm);\n  vec3 nt=mix(vec3(0.018,0.035,0.075),vec3(0.055,0.065,0.12),pow(s,4.0));\n  return mix(day,nt,aNight);\n}\nvec3 aSky(vec3 d){\n  float h=max(d.y,0.0);\n  vec3 hor=aHorizon(d);\n  vec3 zen=mix(vec3(0.012,0.085,0.30),vec3(0.018,0.10,0.32),aCity);\n  zen=mix(zen,vec3(0.055,0.075,0.105),aStorm);\n  zen=mix(zen,vec3(0.003,0.008,0.028),aNight);\n  vec3 c=mix(hor,zen,1.0-exp(-h*10.0));\n  float s=max(dot(d,aSun),0.0);\n  c+=mix(vec3(1.0,0.62,0.28),vec3(0.08,0.12,0.22),aNight)*(pow(s,12.0)*0.20+pow(s,90.0)*0.38)*(1.0-aStorm*0.8);\n  return c;\n}\nfloat aCloud(vec2 p){\n  vec2 q=p+vec2(aTime*0.006,aTime*0.002);\n  float w=af3(q*0.55+3.2);\n  return af(q+vec2(w*0.9,w*0.5));\n}\n";
export const SKY_FRAGMENT = ATM_GLSL + "\nvarying vec3 vDir;\nuniform float uSpace, flash;\nvoid main(){\n  vec3 d=normalize(vDir);\n  vec3 c=aSky(d);\n  float s=max(dot(d,aSun),0.0);\n  float disc=smoothstep(0.99935,0.99965,s);\n  c+=mix(vec3(5.0,4.0,2.6),vec3(0.65,0.75,1.0),aNight)*disc*(1.0-aStorm);\n  if(aNight>0.5 && d.y>0.0){\n    vec2 sp=vec2(atan(d.z,d.x),asin(d.y))*420.0;\n    float st=step(0.996,ah(floor(sp)))*smoothstep(0.03,0.2,d.y);\n    c+=vec3(st)*0.65;\n  }\n  if(d.y>0.002){\n    vec2 cp=d.xz/(d.y+0.10);\n    float cir=af3(vec2(cp.x*0.65+cp.y*0.25,cp.y*2.8)+vec2(aTime*0.004,8.0));\n    float ca=smoothstep(0.50,0.74,cir)*smoothstep(0.015,0.12,d.y)*0.20;\n    vec3 cirC=mix(vec3(0.95,0.91,0.83),vec3(0.035,0.05,0.09),aNight);\n    c=mix(c,cirC,ca);\n\n    vec2 p2=d.xz/(d.y+0.055)*0.72+vec2(21.0,4.0);\n    float n2=aCloud(p2);\n    float cov=mix(0.575,0.36,aStorm);\n    float a2=smoothstep(cov,cov+0.13,n2)*smoothstep(0.003,0.035,d.y);\n    vec3 lowC=mix(vec3(0.62,0.70,0.76),vec3(0.025,0.038,0.07),aNight);\n    c=mix(c,mix(lowC,aHorizon(d),0.48),a2*0.45);\n\n    vec2 p=d.xz/(d.y+0.075)*1.05;\n    float n=aCloud(p);\n    float density=smoothstep(cov-0.025,cov+0.16,n);\n    vec2 ld=normalize(aSun.xz)*0.075;\n    float ns=aCloud(p+ld);\n    float light=clamp(0.60+(n-ns)*5.5,0.0,1.0);\n    vec3 shade=mix(vec3(0.30,0.40,0.51),vec3(0.13,0.16,0.21),aStorm);\n    vec3 lit=mix(vec3(1.18,1.10,0.96),vec3(0.30,0.33,0.37),aStorm);\n    lit+=vec3(0.35,0.23,0.10)*pow(s,6.0);\n    vec3 cc=mix(shade,lit,light);\n    cc=mix(cc,mix(vec3(0.012,0.020,0.043),vec3(0.055,0.070,0.12),light),aNight);\n    float fade=smoothstep(0.004,0.065,d.y);\n    cc=mix(aHorizon(d),cc,0.30+0.70*smoothstep(0.01,0.16,d.y));\n    c=mix(c,cc,density*fade*0.94);\n  }\n  c+=vec3(flash);\n  c=mix(c,vec3(0.005,0.008,0.02),uSpace);\n  c+=(ah(gl_FragCoord.xy)-0.5)/255.0;\n  gl_FragColor=vec4(c,1.0);\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}\n";
export const OCEAN_FRAGMENT = ATM_GLSL + "\nuniform float uTime,uStorm,uNeon,uIslandN;\nuniform vec3 uCam,uDeep,uShallow;\nuniform vec3 uIslands[32];\nvarying vec3 vWP;\nvec2 grad(vec2 p){\n  float e=0.12;\n  float h=an(p);\n  return vec2(an(p+vec2(e,0.0))-h,an(p+vec2(0.0,e))-h)/e;\n}\nvoid main(){\n  vec2 xz=vWP.xz;\n  vec3 toCam=uCam-vWP;\n  float dist=length(toCam);\n  vec3 V=normalize(toCam);\n  float t=uTime;\n  float nearK=1.0-smoothstep(250.0,2600.0,dist);\n  float midK=1.0-smoothstep(1500.0,7500.0,dist);\n  mat2 r1=mat2(0.8,-0.6,0.6,0.8);\n  mat2 r2=mat2(0.36,0.93,-0.93,0.36);\n  vec2 g=vec2(0.0);\n  g+=grad(xz*0.018+vec2(t*0.10,-t*0.07))*0.065;\n  g+=r1*grad(r1*xz*0.047+vec2(-t*0.16,t*0.12))*0.075*(0.45+0.55*midK);\n  g+=r2*grad(r2*xz*0.115+vec2(t*0.28,t*0.19))*0.065*(0.25+0.75*midK);\n  g+=grad(r1*xz*0.29-vec2(t*0.42,-t*0.31))*0.045*nearK;\n  g+=r2*grad(xz*0.72+vec2(-t*0.55,t*0.48))*0.025*nearK;\n  float broad=af3(xz*0.0022+vec2(t*0.006,0.0));\n  vec3 N=normalize(vec3(-g.x*0.72,1.0,-g.y*0.72));\n  float shallow=0.0, foam=0.0;\n  float irregular=(an(xz*0.025)-0.5)*0.20+(an(xz*0.09)-0.5)*0.07;\n  for(int i=0;i<32;i++){\n    if(float(i)>=uIslandN) break;\n    vec2 delta=xz-uIslands[i].xy;\n    float rad=max(uIslands[i].z,18.0);\n    if(abs(delta.x)>rad*3.2 || abs(delta.y)>rad*3.2) continue;\n    float ang=atan(delta.y,delta.x);\n    float d=length(delta)/rad+irregular+0.07*sin(ang*3.0+float(i))+0.04*sin(ang*5.0-float(i)*2.0);\n    shallow=max(shallow,1.0-smoothstep(0.72,2.65,d));\n    float lace=an(xz*0.16+vec2(t*0.12,-t*0.08))*0.65+an(xz*0.43-t*0.15)*0.35;\n    float edge=1.0-smoothstep(0.80,1.02,d);\n    float surf=0.5+0.5*sin(d*24.0-t*1.65+an(xz*0.035)*5.0);\n    float band=(1.0-smoothstep(0.95,1.40,d))*smoothstep(0.65,0.82,d);\n    float f=edge*0.65+band*smoothstep(0.68,0.98,surf)*0.48;\n    foam=max(foam,f*smoothstep(0.30,0.72,lace));\n  }\n  vec3 body=mix(vec3(0.003,0.045,0.105),vec3(0.006,0.115,0.185),smoothstep(0.22,0.72,broad)*0.75);\n  body=mix(body,vec3(0.012,0.30,0.32),smoothstep(0.0,0.65,shallow));\n  body=mix(body,vec3(0.035,0.48,0.40),smoothstep(0.55,1.0,shallow)*0.8);\n  body=mix(body,mix(vec3(0.008,0.035,0.065),vec3(0.015,0.075,0.10),broad),aCity*0.65);\n  body=mix(body,vec3(0.012,0.025,0.038),aStorm);\n  body=mix(body,body*vec3(0.10,0.16,0.28)+vec3(0.001,0.004,0.012),aNight);\n  float ndv=max(dot(N,V),0.0);\n  float fres=0.025+0.975*pow(1.0-ndv,5.0);\n  vec3 R=reflect(-V,N); R.y=abs(R.y);\n  vec3 col=mix(body,aSky(R),clamp(fres*0.95+0.035,0.0,0.88));\n  vec3 H=normalize(aSun+V);\n  float nh=max(dot(N,H),0.0);\n  float spec=pow(nh,1400.0)*1.8+pow(nh,180.0)*0.10;\n  float sparkle=an(xz*0.85+vec2(t*0.8,-t*0.6));\n  spec*=mix(0.65,1.35,sparkle);\n  col+=mix(vec3(1.0,0.82,0.55),vec3(0.20,0.28,0.45),aNight)*min(spec,1.6)*smoothstep(0.35,0.75,sparkle)*(1.0-aStorm*0.85);\n  float caps=smoothstep(0.76,0.88,an(r1*xz*0.085+vec2(t*0.18,t*0.1))*0.7+an(xz*0.31-t*0.2)*0.3);\n  foam=max(foam,caps*0.16*nearK+aStorm*caps*0.35);\n  col=mix(col,mix(vec3(0.78,0.86,0.83),vec3(0.06,0.09,0.14),aNight),clamp(foam,0.0,0.78));\n  vec3 ray=-V;\n  float haze=1.0-exp(-pow(dist/6200.0,1.65));\n  haze=max(haze,smoothstep(9000.0,19000.0,dist));\n  col=mix(col,aHorizon(ray),clamp(haze,0.0,1.0));\n  gl_FragColor=vec4(col,1.0);\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}\n";
const surfaceCode = {"rock":"\n    vec3 p=vAW;\n    float large=af3(p.xz*0.018+p.y*0.012);\n    float streak=af3(vec2((p.x+p.z)*0.075,p.y*0.009));\n    float fine=an(vec2((p.x-p.z)*0.32,p.y*0.12));\n    float strata=0.5+0.5*sin(p.y*0.16+large*7.0+streak*3.0);\n    vec3 lime=mix(vec3(0.12,0.105,0.080),vec3(0.38,0.32,0.23),smoothstep(0.18,0.75,streak));\n    lime*=0.76+0.18*strata+0.16*fine;\n    float up=abs(normalize(vAN).y);\n    float veg=smoothstep(0.36,0.53,large*0.55+up*0.48+af3(p.xz*0.07+p.y*0.035)*0.25);\n    veg=max(veg,smoothstep(0.48,0.78,up)*0.85);\n    float wet=1.0-smoothstep(1.0,7.0,p.y);\n    vec3 leaves=mix(vec3(0.018,0.055,0.018),vec3(0.075,0.16,0.035),af3(p.xz*0.16+p.y*0.11));\n    diffuseColor.rgb=mix(lime,leaves,veg*0.88);\n    diffuseColor.rgb*=1.0-wet*0.55;\n    aHeight=streak*2.8+fine*0.45+strata*0.65;\n","leaf":"\n    float l1=af3(vAW.xz*0.12+vAW.y*0.09);\n    float l2=an(vAW.xz*0.65+vAW.y*0.43);\n    diffuseColor.rgb=mix(vec3(0.015,0.045,0.016),vec3(0.085,0.17,0.038),smoothstep(0.15,0.8,l1))*(0.72+0.45*l2);\n    aHeight=l1*2.0+l2*0.5;\n","terrain":"\n    vec3 p=vAW;\n    float n=af3(p.xz*0.009);\n    float f=an(p.xz*0.12);\n    vec3 base=mix(vec3(0.035,0.085,0.025),vec3(0.12,0.17,0.055),n);\n    float rocky=1.0-smoothstep(0.55,0.85,abs(normalize(vAN).y));\n    base=mix(base,vec3(0.24,0.22,0.17)*(0.7+0.5*f),rocky);\n    base=mix(vec3(0.48,0.40,0.26),base,smoothstep(1.0,6.0,p.y));\n    if(aCity>0.5){\n      vec2 q=p.xz-aCenter;\n      vec2 cell=abs(mod(q+43.0,86.0)-43.0);\n      float road=1.0-smoothstep(7.0,9.0,min(abs(cell.x-43.0),abs(cell.y-43.0)));\n      base=mix(vec3(0.20,0.21,0.16)*(0.8+0.3*f),vec3(0.045,0.050,0.055),road);\n      float park=smoothstep(0.62,0.68,n);\n      base=mix(base,vec3(0.055,0.12,0.035),park*(1.0-road));\n    }\n    diffuseColor.rgb=base*(0.85+0.25*f);\n    aHeight=f*0.8+n*2.0;\n","city":"\n    vec3 p=vAW;\n    vec3 nn=abs(normalize(vAN));\n    float side=step(nn.y,0.65);\n    float u=nn.x>nn.z?p.z:p.x;\n    vec2 grid=vec2(u/4.2,p.y/3.8);\n    vec2 id=floor(grid);\n    vec2 f=fract(grid);\n    float aa=clamp(fwidth(grid.x)+fwidth(grid.y),0.0,1.0);\n    float wx=smoothstep(0.10,0.16+aa*0.2,f.x)*(1.0-smoothstep(0.84-aa*0.2,0.90,f.x));\n    float wy=smoothstep(0.16,0.22+aa*0.2,f.y)*(1.0-smoothstep(0.78-aa*0.2,0.84,f.y));\n    float win=mix(wx*wy,0.48,smoothstep(0.45,1.0,aa))*side;\n    float seed=ah(floor(p.xz/70.0));\n    float rnd=ah(id+vec2(seed*91.0,floor(aTint*97.0)));\n    float bv=ah(vec2(floor((p.x-aCenter.x+43.0)/86.0),floor((p.z-aCenter.y+43.0)/86.0)));\n    float tone=fract(bv*7.13+aTint*1.7); vec3 facade=mix(vec3(0.48,0.39,0.28),vec3(0.20,0.25,0.28),smoothstep(0.25,0.75,tone)); facade=mix(facade,vec3(0.40,0.23,0.15),step(0.84,tone));\n    vec3 glass=mix(vec3(0.015,0.055,0.085),vec3(0.08,0.25,0.34),rnd*0.40+0.45*an(vec2(p.y*0.018,bv*20.0)));\n    glass=mix(glass,vec3(0.16,0.12,0.075),step(0.72,bv)*0.55);\n    glass=mix(glass,glass*1.6+vec3(0.04,0.035,0.02),step(0.82,rnd));\n    vec3 roof=mix(vec3(0.16,0.17,0.16),vec3(0.30,0.27,0.22),bv)*(0.85+0.2*an(p.xz*0.3));\n    diffuseColor.rgb=mix(roof,mix(facade,glass,win),side);\n    aCityWin=win;\n    aCityLit=step(0.68,rnd)*(0.45+0.55*ah(id+17.0));\n    aHeight=win*0.12;\n","jet":"\n    vec3 p=vAL;\n    vec2 panel=vec2(abs(p.x)/1.35,(p.z+9.0)/1.65);\n    vec2 ed=abs(fract(panel-0.5)-0.5);\n    vec2 fw=max(fwidth(panel),vec2(0.002));\n    vec2 lines=1.0-smoothstep(vec2(0.008),vec2(0.008)+fw*1.3,ed);\n    float seam=max(lines.x,lines.y);\n    float panelVar=ah(floor(panel));\n    float camo=smoothstep(0.48,0.53,an(vec2(abs(p.x)*0.65+3.0,p.z*0.38)));\n    vec3 paint=mix(vec3(0.055,0.078,0.105),vec3(0.125,0.155,0.185),camo);\n    paint*=0.94+panelVar*0.10;\n    paint*=1.0-seam*0.48;\n    float soot=smoothstep(4.6,6.6,p.z)*(1.0-smoothstep(1.5,2.1,abs(p.x)));\n    paint=mix(paint,vec3(0.10,0.105,0.11),soot*0.65);\n    diffuseColor.rgb=paint;\n    aHeight=-seam*0.012;\n"};
export const extraU = { aCenter: { value: new THREE.Vector2() } };
export function patchSurface(m, kind = "plain", tint = 0) {
  if (!m || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return;
  if (m.userData.cinemaKind === kind) return;
  m.userData.cinemaKind = kind;
  const prev = m.onBeforeCompile;
  const prevKey = m.customProgramCacheKey ? m.customProgramCacheKey() : "";
  const code = surfaceCode[kind] || "";
  m.onBeforeCompile = (sh, r) => {
    if (prev && kind === "plain") prev.call(m, sh, r);
    Object.assign(sh.uniforms, ATM, extraU);
    sh.uniforms.aTint = { value: tint };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAW; varying vec3 vAN; varying vec3 vAL;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAL=position; vec4 aLocal=vec4(position,1.0); vec3 aNormal=normal;\n#ifdef USE_INSTANCING\naLocal=instanceMatrix*aLocal; aNormal=mat3(instanceMatrix)*aNormal;\n#endif\nvAW=(modelMatrix*aLocal).xyz; vAN=normalize(mat3(modelMatrix)*aNormal);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAW; varying vec3 vAN; varying vec3 vAL; uniform float aTint; uniform vec2 aCenter;\n" + ATM_GLSL)
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat aHeight=0.0; float aCityWin=0.0; float aCityLit=0.0;\n" + code);
    if (code) {
      const strength = kind === "jet" || kind === "city" ? "1.0" : "0.65";
      sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>",
        "vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition);\n" +
        "vec3 rr1=cross(sy,normal), rr2=cross(normal,sx);\n" +
        "float det=dot(sx,rr1);\n" +
        "vec3 gradient=sign(det)*(dFdx(aHeight)*rr1+dFdy(aHeight)*rr2);\n" +
        "normal=normalize(abs(det)*normal-" + strength + "*gradient);\n");
    }
    if (kind === "city") {
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(0.72,0.20,aCityWin);")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=mix(0.08,0.65,aCityWin);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=aNight*aCityWin*aCityLit*mix(vec3(1.0,0.55,0.20),vec3(0.45,0.70,1.0),step(0.8,aTint)*0.65)*0.85;");
    }
    sh.fragmentShader = sh.fragmentShader.replace("#include <fog_fragment>", "");
    if (kind === "jet") {
      sh.fragmentShader = sh.fragmentShader.replace("#include <tonemapping_fragment>",
        "gl_FragColor.rgb *= 0.62;\n#include <tonemapping_fragment>");
    }
    if (kind !== "jet") {
      sh.fragmentShader = sh.fragmentShader.replace("#include <tonemapping_fragment>",
        "vec3 aRay=vAW-cameraPosition; float aDist=length(aRay);\n" +
        "float aFog=1.0-exp(-pow(aDist/6200.0,1.65));\n" +
        "aFog=max(aFog,smoothstep(9000.0,19000.0,aDist));\n" +
        "gl_FragColor.rgb=mix(gl_FragColor.rgb,aHorizon(aRay/max(aDist,0.001)),clamp(aFog,0.0,1.0));\n" +
        "#include <tonemapping_fragment>");
    }
  };
  m.customProgramCacheKey = () => "cinema206-" + kind + "-" + (kind === "plain" ? prevKey : "");
  m.needsUpdate = true;
}

function makeEnv(renderer, night) {
  const s = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...ATM, aNight: { value: night ? 1 : 0 } },
    vertexShader: "varying vec3 vD; void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: ATM_GLSL + [
      "varying vec3 vD;",
      "void main(){",
      "vec3 d=normalize(vD); vec3 c=aSky(d);",
      "if(d.y<0.0)c=mix(aHorizon(d),mix(vec3(0.015,0.09,0.12),vec3(0.003,0.008,0.018),aNight),smoothstep(0.0,0.25,-d.y));",
      "float sun=max(dot(d,aSun),0.0);",
      "c+=vec3(8.0,6.5,4.5)*pow(sun,180.0)*(1.0-aNight*0.8);",
      "float strip=exp(-pow((d.y-0.65)*9.0,2.0))*smoothstep(-0.2,0.6,d.z);",
      "c+=vec3(1.5,1.45,1.35)*strip*(1.0-aNight*0.75);",
      "float strip2=exp(-pow((d.x+0.65)*8.0,2.0))*smoothstep(0.0,0.3,d.y);",
      "c+=vec3(0.65,0.85,1.2)*strip2*(1.0-aNight*0.6);",
      "gl_FragColor=vec4(c,1.0);",
      "}"
    ].join("\n")
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(20,48,24),mat);
  s.add(mesh);
  const pm=new THREE.PMREMGenerator(renderer);
  const rt=pm.fromScene(s,0.025);
  pm.dispose();mesh.geometry.dispose();mat.dispose();
  return rt.texture;
}

function glowTexture(){
  const c=document.createElement("canvas");c.width=c.height=64;
  const g=c.getContext("2d");
  const gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,"rgba(255,255,255,1)");
  gr.addColorStop(0.18,"rgba(255,240,210,0.75)");
  gr.addColorStop(0.45,"rgba(255,160,70,0.22)");
  gr.addColorStop(1,"rgba(255,120,40,0)");
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

export function createCinemaVisuals({scene,renderer,sky,worldFx}){
  const envs={};
  let lastLevel=null,lastTerrain=null,lastPlane=null,lastEnv=null;
  let power=0.5,trailK=0,flareK=0;
  const tex=glowTexture();
  const exhaust=new THREE.Group();exhaust.name="cinema-exhaust";
  const glows=[];
  for(const side of [-1,1]){
    // Open tapered plume extending backwards (+Z).
    const geo=new THREE.CylinderGeometry(0.10,0.42,1,24,12,true);
    geo.translate(0,0.5,0);
    geo.rotateX(Math.PI/2);
    const m=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
      uniforms:{uPower:{value:0.5},uTime:ATM.aTime},
      vertexShader:"varying float vZ;varying vec3 vN;varying vec3 vV;void main(){vZ=position.z;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
      fragmentShader:[
        "uniform float uPower,uTime;varying float vZ;varying vec3 vN;varying vec3 vV;",
        "void main(){",
        "float z=clamp(vZ,0.0,1.0);float facing=abs(dot(normalize(vN),normalize(vV)));",
        "float diamonds=0.72+0.28*cos(z*38.0-uTime*3.0);",
        "float heat=0.94+0.06*sin(uTime*47.0+z*21.0)*sin(uTime*31.0-z*13.0);",
        "vec3 c=mix(vec3(0.35,0.62,1.0),vec3(1.0,0.38,0.08),smoothstep(0.08,0.65,z));",
        "c=mix(c,vec3(1.0,0.92,0.75),(1.0-smoothstep(0.0,0.30,z))*facing);",
        "float a=pow(facing,1.4)*(1.0-smoothstep(0.15,1.0,z))*diamonds*heat;",
        "gl_FragColor=vec4(c*a*(0.22+uPower*0.42),1.0);",
        "#include <tonemapping_fragment>",
        "#include <colorspace_fragment>",
        "}"
      ].join("\n")
    });
    const plume=new THREE.Mesh(geo,m);plume.position.set(side*0.9,-0.02,6.82);plume.frustumCulled=false;exhaust.add(plume);
    const core=new THREE.Mesh(new THREE.CircleGeometry(0.43,32),new THREE.MeshBasicMaterial({color:new THREE.Color(0.95,0.48,0.16),side:THREE.DoubleSide,toneMapped:false}));
    core.position.set(side*0.9,-0.02,6.84);core.visible=false;exhaust.add(core);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xffa552,transparent:true,opacity:0.65,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
    sp.position.set(side*0.9,-0.02,7.15);sp.scale.setScalar(1.8);exhaust.add(sp);glows.push(sp);
  }

  const SEG=42,trails=[];
  for(let side=0;side<2;side++){
    const geo=new THREE.BufferGeometry();
    const arr=new Float32Array(SEG*2*3),uv=new Float32Array(SEG*2*2),idx=[];
    for(let i=0;i<SEG;i++){
      uv[i*4]=i/(SEG-1);uv[i*4+1]=0;uv[i*4+2]=i/(SEG-1);uv[i*4+3]=1;
      if(i<SEG-1){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
    geo.setAttribute("position",new THREE.BufferAttribute(arr,3));
    geo.setAttribute("uv",new THREE.BufferAttribute(uv,2));geo.setIndex(idx);
    const mat=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uA:{value:0},uT:ATM.aTime},
      vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader:"uniform float uA,uT;varying vec2 vUv;void main(){float edge=1.0-abs(vUv.y*2.0-1.0);float wisp=0.78+0.22*sin(vUv.x*23.0-uT*7.0+vUv.y*3.0)*sin(vUv.x*11.0+uT*3.0);float a=uA*wisp*smoothstep(0.0,1.0,edge)*pow(1.0-vUv.x,1.5)*smoothstep(0.0,0.04,vUv.x);gl_FragColor=vec4(0.88,0.94,1.0,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"
    });
    const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh);
    trails.push({mesh,hist:[]});
  }

  function dressPlane(plane,env){
    const u=plane.userData,bodies=new Set(u.bodyMeshes||[]),seen=new Set();
    plane.traverse(o=>{
      if(!o.isMesh||!o.material)return;
      for(const m of (Array.isArray(o.material)?o.material:[o.material])){
        if(!m||seen.has(m)||!(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial))continue;
        seen.add(m);
        let inCanopy=false;
        for(let q=o;q;q=q.parent)if(q===u.canopy)inCanopy=true;
        m.envMap=env;
        if(inCanopy&&(m.transparent||m.userData.cinemaCanopy)){
          m.userData.cinemaCanopy=true;
          m.color.setHex(0xd9a02c);m.metalness=0.65;m.roughness=0.16;
          m.transparent=false;m.opacity=1;m.envMapIntensity=1.65;
          if(m.clearcoat!=null){m.clearcoat=1;m.clearcoatRoughness=0.06;}
          patchSurface(m,"plain");
        }else if(bodies.has(o)&&!m.transparent){
          if(m.isMeshPhysicalMaterial||m.userData.cinemaPaint){
            m.userData.cinemaPaint=true;
            m.map=null;m.normalMap=null;m.bumpMap=null;m.roughnessMap=null;
            m.vertexColors=false;m.color.setHex(0xffffff);
            m.metalness=0.38;m.roughness=0.40;m.envMapIntensity=0.65;
            if(m.emissive)m.emissive.setHex(0);
            if(m.clearcoat!=null){m.clearcoat=0.25;m.clearcoatRoughness=0.28;}
            patchSurface(m,"jet");
          }else{
            m.envMapIntensity=1.2;
            if(!m.userData.cinemaNozzle){
              m.userData.cinemaNozzle=true;
              if(m.color.getHex()===0x2a3038)m.color.setHex(0x343a40);
            }
            patchSurface(m,"plain");
          }
        }else m.envMapIntensity=1.1;
        m.needsUpdate=true;
      }
    });
    // Give control surfaces the same satin titanium finish.
    for(const o of bodies){
      const m=o.material;
      if(m&&!Array.isArray(m)&&m.userData.stealthTint&&!m.userData.cinemaPaint&&o.geometry?.type==="BufferGeometry"){
        m.userData.cinemaPaint=true;m.map=null;m.vertexColors=false;m.color.setHex(0xffffff);
        m.metalness=0.48;m.roughness=0.36;m.emissive?.setHex(0);patchSurface(m,"jet");
      }
    }
    plane.traverse(o=>{
      const m=o.material;
      if(o.isMesh&&m&&!Array.isArray(m)&&m.userData.cinemaControl){
        m.map=null;m.vertexColors=false;m.color.setHex(0xffffff);
        m.metalness=0.48;m.roughness=0.38;m.envMap=env;m.envMapIntensity=0.85;
        m.emissive?.setHex(0);patchSurface(m,"jet");m.needsUpdate=true;
      }
    });
    exhaust.parent?.remove(exhaust);plane.add(exhaust);
  }

  function scan(level,terrain,sceneDress,env){
    const biome=level?.biome80?.id;
    const terrainMats=new Set(terrain?.materials||[]);
    const done=new Set();
    const visit=o=>{
      if(!o.isMesh||!o.material)return;
      for(const m of (Array.isArray(o.material)?o.material:[o.material])){
        if(!m||done.has(m))continue;done.add(m);
        if(!m.isMeshStandardMaterial&&!m.isMeshLambertMaterial&&!m.isMeshPhongMaterial)continue;
        let kind=o.userData.cinemaSurface||"plain";
        if(terrainMats.has(m)&&(biome==="tropical"||biome==="city"))kind="terrain";
        if(o.userData.cinemaBuilding)kind="city";
        if(kind==="rock"||kind==="leaf"||kind==="terrain"){
          m.emissive?.setHex(0);m.roughness=0.88;m.metalness=0;
        }
        if(kind==="city")m.emissive?.setHex(0);
        m.envMap=env;
        patchSurface(m,kind,m.userData.cinemaTint||0);
        m.needsUpdate=true;
      }
    };
    for(const root of [worldFx.life,sceneDress?.root,terrain?.detail,terrain?.far])root?.traverse(visit);
  }

  const tip=new THREE.Vector3(),dir=new THREE.Vector3(),viewV=new THREE.Vector3(),sideV=new THREE.Vector3();
  function update(dt,c){
    const {plane,player,level,terrain,sceneDress,camera,throttle=0.6,crashing=false,craft="jet",view="chase"}=c;
    const night=level?.time==="night",storm=level?.weather==="storm";
    ATM.aNight.value=night?1:0;ATM.aStorm.value=storm?1:0;
    ATM.aCity.value=level?.biome80?.id==="city"?1:0;
    ATM.aTime.value+=Math.max(0,dt);
    if(!c.title&&level&&(level.biome80?.id==="city"||level.biome80?.id==="oasis"))worldFx.setLifeVisible?.(false);
    const key=night?"night":"day";
    if(!envs[key])envs[key]=makeEnv(renderer,night);
    const env=envs[key];
    scene.environment=env;
    if(terrain?.center)extraU.aCenter.value.set(terrain.center.x,terrain.center.z);
    sky.cinema?.(night,storm);
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=night?1.15:storm?0.95:0.94;
    if(level!==lastLevel||terrain!==lastTerrain||env!==lastEnv||c.force){
      lastLevel=level;lastTerrain=terrain;lastEnv=env;
      scan(level,terrain,sceneDress,env);lastPlane=null;
    }
    if(plane&&craft==="jet"&&plane!==lastPlane){dressPlane(plane,env);lastPlane=plane;}
    if(plane&&craft!=="jet")exhaust.visible=false;

    const live=!!(plane&&player&&craft==="jet"&&!crashing&&plane.visible&&view!=="cockpit");
    exhaust.visible=live;
    const maneuver=player?Math.min(1,Math.abs(player.bank||0)/1.1):0;
    const target=Math.min(1.25,0.12+throttle*0.72+maneuver*0.25+(c.boost?0.25:0));
    const flare=c.boost?1:0;
    flareK+=(flare-flareK)*(1-Math.exp(-Math.max(dt,0)*(flare>flareK?8.0:2.8)));
    power+=(target-power)*(1-Math.exp(-Math.max(dt,0)*(target>power?6.5:3.4)));
    if(live){
      plane.userData.flame.visible=false;plane.userData.core.visible=false;
      for(const o of plane.children){if(o.isSprite)o.visible=false;}
      for(const o of exhaust.children){
        if(o.isMesh&&o.material.isShaderMaterial){
          o.scale.set(0.62+power*0.22+flareK*0.04,0.62+power*0.22+flareK*0.04,1.0+power*2.4+flareK*0.65);
          o.material.uniforms.uPower.value=power;
        }
      }
      for(const sp of glows){sp.material.opacity=0.25+power*0.35+flareK*0.08;sp.scale.setScalar(0.75+power*0.35+flareK*0.12);}
    }
    const hard=live?Math.max(THREE.MathUtils.smoothstep(Math.abs(player.bank||0),0.22,0.72),THREE.MathUtils.smoothstep(Math.abs(player.pitch||0),0.25,0.65)*0.65)*THREE.MathUtils.smoothstep(player.speed||0,80,150):0;
    trailK+=(hard-trailK)*(1-Math.exp(-Math.max(dt,0)*(hard>trailK?4.0:1.8)));
    if(plane)plane.updateMatrixWorld(true);
    for(let s=0;s<2;s++){
      const tr=trails[s];
      if(!live){tr.mesh.visible=false;tr.hist.length=0;continue;}
      const anchor=s===0?plane.userData.navL:plane.userData.navR;
      if(anchor)anchor.getWorldPosition(tip);
      else tip.set(s===0?-5.8:5.8,-0.32,3.25).applyMatrix4(plane.matrixWorld);
      const h=tr.hist;
      if(h.length&&h[0].distanceTo(tip)>180)h.length=0;
      if(dt>0){
        if(!h.length||h[0].distanceTo(tip)>1.6)h.unshift(tip.clone());
        if(h.length>SEG)h.length=SEG;
      }
      const arr=tr.mesh.geometry.attributes.position.array;
      // Keep condensation short and in front of the chase camera.
      const samples=tr.samples||(tr.samples=Array.from({length:SEG},()=>new THREE.Vector3()));
      samples[0].copy(tip);
      let prevPoint=tip,hi=0,remaining=0;
      const length=8.5;
      for(let i=1;i<SEG;i++){
        remaining+=length/(SEG-1);
        let placed=false;
        while(hi<h.length){
          const q=h[hi];
          const d=prevPoint.distanceTo(q);
          if(d>=remaining&&d>1e-6){
            samples[i].copy(prevPoint).lerp(q,remaining/d);
            prevPoint=samples[i];remaining=0;placed=true;break;
          }
          remaining-=d;prevPoint=q;hi++;
        }
        if(!placed){
          dir.set(0,0,1).applyQuaternion(plane.quaternion);
          samples[i].copy(samples[i-1]).addScaledVector(dir,length/(SEG-1));
          prevPoint=samples[i];remaining=0;
        }
      }
      for(let i=0;i<SEG;i++){
        const p=samples[i];
        const prev=samples[Math.max(0,i-1)],next=samples[Math.min(SEG-1,i+1)];
        dir.subVectors(prev,next);
        if(dir.lengthSq()<1e-6)dir.set(0,0,-1).applyQuaternion(plane.quaternion);
        viewV.subVectors(camera.position,p);
        sideV.crossVectors(dir,viewV).normalize();
        const u=i/(SEG-1);
        const near=THREE.MathUtils.smoothstep(viewV.length(),5,14);
        const w=(0.10+0.22*u)*near;
        arr[i*6]=p.x-sideV.x*w;arr[i*6+1]=p.y-sideV.y*w;arr[i*6+2]=p.z-sideV.z*w;
        arr[i*6+3]=p.x+sideV.x*w;arr[i*6+4]=p.y+sideV.y*w;arr[i*6+5]=p.z+sideV.z*w;
      }
      tr.mesh.geometry.attributes.position.needsUpdate=true;
      tr.mesh.material.uniforms.uA.value=trailK*(night?0.48:0.80);
      tr.mesh.visible=trailK>0.015&&h.length>2;
    }
  }
  return {update,invalidate(){lastLevel=null;lastPlane=null;},state(){return {power,trailK,night:ATM.aNight.value,env:!!scene.environment};}};
}
