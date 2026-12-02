/* Ricardo Studio · base do site (header, menu, carregamento, cortina, rolagem) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} }, del(k) { try { sessionStorage.removeItem(k); } catch {} } };
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pagina = document.body.dataset.page || '';

  // ---------- texto que rola nos botões
  const roll = (t) => `<span class="roll"><span data-t="${t}">${t}</span></span>`;

  // ---------- header, menu, carregamento e cortina (iguais em todas as páginas)
  const links = [['index.html', 'Início', 'inicio'], ['trabalhos.html', 'Trabalhos', 'trabalhos'], ['https://ricardo-ab8.github.io/producao-de-video-com-ia/', 'Curso', 'curso'], ['index.html#processo', 'Sobre', 'sobre'], ['index.html#contato', 'Contato', 'contato']];
  const coluna = '<span><i>' + Array.from({ length: 10 }, (_, d) => `<b>${d}</b>`).join('') + '</i></span>';
  document.body.insertAdjacentHTML('afterbegin', `
    <div class="loader" id="loader" hidden><div class="bar"><i></i></div><div class="num" aria-hidden="true">${coluna.repeat(3)}</div></div>
    <div class="curtain" id="curtain" aria-hidden="true"></div>
    <header class="hdr">
      <a class="logo" href="index.html">Ricardo Studio</a>
      <p class="intro">Vídeo, motion, design e IA com direção. Do briefing à entrega, para marcas que querem aparecer.</p>
      <div class="acts">
        <button class="som" id="som" aria-label="Ligar som" aria-pressed="false"><i><b></b><b></b><b></b></i></button>
        <a class="pill or" href="index.html#contato"><span class="dot"></span>${roll('Contratar')}</a>
        <button class="pill" id="btnMenu" aria-expanded="false" aria-controls="menu"><span class="dot" style="background:currentColor"></span><span id="lblMenu">${roll('Menu')}</span></button>
      </div>
    </header>
    <div class="menu" id="menu">
      <div class="c"><nav>${links.map(([h, t, k]) => `<a href="${h}"${k === pagina ? ' aria-current="page"' : ''}>${roll(t)}</a>`).join('')}</nav></div>
      <div class="c news"><p>Receba novidades<br>e bastidores</p><form id="news"><input type="email" required placeholder="seu e-mail" aria-label="Seu e-mail"><button aria-label="Enviar">→</button></form></div>
      <a class="c curso" href="https://ricardo-ab8.github.io/producao-de-video-com-ia/"><span>Curso · vídeo com IA</span><span>↗</span></a>
    </div>`);

  // ---------- menu
  const menu = $('#menu'), btn = $('#btnMenu');
  const setMenu = (abrir) => {
    menu.classList.toggle('open', abrir); btn.setAttribute('aria-expanded', abrir);
    $('#lblMenu').innerHTML = roll(abrir ? 'Fechar' : 'Menu'); btn.classList.toggle('light', abrir);
  };
  btn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  // composedPath: o rótulo do botão é trocado no clique, então e.target pode já ter saído da página
  document.addEventListener('click', (e) => { const cam = e.composedPath(); if (menu.classList.contains('open') && !cam.includes(menu) && !cam.includes(btn)) setMenu(false); });
  $('#news').addEventListener('submit', (e) => { e.preventDefault(); e.target.innerHTML = '<p style="margin:0;padding:.8em 1em;font-size:.85rem">Anotado. Em breve você recebe novidades.</p>'; });

  // ---------- som (trilha e efeitos entram na etapa 8)
  $('#som').addEventListener('click', (e) => { const on = e.currentTarget.classList.toggle('on'); e.currentTarget.setAttribute('aria-pressed', on); });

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
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('[data-rv]').forEach((el, i) => { el.style.transitionDelay = (el.dataset.rv || 0) + 'ms'; io.observe(el); });
  };

  // ---------- carregamento (1ª visita) ou cortina (troca de página)
  const loader = $('#loader'), curtain = $('#curtain');
  const contador = (n) => { const s = String(Math.min(100, Math.round(n))).padStart(3, '0'); $$('.num span i', loader).forEach((c, k) => { c.style.transform = `translateY(-${Number(s[k]) * 10}%)`; }); $('.bar i', loader).style.width = Math.min(100, n) + '%'; };
  const entrar = () => { revelar(); document.dispatchEvent(new CustomEvent('rs:entrou')); };

  if (reduz) { entrar(); }
  else if (store.get('rs-troca')) {
    store.del('rs-troca'); curtain.className = 'curtain full';
    requestAnimationFrame(() => requestAnimationFrame(() => { curtain.className = 'curtain reveal'; setTimeout(entrar, 250); }));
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

  // ---------- troca de página com cortina diagonal
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a || reduz || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.hash && u.pathname === location.pathname) return;
    e.preventDefault(); setMenu(false); store.set('rs-troca', '1');
    curtain.className = 'curtain cover'; setTimeout(() => { location.href = u.href; }, 760);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { curtain.className = 'curtain'; store.del('rs-troca'); } });
})();
