// ふりむく女の動き。見ると来る（1日目）／うしろからついてくる／見ていないと来る（かばんを持っている間）
import { THREE } from './mats.js';
import { Foe } from './foe.js';
import { floorOf } from './level.js';
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ang = a => Math.atan2(Math.sin(a), Math.cos(a)), PI = Math.PI;
export class Onna extends Foe {
  constructor(G, w, X) { super(G); this.w = w; this.X_ = X; Object.assign(this, { gz: 0, tn: 0, gt: 0, trail: [], shut: 0, dt_: 1, stp: 0, lf: false, seen: false, watch: 0 }); }
  get back() { return this.F('face') !== 'front'; } get wet() { return this.F('hand') === 'wet'; } get blank() { return this.F('face') === 'blank'; }
  // うしろ姿で立つ
  stand(x, y, z, o = {}) { const w = this.w; this.set(x, y, z); this.st = 'stand'; this.gz = 0; this.tn = 0; this.told = 0; w.broken = w.brokenTo = o.broken || 0; w.fwd = !this.back; w.turn = this.back ? 0 : 1; w.ext = 0; w.play('idle', .01, .8); w.b = null; w.grin = w.grinTo = this.back ? .15 : .35; w.tilt = w.tiltTo = .06; w.bow = w.bowTo = 0; w.root.scale.set(1, 1, 1); this.ry = o.ry == null ? (this.back ? this.awayY() : this.awayY() + PI) : o.ry; this.o = o; }
  awayY() { const P = this.G.P; return Math.atan2(this.x - P.x, this.z - P.z); }
  follow(lag = 3) { this.st = 'behind'; this.tn = 0; this.lag = lag; this.trail = [{ x: this.x, y: this.y, z: this.z }]; const P = this.G.P; this.trail.push({ x: P.x, y: P.y, z: P.z }); this.stp = 0; this.w.turn = 0; this.w.brokenTo = this.w.broken = 0; }
  angel() { this.st = 'angel'; this.fz = 0; this.miss = 0; this.stp = 0; }
  hideAway() { super.hideAway(); if (this.w) this.w.root.visible = false; }
  // 見えているか（目をとじていれば、見えない）
  see(w, h) { if (this.shut > .5 || this.G.flk > .05 || this.G.dark > 0 || !this.same2()) return false; const [a, b, d] = this.off(1.42); if (this.G.X.fogged(this.G.cam.position, { x: this.x, y: this.y + 1.3, z: this.z })) return false; this.d = d; return a < w && b < h && d < 15 && (this.clear(1.5) || this.clear(.9)); }
  same2() { return Math.abs(this.y - this.G.P.y) < 2.2; }
  step(d, v = .8) { const { G } = this; this.lf = !this.lf; G.S.bare(d + (this.same() ? 0 : 3), this.X_.pan(this.x, this.z), v); this.X_.print(this.x + (this.lf ? .08 : -.08) * Math.cos(this.ry), this.y, this.z - (this.lf ? .08 : -.08) * Math.sin(this.ry), this.ry, this.lf); }
  update(dt) {
    const { G, w } = this, P = G.P, S = G.S, X = this.X_, d = this.flat(), k = 1 - (this.mercy || 0) * .55; this.shut = X.shut(); this.sus *= Math.exp(-dt * 3); w.look = G.cam.position; if (this.script) return this.script(dt);
    if (this.st === 'stand') {
      const see = this.see(.27, .42), front = !this.back; if (see && this.blank) return this.glance(dt); if (see) { this.gz += dt; this.gt += dt; if (!this.told && this.gz > .25) { this.told = 1; X.first(this); } } else this.gz = clamp(this.gz - dt * 3, 0, 1.4);
      const on = see && this.gz > .35 && !this.o.still; let v = 0; if (on) { this.sus = Math.max(this.sus, lerp(this.sus, clamp(1.15 - this.d / 6, .15, .95), 1 - Math.exp(-dt * 5))); if (d > (front ? .7 : 1.05)) v = (front ? 1.75 : 1.35) * k * clamp((this.gz - .2) / 1.1, .3, 1) * clamp(this.gt / 2.4, .3, 1); }
      if (v) { const m = this.toward(P, dt, v); this.stp -= m; if (this.stp < 0) { this.stp = .36; this.step(d); } w.ext = v; w.play('walk', .15, 0); } else { w.ext = 0; w.play('idle', .3, .8); } if (!see) this.ry += ang(this.awayY() + (front ? PI : 0) - this.ry) * (1 - Math.exp(-dt * 6)); else this.ry += ang(this.awayY() + (front ? PI : 0) - this.ry) * (1 - Math.exp(-dt * 2));
      if (front) { w.turn = 1; w.grinTo = on ? 1 : .35; if (d < .85 && on) return G.caught(this.wet && this.hadBeh ? 'wet' : 'front'); } else this.turning(dt, on && d < 1.5, 1.6 / k, 2.4);
      this.body(dt);
    } else if (this.st === 'behind') this.behind(dt, k);
    else if (this.st === 'angel') this.angelStep(dt, k);
  }
  // 首が回りきると、つかまる
  turning(dt, on, up, down) { const { G, w } = this, S = G.S; this.tn = clamp(this.tn + (on ? dt / up : -dt / down), 0, 1); w.turn = this.tn * this.tn * (3 - 2 * this.tn); w.grinTo = .15 + this.tn * .9; if (this.tn > .02 && !this.crk) { this.crk = 1; S.creak(.35); S.rise(1.4, .35); } if (this.tn === 0) this.crk = 0; this.sus = Math.max(this.sus, this.tn); if (this.tn >= 1) G.caught(this.st === 'behind' && this.wet ? 'wet' : this.blank ? 'blank' : this.back ? 'back' : 'front'); }
  // 描かなかった顔は、姿が見えない。足あとの先を見つめると、気づかれる
  glance(dt) { const { G } = this; if (this.d > 7) return; this.gz += dt; if (!this.told && this.gz > .3) { this.told = 1; this.X_.first(this); } this.sus = clamp(this.gz / 2.1, 0, 1); if (this.gz >= 2.1) G.caught('blank'); this.body(dt); }
  body(dt) { const P = this.G.P, x = P.x - this.x, z = P.z - this.z, d = Math.hypot(x, z), r = .46; if (!this.same() || d > r) { this.tc = Math.max(0, (this.tc || 0) - dt); return; } this.tc = (this.tc || 0) + dt; if (d > .001) { P.x = this.x + x / d * r; P.z = this.z + z / d * r; this.G.W.push(P, .27, P.y); } if (this.tc > .55) { this.tc = 0; this.G.caught('touch'); } }
  behind(dt, k) {
    const { G, w } = this, P = G.P, T = this.trail, L = T[T.length - 1]; if (Math.hypot(P.x - L.x, P.z - L.z, P.y - L.y) > .15) T.push({ x: P.x, y: P.y, z: P.z }); let len = 0; for (let i = T.length - 1; i > 0; i--) len += Math.hypot(T[i].x - T[i - 1].x, T[i].z - T[i - 1].z); const st = P.z > .3 || P.z < -24.3; this.lag = lerp(this.lag, st ? 4.4 : 2.5, 1 - Math.exp(-dt * .4)); let v = 0;
    if (len > this.lag) { v = Math.min(3.9, 1.1 + (len - this.lag) * 1.6); let m = v * dt; while (m > 0 && T.length > 1) { const a = T[0], b = T[1], l = Math.hypot(b.x - a.x, b.z - a.z); if (l <= m) { T.shift(); m -= l; } else { const u = m / l; T[0] = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, y: a.y + (b.y - a.y) * u }; m = 0; } } const q = T[0], dx = q.x - this.x, dz = q.z - this.z; if (Math.hypot(dx, dz) > .001) this.ry += ang(Math.atan2(dx, dz) + (this.back ? PI : 0) - this.ry) * (1 - Math.exp(-dt * 6)); this.stp -= Math.hypot(dx, dz); this.x = q.x; this.z = q.z; this.y = G.W.ground(q.x, q.z, q.y + .1); if (this.stp < 0) { this.stp = .62; this.step(this.flat(), .95); if (this.flat() < 3) G.S.breath(this.lf, .12, this.X_.pan(this.x, this.z)); } }
    w.ext = v; if (v) w.play('walk', .2, 0); else w.play('idle', .3, .8); if (this.back === false) w.turn = 1;
    const see = this.see(.62, .7) && this.flat() < 6.5; if (this.back) this.turning(dt, see, 1.15 / k, 2); else { this.tn = clamp(this.tn + (see ? dt / (.95 / k) : -dt / 2), 0, 1); w.turn = 1; w.grinTo = .35 + this.tn; this.sus = Math.max(this.sus, this.tn); if (this.tn >= 1) G.caught(this.wet ? 'wet' : 'front'); }
  }
  // 見ていないと来る。見ている間は、少しも動かない
  angelStep(dt, k) {
    const { G, w } = this, P = G.P, hf = Math.atan(Math.tan(G.cam.fov * PI / 360) * G.cam.aspect) * .94, see = this.see(hf, G.cam.fov * PI / 360 * 1.3), d = this.flat(); w.turn = 1;
    if (see) { this.fz = 1; this.far = 0; if (d < 10) this.watch += dt; w.ext = 0; w.a.rate = 0; w.hold = 1; if (this.moved) { this.moved = 0; w.brokenTo = w.broken = clamp(.12 + this.watch / 60, 0, .5); if (d < 3.5) { G.S.hit(.25); P.shake = Math.max(P.shake, .12); } } this.sus = Math.max(this.sus, clamp(.5 - d * .06, 0, .5)); }
    else { w.hold = 0; const same = Math.abs(this.y - P.y) < 1.3, v = (same ? 2.45 : 3.1) * k * (G.tries > 2 ? .92 : 1), m = P.hid && d < 1.4 ? 0 : this.toward(P.hid ? { x: P.hid.x + .5, y: P.hid.y, z: P.hid.z } : P, dt, v, .5); if (m) { this.moved = 1; this.stp -= m; if (this.stp < 0) { this.stp = .55; this.step(d, 1); } this.ry += ang(Math.atan2(P.x - this.x, P.z - this.z) - this.ry) * (1 - Math.exp(-dt * 10)); w.ext = v; w.fwd = true; w.play('walk', .1, 0); } this.sus = Math.max(this.sus, clamp(1.15 - d / 5, 0, 1)); if (d < (P.hid ? 1.5 : .95) && Math.abs(this.y - P.y) < 1) G.caught('angel'); }
  }
  // 絵にする（毎コマ）
  pose(dt) { const w = this.w; if (!this.on) return; w.root.position.set(this.x, this.y, this.z); w.root.rotation.y = this.ry; w.root.visible = !(this.blank && this.st !== 'angel' && this.st !== 'show'); if (!w.hold) w.update(dt); else { w.root.updateMatrixWorld(true); } }
}
