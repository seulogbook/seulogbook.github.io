/* Seu Logbook · nutrição: suplementos, qualidade da dieta, lista de compras, exames e o que o aluno comeu
   Depende de micro.js (window.SL_MICRO). Abas da Dieta: SL_ABAS_DIETA. Exames é uma parte do aluno (SECS).
   Dados no aluno: dieta.supl (suplementos), exames, exRef (faixas do laudo), exOut (exames criados). Exames não vão para o app do aluno. */
(function () {
  'use strict';
  var M = window.SL_MICRO; if (!M || !window.SL_ABAS_DIETA) return;
  var vf = M.vf, nf = M.nf, N = M.N;
  var ref = function (t, u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>'; };
  var COI = ref('COI, 2018', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5867441/'), OMS = ref('OMS, Healthy diet', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'), DBHA = ref('Diretriz Brasileira de Hipertensão, 2025', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13671149/');
  var vazio = function (t, s) { return '<div class="block"><h3>' + t + '</h3><p class="note">' + s + '</p></div>'; };
  var normal = function (t) { return norm(t).replace(/[^a-z0-9]+/g, ' ').trim(); };
  var fator = function (a, x) { if (x.freq === 'treino') { var n = DIAS.filter(function (d) { return ((a.treino.dias[d[0]] || {}).ex || []).length; }).length; return (n || 3) / 7; } if (x.freq === 'sem') return Math.max(1, Math.min(7, num(x.vz) || 1)) / 7; return 1; };
  var suplDe = function (a) { return ((a.dieta || {}).supl || []); };

  /* ================= o que o aluno comeu: do registro para alimentos em gramas ================= */
  var FN = null; function foodN(n) { if (!FN) { FN = new Map(); FOODS.forEach(function (f) { if (!FN.has(f.n)) FN.set(f.n, f); }); } return BIB.find(function (b) { return b.n === n && (b.tipo === 'food' || b.tipo === 'rec'); }) || FN.get(n) || null; }
  /* "Pão francês: 2 unidades (100 g) · estimado pela IA" ou "Arroz: 120 g" */
  function lerIt(t) { var m = /^(.+?): [\d.,]+ .*?\((\d+) g\)/.exec(t) || /^(.+?): ([\d.,]+) g\b/.exec(t); if (!m) return null; var f = foodN(m[1].trim()), g = parseFloat(m[2].replace(/\.(?=\d{3})/g, '').replace(',', '.')); return f && g > 0 ? { n: f.n, s: f.s, k: f.k, g: g } : null; }
  function itensDia(a, x) {
    var L = [], sem = 0, pl = null; try { pl = planoDe(a, x.plano || 'unico'); } catch (e) {}
    var kc = function (l) { return l.reduce(function (s, i) { return s + i.k * i.g / 100; }, 0); };
    var livres = function (its, total) { var l = (its || []).map(lerIt).filter(Boolean); L = L.concat(l); if (total != null) sem += Math.max(0, total - kc(l)); };
    (x.det || []).forEach(function (r) {
      var k = r.m ? r.m[0] : 0; if (r.troca) return livres(r.it, k);
      var R = pl && pl.refeicoes.find(function (y) { return (y.nome || 'Refeição') === r.n; }), base = k - (r.exK || 0);
      if (!R) sem += base; else {
        var op = R.ops.find(function (o) { return r.op && o.nome === r.op; }) || R.ops[0], e = 0, f = r.parc && r.pc != null && !(r.sub || []).length ? r.pc / 100 : 1;
        var l = op.itens.map(function (it) { var y = it; if ((it.subs || []).length) { var q = (r.esc || [])[e++]; if (q) y = [it].concat(it.subs).find(function (z) { return curto(z.n) === q; }) || it; } return { n: y.n, s: y.s, k: y.k, g: gramasItem(y) * f }; });
        (r.sub || []).forEach(function (t) { var i = t.indexOf(' → '); if (i < 0) return; var de = t.slice(0, i), por = t.slice(i + 3).replace(/ · [+−]?[\d.]+ kcal$/, '').split(' + ').map(lerIt).filter(Boolean); if (!por.length) return; l = l.filter(function (z) { return curto(z.n) !== de; }).concat(por); });
        /* o plano mudou depois do registro: as calorias não batem, então não dá para saber o que foi */
        if (base > 0 && Math.abs(kc(l) - base) / base > .2) sem += base; else L = L.concat(l);
      }
      if ((r.ex || []).length) livres(r.ex, r.exK || 0);
    });
    if (x.fora) livres(x.fora.it, x.fora.m ? x.fora.m[0] : 0);
    return { L: L, sem: sem };
  }
  /* média por dia nos dias bem registrados */
  function comeu(a, dias) {
    var D = ((a.registros || {}).dieta) || {}, h = todayISO(), ds = Array.isArray(dias) ? dias : [...Array(dias || 7)].map(function (_, i) { return maisDias(h, -i); });
    var ok = ds.filter(function (d) { var x = D[d], t = x && ((x.refs || []).length || +x.total); return x && (x.det || []).length && t && x.det.length / t >= .7; });
    var periodo = ds.length === 7 ? 'nos últimos 7 dias' : 'no período';
    if (!M.pronto()) return { S: null, nd: 0, msg: 'Abrindo a composição dos alimentos…' };
    if (ok.length < 2) return { S: null, nd: ok.length, msg: 'Ainda faltam registros ' + periodo + '. A média aparece com pelo menos 2 dias em que ele marcou 70% das refeições ou mais.' };
    var L = [], sem = 0, sup = {}, S0 = suplDe(a), mv = 0;
    ok.forEach(function (d) { var r = itensDia(a, D[d]); r.L.forEach(function (i) { L.push({ n: i.n, s: i.s, k: i.k, g: i.g / ok.length }); }); sem += r.sem / ok.length; (D[d].sup || []).forEach(function (id) { sup[id] = (sup[id] || 0) + 1; mv++; }); });
    var SU = S0.filter(function (x) { return sup[x.id] && x.mi; }).map(function (x) { var o = {}; Object.keys(x.mi).forEach(function (k) { o[k] = x.mi[k] == null ? null : x.mi[k] * sup[x.id] / ok.length; }); return { n: x.n, mi: o }; });
    return { S: M.somarItens(L, M.perfil(a).sal, SU, sem), L: L, nd: ok.length, msg: 'Média de ' + plur(ok.length, 'dia') + ' ' + periodo + ' com pelo menos 70% das refeições marcadas' + (S0.length ? '. Suplemento entra quando ele marca que tomou' : '') + '.' };
  }

  /* ================= suplementos ================= */
  var PRE = [
    ['Creatina', 'g', 'Junto de uma refeição', [], function () { return 'Manutenção estudada: 3 a 5 g por dia, todos os dias. Pode reter 1 a 2 kg de água no começo. ' + COI + '.'; }],
    ['Cafeína', 'mg', '60 minutos antes do treino', [], function (p) { return 'Faixa estudada: 3 a 6 mg por kg' + (p ? ' (' + nf(p * 3) + ' a ' + nf(p * 6) + ' mg para ' + nf(p, 1) + ' kg)' : '') + ', cerca de 60 minutos antes. A partir de 9 mg por kg não ajuda mais e aumenta enjoo, ansiedade e insônia. ' + COI + '.'; }],
    ['Beta-alanina', 'g', 'Dividida ao longo do dia', [], function (p) { return 'Faixa estudada: cerca de 65 mg por kg por dia' + (p ? ' (' + nf(p * .065, 1) + ' g para ' + nf(p, 1) + ' kg)' : '') + ', em doses de 0,8 a 1,6 g a cada 3 ou 4 horas, por 10 a 12 semanas. Pode dar formigamento. ' + COI + '.'; }],
    ['Vitamina D', 'cápsula', 'No almoço', ['vd']], ['Ômega-3', 'cápsula', 'No almoço', []], ['Magnésio', 'mg', 'À noite', ['mg']], ['Zinco', 'mg', 'À noite', ['zn']], ['ZMA', 'cápsulas', 'Antes de dormir', ['zn', 'mg', 'b6']],
    ['Ferro', 'cápsula', 'Longe do café e do leite', ['fe']], ['Vitamina B12', 'µg', 'De manhã', ['b12']], ['Vitamina C', 'mg', 'De manhã', ['vc']], ['Cálcio', 'mg', 'Junto de uma refeição', ['ca']], ['Multivitamínico', 'cápsula', 'No almoço', ['va', 'vc', 'vd', 've', 'b6', 'b9', 'b12', 'fe', 'zn', 'se']]
  ];
  var QD = ['Ao acordar', 'No café da manhã', 'Antes do treino', 'Depois do treino', 'No almoço', 'No jantar', 'Antes de dormir'];
  var freqTx = function (x) { return x.freq === 'treino' ? 'nos dias de treino' : x.freq === 'sem' ? plur(num(x.vz) || 1, 'vez', 'vezes') + ' por semana' : 'todos os dias'; };
  var doseTx = function (x) { return [x.dose ? x.dose + ' ' + (x.un || '') : '', x.qd, freqTx(x)].filter(Boolean).map(function (t) { return String(t).trim(); }).join(' · '); };
  function supDia(a) { return suplDe(a).filter(function (x) { return x.mi; }).map(function (x) { var f = fator(a, x), o = {}; Object.keys(x.mi).forEach(function (k) { o[k] = x.mi[k] == null ? null : x.mi[k] * f; }); return { n: x.n, mi: o }; }); }
  function alertas(a) {
    var P = M.perfil(a), L = suplDe(a), A = [], peso = num(a.dados.peso);
    L.forEach(function (x) { if (/cafeina/.test(norm(x.n)) && x.un === 'mg' && peso > 0) { var q = num(x.dose) / peso; if (q >= 9) A.push('<b>' + esc(x.n) + ':</b> ' + nf(q, 1) + ' mg por kg. A partir de 9 não ajuda mais e aumenta enjoo, ansiedade e insônia.'); else if (q > 6) A.push('<b>' + esc(x.n) + ':</b> ' + nf(q, 1) + ' mg por kg, acima da faixa estudada (3 a 6).'); } });
    if (P.g && M.pronto()) { var S = M.somarPlano(a, UI.plano || 'unico'), ad = +P.g.slice(1) >= 19;
      M.CALC.forEach(function (k) { var s = S[k], t = N[k], u = M.ul(P.g, k); if (!(s.sup > 0)) return; var v = t.total ? s.v : s.sup, q = t.total ? 'somando plano e suplementos' : 'só nos suplementos';
        if (u && v > u) A.push('<b>' + t.n + ':</b> ' + vf(v) + ' ' + t.u + ' por dia ' + q + '. Passa do limite de ' + vf(u) + ' ' + t.u + ' (NASEM).');
        else if (ad && t.efsa && v > t.efsa) A.push('<b>' + t.n + ':</b> ' + vf(v) + ' ' + t.u + ' por dia ' + q + '. Fica dentro do limite da NASEM, mas passa do europeu, ' + vf(t.efsa) + ' ' + t.u + ' (EFSA).');
        else if (ad && k === 'mg' && v > 250) A.push('<b>Magnésio:</b> ' + vf(v) + ' mg por dia só nos suplementos. Passa do limite europeu de 250 mg (EFSA).'); }); }
    return A;
  }
  function paneSupl(p, a) {
    var L = suplDe(a), D = ((a.registros || {}).dieta) || {}, h = todayISO(), A = alertas(a);
    var ad = function (x) { var n = 0, t = 0; for (var i = 0; i < 7; i++) { var y = D[maisDias(h, -i)]; if (y && y.supOn) { t++; if ((y.sup || []).indexOf(x.id) >= 0) n++; } } return t ? 'Marcou em ' + n + ' de ' + plur(t, 'dia') + ' com registro' : ''; };
    p.innerHTML = '<div class="block mi-quem"><div class="mi-qh"><div><h3>Suplementos</h3><span class="note">' + (L.length ? plur(L.length, 'item', 'itens') + '. O aluno vê na aba Dieta e marca quando toma.' : 'Dose, horário e o que cada um tem. O aluno vê na aba Dieta e marca quando toma.') + '</span></div><button class="btn btn-ink btn-sm" type="button" data-act="snNovo">Adicionar</button></div></div>' +
      (A.length ? '<div class="aviso sn-al" role="status"><b>Confira antes de enviar</b>' + A.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div>' : '') +
      (L.length ? '<div class="block sn-lst">' + L.map(function (x) { var u = ad(x), m = x.mi ? M.CALC.filter(function (k) { return x.mi[k] > 0; }) : []; return '<button class="mi-a" type="button" data-act="snEd" data-id="' + x.id + '"><span>' + esc(x.n) + '<em>' + esc(doseTx(x)) + '</em>' + (m.length ? '<em>' + m.slice(0, 5).map(function (k) { return N[k].n + ' ' + vf(x.mi[k]) + ' ' + N[k].u; }).join(' · ') + (m.length > 5 ? ' e mais ' + (m.length - 5) : '') + '</em>' : '') + (u ? '<em>' + u + '</em>' : '') + '</span><b aria-hidden="true">›</b></button>'; }).join('') + '</div>' : '') +
      '<p class="note mi-rod">Vitaminas e minerais dos suplementos entram na aba Micronutrientes. Whey, hipercalórico e barra vão na refeição, para contar calorias e proteína. A prescrição de suplemento é do nutricionista ou do médico.</p>';
    if (!M.pronto() && L.length) M.carregar().then(function (ok) { if (ok && UI.dietaAba === 'supl' && UI.sec === 'dieta') renderPane(); });
  }
  function suplSheet(x0) {
    var a = cur(), ed = !!x0, x = ed ? clone(x0) : { id: uid(), n: '', dose: '', un: 'g', qd: '', freq: 'todo', vz: '3', obs: '', mi: null }, foco = ed && x.mi ? M.CALC.filter(function (k) { return x.mi[k] != null; }) : [], peso = num(a.dados.peso);
    var guarda = function () { x.n = $('snN').value; x.dose = $('snD').value; x.un = $('snU').value; x.qd = $('snQ').value; x.obs = $('snO').value; if ($('snV')) x.vz = $('snV').value; var m = M.lerCampos($('shB'), 100); x.mi = m; };
    var body = function () {
      var pr = PRE.find(function (z) { return normal(z[0]) === normal(x.n); }), outros = M.CALC.filter(function (k) { return foco.indexOf(k) < 0; });
      return (ed ? '' : '<div class="opts" id="snP" role="group" aria-label="Sugestões">' + PRE.map(function (z, i) { return '<button class="opt sm' + (pr === z ? ' on' : '') + '" type="button" data-pre="' + i + '">' + z[0] + '</button>'; }).join('') + '</div>') +
        '<div class="form" style="margin-top:12px"><label class="campo full">Nome<input id="snN" value="' + esc(x.n) + '" placeholder="ex.: Creatina monohidratada" maxlength="60"></label><label class="campo">Dose<input id="snD" inputmode="decimal" value="' + esc(x.dose) + '" placeholder="ex.: 5"></label><label class="campo">Unidade<input id="snU" value="' + esc(x.un) + '" placeholder="g, mg, cápsula" maxlength="16"></label>' +
        '<label class="campo full">Quando<input id="snQ" value="' + esc(x.qd) + '" list="snQL" maxlength="60" placeholder="ex.: Depois do treino"><datalist id="snQL">' + QD.map(function (t) { return '<option value="' + t + '">'; }).join('') + '</datalist></label></div>' +
        (pr && pr[4] ? '<p class="mi-nt">' + pr[4](peso) + '</p>' : '') +
        '<span class="lbl" style="margin-top:12px">Frequência</span><div class="opts" role="group" aria-label="Frequência">' + [['todo', 'Todos os dias'], ['treino', 'Dias de treino'], ['sem', 'Vezes por semana']].map(function (f) { return '<button class="opt' + (x.freq === f[0] ? ' on' : '') + '" type="button" aria-pressed="' + (x.freq === f[0]) + '" data-fq="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
        (x.freq === 'sem' ? '<label class="campo" style="max-width:180px;margin-top:10px">Vezes por semana<input id="snV" inputmode="numeric" value="' + esc(x.vz || '3') + '"></label>' : '') +
        '<label class="campo" style="margin-top:12px">Orientação para o aluno (opcional)<input id="snO" value="' + esc(x.obs) + '" maxlength="160" placeholder="ex.: Tomar com água, junto da refeição"></label>' +
        (foco.length ? '<div class="block" style="margin-top:14px"><h3>O que tem em uma dose</h3><p class="note" style="margin-bottom:8px">Copie do rótulo. Vitamina D: 1.000 UI = 25 µg.</p><div class="form">' + M.campos(x.mi, foco) + '</div></div>' : '') +
        '<details class="block" style="margin-top:14px"><summary><h3>' + (foco.length ? 'Outras vitaminas e minerais' : 'Vitaminas e minerais em uma dose') + '</h3></summary><p class="note" style="margin:6px 0 10px">Preencha o que o rótulo mostra. Em branco não conta. Vitamina D: 1.000 UI = 25 µg.</p><div class="form">' + M.campos(x.mi, outros) + '</div></details>';
    };
    openSheet({ title: ed ? 'Editar suplemento' : 'Adicionar suplemento', tall: true, body: body(), foot: (ed ? '<button class="btn btn-danger" type="button" id="snX">Excluir</button>' : '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button>') + '<button class="btn btn-ink" type="button" id="snOk">Salvar</button>',
      onMount: function () {
        var B = $('shB'), pinta = function (sel) { var y = B.scrollTop; B.innerHTML = body(); B.scrollTop = y; var f = sel && B.querySelector(sel); if (f) f.focus({ preventScroll: true }); };
        B.addEventListener('click', function (e) {
          var q = e.target.closest('[data-pre]'), f = e.target.closest('[data-fq]');
          if (q) { guarda(); var z = PRE[+q.dataset.pre]; x.n = z[0]; x.un = z[1]; x.qd = z[2]; x.mi = null; foco = z[3]; pinta('[data-pre="' + q.dataset.pre + '"]'); }
          if (f) { guarda(); x.freq = f.dataset.fq; pinta('[data-fq="' + x.freq + '"]'); } });
        var grava = function (fn, msg) { var s = a.dieta.supl = (a.dieta.supl || []); fn(s); touch(a); closeSheet(); M.redesenha(); toast(msg); };
        $('snOk').onclick = function () { guarda(); x.n = x.n.trim(); if (!x.n) { toast('Dê um nome ao suplemento'); return $('snN').focus(); } if (!x.mi) delete x.mi; ['dose', 'un', 'qd', 'obs'].forEach(function (k) { x[k] = String(x[k] || '').trim(); }); grava(function (s) { var i = s.findIndex(function (y) { return y.id === x.id; }); if (i >= 0) s[i] = x; else s.push(x); }, ed ? 'Suplemento atualizado' : 'Suplemento adicionado'); };
        var X = $('snX'); if (X) X.onclick = function () { grava(function (s) { var i = s.findIndex(function (y) { return y.id === x.id; }); if (i >= 0) s.splice(i, 1); }, 'Suplemento excluído'); };
      } });
  }
  ACT.snNovo = function () { suplSheet(null); };
  ACT.snEd = function (el) { var x = suplDe(cur()).find(function (y) { return y.id === el.dataset.id; }); if (x) suplSheet(x); };

  /* ================= qualidade da dieta ================= */
  var TUB = /batata|mandioca|macaxeira|aipim|inhame|^cara\b|farinha|fecula|polvilho|biscoito|^pao|nhoque|farofa|doce|geleia|suco|nectar|calda|chips|frita|bolinho/;
  function ehFV(n) { var f = foodN(n), c = f ? f.cat || '' : ''; return /^(Frutas|Verduras|Hortaliças folhosas)/.test(c) && !TUB.test(norm(n)); }
  function indicadores(S, L) {
    var kc = S._k || 1, fv = L.filter(function (i) { return ehFV(i.n); }), dF = {}; fv.forEach(function (i) { dF[i.n] = (dF[i.n] || 0) + i.g; });
    var pc = function (k, f) { return S[k].v * f / kc * 100; };
    var I = [
      { k: 'fb', n: 'Fibra', v: S.fb.v, u: 'g', a: 25, min: 1, cob: S.fb.cob, s: S.fb, t: 'Pelo menos 25 g por dia a partir dos 10 anos, vinda da comida. ' + OMS + '.', d: 'Feijão, aveia, frutas com casca, verduras e sementes. Subir aos poucos, com água, evita gases e desconforto.' },
      { k: 'fv', n: 'Frutas e verduras', v: fv.reduce(function (s, i) { return s + i.g; }, 0), u: 'g', a: 400, min: 1, cob: 1, s: { de: Object.keys(dF).map(function (n) { return { n: n, v: dF[n] }; }).sort(function (x, y) { return y.v - x.v; }), sem: [] }, t: 'Pelo menos 400 g por dia. Batata, mandioca e outras raízes não contam. ' + OMS + '.', d: 'Cinco porções no dia resolvem: uma fruta no café e no lanche, verdura no almoço e no jantar. Suco não entra nesta soma.' },
      { k: 'sat', n: 'Gordura saturada', v: pc('sat', 9), u: '%', a: 10, cob: S.sat.cob, s: S.sat, x: vf(S.sat.v) + ' g', t: 'Menos de 10% das calorias do dia. ' + OMS + '.', d: 'Para baixar: cortes magros, laticínios com menos gordura e azeite no lugar de manteiga, banha ou óleo de coco.' },
      { k: 'al', n: 'Açúcar livre', v: pc('al', 4), u: '%', a: 10, cob: S.al.cob, s: S.al, x: vf(S.al.v) + ' g', t: 'Menos de 10% das calorias do dia; abaixo de 5% traz benefício extra. Conta o açúcar adicionado, o mel, o xarope e o suco de fruta. O açúcar da fruta inteira e do leite não conta. ' + OMS + '.', d: 'Dextrose em volta do treino também entra aqui: em treino longo pode ser uma escolha, não um erro.' },
      { k: 'na', n: 'Sódio', v: S.na.v, u: 'mg', a: 2000, cob: S.na.cob, s: S.na, t: 'Até 2 g de sódio por dia, ou 5 g de sal. ' + DBHA + '.', d: 'O sal do preparo só entra se você informar em Micronutrientes, no Sódio.' }
    ];
    I.forEach(function (i) { var bom = i.min ? i.v >= i.a * .95 : i.v <= i.a; i.e = i.min ? (bom ? 'ok' : i.cob < .8 ? 'dado' : 'baixo') : (!bom ? 'acima' : i.cob < .8 ? 'dado' : 'ok'); });
    return I;
  }
  var QT = { ok: 'dentro da referência', baixo: 'abaixo', acima: 'acima', dado: 'dado incompleto' };
  function lerQual(a) { var D = M.dados(a), L = M.fonte(a) === 'comeu' ? (D.C || {}).L : M.itensPlano(planoDe(a, UI.plano)); return { D: D, L: L || [], I: D.S && D.S._k > 0 ? indicadores(D.S, L || []) : null }; }
  function paneQual(p, a) {
    if (!M.pronto()) { p.innerHTML = '<div class="block" role="status"><p class="note">Abrindo a composição dos alimentos…</p></div>'; M.carregar().then(function (ok) { if (UI.dietaAba !== 'qual' || UI.sec !== 'dieta') return; if (ok) renderPane(); else p.lastElementChild.innerHTML = '<h3>Não deu para abrir</h3><p class="note">Confira a internet e toque em Qualidade de novo.</p>'; }); return; }
    var D0 = a.dieta; if (!D0.ciclo.ativa) UI.plano = 'unico'; else if (UI.plano !== 'unico' && cicloTipos(D0).indexOf(UI.plano) < 0) UI.plano = 'alto';
    var F = M.fonte(a), Q = lerQual(a), tem = Object.keys(((a.registros || {}).dieta) || {}).length > 0 && !a._rasc;
    var topo = tem ? '<div class="mi-ft" role="group" aria-label="O que somar">' + [['plano', 'No plano'], ['comeu', 'O que comeu, 7 dias']].map(function (x) { return '<button type="button" class="opt card' + (F === x[0] ? ' on' : '') + '" aria-pressed="' + (F === x[0]) + '" data-act="miFonte" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' : '';
    if (D0.ciclo.ativa && F === 'plano') topo += '<div class="opts" style="margin-bottom:12px">' + TIPOS.filter(function (t) { return cicloTipos(D0).indexOf(t[0]) >= 0; }).concat([['unico', 'Plano base']]).map(function (t) { return '<button class="opt card' + (UI.plano === t[0] ? ' on' : '') + '" type="button" data-act="tipoPlano" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (!Q.I) { p.innerHTML = topo + vazio('Qualidade da dieta', F === 'comeu' ? Q.D.C.msg : 'Adicione alimentos em Refeições. Fibra, frutas e verduras, gordura saturada, açúcar e sódio aparecem aqui.'); return; }
    var ok = Q.I.filter(function (i) { return i.e === 'ok'; }).length;
    p.innerHTML = topo + '<section class="block mi-bl"><h3>Qualidade da dieta</h3><p class="note">' + ok + ' de ' + Q.I.length + ' dentro da referência. Toque para ver de onde vem e a fonte.</p>' + Q.I.map(function (i) { var q = i.v / i.a * 100;
      return '<button class="mi-l mi-' + i.e + '" type="button" data-act="snQ" data-k="' + i.k + '"><span class="mi-n">' + i.n + '</span><span class="mi-v"><b>' + vf(i.v) + (i.u === '%' ? '%' : '') + '</b> ' + (i.min ? 'de ' + nf(i.a) + ' ' + i.u : i.u === '%' ? 'das kcal, até 10%' : 'até ' + nf(i.a) + ' ' + i.u) + '</span><span class="mi-b" aria-hidden="true"><i style="width:' + Math.max(1.5, Math.min(100, q)).toFixed(1) + '%"></i></span><span class="mi-p">' + (i.e === 'ok' ? 'ok' : i.e === 'dado' ? '?' : i.e === 'baixo' ? '↓' : '↑') + '</span><span class="sr-only">, ' + QT[i.e] + '</span></button>'; }).join('') + '</section>' +
      '<p class="note mi-rod">' + (F === 'comeu' ? Q.D.C.msg : 'A soma usa a opção marcada em cada refeição, sem as substituições.') + ' Produtos de marca sem rótulo cadastrado podem faltar.</p>';
  }
  ACT.snQ = function (el) {
    var a = cur(), Q = lerQual(a), i = Q.I && Q.I.find(function (x) { return x.k === el.dataset.k; }); if (!i) return;
    var mx = i.s.de[0] ? i.s.de[0].v : 1, u = i.u === '%' ? 'g' : i.u, I = i.k === 'fb' && i.e !== 'ok' ? M.incluir(a, M.perfil(a), 'fb') : [];
    openSheet({ title: i.n, tall: true, body: '<div class="mi-top"><b>' + vf(i.v) + (i.u === '%' ? '%' : ' ' + i.u) + '</b><span>' + (i.x ? i.x + ' por dia · ' : '') + (i.min ? 'referência: ' + nf(i.a) + ' ' + i.u + ' ou mais' : 'referência: até ' + nf(i.a) + (i.u === '%' ? '% das calorias' : ' ' + i.u)) + ' · ' + QT[i.e] + '</span></div>' +
      (i.s.de.length ? '<div class="block mi-de"><h3>De onde vem</h3>' + i.s.de.slice(0, 7).map(function (d) { return '<div class="mi-d"><span>' + esc(d.n) + '</span><b>' + vf(d.v) + ' ' + u + '</b><i aria-hidden="true"><u style="width:' + (d.v / mx * 100).toFixed(0) + '%"></u></i></div>'; }).join('') + '</div>' : '') + M.incHTML(I, 'g') +
      (i.s.sem.length ? '<details class="block"><summary><h3>Alimentos sem esse dado (' + i.s.sem.length + ')</h3></summary><p class="note" style="margin-top:8px">' + i.s.sem.map(esc).join(' · ') + '.</p></details>' : '') +
      '<div class="block mi-esp"><h3>Referência</h3><p>' + i.t + '</p><p>' + i.d + '</p></div>', foot: '<button class="btn btn-ink btn-full" type="button" data-act="closeSheet">Fechar</button>' });
  };

  /* ================= lista de compras ================= */
  var SET = ['Hortifrúti', 'Carnes e peixes', 'Ovos e laticínios', 'Mercearia', 'Suplementos'];
  function setor(n) { var f = foodN(n), c = f ? f.cat || '' : '', x = norm(n);
    if (/^(whey|creatina|albumina|caseina|maltodextrina|dextrose|palatinose|hipercalorico|proteina vegetal)/.test(x) || (/Suplementos/.test(c) && !/barra|pasta/.test(x))) return 4;
    if (/^(ovo|clara|gema|omelete)/.test(x) || /^(Ovos|Latic|Leite e)/.test(c) || /^(leite(?! de coco)|queijo|iogurte|requeij|manteiga|cream cheese|creme de leite|kefir|coalhada)/.test(x)) return 2;
    if (/^(Carnes|Frango|Suína|Peixes|Pescados|Aves|Carnes e)/.test(c) || /^(carne|frango|peito de|file|peixe|atum fresco|salmao|tilapia|linguica|presunto)/.test(x)) return /conserva|lata/.test(x) ? 3 : 1;
    if (/^(Frutas|Verduras|Tubérculos|Hortaliças)/.test(c) && !/farinha|fecula|tapioca|goma|polvilho|suco|polpa|doce em|passa|seca|conserva|biscoito|^pao/.test(x)) return 0;
    return 3; }
  /* do prato para o mercado: peso cru aproximado do que o plano traz pronto */
  function cru(n) { var x = norm(n), pronto = /cozid|grelhad|assad|refogad|mexid|desfiad|cooked/.test(x); if (!pronto) return 1;
    if (/^arroz/.test(x)) return .4; if (/^(macarrao|massa)/.test(x)) return .45; if (/^(feijao|lentilha|grao|ervilha|soja)/.test(x)) return .42; if (/^quinoa/.test(x)) return .36; if (/^(cuscuz|polenta)/.test(x)) return .4;
    var s = setor(n); if (s === 1) return /peixe|tilapia|salmao|merluza|pescada|sardinha|atum|linguado|bacalhau|camarao/.test(x) ? 1.25 : 1.35; if (s === 0) return 1.15; return 1; }
  function nomeC(n) { var x = norm(n); if (/^(ovo|omelete)/.test(x) && !/codorna/.test(x)) return 'Ovos'; if (/^clara/.test(x)) return 'Ovos, para usar as claras';
    var t = n.replace(/\([^)]*\)/g, ' ').replace(/,?\s*\b(cozid[oa]s?|grelhad[oa]s?|assad[oa]s?|refogad[oa]s?|mexid[oa]s?|desfiad[oa]s?|cru[as]?|crus|sem gordura|sem pele)\b(\/\S+)?/gi, ' ').replace(/\s*,\s*/g, ' ').replace(/\s+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); }
  function qtdC(g, un) { if (un) return plur(Math.ceil(un - .05), 'unidade') + (g ? ' (' + pesoC(g) + ')' : ''); return pesoC(g); }
  function pesoC(g) { return g > 950 ? nf(Math.ceil(g / 100) / 10, 1) + ' kg' : nf(g < 50 ? Math.ceil(g / 5) * 5 : Math.ceil(g / 50) * 50) + ' g'; }
  var PR = window.SL_PRECOS || { data: '', uf: { BR: 1 }, regras: [] };
  var regra = {}; function precoDe(n) { var k = normal(n); if (regra[k] === undefined) regra[k] = PR.regras.find(function (r) { return r[2].test(k); }) || null; return regra[k]; }
  /* quantidade de compra: casca, osso e talo contam; café vira pó; chá e água ficam fora */
  function comprasBase(a) {
    var D = a.dieta, X = {}; if (!D || D.off) return [];
    DIAS.forEach(function (d) { var t = D.ciclo.ativa ? D.ciclo.dias[d[0]] || 'alto' : 'unico', pl = planoDe(a, t); if (!pl) return;
      pl.refeicoes.forEach(function (r) { opAtual(r).itens.forEach(function (it) { var g = gramasItem(it); if (!(g > 0) || /^(agua(?! de coco)|sal|cha)\b/.test(norm(it.n))) return; var po = /^cafe (preto|coado|infusao)/.test(normal(it.n)), n = po ? 'Café em pó' : nomeC(it.n), k = normal(n), rg = precoDe(n), o = X[k] = X[k] || { n: n, s: setor(it.n), g: 0, un: 0, liq: /^(leite(?! em po| condensado)|suco|agua de coco|bebida|iogurte liquido|oleo|azeite)/.test(norm(it.n)) };
        o.g += g * (po ? .08 : cru(it.n)) / (1 - (rg ? rg[5] : 0)); if (n === 'Ovos') o.un += g / 50; else if (/^Ovos,/.test(n)) o.un += g / 33; else if (it.modo === 'u' && /^(unidade|unid)/.test(norm(it.un || '')) && !/seca|castanha|biscoito/.test(norm(it.n))) o.un += num(it.q) || 0; else o.mix = 1; }); }); });
    return SET.map(function (s, i) { return { s: s, i: Object.values(X).filter(function (o) { return o.s === i; }).sort(function (x, y) { return y.g - x.g; }).map(function (o) { var un = o.un && !(o.mix && !/^Ovos/.test(o.n)) ? o.un : 0; return { n: o.n, g: /^Ovos/.test(o.n) ? 0 : Math.round(o.g * 10) / 10, un: Math.round(un * 100) / 100, liq: o.liq ? 1 : 0 }; }) }; }).filter(function (z) { return z.i.length; });
  }
  function qtdL(o, f) { var t = qtdC(o.g * f, o.un * f); return o.liq ? t.replace(/ kg$/, ' L').replace(/ g$/, ' ml') : t; }
  /* ----- estimativa de gasto: preço médio (precos.js) x estado, ou o preço que o profissional informou ----- */
  var UFS = { BR: 'Brasil (média das capitais)', AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };
  var cfgP = function () { var c = CFG.precos = CFG.precos || {}; c.p = c.p || {}; return c; };
  var ufDe = function (a) { var u = (a.dieta || {}).uf || (CFG.precos || {}).uf; return PR.uf[u] ? u : 'BR'; };
  var ovo = function (o) { return /^Ovos/.test(o.n); };
  /* ----- preços pesquisados na cidade (função "precos" no servidor): vale 15 dias e é a mesma para todos da cidade ----- */
  var CID = {}, MUN = {}, espera = null;
  var cidDe = function (a) { var x = (a.dieta || {}).cid || ((a.dieta || {}).uf ? null : (CFG.precos || {}).cid); return x && x.id && x.uf === ufDe(a) ? x : null; };
  function cidLer(id) { if (CID[id] === undefined) { try { CID[id] = JSON.parse(localStorage.getItem('sl.pc6.' + id) || 'null'); } catch (e) { CID[id] = null; } } return CID[id]; }
  var dadosC = function (a) { var c = cidDe(a), g = c && cidLer(c.id); return g && g.dados && g.dados.precos ? g.dados : null; };
  /* pede ao servidor: ele devolve o que tem e, se passou de 15 dias, pesquisa de novo em segundo plano */
  function cidPedir(c, volta, buscar) {
    var g = cidLer(c.id) || {}; if (!volta && !buscar && (g.indo || (g.em && Date.now() - g.em < (g.estado === 'pronto' ? 600e3 : 60e3)))) return;
    g.indo = 1; CID[c.id] = g; var antes = g.estado;
    fetch(PORTAL_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(buscar ? { acao: 'precosCidade', ibge: c.id } : { acao: 'precosCidade', ibge: c.id, ver: 1 }) }).then(function (r) { return r.json(); }).then(function (j) {
      var n = { em: Date.now(), estado: j.ok ? j.estado : 'falhou', erro: j.erro || '', dados: j.erro === 'plano' ? null : j.dados || g.dados || null, pedir: j.pedir ? 1 : 0, resta: j.resta, cota: j.cota }; if (buscar) delete PRONTAS[c.uf]; CID[c.id] = n; try { localStorage.setItem('sl.pc6.' + c.id, JSON.stringify(n)); } catch (e) {}
      if (n.estado === 'buscando' && (volta || 0) < 24) { clearTimeout(espera); espera = setTimeout(function () { cidPedir(c, (volta || 0) + 1); }, 10000); }
      if (n.estado !== antes || !volta) { cidTela(c); if (antes === 'buscando' && n.estado === 'pronto') toast('Preços de ' + c.n + ' atualizados'); }
    }).catch(function () { CID[c.id] = { em: Date.now(), estado: 'rede', dados: g.dados || null }; cidTela(c); });
  }
  /* cidades do estado que já têm preço pesquisado e válido: aparecem marcadas na lista */
  var PRONTAS = {};
  function prontasDe(uf) { var g = PRONTAS[uf]; if (g && Date.now() - g.em < 300e3) return g.l; PRONTAS[uf] = { em: Date.now(), l: g ? g.l : [] };
    fetch(PORTAL_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ acao: 'precosCidade', lista: uf }) }).then(function (r) { return r.json(); }).then(function (j) { var l = (j && j.prontas) || []; var mudou = l.join() !== PRONTAS[uf].l.join(); PRONTAS[uf] = { em: Date.now(), l: l }; if (mudou && document.querySelector('.sn-gasto') && $('ov').hidden && document.activeElement.id !== 'cpCid') M.redesenha(); }).catch(function () {});
    return PRONTAS[uf].l; }
  ACT.cpBuscar = function () { var a = cur(), c = a && cidDe(a); if (!c) return; var g = cidLer(c.id) || {}; g.estado = 'buscando'; g.pedir = 0; CID[c.id] = g; cidPedir(c, 0, 1); M.redesenha(); };
  function cidTela(c) { var a = cur(), x = a && a.dieta && cidDe(a); if (x && x.id === c.id && UI.sec === 'dieta' && document.querySelector('.sn-gasto') && $('ov').hidden) { var f = document.activeElement && document.activeElement.id; M.redesenha(); if (f && $(f)) $(f).focus(); } }
  function munDe(uf) { if (MUN[uf]) return MUN[uf]; var k = 'sl.mun.' + uf; try { var g = JSON.parse(localStorage.getItem(k) || 'null'); if (g) return MUN[uf] = g; } catch (e) {}
    MUN[uf] = []; fetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados/' + uf + '/municipios?orderBy=nome').then(function (r) { return r.json(); }).then(function (L) { MUN[uf] = L.map(function (m) { return [m.id, m.nome]; }); try { localStorage.setItem(k, JSON.stringify(MUN[uf])); } catch (e) {} if (document.querySelector('.sn-gasto') ) M.redesenha(); }).catch(function () { MUN[uf] = null; }); return []; }
  var dataC = function (t) { return new Date(t).toLocaleDateString('pt-BR'); };
  /* devolve { k: chave do preço, v: R$ por kg (ovos: dúzia), t: tipo, r: R$ do item em 7 dias } ou null quando não há preço */
  /* suplemento de loja on-line (tipo n) custa o mesmo em todo o país: fica fora do ajuste por estado e cidade */
  var tabela = function (g, uf, cd) { return g[4] === 'n' ? g[3] : g[3] * (PR.uf[uf] || 1) * ((cd && cd.fator) || 1); };
  /* embalagem usual: { g: tamanho, r: preço dela, un: quantas para f semanas, d: dias que dura } */
  function emb(o, c, f) { var t = (PR.emb || {})[c.k], q = o.g * f; if (!t || !(q > 0)) return null; var u = Math.max(1, Math.ceil(q / t - .1)); return { g: t, r: t / 1000 * c.v, un: u, d: Math.floor(t / o.g * 7), liq: o.liq }; }
  var PERECE = /^(leite|iogurte|grego|requeijao|cottage|ccheese|paoforma|paoint|tapioca|suco|leiteveg|manteiga)$/;
  function embT(o, c, f) { var e = c && emb(o, c, f); if (!e) return ''; var tam = e.g >= 1000 ? nf(e.g / 1000, 1) + (e.liq ? ' L' : ' kg') : e.g + (e.liq ? ' ml' : ' g'), dura = e.un === 1 && !PERECE.test(c.k) && e.d >= f * 7 + 3; return (e.un > 1 ? e.un + ' embalagens' : 'Embalagem') + ' de ' + tam + ': ' + reaisI(e.r * e.un) + (dura ? '. Dura ' + (e.d > 60 ? 'mais de 2 meses' : e.d >= 14 ? Math.floor(e.d / 7) + ' semanas' : e.d + ' dias') : ''); }
  function custoItem(o, uf, cd) { var g = precoDe(o.n), k = g ? g[0] : 'x:' + normal(o.n), meu = ((CFG.precos || {}).p || {})[k], pc = cd && g && cd.precos[k], v = meu > 0 ? meu : pc ? pc.v : g ? tabela(g, uf, cd) : 0; if (!(v > 0)) return null;
    return { k: k, v: v, t: meu > 0 ? 'm' : pc ? 'c' : g[4], r: ovo(o) ? o.un / 12 * v : o.g / 1000 * v }; }
  function custoBase(a, B) { var uf = ufDe(a), cd = dadosC(a), t = 0, est = 0, n = 0, nc = 0, sem = [], L = [], pr = 0; (B || comprasBase(a)).forEach(function (z) { z.i.forEach(function (o) { var c = custoItem(o, uf, cd); n++; if (!c) return sem.push(o.n); if (c.t === 'c') nc++; t += c.r; var m = emb(o, c, 1); pr += m ? Math.max(c.r, m.r * m.un) : c.r; if (c.t === 'e') est += c.r; L.push({ n: o.n, r: c.r }); }); });
    return { uf: uf, cd: cd, nc: nc, t: t, pr: pr, est: est, n: n, sem: sem, top: L.sort(function (x, y) { return y.r - x.r; }).slice(0, 3) }; }
  var redondo = function (v) { var p = v >= 300 ? 10 : v >= 40 ? 5 : 1; return Math.max(1, Math.round(v / p) * p); };
  var reais = function (v) { return 'R$ ' + redondo(v).toLocaleString('pt-BR'); };
  var reaisI = function (v) { return 'R$ ' + Math.max(1, Math.round(v)).toLocaleString('pt-BR'); };
  var mostraC = function (a) { return a.dieta.custoOff !== 1; };
  var diasC = function () { return +UI.cpDias || 7; };
  function textoC(a) { var B = comprasBase(a), f = diasC() / 7; return '*Lista de compras, ' + diasC() + ' dias*\n' + B.map(function (z) { return '\n*' + z.s + '*\n' + z.i.map(function (o) { return '• ' + o.n + ': ' + qtdL(o, f); }).join('\n'); }).join('\n') + (mostraC(a) && custoBase(a, B).t ? '\n\nGasto médio estimado: ' + reais(custoBase(a, B).t * f) : ''); }
  function paneCompras(p, a) {
    var B = comprasBase(a), n = diasC(), C = custoBase(a, B);
    if (!B.length) { p.innerHTML = vazio('Lista de compras', 'Adicione alimentos em Refeições. A lista da semana sai pronta daqui.'); return; }
    p.innerHTML = '<div class="block mi-quem"><h3>Lista de compras</h3><p class="note">Soma do plano' + (a.dieta.ciclo.ativa ? ', com os dias do ciclo' : '') + '. O aluno vê a mesma lista na aba Dieta e risca o que já comprou.</p><div class="opts" style="margin-top:10px" role="group" aria-label="Período">' + [7, 15, 30].map(function (d) { return '<button class="opt' + (n === d ? ' on' : '') + '" type="button" aria-pressed="' + (n === d) + '" data-act="cpDias" data-v="' + d + '">' + d + ' dias</button>'; }).join('') + '</div><div class="btns" style="margin-top:12px"><button class="btn btn-ink btn-sm" type="button" data-act="cpZap">Mandar no WhatsApp</button><button class="btn btn-line btn-sm" type="button" data-act="cpCopiar">Copiar</button></div></div>' + blocoCusto(a, C) +
      B.map(function (z) { return '<section class="block sn-cp"><h3>' + z.s + '</h3><div class="rows">' + z.i.map(function (o) { var c = custoItem(o, C.uf, C.cd); var pk = embT(o, c, n / 7); return '<div class="r"><span>' + esc(o.n) + (pk ? '<small>' + pk + '</small>' : '') + '</span><b>' + qtdL(o, n / 7) + '<small>' + (c ? reaisI(c.r * n / 7) : 'sem preço') + '</small></b></div>'; }).join('') + '</div></section>'; }).join('') +
      '<p class="note mi-rod">Quantidades aproximadas, já em peso de compra: arroz, feijão, massas e carnes crus, frutas e legumes com casca. Usa a opção marcada em cada refeição, sem as substituições. O valor ao lado é só da quantidade usada em ' + n + ' dias.</p>';
  }
  function cidAnam(a) { var t = ''; try { var d = a.dados || {}; Object.keys(d).some(function (k) { var m = typeof d[k] === 'string' && /Cidade: ([^\n·|]{2,60})/.exec(d[k]); if (m) t = m[1].trim(); return m; }); } catch (e) {} return t; }
  function blocoCusto(a, C) {
    if (!C.t) return '';
    var p = Math.round(C.est / C.t * 100), ci = cidDe(a), g = ci && cidLer(ci.id), mun = C.uf === 'BR' ? null : munDe(C.uf), inf = cidAnam(a); if (ci) cidPedir(ci);
    var pr = mun ? prontasDe(C.uf) : [], quota = function () { return g.resta > 0 ? ' Usa 1 das suas ' + g.cota + ' pesquisas a cada 2 meses (' + (g.resta === 1 ? 'resta 1' : 'restam ' + g.resta) + ').' : ''; }, bt = '';
    var st = !ci ? (C.uf === 'BR' ? '' : 'Escolha a cidade para usar os preços dos mercados de lá. As cidades marcadas já foram pesquisadas: usar não gasta pesquisa.')
      : g && g.estado === 'buscando' ? 'Pesquisando os mercados de ' + esc(ci.n) + '. Leva cerca de 2 minutos e você pode continuar usando o app.'
      : g && g.erro === 'plano' ? 'Os preços pesquisados nos mercados da cidade fazem parte do plano ilimitado. Por enquanto vale a média do estado.'
      : g && g.estado === 'rede' ? 'Sem internet para consultar os preços de ' + esc(ci.n) + '.' + (C.cd ? '' : ' Por enquanto vale a média do estado.')
      : C.cd && g && g.pedir ? 'Preços de ' + esc(ci.n) + ' pesquisados em ' + dataC(C.cd.em) + ', há mais de 15 dias: ' + C.nc + ' de ' + C.n + ' itens desta lista.' + (g.resta > 0 ? ' Dá para continuar com eles ou atualizar.' : ' Suas pesquisas deste período acabaram, então eles continuam valendo.')
      : C.cd ? esc(ci.n) + ' já tem preços pesquisados, de ' + dataC(C.cd.em) + ': ' + C.nc + ' de ' + C.n + ' itens desta lista. O resto vem da média do estado. Usar estes preços não gasta pesquisa.'
      : g && g.pedir ? (g.resta > 0 ? esc(ci.n) + ' ainda não tem preços pesquisados. Por enquanto vale a média do estado.' : esc(ci.n) + ' ainda não tem preços pesquisados e as suas ' + g.cota + ' pesquisas deste período de 2 meses já foram usadas. Por enquanto vale a média do estado.')
      : g && g.erro === 'limite' ? 'As suas pesquisas deste período de 2 meses já foram usadas. Por enquanto vale a média do estado.'
      : g && g.em ? 'Não achei preços suficientes em ' + esc(ci.n) + '. Vale a média do estado.' : 'Consultando os preços de ' + esc(ci.n) + '.';
    if (ci && g && g.pedir && g.resta > 0 && g.estado !== 'buscando') bt = '<p class="note">' + (C.cd ? 'Atualizar' : 'Pesquisar') + ' leva uns 2 minutos.' + quota() + ' Depois, os preços ficam disponíveis por 15 dias para todos os profissionais que usam essa cidade.</p><div class="btns" style="margin-top:8px"><button class="btn btn-line btn-sm" type="button" data-act="cpBuscar">' + (C.cd ? 'Atualizar preços de ' : 'Pesquisar preços de ') + esc(ci.n) + '</button></div>';
    return '<section class="block sn-gasto"><h3>Gasto médio estimado</h3><div class="kpis">' + [[7, 'por semana'], [15, '15 dias'], [30, 'por mês']].map(function (d) { return '<div class="kpi"><span class="kv">' + reais(C.t * d[0] / 7) + '</span><span class="kl">' + d[1] + '</span></div>'; }).join('') + '</div>' +
      '<p class="note">Por semana, algo entre ' + reais(C.t * .85) + ' e ' + reais(C.t * 1.15) + ', conforme a loja, a marca e a época.' + (C.cd ? '' : ' Preços de ' + PR.data + '.') + '</p>' +
      (C.top.length > 1 ? '<p class="note"><b>O que mais pesa na semana:</b> ' + C.top.map(function (x) { return esc(x.n) + ' (' + reaisI(x.r) + ')'; }).join(', ') + '.</p>' : '') +
      (C.pr > C.t * 1.1 ? '<p class="note"><b>Primeira compra:</b> perto de ' + reais(C.pr) + ', porque parte dos itens vem em embalagem que dura mais de uma semana.</p>' : '') +
      (C.sem.length ? '<p class="note"><b>Fora da conta, sem preço:</b> ' + C.sem.map(esc).join(', ') + '. Informe em Ajustar preços.</p>' : '') +
      (p >= 30 ? '<p class="note">' + p + '% do valor usa preços estimados pelo app, sem pesquisa pública. Vale conferir esses itens.</p>' : '') +
      '<div class="sn-uf"><label class="campo">Estado<select id="cpUf">' + Object.keys(UFS).map(function (u) { return '<option value="' + u + '"' + (u === C.uf ? ' selected' : '') + '>' + UFS[u] + '</option>'; }).join('') + '</select></label>' + (mun ? '<label class="campo">Cidade<select id="cpCid"><option value="">Média do estado</option>' + (ci && !mun.some(function (m) { return m[0] === ci.id; }) ? '<option value="' + ci.id + '" selected>' + esc(ci.n) + '</option>' : '') + mun.map(function (m) { return '<option value="' + m[0] + '"' + (ci && ci.id === m[0] ? ' selected' : '') + '>' + esc(m[1]) + (pr.indexOf(m[0]) >= 0 || (ci && ci.id === m[0] && C.cd && !(g && g.pedir)) ? ' · preços prontos' : '') + '</option>'; }).join('') + '</select></label>' : '') + '</div>' + (inf && !(ci && normal(inf).indexOf(normal(ci.n)) >= 0) ? '<p class="note">Cidade informada na anamnese: ' + esc(inf) + '.</p>' : '') + (st ? '<p class="note" role="status">' + st + '</p>' : '') + bt +
      '<label class="sn-chk"><input type="checkbox" id="cpVe"' + (mostraC(a) ? ' checked' : '') + '><span>Mostrar a estimativa para o aluno</span></label>' +
      '<div class="btns" style="margin-top:12px"><button class="btn btn-line btn-sm" type="button" data-act="cpPrecos">Ajustar preços</button><button class="btn btn-line btn-sm" type="button" data-act="cpFonte">De onde vêm</button></div></section>';
  }
  document.addEventListener('change', function (e) { var t = e.target, a; if (!t || (t.id !== 'cpUf' && t.id !== 'cpVe' && t.id !== 'cpCid') || !(a = cur())) return;
    if (t.id === 'cpUf') { a.dieta.uf = t.value; delete a.dieta.cid; cfgP().uf = t.value; delete cfgP().cid; saveCfg(); } else if (t.id === 'cpCid') { a.dieta.uf = ufDe(a); if (+t.value) { a.dieta.cid = { id: +t.value, n: t.selectedOptions[0].textContent.replace(' · preços prontos', ''), uf: a.dieta.uf }; cfgP().cid = a.dieta.cid; cfgP().uf = a.dieta.uf; } else { delete a.dieta.cid; delete cfgP().cid; } saveCfg(); } else a.dieta.custoOff = t.checked ? 0 : 1;
    touch(a); M.redesenha(); });
  var TIPO = { v: 'pesquisa de varejo', a: 'atacado mais margem', g: 'preço de loja', n: 'preço de loja on-line', e: 'estimado pelo app', c: 'pesquisado na cidade', m: 'seu preço' };
  ACT.cpPrecos = function () {
    var a = cur(), uf = ufDe(a), cd = dadosC(a), V = {}, f2 = function (v) { return v ? v.toFixed(2).replace('.', ',') : ''; };
    comprasBase(a).forEach(function (z) { z.i.forEach(function (o) { var g = precoDe(o.n), k = g ? g[0] : 'x:' + normal(o.n); if (!V[k]) V[k] = { n: g ? g[1] : o.n, c: custoItem(o, uf, cd), pad: g ? (cd && cd.precos[k] ? cd.precos[k].v : tabela(g, uf, cd)) : 0, u: ovo(o) ? 'dúzia' : o.liq ? 'litro' : 'kg' }; }); });
    var ks = Object.keys(V);
    openSheet({ title: 'Ajustar preços', tall: true, body: '<p class="note" style="margin:0 0 12px">O preço que você digitar vale para todos os seus alunos e não muda com a cidade. Apague para voltar à média.</p><div class="block sn-pr">' + ks.map(function (k, i) { var x = V[k]; return '<label><span>' + esc(x.n.replace(' (dúzia)', '')) + '<small>R$ por ' + x.u + ' · ' + (x.c ? TIPO[x.c.t] : 'sem preço') + '</small></span><input inputmode="decimal" data-i="' + i + '" value="' + f2(x.c && x.c.v) + '" placeholder="' + f2(x.pad) + '"></label>'; }).join('') + '</div>',
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="cpOk">Salvar</button>',
      onMount: function () { $('cpOk').onclick = function () { var c = cfgP(); document.querySelectorAll('#shB .sn-pr input').forEach(function (i) { var k = ks[+i.dataset.i], v = num(i.value), x = V[k]; if (f2(x.c && x.c.v) === i.value.trim()) return; if (v > 0 && v < 5000) c.p[k] = v; else delete c.p[k]; }); saveCfg(); touch(a); closeSheet(); M.redesenha(); toast('Preços salvos'); }; } });
  };
  ACT.cpFonte = function () { openSheet({ title: 'De onde vêm os preços', tall: true, body: '<div class="sn-fo">' + (function () { var C = dadosC(cur()); if (!C) return ''; return '<p><b>Pesquisa em ' + esc(C.cidade) + ', ' + dataC(C.em) + '.</b> Uma pesquisa vale 15 dias e serve para todos os profissionais que usam a cidade, por isso cidade já pesquisada não gasta as suas pesquisas. A IA procura preços anunciados por mercados populares da cidade e do estado. O app descarta valores fora do padrão, usa o preço do meio e mistura com a tabela abaixo quando há poucos anúncios. Preço de oferta também pesa menos.</p>' + ((C.fontes || []).length ? '<p>Páginas usadas: ' + C.fontes.filter(function (f) { return /^https?:\/\//.test(f.u); }).map(function (f) { return ref(esc(f.l || 'página'), esc(f.u)); }).join(', ') + '.</p>' : ''); })() + '<p><b>Pesquisa de varejo.</b> Carnes, ovos, laticínios, grãos e boa parte do hortifrúti: ' + ref('Deral, governo do Paraná', 'https://www.agricultura.pr.gov.br/deral/precos') + ', média de outubro a dezembro de 2026. Peito de frango, contrafilé e pernil sem osso são calculados pelo preço do corte com osso. Pão de forma, massas e frios: ' + ref('Procon-SP', 'https://www.procon.sp.gov.br/wp-content/uploads/2026/01/CB-Anual-25.pdf') + ', dezembro de 2025. Salmão: ' + ref('Procon-SP, Páscoa', 'https://www.procon.sp.gov.br/wp-content/uploads/2026/05/Relat-Pascoa-2026-NP.pdf') + ', 2026. Azeite e açúcar: ' + ref('InfoPrice', 'https://www.infoprice.co/blog/inflacao-dos-alimentos/') + ', novembro de 2026.</p><p><b>Atacado mais margem.</b> Outras frutas e verduras: Conab, em quatro Ceasas, com a margem de varejo medida nos produtos que têm os dois preços.</p><p><b>Preço de loja.</b> Aveia, iogurte, requeijão, atum e sardinha em lata, pão integral e goma de tapioca: ' + ref('GBarbosa', 'https://www.gbarbosa.com.br/mercearia') + ' e ' + ref('Hiperideal', 'https://www.hiperideal.com.br/frios---laticinios/iogurtes---leite-fermentado/natural') + '. Castanhas: ' + ref('Casas Pedro', 'https://www.casaspedro.com.br/produtos/castanhas-e-oleaginosas') + ' e outras lojas. Vistos em 21/12/2026.</p><p><b>Preço de loja on-line.</b> Whey, creatina, caseína, hipercalórico, maltodextrina, palatinose e barra de proteína, em marcas conhecidas, vistos em dezembro de 2026. Não mudam com a cidade. Marca e promoção mudam bastante o valor.</p><p><b>Estimado pelo app.</b> Itens sem preço conferido, como granola, cottage e pasta de amendoim. São um ponto de partida: ajuste com o preço do mercado do aluno.</p><p><b>Ajuste por estado.</b> Custo da ' + ref('cesta básica do DIEESE e da Conab', 'https://www.coreconpr.gov.br/wp-content/uploads/2026/12/nacional.pdf') + ' na capital, em novembro de 2026. O interior pode ser diferente.</p><p>A conta usa só a quantidade do plano. Quem compra a embalagem fechada gasta mais na primeira compra. Os suplementos da aba Suplementos não entram.</p></div>', foot: '<button class="btn btn-ink" type="button" data-act="closeSheet">Fechar</button>' }); };
  ACT.cpDias = function (el) { UI.cpDias = +el.dataset.v; M.redesenha(); };
  ACT.cpCopiar = function () { var t = textoC(cur()); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Lista copiada'); }).catch(function () { openSheet({ title: 'Lista de compras', body: '<textarea style="width:100%;min-height:300px" aria-label="Lista de compras">' + esc(t) + '</textarea>' }); }); };
  ACT.cpZap = function () { var a = cur(); window.open(waLink(a, textoC(a)), '_blank', 'noopener'); };

  SL_ABAS_DIETA.push(['supl', 'Suplementos', paneSupl], ['qual', 'Qualidade', paneQual], ['comp', 'Compras', paneCompras]);

  var dataA = function (d) { return String(d).split('-').reverse().join('/'); };   /* exames atravessam anos: data completa */
  /* ================= exames ================= */
  var EX = [
    ['Ferro e sangue', [['hb', 'Hemoglobina', 'g/dL'], ['ht', 'Hematócrito', '%'], ['vcm', 'VCM', 'fL'], ['ferr', 'Ferritina', 'ng/mL'], ['fes', 'Ferro sérico', 'µg/dL'], ['ist', 'Saturação de transferrina', '%']]],
    ['Vitaminas e minerais', [['vd', 'Vitamina D (25-OH)', 'ng/mL'], ['b12', 'Vitamina B12', 'pg/mL'], ['fol', 'Folato', 'ng/mL'], ['cas', 'Cálcio', 'mg/dL'], ['mgs', 'Magnésio', 'mg/dL'], ['zns', 'Zinco', 'µg/dL'], ['ks', 'Potássio', 'mEq/L'], ['nas', 'Sódio', 'mEq/L']]],
    ['Glicose', [['gli', 'Glicose em jejum', 'mg/dL'], ['hba', 'Hemoglobina glicada', '%'], ['ins', 'Insulina', 'µUI/mL']]],
    ['Colesterol e triglicerídeos', [['ct', 'Colesterol total', 'mg/dL'], ['ldl', 'LDL', 'mg/dL'], ['hdl', 'HDL', 'mg/dL'], ['tg', 'Triglicerídeos', 'mg/dL']]],
    ['Fígado, rins e músculo', [['tgo', 'TGO (AST)', 'U/L'], ['tgp', 'TGP (ALT)', 'U/L'], ['ggt', 'Gama-GT', 'U/L'], ['crea', 'Creatinina', 'mg/dL'], ['ure', 'Ureia', 'mg/dL'], ['uri', 'Ácido úrico', 'mg/dL'], ['ck', 'CK', 'U/L'], ['pcr', 'Proteína C reativa', 'mg/L']]],
    ['Hormônios', [['tsh', 'TSH', 'µUI/mL'], ['t4l', 'T4 livre', 'ng/dL'], ['tes', 'Testosterona total', 'ng/dL']]]
  ];
  var LIGA = { fe: ['ferr', 'hb', 'ist', 'fes'], vd: ['vd'], b12: ['b12', 'vcm'], b9: ['fol'], ca: ['cas'], mg: ['mgs'], zn: ['zns'], k: ['ks'], na: ['nas'] };
  var grupos = function (a) { var o = a.exOut || []; return o.length ? EX.concat([['Outros', o.map(function (x) { return [x.k, x.n, x.u]; })]]) : EX; };
  var defs = function (a) { var D = {}; grupos(a).forEach(function (g) { g[1].forEach(function (m) { D[m[0]] = { n: m[1], u: m[2] }; }); }); return D; };
  var ord = function (a) { return (a.exames || []).slice().sort(function (x, y) { return y.data.localeCompare(x.data); }); };
  var hist = function (a, k) { return ord(a).filter(function (e) { return e.v && e.v[k]; }).map(function (e) { return Object.assign({ data: e.data, id: e.id }, e.v[k]); }); };
  var estEx = function (r) { return r.min != null && r.v < r.min ? 'abaixo' : r.max != null && r.v > r.max ? 'acima' : r.min != null || r.max != null ? 'ok' : ''; };
  var ETX = { abaixo: 'abaixo da faixa', acima: 'acima da faixa', ok: 'na faixa', '': 'sem faixa' };
  var fxTx = function (r) { return r.min != null && r.max != null ? vx(r.min) + ' a ' + vx(r.max) : r.max != null ? 'até ' + vx(r.max) : r.min != null ? 'a partir de ' + vx(r.min) : ''; };
  var vx = function (v) { return nf(v, 2); };
  var tagEx = function (r) { var e = estEx(r); return '<span class="tag' + (e === 'ok' ? ' up' : e ? ' sn-fora' : '') + '">' + ETX[e] + '</span>'; };
  function linhaEx(a, k, D) { var H = hist(a, k), r = H[0], b = H[1]; return '<button class="mi-a sn-ex" type="button" data-act="exVer" data-k="' + k + '"><span>' + esc(D[k].n) + '<em>' + dataA(r.data) + (fxTx(r) ? ' · faixa do laudo: ' + fxTx(r) : '') + '</em></span><span class="sn-er"><b>' + vx(r.v) + ' ' + esc(D[k].u) + '</b>' + tagEx(r) + (b ? '<em>antes ' + vx(b.v) + '</em>' : '') + '</span></button>'; }
  function paneExames(p, a) {
    var E = ord(a), D = defs(a), fora = 0, H = grupos(a).map(function (g) { var L = g[1].filter(function (m) { var h = hist(a, m[0])[0]; if (h && /a/.test(estEx(h))) fora++; return h; }); return L.length ? '<section class="block mi-bl"><h3>' + g[0] + '</h3>' + L.map(function (m) { return linhaEx(a, m[0], D); }).join('') + '</section>' : ''; }).join('');
    p.innerHTML = '<div class="block mi-quem"><div class="mi-qh"><div><h3>Exames</h3><span class="note">' + (E.length ? plur(E.length, 'laudo') + ' · ' + (fora ? plur(fora, 'resultado', 'resultados') + ' fora da faixa' : 'nenhum resultado fora da faixa') : 'Digite os resultados e a faixa do laudo. O app guarda a evolução por data.') + '</span></div><button class="btn btn-ink btn-sm" type="button" data-act="exNovo">Adicionar exame</button></div></div>' + H +
      (E.length ? '<section class="block"><h3>Laudos</h3><div class="lst">' + E.map(function (e) { return '<button class="li" type="button" data-act="exEd" data-id="' + e.id + '"><span class="li-m"><span class="li-t">' + dataA(e.data) + '</span><span class="li-s">' + [e.lab, plur(Object.keys(e.v || {}).length, 'resultado')].filter(Boolean).map(esc).join(' · ') + '</span></span></button>'; }).join('') + '</div></section>' : '') +
      '<p class="note mi-rod">A comparação usa só a faixa que está no laudo, porque ela muda por laboratório, sexo e idade. O app não interpreta o resultado: isso é do médico ou do nutricionista. O aluno não vê esta parte.</p>';
  }
  function exSheet(e0) {
    var a = cur(), ed = !!e0, e = ed ? clone(e0) : { id: uid(), data: todayISO(), lab: '', obs: '', v: {} }, R = a.exRef || {}, novos = [];
    var val = function (v) { return v == null ? '' : String(v).replace('.', ','); };
    var lin = function (m) { var k = m[0], r = e.v[k] || {}, f = R[k] || {}; return '<fieldset class="sn-f"><legend>' + esc(m[1]) + ' <small>' + esc(m[2]) + '</small></legend><label>Resultado<input data-ex="' + k + '" data-c="v" inputmode="decimal" value="' + val(r.v) + '"></label><label>Faixa de<input data-ex="' + k + '" data-c="min" inputmode="decimal" value="' + val(r.v != null ? r.min : f.min) + '"></label><label>até<input data-ex="' + k + '" data-c="max" inputmode="decimal" value="' + val(r.v != null ? r.max : f.max) + '"></label></fieldset>'; };
    var G = grupos(a);
    openSheet({ title: ed ? 'Laudo de ' + dataA(e.data) : 'Adicionar exame', tall: true, body: '<div class="form"><label class="campo">Data da coleta<input type="date" id="exD" value="' + e.data + '" max="' + todayISO() + '"></label><label class="campo">Laboratório (opcional)<input id="exL" value="' + esc(e.lab || '') + '" maxlength="60"></label></div><p class="note" style="margin:4px 0 12px">Preencha só o que veio no laudo. A faixa de referência fica guardada para o próximo.</p>' +
      G.map(function (g, i) { var tem = g[1].some(function (m) { return e.v[m[0]]; }); return '<details class="block"' + (tem || (!ed && i === 0) ? ' open' : '') + '><summary><h3>' + g[0] + '</h3></summary>' + g[1].map(lin).join('') + '</details>'; }).join('') +
      '<div id="exNv"></div><div class="block"><h3>Outro exame</h3><div class="form"><label class="campo">Nome<input id="exON" maxlength="50"></label><label class="campo">Unidade<input id="exOU" maxlength="16" placeholder="mg/dL"></label></div><button class="btn btn-line btn-sm" type="button" id="exOB">Incluir na lista</button></div><label class="campo">Observação (opcional)<textarea id="exO" maxlength="600">' + esc(e.obs || '') + '</textarea></label>',
      foot: (ed ? '<button class="btn btn-danger" type="button" id="exX">Excluir</button>' : '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button>') + '<button class="btn btn-ink" type="button" id="exOk">Salvar</button>',
      onMount: function () {
        $('exOB').onclick = function () { var n = $('exON').value.trim(), u = $('exOU').value.trim(); if (!n) return $('exON').focus(); var k = 'o_' + normal(n).replace(/ /g, '_').slice(0, 30); if (defs(a)[k] || novos.some(function (x) { return x.k === k; })) return toast('Este exame já está na lista'); novos.push({ k: k, n: n, u: u }); var d = document.createElement('div'); d.className = 'block'; d.innerHTML = lin([k, n, u]); $('exNv').appendChild(d); $('exON').value = $('exOU').value = ''; d.querySelector('input').focus(); };
        $('exOk').onclick = function () {
          var dt = $('exD').value, V = {}, ruim = null; if (!/^\d{4}-\d\d-\d\d$/.test(dt) || dt > todayISO()) { toast('Confira a data da coleta'); return $('exD').focus(); }
          $('shB').querySelectorAll('[data-ex]').forEach(function (i) { var t = i.value.trim(); if (!t) return; var v = num(t); if (!isFinite(v)) { ruim = ruim || i; return; } (V[i.dataset.ex] = V[i.dataset.ex] || {})[i.dataset.c] = v; });
          if (ruim) { toast('Use só números neste campo'); var dd = ruim.closest('details'); if (dd) dd.open = true; return ruim.focus(); }
          var inv = Object.keys(V).find(function (k) { return V[k].min != null && V[k].max != null && V[k].min > V[k].max; }); if (inv) { var f = $('shB').querySelector('[data-ex="' + inv + '"][data-c="min"]'); if (f.closest('details')) f.closest('details').open = true; toast('A faixa está invertida'); return f.focus(); }
          a.exRef = a.exRef || {}; Object.keys(V).forEach(function (k) { if (V[k].v == null) { delete V[k]; return; } if (V[k].min != null || V[k].max != null) a.exRef[k] = { min: V[k].min, max: V[k].max }; });
          if (!Object.keys(V).length) return toast('Preencha pelo menos um resultado');
          novos.forEach(function (x) { if (V[x.k]) (a.exOut = a.exOut || []).push(x); });
          e.data = dt; e.lab = $('exL').value.trim(); e.obs = $('exO').value.trim(); e.v = V; a.exames = (a.exames || []).filter(function (y) { return y.id !== e.id; }).concat([e]); touch(a); closeSheet(); renderPane(); toast('Exame salvo'); };
        var X = $('exX'); if (X) X.onclick = function () { swapSheet(function () { confirmar({ title: 'Excluir este laudo?', text: 'Os resultados de ' + dataA(e.data) + ' saem da evolução.', ok: 'Excluir', danger: true, onOk: function () { a.exames = (a.exames || []).filter(function (y) { return y.id !== e.id; }); touch(a); renderPane(); } }); }); };
      } });
  }
  ACT.exNovo = function () { exSheet(null); };
  ACT.exEd = function (el) { var e = (cur().exames || []).find(function (x) { return x.id === el.dataset.id; }); if (e) exSheet(e); };
  ACT.exVer = function (el) {
    var a = cur(), k = el.dataset.k, D = defs(a)[k], H = hist(a, k), nu = Object.keys(LIGA).find(function (x) { return LIGA[x].indexOf(k) >= 0; }), P = M.perfil(a), linha = '';
    if (nu && P.g && M.pronto() && temItensPl(planoDe(a, 'unico'))) { var S = M.somarPlano(a, 'unico')[nu], al = nu === 'na' ? M.SODIO.alvo : M.alvo(P, nu); linha = '<div class="block"><h3>No plano de hoje</h3><div class="rows"><div class="r"><span>' + N[nu].n + '</span><b>' + vf(S.v) + ' de ' + vf(al) + ' ' + N[nu].u + '</b></div></div><p class="note" style="margin-top:6px">Resultado baixo com plano que cobre a recomendação pode ter outra causa: absorção, perda ou inflamação. Vale levar ao médico.</p></div>'; }
    openSheet({ title: esc(D.n), tall: true, body: '<div class="mi-top"><b>' + vx(H[0].v) + '</b><span>' + esc(D.u) + ' em ' + dataA(H[0].data) + ' · ' + ETX[estEx(H[0])] + (fxTx(H[0]) ? ' (' + fxTx(H[0]) + ')' : '') + '</span></div>' +
      (H.length > 1 ? '<div class="block"><h3>Evolução</h3>' + grafico(H.slice().reverse(), D.u) + '</div>' : '') + linha +
      '<div class="block"><h3>Resultados</h3><div class="rows">' + H.map(function (r) { return '<div class="r"><span>' + dataA(r.data) + '</span><b>' + vx(r.v) + ' ' + esc(D.u) + ' ' + tagEx(r) + '</b></div>'; }).join('') + '</div></div>', foot: '<button class="btn btn-ink btn-full" type="button" data-act="closeSheet">Fechar</button>' });
  };
  function grafico(R, u) {
    var W = 320, A = 120, v = R.map(function (r) { return r.v; }), f = R[R.length - 1], mn = Math.min.apply(null, v.concat(f.min != null ? [f.min] : [])), mx = Math.max.apply(null, v.concat(f.max != null ? [f.max] : [])), sp = (mx - mn) || Math.abs(mx) || 1; mn -= sp * .12; mx += sp * .12;
    var t = R.map(function (r) { return +new Date(r.data); }), t0 = t[0], tt = (t[t.length - 1] - t0) || 1, X = function (i) { return 14 + (W - 28) * (t[i] - t0) / tt; }, Y = function (x) { return 10 + (A - 20) * (1 - (x - mn) / (mx - mn)); };
    var fx = f.min != null || f.max != null ? '<rect x="0" width="' + W + '" y="' + (f.max != null ? Y(f.max) : 0).toFixed(1) + '" height="' + ((f.min != null ? Y(f.min) : A) - (f.max != null ? Y(f.max) : 0)).toFixed(1) + '" fill="var(--ink)" opacity=".07"/>' : '';
    return '<svg class="sn-g" viewBox="0 0 ' + W + ' ' + A + '" role="img" aria-label="' + R.map(function (r) { return dataA(r.data) + ': ' + vx(r.v) + ' ' + u; }).join('; ') + '">' + fx + '<polyline points="' + R.map(function (r, i) { return X(i).toFixed(1) + ',' + Y(r.v).toFixed(1); }).join(' ') + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' + R.map(function (r, i) { return '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(r.v).toFixed(1) + '" r="4" fill="var(--accent)"/>'; }).join('') + '</svg><div class="sn-gx"><span>' + dataA(R[0].data) + '</span>' + (fx ? '<span>área: faixa do laudo</span>' : '') + '<span>' + dataA(f.data) + '</span></div>';
  }
  /* no detalhe do micronutriente: o último exame ligado a ele */
  function exDe(a, k) { if (!LIGA[k]) return ''; var D = defs(a), L = LIGA[k].filter(function (m) { return hist(a, m)[0]; }); return L.length ? '<div class="block"><h3>Último exame</h3><div class="rows">' + L.map(function (m) { var r = hist(a, m)[0]; return '<div class="r"><span>' + esc(D[m].n) + ', ' + dataA(r.data) + '</span><b>' + vx(r.v) + ' ' + esc(D[m].u) + ' ' + tagEx(r) + '</b></div>'; }).join('') + '</div></div>' : ''; }

  SECS.splice(SECS.findIndex(function (s) { return s[0] === 'aval'; }) + 1, 0, ['exames', 'Exames']);
  var rp0 = window.renderPane;
  window.renderPane = function () { var a = cur(), p = $('pane'); if (UI.sec === 'exames' && p && a && !a._modelo) return paneExames(p, a); return rp0.apply(this, arguments); };

  /* ================= relatório: vitaminas, minerais e qualidade do que ele comeu ================= */
  var FONT = { va: 'cenoura, abóbora, couve e ovos', vc: 'laranja, acerola, goiaba e pimentão', vd: 'sol, sardinha, salmão e ovos', ve: 'azeite, castanhas e sementes', b1: 'feijão, aveia e carne suína', b2: 'leite, iogurte e ovos', b3: 'frango, atum e amendoim', b6: 'banana, frango e batata', b9: 'feijão, espinafre e brócolis', b12: 'carnes, ovos e leite', ca: 'leite, iogurte, queijo e couve', fe: 'carne vermelha, feijão e lentilha', mg: 'aveia, castanhas e feijão', zn: 'carne vermelha, feijão e sementes', p: 'leite, carnes e feijão', k: 'banana, feijão, batata e água de coco', cu: 'castanhas, feijão e cacau', mn: 'aveia, abacaxi e castanhas', se: 'castanha-do-pará, ovos e peixes' };
  var rel0 = window.relHTML;
  if (typeof rel0 === 'function') window.relHTML = function (a, N0) {
    var R = rel0.apply(this, arguments); try {
      if (!M.pronto() || !a.dieta || a.dieta.off) return R; var i = R.html.indexOf('<h2>Dieta</h2>'); if (i < 0) return R; var f = R.html.indexOf('</section>', i); if (f < 0) return R;
      var C = comeu(a, R.X.J.dias), P = M.perfil(a); if (!C.S || C.nd < 3 || !P.g) return R;
      var E = {}; M.CALC.forEach(function (k) { E[k] = M.estado(P, k, C.S[k]); }); var ok = M.CALC.filter(function (k) { return E[k] === 'ok'; }).length, bx = M.CALC.filter(function (k) { return E[k] === 'baixo' && k !== 'vd'; }).sort(function (x, y) { return C.S[x].v / M.alvo(P, x) - C.S[y].v / M.alvo(P, y); }).slice(0, 4), I = indicadores(C.S, C.L);
      var kp = function (t, v, s, c) { return '<div class="rl-k ' + c + '"><span>' + t + '</span><b>' + v + '</b><small>' + s + '</small></div>'; }, cl = { ok: 'ok', baixo: 'md', acima: 'md', dado: '' };
      var h = '<section class="rl-s"><h2>Qualidade da alimentação</h2><p class="rl-n2">Média de ' + plur(C.nd, 'dia') + ' com pelo menos 70% das refeições marcadas.</p><div class="rl-kg sm">' + kp('Vitaminas e minerais', ok + '<i> de ' + M.CALC.length + '</i>', 'na recomendação', ok >= 16 ? 'ok' : 'md') + I.filter(function (x) { return x.k !== 'na'; }).map(function (x) { return kp(x.n, vf(x.v) + '<i>' + (x.u === '%' ? '% das kcal' : ' ' + x.u) + '</i>', (x.min ? 'referência: ' : 'referência: até ') + nf(x.a) + (x.u === '%' ? '%' : ' ' + x.u + (x.min ? ' ou mais' : '')) + (x.e === 'dado' ? ' · dado incompleto' : ''), cl[x.e]); }).join('') + '</div>' +
        (bx.length ? '<h3>Para reforçar no prato</h3><ul class="rl-nt">' + bx.map(function (k) { return '<li><b>' + N[k].n + '</b> ' + nf(C.S[k].v / M.alvo(P, k) * 100) + '% da recomendação. Boas fontes: ' + FONT[k] + '.</li>'; }).join('') + '</ul>' : '') + '<p class="rl-n">Estimativa pelas tabelas de alimentos. Ficar abaixo numa semana não quer dizer deficiência.</p></section>';
      R.html = R.html.slice(0, f + 10) + h + R.html.slice(f + 10);
    } catch (e) { console.warn('relatório: qualidade', e); } return R;
  };

  /* ================= o que vai para o aluno (página e arquivo) ================= */
  function paraAluno(a) {
    var L = suplDe(a), B = comprasBase(a), C = custoBase(a, B), tem = B.length && C.t && mostraC(a);
    return (L.length ? '<div class="sn-bl" data-sn="supl"><h2 class="sn-t">Suplementos</h2>' + L.map(function (x) { return '<div class="sn-i" data-id="' + esc(x.id) + '"><div><b>' + esc(x.n) + '</b><span>' + esc(doseTx(x)) + '</span>' + (x.obs ? '<em>' + esc(x.obs) + '</em>' : '') + '</div></div>'; }).join('') + '</div>' : '') +
      (B.length ? '<details class="sn-bl" data-sn="compras"><summary><b class="sn-t">Lista de compras</b><small>para 7 dias</small></summary><div class="sn-cb">' + (tem ? '<div class="sn-gs" data-t="' + C.t.toFixed(2) + '"><span>Gasto médio estimado</span><div><p><b>' + reais(C.t) + '</b>por semana</p><p><b>' + reais(C.t * 15 / 7) + '</b>15 dias</p><p><b>' + reais(C.t * 30 / 7) + '</b>por mês</p></div></div>' : '') + B.map(function (z) { return '<h3>' + z.s + '</h3>' + z.i.map(function (o) { var c = tem ? custoItem(o, C.uf, C.cd) : null; return '<label class="sn-c"><input type="checkbox"' + (c ? ' data-r="' + c.r.toFixed(2) + '"' : '') + ' data-c="' + esc(normal(o.n)) + '" data-g="' + o.g + '" data-u="' + o.un + '" data-l="' + o.liq + '"><span>' + esc(o.n) + '</span><b>' + qtdL(o, 1) + '</b></label>'; }).join(''); }).join('') + '<p class="sn-n">Quantidades aproximadas, em peso de compra, para a primeira opção de cada refeição.' + (tem ? ' Valores: média de preços ' + (C.cd ? 'pesquisada em ' + esc(C.cd.cidade) + ' em ' + dataC(C.cd.em) : 'de ' + PR.data + ', ' + (C.uf === 'BR' ? 'capitais do Brasil' : UFS[C.uf])) + '. Mudam com a loja, a marca e a época. Quem compra a embalagem fechada gasta mais na primeira vez.' + (C.sem.length ? ' Fora da conta: ' + C.sem.map(esc).join(', ') + '.' : '') : '') + '</p></div></details>' : '');
  }
  var CSS_AL = '.sn-bl{background:var(--card);border:1px solid var(--rule);border-radius:var(--r-card);padding:15px 16px;margin:12px 0 0}.sn-t{font-size:17px;font-weight:600;letter-spacing:-.02em;margin:0 0 4px}.sn-i{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 0;border-top:1px solid var(--rule-soft)}.sn-i b{display:block;font-size:15px;font-weight:600}.sn-i span,.sn-i em{display:block;font-size:13px;color:var(--ink-2);font-style:normal;line-height:1.45}' +
    '.sn-bl summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px}.sn-bl summary::-webkit-details-marker{display:none}.sn-bl summary .sn-t{margin:0}.sn-bl summary small{font-size:13px;color:var(--ink-2)}.sn-cb h3{font-size:13px;font-weight:600;color:var(--ink-2);margin:16px 0 2px}.sn-c{display:flex;align-items:center;gap:12px;min-height:46px;padding:7px 0;border-top:1px solid var(--rule-soft);cursor:pointer}.sn-c input{width:22px;height:22px;flex:none;accent-color:var(--ink)}.sn-c span{flex:1;min-width:0;font-size:14.5px}.sn-c b{font-size:13.5px;font-weight:600;text-align:right}.sn-c input:checked~span{text-decoration:line-through;color:var(--ink-2)}.sn-gs{padding:12px 0 4px}.sn-gs>span{font-size:13px;color:var(--ink-2)}.sn-gs>div{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:4px}.sn-gs p{margin:0;font-size:12.5px;color:var(--ink-2)}.sn-gs p b{display:block;font-size:19px;font-weight:500;letter-spacing:-.02em;color:var(--ink)}.sn-gs em{display:block;font-style:normal;font-size:13.5px;margin-top:10px;color:var(--ink)}.sn-n{font-size:12.5px;color:var(--ink-2);margin:12px 0 0}';

  window.SL_NUTRI = { supDia: supDia, comeu: comeu, exDe: exDe, paraAluno: paraAluno, cssAluno: CSS_AL, itensDia: itensDia, comprasBase: comprasBase, custoBase: custoBase, precoDe: precoDe, indicadores: indicadores };
  /* deixa a composição pronta antes de abrir um relatório */
  setTimeout(function () { try { if (ALUNOS.some(function (a) { return Object.keys(((a.registros || {}).dieta) || {}).length || suplDe(a).length; })) M.carregar(); } catch (e) {} }, 2500);

  var css = document.createElement('style'); css.textContent = '.sn-uf{display:flex;gap:10px;margin-top:12px}.sn-uf .campo{flex:1;min-width:0;margin:0}.sn-uf select{width:100%;text-overflow:ellipsis}.sn-cp .r span small{display:block;font-size:12.5px;color:var(--ink-2);margin-top:2px}.sn-cp .r b{text-align:right}.sn-cp .r b small{display:block;font-weight:400;font-size:12.5px;color:var(--ink-2)}.sn-gasto .kv{font-size:21px;white-space:nowrap}.sn-gasto .kpis{margin:10px 0 0}.sn-gasto .note{margin-top:10px}.sn-chk{display:flex;align-items:center;gap:10px;min-height:44px;margin-top:6px;font-size:14.5px}.sn-chk input{width:22px;height:22px;flex:none;accent-color:var(--ink)}.sn-pr label{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--rule-soft,var(--rule))}.sn-pr label:first-child{border-top:0}.sn-pr span{flex:1;min-width:0;font-size:14.5px;font-weight:600}.sn-pr small{display:block;font-weight:400;font-size:12.5px;color:var(--ink-2)}.sn-pr input{width:92px;min-height:44px;font:inherit;font-size:16px;text-align:right;color:var(--ink);background:var(--paper);border:1px solid var(--rule);border-radius:10px;padding:8px 10px}.sn-fo p{font-size:14.5px;line-height:1.55;margin:0 0 12px}.sn-al p{margin:6px 0 0}.sn-lst .mi-a:first-child,.mi-bl .mi-a:first-of-type{border-top:0}.sn-fora{color:var(--down);background:var(--down-soft);border-color:transparent}.sn-ex .sn-er{display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:none;text-align:right}.sn-g{display:block;width:100%;height:auto;margin-top:8px}.sn-gx{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--ink-2);margin-top:4px}' +
    '.sn-f{border:0;border-top:1px solid var(--rule-soft,var(--rule));margin:0;padding:10px 0 12px;display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:8px;min-width:0}.sn-f legend{float:left;grid-column:1/-1;font-size:14.5px;font-weight:600;padding:0}.sn-f legend small{font-weight:400;color:var(--ink-2)}.sn-f label{font-size:12px;color:var(--ink-2);min-width:0}.sn-f input{display:block;width:100%;min-height:44px;margin-top:4px;font:inherit;font-size:16px;color:var(--ink);background:var(--paper);border:1px solid var(--rule);border-radius:10px;padding:8px 10px}';
  document.head.appendChild(css);
})();
