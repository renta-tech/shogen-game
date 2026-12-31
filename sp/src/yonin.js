// 廊下をふさぐもの・くずれる姿。broken=0 は、横に並んで廊下をふさいで立つ四人。上がると四人の体がくっつき、胴に四つの顔がうもれる。腕は setArms(n) で増える。
import * as THREE from '../lib/three.module.js';
import { Breaks, ss, lerp, clamp } from './kuzure.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), D = Math.PI / 180, dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const SEG = [.50, .56, .50], HW = 1.125, CEIL = 2.40, X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
const basis = (dir, ref, out) => { const y = dir.clone().negate().normalize(), z = ref.clone().addScaledVector(y, -ref.dot(y)).normalize(), x = V().crossVectors(y, z); return out.setFromRotationMatrix(m4.makeBasis(x, y, z)); };
const aff = (r, s, c, t) => { const m = new THREE.Matrix4().compose(V(), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D, r[1] * D, r[2] * D, 'ZYX')), V(...s)); const k = V(...c).applyMatrix4(m); m.setPosition(c[0] + t[0] - k.x, c[1] + t[1] - k.y, c[2] + t[2] - k.z); return m; };
const mix3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
// 増える順の腕：[付け根 x,y,z, 手をつく面, 面の上の位置, 前後]
const ARMS = [[.46, 1.20, .0, 'wall', 1.62, .10], [-.46, 1.18, .0, 'wall', 1.30, .15], [.30, 1.62, -.05, 'ceil', .72, .20], [-.30, 1.60, -.05, 'wall', 2.05, .25], [.34, .85, .05, 'floor', .85, .35], [-.36, .85, .05, 'floor', -.80, .30], [.05, 1.78, -.05, 'ceil', -.25, .45], [-.44, 1.40, .1, 'wall', 1.72, .75], [.46, 1.42, .1, 'wall', 1.98, .70], [-.10, .75, .15, 'floor', -.25, .75], [.42, 1.05, .15, 'wall', .85, .80], [-.44, 1.02, .15, 'wall', .70, .85], [-.15, 1.75, .05, 'ceil', -.80, .85], [.20, 1.72, .08, 'ceil', .30, 1.00], [.18, .80, .18, 'floor', .45, 1.05], [-.42, 1.22, .2, 'wall', 1.10, 1.15]];
class Arm {
  constructor(o, mesh, bones, i) { Object.assign(this, { o, mesh, bones, i }); this.sh = V(); this.a = V(); this.n = V(-1); this.from = V(); this.to = V(); this.u = 1; this.dur = .3; this.grow = 0; this.growTo = 0; this.auto = true; this.pole = null; this.idle = 1 + i * .31; this.jit = 0; this.fresh = true; this.lift = 0; }
  // 場面から直接おく：付け根、手をつく所、その面の向き（どれも root から見た座標）。二回目からは、手が動いてそこへ行く
  place(root, hand, normal, { dur = .5, pole = null } = {}) { this.auto = false; this.sh.copy(root); this.pole = pole; if (this.grow < .02) { this.a.copy(hand); this.u = 1; } else { this.from.copy(this.a); this.to.copy(hand); this.u = 0; this.dur = dur; } this.n.copy(normal); this.growTo = 1; }
  tip(v = V()) { return v.copy(this.a).applyMatrix4(this.o.root.matrixWorld); }
  solve(t) {
    const { sh, n } = this, g = ss(this.grow, 0, 1); this.mesh.visible = g > .01; if (!this.mesh.visible) return; const w0 = this.a.clone().addScaledVector(n, .035 + this.lift * .20), w = sh.clone().lerp(w0, .12 + .88 * g), d = w.clone().sub(sh), dist = Math.max(.05, d.length()), tot = 1.56 * (.35 + .65 * g), sgn = Math.sign(w.x - sh.x) || 1, fl = n.y > .5, ce = n.y < -.5;
    const pole = (this.pole ? this.pole.clone() : V(sgn * .55, fl ? .95 : ce ? -.55 : w.y > sh.y ? .5 : -.35, this.i % 2 ? .45 : -.35)).addScaledVector(d.clone().normalize(), -.2).normalize(), slack = Math.max(0, tot - dist), st = Math.max(.35 + .65 * g, dist / (1.56 * .985)), p = [sh, sh.clone().addScaledVector(d, .30).addScaledVector(pole, .18 * g + slack * .42), sh.clone().addScaledVector(d, .70).addScaledVector(pole, -.06 - slack * .26), w], len = SEG.map(x => x * st);
    for (let k = 0; k < 7; k++) { p[2].sub(w).setLength(len[2]).add(w); p[1].sub(p[2]).setLength(len[1]).add(p[2]); p[1].sub(sh).setLength(len[0]).add(sh); p[2].sub(p[1]).setLength(len[1]).add(p[1]); for (const j of [1, 2]) { p[j].x = clamp(p[j].x, -HW + .07, HW - .07); p[j].y = clamp(p[j].y, .08, CEIL - .08); } }
    const th = .55 + .45 * g; for (let j = 0; j < 3; j++) { const b = this.bones[j], dr = p[j + 1].clone().sub(p[j]); b.position.copy(p[j]); basis(dr, n.clone().negate().addScaledVector(pole, .3), b.quaternion); b.scale.set(th, dr.length() / SEG[j], th); }
    const fd = this.dir ? this.dir.clone() : fl || ce ? V(sgn * .35, 0, 1) : V(0, w.y > 1.2 ? .75 : -.35, 1); fd.addScaledVector(n, this.lift * .8).normalize(); this.bones[3].position.copy(w); this.bones[3].scale.setScalar(th); basis(fd, n.clone().negate(), this.bones[3].quaternion);
  }
}
class Base { constructor(root) { this.root = root; } }
export class Yonin extends Breaks(Base) {
  constructor(root, pose) { super(root); this.pose = pose; this.t = 0; this.go = 0; this.goTo = 0; this.arms = []; this.nArms = 0; this.u = { kD: { value: 0 }, kE: { value: 0 } }; this.look = null; this.off = 0; this.kick = 0; this.talk = [0, 0, 0, 0]; }
  place(x, z, ry = 0) { this.root.position.set(x, 0, z); this.root.rotation.y = ry; for (const a of this.arms) a.fresh = true; }
  setArms(n) { this.nArms = clamp(n, 0, this.arms.length); this.arms.forEach((a, i) => { if (a.auto) a.growTo = i < this.nArms ? 1 : 0; }); }
  face(k, v = V()) { const [, h] = this.now[k]; return v.set(0, this.pose.NK[k] + .15, .11).applyMatrix4(h).applyMatrix4(this.root.matrixWorld); }
  mats(k, e, t) { // 一人ぶんの行列 [体, 頭, 足]
    const { NK, A, C } = this.pose, [p, r, s, ht, hr, hs] = C[k], w = (f, a, ph = 0) => Math.sin(t * f + k * 1.9 + ph) * a, on = [1, 1, 1], hp = [0, NK[k], -.02];
    const m = aff([r[0] * e + w(.7, 1.6 * e + .5), r[1] * e + w(.5, 2.2 * e + .8), r[2] * e + w(.6, 2 * e + .4)], mix3(on, s, e).map((x, i) => x * (1 + (i === 1 ? 0 : .018 * e) * Math.sin(t * 1.7 + k))), [0, 1.15, 0], mix3(A[k], p, e));
    const j = this.jk && this.jk.k === k ? this.jk.v : 0, H = aff([hr[0] * e + w(.9, 3 * e + 1.2, 1) - this.talk[k] * 4, hr[1] * e + w(.63, 6 * e + 2) + j * 26, hr[2] * e + w(.45, 4 * e + 1.2, 2) + j * 18], mix3(on, s.map(x => hs / x), e), hp, mix3([0, 0, 0], ht, e)); H.premultiply(m);
    const L = aff([0, 30 * (k % 2 ? -1 : 1) * e, 0], mix3(on, [.62, 1, .9], e), [0, .95, 0], mix3(A[k], [p[0] * .22, .02, p[2] * .2 - .05 + .05 * (k % 2 ? -1 : 1)], e)); return [m, H, L];
  }
  update(dt) {
    this.t += dt; const t = this.t, b = this.stepBroken(dt), e = ss(b, 0, .78) + this.kick * .04 * Math.sin(t * 60); this.go += (this.goTo - this.go) * (1 - Math.exp(-dt * 4));
    this.jt = (this.jt ?? 1.5) - dt; if (this.jt < 0) { this.jt = .8 + Math.random() * 2.4; this.jk = { k: Math.floor(Math.random() * 4), v: 0, a: 1, s: Math.random() < .5 ? -1 : 1 }; } if (this.jk) { this.jk.a -= dt * 5; this.jk.v = this.jk.a > 0 ? Math.sin(this.jk.a * Math.PI) * this.jk.s * b : 0; }
    this.now = [0, 1, 2, 3].map(k => this.mats(k, e, t)); const put = (B, inv) => { for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { const o = B[k + j * 4]; o.matrix.copy(this.now[k][j]); if (inv) o.matrix.multiply(inv[k][j]); o.matrixWorldNeedsUpdate = true; } };
    const g = ss(b, .50, .92); this.u.kD.value = g; this.four.visible = g < .999; this.fused.visible = g > .001; if (this.four.visible) put(this.fourB); if (this.fused.visible) put(this.fusedB, this.inv);
    // 腕
    const cz = this.off, busy = () => this.arms.filter(a => a.auto && a.u < 1 && a.grow > .5).length;
    for (const a of this.arms) {
      a.grow += clamp(a.growTo - a.grow, -dt * 1.6, dt * 1.1); if (a.auto) { const [x, y, z, f, w, fz] = ARMS[a.i]; a.sh.set(x * (1 - .1 * Math.sin(t * .8 + a.i)), y + Math.sin(t * .9 + a.i) * .015, z); const h = f === 'wall' ? [V(Math.sign(x) * HW, w, cz + fz + a.jit), V(-Math.sign(x))] : f === 'floor' ? [V(w, 0, cz + fz + a.jit), V(0, 1)] : [V(w, CEIL, cz + fz + a.jit), V(0, -1)];
        if (a.fresh) { a.a.copy(h[0]); a.n.copy(h[1]); a.u = 1; a.fresh = false; } a.idle -= dt; if (this.go > .02) a.a.z -= this.go * dt; const lag = h[0].z - a.a.z; if (a.u >= 1 && (lag > .32 || a.idle < 0) && busy() < 3) { a.jit = (Math.random() - .5) * .22; a.from.copy(a.a); a.to.copy(h[0]); a.to.z += this.go * .4; a.u = 0; a.dur = this.go > .1 ? .2 : .4; a.idle = 1.5 + Math.random() * 4; } }
      a.lift = 0; if (a.u < 1) { a.u = Math.min(1, a.u + dt / a.dur); const q = a.u * a.u * (3 - 2 * a.u); a.a.lerpVectors(a.from, a.to, q); a.lift = Math.sin(a.u * Math.PI); } a.solve(t);
    }
    this.root.position.z += this.go * dt * Math.cos(this.root.rotation.y); this.root.position.x += this.go * dt * Math.sin(this.root.rotation.y); this.root.updateMatrixWorld(true);
  }
}
const N3 = 'float kh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}';
const dissolve = (m, u, inv) => { m.onBeforeCompile = s => { s.uniforms.kD = u.kD; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 kV;').replace('#include <project_vertex>', 'kV=transformed;\n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 kV;uniform float kD;' + N3).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nfloat kq=kn(kV*9.)*.7+kn(kV*31.)*.3;if(${inv ? 'kq<kD*1.5-.45' : 'kq>kD*1.5-.02'})discard;`); }; m.customProgramCacheKey = () => 'yonin' + inv; };
export async function loadYonin(base, { arms = 16, aniso = 4 } = {}) {
  const J = f => fetch(base + f).then(r => r.json()), tl = new THREE.TextureLoader(), T = async (f, c) => { const t = await tl.loadAsync(base + f); t.colorSpace = c ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; return t; };
  const M = async n => { const [a, b, c] = await Promise.all([T(n + '_color.jpg', 1), T(n + '_normal.jpg'), T(n + '_orm.jpg')]); return new THREE.MeshStandardMaterial({ map: a, normalMap: b, roughnessMap: c, roughness: 1, metalness: 0 }); };
  const [pose, four, fused, arm, mh, mb, fh, fb, am, wt] = await Promise.all([J('pose.json'), J('four.json'), J('fused.json'), J('arm.json'), M('four_head'), M('four_body'), M('fused_head'), M('fused_body'), M('arm'), T('four_wisps.webp', 1)]);
  const geo = d => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dec(d.p, Float32Array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(dec(d.nr, Int8Array), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(dec(d.uv, Uint16Array), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(dec(d.si, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(dec(d.sw, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(dec(d.ix, Uint16Array), 1)); d.groups.forEach(q => g.addGroup(q.start, q.count, q.materialIndex)); return g; };
  const root = new THREE.Group(), it = new Yonin(root, pose); const skin = (g, mats, n, inv) => { const B = Array.from({ length: n }, () => new THREE.Bone()), m = new THREE.SkinnedMesh(g, mats); B.forEach(b => root.add(b)); root.add(m); root.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B, inv || B.map(() => new THREE.Matrix4())), new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; return [m, B]; };
  const wm = new THREE.MeshStandardMaterial({ map: wt, alphaTest: .4, side: THREE.DoubleSide, roughness: .7 }); [mh, mb].forEach(m => dissolve(m, it.u, true)); [fh, fb].forEach(m => dissolve(m, it.u, false)); dissolve(wm, it.u, true);
  [it.four, it.fourB] = skin(geo(four), [mh, mb, wm], 12); [it.fused, it.fusedB] = skin(geo(fused), [fh, fb], 12); it.fourB.concat(it.fusedB).forEach(b => { b.matrixAutoUpdate = false; });
  it.t = 0; it.jk = null; const save = it.kick; it.inv = [0, 1, 2, 3].map(k => it.bindMats(k).map(m => m.invert())); it.kick = save;
  const ag = geo(arm), ai = arm.bones.map(b => new THREE.Matrix4().makeTranslation(-b.p[0], -b.p[1], -b.p[2])); for (let i = 0; i < arms; i++) { const [m, B] = skin(ag, am, 4, ai); m.visible = false; it.arms.push(new Arm(it, m, B, i)); } it.mats_ = [mh, mb, fh, fb, am, wm]; it.setArms(0); it.update(0); return it;
}
// くずれた姿を作った時の行列（ゆれなし）
Yonin.prototype.bindMats = function (k) { const { NK, C } = this.pose, [p, r, s, ht, hr, hs] = C[k], m = aff(r, s, [0, 1.15, 0], p), H = aff(hr, s.map(x => hs / x), [0, NK[k], -.02], ht).premultiply(m), L = aff([0, 30 * (k % 2 ? -1 : 1), 0], [.62, 1, .9], [0, .95, 0], [p[0] * .22, .02, p[2] * .2 - .05 + .05 * (k % 2 ? -1 : 1)]); return [m, H, L]; };
