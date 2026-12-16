/* Página da marca: fundo vivo na cor da marca (fumaça, raios de luz, grade, faíscas) que muda de clima a cada capítulo.
   Cada <section data-cena="n"> pede um clima; ao rolar, o fundo passa suavemente de um para o outro.
   WebGL puro, em meia resolução (a fumaça é macia, não precisa de mais). */
(() => {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas'); cv.className = 'fundo-marca'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { cv.remove(); return; }
  const cor = getComputedStyle(document.body).getPropertyValue('--or').trim() || '#48ff00';
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const fumo = hex(getComputedStyle(document.body).getPropertyValue('--fumo').trim() || cor), rgb = hex(cor), base = hex(getComputedStyle(document.body).getPropertyValue('--bg').trim() || '#03100a');

  // climas: [densidade da fumaça, escala, velocidade, raios de luz, grade no chão, faíscas, brilho, deslocamento do foco y]
  const CENAS = [
    [1.00, 2.4, 1.0, 0.0, 0.0, 0.25, 1.00, 0.45],   // 0 abertura: fumaça cheia
    [0.75, 2.0, 0.8, 0.0, 1.0, 0.50, 0.95, 0.70],   // 1 produto em cena: fumaça baixa + grade correndo no chão
    [0.90, 3.2, 1.6, 1.0, 0.0, 0.90, 1.25, 0.30],   // 2 campanhas: raios de luz, faíscas, mais vivo
    [0.45, 1.6, 0.6, 0.3, 0.6, 0.20, 0.80, 0.55],   // 3 motion e edição: mais escuro e calmo
    [0.70, 2.8, 1.1, 0.6, 0.0, 0.60, 1.05, 0.50],   // 4 mural: misto
  ];
  const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float;varying vec2 v;uniform float t,asp;uniform vec3 ac;uniform float dens,esc,raio,grad,fai,bri,fy;uniform vec3 base,fu;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
    void main(){
      vec2 p=(v-.5)*vec2(asp,1.)*esc;
      vec2 q=vec2(fbm(p+vec2(0.,t*.05)),fbm(p+vec2(5.2,-t*.04)));
      float f=fbm(p+2.4*q+vec2(t*.03,-t*.06));
      float d=smoothstep(.32,.92,f)*dens;
      vec3 c=fu*(.10*d+.34*pow(d,2.6));
      // raios de luz diagonais vindos de cima
      float r=0.;for(int i=0;i<3;i++){float fi=float(i);float x=(v.x-.15-fi*.32)+(1.-v.y)*.35;r+=smoothstep(.06,0.,abs(x+.04*sin(t*.3+fi)))*(.5+.5*sin(t*.5+fi*2.));}
      c+=ac*r*raio*.22*smoothstep(0.,.9,v.y);
      // grade em perspectiva no chão, correndo para a frente
      if(v.y<.42){float z=.42-v.y;vec2 g=vec2((v.x-.5)*asp/z*.18,.06/z+t*.25);vec2 l=abs(fract(g*4.)-.5);float li=smoothstep(.47,.5,max(l.x,l.y));c+=ac*li*grad*.18*smoothstep(0.,.3,z)*smoothstep(.42,.1,z);}
      // faíscas subindo
      vec2 s=vec2(v.x*asp*40.,v.y*24.-t*1.2);vec2 si=floor(s);float hs=h(si);float sp=step(.985,hs)*smoothstep(.35,0.,length(fract(s)-.5));
      c+=ac*sp*fai*(.6+.4*sin(t*3.+hs*40.));
      c*=bri*smoothstep(1.35,.15,length(v-vec2(.5,fy)));
      gl_FragColor=vec4(c+base*(1.-d*.4),1.);
    }`;
  const sh = (tp, src) => { const s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['t', 'asp', 'ac', 'fu', 'base', 'dens', 'esc', 'raio', 'grad', 'fai', 'bri', 'fy'].forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });
  gl.uniform3f(U.ac, rgb[0], rgb[1], rgb[2]); gl.uniform3f(U.base, base[0], base[1], base[2]); gl.uniform3f(U.fu, fumo[0], fumo[1], fumo[2]);
  const ESC = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 ? 0.35 : 0.5;
  const medir = () => { cv.width = Math.max(2, Math.round(innerWidth * ESC)); cv.height = Math.max(2, Math.round(innerHeight * ESC)); gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(U.asp, innerWidth / innerHeight); };
  medir(); addEventListener('resize', medir);

  // clima atual = o da seção no meio da tela; os parâmetros deslizam até ele
  const secoes = [...document.querySelectorAll('[data-cena]')];
  const atual = CENAS[0].slice(); let alvo = CENAS[0];
  const escolhe = () => {
    const meio = innerHeight * 0.5; let melhor = null, dist = 1e9;
    for (const s of secoes) { const r = s.getBoundingClientRect(); const d = r.top <= meio && r.bottom >= meio ? 0 : Math.min(Math.abs(r.top - meio), Math.abs(r.bottom - meio)); if (d < dist) { dist = d; melhor = s; } }
    if (melhor) { alvo = CENAS[+melhor.dataset.cena] || CENAS[0]; document.body.dataset.cenaAtual = melhor.dataset.cena; }
  };
  let t0 = performance.now(), tt = 0, ult = 0;
  // (15/12) a fumaça é lenta: 30 quadros/s bastam (metade do trabalho da placa de vídeo); no notebook fraco, resolução menor
  let ultQ = 0;
  const quadro = (agora) => {
    requestAnimationFrame(quadro);
    if (document.hidden || agora - ultQ < 32) return; ultQ = agora;
    const dt = Math.min(0.05, (agora - t0) / 1000); t0 = agora; tt += reduz ? 0 : dt * atual[2];
    if (agora - ult > 120) { escolhe(); ult = agora; }
    const k = 1 - Math.exp(-dt * 1.6); for (let i = 0; i < atual.length; i++) atual[i] += (alvo[i] - atual[i]) * k;
    gl.uniform1f(U.t, tt); gl.uniform1f(U.dens, atual[0]); gl.uniform1f(U.esc, atual[1]); gl.uniform1f(U.raio, atual[3]);
    gl.uniform1f(U.grad, atual[4]); gl.uniform1f(U.fai, atual[5]); gl.uniform1f(U.bri, atual[6]); gl.uniform1f(U.fy, atual[7]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  requestAnimationFrame(quadro);
})();
