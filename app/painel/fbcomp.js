/* Seu Logbook · comparar feedbacks lado a lado: os últimos feedbacks do aluno em colunas, com a mudança em relação ao anterior */
(function () {
  'use strict';
  if (typeof cur !== 'function' || typeof openSheet !== 'function') return;
  var $ = function (id) { return document.getElementById(id); };
  var CAMPOS = [['peso', 'Peso (kg)', 1], ['sono', 'Sono', 1], ['energia', 'Energia', 1], ['fome', 'Fome', 1], ['dieta', 'Dieta', 1], ['treinos', 'Treinos', 1]];
  var lista = function (a) { return (((a || {}).registros || {}).feedbacks || []).filter(function (f) { return f && f.data; }).slice().sort(function (x, y) { return x.data < y.data ? -1 : 1; }); };
  var n = function (v) { var s = String(v == null ? '' : v).replace(',', '.').trim(); return s !== '' && isFinite(+s) ? +s : null; };
  var fmt = function (v) { return (Math.round(v * 10) / 10).toLocaleString('pt-BR'); };
  function cel(v, ant, num) {
    var t = String(v == null ? '' : v).trim(); if (!t) return '<td class="fc-v">–</td>';
    var a = n(v), b = n(ant), d = num && a != null && b != null ? a - b : null;
    return '<td>' + esc(a != null && num ? fmt(a) : t) + (d ? '<small>' + (d > 0 ? '↑ subiu ' : '↓ caiu ') + fmt(Math.abs(d)) + '</small>' : d === 0 ? '<small>igual</small>' : '') + '</td>';
  }
  function abrir() {
    var a = cur(), T = lista(a), q = Math.min(UI.fcN || 4, T.length), F = T.slice(-q), ps = [];
    F.forEach(function (f) { (f.extra || []).forEach(function (x) { if (x && x.p && ps.indexOf(x.p) < 0) ps.push(x.p); }); });
    var ex = function (f, p) { var x = (f.extra || []).find(function (y) { return y.p === p; }); return x ? x.r : ''; };
    var linha = function (rot, pega, num) { if (!F.some(function (f) { return String(pega(f) == null ? '' : pega(f)).trim(); })) return ''; return '<tr><th scope="row">' + esc(rot) + '</th>' + F.map(function (f, i) { return cel(pega(f), i ? pega(F[i - 1]) : null, num); }).join('') + '</tr>'; };
    openSheet({ title: 'Comparar feedbacks', tall: true,
      body: '<div class="opts" id="fcN" style="margin-bottom:10px">' + [2, 4, 6].filter(function (k) { return k === 2 || T.length >= k - 1; }).map(function (k) { return '<button class="opt' + (Math.min(k, T.length) === q ? ' on' : '') + '" type="button" data-n="' + k + '">Últimos ' + k + '</button>'; }).join('') + '</div>' +
        '<div class="fc-w" tabindex="0" role="region" aria-label="Feedbacks lado a lado"><table class="fc-t"><caption class="note">Do mais antigo para o mais novo. A seta compara com o feedback anterior.</caption><thead><tr><td></td>' + F.map(function (f) { return '<th scope="col">' + esc(dataCheia(f.data)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        CAMPOS.map(function (c) { return linha(c[1], function (f) { return f[c[0]]; }, c[2]); }).join('') + ps.map(function (p) { return linha(p.replace(/[:?]\s*$/, ''), function (f) { return ex(f, p); }, 0); }).join('') +
        linha('Dores', function (f) { return f.dores; }, 0) + linha('Comentário', function (f) { return f.comentario; }, 0) + '</tbody></table></div>',
      foot: '<button class="btn btn-ink" type="button" data-act="closeSheet">Fechar</button>',
      onMount: function () { $('fcN').onclick = function (e) { var b = e.target.closest('[data-n]'); if (!b) return; UI.fcN = +b.dataset.n; closeSheet(); setTimeout(abrir, 60); }; } });
  }
  ACT.fbComparar = abrir;
  var rp0 = window.renderPane;
  window.renderPane = function () { var r = rp0.apply(this, arguments); try { var a = cur(), p = $('pane'); if (UI.sec === 'registros' && p && a && !a._modelo && lista(a).length >= 2 && !p.querySelector('.fc-cta')) { var d = document.createElement('div'); d.className = 'block cobreg fc-cta'; d.innerHTML = '<div><b>Comparar feedbacks</b><span class="note">Os últimos feedbacks lado a lado: peso, sono, energia, respostas e o que mudou de um para o outro.</span></div><div class="opts"><button class="btn btn-line btn-sm" type="button" data-act="fbComparar">Comparar</button></div>'; var ref = p.querySelector('.rl-cta'); if (ref) ref.after(d); else p.insertBefore(d, p.firstChild); } } catch (e) {} return r; };
  var css = document.createElement('style');
  css.textContent = '.fc-w{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--rule);border-radius:12px}.fc-t{border-collapse:collapse;width:100%;font-size:13.5px}.fc-t caption{caption-side:bottom;text-align:left;padding:8px 10px}.fc-t th,.fc-t td{padding:9px 10px;text-align:left;vertical-align:top;border-bottom:1px solid var(--rule);min-width:112px;max-width:220px;overflow-wrap:anywhere}.fc-t thead th{font-weight:600;white-space:nowrap}.fc-t tbody th{font-weight:600;min-width:96px;position:sticky;left:0;background:var(--paper,#fff)}.fc-t thead td{position:sticky;left:0;background:var(--paper,#fff);min-width:96px}.fc-t small{display:block;color:var(--ink-2);font-size:12px;margin-top:2px}.fc-t tr:last-child th,.fc-t tr:last-child td{border-bottom:0}';
  document.head.appendChild(css);
})();
