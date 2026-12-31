// 四人の腕。そでが人の何倍にものび、ひじが二つある。同じ形を何本も、まとめて描く（1着につき1回の描画）
import * as THREE from '../lib/three.module.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), m4 = new THREE.Matrix4(), _x = V(), _y = V(), _z = V();
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export const WHO = ['kaicho', 'tsuma', 'otto', 'wakazuma', 'junsa'];
// 指の向き f と、手のひらの向き n から、手の回転を作る
export const handQ = (f, n, out = new THREE.Quaternion()) => { _y.copy(f).negate().normalize(); _z.copy(n).addScaledVector(_y, -n.dot(_y)); if (_z.lengthSq() < 1e-5) _z.set(.01, 1, .3).addScaledVector(_y, -_y.y); _z.normalize(); _x.crossVectors(_y, _z); return out.setFromRotationMatrix(m4.makeBasis(_x, _y, _z)); };
const DECL = `
attribute vec3 grip;attribute vec3 p0;attribute vec3 p1;attribute vec3 p2;attribute vec3 p3;attribute vec4 hq;attribute vec4 k4;uniform float aL;varying float vMir;varying vec4 vS;varying vec3 vT;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void fr(vec3 a,vec3 b,vec3 hz,out vec3 X,out vec3 Y,out vec3 Z,out float l){vec3 d=b-a;l=max(length(d),1e-4);d/=l;Y=-d;Z=hz-Y*dot(hz,Y);float q=dot(Z,Z);if(q<.02)Z=mix(cross(Y,vec3(.31,.2,.93)),Z,q*50.);Z=normalize(Z);X=cross(Y,Z);}
// となりの節へ、向きをねじらずに伝える（手のひらが腕と平行に近い時も、布がうら返らない）
void tr(vec3 a,vec3 b,vec3 Yp,vec3 Zp,out vec3 X,out vec3 Y,out vec3 Z,out float l){vec3 d=b-a;l=max(length(d),1e-4);Y=-d/l;vec3 v=cross(Yp,Y);float c=dot(Yp,Y);Z=c>-.97?Zp+cross(v,Zp)+cross(v,cross(v,Zp))/(1.+c):Zp;Z=normalize(Z-Y*dot(Z,Y));X=cross(Y,Z);}
void armAt(vec3 pos,vec3 nrm,out vec3 op,out vec3 on){vec3 c=mix(pos,grip,k4.x);c.x*=k4.z;nrm.x*=k4.z;float s=-c.y;float w=k4.y;vS.zw=c.xz;vec3 hz=qr(hq,vec3(0.,0.,1.));float J1=aL*.36,J2=aL*.68;vec3 X,Y,Z,X2,Y2,Z2;float l,l2;float k;
 vec3 a,b;vec3 A=vec3(0.),N=vec3(0.);vec3 X3,Y3,Z3,Xm,Ym,Zm;float l3,lm;fr(p2,p3,hz,X3,Y3,Z3,l3);tr(p1,p2,Y3,Z3,Xm,Ym,Zm,lm);
 if(s<(J1+J2)*.5){tr(p0,p1,Ym,Zm,X,Y,Z,l);X2=Xm;Y2=Ym;Z2=Zm;l2=lm;float r1=l/J1,r2=l2/(J2-J1);float d=s-J1;vS.xy=d<0.?vec2(s*r1,r1):vec2(l+d*r2,r2);vT=-(d<0.?Y:Y2);a=p1-Y*(d<0.?d*r1:d);b=p1-Y2*(d>0.?d*r2:d);k=d<0.?.5*(1.-smoothstep(0.,.10,-d*r1)):1.-.5*(1.-smoothstep(0.,.10,d*r2));float u=clamp(s/J1,0.,1.);w*=mix(1.10,1.,u);a+=(X*c.x+Z*c.z)*w;b+=(X2*c.x+Z2*c.z)*w;op=mix(a,b,k);on=normalize(mix(X*nrm.x+Y*nrm.y/r1+Z*nrm.z,X2*nrm.x+Y2*nrm.y/r2+Z2*nrm.z,k));return;}
 X=Xm;Y=Ym;Z=Zm;l=lm;X2=X3;Y2=Y3;Z2=Z3;l2=l3;float r1=l/(J2-J1),r2=l2/(aL-J2),l0=length(p1-p0);vS.xy=s<J2?vec2(l0+(s-J1)*r1,r1):vec2(l0+l+(s-J2)*r2,s>aL-.012?1.:r2);vT=-(s<J2?Y:Y2);
 if(s<(J2+aL)*.5){float d=s-J2;a=p2-Y*(d<0.?d*r1:d);b=p2-Y2*(d>0.?d*r2:d);k=d<0.?.5*(1.-smoothstep(0.,.10,-d*r1)):1.-.5*(1.-smoothstep(0.,.10,d*r2));a+=(X*c.x+Z*c.z)*w;b+=(X2*c.x+Z2*c.z)*w;op=mix(a,b,k);on=normalize(mix(X*nrm.x+Y*nrm.y/r1+Z*nrm.z,X2*nrm.x+Y2*nrm.y/r2+Z2*nrm.z,k));return;}
 float d=s-aL;a=p3-Y2*(d<0.?d*r2:d)+(X2*c.x+Z2*c.z)*mix(w,k4.w,smoothstep(-.06,0.,d));b=p3+qr(hq,vec3(c.x,-d,c.z))*k4.w;k=smoothstep(-.05,.02,d<0.?d*r2:d);op=mix(a,b,k);on=normalize(mix(X2*nrm.x+Y2*nrm.y/r2+Z2*nrm.z,qr(hq,nrm),k));}
`;
// のびたそで：絵をのばさず、布目としわを、実際の長さに合わせて描きなおす
const FRAG = `varying float vMir;varying vec4 vS;varying vec3 vT;uniform float cT;
float aH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float aN2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(aH(i),aH(i+vec2(1,0)),f.x),mix(aH(i+vec2(0,1)),aH(i+vec2(1,1)),f.x),f.y);}
float fold(float a,vec2 c){float g=atan(c.y,c.x);float n=aN2(vec2(a*9.,3.+c.x*30.));float x=a*30.+n*3.4+sin(g+a*3.)*1.9;float y=a*13.-sin(g*1.+1.7+a*2.)*2.6+n*2.;return (.5+.5*sin(x))*.55+(.5+.5*sin(y))*.45;}
`;
const MAPF = `vec4 sC=texture2D(map,vMapUv);float aR=smoothstep(1.25,1.9,vS.y);if(aR>0.){vec3 av=texture2D(map,vMapUv,4.).rgb;float g=atan(vS.w,vS.z)*.045;vec2 q=vec2(vS.x,g);float wv=.86+.28*aN2(q*vec2(900.,900.));
 if(cT<.5){vec2 k=q*vec2(38.,44.);wv*=.80+.26*step(.5,fract(k.x))+.20*step(.5,fract(k.y));wv*=1.-.42*(step(.93,fract(k.x*.5))+step(.93,fract(k.y*.5)));}else if(cT<1.5)wv*=.84+.30*abs(sin(q.x*520.+q.y*300.));else if(cT<2.5)wv=.96+.06*aN2(q*700.);else if(cT<3.5)wv*=.93+.12*aN2(vec2(q.x*60.,q.y*900.));else wv=.95+.08*aN2(q*600.);
 float f=fold(vS.x,vS.zw);av*=wv*(.60+.52*f);sC.rgb=mix(sC.rgb,av,aR);}diffuseColor*=sC;`;
