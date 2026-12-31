// All sound is synthesized with WebAudio (no files).
export class Audio {
  constructor() { this.ctx = null; this.muted = false; }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); const pre = c.createGain(); pre.gain.value = .8; const lim = c.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, m = Math.abs(x); cv[i] = Math.sign(x) * (m < .7 ? m : .7 + .25 * Math.tanh((m - .7) / .25)); } lim.curve = cv; comp.connect(pre); pre.connect(lim); lim.connect(c.destination); // 音割れ止め
    // reverb (small concrete corridor)
    this.verb = c.createConvolver(); this.verb.buffer = this.impulse(2.2, 2.8);
    this.verbIn = c.createGain(); this.verbIn.gain.value = 0.5;
    this.verbIn.connect(this.verb); this.verb.connect(this.master);
    // noise buffer
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    this.startBeds();
    // unlock on iOS: play a silent buffer
    const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0);
  }

  impulse(sec, decay) {
    const c = this.ctx, len = c.sampleRate * sec, b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  get t() { return this.ctx.currentTime; }
  out(dry = 1, wet = 0.3, pan = 0) {
    const c = this.ctx, g = c.createGain(); g.gain.value = 1;
    let node = g;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    const dg = c.createGain(); dg.gain.value = dry; node.connect(dg); dg.connect(this.master);
    const wg = c.createGain(); wg.gain.value = wet; node.connect(wg); wg.connect(this.verbIn);
    return g;
  }
  noise(dest, t0, dur, { type = 'lowpass', f = 800, q = 0.7, a = 0.003, vol = 1, f2 } = {}) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl); fl.connect(g); g.connect(dest);
    s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.05);
    return g;
  }
  tone(dest, t0, dur, { f = 100, f2, type = 'sine', vol = 0.5, a = 0.005 } = {}) {
    const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
    return o;
  }

  // ---- beds ----
  startBeds() {
    const c = this.ctx;
    // low drone
    this.droneG = c.createGain(); this.droneG.gain.value = 0.0; this.droneG.connect(this.master);
    for (const [f, v] of [[41, 0.35], [55.3, 0.25], [82.7, 0.08]]) {
      const o = c.createOscillator(); o.frequency.value = f; o.type = 'sine';
      const g = c.createGain(); g.gain.value = v; o.connect(g); g.connect(this.droneG); o.start();
      const lfo = c.createOscillator(); lfo.frequency.value = 0.07 + Math.random() * 0.1; const lg = c.createGain(); lg.gain.value = f * 0.01; lfo.connect(lg); lg.connect(o.frequency); lfo.start();
    }
    // wind / room tone
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 300; fl.Q.value = 0.6;
    this.windG = c.createGain(); this.windG.gain.value = 0.0;
    s.connect(fl); fl.connect(this.windG); this.windG.connect(this.master); s.start();
    const wl = c.createOscillator(); wl.frequency.value = 0.09; const wlg = c.createGain(); wlg.gain.value = 140; wl.connect(wlg); wlg.connect(fl.frequency); wl.start();
    // fluorescent hum
    this.humG = c.createGain(); this.humG.gain.value = 0.0;
    const hf = c.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 240; hf.Q.value = 3;
    for (const f of [100, 120.4, 200]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = c.createGain(); g.gain.value = 0.05; o.connect(g); g.connect(hf); o.start(); }
    hf.connect(this.humG); this.humG.connect(this.master);
    // heartbeat scheduler state
    this.hbNext = 0;
  }
  bed({ drone, wind, hum }, time = 1.5) {
    if (!this.ctx) return;
    const t = this.t;
    if (drone != null) this.droneG.gain.setTargetAtTime(drone, t, time / 3);
    if (wind != null) this.windG.gain.setTargetAtTime(wind, t, time / 3);
    if (hum != null) this.humG.gain.setTargetAtTime(hum, t, time / 3);
  }
  humFlicker(on) { if (this.ctx) this.humG.gain.setTargetAtTime(on ? this._hum || 0.05 : 0.002, this.t, 0.01); }

  // ---- one-shots ----
  step(vol = 0.5, pan = 0, bright = 1) {
    if (!this.ctx) return; const t = this.t;
    const o = this.out(0.9, 0.6, pan);
    this.noise(o, t, 0.12, { f: 500 * bright + 200, vol: vol * 0.9, a: 0.002 });
    this.tone(o, t, 0.09, { f: 90, f2: 50, vol: vol * 0.7 });
    if (Math.random() < 0.5) this.noise(o, t + 0.06, 0.08, { type: 'bandpass', f: 2200, q: 2, vol: vol * 0.15 }); // scuff
  }
  thud(vol = 0.6) { // bare foot slap
    if (!this.ctx) return; const t = this.t; const o = this.out(1, 0.7);
    this.noise(o, t, 0.18, { f: 1400, f2: 300, vol: vol, a: 0.001 });
    this.tone(o, t, 0.14, { f: 70, f2: 40, vol: vol });
  }
  click(kind = 'turn') {
    if (!this.ctx) return; const t = this.t; const o = this.out(1, 0.25);
    if (kind === 'turn') {
      this.noise(o, t, 0.03, { type: 'highpass', f: 2500, vol: 0.7, a: 0.001 });
      this.tone(o, t, 0.12, { f: 1900, type: 'triangle', vol: 0.12 });
      this.tone(o, t + 0.045, 0.08, { f: 1250, type: 'triangle', vol: 0.15 });
      this.noise(o, t + 0.045, 0.04, { type: 'bandpass', f: 3500, q: 3, vol: 0.6, a: 0.001 });
    } else if (kind === 'chain') {
      for (let i = 0; i < 9; i++) { const tt = t + i * 0.03 + Math.random() * 0.02; this.noise(o, tt, 0.04, { type: 'bandpass', f: 4000 + Math.random() * 3000, q: 6, vol: 0.35, a: 0.001 }); this.tone(o, tt, 0.06, { f: 3000 + Math.random() * 2000, type: 'sine', vol: 0.04 }); }
    } else if (kind === 'guard') {
      this.noise(o, t, 0.08, { type: 'bandpass', f: 1800, q: 2, vol: 0.8, a: 0.001 });
      this.tone(o, t, 0.4, { f: 620, type: 'triangle', vol: 0.12 });
      this.tone(o, t, 0.3, { f: 1480, type: 'sine', vol: 0.05 });
    }
  }
  wrong() { // every lock springs back
    if (!this.ctx) return; const t = this.t; const o = this.out(1, 0.5);
    for (let i = 0; i < 5; i++) this.noise(o, t + i * 0.04, 0.05, { type: 'highpass', f: 2000, vol: 0.6, a: 0.001 });
    this.tone(o, t, 0.6, { f: 70, f2: 45, vol: 0.6 });
    this.tone(o, t, 0.5, { f: 233, f2: 160, type: 'sawtooth', vol: 0.08 });
  }
  knock(vol = 0.8) {
    if (!this.ctx) return; const t = this.t; const o = this.out(1, 0.5);
    this.noise(o, t, 0.15, { f: 700, f2: 200, vol, a: 0.001 });
    this.tone(o, t, 0.25, { f: 110, f2: 70, vol: vol * 0.9 });
    this.tone(o, t, 0.4, { f: 340, type: 'triangle', vol: vol * 0.06 });
  }
  rattle(dur = 1.2) {
    if (!this.ctx) return; const t = this.t; const o = this.out(1, 0.4);
    for (let tt = 0; tt < dur; tt += 0.05 + Math.random() * 0.05) { this.noise(o, t + tt, 0.05, { type: 'bandpass', f: 1500 + Math.random() * 1200, q: 3, vol: 0.5, a: 0.001 }); this.tone(o, t + tt, 0.05, { f: 90, vol: 0.25 }); }
  }
  whisper(dur = 1.6, vol = 0.4, pan = 0) { // a voice-like breath with moving formants
    if (!this.ctx) return; const c = this.ctx, t = this.t; const o = this.out(1, 0.6, pan);
    for (const [f, q, v] of [[700, 8, 1], [1200, 9, 0.7], [2600, 10, 0.4]]) {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = q;
      const g = c.createGain(); g.gain.setValueAtTime(0, t);
      for (let k = 0; k < dur; k += 0.15) { fl.frequency.setValueAtTime(f * (0.7 + Math.random() * 0.7), t + k); g.gain.linearRampToValueAtTime(vol * v * (0.4 + Math.random() * 0.6), t + k + 0.07); }
      g.gain.linearRampToValueAtTime(0, t + dur);
      s.connect(fl); fl.connect(g); g.connect(o); s.start(t); s.stop(t + dur + 0.1);
    }
  }
  heartbeat(rate, vol = 0.6) { // call each frame
    if (!this.ctx || rate <= 0) return;
    const t = this.t; if (t < this.hbNext) return;
    this.hbNext = t + 60 / rate;
    const o = this.out(1, 0.05);
    this.tone(o, t, 0.12, { f: 55, f2: 38, vol }); this.tone(o, t + 0.16, 0.12, { f: 50, f2: 35, vol: vol * 0.7 });
  }
  breathHold() { if (!this.ctx) return; const t = this.t; const o = this.out(1, 0.1); this.noise(o, t, 0.5, { type: 'bandpass', f: 1500, q: 1, vol: 0.25, a: 0.15 }); }
  gasp() { if (!this.ctx) return; const t = this.t; const o = this.out(1, 0.3); this.noise(o, t, 0.6, { type: 'bandpass', f: 1200, f2: 2400, q: 1.2, vol: 0.9, a: 0.02 }); }
  creak(vol = 0.5, pan = 0) {
    if (!this.ctx) return; const t = this.t; const o = this.out(1, 0.6, pan);
    const os = this.tone(o, t, 0.9, { f: 180, f2: 120, type: 'sawtooth', vol: vol * 0.15, a: 0.1 });
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 23; const lg = this.ctx.createGain(); lg.gain.value = 30; lfo.connect(lg); lg.connect(os.frequency); lfo.start(t); lfo.stop(t + 1);
    this.noise(o, t, 0.9, { type: 'bandpass', f: 900, q: 4, vol: vol * 0.2, a: 0.1 });
  }
  sting(vol = 0.7) { // sudden dissonant hit
    if (!this.ctx) return; const t = this.t; const o = this.out(1, 0.8);
    for (const f of [311, 329.6, 466, 493.9]) this.tone(o, t, 1.6, { f, f2: f * 0.97, type: 'sawtooth', vol: vol * 0.07, a: 0.005 });
    this.tone(o, t, 1.2, { f: 60, f2: 30, vol: vol * 0.9 });
    this.noise(o, t, 0.8, { type: 'highpass', f: 3000, f2: 800, vol: vol * 0.3 });
  }
  doorOpen() { if (!this.ctx) return; this.creak(0.8); const t = this.t; const o = this.out(1, 0.5); this.noise(o, t, 0.2, { f: 600, vol: 0.5 }); }
  doorClose() { if (!this.ctx) return; const t = this.t; const o = this.out(1, 0.7); this.noise(o, t, 0.4, { f: 400, f2: 100, vol: 0.9, a: 0.001 }); this.tone(o, t, 0.5, { f: 65, f2: 40, vol: 0.9 }); }
  // ---- エレベーター ----
  motor(on) { // 上がっているあいだの低いうなり
    if (!this.ctx) return; const c = this.ctx, t = this.t;
    if (!this.motorG) {
      this.motorG = c.createGain(); this.motorG.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; f.connect(this.motorG); this.motorG.connect(this.master);
      this.motorO = [48, 72.4, 97].map(h => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; const g = c.createGain(); g.gain.value = 0.22; o.connect(g); g.connect(f); o.start(); return [o, h]; });
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const g = c.createGain(); g.gain.value = 0.35; s.connect(g); g.connect(f); s.start();
    }
    this.motorG.gain.setTargetAtTime(on ? 0.3 : 0, t, on ? 0.35 : 0.2);
    for (const [o, h] of this.motorO) o.frequency.setTargetAtTime(on ? h : h * 0.55, t, 0.4);
  }
  chime(bad = 0) { if (!this.ctx) return; const t = this.t, o = this.out(0.8, 0.7); const k = bad ? 0.71 : 1; for (const [i, f] of [[0, 880], [1, 698.5]]) { this.tone(o, t + i * 0.42, 1.4, { f: f * k, f2: bad ? f * k * 0.93 : f * k * 0.999, vol: 0.2 }); this.tone(o, t + i * 0.42, 0.7, { f: f * k * 2.76, vol: 0.03 }); } }
  slide(dur = 1.4) { if (!this.ctx) return; const t = this.t, o = this.out(1, 0.4); this.noise(o, t, dur, { type: 'bandpass', f: 420, f2: 260, q: 0.8, vol: 0.55, a: 0.15 }); this.tone(o, t, dur, { f: 62, f2: 50, type: 'triangle', vol: 0.25, a: 0.1 }); }
  bump(vol = 0.7) { if (!this.ctx) return; const t = this.t, o = this.out(1, 0.6); this.noise(o, t, 0.22, { f: 500, f2: 120, vol, a: 0.001 }); this.tone(o, t, 0.3, { f: 74, f2: 44, vol }); }
  button() { if (!this.ctx) return; const t = this.t, o = this.out(0.8, 0.1); this.noise(o, t, 0.03, { type: 'bandpass', f: 1800, q: 2, vol: 0.5, a: 0.001 }); this.tone(o, t + 0.01, 0.07, { f: 1250, type: 'square', vol: 0.025 }); }
  pop() { if (!this.ctx) return; const t = this.t, o = this.out(1, 0.5); this.noise(o, t, 0.12, { type: 'highpass', f: 1800, vol: 0.9, a: 0.001 }); this.tone(o, t, 0.5, { f: 3100, f2: 1900, vol: 0.05 }); for (let i = 0; i < 5; i++) this.noise(o, t + 0.2 + i * 0.07 + Math.random() * 0.05, 0.04, { type: 'highpass', f: 4000, vol: 0.2, a: 0.001 }); }
  // 声：言葉にならない、くぐもった話し声
  voice(pitch = 140, n = 8, weird = 0) {
    if (!this.ctx) return; const c = this.ctx; const o = this.out(weird ? 0.6 : 0.8, weird ? 1.1 : 0.35); let t = this.t + 0.02;
    for (let i = 0; i < Math.min(n, 22); i++) {
      const d = weird ? 0.13 + Math.random() * 0.08 : 0.08 + Math.random() * 0.06, f = pitch * (weird ? 0.8 : 1) * (0.92 + Math.random() * 0.2);
      for (const det of weird ? [1, 1.06, 0.503] : [1]) {
        const s = c.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f * det, t); s.frequency.linearRampToValueAtTime(f * det * (weird ? 0.86 : 0.97), t + d);
        const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5; f1.frequency.setValueAtTime(350 + Math.random() * 450, t); f1.frequency.linearRampToValueAtTime(350 + Math.random() * 450, t + d);
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300;
        const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32 / (weird ? 2 : 1), t + d * 0.3); g.gain.linearRampToValueAtTime(0, t + d);
        s.connect(f1); f1.connect(lp); lp.connect(g); g.connect(o); s.start(t); s.stop(t + d + 0.02);
      }
      t += d * (Math.random() < 0.15 ? 1.8 : 0.95);
    }
  }
  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.t, 0.05); }
  suspend() { this.ctx && this.ctx.suspend(); }
  resume() { this.ctx && this.ctx.resume(); }
}
