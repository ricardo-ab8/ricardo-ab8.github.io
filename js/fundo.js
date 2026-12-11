// fundo da home com a marca (03/12): duas luzes de estúdio (laranja e âmbar), um facho de projetor,
// o monograma "RS" vazado ao fundo, cantos de visor de câmera e grão de filme. Só CSS + 2 variáveis:
// a luz laranja segue o mouse devagar e o monograma anda com o scroll (parallax). Sem WebGL, leve no celular.
(() => {
  const el = document.getElementById('fundoMarca'); if (!el) return;
  const toque = matchMedia('(pointer: coarse)').matches, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mx = 0.72, my = 0.3, x = mx, y = my, pend = false;
  const pinta = () => {
    pend = false;
    x += (mx - x) * 0.06; y += (my - y) * 0.06;
    el.style.setProperty('--mx', (x * 100).toFixed(2) + '%'); el.style.setProperty('--my', (y * 100).toFixed(2) + '%');
    el.style.setProperty('--sc', String(Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))));
    if (Math.abs(mx - x) + Math.abs(my - y) > 0.001) agenda();
  };
  const agenda = () => { if (!pend) { pend = true; requestAnimationFrame(pinta); } };
  // (03/12) a luz agora é fixa: não segue mais o mouse. (04/12) e o monograma saiu: nada muda no scroll,
  // então não reescreve as variáveis a cada quadro (isso recalculava o fundo inteiro e pesava a rolagem)
  agenda();
})();
