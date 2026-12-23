// Nashik district in the browser: real photo textures (leaves, bark, soil), ray-traced wheat, one physically placed day.
// Units are metres. -z is west (towards the Sahyadri), +x is north. Everything here is decoration: no text lives in 3D.
import * as T from '../vendor/three.min.js';
import { createPost } from './post.js';
import { light } from './daylight.js';
import { createPeople, CASTS } from './people.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
export const FIELD = 35;                 // half size of the wheat field: 70 m x 70 m = 1.2 acre
export const HOUSE = [22, -54];
export const POND = { x: 60, z: 6, a: 15, b: 22, y: -.42 };           // farm pond (shet-tale): half sizes and water level
const pondF = (x, z) => Math.pow(Math.abs(x - POND.x) / POND.a, 3.2) + Math.pow(Math.abs(z - POND.z) / POND.b, 3.2);

/* ---------- shared uniforms + one sky function used by the dome AND the haze, so distance always melts into the right sky ---------- */
const U = { uT: { value: 0 }, uTop: { value: new T.Color() }, uHor: { value: new T.Color() }, uSunC: { value: new T.Color() }, uSunD: { value: new T.Vector3(0, 1, 0) }, uStorm: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uFlat: { value: 0 }, uFlash: { value: 0 }, uCur: { value: new T.Vector3() }, uDmg: { value: null }, uCam: { value: new T.Vector3() }, uCan: { value: null }, uLod: { value: null }, uDirt: { value: null }, uGrass: { value: null }, uRock: { value: null }, uDirtN: { value: null }, uCaT: { value: 0 }, uBolt: { value: new T.Vector2(0, 0) } };
const SKY = `uniform vec3 uTop,uHor,uSunC,uSunD;uniform float uStorm,uNight,uFlash;
vec3 skyBase(vec3 d){float y=max(d.y,0.);float s=max(dot(d,uSunD),0.);vec3 c=mix(uHor,uTop,1.-exp(-y*4.2));
 float day=1.-uNight;c+=uSunC*(.055*pow(s,5.)+.13*pow(s,48.))*day*(1.-uStorm*.75)*exp(-y*1.4);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.86,.93,1.04),uStorm*.45);return c+vec3(.30,.34,.44)*uFlash*.05;}`;
T.ShaderChunk.fog_pars_vertex = 'varying vec3 vFv;';
T.ShaderChunk.fog_vertex = 'vFv=mvPosition.xyz;';
T.ShaderChunk.fog_pars_fragment = 'varying vec3 vFv;' + SKY;
T.ShaderChunk.fog_fragment = `{float D=length(vFv);vec3 fd=(vec4(vFv/max(D,.001),0.)*viewMatrix).xyz;float wy=cameraPosition.y+fd.y*D;float hz=exp(-max(wy,0.)*.0016);
 float k=(.00036+.0010*uStorm+.0004*uNight)*D*hz;fd.y=max(fd.y,.015);gl_FragColor.rgb=mix(gl_FragColor.rgb,skyBase(normalize(fd)),1.-exp(-k));}`;
const NOISE = `float h2(vec2 p){p=50.*fract(p*.3183099+vec2(.71,.113));return fract(p.x*p.y*(p.x+p.y));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}`;
function patch(m, o = {}) {
  m.fog = true; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.u || {});
    const rep = (src, list) => list.reduce((q, [a, b]) => { if (!q.includes(a)) throw new Error('chunk ' + a); return q.replace(a, b); }, src);
    if (o.vp) s.vertexShader = o.vp + '\n' + s.vertexShader; if (o.v) s.vertexShader = rep(s.vertexShader, o.v);
    if (o.fp) s.fragmentShader = s.fragmentShader.replace('void main() {', o.fp + '\nvoid main() {'); if (o.f) s.fragmentShader = rep(s.fragmentShader, o.f);
  }; m.customProgramCacheKey = () => o.key || 'p'; return m;
}

