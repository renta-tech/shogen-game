// 五章の廊下。言いわけをすると、遠い側がすべってのびる。本当のことを言うと、ちぢむ。404号室の扉は、言いわけのたびに一つふえる
// 建物とは別の場所（x = X5）に組む。高さは4階と同じにして、音と当たりの決まりをそのまま使う
import { THREE, L, R, rnd, canvasTex, grime, speck, FONT } from './mats.js';
import { Batch } from './geo.js';
import { Mirror } from './mirror.js';
import { Y, HW, HH, PI } from './level.js';
export const X5 = 300, D1 = -17.9, GAP = 3.0, FIRST = 5.0;
const END = -66, YY = Y(4);
export function buildRouka(scene, W, M, env) {
  const g = W.group(scene); g.position.set(X5, YY, 0); g.visible = false; const B = new Batch(), long = -END, mz = END / 2;
  const mk = (c, o) => { const m = L(c, o); m.envMap = env; m.envMapIntensity = .4; return m; }, basic = o => new THREE.MeshBasicMaterial(o), alu = mk(0x6d716f, { roughness: .4, metalness: .5 });
  B.plane(M.floor, HW * 2, long, 0, 0, mz, { rx: -PI / 2 }); B.plane(M.ceil, HW * 2 + .3, long, .1, HH, mz, { rx: PI / 2 }); B.plane(M.wall, long, HH, -HW, HH / 2, mz, { ry: PI / 2, y0: 0 }); B.box(M.black, .10, .012, long, HW - .06, .002, mz);
  for (let z = -4.5; z > END; z -= 7.55) B.box(M.ceil, HW * 2 + .3, .26, .22, .1, HH - .12, z);
  B.box(M.conc, .16, 1.12, long, HW + .08, .56, mz, { cast: true }); B.box(M.meter, .24, .05, long, HW + .08, 1.145, mz); for (let z = -.8; z > END; z -= 3.77) B.box(M.conc, .2, HH, .2, HW + .12, HH / 2, z, { cast: true });
  B.plane(M.wallS, HW * 2 + .4, HH, .1, HH / 2, 0, { ry: PI, y0: 0 }); B.box(M.conc, .4, .5, long, HW + .2, -.24, mz);
  const tubes = []; for (let i = 0, z = -1.6; z > END + 5; i++, z -= 4.9) { B.box(M.meter, .16, .05, 1.24, .05, HH - .03, z); const m = basic({ color: 0x23241f }); W.box(g, .04, .04, 1.16, m, .05, HH - .075, z); tubes.push({ z, m, k: 0, d: 0, on: false }); }
  B.flush(g); const city = W.plane(g, 150, 45, W.city[0].material, 34, 3, -30, 0, -PI / 2);
  // 当たり
  const cols = [W.col(X5 - HW - .3, X5 - HW, END, .3, YY, YY + 3), W.col(X5 + HW, X5 + HW + .3, END, .3, YY - .3, YY + 3), W.col(X5 - 2, X5 + 2, 0, .3, YY, YY + 3)], endC = W.col(X5 - 2, X5 + 2, -30, -29.7, YY, YY + 3); W.surf.push({ x0: X5 - 2, x1: X5 + 2, z0: END, z1: .4, y: YY, y2: YY });
  // 札、もれる明かり、立っている足の影
  const plateM = {}, PM = n => plateM[n] || (plateM[n] = mk(0xffffff, { map: canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#b9b49e'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1b17'; c.font = `bold 40px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, w / 2, h / 2 + 2); grime(c, w, h, 6, '40,24,8', .5); }) }));
  const leakT = feet => canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w * 2 - 1, v = y / h, sp = .72 + v * .28, ed = Math.max(0, 1 - Math.pow(Math.abs(u) / sp, 6)), a = Math.pow(1 - v, 2.1) * ed; let f = 1; if (feet) for (const q of [-.30, .16]) { const wd = .115 + v * .05, d = Math.abs(u - q - v * (q < 0 ? -.06 : .05)) / wd; f *= 1 - .96 * Math.max(0, Math.min(1, (1.25 - d) * 2.2)) * Math.max(0, 1 - v * .9); } const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 235 * a * f; } c.putImageData(im, 0, 0); }), LK = [leakT(false), leakT(true)];
  function unit(p, n, z) {
    const u = W.group(p), b = new Batch(); u.position.z = z; const m = M.doorF[4]; for (const s of [-1, 1]) b.box(M.frame, .10, 2.08, .07, -HW + .01, 1.04, s * .46); b.box(M.frame, .10, .08, .99, -HW + .01, 2.06, 0); b.plane(PM(n), .20, .10, -HW + .012, 1.72, .64, { ry: PI / 2, fit: 1 }); b.box(M.meter, .03, .12, .075, -HW + .015, 1.32, .64); if (n !== '404') { b.box(M.meter, .16, .34, .26, -HW + .06, 1.55, 1.02); b.cyl(M.rust, .018, HH, -HW + .05, HH / 2, 1.22); } b.flush(u);
    const d = W.group(u); d.position.set(-HW + .02, 0, .425); const q = W.box(d, .05, 2.0, .85, m, 0, 1.01, -.425, true); q.material = [m, m, M.frame, M.frame, M.frame, M.frame]; W.box(d, .012, .035, .20, M.black, .028, 1.18, -.425); W.cyl(d, .013, .012, M.black, .03, 1.52, -.425, 0, PI / 2); W.box(d, .012, .16, .05, M.knob, .03, 1.0, -.76); W.cyl(d, .026, .05, M.knob, .055, 1.02, -.76, 0, PI / 2);
    const lm = basic({ color: 0xff7a30 }), lp = W.box(u, .012, .014, .014, lm, -HW + .034, 1.345, .64), o = { u, d, lm, n, lit: 0, litTo: 0, feet: 0, feetTo: 0, eye: 0, eyeTo: 0, zt: z, get z() { return u.position.z; }, set z(v) { u.position.z = v; } }; lp.castShadow = false;
    const add = t => { const m = basic({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0, polygonOffset: true, polygonOffsetFactor: -3 }), f = W.plane(u, .86, .92, m, -HW + .05 + .46, .008, 0); f.rotation.set(-PI / 2, 0, PI / 2); f.renderOrder = 1; return m; }; o.a = add(LK[0]); o.b = add(LK[1]); o.pm = basic({ color: 0 }); const h = W.cyl(u, .008, .014, o.pm, -HW + .055, 1.52, 0, 0, PI / 2); h.castShadow = false; o.gap = basic({ color: 0 }); W.box(u, .012, .010, .80, o.gap, -HW + .05, .006, 0); return o;
  }
  const side = [unit(g, '407', -3.6), unit(g, '406', -8.4), unit(g, '405', -13.2)];
  // 遠い側（403号室と、つきあたり）。まるごと動く
  const far = W.group(g), d403 = unit(far, '403', 0); { const b = new Batch(); b.plane(M.wallS, HW * 2 + .5, HH, .1, HH / 2, -2.6, { y0: 0 }); const wz = 1.72; for (const y of [2.01, .99]) b.box(alu, .05, .05, .94, -HW + .015, y, wz); for (const s of [-1, 1]) b.box(alu, .05, 1.07, .05, -HW + .015, 1.5, wz + s * .445); b.box(M.meter, .16, .05, 1.24, .05, HH - .03, .35); b.flush(far); }
  d403.void = basic({ color: 0 }); W.plane(far, .85, 2.0, d403.void, -HW + .012, 1.01, 0, 0, PI / 2); const endM = basic({ color: 0x23241f }); W.box(far, .04, .04, 1.16, endM, .05, HH - .075, .35); W.trikeAt(far, .66, 0, -1.05, 1.9);
  const dirt = canvasTex(256, 192, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = R(0, w), y = R(0, h), r = R(5, 44), q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(70,74,66,${R(.02, .10)})`); q.addColorStop(1, 'rgba(70,74,66,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); } for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(110,116,104,${R(.03, .11)})`; c.fillRect(R(0, w), R(0, h * .5), R(1, 2), R(20, 90)); } });
  const wz = 1.72, win = new Mirror(.84, .98, { res: 640, tint: 0xd8e2e2, dirt, k: 1.25 }); win.mesh.position.set(-HW + .012, 1.50, wz); win.mesh.rotation.y = PI / 2; far.add(win.mesh); win.on = false;
  const H = {
    g, far, d403, win, wz, tubes, side, endM, doors: [], zf: 0, zt: 0, sp: 0, cols,
    show(v) { g.visible = v; },
    reset(n) { for (const d of H.doors) g.remove(d.u); H.doors = []; for (let i = 0; i < n; i++) H.doors.push(unit(g, '404', D1 - i * FIRST)); H.zf = H.zt = (n ? D1 - (n - 1) * FIRST : D1) - FIRST; far.position.z = H.zf; H.sp = 0; d403.d.rotation.y = 0; d403.void.color.setScalar(0); for (const d of side) d.lit = d.litTo = d.feet = d.feetTo = 0; H.end(); },
    slide(i, d) { H.doors.forEach((q, j) => { if (j > i) q.zt += d; }); H.zt += d; }, split(i) { const a = H.doors[i], b = unit(g, '404', a.z); b.zt = a.z - GAP; H.doors.splice(i + 1, 0, b); return b; }, end() { endC.z1 = H.zf - 1.7; endC.z0 = H.zf - 2; },
    update(dt) {
      const ez = 1 - Math.exp(-dt * 1.55); let mv = 0; for (const q of [...side, ...H.doors]) { const d = (q.zt - q.z) * ez; q.z += d; mv = Math.max(mv, Math.abs(d)); for (const n of ['lit', 'feet', 'eye']) q[n] += (q[n + 'To'] - q[n]) * (1 - Math.exp(-dt * 5)); const f = q.lit; q.a.color.setRGB(.95 * f * (1 - q.feet), .62 * f * (1 - q.feet), .30 * f * (1 - q.feet)); q.b.color.setRGB(.95 * f * q.feet, .62 * f * q.feet, .30 * f * q.feet); q.gap.color.setRGB(1.5 * f, .92 * f, .42 * f); q.pm.color.setRGB(1.6 * q.eye, 1.0 * q.eye, .5 * q.eye); }
      const d = (H.zt - H.zf) * ez; H.zf += d; far.position.z = H.zf; H.sp = Math.max(mv, Math.abs(d)) / Math.max(dt, .001); H.end();
    },
  };
  H.reset(4); return H;
}
