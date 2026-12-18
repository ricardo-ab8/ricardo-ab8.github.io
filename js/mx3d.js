/* Mini escavadeira em 3D, guiada pela rolagem (16/12/2026): "cabe onde a grande não cabe".
   A máquina (o mesmo .glb usado no After Effects) entra num corredor de obra; rolando, as paredes com fita de sinalização
   fecham e a cota em cima mostra a largura caindo de 3,0 m para 1,6 m; depois ela gira no lugar, a câmera chega perto e abre.
   Luz: a mesma do 3D da capa do site (sala de estúdio com softboxes em faixa, AgX 0.74, principal de cima/esquerda com sombra). */
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three/addons/libs/meshopt_decoder.module.js';

const bloco = document.getElementById('mx3d');
if (bloco) iniciar();

function iniciar() {
  const palco = bloco.querySelector('.k3-palco'), cv = palco.querySelector('canvas'), cota = palco.querySelector('.k3-cota');
  const passos = [...palco.querySelectorAll('.k3-passo')], barra = palco.querySelector('.k3-barra i');
  const CELK = innerWidth < 760; if (CELK) bloco.classList.add('k3-cola');   // (18/12 72) celular: palco preso por CSS (sticky), sem tremor
  const desk = matchMedia('(min-width: 1000px)'), leve = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, leve ? 1.25 : 2));
  r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 0.74; r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = leve ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  // ---------- luz da capa (idêntica ao capa3d.js)
  const estudio = new THREE.Scene();
  estudio.add(new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), new THREE.MeshBasicMaterial({ color: 0x1e2024, side: THREE.BackSide })));
  const soft = (w, h, x, y, z, ry, rx, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); estudio.add(m); };
  soft(16, 3, -2, 9.5, 4, 0, Math.PI / 2, 6); soft(2.2, 12, -13, 2, 3, Math.PI / 2, 0, 5); soft(1.6, 8, 12, 0, -2, -Math.PI / 2, 0, 2.5); soft(10, 2, 0, -2, 14, Math.PI, 0, 1.2);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(estudio, 0.03).texture; scene.environmentIntensity = 0.8;
  const sol = new THREE.DirectionalLight(0xffffff, 2.1); sol.position.set(-6, 9, 10);
  sol.castShadow = true; sol.shadow.mapSize.set(leve ? 1024 : 2048, leve ? 1024 : 2048); sol.shadow.radius = 6; sol.shadow.bias = -0.0004; if ('intensity' in sol.shadow) sol.shadow.intensity = 0.65; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 }); scene.add(sol);
  const contra = new THREE.DirectionalLight(0xffffff, 0.7); contra.position.set(7, -3, -6); scene.add(contra);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2c30, 0.35));

  // ---------- chão e corredor de obra (paredes com fita amarela e preta no topo)
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.34 }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);
  const fita = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d');
    g.fillStyle = '#ffc20e'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#111'; for (let x = -32; x < 288; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); t.anisotropy = 4; return t; })();
  const L = 9, HP = 1.3, ESP = 0.26;
  const matParede = new THREE.MeshStandardMaterial({ color: '#3a3a36', roughness: 0.85, metalness: 0 });
  const matFita = new THREE.MeshStandardMaterial({ map: fita, roughness: 0.6 });
  const parede = () => { const g = new THREE.Group();
    const corpo = new THREE.Mesh(new THREE.BoxGeometry(ESP, HP, L), matParede); corpo.position.y = HP / 2; corpo.castShadow = corpo.receiveShadow = true; g.add(corpo);
    const faixa = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.26), matFita); faixa.position.set(0, HP - 0.2, 0); faixa.rotation.y = Math.PI / 2; g.add(faixa);
    const f2 = faixa.clone(); f2.rotation.y = -Math.PI / 2; g.add(f2);
    return g; };
  const pE = parede(), pD = parede(); scene.add(pE, pD);
  pE.children[1].position.x = ESP / 2 + 0.002; pE.children[2].position.x = -ESP / 2 - 0.002;
  pD.children[1].position.x = ESP / 2 + 0.002; pD.children[2].position.x = -ESP / 2 - 0.002;

  // ---------- a máquina (comprimento normalizado; base no chão)
  const maq = new THREE.Group(); scene.add(maq);
  let meiaL = 1.2, pronto = false;
  const C = 4.2;
  const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
  const carrega = () => ld.load(bloco.dataset.glb, (g) => {
    const o = g.scene, gira = new THREE.Group(); gira.add(o);
    let bx = new THREE.Box3().setFromObject(o), s = bx.getSize(new THREE.Vector3());
    if (s.x > s.z) gira.rotation.y = Math.PI / 2;          // o comprimento da máquina fica ao longo do corredor (eixo z)
    gira.updateMatrixWorld(true); bx = new THREE.Box3().setFromObject(gira); s = bx.getSize(new THREE.Vector3());
    const c = bx.getCenter(new THREE.Vector3()), k = C / Math.max(s.x, s.y, s.z);
    const caixa = new THREE.Group(); caixa.add(gira); caixa.scale.setScalar(k); caixa.position.set(-c.x * k, -bx.min.y * k, -c.z * k);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    meiaL = s.x * k / 2;     // meia largura da máquina
    maq.add(caixa); pronto = true; bloco.classList.add('ok');
    try { if (r.compileAsync) r.compileAsync(scene, cam); } catch {}
  });
  const io0 = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io0.disconnect(); carrega(); } }, { rootMargin: '0px 150% 0px 150%' });
  io0.observe(bloco);

  // ---------- rolagem → progresso (mesmo esquema do kit3d.js)
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
  let W = 0, H = 0, vis = false, ent = 0, prog = 0, pSuave = 0, t0 = performance.now(), passoAt = -1;
  const mede = () => { const w = palco.clientWidth, h = palco.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; if (CELK) cam.setViewOffset(w, h, 0, -h * 0.12, w, h); cam.updateProjectionMatrix(); } };   // (18/12 72) celular: o 3D desce para baixo do texto
  new ResizeObserver(mede).observe(palco); mede();
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { rootMargin: '0px 30% 0px 30%' }).observe(bloco);
  const tr = document.getElementById('trilho');
  const baseX = () => { let v = 0, el = bloco; while (el && el !== tr) { v += el.offsetLeft; el = el.offsetParent; } return v; };
  const prende = (x, sk) => { if (!desk.matches) return;
    const left = x == null ? bloco.getBoundingClientRect().left : tr.getBoundingClientRect().left + baseX() - x;
    const w = bloco.offsetWidth, off = clamp(-left, 0, Math.max(0, w - innerWidth));
    palco.style.transform = `translate3d(${off}px,0,0) skewX(${-sk}deg)`;
    prog = w > innerWidth ? off / (w - innerWidth) : 0; ent = clamp((innerWidth - left) / (innerWidth * 0.85)); };
  const trilhoOk = !!(window.RS_TRILHO && window.RS_TRILHO.ouvir && tr && tr.contains(bloco));
  if (trilhoOk) window.RS_TRILHO.ouvir(prende);

  const alvo = new THREE.Vector3(), tmp = new THREE.Vector3();
  const M_DE = 3.0, M_ATE = 1.6;
  function quadro(now) {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    const b = bloco.getBoundingClientRect();
    if (desk.matches) { if (!trilhoOk) prende(null, 0); }
    else { const VH = CELK && H ? H : innerHeight;   // (18/12 72) altura fixa do palco: a barra do navegador não faz o progresso pular
      const off = clamp(-b.top, 0, Math.max(0, b.height - VH)); if (!CELK) palco.style.transform = `translate3d(0,${off}px,0)`;
      prog = b.height > VH ? off / (b.height - VH) : 0; ent = clamp((VH - b.top) / (VH * 0.85)); }
    if (!vis || !pronto) return;
    pSuave += (prog - pSuave) * (1 - Math.exp(-7 * dt));
    const p = reduz ? prog : pSuave, e = ease(ent), t = now / 1000;
    if (barra) barra.style.transform = `scaleX(${p.toFixed(4)})`;

    // etapas: 0 entra e as paredes fecham · 1 gira no lugar · 2 câmera perto · 3 abre
    const fecha = seg(p, 0.02, 0.3) - seg(p, 0.82, 0.97) * 0.6, gira = seg(p, 0.32, 0.56), perto = seg(p, 0.58, 0.68) - seg(p, 0.76, 0.86);
    const passo = p < 0.3 ? 0 : p < 0.57 ? 1 : p < 0.79 ? 2 : 3;
    if (passo !== passoAt) { passoAt = passo; passos.forEach((el, i) => el.classList.toggle('on', i === passo)); }

    // corredor: meia abertura vai de "larga" até encostar na máquina (com folga)
    const larga = meiaL * 2.3, justa = meiaL + 0.22, meia = larga + (justa - larga) * fecha;
    pE.position.x = -meia - ESP / 2; pD.position.x = meia + ESP / 2;
    // máquina: entra andando pelo corredor e para no meio; gira 360° no lugar
    const anda = ((1 - seg(p, 0, 0.26)) * 4 + (1 - e) * 3) * (CELK ? 0.55 : 1);   // (18/12 72) celular: entra mais perto do meio (não sai da tela)
    const ox = desk.matches ? 2.1 : 0;
    maq.position.set(0, 0, anda); maq.rotation.y = 0;
    const grupoX = ox; pE.position.x += grupoX; pD.position.x += grupoX; maq.position.x = grupoX;
    chao.position.y = 0;

    // câmera: 3/4 de cima; no "perto" desce e chega
    const dist = (desk.matches ? 16.5 : Math.max(21, 8 / (0.536 * Math.min(cam.aspect, 1))) * (CELK ? 1.3 : 1)) - (CELK ? 5 : 8) * perto;   // (18/12 72) celular: mais longe (cabe tudo)
    alvo.set(grupoX - (desk.matches ? 1.9 - 1.3 * perto : 0), 1.0, 0.4);
    // volta da câmera em torno da máquina (a máquina não gira: com as paredes justas ela atravessaria a parede)
    const ang = 0.56 - 0.2 * perto + gira * Math.PI * 2, hz = Math.hypot(0.5, 0.8) * dist;
    cam.position.set(alvo.x + Math.sin(ang) * hz, alvo.y + dist * (0.34 - 0.14 * perto), alvo.z + Math.cos(ang) * hz); cam.lookAt(alvo);

    // cota: entre as paredes, em cima; o número cai com o fechamento
    if (cota) {
      tmp.set(grupoX, HP + 0.45, 1.5).project(cam);
      const costas = Math.cos(0.56 + gira * Math.PI * 2) < 0.15;
      const mt = M_DE + (M_ATE - M_DE) * clamp(fecha / 1);
      cota.textContent = `← ${mt.toFixed(1).replace('.', ',')} m →`;
      cota.style.transform = `translate(calc(${((tmp.x + 1) / 2 * W).toFixed(1)}px - 50%),${((1 - tmp.y) / 2 * H).toFixed(1)}px)`;
      cota.style.opacity = (costas ? 0 : clamp(seg(p, 0.02, 0.1) * 1.2) * (1 - perto)).toFixed(3);
    }
    r.render(scene, cam);
  }
  requestAnimationFrame(quadro);
}
