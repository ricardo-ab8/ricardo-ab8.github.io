// Cilindro emborrachado: ao rolar, todo o conteúdo curva como a face de um cilindro (a roda do mouse).
// Blocos perto do centro da tela ficam de frente; os de cima e de baixo inclinam, encolhem e se aproximam do centro.
// A curvatura e um pequeno atraso seguem a velocidade da rolagem numa mola frouxa: ao parar, passa um pouco e assenta.
// Usa as propriedades individuais rotate/scale/translate, que se somam ao transform das animações de entrada.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lenis = window.RS && window.RS.lenis; if (!lenis) return;
  if (matchMedia('(max-width: 760px)').matches) return;   // (17/12 57) celular: rolagem nativa lisa, sem a borracha (atrasava o conteúdo em relação ao dedo)
  const TH = 0.62;                 // meia-abertura do cilindro (rad) na altura da tela
  const MAXV = 0.16;               // curvatura máxima (mesma escala da mola dos cards)
  let blocos = [];
  const temFixo = (el) => [...el.querySelectorAll('*')].some((d) => getComputedStyle(d).position === 'fixed');
  const coletar = () => {
    const c = [...document.querySelectorAll('main [data-rv], footer [data-rv], .cardp, .proj .info > *')]
      .filter((el) => !el.closest('.hero') && !temFixo(el));
    const set = new Set(c);
    blocos = c.filter((el) => { for (let p = el.parentElement; p; p = p.parentElement) if (set.has(p)) return false; return true; })
      .map((el) => ({ el, y: 0, h: 0 }));
    medir();
  };
  const medir = () => {
    const s = lenis.scroll || scrollY;
    for (const b of blocos) {
      const st = b.el.style; const r0 = [st.rotate, st.scale, st.translate]; st.rotate = st.scale = st.translate = '';
      const r = b.el.getBoundingClientRect(); b.y = r.top + s + r.height / 2; b.h = r.height;
      [st.rotate, st.scale, st.translate] = r0; b.r = r0[0]; b.e = r0[1]; b.t = r0[2];
    }
  };
  // mola de 2ª ordem frouxa (borracha)
  let x = 0, v = 0, vel = 0, ligado = false;
  lenis.on('scroll', (e) => { vel = e.velocity || 0; });
  const aplica = (a) => {
    const H = innerHeight, s = lenis.scroll || scrollY, C = Math.min(1, Math.abs(a) / MAXV), R = (H / 2) / TH;
    for (const b of blocos) {
      const n = (b.y - s - H / 2) / (H / 2);
      const st = b.el.style;
      // (16/12) só os blocos que estão na tela (com margem curta); antes ia até quase 2 telas fora, reescrevendo dezenas de blocos invisíveis
      const fora = b.y + b.h / 2 - s < -60 || b.y - b.h / 2 - s > H + 60;
      if (C < 0.002 || fora) { if (b.r) { st.rotate = st.scale = st.translate = ''; b.r = b.e = b.t = ''; } continue; }
      const nn = Math.max(-1.35, Math.min(1.35, n)), phi = nn * TH * C;
      const dy = (R * Math.sin(phi) - R * phi)                 // aproxima do centro, como na superfície do cilindro
        + a / MAXV * 34 * (0.35 + 0.65 * Math.min(1, Math.abs(nn)));   // borracha: as bordas atrasam mais
      const esc = 1 - 0.09 * (1 - Math.cos(phi)) / (1 - Math.cos(TH));
      const r = `x ${(-phi * 57.2958).toFixed(2)}deg`, e = esc.toFixed(4), t = `0 ${dy.toFixed(1)}px`;   // só escreve o que mudou
      if (r !== b.r) st.rotate = b.r = r; if (e !== b.e) st.scale = b.e = e; if (t !== b.t) st.translate = b.t = t;
    }
  };
  let tp = performance.now(), media = 16, lentos = 0, desligado = false;
  const passo = (t) => {
    const dtq = t - tp, T = Math.min(0.05, Math.max(0.001, dtq / 1000)); tp = t;
    // (16/12) qualidade automática: se o aparelho não dá conta (quadros lentos seguidos enquanto rola), o cilindro desliga e a rolagem fica lisa
    if (ligado && dtq < 200) { media += (dtq - media) * 0.08; if (media > 26) lentos++; else lentos = Math.max(0, lentos - 1); }
    if (lentos > 45) { desligado = true; for (const b of blocos) { const st = b.el.style; st.rotate = st.scale = st.translate = ''; } return; }
    vel *= Math.exp(-T * 9);
    const alvo = Math.max(-MAXV, Math.min(MAXV, vel * 0.0035));
    const w = 2 * Math.PI * 1.6, z = 0.36;                     // 1,6 Hz, amortecimento baixo → passa e volta
    v += (w * w * (alvo - x) - 2 * z * w * v) * T; x += v * T;
    const mexendo = Math.abs(x) > 0.0004 || Math.abs(v) > 0.002 || Math.abs(alvo) > 0.0004;
    if (mexendo || ligado) { aplica(x); ligado = mexendo; }
    requestAnimationFrame(passo);
  };
  const iniciar = () => { coletar(); requestAnimationFrame(passo); };
  if (document.readyState === 'complete') iniciar(); else addEventListener('load', iniciar, { once: true });
  addEventListener('resize', () => medir());
  // imagens que carregam depois mudam a altura da página: remede só quando a altura muda de verdade
  // (15/12: antes era a cada 3 s, e cada medida forçava o layout de todos os blocos — um tranco periódico no notebook)
  let altAnt = 0, pend = 0;
  new ResizeObserver(() => { const a = document.documentElement.scrollHeight; if (a === altAnt || pend) return; altAnt = a;
    pend = setTimeout(() => { pend = 0; requestAnimationFrame(medir); }, 250); }).observe(document.body);
})();
