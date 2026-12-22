/* Seu Logbook · hábitos do dia (painel)
   O profissional define até 8 hábitos para o aluno (sono, água, passos, o que fizer sentido).
   O aluno marca cada um na aba Dieta (habitos-aluno.js); a marcação vai no registro do dia (campos hab e habOn).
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
    p.innerHTML = '<div class="block mi-quem"><div class="mi-qh"><div><h3>Hábitos do dia</h3><span class="note">' + (L.length ? plur(L.length, 'hábito', 'hábitos') + '. O aluno marca na aba Dieta do app e vê a sequência de dias.' : 'Sono, água, passos: o que você quer que o aluno faça todo dia. Ele marca no app e vê a sequência de dias.') + '</span></div>' + (L.length < MAX ? '<button class="btn btn-ink btn-sm" type="button" data-act="hbNovo">Adicionar</button>' : '') + '</div></div>' +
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
          a.dieta.hab = L; touch(a); closeSheet(); renderPane(); toast(ed ? 'Hábito atualizado' : 'Hábito adicionado'); };
        if ($('hbX')) $('hbX').onclick = function () { a.dieta.hab = lista(a).filter(function (y) { return y.id !== x.id; }); touch(a); closeSheet(); renderPane(); toast('Hábito excluído'); };
      } });
  }
  ACT.hbNovo = function () { folha(null); };
  ACT.hbEd = function (el) { var x = lista(cur()).find(function (y) { return y.id === el.dataset.id; }); if (x) folha(x); };
  SL_ABAS_DIETA.push(['hab', 'Hábitos', pane]);
  var pa0 = SL_NUTRI.paraAluno;
  SL_NUTRI.paraAluno = function (a) { var L = []; try { L = lista(a); } catch (e) {}
    return (L.length ? '<div class="sn-bl" data-sn="hab"><h2 class="sn-t">Hábitos do dia</h2>' + L.map(function (x) { return '<div class="sn-i" data-id="' + esc(x.id) + '"><div><b>' + esc(x.n) + '</b>' + (x.obs ? '<span>' + esc(x.obs) + '</span>' : '') + '</div></div>'; }).join('') + '</div>' : '') + pa0(a); };
  SL_NUTRI.habitos = { lista: lista, adesao: adesao, sequencia: sequencia };
})();
