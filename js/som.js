/* Som do site: efeitos discretos nesta página + música de fundo contínua.
   Dentro da casca (index.html) a música é a da casca, que nunca recarrega: ela não para ao trocar de página.
   Fora da casca (página aberta sozinha) a página toca a própria música e retoma do ponto salvo.
   O navegador só libera som depois do 1º clique/toque/tecla do visitante. O botão do header liga/desliga. */
(() => {
  const btn = document.getElementById('som'); if (!btn) return;
  if (matchMedia('(max-width: 760px)').matches) { btn.hidden = true; return; }   // (17/12) celular: sem som nenhum
  const base = ((document.querySelector('script[src*="js/som.js"]') || { getAttribute: () => 'js/som.js' }).getAttribute('src') || 'js/som.js').split('?')[0].replace('js/som.js', '') + 'assets/sfx/';
  const VOL_MUSICA = 0.05, VOL_GERAL_EFEITOS = 0.3;
  const NOMES = ['whoosh-grande', 'hover-card', 'hover-botao', 'clique-botao', 'menu-abre', 'menu-fecha', 'troca-pagina', 'som-liga'];
  const ss = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} } };
  const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  const ext = new Audio().canPlayType('audio/ogg; codecs="opus"') ? '.ogg' : '.mp3';
  const casca = (() => { try { return window.parent !== window && window.parent.RS_SHELL ? window.parent.RS_SHELL : null; } catch { return null; } })();

  // ---------- música: da casca (contínua) ou desta página (sozinha)
  const musicaLocal = (() => {
    if (casca) return null;
    const m = new Audio(base + 'musica-ambiente' + ext); m.loop = true; m.preload = 'none'; m.volume = 0;
    const t = parseFloat(ss.get('rs-som-t') || '0');
    if (t > 0) m.addEventListener('loadedmetadata', () => { try { m.currentTime = t % (m.duration || 1e9); } catch {} }, { once: true });
    addEventListener('pagehide', () => ss.set('rs-som-t', String(m.currentTime || 0)));
    return m;
  })();
  let ligadoLocal = ls.get('rs-som') !== '0', abafado = false, fadeId = 0;
  const fade = (alvo, ms) => {
    const m = musicaLocal, id = ++fadeId, de = m.volume, t0 = performance.now();
    const f = (t) => { if (id !== fadeId) return; const k = Math.min(1, Math.max(0, (t - t0) / ms)); m.volume = Math.min(1, Math.max(0, de + (alvo - de) * k)); if (k < 1) requestAnimationFrame(f); else if (!alvo) m.pause(); };
    requestAnimationFrame(f);
  };
  const M = casca ? {
    ligado: () => casca.ligado, definir: (v) => casca.definir(v), tocar: () => casca.tocar(), duck: (s) => casca.duck(s), estado: () => casca.estado(),
  } : {
    ligado: () => ligadoLocal,
    definir(v) { ligadoLocal = v; ls.set('rs-som', v ? '1' : '0'); if (v) this.tocar(); else fade(0, 700); },
    tocar: () => (ligadoLocal ? musicaLocal.play().then(() => { fade(abafado ? 0.015 : VOL_MUSICA, 1800); return true; }).catch(() => false) : Promise.resolve(false)),
    duck(s) { abafado = s; if (ligadoLocal && !musicaLocal.paused) fade(s ? 0.015 : VOL_MUSICA, 600); },
    estado: () => ({ ligado: ligadoLocal, tocando: !musicaLocal.paused, volume: +musicaLocal.volume.toFixed(3), tempo: +musicaLocal.currentTime.toFixed(1) }),
  };

  // ---------- efeitos (Web Audio, carregados já na abertura)
  let ctx = null, ganho = null, ultimo = 0; const buf = {};
  async function efeitos() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    ganho = ctx.createGain(); ganho.gain.value = VOL_GERAL_EFEITOS; ganho.connect(ctx.destination);
    await Promise.all(NOMES.map(async (n) => { try { const r = await fetch(base + n + ext); buf[n] = await ctx.decodeAudioData(await r.arrayBuffer()); } catch {} }));
  }
  function tocar(n, vol = 1) {
    if (!M.ligado() || !ctx || !buf[n]) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const agora = performance.now(); if (agora - ultimo < 60) return; ultimo = agora;
    const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = vol; s.buffer = buf[n]; s.connect(g).connect(ganho); s.start();
  }

  // ---------- botão do header
  function marcar() { const v = M.ligado(); btn.classList.toggle('on', v); btn.setAttribute('aria-pressed', v); btn.setAttribute('aria-label', v ? 'Desligar som' : 'Ligar som'); }
  marcar();
  if (casca) { const solta = casca.aoMudar(marcar); addEventListener('pagehide', solta); }
  btn.addEventListener('click', async (e) => { e.stopImmediatePropagation(); const v = !M.ligado(); M.definir(v); marcar(); if (v) { await efeitos(); tocar('som-liga', 0.3); } }, true);

  // ---------- começa: efeitos já carregam; a música tenta tocar e, se bloqueada, começa no 1º gesto
  if (M.ligado()) { efeitos(); M.tocar(); }
  const gesto = () => { ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => removeEventListener(ev, gesto, true)); if (M.ligado()) { efeitos(); M.tocar(); } };
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, gesto, true));

  // reel com som aberto: a música abaixa; ao fechar, volta
  window.RS_SOM_DUCK = (sim) => M.duck(sim);

  // ---------- hover: cards de trabalho = launch_dnmenu1 + seleção + zoom curto, bem baixo; botões, menu e setas = mix B
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest('.cardp,.pill,.som,.menu a,.menu button,.nav button,.it.prox,.reel .titulo .play'); if (!el || el.contains(e.relatedTarget)) return;
    const card = el.classList.contains('cardp'); tocar(card ? 'hover-card' : 'hover-botao', card ? 0.05 : 0.18);
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('#som')) return;
    const menuBtn = e.target.closest('#btnMenu');
    if (menuBtn) { tocar(menuBtn.classList.contains('aberto') ? 'menu-fecha' : 'menu-abre', 0.24); return; }   // roda antes do main.js trocar o estado
    // transições de ida e volta: o som toca na casca (que não recarrega), então não é cortado pela troca de página
    const naCasca = (nome, vol, reserva) => {
      if (casca && M.ligado()) { try { const au = new window.parent.Audio(new URL(base + nome + ext, location.href).href); au.volume = Math.min(1, vol * VOL_GERAL_EFEITOS); au.play().catch(() => {}); return; } catch {} }
      tocar(reserva, Math.min(1, vol * 0.5));
    };
    if (e.target.closest('.voltar-topo')) return;   // ele aciona o Voltar da página, que já toca o som
    if (e.target.closest('a.cardp')) naCasca('whoosh-card', 0.75, 'whoosh-grande');          // IDA (mais alto)
    else if (e.target.closest('a.voltar')) naCasca('whoosh-volta', 0.75, 'whoosh-grande');   // VOLTA: o mesmo whoosh ao contrário
    else if (e.target.closest('a')) {
      // (08/12) troca de página interna: o som toca quando o logo abre a página nova (evento rs:abre), não no clique
      const a = e.target.closest('a'), u = new URL(a.href, location.href);
      const interna = a.target !== '_blank' && u.origin === location.origin && !(u.hash && u.pathname === location.pathname);
      if (!interna) tocar('troca-pagina', 0.2);
    }
    else if (e.target.closest('button,.reel .box')) tocar('clique-botao', 0.2);
  }, true);
  // (08/12) o logo da transição abriu a página nova: agora sim o som de troca (pela casca, que tem permissão de áudio)
  document.addEventListener('rs:abre', () => {
    if (!M.ligado()) return;
    if (casca) { try { const au = new window.parent.Audio(new URL(base + 'troca-pagina' + ext, location.href).href); au.volume = Math.min(1, 0.35 * VOL_GERAL_EFEITOS); au.play().catch(() => {}); return; } catch {} }
    tocar('troca-pagina', 0.3);
  });
  window.RS_SOM = { estado: () => ({ ...M.estado(), casca: !!casca, carregados: Object.keys(buf).length }) };
})();
