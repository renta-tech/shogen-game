// 古び：世界の位置で決まるむらを、材質に重ねる。同じ絵柄がくり返して見えないように、塗り、はがれ、かび、雨じみ、水たまりを場所ごとに変える
import * as THREE from 'three';
let NT = null;
function noiseTex() { // 上下左右がつながる、なめらかなむら。R:大きいむら G:別の大きいむら B:細かい A:すじ
  if (NT) return NT; const S = 256, d = new Uint8Array(S * S * 4); let sd = 977; const r = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }, lat = n => Float32Array.from({ length: n * n }, r), sm = f => f * f * (3 - 2 * f), v = (L, n, x, y) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), f = sm(X - i), g = sm(Y - j), a = i % n, b = j % n, c = (i + 1) % n, e = (j + 1) % n; return (L[b * n + a] * (1 - f) + L[b * n + c] * f) * (1 - g) + (L[e * n + a] * (1 - f) + L[e * n + c] * f) * g; };
  const mk = q => { const O = q.map(n => [n, lat(n)]), W = q.map((_, i) => Math.pow(.56, i)), T = W.reduce((a, b) => a + b); return (x, y) => O.reduce((s, [n, L], i) => s + v(L, n, x, y) * W[i], 0) / T; }, f = [mk([5, 11, 23, 47, 97]), mk([4, 9, 19, 41, 83]), mk([31, 61, 127]), mk([7, 15, 33, 71])]; const st = f.map(() => [9, -9]), buf = f.map(() => new Float32Array(S * S));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) f.forEach((q, i) => { const a = q(x / S, y / S); buf[i][y * S + x] = a; st[i][0] = Math.min(st[i][0], a); st[i][1] = Math.max(st[i][1], a); }); for (let i = 0; i < S * S; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = 255 * (buf[k][i] - st[k][0]) / (st[k][1] - st[k][0]);
  NT = new THREE.DataTexture(d, S, S); NT.wrapS = NT.wrapT = THREE.RepeatWrapping; NT.magFilter = THREE.LinearFilter; NT.minFilter = THREE.LinearMipmapLinearFilter; NT.generateMipmaps = true; NT.anisotropy = 4; NT.needsUpdate = true; return NT; }
