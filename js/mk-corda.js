/* Perfume de carro da Media Portal (08/12/2026): a etiqueta pendurada por uma cordinha com física (Verlet).
   Uma ponta da corda fica presa no retrovisor e acompanha o mesmo deslocamento que o parallax (prof-mk.js) dá ao
   retrovisor na foto (lido do mapa de profundidade); a outra passa pelo furo da etiqueta. A corda dobra e afrouxa,
   mas não estica; a etiqueta é rígida e gira em volta do furo. Mexer o mouse é como o carro acelerar: as etiquetas
   ficam para trás e balançam. Sem movimento reduzido, fica tudo parado na posição de repouso. */
(() => {
  const palco = document.querySelector('.mk-perfume .mk-palco'); if (!palco) return;
  const pend = palco.querySelector('.mk-penduricalho'), box = palco.querySelector('[data-prof]'); if (!pend || !box) return;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CELC = innerWidth < 760;   // (18/12 65) celular: física mais leve (2 passos × 8 ajustes)
  // em cqw (1/100 da largura do quadro): ponto de amarração no retrovisor, comprimento da corda até o furo, escala da etiqueta
  // (08/12 b) uma etiqueta só, no centro (haste do retrovisor), frente e verso girando devagar em volta da corda
  const CFG = [...pend.querySelectorAll('.mk-tag')].slice(0, 1).map((el) => ({ el, ax: 50, ay: 7.5, L: 10, s: 1, f: 1 }));
  const FURO = 1.5, CM = 9.1, N = 10;   // furo a 1.5cqw do topo; centro de massa 9.1cqw abaixo do furo (etiqueta de 21.25cqw)
  const BASE = 2;                       // a etiqueta é desenhada 2× maior e encolhida: fica nítida quando vem para a frente
  const GIRO = (Math.PI * 2) / 18;      // uma volta a cada ~18 s quando ninguém mexe
  const k = 0.022 * (parseFloat(box.dataset.forca) || 1), piv = parseFloat(box.dataset.piv) || 0.45;
  let dAnc = 0.75;   // profundidade do retrovisor (trocada pela lida no mapa)
  const mapa = new Image();
  mapa.onload = () => {
    const c = document.createElement('canvas'); c.width = 160; c.height = 100;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(mapa, 0, 0, 160, 100);
    // um pouco acima da amarração, já dentro do retrovisor (tela → foto: (t-.5)*.95+.5)
    const ty = 7.5 / 62.5 - 0.03, px = Math.round(((0.5 - 0.5) * 0.95 + 0.5) * 159), py = Math.round(((ty - 0.5) * 0.95 + 0.5) * 99);
    dAnc = g.getImageData(px, Math.max(0, py), 1, 1).data[0] / 255;
  };
  mapa.src = box.dataset.prof;

  const cv = document.createElement('canvas'); cv.className = 'mk-corda'; pend.append(cv);
  const ctx = cv.getContext('2d');
  pend.classList.add('com-corda');

  let W = 0, H = 0, cq = 1, cordas = [];
  const monta = () => {
    W = palco.clientWidth; H = palco.clientHeight; cq = W / 100; CFG.forEach((c) => { c.ow = 0; });   // (15/12) largura da etiqueta lida uma vez (ler a cada quadro forçava o layout)
    const dpr = Math.min(devicePixelRatio, innerWidth < 760 ? 1.25 : 1.5); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cordas = CFG.filter((c) => c.el).map((c) => {
      const ax = c.ax * cq, ay = c.ay * cq, seg = (c.L * cq * 1.03) / N;   // 3% de folga: a corda nunca fica reta como um arame
      const p = []; for (let i = 0; i <= N; i++) p.push({ x: ax, y: ay + (c.L * cq * i) / N, ox: ax, oy: ay + (c.L * cq * i) / N, w: i === 0 ? 0 : i === N ? 0.08 : 1 });
      const b = { x: ax, y: p[N].y + CM * cq * c.s, ox: ax, oy: p[N].y + CM * cq * c.s, w: 0.08 };
      return { c, p, b, seg, ax, ay, yaw: 0, w: GIRO };
    });
  };
  monta(); new ResizeObserver(monta).observe(palco);

  const prende = (a, b, d, soEstica) => {
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1e-6;
    if (soEstica && l <= d) return;
    const w = a.w + b.w; if (!w) return;
    const f = (l - d) / l / w; a.x += dx * f * a.w; a.y += dy * f * a.w; b.x -= dx * f * b.w; b.y -= dy * f * b.w;
  };
  let visivel = false; new IntersectionObserver(([en]) => { visivel = en.isIntersecting; }).observe(palco);
  // (08/12 c) o mouse só mexe na etiqueta quando está em cima deste quadro; fora dele, só o giro e o balanço suaves
  let dentro = false;
  palco.addEventListener('pointerenter', () => { dentro = true; }); palco.addEventListener('pointerleave', () => { dentro = false; });
  let mAnt = [0, 0], vAnt = [0, 0], tAnt = 0;
  // (08/12 d) clique = "pegar para ver": a etiqueta vem para a frente, parada e meio torta, o fundo desfoca;
  // "Virar" (ou clicar nela) mostra o outro lado; clicar fora, no ✕ ou Esc devolve ao retrovisor
  let vendo = false, vp = 0, z = 1, zm = 1, yawAlvo = 0, inc = [0, 0], incM = [0, 0];
  const ctl = document.createElement('div'); ctl.className = 'mk-ver-ctl';
  ctl.innerHTML = '<button type="button" class="vira" aria-label="Virar">↻<span> Virar</span></button><button type="button" class="zm-mais" aria-label="Aproximar">+</button><button type="button" class="zm-menos" aria-label="Afastar">−</button><button type="button" class="fecha" aria-label="Fechar">✕</button>';
  const dica = document.createElement('div'); dica.className = 'mk-dica'; dica.textContent = matchMedia('(pointer: coarse)').matches ? 'Toque para ver de perto' : 'Clique para ver de perto';
  pend.append(ctl, dica);
  const perto = (y, base) => base + Math.round((y - base) / (Math.PI * 2)) * Math.PI * 2;   // o lado pedido, pelo caminho mais curto
  const abre = () => { const r = cordas[0]; if (!r || vendo) return; vendo = true; yawAlvo = perto(r.yaw, 0); palco.classList.add('vendo'); palco.setAttribute('data-lenis-prevent-wheel', ''); };
  const fecha = () => { if (!vendo) return; vendo = false; z = 1; palco.classList.remove('vendo'); palco.removeAttribute('data-lenis-prevent-wheel'); };
  const vira = () => { yawAlvo += Math.PI; };
  // sacudir o mouse de um lado para o outro (3 viradas rápidas de direção em 0.7 s) também vira a peça
  let sx = null, sd = 0, sv = [], sFim = 0;
  const sacode = (e, aberto, vira) => {
    if (!aberto) { sx = null; return; }
    if (sx !== null) { const dx = e.clientX - sx, d = Math.sign(dx);
      if (Math.abs(dx) > 6 && d && d !== sd) { const t = performance.now(); sv = sv.filter((x) => t - x < 700); sv.push(t); sd = d;
        if (sv.length >= 3 && t - sFim > 900) { sv = []; sFim = t; vira(); } } }
    sx = e.clientX;
  };

  palco.addEventListener('click', (e) => {
    if (e.target.closest('.vira')) return vira();
    if (e.target.closest('.fecha')) return fecha();
    if (e.target.closest('.zm-mais,.zm-menos')) return;
    if (!vendo) return abre();
    if (e.target.closest('.mk-tag')) return vira();
    fecha();
  });

  // (17/12 g) celular: zoom com os botões + / − e com a pinça (dois dedos) na peça aberta
  {
    const ZMAX = 3, mais = ctl.querySelector('.zm-mais'), menos = ctl.querySelector('.zm-menos');
    const poe = (v) => { z = Math.min(ZMAX, Math.max(1, v));  };
    mais && mais.addEventListener('click', (e) => { e.stopPropagation(); poe(z * 1.4); });
    menos && menos.addEventListener('click', (e) => { e.stopPropagation(); poe(z / 1.4); });
    let d0 = 0, z0 = 1; const dist = (ts) => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
    palco.addEventListener('touchstart', (e) => { if (vendo && e.touches.length === 2) { d0 = dist(e.touches); z0 = z; } }, { passive: true });
    palco.addEventListener('touchmove', (e) => { if (!vendo) return; if (e.touches.length === 2 && d0) { e.preventDefault(); poe(z0 * dist(e.touches) / d0); } else if (z > 1.02) e.preventDefault(); }, { passive: false });
    palco.addEventListener('touchend', (e) => { if (e.touches.length < 2) d0 = 0; }, { passive: true });
  }
  // Esc/Backspace com a etiqueta na mão só a devolve (não aciona o Voltar da página)
  addEventListener('keydown', (e) => { if (vendo && (e.key === 'Escape' || e.key === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); fecha(); } }, true);
  // rodinha com a etiqueta na mão = zoom suave (1× a 2.2×), sem rolar a página
  palco.addEventListener('wheel', (e) => { if (!vendo) return; e.preventDefault(); e.stopPropagation();
    z = Math.min(2.2, Math.max(1, z * Math.exp(-e.deltaY * 0.0012))); }, { passive: false });
  palco.addEventListener('pointermove', (e) => { sacode(e, vendo, vira); const b = palco.getBoundingClientRect(); inc = [((e.clientX - b.left) / b.width - 0.5) * 2, ((e.clientY - b.top) / b.height - 0.5) * 2]; });
  const quadro = (t) => {
    requestAnimationFrame(quadro);
    if (!visivel || !cordas.length) return;
    const dtq = Math.min(0.05, tAnt ? (t - tAnt) / 1000 : 1 / 60); tAnt = t;
    const st = palco.style, m = box.rsM ? box.rsM().slice() : [parseFloat(st.getPropertyValue('--mx')) || 0, parseFloat(st.getPropertyValue('--my')) || 0];   // (18/12 65) direto do prof-mk
    // o retrovisor na foto anda (mx, .6·my)·(d-piv)·k/.95 da largura/altura (mesma conta do shader)
    // (15/12) com as camadas NB3 o prof-mk.js diz quanto o retrovisor andou (a frente anda pela própria profundidade)
    const r0 = cordas[0], desl = box.rsDesl && box.classList.contains('nb3-ok') ? box.rsDesl(r0.ax / W, r0.ay / H - 0.03) : [m[0] * (dAnc - piv) * k / 0.95 * W, 0.6 * m[1] * (dAnc - piv) * k / 0.95 * H];
    // "aceleração do carro" vinda do mouse: as etiquetas ficam para trás
    const v = [(m[0] - mAnt[0]) / dtq, (m[1] - mAnt[1]) / dtq]; mAnt = m;
    if (!dentro || vendo) { v[0] = 0; v[1] = 0; }
    const lim = (x) => Math.max(-1.2, Math.min(1.2, x));   // (10/12) balanço leve: o empurrão do mouse tem teto
    vAnt = [vAnt[0] + (lim(v[0]) - vAnt[0]) * 0.15, vAnt[1] + (lim(v[1]) - vAnt[1]) * 0.15];
    const g = 1500 * cq / 6.93, sub = CELC ? 2 : 3, dt = dtq / sub;
    const vento = calmo ? 0 : (Math.sin(t / 1900) * 0.012 + Math.sin(t / 830) * 0.004) * g;
    for (const r of cordas) {
      const fx = calmo ? 0 : (-vAnt[0] * 0.06 * W * r.c.f + vento * r.c.f), fy = calmo ? 0 : -vAnt[1] * 0.006 * H;
      for (let s = 0; s < sub; s++) {
        const pts = [...r.p, r.b];
        for (const q of pts) {
          if (!q.w) continue;
          const vx = (q.x - q.ox) * 0.994, vy = (q.y - q.oy) * 0.994; q.ox = q.x; q.oy = q.y;
          const leve = q.w === 1 ? 0.6 : 1;   // a corda sente menos o empurrão que a etiqueta
          q.x += vx + fx * leve * dt * dt; q.y += vy + (g + fy * leve) * dt * dt;
        }
        r.p[0].x = r.ax + desl[0]; r.p[0].y = r.ay + desl[1];
        for (let it = 0; it < (CELC ? 8 : 14); it++) {
          for (let i = 0; i < N; i++) prende(r.p[i], r.p[i + 1], r.seg, true);
          prende(r.p[N], r.b, CM * cq * r.c.s, false);
          r.p[0].x = r.ax + desl[0]; r.p[0].y = r.ay + desl[1];
        }
      }
      // etiqueta: o furo vai na ponta da corda e ela gira para o lado do centro de massa
      const h = r.p[N], ang = Math.atan2(r.b.x - h.x, r.b.y - h.y);
      // giro em volta da corda: volta devagar ao ritmo base; o mouse dá um empurrão (como a corda torcendo)
      if (!calmo && !vendo) { r.w += (-vAnt[0] * 0.15 - vento / g * 0.2) * dtq; r.w += (GIRO - r.w) * Math.min(1, dtq * 0.5); r.yaw += r.w * dtq; }
      // mistura entre "pendurado" (física) e "na mão" (centro, maior, torto, segue um pouco o mouse)
      vp += ((vendo ? 1 : 0) - vp) * (1 - Math.exp(-dtq * 5));
      if (vendo) r.yaw += (yawAlvo - r.yaw) * (1 - Math.exp(-dtq * 6)); else if (vp < 0.02) yawAlvo = r.yaw;
      incM = [incM[0] + (inc[0] - incM[0]) * 0.06, incM[1] + (inc[1] - incM[1]) * 0.06];
      zm += (z - zm) * (1 - Math.exp(-dtq * 7));
      const e = vp * vp * (3 - 2 * vp), L = (a, b) => a + (b - a) * e, a = e / zm;
      const esc = Math.min(2.1, (H * 0.7) / (21.25 * cq)) * zm, hx = W / 2 - incM[0] * (zm - 1) * 20 * cq, hy = H * 0.44 - incM[1] * (zm - 1) * 18 * cq - (21.25 / 2 - FURO) * cq * esc;
      const x = L(h.x, hx), y = L(h.y, hy), rz = L(-ang * 180 / Math.PI, (-5 + incM[0] * 2) / zm), sc = L(r.c.s, esc);
      const ry = r.yaw * 180 / Math.PI + a * (12 + incM[0] * 10), rx = a * (7 - incM[1] * 8);
      const cs2 = Math.cos(r.yaw); r.cos = cs2;
      { const sv = ((1 - Math.abs(cs2)) * 0.45 * (1 - e)).toFixed(2); if (sv !== r.sv) { r.sv = sv; r.c.el.style.setProperty('--sombra', sv); } }   // (18/12 65) só quando muda
      r.c.el.style.transform = `translate(${(x - (r.c.ow || (r.c.ow = r.c.el.offsetWidth)) / 2).toFixed(2)}px,${(y - FURO * BASE * cq).toFixed(2)}px) rotate(${rz.toFixed(2)}deg) perspective(${(90 * cq).toFixed(0)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(sc / BASE).toFixed(4)})`;
    }
    // cordinhas: curva suave pelos pontos, escura com um brilho fino, nó no retrovisor e laço no furo
    ctx.clearRect(0, 0, W, H);
    const lw = Math.max(1.1, cq * 0.22);
    for (const r of cordas) {
      const p = r.p, tr = () => { ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
        for (let i = 1; i < N; i++) ctx.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
        ctx.lineTo(p[N].x, p[N].y); };
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      tr(); ctx.strokeStyle = '#141414'; ctx.lineWidth = lw; ctx.stroke();
      ctx.save(); ctx.translate(-lw * 0.18, 0); tr(); ctx.strokeStyle = 'rgba(255,214,170,.35)'; ctx.lineWidth = lw * 0.35; ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#101010'; ctx.beginPath(); ctx.ellipse(p[0].x, p[0].y + lw * 0.3, lw * 1.5, lw * 1.1, 0, 0, Math.PI * 2); ctx.fill();
      const h = p[N], ang = Math.atan2(r.b.x - h.x, r.b.y - h.y);
      ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(-ang);
      ctx.strokeStyle = '#141414'; ctx.lineWidth = lw * 0.9; ctx.beginPath(); ctx.ellipse(0, -cq * 0.6 * r.c.s, cq * 0.42 * r.c.s * Math.max(0.25, Math.abs(r.cos || 1)), cq * 1.1 * r.c.s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  };
  requestAnimationFrame(quadro);
})();
