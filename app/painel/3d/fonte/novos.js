/* ====================================================================================
   Exercícios novos (depois do motor original). Roda dentro do módulo do visualizador
   e usa os nomes dele (W, V, Sn, Ga, ge, QL, b0, kl, Q, N, z, v, p, CE).
   ==================================================================================== */

/* Extensão de quadril unilateral na polia, perna reta.
   Polia na altura do peito e tronco inclinado à frente: o quadril começa bem flexionado,
   com os isquiotibiais alongados, e é aí que o cabo faz mais força (ele puxa a perna para cima e à frente). */
{
  /* medidas do arranjo (dá para testar outras com window.__EXQ na página do estúdio) */
  const P0 = { PY: 1.3, TX: .26, TZ: 1.0, TR: 32, IDA: 60, VOLTA: -14, GL: -.02, GR: -.36, GY: .08 }, PQ = () => Object.assign({}, P0, window.__EXQ || {});
  const setupEXQ = n => {
    const e = new W(n.scene, n.gltf); n.rigs.push(e); V(n.scene, 1.4, 1.9, 0, .2);
    const P = PQ(), t = Sn({ pulleyY: P.PY }); t.rotation.y = Math.PI; t.position.set(P.TX, 0, P.TZ); n.scene.add(t); n.tower = t;
    n.cuff = Ga(); n.scene.add(n.cuff);
  };
  const poseEXQ = (n, e) => {
    const P = PQ(), i = n.rigs[0], o = ge(i, v(2), v(6)).add(p(-.03, 0, -.02)), a = v(P.TR), s = v(z(P.IDA, P.VOLTA, e)),
      c = QL(i, 4), d = p(0, -Math.cos(s), Math.sin(s)),
      u = i.toLocal(n.tower.localToWorld(n.tower.userData.handleLocal.clone()));
    /* duas passadas: a primeira acha onde fica a articulação do quadril com o tronco inclinado; a segunda põe o tornozelo
       na distância certa dela, para o joelho ficar estendido do começo ao fim */
    let l = o.clone().add(p(.082, 0, 0));
    for (let k = 0; k < 2; k++) { const h = l.clone().add(d.clone().multiplyScalar(c)); poseEXQ1(i, o, a, s, h, u, P); l = i.legs.Left.hp.clone(); }
    const f = i.toWorld(i.legs.Left.ank); n.cuff.position.copy(f);
    n.cuff.quaternion.setFromUnitVectors(p(0, 0, 1), i.dirToWorld(i.legs.Left.ank.clone().sub(i.legs.Left.kn).normalize()));
    n.tower.userData.setCable(n.scene, n.tower.localToWorld(n.tower.userData.pulleyLocal.clone()), f);
  };
  const poseEXQ1 = (i, o, a, s, h, u, P) => {
    i.pose({
      pelvis: { pos: o, pitch: a * .8 }, spine: [a * .07, a * .07, a * .06], neck: -a * .45, head: -a * .25,
      feet: { Left: { ankle: h, fwd: p(0, 0, 1), pitch: -.32 - s * .25, pole: p(0, -.4, 1) }, Right: { ankle: p(-.11, i.ankleY, 0), fwd: p(-.1, 0, 1) } },
      hands: () => ({ Left: { grip: u.clone().add(p(P.GL, P.GY, 0)), fingers: p(0, -.3, 1), palm: p(0, -1, -.2), pole: p(.6, -1, 0) }, Right: { grip: u.clone().add(p(P.GR, P.GY, 0)), fingers: p(0, -.3, 1), palm: p(0, -1, -.2), pole: p(-.6, -1, 0) } })
    });
  };
  CE['extensao-quadril-polia'] = {
    title: 'Extensão de quadril na polia (perna reta)',
    primary: 'Isquiotibiais',
    secondary: 'glúteo máximo e adutor magno; glúteo médio da perna de apoio (estabilização)',
    phases: [
      { n: 'Posição inicial', t: 'Tornozeleira com a <b>polia na altura do peito</b>, de frente para o aparelho. Segure a estrutura e incline o tronco: o quadril começa <b>flexionado</b>, com a perna estendida à frente.' },
      { n: 'Extensão', t: 'Leve a perna <b>para baixo e para trás</b> com o <b>joelho estendido</b>. O movimento vem do quadril; a lombar fica parada.' },
      { n: 'Fim', t: 'Pare quando a perna passar um pouco da <b>linha da perna de apoio</b>, antes de a lombar arquear ou a pelve girar.' },
      { n: 'Retorno', t: 'Volte devagar até sentir o <b>alongamento dos posteriores</b>, sem dobrar o joelho nem arredondar as costas.' }
    ],
    tiles: [{ key: 'flex', l: 'Flexão do quadril' }, { key: 'knee', l: 'Flexão do joelho' }, { key: 'trunk', l: 'Inclinação do tronco' }],
    timeline: kl,
    camera: [[0, { az: 122, el: 14, dist: 5.3, ty: .88, tz: .2 }], [3.2, { az: 100, el: 10, dist: 5.1, ty: .85, tz: .2 }], [10, { az: 92, el: 10, dist: 5.1, ty: .85, tz: .2 }], [17.5, { az: 112, el: 12, dist: 5.2, ty: .87, tz: .2 }], [18.6, { az: 122, el: 14, dist: 5.3, ty: .88, tz: .2 }]],
    async setup(n) { setupEXQ(n); },
    pose(n, e) {
      poseEXQ(n, e.s);
      const t = e.s, al = 1 - N(0, .7, t), fim = N(.5, 1, t);
      n.rigs[0].update({ 'ham:L': .62 + .34 * al + .1 * (1 - fim), 'glute:L': .34 + .3 * fim, 'gmed:R': .6, 'gmed:L': .34, 'quad:R': .42, 'glute:R': .36, erect: .44, abs: .38, forearm: .34, 'calf:R': .36 });
    },
    angles(n) { const e = n.rigs[0]; return { ...e.angles('Left'), flex: Math.max(0, -b0(e)) }; },
    arcs: [{ key: 'flex', label: 'FLEXÃO', r: .16, dx: -170, dy: 40, geom: n => { const e = n.rigs[0], t = e.legs.Left; return { c: t.hp, u: e.trunkUp().negate(), v: t.kn.clone().sub(t.hp) }; }, show: n => 1 - N(.3, .65, n.s) }],
    labels(n, e) { const t = Q(e, 1, .1, .1); return t ? { op: t, items: [['bicepsFemoral', 'Isquiotibiais', 'principal: alongados no começo', 120], ['gluteoMax2', 'Glúteo máximo', 'auxiliar no fim', -80], ['gluteoMedio', 'Glúteo médio (apoio)', 'estabiliza a pelve', -140, 'Right']] } : null; }
  };
}

