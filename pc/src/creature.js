// 化け物。骨つきのモデルを読み、元の動きに「人ではない」くずしを重ねる。
import * as THREE from 'three';
import { worn } from './worn.js';
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;

export async function loadCreature(base, { aniso = 4, onProgress, kind = Creature, wisps = false, cloth = 1 } = {}) {
  const names = ['head_color', 'head_normal', 'head_orm', 'body_color', 'body_normal', 'body_orm'], files = names.map(n => n + '.jpg').concat(wisps ? ['wisps.png'] : []); let done = 0; const tick = () => onProgress && onProgress(++done / (files.length + 1));
  const tl = new THREE.TextureLoader(), tex = {};
  const [d] = await Promise.all([fetch(base + 'model.json').then(r => { if (!r.ok) throw new Error('model'); return r.json(); }).then(j => { tick(); return j; }),
    ...files.map(f => tl.loadAsync(base + f).then(t => { const n = f.split('.')[0]; t.colorSpace = /color|wisps/.test(n) ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; tex[n] = t; tick(); }))]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(dec(d.p, Float32Array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(dec(d.nr, Int8Array), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(dec(d.uv, Uint16Array), 2, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(dec(d.si, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(dec(d.sw, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(dec(d.ix, Uint16Array), 1)); d.groups.forEach(q => g.addGroup(q.start, q.count, q.materialIndex));
  const mk = n => { const m = new THREE.MeshStandardMaterial({ map: tex[n + '_color'], normalMap: tex[n + '_normal'], roughnessMap: tex[n + '_orm'], roughness: 1, metalness: 0 }); return m; };
  const head = mk('head'), body = mk('body'); head.side = body.side = THREE.FrontSide; skinShade(head); if (cloth) { worn(body, 'cloth', 1); body.normalScale.set(1.9, 1.9); }
  const mats = [head, body]; if (wisps) mats.push(new THREE.MeshStandardMaterial({ map: tex.wisps, alphaTest: .4, side: THREE.DoubleSide, color: 0x4a4a52, roughness: .42 }));
  if (d.groups.length > mats.length) mats.push(body);
  const bones = d.bones.map(b => { const o = new THREE.Bone(); o.name = b.n; o.position.fromArray(b.p); o.quaternion.fromArray(b.q); return o; }); const root = new THREE.Group(), B = {};
  d.bones.forEach((b, i) => { (b.i < 0 ? root : bones[b.i]).add(bones[i]); B[b.n] = bones[i]; bones[i].userData = { p: bones[i].position.clone(), q: bones[i].quaternion.clone() }; });
  root.updateMatrixWorld(true); const mesh = new THREE.SkinnedMesh(g, mats); root.add(mesh); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  const clips = {}; for (const k in d.clips) { const c = d.clips[k]; clips[k] = { ...c, q: dec(c.q, Int16Array), dur: c.n / c.fps }; }
  return new kind(root, mesh, bones, B, clips, mats);
}

// 皮膚の下で光がにじむ感じ：影の境目に赤みを足す
function skinShade(m) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
void RE_Direct_Skin(const in IncidentLight L,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial mt,inout ReflectedLight r){
  RE_Direct_Physical(L,gp,gn,gv,gc,mt,r);float d=dot(gn,L.direction);float w=clamp((d+.35)/1.35,0.,1.);vec3 soft=vec3(max(w*w-max(d,0.),0.))*vec3(.60,.16,.10);r.directDiffuse+=soft*L.color*BRDF_Lambert(mt.diffuseColor);}
#undef RE_Direct
#define RE_Direct RE_Direct_Skin`);
  };
}

const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), pq = new THREE.Quaternion(), wq = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
// 骨の長さの倍率（ここが「人の比率」からのはずし方）
const LEN_MAN = { Neck: 1.0, Head: 2.2, Spine1: 1.06, Spine2: 1.1, L_Forearm: 1.26, R_Forearm: 1.3, L_Hand: 1.5, R_Hand: 1.6, L_Calf: 1.17, R_Calf: 1.17, L_Foot: 1.2, R_Foot: 1.2, L_UpperArm: .94, R_UpperArm: .94 };
export class Creature {
  constructor(root, mesh, bones, B, clips, mats) {
    Object.assign(this, { root, mesh, bones, B, clips, mats }); this.a = { k: 'idle', t: 0 }; this.b = null; this.mix = 0; this.t = 0; this.jaw = .35; this.jawTo = .35; this.lean = 0; this.leanTo = 0; this.reach = 0; this.reachTo = 0; this.look = null; this.tilt = .3; this.tiltTo = .3; this.tw = 0; this.twA = new THREE.Vector3(); this.speed = 0; this.stare = 1; this.LEN = { ...LEN_MAN };
    for (const s of 'LR') for (let f = 0; f < 5; f++) for (const j of ['1', '2']) this.LEN[`${s}_Finger${f}${j}`] = f ? 1.75 : 1.4;
  }
  play(k, fade = .5, rate = 1) { if (this.a.k === k) { this.a.rate = rate; return; } this.b = this.a; this.a = { k, t: 0, rate }; this.mix = 1; this.fade = fade; }
  sample(c, t, w) {
    const C = this.clips[c.k], f = (((t * C.fps) % C.n) + C.n) % C.n, i = Math.floor(f), j = (i + 1) % C.n, u = f - i, nb = C.b.length;
    for (let b = 0; b < nb; b++) { const o = (i * nb + b) * 4, p = (j * nb + b) * 4; q0.set(C.q[o], C.q[o + 1], C.q[o + 2], C.q[o + 3]).normalize(); q1.set(C.q[p], C.q[p + 1], C.q[p + 2], C.q[p + 3]).normalize(); q0.slerp(q1, u); const B = this.bones[C.b[b]]; if (w >= 1) B.quaternion.copy(q0); else B.quaternion.slerp(q0, w); }
    const y = lerp(C.r[i * 3 + 1], C.r[j * 3 + 1], u), x = lerp(C.r[i * 3], C.r[j * 3], u); return [x, y];
  }
  stride(k) { const C = this.clips[k]; return (C.r[(C.n - 1) * 3 + 2] - C.r[2]) / C.dur * 1.17; } // 足がすべらない速さ
  rot(b, ax, a) { b.parent.getWorldQuaternion(pq); wq.setFromAxisAngle(ax, a); q0.copy(pq).invert().multiply(wq).multiply(pq); b.quaternion.premultiply(q0); b.updateWorldMatrix(false, true); }
  // 場面の切りかえ（main から呼ぶ）
  place(z) { this.root.position.set(0, 0, z); }
  headPos(v) { this.B.Head.getWorldPosition(v); v.y += .06; return v; }
  speed_() { return this.stride('bruised') * .82; }
  mode(m) {
    if (m === 'far') { this.play('idle', .01); this.leanTo = 0; this.reachTo = 0; this.jawTo = .25; this.tiltTo = .3; }
    if (m === 'near' || m === 'face') { this.play('roll', .3, .8); this.leanTo = .25; this.reachTo = 0; this.jawTo = m === 'face' ? .75 : .5; this.tiltTo = m === 'face' ? .16 : .3; }
    if (m === 'walk') { this.play('bruised', .01, .82); this.leanTo = .3; this.jawTo = .3; this.reachTo = 0; this.tiltTo = .42; }
    if (m === 'close') { this.reachTo = .75; this.jawTo = .7; this.leanTo = .45; }
    if (m === 'arrive') { this.play('roll', .5, .7); this.reachTo = .35; this.jawTo = .85; this.leanTo = .5; }
  }
  update(dt) {
    this.t += dt; const t = this.t, B = this.B, k = 1 - Math.exp(-dt * 4);
    this.jaw += (this.jawTo - this.jaw) * k; this.lean += (this.leanTo - this.lean) * k * .7; this.reach += (this.reachTo - this.reach) * k * .6; this.tilt += (this.tiltTo - this.tilt) * k * .5;
    this.a.t += dt * (this.a.rate || 1); let rx, ry;
    if (this.b && this.mix > 0) { this.b.t += dt * (this.b.rate || 1); this.mix = Math.max(0, this.mix - dt / this.fade); const w = 1 - this.mix, e = w * w * (3 - 2 * w); const p = this.sample(this.b, this.b.t, 1), q = this.sample(this.a, this.a.t, e); rx = lerp(p[0], q[0], e); ry = lerp(p[1], q[1], e); } else [rx, ry] = this.sample(this.a, this.a.t, 1);
    for (const b of this.bones) { const p = b.userData.p, l = this.LEN[b.name] || 1; b.position.set(p.x * l, p.y * l, p.z * l); if (FACE.test(b.name)) b.quaternion.copy(b.userData.q); }
    B.root.position.set(rx, ry * 1.165, 0); this.root.updateMatrixWorld(true);
    const face = this.root.getWorldQuaternion(new THREE.Quaternion()), ax = X.clone().applyQuaternion(face), az = Z.clone().applyQuaternion(face), up = Y;
    // 前かがみの背、つき出た首
    const br = Math.sin(t * 1.15), hun = .16 + this.lean * .30; this.rot(B.Spine1, ax, hun * .5 + br * .012); this.rot(B.Spine2, ax, hun * .75 + br * .018); this.rot(B.Neck, ax, .34 + this.lean * .1); if (this.warp) this.warp(ax, az, up, t);
    // ときどき、首だけが急に動く
    this.tw -= dt; if (this.tw < 0) { this.tw = Math.random() < .35 ? .07 + Math.random() * .1 : .9 + Math.random() * 2.6; this.twA.set((Math.random() - .5) * .22, (Math.random() - .5) * .5, (Math.random() - .5) * .34); }
    const tq = this.tw < .16 ? 1 : .0; this.twK = (this.twK || 0) + (tq - (this.twK || 0)) * (1 - Math.exp(-dt * 26));
    // 頭はいつも、見ている相手のほうへ
    if (this.look) {
      B.Head.getWorldPosition(v0); v1.copy(this.look).sub(v0).normalize(); const want = new THREE.Matrix4().lookAt(v1, new THREE.Vector3(), up); q1.setFromRotationMatrix(want);
      const e = new THREE.Euler(this.twA.x * this.twK, this.twA.y * this.twK, this.tilt + this.twA.z * this.twK + Math.sin(t * .37) * .05); q1.multiply(new THREE.Quaternion().setFromEuler(e)).multiply(this.headFix || (this.headFix = this.restHead()));
      B.Head.parent.getWorldQuaternion(pq); q0.copy(pq).invert().multiply(q1); B.Head.quaternion.slerp(q0, .86); B.Head.updateWorldMatrix(false, true);
    }
    // 腕：長く垂れ、近づくとのびてくる
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, r = this.reach * (s === 'R' ? 1 : .55);
      if (r > .01) { this.rot(B[s + '_UpperArm'], ax, -r * 1.0); this.rot(B[s + '_Forearm'], ax, -r * .55); this.rot(B[s + '_Hand'], ax, r * .5); }
      for (let f = 0; f < 5; f++) { const c = (f ? .20 : .06) + .13 * Math.sin(t * 1.3 + f * 1.1 + sg) - r * .28; for (const j of ['', '1', '2']) { const b = B[`${s}_Finger${f}${j}`]; if (!b) continue; wq.setFromAxisAngle(Z, -c * (j ? 1.2 : .5)); b.quaternion.multiply(wq); } if (f) { wq.setFromAxisAngle(Y, (f - 2.5) * .10 * (.5 + r)); B[`${s}_Finger${f}`].quaternion.multiply(wq); } }
    }
    this.root.updateMatrixWorld(true);
    // 口：あごが外れて落ちる
    const j = this.jaw + Math.sin(t * 1.15 + .6) * .02 + (this.twK || 0) * .05, hq = B.Head.getWorldQuaternion(new THREE.Quaternion()).multiply(this.headFix ? this.headFix.clone().invert() : this.restHead().invert()); const hx = X.clone().applyQuaternion(hq), hy = Y.clone().applyQuaternion(hq), hz = Z.clone().applyQuaternion(hq);
    const mv = (n, x, y, z) => { const b = B[n]; b.getWorldPosition(v0); v0.addScaledVector(hx, x).addScaledVector(hy, y).addScaledVector(hz, z); b.parent.worldToLocal(v0); b.position.copy(v0); b.updateWorldMatrix(false, true); };
    this.rot(B.MJaw, hx, j * .72); mv('MJaw', 0, -j * .046, -j * .004);
    for (const [s, sg] of [['L', 1], ['R', -1]]) { mv(s + 'MouthCorner', -sg * j * .009, -j * .030, -j * .006); mv(s + 'MouthBottom', -sg * j * .001, j * .004, 0); mv(s + 'Upperlip', 0, j * .005, 0); mv(s + 'Caninus', 0, j * .004, 0); mv(s + 'Cheek', -sg * j * .005, -j * .008, -j * .004); mv(s + 'EyeBlinkTop', 0, .0004 * this.stare, 0); mv(s + 'EyeBlinkBottom', 0, -.0004 * this.stare - j * .002, 0); mv(s + 'InnerEyebrow', 0, .004, 0); mv(s + 'OuterEyebrow', 0, -.003, 0); }
    mv('MUpperLip', 0, j * .006, 0); mv('MMiddleEyebrow', 0, .003, 0);
    // 目は、頭より正確に追ってくる
    if (this.look) for (const s of ['L', 'R']) { const b = B[s + 'Eye']; b.getWorldPosition(v0); v1.copy(this.look).sub(v0).normalize(); q1.setFromRotationMatrix(new THREE.Matrix4().lookAt(v1, new THREE.Vector3(), hy)); const cur = hq.clone(); q1.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 7) * .004, Math.sin(t * 9.1) * .005 + (s === 'L' ? .03 : -.02), 0))); cur.slerp(q1, .9); const dq = cur.multiply(hq.clone().invert()); b.parent.getWorldQuaternion(pq); q0.copy(pq).invert().multiply(dq).multiply(pq); b.quaternion.premultiply(q0); b.updateWorldMatrix(false, true); }
  }
  restHead() { // 顔が正面(+z)を向いているときの頭の骨の向き
    const q = new THREE.Quaternion(); let b = this.B.Head; const chain = []; while (b && b.isBone) { chain.unshift(b); b = b.parent; } chain.forEach(c => q.multiply(c.userData.q)); return q;
  }
}
export const FACE = /Eye|lip|Lip|Mouth|Jaw|Cheek|brow|Nose|Tongue|Caninus|Masseter/;
