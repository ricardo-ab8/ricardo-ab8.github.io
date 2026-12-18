// Produção de Vídeo com IA · como foi feito, v2 (11/12/2026).
// 1) entrada e saída dos painéis nos dois sentidos (.on liga/desliga com a visibilidade, peças em cascata);
// 2) cartelas rolando sozinhas em laço (para com o mouse em cima);
// 3) cenas ao vivo: o HTML original de cada cena num iframe 1920×1080 escalado, chamando render(t) da própria cena;
//    ao terminar uma cena, passa sozinho para a próxima.
(() => {
  // ---------- 1) ida e volta
  document.querySelectorAll('.cu-b').forEach((b) => b.querySelectorAll('[data-c]').forEach((el, i) => el.style.setProperty('--i', i)));
  const io = new IntersectionObserver((es) => es.forEach((e) => { e.target.classList.toggle('on', e.isIntersecting); e.target.classList.toggle('ent', e.isIntersecting); }), { threshold: 0.18 });   // .ent: as cartas do leque (klave-processo.css) entram de novo a cada volta
  document.querySelectorAll('.cu-b').forEach((b) => io.observe(b));

  // ---------- 2) cartelas
  const cart = document.querySelector('.cu-cartelas');
  if (cart) {
    const rolo = cart.querySelector('.cu-rolo'); let y = 0, ult = 0, vis = false, sobre = false, espera = 0;
    new IntersectionObserver(([en]) => { vis = en.isIntersecting; }, { threshold: 0.1 }).observe(cart);
    cart.addEventListener('pointerenter', () => { sobre = true; }); cart.addEventListener('pointerleave', () => { sobre = false; });
    // (57) a altura do rolo é medida só quando muda (antes: a cada quadro = layout forçado em toda rolagem)
    let max = 0; const mede = () => { max = Math.max(0, rolo.offsetHeight - cart.clientHeight); };
    mede(); new ResizeObserver(mede).observe(rolo); new ResizeObserver(mede).observe(cart);
    const anda = (now) => {
      const dt = ult ? Math.min(0.1, (now - ult) / 1000) : 0; ult = now;
      if (vis && !sobre) {
        if (espera > 0) espera -= dt;
        else { y += dt * 38; if (y >= max) { y = max; espera = 2; } }
        if (espera <= 0 && y >= max) { y = 0; }
        rolo.style.transform = `translateY(${-y}px)`;
      }
      requestAnimationFrame(anda);
    };
    requestAnimationFrame(anda);
  }

  // ---------- evolução: a cortina segue o mouse na hora; quando o mouse sai, ela fica parada um tempinho
  // e depois volta a balançar devagar, saindo suave de onde parou
  const comp = document.querySelector('.cu-comp');
  if (comp) {
    let mao = null, saiu = -1e9, p = 50, ult = 0, fase = 0;
    comp.addEventListener('pointermove', (e) => { const r = comp.getBoundingClientRect(); mao = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)); });
    comp.addEventListener('pointerleave', () => { mao = null; saiu = performance.now(); fase = Math.asin(Math.max(-1, Math.min(1, (p - 50) / 28))); });
    let t0 = 0, visC = false, pAnt = '';
    new IntersectionObserver(([en]) => { visC = en.isIntersecting; }).observe(comp);   // (57) fora da tela não balança (antes: layout a cada quadro na página inteira)
    const vai = (now) => {
      const dt = ult ? Math.min(0.1, (now - ult) / 1000) : 0; ult = now;
      if (!visC && mao == null) { requestAnimationFrame(vai); return; }
      if (mao != null) p += (mao - p) * (1 - Math.exp(-30 * dt));
      else if (now - saiu > 1600) {   // espera 1,6 s parada e retoma o balanço de onde ficou
        t0 += dt; const alvo = 50 + 28 * Math.sin(fase + t0 / 1.5);
        p += (alvo - p) * (1 - Math.exp(-2.5 * dt));
      } else t0 = 0;
      const pv = p.toFixed(1) + '%'; if (pv !== pAnt) { pAnt = pv; comp.style.setProperty('--p', pv); }
      requestAnimationFrame(vai);
    };
    requestAnimationFrame(vai);
  }

  // ---------- 3) cenas ao vivo: as 4 cenas ficam carregadas lado a lado (uma por iframe) e a troca é imediata, sem pausa
  const box = document.querySelector('[data-cu-vivo]'); if (!box) return;
  const base = box.dataset.base, palco = box.querySelector('.cu-palco'), tela = box.querySelector('.cu-tela');
  const barra = box.querySelector('input[type=range]'), tTxt = box.querySelector('.cu-t'), info = box.querySelector('.cu-info'), btn = box.querySelector('.cu-play');
  const abas = [...box.querySelectorAll('.cu-aba')];
  const modelo = palco.querySelector('iframe'); modelo.remove();
  const frs = abas.map(() => { const f = modelo.cloneNode(); f.removeAttribute('loading'); palco.appendChild(f); return f; });
  const pronto = abas.map(() => false);
  let dur = 1, t = 0, toca = true, ult = 0, visivel = false, arrasta = false, atual = 0, carregou = false, ja = false;
  const icone = () => { btn.innerHTML = toca ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>'; btn.setAttribute('aria-label', toca ? 'Pausar' : 'Tocar'); };
  const escala = () => { palco.style.transform = `scale(${tela.clientWidth / 1920})`; };
  const desenha = () => {
    const w = frs[atual].contentWindow; if (!pronto[atual] || !w || !w.render) return;
    try { w.render(Math.min(t, dur - 0.001)); } catch (e) { /* cena ainda carregando */ }
    barra.value = Math.round((Math.min(t, dur) / dur) * 1000); tTxt.textContent = `${Math.min(t, dur).toFixed(2).replace('.', ',')} s`;
  };
  // (11/12) carregar as 4 cenas juntas na hora em que o painel chegava travava a rolagem (quadros de 117 ms);
  // agora carregam logo depois que a página abre, uma por vez, cada uma só depois da anterior estar pronta
  const carrega = () => {
    if (carregou) return; carregou = true;
    const uma = (k) => {
      if (k >= abas.length) return;
      const f = frs[k];
      f.onload = () => { const w = f.contentWindow; const ok = () => { pronto[k] = true; if (k === atual) desenha(); setTimeout(() => uma(k + 1), 150); }; if (w.ready) Promise.resolve(w.ready()).then(ok); else ok(); };
      f.src = base + abas[k].dataset.cena + '.html';
    };
    uma(0);
  };
  const cedo = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(carrega), 1200);
  if (document.readyState === 'complete') cedo(); else addEventListener('load', cedo);
  function abre(k) {
    atual = k; const aba = abas[k];
    abas.forEach((a) => a.classList.toggle('on', a === aba));
    frs.forEach((f, j) => { f.style.visibility = j === k ? 'visible' : 'hidden'; });
    dur = parseFloat(aba.dataset.dur) || 1; t = 0; info.textContent = aba.dataset.info; desenha();
  }
  // (11/12) desenhar a cena enquanto a página desliza travava a rolagem: a cena congela enquanto o trilho anda
  let anda = 0, xAnt = null;
  if (window.RS_TRILHO && window.RS_TRILHO.ouvir) window.RS_TRILHO.ouvir((x) => { if (xAnt !== null && Math.abs(x - xAnt) > 0.6) anda = performance.now(); xAnt = x; });
  const passo = (now) => {
    if (visivel && now - anda < 180) { ult = 0; requestAnimationFrame(passo); return; }
    if (visivel) {
      const dt = ult ? Math.min(0.1, (now - ult) / 1000) : 0; ult = now;
      if (toca && !arrasta && pronto[atual]) { t += dt; if (t >= dur) abre((atual + 1) % abas.length); }   // acabou, já entra a próxima
      desenha();
    } else ult = 0;
    requestAnimationFrame(passo);
  };
  abas.forEach((a, k) => a.addEventListener('click', (e) => { e.stopPropagation(); abre(k); }));
  btn.addEventListener('click', (e) => { e.stopPropagation(); toca = !toca; icone(); });
  barra.addEventListener('pointerdown', (e) => { e.stopPropagation(); arrasta = true; });
  addEventListener('pointerup', () => { arrasta = false; });
  barra.addEventListener('input', () => { t = (barra.value / 1000) * dur; desenha(); });
  new IntersectionObserver(([en]) => { visivel = en.isIntersecting; if (visivel) { carrega(); if (!ja) { ja = true; abre(0); } } }, { threshold: 0 }).observe(box);
  new ResizeObserver(escala).observe(tela); escala(); icone();
  requestAnimationFrame(passo);
})();
