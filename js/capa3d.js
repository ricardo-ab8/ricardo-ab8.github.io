/* Capa 3D: esferas do mesmo tamanho (branco, preto e laranja; umas foscas, outras brilhantes) num aglomerado denso,
   com a luz de referência do Ricardo: fundo grafite escuro, luz principal suave de cima/esquerda com sombra de contato
   e reflexos de estúdio em faixa nas brilhantes. Física calma: juntam, batem e param; o mouse empurra e espalha.
   (A versão com as peças 3D da Pavoni ficou guardada; os modelos leves estão em vitrine/3d/leve.) */
import * as THREE from 'three';

const box = document.getElementById('capa3d');
if (box && !matchMedia('(prefers-reduced-motion: reduce)').matches) iniciar();

function iniciar() {
  const cel = innerWidth < 760;
  const leve = cel || matchMedia('(pointer: coarse)').matches;   // celular/tablet: modo leve (menos pixels, sombra simples, sem a 2ª passada)
  // (15/12) antialias do canvas só no modo leve: com a 2ª passada (distorção) o MSAA já está no alvo; os dois juntos gastavam o dobro
  const r = new THREE.WebGLRenderer({ antialias: leve, powerPreference: leve ? 'default' : 'high-performance' });
  const fraco = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;   // notebook básico: começa com menos pixels
  r.setPixelRatio(Math.min(devicePixelRatio, leve ? 1.25 : fraco ? 1 : 2));
  r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 0.74; r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = leve || fraco ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  box.querySelector('.ph')?.remove();
  box.prepend(r.domElement); r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y';

  const scene = new THREE.Scene();
  // fundo (03/12): iluminação azul clara no centro indo para o azul-escuro nas bordas; ruído fino evita faixas
  const lin = (h) => new THREE.Color(h);                 // THREE.Color já guarda em linear
  const uFundo = { cc: { value: lin('#1d3558') }, cm: { value: lin('#122039') }, cb: { value: lin('#080e1a') }, tom: { value: lin('#5aa8ff') }, asp: { value: 1 } };
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: uFundo, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.9999,1.);}',
    fragmentShader: `varying vec2 v;uniform vec3 cc,cm,cb,tom;uniform float asp;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=(v-vec2(.5,.55))*vec2(asp,1.);float r=length(d*vec2(.75,1.))/max(asp*.62,.8);
        float k=1.-exp(-r*r*2.2);vec3 c=mix(mix(cm,tom*.11,.35),cm,smoothstep(0.,.9,k));   // o miolo do degradê é a cor principal, bem escura e dissipada
        c=mix(c,cb,smoothstep(.55,1.,k));
        c+=(h(gl_FragCoord.xy)-.5)*.004;gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` }));
  fundo.frustumCulled = false; fundo.renderOrder = -1; scene.add(fundo);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100); cam.position.set(0, 0, cel ? 19 : 15);   /* (17/12 b) peças maiores no celular */   // (17/12) celular: câmera mais longe = peças menores

  // luz: ambiente de estúdio (reflexos em faixa nas brilhantes) + principal suave de cima/esquerda com sombra + contraluz fraca
  // estúdio próprio: sala cinza com softboxes compridos (faixa larga em cima, faixa vertical na esquerda, uma menor à direita)
  const estudio = new THREE.Scene();
  estudio.add(new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), new THREE.MeshBasicMaterial({ color: 0x1e2024, side: THREE.BackSide })));
  const soft = (w, h, x, y, z, ry, rx, inten) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(inten), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); estudio.add(m); };
  soft(16, 3, -2, 9.5, 4, 0, Math.PI / 2, 6);      // faixa larga em cima
  soft(2.2, 12, -13, 2, 3, Math.PI / 2, 0, 5);     // faixa vertical à esquerda
  soft(1.6, 8, 12, 0, -2, -Math.PI / 2, 0, 2.5);   // faixa menor à direita
  soft(10, 2, 0, -2, 14, Math.PI, 0, 1.2);         // rebatedor fraco na frente
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(estudio, 0.03).texture; scene.environmentIntensity = 0.8;
  const sol = new THREE.DirectionalLight(0xffffff, 2.1); sol.position.set(-6, 9, 10);
  sol.castShadow = true; sol.shadow.mapSize.set(leve ? 512 : fraco ? 1024 : 2048, leve ? 512 : fraco ? 1024 : 2048); sol.shadow.radius = 6; sol.shadow.bias = -0.0004; if ('intensity' in sol.shadow) sol.shadow.intensity = 0.65; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 9, bottom: -9, near: 1, far: 40 }); scene.add(sol);
  const contra = new THREE.DirectionalLight(0xffffff, 0.7); contra.position.set(7, -3, -6); scene.add(contra);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2c30, 0.35));

  // ---------- materiais: branco, preto e laranja, foscos e brilhantes
  const fosco = (c, rg = 0.62) => new (leve || fraco ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial)({ color: c, roughness: rg, metalness: 0 });
  const brilho = (c, rg = 0.16) => (leve || fraco ? new THREE.MeshStandardMaterial({ color: c, roughness: Math.max(0.08, rg * 0.6), metalness: 0 }) : new THREE.MeshPhysicalMaterial({ color: c, roughness: rg, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 }));
  const MAT = [
    fosco('#d9dadc'), brilho('#e4e5e7'),          // branco
    fosco('#0b0c0e', 0.7), brilho('#060708', 0.12), // preto
    fosco('#ff4400', 0.55), brilho('#ff4400', 0.2),     // laranja
    fosco('#0a1cd6', 0.5), brilho('#0a1cd6', 0.18),     // azul
  ];
  // clique troca as duas cores de destaque (como no Lusion); branco e preto ficam
  const PALETAS = [['#ff4400', '#0a1cd6'], ['#5cc400', '#ff4400'], ['#0a1cd6', '#5cc400'], ['#ff1f5a', '#0a1cd6'], ['#ffb000', '#0a1cd6']];
  let paleta = 0; const alvoCor = [new THREE.Color(PALETAS[0][0]), new THREE.Color(PALETAS[0][1])];
  const alvoFundo = new THREE.Color('#5aa8ff');   // começa azul claro; a cada clique o fundo vira a cor principal da paleta
  const trocaCor = () => { paleta = (paleta + 1) % PALETAS.length; alvoCor[0].set(PALETAS[paleta][0]); alvoCor[1].set(PALETAS[paleta][1]); alvoFundo.set(paleta ? PALETAS[paleta][0] : '#5aa8ff'); };   // (15/12) fechou a volta: tudo volta à cor inicial, fundo incluído
  const PESO = [3, 2, 2, 3, 2, 3, 2, 3];                // quantas de cada no sorteio (mais laranja brilhante e preto brilhante, como na referência)
  const sorteio = PESO.flatMap((p, i) => Array(p).fill(i));

  const N = cel ? 24 : 26, R = 1.5;   // (17/12) celular: mais peças, menores, enchendo o quadro (como na lusion)   // menos bolas e maiores, enchendo o quadro (todas do mesmo tamanho)
  // ---------- formas (2 cliques rápidos trocam o conjunto; dentro do conjunto elas se misturam)
  const caixaRedonda = (s, rr) => {                     // cubo de cantos arredondados, sem addons
    const g = new THREE.BoxGeometry(s, s, s, 10, 10, 10), pos = g.attributes.position, h = s / 2 - rr, v = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); q.set(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z)));
      v.sub(q).normalize().multiplyScalar(rr).add(q); pos.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g; };
  const cil = new THREE.CylinderGeometry(R * 0.36, R * 0.36, R * 2, 40);
  const GEO = {
    esfera: new THREE.SphereGeometry(R, leve ? 32 : fraco ? 44 : 64, leve ? 24 : fraco ? 32 : 48),
    capsula: new THREE.CapsuleGeometry(R * 0.55, R * 0.9, 12, 32),
    rosca: new THREE.TorusGeometry(R * 0.66, R * 0.32, 32, 64),
    cubo: caixaRedonda(R * 1.45, R * 0.24),
    cilindro: new THREE.CylinderGeometry(R * 0.62, R * 0.62, R * 1.4, 48),
    cone: new THREE.ConeGeometry(R * 0.8, R * 1.6, 48),
    gema: new THREE.IcosahedronGeometry(R * 1.05, 0),
    octo: new THREE.OctahedronGeometry(R * 1.1, 0),
    estrela: (() => { const s = new THREE.Shape(), re = R * 1.05, ri = R * 0.46;   // estrela de 5 pontas, gordinha e arredondada
      for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? ri : re; k ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      const g = new THREE.ExtrudeGeometry(s, { depth: R * 0.32, bevelEnabled: true, bevelThickness: R * 0.16, bevelSize: R * 0.12, bevelSegments: 6, curveSegments: 1 });
      g.center(); g.computeVertexNormals(); return g; })(),
    disco: new THREE.CylinderGeometry(R * 0.95, R * 0.95, R * 0.45, 48),
  };
  const CONJUNTOS = [['esfera'], ['esfera', 'capsula', 'rosca'], ['cruz', 'cubo'], ['gema', 'octo', 'cone'], ['cilindro', 'disco', 'estrela'], ['esfera', 'capsula', 'rosca', 'cubo', 'cruz', 'cilindro', 'cone', 'gema', 'octo', 'estrela', 'disco']];
  let conjunto = 2;   // (15/12) formas fixas: cubos e cruzes de cilindros (antes: só bolas)
  const fazForma = (nome, mat) => {
    let f;
    if (nome === 'cruz') { f = new THREE.Group(); for (const [x, z] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const k = new THREE.Mesh(cil, mat); k.rotation.set(x, 0, z); f.add(k); } }
    else f = new THREE.Mesh(GEO[nome], mat);
    f.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return f; };
  const corpos = [], vRel = new THREE.Vector3(), eixo = new THREE.Vector3();
  const trocaForma = () => {
    { let n; do n = Math.floor(Math.random() * CONJUNTOS.length); while (n === conjunto); conjunto = n; } const lista = CONJUNTOS[conjunto];
    for (const c of corpos) {
      const nova = fazForma(lista[Math.floor(Math.random() * lista.length)], c.mat);
      c.o.remove(c.forma); c.o.add(nova); c.forma = nova; nova.scale.setScalar(0.01); c.cresce = 0;
      c.v.add(new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 6));   // pulinho na troca, para misturar
      c.w.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    } };
  for (let i = 0; i < N; i++) {
    const mat = MAT[sorteio[Math.floor(Math.random() * sorteio.length)]];
    const m = new THREE.Group(), forma = fazForma(CONJUNTOS[conjunto][i % CONJUNTOS[conjunto].length], mat); m.add(forma);
    m.position.set((Math.random() - 0.5) * 10, 9 + Math.random() * 8, (Math.random() - 0.5) * 3);
    scene.add(m);
    const ang = i * 2.399, rr = Math.sqrt((i + 0.5) / N);   // lugares num aglomerado denso (espiral), enchendo o quadro
    const casa = new THREE.Vector3(Math.cos(ang) * rr * (cel ? 2.8 : 6.8), Math.sin(ang) * rr * (cel ? 3.8 : 3.3), (Math.random() - 0.5) * 2.4);
    corpos.push({ o: m, forma, mat, cresce: 1, r: R, casa, caindo: true, v: new THREE.Vector3(0, -4, 0), w: new THREE.Vector3() });
  }

  // ---------- distorção líquida (rastro do mouse)
  let rt = new THREE.WebGLRenderTarget(1, 1, { samples: leve ? 0 : fraco ? 2 : 4 });
  const NP = 24; const pts = Array.from({ length: NP }, () => new THREE.Vector3(-9, -9, 1));
  const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tex: { value: rt.texture }, pts: { value: pts }, asp: { value: 1 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D tex;uniform vec3 pts[${NP}];uniform float asp;
    void main(){vec2 off=vec2(0.);
      for(int i=0;i<${NP};i++){vec3 p=pts[i];vec2 d=(v-p.xy)*vec2(asp,1.);float w=exp(-dot(d,d)*180.)*(1.-p.z);off+=d*w*.4;}
      vec2 u=v-off/vec2(asp,1.);float ca=length(off)*.4;
      vec3 c=vec3(texture2D(tex,u+vec2(ca,0.)).r,texture2D(tex,u).g,texture2D(tex,u-vec2(ca,0.)).b);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      gl_FragColor.rgb=max(mix(vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722))),gl_FragColor.rgb,1.25),0.);
      #include <colorspace_fragment>
    }`,
    toneMapped: true,
  }));
  const postScene = new THREE.Scene(); postScene.add(post); const postCam = new THREE.Camera();

  // ---------- tamanho, mouse e visibilidade
  let W = 1, H = 1;
  const medir = () => { W = box.clientWidth; H = box.clientHeight; r.setSize(W, H, false); const pr = r.getPixelRatio(); rt.setSize(W * pr, H * pr); cam.aspect = W / H; cam.fov = W / H < 1 ? 42 : 30; cam.updateProjectionMatrix(); post.material.uniforms.asp.value = W / H; };
  medir(); new ResizeObserver(medir).observe(box);
  const mouse = new THREE.Vector2(9, 9), mundo = new THREE.Vector3(99, 99, 0), antes = new THREE.Vector3(99, 99, 0), velM = new THREE.Vector3(), ray = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  // (15/12) as bolas só caem com tudo carregado: cena desenhada (aparece num fade), página carregada e entrada feita
  // (a tela de carregamento espera window.RS_CAPA_PRONTA antes de sair). Sem caixa vazia com texto no lugar do 3D.
  let ultimo = null, cabeca = 0, mexeu = 0, soltou = false, pronta = false;
  const confere = () => { if (soltou) return;
    if (pronta && document.readyState === 'complete' && document.body.classList.contains('entrou')) setTimeout(() => { soltou = true; }, 250);
    else requestAnimationFrame(confere); };
  const ficouPronta = () => { pronta = true; window.RS_CAPA_PRONTA = true; box.classList.add('pronta'); document.dispatchEvent(new CustomEvent('rs:capa')); confere();
    setTimeout(() => { soltou = true; }, 6000); };   // segurança: se a entrada nunca acontecer
  // (15/12) retângulo da caixa guardado (ler a cada movimento do mouse forçava o layout no meio da rolagem)
  let caixa = null, rolY = 0; const pegaCaixa = () => { caixa = box.getBoundingClientRect(); rolY = scrollY; };
  new ResizeObserver(() => { caixa = null; }).observe(box); addEventListener('resize', () => { caixa = null; });
  const mover = (x, y) => {
    if (!caixa) pegaCaixa(); const dy = scrollY - rolY, b = { left: caixa.left, top: caixa.top - dy, width: caixa.width, height: caixa.height }; const u = (x - b.left) / b.width, w = 1 - (y - b.top) / b.height;
    if (u < 0 || u > 1 || w < 0 || w > 1) { mundo.set(99, 99, 0); return; }
    mouse.set(u * 2 - 1, w * 2 - 1); ray.setFromCamera(mouse, cam); ray.ray.intersectPlane(plano, mundo);
    if (!ultimo || Math.hypot(u - ultimo.x, w - ultimo.y) > 0.008) { pts[cabeca].set(u, w, 0); cabeca = (cabeca + 1) % NP; ultimo = { x: u, y: w }; mexeu = 1; }
  };
  addEventListener('pointermove', (e) => mover(e.clientX, e.clientY), { passive: true });
  box.addEventListener('pointerleave', () => mundo.set(99, 99, 0));
  // (17/12 b) celular: passar o dedo para rolar também espalha as peças (o navegador corta o pointermove na rolagem,
  //   então o toque é lido direto). A 1ª passada de dedo na capa só espalha, sem rolar; depois rola e espalha junto.
  let toque = null, swipe = 0, sx = 0, sy = 0, totY = 0, primeira = cel;
  if (cel) {
    box.addEventListener('touchstart', (e) => { const t = e.touches[0]; toque = { x: t.clientX, y: t.clientY }; mover(t.clientX, t.clientY); swipe = Math.max(swipe, 6); sx = 0; sy = 0; totY = 0; }, { passive: true });
    box.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (!toque) return;
      const dx = t.clientX - toque.x, dy = t.clientY - toque.y; toque = { x: t.clientX, y: t.clientY };
      if (primeira && e.cancelable) e.preventDefault();
      mover(t.clientX, t.clientY); sx += dx; sy += dy; totY += dy; swipe = Math.min(40, swipe + Math.hypot(dx, dy) * 0.5); }, { passive: false });
    const fim = () => { if (toque && primeira && Math.abs(totY) > 25) primeira = false; toque = null; mundo.set(99, 99, 0); };
    box.addEventListener('touchend', fim, { passive: true }); box.addEventListener('touchcancel', fim, { passive: true });
  }
  let tCor = 0;                                         // 1 clique = cor · 2 cliques rápidos = formas
  box.addEventListener('click', (e) => { if (e.target.closest('a,button')) return;   // (16/12) 1 clique = cores · 2 cliques rápidos = formas sorteadas
    if (tCor) { clearTimeout(tCor); tCor = 0; trocaForma(); return; }
    tCor = setTimeout(() => { tCor = 0; trocaCor(); }, 260); });
  box.style.cursor = 'pointer';
  // qualidade automática: se os quadros passam de ~24 ms por 1,5 s, baixa a resolução (até 0,6)
  // (15/12) fps estável: reage rápido (~0,6 s abaixo de ~54 fps) e desce um degrau por vez:
  // sem MSAA na 2ª passada → menos pixels (até 0,6); nunca sobe de novo (sem vai-e-volta). Trocar a sombra recompilaria os materiais (outro tranco)
  let ema = 16.7, tUlt = 0, lento = 0, degrau = 0;
  const governa = () => { const n = performance.now(), d = n - tUlt; tUlt = n; if (!(d > 0 && d < 120)) return; ema += (d - ema) * 0.1;
    if (ema < 18.5) { lento = Math.max(0, lento - d); return; } lento += d; if (lento < 600) return;
    lento = 0; ema = 16.7; degrau++;
    if (rt.samples > 0) { const n2 = new THREE.WebGLRenderTarget(1, 1, { samples: 0 }); rt.dispose(); rt = n2; post.material.uniforms.tex.value = rt.texture; medir(); return; }
    const pr = r.getPixelRatio(); if (pr > 0.6) { r.setPixelRatio(Math.max(0.6, pr * 0.85)); medir(); } };
  const desenhar = () => { governa(); if (leve) { r.setRenderTarget(null); r.render(scene, cam); } else { r.setRenderTarget(rt); r.render(scene, cam); r.setRenderTarget(null); r.render(postScene, postCam); } };
  let visivel = true; new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(box);

  // ---------- laço (física calma: mola até o lugar, atrito forte; o mouse empurra conforme a velocidade dele)
  const relogio = new THREE.Clock(); const tmp = new THREE.Vector3();
  const passo = () => {
    requestAnimationFrame(passo);
    if (!visivel || document.hidden) { relogio.getDelta(); return; }
    const dt = Math.min(relogio.getDelta(), 1 / 30);
    { const k = 1 - Math.exp(-6 * dt); for (let i = 4; i < 8; i++) MAT[i].color.lerp(alvoCor[i < 6 ? 0 : 1], k); uFundo.tom.value.lerp(alvoFundo, k); uFundo.asp.value = cam.aspect; }   // cor desliza para a nova paleta
    if (!soltou) { desenhar(); return; }
    const raioMouse = R * 2.7;
    const ar = Math.min(3, Math.max(0.6, cam.aspect)), gx = 3.2 / (ar * ar);   // gravidade mais fraca na largura: o monte se espalha no formato do quadro
    const paredeY = Math.tan(cam.fov * Math.PI / 360) * cam.position.z, paredeX = paredeY * cam.aspect;
    if (mundo.x < 90 && antes.x < 90) velM.subVectors(mundo, antes).divideScalar(Math.max(dt, 1e-3)); else velM.set(0, 0, 0);
    antes.copy(mundo); const vm = Math.min(velM.length(), 40);
    // (17/12) celular: o giroscópio desloca o centro da gravidade, e as formas escorregam para o lado em que o aparelho inclina
    // (17/12) celular (como na lusion): as peças enchem o quadro; inclinar o aparelho desloca o bolo para o lado de baixo,
    // chacoalhar dá trancos que espalham tudo, e elas batem nas paredes do quadro como numa caixinha e voltam a juntar
    const G = window.RS_GIRO, caixa = cel && G && G.ativo;
    let tx = 0, ty = 0; if (caixa && G.ax !== undefined) { tx = Math.max(-40, Math.min(40, G.ax)); ty = Math.max(-40, Math.min(40, G.ay)); G.ax = 0; G.ay = 0; }
    const tranco = Math.hypot(tx, ty), ox = caixa ? (G.gx !== undefined ? G.gx * 0.6 + G.x * 0.4 : G.x) * paredeX * 0.55 : 0, oy = caixa ? (G.gy !== undefined ? -G.y * 0.7 : -G.y) * paredeY * 0.45 : 0;
    const sw = swipe; swipe = Math.max(0, swipe - dt * 120);
    const swx = sx * 0.04, swy = -sy * 0.04; sx *= Math.exp(-10 * dt); sy *= Math.exp(-10 * dt);
    for (const c of corpos) {
      const p = c.o.position;
      if (sw > 0.5 && mundo.x < 90) {   // (17/12 b) dedo na capa: empurrão em leque a partir do dedo, puxado no sentido da passada
        tmp.copy(p).sub(mundo); tmp.z = 0; const dd = Math.max(tmp.length(), 0.5), f = Math.exp(-dd / 4.5);
        c.v.addScaledVector(tmp.normalize(), sw * f * 9 * dt); c.v.x += swx * f * 60 * dt; c.v.y += swy * f * 60 * dt; c.v.z += (Math.random() - 0.5) * sw * f * dt;
      }
      if (caixa) {
        c.v.x -= (p.x - ox) * gx * dt; c.v.y -= (p.y - oy) * 3.2 * dt;
        if (tranco > 1.2) { c.v.x += -tx * (0.7 + Math.random() * 0.8); c.v.y += -ty * (0.7 + Math.random() * 0.8); c.v.z += (Math.random() - 0.5) * tranco * 0.6;
          c.w.x += (Math.random() - 0.5) * tranco * 0.8; c.w.y += (Math.random() - 0.5) * tranco * 0.8; }
      } else { c.v.x -= p.x * gx * dt; c.v.y -= p.y * 3.2 * dt; } c.v.z -= p.z * 2.4 * dt;                 // gravidade para o centro: juntam e se misturam
      tmp.copy(p).sub(mundo); tmp.z = 0; const d = tmp.length();
      if (d < raioMouse) {                                                                            // o mouse repele forte e rápido
        const f = 1 - d / raioMouse;
        c.v.addScaledVector(tmp.normalize(), (0.35 + f) * 520 * dt);   // mesma pancada com mouse lento ou rápido: espirra
        c.v.z += (Math.random() - 0.5) * 40 * f * dt;
      }
      if (d < raioMouse) {                                                                             // o tapa do mouse também faz girar, no sentido do empurrão
        tmp.copy(p).sub(mundo); tmp.z = 0; tmp.normalize();
        c.w.x += (-tmp.y * 2 + (Math.random() - 0.5)) * 70 * dt; c.w.y += (tmp.x * 2 + (Math.random() - 0.5)) * 70 * dt; c.w.z += (Math.random() - 0.5) * 50 * dt;
      }
      if (c.w.lengthSq() > (cel ? 36 : 144)) c.w.setLength(cel ? 6 : 12);
      c.w.multiplyScalar(Math.exp(-((cel ? 2.4 : 0.9) + 1.5 / (1 + c.w.lengthSq())) * dt));   // (17/12 b) celular: o giro morre mais rápido (sem giro sem fim)
      if (cel && c.w.lengthSq() < 0.04) c.w.set(0, 0, 0);                                                         // giro livre, mas vai perdendo força até parar                                                         // giro (só aparece nas formas que não são esfera)
      c.o.rotation.x += c.w.x * dt; c.o.rotation.y += c.w.y * dt; c.o.rotation.z += c.w.z * dt;
      if (c.cresce < 1) { c.cresce = Math.min(1, c.cresce + dt * 3); const s = c.cresce; c.forma.scale.setScalar(1 + 2.7 * Math.pow(s - 1, 3) + 1.7 * Math.pow(s - 1, 2)); }
      c.v.multiplyScalar(Math.exp(-1.7 * dt));                                                        // leves: deslizam mais e depois assentam
      p.addScaledVector(c.v, dt);
      const lx = cel ? paredeX - c.r * 0.6 : paredeX + c.r * 3, ly = cel ? paredeY - c.r * 0.6 : paredeY + c.r * 3, qq = cel ? -0.6 : -0.4;   // paredes da caixa (celular: dentro do quadro, com quique)
      if (p.x > lx || p.x < -lx) { p.x = Math.sign(p.x) * lx; c.v.x *= Math.abs(c.v.x) < 3 && cel ? 0 : qq; if (cel) c.w.multiplyScalar(0.85); }   // (17/12 b) encostada na parede: sem tremedeira nem giro
      if ((p.y > ly && !c.caindo) || p.y < -ly) { p.y = Math.max(-ly, Math.min(ly, p.y)); c.v.y *= Math.abs(c.v.y) < 3 && cel ? 0 : qq; if (cel) c.w.multiplyScalar(0.85); }
      if (c.caindo && p.y < ly) c.caindo = false;
      if (Math.abs(p.z) > 2.6) { p.z = Math.sign(p.z) * 2.6; c.v.z *= -0.4; }
    }
    for (let i = 0; i < corpos.length; i++) for (let j = i + 1; j < corpos.length; j++) {        // esferas batem entre si
      const a = corpos[i], b = corpos[j]; tmp.subVectors(b.o.position, a.o.position); const d = tmp.length(), m = a.r + b.r;
      if (d < m && d > 1e-4) { tmp.multiplyScalar((m - d) / d * 0.5); a.o.position.sub(tmp); b.o.position.add(tmp); const imp = tmp.length() * 9; a.v.addScaledVector(tmp, -imp); b.v.addScaledVector(tmp, imp);
        vRel.subVectors(b.v, a.v); const vr = vRel.length(); if (cel ? (vr > 14 || ((sw > 0.5 || tranco > 1.2) && vr > 6)) : vr > 4) {   /* (17/12 b) celular: peças paradas e encostadas não trocam giro (era o giro sem fim) */ eixo.crossVectors(tmp, vRel).multiplyScalar((cel ? 0.05 : 0.12) * (1 - 4 / vr) / Math.max(tmp.length(), 1e-3)); a.w.sub(eixo); b.w.add(eixo); if (cel) { const atr = Math.exp(-3 * dt); a.w.multiplyScalar(atr); b.w.multiplyScalar(atr); } } else { const atr = Math.exp(-5 * dt); a.w.multiplyScalar(atr); b.w.multiplyScalar(atr); } }   // encostadas: o atrito freia o giro   // batida passa giro
    }
    for (const p of pts) p.z = Math.min(1, p.z + dt * 0.8);  // rastro some
    desenhar();
  };
  passo(); requestAnimationFrame(() => requestAnimationFrame(ficouPronta));   // 1º quadro já desenhado (shaders compilados)
  // (15/12) as formas do duplo clique são enviadas à placa num momento ocioso (antes travava na 1ª troca de forma)
  // desenha cada forma minúscula por um quadro na própria cena (mesmas luzes e sombra = os mesmos shaders da troca)
  const aquece = () => { const g = new THREE.Group(); let k = 0;
    for (const nome of Object.keys(GEO).concat('cruz')) { const f = fazForma(nome, MAT[k++ % MAT.length]); f.scale.setScalar(0.001); f.position.set(0, 0, 0); g.add(f); }
    scene.add(g); desenhar(); scene.remove(g); };
  const ociosoCapa = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 1500));
  const depois = () => setTimeout(() => ociosoCapa(aquece), cel ? 7000 : 2500);   // (17/12 i) celular: bem depois da queda das peças
  if (document.readyState === 'complete') depois(); else addEventListener('load', depois, { once: true });
  window.RS_CAPA = { giroMax: () => Math.max(...corpos.map((c) => c.w.length())), giro: () => corpos.reduce((s, c) => s + c.w.length(), 0) / corpos.length, corpos: () => corpos.length, mexeu: () => mexeu };
}
