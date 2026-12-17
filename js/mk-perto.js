/* "Ver de perto" nos mockups da Media Portal (08/12/2026), como a etiqueta do perfume (mk-corda.js):
   clicar num quadro com data-perto="frente.webp|verso.webp" tira a peça da cena: ela sobe para a frente,
   parada e meio torta (segue um pouco o mouse), com o fundo desfocado; "Virar" (ou clicar nela) mostra o verso;
   clicar fora, no ✕ ou Esc devolve. As artes só carregam no primeiro clique. */
(() => {
  const BASE = 2.2;   // a peça é desenhada 2.2× maior e encolhida: nítida no zoom máximo
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.mk-palco[data-perto]').forEach((palco) => {
    // sacudir o mouse de um lado para o outro (3 viradas rápidas de direção em 0.7 s) também vira a peça
    let sx = null, sd = 0, sv = [], sFim = 0;
    const sacode = (e, aberto, vira) => {
      if (!aberto) { sx = null; return; }
      if (sx !== null) { const dx = e.clientX - sx, d = Math.sign(dx);
        if (Math.abs(dx) > 6 && d && d !== sd) { const t = performance.now(); sv = sv.filter((x) => t - x < 700); sv.push(t); sd = d;
          if (sv.length >= 3 && t - sFim > 900) { sv = []; sFim = t; vira(); } } }
      sx = e.clientX;
    };

    const [fr, vs] = palco.dataset.perto.split('|');
    const camada = document.createElement('div'); camada.className = 'mk-perto';
    camada.innerHTML = '<div class="carta"><div class="face fr"><img alt="Frente"></div><div class="face ve"><img alt="Verso"></div></div>'
      + '<div class="mk-ver-ctl"><button type="button" class="vira" aria-label="Virar">↻<span> Virar</span></button><button type="button" class="zm-mais" aria-label="Aproximar">+</button><button type="button" class="zm-menos" aria-label="Afastar">−</button><button type="button" class="fecha" aria-label="Fechar">✕</button></div>'
      + '<div class="mk-dica">' + (matchMedia('(pointer: coarse)').matches ? 'Toque para ver de perto' : 'Clique para ver de perto') + '</div>';
    palco.append(camada);
    const carta = camada.querySelector('.carta'), [iF, iV] = camada.querySelectorAll('img');
    let aberto = false, p = 0, z = 1, zm = 1, yaw = 0, yawAlvo = 0, inc = [0, 0], incM = [0, 0], rodando = false, tAnt = 0;
    // (16/12) as artes carregam antes do clique (quando o quadro chega perto da tela) e, logo depois, a versão em alta
    // resolução (data-perto-hd) entra no lugar já decodificada: o zoom mostra o detalhe e não aparece "carregando"
    const [hF, hV] = (palco.dataset.pertoHd || '').split('|');
    const troca = (img, url) => { if (!url) return; const n = new Image(); n.src = url; (n.decode ? n.decode() : Promise.resolve()).then(() => { img.src = url; }).catch(() => {}); };
    const carrega = () => { if (iF.src) return; iF.src = fr; iV.src = vs || fr;
      iF.onload = () => { carta.style.aspectRatio = `${iF.naturalWidth} / ${iF.naturalHeight}`; iF.onload = null; troca(iF, hF); troca(iV, hV || hF); }; };
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); carrega(); } }, { rootMargin: '100% 100% 100% 100%' });
    io.observe(palco);
    const passo = (t) => {
      const dt = Math.min(0.05, tAnt ? (t - tAnt) / 1000 : 1 / 60); tAnt = t;
      p += ((aberto ? 1 : 0) - p) * (calmo ? 1 : 1 - Math.exp(-dt * 5.5));
      yaw += (yawAlvo - yaw) * (calmo ? 1 : 1 - Math.exp(-dt * 6));
      incM = [incM[0] + (inc[0] - incM[0]) * 0.06, incM[1] + (inc[1] - incM[1]) * 0.06];
      zm += (z - zm) * (calmo ? 1 : 1 - Math.exp(-dt * 7));
      const e = p * p * (3 - 2 * p), f = 1 - e, a = e / zm;   // com zoom, a peça endireita (inclinação some aos poucos)
      // zoom puxa para onde o mouse aponta: a peça anda para o lado oposto
      const zx = -incM[0] * (zm - 1) * 20, zy = -incM[1] * (zm - 1) * 18;
      // sai deitada da mesa (inclinada para trás, mais embaixo e menor) e fica de pé na frente, um pouco torta
      carta.style.transform = `translate(-50%,-50%) translate(${zx.toFixed(2)}cqw,${(f * 22 + zy).toFixed(2)}cqw) perspective(120cqw)`
        + ` rotateX(${(f * 58 + a * (6 - incM[1] * 8)).toFixed(2)}deg) rotateY(${(yaw + a * (-9 + incM[0] * 10)).toFixed(2)}deg)`
        + ` rotate(${(f * -14 + a * 3 + a * incM[0] * 2).toFixed(2)}deg) scale(${((0.45 + 0.55 * e) * zm / BASE).toFixed(4)})`;
      carta.style.opacity = Math.min(1, e * 2.5).toFixed(3);
      carta.style.visibility = p < 0.002 && !aberto ? 'hidden' : 'visible';
      if (aberto || p > 0.002 || Math.abs(yawAlvo - yaw) > 0.05 || Math.abs(z - zm) > 0.002) requestAnimationFrame(passo); else { rodando = false; tAnt = 0; }
    };
    const anima = () => { if (!rodando) { rodando = true; requestAnimationFrame(passo); } };
    const abre = () => { if (aberto) return; carrega(); aberto = true; yawAlvo = Math.round(yaw / 360) * 360; palco.classList.add('vendo'); palco.setAttribute('data-lenis-prevent-wheel', ''); anima(); };
    const fecha = () => { if (!aberto) return; aberto = false; z = 1; palco.classList.remove('vendo'); palco.removeAttribute('data-lenis-prevent-wheel'); anima(); };
    const vira = () => { yawAlvo += 180; anima(); };
    carta.style.visibility = 'hidden';
    const ctl = camada.querySelector('.mk-ver-ctl');
  // (17/12 g) celular: zoom com os botões + / − e com a pinça (dois dedos) na peça aberta
  {
    const ZMAX = 3, mais = ctl.querySelector('.zm-mais'), menos = ctl.querySelector('.zm-menos');
    const poe = (v) => { z = Math.min(ZMAX, Math.max(1, v)); anima(); };
    mais && mais.addEventListener('click', (e) => { e.stopPropagation(); poe(z * 1.4); });
    menos && menos.addEventListener('click', (e) => { e.stopPropagation(); poe(z / 1.4); });
    let d0 = 0, z0 = 1; const dist = (ts) => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
    palco.addEventListener('touchstart', (e) => { if (aberto && e.touches.length === 2) { d0 = dist(e.touches); z0 = z; } }, { passive: true });
    palco.addEventListener('touchmove', (e) => { if (!aberto) return; if (e.touches.length === 2 && d0) { e.preventDefault(); poe(z0 * dist(e.touches) / d0); } else if (z > 1.02) e.preventDefault(); }, { passive: false });
    palco.addEventListener('touchend', (e) => { if (e.touches.length < 2) d0 = 0; }, { passive: true });
  }
    palco.addEventListener('click', (e) => {
      if (e.target.closest('.vira')) return vira();
      if (e.target.closest('.fecha')) return fecha();
      if (e.target.closest('.zm-mais,.zm-menos')) return;
      if (!aberto) return abre();
      if (e.target.closest('.carta')) return vira();
      fecha();
    });
    // rodinha com a peça aberta = zoom suave (1× a 2.2×), sem rolar a página
    palco.addEventListener('wheel', (e) => { if (!aberto) return; e.preventDefault(); e.stopPropagation();
      z = Math.min(2.2, Math.max(1, z * Math.exp(-e.deltaY * 0.0012))); anima(); }, { passive: false });
    palco.addEventListener('pointermove', (e) => { sacode(e, aberto, vira); const b = palco.getBoundingClientRect(); inc = [((e.clientX - b.left) / b.width - 0.5) * 2, ((e.clientY - b.top) / b.height - 0.5) * 2]; });
    // Esc/Backspace com a peça na mão só a devolve (não aciona o Voltar da página)
    addEventListener('keydown', (e) => { if (aberto && (e.key === 'Escape' || e.key === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); fecha(); } }, true);
  });
  // (16/12) imagens com data-hd (etiqueta do perfume): trocam pela versão em alta quando chegam perto da tela
  const ioHd = new IntersectionObserver((ens) => ens.forEach((en) => { if (!en.isIntersecting) return; const img = en.target; ioHd.unobserve(img);
    const n = new Image(); n.src = img.dataset.hd; (n.decode ? n.decode() : Promise.resolve()).then(() => { img.src = img.dataset.hd; }).catch(() => {}); }), { rootMargin: '100% 100% 100% 100%' });
  document.querySelectorAll('img[data-hd]').forEach((img) => { img.loading = 'eager'; ioHd.observe(img); });
})();
