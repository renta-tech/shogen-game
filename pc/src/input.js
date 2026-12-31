// キーボードとマウス。マウスの固定が使えない所では、ドラッグと矢印キーで見回す
export class Input {
  constructor(el, ui) {
    this.el = el; this.ui = ui; this.k = {}; this.hit = {}; this.dx = this.dy = 0; this.rmb = false; this.lmb = false; this.locked = false; this.can = true; this.want = false; this.drag = false; this.mac = /Mac/.test(navigator.platform || ''); this.onUnlock = null; this.any = false; this.lastFail = 0; this.used = false;
    const code = e => e.code || e.key, GAME = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyF', 'KeyC', 'KeyQ', 'KeyR', 'KeyT', 'Tab', 'Space', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape'];
    addEventListener('keydown', e => { if (GAME.includes(code(e)) && !e.metaKey) e.preventDefault(); if (e.metaKey) return; if (!e.repeat) { this.hit[code(e)] = 1; this.any = true; } this.k[code(e)] = 1; });
    addEventListener('keyup', e => { this.k[code(e)] = 0; if (e.key === 'Meta') this.k = {}; }); addEventListener('blur', () => { this.k = {}; this.rmb = this.lmb = false; this.ui.p.down = false; });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('mousedown', e => { e.preventDefault(); try { window.focus(); } catch (x) {} this.any = true; this.pos(e); if (e.button === 0 && !(this.mac && e.ctrlKey)) { this.lmb = true; ui.p.down = true; ui.p.click = true; this.hit.Mouse = 1; } else this.rmb = true; if (this.want && !this.locked) this.lock(); });
    addEventListener('mouseup', e => { if (e.button === 0 && !(this.mac && e.ctrlKey)) { this.lmb = false; ui.p.down = false; } if (e.button !== 0 || this.mac && e.ctrlKey) this.rmb = false; });
    addEventListener('mousemove', e => { const mx = e.movementX || 0, my = e.movementY || 0; if (this.locked) { if (Math.abs(mx) < 400 && Math.abs(my) < 400) { this.dx += mx; this.dy += my; ui.p.x = Math.max(0, Math.min(ui.w, ui.p.x + mx)); ui.p.y = Math.max(0, Math.min(ui.h, ui.p.y + my)); } } else { if (this.lmb && this.want && !this.can) { this.dx += mx * 1.7; this.dy += my * 1.7; } this.pos(e); } });
    el.addEventListener('wheel', e => { e.preventDefault(); ui.p.wheel += e.deltaY; }, { passive: false });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === el; if (this.locked && !on && this.onUnlock) this.onUnlock(); this.locked = on; if (on) { this.can = true; this.used = true; } });
    document.addEventListener('pointerlockerror', () => this.fail());
  }
  pos(e) { if (this.locked) return; const r = this.el.getBoundingClientRect(); this.ui.p.x = e.clientX - r.left; this.ui.p.y = e.clientY - r.top; }
  fail() { this.lastFail = performance.now(); if (!this.used) { this.fails = (this.fails || 0) + 1; if (this.fails > 1) this.can = false; } }
  // 押した瞬間にだけ頼める。だめなら can=false になり、ドラッグで見回す
  lock() { if (this.locked) return; try { const p = this.el.requestPointerLock && this.el.requestPointerLock(); if (p && p.catch) p.catch(() => this.fail()); if (!this.el.requestPointerLock) this.can = false; } catch (e) { this.fail(); } }
  unlock() { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} }
  once(...c) { for (const k of c) if (this.hit[k]) { this.hit[k] = 0; return true; } return false; }
  down(...c) { return c.some(k => this.k[k]); }
  move() { const k = this.k; return { x: (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), z: (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), run: !!(k.ShiftLeft || k.ShiftRight), crouch: !!(k.KeyC || this.mac && k.ControlLeft), hold: this.rmb || !!k.Space, turn: (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0) }; }
  flush() { this.hit = {}; this.dx = this.dy = 0; }
}
