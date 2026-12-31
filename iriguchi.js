// 入口。パソコンなら pc/、スマートフォンやタブレットなら sp/ の版を、この同じページの中で始める。
// ・HTML に書く canvas は、入口の #view 一つだけ。それぞれの版の #view の場所へ、そのまま移して使う
// ・ページは移動しない。<base> を pc/ か sp/ に向けるので、それぞれの版は './asset/…' のままでよい
// ・?v=pc か ?v=sp を付けると、機械を見ずにその版を開く（試す時用）
(function () {
  var D = document, box = D.getElementById('iri'), view = D.getElementById('view'), root = D.baseURI, started = false;
  function mm(q) { return !!(window.matchMedia && matchMedia(q).matches); }
  // 'pc'、'sp'、わからない時は ''（本人にきく）
  function which() {
    var m = /[?&]v=(pc|sp)\b/.exec(location.search); if (m) return m[1];
    var ua = navigator.userAgent || '';
    if (/iPhone|iPod|Android.*Mobile/.test(ua)) return 'sp';          // ペンのある Android も、ここで決まる
    if (!mm('(pointer: coarse)')) return 'pc';                        // 主に使うのがマウスか、つながる板。画面をさわれるノートもこちら
    return mm('(any-pointer: fine)') ? '' : 'sp';                     // タブレットにマウスがつながっている時だけ、きく
  }
  function say(t, list) {
    box.hidden = false; box.style.display = ''; box.textContent = t;
    (list || []).forEach(function (a) { var b = D.createElement('button'); b.textContent = a[0]; b.onclick = a[1]; box.appendChild(b); });
  }
  function again() { location.reload(); }
  function el(t, a) { var e = D.createElement(t); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function start(v) {
    if (started) return; started = true; say('読み込み中');
    var s = el('script', { src: new URL(v + '/page.js', root).href });
    s.onerror = function () { say('読み込みが、途中で止まりました。\n通信を確かめてから、読み込み直してください。', [['読み込み直す', again]]); };
    s.onload = function () { put(v, window.SHOGEN_PAGE); };
    D.head.appendChild(s);
  }
  function put(v, P) {
    var b = el('base', { href: new URL(v + '/', root).href }); D.head.insertBefore(b, D.head.firstChild);
    var vp = D.querySelector('meta[name=viewport]'); if (P.viewport && vp) vp.setAttribute('content', P.viewport);
    P.links.forEach(function (a) { D.head.appendChild(el('link', a)); });
    var st = D.createElement('style'); st.textContent = P.style; D.head.appendChild(st);
    var t = D.createElement('template'); t.innerHTML = P.body;
    var hole = t.content.querySelector('[data-view]'); for (var k in P.view) view.setAttribute(k, P.view[k]);
    box.style.display = 'none'; box.id = 'iri'; D.body.appendChild(t.content);
    hole = D.querySelector('[data-view]'); hole.parentNode.replaceChild(view, hole);
    D.documentElement.setAttribute('data-ban', v);
    P.scripts.forEach(function (q) { var s = D.createElement('script'); if (q.type) s.type = q.type; if (q.src) s.src = new URL(q.src, b.href).href; else s.textContent = q.text; s.async = false; if (q.src) s.onerror = function () { say('読み込みが、途中で止まりました。\n通信を確かめてから、読み込み直してください。', [['読み込み直す', again]]); }; D.body.appendChild(s); });
  }
  if (location.protocol === 'file:') return say('このファイルを直接開いても、始まりません。\n公開されているページから、開いてください。');
  if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('importmap'))) return say('このブラウザーは古いため、始められません。\nブラウザーを新しくしてから、もう一度開いてください。');
  var v = which(); if (v) start(v); else say('どちらで遊びますか。', [['キーボードとマウスで', function () { start('pc'); }], ['画面をさわって', function () { start('sp'); }]]);
})();
