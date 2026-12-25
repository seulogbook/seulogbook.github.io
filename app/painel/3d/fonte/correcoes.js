/* ====================================================================================
   Correções de exercícios do motor original (dez/2026), depois da revisão das folhas de conferência.
   Roda dentro do módulo do visualizador, depois de novos.js, e usa os nomes dele (W, CE, p, v, z, N...).
   ==================================================================================== */
{
  const THREE_V = () => p(0, 0, 0).constructor;
  const corpoDe = window.__corpoDe = rig => { if (rig._corpoMesh) return rig._corpoMesh; let b = null; rig.root.traverse(o => { if (o.isSkinnedMesh && o.visible && !b) b = o; }); return rig._corpoMesh = b; };
  /* vértices candidatos: osso dominante numa lista e |x| de repouso dentro de um limite */
  const candidatos = window.__candidatos = (rig, ossos, xmax) => {
    const body = corpoDe(rig); if (!body) return [];
    const g = body.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes._rest || g.attributes.position, bones = body.skeleton.bones, out = [];
    const ok = new Set(bones.map((b, i) => ossos.some(r => r.test(b.name)) ? i : -1).filter(i => i >= 0));
    for (let i = 0; i < pos.count; i += 2) { let bi = 0, w = -1; for (let k = 0; k < 4; k++) { const ww = sw.getComponent(i, k); if (ww > w) { w = ww; bi = si.getComponent(i, k); } }
      if (ok.has(bi)) out.push(i); }
    return out;
  };
  /* raio da carga em volta do eixo (x local), na faixa |x| < lx */
  const raioCarga = (obj, lx) => { /* raio da carga em volta do eixo, medido no mundo (o eixo da carga é o x do mundo), na faixa |x| < lx */
    let r = 0; const V3 = THREE_V(), v = new V3(), c = new V3(); obj.updateMatrixWorld(true); obj.getWorldPosition(c);
    obj.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (Math.abs(v.x - c.x) < lx) r = Math.max(r, Math.hypot(v.y - c.y, v.z - c.z)); } });
    return r; };
  /* perfil da carga: raio em volta do eixo (x do mundo) em faixas de 1 cm ao longo do eixo */
  const perfilCarga = obj => { const V3 = THREE_V(), v = new V3(), c = new V3(), B = new Map(); obj.updateMatrixWorld(true); obj.getWorldPosition(c);
    obj.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position;
      let k0 = 1e9, k1 = -1e9, rm = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const k = Math.round((v.x - c.x) * 100), r = Math.hypot(v.y - c.y, v.z - c.z); k0 = Math.min(k0, k); k1 = Math.max(k1, k); rm = Math.max(rm, r); }
      if (k1 - k0 < 400) for (let k = k0; k <= k1; k++) if (!(B.get(k) >= rm)) B.set(k, rm); });   /* cada peça ocupa toda a sua faixa (anilha, pegador) */
    return dx => { const k = Math.round(dx * 100); return Math.max(B.get(k) || 0, B.get(k - 1) || 0, B.get(k + 1) || 0); }; };
  /* ---------- elevação pélvica: a carga fica apoiada sobre o quadril, encostando na pele ----------
     O ponto de apoio original era fixo no osso do quadril do corpo antigo: no corpo novo a barra afundava na coxa embaixo
     e flutuava 8 cm acima no topo. Agora, a cada quadro, mede a superfície do quadril/coxa sob a carga e encosta nela. */
  const apoiaNoQuadril = (slug, lx) => {
    const ex = CE[slug]; if (!ex || ex._apoio) return; ex._apoio = 1;
    const setup0 = ex.setup, pose0 = ex.pose;
    ex.setup = async function (n) { await setup0.call(this, n); const base = n.loadAnchor; n._dCarga = p(0, 0, 0); n.loadAnchor = () => base().add(n._dCarga); };
    ex.pose = function (n, e) {
      const rig = n.rigs[0]; n._dCarga.set(0, 0, 0); pose0.call(this, n, e);
      const body = corpoDe(rig); if (!body || !n.load) return;
      if (n._rCarga == null) { n._rCarga = raioCarga(n.load, lx); n._perfil = perfilCarga(n.load); n._cand = candidatos(rig, [/hips/i, /upleg|thigh/i, /^spine$|spine1?$/i], .17); }
      rig.root.updateMatrixWorld(true); body.skeleton.update && body.skeleton.update();
      const V3 = THREE_V(), hip = rig.B.Hips.getWorldPosition(new V3()), L = rig.toWorld(n.loadPos.clone());
      /* a carga desce (gravidade) até encostar na pele: para cada posição z perto do quadril, a menor altura em que o círculo da carga
         (raio da carga na mesma posição lateral: pegador fino no meio, anilhas nas pontas) não entra em nenhum ponto; fica no vale entre
         coxa e abdômen, com leve preferência pelo ponto logo acima do quadril */
      const v = new V3(), pts = [];
      for (const i of n._cand) { body.getVertexPosition(i, v); v.applyMatrix4(body.matrixWorld); const rr = n._perfil(v.x - L.x); if (!rr) continue; pts.push(v.y, v.z, Math.max(rr, .016) + .004); }
      if (!pts.length) return;
      let best = null; const JZ = n._janelaZ ?? .07;
      for (let dz = -JZ; dz <= JZ + 1e-9; dz += .005) { const z = hip.z + dz; let y = -9;
        for (let k = 0; k < pts.length; k += 3) { const ez = pts[k + 1] - z, r = pts[k + 2]; if (Math.abs(ez) < r) { const yy = pts[k] + Math.sqrt(r * r - ez * ez); if (yy > y) y = yy; } }
        const custo = y + .25 * Math.abs(dz); if (!best || custo < best[0]) best = [custo, y, z]; }
      if (!best || best[1] < -1) return;
      const alvo = p(L.x, best[1], best[2]);
      const d = rig.toLocal(alvo).sub(rig.toLocal(L)); if (d.length() < .002) return;
      n._dCarga.copy(d); pose0.call(this, n, e);
    };
  };
  /* elevação pélvica com halter, versão "Errado": a parte alta das costas continua no banco.
     O arco da lombar girava o tronco inteiro em volta do quadril: os ombros caíam para fora do banco e a cabeça entrava no assento.
     Agora o arco é feito com a parte alta das costas parada na borda do banco (o quadril é que sobe), e a cabeça vai para trás sem cair. */
  { const ex = CE['hip-thrust-halter'];
    if (ex && !ex._arco) { ex._arco = 1;
      ex.pose = function (n, e) { const t = e.seg ? e.seg.v || 0 : 0, i = n.rigs[0], s = e.s;
        const o = p(0, .5, bv + .06), a = v(z(46, -4, s)) + t * v(4), pel = o.clone().add(p(0, -.47 * Math.sin(a), .47 * Math.cos(a))), r = o.z + .47 + .46, l = a - Math.PI / 2, c = t * v(15) * N(.5, 1, s);
        const spec = (pos, cc, tv) => ({ pelvis: { pos, pitch: l - cc * .5 }, spine: [-cc * .5, -cc * .35, -cc * .15 + v(4)], neck: z(.55, .75, s) * (1 - tv) - tv * .12, head: (1 - tv) * .15 - tv * .25,
          feet: { Left: { ankle: p(.15, i.ankleY, r), fwd: p(.15, 0, 1), pole: p(.05, 1, .2) }, Right: { ankle: p(-.15, i.ankleY, r), fwd: p(-.15, 0, 1), pole: p(-.05, 1, .2) } },
          hands: d => { const h = n.loadAnchor(); n.loadPos = h; const u = {}, f = n.kind === 'bar' ? .33 : .1; for (const [m, b] of [['Left', 1], ['Right', -1]]) u[m] = { grip: h.clone().add(p(b * f, 0, 0)), fingers: p(0, .2, 1), palm: p(0, -1, .1), pole: p(b * .8, -.3, -.5), gripReach: .06 }; return u; } });
        if (c > .001) { const ref = () => i.toLocal((i.B.Neck || i.B.Spine2).getWorldPosition(p(0, 0, 0)));
          i.pose(spec(pel, 0, 0)); const N0 = ref(); i.pose(spec(pel, c, t)); pel.add(N0.sub(ref())); }
        i.pose(spec(pel, c, t)); tt(n.load, i, n.loadPos, p(1, 0, 0)); n.arch = c; i.update(jl(s, e.ph, t)); };
    } }
  apoiaNoQuadril('hip-thrust-barra', .15);
  apoiaNoQuadril('hip-thrust-smith', .15);
  apoiaNoQuadril('hip-thrust-halter', .2);
}

/* ---------- agachamento frontal: dedos por baixo da barra, palma para cima e cotovelos altos ----------
   No original a pegada caía em cima da barra, que atravessava a palma e os dedos. Agora a mão fica logo abaixo e à frente
   da barra (a barra descansa sobre os dedos), e o cotovelo aponta para a frente e para cima. */
{
  const ex = CE['agachamento-frontal'];
  if (ex && !ex._fr) { ex._fr = 1;
    const F0 = { gx: .2, gy: -.08, gz: .05, fy: .2, fz: -1, py: 1, pz: .2, ex: .1, ey: .15, ez: 1, gr: .04, cu: .35 }, FQ = () => Object.assign({}, F0, window.__FR || {});
    const C = { st: .15, toe: 15, a: 42, k: 128, tr: 22 };
    ex.pose = function (t, i) {
      const o = t.rigs[0], a = i.s, s = ge(o, v(C.a * a), v(C.k * a)), r = v(C.tr) * Math.pow(a, .9), F = FQ();
      o.pose({ pelvis: { pos: s, pitch: r * .7 }, spine: [r * .1, r * .1, r * .1], neck: -r * .35, head: -r * .2, feet: at(o, C.st, v(C.toe)),
        shoulders: { Left: { protr: .14, elev: .1 }, Right: { protr: .14, elev: .1 } },
        hands: u => { const f = u.toLocal(u.B.Spine2.localToWorld(t.barLocal.clone())); t.barPos = f; const m = {};
          for (const [b, g] of [['Left', 1], ['Right', -1]]) m[b] = { grip: f.clone().add(p(g * F.gx, F.gy, F.gz)), fingers: p(0, F.fy, F.fz), palm: p(0, F.py, F.pz), pole: p(g * F.ex, F.ey, F.ez), gripReach: F.gr, curl: F.cu };
          return m; } });
      t.bar.position.copy(o.toWorld(t.barPos));
      const c = i.ph === 3 ? .1 : 0;
      o.update({ quad: Math.min(1, .34 + .64 * a + c), glute: Math.min(1, .32 + .58 * Math.pow(a, 1.2) + c), add: .32 + .45 * a, ham: .3 + .2 * a, erect: .36 + .2 * a, abs: .36 + .25 * a, trapS: .3, deltA: .42, calf: .3, forearm: .3 });
    };
  }
}

const corpoDeG = r => window.__corpoDe(r), candidatosG = (r, o) => window.__candidatos(r, o, 9);

/* mão apoiada na cintura: acha a pele na lateral do quadril (no mundo, neste quadro) e encosta a palma nela */
const __naCintura = window.__naCintura = (rig, lado, dy = .17, dz = .03) => {
  const u = lado === 'Left' ? 1 : -1, body = corpoDeG(rig); if (!body) return null;
  if (!rig._candCint) rig._candCint = candidatosG(rig, [/hips/i, /^mixamorigspine$/i]);
  rig.root.updateMatrixWorld(true);
  const hp = rig.toWorld(rig.legs[lado].hp.clone()), cx = rig.B.Hips.getWorldPosition(p(0, 0, 0)).x, y = hp.y + dy, z = hp.z + dz, v = p(0, 0, 0); let sx = 0;
  for (const i of rig._candCint) { body.getVertexPosition(i, v); v.applyMatrix4(body.matrixWorld); if (Math.abs(v.y - y) > .03 || Math.abs(v.z - z) > .05) continue; if (u * (v.x - cx) > sx) sx = u * (v.x - cx); }
  if (!sx) return null;
  return { grip: rig.toLocal(p(cx + u * (sx + .012), y, z)), fingers: p(-u * .15, -.55, 1), palm: p(-u, 0, -.15), pole: p(u, -.2, -.7), gripReach: .065, gripDepth: .0, curl: .1 };
};

/* ---------- mãos em alças de verdade ----------
   Em várias máquinas o original deixava as mãos soltas no ar, na frente do peito (no corpo novo, o punho entrava no peitoral).
   O ajudante refaz só as mãos depois da pose: cada exercício diz onde ficam as alças (no mundo) e como a mão as segura. */
const __maosEm = (slug, setupExtra, alcas) => {
  const ex = CE[slug]; if (!ex || ex['_m_' + slug]) return; ex['_m_' + slug] = 1;
  const setup0 = ex.setup, pose0 = ex.pose;
  if (setupExtra) ex.setup = async function (n) { await setup0.call(this, n); setupExtra(n); };
  ex.pose = function (n, e) {
    const r0 = pose0.call(this, n, e), rig = n.rigs[0], spec = rig.lastSpec; if (!spec) return r0;
    const H = alcas(n, rig, e); if (!H) return r0;
    rig.pose(Object.assign({}, spec, { hands: () => H }));
    return r0;
  };
};
/* hack e pendular: alças horizontais ao lado das ombreiras, apontando para a frente */
const __alcaHack = (n, grupo, lx, ly, lz) => {
  n._alcas = [1, -1].map(u => { const h = Xg(.016, .15, A0.frame()); h.rotation.x = Math.PI / 2; h.position.set(u * lx, ly, lz); grupo.add(h);
    const g = Xg(.019, .1, A0.pad()); g.rotation.x = Math.PI / 2; g.position.set(u * lx, ly, lz + .025); grupo.add(g); g.userData.haste = h; return g; });
};
const __segura = (rig, g, u, dirs) => { const w = g.getWorldPosition(p(0, 0, 0)); return { grip: rig.toLocal(w), fingers: dirs.f(u), palm: dirs.p(u), pole: dirs.e(u), gripReach: .055, curl: 1 }; };
__maosEm('hack-squat', n => __alcaHack(n, n.sled, .3, .64, .15), (n, rig) => {
  /* as alças ficam presas ao trenó, ao lado do ombro: 20 cm abaixo da articulação, 12 cm à frente do encosto, fora do braço */
  const sh = n.sled.worldToLocal(rig.B.LeftArm.getWorldPosition(p(0, 0, 0)));
  n._alcas.forEach((g, k) => { const u = k ? -1 : 1; g.position.set(u * (Math.abs(sh.x) + .1), sh.y - .2, sh.z + .14); g.userData.haste.position.copy(g.position).add(p(0, 0, -.025)); g.parent.updateMatrixWorld(true); });
  /* a haste acompanha a manopla */
  const H = {};
  for (const [h, u] of [['Left', 1], ['Right', -1]]) H[h] = __segura(rig, n._alcas[u > 0 ? 0 : 1], u, { f: u => p(-u * .25, -1, 0), p: u => p(-u, -.2, 0), e: u => p(u * .12, -1, -.25) });
  return H; });
