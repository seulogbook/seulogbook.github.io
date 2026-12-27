/* ====================================================================================
   colisao2: nada atravessa o corpo (versão 3d-v6)
   Medido no próprio corpo deformado, quadro a quadro, contra a forma real de cada peça.
   1. Pegada com a espessura real do aparelho: palma e dedos se ajustam a pegadores grossos (paralelas, máquinas, triângulo).
   2. Peso livre (halter, kettlebell, anilha na mão) que entraria no corpo: a mão leva o peso para fora, pelo caminho mais curto.
   3. Mão apoiada (chão, banco, estofado): fica em cima da superfície.
   4. Rolos, almofadas e apoios que entrariam no corpo: a peça é regulada uma vez para o exercício inteiro (como se regula a máquina).
   5. Corda: o batente fica abaixo da mão, e não dentro dela.
   ?col=0 desliga tudo (para comparar).
   ==================================================================================== */
const C2on = V2.on && (typeof location > 'u' || new URLSearchParams(location.search).get('col') !== '0');
const C2L = ['Left', 'Right'];
const c2reg = n => { n = n.toLowerCase();
  if (/head|neck|eye|jaw/.test(n)) return 'cabeca'; if (/hand|thumb|index|middle|ring|pinky|finger/.test(n)) return 'mao';
  if (/forearm/.test(n)) return 'antebraco'; if (/arm/.test(n)) return 'braco'; if (/upleg/.test(n)) return 'coxa';
  if (/leg/.test(n)) return 'perna'; if (/foot|toe/.test(n)) return 'pe'; return 'tronco'; };
/* amostra fixa do corpo: um vértice a cada 3, com região e lado */
function c2corpo(rig) {
  if (rig._c2) return rig._c2;
  let m = null; rig.root.traverse(o => { if (o.isSkinnedMesh && o.visible && !m) m = o; }); if (!m) return null;
  const G = m.geometry, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, bs = m.skeleton.bones, NV = G.attributes.position.count, ST = 3;
  const idx = [], R = [], S = []; for (let i = 0; i < NV; i += ST) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const ww = sw.getComponent(i, k); if (ww > w) { w = ww; b = si.getComponent(i, k); } } const nm = bs[b].name; idx.push(i); R.push(c2reg(nm)); S.push(/Left/.test(nm) ? 'Left' : /Right/.test(nm) ? 'Right' : ''); }
  const n = idx.length; return rig._c2 = { m, idx, R, S, n, pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), H: new Map() };
}
/* corpo deformado: posição e normal (mundo) dos vértices da amostra, e uma grade para achar o vizinho mais próximo */
const C2C = .03, c2k = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791));
function c2skin(rig) {
  const K = c2corpo(rig); if (!K) return null; const m = K.m, G = m.geometry, Nn = G.attributes.normal, si = G.attributes.skinIndex, sw = G.attributes.skinWeight;
  m.updateMatrixWorld(true); m.skeleton.update(); const bm = m.skeleton.boneMatrices, v = new T3.Vector3(), nn = new T3.Vector3(), acc = new T3.Vector3(), mw = m.matrixWorld;
  K.H.clear();
  for (let k = 0; k < K.n; k++) { const i = K.idx[k]; m.getVertexPosition(i, v); v.applyMatrix4(mw); K.pos[3 * k] = v.x; K.pos[3 * k + 1] = v.y; K.pos[3 * k + 2] = v.z;
    nn.fromBufferAttribute(Nn, i).transformDirection(m.bindMatrix); acc.set(0, 0, 0);
    for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (!w) continue; const o = si.getComponent(i, j) * 16; acc.x += w * (bm[o] * nn.x + bm[o + 4] * nn.y + bm[o + 8] * nn.z); acc.y += w * (bm[o + 1] * nn.x + bm[o + 5] * nn.y + bm[o + 9] * nn.z); acc.z += w * (bm[o + 2] * nn.x + bm[o + 6] * nn.y + bm[o + 10] * nn.z); }
    acc.transformDirection(m.bindMatrixInverse).transformDirection(mw); K.nrm[3 * k] = acc.x; K.nrm[3 * k + 1] = acc.y; K.nrm[3 * k + 2] = acc.z;
    const h = c2k(Math.floor(v.x / C2C), Math.floor(v.y / C2C), Math.floor(v.z / C2C)); let L = K.H.get(h); if (!L) K.H.set(h, L = []); L.push(k); }
  return K;
}
/* profundidade (m, no espaço da peça) de um ponto dentro da forma: > 0 dentro; -1 fora; null = forma sem teste exato */
function c2dentro(g, l) { const p = g.parameters || {};
  switch (g.type) {
    case 'BoxGeometry': case 'RoundedBoxGeometry': return Math.min(p.width / 2 - Math.abs(l.x), p.height / 2 - Math.abs(l.y), p.depth / 2 - Math.abs(l.z));
    case 'CylinderGeometry': { const h = p.height / 2; if (Math.abs(l.y) > h) return -1; const r = p.radiusBottom + (p.radiusTop - p.radiusBottom) * (l.y + h) / (2 * h); return Math.min(r - Math.hypot(l.x, l.z), h - Math.abs(l.y)); }
    case 'SphereGeometry': return p.radius - l.length();
    case 'TorusGeometry': return p.tube - Math.hypot(Math.hypot(l.x, l.y) - p.radius, l.z);
    case 'CapsuleGeometry': { const h = p.length / 2, y = Math.max(-h, Math.min(h, l.y)); return p.radius - Math.hypot(l.x, l.y - y, l.z); }
    case 'LatheGeometry': { const P = p.points; if (!P || P.length < 2) return null; const rho = Math.hypot(l.x, l.z); let b = -1;
      for (let i = 0; i < P.length - 1; i++) { const a = P[i], c = P[i + 1], y0 = Math.min(a.y, c.y), y1 = Math.max(a.y, c.y); if (l.y < y0 || l.y > y1 || y1 - y0 < 1e-6) continue; const r = a.x + (c.x - a.x) * (l.y - a.y) / (c.y - a.y); b = Math.max(b, Math.min(r - rho, l.y - y0, y1 - l.y)); } return b; }
    default: return null; } }
