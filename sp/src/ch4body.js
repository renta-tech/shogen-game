// 粗い形への切りかえ（人、くっついた体）と、くっついた体のつぎ目をなじませる質感。yonin.js と人の部品は変えない
import * as THREE from '../lib/three.module.js';
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
let raw = null; export const loadKatachi = () => raw || (raw = fetch('./asset/ch4/katachi.json').then(r => { if (!r.ok) throw new Error('katachi'); return r.json(); }).catch(e => { raw = null; console.warn(e); return {}; }));
// 番号の並びを［細かい｜中｜粗い］とつなげ、描く範囲だけを変える。影はいつも粗い形で描く
export function lod(mesh, d) {
  const g = mesh.geometry; if (!d || g.userData.lod || d.v !== g.attributes.position.count || d.t !== g.index.count) return null; const full = g.index.array, mid = d.m.map(s => dec(s, Uint16Array)), low = d.l.map(s => dec(s, Uint16Array)), n = [...mid, ...low].reduce((a, b) => a + b.length, full.length), ix = new full.constructor(n); ix.set(full); let o = full.length; const put = a => { const r = { start: o, count: a.length }; ix.set(a, o); o += a.length; return r; };
  const L = [g.groups.map(q => ({ start: q.start, count: q.count })), mid.map(put), low.map(put)]; g.setIndex(new THREE.BufferAttribute(ix, 1)); const st = { v: g.groups.map(() => 0), L }, set = (i, k) => Object.assign(g.groups[i], L[k][i]); g.userData.lod = st;
  mesh.onBeforeShadow = (r, ob, c, sc, ge, dm, gr) => { const i = g.groups.indexOf(gr); if (i >= 0) set(i, 2); }; mesh.onAfterShadow = (r, ob, c, sc, ge, dm, gr) => { const i = g.groups.indexOf(gr); if (i >= 0) set(i, st.v[i]); };
  // k: 全部まとめて 0〜2、または [頭, 体]
  return k => { g.groups.forEach((q, i) => { const v = Array.isArray(k) ? k[Math.min(i, k.length - 1)] : k; if (st.v[i] !== v) { st.v[i] = v; set(i, v); } }); };
}
// つぎ目：布が皮ふの上へ、ねじれながら細くのびて、溶けこむ。引っぱられたしわと影。形のしわは katachi.json に焼いてある
const NOI = `float mH(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float mN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(mH(i),mH(i+vec3(1,0,0)),f.x),mix(mH(i+vec3(0,1,0)),mH(i+vec3(1,1,0)),f.x),f.y),mix(mix(mH(i+vec3(0,0,1)),mH(i+vec3(1,0,1)),f.x),mix(mH(i+vec3(0,1,1)),mH(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
export function melt(mesh, d) {
  const g0 = mesh.geometry; if (!d || !d.p || d.v0 !== g0.attributes.position.count) return null; const g = new THREE.BufferGeometry(), p = dec(d.p, Int16Array), P = new Float32Array(p.length); for (let i = 0; i < p.length; i++) P[i] = p[i] / 12000;
  const A = (k, a, c, nz) => g.setAttribute(k, new THREE.BufferAttribute(a, c, nz)); A('position', P, 3); A('normal', dec(d.n, Int8Array), 4, true); A('uv', dec(d.u, Uint16Array), 2, true); A('skinIndex', dec(d.si, Uint8Array), 4); A('skinWeight', dec(d.sw, Uint8Array), 4, true); A('aS', dec(d.s, Uint8Array), 4, true); A('aR', dec(d.r, Uint8Array), 1, true); g.setIndex(new THREE.BufferAttribute(dec(d.ix, Uint16Array), 1)); d.gr.forEach(q => g.addGroup(q.start, q.count, q.materialIndex)); mesh.geometry = g; g0.dispose();
  for (const m of mesh.material) { const old = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => {
    old.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS;attribute float aR;varying vec4 vA;varying vec4 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aS;vR=vec4(position,aR);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vA;varying vec4 vR;\n' + NOI).replace('#include <map_fragment>', `#include <map_fragment>
     vec3 mP=vR.xyz;float mD=(vA.w-.5)*.5,mR=smoothstep(.42,.92,vR.w),mK=smoothstep(-.17,-.01,mD),fi=mN(mP*vec3(46.,46.,46.))-.5,mi=mN(mP*17.)-.5;float mE=mD-.120+mi*.016-(mR-.36)*.34;float mC=1.-smoothstep(-.045,.045,mE);float mT=smoothstep(-.10,-.02,mD+fi*.03+mi*.05);
     {vec3 cl=pow(vA.rgb,vec3(2.2));float wv=(.74+.52*mN(mP*vec3(520.,120.,300.)))*(.74+.52*mN(mP*vec3(120.,520.,300.)));float st=.74+.52*mN(mP*vec3(33.,33.,33.)+4.);vec3 cloth=cl*wv*st;
      vec3 skin=vec3(.40,.285,.225)*(.64+.60*mN(mP*21.))*(.78+.44*mN(mP*85.));skin=mix(skin,vec3(.27,.17,.165),.45*smoothstep(.55,.82,mN(mP*vec3(13.,13.,13.)+7.)));vec3 mc=mix(skin,cloth,mC);mc*=1.-.30*exp(-mE*mE/.0006);diffuseColor.rgb=mix(diffuseColor.rgb,mc,mT);diffuseColor.rgb*=mix(1.,mix(.20,1.12,smoothstep(.0,.66,mR)),mK);}`)
     .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.58,.90,mC),mT);')
     .replace('#include <normal_fragment_maps>', `vec3 nB=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nB,mT*.9));{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float h=(mN(mP*vec3(33.,33.,33.)+4.)*.0065+mN(mP*vec3(80.,80.,80.))*.0022+mC*.004)*mK;vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(dt)*normal-gr);}`);
  }; m.customProgramCacheKey = () => key + 'melt'; m.needsUpdate = true; } return d;
}
