// くずれる姿の、共通の道具。形の変え方を GLSL と JS の両方で持つ（画像づくりと当たりの計算には JS を使う）。
import * as THREE from '../lib/three.module.js';
// 骨で動かす前の形に手を入れる。uni={名前:{value}}, pars=関数の宣言, pre='transformed と objectNormal を変える文'
export function bend(mats, uni, pars, pre, post = '') {
  for (const m of mats) { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (old) old.call(m, s, r); Object.assign(s.uniforms, uni); const dec = Object.keys(uni).map(k => `uniform ${typeof uni[k].value === 'number' ? 'float' : uni[k].value.isVector4 ? 'vec4' : 'vec3'} ${k};`).join(''); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + dec + pars).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{vec3 kP=position;vec3 kN=objectNormal;' + pre + 'objectNormal=kN;}').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 kP=transformed;vec3 kN=normal;' + pre + 'transformed=kP;}').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + post); }; m.customProgramCacheKey = (k => () => k)('kz' + pre.length + post.length + (old ? old.toString().length : 0)); m.needsUpdate = true; }
}
export const ss = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
// くずれ具合。broken を 0〜1 で動かす。追われている間に少しずつ上げ、時々 jolt() で一段くずす
export const Breaks = K => class extends K {
  constructor(...a) { super(...a); this.broken = 0; this.brokenTo = 0; this.brokenRate = 1.2; this.kick = 0; }
  setBroken(v, rate = 1.2) { this.brokenTo = clamp(v, 0, 1); this.brokenRate = rate; }
  jolt(d = .15) { this.brokenTo = clamp(this.brokenTo + d, 0, 1); this.kick = 1; }
  stepBroken(dt) { this.kick = Math.max(0, this.kick - dt * 3.2); const r = this.brokenRate * (1 + this.kick * 6); this.broken += clamp(this.brokenTo - this.broken, -dt * r, dt * r); return this.broken; }
};
