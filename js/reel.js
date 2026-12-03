/* Demo Reel: PLAY ● REEL por cima do vídeo, rótulo que segue o mouse, e clique que abre o reel com som */
(() => {
  const sec = document.getElementById('reel'); if (!sec) return;
  const box = document.getElementById('reelBox'), vid = document.getElementById('reelVid');
  const cur = document.getElementById('cursorReel'), modal = document.getElementById('modalReel'), mv = document.getElementById('modalVid');
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // o vídeo de fundo toca mudo enquanto está na tela
  new IntersectionObserver(([e]) => { if (e.isIntersecting) vid.play().catch(() => {}); else vid.pause(); }, { threshold: 0.05 }).observe(box);
  // as letras de PLAY e REEL entram quando a caixa aparece
  new IntersectionObserver(([e]) => { if (e.isIntersecting) sec.classList.add('viu'); }, { threshold: 0.45 }).observe(box);
  // sem WebGL (ou movimento reduzido) o vídeo aparece direto, sem a gelatina
  setTimeout(() => { if (!window.RS_FITA) sec.classList.add('pronto'); }, 1500);

  // o mouse continua normal (pedido do Ricardo): sem rótulo seguindo

  // mouse no botão play: faixa "Play reel" passa e as letras de PLAY e REEL trocam (aleatório, sempre sincronizado)
  const play = sec.querySelector('.titulo .play');
  if (play) {
    const pl = [...sec.querySelectorAll('.titulo .pl .lt')], rl = [...sec.querySelectorAll('.titulo .rl .lt')];
    let timer = null;
    const sorteio = () => { const n = 1 + Math.floor(Math.random() * 2); for (let q = 0; q < n; q++) { const i = Math.floor(Math.random() * 4); pl[i].classList.toggle('troca'); rl[i].classList.toggle('troca'); } };
    play.addEventListener('pointerenter', () => { sec.classList.add('hover-play'); sorteio(); timer = setInterval(sorteio, 1100); });
    play.addEventListener('pointerleave', () => { sec.classList.remove('hover-play'); clearInterval(timer); [...pl, ...rl].forEach((l) => l.classList.remove('troca')); });
  }

  // clique: reel em tela cheia, com som
  const abrir = () => { modal.hidden = false; requestAnimationFrame(() => modal.classList.add('on')); mv.preload = 'auto'; mv.muted = false; mv.play().catch(() => {}); window.RS && window.RS.lenis && window.RS.lenis.stop(); window.RS_SOM_DUCK && window.RS_SOM_DUCK(true); };
  const fechar = () => { modal.classList.remove('on'); mv.pause(); setTimeout(() => (modal.hidden = true), 500); window.RS && window.RS.lenis && window.RS.lenis.start(); window.RS_SOM_DUCK && window.RS_SOM_DUCK(false); };
  box.addEventListener('click', abrir);
  document.getElementById('fechaReel').addEventListener('click', fechar);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) fechar(); });
})();
