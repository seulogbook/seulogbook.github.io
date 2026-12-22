/* Seu Logbook · avaliação física e testes de desempenho no app do aluno (aba Evolução).
   Os dados vêm na página do aluno: SNAP.aval (antropo.js) e SNAP.tst (testes.js), publicados pelo painel. Só leitura. */
(function () {
  'use strict';
  if (typeof montarEvolucao !== 'function' || typeof SNAP === 'undefined') return;
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var f = function (x, d) { d = d == null ? 1 : d; return (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toLocaleString('pt-BR', { maximumFractionDigits: d }); };
  var dia = function (d) { var p = String(d || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0].slice(2) : ''; };
  var ok = function (x) { return typeof x === 'number' && isFinite(x); };
  var CIRC = [['pescoco', 'Pescoço'], ['ombros', 'Ombros'], ['peito', 'Tórax'], ['cintura', 'Cintura'], ['abdomen', 'Abdômen'], ['quadril', 'Quadril'], ['bracoD', 'Braço relaxado D'], ['bracoE', 'Braço relaxado E'], ['bracoCD', 'Braço contraído D'], ['bracoCE', 'Braço contraído E'],
    ['antebD', 'Antebraço D'], ['antebE', 'Antebraço E'], ['coxaD', 'Coxa D'], ['coxaE', 'Coxa E'], ['pantD', 'Panturrilha D'], ['pantE', 'Panturrilha E']];
  var st = document.createElement('style');
  st.textContent = '.av-g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}.av-g div{border:1px solid var(--rule,rgba(128,128,128,.25));border-radius:12px;padding:9px 10px;min-width:0}.av-g b{display:block;font-size:17px}.av-g span{display:block;font-size:11px;color:var(--ink-2);line-height:1.3}.av-g i{font-style:normal;font-size:11px;color:var(--ink-2)}' +
    '.av-t{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}.av-t td{padding:6px 0;border-top:1px solid var(--rule,rgba(128,128,128,.2))}.av-t td:nth-child(n+2){text-align:right;white-space:nowrap}.av-t tr:first-child td{border-top:0}.av-t small{color:var(--ink-2)}' +
    '.av-k{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2);margin:12px 0 2px}.av-n{font-size:12px;color:var(--ink-2);margin:0}';
  document.head.appendChild(st);
  var dif = function (a, b, d, un) { if (!ok(a) || !ok(b)) return ''; var x = a - b; if (Math.abs(x) < Math.pow(10, -d) / 2) return ''; return ' <i>' + (x > 0 ? '+' : '−') + f(Math.abs(x), d) + (un || '') + '</i>'; };

  function avalHTML() {
    var L = Array.isArray(SNAP.aval) ? SNAP.aval : []; if (!L.length) return '';
    var u = L[0], a = L[1] || {}, I = u.ind || {}, J = a.ind || {}, c = [];
    if (ok(u.peso)) c.push([f(u.peso) + ' kg' + dif(u.peso, a.peso, 1), 'peso']);
    if (ok(u.bf)) c.push([f(u.bf) + '%' + dif(u.bf, a.bf, 1), 'gordura']);
    if (ok(u.mm)) c.push([f(u.mm) + ' kg' + dif(u.mm, a.mm, 1), 'massa magra']);
    if (ok(u.mg)) c.push([f(u.mg) + ' kg' + dif(u.mg, a.mg, 1), 'massa gorda']);
    if (ok(I.soma)) c.push([f(I.soma) + ' mm' + (J.nd === I.nd ? dif(I.soma, J.soma, 1) : ''), 'soma de ' + I.nd + ' dobras']);
    if (ok(I.rce)) c.push([f(I.rce, 2) + dif(I.rce, J.rce, 2), 'cintura/altura']);
    if (ok(I.imc)) c.push([f(I.imc) + dif(I.imc, J.imc, 1), 'IMC']);
    if (ok(I.ffmiN)) c.push([f(I.ffmiN) + dif(I.ffmiN, J.ffmiN, 1), 'massa magra pela altura (FFMI)']);
    var circ = CIRC.filter(function (x) { return ok((u.circ || {})[x[0]]); }).map(function (x) { var v = u.circ[x[0]], p = (a.circ || {})[x[0]]; return '<tr><td>' + x[1] + '</td><td><small>' + (ok(p) ? f(p) : '') + '</small></td><td><b>' + f(v) + ' cm</b>' + dif(v, p, 1) + '</td></tr>'; }).join('');
    if (!c.length && !circ) return '';
    return '<div class="ev-b"><h3>Avaliação física</h3><p class="av-n">' + dia(u.d) + (u.prot ? ' · ' + E(u.prot) : '') + (L[1] ? ' · comparada com ' + dia(a.d) : '') + '</p>' +
      (c.length ? '<div class="av-g">' + c.map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>' : '') +
      (circ ? '<div class="av-k">Circunferências</div><table class="av-t">' + circ + '</table>' : '') +
      (L[1] && u.prot && a.prot && u.prot !== a.prot ? '<p class="av-n" style="margin-top:8px">As duas avaliações usaram protocolos diferentes: a variação da gordura não é comparável.</p>' : '') + '</div>';
  }
  function testesHTML() {
    var L = Array.isArray(SNAP.tst) ? SNAP.tst : []; if (!L.length) return '';
    var CAT = { f: 'Força', p: 'Potência', e: 'Endurance' }, h = '';
    ['f', 'p', 'e'].forEach(function (k) { var X = L.filter(function (x) { return x.cat === k; }); if (!X.length) return;
      h += '<div class="av-k">' + CAT[k] + '</div><table class="av-t">' + X.map(function (x) { var r = (x.r && x.r[0]) || ['', ''], v = '';
        if (ok(x.p) && ok(x.ant) && x.ant) { var d = (x.p - x.ant) / x.ant * 100, bom = x.menor ? d < 0 : d > 0; if (Math.abs(d) >= .05) v = ' <i' + (bom ? ' style="color:var(--up,#157a4a)"' : '') + '>' + (d > 0 ? '+' : '−') + f(Math.abs(d)) + '%</i>'; }
        return '<tr><td>' + E(x.n) + '<br><small>' + dia(x.d) + ' · ' + E(String(r[1]).split(' · ')[0]) + '</small></td><td><b>' + E(r[0]) + '</b>' + v + '</td></tr>'; }).join('') + '</table>'; });
    return '<div class="ev-b"><h3>Testes de desempenho</h3><p class="av-n">O último resultado de cada teste e a variação desde o anterior.</p>' + h + '</div>';
  }
  var m0 = montarEvolucao;
  montarEvolucao = function (sec) { var r = m0.apply(this, arguments); try { var h = avalHTML() + testesHTML(); if (h && sec) { var old = sec.querySelector('#avAluno'); if (old) old.remove(); sec.insertAdjacentHTML('beforeend', '<div id="avAluno">' + h + '</div>'); } } catch (e) { console.warn('avaliacao', e); } return r; };
})();
