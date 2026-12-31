// 鏡と、暗い窓。写る側のカメラから、もう一度小さく描く
import * as THREE from '../lib/three.module.js';
const n = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Vector3(), v = new THREE.Vector3(), t = new THREE.Vector3(), m4 = new THREE.Matrix4(), pl = new THREE.Plane(), cp = new THREE.Vector4(), q4 = new THREE.Vector4();
export class Mirror {
  constructor(w, h, { res = 384, tint = 0xffffff, dirt = null, back = null, k = 1 } = {}) {
    this.rt = new THREE.WebGLRenderTarget(res, Math.round(res * h / w), { type: THREE.HalfFloatType, samples: 2 }); this.cam = new THREE.PerspectiveCamera(); this.on = true; this.skip = [];
    this.mat = new THREE.ShaderMaterial({ uniforms: { map: { value: this.rt.texture }, dirt: { value: dirt }, back: { value: back }, hb: { value: back ? 1 : 0 }, hd: { value: dirt ? 1 : 0 }, tint: { value: new THREE.Color(tint) }, k: { value: k }, bk: { value: 1 }, M: { value: new THREE.Matrix4() } },
      vertexShader: 'uniform mat4 M;varying vec4 q;varying vec2 v;void main(){v=uv;q=M*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D map,dirt,back;uniform vec3 tint;uniform float k,hb,hd,bk;varying vec4 q;varying vec2 v;void main(){vec3 c=texture2D(map,q.xy/q.w).rgb*tint*k;if(hb>.5)c+=texture2D(back,v).rgb*bk;if(hd>.5){vec4 d=texture2D(dirt,v);c=mix(c,d.rgb,d.a);}gl_FragColor=vec4(c,1.);}' });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat);
  }
  render(r, scene, cam) {
    const m = this.mesh; if (!this.on || !m.visible) return; m.updateWorldMatrix(true, false); p.setFromMatrixPosition(m.matrixWorld); n.set(0, 0, 1).transformDirection(m.matrixWorld); c.setFromMatrixPosition(cam.matrixWorld); v.subVectors(p, c); if (v.dot(n) > -.02) return; t.set(0, 0, -1).transformDirection(cam.matrixWorld); if (v.clone().normalize().dot(t) < -.1 && v.length() > 1.5) return;
    const k = this.cam; v.reflect(n).negate().add(p); k.position.copy(v); t.set(0, 0, -1).applyMatrix4(m4.extractRotation(cam.matrixWorld)).add(c); const tg = new THREE.Vector3().subVectors(p, t).reflect(n).negate().add(p); k.up.set(0, 1, 0).applyMatrix4(m4).reflect(n); k.lookAt(tg); k.near = cam.near; k.far = cam.far; k.updateMatrixWorld(); k.projectionMatrix.copy(cam.projectionMatrix);
    this.mat.uniforms.M.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse).multiply(m.matrixWorld);
    pl.setFromNormalAndCoplanarPoint(n, p).applyMatrix4(k.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = k.projectionMatrix.elements; q4.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q4)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1 - .003; e[14] = cp.w;
    const a = r.shadowMap.autoUpdate, o = r.getRenderTarget(); r.shadowMap.autoUpdate = false; m.visible = false; this.before && this.before(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, k); this.after && this.after(); m.visible = true; r.setRenderTarget(o); r.shadowMap.autoUpdate = a;
  }
  dispose() { this.rt.dispose(); this.mat.dispose(); this.mesh.geometry.dispose(); }
}