const HEAD = `varying vec3 vWp;varying vec3 vWn;uniform sampler2D nT;float gR;float gRk;
vec3 pick(float f,vec3 a,vec3 b,vec3 c,vec3 d){return f<.5?a:f<1.5?b:f<2.5?c:d;}
float pickf(float f,vec4 a){return f<.5?a.x:f<1.5?a.y:f<2.5?a.z:a.w;}
float ring(float n,float t,float w){return smoothstep(t-w,t,n)*(1.-smoothstep(t,t+w*.35,n));}`;
const PRE = `gR=0.;gRk=0.;vec3 wn=abs(normalize(vWn));vec2 wq=wn.y>.7?vWp.xz:wn.x>wn.z?vWp.zy:vWp.xy;wq+=wn.x>wn.z?vec2(vWp.x*.37):vec2(0.);vec4 nA=texture2D(nT,wq*.107),nB=texture2D(nT,wq*.41+.37),nC=texture2D(nT,wq*1.63+.11);float lum=dot(diffuseColor.rgb,vec3(.33));float fl=floor((vWp.y+.02)/2.9);float hh=vWp.y-fl*2.9;`;
const KIND = {
  // 廊下の壁：腰の高さまで階ごとの色。上は白っぽい塗り。はがれ、かび、雨だれ
  wall: `vec3 pc=pick(fl,vec3(.115,.205,.140),vec3(.330,.215,.095),vec3(.085,.165,.235),vec3(.275,.085,.070));float bad=pickf(fl,vec4(.00,.03,.17,.10));float edge=1.17+(nB.b-.5)*.006;float low=1.-smoothstep(edge-.004,edge+.004,hh);
float pn=nA.r*.42+nB.g*.40+nC.b*.18+bad+(1.-smoothstep(0.,.35,hh))*.10;float pl=smoothstep(.640,.655,pn),pu=smoothstep(.700,.722,nA.g*.45+nB.r*.40+nC.a*.15+bad*.8);float sh=.45+lum*1.75;
vec3 bare=diffuseColor.rgb*vec3(.86,.84,.80);vec3 up=vec3(.36,.345,.30)*sh;up=mix(up,bare*.82,pu*.92);vec3 lo=mix(pc*sh,bare,pl);float ed=ring(pn,.640,.020)*low+ring(nA.g*.45+nB.r*.40+nC.a*.15+bad*.8,.700,.024)*(1.-low);
diffuseColor.rgb=mix(up,lo,low)*(1.-.55*ed);diffuseColor.rgb*=1.-.55*smoothstep(.010,.0,abs(hh-edge))*low;
float st=texture2D(nT,vec2(wq.x*.9,wq.y*.055+fl*.31)).a;st=smoothstep(.62,.92,st)*smoothstep(-.2,1.6,hh);diffuseColor.rgb*=1.-vec3(.50,.55,.62)*st;
float mo=nB.r*.55+nC.g*.30+nA.b*.15+.30*(1.-smoothstep(0.,.55,hh))+.22*smoothstep(1.75,2.42,hh)+pickf(fl,vec4(-.02,-.05,.05,.12));mo=smoothstep(.70,.98,mo);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.020,.024,.016)*(.6+lum),mo*.80);gRk=1.;gR=mix(mix(.88,.46,low*(1.-pl)),.95,mo);`,
  // 塗り分けのない壁（階段、ベランダ、柱）
  conc: `float pu=smoothstep(.62,.66,nA.g*.45+nB.r*.40+nC.a*.15);diffuseColor.rgb*=mix(vec3(1.12,1.10,1.04),vec3(.72,.70,.66),pu);float st=texture2D(nT,vec2(wq.x*.8,wq.y*.05)).a;diffuseColor.rgb*=1.-vec3(.48,.52,.58)*smoothstep(.60,.92,st);float mo=smoothstep(.66,.95,nB.r*.55+nC.g*.30+nA.b*.15+.24*(1.-smoothstep(0.,.5,hh)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.028,.018),mo*.72);`,
  // 天井：水のしみ（ふちだけ濃い）、はがれ、くもの巣のようなひび
  ceil: `float cn=nA.r*.55+nB.r*.33+nC.g*.12;float in1=smoothstep(.56,.60,cn),rg=ring(cn,.585,.045)+ring(cn,.68,.030)*.7;diffuseColor.rgb*=mix(1.06,.60+.5*nC.b,smoothstep(.42,.9,nB.g)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.56,.36),in1*.75);diffuseColor.rgb*=1.-vec3(.38,.50,.62)*rg;float pk=nA.g*.42+nB.a*.36+nC.b*.22+pickf(fl,vec4(-.06,-.05,.05,.03));float pq=smoothstep(.655,.668,pk);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.105,.090)*(.6+lum),pq*.85);diffuseColor.rgb*=1.-.6*ring(pk,.655,.018);`,
  // 廊下の床：雨がふきこむ側ほど、水たまり
  floor: `float w=nA.r*.46+nB.g*.36+nC.a*.18+(vWp.x+.1)*.115;float pd=smoothstep(.575,.635,w),dm=smoothstep(.44,.60,w);diffuseColor.rgb*=.82+.42*nB.b;float tr=smoothstep(.75,.15,abs(vWp.x+.12));diffuseColor.rgb*=mix(vec3(.80,.78,.74),vec3(1.10,1.09,1.05),tr*(.5+.5*nB.r));diffuseColor.rgb*=mix(1.,.42,dm);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.010,.012,.012),pd*.55);diffuseColor.rgb*=1.-.45*smoothstep(-.92,-1.14,vWp.x);gRk=1.;gR=mix(mix(.92,.40,dm),.055,pd);gRp=pd;`,
  // 部屋の壁紙：やに、手あか、しみ
  room: `float cn=nA.r*.5+nB.r*.36+nC.g*.14;diffuseColor.rgb*=mix(vec3(1.10,1.08,1.04),vec3(.74,.66,.52),smoothstep(.30,.95,nA.g*.7+nB.g*.3));diffuseColor.rgb*=1.-vec3(.26,.34,.46)*ring(cn,.60,.05);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.66,.46),smoothstep(.58,.62,cn)*.6);diffuseColor.rgb*=1.-.35*smoothstep(1.9,2.42,hh)*vec3(.7,.85,1.);float mo=smoothstep(.74,1.02,nB.r*.55+nC.g*.30+nA.b*.15+.30*(1.-smoothstep(0.,.30,hh)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.030,.020),mo*.65);`,
  // 床（畳、板、タイル）
  mat: `diffuseColor.rgb*=.70+.62*(nA.r*.5+nB.g*.5);float cn=nA.g*.55+nB.r*.45;diffuseColor.rgb*=1.-vec3(.30,.36,.42)*smoothstep(.66,.70,cn);diffuseColor.rgb*=1.-.3*ring(cn,.66,.04);`,
  // 扉、ふすま（動くので、物の中の位置で決める）
  panel: `float cn=nA.r*.5+nB.r*.36+nC.g*.14;diffuseColor.rgb*=.72+.50*(nA.g*.6+nB.g*.4);diffuseColor.rgb*=1.-vec3(.28,.34,.42)*ring(cn,.62,.04);diffuseColor.rgb*=1.-.35*smoothstep(.55,.85,nB.r*.5+nC.r*.5);`,
  // 男の服：肩からぬれている。すそとそでに、どろ。かびの点（vWp は、立っている形での位置×1.7）
  cloth: `float ay=(vWp.y-.9)/1.7;float n1=nA.r*.4+nB.g*.4+nC.a*.2;float st=texture2D(nT,vec2(wq.x*1.1,wq.y*.11)).a;float wet=smoothstep(.42,.60,n1*.42+st*.30+smoothstep(.62,1.52,ay)*.36);diffuseColor.rgb*=mix(vec3(1.02,1.0,.95),vec3(.46,.48,.47),wet);float mud=smoothstep(.50,.72,n1*.55+nC.g*.25+.42*(1.-smoothstep(.0,.62,ay)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.034,.022)*(.5+lum*2.2),mud*.72);float mo=smoothstep(.70,.86,nC.g*.5+nB.r*.5);diffuseColor.rgb*=1.-.62*mo;diffuseColor.rgb*=1.-.30*ring(n1,.60,.05);gRk=1.;gR=mix(.94,.56,wet);`,
  // 物：上の面にほこり、角の手あか
  prop: `diffuseColor.rgb*=.74+.50*nC.r*.6+.30*nB.b*.6;float up=smoothstep(.75,.98,normalize(vWn).y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.155,.125),up*.34*(.4+nB.g));diffuseColor.rgb*=1.-.40*smoothstep(.62,.80,nC.g*.6+nB.r*.4);` };
export function worn(m, kind, local) { const k0 = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { k0 && k0.call(m, s, r); s.uniforms.nT = { value: noiseTex() };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (local ? 'vWp=position*1.7+vec3(.3,.9,.1);vWn=objectNormal;' : 'vWp=(modelMatrix*vec4(transformed,1.)).xyz;vWn=mat3(modelMatrix)*objectNormal;'));
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nfloat gRp;' + HEAD).replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_COLOR\ndiffuseColor.rgb*=vColor.rgb;\n#endif\ngRp=0.;{' + PRE + KIND[kind] + '}').replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(gRk>0.)roughnessFactor=gR;')
    .replace('#include <normal_fragment_maps>', 'vec3 nG0=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nG0,gRp));'); }; m.customProgramCacheKey = () => 'worn-' + kind + (local || ''); return m; }
