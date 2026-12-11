/* Suavização do 3D extrudado (08/12/2026): contorno arredondado (Chaikin) + bisel macio + normais suaves com
   ângulo de quina (o sombreado deixa de ter facetas marcadas). Usado por mp3d.js e marca3d.js. */
import * as THREE from 'three';

// Chaikin: cada passada corta os cantos do polígono e deixa o contorno curvo
export function arredonda(pts, passadas = 2) {
  let p = pts.map(([x, y]) => [x, y]);
  for (let k = 0; k < passadas; k++) {
    const n = []; for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      n.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = n;
  }
  return p;
}

// normais médias entre faces vizinhas com menos de `ang` graus entre si (quinas vivas continuam vivas)
export function normaisSuaves(g, ang = 55) {
  g = g.index ? g.toNonIndexed() : g;
  const pos = g.attributes.position, n = pos.count, fn = new Float32Array(n * 3), lim = Math.cos(ang * Math.PI / 180);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    const f = b.sub(a).cross(c.sub(a)).normalize();
    for (let j = 0; j < 3; j++) fn.set([f.x, f.y, f.z], (i + j) * 3);
  }
  const chave = (i) => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  const grupos = new Map();
  for (let i = 0; i < n; i++) { const k = chave(i); (grupos.get(k) || grupos.set(k, []).get(k)).push(i); }
  const out = new Float32Array(n * 3);
  for (const ids of grupos.values()) for (const i of ids) {
    let x = 0, y = 0, z = 0;
    for (const j of ids) { const d = fn[i * 3] * fn[j * 3] + fn[i * 3 + 1] * fn[j * 3 + 1] + fn[i * 3 + 2] * fn[j * 3 + 2]; if (d >= lim) { x += fn[j * 3]; y += fn[j * 3 + 1]; z += fn[j * 3 + 2]; } }
    const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}

// extrusão macia pronta: polígono → geometria centrada
export function extrudaSuave(pts, prof, bisel, furos = []) {   // furos: polígonos vazados (10/12, furo do símbolo da Pavoni)
  let v = arredonda(pts).map(([x, y]) => new THREE.Vector2(x, y)); if (THREE.ShapeUtils.isClockWise(v)) v = v.reverse();
  const forma = new THREE.Shape(v);
  for (const f of furos) { let h = arredonda(f).map(([x, y]) => new THREE.Vector2(x, y)); if (!THREE.ShapeUtils.isClockWise(h)) h = h.reverse(); forma.holes.push(new THREE.Path(h)); }
  let g = new THREE.ExtrudeGeometry(forma, { depth: prof, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.9, bevelSegments: 10, curveSegments: 12 });
  g = normaisSuaves(g);
  g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); g.translate(-c.x, -c.y, -c.z);
  return { g, c };
}