/* ---------- adução na polia: o pé que trabalha cruza À FRENTE do pé de apoio ----------
   Antes ele cruzava só 10 cm à frente e os tênis se atravessavam no fim do movimento. */
{ const ex = Object.values(CE).find(x => x && x.title === 'Adução de quadril na polia');
  if (ex && !ex._adp) { ex._adp = 1; const s = ex.pose.toString().replace(/^pose\(/, 'function(').replace('l=p(Math.sin(o),-Math.cos(o),.12*i)', 'l=p(Math.sin(o),-Math.cos(o),(window.__ADZ||.34)*i)'); ex.pose = eval('(' + s + ')'); } }
/* adução na polia: a mão de apoio segura de verdade a barra horizontal da torre (antes ficava 22 cm longe dela, no ar)
   e a outra mão descansa na lateral do quadril, com os dedos soltos */
__maosEm('aducao-polia', n => { n.rigs[0].root.position.x += .22; n.rigs[0].root.updateMatrixWorld(true); }, (n, rig) => ({
  Left: { grip: rig.toLocal(p(1.07, 1.1, .02)), fingers: p(.1, -.3, 1), palm: p(-1, 0, 0), pole: p(.2, -1, -.2), gripReach: .055, curl: 1 },
  Right: { grip: rig.P('RightArm').add(p(-.07, -.6, .03)), fingers: p(-.05, -1, .1), palm: p(1, 0, 0), pole: p(-.3, 0, -1), gripReach: .07, curl: .22 }   /* braço livre solto ao lado do corpo */
}));

/* ---------- abdução deitado de lado ----------
   - perna de baixo dobrada, como o texto pede (antes ficava esticada);
   - mão da frente apoiada aberta no chão (antes ficava em pé, sobre a ponta dos dedos);
   - caneleira no tornozelo da perna de cima, para mostrar a versão com carga. */
{
  const ex = CE['abducao-deitado'];
  if (ex && !ex._ab) { ex._ab = 1;
    const setup0 = ex.setup, pose0 = ex.pose;
    ex.setup = async function (n) { await setup0.call(this, n);
      const g = new Ae(), c = Xg(.058, .11, A0.pad()), a1 = Xg(.0595, .012, A0.acc()), a2 = Xg(.0595, .012, A0.acc()); a1.position.y = .04; a2.position.y = -.04; g.add(c, a1, a2);
      n.scene.add(yv(g)); n.caneleira = g;
      /* colchonete sob o corpo */
      const col = fn(2.1, .014, .8, A0.pad()); col.position.set(.32, .007, .1); n.scene.add(ir(col)); };
    ex.pose = function (n, e) {
      pose0.call(this, n, e); const t = n.rigs[0], spec = t.lastSpec; if (!spec) return;
      const s = spec.pelvis.pos, F = Object.assign({}, spec.feet), L = F.Left;
      F.Left = Object.assign({}, L, { ankle: s.clone().add(p(-.6, -.07, .3)), pole: p(0, 0, 1), fwd: p(0, 0, 1) });
      const H = Object.assign({}, typeof spec.hands === 'function' ? spec.hands(t) : spec.hands);
      /* braços como na execução real (deitado de lado no colchonete): o de baixo estendido acima da cabeça, no chão, e a cabeça
         deitada sobre ele; o de cima com a mão sobre o quadril de cima */
      const C = window.__ABD || { b: [.5, .0, .03], bf: [1, 0, .1], bp: [0, -.3, 1], be: [0, -1, -.2], nr: -.3, t: [.44, .43, .05], tf: [-1, .1, .35], tp: [0, -1, -.15], te: [.4, .8, -.9] };
      const LA = t.P('LeftArm');
      H.Left = { grip: t.P('LeftArm').add(p(...C.b)), fingers: p(...C.bf).normalize(), palm: p(...C.bp).normalize(), pole: p(...C.be).normalize(), gripReach: .07, curl: .2 };
      H.Right = { grip: p(...C.t), fingers: p(...C.tf).normalize(), palm: p(...C.tp).normalize(), pole: p(...C.te).normalize(), gripReach: .07, curl: .15 };
      t.pose(Object.assign({}, spec, { feet: F, hands: () => H, neckRoll: C.nr }));
      /* caneleira: acima do tornozelo, alinhada com a canela */
      const lg = t.legs.Right, an = t.toWorld(lg.ank.clone()), kn = t.toWorld(lg.kn.clone()), d = kn.clone().sub(an).normalize();
      n.caneleira.position.copy(an).addScaledVector(d, .075); n.caneleira.quaternion.setFromUnitVectors(p(0, 1, 0), d);
    };
  }
}

/* ---------- tênis: invólucro liso em volta de cada pé ----------
   O corpo vem de uma malha descalça (dedos separados), e a cor do tênis era pintada em cima: os dedos apareciam como "garras".
   Aqui cada pé ganha uma casca (o fecho convexo dos vértices do pé, calculado uma vez no corpo em repouso), que usa os mesmos
   vértices, pesos e material do corpo: deforma junto, tem a mesma cor de tênis e esconde os dedos por dentro. */
{
  const HULL = {"Left": "W8kAAJjPAACacwAAoMEAAJ/BAACacwAAVnQAAOZzAAB1dAAAmHMAAM5zAADLcwAAkHcAAJF3AABjdwAAkHcAAGh3AACRdwAAzXMAAMtzAADOcwAAzXMAAFp3AABZdwAAvnMAAJpzAADmcwAAvnMAAOZzAABWdAAAsnMAALLBAACxwQAAlsYAAI/IAACfwQAAlsYAAJnGAACPyAAAnsEAAJ/BAACPyAAAnsEAAJpzAACfwQAAD3YAAA52AAADdgAAD3YAAAN2AAAQdgAAD3YAABB2AAAOdgAAjsEAAA52AAAQdgAAjsEAACF2AAAOdgAAmXMAAJpzAACYzwAAmXMAAJjPAACYcwAAmXMAAJhzAADLcwAAJ3YAAI/BAACYcwAAYncAAGN3AABXdwAAYncAAJB3AABjdwAALHcAAM1zAABZdwAAUHQAAL5zAABWdAAAl8YAAMXHAACZxgAAl8YAAJrGAADFxwAAl8YAAJ/BAACgwQAAl8YAAJbGAACfwQAAl8YAAJnGAACWxgAAmMYAALHBAACywQAAmMYAAJfGAACxwQAAmMYAAJrGAACXxgAAmMYAALLBAADRxwAAmMYAANHHAACaxgAApHMAALJzAACxwQAApHMAALHBAACXxgAApHMAAJfGAACgwQAAncEAAJpzAACewQAAncEAAJ7BAACPyAAAwNAAAJjPAABbyQAAwNAAAFvJAAC/0AAA03MAABB2AAARdgAA03MAAI7BAAAQdgAA03MAAM5zAACYcwAA03MAAJhzAACPwQAA03MAAI/BAACOwQAADXYAAA52AAAhdgAAKHYAAI7BAACPwQAAKHYAAI/BAAAndgAAKHYAACF2AACOwQAAKHYAACd2AAAhdgAAInYAACF2AAAndgAAIXcAABp0AADncwAAIXcAAOdzAADmcwAAcXQAAIJ0AAB1dAAAcXQAAOdzAAAadAAAcXQAAHV0AADmcwAAcXQAAOZzAADncwAA5XMAACF3AADmcwAA5XMAAO52AAAhdwAAVXcAAGZ3AABldwAAEnYAABB2AAADdgAAEnYAABF2AAAQdgAAEnYAANNzAAARdgAAEnYAAM5zAADTcwAAm3cAAJl3AACadwAAYHcAAFh3AABZdwAAYXcAAFd3AABYdwAAYXcAAGJ3AABXdwAAYXcAAJl3AABidwAAYXcAAFh3AABgdwAAYXcAAJp3AACZdwAAYXcAAGB3AACadwAAsncAALF3AAC/dwAAj3cAAGh3AACQdwAAjHcAAGh3AACPdwAA+XYAANtzAADNcwAA+XYAAM1zAAAsdwAAK3cAAFl3AABYdwAAK3cAACx3AABZdwAAuHMAALJzAACkcwAAuHMAADF0AACywQAAUnQAALLBAAAxdAAAUnQAANHHAACywQAAUnQAADF0AAC4cwAAU3QAAFB0AABWdAAAU3QAAFF0AABQdAAAU3QAAFJ0AABRdAAA78cAAMXHAACaxgAA8sEAAN50AAD8dAAAdHcAAHN3AACDdwAAYMkAAKXQAAC+0AAAYMkAAL/QAABbyQAAX8gAAAPIAACPyAAAX8gAAMDIAAADyAAAmcoAAJjKAADAyAAAXskAAJ3BAACPyAAAXskAAGDJAABbyQAAXskAAFvJAACacwAAXskAAJpzAACdwQAAXskAAI/IAAADyAAAptAAAL7QAACl0AAAptAAAL/QAABgyQAAptAAAGDJAAC+0AAABXYAAA52AAANdgAAIMUAAFXQAABp0AAAL88AADDPAABNzwAAL88AAJhzAAAwzwAAL88AACd2AACYcwAAL88AACJ2AAAndgAARncAANJ0AABwdwAARncAAHJ3AADSdAAAunQAALt0AABwdwAAunQAAHB3AADSdAAAunQAANJ0AAC7dAAA0XQAALt0AADSdAAAhHcAAIN3AABzdwAAhHcAAHN3AABydwAAcXcAAEZ3AABwdwAAcXcAAHJ3AABGdwAAcXcAAIR3AABydwAAcXcAAIZ3AACEdwAAgHQAAHV0AACCdAAAU3cAAFJ3AAAjdwAA9HYAAPN2AAD1dgAA9HYAAFN3AADzdgAA9HYAAFJ3AABTdwAA8XYAACN3AADlcwAAZHcAAGN3AACRdwAAZHcAAJF3AABmdwAAZHcAAGZ3AABVdwAAFHYAAM5zAAASdgAAmHcAAJl3AACbdwAArXcAAKx3AAB8dwAArXcAAK53AACsdwAAvncAAL93AACxdwAAvncAAK53AACtdwAAs3cAAJV3AACydwAAkncAAJB3AABidwAAkncAAI93AACQdwAAkncAAGJ3AACZdwAAkncAAJl3AACYdwAAjXcAAIx3AACPdwAAtncAAIl3AAC1dwAA3HMAANtzAAD5dgAA3HMAAPd2AAD2dgAA3HMAAM1zAADbcwAA3HMAAMtzAADNcwAA3HMAAPZ2AAD1dgAA3HMAAPF2AADlcwAA3HMAAJpzAACZcwAA3HMAAJlzAADLcwAA3HMAAOZzAACacwAA3HMAAOVzAADmcwAAKncAAPd2AAArdwAAKncAAFh3AABXdwAAKncAACt3AABYdwAAZMcAAGXHAADdxwAA7HMAALhzAACkcwAA7HMAAKRzAACgwQAA7HMAAFF0AABSdAAAsXMAALLBAACycwAAsXMAALhzAACywQAAsXMAALJzAAC4cwAA0McAAJrGAADRxwAA0McAAO/HAACaxgAA0McAANHHAADqxwAApXUAAJV1AABDdwAApXUAAEN3AAARdwAApXUAAA93AACudQAApXUAAK51AACvdQAARHcAAJV1AADedAAARHcAAEN3AACVdQAARHcAAHJ3AABzdwAARHcAAHN3AABDdwAA33QAAN50AADywQAA33QAANJ0AABydwAA33QAAHJ3AABEdwAA33QAAER3AADedAAAQncAAEN3AABzdwAAQncAAHN3AAB0dwAAQncAABF3AABDdwAAQXcAAEJ3AAB0dwAAj8kAAJjKAAAnywAAwsgAAMDIAABfyAAAwsgAAJnKAADAyAAAkMkAAAPIAADAyAAAkMkAAF7JAAADyAAAkMkAAMDIAACYygAAkMkAAJjKAACPyQAAkMkAAGDJAABeyQAAkMkAAI/JAABgyQAAjsoAAJHKAACQygAAp9AAAJjPAADA0AAAp9AAAJnPAACYzwAAp9AAAMDQAAC/0AAAp9AAAL/QAACm0AAABHYAAAN2AAAOdgAABHYAAA52AAAFdgAABHYAAAJ2AAADdgAAi9AAAI3JAACMyQAAJssAACfLAACYygAAJssAAJjKAACZygAAVNAAACHFAAAfxQAAMNAAACLQAAAj0AAAMNAAAB/FAAAi0AAAMNAAAFTQAAAfxQAAVtAAAGnQAABV0AAAKc8AAAR2AAAFdgAAKc8AAAJ2AAAEdgAAas8AAJjPAACZzwAAIncAACN3AABSdwAAIncAACF3AADudgAAIncAAOVzAAAjdwAAIncAAO52AADlcwAAb3cAAG53AACGdwAAb3cAAHF3AABwdwAAb3cAAIZ3AABxdwAAb3cAAHB3AAC7dAAAb3cAALt0AACddAAAb3cAAJ10AABudwAAnHQAAEt3AACddAAAnHQAAIl0AABLdwAAnHQAAJ10AAC7dAAAnHQAALt0AABkxwAAnHQAAGTHAADdxwAAKHcAAPV2AAD2dgAAKHcAAPZ2AABVdwAAKHcAAGV3AAD1dgAAKHcAAFV3AABldwAAVHcAAPV2AABldwAAVHcAAPR2AAD1dgAAVHcAAGV3AABSdwAAVHcAAFJ3AAD0dgAA8nYAAPV2AADzdgAA8nYAANxzAAD1dgAA8nYAAPF2AADccwAA8nYAAPN2AABTdwAA8nYAACN3AADxdgAA8nYAAFN3AAAjdwAAz3YAAM5zAAAUdgAAoncAAM1zAADOcwAAoncAAF53AADNcwAAqHcAAM5zAAA2dwAAqHcAADZ3AACmdwAAqHcAAKJ3AADOcwAAqHcAAKZ3AACidwAAAXYAABR2AAASdgAAAXYAAAN2AAACdgAAAXYAABJ2AAADdgAAlHcAAJV3AACNdwAAl3cAALF3AACydwAAl3cAALJ3AACVdwAAl3cAAJV3AACUdwAAnHcAAJh3AACbdwAAnHcAAJt3AACedwAAnHcAAJ53AACfdwAAX3cAAGB3AABZdwAAX3cAAKF3AABgdwAAX3cAAFl3AABadwAAX3cAAKJ3AAChdwAAX3cAAF53AACidwAAX3cAAM1zAABedwAAX3cAAFp3AADNcwAAoHcAAJp3AABgdwAAoHcAAGB3AAChdwAAoHcAAJ53AACbdwAAoHcAAJt3AACadwAAsHcAAK53AAC+dwAAsHcAAL53AACxdwAAwncAALZ3AAC1dwAAwncAAMF3AAC6dwAAjncAAJV3AACzdwAAjncAAI13AACVdwAAjncAAIx3AACNdwAAt3cAAIl3AAC2dwAAuHcAAIN3AACEdwAAuHcAALd3AAC2dwAA+HYAACt3AAD3dgAA+HYAAPd2AADccwAA+HYAANxzAAD5dgAA+HYAAPl2AAAsdwAA+HYAACx3AAArdwAAVncAACp3AABXdwAAVncAAFd3AABjdwAAVncAAGN3AABkdwAAVncAAGR3AABVdwAAKXcAAPZ2AAD3dgAAKXcAAPd2AAAqdwAAKXcAACp3AABWdwAAKXcAAFV3AAD2dgAAKXcAAFZ3AABVdwAA38cAAGXHAABmxwAA3scAAN/HAADgxwAA3scAAN3HAABlxwAA3scAAGXHAADfxwAA63MAAKDBAACacwAA63MAAOxzAACgwQAA63MAAJpzAAC+cwAA63MAAL5zAABQdAAA63MAAFB0AABRdAAA63MAAFF0AADscwAA7XMAAFJ0AAC4cwAA7XMAALhzAADscwAA7XMAAOxzAABSdAAAf3QAAIt0AADaxwAAf3QAANrHAAB2dAAAf3QAAHZ0AAB1dAAA6ccAAFN0AADlxwAA6ccAAFJ0AABTdAAA6ccAANHHAABSdAAA6ccAAOrHAADRxwAAxMcAAO/HAADQxwAAxMcAAMXHAADvxwAAEHcAAA93AACldQAAEHcAAKV1AAARdwAAEHcAAEF3AAAPdwAAEHcAABF3AABCdwAAEHcAAEJ3AABBdwAA5M8AAK91AADFzwAA5M8AAKjFAACvdQAA5M8AAATQAAAj0AAA5M8AAMXPAAAE0AAAAMUAAB/FAADZyQAAAMUAANnJAACoxQAAAMUAAKjFAADkzwAA3MkAAKjFAADZyQAA3MkAANnJAADvwQAA88EAAN90AADywQAA88EAANJ0AADfdAAA88EAALt0AADRdAAA88EAAGTHAAC7dAAA88EAANF0AADSdAAA88EAAGbHAABlxwAA88EAAGXHAABkxwAADncAAK51AAAPdwAADncAAA13AACudQAA2nUAAK91AACudQAA2nUAAMXPAACvdQAA2nUAAOV1AADFzwAAu3cAALp3AADBdwAAfXcAAK13AAB8dwAAPncAAHh3AAB5dwAAPncAAA13AAAOdwAAlMkAAI7JAACPyQAAlMkAAI/JAAAnywAAYckAAGDJAACPyQAAYckAAI7JAACl0AAAYckAAI/JAACOyQAADMgAAMLIAABfyAAAmsoAAJnKAADCyAAAmsoAACPLAAAkywAAascAAO/BAADZyQAAascAAGnHAABoxwAAbsoAAM3JAACRygAAbsoAAI7KAADNyQAAbsoAAJHKAACOygAAFcsAAI7KAACQygAAjcoAANnJAACOygAAjcoAAGrHAADZyQAAjcoAAI7KAABqxwAAxMkAAJHKAADNyQAAxMkAAMPJAACRygAAzskAACDFAADDyQAAzskAACHFAAAgxQAAzskAAM3JAAAhxQAAzskAAMTJAADNyQAAzskAAMPJAADEyQAAQ8UAACDFAABp0AAAQ8UAAMPJAAAgxQAAQ8UAAGnQAACL0AAAQ8UAAIvQAACMyQAAwskAAIzJAACNyQAAwskAAEPFAACMyQAAwskAAMPJAABDxQAAwskAAJHKAADDyQAASM8AAEnPAAAp0AAAKtAAACnQAABJzwAApNAAAI7JAACNyQAApNAAAI3JAACL0AAApNAAAKXQAACOyQAAtskAAI7JAACUyQAAJcsAACbLAACZygAAJcsAAJnKAACaygAAJcsAAJrKAAAkywAANssAACfLAAAmywAANssAACbLAAAlywAA0MkAAI7KAADZyQAA0MkAANnJAAAfxQAA0MkAAM3JAACOygAAJNAAACPQAAAE0AAAjNAAAKXQAACk0AAAjNAAAKTQAACL0AAABnYAAAV2AAANdgAATM8AAC/PAABNzwAATM8AAC7PAAAhdgAATM8AAEvPAAAuzwAATM8AAGrPAABLzwAATM8AACF2AAAidgAATM8AACJ2AAAvzwAAaXcAAGh3AACMdwAAUHcAAGp3AABOdwAATHcAAIl0AACCdAAATHcAAIJ0AABNdwAATHcAAEt3AACJdAAATHcAAE13AABOdwAAIHcAACF3AAAidwAAIHcAAE13AACCdAAAIHcAAIJ0AABxdAAAIHcAABp0AAAhdwAAIHcAAHF0AAAadAAASncAAG53AACddAAASncAAJ10AABLdwAAbXcAAIh3AABudwAAbXcAAG53AABKdwAAbXcAAEp3AABLdwAAh3cAAIZ3AABudwAAh3cAAG53AACIdwAAh3cAAIh3AACJdwAAh3cAAIl3AAC3dwAAinQAAIl0AACcdAAAinQAAIt0AAB/dAAAinQAAIJ0AACJdAAAinQAAIB0AACCdAAAinQAAHV0AACAdAAAinQAAH90AAB1dAAA488AAOV1AADEzwAA488AAMXPAADldQAA488AAATQAADFzwAALdAAACbQAAAn0AAALdAAAFfQAABW0AAACNAAACfQAAAm0AAAB9AAAAJ2AAApzwAAB9AAACnPAAAI0AAAB9AAAAjQAAAm0AAABXcAADZ3AADOcwAABXcAAM5zAADPdgAAr3cAAK53AACwdwAAr3cAALB3AACfdwAAp3cAAKZ3AAA2dwAA/3UAABR2AAABdgAAk3cAAJJ3AACYdwAAk3cAAI93AACSdwAAk3cAAI13AACPdwAAk3cAAJR3AACNdwAAlncAAJh3AACcdwAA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Z3cAAGh3AABpdwAAZ3cAAJF3AABodwAAZ3cAAGZ3AACRdwAAT3cAAFB3AABOdwAAT3cAAE53AABNdwAAT3cAAE13AAAgdwAAT3cAACB3AAAidwAAbHcAAG13AABLdwAAbHcAAEx3AABOdwAAbHcAAEt3AABMdwAAbHcAAE53AABqdwAAa3cAAIh3AABtdwAAa3cAAIp3AACIdwAAa3cAAGx3AABqdwAAa3cAAG13AABsdwAAa3cAAGp3AABpdwAAa3cAAGl3AACKdwAALtAAAC3QAABW0AAALtAAACbQAAAt0AAALtAAAFbQAABV0AAALtAAAFXQAAAv0AAABncAADZ3AAAFdwAAq3cAAK93AACqdwAAq3cAADl3AACsdwAAq3cAAKx3AACudwAAq3cAAK53AACvdwAAo3cAAKF3AACidwAAo3cAAKB3AAChdwAAo3cAAKR3AACgdwAAo3cAAKJ3AACmdwAAo3cAAKZ3AACkdwAApXcAAJ53AACkdwAApXcAAJ93AACedwAApXcAAK93AACfdwAApXcAAKp3AACvdwAApXcAAKd3AACqdwAApXcAAKR3AACndwAAgXcAALl3AAC6dwAAgXcAALp3AACAdwAAa8cAAGrHAACOygAAa8cAAGnHAABqxwAAa8cAAKPHAABpxwAAfscAAKHHAAByxwAAfscAAH/HAACdxwAAoMcAAKbHAACixwAAoMcAAKLHAAChxwAA48cAAOXHAADkxwAA48cAAPbHAADlxwAAp8cAAKXHAACmxwAAp8cAAODHAAClxwAArscAAJzHAACbxwAArscAAJ3HAACcxwAArscAAJ/HAACgxwAA3McAAOTHAADaxwAA3McAANrHAADbxwAA3McAAN3HAADexwAA3McAAJx0AADdxwAA3McAANvHAACcdAAA+ccAAKzHAAD1xwAA8scAANDHAADqxwAA8scAAMPHAADQxwAA8scAAPXHAACsxwAA8scAAMHHAADDxwAA8scAAOrHAAD2xwAA8scAAPbHAAD1xwAApMcAAGfHAABpxwAApMcAAKXHAABnxwAApMcAAGnHAACjxwAApMcAAKPHAACixwAApMcAAKLHAACmxwAApMcAAKbHAAClxwAApHUAAPHBAADywQAApHUAAPLBAAD8dAAApHUAAPDBAADxwQAApHUAAPx0AADedAAApHUAAN50AACVdQAApHUAAJV1AACldQAApHUAAKV1AACvdQAApHUAAO/BAADwwQAApHUAANzJAADvwQAApHUAAK91AACoxQAApHUAAKjFAADcyQAAOHcAAKt3AACqdwAAOHcAADl3AACrdwAABdAAAPZ1AAAG0AAABdAAAMTPAAD2dQAABdAAAOPPAADEzwAABdAAACTQAAAE0AAABdAAAATQAADjzwAA9XUAAPd1AAAAdgAA9XUAAPZ1AAD3dQAA9XUAAAB2AAACdgAA9XUAAAbQAAD2dQAA9XUAAAJ2AAAH0AAA9XUAAAfQAAAG0AAAC3cAADt3AADkdQAAC3cAANt1AAAMdwAAC3cAAOR1AADbdQAAencAAD13AAB5dwAAencAAH13AAB8dwAAOncAADl3AAD3dQAAOncAAPd1AAA7dwAAOncAADt3AAB8dwAAOncAAHx3AACsdwAAOncAAKx3AAA5dwAAvXcAALx3AAC/dwAAvXcAAL93AAC+dwAAvXcAAL53AACtdwAAvXcAAK13AAB9dwAAfncAAHp3AAB5dwAAfncAAH13AAB6dwAAfncAAL13AAB9dwAAfncAALx3AAC9dwAAQHcAAA93AABBdwAAQHcAAD93AAAPdwAAQHcAAEF3AAB1dwAAQHcAAHV3AAB2dwAAd3cAAHh3AAA/dwAAd3cAAIB3AAB4dwAAd3cAAEB3AAB2dwAAd3cAAD93AABAdwAAd3cAAHZ3AACBdwAAd3cAAIF3AACAdwAAgccAAIPHAACcxwAAgccAADHLAACDxwAAv8cAAJnGAADFxwAAsMcAAK/HAACbxwAAsMcAAMHHAACvxwAAIMsAACPLAACDxwAAIMsAADHLAAAjywAAIMsAAIPHAAAxywAAt8kAAMLJAACNyQAAt8kAAI3JAACOyQAAt8kAAI7JAAC2yQAAFMsAABPLAAAtywAAgMcAAJzHAAB/xwAAgMcAAIHHAACcxwAAgMcAABTLAAAtywAASs8AAEnPAABIzwAASs8AAEjPAAArzwAASs8AACvPAAANdgAASs8AAEvPAABpzwAASs8AAGnPAABJzwAASs8AAC7PAABLzwAASs8AAA12AAAhdgAASs8AACF2AAAuzwAAKcsAACjLAAATywAAKcsAALbJAAAoywAAKcsAALfJAAC2yQAAKcsAABHLAADCyQAAKcsAAMLJAAC3yQAAKssAACvLAAAxywAAKssAAC3LAAATywAAKssAABPLAAAoywAAKssAACjLAAA2ywAAKssAADbLAAArywAAjdAAAIzQAABn0AAAjdAAAKbQAACl0AAAjdAAAKXQAACM0AAAjdAAAI7QAACm0AAAUXcAAFB3AABPdwAAUXcAAFJ3AABldwAAUXcAACJ3AABSdwAAUXcAAE93AAAidwAAUXcAAGV3AABmdwAAUXcAAGZ3AABQdwAAJdAAACbQAAAu0AAAJdAAAAbQAAAH0AAAJdAAAAfQAAAm0AAAJdAAAAXQAAAG0AAAJdAAACTQAAAF0AAAJdAAAC/QAAAk0AAAJdAAAC7QAAAv0AAA0HYAAAV3AADPdgAA0HYAAAZ3AAAFdwAA0HYAAM92AAAUdgAA0HYAABR2AAD/dQAA0HYAAP91AAAGdwAAgncAAHV3AACDdwAAgncAAIN3AAC5dwAAgncAALl3AACBdwAAgncAAHZ3AAB1dwAAgncAAIF3AAB2dwAAj8oAAI7KAAAVywAAj8oAAGvHAACOygAAj8oAABXLAABrxwAAcccAAHLHAACjxwAAcccAAKPHAABrxwAAcccAAGvHAAAVywAAcccAABXLAABzxwAAfccAAH7HAAByxwAAfccAAH/HAAB+xwAAfccAAHLHAABxxwAAfccAAHHHAABzxwAAnscAAKDHAAChxwAAnscAAH7HAACdxwAAnscAAKHHAAB+xwAAnscAAJ3HAACuxwAAnscAAK7HAACgxwAA98cAAOPHAADhxwAA98cAAPbHAADjxwAA98cAAPjHAAD5xwAA98cAAPXHAAD2xwAA98cAAPnHAAD1xwAA4scAANzHAADexwAA4scAAN7HAADgxwAA4scAAODHAADhxwAA4scAAOHHAADjxwAA4scAAOPHAADkxwAA4scAAOTHAADcxwAAwscAAKzHAACvxwAAwscAAK/HAADBxwAAwscAAPLHAACsxwAAwscAAMHHAADyxwAAB3cAAP91AAAAdgAAB3cAAAZ3AAD/dQAAN3cAADZ3AAAGdwAAN3cAADh3AACqdwAAN3cAAAZ3AAAHdwAAN3cAAAd3AAA4dwAAN3cAAKd3AAA2dwAAN3cAAKp3AACndwAAPHcAAAx3AAA9dwAAPHcAAAt3AAAMdwAAPHcAAD13AAB6dwAAPHcAADt3AAALdwAAe3cAAHx3AAA7dwAAe3cAAHp3AAB8dwAAe3cAADt3AAA8dwAAe3cAADx3AAB6dwAAf3cAAIB3AAC7dwAAf3cAALt3AAC8dwAAf3cAALx3AAB+dwAAf3cAAHh3AACAdwAAf3cAAHl3AAB4dwAAf3cAAH53AAB5dwAAvscAAMLIAAAMyAAAvscAAAzIAABfyAAAvscAAF/IAACPyAAAvscAAI/IAACZxgAAvscAAJnGAAC/xwAAsccAAL/HAACwxwAAwMcAAMHHAACwxwAAwMcAAMXHAADExwAAwMcAAL/HAADFxwAAwMcAALDHAAC/xwAAwMcAAMTHAADDxwAAwMcAAMPHAADBxwAAfMcAABXLAAAUywAAfMcAAHPHAAAVywAAfMcAAIDHAAB/xwAAfMcAABTLAACAxwAAfMcAAH/HAAB9xwAAfMcAAH3HAABzxwAAEssAABXLAACQygAAEssAABTLAAAVywAAEssAABPLAAAUywAAEssAAJDKAAARywAAEssAACnLAAATywAAEssAABHLAAApywAAZtAAACrQAACO0AAAZtAAACjQAAAq0AAAZtAAAI7QAACN0AAAZtAAAI3QAABn0AAAMMsAADHLAACBxwAAMMsAAIHHAACAxwAAqMcAAKnHAACnxwAAqMcAAKfHAACmxwAAqMcAAJ/HAACuxwAAqMcAAKbHAACgxwAAqMcAAKDHAACfxwAAqscAAPnHAAD4xwAAqscAAKnHAAD5xwAAqscAAPjHAAD3xwAAqscAAPfHAADhxwAAqscAAKfHAACpxwAAqscAAOHHAADgxwAAqscAAODHAACnxwAArccAAJvHAACvxwAArccAAK7HAACbxwAArccAAK/HAACsxwAAq8cAAKzHAAD5xwAAq8cAAPnHAACpxwAAq8cAAK3HAACsxwAAq8cAAK7HAACtxwAAq8cAAKjHAACuxwAAq8cAAKnHAACoxwAACHcAADl3AAA4dwAACHcAADh3AAAHdwAACHcAAAB2AAA5dwAACHcAAAd3AAAAdgAAmscAALHHAACwxwAAmscAAJvHAACDxwAAmscAALDHAACbxwAAmscAAIPHAACaygAAmscAAJrKAACxxwAAsscAAL7HAAC/xwAAsscAAL/HAACxxwAAsscAAMLIAAC+xwAAsscAAJrKAADCyAAAsscAALHHAACaygAAWNAAACjQAABm0AAAWNAAAGfQAABX0AAAWNAAAGbQAABn0AAALMsAACrLAAAxywAALMsAADHLAAAwywAALMsAAC3LAAAqywAALMsAAIDHAAAtywAALMsAADDLAACAxwAALNAAACfQAAAo0AAALNAAACjQAABY0AAALNAAAFjQAABX0AAALNAAAC3QAAAn0AAALNAAAFfQAAAt0AAAVNAAACDFAAAhxQAAVNAAAFXQAAAgxQAA", "Right": "7D4AAHesAADfqAAAwKUAAHCtAADyPgAAZKUAAG2lAAASPwAAEz8AAG2lAAAUPwAAEz8AABI/AABtpQAAZ6UAAGalAAD2pAAAZ6UAAPakAABopQAAZ6UAAG2lAABmpQAAZ6UAAGilAABtpQAAlakAAPI+AABwrQAAlakAAHCtAABtrQAAlakAAG2tAADyPgAAnrAAAN+oAAB3rAAAia0AAIqlAACErQAAiaUAACWpAAAkqQAAiaUAAIStAACKpQAAiaUAAIGpAACErQAA/KgAAPuoAAAlqQAA96QAAPakAABmpQAA96QAAPGkAAD2pAAAY6UAAGSlAAASPwAAZaUAAGalAABtpQAAZaUAAG2lAABkpQAAnj8AABI/AAATPwAAET8AAGKlAABjpQAAET8AAGOlAAASPwAA7aQAAG2lAADxpAAAaaUAAG2lAABopQAA6T4AAOw+AADfqAAA6T4AAN+oAADoPgAA6T4AAOg+AADsPgAA5z4AAOg+AADXrwAA5z4AAJVBAAAUPwAA5z4AANevAACVQQAA5z4AAOw+AADoPgAA8T4AAIqlAADyPgAAh6UAAImlAACKpQAAh6UAAMqlAACJpQAAh6UAAIqlAADxPgAAh6UAAPE+AADwPgAAh6UAAG2lAADKpQAAh6UAABQ/AABtpQAAwaUAAJCpAADApQAAwaUAABapAACQqQAAwaUAAPI+AACKpQAAwaUAAMClAADyPgAAb60AAG2tAABwrQAAb60AAHCtAABzrAAAdawAAPE+AADyPgAAdawAAPA+AADxPgAAh0IAAJVBAADXrwAA4agAAOg+AADfqAAA4agAANevAADoPgAAN7AAAGCrAACPQAAAXasAAI9AAABgqwAA/60AAAGuAAAlqwAA/60AAAKuAAABrgAA+a0AAPitAAABrgAA+a0AAAGuAAACrgAAiLAAAN+oAACesAAAy60AAOKtAAD4rQAA5qQAAMqlAABtpQAA/agAACWpAACJpQAA/agAAPyoAAAlqQAAPrAAAJk/AABCsAAAPrAAAGWlAACZPwAAPrAAABGlAABlpQAAmj8AAJlBAACaQQAAmz8AAJlBAACaPwAAYaUAAGKlAAARPwAA76QAAO2kAADxpAAA8qQAAGmlAABopQAA8qQAAGilAAD2pAAA8qQAAPakAADxpAAA8qQAAPGkAABtpQAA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dagAAHSoAABzqAAAdagAAHOoAADTqAAASKsAAEerAAB5qQAAV6kAAFapAABZqQAAV6kAAFipAAAoqQAAVakAAC6pAABTqQAAeqkAAHupAABZqQAAeqkAAFupAAB5qQAASasAAHmpAABHqwAASasAAHqpAAB5qQAASasAAHupAAB6qQAAfKkAAH2pAABYqQAAfKkAAFmpAAB7qQAAfKkAAFepAABZqQAAfKkAAFipAABXqQAAf6kAAIStAACAqQAA3K0AAIetAAB9qQAA3K0AAH2pAAB8qQAA3K0AAHypAAB7qQAAhq0AAIetAADYrQAAhq0AAH2pAACHrQAA160AAIqlAACJrQAA160AANqtAADtrQAA160AANitAADarQAA7K0AAO2tAADarQAA56QAAOqkAADopAAA56QAAOukAADqpAAA56QAAOakAADrpAAAzaUAAMqlAADmpAAAzaUAAM6lAADKpQAAzaUAAOakAADnpAAAzaUAAOekAADopAAAzaUAAOikAAD8qAAAzaUAAPyoAADOpQAA+agAAPuoAADopAAA+agAAOqkAAAsqQAA+agAAOikAADqpAAAz6UAAM6lAAD9qAAAz6UAAP2oAACJpQAAz6UAAImlAADJpQAAz6UAAMmlAADKpQAAz6UAAMqlAADOpQAATKkAAJ5AAABkqQAATKkAAGSpAABjqQAAg0EAAJ1BAACEQQAAg0EAAIRBAACeQAAAg0EAAJxBAACdQQAA768AAEKwAACZPwAA768AAJk/AABFsAAA768AAEWwAABCsAAAQbAAAEKwAABFsAAANKkAAE2pAABPqQAANKkAAE+pAAAyqQAANKkAADWpAAA2qQAANKkAADapAABNqQAAUakAADKpAABPqQAA+qQAAAelAAD7pAAA+qQAAPekAAD8pAAA+qQAAPykAAAHpQAA+qQAAPikAAD3pAAA+qQAAPmkAAD4pAAA+qQAAPukAAD5pAAACKUAAPukAAAHpQAACKUAAEGwAAA1qQAACKUAAAelAABCsAAACKUAAEKwAABBsAAA/aQAABGlAAAQpQAA/aQAABClAAD8pAAA/aQAAGWlAAARpQAA/aQAAGalAABlpQAA/aQAAP6kAABmpQAA/aQAAPekAAD+pAAA/aQAAPykAAD3pAAAfEEAAJ4/AAB7QQAAfEEAAHtBAACWQQAAfEEAAJ0/AACePwAA7q8AAEWwAACZPwAA7q8AAJk/AACsPwAAGj8AABE/AACdPwAAGj8AAGGlAAARPwAAmD8AAJs/AACaPwAAmD8AAJU/AACbPwAAmD8AAGSlAACVPwAAmD8AAJo/AACZPwAAmD8AAJk/AABlpQAAmD8AAGWlAABkpQAA9qsAAHOsAAD0qwAAb6wAAPirAABurAAACq8AAGNCAAArrwAACq8AACuvAAALrwAACq8AAAmvAAAorwAACq8AAE+uAAAJrwAACq8AAAuvAABPrgAAQ68AACivAAAmrwAACEIAAO5BAADtQQAAWUIAADxCAABYQgAAWUIAACFCAAA8QgAAWUIAAD1CAAAhQgAAWUIAAD9CAAA9QgAAIEIAADtCAABYQgAAIEIAAFhCAAA8QgAAIEIAADxCAAAhQgAA8kEAAAxCAADzQQAA70EAANRBAADuQQAAQUIAAD9CAABbQgAAQUIAAEBCAAA/QgAAQUIAAFtCAAAKrwAAQUIAAEOvAAAmrwAAQUIAACivAABDrwAAQUIAAAqvAAAorwAADUIAAPNBAAAMQgAAQkIAAEFCAAAmrwAAQkIAAEBCAABBQgAAukEAALtBAACfQQAAukEAAJ9BAACeQQAAO6gAAN+pAAD7pwAAO6gAAPunAAC8QQAA9LAAAPmtAADGsAAA87AAAP6tAADfqQAA87AAAMawAAD+rQAAJrEAAJGwAAAlsQAAn0AAAGSpAACeQAAAn0AAAJJAAABkqQAAn0AAAJ5AAACSQAAAuUEAAJ5BAAC4QQAAuUEAALhBAADTQQAAuUEAANNBAADUQQAAuUEAALpBAACeQQAAgEEAAJpBAACbQQAAgEEAAO6vAACsPwAAgEEAAJo/AACaQQAAgEEAAKw/AACaPwAAgUEAAIBBAACbQQAAALEAAG6sAAD5qwAAALEAAPmrAAABsQAAI7EAAISwAACCsAAAlK0AAHetAAB4rQAAlK0AAO2tAADsrQAAlK0AAJWtAAB3rQAAlK0AAOytAACVrQAAC64AAO2tAACUrQAAC64AAJStAAB4rQAAcqkAAHCpAABxqQAAcqkAAGOpAABwqQAAcqkAAHGpAABzqQAAdakAAHOpAAAeqwAAdakAAB+rAAB2qQAAdakAAB6rAAAdqwAAdakAAB2rAAAfqwAAX6kAAHapAABeqQAAX6kAAHWpAAB2qQAAUKsAAFGrAADirQAAUKsAAEGrAABRqwAAFqsAABmrAAAXqwAAFqsAABqrAAAZqwAAFqsAABSrAAAaqwAAFqsAABerAAARqwAAFqsAABGrAAASqwAAFqsAABKrAAAUqwAAHKsAAB2rAAAbqwAAHKsAABurAAAUqwAAHKsAABSrAAAVqwAAI6sAAByrAAAVqwAAkakAAJCpAACPqQAAkakAAI+pAAByrQAAkakAAHKtAACQqQAA9qkAAI6wAACPsAAA9qkAAHWoAADTqAAA9qkAAPepAAB1qAAAhbAAAIywAACGsAAA0qgAANOoAABErgAA0qgAAESuAABDrgAA0qgAAOuoAADsqAAA0qgAAOyoAADtqAAAWqkAAFmpAABWqQAAWqkAAHqpAABZqQAAWqkAAFupAAB6qQAAeKkAAHmpAABbqQAAeKkAAEirAAB5qQAAeKkAAFypAABdqQAAeKkAAFupAABcqQAAK6kAAC6pAABVqQAAK6kAACypAAAtqQAAK6kAAC2pAAAuqQAAKakAACipAABYqQAA260AAIetAADcrQAA260AAEyrAADdrQAAha0AAIStAAB/qQAAfqkAAH2pAACGrQAAfqkAAIWtAAB/qQAAfqkAAIatAACFrQAAfqkAAFipAAB9qQAAfqkAACmpAABYqQAA2a0AANqtAADYrQAA2a0AANitAACHrQAA2a0AANutAADdrQAA2a0AAIetAADbrQAAiK0AANetAACJrQAAiK0AANitAADXrQAAiK0AAImtAACErQAAiK0AAIStAACFrQAAiK0AAIatAADYrQAAiK0AAIWtAACGrQAA5a0AAJWtAADsrQAA3q0AAOytAADarQAA3q0AANmtAADdrQAA3q0AANqtAADZrQAA3q0AAOWtAADsrQAAJ6kAAPuoAAD5qAAAJ6kAACipAAApqQAA+qgAACipAAAnqQAA+qgAACepAAD5qAAA+qgAAPmoAAAsqQAA+qgAACypAAArqQAAYqkAAEypAABjqQAAYqkAAGOpAAByqQAAYqkAAE6pAABNqQAAYqkAAE2pAABMqQAAqEAAAEGwAABFsAAAqEAAAEWwAACBQQAAqEAAAIFBAACbQQAAqEAAAJtBAACcQQAAqEAAAJxBAACDQQAAqEAAAINBAACeQAAAqEAAADWpAABBsAAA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"};
  const dec = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Uint32Array(u.buffer); };
  const calca = rig => {
    if (rig._tenis !== undefined || rig._velho || rig._fx) return; rig._tenis = null;
    const m = window.__corpoDe(rig); if (!m || !m.geometry || m.geometry.attributes.position.count !== 53514) return;
    const G0 = m.geometry, I = [];
    for (const k of ['Left', 'Right']) for (const i of dec(HULL[k])) I.push(i);
    /* geometria própria só com os vértices da casca, com normais lisas da própria casca e 1,5 mm para fora do pé */
    const mapa = new Map(), U = []; for (const i of I) if (!mapa.has(i)) { mapa.set(i, U.length); U.push(i); }
    const G = new G0.constructor(), BA = G0.index.constructor;
    for (const k in G0.attributes) { const a = G0.attributes[k], n = a.itemSize, f = new Float32Array(U.length * n);
      U.forEach((i, j) => { for (let c = 0; c < n; c++) f[j * n + c] = a.getComponent(i, c); }); G.setAttribute(k, new BA(f, n)); }
    G.setIndex(I.map(i => mapa.get(i))); G.computeVertexNormals();
    { const P = G.attributes.position, N = G.attributes.normal, d = .0017 / Math.max(m.scale.x, 1e-6); for (let j = 0; j < P.count; j++) P.setXYZ(j, P.getX(j) + N.getX(j) * d, P.getY(j) + N.getY(j) * d, P.getZ(j) + N.getZ(j) * d); }
    G.computeBoundingSphere(); G.computeBoundingBox();
    const S = new m.constructor(G, m.material); S.name = 'tenis'; S.frustumCulled = false; S.castShadow = m.castShadow; S.receiveShadow = m.receiveShadow;
    S.bind(m.skeleton, m.bindMatrix); S.position.copy(m.position); S.quaternion.copy(m.quaternion); S.scale.copy(m.scale);
    S.layers.mask = m.layers.mask; S.renderOrder = m.renderOrder; S.userData.tenis = 1; S.raycast = () => {};
    m.parent.add(S); rig._tenis = S;
  };
  const _p = W.prototype.pose;
  W.prototype.pose = function (e) { const r = _p.call(this, e);
    /* inclinação lateral do pescoço (ex.: cabeça deitada sobre o braço) */
    if (e && e.neckRoll) { this.rotW(this.B.Neck, Di(this.boneVec('Spine2', p(0, 0, 1)), e.neckRoll)); this.root.updateMatrixWorld(true); }
    if (this._tenis === undefined) calca(this); if (this._tenis) this._tenis.visible = window.__corpoDe(this).visible; return r; };
}

