// あごの男・くずれる姿。今の男（loadMan / loadCreature で読んだもの）に、あとから重ねる： await breakMan(it, './asset/ago/')
// モデルのファイルは変えない。broken が上がると、首がのび、あごが胸まで落ち、赤い耳が首や腕にふえて、いっせいにこちらを向く。
import * as THREE from '../lib/three.module.js';
import { ss, lerp, clamp } from './kuzure.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1), Y = V(0, 1), Z = V(0, 0, 1), dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const v0 = V(), v1 = V(), v2 = V(), v3 = V(), m0 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), pq = new THREE.Quaternion();
export async function breakMan(it, base) {
  const d = await fetch(base + 'ago.json').then(r => r.json()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dec(d.p, Float32Array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(dec(d.nr, Float32Array), 3)); g.setAttribute('uv', new THREE.BufferAttribute(dec(d.uv, Float32Array), 2)); g.setIndex(new THREE.BufferAttribute(dec(d.ix, Uint16Array), 1));
  const hm = it.mats[0], mat = new THREE.MeshStandardMaterial({ map: hm.map, normalMap: hm.normalMap, roughness: .5, color: 0xb23a2e, side: THREE.DoubleSide }), ears = it.ears = new THREE.InstancedMesh(g, mat, d.at.length); ears.frustumCulled = false; ears.castShadow = ears.receiveShadow = true; ears.visible = false; it.root.add(ears);
  const G = it.mesh.geometry, st = d.at.map(([i, s, o], k) => ({ i, s, o, a: (k * 2.4) % 6.28, da: 0, tw: k * .37 % 2, n: V().fromBufferAttribute(G.attributes.normal, i).normalize() })), LEN0 = { ...it.LEN };
  Object.assign(it, { broken: 0, brokenTo: 0, brokenRate: 1.2, kick: 0, earsOn: true });
  it.setBroken = (v, rate = 1.2) => { it.brokenTo = clamp(v, 0, 1); it.brokenRate = rate; }; it.jolt = (k = .15) => { it.brokenTo = clamp(it.brokenTo + k, 0, 1); it.kick = 1; };
  const up = it.update.bind(it);
  it.update = dt => {
    it.kick = Math.max(0, it.kick - dt * 3.2); const r = it.brokenRate * (1 + it.kick * 6); it.broken += clamp(it.brokenTo - it.broken, -dt * r, dt * r); const b = it.broken;
    it.LEN.Head = lerp(LEN0.Head || 1, (LEN0.Head || 1) * 1.55, ss(b, .15, .9)); const lk = ss(b, .3, 1); for (const s of ['L', 'R']) { it.LEN[s + '_Forearm'] = (LEN0[s + '_Forearm'] || 1) * (1 + lk * .10); it.LEN[s + '_Hand'] = (LEN0[s + '_Hand'] || 1) * (1 + lk * .28); } const mouth = !it.face || it.face.mouth === 'open'; if (b > .1 && mouth && it.jawTo < .8) it.jawTo = .8;
    up(dt); if (b <= .001) { ears.visible = false; return; }
    const B = it.B, hq = B.Head.getWorldQuaternion(new THREE.Quaternion()).multiply((it.headFix || (it.headFix = it.restHead())).clone().invert()), hx = X.clone().applyQuaternion(hq), hy = Y.clone().applyQuaternion(hq), hz = Z.clone().applyQuaternion(hq), wr = it.root.getWorldQuaternion(new THREE.Quaternion()), fw = Z.clone().applyQuaternion(wr);
    // あご：胸の前まで落ちる。ほおの皮が、のびてついていく
    if (mouth) {
      const k = ss(b, .10, .95) * (1 + Math.sin(it.t * 2.3) * .03 + it.kick * .10), mv = (n, w) => { const o = B[n]; if (!o) return; o.getWorldPosition(v0).add(w); o.parent.worldToLocal(v0); o.position.copy(v0); o.updateWorldMatrix(false, true); };
      const chest = B.Spine2.getWorldPosition(V()).addScaledVector(fw, .20).add(V(0, -.075, 0)), chin = B.MJaw.getWorldPosition(V()).addScaledVector(hy, -.075).addScaledVector(hz, .085), drop = chest.sub(chin).multiplyScalar(k);
      it.rot(B.MJaw, hx, -k * .30); mv('MJaw', drop); for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; mv(s + 'MouthCorner', drop.clone().multiplyScalar(.42).addScaledVector(hx, sg * .020 * k)); mv(s + 'Cheek', drop.clone().multiplyScalar(.08).addScaledVector(hx, -sg * .008 * k)); mv(s + 'Masseter', drop.clone().multiplyScalar(.30)); mv(s + 'EyeBlinkBottom', drop.clone().multiplyScalar(.02)); } mv('MUpperLip', hy.clone().multiplyScalar(.006 * k));
    }
    it.root.updateMatrixWorld(true);
    // 耳
    ears.visible = it.earsOn; const I = it.root.matrixWorld.clone().invert(), mw = it.mesh.matrixWorld, S = it.mesh.skeleton; S.update(); const look = it.look ? v3.copy(it.look).applyMatrix4(I) : v3.set(0, 1.6, 3);
    st.forEach((e, k) => {
      const w = ss(b, e.o * .85, e.o * .85 + .22), sc = e.s * w * (1 + it.kick * .25); it.mesh.getVertexPosition ? it.mesh.getVertexPosition(e.i, v0) : it.mesh.applyBoneTransform(e.i, v0.fromBufferAttribute(G.attributes.position, e.i));
      v1.fromBufferAttribute(G.attributes.position, e.i).addScaledVector(e.n, .01); it.mesh.applyBoneTransform(e.i, v1); v0.applyMatrix4(mw).applyMatrix4(I); v1.applyMatrix4(mw).applyMatrix4(I).sub(v0).normalize(); // 場所と、皮ふの向き
      // 耳の穴を、こちらへ向ける。ときどき、ぴくっと動く
      e.tw -= it.dtE || dt; if (e.tw < 0) { e.tw = .4 + Math.random() * 3; e.da = (Math.random() - .5) * .9; } e.da *= Math.exp(-dt * 7);
      v2.copy(look).sub(v0); v2.addScaledVector(v1, -v2.dot(v1)); if (v2.lengthSq() < 1e-5) v2.set(0, 1, 0); v2.normalize(); const ry = V().crossVectors(v2, v1).normalize(), a = Math.sin(e.a) * .5 + e.da, c = Math.cos(a), s = Math.sin(a), z = v2.clone().multiplyScalar(c).addScaledVector(ry, s), y = V().crossVectors(z, v1);
      m0.makeBasis(v1, y, z).scale(V(sc, sc, sc)).setPosition(v0.addScaledVector(v1, -.003 * e.s)); ears.setMatrixAt(k, m0);
    }); ears.instanceMatrix.needsUpdate = true;
  }; return it;
}
