/* Logo da marca em 3D no topo da página de marca (08/12/2026).
   ORAYON ("vidro"): a estrela em três camadas de vidro empilhadas, rosa → lilás → azul, como a versão 3D da marca.
   Media Portal ("branco"): o símbolo branco acetinado sobre o azul-marinho, com ondas de sinal saindo do núcleo
   (o manual descreve o símbolo como emissão e distribuição de sinal).
   Pavoni ("pavoni", 10/12): a espiral do logo tradicional em verde de pintura de máquina, brilhante, com o furo vazado.
   Forma: JSON de polígonos (etapa7/svg_forma.py e mp_simbolo.py). Entra montando, flutua, segue o mouse e abre as camadas com a rolagem. */
import * as THREE from 'three';
import { extrudaSuave } from './suave3d.js?v=1010p';

const caixa = document.querySelector('.marca-3d');

function iniciar() {
  const cv = caixa.querySelector('canvas'), estilo = caixa.dataset.estilo, forma = caixa.dataset.forma;
  const leve = innerWidth < 760 || matchMedia('(pointer: coarse)').matches, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, leve ? 1.25 : 2));
  r.toneMapping = THREE.AgXToneMapping; const pv = estilo === 'pavoni', pal3d = caixa.dataset.palavra3d;   // (10/12) data-palavra3d: "PAVONI Tratorpeças" também extrudado (card de Trabalhos)
  const desloc = pal3d ? -4.94 * 0.62 : 0;   // centro do logo inteiro (espiral + palavra) no meio da cena
  if (pv) r.toneMapping = THREE.NeutralToneMapping;   // o AgX desbota o verde-neon da marca
  r.toneMappingExposure = estilo === 'vidro' ? 1.3 : pv ? 1.0 : 1.35; r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(caixa.dataset.telas ? 30 : 28, 1, 0.1, 100);

  // estúdio para os reflexos: softboxes nas cores da marca
  const est = new THREE.Scene();
  est.add(new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), new THREE.MeshBasicMaterial({ color: estilo === 'vidro' ? 0x0d0a1c : pv ? 0x031a05 : 0x0c2a66, side: THREE.BackSide })));
  const sb = (w, h, x, y, z, ry, rx, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); est.add(m); };
  if (estilo === 'vidro') { sb(14, 3, 0, 9, 3, 0, Math.PI / 2, 0xffffff, 4); sb(3, 12, -12, 1, 2, Math.PI / 2, 0, 0xff7ad0, 5); sb(3, 12, 12, 0, 1, -Math.PI / 2, 0, 0x6aa8ff, 5); sb(10, 2, 0, -3, 13, Math.PI, 0, 0xc9a2ff, 2); }
  else if (pv) { sb(16, 3, -2, 9.5, 4, 0, Math.PI / 2, 0xffffff, 5); sb(2.4, 12, -13, 2, 3, Math.PI / 2, 0, 0xffffff, 3); sb(2, 10, 12, 0, -1, -Math.PI / 2, 0, 0x7dff4a, 5); sb(10, 2, 0, -2, 14, Math.PI, 0, 0x48ff00, 0.5); }
  else { sb(16, 3, -2, 9.5, 4, 0, Math.PI / 2, 0xffffff, 6); sb(2.2, 12, -13, 2, 3, Math.PI / 2, 0, 0xffffff, 4); sb(1.6, 8, 12, 0, -2, -Math.PI / 2, 0, 0x2563eb, 5); sb(1.4, 6, -11, -3, -4, Math.PI / 2, 0, 0xe85a18, 2.5); sb(10, 2, 0, -2, 14, Math.PI, 0, 0xffffff, 1.2); }
  scene.environment = new THREE.PMREMGenerator(r).fromScene(est, 0.03).texture; scene.environmentIntensity = estilo === 'vidro' ? 1.2 : pv ? 0.9 : 1.7;
  const sol = new THREE.DirectionalLight(0xffffff, estilo === 'vidro' ? 1.4 : pv ? 1.8 : 2.6); sol.position.set(-5, 8, 9); scene.add(sol);
  const contra = new THREE.DirectionalLight(estilo === 'vidro' ? 0xb38bff : pv ? 0x9dff6a : 0x6ba4ec, pv ? 2.2 : 1.2); contra.position.set(6, -2, -6); scene.add(contra);
  if (estilo === 'branco') { const lj = new THREE.DirectionalLight(0xff6a24, 1.6); lj.position.set(-6, -3, -3); scene.add(lj); }   // (08/12) filete laranja da marca
  scene.add(new THREE.HemisphereLight(0xffffff, pv ? 0x0b3a0e : 0x1a3366, estilo === 'vidro' ? 0.35 : 0.9));

  const grupo = new THREE.Group(); scene.add(grupo);
  const pecas = [], ondas = [];
  const ext = (pts, prof, bisel) => {
    let v = pts.map(([x, y]) => new THREE.Vector2(x, y)); if (THREE.ShapeUtils.isClockWise(v)) v = v.reverse();
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(v), { depth: prof, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.8, bevelSegments: 6, curveSegments: 10 });
    g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); g.translate(-c.x, -c.y, -c.z); return { g, c };
  };

  // (08/12) "na frente do acervo": parede curva com as cenas do institucional atrás do símbolo (só quando há data-telas)
  const telasBase = caixa.dataset.telas, telas = [];
  const parede = new THREE.Group(); scene.add(parede);
  if (telasBase) {
    const tl = new THREE.TextureLoader(), texs = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const t = tl.load(`${telasBase}tela-${i}.jpg`); t.colorSpace = THREE.SRGBColorSpace; return t; });
    const TW = 1.55, TH = TW * 9 / 16, COL = 13, LIN = 7, RAIO = 14, gt = new THREE.PlaneGeometry(TW, TH);
    for (let l = 0; l < LIN; l++) for (let c = 0; c < COL; c++) {
      const ang = (c - (COL - 1) / 2) * (TW + 0.12) / RAIO;
      const m = new THREE.MeshBasicMaterial({ map: texs[(c * 3 + l * 5) % 8], transparent: true, opacity: 0, toneMapped: false });
      const o = new THREE.Mesh(gt, m);
      o.position.set(Math.sin(ang) * RAIO, (l - (LIN - 1) / 2) * (TH + 0.12) + 0.3, -Math.cos(ang) * RAIO + RAIO - 6.5);
      o.rotation.y = -ang; parede.add(o);
      telas.push({ m, x: o.position.x, f: Math.random() * 6.28, v: 0.4 + Math.random() * 1.4, base: 0.2 + Math.random() * 0.3, lar: Math.random() < 0.18, dist: Math.hypot(c - (COL - 1) / 2, (l - (LIN - 1) / 2) * 1.6) });
    }
  }
  fetch(forma).then((x) => x.json()).then((polis) => {
    if (estilo === 'vidro') {
      // três estrelas de vidro empilhadas (atrás azul, meio lilás, frente rosa) com uma borda de luz
      const cores = [0x4f8dff, 0x9b6bff, 0xff6fc4];
      cores.forEach((cor, k) => {
        const { g } = extrudaSuave(polis[0], 0.12, 0.07);
        const m = new THREE.MeshPhysicalMaterial({ color: cor, metalness: 0, roughness: 0.14, transmission: 0.3, thickness: 0.8, ior: 1.5, emissive: new THREE.Color(cor).multiplyScalar(0.3),
          clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.35, iridescenceIOR: 1.3, attenuationColor: new THREE.Color(cor), attenuationDistance: 0.9, transparent: true, opacity: 0.94, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) });
        const o = new THREE.Mesh(g, m); o.scale.setScalar(0.72); grupo.add(o);
        pecas.push({ o, k, base: new THREE.Vector3(0.04 * (2 - k), -0.16 * (2 - k), (k - 1) * 0.34) });
      });
    } else if (pv) {
      // espiral da Pavoni: uma peça só, grossa, verde da marca com verniz (como a pintura de uma máquina nova); o furo fica vazado
      const { g } = extrudaSuave(polis[0], 0.55, 0.12, polis.slice(1));
      const m = new THREE.MeshPhysicalMaterial({ color: 0x1fd000, emissive: 0x2fb800, emissiveIntensity: 0.55, metalness: 0.1, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 });
      const o = new THREE.Mesh(g, m); o.scale.setScalar(0.62); grupo.add(o);
      pecas.push({ o, k: 0, base: new THREE.Vector3() });
      // letras com a mesma pintura e o mesmo bisel macio, na posição do logo original (etapa7/pavoni_logo.py → palavra.json)
      if (pal3d) fetch(pal3d).then((x) => x.json()).then((letras) => letras.forEach((L) => {
        const { g: gl, c } = extrudaSuave(L.o, 0.45, 0.04, L.h);
        const ol = new THREE.Mesh(gl, m); ol.scale.setScalar(0.62); grupo.add(ol);
        pecas.push({ o: ol, k: 1, base: new THREE.Vector3(c.x * 0.62, c.y * 0.62, 0) });
      }));
    } else {
      // símbolo da Media Portal: dois arcos + núcleo, brancos acetinados
      polis.forEach((pts, k) => {
        const { g, c } = extrudaSuave(pts, k === 2 ? 0.34 : 0.26, 0.07);
        const m = new THREE.MeshPhysicalMaterial({ emissive: k === 2 ? 0x6ba4ec : 0x0e1e3a, emissiveIntensity: k === 2 ? 0.55 : 0.35, color: 0xffffff, metalness: 0, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x9fc4f5) });
        const o = new THREE.Mesh(g, m); grupo.add(o);
        pecas.push({ o, k, base: c.clone().setZ(0) });
      });
      // ondas de sinal: anéis finos que saem do núcleo e somem
      const nuc = pecas.find((p) => p.k === 2);
      for (let i = 0; i < 3; i++) {
        const an = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 96), new THREE.MeshBasicMaterial({ color: i === 1 ? 0xff7a30 : 0x9fc4f5, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
        an.position.copy(nuc.base); an.position.z = -0.2; grupo.add(an); ondas.push({ an, f: i / 3 });
      }
    }
  });

  // tamanho, mouse, rolagem
  let W = 0, H = 0, t0 = performance.now(), rel = 0, ent = 0, vis = true;
  const mx = { x: 0, y: 0, sx: 0, sy: 0 };
  const CELM = document.documentElement.classList.contains('rs-cel') || innerWidth < 760;
  const mede = () => { const w = caixa.clientWidth, h = caixa.clientHeight; if (!w || !h) return; if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } };
  new ResizeObserver(mede).observe(caixa); mede();
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(caixa);
  addEventListener('pointermove', (e) => { mx.x = e.clientX / innerWidth - 0.5; mx.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mola = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -8 * t) * Math.cos(t * 8.5));

  function quadro(now) {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; if (!vis) return;
    rel += dt; ent = calmo ? 1 : Math.min(1, ent + dt / 1.6);
    // (17/12 d) celular: o giroscópio inclina a logo (limitado, sem dar a volta; o centro volta sozinho em ~3 s)
    { const G = window.RS_GIRO; if (CELM && G && G.ativo) { mx.x = clamp(G.x, -1, 1) * 0.5; mx.y = clamp(G.y, -1, 1) * 0.5; } }
    mx.sx += (mx.x - mx.sx) * (1 - Math.exp(-3 * dt)); mx.sy += (mx.y - mx.sy) * (1 - Math.exp(-3 * dt));
    const rol = clamp(scrollY / (innerHeight * 0.8));   // rolando, as camadas se abrem
    for (const P of pecas) {
      const a = mola(clamp(ent * 1.4 - P.k * 0.15));
      if (estilo === 'vidro') {
        const abre = 1 + rol * 2.2 + Math.sin(rel * 1.1 + P.k) * 0.08;
        P.o.position.set(P.base.x, P.base.y + (1 - a) * (P.k - 1) * 1.2, P.base.z * abre + (1 - a) * (P.k - 1) * 1.5);
        P.o.rotation.z = (1 - a) * (P.k - 1) * 0.9 + Math.sin(rel * 0.6 + P.k * 0.7) * 0.03;
        P.o.material.opacity = 0.94 * a;
      } else if (pv) {
        // entra girando como a própria espiral (rodando no plano) e vem de trás
        if (P.k === 1) {   // letras chegam logo depois, vindo de trás
          const b = mola(clamp(ent * 1.4 - 0.35));
          P.o.scale.setScalar(0.62 * Math.max(0.001, b)); P.o.rotation.set((1 - b) * -0.9, 0, 0);
          P.o.position.set(P.base.x + desloc, P.base.y, (1 - b) * -2.5);
        } else {
          P.o.scale.setScalar(0.62 * Math.max(0.001, 0.3 + 0.7 * a));
          P.o.rotation.set((1 - a) * -0.8, (1 - a) * 1.6, (1 - a) * 2.6);
          P.o.position.set(desloc, 0, (1 - a) * -3);
        }
      } else {
        const nuc = pecas.find((q) => q.k === 2), de = nuc ? nuc.base : P.base;
        P.o.position.set(de.x + (P.base.x - de.x) * a, de.y + (P.base.y - de.y) * a, 0);   // (08/12) no topo não abre; abre só no bloco do projeto
        P.o.scale.setScalar(Math.max(0.001, P.k === 2 ? mola(clamp(ent * 2)) : 0.2 + 0.8 * a));
        P.o.rotation.set((1 - a) * -1.2, 0, (1 - a) * (P.k === 0 ? 2.4 : -2));
      }
    }
    for (const O of ondas) {
      const f = ((rel * 0.33 + O.f) % 1);
      O.an.scale.setScalar(0.25 + f * 1.8); O.an.material.opacity = ent >= 1 ? (1 - f) ** 2 * 0.45 : 0;
    }
    if (telas.length) {
      const desk = W > 900, cx = desk ? 2.3 : 0;
      grupo.position.x = cx; grupo.scale.setScalar(W < 760 ? 1.6 : 0.86); parede.position.x = cx * 0.6;   // (17/12) celular: anéis do tamanho dos logos das outras marcas
      for (const T of telas) {
        const lig = clamp(ent * 6 - T.dist * 0.55), lado = desk ? clamp((T.x + cx * 0.6 + 4.5) / 8, 0.08, 1) : 0.7;
        const pis = T.base + 0.12 * Math.sin(rel * T.v + T.f) + (Math.sin(rel * 7 + T.f * 3) > 0.985 ? 0.25 : 0);
        T.m.opacity = lig * 0.75 * lado * (1 - rol * 0.5);
        const k = pis * 1.05;
        T.m.color.setRGB(T.lar ? k * 1.0 : k * 0.42, T.lar ? k * 0.42 : k * 0.66, T.lar ? k * 0.16 : k * 1.25);
      }
    }
    // (08/12) Media Portal: o mouse só inclina de leve (sem abrir/girar de lado); ORAYON segue como estava
    const mf = CELM ? 1.3 : estilo === 'vidro' ? 1 : pv ? 0.7 : 0.25, rf = estilo === 'vidro' ? 1 : pv ? 0.5 : 0;
    grupo.rotation.set(mx.sy * 0.25 * mf + Math.sin(rel * 0.5) * 0.04 + (estilo === 'vidro' ? 0.12 : 0), mx.sx * 0.5 * mf + Math.sin(rel * 0.35) * (telas.length || pal3d ? 0.06 : 0.22) + rol * 0.6 * rf + (estilo === 'vidro' ? -0.35 : pv ? (pal3d ? -0.16 : -0.42) : telas.length ? -0.12 : 0), 0);
    grupo.position.y = Math.sin(rel * 0.9) * 0.06;
    // (08/12) ORAYON em tela cheia: estrela menor e à direita, texto à esquerda
    const palcoV = (estilo === 'vidro' || pv) && !pal3d && W > H * 1.4;
    if (palcoV) { grupo.position.x = W > 900 ? 3.5 : 0; grupo.position.y += 0.75; cam.position.set(mx.sx * 0.3, 0.1 - mx.sy * 0.2, 19); cam.lookAt(0, 0, 0); }
    else if (telas.length) { cam.position.set(mx.sx * 0.4, 0.35 - mx.sy * 0.3, 14); cam.lookAt(0, 0, 0); }
    else { cam.position.set(0, 0.1, estilo === 'vidro' ? 7.4 : pal3d ? 15.5 : 8.6); cam.lookAt(0, 0, 0); }
    r.render(scene, cam);
  }
  requestAnimationFrame(quadro);
}

if (caixa) iniciar();