/* ---------- agachamento pendular: as mãos fecham nas pegadas ao lado das almofadas ----------
   Antes a mão ficava por cima da almofada, com o punho dobrado para trás. Agora agarra a pegada (barra curta, horizontal)
   por cima e pela frente, palma voltada para o corpo, cotovelo para baixo e um pouco para fora. Tudo gira junto com o encosto. */
window.__PEND = { x: .27, f: [0, 1, -.1], pa: [0, -.1, -1], e: [.4, -1, .6], r: .05 };
__maosEm('agachamento-pendular', null, (n, rig) => {
  if (!n.sw || !n.gripL) return null; n.sw.updateMatrixWorld(true);
  const C = window.__PEND, Q = n.sw.getWorldQuaternion(n.sw.quaternion.clone()), d = (a, u) => p(a[0] * u, a[1], a[2]).applyQuaternion(Q).normalize(), H = {};
  for (const [h, u] of [['Left', 1], ['Right', -1]]) { const g = n.gripL[h]; if (!g) return null;
    const w = n.sw.localToWorld(p(u * C.x, g.y, g.z));
    H[h] = { grip: rig.toLocal(w), fingers: d(C.f, u), palm: d(C.pa, u), pole: d(C.e, u), gripReach: C.r, curl: 1 }; }
  return H; });