const NORF = `#include <normal_fragment_maps>
 {float aR2=smoothstep(1.25,1.9,vS.y);if(aR2>0.){float e=.004,f0=fold(vS.x-e,vS.zw),f1=fold(vS.x+e,vS.zw);normal=normalize(mix(normal,nonPerturbedNormal,aR2*.7)-normalize(vT)*(f1-f0)/(2.*e)*.018*aR2);}}`;
const patch = (m, u, depth) => { m.onBeforeCompile = s => { s.uniforms.aL = u.aL; s.uniforms.cT = u.cT || { value: 2 }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DECL); if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed,aN;armAt(position,vec3(0.,0.,1.),transformed,aN);vMir=1.;'); else { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 aP,objectNormal;armAt(position,normal,aP,objectNormal);vMir=k4.z;vT=normalize((modelViewMatrix*vec4(vT,0.)).xyz);').replace('#include <begin_vertex>', 'vec3 transformed=aP;'); s.fragmentShader = FRAG + s.fragmentShader.replace('#include <map_fragment>', MAPF).replace('#include <normal_fragment_maps>', NORF).replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '(gl_FrontFacing?1.:-1.)*vMir')); } }; m.customProgramCacheKey = () => 'arm' + (depth ? 'd' : ''); return m; };
let raw = null;
export class Arms {
  // mats: 着ている人のからだの質感（kaicho, tsuma, otto, wakazuma, junsa の順。無い人は null）
  static async load(base = './asset/ch4/arms.json') { return raw || (raw = await fetch(base).then(r => { if (!r.ok) throw new Error('arms'); return r.json(); })); }
  constructor(parent, mats, cap = 64) {
    this.g = new THREE.Group(); parent.add(this.g); this.list = []; this.cap = cap; this.eye = null; this.far = 2.7; const f3 = s => { const a = dec(s, Int16Array), r = new Float32Array(a.length); for (let j = 0; j < a.length; j++) r[j] = a[j] / 30000; return new THREE.BufferAttribute(r, 3); }; this.k = []; this.fk = [];
    mats.forEach((bm, i) => { // 1着につき、近い腕（約1000面）と遠い腕（約400面）。影はどちらも約200面
      if (!bm) { this.k.push(null); this.fk.push(null); return; } const d = raw[WHO[i]], ix = [d.ix, d.ix1 || d.ix, d.ix2 || d.ix].map(s => dec(s, Uint16Array)), all = new Uint16Array(ix[0].length + ix[1].length + ix[2].length); all.set(ix[0]); all.set(ix[1], ix[0].length); all.set(ix[2], ix[0].length + ix[1].length); const A = { position: f3(d.p), grip: f3(d.g), normal: new THREE.BufferAttribute(dec(d.nr, Int8Array), 4, true), uv: new THREE.BufferAttribute(dec(d.uv, Uint16Array), 2, true) }, I = new THREE.BufferAttribute(all, 1);
      const u = { aL: { value: d.L }, cT: { value: i } }, m = patch(new THREE.MeshStandardMaterial({ map: bm.map, normalMap: bm.normalMap, roughnessMap: bm.roughnessMap, roughness: 1, metalness: 0, side: THREE.DoubleSide, envMap: bm.envMap, envMapIntensity: bm.envMapIntensity }), u), dm = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), u, true), so = ix[0].length + ix[1].length;
      for (const f of [0, 1]) { const g = new THREE.InstancedBufferGeometry(); for (const n in A) g.setAttribute(n, A[n]); g.setIndex(I); const at = {}; for (const [n, s] of [['p0', 3], ['p1', 3], ['p2', 3], ['p3', 3], ['hq', 4], ['k4', 4]]) { const a = at[n] = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0; const s0 = f ? ix[0].length : 0, c0 = ix[f].length; g.setDrawRange(s0, c0); const me = new THREE.Mesh(g, m); me.customDepthMaterial = dm; me.frustumCulled = false; me.castShadow = me.receiveShadow = true; me.onBeforeShadow = () => g.setDrawRange(so, ix[2].length); me.onAfterShadow = () => g.setDrawRange(s0, c0); this.g.add(me); (f ? this.fk : this.k).push({ me, at, g, L: d.L, n: 0 }); }
    });
  }
  normalMat(me) { const k = this.k.find(k => k && k.me === me); return k.nm || (k.nm = patch(new THREE.MeshNormalMaterial({ side: THREE.DoubleSide }), { aL: { value: k.L } })); }
  get mats() { return this.k.filter(Boolean).map(k => k.me.material); }
  // 1本：c=だれの腕, r=右手か, p=[肩, ひじ, ひじ2, 手首]
  arm(c, r = false, o = {}) { const a = { c, r, p: [V(), V(), V(), V()], q: new THREE.Quaternion(), curl: .25, w: 1, hs: 1, on: true, ...o }; this.list.push(a); return a; }
  drop(f) { this.list = this.list.filter(a => !f(a)); }
  // 肩と手首のあいだに、ひじを二つ置く。pole=ふくらむ向き、b=ふくらみ
  static bend(a, pole, b = .2, b2 = -.10) { const [s, e, f, w] = a.p, d = _x.copy(w).sub(s); e.copy(s).addScaledVector(d, .33).addScaledVector(pole, b); f.copy(s).addScaledVector(d, .70).addScaledVector(pole, b2); }
  // 目のすぐ前を、そでがふさがないように、ひじをよける（手は、そのまま来る）
  away(p, e, r) {
    const T = this.tp_ || (this.tp_ = [V(), V(), V(), V()]); for (let j = 0; j < 4; j++) T[j].copy(p[j]);
    for (let n = 0; n < 2; n++) for (let j = 0; j < 3; j++) { const A = T[j], B = T[j + 1]; _x.copy(B).sub(A); const u = Math.max(0, Math.min(1, _y.copy(e).sub(A).dot(_x) / Math.max(1e-6, _x.lengthSq()))); _z.copy(A).addScaledVector(_x, u).sub(e); const d = _z.length(); if (d >= r) continue; if (d < 1e-3) _z.set(0, 1, 0); else _z.divideScalar(d); const m = (r - d) / ((1 - u) * (1 - u) + (j < 2 ? u * u : 0) + .15); A.addScaledVector(_z, m * (1 - u)); if (j < 2) B.addScaledVector(_z, m * u); }
    return T;
  }
  flush() {
    const K = [...this.k, ...this.fk], e = this.eye, F = this.far; for (const k of K) if (k) k.n = 0; for (const a of this.list) { if (!a.on) continue; const k = (e && !a.fine && Math.min(a.p[3].distanceTo(e), a.p[2].distanceTo(e), a.p[1].distanceTo(e)) > F ? this.fk : this.k)[a.c]; if (!k || k.n >= this.cap) continue; const i = k.n++, t = k.at, P = e && this.clear && !a.fine && !a.near ? this.away(a.p, e, this.clear) : a.p; for (let j = 0; j < 4; j++) { const v = P[j], q = t['p' + j].array; q[i * 3] = v.x; q[i * 3 + 1] = v.y; q[i * 3 + 2] = v.z; } const h = t.hq.array; h[i * 4] = a.q.x; h[i * 4 + 1] = a.q.y; h[i * 4 + 2] = a.q.z; h[i * 4 + 3] = a.q.w; const m = t.k4.array; m[i * 4] = a.curl; m[i * 4 + 1] = a.w; m[i * 4 + 2] = a.r ? -1 : 1; m[i * 4 + 3] = a.hs; }
    for (const k of K) if (k) { k.g.instanceCount = k.n; k.me.visible = k.n > 0; for (const n in k.at) k.at[n].needsUpdate = true; }
  }
  dispose() { this.g.parent && this.g.parent.remove(this.g); for (const k of [...this.k, ...this.fk]) if (k) { k.g.dispose(); k.me.material.dispose(); k.me.customDepthMaterial.dispose(); k.nm && k.nm.dispose(); } this.list = []; }
}
