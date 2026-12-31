// 2章からの共通の流れ：聞き取り → 遊び → 聞き取り → 過去の映像 → 発見の紙 → 章の終わり
import { CH as SC } from './script.js';
import { DEAD } from './text.js';
const LOAD = { 2: () => import('./ch2.js'), 3: () => import('./ch3.js'), 4: () => import('./ch4.js'), 5: () => import('./ch5.js') };
export const CHAP = SC;
export async function runner(E, n, on) { const m = await LOAD[n](), C = new m.default(E, n, SC[n]); await C.load(on); on(1); return C; }
export class Chapter {
  constructor(E, n, sc) { Object.assign(this, { E, n, sc, cp: 'play', breath: false, mu: {}, filmP: null, c: null }); }
  async load() {} bound() {} step() {} light(dt) { this.E.hallLight(dt); } onLunge() {}
  music() { const { S } = this.E; for (const k of ['talk_b', 'hall_a', ...Object.keys(this.mu)]) { const v = this.mu[k] || 0; S.bgm(k, v, v ? 2.2 : this.mt || .6); } }
  part() { return this.sc.lie ? Object.keys(this.sc.lie.value)[0] : null; }
  async id(k, o = {}) { const { S, say } = this.E; await say(S.who(k), S.text(k), { ...o, id: k }); }
  desk() { const { G, D, S, M, $ } = this.E; this.E.newFlow(); G.mode = 'desk'; $('hud').hidden = true; G.ox = null; G.low = 0; G.py = 1.56; this.breath = false; M.st = 'off'; this.E.pre = null; D.lampK = 0; D.lampTo = 1; D.zoom = D.zoomTo = 0; D.nodTo = 0; D.reelTo = 1; S.bed({ drone: .015, hum: 0, wind: 0 }); S.set('rainG', .05); S.set('tapeG', .4); S.set('tvG', 0); S.set('waterG', 0); }
  async start(again) {
    const { E, sc } = this, { G, D, S, wait, fadeTo, SV } = E; G.again = again || !!(SV.get().pics || {})[this.n]; this.desk(); this.hideAll(); E.setK(sc); G.face = {}; for (const k in sc.NAME) G.face[k] = 'blank'; G.rules = []; E.log = []; D.reset(); D.paint(); if (!again) SV.at(this.n, ''); await wait(.2); fadeTo(1, 2.5); await wait(again ? .5 : 1.1); await this.intro(sc.intro, again);
  }
  async intro(list) {
    const { E, sc } = this, { G, D, S, wait } = E;
    for (let i = 0; i < list.length; i++) { const k = list[i];
      if (k[0] === '>') { await E.choose(k.slice(1)); continue; }
      if (i === list.length - 1) { D.zoomTo = 1; S.rise(2.2, .25); await this.id(k, { low: true, t: 1.9 }); break; }
      const lie = sc.lie && sc.lie.line === k; if (lie) { D.nodTo = 1; D.reelTo = .55; await wait(1.1); } await this.id(k, { nod: lie ? 1 : 0 }); if (lie) D.reelTo = 1;
    }
    await this.dark(); this.begin('play');
  }
  async dark() { const { D, S, G, wait, fadeTo } = this.E; D.lampK = D.lampTo = 0; S.hit(.9); S.set('tapeG', 0, .25); S.set('rainG', .02); await wait(1.1); G.sheet = D.sheet(); fadeTo(0, 9); await wait(.7); }
  resume(cp) { this.begin(cp); } retry() { this.begin(this.cp, true); } hideAll() {}
  mode(o = {}) { const { G, $, M, SV } = this.E; this.E.newFlow(); this.breath = false; this.fov = 0; Object.assign(G, { mode: 'play', yaw: 0, yawV: 0, pitch: 0, py: 1.56, hid: null, hk: 0, sus: 0, breath: 1, night: 1, aside: 0, bad: 0, shake: 0, hold: false, off: 0, dim: 1, enter: null, turn: null, mx: 0, mz: 0, walk: 0, ox: 0, low: 0, zoom: 0 }, o); M.st = 'off'; M.sh = 0; M.z = -99; if (!G.clock) G.clock = G.t; $('hud').hidden = false; }
  save(cp) { this.cp = cp; this.E.SV.at(this.n, cp); }
  // つかまった：顔が来て、あの子の一言だけが残る
  fail(k) {
    const { E, sc } = this, { G, S, wait, $ } = E; if (G.mode !== 'play') return; E.newFlow(); this.breath = false; G.tries++; G.mode = 'lunge2'; G.lt = 0; $('hud').hidden = true; G.shake = .8; G.bad = 1; G.sus = 0; G.focus = null; this.mu = {}; this.mt = .04; this.onLunge(k);
    (async () => { await wait(this.lungeT || 1.2); G.fade = G.fadeTo = 0; await wait(.9); this.mt = 0; S.bed({ drone: .03, hum: 0, wind: 0 }); S.set('rainG', .04); S.set('tvG', 0); S.set('waterG', 0); this.hideAll(); G.mode = 'dead'; const h = (sc.HINT[k] || [])[0], el = $('dead'); E.phr(el.children[0], S.text(h)); E.phr(el.children[1], (DEAD[this.n] || {})[k] || ''); el.children[2].textContent = 'もう一度'; el.hidden = false; S.line('子', S.text(h), { dry: true, id: h }); E.SV.at(this.n, this.cp); })();
  }
  pre() { return this.filmP || (this.filmP = Promise.resolve(this.film()).then(c => (this.c = c)).catch(e => { console.warn(e); this.filmP = null; return null; })); }
  async cinema() { const { E } = this, { S, G, M } = E, c = await Promise.race([this.pre(), new Promise(r => setTimeout(() => r(null), 25000))]); if (!c) return; E.newFlow(); this.hideAll(); this.E.pre = null; M.st = 'off'; S.set('tapeG', 0); S.set('tvG', 0); E.PN.film.begin(this.n); c.begin(); await E.CN.play(c.list, { skip: true }); E.PN.film.end(); G.fade = G.fadeTo = 0; c.clear(); S.hush(); S.set('waterG', 0); S.set('rainG', .04, .2); S.bed({ drone: .015, hum: 0, wind: 0 }); E.past(0); }
  async finish() {
    const { E, sc } = this, { G, D, S, wait, fadeTo } = E, T = G.t - G.clock; this.save('end'); this.hideAll(); this.desk(); D.paint(); await wait(.4); fadeTo(1, 2); await wait(1.6); await this.after(); const l = sc.after.all, k = this.key();
    for (const q of sc.after[k] || []) await this.id(q, { nod: 1 }); for (let i = 0; i < l.length; i++) { if (i === l.length - 1) { D.lampTo = .35; await wait(.7); } await this.id(l[i]); }
    D.lampK = D.lampTo = 0; S.hit(.7); S.set('tapeG', 0, .25); await wait(1.2); fadeTo(0, 6); await wait(.6); S.set('rainG', 0, .3); const p = sc.paper, b = Object.values(G.face).includes('blank'); await E.found(p[0].replace(/、?発見。$/, ''), p.slice(1, -1), b ? sc.blankNote.replace(/[（）]/g, '') : '', p[p.length - 1]); const film = () => E.story(this.n, () => this.cinema()); await film(); E.end(this.n, T, () => this.start(true), film);
  }
  key() { return this.E.G.face[this.part()]; } async after() {}
  dispose() { this.hideAll(); if (this.c) this.c.dispose(); else if (this.filmP) this.filmP.then(c => c && c.dispose()); this.c = this.filmP = null; }
}
