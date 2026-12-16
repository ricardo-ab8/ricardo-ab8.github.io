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
  let W = 0, H = 0, dpr = 1, C = 14, mx = -9999, my = -9999, sx = -9999, sy = -9999, t0 = performance.now(), img = null;
  // (16/12) desenho leve: antes eram milhares de quadradinhos pintados um a um a cada quadro (+ leitura de scrollY que forçava
  // o recálculo da página). Agora o logo em blocos é uma imagem pronta (base); a faixa de luz é um degradê recortado pelos
  // blocos; só os blocos perto do mouse e os que piscam são pintados um a um. Visual igual.
  let base = null, mascara = null, tmp = null, tctx = null, ox = 0, oy = 0, cols = 0, lins = 0, grade = null, piscam = [], rolY = scrollY, claroB = null;
  const claroAgora = () => document.documentElement.classList.contains('claro');
  const corBase = (cl, a) => (cl ? `rgba(20,40,90,${Math.min(1, a * 1.3).toFixed(3)})` : `rgba(160,180,230,${a.toFixed(3)})`);
  const fazBase = () => {   // blocos em repouso, na cor do tema
    claroB = claroAgora(); base.width = cols * C * dpr; base.height = lins * C * dpr;
    const b2 = base.getContext('2d'); b2.setTransform(dpr, 0, 0, dpr, 0, 0); b2.fillStyle = corBase(claroB, A0); const s = C - 4;
    for (let y = 0; y < lins; y++) for (let x = 0; x < cols; x++) if (grade[y * cols + x]) b2.fillRect(x * C, y * C, s, s);
  };
  const monta = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!img) return;
    C = W < 760 ? 10 : 14;
    const lh = Math.min(H * (W < 760 ? 0.6 : 0.92), W * (W < 760 ? 0.9 : 0.8) * img.height / img.width), lw = lh * img.width / img.height;
    ox = (W - lw) / 2; oy = (H - lh) / 2; cols = Math.ceil(lw / C); lins = Math.ceil(lh / C);
    const o = document.createElement('canvas'); o.width = cols; o.height = lins;
    const c2 = o.getContext('2d'); c2.drawImage(img, 0, 0, cols, lins);
    const d = c2.getImageData(0, 0, cols, lins).data; grade = new Array(cols * lins).fill(null); piscam = [];
    for (let y = 0; y < lins; y++) for (let x = 0; x < cols; x++) {
      if (d[(y * cols + x) * 4 + 3] > 110) { const k = { x: ox + x * C, y: oy + y * C, f: Math.random() * 6.283, r: Math.random() }; grade[y * cols + x] = k; if (k.r > 0.985) piscam.push(k); }
    }
    base = base || document.createElement('canvas'); fazBase();
    mascara = mascara || document.createElement('canvas'); mascara.width = base.width; mascara.height = base.height;
    const m2 = mascara.getContext('2d'); m2.setTransform(dpr, 0, 0, dpr, 0, 0); m2.fillStyle = '#fff'; const s = C - 4;
    for (let y = 0; y < lins; y++) for (let x = 0; x < cols; x++) if (grade[y * cols + x]) m2.fillRect(x * C, y * C, s, s);
    tmp = tmp || document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height; tctx = tmp.getContext('2d'); tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  // pinta um bloco "quente" (perto do mouse ou piscando) por cima, do mesmo jeito que antes
  const bloco = (k, y, t, faixa, cl) => {
    const dx = k.x - sx, dy = y - sy, dd = Math.sqrt(dx * dx + dy * dy), R = 240, s = C - 4;
    const perto = dd < R ? (1 - dd / R) ** 2 : 0;
    const pisca = k.r > 0.985 ? Math.max(0, Math.sin(t * 1.3 + k.f)) ** 6 : 0;
    const quente = Math.min(1, perto + pisca * 0.8); if (quente <= 0.02) return;
    const fx = k.x + y * 0.6 - faixa, luzF = Math.abs(fx) < 120 ? (1 - Math.abs(fx) / 120) * 0.5 : 0;
    const a = A0 + A0 * luzF + 0.5 * quente, e = s + 2 * perto;
    ctx.clearRect(k.x - 1.5, y - 1.5, s + 3, s + 3);
    ctx.fillStyle = `rgba(255,${106 + 60 * (1 - quente) | 0},26,${a.toFixed(3)})`;
    ctx.fillRect(k.x - (e - s) / 2, y - (e - s) / 2, e, e);
  };
  const pinta = (now) => {
    const t = (now - t0) / 1000, sc = rolY * 0.18;
    const kk = 1 - Math.exp(-5 * Math.min(0.1, (now - (pinta.ult || now)) / 1000 || 0.0167)); pinta.ult = now;   // mesma velocidade a 30 qps
    sx += (mx - sx) * kk; sy += (my - sy) * kk;
    const cl = claroAgora(); if (cl !== claroB) fazBase();
    ctx.clearRect(0, 0, W, H);
    const faixa = ((t % 9) / 9) * (W + H * 1.2) - H * 0.6, bx = ox, by = oy - sc, bw = cols * C, bh = lins * C;
    if (by > H || by + bh < 0) return;
    ctx.drawImage(base, bx, by, bw, bh);
    // faixa diagonal: alfa extra = A0·luz/(1−A0) por cima da base dá o mesmo total de antes
    const pico = Math.min(1, (cl ? 1.3 : 1) * A0 * 0.5 / (1 - A0)), g = tctx.createLinearGradient((faixa - 120) / 1.36, (faixa - 120) * 0.6 / 1.36, (faixa + 120) / 1.36, (faixa + 120) * 0.6 / 1.36);
    const rgb = cl ? '20,40,90' : '160,180,230';
    g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.5, `rgba(${rgb},${pico.toFixed(4)})`); g.addColorStop(1, `rgba(${rgb},0)`);
    tctx.globalCompositeOperation = 'source-over'; tctx.clearRect(0, 0, W, H); tctx.fillStyle = g; tctx.fillRect(0, 0, W, H);
    tctx.globalCompositeOperation = 'destination-in'; tctx.drawImage(mascara, bx, by, bw, bh); tctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(tmp, 0, 0, W, H);
    // blocos quentes: só a vizinhança do mouse (grade) e os que piscam
    if (sx > -9000) {
      const c0 = Math.max(0, Math.floor((sx - 240 - ox) / C)), c1 = Math.min(cols - 1, Math.ceil((sx + 240 - ox) / C));
      const l0 = Math.max(0, Math.floor((sy + sc - 240 - oy) / C)), l1 = Math.min(lins - 1, Math.ceil((sy + sc + 240 - oy) / C));
      for (let y = l0; y <= l1; y++) for (let x = c0; x <= c1; x++) { const k = grade[y * cols + x]; if (k) bloco(k, k.y - sc, t, faixa, cl); }
    }
    for (const k of piscam) { const y = k.y - sc; if (y > -C && y < H + C) bloco(k, y, t, faixa, cl); }
  };
  let pend = false, vivo = !toque && !calmo;
  let ultQ = 0; const laco = (now) => { pend = false; if (document.hidden) return; if (!vivo || now - ultQ >= 32) { ultQ = now; pinta(now); } if (vivo) agenda(); };   // (16/12) 30 qps: fundo sutil, metade do custo
  const agenda = () => { if (!pend) { pend = true; requestAnimationFrame(laco); } };
  const i = new Image(); i.onload = () => { img = i; monta(); agenda(); }; i.src = raiz + 'assets/img/marca-rs/rab8-branco.svg';
  addEventListener('resize', () => { monta(); agenda(); });
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  addEventListener('scroll', () => { const L = window.RS && window.RS.lenis; rolY = L ? L.animatedScroll : scrollY; if (!vivo) agenda(); }, { passive: true });
  document.addEventListener('visibilitychange', agenda);
  document.addEventListener('rs:luz', agenda);
})();
