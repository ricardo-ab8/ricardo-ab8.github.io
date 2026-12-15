/* Seção "Sobre" da home (12/12, ref. Lusion · Team, vídeo referencias/site-sobre.mp4).
   Camadas que andam juntas com o mouse, cada uma na sua profundidade (como os cards da Pavoni):
   1. "chuva" de código em volume 3D: colunas espalhadas em profundidade, levemente inclinadas pela perspectiva,
      SUBINDO rápido; cada caractere pisca por conta própria; as do fundo ficam desfocadas (parecem bolhas
      subindo), as da frente nítidas com brilho. O texto é do Ricardo: nome, marca, ofício.
   2. mapa-múndi em relevo embaixo, centrado no Brasil (curvas de nível acesas no Brasil, resto bem de leve);
   3. o rosto como nuvem de pontos 3D: profundidade e normais gerados no Flow (Nano Banana 3). Luz principal
      forte de um lado, cabelo mais apagado, intensidade variada, brilhos sozinhos, varredura, piscadas.
   4. brilho geral (bloom): a cena é copiada pequena, desfocada e somada por cima.
   5. marcações e textos (CSS, pelas variáveis --sx/--sy).
   Imagens: sobre-rosto.webp (R = foto em cinza, G = profundidade), sobre-normal.webp, mundo.json.
   Canvas 2D, só roda com a seção visível. Dois temas (html.claro). */
