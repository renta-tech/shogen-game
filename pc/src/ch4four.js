// 廊下をふさぐもの：406と407の四人。k=0 ならんで立つ人 → 1 くっついた姿。
// 廊下の奥の体は yonin.js（物語のスレッドの作）。読めない時だけ、四人の人形をよせた形（下の A→B）で代わりをする。
// 目の前の四つの顔と、口がひらく所（close）は、いつも四人の人形でやる。口は show reset update close mouth jawTo at k to
import { kaoYonin } from './kao.js';
import * as THREE from 'three';
import { loadKatachi, lod, melt } from './ch4body.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, ss = THREE.MathUtils.smoothstep, Z = V(0, 0, 1), X = V(1, 0, 0);
export const FZ = -12.55;
// 立つ場所 [x, z, 向き] → くっついた場所 [x, y, z, 横だおし, 前だおし, 首ののび, 頭のかたむき]
const A = [[.30, -.10, -.05], [-.26, 0, .06], [-.80, -.14, .16], [.82, -.04, -.18]], B = [[.10, .06, -.20, -.10, .10, 1.9, .42], [-.20, -.18, -.02, .52, .16, 2.5, -.70], [-.30, .20, -.30, .95, .05, 3.0, -.5], [.34, -.30, .04, -.72, .22, 2.3, .85]];
// 目の前：まん中は自治会長の口
const C = [[0, 0, 0, 0, .06, 1.35, .10], [-.24, -.20, -.13, .42, .12, 1.7, -.42], [.02, .30, -.30, .20, .28, 2.0, .28], [.27, -.13, -.15, -.46, .10, 1.7, .55]];
export class Four {
  // 奥の体。broken を k に合わせる
  async body(base = './asset/yonin/') { try { const { loadYonin } = await import('./yonin.js'), y = await loadYonin(base, { arms: 6 }); for (const m of y.mats_) { m.envMap = this.E.env(); m.envMapIntensity = .35; } y.four.receiveShadow = y.fused.receiveShadow = false; await kaoYonin(y); const K = await loadKatachi(); this.lf = [lod(y.four, K.four), lod(y.fused, melt(y.fused, K.fused))]; y.root.visible = false; this.E.scene.add(y.root); this.y = y; } catch (e) { console.warn('yonin', e); } }
  // 体から出る腕は、廊下の網と同じ「そでの腕」で描く。だれの腕かは、出ている場所の人に合わせる
  limbs() { const y = this.y, A = this.A; if (!A) return; if (!this.lb) this.lb = y.arms.map((a, i) => A.arm([2, 0, 3, 3, 2, 1][i % 6], i % 2 === 1, { on: false, curl: .12, fine: 1 })); const M = y.root.matrixWorld, v = this.on && !this.at; y.arms.forEach((a, i) => { const b = this.lb[i], g = a.mesh.visible; a.mesh.visible = false; b.on = v && g; if (!b.on) return; for (let j = 0; j < 4; j++) b.p[j].copy(a.bones[j].position).applyMatrix4(M); const m1 = V().lerpVectors(b.p[0], b.p[2], .5), m2 = V().lerpVectors(b.p[1], b.p[3], .5); b.p[1].lerp(m1, .42); b.p[2].lerp(m2, .42); b.p[0].addScaledVector(V().subVectors(b.p[1], b.p[0]).normalize(), -.26).lerp(V(y.root.position.x, y.root.position.y + 1.15, y.root.position.z).addScaledVector(V(Math.sin(y.root.rotation.y), 0, Math.cos(y.root.rotation.y)), -.05), .12); b.q.copy(y.root.quaternion).multiply(a.bones[3].quaternion); const s = a.bones[3].scale.x; b.w = 1.18 * s; b.hs = s; b.curl = .10 + a.lift * .3; }); }
  vis() { const f = this.on && !this.at && this.y; if (this.at) this.on = true; if (this.y) this.y.root.visible = !!f; if (this.lb && !f) this.lb.forEach(b => { b.on = false; }); if (this.at || this.was) for (const p of this.ps) p.root.visible = !!this.at; this.was = this.at; }
  constructor(E, ps) { this.E = E; this.ps = ps; this.k = 0; this.to = 0; this.at = null; this.jawTo = 0; this.jaw = 0; this.t = 0; this.y0 = 0; this.tw = [0, 0, 0, 0];  }
  // 立つ所と向き
  put(x, y, z, ry = 0) { if (!this.y) return; this.y.root.position.set(x, y, z); this.y.root.rotation.y = ry; }
  show(v) { this.on = v; this.vis(); }
  reset(k, o) { this.k = this.to = k; if (this.y) { this.y.broken = this.y.brokenTo = k; this.y.setArms(Math.round(k * 6)); this.y.arms.forEach((a, i) => { a.grow = a.growTo; }); } this.at = null; this.jaw = this.jawTo = 0; if (o) this.ps.forEach((p, i) => { p.play('idle', .01, .55 + i * .05); p.a.t = i * 1.7; p.smile = p.smileTo = i === 3 ? 0 : .9; p.sad = p.sadTo = i === 3 ? .8 : 0; p.jaw = p.jawTo = 0; p.lids = p.lidsTo = 0; p.maxYaw = 1.5; p.lookK = 1; p.lookTo = 1; }); }
  neck(p, i) { const k = this.at ? 1 : this.k, n = lerp(1, (this.at ? C : B)[i][5], ss(k, .02, 1)), h = p.B.Head, c = p.B.Neck; h.position.multiplyScalar(n); c.position.multiplyScalar(lerp(1, 1.25, k)); h.updateWorldMatrix(false, true); const s = Math.sin(this.t * (.7 + i * .13) + i) * .10 * k; p.rot(c, Z, s); }
  close(v) { this.at = v; this.vis(); this.ps.forEach((p, i) => { p.extra = v ? q => this.neck(q, i) : null; }); this.ps.forEach((p, i) => { p.mesh.castShadow = true; }); if (v) { this.k = this.to = 1; for (const p of this.ps) { p.smile = p.smileTo = 0; p.sad = p.sadTo = .5; } this.jaw = this.jawTo = 0; } else { this.jawTo = 0; this.ps.forEach((p, i) => { p.mesh.castShadow = i < 2; }); } }
  mouth(v) { const p = this.ps[0]; p.B.MBottomLip.getWorldPosition(v); const u = p.B.MUpperLip.getWorldPosition(V()); return v.lerp(u, .45); }
  update(dt, look) {
    if (!this.on) return; this.t += dt; const t = this.t; this.k += (this.to - this.k) * (1 - Math.exp(-dt * 2.2)); this.jaw += (this.jawTo - this.jaw) * (1 - Math.exp(-dt * 6)); const k = this.k, e = ss(k, 0, 1), cl = this.at; if (this.pl) this.pl.forEach(f => f && f(cl ? [0, 1, 0] : 1)); if (this.y && !cl) { const y = this.y; if (this.to > y.brokenTo + .01) y.jolt(0); y.setBroken(this.to, .16); y.setArms(Math.round(this.to * 6)); y.update(dt); const dz = look ? look.distanceTo(y.root.position) : 9; this.lf.forEach(f => f && f(dz > 2.8 ? 1 : 0)); this.limbs(); return; }
    this.ps.forEach((p, i) => {
      const a = A[i], b = cl ? C[i] : B[i], q = cl ? 1 : e, r = p.root, br = Math.sin(t * 1.1 + i * 1.3) * .012 * (.3 + q); let x = lerp(a[0], b[0], q), y = b[1] * q + br, z = (cl ? cl.z : FZ) + lerp(a[1], b[2], q);
      r.rotation.set(b[4] * q, a[2] * (1 - q), b[3] * q, 'YXZ'); r.position.set(x, y, z);
      // 横だおしの体は、胸の高さを軸に回す
      const h = 1.22; r.position.x += Math.sin(b[3] * q) * h; r.position.y += h * (1 - Math.cos(b[3] * q)); r.position.z -= Math.sin(b[4] * q) * h * .6; p.look = look; const tl = this.tw[i] = (this.tw[i] || 0) - dt; if (tl < 0) this.tw[i] = 1.2 + Math.random() * 3; const jk = q > .3 && tl > 0 && tl < .09 ? .22 : 0; p.jawTo = cl ? (i ? .35 : 0) : q > .5 ? .25 + .2 * Math.sin(t * .8 + i) : 0; if (cl && !i) p.jaw = p.jawTo = this.jaw * 2.9; if (!cl && i < 3) p.smileTo = lerp(.9, 1.5, q);
      if (cl) this.fit(p, i, b, cl); p.update(dt); const n = V(0, 0, 1).transformDirection(p.B.Head.matrixWorld); p.rot(p.B.Head, look ? V().copy(look).sub(p.B.Head.getWorldPosition(V())).normalize() : Z, b[6] * q + jk); this.after(p, i);
    });
  }
  fit(p, i, b, cl) { // 頭が、決めた所に来るようにずらす
    const h = p.B.Head.getWorldPosition(V()); p.root.position.add(V(cl.x + b[0] - h.x, cl.y - .04 + b[1] - h.y, cl.z + b[2] - h.z));
  }
  after() {}
}
