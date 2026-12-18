/* Símbolo da Media Portal em 3D guiado pela rolagem (04/12/2026).
   O contorno vem do próprio logo (assets/proj/media-portal/3d/simbolo.json, gerado por etapa7/mp_simbolo.py) e é extrudado com chanfro.
   Mesmo mecanismo do kit 3D: o bloco fica preso na tela enquanto a rolagem anda.
   1 o núcleo laranja surge · 2 os arcos nascem do ponto e giram até o lugar · 3 as peças se afastam em profundidade (rótulos)
   · 4 a marca montada na frente da parede de telas (as cenas do institucional). Luz igual à da capa do site. */
import * as THREE from 'three';
import { extrudaSuave } from './suave3d.js';

const bloco = document.getElementById('mp3d');

function iniciar() {
  const palco = bloco.querySelector('.k3-palco'), cv = palco.querySelector('canvas');
  const passos = [...palco.querySelectorAll('.k3-passo')], rots = [...palco.querySelectorAll('.k3-rot')], barra = palco.querySelector('.k3-barra i');
  const base = bloco.dataset.base, desk = matchMedia('(min-width: 1000px)'), leve = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // (18/12) celular: palco preso por CSS (sticky), como no kit da Pavoni — sem o script mover o palco a cada quadro
  //   (chegava um quadro atrasado em relação à rolagem do telefone = tremor/piscada); símbolo afastado e centrado para caber em pé
  const CELK = innerWidth < 760; if (CELK) bloco.classList.add('k3-cola');
  let cx0 = 0;

  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, leve ? 1.25 : 2));
  r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // ---------- luz da capa: estúdio com softboxes (reflexos em faixa no metal) + principal com sombra + contraluz
  const estudio = new THREE.Scene();
  estudio.add(new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), new THREE.MeshBasicMaterial({ color: 0x0c2a66, side: THREE.BackSide })));
  const soft = (w, h, x, y, z, ry, rx, k, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); estudio.add(m); };
  soft(16, 3, -2, 9.5, 4, 0, Math.PI / 2, 6);
  soft(2.2, 12, -13, 2, 3, Math.PI / 2, 0, 5);
  soft(1.6, 8, 12, 0, -2, -Math.PI / 2, 0, 3, 0x6ba4ec);   // (08/12) softbox lateral no azul de destaque do manual
  soft(10, 2, 0, -2, 14, Math.PI, 0, 1.2);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(estudio, 0.03).texture; scene.environmentIntensity = 1.05;
  const sol = new THREE.DirectionalLight(0xffffff, 2.0); sol.position.set(-6, 9, 10);
  sol.castShadow = true; sol.shadow.mapSize.set(leve ? 1024 : 2048, leve ? 1024 : 2048); sol.shadow.radius = 8; sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
  Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); scene.add(sol);
  const contra = new THREE.DirectionalLight(0x6ba4ec, 1.0); contra.position.set(7, -3, -6); scene.add(contra);
  const recorte = new THREE.DirectionalLight(0xff6a24, 1.4); recorte.position.set(-7, -4, -5); scene.add(recorte);   // (08/12) filete laranja da marca na borda
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a2030, 0.3));
  const brilho = new THREE.PointLight(0x9fc4f5, 0, 6, 1.6); scene.add(brilho);   // o núcleo acende os arcos por dentro

  const raiz = new THREE.Group(); scene.add(raiz);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.35 }));
  chao.rotation.x = -Math.PI / 2; chao.position.y = -1.45; chao.receiveShadow = true; raiz.add(chao);

  // ---------- parede de telas: as 8 cenas do institucional, em arco atrás do símbolo, piscando de leve
  const tl = new THREE.TextureLoader(), texs = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const t = tl.load(`${base}tela-${i}.jpg`); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const parede = new THREE.Group(); raiz.add(parede);
  const telas = [], TW = 1.55, TH = TW * 9 / 16, COL = 11, LIN = 6, RAIO = 14;
  const gtela = new THREE.PlaneGeometry(TW, TH);
  for (let l = 0; l < LIN; l++) for (let c = 0; c < COL; c++) {
    const ang = (c - (COL - 1) / 2) * (TW + 0.12) / RAIO;
    const m = new THREE.MeshBasicMaterial({ map: texs[(c * 3 + l * 5) % 8], transparent: true, opacity: 0, toneMapped: false, color: 0xffffff });
    const o = new THREE.Mesh(gtela, m);
    o.position.set(Math.sin(ang) * RAIO, (l - (LIN - 1) / 2) * (TH + 0.12) + 0.6, -Math.cos(ang) * RAIO + RAIO - 6.5);
    o.rotation.y = -ang; parede.add(o);
    const lar = Math.random() < 0.18;   // algumas telas em laranja, como no filme
    telas.push({ o, m, f: Math.random() * 6.28, v: 0.4 + Math.random() * 1.4, base: 0.18 + Math.random() * 0.32, lar, lado: Math.min(1, Math.max(0.12, (o.position.x + 7) / 9)), dist: Math.hypot(c - (COL - 1) / 2, (l - (LIN - 1) / 2) * 1.6) });
  }

  // ---------- símbolo: arco externo, arco interno e núcleo, extrudados do contorno do logo
  // (08/12) branco acetinado sobre azul, como pede o manual (logo branco em fundo escuro); o núcleo emite um azul claro
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xeef3fa, metalness: 0, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x9fc4f5) });
  const metal2 = metal;
  const nucleo = new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0x6ba4ec, emissiveIntensity: 0.2, metalness: 0, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const pecas = [];
  // halo do núcleo (sprite aditivo com gradiente)
  const cvH = document.createElement('canvas'); cvH.width = cvH.height = 128; const cx = cvH.getContext('2d');
  const gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(210,230,255,1)'); gr.addColorStop(0.25, 'rgba(107,164,236,.5)'); gr.addColorStop(1, 'rgba(107,164,236,0)');
  cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cvH), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  const simbolo = new THREE.Group(); raiz.add(simbolo);

  fetch(base + 'simbolo.json').then((x) => x.json()).then((polis) => {
    polis.forEach((pts, i) => {
      const fundo = i === 2 ? 0.42 : 0.3;
      const { g, c } = extrudaSuave(pts, fundo, 0.075);   // (08/12) contorno arredondado + bisel macio + normais suaves
      const o = new THREE.Mesh(g, [metal, metal2, nucleo][i]); o.castShadow = true; o.receiveShadow = true;
      o.position.copy(c).setZ(0); simbolo.add(o);
      pecas.push({ o, c: c.clone().setZ(0), i });
    });
    const d = pecas[2]; d.o.add(halo); halo.position.z = 0.35;
    const bx = new THREE.Box3(); pecas.forEach((q) => bx.expandByObject(q.o)); cx0 = (bx.min.x + bx.max.x) / 2;   // centro do símbolo montado
  });

  // ---------- rolagem → progresso (o trilho avisa a posição no mesmo quadro: sem tremor)
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
  const mola = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5));   // chega com um leve balanço
  let W = 0, H = 0, vis = false, ent = 0, prog = 0, pSuave = 0, t0 = performance.now(), passoAt = -1, relogio = 0;
  const mx = { x: 0, y: 0, sx: 0, sy: 0 };
  palco.addEventListener('pointermove', (ev) => { const b = palco.getBoundingClientRect(); mx.x = (ev.clientX - b.left) / b.width - 0.5; mx.y = (ev.clientY - b.top) / b.height - 0.5; });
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
  const mede = () => { const w = palco.clientWidth, h = palco.clientHeight; if (!w || !h) return; if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; if (CELK) cam.setViewOffset(w, h, 0, -h * 0.1, w, h); cam.updateProjectionMatrix(); } };   // celular: o 3D desce um pouco (abaixo do texto)
  new ResizeObserver(mede).observe(palco); mede();
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { rootMargin: '0px 30% 0px 30%' }).observe(bloco);

  const tmp = new THREE.Vector3(), alvo = new THREE.Vector3();
  const ROT = { externo: [0, 0.55, 0.45], interno: [1, 0.5, 0.2], nucleo: [2, 0.4, 0] };   // peça, x relativo, y relativo (para o rótulo)
  function quadro(now) {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; relogio += dt;
    if (desk.matches) { if (!trilhoOk) prende(null, 0); }
    else {
      const b = bloco.getBoundingClientRect(), off = clamp(-b.top, 0, Math.max(0, b.height - innerHeight));
      if (!CELK) palco.style.transform = `translate3d(0,${off}px,0)`;
      prog = b.height > innerHeight ? off / (b.height - innerHeight) : 0; ent = clamp((innerHeight - b.top) / (innerHeight * 0.85));
    }
    if (!vis) return;
    pSuave += (prog - pSuave) * (1 - Math.exp(-7 * dt));
    const p = reduz ? prog : pSuave, e = ease(ent);
    if (barra) barra.style.transform = `scaleX(${p.toFixed(4)})`;
    mx.sx += (mx.x - mx.sx) * (1 - Math.exp(-4 * dt)); mx.sy += (mx.y - mx.sy) * (1 - Math.exp(-4 * dt));

    // etapas: 0 núcleo · 1 arcos · 2 profundidade · 3 montado
    const surge = mola(clamp(e * 1.25));   // (08/12) o núcleo (a bolinha) já aparece quando o bloco entra, antes de rolar
    const arcoE = clamp((p - 0.16) / 0.22), arcoI = clamp((p - 0.12) / 0.2);
    const ex = seg(p, 0.46, 0.6) - seg(p, 0.74, 0.86);
    const fim = seg(p, 0.8, 0.95);
    const passo = p < 0.12 ? 0 : p < 0.42 ? 1 : p < 0.76 ? 2 : 3;
    if (passo !== passoAt) { passoAt = passo; passos.forEach((el, i) => el.classList.toggle('on', i === passo)); }

    for (const P of pecas) {
      const { o, c, i } = P;
      if (i === 2) {   // núcleo: surge com balanço e pulsa
        const s = Math.max(0.001, surge) * (1 + Math.sin(relogio * 2.2) * 0.02 * fim);
        o.scale.setScalar(s); o.position.set(c.x, c.y, 1.1 * ex); o.rotation.set(0, Math.sin(relogio * 0.8) * 0.15, 0);
        continue;
      }
      const a = mola(i === 0 ? arcoE : arcoI), dc = pecas.find((q) => q.i === 2);
      const de = dc ? dc.c : new THREE.Vector3();
      o.visible = a > 0.015;   // (08/12) arcos escondidos até começarem a montar (sem o logo "deitado" no início)
      o.scale.setScalar(Math.max(0.001, 0.15 + 0.85 * a));
      o.position.set(de.x + (c.x - de.x) * a, de.y + (c.y - de.y) * a, (i === 0 ? -0.7 : 0.2) * ex);
      o.rotation.set((1 - a) * -1.35, 0, (1 - a) * (i === 0 ? 2.6 : -2.2));
    }
    const nuc = pecas.find((q) => q.i === 2);
    const luz = surge * (0.55 + 0.45 * fim) * (0.9 + 0.1 * Math.sin(relogio * 2.2));
    nucleo.emissiveIntensity = 0.1 + 0.4 * luz;
    halo.material.opacity = 0.5 * luz; halo.scale.setScalar(1.4 + 0.5 * fim + Math.sin(relogio * 2.2) * 0.08);
    if (nuc) { nuc.o.getWorldPosition(tmp); brilho.position.copy(tmp).add(new THREE.Vector3(0, 0.3, 0.6)); }
    brilho.intensity = 14 * luz;

    // parede: acende do centro para fora; telas piscando; um pouco mais viva no fim
    const acende = seg(p, 0.0, 0.3);
    for (const T of telas) {
      const lig = clamp(acende * 9 - T.dist * 0.9);
      const pis = T.base + 0.12 * Math.sin(relogio * T.v + T.f) + (Math.sin(relogio * 7 + T.f * 3) > 0.985 ? 0.25 : 0);
      T.m.opacity = lig * (0.55 + 0.3 * fim) * T.lado;
      const k = pis * (0.75 + 0.5 * fim);
      T.m.color.setRGB(T.lar ? k * 1.0 : k * 0.42, T.lar ? k * 0.42 : k * 0.66, T.lar ? k * 0.16 : k * 1.25);   // (08/12) telas no azul-marinho, algumas no laranja da marca
    }
    parede.position.y = Math.sin(relogio * 0.2) * 0.05;

    // conjunto: entra girando, mostra a profundidade de lado, termina de frente e flutuando
    simbolo.rotation.set(0.12 * ex + mx.sy * 0.15, -0.85 * ex + (1 - e) * 0.8 + Math.sin(relogio * 0.5) * 0.06 * (1 - ex) + mx.sx * 0.35, 0);
    simbolo.position.set(CELK ? -cx0 : 0, 0.05 + Math.sin(relogio * 0.9) * 0.04, 0);
    raiz.position.set(desk.matches ? 1.9 : 0, -(1 - e) * 1.2, 0);
    raiz.scale.setScalar(0.7 + 0.3 * e);

    const dist = (desk.matches ? 14 : CELK ? 16 * Math.max(1, 0.7 / Math.max(0.3, W / Math.max(1, H))) : 16) - 0.6 * fim + 0.8 * ex;   // celular em pé: afasta até o símbolo caber na largura
    alvo.set(raiz.position.x - (desk.matches ? 0.25 : 0), raiz.position.y + 0.1, 0);
    cam.position.set(alvo.x + mx.sx * 0.4, alvo.y + 0.35 - mx.sy * 0.3, dist); cam.lookAt(alvo);

    // rótulos (só com as peças afastadas)
    raiz.updateMatrixWorld();
    for (const el of rots) {
      const [pi, rx, ry] = ROT[el.dataset.p] || [0, 0, 0], P = pecas.find((q) => q.i === pi);
      if (!P) continue;
      P.o.geometry.computeBoundingBox(); const bb = P.o.geometry.boundingBox;
      tmp.set(bb.max.x * rx * 2, bb.max.y * ry * 2, bb.max.z).applyMatrix4(P.o.matrixWorld).project(cam);
      let lx = (tmp.x + 1) / 2 * W; if (CELK) { const lw = el.offsetWidth || 0; lx = Math.max(10, Math.min(W - lw - 10, lx)); }   // celular: a legenda não sai da tela
      el.style.transform = `translate(${lx.toFixed(1)}px,${((1 - tmp.y) / 2 * H).toFixed(1)}px)`;
      el.style.opacity = clamp(ex * 1.6 - 0.5).toFixed(3);
    }
    r.render(scene, cam);
  }
  requestAnimationFrame(quadro);
}

if (bloco) iniciar();
