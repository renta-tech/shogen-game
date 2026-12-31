// かべの人・くずれる姿。broken が上がると、壁紙が体の形にふくらみ（顔、あばら、ひざが下から押す）、上からはがれて、こちらへおおいかぶさる。
// 顔の左半分と両腕だけが、破れ目から出ている。腕は長くのびて、えんぴつの芯の指で床と壁をつかむ。
import * as THREE from 'three';
import { loadCreature } from './creature.js'; import { Kabe } from './kabe.js'; import { Breaks, ss, lerp, clamp } from './kuzure.js';
const TOP = 2.25, V = (x, y, z) => new THREE.Vector3(x, y, z), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), v0 = V(0, 0, 0), v1 = V(0, 0, 0), ONE = V(1, 1, 1), q0 = new THREE.Quaternion();
const TORSO = ['root', 'Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Clavicle', 'R_Clavicle', 'L_UpperArm', 'R_UpperArm'], ZO = .058;
const shear = y => -.05 + .20 * ss(y, 1.25, 1.72);
export class KabeK extends Breaks(Kabe) {
  constructor(...a) {
    super(...a); this.u = { kF: { value: 0 }, kY: { value: 3 }, kR: { value: 1 }, kM: { value: 1.6 }, kN: { value: 1.6 }, kW: { value: 0 }, kT: { value: 0 } }; this.LEN0 = { ...this.LEN };
    // 腕の先をつく所（root から見た座標、面の向き）。左は床、右は自分の壁。grip を書きかえると、手がそこへ動く
    this.grip = { L: { p: V(.50, 0, 1.18), n: V(0, 1, 0) }, R: { p: V(-.70, 1.18, 0), n: V(0, 0, 1) } }; this.hand = { L: { p: this.grip.L.p.clone(), n: V(0, 1, 0), from: null, u: 1 }, R: { p: this.grip.R.p.clone(), n: V(0, 0, 1), from: null, u: 1 } }; this.inv = this.mesh.skeleton.boneInverses.map(m => m.clone()); this.g = 1;
  }
  setGrip(s, p, n = V(0, 1, 0)) { this.grip[s] = { p: p.clone(), n: n.clone() }; }
  update(dt) {
    const b = this.stepBroken(dt), u = this.u, p = ss(b, .24, 1), hold = ss(b, .02, .25); u.kF.value = ss(b, 0, .30); u.kY.value = lerp(TOP + .05, .42, p) + Math.sin(this.t * 1.7) * .02 * p; u.kR.value = lerp(1.5, .74, p); u.kM.value = lerp(.45, 1.02, p); u.kN.value = lerp(u.kM.value, .10, ss(b, .55, 1)); u.kW.value = p; u.kT.value = this.t;
    this.calm = hold; this.yawMax = lerp(.9, 0, hold); if (b > .05) { if (this.m === 'grab') this.grabTo = this.grab = 0; this.listenTo = this.writeTo = 0; this.lowTo = 0; this.outTo = 1; this.jawTo = .15; this.hush = hold; }
    const g = this.g = Math.max(this.long || 1, lerp(1, 2.35, ss(b, .08, .75))); for (const s of 'LR') { this.LEN[s + '_Forearm'] = this.LEN0[s + '_Forearm'] * g; this.LEN[s + '_Hand'] = this.LEN0[s + '_Hand'] * g; } this.stretch(g);
    super.update(dt); if (b > .004) this.peel(dt, b);
    if (this.sheet) { this.sheet.visible = b > .004; this.ato.visible = b > .24; this.am.alphaTest = lerp(1, .06, ss(b, .24, 1)); }
  }
  // 腕の骨だけ、長さの向きに引きのばす（手や指の大きさは変えない）
  stretch(g) { const S = this.mesh.skeleton; if (this.gs === g) return; this.gs = g; for (const n of ['L_UpperArm', 'L_Forearm', 'R_UpperArm', 'R_Forearm']) { const i = this.bones.indexOf(this.B[n]), c = this.B[n.replace('Forearm', 'Hand').replace('UpperArm', 'Forearm')].userData.p, k = lerp(1, .80, clamp((g - 1) / 1.35, 0, 1)); m0.makeScale(Math.abs(c.x) > .1 ? g : k, Math.abs(c.y) > .1 ? g : k, Math.abs(c.z) > .1 ? g : k); S.boneInverses[i].multiplyMatrices(m0, this.inv[i]); } }
  // 紙の曲がりに合わせて、体の骨を動かし、腕を伸ばしてつかむ
  peel(dt, b) {
    const R = this.root.matrixWorld, I = R.clone().invert(), B = this.B, f = this.u.kF.value, zo = ZO * f, want = {};
    for (const n of TORSO) { const w = m1.multiplyMatrices(I, B[n].matrixWorld).clone(); v0.setFromMatrixPosition(w); v0.z += zo; const back = n === 'root' || n === 'Pelvis' || n === 'Spine' ? -.09 * f : 0; const a = this.angle(v0.y); v1.copy(v0); this.bendPt(v1); want[n] = new THREE.Matrix4().compose(v1, q0.setFromAxisAngle(V(1, 0, 0), a), ONE).multiply(m2.makeTranslation(-v0.x, -v0.y, -v0.z + zo + back)).multiply(w); }
    for (const n of TORSO) { const o = B[n]; m0.multiplyMatrices(R, want[n]); m1.copy(o.parent.matrixWorld).invert().multiply(m0).decompose(o.position, o.quaternion, v1); o.updateWorldMatrix(false, false); } this.root.updateMatrixWorld(true);
    const k = ss(b, .05, .42), wr = this.root.getWorldQuaternion(new THREE.Quaternion());
    for (const s of ['L', 'R']) {
      const h = this.hand[s], G = this.grip[s], sg = s === 'L' ? 1 : -1; if (h.u >= 1 && h.p.distanceTo(G.p) > .05) { h.from = h.p.clone(); h.u = 0; h.to = G.p.clone(); h.n2 = G.n.clone(); }
      if (h.u < 1) { h.u = Math.min(1, h.u + dt * 3.2); const e = h.u * h.u * (3 - 2 * h.u); h.p.lerpVectors(h.from, h.to, e).addScaledVector(h.n2, Math.sin(h.u * Math.PI) * .22); if (h.u >= 1) { h.p.copy(h.to); h.n.copy(h.n2); } }
      const near = B[s + '_Hand'].getWorldPosition(V(0, 0, 0)).applyMatrix4(I), up = h.n, along = up.y > .5 ? V(-sg * .12, 0, 1) : V(sg * .22, .75, 0), scr = Math.sin(this.t * (up.y > .5 ? 1.3 : 1.7) + sg) * .012, wrist = h.p.clone().addScaledVector(up, .165).addScaledVector(along, -.115 + scr), dir = along.clone().multiplyScalar(.62).addScaledVector(up, -.78), nr = up.clone().addScaledVector(along, .7);
      const t = near.lerp(wrist, k); if (k < .02) continue; this.arm(s, t.applyMatrix4(R), V(sg * .75, .75, -.05).applyQuaternion(wr), dir.applyQuaternion(wr), nr.applyQuaternion(wr));
      for (let i = 0; i < 5; i++) for (const j of ['1', '2']) { const o = B[`${s}_Finger${i}${j}`]; if (!o) continue; o.quaternion.multiply(q0.setFromAxisAngle(V(0, 0, 1), -k * (i ? .16 : .08))); }
    } this.root.updateMatrixWorld(true); this.eye();
  }
  // 紙の芯の線：下から順に、前へたおれる弧 → まっすぐ → 首の所で起き上がる弧。[y, z, 傾き]
  line(y) { const u = this.u, Y = u.kY.value, R = u.kR.value, M = u.kM.value, N = u.kN.value, h = y - Y; if (h <= 0) return [y, 0, 0]; const L = R * M; if (h < L) { const a = h / R; return [Y + R * Math.sin(a), R * (1 - Math.cos(a)), a]; } const H = Math.max(L + .01, 1.40 - Y), e = Math.min(h, H) - L, sM = Math.sin(M), cM = Math.cos(M); let oy = Y + R * sM + e * cM, oz = R * (1 - cM) + e * sM, a = M; if (h > H) { const q = .24 / Math.max(1e-3, M - N), t = Math.min(h - H, .24); a = M - t / q; const sa = Math.sin(a), ca = Math.cos(a), r = h - H - t; oy += q * (sM - sa) + r * ca; oz += q * (ca - cM) + r * sa; } return [oy, oz, a]; }
  angle(y) { return this.line(y)[2]; }
  bendPt(v) { const [y, z, a] = this.line(v.y), k = v.z; v.y = y - Math.sin(a) * k; v.z = z + Math.cos(a) * k; return v; }
  // 紙の上の点（root から見た、平らな時の x, y と、下の体の高さ m）→ 今の場所。当たりの計算にも使える
  paper(v, m = 0) { const f = this.u.kF.value, w = this.u.kW.value, q = Math.min(1, Math.abs(v.x) / .5), q4 = q * q * q * q, wv = Math.sin(v.x * 7 + v.y * 3 + this.u.kT.value * 2.6) * .016 * w * q; v.z = lerp(.003, Math.max(.006, shear(v.y) + m + ZO + .007), f) + (q4 * .11 + wv) * w; return this.bendPt(v); }
}
const PARS = `attribute float kH;float kZ(vec3 v,float m){float q=min(1.,abs(v.x)/.5),q2=q*q,wv=sin(v.x*7.+v.y*3.+kT*2.6)*.016*kW*q;return mix(.003,max(.006,-.05+.20*smoothstep(1.25,1.72,v.y)+m+${ZO}+.007),kF)+(q2*q2*.11+wv)*kW;}
vec3 kLine(float y){float h=y-kY;if(h<=0.)return vec3(y,0.,0.);float L=kR*kM;if(h<L){float a=h/kR;return vec3(kY+kR*sin(a),kR*(1.-cos(a)),a);}float H=max(L+.01,1.40-kY),e=min(h,H)-L,sM=sin(kM),cM=cos(kM),oy=kY+kR*sM+e*cM,oz=kR*(1.-cM)+e*sM,a=kM;if(h>H){float q=.24/max(1e-3,kM-kN),t=min(h-H,.24);a=kM-t/q;float r=h-H-t;oy+=q*(sM-sin(a))+r*cos(a);oz+=q*(cos(a)-cM)+r*sin(a);}return vec3(oy,oz,a);}
vec3 kBend(vec3 v){vec3 l=kLine(v.y);return vec3(v.x,l.x-sin(l.z)*v.z,l.y+cos(l.z)*v.z);}
vec3 kPN(vec3 v,vec3 n){n=normalize(vec3(n.xy*kF,n.z));float a=kLine(v.y).z,s=sin(a),c=cos(a);return vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);}`;
const hook = (m, u) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + Object.keys(u).map(k => `uniform float ${k};`).join('') + PARS).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=kPN(position,objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z=kZ(position,kH);transformed=kBend(transformed);'); }; m.customProgramCacheKey = () => 'kabek2' + m.type; };
// 紙：体の起伏（kami.json の高さ）を持つ一枚
export const sheetGeometry = d => { const g = new THREE.PlaneGeometry(1.10, TOP, d.nx, d.ny); g.translate(0, TOP / 2, 0); const h = Float32Array.from(d.h), p = g.attributes.position; g.setAttribute('kH', new THREE.BufferAttribute(h, 1)); for (let i = 0; i < p.count; i++) p.setZ(i, h[i] + shear(p.getY(i))); g.computeVertexNormals(); for (let i = 0; i < p.count; i++) p.setZ(i, 0); return g; };
export const loadKabeK = async (base, opt = {}) => {
  const it = await loadCreature(base, { wisps: true, ...opt, kind: KabeK }); const tl = new THREE.TextureLoader(), [d, k, kn, a] = await Promise.all([fetch(base + 'kami.json').then(r => r.json()), ...['kami.png', 'kami_normal.jpg', 'ato.png'].map(f => tl.loadAsync(base + f))]); k.colorSpace = a.colorSpace = THREE.SRGBColorSpace; k.anisotropy = a.anisotropy = 4;
  const o = { map: k, alphaTest: .5, side: THREE.DoubleSide }, sm = new THREE.MeshStandardMaterial({ ...o, normalMap: kn, roughness: .86 }), dm = new THREE.MeshDepthMaterial({ ...o, depthPacking: THREE.RGBADepthPacking }); hook(sm, it.u); hook(dm, it.u); it.sheet = new THREE.Mesh(sheetGeometry(d), sm); it.sheet.customDepthMaterial = dm; it.sheet.frustumCulled = false; it.sheet.castShadow = it.sheet.receiveShadow = true;
  it.am = new THREE.MeshStandardMaterial({ map: a, alphaTest: .9, roughness: .97 }); const ag = new THREE.PlaneGeometry(1.10, TOP); ag.translate(0, TOP / 2, .0025); it.ato = new THREE.Mesh(ag, it.am); it.ato.receiveShadow = true; it.sheet.visible = it.ato.visible = false; it.root.add(it.sheet, it.ato); return it;
};
