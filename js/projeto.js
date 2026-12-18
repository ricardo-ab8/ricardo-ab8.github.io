/* Página de projeto: trilho horizontal (passo 1 - exp(-12·dt)); no fim, continuar rolando enche a barra e abre o próximo projeto */
(() => {
  const tr = document.getElementById('trilho'); if (!tr) return;
  const fx = tr.querySelector('.faixa'), barra = document.querySelector('.prox-barra'), fill = barra && barra.querySelector('i');
  const prox = fx.querySelector('.it.prox');
  // (17/12) celular, no formato da lusion: o fim é só o título do próximo projeto, grande, na cor da marca dele,
  //   com "Próximo projeto ——— ↓" embaixo. Puxando no fim, a linha enche e o título sobe até virar o título da página seguinte.
  let tocando = false, soltou = 0, cobriu = 0, proxCls = [], folga = null, folH = 1, restY = 0, pCel = 0, mexeu = false, tFim = 0;
  // parou de rolar (e sem dedo na tela): passou de 25% → completa; senão a folga volta sozinha
  const agFim = () => { clearTimeout(tFim); tFim = setTimeout(() => { if (saindo || tocando || !folga) return;
    if (pCel >= 0.25 && mexeu) sair(); else if (pCel > 0.002) scrollTo({ top: restY, behavior: 'smooth' }); }, 160); };
  const CELP = document.documentElement.classList.contains('rs-cel') && !!prox;
  if (CELP) {
    prox.classList.add('prox-cel');
    const rod = document.createElement('span'); rod.className = 'pc-rod'; rod.setAttribute('aria-hidden', 'true');
    rod.innerHTML = '<span>Próximo projeto</span><b><i></i></b><em></em>'; prox.appendChild(rod);
    // (17/12 56) faixa clara da lusion: ao fundo, a imagem do próximo projeto bem apagada (a "textura" da faixa)
    const tex = document.createElement('span'); tex.className = 'pc-tex'; tex.setAttribute('aria-hidden', 'true');
    const pim = prox.dataset.img || (prox.querySelector('img') && prox.querySelector('img').getAttribute('src'));
    if (pim) tex.style.backgroundImage = `url("${new URL(pim, location.href).href}")`; prox.prepend(tex);
    fetch(prox.href).then((r) => r.text()).then((h) => {
      const d = new DOMParser().parseFromString(h, 'text/html'), h1 = d.querySelector('main h1'), st = (d.body && d.body.getAttribute('style')) || '';
      const or = (st.match(/--or:\s*([^;]+)/) || [])[1], bg = (st.match(/--bg:\s*([^;]+)/) || [])[1], tit = prox.querySelector('.disp');
      // (17/12 t) próximo é marca: o título dela é a palavra-logo (imagem) → mostra a mesma palavra-logo
      const pal = d.querySelector('.marca-head h1 .palavra');
      if (pal && tit) { const im = document.createElement('img'); im.className = 'pc-pal'; im.src = new URL(pal.getAttribute('src'), prox.href).href; im.alt = pal.alt || ''; tit.textContent = ''; tit.appendChild(im); const tx = prox.querySelector('.pc-tex'); if (tx) tx.remove(); }
      else if (h1 && tit) tit.innerHTML = h1.innerHTML.replace(/<(?!br\b)[^>]*>/gi, '');
      if (!pal && !(h1 && h1.textContent.trim()) && tit) tit.textContent = (d.title || '').split('·')[0].trim();
      if (d.body) proxCls = [...d.body.classList];
      if (or) prox.style.setProperty('--pn', or.trim()); prox.style.setProperty('--pb', bg ? bg.trim() : getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#02040a');
    }).catch(() => {});
    // (17/12 t) o bloco ocupa a tela inteira e o título fica na MESMA posição do título no topo de uma página de projeto
    const meu = document.querySelector('.proj .info h1');
    if (meu) { const q = meu.getBoundingClientRect(); prox.style.setProperty('--pt', Math.round(q.top + scrollY) + 'px'); prox.style.setProperty('--pl', Math.round(q.left) + 'px'); }
    addEventListener('touchstart', () => { tocando = true; mexeu = true; clearTimeout(tFim); }, { passive: true });
    // (60) no Android a puxada pelo dedo não funcionava (no fim da página o navegador quase não entrega os movimentos do dedo).
    //   Agora é rolagem de verdade, como na lusion: depois da faixa há uma folga; o conteúdo fica preso (sticky) e rolar a folga
    //   — com o dedo ou no embalo — enche a linha. Chegou ao fim, abre; soltou passando de 35%, completa; antes disso, volta.
    folga = document.createElement('div'); folga.className = 'pc-folga'; folga.setAttribute('aria-hidden', 'true'); tr.appendChild(folga);
    fx.classList.add('fx-preso');
    const medeFolga = () => { const H = fx.offsetHeight; fx.style.top = Math.round(innerHeight - H) + 'px'; folH = folga.offsetHeight || 1;
      restY = Math.max(0, document.documentElement.scrollHeight - innerHeight - folH); };
    medeFolga(); addEventListener('resize', medeFolga); new ResizeObserver(medeFolga).observe(fx);
    addEventListener('load', () => { medeFolga(); if (scrollY > restY + 1) scrollTo({ top: restY, behavior: 'instant' }); });
    addEventListener('scroll', () => { pCel = Math.max(0, Math.min(1, (scrollY - restY) / folH));
      if (pCel >= 0.99 && mexeu && !saindo) sair(); else agFim(); }, { passive: true });
    // (58) soltou com a linha passando da metade → completa sozinho (não precisa puxar até o topo do telefone)
    addEventListener('touchend', () => { tocando = false; soltou = performance.now(); agFim(); }, { passive: true });
    addEventListener('touchcancel', () => { tocando = false; soltou = performance.now(); }, { passive: true });
  }
  const desk = matchMedia('(min-width: 1000px)');
  if (desk.matches && window.RS && window.RS.lenis) { window.RS.lenis.destroy(); window.RS.lenis = null; }
  let alvo = 0, x = 0, max = 0, ant = 0, t0 = performance.now(), arr = null, extra = 0, saindo = false, ultimoEmpurrao = 0;
  const medir = () => { max = Math.max(0, fx.scrollWidth - tr.clientWidth); alvo = Math.min(alvo, max); };
  medir(); addEventListener('resize', medir); new ResizeObserver(medir).observe(fx);
  fx.querySelectorAll('img,video').forEach((m) => m.addEventListener(m.tagName === 'IMG' ? 'load' : 'loadedmetadata', medir));

  // empurrar além do fim enche a barra do próximo projeto
  const empurra = (d) => {
    if (saindo || CELP) return;   // (60) celular: a linha segue a rolagem da folga
    // (59) celular: "no fim" = a faixa do próximo já está quase toda na tela (tolerante à barra de endereço que some/aparece
    //   e a arredondamentos do telefone); antes exigia o último pixel da página, e no telefone real a puxada não começava a contar
    const noFim = desk.matches ? alvo >= max - 2 : CELP ? prox.getBoundingClientRect().bottom <= (window.visualViewport ? visualViewport.height : innerHeight) + 60
      : innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    if (noFim && d > 0) { extra = Math.min(1, extra + d / (desk.matches ? 900 : CELP ? 150 : 600)); ultimoEmpurrao = performance.now(); }
    else if (d < 0) extra = Math.max(0, extra + d / 400);
    if (extra >= 1) sair();
  };
  // início mais lento (03/12): enquanto o texto do projeto está saindo, a rolagem anda menos e mais macia, para ver a saída
  const zonaIni = () => { const i = fx.querySelector('.it.info'); return (i ? i.offsetWidth : innerWidth * 0.4) * 0.9; };
  const fatorIni = (a) => { const z = zonaIni(), q = Math.max(0, Math.min(1, a / z)); return 0.38 + 0.62 * q * q; };
  const mover = (d) => { if (desk.matches) { const antes = alvo; alvo = Math.max(0, Math.min(max, alvo + d * fatorIni(d > 0 ? alvo : Math.max(0, alvo + d * 0.5)))); empurra(d - (alvo - antes)); } };
  addEventListener('wheel', (e) => { const d = e.deltaY + e.deltaX; if (desk.matches) { e.preventDefault(); mover(d); } else empurra(d); }, { passive: false });
  addEventListener('message', (e) => { if (e.origin === location.origin && e.data && typeof e.data.rsRoda === 'number') mover(e.data.rsRoda); });
  // teclado (11/12): → ↓ PageDown Espaço avançam · ← ↑ PageUp voltam · End vai ao fim (Home: botão Início, mais abaixo)
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))) return;
    const k = e.key, passo = innerWidth * 0.4, pag = innerWidth * 0.8;
    // Shift+PageUp = início, Shift+PageDown = fim (alternativa a Home/End, que alguns teclados não enviam sem Fn)
    if (e.shiftKey && k === 'PageUp') { e.preventDefault(); window.RS_TRILHO.inicio(); return; }
    if (e.shiftKey && k === 'PageDown' && desk.matches) { e.preventDefault(); alvo = max; return; }
    const d = { ArrowRight: passo, ArrowDown: passo, ArrowLeft: -passo, ArrowUp: -passo, PageDown: pag, ' ': pag, PageUp: -pag }[k];
    if (d !== undefined) { if (desk.matches) { e.preventDefault(); mover(e.shiftKey && k === ' ' ? -pag : d); } return; }
    if (k === 'End' && desk.matches) { e.preventDefault(); alvo = max; }
  });
  tr.addEventListener('pointerdown', (e) => { if (!desk.matches || e.target.closest('video,a,canvas,button,.pl,.cel-bt')) return; arr = { x: e.clientX, a: alvo }; tr.setPointerCapture(e.pointerId); tr.classList.add('arrastando'); });
  tr.addEventListener('pointermove', (e) => { if (arr) { const n = arr.a - (e.clientX - arr.x) * 1.5; mover(n - alvo); } });
  const solta = () => { arr = null; tr.classList.remove('arrastando'); };
  tr.addEventListener('pointerup', solta); tr.addEventListener('pointercancel', solta);
  // celular: puxar para cima no fim da página
  let ty = null;
  addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', (e) => { if (ty == null || desk.matches) return; const y = e.touches[0].clientY; empurra((ty - y) * 1.4); ty = y; }, { passive: true });

  // (16/12) página em produção: aberta pelo endereço, mostra o aviso por cima e volta para a marca
  if (document.body.hasAttribute('data-em-breve')) {
    const vt = document.querySelector('.info .voltar'), dest = vt ? vt.getAttribute('href') : '../trabalhos.html';
    const veu = document.createElement('div'); veu.className = 'em-breve-veu'; veu.setAttribute('role', 'dialog'); veu.setAttribute('aria-label', 'Projeto em produção');
    veu.innerHTML = `<i aria-hidden="true"></i><b>Em produção</b><p>Este projeto ainda está sendo preparado. Volte em breve.</p><a class="pill" href="${dest}"><span class="dot"></span>Voltar</a>`;
    document.body.appendChild(veu);
    document.querySelectorAll('main video').forEach((v) => { v.pause(); v.preload = 'none'; v.removeAttribute('autoplay'); });
  }
  // (16/12) player de celular: vídeo inteiro (sem corte), barra de progresso com busca, play/pausa e volume
  //   (botões − / + na tela e nas laterais do aparelho; o volume começa no meio, 50%)
  function celPlayer(f, v) {
    // (16/12) também serve ao tablet (vídeo horizontal: moldura .nav vira tablet) e tem botão de tela cheia
    const tab = f.classList.contains('disp-tab'), cel = f.querySelector(tab ? '.nav' : '.cel');
    if (tab) cel.classList.add('tab');
    // (16/12) carrega antes de mostrar: fica na capa com "carregando" até ter dados para tocar sem parar (ou 8 s)
    v.autoplay = false; v.removeAttribute('autoplay'); v.preload = 'auto'; v.pause();
    const pronto = () => { if (f._pronto) return; f._pronto = true; f.classList.remove('carregando'); if (f._visivel && !f._pausou) v.play().catch(() => {}); };
    const folga = () => { const b = v.buffered, d = v.duration; if (!b.length || !d) return false; const fim = b.end(b.length - 1); return fim >= d - 0.3 || fim - v.currentTime >= 10; };   // 10 s já baixados à frente, ou o vídeo inteiro
    if (folga()) f._pronto = true; else { f._pronto = false; f.classList.add('carregando'); const ve = () => { if (folga()) pronto(); }; v.addEventListener('progress', ve); v.addEventListener('canplaythrough', ve); setTimeout(pronto, 15000); if (v.readyState === 0) v.load(); }
    // avisa quando o vídeo inteiro já baixou (as camadas da John Deere esperam por isso para não disputar a internet)
    const tudo = () => { const b = v.buffered; if (b.length && v.duration && b.end(b.length - 1) >= v.duration - 0.3) { v.removeEventListener('progress', tudo); v.dataset.baixado = '1'; v.dispatchEvent(new Event('rs-baixado')); } };
    v.addEventListener('progress', tudo); tudo();
    v.addEventListener('waiting', () => f.classList.add('carregando'));
    v.addEventListener('playing', () => f.classList.remove('carregando'));
    const tela = document.createElement('div'); tela.className = 'tela';
    cel.insertBefore(tela, v); tela.appendChild(v);
    const dica = cel.querySelector('.som-vid'); if (dica) tela.appendChild(dica);
    const fmt = (t) => { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + (s < 10 ? '0' : '') + s; };
    const pl = document.createElement('div'); pl.className = 'pl';
    pl.innerHTML = '<div class="pl-barra" role="slider" tabindex="0" aria-label="Posição do vídeo" aria-valuemin="0" aria-valuemax="100"><i class="pl-trilha"><i class="pl-prog"></i></i><b class="pl-bola"></b></div>'
      + '<div class="pl-t"><span class="pl-a">0:00</span><span class="pl-d">0:00</span></div>'
      + '<div class="pl-bts"><button type="button" class="pl-menos" aria-label="Diminuir volume"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 12h5" class="tr"/></svg></button>'
      + '<button type="button" class="pl-play" aria-label="Pausar"><svg viewBox="0 0 24 24" class="ic-pausa"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg><svg viewBox="0 0 24 24" class="ic-play"><path d="M7 4.5v15l12-7.5z"/></svg></button>'
      + '<button type="button" class="pl-mais" aria-label="Aumentar volume"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 12h5M18.5 9.5v5" class="tr"/></svg></button>'
      + '<button type="button" class="pl-cheia" aria-label="Tela cheia"><svg viewBox="0 0 24 24"><path class="tr" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button></div>';
    tela.appendChild(pl);
    const hud = document.createElement('div'); hud.className = 'pl-hud'; hud.innerHTML = '<i></i><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/></svg>'; tela.appendChild(hud);
    ['mais', 'menos'].forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cel-bt cel-' + k; b.setAttribute('aria-label', k === 'mais' ? 'Aumentar volume' : 'Diminuir volume'); cel.appendChild(b); });
    const prog = pl.querySelector('.pl-prog'), bola = pl.querySelector('.pl-bola'), barra = pl.querySelector('.pl-barra'), ta = pl.querySelector('.pl-a'), td = pl.querySelector('.pl-d'), hi = hud.querySelector('i');
    const ar = () => { if (v.videoWidth) { tela.style.setProperty('--ar', v.videoWidth + '/' + v.videoHeight); tela.style.setProperty('--hw', (v.videoHeight / v.videoWidth).toFixed(4)); } td.textContent = fmt(v.duration); };
    v.addEventListener('loadedmetadata', ar); if (v.readyState >= 1) ar();
    let vol = 0.5, ultA = '', tHud = 0;
    v.volume = vol;
    const pinta = () => {
      const d = v.duration || 0, p = d ? v.currentTime / d : 0;
      prog.style.transform = 'scaleX(' + p.toFixed(4) + ')'; bola.style.left = (p * 100).toFixed(2) + '%';
      const a = fmt(v.currentTime); if (a !== ultA) { ta.textContent = a; ultA = a; barra.setAttribute('aria-valuenow', Math.round(p * 100)); }
    };
    let raf = 0; const loop = () => { pinta(); raf = v.paused ? 0 : requestAnimationFrame(loop); };
    v.addEventListener('play', () => { f.classList.remove('pausado'); if (!raf) raf = requestAnimationFrame(loop); });
    v.addEventListener('pause', () => { f.classList.add('pausado'); pinta(); });
    v.addEventListener('seeked', pinta);
    const somEstado = () => { f.classList.toggle('com-som', !v.muted); f.classList.toggle('mudo', v.muted); hi.style.transform = 'scaleY(' + (v.muted ? 0 : vol) + ')'; hud.classList.toggle('mudo', v.muted); };
    const mostraHud = () => { hud.classList.add('on'); clearTimeout(tHud); tHud = setTimeout(() => hud.classList.remove('on'), 1300); };
    const muda = (d) => {
      if (v.muted) { if (d > 0) { v.muted = false; if (vol <= 0) vol = 0.1; } }
      else { vol = Math.min(1, Math.max(0, Math.round((vol + d) * 10) / 10)); if (vol <= 0) v.muted = true; }
      v.volume = Math.max(vol, 0.0001); somEstado(); mostraHud(); if (v.paused && !f._pausou) v.play().catch(() => {});
    };
    const para = (e) => { e.stopPropagation(); };
    pl.addEventListener('click', para); pl.addEventListener('pointerdown', para);
    pl.querySelector('.pl-play').addEventListener('click', () => { if (v.paused) { f._pausou = false; v.play().catch(() => {}); } else { f._pausou = true; v.pause(); } });
    pl.querySelector('.pl-mais').addEventListener('click', () => muda(0.1));
    pl.querySelector('.pl-cheia').addEventListener('click', () => {
      const d = document;
      if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
      emAlta();
      const pede = tela.requestFullscreen || tela.webkitRequestFullscreen;
      if (pede) { const r = pede.call(tela); if (r && r.catch) r.catch(() => { if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); }); }
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();   // iPhone: só o vídeo entra em tela cheia
      if (v.muted) { v.muted = false; v.volume = Math.max(vol, 0.0001); somEstado(); }
    });
    // (16/12) na página roda a versão leve (carrega rápido e fica no cache); a alta só entra na tela cheia, no mesmo ponto
    const emAlta = () => {
      const hd = v.dataset.hd; if (!hd || v.dataset.alta) return; v.dataset.alta = '1';
      const t = v.currentTime, tocando = !v.paused;
      v.innerHTML = `<source src="${hd}.webm" type="video/webm"><source src="${hd}.mp4" type="video/mp4">`; v.load();
      v.addEventListener('loadedmetadata', () => { try { v.currentTime = t; } catch {} if (tocando) v.play().catch(() => {}); }, { once: true });
    };
    const marcaCheia = () => f.classList.toggle('cheia', (document.fullscreenElement || document.webkitFullscreenElement) === tela);
    document.addEventListener('fullscreenchange', marcaCheia); document.addEventListener('webkitfullscreenchange', marcaCheia);
    pl.querySelector('.pl-menos').addEventListener('click', () => muda(-0.1));
    cel.querySelectorAll('.cel-bt').forEach((b) => { b.addEventListener('pointerdown', para); b.addEventListener('click', (e) => { e.stopPropagation(); muda(b.classList.contains('cel-mais') ? 0.1 : -0.1); }); });
    // busca: clicar ou arrastar na barra escolhe o tempo
    let arrasta = false;
    const busca = (e) => { const r = barra.getBoundingClientRect(), p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); if (v.duration) { v.currentTime = p * v.duration; pinta(); } };
    barra.addEventListener('pointerdown', (e) => { arrasta = true; barra.setPointerCapture(e.pointerId); f.classList.add('buscando'); busca(e); });
    barra.addEventListener('pointermove', (e) => { if (arrasta) busca(e); });
    const fim = () => { arrasta = false; f.classList.remove('buscando'); };
    barra.addEventListener('pointerup', fim); barra.addEventListener('pointercancel', fim);
    barra.addEventListener('keydown', (e) => { const k = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (k && v.duration) { e.preventDefault(); e.stopPropagation(); v.currentTime = Math.min(v.duration, Math.max(0, v.currentTime + k)); } });
    // (18/12 64) celular: os botões somem sozinhos e voltam com um toque na tela; o som fica num ícone sempre visível no canto
    const CELPL = document.documentElement.classList.contains('rs-cel');
    let tPl = 0;
    const escondeDepois = () => { clearTimeout(tPl); tPl = setTimeout(() => { if (!v.paused && !arrasta) f.classList.remove('pl-vis'); }, 3000); };   // (18/12 67) 3 s sem toque
    const mostraPl = () => { f.classList.add('pl-vis'); escondeDepois(); };
    if (CELPL) {
      const mu = document.createElement('button'); mu.type = 'button'; mu.className = 'pl-mudo'; mu.setAttribute('aria-label', 'Ligar ou desligar o som');
      mu.innerHTML = '<svg viewBox="0 0 24 24" class="ic-mudo"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9.5l5 5M21 9.5l-5 5" class="tr"/></svg><svg viewBox="0 0 24 24" class="ic-som"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9a4 4 0 0 1 0 6M18.8 6.5a7.5 7.5 0 0 1 0 11" class="tr"/></svg>';
      tela.appendChild(mu);
      mu.addEventListener('pointerdown', para);
      mu.addEventListener('click', (e) => { e.stopPropagation(); v.muted = !v.muted; if (!v.muted && vol <= 0) vol = 0.5; v.volume = Math.max(vol, 0.0001); somEstado(); if (v.paused && !f._pausou) v.play().catch(() => {}); });
      pl.addEventListener('pointerdown', mostraPl); pl.addEventListener('click', mostraPl);
      v.addEventListener('click', () => { if (f.classList.contains('pl-vis')) { clearTimeout(tPl); f.classList.remove('pl-vis'); } else mostraPl(); });
      document.addEventListener('fullscreenchange', mostraPl); document.addEventListener('webkitfullscreenchange', mostraPl);   // (18/12 67) entrou/saiu da tela cheia: mostra e some em 3 s
      v.addEventListener('play', escondeDepois); v.addEventListener('pause', () => { clearTimeout(tPl); f.classList.add('pl-vis'); });
    } else
    // tocar na imagem liga/desliga o som (como antes)
    v.addEventListener('click', () => { v.muted = !v.muted; if (!v.muted && vol <= 0) vol = 0.5; v.volume = vol; somEstado(); mostraHud(); });
    somEstado();
  }

  // vídeos: tocam mudos; um toque liga/desliga o som
  fx.querySelectorAll('.disp-cel,.disp-nav').forEach((f) => {
    const v = f.querySelector('video');
    if (f.classList.contains('disp-cel') || f.classList.contains('disp-tab')) celPlayer(f, v);
    else f.addEventListener('click', () => { v.muted = !v.muted; f.classList.toggle('com-som', !v.muted); if (v.paused) v.play().catch(() => {}); });
    new IntersectionObserver(([en]) => { f._visivel = en.isIntersecting; if (en.isIntersecting) { if (!f._pausou && f._pronto !== false) v.play().catch(() => {}); } else v.pause(); }, { root: desk.matches ? tr : null, threshold: 0.2 }).observe(f);
  });

  // entrada dos blocos (04/12/2026, como na Klave): cada bloco nasce pequeno e cresce quando chega na tela
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const its = fx.querySelectorAll(':scope > .it:not(.info):not(.disp-cel):not(.disp-nav):not(.prox):not(.kl):not(.kit3d):not(.cu-b)')   /* .cu-b: entrada e saída próprias (curso-processo.js) */;
    const io = new IntersectionObserver((es) => es.forEach((en) => en.target.classList.toggle('ent', en.isIntersecting)), { root: desk.matches ? tr : null, threshold: 0.12 });   // (16/12) vai e volta: sai ao deixar a tela e entra de novo ao voltar (como na página do curso)
    its.forEach((el) => { el.classList.add('anima-it'); io.observe(el); });
  }

  // camadas do processo: separam quando o bloco entra na tela
  fx.querySelectorAll('[data-camadas]').forEach((el) => new IntersectionObserver(([en]) => el.classList.toggle('aberto', en.isIntersecting), { root: desk.matches ? tr : null, threshold: 0.35 }).observe(el));
  // clipes de processo: só tocam quando aparecem
  fx.querySelectorAll('.camadas video,.kit video').forEach((v) => new IntersectionObserver(([en]) => { if (en.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { root: desk.matches ? tr : null }).observe(v));

  // camada "Áudio aprimorado": antes e depois tocam juntos (um mudo); a chave troca qual se ouve, na hora
  fx.querySelectorAll('.v.aud').forEach((box) => {
    const base = box.dataset.aud, A = { antes: new Audio(base + 'antes.mp3'), depois: new Audio(base + 'depois.mp3') };
    Object.values(A).forEach((a) => { a.preload = 'none'; });
    const btn = box.querySelector('.aud-play'), cvs = { antes: box.querySelector('.antes canvas'), depois: box.querySelector('.depois canvas') };
    let onda = null, dur = 12, q = 'depois'; box.dataset.q = q;
    fetch(base + 'onda.json').then((r) => r.json()).then((j) => { onda = j; dur = j.dur; desenha(); }).catch(() => {});
    const ic = (t) => { btn.innerHTML = t ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>'; };
    function desenha() {
      if (!onda) return;
      const p = (A.depois.currentTime || 0) / dur, cor = getComputedStyle(box).getPropertyValue('--or').trim() || '#8bd448';
      for (const k of ['antes', 'depois']) {
        const c = cvs[k], r = c.getBoundingClientRect(), pr = Math.min(devicePixelRatio, 2);
        if (!r.width) continue;
        if (c.width !== Math.round(r.width * pr)) { c.width = Math.round(r.width * pr); c.height = Math.round(r.height * pr); }
        const x = c.getContext('2d'), W = c.width, H = c.height, v = onda[k], n = v.length, bw = W / n;
        x.clearRect(0, 0, W, H);
        for (let i = 0; i < n; i++) {
          const h = Math.max(1.5 * pr, Math.max(0, (v[i] - 0.16) / 0.84) * H), on = i / n < p;   // piso em dB: o ruído do original aparece entre as palavras
          x.fillStyle = on ? (k === 'antes' ? '#ffffffcc' : cor) : '#ffffff55';
          x.fillRect(i * bw + bw * 0.18, (H - h) / 2, Math.max(1, bw * 0.64), h);
        }
      }
    }
    const escolhe = (k) => { q = k; box.dataset.q = k; A.antes.muted = k !== 'antes'; A.depois.muted = k !== 'depois'; box.querySelectorAll('.aud-ch button').forEach((b) => b.classList.toggle('on', b.dataset.q === k)); };
    const laco = () => { desenha(); if (!A.depois.paused) requestAnimationFrame(laco); };
    const toca = () => { escolhe(q); A.antes.currentTime = A.depois.currentTime; Promise.all([A.antes.play(), A.depois.play()]).then(() => { box.classList.add('toca'); ic(true); requestAnimationFrame(laco); }).catch(() => {}); };
    const para = () => { A.antes.pause(); A.depois.pause(); box.classList.remove('toca'); ic(false); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); A.depois.paused ? toca() : para(); });
    box.querySelectorAll('.aud-ch button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); escolhe(b.dataset.q); if (A.depois.paused) toca(); }));
    A.depois.addEventListener('ended', () => { para(); A.antes.currentTime = 0; A.depois.currentTime = 0; desenha(); });
    A.depois.addEventListener('timeupdate', () => { if (Math.abs(A.antes.currentTime - A.depois.currentTime) > 0.08) A.antes.currentTime = A.depois.currentTime; });
    new IntersectionObserver(([en]) => { if (!en.isIntersecting) para(); else desenha(); }).observe(box);
    addEventListener('resize', desenha); ic(false);
  });

  // universo da marca: cada peça se move com o mouse numa profundidade diferente (data-z)
  fx.querySelectorAll('[data-par]').forEach((bl) => {
    const us = [...bl.querySelectorAll('[data-z]')];
    bl.addEventListener('pointermove', (e) => { const r = bl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      us.forEach((u) => { const z = +u.dataset.z; u.style.transform = `translate3d(${-x * z}px,${-y * z * 0.6}px,0) rotate(${x * z * 0.05}deg)`; }); });
    bl.addEventListener('pointerleave', () => us.forEach((u) => (u.style.transform = '')));
  });

  function sair() {
    saindo = true; if (fill) fill.style.transform = 'scaleX(1)';
    if (CELP) {   // (17/12 56) como na lusion: a faixa clara sobe e cobre a tela, o título vai para o lugar do título da página
      //   seguinte, o fundo escurece e o título ganha a cor de lá; então troca (a página nova começa igual a este último quadro)
      prox.style.setProperty('--pp', '1');
      const r = prox.getBoundingClientRect(), t = prox.querySelector('.disp'), el = t.querySelector('img') || t, q = el.getBoundingClientRect();
      const cs = getComputedStyle(prox), PT = parseFloat(cs.getPropertyValue('--pt')) || 198, PL = parseFloat(cs.getPropertyValue('--pl')) || 15;
      const pb = cs.getPropertyValue('--pb').trim() || '#0b0c0e', pn = cs.getPropertyValue('--pn').trim() || '#fff';
      const E = 'cubic-bezier(.76,0,.24,1)';
      // (58) ponte na casca: as fontes do site já ficam prontas lá, para a cópia do último quadro sair idêntica
      let P = null; try { if (window.parent !== window && window.parent.document) P = window.parent; } catch {}
      if (P && !P.__rsFontes) { try { P.__rsFontes = 1; const css = (document.querySelector('link[href*="base.css"]') || {}).href || location.href;
        [['Satoshi', 'satoshi-light', 300], ['Satoshi', 'satoshi-regular', 400], ['Satoshi', 'satoshi-medium', 500], ['Satoshi', 'satoshi-bold', 700], ['Uni Sans', 'unisans-heavy', 900]].forEach(([fa, ar, w]) => {
          const ff = new P.FontFace(fa, `url(${new URL('../fonts/' + ar + '.woff2', css).href})`, { weight: String(w) }); P.document.fonts.add(ff); ff.load().catch(() => {}); }); } catch {} }
      const veu = document.createElement('div'); veu.className = 'pc-veu'; document.body.appendChild(veu);
      veu.animate([{ opacity: 0 }, { opacity: 0.75 }], { duration: 650, easing: E, fill: 'forwards' });
      const capa = document.createElement('div'); capa.className = 'pc-capa';
      const tx = prox.querySelector('.pc-tex'); if (tx) capa.appendChild(tx.cloneNode(true));
      const ti = el.cloneNode(true); ti.classList.add('pc-capa-t');
      if (el === t) { const ct = getComputedStyle(t); ti.style.cssText = `font:${ct.fontWeight} ${ct.fontSize}/${ct.lineHeight} ${ct.fontFamily};letter-spacing:${ct.letterSpacing};text-transform:${ct.textTransform};text-shadow:none;width:${Math.ceil(q.width) + 2}px`; }
      else ti.style.cssText = `height:${q.height}px;width:auto`;
      capa.style.cssText = `top:${r.top}px;height:${innerHeight - r.top}px`; document.body.appendChild(capa); document.body.appendChild(ti);
      ti.style.left = q.left + 'px'; ti.style.top = q.top + 'px';
      const DUR = 700;
      capa.animate([{ top: r.top + 'px', height: (innerHeight - r.top) + 'px' }, { top: '0px', height: innerHeight + 'px' }], { duration: DUR, easing: E, fill: 'forwards' });
      ti.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${PL - q.left}px,${PT - q.top}px)` }], { duration: DUR, easing: E, fill: 'forwards' });
      capa.animate([{ backgroundColor: '#eceef1' }, { backgroundColor: pb }], { duration: 480, delay: DUR - 220, easing: 'ease-in-out', fill: 'forwards' });
      if (tx) capa.firstChild.animate([{ opacity: 0.1 }, { opacity: 0 }], { duration: 400, delay: DUR - 220, fill: 'forwards' });
      if (el === t) {   // (58) o título termina com o MESMO visual do título de lá (cor ou degradê): sem troca de cor na chegada
        let est = null;
        try { for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; }
          for (const ru of rs) { const sel = ru.selectorText || ''; if (!/\.info h1$/.test(sel.trim())) continue;
            if (proxCls.some((c) => sel.includes('body.' + c + ' '))) { const bi = ru.style.backgroundImage || (ru.style.background || '').match(/(linear|radial)-gradient\(.*\)/)?.[0]; if (bi) est = { bi }; else if (ru.style.color) est = { cor: ru.style.color }; } } } } catch {}
        const fin = ti.cloneNode(true); fin.classList.add('pc-capa-fim'); fin.style.left = ti.style.left; fin.style.top = ti.style.top; fin.style.opacity = '0';
        if (est && est.bi) { fin.style.backgroundImage = est.bi; fin.style.webkitBackgroundClip = 'text'; fin.style.backgroundClip = 'text'; fin.style.color = 'transparent'; fin.style.webkitTextFillColor = 'transparent'; }
        else fin.style.color = (est && est.cor && !/var\(/.test(est.cor)) ? est.cor : pn;
        document.body.appendChild(fin);
        fin.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${PL - q.left}px,${PT - q.top}px)` }], { duration: DUR, easing: E, fill: 'forwards' });
        fin.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, delay: DUR - 220, easing: 'ease-in-out', fill: 'forwards' });
        ti.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, delay: DUR - 220, easing: 'ease-in-out', fill: 'forwards' });
      }
      else ti.animate([{ filter: 'brightness(0) invert(.74)' }, { filter: 'none' }], { duration: 480, delay: DUR - 220, easing: 'ease-in-out', fill: 'forwards' });
      setTimeout(() => {
        const f = ti.getBoundingClientRect();
        try { sessionStorage.setItem('rs-prox', JSON.stringify({ l: f.left, t: f.top, w: f.width, h: f.height })); } catch {}
        // (58) sem piscada na troca: a casca segura uma cópia exata deste último quadro (fundo, cabeçalho e título) por cima
        //   do iframe; a página nova, que começa igual, tira a cópia assim que pinta (main.js) — 4 s no máximo, por segurança
        if (P) try {
          const pd = P.document, br = pd.createElement('div'); br.id = 'rs-ponte';
          br.style.cssText = `position:fixed;inset:0;z-index:2147483000;pointer-events:none;background:${pb}`;
          const copia = (el) => { const c = el.cloneNode(true), a = [el, ...el.querySelectorAll('*')], b = [c, ...c.querySelectorAll('*')];
            a.forEach((x, i) => { const cs = getComputedStyle(x); let tx = ''; for (const k of cs) tx += `${k}:${cs.getPropertyValue(k)};`; b[i].setAttribute('style', tx); b[i].removeAttribute('id');
              if (x.src && b[i].setAttribute) b[i].setAttribute('src', x.src); if (x.tagName === 'A') b[i].removeAttribute('href');
              if (x instanceof HTMLElement) ['::before', '::after'].forEach((ps) => { const pc = getComputedStyle(x, ps); if (!pc.content || pc.content === 'none' || pc.content === 'normal' || pc.display === 'none') return;
                const sp = document.createElement('span'); let st = ''; for (const k of pc) if (k !== 'content') st += `${k}:${pc.getPropertyValue(k)};`; sp.setAttribute('style', st);
                const m = pc.content.match(/^"(.*)"$/); if (m) sp.textContent = m[1]; if (ps === '::before') b[i].prepend(sp); else b[i].append(sp); }); });
            return c; };
          const hdr = document.querySelector('.hdr'); if (hdr) br.appendChild(copia(hdr));
          document.querySelectorAll('.pc-capa-fim').forEach((n) => br.appendChild(copia(n)));
          if (!document.querySelector('.pc-capa-fim')) br.appendChild(copia(ti));
          const velha = pd.getElementById('rs-ponte'); if (velha) velha.remove();
          pd.body.appendChild(br); P.setTimeout(() => br.remove(), 4000);
        } catch {}
        location.href = prox.href;
      }, DUR + 300);
      return;
    }
    const img = prox && (prox.dataset.img || prox.querySelector('img').src);
    try { sessionStorage.setItem('rs-zoom', new URL(img, location.href).href); } catch {}
    const r = prox.getBoundingClientRect(), cl = document.createElement('div');
    cl.className = 'zoomcard'; cl.style.cssText = `top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px;border-radius:15px;background-image:url("${img}")`;
    document.body.appendChild(cl);
    cl.animate([{ top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '15px' }, { top: '0px', left: '0px', width: innerWidth + 'px', height: innerHeight + 'px', borderRadius: '0px' }], { duration: 550, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });   // (16/12) 800 → 550 ms
    setTimeout(() => { location.href = prox.href; }, 530);
  }


  // ---------- bloco de abertura (nome, descrição, ficha): ao rolar para o lado, os blocos saem para a esquerda,
  // um depois do outro (uns atrasados), com fade e um blur leve. Voltando, entram na ordem inversa.
  const info = fx.querySelector('.it.info'), partes = [];
  if (info) {
    const h1 = info.querySelector('h1');
    if (h1) {   // "Kit camisa e pistão" → "Kit camisa / e pistão": o "e" desce; cada linha vira um bloco
      const t = h1.textContent.trim(), m = t.match(/^(.+?)\s+(e|&)\s+(.+)$/i);
      const linhas = m ? [m[1], `${m[2]} ${m[3]}`] : [t];
      h1.setAttribute('aria-label', t); h1.textContent = '';
      linhas.forEach((l) => { const sp = document.createElement('span'); sp.className = 'ln-info'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = l; h1.append(sp); });
    }
    // ordem de saída e atraso (ini) de cada bloco; dist = quanto anda para a esquerda
    const add = (el, ini, dist) => { if (el) partes.push({ el, ini, dist }); };
    // começa no 1º movimento: primeiro o nome (linha a linha), depois os outros textos com um leve atraso entre eles
    info.querySelectorAll('h1 .ln-info').forEach((l, i) => add(l, i * 0.06, 220));
    add(info.querySelector('.eyebrow:not(.dica)'), 0.10, 170);
    add(info.querySelector('.voltar'), 0.13, 140);
    add(info.querySelector('.desc'), 0.17, 190);
    info.querySelectorAll('dl > div').forEach((d, i) => add(d, 0.22 + Math.floor(i / 2) * 0.05 + (i % 2) * 0.03, 170));
    add(info.querySelector('.dica'), 0.30, 140);
  }
  let infoAnt = -1;
  const suave = (q) => q * q * q * (q * (q * 6 - 15) + 10);   // smootherstep
  const someInfo = (xx) => {
    if (!info || !partes.length) return;
    const w = info.offsetWidth || innerWidth * 0.4, prog = Math.max(0, Math.min(1.2, xx / (w * 0.8)));   // tudo some antes de a 1ª cena chegar onde o texto estava
    if (Math.abs(prog - infoAnt) < 0.0005) return; infoAnt = prog;
    for (const pt of partes) {
      const q = Math.max(0, Math.min(1, (prog - pt.ini) / 0.55)), e = suave(q), st = pt.el.style;
      if (e <= 0) { if (st.transform) { st.transform = ''; st.opacity = ''; st.filter = ''; } continue; }
      st.transform = `translateX(${(-pt.dist * e).toFixed(1)}px)`;
      st.opacity = (1 - e).toFixed(3);
      st.filter = e > 0.02 ? `blur(${(e * 3).toFixed(1)}px)` : '';
    }
  };

  const ouvintes = [];
  let extraAnt = -1, barraOn = null;
  const laco = (t) => {
    const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
    if (desk.matches) {
      x += (alvo - x) * (1 - Math.exp(-(x < zonaIni() ? 5 : 12) * dt));   // no começo, a câmera desliza mais devagar
      const vel = (x - ant) / Math.max(dt, 0.001); ant = x;
      const sk = Math.max(-3, Math.min(3, vel * -0.001));
      fx.style.transform = `translate3d(${-x}px,0,0) skewX(${sk}deg)`;
      for (const f of ouvintes) f(x, sk);   // blocos presos na tela (kit 3D) se acertam no MESMO quadro, sem atraso
      someInfo(x);
    } else if (fx.style.transform) fx.style.transform = '';
    if (!saindo && performance.now() - ultimoEmpurrao > 700 && extra > 0) extra = Math.max(0, extra - dt * 0.6); // solta: a barra esvazia
    if (CELP && !saindo) extra = pCel;   // (60) a linha = quanto da folga já rolou
    // (57) só escreve quando muda e não lê a altura da página a cada quadro no celular (forçava recalcular o layout
    //   em todo quadro da rolagem = rolagem travada); a barra de baixo nem aparece no celular
    if (!saindo && extra !== extraAnt) { extraAnt = extra; if (fill) fill.style.transform = `scaleX(${extra})`; if (CELP) prox.style.setProperty('--pp', extra.toFixed(3)); }
    if (barra && !CELP) { const on = extra > 0 || (desk.matches ? alvo >= max - 2 && max > 0 : innerHeight + scrollY >= document.documentElement.scrollHeight - 4); if (on !== barraOn) { barraOn = on; barra.classList.toggle('on', on); } }
    requestAnimationFrame(laco);
  };
  requestAnimationFrame(laco);
  // (56) voltar do telefone depois da passagem: a página anterior volta normal (sem a capa nem a linha cheia)
  addEventListener('pageshow', (e) => { if (!e.persisted || !CELP) return;
    document.querySelectorAll('.pc-capa,.pc-capa-t,.pc-capa-fim,.pc-veu').forEach((n) => n.remove()); try { const pt = window.parent.document.getElementById('rs-ponte'); if (pt) pt.remove(); } catch {}
    saindo = false; extra = 0; tocando = false; pCel = 0; mexeu = false; prox.style.setProperty('--pp', '0'); scrollTo({ top: restY, behavior: 'instant' }); });
  window.RS_TRILHO = { info: () => ({ alvo: Math.round(alvo), max, extra: +extra.toFixed(2) }), ouvir: (f) => ouvintes.push(f),
    // botão Início / tecla Home (11/12): volta na hora, sem passar rolando por tudo; um piscar rápido esconde o salto
    inicio: () => {
      extra = 0;
      if (!desk.matches) { scrollTo({ top: 0, behavior: 'instant' }); return; }
      if (alvo === 0 && x < 1) return;
      tr.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished.then(() => {
        alvo = 0; x = 0; ant = 0; fx.style.transform = 'translate3d(0,0,0)';
        requestAnimationFrame(() => tr.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }));
      });
    } };
  // botão "Início" ao lado do Voltar (11/12: em todas as páginas de projeto; antes só na Media Portal) e tecla Home: rebobina até o começo
  const inicio = () => window.RS_TRILHO.inicio();
  addEventListener('keydown', (e) => { if (e.key === 'Home') { e.preventDefault(); inicio(); } });
  const poeInicio = (n = 0) => {
    const v = document.querySelector('.hdr .voltar-topo');
    if (!v) { if (n < 40) setTimeout(() => poeInicio(n + 1), 120); return; }
    if (document.querySelector('.hdr .inicio-topo')) return;
    const b = v.cloneNode(true); b.classList.add('inicio-topo'); b.setAttribute('aria-label', 'Voltar ao início'); b.href = '#inicio';
    const t = b.querySelector('[data-roll]') || b.querySelector('span:last-child');
    if (t) t.innerHTML = t.innerHTML.split('Voltar').join('Início');
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); inicio(); });
    v.after(b); document.body.classList.add('com-inicio');
  };
  poeInicio();

  // (16/12) encaixe na altura da tela (notebook): o bloco de texto que não cabe na altura encolhe por inteiro, na proporção
  // (zoom nas peças de texto; vídeo, canvas e iframe ficam no tamanho). Refaz ao mudar o tamanho da janela.
  const PULA = '.disp-cel,.disp-nav,.prox,.kit3d,.camadas,.marca-mural,.cp-inova,.mx-motion,.mx-cota,.jd-linha,.jd-fim,.jc-parada,.jc-antes,.jc-plaqueta,.cl-espelho,.cl-receita,.cl-dlss,.cl-dois,.ps-ficha,.ps-cartela,.ps-cena,.ps-dlss,.ps-fim,.ox-q,.ox-dlss,.ar-story,.ar-estudo,.ar-cenas,.ar-versoes,.ar-fim,.cm-passes,.cm-alfa,.cm-fim';
  const midia = (c) => c.matches('iframe,canvas,video') || !!c.querySelector('iframe,canvas,video');
  const encaixe = () => {
    fx.querySelectorAll(':scope > .it').forEach((b) => {
      if (b.matches(PULA)) return;
      const kids = [...b.children].filter((c) => { const st = getComputedStyle(c); return st.position !== 'absolute' && st.position !== 'fixed' && st.display !== 'none'; });
      const zz = kids.filter((c) => !c.matches('.voltar') && !midia(c));
      zz.forEach((c) => { c.style.zoom = ''; }); if (b._larg) { b.style.width = ''; b._larg = 0; }
      if (!desk.matches || !zz.length) return;
      const cs = getComputedStyle(b); if (cs.display === 'flex' && cs.flexDirection.startsWith('row')) return;
      const gap = parseFloat(cs.rowGap) || 0, pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const alt = (c) => c.offsetHeight;   // sem margens: a margem automática (que empurra o "role para o lado") não é altura que o conteúdo pede
      const F = pad + gap * Math.max(0, kids.length - 1) + kids.filter((c) => !zz.includes(c)).reduce((t, c) => t + alt(c), 0);
      let f = 1;
      // altura que o conteúdo pede: a soma das peças (que vêm sem o zoom: × f) ou o que transborda da caixa
      const pede = () => Math.max(F + f * zz.reduce((t, c) => t + Math.max(alt(c), c.scrollHeight), 0), b.scrollHeight);
      const disp = b.clientHeight, w0 = b.offsetWidth; let w = w0;
      const zoom = (nf) => { f = nf; zz.forEach((c) => { c.style.zoom = f.toFixed(3); }); };
      // 1º encolhe até 78% (texto ainda legível); depois alarga o bloco (texto mais largo quebra menos); por fim, até 60%
      for (let i = 0; i < 12; i++) {
        const P = pede(); if (P <= disp + 1) break;
        const k = Math.min(1, (disp - F) / Math.max(1, P - F));
        if (f > 0.78) zoom(Math.max(0.78, f * k));
        else if (w < w0 * 1.4) { w = Math.min(w0 * 1.4, w * 1.12); b.style.width = w.toFixed(0) + 'px'; b._larg = 1; }
        else { zoom(Math.max(0.6, f * k)); if (f <= 0.6) break; }
      }
    });
  };
  let tEnc = 0; const agEnc = () => { clearTimeout(tEnc); tEnc = setTimeout(encaixe, 120); };
  encaixe(); addEventListener('resize', agEnc); addEventListener('load', agEnc);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(agEnc);
})();
