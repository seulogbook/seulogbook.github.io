/* Seu Logbook · micronutrientes na montagem da dieta
   - aba "Micronutrientes" na Dieta do aluno: soma das vitaminas e minerais do plano x recomendação do sexo e da idade dele
   - "Conferir diretriz": tabela de referência (NASEM, EFSA e situações especiais) com as fontes, também na aba Alimentos
   - composição por 100 g em micros.json (TACO, IBGE e USDA), baixada só quando alguém abre a aba
   Os números da diretriz foram conferidos nas fontes em 21/12/2026 (ver REF). Ao mudar um valor, mude a data em CONFERIDO. */
(function () {
  'use strict';
  if (typeof ACT === 'undefined' || typeof paneDieta !== 'function') return;
  var CONFERIDO = '21/12/2026';

  /* ---------- nutrientes ----------
     calc: o app soma no plano. nat: 'rda' (recomendação) ou 'ai' (ingestão adequada, evidência menor).
     total: o limite máximo vale para comida + suplemento; senão, só para a forma descrita em lim */
  var N = {
    va: { n: 'Vitamina A', u: 'µg', un: 'µg RAE', g: 'v', lim: 'só retinol (fígado, laticínios, suplemento); betacaroteno não conta', efsa: 3000 },
    vc: { n: 'Vitamina C', u: 'mg', g: 'v', total: 1 },
    vd: { n: 'Vitamina D', u: 'µg', g: 'v', total: 1, efsa: 100 },
    ve: { n: 'Vitamina E', u: 'mg', g: 'v', lim: 'só suplementos e alimentos fortificados', efsa: 300 },
    b1: { n: 'Tiamina (B1)', u: 'mg', g: 'v' },
    b2: { n: 'Riboflavina (B2)', u: 'mg', g: 'v' },
    b3: { n: 'Niacina (B3)', u: 'mg', un: 'mg NE', g: 'v', lim: 'só suplementos e alimentos fortificados', efsaTx: '10 mg (ácido nicotínico) ou 900 mg (nicotinamida)' },
    b6: { n: 'Vitamina B6', u: 'mg', g: 'v', total: 1, efsa: 12 },
    b9: { n: 'Folato (B9)', u: 'µg', un: 'µg DFE', g: 'v', lim: 'só ácido fólico de suplementos e fortificados', efsa: 1000 },
    b12: { n: 'Vitamina B12', u: 'µg', g: 'v' },
    ca: { n: 'Cálcio', u: 'mg', g: 'm', total: 1, efsa: 2500 },
    fe: { n: 'Ferro', u: 'mg', g: 'm', total: 1, efsaTx: '40 mg (nível seguro)' },
    mg: { n: 'Magnésio', u: 'mg', g: 'm', lim: 'só suplementos e medicamentos', efsaTx: '250 mg (só suplementos)' },
    zn: { n: 'Zinco', u: 'mg', g: 'm', total: 1, efsa: 25 },
    p: { n: 'Fósforo', u: 'mg', g: 'm', total: 1 },
    k: { n: 'Potássio', u: 'mg', g: 'm', nat: 'ai' },
    na: { n: 'Sódio', u: 'mg', g: 'm', nat: 'ai', teto: 1 },
    cu: { n: 'Cobre', u: 'mg', g: 'm', total: 1, efsa: 5 },
    mn: { n: 'Manganês', u: 'mg', g: 'm', nat: 'ai', total: 1, efsaTx: '8 mg (nível seguro)' },
    se: { n: 'Selênio', u: 'µg', g: 'm', total: 1, efsa: 255 },
    /* só consulta: as tabelas de alimentos não trazem dado suficiente para somar */
    vk: { n: 'Vitamina K', u: 'µg', g: 'c', nat: 'ai' },
    io: { n: 'Iodo', u: 'µg', g: 'c', efsa: 600 },
    co: { n: 'Colina', u: 'mg', g: 'c', nat: 'ai' },
    b5: { n: 'Ácido pantotênico (B5)', u: 'mg', g: 'c', nat: 'ai' },
    bi: { n: 'Biotina (B7)', u: 'µg', g: 'c', nat: 'ai' },
    cr: { n: 'Cromo', u: 'µg', g: 'c', nat: 'ai' },
    mo: { n: 'Molibdênio', u: 'µg', g: 'c', efsa: 600 }
  };
  var VIT = ['va', 'vc', 'vd', 've', 'b1', 'b2', 'b3', 'b6', 'b9', 'b12'], MIN = ['ca', 'fe', 'mg', 'zn', 'p', 'k', 'na', 'cu', 'mn', 'se'], CONS = ['vk', 'io', 'co', 'b5', 'bi', 'cr', 'mo'];
  var CALC = VIT.concat(MIN);
  /* qualidade da dieta (aba própria, em nutri.js) */
  N.fb = { n: 'Fibra', u: 'g', g: 'q' }; N.sat = { n: 'Gordura saturada', u: 'g', g: 'q' }; N.al = { n: 'Açúcar livre', u: 'g', g: 'q' };
  var QUAL = ['fb', 'sat', 'al'], TUDO = CALC.concat(QUAL);

  /* ---------- recomendação por sexo e fase da vida (NASEM) ---------- */
  var COLS = ['va', 'vc', 'vd', 've', 'vk', 'b1', 'b2', 'b3', 'b6', 'b9', 'b12', 'b5', 'bi', 'co', 'ca', 'cr', 'cu', 'io', 'fe', 'mg', 'mn', 'mo', 'p', 'se', 'zn', 'k', 'na'];
  var RDA = {
    M9: [600, 45, 15, 11, 60, .9, .9, 12, 1, 300, 1.8, 4, 20, 375, 1300, 25, .7, 120, 8, 240, 1.9, 34, 1250, 40, 8, 2500, 1200],
    M14: [900, 75, 15, 15, 75, 1.2, 1.3, 16, 1.3, 400, 2.4, 5, 25, 550, 1300, 35, .89, 150, 11, 410, 2.2, 43, 1250, 55, 11, 3000, 1500],
    M19: [900, 90, 15, 15, 120, 1.2, 1.3, 16, 1.3, 400, 2.4, 5, 30, 550, 1000, 35, .9, 150, 8, 400, 2.3, 45, 700, 55, 11, 3400, 1500],
    M31: [900, 90, 15, 15, 120, 1.2, 1.3, 16, 1.3, 400, 2.4, 5, 30, 550, 1000, 35, .9, 150, 8, 420, 2.3, 45, 700, 55, 11, 3400, 1500],
    M51: [900, 90, 15, 15, 120, 1.2, 1.3, 16, 1.7, 400, 2.4, 5, 30, 550, 1000, 30, .9, 150, 8, 420, 2.3, 45, 700, 55, 11, 3400, 1500],
    M71: [900, 90, 20, 15, 120, 1.2, 1.3, 16, 1.7, 400, 2.4, 5, 30, 550, 1200, 30, .9, 150, 8, 420, 2.3, 45, 700, 55, 11, 3400, 1500],
    F9: [600, 45, 15, 11, 60, .9, .9, 12, 1, 300, 1.8, 4, 20, 375, 1300, 21, .7, 120, 8, 240, 1.6, 34, 1250, 40, 8, 2300, 1200],
    F14: [700, 65, 15, 15, 75, 1, 1, 14, 1.2, 400, 2.4, 5, 25, 400, 1300, 24, .89, 150, 15, 360, 1.6, 43, 1250, 55, 9, 2300, 1500],
    F19: [700, 75, 15, 15, 90, 1.1, 1.1, 14, 1.3, 400, 2.4, 5, 30, 425, 1000, 25, .9, 150, 18, 310, 1.8, 45, 700, 55, 8, 2600, 1500],
    F31: [700, 75, 15, 15, 90, 1.1, 1.1, 14, 1.3, 400, 2.4, 5, 30, 425, 1000, 25, .9, 150, 18, 320, 1.8, 45, 700, 55, 8, 2600, 1500],
    F51: [700, 75, 15, 15, 90, 1.1, 1.1, 14, 1.5, 400, 2.4, 5, 30, 425, 1200, 20, .9, 150, 8, 320, 1.8, 45, 700, 55, 8, 2600, 1500],
    F71: [700, 75, 20, 15, 90, 1.1, 1.1, 14, 1.5, 400, 2.4, 5, 30, 425, 1200, 20, .9, 150, 8, 320, 1.8, 45, 700, 55, 8, 2600, 1500],
    G14: [750, 80, 15, 15, 75, 1.4, 1.4, 18, 1.9, 600, 2.6, 6, 30, 450, 1300, 29, 1, 220, 27, 400, 2, 50, 1250, 60, 12, 2600, 1500],
    G19: [770, 85, 15, 15, 90, 1.4, 1.4, 18, 1.9, 600, 2.6, 6, 30, 450, 1000, 30, 1, 220, 27, 350, 2, 50, 700, 60, 11, 2900, 1500],
    G31: [770, 85, 15, 15, 90, 1.4, 1.4, 18, 1.9, 600, 2.6, 6, 30, 450, 1000, 30, 1, 220, 27, 360, 2, 50, 700, 60, 11, 2900, 1500],
    L14: [1200, 115, 15, 19, 75, 1.4, 1.6, 17, 2, 500, 2.8, 7, 35, 550, 1300, 44, 1.3, 290, 10, 360, 2.6, 50, 1250, 70, 13, 2500, 1500],
    L19: [1300, 120, 15, 19, 90, 1.4, 1.6, 17, 2, 500, 2.8, 7, 35, 550, 1000, 45, 1.3, 290, 9, 310, 2.6, 50, 700, 70, 12, 2800, 1500],
    L31: [1300, 120, 15, 19, 90, 1.4, 1.6, 17, 2, 500, 2.8, 7, 35, 550, 1000, 45, 1.3, 290, 9, 320, 2.6, 50, 700, 70, 12, 2800, 1500]
  };
  /* limite máximo tolerável (UL, NASEM): 9–13, 14–18, 19+; fósforo e cálcio mudam mais adiante */
  var UL = { va: [1700, 2800, 3000], vc: [1200, 1800, 2000], vd: [100, 100, 100], ve: [600, 800, 1000], b3: [20, 30, 35], b6: [60, 80, 100], b9: [600, 800, 1000], co: [2000, 3000, 3500],
    ca: [3000, 3000, 2500], fe: [40, 45, 45], mg: [350, 350, 350], zn: [23, 34, 40], p: [4000, 4000, 4000], cu: [5, 8, 10], mn: [6, 9, 11], se: [280, 400, 400], io: [600, 900, 1100], mo: [1100, 1700, 2000] };
  var FX = { 9: '9 a 13 anos', 14: '14 a 18 anos', 19: '19 a 30 anos', 31: '31 a 50 anos', 51: '51 a 70 anos', 71: '71 anos ou mais' };
  var faixa = function (i) { return i >= 71 ? 71 : i >= 51 ? 51 : i >= 31 ? 31 : i >= 19 ? 19 : i >= 14 ? 14 : 9; };
  var grupoTx = function (g) { var f = +g.slice(1); return { M: 'Homem', F: 'Mulher', G: 'Gestante', L: 'Lactante' }[g[0]] + ', ' + (/[GL]/.test(g[0]) && f === 14 ? 'até 18 anos' : FX[f]); };
  function rec(g, k) { var r = RDA[g]; return r ? r[COLS.indexOf(k)] : null; }
  function ul(g, k) {
    if (!UL[k]) return null; var f = +g.slice(1);
    if (k === 'ca' && f >= 51) return 2000;
    if (k === 'p') return g[0] === 'G' ? 3500 : f >= 71 ? 3000 : 4000;
    return UL[k][f >= 19 ? 2 : f >= 14 ? 1 : 0];
  }
  var SODIO = { alvo: 2000, sal: 393 }; /* limite de sódio (mg/dia) e mg de sódio por grama de sal */

  /* ---------- fontes ---------- */
  var REF = [
    ['NASEM. Dietary Reference Intakes: tabelas-resumo (Apêndice J do relatório de sódio e potássio). 2019', 'https://www.nationalacademies.org/read/25353/chapter/28', 'Recomendações e limites por sexo e idade. É a edição mais recente para vitaminas e minerais.'],
    ['Health Canada. Dietary reference intakes tables. Atualizada em 19/11/2025', 'https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables.html', 'Mesmos valores da NASEM, com as notas sobre vegetarianos, magnésio e sódio.'],
    ['EFSA. Overview on Tolerable Upper Intake Levels, versão 11. Agosto de 2025', 'https://www.efsa.europa.eu/sites/default/files/2024-05/ul-summary-report.pdf', 'Limites máximos europeus, revisados entre 2023 e 2025 (B6, selênio, ferro, manganês, vitaminas A, D e E).'],
    ['SBC, SBH e SBN. Diretriz Brasileira de Hipertensão Arterial. 2025', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13671149/', 'Sódio até 2 g e potássio a partir de 3,5 g por dia.'],
    ['Endocrine Society. Vitamin D for the Prevention of Disease. 2024', 'https://academic.oup.com/jcem/article/109/8/1907/7685305', 'Suplementação de vitamina D em quem não tem indicação de tratamento.'],
    ['COI. Consensus statement: dietary supplements and the high-performance athlete. 2018', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5867441/', 'Ferro, cálcio e vitamina D em atletas.']
  ];
  var cit = function () { return '<sup class="mi-ref">' + [].slice.call(arguments).join(', ') + '</sup>'; };
  var NOTA = {
    fe: 'Vegetarianos precisam de cerca de 1,8 vez mais, porque o ferro da dieta é menos absorvido' + cit(1, 2) + '. Em atletas, dose alta de ferro só com deficiência confirmada em exame' + cit(6) + '.',
    ca: 'Atletas com baixa disponibilidade de energia ou ciclo menstrual alterado: 1.500 mg por dia' + cit(6) + '.',
    vd: '15 µg = 600 UI. A comida sozinha raramente chega lá: boa parte vem do sol, então o plano pode aparecer abaixo sem haver deficiência. Até os 50 anos, a diretriz sugere não suplementar acima da recomendação sem indicação' + cit(5) + '. Atletas com baixa disponibilidade de energia: 1.500 a 2.000 UI' + cit(6) + '.',
    b12: 'Só existe naturalmente em alimentos de origem animal: confira em veganos e vegetarianos. Acima de 50 anos, a orientação é cobrir a maior parte com fortificados ou suplemento' + cit(1, 2) + '.',
    b9: 'Quem pode engravidar: 400 µg por dia de ácido fólico (suplemento ou fortificado), além do folato da comida' + cit(1) + '.',
    b6: 'Os limites divergem muito: 100 mg na NASEM' + cit(1) + ' e 12 mg na EFSA' + cit(3) + ', revisado em 2023. Vale conferir em quem usa pré-treino, ZMA ou complexo B.',
    na: 'A recomendação (1.500 mg) é a ingestão adequada, não uma meta a bater. O que importa é o teto: até 2.000 mg por dia, ou 5 g de sal' + cit(4) + '. Quem perde muito suor pode precisar de outra conta.',
    k: 'A diretriz brasileira de hipertensão orienta pelo menos 3.500 mg por dia, de preferência da comida, exceto em doença renal crônica' + cit(4) + '.',
    mg: 'O limite de 350 mg vale só para suplemento e medicamento: o magnésio da comida não entra nele' + cit(1, 2) + '.',
    vc: 'Fumantes precisam de 35 mg a mais por dia' + cit(1) + '.',
    se: 'A castanha-do-pará concentra muito e varia com o solo. Uma unidade costuma bastar; várias por dia podem passar do limite.',
    va: 'O limite conta só o retinol. Atenção a fígado e suplementos na gestação.',
    zn: 'O limite europeu (25 mg)' + cit(3) + ' é menor que o americano (40 mg)' + cit(1) + ': confira a soma em quem usa ZMA ou multivitamínico.',
    io: 'No Brasil, o sal é iodado. O app não soma porque as tabelas de alimentos não trazem iodo.'
  };

  /* ---------- composição dos alimentos ---------- */
  var DB = null, IDX = null, carregando = null, FALHOU = false;
  var FONTE = { T: 'TACO', U: 'USDA', I: 'IBGE', B: 'IBGE' };
  function lerLinha(s) { var a = s.split(';'), v = a[0].split(','), o = {}; DB.n.forEach(function (k, i) { o[k] = v[i] === '' || v[i] == null ? null : +v[i]; }); return o; }
  function carregar() {
    if (DB) return Promise.resolve(true);
    if (carregando) return carregando;
    FALHOU = false;
    carregando = fetch('micros.json?v=2').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      DB = j; IDX = new Map(); Object.keys(j.f).forEach(function (k) { var n = k.slice(0, k.lastIndexOf('|')); if (!IDX.has(n)) IDX.set(n, k); }); return true;
    }).catch(function () { FALHOU = true; return false; }).then(function (x) { carregando = null; return x; });
    return carregando;
  }
  var cache = new Map();
  function daBase(n, s) { var k = n + '|' + s; if (!DB.f[k]) k = IDX.get(n); if (!k) return null; if (!cache.has(k)) cache.set(k, lerLinha(DB.f[k])); return cache.get(k); }
  /* valores por 100 g; null = sem nenhum dado */
  function micDe(it, prof) {
    if (!DB || !it) return null;
    if (/^[UOR]$/.test(it.s || '')) {
      var b = BIB.find(function (x) { return x.n === it.n && (x.tipo === 'food' || x.tipo === 'rec'); });
      if (b && b.tipo === 'food') { if (!b.mi) return b.fb > 0 ? { fb: b.fb } : null; if (b.mi.fb == null && b.fb > 0) return Object.assign({}, b.mi, { fb: b.fb }); return b.mi; }
      if (b && b.tipo === 'rec' && !prof) {
        var m = 0, o = {}; TUDO.forEach(function (k) { o[k] = 0; });
        (b.ing || []).forEach(function (i) { var q = num(i.q) || 0, x = micDe(i, 1); m += q; TUDO.forEach(function (k) { if (o[k] == null) return; var v = x ? x[k] : null; if (v == null) { if (i.k * q > 1500) o[k] = null; return; } o[k] += v * q / 100; }); });
        var rend = num(b.rend) > 0 ? num(b.rend) : m; if (!(rend > 0)) return null;
        TUDO.forEach(function (k) { if (o[k] != null) o[k] = o[k] * 100 / rend; }); return o;
      }
      if (b) return null;
    }
    return daBase(it.n, it.s);
  }

  /* ---------- soma do plano ---------- */
  /* itens: [{ n, s, k, g }] em gramas; semDado: calorias comidas sem saber de quê. sup: [{ n, mi }] com o total do dia de cada suplemento */
  function somarItens(L, sal, sup, semDado) {
    var S = {}, kt = 0; TUDO.forEach(function (k) { S[k] = { v: 0, sup: 0, kc: 0, de: [], sem: [] }; });
    L.forEach(function (i) { var g = i.g, kc = i.k * g / 100, x = micDe(i); if (!(g > 0)) return; kt += kc;
      TUDO.forEach(function (k) { var v = x ? x[k] : null, s = S[k];
        if (v == null) { if (s.sem.indexOf(i.n) < 0) s.sem.push(i.n); return; }
        s.v += v * g / 100; s.kc += kc; if (v > 0) { var d = s.de.find(function (y) { return y.n === i.n; }); if (d) d.v += v * g / 100; else s.de.push({ n: i.n, v: v * g / 100 }); } }); });
    kt += semDado || 0;
    if (sal > 0) { S.na.v += sal * SODIO.sal; S.na.de.push({ n: 'Sal do preparo e da mesa (' + nf(sal, 1) + ' g)', v: sal * SODIO.sal }); }
    (sup || []).forEach(function (u) { CALC.forEach(function (k) { var v = u.mi && u.mi[k]; if (!(v > 0)) return; S[k].v += v; S[k].sup += v; S[k].de.push({ n: u.n, v: v, sup: 1 }); }); });
    TUDO.forEach(function (k) { S[k].cob = kt > 0 ? S[k].kc / kt : 0; S[k].de.sort(function (a, b) { return b.v - a.v; }); });
    S._k = kt; return S;
  }
  function itensPlano(pl) { var L = []; pl.refeicoes.forEach(function (r) { opAtual(r).itens.forEach(function (it) { L.push({ n: it.n, s: it.s, k: it.k, g: gramasItem(it) }); }); }); return L; }
  function supDia(a) { return window.SL_NUTRI ? SL_NUTRI.supDia(a) : []; }
  function somarPlano(a, tipo) { return somarItens(itensPlano(planoDe(a, tipo)), perfil(a).sal, supDia(a)); }
  /* quem é o aluno para a diretriz */
  function perfil(a) {
    var d = a.dados || {}, M = (a.dieta && a.dieta.micro) || {}, i = idadeDe(d), F = d.sexo === 'F';
    var g = null; if (d.sexo && isFinite(i) && i >= 9) g = (F && M.fase && i >= 14 && i <= 50 ? M.fase : F ? 'F' : 'M') + faixa(i);
    var veg = M.veg != null ? !!M.veg : (function () { try { return sugRestr(a).veg; } catch (e) { return false; } })();
    return { g: g, F: F, idade: i, fase: M.fase || '', veg: veg, sal: num(M.sal) || 0, falta: !d.sexo ? 'sexo' : !isFinite(i) ? 'idade' : i < 9 ? 'nova' : '' };
  }
  function alvo(P, k) { var r = rec(P.g, k); if (k === 'fe' && P.veg) r = Math.round(r * 1.8 * 10) / 10; return r; }
  function estado(P, k, s) {
    var r = alvo(P, k), t = N[k], L = ul(P.g, k);
    if (t.teto) return s.v > SODIO.alvo ? 'acima' : s.cob < .8 ? 'dado' : 'ok';
    if (t.total && L && s.v > L) return 'acima';
    if (!t.total && L && s.sup > L) return 'acima';   /* limite que só conta a parte do suplemento */
    if (Math.round(s.v / r * 100) >= 95) return 'ok'; /* diferença menor que a precisão das tabelas */
    if (s.cob < .8) return 'dado';
    return 'baixo';
  }

  /* ---------- texto e números ---------- */
  function nf(v, c) { return (+v).toLocaleString('pt-BR', { maximumFractionDigits: c == null ? 0 : c }); }
  function vf(v) { v = +v; return nf(v, v >= 100 ? 0 : v >= 10 ? 1 : v >= 1 ? 1 : 2); }
  var unid = function (k) { return N[k].u; };
  var ALVO_TX = { ok: 'na recomendação', baixo: 'abaixo', acima: 'acima do limite', dado: 'dado incompleto' };

  var txE = function (k, e) { return k === 'na' && e === 'ok' ? 'dentro do limite' : ALVO_TX[e]; };

  /* ---------- a aba ---------- */
  var pane0 = window.paneDieta;
  var ABAS = [['', 'Refeições', null], ['micro', 'Micronutrientes', desenhar]];
  window.SL_ABAS_DIETA = ABAS;
  window.paneDieta = function (p, a) {
    if (!a || a.dieta.off) return pane0.apply(this, arguments);
    var at = ABAS.find(function (x) { return x[0] === (UI.dietaAba || ''); }) || ABAS[0];
    if (!at[2]) pane0.apply(this, arguments); else at[2](p, a);
    var s = document.createElement('div'); s.className = 'mi-seg'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Partes da dieta');
    s.innerHTML = ABAS.map(function (x) { return '<button type="button" data-act="miAba" data-v="' + x[0] + '" aria-pressed="' + (x === at) + '">' + x[1] + '</button>'; }).join('');
    p.insertBefore(s, p.firstChild); mostrarAba(s);
  };
  function mostrarAba(s) { var b = s.querySelector('[aria-pressed="true"]'); if (b) s.scrollLeft = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2; }
  ACT.miAba = function (el) { var y = window.scrollY; UI.dietaAba = el.dataset.v; renderPane(); window.scrollTo(0, y); var b = document.querySelector('.mi-seg [aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); };

  /* o que está sendo mostrado: o plano ou a média do que ele comeu */
  var fonte = function (a) { return UI.miFonte === 'comeu' && window.SL_NUTRI && !a._rasc ? 'comeu' : 'plano'; };
  function dados(a) { if (fonte(a) === 'comeu') { var C = SL_NUTRI.comeu(a, 7); return C.S ? { S: C.S, C: C } : { S: null, C: C }; } return { S: somarPlano(a, UI.plano) }; }
  function desenhar(p, a) {
    if (!DB) {
      p.innerHTML = FALHOU ? '<div class="block"><h3>Não deu para abrir a composição dos alimentos</h3><p class="note">Confira a internet e tente de novo.</p><div class="btns" style="margin-top:10px"><button class="btn btn-ink btn-sm" type="button" data-act="miDeNovo">Tentar de novo</button></div></div>' : '<div class="block" role="status"><p class="note">Abrindo a composição dos alimentos…</p></div>';
      if (!FALHOU) carregar().then(function () { var c = cur(); if (UI.dietaAba === 'micro' && c && c.id === a.id && UI.sec === 'dieta') renderPane(); });
      return;
    }
    var D = a.dieta, ciclo = D.ciclo.ativa; if (!ciclo) UI.plano = 'unico'; else if (UI.plano !== 'unico' && cicloTipos(D).indexOf(UI.plano) < 0) UI.plano = 'alto';
    var P = perfil(a), F = fonte(a), DD = dados(a), S = DD.S, vazio = !S || !(S._k > 0);
    var temReg = Object.keys(((a.registros || {}).dieta) || {}).length > 0 && !a._rasc;
    var dias = temReg ? '<div class="mi-ft" role="group" aria-label="O que somar"><button type="button" class="opt card' + (F === 'plano' ? ' on' : '') + '" aria-pressed="' + (F === 'plano') + '" data-act="miFonte" data-v="plano">No plano</button><button type="button" class="opt card' + (F === 'comeu' ? ' on' : '') + '" aria-pressed="' + (F === 'comeu') + '" data-act="miFonte" data-v="comeu">O que comeu, 7 dias</button></div>' : '';
    dias += ciclo && F === 'plano' ? '<div class="opts" style="margin-bottom:12px">' + TIPOS.filter(function (t) { return cicloTipos(D).indexOf(t[0]) >= 0; }).concat([['unico', 'Plano base']]).map(function (t) { return '<button class="opt card' + (UI.plano === t[0] ? ' on' : '') + '" type="button" data-act="tipoPlano" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' : '';
    var quem = '<div class="block mi-quem"><div class="mi-qh"><div><h3>' + (F === 'comeu' ? 'Micronutrientes do que ele comeu' : 'Micronutrientes do plano') + '</h3><span class="note">' + (P.g ? 'Referência: ' + grupoTx(P.g).toLowerCase() : 'Referência pelo sexo e pela idade') + '</span></div><button class="btn btn-ink btn-sm" type="button" data-act="miDir">Conferir diretriz</button></div>';
    if (!P.g) {
      p.innerHTML = dias + quem + '<p class="note" style="margin-top:10px">' + (P.falta === 'nova' ? 'As referências do app começam aos 9 anos. Abaixo disso, a conta precisa ser feita com as tabelas pediátricas.' : 'Preencha ' + (P.falta === 'sexo' ? 'o sexo' : 'a data de nascimento ou a idade') + ' na Ficha para comparar o plano com a recomendação. A diretriz já pode ser consultada.') + '</p></div>'; return;
    }
    quem += '<div class="opts" style="margin-top:12px">' + (P.F && P.idade >= 14 && P.idade <= 50 ? [['G', 'Gestante'], ['L', 'Lactante']].map(function (x) { return '<button class="opt sm' + (P.fase === x[0] ? ' on' : '') + '" type="button" aria-pressed="' + (P.fase === x[0]) + '" data-act="miFase" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') : '') +
      '<button class="opt sm' + (P.veg ? ' on' : '') + '" type="button" aria-pressed="' + P.veg + '" data-act="miVeg">Vegetariano</button></div></div>';
    if (vazio && F === 'comeu') { p.innerHTML = dias + quem + '<div class="block"><p class="note">' + DD.C.msg + '</p></div>'; return; }
    if (vazio) { p.innerHTML = dias + quem + '<div class="block"><p class="note">Adicione alimentos em Refeições. As vitaminas e os minerais do dia aparecem aqui, somados.</p></div>'; return; }
    var G = { acima: [], baixo: [], dado: [], ok: [] }; CALC.forEach(function (k) { G[estado(P, k, S[k])].push(k); });
    var pct = function (k) { return S[k].v / (N[k].teto ? SODIO.alvo : alvo(P, k)); };
    G.baixo.sort(function (x, y) { return pct(x) - pct(y); }); G.dado.sort(function (x, y) { return pct(x) - pct(y); });
    var linha = function (k) {
      var s = S[k], e = estado(P, k, s), t = N[k], r = t.teto ? SODIO.alvo : alvo(P, k), q = pct(k);
      return '<button class="mi-l mi-' + e + '" type="button" data-act="miVer" data-k="' + k + '"><span class="mi-n">' + t.n + '</span><span class="mi-v"><b>' + vf(s.v) + '</b> ' + (t.teto ? 'até ' : 'de ') + vf(r) + ' ' + unid(k) + '</span><span class="mi-b" aria-hidden="true"><i style="width:' + Math.max(1.5, Math.min(100, q * 100)).toFixed(1) + '%"></i></span><span class="mi-p">' + nf(q * 100) + '%</span><span class="sr-only">, ' + txE(k, e) + '</span></button>';
    };
    var bloco = function (t, sub, L) { return L.length ? '<section class="block mi-bl"><h3>' + t + ' <span class="mi-c">' + L.length + '</span></h3><p class="note">' + sub + '</p>' + L.map(linha).join('') + '</section>' : ''; };
    p.innerHTML = dias + quem +
      '<div class="kpis"><div class="kpi"><span class="kv">' + G.ok.length + '<small>de ' + CALC.length + '</small></span><span class="kl">na recomendação</span></div><div class="kpi"><span class="kv">' + G.baixo.length + '</span><span class="kl">abaixo</span></div><div class="kpi"><span class="kv">' + (G.acima.length || G.dado.length) + '</span><span class="kl">' + (G.acima.length ? 'acima do limite' : 'dado incompleto') + '</span></div></div>' +
      bloco('Acima do limite', 'Toque para ver de onde vem e qual limite foi usado.', G.acima) +
      bloco('Abaixo da recomendação', 'Toque para ver o que o plano já tem e o que dá para incluir.', G.baixo) +
      bloco('Dado incompleto', 'Parte dos alimentos do plano não tem esse valor nas tabelas. O número real pode ser maior.', G.dado) +
      bloco('Na recomendação', 'O dia chega a pelo menos 95% da recomendação. No sódio, fica dentro do limite.', G.ok) +
      '<p class="note mi-rod">' + (F === 'comeu' ? DD.C.msg + ' ' : 'A soma usa a opção marcada em cada refeição, sem as substituições, e os suplementos cadastrados. ') + 'Sódio não inclui o sal do preparo, a não ser que você informe em Sódio. Ficar abaixo da recomendação num dia não é diagnóstico de deficiência: isso depende de exame e avaliação. <button class="mi-lk" type="button" data-act="miFontes">Como o app calcula</button></p>';
  }
  function gravar(f) { var a = cur(); if (!a) return; a.dieta.micro = a.dieta.micro || {}; f(a.dieta.micro, a); touch(a); }
  function redesenha() { var y = window.scrollY; renderPane(); window.scrollTo(0, y); }
  ACT.miFonte = function (el) { UI.miFonte = el.dataset.v; redesenha(); };
  ACT.miDeNovo = function () { FALHOU = false; renderPane(); };
  ACT.miFase = function (el) { gravar(function (m) { m.fase = m.fase === el.dataset.v ? '' : el.dataset.v; }); redesenha(); };
  ACT.miVeg = function () { var v = perfil(cur()).veg; gravar(function (m) { m.veg = !v; }); redesenha(); };

  /* ---------- um nutriente: de onde vem, o que incluir, o que diz a diretriz ---------- */
  var CARNE = /^(Carnes|Frango|Suína|Peixes)$/, INTEIROS = /^(Cereais|Leguminosas|Carnes|Frango|Suína|Peixes|Ovos|Laticínios|Frutas|Verduras|Tubérculos|Oleaginosas)$/;
  var PORC = { Cereais: 60, Leguminosas: 160, Carnes: 100, Frango: 100, 'Suína': 100, Peixes: 100, Ovos: 100, 'Laticínios': 200, Frutas: 130, Verduras: 80, 'Tubérculos': 150, Oleaginosas: 20 };
  function porcao(f) {
    var n = norm(f.n); if (/castanha do para/.test(n)) return 5; if (/^gema/.test(n)) return 34; if (/^coco/.test(n)) return 30; if (/^edamame/.test(n)) return 100; if (/codorna/.test(n)) return 40; if (/^(semente|linhaca|chia)/.test(n)) return 15; if (/^alho|^pasta|^tahine/.test(n)) return /^alho/.test(n) ? 5 : 20;
    if (/^queijo|^requeij|^creme|^manteiga/.test(n)) return 30; if (/ em po/.test(n)) return 25; if (/cozid|quinoa/.test(n) && f.cat === 'Cereais') return 120; if (f.cat === 'Frutas' && f.u >= 40 && f.u <= 250) return f.u; if (/seca?o?$|passa/.test(n) && f.cat === 'Frutas') return 30;
    if (f.cat === 'Cereais' && f.u >= 15 && f.u <= 100) return f.u * (f.u < 30 ? 2 : 1); return PORC[f.cat] || 100;
  }
  function incluir(a, P, k) {
    var R; try { R = sugRestr(a); } catch (e) { R = { nao: [] }; }
    var tem = new Set(); planoDe(a, UI.plano).refeicoes.forEach(function (r) { opAtual(r).itens.forEach(function (i) { tem.add(i.n); }); });
    var c = {}, L = FOODS.filter(function (f) { return f.s === 'N' && INTEIROS.test(f.cat) && !(P.veg && CARNE.test(f.cat)) && !/ cr[ua]$|sashimi|nuggets|empanad|bacon|salame|mortadela|salsicha|calabresa|toscana|presunto|frit[ao]|cream cracker|farinha|biscoito/.test(norm(f.n)) && !tem.has(f.n) && !evita(f.n, R); })
      .map(function (f) { var x = daBase(f.n, 'N'), g = porcao(f); return { f: f, g: g, v: x && x[k] != null ? x[k] * g / 100 : 0 }; }).filter(function (x) { return x.v >= (k === 'fb' ? 25 : alvo(P, k)) * .08; })
      /* o que se come pouco no dia a dia fica no fim da lista */
      .sort(function (x, y) { var w = function (z) { return z.v * (/^(polvo|lula|coracao|figado|soja|edamame|linguado)/.test(norm(z.f.n)) ? .15 : 1); }; return w(y) - w(x); });
    return L.filter(function (x) { var w = norm(x.f.n).split(' ')[0]; c[w] = (c[w] || 0) + 1; return c[w] <= 1; }).slice(0, 6);
  }
  function evita(n, R) { try { return sugEvita(n, R); } catch (e) { return false; } }
  function refLinhas(g, k, veg) {
    var t = N[k], r = rec(g, k), L = ul(g, k), ad = +g.slice(1) >= 19;
    return '<div class="rows"><div class="r"><span>' + (t.nat === 'ai' ? 'Ingestão adequada' : 'Recomendação') + '</span><b>' + vf(k === 'fe' && veg ? r * 1.8 : r) + ' ' + (t.un || t.u) + (k === 'fe' && veg ? ' (vegetariano)' : '') + '</b></div>' +
      (t.teto ? '<div class="r"><span>Limite usado no app</span><b>' + vf(SODIO.alvo) + ' mg</b></div>' : '') +
      '<div class="r"><span>Limite máximo (NASEM)</span><b>' + (k === 'na' ? 'reduzir se passar de ' + (+g.slice(1) >= 14 ? '2.300' : '1.800') + ' mg' : L ? vf(L) + ' ' + t.u : 'não definido') + '</b></div>' +
      (ad && (t.efsa || t.efsaTx) ? '<div class="r"><span>Limite máximo (EFSA)</span><b>' + (t.efsaTx || vf(t.efsa) + ' ' + t.u) + '</b></div>' : '') +
      (t.lim ? '<div class="r"><span>O limite vale para</span><b>' + t.lim + '</b></div>' : '') + '</div>';
  }
  function incHTML(I, u) {
    return I.length ? '<div class="block mi-in"><h3>O que dá para incluir</h3><p class="note">Fontes da base, pela porção. O que está na anamnese como “não come” fica de fora. Toque para adicionar ao plano.</p>' + I.map(function (x) { return '<button class="mi-a" type="button" data-act="miAdd" data-f="' + x.f.id + '"><span>' + esc(x.f.n) + '<em>' + nf(x.g) + ' g · ' + nf(x.f.k * x.g / 100) + ' kcal</em></span><b>+' + vf(x.v) + ' ' + u + '</b></button>'; }).join('') + '</div>' : '';
  }
  ACT.miVer = function (el) {
    var a = cur(), k = el.dataset.k, P = perfil(a), S = dados(a).S, s = S && S[k], t = N[k], r = t.teto ? SODIO.alvo : alvo(P, k), e = estado(P, k, s), I = e === 'baixo' || e === 'dado' ? incluir(a, P, k) : [], mx = s.de[0] ? s.de[0].v : 1, EX = window.SL_NUTRI ? SL_NUTRI.exDe(a, k) : '';
    openSheet({ title: t.n, tall: true, body:
      '<div class="mi-top"><b>' + vf(s.v) + '</b><span>' + (t.teto ? 'até ' : 'de ') + vf(r) + ' ' + (t.un || t.u) + ' por dia · ' + nf(s.v / r * 100) + '% · ' + txE(k, e) + '</span></div>' +
      (k === 'na' ? '<label class="campo">Sal do preparo e da mesa, por dia (g)<input id="miSal" inputmode="decimal" value="' + (P.sal ? nf(P.sal, 1) : '') + '" placeholder="ex.: 4"><span class="hint">1 g de sal tem 393 mg de sódio. 1 colher de chá rasa tem cerca de 5 g.</span></label>' : '') +
      (s.de.length ? '<div class="block mi-de"><h3>' + (fonte(a) === 'comeu' ? 'De onde veio, por dia' : 'De onde vem no plano') + '</h3>' + s.de.slice(0, 6).map(function (d) { return '<div class="mi-d"><span>' + esc(d.n) + '</span><b>' + vf(d.v) + ' ' + t.u + '</b><i aria-hidden="true"><u style="width:' + (d.v / mx * 100).toFixed(0) + '%"></u></i></div>'; }).join('') + '</div>' : '') +
      EX +
      incHTML(I, t.u) +
      (s.sem.length ? '<details class="block"><summary><h3>Sem dado de ' + t.n.toLowerCase().replace(/ \(b/, ' (B').replace('vitamina ', 'vitamina ').replace(/vitamina ([a-e])/, function (m, x) { return 'vitamina ' + x.toUpperCase(); }) + ' (' + s.sem.length + ')</h3></summary><p class="note" style="margin-top:8px">' + s.sem.map(esc).join(' · ') + '. Não entram na soma. Em alimento próprio, dá para informar pelo rótulo na aba Alimentos.</p></details>' : '') +
      '<div class="block"><h3>Diretriz</h3><p class="note" style="margin-bottom:6px">' + grupoTx(P.g) + '</p>' + refLinhas(P.g, k, P.veg) + (NOTA[k] ? '<p class="mi-nt">' + NOTA[k] + '</p>' : '') + '</div>',
      foot: '<button class="btn btn-line" type="button" data-act="miDir" data-troca="1">Diretriz completa e fontes</button><button class="btn btn-ink" type="button" data-act="closeSheet">Fechar</button>',
      onMount: function () { var i = $('miSal'); if (i) i.onchange = function () { var v = num(i.value); gravar(function (m) { m.sal = v > 0 && v <= 30 ? v : 0; }); redesenha(); toast('Sal considerado no sódio do dia'); }; } });
  };
  ACT.miAdd = function (el) {
    var a = cur(), f = findFood(el.dataset.f), R = planoDe(a, UI.plano).refeicoes; if (!f) return;
    swapSheet(function () { openSheet({ title: 'Em qual refeição?', body: '<p class="note">' + esc(f.n) + '. Depois você ajusta a quantidade.</p><div class="lst">' + R.map(function (r, i) { return '<button class="li" type="button" data-mr="' + i + '"><span class="li-m"><span class="li-t">' + esc(r.nome) + '</span><span class="li-s">' + fk(somaRef(r).k) + ' kcal' + (r.quando ? ' · ' + esc(r.quando) : '') + '</span></span></button>'; }).join('') + '</div>',
      onMount: function (sh) { sh.querySelectorAll('[data-mr]').forEach(function (b) { b.onclick = function () { swapSheet(function () { itemSheet(a, R[+b.dataset.mr], null, f); }); }; }); } }); });
  };

  /* ---------- conferir diretriz ---------- */
  function refsHTML() { return '<ol class="mi-refs">' + REF.map(function (r) { return '<li><a href="' + r[1] + '" target="_blank" rel="noopener">' + r[0] + '</a><span>' + r[2] + '</span></li>'; }).join('') + '</ol>'; }
  function diretriz(g0, veg) {
    var g = g0 || 'F19', q = g[0], f = +g.slice(1);
    var corpo = function () {
      var fs = /[GL]/.test(q) ? [14, 19, 31] : [9, 14, 19, 31, 51, 71]; if (fs.indexOf(f) < 0) f = f > 31 ? 31 : 14; g = q + f;
      var tab = function (t, L) { return '<table class="mi-t"><caption>' + t + '</caption><thead><tr><th scope="col">Nutriente</th><th scope="col">Por dia</th><th scope="col">Limite</th></tr></thead><tbody>' + L.map(function (k) { var x = N[k], u = ul(g, k); return '<tr><th scope="row">' + x.n + '</th><td><b>' + vf(rec(g, k)) + '</b> ' + (x.un || x.u) + (x.nat === 'ai' ? '*' : '') + '</td><td>' + (k === 'na' ? '2.000 mg' + cit(4) : u ? vf(u) + ' ' + x.u + (x.total || k === 'co' || k === 'io' || k === 'mo' ? '' : '†') : 'não definido') + '</td></tr>'; }).join('') + '</tbody></table>'; };
      return '<div class="opts" role="group" aria-label="Quem">' + [['F', 'Mulher'], ['M', 'Homem'], ['G', 'Gestante'], ['L', 'Lactante']].map(function (x) { return '<button class="opt' + (q === x[0] ? ' on' : '') + '" type="button" aria-pressed="' + (q === x[0]) + '" data-q="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="opts" role="group" aria-label="Idade" style="margin-top:8px">' + fs.map(function (x) { return '<button class="opt sm' + (f === x ? ' on' : '') + '" type="button" aria-pressed="' + (f === x) + '" data-f="' + x + '">' + (fs.length === 3 && x === 14 ? 'até 18' : FX[x].replace(' anos', '').replace(' ou mais', '+').replace(' a ', '–')) + '</button>'; }).join('') + '</div>' +
        tab('Vitaminas', VIT) + tab('Minerais', MIN) + tab('Só consulta (o app não soma)', CONS) +
        '<p class="note">Valores da NASEM' + cit(1, 2) + '. * Ingestão adequada: usada quando faltam estudos para uma recomendação. † O limite não conta o que vem naturalmente da comida (na vitamina A, conta só o retinol).</p>' +
        '<div class="block mi-esp"><h3>Limites da Europa, para adultos</h3><p class="note">A EFSA revisou vários entre 2023 e 2025' + cit(3) + '. Quando for menor, serve de alerta para suplementos.</p><div class="rows">' + ['b6', 've', 'zn', 'se', 'cu', 'mn', 'fe', 'io', 'mg', 'ca', 'vd', 'va', 'b9', 'b3'].map(function (k) { return '<div class="r"><span>' + N[k].n + '</span><b>' + (N[k].efsaTx || vf(N[k].efsa) + ' ' + N[k].u) + '</b></div>'; }).join('') + '</div></div>' +
        '<div class="block mi-esp"><h3>Situações que mudam a conta</h3>' + ['fe', 'ca', 'vd', 'b12', 'b9', 'na', 'k', 'vc', 'mg', 'b6'].map(function (k) { return '<p><b>' + N[k].n + '.</b> ' + NOTA[k] + '</p>'; }).join('') + '</div>' +
        '<div class="block mi-esp"><h3>Fontes</h3>' + refsHTML() + '<p class="note">Conferidas em ' + CONFERIDO + '. A NASEM está revisando só os macronutrientes; para vitaminas e minerais, estes valores seguem em vigor. São referências para pessoas saudáveis: doença, exame alterado e medicamento pedem conduta individual do nutricionista ou do médico.</p></div>';
    };
    openSheet({ title: 'Diretriz de micronutrientes', tall: true, body: corpo(), foot: '<button class="btn btn-ink btn-full" type="button" data-act="closeSheet">Fechar</button>', onMount: function () {
      var B = $('shB'); B.addEventListener('click', function (e) { var x = e.target.closest('[data-q],[data-f]'); if (!x || !B.contains(x)) return; var foco = x.dataset.q ? '[data-q="' + x.dataset.q + '"]' : '[data-f="' + x.dataset.f + '"]'; if (x.dataset.q) q = x.dataset.q; else f = +x.dataset.f; var y = B.scrollTop; B.innerHTML = corpo(); B.scrollTop = y; var n = B.querySelector(foco); if (n) n.focus({ preventScroll: true }); }); } });
  }
  ACT.miDir = function (el) { var a = UI.alunoId ? cur() : null, P = a ? perfil(a) : {}; if (el && el.dataset.troca) swapSheet(function () { diretriz(P.g, P.veg); }); else diretriz(P.g, P.veg); };
  ACT.miFontes = function () {
    openSheet({ title: 'Como o app calcula', tall: true, body: '<div class="block mi-esp"><h3>Composição dos alimentos</h3><p>Minerais e vitaminas A e C dos alimentos brasileiros vêm da <b>TACO</b> (4ª edição, NEPA/Unicamp, 2011) sempre que ela tem o valor.</p><p>Vitaminas do complexo B, D, E, B12, folato e selênio vêm do alimento equivalente na tabela da <b>USDA</b> (SR 28) ou do <b>IBGE</b> (POF 2008–2009), ajustados pela matéria seca. A TACO não analisou vários deles.</p><p>Preparações do IBGE usam os valores do próprio IBGE. Em leite, queijo e iogurte, a vitamina D entra sem fortificação, como é o comum aqui.</p></div>' +
      '<div class="block mi-esp"><h3>O que pode sair diferente do real</h3><p>Produtos fortificados mudam por marca. Achocolatados, cereais e barras ficam sem dado até você informar o rótulo em Alimentos.</p><p>Farinha de trigo e de milho no Brasil têm ferro e ácido fólico adicionados: massas e fubá podem ter mais do que aparece aqui.</p><p>Solo, preparo e porção mudam o teor. Use como apoio para montar o plano, não como medida exata.</p></div>' +
      '<div class="block mi-esp"><h3>O que ele comeu</h3><p>É a média dos dias em que marcou pelo menos 70% das refeições. Refeição parcial, troca e o que comeu a mais entram na conta. O que não dá para identificar conta só nas calorias.</p></div>' +
      '<div class="block mi-esp"><h3>Quando aparece “dado incompleto”</h3><p>Quando os alimentos sem o valor somam mais de 20% das calorias do plano e o total não chegou à recomendação.</p></div>',
      foot: '<button class="btn btn-ink btn-full" type="button" data-act="closeSheet">Fechar</button>' });
  };

  /* ---------- alimento próprio: vitaminas e minerais do rótulo ---------- */
  var CAMPOS = ['sat', 'al'].concat(CALC), NR = { sat: 'Gorduras saturadas', al: 'Açúcares adicionados' };
  var campos = function (mi, so) { return (so || CAMPOS).map(function (k) { var v = mi && mi[k]; return '<label class="campo">' + (NR[k] || N[k].n) + ' (' + N[k].u + ')<input data-mi="' + k + '" inputmode="decimal" value="' + (v != null ? String(Math.round(v * 1000) / 1000).replace('.', ',') : '') + '"></label>'; }).join(''); };
  var lerCampos = function (raiz, por) { var o = {}, tem = false; raiz.querySelectorAll('[data-mi]').forEach(function (i) { var v = i.value.trim() === '' ? NaN : num(i.value); if (isFinite(v) && v >= 0) { o[i.dataset.mi] = v / por * 100; tem = true; } else o[i.dataset.mi] = null; }); return tem ? o : null; };
  window.SL_MICRO = {
    N: N, CALC: CALC, incluir: incluir, incHTML: incHTML, fonte: fonte, dados: dados, REF: REF, SODIO: SODIO, carregar: carregar, pronto: function () { return !!DB; }, somarItens: somarItens, somarPlano: somarPlano, itensPlano: itensPlano, perfil: perfil, alvo: alvo, estado: estado, ul: ul, rec: rec, vf: vf, nf: nf, campos: campos, lerCampos: lerCampos, micDe: micDe, gravar: gravar, redesenha: redesenha, porcao: porcao, evita: evita,
    rotulo: function () { return '<details class="block mi-rot"><summary><h3>Mais dados do rótulo (opcional)</h3></summary><p class="note" style="margin:6px 0 10px">Na mesma porção informada acima. Em branco conta como “sem dado”.</p><div class="form">' + campos() + '</div></details>'; },
    ler: function (po) { var B = $('shB'); return B ? lerCampos(B, po) : null; },
    /* Open Food Facts guarda tudo em gramas por 100 g */
    off: function (n) {
      var K = { va: 'vitamin-a', vc: 'vitamin-c', vd: 'vitamin-d', ve: 'vitamin-e', b1: 'vitamin-b1', b2: 'vitamin-b2', b3: 'vitamin-pp', b6: 'vitamin-b6', b9: 'vitamin-b9', b12: 'vitamin-b12', ca: 'calcium', fe: 'iron', mg: 'magnesium', zn: 'zinc', p: 'phosphorus', k: 'potassium', na: 'sodium', cu: 'copper', mn: 'manganese', se: 'selenium', sat: 'saturated-fat', al: 'added-sugars' }, o = {}, tem = false;
      CAMPOS.forEach(function (k) { var v = num(n[K[k] + '_100g']); v = isFinite(v) && v >= 0 ? v * (N[k].u === 'g' ? 1 : N[k].u === 'µg' ? 1e6 : 1e3) : null; if (v != null) tem = true; o[k] = v; }); return tem ? o : null;
    }
  };
  var ver0 = window.verAlimento;
  if (typeof ver0 === 'function') window.verAlimento = function (f) {
    ver0.apply(this, arguments);
    var B = $('shB'); if (!B) return; var d = document.createElement('details'); d.className = 'block mi-food';
    d.innerHTML = '<summary><h3>Vitaminas e minerais em 100 g</h3></summary><div class="mi-fb"><p class="note" role="status">Abrindo…</p></div>'; B.appendChild(d);
    var enche = function () {
      var x = micDe(f), C = d.querySelector('.mi-fb'), ks = x ? CALC.filter(function (k) { return x[k] != null; }) : [];
      C.innerHTML = (!DB ? '<p class="note">Não deu para abrir agora. Confira a internet.</p>' : ks.length ? '<div class="rows">' + ks.map(function (k) { return '<div class="r"><span>' + N[k].n + '</span><b>' + vf(x[k]) + ' ' + N[k].u + '</b></div>'; }).join('') + '</div>' + (ks.length < CALC.length ? '<p class="note">Sem dado: ' + CALC.filter(function (k) { return ks.indexOf(k) < 0; }).map(function (k) { return N[k].n; }).join(', ') + '.</p>' : '') : '<p class="note">Este alimento não tem vitaminas e minerais nas tabelas.</p>') +
        (f.tipo === 'food' ? '<div class="btns" style="margin-top:10px"><button class="btn btn-line btn-sm" type="button" id="miEd">Informar pelo rótulo</button></div>' : '');
      var e = $('miEd'); if (e) e.onclick = function () { swapSheet(function () { editar(f); }); };
    };
    d.addEventListener('toggle', function () { if (d.open) carregar().then(enche); });
  };
  function porP(mi, po) { if (!mi) return null; var o = {}; CAMPOS.forEach(function (k) { o[k] = mi[k] == null ? null : mi[k] * po / 100; }); return o; }
  function editar(f) {
    openSheet({ title: esc(f.n), tall: true, body: '<p class="note">Copie do rótulo. Informe a porção da embalagem e os valores dessa porção.</p><label class="campo">Porção (g ou ml)<input id="miPo" inputmode="decimal" value="' + nf(f.u || 100, 1) + '"></label><div class="form">' + campos(porP(f.mi, f.u || 100)) + '</div>',
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="miOk">Salvar</button>',
      onMount: function () { var B = $('shB'); B.addEventListener('input', function (e) { if (e.target.dataset.mi) e.target.dataset.tq = '1'; });
        /* mudou a porção: o que veio salvo acompanha; o que foi digitado agora fica como está */
        $('miPo').onchange = function () { var po = num($('miPo').value), x = po > 0 && porP(f.mi, po); if (x) B.querySelectorAll('[data-mi]').forEach(function (i) { if (!i.dataset.tq && x[i.dataset.mi] != null) i.value = String(Math.round(x[i.dataset.mi] * 1000) / 1000).replace('.', ','); }); };
        $('miOk').onclick = function () { var po = num($('miPo').value); if (!(po > 0)) { toast('Informe a porção'); return $('miPo').focus(); } var m = lerCampos($('shB'), po); if (m) f.mi = m; else delete f.mi; salvarBib(f).then(function () { closeSheet(); render(); toast('Vitaminas e minerais salvos'); }); }; } });
  }

  /* botão da diretriz também na aba Alimentos, sem precisar de aluno */
  var al0 = window.renderAlimentos;
  if (typeof al0 === 'function') window.renderAlimentos = function (v) {
    al0.apply(this, arguments); var q = $('alL'); if (!q) return;
    var b = document.createElement('div'); b.className = 'btns'; b.style.marginTop = '12px'; b.innerHTML = '<button class="btn btn-line" type="button" data-act="miDir">Diretriz de vitaminas e minerais</button>'; q.after(b);
  };

  var css = document.createElement('style'); css.textContent =
    '.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.mi-seg{position:relative;display:flex;overflow-x:auto;scrollbar-width:none;gap:4px;padding:4px;margin:0 0 12px;background:var(--card);border:1px solid var(--rule);border-radius:999px}' +
    '.mi-seg::-webkit-scrollbar{display:none}.mi-ft{display:flex;gap:8px;margin:0 0 12px}.mi-ft .opt{flex:1;min-height:44px}.mi-seg button{flex:1 0 auto;padding:0 15px;min-height:44px;border:0;border-radius:999px;background:transparent;color:var(--ink-2);font:inherit;font-size:14px;font-weight:600;cursor:pointer}' +
    '.mi-seg button[aria-pressed="true"]{background:var(--ink);color:var(--on-ink)}' +
    '.mi-qh{display:flex;gap:12px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap}.mi-qh>div{flex:1 1 180px;min-width:0}.mi-qh h3{margin:0 0 2px}.mi-qh .btn{flex:none;min-height:44px}' +
    '.mi-bl h3{margin:0}.mi-bl>.note{margin:2px 0 6px}.mi-c{font-weight:500;color:var(--ink-2)}' +
    '.mi-l{display:grid;grid-template-columns:minmax(0,1fr) auto 46px;gap:7px 10px;align-items:baseline;width:100%;min-height:52px;padding:10px 0;border:0;border-top:1px solid var(--rule-soft,var(--rule));background:transparent;color:var(--ink);font:inherit;text-align:left;cursor:pointer}' +
    '.mi-n{font-size:14.5px;font-weight:600}.mi-v{font-size:13px;color:var(--ink-2);white-space:nowrap}.mi-v b{color:var(--ink);font-weight:600}.mi-p{grid-column:3;grid-row:1;text-align:right;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}' +
    '.mi-b{grid-column:1/-1;height:5px;border-radius:5px;background:var(--rule);overflow:hidden}.mi-b i{display:block;height:100%;border-radius:5px;background:var(--accent)}' +
    '.mi-baixo .mi-b i{background:var(--ink-2)}.mi-dado .mi-b i{background:repeating-linear-gradient(90deg,var(--ink-2) 0 5px,transparent 5px 9px)}.mi-acima .mi-b i{background:var(--down)}.mi-acima .mi-p{color:var(--down)}' +
    '.mi-rod{margin:4px 2px 14px;line-height:1.55}.mi-lk{border:0;background:none;padding:6px 0;font:inherit;font-weight:600;color:var(--ink);text-decoration:underline;text-underline-offset:3px;cursor:pointer}' +
    '.mi-top{margin:0 0 14px}.mi-top b{display:block;font-size:38px;font-weight:600;letter-spacing:-.03em;line-height:1.05}.mi-top span{font-size:14px;color:var(--ink-2)}' +
    '.mi-d{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 10px;padding:8px 0;font-size:14px}.mi-d b{font-weight:600;white-space:nowrap}.mi-d i{grid-column:1/-1;height:4px;border-radius:4px;background:var(--rule);overflow:hidden}.mi-d u{display:block;height:100%;background:var(--accent);border-radius:4px}' +
    '.mi-a{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;min-height:52px;padding:9px 0;border:0;border-top:1px solid var(--rule-soft,var(--rule));background:none;color:var(--ink);font:inherit;font-size:14.5px;font-weight:600;text-align:left;cursor:pointer}.mi-a em{display:block;font-style:normal;font-weight:400;font-size:12.5px;color:var(--ink-2)}.mi-a b{white-space:nowrap;font-weight:600}' +
    '.mi-nt{font-size:13.5px;line-height:1.55;color:var(--ink-2);margin:10px 0 0}.mi-ref{font-size:10px;line-height:0;margin-left:2px;color:var(--ink-2)}' +
    '#sheet details.block summary{cursor:pointer;min-height:28px}#sheet details.block summary h3{display:inline;margin:0}' +
    '.mi-t{width:100%;border-collapse:collapse;margin:18px 0 4px;font-size:14px}.mi-t caption{text-align:left;font-size:16px;font-weight:600;padding:0 0 6px;color:var(--ink)}.mi-t th,.mi-t td{padding:9px 6px 9px 0;text-align:left;border-top:1px solid var(--rule-soft,var(--rule));vertical-align:top}.mi-t thead th{font-size:12px;font-weight:500;color:var(--ink-2);border-top:0;padding-top:0}.mi-t tbody th{font-weight:500}.mi-t td:nth-child(3),.mi-t th:nth-child(3){text-align:right;padding-right:0;color:var(--ink-2)}.mi-t td b{font-weight:600}' +
    '.mi-esp{margin-top:14px}.mi-esp p{font-size:13.5px;line-height:1.55;margin:8px 0 0}.mi-refs{margin:8px 0 0;padding-left:20px;font-size:13.5px;line-height:1.45}.mi-refs li{margin:0 0 10px}.mi-refs a{color:var(--ink);font-weight:600;text-underline-offset:3px}.mi-refs span{display:block;color:var(--ink-2)}' +
    '#sheet .rows .r b{text-align:right}';
  document.head.appendChild(css);
})();
