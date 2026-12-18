/* Diferencial ZF em 3D, guiado pela rolagem (16/12/2026).
   O modelo é o mesmo .glb do diferencial traseiro usado no After Effects (Advanced 3D) para o vídeo, na versão leve.
   Luz: a mesma do 3D da capa do site (sala de estúdio com softboxes em faixa, AgX 0.74, principal de cima/esquerda
   com sombra suave, contraluz fraca e hemisférica). Rolagem: surge, gira, aproxima nos pontos de desgaste e assina a ZF. */
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three/addons/libs/meshopt_decoder.module.js';

const bloco = document.getElementById('dif3d');
if (bloco) iniciar();

function iniciar() {
  const palco = bloco.querySelector('.k3-palco'), cv = palco.querySelector('canvas');
  const passos = [...palco.querySelectorAll('.k3-passo')], rots = [...palco.querySelectorAll('.k3-rot')], barra = palco.querySelector('.k3-barra i');
  const CELK = innerWidth < 760; if (CELK) bloco.classList.add('k3-cola');   // (18/12 70) celular: palco preso por CSS (sticky), sem tremor
  const desk = matchMedia('(min-width: 1000px)'), leve = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, leve ? 1.25 : 2));
  r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 0.74; r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = leve ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // ---------- luz da capa (idêntica ao capa3d.js)
  const estudio = new THREE.Scene();
  estudio.add(new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), new THREE.MeshBasicMaterial({ color: 0x1e2024, side: THREE.BackSide })));
  const soft = (w, h, x, y, z, ry, rx, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); estudio.add(m); };
  soft(16, 3, -2, 9.5, 4, 0, Math.PI / 2, 6);      // faixa larga em cima
  soft(2.2, 12, -13, 2, 3, Math.PI / 2, 0, 5);     // faixa vertical à esquerda
  soft(1.6, 8, 12, 0, -2, -Math.PI / 2, 0, 2.5);   // faixa menor à direita
  soft(10, 2, 0, -2, 14, Math.PI, 0, 1.2);         // rebatedor fraco na frente
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(estudio, 0.03).texture; scene.environmentIntensity = 0.8;
  const sol = new THREE.DirectionalLight(0xffffff, 2.1); sol.position.set(-6, 9, 10);
  sol.castShadow = true; sol.shadow.mapSize.set(leve ? 1024 : 2048, leve ? 1024 : 2048); sol.shadow.radius = 6; sol.shadow.bias = -0.0004; if ('intensity' in sol.shadow) sol.shadow.intensity = 0.65; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); scene.add(sol);
  const contra = new THREE.DirectionalLight(0xffffff, 0.7); contra.position.set(7, -3, -6); scene.add(contra);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2c30, 0.35));
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.3 }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);

  // ---------- a peça (comprimento normalizado em 5 unidades; centro na origem)
  const peca = new THREE.Group(); scene.add(peca);
  const C = 5; let meia = { x: 2.5, y: 0.75, z: 1.3 }, pronto = false;
  // pontos de atenção (em fração da meia-caixa): flanges dos semieixos, carcaça central e entrada do pinhão
  const ancora = { flange: [0.97, 0.05, 0], carcaca: [-0.12, 0.95, 0], pinhao: [0.28, -0.3, -0.95], semieixo: [-0.62, 0.3, 0] };
  const tmp = new THREE.Vector3();
  const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
  const carrega = () => ld.load(bloco.dataset.glb, (g) => {
    const o = g.scene, bx = new THREE.Box3().setFromObject(o), s = bx.getSize(new THREE.Vector3()), c = bx.getCenter(new THREE.Vector3());
    const k = C / Math.max(s.x, s.y, s.z); o.position.copy(c).multiplyScalar(-k); o.scale.setScalar(k);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    meia = { x: s.x * k / 2, y: s.y * k / 2, z: s.z * k / 2 };
    peca.add(o); pronto = true; bloco.classList.add('ok');
    try { if (r.compileAsync) r.compileAsync(scene, cam); } catch {}
  });
  // só baixa quando a página já carregou (o vídeo do celular vem antes)
  const io0 = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io0.disconnect(); carrega(); } }, { rootMargin: '0px 150% 0px 150%' });
  io0.observe(bloco);

  // ---------- rolagem → progresso (mesmo esquema do kit3d.js)
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
  let W = 0, H = 0, vis = false, ent = 0, prog = 0, pSuave = 0, t0 = performance.now(), passoAt = -1;
  const mede = () => {
    const w = palco.clientWidth, h = palco.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  };
  new ResizeObserver(mede).observe(palco); mede();
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { rootMargin: '0px 30% 0px 30%' }).observe(bloco);

  const tr = document.getElementById('trilho');
  const baseX = () => { let v = 0, el = bloco; while (el && el !== tr) { v += el.offsetLeft; el = el.offsetParent; } return v; };
  const prende = (x, sk) => {
    if (!desk.matches) return;
    const left = x == null ? bloco.getBoundingClientRect().left : tr.getBoundingClientRect().left + baseX() - x;
    const w = bloco.offsetWidth, off = clamp(-left, 0, Math.max(0, w - innerWidth));
    palco.style.transform = `translate3d(${off}px,0,0) skewX(${-sk}deg)`;
    prog = w > innerWidth ? off / (w - innerWidth) : 0;
    ent = clamp((innerWidth - left) / (innerWidth * 0.85));
  };
  const trilhoOk = !!(window.RS_TRILHO && window.RS_TRILHO.ouvir && tr && tr.contains(bloco));
  if (trilhoOk) window.RS_TRILHO.ouvir(prende);

  const alvo = new THREE.Vector3();
  function quadro(now) {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    const b = bloco.getBoundingClientRect();
    if (desk.matches) { if (!trilhoOk) prende(null, 0); }
    else {
      const VH = CELK && H ? H : innerHeight;   // (18/12 70) altura fixa do palco: a barra do navegador não faz o progresso pular
      const off = clamp(-b.top, 0, Math.max(0, b.height - VH));
      if (!CELK) palco.style.transform = `translate3d(0,${off}px,0)`;
      prog = b.height > VH ? off / (b.height - VH) : 0;
      ent = clamp((VH - b.top) / (VH * 0.85));
    }
    if (!vis || !pronto) return;
    pSuave += (prog - pSuave) * (1 - Math.exp(-7 * dt));
    const p = reduz ? prog : pSuave, e = ease(ent), t = now / 1000;
    if (barra) barra.style.transform = `scaleX(${p.toFixed(4)})`;

    // etapas: 0 surge e gira · 1 volta inteira (o que a câmera não mostra) · 2 perto dos pontos de desgaste · 3 assinatura
    const perto = seg(p, 0.48, 0.6) - seg(p, 0.76, 0.88);
    const passo = p < 0.24 ? 0 : p < 0.5 ? 1 : p < 0.78 ? 2 : 3;
    if (passo !== passoAt) { passoAt = passo; passos.forEach((el, i) => el.classList.toggle('on', i === passo)); }

    const giro = reduz ? 0 : t * 0.16 * (1 - perto * 0.85);
    peca.rotation.set(0.12 + 0.18 * perto, -0.7 + giro + p * Math.PI * 1.6 - (1 - e) * 1.4, 0);
    peca.scale.setScalar(0.55 + 0.45 * e);
    const px = desk.matches ? 1.25 + 0.5 * perto : 0, py = (desk.matches ? 0 : -0.9) - (1 - e) * 1.2 + Math.sin(t * 0.9) * 0.05;
    peca.position.set(px, py, 0);
    chao.position.y = py - meia.y * peca.scale.x - 0.9;

    const dist = (desk.matches ? 13.5 : Math.max(15, 6.2 / (0.536 * Math.min(cam.aspect, 1)))) - (CELK ? 0.6 : 2.6) * perto;   // (18/12 70) celular: no foco chega menos perto (a peça não corta nas laterais)   // celular em pé: afasta até a peça caber na largura
    alvo.set(px - (desk.matches ? 0.2 + 0.9 * perto : 0), py + 0.1, 0);
    cam.position.set(alvo.x + 0.3, alvo.y + 1.6 - 0.5 * perto, dist); cam.lookAt(alvo);

    // rótulos nos pontos de desgaste
    peca.updateMatrixWorld();
    const vr = clamp(perto * 1.5 - 0.3);
    for (const el of rots) {
      const a = ancora[el.dataset.p]; tmp.set(a[0] * meia.x, a[1] * meia.y, a[2] * meia.z).applyMatrix4(peca.matrixWorld).project(cam);
      let lx = (tmp.x + 1) / 2 * W;
      if (CELK) { if (!el._w) el._w = el.offsetWidth; lx = Math.max(10, Math.min(lx, W - 10 - (el._w || 0))); }   // (18/12 70) nome nunca sai da tela
      el.style.transform = `translate(${lx.toFixed(1)}px,${((1 - tmp.y) / 2 * H).toFixed(1)}px)`;
      el.style.opacity = (tmp.z < 1 ? vr : 0).toFixed(3);
    }
    r.render(scene, cam);
  }
  requestAnimationFrame(quadro);
}
