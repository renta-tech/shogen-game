// かべの人。壁の中にいて、紙を破るように、手と顔だけが出てくる。
// 壁の面を z=0、部屋の側を +z として置く： k.place(x, 0, z, 向き)。体の後ろ半分は、いつも壁の板の裏にかくれる。
import * as THREE from '../lib/three.module.js';
import { Creature, loadCreature, FACE } from './creature.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ss = THREE.MathUtils.smoothstep;
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), v0 = V(0, 0, 0), v1 = V(0, 0, 0), v2 = V(0, 0, 0), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), pq = new THREE.Quaternion(), wq = new THREE.Quaternion();
export class Kabe extends Creature {
  constructor(...a) {
    super(...a); this.LEN = { Neck: 1.75, L_Forearm: 1.22, R_Forearm: 1.22, L_Hand: 1.42, R_Hand: 1.42 }; for (const s of 'LR') for (let f = 0; f < 5; f++) for (const j of ['1', '2']) this.LEN[`${s}_Finger${f}${j}`] = f ? 1.7 : 1.45;
    this.a = { k: 'idle', t: 0 }; this.out = 0; this.outTo = 0; this.rate = 1.6; this.listen = 0; this.listenTo = 0; this.write = 0; this.writeTo = 0; this.grab = 0; this.grabTo = 0; this.jaw = 0; this.jawTo = 0; this.low = 0; this.lowTo = 0; this.pen = V(.26, 1.36, .012); this.penAt = V(0, 0, 0); this.wk = 0; this.yawMax = .9; this.calm = 0; this.look = null; this.hush = 0;
  }
  place(x, y, z, ry = 0) { this.root.position.set(x, y, z); this.root.rotation.y = ry; }
  // 場面：hide=壁の中 / tips=指先と、ふくらんだ顔だけ / write=壁に書いている / listen=耳を外へ出して聞く / out=上半身 / grab=つかみに来る
  mode(m, rate) {
    const M = { hide: [0, 0, 0, 0, 0], tips: [.34, 0, 0, 0, 0], write: [.50, .55, 1, 0, 0], listen: [.62, 1, 0, 0, 0], out: [1, .1, 0, 0, .15], grab: [1.25, 0, 0, 1, .5] }[m]; [this.outTo, this.listenTo, this.writeTo, this.grabTo, this.jawTo] = M; this.rate = rate ?? (m === 'grab' ? 5 : 1.6); this.m = m;
  }
  // 腕：肩から目標まで、ひじを外へ張って曲げる
  arm(s, tgt, pole, dir, nrm) {
    const U = this.B[s + '_UpperArm'], F = this.B[s + '_Forearm'], H = this.B[s + '_Hand'], a = U.getWorldPosition(V(0, 0, 0)), b = F.getWorldPosition(V(0, 0, 0)), c = H.getWorldPosition(V(0, 0, 0)), l1 = a.distanceTo(b), l2 = b.distanceTo(c), to = tgt.clone().sub(a), D = clamp(to.length(), .08, (l1 + l2) * .995); to.normalize();
    const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), po = pole.clone().addScaledVector(to, -pole.dot(to)).normalize(), e = a.clone().addScaledVector(to, x).addScaledVector(po, h), w = a.clone().addScaledVector(to, D);
    const aim = (B, from, cur, want) => { q1.setFromUnitVectors(cur.clone().sub(from).normalize(), want.clone().sub(from).normalize()); B.parent.getWorldQuaternion(pq); q0.copy(pq).invert().multiply(q1).multiply(pq); B.quaternion.premultiply(q0); B.updateWorldMatrix(false, true); };
    aim(U, a, b, e); F.getWorldPosition(b); H.getWorldPosition(c); aim(F, b, c, w);
    // 手のひら：指の向き dir、手の甲の向き nrm
    H.getWorldPosition(c); const m1 = this.B[s + '_Finger2'].getWorldPosition(V(0, 0, 0)), i = this.B[s + '_Finger1'].getWorldPosition(V(0, 0, 0)), p = this.B[s + '_Finger4'].getWorldPosition(V(0, 0, 0)); const f0 = m1.sub(c).normalize(), n0 = i.sub(p).cross(f0).normalize().multiplyScalar(s === 'L' ? -1 : 1), M = (f, n) => { const n2 = n.clone().addScaledVector(f, -n.dot(f)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.clone().cross(n2), f, n2)); }; q1.copy(M(dir.clone().normalize(), nrm)).multiply(M(f0, n0).invert()); H.parent.getWorldQuaternion(pq); q0.copy(pq).invert().multiply(q1).multiply(pq); H.quaternion.premultiply(q0); H.updateWorldMatrix(false, true);
  }
  tip(s = 'R', f = 1) { return this.B[`${s}_Finger${f}2`].localToWorld(V(this.B[`${s}_Finger${f}2`].userData.p.x * 1.6, 0, 0)); }
  update(dt) {
    this.t += dt; const t = this.t, B = this.B, ea = (k, r) => { this[k] += (this[k + 'To'] - this[k]) * (1 - Math.exp(-dt * r)); };
    ea('out', this.rate); ea('listen', 1.8); ea('write', 3); ea('grab', this.rate); ea('jaw', 5); ea('low', 2); this.a.t += dt * .5; this.sample(this.a, this.a.t, 1);
    for (const b of this.bones) { const p = b.userData.p, l = this.LEN[b.name] || 1; b.position.set(p.x * l, p.y * l, p.z * l); if (FACE.test(b.name)) b.quaternion.copy(b.userData.q); }
    const o = this.out, L = this.listen, W = this.write, G = this.grab, br = Math.sin(t * 1.4) * (1 - this.hush);
    // 出てくる量：顔が先、つぎに肩、最後に胸
    this.twK *= 1 - this.calm * .75; B.root.position.set(Math.sin(t * .6) * .006 - L * .10, .94 - this.low * .5 - G * .06, lerp(-.36, .02, ss(o, 0, 1)) + G * .16); this.root.updateMatrixWorld(true);
    const wr = this.root.getWorldQuaternion(new THREE.Quaternion()), ax = X.clone().applyQuaternion(wr), ay = Y.clone().applyQuaternion(wr), az = Z.clone().applyQuaternion(wr), W2 = v => v.applyMatrix4(this.root.matrixWorld);
    this.rot(B.Spine1, ax, .16 + o * .10 + G * .22 + br * .01); this.rot(B.Spine2, ax, .20 + o * .12 + G * .2 + br * .014); this.rot(B.Spine2, ay, -L * .42); this.rot(B.Neck, ax, .42 - L * .2 + G * .2);
    // 頭
    this.tw -= dt; if (this.tw < 0) { this.tw = Math.random() < .3 ? .06 + Math.random() * .09 : 1.2 + Math.random() * 3; this.twA.set((Math.random() - .5) * .16, (Math.random() - .5) * .36, (Math.random() - .5) * .3); } this.twK = (this.twK || 0) + ((this.tw < .15 ? 1 : 0) - (this.twK || 0)) * (1 - Math.exp(-dt * 24)); const fix = this.headFix || (this.headFix = this.restHead());
    let yaw = 0, pit = .10; if (this.look) { B.Head.getWorldPosition(v0); v1.copy(this.look).sub(v0).applyQuaternion(wr.clone().invert()); yaw = clamp(Math.atan2(v1.x, v1.z), -this.yawMax, this.yawMax); pit = clamp(-Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -.4 * this.yawMax, .6 * this.yawMax); }
    yaw = lerp(yaw, -1.28, L); const roll = lerp(.12 + Math.sin(t * .41) * .05 * (1 - this.calm), -.16 + Math.sin(t * .5) * .05, L); // 聞くときは、左の大きな耳を外へ
    q1.setFromEuler(new THREE.Euler(pit * (1 - L) + this.twA.x * this.twK, yaw + this.twA.y * this.twK * (1 - L * .7), roll + this.twA.z * this.twK, 'YXZ')).premultiply(wr).multiply(fix); B.Head.parent.getWorldQuaternion(pq); B.Head.quaternion.copy(pq.invert().multiply(q1)); B.Head.updateWorldMatrix(false, true);
    // 手：ふだんは顔の両わきで、指先を壁の表につけている
    const fl = clamp((o - .12) / .35, 0, 1); this.wk += dt * W * (6 + Math.sin(t * 1.7) * 3); const wx = (this.wk * .011) % .16, stroke = V(Math.sin(this.wk * 2.3) * .010 + Math.sin(this.wk * 5.1) * .004, Math.sin(this.wk * 3.7) * .012, 0);
    for (const s of ['L', 'R']) {
      const g = s === 'L' ? 1 : -1, sway = Math.sin(t * .9 + g) * .006;
      const rest = V(g * (.25 + .06 * o), 1.34 - this.low * .5 + sway + (g > 0 ? .10 : -.04), lerp(-.10, .075, fl)); let tg = rest, dir = V(-g * .10, .80, -.46 + .1 * fl), nr = V(g * .1, .45, 1), pole = V(g * 1, -.55, .35);
      if (s === 'R' && W > .01) { const p = this.pen.clone().add(V(-.52 + wx, 0, 0)).add(stroke); const wrist = p.clone().add(V(-.02, -.150, .115)); tg = tg.clone().lerp(wrist, W); dir = dir.lerp(V(.10, .72, -.62), W); nr = nr.lerp(V(-.35, .55, .8), W); }
      if (G > .01) { const u = Math.sin(t * 7 + g * 1.3) * .012, look = this.look ? this.root.worldToLocal(this.look.clone()) : V(0, 1.4, 1); const gp = V(lerp(g * .20, look.x + g * .12, .6), lerp(1.36, look.y - .06, .6) + u, Math.min(.66, look.z - .16)); tg = tg.clone().lerp(gp, G); dir = dir.lerp(V(-g * .25, .12, 1), G); nr = nr.lerp(V(g * .15, 1, .1), G); pole.lerp(V(g * 1, -.6, -.1), G); }
      this.arm(s, W2(tg.clone()), pole.applyQuaternion(wr), dir.applyQuaternion(wr), nr.applyQuaternion(wr));
      // 指：えんぴつのように、まっすぐ
      for (let f = 0; f < 5; f++) for (const j of ['', '1', '2']) { const b = B[`${s}_Finger${f}${j}`]; if (!b) continue; const w = f ? (j ? .10 : .16) : .04; b.quaternion.copy(b.userData.q); wq.setFromAxisAngle(Z, -(w + (.04 + .05 * G) * Math.sin(t * (1.1 + G * 5) + f * 1.3 + g)) * (s === 'R' && W > .5 && f > 1 ? 3.2 : 1)); b.quaternion.multiply(wq); if (f && !j) { wq.setFromAxisAngle(Y, (f - 2.5) * (.10 + .06 * G)); b.quaternion.multiply(wq); } }
    }
    this.root.updateMatrixWorld(true);
    const hq = B.Head.getWorldQuaternion(new THREE.Quaternion()).multiply(fix.clone().invert()), hx = X.clone().applyQuaternion(hq), hy = Y.clone().applyQuaternion(hq), hz = Z.clone().applyQuaternion(hq), mv = (n, x, y, z) => { const b = B[n]; if (!b) return; b.getWorldPosition(v0); v0.addScaledVector(hx, x).addScaledVector(hy, y).addScaledVector(hz, z); b.parent.worldToLocal(v0); b.position.copy(v0); b.updateWorldMatrix(false, true); };
    this.bl = (this.bl ?? 3) - dt; if (this.bl < 0) { this.bl = 3 + Math.random() * 6; this.blk = 1; } this.blk = Math.max(0, (this.blk || 0) - dt * 5); const lid = { L: Math.sin(Math.min(1, this.blk) * Math.PI) - .20, R: 1 }; for (const s of ['L', 'R']) { mv(s + 'EyeBlinkTop', 0, -.0125 * lid[s], .001 * lid[s]); mv(s + 'EyeBlinkBottom', 0, .0012 * lid[s], 0); } // 右目は壁紙の下。左目だけがあいている
    this.eye(hq); const wh = this.jaw + Math.max(0, Math.sin(t * 9) * Math.sin(t * 3.1)) * .10 * (W + .2); this.rot(B.MJaw, hx, wh * .34); mv('LMouthCorner', 0, -wh * .012, 0);
  }
  // 片方だけ残った目が、look を追う
  eye(hq = this.B.Head.getWorldQuaternion(new THREE.Quaternion()).multiply((this.headFix || (this.headFix = this.restHead())).clone().invert())) {
    if (!this.look) return; const b = this.B.LEye; b.quaternion.copy(b.userData.q); b.updateWorldMatrix(true, true);
    b.getWorldPosition(v0); v1.copy(this.look).sub(v0).applyQuaternion(hq.clone().invert()); q1.setFromEuler(new THREE.Euler(-clamp(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -.4, .4), clamp(Math.atan2(v1.x, v1.z), -.62, .62), 0, 'YXZ')); const dq = hq.clone().multiply(q1).multiply(hq.clone().invert()); b.parent.getWorldQuaternion(pq); q0.copy(pq).invert().multiply(dq).multiply(pq); b.quaternion.premultiply(q0); b.updateWorldMatrix(false, true);
  }
  headPos(v) { this.B.Head.getWorldPosition(v); v.y += .06; return v; }
}
export const loadKabe = (base, opt = {}) => loadCreature(base, { ...opt, kind: Kabe });