/* ---------- extensão de glúteo na máquina: antebraços apoiados na almofada, mãos fechadas na borda da frente ----------
   Antes as mãos ficavam 20 cm acima da almofada, soltas no ar. Agora a mão segura a borda da frente da almofada
   (sobre a superfície, palma para baixo) e o cotovelo desce na direção do apoio. */
window.__GM = window.__GM || { x: .15, y: .072, z: .13, f: [0, 0, 1], pa: [0, -1, 0], e: [.25, -1, -.6], r: .055, c: .55 };
{
  const achaAlmofada = n => { if (n._almof !== undefined) return n._almof; n._almof = null;
    n.scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'RoundedBoxGeometry' && o.geometry.parameters.depth === .45 && o.geometry.parameters.width === .4) n._almof = o; }); return n._almof; };
  __maosEm('gluteo-maquina', null, (n, rig) => {
    const A = achaAlmofada(n); if (!A) return null; A.updateMatrixWorld(true);
    const C = window.__GM, Q = A.getWorldQuaternion(A.quaternion.clone()), d = (a, u) => p(a[0] * u, a[1], a[2]).applyQuaternion(Q).normalize(), H = {};
    for (const [h, u] of [['Left', 1], ['Right', -1]]) H[h] = { grip: rig.toLocal(A.localToWorld(p(u * C.x, C.y, C.z))), fingers: d(C.f, u), palm: d(C.pa, u), pole: d(C.e, u), gripReach: C.r, curl: C.c };
    return H; });
}
/* plataforma do pé: fica sob a sola (antes ficava perpendicular à canela e atravessava o pé) */
{
  const ex = CE['gluteo-maquina'];
  if (ex && !ex._plat) { ex._plat = 1; const pose0 = ex.pose;
    ex.pose = function (n, e) { const r = pose0.call(this, n, e), rig = n.rigs[0], body = window.__corpoDe(rig); if (!body || !n.plat) return r;
      if (!n._pe) n._pe = window.__candidatos(rig, [/LeftFoot|LeftToe/], 9);
      rig.root.updateMatrixWorld(true); body.skeleton.update();
      const an = rig.toWorld(rig.legs.Left.ank.clone()), kn = rig.toWorld(rig.legs.Left.kn.clone()), toe = rig.B.LeftToeBase.getWorldPosition(p(0, 0, 0));
      const f = toe.clone().sub(an).normalize(), u = an.clone().sub(kn).normalize(); const ns = u.clone().addScaledVector(f, -u.dot(f)).normalize();
      let s = -9, f0 = 9, f1 = -9; const v = p(0, 0, 0);
      for (const i of n._pe) { body.getVertexPosition(i, v); v.applyMatrix4(body.matrixWorld).sub(an); s = Math.max(s, v.dot(ns)); const t = v.dot(f); f0 = Math.min(f0, t); f1 = Math.max(f1, t); }
      const P = n.plat; P.position.copy(an).addScaledVector(ns, s + .0215).addScaledVector(f, (f0 + f1) / 2);
      const x = p(0, 0, 0).crossVectors(ns, f).normalize(), M = new (P.matrix.constructor)().makeBasis(x, ns, f); P.quaternion.setFromRotationMatrix(M);
      P.scale.set(1, 1, Math.max(1, (f1 - f0 + .04) / .3));
      Kl(n.lev, P.position.clone().addScaledVector(ns, .03), rig.toWorld(p(.25, .72, -.05)));
      return r; };
  }
}

