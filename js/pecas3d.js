/* Pavoni · peças em 3D dentro da página: fundo verde vivo (fumaça, partículas, grade) e peças que entram, flutuam e saem */
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from '../vendor/three/addons/environments/RoomEnvironment.js';

const box = document.getElementById('pecas3d');
if (box) iniciar();

function iniciar() {
  const base = '../vitrine/3d/';
  const PECAS = [
    ['Diferencial John Deere', 'diferencial-roda-traseira-john-deere.glb', 1], ['Motor diesel FTP', 'motor-diesel-ftp.glb', 1], ['Bico injetor', 'bico-injetor.glb', 0.75],
    ['Bomba injetora Case', 'bomba-injetora-case.glb', 0.9], ['Bomba hidráulica', 'bomba-hidraulica.glb', 0.85], ['Comando hidráulico', 'comando-hidraulico.glb', 0.9],
    ['Transmissão de eixo', 'transmissao-de-eixo.glb', 1], ['Radiador', 'radiador.glb', 0.95],
  ];
  const VERDE = new THREE.Color('#48ff00');
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = new THREE.WebGLRenderer({ antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio, (innerWidth < 760 || matchMedia('(pointer: coarse)').matches) ? 1.25 : 2)); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.25; r.outputColorSpace = THREE.SRGBColorSpace;
  box.prepend(r.domElement);
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x020602, 0.085);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.05, 60); cam.position.set(0, 0.15, 5);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.06).texture; scene.environmentIntensity = 0.7;

  // ---------- fundo: fumaça verde (plano de tela)
  const fum = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false, uniforms: { t: { value: 0 }, asp: { value: 1 }, ac: { value: VERDE } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;uniform float t,asp;uniform vec3 ac;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
      void main(){vec2 p=(v-.5)*vec2(asp,1.)*2.4;vec2 q=vec2(fbm(p+vec2(0.,t*.05)),fbm(p+vec2(5.2,-t*.04)));
        float f=fbm(p+2.4*q+vec2(t*.03,-t*.06));float d=smoothstep(.32,.92,f);
        vec3 c=ac*(.12*d+.38*pow(d,2.8));c*=smoothstep(1.3,.2,length(v-vec2(.5,.45)));gl_FragColor=vec4(c,1.);}`,
  }));
  fum.frustumCulled = false; fum.renderOrder = -2;
  const bg = new THREE.Scene(), bgCam = new THREE.Camera(); bg.add(fum);

  // ---------- partículas verdes atravessando a cena
  const NP = innerWidth < 760 ? 500 : 1400, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) { pp[i * 3] = (Math.random() - 0.5) * 16; pp[i * 3 + 1] = (Math.random() - 0.5) * 9; pp[i * 3 + 2] = -Math.random() * 30 + 4; }
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pontos = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x7dff4a, size: 0.035, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(pontos);
  // ---------- piso de grade correndo em direção à câmera
  const grade = new THREE.GridHelper(40, 60, 0x2f9c10, 0x1a5a08); grade.position.y = -1.25; grade.material.transparent = true; grade.material.opacity = 0.5; scene.add(grade);

  // ---------- luz de estúdio: chave branca, preenchimento, dois recortes verdes por trás e um de cima
  const chave = new THREE.DirectionalLight(0xffffff, 3.2); chave.position.set(2.5, 3, 4); scene.add(chave);
  const preenche = new THREE.DirectionalLight(0xdfe8ff, 0.9); preenche.position.set(-3, 0.5, 3); scene.add(preenche);
  const rimE = new THREE.SpotLight(VERDE, 90, 0, 0.7, 0.6); rimE.position.set(-3.5, 1.5, -3); scene.add(rimE, rimE.target);
  const rimD = new THREE.SpotLight(VERDE, 70, 0, 0.7, 0.6); rimD.position.set(3.5, -0.5, -3); scene.add(rimD, rimD.target);
  const topo = new THREE.PointLight(0xffffff, 12, 0, 2); topo.position.set(0, 3.2, 0.5); scene.add(topo);
  scene.add(new THREE.HemisphereLight(0xcfe0d0, 0x061204, 0.55));
  // halo verde no chão, embaixo da peça
  const halo = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), new THREE.MeshBasicMaterial({ color: VERDE, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = -1.24; scene.add(halo);

  // ---------- peças
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const cache = {};
  const carregar = (i) => cache[i] || (cache[i] = new Promise((ok) => loader.load(base + PECAS[i][1], (g) => {
    const o = g.scene;
    o.traverse((m) => { if (!m.isMesh) return; for (const mt of [].concat(m.material)) { if (!mt) continue; if ('metalness' in mt) mt.metalness = Math.min(mt.metalness ?? 0, 0.5); if ('roughness' in mt) mt.roughness = Math.max(mt.roughness ?? 1, 0.42); mt.envMapIntensity = 1; if (mt.color && !mt.map) { const l = mt.color.getHSL({}).l; if (l < 0.14) mt.color.offsetHSL(0, 0, 0.14 - l); } } });
    const esf = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere()); o.position.sub(esf.center);
    const w = new THREE.Group(); w.add(o); w.scale.setScalar((0.62 * PECAS[i][2]) / esf.radius); ok(w);
  }, undefined, () => ok(null))));
  const nome = document.getElementById('pecaNome');
  let atual = null, saindo = null, idx = 0, tEntrou = 0, dragX = 0, dragV = 0;
  const DUR = 5.5; // segundos por peça
  async function trocar() {
    const i = idx % PECAS.length; const o = await carregar(i); carregar((i + 1) % PECAS.length);
    if (!o) { idx++; return trocar(); }
    if (atual) { saindo = { o: atual, t: clock.elapsedTime }; }
    atual = o.clone(); atual.position.set(4.2, 0.4, -1.5); scene.add(atual); tEntrou = clock.elapsedTime;
    if (nome) nome.textContent = PECAS[i][0];
  }

  // ---------- tamanho, mouse, visibilidade
  const medir = () => { const w = box.clientWidth, h = box.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fum.material.uniforms.asp.value = w / h; };
  medir(); new ResizeObserver(medir).observe(box);
  const mouse = new THREE.Vector2();
  box.addEventListener('pointermove', (e) => { const b = box.getBoundingClientRect(); mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1); if (e.buttons) { dragV += e.movementX * 0.012; } });
  box.addEventListener('pointerleave', () => mouse.set(0, 0));
  let visivel = false; new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }, { threshold: 0.05 }).observe(box);

  const clock = new THREE.Clock(); let ultimaTroca = -99;
  const back = (x) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
  const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  r.autoClear = false;
  r.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 1 / 30), t = clock.elapsedTime;
    if (!visivel) return;
    if (t - ultimaTroca > DUR) { ultimaTroca = t; idx++; trocar(); }
    fum.material.uniforms.t.value = t;
    const pa = pg.attributes.position.array, vel = reduz ? 0 : 1.6;
    for (let i = 0; i < NP; i++) { pa[i * 3 + 2] += vel * dt; if (pa[i * 3 + 2] > 5) pa[i * 3 + 2] -= 34; }
    pg.attributes.position.needsUpdate = true;
    grade.position.z = (t * 0.9) % (40 / 60);
    // peça atual: entra pela direita com mola, flutua e gira no centro
    if (atual) {
      const k = Math.min(1, (t - tEntrou) / 1.4), e = back(k);
      dragX += dragV; dragV *= 0.92;
      atual.position.x = 4.2 * (1 - e); atual.position.z = -1.5 * (1 - e);
      atual.position.y = 0.4 * (1 - e) + Math.sin(t * 1.1) * 0.06;
      atual.rotation.y = t * 0.45 + dragX; atual.rotation.x = Math.sin(t * 0.6) * 0.12;
    }
    if (saindo) {
      const k = Math.min(1, (t - saindo.t) / 1.1), e = inOut(k);
      saindo.o.position.x = -4.6 * e; saindo.o.position.z = -1.8 * e; saindo.o.rotation.y += dt * (1 + 4 * e);
      if (k >= 1) { scene.remove(saindo.o); saindo = null; }
    }
    // câmera acompanha o mouse; recortes giram devagar
    cam.position.x += (mouse.x * 0.5 - cam.position.x) * 0.05; cam.position.y += (0.15 - mouse.y * 0.3 - cam.position.y) * 0.05; cam.lookAt(0, 0, 0);
    rimE.position.x = -3.5 + Math.sin(t * 0.4) * 1.2; rimD.intensity = 60 + Math.sin(t * 1.3) * 15;
    halo.material.opacity = 0.12 + Math.sin(t * 2) * 0.04;
    r.clear(); r.render(bg, bgCam); r.render(scene, cam);
  });
  window.RS_PECAS = { estado: () => ({ visivel, peca: nome && nome.textContent, carregadas: Object.keys(cache).length }) };
}
