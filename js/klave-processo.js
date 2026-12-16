// Klave · como foi feito (04/12/2026): clipes do Omni Flash no hover, player da voz clonada com a fala
// sincronizada (EN + PT + tag de emoção) e as entradas em cascata do sistema visual e do pipeline.
(() => {
  // ---------- clipes: rodam com o mouse em cima (no toque, alterna)
  document.querySelectorAll('.kl-clip').forEach((c) => {
    const v = c.querySelector('video'); if (!v) return;
    const liga = () => { v.preload = 'auto'; v.play().then(() => c.classList.add('on')).catch(() => {}); };
    const desliga = () => { v.pause(); c.classList.remove('on'); };
    c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') liga(); });
    c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') desliga(); });
    c.addEventListener('click', () => (v.paused ? liga() : desliga()));
  });

  // ---------- entrada de cada bloco: o bloco sobe, depois título, texto e conteúdo em cascata;
  // no sistema visual e no pipeline a cascata própria (.on) começa logo depois
  const PECAS = '.kl-cap > *, .kl-clip, .kl-fala, .kl-player, .kl-fluxo, .kl-rasc, .kl-quadros li';   // o 1º bloco e a solução têm entrada própria (css)
  const blocos = document.querySelectorAll('.kl');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('kl-anima');
    blocos.forEach((b) => b.querySelectorAll(PECAS).forEach((el, i) => { el.dataset.e = ''; el.dataset.pe = ''; el.style.setProperty('--i', i); }));
  }
  const vis = new IntersectionObserver((es) => es.forEach((e) => {
    const b = e.target;
    // (16/12) vai e volta: ao sair da tela o bloco desfaz a entrada; ao voltar, entra de novo (como na página do curso)
    if (!e.isIntersecting) { clearTimeout(b._tE); b.classList.remove('ent'); b.querySelectorAll('[data-pe]').forEach((el) => { el.dataset.e = ''; }); return; }
    b.classList.add('ent');
    if (b.matches('.kl-sis, .kl-pipe')) setTimeout(() => b.classList.add('on'), 450);
    clearTimeout(b._tE); b._tE = setTimeout(() => b.querySelectorAll('[data-e]').forEach((el) => el.removeAttribute('data-e')), 2200);   // devolve os hovers originais
  }), { threshold: 0.2 });
  blocos.forEach((el) => vis.observe(el));

  // ---------- motion: os clipes do After Effects tocam sozinhos enquanto o bloco está na tela
  const mo = document.querySelector('.kl-mo');
  if (mo) new IntersectionObserver(([en]) => mo.querySelectorAll('video').forEach((v) => { if (en.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }), { threshold: 0.15 }).observe(mo);

  // ---------- voz clonada
  const box = document.querySelector('[data-kl-voz]'); if (!box) return;
  const raiz = box.dataset.base;
  const audio = new Audio(); audio.preload = 'none'; audio.src = raiz + 'voz.mp3';
  const cv = box.querySelector('.kl-onda'), cx = cv.getContext('2d'), btn = box.querySelector('.kl-play'), tempo = box.querySelector('.kl-tempo');
  const fala = box.querySelector('.kl-fala'), en = box.querySelector('.kl-en'), pt = box.querySelector('.kl-pt'), emo = box.querySelector('.kl-emo');
  const L = JSON.parse(box.querySelector('script[type="application/json"]').textContent);
  let onda = null, dur = 39, atual = -1;
  fetch(raiz + 'onda.json').then((r) => r.json()).then((j) => { onda = j.p; dur = j.dur; desenha(); }).catch(() => {});
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function desenha() {
    const r = cv.getBoundingClientRect(), pr = Math.min(devicePixelRatio, 2);
    if (cv.width !== Math.round(r.width * pr)) { cv.width = Math.round(r.width * pr); cv.height = Math.round(r.height * pr); }
    const W = cv.width, H = cv.height; cx.clearRect(0, 0, W, H); if (!onda) return;
    const n = onda.length, bw = W / n, p = (audio.currentTime || 0) / dur;
    for (let i = 0; i < n; i++) {
      const h = Math.max(2 * pr, onda[i] * H * 0.92), x = i * bw;
      cx.fillStyle = i / n < p ? (getComputedStyle(box).getPropertyValue('--kb').trim() || '#52a6e5') : (getComputedStyle(box).getPropertyValue('--ko').trim() || '#ffffff2e');   // (11/12) cor do tema do bloco
      cx.fillRect(x + bw * 0.2, (H - h) / 2, Math.max(1, bw * 0.6), h);
    }
  }
  function mostra(i) {
    if (i === atual) return; atual = i;
    const l = L[Math.max(0, i)];
    fala.classList.add('troca');
    setTimeout(() => { en.textContent = l[2]; pt.textContent = l[3]; emo.textContent = l[4]; fala.classList.remove('troca'); }, 220);
  }
  const passo = () => {
    const t = audio.currentTime; tempo.textContent = fmt(t);
    let i = L.findIndex((l) => t >= l[0] - 0.05 && t < l[1] + 0.35); if (i < 0) i = atual;
    mostra(i); desenha();
    if (!audio.paused) requestAnimationFrame(passo);
  };
  const icone = (tocando) => { btn.innerHTML = tocando ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>'; btn.setAttribute('aria-label', tocando ? 'Pausar' : 'Ouvir a voz clonada'); };
  btn.addEventListener('click', (e) => { e.stopPropagation(); if (audio.paused) audio.play(); else audio.pause(); });
  audio.addEventListener('play', () => { box.classList.add('toca'); icone(true); requestAnimationFrame(passo); document.querySelectorAll('video').forEach((v) => { if (!v.muted) v.muted = true; }); });
  audio.addEventListener('pause', () => { box.classList.remove('toca'); icone(false); });
  audio.addEventListener('ended', () => { audio.currentTime = 0; atual = -1; mostra(0); desenha(); });
  cv.addEventListener('click', (e) => { e.stopPropagation(); const r = cv.getBoundingClientRect(); audio.currentTime = ((e.clientX - r.left) / r.width) * dur; if (audio.paused) audio.play(); else passo(); });
  addEventListener('resize', desenha);
  icone(false); mostra(0);
})();
