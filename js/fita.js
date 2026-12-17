/* Fita laranja (tubo 3D desenhado pela rolagem) e cartão-gelatina que sai do manifesto e vira o reel.
   Tudo numa tela WebGL fixa por cima da página, em coordenadas de pixel. */
import * as THREE from 'three';

const card = document.getElementById('cardReel'), alvo = document.getElementById('reelBox'), sec = document.getElementById('reel'), man = document.getElementById('manifesto');
const vid = document.getElementById('reelVid');
if (card && alvo && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const vai = () => { try { iniciar(); } catch (e) { sec.classList.add('pronto'); console.warn('fita', e); } };
  // (17/12 c) celular: a fita só monta depois da entrada (ou no 1º toque/rolagem). Antes ela competia com o carregamento
  //   e com a capa 3D e travava a animação de volta ao início.
  if (innerWidth < 760) {
    sec.classList.add('pronto', 'sem-gel');
    let foi = false; const uma = () => { if (foi) return; foi = true; removeEventListener('scroll', uma); removeEventListener('touchstart', uma); vai(); };
    addEventListener('scroll', uma, { passive: true }); addEventListener('touchstart', uma, { passive: true });
    // (17/12 i) sem relógio: montar logo depois da entrada caía bem na queda das peças da capa e travava. Só no 1º toque/rolagem.
  } else vai();
}

