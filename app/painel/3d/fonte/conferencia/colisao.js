/* auditoria de colisão de um exercício: corpo dentro de aparelho e aparelho dentro do corpo, quadro a quadro.
   window.__colisao(slug, {n}) -> { dur, frames, achados: [...] } */
window.__colisao = async (slug, op = {}) => {
  if (window.__a) { try { window.__a.dispose(); } catch (e) {} } window.__a = null;
  const api = await window.__studio(slug, { ss: 1, shadow: 256, w: 64, h: 64 }); window.__a = api;
  const T = api.c.THREE, sc = api.sc, rig = api.c.rigs[0];
  const dorig = new Set(); for (const r of api.c.rigs) { r.root.traverse(o => dorig.add(o)); if (r._fant) r._fant.root.traverse(o => dorig.add(o)); }
  let body = null; rig.root.traverse(o => { if (o.isSkinnedMesh && !body) body = o; });
  const vis = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  /* região de cada vértice pelo osso de maior peso */
  const reg = n => { n = n.toLowerCase();
    if (/head|neck|eye|jaw/.test(n)) return 'cabeca'; if (/hand|thumb|index|middle|ring|pinky|finger|palm/.test(n)) return 'mao';
    if (/forearm|lowerarm/.test(n)) return 'antebraco'; if (/arm/.test(n)) return 'braco'; if (/upleg|thigh/.test(n)) return 'coxa';
    if (/leg|calf|shin|knee/.test(n)) return 'perna'; if (/foot|toe|ankle/.test(n)) return 'pe'; return 'tronco'; };
  const G = body.geometry, NV = G.attributes.position.count, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, bones = body.skeleton.bones;
  const RV = new Array(NV); for (let i = 0; i < NV; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const ww = sw.getComponent(i, k); if (ww > w) { w = ww; b = si.getComponent(i, k); } } RV[i] = reg(bones[b].name); }
  const STEP = op.passo || 2, IDX = []; for (let i = 0; i < NV; i += STEP) IDX.push(i);
  const idx = G.index ? G.index.array : null;
  /* aparelhos */
  const EQ = []; sc.traverse(o => { if (!o.isMesh || dorig.has(o) || !o.geometry || !vis(o)) return; const g = o.geometry; if (!g.attributes || !g.attributes.position) return;
    if (g.type === 'PlaneGeometry' || g.type === 'RingGeometry') return; if (o.material && (o.material.transparent && o.material.opacity < .3)) return;
    if (!g.boundingBox) g.computeBoundingBox(); const s = new T.Vector3(); g.boundingBox.getSize(s); EQ.push({ o, g, t: g.type, p: g.parameters || {}, dim: s }); });
  const inside = (e, l) => { const p = e.p; // profundidade (m) do ponto local l dentro do aparelho, ou -1
    switch (e.t) {
      case 'BoxGeometry': case 'RoundedBoxGeometry': { const dx = p.width / 2 - Math.abs(l.x), dy = p.height / 2 - Math.abs(l.y), dz = p.depth / 2 - Math.abs(l.z); return Math.min(dx, dy, dz); }
      case 'CylinderGeometry': { const h = p.height / 2; if (Math.abs(l.y) > h) return -1; const r = p.radiusBottom + (p.radiusTop - p.radiusBottom) * (l.y + h) / (2 * h), rho = Math.hypot(l.x, l.z); return Math.min(r - rho, h - Math.abs(l.y)); }
      case 'SphereGeometry': return p.radius - l.length();
      case 'TorusGeometry': { const q = Math.hypot(l.x, l.y) - p.radius; return p.tube - Math.hypot(q, l.z); }
      case 'CapsuleGeometry': { const h = p.length / 2, y = Math.max(-h, Math.min(h, l.y)); return p.radius - Math.hypot(l.x, l.y - y, l.z); }
      case 'LatheGeometry': { const P = p.points; if (!P || P.length < 2) return -1; const rho = Math.hypot(l.x, l.z); let best = -1;
        for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; const y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y); if (l.y < y0 || l.y > y1 || y1 - y0 < 1e-6) continue; const r = a.x + (b.x - a.x) * (l.y - a.y) / (b.y - a.y); best = Math.max(best, Math.min(r - rho, l.y - y0, y1 - l.y)); }
        return best; }
      default: { const bb = e.g.boundingBox; return Math.min(l.x - bb.min.x, bb.max.x - l.x, l.y - bb.min.y, bb.max.y - l.y, l.z - bb.min.z, bb.max.z - l.z) > 0 ? -2 : -1; } // extrude/tubo: só caixa (não conclusivo)
    } };
  const N = op.n || 36, dur = api.tl.dur, A = new Map(), add = (k, d, t, extra) => { const a = A.get(k); if (!a) A.set(k, Object.assign({ prof: d, t: [t], q: 1 }, extra)); else { a.q++; if (d > a.prof) a.prof = d; if (a.t.length < 6 && !a.t.includes(t)) a.t.push(t); } };
  const pos = new Float32Array(NV * 3), nrm = new Float32Array(NV * 3), v = new T.Vector3(), l = new T.Vector3(), inv = new T.Matrix4();
  const cam = api.camF(0), b0 = cam;
  for (let k = 0; k < N; k++) {
    const M = dur * (k + .5) / N, b = api.camF(M); window.__resp = window.__respDe ? window.__respDe(api.tl, M) : 0;
    api.frame(M, { az: b.az, el: b.el ?? 12, dist: b.dist, tx: b.tx ?? 0, ty: b.ty, tz: b.tz ?? 0 }, 0, 0); sc.updateMatrixWorld(true);
    body.skeleton.update && body.skeleton.update();
    for (let i = 0; i < NV; i++) { body.getVertexPosition(i, v); v.applyMatrix4(body.matrixWorld); pos[3 * i] = v.x; pos[3 * i + 1] = v.y; pos[3 * i + 2] = v.z; }
    /* normais do corpo deformado */
    nrm.fill(0); if (idx) for (let f = 0; f < idx.length; f += 3) { const a = idx[f] * 3, bb = idx[f + 1] * 3, c = idx[f + 2] * 3;
      const ux = pos[bb] - pos[a], uy = pos[bb + 1] - pos[a + 1], uz = pos[bb + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const j of [a, bb, c]) { nrm[j] += nx; nrm[j + 1] += ny; nrm[j + 2] += nz; } }
    const tt = +M.toFixed(1);
    /* piso */
    let ymin = 9, rmin = ''; for (const i of IDX) if (pos[3 * i + 1] < ymin) { ymin = pos[3 * i + 1]; rmin = RV[i]; }
    if (ymin < -0.015) add('piso|' + rmin, -ymin, tt, { tipo: 'piso', regiao: rmin });
    /* A: corpo dentro do aparelho */
    for (const e of EQ) { e.o.updateWorldMatrix(true, false); inv.copy(e.o.matrixWorld).invert(); const bb = e.g.boundingBox;
      const wb = bb.clone().applyMatrix4(e.o.matrixWorld);
      for (const i of IDX) { const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2]; if (x < wb.min.x || x > wb.max.x || y < wb.min.y || y > wb.max.y || z < wb.min.z || z > wb.max.z) continue;
        l.set(x, y, z).applyMatrix4(inv); const d = inside(e, l); if (d <= 0) continue; const ws = e.o.getWorldScale(v).x || 1, dd = d * ws, r = RV[i];
        const lim = r === 'mao' ? .012 : .02; if (dd < lim) continue;
        add('A|' + r + '|' + EQ.indexOf(e), dd, tt, { tipo: 'corpo no aparelho', regiao: r, geo: e.t, dim: [e.dim.x, e.dim.y, e.dim.z].map(q => +(q * ws).toFixed(3)), c: wb.getCenter(new T.Vector3()).toArray().map(q => +q.toFixed(2)) }); } }
    /* B: aparelho dentro do corpo (pontas de barra, cabos, polias) — vértice do aparelho atrás da pele, longe das mãos */
    const H = new Map(), C = .03, key = (x, y, z) => ((Math.floor(x / C) * 73856093) ^ (Math.floor(y / C) * 19349663) ^ (Math.floor(z / C) * 83492791));
    for (const i of IDX) { const kk = key(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]); let L = H.get(kk); if (!L) H.set(kk, L = []); L.push(i); }
    for (const e of EQ) { const P = e.g.attributes.position, st = Math.max(1, Math.floor(P.count / 1500));
      for (let j = 0; j < P.count; j += st) { v.fromBufferAttribute(P, j).applyMatrix4(e.o.matrixWorld); let bi = -1, bd = 1;
        const cx = Math.floor(v.x / C), cy = Math.floor(v.y / C), cz = Math.floor(v.z / C);
        for (let a = -1; a <= 1; a++) for (let b2 = -1; b2 <= 1; b2++) for (let c2 = -1; c2 <= 1; c2++) { const L = H.get(((cx + a) * 73856093) ^ ((cy + b2) * 19349663) ^ ((cz + c2) * 83492791)); if (!L) continue;
          for (const i of L) { const d = (pos[3 * i] - v.x) ** 2 + (pos[3 * i + 1] - v.y) ** 2 + (pos[3 * i + 2] - v.z) ** 2; if (d < bd) { bd = d; bi = i; } } }
        if (bi < 0 || RV[bi] === 'mao') continue; const nx = nrm[3 * bi], ny = nrm[3 * bi + 1], nz = nrm[3 * bi + 2], nl = Math.hypot(nx, ny, nz) || 1;
        const dot = ((v.x - pos[3 * bi]) * nx + (v.y - pos[3 * bi + 1]) * ny + (v.z - pos[3 * bi + 2]) * nz) / nl;
        if (dot < -.02 && Math.sqrt(bd) < .06) add('B|' + RV[bi] + '|' + EQ.indexOf(e), -dot, tt, { tipo: 'aparelho no corpo', regiao: RV[bi], geo: e.t, dim: [e.dim.x, e.dim.y, e.dim.z].map(q => +q.toFixed(3)) }); } }
  }
  const out = [...A.values()].map(a => Object.assign(a, { prof: Math.round(a.prof * 1000) })).sort((a, b) => b.prof - a.prof);
  return { dur, n: N, achados: out, cl2: api.cl2 || null };
};