/* ---------- terrain: flat black-soil fields, then layered Deccan-trap mesas ---------- */
const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(hs(i, j), hs(i + 1, j), u), lerp(hs(i, j + 1), hs(i + 1, j + 1), u), v); };
const fbm = (x, y, o) => { let v = 0, a = .5; for (let k = 0; k < o; k++) { v += a * vn(x, y);[x, y] = [x * 1.6 + y * 1.2 + 3, y * 1.6 - x * 1.2 + 7]; a *= .5; } return v; };
export function groundH(x, z) {
  const r = Math.hypot(x, z); if (r < 240) return 0;
  const w = .30 + .70 * sst(.25, -.75, z / r), roll = (fbm(x / 260, z / 260, 4) - .47) * 22 * sst(240, 800, r);
  const m = sst(1000, 2300, r); if (m <= 0) return roll;
  let n = fbm(x / 1250 + 9, z / 1250 + 4, 4); n = clamp((n - .36) * 2.7, 0, 1.15);
  const k = 5, s = n * k + (fbm(x / 210, z / 210, 3) - .5) * .9, fl = Math.floor(s), ter = (fl + sst(.50, .92, s - fl)) / k;
  return roll + (Math.max(0, lerp(ter, n, .38)) * 560 + fbm(x / 90, z / 90, 3) * 26) * m * w;
}
function terrain() {
  const A = 500, R = 210, P = new Float32Array((A + 1) * (R + 1) * 3), I = [];
  for (let j = 0; j <= R; j++) { const r = j < 26 ? j * 10 : 260 * Math.pow(7600 / 260, (j - 26) / (R - 26)); for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r, o = (j * (A + 1) + i) * 3; P[o] = x; P[o + 1] = groundH(x, z); P[o + 2] = z; if (j < R && i < A) { const q = j * (A + 1) + i; I.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = patch(new T.MeshStandardMaterial({ roughness: 1 }), {
    key: 'terr', vp: 'varying vec3 vW,vWn;', v: [['#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vWn=normal;']],
    fp: `varying vec3 vW,vWn;uniform sampler2D uCan,uLod,uDirt,uGrass,uRock,uDmg,uDirtN;uniform float uWet,uFlat;${NOISE}
     float pondF(vec2 p){vec2 q=abs(p-vec2(${POND.x.toFixed(1)},${POND.z.toFixed(1)}))/vec2(${POND.a.toFixed(1)},${POND.b.toFixed(1)});return pow(q.x,3.2)+pow(q.y,3.2);}
     float gWet;vec3 tx(sampler2D s,vec2 p,float k){return texture2D(s,p*k).rgb*.55+texture2D(s,p.yx*k*.23+.37).rgb*.45;}`,
    f: [['#include <color_fragment>', `
     vec2 p=vW.xz;if(pondF(p)<1.7)discard;float r=length(p),far=smoothstep(60.,420.,r);vec3 di=tx(uDirt,p,.45),gr0=tx(uGrass,p,.30),gr=mix(gr0,vec3(dot(gr0,vec3(.4,.5,.1))),.30);float big=fb(p*.012),mid=fb(p*.11);
     vec3 soil=di*vec3(1.55,1.35,1.18)*(.75+.6*mid);vec3 dry=gr*vec3(1.55,.92,1.15)*(.7+.6*mid);dry=mix(dry,soil*1.5,.35);
     vec2 q=mat2(.985,-.17,.17,.985)*p+vec2(0.,0.);vec2 cs=vec2(74.,96.);vec2 g=(p+vec2(37.,48.))/cs;vec2 id=floor(g);g.x+=(h2(vec2(3.,id.y))-.5)*.5*step(.5,abs(id.y));id=floor(g);vec2 f=fract(g);float t=h2(id*1.37+5.2),t2=h2(id+9.7);
     float rows=.5+.5*sin((t2>.5?p.x:p.y)*7.2);rows=mix(rows,.5,smoothstep(40.,170.,r));
     vec3 wheat=tx(uCan,p,.62)*vec3(1.05,.93,.72)*(.8+.4*mid),green=gr*vec3(.95,.80,.62)*(.42+.55*rows)*(.7+.6*mid),plough=di*vec3(1.05,.90,.80)*(.55+.75*rows),onion=mix(soil*.9,gr*vec3(.6,1.05,.85),smoothstep(.45,.75,rows)*.8);
     vec3 c=t<.30?wheat:t<.52?green:t<.72?plough:t<.86?onion:dry;
     float e=min(min(f.x,1.-f.x)*cs.x,min(f.y,1.-f.y)*cs.y);c=mix(dry*.85,c,smoothstep(.9,2.4,e+(mid-.5)*2.));
     // the farm itself
     float inF=step(abs(p.x),35.)*step(abs(p.y),35.);float bund=smoothstep(41.5,38.,max(abs(p.x),abs(p.y)));
     vec3 fc=mix(soil*.62,tx(uCan,p,.62)*vec3(1.0,.88,.66)*(.72+.45*mid),smoothstep(5.,34.,length(vW-cameraPosition)));
     float dm=texture2D(uDmg,p/70.+.5).r*uFlat;vec3 lo=texture2D(uLod,p*.62).rgb*vec3(.86,.78,.62)*(.62+.5*mid);fc=mix(fc,lo,smoothstep(.35,.6,dm+(mid-.5)*.35));
     c=mix(c,mix(dry*.8,soil,.35),bund);c=mix(c,fc,inF);
     vec2 y=p-vec2(22.,-52.);float yard=smoothstep(24.,13.,length(y*vec2(.72,1.))+(mid-.5)*9.);c=mix(c,soil*vec3(1.75,1.55,1.32),yard*(1.-inF));
     float rx=p.x+50.+sin(p.y*.021)*2.5,ar=abs(rx);float road=smoothstep(3.3,2.3,ar+(mid-.5)*1.3)*step(r,900.);float rut=exp(-pow((ar-.95)/.34,2.));vec3 rc=soil*vec3(1.9,1.62,1.34)*(1.-.32*rut);rc=mix(rc,dry,.45*exp(-pow(ar/.42,2.)));c=mix(c,rc,road);
     float path=smoothstep(1.7,.9,abs(p.y+39.5+(mid-.5)*1.5))*step(-50.,p.x)*step(p.x,22.);c=mix(c,soil*vec3(1.8,1.55,1.3),path*(1.-inF));
     // hills: grass benches, basalt faces with strata
     float sl=1.-normalize(vWn).y;float hi=smoothstep(900.,1500.,r);
     vec3 scr=mix(vec3(.235,.19,.095),vec3(.155,.165,.075),smoothstep(.30,.70,big))*(.75+.6*fb(p*.03));scr=mix(scr,vec3(.075,.105,.05),smoothstep(.46,.72,fb(p*.013+7.)+(.30-vW.y*.0009))*.75);
     float str=fb(vec2(vW.y*.085+fb(p*.006)*2.2,fb(p*.004)*3.));vec3 rk=mix(vec3(.13,.10,.085),vec3(.27,.20,.15),smoothstep(.3,.7,str))*(.55+.9*texture2D(uRock,vec2(p.x+p.y,vW.y*1.6)*.011).r*1.4);
     c=mix(c,scr,hi);c=mix(c,rk,hi*smoothstep(.13,.36,sl+(fb(p*.035)-.5)*.34));
     float pud=smoothstep(.56,.62,fb(p*.33+2.)+rut*road*.14-.05*(1.-road)-.07*inF)*smoothstep(.55,.95,uWet)*(1.-smoothstep(90.,200.,r));
     gWet=max(pud,uWet*.45);c*=1.-.42*uWet*(1.-far*.4);c=mix(c,c*.35,pud);diffuseColor.rgb=c;`],
    ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(1.,.62,uWet*.6);if(gWet>.6)roughnessFactor=mix(roughnessFactor,.04,smoothstep(.6,.95,gWet));'],
    ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
     {float nr=length(vW-cameraPosition);if(nr<70.&&length(vW.xz)<230.){vec3 t=texture2D(uDirtN,vW.xz*.45).xyz*2.-1.;vec3 t2=texture2D(uDirtN,vW.zx*.11).xyz*2.-1.;vec2 k=(t.xy+t2.xy*.8)*.55*(1.-smoothstep(25.,70.,nr))*(1.-smoothstep(.6,.95,gWet));normal=normalize((viewMatrix*vec4(normalize(vec3(k.x,1.,k.y)),0.)).xyz);}}`]]
  });
  const o = new T.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; return o;
}

/* ---------- sky dome ---------- */
function skyDome() {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: U, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;uniform float uT;uniform vec2 uBolt;${SKY}${NOISE}
    float fb6(vec2 p){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*vn(p);p=mat2(1.7,1.1,-1.1,1.7)*p+1.7;a*=.48;}return v;}
    float dens(vec2 p,float cov){float b=fb6(p+vec2(fb(p*.7+4.))*.55);return smoothstep(cov,cov+.34,b);}
    void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);float s=max(dot(d,uSunD),0.);float day=1.-uNight;
     c+=uSunC*(smoothstep(.99965,.99985,s)*9.+pow(s,900.)*1.6)*day*(1.-smoothstep(.25,.6,uStorm));
     if(d.y>-.02){float y=max(d.y,0.);
      if(uNight>.05){vec2 q=d.xz/(d.y+.35)*190.;float st=step(.9965,h2(floor(q)))*smoothstep(.45,.0,length(fract(q)-.5));c+=vec3(.75,.82,1.)*st*uNight*(1.-uStorm*.98)*smoothstep(.02,.25,y)*.9;}
      vec2 hv=d.xz/(y+.35);float ci=fb6(hv*vec2(.55,1.9)+uT*.002);c=mix(c,c*.5+uSunC*.10+uHor*.32,smoothstep(.50,.86,ci)*.55*(1.-uStorm)*day*smoothstep(0.,.18,y));
      vec2 uv=d.xz/(y+.085)*.42+uT*vec2(.0035,.006)*(1.+uStorm*2.);float cov=mix(.52,.17,uStorm);float n=dens(uv,cov);
      if(n>.003){vec2 L=normalize(uSunD.xz+1e-4)*.085;float sh=dens(uv+L,cov)*.6+dens(uv+L*2.3,cov)*.4;
       float lit=exp(-sh*1.9)*(1.-.35*n);float rim=pow(s,7.)*exp(-n*2.4);
       vec3 dark=mix(uHor*.42+uTop*.42,vec3(.115,.125,.15)*(day*.95+.12)+uHor*.10,uStorm);
       vec3 cl=dark+uSunC*(lit*.155+rim*.42)*day*(1.-uStorm*.80)+uNight*vec3(.012,.015,.022);cl*=.72+.55*fb(uv*3.1);
       float bz=exp(-abs(atan(d.x,-d.z)-uBolt.x)*1.4);cl+=vec3(.62,.70,1.)*uFlash*(.007+.12*bz)*(.35+.8*n);
       float a=n*smoothstep(-.01,.13,y);a=mix(a,smoothstep(0.,.55,n)*smoothstep(-.01,.05,y),uStorm);c=mix(c,cl,a*.97);}
      if(uFlash>.02&&uBolt.y>.5){float az=atan(d.x,-d.z);float j=(vn(vec2(d.y*16.,uBolt.x*91.))-.5)*.16+(vn(vec2(d.y*60.,uBolt.x*37.))-.5)*.045+(vn(vec2(d.y*190.,3.))-.5)*.012;float w=abs(az-uBolt.x-j*smoothstep(.55,.0,d.y));
       float k=smoothstep(.62,.5,d.y);c+=vec3(.85,.90,1.)*uFlash*k*(3.6*smoothstep(.0030,.0004,w)+.30*exp(-w*46.));
       float j2=j+(d.y-.26)*-.34+(vn(vec2(d.y*70.,8.))-.5)*.022;float w2=abs(az-uBolt.x-j2);c+=vec3(.8,.86,1.)*uFlash*step(d.y,.26)*1.5*smoothstep(.0020,.0003,w2);}}
     gl_FragColor=vec4(max(c,0.),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }` });
  const o = new T.Mesh(new T.SphereGeometry(1, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}

/* ---------- cards: wheat, grass, onion ---------- */
function cardGeo(seg, planes) { const p = [], uv = [], ix = []; for (let k = 0; k < planes; k++) { const a = k * Math.PI / planes, c = Math.cos(a), s = Math.sin(a), b = p.length / 3; for (let j = 0; j <= seg; j++) for (const x of [-.5, .5]) { p.push(x * c, j / seg, x * s); uv.push(x + .5, j / seg); } for (let j = 0; j < seg; j++) { const o = b + j * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); return g; }
const BACK = `float bk=pow(max(dot((vec4(normalize(vFv),0.)*viewMatrix).xyz,uSunD),0.),3.);`;
function wheat(tex, count, near) {
  const g = cardGeo(near ? 5 : 3, near ? 2 : 1), a = new Float32Array(count * 4), b = new Float32Array(count * 2), S = near ? 20 : 70;
  for (let i = 0; i < count; i++) { let x = rnd() * S; if (near) x = Math.round(x / .21) * .21 + rr(-.045, .045); a.set([near ? x : x - 35, near ? rnd() * S : rnd() * S - 35, rr(.86, 1.08), rnd() * 6.283], i * 4); b.set([(rnd() * 4) | 0, rnd()], i * 2); }
  g.setAttribute('aI', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('aJ', new T.InstancedBufferAttribute(b, 2)); g.instanceCount = count;
  const m = patch(new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide, alphaTest: near ? .34 : .22, alphaToCoverage: true }), {
    key: 'wh' + near, vp: `attribute vec4 aI;attribute vec2 aJ;uniform float uT,uStorm,uFlat;uniform vec3 uCur,uCam;uniform sampler2D uDmg;varying float vY,vK,vD2;`,
    v: [['#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((aJ.x+uv.x)*.25,uv.y*.985+.004);'],
    ['#include <begin_vertex>', `vec2 b=aI.xy;float y=position.y,H=aI.z*1.06;float on=1.;
     ${near ? 'b+=floor((uCam.xz-b)/20.+.5)*20.;float dc=length(b-uCam.xz);on=smoothstep(9.9,7.6,dc);H*=mix(.55,1.,on);' : ''}
     on*=step(max(abs(b.x),abs(b.y)),35.);vD2=dot(b-uCam.xz,b-uCam.xz);
     float c=cos(aI.w),s=sin(aI.w);vec2 l=vec2(position.x*c-position.z*s,position.x*s+position.z*c)*.60*(${near ? '1.' : '1.55'});
     float gu=sin(b.x*.16+b.y*.23-uT*1.55)*.5+.5;gu=gu*gu;float st=uStorm*uStorm;vec2 wd=vec2(.35,.94);
     vec2 w=wd*(.035+.16*gu*(.35+st*1.9)+st*.24)+vec2(sin(uT*2.3+aI.w*5.),cos(uT*1.9+aI.w*3.))*(.018+.045*st);
     vec2 dv=b-uCur.xy;float dl=length(dv);w+=dv/max(dl,.05)*pow(max(0.,1.-dl/1.75),1.4)*1.25*uCur.z;
     float dm=smoothstep(.30,.62,texture2D(uDmg,b/70.+.5).r+(aJ.y-.5)*.34)*uFlat;
     float an=.55+sin(b.x*.21)*.7+cos(b.y*.17+1.)*.8+(aJ.y-.5)*.9;w=w*(1.-dm*.92)+vec2(cos(an),sin(an))*dm*(1.18+.30*aJ.y);
     float th=min(length(w),1.50);vec2 di=w/max(length(w),1e-4);float cu=mix(y*y,y,clamp(dm*1.4,0.,1.));float ho=sin(th)*cu,ve=mix(1.,cos(th),clamp(cu/max(y,.001),0.,1.))*y;
     vec3 transformed=vec3(b.x,0.,b.y)+vec3(l.x,0.,l.y)*(1.-.15*dm)+vec3(di.x*ho,ve+.05*dm*aJ.y,di.y*ho)*H;if(on<.02)transformed=vec3(0.,-9.,0.);
     vY=mix(y,.55+.45*y,dm);vK=.82+.36*fract(aJ.y*7.3);`],
    ['#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(sin(aI.w)*.35,1.,cos(aI.w)*.35));']],
    fp: 'varying float vY,vK,vD2;uniform float uWet;', f: [
      ['#include <map_fragment>', `#include <map_fragment>\n float A=diffuseColor.a;diffuseColor.a=clamp(A*(1.+min(vD2*${near ? '.010' : '.0012'},1.6)),0.,1.);
       diffuseColor.rgb*=vec3(1.0,.90,.70)*vK*mix(.16,1.08,smoothstep(.02,.86,vY))*(1.-.30*uWet);`],
      ['#include <opaque_fragment>', BACK + 'outgoingLight+=diffuseColor.rgb*uSunC*bk*.30*vY*vY*(1.-uStorm*.9)*(1.-uNight);\n#include <opaque_fragment>']]
  });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.userData.max = count; return o;
}
function tufts(tex, list, key) {
  const g = cardGeo(2, 2), n = list.length, a = new Float32Array(n * 4), c = new Float32Array(n * 3); list.forEach((q, i) => { a.set(q.slice(0, 4), i * 4); c.set(q[4], i * 3); });
  g.setAttribute('aI', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('aC', new T.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
  const m = patch(new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide, alphaTest: .32, alphaToCoverage: true }), {
    key: 'tu' + key, vp: 'attribute vec4 aI;attribute vec3 aC;uniform float uT,uStorm;varying float vY;varying vec3 vC;', v: [['#include <begin_vertex>', `float c=cos(aI.w),s=sin(aI.w);vY=position.y;vC=aC;float sw=(.05+.22*uStorm)*(sin(uT*2.+aI.x*.6+aI.y*.4)+.6)*vY*vY;vec3 transformed=vec3(aI.x,-.02,aI.y)+vec3((position.x*c-position.z*s)*1.15+sw*.5,position.y,(position.x*s+position.z*c)*1.15+sw)*aI.z;`], ['#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);']],
    fp: 'varying float vY;varying vec3 vC;uniform float uWet;', f: [['#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=vC*mix(.6,2.0,vY)*(1.-.25*uWet);'], ['#include <opaque_fragment>', BACK + 'outgoingLight+=diffuseColor.rgb*uSunC*bk*.26*vY*(1.-uStorm*.9)*(1.-uNight);\n#include <opaque_fragment>']]
  });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; return o;
}

/* ---------- trees ---------- */
function trees(scene, bin, hdr, tx, cards) {
  const PL = { neem: [[9, -47, 11, 1], [-42, -30, 9, 2], [-57, 26, 10, 4], [80, -12, 9, 5], [60, -70, 12, 1.2], [-70, -78, 11, 3], [96, -20, 10, 2], [-20, -96, 11, .5]], mango: [[40, -66, 9, .4], [-26, -58, 8.5, 2.2], [58, -34, 8, 3], [2, -78, 9.5, 5], [78, 40, 9, 1], [-60, 66, 9, 3.4], [-92, -52, 9, 2], [46, -92, 10, 4]], babul: [[-41.5, 8, 5.5, 1], [42.5, -20, 5, 2], [80, 26, 6.5, 1.4], [-58, -8, 6, 4], [43, 40, 5.5, 3], [-40, 52, 6, 5], [12, 47, 5, 2.4], [70, -8, 6, .3]], banyan: [[-84, -118, 19, 1], [104, -96, 17, 2.5]] };
  const shared = {};
  for (const id in PL) {
    const H = hdr[id], ls = PL[id], M = ls.map(([x, z, s, a]) => new T.Matrix4().compose(new T.Vector3(x, groundH(x, z) - .05, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a), new T.Vector3(s, s, s)));
    for (const part of ['b', 'l']) {
      const e = H[part], g = new T.BufferGeometry(), A = (C, [o, n]) => new C(bin, o, n);
      g.setAttribute('position', new T.BufferAttribute(Float32Array.from(A(Int16Array, e.p), v => v / 32767 * 1.2), 3)); g.setAttribute('normal', new T.BufferAttribute(A(Int8Array, e.n), 3, true)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(A(Int16Array, e.u), v => v / 32767 * e.us), 2)); g.setAttribute('aA', new T.BufferAttribute(A(Uint8Array, e.a), 1, true)); g.setIndex(new T.BufferAttribute(A(Uint16Array, e.i), 1));
      const leaf = part === 'l', oak = id === 'mango' || id === 'banyan', k = leaf ? (oak ? 'lo' : 'ln') : 'b';
      const tint = { neem: 0xc9c490, mango: 0x9fae6c, babul: 0xc4bd84, banyan: 0x8f9f64 }[id];
      const m = patch(leaf ? new T.MeshLambertMaterial({ map: oak ? tx.leafM : tx.leafN, side: T.DoubleSide, alphaTest: .42, alphaToCoverage: true, color: tint }) : new T.MeshStandardMaterial({ map: tx.bark, normalMap: tx.barkN, roughness: .95 }), {
        key: 'tr' + k, vp: 'attribute float aA;varying float vA;uniform float uT,uStorm;', v: [['#include <begin_vertex>', `#include <begin_vertex>\nvA=aA;${leaf ? 'float ph=instanceMatrix[3].x+position.x*9.+position.y*7.;transformed+=vec3(sin(uT*1.6+ph),.4*sin(uT*2.1+ph*1.3),cos(uT*1.4+ph))*(.0035+.014*uStorm*uStorm)*(.4+position.y);' : ''}`]],
        fp: 'varying float vA;uniform float uWet;', f: [['#include <map_fragment>', `#include <map_fragment>\n ${leaf ? 'diffuseColor.a=clamp(diffuseColor.a*(1.+min(length(vFv)*.008,1.8)),0.,1.);' : ''}diffuseColor.rgb*=vA*(1.-.2*uWet);`], ...(leaf ? [['#include <opaque_fragment>', BACK + 'outgoingLight+=diffuseColor.rgb*vec3(1.1,1.1,.45)*uSunC*bk*.17*vA*(1.-uStorm*.9)*(1.-uNight);{float fr=pow(1.-abs(dot(normalize(normal),normalize(vFv))),3.);outgoingLight+=fr*vA*(uHor*.10+uSunC*.035*(1.-uNight))*diffuseColor.rgb*2.2;}\n#include <opaque_fragment>']] : [])]
      });
      const o = new T.InstancedMesh(g, m, M.length); M.forEach((q, i) => o.setMatrixAt(i, q)); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); shared[id + part] = o;
    }
  }
  // far trees: camera-facing cards cut from the same trees, along field edges and at the foot of the hills
  const n = 2300, g = cardGeo(1, 1), a = new Float32Array(n * 4), b = new Float32Array(n * 2); let c = 0, guard = 0;
  while (c < n && guard++ < 90000) {
    const r = 105 + Math.pow(rnd(), 1.7) * 2300, t = rnd() * 6.283, x0 = Math.sin(t) * r, z0 = Math.cos(t) * r; let x = x0, z = z0;
    if (rnd() < .72) { const k = Math.round((z + 48) / 96); z = k * 96 - 48 + rr(-2, 2); } if (Math.max(Math.abs(x), Math.abs(z)) < 100 || Math.abs(x + 50) < 5) continue; const y = groundH(x, z); if (y > 330) continue; const v = (rnd() * 4) | 0, up = y > 16; /* lone cards on the slopes read as specks */ a.set([x, y - .3, z, (up ? 0 : 1) * [10, 9, 6, 13][v] * rr(.7, 1.25)], c * 4); b.set([v, rnd()], c * 2); c++;
  }
  g.setAttribute('aI', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('aJ', new T.InstancedBufferAttribute(b, 2)); g.instanceCount = n;
  const asp = ['neem', 'mango', 'babul', 'banyan'].map(k => hdr[k].aspect.toFixed(3));
  const m = patch(new T.MeshLambertMaterial({ map: cards, alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide }), {
    key: 'far', vp: 'attribute vec4 aI;attribute vec2 aJ;uniform vec3 uCam;varying float vK;', v: [['#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((aJ.x+(aJ.y>.5?uv.x:1.-uv.x))*.25,uv.y);'],
    ['#include <begin_vertex>', `vec2 d=normalize(uCam.xz-aI.xz);float s=aI.w*(aJ.x<.5?${asp[0]}:aJ.x<1.5?${asp[1]}:aJ.x<2.5?${asp[2]}:${asp[3]});vK=.72+.5*fract(aJ.y*9.);vec3 transformed=aI.xyz+vec3(-d.y*position.x*s,position.y*s,d.x*position.x*s);`], ['#include <beginnormal_vertex>', 'vec2 dn=normalize(uCam.xz-aI.xz);vec3 objectNormal=normalize(vec3(dn.x*.5-dn.y*position.x*1.6,.35+position.y*.6,dn.y*.5+dn.x*position.x*1.6));']],
    fp: 'varying float vK;', f: [['#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=vec3(1.45,1.25,.85)*vK;']]
  });
  const o = new T.Mesh(g, m); o.frustumCulled = false; scene.add(o);
  // from high above a side-on card looks like a cut-out lying in the field, so there the same trees are solid leafy crowns with a shadow
  const near = Object.values(PL).flat(), N2 = n + near.length, a2 = new Float32Array(N2 * 4), b2 = new Float32Array(N2 * 2); a2.set(a); b2.set(b); near.forEach(([x, z, h], i) => { a2.set([x, groundH(x, z), z, h], (n + i) * 4); b2.set([1, (i * .37) % 1], (n + i) * 2); });
  const lump = () => { const P = [], V = new T.Vector3(); for (const [x, y, z, r] of [[0, .62, 0, .34], [.24, .5, .08, .25], [-.22, .52, .12, .26], [.04, .48, -.25, .25], [-.1, .46, .27, .23], [.2, .44, .24, .19], [-.25, .42, -.16, .2]]) { const e = new T.IcosahedronGeometry(1, 2).attributes.position; for (let i = 0; i < e.count; i++) { V.fromBufferAttribute(e, i); const f = r * (1 + .13 * Math.sin(V.x * 9 + z * 20) * Math.sin(V.y * 8 + x * 20) + .10 * Math.sin(V.z * 13 + V.x * 5)); P.push(x + V.x * f, y + V.y * f * .8, z + V.z * f); } } const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return g; };
  const tops = []; for (const sh of [1, 0]) { const g = lump(); g.computeVertexNormals(); g.setAttribute('aI', new T.InstancedBufferAttribute(a2, 4)); g.setAttribute('aJ', new T.InstancedBufferAttribute(b2, 2)); g.instanceCount = N2; const mm = patch(new (sh ? T.MeshBasicMaterial : T.MeshLambertMaterial)(sh ? { color: 0x0a0c10, transparent: true, opacity: .42, depthWrite: true, polygonOffset: true, polygonOffsetFactor: -2 } : { color: 0x46542a }), { key: 'top' + sh, vp: 'attribute vec4 aI;attribute vec2 aJ;varying float vK;varying vec3 vL;', v: [['#include <begin_vertex>', `float s=aI.w*(aJ.x<.5?.85:aJ.x<1.5?1.05:aJ.x<2.5?.95:1.25),an=aJ.y*6.283,c1=cos(an),s1=sin(an);vK=.7+.6*fract(aJ.y*9.);vL=position*aI.w;vec3 q=vec3(position.x*c1-position.z*s1,position.y*.85,position.x*s1+position.z*c1);vec3 transformed=aI.xyz+${sh ? 'vec3(q.x+q.y*.75,0.,q.z+q.y*.45)*s+vec3(0.,.35,0.)' : 'q*s'};`], ...(sh ? [] : [['#include <beginnormal_vertex>', 'float a0=aJ.y*6.283;vec3 objectNormal=vec3(normal.x*cos(a0)-normal.z*sin(a0),normal.y,normal.x*sin(a0)+normal.z*cos(a0));']])], fp: 'varying float vK;varying vec3 vL;' + (sh ? '' : NOISE), f: sh ? [] : [['#include <map_fragment>', '#include <map_fragment>\n float lf=fb(vL.xz*2.6+vL.y*1.7);diffuseColor.rgb*=vK*(.35+1.35*lf*lf*2.)*mix(.35,1.15,smoothstep(1.,7.,vL.y));']] }); const q = new T.Mesh(g, mm); q.frustumCulled = false; q.renderOrder = sh ? 1 : 2; q.visible = false; scene.add(q); tops.push(q); }
  return y => { const up = y > 150; o.visible = !up; for (const k in shared) shared[k].visible = !up; for (const q of tops) q.visible = up; };
}

/* ---------- built things: farmhouse, yard, tractor, vineyard, village ---------- */
class Batch { // merges textured boxes / lathes per material, UVs in metres
  constructor() { this.m = new Map(); }
  add(mat, geo, mtx, uvs = 1) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (mtx) g.applyMatrix4(mtx); if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push([g, uvs]); return this; }
  box(mat, x, y, z, w, h, d, o = {}) { const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal, k = 1 / (o.s || 2.2); for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)) > .5 ? [d, h] : Math.abs(n.getY(i)) > .5 ? [w, d] : [w, h]; uv.setXY(i, uv.getX(i) * ax[0] * k + (o.o || 0), uv.getY(i) * ax[1] * k); } return this.add(mat, g, new T.Matrix4().compose(new T.Vector3(x, y + (o.c ? 0 : h / 2), z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(1, 1, 1))); }
  cyl(mat, x, y, z, r1, r2, h, o = {}) { return this.add(mat, new T.CylinderGeometry(r2, r1, h, o.n || 14), new T.Matrix4().compose(new T.Vector3(x, y + (o.c ? 0 : h / 2), z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(1, 1, 1))); }
  lathe(mat, x, y, z, pts, n = 20) { return this.add(mat, new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n), new T.Matrix4().makeTranslation(x, y, z)); }
  roof(mat, x, y, z, w, d, rise, o = {}) { // gable along x
    const L = Math.hypot(d / 2, rise), a = Math.atan2(rise, d / 2), q = new T.Matrix4().makeRotationY(o.ry || 0); for (const s of [1, -1]) { const g = new T.BoxGeometry(w, .10, L), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2.1, uv.getY(i) * L / 2.0); const M = new T.Matrix4().makeTranslation(x, y, z).multiply(q).multiply(new T.Matrix4().makeTranslation(0, rise / 2, s * d / 4)).multiply(new T.Matrix4().makeRotationX(s * a)); this.add(mat, g, M); } return this; }
  gable(mat, x, y, z, w, d, rise, ry = 0) { const v = []; for (const s of [-1, 1]) v.push(s * w / 2, 0, -d / 2, s * w / 2, 0, d / 2, s * w / 2, rise, 0); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, d / 2.2, 0, d / 4.4, rise / 2.2, 0, 0, d / 2.2, 0, d / 4.4, rise / 2.2], 2)); g.setAttribute('normal', new T.Float32BufferAttribute([-1, 0, 0, -1, 0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], 3)); return this.add(mat, g, new T.Matrix4().makeRotationY(ry).setPosition(x, y, z)); }
  build(scene) { for (const [mat, l] of this.m) { let n = 0; for (const [g] of l) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), V = new Float32Array(n * 2); let o = 0; for (const [g] of l) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); V.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(V, 2)); const q = new T.Mesh(g, mat); q.castShadow = q.receiveShadow = true; scene.add(q); } }
}
function build(scene, tx, world) {
  const std = (o, k) => patch(new T.MeshStandardMaterial({ roughness: .9, side: o.map ? T.FrontSide : T.FrontSide, ...o }), { key: 'std', vp: 'varying float vGy;varying vec3 vWp;', v: [['#include <begin_vertex>', '#include <begin_vertex>\nvGy=position.y;vWp=position;']], fp: 'varying float vGy;varying vec3 vWp;uniform float uWet;' + NOISE, f: [['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.72+.6*fb(vWp.xz*1.7+vWp.y*2.3))-uWet*.22,.05,1.);'], ['#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=mix(.55,1.,smoothstep(0.,.9,vGy))*(1.-.18*uWet);']] });
  const M = {
    wall: std({ map: tx.plaster, normalMap: tx.plasterN }), band: std({ map: tx.plaster, color: 0x4f8f96 }), pink: std({ map: tx.plaster, color: 0xd9a08a }), blue: std({ map: tx.plaster, color: 0x9fc0c8 }), conc: std({ map: tx.plaster, color: 0xa8a49c }),
    roof: std({ map: tx.roof, normalMap: tx.roofN, normalScale: new T.Vector2(1.4, 1.4), side: T.DoubleSide }), tin: std({ map: tx.tin, metalness: .35, roughness: .55 }), wood: std({ map: tx.wood, color: 0x7a5236 }), dark: std({ color: 0x1b1714 }), brick: std({ map: tx.brick, color: 0xb9a596 }), straw: std({ map: tx.lod, color: 0xe6cf9a }),
    red: std({ color: 0xa81e14, roughness: .34, metalness: .1 }), rub: std({ color: 0x17161a, roughness: .92 }), rim: std({ color: 0xd8c9a0, roughness: .45, metalness: .3 }), steel: std({ color: 0x6d7074, roughness: .45, metalness: .7 }), blk: std({ color: 0x121417, roughness: .42 }), cloth: std({ color: 0xa3937a, side: T.DoubleSide }), saff: std({ color: 0xd9661f, side: T.DoubleSide }), pot: std({ color: 0x2a1c16, roughness: .6 }), white: std({ color: 0xefe9da })
  };
  const win = patch(new T.MeshStandardMaterial({ color: 0x1a1c1e, roughness: .18, emissive: 0xffa040, emissiveIntensity: 0 }), { key: 'std0' }); world.win = win;
  const B = new Batch(), [hx, hz] = HOUSE;
  // farmhouse: plinth, limewashed walls with the painted blue band, tiled roof, verandah
  B.box(M.brick, hx, 0, hz, 14.6, .55, 9.4, { s: 1.6 }).box(M.wall, hx, .55, hz - .8, 13, 3, 6.4).box(M.band, hx, .56, hz - .8, 13.04, .85, 6.44).gable(M.wall, hx, 3.55, hz - .8, 13, 6.4, 2.05).roof(M.roof, hx, 3.42, hz - .8, 14.4, 8.0, 2.35);
  for (const x of [-6.2, -3.1, 0, 3.1, 6.2]) B.box(M.wood, hx + x, .55, hz + 4.0, .17, 2.35, .17, { s: 1 }).box(M.wood, hx + x, 2.62, hz + 4.0, .5, .14, .2);
  B.box(M.wood, hx, 2.86, hz + 4.0, 13.2, .16, .2).box(M.roof, hx, 3.02, hz + 3.5, 14.2, .09, 3.3, { c: 1, rx: .24, s: 2.1 }); for (let i = 0; i < 12; i++) B.box(M.wood, hx - 6.6 + i * 1.2, 2.93, hz + 3.4, .08, .1, 3.0, { c: 1, rx: .24 });
  B.box(M.wood, hx, .55, hz + 2.44, 1.25, 2.25, .1, { s: 1.4 }).box(M.dark, hx, 1.62, hz + 2.50, .03, 2.1, .03, { c: 1 }).box(M.wood, hx, 2.8, hz + 2.45, 1.6, .16, .16);
  for (const x of [-4, 4]) { B.box(win, hx + x, 1.5, hz + 2.43, 1.2, 1.15, .06); B.box(M.wood, hx + x, 1.38, hz + 2.46, 1.5, .12, .14).box(M.wood, hx + x, 2.65, hz + 2.46, 1.5, .12, .14); for (const s of [-1, 0, 1]) B.box(M.wood, hx + x + s * .6, 1.5, hz + 2.48, .08, 1.15, .06); B.box(M.steel, hx + x, 1.85, hz + 2.5, 1.2, .025, .025).box(M.steel, hx + x, 2.25, hz + 2.5, 1.2, .025, .025); for (const s of [-1, 1]) B.box(M.band, hx + x + s * .98, 1.5, hz + 2.6, .55, 1.15, .05, { ry: s * -.5 }); }
  B.box(win, hx - 6.53, 1.5, hz - 1, .06, 1, 1).box(win, hx + 6.53, 1.5, hz - 1, .06, 1, 1);
  B.box(M.conc, hx, .0, hz + 5.2, 2.2, .18, .8).box(M.conc, hx, .18, hz + 4.95, 2.2, .18, .5);
  // cattle shed with tin roof, stacked straw
  const sx = hx + 15; for (const x of [-3, 0, 3]) for (const z of [-2, 2]) B.cyl(M.wood, sx + x, 0, hz - 2 + z, .09, .08, 2.5, { n: 8 }); B.box(M.tin, sx, 2.62, hz - 2, 7.4, .05, 5.2, { c: 1, rx: .13, s: 3 }).box(M.brick, sx, 0, hz - 4, 6.4, 1.1, .22, { s: 1.6 }); B.box(M.straw, sx - 1.2, 0, hz - 2.6, 2.8, 1.25, 1.7, { s: 1.6 });
  const stack = (x, z, r, h) => B.lathe(M.straw, x, 0, z, [[r * .92, 0], [r, h * .22], [r * .98, h * .5], [r * .72, h * .74], [r * .3, h * .93], [0, h]], 22); stack(hx + 11, hz + 7, 2.1, 3.3); stack(hx + 15.4, hz + 6, 1.6, 2.6); stack(-30, -44, 2, 3.1);
  // tulsi vrindavan, charpai, well, tank
  B.box(M.pink, hx - 5.5, 0, hz + 9, 1.3, .25, 1.3).box(M.pink, hx - 5.5, .25, hz + 9, .8, .85, .8).box(M.band, hx - 5.5, 1.1, hz + 9, 1.0, .14, 1.0);
  const cx = hx + 4.2, cz = hz + 7.6; for (const a of [-1, 1]) for (const b of [-1, 1]) B.cyl(M.wood, cx + a * .95, 0, cz + b * .45, .04, .035, .5, { n: 8 }); for (const b of [-1, 1]) B.cyl(M.wood, cx, .46, cz + b * .45, .035, .035, 2.0, { n: 8, rz: Math.PI / 2, c: 1 }); B.box(M.straw, cx, .47, cz, 1.9, .03, .88, { c: 1, s: .5 });
  B.lathe(M.brick, hx - 13, 0, hz + 5, [[1.5, 0], [1.5, .85], [1.18, .85], [1.18, 0]], 26); for (const a of [-1, 1]) B.cyl(M.wood, hx - 13 + a * 1.35, 0, hz + 5, .08, .07, 2.4, { n: 8 }); B.cyl(M.wood, hx - 13, 2.3, hz + 5, .06, .06, 3, { n: 8, rz: Math.PI / 2, c: 1 }).cyl(M.steel, hx - 13, 2.1, hz + 5, .2, .2, .08, { rz: Math.PI / 2, c: 1 });
  B.box(M.brick, hx + 8.6, 0, hz - 3, 1.9, 2.6, 1.9, { s: 1.6 }); const rib = [[0, 0], [.72, 0]]; for (let i = 0; i < 7; i++) rib.push([.75, .1 + i * .19], [.72, .2 + i * .19]); rib.push([.62, 1.5], [.26, 1.66], [.26, 1.78], [0, 1.8]); B.lathe(M.blk, hx + 8.6, 2.6, hz - 3, rib, 24);
  // tractor (faces west)
  const TR = world.tractor = { root: new T.Group(), wheels: [], update(t, o) { TR.wheels.forEach(([g, r]) => { g.rotation.z = (o.walk || 0) * t / r; }); } }, tb = new T.Group(); tb.rotation.y = Math.PI / 2; tb.scale.setScalar(1.1); TR.root.add(tb); scene.add(TR.root); {
    const b = new Batch(), W = (px, r, w, pz) => { const q = new Batch(), g = new T.Group(); q.cyl(M.rub, 0, 0, 0, r, r, w, { n: 30, rx: Math.PI / 2, c: 1 }).cyl(M.rim, 0, 0, Math.sign(pz) * .01, r * .56, r * .56, w + .02, { n: 24, rx: Math.PI / 2, c: 1 }).cyl(M.steel, 0, 0, 0, r * .16, r * .16, w + .1, { n: 12, rx: Math.PI / 2, c: 1 }); for (let i = 0; i < 20; i++) { const k = i / 20 * 6.283; q.box(M.rub, Math.cos(k) * r, Math.sin(k) * r, 0, .05, .1, w, { c: 1, rz: k + .4 }); } for (let i = 0; i < 6; i++) { const k = i / 6 * 6.283; q.box(M.steel, Math.cos(k) * r * .34, Math.sin(k) * r * .34, Math.sign(pz) * (w / 2 + .02), .06, .06, .03, { c: 1, rz: k }); } q.build(g); g.position.set(px, r, pz); tb.add(g); TR.wheels.push([g, r * 1.1]); }; W(.75, .78, .42, .82); W(.75, .78, .42, -.82); W(-1.35, .44, .24, .66); W(-1.35, .44, .24, -.66);
    b.box(M.red, -.95, .78, 0, 1.55, .52, .66).box(M.red, -.95, 1.3, 0, 1.5, .1, .56).box(M.blk, -1.75, .82, 0, .06, .44, .6).box(M.steel, -.2, .5, 0, 2.7, .3, .42).box(M.red, .75, 1.48, .82, 1.15, .07, .5).box(M.red, .75, 1.48, -.82, 1.15, .07, .5).box(M.red, .2, 1.05, .82, .07, .46, .5).box(M.red, .2, 1.05, -.82, .07, .46, .5).box(M.blk, .72, 1.2, 0, .5, .1, .52).box(M.blk, .98, 1.28, 0, .1, .42, .5, { rz: -.15 }).cyl(M.blk, .12, 1.42, 0, .22, .22, .03, { rz: .5, c: 1, n: 20 }).cyl(M.steel, -.02, 1.24, 0, .025, .025, .4, { rz: .5, c: 1 }).cyl(M.blk, -.75, 1.38, .2, .035, .03, .8);
    for (const s of [-1, 1]) for (const q of [-.1, 1.3]) b.cyl(M.steel, q, 1.5, s * .62, .025, .025, 1.0); b.box(M.red, .6, 2.5, 0, 1.75, .06, 1.45).build(tb); }
  TR.root.position.set(4, 0, -43.5); TR.root.rotation.y = -1.07;
  // clay-pot scarecrow (bujgavane): the one the assistant is named after
  const jx = 1, jz = 14.5; B.cyl(M.wood, jx, 0, jz, .035, .03, 2.0, { n: 8 }).cyl(M.wood, jx, 1.42, jz, .028, .025, 1.7, { n: 8, rz: Math.PI / 2, c: 1 }).lathe(M.pot, jx, 1.72, jz, [[0, 0], [.13, .02], [.21, .13], [.2, .25], [.11, .33], [.13, .38], [.1, .38]], 24).lathe(M.cloth, jx, .62, jz, [[.36, 0], [.27, .3], [.22, .6], [.24, .82], [.09, .95]], 12); for (const s of [-1, 1]) B.cyl(M.cloth, jx + s * .47, 1.40, jz, .13, .10, .62, { rz: s * Math.PI / 2, c: 1, n: 10 }).add(M.white, new T.SphereGeometry(.026, 10, 8), new T.Matrix4().makeTranslation(jx + s * .07, 1.90, jz + .195)); B.cyl(M.saff, jx, 2.0, jz, .20, .17, .1, { n: 16 });
  // fence posts + wire on the bund, power line on the road
  for (let i = -36.5; i <= 36.5; i += 4.05) for (const s of [-1, 1]) { B.box(M.conc, s * 36.6, 0, i, .11, 1.25, .11); if (s < 0 || Math.abs(i) > 3) B.box(M.conc, i, 0, s * 36.6, .11, 1.25, .11); }
  const wires = [], wire = (a, b, sag, n = 14) => { for (let i = 0; i < n; i++) for (const k of [i, i + 1]) { const t = k / n; wires.push(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)); } };
  for (const y of [.45, .8, 1.12]) for (const s of [-1, 1]) { wire([s * 36.6, y, -36.5], [s * 36.6, y, 36.5], .0, 18); wire([-36.5, y, s * 36.6], [36.5, y, s * 36.6], .0, 18); }
  let pv = null; for (let z = 190; z > -420; z -= 46) { const x = -55.5 - Math.sin(z * .021) * 2.5; B.cyl(M.conc, x, groundH(x, z), z, .15, .1, 8.2, { n: 8 }).box(M.steel, x, groundH(x, z) + 7.5, z, 1.9, .1, .1); const q = [-.85, 0, .85].map(o => [x + o, groundH(x, z) + 7.75, z]); q.forEach(p => B.cyl(M.white, p[0], p[1] - .16, z, .05, .04, .16, { n: 8 })); if (pv) q.forEach((p, i) => wire(pv[i], p, .8)); if (Math.abs(z + 40) < 23) wire(q[1], [hx - 6, 3.6, hz], .9); pv = q; }
  const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wires, 3)); scene.add(new T.LineSegments(wg, patch(new T.LineBasicMaterial({ color: 0x1b1a19 }), { key: 'line' })));
  // Nashik grapes: trellis posts, leaf cards added below
  const vine = []; for (let i = 0; i < 24; i++) { const x = -64 - i * 2.8; for (let z = -44; z <= 44; z += 7.3) { B.box(M.conc, x, 0, z, .09, 1.9, .09).box(M.steel, x, 1.82, z, 1.25, .05, .05); } for (let z = -44; z < 44; z += .95) for (const s of [-.42, .42]) vine.push([x + s + rr(-.12, .12), z + rr(-.3, .3), rr(1.25, 1.65), rnd() * 6.28]); }
  // village: tiled and flat-roofed homes, overhead water tank, temple
  for (let i = 0; i < 46; i++) { const x = rr(-250, -72), z = rr(-330, -185), y = groundH(x, z), w = rr(7, 12), d = rr(6, 9), h = rr(3, 3.6) * (rnd() < .22 ? 2 : 1), ry = rr(-.35, .35), m = [M.wall, M.pink, M.blue, M.conc, M.wall][(rnd() * 5) | 0]; B.box(m, x, y - .3, z, w, h + .3, d, { ry }); for (const s of [-.28, .28]) B.box(win, x + Math.cos(ry) * w * s + Math.sin(ry) * d * .502, y + 1.2, z - Math.sin(ry) * w * s + Math.cos(ry) * d * .502, 1, 1.1, .08, { ry }); if (rnd() < .58) { B.gable(m, x, y + h, z, w, d, 1.7, ry).roof(rnd() < .75 ? M.roof : M.tin, x, y + h - .12, z, w + 1, d + 1.4, 2, { ry }); } else { B.box(M.conc, x, y + h, z, w + .5, .22, d + .5, { ry }); if (rnd() < .6) B.lathe(M.blk, x + 1.4, y + h + .2, z, [[0, 0], [.6, 0], [.6, 1.1], [.2, 1.35], [0, 1.4]], 12); } }
  const wx = -92, wz = -205, wy = groundH(wx, wz); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; B.cyl(M.conc, wx + Math.cos(a) * 3.2, wy, wz + Math.sin(a) * 3.2, .28, .26, 14, { n: 8 }); } for (const y of [4.5, 9]) B.lathe(M.conc, wx, wy + y, wz, [[3.05, 0], [3.4, 0], [3.4, .35], [3.05, .35]], 24); B.lathe(M.blue, wx, wy + 14, wz, [[0, 0], [4.6, 0], [5, .5], [5, 4.2], [4.5, 4.6], [0, 5.6]], 28);
  const px = -148, pz = -176, py = groundH(px, pz); B.box(M.white, px, py, pz, 9, 1, 12).box(M.wall, px, py + 1, pz + 1.5, 6.5, 3.4, 8).box(M.saff, px, py + 4.4, pz + 1.5, 7, .3, 8.5); const sp = []; for (let i = 0; i <= 26; i++) { const t = i / 26; sp.push([2.9 * Math.pow(1 - t, .62) * (1 + .055 * (i % 2)) + .18, t * 9.5]); } sp.push([.5, 9.6], [.55, 10], [.2, 10.4], [0, 11.2]); B.lathe(M.white, px, py + 4.4, pz - 1.6, sp, 16).cyl(M.steel, px, py + 15, pz - 1.6, .05, .04, 3).add(M.saff, new T.PlaneGeometry(1.7, .9), new T.Matrix4().makeTranslation(px + .9, py + 17.4, pz - 1.6));
  B.build(scene); return vine;
}

