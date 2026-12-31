// 4章の四人の顔。人の部品（asset/kaicho など）は変えず、読みこんだあとに、ここで形と絵を足す
// 眉の出っぱりと目のくぼみを浅く、鼻すじを低く短く、小鼻とほお骨を広く。会長には髪をのせる
import * as THREE from '../lib/three.module.js';
const ss = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, G = (x, s) => Math.exp(-(x * x) / (s * s)), at = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i], k = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k * k * (3 - 2 * k); } return T.at(-1)[1]; };
// n: 鼻すじを下げる量（目の高さからの差 → m）、w: 小鼻の広さ、b: 眉の骨、f: 目を前へ、up: 眉を上へ、c: ほお、j: あご
const FX = {
  kaicho: { n: [[-.062, 0], [-.052, .001], [-.044, .006], [-.032, .012], [-.020, .012], [-.008, .010], [.004, .0075], [.018, .0065], [.034, .003], [.050, 0]], w: .16, b: .0060, f: .0045, up: .0040, c: .0045, j: .004, lid: .20 },
  tsuma: { n: [[-.060, 0], [-.050, .001], [-.044, .007], [-.034, .013], [-.022, .011], [-.010, .007], [.004, .003], [.018, .002], [.034, 0]], w: .10, b: .0020, f: .0030, up: .0020, c: .0035, j: .004, lid: .14 },
  otto: { n: [[-.060, 0], [-.050, .001], [-.044, .004], [-.034, .007], [-.020, .007], [-.008, .006], [.004, .004], [.018, .003], [.034, 0]], w: .12, b: .0025, f: .0025, up: .0010, c: .0025, j: .002, lid: .12 },
  wakazuma: { n: [[-.060, 0], [-.050, .001], [-.044, .003], [-.034, .006], [-.020, .005], [-.008, .003], [.004, .001], [.018, 0]], w: .08, b: .0010, f: .0020, up: 0, c: .0020, j: .001, lid: .08 },
};
// 会長の髪の生えぎわ（元の姿の座標）。make/kao.py と同じ式
const ZB = [[1.660, .040], [1.700, .046], [1.730, .052], [1.745, .064], [1.757, .088], [1.768, .20]], YL = [[-.050, 1.598], [-.034, 1.612], [-.024, 1.655], [-.012, 1.694], [.004, 1.702], [.020, 1.700], [.032, 1.688], [.038, 1.666]];
export const kami = (x, y, z, w = .004) => { const ax = Math.abs(x), y2 = y - .011 * G(ax - .044, .016) * ss(z, .05, .08); return ss(at(ZB, y2) - z, -w * .5, w) * ss(y - at(YL, z), -w * .5, w); };
const tl = new THREE.TextureLoader(), T = {}, tex = n => T[n] || (T[n] = tl.loadAsync('./asset/ch4/' + n + '.jpg').then(t => { t.colorSpace = /color/.test(n) ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; }));
// 読みこんだ人（loadPerson の戻り値）に当てる。id は 'kaicho' など。会長は絵も差しかえる
export async function kao(p, id) {
  shape(p, id); if (id === 'otto') { const c = await tex('otto_color'), m = p.mats[0]; if (m.map !== c) { m.map.dispose(); m.map = c; } return; } if (id !== 'kaicho') return; const [c, n, r] = await Promise.all(['kaicho_color', 'kaicho_normal', 'kaicho_orm'].map(tex)), m = p.mats[0]; for (const [k, t] of [['map', c], ['normalMap', n], ['roughnessMap', r]]) { if (m[k] !== t) { m[k].dispose(); m[k] = t; } } m.needsUpdate = true;
}
// くっついた四人（yonin）の会長と夫にも、同じ顔の絵を入れる
export async function kaoYonin(y) {
  const [c, n, r, f] = await Promise.all(['yonin_color', 'yonin_normal', 'yonin_orm', 'fused_color'].map(tex)), [h, , u] = y.mats_; for (const [m, k, t] of [[h, 'map', c], [h, 'normalMap', n], [h, 'roughnessMap', r], [u, 'map', f]]) if (m[k] !== t) { m[k].dispose(); m[k] = t; }
}
function shape(p, id) {
  const F = FX[id], g = p.mesh.geometry; if (!F || g.userData.kao) return; g.userData.kao = 1; const P = g.attributes.position.array, U = g.attributes.uv.array, N = g.attributes.normal.array, ix = g.index.array, S = p.mesh.skeleton, ei = S.bones.indexOf(p.B.LEye), E = new THREE.Vector3().setFromMatrixPosition(S.boneInverses[ei].clone().invert());
  const q = g.groups[0], tri = ix.subarray(q.start, q.start + q.count), hs = [...new Set(tri)], O = P.slice(), v = new THREE.Vector3(); const eye = i => Math.hypot(U[i * 2] / 65535 - .262, U[i * 2 + 1] / 65535 - .068) < .092 && U[i * 2 + 1] / 65535 < .16;
  // まわりの面から出した、なめらかな向き（同じ場所の点はまとめる）
  const key = new Map(), id2 = new Int32Array(O.length / 3).fill(-1); for (const i of hs) { const k = Math.round(O[i * 3] * 2e4) + ',' + Math.round(O[i * 3 + 1] * 2e4) + ',' + Math.round(O[i * 3 + 2] * 2e4); if (!key.has(k)) key.set(k, key.size); id2[i] = key.get(k); }
  const nor = A => { const R = new Float32Array(key.size * 3); for (let t = 0; t < tri.length; t += 3) { const [a, b, c] = [tri[t] * 3, tri[t + 1] * 3, tri[t + 2] * 3], ux = A[b] - A[a], uy = A[b + 1] - A[a + 1], uz = A[b + 2] - A[a + 2], vx = A[c] - A[a], vy = A[c + 1] - A[a + 1], vz = A[c + 2] - A[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const m of [a, b, c]) { const o = id2[m / 3] * 3; for (let k = 0; k < 3; k++) R[o + k] += n[k]; } } for (let i = 0; i < R.length; i += 3) { const l = Math.hypot(R[i], R[i + 1], R[i + 2]) || 1; R[i] /= l; R[i + 1] /= l; R[i + 2] /= l; } return R; };
  const n0 = nor(O);
  for (const i of hs) {
    const x = O[i * 3], ax = Math.abs(x), y = O[i * 3 + 1] - E.y, z = O[i * 3 + 2] - E.z, s = Math.sign(x), front = ss(z, -.03, .01); let dx = 0, dy = 0, dz = 0;
    const ef = G(ax - E.x, .019) * G(y, .013); if (eye(i)) { P[i * 3 + 2] += F.f; continue; }
    if (z > -.05) {
      const skin = ss(z, .0, .014), nw = lerp(.0125, .019, ss(-y, .012, .036)); dz -= at(F.n, y) * G(ax, nw) * skin; // 鼻
      const al = G(y + .040, .010) * G(ax - .013, .010) * ss(z, .02, .034); dx += s * ax * F.w * al;
      dz -= F.b * G(y - .021, .012) * ss(ax, .006, .018) * (1 - ss(ax, .050, .066)) * skin; dy += F.up * G(y - .021, .013) * (1 - ss(ax, .052, .070)) * skin; // 眉の骨
      dz += F.f * ef * front; dz += F.f * .75 * G(y - .010, .008) * G(ax - E.x, .018) * skin; // 目と、上まぶた
      const ck = G(y + .030, .020) * G(ax - .054, .018) * front; dx += s * F.c * ck; dz += F.c * .7 * G(y + .026, .018) * G(ax - .042, .016) * skin; // ほお骨
      dz -= F.j * G(y + .108, .022) * G(ax, .030) * front; dx += s * F.c * .5 * G(y + .075, .028) * ss(ax, .03, .05) * front;
    }
    if (id === 'kaicho') { const h = kami(x, O[i * 3 + 1], O[i * 3 + 2], .014), t = h * lerp(.0055, .0115, ss(y, .05, .10)), o = id2[i] * 3; dx += n0[o] * t; dy += n0[o + 1] * t; dz += n0[o + 2] * t; }
    P[i * 3] += dx; P[i * 3 + 1] += dy; P[i * 3 + 2] += dz;
  }
  const n1 = nor(P); for (const i of hs) { if (eye(i)) continue; const o = id2[i] * 3; v.set(N[i * 4] / 127 + n1[o] - n0[o], N[i * 4 + 1] / 127 + n1[o + 1] - n0[o + 1], N[i * 4 + 2] / 127 + n1[o + 2] - n0[o + 2]).normalize(); N[i * 4] = Math.round(v.x * 127); N[i * 4 + 1] = Math.round(v.y * 127); N[i * 4 + 2] = Math.round(v.z * 127); }
  // 毛の板：裏向きの面が黒くつぶれるので、向きを頭の外側にそろえる
  if (g.groups[2] && p.mats[2] && id !== 'otto') { const w = g.groups[2], c = [0, E.y + .01, E.z - .085]; for (const i of new Set(ix.subarray(w.start, w.start + w.count))) { v.set(P[i * 3] - c[0], P[i * 3 + 1] - c[1], P[i * 3 + 2] - c[2]).normalize(); N[i * 4] = Math.round(v.x * 127); N[i * 4 + 1] = Math.round(v.y * 127); N[i * 4 + 2] = Math.round(v.z * 127); } p.mats[2].color.setRGB(1.6, 1.6, 1.65); p.mats[2].roughness = .60; p.mats[2].onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; p.mats[2].customProgramCacheKey = () => 'kamiita'; }
  if (id === 'otto' && g.groups[2]) { const w = g.groups[2]; for (const i of new Set(ix.subarray(w.start, w.start + w.count))) P[i * 3 + 2] -= .0015; }
  for (const k of ['position', 'normal']) g.attributes[k].needsUpdate = true; g.computeBoundingSphere(); p.lidBase = p.lids = p.lidsTo = F.lid;
  // 黒目：明るい茶色を、こげ茶に
  const m = p.mats[0], old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{float e=distance(vMapUv,vec2(.2627,.0674));diffuseColor.rgb*=mix(vec3(.34,.33,.36),vec3(1.),smoothstep(.0145,.0195,e));}'); }; m.customProgramCacheKey = () => 'kao';
}
const lerp = (a, b, t) => a + (b - a) * t;
