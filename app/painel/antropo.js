/* Seu Logbook · Antropometria completa.
   Substitui a folha "Nova avaliação": 10 dobras (aceita várias tomadas por ponto e usa a mediana), 16 circunferências,
   e calcula o percentual de gordura por todos os protocolos que os dados permitem, lado a lado:
   Jackson & Pollock 7 e 3 dobras, Petroski, Guedes, Durnin & Womersley, Faulkner, Slaughter (8 a 17 anos) e, só com fita,
   Marinha dos EUA (Hodgdon & Beckett), RFM (Woolcott & Bergman) e Deurenberg (IMC).
   O profissional escolhe qual vale; a avaliação guarda o protocolo, para as reavaliações compararem igual com igual.
   Avaliações antigas continuam abrindo: as chaves de dobras e circunferências que já existiam foram mantidas. */
(function () {
  'use strict';
  if (typeof ACT === 'undefined' || typeof openSheet === 'undefined' || typeof cur === 'undefined') return;

  var DB = [['triceps', 'Tríceps'], ['biceps', 'Bíceps'], ['subescapular', 'Subescapular'], ['peitoral', 'Peitoral'], ['axilarMedia', 'Axilar média'],
    ['suprailiaca', 'Suprailíaca'], ['supraespinal', 'Supraespinal'], ['abdominal', 'Abdominal'], ['coxa', 'Coxa'], ['panturrilha', 'Panturrilha medial']];
  var CI = [['pescoco', 'Pescoço'], ['ombros', 'Ombros'], ['peito', 'Tórax'], ['cintura', 'Cintura (mais estreita)'], ['abdomen', 'Abdômen (no umbigo)'], ['quadril', 'Quadril'],
    ['bracoD', 'Braço relaxado D'], ['bracoE', 'Braço relaxado E'], ['bracoCD', 'Braço contraído D'], ['bracoCE', 'Braço contraído E'], ['antebD', 'Antebraço D'], ['antebE', 'Antebraço E'],
    ['coxaD', 'Coxa D'], ['coxaE', 'Coxa E'], ['pantD', 'Panturrilha D'], ['pantE', 'Panturrilha E']];
  var NOME = {}; DB.forEach(function (x) { NOME[x[0]] = x[1].toLowerCase(); });
  var L10 = function (x) { return Math.log(x) / Math.LN10; };
  var DW = { M: [[16, 1.1533, .0643], [19, 1.1620, .0630], [29, 1.1631, .0632], [39, 1.1422, .0544], [49, 1.1620, .0700], [200, 1.1715, .0779]],
             F: [[16, 1.1369, .0598], [19, 1.1549, .0678], [29, 1.1599, .0717], [39, 1.1423, .0632], [49, 1.1333, .0612], [200, 1.1339, .0645]] };

  /* Cada protocolo: dobras usadas (por sexo) e a conta. dens = densidade corporal (vira % pela equação de Siri ou de Brozek); pct = % direto. */
  var PROT = [
    { id: 'jp7', n: 'Jackson & Pollock · 7 dobras', ref: 'adultos de 18 a 61 anos', d: function () { return ['peitoral', 'axilarMedia', 'triceps', 'subescapular', 'abdominal', 'suprailiaca', 'coxa']; },
      dens: function (S, i, sx) { return sx === 'M' ? 1.112 - .00043499 * S + .00000055 * S * S - .00028826 * i : 1.097 - .00046971 * S + .00000056 * S * S - .00012828 * i; } },
    { id: 'jp3', n: 'Jackson & Pollock · 3 dobras', ref: 'adultos de 18 a 61 anos', d: function (sx) { return sx === 'M' ? ['peitoral', 'abdominal', 'coxa'] : ['triceps', 'suprailiaca', 'coxa']; },
      dens: function (S, i, sx) { return sx === 'M' ? 1.10938 - .0008267 * S + .0000016 * S * S - .0002574 * i : 1.0994921 - .0009929 * S + .0000023 * S * S - .0001392 * i; } },
    { id: 'pet', n: 'Petroski · 4 dobras', ref: 'adultos brasileiros', d: function (sx) { return sx === 'M' ? ['subescapular', 'triceps', 'suprailiaca', 'panturrilha'] : ['axilarMedia', 'suprailiaca', 'coxa', 'panturrilha']; },
      dens: function (S, i, sx) { return sx === 'M' ? 1.10726863 - .00081201 * S + .00000212 * S * S - .00041761 * i : 1.1954713 - .07513507 * L10(S) - .00041072 * i; } },
    { id: 'gue', n: 'Guedes · 3 dobras', ref: 'universitários brasileiros', d: function (sx) { return sx === 'M' ? ['triceps', 'suprailiaca', 'abdominal'] : ['coxa', 'suprailiaca', 'subescapular']; },
      dens: function (S, i, sx) { return sx === 'M' ? 1.17136 - .06706 * L10(S) : 1.1665 - .07063 * L10(S); } },
    { id: 'dw4', n: 'Durnin & Womersley · 4 dobras', ref: 'de 16 a 72 anos', d: function () { return ['biceps', 'triceps', 'subescapular', 'suprailiaca']; },
      dens: function (S, i, sx) { var T = DW[sx], k = 0; while (k < T.length - 1 && i > T[k][0]) k++; return T[k][1] - T[k][2] * L10(S); } },
    { id: 'fau', n: 'Faulkner · 4 dobras', ref: 'muito usado em atletas', d: function () { return ['triceps', 'subescapular', 'suprailiaca', 'abdominal']; },
      pct: function (S) { return .153 * S + 5.783; } },
    { id: 'sla', n: 'Slaughter · 2 dobras', ref: 'de 8 a 17 anos', jovem: true, d: function () { return ['triceps', 'panturrilha']; },
      pct: function (S, i, sx) { return sx === 'M' ? .735 * S + 1 : .61 * S + 5.1; } }
  ];
  var FITA = [
    { id: 'navy', n: 'Marinha dos EUA · só fita', ref: 'pescoço, cintura, quadril e altura',
      falta: function (m, sx) { var f = []; if (!(m.alt > 0)) f.push('altura'); if (!(m.c.pescoco > 0)) f.push('pescoço'); if (sx === 'M') { if (!(m.c.abdomen > 0 || m.c.cintura > 0)) f.push('abdômen'); } else { if (!(m.c.cintura > 0)) f.push('cintura'); if (!(m.c.quadril > 0)) f.push('quadril'); } return f; },
      pct: function (m, sx) { var x = sx === 'M' ? (m.c.abdomen || m.c.cintura) - m.c.pescoco : m.c.cintura + m.c.quadril - m.c.pescoco; if (!(x > 0)) return NaN;
        return sx === 'M' ? 495 / (1.0324 - .19077 * L10(x) + .15456 * L10(m.alt)) - 450 : 495 / (1.29579 - .35004 * L10(x) + .221 * L10(m.alt)) - 450; } },
    { id: 'rfm', n: 'RFM · só fita', ref: 'cintura e altura',
      falta: function (m) { var f = []; if (!(m.alt > 0)) f.push('altura'); if (!(m.c.cintura > 0)) f.push('cintura'); return f; },
      pct: function (m, sx) { return (sx === 'M' ? 64 : 76) - 20 * m.alt / m.c.cintura; } },
    { id: 'imc', n: 'Deurenberg · pelo IMC', ref: 'peso, altura e idade; a menos precisa',
      falta: function (m) { var f = []; if (!(m.alt > 0)) f.push('altura'); if (!(m.peso > 0)) f.push('peso'); if (!(m.idade > 0)) f.push('idade'); return f; },
      pct: function (m, sx) { var imc = m.peso / Math.pow(m.alt / 100, 2); return 1.2 * imc + .23 * m.idade - 10.8 * (sx === 'M' ? 1 : 0) - 5.4; } }
  ];
  var conv = function (D, c) { return c === 'brozek' ? 457 / D - 414.2 : 495 / D - 450; };
  /* "12 13 12,5" ou "12/13/12,5" -> mediana das tomadas */
  function mediana(tx) {
    var v = String(tx == null ? '' : tx).split(/[\s\/;]+/).map(function (s) { return parseFloat(s.replace(',', '.')); }).filter(function (x) { return isFinite(x) && x > 0; }).sort(function (a, b) { return a - b; });
    if (!v.length) return NaN; var h = v.length >> 1; return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2;
  }
  /* m = { sexo, idade, peso, alt (cm), d: {dobras em mm}, c: {circunferências em cm}, conv } */
  function calcular(m) {
    var sx = m.sexo, out = [];
    PROT.forEach(function (P) {
      if (P.jovem ? !(m.idade < 18) : m.idade < 18 && m.idade > 0 && P.id !== 'dw4') return;
      var ks = P.d(sx || 'M'), falta = ks.filter(function (k) { return !(m.d[k] > 0); }).map(function (k) { return NOME[k]; });
      if (!sx) falta.unshift('sexo'); if (!P.jovem && P.id !== 'gue' && P.id !== 'fau' && !(m.idade > 0)) falta.unshift('idade');
      var r = { id: P.id, n: P.n, ref: P.ref, dobras: ks, falta: falta, tipo: 'dobras' };
      if (!falta.length) { var S = ks.reduce(function (s, k) { return s + m.d[k]; }, 0); r.soma = S; r.pct = P.pct ? P.pct(S, m.idade, sx) : conv(P.dens(S, m.idade, sx), m.conv); if (P.dens) r.dens = P.dens(S, m.idade, sx); }
      out.push(r);
    });
    FITA.forEach(function (P) {
      var falta = P.falta(m, sx || 'M'); if (!sx) falta.unshift('sexo');
      var r = { id: P.id, n: P.n, ref: P.ref, falta: falta, tipo: 'fita' }; if (!falta.length) r.pct = P.pct(m, sx);
      out.push(r);
    });
    out.forEach(function (r) { if (!(r.pct > 1 && r.pct < 70)) { if (isFinite(r.pct)) r.falta = ['valores fora da faixa da fórmula']; delete r.pct; } });
    return out;
  }
  function indices(m, pct) {
    var I = {}, h = m.alt / 100;
    if (m.peso > 0 && h > 0) I.imc = m.peso / (h * h);
    if (m.c.cintura > 0 && m.c.quadril > 0) I.rcq = m.c.cintura / m.c.quadril;
    if (m.c.cintura > 0 && m.alt > 0) I.rce = m.c.cintura / m.alt;
    var ds = DB.map(function (x) { return m.d[x[0]]; }).filter(function (x) { return x > 0; }); if (ds.length) { I.soma = ds.reduce(function (a, b) { return a + b; }, 0); I.nd = ds.length; }
    if (pct > 0 && m.peso > 0) { I.mg = m.peso * pct / 100; I.mm = m.peso - I.mg; if (h > 0) { I.ffmi = I.mm / (h * h); I.ffmiN = I.ffmi + 6.1 * (1.8 - h); } }
    /* área muscular do braço corrigida (Heymsfield): tira a gordura (dobra do tríceps) e o osso */
    ['D', 'E'].forEach(function (l) { var cb = m.c['braco' + l]; if (cb > 0 && m.d.triceps > 0 && m.sexo) { var cmb = cb - Math.PI * m.d.triceps / 10; I['amb' + l] = cmb * cmb / (4 * Math.PI) - (m.sexo === 'M' ? 10 : 6.5); } });
    return I;
  }
  window.SL_antropo = { calcular: calcular, indices: indices, mediana: mediana, DOBRAS: DB, CIRC: CI };

  /* as listas do painel ganham os pontos novos (relatórios e gráficos usam as mesmas chaves) */
  try { DB.forEach(function (x) { if (!DOBRAS.some(function (y) { return y[0] === x[0]; })) DOBRAS.push(x); }); CI.forEach(function (x) { var y = CIRC.find(function (z) { return z[0] === x[0]; }); if (y) y[1] = x[1]; else CIRC.push(x); }); } catch (e) {}


  /* vai para o app do aluno (aba Evolução): as 4 últimas avaliações, só com o que foi medido */
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) { var S = mp0.apply(this, arguments); try {
    var L = (a.avaliacoes || []).slice().sort(function (x, y) { return y.data.localeCompare(x.data); }).slice(0, 4);
    if (S && S.ativo !== false && L.length) S.aval = L.map(function (v) { var c = {}, n = function (x) { x = num(x); return isFinite(x) ? x : null; };
      CI.forEach(function (x) { var q = n((v.circ || {})[x[0]]); if (q) c[x[0]] = q; });
      return { d: v.data, peso: n(v.peso), bf: n(v.bf), mm: n(v.mm), mg: n(v.mg), prot: String(v.protNome || '').slice(0, 60), ind: v.ind || null, circ: c }; });
  } catch (e) {} return S; };
  var st = document.createElement('style');
  st.textContent = '.at-r{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--rule,rgba(128,128,128,.25));cursor:pointer}.at-r:first-child{border-top:0}.at-r input{flex:none;width:18px;height:18px;margin:0}' +
    '.at-r b{display:block;font-size:13.5px;font-weight:600}.at-r small{display:block;font-size:11.5px;color:var(--ink-2);line-height:1.35}.at-r .at-v{margin-left:auto;font-size:17px;font-weight:700;white-space:nowrap}.at-r.off{cursor:default;opacity:.6}.at-r.off .at-v{font-size:12px;font-weight:500}' +
    '.at-i{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.at-i div{border:1px solid var(--rule,rgba(128,128,128,.25));border-radius:12px;padding:9px 10px;min-width:0}.at-i b{display:block;font-size:16px}.at-i span{display:block;font-size:11px;color:var(--ink-2);line-height:1.3}' +
    '.at-s{font-weight:600;cursor:pointer}.at-u{font-size:11px;color:var(--ink-2);font-weight:500}.campo.at-p{color:var(--ink);font-weight:700}.campo.at-p input{border-color:var(--ink,currentColor)}.at-f{display:flex;gap:6px;align-items:stretch}.at-f input{flex:1;min-width:0}.at-f button{flex:none;width:38px;border:1px solid var(--rule,rgba(128,128,128,.3));border-radius:12px;background:none;color:var(--ink-2);font-size:18px;cursor:pointer}';
  document.head.appendChild(st);

  var f1 = function (x) { return fmt(x, 1); };
  function imcTx(v) { return v < 18.5 ? 'abaixo do peso' : v < 25 ? 'faixa saudável' : v < 30 ? 'sobrepeso' : 'obesidade'; }

  avalSheet = function (v) {
    var a = cur(), novo = !v;
    var A = v ? clone(v) : { id: uid(), data: todayISO(), peso: a.dados.peso, bf: '', mm: '', mg: '', circ: {}, dobras: {}, obs: '' };
    A.circ = A.circ || {}; A.dobras = A.dobras || {}; A.tomadas = A.tomadas || {};
    if (novo) { /* já sugere o protocolo da avaliação anterior, para comparar igual com igual */
      var ant = a.avaliacoes.slice().sort(function (x, y) { return y.data.localeCompare(x.data); })[0]; if (ant && ant.prot) { A.prot = ant.prot; A.conv = ant.conv; }
    }
    var alt0 = A.altura || a.dados.altura || '', sx0 = sexoDe(a.dados.sexo), id0 = idadeDe(a.dados);
    var inp = function (id, lbl, val, un, ph) { return '<label class="campo" data-k="' + id + '">' + lbl + (un ? ' <span class="at-u">(' + un + ')</span>' : '') + '<input id="' + id + '" inputmode="decimal" value="' + esc(val == null ? '' : val) + '"' + (ph ? ' placeholder="' + ph + '"' : '') + '></label>'; };
    openSheet({ title: v ? 'Avaliação de ' + dataBR(v.data) : 'Nova avaliação', tall: true, body:
      '<div class="form"><label class="campo">Data<input id="avD" type="date" value="' + esc(A.data) + '"></label>' + inp('avP', 'Peso', A.peso, 'kg') + inp('avH', 'Altura', alt0, 'cm') + inp('avI', 'Idade', isFinite(id0) ? id0 : '', 'anos') + '</div>' +
      '<div class="opts" style="margin:-2px 0 12px" id="avSx">' + [['M', 'Homem'], ['F', 'Mulher']].map(function (o) { return '<button class="opt sm' + (sx0 === o[0] ? ' on' : '') + '" type="button" data-sx="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '<span class="note" style="align-self:center">as fórmulas mudam conforme o sexo e a idade</span></div>' +
      '<details class="block" style="margin:0 0 10px;padding:14px" open><summary class="at-s">Dobras cutâneas (mm)</summary><p class="note" style="margin:8px 0 10px">Meça do lado direito. Para mais precisão, faça 2 ou 3 tomadas por ponto: toque em + para digitar a próxima (ex.: 12 13 12,5) e o app usa a mediana. Os pontos em destaque são os do protocolo escolhido.</p><div class="form">' +
        DB.map(function (x) { return inp('avF_' + x[0], x[1], A.tomadas[x[0]] || A.dobras[x[0]]).replace(/(<input[^>]*>)/, '<span class="at-f">$1<button type="button" data-mais="avF_' + x[0] + '" aria-label="Outra tomada de ' + x[1] + '">+</button></span>'); }).join('') + '</div></details>' +
      '<details class="block" style="margin:0 0 10px;padding:14px"' + (Object.keys(A.circ).some(function (k) { return A.circ[k] !== ''; }) || novo ? ' open' : '') + '><summary class="at-s">Circunferências (cm)</summary><p class="note" style="margin:8px 0 10px">Fita justa, sem apertar a pele. Pescoço, cintura, abdômen e quadril já permitem estimar a gordura sem adipômetro.</p><div class="form">' +
        CI.map(function (x) { return inp('avC_' + x[0], x[1], A.circ[x[0]]); }).join('') + '</div></details>' +
      '<div class="block" style="margin:0 0 10px;padding:14px"><div class="row-sw" style="margin-bottom:4px"><b>Percentual de gordura</b><div class="opts" id="avCv">' + [['siri', 'Siri'], ['brozek', 'Brozek']].map(function (o) { return '<button class="opt sm' + ((A.conv || 'siri') === o[0] ? ' on' : '') + '" type="button" data-cv="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
        '<p class="note" style="margin:0 0 4px">Escolha o protocolo que vale para esta avaliação. Use o mesmo nas reavaliações.</p><div id="avR"></div>' +
        '<label class="at-r"><input type="radio" name="avPr" value="manual"><span><b>Informar manualmente</b><small>bioimpedância, DEXA ou outro método</small></span><span class="at-v"><input id="avB" inputmode="decimal" value="' + esc(A.prot && A.prot !== 'manual' ? '' : (A.bf == null ? '' : A.bf)) + '" style="width:70px;text-align:right" placeholder="%"></span></label>' +
        '<div class="at-i" id="avX"></div></div>' +
      '<label class="campo">Observações<textarea id="avO" placeholder="Quem mediu, adipômetro usado, horário, condições">' + esc(A.obs) + '</textarea></label>' +
      (v ? '<button class="btn btn-danger" type="button" id="avDel">Excluir avaliação</button>' : ''),
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="avOk">Salvar avaliação</button>',
      onMount: function (sh) {
        var sx = sx0, cv = A.conv || 'siri', prot = A.prot || (A.bf !== '' && A.bf != null ? 'manual' : ''), res = [], esc0 = !novo && !!prot, pref = novo ? A.prot : '';
        function ler() {
          var m = { sexo: sx, idade: num($('avI').value), peso: num($('avP').value), alt: num($('avH').value), d: {}, c: {}, conv: cv };
          if (m.alt > 0 && m.alt < 3) m.alt *= 100; /* digitou em metros */
          DB.forEach(function (x) { var q = mediana($('avF_' + x[0]).value); if (q > 0) m.d[x[0]] = q; });
          CI.forEach(function (x) { var q = num($('avC_' + x[0]).value); if (q > 0) m.c[x[0]] = q; });
          return m;
        }
        function pctAtual(m) { if (prot === 'manual') return num($('avB').value); var r = res.find(function (x) { return x.id === prot; }); return r && r.pct > 0 ? r.pct : NaN; }
        function pinta() {
          var m = ler(); res = calcular(m);
          var ok = res.filter(function (r) { return r.pct > 0; });
          if (!esc0) prot = ok.some(function (r) { return r.id === pref; }) ? pref : ok.length ? ok[0].id : (num($('avB').value) > 0 ? 'manual' : '');
          $('avR').innerHTML = res.map(function (r) {
            var on = r.pct > 0;
            return '<label class="at-r' + (on ? '' : ' off') + '"><input type="radio" name="avPr" value="' + r.id + '"' + (on ? '' : ' disabled') + (prot === r.id && on ? ' checked' : '') + '><span><b>' + r.n + '</b><small>' + r.ref + (on && r.soma ? ' · soma ' + f1(r.soma) + ' mm' : '') + '</small></span><span class="at-v">' + (on ? f1(r.pct) + '%' : 'falta ' + r.falta.slice(0, 3).join(', ') + (r.falta.length > 3 ? '…' : '')) + '</span></label>';
          }).join('');
          var man = sh.querySelector('input[name=avPr][value=manual]'); if (man) man.checked = prot === 'manual';
          var usa = (PROT.find(function (p) { return p.id === prot; }) || { d: function () { return []; } }).d(sx || 'M');
          DB.forEach(function (x) { var l = sh.querySelector('[data-k="avF_' + x[0] + '"]'); if (l) l.classList.toggle('at-p', usa.indexOf(x[0]) >= 0); });
          var p = pctAtual(m), I = indices(m, p), c = [];
          if (I.mg) c.push([f1(I.mm) + ' kg', 'massa magra'], [f1(I.mg) + ' kg', 'massa gorda']);
          if (I.ffmi) c.push([f1(I.ffmiN), 'FFMI ajustado (massa magra pela altura)']);
          if (I.imc) c.push([f1(I.imc), 'IMC · ' + imcTx(I.imc)]);
          if (I.rce) c.push([fmt(I.rce, 2), 'cintura/altura' + (I.rce >= .5 ? ' · acima de 0,5' : '')]);
          if (I.rcq) c.push([fmt(I.rcq, 2), 'cintura/quadril']);
          if (I.soma) c.push([f1(I.soma) + ' mm', 'soma de ' + I.nd + ' dobras']);
          if (I.ambD) c.push([f1(I.ambD) + ' cm²', 'área muscular do braço D']);
          if (I.ambE) c.push([f1(I.ambE) + ' cm²', 'área muscular do braço E']);
          $('avX').innerHTML = c.map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
          return { m: m, p: p, I: I };
        }
        sh.addEventListener('input', function (e) { if (e.target.id === 'avB' && e.target.value.trim()) { prot = 'manual'; esc0 = true; } if (e.target.name !== 'avPr') pinta(); });
        sh.addEventListener('change', function (e) { if (e.target.name === 'avPr') { prot = e.target.value; esc0 = true; pinta(); } });
        $('avSx').onclick = function (e) { var b = e.target.closest('[data-sx]'); if (!b) return; sx = b.dataset.sx; [].forEach.call(this.querySelectorAll('.opt'), function (o) { o.classList.toggle('on', o === b); }); pinta(); };
        $('avCv').onclick = function (e) { var b = e.target.closest('[data-cv]'); if (!b) return; cv = b.dataset.cv; [].forEach.call(this.querySelectorAll('.opt'), function (o) { o.classList.toggle('on', o === b); }); pinta(); };
        sh.addEventListener('click', function (e) { var b = e.target.closest('[data-mais]'); if (!b) return; e.preventDefault(); var i = $(b.dataset.mais); if (i.value.trim()) i.value = i.value.trim() + ' '; i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (x) {} });
        pinta();
        $('avOk').onclick = function () {
          var R = pinta(), m = R.m, r1 = function (x) { return Math.round(x * 10) / 10; };
          A.data = $('avD').value || todayISO(); A.peso = m.peso > 0 ? m.peso : ''; A.altura = m.alt > 0 ? m.alt : ''; A.obs = $('avO').value.trim();
          A.dobras = {}; A.tomadas = {}; DB.forEach(function (x) { var t = $('avF_' + x[0]).value.trim(); A.dobras[x[0]] = m.d[x[0]] > 0 ? r1(m.d[x[0]]) : ''; if (/[\s\/;]/.test(t) && m.d[x[0]] > 0) A.tomadas[x[0]] = t; });
          A.circ = {}; CI.forEach(function (x) { A.circ[x[0]] = m.c[x[0]] > 0 ? m.c[x[0]] : ''; });
          if (R.p > 0) { A.bf = r1(R.p); A.prot = prot; A.conv = cv; var P = res.find(function (x) { return x.id === prot; }); A.protNome = prot === 'manual' ? 'Informado manualmente' : P ? P.n : ''; }
          else { A.bf = ''; delete A.prot; delete A.protNome; }
          A.mm = A.peso !== '' && A.bf !== '' ? r1(A.peso * (1 - A.bf / 100)) : ''; A.mg = A.peso !== '' && A.mm !== '' ? r1(A.peso - A.mm) : '';
          A.ind = {}; Object.keys(R.I).forEach(function (k) { if (isFinite(R.I[k])) A.ind[k] = Math.round(R.I[k] * 100) / 100; });
          if (sx && !sexoDe(a.dados.sexo)) a.dados.sexo = sx; if (m.alt > 0 && !a.dados.altura) a.dados.altura = String(m.alt); if (m.idade > 0 && !isFinite(idadeDe(a.dados))) a.dados.idade = String(m.idade);
          var i = a.avaliacoes.findIndex(function (x) { return x.id === A.id; }); if (i >= 0) a.avaliacoes[i] = A; else a.avaliacoes.push(A);
          var ult = a.avaliacoes.slice().sort(function (x, y) { return y.data.localeCompare(x.data); })[0], msg = 'Avaliação salva';
          if (ult.id === A.id && A.peso !== '') { a.dados.peso = String(A.peso); if (A.bf !== '') a.dados.bf = String(A.bf); msg = 'Avaliação salva. Peso da ficha atualizado.'; }
          touch(a); closeSheet(); renderAluno(); toast(msg);
        };
        var d = $('avDel'); if (d) d.onclick = function () { swapSheet(function () { confirmar({ title: 'Excluir esta avaliação?', text: 'As outras avaliações não mudam.', ok: 'Excluir', danger: true, onOk: function () { a.avaliacoes = a.avaliacoes.filter(function (x) { return x.id !== A.id; }); touch(a); renderPane(); } }); }); };
      } });
  };

  /* resumo da última avaliação na aba: protocolo usado e índices, com a variação desde a anterior */
  var _pane = paneAval;
  paneAval = function (p, a) {
    _pane(p, a);
    try {
      var L = a.avaliacoes.slice().sort(function (x, y) { return x.data.localeCompare(y.data); }), u = L[L.length - 1]; if (!u || !u.ind) return;
      var ant = L.slice(0, -1).reverse().find(function (x) { return x.ind; }), I = u.ind, c = [];
      var dif = function (k, d) { if (!ant || !isFinite(ant.ind[k]) || !isFinite(I[k])) return ''; var x = I[k] - ant.ind[k]; return Math.abs(x) < Math.pow(10, -d) / 2 ? '' : ' (' + (x > 0 ? '+' : '−') + fmt(Math.abs(x), d) + ')'; };
      if (isFinite(I.mg)) c.push([f1(I.mg) + ' kg', 'massa gorda' + dif('mg', 1)]);
      if (isFinite(I.ffmiN)) c.push([f1(I.ffmiN), 'FFMI ajustado' + dif('ffmiN', 1)]);
      if (isFinite(I.soma)) c.push([f1(I.soma) + ' mm', 'soma de ' + I.nd + ' dobras' + (ant && ant.ind.nd === I.nd ? dif('soma', 1) : '')]);
      if (isFinite(I.imc)) c.push([f1(I.imc), 'IMC' + dif('imc', 1)]);
      if (isFinite(I.rce)) c.push([fmt(I.rce, 2), 'cintura/altura' + dif('rce', 2)]);
      if (isFinite(I.rcq)) c.push([fmt(I.rcq, 2), 'cintura/quadril' + dif('rcq', 2)]);
      if (isFinite(I.ambD)) c.push([f1(I.ambD) + ' cm²', 'área muscular do braço D' + dif('ambD', 1)]);
      if (!c.length) return;
      var k = p.querySelector('.kpis'); if (!k) return;
      k.insertAdjacentHTML('afterend', '<div class="block"><div class="row-sw" style="margin-bottom:2px"><h3 style="margin:0">Composição corporal</h3><span class="note">' + dataBR(u.data) + '</span></div>' +
        (u.protNome ? '<p class="note" style="margin:0">' + esc(u.protNome) + (u.prot !== 'manual' && u.conv === 'brozek' ? ' · Brozek' : '') + (ant && ant.prot && ant.prot !== u.prot ? ' · protocolo diferente da avaliação anterior: a variação do % de gordura não é comparável' : '') + '</p>' : '') +
        '<div class="at-i">' + c.map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div></div>');
    } catch (e) {}
  };
})();