function iniciar() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const leve = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;   // celular: menos pixels nessa tela que cobre a página
  const fraco = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  r.setPixelRatio(Math.min(devicePixelRatio, leve || fraco ? 1 : 2));
  r.domElement.className = 'gl-fita';
  document.body.appendChild(r.domElement);
  const scene = new THREE.Scene();
  let W = innerWidth, H = innerHeight;
  const cam = new THREE.OrthographicCamera(0, W, 0, -H, -1000, 1000);
  const medir = () => { W = innerWidth; H = innerHeight; r.setSize(W, H); cam.right = W; cam.bottom = -H; cam.updateProjectionMatrix(); };
  medir(); addEventListener('resize', medir);

  // ---------- fitas 2D, mesma técnica do original: só a ponta avança (a fita desenhada fica na página),
  // revelação quadInOut na janela [0,4 → +1,3] da altura da tela, espessura 0,8% da diagonal,
  // degradê claro → escuro no comprimento, ponta redonda e sombra suave por baixo. A curva é nossa,
  // ancorada nos elementos da página: contorna o cartão e mergulha por trás do reel.
  const SEG = 360, RADIAL = 10;
  const quadInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const fit = (v, a, b, c, d) => c + (d - c) * Math.min(1, Math.max(0, (v - a) / (b - a)));
  // texto escrito NA fita (03/12 v2): textura com a frase repetida, aplicada no próprio tubo. Assim o trecho
  // que passa por cima cobre também as letras de baixo, e o texto some atrás do reel junto com a fita.
  // Bem discreto (quase transparente) e espaçado.
  function texturaFrase(frase) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), Hc = 128;
    const fonte = `700 ${Hc * 0.36}px Satoshi, "Helvetica Neue", Arial, sans-serif`;
    g.font = fonte; if ('letterSpacing' in g) g.letterSpacing = `${Hc * 0.22}px`;
    const w = Math.ceil(g.measureText(frase).width + (('letterSpacing' in g) ? 0 : frase.length * Hc * 0.22));
    c.width = Math.min(8192, w); c.height = Hc;
    g.font = fonte; if ('letterSpacing' in g) g.letterSpacing = `${Hc * 0.22}px`;
    g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(frase, 0, Hc * 0.53);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace;
    return { t, asp: c.width / Hc };
  }
  // (12/12) furo: a fita some (fica "por trás") onde passa pelo rosto em pontos da seção Sobre
  const furo = { value: new THREE.Vector4(0, 0, 0, 0) }, alvoFuro = document.querySelector('#sobre .sb-alvo');
  function criarFita(sec, pontos, claro, escuro, fator = [0.4, 1.3], frase = '', cauda = 0) {
    const tx = frase ? texturaFrase(frase) : null;
    const uTx = { txt: { value: tx ? tx.t : null }, tem: { value: tx ? 1 : 0 }, L: { value: 1 }, rr: { value: 1 }, asp: { value: tx ? tx.asp : 1 }, sent: { value: 1 } };
    const grad = (op) => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
      uniforms: { a: { value: new THREE.Color(claro) }, b: { value: new THREE.Color(escuro) }, op: { value: op }, furo, cauda: { value: cauda }, ...uTx },
      vertexShader: 'varying float u;varying vec2 q;varying vec2 wp;void main(){u=uv.x;q=uv;wp=(modelMatrix*vec4(position,1.)).xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying float u;varying vec2 q;varying vec2 wp;uniform vec4 furo;uniform float cauda;uniform vec3 a,b;uniform float op,tem,L,rr,asp,sent;uniform sampler2D txt;void main(){vec3 c=mix(a,b,1.-pow(1.-u,2.));
        if(tem>.5){
          float th=6.2831853*q.y, sg=cos(th)>=0.?1.:-1.;
          float tv=.5+sin(th)*sg*.5*sent;                                   // posição na largura visível da fita
          float tu=q.x*L/(2.*rr*asp)*sent;                                  // ao longo da fita (repete a frase)
          float m=texture2D(txt,vec2(tu,(tv-.5)*1.25+.5)).a*step(abs(tv-.5),.4);
          c=mix(c,vec3(.12,.03,0.),m*.62);
        }
        float mk=furo.z>0.?smoothstep(.8,1.12,length((wp-furo.xy)/furo.zw)):1.;
        if(cauda>0.)mk*=1.-smoothstep(1.-cauda,1.,u);
        if(op<1.)c=vec3(0.);gl_FragColor=vec4(c,op*mk);
        #include <colorspace_fragment>
        }` });
    // sombra macia (03/12): tubo mais largo cuja opacidade cai até zero nas bordas (pela normal), sem contorno seco
    const matSombra = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
      uniforms: { furo, cauda: { value: cauda } },
      vertexShader: 'varying float nz;varying vec2 wp;varying float u;void main(){u=uv.x;nz=normalize(normalMatrix*normal).z;wp=(modelMatrix*vec4(position,1.)).xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying float nz;varying vec2 wp;varying float u;uniform vec4 furo;uniform float cauda;void main(){float mk=furo.z>0.?smoothstep(.8,1.12,length((wp-furo.xy)/furo.zw)):1.;if(cauda>0.)mk*=1.-smoothstep(1.-cauda,1.,u);float a=pow(max(nz,0.),2.6)*.2*mk;gl_FragColor=vec4(0.,0.,0.,a);}' });
    const sombra = new THREE.Mesh(new THREE.BufferGeometry(), matSombra), mesh = new THREE.Mesh(new THREE.BufferGeometry(), grad(1));
    sombra.renderOrder = 0; mesh.renderOrder = 1; sombra.frustumCulled = mesh.frustumCulled = false; scene.add(sombra, mesh);
    const capG = new THREE.CircleGeometry(1, 40);
    const cab = new THREE.Mesh(capG, new THREE.MeshBasicMaterial({ depthTest: false, transparent: true })); cab.renderOrder = 1; scene.add(cab);
    const ini = new THREE.Mesh(capG, new THREE.MeshBasicMaterial({ depthTest: false, transparent: true })); ini.renderOrder = 1; scene.add(ini);
    const ca = new THREE.Color(claro), cb = new THREE.Color(escuro);
    let curva = null, chave = '';
    const montar = () => {
      let pts = pontos(); const k = pts.map((q) => q.join(',')).join(';') + W;
      if (k === chave) return; chave = k;
      // a curva já nasce suave (segmentos com tangentes contínuas)
      curva = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, -y, 0)), false, 'centripetal');
      const raio = 0.0085 * Math.hypot(W, H) * fit(W, 540, 1920, 1.4, 1); // mais grossa
      for (const [m, dy] of [[mesh, 0], [sombra, -raio * 0.7]]) { m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(curva, SEG, raio * (m === sombra ? 2.1 : 1), RADIAL, false); m.position.y = dy; }
      cab.scale.setScalar(raio); ini.scale.setScalar(raio); ini.position.copy(curva.getPointAt(0)); ini.material.color.copy(ca);
      if (tx) { uTx.L.value = curva.getLength(); uTx.rr.value = raio; const p0 = curva.getPointAt(0), p1 = curva.getPointAt(1); uTx.sent.value = p1.x < p0.x ? -1 : 1; }
    };
    const fn = () => {
      const b = sec.getBoundingClientRect();
      const a = quadInOut(Math.min(1, Math.max(0, -(b.top - fator[0] * H) / (fator[1] * H))));
      const vis = a > 0 && b.bottom > -H && b.top < H * 1.6; mesh.visible = sombra.visible = vis; cab.visible = ini.visible = false; if (!vis) return; // sem bolinha na ponta
      montar();
      if (alvoFuro) { const d = doc(alvoFuro); furo.value.set(d.l + d.w / 2, -(d.t + d.h / 2), d.w * 0.6, d.h * 0.56); }
      const n = Math.max(1, Math.floor(SEG * a)) * RADIAL * 6;
      mesh.geometry.setDrawRange(0, n); sombra.geometry.setDrawRange(0, n);
      // (a ponta é o próprio fim do tubo: sem disco extra, que piscava)
    };
    // (15/12) aquecimento: monta o tubo e deixa os materiais visíveis para compilar antes de a pessoa chegar (tirava ~120 ms da rolagem)
    fn.aquece = () => { montar(); const v = mesh.visible; mesh.visible = sombra.visible = true; return () => { mesh.visible = sombra.visible = v; }; };
    return fn;
  }
  const proc = document.getElementById('processo'), procImg = document.querySelector('#sobre .sb-alvo') || (proc && proc.querySelector('.img'));   // (12/12) a volta agora é no rosto em pontos da seção Sobre
  const amb = document.getElementById('ambiente') || proc;
  // posição de layout (sem as transformações da geleia/cilindro): a fita não se refaz a cada quadro do scroll
  const doc = (el) => { let l = 0, t = 0, e = el; while (e) { l += e.offsetLeft; t += e.offsetTop; e = e.offsetParent; }
    const w = el.offsetWidth, h = el.offsetHeight; return { l, r: l + w, t, b: t + h, w, h }; };
  // trajeto suave: arco de entrada (Bézier) → laçada em círculo em volta do elemento → arco de saída (Bézier),
  // com as emendas tangentes (sem quinas). Devolve muitos pontos para a Catmull-Rom só alisar.
  const bez = (p0, p1, p2, p3, n, out) => { for (let k = 1; k <= n; k++) { const t = k / n, m = 1 - t; out.push([m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0], m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]]); } };
  function trajeto(inicio, el, fim, sentido = 1, voltas = 1.08, folga = 0.62) {
    const cx = el.l + el.w / 2, cy = el.t + el.h / 2, R = Math.max(el.w, el.h) * folga;
    const ang = (x, y) => Math.atan2(y - cy, x - cx);
    const a0 = ang(inicio[0], inicio[1]) - sentido * 0.5, a1 = a0 + sentido * Math.PI * 2 * voltas;
    // laçada levemente oval que abre em espiral (orgânica, sem cara de compasso)
    const raioEm = (a) => R * (1 + 0.16 * ((a - a0) / (a1 - a0 || 1)));
    const ponto = (a) => [cx + Math.cos(a) * raioEm(a) * 1.12, cy + Math.sin(a) * raioEm(a) * 0.9];
    const tang = (a) => { const e = 1e-3, p1 = ponto(a - e), p2 = ponto(a + e), d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1; return [(p2[0] - p1[0]) / d, (p2[1] - p1[1]) / d]; };
    const L0 = ponto(a0), T0 = tang(a0), L1 = ponto(a1), T1 = tang(a1), k = R * 1.1;
    const out = [inicio];
    bez(inicio, [inicio[0] + (L0[0] - inicio[0]) * 0.55, inicio[1]], [L0[0] - T0[0] * k, L0[1] - T0[1] * k], L0, 36, out);
    for (let q = 1; q <= 90; q++) out.push(ponto(a0 + (a1 - a0) * (q / 90)));
    bez(L1, [L1[0] + T1[0] * k * 1.4, L1[1] + T1[1] * k * 1.4], [fim[0], fim[1] - (fim[1] - L1[1]) * 0.6], fim, 40, out);
    return out;
  }
  // trajeto geométrico, peça por peça, cada emenda continuando a direção da anterior (sem quinas):
  // arco de entrada → reta descendo → laçada oval em volta do elemento → saída em diagonal → onda → final descendo
  function percurso(yEntrada, el, espelho = false) {
    const fx = (x) => (espelho ? W - x : x);
    const c = espelho ? { ...el, l: W - el.r, r: W - el.l } : el;
    const out = [], cub = (p0, p1, p2, p3, n = 48) => bez(p0, p1, p2, p3, n, out);
    const cx = c.l + c.w / 2, cy = c.t + c.h / 2, rx = c.w * 0.6, ry = c.h * 0.74;
    const E = (a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
    const Tg = (a) => { const v = [-rx * Math.sin(a), ry * Math.cos(a)], d = Math.hypot(v[0], v[1]); return [v[0] / d, v[1] / d]; };
    // a reta desce sobre o cartão (~3/4 da largura) e entra na laçada embaixo à direita; contorna por baixo,
    // esquerda e cima, e sai subindo pela direita
    const aJ = Math.acos(Math.min(0.95, (0.25 * c.w) / rx)), aS = Math.PI * 2 - 0.33;
    const PJ = E(aJ), TJ = Tg(aJ), PS = E(aS), TS = Tg(aS);
    const xDesce = PJ[0];                                       // coluna da reta que desce
    const A = [-0.05 * W, yEntrada], B = [xDesce, yEntrada + 0.22 * H], C = [xDesce, c.t + c.h * 0.15];
    out.push(A);
    cub(A, [A[0] + (B[0] - A[0]) * 0.62, A[1]], [B[0], B[1] - 0.16 * H], B);                 // arco de entrada, chega apontando para baixo
    cub(B, [B[0], B[1] + (C[1] - B[1]) * 0.33], [C[0], C[1] - (C[1] - B[1]) * 0.33], C, 20);   // reta descendo
    const k = Math.max(20, Math.hypot(PJ[0] - C[0], PJ[1] - C[1]) * 0.5);
    cub(C, [C[0], C[1] + k], [PJ[0] - TJ[0] * k, PJ[1] - TJ[1] * k], PJ);                    // entra na laçada sem quina
    for (let q = 1; q <= 140; q++) out.push(E(aJ + (aS - aJ) * (q / 140)));                  // laçada oval
    const Tr = [0.74 * W, c.b + 0.01 * H], Cr = [0.86 * W, c.t + c.h * 0.8], Fim = [0.955 * W, c.b + 0.22 * H];
    const ks = Math.hypot(Tr[0] - PS[0], Tr[1] - PS[1]) * 0.42;
    cub(PS, [PS[0] + TS[0] * ks, PS[1] + TS[1] * ks], [Tr[0] - 0.07 * W, Tr[1]], Tr);         // saída em diagonal até o vale
    cub(Tr, [Tr[0] + 0.045 * W, Tr[1]], [Cr[0] - 0.045 * W, Cr[1]], Cr);                     // vale → crista (tangentes horizontais)
    cub(Cr, [Cr[0] + 0.05 * W, Cr[1]], [Fim[0], Fim[1] - 0.13 * H], Fim);                    // crista → final descendo
    return out.map(([x, y]) => [fx(x), y]);
  }
  // (12/12) trajeto só do "Do roteiro à entrega": entra pela direita na altura do título, desce SUAVE (sem a queda reta)
  // até o alto da foto, dá a volta por cima, pela esquerda e por baixo dela, e sai numa curva descendo para a direita,
  // sumindo na borda. Emendas tangentes, sem quinas.
  function percursoProc(yEntrada, c) {
    // (12/12 b) entra pela direita na altura do título, desce suave entre o rosto e o título da seção Sobre
    // e some para baixo (a ponta se dissolve: uniform "cauda" no shader)
    const out = [], A = [1.05 * W, yEntrada], B = [0.56 * W, c.t + 0.06 * H], F = [0.545 * W, c.t + 0.5 * H];
    out.push(A);
    bez(A, [A[0] - 0.3 * W, A[1] + 0.04 * H], [B[0] + 0.06 * W, B[1] - 0.38 * H], B, 80, out);
    bez(B, [B[0] - 0.012 * W, B[1] + 0.15 * H], [F[0] + 0.006 * W, F[1] - 0.15 * H], F, 40, out);
    return out;
  }
  // traço desenhado pelo Ricardo em vetor (Corel): assets/fita/fita-manifesto.svg. O desenho é encaixado na página
  // com a laçada centrada no cartão e o traço inteiro escalado para ~1,1 da largura da tela (mesma proporção).
  let tracoSvg = null, centroLaco = null, largSvg = 1;
  // (17/12 r) os 500 pontos já vêm medidos (fita-manifesto-pts.json): medir o SVG na hora custava ~0,7 s e travava a 1ª rolagem no celular
  const usarPts = (pts) => {
    const xs = pts.map((q) => q[0]); largSvg = Math.max(...xs) - Math.min(...xs);
    let iL = 60; for (let q = 60; q < pts.length; q++) if (pts[q][0] < pts[iL][0]) iL = q;
    const trecho = pts.slice(Math.max(0, iL - 70), iL + 70), tx = trecho.map((q) => q[0]), ty = trecho.map((q) => q[1]);
    centroLaco = [(Math.min(...tx) + Math.max(...tx)) / 2, (Math.min(...ty) + Math.max(...ty)) / 2];
    tracoSvg = pts;
  };
  fetch('assets/fita/fita-manifesto-pts.json').then((r) => (r.ok ? r.json() : Promise.reject())).then((pts) => { if (Array.isArray(pts) && pts.length > 100) usarPts(pts); else throw 0; }).catch(() =>
  fetch('assets/fita/fita-manifesto.svg', { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : null)).then((txt) => {
    if (!txt) return;
    const d = (txt.match(/\sd="([^"]+)"/) || [])[1]; if (!d) return;
    const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); tmp.style.cssText = 'position:absolute;left:-99999px;top:0;width:10px;height:10px;visibility:hidden';
    const pth = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pth.setAttribute('d', d); tmp.appendChild(pth); document.body.appendChild(tmp);
    const L = pth.getTotalLength(), pts = [];
    for (let q = 0; q <= 500; q++) { const pt = pth.getPointAtLength((L * q) / 500); pts.push([pt.x, pt.y]); }
    tmp.remove();
    const xs = pts.map((q) => q[0]); largSvg = Math.max(...xs) - Math.min(...xs);
    // laçada: em volta do ponto mais à esquerda depois do início
    let iL = 60; for (let q = 60; q < pts.length; q++) if (pts[q][0] < pts[iL][0]) iL = q;
    const trecho = pts.slice(Math.max(0, iL - 70), iL + 70), tx = trecho.map((q) => q[0]), ty = trecho.map((q) => q[1]);
    centroLaco = [(Math.min(...tx) + Math.max(...tx)) / 2, (Math.min(...ty) + Math.max(...ty)) / 2];
    tracoSvg = pts;
  }).catch(() => {}));
  const fitas = [
    criarFita(man, () => { if (tracoSvg) { const c = doc(card), e = (1.45 * W) / largSvg, cx = c.l + c.w / 2 - 0.11 * W, cy = c.t + c.h / 2; const pts = tracoSvg.map(([x, y]) => [cx + (x - centroLaco[0]) * e, cy + (y - centroLaco[1]) * e]);
        // (sem deformar o traço: quem se ajusta é o parágrafo, no CSS)
        return pts;}
      const t = doc(man.querySelector('h2')); return percurso(t.t + t.h * 0.05, doc(card)); }, '#ff9b4d', '#ff4d00', [0.42, 1.15], 'IDEIAS COM DIREÇÃO  ·  VÍDEOS COM FUNÇÃO  ·  EDIÇÃO  ·  MOTION  ·  DESIGN  ·  IA  ·  '),
    false && proc && criarFita(   // (15/12) fita do "Do roteiro à entrega" retirada a pedido do Ricardo
      proc, () => { const t = doc(proc.querySelector('h2')); return percursoProc(t.t + t.h * 0.1, doc(document.getElementById('sobre') || procImg)); }, '#ffb347', '#ff5a00', [0.5, 1.4], 'DO BRIEFING À ENTREGA  ·  ROTEIRO  ·  DIREÇÃO  ·  EDIÇÃO  ·  FINALIZAÇÃO  ·  ', 0.3),
  ].filter(Boolean);
  { const ocioso = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    const aquece = () => { try { const volta = fitas.map((f) => f.aquece && f.aquece()); r.compile(scene, cam); volta.forEach((v) => v && v()); } catch (e) { /* sem aquecimento: monta na hora, como antes */ } };
    const quando = () => setTimeout(() => ocioso(aquece, { timeout: 2500 }), 1200);
    if (document.readyState === 'complete') quando(); else addEventListener('load', quando, { once: true }); }
  let ultY = scrollY, velY = 0;

  // ---------- cartão-gelatina: malha subdividida, "janela mole" puxada pelo meio da borda de cima
  // o reel começa num quadro escuro: o pôster fica até o vídeo andar (sem pular: o servidor local não aceita saltos)
  const tex = new THREE.VideoTexture(vid); tex.colorSpace = THREE.SRGBColorSpace;
  const poster = new THREE.TextureLoader().load(vid.poster); poster.colorSpace = THREE.SRGBColorSpace;
  const N = 24;
  const geo = new THREE.PlaneGeometry(1, 1, N, N);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { map: { value: poster }, duo: { value: 1 }, asp: { value: 16 / 9 }, tam: { value: new THREE.Vector2(400, 260) }, raioC: { value: 15 }, cor: { value: new THREE.Color('#ff6a1a') } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D map;uniform float duo,raioC,asp;uniform vec2 tam;uniform vec3 cor;
      void main(){float qa=tam.x/tam.y;vec2 uv=v-.5;if(qa>asp)uv.y*=asp/qa;else uv.x*=qa/asp;uv+=.5; // zoom para preencher, sem esticar
        vec3 c=texture2D(map,uv).rgb;float l=dot(c,vec3(.299,.587,.114));
        vec3 d=mix(cor*.25,mix(cor,vec3(1.,.93,.85),.55),smoothstep(.15,.95,l));
        vec3 o=mix(c,d,duo);
        float vin=smoothstep(.95,.05,length((v-.5)*vec2(1.25,1.9)));// (sem escurecimento no vídeo: o esfumado fica atrás das palavras, no HTML)
        vec2 p=(v-.5)*tam;vec2 q=abs(p)-tam*.5+raioC;float dist=length(max(q,0.))-raioC;
        float a=1.-smoothstep(-1.,1.,dist);
        gl_FragColor=vec4(o,a);}`,
  });
  mat.depthTest = false; const gel = new THREE.Mesh(geo, mat); gel.frustumCulled = false; gel.renderOrder = 2; sec.classList.add('gl'); gel.position.z = 50; scene.add(gel);
  const SEMGEL = matchMedia('(max-width: 760px)').matches;   // (17/12) celular: sem a gelatina do reel
  if (SEMGEL) { gel.visible = false; sec.classList.remove('gl'); sec.classList.add('pronto', 'sem-gel'); }
  const base = geo.attributes.position.array.slice();

  class Mola { constructor(f, z) { this.k1 = z / (Math.PI * f); this.k2 = 1 / ((2 * Math.PI * f) ** 2); this.y = null; this.yd = new THREE.Vector2(); this.xp = null; }
    passo(T, x) { if (!this.y) { this.y = x.clone(); this.xp = x.clone(); return this.y; } const k2 = Math.max(this.k2, T * T / 2 + T * this.k1 / 2, T * this.k1);
      this.y.addScaledVector(this.yd, T); const ac = x.clone().sub(this.y).addScaledVector(this.yd, -this.k1).multiplyScalar(T / k2); this.yd.add(ac); this.xp.copy(x); return this.y; } }
  // cada canto com uma frequência: o da frente chega antes, o de trás atrasa → gelatina
  let pv = null, taxa = null, vel = null, iniciou = false;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let usandoVideo = false, assentou = false, etapa = false, ultEtapa = scrollY; const titulo = sec.querySelector('.titulo');

  const desloc = [0, 0]; const tituloMan = man.querySelector('h2'); let linhasMan = [];
  if (tituloMan) {
    // título em 2 linhas: entrada (cada linha sobe por trás de uma máscara) e depois o deslize, linha a linha
    tituloMan.removeAttribute('data-rv'); tituloMan.classList.add('h-letras');
    let n = 0;
    tituloMan.setAttribute('aria-label', tituloMan.innerHTML.replace(/<br[^>]*>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
    tituloMan.innerHTML = tituloMan.innerHTML.split(/<br\s*\/?>/i).map((t) => `<span class="ln" aria-hidden="true"><span>${t.trim().split(' ').map((w) => `<span class="pal">${[...w].map((ch) => `<span class="lt" style="--n:${n++}">${ch}</span>`).join('')}</span>`).join(' ')}</span></span>`).join('');   // (17/12) letras agrupadas por palavra: no celular a linha quebra entre palavras, nunca no meio
    linhasMan = [...tituloMan.querySelectorAll('.ln')];
  }
  const ATRASO = 0.3, BICO = 0.045;   // BICO: quanto cada borda afunda, em fração do tamanho atual do quadro   // quanto a borda de baixo atrasa em relação à de cima
  let ultChave = '', quadrosExtra = 10;
  const relogio = new THREE.Clock();
  // 04/12: longe do manifesto, do reel e do processo a fita dorme (não mede nada, não desenha nada)
  const perto = new Set();
  const vigia = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) perto.add(e.target); else perto.delete(e.target); }), { rootMargin: '25% 0px' });
  [man, sec, amb].forEach((el) => el && vigia.observe(el));
  let dormindo = false;
  const laco = () => {
    requestAnimationFrame(laco);
    if (!perto.size) { if (!dormindo) { dormindo = true; r.domElement.style.visibility = 'hidden'; } relogio.getDelta(); return; }
    if (dormindo) { dormindo = false; ultChave = ''; quadrosExtra = 10; }
    const T = Math.min(relogio.getDelta(), 1 / 30) || 1 / 60;
    cam.position.y = -scrollY; cam.updateMatrixWorld();

    velY += ((scrollY - ultY) / T - velY) * 0.15; ultY = scrollY;
    fitas.forEach((f) => f());
    const b = man.getBoundingClientRect();
    if (tituloMan) {
      // depois da entrada, cada linha desliza para a direita (a de cima primeiro) até alinhar com a borda do parágrafo
      const t = Math.min(1, Math.max(0, (H * 0.55 - b.top) / (H * 1.4)));
      const pr = man.querySelector('.txt p'), r = tituloMan.getBoundingClientRect();
      // entra quando rola até ele; ao voltar (sair por baixo ou já ter sumido no fade) reseta para animar de novo
      if (!tituloMan.classList.contains('entra') && r.top < H * 0.8 && t < 0.8 && document.body.classList.contains('entrou')) tituloMan.classList.add('entra');
      else if (tituloMan.classList.contains('entra') && (r.top > H * 0.98 || t > 0.97)) tituloMan.classList.toggle('entra', false);
      const fim = innerWidth > 760 && pr ? Math.max(0, pr.getBoundingClientRect().right - r.right) : 0;
      linhasMan.forEach((ln, i) => {
        const q = Math.min(1, Math.max(0, (H * (0.42 - i * 0.14) - b.top) / (H * 0.5))), e = q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        desloc[i] += (e * fim - desloc[i]) * 0.12;
        ln.style.transform = `translateX(${desloc[i].toFixed(1)}px)`;
      });
      tituloMan.style.opacity = String(1 - Math.min(1, Math.max(0, (t - 0.62) / 0.38)));
    }

    // (17/12) celular: sem o cartão-gelatina que estica até o reel. O reel entra sozinho (fade simples no CSS)
    // e aqui só segue a fita laranja.
    if (SEMGEL) {
      const pb = amb ? amb.getBoundingClientRect() : { top: 1e9, bottom: -1 };
      r.domElement.style.visibility = b.bottom > 0 && b.top < H * 1.2 || pb.top < H && pb.bottom > 0 ? 'visible' : 'hidden';
      const chave = scrollY + ':' + W + ':' + H;
      if (r.domElement.style.visibility === 'visible' && (chave !== ultChave || quadrosExtra > 0)) { r.render(scene, cam); quadrosExtra = chave !== ultChave ? 6 : quadrosExtra - 1; ultChave = chave; }
      return;
    }
    // progresso do cartão: do lugar dele no manifesto até a caixa do reel
    const rc = card.getBoundingClientRect(), ra = alvo.getBoundingClientRect();
    const s0 = rc.top + scrollY - H * 0.38, s1 = ra.top + scrollY - (H - ra.height) / 2; // reel termina centralizado na tela
    // etapas: entrou na faixa da gelatina rolando → a animação vai sozinha até o fim (ou volta ao início, subindo)
    const dir = Math.sign(scrollY - ultEtapa); ultEtapa = scrollY;
    if (!etapa && window.RS && window.RS.lenis && scrollY > s0 + 12 && scrollY < s1 - 12 && dir) {
      etapa = true; const alvoY = dir > 0 ? s1 : s0 - 2;
      window.RS.lenis.scrollTo(alvoY, { duration: 1.5, easing: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), lock: true, onComplete: () => { setTimeout(() => { etapa = false; ultEtapa = scrollY; }, 250); } });
    }
    const prog = Math.min(1, Math.max(0, (scrollY - s0) / Math.max(1, s1 - s0)));
    const k = ease(prog);
    const lerp = (a, b2) => a + (b2 - a) * k;
    // em coordenadas da página (não da tela): a rolagem não arrasta o cartão, só o trajeto gera a gelatina
    const sy = scrollY;
    const x0 = lerp(rc.left, ra.left), y0 = lerp(rc.top, ra.top) + sy, x1 = lerp(rc.right, ra.right), y1 = lerp(rc.bottom, ra.bottom) + sy;
    const alvos = [new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)];
    // "janela mole": cada ponto da malha segue o seu lugar sem mola (sem passar do ponto, sem vai e volta).
    // o meio da borda de cima puxa na frente; quanto mais longe dele, mais devagar o ponto acompanha.
    const pos = geo.attributes.position.array, nv = pos.length / 3;
    if (!pv) { pv = new Float32Array(nv * 2); taxa = new Float32Array(nv); vel = new Float32Array(nv * 2); }
    const lim = Math.max(40, (y1 - y0) * 0.22); let folga = 0;
    // destino na TELA: a caixa do reel centralizada (onde ela termina); assim a borda de cima sobe e estica, e a de baixo vem depois
    const hh = rc.height + (ra.height - rc.height) * k, ww = rc.width + (ra.width - rc.width) * k;   // tamanho atual do quadro
    const fL = ra.left, fT = prog < 1 ? (H - ra.height) / 2 : ra.top;
    for (let j = 0; j < nv; j++) {
      const u = base[j * 3] + 0.5, w = 0.5 - base[j * 3 + 1];
      const kv = ease(Math.min(1, Math.max(0, (prog - ATRASO * Math.sqrt((1 - u) * (1 - u) * 0.6 + w * w) / 1.265) / (1 - ATRASO))));   // ordem: quina sup. direita → sup. esquerda → inf. direita → inf. esquerda   // cada linha da malha tem o seu progresso
      const ax = rc.left + (fL - rc.left) * kv + (rc.width + (ra.width - rc.width) * kv) * u;
      let ay = rc.top + (fT - rc.top) * kv + (rc.height + (ra.height - rc.height) * kv) * w + sy;
      // deformação para DENTRO, em curva suave (sem quina): o meio de cada borda afunda em direção ao centro; some no começo e no fim
      const sino = Math.sin(Math.PI * prog);
      ay -= BICO * hh * sino * Math.sin(Math.PI * u) * (w - 0.5) * 2;
      const ax2 = ax - BICO * 0.55 * ww * sino * Math.sin(Math.PI * w) * (u - 0.5) * 2;
      if (!iniciou) { pv[j * 2] = ax2; pv[j * 2 + 1] = ay; taxa[j] = 150 + 90 * (1 - Math.min(1, Math.hypot(1 - u, w) / 1.414)); vel[j * 2] = vel[j * 2 + 1] = 0; }   // mola: a quina de cima à direita é mais firme, o resto balança
      // mola subamortecida (gelatina): passa um pouco do ponto e volta, sem travar
      const K = taxa[j], C = 2 * Math.sqrt(K) * 0.6;
      vel[j * 2] += ((ax2 - pv[j * 2]) * K - vel[j * 2] * C) * T; vel[j * 2 + 1] += ((ay - pv[j * 2 + 1]) * K - vel[j * 2 + 1] * C) * T;
      let px = pv[j * 2] + vel[j * 2] * T, py = pv[j * 2 + 1] + vel[j * 2 + 1] * T;
      const dx = px - ax2, dy = py - ay, d = Math.hypot(dx, dy);
      if (d > lim) { px = ax2 + dx * lim / d; py = ay + dy * lim / d; }
      pv[j * 2] = px; pv[j * 2 + 1] = py; folga = Math.max(folga, d);
      pos[j * 3] = px; pos[j * 3 + 1] = -py; pos[j * 3 + 2] = 0;
    }
    iniciou = true;
    geo.attributes.position.needsUpdate = true;
    const canto = (u, w) => { const j = Math.round(w * N) * (N + 1) + Math.round(u * N); return new THREE.Vector2(pv[j * 2], pv[j * 2 + 1]); };
    const c = [canto(0, 0), canto(1, 0), canto(1, 1), canto(0, 1)];
    mat.uniforms.tam.value.set(Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    mat.uniforms.duo.value = 1 - Math.min(1, Math.max(0, (k - 0.35) / 0.5));
    if (prog > 0 && vid.paused) vid.play().catch(() => {});
    if (k > 0.15 && !usandoVideo && vid.readyState >= 2 && vid.currentTime > 1.2) { mat.uniforms.map.value = tex; usandoVideo = true; }
    { const im = mat.uniforms.map.value.image; const w = im && (im.videoWidth || im.naturalWidth || im.width), h = im && (im.videoHeight || im.naturalHeight || im.height); if (w && h) mat.uniforms.asp.value = w / h; }
    // assentou na caixa do reel: o vídeo da própria página assume (mais nítido) e a malha some
    const parado = k > 0.97 && folga < 14;   // enquadrou: já pode mostrar as cruzinhas (sem esperar o último balanço)
    if (titulo) {
      const gcx = (c[0].x + c[1].x + c[2].x + c[3].x) / 4, gcy = (c[0].y + c[1].y + c[2].y + c[3].y) / 4 - scrollY;
      const bcx = ra.left + ra.width / 2, bcy = ra.top + ra.height / 2, esc = Math.max(0.25, (c[1].x - c[0].x) / ra.width);
      titulo.style.transform = parado ? '' : `translate(${gcx - bcx}px,${gcy - bcy}px) scale(${esc})`;
      titulo.style.opacity = Math.min(1, Math.max(0, (k - 0.9) / 0.1)); // só aparece quando o vídeo ocupa a tela
    }
    if (parado !== assentou) { assentou = parado; sec.classList.toggle('pronto', parado); }
    const visivel = rc.bottom > -H * 0.2 || ra.bottom > -H * 0.2;
    const pb = amb ? amb.getBoundingClientRect() : { top: 1e9, bottom: -1 };
    r.domElement.style.visibility = visivel || b.bottom > 0 && b.top < H * 1.2 || pb.top < H && pb.bottom > 0 ? 'visible' : 'hidden';
    // só desenha quando algo mudou: rolagem, gelatina balançando, ou o vídeo do reel tocando na tela
    const reelNaTela = usandoVideo && !vid.paused && ra.bottom > 0 && ra.top < H;
    const chave = scrollY + ':' + W + ':' + H;
    if (r.domElement.style.visibility === 'visible' && (chave !== ultChave || folga > 0.3 || reelNaTela || quadrosExtra > 0)) { r.render(scene, cam); quadrosExtra = chave !== ultChave ? 6 : quadrosExtra - 1; ultChave = chave; }
  };
  laco();
  window.RS_FITA = { estado: () => ({ assentou, duo: +mat.uniforms.duo.value.toFixed(2), video: usandoVideo, gel: gel.visible, vis: r.domElement.style.visibility, cantos: pv && [0, N, (N + 1) * (N + 1) - 1, N * (N + 1)].map((j) => [Math.round(pv[j * 2]), Math.round(pv[j * 2 + 1] - scrollY)]), alvo: (() => { const q = alvo.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)]; })() }) };
}
