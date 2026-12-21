/* auditoria do corpo contra o próprio corpo, quadro a quadro, e de mãos fechadas segurando o nada.
   window.__corpo(slug, {n}) -> { dur, n, achados: [...] }
   C: parte do corpo dentro de outra (braço no tronco, mão na coxa, perna na perna...), pela distância com sinal à pele da outra parte.
   D: mão fechada (curl alto) sem aparelho nem corpo a menos de ~2 cm da palma: "mão voando". */
window.__corpo = async (slug, op = {}) => {
  if (window.__a) { try { window.__a.dispose(); } catch (e) {} } window.__a = null;
  const api = await window.__studio(slug, { ss: 1, shadow: 256, w: 64, h: 64 }); window.__a = api;
  const T = api.c.THREE, sc = api.sc, R = [];
  const dorig = new Set(); for (const r of api.c.rigs) { r.root.traverse(o => dorig.add(o)); if (r._fant) r._fant.root.traverse(o => dorig.add(o)); }
  const vis = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const reg = n => { n = n.toLowerCase(); const s = /left/.test(n) ? 'E' : /right/.test(n) ? 'D' : 'C';
    if (/head|neck|eye|jaw/.test(n)) return ['cabeca', 'C']; if (/hand|thumb|index|middle|ring|pinky|finger|palm/.test(n)) return ['mao', s];
    if (/forearm|lowerarm/.test(n)) return ['antebraco', s]; if (/shoulder/.test(n)) return ['tronco', 'C']; if (/arm/.test(n)) return ['braco', s]; if (/upleg|thigh/.test(n)) return ['coxa', s];
    if (/leg|calf|shin|knee/.test(n)) return ['perna', s]; if (/foot|toe|ankle/.test(n)) return ['pe', s]; return ['tronco', 'C']; };
  /* quem pode entrar em quem: [região que entra] -> regiões alvo; 'O' = só do outro lado */
  const ALVO = { mao: ['tronco', 'cabeca', 'coxa', 'perna', 'pe', 'bracoO', 'antebracoO', 'maoO'], antebraco: ['tronco', 'cabeca', 'coxa', 'perna', 'pe', 'bracoO', 'antebracoO'],
    braco: ['tronco', 'cabeca', 'coxa', 'perna', 'bracoO'], coxa: ['coxaO', 'pernaO', 'peO'], perna: ['pernaO', 'peO', 'coxaO'], pe: ['peO', 'pernaO'] };
  const A = new Map(), add = (k, d, t, extra) => { const a = A.get(k); if (!a) A.set(k, Object.assign({ prof: d, t: [t], q: 1 }, extra)); else { a.q++; if (d > a.prof) a.prof = d; if (a.t.length < 6 && !a.t.includes(t)) a.t.push(t); } };
  const EQ = []; sc.traverse(o => { if (!o.isMesh || dorig.has(o) || !o.geometry || !vis(o)) return; const g = o.geometry; if (!g.attributes || !g.attributes.position) return;
    if (g.type === 'PlaneGeometry' || g.type === 'RingGeometry' || g.type === 'CircleGeometry') return; if (o.material && o.material.transparent && o.material.opacity < .3) return; if (!g.boundingBox) g.computeBoundingBox(); EQ.push({ o, g, t: g.type, p: g.parameters || {} }); });
  const dist = (e, l) => { const p = e.p; switch (e.t) { /* distância com sinal: >0 dentro */
      case 'BoxGeometry': case 'RoundedBoxGeometry': { const dx = p.width / 2 - Math.abs(l.x), dy = p.height / 2 - Math.abs(l.y), dz = p.depth / 2 - Math.abs(l.z); if (dx >= 0 && dy >= 0 && dz >= 0) return Math.min(dx, dy, dz); return -Math.hypot(Math.min(0, dx), Math.min(0, dy), Math.min(0, dz)); }
      case 'CylinderGeometry': { const h = p.height / 2, r = Math.max(p.radiusTop, p.radiusBottom), dr = r - Math.hypot(l.x, l.z), dh = h - Math.abs(l.y); if (dr >= 0 && dh >= 0) return Math.min(dr, dh); return -Math.hypot(Math.min(0, dr), Math.min(0, dh)); }
      case 'SphereGeometry': return p.radius - l.length();
      case 'TorusGeometry': { const q = Math.hypot(l.x, l.y) - p.radius; return p.tube - Math.hypot(q, l.z); }
      case 'CapsuleGeometry': { const h = p.length / 2, y = Math.max(-h, Math.min(h, l.y)); return p.radius - Math.hypot(l.x, l.y - y, l.z); }
      default: { const bb = e.g.boundingBox; const dx = Math.min(l.x - bb.min.x, bb.max.x - l.x), dy = Math.min(l.y - bb.min.y, bb.max.y - l.y), dz = Math.min(l.z - bb.min.z, bb.max.z - l.z); if (dx >= 0 && dy >= 0 && dz >= 0) return 0; return -Math.hypot(Math.min(0, dx), Math.min(0, dy), Math.min(0, dz)); } } };
  const N = op.n || 24, dur = api.tl.dur, v = new T.Vector3(), l = new T.Vector3(), inv = new T.Matrix4(), C = .03;
  const RIG = api.c.rigs.map(rig => { let body = null; rig.root.traverse(o => { if (o.isSkinnedMesh && !body && !o.userData.tenis) body = o; });
    const G = body.geometry, NV = G.attributes.position.count, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, bones = body.skeleton.bones, RV = new Array(NV), SV = new Array(NV);
    for (let i = 0; i < NV; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const ww = sw.getComponent(i, k); if (ww > w) { w = ww; b = si.getComponent(i, k); } } const [r, s] = reg(bones[b].name); RV[i] = r; SV[i] = s; }
    return { rig, body, NV, RV, SV, idx: G.index ? G.index.array : null, pos: new Float32Array(NV * 3), nrm: new Float32Array(NV * 3) }; });
  for (let k = 0; k < N; k++) {
    const M = dur * (k + .5) / N, b = api.camF(M); window.__resp = window.__respDe ? window.__respDe(api.tl, M) : 0;
    api.frame(M, { az: b.az, el: b.el ?? 12, dist: b.dist, tx: b.tx ?? 0, ty: b.ty, tz: b.tz ?? 0 }, 0, 0); sc.updateMatrixWorld(true);
    const tt = +M.toFixed(1);
    for (const Q of RIG) { const { rig, body, NV, RV, SV, idx, pos, nrm } = Q; body.skeleton.update && body.skeleton.update();
      for (let i = 0; i < NV; i++) { body.getVertexPosition(i, v); v.applyMatrix4(body.matrixWorld); pos[3 * i] = v.x; pos[3 * i + 1] = v.y; pos[3 * i + 2] = v.z; }
      nrm.fill(0); if (idx) for (let f = 0; f < idx.length; f += 3) { const a = idx[f] * 3, bb = idx[f + 1] * 3, c = idx[f + 2] * 3;
        const ux = pos[bb] - pos[a], uy = pos[bb + 1] - pos[a + 1], uz = pos[bb + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const j of [a, bb, c]) { nrm[j] += nx; nrm[j + 1] += ny; nrm[j + 2] += nz; } }
      /* juntas: perto delas o contato é anatômico (axila, virilha, cotovelo) */
      const J = {}; for (const [nm, s] of [['LeftArm', 'E'], ['RightArm', 'D'], ['LeftUpLeg', 'E'], ['RightUpLeg', 'D']]) { const bn = rig.B[nm]; if (bn) J[nm] = bn.getWorldPosition(new T.Vector3()); }
      const hip = rig.B.Hips.getWorldPosition(new T.Vector3());
      const H = new Map(), key = (x, y, z) => ((Math.floor(x / C) * 73856093) ^ (Math.floor(y / C) * 19349663) ^ (Math.floor(z / C) * 83492791));
      for (let i = 0; i < NV; i++) { const kk = key(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]); let L = H.get(kk); if (!L) H.set(kk, L = []); L.push(i); }
      const cont = new Map();
      for (let i = 0; i < NV; i += 2) { const r = RV[i], s = SV[i], al = ALVO[r]; if (!al) continue; const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2];
        const jn = r === 'braco' ? J[s === 'E' ? 'LeftArm' : 'RightArm'] : null; if (jn && Math.hypot(x - jn.x, y - jn.y, z - jn.z) < .19) continue;
        if ((r === 'coxa') && Math.hypot(x - hip.x, y - hip.y, z - hip.z) < .2) continue;
        const cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C); let bi = -1, bd = .045 * .045;
        for (let a = -1; a <= 1; a++) for (let b2 = -1; b2 <= 1; b2++) for (let c2 = -1; c2 <= 1; c2++) { const L = H.get(((cx + a) * 73856093) ^ ((cy + b2) * 19349663) ^ ((cz + c2) * 83492791)); if (!L) continue;
          for (const j of L) { const rj = RV[j], sj = SV[j]; if (rj === r && sj === s) continue; const ok = al.includes(rj) || (al.includes(rj + 'O') && sj !== s && sj !== 'C'); if (!ok) continue;
            const d = (pos[3 * j] - x) ** 2 + (pos[3 * j + 1] - y) ** 2 + (pos[3 * j + 2] - z) ** 2; if (d < bd) { bd = d; bi = j; } } }
        if (bi < 0) continue; const nx = nrm[3 * bi], ny = nrm[3 * bi + 1], nz = nrm[3 * bi + 2], nl = Math.hypot(nx, ny, nz) || 1;
        const dot = ((x - pos[3 * bi]) * nx + (y - pos[3 * bi + 1]) * ny + (z - pos[3 * bi + 2]) * nz) / nl;
        const lim = (r === 'coxa' || r === 'perna') ? .02 : .015; if (dot > -lim) continue;
        const kk = r + s + '>' + RV[bi] + SV[bi]; const c = cont.get(kk) || { n: 0, d: 0 }; c.n++; if (-dot > c.d) { c.d = -dot; c.p = [x, y, z]; c.dj = jn ? Math.hypot(x - jn.x, y - jn.y, z - jn.z) : null; } cont.set(kk, c); }
      for (const [kk, c] of cont) if (c.n >= 4) { const [a, bb] = kk.split('>'); { add('C|' + kk + '|' + api.c.rigs.indexOf(rig), c.d, tt, { tipo: 'corpo no corpo', regiao: a, alvo: bb }); const z = A.get('C|' + kk + '|' + api.c.rigs.indexOf(rig)); if (c.d >= z.prof) { z.p = c.p.map(q => +q.toFixed(2)); z.dj = c.dj && +c.dj.toFixed(2); z.n = c.n; } } }
      /* D: mão fechada no ar */
      const sp = rig.lastSpec; const Hs = sp && sp.hands ? (typeof sp.hands === 'function' ? sp.hands(rig) : sp.hands) : null;
      if (Hs) for (const h of ['Left', 'Right']) { const hs = Hs[h]; if (!hs) continue; const cu = hs.curl ?? 1; if (cu < .6) continue;
        const pc = rig.B[h + 'Hand'].getWorldPosition(new T.Vector3()).lerp(rig.B[h + 'HandMiddle1'].getWorldPosition(new T.Vector3()), .7);
        let best = 9; for (const e of EQ) { e.o.updateWorldMatrix(true, false); const bb = e.g.boundingBox.clone().applyMatrix4(e.o.matrixWorld); if (bb.distanceToPoint(pc) > .06) continue;
          inv.copy(e.o.matrixWorld).invert(); l.copy(pc).applyMatrix4(inv); const ws = e.o.getWorldScale(v).x || 1; best = Math.min(best, -dist(e, l) * ws); }
        let bdy = 9; for (let i = 0; i < NV; i += 3) { const rj = RV[i]; if (rj === 'mao' || rj === 'antebraco') continue; const d = Math.hypot(pos[3 * i] - pc.x, pos[3 * i + 1] - pc.y, pos[3 * i + 2] - pc.z); if (d < bdy) bdy = d; }
        if (best > .03 && bdy > .05) add('D|' + h + '|' + api.c.rigs.indexOf(rig), Math.min(best, .5), tt, { tipo: 'mão fechada no ar', regiao: h === 'Left' ? 'maoE' : 'maoD', curl: cu }); }
    }
  }
  const out = [...A.values()].map(a => Object.assign(a, { prof: Math.round(a.prof * 1000) })).sort((a, b) => b.prof - a.prof);
  return { dur, n: N, achados: out };
};
