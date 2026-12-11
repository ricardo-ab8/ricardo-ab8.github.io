/* Rastro do mouse "óleo na água" (03/12), no site inteiro: um fluido leve que o mouse arrasta, desenhado com
   cores de película fina (âmbar, magenta, azul). Fica por cima de tudo, discreto, sem bloquear cliques.
   Módulo independente: carrega o three pelo caminho relativo a este arquivo, então funciona em qualquer página. */
import * as THREE from '../vendor/three/three.module.min.js';

if (!window.RS_OLEO && !matchMedia('(prefers-reduced-motion: reduce)').matches) { window.RS_OLEO = true; iniciar(); }

function iniciar() {
  const leve = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
  let W = innerWidth, H = innerHeight;
  const mouse = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0 };
  const marca = (x, y) => { mouse.x = x; mouse.y = y; };
  addEventListener('pointermove', (e) => marca(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', (e) => { const p = e.touches[0]; if (p) marca(p.clientX, p.clientY); }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  let rO;
  try {
    rO = new THREE.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  } catch { return; }
  rO.setPixelRatio(1); rO.setClearColor(0x000000, 0); rO.domElement.className = 'fm-oleo'; document.body.append(rO.domElement);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ================= 2) óleo na água (frente) =================
  const RW = leve ? 96 : 192;
  const rtOpt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  let fA = new THREE.WebGLRenderTarget(RW, RW, rtOpt), fB = new THREE.WebGLRenderTarget(RW, RW, rtOpt);
  const uS = { prev: { value: null }, m: { value: new THREE.Vector2(-9, -9) }, v: { value: new THREE.Vector2() }, asp: { value: 1 }, dt: { value: 0.016 }, t: { value: 0 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const cenaQ = new THREE.Scene(); cenaQ.add(quad);
  const matSim = new THREE.ShaderMaterial({
    uniforms: uS, depthTest: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D prev;uniform vec2 m,v;uniform float asp,dt,t;
      void main(){
        vec4 c=texture2D(prev,u);
        vec2 back=u-c.xy*dt*.9;                                              // o líquido é levado pela própria velocidade
        vec4 s=texture2D(prev,back);
        vec2 nv=s.xy*.975;
        nv+=vec2(sin(u.y*9.+t*.4),cos(u.x*8.-t*.3))*.0025*s.z;              // leve ondulação onde tem óleo
        float e=s.z*.986;
        vec2 q=vec2((u.x-.5)*asp,u.y), mq=vec2((m.x-.5)*asp,m.y);
        float d2=dot(q-mq,q-mq), g=exp(-d2/.0005), anel=exp(-d2/.0025);
        nv+=v*anel*9.;
        e+=g*min(length(v)*55.,1.)*.5;
        // bordas da tela somem suave (sem corte seco)
        float bd=smoothstep(0.,.04,u.x)*smoothstep(0.,.04,1.-u.x)*smoothstep(0.,.04,u.y)*smoothstep(0.,.04,1.-u.y);
        gl_FragColor=vec4(nv*bd,min(e,3.)*bd,1.);
      }`,
  });
  const matOleo = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null } }, transparent: true, depthTest: false, premultipliedAlpha: true,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D tex;
      void main(){
        vec4 c=texture2D(tex,u);
        float e=c.z, sp=length(c.xy);
        float th=e*1.15+sp*.35;                                                // espessura da película
        vec3 film=.5+.5*cos(6.2831*(th*vec3(1.,1.12,1.27)+vec3(.62,.38,.12))); // cores de película fina (óleo): âmbar, magenta, azul, verde-água
        float borda=smoothstep(.02,.25,e)*(1.-smoothstep(1.1,2.4,e)*.6);
        vec3 col=film*borda*.34;
        gl_FragColor=vec4(col,max(col.r,max(col.g,col.b)));
      }`,
  });
  const quadO = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matOleo); quadO.frustumCulled = false;
  const cenaO = new THREE.Scene(); cenaO.add(quadO);

  const medir = () => { W = innerWidth; H = innerHeight; rO.setSize(W, H, false); uS.asp.value = W / H; };
  medir(); addEventListener('resize', medir);
  const t0 = performance.now(); let ant = t0, ultimo = 0, parado = 0;
  const laco = (agora) => {
    requestAnimationFrame(laco);
    if (document.hidden) { ant = agora; return; }
    if (leve && agora - ultimo < 32) return; ultimo = agora;
    const dt = Math.min(0.05, (agora - ant) / 1000); ant = agora;
    if (mouse.px > -9000 && mouse.x > -9000) { mouse.vx = (mouse.x - mouse.px) / Math.max(dt, 0.008); mouse.vy = (mouse.y - mouse.py) / Math.max(dt, 0.008); } else { mouse.vx = mouse.vy = 0; }
    mouse.px = mouse.x; mouse.py = mouse.y;
    // economia: depois de ~4 s sem mexer, o rastro já sumiu: para de desenhar
    parado = (mouse.vx || mouse.vy) ? 0 : parado + dt; if (parado > 4) return;
    uS.prev.value = fA.texture; uS.dt.value = dt; uS.t.value = (agora - t0) / 1000;
    uS.m.value.set(mouse.x / W, 1 - mouse.y / H); uS.v.value.set(mouse.vx / W * dt, -mouse.vy / H * dt);
    quad.material = matSim; rO.setRenderTarget(fB); rO.render(cenaQ, cam); rO.setRenderTarget(null); [fA, fB] = [fB, fA];
    matOleo.uniforms.tex.value = fA.texture; rO.render(cenaO, cam);
  };
  requestAnimationFrame(laco);
}
