/* Detalhes próprios dos projetos da Pavoni (16/12/2026):
   mini escavadeira — clipes dos usos (carregam perto da tela e só tocam visíveis) e a cota que encolhe de 3,0 m para 1,6 m;
   kit camisa e pistão — linha do monitor cardíaco (comprimento medido para o traço correr) e os medidores de desgaste.
   As entradas usam a classe .ent que o projeto.js põe e tira quando o bloco entra e sai da tela. */
(() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const quandoEnt = (el, fn) => { let ant = null; const olha = () => { const e = el.classList.contains('ent'); if (e !== ant) { ant = e; fn(e); } };
    new MutationObserver(olha).observe(el, { attributes: true, attributeFilter: ['class'] }); olha(); };

  // ---------- clipes em loop (data-src sem extensão: webm e mp4)
  const vids = [...document.querySelectorAll('video[data-src]')];
  if (vids.length) {
    const io = new IntersectionObserver((ens) => ens.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) {
        if (!v.dataset.ok) { v.dataset.ok = '1'; const b = v.dataset.src; v.innerHTML = `<source src="${b}.webm" type="video/webm"><source src="${b}.mp4" type="video/mp4">`; v.preload = 'auto'; v.load(); }
        if (!calmo) v.play().catch(() => {});
      } else v.pause();
    }), { rootMargin: '0px 60% 0px 60%' });
    vids.forEach((v) => io.observe(v));
  }

  // ---------- cota que encolhe (mini escavadeira)
  document.querySelectorAll('.mx-m[data-de]').forEach((m) => {
    const bloco = m.closest('.it'), de = +m.dataset.de, ate = +m.dataset.ate;
    const fmt = (v) => `${v.toFixed(1).replace('.', ',')} m`;
    let raf = 0;
    quandoEnt(bloco, (ent) => {
      cancelAnimationFrame(raf);
      if (!ent || calmo) { m.textContent = fmt(ent ? ate : de); return; }
      const t0 = performance.now() + 350, D = 1600;
      const passo = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / D)), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        m.textContent = fmt(de + (ate - de) * e); if (k < 1) raf = requestAnimationFrame(passo); };
      raf = requestAnimationFrame(passo);
    });
  });

  // ---------- monitor cardíaco (camisa e pistão)
  document.querySelectorAll('.cp-ecg').forEach((box) => {
    const p = box.querySelector('.rastro'); if (!p) return;
    p.style.setProperty('--L', Math.ceil(p.getTotalLength()) + 'px');
  });

  // ---------- medidores de desgaste: o ponteiro vai do normal para o vermelho quando o bloco entra
  document.querySelectorAll('.cp-sintomas').forEach((bloco) => {
    const gs = [...bloco.querySelectorAll('.cp-g')];
    quandoEnt(bloco, (ent) => gs.forEach((g) => {
      const ag = g.querySelector('.ag'), num = g.querySelector('b');
      ag.style.rotate = `${ent ? +g.dataset.ate : +g.dataset.de}deg`;
      if (num) num.textContent = ent ? num.dataset.ruim : num.dataset.bom;
    }));
  });
})();
