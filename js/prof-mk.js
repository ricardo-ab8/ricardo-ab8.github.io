/* Parallax 3D por mapa de profundidade nos mockups da Media Portal (08/12/2026), como nos cards de Trabalhos:
   cada [data-prof] tem uma foto (img) e o mapa (cinza, branco = perto); o mouse desloca os pixels conforme a profundidade.
   Sem o mouse em cima, a cena respira devagar sozinha. Sem WebGL, fica a foto parada. */
(() => {
  const els = [...document.querySelectorAll('[data-prof]')];
  if (!els.length) return;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}';
  // (08/12 b) busca em 10 passos (o pixel certo para cada ponto da tela), com força por cena e sem sair do quadro
  const FS = `precision mediump float;uniform sampler2D im,dp;uniform vec2 m,sc;uniform float k,piv;varying vec2 u;
    void main(){vec2 b=(u-.5)*sc*.95+.5;vec2 q=b;
      for(int i=0;i<10;i++){float d=texture2D(dp,q).r;q=mix(q,b+m*(d-piv)*k,.6);}
      gl_FragColor=texture2D(im,clamp(q,.001,.999));}`;
  // (15/12) carregamento leve: decodifica fora da linha principal, só quando o mockup chega perto da tela, um de cada vez,
  // e manda uma textura por quadro (antes os 4 carregavam e subiam juntos na abertura da página e travavam a animação)
  const carrega = (src) => (window.createImageBitmap
    ? fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.blob(); }).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
    : new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; }));
  const umQuadro = () => new Promise((r) => requestAnimationFrame(() => r()));
  let fila = Promise.resolve();
  els.forEach((el) => {
    const foto = el.querySelector('img.mk-foto'); if (!foto) return;
    const cv = document.createElement('canvas'); cv.className = 'mk-gl';
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false }); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    const uM = gl.getUniformLocation(pr, 'm'), uS = gl.getUniformLocation(pr, 'sc');
    gl.uniform1f(gl.getUniformLocation(pr, 'k'), 0.022 * (parseFloat(el.dataset.forca) || 1)); gl.uniform1f(gl.getUniformLocation(pr, 'piv'), parseFloat(el.dataset.piv) || 0.45);
    const tex = (img, k) => { gl.activeTexture(gl.TEXTURE0 + k); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR));
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); };
    let iw = 16, ih = 9, alvo = [0, 0], m = [0, 0], dentro = false, visivel = false, pronto = false;
    const palco = el.closest('.mk-palco') || el;
    palco.addEventListener('pointermove', (e) => { const r = palco.getBoundingClientRect(); dentro = true; alvo = [((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2]; });
    palco.addEventListener('pointerleave', () => { dentro = false; });
    let rodando = false, pedido = false;
    const liga = () => { if (pronto && visivel && !rodando) { rodando = true; requestAnimationFrame(quadro); } };
    new IntersectionObserver(([en]) => { visivel = en.isIntersecting; liga(); }).observe(el);
    const prepara = () => { if (pedido) return; pedido = true;
      fila = fila.then(() => Promise.all([carrega(foto.currentSrc || foto.src), carrega(el.dataset.prof)])).then(async ([a, b]) => {
        iw = a.naturalWidth || a.width; ih = a.naturalHeight || a.height; tex(a, 0); await umQuadro(); tex(b, 1); await umQuadro();
        gl.uniform1i(gl.getUniformLocation(pr, 'im'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'dp'), 1);
        el.append(cv); pronto = true; el.classList.add('com-gl'); liga();
      }).catch(() => {}); };
    const perto = new IntersectionObserver(([en]) => { if (en.isIntersecting) { prepara(); perto.disconnect(); } }, { rootMargin: '700px 0px' }); perto.observe(el);
    let tUlt = 0, sx = '', sy = '';
    const quadro = (t) => {
      if (!pronto || !visivel) { rodando = false; return; }
      requestAnimationFrame(quadro);
      if (!dentro && t - tUlt < 32) return; tUlt = t;   // respirando sozinho: 30 quadros/s bastam (com o mouse em cima, 60)
      const r = el.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 1.25), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      const a = dentro || calmo ? alvo : [Math.sin(t / 2600) * 0.45, Math.cos(t / 3400) * 0.25];   // respira sozinho
      if (calmo && !dentro) { a[0] = 0; a[1] = 0; }
      m = [m[0] + (a[0] - m[0]) * 0.08, m[1] + (a[1] - m[1]) * 0.08];
      // "cover": a foto preenche o quadro sem distorcer
      const ae = W / H, ai = iw / ih;
      gl.uniform2f(uS, ae < ai ? ae / ai : 1, ae < ai ? 1 : ai / ae);
      gl.uniform2f(uM, -m[0], -m[1] * 0.6);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const nx = m[0].toFixed(2), ny = m[1].toFixed(2);   // só mexe no estilo quando muda de verdade (cada mudança recalcula a página)
      if (nx !== sx || ny !== sy) { sx = nx; sy = ny; palco.style.setProperty('--mx', nx); palco.style.setProperty('--my', ny); }
    };
  });
})();
