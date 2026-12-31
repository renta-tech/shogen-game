// 夜に来るものの、共通の形。章ごとの物は、これを継いで作る（あごの男は brain.js）
const ang = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Foe {
  constructor(G) { this.G = G; Object.assign(this, { st: 'off', x: 0, y: 0, z: 0, ry: 0, sus: 0, sh: 0, stunCd: 0, face: {}, seeP: 0, hidden: false, mercy: 0, path: null, pi: 0, pt: 0 }); }
  get on() { return this.st !== 'off'; }
  F(k) { return this.face[k]; }
  set(x, y, z, ry = 0) { this.x = x; this.y = y; this.z = z; this.ry = ry; this.path = null; }
  show(st = 'on') { this.st = st; } hideAway() { this.st = 'off'; this.sus = 0; this.path = null; }
  dist() { const p = this.G.P; return Math.hypot(this.x - p.x, (this.y - p.y) * 1.6, this.z - p.z); }
  flat() { const p = this.G.P; return Math.hypot(this.x - p.x, this.z - p.z); }
  same() { return Math.abs(this.y - this.G.P.y) < 1.2; }
  // さえぎる物なしに、わたしから見えるか（h は床からの高さ）
  clear(h = 1.4) { const c = this.G.cam.position; return this.G.W.clear(c, { x: this.x, y: this.y + h, z: this.z }); }
  // 画面のまん中からのずれ [左右, 上下, 距離]
  off(h = 1.45) { const c = this.G.cam, p = c.position, x = this.x - p.x, z = this.z - p.z, y = this.y + h - p.y; return [Math.abs(ang(Math.atan2(-x, -z) - c.rotation.y)), Math.abs(Math.atan2(y, Math.hypot(x, z)) - c.rotation.x), Math.hypot(x, z)]; }
  // 道をたどって p へ、dt のあいだ速さ v で動く。すぐそばで見通せれば、まっすぐ。戻り値は動いた長さ
  toward(p, dt, v, stop = .3) {
    const { W, nav } = this.G; if (Math.hypot(p.x - this.x, p.z - this.z) < stop && Math.abs(p.y - this.y) < 1) return 0; let n = p; this.pt -= dt;
    const near = Math.abs(p.y - this.y) < .5 && Math.hypot(p.x - this.x, p.z - this.z) < 6 && W.clear({ x: this.x, y: this.y + .7, z: this.z }, { x: p.x, y: p.y + .7, z: p.z }, true, .12);
    if (!near) { if (!this.path || this.pt < 0) { this.pt = .7; const a = nav.near(this), b = nav.near(p); this.path = nav.path(a, b); this.pi = 0; if (this.path && this.path.length > 1) { const q = this.path[1], d0 = Math.hypot(q.x - this.path[0].x, q.z - this.path[0].z), d1 = Math.hypot(q.x - this.x, q.z - this.z); if (d1 < d0 + .15) this.pi = 1; } } if (!this.path) return 0; n = this.path[Math.min(this.pi, this.path.length - 1)]; if (Math.hypot(n.x - this.x, n.z - this.z) < .22) { this.pi = Math.min(this.pi + 1, this.path.length - 1); n = this.path[this.pi]; } } else this.path = null;
    const dx = n.x - this.x, dz = n.z - this.z, l = Math.hypot(dx, dz); if (l < 1e-4) return 0; const s = Math.min(l, v * dt); this.x += dx / l * s; this.z += dz / l * s; this.y = W.ground(this.x, this.z, this.y + .1); this.dx = dx / l; this.dz = dz / l; return s;
  }
  hear() {} update() {}
}
