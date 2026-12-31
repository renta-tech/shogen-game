// ふりむく女：体は向こうを向いたまま、後ろ歩きで近づいてくる。turn=0 うしろ姿、turn=1 首だけがこちらを向く。
import * as THREE from '../lib/three.module.js';
import { Creature, FACE } from './creature.js';
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), O = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), pq = new THREE.Quaternion(), wq = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), m4 = new THREE.Matrix4(), eu = new THREE.Euler();
export class Woman extends Creature {
  constructor(...a) { super(...a); this.LEN = { Head: 1.75, Neck: 1.05, L_Hand: 1.12, R_Hand: 1.12, L_Forearm: 1.05, R_Forearm: 1.05 }; for (const s of 'LR') for (let f = 1; f < 5; f++) for (const j of '12') this.LEN[`${s}_Finger${f}${j}`] = 1.45; this.root.rotation.y = Math.PI; this.grin = .3; this.grinTo = .3; this.go = 0; this.phase = 0; this.run = 1; this.tilt = this.tiltTo = .06; this.turn = 1; this.shut = 0; this.bow = 0; this.bowTo = 0; }
  headPos(v) { this.B.Head.getWorldPosition(v); v.y += .065; return v; }
  speed_() { return this.stride2() * this.go; }
  stride2() { const C = this.clips.walk; return (C.r[(C.n - 1) * 3 + 2] - C.r[2]) / C.dur * 1.02; }
  pose(z, x = 0) { this.root.position.set(x, 0, z); }
  mode(m) {
    this.walking = m === 'walk' || m === 'close'; if (m === 'walk') { this.phase = 0; this.run = 1; }
    if (this.walking) this.play('walk', .01, 0); else this.play('idle', m === 'arrive' ? .6 : .01, .8);
    this.grinTo = { far: .15, near: .55, face: 1, walk: .25, close: .7, arrive: 1 }[m]; this.tiltTo = { far: .05, near: .22, face: .14, walk: .10, close: .34, arrive: .42 }[m]; this.bowTo = m === 'arrive' ? 1 : m === 'near' || m === 'face' ? .5 : 0;
  }
  update(dt) {
    this.t += dt; const t = this.t, B = this.B, k = 1 - Math.exp(-dt * 3);
    this.grin += (this.grinTo - this.grin) * k * .5; this.bow += (this.bowTo - this.bow) * k * .6; this.tilt += (this.tiltTo - this.tilt) * (1 - Math.exp(-dt * 9)) * (this.go > .1 && this.walking ? 0 : 1);
    // 数歩すべるように来ては、ぴたりと止まる
    if (this.ext != null) { this.go = this.ext; this.a.rate = this.fwd ? this.go : -this.go; } else if (this.walking) { this.phase -= dt; if (this.phase < 0) { this.run = !this.run; this.phase = this.run ? 1.0 + Math.random() * .9 : .45 + Math.random() * .8; } this.go += ((this.run ? 1.15 : 0) - this.go) * (1 - Math.exp(-dt * 11)); this.a.rate = -this.go; } else { this.go = 0; }
    this.a.t += dt * (this.a.rate == null ? 1 : this.a.rate); let rx, ry;
    if (this.b && this.mix > 0) { this.mix = Math.max(0, this.mix - dt / this.fade); const w = 1 - this.mix, e = w * w * (3 - 2 * w), p = this.sample(this.b, this.b.t, 1), q = this.sample(this.a, this.a.t, e); rx = p[0] + (q[0] - p[0]) * e; ry = p[1] + (q[1] - p[1]) * e; } else [rx, ry] = this.sample(this.a, this.a.t, 1);
    for (const b of this.bones) { const p = b.userData.p, l = this.LEN[b.name] || 1; b.position.set(p.x * l, p.y * l, p.z * l); if (FACE.test(b.name)) b.quaternion.copy(b.userData.q); }
    B.root.position.set(rx, ry, 0); this.root.updateMatrixWorld(true);
    B.L_Thigh.getWorldPosition(v0); B.R_Thigh.getWorldPosition(v1); let yaw = Math.atan2(v0.z - v1.z, -(v0.x - v1.x)) - (this.root.rotation.y - Math.PI); yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); if (this.root.scale.y < 0) yaw *= 1; this.yw = this.yw == null || this.mix <= 0 && !this.yset ? yaw : this.yw + (yaw - this.yw) * (1 - Math.exp(-dt * 1.2)); this.yset = 1; this.rot(B.root, Y, -this.yw * .9); // 腰はまっすぐ向こうへ
    // 背をこちらへ反らせ、ねじれを背・首・頭で分けあう
    const br = Math.sin(t * .9) * .006; this.rot(B.Spine1, X, .04 + this.bow * .10 + br); this.rot(B.Spine2, X, .05 + this.bow * .13); this.rot(B.Spine2, Y, this.walking ? .15 : -.12); this.rot(B.Neck, Y, 1.25 * this.turn); this.rot(B.Neck, X, .12 + this.bow * .16);
    if (this.look) {
      B.Head.getWorldPosition(v0); v1.copy(this.look).sub(v0).normalize(); if (this.turn < .999) { const by = this.root.rotation.y, ty = Math.atan2(v1.x, v1.z); let d = ty - by; d = Math.atan2(Math.sin(d), Math.cos(d)); if (d < 0) d += Math.PI * 2; const a = by + d * this.turn, h = Math.hypot(v1.x, v1.z); v1.set(Math.sin(a) * h, v1.y * this.turn - .10 * (1 - this.turn), Math.cos(a) * h).normalize(); } q1.setFromRotationMatrix(m4.lookAt(v1, O, Y)); this.tw -= dt; if (this.tw < 0) { this.tw = 1.4 + Math.random() * 3; this.tq = (Math.random() - .5) * .5; } this.tk = (this.tk || 0) + (((this.tw < .12 && this.tq) || 0) - (this.tk || 0)) * (1 - Math.exp(-dt * 30));
      q1.multiply(q0.setFromEuler(eu.set(.05, 0, this.tilt + this.tk))).multiply(this.headFix || (this.headFix = this.restHead())); B.Head.parent.getWorldQuaternion(pq); B.Head.quaternion.copy(pq.invert().multiply(q1)); B.Head.updateWorldMatrix(false, true);
    }
    // 手は体の横で、指だけが数をかぞえるように動く
    for (const s of ['L', 'R']) for (let f = 0; f < 5; f++) { const c = .10 + .22 * Math.max(0, Math.sin(t * 2.1 - f * .8 + (s === 'L' ? 0 : 2))); for (const j of ['', '1', '2']) { wq.setFromAxisAngle(Z, -c * (j ? 1 : .4)); B[`${s}_Finger${f}${j}`].quaternion.multiply(wq); } }
    this.root.updateMatrixWorld(true);
    // 閉じたまま裂けていく笑い
    const g = this.grin + (this.tk ? .1 : 0), hq = B.Head.getWorldQuaternion(new THREE.Quaternion()).multiply(this.headFix ? this.headFix.clone().invert() : this.restHead().invert()), hx = X.clone().applyQuaternion(hq), hy = Y.clone().applyQuaternion(hq), hz = Z.clone().applyQuaternion(hq);
    const mv = (n, x, y, z) => { const b = B[n]; if (!b) return; b.getWorldPosition(v0); v0.addScaledVector(hx, x).addScaledVector(hy, y).addScaledVector(hz, z); b.parent.worldToLocal(v0); b.position.copy(v0); b.updateWorldMatrix(false, true); };
    this.rot(B.MJaw, hx, g * .085); mv('MJaw', 0, -g * .001, 0);
    for (const [s, sg] of [['L', 1], ['R', -1]]) { mv(s + 'MouthCorner', sg * g * .015, g * .013, -g * .006); mv(s + 'MouthBottom', sg * g * .005, g * .001, 0); mv(s + 'Upperlip', sg * g * .003, g * .005, 0); mv(s + 'Caninus', sg * g * .002, g * .005, 0); mv(s + 'Cheek', sg * g * .002, g * .005, g * .002); mv(s + 'EyeBlinkTop', 0, .0022, 0); mv(s + 'EyeBlinkBottom', 0, -.0012, 0); }
    mv('MUpperLip', 0, g * .004, 0); mv('MBottomLip', 0, -g * .002, 0);
    if (this.look) for (const s of ['L', 'R']) { const b = B[s + 'Eye']; b.getWorldPosition(v0); v1.copy(this.look).sub(v0).normalize(); q1.setFromRotationMatrix(m4.lookAt(v1, O, hy)); const dq = q1.multiply(hq.clone().invert()); b.parent.getWorldQuaternion(pq); q0.copy(pq).invert().multiply(dq).multiply(pq); b.quaternion.premultiply(q0); b.updateWorldMatrix(false, true); }
  }
}
