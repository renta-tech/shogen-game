// 画面の字とボタン。全部を1枚の透明な板に描く（位置は 1280×720 を基準にした割合）
export const F = { m: 'Mincho,"Hiragino Mincho ProN",serif', k: 'Yomogi,"Hiragino Maru Gothic ProN",sans-serif', p: 'Klee,"Hiragino Mincho ProN",serif' };
export const C = { paper: '#d9d3bf', ink: '#1b1916', red: '#a8321f', ash: '#a39d8c', hot: '#efd6aa' };
const NG = '、。」』）！？ー…っゃゅょッャュョぁぃぅぇぉ・々';
export class UI {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.p = { x: 0, y: 0, down: false, click: false, show: false, wheel: 0 }; this.hot = null; this.w = 1280; this.h = 720; this.k = 1; this.cur = 0; this.a = 1; this.sfx = null; this.lastHot = null; this.nav = 0; }
  size(w, h, dpr) { this.w = w; this.h = h; this.d = dpr; this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr); this.k = Math.min(w / 1280, h / 720); }
  begin() { const g = this.g; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w, this.h); g.textBaseline = 'alphabetic'; this.hot = null; this.over = false; this.cursor = 'default'; }
  end() { if (this.hot !== this.lastHot && this.hot && this.sfx) this.sfx(); this.lastHot = this.hot; this.p.click = false; this.p.wheel = 0; }
  // 位置の計算：割合で置く。X は中央から、Y は上から（1280×720 の数）
  X(x) { return this.w / 2 + (x - 640) * this.k; } Y(y) { return this.h / 2 + (y - 360) * this.k; } S(s) { return s * this.k; }
  font(s, f = 'm', w = 500) { this.g.font = `${f === 'm' ? w : 400} ${Math.max(11, s * this.k)}px ${F[f]}`; }
  text(t, x, y, s, { f = 'm', w = 500, c = C.paper, al = 'left', a = 1, sh = 0, sp = 0 } = {}) { const g = this.g; g.save(); g.globalAlpha *= a; this.font(s, f, w); g.fillStyle = c; g.textAlign = al; if (sh) { g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = sh * this.k * this.d; } if (sp) { let q = x; const W = [...t].map(ch => g.measureText(ch).width + sp * this.k), T = W.reduce((p, v) => p + v, 0) - sp * this.k; g.textAlign = 'left'; if (al === 'center') q -= T / 2; if (al === 'right') q -= T; [...t].forEach((ch, i) => { g.fillText(ch, q, y); q += W[i]; }); } else { g.fillText(t, x, y); if (sh > 6) g.fillText(t, x, y); } g.restore(); }
  measure(t, s, f = 'm', w = 500) { this.font(s, f, w); return this.g.measureText(t).width; }
  wrap(t, s, f, width, w = 500) { this.font(s, f, w); const g = this.g, out = []; for (const L of String(t).split('\n')) { let l = ''; for (const seg of L.split(/(?<=[、。？！ 　])/)) { if (g.measureText(l + seg).width <= width) { l += seg; continue; } if (g.measureText(seg).width <= width * .72 && l) { out.push(l.trimEnd()); l = seg; continue; } for (const ch of seg) { if (g.measureText(l + ch).width > width && !NG.includes(ch)) { out.push(l); l = ch; } else l += ch; } } out.push(l.trimEnd()); } return out; }
  para(t, x, y, s, width, o = {}) { const L = this.wrap(t, s, o.f || 'm', width, o.w), lh = (o.lh || 1.7) * s * this.k; L.forEach((l, i) => this.text(l, x, y + i * lh, s, o)); return y + L.length * lh; }
  rect(x, y, w, h, c, a = 1) { const g = this.g; g.save(); g.globalAlpha *= a; g.fillStyle = c; g.fillRect(x, y, w, h); g.restore(); }
  line(x, y, x2, y2, c, w = 1, a = 1) { const g = this.g; g.save(); g.globalAlpha *= a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.restore(); }
  frame(x, y, w, h, c, a = 1, lw = 1) { const g = this.g; g.save(); g.globalAlpha *= a; g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(x + .5, y + .5, w, h); g.restore(); }
  in(x, y, w, h) { const p = this.p; return p.show && p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h; }
  // 押せる所。押したら true
  hit(id, x, y, w, h) { const o = this.in(x, y, w, h); if (o) { this.hot = id; this.over = true; this.cursor = 'pointer'; } return o && this.p.click; }
  btn(id, t, x, y, w, h, { s = 19, on = false, paper = false, off = false, sub, al = 'center' } = {}) {
    const o = !off && this.in(x, y, w, h), c = !off && this.hit(id, x, y, w, h), g = this.g;
    if (paper) { this.rect(x, y, w, h, o ? '#efe9d4' : C.paper, off ? .3 : 1); this.text(t, al === 'left' ? x + this.S(18) : x + w / 2, y + h / 2 + this.S(s * .36), s, { al, w: 700, c: C.ink }); }
    else { this.rect(x, y, w, h, on ? C.paper : '#0a0907', on ? .95 : o ? .86 : .55); this.frame(x, y, w, h, o || on ? C.hot : C.paper, o || on ? .95 : .3, o ? 1.6 : 1); this.text(t, al === 'left' ? x + this.S(18) : x + w / 2, y + h / 2 + this.S(s * .36) - (sub ? this.S(9) : 0), s, { al, c: on ? C.ink : o ? '#fff4dc' : C.paper, a: off ? .35 : 1, w: on ? 700 : 500 }); if (sub) this.text(sub, al === 'left' ? x + this.S(18) : x + w / 2, y + h / 2 + this.S(18), 13, { al, c: on ? '#4a453a' : C.ash }); }
    return c;
  }
  slider(id, t, x, y, w, v, a, b, show) { const h = this.S(34), o = this.in(x, y - h / 2, w, h); this.text(t, x, y - this.S(16), 17); this.text(show(v), x + w, y - this.S(16), 16, { al: 'right', c: C.ash }); this.rect(x, y + this.S(4), w, 2, C.paper, .3); const q = (v - a) / (b - a); this.rect(x, y + this.S(4), w * q, 2, C.hot, .9); const g = this.g; g.fillStyle = o || this.drag === id ? '#fff4dc' : C.paper; g.beginPath(); g.arc(x + w * q, y + this.S(5), this.S(8), 0, 7); g.fill(); if (o) { this.hot = id; this.over = true; if (this.p.down && !this.drag) this.drag = id; } if (!this.p.down) { if (this.drag === id) this.drag = null; } if (this.drag === id) return Math.max(a, Math.min(b, a + (this.p.x - x) / w * (b - a))); return v; }
  key(k, x, y, s = 17) { const w = Math.max(this.S(s * 1.65), this.measure(k, s, 'm', 700) + this.S(16)), h = this.S(s * 1.65); this.rect(x, y - h * .72, w, h, C.paper, .92); this.text(k, x + w / 2, y - h * .72 + h / 2 + this.S(s * .36), s, { al: 'center', w: 700, c: C.ink }); return w; }
}
