// 化け物になる前の人たち。creature.js の読み込みをそのまま使い、くずさずに、まばたき・視線・口だけを足す。
// 使い方: import { loadPerson } from './person.js'; const f = await loadPerson('./asset/father/'); scene.add(f.root); f.play('idle'); 毎コマ f.update(dt)
import * as THREE from '../lib/three.module.js';
import { Creature, loadCreature, FACE } from './creature.js';
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), pq = new THREE.Quaternion();
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
export class Person extends Creature {
  constructor(...a) {
    super(...a); this.LEN = {}; this.jaw = this.jawTo = 0; this.lids = 0; this.lidsTo = 0; this.smile = 0; this.smileTo = 0; this.sad = 0; this.sadTo = 0; this.lookK = 0; this.lookTo = 1; this.maxYaw = 1.1; this.bl = 2; this.blk = 0; this.stoop = 0; this.stoopTo = 0; this.hands = 0; this.extra = null; this.a = { k: Object.keys(this.clips)[0], t: 0 };
  }
  // once: 終わりの姿で止まる
  play(k, fade = .4, rate = 1, once = false) { super.play(k, fade, rate); this.a.once = once; }
  get done() { return !!this.a.once && this.a.t >= this.clips[this.a.k].dur - .02; }
  smp(c, w) { const C = this.clips[c.k]; return this.sample(c, c.once ? Math.min(c.t, C.dur - 1.01 / C.fps) : c.t, w); }
  stride(k = 'walk') { const C = this.clips[k]; return (C.r[(C.n - 1) * 3 + 2] - C.r[2]) / C.dur; } // 足がすべらない速さ(m/秒)
  place(x, z, ry = 0, y = 0) { this.root.position.set(x, y, z); this.root.rotation.y = ry; }
  update(dt) {
    this.t += dt; const t = this.t, B = this.B, ease = (k, r) => { this[k] += (this[k + 'To'] - this[k]) * (1 - Math.exp(-dt * r)); };
    ease('jaw', 14); ease('smile', 4); ease('sad', 3); ease('stoop', 3); ease('lids', 10); this.lookK += ((this.look ? this.lookTo : 0) - this.lookK) * (1 - Math.exp(-dt * 4));
    this.a.t += dt * (this.a.rate ?? 1); let rx, ry;
    if (this.b && this.mix > 0) { this.b.t += dt * (this.b.rate ?? 1); this.mix = Math.max(0, this.mix - dt / this.fade); const w = 1 - this.mix, e = w * w * (3 - 2 * w), p = this.smp(this.b, 1), q = this.smp(this.a, e); rx = lerp(p[0], q[0], e); ry = lerp(p[1], q[1], e); } else [rx, ry] = this.smp(this.a, 1);
    for (const b of this.bones) { b.position.copy(b.userData.p); if (FACE.test(b.name)) b.quaternion.copy(b.userData.q); }
    B.root.position.set(rx, ry, 0); this.root.updateMatrixWorld(true);
    const face = this.root.getWorldQuaternion(new THREE.Quaternion()), ax = X.clone().applyQuaternion(face), br = Math.sin(t * 1.3) * .008;
    this.rot(B.Spine1, ax, br + this.stoop * .35); this.rot(B.Spine2, ax, br + this.stoop * .35); this.rot(B.Neck, ax, this.stoop * .25);
    if (this.extra) this.extra(this, dt); // 場面ごとの手の動きなど
    const fix = this.headFix || (this.headFix = this.restHead());
    if (this.look && this.lookK > .01) { // 体の向きから見て、無理のない範囲だけ顔を向ける
      B.Head.getWorldPosition(v0); v0.y += .07; v1.copy(this.look).sub(v0).applyQuaternion(face.clone().invert()); const yaw = clamp(Math.atan2(v1.x, v1.z), -this.maxYaw, this.maxYaw), pit = clamp(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -.8, .6);
      q1.setFromEuler(new THREE.Euler(-pit, yaw, 0, 'YXZ')).premultiply(face).multiply(fix); B.Head.parent.getWorldQuaternion(pq); q0.copy(pq).invert().multiply(q1); const half = B.Head.quaternion.clone().slerp(q0, this.lookK * .92); B.Head.quaternion.copy(half); B.Head.updateWorldMatrix(false, true);
    }
    const hq = B.Head.getWorldQuaternion(new THREE.Quaternion()).multiply(fix.clone().invert()), hx = X.clone().applyQuaternion(hq), hy = Y.clone().applyQuaternion(hq), hz = Z.clone().applyQuaternion(hq);
    const mv = (n, x, y, z) => { const b = B[n]; if (!b) return; b.getWorldPosition(v0); v0.addScaledVector(hx, x).addScaledVector(hy, y).addScaledVector(hz, z); b.parent.worldToLocal(v0); b.position.copy(v0); b.updateWorldMatrix(false, true); };
    // まばたき
    this.bl -= dt; if (this.bl < 0) { this.bl = 1.8 + Math.random() * 3.6; this.blk = 1; } this.blk = Math.max(0, this.blk - dt * 6.5); const bk = Math.sin(Math.min(1, this.blk) * Math.PI), lid = Math.max(this.lids, bk);
    const j = this.jaw, sm = this.smile, sd = this.sad; this.rot(B.MJaw, hx, j * .26); mv('MJaw', 0, -j * .004, 0);
    for (const [s, g] of [['L', 1], ['R', -1]]) {
      mv(s + 'EyeBlinkTop', 0, -.0125 * lid, .0012 * lid); mv(s + 'EyeBlinkBottom', 0, .0012 * lid + sm * .0012, 0);
      mv(s + 'MouthCorner', g * (sm * .0045 - j * .002), sm * .0042 - sd * .0030 - j * .003, -sm * .002); mv(s + 'Cheek', g * sm * .0012, sm * .0030, sm * .0008); mv(s + 'InnerEyebrow', -g * sd * .0018, sd * .0050 - this.jaw * .0004, 0); mv(s + 'OuterEyebrow', 0, -sd * .0016, 0); mv(s + 'Upperlip', 0, j * .0012, 0);
    }
    if (this.look) for (const s of ['L', 'R']) { const b = B[s + 'Eye']; b.getWorldPosition(v0); v1.copy(this.look).sub(v0).applyQuaternion(hq.clone().invert()); const ey = clamp(Math.atan2(v1.x, v1.z), -.5, .5) * this.lookTo, ep = clamp(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -.35, .3) * this.lookTo; q1.setFromEuler(new THREE.Euler(-ep + Math.sin(t * 5.3) * .004, ey + Math.sin(t * 6.7) * .005, 0, 'YXZ')); const dq = hq.clone().multiply(q1).multiply(hq.clone().invert()); b.parent.getWorldQuaternion(pq); q0.copy(pq).invert().multiply(dq).multiply(pq); b.quaternion.premultiply(q0); b.updateWorldMatrix(false, true); }
  }
}
// 声に合わせて口を動かす：毎コマ、声の大きさ(0〜1)を渡す。声を出さない「ごめん」は mouthed(p, 0〜1の進み) を使う
export const talk = (p, level) => { p.jawTo = clamp(level * 1.5, 0, 1); };
export const mouthed = (p, u) => { const k = [[0, 0], [.08, .45], [.30, .5], [.42, .05], [.55, .55], [.72, .35], [.82, .02], [1, 0]]; let v = 0; for (let i = 1; i < k.length; i++) if (u <= k[i][0]) { const a = k[i - 1], b = k[i], e = (u - a[0]) / (b[0] - a[0]); v = lerp(a[1], b[1], e * e * (3 - 2 * e)); break; } p.jawTo = p.jaw = v; };
export const loadPerson = (base, opt = {}) => loadCreature(base, { ...opt, kind: opt.kind || Person });
