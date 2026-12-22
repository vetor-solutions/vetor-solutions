const V2 = `#version 300 es
precision highp float;precision highp int;
uniform mat3 uR;uniform vec3 uAlvo;uniform vec4 uP;uniform vec2 uTela;uniform float uDist,uT,uNasce,uFoco,uDpr;
uniform sampler2D uPos,uEst,uCor;
vec4 proj(vec3 p,out float w){vec3 v=uR*(p-uAlvo);w=uDist-v.z;return vec4(v.xy*uP.xy+uP.zw*w,0.,max(w,.0001));}
float perto(float w){return smoothstep(.05,.32,w);}
float fundo(float w){return mix(1.,.3,smoothstep(uDist-.75,uDist+.95,w));}
vec4 est(int i){return texelFetch(uEst,ivec2(i,0),0);}
vec3 cor(int i){return texelFetch(uCor,ivec2(i,0),0).rgb;}
vec4 no(int i){vec4 p=texelFetch(uPos,ivec2(i,0),0);float a=fract(float(i)*.6180339);float k=clamp(uNasce*1.7-a*.7,0.,1.);k=1.-pow(1.-k,3.);p.xyz*=mix(.12,1.,k);p.w*=k;return p;}
`;
const SH = {
dobra: [V2+`
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aX;
out vec4 vC;
void main(){float w;vec4 c=proj(aP,w);gl_Position=c;
 vec3 n=uR*aN,v=normalize(vec3(0.,0.,uDist)-uR*(aP-uAlvo));float f=dot(n,v);
 float rim=pow(clamp(1.-abs(f),0.,1.),1.6);float a=mix(.15,.6,rim)*(f>0.?1.:.22)*aX.x;
 float onda=pow(max(0.,sin(aP.z*2.4+aP.y*1.7-uT*.55+aX.y*.7)),14.);
 a*=perto(w)*mix(1.,.45,uFoco)*(1.+onda*1.5)*mix(1.5,1.,uNasce);
 vC=vec4(mix(vec3(.93,.52,.2),vec3(1.,.86,.62),rim*.6+onda*.4)*a,0.);}`,
`#version 300 es
precision mediump float;in vec4 vC;out vec4 o;void main(){o=vC;}`],

fio: [V2+`
layout(location=0) in vec2 aQ;layout(location=1) in vec2 aAB;layout(location=2) in vec4 aK;
out vec4 vC;out float vL;
vec3 curva(vec3 a,vec3 b,vec3 c,float t){return mix(mix(a,c,t),mix(c,b,t),t);}
void main(){int i=int(aAB.x),j=int(aAB.y);vec4 A=no(i),B=no(j);vec4 ea=est(i),eb=est(j);
 vec3 m=(A.xyz+B.xyz)*.5;float L=distance(A.xyz,B.xyz);vec3 C=m*.72+aK.xyz*L*.34;
 float t=aQ.x;vec3 p=curva(A.xyz,B.xyz,C,t),p2=curva(A.xyz,B.xyz,C,t+.02);
 float w,w2;vec4 c=proj(p,w),c2=proj(p2,w2);
 vec2 d=(c2.xy/c2.w-c.xy/c.w)*uTela;d=length(d)>1e-5?normalize(d):vec2(1.,0.);
 float viz=max(ea.g,eb.g),acesa=mix(ea.r*eb.r,viz,uFoco);
 float ponta=pow(abs(t*2.-1.),6.);
 float gr=(uDpr*(.8+1.6*viz*uFoco)+ponta*min(A.w,B.w)*uP.y*uTela.y*.22/max(w,.1));
 c.xy+=vec2(-d.y,d.x)*aQ.y*(gr+uDpr*.6)/uTela*c.w*2.*.5;
 gl_Position=c;vL=aQ.y;
 vec3 k=mix(mix(cor(i),cor(j),t),vec3(1.,.66,.33),.42*(1.-viz*uFoco));
 float al=aK.w*mix(.12,mix(.05,.95,viz),uFoco)*acesa*ea.b*eb.b*fundo(w)*perto(w)*smoothstep(.55,1.,uNasce);
 if(w<.03)al=0.;
 vC=vec4(k*al,0.);}`,
`#version 300 es
precision mediump float;in vec4 vC;in float vL;out vec4 o;void main(){o=vC*(1.-vL*vL);}`],

pulso: [V2+`
layout(location=0) in vec2 aAB;layout(location=1) in vec4 aK;layout(location=2) in vec2 aF;
out vec4 vC;
void main(){int i=int(aAB.x),j=int(aAB.y);vec4 A=no(i),B=no(j);vec4 ea=est(i),eb=est(j);
 vec3 m=(A.xyz+B.xyz)*.5;float L=distance(A.xyz,B.xyz);vec3 C=m*.72+aK.xyz*L*.34;
 float t=fract(uT*aF.y/(.35+L)+aF.x);vec3 p=mix(mix(A.xyz,C,t),mix(C,B.xyz,t),t);
 float w;gl_Position=proj(p,w);float viz=max(ea.g,eb.g);
 float al=mix(.75,viz*1.5,uFoco)*ea.r*eb.r*ea.b*eb.b*fundo(w)*perto(w)*smoothstep(0.,.12,t)*smoothstep(1.,.88,t)*smoothstep(.8,1.,uNasce);
 gl_PointSize=clamp(uDpr*(1.4+4.2/max(w,.3)),2.,22.);
 vC=vec4(mix(mix(cor(i),cor(j),t),vec3(1.,.95,.84),.55)*al,0.);if(al<.01)gl_Position=vec4(9.,9.,0.,1.);}`,
`#version 300 es
precision mediump float;in vec4 vC;out vec4 o;void main(){float d=length(gl_PointCoord*2.-1.);o=vC*smoothstep(1.,.0,d);}`],

ramo: [V2+`
layout(location=0) in vec4 aP;layout(location=1) in float aI;
out vec4 vC;
void main(){int i=int(aI);vec4 A=no(i);vec4 e=est(i);float w;
 vec3 g=aP.xyz*(1.+.05*sin(uT*.9+aP.w*9.+aI));gl_Position=proj(A.xyz+g*smoothstep(.5,1.,uNasce),w);
 float al=(1.-aP.w)*(.42+.7*e.g*uFoco)*mix(.1,1.,e.r)*e.b*fundo(w)*perto(w);
 vC=vec4(mix(cor(i),vec3(1.,.8,.55),.3)*al,0.);}`,
`#version 300 es
precision mediump float;in vec4 vC;out vec4 o;void main(){o=vC;}`],

no: [V2+`
layout(location=0) in vec2 aQ;layout(location=1) in vec2 aI;
out vec2 vU;out vec4 vC;out vec3 vF;
void main(){int i=int(aI.x);vec4 A=no(i);vec4 e=est(i);float w;vec4 c=proj(A.xyz,w);
 float r=A.w*(1.+.35*e.g*uFoco)*(1.+.05*sin(uT*1.6+aI.x));
 float px=max(r*uP.y*uTela.y*.5/max(w,.05),uDpr*1.5);px=min(px,uDpr*34.);
 c.xy+=aQ*px*4.5/uTela*2.*c.w;if(w<.05)c=vec4(9.,9.,0.,1.);gl_Position=c;vU=aQ*4.5;
 float l=mix(.13,1.,e.r)*e.b*fundo(w)*perto(w);
 vC=vec4(cor(i),l);vF=vec3(aI.y,float(i%7)*.9,e.g*uFoco);}`,
`#version 300 es
precision highp float;in vec2 vU;in vec4 vC;in vec3 vF;out vec4 o;
void main(){float d=length(vU),a=atan(vU.y,vU.x)+.3*sin(d*2.6+vF.y*3.)+.12*sin(d*6.-vF.y);
 float b=1.;if(vF.x>0.){float h=.5+.5*sin(a*vF.x+vF.y),g=.5+.5*sin(a*(vF.x-2.)-vF.y*2.);b=.74+h*h*(.38+.95*g*h);}
 float s=smoothstep(b+.1,b-.22,d);
 float halo=exp(-d*1.25)*.34*smoothstep(4.5,2.6,d);
 float miolo=smoothstep(.62,.0,d);
 vec3 k=mix(vC.rgb*(.42+.75*exp(-d*.9)),vec3(1.,.97,.9),miolo*.75);
 float anel=vF.z*smoothstep(.13,.0,abs(d-2.));
 o=vec4((k*s*(.9+miolo*.7)+vC.rgb*halo+vec3(1.,.95,.85)*anel)*vC.a,s*.9*vC.a);}`]
};
const TELA = `#version 300 es
out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const CLARO = `#version 300 es
precision mediump float;in vec2 u;uniform sampler2D uA;uniform vec2 uPx;uniform float uCorte;out vec4 o;
void main(){vec3 c=texture(uA,u+uPx*vec2(.5,.5)).rgb+texture(uA,u+uPx*vec2(-.5,.5)).rgb+texture(uA,u+uPx*vec2(.5,-.5)).rgb+texture(uA,u-uPx*.5).rgb;c*=.25;
float l=max(c.r,max(c.g,c.b));o=vec4(min(c,vec3(4.))*smoothstep(uCorte,uCorte+.5,l+.0001),1.);}`;
const BORRA = `#version 300 es
precision mediump float;in vec2 u;uniform sampler2D uA;uniform vec2 uPx;out vec4 o;
void main(){vec3 c=texture(uA,u).rgb*.227;c+=(texture(uA,u+uPx*1.385).rgb+texture(uA,u-uPx*1.385).rgb)*.316;c+=(texture(uA,u+uPx*3.23).rgb+texture(uA,u-uPx*3.23).rgb)*.0703;o=vec4(c,1.);}`;
const FIM = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D uA,uB,uC;uniform vec2 uCentro;uniform float uAsp,uLuz;out vec4 o;
float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=texture(uA,u).rgb+texture(uB,u).rgb*.42*uLuz+texture(uC,u).rgb*.5*uLuz;
vec2 d=(u-uCentro)*vec2(uAsp,1.);float k=exp(-dot(d,d)*3.4);
c=1.-exp(-c*1.35);c+=mix(vec3(.018,.026,.025),vec3(.075,.062,.045),k);
o=vec4(c+(r(gl_FragCoord.xy)-.5)/200.,1.);}`;