/* ---------- farm pond: earthen banks, caustics on the bed, planar reflection with Fresnel ---------- */
function pond(scene, tuftTex) {
  const { x: X, z: Z, a: A, b: B, y: Y } = POND, nx = 72, nz = 96, p = [], ix = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X + (i / nx * 2 - 1) * A * 1.32, z = Z + (j / nz * 2 - 1) * B * 1.32, f = pondF(x, z), inn = 1 - sst(.35, 1.0, f), bank = sst(.82, 1.12, f) * (1 - sst(1.25, 1.7, f)); p.push(x, -2.3 * inn - (1 - sst(.9, 1.05, f)) * .25 + bank * (.62 + .16 * fbm(x * .7, z * .7, 3)) + .012, z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; ix.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  const bed = new T.Mesh(g, patch(new T.MeshStandardMaterial({ roughness: 1 }), { key: 'bed', vp: 'varying vec3 vW;', v: [['#include <begin_vertex>', '#include <begin_vertex>\nvW=position;']],
    fp: `varying vec3 vW;uniform sampler2D uDirt,uGrass;uniform float uT,uWet;${NOISE}
     float ca(vec2 p){float c=0.;vec2 q=p;for(int i=0;i<3;i++){float t=uT*(.55+.13*float(i));q+=vec2(cos(t-q.y*1.3)+sin(t+q.x),sin(t-q.x*1.1)+cos(t*1.2+q.y))*.42;c+=1./length(vec2(p.x/(sin(q.x+t)/.055),p.y/(cos(q.y+t)/.055)));p*=1.17;}return pow(clamp(abs(sin(q.x*1.7)*cos(q.y*1.7)),0.,1.),.35);}`,
    f: [['#include <color_fragment>', `vec2 p=vW.xz;vec3 di=texture2D(uDirt,p*.45).rgb*.6+texture2D(uDirt,p.yx*.13).rgb*.4,gr=texture2D(uGrass,p*.3).rgb;float m=fb(p*.5);float d=max(0.,${Y.toFixed(2)}-vW.y);vec3 c=di*vec3(1.75,1.5,1.25)*(.7+.6*m);c=mix(c,gr*vec3(.72,.60,.50),smoothstep(.12,.42,vW.y+(m-.5)*.5)*.8);c*=mix(1.,.45,smoothstep(.12,-.05,vW.y-(${Y.toFixed(2)}))*step(vW.y,.2));
     if(d>0.){vec2 k=p*1.15;float w=pow(1.-abs(sin(k.x*2.1+sin(k.y*1.7+uT*1.1)*1.6+uT*.6)*sin(k.y*1.9+sin(k.x*1.5-uT*.9)*1.6-uT*.5)),7.)+pow(1.-abs(sin(k.x*1.3-k.y*1.6+sin(k.x*2.2+uT)*1.3)),9.)*.7;c+=c*uSunC*w*.85*exp(-d*1.1)*(1.-uStorm*.9)*(1.-uNight);c*=exp(-d*vec3(1.5,.75,.95));}c*=1.-.3*uWet*(1.-smoothstep(0.,.01,d));diffuseColor.rgb=c;`]] })); bed.receiveShadow = true; scene.add(bed);
  const rt = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, samples: 2 }), tm = { value: new T.Matrix4() };
  const wm = new T.ShaderMaterial({ transparent: true, uniforms: { ...U, tR: { value: rt.texture }, uTM: tm, uOn: { value: 1 } }, vertexShader: 'uniform mat4 uTM;varying vec4 vR;varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vR=uTM*vec4(vW,1.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec4 vR;varying vec3 vW;uniform sampler2D tR;uniform float uT,uOn,uWet;${SKY}${NOISE}
     float hgt(vec2 p){return vn(p*1.3+uT*vec2(.5,.35))*.5+vn(p*2.9-uT*vec2(.4,.7))*.28+vn(p*7.+uT*vec2(1.1,-.6))*.12;}
     void main(){vec2 p=vW.xz;float am=.030+.10*uStorm;float e=.06;float h=hgt(p);vec2 g=vec2(hgt(p+vec2(e,0.))-h,hgt(p+vec2(0.,e))-h)/e*am;
      if(uStorm>.6){vec2 c=floor(p*1.6),f=fract(p*1.6)-.5;float r=h2(c+floor(uT*1.7+h2(c)*9.));float t=fract(uT*1.7+h2(c)*9.),d=length(f-(vec2(h2(c+3.),h2(c+7.))-.5)*.5);g+=normalize(f+.001)*sin((d-t*.5)*60.)*exp(-abs(d-t*.5)*26.)*(1.-t)*.35*step(.35,r)*smoothstep(.6,.8,uStorm);}
      vec3 V=normalize(cameraPosition-vW),n=normalize(vec3(-g.x,1.,-g.y));float D=length(cameraPosition-vW);n=normalize(mix(n,vec3(0.,1.,0.),smoothstep(20.,120.,D)*.8));float fr=.02+.98*pow(1.-max(dot(n,V),0.),5.);
      vec2 u=vR.xy/vR.w+n.xz*vec2(.55,.9)*.16*vec2(1.,1.);vec3 R=reflect(-V,n);R.y=abs(R.y);vec3 rf=uOn>.5?texture2D(tR,clamp(u,.002,.998)).rgb:skyBase(R);
      float sp=pow(max(dot(R,uSunD),0.),420.)*(1.-uStorm*.95)*(1.-uNight);vec3 deep=(uHor*.10+uTop*.16)*vec3(.55,.85,.72);
      float a=clamp(fr*1.25+.20,0.,1.);gl_FragColor=vec4(mix(deep,rf,clamp(fr*1.35+.10,0.,1.))+uSunC*sp*3.,mix(a,1.,.35));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }` });
  const wg = new T.PlaneGeometry(A * 2.08, B * 2.08); wg.rotateX(-Math.PI / 2); const water = new T.Mesh(wg, wm); water.position.set(X, Y, Z); water.renderOrder = 5; scene.add(water);
  const reeds = []; for (let i = 0; i < 520; i++) { const a = rnd() * 6.283, c = Math.cos(a), s = Math.sin(a), k = rr(.985, 1.10), e = 2 / 3.2; const x = X + Math.sign(c) * Math.pow(Math.abs(c), e) * A * k, z = Z + Math.sign(s) * Math.pow(Math.abs(s), e) * B * k; if (rnd() < .5 + .5 * Math.sin(a * 5)) reeds.push([x, z, rr(.5, 1.5), rnd() * 6, [rr(.34, .5), rr(.44, .56), rr(.16, .24)]]); } scene.add(tufts(tuftTex, reeds, 'r'));
  const c2 = new T.PerspectiveCamera(), pl = new T.Plane(), q = new T.Vector4(), cp = new T.Vector4();
  return { water, rt, size(w, h) { rt.setSize(Math.max(8, w >> 1), Math.max(8, h >> 1)); },
    reflect(R, scene, cam, hide) { // 07 planar reflection: the scene again from a mirrored eye, clipped at the water
      c2.projectionMatrix.copy(cam.projectionMatrix); c2.position.set(cam.position.x, 2 * Y - cam.position.y, cam.position.z); const f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); c2.up.set(0, 1, 0); c2.lookAt(c2.position.x + f.x, c2.position.y - f.y, c2.position.z + f.z); c2.updateMatrixWorld(); c2.matrixWorldInverse.copy(c2.matrixWorld).invert();
      tm.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c2.projectionMatrix).multiply(c2.matrixWorldInverse);
      pl.set(new T.Vector3(0, 1, 0), -Y + .03).applyMatrix4(c2.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = c2.projectionMatrix.elements; q.x = (Math.sign(cp.x) + e[8]) / e[0]; q.y = (Math.sign(cp.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14]; cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
      const h = [water, bed, ...hide].filter(o => o.visible); h.forEach(o => { o.visible = false; }); R.setRenderTarget(rt); R.clear(); R.render(scene, c2); h.forEach(o => { o.visible = true; }); R.setRenderTarget(null); } };
}
/* a few birds, so the sky is alive */
function birds(scene) { const n = 16, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.12, 0, 0, .16, .62, 0, .05, 0, 0, .16, 0, 0, -.12, -.62, 0, .05], 3)); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([rr(-9, 9), rr(-3, 3), rr(-9, 9), rnd() * 6], i * 4); g.setAttribute('aI', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = patch(new T.MeshBasicMaterial({ color: 0x1c1a18, side: T.DoubleSide }), { key: 'bird', vp: 'attribute vec4 aI;uniform float uT;', v: [['#include <begin_vertex>', `float t=uT*.055+floor(aI.w)*.02;vec3 c=vec3(sin(t)*95.,34.+sin(t*2.)*5.,-60.+cos(t)*70.);vec2 d=normalize(vec2(cos(t)*95.,-sin(t)*70.));vec3 q=position;q.y+=abs(position.x)*sin(uT*7.+aI.w*3.)*.75*step(.0,sin(uT*.7+aI.w)+.55);vec3 transformed=c+aI.xyz+vec3(q.x*d.y+q.z*d.x,q.y,-q.x*d.x+q.z*d.y)*1.15;`]] }); const o = new T.Mesh(g, m); o.frustumCulled = false; scene.add(o); return o; }

/* ---------- falling hail and rain, ice on the ground ---------- */
function weather(scene) {
  const mk = (n, vs, fs, mode) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); const id = new Float32Array(n).map((_, i) => i); g.setAttribute('aN', new T.BufferAttribute(id, 1)); const m = new T.ShaderMaterial({ uniforms: { ...U, uC: { value: new T.Vector3() }, uA: { value: 0 }, uPx: { value: 1 } }, vertexShader: 'attribute float aN;uniform float uT,uPx;uniform vec3 uC;varying float vA;float hs(float n){return fract(sin(n)*43758.5453);}' + vs, fragmentShader: 'varying float vA;uniform float uA,uFlash;' + fs, transparent: true, depthWrite: false }); const o = mode === 'l' ? new T.LineSegments(g, m) : new T.Points(g, m); o.frustumCulled = false; scene.add(o); return o; };
  const rain = mk(9000, `void main(){float f=floor(aN/2.),e=mod(aN,2.);float a=hs(f*12.99+.3),b=hs(f*78.23+.7),s=hs(f*39.42+.1);float y=mod(s*18.-uT*(17.+7.*s),18.);vec3 p=uC+vec3((a-.5)*40.+y*.10,y-1.,(b-.5)*40.-y*.22)+vec3(.05,.62,-.14)*e;vec4 v=viewMatrix*vec4(p,1.);vA=smoothstep(.6,3.,-v.z)*smoothstep(30.,8.,-v.z)*(1.-e*.7);gl_Position=projectionMatrix*v;}`, `void main(){gl_FragColor=vec4(mix(vec3(.50,.57,.70),vec3(1.),uFlash*.7),vA*uA*.20);}`, 'l');
  const hail = mk(2600, `void main(){float a=hs(aN*12.99),b=hs(aN*78.23),s=hs(aN*39.42);float ph=fract(s+uT*(.62+.3*s));float y=ph<.86?(1.-ph/.86)*15.:sin((ph-.86)/.14*3.14159)*(.25+.35*a);vec3 p=uC+vec3((a-.5)*30.+y*.12,y+.03,(b-.5)*30.-y*.18);vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((5.+7.*fract(s*7.))/max(-v.z,1.)*uPx*.62,1.2,3.2*uPx);vA=smoothstep(1.,3.,-v.z);}`, `void main(){vec2 q=gl_PointCoord-.5;float r=length(q);if(r>.5)discard;float l=.45+.55*smoothstep(.45,-.35,q.y+q.x*.4);gl_FragColor=vec4(vec3(.60,.68,.80)*l*(1.25+.5*uFlash),vA*uA*smoothstep(.5,.36,r)*.95);}`, 'p');
  const n = 2600, g = new T.InstancedBufferGeometry(), ic = new T.IcosahedronGeometry(1, 1); g.setAttribute('position', ic.attributes.position); g.setAttribute('normal', ic.attributes.normal); g.setAttribute('uv', ic.attributes.uv); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([rnd() * 14, rnd() * 14, rr(.006, .017), rnd()], i * 4); g.setAttribute('aI', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const uI = { value: 0 }, m = patch(new T.MeshStandardMaterial({ color: 0xdfe9f2, roughness: .25 }), { key: 'ice', u: { uIce: uI }, vp: 'attribute vec4 aI;uniform float uIce;uniform vec3 uCam;', v: [['#include <begin_vertex>', 'vec2 b=aI.xy+floor((uCam.xz-aI.xy)/14.+.5)*14.;float k=step(aI.w,uIce)*(.5+.5*uIce);vec3 transformed=vec3(b.x,.012,b.y)+position*vec3(1.,.82,1.)*aI.z*k;if(k<.01)transformed.y=-9.;']] }); const ice = new T.Mesh(g, m); ice.frustumCulled = false; scene.add(ice);
  return { rain, hail, ice, uI };
}

/* ================= public API ================= */
export async function createWorld(canvas, { onProgress = () => { }, base = '' } = {}) {
  const R = new T.WebGLRenderer({ canvas, context: canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }) || undefined });
  R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; R.info.autoReset = false; let post = null; try { post = createPost(R); } catch (e) { console.warn('post off', e.message); }
  const names = { wheat: 'wheat.webp', can: 'canopy.jpg', lod: 'lodged.jpg', dirt: 'dirt.jpg', grass: 'grass.jpg', rock: 'rock.jpg', dirtN: 'dirt_n.jpg', roof: 'roof.jpg', roofN: 'roof_n.jpg', plaster: 'plaster.jpg', plasterN: 'plaster_n.jpg', tin: 'tin.jpg', wood: 'wood.jpg', brick: 'brick.jpg', bark: 'bark.jpg', barkN: 'bark_n.jpg', leafN: 'leaf_neem.webp', leafM: 'leaf_mango.webp', cards: 'treecards.webp', tuft: 'tuft.webp' };
  const ks = Object.keys(names), tx = {}, tot = ks.length + 1; let done = 0; const L = new T.TextureLoader(), tick = k => onProgress(++done / tot, k);
  let bin, hdr;
  await Promise.all([...ks.map(async k => { const t = tx[k] = await L.loadAsync(base + 'tex/' + names[k]); if (!/N$/.test(k)) t.colorSpace = T.SRGBColorSpace; if (!['wheat', 'cards', 'leafN', 'leafM', 'tuft'].includes(k)) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; tick(k); }), fetch(base + 'tex/trees.json').then(r => r.json()).then(j => { hdr = j.h; const d = atob(j.b), u = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) u[i] = d.charCodeAt(i); bin = u.buffer; tick('trees'); })]);
  U.uCan.value = tx.can; U.uLod.value = tx.lod; U.uDirt.value = tx.dirt; U.uGrass.value = tx.grass; U.uRock.value = tx.rock; U.uDirtN.value = tx.dirtN;
  const dData = new Uint8Array(100), dT = new T.DataTexture(dData, 10, 10, T.RedFormat); dT.magFilter = dT.minFilter = T.LinearFilter; dT.needsUpdate = true; U.uDmg.value = dT;
  const scene = new T.Scene(); scene.fog = new T.Fog(0xffffff, 1, 2); const cam = new T.PerspectiveCamera(44, 1.6, .08, 9000), W = {};
  const sun = new T.DirectionalLight(0xffffff, 1), hemi = new T.HemisphereLight(0xffffff, 0x554433, 1), torch = new T.SpotLight(0xffe2b0, 0, 60, .30, .65, 1.4), lamp = new T.PointLight(0xff9a3c, 0, 34, 1.7); lamp.position.set(HOUSE[0] - .8, 2.5, HOUSE[1] + 3.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 3.2; scene.add(sun, sun.target, hemi, torch, torch.target, lamp);
  const dome = skyDome(); scene.add(dome); scene.add(terrain());
  const wA = wheat(tx.wheat, 11000, true), wB = wheat(tx.wheat, 21000, false); scene.add(wA, wB);
  const vine = build(scene, tx, W), fromAbove = trees(scene, bin, hdr, tx, tx.cards);
  const G = []; const col = () => rnd() < .55 ? [rr(.55, .8), rr(.5, .62), rr(.2, .3)] : [rr(.3, .45), rr(.42, .55), rr(.14, .22)];
  for (let i = 0; i < 5200; i++) { const s = rnd() < .5 ? -1 : 1, k = 35.4 + Math.pow(rnd(), 1.4) * 4.2, u = rr(-41, 41); G.push(rnd() < .5 ? [s * k, u, rr(.25, .8), rnd() * 6, col()] : [u, s * k, rr(.25, .8), rnd() * 6, col()]); }
  for (let i = 0; i < 2600; i++) { const z = rr(-120, 110), s = rnd() < .5 ? -1 : 1; G.push([-50 - Math.sin(z * .021) * 2.5 + s * (2.9 + Math.pow(rnd(), 1.6) * 5), z, rr(.25, .75), rnd() * 6, col()]); }
  for (let i = 0; i < 700; i++) { const a = rnd() * 6.28, r = rr(15, 27); G.push([HOUSE[0] + Math.sin(a) * r * 1.2, HOUSE[1] + Math.cos(a) * r, rr(.2, .6), rnd() * 6, col()]); }
  for (let r = 0; r < 34; r++) for (let z = -33; z < 34; z += .62) if (pondF(42 + r * .85, z) > 1.8) G.push([42 + r * .85 + rr(-.05, .05), z + rr(-.1, .1), rr(.3, .42), rnd() * 6, [.40, .66, .36]]);
  scene.add(tufts(tx.tuft, G.filter(([x, z]) => !(Math.abs(x) < 35.1 && Math.abs(z) < 35.1)), 'g'));
  const vg = tufts(tx.leafM, vine.map(([x, z, y, a]) => [x, z, y, a, [rr(.85, 1.1), rr(.95, 1.15), .55]]), 'v'); vg.position.y = .55; scene.add(vg); scene.add(tufts(tx.leafN, [0, 1, 2, 3, 4].map(i => [HOUSE[0] - 5.5 + (i - 2) * .08, HOUSE[1] + 9, .9, i, [.9, 1.05, .8]]), 't')).children.at(-1).position.y = 1.2;
  const wx = weather(scene), pd = pond(scene, tx.tuft), bd = birds(scene);
  // the people come in a moment later, so the farm itself shows first
  let folk = null; const folkReady = fetch(base + 'tex/people.json').then(r => r.json()).then(j => { folk = createPeople(scene, T, j, patch); folk.THING.trac = () => W.tractor; Object.assign(folk.casts, CASTS); }).catch(e => console.warn('no people', e.message));
  // diyas on the verandah steps: the sign-in lights them one by one
  const dG = new T.SphereGeometry(.05, 10, 8), diyas = [], glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(.25, 'rgba(255,150,50,.45)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  for (let i = 0; i < 14; i++) { const g = new T.Group(), f = new T.Mesh(dG, new T.MeshBasicMaterial({ color: 0xffc56a, fog: false })), s = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); f.scale.set(.6, 1.5, .6); s.scale.setScalar(.42); g.add(f, s); g.position.set(HOUSE[0] - 6.4 + i * .985, .66, HOUSE[1] + 4.55); g.visible = false; scene.add(g); diyas.push(g); }
  // image-based light from our own sky
  const pm = new T.PMREMGenerator(R), envS = new T.Scene(), d2 = skyDome(); envS.add(d2); let env = null, envH = -99, lastEnv = 0;
  const S = { pos: [3, 1.62, 31], look: [0, 1.7, 0], h: 16.5 }, st = { flash: 0, bolt: 0, torch: 0, diya: 0, q: 1, shH: -9, shP: new T.Vector3(1e9, 0, 0), W: 1, H: 1, fov: 44 };
  const v2b = new T.Vector2(), ray = new T.Raycaster(), pl = new T.Plane(new T.Vector3(0, 1, 0), 0), v2 = new T.Vector2(), hit = new T.Vector3(), cur = { x: 0, z: 0, on: 0, has: false };
  const api = {
    S, get flashNow() { return st.flash; }, light: () => light(S.h),
    center(dx, dy) { st.dx = dx; st.dy = dy; api.resize(st.W, st.H, st.fx); },
    resize(w, h, fov) { st.W = w; st.H = h; st.fx = fov; if (st.dx || st.dy) cam.setViewOffset(w, h, -(st.dx || 0), -(st.dy || 0), w, h); else cam.clearViewOffset(); R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75) * st.q); R.setSize(w, h, false); cam.aspect = w / h; R.getDrawingBufferSize(v2b); post && post.resize(v2b.x, v2b.y); pd.size(v2b.x, v2b.y); st.fov = fov || (w / h < .8 ? 60 : w / h < 1.2 ? 52 : 44); cam.fov = st.fov; cam.updateProjectionMatrix(); },
    quality(q) { st.q = q; wA.geometry.instanceCount = wA.userData.max * clamp(q * 1.1, .45, 1) | 0; wB.geometry.instanceCount = wB.userData.max * clamp(q * 1.1, .45, 1) | 0; api.resize(st.W, st.H, st.fx); },
    setDamage(cells) { for (let i = 0; i < 100; i++) dData[i] = cells[i] ? 255 : 0; dT.needsUpdate = true; },
    pointer(nx, ny) { v2.set(nx, ny); cur.has = true; }, pointerOff() { cur.has = false; },
    ground() { return cur.has && cur.ok ? [cur.x, cur.z] : null; }, torch(v) { st.torch = v; }, diyas(n) { st.diya = n; },
    strike() { st.flash = 1; const f = Math.atan2(S.look[0] - S.pos[0], -(S.look[2] - S.pos[2])); st.bolt = f + (Math.random() - .5) * .7; U.uBolt.value.set(st.bolt, 1); },
    render(t, dt, calm) {
      const E = Object.assign(light(S.h), S.over || {}); st.flash = Math.max(0, st.flash - dt * (st.flash > .55 ? 5 : 2.2)); const fl = st.flash * (.72 + .28 * Math.sin(t * 61)) * E.night;
      U.uT.value = calm ? 3 : t; U.uTop.value.setRGB(...E.top); U.uHor.value.setRGB(...E.hor); U.uSunC.value.setRGB(...E.sun); U.uSunD.value.set(...E.dir).normalize(); U.uStorm.value = E.storm; U.uNight.value = E.night; U.uWet.value = E.wet; U.uFlat.value = E.flat; U.uFlash.value = Math.max(0, fl);
      cam.position.set(...S.pos); cam.lookAt(...S.look); cam.updateMatrixWorld(); U.uCam.value.copy(cam.position); fromAbove(S.pos[1]); R.toneMappingExposure = E.exp * .86;
      ray.setFromCamera(v2, cam); const g = ray.ray.intersectPlane(pl, hit); cur.ok = !!g && hit.distanceTo(cam.position) < 160; const near = cur.has && cur.ok; if (near) { cur.x = lerp(cur.x, hit.x, .3); cur.z = lerp(cur.z, hit.z, .3); } cur.on = lerp(cur.on, near ? 1 : 0, .12); U.uCur.value.set(cur.x, cur.z, cur.on);
      const lk = new T.Vector3(...S.look), low = E.dir[1] < .1; sun.color.setRGB(...E.sun).multiplyScalar(1 / Math.max(...E.sun)); sun.intensity = Math.max(...E.sun) * (1 - E.storm * .82) * 1.05 + fl * .8; if (fl > .05) sun.color.lerp(new T.Color(.8, .87, 1), .9);
      hemi.color.setRGB(E.top[0] * .55 + E.hor[0] * .45, E.top[1] * .55 + E.hor[1] * .45, E.top[2] * .55 + E.hor[2] * .45); hemi.groundColor.setRGB(E.hor[0] * .34, E.hor[1] * .27, E.hor[2] * .18); hemi.intensity = 2.5 + fl * 1.2;
      const f = new T.Vector3().subVectors(lk, cam.position), dist = clamp(f.length(), 10, 90); f.y = 0; f.normalize(); const c = new T.Vector3(cam.position.x, 0, cam.position.z).addScaledVector(f, dist * .72), ex = clamp(dist * .95 + cam.position.y * .6, 32, 95);
      if (Math.abs(S.h - st.shH) > .04 || c.distanceTo(st.shP) > ex * .06) { st.shH = S.h; st.shP.copy(c); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(U.uSunD.value.clone().setY(Math.max(.10, E.dir[1])).normalize(), 260); const s = sun.shadow.camera; s.left = s.bottom = -ex; s.right = s.top = ex; s.near = 1; s.far = 620; s.updateProjectionMatrix(); R.shadowMap.needsUpdate = true; }
      torch.intensity = st.torch * 260; torch.position.copy(cam.position).add(new T.Vector3(.25, -.25, 0)); torch.target.position.set(cur.x, .2, cur.z); torch.target.updateMatrixWorld();
      W.win.emissiveIntensity = E.night * 2.1; lamp.intensity = E.night * (26 + st.diya * 6) * (.94 + .06 * Math.sin(t * 9)); diyas.forEach((d, i) => { d.visible = i < st.diya; if (d.visible) d.children[1].scale.setScalar(.40 + .05 * Math.sin(t * 8 + i * 2)); });
      const rn = clamp((E.storm - .5) * 2, 0, 1) * clamp(E.night * 1.3 - .1, 0, 1); wx.rain.visible = rn > .02; wx.hail.visible = E.hail > .02; for (const o of [wx.rain, wx.hail]) { o.material.uniforms.uC.value.set(cam.position.x + f.x * 9, 0, cam.position.z + f.z * 9); o.material.uniforms.uPx.value = st.H * R.getPixelRatio() / 900 * 4; } wx.rain.material.uniforms.uA.value = rn; wx.hail.material.uniforms.uA.value = E.hail; wx.ice.visible = E.ice > .02; wx.uI.value = E.ice;
      if (Math.abs(S.h - envH) > .3 && (S.force || t - lastEnv > .5)) { envH = S.h; lastEnv = t; const old = env; env = pm.fromScene(envS, 0, .1, 10); scene.environment = env.texture; scene.environmentIntensity = .34; old && old.dispose(); }
      if (folk) { folk.cast(S.cast || (S.h < 19.6 ? 'before' : S.h < 29.6 ? 'night' : 'after')); W.tractor.root.visible = true; folk.update(S.act ?? t, .25 + .75 * (1 - E.night), cam); if (folk.now?.length && !calm) R.shadowMap.needsUpdate = true; }
      R.info.reset(); bd.visible = E.night < .5 && E.storm < .5;
      // which techniques run depends on how fast this machine is
      const near2 = Math.hypot(S.pos[0] - POND.x, S.pos[2] - POND.z), pv = new T.Vector3(POND.x, 0, POND.z).project(cam), see = pv.z < 1 && Math.abs(pv.x) < 1.9 && Math.abs(pv.y) < 1.9 && near2 < 190, rf = see && st.q > .55; pd.water.material.uniforms.uOn.value = rf ? 1 : 0;
      if (rf) { const sh = R.shadowMap.needsUpdate; pd.reflect(R, scene, cam, [wA, wx.rain, wx.hail, wx.ice]); if (sh) R.shadowMap.needsUpdate = false; }
      const mist = (E.mist ?? (Math.max(0, 1 - Math.abs(S.h - 30.6) / 1.7) * .78 + E.night * .35 + E.storm * .16 + .05)) * (S.pos[1] > 40 ? .45 : 1);
      if (post && st.q > .5) { R.setRenderTarget(post.main); R.clear(); R.render(scene, cam); post.render(cam, U, { exp: R.toneMappingExposure, mist: st.q > .6 ? mist : 0, shaft: st.q > .6 ? (1 - E.night) * (1 - E.storm) * .34 : 0, ao: st.q > .7, bloom: .05 + E.night * .02, t }); }
      else { R.setRenderTarget(null); R.render(scene, cam); }
      return E;
    },
    project(x, y, z) { const p = new T.Vector3(x, y, z).project(cam); return { x: (p.x * .5 + .5) * st.W, y: (.5 - p.y * .5) * st.H, on: p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1 }; },
    snap(w = 960, q = .82) { const o = { W: st.W, H: st.H, q: st.q, pr: R.getPixelRatio(), fx: st.fx }; R.setPixelRatio(1); R.setSize(w, w * .75, false); post && post.resize(w, w * .75); pd.size(w, w * .75); cam.clearViewOffset(); cam.aspect = 4 / 3; cam.fov = 48; cam.updateProjectionMatrix(); api.render(U.uT.value, 0, false); const c = document.createElement('canvas'); c.width = w; c.height = w * .75; c.getContext('2d').drawImage(canvas, 0, 0); api.resize(o.W, o.H, o.fx); return c; },
    folkReady, folk: () => folk, fovNow: () => st.fov, info: () => R.info.render, renderer: R
  };
  return api;
}
