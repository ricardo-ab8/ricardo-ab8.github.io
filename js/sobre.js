/* Seção "Sobre" da home (v6, 15/12) — feita como a Lusion (lusion.co/about): TUDO num único canvas WebGL.
   O processador só manda uns 20 números por quadro (mouse, tempo, rolagem); a placa de vídeo faz o resto:
   1. mapa-múndi ortográfico (linhas fixas; a projeção é calculada no shader), Brasil um pouco mais claro;
   2. chuva de código em volume 3D subindo (letras de um atlas pré-desenhado, como o font.png da Lusion; as do fundo
      usam a versão desfocada do atlas), palavras do Ricardo, piscada por caractere, nada na frente do rosto; bolhas;
   3. o rosto em nuvem de pontos 3D (profundidade e normais do Flow): giro com o mouse, luz no cursor, varredura,
      piscadas, brilhos e um halo em cada ponto (no lugar da passada de bloom).
   Bordas de cima/baixo somem no próprio shader (sem máscara CSS). Qualidade automática: resolução e quantidade
   baixam sozinhas; se nem assim acompanhar (ou se o navegador não tiver placa de vídeo de verdade), vira uma
   imagem parada com paralaxe leve. Dois temas (html.claro). */
(() => {
  const sec = document.getElementById('sobre'); if (!sec) return;
  const cv = sec.querySelector('.sb-cv');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, toque = matchMedia('(pointer: coarse)').matches;
  // (15/12) o Sobre fica sempre no escuro, mesmo com as luzes acesas (o tema claro entra e sai por um degradê no CSS)
  const claroAgora = () => false;

  // névoa azul atrás do rosto: CSS (custa nada), anda com --sx/--sy
  const nevoa = document.createElement('i'); nevoa.className = 'sb-nevoa'; nevoa.setAttribute('aria-hidden', 'true'); cv.insertAdjacentElement('beforebegin', nevoa);
  // (17/12 c) celular: o rosto é uma imagem única (PNG/WebP com fundo transparente, tirada do próprio 3D), menor e sem paralaxe.
  //   Sem WebGL aqui: a página inicial fica bem mais leve no telefone.
  if (document.documentElement.classList.contains('rs-cel') || innerWidth < 760) {
    const im = new Image(); im.className = 'sb-rosto-cel'; im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.decoding = 'async'; im.loading = 'lazy';
    im.src = 'assets/img/sobre-rosto-cel.webp?v=1712a'; cv.replaceWith(im); sec.classList.add('sb-cel');
    window.RS_SOBRE = { nivel: () => 'imagem', pontos: () => 0, letras: () => 0 }; return;
  }

  // ---------- plano B: imagem parada (navegador sem placa de vídeo, ou máquina que não acompanha nem no leve)
  let parado = false;
  const estatico = () => {
    if (parado) return; parado = true; sec.classList.add('sb-parado');
    const im = document.createElement('img'); im.className = 'sb-foto'; im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.decoding = 'async';
    const troca = () => { im.src = `assets/img/sobre-estatico-${claroAgora() ? 'claro' : 'escuro'}.webp?v=1512a`; };
    troca(); document.addEventListener('rs:luz', troca); cv.replaceWith(im);
    let pend = false, mx = 0, my = 0;
    if (!toque && !calmo) addEventListener('pointermove', (ev) => { mx = ev.clientX / innerWidth * 2 - 1; my = ev.clientY / innerHeight * 2 - 1;
      if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; sec.style.setProperty('--sx', mx.toFixed(3)); sec.style.setProperty('--sy', my.toFixed(3)); }); } }, { passive: true });
  };

  const opGL = { premultipliedAlpha: true, antialias: false, alpha: true, depth: false, stencil: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true };
  // (17/12) celular/placa fraca: tenta de novo sem a exigência de placa forte (antes virava imagem parada e o 3D 'sumia')
  const gl = cv.getContext('webgl', opGL) || cv.getContext('webgl', { ...opGL, failIfMajorPerformanceCaveat: false });
  if (!gl) { estatico(); return; }

  const PALAVRAS = ['RICARDO', 'ALMEIDA', 'RAB8', 'STUDIO', 'DIREÇÃO', 'ROTEIRO', 'EDIÇÃO', 'MOTION', 'DESIGN', 'IA', '3D', 'VFX', 'RENDER', '4K', '24FPS', 'CORTE', 'COR', 'SOM', 'BRASIL', 'GOIÁS', 'PLAY', 'REC'];
  const SOLTOS = '0123456789ABCDEF:.-_/<>=+*#';
  const CHARS = [...new Set((SOLTOS + PALAVRAS.join('')).split(''))], CI = {}; CHARS.forEach((c, i) => { CI[c] = i; });   // SOLTOS ficam no começo do atlas
  const texto = (n) => { let s = ''; while (s.length < n) s += Math.random() < 0.55 ? PALAVRAS[(Math.random() * PALAVRAS.length) | 0] : Array.from({ length: 2 + (Math.random() * 4 | 0) }, () => SOLTOS[(Math.random() * SOLTOS.length) | 0]).join(''); return s.slice(0, n).split(''); };

  // desempenho: 0 cheio · 1 médio · 2 leve. Notebook de até 4 núcleos já começa no 1.
  let nivel = toque || innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 ? 1 : 0;   // (17/12) celular já começa no 2º degrau
  const Q = [{ res: 1.5, cols: 170, passo: 1 }, { res: 1, cols: 110, passo: 1.2 }, { res: 0.75, cols: 70, passo: 1.45 }, { res: 0.6, cols: 44, passo: 1.8 }];   // (17/12) 4º degrau, bem leve (no lugar da imagem parada)

  // ---------- utilidades WebGL
  const EDGE = 'float edge(float y,float H){return smoothstep(0.,.14*H,y)*(1.-smoothstep(.86*H,H,y));}';
  const HASH = 'float hash(float x){return fract(sin(x*12.9898)*43758.5453);}';
  const prog = (vsrc, fsrc, attrs, unis) => {
    const sh = (tp, src) => { const o = gl.createShader(tp); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; } return o; };
    const v = sh(gl.VERTEX_SHADER, vsrc), f = sh(gl.FRAGMENT_SHADER, fsrc); if (!v || !f) return null;
    const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null; }
    const A = attrs.map(([nm, k]) => [gl.getAttribLocation(p, nm), k]), U = {}; unis.forEach((nm) => { U[nm] = gl.getUniformLocation(p, nm); });
    const stride = attrs.reduce((s, [, k]) => s + k * 4, 0);
    return { p, U, buf: gl.createBuffer(), n: 0,
      usa() { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
        let off = 0; for (const [l, k] of A) { if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, stride, off); } off += k * 4; } },
      envia(d) { gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); this.n = d.length / (stride / 4); } };
  };

  // ---------- 1. mapa: segmentos (lon, lat, tipo) fixos; projeção ortográfica no shader
  const pMapa = prog(`attribute vec3 a;uniform vec2 res,g;uniform float l0,f0,R,sqy;varying float vc,vk,vy;
    void main(){const float RAD=.0174533;float l=(a.x-l0)*RAD,f=a.y*RAD,c0=cos(f0*RAD),s0=sin(f0*RAD);
      vc=s0*sin(f)+c0*cos(f)*cos(l);vk=a.z;vec2 P=vec2(g.x+R*cos(f)*sin(l),g.y-R*(c0*sin(f)-s0*cos(f)*cos(l))*sqy);vy=P.y;
      vec2 q=P/res*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}`,
  `precision mediump float;uniform highp vec2 res;uniform float fe,claro;varying float vc,vk,vy;${EDGE}
    void main(){if(vc<.05)discard;vec4 c;
      if(vk<.5)c=claro>.5?vec4(11.,20.,38.,.06*255.):vec4(150.,185.,255.,.07*255.);
      else if(vk<1.5)c=claro>.5?vec4(11.,20.,38.,.22*255.):vec4(170.,200.,255.,.2*255.);
      else c=claro>.5?vec4(235.,110.,30.,.3*255.):vec4(255.,190.,140.,.32*255.);
      c/=255.;float a=c.a*fe*(1.-smoothstep(.82*res.y,res.y,vy))*edge(vy,res.y);gl_FragColor=vec4(c.rgb*a,a);}`,
  [['a', 3]], ['res', 'g', 'l0', 'f0', 'R', 'sqy', 'fe', 'claro']);

  // ---------- 2. código + bolhas: pontos com letras do atlas (nítido em cima, desfocado embaixo)
  const AC = 8, AR = 16, AMEIO = 8, CEL = 32;   // atlas 256x512: 8 colunas; linhas 0-7 nítidas, 8-15 desfocadas
  const tex = gl.createTexture();
  const montaAtlas = () => {
    const c = document.createElement('canvas'); c.width = AC * CEL; c.height = AR * CEL; const a = c.getContext('2d');
    a.font = `600 ${(CEL / 1.3).toFixed(1)}px "JetBrains Mono", Consolas, monospace`; a.fillStyle = '#fff';
    CHARS.forEach((ch, i) => a.fillText(ch, (i % AC) * CEL + CEL * 0.15, ((i / AC) | 0) * CEL + CEL * 0.8));
    a.filter = 'blur(5px)';   // Safari sem ctx.filter: a metade "desfocada" sai nítida (aceitável) a.drawImage(c, 0, 0, AC * CEL, AMEIO * CEL, 0, AMEIO * CEL, AC * CEL, AMEIO * CEL); a.filter = 'none';
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const pCod = prog(`attribute vec4 g0,g1,g2;uniform vec2 res;uniform float t,dpr,sx,sy,cx,esc,claro,flick,fr,nsol;
    varying vec4 vcol;varying vec2 vcell;varying float vk;${EDGE}${HASH}
    void main(){float W=res.x,H=res.y,desl=-sx*W*.016,deslY=-sy*H*.008,fxC=cx-sx*esc*.02,zona=esc*.42;vk=g2.y;
      if(g2.y>.5){float z=g0.y,y=(1.05-mod(t*g0.z+g0.w,1.15))*H,x=g0.x*W+desl*(1.2-z),r=g2.z*(1.4-z);
        if(abs(x-fxC)<zona*.8){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=0.;return;}
        vcol=claro>.5?vec4(30.,60.,140.,.16*255.)/255.:vec4(170.,205.,255.,.2*255.)/255.;vcol.a*=edge(y,H);vcell=vec2(0.);
        gl_PointSize=r*6.*dpr;vec2 q=vec2(x,y)/res*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);return;}
      float z=g0.y,s=1./(.8+z*1.2),fs=12.*s,lh=fs*1.08,i=g1.x,n=g1.y,fl=g1.w;bool perto=z<.5,cab=i<2.;
      float cy=1.55-mod(t*g0.z+g0.w,1.8+n*.03);
      float x0=W*.5+g0.x*W*.5*s+desl*(1.2-z),y0=H*(.5+(cy-.5)*s)+deslY*(1.2-z),dx=abs(x0-fxC)/zona,y=y0+i*lh;
      float pisca=sin(t*(3.+mod(fl,5.))+fl*7.),f=cab?1.:pow(1.-i/n,1.3)*(.35+.65*max(0.,pisca));
      float sobe=clamp((H*.96-y)/(H*.16),0.,1.),topo=clamp((y-H*.02)/(H*.32),0.,1.),mz=min(1.,(dx-.72)/.35);
      float a=(perto?.95:.7)*(1.-z*.45)*(claro>.5?.75:1.)*mz*f*sobe*(.2+.8*topo)*((flick>0.&&hash(fl+fr)<.4)?.3:1.);
      if(dx<.72||pisca<-.55||a<.03){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=0.;return;}
      float x=x0+(y-H*.5)*.035*(1.-z*.5);bool blur=!(perto&&!cab&&y>H*.36);float dw=fs*1.3;
      float ch=g1.z,k=floor(t*3.+fl*5.);if(hash(k*1.7+fl)<.08)ch=floor(hash(k+fl*3.1)*nsol);
      vcell=vec2(mod(ch,${AC}.),floor(ch/${AC}.)+(blur?${AMEIO}.:0.));
      vec3 c=g2.x>.5?(cab?vec3(255.,190.,140.):vec3(255.,130.,60.)):claro>.5?(cab?vec3(11.,20.,38.):vec3(30.,50.,100.)):(cab?vec3(245.,250.,255.):vec3(150.,195.,255.));
      vcol=vec4(c/255.,a*edge(y,H));gl_PointSize=dw*dpr;vec2 q=vec2(x+.35*dw,y-.3*dw)/res*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}`,
  `precision mediump float;uniform sampler2D tex;varying vec4 vcol;varying vec2 vcell;varying float vk;
    void main(){float a;if(vk>.5){a=vcol.a*max(0.,1.-length(gl_PointCoord-.5)*2.);}
      else a=vcol.a*min(1.,texture2D(tex,(vcell+gl_PointCoord)/vec2(${AC}.,${AR}.)).a*1.7);gl_FragColor=vec4(vcol.rgb*a,a);}`,
  [['g0', 4], ['g1', 4], ['g2', 4]], ['res', 't', 'dpr', 'sx', 'sy', 'cx', 'esc', 'claro', 'flick', 'fr', 'nsol', 'tex']);

  // ---------- 3. rosto: pontos com posição, normal e brilho fixos; todo o resto no shader
  const pRosto = prog(`attribute vec4 a0,a1,a2,a3;
    uniform vec2 res,g0,lp,gli;uniform vec4 rot;uniform float dpr,esc,t,sp,varre,pisc,claro,fe,rmax,foco;
    varying vec4 vc;varying float vg,vsz,vh;${EDGE}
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
      a*=edge(P.y,res.y);
      vh=claro>.5?1.:2.2;vsz=rr*2.*dpr;
      vc=vec4(col,a*min(1.,vsz*vsz));vg=(1.-claro)*min(1.,.25*Bc+.6*luz+.8*v);
      gl_PointSize=a>.003?max(vsz*vh,1.):0.;
      vec2 c=P/res*2.-1.;gl_Position=a>.003?vec4(c.x,-c.y,0.,1.):vec4(2.,2.,0.,1.);
    }`,
  `precision mediump float;varying vec4 vc;varying float vg,vsz,vh;
    void main(){float r=length(gl_PointCoord-.5)*2.*vh;
      float a=vc.a*clamp((1.-r)*vsz*.5+.5,0.,1.);
      if(vh>1.){float d=max(0.,1.-(r-1.)/(vh-1.));a=max(a,vc.a*vg*.32*d*d);}
      gl_FragColor=vec4(vc.rgb*a,a);}`,
  [['a0', 4], ['a1', 4], ['a2', 4], ['a3', 4]], ['res', 'g0', 'lp', 'gli', 'rot', 'dpr', 'esc', 't', 'sp', 'varre', 'pisc', 'claro', 'fe', 'rmax', 'foco']);

  if (!pMapa || !pCod || !pRosto) { estatico(); return; }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  montaAtlas(); if (document.fonts) document.fonts.ready.then(() => { montaAtlas(); agenda(); });

  // ---------- estado
  let W = 0, H = 0, rs = 1, imR = null, imN = null, mundo = null, nP = 0, passo = 4, cx = 0, cy = 0, esc = 1;
  let mx = 0, my = 0, sx = 0, sy = 0, px = null, py = null, lx = 0, ly = 0, vis = false, pend = false, tAnt = 0, dentro = false;
  let flick = 0, proxFlick = 2, glitch = 0, glitchY = 0, vx = '', vy = '';

  const ler = (im, n) => { const o = document.createElement('canvas'); o.width = o.height = n; const c = o.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0, n, n); return c.getImageData(0, 0, n, n).data; };
  const montaCodigo = (mob) => {
    const nc = Math.round((mob ? 60 : Q[nivel].cols)), nb = mob ? 10 : 22, d = [];
    for (let b = 0; b < nb; b++) d.push(Math.random(), Math.random(), 0.03 + Math.random() * 0.08, Math.random() * 1.15, 0, 0, 0, 0, 0, 1, 2 + Math.random() * 7, 0);
    const cols = Array.from({ length: nc }, () => ({ z: Math.random() })).sort((a, b) => b.z - a.z);   // do fundo para a frente
    for (const c of cols) {
      const n = 14 + (Math.random() * 30 | 0), ch = texto(n), wx = Math.random() * 2.4 - 1.2, v = (0.18 + Math.random() * 0.5) * (1.25 - c.z * 0.6);
      const fase = Math.random() * (1.8 + n * 0.03), q = Math.random() < 0.06 ? 1 : 0;
      for (let i = 0; i < n; i++) d.push(wx, c.z, v, fase, i, n, CI[ch[i]] ?? 0, Math.random() * 6.283, q, 0, 0, 0);
    }
    pCod.envia(new Float32Array(d));
  };
  const montaMapa = () => {
    if (!mundo) return; const d = [];
    const anel = (r, k) => { for (let q = 0; q + 3 < r.length; q += 2) d.push(r[q], r[q + 1], k, r[q + 2], r[q + 3], k); };
    for (let lat = -80; lat <= 80; lat += 20) { const r = []; for (let lon = -180; lon <= 180; lon += 6) r.push(lon, lat); anel(r, 0); }
    for (let lon = -180; lon < 180; lon += 20) { const r = []; for (let lat = -88; lat <= 88; lat += 6) r.push(lon, lat); anel(r, 0); }
    for (const r of mundo.paises) anel(r, 1);
    anel(mundo.brasil[0], 2);
    pMapa.envia(new Float32Array(d));
  };
  let rmaxK = 0.44;
  const monta = () => {
    rs = Math.min(devicePixelRatio || 1, Q[nivel].res);
    const r = sec.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = Math.round(W * rs); cv.height = Math.round(H * rs); gl.viewport(0, 0, cv.width, cv.height);
    const mob = W < 760;
    montaCodigo(mob);
    if (!imR || !imN) return;
    // (17/12) celular no estilo do TEAM da lusion: rosto grande, centrado na primeira tela (passa um pouco das laterais)
    const lado = mob ? Math.min(W * 1.45, innerHeight * 0.86) : Math.min(H * 0.64, W * 0.42);
    cx = W * (mob ? 0.5 : 0.4); cy = mob ? innerHeight * 0.47 : H * 0.47; esc = lado;
    passo = mob ? Math.max(3, Math.round(lado / 130 * Q[nivel].passo)) : Math.max(4, Math.round(lado / 105 * Q[nivel].passo));   // (17/12) celular: pontos finos e densos, como na lusion
    rmaxK = mob ? 0.34 : 0.44;
    const n = Math.round(lado / passo), A = ler(imR, n), N = ler(imN, n), d = [];
    const Lk = [-0.78, 0.3, 0.55], lk = Math.hypot(...Lk);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4, prof = A[k + 1] / 255; if (prof < 0.1) continue;
      const v = j / n, fade = v > 0.76 ? Math.max(0, 1 - (v - 0.76) / 0.24) : 1; if (fade <= 0) continue;
      const a = A[k] / 255, nx = N[k] / 127.5 - 1, ny = -(N[k + 1] / 127.5 - 1), nz = N[k + 2] / 127.5 - 1;
      const key = Math.max(0, (nx * Lk[0] + ny * Lk[1] + nz * Lk[2]) / lk);
      const cabelo = v < 0.42 && a < 0.33 ? 0.4 : 1, var_ = 0.55 + Math.random() * 0.75;
      const b = Math.min(1.2, (0.06 + Math.pow(a, 0.8) * (0.12 + 1.25 * Math.pow(key, 1.7))) * cabelo * var_);
      const ang = Math.random() * 6.283, dist = 160 + Math.random() * 420;
      d.push(i / n - 0.5, v - 0.5, (prof - 0.5) * 0.3, b, nx, ny, nz, fade, cabelo, Math.min(1, (1 - a) * (0.55 + 0.45 * (1 - key)) * cabelo * var_), Math.random() * 6.283, b > 0.25 ? 1 : 0,
        Math.cos(ang) * dist, Math.sin(ang) * dist - 140, (Math.random() - 0.5) * 600, Math.random() * 97);
    }
    pRosto.envia(new Float32Array(d)); nP = pRosto.n;
  };

  // ---------- quadro: só atualiza números e manda desenhar
  const pinta = (now) => {
    const dt = Math.min(0.05, (now - (tAnt || now)) / 1000); tAnt = now; const t = calmo ? 0 : (now / 1000) % 3600;
    const claro = claroAgora(), cl = claro ? 1 : 0;
    { const G = window.RS_GIRO; if (toque && G && G.ativo) { mx = G.x * 1.2; my = G.y; } }   // (17/12) celular: o giroscópio gira o rosto
    sx += (mx - sx) * 0.06; sy += (my - sy) * 0.06;
    { const a = sx.toFixed(3), b = sy.toFixed(3); if (a !== vx || b !== vy) { vx = a; vy = b; sec.style.setProperty('--sx', a); sec.style.setProperty('--sy', b); } }
    const r = sec.getBoundingClientRect();
    const e = calmo ? 1 : Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * 0.85))), sp = (1 - e) ** 3;
    if (!calmo) {
      proxFlick -= dt; if (proxFlick <= 0) { flick = 0.16; proxFlick = 1.4 + Math.random() * 3; if (Math.random() < 0.6) { glitch = 0.22; glitchY = (Math.random() - 0.5) * esc * 0.7; } }
      flick = Math.max(0, flick - dt); glitch = Math.max(0, glitch - dt);
    }
    const piscada = flick > 0 ? 0.55 + 0.45 * Math.round(Math.random()) : 1;
    const alvoX = dentro && px !== null ? px : cx + Math.sin(t * 0.45) * esc * 0.3, alvoY = dentro && py !== null ? py : cy + Math.cos(t * 0.33) * esc * 0.2;
    lx += (alvoX - lx) * 0.12; ly += (alvoY - ly) * 0.12;
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (pMapa.n) {
      const R = Math.min(W * 0.62, H * 1.15), U = pMapa.U; pMapa.usa();
      gl.uniform2f(U.res, W, H); gl.uniform2f(U.g, cx - sx * 12, H * 0.98 + R * 0.22 - sy * 6);
      gl.uniform1f(U.l0, -50 - sx * 4 + Math.sin(t * 0.07) * 5); gl.uniform1f(U.f0, -46 + sy * 2); gl.uniform1f(U.R, R); gl.uniform1f(U.sqy, 0.55);
      gl.uniform1f(U.fe, Math.min(1, e * 1.4)); gl.uniform1f(U.claro, cl);
      gl.drawArrays(gl.LINES, 0, pMapa.n);
    }
    { const U = pCod.U; pCod.usa(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.tex, 0);
      gl.uniform2f(U.res, W, H); gl.uniform1f(U.t, t); gl.uniform1f(U.dpr, rs); gl.uniform1f(U.sx, sx); gl.uniform1f(U.sy, sy);
      gl.uniform1f(U.cx, cx); gl.uniform1f(U.esc, esc); gl.uniform1f(U.claro, cl); gl.uniform1f(U.flick, flick); gl.uniform1f(U.fr, Math.random() * 100); gl.uniform1f(U.nsol, SOLTOS.length);
      gl.drawArrays(gl.POINTS, 0, pCod.n); }
    if (nP) {
      const yaw = sx * 0.16 + Math.sin(t * 0.3) * 0.03, pit = -sy * 0.07, U = pRosto.U; pRosto.usa();
      gl.uniform2f(U.res, W, H); gl.uniform2f(U.g0, cx - sx * 10, cy - sy * 6); gl.uniform2f(U.lp, lx, ly); gl.uniform2f(U.gli, glitch, glitchY);
      gl.uniform4f(U.rot, Math.cos(yaw), Math.sin(yaw), Math.cos(pit), Math.sin(pit)); gl.uniform1f(U.dpr, rs); gl.uniform1f(U.esc, esc); gl.uniform1f(U.t, t);
      gl.uniform1f(U.sp, sp); gl.uniform1f(U.varre, ((t * 0.16) % 1.6 - 0.3) * esc * 1.2 - esc * 0.6); gl.uniform1f(U.pisc, piscada); gl.uniform1f(U.claro, cl);
      gl.uniform1f(U.fe, 0.3 + 0.7 * e); gl.uniform1f(U.rmax, passo * rmaxK); gl.uniform1f(U.foco, esc * 3);
      gl.drawArrays(gl.POINTS, 0, nP);
    }
  };

  // ---------- laço + qualidade automática (desce um nível a cada ~1,2 s lento; no fim, imagem parada)
  let ema = 16, lento = 0, tL = 0;
  const governa = (now) => { const d = now - tL; tL = now; if (!(d > 0 && d < 250)) return; ema += (d - ema) * 0.08;
    if (ema < 24) { lento = 0; return; } lento += d;
    if (lento > 1200) { lento = 0; ema = 16; if (nivel < Q.length - 1) { nivel++; monta(); } } };   // (17/12) nunca vira imagem parada: fica no degrau mais leve
  const laco = (now) => { pend = false; if (parado) return; governa(now); pinta(now); if (vis && !calmo) agenda(); };
  const agenda = () => { if (!pend && !parado) { pend = true; requestAnimationFrame(laco); } };
  window.RS_SOBRE = { nivel: () => (parado ? 'parado' : nivel), pontos: () => nP, letras: () => pCod.n };
  new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (vis) { tAnt = 0; tL = 0; agenda(); } }, { rootMargin: '120px 0px' }).observe(sec);
  if (!toque) addEventListener('pointermove', (ev) => {
    mx = ev.clientX / innerWidth * 2 - 1; my = ev.clientY / innerHeight * 2 - 1;
    const r = cv.getBoundingClientRect(); px = ev.clientX - r.left; py = ev.clientY - r.top; dentro = py > 0 && py < r.height;
  }, { passive: true });
  document.addEventListener('rs:luz', agenda);
  cv.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); estatico(); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!parado) { monta(); agenda(); } }, 150); });
  let faltam = 2; const pronto = () => { if (--faltam === 0) { monta(); agenda(); } };
  const a0 = new Image(), b0 = new Image();
  a0.onload = () => { imR = a0; pronto(); }; b0.onload = () => { imN = b0; pronto(); };
  a0.src = 'assets/img/sobre-rosto.webp?v=1212b'; b0.src = 'assets/img/sobre-normal.webp?v=1212b';
  fetch('assets/img/mundo.json?v=1212a').then((r) => r.json()).then((j) => { mundo = j; montaMapa(); agenda(); }).catch(() => {});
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
