/* Parallax 3D dos mockups de impressos da Media Portal.
   (15/12/2026 v2) Igual aos cards da Pavoni: camadas do Nano Banana 3 (etapa7/mp_nb3.py → impressos/nb3/mk-<n>-*.webp).
   O objeto principal (estande, roll-ups, flyers, retrovisor e painel) anda pela própria profundidade e cobre o fundo limpo,
   que anda pela profundidade dele; nada estica. Uma luz discreta segue o mouse só no objeto da frente.
   Sem o mouse em cima, a cena respira devagar sozinha (30 quadros/s). Sem as camadas, usa o mapa de profundidade antigo.
   Leve no notebook: cada mockup só carrega quando chega perto da tela, um de cada vez, decodificado fora da linha principal
   e com uma textura enviada por quadro; o laço para fora da tela e quando a cena está parada. Sem WebGL, fica a foto parada. */
(() => {
  const els = [...document.querySelectorAll('[data-prof]')];
  if (!els.length) return;
  // (18/12 65) celular: volta o WebGL das camadas de profundidade (como na Pavoni), guiado pela rolagem e pelo giroscópio.
  //   O que travava era o laço antigo do celular gravando --mx/--my no palco a cada quadro (recalculava o estilo de tudo dentro).
  //   Agora no celular nada de estilo é gravado por quadro: só o desenho na tela 3D.
  const CEL = document.documentElement.classList.contains('rs-cel') || innerWidth < 760;
  let ultRol = 0; if (CEL) addEventListener('scroll', () => { ultRol = performance.now(); }, { passive: true });
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fraco = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}';
  // camadas NB3 (mesma conta do cards.js, sem o desfoque de foco nem o clique)
  const FS_NB = `precision mediump float;varying vec2 u;uniform sampler2D cor,fundo,mp,luz,glo;uniform vec2 m,sc,lp;uniform float pv,ai,li,kf,fo,bo;
    vec3 bl3(sampler2D s,vec2 t,float r){vec3 c=texture2D(s,t).rgb;if(r<.0004)return c;float w=1.;for(int i=0;i<16;i++){float fi=float(i);float an=fi*2.39996;vec2 o=vec2(cos(an),sin(an)*ai)*sqrt((fi+.5)/16.)*r;c+=texture2D(s,clamp(t+o,.001,.999)).rgb;w+=1.;}return c/w;}
    void main(){vec2 q=(u-.5)*sc*.95+.5;
      vec2 mm=m*(1.-.35*abs(m)); mm.y*=mm.y>0.?.55:.3; vec2 d=mm*.024*kf;
      float hb=texture2D(mp,q).g-pv; vec2 tb=clamp(q+d*hb/(1.+1.5*abs(hb)),.001,.999);
      vec2 tf=q; for(int i=0;i<5;i++){float hh=texture2D(mp,tf).r-pv;hh=hh/(1.+1.5*abs(hh));tf=q+d*hh;} tf=clamp(tf,.001,.999);
      float a=texture2D(mp,tf).b;
      vec3 c=mix(bl3(fundo,tb,bo*abs(texture2D(mp,tb).g-fo))+texture2D(glo,tf).rgb,bl3(cor,tf,bo*abs(texture2D(mp,tf).r-fo)),a);
      vec2 dl=(lp-u)*vec2(ai,1.); float dd=dot(dl,dl);
      vec3 n=normalize(mix(vec3(0.,0.,1.),texture2D(luz,tf).rgb*2.-1.,a)), L=normalize(vec3(dl,.35));
      c+=vec3(1.,.97,.9)*li*(max(dot(n,L),0.)*.5+pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),30.)*.8)*a/(1.+dd*9.);
      gl_FragColor=vec4(c,1.);}`;
  // reserva: um mapa de profundidade só (como era até 15/12)
  const FS_1 = `precision mediump float;uniform sampler2D cor,pfr;uniform vec2 m,sc;uniform float kf,pv;varying vec2 u;
    void main(){vec2 b=(u-.5)*sc*.95+.5;vec2 q=b;vec2 mm=m*(1.-.35*abs(m));vec2 d=-vec2(mm.x,mm.y*.6)*.022*kf/3.;
      for(int i=0;i<6;i++){float h=texture2D(pfr,q).r;q=mix(q,b+d*(h-pv),.6);}
      gl_FragColor=texture2D(cor,clamp(q,.001,.999));}`;
  const carrega = (src) => (window.createImageBitmap
    ? fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.blob(); }).then((bl) => createImageBitmap(bl, CEL ? { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: 1024, resizeQuality: 'medium' } : { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
    : new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; }));
  // (15/12 b) cada envio de textura num momento ocioso (antes: um por quadro, e caía no meio da rolagem)
  const ocioso = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 600 }) : setTimeout(r, 30)));
  // profundidade pequena na CPU: o pivô (o objeto principal fica firme) e o deslocamento de um ponto (a corda do perfume)
  const amostra = (img) => { const c = document.createElement('canvas'); c.width = 96; c.height = 54; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, 96, 54); const px = g.getImageData(0, 0, 96, 54).data, v = new Float32Array(96 * 54); for (let i = 0; i < v.length; i++) v[i] = px[i * 4] / 255; return v; };
  let fila = Promise.resolve();
  els.forEach((el) => {
    const foto = el.querySelector('img.mk-foto'); if (!foto) return;
    const cv = document.createElement('canvas'); cv.className = 'mk-gl';
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return;
    const nb3 = el.dataset.nb3;   // prefixo das camadas, ex.: ../assets/.../nb3/mk-stand-
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const programa = (fs) => { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null; };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const tex = (img, k) => { gl.activeTexture(gl.TEXTURE0 + k); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR));
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); };
    const forca = parseFloat(el.dataset.forca) || 1;
    let U = {}, iw = 16, ih = 9, pv = 0.5, dep = null, sc = [1, 1], kf = 3 * forca;
    let alvo = [0, 0], m = [0, 0], lp = [0.5, 0.5], dentro = false, visivel = false, pronto = false;
    const palco = el.closest('.mk-palco') || el;
    palco.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = el.getBoundingClientRect(); dentro = true;
      alvo = [((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2]; lp = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; liga(); });
    palco.addEventListener('pointerleave', (e) => { if (e.pointerType === 'touch') return; dentro = false; liga(); });
    el.rsM = () => m;   // a corda do perfume lê daqui (sem passar por estilo)
    // celular: posição do quadro na página guardada (sem ler a caixa a cada quadro)
    let topo = 0, alt = 1; const mede = () => { const r = el.getBoundingClientRect(); topo = r.top + scrollY; alt = r.height || 1; };
    if (CEL) { new ResizeObserver(mede).observe(document.body); addEventListener('scroll', () => { if (visivel) liga(); }, { passive: true }); }
    let rodando = false, pedido = false;
    const liga = () => { if (pronto && visivel && !rodando) { rodando = true; requestAnimationFrame(quadro); } };
    new IntersectionObserver(([en]) => { visivel = en.isIntersecting; if (CEL && visivel) mede(); liga(); }).observe(el);
    if (CEL) new IntersectionObserver(([en]) => { if (en.isIntersecting && pronto) { ent = performance.now(); liga(); } }, { threshold: 0.4 }).observe(el);
    // (18/12 68) celular: foco de câmera na entrada, como nos cards da Pavoni: começa focado no fundo (frente borrada) e puxa para o objeto
    let ent = -1, fz = [0.3, 0.7];
    const monta = async (nb) => {
      const pr = programa(nb ? FS_NB : FS_1); if (!pr) throw new Error('shader');
      gl.useProgram(pr); const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
      U = {}; ['m', 'sc', 'lp', 'pv', 'ai', 'li', 'kf', 'fo', 'bo'].forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });
      const nomes = nb ? ['cor', 'fundo', 'luz', 'glo', 'mp'] : ['cor', 'pfr'];   // (15/12 b) mp = profundidades da frente (R) e do fundo (G) + recorte (B) numa textura só
      const fontes = nb ? [nb3.replace(/-$/, '') + '.webp?v=1512e', ...['fundo', 'luz-meia', 'glow-meia', 'mapas'].map((n) => `${nb3}${n}.webp?v=1512e`)]
        : [foto.currentSrc || foto.src, el.dataset.prof];
      const imgs = await Promise.all(fontes.map(carrega));
      iw = imgs[0].naturalWidth || imgs[0].width; ih = imgs[0].naturalHeight || imgs[0].height;
      for (let i = 0; i < imgs.length; i++) { await ocioso(); tex(imgs[i], i); gl.uniform1i(gl.getUniformLocation(pr, nomes[i]), i); }
      await ocioso(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);   // 1º desenho fora da tela: o shader compila agora, não no 1º quadro visível
      dep = amostra(imgs[imgs.length - 1]);
      // pivô = perto do objeto da frente (ele fica firme e o fundo anda), como nos cards
      const s = Array.from(dep).sort((a, b) => a - b), perto = s[Math.floor(s.length * 0.93)], longe = s[Math.floor(s.length * 0.15)];
      pv = nb ? longe + (perto - longe) * 0.75 : (parseFloat(el.dataset.piv) || 0.45); if (!nb) kf = 3 * forca;
      fz = [longe, perto]; gl.uniform1f(U.pv, pv); gl.uniform1f(U.kf, kf); if (U.li) gl.uniform1f(U.li, 0.15);
    };
    const prepara = () => { if (pedido) return; pedido = true;
      fila = fila.then(() => (nb3 ? monta(true).then(() => el.classList.add('nb3-ok')).catch(() => monta(false)) : monta(false))).then(() => {
        el.append(cv); pronto = true; if (CEL && visivel) ent = performance.now(); el.classList.add('com-gl'); liga();
      }).catch(() => {}); };
    const perto = new IntersectionObserver(([en]) => { if (en.isIntersecting) { prepara(); perto.disconnect(); } }, { rootMargin: '1400px 0px' }); perto.observe(el);
    // (15/12 b) com a página carregada e o navegador ocioso, já prepara (antes de a pessoa rolar até aqui)
    const cedo = () => setTimeout(() => ocioso().then(() => { prepara(); perto.disconnect(); }), 1500);
    if (document.readyState === 'complete') cedo(); else addEventListener('load', cedo, { once: true });   // (18/12 68) celular também: camadas menores (1024 px) preparadas antes de chegar na seção
    // deslocamento atual (px) do ponto da frente que está em (ux,uy) do quadro: a corda do perfume se prende no retrovisor
    el.rsDesl = (ux, uy) => { if (!dep) return [0, 0];
      const qx = (ux - 0.5) * sc[0] * 0.95 + 0.5, qy = (uy - 0.5) * sc[1] * 0.95 + 0.5;
      const h0 = dep[Math.min(53, Math.max(0, Math.round(qy * 53))) * 96 + Math.min(95, Math.max(0, Math.round(qx * 95)))] - pv, h = h0 / (1 + 1.5 * Math.abs(h0));
      const x = m[0] * 0.5, y = m[1] * 0.5, mm = [x * (1 - 0.35 * Math.abs(x)), y * (1 - 0.35 * Math.abs(y))];   // mesma conta do shader (m entra ×0,5)
      if (el.classList.contains('nb3-ok')) mm[1] *= mm[1] > 0 ? 0.55 : 0.3; else { mm[0] = -mm[0] / 3; mm[1] = -mm[1] * 0.6 / 3; }
      return [-mm[0] * 0.024 * kf * h / (sc[0] * 0.95) * bw, -mm[1] * 0.024 * kf * h / (sc[1] * 0.95) * bh]; };
    let tUlt = 0, sx = '', sy = '', W = 0, H = 0, bw = 0, bh = 0;
    // (15/12) tamanho guardado: ler clientWidth no quadro, logo depois do cilindro.js mexer nos estilos, forçava o layout inteiro a cada quadro da rolagem
    new ResizeObserver(([en]) => { bw = en.contentRect.width; bh = en.contentRect.height; liga(); }).observe(el);
    const quadro = (t) => {
      if (!pronto || !visivel) { rodando = false; return; }
      const G = CEL && window.RS_GIRO, giro = G && G.ativo, rolando = CEL && (t - ultRol < 400 || ent >= 0);
      if (!dentro && !giro && !rolando && t - tUlt < 32) { requestAnimationFrame(quadro); return; }   // respirando sozinho: 30 quadros/s bastam
      tUlt = t;
      let a;
      if (CEL) {   // rolagem: a cena "olha" de cima ao entrar e de baixo ao sair; giroscópio inclina
        const rol = Math.max(-1.2, Math.min(1.2, ((topo + alt / 2 - scrollY) / innerHeight - 0.5) * 2));
        a = calmo ? [0, 0] : giro ? [Math.max(-1, Math.min(1, G.x * 1.3)), Math.max(-1, Math.min(1, G.y * 1.3)) * 0.6 + rol * 0.7]
          : [Math.sin(t / 2600) * 0.4, rol * 0.9];
      } else a = dentro ? alvo : calmo ? [0, 0] : [Math.sin(t / 2600) * 0.45, Math.cos(t / 3400) * 0.25];
      const m0 = m; const ka = CEL ? 0.14 : 0.08; m = [m[0] + (a[0] - m[0]) * ka, m[1] + (a[1] - m[1]) * ka];
      const parado = Math.abs(m[0] - m0[0]) + Math.abs(m[1] - m0[1]) < 0.0004 && (dentro || calmo);
      const w = bw || 16, h = bh || 10, dpr = Math.min(devicePixelRatio, fraco ? 1 : 1.25), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (cw !== W || ch !== H) { W = cw; H = ch; cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      const ae = w / h, ai = iw / ih; sc = [ae < ai ? ae / ai : 1, ae < ai ? 1 : ai / ae];   // "cover"
      gl.uniform2f(U.sc, sc[0], sc[1]); gl.uniform2f(U.m, m[0] * 0.5, m[1] * 0.5);
      if (U.ai) gl.uniform1f(U.ai, ae); if (U.lp) gl.uniform2f(U.lp, dentro ? lp[0] : 0.5 + m[0] * 0.3, dentro ? lp[1] : 0.4 + m[1] * 0.2);
      if (CEL && U.bo) {
        let bo = 0, fo = fz[1];
        if (ent >= 0) { const k = Math.min(1, (performance.now() - ent) / 1000), e = k * k * (3 - 2 * k); fo = fz[0] + (fz[1] - fz[0]) * e; bo = 0.035 * (1 - e); if (k >= 1) ent = -1; }
        gl.uniform1f(U.fo, fo); gl.uniform1f(U.bo, bo);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const nx = m[0].toFixed(2), ny = m[1].toFixed(2);   // só mexe no estilo quando muda de verdade
      if (!CEL && (nx !== sx || ny !== sy)) { sx = nx; sy = ny; palco.style.setProperty('--mx', nx); palco.style.setProperty('--my', ny); }
      if (parado) { rodando = false; return; }   // mouse parado em cima (ou movimento reduzido): para até o próximo movimento
      requestAnimationFrame(quadro);
    };
  });
})();
