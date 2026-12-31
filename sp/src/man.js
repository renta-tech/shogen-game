// あごの男。描いた部品（目・口・耳）が、そのまま顔と体に出る。描かなかった所は、紙のままになる。
import * as THREE from '../lib/three.module.js';
import { Creature, loadCreature } from './creature.js';
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), v0 = new THREE.Vector3();
export class Man extends Creature {
  constructor(...a) { super(...a); this.face = { eyes: 'open', mouth: 'open', ears: 'open' }; this.lid = 0; this.shout = 0; this.shoutTo = 0; this.u = { value: new THREE.Vector3() }; this.ul = { value: 0 }; this.ug = { value: 0 }; this.grope = 0; this.gropeTo = 0; this.headY = 0; }
  setFace(f) { Object.assign(this.face, f); const F = this.face, m = this.mesh.morphTargetInfluences, b = k => F[k] === 'blank' ? 1 : 0; m[0] = b('eyes'); m[1] = b('mouth'); m[2] = b('ears'); this.u.value.set(m[0], m[1], m[2]); this.lid = F.eyes === 'open' ? 0 : 1; if (this.patch) { this.patch.eyes.visible = !!m[0]; this.patch.mouth.visible = !!m[1]; } if (F.mouth !== 'open') this.jaw = 0; }
  openEyes() { this.lid = 0; this.snap = 1; }
  place(x, z, ry) { this.root.position.set(x, 0, z); this.root.rotation.y = ry; }
  update(dt) {
    if (this.face.mouth !== 'open') { this.jawTo = 0; this.jaw = 0; } this.shout += (this.shoutTo - this.shout) * (1 - Math.exp(-dt * 9)); this.grope += (this.gropeTo - this.grope) * (1 - Math.exp(-dt * 4));
    const j0 = this.jaw; if (this.face.mouth === 'open') this.jaw = Math.min(1.25, this.jaw + this.shout * .5 + (this.shout > .1 ? Math.sin(this.t * 41) * .05 * this.shout : 0));
    super.update(dt); if (this.face.mouth === 'open') this.jaw = j0 + (this.jawTo - j0) * (1 - Math.exp(-dt * 4));
    const B = this.B, hq = B.Head.getWorldQuaternion(new THREE.Quaternion()).multiply(this.headFix ? this.headFix.clone().invert() : this.restHead().invert()), hy = Y.clone().applyQuaternion(hq), hz = Z.clone().applyQuaternion(hq), hx = X.clone().applyQuaternion(hq);
    const mv = (n, x, y, z) => { const b = B[n]; b.getWorldPosition(v0); v0.addScaledVector(hx, x).addScaledVector(hy, y).addScaledVector(hz, z); b.parent.worldToLocal(v0); b.position.copy(v0); b.updateWorldMatrix(false, true); };
    this.lidK = (this.lidK == null ? this.lid : this.lidK) + (this.lid - (this.lidK || 0)) * (1 - Math.exp(-dt * (this.lid ? 6 : 34)));
    this.ul.value = this.lidK; if (this.lidK > .5) for (const s of ['L', 'R']) B[s + 'Eye'].quaternion.copy(B[s + 'Eye'].userData.q);
    // 目がない男は、片手で壁をなでながら歩く（体の右手＝進む向きの右）
    if (this.grope > .01) { const face = this.root.getWorldQuaternion(new THREE.Quaternion()), ax = Z.clone().applyQuaternion(face), up = Y, s = this.gropeSide || 'R', k = s === 'R' ? -1 : 1, g = this.grope; this.rot(B[s + '_UpperArm'], ax, k * g * .95); this.rot(B[s + '_Forearm'], ax, k * g * .35); this.rot(B[s + '_UpperArm'], up, -k * g * (.35 + .12 * Math.sin(this.t * 1.7))); this.rot(B[s + '_Hand'], ax, k * g * .5); }
  }
}
// 名前, 中心の高さ, 半幅, 半高, 断面の半径x, z, 中心z, たね
const PATCH = [['eyes', 1.688, .0605, .0285, .0700, .0880, .0470, 1], ['mouth', 1.609, .046, .029, .0600, .0760, .0610, 2]];
export async function loadMan(base, opt = {}) {
  const extra = Promise.all([fetch(base + 'morph.json').then(r => r.json()), new THREE.TextureLoader().loadAsync(base + 'head_blank.jpg')]);
  const it = await loadCreature(base, { ...opt, kind: Man }), [mo, bl] = await extra; bl.colorSpace = THREE.SRGBColorSpace; bl.anisotropy = 4;
  const g = it.mesh.geometry; g.morphTargetsRelative = true; g.morphAttributes.position = mo.m.map(s => { const a = dec(s, Int16Array), f = new Float32Array(mo.n * 3); for (let i = 0; i < mo.n; i++) for (let c = 0; c < 3; c++) f[i * 3 + c] = a[i * 4 + c] * 1e-5; return new THREE.BufferAttribute(f, 3); });
  g.setAttribute('region', new THREE.BufferAttribute(dec(mo.r, Uint8Array), 4, true)); it.mesh.updateMorphTargets(); it.mesh.morphTargetInfluences = [0, 0, 0];
  const m = it.mats[0], skin = m.onBeforeCompile; m.onBeforeCompile = s => { // 描かなかった所だけ、紙の質感にすりかえる
    skin(s); s.uniforms.blankMap = { value: bl }; s.uniforms.blank = it.u; s.uniforms.lid = it.ul; s.uniforms.glint = it.ug;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 region;varying vec4 vReg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvReg=region;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vReg;uniform sampler2D blankMap;uniform vec3 blank;uniform float lid;uniform float glint;float gBl;float gLid;').replace('#include <map_fragment>', '#include <map_fragment>\nvec3 bc=texture2D(blankMap,vMapUv).rgb;float bl=dot(bc,vec3(.33));vec3 bk=vReg.xyz*blank;gLid=0.;if(vReg.w>.5){vec2 e=vMapUv-vec2(.262,.068);float ed=e.y+.010+e.x*e.x*1.5+bl*.003;float lo=mix(.075,-.004,lid);gLid=smoothstep(lo-.003,lo+.001,ed);float lw=1.-smoothstep(-.012,-.009,ed);gLid=max(gLid,lw*smoothstep(.6,.9,lid));vec3 sk=vec3(.25,.165,.150)*(.55+bl*1.1)*(1.-.45*smoothstep(.02,.07,abs(e.x)));float seam=exp(-pow((ed+.0065)/.0030,2.))*smoothstep(.5,.9,lid)+exp(-pow((ed-lo)/.0025,2.))*step(lid,.95);diffuseColor.rgb=mix(diffuseColor.rgb,mix(sk,vec3(.02,.008,.008),clamp(seam,0.,.95)),max(gLid,clamp(seam,0.,1.)));}gBl=smoothstep(.30,.55,max(max(bk.x,bk.y),bk.z)+(bl-.35)*.35);diffuseColor.rgb=mix(diffuseColor.rgb,bc,gBl);')
      .replace('#include <emissivemap_fragment>', 'if(vReg.w>.5)totalEmissiveRadiance+=vec3(.55,.62,.50)*glint*(1.-blank.x)*(1.-gLid)*dot(diffuseColor.rgb,vec3(1.2));').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.5,gLid),.85,gBl);').replace('#include <normal_fragment_maps>', 'vec3 nG=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nG,gBl*.85));');
  };
  // 描かなかった目と口をふさぐ、紙の肌
  it.root.updateMatrixWorld(true); it.patch = {};
  const nz = (x, y) => { const h = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return q - Math.floor(q); }, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  const bi = m && it.mesh.skeleton.bones.indexOf(it.B.Head), inv = it.mesh.skeleton.boneInverses[bi];
  for (const [k, cy, hw, hh, rx, rz, zc, tw] of PATCH) {
    const pg = new THREE.PlaneGeometry(2, 2, 40, 22), a = pg.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i), w = a.getY(i), x = u * hw * (1 - .22 * w ** 6), y = cy + w * hh, z = zc + rz * Math.sqrt(Math.max(.02, 1 - (x / rx) ** 2)) - w * w * .005 + (Math.abs(nz(u * 3 + 9, w * 2.2 + tw + u) - .5) * .009 - .001) + Math.max(0, Math.hypot(u, w) - .85) * .012; a.setXYZ(i, x, y, z); } pg.computeVertexNormals(); pg.applyMatrix4(it.mesh.bindMatrix.clone().premultiply(inv).multiply(it.mesh.matrixWorld.clone().invert()));
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g2 = c.getContext('2d'), im = g2.createImageData(512, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) { const u = x / 256 - 1, w = y / 128 - 1, r = Math.pow(Math.pow(Math.abs(u), 2.6) + Math.pow(Math.abs(w), 2.4), .4) + (nz(x / 22, y / 22 + tw * 9) - .5) * .16 + (nz(x / 6, y / 6) - .5) * .08, p2 = nz(x / 2.2, y / 2.2) * .5 + nz(x / 40, y / 40 + 3) * .5; let l = 205 + 26 * (p2 - .5) * 2; const s1 = nz(x / 70 + y / 24, y / 9 - x / 60), s2 = nz((x + y * .7) / 2.4, (x * -.7 + y) / 46); l -= 110 * Math.max(0, s1 - .52); l -= 130 * Math.max(0, s2 - .70) * (nz(x / 60 + 7, y / 60) > .45 ? 1.6 : .3); l -= 180 * Math.max(0, r - .72); const i = (y * 512 + x) * 4; im.data[i] = l; im.data[i + 1] = l * .955; im.data[i + 2] = l * .85; im.data[i + 3] = r < .93 ? 255 : 0; } g2.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .86, side: THREE.DoubleSide })); pm.castShadow = pm.receiveShadow = true; pm.frustumCulled = false; pm.visible = false; it.B.Head.add(pm); it.patch[k] = pm;
  }
  m.customProgramCacheKey = () => 'man-head'; return it;
}

