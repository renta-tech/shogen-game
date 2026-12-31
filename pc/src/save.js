// 記録。IndexedDB に残し、前の版の記録（localStorage）があれば引きつぐ。使えない時は localStorage、それもだめなら閉じるまでの間だけ覚える
// ★ DB の名前と K は、これから先の版でも変えない（変えると、続きが読めなくなる）
export const DB = 'shogen-pc-k7w2qd9x', K = 'shogen-pc';
const ask = r => new Promise((y, x) => { r.onsuccess = () => y(r.result); r.onerror = () => x(r.error); }), read = s => { try { return JSON.parse(s) || null; } catch (e) { return null; } };
export const SV = {
  k: K, db: null, s: null, bad: false, busy: null, next: null,
  // 起動の時に一度。3秒待っても開かなければ、localStorage で始める
  async open() {
    let ls = null, o = null; try { ls = localStorage.getItem(K); } catch (e) {}
    const go = async () => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { r.result.createObjectStore('save'); }; const db = await ask(r); const v = await ask(db.transaction('save').objectStore('save').get(K)); return [db, v]; };
    try { const R = await Promise.race([go(), new Promise((y, x) => setTimeout(() => x(new Error('time')), 3000))]); this.db = R[0]; o = R[1] || null; } catch (e) { this.db = null; }
    if (this.db) { this.db.onversionchange = () => { this.db.close(); this.db = null; }; this.db.onclose = () => { this.db = null; }; const a = read(o), b = read(ls); this.s = b && (!a || (b.t || 0) > (a.t || 0)) ? ls : o || '{}'; if (this.s !== o && b) this.write(); }
  },
  // 毎回、写しを返す（受けとった側が書きかえても、記録は変わらない）
  get() { if (this.s != null) return read(this.s) || {}; try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } },
  put(o) { this.set({ ...this.get(), ...o, t: Date.now() }); },
  wipe() { const { opt, ok } = this.get(); this.set({ opt, ok, t: Date.now() }); },
  set(a) { const j = JSON.stringify(a); if (this.db) { this.s = j; this.write(); } else this.local(j); },
  // 似顔絵の線（ink）が大きすぎて書けない時は、線だけあきらめる
  slim(j) { const a = read(j); return a && a.ink ? JSON.stringify({ ...a, ink: null }) : null; },
  local(j) { const w = v => { try { localStorage.setItem(K, v); return true; } catch (e) { return false; } }; if (w(j)) { this.bad = false; this.s = null; return; } this.bad = true; this.s = j; const m = this.slim(j); if (m) w(m); },
  // 書くのは順番に。待っている間に新しい記録が来たら、新しい方だけを書く
  write() { if (this.busy) { this.next = 1; return this.busy; } const one = async j => { const x = this.db.transaction('save', 'readwrite'); const d = new Promise((y, n) => { x.oncomplete = y; x.onabort = x.onerror = () => n(x.error); }); x.objectStore('save').put(j, K); await d; };
    return this.busy = (async () => { do { this.next = null; const j = this.s; if (j == null) break; try { await one(j); this.bad = false; } catch (e) { const m = this.db && this.slim(j); try { if (!m) throw e; await one(m); this.bad = true; } catch (e2) { this.local(j); } } } while (this.next); })().finally(() => { this.busy = null; }); },
};
