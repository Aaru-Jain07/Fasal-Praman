// The picture pipeline: ambient occlusion, volumetric mist, light shafts, bloom and ACES tone mapping, written as plain full-screen passes.
import * as T from '../vendor/three.min.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}';
const COM = `varying vec2 v;uniform sampler2D tD;uniform mat4 uIP,uCW;uniform vec2 uR;uniform float uT;
vec3 vp(vec2 u){float d=texture2D(tD,u).r;vec4 p=uIP*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
export function createPost(R) {
  const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const S = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), depthTest: false, depthWrite: false, toneMapped: false });
  const go = (m, t) => { quad.material = m; R.setRenderTarget(t); R.render(scene, cam); }, rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o });
  const main = rt({ samples: 4, depthBuffer: true }); main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const aoT = rt({ type: T.UnsignedByteType }), voT = rt(), bl = Array.from({ length: 5 }, () => rt()), up = Array.from({ length: 4 }, () => rt()), M4 = () => new T.Matrix4();
  // 04 ambient occlusion: 12 taps on a spiral, normals rebuilt from depth
  const ao = S(COM + `vec2 v0(){return v;}void main(){vec2 v=(floor(v0()*uR+.25)+.5)/uR;/* on a pixel centre: halfway between two pixels draws dark bands */vec3 p=vp(v);if(-p.z>150.){gl_FragColor=vec4(1.);return;}vec2 e=1./uR;vec3 a=vp(v+vec2(e.x,0.))-p,b=p-vp(v-vec2(e.x,0.)),c=vp(v+vec2(0.,e.y))-p,d=p-vp(v-vec2(0.,e.y));
    vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));float r=clamp(.55-p.z*.018,.5,2.2),ph=ign(gl_FragCoord.xy)*6.283,o=0.;float px=r*uIP[1][1]>0.?r/(-p.z*uIP[1][1]*2.):.01;
    for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,t=ph+float(i)*2.4;vec2 u=v+vec2(cos(t)*uR.y/uR.x,sin(t))*px*k;vec3 q=vp(u)-p;float l=length(q);o+=max(0.,dot(n,q)/max(l,.001)-.12)*smoothstep(r*1.6,r*.3,l);}
    gl_FragColor=vec4(vec3(clamp(1.-o/12.*2.1,0.,1.)),1.);}`, { tD: null, uIP: M4(), uCW: M4(), uR: new T.Vector2(), uT: 0 });
  // 10 volumetric mist (ray-marched, noisy, hugs the ground) + sun shafts through trees and hills
  const vo = S(COM + `uniform vec3 uCam,uSunD,uSunC,uHor;uniform vec2 uSun;uniform float uMist,uShaft;uniform sampler2D tC;
    float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){vec3 p=vp(v);float L=min(length(p),420.);vec3 d=normalize((uCW*vec4(p,0.)).xyz);float j=ign(gl_FragCoord.xy),tr=1.;vec3 c=vec3(0.);float s=pow(max(dot(d,uSunD),0.),6.);vec3 li=uHor*.75+uSunC*(.05+.42*s);
    if(uMist>.01)for(int i=0;i<10;i++){float t0=float(i)/10.,t1=float(i+1)/10.;float a=L*t0*t0,b=L*t1*t1,t=mix(a,b,j);vec3 q=uCam+d*t;float de=uMist*.028*exp(-max(q.y,0.)*.42)*(.25+1.5*n3(q*vec3(.05,.22,.05)+vec3(uT*.05,0.,uT*.09)))*smoothstep(1.,14.,t);float ab=exp(-de*(b-a));c+=li*(1.-ab)*tr;tr*=ab;}
    if(uShaft>.01){vec2 u=v,dl=(uSun-v)/22.*.85;u+=dl*j;float w=1.,g=0.;for(int i=0;i<22;i++){vec2 uu=clamp(u,0.,1.);g+=step(.99999,texture2D(tD,uu).r)*w*step(0.,u.y)*min(1.,dot(texture2D(tC,uu).rgb,vec3(.25)));u+=dl;w*=.95;}c+=uSunC*g/22.*uShaft*smoothstep(1.1,.0,length((uSun-v)*vec2(uR.x/uR.y,1.)));}
    gl_FragColor=vec4(c,tr);}`, { tD: null, tC: null, uIP: M4(), uCW: M4(), uR: new T.Vector2(), uT: 0, uCam: new T.Vector3(), uSunD: new T.Vector3(), uSunC: new T.Color(), uHor: new T.Color(), uSun: new T.Vector2(), uMist: 0, uShaft: 0 });
  // 11 bloom: bright parts, five halvings, then back up
  const dn = S(`varying vec2 v;uniform sampler2D t;uniform vec2 e;uniform float k,x;void main(){vec3 c=texture2D(t,v+e*vec2(-1.,-1.)).rgb+texture2D(t,v+e*vec2(1.,-1.)).rgb+texture2D(t,v+e*vec2(-1.,1.)).rgb+texture2D(t,v+e).rgb;c*=.25;if(k>0.){c=min(c*x,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(k,k*2.2,l);}gl_FragColor=vec4(c,1.);}`, { t: null, e: new T.Vector2(), k: 0, x: 1 });
  const ups = S(`varying vec2 v;uniform sampler2D t,b;uniform vec2 e;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){float w=(i==0?2.:1.)*(j==0?2.:1.);c+=texture2D(t,v+e*vec2(float(i),float(j))).rgb*w;}gl_FragColor=vec4(c/16.+texture2D(b,v).rgb,1.);}`, { t: null, b: null, e: new T.Vector2() });
  // 12 ACES filmic curve (Stephen Hill fit), then sRGB, a light vignette and dither
  const fin = S(`varying vec2 v;uniform sampler2D tC,tA,tV,tB;uniform vec2 uR;uniform float uE,uB,uAo,uT;
    vec3 aces(vec3 c){c*=uE/.6;c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
    void main(){vec2 e=1.5/uR;float a=(texture2D(tA,v+e*vec2(-1.,-.5)).r+texture2D(tA,v+e*vec2(.5,-1.)).r+texture2D(tA,v+e*vec2(1.,.5)).r+texture2D(tA,v+e*vec2(-.5,1.)).r)*.25;vec4 m=(texture2D(tV,v+e*2.)+texture2D(tV,v-e*2.)+texture2D(tV,v+e*vec2(2.,-2.))+texture2D(tV,v+e*vec2(-2.,2.)))*.25;
    vec3 c=texture2D(tC,v).rgb*mix(1.,a,uAo)*m.a+m.rgb;c+=texture2D(tB,v).rgb/uE*uB;c=aces(c);c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));vec2 q=v-.5;c*=1.-dot(q,q)*.34;c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(c,1.);}`, { tC: null, tA: null, tV: null, tB: null, uR: new T.Vector2(), uE: 1, uB: .05, uAo: 1, uT: 0 });
  const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; const none = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); none.needsUpdate = true;
  let W = 4, H = 4; const sv = new T.Vector3();
  return {
    main, resize(w, h) { W = Math.max(8, w | 0); H = Math.max(8, h | 0); main.setSize(W, H); aoT.setSize(W >> 1, H >> 1); voT.setSize(W >> 2, H >> 2); bl.forEach((b, i) => b.setSize(Math.max(2, W >> i + 1), Math.max(2, H >> i + 1))); up.forEach((b, i) => b.setSize(Math.max(2, W >> i + 1), Math.max(2, H >> i + 1))); },
    render(cam3, U, o) { // o: {exp, mist, shaft, ao, bloom, t}
      const D = main.depthTexture, set = m => { m.uniforms.tD.value = D; m.uniforms.uIP.value.copy(cam3.projectionMatrixInverse); m.uniforms.uCW.value.copy(cam3.matrixWorld); m.uniforms.uT.value = o.t % 1000; };
      if (o.ao) { set(ao); ao.uniforms.uR.value.set(W, H); go(ao, aoT); }
      const V = vo.uniforms; sv.copy(cam3.position).addScaledVector(U.uSunD.value, 1000).project(cam3); const vis = sv.z < 1 && Math.abs(sv.x) < 1.6 && Math.abs(sv.y) < 1.6 ? 1 : 0, shaft = o.shaft * vis, useV = o.mist > .01 || shaft > .01;
      if (useV) { set(vo); V.tC.value = main.texture; V.uR.value.set(W, H); V.uCam.value.copy(cam3.position); V.uSunD.value.copy(U.uSunD.value); V.uSunC.value.copy(U.uSunC.value); V.uHor.value.copy(U.uHor.value); V.uSun.value.set(sv.x * .5 + .5, sv.y * .5 + .5); V.uMist.value = o.mist; V.uShaft.value = shaft; go(vo, voT); }
      if (o.bloom) { let s = main.texture, w = W, h = H; bl.forEach((b, i) => { dn.uniforms.t.value = s; dn.uniforms.e.value.set(1 / w, 1 / h); dn.uniforms.k.value = i ? 0 : 1.15; dn.uniforms.x.value = o.exp; go(dn, b); s = b.texture; w = b.width; h = b.height; }); s = bl[4]; for (let i = 3; i >= 0; i--) { ups.uniforms.t.value = s.texture; ups.uniforms.b.value = bl[i].texture; ups.uniforms.e.value.set(1 / s.width, 1 / s.height); go(ups, up[i]); s = up[i]; } }
      const F = fin.uniforms; F.tC.value = main.texture; F.tA.value = o.ao ? aoT.texture : white; F.tV.value = useV ? voT.texture : none; F.tB.value = o.bloom ? up[0].texture : none; F.uR.value.set(W, H); F.uE.value = o.exp; F.uB.value = o.bloom; F.uAo.value = o.ao ? 1 : 0; F.uT.value = o.t % 10; go(fin, null);
    }
  };
}
