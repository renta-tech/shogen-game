// 第四章「廊下をふさぐもの」。四人の腕が、407から406までの廊下を網でふさぐ。止まっている間に、すき間をくぐる。
// さわると、やさしく入口まで押し戻され、腕が二本ふえて、すき間がせまくなる。受話器をにぎった手を見つけて、電話をかけさせる
import * as THREE from '../lib/three.module.js';
import { Chapter } from './chap.js';
import { loadPerson, talk } from './person.js';
import { kao } from './ch4kao.js';
import { Arms, handQ, WHO } from './ch4arms.js';
import { Four } from './ch4four.js';
import { loadKatachi, lod } from './ch4body.js';
import { makePhone, chainSnd, cupSnd, tingSnd, dialSnd, clothSnd } from './ch4props.js';
import { drawHands } from './ch4art.js';
import { canvasTex, L, R as RR } from './tex.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ss = THREE.MathUtils.smoothstep, PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), eo = k => 1 - (1 - k) * (1 - k), rnd = Math.random;
export const RZ = [-4.9, -6.3, -7.7, -9.1, -10.5], BZ = -12.55, IN = -3.35, PX = -.84, PY = 1.13; const HALF = 1.15, ZH = .27, BODY = .20;
// はじめ → 押し戻された数ごとの、腕の数・すき間・止まる秒（台本の表）
const LV = sc => [{ arms: 6, gap: 1.15, wait: 2.6 }, ...sc.play.push.filter(p => !p.lose)];
const width = g => 1.10 * g, high = g => .62 + .72 * g;
const h1 = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export default class Ch4 extends Chapter {
  async load(on) {
    const { E } = this, { scene, S } = E, e = E.env(), N = 4, q = [0, 0, 0, 0], f = () => on(q.reduce((a, b) => a + b, 0) / N * .94);
    const [, ...ps] = await Promise.all([Arms.load(), ...WHO.slice(0, 4).map((n, i) => loadPerson(`./asset/${n}/`, { wisps: n !== 'kaicho' || true, aniso: 4, onProgress: v => { q[i] = v; f(); } }))]); await Promise.all(ps.map((p, i) => kao(p, WHO[i]))); this.ps = ps;
    for (const p of ps) { scene.add(p.root); p.root.visible = false; for (const m of p.mats) { m.envMap = e; m.envMapIntensity = .5; } if (p.mats[2]) { p.mats[2].color.setHex(0x1c1c20); p.mats[2].roughness = .85; p.mats[2].envMapIntensity = .15; } }
    // 警官のそで（口の奥の九本目）。からだの絵だけを読む
    const tl = new THREE.TextureLoader(), [jc, jn, jo] = await Promise.all(['color', 'normal', 'orm'].map(n => tl.loadAsync(`./asset/junsa/body_${n}.jpg`))); jc.colorSpace = THREE.SRGBColorSpace; this.jm = { map: jc, normalMap: jn, roughnessMap: jo, envMap: e, envMapIntensity: .5 }; on(.96);
    this.g = new THREE.Group(); scene.add(this.g); this.A = new Arms(this.g, [...ps.map(p => p.mats[1]), this.jm], 72); const K4 = await loadKatachi(); this.pl = ps.map((p, i) => lod(p.mesh, K4[WHO[i]])); this.A.eye = E.cam.position; this.four = new Four(E, ps); this.four.A = this.A; this.four.pl = this.pl; await this.four.body(); this.bundles(); this.glows(); this.ph4 = makePhone(e); this.g.add(this.ph4.g); this.rows = RZ.map((z, i) => ({ i, z, s: 1, n: 1, busy: 0, press: 0, arms: [] })); this.near = []; this.lied = false;
    drawHands(this); this.g.visible = true; this.warm(); this.hideAll(); on(1);
  }
  warm() { const { E } = this, { scene, cam, renderer } = E; this.level(5); this.four.show(true); this.flushAll(0); this.jh = this.jh || this.A.arm(4, true); this.jh.on = true; this.A.flush(); cam.position.set(0, 1.5, -2); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(); renderer.compile(scene, cam); this.jh.on = false; }

  // ---------- 腕の束：四すみを走る、のびきったそで ----------
  bundles() {
    const wv = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 3) { g.fillStyle = `rgba(${rnd() < .5 ? '40,40,40' : '255,255,255'},${RR(.05, .22)})`; g.fillRect(0, i, w, 1.5); } for (let i = 0; i < 34; i++) { const x = RR(0, w), k = g.createLinearGradient(x - 9, 0, x + 9, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(.5, `rgba(0,0,0,${RR(.2, .5)})`); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(x - 9, 0, 18, h); } }, { repeat: [1, 9] }); wv.wrapS = wv.wrapT = THREE.RepeatWrapping;
    const m = L(0xffffff, { map: wv, bump: 1.6, roughness: .95, vertexColors: true }), COL = [[.20, .17, .13], [.21, .15, .13], [.66, .68, .70], [.60, .53, .42]].map(c => new THREE.Color(...c)); this.bun = [];
    for (const [sx, top] of [[-1, 1], [1, 1], [-1, 0], [1, 0]]) for (const lay of [0, 1]) {
      const P = [], N = [], U = [], C = [], I = []; for (let k = 0; k < (lay ? 3 : 4); k++) {
        const a0 = k * 1.7 + lay * .8 + sx, r = lay ? RR(.038, .055) : RR(.046, .066), pts = [], y0 = top ? 2.20 : .13, x0 = sx * 1.035, n = 15; for (let i = 0; i <= n; i++) { const u = i / n, z = lerp(-4.05, BZ + .2, u), an = a0 + u * (5 + k); pts.push(V(x0 + Math.cos(an) * (.055 + lay * .035), y0 + Math.sin(an) * (.05 + lay * .03) + (top ? -.05 * Math.sin(u * PI * 5 + k) ** 2 : 0), z)); }
        // 手前の端：左は407の戸のすき間へ、右は手すりの外の暗がりへ
        if (sx < 0) pts.unshift(V(-1.20, top ? 1.75 : .32, -3.44), V(-1.09, top ? 1.95 : .22, -3.62)); else pts.unshift(V(1.62, top ? 1.95 : .9, -3.5), V(1.24, top ? 2.05 : 1.2, -3.72), ...(top ? [] : [V(1.02, 1.0, -3.86)]));
        const cv = new THREE.CatmullRomCurve3(pts), t = new THREE.TubeGeometry(cv, 74, r, 7), o = P.length / 3; P.push(...t.attributes.position.array); N.push(...t.attributes.normal.array); const uv = t.attributes.uv.array; for (let i = 0; i < uv.length; i += 2) U.push(uv[i + 1] + k * .3, uv[i] * 2); const c = COL[(k + lay + (top ? 0 : 1)) % 4]; for (let i = 0; i < t.attributes.position.count; i++) C.push(c.r, c.g, c.b); for (const i of t.index.array) I.push(i + o); t.dispose(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const b = new THREE.Mesh(g, m); b.castShadow = !lay; b.receiveShadow = true; b.userData.lay = lay; this.g.add(b); this.bun.push(b); }
    this.bunM = m; this.bunT = wv;
    // 407の、くさりのかかった戸のすき間
    const lk = new THREE.TorusGeometry(.016, .0045, 5, 9), cm = L(0xb0ab9c, { roughness: .3, metalness: .85 }); this.chain = new THREE.InstancedMesh(lk, cm, 9); const o = new THREE.Object3D(); for (let i = 0; i < 9; i++) { const u = i / 8; o.position.set(-1.12 + .03 * Math.sin(u * PI), 1.18 - .035 * Math.sin(u * PI), lerp(-3.42, -3.24, u)); o.rotation.set(i % 2 ? 0 : PI / 2, PI / 2, 0); o.scale.set(1.35, .9, 1); o.updateMatrix(); this.chain.setMatrixAt(i, o.matrix); } this.g.add(this.chain);
  }
  // すき間からもれる明かり。止まっている間だけ、床にのびる
  glows() {
    const t = this.gT = canvasTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x / w - .5) * 2, v = y / h, sp = .55 + .4 * v, e = Math.max(0, 1 - Math.pow(Math.abs(u) / sp, 2.4)), a = e * e * Math.min(1, v * 7) * Math.pow(1 - v, 1.3) * 1.15, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * Math.min(1, a); } g.putImageData(d, 0, 0); });
    this.gl = RZ.map(z => { const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0, polygonOffset: true, polygonOffsetFactor: -2 }), b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.55), m); b.rotation.x = -PI / 2; b.position.set(0, .008, z + .42); b.renderOrder = 1; this.g.add(b); return { b, k: 0 }; });
  }

  // ---------- 一組の腕の形 ----------
  // side=すき間のある側。すき間の幅 w、高さ h。閉じた側の壁から u だけ離れた所を X(u) とする
  slot(k, side, w, h, sd) {
    const c = -side, U = 2.3 - w, X = u => c * (HALF - clamp(u, .10, 2.2)), j = (a, n) => (h1(sd * 7.3 + k * 3.1 + n) - .5) * 2 * a, T = [c * 1.035, 2.19], B = [c * 1.045, .15], OT = [side * 1.035, 2.19], up = [0, 1, 0], z = [0, 0, 1];
    const palm = (r, u, y, tx = .2, pole = [side * .3, -.5, .6], b = .20) => ({ r, p: [X(u + j(.05, 1)), y + j(.05, 2), .04 + j(.08, 3)], f: [side * (tx + j(.25, 4)), 1, 0], n: [j(.15, 5), .05, 1], curl: .12 + .1 * h1(sd + k), pole, b });
    const hang = (r, u, y) => ({ r, p: [X(U + w * u + j(.03, 1)), y + .19 + j(.03, 2), .05 + j(.07, 3)], f: [j(.3, 4), -1, .12], n: [j(.2, 5), .1, 1], curl: .30, pole: [side * .2, .6, .5], b: .12 });
    const bar = (u, zz) => ({ r: T, p: [X(u), .045, zz], f: [side * .35 + j(.3, 4), 0, 1], n: [0, -1, 0], curl: .02, pole: [side * .55, .1, .55], b: .26, fl: 1 });
    switch (k) {
      case 0: return bar(U - .07, .02); case 1: return hang(T, .50, h + .06); case 2: return palm(B, U - .34, .56, .2, [side * .5, .4, .5], .16); case 3: return palm(T, U - .17, 1.16, .35); case 4: return hang(OT, .24, h + .20); case 5: return bar(U * .45, -.10);
      case 6: return palm(T, U * .52, .98, .1); case 7: return hang(OT, .78, h + .10); case 8: return palm(B, U - .13, .42, .5, [side * .5, .5, .4], .14); case 9: return bar(U * .74, .13); case 10: return palm(T, U * .34, 1.42, .1); case 11: return hang(T, .36, h + .02); case 12: return palm(T, U * .80, 1.50, .4); case 13: return hang(OT, .64, h + .01); case 14: return palm(B, U * .24, .64, -.1, [side * .5, .5, .4], .14); default: return palm(B, U * .62, .24, .3, [side * .5, .6, .4], .12);
    }
  }
  setRow(r, side) { const lv = this.lv, w = width(lv.gap), h = high(lv.gap); return r.arms.map((a, k) => this.slot(k, side, w, h, r.i * 17 + r.sd)); }
  level(n) { // 押し戻された数 n の廊下にする
    this.lv = LV(this.sc)[clamp(n, 0, 5)]; const { A } = this, extra = this.more || 0; for (const r of this.rows) { r.sd = r.sd || r.i + 1; const N = Math.min(16, this.lv.arms + extra); while (r.arms.length < N) { const k = r.arms.length; r.arms.push(A.arm((k + r.i) % 4, h1(r.i * 9 + k * 5) < .5, { ph: h1(k + r.i * 31) * 6.3, hs: .98 + .14 * h1(k * 3 + r.i), w: .92 + .2 * h1(k * 7 + r.i) })); } while (r.arms.length > N) { const d = r.arms.pop(); A.drop(a => a === d); } if (!this.zig) this.zig = rnd() < .5 ? 1 : -1; r.s = r.n = this.F('chain') === 'draw' ? (r.i ? (rnd() < .5 ? 1 : -1) : this.zig) : this.zig * (r.i % 2 ? -1 : 1) * (r.i === 3 ? -1 : 1); r.from = this.setRow(r, r.s); r.to = null; r.busy = 0; r.press = 0; }
    this.cy = { st: 'stay', t: 0 }; for (const b of this.bun) b.visible = !b.userData.lay || n + extra / 2 >= 2; this.four.to = clamp(n / 5, 0, 1);
  }
  F(k) { return this.E.G.face ? this.E.G.face[k] : 'blank'; }
  get wt() { return this.lv.wait + (1 - this.E.ease) * 2.2; }
  get mv() { return this.F('cup') === 'draw' ? .9 : 1.3; }
  ahead() { const { G } = this.E; return this.rows.find(r => r.z < G.z - ZH * .5) || null; }

  // ---------- 進行 ----------
  // 影は、腕の網のあいだだけ、三つの明かりを1コマに一つずつ描き直す（面の数を減らす）
  shade(on) { this.fc = (this.fc || 0) + 1; this.E.tl.forEach((l, i) => { l.shadow.autoUpdate = !on; if (on && (this.fc + i) % 3 === 0) l.shadow.needsUpdate = true; }); }
  hideAll() { this.shade(false); const { W, scene } = this.E; this.g.visible = false; this.four.show(false); this.A.list.forEach(a => { a.on = false; }); W.hall.visible = true; W.room.visible = false; W.ps.forEach(p => { p.set(0); p.lit(0); }); W.bulb.intensity = 0; W.trike.visible = true; W.trike.position.set(.62, 0, -15.4); for (const k in W.doors) W.doors[k].rotation.y = 0; this.ph4.g.visible = false; scene.background.set(0x05080b); this.calm4 = 0; this.fk4 = null; }
  async start(again) { this.lied = false; this.E.SV.put({ lie4: 0 }); return super.start(again); }
  async id(k, o = {}) { // 録音の四人は、録音機から。だれの声かだけ、小さく出す
    const { E } = this, { S, $ } = E; if (!/^4t/.test(k)) return super.id(k, o); const w = { 会長: '自治会長', 妻: '会長の妻', 夫: '407の夫', 若妻: '407の妻' }[S.who(k)]; S.set('telN', .5, .05); if (k === '4t4') await E.wait(.9); const p = super.id(k, { ...o, tel: true }); if (w) $('cap').children[0].textContent = '録音　' + w; await p; if (k === '4t4') S.set('telN', 0, .2);
  }
  begin(cp, again) { this.hall(again); }
  hall(again, keep = {}) {
    const { E } = this, { G, S, W, fadeTo, SV } = E; this.hideAll(); this.save('hall'); if (SV.get().lie4) this.lied = true; this.pn = keep.n || 0; this.more = 0; this.zig = 0; this.seen = !!again || !!keep.z; this.g.visible = true; this.mode({ x: .05, z: keep.z || (again ? -1.6 : .5), low: -.70 }); this.ph = this.seen ? 'net' : 'walk'; this.duck = 0; this.maxV = 1.55; this.noTurn = false; this.pull = 0; this.grab = 0; this.t4p7 = 0; this.pr = 2 + Math.floor(rnd() * 3); this.idle = 0; this.lastZ = G.z; this.sayT = 9; this.tm = 0; this.near.forEach(a => { a.on = false; });
    W.doors['407'].rotation.y = -.17; W.doors['406'].rotation.y = -.12; this.level(this.pn); this.four.reset(this.pn / 5); this.four.show(true); this.chain.visible = true; this.net(this.seen); this.place(); this.cy.t = -.8;
    S.set('rainG', .42, .8); S.bed({ drone: .05, hum: .05, wind: .05 }); this.mu = { hall_a: .42 }; this.mt = 0; fadeTo(1, 2.4); this.pre(); this.next4 = 0; { const f = G.flow; E.wait(1.6).then(() => f === G.flow && this.goal4(9)); } if (this.seen) this.hint(1.2);
  }
  goal4(s) { const p = this.F('phone'); this.E.PN.goal(this.ph === 'walk' ? 'walk4' : p === 'held' ? 'held' : p === 'blank' ? 'ting' : 'calling', s); }
  net(on) { this.live = on; for (const r of this.rows) r.arms.forEach(a => { a.on = on; }); for (const b of this.bun) b.visible = on && (!b.userData.lay || this.pn >= 2); }
  // 受話器の手の置き場所。描かなかったときは、同じ形のかたまりが三つある
  place() {
    const p = this.F('phone'), { A } = this; A.drop(a => a.cl); this.cl = []; const at = p === 'held' ? [this.pr] : p === 'blank' ? [2, 3, 4] : []; for (const i of at) { const z = RZ[i] - .70, c = { z, i, real: i === this.pr, open: 0, done: false }; const mk = (w, r, o) => A.arm(w, r, { cl: true, ...o }); c.low = mk(3, true, { curl: .95 }); c.top = mk(2, false, { curl: .9 }); c.b1 = mk(1, false, { curl: .35 }); c.b2 = mk(0, true, { curl: .35 }); if (p === 'blank') { c.c1 = mk(0, false, { curl: .85 }); c.c2 = mk(1, true, { curl: .9 }); } this.cl.push(c); }
    const c = this.real = this.cl.find(c => c.real); this.ph4.g.visible = !!c && p === 'held'; if (c) this.ph4.g.position.set(PX, PY - .17, c.z);
  }
  hint(d = 0) { const { E } = this, { S } = E, f = E.G.flow; E.wait(d).then(() => { if (f !== E.G.flow || this.ph !== 'net') return; const r = this.ahead(); if (r) E.whisper('……こっち', E.pan(r.s * 1.0, r.z)); }); }
  voice(id, pn = 0, vol = 1) { const { S, G, $ } = this.E, t = S.text(id), n = S.line(S.who(id), t, { id, pan: clamp(pn, -.9, .9), vol }), e = $('whi'); e.textContent = t; e.style.left = clamp(50 + pn * 46, 26, 74) + '%'; e.classList.add('on'); G.whT = G.t + Math.max(2.0, n + .4); return n || .9 + t.length * .13; }

  // 廊下のむこうに、四人が立っている。明かりが消えて、つくと、腕の網になっている
  async reveal() {
    const { E } = this, { G, S, wait } = E; this.ph = 'see'; G.lock = true; G.focus = V(0, 1.45, BZ); this.fov = 26; S.bed({ drone: .10, hum: .02, wind: .02 }, .4); await wait(1.7); for (const q of [.5, .35]) { S.flick(); G.off = .14; await wait(q); } this.voice('4p2', 0, .75); await wait(2.1); S.flick(); G.off = 1.15; S.set('rainG', .12, .1); await wait(.35); clothSnd(S, 1.1, 0); chainSnd(S, .9, -.6); for (let i = 0; i < 7; i++) { S.bare(1.2 + rnd() * 3, rnd() * 1.6 - .8, 1); await wait(.10); }
    this.net(true); this.four.to = .06; S.hit(.85); G.shake = .35; G.bad = .4; this.fov = 0; S.set('rainG', .42, .6); await wait(1.35); G.focus = null; G.lock = false; this.ph = 'net'; this.seen = true; this.cy = { st: 'stay', t: 0 }; this.goal4(10); this.hint(.7);
  }

  // ---------- 1コマ ----------
  bound() {
    const { G } = this.E; G.x = clamp(G.x, -.80, .80); G.z = clamp(G.z, this.ph === 'walk' || this.ph === 'see' ? -3.3 : BZ + 1.02, 1.0); if (!this.live || G.lock) { this.lastZ = G.z; return; }
    const w = width(this.lv.gap); for (const r of this.rows) { const d = G.z - r.z; if (Math.abs(d) >= ZH || r.busy) continue; const free = r.s * G.x - BODY >= HALF - w; if (free) continue; const from = this.lastZ - r.z; if (Math.abs(from) >= ZH - .005) { G.z = r.z + Math.sign(from) * ZH; r.hit = 1; } else G.x = r.s * (HALF - w + BODY); } // すき間の中では、ふちにそって進む
    this.lastZ = G.z;
  }
  step(dt) {
    const { E } = this, { G, S, act, cam } = E, t = G.t; this.tm += dt;
    if (G.mode === 'lunge2') { G.lt += dt; this.fill(dt); this.flushAll(dt); return; }
    if (this.ph === 'walk') { this.early(dt); if (G.z < -2.35) this.reveal(); }
    if (this.live) { if (this.ph === 'net' || this.ph === 'pull') this.cycle(dt); if (this.ph === 'net') this.touch(dt); if (this.ph === 'net' || this.ph === 'pull') this.phone(dt); if (G.mode !== 'play') return; }
    // 低いすき間の前では、自然にかがむ
    let low = 0; if (this.live && (this.ph === 'net' || this.ph === 'pull')) { const w = width(this.lv.gap); for (const r of this.rows) { const d = Math.abs(G.z - r.z); if (r.s * G.x - BODY >= HALF - w - .12) low = Math.max(low, 1 - ss(d, .42, .80)); } } if (this.ph === 'net' || this.ph === 'walk' || this.ph === 'pull') { this.duck += (low - this.duck) * (1 - Math.exp(-dt * 8)); G.py = lerp(1.56, Math.min(1.36, high(this.lv.gap) - .20), this.duck); this.maxV = lerp(G.run ? 2.3 : 1.55, 1.2, this.duck); }
    if (t > (this.dr4 || 0)) { this.dr4 = t + 1 + rnd() * 3; S.drip(); }
    if (this.ph === 'win' || this.ph === 'mouth') this.winStep(dt); this.flushAll(dt); this.four.update(dt, cam.position);
  }
  early(dt) { // 407の戸のむこう：テレビと、湯のみ
    const { E } = this, { G, S } = E, d = Math.abs(G.z + 3.2); S.set('tvG', clamp(.10 - d * .028, 0, .09), .3); if (!this.e1 && G.z < -.5) { this.e1 = 1; cupSnd(S, .35, -.5); E.wait(1.1).then(() => { if (this.ph === 'walk') S.far('4t3', { vol: .5, lp: 700, wet: .4, pan: -.6 }); }); }
  }
  cycle(dt) { // 止まる → 湯のみの音 → 動く
    const { E } = this, { G, S } = E, y = this.cy, cup = this.F('cup') === 'draw', ch = this.F('chain') === 'draw'; y.t += dt; const a = this.ahead() || this.rows[4];
    if (y.st === 'stay' && y.t > this.wt - (cup || ch ? .8 : 0)) { y.st = 'warn'; y.t = 0; for (const r of this.rows) r.n = ch ? (rnd() < .58 ? -r.s : r.s) : r.s; if (cup) { cupSnd(S, .8, E.pan(a.s * .5, a.z)); } if (ch) E.wait(cup ? .34 : .1).then(() => { if (this.ph === 'net' || this.ph === 'pull') chainSnd(S, .75, E.pan(a.n * 1.1, a.z)); }); if (!cup && !ch) y.t = .8; }
    if (y.st === 'warn' && y.t > .8) { y.st = 'move'; y.t = 0; clothSnd(S, .5, 0); for (const r of this.rows) { r.to = this.setRow(r, r.n); r.mid = r.n === r.s ? r.arms.map((q, k) => this.slot(k, r.s, .42, .62, r.i * 17 + r.sd + 3)) : null; r.busy = 1; } }
    if (y.st === 'move') { if (y.t > this.mv * .55 && !y.pt) { y.pt = 1; const d = Math.abs(a.z - G.z); S.bare(d, E.pan(.4 * a.n, a.z), .8); S.bare(d + .6, E.pan(-.5, a.z), .6); } if (y.t > this.mv) { y.st = 'stay'; y.t = 0; y.pt = 0; for (const r of this.rows) { r.s = r.n; r.from = r.to; r.to = r.mid = null; r.busy = 0; } } }
  }
  touch(dt) {
    const { E } = this, { G, S } = E, y = this.cy; let near = 0; for (const r of this.rows) { const d = Math.abs(G.z - r.z); if (r.busy) { const e = y.t / this.mv; if (d < ZH + .02 && e > .16 && e < .92) return this.shove(); r.press = 0; r.hit = 0; continue; } if (r.hit && G.walk > .15) { r.press += dt; if (!r.told) { r.told = 1; S.shot('man' + (1 + Math.floor(rnd() * 4)), .5, { wet: .2 }); clothSnd(S, .25, 0); } if (r.press > .85) return this.shove(); near = Math.max(near, r.press / .85); } else { r.press = Math.max(0, r.press - dt * 1.5); if (!r.press) r.told = 0; near = Math.max(near, r.press / .85); } r.hit = 0; }
    // まだ動いていない腕の中にいるとき、つぎに動くまでの近さを、鼓動で知らせる
    let inn = 0; for (const r of this.rows) if (Math.abs(G.z - r.z) < ZH + .1) inn = 1; const w = inn && y.st !== 'move' ? ss(this.wt - (y.st === 'warn' ? this.wt - .8 + y.t : y.t), 1.5, .2) * .7 : 0; G.sus += (Math.max(near * .9, w) - G.sus) * (1 - Math.exp(-dt * 7));
    // うしろの四人の前まで来てしまったら、押し戻される
    if (G.z < BZ + 1.06) return this.shove();
    // ずっと進めていないときだけ、あの子の声
    if (G.z < (this.best == null ? 9 : this.best) - .5) { this.best = G.z; this.idle = 0; } else this.idle += dt; if (this.idle > 15) { this.idle = 4; const r = this.ahead(); const c = this.cl.find(c => !c.done && Math.abs(c.z - G.z) < .75); if (c && this.F('phone') === 'held') E.whisper('……こっち', E.pan(PX, c.z)); else if (r) E.whisper('……こっち', E.pan(r.s, r.z)); }
    if (this.F('phone') === 'calling') { const p = G.z < RZ[0] - .4 ? 1 : 0; if (p && !this.more) { this.more = 2; const s = this.rows.map(r => r.s); this.level(this.pn); this.rows.forEach((r, i) => { r.s = r.n = s[i]; r.from = this.setRow(r, r.s); r.arms.forEach(a => { a.on = true; }); }); } if (G.z < RZ[1] - .42) this.redraw(); }
  }
  // やさしく、入口まで
  async shove() {
    const { E } = this, { G, S, wait, until } = E; if (this.ph !== 'net' && this.ph !== 'pull') return; const nr = G.z < RZ[2] - .3; this.pn++; const P = this.sc.play.push[this.pn - 1]; if (this.pn >= 6 || P.lose) return this.fail(this.F('phone') === 'blank' ? (nr ? 'blank' : 'full') : nr && this.F('phone') === 'held' ? 'held' : 'full');
    this.ph = 'push'; E.newFlow(); G.lock = true; this.pull = 0; this.pd = false; const z0 = G.z, x0 = G.x, y0 = G.py, t0 = G.t, k0 = Math.min(1.2, .55); this.nearSet(6 + this.pn); this.na = 0; G.focus = V(G.x * .5, 1.42, G.z - 6); clothSnd(S, .9, 0); S.snap && S.hit(.35); G.shake = .12; G.sus = .5;
    await until(() => { this.na = eo(Math.min(1, (G.t - t0) / k0)); return this.na >= 1; }); for (let i = 0; i < 3; i++) S.shot('man' + (1 + i), .42, { at: i * .07, wet: .15, pan: i * .5 - .5 }); const vt = this.voice(P.line, 0, 1.1), t1 = G.t, T = clamp((IN - z0) / 2.6, 1.3, 3.0); G.focus = V(0, 1.40, -14);
    await until(() => { const k = Math.min(1, (G.t - t1) / T), q = ss(k, 0, 1); G.z = lerp(z0, Math.max(IN, z0), q); G.x = lerp(x0, 0, q); G.py = lerp(y0, 1.50, q) + Math.sin(k * PI * 4) * .012; G.yawV = 0; G.sus = .5 * (1 - k); this.pat = k; return k >= 1; });
    await wait(Math.max(.25, vt - T)); const t2 = G.t; await until(() => { this.na = 1 - ss(G.t - t2, 0, .7); return this.na <= 0; }); this.near.forEach(a => { a.on = false; }); S.flick(); G.off = .55; await wait(.25); clothSnd(S, .8, 0); chainSnd(S, .4, .3); S.bare(1.5, -.4, .8); this.level(this.pn); this.net(true); this.best = 9; await wait(.35); S.hit(.4); G.shake = .1; this.lastZ = G.z; this.ph = 'net'; G.lock = false; G.focus = null; this.goal4(this.pn < 3 ? 8 : 5); if (this.pn === 1) this.hint(1.0);
  }
  // 目の前の手
  nearSet(N) { while (this.near.length < N) { const i = this.near.length; this.near.push(this.A.arm(i % 4, i % 2 === 0, { near: 1, on: false, curl: .06 })); } this.near.forEach((a, i) => { a.on = i < N; const k = i + this.pn * 3; a.an = PI * (.5 + 2 * (i + .5) / N) + (h1(k) - .5) * .4; a.ra = .66 + .34 * h1(k + 9); a.di = .40 + .16 * h1(k + 4); a.tl = (h1(k + 2) - .5) * .7; a.ph = h1(k + 6) * 6; }); }
  nearPose(a, k, t) { // 画面のふちから、手のひらをこちらへ。上の手は指を下へ、下の手は指を上へ
    const { cam } = this.E, m = cam.matrixWorld, asp = Math.min(1, this.E.aspect), d = lerp(1.5, a.di, k), hw = .60 * d, hh = hw / asp, sx = Math.cos(a.an), sy = Math.sin(a.an), q = a.ra * lerp(1.8, 1, k), up = sy > .25 ? -1 : 1, T = (x, y, z) => V(x, y, z).applyMatrix4(m), D = (x, y, z) => V(x, y, z).transformDirection(m), pt = Math.max(0, Math.sin((this.pat || 0) * 26 + a.ph)) * .018 * k, x = sx * hw * q, y = sy * hh * q; a.p[3].copy(T(x, y - up * .095, -d - pt)); a.p[0].copy(T(x + sx * 1.0, y - up * 1.25, -d - .75)); Arms.bend(a, D(sx, 0, .25), .10 + .06 * Math.sin(a.ph), .05); handQ(D(a.tl * .7 - sx * .45, up, -.10), D(-sx * .15, .05, 1), a.q); a.curl = .06 + .06 * Math.sin(t * 2.2 + a.ph) + (1 - k) * .25;
  }
  // 描き直し：「かけている手」は、どこにもない
  async redraw() {
    const { E } = this, { G, S, D, wait, fadeTo, SV } = E; if (this.ph === 'cut') return; this.ph = 'cut'; const n = this.pn; E.newFlow(); G.lock = true; S.flick(); S.hit(.7); G.off = 9; G.sus = 0; await wait(.5); fadeTo(0, 5); S.set('rainG', .08, .4); S.bed({ drone: .012, hum: .02, wind: 0 }, .6); this.mu = {}; this.mt = .6; await wait(1.3); this.lied = true; SV.put({ lie4: 1 }); await this.id('4d1', { low: true }); await wait(.5); G.off = 0;
    const { cup, chain } = G.face; this.hideAll(); this.desk(); D.reset(); for (const [k, v] of [['cup', cup], ['chain', chain]]) { D.begin(k, v); D.finish(); } G.face = { cup, chain, phone: 'blank' }; D.paint(); E.setK({ ...this.sc, OPT: { ...this.sc.OPT, phone: this.sc.OPT.phone.filter(o => o[0] !== 'calling') } }); fadeTo(1, 2.5); await wait(1.3); await E.choose('phone'); E.setK(this.sc); await wait(.3); await this.dark(); this.hall(false, { n, z: IN + .15 });
  }
  key() { return this.lied ? 'calling' : super.key(); }

  // ---------- 受話器の手 ----------
  phone(dt) {
    const { E } = this, { G, S, act } = E, held = this.F('phone') === 'held', c = this.real, dc = c ? Math.hypot(PX - G.x, c.z - G.z) : 99;
    if (c && !c.done && dc < 3) { if (!this.t4p7 && !S.talking) { this.t4p7 = 1; this.voice('4p7', E.pan(PX, c.z), .9); } this.nt = (this.nt || 0) - dt; if (this.nt < 0) { if (held) { this.nt = .45 + rnd() * .8; S.shot('knob1', .16 / (1 + dc * .5), { rate: 2.1 + rnd() * .5, pan: E.pan(PX, c.z), wet: .3 }); } else { this.nt = 2.0; tingSnd(S, .9 / (1 + dc * .35), E.pan(PX, c.z)); } } }
    const n = this.cl.find(c => !c.done && Math.abs(c.z - G.z) < .62 && G.x < .55 && !this.rows.some(r => Math.abs(G.z - r.z) < ZH + .02)); this.cn = n || (this.pd ? this.cn : null);
    if (this.pd && (E.T.up4 || !this.cn)) { this.pd = false; }
    if (n && this.ph === 'net') act([['手をはがす', () => { this.pd = true; this.pc = n; this.ph = 'pull'; G.lock = true; this.grab = 0; G.focus = V(PX, PY, n.z); E.PN.goal(null); if (!this.told4) { this.told4 = 1; E.tip('押したまま、はなさない', 3); } S.shot('man2', .35, { wet: .1 }); clothSnd(S, .5, -.3); const off = () => { this.pd = false; removeEventListener('pointerup', off); removeEventListener('pointercancel', off); }; addEventListener('pointerup', off); addEventListener('pointercancel', off); }, true]]); else if (this.ph === 'net') act([]);
    if (this.ph !== 'pull') { this.pull = Math.max(0, this.pull - dt * .6); this.grab = Math.max(0, this.grab - dt * 1.2); if (this.pc) this.pc.open = this.pull; return; }
    const p = this.pc; this.fov = 46; this.grab = Math.min(1, this.grab + dt / 3.0 * (.4 + .6 * E.ease)); G.sus = this.grab * .95; G.shake = Math.max(G.shake, this.pull * .12);
    if (this.pd) { this.pull = Math.min(1, this.pull + dt / 2); const f = Math.floor(this.pull * 5); if (f !== this.pf) { this.pf = f; S.shot('knob1', .4, { rate: .8 + f * .1, wet: .1 }); clothSnd(S, .3, -.4); } } else { this.pull = Math.max(0, this.pull - dt * 1.1); if (this.pull <= 0 || !this.pd && this.grab < .9) { this.ph = 'net'; G.lock = false; G.focus = null; this.fov = 0; p.open = this.pull; return; } } p.open = this.pull;
    if (this.pull >= 1) { p.done = true; act([]); if (p.real) return this.win(p); S.snap(); G.bad = .4; p.empty = 1; this.fov = 0; return this.shove(); }
    if (this.grab >= 1) { this.fov = 0; return this.shove(); }
  }
  async win(c) {
    const { E } = this, { G, S, wait, until, cam, fadeTo } = E; this.ph = 'win'; E.newFlow(); G.lock = true; this.wc = c; this.w0 = G.t; this.lift = 0; this.dial = 0; this.mu = {}; this.mt = 1.2; G.sus = 0; this.grab = 0; const pz = c.z; G.focus = V(PX + .02, PY - .03, pz); this.fov = 36; this.ph4.g.visible = true; this.keepZ = G.z; const x0 = G.x, z0 = G.z, t0 = G.t; until(() => { const k = ss(G.t - t0, 0, 1.6); G.x = lerp(x0, -.12, k); G.z = lerp(z0, pz + .10, k); G.py = lerp(G.py, 1.42, k * .2); return k >= 1; });
    S.set('rainG', .12, .6); S.bed({ drone: .02, hum: .02, wind: 0 }, .6); await wait(.9); const vt = this.voice('4p8', -.3, 1.15); const t1 = G.t; until(() => { this.lift = ss(G.t - t1, .2, 1.6); return this.lift >= 1; }); await wait(vt + .4); this.fov = 27; G.focus = V(PX + .03, PY - .19, pz); await wait(.5);
    for (let i = 0; i < 3; i++) { const a = [2.2, 2.2, .75][i] + .9, T = .30 + a * .13, t2 = G.t; dialSnd(S, T, a, -.2); await until(() => { const u = G.t - t2; this.dial = u < T ? -a * ss(u, 0, T) : -a * (1 - clamp((u - T - .06) / (a * .26), 0, 1)); return u > T + .06 + a * .26; }); this.dial = 0; await wait(.16); }
    await wait(.55); for (let i = 0; i < 2; i++) { if (S.ctx) { const o = S.out(.35, .1, -.2); S.tone(o, S.t, .95, { f: 400, vol: .10, a: .02 }); S.tone(o, S.t, .95, { f: 416, vol: .08, a: .02 }); } await wait(1.7); }
    this.fov = 42; G.focus = V(PX + .1, PY + .20, pz); const n = S.line('警官', S.text('4s1'), { id: '4s1', tel: true }); E.cap('', S.text('4s1'), true); await wait((n || 2.4) + .15); E.cap(); await this.mouth(pz);
  }
  // 全部の音が消える。口の奥から、制服の手
  async mouth(pz) {
    const { E } = this, { G, S, W, wait, until, fadeTo } = E; S.hush(); for (const k of ['tvG', 'telN']) S.set(k, 0, .02); S.set('rainG', .035, .12); S.bed({ drone: .030, hum: .055, wind: 0 }, .12); this.mu = {}; this.mt = .05; this.hushed = true; this.ph = 'mouth'; this.mo = 0; this.jo = 0; G.sus = 0; const a0 = G.yaw, t0 = G.t; await wait(1.0); G.off = .30; await wait(.22);
    // 腕は、しずかに壁へもどっている。目の前に、顔
    this.net(false); this.A.list.forEach(a => { if (a.cl) a.on = false; }); this.ph4.g.visible = false; G.focus = null; G.z = this.mz = pz; G.x = 0; G.yaw = 0; G.pitch = 0; G.py = 1.50; this.fov = 47; this.four.close(V(0, 1.52, pz - .80)); this.flushAll(0); await wait(1.5); const t1 = G.t; until(() => { this.jo = ss(G.t - t1, 0, 2.0); return this.jo >= 1; }); await wait(1.5); const t2 = G.t; await until(() => { this.mo = clamp((G.t - t2) / 4.6, 0, 1); if (this.mo > .93) { G.fade = G.fadeTo = 0; return true; } return false; }); S.shot('man1', .5, { wet: 0, rate: .7 }); await wait(1.5); this.jh.on = false; this.hushed = false; this.four.close(null); this.finish();
  }
  winStep(dt) {
    const { E } = this, { G, cam } = E; if (this.ph !== 'mouth' || !this.four.at) return; this.four.jawTo = this.jo * (1 + .1 * this.mo); this.jh.on = this.mo > .05; const j = this.jh, m = this.four.mouth(V()), k = this.mo, e = ss(k, 0, 1), end = V(0, -.055, -.115).applyMatrix4(cam.matrixWorld), out = V(0, 0, 1); j.p[3].lerpVectors(m.clone().add(V(0, .004, -.17 + .05 * ss(k, 0, .12))), end, Math.pow(e, 1.15)); j.p[3].y += Math.sin(k * PI) * -.05 * ss(k, .2, .6) + .040 * (1 - ss(k, .22, .60)); j.p[3].x += Math.sin(k * 7) * .012 * (1 - k); j.p[0].copy(m).add(V(0, .03, -.55)); j.p[1].copy(m).add(V(0, .035, -.20)); j.p[2].lerpVectors(m.clone().add(V(0, .028, -.06)), j.p[3], .28); const w = ss(k, .30, .80); handQ(V(0, lerp(-.10, 1, w), lerp(1, .10, w)), V(0, lerp(-1, 0, w), lerp(.1, 1, w)), j.q); j.curl = k < .3 ? lerp(.16, .34, ss(k, .1, .3)) : lerp(.34, .06, ss(k, .34, .62)); j.w = lerp(.55, .92, ss(k, .1, .7)); j.hs = lerp(.62, 1.02, ss(k, .05, .6));
  }
  // 廊下が、手でうまる
  onLunge(k) { const { S, G } = this.E; const P = this.sc.play.push[5]; this.ph = 'lose'; this.fov = 0; G.focus = null; this.fl = 0; this.fk4 = k; this.nearSet(30); this.near.forEach((a, i) => { a.ra = 1.02 * Math.sqrt(1 - i / 30) + .04; a.an = i * 2.4; a.di = .50 - .006 * i + (i % 3) * .02; a.at = .8 * Math.pow(i / 30, 1.35); }); clothSnd(S, 1, 0); S.rise(2.6, .3); const n = this.voice(P.line, 0, 1.2); this.lungeT = Math.max(3.6, n + .9); for (let i = 0; i < 9; i++) S.shot('man' + (1 + i % 4), .5, { at: .25 + i * .22, wet: .2, pan: rnd() * 1.4 - .7 }); }
  fill(dt) { const { G } = this.E; this.fl = G.lt; this.pat = G.lt * .3; const T = this.lungeT * .80; this.near.forEach(a => { a.k = eo(clamp((G.lt - a.at * T) / .45, 0, 1)); a.on = a.k > 0; }); if (G.lt > T + .1) { G.fadeTo = 0; G.fk = 7; } }
  retry() { this.lungeT = 0; super.retry(); }

  // ---------- 腕をならべる ----------
  flushAll(dt) {
    const { E, A } = this, { G, cam } = E, t = G.t, y = this.cy || { st: 'stay', t: 0 }, e0 = y.st === 'move' ? clamp(y.t / this.mv, 0, 1) : 0, gx = this.grab ? cam.position : null; this.breathe = (this.breathe || 0) + dt;
    if (this.live) for (const r of this.rows) r.arms.forEach((a, k) => {
      const s = r.from[k]; let p = s.p, f = s.f, n = s.n, c = s.curl, rt = s.r, pole = s.pole, b = s.b, lift = 0, q = s; const st = (a.ph % 1) * .18, u = r.to ? clamp((e0 - st) / (1 - .18), 0, 1) : 0;
      if (u > 0) { let A1 = s, B1 = r.to[k], w = u; if (r.mid) { if (u < .5) { B1 = r.mid[k]; w = u * 2; } else { A1 = r.mid[k]; w = u * 2 - 1; } } w = w * w * (3 - 2 * w); const mx = (x, y) => x.map((v, i) => v + (y[i] - v) * w); p = mx(A1.p, B1.p); f = mx(A1.f, B1.f); n = mx(A1.n, B1.n); rt = mx(A1.r, B1.r); pole = mx(A1.pole, B1.pole); c = lerp(A1.curl, B1.curl, w); b = lerp(A1.b, B1.b, w); lift = Math.sin(u * PI); }
      const wv = Math.sin(t * .9 + a.ph), w2 = Math.sin(t * 1.7 + a.ph * 2.3), fl = s.fl ? .15 : 1; a.p[0].set(rt[0], rt[1], r.z - .30 - .18 * h1(k + r.i)); a.p[3].set(p[0] + wv * .012 * fl, p[1] + w2 * .012 * fl + lift * (s.fl ? .35 : .05), r.z + p[2] + lift * .16); const press = r.press ? Math.min(1, r.press / .85) : 0;
      if (press) { a.p[3].x = lerp(a.p[3].x, cam.position.x + (a.p[3].x - cam.position.x) * .8, press * .5); a.p[3].z += press * .06; }
      _f.set(f[0], f[1], f[2]); _n.set(n[0], n[1], n[2]); if (this.grab && Math.abs(r.z - G.z) < 2.3) { const kk = ss(this.grab, .05 + .3 * h1(k * 2 + r.i), 1), o = V(cam.position.x + .30 * Math.cos(a.ph * 2), cam.position.y - .16 + .22 * Math.sin(a.ph * 3), cam.position.z + Math.sign(r.z - G.z) * (.34 + .1 * h1(k))); a.p[3].lerp(o, kk * .92); _n.lerp(V(0, 0, Math.sign(G.z - r.z)), kk); _f.lerp(V(0, 1, 0), kk); } else if (r.z < G.z - 6) { } 
      _p.set(pole[0], pole[1], pole[2]).normalize(); Arms.bend(a, _p, b * (1 + .08 * wv), -.06 - .04 * w2); handQ(_f, _n, a.q); a.curl = clamp(c + .07 * w2 + lift * .35 - press * .1, 0, 1);
    });
    // すき間の明かり
    const lv = this.lv, w = width(lv.gap); this.rows.forEach((r, i) => { const g = this.gl[i], on = this.live && !['win', 'mouth', 'lose', 'cut'].includes(this.ph) && G.off <= 0 && !r.busy ? (y.st === 'warn' ? .55 : 1) : 0; g.k += (on - g.k) * (1 - Math.exp(-dt * (on ? 7 : 16))); g.b.visible = g.k > .01; g.b.position.x = r.s * (HALF - w * .5); g.b.scale.x = w * .92; const d = clamp(1 - Math.abs(r.z - G.z) / 9, .25, 1) * (E.calm ? 1 : .94 + .06 * Math.sin(t * 13 + i)); g.b.material.color.setRGB(.66 * g.k * d, .42 * g.k * d, .19 * g.k * d); });
    // 受話器のかたまり
    for (const c of this.cl || []) {
      const real = c.real && this.ph === 'win' && c === this.wc, tr = Math.sin(t * 31) * .0022 + Math.sin(t * 23) * .0016, lf = real ? this.lift : 0, o = real ? 1 : c.open || 0, bx = PX, by = PY + lf * .16 + tr, bz = c.z + lf * .02; const vis = this.live && (this.ph !== 'cut'); for (const k of ['low', 'top', 'b1', 'b2', 'c1', 'c2']) if (c[k]) c[k].on = vis;
      const F1 = V(1, .15, 0), up = V(0, 1, 0), dn = V(0, -1, 0); { const a = c.low; a.p[3].set(bx - .102, by - .046, bz); a.p[0].set(-1.30, PY - .50, c.z - .05); Arms.bend(a, V(.5, -.5, -.1), .04, .02); handQ(F1, up, a.q); a.curl = c.empty ? .1 : .98 + tr * 8; }
      { const a = c.top, h = ss(o, .0, 1), away = real ? ss(t - this.w0, 0, 1.2) : 0; a.p[3].set(bx - .098 - away * .30, PY + .066 + h * .05 + away * .75, c.z + .012 + h * .02 - away * .1); a.p[0].set(-1.04, 2.16, c.z - .20); Arms.bend(a, V(.45, 0, .7), .16, .06); handQ(V(1, -.10 + h * .5, 0), dn.clone().add(V(.25 * h, 0, 0)), a.q); a.curl = lerp(.97, .02, h) + tr * 5; }
      { const a = c.b1; a.p[3].set(bx - .10, PY - .235, c.z + .085); a.p[0].set(-1.05, .16, c.z + .28); Arms.bend(a, V(0, .3, .5), .08, .02); handQ(V(1, .1, 0), up, a.q); a.curl = .18; } { const a = c.b2; a.p[3].set(bx - .10, PY - .235, c.z - .085); a.p[0].set(-1.05, .16, c.z - .56); Arms.bend(a, V(0, .3, -.5), .08, .02); handQ(V(1, .1, 0), up, a.q); a.curl = .18; }
      if (c.c1) { const h = o; { const a = c.c1; a.p[3].set(bx - .085 - h * .2, PY - .09 - h * .06, c.z + .06 + h * .1); a.p[0].set(-1.05, .2, c.z + .3); Arms.bend(a, V(0, .4, .5), .14, .04); handQ(V(1, 0, -.2), V(0, -.35, -.95), a.q); a.curl = lerp(.55, .1, h); } { const a = c.c2; a.p[3].set(bx - .085 - h * .2, PY - .075 - h * .06, c.z - .065 - h * .1); a.p[0].set(-1.04, 2.16, c.z - .5); Arms.bend(a, V(.3, 0, -.6), .16, .04); handQ(V(1, -.1, .2), V(0, -.35, .95), a.q); a.curl = lerp(.55, .1, h); } }
      if (c.real && (this.F('phone') === 'held' || o > .35 || real)) { this.ph4.g.visible = vis; this.ph4.hand(bx, by, bz, c.z); this.ph4.dial.rotation.y = this.dial || 0; }
    }
    if (this.ph === 'win' && this.near[0]) { } if (this.ph === 'push') this.near.forEach(a => { if (a.on) this.nearPose(a, this.na, t); }); if (this.ph === 'lose') this.near.forEach(a => { if (a.on) this.nearPose(a, a.k, t, true); });
    A.clear = this.ph === 'net' || this.ph === 'push' ? .36 : 0; A.flush();
  }
  light(dt) {
    const { E } = this, { G, W, tl, flash, rim } = E, off = G.off > 0 ? 0 : 1, t = G.t, mo = this.ph === 'mouth' && !!this.four.at, lu = G.mode === 'lunge2'; G.dim = 1; this.shade(this.live && this.ph !== 'mouth'); E.hallLight(dt); const e = 1 - Math.exp(-dt * 20);
    // まん中の切れた蛍光灯のかわりに、腕を横から照らす
    const s = tl[2]; s.color.setHex(0xc2dccf); s.position.set(.1, 2.30, -7.35); s.target.position.set(0, .3, -7.0); s.angle = 1.2; s.distance = 7; s.intensity = 3.2 * W.tubes[1].k * off; const st = this.four.k; rim.color.setHex(0x9ab6c0); rim.position.set(.25, 2.05, BZ + 1.0); rim.distance = 5; rim.intensity = (this.ph === 'see' ? 2.0 : .9 + st * .7) * off;
    const c = this.real && !this.real.done || this.ph === 'win' ? this.real : null, d = c ? Math.hypot(PX - G.x, c.z - G.z) : 9, w = c ? (this.ph === 'win' ? 1.0 : this.F('phone') === 'held' ? .8 : .0) : 0; W.bulb.position.set(PX + .42, PY + .42, c ? c.z + .22 : -3.3); W.bulb.color.setHex(this.ph === 'win' ? 0xffd9a8 : 0xffbf80); this.bk = (this.bk || 0) + ((c ? w * clamp(1.6 - d * .3, 0, 1) : this.ph === 'walk' ? .5 : 0) - (this.bk || 0)) * (1 - Math.exp(-dt * 4)); if (!c) W.bulb.position.set(-1.0, 1.3, -3.35); W.bulb.distance = 2.6; W.bulb.intensity = this.bk * 1.7 * off;
    let f = this.ph === 'push' ? lerp(8, 1.7, this.na || 0) : this.ph === 'win' ? 1.6 : this.ph === 'pull' ? 4 : this.ph === 'lose' ? 1.5 : mo ? 0 : null; if (f != null) { this.fi = (this.fi == null ? flash.intensity : this.fi) + (f - (this.fi == null ? flash.intensity : this.fi)) * e; flash.intensity = this.fi * (mo ? 1 : off); } else this.fi = null; flash.shadow.intensity = this.ph === 'push' || lu ? .25 : 1;
    if (this.ph === 'push' || lu) { const c = E.cam.position; W.bulb.color.setHex(0xffe0bc); W.bulb.position.set(c.x - .12, c.y + .12, c.z + .05); W.bulb.distance = 1.6; W.bulb.intensity = .85 * (lu ? 1 : this.na || 0); }
    if (mo) { const h = this.four.at; for (const l of tl) l.intensity = 0; W.tubes.forEach(b => b.m.color.setRGB(.02, .02, .02)); W.amb.intensity = .05; const k = tl[0]; k.color.setHex(0xe8efe2); k.position.set(.34, 2.25, h.z + .55); k.target.position.set(0, 1.42, h.z); k.angle = .62; k.distance = 5; k.intensity = 6.5 * off; const q = tl[1]; q.color.setHex(0x9fb8c8); q.position.set(-.55, .8, h.z + .7); q.target.position.set(0, 1.45, h.z); q.angle = .6; q.distance = 4; q.intensity = 1.1 * off; rim.position.set(.5, 1.7, h.z - .5); rim.intensity = .5; W.bulb.intensity = 0; }
  }
  camera(dt, aspect) { }
  music() { super.music(); if (this.hushed) { const { S } = this.E; S.set('rainG', .035, .1); } }
  film() { return import('./ch4cine.js').then(m => m.loadCh4Cine(this.E, this)); }
  dispose() { if (!this.c && this.filmP) this.filmP.then(c => c && c.dispose()); super.dispose(); const { trash } = this.E; this.A.dispose(); for (const p of this.ps) trash(p.root); if (this.four.y) trash(this.four.y.root); trash(this.g); this.gT.dispose(); this.bunT.dispose(); for (const k of ['map', 'normalMap', 'roughnessMap']) this.jm[k].dispose(); this.E.W.doors['407'].rotation.y = this.E.W.doors['406'].rotation.y = 0; this.E.W.trike.position.set(.62, 0, -11.2); this.E.W.bulb.color.setHex(0xffa550); this.E.W.bulb.distance = 3.4; this.E.rim.distance = 5; }
}
const _f = V(), _n = V(), _p = V();
