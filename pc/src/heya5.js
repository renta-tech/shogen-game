// 結末の部屋：聞き取りの部屋の、仕切りの反対側。すりガラスのむこうの影が、子どもから大人へのびる
import { THREE, L, R, rnd, canvasTex, grime, speck, FONT } from './mats.js';
const PI = Math.PI, GZ = -1.05; export const RX5 = 520;
export function buildHeya(K) {
  const { E, D, W } = K, g = W.group(E.scene), own = []; g.position.x = RX5; g.visible = false; const m = (c, o) => { const q = L(c, o); q.envMap = K.env; q.envMapIntensity = .35; return q; }, T = canvasTex, add = (geo, mat, x, y, z, p = g, cs = true) => { const b = new THREE.Mesh(geo, mat); b.position.set(x, y, z); b.castShadow = cs; b.receiveShadow = true; p.add(b); return b; }, box = (w, h, d, mat, x, y, z, p, cs) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p, cs), pl = (w, h, mat, x, y, z, rx = 0, ry = 0, p = g) => { const b = add(new THREE.PlaneGeometry(w, h), mat, x, y, z, p, false); b.rotation.set(rx, ry, 0); return b; };
  const fr = m(0x24221d, { roughness: .5 }), wallT = T(512, 512, (c, w, h) => { c.fillStyle = '#4d4b40'; c.fillRect(0, 0, w, h); grime(c, w, h, 50, '14,12,8', .45); speck(c, w, h, 14); }), wm = m(0xffffff, { map: wallT, roughness: .95 });
  pl(3.4, 3, wm, 0, 1.5, GZ - .02); for (const s of [-1, 1]) pl(3, 3, wm, s * 1.7, 1.5, .4, 0, -s * PI / 2); pl(3.4, 3.2, m(0x2a2822, { roughness: .6 }), 0, 0, .4, -PI / 2); pl(3.4, 3.2, wm, 0, 2.7, .4, PI / 2);
  // すりガラスと、むこうの影。影は子どもから大人へのびる
  const GW = 1.62, GH = 2.02, GY = 1.42, u = { k: { value: 0 }, hd: { value: 0 }, near: { value: 0 }, t: { value: 0 }, lamp: { value: 1 }, sway: { value: 0 }, nod: { value: 0 }, off: { value: 0 }, sz: { value: new THREE.Vector2(GW, GH) } };
  const glM = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v;uniform vec2 sz;void main(){v=vec2((uv.x-.5)*sz.x,uv.y*sz.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float k,hd,near,t,lamp,sway,nod,off;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float el(vec2 p,vec2 r){float q=length(p/r);return (q-1.)*min(r.x,r.y);}
float cap(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r0,r1,h);}
float sm(float a,float b,float q){float h=clamp(.5+.5*(b-a)/q,0.,1.);return mix(b,a,h)-q*h*(1.-h);}
float body(vec2 p){float kk=k;p.x-=sway*(.4+p.y*.35)+off;
 float hy=mix(.545,1.335,kk);vec2 c=vec2(-.012*nod,hy-nod*.03);
 float d=el(p-c,vec2(mix(.090,.080,kk),mix(.104,.112,kk))); // 頭
 d=sm(d,el(p-c-vec2(0.,mix(.012,.020,kk)),vec2(mix(.108,.096,kk),mix(.108,.108,kk))),.02); // 髪
 vec2 hb=vec2(mix(.074,.062,kk),mix(-.055,-.085,kk));vec2 q=vec2(abs(p.x-c.x),p.y-c.y);d=sm(d,cap(q,vec2(hb.x,.02),vec2(hb.x+.006,hb.y),.034,.024),.025);
 float sy=mix(.355,1.085,kk),sw=mix(.082,.128,kk);
 float n=cap(p,vec2(0.,hy-.06),vec2(0.,sy+.01),mix(.036,.036,kk),mix(.044,.050,kk));
 float t2=cap(q=vec2(abs(p.x),p.y),vec2(0.,sy+.025),vec2(sw,sy-.012),.042,mix(.040,.047,kk));
 t2=sm(t2,cap(p,vec2(0.,sy-.06),vec2(0.,mix(.16,.78,kk)),mix(.100,.128,kk),mix(.108,.098,kk)),.05);
 t2=sm(t2,cap(p,vec2(0.,mix(.10,.76,kk)),vec2(0.,mix(-.35,.36,kk)),mix(.118,.112,kk),mix(.13,.165,kk)),.08);t2=sm(t2,cap(p,vec2(0.,mix(-.3,.36,kk)),vec2(0.,-.4),mix(.13,.160,kk),.150),.05);
 d=sm(d,sm(n,t2,.055),.012);
 d=min(d,cap(p,vec2(-sw-.012,sy-.03),vec2(-sw-.052,mix(.13,.80,kk)),.037,.028));d=min(d,cap(p,vec2(-sw-.052,mix(.13,.80,kk)),vec2(-sw-.020,mix(-.05,.57,kk)),.028,.021));
 vec2 e=mix(vec2(sw+.050,mix(.13,.80,kk)),vec2(.300,.885),hd),w=mix(vec2(sw+.018,mix(-.05,.57,kk)),vec2(.298,1.105),hd);
 d=min(d,min(cap(p,vec2(sw+.012,sy-.03),e,.037,.029),cap(p,e,w,.029,.020)));return d;}
float fin(vec2 p){p-=vec2(.300,1.175);float d=el(p,vec2(.040,.047));d=sm(d,cap(p,vec2(-.004,-.03),vec2(-.002,-.09),.030,.026),.02);
 d=min(d,cap(p,vec2(-.026,.034),vec2(-.036,.100),.0095,.0078));d=min(d,cap(p,vec2(-.008,.040),vec2(-.010,.116),.0100,.0080));d=min(d,cap(p,vec2(.011,.038),vec2(.017,.108),.0098,.0078));d=min(d,cap(p,vec2(.028,.028),vec2(.041,.084),.0086,.0070));d=min(d,cap(p,vec2(-.030,-.012),vec2(-.070,.030),.0110,.0085));return d;}
void main(){float rb=sin(v.x*420.);vec2 p=v+vec2(rb*.0035,0.)+(vec2(ns(v*38.),ns(v*38.+7.))-.5)*.006;
 vec2 lq=(v-vec2(.34,.78))*vec2(1.25,1.);float g=.10+1.25*exp(-dot(lq,lq)*1.9);g*=.90+.10*rb;g*=.82+.18*ns(v*vec2(60.,3.));
 vec3 col=mix(vec3(.50,.42,.26),vec3(1.12,.82,.44),clamp(g*1.1-.2,0.,1.))*g;
 float sf=mix(.042,.022,near);float a=smoothstep(sf,-sf*.7,body(p));col*=1.-a*mix(.90,.955,near);
 float f=smoothstep(.0045,-.0045,fin(v+vec2(rb*.0008-off,0.)));float ff=smoothstep(.030,-.012,fin(v-vec2(off,0.)));col*=1.-ff*hd*.55;col=mix(col,vec3(.055,.036,.026)*(1.+.5*ns(v*90.)),f*hd*.96);
 float ed=smoothstep(0.,.10,min(min(v.x+.81,.81-v.x),min(v.y,2.02-v.y)));col*=.35+.65*ed;gl_FragColor=vec4(col*lamp*.60,1.);}` }); own.push(glM);
  const gl = pl(GW, GH, glM, 0, GY, GZ); gl.receiveShadow = false; for (const s of [-1, 1]) box(.06, 2.7, .07, fr, s * (GW / 2 + .02), 1.35, GZ); box(GW + .1, .06, .07, fr, 0, GY - GH / 2 - .02, GZ); box(GW + .1, .06, .07, fr, 0, GY + GH / 2 + .02, GZ);
  // 低い机、紙、クレヨン
  const woodT = T(512, 256, (c, w, h) => { c.fillStyle = '#5a4a36'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.strokeStyle = `rgba(${rnd() < .5 ? '24,16,8' : '140,120,88'},${R(.03, .16)})`; c.lineWidth = R(.5, 2); const y = R(0, h); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + R(-6, 6)); c.stroke(); } grime(c, w, h, 14, '12,8,4', .35); }); box(1.5, .035, .62, m(0xffffff, { map: woodT, roughness: .5 }), 0, .40, GZ + .33); for (const x of [-.70, .70]) box(.05, .40, .5, fr, x, .20, GZ + .33);
  const PY = .4185, pc = document.createElement('canvas'); pc.width = 768; pc.height = 1024; const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8; own.push(pt); const sheet = pl(.285, .38, m(0xffffff, { map: pt, roughness: .9 }), .02, PY + .001, GZ + .34, -PI / 2); sheet.rotation.z = .07;
  { const b = new THREE.Group(); b.position.set(-.36, PY, GZ + .30); b.rotation.y = .35; g.add(b); const bx = T(256, 160, (c, w, h) => { c.fillStyle = '#c9b26a'; c.fillRect(0, 0, w, h); c.fillStyle = '#8e2418'; c.fillRect(0, h * .62, w, h * .2); c.fillStyle = '#3a2f1a'; c.font = `700 34px ${FONT}`; c.textAlign = 'center'; c.fillText('クレヨン', w / 2, 66); grime(c, w, h, 26, '60,36,12', .5); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(230,220,190,${R(.1, .5)})`; c.fillRect(rnd() < .5 ? R(0, 8) : R(w - 8, w), R(0, h), R(2, 8), R(2, 6)); } speck(c, w, h, 14); }), wm2 = m(0x9a8752, { roughness: .9 }); box(.17, .016, .10, wm2, 0, .008, 0, b); for (const [w, d, x, z] of [[.17, .004, 0, .05], [.17, .004, 0, -.05], [.004, .10, .085, 0], [.004, .10, -.085, 0]]) box(w, .024, d, wm2, x, .012, z, b); const cs = [0x8e2418, 0xc8622a, 0xc8a02c, 0x3f6a34, 0x2c4a86, 0x6a4a86, 0x7a4a26]; cs.forEach((q, i) => { const r = add(new THREE.CylinderGeometry(.0058, .0058, [.072, .06, .075, .05, .066, .078, .04][i], 10), m(q, { roughness: .6 }), -.066 + i * .0166, .024, .002 + [0, .004, 0, .01, .003, 0, .014][i], b); r.rotation.x = PI / 2; }); const lid = box(.176, .012, .106, m(0xffffff, { map: bx, roughness: .85 }), .015, .006, .135, b); lid.rotation.y = -.25; }
  const cry = new THREE.Group(); cry.position.set(.235, PY + .006, GZ + .40); cry.rotation.set(0, .6, PI / 2); g.add(cry); { const w1 = m(0x1c1b1b, { roughness: .9 }), b1 = m(0x0b0b0c, { roughness: .5 }); add(new THREE.CylinderGeometry(.0062, .0062, .050, 12), w1, 0, 0, 0, cry); add(new THREE.CylinderGeometry(.0056, .0018, .012, 12), b1, 0, -.031, 0, cry); add(new THREE.CylinderGeometry(.0056, .0056, .006, 12), b1, 0, .028, 0, cry); }
  // 作成票。「証言者」の欄だけ、少女から、みのりに書きかわる
  let form0 = null; const form = () => { const bg = D.bg, gd = D.guide; D.bg = D.form('対象　電話に出た人', '証言者'); D.guide = false; D.paint(); const c = document.createElement('canvas'); c.width = 768; c.height = 1024; c.getContext('2d').drawImage(D.cv, 0, 0); D.bg = bg; D.guide = gd; D.paint(); return c; };
  const draw = (a, n, sg = 1) => { if (!form0) form0 = form(); const c = pc.getContext('2d'); c.globalAlpha = 1; c.drawImage(form0, 0, 0); sign(c, sg); c.font = `22px ${FONT}`; c.textBaseline = 'middle'; const x = 246 + c.measureText('証言者\u3000').width; if (a > 0) { c.globalAlpha = a; c.fillStyle = 'rgba(40,36,30,.85)'; c.fillText('少女', x, 130); c.globalAlpha = 1; } if (n > 0) { c.save(); c.font = '22px Klee,Yomogi,sans-serif'; const w = c.measureText('みのり').width; c.beginPath(); c.rect(x - 4, 104, (w + 8) * n, 52); c.clip(); c.fillStyle = 'rgba(16,16,24,.95)'; c.fillText('みのり', x - 1, 129); c.fillText('みのり', x - .5, 129.4); c.restore(); } pt.needsUpdate = true; };
  return { g, u, GZ, PY, draw, form, reset() { form0 = null; u.k.value = u.hd.value = u.near.value = u.nod.value = u.off.value = u.sway.value = 0; u.lamp.value = 1; draw(1, 0); }, canvas: pc };
}
// 作成者の線。字は、読ませない
export function sign(g, k = 1) { if (k <= 0) return; g.save(); g.strokeStyle = 'rgba(16,16,22,.93)'; g.lineCap = g.lineJoin = 'round'; const n = 90, X = 556, Y = 60, p = u => { const a = u * 15; return [X + u * 172 + Math.sin(a) * 9 * (1 - u * .5), Y - 3 + Math.sin(a * 1.31 + .6) * 13 * (1 - u * .72) + Math.sin(a * 2.7) * 4 + u * 5]; }; for (let i = 1; i <= n * k; i++) { const a = p((i - 1) / n), b = p(i / n); g.lineWidth = 2.4 + 1.5 * Math.sin(i * .9); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } g.restore(); }
