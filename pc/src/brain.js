// あごの男の頭の中。描いた部品だけが働く。
//  口 open: うめき声で居場所がわかる。どなっている間は、見えず聞こえない / closed: 声なし / blank: 声が反対から
//  耳 open: 小さい音に来る。呼び鈴に来る / blank: 聞こえないが、ときどき近くまで来ている
//  目 open: 見つかると追う。光で目がくらむ / closed: 眠って見え、近づくとひらく / blank: かべをさわって来る
import { THREE } from './mats.js';
import { floorOf } from './level.js';
const V = THREE.Vector3, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, PI = Math.PI, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Brain {
  constructor(G) { this.G = G; this.man = true; Object.assign(this, { st: 'off', x: 0, y: 0, z: 0, ry: 0, ryTo: 0, v: 0, path: null, pi: 0, sus: 0, cyc: 8, sh: 0, tm: 0, lost: 0, last: new V(), far: 0, step: 0, floors: [1, 2, 3, 4], face: { eyes: 'open', mouth: 'open', ears: 'open' }, stunCd: 0, dz: 0, aggro: 1, sleep: 0, flk: 7, chased: 0, look: new V(), tgt: null, calm: 0, script: null, seeP: 0 }); }
  get on() { return this.st !== 'off'; }
  F(k) { return this.face[k]; }
  set(x, y, z, ry = 0) { this.x = x; this.y = y; this.z = z; this.ry = this.ryTo = ry; this.path = null; }
  show(st = 'patrol') { const it = this.G.it; this.st = st; it.root.visible = true; this.sus = 0; this.lost = 0; it.setFace(this.face); it.lidK = it.lid; this.calm = 0; }
  hideAway() { this.st = 'off'; this.G.it.root.visible = false; this.sus = 0; this.sh = 0; this.G.it.shoutTo = 0; this.script = null; this.path = null; }
  dist() { const p = this.G.P; return Math.hypot(this.x - p.x, (this.y - p.y) * 1.6, this.z - p.z); }
  goNode(n) { const N = this.G.nav, L = N.path(N.near(this), n); if (!L) return false; this.path = L; this.pi = L.length > 1 && Math.hypot(L[0].x - this.x, L[0].z - this.z) < 1.2 ? 1 : 0; return true; }
  goTo(p) { return this.goNode(this.G.nav.near(p)); }
  // 点を順にたどる。着いたら true
  follow(dt, v) { const L = this.path; if (!L || this.pi >= L.length) return true; const n = L[this.pi], dx = n.x - this.x, dz = n.z - this.z, d = Math.hypot(dx, dz), nx = L[this.pi + 1]; this.opening(n, nx); if (this.wait > 0) { this.wait -= dt; this.v = 0; return false; } if (d < .16 || (nx && d < .5 && Math.abs(nx.y - n.y) < .1 && Math.abs(n.y - this.y) < .3 && !n.door && !nx.door && !n.st && !n.room)) { this.pi++; return this.pi >= L.length; } const s = Math.min(d, v * dt); this.x += dx / d * s; this.z += dz / d * s; this.ryTo = Math.atan2(dx, dz); this.v = v; return false; }
  opening(a, b) { const G = this.G; for (const n of [a, b]) { const k = n && (n.door || (n.room && /i$/.test(n.id) ? n.room : null)); if (!k) continue; const d = G.W.doors[k]; if (d && d.to < .5 && !d.locked && Math.hypot(this.x + 1.2, this.z - d.z) < 1.3 && Math.abs(this.y - d.y) < .6) { this.wait = this.st === 'chase' ? .28 : .9; G.openDoor(d, true, this.st === 'chase'); } } }
  // 音がした。強さは届く距離（メートル）。追っている間は、近くで見えている時は音にまどわされない
  hear(x, y, z, r, kind = 'step') { if (!this.on || this.script || this.F('ears') !== 'open' || this.sh || ['stun', 'catch', 'snap'].includes(this.st)) return; const d = Math.hypot(x - this.x, (y - this.y) * 2.2, z - this.z); if (d > r) return; if (this.st === 'chase' && (kind !== 'loud' || this.dist() < 4.5 && this.lost < .4)) { if (d < 6) this.last.set(x, y, z); return; } if (kind === 'step') { this.sus = Math.min(1, this.sus + (d < r * .5 ? .22 : .12) * this.aggro); if (this.sus < .55) return; } const near = this.last.set(x, y, z); if (this.st !== 'invest' || kind === 'loud' || Math.random() < .3) { if (this.goTo(near)) { if (this.st !== 'invest') this.G.on('hear', this); this.st = 'invest'; this.fast = kind === 'loud' ? 2.5 : 1.9; this.tm = kind === 'loud' ? 4.5 : 2.6; } } }
  dazzle(dt) { // 光で目がくらむ：ひらいた目にだけ効く
    const G = this.G, P = G.P; if (this.stunCd > 0) this.stunCd -= dt; if (this.F('eyes') !== 'open' || !G.light || this.sh || this.script || this.stunCd > 0 || P.hid || ['stun', 'catch'].includes(this.st)) { this.dz = Math.max(0, this.dz - dt * 2); return; }
    const h = G.it.headPos(this.hp || (this.hp = new V())), c = P.head, d = h.distanceTo(c); if (d > 7) { this.dz = Math.max(0, this.dz - dt); return; } const dir = this.dv || (this.dv = new V()); dir.copy(h).sub(c).normalize(); const f = this.fv || (this.fv = new V()); f.set(0, 0, -1).applyEuler(G.cam.rotation); const aim = dir.dot(f), face = Math.sin(this.ry) * -dir.x + Math.cos(this.ry) * -dir.z;
    if (aim > .985 && face > .35 && G.W.clear(c, h)) this.dz += dt; else this.dz = Math.max(0, this.dz - dt * 2); if (this.dz > .65) { this.dz = 0; this.st = 'stun'; this.tm = 3.2; this.stunCd = 18; this.sus = 0; G.on('stun', this); } }
  see() { // 見えているか。0〜1
    const G = this.G, P = G.P; if (P.hid || this.sh || this.F('eyes') === 'blank') return 0; const eye = this.F('eyes'), dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz), dy = Math.abs(P.y - this.y); if (dy > 1.9 || d > 17) return 0; const ahead = Math.cos(Math.atan2(dx, dz) - this.ry); if (eye === 'closed' && !this.awake) return 0; const wide = this.st === 'chase' ? -.2 : .32; if (ahead < wide && d > 1.3) return 0;
    const a = this.a0 || (this.a0 = new V()), b = this.b0 || (this.b0 = new V()); a.set(this.x, this.y + 1.7, this.z); b.set(P.x, P.y + (P.crouch > .5 ? .8 : 1.4), P.z); if (!G.W.clear(a, b) || G.X && G.X.fogged(a, b)) return 0; return (G.X ? G.X.dim() : 1) * clamp(1.16 - d / 13, .08, 1) * (P.crouch > .5 ? .55 : 1) * (G.light ? 1.25 : 1) * (.6 + .6 * clamp((ahead - .3) / .6, 0, 1)); }
  update(dt) {
    const G = this.G, P = G.P, it = G.it, W = G.W; if (this.st === 'off') return; const d = this.dist(), eye = this.F('eyes'), open = this.F('mouth') === 'open'; this.v = 0; this.tm -= dt; this.calm = Math.max(0, this.calm - dt);
    if (this.script) { this.script(dt, this); this.after(dt); return; }
    // どなる
    if (open && ['patrol', 'chase', 'listen'].includes(this.st)) { this.cyc -= dt; if (this.cyc < 0) { if (!this.sh) { this.sh = 1; this.cyc = this.st === 'chase' ? 2.1 : 3.4; this.sus *= .3; G.on('shout', this); } else { this.sh = 0; this.cyc = this.st === 'chase' ? 8 + Math.random() * 3 : 11 + Math.random() * 6; } } } else if (this.sh && !['patrol', 'chase', 'listen'].includes(this.st)) this.sh = 0; it.shoutTo = this.sh;
    this.dazzle(dt);
    const s = ['stun', 'snap', 'catch'].includes(this.st) ? 0 : this.see(); this.seeP = s;
    // とじた目：近づきすぎると、ひらく
    if (eye === 'closed' && !this.awake && !this.sh && !P.hid && this.calm <= 0 && this.st !== 'snap' && d < (P.crouch > .5 ? 2.0 : 3.2) && W.clear({ x: this.x, y: this.y + 1.5, z: this.z }, { x: P.x, y: P.y + 1.2, z: P.z })) { this.awake = 1; this.st = 'snap'; this.tm = .9; it.openEyes(); G.on('open', this); }
    if (eye === 'blank' && d < .95 && !P.hid && !this.sh && this.st !== 'stun') return G.caught('touch');
    if (this.st !== 'chase') { this.sus = clamp(this.sus + (s > 0 ? s * 1.15 * this.aggro * (1 - (this.mercy || 0)) : -.22) * dt, 0, 1); if (this.sus >= 1 && s > 0 && this.st !== 'snap' && this.st !== 'stun') { this.st = 'snap'; this.tm = .55; G.on('spot', this); } }
    // 描かなかった分だけ、明かりが消えるたびに居場所が飛ぶ
    const nb = ['eyes', 'mouth', 'ears'].filter(k => this.F(k) === 'blank').length; if (nb && this.st === 'patrol' && !this.sh) { this.flk -= dt; if (this.flk < 0) { this.flk = (nb > 1 ? 7 : 11) + Math.random() * 6; if (d > 5 && floorOf(P.y) === floorOf(this.y)) { const N = G.nav, L = N.path(N.near(this), N.near(P)); if (L && L.length > 7) { const n = L[Math.min(L.length - 6, 3 + nb * 2)]; this.set(n.x, n.y, n.z, this.ry); G.on('jump', this); } } } }
    const go = (v) => this.follow(dt, v * (this.sh ? 0 : 1));
    // しるしのついた隠れ場所は、のぞきに来る
    if (P.hid && P.hid.mark && ['patrol', 'listen', 'search', 'invest'].includes(this.st) && Math.abs(P.y - this.y) < 1 && Math.hypot(this.x - P.hid.x, this.z - P.hid.z) < 11 && P.hidT > 1.2) { this.st = 'check'; this.goTo({ x: -.4, y: P.hid.y, z: P.hid.z }); this.tm = 9; this.at = 0; it.oddK = 2; }
    switch (this.st) {
      case 'check': { if (!P.hid) { this.st = 'invest'; this.fast = 2.2; this.last.set(P.x, P.y, P.z); this.goTo(this.last); this.tm = 3; break; } if (this.at) { this.ryTo = -PI / 2; this.at += dt; if (this.x > P.hid.x + .55) this.x -= dt * .35; if (this.at > 2.4) return G.caught('mark'); } else if (go(1.7) || Math.abs(this.z - P.hid.z) < .3) { this.at = .01; } break; }
      case 'patrol': { if (this.sh) break; if (!this.path) this.pick(); if (go(1.28)) { this.path = null; this.st = 'listen'; this.tm = 1.8 + Math.random() * 3.4; const n = this.G.it; n.side = Math.random() < .5 ? 1 : -1; const k = Math.random(), dr = Math.abs(this.x) < .7 && this.z < -1 && this.z > -23 && [-3, -9, -14.8, -20.6].some(z => Math.abs(z - this.z) < .75); if (dr && k < .6) { n.oddK = 2; this.turn = -PI / 2; this.tm += 2; this.lean2 = 1; } else { n.oddK = k < .75 && this.F('ears') === 'open' ? 1 : Math.random() < .5 ? 0 : 3; this.turn = this.ry + (Math.random() - .5) * 3; this.lean2 = 0; } this.t1 = this.tm; } break; }
      case 'listen': if (this.lean2 && this.x > -.72 && this.t1 - this.tm > .5) this.x -= dt * .5; if (this.t1 - this.tm > .4 && this.turn != null) { this.ryTo = this.turn; this.turn = null; } if (this.tm < 0 && !this.sh) this.st = 'patrol'; break;
      case 'invest': { if (go(this.fast || 1.9)) { if (!this.arr) { this.arr = 1; this.tm = Math.min(this.tm, 3.4); if (this.tm < 1) this.tm = 2.4; } this.ryTo = this.ry + Math.sin(G.t * 1.7) * .5 * dt * 3; if (this.tm < 0) { this.arr = 0; this.path = null; this.st = 'patrol'; this.sus = 0; } this.sniff(dt); } else this.arr = 0; break; }
      case 'snap': this.ryTo = Math.atan2(P.x - this.x, P.z - this.z); if (this.tm < 0) { this.st = 'chase'; this.lost = 0; this.cyc = Math.max(this.cyc, 5); this.cyc = Math.min(this.cyc, 9); this.last.set(P.x, P.y, P.z); this.t0 = G.t; this.chased++; G.on('chase', this); } break;
      case 'chase': this.chase(dt, s, d); break;
      case 'search': { if (go(1.9)) { this.sniff(dt); if (this.tm < 0) { this.st = 'patrol'; this.path = null; this.sus = 0; this.calm = 5; if (eye === 'closed') { this.awake = 0; it.lid = 1; } G.on('lost', this); this.floorAway(); } } break; }
      case 'stun': it.look = null; if (this.tm < 0) { this.st = 'chase'; this.lost = 0; this.last.set(P.x, P.y, P.z); this.t0 = G.t; G.on('chase', this); } break;
    }
    // ずっと離れていたら、近くへ寄ってくる
    this.far = floorOf(P.y) === floorOf(this.y) && d < 14 ? 0 : this.far + dt; this.after(dt);
  }
  chase(dt, s, d) {
    const G = this.G, P = G.P, W = G.W; if (this.sh) { this.lost += dt; return; } const v = (this.F('eyes') === 'closed' ? 3.75 : 3.42) * Math.min(1, .72 + (G.t - this.t0) * .35) * (this.slow || 1) * (d < 2.6 ? .93 : d > 9 ? 1.08 : 1) * (1 - (this.mercy || 0) * .2);
    if (P.hid) { if (P.hidSeen) { this.last.set(P.hid.x + (P.hid.kind === 'ps' ? .5 : 0), P.hid.y, P.hid.z + (P.hid.kind === 'oshi' ? .5 : 0)); if (Math.hypot(this.x - this.last.x, this.z - this.last.z) < .8) return G.caught('ps'); if (!this.path || this.pi >= this.path.length) this.goTo(this.last); if (this.follow(dt, v)) this.step2(this.last, dt, v); return; } this.st = 'search'; this.tm = 6.5; this.goTo(this.last); G.on('lose', this); return; }
    if (s > 0 || d < 2.2 && Math.abs(P.y - this.y) < 1.2) { this.lost = 0; this.last.set(P.x, P.y, P.z); } else this.lost += dt; if (d < .92 && Math.abs(P.y - this.y) < 1.1) return G.caught('chase');
    if (this.lost > (this.F('ears') === 'open' && P.run ? 5.5 : 3.2)) { this.st = 'search'; this.tm = 6; this.goTo(this.last); G.on('lose', this); return; }
    const q = this.lost < 1.2 ? P : this.last, a = { x: this.x, y: this.y + .5, z: this.z }, b = { x: q.x, y: q.y + .5, z: q.z }; if (Math.abs(q.y - this.y) < .5 && W.clear(a, b, true, .2)) { this.path = null; this.step2(q, dt, v); } else { this.rp = (this.rp || 0) - dt; if (!this.path || this.rp < 0) { this.rp = .35; const n = G.nav.near(q); if (!this.goNode(n)) this.path = null; } if (this.path && this.follow(dt, v)) { this.path = null; if (this.lost > 1) this.lost += dt * 3; } }
  }
  step2(q, dt, v) { const dx = q.x - this.x, dz = q.z - this.z, l = Math.hypot(dx, dz); if (l < .05) return true; const s = Math.min(l, v * dt); this.x += dx / l * s; this.z += dz / l * s; this.ryTo = Math.atan2(dx, dz); this.v = v; return l < .1; }
  // 隠れている人のそばで、耳をすます
  sniff(dt) { const G = this.G, P = G.P; if (!P.hid || this.F('ears') !== 'open' || this.sh) return; if (Math.hypot(this.x - P.hid.x, this.z - P.hid.z) < 3.0 && Math.abs(P.hid.y - this.y) < 1 && !P.hold && P.hidT > 1) { this.sus += dt * .55; if (this.sus > 1) G.caught('ps'); } }
  floorAway() { const f = this.floors.filter(q => q !== floorOf(this.G.P.y)); if (f.length && Math.random() < .5) this.pickOn(f[Math.floor(Math.random() * f.length)]); }
  pickOn(f) { const N = this.G.nav.N.filter(n => n.f === f && n.hall); this.goNode(N[Math.floor(Math.random() * N.length)]); }
  pick() { if (this.queue && this.queue.length) { const n = this.G.nav.at[this.queue.shift()]; if (n && this.goNode(n)) return; } const G = this.G, P = G.P, pf = floorOf(P.y); let f = this.floors[Math.floor(Math.random() * this.floors.length)]; const need = this.F('ears') === 'blank' ? 16 : 26; if (this.floors.includes(pf) && (this.far > need || Math.random() < .5)) f = pf; const c = G.nav.N.filter(n => n.f === f && n.hall && (!this.zone || n.z > this.zone) && Math.abs(n.z - this.z) + (f === floorOf(this.y) ? 0 : 9) > 5); if (!c.length || !this.goNode(c[Math.floor(Math.random() * c.length)])) this.pickOn(floorOf(this.y)); }
  after(dt) {
    const G = this.G, P = G.P, it = G.it; const gy = G.W.ground(this.x, this.z, this.y + .15); this.y += clamp(gy - this.y, -dt * 6, dt * 6); this.ry += ang(this.ryTo - this.ry) * (1 - Math.exp(-dt * (this.st === 'chase' ? 9 : 4))); it.root.position.set(this.x, this.y, this.z); it.root.rotation.y = this.ry;
    const chase = this.st === 'chase', st = this.st, nat = this.nat || (this.nat = it.stride('bruised')); if (this.v > .15) it.play('bruised', .25, clamp(this.v / nat, .5, 2.7)); else it.play(st === 'stun' ? 'drunk' : this.pose || 'roll', .4, st === 'stun' ? 1.2 : it.oddTo ? .22 : .7); it.oddTo = this.v < .15 && !chase && ['patrol', 'listen', 'invest', 'check'].includes(st) && !this.reach && !this.noOdd ? 1 : 0; it.walk = this.v > .15 && !chase ? 1 : this.v > .15 ? .6 : 0; it.step_ = (it.step_ || 0) + this.v * dt * 4.4;
    it.reachTo = st === 'stun' ? 0 : chase ? 1 : this.reach || 0; it.leanTo = chase ? .7 : st === 'stun' ? .9 : this.leanS || .15; it.gropeTo = this.F('eyes') === 'blank' && this.v > .1 && !chase ? 1 : 0; it.jawTo = this.F('mouth') === 'open' ? (chase ? .95 : .55) : 0; it.tiltTo = chase ? .12 : it.oddTo ? [.62, .75, .10, .45][it.oddK] * (it.oddK === 1 ? -(it.side || 1) : (it.side || 1)) : .32;
    if (!this.lookAt) { if ((chase || st === 'snap' || this.sus > .35) && !P.hid && st !== 'stun') it.look = P.head; else { const f = 4, q = this.look; q.set(this.x + Math.sin(this.ry + Math.sin(G.t * .6) * .45) * f, this.y + 1.45, this.z + Math.cos(this.ry + Math.sin(G.t * .6) * .45) * f); it.look = q; } } else it.look = this.lookAt;
    if (this.v > .1) { this.step += this.v * dt; const L = chase ? 1.05 : .62; if (this.step > L) { this.step = 0; G.on('foot', this); } }
  }
}
