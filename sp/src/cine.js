// 過去の映像。動画ではなく、ゲームの3Dをそのまま動かす。カット＝{ d:秒, in(), up(t,u,dt), light(t,u) }
import * as THREE from '../lib/three.module.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), $ = i => document.getElementById(i), PI = Math.PI;
export const ez = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
export class Cine {
  constructor(E) { this.E = E; this.on = false; this.p = V(0, 1.5, 0); this.a = V(0, 1.5, -1); this.fov = 40; this.roll = 0; this.hand = 1; }
  // 終わるか、とばされると解決する
  play(list, { skip = true } = {}) {
    const { G, S } = this.E; Object.assign(this, { on: true, list, i: -1, t: 0, T: 0, fired: null, black: 0, card: null }); G.mode = 'cine'; $('hud').hidden = true; $('skip').hidden = !skip; G.fade = 0; G.fadeTo = 1; G.fk = 5; this.fit(list); this.total = list.reduce((s, c) => s + c.d, 0);
    S.room && S.room(true); return new Promise(r => { this.res = r; this.next(); });
  }
  next() { const c = this.list[this.i]; if (c && c.out) c.out(); this.i++; this.t = 0; this.fired = new Set(); this.roll = 0; this.hand = 1; const n = this.list[this.i]; if (!n) return this.stop(false); this.E.PN.film.cut(this.i); if (n.in) n.in(this); n.up && n.up(0, 0, 0); }
  // 証言（ナレーション）のあるカットは、声の長さに合わせてのばす。say: [[秒, 声の名前], …]
  fit(list) { const S = this.E.S; for (const c of list) if (c.say) { c.d0 = c.d0 || c.d; let end = 0; for (const q of c.say) { const b = S.buf[q[1]], n = b ? b.duration : .9 + S.text(q[1]).length * .13; q[2] = Math.max(q[0], end ? end + .25 : 0); end = q[2] + n; } if (!c.over) c.d = Math.max(c.d0, end + (c.tail == null ? .7 : c.tail)); } return list; }
  stop(skipped) { if (!this.on) return; const c = this.list[this.i]; if (skipped && c && c.out) c.out(); this.on = false; this.E.S.room && this.E.S.room(false); $('skip').hidden = true; this.E.cap(); if (this.end) this.end(); const r = this.res; this.res = null; r && r(skipped); }
  at(k, s, f) { if (this.t >= s && !this.fired.has(k)) { this.fired.add(k); f(); } } // カットの中で一度だけ
  step(dt) { if (!this.on) return; this.t += dt; this.T += dt; const c = this.list[this.i]; if (this.t >= c.d) { const o = this.t - c.d; this.next(); if (!this.on) return; this.t = o; } const q = this.list[this.i]; if (q.say) q.say.forEach((s, i) => this.at('say' + i, s[2], () => this.E.nar(s[1]))); this.E.PN.film.step(this.t); q.up && q.up(this.t, this.t / q.d, dt); }
  light(dt) { const q = this.list[this.i]; for (const s of this.E.tl) { s.intensity = 0; s.angle = 1.12; s.distance = 8; s.penumbra = .8; s.decay = .9; } this.E.flash.intensity = 0; this.E.rim.intensity = 0; q && q.light && q.light(this.t, this.t / q.d, dt); }
  cam(px, py, pz, ax, ay, az, fov = 40) { this.p.set(px, py, pz); this.a.set(ax, ay, az); this.fov = fov; }
  camera(aspect) { const { cam, G } = this.E, t = this.T, k = this.hand * .004, s = G.shake; cam.position.copy(this.p); cam.position.x += Math.sin(t * 1.1) * k + Math.sin(t * 2.7) * k * .4 + (Math.random() - .5) * .03 * s; cam.position.y += Math.sin(t * .9 + 1) * k + (Math.random() - .5) * .03 * s; cam.lookAt(this.a.x + Math.sin(t * .7) * k * 1.4, this.a.y + Math.sin(t * .83 + 2) * k * 1.2, this.a.z); if (this.roll) cam.rotateZ(this.roll); const hw = Math.tan(this.fov * PI / 360) * .60; cam.fov = 2 * Math.atan(hw / Math.min(aspect, 1)) * 180 / PI; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
}
export const spot = (s, col, i, x, y, z, tx, ty, tz, ang = .8, dist = 8, pen = .8) => { s.color.set(col); s.intensity = i; s.position.set(x, y, z); s.target.position.set(tx, ty, tz); s.angle = ang; s.distance = dist; s.penumbra = pen; };
