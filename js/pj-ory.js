/* Detalhes próprios dos projetos da ORAYON (16/12/2026).
   Comparador antes × depois (.cmp-ab): arrastar mostra um lado ou o outro; ao entrar na tela, a linha passa uma vez
   de um lado para o outro para mostrar que dá para arrastar. As entradas usam a classe .ent do projeto.js. */
(() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const quandoEnt = (el, fn) => { let ant = null; const olha = () => { const e = el.classList.contains('ent'); if (e !== ant) { ant = e; fn(e); } };
    new MutationObserver(olha).observe(el, { attributes: true, attributeFilter: ['class'] }); olha(); };

  document.querySelectorAll('.cmp-ab').forEach((fig) => {
    const rg = fig.querySelector('input'), bloco = fig.closest('.it') || fig;
    if (!rg) return;
    const poe = (x) => { fig.style.setProperty('--x', x + '%'); rg.value = x; };
    rg.addEventListener('input', () => poe(+rg.value));
    // o arrasto do comparador não pode virar rolagem do trilho
    ['pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach((ev) => rg.addEventListener(ev, (e) => { if (ev !== 'wheel') e.stopPropagation(); }, { passive: true }));
    let feito = false;
    quandoEnt(bloco, (ent) => {
      if (!ent || feito || calmo) return; feito = true;
      const t0 = performance.now();
      const anda = (t) => { const k = Math.min(1, (t - t0) / 1800); poe(+(50 + Math.sin(k * Math.PI * 2) * 30).toFixed(1)); if (k < 1) requestAnimationFrame(anda); };
      requestAnimationFrame(anda);
    });
  });
  // (16/12 b) vídeos de apoio (Arara e Comercial): só carregam quando o bloco entra e pausam quando sai
  document.querySelectorAll('video[data-src]').forEach((v) => {
    const bloco = v.closest('.it') || v;
    quandoEnt(bloco, (ent) => {
      if (ent) { if (!v.src) { v.src = v.dataset.src; v.load(); } if (!calmo) v.play().catch(() => {}); }
      else if (v.src) v.pause();
    });
  });
})();