/* ---------- extensão de glúteo na polia com banco: polia à frente, na altura do banco e por fora da perna que trabalha ----------
   Com a polia no chão, bem na linha da perna, o cabo atravessava o quadril e o tronco no alto do coice.
   Na altura do banco e um pouco por fora, o cabo corre ao lado do corpo, sem passar por dentro dele. */
window.__GCP = window.__GCP || { x: .5, y: .45, z: 1.05 };
{
  const ex = CE['gluteo-coice-polia-banco'];
  if (ex && !ex._pol) { ex._pol = 1; const setup0 = ex.setup;
    ex.setup = async function (n) { const antes = new Set(n.scene.children); await setup0.call(this, n);
      for (const o of n.scene.children) if (!antes.has(o) && o.userData && o.userData.pulleyLocal) o.visible = false;
      const C = window.__GCP; n.pul = Oi(n.scene, { x: C.x, z: C.z, y: C.y, rotY: Math.PI }); };
  }
}

/* ---------- coice diagonal no cabo: a perna começa cruzada por trás da perna de apoio e "descruza" ----------
   Começo: quadril levemente estendido e aduzido, o pé da caneleira atrás do tornozelo de apoio.
   Ida: estende e abduz o quadril em diagonal (para trás e para fora), girando a ponta do pé para fora.
   A polia fica baixa, do lado da perna de apoio (o aparelho à direita, a mão de apoio na coluna dele): o cabo puxa a perna de volta
   para trás da outra e passa por trás do calcanhar de apoio, sem atravessar a perna. */
window.__CD = window.__CD || { ad0: 15, ex0: 12, ab1: 30, ex1: 34, ro0: -4, ro1: 38, tx: -.8, tz: .04, kn: 10, hz: 0 };
{
  const ex = CE['coice-diagonal-cabo'];
  if (ex && !ex._cd) { ex._cd = 1; const setup0 = ex.setup;
    ex.setup = async function (n) { await setup0.call(this, n); const C = window.__CD;
      n.tower.rotation.y = Math.PI / 2; n.tower.position.set(C.tx, 0, C.tz); n.tower.updateMatrixWorld(true); };
    ex.pose = function (n, e) {
      const C = window.__CD, i = n.rigs[0], k = N(0, 1, e.s), o = ge(i, v(4), v(12)).add(p(-.03, 0, 0)), a = v(24);
      const ab = v(z(-C.ad0, C.ab1, k)), ext = v(z(C.ex0, C.ex1, k)), ro = v(z(C.ro0, C.ro1, k));
      const l = o.clone().add(p(.082, 0, 0)), c = QL(i, C.kn);
      const d = p(Math.sin(ab), -Math.cos(ab) * Math.cos(ext), -Math.cos(ab) * Math.sin(ext)).normalize();
      const h = l.clone().add(d.multiplyScalar(c)), u = i.toLocal(n.tower.localToWorld(n.tower.userData.handleLocal.clone()));
      const pole = p(Math.sin(ro) * .6, -.35, Math.cos(ro)).normalize();
      i.pose({ pelvis: { pos: o, pitch: a * .8, yaw: -ab * .12 }, spine: [a * .07, a * .07, a * .06], neck: -a * .4, head: -a * .2,
        feet: { Left: { ankle: h, fwd: p(Math.sin(ro), 0, Math.cos(ro)), pitch: ext * .9 + .15, pole },
                Right: { ankle: p(-.12, i.ankleY, .04), fwd: p(-.12, 0, 1) } },
        hands: rr => ({ Right: { grip: i.toLocal(n.tower.localToWorld(p(C.hz, 1.1, .12))), fingers: p(0, -.2, -1), palm: p(-1, -.3, 0), pole: p(-.2, -1, .3), gripReach: .055 },
                        Left: window.__naCintura(rr, 'Left') || { grip: rr.P('LeftArm').add(p(.07, -.6, .03)), fingers: p(.05, -1, .1), palm: p(-1, 0, 0), pole: p(.3, 0, -1), gripReach: .07, curl: .22 } }) });
      const f = i.toWorld(i.legs.Left.ank);
      n.cuff.position.copy(f); n.cuff.quaternion.setFromUnitVectors(p(0, 0, 1), i.dirToWorld(i.legs.Left.ank.clone().sub(i.legs.Left.kn).normalize()));
      n.tower.userData.setCable(n.scene, n.tower.localToWorld(n.tower.userData.pulleyLocal.clone()), f);
      const t = N(.4, 1, e.s); i.update({ 'glute:L': .34 + .6 * t, 'gmed:L': .34 + .58 * t, 'gmin:L': .32 + .42 * t, 'ham:L': .3 + .2 * t, 'gmed:R': .62, 'quad:R': .42, erect: .36, abs: .36, forearm: .34 });
    };
    if (ex.phases) {
      ex.phases[0].t = 'Tornozeleira na <b>polia baixa</b>, com o aparelho do lado da <b>perna de apoio</b> e a mão desse lado na coluna. A perna da caneleira começa <b>cruzada por trás</b> da outra.';
      ex.phases[1].t = '<b>Descruze</b> levando a perna para trás e para fora, em diagonal, e gire a <b>ponta do pé para fora</b> no caminho.';
      ex.phases[2].t = 'No fim, o quadril está <b>estendido e abduzido</b>: recruta as fibras superiores do glúteo máximo e o glúteo médio.';
      ex.phases[3].t = 'Volte devagar pela mesma diagonal até cruzar de novo <b>por trás</b>, sem rodar o tronco nem arquear a lombar.';
    }
  }
}

/* ---------- hack reverso (agachamento hack invertido) na máquina ARTICULADA ----------
   Como se faz: de frente para o aparelho, peito no apoio, ombros encaixados sob as almofadas, mãos nas pegadas; pés mais
   para trás na plataforma; o quadril vai para trás e o tronco inclina junto (mais flexão de quadril, mais glúteo) até as
   coxas ficarem paralelas ao chão.
   Máquina: eixo baixo, à frente da plataforma; dois braços (alavanca) sobem do eixo até o conjunto de apoio (peito +
   ombros), onde ficam as pegadas e os pinos de anilha. O conjunto gira em volta do eixo e, ao descer, vai para baixo e para trás (como
   o trenó de um hack): a cada quadro o corpo é resolvido para os ombros ficarem exatamente sobre o arco da alavanca. */
window.__HR = window.__HR || { sh0: 6, sh1: 28, a0: 22, a1: 44, fz: .1, piv: [0, -.45, -1.15] };
{
  const ex = CE['hack-reverso'];
  if (ex && !ex._hr) { ex._hr = 1;
    ex.setup = async function (n) {
      const rig = new W(n.scene, n.gltf); n.rigs.push(rig); V(n.scene, 1.6, 2.4, 0, -.3);
      n.chest = gt(rig, 'Spine2', p(0, 1.3, .19)); n.ombro = gt(rig, 'Spine2', p(0, 1.47, 0));
      const fr = A0.frame(), pad = A0.pad(), ac = A0.acc(), G = new Ae();
      /* base e plataforma (levemente inclinada, calcanhar mais baixo) */
      const base = fn(.9, .05, 1.9, fr); base.position.set(0, .025, -.35); G.add(base);
      const pl = fn(.72, .05, .55, fr); pl.position.set(0, .075, .12); pl.rotation.x = -v(6); G.add(pl);
      const pis = fn(.7, .012, .5, pad); pis.position.set(0, .104, .12); pis.rotation.x = -v(6); G.add(pis);
      n._hrG = G; n.scene.add(ir(G));
      /* conjunto móvel: braços + apoio de peito + almofadas de ombro + pegadas + pinos de anilha */
      const M = new Ae(); n._hrM = M;
      const peito = fn(.34, .3, .075, pad); peito.position.set(0, .03, .045); M.add(peito);
      const costa = fn(.35, .31, .012, ac); costa.position.set(0, .03, .088); M.add(costa);
      for (const u of [1, -1]) { const o = fn(.12, .07, .25, pad); o.position.set(u * .15, .2, -.075); M.add(o); }
      const trav = fn(.78, .05, .05, fr); trav.position.set(0, .08, .14); M.add(trav);
      const trav2 = fn(.78, .05, .05, fr); trav2.position.set(0, -.13, .19); M.add(trav2);
      n._hrPeg = [];
      for (const u of [1, -1]) { const c = fn(.05, .27, .05, fr); c.position.set(u * .37, -.03, .16); M.add(c);
        const h = Xg(.016, .16, fr); h.rotation.x = Math.PI / 2; h.position.set(u * .26, -.12, .07); M.add(h);
        const g = Xg(.019, .1, pad); g.rotation.x = Math.PI / 2; g.position.set(u * .26, -.12, .05); M.add(g); n._hrPeg.push(g);
        const sp = fn(.11, .03, .05, fr); sp.position.set(u * .31, -.12, .12); M.add(sp);
        const pino = Xg(.025, .2, fr); pino.rotation.z = Math.PI / 2; pino.position.set(u * .49, -.07, .14); M.add(pino);
        const an = Xg(.2, .045, pad); an.rotation.z = Math.PI / 2; an.position.set(u * .47, -.07, .14); M.add(an);
        const cu = Xg(.045, .05, ac); cu.rotation.z = Math.PI / 2; cu.position.set(u * .47, -.07, .14); M.add(cu); }
      n.scene.add(ir(M));
      n._hrBr = [1, -1].map(u => { const b = Fo(.03, 1, fr); n.scene.add(ir(b)); return b; });
      n._hrTo = null; n._hrL = null;
    };
    ex.pose = function (n, e) {
      const C = window.__HR, t = n.rigs[0], d = pe(e.s), sh = v(z(C.sh0, C.sh1, d)), al = v(z(C.a0, C.a1, d)), zf = C.fz;
      const ay = .11 + t.ankleY - (zf - .12) * Math.tan(v(6));
      const feet = { Left: { ankle: p(-.16, ay, zf), fwd: p(-.2, 0, -1), pitch: v(6), pole: p(-.3, .3, -1) }, Right: { ankle: p(.16, ay, zf), fwd: p(.2, 0, -1), pitch: v(6), pole: p(.3, .3, -1) } };
      const pelDe = th => p(0, ay + t.Lsh * Math.cos(sh) + t.Lth * Math.cos(th), zf - t.Lsh * Math.sin(sh) + t.Lth * Math.sin(th));
      const peg = (r) => { const H = {}; for (const [h, u] of [['Left', -1], ['Right', 1]]) { const g = n._hrPeg[u > 0 ? 0 : 1]; const w = g.getWorldPosition(p(0, 0, 0));
          H[h] = { grip: r.toLocal(w), fingers: p(-u * .15, -1, .15).normalize(), palm: p(-u, 0, -.2).normalize(), pole: p(u * .35, -1, .35).normalize(), gripReach: .055, curl: 1 }; } return H; };
      const spec = (pel, hands) => ({ pelvis: { pos: pel, yaw: Math.PI, pitch: al * .85 }, spine: [al * .05, al * .05, al * .05], neck: -al * .5, head: -al * .1, feet,
        shoulders: { Left: { elev: .08 }, Right: { elev: .08 } }, hands });
      /* deslocamento ombro/peito em relação ao quadril para esta inclinação do tronco */
      const P0 = p(0, 1, 0); t.pose(spec(P0)); const dS = t.toWorld(n.ombro()).sub(t.toWorld(P0.clone())), dC = t.toWorld(n.chest()).sub(t.toWorld(P0.clone()));
      const pv = p(...C.piv);
      if (n._hrL == null) { /* comprimento da alavanca: definido na posição de pé (coxa quase vertical) */
        const S0 = t.toWorld(pelDe(v(-4))).add(dS); n._hrPv = S0.clone().add(pv); n._hrL = S0.distanceTo(n._hrPv); }
      const PV = n._hrPv, L = n._hrL;
      const f = th => t.toWorld(pelDe(th)).add(dS).distanceTo(PV) - L;
      /* o quadril vai para trás (coxa inclina) até os ombros voltarem ao arco da alavanca */
      /* primeira raiz de f subindo a coxa (grade + bisseção); sem raiz, o ponto mais próximo do arco */
      let th = null, best = [1e9, 0]; for (let k = 0, x0 = -.6, f0 = f(x0); k < 80; k++) { const x1 = -.6 + (k + 1) * 2.2 / 80, f1 = f(x1); if (Math.abs(f1) < best[0]) best = [Math.abs(f1), x1];
        if (th == null && f0 <= 0 && f1 > 0) { let lo = x0, hi = x1; for (let j = 0; j < 30; j++) { const m = (lo + hi) / 2; f(m) <= 0 ? lo = m : hi = m; } th = (lo + hi) / 2; } x0 = x1; f0 = f1; }
      if (th == null) th = best[1]; const pel = pelDe(th); n._hrTh = th; n._hrF = [f(-.6), f(.8), f(1.6), f(th)];
      /* conjunto móvel: no peito, com a inclinação do tronco */
      const Cw = t.toWorld(pel.clone()).add(dC), up = p(0, Math.cos(al), -Math.sin(al));
      const M = n._hrM; M.position.copy(Cw); M.quaternion.setFromUnitVectors(p(0, 1, 0), up).premultiply(new (M.quaternion.constructor)().setFromAxisAngle(p(0, 1, 0), Math.PI));
      M.quaternion.setFromEuler(new (M.rotation.constructor)(al, Math.PI, 0, 'YXZ')); M.updateMatrixWorld(true);
      /* braços da alavanca: do eixo até as pontas da travessa */
      [1, -1].forEach((u, k) => Kl(n._hrBr[k], PV.clone().add(p(u * .39, 0, 0)), M.localToWorld(p(u * .39, .08, .14))));
      if (!n._hrTo) { /* suporte do eixo, baixo e à frente */
        const fr = A0.frame(), T = new Ae();
        for (const u of [1, -1]) { const c = fn(.07, PV.y + .06, .14, fr); c.position.set(u * .46, (PV.y + .06) / 2, PV.z); T.add(c);
          const c2 = Fo(.03, 1, fr); Kl(c2, p(u * .46, 0, PV.z - .4), PV.clone().add(p(u * .46, 0, 0))); T.add(c2);
          const c3 = Fo(.03, 1, fr); Kl(c3, p(u * .46, 0, PV.z + .4), PV.clone().add(p(u * .46, 0, 0))); T.add(c3); }
        const ei = Xg(.045, 1.0, fr); ei.rotation.z = Math.PI / 2; ei.position.copy(PV); T.add(ei);
        const tr = fn(.95, .05, .05, fr); tr.position.set(0, .025, PV.z); T.add(tr);
        n.scene.add(ir(T)); n._hrTo = T; }
      t.pose(spec(pel, peg));
      t.update({ glute: .38 + .6 * Math.pow(e.s, 1.2), quad: .36 + .48 * e.s, ham: .34 + .22 * e.s, add: .32 + .35 * e.s, erect: .36, calf: .32, trapS: .36, forearm: .36 });
    };
    ex.camera = [[0, { az: 55, el: 12, dist: 5.2, ty: .9, tz: -.35 }], [3.2, { az: 75, el: 10, dist: 4.8, ty: .85, tz: -.35 }], [12, { az: 95, el: 10, dist: 4.8, ty: .85, tz: -.35 }], [18.5, { az: 55, el: 12, dist: 5.2, ty: .9, tz: -.35 }]];
  }
}

