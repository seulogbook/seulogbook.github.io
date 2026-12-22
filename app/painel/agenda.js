/* Seu Logbook · agenda: consultas, reavaliações e encontros marcados com o aluno
   O profissional marca (a.agenda = [{id, d, h, tipo, local, obs}]). Vai na página do aluno (campo ag) e aparece no app dele
   com botão para pôr no calendário do celular. No dia, vira item do "Hoje" do profissional. */
(function () {
  'use strict';
  if (typeof SECS === 'undefined' || typeof cur !== 'function') return;
  var $ = function (id) { return document.getElementById(id); };
  var TIPOS = ['Consulta', 'Reavaliação', 'Chamada de vídeo', 'Treino presencial', 'Outro'];
  var lista = function (a) { return (Array.isArray(a.agenda) ? a.agenda : []).filter(function (x) { return x && x.id && /^\d{4}-\d\d-\d\d$/.test(x.d); }).sort(function (x, y) { return (x.d + (x.h || '')) < (y.d + (y.h || '')) ? -1 : 1; }); };
  var dia = function (d) { var t = new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  var linha = function (x) { return '<button class="mi-a" type="button" data-act="agAbrir" data-id="' + esc(x.id) + '"><span><b>' + esc(x.tipo) + '</b><span class="note" style="display:block">' + esc(dia(x.d) + (x.h ? ', às ' + x.h : '')) + (x.local ? ' · ' + esc(x.local) : '') + '</span></span><span aria-hidden="true">›</span></button>'; };
  function pane(p, a) {
    var h = todayISO(), L = lista(a), F = L.filter(function (x) { return x.d >= h; }), P = L.filter(function (x) { return x.d < h; }).reverse().slice(0, 10), nome = esc(primeiroNome(a.dados.nome) || 'o aluno');
    p.innerHTML = '<div class="block"><h3 style="margin:0 0 4px">Agenda</h3><p class="note" style="margin:0 0 12px">Marque consultas, reavaliações e encontros. ' + nome + ' vê no app e pode pôr no calendário do celular. No dia, aparece no seu Hoje.</p><div class="btns"><button class="btn btn-ink" type="button" data-act="agNovo">Marcar</button></div></div>' +
      (F.length ? '<p class="note" style="margin:14px 2px 6px">Próximos</p><div class="block sn-lst">' + F.map(linha).join('') + '</div>' : '<div class="block"><p class="note" style="margin:0">Nada marcado.</p></div>') +
      (P.length ? '<p class="note" style="margin:14px 2px 6px">Anteriores</p><div class="block sn-lst">' + P.map(linha).join('') + '</div>' : '');
  }
  function abrir(x0) {
    var a = cur(), ed = !!x0, x = ed ? Object.assign({}, x0) : { id: uid(), d: maisDias(todayISO(), 7), h: '', tipo: TIPOS[0], local: '', obs: '' };
    openSheet({ title: ed ? 'Editar' : 'Marcar na agenda', tall: true,
      body: '<div class="form"><label class="campo full">O quê<select id="agT">' + TIPOS.map(function (t) { return '<option' + (t === x.tipo ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label>' +
        '<label class="campo">Dia<input type="date" id="agD" value="' + esc(x.d) + '"></label><label class="campo">Hora (opcional)<input type="time" id="agH" value="' + esc(x.h || '') + '"></label>' +
        '<label class="campo full">Onde ou link (opcional)<input id="agL" value="' + esc(x.local || '') + '" maxlength="120" placeholder="ex.: consultório, sala 3, ou o link da chamada"></label>' +
        '<label class="campo full">Recado para o aluno (opcional)<input id="agO" value="' + esc(x.obs || '') + '" maxlength="140" placeholder="ex.: venha em jejum de 3 horas"></label></div>',
      foot: (ed ? '<button class="btn btn-danger" type="button" id="agX">Excluir</button>' : '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button>') + '<button class="btn btn-ink" type="button" id="agOk">Salvar</button>',
      onMount: function () {
        var fim = function (L, msg) { a.agenda = L.slice(-40); touch(a); closeSheet(); renderPane(); try { dopPublicar(a); } catch (e) {} toast(msg); };
        $('agOk').onclick = function () { var d = $('agD').value; if (!/^\d{4}-\d\d-\d\d$/.test(d)) return toast('Escolha o dia');
          x.d = d; x.h = /^\d\d:\d\d$/.test($('agH').value) ? $('agH').value : ''; x.tipo = TIPOS.indexOf($('agT').value) >= 0 ? $('agT').value : TIPOS[0]; x.local = $('agL').value.trim().slice(0, 120); x.obs = $('agO').value.trim().slice(0, 140);
          var L = lista(a).filter(function (y) { return y.id !== x.id; }); L.push(x); fim(lista({ agenda: L }), ed ? 'Atualizado' : 'Marcado. Já aparece no app do aluno.'); };
        if ($('agX')) $('agX').onclick = function () { fim(lista(a).filter(function (y) { return y.id !== x.id; }), 'Excluído'); };
      } });
  }
  ACT.agNovo = function () { abrir(null); };
  ACT.agAbrir = function (b) { var x = lista(cur()).find(function (y) { return y.id === b.dataset.id; }); if (x) abrir(x); };
  SECS.splice(SECS.findIndex(function (x) { return x[0] === 'habitos'; }) + 1, 0, ['agenda', 'Agenda']);
  var rp0 = window.renderPane;
  window.renderPane = function () { var a = cur(), p = $('pane'); if (UI.sec === 'agenda' && p && a && !a._modelo) return pane(p, a); return rp0.apply(this, arguments); };
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) { var S = mp0.apply(this, arguments); try { var h = todayISO(), L = lista(a).filter(function (x) { return x.d >= h; }).slice(0, 6); if (S && S.ativo !== false && L.length) S.ag = L.map(function (x) { return { id: x.id, d: x.d, h: x.h || '', tipo: x.tipo, local: x.local || '', obs: x.obs || '' }; }); } catch (e) {} return S; };
  var pd0 = window.pendencias;
  if (typeof pd0 === 'function') window.pendencias = function () { var L = pd0.apply(this, arguments); try { var h = todayISO(); ALUNOS.forEach(function (a) { if (a.exemplo) return; lista(a).forEach(function (x) { if (x.d === h) L.push({ k: 'ag:' + a.id + ':' + x.id + ':' + x.d, dia: true, tipo: 'reg', ord: 0, t: x.tipo + ' com ' + pnA(a) + (x.h ? ' às ' + x.h : ' hoje'), s: x.local || 'Marcado na agenda.', ir: function () { irAluno(a, 'agenda'); } }); }); }); } catch (e) {} return L; };
  window.SL_AGENDA = { lista: lista };
})();
