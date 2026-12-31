// 「証言」の音。声・曲・効果音の素材を先に読み、位置（近さと向き）をつけて鳴らす。
import { Audio } from './audio.js';
import { LINES } from './lines.js';
import { LINES2 } from './lines2.js';
const ALL = [...LINES, ...LINES2];
const SFX = ['man1', 'man2', 'man3', 'man4', 'shoe1', 'shoe2', 'shoe3', 'shoe4', 'door', 'creak', 'creak2', 'knob', 'knob1', 'knock', 'inh', 'exh', 'rain', 'scrape', 'talk_b', 'hall_a', 'water', 'scream', 'paper', 'v/room'];
// 章ごとに読むもの。1章の声は lines.js の全部、2章からは章の番号で始まる声と、くり返し使う声
export const VO = n => n === 1 ? [...LINES, ...LINES2.filter(l => l[0][0] === '1')].map(l => 'v/' + l[0]) : ['v/k1', ...LINES2.filter(l => l[0][0] === '' + n).map(l => 'v/' + l[0]), ...(n < 4 ? ['v/m4'] : n === 5 ? ['v/i9'] : [])];
export const FX = { 1: ['moan', 'shout', 'chase_a'], 2: ['shout', 'dish', 'glass'], 3: [], 4: [], 5: [] };
// 過去の映像で使う音。遊んでいる間に、うしろで読む
export const CINE = { 1: ['birds', 'spoke', 'mshout', 'glass', 'ear', 'dish', 'paper'] };
// くり返す音の長さ（前に0.1秒の折り返しが入っている）
const LOOP = { talk_b: 41.94, hall_a: 48.94, chase_a: 24.94025, moan: 9.6, rain: 8.5, water: 8.4, room: 12 };
const key = s => s.replace(/[\s「」]/g, '');
export class Sound extends Audio {
  constructor() { super(); this.buf = {}; this.bg = {}; this.id = {}; this.tx = {}; for (const [id, who, text] of ALL) { if (!this.id[who + key(text)]) this.id[who + key(text)] = id; this.tx[id] = [who, text]; } this.log = null; this.miss = new Set(); this.lost = new Set(); /* 声がなくて、字だけになったもの */ }
  text(id) { return this.tx[id] ? this.tx[id][1] : id; }
  who(id) { return this.tx[id] ? this.tx[id][0] : ''; }
  // 声と音を読む。読めなかったものは字幕だけで進む
  async load(names, onProgress) {
    names = names.map(n => /\//.test(n) ? n : 'snd/' + n).filter(k => !this.buf[k.replace(/^.*\//, '')]); const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, dc = this.ctx || (this.dc = this.dc || new OC(2, 44100, 44100)); let n = 0, q = 0;
    const one = async () => { while (q < names.length) { const k = names[q++]; if (this.miss.has(k)) { ++n; continue; } try { const r = await fetch('./' + k + '.mp3'); if (!r.ok) throw new Error(r.status); const a = await r.arrayBuffer(); this.buf[k.replace(/^.*\//, '')] = await new Promise((y, x) => { const p = dc.decodeAudioData(a, y, x); if (p && p.catch) p.catch(x); }); } catch (e) { this.miss.add(k); console.warn('音を読めませんでした', k); } onProgress && onProgress(++n / names.length); } };
    await Promise.all([1, 2, 3, 4, 5, 6].map(one)); onProgress && onProgress(1); this.moanOn();
  }
  preload(n, onProgress) { return this.load([...SFX, ...FX[n], ...VO(n)], onProgress); }
  more(names) { return this.load(names); }
  drop(n) { for (const k of [...VO(n), ...FX[n], ...(CINE[n] || [])]) { const b = k.replace(/^.*\//, ''); if (!SFX.includes(b)) delete this.buf[b]; } if (n === 1 && this.m && this.m.src) { try { this.m.src.stop(); } catch (e) {} this.m.src = null; } for (const k in this.bg) if (!this.buf[k]) { try { this.bg[k].s.stop(); } catch (e) {} delete this.bg[k]; delete this.bgV[k]; } }
  moanOn() { if (this.m && !this.m.src && this.buf.moan) this.m.src = this.play('moan', this.m.pre, { loop: true }); }
  init() { const first = !this.ctx; super.init(); if (first && this.ctx) this.build(); }
  get ok() { return !!this.ctx && !this.muted && this.ctx.state === 'running'; }
  gain(v, dest) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(dest || this.master); return g; }
  loop(type, f, q, dest, vol = 1) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = vol; s.connect(fl); fl.connect(g); g.connect(dest); s.start(0, Math.random()); return { fl, g }; }
  play(n, dest, { rate = 1, at = 0, off = 0, dur, loop } = {}) { const b = this.buf[n]; if (!b || !this.ctx) return null; const s = this.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; if (loop) { s.loop = true; s.loopStart = .1; s.loopEnd = .1 + LOOP[n]; off += .1; } s.connect(dest); dur ? s.start(this.t + at, off, dur) : s.start(this.t + at, off); if (this.log && !loop) this.log.push([n, b.duration]); return s; }
  build() {
    const c = this.ctx; this.master.gain.value = .85;
    this.envB = this.gain(1); this.rainG = this.gain(0, this.envB); this.rainF = c.createBiquadFilter(); this.rainF.type = 'lowpass'; this.rainF.frequency.value = 9000; this.rainF.connect(this.rainG); this.play('rain', this.rainF, { loop: true });
    this.waterG = this.gain(0, this.envB); this.play('water', this.waterG, { loop: true }); this.waterG.connect(this.gain(.35, this.verbIn)); this.tvG = this.gain(0); this.loop('highpass', 1800, .5, this.tvG, .22); this.loop('bandpass', 900, 1.5, this.tvG, .16);
    this.tapeG = this.gain(0); this.loop('highpass', 4200, .5, this.tapeG, .05); this.loop('bandpass', 420, 6, this.tapeG, .05);
    this.penG = this.gain(0); this.loop('bandpass', 3400, 1.1, this.penG, .9); this.loop('highpass', 6000, .6, this.penG, .25);
    // 声の通り道：ふつうの声と、電話ごしの声
    this.voG = this.gain(1.45); this.voW = this.gain(.10, this.verbIn); this.voG.connect(this.voW);
    // 小さな部屋のひびき。語尾が、ぷつっと切れて聞こえないように
    { const rv = c.createConvolver(), n = Math.floor(c.sampleRate * .42), ib = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ib.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4) * (i < 60 ? i / 60 : 1); } rv.buffer = ib; const lpv = c.createBiquadFilter(); lpv.type = 'lowpass'; lpv.frequency.value = 3600; rv.connect(lpv); lpv.connect(this.gain(.55)); this.dryG = this.gain(1); this.gain(.16, rv); const a = this.gain(.16, rv), b = this.gain(.20, rv); this.voG.connect(a); this.dryG.connect(b); }
    // 話している間だけの、部屋の空気（ごく小さな、さーっという音）
    this.airG = this.gain(0); this.loop('bandpass', 620, .35, this.airG, .030); this.loop('highpass', 3800, .5, this.airG, .006);
    const f = (t, hz, g) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = hz; if (g) b.gain.value = g; return b; }, h1 = f('highpass', 380), h2 = f('highpass', 380), pk = f('peaking', 1700, 7), lp = f('lowpass', 3100), ws = c.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) cv[i] = Math.tanh((i / 512 - 1) * 2.4) / Math.tanh(2.4); ws.curve = cv; this.telG = c.createGain(); this.telG.gain.value = 1.25; this.telO = this.gain(.80); this.telG.connect(h1); h1.connect(h2); h2.connect(pk); pk.connect(ws); ws.connect(lp); lp.connect(this.telO); this.telN = this.gain(0, lp); this.loop('highpass', 500, .5, this.telN, .05);
    // あごの男の声：息のうめきをくり返し、どなるときは別の声を重ねる
    const m = this.m = { sh: 0 }; m.pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); m.lp = f('lowpass', 900); m.g = c.createGain(); m.g.gain.value = 0; m.pre = this.gain(2.3, m.lp); m.lp.connect(m.g); m.g.connect(m.pan); m.pan.connect(this.master); m.pan.connect(this.gain(.45, this.verbIn)); this.moanOn();
    // 曲：3つの場面。声がしゃべるあいだは自動で下げる
    this.duck = this.gain(1); this.bgV = {};
  }
  get talking() { return !!(this.ctx && this.vo && this.t < this.vo.end); }
  set(g, v, tc = .12) { if (this.ctx && this[g]) this[g].gain.setTargetAtTime(v, this.t, tc); }
  muffle(on) { if (this.rainF) this.rainF.frequency.setTargetAtTime(on ? 700 : 9000, this.t, .12); }
  bgm(n, v, tc = .8, restart) { // 目標の音量へなめらかに。追われる曲は、いつも頭から
    if (!this.ctx || this.bgV[n] === v && !restart) return; this.bgV[n] = v; let b = this.bg[n]; if (restart && b) { b.g.gain.setTargetAtTime(0, this.t, .02); b.s.stop(this.t + .15); b = this.bg[n] = null; }
    if (!b) { if (!v || !this.buf[n]) return; const g = this.gain(0, this.duck), s = this.play(n, g, { loop: true, off: n === 'chase_a' ? 0 : 4 }); b = this.bg[n] = { g, s }; } b.g.gain.cancelScheduledValues(this.t); b.g.gain.setTargetAtTime(v, this.t, tc / 3); if (this.log) this.log.push(['♪' + n + ' ' + v, 0]);
  }
  // セリフ。秒数を返す（鳴らせないときは0）。前の声が残っていれば、待ってから話す。前後は0.1秒かけて出し入れし、話している間はその部屋の空気を足す
  line(who, text, { id: as, nar = false, tel = false, vol = 1, pan = 0, dry } = {}) {
    const id = as || this.id[who + key(text)], b = id && this.buf[id]; if (!b && this.ctx && !/^「?……?」?$/.test(text)) this.lost.add(id || text); if (!b || !this.ctx) return 0; const c = this.ctx, t = this.t; let at = 0; const v0 = this.vo;
    if (v0 && t < v0.end) { const rem = v0.end - t; if (rem < 1.6) at = rem + .12; else { this.hush(.35); at = .32; } }
    const T = t + at, len = this.len(id), end = T + len, g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + .10); let out = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; } out.connect(tel ? this.telG : dry ? this.dryG : this.voG);
    if (nar) { const e = this.envB.gain; this.hold(e, t); e.setTargetAtTime(.60, T, .22); e.setTargetAtTime(1, end + .25, .8); }
    { const a = this.airG.gain; this.hold(a, t); a.setTargetAtTime(tel || nar && this.roomS ? 0 : 1, Math.max(t, T - .05), .10); a.setTargetAtTime(0, end + 1.1, .45); }
    const s = this.play(id, g, { at }), d = this.duck.gain; this.vo = { s, g, end, vol }; this.hold(d, t); d.setTargetAtTime(tel ? .38 : .55, T, .20); if (tel) { const e = this.envB.gain; this.hold(e, t); e.setTargetAtTime(.5, T, .2); e.setTargetAtTime(1, end + .3, .6); } d.setTargetAtTime(1, end + .35, .8); return at + len;
  }
  // 声が本当に終わる所まで（ファイルのうしろの、ほとんど聞こえない余韻は、待ち時間に数えない。音は最後まで鳴る）
  len(id) { const L = this.ln_ || (this.ln_ = {}), b = this.buf[id]; if (L[id]) return L[id]; const d = b.getChannelData(0), n = Math.floor(b.sampleRate * .01); let i = Math.floor(d.length / n) - 1; for (; i > 0; i--) { let q = 0; for (let k = i * n, e = k + n; k < e; k++) q += d[k] * d[k]; if (q / n > 1.6e-6) break; } return L[id] = Math.min(b.duration, (i + 1) * n / b.sampleRate + .15); }
  hold(p, t) { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); } }
  // 声を引っこめる。あと少しで言い終わる時は、最後まで話させる
  hush(t = .35) { const v = this.vo; if (!v || !this.ctx) return; const now = this.t, rem = v.end - now; if (rem < (t < .2 ? .25 : .9)) return; this.vo = null; t = Math.max(.25, t); this.hold(v.g.gain, now); v.g.gain.linearRampToValueAtTime(0, now + t); try { v.s.stop(now + t + .05); } catch (e) {} const d = this.duck.gain; this.hold(d, now); d.setTargetAtTime(1, now + t, .6); const a = this.airG.gain; this.hold(a, now); a.setTargetAtTime(0, now + t + .4, .4); }
  // 過去の映像の間、ずっと下に流す部屋の空気（声と声の間を、まっさらな無音にしない）
  room(on) { if (!this.ctx) return; const t = this.t; if (on) { if (this.roomS || !this.buf.room) return; const g = this.gain(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .8); this.roomS = { g, s: this.play('room', g, { loop: true }) }; } else if (this.roomS) { const { g, s } = this.roomS; this.roomS = null; this.hold(g.gain, t); g.gain.linearRampToValueAtTime(0, t + 1.5); try { s.stop(t + 1.6); } catch (e) {} } }
  // 受話器を置いて離れる：声は、遠くで最後まで話している
  drift() { const v = this.vo; if (!v || !this.ctx || this.t > v.end) return; this.hold(v.g.gain, this.t); v.g.gain.linearRampToValueAtTime(v.vol * .34, this.t + .5); }
  // 男の声：近さ vol、左右 pan、こもり具合 mf、叫び sh
  moan(vol, pan, mf, sh) { if (!this.ctx || !this.m.src) return; const m = this.m, t = this.t; m.g.gain.setTargetAtTime(vol * .95, t, .09); if (m.pan.pan) m.pan.pan.setTargetAtTime(pan, t, .06); m.lp.frequency.setTargetAtTime(420 + 6500 * mf * (1 + sh), t, .1); if (sh && !m.sh) { m.pre.gain.setTargetAtTime(.3, t, .05); this.play('shout', m.lp, { rate: .94 + Math.random() * .1 }); } if (!sh && m.sh) m.pre.gain.setTargetAtTime(2.3, t, .3); m.sh = sh; }
  far(n, o = {}) { if (!this.ctx) return; const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp || 500; f.connect(this.out(o.vol || .5, o.wet || .5, o.pan || 0)); return this.play(n, f, o); }
  at(d, pan, wet = .5) { return this.out(1 / (1 + d * d * .045), wet / (1 + d * .06), pan); }
  shot(n, vol, o = {}) { if (!this.ctx) return null; const g = this.out(vol, o.wet == null ? .3 * vol : o.wet * vol, o.pan || 0); return this.play(n, g, o); }
  bare(d, pan, vol = .6, heavy = 0) { if (!this.ctx) return; const g = this.ctx.createGain(); g.gain.value = vol * (1.15 + heavy * .4); g.connect(this.at(d, pan, .5)); let k; do k = 1 + Math.floor(Math.random() * 4); while (k === this.lk); this.lk = k; this.play('man' + k, g, { rate: .92 + Math.random() * .14 }); }
  shoe(run) { let k; do k = 1 + Math.floor(Math.random() * 4); while (k === this.ls); this.ls = k; this.shot('shoe' + k, run ? .55 : .24, { rate: .95 + Math.random() * .1, pan: k % 2 ? -.08 : .08 }); }
  drip() { if (!this.ctx) return; const o = this.out(.4, .7, Math.random() * 1.4 - .7), f = 900 + Math.random() * 900; this.tone(o, this.t, .07, { f, f2: f * 1.7, vol: .07 }); }
  ring(d, pan, dur = 1.1) { if (!this.ctx) return; const t = this.t, o = this.at(d, pan, 1); for (let k = 0; k < dur; k += .062) for (const f of [1180, 1490]) this.tone(o, t + k, .09, { f: f * (k / .062 % 2 < 1 ? 1 : 1.015), type: 'triangle', vol: .36, a: .002 }); }
  bell(d, pan) { if (!this.ctx) return; const t = this.t, o = this.at(d, pan, .9); for (const [i, f] of [[0, 659], [1, 523]]) { this.tone(o, t + i * .48, 1.1, { f, vol: .34 }); this.tone(o, t + i * .48, .5, { f: f * 3.01, vol: .05 }); } }
  busy(n = 5) { if (!this.ctx) return; const o = this.out(.5, .05); for (let i = 0; i < n; i++) this.tone(o, this.t + i * .5, .27, { f: 400, vol: .16, a: .01 }); }
  creak(vol = .5, pan = 0) { this.shot(vol > .6 ? 'creak' : 'creak2', vol * .9, { pan, wet: .6, rate: .94 + Math.random() * .12 }); }
  rattle(dur) { this.shot(dur > .3 ? 'knob' : 'knob1', .75, { rate: .95 + Math.random() * .1 }); }
  knock(v) { this.shot('knock', v); }
  doorOpen() { this.shot('creak2', .7, { rate: 1.15 }); this.shot('knob1', .6); }
  doorClose() { this.shot('door', .95, { off: 1.0 }); }
  breath(inn, vol = .3, pan = 0) { this.shot(inn ? 'inh' : 'exh', vol * 1.6, { pan, wet: .1, rate: .92 + Math.random() * .1 }); }
  breathHold() { this.shot('inh', .5, { wet: .1, rate: 1.1 }); }
  gasp() { this.shot('exh', .95, { wet: .3, rate: 1.15 }); this.shot('inh', .8, { wet: .3, at: .45, rate: 1.1 }); }
  scrape(dur, pan = 0, vol = .5) { this.shot('scrape', vol, { pan, rate: .8 + Math.random() * .2 }); }
  heartbeat(rate, vol = .6) { if (!this.ctx || rate <= 0 || this.t < this.hbNext) return; const t = this.t; this.hbNext = t + 60 / rate; const o = this.out(1, .05); for (const [d, k] of [[0, 1], [.17, .7]]) { this.tone(o, t + d, .16, { f: 96, f2: 48, vol: vol * .8 * k }); this.noise(o, t + d, .07, { f: 420, vol: vol * .35 * k, a: .002 }); } }
  scream(face, near = 1) { // 襲われた瞬間
    if (!this.ctx) return; const t = this.t, o = this.out(1, .7); if (face === 'open') { this.play('scream', this.out(.72 * near, .4)); this.play('shout', this.out(.35 * near, .3), { rate: .8 }); } else { this.shot('exh', .8, { rate: .6, wet: .5 }); this.shot('scrape', .65, { rate: .55, wet: .6 }); } this.noise(o, t, 1.1, { type: 'bandpass', f: 1500, f2: 600, q: .5, vol: face === 'open' ? .22 : .5, a: .004 }); this.tone(o, t, 1.3, { f: 70, f2: 30, vol: .35, a: .004 }); this.sting(.35); }
  hit(v = .8) { if (!this.ctx) return; const t = this.t, o = this.out(1, 1); this.tone(o, t, 2.4, { f: 62, f2: 28, vol: v * .8, a: .004 }); this.tone(o, t, .5, { f: 180, f2: 70, vol: v * .3, a: .002 }); this.noise(o, t, .5, { f: 420, f2: 80, vol: v * .7, a: .001 }); }
  rise(dur, v = .3) { if (!this.ctx) return; const c = this.ctx, t = this.t, o = this.out(.8, .9); for (const f of [220, 233, 247]) { const s = c.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f * 2.1, t + dur); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .25, t + dur * .92); g.gain.linearRampToValueAtTime(0, t + dur); const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1600; s.connect(l); l.connect(g); g.connect(o); s.start(t); s.stop(t + dur + .02); } }
  clang(d, pan) { if (!this.ctx) return; const t = this.t, o = this.at(d, pan, 1); for (const [k, v] of [[0, 1], [.13, .6], [.24, .35], [.33, .2]]) { this.noise(o, t + k, .10, { type: 'bandpass', f: 2600, q: 1.2, vol: v, a: .001 }); for (const f of [640, 1130, 1870]) this.tone(o, t + k, .5, { f: f * (1 + k * .1), type: 'triangle', vol: .16 * v, a: .001 }); this.tone(o, t + k, .12, { f: 120, f2: 70, vol: .5 * v }); } }
  flick() { if (!this.ctx) return; const t = this.t, o = this.out(.5, .5); for (let i = 0; i < 4; i++) this.noise(o, t + i * .06 + Math.random() * .05, .03, { type: 'highpass', f: 3400, vol: .3, a: .001 }); }
  snap() { if (!this.ctx) return; const t = this.t, o = this.out(1, .4); this.noise(o, t, .05, { type: 'bandpass', f: 1900, q: 1.5, vol: .8, a: .001 }); this.tone(o, t, .9, { f: 1244, f2: 1190, type: 'sawtooth', vol: .07, a: .004 }); this.tone(o, t, .9, { f: 1318, f2: 1240, type: 'sawtooth', vol: .07, a: .004 }); this.hit(.5); }
  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : .85, this.t, .05); }
  wake() { const c = this.ctx; if (c && !this.held && c.state !== 'running' && !document.hidden) { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } } // 電話や別アプリから戻ったとき
}
