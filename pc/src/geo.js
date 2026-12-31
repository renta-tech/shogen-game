// 動かない部品を、材質ごとに1つの形にまとめる（描く回数を減らす）。絵柄はメートル単位で続く
import * as THREE from 'three';
import { DC } from './mats.js';
const CO = new THREE.Color(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), N3 = new THREE.Matrix3(), v = new THREE.Vector3();
export class Batch {
  constructor() { this.k = new Map(); this.base = null; this.c = 0xffffff; }
  // これから足す部品の、もとの場所と向き。null で世界のまま
  at(x, y, z, ry = 0, rx = 0, rz = 0) { this.base = x == null ? null : new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)); return this; }
  // geo を、位置と向きをつけて足す
  add(mat, geo, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, cast = false, c: tint } = {}) {
    const key = mat.uuid + cast; let b = this.k.get(key); if (!b) this.k.set(key, b = { mat, cast, p: [], n: [], u: [], i: [], c: 0, v: mat.vertexColors ? [] : null }); if (b.v) CO.set(tint == null ? this.c : tint);
    M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S); if (this.base) M4.premultiply(this.base); N3.getNormalMatrix(M4);
    const a = geo.attributes, c = a.position.count;
    for (let i = 0; i < c; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(M4); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(N3).normalize(); b.n.push(v.x, v.y, v.z); b.u.push(a.uv.getX(i), a.uv.getY(i)); if (b.v) b.v.push(CO.r, CO.g, CO.b); }
    const ix = geo.index; if (ix) for (let i = 0; i < ix.count; i++) b.i.push(ix.getX(i) + b.c); else for (let i = 0; i < c; i++) b.i.push(i + b.c); b.c += c;
  }
  // 箱。mat.userData.tile = [横m, 縦m] なら、絵柄は大きさに合わせてくり返す
  box(mat, w, h, d, x, y, z, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d), t = mat.userData.tile;
    if (t) { const u = g.attributes.uv, dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], off = [[-z, y], [z, y], [x, -z], [x, z], [x, y], [-x, y]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; u.setXY(k, ((u.getX(k) - .5) * dim[f][0] + off[f][0]) / t[0], ((u.getY(k) - .5) * dim[f][1] + off[f][1]) / t[1]); } }
    this.add(mat, g, x, y, z, o); g.dispose();
  }
  // 板。+z が表。ry, rx で向ける。base=true なら、縦の絵柄を板の下はしから数える
  plane(mat, w, h, x, y, z, o = {}) {
    const g = new THREE.PlaneGeometry(w, h), t = mat.userData.tile;
    if (t && !o.fit) { const u = g.attributes.uv, flat = Math.abs(o.rx || 0) > 1, along = flat ? x : Math.abs(Math.sin(o.ry || 0)) > .7 ? -Math.sin(o.ry) * z : Math.cos(o.ry || 0) * x, up = flat ? -z * Math.sign(-o.rx) : o.y0 != null ? y - o.y0 : y; for (let i = 0; i < 4; i++) u.setXY(i, ((u.getX(i) - .5) * w + along) / t[0], ((u.getY(i) - .5) * h + up) / t[1]); }
    this.add(mat, g, x, y, z, o); g.dispose();
  }
  cyl(mat, r, h, x, y, z, o = {}) { const g = new THREE.CylinderGeometry(o.r2 == null ? r : o.r2, r, h, o.seg || 12); this.add(mat, g, x, y, z, o); g.dispose(); }
  // 角を丸めた箱
  rbox(mat, w, h, d, x, y, z, o = {}) { const r = Math.min(o.r || .02, w / 2, h / 2, d / 2) * .999, s = o.s || 2, n = 2 * s + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nr = g.attributes.normal, H = [w / 2 - r, h / 2 - r, d / 2 - r], map = (t) => { const k = Math.round((t + .5) * n); return k <= s ? [-1, -Math.cos(k / s * Math.PI / 2 * .999)] : [1, Math.cos((n - k) / s * Math.PI / 2 * .999)]; };
    for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)].map(map), l = Math.hypot(q[0][1], q[1][1], q[2][1]) || 1, u = q.map(a => a[1] / l); p.setXYZ(i, ...q.map((a, k) => a[0] * H[k] + u[k] * r)); nr.setXYZ(i, ...u); } this.tuv(g, mat, x, y, z); this.add(mat, g, x, y, z, { cast: true, ...o }); g.dispose(); }
  // まわして作る形。pts = [[半径, 高さ], …]
  lathe(mat, pts, x, y, z, o = {}) { const g = new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), o.seg || 18); this.tuv(g, mat, x, y, z); this.add(mat, g, x, y, z, { cast: true, ...o }); g.dispose(); }
  ball(mat, r, x, y, z, o = {}) { const g = new THREE.SphereGeometry(r, o.seg || 14, o.sv || 10), p = g.attributes.position; if (o.sq || o.f) { for (let i = 0; i < p.count; i++) { let a = p.getX(i), b = p.getY(i), c = p.getZ(i); if (o.f) { const k = 1 + o.f(a / r, b / r, c / r); a *= k; b *= k; c *= k; } if (o.sq) { a *= o.sq[0]; b *= o.sq[1]; c *= o.sq[2]; } p.setXYZ(i, a, b, c); } g.computeVertexNormals(); } this.add(mat, g, x, y, z, { cast: true, ...o }); g.dispose(); }
  tube(mat, pts, r, o = {}) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a)), !!o.loop), o.n || pts.length * 4, r, o.seg || 6, !!o.loop); this.add(mat, g, 0, 0, 0, { cast: true, ...o }); g.dispose(); }
  ring(mat, R, r, x, y, z, o = {}) { const g = new THREE.TorusGeometry(R, r, o.seg || 6, o.n || 24, o.arc || Math.PI * 2); this.add(mat, g, x, y, z, { cast: true, ...o }); g.dispose(); }
  // 布や紙：ゆがめられる板
  sheet(mat, w, h, x, y, z, f, o = {}) { const g = new THREE.PlaneGeometry(w, h, o.nx || 8, o.ny || 8), p = g.attributes.position; if (f) { for (let i = 0; i < p.count; i++) { const q = f(p.getX(i) / w + .5, p.getY(i) / h + .5); p.setXYZ(i, p.getX(i) + (q[0] || 0), p.getY(i) + (q[1] || 0), q[2] || 0); } g.computeVertexNormals(); } this.add(mat, g, x, y, z, { cast: true, ...o }); g.dispose(); }
  // 絵の中の1こまを貼る
  decal(mat, n, w, h, x, y, z, o = {}) { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv, [a, b, c, d] = DC[n]; for (let i = 0; i < 4; i++) u.setXY(i, a + (o.flip ? 1 - u.getX(i) : u.getX(i)) * c, 1 - b - d + u.getY(i) * d); this.add(mat, g, x, y, z, o); g.dispose(); }
  // 足もとの影
  under(mat, w, d, x, y, z, ry = 0) { const g = new THREE.PlaneGeometry(w * 1.5 + .12, d * 1.5 + .12); this.add(mat, g, x, y + .006, z, { rx: -Math.PI / 2, ry, c: 0 }); g.dispose(); }
  tuv(g, mat, x, y, z) { const t = mat.userData.tile; if (!t) return; const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)), X = p.getX(i) + x, Y = p.getY(i) + y, Z = p.getZ(i) + z; if (b >= a && b >= c) u.setXY(i, X / t[0], Z / t[1]); else if (a > c) u.setXY(i, Z / t[0], Y / t[1]); else u.setXY(i, X / t[0], Y / t[1]); } }
  flush(group) {
    for (const b of this.k.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); if (b.v) g.setAttribute('color', new THREE.Float32BufferAttribute(b.v, 3)); g.setIndex(b.c > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, b.mat); m.castShadow = b.cast; m.receiveShadow = !b.mat.isMeshBasicMaterial; m.matrixAutoUpdate = false; group.add(m); }
    this.k.clear(); return group;
  }
}