/* ---------- remada cavalinho: anilhas menores (as de 20 kg entravam no peito no fim da puxada) ---------- */
{
  const ex = CE['remada-cavalinho'];
  if (ex && !ex._an) { ex._an = 1; const setup0 = ex.setup;
    ex.setup = async function (n) { await setup0.call(this, n);
      if (n.t) n.t.children.forEach(g => { if (g.isGroup && g.children.some(m => m.geometry && m.geometry.type === 'TorusGeometry')) g.scale.set(.68, 1, .68); });
      const alvo0 = n.target; window.__RC = window.__RC || [0, -.02, .08]; n.target = () => alvo0().add(p(...window.__RC)); };   /* a puxada termina com as anilhas encostando no peito, sem entrar */
  }
}

/* ---------- cadeiras abdutora e adutora: almofada encostada no joelho, do lado certo ----------
   Abdutora: almofada por fora do joelho, sem folga. Adutora: almofada por DENTRO do joelho (no original ficava por fora,
   como na abdutora, e as pernas não tinham onde empurrar). A peça que liga a almofada ao braço da máquina fica do lado de
   fora da almofada (antes atravessava a perna). */
{
  const ajusta = (slug, dentro) => { const ex = CE[slug]; if (!ex || ex._alm) return; ex._alm = 1; const setup0 = ex.setup;
    ex.setup = async function (n) { await setup0.call(this, n); const M = n.mach; if (!M || !M.userData.arms) return; const Lth = n.rigs[0].Lth || .42;
      M.userData.arms.forEach((b, k) => { const m = k ? -1 : 1, s = dentro ? -1 : 1;
        const pad = b.children.find(o => o.geometry && o.geometry.type === 'CylinderGeometry' && Math.abs(o.geometry.parameters.radiusTop - .06) < 1e-3);
        const con = b.children.find(o => o.geometry && o.geometry.parameters && Math.abs((o.geometry.parameters.width || 0) - .04) < 1e-3 && Math.abs((o.geometry.parameters.height || 0) - .12) < 1e-3);
        if (!pad) return; pad.position.x = m * (-.018 + s * (dentro ? .122 : .15)); pad.position.z = Lth - .03;
        if (con) { con.position.x = pad.position.x + m * s * .06; con.position.z = pad.position.z; } }); };
  };
  /* a cada quadro, a almofada encosta no joelho de verdade (por fora na abdutora, por dentro na adutora) e o apoio do pé
     fica sob o pé: o braço da máquina gira num eixo diferente do quadril, então a posição é medida na própria pele */
  const regula = (slug, dentro) => { const ex = CE[slug]; if (!ex || ex._reg) return; ex._reg = 1; const pose0 = ex.pose;
    ex.pose = function (n, e) { const r0 = pose0.call(this, n, e); if (!n.mach || !n.mach.userData.arms) return r0;
      const rig = n.rigs[0], body = window.__corpoDe(rig); rig.root.updateMatrixWorld(true); body.skeleton.update(); n.mach.updateMatrixWorld(true);
      if (!n._pernas) n._pernas = { Left: window.__candidatos(rig, [/LeftUpLeg/, /LeftLeg/], 9), Right: window.__candidatos(rig, [/RightUpLeg/, /RightLeg/], 9) };
      const v = p(0, 0, 0);
      n.mach.userData.arms.forEach((b, k) => { const m = k ? -1 : 1, sg = dentro ? -1 : 1, lado = k ? 'Right' : 'Left';
        const ch = b.children, pad = ch.find(o => o.geometry && o.geometry.type === 'CylinderGeometry' && Math.abs(o.geometry.parameters.radiusTop - .06) < 1e-3); if (!pad) return;
        const con = ch.find(o => o.geometry && o.geometry.parameters && Math.abs((o.geometry.parameters.width || 0) - .04) < 1e-3 && Math.abs((o.geometry.parameters.height || 0) - .12) < 1e-3);
        const pe = ch.find(o => o.geometry && o.geometry.parameters && Math.abs((o.geometry.parameters.width || 0) - .12) < 1e-3 && Math.abs((o.geometry.parameters.depth || 0) - .18) < 1e-3);
        const po = ch.find(o => o.geometry && o.geometry.parameters && Math.abs((o.geometry.parameters.height || 0) - .36) < 1e-3);
        const kn = b.worldToLocal(rig.toWorld(rig.legs[lado].kn.clone())), an = b.worldToLocal(rig.toWorld(rig.legs[lado].ank.clone()));
        /* a almofada vai para o lado de fora (ou de dentro) da coxa, na perpendicular da coxa no plano horizontal, à altura do joelho */
        const hp = b.worldToLocal(rig.toWorld(rig.legs[lado].hp.clone())), th = kn.clone().sub(hp); th.y = 0; th.normalize();
        const nr = p(th.z, 0, -th.x); if (Math.sign(nr.x) !== m * sg) nr.negate();
        const py = Math.min(.2, Math.max(.08, kn.y - .05)), c0 = kn.clone().addScaledVector(th, -.03); c0.y = py;
        let ext = null; for (const i of n._pernas[lado]) { body.getVertexPosition(i, v); v.applyMatrix4(body.matrixWorld); const l = b.worldToLocal(v).sub(c0);
          if (Math.abs(l.y) < .08 && Math.abs(l.dot(th)) < .05) { const x = l.dot(nr); if (ext == null || x > ext) ext = x; } }
        if (ext != null) { pad.position.copy(c0).addScaledVector(nr, ext + .061); }
        if (con) { con.position.copy(pad.position).addScaledVector(nr, .055); con.position.y = pad.position.y - .08; }
        if (pe) { pe.position.x = an.x; pe.position.z = an.z + .05; }
        if (po && pe) { po.position.x = pe.position.x + m * .08; po.position.z = pe.position.z; }
        /* a viga do braço da máquina passa por baixo da perna (antes atravessava a panturrilha ~3 cm) */
        const vg = ch.find(o => o.geometry && o.geometry.parameters && Math.abs((o.geometry.parameters.depth || 0) - .42) < 1e-3);
        if (vg) { if (vg.userData.y0 === undefined) vg.userData.y0 = vg.position.y; let mn = 9;
          for (const i of n._pernas[lado]) { body.getVertexPosition(i, v); v.applyMatrix4(body.matrixWorld); const l = b.worldToLocal(v); if (Math.abs(l.x - vg.position.x) < .045 && Math.abs(l.z - vg.position.z) < .21 && l.y < mn) mn = l.y; }
          vg.position.y = Math.min(vg.userData.y0, mn - .03); if (con) con.position.y = Math.min(con.position.y, vg.position.y + .06); } });
      n.mach.updateMatrixWorld(true); return r0; };
  };
  ['abdutora-frente', 'abdutora-reclinado', 'abdutora-bem-reclinado'].forEach(s => regula(s, false)); regula('cadeira-adutora', true);
  ajusta('abdutora-frente', false); ajusta('abdutora-reclinado', false); ajusta('abdutora-bem-reclinado', false); ajusta('cadeira-adutora', true);
}

/* ---------- bancos declinados: rolo das pernas na dobra do joelho, sem entrar na panturrilha ----------
   As pernas ficam paradas nesses exercícios: na primeira pose, o rolo desce pela bissetriz da dobra do joelho até
   o primeiro ponto em que cabe sem tocar coxa nem panturrilha. */
{
  const rolo = slug => { const ex = CE[slug]; if (!ex || ex._rolo) return; ex._rolo = 1; const pose0 = ex.pose;
    ex.pose = function (n, e) { const r0 = pose0.call(this, n, e); if (n._roloOk) return r0; n._roloOk = 1;
      const rig = n.rigs[0], body = window.__corpoDe(rig); let R = null;
      n.scene.traverse(o => { if (!R && o.isMesh && o.geometry && o.geometry.type === 'CylinderGeometry') { const q = o.geometry.parameters; if (Math.abs(q.radiusTop - .05) < 1e-3 && Math.abs(q.height - .46) < 1e-3) R = o; } });
      if (!R || !body) return r0; rig.root.updateMatrixWorld(true); body.skeleton.update();
      const W = o => rig.toWorld(o.clone()), kn = W(rig.legs.Left.kn), hp = W(rig.legs.Left.hp), an = W(rig.legs.Left.ank); kn.x = hp.x = an.x = 0;
      const b = hp.clone().sub(kn).normalize().add(an.clone().sub(kn).normalize()).normalize();
      const cand = window.__candidatos(rig, [/UpLeg/, /Leg$/], 9), v = p(0, 0, 0), P = [];
      for (const i of cand) { body.getVertexPosition(i, v); v.applyMatrix4(body.matrixWorld); if (Math.abs(v.x) < .25) P.push(v.y, v.z); }
      const c0 = R.getWorldPosition(p(0, 0, 0)), r = .052;
      for (let t = .04; t < .45; t += .004) { const y = kn.y + b.y * t, z = kn.z + b.z * t; let ok = true;
        for (let k = 0; k < P.length; k += 2) if ((P[k] - y) ** 2 + (P[k + 1] - z) ** 2 < r * r) { ok = false; break; }
        if (ok) { const d = p(0, y - c0.y, z - c0.z); R.position.add(R.parent.worldToLocal(c0.clone().add(d)).sub(R.parent.worldToLocal(c0.clone()))); break; } }
      return r0; };
  };
  ['abdominal-declinado', 'supino-declinado-barra', 'supino-declinado-halteres', 'crucifixo-declinado', 'triceps-testa-declinado'].forEach(rolo);
}

/* ---------- elevação lateral deitado: o braço de baixo apoia no banco, à frente do rosto (antes pendia pela borda e atravessava o banco) ---------- */
window.__ELD = window.__ELD || { g: [1.0, .39, .02], f: [.6, 0, 1], pa: [0, -1, 0], e: [1, .3, -.6] };
__maosEm('elevacao-lateral-deitado', null, (n, rig) => { const s = rig.lastSpec, H0 = typeof s.hands === 'function' ? s.hands(rig) : s.hands; if (!H0 || !H0.Left) return null;
  const C = window.__ELD; return Object.assign({}, H0, { Left: { grip: rig.toLocal(p(...C.g)), fingers: p(...C.f).normalize(), palm: p(...C.pa), pole: p(...C.e).normalize(), gripReach: .07, curl: .15 } }); });

/* ---------- búlgaro (ênfase em glúteos): halteres mais para fora, sem bater na coxa e no joelho ----------
   A largura das mãos vinha fixa (27 cm do centro) para todas as variações; com o tronco inclinado da ênfase em glúteos,
   o halter de trás encostava no joelho de trás. Aqui a largura vira um parâmetro, e essa variação usa 34 cm. */
ec = eval('(' + ec.toString().replace('xTo:u*.27', 'xTo:u*(window.__BGX||.27)') + ')');
window.__BGW = window.__BGW || .34;
{ const ex = CE['bulgaro-gluteos']; if (ex && !ex._bgx) { ex._bgx = 1; const p0 = ex.pose;
  ex.pose = function (n, e) { window.__BGX = window.__BGW; try { return p0.call(this, n, e); } finally { window.__BGX = 0; } }; } }

