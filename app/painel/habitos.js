/* Seu Logbook · hábitos do dia (painel)
   O profissional define até 8 hábitos para o aluno (sono, água, passos, o que fizer sentido).
   Vão para o app do aluno no campo hab da página dele (montarPortal) e aparecem nas abas Treino e Dieta (habitos-aluno.js).
   A marcação volta no registro do dia (campos hab e habOn). É uma parte do aluno (SECS), para valer também no plano só treino.
   Aqui aparecem a adesão de 7 e 28 dias e a sequência atual. Guardado em aluno.dieta.hab = [{ id, n, obs }]. */
(function () {
  'use strict';
  if (!window.SL_NUTRI || !window.SL_ABAS_DIETA) return;
  var $ = function (id) { return document.getElementById(id); };
  var MAX = 8, normal = function (t) { return norm(t).replace(/[^a-z0-9]+/g, ' ').trim(); };
  var PRE = [['Dormir 7 horas ou mais', ''], ['Bater a meta de água', ''], ['Dar 8 mil passos', ''], ['Fruta ou verdura em 3 refeições', ''], ['Comer sem celular nem TV', 'Pelo menos em uma refeição do dia'], ['Tomar sol por 15 minutos', ''], ['Deitar no mesmo horário', ''], ['Separar as marmitas do dia seguinte', '']];
  var lista = function (a) { return (a.dieta && Array.isArray(a.dieta.hab) ? a.dieta.hab : []).filter(function (x) { return x && x.id && x.n; }); };
  var regs = function (a) { return ((a.registros || {}).dieta) || {}; };
  /* adesão: só contam os dias em que o app do aluno já mostrava os hábitos (habOn) */
  function adesao(a, x, n) { var D = regs(a), h = todayISO(), ok = 0, t = 0; for (var i = 0; i < n; i++) { var y = D[maisDias(h, -i)]; if (y && y.habOn) { t++; if ((y.hab || []).indexOf(x.id) >= 0) ok++; } } return { ok: ok, t: t }; }
  /* sequência: dias seguidos marcando, até hoje; hoje ainda sem marcar não quebra */
  function sequencia(a, x) { var D = regs(a), h = todayISO(), s = 0; for (var i = 0; i < 400; i++) { var y = D[maisDias(h, -i)], fez = y && (y.hab || []).indexOf(x.id) >= 0; if (fez) s++; else if (i > 0) break; } return s; }
  function pane(p, a) {
    var L = lista(a), tem = L.some(function (x) { return adesao(a, x, 28).t; });
    p.innerHTML = '<div class="block mi-quem"><div class="mi-qh"><div><h3>Hábitos do dia</h3><span class="note">' + (L.length ? plur(L.length, 'hábito', 'hábitos') + '. O aluno marca no app, no treino ou na dieta, e vê a sequência de dias.' : 'Sono, água, passos: o que você quer que o aluno faça todo dia. Ele marca no app e vê a sequência de dias.') + '</span></div>' + (L.length < MAX ? '<button class="btn btn-ink btn-sm" type="button" data-act="hbNovo">Adicionar</button>' : '') + '</div></div>' +
      (L.length ? '<div class="block sn-lst">' + L.map(function (x) { var s7 = adesao(a, x, 7), s28 = adesao(a, x, 28), sq = sequencia(a, x);
        return '<button class="mi-a" type="button" data-act="hbEd" data-id="' + esc(x.id) + '"><span>' + esc(x.n) + (x.obs ? '<em>' + esc(x.obs) + '</em>' : '') + '<em>' + (s28.t ? 'Fez em ' + s7.ok + ' de ' + plur(s7.t, 'dia') + ' na semana · ' + s28.ok + ' de ' + s28.t + ' em 28 dias' + (sq > 1 ? ' · ' + sq + ' dias seguidos' : '') : 'Ainda sem marcação do aluno') + '</em></span><b aria-hidden="true">›</b></button>'; }).join('') + '</div>' : '') +
      '<p class="note mi-rod">' + (L.length && !tem ? 'Os hábitos chegam ao app do aluno quando você enviar o protocolo. ' : '') + 'Poucos hábitos funcionam melhor: comece com dois ou três e troque quando virarem rotina. Conta só o dia em que o aluno abriu o app com os hábitos na tela.</p>';
  }
  function folha(x0) {
    var a = cur(), ed = !!x0, x = ed ? { id: x0.id, n: x0.n, obs: x0.obs || '' } : { id: uid(), n: '', obs: '' }, usados = lista(a).map(function (y) { return normal(y.n); });
    var livres = PRE.filter(function (z) { return usados.indexOf(normal(z[0])) < 0; });
    openSheet({ title: ed ? 'Editar hábito' : 'Adicionar hábito', tall: true,
      body: (ed || !livres.length ? '' : '<p class="note" style="margin:0 0 8px">Sugestões</p><div class="opts" id="hbP">' + livres.map(function (z, i) { return '<button class="opt" type="button" data-i="' + i + '">' + esc(z[0]) + '</button>'; }).join('') + '</div>') +
        '<div class="form" style="margin-top:12px"><label class="campo full">Hábito<input id="hbN" value="' + esc(x.n) + '" maxlength="60" placeholder="ex.: Dormir 7 horas ou mais"></label><label class="campo full">Detalhe (opcional)<input id="hbO" value="' + esc(x.obs) + '" maxlength="100" placeholder="ex.: deitar até 23h"></label></div>' +
        '<p class="note">Escreva como uma ação clara, que dá para responder “fiz” ou “não fiz” no fim do dia.</p>',
      foot: (ed ? '<button class="btn btn-danger" type="button" id="hbX">Excluir</button>' : '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button>') + '<button class="btn btn-ink" type="button" id="hbOk">Salvar</button>',
      onMount: function () {
        if ($('hbP')) $('hbP').onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var z = livres[+b.dataset.i]; $('hbN').value = z[0]; $('hbO').value = z[1]; $('hbP').querySelectorAll('.opt').forEach(function (o) { o.classList.toggle('on', o === b); }); };
        $('hbOk').onclick = function () { var n = $('hbN').value.trim().slice(0, 60); if (!n) return toast('Escreva o hábito'); x.n = n; x.obs = $('hbO').value.trim().slice(0, 100);
          var L = lista(a), i = L.findIndex(function (y) { return y.id === x.id; }); if (i >= 0) L[i] = x; else { if (L.length >= MAX) return toast('O limite é de ' + MAX + ' hábitos'); L.push(x); }
          a.dieta.hab = L; touch(a); closeSheet(); renderPane(); try { dopPublicar(a); } catch (e) {} toast(ed ? 'Hábito atualizado' : 'Hábito adicionado'); };
        if ($('hbX')) $('hbX').onclick = function () { a.dieta.hab = lista(a).filter(function (y) { return y.id !== x.id; }); touch(a); closeSheet(); renderPane(); try { dopPublicar(a); } catch (e) {} toast('Hábito excluído'); };
      } });
  }
  ACT.hbNovo = function () { folha(null); };
  ACT.hbEd = function (el) { var x = lista(cur()).find(function (y) { return y.id === el.dataset.id; }); if (x) folha(x); };
  /* parte do aluno */
  SECS.splice(SECS.findIndex(function (x) { return x[0] === 'protocolo'; }) + 1, 0, ['habitos', 'Hábitos']);
  var rp0 = window.renderPane;
  window.renderPane = function () { var a = cur(), p = $('pane'); if (UI.sec === 'habitos' && p && a && !a._modelo) return pane(p, a); return rp0.apply(this, arguments); };
  /* página do aluno */
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) { var S = mp0.apply(this, arguments); try { var L = lista(a); if (S && L.length) S.hab = L.map(function (x) { return { id: String(x.id).slice(0, 40), n: String(x.n).slice(0, 60), obs: String(x.obs || '').slice(0, 100) }; }); } catch (e) {} return S; };
  /* relatório: adesão no período, com uma linha em "Foi bem" ou "Faltou" e uma seção própria */
  function noPeriodo(a, dias) { var D = regs(a); return lista(a).map(function (x) { var ok = 0, t = 0; dias.forEach(function (d) { var y = D[d]; if (y && y.habOn) { t++; if ((y.hab || []).indexOf(x.id) >= 0) ok++; } }); return { n: x.n, ok: ok, t: t }; }).filter(function (x) { return x.t; }); }
  var rd0 = window.relDados, rl0 = window.relLeitura, rh0 = window.relHTML;
  if (typeof rd0 === 'function') window.relDados = function (a) { var X = rd0.apply(this, arguments); try { X.hab = noPeriodo(a, X.J.dias); } catch (e) { X.hab = []; } return X; };
  if (typeof rl0 === 'function') window.relLeitura = function (X) { var L = rl0.apply(this, arguments); try { var H = (X.hab || []).filter(function (h) { return h.t >= 3; }), bom = H.filter(function (h) { return h.ok / h.t >= .8; }), atn = H.filter(function (h) { return h.ok / h.t < .5; }), tx = function (Q) { return Q.slice(0, 3).map(function (h) { return h.n.toLowerCase() + ' (' + h.ok + ' de ' + h.t + ' dias)'; }).join(', '); };
      if (bom.length) L.bom.push('Hábitos em dia: ' + tx(bom) + '.'); if (atn.length) L.atn.push('Hábitos que ficaram para trás: ' + tx(atn) + '.'); } catch (e) {} return L; };
  if (typeof rh0 === 'function') window.relHTML = function (a) { var R = rh0.apply(this, arguments); try { var H = (R.X && R.X.hab) || []; if (!H.length) return R; var i = R.html.indexOf('<section class="rl-s">'); if (i < 0) return R;
      var h = '<section class="rl-s"><h2>Hábitos do dia</h2><div class="rl-kg sm">' + H.map(function (x) { var v = x.ok / x.t; return '<div class="rl-k ' + (v >= .8 ? 'ok' : v >= .5 ? 'md' : 'bx') + '"><span>' + esc(x.n) + '</span><b>' + x.ok + '<i> de ' + x.t + '</i></b><small>' + (x.t === 1 ? 'dia registrado' : 'dias registrados') + '</small></div>'; }).join('') + '</div><p class="rl-n">Conta só os dias em que o aluno abriu o app. Marcação feita por ele.</p></section>';
      R.html = R.html.slice(0, i) + h + R.html.slice(i); } catch (e) { console.warn('relatório: hábitos', e); } return R; };
  SL_NUTRI.habitos = { lista: lista, adesao: adesao, sequencia: sequencia, noPeriodo: noPeriodo };
})();
