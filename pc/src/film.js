// 過去の映像と、章の人物の道具（2章から）。形の決まりは 設計.md「過去の映像の型」
import { THREE } from './mats.js';
import { loadPerson } from './person.js';
import { kao } from './kao.js';
const cache = {};
export const kaoOnce = async (p, id) => { if (p.kaod) return; p.kaod = 1; await kao(p, id); }; // 顔と髪の絵を、一度だけ合わせる
// 人を読む。同じ人は、章をまたいで使い回す
export function person(K, name, o = {}) { return cache[name] || (cache[name] = loadPerson(`./asset/${name}/`, { wisps: true, cloth: 0, ...o }).then(p => { p.root.visible = false; for (const m of p.mats) { m.envMap = K.env; m.envMapIntensity = .4; } { const m = p.mats[0], old = m.onBeforeCompile, k0 = m.customProgramCacheKey(); m.onBeforeCompile = (h, r) => { old.call(m, h, r); h.fragmentShader = h.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{float hk=smoothstep(.02,.06,dot(diffuseColor.rgb,vec3(.333)));material.specularF90=mix(.04,1.,hk);material.specularColor*=mix(.35,1.,hk);}'); }; m.customProgramCacheKey = () => k0 + 'kami'; m.needsUpdate = true; } if (p.mats[2]) { if (o.hair) { { const w = p.mats[2], l = new THREE.MeshLambertMaterial({ map: w.map, alphaTest: .08, side: THREE.DoubleSide, color: 0x26262a }); p.root.traverse(o => { if (Array.isArray(o.material)) o.material = o.material.map(m => m === w ? l : m); else if (o.material === w) o.material = l; }); p.mats[2] = l; } } else p.mats[2].visible = false; } if (o.cap) { p.play('idle', .01); p.update(.001); p.root.updateMatrixWorld(true); const h = p.B.Head.getWorldPosition(new THREE.Vector3()), c = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0x0c0a0a, roughness: .7 })); c.position.set(h.x + o.cap[0], h.y + o.cap[1], h.z + o.cap[2]); c.scale.set(o.cap[3], o.cap[4], o.cap[5]); p.root.add(c); c.updateMatrixWorld(true); p.B.Head.attach(c); } K.E.scene.add(p.root); p.name = name; return p; })); }
export function filmKit(K, F, folk) { // F: story の FILM　folk: 出る人（毎コマ動かす）
  const { G, E, P, S, TX, W, V, wait } = K, ps = V(), lk = V(); const T = {};
  // 声と字。だれが、いつの人として話しているかを、札で出す（now: いまの本人の話　old: その時の声）
  T.tell = async (id, tag, gap = .5, o = {}) => { const [w, t] = TX[id], n = S.line(w, t, { id, dry: true, nar: tag === 'now', ...o }) || 1.5 + t.length * .12, c = { who: w === '子' ? '子' : w, t, film: 1, tag: tag === 'now' ? ['いま', o.name || F.teller] : ['三十年前', o.name || w], t0: G.t }; G.cap = c; await wait(n); if (G.cap === c) G.cap = null; await wait(gap); };
  T.when = (i, big) => { G.trk = { S: F.track, i }; G.who = { big, t0: G.t }; }; T.card = (k, side = 1) => { G.crd = { t: F.card[k], t0: G.t, side, st: F.stamp && F.stamp[k] }; }; T.noCard = () => { if (G.crd && !G.crd.out) G.crd.out = G.t; };
  T.shot = (p0, l0, p1, l1, fov, sec, f1) => { const t0 = G.t, A = V(...p0), B1 = V(...l0), C = V(...(p1 || p0)), D1 = V(...(l1 || l0)); P.cine = c => { const u = Math.min(1, (G.t - t0) / sec), e = u * u * (3 - 2 * u); ps.lerpVectors(A, C, e); lk.lerpVectors(B1, D1, e); c.position.copy(ps); c.position.y += Math.sin(G.t * .7) * .004; c.fov = f1 ? fov + (f1 - fov) * e : fov; c.up.set(0, 1, 0); c.lookAt(lk); }; };
  T.cut = async (t = .14) => { E.fade = E.fadeTo = 0; await wait(t); E.fadeTo = 1; E.fk = 9; };
  T.at = (x, z, f = 4) => { P.hid = null; P.hk = 0; P.put(x, z, 0, f); }; // 映る階と部屋は、わたしの場所で決まる
  T.key = (x, y, z, k) => { G.key = [x, y, z, k]; }; T.noKey = () => { G.key = null; };
  T.place = (p, x, z, ry, y, o = {}) => { p.root.visible = true; p.place(x, z, ry, y); p.jaw = p.jawTo = 0; p.stoop = p.stoopTo = o.stoop || 0; p.smile = p.smileTo = o.smile || 0; p.sad = p.sadTo = o.sad || 0; p.look = o.look || null; p.lookTo = 1; if (o.play) p.play(o.play, .01, o.rate == null ? 1 : o.rate, o.once); };
  T.hide = () => folk.forEach(p => { p.root.visible = false; });
  // 話している間だけ、口を動かす
  T.lips = (p, on, k = .30) => { p.lip = on ? k : 0; };
  // 夜の姿が、同じ場所、同じ向きで、その人に重なる。put(on) は夜の姿を合わせて出す関数
  T.beast = async (who, sec, put) => { const e = E.past; E.past = 0; who.forEach(p => { p.root.visible = false; }); put(true); E.bad = .45; S.hit(.4); await wait(sec); put(false); who.forEach(p => { p.root.visible = true; }); E.past = e; E.bad = 0; };
  T.step = dt => { if (G.mo && !(G.father && G.father.root.visible)) G.mo(dt); for (const p of folk) if (p.root.visible && p !== G.father) { if (p.lip != null) p.jawTo = p.lip ? p.lip * (.35 + .65 * Math.abs(Math.sin(G.t * 11.3) * Math.sin(G.t * 4.1))) : p.jawTo * 0; p.update(dt); } };
  // はじめと終わり
  T.open = () => { G.quiet = 0; G.gazeK = 0; G.mode = 'film'; G.ph = 'past'; E.past = 0; S.room(true); S.set('rainG', .08); E.fade = E.fadeTo = 0; G.light = false; K.power(true); };
  T.close = () => { T.hide(); G.who = G.trk = G.key = G.crd = null; G.gap = 0; G.mo = null; P.cine = null; P.hid = null; P.hk = 0; E.past = 0; G.sun = 0; G.noLeave = false; };
  // 夜の姿の似顔絵を見せる所から始める
  T.sheet = async (sec = 1.7) => { G.trk = { S: F.track, i: -1 }; if (G.sheet) { G.art = { img: G.sheet, t0: G.t, cap: F.show }; } K.fade(1, 9); await wait(sec); };
  return T;
}
// 似顔絵の下絵を切りぬく道具
export const cv = (w = 768, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const cut = (src, L, op, hard = .74) => { const m = cv(), k = m.getContext('2d'); for (const [x, y, a, b] of L) { k.save(); k.translate(x, y); k.scale(a, b); const r = k.createRadialGradient(0, 0, hard, 0, 0, 1); r.addColorStop(0, '#000'); r.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = r; k.fillRect(-1, -1, 2, 2); k.restore(); } const c = cv(), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = op; g.drawImage(m, 0, 0); return c; };
