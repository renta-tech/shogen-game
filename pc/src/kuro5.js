// 五章の人。顔を黒くぬられた、来ない人。中身は、当直の警官＝わたし。
// 夜1: 近づくと同じだけさがり、離れると同じだけついてくる。夜2: 言いわけのたびに、うしろで一歩ぶん近くなる
import { THREE, R } from './mats.js';
import { loadPerson } from './person.js';
import { Foe } from './foe.js';
import { Y, floorOf, Z1, PI } from './level.js';
import { cv } from './film.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, q0 = new THREE.Quaternion(), v0 = V(), v1 = V();
// 帽子だけを、別の材質に分ける。帽子の下には、短い髪を塗る
export function splitCap(p) {
  const g = p.mesh.geometry, P = g.attributes.position, ix = g.index.array, q = g.groups[0], par = new Int32Array(P.count).map((_, i) => i), key = new Map(), f = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }, w = new Int32Array(P.count);
  for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 1e5) + '_' + Math.round(P.getY(i) * 1e5) + '_' + Math.round(P.getZ(i) * 1e5); if (!key.has(k)) key.set(k, i); w[i] = key.get(k); }
  for (let i = q.start; i < q.start + q.count; i += 3) { const a = f(w[ix[i]]), b = f(w[ix[i + 1]]), c = f(w[ix[i + 2]]); par[a] = b; par[f(b)] = f(c); }
  const lo = {}, hi = {}; for (let i = q.start; i < q.start + q.count; i++) { const r = f(w[ix[i]]), y = P.getY(ix[i]); lo[r] = Math.min(lo[r] ?? 9, y); hi[r] = Math.max(hi[r] ?? -9, y); }
  const A = [], C = []; for (let i = q.start; i < q.start + q.count; i += 3) { const r = f(w[ix[i]]); (lo[r] > 1.67 && hi[r] > 1.72 ? C : A).push(ix[i], ix[i + 1], ix[i + 2]); }
  ix.set(A, q.start); ix.set(C, q.start + A.length); g.index.needsUpdate = true; q.count = A.length; const cap = p.mats[0].clone(); cap.onBeforeCompile = () => {}; g.addGroup(q.start + A.length, C.length, 3); p.mesh.material = [p.mats[0], p.mats[1], p.mats[1], cap]; p.capRange = [q.start + A.length, C.length];
  const col = new Float32Array(P.count * 3).fill(1), N = (x, y) => { const v = Math.sin(x * 971 + y * 1543) * 43758.5; return v - Math.floor(v); }; for (const i of new Set(A)) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = 1.752 - .034 * Math.min(1, Math.max(0, (.055 - z) / .07)) - Math.max(0, Math.abs(x) - .05) * .5, k = Math.min(1, Math.max(0, (y - h) / .010 + (N(x, z) - .5) * .9)); col[i * 3] = 1 - .955 * k; col[i * 3 + 1] = 1 - .960 * k; col[i * 3 + 2] = 1 - .962 * k; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); { const c1 = col.slice(); for (const i of new Set(A)) if (c1[i * 3] < .98) { const k = 1 - c1[i * 3], n = N(P.getX(i) * 3, P.getZ(i) * 5), v = .30 + .26 * n; for (let j = 0; j < 3; j++) c1[i * 3 + j] = 1 - k * (1 - v); } p.old = on => { const a = g.attributes.color; a.array.set(on ? c1 : col); a.needsUpdate = true; const ns = p.mats[0].normalScale; if (ns) ns.setScalar(on ? 2.1 : 1); }; } p.mats[0].vertexColors = true; p.mats[0].needsUpdate = true; return cap;
}
// 顔をおおう、黒いクレヨンの線。一本ずつ、はがれる
export function scribble(scene) {
  const face = new THREE.Group(), S = []; face.visible = false; scene.add(face); let sd = 9; const r = (a, b) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * (sd - 1) / 2147483646; };
  for (let i = 0; i < 19; i++) { const pts = [], an = r(-.5, .5) + (i % 3 - 1) * .9, n = 5 + Math.floor(r(0, 3)), cx = r(-.04, .04), cy = r(-.05, .05), c = Math.cos(an), s = Math.sin(an); for (let j = 0; j < n; j++) { const u = (j % 2 ? 1 : -1) * r(.070, .118), v = (j / (n - 1) - .5) * r(.12, .22); let x = u * c - v * s + cx, y = u * s + v * c + cy; const l = Math.hypot(x / .118, y / .150); if (l > 1) { x /= l; y /= l; } pts.push(V(x, y, -.55 * x * x / .118)); }
    const cu = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .35), N = n * 9, pos = [], ix = [], w0 = r(.008, .0125); for (let j = 0; j <= N; j++) { const p = cu.getPoint(j / N), t = cu.getTangent(j / N), w = w0 * (.62 + .38 * Math.sin(j * 1.7 + i) * Math.sin(j * .6)) * Math.min(1, j / 2 + .3, (N - j) / 2 + .3); pos.push(p.x - t.y * w, p.y + t.x * w, p.z, p.x + t.y * w, p.y - t.x * w, p.z); if (j < N) { const a = j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(ix); const m = new THREE.MeshBasicMaterial({ color: 0x040405, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false }); m.color.setScalar(r(.001, .007)); const q = new THREE.Mesh(bg, m); q.renderOrder = 9; q.frustumCulled = false; face.add(q); S.push({ q, m, off: 0, on: 1, vx: r(-.09, .09), sp: r(-2.6, 2.6), sy: r(-3, 3), n: ix.length }); }
  return { g: face, S, reset(on = 1) { for (const s of S) { s.off = 0; s.on = on; s.q.visible = !!on; s.q.position.set(0, 0, 0); s.q.rotation.set(0, 0, 0); s.m.opacity = 1; s.q.geometry.setDrawRange(0, Infinity); } }, strip(i) { const s = S[i]; if (s && !s.off) s.off = .0001; }, draw(i, k) { const s = S[i]; if (!s) return; s.off = 0; s.on = 1; s.q.visible = k > 0; s.m.opacity = 1; s.q.position.set(0, 0, 0); s.q.rotation.set(0, 0, 0); s.q.geometry.setDrawRange(0, Math.floor(s.n * k / 6) * 6); },
    update(dt) { for (const s of S) if (s.off) { s.off += dt; const t = s.off; s.q.position.set(s.vx * t, .02 * t - 1.1 * t * t * .5, 0); s.q.rotation.set(Math.sin(t * 5) * .8, s.sy * t * .6, s.sp * t * .5); s.m.opacity = Math.max(0, 1 - t / .9); if (t > .95) s.q.visible = false; } } };
}
export async function loadMe(K, on) { const p = await loadPerson('./asset/junsa/', { aniso: 6, onProgress: on }); p.root.visible = false; for (const m of p.mats) { m.envMap = K.env; m.envMapIntensity = .5; } K.E.scene.add(p.root); p.cap = splitCap(p); p.play('idle', .01); return p; }
// 似顔絵の下絵：帽子の人。顔だけが、ない
export function drawKuro(D, me) {
  const h = V(), par = me.root.parent; me.root.position.set(0, 0, 0); me.root.rotation.y = 0; me.look = null; me.update(.0001); me.headPos(h); const src = D.pc.snap(me.root, me.mats, c => { c.fov = 22; c.position.set(0, h.y - .10, 2.15); c.lookAt(0, h.y - .10, 0); }, 7); par.add(me.root); me.root.visible = false;
  const base = cv(), g = base.getContext('2d'); g.drawImage(src, 0, 0); const cx = 384, cy = 268, w = 74; g.save(); g.globalCompositeOperation = 'destination-out'; g.translate(cx, cy + 14); g.scale(w * .94, w * 1.34); const k = g.createRadialGradient(0, 0, .84, 0, 0, 1); k.addColorStop(0, '#000'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(-1, -1, 2, 2); g.restore();
  const bl = cv(), b = bl.getContext('2d'); b.lineCap = b.lineJoin = 'round'; for (let i = 0; i < 15; i++) { const v = Math.floor(R(3, 17)), an = [.5, 2.2, 1.3, .1, 2.7, .8, 1.8][i % 7] + R(-.16, .16), c = Math.cos(an), q = Math.sin(an); b.strokeStyle = `rgba(${v},${v},${v + 2},${R(.80, .98)})`; b.lineWidth = R(5, 9); b.beginPath(); let x0, y0; for (let u = -R(.80, .98), k = 1; u <= .95; u += R(.035, .095), k = -k) { const l = Math.sqrt(Math.max(.03, 1 - u * u)) * R(.72, i % 4 ? 1.12 : 1.34) * k, uu = u + R(-.05, .05), x = cx + (l * c - uu * q) * w * 1.02, y = cy + 14 + (l * q + uu * c) * w * 1.36; if (x0 == null) b.moveTo(x, y); else b.quadraticCurveTo((x0 + x) / 2 + R(-7, 7), (y0 + y) / 2 + R(-7, 7), x, y); x0 = x; y0 = y; } b.stroke(); }
  b.globalCompositeOperation = 'destination-out'; b.lineCap = 'butt'; for (let i = 0; i < 420; i++) { const an = R(.3, 2.4), x = cx + R(-1.1, 1.1) * w, y = cy + 14 + R(-1.4, 1.4) * w, l = R(4, 26); b.strokeStyle = `rgba(0,0,0,${R(.08, .42)})`; b.lineWidth = R(.6, 1.7); b.beginPath(); b.moveTo(x, y); b.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); b.stroke(); }
  return { parts: ['black'], P: { black: { black: bl } }, base, reg: { black: [[cx, cy + 14, w * 1.04, w * 1.42]] }, thumb: { black: [cx, cy, 330] }, first: 'black:black', target: '対象　電話に出た人', witness: '証言者　少女' };
}
export class Kuro extends Foe {
  constructor(G, me, sc, K) { super(G); this.me = me; this.sc = sc; this.K = K; this.fl = 0; this.gone = 0; this.kage = 1; }
  // 顔の線を、頭の向きに合わせて置く
  stick(k = .138) { const p = this.me, f = p.headFix || (p.headFix = p.restHead()); p.B.Head.getWorldQuaternion(q0).multiply(f.clone().invert()); p.headPos(v0); this.sc.g.position.copy(v0).add(v1.set(0, -.012, k).applyQuaternion(q0)); this.sc.g.quaternion.copy(q0); }
  look(k) { const m = this.me.mats, c = this.me.cap; m[0].color.setRGB(.012 + .988 * k, .012 + .988 * k, .013 + .987 * k); m[1].color.setRGB(.42 + .58 * k, .44 + .56 * k, .48 + .52 * k); c.color.setScalar(.16 + .84 * k); }
  stand(x, y, z, ry, o = {}) { const p = this.me; this.set(x, y, z, ry); p.root.visible = true; this.sc.reset(); this.sc.g.visible = true; p.cap.visible = o.cap !== false; p.play('idle', .01, .45); p.look = null; p.stoop = p.stoopTo = o.stoop || 0; p.sad = p.sadTo = p.smile = p.smileTo = p.jaw = p.jawTo = 0; p.place(x, z, ry, y); this.look(o.k || 0); }
  hideAway() { super.hideAway(); this.mode = null; if (this.me) { this.me.root.visible = false; this.sc.g.visible = false; } }
  // ---------- 夜1 ----------
  far() { this.st = 'far'; this.mode = 'far'; this.fl = 0; this.wait = 7; this.seen = 0; }
  place1() { const p = this.G.P, f = floorOf(p.y), d = p.z > Z1 / 2 ? -1 : 1; this.fl = f; this.dir = d; this.stand(.12, Y(f), clamp(p.z + d * 13, Z1 + .6, -.6), d < 0 ? 0 : PI); this.gone = 0; }
  hall() { const p = this.G.P; return p.x > -1.2 && p.z < .3 && p.z > Z1 - .3; }
  update(dt) {
    const G = this.G, P = G.P, { flicker } = this.K; if (this.mode === 'far') {
      this.wait -= dt; if (this.wait > 0) return; const f = floorOf(P.y), h = this.hall(); if (this.gone > 0) { this.gone -= dt; if (this.gone <= 0 && h) { this.place1(); if (Math.abs(this.z - P.z) < 8) { this.me.root.visible = this.sc.g.visible = false; this.gone = 1.5; } } return; }
      if (this.fl !== f) { if (h) this.place1(); else this.me.root.visible = this.sc.g.visible = false; if (!h) return; }
      const D = 10.5, d = this.z - P.z, s = Math.sign(d) || 1, a = Math.abs(d), lim = s > 0 ? -.6 : Z1 + .6, z0 = this.z; let to = P.z + s * D; to = s > 0 ? Math.min(lim, to) : Math.max(lim, to); if (h && Math.abs(to - this.z) > .05) { const v = Math.min(4.2, Math.abs(to - this.z) * 5); this.z += clamp(to - this.z, -v * dt, v * dt); } const mv = (this.z - z0) / Math.max(dt, .001); this.ry = s > 0 ? PI : 0;
      this.me.a.rate = 1; if (Math.abs(mv) > .3) { if (this.me.a.k !== 'walk') this.me.play('walk', .25, .8); this.me.a.rate = clamp(Math.abs(mv) / this.me.stride('walk'), .3, 2.4) * (mv * s > 0 ? -1 : 1); if (this.me.a.t < .2) this.me.a.t += this.me.clips.walk.dur; } else if (this.me.a.k !== 'idle') this.me.play('idle', .3, .45);
      if (h && a < 6.2) { flicker(.35); this.gone = 9; this.met = (this.met || 0) + 1; wait0(this, .22); }
      this.me.place(this.x, this.z, this.ry, this.y); return;
    }
  }
  // ---------- 夜2：言いわけの数で、うしろの近さが決まる ----------
  behind(z, y, x) { this.st = 'behind'; this.mode = 'behind'; this.stand(x, y, z, PI, { k: 0 }); }
}
const wait0 = (k, s) => k.K.wait(s).then(() => { if (k.mode === 'far') { k.me.root.visible = k.sc.g.visible = false; } });
