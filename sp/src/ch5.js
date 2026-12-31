// 第五章「こないひと」。何も来ない。来なかったのは、自分
import * as THREE from '../lib/three.module.js';
import { Chapter } from './chap.js';
import { loadPerson } from './person.js';
import { canvasTex, L, R } from './tex.js';
import { HW } from './world.js';
import { buildHall5, D1, GAP, FIRST } from './hall5.js';
import { style, choose5 } from './ui5.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ss = THREE.MathUtils.smoothstep, PI = Math.PI;
const cv = (w = 768, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// 帽子だけを別の材質に分ける（頭の絵と同じ材質に入っているため、つながりで見分ける）
export function splitCap(p) {
  const g = p.mesh.geometry, P = g.attributes.position, ix = g.index.array, q = g.groups[0], par = new Int32Array(P.count).map((_, i) => i), key = new Map(), f = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }, w = new Int32Array(P.count);
  for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 1e5) + '_' + Math.round(P.getY(i) * 1e5) + '_' + Math.round(P.getZ(i) * 1e5); if (!key.has(k)) key.set(k, i); w[i] = key.get(k); }
  for (let i = q.start; i < q.start + q.count; i += 3) { const a = f(w[ix[i]]), b = f(w[ix[i + 1]]), c = f(w[ix[i + 2]]); par[a] = b; par[f(b)] = f(c); }
  const lo = {}, hi = {}; for (let i = q.start; i < q.start + q.count; i++) { const r = f(w[ix[i]]), y = P.getY(ix[i]); lo[r] = Math.min(lo[r] ?? 9, y); hi[r] = Math.max(hi[r] ?? -9, y); }
  const A = [], C = []; for (let i = q.start; i < q.start + q.count; i += 3) { const r = f(w[ix[i]]); (lo[r] > 1.67 && hi[r] > 1.72 ? C : A).push(ix[i], ix[i + 1], ix[i + 2]); }
  ix.set(A, q.start); ix.set(C, q.start + A.length); g.index.needsUpdate = true; q.count = A.length; const cap = p.mats[0].clone(); cap.onBeforeCompile = () => {}; g.addGroup(q.start + A.length, C.length, 3); p.mesh.material = [p.mats[0], p.mats[1], p.mats[1], cap];
  // 帽子の下の髪
  const col = new Float32Array(P.count * 3).fill(1), N = (x, y) => { const v = Math.sin(x * 971 + y * 1543) * 43758.5; return v - Math.floor(v); }; for (const i of new Set(A)) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = 1.752 - .034 * Math.min(1, Math.max(0, (.055 - z) / .07)) - Math.max(0, Math.abs(x) - .05) * .5, k = Math.min(1, Math.max(0, (y - h) / .010 + (N(x, z) - .5) * .9)); col[i * 3] = 1 - .955 * k; col[i * 3 + 1] = 1 - .960 * k; col[i * 3 + 2] = 1 - .962 * k; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); p.mats[0].vertexColors = true; return cap;
}
export default class Ch5 extends Chapter {
  async load(on) {
    const { E } = this, { scene, env } = E; style(); E.S.more(['v/room']); const me = this.me = await loadPerson('./asset/junsa/', { aniso: 6, onProgress: v => on(v * .9) }); scene.add(me.root); me.root.visible = false;
    for (const m of me.mats) { m.envMap = env(); m.envMapIntensity = .5; } this.cap = splitCap(me); me.play('idle', .01);
    this.H = buildHall5(E, me); this.crayon(); this.art(); this.paper(); this.lies = 0; this.bk = 0; this.sk = 1; this.zk = 0;
    this.show(true); E.cam.position.set(0, 1.5, -14); E.cam.rotation.set(0, 0, 0); E.cam.updateMatrixWorld(); me.root.visible = true; me.place(0, -17); me.update(.01); this.H.face.visible = true; E.renderer.compile(scene, E.cam); this.H.face.visible = false; this.hideAll();
  }
  // 机の鉛筆を、黒いクレヨンに持ちかえる
  crayon() {
    const { D } = this.E, p = D.pen; this.old = p.children.slice(); const c = this.cry = new THREE.Group(), b = L(0x0b0b0c, { roughness: .55 }), w = L(0x1c1b1b, { roughness: .9 }), add = (r0, r1, h, m, y) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 14), m); q.position.y = y; q.castShadow = true; c.add(q); }; add(.0062, .0062, .062, w, .050); add(.0056, .0056, .008, b, .085); add(.0056, .0016, .016, b, .008); add(.0056, .0056, .006, b, .018); p.add(c); c.visible = false;
  }
  pen(on) { this.cry.visible = on; this.old.forEach(o => { o.visible = !on; }); }
  // 紙の下絵：顔のない人。ぬる所は顔だけ
  art() {
    const { D, scene } = this.E, me = this.me, h = V(), HX = 384, HY = 330, RX = 92, RY = 116; me.root.position.set(0, 0, 0); me.root.rotation.y = 0; me.look = null; me.update(.0001); me.headPos(h);
    const src = D.pc.snap(me.root, me.mats, c => { c.fov = 22; c.position.set(0, h.y - .10, 2.15); c.lookAt(0, h.y - .10, 0); }, 7); scene.add(me.root); me.root.visible = false;
    // 顔の中身だけを消して、輪郭の線を残す
    const base = cv(), g = base.getContext('2d'); g.drawImage(src, 0, 0); const cx = 384, cy = 268, w = 74;
    g.save(); g.globalCompositeOperation = 'destination-out'; g.translate(cx, cy + 14); g.scale(w * .94, w * 1.34); const k = g.createRadialGradient(0, 0, .84, 0, 0, 1); k.addColorStop(0, '#000'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(-1, -1, 2, 2); g.restore();
    const bl = cv(), b = bl.getContext('2d'); b.lineCap = b.lineJoin = 'round'; for (let i = 0; i < 13; i++) { const v = Math.floor(R(3, 17)), an = [.5, 2.2, 1.3, .1, 2.7, .8, 1.8][i % 7] + R(-.16, .16), c = Math.cos(an), q = Math.sin(an); b.strokeStyle = `rgba(${v},${v},${v + 2},${R(.80, .98)})`; b.lineWidth = R(5, 9); b.beginPath(); let x0, y0; for (let u = -R(.80, .98), k = 1; u <= .95; u += R(.035, .095), k = -k) { const l = Math.sqrt(Math.max(.03, 1 - u * u)) * R(.72, i % 4 ? 1.12 : 1.34) * k, uu = u + R(-.05, .05), x = cx + (l * c - uu * q) * w * 1.02, y = cy + 14 + (l * q + uu * c) * w * 1.36; if (x0 == null) b.moveTo(x, y); else b.quadraticCurveTo((x0 + x) / 2 + R(-7, 7), (y0 + y) / 2 + R(-7, 7), x, y); x0 = x; y0 = y; } b.stroke(); } b.globalCompositeOperation = 'destination-out'; b.lineCap = 'butt'; for (let i = 0; i < 420; i++) { const an = R(.3, 2.4), x = cx + R(-1.1, 1.1) * w, y = cy + 14 + R(-1.4, 1.4) * w, l = R(4, 26); b.strokeStyle = `rgba(0,0,0,${R(.08, .42)})`; b.lineWidth = R(.6, 1.7); b.beginPath(); b.moveTo(x, y); b.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); b.stroke(); }
    this.spec = { base, P: { black: { black: bl } }, reg: { black: [[cx, cy + 14, w * 1.04, w * 1.42]] }, thumb: { black: [cx, cy, 330] } }; D.target = '　　　　'; D.bg = D.form(); D.use(this.spec);
  }
  // 403号室の扉にはってある、似顔絵作成票
  paper() { const c = this.pcv = cv(768, 1024), t = this.pT = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .9 }); this.ps = new THREE.Mesh(new THREE.PlaneGeometry(.27, .36), m); this.ps.position.set(.041, 1.42, -.425); this.ps.rotation.set(0, PI / 2, .012); this.ps.receiveShadow = true; this.H.d403.d.add(this.ps); this.tapeM = new THREE.MeshStandardMaterial({ color: 0xb9ae86, transparent: true, opacity: .7, roughness: .3 }); this.tape = new THREE.Mesh(new THREE.PlaneGeometry(.07, .022), this.tapeM); this.tape.position.set(.043, 1.598, -.425); this.tape.rotation.set(0, PI / 2, .05); this.H.d403.d.add(this.tape); }
  sheet(k = 0) { const g = this.pcv.getContext('2d'); g.drawImage(this.E.D.cv, 0, 0); this.sign2(g, k); this.pT.needsUpdate = true; }
  sign2(g, k = 1) { if (k <= 0) return; g.save(); g.strokeStyle = 'rgba(16,16,22,.93)'; g.lineCap = g.lineJoin = 'round'; const n = 90, X = 556, Y = 60, p = u => { const a = u * 15; return [X + u * 172 + Math.sin(a) * 9 * (1 - u * .5), Y - 3 + Math.sin(a * 1.31 + .6) * 13 * (1 - u * .72) + Math.sin(a * 2.7) * 4 + u * 5]; }; for (let i = 1; i <= n * k; i++) { const a = p((i - 1) / n), b = p(i / n); g.lineWidth = 2.4 + 1.5 * Math.sin(i * .9); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } g.restore(); }
  show(v) { const { W, scene } = this.E; this.H.g.visible = v; W.hall.visible = !v; W.room.visible = false; scene.background.set(0x05080b); }
  hideAll() { const { E, H } = this; this.show(false); this.me.root.visible = false; H.face.visible = false; H.win.on = false; H.win.before = H.win.after = null; E.pre = null; E.flash.intensity = 0; if (this.ask) { this.ask.remove(); this.ask = null; } E.$('stick').style.visibility = ''; if (this.raw) { E.T.onRaw = this.raw; this.raw = null; } if (this.end) this.end.hide(); }
  // 部屋の空気の音。声の間や、静かな所が、まったくの無音にならないように、うすく流しつづける
  room(v, tc = .6) { const { S } = this.E; if (!S.ctx) return; if (!this.rm && v && S.buf.room) { const s = S.ctx.createBufferSource(), g = S.gain(0); s.buffer = S.buf.room; s.loop = true; s.loopStart = .1; s.loopEnd = 12.1; s.connect(g); s.start(0, .1); this.rm = { s, g }; } if (this.rm) this.rm.g.gain.setTargetAtTime(v, S.t, tc); }
  desk() { super.desk(); this.pen(true); }

  // ---------- 聞き取り：黒いクレヨンで、ぬりつぶす ----------
  async intro(list) {
    const { E } = this, { G, D, S, wait, until, tip } = E; this.lies = 0;
    for (const k of list) {
      if (k[0] !== '>') { if (k === '5i5') { D.zoomTo = 1; S.rise(2.2, .2); await this.id(k, { low: true, t: 2.0 }); break; } await this.id(k, { nod: k === '5i4' ? 1 : 0 }); continue; }
      D.zoomTo = 1; await wait(.5); G.face.black = 'black'; D.begin('black', 'black'); G.mode = 'rub'; E.$('tip').classList.add('rub'); if (!this.rubbed) tip('指でこすって、ぬりつぶす', 30); this.rubbed = 1; const need = 1.29; let q = 0; await until(() => { const p = D.progress / need; if (p > .45 && q < 1) { q = 1; tip(''); S.set('tapeG', .15, .6); } if (p > .8 && q < 2) { q = 2; S.set('tapeG', 0, .8); } return p >= 1; }); G.mode = 'desk'; tip(''); wait(.6).then(() => E.$('tip').classList.remove('rub')); D.finish(); S.set('penG', .4, .03); await wait(.45); S.set('penG', 0, .06); D.rest(); await wait(1.5); S.set('tapeG', .4, .5); D.zoomTo = .2; await wait(.6);
    }
    await this.dark(); this.begin('hall');
  }

  // ---------- 廊下：何も来ない ----------
  begin(cp, again) { if (cp === 'room') return this.ending(); if (cp === 'sel') return this.ending(true); if (cp === 'bell') return this.bell(); cp === 'door' ? this.hall(true, true) : this.hall(again); }
  resume(cp) { this.pen(true); if (cp === 'end') cp = 'room'; this.begin(cp, true); }
  hall(again, done) {
    const { E, H } = this, { G, S, fadeTo } = E; this.hideAll(); this.show(true); this.save(done ? 'door' : 'hall'); H.reset(done ? 1 : 3); if (done) { H.zt = H.zf = D1 - GAP; } this.sheet(0); this.mode({ x: .10, z: done ? D1 - .5 : -14.1, low: -.62 }); this.ph = 'wait'; this.cur = 0; this.maxV = done ? 0 : .0001; this.mu = {}; this.fovT = this.fov = 60; this.fovR = 3; this.dimK = 1; this.open = 0; this.sk = 1; H.d403.d.rotation.y = 0;
    S.set('rainG', done ? .16 : .5, 1.2); S.set('waterG', 0); S.set('tvG', 0); S.bed({ drone: 0, hum: .045, wind: .02 }); this.room(1); fadeTo(1, 1.4); this.flow(again, done);
  }
  async flow(again, done) {
    const { E, H, sc } = this, { G, S, wait, until, $ } = E, q = again ? .38 : 1, W0 = G.t, at = async s => { await until(() => G.t - W0 >= s * q); }; H.doors.forEach((d, i) => { d.lit = d.litTo = d.feet = d.feetTo = 0; d.eye = d.eyeTo = done ? 0 : .5; });
    if (!done) {
      if (!again) $('stick').style.visibility = 'hidden'; await at(9); this.blink = .5; S.flick(); await at(16); E.whisper(S.text('5s1'), .3); await at(22); this.blink = 1.4; S.flick(); await at(25); E.whisper(S.text('5s2'), -.3); await at(31); E.whisper(S.text('5s3'), 0); this.pre(); await wait(1.4); $('stick').style.visibility = ''; this.maxV = 0; E.PN.goal('walk5', 9);
      for (let i = 0; i < 3; i++) await this.question(sc.play.ask[i], i);
      this.save('door');
    }
    this.pre(); this.ph = 'win'; if (done) wait(1.2).then(() => E.PN.goal('walk5', 6)); H.win.on = true; this.mirror(); await until(() => Math.abs(G.z - (H.zf + H.wz)) < .60 || G.z < H.zf + H.wz); await this.peak(); this.ph = 'door'; await this.sign();
  }
  // 404号室の前で、一つ聞かれる
  async question(a, n) {
    const { E, H } = this, { G, S, wait, until } = E; let left = a.a.slice();
    for (;;) {
      const d = H.doors[this.cur]; d.eyeTo = 1; await until(() => Math.abs(G.z - d.z) < 4.2 || G.z < d.z); d.litTo = 1; await until(() => Math.abs(G.z - d.z) < 2.0 || G.z < d.z); d.feetTo = 1; S.shot('shoe' + (1 + n), .30, { wet: .6, pan: -.6 }); await until(() => Math.abs(G.z - d.z) < .62 || G.z < d.z);
      G.lock = true; G.focus = V(-HW, 1.50, d.z); const x0 = G.x, z0 = G.z, t0 = G.t; until(() => { const k = ss(G.t - t0, 0, 1.0); G.x = lerp(x0, .22, k); G.z = lerp(z0, d.z, k); return k >= 1; }); await wait(.9); d.eyeTo = 0; await wait(.7); this.fovT = 46; this.fovR = 1.2;
      await this.id(a.q, { low: true, gap: .1, vol: .9 }); await wait(.25);
      const c = await this.pickOne(S.text(a.q), left.slice().sort(() => Math.random() - .5)); await this.id(c.line, { low: true, gap: .35 }); // 目を落とすと、扉の下のすき間に、立っている足の影
      { const f = G.focus = V(-HW, 1.50, d.z), t1 = G.t; until(() => { const k = ss(G.t - t1, 0, 1.3); f.y = lerp(1.50, .02, k); f.x = lerp(-HW, -HW + .34, k); return k >= 1; }); } this.fovT = 50; this.fovR = 1.4; await wait(c.v === 'lie' ? 1.5 : 1.3); await this.id(c.reply, { low: true, gap: .3 }); if (c.v === 'lie') { d.feetTo = 0; await wait(.7); } else await wait(.5); G.focus = V(.06, 1.42, G.z - 9);
      if (c.v === 'true') { d.litTo = d.feetTo = 0; S.breath(false, .5, -.3); await wait(.5); this.shrink(); await wait(1.9); this.cur++; this.calm = (this.calm || 0) + 1; S.set('rainG', [.5, .38, .26, .14][n + 1], 1.5); this.free(); return; }
      left = left.filter(q => q !== c); this.lies++; await wait(.35); this.stretch(); await wait(.35); d.litTo = d.feetTo = 0; await wait(2.5); this.cur++; this.free();
    }
  }
  free() { const { G } = this.E; G.focus = null; G.lock = false; this.fovT = 60; this.fovR = 1.6; }
  pickOne(q, list) { return new Promise(r => { const { E } = this; this.ask = choose5(E, q, list.map(c => E.S.text(c.line)), i => { this.ask = null; r(list[i]); }); }); }
  stretch() { // 廊下がのびる
    const { E, H } = this, { G, S } = E, i = this.cur; H.split(i); H.slide(i + 1, -GAP); this.fovT = 84; this.fovR = 1.5; E.wait(1.7).then(() => { this.fovR = .9; this.fovT = 60; }); G.shake = .22; this.blink = .5; S.far('scrape', { vol: .9, lp: 700, wet: .8, rate: .42 }); S.creak(.8, -.3); if (S.ctx) { const o = S.out(1, .6), t = S.t; S.tone(o, t, 2.6, { f: 52, f2: 31, vol: .55, a: .15 }); S.noise(o, t, 2.4, { type: 'lowpass', f: 160, f2: 520, vol: .40, a: .3 }); } E.wait(2.0).then(() => S.shot('door', .5, { off: 1.0, wet: .8 }));
  }
  shrink() { // 廊下が縮む
    const { E, H } = this, { S } = E; H.slide(this.cur, FIRST - GAP); this.fovT = 47; this.fovR = 1.3; E.wait(1.5).then(() => { this.fovR = 1.2; this.fovT = 60; }); S.far('scrape', { vol: .30, lp: 420, wet: .8, rate: .6 }); if (S.ctx) S.tone(S.out(1, .6), S.t, 2.2, { f: 38, f2: 62, vol: .34, a: .3 });
  }

  // ---------- 窓：自分の顔が、さっきぬった黒い顔 ----------
  mirror() { const { E, H, me } = this, { scene, cam, G } = E; me.play('idle', .01, .6); me.look = null; this.cap.visible = false; me.mats[0].color.setHex(0xffffff); const [hd, bd] = me.mats; H.win.before = () => { me.root.visible = true; H.face.visible = true; const k = this.sk; hd.color.setRGB(.07 + .9 * k, .07 + .84 * k, .07 + .80 * k); bd.color.setHex(0x2a2e33); this.cap.visible = false; }; H.win.after = () => { me.root.visible = false; H.face.visible = false; hd.color.setHex(0xffffff); bd.color.setHex(0xffffff); }; E.pre = r => { if (Math.abs(G.z - (H.zf + H.wz)) < 4.5) H.win.render(r, scene, cam); }; }
  self(dt) { const { G } = this.E, me = this.me, H = this.H, s = Math.sin(G.yaw), c = Math.cos(G.yaw); me.place(G.x + s * .10, G.z + c * .10, G.yaw + PI, -.075); me.update(dt); const h = me.headPos(this.hv || (this.hv = V())); H.face.position.set(h.x - s * .145, h.y - .012, h.z - c * .145); H.face.rotation.y = G.yaw + PI; }
  async peak() {
    const { E, H } = this, { G, S, T, wait, until } = E, wz = H.zf + H.wz, x0 = G.x, z0 = G.z, t0 = G.t; G.lock = true; G.focus = V(-HW, 1.50, wz); S.set('rainG', .03, .25); S.bed({ drone: 0, hum: .02, wind: 0 }, .3); until(() => { const k = ss(G.t - t0, 0, 1.6); G.x = lerp(x0, -.14, k); G.z = lerp(z0, wz, k); return k >= 1; }); this.fovT = 44; this.fovR = 1.5; await wait(.35); S.hit(.45); G.bad = .35; await wait(1.9); E.PN.goal('win5', 9);
    // こすると、一本ずつはがれる。こすらなくても、近づくとはがれていく
    let sw = 0, last = G.t, n = 0; this.raw = T.onRaw; let px = null; T.onRaw = e => { if (px) sw += Math.hypot(e.clientX - px[0], e.clientY - px[1]); px = [e.clientX, e.clientY]; if (this.raw) this.raw(e); };
    const t1 = G.t, xa = G.x; await until(() => { const N = H.strokes.length; G.x = lerp(xa, -.44, ss(n / N, 0, 1) * .8 + ss(G.t - t1, 0, 14) * .2); let go = 0; while (sw > 46 && n + go < N) { sw -= 46; go++; } if (G.t - last > (G.t - t1 < 4 ? 2.6 : .62)) go = Math.max(go, 1); if (go) { last = G.t; for (; go > 0 && n < N; go--) { H.strip(N - 1 - n++); } S.shot('paper', .10 + Math.random() * .08, { rate: 1.5 + Math.random() * .7, wet: .2 }); } this.sk = 1 - .72 * n / N; S.set('penG', sw > 4 && G.t - last < .2 ? .12 : 0, .06); return n >= N; });
    T.onRaw = this.raw; this.raw = null; S.set('penG', 0, .1); await wait(1.0); const t2 = G.t; await until(() => { const k = ss(G.t - t2, 0, 2.0); this.sk = .28 * (1 - k); return k >= 1; }); await wait(1.5); this.free(); this.fovT = 60; E.PN.goal('sign5', 8);
  }

  // ---------- 作成票に、自分の名前を書く ----------
  async sign() {
    const { E, H } = this, { G, S, wait, until, act, fadeTo } = E, z4 = () => H.zf; await new Promise(r => { this.btn = ['名前を書く', () => Math.abs(G.z - z4()) < .85, r]; }); this.btn = null; act([]); E.PN.goal(null); G.lock = true; H.win.on = false; E.pre = null; const x0 = G.x, z0 = G.z, t0 = G.t, tz = z4() - .06, y0 = G.py; G.focus = V(-HW, 1.545, z4() - .088); this.fovT = 25; this.fovR = 1.6; await until(() => { const k = ss(G.t - t0, 0, 1.8); G.x = lerp(x0, -.42, k); G.z = lerp(z0, tz, k); return k >= 1; }); await wait(.7);
    const t1 = G.t; S.set('penG', .10, .03); await until(() => { const k = clamp((G.t - t1) / 2.1, 0, 1); this.sheet(k); S.set('penG', k < 1 ? .05 + .07 * Math.abs(Math.sin(G.t * 11)) : 0, .03); return k >= 1; }); S.set('penG', 0, .05); this.signed = 1; await wait(1.3);
    await this.toBell(2.2); await wait(1.0); this.save('bell'); fadeTo(0, 2.2); await wait(1.5); await E.story(5, () => this.cinema()); this.bell();
  }
  async toBell(T) { const { E, H } = this, { G, until } = E, x0 = G.x, z0 = G.z, t0 = G.t, zb = H.zf + .64; G.focus = V(-HW, 1.33, zb); this.fovT = 27; this.fovR = 1.3; await until(() => { const k = T ? ss(G.t - t0, 0, T) : 1; G.x = lerp(x0, -.40, k); G.z = lerp(z0, zb - .02, k); G.py = lerp(1.56, 1.46, k); return k >= 1; }); }
  async bell() { // 映像のあと。自分で、呼び鈴を押す
    const { E, H } = this, { G, S, fadeTo, wait, until, act } = E; this.hideAll(); this.show(true); this.save('bell'); H.reset(1); H.zt = H.zf = D1 - GAP; H.far.position.z = H.zf; H.d403.d.rotation.y = 0; this.sheet(1); this.mode({ x: -.40, z: H.zf + .62, low: -.5, lock: true, yaw: PI / 2 }); G.lock = true; this.ph = 'bell'; this.mu = {}; this.fov = this.fovT = 27; G.fov = 27; this.dimK = .8; this.open = 0; S.set('rainG', .18, .6); S.set('tapeG', 0); S.bed({ drone: 0, hum: .03, wind: .01 }); this.room(1.2); await this.toBell(0); fadeTo(1, 1.3); this.pre2(); await wait(2.4);
    await new Promise(r => { this.btn = ['呼び鈴を押す', () => true, r]; }); this.btn = null; act([]); S.button(); H.d403.lm.color.setRGB(3.2, 1.8, .8); await wait(.12); S.bell(.6, 0); await wait(.5); H.d403.lm.color.setHex(0xff7a30); S.set('rainG', .02, .9); S.bed({ drone: 0, hum: .008, wind: 0 }, .8); await wait(3.4);
    // 扉があく
    const x0 = G.x, z0 = G.z, t0 = G.t; this.fovT = 52; this.fovR = 1.1; G.focus = V(-HW, 1.35, H.zf); until(() => { const k = ss(G.t - t0, 0, 2.2); G.x = lerp(x0, .30, k); G.z = lerp(z0, H.zf - .02, k); G.py = lerp(1.46, 1.56, k); return k >= 1; }); await wait(1.6); S.shot('knob1', .7, { wet: .4 }); await wait(.8); S.creak(.9, -.1); const t1 = G.t; await until(() => { const k = ss(G.t - t1, 0, 2.6); this.open = k; H.d403.d.rotation.y = -1.45 * k; H.d403.void.material.color.setRGB(.62 * k, .43 * k, .22 * k); return k >= 1; }); fadeTo(0, 1.6); await wait(2.0); this.ending();
  }
  pre2() { return this.endP || (this.endP = import('./end5.js').then(m => m.loadEnding(this.E, this)).then(e => (this.end = e))); }
  async ending(sel) { this.E.newFlow(); this.hideAll(); this.save(sel ? 'sel' : 'room'); this.E.fadeTo(0, 9); this.mode({ lock: true }); this.E.G.lock = true; this.ph = 'room'; const e = await this.pre2(); this.hideAll(); this.mu = {}; e.run(sel); }
  // 結末「しまう」：窓に写った自分の顔が、また黒くぬられていく
  async black() {
    const { E, H, me } = this, { G, S, fadeTo, wait, until } = E, f = G.flow; this.hideAll(); this.show(true); H.reset(1); H.zt = H.zf = D1 - GAP; H.far.position.z = H.zf; H.d403.d.rotation.y = 0; this.sheet(1); const wz = H.zf + H.wz; this.mode({ x: -.40, z: wz, low: -.5, lock: true, yaw: PI / 2 }); E.$('hud').hidden = true; G.lock = true; this.ph = 'win'; this.mu = {}; this.fov = this.fovT = 44; G.fov = 44; this.fovR = 1; this.dimK = .9; this.open = 0; this.cap.visible = false; this.sk = 0; G.focus = V(-HW, 1.50, wz); G.yaw = PI / 2; const N = H.strokes.length; for (let i = 0; i < N; i++) H.back(i, 0); this.mirror(); H.win.on = true; S.set('rainG', .16, .5); S.bed({ drone: .02, hum: .03, wind: .01 }); this.room(1); fadeTo(1, 1.1); await wait(2.8);
    for (let i = 0; i < N; i++) { const T = i < 3 ? .55 : i < 8 ? .30 : .17, t0 = G.t; S.set('penG', .18 + .02 * i, .03); await until(() => { const k = Math.min(1, (G.t - t0) / T); H.back(i, k); this.sk = .55 * (i + k) / N; return k >= 1; }); S.set('penG', 0, .04); await wait(i < 3 ? .55 : i < 8 ? .16 : .03); }
    await wait(1.4); S.flick(); G.off = 9; this.dimK = 0; S.set('rainG', .03, .2); await wait(1.3); E.whisper(S.text('5s1'), 0); await wait(3.2); fadeTo(0, 6); await wait(.9); H.win.on = false; E.pre = null; G.off = 0; this.dimK = 1;
  }

  bound() { const { G } = this.E; G.x = clamp(G.x, -.80, .80); G.z = clamp(G.z, this.H.zf - 1.7, 1.0); }
  step(dt) {
    const { E, H } = this, { G, act } = E; this.blink = Math.max(0, (this.blink || 0) - dt); if (this.fovT) this.fov += (this.fovT - this.fov) * (1 - Math.exp(-dt * this.fovR)); if (this.ph === 'room') { if (this.end) this.end.step(dt); return; } H.update(dt, G); if (H.win.on) this.self(dt); if (this.btn) { const [n, ok, r] = this.btn; act(ok() ? [[n, () => { act([]); this.btn = null; r(); }, true]] : []); } if (H.sp > .3) { G.shake = Math.max(G.shake, .05); }
  }
  light(dt) {
    const { E, H } = this, { G, W, tl, flash, rim, S } = E; if (this.ph === 'room') return this.end && this.end.light(dt); const e = 1 - Math.exp(-dt * 26), bl = this.blink > 0 && E.calm ? .5 : this.blink > 0 && Math.sin(G.t * 47) * Math.sin(G.t * 29) > -.2 ? .06 : 1, off = G.off > 0 ? 0 : 1; for (const s of tl) s.intensity = 0;
    H.tubes.forEach((t, i) => { const on = t.z < G.z + 2.4 && t.z > G.z - 6.4 && t.z > H.zf + 1.6; if (on && !t.on && this.ph !== 'wait' && !E.calm) { t.d = .34; S.flick(); } t.on = on; t.d = Math.max(0, (t.d || 0) - dt); const w = on ? (t.d > 0 ? (Math.random() < .5 ? .1 : .8) : 1) * (Math.random() < .02 && !E.calm ? .6 : 1) * bl * off : 0; t.k += (w - t.k) * e; t.m.color.setRGB(1.55 * t.k + .02, 1.85 * t.k + .03, 1.6 * t.k + .02); if (t.k > .01) { const s = tl[i % 2]; s.color.setHex(0xd4ecdc); s.position.set(.1, 2.34, t.z); s.target.position.set(0, 0, t.z + .3); s.angle = 1.12; s.distance = 8; s.penumbra = .8; s.decay = .9; s.intensity = 5.0 * t.k * (this.dimK || 1); } });
    { const s = tl[2], k = (Math.random() < .04 && !E.calm ? .7 : 1) * (this.ph === 'wait' ? .8 : 1); H.endM.color.setRGB(1.7 * k, 1.75 * k, 1.35 * k); s.color.setHex(0xe8ecc8); if (!this.dimK) H.endM.color.setRGB(.02, .02, .02); s.position.set(.1, 2.34, H.zf + .35); s.target.position.set(-.1, 0, H.zf + .2); s.angle = 1.15; s.distance = 8; s.penumbra = .8; s.decay = .9; s.intensity = 4.6 * k * (this.dimK ? 1 : 0); }
    W.amb.color.setHex(0x6a8494); W.amb.intensity = .17; const d = H.doors[this.cur]; if (this.ph === 'win' && this.H.win.on && G.lock) { rim.color.setHex(0xb8d0d8); { const k = this.sk; rim.position.set(G.x - lerp(.34, .52, k), lerp(1.86, 1.92, k), G.z - lerp(.34, .42, k)); rim.intensity = lerp(3.0, 2.6, k); } } else if (this.open) { rim.color.setHex(0xffc27a); rim.position.set(-.95, 1.5, H.zf); rim.intensity = 2.2 * this.open; } else if (this.ph === 'bell') { rim.color.setHex(0xe8dcb8); rim.position.set(-.45, 1.75, H.zf + .95); rim.intensity = 1.0; } else if (d) { rim.color.setHex(0xffa850); rim.position.set(-.70, .10, d.z); rim.intensity = .5 * d.lit; } else rim.intensity = 0;
    flash.shadow.intensity = 1; const f = this.ph === 'bell' ? 0 : this.btn == null && G.lock && this.ph === 'door' ? 1.0 : this.ph === 'win' && G.lock ? .5 : 6.2; flash.intensity += (f * off - flash.intensity) * (1 - Math.exp(-dt * 7));
  }
  camera(dt, aspect) { if (this.ph === 'room' && this.end) this.end.camera(dt, aspect); }
  film() { return import('./ch5cine.js').then(m => m.loadCh5Cine(this.E, this)); }
  dispose() { const { E } = this, { D, trash } = E; if (!this.end && this.endP) this.endP.then(() => this.end && this.end.dispose()); super.dispose(); if (this.rm) { try { this.rm.s.stop(); } catch (e) {} this.rm = null; } this.pen(false); D.pen.remove(this.cry); trash(this.cry); D.witness = D.author = null; if (this.end) this.end.dispose(); this.H.dispose(); trash(this.me.root); this.cap.dispose(); this.ps.geometry.dispose(); this.ps.material.dispose(); this.pT.dispose(); this.tape.geometry.dispose(); this.tapeM.dispose(); }
}
