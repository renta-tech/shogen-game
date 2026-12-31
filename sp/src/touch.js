// 指の操作（全章で共通）。左の親指＝歩く、右の親指＝見回す。片手（左だけ）でも向きが変わる。
// mode: 'tap' 押すだけ / 'walk' 歩く・見回す / 'peek' 隠れている（横へずらす）
export const T = { mode: 'tap', sx: 0, sy: 0, run: false, dx: 0, dy: 0, slide: 0, hold: false, look: false, walked: 0, looked: 0, flip: false, onTap: null, onRaw: null };
const R = 44, RUN = 66, MAX = 84, P = new Map(); let el, base, knob, w = 390, h = 750;
const role = k => { for (const p of P.values()) if (p.k === k) return p; };
export function initTouch(stage, canvas, stick) {
  el = stage; base = stick; knob = stick.firstElementChild; const size = () => { w = stage.clientWidth || 390; h = stage.clientHeight || 750; }; size(); new ResizeObserver(size).observe(stage);
  canvas.addEventListener('touchstart', e => { if (T.mode !== 'tap') e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId); } catch (x) {} const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, p = { x, y, x0: x, y0: y, k: 'tap' };
    if (T.mode === 'walk') { const left = T.flip ? x > w * .5 : x < w * .5; p.k = left && !role('stick') ? 'stick' : 'look'; if (p.k === 'stick') { p.y0 = Math.min(y, h - 60); show(p); } } else if (T.mode === 'peek') p.k = role('peek') ? 'x' : 'peek';
    P.set(e.pointerId, p); if (T.onTap) T.onTap(e);
  });
  canvas.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) return; const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, dx = x - p.x, dy = y - p.y; p.x = x; p.y = y;
    if (p.k === 'look') { T.dx += dx / w; T.dy += dy / w; T.looked += Math.abs(dx) / w; } else if (p.k === 'stick') { const ax = x - p.x0, ay = y - p.y0, l = Math.hypot(ax, ay); if (l > MAX) { p.x0 += ax / l * (l - MAX); p.y0 += ay / l * (l - MAX); } show(p); } else if (T.onRaw) T.onRaw(e);
  });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(k, e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); if (p.k === 'stick') hideStick(); if (T.onUp) T.onUp(e); });
  addEventListener('blur', reset); document.addEventListener('visibilitychange', reset);
}
function show(p) { base.classList.add('on'); base.style.left = p.x0 + 'px'; base.style.top = p.y0 + 'px'; const ax = p.x - p.x0, ay = p.y - p.y0, l = Math.hypot(ax, ay) || 1, c = Math.min(l, R + 10); knob.style.transform = `translate(${ax / l * c}px,${ay / l * c}px)`; }
function hideStick() { if (!base) return; base.classList.remove('on', 'run'); base.style.left = base.style.top = ''; knob.style.transform = ''; }
export function reset() { P.clear(); T.sx = T.sy = T.slide = T.dx = T.dy = 0; T.run = T.hold = false; T.arrow = 0; T.hs = 0; hideStick(); }
export function setMode(m) { if (T.mode === m) return; T.mode = m; reset(); T.hold = false; base.hidden = m !== 'walk'; base.classList.toggle('r', T.flip); }
export function poll() { // 1コマに1回。棒のたおれ具合を出す
  const s = role('stick'), k = role('peek'); T.look = !!role('look'); T.sx = T.sy = 0; if (s) { const ax = s.x - s.x0, ay = s.y - s.y0, l = Math.hypot(ax, ay); if (l > 9) { const m = Math.min(1, (l - 9) / (R - 9)); T.sx = ax / l * m; T.sy = -ay / l * m; T.walked += .016; } T.run = l > (T.run ? 50 : RUN) && T.sy > .35; } else T.run = false; base.classList.toggle('run', T.run);
  T.slide = k ? Math.max(-1, Math.min(1, (k.x - k.x0) / w * 3.2)) : T.hs || 0;
}
// 指を2本つかっている間もきくボタン（iPhoneは2本目の指で click を出さないため、押した瞬間に動かす）
export function press(b, fn) { let at = 0; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); at = performance.now(); fn(e); }); b.addEventListener('click', e => { e.stopPropagation(); if (performance.now() - at > 700) fn(e); }); }
// 押しているあいだだけ。押したまま横へずらすと、のぞく向きも変わる
export function holdBtn(b, on) { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (x) {} b.dataset.x = e.clientX; T.hold = true; b.classList.add('down'); on && on(true); }); b.addEventListener('pointermove', e => { if (T.hold && b.classList.contains('down')) T.hs = Math.max(-1, Math.min(1, (e.clientX - b.dataset.x) / w * 3.2)); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => { if (!b.classList.contains('down')) return; b.classList.remove('down'); T.hold = false; T.hs = 0; on && on(false); }); }
export function arrowBtn(b, v) { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (x) {} T.arrow = v; b.classList.add('down'); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => { b.classList.remove('down'); if (T.arrow === v) T.arrow = 0; }); }