/* ====================================================================================
   Cinco exercícios da biblioteca que apontavam para o vídeo de outro movimento
   ==================================================================================== */

/* Crossover só com a polia média e só com a polia baixa (o vídeo "alturas da polia" compara as três). */
{
  const TL = v => [{ d: 3.2, ph: 0, s0: 0, v }, { d: 1.8, ph: 1, s0: 0, s1: 1, v }, { d: 1.4, ph: 2, s0: 1, v }, { d: 2.4, ph: 3, s0: 1, s1: 0, v }, { d: .5, ph: 0, s0: 0, v }, { d: 1.5, ph: 1, s0: 0, s1: 1, v }, { d: .8, ph: 2, s0: 1, v }, { d: 2.2, ph: 3, s0: 1, s1: 0, v }, { d: .5, ph: 0, s0: 0, v }, { d: 1.5, ph: 1, s0: 0, s1: 1, v }, { d: .8, ph: 2, s0: 1, v }, { d: 2.2, ph: 3, s0: 1, s1: 0, v }, { d: .7, ph: 0, s0: 0, v }],
    CAM = [[0, { az: 14, el: 12, dist: 6.4, ty: 1.06, tz: 0 }], [6, { az: 24, el: 11, dist: 6.1, ty: 1.04, tz: 0 }], [13, { az: 30, el: 10, dist: 6.1, ty: 1.03, tz: 0 }], [19.3, { az: 14, el: 12, dist: 6.4, ty: 1.06, tz: 0 }]],
    lab = L => (n, e) => { const t = Q(e, 2, .12, .12); return t ? { op: t, items: L } : null; };
  const { phaseLabel, ...BASE } = RM;
  CE['crossover-polia-media'] = { ...BASE, title: 'Crossover na polia média', primary: 'Peitoral maior (porção esternal)', secondary: 'deltoide anterior; bíceps e abdômen estabilizam', timeline: TL('media'), camera: CAM,
    phases: [
      { n: 'Posição inicial', t: 'Polias na <b>altura do peito</b>, um pé à frente. Braços abertos, cotovelos levemente flexionados.' },
      { n: 'Fechamento', t: 'Traga as mãos em arco <b>à frente do peito</b>, sem mudar o ângulo dos cotovelos.' },
      { n: 'Contração', t: 'Mãos quase juntas na linha do peito; segure <b>1 segundo</b>.' },
      { n: 'Retorno', t: 'Abra devagar até sentir o <b>peitoral alongar</b>, com o tronco parado.' }],
    labels: lab([['peitoralEst', 'Peitoral maior', 'porção esternal', -80], ['deltoideAnt', 'Deltoide anterior', 'auxilia', -160]]) };
  DP.baixaPeito = p(0, 1.44, .5); ab.baixaPeito = ab.baixa;
  CE['crossover-polia-baixa'] = { ...BASE, pose(n, e, t) { RM.pose(n, e, t); const d = N(.1, 1, e.s); n.rigs[0].update({ chestU: .38 + .6 * d, deltA: .36 + .5 * d }); }, title: 'Crossover na polia baixa', primary: 'Peitoral maior (porção clavicular)', secondary: 'deltoide anterior e bíceps; abdômen estabiliza', timeline: TL('baixaPeito'), camera: CAM,
    phases: [
      { n: 'Posição inicial', t: 'Polias <b>embaixo</b>, um pé à frente. Braços abertos e para baixo, cotovelos levemente flexionados.' },
      { n: 'Subida', t: 'Traga as mãos em arco <b>para cima e para o centro</b>, sem dobrar mais os cotovelos.' },
      { n: 'Contração', t: 'Mãos quase juntas em frente à <b>parte alta do peito</b>; segure 1 segundo.' },
      { n: 'Retorno', t: 'Desça devagar pelo mesmo arco até sentir o <b>peitoral alongar</b>.' }],
    labels: lab([['peitoralClav', 'Peitoral maior', 'porção clavicular', -80], ['deltoideAnt', 'Deltoide anterior', 'auxilia', -160]]) };
}