// ruído
const tab = new Uint8Array(512);
{ let s = 1370; const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]] } for (let i = 0; i < 512; i++) tab[i] = p[i & 255] }
const gr = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v) };
function ruido(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
  const f = t => t * t * t * (t * (t * 6 - 15) + 10), u = f(x), v = f(y), w = f(z), a = X & 255, b = Y & 255, c = Z & 255, m = (t, p, q) => p + t * (q - p);
  const A = tab[a] + b, AA = tab[A & 255] + c, AB = tab[(A + 1) & 255] + c, B = tab[(a + 1) & 255] + b, BA = tab[B & 255] + c, BB = tab[(B + 1) & 255] + c;
  return m(w, m(v, m(u, gr(tab[AA & 255], x, y, z), gr(tab[BA & 255], x - 1, y, z)), m(u, gr(tab[AB & 255], x, y - 1, z), gr(tab[BB & 255], x - 1, y - 1, z))),
    m(v, m(u, gr(tab[(AA + 1) & 255], x, y, z - 1), gr(tab[(BA + 1) & 255], x - 1, y, z - 1)), m(u, gr(tab[(AB + 1) & 255], x, y - 1, z - 1), gr(tab[(BB + 1) & 255], x - 1, y - 1, z - 1))));
}
let sem = 7;
const ac = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
const nor = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// forma: x lado, y cima, z frente
function relevo(d) {
  const x = Math.abs(d[0]), l = d[0] < 0 ? 11.3 : 0, q = .55;
  const a = ruido(x * 2 + l, d[1] * 2, d[2] * 2) * q, b = ruido(x * 2 + 5 + l, d[1] * 2 + 9, d[2] * 2) * q;
  return ruido((x + a) * 4.6 + l, (d[1] + b) * 4.6, (d[2] - a) * 4.6);
}
function casca(d, liso) {
  const x = Math.abs(d[0]), y = d[1], z = d[2];
  let r = 1 / Math.sqrt((x / .70) ** 2 + (y / (y > 0 ? .66 : .47)) ** 2 + (z / .93) ** 2);
  const g = (a, b, c, s) => Math.exp(-((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) / s);
  r *= 1 + .17 * g(.72, -.5, .36, .16) + .05 * g(.3, .3, .9, .2) + .05 * g(.2, .2, -.95, .2);
  const syl = y - (-.24 - .42 * (z - .1));
  if (x > .25) r *= 1 - .1 * Math.exp(-syl * syl / .0035) * Math.min(1, (x - .25) * 3) * Math.max(0, Math.min(1, (z + .55) * 4, (.8 - z) * 5));
  r *= 1 - (y > -.35 ? .27 : .1) * Math.exp(-x * x / .0045);
  if (!liso) r *= 1 + .05 * (Math.abs(relevo(d)) * 2.2 - .4);
  return r;
}
export const dentro = p => { const l = Math.hypot(p[0], p[1], p[2]); return l < 1e-6 ? 0 : l / casca([p[0] / l, p[1] / l, p[2] / l], true) };

function dobras(qtd) {
  const P = [], N = [], X = [];
  const poe = (a, b, na, nb, f0, f1, s) => { P.push(...a, ...b); N.push(...na, ...nb); X.push(f0, s, f1, s) };
  const normal = d => { const e = .03, u = nor(cruz(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = cruz(d, u), s = q => { q = nor(q); const r = casca(q, true); return [q[0] * r, q[1] * r, q[2] * r] }, m = (a, k) => [d[0] + a[0] * k, d[1] + a[1] * k, d[2] + a[2] * k], a = s(m(u, e)), b = s(m(u, -e)), c = s(m(v, e)), f = s(m(v, -e)); let n = nor(cruz([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - f[0], c[1] - f[1], c[2] - f[2]])); return n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0 ? n.map(k => -k) : n };
  for (let i = 0; i < qtd; i++) {
    const y = 1 - 2 * (i + .5) / qtd, a = i * 2.399963, q = Math.sqrt(1 - y * y);
    let d = [Math.cos(a) * q, y, Math.sin(a) * q]; if (i % 5) { const meta = [0, .02, -.02, .05][i % 4]; for (let k = 0; k < 5; k++) { const e = .01, h = relevo(d), g = [relevo([d[0] + e, d[1], d[2]]) - h, relevo([d[0], d[1] + e, d[2]]) - h, relevo([d[0], d[1], d[2] + e]) - h].map(v => v / e), m = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 + .05, t = Math.max(-.05, Math.min(.05, (meta - h) / m * Math.sqrt(m))); d = nor(d.map((v, j) => v + g[j] / Math.sqrt(m) * t)) } }
    const lado = d[0] < 0; const s = ac() * 6.28, M = 14 + Math.floor(ac() * 26), forca = (i % 5 ? .55 : .22) + ac() * .6, sen = i % 2 ? 1 : -1;
    let ant = null, na = null;
    for (let k = 0; k <= M && (d[0] < 0) === lado; k++) {
      const e = .012, h = relevo(d), g = [relevo([d[0] + e, d[1], d[2]]) - h, relevo([d[0], d[1] + e, d[2]]) - h, relevo([d[0], d[1], d[2] + e]) - h];
      const t = nor(cruz(d, g)), r = casca(d), p = [d[0] * r, d[1] * r, d[2] * r], n = normal(d), f = forca * Math.max(0, Math.sin(Math.PI * k / M)) ** .6;
      if (ant) poe(ant[0], p, na, n, ant[1], f, s);
      ant = [p, f]; na = n;
      d = nor([d[0] + t[0] * .02 * sen, d[1] + t[1] * .02 * sen, d[2] + t[2] * .02 * sen]);
    }
  }
  // cerebelo
  for (let i = 0; i < 34; i++) for (const l of [-1, 1]) {
    const v = -1.25 + 2.5 * i / 33; let ant = null, na = null; const s = ac() * 6.28;
    for (let k = 0; k <= 22; k++) {
      const a = .06 + 2.2 * k / 22, on = .05 * Math.sin(k * .9 + i * 1.7), c = Math.cos(v + on), n = [Math.sin(a) * c * l, Math.sin(v + on), -Math.cos(a) * c];
      const p = [n[0] * .43, -.43 + n[1] * .21, -.5 + n[2] * .31], f = .75 * Math.max(0, Math.sin(Math.PI * k / 22)) ** .5;
      if (ant) poe(ant[0], p, na, n, ant[1], f, s); ant = [p, f]; na = n;
    }
  }
  // tronco
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * 6.283; let ant = null, na = null; const s = ac() * 6.28, tor = (ac() - .5) * .8;
    for (let k = 0; k <= 20; k++) {
      const t = k / 20, r = .15 * (1 - t * .45) * (1 + .22 * Math.exp(-((t - .22) ** 2) / .012)), n = [Math.cos(a + tor * t), 0, Math.sin(a + tor * t)];
      const p = [n[0] * r, -.28 - t * .72, -.14 - t * t * .2 + n[2] * r], f = .8 * (1 - t) ** .8 * Math.min(1, t * 5);
      if (ant) poe(ant[0], p, na, n, ant[1], f, s); ant = [p, f]; na = n;
    }
  }
  return { P: new Float32Array(P), N: new Float32Array(N), X: new Float32Array(X), n: P.length / 3 };
}

export function arrumar(N, E) {
  sem = 41;
  const gs = new Map();
  N.forEach(n => { const k = n.p.split('/').slice(0, 2).join('/') || '.'; (gs.get(k) || gs.set(k, []).get(k)).push(n) });
  const L = [...gs.values()].sort((a, b) => b.length - a.length), cent = [];
  const sorteia = f => { for (; ;) { const p = [(ac() * 2 - 1) * .72, (ac() * 2 - 1) * .66, (ac() * 2 - 1) * .95]; if (dentro(p) < f) return p } };
  L.forEach(g => { let m = null, dm = -1; for (let i = 0; i < 50; i++) { const p = sorteia(.72), d = cent.length ? Math.min(...cent.map(c => Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]) - c[3])) : 1 - Math.hypot(...p); if (d > dm) { dm = d; m = p } } cent.push([...m, .1 * Math.cbrt(g.length)]) });
  L.forEach((g, i) => g.forEach(n => { const c = cent[i], p = sorteia(.92), k = n.gr ? .5 : .85; n.P = [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k, c[2] + (p[2] - c[2]) * k]; n.c = c; n.v = [0, 0, 0] }));
  const n = N.length, alc = 1.15 / Math.cbrt(Math.max(n, 30)) * 1.5;
  for (let it = 0; it < 170; it++) {
    const T = 1 - it / 170;
    for (let i = 0; i < n; i++) {
      const a = N[i];
      for (let j = i + 1; j < n; j++) {
        const b = N[j], x = a.P[0] - b.P[0], y = a.P[1] - b.P[1], z = a.P[2] - b.P[2], d = Math.sqrt(x * x + y * y + z * z) + 1e-4;
        if (d > alc) continue; const f = (alc - d) / d * .15; a.v[0] += x * f; a.v[1] += y * f; a.v[2] += z * f; b.v[0] -= x * f; b.v[1] -= y * f; b.v[2] -= z * f;
      }
      for (let k = 0; k < 3; k++) a.v[k] += (a.c[k] - a.P[k]) * .006;
    }
    for (const [a, b] of E) {
      const f = .055 / Math.max(1, Math.sqrt(Math.min(a.gr, b.gr))) * T, t = a.gr / (a.gr + b.gr);
      for (let k = 0; k < 3; k++) { const d = b.P[k] - a.P[k]; a.v[k] += d * f * (1 - t); b.v[k] -= d * f * t }
    }
    for (const a of N) {
      for (let k = 0; k < 3; k++) { a.P[k] += Math.max(-.05, Math.min(.05, a.v[k])); a.v[k] *= .45 }
      const e = dentro(a.P); if (e > .88) { const k = .88 / e; a.P = a.P.map(v => v * k) }
      if (Math.abs(a.P[0]) < .045 && a.P[1] > -.1) a.P[0] += (a.P[0] < 0 ? -1 : 1) * .012;
    }
  }
}

