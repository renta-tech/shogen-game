import { G, boot, X_, step, render, hidden } from './game.js';
import { LINES } from './lines.js';
G.lines = LINES.map(l => [l[0], l[2]]); if (/debug/.test(location.search)) window.__g = { G, X_, step, render };
const $ = i => document.getElementById(i), off = () => { const w = $('wait'); if (w) w.hidden = true; };
// 遊べない時の知らせ。again を渡すと、読み込み直すボタンを付ける
const ng = (t, again) => { off(); const e = $('ng'); e.textContent = t; e.hidden = false; if (again) { try { document.exitPointerLock && document.exitPointerLock(); } catch (x) {} const b = document.createElement('button'); b.textContent = '読み込み直す'; b.onclick = () => location.reload(); e.append(b); } };
const gl2 = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) ng('「証言」は、パソコンで遊ぶゲームです。\nキーボードとマウスを使うので、スマートフォンやタブレットだけでは遊べません。\nパソコンの Chrome、Edge、Firefox で、このページを開いてください。');
else if (!gl2()) ng('このブラウザーでは、3Dの画面（WebGL2）を表示できません。\nブラウザーを新しくするか、設定の「ハードウェア アクセラレーション」を入れてから、もう一度開いてください。');
else {
  // 字の板。HTML に書く canvas は一つだけにする（公開先が、最初の一つを写真に使うため）
  const hud = document.createElement('canvas'); hud.id = 'hud'; hud.tabIndex = 0; hud.setAttribute('aria-label', 'ゲーム画面'); $('view').after(hud);
  G.onFail = k => ng(k === 'load' ? '読み込みが、途中で止まりました。\n通信を確かめてから、読み込み直してください。続きの記録は残っています。' : '画面が、止まってしまいました。\n読み込み直すと、最後に通った節目から続けられます。', true);
  // 章の読み込みが通信で止まった時、待ちつづけないように
  addEventListener('unhandledrejection', () => { const v = G.load; setTimeout(() => { if (G.mode === 'load' && G.load === v) G.onFail('load'); }, 5000); });
  $('view').addEventListener('webglcontextlost', e => { e.preventDefault(); G.onFail('stop'); });
  document.addEventListener('visibilitychange', () => hidden(document.hidden));
  const w = setInterval(() => { if (G.fonts) { off(); clearInterval(w); } }, 60);
  boot({ view: $('view'), hud }).catch(e => { console.error(e); G.onFail('load'); });
}
// 字幕を読み上げソフトにも渡す
let s = ''; setInterval(() => { const t = (G.cap && G.cap.t) || (G.whi && G.whi.t) || ''; if (t !== s) { s = t; if (t) $('sr').textContent = t; } }, 300);
