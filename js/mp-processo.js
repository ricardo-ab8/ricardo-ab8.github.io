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
      // (18/12) celular: no som a agulha anda enquanto o bloco passa pela tela (antes já chegava ao fim quando ele entrava)
      const p = calmo ? 1 : (W < 761 && b.classList.contains('mp-som')) ? clamp(0.12 + 0.88 * (H * 0.62 - r.top) / Math.max(200, r.height - H * 0.25)) : deitado ? clamp((W - r.left) / (Math.min(r.width, W) * 0.85 + W * 0.15)) : clamp((H - r.top) / (Math.min(r.height, H) * 0.9));
      // (18/12) celular: cada cartela "fora da paleta" segue a própria posição na tela — começa quando entra por baixo (85%)
      //   e termina perto do topo (25%): dá para ver a queda acontecendo enquanto rola (antes todas caíam juntas, rápido demais)
      if (W < 761 && !calmo && b.classList.contains('mp-cor')) b.querySelectorAll('.mp-par').forEach((par) => {
        const q = clamp((H * 0.85 - par.getBoundingClientRect().top) / (H * 0.6));
        if (Math.abs((par._q || 0) - q) > 0.001) { par._q = q; par.style.setProperty('--q', q.toFixed(4)); } });
      if (Math.abs((b._p || 0) - p) < 0.001) continue;
      b._p = p; b.style.setProperty('--p', p.toFixed(4));
      if (b.classList.contains('mp-cor') && !(W < 761 && !calmo)) b.querySelectorAll('.mp-par').forEach((par, k) => par.style.setProperty('--q', clamp((p - 0.08 - k * 0.12) / 0.62).toFixed(4)));
      if (b.classList.contains('mp-som')) {   // a onda acende até a agulha
        const h = clamp((p - 0.12) / 0.8), n = Math.round(h * ondas.length);
        ondas.forEach((o, j) => { o.style.background = j < n ? (j > n - 4 ? '#ffffff' : '#ff7a30') : ''; });
      }
    }
  };
  requestAnimationFrame(quadro);
  // (11/12) o botão "Início" foi para o projeto.js: agora vale em todas as páginas de projeto

  // ---------- (11/12) estúdio "Do roteiro ao master": uma etapa por vez na tela grande, passando sozinha;
  // mouse em cima de uma etapa mostra ela e pausa; tirou o mouse, segue dali
  const et = document.querySelector('[data-mp-et]');
  if (et) {
    const its = [...et.querySelectorAll('.mp-it')], pals = [...et.querySelectorAll('.mp-pal')], leg = et.querySelector('.mp-leg'), prog = et.querySelector('.mp-prog');
    const DUR = 3600; let k = 0, tm = null, vis = false, pausa = false;
    const mostra = (n) => {
      k = n; its.forEach((b, j) => b.classList.toggle('on', j === n)); pals.forEach((p, j) => p.classList.toggle('on', j === n));
      leg.textContent = its[n].dataset.leg;
      prog.classList.remove('anda'); void prog.offsetWidth; if (vis && !pausa) prog.classList.add('anda');
      clearTimeout(tm); if (vis && !pausa) tm = setTimeout(() => mostra((k + 1) % its.length), DUR);
    };
    prog.style.setProperty('--dur', DUR / 1000 + 's');
    its.forEach((b, j) => {
      b.addEventListener('pointerenter', () => { pausa = true; mostra(j); });
      b.addEventListener('click', (e) => { e.stopPropagation(); pausa = true; mostra(j); });
    });
    et.querySelector('.mp-lista').addEventListener('pointerleave', () => { pausa = false; mostra(k); });
    new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (vis) mostra(k); else { clearTimeout(tm); prog.classList.remove('anda'); } }, { threshold: 0.35 }).observe(et);
  }
})();
