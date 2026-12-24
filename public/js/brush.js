// The wheat bends under the pointer. The film is a flat picture, so each pixel is traced back to the ground and only straw-coloured
// pixels inside the 70 m field are pushed: houses, people and sky stay still. Near wheat moves more than far wheat, and every push springs back.
const N = 10, HALF = 35.4, TOP = .55;
export function createBrush() {
  const box = document.createElement('canvas'), pad = document.createElement('canvas'), gl = box.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec4 box,cur;uniform vec2 size;uniform vec3 E,F,R,U;uniform vec2 K;uniform vec4 q[${N}];uniform float T;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float straw(vec3 c){return smoothstep(.05,.16,c.r-c.b)*smoothstep(.02,.08,c.g-c.b)*smoothstep(.56,.64,c.g/max(c.r,.01))*smoothstep(.10,.22,c.r);}
void main(){vec2 uv=box.xy+vec2(v.x,1.-v.y)*box.zw;vec3 d=F+R*(uv.x*2.-1.)*K.x+U*(1.-uv.y*2.)*K.y;if(d.y>-.004){discard;}
 float k=(${TOP}-E.y)/d.y;vec3 g=E+d*k;float in_=smoothstep(0.,.8,${HALF}-abs(g.x))*smoothstep(0.,.8,${HALF}-abs(g.z));if(in_<.01)discard;
 vec2 X=vec2(v.x,1.-v.y)*size,D=vec2(0.);float z=max(k,1.),rad=clamp(1500./z,58.,125.),a=0.;/* reach on the screen: 60 to 125 px, larger for near wheat */
 for(int i=0;i<${N};i++){vec2 r=(X-q[i].xy)/rad;r.y*=1.35;float w=exp(-dot(r,r)*1.5);D+=w*q[i].zw;a+=w*length(q[i].zw);}
 vec2 r=(X-cur.xy)/rad;r.y*=1.35;float w=exp(-dot(r,r)*2.)*cur.z;D+=vec2(clamp(r.x*1.4,-1.,1.),.25)*w*.55;a+=w*.4;if(a<.012)discard;
 float s=n(X*vec2(.034,.014)),b=n(X*vec2(.16,.03));D*=.78+.44*s;float L=length(D);D*=min(1.,1./max(L,.001));L=min(L,1.);
 vec2 o=vec2(D.x,D.y*.35+.18*L)*rad*.30;o.x+=min(a,1.)*(3.2*sin(T*7.5+X.x*.045+s*5.)+1.2*sin(T*13.+X.x*.11));
 vec2 p=v,e=6./size,oo=vec2(o.x,-o.y)/size,ps=p-oo;vec3 m0=vec3(0.),m1=vec3(0.);/* a wide average: one dark stalk does not count as "not straw" */
 for(int i=0;i<6;i++){float t6=float(i)*1.047;vec2 w6=vec2(cos(t6),sin(t6))*e*(i<3?1.:.5);m0+=texture2D(t,p+w6).rgb;m1+=texture2D(t,ps+w6).rgb;}
 float m=straw(m0/6.)*straw(m1/6.)*in_;vec3 c=texture2D(t,p-oo*m).rgb;c=mix(c,texture2D(t,p).rgb,step(c.r,max(c.g,c.b)*1.02));c*=1.+m*min(a,1.)*(b-.5)*.10;
 vec2 f=smoothstep(vec2(0.),vec2(.06),v)*smoothstep(vec2(0.),vec2(.06),1.-v);float A=smoothstep(.012,.10,a)*f.x*f.y*m;gl_FragColor=vec4(c*A,A);}`));
  gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null; gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); gl.useProgram(P); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  let lost = false; box.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  const U = n => gl.getUniformLocation(P, n), u = Object.fromEntries(['box', 'cur', 'size', 'E', 'F', 'R', 'U', 'K', 'q', 'T'].map(n => [n, U(n)])), trail = [], bits = [], arr = new Float32Array(N * 4), px = pad.getContext('2d');
  let mx = -1, my = -1, moved = false, last = null, stay = 0, on = 0, still = 9, idle = .017, act = .017, n = 0;
  const api = {
    move(x, y) { mx = x; my = y; moved = true; }, get busy() { return trail.length + bits.length; }, hit: null,
    draw(g, cv, dpr, R, cam, k, dt, T, W, H) { // R: where the picture sits, cam: {p,f,r,u}, k: half-angle scales
      if (lost || mx < 0) return; const ray = (x, y) => { const a = ((x - R.x) / R.w * 2 - 1) * k[0], b = (1 - (y - R.y) / R.h * 2) * k[1], d = [0, 1, 2].map(i => cam.f[i] + cam.r[i] * a + cam.u[i] * b); if (d[1] > -.004) return null; const t = (TOP - cam.p[1]) / d[1], X = cam.p[0] + d[0] * t, Z = cam.p[2] + d[2] * t; return Math.abs(X) < HALF && Math.abs(Z) < HALF ? [X, Z, t] : null; };
      const h = api.hit = ray(mx, my), run = trail.length || on > .03; still += dt; if (run) { act += (dt - act) * .04; if (++n > 90 && act > .038 && act > idle * 1.6) { lost = true; return; } } else idle += (dt - idle) * .04; // too much for this computer: leave the wheat alone
      if (moved && h) { still = 0; if (last) { const dx = mx - last[0], dy = my - last[1], L = Math.hypot(dx, dy); if (L > 16) { const f = Math.min(1, .35 + L / 70) / L, rad = Math.max(58, Math.min(125, 1500 / h[2])); trail.push({ x: mx, y: my, dx: dx * f, dy: dy * f, t: 0 }); if (trail.length > N) trail.shift(); last = [mx, my]; if (L > 22 && bits.length < 16 && Math.random() < .6) bits.push({ x: mx + (Math.random() - .5) * rad * .5, y: my + (Math.random() - .5) * 12, vx: dx / L * 50 + (Math.random() - .5) * 70, vy: -45 - Math.random() * 60, a: Math.random() * 3, w: (Math.random() - .5) * 9, t: 0, s: rad / 125 }); } } else last = [mx, my]; }
      for (let i = trail.length - 1; i >= 0; i--) if ((trail[i].t += dt) > 1.9) trail.splice(i, 1);
      if (trail.length || on > .03) {
        const w = Math.min(W, 940), hh = Math.min(H, 600), x = Math.max(0, Math.min(W - w, mx - w / 2)), y = Math.max(0, Math.min(H - hh, my - hh / 2)), pw = Math.round(w * dpr), ph = Math.round(hh * dpr); if (pad.width !== pw || pad.height !== ph) { pad.width = box.width = pw; pad.height = box.height = ph; gl.viewport(0, 0, pw, ph); }
        px.drawImage(cv, x * dpr, y * dpr, pw, ph, 0, 0, pw, ph); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pad); arr.fill(0); trail.forEach((p, i) => { const a = Math.min(1, p.t * 14) * Math.exp(-p.t * 2.1) * Math.cos(p.t * 6.2); arr.set([p.x - x, p.y - y, p.dx * a, p.dy * a], i * 4); });
        gl.uniform4f(u.box, (x - R.x) / R.w, (y - R.y) / R.h, w / R.w, hh / R.h); gl.uniform4f(u.cur, stay ? stay[0] - x : 0, stay ? stay[1] - y : 0, on, 0); gl.uniform2f(u.size, w, hh); gl.uniform3fv(u.E, cam.p); gl.uniform3fv(u.F, cam.f); gl.uniform3fv(u.R, cam.r); gl.uniform3fv(u.U, cam.u); gl.uniform2fv(u.K, k); gl.uniform4fv(u.q, arr); gl.uniform1f(u.T, T % 600);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); g.drawImage(box, x, y, w, hh);
      }
      if (bits.length) { g.save(); g.lineCap = 'round'; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > 1.1) { bits.splice(i, 1); continue; } b.vy += 230 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; const L = 5.5 * b.s, c = Math.cos(b.a) * L, s = Math.sin(b.a) * L; g.globalAlpha = Math.min(1, (1.1 - b.t) * 1.6) * .85; g.strokeStyle = i % 3 ? '#e2b65c' : '#b98432'; g.lineWidth = 1.5 * b.s; g.beginPath(); g.moveTo(b.x - c, b.y - s); g.lineTo(b.x + c, b.y + s); g.stroke(); } g.restore(); }
    }
  };
  return api;
}