// 3Dの顔そのものを、鉛筆の線に変換して紙に置く
export class Pencil {
  constructor(renderer, it) {
    this.r = renderer; this.it = it; this.S = 768; this.a = new THREE.WebGLRenderTarget(this.S, this.S, { samples: 4 }); this.b = new THREE.WebGLRenderTarget(this.S, this.S, { samples: 4 }); this.o = new THREE.WebGLRenderTarget(this.S, this.S);
    this.sc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(22, 1, .1, 10); const k = new THREE.DirectionalLight(0xffffff, 2.6); k.position.set(-1.1, 1.3, 2.0); this.sc.add(k, new THREE.HemisphereLight(0xffffff, 0x9a9a9a, 1.35)); this.nm = new THREE.MeshNormalMaterial();
    this.m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: { value: this.a.texture }, b: { value: this.b.texture }, px: { value: 1 / this.S }, gn: { value: 2.6 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform sampler2D a,b;uniform float px,gn;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float L(vec2 u){vec4 c=texture2D(a,u);return dot(c.rgb,vec3(.3,.59,.11));}
float st(vec2 p,float an,float f){float c=cos(an),s=sin(an);vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);q.y+=n(q*vec2(6.,2.))*.012;return n(vec2(q.x*9.,q.y*f))*.75+n(vec2(q.x*46.,q.y*f*1.02))*.25;}
void main(){vec2 u=v+(vec2(n(v*30.),n(v*30.+9.))-.5)*.0035;float al=texture2D(b,u).a;float l=clamp(pow(max(L(u)*gn,0.),.60),0.,1.);vec3 e=vec3(0.);float ed=0.,el=0.;for(int i=0;i<4;i++){vec2 d=(i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(.7,.7):vec2(.7,-.7))*px*1.7;vec4 p=texture2D(b,u+d),q=texture2D(b,u-d);ed+=length(p.xyz-q.xyz)+abs(p.a-q.a)*1.4;el+=abs(L(u+d)-L(u-d));}
float ln=smoothstep(.32,1.35,ed)*(.75+.5*n(v*90.))+smoothstep(.10,.42,el)*.75;float dk=1.-l;
float g=.62+.55*n(v*420.);float hh=smoothstep(1.02-dk*.95,1.42-dk*.95,st(v,.72,170.)+.12)*smoothstep(.12,.55,dk);hh+=smoothstep(1.12-dk*.9,1.45-dk*.9,st(v+3.,2.25,150.)+.12)*smoothstep(.42,.80,dk);hh+=smoothstep(.68,1.,dk)*.6;
float k=clamp((ln*.95+hh*.72)*g,0.,1.)*step(.02,al+ln);float fd=smoothstep(.03,.20,v.y);gl_FragColor=vec4(vec3(.10,.10,.115),pow(k,1.15)*.90*fd);}` });
    this.q = new THREE.Scene(); const me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); me.frustumCulled = false; this.q.add(me); this.pc = new THREE.Camera();
  }
  // 2章から：場面 root を、好きなカメラで鉛筆の絵にする
  snap(root, mats, set, gain = 2.6) { const { r } = this, par = root.parent, vis = root.visible; this.sc.add(root); root.visible = true; set(this.cam); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); const e = mats.map(m => m.envMapIntensity); mats.forEach(m => { m.envMapIntensity = 0; }); this.m.uniforms.gn.value = gain; const c = this.ink(); this.m.uniforms.gn.value = 2.6; mats.forEach((m, i) => { m.envMapIntensity = e[i]; }); if (par) par.add(root); else this.sc.remove(root); root.visible = vis; this.cam.fov = 22; this.cam.updateProjectionMatrix(); return c; }
  ink() { const { r } = this; r.setClearColor(0, 0); r.setRenderTarget(this.a); r.clear(); r.render(this.sc, this.cam); this.sc.overrideMaterial = this.nm; r.setRenderTarget(this.b); r.clear(); r.render(this.sc, this.cam); this.sc.overrideMaterial = null; r.setRenderTarget(this.o); r.clear(); r.render(this.q, this.pc);
    const S = this.S, bf = new Uint8Array(S * S * 4); r.readRenderTargetPixels(this.o, 0, 0, S, S, bf); r.setRenderTarget(null); const c = document.createElement('canvas'); c.width = c.height = S; const im = new ImageData(S, S); for (let y = 0; y < S; y++) im.data.set(bf.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); c.getContext('2d').putImageData(im, 0, 0); return c; }
  draw(face, jaw = .62) { // → canvas（透明の地に鉛筆）
    const { it, r } = this, par = it.root.parent, vis = it.root.visible, keep = { p: it.root.position.clone(), y: it.root.rotation.y, look: it.look, f: { ...it.face }, jaw: it.jaw, lk: it.lidK, tilt: it.tilt, lean: it.lean, reach: it.reach, a: { ...it.a } }; this.sc.add(it.root); it.root.visible = true; it.place(0, 0, 0); it.setFace(face); it.lidK = it.lid; it.jaw = it.jawTo = face.mouth === 'open' ? jaw : 0; it.tilt = 0; it.lean = 0; it.reach = 0; it.twK = 0; it.tw = 9; it.a.t = 1; it.b = null;
    this.cam.position.set(0, 1.86, 2.0); it.look = this.cam.position; it.update(.0001); const h = it.headPos(new THREE.Vector3()); this.cam.position.set(h.x, h.y - .035, h.z + 1.30); it.look = this.cam.position; it.update(.0001); this.cam.lookAt(h.x, h.y - .035, h.z); const e = it.mats[0].envMapIntensity; for (const m of it.mats) m.envMapIntensity = 0;
    r.setClearColor(0, 0); r.setRenderTarget(this.a); r.clear(); r.render(this.sc, this.cam); this.sc.overrideMaterial = this.nm; r.setRenderTarget(this.b); r.clear(); r.render(this.sc, this.cam); this.sc.overrideMaterial = null; r.setRenderTarget(this.o); r.clear(); r.render(this.q, this.pc);
    const S = this.S, bf = new Uint8Array(S * S * 4); r.readRenderTargetPixels(this.o, 0, 0, S, S, bf); r.setRenderTarget(null); const c = document.createElement('canvas'); c.width = c.height = S; const im = new ImageData(S, S); for (let y = 0; y < S; y++) im.data.set(bf.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); c.getContext('2d').putImageData(im, 0, 0);
    const pj = (n, dx = 0, dy = 0) => { const p = it.B[n].getWorldPosition(new THREE.Vector3()); p.x += dx; p.y += dy; p.project(this.cam); return [(p.x + 1) / 2 * S, (1 - p.y) / 2 * S]; }; c.marks = { L: pj('LEye'), R: pj('REye'), mouth: pj('MUpperLip'), chin: pj('MBottomLip', 0, -.045), nose: pj('MNose'), eL: pj('Head', .075, .09), eR: pj('Head', -.075, .09) };
    for (const m of it.mats) m.envMapIntensity = e; if (par) par.add(it.root); it.root.visible = vis; it.root.position.copy(keep.p); it.root.rotation.y = keep.y; it.look = keep.look; it.setFace(keep.f); it.lidK = keep.lk; it.tilt = keep.tilt; it.lean = keep.lean; it.reach = keep.reach; it.jaw = keep.jaw; return c;
  }
}
