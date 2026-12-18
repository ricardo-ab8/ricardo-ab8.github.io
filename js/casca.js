/* Casca do site: a página raiz nunca recarrega, então a música de fundo nunca para.
   As páginas do site trocam dentro de um iframe de tela cheia; a casca segura a música
   e espelha o endereço da página atual para o link poder ser compartilhado.
   (18/12 66) endereço limpo, sem # nem .html: /projeto/marca-pavoni. Abrir esse link direto cai na própria página,
   que guarda o destino (sessionStorage rs-ir) e volta para a casca; links antigos com #/ seguem valendo. */
(() => {
  const f = document.getElementById('pg');
  const raizURL = new URL('./', location.href);
  // só caminhos internos simples (nada de "..", protocolo ou javascript:)
  const valido = (p) => /^[\w-]+(\/[\w-]+)*\.html(#[\w-]*)?$/.test(p) && p !== 'index.html';
  let ir = ''; try { ir = sessionStorage.getItem('rs-ir') || ''; sessionStorage.removeItem('rs-ir'); } catch {}
  let pedido = decodeURIComponent(location.hash.replace(/^#\/?/, '')) || ir;
  if (pedido && !/\.html(#|$)/.test(pedido)) pedido = pedido.replace(/^([^#]*)/, '$1.html');
  const abs = (rel) => new URL(rel, raizURL).href;   // relativo à raiz (o endereço da casca muda para /projeto/...)
  const ext = new Audio().canPlayType('audio/ogg; codecs="opus"') ? '.ogg' : '.mp3';

  // ---------- música (única para o site inteiro)
  const VOL = 0.05, ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  const musica = new Audio('assets/sfx/musica-ambiente' + ext); musica.loop = true; musica.preload = 'none'; musica.volume = 0;
  // (17/12) celular (até 760 px): site sem som (sem música e sem efeitos); o desktop segue igual
  const CEL = matchMedia('(max-width: 760px)').matches;
  let ligado = !CEL && ls.get('rs-som') !== '0', abafado = false, fadeId = 0;
  const avisos = new Set();
  const fade = (alvo, ms) => {
    const id = ++fadeId, de = musica.volume, t0 = performance.now();
    const passo = (t) => { if (id !== fadeId) return; const k = Math.min(1, Math.max(0, (t - t0) / ms)); musica.volume = Math.min(1, Math.max(0, de + (alvo - de) * k)); if (k < 1) requestAnimationFrame(passo); else if (!alvo) musica.pause(); };
    requestAnimationFrame(passo);
  };
  const tocar = () => { if (!ligado) return Promise.resolve(false); return musica.play().then(() => { fade(abafado ? 0.015 : VOL, 1800); return true; }).catch(() => false); };
  window.RS_SHELL = {
    get ligado() { return ligado; },
    definir(v) { if (CEL) return; ligado = v; ls.set('rs-som', v ? '1' : '0'); if (v) tocar(); else fade(0, 700); avisos.forEach((fn) => { try { fn(ligado); } catch {} }); },
    tocar, duck(sim) { abafado = sim; if (ligado && !musica.paused) fade(sim ? 0.015 : VOL, 600); },
    aoMudar(fn) { avisos.add(fn); return () => avisos.delete(fn); },
    estado: () => ({ ligado, tocando: !musica.paused, volume: +musica.volume.toFixed(3), tempo: +musica.currentTime.toFixed(1) }),
  };
  tocar();   // tenta já; se o navegador bloquear, começa no 1º clique/tecla/toque dentro do site

  // ---------- páginas dentro da casca
  const gesto = () => { if (ligado && musica.paused) tocar(); };
  f.addEventListener('load', () => {
    let w; try { w = f.contentWindow; void w.location.href; } catch { return; }
    const u = new URL(w.location.href);
    if (u.origin !== location.origin) return;
    let rel = u.pathname.startsWith(raizURL.pathname) ? u.pathname.slice(raizURL.pathname.length) : u.pathname;
    if (rel === '' || rel === 'index.html') { f.src = abs('inicio.html'); return; }   // nunca uma casca dentro da outra
    ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => w.addEventListener(ev, gesto, true));
    document.title = w.document.title;
    const alvo = rel === 'inicio.html' ? raizURL.pathname : raizURL.pathname + rel.replace(/\.html$/, '');   // (18/12 66) sem # e sem .html
    history.replaceState(null, '', alvo);
  });
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, gesto, true));
  f.src = abs(valido(pedido) ? pedido : 'inicio.html');
  // link antigo com #/ colado com a casca já aberta: abre a página (e o endereço volta a ficar limpo)
  addEventListener('hashchange', () => { let h = decodeURIComponent(location.hash.replace(/^#\/?/, '')); if (!h) return;
    if (!/\.html(#|$)/.test(h)) h = h.replace(/^([^#]*)/, '$1.html'); if (valido(h)) f.src = abs(h); });
})();

// Esc/Backspace com o foco na casca (fora da página): repassa para a página, que trata como o botão "Voltar"
(() => {
  const f = document.getElementById('pg'); if (!f) return;
  addEventListener('keydown', (e) => {
    if ((e.key !== 'Backspace' && e.key !== 'Escape') || e.altKey || e.ctrlKey || e.metaKey) return;
    try {
      // (08/12) etiqueta do perfume aberta na página: o Esc só a devolve (mk-corda.js), não volta de página
      if (f.contentDocument && f.contentDocument.querySelector('.mk-palco.vendo')) { e.preventDefault(); f.contentWindow.dispatchEvent(new KeyboardEvent('keydown', { key: e.key })); return; }
      const v = f.contentDocument && f.contentDocument.querySelector('a.voltar'); if (v) { e.preventDefault(); v.click(); }
    } catch {}
  });
})();

// (11/12) teclas de navegação com o foco na casca (ex.: só rolou com a rodinha, sem clicar na página):
// repassa para a página, que move o trilho (Home = início, End = fim, setas, PageUp/PageDown, Espaço)
(() => {
  const f = document.getElementById('pg'); if (!f) return;
  const NAV = new Set(['Home', 'End', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ']);
  addEventListener('keydown', (e) => {
    if (!NAV.has(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
    try {
      if (!f.contentDocument || !f.contentDocument.getElementById('trilho')) return;   // só nas páginas de projeto
      e.preventDefault();
      f.contentWindow.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, shiftKey: e.shiftKey }));
    } catch {}
  });
})();
