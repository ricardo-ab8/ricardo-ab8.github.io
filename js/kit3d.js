/* Kit camisa e pistão em 3D, guiado pela rolagem (04/12/2026).
   O bloco fica preso na tela enquanto a rolagem anda: o kit surge e cresce, abre em vista explodida (como o desenho técnico
   do catálogo) com o nome de cada peça, a câmera chega no pistão e, no fim, tudo se monta e a camisa abre em corte
   para mostrar o pistão trabalhando. As peças são feitas aqui mesmo, por revolução do perfil (sem arquivo .glb).
   Luz: a mesma do 3D da capa do site (sala de estúdio com softboxes em faixa, luz principal de cima/esquerda com sombra suave). */
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';

const bloco = document.getElementById('kit3d');
if (bloco) iniciar();

function iniciar() {
  const palco = bloco.querySelector('.k3-palco'), cv = palco.querySelector('canvas');
  const passos = [...palco.querySelectorAll('.k3-passo')], rots = [...palco.querySelectorAll('.k3-rot')], barra = palco.querySelector('.k3-barra i');
  const CELK = innerWidth < 760; if (CELK) bloco.classList.add('k3-cola');   // (17/12 e) celular: palco preso por CSS (sticky), sem tremor
  const desk = matchMedia('(min-width: 1000px)'), leve = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, leve ? 1.25 : 2));
  r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.12; r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // ---------- luz da capa: estúdio cinza com softboxes compridos (reflexos em faixa no metal) + principal com sombra + contraluz
  const estudio = new THREE.Scene();
  estudio.add(new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), new THREE.MeshBasicMaterial({ color: 0x1e2024, side: THREE.BackSide })));
  const soft = (w, h, x, y, z, ry, rx, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); estudio.add(m); };
  soft(16, 3, -2, 9.5, 4, 0, Math.PI / 2, 6);
  soft(2.2, 12, -13, 2, 3, Math.PI / 2, 0, 5);
  soft(1.6, 8, 12, 0, -2, -Math.PI / 2, 0, 2.5);
  soft(10, 2, 0, -2, 14, Math.PI, 0, 1.2);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(estudio, 0.03).texture; scene.environmentIntensity = 1.4;
  const sol = new THREE.DirectionalLight(0xffffff, 2.1); sol.position.set(-6, 9, 10);
  sol.castShadow = true; sol.shadow.mapSize.set(leve ? 1024 : 2048, leve ? 1024 : 2048); sol.shadow.radius = 7; sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
  Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); scene.add(sol);
  const contra = new THREE.DirectionalLight(0xffffff, 0.7); contra.position.set(7, -3, -6); scene.add(contra);
  const verde = new THREE.SpotLight(0x48ff00, 40, 0, 0.6, 0.7); verde.position.set(-4, 2, -5); scene.add(verde, verde.target);   // toque da marca, bem fraco
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2c30, 0.35));
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.32 }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);

  // ---------- materiais (lados duplos: o perfil revolucionado não precisa de normais viradas para fora)
  const D = THREE.DoubleSide;
  const corte = new THREE.Plane(new THREE.Vector3(0, 0, -1), 50);
  const M = {
    aco: new THREE.MeshPhysicalMaterial({ color: '#d6dade', metalness: 1, roughness: 0.24, side: D, clippingPlanes: [corte], clipShadows: true }),
    brunido: new THREE.MeshPhysicalMaterial({ color: '#b9bdc3', metalness: 1, roughness: 0.2, side: D, clippingPlanes: [corte], clipShadows: true }),
    polido: new THREE.MeshPhysicalMaterial({ color: '#d4d7db', metalness: 1, roughness: 0.12, side: D }),
    grafite: new THREE.MeshPhysicalMaterial({ color: '#202124', metalness: 0.4, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25, side: D }),
    aluminio: new THREE.MeshPhysicalMaterial({ color: '#aeb2b7', metalness: 0.9, roughness: 0.33, side: D }),
    anel: new THREE.MeshPhysicalMaterial({ color: '#55585d', metalness: 1, roughness: 0.3, side: D }),
    borracha: new THREE.MeshPhysicalMaterial({ color: '#101112', metalness: 0, roughness: 0.72, side: D, clippingPlanes: [corte] }),
    furo: new THREE.MeshBasicMaterial({ color: '#060607', side: D }),
  };

  // perfil (r, y) → peça por revolução; cada trecho reto vira uma faixa com normal própria (quinas vivas)
  const N = leve ? 72 : 128;
  const torno = (pts, fase = 0, arco = Math.PI * 2) => mergeGeometries(pts.slice(1).map((p, i) =>
    new THREE.LatheGeometry([new THREE.Vector2(...pts[i]), new THREE.Vector2(...p)], N, fase, arco).toNonIndexed()));
  const malha = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

  // camisa: Ø externo com colar no topo, 3 frisos no terço de cima, 2 canais de vedação embaixo; furo interno brunido
  const R = 0.585, Ri = 0.5;
  const fora = [[Ri, -1], [R, -1], [R, -0.84]];
  for (const y of [-0.76, -0.64]) fora.push([R, y - 0.035], [0.555, y - 0.035], [0.555, y + 0.035], [R, y + 0.035]);
  for (const y of [0.36, 0.44, 0.52]) fora.push([R, y - 0.014], [0.572, y - 0.014], [0.572, y + 0.014], [R, y + 0.014]);
  fora.push([R, 0.86], [0.66, 0.88], [0.66, 1], [Ri, 1]);
  const camisa = new THREE.Group();
  camisa.add(malha(torno(fora), M.aco), malha(torno([[Ri, 1], [Ri, -1]]), M.brunido));

  // pistão: coroa grafite com câmara (bowl), 3 canais de anel, saia com faixa metálica, oco por baixo; furo do pino nos lados
  const P = 0.495, pist = new THREE.Group();
  const coroa = [[0, 0.44], [0.2, 0.47], [0.3, 0.55], [P, 0.55]];
  for (const y of [0.46, 0.38, 0.3]) coroa.push([P, y + 0.016], [0.468, y + 0.016], [0.468, y - 0.016], [P, y - 0.016]);
  coroa.push([P, -0.22]);
  pist.add(malha(torno(coroa), M.grafite), malha(torno([[P, -0.22], [P, -0.55], [0.43, -0.55], [0.43, 0.12], [0, 0.12]]), M.aluminio));
  for (const s of [1, -1]) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.15, 40), M.furo); f.position.x = s * 0.488; f.rotation.y = s * Math.PI / 2; pist.add(f);
    const aro = malha(new THREE.TorusGeometry(0.16, 0.018, 12, 48), M.aluminio); aro.position.x = s * 0.478; aro.rotation.y = Math.PI / 2; pist.add(aro);
  }

  // anéis do pistão (com a abertura), pino oco, travas e anéis de vedação
  const anel = (y) => { const g = malha(torno([[0.468, -0.014], [0.505, -0.014], [0.505, 0.014], [0.468, 0.014], [0.468, -0.014]], 0.15, Math.PI * 2 - 0.12), M.anel); return g; };
  const aneis = [anel(), anel(), anel()];
  const pino = malha(torno([[0.085, -0.47], [0.15, -0.47], [0.15, 0.47], [0.085, 0.47], [0.085, -0.47]]), M.polido); pino.rotation.z = Math.PI / 2;
  const trava = () => { const t = malha(new THREE.TorusGeometry(0.135, 0.013, 10, 48, Math.PI * 2 - 0.6), M.anel); t.rotation.y = Math.PI / 2; return t; };
  const travas = [trava(), trava()];
  const vedas = [0, 1].map(() => malha(new THREE.TorusGeometry(0.575, 0.024, 14, 96), M.borracha)).map((o) => { o.rotation.x = Math.PI / 2; return o; });

  // posição montada (A) e explodida (E), como no desenho do catálogo; o pistão carrega pino, anéis e travas quando montado
  const kit = new THREE.Group(); scene.add(kit);
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const pecas = [
    { o: camisa, A: V(0, 0), E: V(0, 2.55) },
    { o: vedas[0], A: V(0, -0.76), E: V(0, 1.05) }, { o: vedas[1], A: V(0, -0.64), E: V(0, 0.86) },
    { o: aneis[0], A: V(0, 0.61), E: V(0, 0.34), piston: true }, { o: aneis[1], A: V(0, 0.53), E: V(0, 0.1), piston: true }, { o: aneis[2], A: V(0, 0.45), E: V(0, -0.14), piston: true },
    { o: pist, A: V(0, 0.15), E: V(0, -1.15), piston: true },
    { o: pino, A: V(0, 0.15), E: V(1.55, -1.15), piston: true },
    { o: travas[0], A: V(-0.47, 0.15), E: V(-0.95, -1.15), piston: true }, { o: travas[1], A: V(0.47, 0.15), E: V(2.3, -1.15), piston: true },
  ];
  pecas.forEach((p) => kit.add(p.o));

  // ---------- rótulos (DOM) presos a um ponto de cada peça na vista explodida
  const ancora = { camisa: [1.05, 2.75], vedacao: [0.95, 0.95], aneis: [0.9, 0.1], pistao: [0.9, -1.2], pino: [2.05, -1.0], travas: [2.6, -1.0] };
  const tmp = new THREE.Vector3();

  // ---------- rolagem → progresso
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
  let vo = '', W = 0, H = 0, vis = false, ent = 0, prog = 0, pSuave = 0, t0 = performance.now(), passoAt = -1;
  const mede = () => {
    const w = palco.clientWidth, h = palco.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; vo = ''; cam.updateProjectionMatrix(); }   // celular: o 3D desce 13% (fica abaixo do texto)
  };
  new ResizeObserver(mede).observe(palco); mede();
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { rootMargin: '0px 30% 0px 30%' }).observe(bloco);

  // prender no computador: o trilho avisa a posição no mesmo quadro em que move a faixa (sem atraso = sem tremor),
  // e o palco desfaz a leve inclinação (skew) que a faixa ganha na velocidade
  const tr = document.getElementById('trilho');
  const prende = (x, sk) => {
    if (!desk.matches) return;
    const left = x == null ? bloco.getBoundingClientRect().left : tr.getBoundingClientRect().left + baseX() - x;
    const w = bloco.offsetWidth, off = clamp(-left, 0, Math.max(0, w - innerWidth));
    palco.style.transform = `translate3d(${off}px,0,0) skewX(${-sk}deg)`;
    prog = w > innerWidth ? off / (w - innerWidth) : 0;
    ent = clamp((innerWidth - left) / (innerWidth * 0.85));
  };
  // posição do bloco dentro do trilho, sem a transformação da faixa (soma os offsetLeft até o trilho)
  const baseX = () => { let v = 0, el = bloco; while (el && el !== tr) { v += el.offsetLeft; el = el.offsetParent; } return v; };
  const trilhoOk = !!(window.RS_TRILHO && window.RS_TRILHO.ouvir && tr && tr.contains(bloco));
  if (trilhoOk) window.RS_TRILHO.ouvir(prende);

  const alvo = new THREE.Vector3(), camPos = new THREE.Vector3(), dir = new THREE.Vector3();
  function quadro(now) {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    // prender o palco na tela (horizontal no computador, vertical no celular) e medir o progresso
    const b = bloco.getBoundingClientRect();
    if (desk.matches) {
      if (!trilhoOk) prende(null, 0);   // sem o trilho (não deveria acontecer): mede pela tela
    } else {
      // (18/12 69) celular: altura fixa do palco (100svh) no lugar de innerHeight, que muda quando a barra do navegador some/volta
      //   (o progresso pulava uns 3% e a câmera sacudia)
      const VH = CELK && H ? H : innerHeight;
      const off = clamp(-b.top, 0, Math.max(0, b.height - VH));
      if (!CELK) palco.style.transform = `translate3d(0,${off}px,0)`;
      prog = b.height > VH ? off / (b.height - VH) : 0;
      ent = clamp((VH - b.top) / (VH * 0.85));
    }
    if (!vis) return;
    pSuave += (prog - pSuave) * (1 - Math.exp(-7 * dt));
    const p = reduz ? prog : pSuave, e = ease(ent), t = now / 1000;
    if (barra) barra.style.transform = `scaleX(${p.toFixed(4)})`;

    // etapas: 0 surge · 1 explode (rótulos) · 2 foco no pistão · 3 monta, corta a camisa e o pistão trabalha
    const ex = seg(p, 0.2, 0.46) - seg(p, 0.72, 0.88);
    const foco = seg(p, 0.5, 0.62) - seg(p, 0.72, 0.84);
    const abre = seg(p, 0.86, 0.97);
    const bomba = abre * Math.sin(t * 3.2) * 0.32;
    const passo = p < 0.2 ? 0 : p < 0.5 ? 1 : p < 0.76 ? 2 : 3;
    if (passo !== passoAt) { passoAt = passo; passos.forEach((el, i) => el.classList.toggle('on', i === passo)); }

    for (const pc of pecas) {
      pc.o.position.lerpVectors(pc.A, pc.E, ex);
      if (pc.piston) pc.o.position.y += bomba;
    }
    // giro: devagar sozinho + a rolagem gira um pouco; no surgimento vem de lado, de baixo e pequeno
    kit.rotation.set(0.16 + 0.1 * foco, -0.6 + t * 0.12 * (1 - ex * 0.6) + p * 1.4 - (1 - e) * 1.5, 0);
    kit.scale.setScalar(0.5 + 0.5 * e);
    kit.position.set(desk.matches ? 1.15 : 0, -(1 - e) * 1.4, 0);
    chao.position.y = kit.position.y - 1.12 - 1.05 * ex;

    // câmera: enquadra o conjunto; explodido sobe e afasta; no foco chega perto do pistão
    const centroY = 0.72 * ex, dist = (desk.matches ? 9.2 : 11.5) + 4.6 * ex - (CELK ? 0.9 : 4.6) * foco + (CELK ? 1.2 * ex : 0);
    alvo.set(kit.position.x - (desk.matches ? 0.15 : 0), kit.position.y + centroY * kit.scale.x - (CELK ? 0.35 : 1.55) * foco, 0);
    camPos.set(alvo.x + 0.4, alvo.y + 0.9 - 0.3 * foco, dist);
    cam.position.copy(camPos); cam.lookAt(alvo);
    // (18/12 69) celular: centrado; só na vista explodida a cena vai um pouco para a esquerda (espaço dos nomes à direita)
    //   e desce abaixo do texto do topo (mais no foco, quando a câmera chega perto)
    if (CELK && W) { const k = `${(W * 0.13 * ex).toFixed(0)}|${(-H * (0.13 + 0.05 * foco + 0.03 * ex)).toFixed(0)}`;
      if (k !== vo) { vo = k; const [ox, oy] = k.split('|').map(Number); cam.setViewOffset(W, H, ox, oy, W, H); cam.updateProjectionMatrix(); } }

    // corte da camisa: um plano de frente para a câmera avança e abre metade do cilindro
    dir.copy(cam.position).sub(kit.position).normalize();
    corte.normal.copy(dir).negate();
    corte.constant = dir.dot(kit.position) + (1.2 - 1.2 * abre) * kit.scale.x + 0.001;

    // rótulos na vista explodida
    kit.updateMatrixWorld();
    const vr = clamp(ex * 1.6 - 0.6) * (1 - foco * 0.65);
    for (const el of rots) {
      const a = ancora[el.dataset.p]; tmp.set(a[0], a[1], 0).applyMatrix4(kit.matrixWorld).project(cam);
      let lx = (tmp.x + 1) / 2 * W;
      if (CELK) { if (!el._w) el._w = el.offsetWidth; lx = Math.min(lx, W - 10 - (el._w || 0)); }   // (18/12 69) nome nunca sai da tela
      el.style.transform = `translate(${lx.toFixed(1)}px,${((1 - tmp.y) / 2 * H).toFixed(1)}px)`;
      el.style.opacity = vr.toFixed(3);
    }
    r.render(scene, cam);
  }
  // (15/12) aquecimento: compilar os materiais metálicos (com sombra e corte) na 1ª aparição travava a rolagem ~0,6 s.
  // Agora eles compilam em paralelo logo depois que a página carrega, e um desenho de teste (fora da tela) termina o serviço.
  const aquece = async () => {
    try { mede(); cam.position.set(0.4, 0.9, 9.2); cam.lookAt(0, 0, 0); kit.updateMatrixWorld(); if (r.compileAsync) await r.compileAsync(scene, cam); } catch {}
    const ocioso = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    ocioso(() => { if (!vis) try { r.render(scene, cam); } catch {} }, { timeout: 2000 });
  };
  if (document.readyState === 'complete') setTimeout(aquece, 600); else addEventListener('load', () => setTimeout(aquece, 600), { once: true });
  requestAnimationFrame(quadro);
}
