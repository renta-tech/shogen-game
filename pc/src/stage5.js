// 五章の舞台の道具：場面（カット）を順に動かす。{ d: 秒, in(), up(t, u, dt), light(), out(), say: [[秒, 声, 札, その他]], tail }
import { THREE } from './mats.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const ez = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
export class Stage {
  constructor(K) { this.K = K; this.on = false; this.p = V(); this.a = V(0, 0, -1); this.fov = 40; this.roll = 0; this.hand = 1; this.L = [null, null, null]; this.am = [0x7b909e, .5]; this.bg = null; this.rim = null; }
  len(id, a = 0) { const { S, TX } = this.K, b = S.buf[id]; return (b && b.duration ? S.len ? S.len(id) || b.duration : b.duration : 1.5 + TX[id][1].length * .12) + a; }
  cam(px, py, pz, ax, ay, az, fov = 40) { this.p.set(px, py, pz); this.a.set(ax, ay, az); this.fov = fov; }
  at(k, s, f) { if (this.t >= s && !this.fired.has(k)) { this.fired.add(k); f(); } }
  spot(i, c, int, x, y, z, tx, ty, tz, ang = 1, d = 6, pen = .85) { this.L[i] = [c, int, x, y, z, tx, ty, tz, ang, d, pen]; }
  amb(c, k) { this.am = [c, k]; }
  // カットを映す。up が動いている間、場面は時間で進む。終わるまで待つ
  async play(list) {  const f = this.K.G.flow; for (const c of list) { if (f !== this.K.G.flow) return; await this.cut(c); } }
  cut(c) {
    const { G, P, wait } = this.K, old = this.c; if (old && old.out) old.out(); this.c = c; this.t = 0; this.T = this.T || 0; this.fired = new Set(); this.roll = 0; this.hand = 1; this.on = true; let d = c.d || 0; if (c.say) { let end = 0; for (const q of c.say) { q.t = Math.max(q[0], end ? end + .25 : 0); end = q.t + this.len(q[1]); } d = Math.max(d, end + (c.tail == null ? .7 : c.tail)); } this.d = c.D = d; if (c.in) c.in(); c.up && c.up(0, 0, .001);
    P.cine = m => { const t = this.T, k = this.hand * .004, s = P.shake; m.position.copy(this.p); m.position.x += Math.sin(t * 1.1) * k + Math.sin(t * 2.7) * k * .4 + (Math.random() - .5) * .03 * s; m.position.y += Math.sin(t * .9 + 1) * k + (Math.random() - .5) * .03 * s; m.up.set(0, 1, 0); m.lookAt(this.a.x + Math.sin(t * .7) * k * 1.4, this.a.y + Math.sin(t * .83 + 2) * k * 1.2, this.a.z); if (this.roll) m.rotateZ(this.roll); m.fov = this.fov; }; return wait(d);
  }
  step(dt) { if (!this.on || !this.c) return; this.t += dt; this.T += dt; const c = this.c; if (c.say) c.say.forEach((q, i) => this.at('s' + i, q.t, () => this.tell(q[1], q[2] || 'now', 0, q[3] || {}))); if (c.up) c.up(this.t, Math.min(1, this.t / this.d), dt); }
  light() { const { E } = this.K; this.L = [null, null, null]; this.rim = null; if (this.c && this.c.light) this.c.light(this.t); E.pool.forEach((o, i) => { const q = this.L[i], l = o.l; if (!q) { l.intensity = 0; return; } l.color.setHex(q[0]); l.intensity = q[1]; l.position.set(q[2], q[3], q[4]); l.target.position.set(q[5], q[6], q[7]); l.angle = q[8]; l.distance = q[9]; l.decay = .9; l.penumbra = q[10]; l.shadow.camera.far = q[9]; l.shadow.needsUpdate = true; }); E.fill.intensity = E.near.intensity = E.warm.intensity = E.red.intensity = E.flash.intensity = 0; const r = this.rim; if (r) { E.rim.color.setHex(r[0]); E.rim.intensity = r[1]; E.rim.position.set(r[2], r[3], r[4]); } else E.rim.intensity = 0; E.amb.color.setHex(this.am[0]); E.amb.intensity = this.am[1]; }
  end() { if (this.c && this.c.out) this.c.out(); this.c = null; this.on = false; this.K.P.cine = null; }
}
