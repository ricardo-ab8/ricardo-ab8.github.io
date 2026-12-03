/* Página de projeto: trilho horizontal (passo 1 - exp(-12·dt)); no fim, continuar rolando enche a barra e abre o próximo projeto */
(() => {
  const tr = document.getElementById('trilho'); if (!tr) return;
  const fx = tr.querySelector('.faixa'), barra = document.querySelector('.prox-barra'), fill = barra && barra.querySelector('i');
  const prox = fx.querySelector('.it.prox');
  const desk = matchMedia('(min-width: 1000px)');
  if (desk.matches && window.RS && window.RS.lenis) { window.RS.lenis.destroy(); window.RS.lenis = null; }
  let alvo = 0, x = 0, max = 0, ant = 0, t0 = performance.now(), arr = null, extra = 0, saindo = false, ultimoEmpurrao = 0;
  const medir = () => { max = Math.max(0, fx.scrollWidth - tr.clientWidth); alvo = Math.min(alvo, max); };
  medir(); addEventListener('resize', medir); new ResizeObserver(medir).observe(fx);
  fx.querySelectorAll('img,video').forEach((m) => m.addEventListener(m.tagName === 'IMG' ? 'load' : 'loadedmetadata', medir));

  // empurrar além do fim enche a barra do próximo projeto
  const empurra = (d) => {
    if (saindo) return;
    const noFim = desk.matches ? alvo >= max - 2 : innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    if (noFim && d > 0) { extra = Math.min(1, extra + d / (desk.matches ? 900 : 600)); ultimoEmpurrao = performance.now(); }
    else if (d < 0) extra = Math.max(0, extra + d / 400);
    if (extra >= 1) sair();
  };
  const mover = (d) => { if (desk.matches) { const antes = alvo; alvo = Math.max(0, Math.min(max, alvo + d)); empurra(d - (alvo - antes)); } };
  addEventListener('wheel', (e) => { const d = e.deltaY + e.deltaX; if (desk.matches) { e.preventDefault(); mover(d); } else empurra(d); }, { passive: false });
  addEventListener('message', (e) => { if (e.origin === location.origin && e.data && typeof e.data.rsRoda === 'number') mover(e.data.rsRoda); });
  addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') mover(innerWidth * 0.4); if (e.key === 'ArrowLeft') mover(-innerWidth * 0.4); });
  tr.addEventListener('pointerdown', (e) => { if (!desk.matches || e.target.closest('video,a,canvas,button')) return; arr = { x: e.clientX, a: alvo }; tr.setPointerCapture(e.pointerId); tr.classList.add('arrastando'); });
  tr.addEventListener('pointermove', (e) => { if (arr) { const n = arr.a - (e.clientX - arr.x) * 1.5; mover(n - alvo); } });
  const solta = () => { arr = null; tr.classList.remove('arrastando'); };
  tr.addEventListener('pointerup', solta); tr.addEventListener('pointercancel', solta);
  // celular: puxar para cima no fim da página
  let ty = null;
  addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', (e) => { if (ty == null || desk.matches) return; const y = e.touches[0].clientY; empurra((ty - y) * 1.4); ty = y; }, { passive: true });

  // vídeos: tocam mudos; um toque liga/desliga o som
  fx.querySelectorAll('.disp-cel,.disp-nav').forEach((f) => {
    const v = f.querySelector('video');
    f.addEventListener('click', () => { v.muted = !v.muted; f.classList.toggle('com-som', !v.muted); if (v.paused) v.play().catch(() => {}); });
    new IntersectionObserver(([en]) => { if (en.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { root: desk.matches ? tr : null, threshold: 0.2 }).observe(f);
  });

  // camadas do processo: separam quando o bloco entra na tela
  fx.querySelectorAll('[data-camadas]').forEach((el) => new IntersectionObserver(([en]) => el.classList.toggle('aberto', en.isIntersecting), { root: desk.matches ? tr : null, threshold: 0.35 }).observe(el));
  // clipes de processo: só tocam quando aparecem
  fx.querySelectorAll('.camadas video,.kit video').forEach((v) => new IntersectionObserver(([en]) => { if (en.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { root: desk.matches ? tr : null }).observe(v));

  // universo da marca: cada peça se move com o mouse numa profundidade diferente (data-z)
  fx.querySelectorAll('[data-par]').forEach((bl) => {
    const us = [...bl.querySelectorAll('[data-z]')];
    bl.addEventListener('pointermove', (e) => { const r = bl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      us.forEach((u) => { const z = +u.dataset.z; u.style.transform = `translate3d(${-x * z}px,${-y * z * 0.6}px,0) rotate(${x * z * 0.05}deg)`; }); });
    bl.addEventListener('pointerleave', () => us.forEach((u) => (u.style.transform = '')));
  });

  function sair() {
    saindo = true; if (fill) fill.style.transform = 'scaleX(1)';
    const img = prox && (prox.dataset.img || prox.querySelector('img').src);
    try { sessionStorage.setItem('rs-zoom', new URL(img, location.href).href); } catch {}
    const r = prox.getBoundingClientRect(), cl = document.createElement('div');
    cl.className = 'zoomcard'; cl.style.cssText = `top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px;border-radius:15px;background-image:url("${img}")`;
    document.body.appendChild(cl);
    cl.animate([{ top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '15px' }, { top: '0px', left: '0px', width: innerWidth + 'px', height: innerHeight + 'px', borderRadius: '0px' }], { duration: 800, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
    setTimeout(() => { location.href = prox.href; }, 780);
  }


  // ---------- bloco de abertura (nome, descrição, ficha): ao rolar para o lado, os blocos saem para a esquerda,
  // um depois do outro (uns atrasados), com fade e um blur leve. Voltando, entram na ordem inversa.
  const info = fx.querySelector('.it.info'), partes = [];
  if (info) {
    const h1 = info.querySelector('h1');
    if (h1) {   // "Kit camisa e pistão" → "Kit camisa / e pistão": o "e" desce; cada linha vira um bloco
      const t = h1.textContent.trim(), m = t.match(/^(.+?)\s+(e|&)\s+(.+)$/i);
      const linhas = m ? [m[1], `${m[2]} ${m[3]}`] : [t];
      h1.setAttribute('aria-label', t); h1.textContent = '';
      linhas.forEach((l) => { const sp = document.createElement('span'); sp.className = 'ln-info'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = l; h1.append(sp); });
    }
    // ordem de saída e atraso (ini) de cada bloco; dist = quanto anda para a esquerda
    const add = (el, ini, dist) => { if (el) partes.push({ el, ini, dist }); };
    // começa no 1º movimento: primeiro o nome (linha a linha), depois os outros textos com um leve atraso entre eles
    info.querySelectorAll('h1 .ln-info').forEach((l, i) => add(l, i * 0.06, 220));
    add(info.querySelector('.eyebrow:not(.dica)'), 0.10, 170);
    add(info.querySelector('.voltar'), 0.13, 140);
    add(info.querySelector('.desc'), 0.17, 190);
    info.querySelectorAll('dl > div').forEach((d, i) => add(d, 0.22 + Math.floor(i / 2) * 0.05 + (i % 2) * 0.03, 170));
    add(info.querySelector('.dica'), 0.30, 140);
  }
  let infoAnt = -1;
  const suave = (q) => q * q * q * (q * (q * 6 - 15) + 10);   // smootherstep
  const someInfo = (xx) => {
    if (!info || !partes.length) return;
    const w = info.offsetWidth || innerWidth * 0.4, prog = Math.max(0, Math.min(1.2, xx / (w * 0.55)));   // tudo some antes de a 1ª cena chegar onde o texto estava
    if (Math.abs(prog - infoAnt) < 0.0005) return; infoAnt = prog;
    for (const pt of partes) {
      const q = Math.max(0, Math.min(1, (prog - pt.ini) / 0.42)), e = suave(q), st = pt.el.style;
      if (e <= 0) { if (st.transform) { st.transform = ''; st.opacity = ''; st.filter = ''; } continue; }
      st.transform = `translateX(${(-pt.dist * e).toFixed(1)}px)`;
      st.opacity = (1 - e).toFixed(3);
      st.filter = e > 0.02 ? `blur(${(e * 3).toFixed(1)}px)` : '';
    }
  };

  const laco = (t) => {
    const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
    if (desk.matches) {
      x += (alvo - x) * (1 - Math.exp(-12 * dt));
      const vel = (x - ant) / Math.max(dt, 0.001); ant = x;
      fx.style.transform = `translate3d(${-x}px,0,0) skewX(${Math.max(-3, Math.min(3, vel * -0.001))}deg)`;
      someInfo(x);
    } else if (fx.style.transform) fx.style.transform = '';
    if (!saindo && performance.now() - ultimoEmpurrao > 700 && extra > 0) extra = Math.max(0, extra - dt * 0.6); // solta: a barra esvazia
    if (fill && !saindo) fill.style.transform = `scaleX(${extra})`;
    if (barra) barra.classList.toggle('on', extra > 0 || (desk.matches ? alvo >= max - 2 && max > 0 : innerHeight + scrollY >= document.documentElement.scrollHeight - 4));
    requestAnimationFrame(laco);
  };
  requestAnimationFrame(laco);
  window.RS_TRILHO = { info: () => ({ alvo: Math.round(alvo), max, extra: +extra.toFixed(2) }) };
})();
