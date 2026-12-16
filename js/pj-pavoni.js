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
  // ---------- (16/12) mini escavadeira: o painel da cota ocupa exatamente o que sobra da primeira tela (aparece inteiro sem rolar)
  const cota = document.querySelector('.it.mx-cota');
  if (cota) {
    const fx = cota.parentElement, desk = matchMedia('(min-width:1000px)');
    const ajusta = () => {
      if (!desk.matches) { cota.style.width = ''; return; }
      const sobra = innerWidth - (cota.getBoundingClientRect().left - fx.getBoundingClientRect().left);
      cota.style.width = Math.round(Math.max(330, Math.min(sobra, innerHeight * 1.1))) + 'px';
    };
    ajusta(); addEventListener('resize', ajusta); addEventListener('load', ajusta);
  }

  // ---------- (16/12) linha do tempo do player: a agulha acompanha o clipe (5,3 s a 22,2 s do vídeo)
  document.querySelectorAll('.mx-motion').forEach((b) => {
    const v = b.querySelector('video'), cab = b.querySelector('.mxm-linha');
    if (!v || !cab) return;
    let raf = 0; const roda = () => { cab.style.setProperty('--t', (5.3 + (v.currentTime || 0)).toFixed(2)); raf = requestAnimationFrame(roda); };
    v.addEventListener('play', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(roda); });
    v.addEventListener('pause', () => cancelAnimationFrame(raf));
  });
  // ---------- (16/12) John Deere: timeline do After numa tela; a agulha segue o monitor e um toque no trecho leva o vídeo até ele
  document.querySelectorAll('.jd-linha').forEach((b) => {
    const v = b.querySelector('.jl-mon video'), tl = b.querySelector('.jl-tl'), tc = b.querySelector('.jl-tc'), cn = b.querySelector('.jl-cena');
    if (!v || !tl) return;
    const clips = [...b.querySelectorAll('.jl-clip')], CEN = [0, 5.45, 7.85, 11.15, 18.5];
    let raf = 0, ult = -1;
    const pinta = () => {
      const t = v.currentTime || 0; tl.style.setProperty('--t', t.toFixed(3));
      const fq = Math.floor(t * 30); tc.textContent = `0:00:${String(Math.floor(fq / 30)).padStart(2, '0')}:${String(fq % 30).padStart(2, '0')}`;
      let c = 0; CEN.forEach((x, i) => { if (t >= x) c = i; });
      if (c !== ult) { ult = c; cn.textContent = `Cena ${c + 1}/5`; }
      clips.forEach((k) => { const a = +k.style.getPropertyValue('--a'), z = +k.style.getPropertyValue('--b'); k.classList.toggle('on', t >= a && t < z); });
    };
    const roda = () => { pinta(); raf = requestAnimationFrame(roda); };
    v.addEventListener('play', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(roda); });
    v.addEventListener('pause', () => { cancelAnimationFrame(raf); pinta(); });
    clips.forEach((k) => k.addEventListener('click', () => { if (!v.duration) return; v.currentTime = Math.min(v.duration - 0.1, +k.dataset.a + 0.05); pinta(); v.play().catch(() => {}); }));
  });
  // ---------- (16/12) JCB: contador de máquina parada (1 s na tela = 1 min parado) enquanto o bloco está na tela
  document.querySelectorAll('.jc-parada').forEach((b) => {
    const el = b.querySelector('.jc-cont'); if (!el) return;
    let seg = 47 * 3600 + 58 * 60, raf = 0, t0 = 0;
    const fmt = (x) => [Math.floor(x / 3600), Math.floor(x / 60) % 60, Math.floor(x) % 60].map((n) => String(n).padStart(2, '0')).join(':');
    const roda = (t) => { if (t0) seg += (t - t0) / 1000 * 60; t0 = t; el.textContent = fmt(seg); raf = requestAnimationFrame(roda); };
    quandoEnt(b, (ent) => { cancelAnimationFrame(raf); t0 = 0; if (ent && !calmo) raf = requestAnimationFrame(roda); });
  });

  // ---------- (16/12) JCB: comparar gravação × vídeo final (arrastar) e trocar o momento pelas abas
  document.querySelectorAll('.jc-antes').forEach((b) => {
    const fig = b.querySelector('.jc-comp'), rg = fig && fig.querySelector('input'), an = fig && fig.querySelector('.jc-an'), de = fig && fig.querySelector('.jc-de');
    if (!fig) return;
    const base = de.getAttribute('src').replace(/depois-\d\.webp.*$/, '');
    rg.addEventListener('input', () => fig.style.setProperty('--x', rg.value + '%'));
    ['pointerdown', 'mousedown', 'touchstart'].forEach((ev) => rg.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
    [1, 2, 3].forEach((i) => { ['antes', 'depois'].forEach((k) => { const im = new Image(); im.src = `${base}${k}-${i}.webp`; }); });
    b.querySelectorAll('.jc-abas button').forEach((bt) => bt.addEventListener('click', () => {
      b.querySelectorAll('.jc-abas button').forEach((x) => x.classList.toggle('on', x === bt));
      const i = bt.dataset.i; an.src = `${base}antes-${i}.webp`; de.src = `${base}depois-${i}.webp`;
    }));
    // ao entrar, a linha passa de um lado para o outro uma vez, mostrando que dá para arrastar
    let feito = false;
    quandoEnt(b, (ent) => { if (!ent || feito || calmo) return; feito = true; const t0 = performance.now();
      const anda = (t) => { const k = Math.min(1, (t - t0) / 1600), x = 50 + Math.sin(k * Math.PI * 2) * 28; fig.style.setProperty('--x', x.toFixed(1) + '%'); rg.value = x; if (k < 1) requestAnimationFrame(anda); };
      requestAnimationFrame(anda); });
  });
})();