/* Hack na Smith: barra no trapézio, pés bem à frente e tronco quase vertical. A barra anda só na vertical, no trilho. */
{
  const base = Xa('agachamento');
  CE['hack-smith'] = { ...base, title: 'Hack na Smith', primary: 'Quadríceps', secondary: 'glúteo máximo e adutores',
    phases: [
      { n: 'Posição inicial', t: 'Barra no trapézio e <b>pés bem à frente</b> do corpo, na largura dos ombros. Destrave girando a barra.' },
      { n: 'Descida', t: 'Desça pelo trilho com o <b>tronco vertical</b>, dobrando os joelhos na direção dos pés.' },
      { n: 'Fundo', t: 'Desça até a coxa ficar <b>paralela ao chão</b>, com os calcanhares apoiados.' },
      { n: 'Subida', t: 'Empurre o chão com o <b>pé inteiro</b> e suba sem travar os joelhos. Expire.' }],
    pose(o, a) {
      const s = o.rigs[0], r = a.s, PF = .40, pit = v(z(3, 9, r));
      const L = s.Lth + s.Lsh, pose = zz => {
        const d = PF - zz, alto = s.ankleY + Math.sqrt(Math.max(.01, (L * .985) ** 2 - d * d)), fundo = s.ankleY + s.Lsh * .97;
        s.pose({ pelvis: { pos: p(0, z(alto, fundo, r), zz), pitch: pit * .7 }, spine: [pit * .1, pit * .1, pit * .1], neck: -pit * .3, head: -pit * .2, feet: at(s, .15, v(14), PF),
          hands: m => { const b = m.toLocal(m.B.Spine2.localToWorld(o.barLocal.clone())); o.barP = b; const g = m.trunkUp(), y = {};
            for (const [x, M] of v0) y[x] = { grip: b.clone().add(p(M * .42, 0, 0)), fingers: g.clone(), palm: p(0, 0, 1), pole: p(M * .3, -1, -.6), gripReach: .06 }; return y; } }); };
      /* a barra fica no mesmo plano: o quadril compensa a inclinação do tronco */
      let zz = -.02; const alvo = -.09; for (let k = 0; k < 3; k++) { pose(zz); zz += alvo - o.barP.z; } pose(zz);
      o.sm.set(s.toWorld(o.barP));
      s.update({ quad: .38 + .6 * r, glute: .3 + .42 * Math.pow(r, 1.3), add: .3 + .34 * r, erect: .33, abs: .34, trapS: .3, calf: .3 });
    } };
}

