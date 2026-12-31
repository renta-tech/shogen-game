// 五章の廊下。言いわけをすると遠い側がすべってのび、本当のことを言うと縮む。404号室の扉は、のびるたびに一つから二つに分かれる
import * as THREE from '../lib/three.module.js';
import { L, R, rnd, canvasTex, grime, speck } from './tex.js';
import { Mirror } from './mirror.js';
import { HW, HH, Z0, Z1 } from './world.js';
export const D1 = -17.9, GAP = 3.0, FIRST = 5.0; // 最初の404号室の場所（1章の、405と403のあいだのくぼみ）
const PI = Math.PI, LEN = Z0 - Z1, FONT = '"Shippori Mincho",serif', END = -64;
export function buildHall5(E, person) {
  const { W, scene } = E, g = new THREE.Group(), own = [], e = E.env(), kids = W.hall.children, near = (a, b, d = .002) => Math.abs(a - b) < d;
  scene.add(g); g.visible = false;
  // 1章の廊下と同じ材質を借りる（見つからない時だけ作る）
  const pick = (f, c) => { const o = kids.find(o => o.isMesh && f(o)); return o ? [].concat(o.material)[0] : (own.push(c = L(c, { roughness: .8 })), c); };
  const wallM = pick(o => o.material.side === THREE.DoubleSide && near(o.position.x, -HW), 0x8f8b7c), ceilM = pick(o => near(o.position.y, HH) && near(o.rotation.x, PI / 2), 0x77766c), parM = pick(o => o.geometry.parameters && o.geometry.parameters.height === 1.12, 0x8f8b7c), beamM = pick(o => o.geometry.parameters && o.geometry.parameters.height === .26, 0x6e6c62), shutM = pick(o => near(o.position.z, Z0) && o.geometry.type === 'PlaneGeometry', 0x6c6e66), floorM = W.floorM;
  const d405 = W.doors['405'].children[0].material, leafM = Array.isArray(d405) ? d405[0] : d405, frM = Array.isArray(d405) ? d405[2] : d405;
  const mk = (c, o) => { const m = L(c, o); own.push(m); m.envMap = e; m.envMapIntensity = .5; return m; }, blk = mk(0x0c0c0b), knob = mk(0xa8a496, { roughness: .28, metalness: .9 }), rail = mk(0x55554e, { roughness: .35 }), rust = mk(0x4a3a2c), boxM = mk(0x7d7b70, { roughness: .6 }), alu = mk(0x6d716f, { roughness: .4, metalness: .5 }), basic = o => { const m = new THREE.MeshBasicMaterial(o); own.push(m); return m; };
  const G2 = {}, geo = (w, h, d) => { const k = w + '_' + h + '_' + d; return G2[k] || (G2[k] = new THREE.BoxGeometry(w, h, d)); };
  const box = (p, w, h, d, m, x, y, z, cs) => { const b = new THREE.Mesh(geo(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; b.castShadow = !!cs; p.add(b); return b; }, plane = (p, w, h, m, x, y, z, rx = 0, ry = 0) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); b.position.set(x, y, z); b.rotation.set(rx, ry, 0); b.receiveShadow = true; p.add(b); return b; }, cyl = (p, r, h, m, x, y, z, rx = 0, rz = 0) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), m); b.position.set(x, y, z); b.rotation.set(rx, 0, rz); b.castShadow = b.receiveShadow = true; p.add(b); return b; };
  const long = Z0 - END, mz = (Z0 + END) / 2, k = long / LEN, uvs = (b, ku, kv) => { const u = b.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * ku, u.getY(i) * kv); return b; };
  uvs(plane(g, HW * 2, long, floorM, 0, 0, mz, -PI / 2), 1, k); uvs(plane(g, long, HH, wallM, -HW, HH / 2, mz, 0, PI / 2), k, 1); uvs(plane(g, HW * 2, long, ceilM, 0, HH, mz, PI / 2), 1, k);
  { const b = new THREE.Mesh(new THREE.BoxGeometry(.16, 1.12, long), parM); b.position.set(HW + .08, .56, mz); b.castShadow = b.receiveShadow = true; const u = b.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * k); g.add(b); }
  box(g, .24, .05, long, rail, HW + .08, 1.145, mz); box(g, .10, .012, long, blk, HW - .06, .002, mz); for (let z = -.8; z > END; z -= 3.77) box(g, .2, HH, .2, parM, HW + .12, HH / 2, z); for (let z = -4.5; z > END; z -= 7.55) box(g, HW * 2 + .3, .26, .22, beamM, .1, HH - .12, z);
  plane(g, HW * 2 + .4, HH, shutM, .1, HH / 2, Z0, 0, PI);
  const city = new THREE.Mesh(W.city.geometry, W.city.material); city.position.set(24, 4, -14); city.rotation.y = -PI / 2; city.scale.x = 1.6; g.add(city);
  // 雨
  const RN = 260, rp = new Float32Array(RN * 6), rs = Array.from({ length: RN }, () => [HW + .3 + Math.random() * 4.5, Math.random() * 6, Math.random() * 22, 8 + Math.random() * 3]), rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const rainM = new THREE.LineBasicMaterial({ color: 0x8fa6b4, transparent: true, opacity: .2, depthWrite: false }); own.push(rainM); const rain = new THREE.LineSegments(rg, rainM); rain.frustumCulled = false; g.add(rain);
  // 蛍光灯：5mごと。歩くと前がつき、うしろが消える
  const tubes = []; for (let i = 0, z = 0.4; z > END + 6; i++, z = 0.4 - i * 4.9) { box(g, .16, .05, 1.24, boxM, .05, HH - .03, z); const m = basic({ color: 0x23241f }), b = box(g, .04, .04, 1.16, m, .05, HH - .075, z); b.receiveShadow = false; tubes.push({ z, m, k: 0, to: 0 }); }
  // 番号の札
  const plateT = n => { const t = canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#b9b49e'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1b17'; c.font = `bold 40px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, w / 2, h / 2 + 2); grime(c, w, h, 6, '40,24,8', .5); }); own.push(t); return t; }, plateM = {}; const PM = n => plateM[n] || (plateM[n] = mk(0xffffff, { map: plateT(n) }));
  // 扉のむこうの明かりと、立っている足の影
  const leakT = feet => { const t = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w * 2 - 1, v = y / h, sp = .72 + v * .28, ed = Math.max(0, 1 - Math.pow(Math.abs(u) / sp, 6)), a = Math.pow(1 - v, 2.1) * ed; let f = 1; if (feet) for (const q of [-.30, .16]) { const wd = .115 + v * .05, d = Math.abs(u - q - v * (q < 0 ? -.06 : .05)) / wd; f *= 1 - .96 * Math.max(0, Math.min(1, (1.25 - d) * 2.2)) * Math.max(0, 1 - v * .9); } const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 235 * a * f; } c.putImageData(im, 0, 0); }); own.push(t); return t; }, LK = [leakT(false), leakT(true)];
  function unit(p, n, z, o = {}) { // 扉ひとつ分
    const u = new THREE.Group(); u.position.z = z; p.add(u); box(u, .10, 2.08, .07, frM, -HW + .01, 1.04, -.46); box(u, .10, 2.08, .07, frM, -HW + .01, 1.04, .46); box(u, .10, .08, .99, frM, -HW + .01, 2.06, 0);
    const d = new THREE.Group(); d.position.set(-HW + .02, 0, .425); u.add(d); const b = box(d, .05, 2.0, .85, leafM, 0, 1.01, -.425, true); b.material = [leafM, leafM, frM, frM, frM, frM]; box(d, .012, .035, .20, blk, .028, 1.18, -.425); cyl(d, .013, .012, blk, .03, 1.52, -.425, 0, PI / 2); box(d, .012, .16, .05, knob, .03, 1.0, -.76); cyl(d, .026, .05, knob, .055, 1.02, -.76, 0, PI / 2);
    plane(u, .20, .10, PM(n), -HW + .012, 1.72, .64, 0, PI / 2); box(u, .03, .12, .075, boxM, -HW + .015, 1.32, .64); const lm = basic({ color: 0xff7a30 }), lp = box(u, .012, .014, .014, lm, -HW + .034, 1.345, .64); lp.receiveShadow = false;
    const q = { u, d, lm, n, get z() { return u.position.z; }, set z(v) { u.position.z = v; } };
    if (n !== '404') { box(u, .16, .34, .26, boxM, -HW + .06, 1.55, 1.02); cyl(u, .018, HH, rust, -HW + .05, HH / 2, 1.22); } // 404号室には、受け箱も、配管もない
    else { const add = t => { const m = basic({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0, polygonOffset: true, polygonOffsetFactor: -3 }), f = plane(u, .86, .92, m, -HW + .05 + .46, .008, 0, 0, 0); f.rotation.set(-PI / 2, 0, PI / 2); f.receiveShadow = false; f.renderOrder = 1; return m; }; q.a = add(LK[0]); q.b = add(LK[1]); q.pm = basic({ color: 0 }); const h = cyl(u, .008, .014, q.pm, -HW + .055, 1.52, 0, 0, PI / 2); h.castShadow = h.receiveShadow = false; q.gap = basic({ color: 0 }); const gp = box(u, .012, .010, .80, q.gap, -HW + .05, .006, 0); gp.receiveShadow = false; q.lit = 0; q.litTo = 0; q.feet = 0; q.feetTo = 0; q.eye = 0; q.eyeTo = 0; }
    return q;
  }
  unit(g, '407', -3.0); unit(g, '406', -9.0); unit(g, '405', -14.8);
  // クレヨンの線は、子どもの手の高さで403まで続く
  const cr = kids.find(o => o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 8.6); const far = new THREE.Group(); g.add(far); const line = (p, z) => { if (!cr) return; const m = new THREE.Mesh(cr.geometry, cr.material); m.position.set(-HW + .006, .72, z); m.rotation.y = PI / 2; p.add(m); }; line(g, -13.6);
  // 遠い側（403号室と、つきあたり）。まるごと動く
  const d403 = unit(far, '403', 0); plane(far, HW * 2 + .5, HH, wallM, .1, HH / 2, -2.6); line(far, 5.7); { const v = plane(far, .85, 2.0, basic({ color: 0 }), -HW + .012, 1.01, 0, 0, PI / 2); v.receiveShadow = false; d403.void = v; }
  const trike = W.trike.clone(true); trike.position.set(.66, 0, -.95); trike.rotation.set(0, 1.9, 0); far.add(trike);
  // 廊下に向いた台所の窓。暗くて、鏡になる
  const dirt = canvasTex(256, 192, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = R(0, w), y = R(0, h), r = R(5, 44), q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(70,74,66,${R(.02, .10)})`); q.addColorStop(1, 'rgba(70,74,66,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); } for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(110,116,104,${R(.03, .11)})`; c.fillRect(R(0, w), R(0, h * .5), R(1, 2), R(20, 90)); } }); own.push(dirt);
  const wz = 1.72, win = new Mirror(.84, .98, { res: 384, tint: 0xd8e2e2, dirt, k: 1.25 }); win.mesh.position.set(-HW + .012, 1.50, wz); win.mesh.rotation.y = PI / 2; far.add(win.mesh); win.on = false; for (const [w, h, y, z] of [[.05, .05, 2.01, wz], [.05, .05, .99, wz]]) box(far, w, h, .94, alu, -HW + .015, y, z); for (const s of [-1, 1]) box(far, .05, 1.07, .05, alu, -HW + .015, 1.5, wz + s * .445);
  const endL = basic({ color: 0x23241f }); box(far, .16, .05, 1.24, boxM, .05, HH - .03, .35); box(far, .04, .04, 1.16, endL, .05, HH - .075, .35).receiveShadow = false;
  // 自分の顔をおおう、黒いクレヨンの線。一本ずつはがれる
  const blackM = new THREE.MeshBasicMaterial({ color: 0x040405, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, fog: false }); own.push(blackM); const face = new THREE.Group(); face.visible = false; scene.add(face); const strokes = [];
  { let sd = 9; const r = (a, b) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * (sd - 1) / 2147483646; };
    for (let i = 0; i < 17; i++) { const pts = [], an = r(-.5, .5) + (i % 3 - 1) * .9, n = 5 + Math.floor(r(0, 3)), cx = r(-.04, .04), cy = r(-.05, .05), c = Math.cos(an), s = Math.sin(an); for (let j = 0; j < n; j++) { const u = (j % 2 ? 1 : -1) * r(.070, .118), v = (j / (n - 1) - .5) * r(.12, .22); let x = u * c - v * s + cx, y = u * s + v * c + cy; const l = Math.hypot(x / .118, y / .150); if (l > 1) { x /= l; y /= l; } pts.push(new THREE.Vector3(x, y, 0)); }
      const cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .35), N = n * 9, pos = [], ix = [], w0 = r(.008, .0125); for (let j = 0; j <= N; j++) { const p = cv.getPoint(j / N), t = cv.getTangent(j / N), w = w0 * (.62 + .38 * Math.sin(j * 1.7 + i) * Math.sin(j * .6)) * Math.min(1, j / 2 + .3, (N - j) / 2 + .3); pos.push(p.x - t.y * w, p.y + t.x * w, 0, p.x + t.y * w, p.y - t.x * w, 0); if (j < N) { const a = j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(ix); const m = blackM.clone(); own.push(m); m.color.setScalar(r(.001, .007)); const q = new THREE.Mesh(bg, m); q.renderOrder = 9; q.frustumCulled = false; face.add(q); strokes.push({ q, m, off: 0, vx: r(-.09, .09), sp: r(-2.6, 2.6), sy: r(-3, 3) }); } }
  const H = { endM: endL,
    g, far, d403, win, wz, tubes, trike, face, strokes, person, doors: [], zf: 0, zt: 0, own,
    // 並べなおす：n＝残りの404号室
    reset(n = 3) { for (const d of H.doors) g.remove(d.u); H.doors = []; for (let i = 0; i < n; i++) { const d = unit(g, '404', D1 - i * FIRST); d.zt = d.z; H.doors.push(d); } H.zf = H.zt = (n ? D1 - (n - 1) * FIRST : D1) - FIRST; if (!n) H.zf = H.zt = D1 - GAP * 1.03; far.position.z = H.zf; H.sp = 0; strokes.forEach(s => { s.off = 0; s.q.visible = true; s.q.position.set(0, 0, 0); s.q.rotation.set(0, 0, 0); s.m.opacity = 1; s.q.geometry.setDrawRange(0, Infinity); }); },
    // i番目の扉より先を、d メートル動かす（のびる＝負）
    slide(i, d) { H.doors.forEach((q, j) => { if (j > i) q.zt += d; }); H.zt += d; },
    split(i) { const a = H.doors[i], b = unit(g, '404', a.z); b.zt = a.z - GAP; H.doors.splice(i + 1, 0, b); return b; },
    strip(i) { const s = strokes[i]; if (s && !s.off) s.off = .0001; }, back(i, k) { const s = strokes[i]; if (!s) return; s.off = 0; s.q.visible = k > 0; s.q.position.set(0, 0, 0); s.q.rotation.set(0, 0, 0); s.m.opacity = 1; s.q.geometry.setDrawRange(0, k >= 1 ? Infinity : Math.floor(s.q.geometry.index.count * k / 6) * 6); }, left() { return strokes.filter(s => !s.off).length; },
    update(dt, G) {
      const ez = 1 - Math.exp(-dt * 1.55); let mv = 0; for (const q of H.doors) { const d = (q.zt - q.z) * ez; q.z += d; mv = Math.max(mv, Math.abs(d)); for (const n of ['lit', 'feet', 'eye']) q[n] += (q[n + 'To'] - q[n]) * (1 - Math.exp(-dt * 5)); const f = q.lit; q.a.color.setRGB(.95 * f * (1 - q.feet), .62 * f * (1 - q.feet), .30 * f * (1 - q.feet)); q.b.color.setRGB(.95 * f * q.feet, .62 * f * q.feet, .30 * f * q.feet); q.gap.color.setRGB(1.5 * f, .92 * f, .42 * f); q.pm.color.setRGB(1.6 * q.eye, 1.0 * q.eye, .5 * q.eye); }
      const d = (H.zt - H.zf) * ez; H.zf += d; far.position.z = H.zf; H.sp = Math.max(mv, Math.abs(d)) / Math.max(dt, .001);
      for (let i = 0; i < RN; i++) { const s = rs[i]; s[1] -= s[3] * dt; if (s[1] < -3) s[1] += 8; const z = G.z + 6 - s[2]; rp.set([s[0], s[1], z, s[0] - .02, s[1] + .2, z], i * 6); } rg.attributes.position.needsUpdate = true; city.position.z = -14 + (G.z + 14) * .85;
      for (const s of strokes) if (s.off) { s.off += dt; const t = s.off; s.q.position.set(s.vx * t, .02 * t - 1.1 * t * t * .5, 0); s.q.rotation.set(Math.sin(t * 5) * .8, s.sy * t * .6, s.sp * t * .5); s.m.opacity = Math.max(0, 1 - t / .9); if (t > .95) s.q.visible = false; }
    },
    dispose() { win.dispose(); scene.remove(g, face); for (const q in G2) G2[q].dispose(); g.traverse(o => { if (o.isMesh && o.geometry && ![W.city.geometry, cr && cr.geometry].includes(o.geometry) && !shared(o)) o.geometry.dispose(); }); face.traverse(o => o.geometry && o.geometry.dispose()); rg.dispose(); for (const m of own) m.dispose && m.dispose(); }
  };
  const tk = new Set(); W.trike.traverse(o => { if (o.geometry) tk.add(o.geometry); }); const shared = o => tk.has(o.geometry);
  H.reset(3); return H;
}
