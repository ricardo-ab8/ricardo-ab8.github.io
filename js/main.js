/* Ricardo Studio · base do site (header, menu, carregamento, cortina, rolagem) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  // pilha de origens: cada página aberta por um card guarda de onde veio (url, rolagem e card)
  const pilha = { ler() { try { return JSON.parse(sessionStorage.getItem('rs-origens') || '[]'); } catch { return []; } }, gravar(p) { try { sessionStorage.setItem('rs-origens', JSON.stringify(p)); } catch {} },
    // a origem da página atual (quem abriu esta página); tira ela e o que veio depois dela
    tirarPara(dest) { const p = pilha.ler(); for (let i = p.length - 1; i >= 0; i--) if (p[i].dest === dest) { pilha.gravar(p.slice(0, i)); return p[i]; } return null; },
    // voltou pelo histórico até uma página de origem: tira a entrada que saiu dela
    tirarDe(url) { const p = pilha.ler(); for (let i = p.length - 1; i >= 0; i--) if (p[i].url === url) { pilha.gravar(p.slice(0, i)); return p[i]; } return null; } };
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} }, del(k) { try { sessionStorage.removeItem(k); } catch {} } };
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pagina = document.body.dataset.page || '';

  // ---------- texto que rola nos botões
  const roll = (t) => `<span class="roll"><span data-t="${t}">${t}</span></span>`;

  // ---------- header, menu, carregamento e cortina (iguais em todas as páginas)
  // raiz do site a partir do próprio main.js (nas páginas de projeto é '../'): sem isso, 'index.html' vira projeto/index.html (erro)
  const raiz = ((document.querySelector('script[src*="js/main.js"]') || { getAttribute: () => 'js/main.js' }).getAttribute('src') || 'js/main.js').split('?')[0].replace('js/main.js', '');
  const links = [[raiz + 'inicio.html', 'Início', 'inicio'], [raiz + 'trabalhos.html', 'Trabalhos', 'trabalhos'], ['https://ricardo-ab8.github.io/producao-de-video-com-ia/', 'Curso', 'curso'], [raiz + 'inicio.html#processo', 'Sobre', 'sobre'], [raiz + 'inicio.html#contato', 'Contato', 'contato']];
  const coluna = '<span><i>' + Array.from({ length: 10 }, (_, d) => `<b>${d}</b>`).join('') + '</i></span>';
  document.body.insertAdjacentHTML('afterbegin', `
    <div class="loader" id="loader" hidden><div class="bar"><i></i></div><div class="num" aria-hidden="true">${coluna.repeat(3)}</div></div>
    <div class="curtain" id="curtain" aria-hidden="true"></div>
    <header class="hdr">
      <a class="logo" href="${raiz}inicio.html">Ricardo Studio</a>
      <p class="intro"><span class="ln" style="--l:0"><span>Vídeo, motion, design e IA</span></span><span class="ln" style="--l:1"><span>com direção. Do briefing à entrega,</span></span><span class="ln" style="--l:2"><span>para marcas que querem aparecer.</span></span></p>
      <div class="acts">
        <button class="som" id="som" aria-label="Ligar som" aria-pressed="false"><i><b></b><b></b><b></b></i></button>
        <a class="pill or" href="${raiz}inicio.html#contato"><span class="dot"></span>${roll('Contratar')}</a>
        <button class="pill" id="btnMenu" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu"><span class="troca" aria-hidden="true"><span><i class="dot" style="background:currentColor"></i>Menu</span><span><i class="fa">&#xf00d;</i>Fechar</span></span></button>
      </div>
    </header>
    <div class="menu" id="menu">
      <div class="c"><nav>${links.map(([h, t, k]) => `<a href="${h}"${k === pagina ? ' aria-current="page"' : ''}>${roll(t)}</a>`).join('')}</nav></div>
      <div class="c news"><p>Receba novidades<br>e bastidores</p><form id="news"><input type="email" required placeholder="seu e-mail" aria-label="Seu e-mail"><button aria-label="Enviar"><i class="fa" aria-hidden="true">&#xf061;</i></button></form></div>
      <a class="c curso" href="https://ricardo-ab8.github.io/producao-de-video-com-ia/"><span>Curso · vídeo com IA</span><i class="fa" aria-hidden="true">&#xf08e;</i></a>
    </div>`);

  // ---------- dentro da casca (index.html): links para fora do site abrem por cima dela, não dentro do iframe
  const naCasca = (() => { try { return window.parent !== window && !!window.parent.RS_SHELL; } catch { return false; } })();
  const raizAbs = new URL(raiz || './', location.href).href;
  if (naCasca) document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || a.href.startsWith(raizAbs)) return;
    e.preventDefault(); e.stopImmediatePropagation(); window.parent.location.href = a.href;   // sai da casca e abre o destino no lugar dela
  }, true);

  // ---------- menu
  const menu = $('#menu'), btn = $('#btnMenu');
  // o painel do menu tem a largura exata do grupo de botões (do som até o Fechar), alinhado embaixo dele
  const alinharMenu = () => { const a = $('.hdr .acts').getBoundingClientRect(); menu.style.width = Math.max(260, a.width) + 'px'; menu.style.right = (innerWidth - a.right) + 'px'; menu.style.top = (a.bottom + 10) + 'px'; };
  addEventListener('resize', alinharMenu);
  const setMenu = (abrir) => {
    if (abrir) alinharMenu();
    menu.classList.toggle('open', abrir); btn.setAttribute('aria-expanded', abrir);
    btn.classList.toggle('aberto', abrir); btn.classList.toggle('light', abrir); btn.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    if (abrir) { const seguir = () => { if (!menu.classList.contains('open')) return; alinharMenu(); requestAnimationFrame(seguir); }; requestAnimationFrame(seguir); }
  };
  btn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  // composedPath: o rótulo do botão é trocado no clique, então e.target pode já ter saído da página
  document.addEventListener('click', (e) => { const cam = e.composedPath(); if (menu.classList.contains('open') && !cam.includes(menu) && !cam.includes(btn)) setMenu(false); });
  $('#news').addEventListener('submit', (e) => { e.preventDefault(); e.target.innerHTML = '<p style="margin:0;padding:.8em 1em;font-size:.85rem">Anotado. Em breve você recebe novidades.</p>'; });

  // ---------- header some ao rolar para baixo e volta ao rolar para cima (não fica por cima do conteúdo)
  const hdr = $('.hdr'); let ultimoY = scrollY, acum = 0;
  const direcao = (d) => {
    if (menu.classList.contains('open')) return;
    acum = Math.sign(d) === Math.sign(acum) ? acum + d : d;
    if (document.body.classList.contains('com-voltar')) return;   // páginas de projeto/marca: o cabeçalho fica sempre
    if (acum > 40) hdr.classList.add('some'); else if (acum < -30) hdr.classList.remove('some');
  };
  addEventListener('scroll', () => { const y = scrollY; direcao(y - ultimoY); ultimoY = y; hdr.classList.toggle('topo', y < 40); }, { passive: true });
  addEventListener('wheel', (e) => { if (document.body.classList.contains('pg-proj')) direcao(e.deltaY + e.deltaX); }, { passive: true });
  hdr.classList.add('topo');
  // páginas de projeto/marca: botão "Voltar" no centro do cabeçalho (faz o mesmo que o Voltar da página, com a volta animada)
  { const vp = document.querySelector('main a.voltar');
    if (vp) {
      document.body.classList.add('com-voltar');
      const b = vp.cloneNode(true); b.classList.remove('voltar'); b.classList.add('voltar-topo');
      b.removeAttribute('style'); b.setAttribute('aria-label', 'Voltar');
      b.addEventListener('click', (e) => { e.preventDefault(); vp.click(); });
      hdr.append(b);
    } }
  window.RS_HDR = direcao;

  // ---------- som: controlado por js/som.js

  // ---------- botões de página que também rolam
  $$('[data-roll]').forEach((el) => { el.innerHTML = el.innerHTML.replace(el.textContent.trim(), roll(el.textContent.trim())); });

  // ---------- rolagem suave + GSAP
  let lenis = null;
  if (!reduz && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    if (window.gsap) { gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); lenis.on('scroll', () => window.ScrollTrigger && ScrollTrigger.update()); }
    else { const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  window.RS = { lenis };
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]'); if (!a) return;
    const u = new URL(a.href, location.href); if (u.pathname !== location.pathname || !u.hash) return;
    const alvo = document.querySelector(u.hash); if (!alvo) return;
    e.preventDefault(); setMenu(false); lenis ? lenis.scrollTo(alvo, { offset: -20, duration: 1.4 }) : alvo.scrollIntoView({ behavior: 'smooth' });
  });

  // ---------- linhas laranja desenhadas pela rolagem
  if (window.gsap && window.ScrollTrigger && !reduz) {
    $$('.linha path').forEach((p) => {
      const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      gsap.to(p, { strokeDashoffset: 0, ease: 'power1.inOut', scrollTrigger: { trigger: p.closest('section'), start: 'top 60%', end: 'bottom 40%', scrub: 0.6 } });
    });
  }

  // ---------- revelação ao rolar
  const revelar = () => {
    document.documentElement.classList.add('rv-on');
    // vai e volta: sai da tela → reseta; volta à tela → anima de novo (rolando para baixo ou para cima)
    const io = new IntersectionObserver((es) => es.forEach((en) => en.target.classList.toggle('in', en.isIntersecting)), { rootMargin: '0px 0px -8% 0px' });
    const letras = new IntersectionObserver((es) => es.forEach((en) => en.target.classList.toggle('entra', en.isIntersecting)), { rootMargin: '0px 0px -12% 0px' });
    $$('.h-xl').filter((h) => !h.closest('.manifesto')).forEach((h) => {
      h.removeAttribute('data-rv'); h.classList.add('h-letras');
      h.setAttribute('aria-label', h.innerHTML.replace(/<br[^>]*>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
      let n = 0;
      h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map((l) => `<span class="ln" aria-hidden="true"><span>${[...l.trim()].map((ch) => (ch === ' ' ? ' ' : `<span class="lt" style="--n:${n++}">${ch}</span>`)).join('')}</span></span>`).join('');
      letras.observe(h);
    });
    $$('[data-rv]').forEach((el, i) => { el.style.transitionDelay = (el.dataset.rv || 0) + 'ms'; io.observe(el); });
  };

  // ---------- carregamento (1ª visita) ou cortina (troca de página)
  const loader = $('#loader'), curtain = $('#curtain');
  const contador = (n) => { const s = String(Math.min(100, Math.round(n))).padStart(3, '0'); $$('.num span i', loader).forEach((c, k) => { c.style.transform = `translateY(-${Number(s[k]) * 10}%)`; }); $('.bar i', loader).style.width = Math.min(100, n) + '%'; };
  // logo letra por letra (para a animação de entrada)
  { const lg = $('.logo'); const t = lg.textContent; lg.setAttribute('aria-label', t); lg.innerHTML = [...t].map((c, i) => (c === ' ' ? ' ' : `<span class="lt" aria-hidden="true" style="--i:${i}">${c}</span>`)).join(''); }
  const entrar = () => { revelar(); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => document.body.classList.add('entrou'), 120))); document.dispatchEvent(new CustomEvent('rs:entrou')); };

  // a animação de chegada só começa quando a página nova já consegue desenhar (senão os quadros travados do
  // carregamento "comem" a animação); até lá a imagem/escuro cobre a tela. Limite de 1,4 s.
  const quandoPronto = (fn) => { let feito = false; const vai = () => { if (feito) return; feito = true; requestAnimationFrame(() => requestAnimationFrame(fn)); }; if (document.readyState === 'complete') vai(); else { addEventListener('load', vai, { once: true }); setTimeout(vai, 1400); } };
  const zoom = store.get('rs-zoom'), rotZ = parseFloat(store.get('rs-zoom-rot') || '3') || 3;
  let retorno = null; try { retorno = JSON.parse(store.get('rs-retorno') || 'null'); } catch {}
  // voltar do navegador/teclado/mouse (histórico) também faz a volta animada até o card de origem
  if (!retorno) { try {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'back_forward') retorno = pilha.tirarDe(location.href.split('#')[0]);
  } catch {} }
  const limpaZoom = () => { store.del('rs-zoom'); store.del('rs-zoom-rot'); store.del('rs-retorno'); };
  if (reduz) { limpaZoom(); document.documentElement.classList.toggle('cz', false); entrar(); }
  else if (retorno) {
    // VOLTA: a página de origem abre na mesma rolagem com a imagem cobrindo a tela (torta, com blur)
    // e ela encolhe e se endireita até encaixar de novo no card de onde saiu
    limpaZoom(); store.set('rs-visto', '1');
    if (lenis) lenis.scrollTo(retorno.y, { immediate: true, force: true }); else scrollTo(0, retorno.y);
    // zoom de câmera ao contrário: a página inteira começa colada no card (torta, com blur) e afasta até o normal
    const veu = document.createElement('div'); veu.className = 'veu-volta'; document.body.appendChild(veu);
    const palco = document.querySelector('main') || document.body;
    document.documentElement.classList.remove('cz', 'cz-escuro');
    entrar();
    quandoPronto(() => {
      const card = [...document.querySelectorAll('a.cardp')].find((c) => c.getAttribute('href') === retorno.card);
      const alvo = card && card.querySelector('.img');
      const fim = () => { veu.remove(); palco.style.transform = ''; palco.style.filter = ''; palco.style.transformOrigin = ''; palco.style.willChange = ''; };
      if (!alvo) { veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).onfinish = fim; return; }
      window.RS_CARDS && window.RS_CARDS.abrir(card);
      const r = alvo.getBoundingClientRect(), mr = palco.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const S = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.15, dx = innerWidth / 2 - cx, dy = innerHeight / 2 - cy;
      const rot = retorno.rot || 0, T = 1100;
      palco.style.transformOrigin = `${(cx - mr.left).toFixed(1)}px ${(cy - mr.top).toFixed(1)}px`; palco.style.willChange = 'transform, filter';
      const anim = palco.animate([
        { transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${rot}deg) scale(${S.toFixed(3)})`, filter: 'blur(6px)' },
        { transform: `translate(${(dx * 0.35).toFixed(1)}px,${(dy * 0.35).toFixed(1)}px) rotate(${rot * 0.3}deg) scale(${(1 + (S - 1) * 0.18).toFixed(3)})`, filter: 'blur(0.5px)', offset: 0.55 },
        { transform: 'translate(0px,0px) rotate(0deg) scale(1)', filter: 'blur(0px)' }], { duration: T, easing: 'cubic-bezier(.75,0,.3,1)', fill: 'forwards' }); anim.onfinish = () => { anim.cancel(); fim(); };
      veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
      document.querySelectorAll('.hdr, .gl-fita').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: T, fill: 'none' }));
    });
  }
  else if (zoom) {
    // IDA: a página do projeto abre no preto (rápido) e o preto some revelando a página
    limpaZoom(); store.set('rs-visto', '1');
    const veu = document.createElement('div'); veu.className = 'veu-volta'; document.body.appendChild(veu);
    document.documentElement.classList.remove('cz', 'cz-escuro');
    entrar();
    quandoPronto(() => { veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }).onfinish = () => veu.remove(); });
  }
  else if (store.get('rs-troca')) {
    // CHEGADA pelo menu/links: a tela nova surge do preto com zoom (afasta de perto até o normal)
    store.del('rs-troca'); store.set('rs-visto', '1');
    const veu = document.createElement('div'); veu.className = 'veu-volta'; document.body.appendChild(veu);
    const palco = document.querySelector('main') || document.body;
    document.documentElement.classList.remove('cz', 'cz-escuro');
    entrar();
    quandoPronto(() => {
      palco.style.transformOrigin = `50% ${(scrollY + innerHeight / 2).toFixed(0)}px`;
      const a = palco.animate([{ transform: 'scale(1.12)', filter: 'blur(8px)' }, { transform: 'scale(1)', filter: 'blur(0px)' }], { duration: 1000, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      a.onfinish = () => { a.cancel(); palco.style.transformOrigin = ''; };
      veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }).onfinish = () => veu.remove();
    });
  } else if (!store.get('rs-visto')) {
    loader.hidden = false; lenis && lenis.stop();
    // só as imagens da primeira tela (as "lazy" só carregam quando chegam à tela)
    const imgs = $$('img').filter((im) => im.loading !== 'lazy'); let ok = 0, alvo = 0, mostrado = 0; const t0 = performance.now();
    const conta = () => { ok++; };
    imgs.forEach((im) => (im.complete ? conta() : (im.addEventListener('load', conta), im.addEventListener('error', conta))));
    const tick = () => {
      const tempo = Math.min(1, (performance.now() - t0) / 1800);
      const carregou = imgs.length ? ok / imgs.length : 1;
      alvo = (performance.now() - t0 > 5000 ? tempo : Math.min(tempo, carregou)) * 100; // limite de 5 s
      mostrado += (alvo - mostrado) * 0.12; contador(mostrado);
      if (mostrado > 99.4) { contador(100); store.set('rs-visto', '1'); setTimeout(() => { loader.classList.add('out'); lenis && lenis.start(); entrar(); setTimeout(() => (loader.hidden = true), 1100); }, 250); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else { entrar(); }

  // ---------- VOLTA: "Voltar" de um projeto aberto por um card → a imagem reaparece cobrindo a tela e volta à origem
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.voltar'); if (!a || reduz || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const o = pilha.tirarPara(location.href.split('#')[0]);
    if (!o || !o.url) return;   // sem origem conhecida: segue o link do botão (vai para Trabalhos)
    e.preventDefault(); e.stopImmediatePropagation();
    const veu = document.createElement('div'); veu.className = 'veu-volta'; document.body.appendChild(veu);
    veu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
    store.set('rs-retorno', JSON.stringify(o));
    setTimeout(() => { location.href = o.url; }, 310);
  }, true);
  // teclado: Backspace ou Esc numa página de projeto = botão Voltar
  document.addEventListener('keydown', (e) => {
    if ((e.key !== 'Backspace' && e.key !== 'Escape') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
    if (document.querySelector('.modal-reel.on, .modal-reel[open]')) return;
    const v = document.querySelector('a.voltar'); if (v) { e.preventDefault(); v.click(); }
  });

  // ---------- troca de página com cortina diagonal
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a || reduz || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !u.href.startsWith(raizAbs) || u.hash && u.pathname === location.pathname) return;
    e.preventDefault(); setMenu(false); store.set('rs-troca', '1');
    // SAÍDA: a tela escurece até o preto, afastando um pouco, e só então abre a próxima
    const veu = document.createElement('div'); veu.className = 'veu-volta'; document.body.appendChild(veu);
    const palco = document.querySelector('main') || document.body;
    palco.style.transformOrigin = `50% ${(scrollY + innerHeight / 2).toFixed(0)}px`;
    palco.animate([{ transform: 'scale(1)', filter: 'blur(0px)' }, { transform: 'scale(.94)', filter: 'blur(5px)' }], { duration: 420, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' });
    veu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
    setTimeout(() => { location.href = u.href; }, 420);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { curtain.className = 'curtain'; store.del('rs-troca'); document.querySelectorAll('.veu-volta').forEach((v) => v.remove()); const m = document.querySelector('main'); if (m) { m.getAnimations().forEach((a) => a.cancel()); m.style.transformOrigin = ''; } } });
})();
