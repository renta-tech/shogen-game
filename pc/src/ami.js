// 廊下をふさぐもの：四人の腕の網。止まっている間に、すき間をくぐる。さわると、やさしく、その階の入口まで押し戻される（4章）
// st: net=網 / push=押し戻し中 / still=動かさない（場面用）　chase=1 の間は、四人がうしろから歩いてくる
import { THREE } from './mats.js';
import { Foe } from './foe.js';
import { Y, floorOf, HW, PI } from './level.js';
import { Arms, handQ } from './ch4arms.js';
import { chainSnd, cupSnd, tingSnd, clothSnd } from './ch4props.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ss = THREE.MathUtils.smoothstep, eo = k => 1 - (1 - k) * (1 - k), rnd = () => Math.random();
export const PX = -.84, PY = 1.13; const HALF = 1.15, ZH = .30, BODY = .20;
// 押し戻された数ごとの、腕の数・すき間・止まる秒
export const LV = [{ arms: 9, gap: 1.15, wait: 2.6 }, { arms: 11, gap: 1.0, wait: 2.4 }, { arms: 12, gap: .92, wait: 2.3 }, { arms: 14, gap: .84, wait: 2.2 }, { arms: 15, gap: .78, wait: 2.1 }, { arms: 16, gap: .72, wait: 2.0 }];
const width = g => 1.10 * g, h1 = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const PUSH = ['4p1', '4p2', '4p3', '4p4', '4p5', '4p6'];
const _f = V(), _n = V(), _p = V();
export class Ami extends Foe {
  constructor(G, arms, four, X) {
    super(G); this.A = arms; this.four = four; this.X = X; this.rows = []; this.near = []; this.cl = []; this.fl = 0; this.cy = { st: 'stay', t: 0 }; this.pn = 0; this.base = 0; this.lv = LV[0]; this.grab = 0; this.pull = 0; this.wall = null; this.plan = {}; this.swp = [];
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'), d = g.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const u = (x / 128 - .5) * 2, v = y / 256, sp = .55 + .4 * v, e = Math.max(0, 1 - Math.pow(Math.abs(u) / sp, 2.4)), a = e * e * Math.min(1, v * 7) * Math.pow(1 - v, 1.3) * 1.15, i = (y * 128 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * Math.min(1, a); } g.putImageData(d, 0, 0); const t = this.gT = new THREE.CanvasTexture(c);
    this.gl = Array.from({ length: 6 }, () => { const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0, polygonOffset: true, polygonOffsetFactor: -2 }), b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.55), m); b.rotation.x = -PI / 2; b.renderOrder = 1; b.visible = false; G.E.scene.add(b); return { b, k: 0 }; });
  }
  get mv() { return this.F('cup') === 'draw' ? .9 : 1.3; }
  get cup() { return this.F('cup') === 'draw'; } get chain() { return this.F('chain') === 'draw'; }
  begin(plan, o = {}) { this.st = 'net'; this.plan = plan; this.fl = 0; this.pn = o.pn || 0; this.base = o.base || 0; this.wall = null; this.grab = this.pull = 0; this.idle = 0; this.best = null; this.cl = []; this.A.drop(a => a.cl); this.lim = {}; this.near.forEach(a => { a.on = false; }); this.hush = false; }
  hideAway() { super.hideAway(); if (!this.A) return; this.A.list.forEach(a => { if (!a.keep) a.on = false; }); this.gl.forEach(g => { g.b.visible = false; g.k = 0; }); this.wall = null; this.four.show(false); this.A.flush(); }
  hall() { const P = this.G.P; return P.x > -HW - .05 && P.z < .15 && P.z > -24.15 && !P.hid; }
  // ---------- 階の網を出す ----------
  use(f) {
    this.fl = f; const c = this.plan[f]; this.A.drop(a => a.row); this.A.drop(a => a.sw); this.rows = []; this.swp = []; this.best = null; if (!c) { this.gl.forEach(g => { g.b.visible = false; }); return; }
    this.dir = c.dir; this.zig = rnd() < .5 ? 1 : -1; this.rows = c.rows.map(([z, k], i) => ({ i, z, k: k || 's', s: 1, n: 1, busy: 0, press: 0, arms: [], sd: i + 1 + f * 5, open: 0, off: this.lim[f] ? 1 : 0 })); this.level(true); (c.sweep || []).forEach((z, i) => { const a = this.A.arm(i % 4, i % 2 === 0, { sw: 1, curl: .10, ph: i * 2.1 + rnd() * 3 }); this.swp.push({ z, a, x: 0, i }); }); this.cy = { st: 'stay', t: .4 };
  }
  pick(r, first) { if (r.k === 'l') return 0; const S = r.k === 'm' ? [-1, 1, 0] : [-1, 1]; if (!this.chain) return r.k === 'm' ? (r.i % 2 ? 0 : this.zig) : this.zig * (r.i % 2 ? -1 : 1); return first ? S[Math.floor(rnd() * S.length)] : rnd() < .62 ? S.filter(q => q !== r.s)[Math.floor(rnd() * (S.length - 1))] : r.s; }
  level(first) {
    this.lv = LV[clamp(this.pn + this.base, 0, 5)]; const { A } = this;
    for (const r of this.rows) { while (r.arms.length < this.lv.arms) { const k = r.arms.length; r.arms.push(A.arm((k + r.i) % 4, h1(r.i * 9 + k * 5) < .5, { row: 1, ph: h1(k + r.i * 31) * 6.3, hs: .98 + .14 * h1(k * 3 + r.i), w: .92 + .2 * h1(k * 7 + r.i) })); } while (r.arms.length > this.lv.arms) { const d = r.arms.pop(); A.drop(a => a === d); } if (first) r.s = r.n = this.pick(r, 1); r.from = this.shape(r, r.s); r.to = r.mid = null; r.busy = 0; r.press = 0; }
  }
  // 一組の腕の形。side=すき間のある側（0 は、下）。w=すき間の幅、h=高さ
  slot(k, side, w, h, sd) {
    if (side === 0) return this.low(k, h, sd);
    const c = -side, U = 2.3 - w, X = u => c * (HALF - clamp(u, .10, 2.2)), j = (a, n) => (h1(sd * 7.3 + k * 3.1 + n) - .5) * 2 * a, T = [c * 1.035, 2.19], B = [c * 1.045, .15], OT = [side * 1.035, 2.19];
    const palm = (r, u, y, tx = .2, pole = [side * .3, -.5, .6], b = .20) => ({ r, p: [X(u + j(.05, 1)), y + j(.05, 2), .04 + j(.08, 3)], f: [side * (tx + j(.25, 4)), 1, 0], n: [j(.15, 5), .05, 1], curl: .12 + .1 * h1(sd + k), pole, b });
    const hang = (r, u, y) => ({ r, p: [X(U + w * u + j(.03, 1)), y + .19 + j(.03, 2), .05 + j(.07, 3)], f: [j(.3, 4), -1, .12], n: [j(.2, 5), .1, 1], curl: .30, pole: [side * .2, .6, .5], b: .12 });
    const bar = (u, zz) => ({ r: T, p: [X(u), .045, zz], f: [side * .35 + j(.3, 4), 0, 1], n: [0, -1, 0], curl: .02, pole: [side * .55, .1, .55], b: .26, fl: 1 });
    switch (k) {
      case 0: return bar(U - .07, .02); case 1: return hang(T, .50, h + .06); case 2: return palm(B, U - .34, .56, .2, [side * .5, .4, .5], .16); case 3: return palm(T, U - .17, 1.16, .35); case 4: return palm(T, U * .52, 1.52, .3); case 5: return bar(U * .45, -.10);
      case 6: return palm(T, U * .52, .98, .1); case 7: return hang(OT, .78, h + .10); case 8: return palm(B, U - .13, .42, .5, [side * .5, .5, .4], .14); case 9: return bar(U * .74, .13); case 10: return palm(T, U * .34, 1.42, .1); case 11: return hang(T, .36, h + .02); case 12: return palm(T, U * .80, 1.50, .4); case 13: return hang(OT, .24, h + .10); case 14: return palm(B, U * .24, .64, -.1, [side * .5, .5, .4], .14); default: return palm(B, U * .62, .24, .3, [side * .5, .6, .4], .12);
    }
  }
  // 下だけがあいた形：腕が横にわたり、手がのれんのように下がる
  low(k, h, sd) {
    const j = (a, n) => (h1(sd * 5.3 + k * 2.7 + n) - .5) * 2 * a, e = k % 2 ? 1 : -1, R0 = [e * 1.035, 2.19], cross = (x, y, z) => ({ r: R0, p: [-e * x, y, z], f: [-e, j(.2, 1), .1], n: [0, -1, .25 + j(.2, 2)], curl: .16, pole: [0, -.7, .5], b: .30 }), hang = (x, y) => ({ r: R0, p: [x + j(.05, 1), y + .19 + j(.03, 2), .04 + j(.08, 3)], f: [j(.25, 4), -1, .10], n: [j(.2, 5), .1, 1], curl: .28, pole: [e * .2, .5, .5], b: .12 });
    if (k < 2) return cross(.72, h + .16 + k * .10, k ? .05 : -.05); return hang([-.55, .5, -.05, .85, -.88, .22, -.35, .65, .02, -.7, .38, -.2, .95, -.98][k - 2], h + (k % 3) * .10);
  }
  shape(r, side) { const w = width(this.lv.gap), h = side === 0 ? 1.18 : 1.84; return r.arms.map((a, k) => this.slot(k, side, w, h, r.i * 17 + r.sd)); }
  shut(r) { return r.arms.map((a, k) => r.s === 0 ? { ...this.low(k, .16, r.sd + 3) } : this.slot(k, r.s, .42, 1.2, r.i * 17 + r.sd + 3)); }
  wide(r, side) { return r.arms.map((a, k) => { const q = this.slot(k, side, 1.95, 1.95, r.i * 17 + r.sd + 7); return q; }); }
  // ---------- 音で、腕をつる ----------
  hear(x, y, z, rad, kind) { if (kind !== 'loud' || !this.on || floorOf(y) !== this.fl || !this.rows.length) return; const r = this.rows.filter(r => !r.off).sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z))[0]; if (!r || Math.abs(r.z - z) > 5) return; this.lure(r, x > -.1 ? -1 : 1, 5.5, z); }
  lure(r, side, sec, z) { r.from = r.busy ? r.to : r.from; r.s = r.n = side; r.to = this.wide(r, side); r.mid = null; r.busy = 2; r.lt = 0; r.open = sec; clothSnd(this.G.S, .7, this.X.pan(0, r.z)); if (!this.told) { this.told = 1; this.X.mutter('……腕が、音のほうへ、のびた。', 3); } }
  smoke(c) { const R = this.rows.filter(r => Math.abs(r.z - c.p.z) < c.r + 1.2); for (const r of R) this.lure(r, r.s || 1, 9); if (R.length) this.X.mutter('……手が、ちぢこまった。', 2.6); }
  // その階の網が、力をなくす
  limp(f) { this.lim[f] = 1; if (this.fl === f) for (const r of this.rows) r.off = Math.max(r.off, .001); }
  // ---------- 1コマ ----------
  bound() { // 閉じた所は、通れない
    const P = this.G.P; if (this.st !== 'net' || !this.rows.length || P.lock || !this.hall()) { this.lastZ = P.z; return; } const w = width(this.lv.gap); if (this.lastZ == null || Math.abs(this.lastZ - P.z) > 1.2) this.lastZ = P.z;
    for (const r of this.rows) { if (r.off || r.open > 0 && r.busy !== 2) continue; const d = P.z - r.z; if (Math.abs(d) >= ZH || r.busy) continue; if (this.free(r, P, w)) continue; const from = this.lastZ - r.z; if (Math.abs(from) >= ZH - .005) { P.z = r.z + Math.sign(from) * ZH; P.vz = 0; r.hit = 1; } else if (r.s) P.x = clamp(r.s * (HALF - w + BODY), -.88, .88); else r.hit = 2; }
    this.lastZ = P.z;
  }
  free(r, P, w) { if (r.open > 0) return true; return r.s === 0 ? P.crouch > .55 : r.s * P.x - BODY >= HALF - w; }
  update(dt) {
    const { G } = this, { P, S } = G, f = floorOf(P.y), hall = P.x > -HW - .3 && P.z < .6 && P.z > -24.6; if (this.st === 'push' || this.st === 'still') return; if (hall && f !== this.fl) this.use(f); if (!this.rows.length && !this.wall) return;
    this.bound(); this.cycle(dt); if (this.st === 'net') this.touch(dt); if (this.wall && this.st === 'net') this.walk(dt);
  }
  // 止まる → 湯のみの音 → 動く
  cycle(dt) {
    const { G } = this, { S, P } = G, y = this.cy, X = this.X; for (const r of this.rows) { if (r.open > 0) { r.lt += dt; if (r.busy === 2 && r.lt > .5) { r.from = r.to; r.to = null; r.busy = 0; } r.open -= dt; if (r.open <= 0) { r.open = 0; r.s = r.n = r.k === 'l' ? 0 : r.s; r.from = this.shape(r, r.s); } } if (r.off && r.off < 1) r.off = Math.min(1, r.off + dt * .7); }
    y.t += dt; const a = this.ahead() || this.rows[0], hall = this.hall(); if (!a) return; const wait = this.lv.wait + (this.mercy || 0) * 1.2;
    if (y.st === 'stay' && y.t > wait) { y.st = 'warn'; y.t = 0; for (const r of this.rows) r.n = this.chain ? this.pick(r) : r.s; if (hall) { if (this.cup) cupSnd(S, .85, X.pan(a.s * .5, a.z)); if (this.chain) X.wait(this.cup ? .32 : .05).then(() => { if (this.st === 'net' && y.st !== 'stay') { chainSnd(S, .8, a.n === 0 ? 0 : clamp(X.pan(a.n * 1.6, a.z) * 1.5, -1, 1)); if (a.n === 0) S.shot('man2', .3, { wet: .2 }); } }); } if (!this.cup && !this.chain) y.t = .55; }
    if (y.st === 'warn' && y.t > .8) { y.st = 'move'; y.t = 0; if (hall) clothSnd(S, .5, 0); for (const r of this.rows) { if (r.open > 0 || r.off) continue; r.to = this.shape(r, r.n); r.mid = r.n === r.s ? this.shut(r) : null; r.busy = 1; } }
    if (y.st === 'move') { if (y.t > this.mv * .55 && !y.pt) { y.pt = 1; const d = Math.abs(a.z - P.z); if (hall) { S.bare(d, X.pan(.4 * a.n, a.z), .8); S.bare(d + .6, X.pan(-.5, a.z), .6); } } if (y.t > this.mv) { y.st = 'stay'; y.t = 0; y.pt = 0; for (const r of this.rows) { if (r.busy !== 1) continue; r.s = r.n; r.from = r.to; r.to = r.mid = null; r.busy = 0; } } }
  }
  ahead() { const P = this.G.P, d = this.chasing ? -this.dir : this.dir; return this.rows.filter(r => !r.off && (r.z - P.z) * d > -.2).sort((a, b) => Math.abs(a.z - P.z) - Math.abs(b.z - P.z))[0] || null; }
  touch(dt) {
    const { G } = this, { P, S } = G, y = this.cy, e = y.t / this.mv; let near = 0; if (!this.hall()) { this.sus = lerp(this.sus, 0, .1); return; }
    for (const r of this.rows) { if (r.off || r.open > 0) { r.hit = 0; r.press = 0; continue; } const d = Math.abs(P.z - r.z); if (r.busy === 1) { if (d < ZH + .02 && e > .22 && e < .90) return this.shove('row'); r.press = 0; r.hit = 0; continue; } if (r.hit && P.spd + Math.hypot(P.vx, P.vz) > .15 || r.hit === 2) { r.press += dt * (r.hit === 2 ? 2 : 1); if (!r.told) { r.told = 1; S.shot('man' + (1 + Math.floor(rnd() * 4)), .5, { wet: .2 }); clothSnd(S, .25, 0); } if (r.press > .85) return this.shove('press'); } else { r.press = Math.max(0, r.press - dt * 1.5); if (!r.press) r.told = 0; } near = Math.max(near, r.press / .85); r.hit = 0; }
    for (const s of this.swp) if (P.crouch < .55 && Math.abs(P.z - s.z) < .34 && Math.abs(P.x - s.x) < .36) return this.shove('sweep');
    let inn = 0; for (const r of this.rows) if (!r.off && !r.open && Math.abs(P.z - r.z) < ZH + .15) inn = 1; const w = inn && y.st !== 'move' ? ss(y.st === 'warn' ? .8 - y.t : 1.2, 1.0, .1) * .8 : 0; this.sus += (Math.max(near * .9, w, this.grab) - this.sus) * (1 - Math.exp(-dt * 7));
    // ずっと進めていない時だけ、あの子の声
    const pr = P.z * this.dir; if (this.best == null || pr > this.best + .5) { this.best = pr; this.idle = 0; } else this.idle += dt; if (this.idle > 17 && !this.wall && !S.talking) { this.idle = 3; const r = this.ahead(); if (r) this.X.whisper('k1', this.X.pan(r.s, r.z)); }
  }
  // ---------- やさしく、入口まで ----------
  async shove(why) {
    if (this.st !== 'net') return; const { G, X } = this, { P, S } = G, chase = !!this.wall; if (!chase) { this.pn++; if (this.pn > 5) return G.caught(this.why || 'full'); } const f = G.flow; this.st = 'push'; P.lock = true; this.grab = this.pull = 0; if (this.onDrop) this.onDrop(); const z0 = P.z, x0 = P.x, t0 = G.t; this.nearSet(chase ? 6 : 7 + this.pn); this.na = 0; clothSnd(S, .9, 0); S.hit(.35); P.shake = .25; this.sus = .4; this.vig = 1;
    await X.until(() => { this.na = eo(Math.min(1, (G.t - t0) / .5)); return this.na >= 1; }); if (f !== G.flow) return; for (let i = 0; i < 3; i++) S.shot('man' + (1 + i), .42, { at: i * .07, wet: .15, pan: i * .5 - .5 }); const id = chase ? '4p2' : PUSH[this.pn - 1], vt = this.voice(id), IN = chase ? clamp(z0 - this.dir * -1.7, -24, .2) : this.plan[this.fl].in, t1 = G.t, T = chase ? .9 : clamp(Math.abs(IN - z0) / 3.0, 1.3, 3.4), yw = this.dir < 0 ? 0 : PI, y0 = P.yaw;
    await X.until(() => { const k = Math.min(1, (G.t - t1) / T), q = ss(k, 0, 1); P.z = lerp(z0, IN, q); P.x = lerp(x0, chase ? x0 : .1, q); this.pat = k; if (!chase) { P.yaw += Math.atan2(Math.sin(yw - P.yaw), Math.cos(yw - P.yaw)) * .10; P.pitch *= .94; } P.y = G.W.ground(P.x, P.z, P.y); return k >= 1; }); if (f !== G.flow) return;
    await X.wait(chase ? .1 : Math.max(.2, vt - T)); if (f !== G.flow) return; const t2 = G.t; await X.until(() => { this.na = 1 - ss(G.t - t2, 0, .6); return this.na <= 0; }); if (f !== G.flow) return; this.near.forEach(a => { a.on = false; }); if (!chase) { X.flicker(.5); clothSnd(S, .8, 0); chainSnd(S, .4, .3); S.bare(1.5, -.4, .8); this.level(); this.best = null; } this.vig = 0; P.lock = false; this.lastZ = P.z; this.st = 'net'; this.cy = { st: 'stay', t: 0 }; if (this.after) this.after(this.pn);
  }
  voice(id, pn = 0, vol = 1.05) { const { G } = this, [w, t] = G.K.TX[id], n = G.S.line(w, t, { id, pan: clamp(pn, -.9, .9), vol }) || .9 + t.length * .13; G.whi = { t, pan: pn, t0: G.t, end: G.t + n + .5, man: 1 }; return n; }
  // ---------- 四人が、うしろから歩いてくる ----------
  stalk(f, z, dir, v = 1) { this.wall = { f, z, dir, v, st: 0 }; this.chasing = 1; this.dir0 = dir; }
  walk(dt) {
    const { G, wall: w } = this, { P, S } = G, f = floorOf(P.y); if (f !== w.f) { w.away = (w.away || 0) + dt; const c = this.route && this.route[f]; if (c && w.away > c.after && P.z * c.dir > c.from * c.dir + c.lead) { this.wall = { f, z: c.from, dir: c.dir, v: w.v * 1.08, st: 0 }; S.crash(.4, 0); } this.four.show(false); return; } w.away = 0;
    const d = Math.abs(P.z - w.z), v = w.v * (1 - (this.mercy || 0) * .5) * (d > 9 ? 1.7 : d > 6 ? 1.25 : 1); w.z += w.dir * v * dt; w.st += dt * v; const y = Y(f); this.four.show(true); this.four.put(0, y, w.z, w.dir > 0 ? 0 : PI); this.four.y && (this.four.y.goTo = 0); if (Math.floor(w.st / .62) !== Math.floor((w.st - dt * v) / .62)) { S.bare(d, this.X.pan(0, w.z), 1.3); S.bare(d + .4, this.X.pan(.5, w.z), 1); if (d < 7) P.shake = Math.max(P.shake, .10 * (1 - d / 7)); }
    this.x = 0; this.y = y; this.z = w.z; this.sus = Math.max(this.sus, ss(6.5 - d, 0, 5) * .9); if (d < 1.15 && this.hall()) G.caught('wall');
  }
  // ---------- 目の前の手 ----------
  nearSet(N) { while (this.near.length < N) { const i = this.near.length; this.near.push(this.A.arm(i % 4, i % 2 === 0, { near: 1, on: false, curl: .06 })); } this.near.forEach((a, i) => { a.on = i < N; const k = i + this.pn * 3; a.an = PI * (.5 + 2 * (i + .5) / N) + (h1(k) - .5) * .4; a.ra = .70 + .30 * h1(k + 9); a.di = .42 + .16 * h1(k + 4); a.tl = (h1(k + 2) - .5) * .7; a.ph = h1(k + 6) * 6; }); }
  nearPose(a, k, t) { // 画面のふちから、手のひらをこちらへ
    const cam = this.G.cam, m = cam.matrixWorld, asp = cam.aspect, d = lerp(1.5, a.di, k), hh = .62 * d, hw = hh * Math.min(asp, 1.7), sx = Math.cos(a.an), sy = Math.sin(a.an), q = a.ra * lerp(1.8, 1, k), up = sy > .25 ? -1 : 1, T = (x, y, z) => V(x, y, z).applyMatrix4(m), D = (x, y, z) => V(x, y, z).transformDirection(m), pt = Math.max(0, Math.sin((this.pat || 0) * 26 + a.ph)) * .018 * k, x = sx * hw * q, y = sy * hh * q; a.p[3].copy(T(x, y - up * .095, -d - pt)); a.p[0].copy(T(x + sx * 1.0, y - up * 1.25, -d - .75)); Arms.bend(a, D(sx, 0, .25), .10 + .06 * Math.sin(a.ph), .05); handQ(D(a.tl * .7 - sx * .45, up, -.10), D(-sx * .15, .05, 1), a.q); a.curl = .06 + .06 * Math.sin(t * 2.2 + a.ph) + (1 - k) * .25;
  }
  // 画面が、手でうまる
  bury() { this.st = 'still'; this.nearSet(34); this.near.forEach((a, i) => { a.ra = 1.05 * Math.sqrt(1 - i / 34) + .04; a.an = i * 2.4; a.di = .52 - .006 * i + (i % 3) * .02; a.at = .8 * Math.pow(i / 34, 1.35); a.k = 0; }); this.fill = 1; }
  // ---------- 受話器をにぎった手 ----------
  cluster(f, z, who, o = {}) { const { A } = this, c = { f, z, who, open: 0, done: false, lift: 0, away: 0, held: this.F('phone') !== 'blank', ...o }, mk = (w, r, q) => A.arm(w, r, { cl: 1, on: false, ...q }); c.low = mk(3, true, { curl: .95 }); c.top = o.solo ? null : mk({ 妻: 1, 夫: 2, 会長: 0 }[who], false, { curl: .9 }); c.b1 = mk(1, false, { curl: .35 }); c.b2 = mk(0, true, { curl: .35 }); if (!c.held) { c.c1 = mk(0, false, { curl: .85 }); c.c2 = mk(1, true, { curl: .9 }); } this.cl.push(c); return c; }
  poseCl(c, t, dt) {
    const y = Y(c.f), P = this.G.P, on = this.on && floorOf(P.y) === c.f && !c.gone, tr = c.calm ? 0 : Math.sin(t * 31) * .0022 + Math.sin(t * 23) * .0016, lf = c.lift, o = c.open, bx = PX, by = y + PY + lf * .16 + tr, bz = c.z + lf * .02, F1 = V(1, .15, 0), up = V(0, 1, 0); for (const k of ['low', 'top', 'b1', 'b2', 'c1', 'c2']) if (c[k]) c[k].on = on; if (!on) return false;
    { const a = c.low; a.p[3].set(bx - .102, by - .046, bz); a.p[0].set(-1.30, y + PY - .50, c.z - .05); Arms.bend(a, V(.5, -.5, -.1), .04, .02); handQ(F1, up, a.q); a.curl = .98 + tr * 8; }
    if (c.top) { const a = c.top, h = ss(o, 0, 1), w = c.away; a.p[3].set(bx - .098 - w * .30, y + PY + .066 + h * .05 + w * .75, c.z + .012 + h * .02 - w * .1); a.p[0].set(-1.04, y + 2.16, c.z - .20); Arms.bend(a, V(.45, 0, .7), .16, .06); handQ(V(1, -.10 + h * .5, 0), V(.25 * h, -1, 0), a.q); a.curl = lerp(.97, .02, h) + tr * 5; if (w > .98) a.on = false; }
    { const a = c.b1; a.p[3].set(bx - .10, y + PY - .235, c.z + .085); a.p[0].set(-1.05, y + .16, c.z + .28); Arms.bend(a, V(0, .3, .5), .08, .02); handQ(V(1, .1, 0), up, a.q); a.curl = .18; } { const a = c.b2; a.p[3].set(bx - .10, y + PY - .235, c.z - .085); a.p[0].set(-1.05, y + .16, c.z - .56); Arms.bend(a, V(0, .3, -.5), .08, .02); handQ(V(1, .1, 0), up, a.q); a.curl = .18; }
    if (c.c1) { const h = Math.max(o, c.away); { const a = c.c1; a.p[3].set(bx - .085 - h * .2, y + PY - .09 - h * .06, c.z + .06 + h * .1); a.p[0].set(-1.05, y + .2, c.z + .3); Arms.bend(a, V(0, .4, .5), .14, .04); handQ(V(1, 0, -.2), V(0, -.35, -.95), a.q); a.curl = lerp(.55, .1, h); } { const a = c.c2; a.p[3].set(bx - .085 - h * .2, y + PY - .075 - h * .06, c.z - .065 - h * .1); a.p[0].set(-1.04, y + 2.16, c.z - .5); Arms.bend(a, V(.3, 0, -.6), .16, .04); handQ(V(1, -.1, .2), V(0, -.35, .95), a.q); a.curl = lerp(.55, .1, h); } }
    return [bx, by, bz];
  }
  // ---------- 腕をならべる ----------
  pose(dt) {
    const { G, A } = this, { P, cam } = G, t = G.t, y0 = Y(this.fl || 1), y = this.cy, e0 = y.st === 'move' ? clamp(y.t / this.mv, 0, 1) : 0, vis = this.on && !this.hush && this.fl; A.eye = cam.position;
    if (this.on) for (const r of this.rows) r.arms.forEach((a, k) => {
      a.on = !!vis && r.off < 1; if (!a.on) return; const s = r.from[k]; let p = s.p, f = s.f, n = s.n, c = s.curl, rt = s.r, pole = s.pole, b = s.b, lift = 0; const st = (a.ph % 1) * .18, e1 = r.busy === 2 ? clamp(r.lt / .5, 0, 1) : r.busy ? e0 : 0, u = r.to ? clamp((e1 - st) / (1 - .18), 0, 1) : 0;
      if (u > 0) { let A1 = s, B1 = r.to[k], w = u; if (r.mid) { if (u < .5) { B1 = r.mid[k]; w = u * 2; } else { A1 = r.mid[k]; w = u * 2 - 1; } } w = w * w * (3 - 2 * w); const mx = (x, q) => x.map((v, i) => v + (q[i] - v) * w); p = mx(A1.p, B1.p); f = mx(A1.f, B1.f); n = mx(A1.n, B1.n); rt = mx(A1.r, B1.r); pole = mx(A1.pole, B1.pole); c = lerp(A1.curl, B1.curl, w); b = lerp(A1.b, B1.b, w); lift = Math.sin(u * PI); }
      const sg = this.dir < 0 ? 1 : -1, wv = Math.sin(t * .9 + a.ph), w2 = Math.sin(t * 1.7 + a.ph * 2.3), fl = s.fl ? .15 : 1, dr = r.off ? ss(r.off, 0, 1) : 0; a.p[0].set(rt[0], y0 + rt[1], r.z - sg * (.30 + .18 * h1(k + r.i))); a.p[3].set(p[0] + wv * .012 * fl, y0 + p[1] + w2 * .012 * fl + lift * (s.fl ? .35 : .05), r.z + sg * (p[2] + lift * .16)); const press = r.press ? Math.min(1, r.press / .85) : 0;
      if (dr) { a.p[3].x = lerp(a.p[3].x, rt[0] * 1.35, dr); a.p[3].y = lerp(a.p[3].y, y0 + rt[1] - .1, dr); } if (press) { a.p[3].x = lerp(a.p[3].x, cam.position.x + (a.p[3].x - cam.position.x) * .8, press * .5); a.p[3].z += sg * press * .06; }
      _f.set(f[0], f[1], f[2] * sg); _n.set(n[0], n[1], n[2] * sg);
      if (this.grab > .02 && Math.abs(r.z - P.z) < 3.2) { const kk = ss(this.grab, .05 + .3 * h1(k * 2 + r.i), 1), o = V(cam.position.x + .30 * Math.cos(a.ph * 2), cam.position.y - .16 + .22 * Math.sin(a.ph * 3), cam.position.z + Math.sign(r.z - P.z) * (.36 + .1 * h1(k))); a.p[3].lerp(o, kk * .92); _n.lerp(V(0, 0, Math.sign(P.z - r.z)), kk); _f.lerp(V(0, 1, 0), kk); }
      _p.set(pole[0], pole[1], pole[2] * sg).normalize(); Arms.bend(a, _p, b * (1 + .08 * wv), -.06 - .04 * w2); handQ(_f, _n, a.q); a.curl = clamp(c + .07 * w2 + lift * .35 - press * .1, 0, 1);
    });
    // さがす手：頭の高さを、右へ左へ、なでる
    for (const s of this.swp) { const a = s.a, q = t * 1.75 + a.ph; s.x = Math.sin(q) * .82; a.on = !!vis && !this.lim[this.fl]; const vx = Math.cos(q), y1 = y0 + 1.40 + .03 * Math.sin(t * 2.3); a.p[3].set(s.x, y1, s.z); a.p[0].set(s.x * .25, y0 + 2.36, s.z - .1); Arms.bend(a, V(-Math.sign(vx) * .7, .2, .4), .16, .05); handQ(V(vx * .55, -1, .10), V(0, .1, this.dir < 0 ? 1 : -1), a.q); a.curl = .10 + .12 * Math.sin(t * 5 + a.ph); }
    // すき間の明かり
    const w = width(this.lv.gap); this.gl.forEach((g, i) => { const r = this.rows[i], on = r && vis && !r.off && this.st !== 'still' && r.busy !== 1 ? (y.st === 'warn' ? .55 : 1) : 0; g.k += (on - g.k) * (1 - Math.exp(-dt * (on ? 7 : 16))); g.b.visible = g.k > .01 && !!r; if (!g.b.visible) return; const lo = r.s === 0 && !r.open, w1 = r.open ? 1.9 : w; g.b.position.set(lo ? 0 : r.s * (HALF - w1 * .5), y0 + .008, r.z + (this.dir < 0 ? .42 : -.42)); g.b.rotation.z = this.dir < 0 ? 0 : PI; g.b.scale.set(lo ? 2.1 : w1 * .92, lo ? .75 : 1, 1); const d = clamp(1 - Math.abs(r.z - P.z) / 9, .25, 1) * (.94 + .06 * Math.sin(t * 13 + i)) * (lo ? .7 : 1); g.b.material.color.setRGB(1.9 * g.k * d, 1.25 * g.k * d, .60 * g.k * d); });
    this.phAt = null; for (const c of this.cl) { const p = this.poseCl(c, t, dt); if (p && (!c.done || c.lift || c.keepPh)) this.phAt = [p, c]; }
    if (this.st === 'push') this.near.forEach(a => { if (a.on) this.nearPose(a, this.na, t); }); if (this.fill) this.near.forEach(a => { a.k = eo(clamp((G.lt - a.at * 2.4) / .45, 0, 1)); a.on = a.k > 0; this.pat = G.lt * .3; if (a.on) this.nearPose(a, a.k, t); });
    A.clear = this.st === 'net' || this.st === 'push' ? .36 : 0;
  }
}
