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
  // (15/12) a casca (index.html) tem a logo RAB8 apagada no fundo, para a troca pelo menu (a tela de carregamento mostra a mesma logo).
  // No zoom dos cards (ida e volta) e no voltar ela não deve aparecer: no notebook lento ficava segundos no preto entre as páginas.
  { let pg = null; try { pg = window.parent !== window && window.parent.document.getElementById('pg'); } catch {}
    if (pg) { pg.style.removeProperty('background');
      addEventListener('pagehide', () => { if (!store.get('rs-troca')) pg.style.background = '#05070c'; }); } }
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // (17/12) celular (até 760 px): menu em tela cheia, sem som e 3D pelo giroscópio. O desktop não muda.
  const CEL = matchMedia('(max-width: 760px)').matches; if (CEL) document.documentElement.classList.add('rs-cel');
  // giroscópio: window.RS_GIRO = { x, y } de -1 a 1 (inclinação para os lados / para frente e para trás).
  // A posição em que o celular está sendo segurado vira o "zero" e vai se ajustando devagar (~3 s).
  // No iPhone o acesso ao sensor só pode ser pedido num toque: pede no primeiro toque na página.
  if (CEL && !reduz && 'DeviceOrientationEvent' in window) {
    const G = window.RS_GIRO = { x: 0, y: 0, ativo: false }; let bg = null, bb = null, tAnt = 0;
    const lim = (v) => Math.max(-1, Math.min(1, v));
    const ori = (e) => { if (e.gamma == null || e.beta == null) return;
      const t = performance.now(), dt = Math.min(0.2, (t - (tAnt || t)) / 1000); tAnt = t;
      let ga = e.gamma, be = e.beta; if (Math.abs(screen.orientation ? screen.orientation.angle : (window.orientation || 0)) === 90) [ga, be] = [be, -ga];
      if (bg === null) { bg = ga; bb = be; } const k = 1 - Math.exp(-dt / 3); bg += (ga - bg) * k; bb += (be - bb) * k;
      G.x = lim((ga - bg) / 18); G.y = lim((be - bb) / 18); G.ativo = true;
      // inclinação absoluta → direção da gravidade na tela (em pé = para baixo; deitado na mesa = quase nada)
      const rb = be * Math.PI / 180, rg = ga * Math.PI / 180; G.gx = Math.sin(rg) * Math.cos(rb); G.gy = -Math.sin(rb); };
    // chacoalhar: aceleração do aparelho (sem a gravidade) → trancos que a capa usa para espalhar as peças
    G.ax = 0; G.ay = 0;
    addEventListener('devicemotion', (e) => { const a = e.acceleration; if (!a || a.x == null) return; G.ax += a.x; G.ay += a.y; }, { passive: true });
    addEventListener('deviceorientation', ori, { passive: true });   // Android: já chega; iPhone: só depois da permissão abaixo
    if (typeof DeviceOrientationEvent.requestPermission === 'function')
      addEventListener('touchend', () => { DeviceOrientationEvent.requestPermission().catch(() => {}); if (window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().catch(() => {}); }, { once: true, passive: true });
  }
  const pagina = document.body.dataset.page || '';
  // ---------- luzes (tema claro só na tela inicial; o padrão é o azul escuro)
  // (16/12) o tema claro foi abandonado: sem botão, sempre o azul escuro
  document.documentElement.classList.remove('claro'); try { localStorage.removeItem('rs-luz'); } catch {}

  // ---------- texto que rola nos botões
  const roll = (t) => `<span class="roll"><span data-t="${t}">${t}</span></span>`;

  // ---------- header, menu, carregamento e cortina (iguais em todas as páginas)
  // raiz do site a partir do próprio main.js (nas páginas de projeto é '../'): sem isso, 'index.html' vira projeto/index.html (erro)
  const raiz = ((document.querySelector('script[src*="js/main.js"]') || { getAttribute: () => 'js/main.js' }).getAttribute('src') || 'js/main.js').split('?')[0].replace('js/main.js', '');
  const links = [[raiz + 'inicio.html', 'Início', 'inicio'], [raiz + 'trabalhos.html', 'Trabalhos', 'trabalhos'], ['https://ricardo-ab8.github.io/producao-de-video-com-ia/', 'Curso', 'curso'], [raiz + 'loja.html', 'Loja', 'loja'], [raiz + 'inicio.html#sobre', 'Sobre', 'sobre'], [raiz + 'inicio.html#contato', 'Contato', 'contato']];
  const coluna = '<span><i>' + Array.from({ length: 10 }, (_, d) => `<b>${d}</b>`).join('') + '</i></span>';
  document.body.insertAdjacentHTML('afterbegin', `
    <div class="loader" id="loader" hidden><div class="ld-centro"><i class="ld-logo" aria-hidden="true"><b class="base"></b><b class="enche"></b></i><div class="num" aria-hidden="true">${coluna.repeat(3)}</div></div><div class="bar"><i></i></div></div>
    <div class="curtain" id="curtain" aria-hidden="true"></div>
    <header class="hdr">
      <a class="logo" href="${raiz}inicio.html"><i class="marca" aria-hidden="true"></i>Ricardo Studio</a>
      <p class="intro"><span class="ln" style="--l:0"><span>Vídeo, motion, design e IA</span></span><span class="ln" style="--l:1"><span>com direção. Do briefing à entrega,</span></span><span class="ln" style="--l:2"><span>para marcas que querem aparecer.</span></span></p>
      <div class="acts">
        <button class="som" id="som" aria-label="Ligar som" aria-pressed="false"><i><b></b><b></b><b></b></i></button>
        <a class="pill or" href="${raiz}inicio.html#contato"><span class="dot"></span>${roll('Contratar')}</a>
        <button class="pill" id="btnMenu" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu"><span class="troca" aria-hidden="true"><span><i class="dot" style="background:currentColor"></i>Menu</span><span><i class="fa">&#xf00d;</i>Fechar</span></span></button>
      </div>
    </header>
    <div class="menu" id="menu">
      <div class="c"><nav>${links.map(([h, t, k]) => `<a href="${h}"${k === pagina ? ' aria-current="page"' : ''}>${roll(t)}</a>`).join('')}</nav></div>
      <div class="c news"><p>Receba novidades<br>e bastidores</p><form id="news"><input name="site" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px"><input type="email" required placeholder="seu e-mail" aria-label="Seu e-mail"><button aria-label="Enviar"><i class="fa" aria-hidden="true">&#xf061;</i></button></form></div>
      <a class="c curso" href="https://ricardo-ab8.github.io/producao-de-video-com-ia/"><span>Curso · vídeo com IA</span><i class="fa" aria-hidden="true">&#xf08e;</i></a>
    </div>`);

  // ---------- rastro do mouse como "lente líquida" (o mesmo efeito da capa 3D), no site todo (03/12).
  // A capa distorce a própria cena 3D; no resto da página o equivalente leve são gotas de vidro que seguem o
  // mouse: desfocam e realçam o que está embaixo, com a borda vermelha/azul da aberração cromática. Sem WebGL.
  if (matchMedia('(pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const NG = 14, gotas = [], cam = document.createElement('div'); cam.className = 'lente-rastro'; cam.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < NG; i++) { const g = document.createElement('i'); cam.append(g); gotas.push({ el: g, x: -999, y: -999, v: 0 }); }
    document.body.append(cam);
    let mx = -999, my = -999, ux = -999, uy = -999, cab = 0, ativo = false, naCapa = false;
    addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY; naCapa = !!(e.target.closest && e.target.closest('#capa3d'));
      if (Math.hypot(mx - ux, my - uy) > 14) { const g = gotas[cab]; g.x = mx; g.y = my; g.v = naCapa ? 0 : 1; cab = (cab + 1) % NG; ux = mx; uy = my; }
      if (!ativo) { ativo = true; requestAnimationFrame(passo); }
    }, { passive: true });
    let t0 = performance.now();
    function passo(t) {
      const dt = Math.min(0.05, (t - t0) / 1000); t0 = t; let vivo = false;
      for (const g of gotas) {
        if (g.v > 0) { g.v = Math.max(0, g.v - dt * 1.4); vivo = true; }
        const s = g.v; g.el.style.transform = `translate3d(${g.x}px,${g.y}px,0) translate(-50%,-50%) scale(${(0.35 + s * 0.65).toFixed(3)})`; g.el.style.opacity = (s * s).toFixed(3);
      }
      if (vivo) requestAnimationFrame(passo); else ativo = false;
    }
  }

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
  // (15/12) largura do menu = do botão do som até o botão Menu/Fechar (o "Acender as luzes" fica de fora)
  let alinhado = '';
  const alinharMenu = () => { if (CEL) { menu.removeAttribute('style'); return; }   // (17/12) celular: menu em tela cheia (só CSS)
    const a = $('.hdr .acts').getBoundingClientRect(), sm = $('#som'), l = sm && sm.getClientRects().length && innerWidth >= 760 ? sm.getBoundingClientRect().left : a.left;
    const larg = Math.min(innerWidth - 24, Math.max(300, a.right - l)); menu.style.right = (innerWidth - a.right) + 'px'; menu.style.top = (a.bottom + 10) + 'px';
    // se faltar altura, encolhe por inteiro (escala k a partir do canto de cima à direita) e alarga na mesma proporção antes,
    // para que, encolhido, continue exatamente do botão do som ao Fechar
    const chave = larg + '|' + innerHeight + '|' + Math.round(a.bottom); if (chave === alinhado) return; alinhado = chave;
    menu.style.width = larg + 'px'; menu.style.setProperty('--mz', 1);
    const ult = menu.lastElementChild, alto = ult ? ult.offsetTop + ult.offsetHeight : 0, livre = innerHeight - (a.bottom + 10) - 14;
    const k = alto ? Math.min(1, livre / alto) : 1; menu.style.width = (larg / k) + 'px'; menu.style.setProperty('--mz', k.toFixed(3)); };
  addEventListener('resize', () => { alinhado = ''; alinharMenu(); });
  const setMenu = (abrir) => {
    if (abrir) alinharMenu();
    menu.classList.toggle('open', abrir); btn.setAttribute('aria-expanded', abrir);
    if (CEL) { document.documentElement.classList.toggle('menu-cel', abrir); const ln = window.RS && window.RS.lenis; if (ln) abrir ? ln.stop() : ln.start(); }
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
    // projeto/marca também escondem (pedido 03/12): o cabeçalho, com o Voltar, volta ao rolar para cima
    const tem = hdr.classList.contains('some'); if (acum > 40 && !tem) hdr.classList.add('some'); else if (acum < -30 && tem) hdr.classList.remove('some');   // (16/12) não reaplica
  };
  addEventListener('scroll', () => { const y = lenis ? lenis.animatedScroll : scrollY; direcao(y - ultimoY);   /* (16/12) lenis guarda a posição: ler scrollY aqui forçava recalcular a página a cada quadro */ ultimoY = y; if (hdr.classList.contains('topo') !== (y < 40)) hdr.classList.toggle('topo', y < 40); }, { passive: true });
  // (16/12) rolando: a página não responde ao mouse (sem teste de "o que está sob o cursor" e sem hover dos cards a cada quadro); volta 160 ms depois de parar
  { const alvoPE = document.querySelector('main'); let tRol = 0, rol = false;
    // (17/12 57) só com mouse: no toque não há hover, e trocar o pointer-events do <main> recalculava ~380 elementos a cada início/fim de rolagem (travava)
    if (alvoPE && matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('scroll', () => { if (!rol) { rol = true; alvoPE.style.pointerEvents = 'none'; } clearTimeout(tRol); tRol = setTimeout(() => { rol = false; alvoPE.style.pointerEvents = ''; }, 160); }, { passive: true }); }
  addEventListener('wheel', (e) => { if (document.body.classList.contains('pg-proj')) direcao(e.deltaY + e.deltaX); }, { passive: true });
  hdr.classList.add('topo');
  // páginas de projeto/marca: botão "Voltar" no centro do cabeçalho (faz o mesmo que o Voltar da página, com a volta animada)
  { const vp = document.querySelector('main a.voltar');
    if (vp) {
      document.body.classList.add('com-voltar');
      const b = vp.cloneNode(true); b.classList.remove('voltar'); b.classList.add('voltar-topo');
      b.removeAttribute('style'); b.setAttribute('aria-label', 'Voltar');
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); vp.click(); });   // (10/12) só o Voltar trata o clique (a troca com logo não pega)
      hdr.append(b);
    } }
  window.RS_HDR = direcao;

  // ---------- botão das luzes
  { const bl = $('#luzes');
    if (bl) { const marca = () => { const c = document.documentElement.classList.contains('claro'); bl.setAttribute('aria-pressed', c); $('.lz-t', bl).textContent = c ? 'Apagar as luzes' : 'Acender as luzes'; };
      marca();
      bl.addEventListener('click', () => { const d = document.documentElement; d.classList.add('troca-luz'); const c = d.classList.toggle('claro'); try { localStorage.setItem('rs-luz', c ? '1' : '0'); } catch {} marca(); document.dispatchEvent(new CustomEvent('rs:luz', { detail: c })); setTimeout(() => d.classList.remove('troca-luz'), 900); }); } }

  // ---------- som: controlado por js/som.js

  // ---------- botões de página que também rolam
  $$('[data-roll]').forEach((el) => { el.innerHTML = el.innerHTML.replace(el.textContent.trim(), roll(el.textContent.trim())); });

  // ---------- rolagem suave + GSAP
  let lenis = null;
  if (!reduz && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    // (17/12 57) a Lenis reescrevia as classes do <html> (lenis-scrolling) a cada início/fim de rolagem → o navegador recalculava
    //   a página inteira (~380 elementos) toda vez = rolagem travada no celular. Só "lenis-smooth" é usada no CSS: mexe só nela, e só quando muda
    if (typeof lenis.updateClassName === 'function') { const rz = lenis.rootElement || document.documentElement; rz.classList.add('lenis');
      lenis.updateClassName = function () { rz.classList.toggle('lenis-smooth', this.isScrolling === 'smooth'); }; }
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
  { const f = document.createElement('script'); f.src = raiz + 'js/fundo-rab8.js?v=1612c'; f.defer = true; document.head.appendChild(f); }
  // véu da troca de página: fundo escuro com o logo no centro; abrir() recorta o véu no formato do logo e cresce
  const veuTroca = (chegada) => {
    const svg = raizAbs + 'assets/img/marca-rs/rab8-branco.svg';
    const v = document.createElement('div'); v.className = 'tr-veu' + (chegada ? ' cheio' : '');
    v.innerHTML = '<div class="tr-centro"><i class="tr-logo" aria-hidden="true"><b class="base"></b><b class="enche"><i></i></b></i><span class="tr-num">000</span></div>';
    document.body.appendChild(v);
    const lg = v.querySelector('.tr-logo'), num = v.querySelector('.tr-num');
    if (chegada === false) requestAnimationFrame(() => v.classList.add('on'));
    // cópia do logo (fora do véu recortado) no mesmo lugar: cheia (laranja) ou só a base cinza
    const copia = (r, cheia) => { const c = document.createElement('i'); c.className = 'tr-logo tr-copia'; c.setAttribute('aria-hidden', 'true');
      c.innerHTML = '<b class="base"></b><b class="enche"><i></i></b>'; c.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:2147483002;pointer-events:none;--p:${cheia ? '100%' : '0%'}`;
      document.body.appendChild(c); return c; };
    return {
      nivel(n) { lg.style.setProperty('--p', n.toFixed(1) + '%'); num.textContent = String(Math.round(n)).padStart(3, '0'); },
      // (10/12) o laranja sobe por transform numa animação do navegador (roda liso mesmo com a página nova carregando)
      encher(ms) { lg.style.setProperty('--p', '0%'); return lg.querySelector('.enche i').animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0%)' }], { duration: ms, easing: 'cubic-bezier(.35,.05,.3,1)', fill: 'forwards' }); },
      conta(n) { num.textContent = String(Math.round(n)).padStart(3, '0'); },
      abrir() {
        const r = lg.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const m = `url("${svg}") no-repeat, linear-gradient(#000 0 0)`;
        v.style.webkitMask = m; v.style.mask = m; v.style.webkitMaskComposite = 'xor'; v.style.maskComposite = 'exclude';
        // (10/12 c) sem piscar no laranja: uma cópia do logo cheio fica por cima e some devagar enquanto o buraco cresce
        const cp = copia(r, true);
        v.classList.add('abre');
        document.dispatchEvent(new CustomEvent('rs:abre'));   // som de troca no momento da abertura
        const T = 700, t0 = performance.now(), ease = (t) => t * t * t * t;   // (16/12) 1150 → 700 ms
        const quadro = (now) => {
          const t = Math.min(1, (now - t0) / T), k = 1 + ease(t) * 38, w = r.width * k, h = r.height * k;
          const pos = `${(cx - w / 2).toFixed(1)}px ${(cy - h / 2).toFixed(1)}px, 0 0`, tam = `${w.toFixed(1)}px ${h.toFixed(1)}px, 100% 100%`;
          v.style.webkitMaskPosition = pos; v.style.maskPosition = pos; v.style.webkitMaskSize = tam; v.style.maskSize = tam;
          v.style.opacity = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
          const u = Math.min(1, t / 0.32); cp.style.opacity = (1 - u * u * (3 - 2 * u)).toFixed(3); cp.style.transform = `scale(${(1 + ease(t) * 38).toFixed(3)})`;
          if (t < 1) requestAnimationFrame(quadro); else { v.remove(); cp.remove(); }
        };
        requestAnimationFrame(quadro);
      },
      // (10/12) saída = abertura ao contrário: o véu entra com um buraco gigante no formato do logo, que encolhe até o
      // centro; ao chegar, o buraco vira o logo cheio (e a página nova continua dele, enchendo até 100% e abrindo)
      fechar(fim) {
        v.classList.add('cheio', 'fecha');
        const r = lg.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const m = `url("${svg}") no-repeat, linear-gradient(#000 0 0)`;
        v.style.webkitMask = m; v.style.mask = m; v.style.webkitMaskComposite = 'xor'; v.style.maskComposite = 'exclude';
        const cp = copia(r, false); cp.style.opacity = '0';   // o logo cinza vai surgindo enquanto o buraco fecha
        const T = 600, t0 = performance.now(), ease = (t) => t * t * t * t;   // (16/12) 1050 → 600 ms
        const poe = (t) => {
          const u = Math.max(0, Math.min(1, (t - 0.4) / 0.6)); cp.style.opacity = (u * u * (3 - 2 * u)).toFixed(3);
          const k = 1 + ease(1 - t) * 38, w = r.width * k, h = r.height * k;
          const pos = `${(cx - w / 2).toFixed(1)}px ${(cy - h / 2).toFixed(1)}px, 0 0`, tam = `${w.toFixed(1)}px ${h.toFixed(1)}px, 100% 100%`;
          v.style.webkitMaskPosition = pos; v.style.maskPosition = pos; v.style.webkitMaskSize = tam; v.style.maskSize = tam;
          v.style.opacity = t < 0.35 ? t / 0.35 : 1;
        };
        poe(0);
        const quadro = (now) => {
          const t = Math.min(1, (now - t0) / T); poe(t);
          if (t < 1) return requestAnimationFrame(quadro);
          v.style.webkitMask = ''; v.style.mask = ''; v.classList.remove('fecha');   // o buraco vira o logo
          cp.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).onfinish = () => cp.remove();
          setTimeout(fim, 120);   // (16/12) 320 → 120 ms
        };
        requestAnimationFrame(quadro);
      },
    };
  };
  const loader = $('#loader'), curtain = $('#curtain');
  const contador = (n) => { const s = String(Math.min(100, Math.round(n))).padStart(3, '0'); $$('.num span i', loader).forEach((c, k) => { c.style.transform = `translateY(-${Number(s[k]) * 10}%)`; }); $('.bar i', loader).style.width = Math.min(100, n) + '%'; loader.style.setProperty('--p', Math.min(100, n).toFixed(1) + '%'); };
  // logo letra por letra (para a animação de entrada)
  { const lg = $('.logo'); const t = lg.textContent; lg.setAttribute('aria-label', t); let i = 0; lg.innerHTML = '<i class="marca" aria-hidden="true"></i><span class="nome">' + t.trim().split(' ').map((w) => { const h = '<span class="pal">' + [...w].map((c) => `<span class="lt" aria-hidden="true" style="--i:${i++}">${c}</span>`).join('') + '</span>'; i++; return h; }).join(' ') + '</span>'; }   // (17/12) letras agrupadas por palavra (no celular: Ricardo / Studio empilhado)
  const entrar = () => { revelar(); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => document.body.classList.add('entrou'), 120))); document.dispatchEvent(new CustomEvent('rs:entrou')); };

  // a animação de chegada só começa quando a página nova já consegue desenhar (senão os quadros travados do
  // carregamento "comem" a animação); até lá a imagem/escuro cobre a tela. Limite de 1,4 s.
  const quandoPronto = (fn) => { let feito = false; const vai = () => { if (feito) return; feito = true; requestAnimationFrame(() => requestAnimationFrame(fn)); }; if (document.readyState === 'complete') vai(); else { addEventListener('load', vai, { once: true }); setTimeout(vai, 800); } };
  // (17/12 t) CHEGADA pelo "Próximo projeto" (celular): o fim da página anterior já era o topo desta. O título começa
  //   exatamente onde estava e desliza ao lugar dele; os outros textos do topo surgem um a um.
  { let pj = null; try { pj = JSON.parse(store.get('rs-prox') || 'null'); } catch {} store.del('rs-prox');
    // (58) tira a cópia do último quadro da página anterior (fica na casca) depois que esta página já pintou
    const tiraPonte = () => { try { const pt = window.parent !== window && window.parent.document.getElementById('rs-ponte'); if (pt) pt.remove(); } catch {} };
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(tiraPonte)));
    const raizH = document.documentElement;
    if (pj && innerWidth < 760) requestAnimationFrame(() => {
      const h1 = document.querySelector('main .it.info h1, main .marca-head h1');
      if (!h1) { raizH.classList.remove('chega-prox'); return; }
      const alvo = h1.querySelector('img.palavra') || h1, itens = [];
      [...h1.parentElement.children].forEach((e) => { if (e === h1) return; if (e.tagName === 'DL') itens.push(...e.children); else itens.push(e); });
      [h1, ...itens].forEach((e) => { e.removeAttribute('data-rv'); e.style.transitionDelay = ''; });
      const r = alvo.getBoundingClientRect(), s = r.height ? pj.h / r.height : 1, dx = pj.l - r.left, dy = pj.t - r.top, move = Math.abs(dy) > 3 || Math.abs(s - 1) > 0.02;
      raizH.classList.remove('chega-prox');
      if (move) alvo.animate([{ transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${s.toFixed(3)})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 850, easing: 'cubic-bezier(.65,0,.25,1)' });
      itens.forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 750, delay: (move ? 420 : 160) + i * 75, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    }); else raizH.classList.remove('chega-prox'); }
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
    // (08/12) trava a rolagem durante a volta: o zoom amplia a página e a área de rolagem cresce junto; um giro da roda
    // nesse meio-tempo jogava a página lá para baixo e o zoom terminava no lugar errado
    const trava = (e) => e.preventDefault(), travaOpc = { passive: false, capture: true };
    addEventListener('wheel', trava, travaOpc); addEventListener('touchmove', trava, travaOpc); lenis && lenis.stop();
    const destrava = () => { removeEventListener('wheel', trava, travaOpc); removeEventListener('touchmove', trava, travaOpc);
      if (lenis) { lenis.start(); lenis.resize(); lenis.scrollTo(retorno.y, { immediate: true, force: true }); } else scrollTo(0, retorno.y); };
    // zoom de câmera ao contrário: a página inteira começa colada no card (torta, com blur) e afasta até o normal
    const veu = document.createElement('div'); veu.className = 'veu-volta'; document.body.appendChild(veu);
    const palco = document.querySelector('main') || document.body;
    document.documentElement.classList.remove('cz', 'cz-escuro');
    entrar();
    quandoPronto(async () => {
      const card = [...document.querySelectorAll('a.cardp')].find((c) => c.getAttribute('href') === retorno.card);
      const alvo = card && card.querySelector('.img');
      const fim = () => { veu.remove(); palco.style.transform = ''; palco.style.filter = ''; palco.style.transformOrigin = ''; palco.style.willChange = ''; destrava(); };
      if (lenis) lenis.scrollTo(retorno.y, { immediate: true, force: true }); else scrollTo(0, retorno.y);   // garante a rolagem antes de medir o card
      if (!alvo) { veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).onfinish = fim; return; }
      window.RS_CARDS && window.RS_CARDS.abrir(card);
      const r = alvo.getBoundingClientRect(), mr = palco.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const S = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.15, dx = innerWidth / 2 - cx, dy = innerHeight / 2 - cy;
      const rot = retorno.rot || 0, T = 650;   // (16/12) volta 1100 → 650 ms
      // card com profundidade: a volta usa o 3D (objeto nítido na frente, fundo desfocado que aparece e foca); a página não desfoca
      const p3 = innerWidth < 760 ? true : !!(window.RS_PROF && await window.RS_PROF.volta(card, T));   // (17/12 f) celular: volta sem desfoque (pesado) e sem o 3D do card
      palco.style.transformOrigin = `${(cx - mr.left).toFixed(1)}px ${(cy - mr.top).toFixed(1)}px`; palco.style.willChange = 'transform, filter';
      const anim = palco.animate([
        { transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${rot}deg) scale(${S.toFixed(3)})`, filter: p3 ? 'blur(0px)' : 'blur(6px)' },
        { transform: `translate(${(dx * 0.35).toFixed(1)}px,${(dy * 0.35).toFixed(1)}px) rotate(${rot * 0.3}deg) scale(${(1 + (S - 1) * 0.18).toFixed(3)})`, filter: p3 ? 'blur(0px)' : 'blur(0.5px)', offset: 0.55 },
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
    // (15/12) não espera a página inteira carregar (ficava muito tempo no preto): no máximo 0,15 s; o preto sai devagar, no compositor
    { let foi = false; const sai = () => { if (foi) return; foi = true; requestAnimationFrame(() => requestAnimationFrame(() => {
        veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'cubic-bezier(.33,0,.2,1)', fill: 'forwards' }).onfinish = () => veu.remove(); })); };   // (16/12) 900 → 450 ms
      if (document.readyState === 'complete') sai(); else { addEventListener('load', sai, { once: true }); setTimeout(sai, 150); } }
  }
  else if (store.get('rs-troca')) {
    // CHEGADA pelo menu/links: tela escura com o logo RAB8 no centro enchendo de laranja conforme a página carrega;
    // carregou, o logo vira uma máscara que cresce e abre a página nova por dentro dele
    store.del('rs-troca'); store.set('rs-visto', '1');
    const tv = veuTroca(true);
    // a cobertura do head (#tr-pre: preto + logo cinza em SVG inline, aparece no 1º quadro) fica por cima do véu nos
    // primeiros quadros, enquanto a máscara do logo do véu decodifica; depois sai (as duas são idênticas)
    document.documentElement.classList.remove('cz', 'cz-escuro'); document.documentElement.style.background = '';
    setTimeout(() => { const pre = document.getElementById('tr-pre'); if (pre) pre.remove(); }, 260);
    entrar();
    // o laranja só começa quando a página nova já carregou e desenhou um quadro (antes disso o navegador trava e a
    // animação "pularia" direto para cheia); dali em diante ela roda no compositor, lisa mesmo com a página trabalhando
    // (16/12) mais rápido: o laranja começa no 1º quadro desenhado (não espera mais a página inteira nem 0,35 s parado),
    // enche em 0,5 s, e a abertura sai quando ele encheu E a página está pronta (no máximo 0,7 s de espera)
    let ench = null, fim = false, pronto = false;
    requestAnimationFrame(() => requestAnimationFrame(() => { ench = tv.encher(500);
      if (document.readyState === 'complete') pronto = true; else { addEventListener('load', () => { pronto = true; }, { once: true }); setTimeout(() => { pronto = true; }, 700); } }));
    const passo = () => {
      if (fim) return;
      if (ench) { const k = ench.effect.getComputedTiming().progress; tv.conta((k == null ? 1 : k) * 100);
        if (ench.playState === 'finished' && pronto) { fim = true; tv.conta(100); requestAnimationFrame(() => tv.abrir()); return; } }
      requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  } else if (!store.get('rs-visto')) {
    loader.hidden = false; lenis && lenis.stop(); document.body.classList.add('ld-voa');
    const voa = () => {
      const lg = $('.ld-logo', loader), alvo = $('.hdr .logo .marca'), a = lg.getBoundingClientRect(), b = alvo.getBoundingClientRect();
      loader.classList.add('voa'); lenis && lenis.start(); entrar();
      lg.style.transform = `translate(${(b.left - a.left).toFixed(1)}px,${(b.top - a.top).toFixed(1)}px) scale(${(b.height / a.height).toFixed(4)})`;
      setTimeout(() => { document.body.classList.remove('ld-voa'); loader.hidden = true; }, 1000);
    };
    // só as imagens da primeira tela (as "lazy" só carregam quando chegam à tela)
    const imgs = $$('img').filter((im) => im.loading !== 'lazy'); let ok = 0, alvo = 0, mostrado = 0; const t0 = performance.now();
    const conta = () => { ok++; };
    imgs.forEach((im) => (im.complete ? conta() : (im.addEventListener('load', conta), im.addEventListener('error', conta))));
    const tick = () => {
      const tempo = Math.min(1, (performance.now() - t0) / 1800);
      // (15/12) na home espera também a cena 3D das bolas ficar pronta (limite de 9 s)
      const capa = !document.getElementById('capa3d') || reduz || window.RS_CAPA_PRONTA ? 1 : 0.85;
      const carregou = Math.min(imgs.length ? ok / imgs.length : 1, capa);
      alvo = (performance.now() - t0 > 9000 ? tempo : Math.min(tempo, carregou)) * 100;
      mostrado += (alvo - mostrado) * 0.12; contador(mostrado);
      if (mostrado > 99.4) { contador(100); store.set('rs-visto', '1'); setTimeout(voa, 350); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else { entrar(); }

  // ---------- VOLTA: "Voltar" de um projeto aberto por um card → a imagem reaparece cobrindo a tela e volta à origem
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.voltar'); if (!a || reduz || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const o = pilha.tirarPara(location.href.split('#')[0]);
    e.preventDefault(); e.stopImmediatePropagation();
    // (10/12) sem card de origem: age como o voltar do mouse/navegador (página anterior do histórico), nunca com o logo;
    // sem página anterior do site (link aberto direto), vai para o link do botão, também sem o logo
    if (!o || !o.url) {
      let doSite = false; try { doSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch {}
      if (doSite && history.length > 1) history.back(); else location.href = a.href;
      return;
    }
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
    const a = e.target.closest('a'); if (!a || e.defaultPrevented || a.matches('.voltar, .voltar-topo') || reduz || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !u.href.startsWith(raizAbs) || u.hash && u.pathname === location.pathname) return;
    e.preventDefault(); setMenu(false); store.set('rs-troca', '1');
    // SAÍDA: o logo vazado vem de fora da tela e fecha no centro (a abertura ao contrário); a página afasta um pouco
    // por trás; fechado, vira o logo cheio e a página nova continua dele
    const palco = document.querySelector('main') || document.body;
    palco.style.transformOrigin = `50% ${(scrollY + innerHeight / 2).toFixed(0)}px`;
    // a página escurece enquanto o logo fecha: no fim, o que se vê pelo logo já é quase o cinza do logo (troca sem salto)
    palco.animate([{ transform: 'scale(1)', filter: 'blur(0px) brightness(1)' }, { transform: 'scale(.975)', filter: 'blur(2px) brightness(.75)', offset: 0.45 },
      { transform: 'scale(.96)', filter: 'blur(8px) brightness(.06)' }], { duration: 600, easing: 'cubic-bezier(.5,0,.5,1)', fill: 'forwards' });
    veuTroca('fecha').fechar(() => { location.href = u.href; });
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { curtain.className = 'curtain'; store.del('rs-troca'); document.querySelectorAll('.veu-volta,.tr-veu').forEach((v) => v.remove()); const m = document.querySelector('main'); if (m) { m.getAnimations().forEach((a) => a.cancel()); m.style.transformOrigin = ''; } } });
})();

// ---------- (11/12) contato: "Contratar" / "Vamos conversar" abrem uma janela com a mensagem pronta para o WhatsApp,
// e "Receba novidades" grava o e-mail numa Planilha Google do Ricardo (Apps Script: _deploy/novidades-planilha.gs).
(() => {
  const WHATS = '5564984264093';
  const NEWS_ACAO = '';   // link "/exec" do App da Web da planilha (https://script.google.com/macros/s/.../exec)
  const SERV = ['Vídeo', 'Motion', 'Design', 'IA', 'Outro'];
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  document.body.insertAdjacentHTML('beforeend', `
    <div class="ct-fundo" id="ctFundo" hidden>
      <div class="ct" role="dialog" aria-modal="true" aria-labelledby="ctTit">
        <button class="ct-x" type="button" aria-label="Fechar"><i class="fa" aria-hidden="true">&#xf00d;</i></button>
        <p class="eyebrow">Contratar</p>
        <h2 class="disp" id="ctTit">Vamos conversar</h2>
        <p class="ct-sub">Preencha o que quiser. A mensagem abaixo vai pronta para o meu WhatsApp.</p>
        <form class="ct-f">
          <label>Seu nome<input name="nome" autocomplete="name" placeholder="Como posso te chamar?"></label>
          <label>Empresa ou marca<input name="emp" autocomplete="organization" placeholder="Opcional"></label>
          <fieldset><legend>Do que você precisa?</legend><div class="ct-chips">${SERV.map((s) => `<label><input type="checkbox" name="serv" value="${s}"><span>${s}</span></label>`).join('')}</div></fieldset>
          <label>Prazo<input name="prazo" placeholder="Ex.: fim do mês, sem pressa…"></label>
          <label>Conte rapidinho sobre o projeto<textarea name="sobre" rows="2" placeholder="Opcional"></textarea></label>
          <div class="ct-prev"><span class="eyebrow">Prévia da mensagem</span><p id="ctPrev"></p></div>
          <button class="pill or ct-env" type="submit"><span class="dot"></span>Enviar pelo WhatsApp</button>
        </form>
      </div>
    </div>`);
  const fundo = document.getElementById('ctFundo'), f = fundo.querySelector('form'), prev = document.getElementById('ctPrev');
  const msg = () => {
    const v = (n) => (f.elements[n].value || '').trim(), sv = [...f.querySelectorAll('[name=serv]:checked')].map((i) => i.value);
    const l = ['Olá, Ricardo! Vim pelo site do Ricardo Studio e tenho interesse em contratar um projeto.'];
    if (v('nome')) l.push(`• Nome: ${v('nome')}`);
    if (v('emp')) l.push(`• Empresa/marca: ${v('emp')}`);
    if (sv.length) l.push(`• Preciso de: ${sv.join(', ')}`);
    if (v('prazo')) l.push(`• Prazo: ${v('prazo')}`);
    if (v('sobre')) l.push(`• Sobre o projeto: ${v('sobre')}`);
    l.push('Podemos conversar sobre orçamento e contrato?');
    return l.join('\n');
  };
  const atualiza = () => { prev.innerHTML = esc(msg()).replace(/\n/g, '<br>'); };
  f.addEventListener('input', atualiza);
  const abrir = () => { atualiza(); fundo.hidden = false; requestAnimationFrame(() => fundo.classList.add('on')); setTimeout(() => f.elements.nome.focus({ preventScroll: true }), 300); };
  const fechar = () => { fundo.classList.remove('on'); setTimeout(() => { fundo.hidden = true; }, 300); };
  fundo.addEventListener('click', (e) => { if (e.target === fundo || e.target.closest('.ct-x')) fechar(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !fundo.hidden) fechar(); });
  f.addEventListener('submit', (e) => { e.preventDefault(); window.open(`https://wa.me/${WHATS}?text=${encodeURIComponent(msg())}`, '_blank', 'noopener'); fechar(); });
  // todo botão de contratar/conversar (cabeçalho em todas as páginas, rodapé do início, data-contratar)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.pill.or[href$="#contato"], [data-contratar]'); if (!a) return;
    e.preventDefault(); e.stopPropagation(); abrir();
  }, true);
  // novidades e bastidores → planilha (sem link configurado, só agradece, como antes)
  const nf = document.getElementById('news');
  if (nf) {
    const novo = nf.cloneNode(true); nf.replaceWith(novo);
    novo.addEventListener('submit', (e) => {
      e.preventDefault(); const email = novo.querySelector('input[type=email]').value.trim();
      const ok = () => { novo.innerHTML = '<p style="margin:0;padding:.8em 1em;font-size:.85rem">Pronto! Você vai receber as novidades e os bastidores.</p>'; };
      if (!NEWS_ACAO) return ok();
      const isca = novo.querySelector('[name=site]');
      const d = new URLSearchParams({ email, origem: location.pathname, site: isca ? isca.value : '' });
      fetch(NEWS_ACAO, { method: 'POST', body: d, mode: 'no-cors' }).then(ok).catch(() => { novo.insertAdjacentHTML('beforeend', '<p style="margin:.4em 1em;font-size:.8rem;color:#b00">Não consegui enviar agora. Tente de novo em instantes.</p>'); });
    });
  }
})();
