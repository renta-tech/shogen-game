// わたし。歩く、走る、しゃがむ、息を止める
import { THREE } from './mats.js';
const V = THREE.Vector3, lerp = (a, b, k) => a + (b - a) * k, ex = (k, dt) => 1 - Math.exp(-k * dt);
export class Player {
  constructor(W, cam) { this.W = W; this.cam = cam; Object.assign(this, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, eye: 1.58, crouch: 0, stam: 1, tired: 0, breath: 1, hold: false, gasp: 0, bob: 0, amp: 0, run: false, spd: 0, hid: null, hk: 0, lock: false, shake: 0, roll: 0, fov: 68, zoom: 0, peek: 0, lx: 0, ly: 0, foot: 0, cine: null }); this.head = new V(); }
  put(x, z, yaw, f = null, y = null) { this.x = x; this.z = z; this.yaw = yaw; this.pitch = 0; this.y = y == null ? this.W.ground(x, z, f == null ? this.y : (f - 1) * 2.9 + .1) : y; this.vx = this.vz = 0; this.hid = null; this.hk = 0; }
  look(dx, dy, s) { const k = .0021 * s; this.yaw -= dx * k; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * k)); this.lx += dx; this.ly += dy; }
  move(dt, I, S) { // I: {x, z, run, crouch}
    const moving = Math.hypot(I.x, I.z) > .1, can = !this.lock && !this.hid && !this.cine; this.crouch = lerp(this.crouch, I.crouch && !this.hid ? 1 : 0, ex(9, dt)); this.run = can && I.run && moving && I.z > -.2 && this.crouch < .4 && this.tired <= 0 && !this.heavy;
    if (this.run) { this.stam -= dt / (this.fear ? 13 : 7); if (this.stam <= 0) { this.stam = 0; this.tired = 2.6; S && S.gasp(); } } else { this.stam = Math.min(1, this.stam + dt / (moving ? 7 : 4.5)); this.tired -= dt; }
    const sp = this.run ? 4.0 : lerp(this.tired > 0 ? 1.7 : 2.15, 1.05, this.crouch) * (this.heavy ? .82 : 1), l = Math.max(1, Math.hypot(I.x, I.z)), c = Math.cos(this.yaw), s = Math.sin(this.yaw), wx = can ? (I.x * c - I.z * s) / l * sp : 0, wz = can ? (-I.x * s - I.z * c) / l * sp : 0, k = ex(moving ? 11 : 14, dt); this.vx = lerp(this.vx, wx, k); this.vz = lerp(this.vz, wz, k);
    if (can) { const n = Math.ceil(Math.hypot(this.vx, this.vz) * dt / .12) || 1; for (let i = 0; i < n; i++) { this.x += this.vx * dt / n; this.z += this.vz * dt / n; this.W.push(this, .27, this.y); const g = this.W.ground(this.x, this.z, this.y); this.y = Math.abs(g - this.y) < .6 ? lerp(this.y, g, ex(18, dt / n * 1)) : g; } }
    this.spd = can ? Math.hypot(this.vx, this.vz) : 0; this.amp = lerp(this.amp, Math.min(1, this.spd / 2.1) * (this.run ? 1.5 : 1) * (1 - .4 * this.crouch), ex(7, dt)); const b0 = this.bob; this.bob += dt * (this.run ? 10.8 : 4.6 + this.spd * 1.55) * Math.min(1, this.spd); this.step = Math.floor(b0 / Math.PI) !== Math.floor(this.bob / Math.PI) && this.spd > .4;
    // 息
    const want = I.hold && !this.gasp && !this.cine; if (want && !this.hold && !this.lids) S && S.breathHold(); this.hold = want; if (this.hold) { this.breath -= dt / (this.hid ? 8.5 : 6.5); if (this.breath <= 0) { this.breath = 0; this.gasp = this.lids ? 1.1 : 2.2; this.hold = false; if (!this.lids) { S && S.gasp(); this.gasped = true; } } } else { this.breath = Math.min(1, this.breath + dt / 5); this.gasp = Math.max(0, this.gasp - dt); }
  }
  // 隠れる。h は level.js の hides
  enter(h) { this.hid = h; this.from = { x: this.x, z: this.z, yaw: this.yaw }; this.hidT = 0; this.peek = 0; this.yaw = h.yaw + Math.atan2(Math.sin(this.yaw - h.yaw), Math.cos(this.yaw - h.yaw)); this.hk = 0; }
  leave() { const h = this.hid; if (!h) return; this.hid = null; this.hk = 0; if (h.kind === 'ps') { this.x = h.x + .42; this.z = h.z; } else { this.x = this.from.x; this.z = this.from.z; } }
  camera(dt, t) {
    const c = this.cam; this.shake *= Math.exp(-dt * 4); const cm = this.calm ? .2 : 1, sh = this.shake * cm, f = this.fov * (1 - this.zoom * .32) + (this.run ? 5 * Math.min(1, this.spd / 4) : 0); this.cf = lerp(this.cf || f, f, ex(6, dt)); c.fov = this.cf; if (this.cine) { this.cine(c, dt); c.updateProjectionMatrix(); this.head.copy(c.position); return; }
    let ey = lerp(1.58, .92, this.crouch), x = this.x, z = this.z, y = this.y;
    if (this.hid) { const h = this.hid; this.hidT += dt; this.hk = lerp(this.hk, 1, ex(6, dt)); const k = this.hk; x = lerp(this.from.x, h.hx, k); z = lerp(this.from.z, h.hz, k); ey = lerp(1.58, h.eye, k); const lim = h.kind === 'ps' ? .85 : h.kind === 'oshi' ? .5 : .7, d = Math.atan2(Math.sin(this.yaw - h.yaw), Math.cos(this.yaw - h.yaw)), q = Math.max(-lim, Math.min(lim, d)); this.yaw = h.yaw + (this.hidT < .8 ? lerp(d, 0, ex(6, dt)) : lerp(d, q, ex(10, dt))); this.pitch = Math.max(-.4, Math.min(.35, this.pitch)); if (k > .9) { const r = Math.sin(q) * (h.kind === 'ps' ? .10 : .05); x += Math.cos(h.yaw) * -r; z += Math.sin(h.yaw) * r; } }
    const br = Math.sin(t * 1.5) * .004 * (this.hold ? .1 : 1), bx = Math.sin(this.bob) * .016 * this.amp * cm, by = -Math.abs(Math.cos(this.bob)) * .034 * this.amp * cm;
    c.position.set(x + Math.cos(this.yaw) * bx + (Math.random() - .5) * sh * .05, y + ey + by + br + (Math.random() - .5) * sh * .05, z - Math.sin(this.yaw) * bx); const side = this.spd > .3 ? (this.vx * Math.cos(this.yaw) - this.vz * Math.sin(this.yaw)) : 0; this.roll = lerp(this.roll, -side * .006, ex(6, dt)); c.rotation.set(this.pitch + br * .5 + (Math.random() - .5) * sh * .03, this.yaw + (Math.random() - .5) * sh * .03, this.roll * cm + Math.sin(this.bob) * .0025 * this.amp * cm); c.updateProjectionMatrix(); this.head.copy(c.position);
  }
}
