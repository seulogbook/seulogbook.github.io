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
