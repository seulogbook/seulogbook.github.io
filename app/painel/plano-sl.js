/* Seu Logbook · o painel mostra só o que o plano do profissional cobre.
   Consultoria completa: tudo. Só treino: some a Dieta do aluno e a aba Alimentos.
   Só nutrição: somem Treino e Periodização do aluno e a aba Exercícios.
   No teste grátis: se escolheu um plano no cadastro, o painel já mostra esse formato, sem limite de alunos;
   se ainda não escolheu, mostra tudo. Depois do teste, vale o limite de alunos do plano. */
(function () {
  'use strict';
  if (!window.SL || typeof SECS === 'undefined') return;
  var NOMES = { completa: 'Consultoria completa', treino: 'Só treino', nutricao: 'Só nutrição' };
  var ESCONDE = {
    treino: { secs: ['dieta'], abas: ['alimentos'] },
    nutricao: { secs: ['treino', 'period'], abas: ['exercicios'] },
    completa: { secs: [], abas: [] }
  };
  var SECS0 = SECS.slice();

  function lerPlano() {
    var p = SL.plano;
    if (!p) { try { p = JSON.parse(localStorage.getItem('sl.plano') || 'null'); } catch (e) { p = null; } }
    return p;
  }
  function efetivo() {
    var p = lerPlano();
    if (!p) return { tipo: 'completa', limite: null, teste: false, p: null };
    var escolhido = p.plano_id ? String(p.plano_id).split('-')[0] : '';
    var tipo = p.tudo_liberado ? (NOMES[escolhido] ? escolhido : 'completa') : (NOMES[p.tipo] ? p.tipo : 'completa');
    return { tipo: tipo, limite: p.tudo_liberado ? null : (p.limite_alunos || null), teste: p.status === 'teste', p: p };
  }
  window.SL_planoEfetivo = efetivo;

  function emUso() {
    try {
      var L = ALUNOS.filter(function (a) { return !a.exemplo; });
      return L.filter(function (a) { try { return finStatus(a) !== 'inativo'; } catch (e) { return true; } }).length;
    } catch (e) { return 0; }
  }

  function aplicar() {
    var E = efetivo(), H = ESCONDE[E.tipo] || ESCONDE.completa;
    /* partes do aluno */
    SECS.length = 0;
    SECS0.forEach(function (s) { if (H.secs.indexOf(s[0]) < 0) SECS.push(s); });
    if (typeof UI !== 'undefined' && H.secs.indexOf(UI.sec) >= 0) UI.sec = SECS[0] ? SECS[0][0] : 'ficha';
    /* abas */
    document.querySelectorAll('#tabbar .tab').forEach(function (b) { b.hidden = H.abas.indexOf(b.dataset.v) >= 0; });
    if (typeof UI !== 'undefined' && H.abas.indexOf(UI.tab) >= 0) UI.tab = 'hoje';
    document.documentElement.dataset.plano = E.tipo;
  }

  /* toda vez que a tela é desenhada, confere a parte e a aba abertas */
  var render0 = window.render;
  if (typeof render0 === 'function') {
    window.render = function () { aplicar(); return render0.apply(this, arguments); };
  }

  /* limite de alunos */
  var novo0 = ACT.novoAluno;
  ACT.novoAluno = function () {
    var E = efetivo();
    if (E.limite && emUso() >= E.limite) {
      openSheet({
        title: 'Limite do plano',
        body: '<p>Seu plano <b>' + NOMES[E.tipo] + '</b> cobre até <b>' + E.limite + ' alunos ativos</b>, e você já tem ' + emUso() + '.</p>' +
          '<p class="note" style="margin-top:8px">Para cadastrar mais, passe para a faixa seguinte do plano, ou marque como inativo um aluno que encerrou o acompanhamento (no Plano do aluno).</p>',
        foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Agora não</button><a class="btn btn-ink" href="../?conta=plano">Ver planos</a>'
      });
      return;
    }
    return novo0.apply(this, arguments);
  };

  /* plano no bloco "Sua conta" */
  var bloco0 = window.blocoSync;
  if (typeof bloco0 === 'function') {
    window.blocoSync = function () {
      var E = efetivo(), html = bloco0.apply(this, arguments), p = E.p, linha;
      if (!p) return html;
      var venc = p.vence_em ? new Date(p.vence_em + 'T12:00:00').toLocaleDateString('pt-BR') : '';
      if (E.teste) linha = 'Teste grátis' + (venc ? ' até ' + venc : '') + (p.plano_id ? ' · depois: ' + NOMES[E.tipo] : ' · tudo liberado');
      else linha = NOMES[E.tipo] + (E.limite ? ' · ' + emUso() + ' de ' + E.limite + ' alunos' : ' · alunos ilimitados');
      return html.replace('<div class="r"><span>E-mail</span>', '<div class="r"><span>Plano</span><b>' + esc(linha) + '</b></div><div class="r"><span>E-mail</span>');
    };
  }

  /* a página do aluno leva o formato do plano: o app do aluno mostra só o que o plano cobre */
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') {
    window.montarPortal = function () {
      var r = mp0.apply(this, arguments), por = function (o) { if (o && o.ativo) o.tipoPlano = efetivo().tipo; return o; };
      return r && typeof r.then === 'function' ? r.then(por) : por(r);
    };
  }

  aplicar();
  window.addEventListener('sl-plano', function () { aplicar(); try { render(); } catch (e) {} });
})();
