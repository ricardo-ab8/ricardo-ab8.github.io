/* Media Portal · como foi feito (08/12/2026): animação dirigida pela rolagem, nos dois sentidos.
   Cada bloco .mpx recebe --p: 0 quando a borda dele entra na tela, 1 quando ele já está inteiro à vista.
   Os pares do antes/depois recebem --q próprio (um depois do outro). Rolar para trás desfaz tudo. */
(() => {
  const blocos = [...document.querySelectorAll('.mpx')];
  if (!blocos.length) return;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // onda do som: alturas fixas, com cara de forma de onda de verdade
  document.querySelectorAll('.mp-onda i').forEach((b, j) => {
    const a = 0.25 + 0.55 * Math.abs(Math.sin(j * 0.37) * Math.cos(j * 0.11)) + 0.2 * Math.abs(Math.sin(j * 1.7));
    b.style.setProperty('--a', Math.min(100, a * 100).toFixed(0) + '%');
  });
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ondas = [...document.querySelectorAll('.mp-onda i')];
  const quadro = () => {
    requestAnimationFrame(quadro);
    const W = innerWidth, H = innerHeight, deitado = W > 900;
    for (const b of blocos) {
      const r = b.getBoundingClientRect();
      if (r.right < -W || r.left > 2 * W) continue;
      const p = calmo ? 1 : deitado ? clamp((W - r.left) / (Math.min(r.width, W) * 0.85 + W * 0.15)) : clamp((H - r.top) / (Math.min(r.height, H) * 0.9));
      if (Math.abs((b._p || 0) - p) < 0.001) continue;
      b._p = p; b.style.setProperty('--p', p.toFixed(4));
      if (b.classList.contains('mp-cor')) b.querySelectorAll('.mp-par').forEach((par, k) => par.style.setProperty('--q', clamp((p - 0.08 - k * 0.12) / 0.62).toFixed(4)));
      if (b.classList.contains('mp-som')) {   // a onda acende até a agulha
        const h = clamp((p - 0.12) / 0.8), n = Math.round(h * ondas.length);
        ondas.forEach((o, j) => { o.style.background = j < n ? (j > n - 4 ? '#ffffff' : '#ff7a30') : ''; });
      }
    }
  };
  requestAnimationFrame(quadro);
  // botão "Início" ao lado do Voltar: rebobina rápido até o começo (as animações voltam junto)
  const pronto = () => {
    const v = document.querySelector('.hdr .voltar-topo');
    if (!v) return setTimeout(pronto, 120);
    const b = v.cloneNode(true); b.classList.add('inicio-topo'); b.setAttribute('aria-label', 'Voltar ao início'); b.href = '#inicio';
    const t = b.querySelector('[data-roll]') || b.querySelector('span:last-child');
    if (t) t.innerHTML = t.innerHTML.split('Voltar').join('Início');
    b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const l = window.RS && window.RS.lenis;
      if (window.RS_TRILHO && window.RS_TRILHO.inicio) window.RS_TRILHO.inicio();
      else if (l) l.scrollTo(0, { duration: 1.3, easing: (x) => 1 - Math.pow(1 - x, 3), force: true }); else scrollTo({ top: 0, behavior: 'smooth' });
    });
    v.after(b); document.body.classList.add('com-inicio');
  };
  pronto();
})();