/* pontos de amostra na superfície de uma peça (espaço da peça): vértices e centros de triângulos, até ~400 */
function c2pts(g) { if (g._c2p) return g._c2p; const P = g.attributes.position, I = g.index ? g.index.array : null, out = [], nv = P.count, st = Math.max(1, Math.floor(nv / 250));
  for (let i = 0; i < nv; i += st) out.push(P.getX(i), P.getY(i), P.getZ(i));
  const nt = I ? I.length / 3 : nv / 3, st2 = Math.max(1, Math.floor(nt / 150)); for (let t = 0; t < nt; t += st2) { const a = I ? I[3 * t] : 3 * t, b = I ? I[3 * t + 1] : 3 * t + 1, c = I ? I[3 * t + 2] : 3 * t + 2; out.push((P.getX(a) + P.getX(b) + P.getX(c)) / 3, (P.getY(a) + P.getY(b) + P.getY(c)) / 3, (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3); }
  return g._c2p = new Float32Array(out); }
/* quanto um conjunto de peças entra no corpo. ign(k) diz quais vértices do corpo não contam (a própria mão que segura, por exemplo).
   Devolve { d: profundidade máxima, dir: direção (mundo) para a peça sair, n: pontos } */
const _c2v = new T3.Vector3(), _c2l = new T3.Vector3(), _c2i = new T3.Matrix4(), _c2b = new T3.Box3();
function c2pen(K, ms, ign, tol = .002) {
  let D = 0; const pares = []; const add = (d, nx, ny, nz) => { if (d <= tol) return; if (d > D) D = d; pares.push(d, nx, ny, nz); };
  for (const o of ms) { const g = o.geometry; if (!g || !g.attributes || !g.attributes.position) continue; o.updateWorldMatrix(true, false);
    if (!g.boundingBox) g.computeBoundingBox(); _c2b.copy(g.boundingBox).applyMatrix4(o.matrixWorld).expandByScalar(.01); const ws = o.getWorldScale(_c2v).x || 1;
    /* (a) corpo dentro da forma exata */
    if (['BoxGeometry', 'RoundedBoxGeometry', 'CylinderGeometry', 'SphereGeometry', 'TorusGeometry', 'CapsuleGeometry', 'LatheGeometry'].includes(g.type)) { _c2i.copy(o.matrixWorld).invert();
      for (let k = 0; k < K.n; k++) { const x = K.pos[3 * k], y = K.pos[3 * k + 1], z = K.pos[3 * k + 2]; if (x < _c2b.min.x || x > _c2b.max.x || y < _c2b.min.y || y > _c2b.max.y || z < _c2b.min.z || z > _c2b.max.z || ign(k)) continue;
        _c2l.set(x, y, z).applyMatrix4(_c2i); const d = c2dentro(g, _c2l); if (d > 0) add(d * ws, K.nrm[3 * k], K.nrm[3 * k + 1], K.nrm[3 * k + 2]); } }
    /* (b) superfície da peça atrás da pele */
    const pt = c2pts(g); for (let j = 0; j < pt.length; j += 3) { _c2v.set(pt[j], pt[j + 1], pt[j + 2]).applyMatrix4(o.matrixWorld);
      const cx = Math.floor(_c2v.x / C2C), cy = Math.floor(_c2v.y / C2C), cz = Math.floor(_c2v.z / C2C); let bi = -1, bd = .0036;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const L = K.H.get(c2k(cx + a, cy + b, cz + c)); if (!L) continue;
        for (const k of L) { const d = (K.pos[3 * k] - _c2v.x) ** 2 + (K.pos[3 * k + 1] - _c2v.y) ** 2 + (K.pos[3 * k + 2] - _c2v.z) ** 2; if (d < bd) { bd = d; bi = k; } } }
      if (bi < 0 || ign(bi)) continue; const nx = K.nrm[3 * bi], ny = K.nrm[3 * bi + 1], nz = K.nrm[3 * bi + 2], dot = (_c2v.x - K.pos[3 * bi]) * nx + (_c2v.y - K.pos[3 * bi + 1]) * ny + (_c2v.z - K.pos[3 * bi + 2]) * nz;
      if (dot < 0) add(-dot, nx, ny, nz); } }
  const dir = new T3.Vector3(); for (let j = 0; j < pares.length; j += 4) if (pares[j] > D * .5) dir.x += pares[j] * pares[j + 1], dir.y += pares[j] * pares[j + 2], dir.z += pares[j] * pares[j + 3];
  if (dir.lengthSq() > 1e-12) dir.normalize(); return { d: D, dir, n: pares.length / 4 };
}
/* ---------- preparo do exercício: o que a mão carrega, o que é parte fixa, o que precisa de correção ---------- */
function colisao2(c, n, tl, sc) {
  if (C2on && c.cuff && c.cuff.geometry.type === 'TorusGeometry') c.cuff.geometry = new T3.TorusGeometry(.05, .009, 10, 32); /* tornozeleira mais fina; o tamanho do furo é ajustado a cada quadro */
  if (!C2on) return null; const t0 = performance.now(), info = { pega: {}, peso: [], apoio: [], pecas: [], batente: 0 };
  const dorig = new Set(); for (const r of c.rigs) { r.root.traverse(o => dorig.add(o)); r._fant && r._fant.root.traverse(o => dorig.add(o)); r._dv2 = null; r._gR2 = null; r._c2d = null; }
  const vis = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const ms = []; sc.traverse(o => { if (!o.isMesh || dorig.has(o) || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position || !vis(o) || o.userData.tapete) return; const t = o.geometry.type; if (t === 'PlaneGeometry' || t === 'RingGeometry' || t === 'ShapeGeometry') return; if (o.material && o.material.transparent && o.material.opacity < .3) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); ms.push(o); });
  const wdim = o => { const s = o.geometry.boundingBox.getSize(new T3.Vector3()), w = o.getWorldScale(new T3.Vector3()); return [s.x * Math.abs(w.x), s.y * Math.abs(w.y), s.z * Math.abs(w.z)]; };
  c._c2pecas = [];
  const NQ = 16, Ms = [...Array(NQ)].map((_, k) => tl.dur * (k + .5) / NQ), pose = (M, dv) => { for (const r of c.rigs) r._dv2 = dv ? dv(r) : null; c2pecasRestaura(c); n.pose(c, tl.at(M), M); c2pecasAplica(c); sc.updateMatrixWorld(true); };
  const cen = o => o.geometry.boundingBox.getCenter(new T3.Vector3()).applyMatrix4(o.matrixWorld);
  /* 1. espessura da pegada: a peça mais próxima do ponto de pegada, no meio do exercício */
  pose(tl.dur * .5);
  for (const r of c.rigs) { r._gR2 = {}; for (const h of C2L) { const u = r.lastSpec && r.lastSpec.hands && r.lastSpec.hands[h]; if (!u || (u.curl ?? 1) < .6) continue; const gw = r.toWorld((u.grip).clone()); let best = null;
      for (const o of ms) { const g = o.geometry, p = g.parameters || {}, l = o.worldToLocal(gw.clone()), ws = o.getWorldScale(new T3.Vector3()).x || 1; let rr = 0, dist = 9;
        if (g.type === 'CylinderGeometry' && p.radiusTop < .03 && p.radiusTop * ws > .01 && p.height * ws > .06) { rr = p.radiusTop * ws; dist = Math.max(0, Math.abs(Math.hypot(l.x, l.z) * ws - rr)) + Math.max(0, Math.abs(l.y) - p.height / 2) * ws; }
        else if (g.type === 'LatheGeometry' && p.points) { const P = p.points; let rad = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (l.y >= Math.min(a.y, b.y) && l.y <= Math.max(a.y, b.y) && Math.abs(b.y - a.y) > 1e-6) rad = Math.max(rad, a.x + (b.x - a.x) * (l.y - a.y) / (b.y - a.y)); } if (rad > 0 && rad < .03) { rr = rad * ws; dist = Math.abs(Math.hypot(l.x, l.z) - rad) * ws; } }
        else if ((g.type === 'RoundedBoxGeometry' || g.type === 'BoxGeometry') && Math.max(p.width, p.height, p.depth) * ws > .08) { const d = [p.width, p.height, p.depth].sort((a, b) => a - b); if (d[1] < .055) { rr = (d[0] + d[1]) / 4 * ws; const q = l.clone(); q.set(Math.max(0, Math.abs(q.x) - p.width / 2), Math.max(0, Math.abs(q.y) - p.height / 2), Math.max(0, Math.abs(q.z) - p.depth / 2)); dist = q.length() * ws; } }
        if (rr && dist < .03 && (!best || dist < best.dist)) best = { rr, dist, o }; }
      if (best) (r._gM2 = r._gM2 || {})[h] = best.o;
      if (best && best.rr > .0155) { r._gR2[h] = Math.min(.026, best.rr); info.pega[h] = +(best.rr * 1000).toFixed(1); } } }
  /* 2. o que cada mão carrega: peças que andam junto quando só aquela mão é deslocada */
  const sobe = p(0, .03, 0), anda = C2L.map(() => new Map()), PQ = [];
  anda.push(new Map());
  for (const M of Ms) { pose(M); const P0 = ms.map(cen); pose(M, () => ({ Left: sobe })); const P1 = ms.map(cen); pose(M, () => ({ Right: sobe })); const P2 = ms.map(cen); pose(M, () => ({ Left: sobe, Right: sobe })); const P3 = ms.map(cen); PQ.push(P0);
    ms.forEach((o, i) => { [P1, P2, P3].forEach((P, hi) => { const d = P[i].clone().sub(P0[i]); if (Math.abs(d.y - .03) < .006 && Math.hypot(d.x, d.z) < .006) anda[hi].set(o, (anda[hi].get(o) || 0) + 1); }); }); }
  /* uma mão só leva a peça; ou só as duas juntas (halter seguro com as duas mãos, kettlebell no goblet) */
  const so = hi => ms.filter(o => (anda[hi].get(o) || 0) >= NQ / 2), juntas = ms.filter(o => (anda[2].get(o) || 0) >= NQ / 2 && !so(0).includes(o) && !so(1).includes(o));
  const leva = [[...so(0), ...juntas], [...so(1), ...juntas]], levaSet = new Set([...leva[0], ...leva[1]]);
  const mexe = ms.map((o, i) => PQ.some(P => P[i].distanceTo(PQ[0][i]) > .01));
  /* peso livre que o próprio exercício posiciona, com as mãos indo até ele (halter com as duas mãos, kettlebell): conjunto solto na cena, que anda junto do meio das mãos */
  const livres = []; { const r = c.rigs[0], ex = C2L.filter(h => r._modo && r._modo[h] === 'exato' && r.arms && r.arms[h]);
    if (ex.length) { const gs = sc.children.filter(g => !dorig.has(g) && g.visible && !g.isLight && (g.isGroup || g.isMesh) && !g.userData.tapete), cont = new Map(), pos0 = new Map(), anda2 = new Set();
      for (let k = 0; k < NQ; k++) { pose(Ms[k]); const mid = p(0, 0, 0); ex.forEach(h => mid.add(r.toWorld(r.arms[h].grip.clone()))); mid.multiplyScalar(1 / ex.length);
        for (const g of gs) { const b = new T3.Box3().setFromObject(g); if (b.isEmpty()) continue; const s = b.getSize(new T3.Vector3()); if (Math.max(s.x, s.y, s.z) > .75) continue;
          const w = g.getWorldPosition(new T3.Vector3()); if (!pos0.has(g)) pos0.set(g, w); else if (w.distanceTo(pos0.get(g)) > .01) anda2.add(g);
          if (b.distanceToPoint(mid) < .06) cont.set(g, (cont.get(g) || 0) + 1); } }
      for (const [g, k] of cont) { if (k < NQ * .8 || !anda2.has(g)) continue; const lista = []; g.traverse(x => { if (x.isMesh && x.visible && x.geometry && x.geometry.attributes && x.geometry.attributes.position) { x.geometry.boundingBox || x.geometry.computeBoundingBox(); lista.push(x); } }); if (lista.length) livres.push({ g, ms: lista, lados: ex }); } } }
  const livSet = new Set(livres.flatMap(L => L.ms));
  /* vértices que não contam para cada peça carregada: mão e antebraço de quem segura */
  const ignMao = (K, lados) => k => (K.R[k] === 'mao' || K.R[k] === 'antebraco') && lados.includes(K.S[k]);
  for (const r of c.rigs) { const K = c2corpo(r); if (!K) continue; r._c2d = { pesos: [], apoio: {} };
    for (const hi of [0, 1]) { const so = leva[hi].filter(o => !leva[1 - hi].includes(o)); if (so.length) r._c2d.pesos.push({ ms: so, lados: [C2L[hi]] }); }
    const ambas = leva[0].filter(o => leva[1].includes(o)); if (ambas.length) r._c2d.pesos.push({ ms: ambas, lados: ['Left', 'Right'] });
    let preciso = false, apoio = false; const fixas = ms.filter(o => !levaSet.has(o) && !livSet.has(o) && Math.min(...wdim(o)) >= .045 && (o.geometry.type === 'BoxGeometry' || o.geometry.type === 'RoundedBoxGeometry'));
    r._c2d.fixas = fixas; r._c2d.livres = r === c.rigs[0] ? livres : [];
    for (const M of Ms) { pose(M); c2skin(r);
      for (const L of r._c2d.livres) { const q = c2pen(K, L.ms, ignMao(K, L.lados)); if (q.d > .006) { L.on = true; preciso = true; info.peso.push(+(q.d * 1000).toFixed(0)); } }
      for (const P of r._c2d.pesos) { const q = c2pen(K, P.ms, ignMao(K, P.lados)); if (q.d > .006) { preciso = true; info.peso.push(+(q.d * 1000).toFixed(0)); } }
      let yb = 9; for (let k = 0; k < K.n; k++) if (K.R[k] === 'mao' && K.pos[3 * k + 1] < yb) yb = K.pos[3 * k + 1]; if (yb < -.006) apoio = true;
      if (fixas.length) for (const h of C2L) { const q = c2pen(K, fixas, k => !(K.R[k] === 'mao' && K.S[k] === h), .004); if (q.d > .008) { apoio = true; info.apoio.push(+(q.d * 1000).toFixed(0)); } } }
    r._c2d.on = preciso || apoio; r._c2d.pesoOn = preciso; r._c2d.apoioOn = apoio; }
  /* 2b. anilha grande que bate no corpo (remada cavalinho com anilha de 20 kg encostando no peito): troca por anilhas menores (diâmetro menor, como na academia) */
  { const disco = o => { const g = o.geometry, q = g.parameters || {}, ws = o.getWorldScale(new T3.Vector3()).x || 1; if (g.type === 'CylinderGeometry') return q.radiusTop * ws > .14 && q.height * ws < .09 ? 'y' : null; if (g.type === 'TorusGeometry') return q.radius * ws > .14 ? 'z' : null; if (g.type === 'CircleGeometry') return q.radius * ws > .12 ? 'z' : null; if (g.type === 'RingGeometry') return q.outerRadius * ws > .12 ? 'z' : null; return null; };
    const discos = []; sc.traverse(o => { if (o.isMesh && o.visible && !dorig.has(o) && o.geometry && disco(o)) discos.push(o); });
    const moveis = discos.filter(o => { const i = ms.indexOf(o); return i < 0 || mexe[i]; });
    if (moveis.length) for (const r of c.rigs) { const K = c2corpo(r); if (!K) continue; const sel = moveis.filter(o => o.geometry.type !== 'CircleGeometry' && o.geometry.type !== 'RingGeometry'); if (!sel.length) continue;
      const mede = () => { let m = 0; for (const M of Ms.filter((_, i) => i % 2 === 0)) { pose(M); c2skin(r); m = Math.max(m, c2pen(K, sel, k => K.R[k] === 'mao', .004).d); } return m; };
      const d0 = mede(); if (d0 < .012) continue; const s0 = moveis.map(o => o.scale.clone()); let fim = 1, dm = d0;
      for (const f of [.85, .75, .66]) { moveis.forEach((o, i) => { const ax = disco(o); o.scale.copy(s0[i]); if (ax === 'y') { o.scale.x *= f; o.scale.z *= f; } else { o.scale.x *= f; o.scale.y *= f; } o.updateMatrixWorld(true); }); dm = mede(); fim = f; if (dm < .008) break; }
      if (dm > d0 - .01) { moveis.forEach((o, i) => { o.scale.copy(s0[i]); o.updateMatrixWorld(true); }); fim = 1; } info.anilha = { antes: Math.round(d0 * 1000), depois: Math.round(dm * 1000), escala: fim }; } }
  /* 3. peças fixas e alavancas que entram no corpo: regula a peça (ou o conjunto pequeno dela) uma vez, no espaço de quem a segura */
  const conj = o => { const m0 = Math.max(...wdim(o)); let a = o; for (let q = o.parent; q && q !== sc && !dorig.has(q); q = q.parent) { const b = new T3.Box3().setFromObject(q), s = b.getSize(new T3.Vector3()); if (Math.max(s.x, s.y, s.z) > Math.min(.62, m0 * 1.25 + .03)) break; let corpo = false; q.traverse(x => { if (dorig.has(x)) corpo = true; }); if (corpo) break; a = q; } return a; };
  const regulavel = o => { const g = o.geometry, q = g.parameters || {}, ws = o.getWorldScale(new T3.Vector3()).x || 1; if (g.type === 'BoxGeometry' || g.type === 'RoundedBoxGeometry') return true; if (g.type === 'CylinderGeometry') { const r = q.radiusTop * ws; return r >= .03 && r <= .085; } return false; };
  const cand = ms.filter(o => !levaSet.has(o) && !livSet.has(o) && Math.max(...wdim(o)) < .62 && regulavel(o));
  const grupos = new Map(); for (const o of cand) { const a = conj(o); if (!grupos.has(a)) grupos.set(a, []); grupos.get(a).push(o); }
  /* suporte da peça (haste, braço): peça fina e comprida encostada nela. Regular a peça é correr ao longo do suporte, como na máquina de verdade */
  const eixoMaior = o => { const g = o.geometry, q = g.parameters || {}; let v; if (g.type === 'CylinderGeometry') v = p(0, 1, 0); else { const d = [q.width || 0, q.height || 0, q.depth || 0], k = d.indexOf(Math.max(...d)); v = p(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0); } return v.transformDirection(o.matrixWorld); };
  const suporte = (a, lista) => { pose(tl.dur * .5); const b = new T3.Box3().setFromObject(a).expandByScalar(.015); let best = null;
    for (const o of ms) { if (lista.includes(o) || levaSet.has(o) || livSet.has(o)) continue; const d = wdim(o), mx = Math.max(...d), mn = Math.min(...d); if (mx < .08 || mx > 1.3 || mn > .07) continue; if (!b.intersectsBox(new T3.Box3().setFromObject(o))) continue; if (!best || mx > best.mx) best = { o, mx }; }
    return best && best.o; };
  for (const r of c.rigs) { const K = c2corpo(r); if (!K) continue; const mov = new Map();
    for (const M of Ms) { pose(M); c2skin(r); for (const [a, lista] of grupos) { const q = c2pen(K, lista, k => K.R[k] === 'mao', .004); if (q.d <= .009) continue; const e = mov.get(a) || { d: 0, dir: new T3.Vector3(), n: 0 };
        e.dir.addScaledVector(q.dir, q.d); e.d = Math.max(e.d, q.d); e.n++; mov.set(a, e); } }
    for (const [a, e] of mov) { if (e.n < 2 || e.dir.lengthSq() < 1e-10) continue; const lista = grupos.get(a), d = Math.min(.08, e.d - .006); if (d <= 0) continue;
      let dirW = e.dir.clone().normalize(), objs = [a], lim = .16; const sup = suporte(a, lista);
      if (sup) { const ax = eixoMaior(sup), k = dirW.dot(ax); if (Math.abs(k) >= .45) { dirW = ax.multiplyScalar(Math.sign(k)); objs = [a, sup]; } else lim = .03; }
      pose(tl.dur * .5); const regs = objs.map(o => { const pi = new T3.Matrix4().copy(o.parent.matrixWorld).invert(); return { a: o, u: dirW.clone().transformDirection(pi).multiplyScalar(1 / (o.parent.getWorldScale(new T3.Vector3()).x || 1)), off: p(0, 0, 0) }; });
      const poe = t => regs.forEach(g => g.off.copy(g.u).multiplyScalar(t)); regs.forEach(g => c._c2pecas.push(g));
      /* peça muito enterrada: a profundidade medida não passa do raio dela; vai afastando até sair */
      const mede = () => { let m = 0; for (const M of Ms.filter((_, i) => i % 2 === 0)) { pose(M); c2skin(r); m = Math.max(m, c2pen(K, lista, k => K.R[k] === 'mao', .004).d); } return m; };
      const busca = () => { let tot = Math.min(lim, d); poe(tot); let pior = mede();
        for (let it = 0; it < 6 && pior > .009 && tot < lim; it++) { const mais = Math.min(lim - tot, pior - .005); tot += mais; poe(tot); const p2 = mede(); if (p2 > pior + .002) { tot -= mais; poe(tot); pior = mede(); break; } pior = p2; } return [tot, pior]; };
      let [tot, pior] = busca();
      /* rolo encaixado na dobra do joelho: um rolo mais fino (como o de espuma menor) cabe na dobra */
      const rolo = lista.length === 1 && lista[0].geometry.type === 'CylinderGeometry' ? lista[0] : null;
      if (pior > .015 && rolo) { const s0 = rolo.scale.clone(); for (const f of [.8, .65]) { rolo.scale.set(s0.x * f, s0.y, s0.z * f); rolo.updateMatrixWorld(true); const [t2, p2] = busca(); if (p2 < pior - .005) { tot = t2; pior = p2; info.rolo = f; if (pior <= .015) break; } else { rolo.scale.copy(s0); rolo.updateMatrixWorld(true); poe(tot); } } if (pior > .015) { rolo.scale.copy(s0); rolo.updateMatrixWorld(true); } }
      /* rolo preso numa haste que ainda pega a perna (dobra do joelho): tenta também levar peça e haste juntas na direção de saída */
      if ((pior > .015 || tot > .06) && objs.length === 2) { const u0 = regs.map(g => g.u.clone()), t0 = tot, p0 = pior, livre = e.dir.clone().normalize(); pose(tl.dur * .5);
        regs.forEach(g => { const pi = new T3.Matrix4().copy(g.a.parent.matrixWorld).invert(); g.u.copy(livre.clone().transformDirection(pi).multiplyScalar(1 / (g.a.parent.getWorldScale(new T3.Vector3()).x || 1))); });
        const lim0 = lim; lim = .1; const [t2, p2] = busca(); lim = lim0; if (p2 < p0 - .005 || (p0 <= .015 && p2 <= .02 && t2 < t0 - .02)) { tot = t2; pior = p2; info.livre = 1; } else { regs.forEach((g, i) => g.u.copy(u0[i])); tot = t0; poe(tot); } }
      /* só fica se resolveu (ou se foi um ajuste pequeno que melhorou bem); peça muito deslocada sem resolver fica como estava */
      if (!(pior <= .015 || (tot <= .035 && pior < e.d - .01) || (objs.length === 2 && pior < e.d * .6) || (tot <= .07 && pior < e.d * .5))) { c2pecasRestaura(c); regs.forEach(g => c._c2pecas.splice(c._c2pecas.indexOf(g), 1)); info.pecas.push({ desfeito: 1, mm: +(tot * 1000).toFixed(0), antes: +(e.d * 1000).toFixed(0), depois: +(pior * 1000).toFixed(0) }); continue; }
      info.pecas.push({ mm: +(tot * 1000).toFixed(0), antes: +(e.d * 1000).toFixed(0), depois: +(pior * 1000).toFixed(0), tipo: lista[0].geometry.type, suporte: objs.length > 1 ? 1 : 0 }); } }
  /* 3c. tornozeleira: o anel fica do tamanho do tornozelo; cabos finos que chegam no corpo são tratados a cada quadro */
  for (const r of c.rigs) { const K = c2corpo(r); if (!K) continue; const pernas = k => !(K.R[k] === 'pe' || K.R[k] === 'perna');
    const cabos = ms.filter(o => o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop * (o.getWorldScale(new T3.Vector3()).x || 1) < .012 && o.geometry.parameters.height === 1 && mexe[ms.indexOf(o)]);
    const ruins = []; for (const o of cabos) { let dm = 0; for (const M of Ms.filter((_, i) => i % 2 === 0)) { pose(M); c2skin(r); dm = Math.max(dm, c2pen(K, [o], k => K.R[k] === 'mao', .003).d); } if (dm > .008) ruins.push(o); }
    if (ruins.length) { r._c2d = r._c2d || {}; r._c2d.cabos = ruins; info.cabos = ruins.length; } }
  /* 4. batente da corda: esferas pequenas junto da pegada, com o cabo que chega nelas */
  const bat = [];
  for (const o of ms) { const g = o.geometry; if (g.type !== 'SphereGeometry') continue; const rr = g.parameters.radius * (o.getWorldScale(new T3.Vector3()).x || 1); if (rr < .015 || rr > .035) continue;
    const r = c.rigs[0]; let perto = 0, lado = null; for (let k = 0; k < NQ; k += 3) { pose(Ms[k]); const ce = cen(o); for (const h of C2L) { const A = r.arms && r.arms[h]; if (!A) continue; if (r.toWorld(A.grip.clone()).distanceTo(ce) < .09) { perto++; lado = h; } } }
    if (perto < 2) continue;
    /* o cabo que chega na esfera: cilindro fino com uma ponta junto dela */
    pose(tl.dur * .5); const ce = cen(o); let cabo = null, bd = .05;
    for (const q of ms) { const gq = q.geometry; if (gq.type !== 'CylinderGeometry' || gq.parameters.radiusTop > .02) continue; for (const s of [-.5, .5]) { const e = q.localToWorld(p(0, s * gq.parameters.height, 0)); const d = e.distanceTo(ce); if (d < bd) { bd = d; cabo = { q, s }; } } }
    bat.push({ o, rr, lado, cabo }); }
  for (const r of c.rigs) if (bat.length) { r._c2d = r._c2d || {}; r._c2d.bat = bat; info.batente = bat.length; }
  for (const r of c.rigs) r._dv2 = null; pose(0); c2pecasRestaura(c);
  info.ms = Math.round(performance.now() - t0); info.on = c.rigs.map(r => !!(r._c2d && r._c2d.on)); window.__c2info = info; return info;
}
/* ---------- a cada quadro ---------- */
function c2pecasRestaura(c) { for (const P of c._c2pecas || []) if (P.base) { P.a.position.copy(P.base); P.base = null; P.a.updateMatrixWorld(true); } }
function c2pecasAplica(c) { for (const P of c._c2pecas || []) { P.base = P.a.position.clone(); P.a.position.add(P.off); P.a.updateMatrixWorld(true); } }
window.__pre2 = c => { if (!C2on) return; c2pecasRestaura(c); for (const r of c.rigs) { r._dv2 = null; if (r._c2d && r._c2d.cabos) for (const q of r._c2d.cabos) if (q.userData._c3) { const s = q.userData._c3; q.position.copy(s.p); q.scale.copy(s.s); q.quaternion.copy(s.q); q.userData._c3 = null; } if (r._c2d && r._c2d.livres) for (const L of r._c2d.livres) if (L.g.userData._c2p) { L.g.position.copy(L.g.userData._c2p); L.g.userData._c2p = null; } if (r._c2d && r._c2d.bat) for (const b of r._c2d.bat) if (b.o.userData._p2) { b.o.position.copy(b.o.userData._p2); b.o.userData._p2 = null; if (b.cabo && b.cabo.q.userData._c2) { const s = b.cabo.q.userData._c2; b.cabo.q.position.copy(s.p); b.cabo.q.scale.copy(s.s); b.cabo.q.quaternion.copy(s.q); b.cabo.q.userData._c2 = null; } } } };
window.__pos2 = (c, n, ee, M) => {
  if (!C2on) return; const sc = c.scene; c2pecasAplica(c);
  /* tornozeleira: sempre em volta da canela, logo acima do tornozelo, com o eixo do anel na direção da perna; o cabo acompanha */
  if (c.cuff && c.rigs[0]) { const q = c.cuff, r = c.rigs[0]; sc.updateMatrixWorld(true); let body = r._c2body; if (!body) { r.root.traverse(o => { if (o.isSkinnedMesh && !body) body = o; }); r._c2body = body; }
    const B = n => body.skeleton.bones.find(x => x.name.endsWith(n)), w = q.getWorldPosition(new T3.Vector3());
    let best = null; for (const h of ['Left', 'Right']) { const f = B(h + 'Foot'), l = B(h + 'Leg'); if (!f || !l) continue; const a = f.getWorldPosition(new T3.Vector3()); const d = a.distanceTo(w); if (!best || d < best.d) best = { d, a, h, k: l.getWorldPosition(new T3.Vector3()) }; }
    if (best && best.d < .2) { const dir = best.k.clone().sub(best.a).normalize(); let alvo = best.a.clone().addScaledVector(dir, .06), raio = .05;
      /* centro e raio pela própria pele da canela naquela altura (a panturrilha fica atrás do osso) */
      const K = c2skin(r); if (K) { const cg = new T3.Vector3(), t = new T3.Vector3(), Q = []; for (let k = 0; k < K.n; k++) { if (K.S[k] !== best.h || (K.R[k] !== 'perna' && K.R[k] !== 'pe')) continue; t.set(K.pos[3 * k], K.pos[3 * k + 1], K.pos[3 * k + 2]); const h = t.clone().sub(alvo).dot(dir); if (Math.abs(h) > .02 || t.clone().sub(alvo).projectOnPlane(dir).length() > .12) continue; Q.push(t.clone()); cg.add(t); }
        if (Q.length > 8) { cg.multiplyScalar(1 / Q.length); const h0 = cg.clone().sub(alvo).dot(dir); alvo.addScaledVector(dir, h0).add(cg.clone().sub(alvo).projectOnPlane(dir)); raio = Math.max(...Q.map(v => v.clone().sub(alvo).projectOnPlane(dir).length())) + .004; } }
      const dl = alvo.clone().sub(w);
      q.position.copy(q.parent.worldToLocal(alvo)); q.quaternion.copy(q.parent.getWorldQuaternion(new T3.Quaternion()).invert().multiply(new T3.Quaternion().setFromUnitVectors(p(0, 0, 1), dir)));
      const rr = q.geometry.parameters.radius, tb = q.geometry.parameters.tube, f = (raio + tb) / rr; q.scale.set(f, f, 1); q.updateMatrixWorld(true);
      sc.traverse(o => { if (!o.isMesh || o === q || o.geometry.type !== 'CylinderGeometry' || o.geometry.parameters.height !== 1 || o.geometry.parameters.radiusTop > .012) return; const h0 = 1, E = [o.localToWorld(p(0, -.5, 0)), o.localToWorld(p(0, .5, 0))];
        const i = E[0].distanceTo(w) < E[1].distanceTo(w) ? 0 : 1; if (E[i].distanceTo(w) > .09) return; E[i].add(dl); const hh = E[1].clone().sub(E[0]), len = hh.length(), pw = o.parent.getWorldScale(new T3.Vector3()).y || 1;
        o.position.copy(o.parent.worldToLocal(E[0].clone().addScaledVector(hh, .5))); o.scale.y = len / (h0 * pw); o.quaternion.copy(o.parent.getWorldQuaternion(new T3.Quaternion()).invert().multiply(new T3.Quaternion().setFromUnitVectors(p(0, 1, 0), hh.normalize()))); o.updateMatrixWorld(true); }); } }
  for (const r of c.rigs) { const D = r._c2d; if (!D) continue;
    if (D.on) { const K = c2corpo(r); let dv = null; const V = new Map(), LV = (D.livres || []).filter(L => L.on);
      const restaura = () => { for (const L of LV) if (L.g.userData._c2p) { L.g.position.copy(L.g.userData._c2p); L.g.userData._c2p = null; L.g.updateMatrixWorld(true); } };
      const aplica = () => { for (const L of LV) { const v = V.get(L); if (!v) continue; L.g.userData._c2p = L.g.position.clone(); const w = L.g.getWorldPosition(new T3.Vector3()).add(v); L.g.position.copy(L.g.parent.worldToLocal(w)); L.g.updateMatrixWorld(true); } };
      /* exportação dos vídeos: o desvio de todos os quadros foi medido antes e alisado no tempo (medido quadro a quadro, a mão tremia) */
      const SV = window.__dvSuave, iv = c.rigs.indexOf(r), sv = SV && SV[window.__dvK] && SV[window.__dvK][iv];
      if (SV) { if (sv) { dv = {}; for (const h in sv.d) dv[h] = p(...sv.d[h]); LV.forEach((L, i) => { if (sv.v[i]) V.set(L, p(...sv.v[i])); }); for (const rr of c.rigs) rr._dv2 = rr === r ? dv : rr._dv2; c2pecasRestaura(c); n.pose(c, ee, M); c2pecasAplica(c); aplica(); } }
      else for (let it = 0; it < 6; it++) { sc.updateMatrixWorld(true); c2skin(r); let mudou = false; const add = (h, v) => { dv = dv || {}; dv[h] = (dv[h] || p(0, 0, 0)).add(v); if (dv[h].length() > .14) dv[h].setLength(.14); mudou = true; };
        for (const L of LV) { const q = c2pen(K, L.ms, k => (K.R[k] === 'mao' || K.R[k] === 'antebraco') && L.lados.includes(K.S[k])); if (q.d > .003) { const v = q.dir.clone().multiplyScalar(q.d + .004 * Math.min(1, q.d / .01)); V.set(L, (V.get(L) || p(0, 0, 0)).add(v)); for (const h of L.lados) add(h, v); } }
        if (D.pesoOn) for (const P of D.pesos) { const q = c2pen(K, P.ms, k => (K.R[k] === 'mao' || K.R[k] === 'antebraco') && P.lados.includes(K.S[k])); if (q.d > .003) for (const h of P.lados) add(h, q.dir.clone().multiplyScalar(q.d + .004 * Math.min(1, q.d / .01))); }
        if (D.apoioOn) for (const h of C2L) { let yb = 9; for (let k = 0; k < K.n; k++) if (K.R[k] === 'mao' && K.S[k] === h && K.pos[3 * k + 1] < yb) yb = K.pos[3 * k + 1]; if (yb < -.002) add(h, p(0, -yb + .001, 0));
          if (D.fixas && D.fixas.length) { const q = c2pen(K, D.fixas, k => !(K.R[k] === 'mao' && K.S[k] === h), .003); if (q.d > .003) add(h, q.dir.clone().multiplyScalar(-(q.d + .001))); } }
        if (!mudou) break; for (const rr of c.rigs) rr._dv2 = rr === r ? dv : rr._dv2; restaura(); c2pecasRestaura(c); n.pose(c, ee, M); c2pecasAplica(c); aplica(); }
      if (window.__dvRec) { const o = { d: {}, v: LV.map(L => V.has(L) ? V.get(L).toArray() : null) }; for (const h in dv || {}) o.d[h] = dv[h].toArray(); (window.__dvRec[window.__dvK] = window.__dvRec[window.__dvK] || {})[iv] = o; } }
    if (D.cabos) { const K = c2corpo(r); sc.updateMatrixWorld(true); c2skin(r);
      for (const q of D.cabos) { const h0 = q.geometry.parameters.height; let mud = false; q.userData._c3 = { p: q.position.clone(), s: q.scale.clone(), q: q.quaternion.clone() };
        for (let it = 0; it < 3; it++) { const pe = c2pen(K, [q], k => K.R[k] === 'mao', .002); if (pe.d < .002) break; const E = [q.localToWorld(p(0, -.5 * h0, 0)), q.localToWorld(p(0, .5 * h0, 0))];
          /* a ponta mais perto do corpo é a que se move (a outra está na polia) */
          const K2 = K, perto = e => { let m = 9; for (let k = 0; k < K2.n; k += 7) { const d = (K2.pos[3 * k] - e.x) ** 2 + (K2.pos[3 * k + 1] - e.y) ** 2 + (K2.pos[3 * k + 2] - e.z) ** 2; if (d < m) m = d; } return m; };
          const i = perto(E[0]) < perto(E[1]) ? 0 : 1; E[i].addScaledVector(pe.dir, pe.d + .003); const hh = E[1].clone().sub(E[0]), len = hh.length(), pw = q.parent.getWorldScale(new T3.Vector3()).y || 1;
          q.position.copy(q.parent.worldToLocal(E[0].clone().addScaledVector(hh, .5))); q.scale.y = len / (h0 * pw); q.quaternion.copy(q.parent.getWorldQuaternion(new T3.Quaternion()).invert().multiply(new T3.Quaternion().setFromUnitVectors(p(0, 1, 0), hh.normalize()))); q.updateMatrixWorld(true); mud = true; }
        if (!mud) q.userData._c3 = null; } }
    /* batente abaixo da mão: centro da esfera passa para depois da borda da mão, ao longo do cabo */
    if (D.bat) { sc.updateMatrixWorld(true);
      for (const b of D.bat) { const o = b.o, ce = new T3.Vector3(); o.getWorldPosition(ce); let ax = null;
        if (b.cabo) { const gq = b.cabo.q.geometry, e1 = b.cabo.q.localToWorld(p(0, b.cabo.s * gq.parameters.height, 0)), e0 = b.cabo.q.localToWorld(p(0, -b.cabo.s * gq.parameters.height, 0)); ax = e1.clone().sub(e0).normalize(); }
        if (!ax || !b.lado) continue; const pts = ['Hand', 'HandIndex1', 'HandPinky1', 'HandIndex2', 'HandPinky2', 'HandThumb2'].map(x => r.B[b.lado + x] ? r.toWorld(r.P(b.lado + x)) : null).filter(Boolean);
        let tmax = -9; for (const q of pts) tmax = Math.max(tmax, q.clone().sub(ce).dot(ax)); const t = tmax + b.rr + .012; if (t <= 0) continue;
        o.userData._p2 = o.position.clone(); const nw = ce.clone().addScaledVector(ax, t); o.position.copy(o.parent.worldToLocal(nw)); o.updateMatrixWorld(true);
        if (b.cabo) { const q = b.cabo.q, h0 = q.geometry.parameters.height; q.userData._c2 = { p: q.position.clone(), s: q.scale.clone(), q: q.quaternion.clone() };
          const E1 = q.localToWorld(p(0, b.cabo.s * h0, 0)).addScaledVector(ax, t), E0 = q.localToWorld(p(0, -b.cabo.s * h0, 0)), h = E1.clone().sub(E0), len = h.length(), pw = q.parent.getWorldScale(new T3.Vector3()).y || 1;
          q.position.copy(q.parent.worldToLocal(E0.clone().addScaledVector(h, .5))); q.scale.y = len / (h0 * pw);
          const wq = new T3.Quaternion().setFromUnitVectors(p(0, 1, 0), h.normalize()); q.quaternion.copy(q.parent.getWorldQuaternion(new T3.Quaternion()).invert().multiply(wq)); q.updateMatrixWorld(true); } } } }
};
/* correção da mão em coordenadas do esqueleto: desvio de colisão (mundo) + deslize ao longo do pegador */
const _c2q = new T3.Quaternion(), _c2s = new T3.Vector3();
window.__dv2 = (rig, lado) => { let v = null; const a = rig._dv2 && rig._dv2[lado]; if (a) v = a.clone();
  const sl = rig._gS2 && rig._gS2[lado], G = rig._gM2 && rig._gM2[lado]; if (sl && G) { const ax = new T3.Vector3(0, 1, 0).transformDirection(G.matrixWorld); v = (v || new T3.Vector3()).addScaledVector(ax, sl); }
  if (!v) return null; rig.root.getWorldQuaternion(_c2q).invert(); return v.applyQuaternion(_c2q).multiplyScalar(1 / (rig.root.getWorldScale(_c2s).x || 1)); };
window.__colisao2 = colisao2;
window.__c2skinT = c2skin; window.__c2penT = c2pen;
