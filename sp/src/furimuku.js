// ふりむく女・くずれる姿。broken=0 は、うしろを向いて立っているだけの人。上がると首がねじれて一回転し、腕の関節が逆へ折れ、背を向けたまま走ってくる。
import * as THREE from '../lib/three.module.js';
import { loadCreature } from './creature.js'; import { Woman } from './woman.js'; import { bend, Breaks, ss, lerp, clamp } from './kuzure.js';
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), q0 = new THREE.Quaternion(), wq = new THREE.Quaternion(), pq = new THREE.Quaternion();
const Y0 = 1.432, Y1 = 1.545, CZ = -.066;
export class Furimuku extends Breaks(Woman) {
  constructor(...a) { super(...a); this.u = { kT: { value: 0 }, kB: { value: 0 } }; this.turn = 1; this.turnTo = 1; this.LEN0 = { ...this.LEN }; this.dash = 0; }
  // 顔の向き：0=体と同じ（背中しか見えない）、1=こちらを見る
  mode(m) { if (m === 'dash') { super.mode('walk'); this.dash = 1; } else { this.dash = 0; super.mode(m); } }
  speed_() { return this.dash ? 3.1 * clamp(this.go, 0, 1.2) : super.speed_(); }
  update(dt) {
    const b = this.stepBroken(dt), e = ss(b, .05, .75); this.u.kT.value = Math.PI * 2 * e; this.u.kB.value = ss(b, 0, .8);
    const L = this.LEN, O = this.LEN0, ln = ss(b, .15, 1); L.Neck = O.Neck + .15 * ln; L.Head = O.Head + 3.1 * ln; for (const s of 'LR') { L[s + '_Forearm'] = O[s + '_Forearm'] + .42 * ln; L[s + '_Hand'] = O[s + '_Hand'] + .55 * ln; L[s + '_Calf'] = 1 + .10 * ln; L[s + '_Foot'] = 1 + .08 * ln; for (let f = 1; f < 5; f++) for (const j of '12') L[`${s}_Finger${f}${j}`] = 1.45 + .55 * ln; }
    const lk = this.look; if (this.dash) { this.run = 1; this.phase = 1; } super.update(dt); if (this.dash) this.a.rate = -this.go * 2.5;
    const B = this.B, t = this.t; if (b < .001) return; B.root.position.y += .076 * ln;
    // 背をこちらへ大きく反らす
    this.root.updateMatrixWorld(true); const rq = this.root.getWorldQuaternion(new THREE.Quaternion()), ax = X.clone().applyQuaternion(rq), az = Z.clone().applyQuaternion(rq), hw = B.Head.getWorldQuaternion(new THREE.Quaternion());
    const arch = ss(b, .2, 1) * (.26 + .16 * this.dash), sh = Math.sin(t * 23) * .02 * b; this.rot(B.Spine1, ax, -arch * .7); this.rot(B.Spine2, ax, -arch * .8 + sh); this.rot(B.Neck, ax, -.15 * ln + Math.sin(t * 1.7) * .05 * b);
    // 頭は、長くなった首の先でこちらを見たまま。turn が小さいと体の向きに戻る
    const fix = this.headFix || this.restHead(); wq.setFromAxisAngle(az, Math.sin(t * .9) * .10 * b + (this.tk || 0) * b); hw.premultiply(wq); B.Head.parent.getWorldQuaternion(pq); B.Head.quaternion.copy(pq.invert().multiply(hw)); B.Head.updateWorldMatrix(false, true);
    // 腕：肩からうしろ（こちら側）へ回り、ひじは逆へ折れて、手のひらをこちらへ向ける
    const k = ss(b, .25, 1); if (k > 0) for (const s of ['L', 'R']) {
      const g = s === 'L' ? 1 : -1, sw = this.dash ? Math.sin(t * 9.5 + (g > 0 ? 0 : 2.4)) : Math.sin(t * 1.1 + g) * .35; const U = B[s + '_UpperArm'], F = B[s + '_Forearm'], H = B[s + '_Hand'];
      U.updateWorldMatrix(true, true); const T = (d, w, up) => d.clone().applyQuaternion(rq).normalize(); const aim = (P, C, dir, a) => { P.getWorldPosition(v0); C.getWorldPosition(v1); v1.sub(v0).normalize(); q0.setFromUnitVectors(v1, dir); const q = new THREE.Quaternion().slerp(q0, a); P.parent.getWorldQuaternion(pq); P.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq)); P.updateWorldMatrix(false, true); };
      aim(U, F, T(new THREE.Vector3(g * .50, .02 + sw * .22, -.80 - sw * .1)), k); aim(F, H, T(new THREE.Vector3(g * (.02 - .1 * sw), -.42 + sw * .3, -.85)), k); aim(H, B[s + '_Finger2'], T(new THREE.Vector3(-g * .12, .62 - this.dash * .5, -.78)), k * .9);
      for (let f = 1; f < 5; f++) { wq.setFromAxisAngle(Y, (f - 2.5) * .15 * k); B[`${s}_Finger${f}`].quaternion.multiply(wq); }
    }
    this.root.updateMatrixWorld(true);
  }
  // 画像づくり用：頂点一つぶんの変形（下の GLSL と同じ）
  deform(v) { const t = this.u.kT.value, b = this.u.kB.value, k = ss(v.y + Math.max(0, v.z + .015) * 1.25, Y0, Y1); if (b <= 0 || v.y < Y0 || k < .75 && Math.hypot(v.x, v.z - CZ) > .078) return v; const m = Math.sin(Math.PI * k), x = v.x, z = v.z - CZ, an = Math.atan2(z, x), R = 1 - b * m * (.40 - .13 * Math.sin(an * 3 - k * 6)), a = t * k, c = Math.cos(a), s = Math.sin(a); v.x = (x * c + z * s) * R; v.z = CZ + (-x * s + z * c) * R; return v; }
}
const PARS = `float kk(vec3 p){return smoothstep(${Y0},${Y1},p.y+max(0.,p.z+.015)*1.25);}`, PRE = `float k=kk(kP);if(kB>0.&&kP.y>${Y0}&&!(k<.75&&length(vec2(kP.x,kP.z-(${CZ})))>.078)){float m=sin(3.14159*k);vec2 q=vec2(kP.x,kP.z-(${CZ}));float an=atan(q.y,q.x);float fo=sin(an*3.-k*6.);float R=1.-kB*m*(.40-.13*fo);float a=kT*k,c=cos(a),s=sin(a);kP.xz=vec2(q.x*c+q.y*s,-q.x*s+q.y*c)*R+vec2(0.,${CZ});kN.xz=vec2(kN.x*c+kN.z*s,-kN.x*s+kN.z*c);kN=normalize(kN+vec3(0.,kB*m*cos(an*3.-k*6.)*.45,0.));}`;
export const loadFurimuku = async (base, opt = {}) => { const it = await loadCreature(base, { wisps: true, ...opt, kind: Furimuku }); bend(it.mats, it.u, PARS, PRE); return it; };