(() => {
  const sec = document.getElementById('sobre'); if (!sec) return;
  const cv = sec.querySelector('.sb-cv'), ctx = cv.getContext('2d');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, toque = matchMedia('(pointer: coarse)').matches;
  const PALAVRAS = ['RICARDO', 'ALMEIDA', 'RAB8', 'STUDIO', 'DIREÇÃO', 'ROTEIRO', 'EDIÇÃO', 'MOTION', 'DESIGN', 'IA', '3D', 'VFX', 'RENDER', '4K', '24FPS', 'CORTE', 'COR', 'SOM', 'BRASIL', 'GOIÁS', 'PLAY', 'REC'];
  const SOLTOS = '0123456789ABCDEF:.-_/<>=+*#';
  const texto = (n) => { let s = ''; while (s.length < n) s += Math.random() < 0.55 ? PALAVRAS[(Math.random() * PALAVRAS.length) | 0] : Array.from({ length: 2 + (Math.random() * 4 | 0) }, () => SOLTOS[(Math.random() * SOLTOS.length) | 0]).join(''); return s.slice(0, n).split(''); };
  let W = 0, H = 0, dpr = 1, imR = null, imN = null, mundo = null, P = [], cols = [], bolhas = [], passo = 4, cx = 0, cy = 0, esc = 1;
  let mx = 0, my = 0, sx = 0, sy = 0, px = null, py = null, lx = 0, ly = 0, vis = false, pend = false, tAnt = 0, dentro = false;
  let vx = '', vy = '', quadro = 0, dAcc = 0;
  let brilhos = [], flick = 0, proxFlick = 2, glitch = 0, glitchY = 0;
  const longe = document.createElement('canvas'), lctx = longe.getContext('2d');   // colunas do fundo (desfocadas)
  const bloom = document.createElement('canvas'), bctx = bloom.getContext('2d');   // brilho geral
  const mapa = document.createElement('canvas'), mctx = mapa.getContext('2d');      // mapa em cache (só redesenha quando gira)
  // desempenho: nível 0 = cheio · 1 = médio · 2 = leve. Notebook básico já começa no 1; se não acompanhar, desce sozinho.
  let nivel = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 ? 1 : 0;
  const Q = [{ dpr: 1.5, cols: 1, passo: 1, bloom: true }, { dpr: 1, cols: 0.6, passo: 1.15, bloom: true }, { dpr: 1, cols: 0.38, passo: 1.35, bloom: false }];
  // letras pré-desenhadas (uma linha por cor), em vez de milhares de fillText por quadro
  const CHARS = [...new Set((SOLTOS + PALAVRAS.join('')).split(''))], CI = {}; CHARS.forEach((c, i) => { CI[c] = i; });
  const GF = 16; let atlas = null, atlasTema = null, cel = 0, atlasK = 1;
  const montaAtlas = (claro) => {
    atlasK = Math.min(2, dpr * 1.25); cel = Math.ceil(GF * 1.3 * atlasK);
    atlas = document.createElement('canvas'); atlas.width = cel * CHARS.length; atlas.height = cel * 4;
    const a = atlas.getContext('2d'); a.font = `500 ${GF * atlasK}px "JetBrains Mono", Consolas, monospace`;
    const cores = claro ? ['rgb(11,20,38)', 'rgb(30,50,100)', 'rgb(255,190,140)', 'rgb(255,130,60)'] : ['rgb(245,250,255)', 'rgb(150,195,255)', 'rgb(255,190,140)', 'rgb(255,130,60)'];
    cores.forEach((c, r) => { a.fillStyle = c; CHARS.forEach((ch, i) => a.fillText(ch, i * cel + cel * 0.15, r * cel + cel * 0.8)); });
    atlasTema = claro;
  };
  if (document.fonts) document.fonts.ready.then(() => { atlasTema = null; });
  // pontos do rosto pré-desenhados por faixa de cor (NB x NQ + 1 para os brilhos)
  const PR = 8; let pontos = null, pontosTema = null;

  const ler = (im, n) => { const o = document.createElement('canvas'); o.width = o.height = n; const c = o.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0, n, n); return c.getImageData(0, 0, n, n).data; };
  const novaColuna = (inicio) => {
    const z = Math.random(), n = 14 + (Math.random() * 30 | 0);   // z: 0 = perto, 1 = longe
    return { wx: (Math.random() * 2.4 - 1.2), z, n, ch: texto(n), y: inicio ? Math.random() * 1.6 - 0.3 : 1.15 + Math.random() * 0.4,
      v: (0.18 + Math.random() * 0.5) * (1.25 - z * 0.6), fl: Array.from({ length: n }, () => Math.random() * 6.283), q: Math.random() < 0.06 };
  };
  const monta = () => {
    dpr = Math.min(devicePixelRatio || 1, Q[nivel].dpr); atlasTema = null; pontosTema = null; mapaChave = null;
    const r = sec.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = W * dpr | 0; cv.height = H * dpr | 0; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    longe.width = Math.ceil(W / 3); longe.height = Math.ceil(H / 3); lctx.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0);   // 1/3 da resolução: ampliado fica desfocado de graça
    bloom.width = Math.ceil(W / 8); bloom.height = Math.ceil(H / 8);
    if (GLF) GLF.tamanho();
    mapa.width = cv.width; mapa.height = cv.height; mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mob = W < 760;
    cols = Array.from({ length: Math.round((mob ? 60 : 170) * Q[nivel].cols) }, () => novaColuna(true));
    bolhas = Array.from({ length: mob ? 10 : 22 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), v: 0.03 + Math.random() * 0.08, r: 2 + Math.random() * 7 }));
    if (!imR || !imN) return;
    const lado = Math.min(H * (mob ? 0.5 : 0.64), W * (mob ? 0.85 : 0.42));
    cx = W * (mob ? 0.5 : 0.4); cy = mob ? H * 0.32 : H * 0.47; esc = lado;
    passo = Math.max(4, Math.round(lado / (mob ? 82 : 105) * Q[nivel].passo));
    const n = Math.round(lado / passo), A = ler(imR, n), N = ler(imN, n); P = [];
    const Lk = [-0.78, 0.3, 0.55], lk = Math.hypot(...Lk);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4, prof = A[k + 1] / 255; if (prof < 0.1) continue;
      const v = j / n, fade = v > 0.76 ? Math.max(0, 1 - (v - 0.76) / 0.24) : 1; if (fade <= 0) continue;
      const a = A[k] / 255, nx = N[k] / 127.5 - 1, ny = -(N[k + 1] / 127.5 - 1), nz = N[k + 2] / 127.5 - 1;
      const key = Math.max(0, (nx * Lk[0] + ny * Lk[1] + nz * Lk[2]) / lk);
      const cabelo = v < 0.42 && a < 0.33 ? 0.4 : 1, var_ = 0.55 + Math.random() * 0.75;
      const base = Math.min(1.2, (0.06 + Math.pow(a, 0.8) * (0.12 + 1.25 * Math.pow(key, 1.7))) * cabelo * var_);
      const ang = Math.random() * 6.283, dist = 160 + Math.random() * 420;
      P.push({ x: (i / n - 0.5) * lado, y: (v - 0.5) * lado, z: (prof - 0.5) * lado * 0.3, b: base, f: fade, cab: cabelo, d: Math.min(1, (1 - a) * (0.55 + 0.45 * (1 - key)) * cabelo * var_),
        nx, ny, nz, ex: Math.cos(ang) * dist, ey: Math.sin(ang) * dist - 140, ez: (Math.random() - 0.5) * 600, s: Math.random() * 6.283, X: 0, Y: 0 });
    }
    if (GLF) GLF.pontos(P, lado);
  };

  // ---------- mapa-múndi (ortográfico), Brasil em curvas de nível
  const RAD = Math.PI / 180;
  const projGlobo = (lon, lat, l0, f0, R, gx, gy, sqy) => {
    const l = (lon - l0) * RAD, f = lat * RAD, c0 = Math.cos(f0 * RAD), s0 = Math.sin(f0 * RAD);
    const cosc = s0 * Math.sin(f) + c0 * Math.cos(f) * Math.cos(l);
    return [gx + R * Math.cos(f) * Math.sin(l), gy - R * (c0 * Math.sin(f) - s0 * Math.cos(f) * Math.cos(l)) * sqy, cosc];
  };
  let mapaChave = null, mapaT = 0;
  const desenhaMapa = (t, claro, e, now) => {
    if (!mundo) return;
    const R = Math.min(W * 0.62, H * 1.15), gx = cx, sqy = 0.55, gy = H * 0.98 + R * 0.22;   // o deslocamento do mouse entra só na hora de colar
    const l0 = -50 - sx * 4 + Math.sin(t * 0.07) * 5, f0 = -46 + sy * 2, fe = Math.min(1, e * 1.4);
    const m = mapaChave;
    const muda = !m || m.claro !== claro || (now - mapaT > 110 && (Math.abs(m.l0 - l0) > 0.08 || Math.abs(m.f0 - f0) > 0.06 || Math.abs(m.fe - fe) > 0.03));
    if (muda) { mapaChave = { claro, l0, f0, fe }; mapaT = now; mctx.clearRect(0, 0, W, H); pintaMapa(mctx, claro, fe, R, gx, gy, sqy, l0, f0); }
    ctx.drawImage(mapa, -sx * 12, -sy * 6, W, H);
    const g = ctx.createLinearGradient(0, H * 0.82, 0, H); g.addColorStop(0, claro ? 'rgba(238,241,247,0)' : 'rgba(3,8,22,0)'); g.addColorStop(1, claro ? 'rgba(238,241,247,1)' : 'rgba(3,8,22,1)');
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.82, W, H * 0.18);
  };
  const pintaMapa = (ctx, claro, fe, R, gx, gy, sqy, l0, f0) => {
    const linha = (ring, k, cx0, cy0) => {
      ctx.beginPath(); let on = false;
      for (let q = 0; q < ring.length; q += 2) {
        let lon = ring[q], lat = ring[q + 1];
        if (k !== 1) { lon = cx0 + (lon - cx0) * k + Math.sin(lat * 0.35 + k * 9) * 0.6 * (1 - k); lat = cy0 + (lat - cy0) * k + Math.cos(lon * 0.3 + k * 7) * 0.5 * (1 - k); }
        const [X, Y, c] = projGlobo(lon, lat, l0, f0, R, gx, gy, sqy);
        if (c < 0.05) { on = false; continue; }
        on ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); on = true;
      }
      ctx.stroke();
    };
    ctx.lineWidth = 1; ctx.strokeStyle = claro ? `rgba(11,20,38,${0.06 * fe})` : `rgba(150,185,255,${0.07 * fe})`;
    for (let lat = -80; lat <= 80; lat += 20) { const r = []; for (let lon = -180; lon <= 180; lon += 6) r.push(lon, lat); linha(r, 1); }
    for (let lon = -180; lon < 180; lon += 20) { const r = []; for (let lat = -88; lat <= 88; lat += 6) r.push(lon, lat); linha(r, 1); }
    ctx.strokeStyle = claro ? `rgba(11,20,38,${0.22 * fe})` : `rgba(170,200,255,${0.2 * fe})`;
    for (const r of mundo.paises) linha(r, 1);
    ctx.lineWidth = 1.2; ctx.strokeStyle = claro ? `rgba(235,110,30,${0.3 * fe})` : `rgba(255,190,140,${0.32 * fe})`;   // Brasil só um pouco mais claro
    linha(mundo.brasil[0], 1);
  };

  // ---------- código em volume: nasce do mapa embaixo, sobe e some no alto desfocado; só nas laterais (nunca na frente do rosto)
  const desenhaCodigo = (t, dt, claro) => {
    const desl = -sx * W * 0.016, deslY = -sy * H * 0.008;          // tudo anda para o mesmo lado (o que está perto anda mais)
    const fxC = cx - sx * esc * 0.02, zona = esc * 0.42;
    lctx.clearRect(0, 0, W, H);
    if (atlasTema !== claro) montaAtlas(claro);
    for (const c of cols) {
      if (!calmo) { c.y -= c.v * dt; if (c.y + c.n * 0.03 < -0.25) Object.assign(c, novaColuna(false)); if (Math.random() < 0.05) { const i = (Math.random() * c.n) | 0; c.ch[i] = SOLTOS[(Math.random() * SOLTOS.length) | 0]; } }
      const s = 1 / (0.8 + c.z * 1.2), fs = 12 * s, lh = fs * 1.08, perto = c.z < 0.5;
      const x0 = W * 0.5 + c.wx * W * 0.5 * s + desl * (1.2 - c.z), y0 = H * (0.5 + (c.y - 0.5) * s) + deslY * (1.2 - c.z);
      const dx = Math.abs(x0 - fxC) / zona; if (dx < 0.72) continue;             // faixa do rosto livre
      const mz = Math.min(1, (dx - 0.72) / 0.35), aBase = (perto ? 0.95 : 0.7) * (1 - c.z * 0.45) * (claro ? 0.75 : 1) * mz;
      const u = fs / (GF * atlasK), dw = cel * u, ox = 0.15 * cel * u, oy = 0.8 * cel * u;
      for (let i = 0; i < c.n; i++) {
        const y = y0 + i * lh; if (y < -lh || y > H + lh) continue;
        const pisca = Math.sin(t * (3 + (c.fl[i] % 5)) + c.fl[i] * 7); if (pisca < -0.55) continue;
        const cabeca = i < 2, f = cabeca ? 1 : Math.pow(1 - i / c.n, 1.3) * (0.35 + 0.65 * Math.max(0, pisca));
        const sobe = Math.min(1, Math.max(0, (H * 0.96 - y) / (H * 0.16)));        // aparece saindo do mapa
        const topo = Math.min(1, Math.max(0, (y - H * 0.02) / (H * 0.32)));         // vai sumindo no alto
        const a = aBase * f * sobe * (0.2 + 0.8 * topo) * (flick > 0 && Math.random() < 0.4 ? 0.3 : 1);
        if (a < 0.03) continue;
        const g = perto && !cabeca && y > H * 0.36 ? ctx : lctx;                     // ponta de cima e o alto: desfocados
        const x = x0 + (y - H * 0.5) * 0.035 * (1 - c.z * 0.5);
        const ci = CI[c.ch[i]]; if (ci === undefined) continue;
        g.globalAlpha = a > 1 ? 1 : a;
        g.drawImage(atlas, ci * cel, ((c.q ? 2 : 0) + (cabeca ? 0 : 1)) * cel, cel, cel, x - ox, y - oy, dw, dw);
      }
    }
    ctx.globalAlpha = 1; lctx.globalAlpha = 1;
    for (const b of bolhas) {
      if (!calmo) { b.y -= b.v * dt; if (b.y < -0.1) { b.y = 1.05; b.x = Math.random(); } }
      const x = b.x * W + desl * (1.2 - b.z), y = b.y * H, r = b.r * (1.4 - b.z);
      if (Math.abs(x - fxC) < zona * 0.8) continue;
      const gr = lctx.createRadialGradient(x, y, 0, x, y, r * 3); gr.addColorStop(0, claro ? 'rgba(30,60,140,.16)' : 'rgba(170,205,255,.2)'); gr.addColorStop(1, claro ? 'rgba(30,60,140,0)' : 'rgba(170,205,255,0)');
      lctx.fillStyle = gr; lctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    }
    ctx.drawImage(longe, 0, 0, W, H);
  };

  const NB = 8, NQ = 3;
  const COR = new Float32Array((NB * NQ + 1) * 3);
  // (15/12) ROSTO NA PLACA DE VÍDEO: os pontos sobem uma vez só (posição, normal, brilho); giro, perspectiva, luz do mouse,
  // varredura, piscadas e brilhos são calculados no shader. O processador só manda ~15 números por quadro.
  // Canvas próprio por cima do 2D (código e mapa); o "glow" do rosto vem de um halo em cada ponto (sem passada de bloom).
  const GLF = (() => {
    const c = document.createElement('canvas'); c.className = 'sb-cv sb-gl'; c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!g) return null;
    const sh = (tp, src) => { const o = g.createShader(tp); g.shaderSource(o, src); g.compileShader(o); return g.getShaderParameter(o, g.COMPILE_STATUS) ? o : null; };
    const vs = sh(g.VERTEX_SHADER, `attribute vec4 a0;attribute vec4 a1;attribute vec4 a2;attribute vec4 a3;
      uniform vec2 res,g0,lp,gli;uniform vec4 rot;uniform float dpr,esc,t,sp,varre,pisc,claro,fe,rmax,foco;
      varying vec4 vc;varying float vg,vsz,vh;
      void main(){
        float x=a0.x*esc+a3.x*sp,y=a0.y*esc+a3.y*sp,z=a0.z*esc+a3.z*sp;
        if(gli.x>0.&&abs(y-gli.y)<esc*.035)x+=sin(t*90.)*10.;
        float x1=x*rot.x+z*rot.y,z1=-x*rot.y+z*rot.x,y1=y*rot.z-z1*rot.w,z2=y*rot.w+z1*rot.z;
        float k=foco/(foco-z2);vec2 P=g0+vec2(x1,y1)*k;
        vec3 n=a1.xyz;float nx1=n.x*rot.x+n.z*rot.y,nz1=-n.x*rot.y+n.z*rot.x,ny1=n.y*rot.z-nz1*rot.w,nz2=n.y*rot.w+nz1*rot.z;
        vec3 L=normalize(vec3(lp.x-P.x,P.y-lp.y,esc*.3));
        float dif=max(0.,dot(vec3(nx1,ny1,nz2),L));vec2 dl=P-lp;float at=1./(1.+dot(dl,dl)/(esc*esc*.0676));
        float luz=min(1.,dif*dif*dif*at*at*1.1*a2.x);
        float fx=x+y*.55-varre,w=esc*.05,fa=abs(fx)<w?(1.-abs(fx)/w)*.35*a0.w:0.;
        float tw=.86+.14*sin(t*2.1+a2.z);
        float B=min(1.,(a0.w*tw+fa)*pisc*1.18+luz*.45)*a1.w;
        float Bc=claro>.5?min(1.,(a2.y*tw*pisc*.95+luz*.35)*a1.w):B;
        float u=t/6.+a3.w,cic=floor(u),fu=fract(u),h=fract(sin(cic*12.9898+a3.w*78.233)*43758.5453);
        float v=(a2.w>.5&&h<.2)?max(0.,1.-fu*13.2):0.;
        float rr=rmax*(.3+.55*Bc+.12*luz)*min(1.2,k);
        float bi=min(7.,floor(Bc*8.)),m=min(2.,floor(luz*3.9))*.25;
        vec3 base=claro>.5?vec3(11.,20.,38.):vec3(190.+bi*8.,212.+bi*5.,255.),q=claro>.5?vec3(235.,120.,50.):vec3(255.,205.,165.);
        vec3 col=mix(base,q,m)/255.;float a=Bc<.035?0.:(.18+.82*(bi+1.)/8.)*fe;
        if(v>0.){col=mix(col,claro>.5?vec3(.92,.43,.12):vec3(.92,.96,1.),v);a=max(a,(claro>.5?.75:.95)*v);rr=max(rr,rmax*(.35+.55*v));}
        vh=claro>.5?1.:2.2;vsz=rr*2.*dpr;
        vc=vec4(col,a*min(1.,vsz*vsz));vg=(1.-claro)*min(1.,.25*Bc+.6*luz+.8*v);
        gl_PointSize=a>0.?max(vsz*vh,1.):0.;
        vec2 c=P/res*2.-1.;gl_Position=a>0.?vec4(c.x,-c.y,0.,1.):vec4(2.,2.,0.,1.);
      }`);
    const fs = sh(g.FRAGMENT_SHADER, `precision mediump float;varying vec4 vc;varying float vg,vsz,vh;
      void main(){float r=length(gl_PointCoord-.5)*2.*vh;
        float a=vc.a*clamp((1.-r)*vsz*.5+.5,0.,1.);
        if(vh>1.){float d=max(0.,1.-(r-1.)/(vh-1.));a=max(a,vc.a*vg*.32*d*d);}
        gl_FragColor=vec4(vc.rgb*a,a);}`);
    if (!vs || !fs) return null;
    const pr = g.createProgram(); g.attachShader(pr, vs); g.attachShader(pr, fs); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
    g.useProgram(pr); const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf);
    ['a0', 'a1', 'a2', 'a3'].forEach((nm, j) => { const l = g.getAttribLocation(pr, nm); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 4, g.FLOAT, false, 64, j * 16); });
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0);
    const U = {}; ['res', 'g0', 'lp', 'gli', 'rot', 'dpr', 'esc', 't', 'sp', 'varre', 'pisc', 'claro', 'fe', 'rmax', 'foco'].forEach((nm) => { U[nm] = g.getUniformLocation(pr, nm); });
    let n = 0;
    cv.insertAdjacentElement('afterend', c);
    return {
      tamanho: () => { c.width = cv.width; c.height = cv.height; g.viewport(0, 0, c.width, c.height); },
      pontos: (P, esc) => { const d = new Float32Array(P.length * 16);
        P.forEach((p, i) => { d.set([p.x / esc, p.y / esc, p.z / esc, p.b, p.nx, p.ny, p.nz, p.f, p.cab, p.d, p.s, p.b > 0.25 ? 1 : 0, p.ex, p.ey, p.ez, Math.random() * 97], i * 16); });
        g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); n = P.length; },
      desenha: (u) => { g.clear(g.COLOR_BUFFER_BIT); if (!n) return;
        g.uniform2f(U.res, W, H); g.uniform2f(U.g0, u.gx0, u.gy0); g.uniform2f(U.lp, lx, ly); g.uniform2f(U.gli, glitch, glitchY);
        g.uniform4f(U.rot, u.cyw, u.syw, u.cp, u.spt); g.uniform1f(U.dpr, dpr); g.uniform1f(U.esc, esc); g.uniform1f(U.t, u.t % 3600);
        g.uniform1f(U.sp, u.sp); g.uniform1f(U.varre, u.varre); g.uniform1f(U.pisc, u.pisc); g.uniform1f(U.claro, u.claro ? 1 : 0);
        g.uniform1f(U.fe, u.fe); g.uniform1f(U.rmax, u.rmax); g.uniform1f(U.foco, u.foco); g.drawArrays(g.POINTS, 0, n); },
    };
  })();
  const montaPontos = (claro) => {
    const D = PR * 2; pontos = document.createElement('canvas'); pontos.width = D * (NB * NQ + 1); pontos.height = D; const c = pontos.getContext('2d');
    const base0 = claro ? [11, 20, 38] : null, quente = claro ? [235, 120, 50] : [255, 205, 165];
    for (let b = 0; b < NB; b++) for (let q = 0; q < NQ; q++) {
      const m = (q / (NQ - 1)) * 0.5, base = base0 || [190 + b * 8, 212 + b * 5, 255];
      const rgb = [0, 1, 2].map((j) => base[j] + (quente[j] - base[j]) * m | 0), ci = b * NQ + q;
      COR[ci * 3] = rgb[0] / 255; COR[ci * 3 + 1] = rgb[1] / 255; COR[ci * 3 + 2] = rgb[2] / 255;
      c.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
      c.beginPath(); c.arc((b * NQ + q) * D + PR, PR, PR - 0.5, 0, 6.283); c.fill();
    }
    const bc = claro ? [235, 110, 30] : [235, 245, 255]; COR.set(bc.map((v) => v / 255), NB * NQ * 3);
    c.fillStyle = claro ? 'rgb(235,110,30)' : 'rgb(235,245,255)'; c.beginPath(); c.arc(NB * NQ * D + PR, PR, PR - 0.5, 0, 6.283); c.fill();
    pontosTema = claro;
  };
  const pinta = (now) => {
    const dt = Math.min(0.05, (now - (tAnt || now)) / 1000); tAnt = now; const t = now / 1000;
    const claro = document.documentElement.classList.contains('claro');
    sx += (mx - sx) * 0.06; sy += (my - sy) * 0.06;
    { const a = sx.toFixed(3), b = sy.toFixed(3); if (a !== vx || b !== vy) { vx = a; vy = b; sec.style.setProperty('--sx', a); sec.style.setProperty('--sy', b); } }
    const r = sec.getBoundingClientRect();
    const e = calmo ? 1 : Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * 0.85)));
    const sp = (1 - e) ** 3;
    if (!calmo) {
      proxFlick -= dt; if (proxFlick <= 0) { flick = 0.16; proxFlick = 1.4 + Math.random() * 3; if (Math.random() < 0.6) { glitch = 0.22; glitchY = (Math.random() - 0.5) * esc * 0.7; } }
      flick = Math.max(0, flick - dt); glitch = Math.max(0, glitch - dt);
    }
    const piscada = flick > 0 ? 0.55 + 0.45 * Math.round(Math.random()) : 1;
    const alvoX = dentro && px !== null ? px : cx + Math.sin(t * 0.45) * esc * 0.3, alvoY = dentro && py !== null ? py : cy + Math.cos(t * 0.33) * esc * 0.2;
    lx += (alvoX - lx) * 0.12; ly += (alvoY - ly) * 0.12;
    quadro++; dAcc += dt;
    const pula2D = nivel >= 1 && (quadro & 1) && !calmo;   // notebook fraco: código e mapa a 30 quadros/s (o rosto continua a 60)
    if (!pula2D) {
    ctx.clearRect(0, 0, W, H);

    // névoa azul atrás do rosto (anda com o mouse)
    { const gx = cx - sx * 8, gy = cy - sy * 5, g = ctx.createRadialGradient(gx, gy, 0, gx, gy, esc * 1.1);
      g.addColorStop(0, claro ? 'rgba(80,120,200,.10)' : 'rgba(40,90,200,.09)'); g.addColorStop(1, claro ? 'rgba(80,120,200,0)' : 'rgba(40,90,200,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }

    desenhaCodigo(t, dAcc, claro); dAcc = 0;
    desenhaMapa(t, claro, e, now);
    if (Q[nivel].bloom && !claro) {   // brilho geral do código e do mapa: 1/8 da resolução, ampliado (desfoque de graça)
      bctx.clearRect(0, 0, bloom.width, bloom.height); bctx.drawImage(cv, 0, 0, bloom.width, bloom.height);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bloom, 0, 0, cv.width, cv.height); ctx.restore();
    }
    }

    if (P.length) {
      const yaw = sx * 0.16 + Math.sin(t * 0.3) * 0.03, pit = -sy * 0.07, cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pit), spt = Math.sin(pit);
      const foco = esc * 3, Rl = esc * 0.26, Rl2 = Rl * Rl, rMax = passo * 0.44;
      const varre = ((t * 0.16) % 1.6 - 0.3) * esc * 1.2 - esc * 0.6;
      const gx0f = cx - sx * 10, gy0f = cy - sy * 6;
      if (GLF) { GLF.desenha({ gx0: gx0f, gy0: gy0f, cyw, syw, cp, spt, t: calmo ? 0 : t, sp, varre, pisc: piscada, claro, fe: 0.3 + 0.7 * e, rmax: rMax, foco }); return; }
      if (!calmo) { for (let k = 0; k < 2; k++) if (Math.random() < 0.8) { const i = (Math.random() * P.length) | 0; if (P[i].b > 0.25) brilhos.push({ i, v: 1 }); } }
      if (pontosTema !== claro) montaPontos(claro);
      const D = PR * 2, fe = 0.3 + 0.7 * e;
      const gx0 = cx - sx * 10, gy0 = cy - sy * 6;   // mesmo sentido das outras camadas
      for (const p of P) {
        let x = p.x + p.ex * sp, y = p.y + p.ey * sp, z = p.z + p.ez * sp;
        if (glitch > 0 && Math.abs(y - glitchY) < esc * 0.035) x += Math.sin(t * 90) * 10;
        const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw, y1 = y * cp - z1 * spt, z2 = y * spt + z1 * cp;
        const k = foco / (foco - z2), X = gx0 + x1 * k, Y = gy0 + y1 * k; p.X = X; p.Y = Y;
        const nx1 = p.nx * cyw + p.nz * syw, nz1 = -p.nx * syw + p.nz * cyw, ny1 = p.ny * cp - nz1 * spt, nz2 = p.ny * spt + nz1 * cp;
        let Lx = lx - X, Ly = -(ly - Y), Lz = esc * 0.3; const dl = 1 / Math.sqrt(Lx * Lx + Ly * Ly + Lz * Lz); Lx *= dl; Ly *= dl; Lz *= dl;
        const dif = Math.max(0, nx1 * Lx + ny1 * Ly + nz2 * Lz), ex_ = X - lx, ey_ = Y - ly, dd = ex_ * ex_ + ey_ * ey_, at = 1 / (1 + dd / Rl2);
        const luz = Math.min(1, dif * dif * dif * at * at * 1.1 * p.cab);
        const fx = x + y * 0.55 - varre, fa = Math.abs(fx) < esc * 0.05 ? (1 - Math.abs(fx) / (esc * 0.05)) * 0.35 * p.b : 0;
        const tw = 0.86 + 0.14 * Math.sin(t * 2.1 + p.s);
        const B = Math.min(1, (p.b * tw + fa) * piscada * 1.18 + luz * 0.45) * p.f;
        const Bc = claro ? Math.min(1, (p.d * tw * piscada * 0.95 + luz * 0.35) * p.f) : B;
        if (Bc < 0.035) continue;
        const rr = rMax * (0.3 + 0.55 * Bc + 0.12 * luz) * Math.min(1.2, k);
        const bi = Math.min(NB - 1, (Bc * NB) | 0), qi = Math.min(NQ - 1, (luz * NQ * 1.3) | 0);
        const al = (0.18 + 0.82 * (bi + 1) / NB) * fe;
        ctx.globalAlpha = al; ctx.drawImage(pontos, (bi * NQ + qi) * D, 0, D, D, X - rr, Y - rr, rr * 2, rr * 2);
      }
      brilhos = brilhos.filter((g) => (g.v -= dt * 2.2) > 0);
      if (brilhos.length > 200) brilhos.splice(0, brilhos.length - 200);
      ctx.globalAlpha = claro ? 0.75 : 0.95;
      for (const g of brilhos) { const p = P[g.i]; if (!p) continue; const rr = rMax * (0.35 + 0.55 * g.v);
        ctx.drawImage(pontos, NB * NQ * D, 0, D, D, p.X - rr, p.Y - rr, rr * 2, rr * 2); }
      ctx.globalAlpha = 1;
    }

  };

  let ema = 16, lento = 0, tL = 0;
  const governa = (now) => { const d = now - tL; tL = now; if (!(d > 0 && d < 250)) return; ema += (d - ema) * 0.08;
    if (ema < 24 || nivel >= 2) { lento = 0; return; } lento += d;
    if (lento > 1200) { nivel++; lento = 0; ema = 16; monta(); } };
  const laco = (now) => { pend = false; governa(now); pinta(now); if (vis && !calmo) agenda(); };
  window.RS_SOBRE = { nivel: () => nivel };
  const agenda = () => { if (!pend) { pend = true; requestAnimationFrame(laco); } };
  new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (vis) { tAnt = 0; agenda(); } }, { rootMargin: '120px 0px' }).observe(sec);
  if (!toque) addEventListener('pointermove', (ev) => {
    mx = ev.clientX / innerWidth * 2 - 1; my = ev.clientY / innerHeight * 2 - 1;
    const r = cv.getBoundingClientRect(); px = ev.clientX - r.left; py = ev.clientY - r.top; dentro = py > 0 && py < r.height;
  }, { passive: true });
  document.addEventListener('rs:luz', agenda);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { monta(); agenda(); }, 150); });
  let faltam = 2; const pronto = () => { if (--faltam === 0) { monta(); agenda(); } };
  const a0 = new Image(), b0 = new Image();
  a0.onload = () => { imR = a0; pronto(); }; b0.onload = () => { imN = b0; pronto(); };
  a0.src = 'assets/img/sobre-rosto.webp?v=1212b'; b0.src = 'assets/img/sobre-normal.webp?v=1212b';
  fetch('assets/img/mundo.json?v=1212a').then((r) => r.json()).then((j) => { mundo = j; agenda(); }).catch(() => {});
  monta(); lx = cx; ly = cy;
})();

// fundo do ambiente: camada fixa atrás da fita que escurece a página ao entrar em "Do roteiro à entrega" + Sobre
(() => {
  const amb = document.getElementById('ambiente'); if (!amb) return;
  const f = document.createElement('div'); f.className = 'amb-fundo'; f.setAttribute('aria-hidden', 'true');
  const fm = document.getElementById('fundoMarca'); fm ? fm.insertAdjacentElement('afterend', f) : document.body.prepend(f);
  let pend = false;
  const at = () => { pend = false; const r = amb.getBoundingClientRect(), h = innerHeight;
    const v = Math.max(0, Math.min(1, Math.min(h - r.top, r.bottom) / (h * 0.55)));
    f.style.opacity = (v * v * (3 - 2 * v)).toFixed(3); };
  const ag = () => { if (!pend) { pend = true; requestAnimationFrame(at); } };
  addEventListener('scroll', ag, { passive: true }); addEventListener('resize', ag); ag();
  if (window.RS && RS.lenis) RS.lenis.on('scroll', ag);
})();
