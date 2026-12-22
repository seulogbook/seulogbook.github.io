/* Seu Logbook · desafio do aluno: uma meta com prazo, só dele (não há ranking nem comparação com outros alunos)
   a.desafios = [{id, tipo, meta, ini, fim, premio}]; vale um por vez. O progresso sai dos registros.
   Vai na página do aluno (campo des, com os dias já cumpridos); o app soma o que está no aparelho. */
(function () {
  'use strict';
  if (typeof SECS === 'undefined' || typeof cur !== 'function') return;
  var $ = function (id) { return document.getElementById(id); };
  var TIPOS = { treinos: ['Treinos feitos', 'treino', 'treinos'], dieta: ['Dias com a dieta completa', 'dia de dieta completa', 'dias de dieta completa'], habitos: ['Dias com todos os hábitos', 'dia com todos os hábitos', 'dias com todos os hábitos'] };
  var okD = function (d) { return /^\d{4}-\d\d-\d\d$/.test(d); };
  var lista = function (a) { return (Array.isArray(a.desafios) ? a.desafios : []).filter(function (x) { return x && x.id && TIPOS[x.tipo] && okD(x.ini) && okD(x.fim); }); };
  var habs = function (a) { return (a.dieta && Array.isArray(a.dieta.hab) ? a.dieta.hab : []).filter(function (x) { return x && x.id; }); };
  function dias(a, x) {
    var R = a.registros || {}, S = {}, dentro = function (d) { return d >= x.ini && d <= x.fim; };
    if (x.tipo === 'treinos') (R.treinos || []).forEach(function (t) { var d = String(t.data || '').slice(0, 10); if (dentro(d) && ((t.exs || []).length || (t.cardio || []).length)) S[d] = 1; });
    else { var H = habs(a).map(function (h) { return h.id; }); Object.keys(R.dieta || {}).forEach(function (d) { var r = R.dieta[d]; if (!r || !dentro(d)) return;
      if (x.tipo === 'dieta' ? r.total > 0 && (r.feitas || []).length >= r.total : r.habOn && H.length && H.every(function (i) { return (r.hab || []).indexOf(i) >= 0; })) S[d] = 1; }); }
    return Object.keys(S).sort();
  }
  var texto = function (x, n) { return n + ' de ' + x.meta + ' ' + TIPOS[x.tipo][x.meta === 1 ? 1 : 2]; };
  var prazo = function (x) { var h = todayISO(), n = difDias(h, x.fim); return x.fim < h ? 'Terminou em ' + dataCheia(x.fim) : n === 0 ? 'Termina hoje' : 'Faltam ' + plur(n, 'dia') + ' (até ' + dataCheia(x.fim) + ')'; };
  var barra = function (n, m) { return '<div class="ds-b" role="img" aria-label="' + Math.min(100, Math.round(n / m * 100)) + '% da meta"><i style="width:' + Math.min(100, Math.round(n / m * 100)) + '%"></i></div>'; };
  function pane(p, a) {
    var h = todayISO(), L = lista(a), at = L.find(function (x) { return x.fim >= h; }), P = L.filter(function (x) { return x.fim < h; }).sort(function (x, y) { return x.fim < y.fim ? 1 : -1; }).slice(0, 8), nome = esc(primeiroNome(a.dados.nome) || 'O aluno');
    if (at) { var n = dias(a, at).length; if (n >= at.meta && !at.visto) { at.visto = 1; touch(a); } }
    p.innerHTML = '<div class="block"><h3 style="margin:0 0 4px">Desafio</h3><p class="note" style="margin:0 0 12px">Uma meta com prazo, só de ' + nome + '. Aparece no app com o progresso; ninguém mais vê e não há comparação com outros alunos.</p>' +
      (at ? '<div class="ds-c"><b>' + esc(TIPOS[at.tipo][0]) + '</b><span>' + esc(texto(at, n)) + (n >= at.meta ? ' · meta cumprida' : '') + '</span>' + barra(n, at.meta) + '<span>' + esc(prazo(at)) + ' · começou em ' + esc(dataCheia(at.ini)) + '</span>' + (at.premio ? '<span>Combinado: ' + esc(at.premio) + '</span>' : '') + '</div><div class="btns" style="margin-top:12px"><button class="btn btn-line" type="button" data-act="dsEditar">Editar</button><button class="btn btn-line" type="button" data-act="dsFim">Encerrar</button></div>' :
        '<div class="btns"><button class="btn btn-ink" type="button" data-act="dsNovo">Criar desafio</button></div>') + '</div>' +
      (P.length ? '<p class="note" style="margin:14px 2px 6px">Anteriores</p><div class="block">' + P.map(function (x) { var k = dias(a, x).length; return '<div class="ds-h"><b>' + esc(TIPOS[x.tipo][0]) + '</b><span>' + esc(texto(x, k)) + ' · ' + (k >= x.meta ? 'cumprido' : 'não cumprido') + ' · ' + esc(dataCheia(x.ini)) + ' a ' + esc(dataCheia(x.fim)) + '</span></div>'; }).join('') + '</div>' : '');
  }
  function abrir(x0) {
    var a = cur(), ed = !!x0, h = todayISO(), x = ed ? Object.assign({}, x0) : { id: uid(), tipo: 'treinos', meta: 12, ini: h, fim: maisDias(h, 29), premio: '' };
    var pode = Object.keys(TIPOS).filter(function (t) { return t === 'treinos' || (t === 'dieta' ? a.dieta && !a.dieta.off : habs(a).length > 0); });
    openSheet({ title: ed ? 'Editar desafio' : 'Criar desafio', tall: true,
      body: '<div class="form"><label class="campo full">O que contar<select id="dsT">' + pode.map(function (t) { return '<option value="' + t + '"' + (t === x.tipo ? ' selected' : '') + '>' + TIPOS[t][0] + '</option>'; }).join('') + '</select></label>' +
        '<label class="campo full">Meta (quantos)<input type="number" id="dsM" inputmode="numeric" min="1" max="366" value="' + esc(x.meta) + '"></label>' +
        '<label class="campo">Começa<input type="date" id="dsI" value="' + esc(x.ini) + '"></label><label class="campo">Termina<input type="date" id="dsF" value="' + esc(x.fim) + '"></label>' +
        '<label class="campo full">Combinado ao cumprir (opcional)<input id="dsP" value="' + esc(x.premio || '') + '" maxlength="100" placeholder="ex.: uma refeição livre a mais"></label></div>' +
        '<p class="note">Conta pelos registros do app: treino salvo, todas as refeições do dia marcadas ou todos os hábitos do dia marcados.' + (pode.length < 3 ? ' Dieta e hábitos aparecem aqui quando o aluno tem dieta e hábitos definidos.' : '') + '</p>',
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="dsOk">Salvar</button>',
      onMount: function () { $('dsOk').onclick = function () {
        var m = Math.round(num($('dsM').value)), i = $('dsI').value, f = $('dsF').value; if (!(m >= 1 && m <= 366)) return toast('Escreva a meta'); if (!okD(i) || !okD(f) || f < i) return toast('Confira as datas'); if (f < h) return toast('O fim precisa ser hoje ou depois');
        var t = TIPOS[$('dsT').value] ? $('dsT').value : 'treinos', n = difDias(i, f) + 1; if (m > n) return toast('A meta não cabe no prazo: são ' + plur(n, 'dia'));
        x.tipo = t; x.meta = m; x.ini = i; x.fim = f; x.premio = $('dsP').value.trim().slice(0, 100); delete x.visto;
        a.desafios = lista(a).filter(function (y) { return y.id !== x.id; }).concat([x]).slice(-20); touch(a); closeSheet(); renderPane(); try { dopPublicar(a); } catch (e) {} toast(ed ? 'Desafio atualizado' : 'Desafio criado. Já aparece no app do aluno.'); }; } });
  }
  var ativo = function (a) { var h = todayISO(); return lista(a).find(function (x) { return x.fim >= h; }); };
  ACT.dsNovo = function () { abrir(null); };
  ACT.dsEditar = function () { var x = ativo(cur()); if (x) abrir(x); };
  ACT.dsFim = function () { var a = cur(), x = ativo(a); if (!x) return; var o = maisDias(todayISO(), -1); if (x.ini > o) a.desafios = lista(a).filter(function (y) { return y.id !== x.id; }); else x.fim = o; touch(a); renderPane(); try { dopPublicar(a); } catch (e) {} toast('Desafio encerrado'); };
  SECS.splice(SECS.findIndex(function (x) { return x[0] === 'agenda'; }) + 1, 0, ['desafio', 'Desafio']);
  var rp0 = window.renderPane;
  window.renderPane = function () { var a = cur(), p = $('pane'); if (UI.sec === 'desafio' && p && a && !a._modelo) return pane(p, a); return rp0.apply(this, arguments); };
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) { var S = mp0.apply(this, arguments); try { var x = ativo(a); if (S && S.ativo !== false && x) S.des = { id: x.id, tipo: x.tipo, meta: x.meta, ini: x.ini, fim: x.fim, premio: x.premio || '', dias: dias(a, x).slice(-366) }; } catch (e) {} return S; };
  var pd0 = window.pendencias;
  if (typeof pd0 === 'function') window.pendencias = function () { var L = pd0.apply(this, arguments); try { ALUNOS.forEach(function (a) { if (a.exemplo || a.proprio) return; var x = ativo(a); if (!x || x.visto || dias(a, x).length < x.meta) return; L.push({ k: 'ds:' + a.id + ':' + x.id, tipo: 'reg', ord: 2, t: pnA(a) + ' cumpriu o desafio', s: texto(x, x.meta) + '. Vale um parabéns.', ir: function () { irAluno(a, 'desafio'); } }); }); } catch (e) {} return L; };
  var css = document.createElement('style');
  css.textContent = '.ds-c,.ds-h{display:grid;gap:5px;font-size:14px}.ds-c span,.ds-h span{color:var(--ink-2);font-size:13.5px}.ds-h{padding:10px 0;border-top:1px solid var(--rule)}.ds-h:first-child{border-top:0;padding-top:0}.ds-b{height:8px;border-radius:4px;background:var(--rule);overflow:hidden;margin:4px 0}.ds-b i{display:block;height:100%;background:var(--accent)}';
  document.head.appendChild(css);
  window.SL_DESAFIO = { dias: dias, ativo: ativo };
})();
