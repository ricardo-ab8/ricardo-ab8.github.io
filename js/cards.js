/* Cards de trabalho: zoom com mola no hover, letras que rolam, e clique que cresce até cobrir a tela */
(() => {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ponteiroFino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cards = [...document.querySelectorAll('a.cardp')];
  if (!cards.length) return;

  // ---------- o nome fica sempre visível; a seta aparece só no card apontado (CSS .cardp:hover h3::before)
  if (reduz) return;

  // ---------- mola de 2ª ordem (SecondOrderDynamics: frequência f, amortecimento z, resposta r)
  class Mola {
    constructor(f, z, r, x0) { this.k1 = z / (Math.PI * f); this.k2 = 1 / ((2 * Math.PI * f) ** 2); this.k3 = (r * z) / (2 * Math.PI * f); this.xp = x0; this.y = x0; this.yd = 0; }
    passo(T, x) { const xd = (x - this.xp) / T; this.xp = x; const k2 = Math.max(this.k2, (T * T) / 2 + (T * this.k1) / 2, T * this.k1); this.y += T * this.yd; this.yd += (T * (x + this.k3 * xd - this.y - this.k1 * this.yd)) / k2; return this.y; }
  }

  if (ponteiroFino) {
    const estado = cards.map((a) => ({ a, img: a.querySelector('.img img'), zoom: new Mola(1.6, 0.9, 0.4, 1), px: new Mola(2.5, 0.5, 2, 0), py: new Mola(2.5, 0.5, 2, 0), alvo: 1, mx: 0, my: 0 }));
    estado.forEach((s) => {
      s.a.addEventListener('pointerenter', () => { s.alvo = 1.04; });
      s.a.addEventListener('pointerleave', () => { s.alvo = 1; s.mx = 0; s.my = 0; });
      s.a.addEventListener('pointermove', (e) => { const b = s.a.querySelector('.img').getBoundingClientRect(); s.mx = ((e.clientX - b.left) / b.width - 0.5) * -14; s.my = ((e.clientY - b.top) / b.height - 0.5) * -14; });
    });
    let t0 = performance.now();
    const laco = (t) => {
      const T = Math.min(0.05, Math.max(0.001, (t - t0) / 1000)); t0 = t;
      for (const s of estado) {
        const z = s.zoom.passo(T, s.alvo), x = s.px.passo(T, s.mx), y = s.py.passo(T, s.my);
        if (Math.abs(z - 1) > 0.0005 || Math.abs(x) > 0.05 || Math.abs(y) > 0.05) s.img.style.transform = `translate3d(${x}px,${y}px,0) scale(${z})`;
        else if (s.img.style.transform) s.img.style.transform = '';
      }
      requestAnimationFrame(laco);
    };
    requestAnimationFrame(laco);
  }


  // ---------- v2: título grande com letras que rolam, tags com efeito de escrita, entrada do centro para as laterais e gelatina no scroll
  const SIMB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>';
  const sorteia = () => SIMB[(Math.random() * SIMB.length) | 0];
  // escrita: as letras chegam da esquerda para a direita; à frente de cada letra certa correm letras aleatórias até formar o texto
  const escrever = (el) => {
    const final = el.dataset.final || (el.dataset.final = el.textContent.trim());
    el.setAttribute('aria-label', final);
    const n = final.length, t0 = performance.now(), passo = 22, rastro = 7; let id = ++el._escrita || (el._escrita = 1);
    id = el._escrita;
    const quadro = (t) => {
      if (id !== el._escrita) return;
      const pos = (t - t0) / passo; let out = '';
      for (let i = 0; i < n; i++) {
        const ch = final[i];
        if (i < pos - rastro) out += ch;                       // já resolvida
        else if (i < pos) out += /[\s·.,]/.test(ch) ? ch : sorteia();   // embaralhando
        else break;                                            // ainda não chegou
      }
      el.textContent = out;
      if (pos - rastro < n) requestAnimationFrame(quadro); else el.textContent = final;
    };
    requestAnimationFrame(quadro);
  };
  cards.forEach((a) => {
    const tg = a.querySelector('.tags');
    if (tg) tg.dataset.final = tg.textContent.trim();   // o hover não reescreve: só a seta empurra o nome
    // foco automático: ao apontar, a imagem perde o foco por um instante e volta nítida (como câmera focando)
    const foto = a.querySelector('.img img');
    if (foto) a.addEventListener('pointerenter', () => foto.animate([{ filter: 'blur(0px)' }, { filter: 'blur(7px)', offset: 0.22 }, { filter: 'blur(2px)', offset: 0.6 }, { filter: 'blur(0px)' }], { duration: 750, easing: 'ease-out' }));
  });
  // entrada (vai e volta): do centro para as laterais; as tags se escrevem quando o card aparece
  const vis = new IntersectionObserver((es) => es.forEach((en) => {
    const a = en.target, tg = a.querySelector('.tags');
    if (en.isIntersecting && !a.classList.contains('vis')) a.classList.add('vis');
  }), { rootMargin: '0px 0px 12% 0px' });   // começa um pouco antes de o card entrar na tela
  cards.forEach((a) => { a.removeAttribute('data-rv'); vis.observe(a); });
  // a entrada só se repete depois que a seção inteira de trabalhos saiu da tela (rolar dentro dela não reinicia)
  const grades = new Set(cards.map((a) => a.closest('section') || a.parentElement));
  const saida = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) return;
    cards.filter((a) => en.target.contains(a) && a.classList.contains('vis')).forEach((a) => {
      a.classList.toggle('vis', false); const tg = a.querySelector('.tags'); if (tg) tg._escrita = (tg._escrita || 0) + 1;
    });
  }));
  grades.forEach((g) => saida.observe(g));
  // textos do card (tags + nome): entram sempre que o nome aparece na rolagem e zeram quando ele sai de vista
  const textos = new IntersectionObserver((es) => es.forEach((en) => {
    const a = en.target.closest('a.cardp'), tg = a.querySelector('.tags');
    if (en.isIntersecting && !a.classList.contains('txt')) { a.classList.add('txt'); if (tg) { tg.textContent = ''; setTimeout(() => escrever(tg), 120); } }
    else if (!en.isIntersecting && a.classList.contains('txt')) { a.classList.remove('txt'); if (tg) { tg._escrita = (tg._escrita || 0) + 1; tg.textContent = ''; } }
  }), { rootMargin: '0px 0px -6% 0px' });
  cards.forEach((a) => { const h = a.querySelector('h3'); if (h) textos.observe(h); });

  // entrada em par + cilindro no scroll, numa mola por card:
  //  - abrir: os dois cards lado a lado nascem colados na linha entre eles; o da esquerda estica para a esquerda,
  //    o da direita para a direita (borracha: passa um pouco e assenta). Em uma coluna, abre do centro.
  //  - scroll: a imagem curva como a face de um cilindro (a roda do mouse): o meio fica perto, as bordas de cima
  //    e de baixo comprimem e escurecem; inclina um pouco no sentido da rolagem e volta ao parar
  const lenis = window.RS && window.RS.lenis;
  // mapa de deslocamento do cilindro (canal G): tela y → imagem v = asin(y·sen θ)/θ
  const TH = 1.15, N = 256, mapa = document.createElement('canvas'); mapa.width = 2; mapa.height = N;
  const cx = mapa.getContext('2d'), dados = cx.createImageData(2, N); let maxd = 0; const ds = [];
  for (let j = 0; j < N; j++) { const y = (j + 0.5) / N * 2 - 1, v = Math.asin(y * Math.sin(TH)) / TH, d = v - y; ds.push(d); maxd = Math.max(maxd, Math.abs(d)); }
  ds.forEach((d, j) => { for (let i = 0; i < 2; i++) { const k = (j * 2 + i) * 4; dados.data[k] = 128; dados.data[k + 1] = Math.round(128 + 127 * d / maxd); dados.data[k + 2] = 128; dados.data[k + 3] = 255; } });
  cx.putImageData(dados, 0, 0); const URLmapa = mapa.toDataURL();
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
  document.body.appendChild(svg);
  const geleia = cards.map((a, i) => {
    const f = document.createElementNS(NS, 'filter'); f.id = 'rs-cil-' + i;
    f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('primitiveUnits', 'userSpaceOnUse'); f.setAttribute('color-interpolation-filters', 'sRGB');
    const im = document.createElementNS(NS, 'feImage'); im.setAttribute('href', URLmapa); im.setAttribute('preserveAspectRatio', 'none'); im.setAttribute('result', 'm');
    const dm = document.createElementNS(NS, 'feDisplacementMap'); dm.setAttribute('in', 'SourceGraphic'); dm.setAttribute('in2', 'm'); dm.setAttribute('xChannelSelector', 'R'); dm.setAttribute('yChannelSelector', 'G'); dm.setAttribute('scale', '0');
    f.append(im, dm); svg.appendChild(f);
    return { a, el: a.querySelector('.img'), f, im, dm, m: new Mola(1.9 + (i % 2) * 0.35, 0.42, 0, 0), ab: new Mola(1.5, 0.55, 0, 0.6), lado: 0, w: 0, h: 0 };
  });
  const medir = () => geleia.forEach((g) => {
    const pai = g.a.parentElement.getBoundingClientRect(), r = g.a.getBoundingClientRect();
    g.lado = r.width > pai.width * 0.7 ? 0 : (r.left + r.width / 2 < pai.left + pai.width / 2 ? -1 : 1);   // -1 esquerda, 1 direita, 0 coluna única
    if (!g.el) return; g.w = g.el.offsetWidth; g.h = g.el.offsetHeight;
    for (const [n, v] of [['x', 0], ['y', 0], ['width', g.w], ['height', g.h]]) { g.f.setAttribute(n, v); g.im.setAttribute(n, v); }
  });
  medir(); addEventListener('resize', medir);
  let vel = 0; if (lenis) lenis.on('scroll', (e) => { vel = e.velocity || 0; });
  let tp = performance.now();
  const gel = (t) => {
    const T = Math.min(0.05, Math.max(0.001, (t - tp) / 1000)); tp = t;
    vel *= Math.exp(-T * 9);
    const alvo = Math.max(-0.16, Math.min(0.16, vel * 0.0035));
    for (const g of geleia) {
      if (!g.el) continue;
      const o = Math.max(0, g.ab.passo(T, g.a.classList.contains('vis') ? 1 : 0.6)), fino = Math.max(0, 1 - o);   // fora da tela fica em 60%: a entrada é só a finalização
      const a = g.m.passo(T, alvo), A = Math.min(1, Math.abs(a) / 0.16), w = g.w || g.el.offsetWidth;
      const sx = Math.max(0.002, o), sy = 1 + fino * 0.06;
      const tx = -g.lado * w * (1 - sx) / 2;                     // mantém a borda interna (a do meio) parada
      g.el.style.transform = `perspective(1400px) translateX(${tx.toFixed(1)}px) rotateX(${(-a * 14).toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
      g.el.style.borderRadius = `${(15 + fino * 40).toFixed(1)}px / ${(15 + fino * 20).toFixed(1)}px`;
      g.el.style.opacity = Math.min(1, 0.35 + o * 0.65 / 0.85).toFixed(3);
      // curvatura do cilindro: só liga o filtro quando há movimento
      if (A > 0.01) { g.dm.setAttribute('scale', (maxd * g.h * A).toFixed(2)); g.el.style.filter = `url(#${g.f.id})`; g.el.style.setProperty('--cil', A.toFixed(3)); }
      else if (g.el.style.filter) { g.el.style.filter = ''; g.el.style.setProperty('--cil', '0'); }
    }
    requestAnimationFrame(gel);
  };
  requestAnimationFrame(gel);

  // ---------- clique (IDA): zoom de câmera na página inteira. A página toda cresce em direção ao card clicado,
  // entortando para o lado do card vizinho e com um pouco de blur, até o card encher a tela; no fim, preto rápido
  // e a página do projeto abre saindo do preto.
  const ease = 'cubic-bezier(.7,0,.25,1)';
  cards.forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); e.stopPropagation();
    const img = a.querySelector('.img img'), r = img.parentElement.getBoundingClientRect();
    const src = img.currentSrc || img.src, dur = 900;
    const pai = a.parentElement.getBoundingClientRect(), lado = r.left + r.width / 2 < pai.left + pai.width / 2 ? 1 : -1;
    const rot = 6 * lado;                                        // card da esquerda tomba para a direita (e vice-versa)
    const palco = document.querySelector('main') || document.body, mr = palco.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const S = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.15;
    const dx = innerWidth / 2 - cx, dy = innerHeight / 2 - cy;
    const lenis = window.RS && window.RS.lenis; if (lenis) lenis.stop();
    document.documentElement.style.overflow = 'hidden';
    palco.style.transformOrigin = `${(cx - mr.left).toFixed(1)}px ${(cy - mr.top).toFixed(1)}px`;
    palco.style.willChange = 'transform, filter';
    palco.animate([
      { transform: 'translate(0px,0px) rotate(0deg) scale(1)', filter: 'blur(0px)' },
      { transform: `translate(${(dx * 0.35).toFixed(1)}px,${(dy * 0.35).toFixed(1)}px) rotate(${rot * 0.3}deg) scale(${(1 + (S - 1) * 0.18).toFixed(3)})`, filter: 'blur(0.5px)', offset: 0.45 },
      { transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${rot}deg) scale(${S.toFixed(3)})`, filter: 'blur(6px)' }], { duration: dur, easing: ease, fill: 'forwards' });
    // o que fica fixo por cima (cabeçalho, fita) some junto
    document.querySelectorAll('.hdr, .gl-fita, .menu, .prox-barra').forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * 0.5, easing: 'ease-in', fill: 'forwards' }));
    const veu = document.createElement('div'); veu.className = 'veu-volta'; veu.style.opacity = '0'; document.body.append(veu);
    veu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: dur - 230, easing: 'ease-in', fill: 'forwards' });
    try {
      sessionStorage.setItem('rs-zoom', src); sessionStorage.setItem('rs-zoom-rot', String(rot));
      // pilha de origens (uma por página aberta): o Voltar de cada página sabe exatamente para onde e para qual card volta
      try { const aqui = location.href.split('#')[0], dest = new URL(a.href, location.href).href.split('#')[0];
        let pil = JSON.parse(sessionStorage.getItem('rs-origens') || '[]').filter((o) => o.dest !== dest && o.url !== dest);
        pil.push({ url: aqui, dest, y: scrollY, card: a.getAttribute('href'), img: src, rot }); sessionStorage.setItem('rs-origens', JSON.stringify(pil.slice(-12))); } catch {}
    } catch {}
    setTimeout(() => { location.href = a.href; }, dur + 10);
  }));
  // a volta (main.js) encaixa a imagem de novo no card: o card já fica aberto, sem a entrada de borracha
  window.RS_CARDS = { abrir: (a) => { const g = geleia.find((x) => x.a === a); if (g) { a.classList.add('vis'); g.ab.y = 1; g.ab.xp = 1; g.ab.yd = 0; } } };
})();

// página restaurada do cache do navegador ainda com a transição na tela → recarrega limpa
addEventListener('pageshow', (e) => { if (e.persisted && document.querySelector('.veu-volta')) location.reload(); });