/* Supino declinado na máquina (articulado): encosto um pouco reclinado, empurrada para a frente e para baixo. */
{
  const src = ni.toString().replace('angle:82,', 'angle:74,').replace('p(-M*.1,0,1).normalize(),w=', 'p(-M*.1,-.5,1).normalize(),w=').replace('n==="supinoInc"?p(0,.05,0):p(0,0,0)', 'p(0,-.09,-.02)').replace('p(y*.62,1.75,-.3)', 'p(y*.62,1.62,-.34)');
  const ex = eval('(' + src + ')')('supino');
  CE['supino-declinado-maquina'] = { ...ex, title: 'Supino declinado na máquina', primary: 'Peitoral maior (porção inferior)', secondary: 'tríceps braquial e deltoide anterior',
    phases: [
      { n: 'Posição inicial', t: 'Ajuste o banco para as pegadas ficarem na <b>linha inferior do peito</b>. Costas apoiadas e escápulas retraídas.' },
      { n: 'Empurrada', t: 'Empurre <b>para a frente e para baixo</b> até quase estender os cotovelos, sem tirar as costas do encosto.' },
      { n: 'Topo', t: 'Cotovelos quase estendidos, <b>sem travar</b>, e ombros longe das orelhas.' },
      { n: 'Retorno', t: 'Volte devagar até as mãos ficarem perto da <b>parte baixa do peito</b>.' }],
    labels(s, r) { const l = Q(r, 2, .12, .12); return l ? { op: l, items: [['peitoralAbd', 'Peitoral maior', 'porção inferior', -110], ['tricepsLongo', 'Tríceps', 'estende o cotovelo', 120]] } : null; } };
}

