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

  // (17/12) celular: o mesmo 3D, guiado pelo giroscópio (window.RS_GIRO, main.js); o card no meio da tela é o que mexe
  const giroCel = !ponteiroFino && matchMedia('(max-width: 760px)').matches && 'DeviceOrientationEvent' in window;
  if (ponteiroFino || giroCel) {
    // parallax de profundidade (03/12, como no lusion): o objeto da frente (recorte em frente-<slug>.webp) anda mais
    // que o fundo; ao entrar, um desfoque rápido com pulinho. Cards sem recorte seguem só com o zoom.
    const FRENTE = new Set();   // (desligado: o recorte por cima ficou evidente; substituído pelo mapa de profundidade)
    const estado = cards.map((a) => {
      const img = a.querySelector('.img img'), m = img && img.getAttribute('src').match(/card-([a-z0-9-]+)\.webp/);
      let frente = null;
      if (m && FRENTE.has(m[1])) {
        frente = document.createElement('img'); frente.className = 'frente'; frente.alt = ''; frente.setAttribute('aria-hidden', 'true');
        frente.loading = 'lazy'; frente.src = img.getAttribute('src').replace('card-' + m[1], 'frente-' + m[1]).replace(/\?.*$/, '');
        img.after(frente); a.classList.add('com-frente');
      }
      return { a, img, frente, zoom: new Mola(1.6, 0.9, 0.4, 1), px: new Mola(2.5, 0.5, 2, 0), py: new Mola(2.5, 0.5, 2, 0), alvo: 1, mx: 0, my: 0 };
    });
    if (ponteiroFino) estado.forEach((s) => {
      s.a.addEventListener('pointerenter', () => { s.alvo = 1.04; const box = s.a.querySelector('.img'); if (s.prof) return; box.classList.remove('pulo'); void box.offsetWidth; box.classList.add('pulo'); });
      s.a.addEventListener('pointerleave', () => { s.alvo = 1; s.mx = 0; s.my = 0; });
      s.a.addEventListener('pointermove', (e) => { const b = s.a.querySelector('.img').getBoundingClientRect(); s.mx = ((e.clientX - b.left) / b.width - 0.5) * -14; s.my = ((e.clientY - b.top) / b.height - 0.5) * -14; });
    });
    // ---------- profundidade (03/12): mapa de profundidade (Depth Anything) → cada pixel anda conforme a distância.
    // Uma tela WebGL só, que entra no card sob o mouse. Perto anda mais, longe quase parado, sem borda de recorte.
    const PENDULO = { 'pavoni-jcb': { y: -0.55, x: [0.52] }, 'pavoni-zf-caterpillar': { y: -0.5, x: [0.0709, 0.1188, 0.1525], b: 0.74 } };   // b: onde as correntes encostam embaixo (lá o balanço vai a zero)   // (11/12) objeto pendurado que balança: ponto de apoio (uv do card, acima do quadro)
    const FUMACA = new Set();   // (10/12) fumaça procedural: desligada a pedido do Ricardo (código fica pronto; para ligar, pôr o slug aqui + homem.png no nb3-cards)
    const PROF = new Set(['pavoni-green-friday', 'pavoni-camisa-pistao', 'pavoni-zf-caterpillar', 'pavoni-jcb', 'pavoni-john-deere', 'pavoni-mini-escavadeira', 'marca-pavoni', 'marca-media-portal', 'marca-orayon', 'media-portal', 'klave', 'curso-abertura', 'megatech', 'hidrovolt', 'brasvep', 'iluminando', 'ia-arara', 'ia-comercial', 'ory-molguino', 'ory-persona']);
    const SOMBRA = { 'klave': 0.3, 'marca-media-portal': 0.24, 'marca-pavoni': 0.14, 'marca-orayon': 0.22 };   // força da sombra (0 = sem)
    const gl3 = (() => {
      const cv = document.createElement('canvas'); cv.className = 'prof-gl';
      const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false }); if (!gl) return null;
      const sh = (tp, src) => { const o = gl.createShader(tp); gl.shaderSource(o, src); gl.compileShader(o); return o; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}'));
      // 04/12: deslocamento limitado (para baixo bem menos), sombra que o objeto da frente projeta no fundo,
      // e foco de câmera: entra com a frente desfocada e o foco "puxa" para o objeto, desfocando o fundo.
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 u;uniform sampler2D cor,prof,fundo,pfun,rec,luz,glo,pfr;uniform vec2 m,esc,ofs,lp;uniform float z,f,bl,ai,sw,pv,lo,zp,fb,ff,fr,nb,kf,li,tm,fu,fz,mv,pn,pb;uniform vec2 cam,zc,pp;uniform vec4 pd4,px4;
        vec3 borra(sampler2D s,vec2 t,float r){vec3 c=texture2D(s,clamp(t,.001,.999)).rgb;float w=1.;if(r>.0003)for(int i=0;i<40;i++){float fi=float(i);float an=fi*2.39996;vec2 o=vec2(cos(an),sin(an)*ai)*sqrt((fi+.5)/40.)*r;c+=texture2D(s,clamp(t+o,.001,.999)).rgb;w+=1.;}return c/w;}
        // frente desfocada junto com a própria máscara (cor ponderada pelo recorte): sem contorno duro e sem puxar cor do fundo
        vec4 borraF(vec2 t,float r){vec2 tt=clamp(t,.001,.999);float m=texture2D(rec,tt).r;vec3 c=texture2D(cor,tt).rgb*m;float sm=m,w=1.;
          if(r>.0003)for(int i=0;i<40;i++){float fi=float(i);float an=fi*2.39996;vec2 o=clamp(t+vec2(cos(an),sin(an)*ai)*sqrt((fi+.5)/40.)*r,.001,.999);float mm=texture2D(rec,o).r;c+=texture2D(cor,o).rgb*mm;sm+=mm;w+=1.;}
          return vec4(c/max(sm,.0001),sm/w);}
        float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*ru(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
        // fumaça (10/12 v2): sobe devagar e enrola; o mouse espalha e dissipa (mais quanto mais rápido ele anda), não puxa
        float fum(vec2 p){vec2 dm=(p-lp)*vec2(ai,1.);float md=dot(dm,dm);float tt=tm*.6;
          vec2 s=vec2(p.x*ai,p.y)*1.8;vec2 w=vec2(fbm(s+vec2(0.,tt*.10)),fbm(s+vec2(5.2,1.3+tt*.08)));
          w+=normalize(dm+.0001)*exp(-md*25.)*(.3+1.2*mv);
          float n=fbm(s*1.2+w*1.4+vec2(tt*.015,tt*.14));float d=smoothstep(.34,.86,n);d=pow(d,1.4);
          return d*(1.-(.3+.6*mv)*exp(-md*30.));}
        float D(vec2 t){vec2 e=vec2(.005,.005*ai);float h=texture2D(prof,t).r;
          h=max(h,texture2D(prof,t+vec2(e.x,0.)).r);h=max(h,texture2D(prof,t-vec2(e.x,0.)).r);
          h=max(h,texture2D(prof,t+vec2(0.,e.y)).r);h=max(h,texture2D(prof,t-vec2(0.,e.y)).r);return h;}
        void main(){
          vec2 q=(u-.5)/z+.5; q=q*esc+ofs;                      // zoom + encaixe "cover"
          vec2 mm=m*(1.-.35*abs(m));                            // freio suave nas pontas
          mm.y*=mm.y>0.?.55:.3;                                 // vertical menor; mouse embaixo quase não desce
          vec2 d=mm*.024*kf+cam;                               // kf: 3× nos cards em camadas (NB3)                                  // cam: a câmera desce no clique
          // 04/12: sem borda estranha no que está perto: o pivô é o objeto principal (ele fica firme e o fundo anda),
          // a profundidade é "engordada" nas bordas (o contorno vai junto com o objeto) e os extremos são suavizados
          vec2 t=q; float h; vec3 c; vec3 bgN=vec3(0.); vec2 tF=q; float aN=0.,hN=0.;
          if(nb>.5){
            // (10/12) camadas do Nano Banana 3: o fundo (já com as sombras que caem em superfícies) anda pela profundidade dele;
            // a frente (card × recorte) anda pela própria e cobre o fundo; nada estica. Glow anda com a frente.
            float hb=texture2D(pfun,q).r-pv; vec2 tb=clamp(q+d*hb/(1.+1.5*abs(hb)),.001,.999);
            vec2 tf=q; for(int i=0;i<5;i++){float hh=texture2D(pfr,tf).r-pv;hh=hh/(1.+1.5*abs(hh));tf=q+d*hh;} tf=clamp(tf,.001,.999);
            float a=texture2D(rec,tf).r;
            // (11/12) pêndulo: o que está marcado no alfa do mapa de luz (objeto pendurado + correntes) gira em volta de pp
            if(pn>0.){float aO=a*(1.-step(.6,texture2D(luz,tf).a));float best=aO;vec2 bt=tf;
              for(int k=0;k<4;k++){if(float(k)>=pn)break;float an=pd4[k];vec2 qr;
                if(pb>0.){qr=q+vec2(an*(q.y-pp.y)*(1.-smoothstep(pb-.18,pb,q.y))/ai,0.);}
                else{vec2 c0=vec2(px4[k],pp.y);vec2 v=(q-c0)*vec2(ai,1.);float cs=cos(an),sn=sin(an);v=vec2(cs*v.x+sn*v.y,-sn*v.x+cs*v.y);qr=c0+v/vec2(ai,1.);}
                vec2 tr=qr; for(int i=0;i<5;i++){float hh=texture2D(pfr,tr).r-pv;hh=hh/(1.+1.5*abs(hh));tr=qr+d*hh;} tr=clamp(tr,.001,.999);
                float mt=1.-step(.06,abs(texture2D(luz,tr).a-(1.-float(k)*32./255.)));
                float aP=texture2D(rec,tr).r*mt; if(aP>best||(aP>0.&&aP==best)){best=aP;bt=tr;}}
              tf=bt;a=best;}
            float hB=texture2D(pfun,tb).r, hF=texture2D(pfr,tf).r;
            float rb=min(max(f-hB,0.)*bl+max(hB-f,0.)*bl*fr,2.2)*.006, rf=min(max(f-hF,0.)*bl+max(hF-f,0.)*bl*fr,2.2)*.006;
            // fundo limpo (nb3_cards: card longe do objeto + placa em volta dele) + glow (luz de borda) andando com a frente
            vec3 bg=borra(fundo,tb,rb)+(fz>.5?vec3(0.):texture2D(glo,tf).rgb);
            vec4 fr4=borraF(tf,rf); if(pn==0.) a=rf>.0003?fr4.a:a;
            c=mix(bg, fr4.rgb, a); bgN=bg; tF=tf; aN=a; hN=hF;
            // luz discreta do mouse, só no objeto da frente (só soma; a luz da imagem fica como está)
            vec2 dl=(lp-u)*vec2(ai,1.); float dd=dot(dl,dl);
            vec3 n=normalize(mix(vec3(0.,0.,1.),texture2D(luz,tf).rgb*2.-1.,a)), L=normalize(vec3(dl,.35));
            c+=vec3(1.,.97,.9)*li*(max(dot(n,L),0.)*.5+pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),30.)*.8)*a/(1.+dd*9.);
            t=mix(tb,tf,a); h=mix(hB,hF,a);
            // fumaça só em volta/atrás do homem (máscara) e, pela profundidade, na frente das prateleiras e atrás do homem, pedestal e mesa
            if(fz>.5&&fu>0.){float fm=fum(tb)*texture2D(glo,tb).r*(1.-smoothstep(.55,.63,h))*fu;
              c=mix(c,vec3(.36,.82,.44),fm*.42)+vec3(.10,.42,.16)*fm*.2;}
          } else {
          for(int i=0;i<5;i++){float hh=D(t)-pv;hh=hh/(1.+1.5*abs(hh));t=q+d*hh;}
          h=texture2D(prof,t).r;
          float r=min(max(f-h,0.)*bl+max(h-f,0.)*bl*fr,2.2)*.006;   // fr=0 no clique: a frente nunca desfoca                     // raio do desfoque pela distância do plano de foco
          c=borra(cor,t,r);
          }
          // sombra suave e curta (para logos chapados): média de 6 amostras perto do ponto, força por card (sw)
          if(sw>0.&&nb>.5){vec2 so=vec2(-.006,-.009)+mm*.004;float oc=0.;   // (11/12) em camadas: a sombra sai da camada da frente (anda junto, sem cópia parada)
            for(int i=0;i<6;i++){float an=float(i)*1.0472;oc+=texture2D(rec,tF+so+vec2(cos(an),sin(an)*ai)*.005).r;}
            c*=1.-smoothstep(0.,.9,oc/6.)*sw*(1.-aN);}
          else if(sw>0.){vec2 so=vec2(-.006,-.009)+mm*.004;float oc=0.;
            for(int i=0;i<6;i++){float an=float(i)*1.0472;oc+=max(texture2D(prof,t+so+vec2(cos(an),sin(an)*ai)*.004).r-h,0.);}
            c*=1.-smoothstep(0.,.25,oc/6.)*sw;}
          // clique (04/12 v2, em camadas): o objeto inteiro, com uma margem macia, vira uma camada da frente que cresce
          // mais que o fundo e cobre o próprio lugar (nada corta); o fundo fica atrás, desfocado, e some no fim
          // (10/12) clique nos cards NB3: a frente (mesmo recorte da composição) cresce nítida sobre a placa de fundo desfocada,
          // sem a cópia da frente no lugar antigo (era isso que desencontrava o desfoque da imagem)
          // só o que está perto (homem, pedestal, mesa) cresce; peças lá atrás ficam com o fundo e desfocam junto
          if(zp>0.&&nb>.5){vec2 z2=clamp(zc+(tF-zc)/(1.+zp),.001,.999);float lim=lo+(pv-lo)*.6;
            float mk=smoothstep(.12,.6,texture2D(rec,z2).r)*smoothstep(lim-.06,lim+.02,texture2D(pfr,z2).r);
            float lg=aN*(1.-smoothstep(lim-.06,lim+.02,hN));
            vec3 bz=mix(bgN,borra(cor,tF,min(max(f-hN,0.)*bl,2.2)*.006),lg);
            c=mix(bz,texture2D(cor,z2).rgb,mk)*(1.-ff);}   // o fundo fica (desfocado) até o fim; tudo escurece junto
          else if(zp>0.){vec2 tf=zc+(t-zc)/(1.+zp);
            float hm=texture2D(prof,tf).r,ha=0.;
            for(int k=0;k<8;k++){float an=float(k)*.7854;vec2 o=vec2(cos(an),sin(an)*ai);
              hm=max(hm,texture2D(prof,tf+o*.006).r);ha+=texture2D(prof,tf+o*.003).r;}
            float mk=smoothstep(pv-.34,pv-.1,mix(hm,ha/8.,.35));
            vec3 cf=texture2D(cor,clamp(tf,.001,.999)).rgb;
            float hf=texture2D(prof,tf).r, of=smoothstep(lo,pv-.05,hf);   // a margem que é fundo apaga junto com o fundo
            vec3 cb=c*(1.-fb);
            cf=mix(mix(cb,cf,.35)*(1.-fb),cf*(1.-ff),of);
            c=mix(cb,cf,mk);}
          gl_FragColor=vec4(c,1.);
        }`));
      gl.linkProgram(pr); gl.useProgram(pr);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
      const U = (n) => gl.getUniformLocation(pr, n); const uM = U('m'), uZ = U('z'), uE = U('esc'), uO = U('ofs'), uF = U('f'), uB = U('bl'), uA = U('ai'), uS = U('sw'), uP = U('pv'), uC = U('cam'), uL = U('lo'), uZp = U('zp'), uFb = U('fb'), uFf = U('ff'), uZc = U('zc'), uFr = U('fr');
      gl.uniform1i(U('cor'), 0); gl.uniform1i(U('prof'), 1);
      const CAM = ['fundo', 'pfun', 'rec', 'luz', 'glo', 'pfr']; CAM.forEach((n, i) => gl.uniform1i(U(n), 2 + i));
      const uNb = U('nb'), uKf = U('kf'), uLi = U('li'), uLp = U('lp'), uTm = U('tm'), uFu = U('fu'), uFz = U('fz'), uMv = U('mv'), uPd = U('pd4'), uPx = U('px4'), uPn = U('pn'), uPb = U('pb'), uPp = U('pp');
      const vazio = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t; })();
      let listaNb = null;   // (10/12) cards com camadas do Nano Banana 3 (etapa7/nb3_cards.py → assets/img/nb3/lista.json)
      const cache = {}, pronto = {};
      const tex = (img) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); return t; };
      // (15/12) decodifica fora da linha principal (createImageBitmap) para não travar a rolagem; sem suporte, <img> normal
      const carrega = (src) => (window.createImageBitmap
        ? fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.blob(); }).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))   // mapas técnicos: valores crus (o alfa da luz marca pêndulo e correntes)
        : new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; }));
      const umQuadro = () => new Promise((r) => requestAnimationFrame(() => r()));
      let atual = null, desliga = 0;
      return {
        cv,
        async preparar(s) {
          const base = s.img.getAttribute('src').replace(/card-[^/]*$/, '');
          if (!listaNb) listaNb = fetch(base + 'nb3/lista.json?v=1812q').then((r) => r.json()).catch(() => []);
          if (!cache[s.slug]) cache[s.slug] = listaNb.then((ln) => { const nb = ln.includes(s.slug), b3 = `${base}nb3/${s.slug}-`;
            return Promise.all([carrega(s.img.currentSrc || s.img.src), carrega(nb ? b3 + 'prof.webp?v=1512c' : s.img.getAttribute('src').replace(/card-([a-z0-9-]+)\.webp.*$/, 'prof-$1.webp?v=0305i')),
              nb ? Promise.all(['fundo', 'prof-fundo', 'recorte', 'luz', 'glow', 'prof-frente'].map((f) => carrega(b3 + f + '.webp?v=1512c'))) : null]); })   // (15/12) camadas em WebP: 25 MB → 2,4 MB
            .then(async ([a, p, camadas]) => {
              const k = document.createElement('canvas'); k.width = k.height = 48; const x2 = k.getContext('2d', { willReadFrequently: true }); x2.drawImage(p, 0, 0, 48, 48);
              const v = []; const px = x2.getImageData(0, 0, 48, 48).data; for (let i = 0; i < px.length; i += 4) v.push(px[i] / 255); v.sort((a1, b1) => a1 - b1);
              const perto = v[Math.floor(v.length * 0.93)], longe = v[Math.floor(v.length * 0.15)], lim = longe + (perto - longe) * 0.7;
              let sx = 0, sy = 0, sn = 0; for (let i = 0; i < px.length; i += 4) if (px[i] / 255 >= lim) { const j = i / 4; sx += (j % 48 + 0.5) / 48; sy += (Math.floor(j / 48) + 0.5) / 48; sn++; }
              const zc = sn ? [sx / sn, sy / sn] : [0.5, 0.5];   // centro do objeto da frente: o zoom do clique parte dele
              // envia uma textura por quadro (mandar as 8 de uma vez travava a tela no notebook)
              const tc = tex(a); await umQuadro(); const tp = tex(p); let tn = null;
              if (camadas) { tn = []; for (const im of camadas) { await umQuadro(); tn.push(tex(im)); } }
              return (pronto[s.slug] = { c: tc, p: tp, nb: tn, w: a.naturalWidth || a.width, h: a.naturalHeight || a.height, perto, longe, zc });
            }).catch(() => null);
          return cache[s.slug];
        },
        ativo: (s) => !!(atual && atual.s === s),
        camadas: (s) => !!(pronto[s.slug] && pronto[s.slug].nb) && !(atual && atual.s === s && (atual.clique || atual.volta)),   // card NB3: já vem montado, sem zoom nem desfoque ao entrar
        parar() { if (atual && !atual.clique && !atual.volta) { cv.classList.remove('on'); clearTimeout(desliga); atual = null; } },
        async entrar(s) {
          if (atual && atual.s === s) return;
          const t = await this.preparar(s); if (!t || s.alvo === 1 || (rolando() && !giroCel)) return;
          clearTimeout(desliga); const box = s.img.parentElement;
          // (17/12) troca de card: a tela 3D some, é limpa e só volta depois de desenhar o card novo
          // (antes aparecia por um instante a imagem do card anterior dentro do novo)
          cv.classList.remove('on'); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          atual = { s, t, ini: performance.now(), W: box.clientWidth, H: box.clientHeight, ult: '' }; box.appendChild(cv);
          requestAnimationFrame(() => requestAnimationFrame(() => { if (atual && atual.s === s) cv.classList.add('on'); }));
        },
        // saiu: some em 0,3 s e depois para de desenhar de vez (não gasta nada fora do card)
        sair(s) { if (atual && atual.s === s && !atual.clique && !atual.volta) { cv.classList.remove('on'); clearTimeout(desliga); desliga = setTimeout(() => { if (atual && atual.s === s && !cv.classList.contains('on')) atual = null; }, 350); } },
        // volta de um projeto: o mesmo zoom ao contrário (objeto chega primeiro, o fundo aparece e foca, tudo encolhe)
        volta(s, T) {
          const t = pronto[s.slug]; if (!t) return false;
          clearTimeout(desliga); const box = s.img.parentElement;
          atual = { s, t, ini: performance.now() - 2000, W: box.clientWidth, H: box.clientHeight, ult: '', volta: performance.now(), T, cv: 1 }; box.appendChild(cv); cv.classList.add('on');
          return true;
        },
        // clique: sempre liga o 3D (mesmo sem o hover ter ativado, ex.: logo depois de rolar)
        clique(s) {
          if (!atual || atual.s !== s) {
            const t = pronto[s.slug]; if (!t) return false;
            clearTimeout(desliga); const box = s.img.parentElement;
            atual = { s, t, ini: performance.now() - 2000, W: box.clientWidth, H: box.clientHeight, ult: '' }; box.appendChild(cv); cv.classList.add('on');
          }
          atual.clique = performance.now(); return true;
        },
        desenhar(s, x, y, z) {
          if (!atual || atual.s !== s) return;
          // (10/12) no zoom do clique o mouse não mexe na imagem: o deslocamento volta ao centro em ~0,35 s e fica; na volta chega centralizado
          if (atual.volta) { x = 0; y = 0; }
          else if (atual.clique) { if (atual.cx === undefined) { atual.cx = x; atual.cy = y; } const k = Math.min(1, (performance.now() - atual.clique) / 220), e2 = 1 - (1 - k) ** 3; x = atual.cx * (1 - e2); y = atual.cy * (1 - e2); }
          const W = atual.W, H = atual.H, pr = (atual.clique || atual.volta) ? Math.max(Math.min(devicePixelRatio, 1.25), atual.t.w / W) : Math.min(devicePixelRatio, 1.25);   // no clique: resolução cheia da imagem (a página amplia ~3x)
          if (cv.width !== Math.round(W * pr) || cv.height !== Math.round(H * pr)) { cv.width = Math.round(W * pr); cv.height = Math.round(H * pr); }
          gl.viewport(0, 0, cv.width, cv.height);
          const ai = atual.t.w / atual.t.h, ab = W / H; let ex = 1, ey = 1; if (ai > ab) ex = ab / ai; else ey = ai / ab;
          gl.uniform2f(uE, ex, ey); gl.uniform2f(uO, (1 - ex) / 2, (1 - ey) / 2);
          gl.uniform2f(uM, x / 7, y / 7); gl.uniform1f(uZ, z); gl.uniform1f(uA, ai); gl.uniform1f(uS, SOMBRA[s.slug] || 0); gl.uniform1f(uP, atual.t.longe + (atual.t.perto - atual.t.longe) * 0.75);
          // (NB3: passagem de foco frente → fundo um pouco mais marcada, 2.6)
          // foco só na entrada: começa no fundo (frente borrada), em ~0,35 s puxa para o objeto (fundo borrado)
          // e em ~0,6 s tudo fica nítido; daí em diante é só o movimento 3D
          const tt = performance.now() - atual.ini, k = Math.min(1, Math.max(0, (tt - 40) / 320)), e = k * k * (3 - 2 * k);
          const n = Math.min(1, Math.max(0, (tt - 360) / 260)), sai = 1 - n * n * (3 - 2 * n);
          let foco = atual.t.longe + (atual.t.perto - atual.t.longe) * e, borra = (atual.t.nb ? 2.6 : 1.6) * sai, desce = 0, zp = 0, fb = 0, ff = 0, fr = 1;
          if (atual.volta) {    // volta (zoom ao contrário): o tempo corre de 1 para 0
            const c0 = 1 - Math.min(1, (performance.now() - atual.volta) / atual.T);
            if (c0 <= 0) { atual.volta = null; s.px.y = s.px.yd = s.py.y = s.py.yd = 0; s.px.xp = s.mx; s.py.xp = s.my;   // mouse volta a mexer a partir do centro, sem salto
               atual.ini = performance.now() - 2000; if (!atual.s.a.matches(':hover')) this.sair(atual.s); }
            else atual.cv = c0;
          }
          if (atual.clique || atual.volta) {   // clique: foco travado no que está mais perto, fundo desfocando e a câmera descendo
            const c = atual.volta ? atual.cv : Math.min(1, (performance.now() - atual.clique) / 520)   /* (16/12) 850 → 520 ms, junto com o zoom */, ec = c * c * (3 - 2 * c);
            foco = atual.t.perto; borra = 7 * ec; desce = 0.035 * ec; fr = 0;
            const ss = (a0, a1) => { const q = Math.min(1, Math.max(0, (c - a0) / (a1 - a0))); return q * q * (3 - 2 * q); };
            zp = 0.24 * ec;                 // o objeto da frente vem antes (cresce mais que o fundo)
            fb = ss(0.72, 1.0);            // o fundo só some no fim, junto com o escurecer
            ff = atual.volta ? 0 : ss(0.9, 1.05);   // e por último o objeto (na volta o objeto já chega visível)
          }
          // só redesenha se algo mudou (mouse, zoom, foco)
          const chave = `${x.toFixed(2)}|${y.toFixed(2)}|${z.toFixed(4)}|${foco.toFixed(3)}|${borra.toFixed(3)}|${desce.toFixed(4)}|${zp.toFixed(3)}|${fb.toFixed(3)}|${ff.toFixed(3)}|${fr}|${cv.width}`;
          const fumo = FUMACA.has(s.slug) && atual.t.nb, fuA = fumo ? Math.min(1, tt / 900) : 0;   // fumaça: entra em ~0,9 s e anima sempre (redesenha todo quadro)
          // pêndulo: balanço lento sempre + empurrão do mouse na horizontal (mola amortecida); no clique ele para
          const pv0 = PENDULO[s.slug], pend = !!(pv0 && atual.t.nb), ang = [0, 0, 0, 0];
          if (pend) {   // cada peça/corrente tem a própria mola: um pouco mais rápida e com o empurrão do mouse chegando atrasado (uma depois da outra)
            const now = performance.now(), dt = Math.min(0.05, Math.max(0.001, (now - (atual.pt || now - 16)) / 1000)); atual.pt = now;
            const hs = atual.hs || (atual.hs = []); hs.push([now, x]); while (hs.length > 2 && now - hs[1][0] > 400) hs.shift();
            const xEm = (t) => { for (let i = hs.length - 1; i >= 0; i--) if (hs[i][0] <= t) return hs[i][1]; return hs[0][1]; };
            atual.th = atual.th || [0, 0, 0, 0]; atual.om = atual.om || [0, 0, 0, 0]; atual.xa = atual.xa || [x, x, x, x];
            for (let k = 0; k < pv0.x.length; k++) {
              const xk = xEm(now - k * 110), vx = xk - atual.xa[k]; atual.xa[k] = xk;
              if (atual.clique || atual.volta) { atual.th[k] *= 0.85; atual.om[k] *= 0.85; }
              else { atual.om[k] += vx * 0.012 + (-4.5 * (1 + 0.18 * k) * atual.th[k] - 0.9 * atual.om[k]) * dt; atual.th[k] = Math.max(-0.018, Math.min(0.018, atual.th[k] + atual.om[k] * dt)); }   // lento e curto
              ang[k] = atual.th[k] + ((atual.clique || atual.volta) ? 0 : 0.0035 * Math.sin(now / 1000 * (1 + 0.15 * k) + k * 1.7) * Math.min(1, tt / 600));
            }
          }
          if (!fumo && !pend && chave === atual.ult) return; atual.ult = chave;
          gl.uniform4f(uPd, ang[0], ang[1], ang[2], ang[3]); const pxs = pv0 ? pv0.x : []; gl.uniform4f(uPx, pxs[0] || 0, pxs[1] || 0, pxs[2] || 0, pxs[3] || 0);
          gl.uniform1f(uPn, pend ? pxs.length : 0); gl.uniform1f(uPb, pv0 && pv0.b ? pv0.b : 0); gl.uniform2f(uPp, 0.5, pv0 ? pv0.y : -1);
          const dv = Math.hypot(x - (atual.ox ?? x), y - (atual.oy ?? y)); atual.ox = x; atual.oy = y;   // velocidade do mouse → quanto ele dissipa
          atual.mv = Math.max(Math.min(1, dv * 1.5), (atual.mv || 0) * 0.94);
          gl.uniform1f(uTm, fumo ? performance.now() / 1000 % 1000 : 0); gl.uniform1f(uFu, fuA); gl.uniform1f(uFz, fumo ? 1 : 0); gl.uniform1f(uMv, atual.mv);
          gl.uniform1f(uF, foco); gl.uniform1f(uB, borra); gl.uniform2f(uC, 0, desce); gl.uniform1f(uL, atual.t.longe); gl.uniform1f(uZp, zp); gl.uniform1f(uFb, fb); gl.uniform1f(uFf, ff); gl.uniform2f(uZc, atual.t.zc[0], atual.t.zc[1]); gl.uniform1f(uFr, fr);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atual.t.c); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atual.t.p);
          const nb = atual.t.nb; for (let i = 0; i < 6; i++) { gl.activeTexture(gl.TEXTURE2 + i); gl.bindTexture(gl.TEXTURE_2D, nb ? nb[i] : vazio); }
          gl.uniform1f(uNb, nb ? 1 : 0); gl.uniform1f(uKf, nb ? 3 : 1); gl.uniform1f(uLi, 0.15); gl.uniform2f(uLp, 0.5 - x / 14, 0.5 - y / 14);   // lâmpada no mouse (x,y vêm invertidos ×7)
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        },
      };
    })();
    // durante o scroll o 3D fica desligado (só liga com o mouse parado em cima do card)
    let ultRolagem = 0; const rolando = () => performance.now() - ultRolagem < 220;
    addEventListener('scroll', () => { ultRolagem = performance.now(); if (gl3 && !giroCel) gl3.parar(); }, { passive: true });   // (17/12) celular: o card tocado continua em 3D enquanto rola
    if (window.RS && window.RS.lenis) window.RS.lenis.on('scroll', () => { ultRolagem = performance.now(); });
    // pré-carga em fila: um card por vez (o card sob o mouse fura a fila, porque chama preparar direto)
    let filaPre = Promise.resolve();
    const preCarga = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const s = estado.find((x) => x.a === e.target); if (s && gl3) filaPre = filaPre.then(() => gl3.preparar(s)).catch(() => {}); preCarga.unobserve(e.target); }), { rootMargin: '600px 0px' });
    window.RS_PROF = {
      camadas: (a) => { const s = estado.find((x) => x.a === a); return !!(gl3 && s && s.prof && gl3.camadas(s)); },
      clique: (a) => { const s = estado.find((x) => x.a === a); return !!(gl3 && s && s.prof && gl3.clique(s)); },
      // volta: espera a textura (até 0,5 s, o véu escuro cobre) e devolve se o 3D assumiu
      volta: async (a, T) => {
        const s = estado.find((x) => x.a === a); if (!gl3 || !s || !s.prof) return false;
        const t = await Promise.race([gl3.preparar(s), new Promise((r) => setTimeout(() => r(null), 500))]);
        return !!t && gl3.volta(s, T);
      },
    };
    estado.forEach((s) => {
      const m = s.img && s.img.getAttribute('src').match(/card-([a-z0-9-]+)\.webp/); s.slug = m && m[1];
      s.prof = !!(gl3 && s.slug && PROF.has(s.slug));
      if (s.prof) preCarga.observe(s.a);
      if (s.prof && ponteiroFino) {
        s.a.addEventListener('pointerenter', () => gl3.entrar(s));
        s.a.addEventListener('pointermove', () => { if (!rolando() && s.alvo !== 1) gl3.entrar(s); });   // parou de rolar em cima: liga
        s.a.addEventListener('pointerleave', () => gl3.sair(s));
        s.a.addEventListener('pointerover', () => gl3.preparar(s), { once: true });
      }
    });
    // (17/12) celular: o 3D liga quando o dedo encosta no card (zoom + foco de entrada) e daí a inclinação do aparelho mexe;
    // fica ligado mesmo rolando e só desliga quando o card sai da tela ou outro card é tocado
    let celAtual = null, celT = 0;
    const celLiga = (s) => {
      if (celAtual === s) return;
      if (celAtual) { celAtual.alvo = 1; celAtual.mx = 0; celAtual.my = 0; if (celAtual.prof && gl3) gl3.sair(celAtual); }
      celAtual = s; s.alvo = 1.04; if (s.prof && gl3) gl3.entrar(s);
    };
    if (giroCel) estado.forEach((s) => s.a.addEventListener('touchstart', () => celLiga(s), { passive: true }));
    // (18/12 65) celular: o foco de câmera liga sozinho no card que para perto do meio da tela (antes só com o dedo no card)
    if (giroCel) {
      let tAuto = 0;
      const auto = () => {
        if (document.documentElement.classList.contains('menu-cel')) return;
        let melhor = null, dm = innerHeight * 0.3;
        for (const s of estado) { const b = s.img.parentElement.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) continue;
          const d = Math.abs(b.top + b.height / 2 - innerHeight / 2); if (d < dm) { dm = d; melhor = s; } }
        if (melhor) celLiga(melhor);
      };
      addEventListener('scroll', () => { clearTimeout(tAuto); tAuto = setTimeout(auto, 220); }, { passive: true });
      addEventListener('load', () => setTimeout(auto, 600), { once: true });
    }
    window.RS_CEL_PARA = () => { if (celAtual) { const s = celAtual; celAtual = null; s.alvo = 1; s.mx = 0; s.my = 0; if (s.prof && gl3) gl3.sair(s); } };   // (17/12 f) o zoom do clique desliga o 3D do card
    const celEscolhe = (t) => {
      if (!celAtual || t - celT < 200) return; celT = t;
      const b = celAtual.img.parentElement.getBoundingClientRect();
      if (b.bottom < 0 || b.top > innerHeight || document.documentElement.classList.contains('menu-cel')) { const s = celAtual; celAtual = null; s.alvo = 1; s.mx = 0; s.my = 0; if (s.prof && gl3) gl3.sair(s); }
    };
    let t0 = performance.now();
    const laco = (t) => {
      const T = Math.min(0.05, Math.max(0.001, (t - t0) / 1000)); t0 = t;
      if (giroCel) { celEscolhe(t); const G = window.RS_GIRO; if (celAtual && G) { celAtual.mx = -G.x * 7; celAtual.my = -G.y * 7; } }
      for (const s of estado) {
        const z0 = s.zoom.passo(T, s.alvo), z = z0, x = s.px.passo(T, s.mx), y = s.py.passo(T, s.my);
        if (s.prof) {
          if (gl3.ativo(s)) gl3.desenhar(s, x, y, z);
          const tz = Math.abs(z - 1) > 0.0005 ? `scale(${z.toFixed(4)})` : '';
          if (s.img.style.transform !== tz) s.img.style.transform = tz;
          continue;
        }
        if (Math.abs(z - 1) > 0.0005 || Math.abs(x) > 0.05 || Math.abs(y) > 0.05) {
          if (s.frente) {   // fundo quase parado, frente andando bem mais (profundidade)
            s.img.style.transform = `translate3d(${x * 0.35}px,${y * 0.35}px,0) scale(${z})`;
            s.frente.style.transform = `translate3d(${x * 2.4}px,${y * 2.4}px,0) scale(${1 + (z - 1) * 2.2})`;
          } else s.img.style.transform = `translate3d(${x}px,${y}px,0) scale(${z})`;
        } else if (s.img.style.transform) { s.img.style.transform = ''; if (s.frente) s.frente.style.transform = ''; }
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
  // (16/12) a imagem do card é decodificada antes de ele chegar na tela (antes decodificava no quadro em que aparecia: tranco na entrada)
  const decod = new IntersectionObserver((es) => es.forEach((en) => { if (!en.isIntersecting) return; decod.unobserve(en.target);
    en.target.querySelectorAll('img').forEach((im) => { im.loading = 'eager'; if (im.decode) im.decode().catch(() => {}); }); }), { rootMargin: '120% 0px' });
  cards.forEach((a) => decod.observe(a));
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
    return { a, el: a.querySelector('.img'), f, im, dm, m: new Mola(1.7 + (i % 2) * 0.25, 0.92, 0, 0), ab: new Mola(1.5, 0.55, 0, 0.6), lado: 0, w: 0, h: 0 };
  });
  const medir = () => geleia.forEach((g) => {
    const pai = g.a.parentElement.getBoundingClientRect(), r = g.a.getBoundingClientRect();
    g.lado = r.width > pai.width * 0.7 ? 0 : (r.left + r.width / 2 < pai.left + pai.width / 2 ? -1 : 1);   // -1 esquerda, 1 direita, 0 coluna única
    if (!g.el) return; g.w = g.el.offsetWidth; g.h = g.el.offsetHeight;
    for (const [n, v] of [['x', 0], ['y', 0], ['width', g.w], ['height', g.h]]) { g.f.setAttribute(n, v); g.im.setAttribute(n, v); }
  });
  medir(); addEventListener('resize', medir);
  const naTela = new IntersectionObserver((es) => es.forEach((en) => { const g = geleia.find((x) => x.a === en.target); if (g) g.na = en.isIntersecting; }), { rootMargin: '200px 0px' });
  geleia.forEach((g) => naTela.observe(g.a));
  // (16/12) entrada do card na placa de vídeo: a mesma mola de antes é simulada uma vez e vira uma animação do navegador
  // (transform + opacidade, roda no compositor). Antes era calculada no JS a cada quadro e qualquer quadro atrasado virava tranco.
  const entrar = (g) => {
    const m = new Mola(1.5, 0.55, 0, 1); m.y = g.ab.y; m.yd = g.ab.yd; m.xp = 1;
    const T = 1 / 60, pts = [[0, m.y]]; let t = 0;
    for (let i = 1; i < 300; i++) { m.passo(T, 1); t += T; if (i % 2 === 0) pts.push([t, m.y]); if (Math.abs(m.y - 1) < 0.0015 && Math.abs(m.yd) < 0.02) break; }
    const fim = t + T, w = g.w || g.el.offsetWidth;
    const qd = (y, off) => { const o = Math.max(0, y), sx = Math.max(0.002, o), sy = 1 + Math.max(0, 1 - o) * 0.06, tx = -g.lado * w * (1 - sx) / 2;
      return { translate: `${tx.toFixed(1)}px 0px`, scale: `${sx.toFixed(4)} ${sy.toFixed(4)}`, opacity: Math.min(1, 0.35 + o * 0.65 / 0.85), offset: off }; };   // (16/12) translate/scale somam com o transform da gelatina (antes a entrada substituía o transform e o card pulava no fim)
    const k = pts.map(([tt, y]) => qd(y, tt / fim)); k.push(qd(1, 1));
    if (g.anim) g.anim.cancel();
    g.el.style.borderRadius = '15px'; if (g.u) g.u.br = '15px';
    g.anim = g.el.animate(k, { duration: fim * 1000, easing: 'linear' }); g.anim.onfinish = () => { g.anim = null; };
    g.ab.y = 1; g.ab.yd = 0; g.ab.xp = 1; g.ult = null;   // o JS já fica no estado final; a animação cobre por cima até terminar
  };
  let vel = 0; if (lenis) lenis.on('scroll', (e) => { vel = e.velocity || 0; });
  let tp = performance.now();
  const CELG = matchMedia('(max-width: 760px)').matches;
  const gel = (t) => {
    const T = Math.min(0.05, Math.max(0.001, (t - tp) / 1000)); tp = t;
    vel *= Math.exp(-T * 9);
    const alvo = CELG ? 0 : Math.max(-0.16, Math.min(0.16, vel * 0.0045));   // (17/12 57) celular: sem a borracha na rolagem (só a entrada)
    for (const g of geleia) {
      if (!g.el || !g.na) continue;                                // fora da tela: não calcula nada
      const quer = g.a.classList.contains('vis') ? 1 : 0.6;
      if (quer === 1 && g.ab.y < 0.985 && !g.anim) entrar(g);
      const o = Math.max(0, g.ab.passo(T, quer)), fino = Math.max(0, 1 - o);   // fora da tela fica em 60%: a entrada é só a finalização
      const a = g.m.passo(T, alvo), A = Math.min(1.3, Math.abs(a) / 0.16), w = g.w || g.el.offsetWidth;
      const sx = Math.max(0.002, o), sy = 1 + fino * 0.06;
      const tx = -g.lado * w * (1 - sx) / 2;                     // mantém a borda interna (a do meio) parada
      // 04/12 geleia leve (só transform, vai direto para a GPU; saiu o filtro SVG do cilindro, que pesava na CPU):
      // rolando para baixo o card estica para cima e a borda de cima abre; rolando para cima, o contrário.
      // (04/12 v3) sem boing, e as laterais curvam para dentro (como a gelatina do reel), via clip-path só enquanto mexe
      const est = 1 + A * 0.09, abre = (-a * 24).toFixed(2), Ac = Math.min(1, A), org = a >= 0 ? '50% 100%' : '50% 0%';
      const tr = `perspective(1400px) translateX(${tx.toFixed(1)}px) rotateX(${abre}deg) scale(${(sx * (1 + Ac * 0.07)).toFixed(4)},${(sy * est).toFixed(4)})`;
      const br = `${(15 + fino * 40).toFixed(1)}px / ${(15 + fino * 20).toFixed(1)}px`, op = Math.min(1, 0.35 + o * 0.65 / 0.85).toFixed(3);
      let cp = '';
      if (false && A > 0.01 && g.w) {   // (16/12) curva das laterais desligada: o clip-path redesenhava a imagem a cada quadro ao rolar
        const W2 = g.w, H2 = g.h, c = Ac * W2 * 0.035, r = 15;   // as quinas saem (o card alarga 7%) e o meio das laterais volta ao lugar: curva nos dois lados
        cp = `path('M${r},0 L${W2 - r},0 Q${W2},0 ${W2},${r} Q${(W2 - c * 2).toFixed(1)},${H2 / 2} ${W2},${H2 - r} Q${W2},${H2} ${W2 - r},${H2} L${r},${H2} Q0,${H2} 0,${H2 - r} Q${(c * 2).toFixed(1)},${H2 / 2} 0,${r} Q0,0 ${r},0 Z')`;
      }
      const chave = tr + org + br + op + cp;
      if (chave === g.ult) continue; g.ult = chave;                // nada mudou: não mexe no estilo
      const es = g.el.style, u = g.u || (g.u = {});   // (16/12) só escreve as propriedades que mudaram
      if (u.org !== org) es.transformOrigin = u.org = org; if (u.tr !== tr) es.transform = u.tr = tr; if (u.br !== br) es.borderRadius = u.br = br;
      if (u.op !== op) es.opacity = u.op = op; if (u.cp !== cp) es.clipPath = u.cp = cp;
    }
    requestAnimationFrame(gel);
  };
  requestAnimationFrame(gel);

  // ---------- clique (IDA): zoom de câmera na página inteira. A página toda cresce em direção ao card clicado,
  // entortando para o lado do card vizinho e com um pouco de blur, até o card encher a tela; no fim, preto rápido
  // e a página do projeto abre saindo do preto.
  const ease = 'cubic-bezier(.7,0,.25,1)';
  // (15/12) passou o mouse no card: a página dele já começa a baixar, para o preto entre as páginas durar menos
  const pre = new Set();
  cards.forEach((a) => a.addEventListener('pointerenter', () => { const h = a.href; if (!h) return; if (pre.has(h)) return; pre.add(h);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = h; document.head.appendChild(l); }, { passive: true }));
  cards.forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); e.stopPropagation();
    if (a.classList.contains('em-breve')) { a.classList.remove('treme'); void a.offsetWidth; a.classList.add('treme'); return; }   // (16/12) em produção: sem acesso por enquanto
    const img = a.querySelector('.img img'), r = img.parentElement.getBoundingClientRect();
    const src = img.currentSrc || img.src, dur = 550;   // (16/12) 900 → 550 ms
    const pai = a.parentElement.getBoundingClientRect(), lado = r.left + r.width / 2 < pai.left + pai.width / 2 ? 1 : -1;
    const rot = 6 * lado;                                        // card da esquerda tomba para a direita (e vice-versa)
    const palco = document.querySelector('main') || document.body, mr = palco.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const S = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.15;
    const dx = innerWidth / 2 - cx, dy = innerHeight / 2 - cy;
    // (17/12 f) celular: só a imagem do card amplia (camada pequena, sem desfoque); antes a página inteira ampliava
    //   com blur e o telefone não dava conta de redesenhar a cada quadro (lag)
    if (innerWidth < 760) {
      window.RS_CEL_PARA && window.RS_CEL_PARA();
      const lenisC = window.RS && window.RS.lenis; if (lenisC) lenisC.stop();
      const z = document.createElement('div'); z.className = 'zoom-cel';
      z.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:400;border-radius:12px;background:#000 url("${src}") center/cover no-repeat;will-change:transform;pointer-events:none`;
      document.body.appendChild(z);
      z.animate([{ transform: 'none' }, { transform: `translate(${(dx * 0.35).toFixed(1)}px,${(dy * 0.35).toFixed(1)}px) rotate(${rot * 0.3}deg) scale(${(1 + (S - 1) * 0.18).toFixed(3)})`, offset: 0.45 },
        { transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${rot}deg) scale(${S.toFixed(3)})` }], { duration: dur, easing: ease, fill: 'forwards' });
      document.querySelectorAll('.hdr, .gl-fita, .menu').forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * 0.5, easing: 'ease-in', fill: 'forwards' }));
      const veuC = document.createElement('div'); veuC.className = 'veu-volta'; veuC.style.cssText = 'opacity:0;z-index:401'; document.body.append(veuC);
      veuC.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: dur - 280, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
      try { sessionStorage.setItem('rs-zoom', src); sessionStorage.setItem('rs-zoom-rot', String(rot));
        const aqui = location.href.split('#')[0], dest = new URL(a.href, location.href).href.split('#')[0];
        let pil = JSON.parse(sessionStorage.getItem('rs-origens') || '[]').filter((o) => o.dest !== dest && o.url !== dest);
        pil.push({ url: aqui, dest, y: scrollY, card: a.getAttribute('href'), img: src, rot }); sessionStorage.setItem('rs-origens', JSON.stringify(pil.slice(-12))); } catch {}
      setTimeout(() => { location.href = a.href; }, dur + 10);
      return;
    }
    const prof3d = !!(window.RS_PROF && window.RS_PROF.clique(a));   // card com profundidade: o desfoque é do 3D
    const lenis = window.RS && window.RS.lenis; if (lenis) lenis.stop();
    document.documentElement.style.overflow = 'hidden';
    palco.style.transformOrigin = `${(cx - mr.left).toFixed(1)}px ${(cy - mr.top).toFixed(1)}px`;
    palco.style.willChange = 'transform, filter';
    palco.animate([
      { transform: 'translate(0px,0px) rotate(0deg) scale(1)', filter: 'blur(0px)' },
      { transform: `translate(${(dx * 0.35).toFixed(1)}px,${(dy * 0.35).toFixed(1)}px) rotate(${rot * 0.3}deg) scale(${(1 + (S - 1) * 0.18).toFixed(3)})`, filter: prof3d ? 'blur(0px)' : 'blur(0.5px)', offset: 0.45 },
      { transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${rot}deg) scale(${S.toFixed(3)})`, filter: prof3d ? 'blur(0px)' : 'blur(6px)' }], { duration: dur, easing: ease, fill: 'forwards' });
    // o que fica fixo por cima (cabeçalho, fita) some junto
    document.querySelectorAll('.hdr, .gl-fita, .menu, .prox-barra').forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * 0.5, easing: 'ease-in', fill: 'forwards' }));
    const veu = document.createElement('div'); veu.className = 'veu-volta'; veu.style.opacity = '0'; document.body.append(veu);
    veu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: dur - 360, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });   // (15/12) preto entra devagar, junto com o fim do zoom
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
