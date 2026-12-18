/* Recorte em camadas 2D guiado pela rolagem (v2, 04/12/2026), John Deere 100.
   Mesmo mecanismo do kit 3D: o bloco fica preso na tela enquanto a rolagem anda.
   As cinco cenas do vídeo, tiradas do projeto do After (render + alfa): cada uma separada em cenário animado,
   tipografia, recorte da apresentadora e (na notícia) fogo 2D. A rolagem abre as camadas em profundidade e passa
   de cena em cena com o glitch do vídeo; um painel de camadas no estilo do After mostra o que está em cena.
   Os recortes são vídeos com cor em cima e alfa embaixo (o shader junta as duas metades). */
import * as THREE from 'three';

const bloco = document.getElementById('jd2d');


// cena → camadas (z = profundidade relativa: -1 fundo, 0 recorte, +1 frente); ini = segundo da cena no vídeo
const CENAS = [
  { k: 'A', nome: 'Notícia quente', ini: 0.5, cor: '#e0443a', camadas: [
    ['fundo', 'Plantão vermelho', -1, 'HDG · Splash 10'], ['grafico', 'NOTÍCIA !!!', -0.5, 'HDG · Warning 30'],
    ['recorte', 'Recorte da apresentadora', 0, 'VID · Alpha-Deere-100'], ['fogo', 'Fogo 2D pixelado', 1, 'FIRE · FOGUEIRA'] ] },
  { k: 'B', nome: '+100 pontos', ini: 5.45, cor: '#4cd964', camadas: [
    ['fundo', 'Estúdio de peças', -1, 'IMG · Produtos'], ['recorte', 'Recorte da apresentadora', 0, 'VID · Alpha-Deere-100'],
    ['grafico', '+100 PONTOS', 0.7, 'Texto · +100 PONTOS'] ] },
  { k: 'C', nome: 'Solução completa', ini: 7.85, cor: '#9be15d', camadas: [
    ['fundo', 'Máquina em silhueta', -1, 'IMG · Escavadeira'], ['grafico', 'SOLUÇÃO COMPLETA', -0.5, 'HDG · HUD 23'],
    ['recorte', 'Recorte da apresentadora', 0, 'VID · Alpha-Deere-100'] ] },
  { k: 'D', nome: 'B-roll', ini: 11.15, cor: '#f5c518', camadas: [
    ['fundo', 'B-roll da escavadeira', -1, 'IMG · Volvo EC230'], ['recorte', 'Recorte da apresentadora', 0, 'VID · Alpha-Deere-100'] ] },
  { k: 'E', nome: 'Assinatura', ini: 18.5, cor: '#7cff3b', camadas: [
    ['fundo', 'Estúdio verde', -1, 'HDG · Elements 2'], ['recorte', 'Recorte da apresentadora', 0, 'VID · Alpha-Deere-100'],
    ['grafico', 'Logo Pavoni', 0.7, 'logo · Pavoni Tratorpeças'] ] },
];
const ARQ = { fundo: (c) => `${c}-fundo.mp4`, grafico: (c) => `${c}-grafico.mp4`, recorte: (c) => `${c}-recorte.mp4`, fogo: (c) => `${c}-fogo.mp4` };
const PILHA = { fundo: false, grafico: true, recorte: true, fogo: true };