/* Pulldown na máquina articulada (anilhas): dois braços de alavanca presos no alto, um para cada mão. */
{
  const base = $i('aberta');
  CE['pulldown-maquina'] = { ...base, title: 'Pulldown na máquina articulada',
    phases: [
      { n: 'Posição inicial', t: 'Coxas firmes sob o apoio, uma mão em cada <b>pegador</b>. Braços estendidos e peito alto.' },
      { n: 'Puxada', t: 'Puxe os pegadores <b>levando os cotovelos para baixo e para trás</b>, na mesma velocidade dos dois lados.' },
      { n: 'Contração', t: 'Pegadores na altura do peito alto; segure <b>1 segundo</b> com as escápulas para baixo.' },
      { n: 'Retorno', t: 'Volte controlando até estender os braços e <b>alongar o dorsal</b>.' }],
    async setup(t) {
      t.v = 'aberta'; FP(t); t.bar.visible = false; t.scene.children[t.scene.children.length - 1].visible = false; /* sem barra nem cabo */
      const aco = new le({ color: 11121854, roughness: .4, metalness: .5 }), ferro = new le({ color: 5925752, roughness: .35, metalness: .6 }), borr = new le({ color: 2372671, roughness: .8 }), pt = new le({ color: 0x191b1e, roughness: .6 }), ac = new le({ color: kt.accent, roughness: .5 });
      const cil = (r, l, m, s = 24) => new H(new qe(r, r, l, s), m), caixa = (a, b, c, m) => new H(new _e(a, b, c), m);
      const G = new Ae(); for (const x of [.52, -.52]) { const c = caixa(.08, 2.16, .08, aco); c.position.set(x, 1.08, window.__PMZ ?? -.62); G.add(c); }
      const PZ = window.__PMZ ?? -.62, PY = window.__PMY ?? 2.16, tv = caixa(1.2, .08, .1, aco); tv.position.set(0, PY, PZ); G.add(tv); t.scene.add(G);
      t.pm = { PZ, PY, L: [] };
      for (const s of [1, -1]) {
        const g = new Ae(), eixo = cil(.034, .16, ferro); eixo.rotation.z = Math.PI / 2; g.add(eixo);
        const braco = cil(.021, 1, ferro); g.add(braco); const pega = cil(.0155, .16, borr); pega.rotation.z = Math.PI / 2; t.scene.add(pega);
        const pino = cil(.02, .2, aco); pino.rotation.z = Math.PI / 2; g.add(pino); const an = cil(.17, .045, pt, 48), fr = cil(.145, .047, ac, 48), mi = cil(.139, .049, pt, 48); for (const q of [an, fr, mi]) { q.rotation.z = Math.PI / 2; g.add(q); }
        t.scene.add(g); t.pm.L.push({ s, g, braco, pega, pino, an, fr, mi });
      }
      t.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    },
    pose(t, i) {
      const cab = t.cab; t.cab = () => { }; NP(t, i.s, 'aberta'); t.cab = cab; t.bar.visible = false;
      const r = t.rigs[0]; r.update(UP(i.s, 'aberta', i.ph));
      for (const L of t.pm.L) {
        const h = r.toWorld(r.arms[L.s > 0 ? 'Left' : 'Right'].grip), x = L.s * .36, P0 = p(x, t.pm.PY, t.pm.PZ), d = p(0, h.y - P0.y, h.z - P0.z), len = d.length();
        L.g.position.copy(P0); L.g.rotation.x = Math.atan2(-d.y, d.z); /* +z do grupo aponta para o pegador */
        L.braco.rotation.x = Math.PI / 2; L.braco.position.set(0, 0, len / 2); L.braco.scale.set(1, len, 1);
        for (const [q, dx] of [[L.pino, .1], [L.an, .13], [L.fr, .13], [L.mi, .13]]) q.position.set(-L.s * dx * 0 + L.s * dx, 0, .3);
        L.pega.position.copy(h); 
      }
    },
    labels(t, i) { const o = Q(i, 2, .12, .12); return o ? { op: o, items: [['dorsalMed', 'Latíssimo do dorso', 'adução e extensão do ombro', -90], ['trapezioInf', 'Trapézio inferior', 'deprime as escápulas', -160], ['redondoMaior', 'Redondo maior', 'auxilia o dorsal', 110]] } : null; }
  };
}

/* Remada articulada: a mão pega na linha do antebraço (neutra: pegador em pé; pronada: pegador deitado). Antes os dedos
   apontavam para cima ou para dentro e o punho ficava dobrado em 90°. */
{
  const a = 'fingers:E?p(-M,0,.3).normalize():p(0,1,.1),palm:E?p(0,-1,0):p(-M,0,0)', s = ni.toString();
  if (s.includes(a)) {
    const f = eval('(' + s.replace(a, 'fingers:p(0,0,1),palm:E?p(0,-1,0):p(-M,0,0)') + ')');
    CE['remada-articulada-neutra'] = f('remadaNeutra'); CE['remada-articulada-pronada'] = f('remadaPronada');
  } else console.warn('remada articulada: trecho não encontrado');
}

/* Voador: a palma acompanha o braço (vira para a frente quando ele abre). O sinal do giro estava trocado e a mão virava do avesso. */
{
  const a = 'applyAxisAngle(p(0,1,0),-M*S*.9)', s = ni.toString();
  if (s.includes(a)) CE['voador'] = eval('(' + s.replace(a, 'applyAxisAngle(p(0,1,0),M*S*.9)') + ')')('voador'); else console.warn('voador: trecho não encontrado');
}

/* Enrolador de punho: 2 giros de cada mão por subida, sem tranco (eram 7, rápidos demais, e a mão voltava de repente no meio). */
{
  const a = 'Math.sin(o*Math.PI*14)*(t.ph===1||t.ph===3?1:0)', s = k0.toString();
  if (s.includes(a)) { const f = eval('(' + s.replace(a, 'Math.sin(o*Math.PI*4)') + ')'); CE['enrolador-punho'] = f(false); CE['enrolador-punho-invertido'] = f(true); } else console.warn('enrolador: trecho não encontrado');
}