/* ---------- hack vertical (novo): máquina de hack com trilhos quase verticais, costas no encosto, pés mais à frente ----------
   Mesma máquina do hack squat, com os trilhos a 16° da vertical em vez de 42°. Com o tronco quase em pé e os pés à frente na
   plataforma, o quadril flexiona mais e o joelho avança menos: mais torque no quadril (glúteo) do que no hack comum. */
{
  const src = uv.toString().replace('t=v(e?25:42)', 't=v(e?25:16)').replace('c=p(0,s.ankleY+.07,.14)', 'c=p(0,s.ankleY+.07,.17)')
    .replace('c.position.set(0,.072,.12)', 'c.position.set(0,.072,.16)').replace('l=v(z(10,e?118:108,r))', 'l=v(z(10,e?118:104,r))').replace('h=p(0,.2,-.25)', 'h=p(0,.2,.05)').replace('d=p(0,0,-.18)', 'd=p(0,0,.12)').replace('d.position.set(0,.025,-.4)', 'd.position.set(0,.025,-.15)');
  const uvV = eval('(' + src + ')'), ex = uvV('vertical');
  ex.title = 'Hack vertical';
  ex.primary = 'Glúteo máximo e quadríceps'; ex.secondary = 'adutores e isquiotibiais';
  ex.phases = [
    { n: 'Posição inicial', t: 'Costas e quadril <b>colados ao encosto</b>, ombros sob os apoios. Pés <b>mais à frente</b> na plataforma, na largura dos ombros.' },
    { n: 'Descida', t: 'Destrave e desça controlando: com os pés à frente, o <b>quadril flexiona mais</b> e o joelho avança menos.' },
    { n: 'Fundo', t: 'Desça até as coxas passarem da <b>paralela</b>, sem tirar a lombar do encosto: o glúteo trabalha bem alongado.' },
    { n: 'Subida', t: 'Empurre a plataforma com o <b>calcanhar e o pé inteiro</b> e suba sem travar os joelhos. Expire.' }];
  ex.labels = (n, e) => { const t = Q(e, 2); return t ? { op: t, items: [['gluteoMax2', 'Glúteo máximo', 'ênfase com os pés à frente', -80], ['vastoLateral', 'Quadríceps', 'também trabalha', 100]] } : null; };
  CE['hack-vertical'] = ex;
  /* pegada neutra nas manoplas (que apontam para a frente): antebraço subindo, a manopla atravessa o punho fechado */
  window.__HVF = [-.3, 1, 0]; window.__HVP = [-1, -.3, 0]; window.__HVE = [.4, -1, -.3]; window.__HVA = [.12, -.12, .12];
  __maosEm('hack-vertical', n => __alcaHack(n, n.sled, .3, .64, .15), (n, rig) => {
    const sh = n.sled.worldToLocal(rig.B.LeftArm.getWorldPosition(p(0, 0, 0)));
    n._alcas.forEach((g, k) => { const u = k ? -1 : 1; g.position.set(u * (Math.abs(sh.x) + window.__HVA[0]), sh.y + window.__HVA[1], sh.z + window.__HVA[2]); g.userData.haste.position.copy(g.position).add(p(0, 0, -.025)); g.parent.updateMatrixWorld(true); });
    const H = {}; for (const [h, u] of [['Left', 1], ['Right', -1]]) H[h] = __segura(rig, n._alcas[u > 0 ? 0 : 1], u, { f: u => p(...window.__HVF).multiply(p(u, 1, 1)).normalize(), p: u => p(...window.__HVP).multiply(p(u, 1, 1)).normalize(), e: u => p(...window.__HVE).multiply(p(u, 1, 1)).normalize() });
    return H; });
}

/* ---------- swing com kettlebell: na puxada para trás o kettlebell passa entre as coxas ----------
   Antes os braços iam só 25° para trás e, com o tronco inclinado, o kettlebell parava na frente dos joelhos. Agora a base é um
   pouco mais larga e os braços vão até ~50° para trás: antebraços junto à parte interna das coxas, kettlebell atrás da linha dos joelhos. */
window.__SW = { a: 25, st: .31, r: .21, k: [-.02, -.12] };
/* na puxada para trás os braços miram um ponto entre as coxas, abaixo da virilha e atrás da linha dos joelhos (antes passavam pela pelve) */
window.__swDir = (l, c, f, i, d) => { const C = window.__SW, w = 1 - N(.0, .45, i); if (w <= 0) return f;
  const kn = l.legs.Left.kn.clone().add(l.legs.Right.kn).multiplyScalar(.5), T = p(0, kn.y + C.k[0], kn.z + C.k[1]), g = T.sub(c).normalize(); return f.clone().lerp(g, w).normalize(); };
{
  const ex = CE['swing-kettlebell'];
  if (ex && !ex._sw) { ex._sw = 1;
    const src = ex.pose.toString().replace(/^pose\(/, 'function(').replace('z(-v(25),v(88)', 'z(-v(window.__SW.a),v(88)').replace('feet:at(t,.18,v(14))', 'feet:at(t,window.__SW.st,v(22))').replace('n.kd.clone().multiplyScalar(.12)', 'n.kd.clone().multiplyScalar(window.__SW.r)').replace('f=p(0,-Math.cos(s),Math.sin(s)),m=c.clone()', 'f=window.__swDir(l,c,p(0,-Math.cos(s),Math.sin(s)),i,d),m=c.clone()');
    ex.pose = eval('(' + src + ')');
  }
}

/* ---------- mãos espalmadas nos apoios ----------
   Sem "curl" definido, a mão fechava por padrão (punho). Em quem se apoia no chão ou no banco (prancha, flexão, quatro apoios,
   ponte, serrote...) isso deixava a mão em garra. Nesses exercícios, toda mão com a palma virada para baixo e sem "curl" fica aberta. */
window.__PLANAS = ['abdominal-reverso', 'bird-dog', 'flexao-braco', 'gluteo-coice-polia-banco', 'gluteo-coice-solo', 'maior-alongamento',
  'ponte-gluteo', 'ponte-unilateral', 'postura-crianca', 'prancha-lateral', 'remada-serrote', 'spider-crawl'];
{
  const abre = H => { if (!H) return H; const o = {}; for (const k in H) { let x = H[k];
    /* mão apoiada com os dedos apontando para o chão (garra): vira a palma para o chão, dedos à frente */
    if (x && x.curl == null && x.fingers && x.grip && x.grip.y < .12 && x.fingers.clone().normalize().y < -.7) x = Object.assign({}, x, { fingers: p(k === 'Left' ? .12 : -.12, 0, 1).normalize(), palm: p(0, -1, 0), grip: p(x.grip.x, Math.max(x.grip.y, .025), x.grip.z + .05) });
    o[k] = x && x.curl == null && x.palm && x.palm.clone().normalize().y < -.75 ? Object.assign({}, x, { curl: .06 }) : x; } return o; };
  const _p2 = W.prototype.pose;
  W.prototype.pose = function (e) {
    if (window.__apoioPlano && e && e.hands) { const h = e.hands; e = Object.assign({}, e, { hands: typeof h === 'function' ? r => abre(h(r)) : abre(h) }); }
    return _p2.call(this, e);
  };
  for (const s of window.__PLANAS) { const ex = CE[s]; if (!ex || ex._pl) continue; ex._pl = 1; const p0 = ex.pose;
    ex.pose = function (n, e) { window.__apoioPlano = true; try { return p0.call(this, n, e); } finally { window.__apoioPlano = false; } }; }
}

/* ---------- mesa flexora: mãos fechadas nas pegadas verticais da frente do banco ----------
   Antes a mão ficava caída por cima da borda do banco, com os dedos soltos. Agora cada mão envolve a pegada vertical
   (como quem segura um copo): punho alinhado ao antebraço, palma voltada para dentro, cotovelo para fora. */
window.__MF = { x: .24, dy: -.17, z: .82, f: [-.25, -.45, 1], e: [1, .6, -.4] };
__maosEm('mesa-flexora', null, (n, rig) => { const C = window.__MF, o = n.h, H = {};
  for (const [h, u] of [['Left', 1], ['Right', -1]]) H[h] = { grip: p(u * C.x, o + C.dy, C.z), fingers: p(u * C.f[0], C.f[1], C.f[2]).normalize(), palm: p(-u, 0, 0), pole: p(u * C.e[0], C.e[1], C.e[2]).normalize(), gripReach: .055, curl: 1 };
  return H; });

/* ---------- battle rope: cordas grossas de verdade ----------
   As cordas eram linhas de 1 pixel, escuras, quase invisíveis no fundo preto. Agora são tubos com 3,8 cm de diâmetro
   (a medida comum das cordas de academia), em cinza grafite, com a empunhadura emborrachada preta e a ponteira verde. */
{
  const ex = CE['battle-rope'];
  if (ex && !ex._br) { ex._br = 1;
    const s0 = ex.setup, p0 = ex.pose;
    ex.setup = async function (n) { await s0.call(this, n); const T = n.THREE;
      const mc = new T.MeshStandardMaterial({ color: 0x4a4f55, roughness: .92, metalness: 0 }), mh = new T.MeshStandardMaterial({ color: 0x111214, roughness: .6 }), mg = new T.MeshStandardMaterial({ color: 0x9be22d, roughness: .5 });
      n._tubos = n.ropes.map(l => { l.visible = false; const m = new T.Mesh(new T.CylinderGeometry(.019, .019, .1, 8), mc); m.castShadow = true; n.scene.add(m);
        const h = new T.Mesh(new T.CylinderGeometry(.024, .024, .2, 14), mh), c = new T.Mesh(new T.CylinderGeometry(.026, .026, .03, 14), mg); h.castShadow = true; n.scene.add(h); n.scene.add(c); return { m, h, c }; });
    };
    ex.pose = function (n, e) { const r = p0.call(this, n, e); if (!n._tubos) return r; const T = n.THREE;
      n.ropes.forEach((l, k) => { const a = l.geometry.attributes.position, pts = []; for (let i = 0; i < a.count; i++) pts.push(new T.Vector3(a.getX(i), a.getY(i), a.getZ(i)));
        /* a corda sai do meio do punho fechado (entre o punho e os nós dos dedos, do lado da palma), não da ponta do "grip" */
        { const rig = n.rigs[0], sd = k ? 'Right' : 'Left', A = rig.arms[sd], hb = rig.B[sd + 'Hand'].getWorldPosition(new T.Vector3()), mb = rig.B[sd + 'HandMiddle1'].getWorldPosition(new T.Vector3());
          const fc = hb.lerp(mb, .75).addScaledVector(rig.dirToWorld(A.palm.clone()).normalize(), window.__BRP || .028), dl = fc.sub(pts[0]);
          pts.forEach((q, i) => { const w = Math.max(0, 1 - i / 14); q.addScaledVector(dl, w * w * (3 - 2 * w)); }); }
        const t = n._tubos[k], cv = new T.CatmullRomCurve3(pts); t.m.geometry.dispose(); t.m.geometry = new T.TubeGeometry(cv, 90, .019, 10, false); t.m.geometry.computeBoundingBox(); t.m.geometry.computeBoundingSphere();
        /* empunhadura: os primeiros 20 cm da corda, a partir da mão (um pouco atrás dela, para a ponteira sair do punho) */
        const d = pts[1].clone().sub(pts[0]).normalize(), c0 = pts[0].clone().addScaledVector(d, .03), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d);
        t.h.position.copy(c0); t.h.quaternion.copy(q); t.c.position.copy(c0).addScaledVector(d, -.105); t.c.quaternion.copy(q); });
      return r; };
  }
}


/* ---------- elevação lateral na polia: a mão livre segura a coluna da torre ----------
   Antes ela ficava fechada no ar, a 8 cm da coluna. Agora envolve a coluna da frente, palma para fora, como apoio. */
window.__ELP = { g: [-.6, 1.15, .1], f: [-.3, .1, 1], e: [.3, -1, -.3], c: .8 };
__maosEm('elevacao-lateral-polia', null, (n, rig) => { const s = rig.lastSpec, H0 = typeof s.hands === 'function' ? s.hands(rig) : s.hands; if (!H0) return null; const C = window.__ELP;
  return Object.assign({}, H0, { Right: { grip: rig.toLocal(p(...C.g)), fingers: p(...C.f).normalize(), palm: p(-1, 0, 0), pole: p(...C.e).normalize(), gripReach: .055, curl: C.c } }); });

/* ---------- pull through: o cabo passa entre as pernas e as mãos também ----------
   Antes as mãos ficavam 5 cm para cada lado do centro e só 10 cm à frente do quadril: os braços entravam no tronco e
   nas coxas. Agora a base é mais larga (pés a ~52 cm, pontas para fora) e as mãos, juntas na corda, ficam na frente da
   virilha no topo e vão para trás entre as coxas na descida, sempre no prolongamento dos braços estendidos. */
window.__PT = { st: .3, toe: 25, ft: [.05, -.1, .3], fb: [.05, .0, -.05], ab: .97 };
window.__ptMaos = (c, i, n) => { const C = window.__PT, d = c.P('LeftArm').add(c.P('RightArm')).multiplyScalar(.5), h = (c.Lua + c.Lfa) * C.ab + .05, u = c.hipC;
  const kn = c.legs.Left.kn.clone().add(c.legs.Right.kn).multiplyScalar(.5);
  const top = p(0, u.y + C.ft[1], u.z + C.ft[2]), bot = p(0, kn.y + C.fb[1], kn.z + C.fb[2]), alvo = top.lerp(bot, i);
  const g = d.clone().add(alvo.sub(d).normalize().multiplyScalar(h)); g.x = 0; n.c = g; const y = {};
  for (const [x, M] of [['Left', 1], ['Right', -1]]) y[x] = { grip: g.clone().add(p(M * C.ft[0], 0, 0)), fingers: p(0, -1, -.1), palm: p(-M, 0, 0), pole: p(M * .3, 0, -.2).normalize(), gripReach: .055 };
  return y; };
{ const ex = Object.values(CE).find(x => x && x.title === 'Pull through na polia baixa');
  if (ex && !ex._pt) { ex._pt = 1; let src = ex.pose.toString().replace(/^pose\(/, 'function(');
    const a = src.indexOf('hands:c=>{'), b = src.indexOf('return y}', a); src = src.slice(0, a) + 'hands:c=>window.__ptMaos(c,i,n)' + src.slice(b + 'return y}'.length);
    src = src.replace('feet:at(t,.19,v(14))', 'feet:at(t,window.__PT.st,v(window.__PT.toe))'); ex.pose = eval('(' + src + ')'); } }

/* ---------- agachamento sumô com halter: braços na frente do corpo ----------
   O halter ficava na linha dos ombros (z), então os braços, descendo dos ombros até o centro, passavam por dentro da barriga
   e das coxas. Agora as mãos ficam à frente do tronco e a altura é recalculada para o braço continuar estendido. */
window.__SUMZ = .17;
ib = eval('(' + ib.toString().replace('grip:p(b*.035,f-.03,u)', 'grip:p(b*.05,f-.03,u)').replace('u=(d.z+h.z)/2+.02,f=(d.y+h.y)/2-(l.Lua+l.Lfa)*.93', 'u=(d.z+h.z)/2+window.__SUMZ,f=(d.y+h.y)/2-Math.sqrt(Math.max(.01,((l.Lua+l.Lfa)*.93)**2-(u-(d.z+h.z)/2)**2-.02))') + ')');

window.__tcPe = F => { F.Left.pole = p(.08, .2, 1).normalize(); F.Right.pole = p(-.08, .2, 1).normalize(); return F; };
/* ---------- levantamento terra: pegada um pouco mais aberta, por fora das canelas e dos joelhos ----------
   Com a pegada a 25 cm do centro e os joelhos abertos para fora, os joelhos entravam nos antebraços na saída do chão.
   Agora os joelhos apontam para a frente, sobre os pés (como no terra convencional), e a pegada fica a 27 cm. */
{ const s = cE.pose.toString().replace(/^pose\(/, 'function(').replace('grip:l.clone().add(p(u*.25,0,0))', 'grip:l.clone().add(p(u*(window.__TCX||.27),0,0))').replace('feet:at(t,.12,v(8))', 'feet:window.__tcPe(at(t,.13,v(8)))'); cE.pose = eval('(' + s + ')'); }

/* ---------- mão apoiada no corpo não entra na pele ----------
   Mãos relaxadas ou espalmadas (curl < 0,5) que encostam no próprio corpo (no quadril, na coxa, no peito, no cotovelo)
   às vezes afundavam na pele. Depois da pose, mede a distância da palma até a pele mais próxima (tronco, cabeça, pernas e o
   outro braço), na direção normal da pele (estimada pelo eixo do osso daquele trecho); se a palma estiver a menos de 1,8 cm,
   a mão sai na direção da normal e a pose é refeita. Mãos que seguram aparelho (curl alto) não são mexidas. */
{
  const V3 = p(0, 0, 0).constructor, segP = (q, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, q.clone().sub(a).dot(ab) / (ab.lengthSq() || 1))); return a.clone().addScaledVector(ab, t); };
  const prep = rig => { if (rig._pele !== undefined) return rig._pele; const body = window.__corpoDe(rig); if (!body) return rig._pele = null;
    const g = body.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = body.skeleton.bones, L = { Left: [], Right: [] };
    const reg = n => /Hand|Thumb|Index|Middle|Ring|Pinky/.test(n) ? 'mao' : /ForeArm/.test(n) ? 'ante' : /Arm/.test(n) && !/Shoulder/.test(n) ? 'braco' : 'resto';
    for (let i = 0; i < g.attributes.position.count; i += 3) { let bi = 0, w = -1; for (let k = 0; k < 4; k++) { const ww = sw.getComponent(i, k); if (ww > w) { w = ww; bi = si.getComponent(i, k); } }
      const b = bones[bi], r = reg(b.name), lado = /Left/.test(b.name) ? 'Left' : /Right/.test(b.name) ? 'Right' : '';
      if (r === 'mao') continue; const ch = b.children.find(c => c.isBone);
      for (const h of ['Left', 'Right']) { if (lado === h && r !== 'resto') continue; L[h].push([i, b, ch || null]); } }
    return rig._pele = { body, L }; };
  const _p3 = W.prototype.pose;
  W.prototype.pose = function (e) { let r = _p3.call(this, e); if (window.__semPele || !e || !e.hands || !this.arms) return r; const P = prep(this); if (!P) return r;
    for (let it = 0; it < 3; it++) { const H0 = this.lastSpec && this.lastSpec.hands; const H = typeof H0 === 'function' ? H0(this) : H0; if (!H) return r;
      let mudou = false; const novo = {}; this.root.updateMatrixWorld(true); P.body.skeleton.update();
      for (const h of ['Left', 'Right']) { const hs = H[h]; novo[h] = hs; if (!hs || !hs.grip || (hs.curl ?? 1) >= .5 || !this.B[h + 'Hand']) continue;
        /* pontos da mão: centro da palma e pontas dos dedos; cada um tem a sua folga mínima até a pele */
        const B = this.B, w = n => B[h + n] ? B[h + n].getWorldPosition(new V3()) : null, pts = [];
        const pc = w('Hand').lerp(w('HandMiddle1'), .6); pts.push([pc, .018]);
        for (const n of ['HandIndex3', 'HandMiddle3', 'HandRing3', 'HandPinky3', 'HandThumb3', 'HandMiddle2']) { const q = w(n); if (q) pts.push([q, .009]); }
        let pior = null; const v = new V3();
        for (const [pt, alvo] of pts) { let best = null, bd = .06 * .06;
          for (const [i, b, ch] of P.L[h]) { P.body.getVertexPosition(i, v); v.applyMatrix4(P.body.matrixWorld); const d = v.distanceToSquared(pt); if (d < bd) { bd = d; best = [v.clone(), b, ch]; } }
          if (!best) continue; const [q, b, ch] = best, a = b.getWorldPosition(new V3()), o = ch ? segP(q, a, ch.getWorldPosition(new V3())) : a, nn = q.clone().sub(o); if (nn.lengthSq() < 1e-8) continue; nn.normalize();
          const sd = pt.clone().sub(q).dot(nn), falta = alvo - sd; if (window.__dbgPele) window.__dbgPele.push([h, it, +sd.toFixed(3), b.name]);
          if (falta > 0 && (!pior || falta > pior[0])) pior = [falta, nn, pt]; }
        if (!pior) continue;
        const mv = this.toLocal(pior[2].clone().add(pior[1])).sub(this.toLocal(pior[2].clone())); novo[h] = Object.assign({}, hs, { grip: hs.grip.clone().addScaledVector(mv, pior[0]) }); mudou = true; }
      if (!mudou) break; const spec = Object.assign({}, this.lastSpec, { hands: () => novo }); window.__semPele = true; try { r = _p3.call(this, spec); } finally { window.__semPele = false; } }
    return r; };
}