export function criar(cv) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const meio = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a) } return { p, u };
  };
  const G = {}; for (const k in SH) G[k] = prog(...SH[k]);
  const pClaro = prog(TELA, CLARO), pBorra = prog(TELA, BORRA), pFim = prog(TELA, FIM), vazio = gl.createVertexArray();
  const vao = l => { const a = gl.createVertexArray(); gl.bindVertexArray(a); l.forEach(([i, dado, t, div]) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dado, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, t, gl.FLOAT, false, 0, 0); if (div) gl.vertexAttribDivisor(i, 1) }); gl.bindVertexArray(null); return a };
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t };

  const pequeno = Math.min(screen.width, screen.height) < 600;
  const d = dobras(pequeno ? 1500 : 2100), vDobra = vao([[0, d.P, 3], [1, d.N, 3], [2, d.X, 2]]);
  const tPos = tex(), tEst = tex(), tCor = tex();
  gl.bindTexture(gl.TEXTURE_2D, tPos); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 1, 1, 0, gl.RGBA, gl.FLOAT, new Float32Array(4));
  let nos = [], vFio, vPulso, vRamo, vNo, nFio = 0, nPulso = 0, nRamo = 0, bOrdem, ordem, luz, luzPara, W = 1, H = 1, dpr = 1, rt = null, q = Math.min(devicePixelRatio || 1, 2), msaa = 4;
  const SEG = 18;

  const cena = { yaw: -.75, pitch: .2, dist: 4, alvo: [0, 0, 0], ox: 0, oy: 0, nasce: 0, foco: 0, focoPara: 0, fy: 2.35 };

  function rgb(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) }
  cena.notas = (N, E, cor) => {
    nos = N; const n = Math.max(1, N.length), P = new Float32Array(n * 4), C = new Uint8Array(n * 4);
    N.forEach((a, i) => { a.i = i; a.rr = .0105 + .0036 * Math.sqrt(Math.min(a.gr, 60)); P.set([...a.P, a.rr], i * 4); C.set([...rgb(cor(a)), 255], i * 4) });
    gl.bindTexture(gl.TEXTURE_2D, tPos); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, 1, 0, gl.RGBA, gl.FLOAT, P);
    gl.bindTexture(gl.TEXTURE_2D, tCor); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, C);
    luz = new Float32Array(n * 3).fill(1); luzPara = new Float32Array(n * 3).fill(1); for (let i = 0; i < n; i++) luz[i * 3 + 1] = luzPara[i * 3 + 1] = 0; subir();
    sem = 99; const Q = [], AB = [], K = [], F = [], AB2 = [], K2 = [];
    for (let i = 0; i < SEG; i++) for (const [a, b] of [[i, -1], [i + 1, -1], [i, 1], [i, 1], [i + 1, -1], [i + 1, 1]]) Q.push(a / SEG, b);
    const peso = Math.min(1, Math.sqrt(700 / Math.max(E.length, 1)) * 1.25);
    E.forEach(([a, b], i) => {
      const k = [ac() * 2 - 1, ac() * 2 - 1, ac() * 2 - 1, peso * (.55 + 1.1 / Math.sqrt(Math.max(1, Math.min(a.gr, b.gr))))];
      AB.push(a.i, b.i); K.push(...k); const v = E.length > 700 ? 1 : 2; for (let j = 0; j < v; j++) { AB2.push(...(j ? [b.i, a.i] : [a.i, b.i])); K2.push(...k); F.push(ac(), .09 + ac() * .13) }
    });
    vFio = vao([[0, new Float32Array(Q), 2], [1, new Float32Array(AB), 2, 1], [2, new Float32Array(K), 4, 1]]); nFio = E.length;
    vPulso = vao([[0, new Float32Array(AB2), 2], [1, new Float32Array(K2), 4], [2, new Float32Array(F), 2]]); nPulso = F.length / 2;
    const R = [], I = [];
    N.forEach(a => {
      const v = [...a.viz], m = 4 + Math.min(6, Math.floor(a.gr / 3));
      for (let j = 0; j < m; j++) {
        let dir = nor([ac() * 2 - 1, ac() * 2 - 1, ac() * 2 - 1]); const b = v[j]; if (b) dir = nor(dir.map((x, k) => x * .5 + (b.P[k] - a.P[k]) * 2));
        const comp = a.rr * (3.2 + ac() * 3.4), galho = (p, dir, t0, c, niv) => {
          for (let s = 0; s < 5; s++) { const q = [0, 1, 2].map(k => p[k] + dir[k] * c / 5), t1 = t0 + (1 - t0) * (s + 1) / 5, t = t0 + (1 - t0) * s / 5; R.push(...p, t, ...q, t1); I.push(a.i, a.i); p = q; dir = nor(dir.map(x => x + (ac() - .5) * .75)); if (niv && s === 2) galho(p, nor(dir.map(x => x + (ac() - .5) * 1.5)), t1, c * .5, 0) }
        };
        galho([0, 0, 0], dir, 0, comp, 1);
      }
    });
    vRamo = vao([[0, new Float32Array(R), 4], [1, new Float32Array(I), 1]]); nRamo = I.length;
    ordem = new Float32Array(n * 2); vNo = gl.createVertexArray(); gl.bindVertexArray(vNo);
    let b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    bOrdem = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bOrdem); gl.bufferData(gl.ARRAY_BUFFER, ordem, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null);
  };
  cena.limpar = () => { nos = []; nFio = nPulso = nRamo = 0; cena.nasce = 0; cena.foco = cena.focoPara = 0 };
  const bts = () => { const o = new Uint8Array(luz.length / 3 * 4); for (let i = 0; i < luz.length / 3; i++) { o[i * 4] = luz[i * 3] * 255; o[i * 4 + 1] = luz[i * 3 + 1] * 255; o[i * 4 + 2] = luz[i * 3 + 2] * 255; o[i * 4 + 3] = 255 } return o };
  function subir() { const b = bts(); gl.bindTexture(gl.TEXTURE_2D, tEst); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, b.length / 4, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, b) }
  let mudaLuz = false;
  cena.acender = (foco, conj, some) => {
    nos.forEach((a, i) => { luzPara[i * 3] = conj && !conj.has(a) ? 0 : 1; luzPara[i * 3 + 1] = a === foco ? 1 : 0; luzPara[i * 3 + 2] = some(a) ? 0 : 1 });
    cena.focoPara = foco ? 1 : 0; mudaLuz = true;
  };

  function alvoDe(w, h, ms) {
    const o = { w, h, f: gl.createFramebuffer(), t: gl.createTexture() }, fmt = meio ? gl.RGBA16F : gl.RGBA8, tp = meio ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, gl.RGBA, tp, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
    if (ms) { o.ms = gl.createFramebuffer(); o.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(ms, gl.getParameter(gl.MAX_SAMPLES)), fmt, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, o.ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, o.rb); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(o.ms); gl.deleteRenderbuffer(o.rb); o.ms = null } }
    return o;
  }
  const solta = o => { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); if (o.ms) { gl.deleteFramebuffer(o.ms); gl.deleteRenderbuffer(o.rb) } };
  cena.medir = () => {
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; dpr = q; const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (rt && cv.width === w && cv.height === h && rt.msaa === msaa) return;
    cv.width = w; cv.height = h; if (rt) rt.l.forEach(solta);
    const p = k => [Math.max(2, w >> k), Math.max(2, h >> k)];
    const a = alvoDe(w, h, msaa), b = alvoDe(...p(2)), b2 = alvoDe(...p(2)), c = alvoDe(...p(4)), c2 = alvoDe(...p(4)); rt = { a, b, b2, c, c2, l: [a, b, b2, c, c2], msaa };
  };
  cena.pior = () => { if (q > 1.5) q = 1.5; else if (msaa) { msaa = 0; q = Math.min(q, 1.25) } else if (q > 1) q = 1; else if (q > .8) q = .8; else if (q > .62) { q = .62; nPulso = Math.floor(nPulso / 2) } else return false; cena.medir(); return true };
  cena.qual = () => q + '/' + msaa;

  let R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  cena.girar = () => { const cy = Math.cos(cena.yaw), sy = Math.sin(cena.yaw), cp = Math.cos(cena.pitch), sp = Math.sin(cena.pitch); R = [cy, 0, sy, sp * sy, cp, -sp * cy, -cp * sy, sp, cp * cy] };
  cena.volta = v => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]];
  cena.fx = () => cena.fy * H / W;
  cena.tela = p => { const x = p[0] - cena.alvo[0], y = p[1] - cena.alvo[1], z = p[2] - cena.alvo[2], w = cena.dist - (R[6] * x + R[7] * y + R[8] * z); return [((R[0] * x + R[1] * y + R[2] * z) * cena.fx() / w + cena.ox) * W / 2 + W / 2, H / 2 - ((R[3] * x + R[4] * y + R[5] * z) * cena.fy / w + cena.oy) * H / 2, w] };
  cena.raio = (n, w) => n.rr * cena.fy * H / 2 / Math.max(w, .05);

  const usa = (g, t) => {
    gl.useProgram(g.p); const u = g.u;
    gl.uniformMatrix3fv(u.uR, true, R); gl.uniform3fv(u.uAlvo, cena.alvo); gl.uniform4f(u.uP, cena.fx(), cena.fy, cena.ox, cena.oy); gl.uniform1f(u.uDist, cena.dist);
    if (u.uTela) gl.uniform2f(u.uTela, cv.width, cv.height); if (u.uT) gl.uniform1f(u.uT, t); if (u.uNasce) gl.uniform1f(u.uNasce, cena.nasce); if (u.uFoco) gl.uniform1f(u.uFoco, cena.foco); if (u.uDpr) gl.uniform1f(u.uDpr, dpr);
    if (u.uPos) gl.uniform1i(u.uPos, 0); if (u.uEst) gl.uniform1i(u.uEst, 1); if (u.uCor) gl.uniform1i(u.uCor, 2);
  };
  const passa = (p, o, ts, f) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.f : null); gl.viewport(0, 0, o ? o.w : cv.width, o ? o.h : cv.height); gl.useProgram(p.p); ts.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) }); f(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3) };

  cena.pintar = (t, dt) => {
    if (gl.isContextLost()) return;
    if (!rt) cena.medir(); cena.girar();
    if (mudaLuz && luz) { let m = 0; const k = 1 - Math.exp(-dt * 9); for (let i = 0; i < luz.length; i++) { const d = luzPara[i] - luz[i]; luz[i] = Math.abs(d) < .004 ? luzPara[i] : luz[i] + d * k; m = Math.max(m, Math.abs(d)) } cena.foco += (cena.focoPara - cena.foco) * k; if (m < .004 && Math.abs(cena.foco - cena.focoPara) < .004) { cena.foco = cena.focoPara; mudaLuz = false } subir() }
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.a.ms || rt.a.f); gl.viewport(0, 0, rt.a.w, rt.a.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    [tPos, tEst, tCor].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x) });
    usa(G.dobra, t); gl.bindVertexArray(vDobra); gl.drawArrays(gl.LINES, 0, d.n);
    if (nos.length) {
      if (nFio) { usa(G.fio, t); gl.bindVertexArray(vFio); gl.drawArraysInstanced(gl.TRIANGLES, 0, SEG * 6, nFio) }
      usa(G.ramo, t); gl.bindVertexArray(vRamo); gl.drawArrays(gl.LINES, 0, nRamo);
      if (nPulso && !cena.quieto) { usa(G.pulso, t); gl.bindVertexArray(vPulso); gl.drawArrays(gl.POINTS, 0, nPulso) }
      const f = nos.map(n => { const p = n.P; return [n, R[6] * p[0] + R[7] * p[1] + R[8] * p[2]] }).sort((a, b) => a[1] - b[1]);
      f.forEach(([n], i) => { ordem[i * 2] = n.i; ordem[i * 2 + 1] = n.gr >= 5 ? 5 + n.gr % 4 : 0 });
      usa(G.no, t); gl.bindVertexArray(vNo); gl.bindBuffer(gl.ARRAY_BUFFER, bOrdem); gl.bufferSubData(gl.ARRAY_BUFFER, 0, ordem); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nos.length);
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(vazio);
    if (rt.a.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rt.a.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.a.f); gl.blitFramebuffer(0, 0, rt.a.w, rt.a.h, 0, 0, rt.a.w, rt.a.h, gl.COLOR_BUFFER_BIT, gl.NEAREST) }
    const px = (u, x, y) => { gl.uniform1i(u.uA, 0); gl.uniform2f(u.uPx, x, y) };
    passa(pClaro, rt.b, [rt.a.t], u => { px(u, 2 / rt.a.w, 2 / rt.a.h); gl.uniform1f(u.uCorte, .12) });
    passa(pBorra, rt.b2, [rt.b.t], u => px(u, 1 / rt.b.w, 0)); passa(pBorra, rt.b, [rt.b2.t], u => px(u, 0, 1 / rt.b.h));
    passa(pClaro, rt.c, [rt.b.t], u => { px(u, 2 / rt.b.w, 2 / rt.b.h); gl.uniform1f(u.uCorte, -1) });
    for (let i = 1; i < 3; i++) { passa(pBorra, rt.c2, [rt.c.t], u => px(u, i / rt.c.w, 0)); passa(pBorra, rt.c, [rt.c2.t], u => px(u, 0, i / rt.c.h)) }
    passa(pFim, null, [rt.a.t, rt.b.t, rt.c.t], u => { gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1); gl.uniform1i(u.uC, 2); gl.uniform2f(u.uCentro, .5 + cena.ox / 2, .5 + cena.oy / 2); gl.uniform1f(u.uAsp, W / H); gl.uniform1f(u.uLuz, 1) });
    gl.bindVertexArray(null);
  };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cena.caiu = true });
  cv.addEventListener('webglcontextrestored', () => location.reload());
  return cena;
}