function iniciar() {
  const palco = bloco.querySelector('.k3-palco'), cv = palco.querySelector('canvas');
  const passos = [...palco.querySelectorAll('.k3-passo')], barra = palco.querySelector('.k3-barra i'), caixaRot = palco.querySelector('.k3-rots');
  let base = bloco.dataset.base; const desk = matchMedia('(min-width: 1000px)');
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // (18/12) no celular o palco fica preso pelo CSS (sticky), sem transform por quadro, que tremia na rolagem do Android
  const CELK = document.documentElement.classList.contains('rs-cel');
  if (CELK) bloco.classList.add('k3-cola');
  // (18/12) no celular as camadas vêm de cel/ (2/3 da resolução, ~2,4 MB no total em vez de 12 MB)
  const fotoBase = base; if (CELK) base += 'cel/';

  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // ---------- materiais: vídeo (opaco ou cor+alfa) com contorno e glitch em blocos + separação RGB
  const mat = (map, pilha) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { map: { value: map }, op: { value: 0 }, borda: { value: 0 }, gl: { value: 0 }, t: { value: 0 }, cor: { value: new THREE.Color('#7cff3b') } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float op,borda,gl,t;uniform vec3 cor;varying vec2 v;
      float h(float n){return fract(sin(n)*43758.5453);}
      vec4 pega(vec2 u){
        u=clamp(u,0.,1.);
        ${pilha ? 'return vec4(texture2D(map,vec2(u.x,.5+u.y*.5)).rgb,texture2D(map,vec2(u.x,u.y*.5)).r);' : 'return vec4(texture2D(map,u).rgb,1.);'}
      }
      void main(){
        vec2 u=v;
        // glitch: faixas horizontais deslocadas e blocos, como a transição do vídeo
        float q=floor(t*18.);
        float fx=floor(v.y*26.)+q*13.;
        if(h(fx)<gl*.75) u.x+=(h(fx+3.1)-.5)*.32*gl;
        vec2 bl=floor(v*vec2(7.,12.))+q;
        if(h(bl.x*7.+bl.y*31.)<gl*.35) u=floor(u*vec2(24.,42.))/vec2(24.,42.);
        float sh=.018*gl;
        vec4 c=pega(u);
        c.r=pega(u+vec2(sh,0.)).r; c.b=pega(u-vec2(sh,0.)).b;
        float a=c.a;
        if(gl>.02){a=max(a,pega(u+vec2(sh,0.)).a*.6);c.rgb=mix(c.rgb,cor,step(.93,h(fx*1.7+q))*gl*.6);}
        // contorno fino do plano, só com as camadas abertas
        vec2 d=min(v,1.-v);float e=1.-smoothstep(0.,.004,min(d.x,d.y*.5625));
        vec3 col=mix(c.rgb,vec3(1.),e*borda*.55);float al=max(a,e*borda*.4)*op;
        gl_FragColor=vec4(col,al);
        // cor do vídeo passa direto (sem conversão sRGB↔linear, que lavava as cores)
      }`,
  });
  const PH = 4.2, PW = PH * 9 / 16, geo = new THREE.PlaneGeometry(PW, PH);
  const grupo = new THREE.Group(); scene.add(grupo);

  const vids = [];   // {v, cena}
  const video = (nome, ci) => {
    // (16/12) nada baixa antes da hora: as camadas entram numa fila (depois do vídeo principal), uma cena por vez
    const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', crossOrigin: 'anonymous' });
    v.dataset.src = base + nome; v.setAttribute('muted', ''); vids.push({ v, ci });
    const t = new THREE.VideoTexture(v); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; return { t, v };
  };
  // malhas de todas as cenas; ordem de desenho pela profundidade
  const M = CENAS.map((c, ci) => c.camadas.map(([tipo, rot, z, ae], li) => {
    const { t, v } = video(ARQ[tipo](c.k), ci);
    const m = mat(t, PILHA[tipo]); m.uniforms.cor.value.set(c.cor);
    const o = new THREE.Mesh(geo, m); o.renderOrder = Math.round((z + 1) * 10) + ci; grupo.add(o);
    return { o, m, z, v, tipo, rot, ae, li };
  }));
  // ---------- (18/12) foto de cada cena (X-final.jpg, ~80 KB) aparece na hora, enquanto as camadas da cena baixam
  const FOTO = CENAS.map((c, ci) => { const m = mat(null, false); const o = new THREE.Mesh(geo, m); o.renderOrder = 5 + ci; o.visible = false; grupo.add(o); return { o, m }; });
  let fotosPedidas = false;
  const carregaFotos = () => { if (fotosPedidas) return; fotosPedidas = true; const ld = new THREE.TextureLoader();
    CENAS.forEach((c, ci) => ld.load(fotoBase + c.k + '-final.jpg', (t) => { t.colorSpace = THREE.NoColorSpace; FOTO[ci].m.uniforms.map.value = t; FOTO[ci].ok = true; })); };
  // ---------- (16/12) carga em fila: cena por cena; uma cena só toca quando TODAS as camadas dela já têm dados para tocar sem parar
  const pronta = CENAS.map(() => false), pedida = CENAS.map(() => false);
  // no celular basta poder começar a tocar (canplay): o Android quase nunca dispara canplaythrough sem tocar
  const EV = CELK ? 'canplay' : 'canplaythrough', RS = CELK ? 3 : 4;
  const espera = (v) => new Promise((ok) => { if (v.readyState >= RS) return ok();
    const f = () => { v.removeEventListener(EV, f); clearTimeout(t); ok(); }; const t = setTimeout(f, 12000); v.addEventListener(EV, f); });
  const comecou = CENAS.map(() => null);
  const baixa = (ci) => { if (comecou[ci]) return comecou[ci]; const vs = M[ci].map((L) => L.v);
    vs.forEach((v) => { v.preload = 'auto'; v.src = v.dataset.src; v.load(); });
    return (comecou[ci] = Promise.all(vs.map(espera)).then(() => { pronta[ci] = true; })); };
  const carregaCena = (ci, ja) => {
    if (ja) { baixa(ci); return filaCarga; }   // a cena que está na tela fura a fila (mesmo já estando na fila)
    if (pedida[ci]) return filaCarga; pedida[ci] = true;
    return (filaCarga = filaCarga.then(() => baixa(ci))); };
  let filaCarga = Promise.resolve(), cargaIniciada = false;
  const iniciaCarga = () => { if (cargaIniciada) return; cargaIniciada = true; for (let i = 0; i < CENAS.length; i++) carregaCena(i); };
  // espera o vídeo principal da página carregar antes (ou 6 s, ou o bloco chegar perto)
  { const vp = document.querySelector('.disp-cel video, .disp-tab video');
    if (vp && !vp.dataset.baixado) { vp.addEventListener('rs-baixado', iniciaCarga, { once: true }); setTimeout(iniciaCarga, 30000); } else iniciaCarga();
    new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (CELK) carregaFotos(); iniciaCarga(); } }, { rootMargin: CELK ? '150% 0px 150% 0px' : '0px 60% 0px 60%' }).observe(bloco); }
  window.RS_JD = { estado: () => M.map((c, ci) => ({ pronta: pronta[ci], tocando: c.filter((L) => !L.v.paused).length, rs: c.map((L) => L.v.readyState).join(''), t: c.map((L) => L.v.currentTime.toFixed(2)).join('/') })) };
  // sombra suave embaixo
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;uniform float op;uniform vec3 c;void main(){float d=length((v-.5)*vec2(1.,2.2));gl_FragColor=vec4(c*.25,smoothstep(.5,0.,d)*.6*op);}',
    uniforms: { op: { value: 1 }, c: { value: new THREE.Color(0, 0, 0) } } }));
  sombra.rotation.x = -Math.PI / 2; scene.add(sombra);

  // ---------- rótulos (um por camada de cada cena) e painel de camadas no estilo do After
  caixaRot.innerHTML = '';
  CENAS.forEach((c, ci) => M[ci].forEach((L) => {
    const el = document.createElement('span'); el.className = 'k3-rot'; el.innerHTML = `<i></i>${L.rot}`; caixaRot.appendChild(el); L.el = el;
  }));
  const ae = document.createElement('div'); ae.className = 'jd-ae'; ae.setAttribute('aria-hidden', 'true');
  ae.innerHTML = `<div class="jd-ae-top"><b>ANI-PAVONI-JOHN-DEERE-100</b><span class="jd-tc">0:00:00:00</span></div><div class="jd-ae-cena"></div><ol></ol>`;
  palco.appendChild(ae);
  const aeTc = ae.querySelector('.jd-tc'), aeLista = ae.querySelector('ol'), aeCena = ae.querySelector('.jd-ae-cena');
  let aeAt = -1;
  const montaAe = (ci) => {
    const c = CENAS[ci];
    aeCena.innerHTML = `<i style="background:${c.cor}"></i>Cena ${ci + 1}/5 · ${c.nome}`;
    aeLista.innerHTML = [...M[ci]].sort((a, b) => b.z - a.z).map((L, n) => `<li style="--d:${n * 70}ms"><span class="olho"></span><span class="n">${n + 1}</span><span class="ch" style="background:${['#c9a2ff', '#7fd4ff', '#ffd36b', '#ff8f7a'][L.li % 4]}"></span><span class="nm">${L.ae}</span></li>`).join('');
  };

  // ---------- rolagem → progresso
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
  let W = 0, H = 0, vis = false, ent = 0, prog = 0, pSuave = 0, t0 = performance.now(), passoAt = -1;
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
  const mede = () => { const w = palco.clientWidth, h = palco.clientHeight; if (!w || !h) return; if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); cam.aspect = w / h; if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); } };
  new ResizeObserver(mede).observe(palco); mede();
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (!vis) vids.forEach(({ v }) => v.pause()); }, { rootMargin: '0px 30% 0px 30%' }).observe(bloco);

  const tmp = new THREE.Vector3(), alvo = new THREE.Vector3(), N = CENAS.length;
  let relogio = 0;
  function quadro(now) {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; relogio += dt;
    if (desk.matches) { if (!trilhoOk) prende(null, 0); }
    else {
      const VH = CELK && H ? H : innerHeight;
      const b = bloco.getBoundingClientRect(), off = clamp(-b.top, 0, Math.max(0, b.height - VH));
      if (!CELK) palco.style.transform = `translate3d(0,${off}px,0)`;
      prog = b.height > VH ? off / (b.height - VH) : 0; ent = clamp((VH - b.top) / (VH * 0.85));
    }
    if (!vis) return;
    pSuave += (prog - pSuave) * (1 - Math.exp(-7 * dt));
    const p = reduz ? prog : pSuave, e = ease(ent);
    if (barra) barra.style.transform = `scaleX(${p.toFixed(4)})`;
    mx.sx += (mx.x - mx.sx) * (1 - Math.exp(-4 * dt)); mx.sy += (mx.y - mx.sy) * (1 - Math.exp(-4 * dt));

    // abre as camadas no começo, fecha no fim; no meio a rolagem passa pelas 5 cenas
    const abre = seg(p, 0.05, 0.17) - seg(p, 0.9, 0.985);
    const s = clamp((p - 0.17) / (0.86 - 0.17)) * (N - 1);   // 0..4
    const pesos = CENAS.map((_, i) => clamp(1 - Math.abs(s - i) / 1) ** 1);
    // troca rápida perto da metade entre duas cenas, com glitch
    const fr = s - Math.floor(s), ci0 = Math.min(N - 1, Math.floor(s)), ci1 = Math.min(N - 1, ci0 + 1);
    const mixT = clamp((fr - 0.42) / 0.16), gl = reduz ? 0 : clamp(1 - Math.abs(fr - 0.5) / 0.14) * (ci0 !== ci1 ? 1 : 0);
    const cur = mixT > 0.5 ? ci1 : ci0;
    for (let i = 0; i < N; i++) pesos[i] = i === ci0 ? 1 - mixT : i === ci1 ? mixT : 0;
    if (ci0 === ci1) pesos[ci0] = 1;

    const passo = p < 0.1 ? 0 : 1 + cur;
    if (passo !== passoAt) { passoAt = passo; passos.forEach((el, i) => el.classList.toggle('on', i === passo)); }
    if (cur !== aeAt) { aeAt = cur; montaAe(cur); ae.classList.remove('troca'); void ae.offsetWidth; ae.classList.add('troca'); }
    ae.style.opacity = clamp(abre * 1.5 - 0.2).toFixed(3);

    // vídeos: só a cena atual e a vizinha tocam
    // (16/12) só toca a cena que está na tela (e a vizinha durante a troca), e só quando já carregou; as camadas começam juntas
    for (let ci = 0; ci < N; ci++) {
      const quer = pesos[ci] > 0.001 && pronta[ci], vs = M[ci];
      if (pesos[ci] > 0.001 && !pronta[ci]) { if (CELK) { if (!cargaIniciada) iniciaCarga(); carregaCena(ci, true); } else if (cargaIniciada) carregaCena(ci); }
      if (quer && vs[0].v.paused) { vs.forEach((L) => { L.v.currentTime = 0; }); vs.forEach((L) => L.v.play().catch(() => {})); }
      else if (!quer && !vs[0].v.paused) vs.forEach((L) => L.v.pause());
      if (quer) {   // mantém as camadas no mesmo quadro do recorte: ajuste fino na velocidade, salto só se escorregar muito
        const mestre = (vs.find((L) => L.tipo === 'recorte') || vs[0]).v, dur = mestre.duration || 0;
        for (const L of vs) { if (L.v === mestre) continue; let d = L.v.currentTime - mestre.currentTime; if (dur && Math.abs(d) > dur / 2) d -= Math.sign(d) * dur;
          if (Math.abs(d) > 0.25) { L.v.currentTime = mestre.currentTime; L.v.playbackRate = 1; }
          else { const pr = Math.abs(d) > 0.03 ? Math.max(0.9, Math.min(1.1, 1 - d * 2)) : 1; if (L.v.playbackRate !== pr) L.v.playbackRate = pr; } }
      }
    }
    const vc = M[cur].find((L) => L.tipo === 'recorte').v;
    const seg_ = CENAS[cur].ini + (vc.currentTime || 0), fq = Math.floor(seg_ * 30);
    aeTc.textContent = `0:00:${String(Math.floor(fq / 30)).padStart(2, '0')}:${String(fq % 30).padStart(2, '0')}`;

    const gap = 1.5 * abre;
    for (let ci = 0; ci < N; ci++) for (const L of M[ci]) {
      const resp = Math.sin(relogio * 1.3 + L.li * 1.7 + ci) * 0.07 * abre;   // as camadas respiram
      L.o.position.set(0, resp * 0.6, L.z * gap + resp);
      const u = L.m.uniforms; u.op.value = pesos[ci]; u.borda.value = abre; u.t.value = relogio; u.gl.value = pesos[ci] > 0.001 ? gl : 0;
      L.o.visible = pesos[ci] > 0.001 && pronta[ci];
    }
    for (let ci = 0; ci < N; ci++) { const F = FOTO[ci], vf = pesos[ci] > 0.001 && !pronta[ci] && F.ok;
      F.o.visible = vf; if (vf) { const u = F.m.uniforms; u.op.value = pesos[ci]; u.borda.value = abre; u.t.value = relogio; u.gl.value = gl; F.o.position.set(0, 0, 0); } }

    grupo.rotation.set(0.1 * abre + mx.sy * 0.12, -0.72 * abre - (1 - e) * 0.9 + Math.sin(relogio * 0.45) * 0.05 * abre + mx.sx * 0.25, 0);
    grupo.scale.setScalar(0.6 + 0.4 * e);
    grupo.position.set(desk.matches ? 1.25 : CELK ? -0.3 * abre : 0, -(1 - e) * 1.2, 0);
    sombra.position.set(grupo.position.x, grupo.position.y - PH / 2 * grupo.scale.x - 0.05, 0);
    sombra.scale.set(PW * 1.7 * grupo.scale.x, (0.8 + 2.6 * abre) * grupo.scale.x, 1);
    sombra.material.uniforms.op.value = 0.6 + 0.4 * abre;
    sombra.material.uniforms.c.value.set(CENAS[cur].cor);

    const dist = ((desk.matches ? 11 : 12.5) + 1.3 * abre) * (CELK ? 1.2 : 1);
    alvo.set(grupo.position.x - (desk.matches ? 0.2 : 0), grupo.position.y, 0);
    cam.position.set(alvo.x, alvo.y + 0.25, dist); cam.lookAt(alvo);
    if (CELK && W && !cam.view) { cam.setViewOffset(W, H, 0, -H * 0.1, W, H); cam.updateProjectionMatrix(); }

    // rótulos: canto direito de cada camada, alturas escalonadas
    grupo.updateMatrixWorld();
    for (let ci = 0; ci < N; ci++) {
      const n = M[ci].length;
      for (const L of M[ci]) {
        const ordem = [...M[ci]].sort((a, b) => a.z - b.z).indexOf(L);
        const ay = PH / 2 - 0.35 - ordem * (PH - 0.9) / Math.max(1, n - 1);
        tmp.set(PW / 2, ay, 0).applyMatrix4(L.o.matrixWorld).project(cam);
        let lx = (tmp.x + 1) / 2 * W; if (CELK) { if (!L.el._w) L.el._w = L.el.offsetWidth; if (L.el._w) lx = Math.max(10, Math.min(lx, W - 10 - L.el._w)); }
        L.el.style.transform = `translate(${lx.toFixed(1)}px,${((1 - tmp.y) / 2 * H).toFixed(1)}px)`;
        L.el.style.opacity = (clamp(abre * 1.6 - 0.5) * clamp(pesos[ci] * 2 - 1)).toFixed(3);
      }
    }
    r.render(scene, cam);
  }
  requestAnimationFrame(quadro);
}
if (bloco) iniciar();