/* ---------- mergulho no banco: mãos apoiadas na borda do banco ----------
   No alto, os ombros ficavam altos demais para o comprimento do braço e as mãos paravam ~10 cm acima do banco, no ar.
   Agora o corpo começa um pouco mais baixo (braço quase estendido, não travado) e a mão fica espalmada na borda,
   dedos para a frente. */
{ const ex = Object.values(CE).find(x => x && x.title === 'Mergulho no banco');
  if (ex && !ex._mb) { ex._mb = 1; const s = ex.pose.toString().replace(/^pose\(/, 'function(').replace('l=z(.45+o*.95,', 'l=z(.45+o*(window.__MBO||.9),')
      .replace('grip:p(f*.22,.46,-.17),fingers:p(0,-.3,1),palm:p(0,-1,0)', 'grip:p(f*.22,.475,-.1),fingers:p(0,-.15,1),palm:p(0,-1,0),curl:.25'); ex.pose = eval('(' + s + ')'); } }

/* ---------- polichinelo: braços sem torção no cotovelo ----------
   Com os braços para baixo a palma ficava virada para FORA e o cotovelo dobrava para o lado: o antebraço girava meia volta em
   relação ao braço e a pele estrangulava no cotovelo. Agora o cotovelo dobra para a frente e a palma acompanha o movimento:
   voltada para a coxa embaixo, para baixo e para a frente na abertura e para a frente (um pouco para dentro) acima da cabeça.
   Fica antes da regra das mãos soltas (abaixo), que embrulha a pose e esconderia o texto procurado aqui. */
window.__POLE = window.__POLE ?? .45;   /* ombro sobe junto com o braço (escápula), senão abre um buraco entre o ombro e o pescoço */
window.__POLI = window.__POLI ?? 115;   /* giro da palma no topo, em graus, a partir da palma voltada para o corpo */
{ const e5 = CE['polichinelo']; const A5 = 'pt(r,c,h,v(8),p(0,0,d),()=>p(0,0,1).cross(h).multiplyScalar(d))';
  window.__palmaPoli = (h, d, i) => { const n0 = p(0, 0, 1).cross(h).multiplyScalar(-d).normalize(), f0 = p(0, 0, 1).addScaledVector(h, -h.z).normalize(), a = v(window.__POLI) * i;
    return n0.multiplyScalar(Math.cos(a)).addScaledVector(f0, Math.sin(a)).normalize(); };
  if (e5 && !e5._pal) { e5._pal = 1; const s = e5.pose.toString();
    if (s.includes(A5)) e5.pose = eval('(' + s.replace(/^pose\(/, 'function(').replace(A5, 'pt(r,c,h,v(10),h.clone().cross(p(0,0,1)).normalize(),()=>window.__palmaPoli(h,d,i))').replace('spine:[0,0,0],', 'spine:[0,0,0],shoulders:{Left:{elev:window.__POLE*i*i},Right:{elev:window.__POLE*i*i}},') + ')');
    else console.warn('polichinelo: padrão não achado'); } }

/* ---------- mãos soltas no ar ficam relaxadas ou abertas, não em punho ----------
   Sem "curl", a mão fecha por padrão (punho), como se segurasse algo. Em braços estendidos no ar (bird dog, dead bug,
   v-up, maior alongamento) a mão fica aberta; nos braços que balançam (box jump, step-up com joelho) fica relaxada. */
window.__MAOSOLTA = { 'bird-dog': .12, 'dead-bug': .12, 'v-up': .15, 'maior-alongamento': .12, 'box-jump': .45, 'step-up-joelho': .45, 'polichinelo': .16 };
{ const _p4 = W.prototype.pose;
  W.prototype.pose = function (e) { const c = window.__maoSolta; if (c != null && e && e.hands) { const h = e.hands, f = H => { if (!H) return H; const o = {}; for (const k in H) o[k] = H[k] && H[k].curl == null && !(H[k].grip && H[k].grip.y < .15) ? Object.assign({}, H[k], { curl: c }) : H[k]; return o; };   /* mão de apoio no chão fica com a regra das mãos espalmadas */
      e = Object.assign({}, e, { hands: typeof h === 'function' ? r => f(h(r)) : f(h) }); } return _p4.call(this, e); };
  for (const [s, c] of Object.entries(window.__MAOSOLTA)) { const ex = CE[s]; if (!ex || ex._ms) continue; ex._ms = 1; const p0 = ex.pose;
    ex.pose = function (n, e) { window.__maoSolta = c; try { return p0.call(this, n, e); } finally { window.__maoSolta = null; } }; } }

/* ---------- abdutora e adutora: pegadores ao lado do assento ----------
   As mãos fechavam ao lado do assento sem nada para segurar. Agora há um pegador transversal de cada lado, preso ao
   assento por uma haste, onde a mão fecha (pegada pronada, dedos para a frente). */
window.__ABP = { d: [0, -.022, .012], L: .13 };
for (const s of ['abdutora-frente', 'abdutora-reclinado', 'abdutora-bem-reclinado', 'cadeira-adutora']) { const ex = CE[s]; if (!ex || ex._abp) continue; ex._abp = 1; const p0 = ex.pose;
  ex.pose = function (n, e) { const r = p0.call(this, n, e), rig = n.rigs[0]; if (!rig.arms) return r;
    if (!n._peg) { n._peg = ['Left', 'Right'].map(() => { const g = new Ae(), h = Xg(.017, window.__ABP.L, A0.pad()); h.rotation.z = Math.PI / 2; g.add(h);
        const c = fn(.05, .025, .03, A0.frame()); g.add(c); g.userData.c = c; n.scene.add(g); return g; }); }
    ['Left', 'Right'].forEach((h, k) => { const u = k ? -1 : 1, g = n._peg[k], w = rig.toWorld(rig.arms[h].grip.clone()).add(p(...window.__ABP.d));
      g.position.copy(w); g.userData.c.position.set(-u * (window.__ABP.L / 2 + .02), 0, 0); });
    return r; }; }

/* ---------- extensão lombar 45°: braços cruzados SOBRE o peito ----------
   Os antebraços cruzados afundavam no peito. As mãos agora tocam o alto do peito, perto do ombro oposto,
   e os antebraços ficam por fora da pele. */
window.__HX = { f: .15, u: .12, x: .17, fl: [-1, .35], dz: .035 };
{ const s = $x.pose.toString().replace(/^pose\(/, 'function(').replace('fingers:d.clone().add(p(-f*.5,0,0))', '_fo:0').replace('grip:l.clone().add(c.clone().multiplyScalar(.16)).add(d.clone().multiplyScalar(.1)).add(p(-f*.12,0,0))', 'grip:l.clone().add(c.clone().multiplyScalar(window.__HX.f+(f>0?window.__HX.dz:0))).add(d.clone().multiplyScalar(window.__HX.u-(f>0?.03:0))).add(p(-f*window.__HX.x,0,0)),fingers:d.clone().multiplyScalar(window.__HX.fl[1]).add(p(-f*1,0,0)).normalize(),_f0:0'); $x.pose = eval('(' + s + ')'); }

/* ---------- remadas: braços por fora do tronco no fim da puxada ----------
   No fim da remada cavalinho e da remada sentada, cotovelos e antebraços entravam na lateral do tronco e na barriga.
   Agora os cotovelos abrem um pouco mais e a puxada termina alguns centímetros antes do corpo. */
{ const rc = CE['remada-cavalinho']; if (rc && !rc._rc2) { rc._rc2 = 1; const s = rc.pose.toString();
    if (s.includes('pole:p(x*.25,.3,-1)')) rc.pose = eval('(' + s.replace(/^pose\(/, 'function(').replace('pole:p(x*.25,.3,-1)', 'pole:p(x*(window.__RCE||.6),.3,-1)') + ')'); }
  window.__RC = [0, -.02, .12];
  const rs = Object.values(CE).find(x => x && x.title === 'Remada sentada na polia'); if (rs && !rs._rs2) { rs._rs2 = 1; const s = rs.pose.toString();
    if (s.includes('b=n.navel().add(p(0,.02,.1))')) rs.pose = eval('(' + s.replace(/^pose\(/, 'function(').replace('b=n.navel().add(p(0,.02,.1))', 'b=n.navel().add(p(0,.03,window.__RSZ||.17))').replace('grip:g.clone().add(p(M*.045,0,0))', 'grip:g.clone().add(p(M*.055,0,0))').replace('pole:p(M*.3,-.6,-1)', 'pole:p(M*.55,-.6,-1)') + ')'); else console.warn('remada sentada: padrão não achado'); } }

/* ---------- push press: a cabeça recua quando a barra passa pelo rosto ----------
   A barra subia raspando o queixo (~3 cm dentro). Como no movimento real, a cabeça vai um pouco para trás enquanto a barra
   passa na frente do rosto e volta ao neutro quando ela passa da testa. */
{ const ex = CE['push-press']; if (ex && !ex._pp) { ex._pp = 1; const p0 = ex.pose;
  ex.pose = function (n, e) { const r = p0.call(this, n, e), o = Math.max(0, e.s); if (o > 0 && o < .7) { const rig = n.rigs[0], l = rig.lastSpec, k = Math.sin(Math.PI * o / .7);
      rig.pose(Object.assign({}, l, { neck: (l.neck || 0) - v(14) * k, head: (l.head || 0) - v(8) * k })); } return r; }; } }

/* ---------- elevação lateral (bilateral e unilateral): o cotovelo dobra para a FRENTE, não para fora ----------
   O eixo de flexão do cotovelo era fixo (eixo z), então o antebraço abria para o lado e o cotovelo parecia "aberto".
   Agora o eixo é perpendicular ao braço e à direção da frente: embaixo o antebraço vai um pouco à frente da coxa,
   no topo o antebraço fica na horizontal, à frente do cotovelo (punho na altura do cotovelo). Braço mais junto do corpo embaixo. */
window.__ELA0 = window.__ELA0 ?? 5; window.__ELC = window.__ELC ?? 17;
{ const A1 = 'h.clone().cross(p(0,1,0)).normalize().multiplyScalar(d).negate().lengthSq()>.01?p(0,0,d):p(0,0,d)';
  const e1 = CE['elevacao-lateral']; if (e1 && !e1._el2) { e1._el2 = 1; const s = e1.pose.toString();
    if (s.includes(A1)) e1.pose = eval('(' + s.replace(/^pose\(/, 'function(').replace(A1, 'h.clone().cross(p(0,0,1)).normalize()').replace('o=v(z(9,86,i))', 'o=v(z(window.__ELA0,86,i))').replace('pt(r,c,h,v(14)', 'pt(r,c,h,v(window.__ELC)') + ')');
    else console.warn('elevação lateral: padrão não achado'); }
  const A2 = 'p(0,0,-1).cross(h).length()>.1?h.clone().cross(p(0,1,0)).normalize():p(0,0,1)';
  const e2 = CE['elevacao-lateral-unilateral']; if (e2 && !e2._el2) { e2._el2 = 1; const s = e2.pose.toString();
    if (s.includes(A2)) e2.pose = eval('(' + s.replace(/^pose\(/, 'function(').replace(A2, 'h.clone().cross(p(0,0,1)).normalize()').replace('s=v(z(8,88,i))', 's=v(z(window.__ELA0,88,i))').replace('pt(d,"Left",h,v(14)', 'pt(d,"Left",h,v(window.__ELC)') + ')');
    else console.warn('elevação lateral unilateral: padrão não achado'); } }

/* ---------- volta ao mundo: mesmo ajuste da elevação lateral (cotovelo dobra para a frente, não para fora) ---------- */
{ const e3 = CE['volta-ao-mundo']; const A3 = 'pt(s,l,d,v(10),p(0,0,c),';
  if (e3 && !e3._el2) { e3._el2 = 1; const s = e3.pose.toString();
    if (s.includes(A3)) e3.pose = eval('(' + s.replace(/^pose\(/, 'function(').replace(A3, 'pt(s,l,d,v(12),d.clone().cross(p(0,0,1)).normalize(),') + ')');
    else console.warn('volta ao mundo: padrão não achado'); } }
