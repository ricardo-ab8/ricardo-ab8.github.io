/* Fundo com a marca RAB8 (08/12/2026): o logo do Ricardo, gigante, feito de quadradinhos (eco do desenho em blocos do logo).
   Quase invisível em repouso; acende em laranja perto do mouse, uma faixa de luz passa de tempos em tempos e
   alguns blocos piscam. Sobe devagar com a rolagem (parallax). Canvas 2D, pausa com a aba escondida; no celular fica parado. */
(() => {
  const b = document.body;
  if (b.dataset.marca !== undefined || (b.classList.contains('pg-proj') && !b.classList.contains('cu-pg')) ||   /* (11/12) a página do curso usa este fundo */
      document.getElementById('fundoRab8')) return;
  const raiz = ((document.querySelector('script[src*="js/main.js"]') || { getAttribute: () => 'js/main.js' }).getAttribute('src') || 'js/main.js').split('?')[0].replace('js/main.js', '');
  const cv = document.createElement('canvas'); cv.id = 'fundoRab8'; cv.setAttribute('aria-hidden', 'true');
  (document.getElementById('fundoMarca') || b).insertAdjacentElement('afterbegin', cv);
  const ctx = cv.getContext('2d');
  const A0 = parseFloat(getComputedStyle(b).getPropertyValue('--rab8')) || 0.05;   // (11/12) brilho em repouso; o curso usa mais forte
  const toque = matchMedia('(pointer: coarse)').matches, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, cel = [], C = 14, mx = -9999, my = -9999, sx = -9999, sy = -9999, t0 = performance.now(), img = null;

  const monta = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!img) return;
    C = W < 760 ? 10 : 14;
    // logo centralizado e grande (~92% da altura; no celular, 60% da altura, limitado pela largura)
    const lh = Math.min(H * (W < 760 ? 0.6 : 0.92), W * (W < 760 ? 0.9 : 0.8) * img.height / img.width), lw = lh * img.width / img.height;
    const ox = (W - lw) / 2, oy = (H - lh) / 2;
    const cols = Math.ceil(lw / C), lins = Math.ceil(lh / C);
    const o = document.createElement('canvas'); o.width = cols; o.height = lins;
    const c2 = o.getContext('2d'); c2.drawImage(img, 0, 0, cols, lins);
    const d = c2.getImageData(0, 0, cols, lins).data; cel = [];
    for (let y = 0; y < lins; y++) for (let x = 0; x < cols; x++) {
      const a = d[(y * cols + x) * 4 + 3];
      if (a > 110) cel.push({ x: ox + x * C, y: oy + y * C, f: Math.random() * 6.283, r: Math.random() });
    }
  };
  const pinta = (now) => {
    const t = (now - t0) / 1000, sc = scrollY * 0.18;
    sx += (mx - sx) * 0.08; sy += (my - sy) * 0.08;
    const claro = document.documentElement.classList.contains('claro');
    ctx.clearRect(0, 0, W, H);
    const s = C - 4, R = 240, faixa = ((t % 9) / 9) * (W + H * 1.2) - H * 0.6;   // faixa diagonal a cada 9 s
    for (const k of cel) {
      const y = k.y - sc; if (y < -C || y > H + C) continue;
      const dx = k.x - sx, dy = y - sy, dd = Math.sqrt(dx * dx + dy * dy);
      const perto = dd < R ? (1 - dd / R) ** 2 : 0;
      const fx = k.x + y * 0.6 - faixa, luzF = Math.abs(fx) < 120 ? (1 - Math.abs(fx) / 120) * 0.5 : 0;
      const pisca = k.r > 0.985 ? Math.max(0, Math.sin(t * 1.3 + k.f)) ** 6 : 0;
      const quente = Math.min(1, perto + pisca * 0.8);
      const a = A0 + A0 * luzF + 0.5 * quente;
      const e = s + 2 * perto;
      ctx.fillStyle = quente > 0.02 ? `rgba(255,${106 + 60 * (1 - quente) | 0},26,${a.toFixed(3)})` : (claro ? `rgba(20,40,90,${Math.min(1, a * 1.3).toFixed(3)})` : `rgba(160,180,230,${a.toFixed(3)})`);
      ctx.fillRect(k.x - (e - s) / 2, y - (e - s) / 2, e, e);
    }
  };
  let pend = false, vivo = !toque && !calmo;
  const laco = (now) => { pend = false; if (document.hidden) return; pinta(now); if (vivo) agenda(); };
  const agenda = () => { if (!pend) { pend = true; requestAnimationFrame(laco); } };
  const i = new Image(); i.onload = () => { img = i; monta(); agenda(); }; i.src = raiz + 'assets/img/marca-rs/rab8-branco.svg';
  addEventListener('resize', () => { monta(); agenda(); });
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  addEventListener('scroll', () => { if (!vivo) agenda(); }, { passive: true });
  document.addEventListener('visibilitychange', agenda);
  document.addEventListener('rs:luz', agenda);
})();
