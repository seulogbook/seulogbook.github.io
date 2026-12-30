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
    treino: { secs: ['dieta', 'exames'], abas: ['alimentos'] },
    nutricao: { secs: ['treino', 'period'], abas: ['exercicios'] },
    completa: { secs: [], abas: [] }
  };
  var SECS0 = SECS.slice();
  /* app instalado: com a compra da loja disponível (iPhone), os avisos levam aos planos; sem ela, ficam sem botão */
  var NAT = document.documentElement.classList.contains('nativo'), SEMLOJA = NAT && !window.SL_LOJA, CONTA = NAT ? '../index.html?conta=plano' : '../?conta=plano';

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
  function faixa() {
    var v = document.getElementById('view'); if (!v || typeof UI === 'undefined' || UI.tab !== 'hoje' || UI.alunoId) return;
    var SIT = situacao(), f = v.querySelector('.sl-sit');
    if (!SIT) { if (f) f.remove(); return; }
    if (f) return;
    f = document.createElement('div'); f.className = 'aviso sl-sit'; f.setAttribute('role', 'status');
    /* nos apps das lojas (iPhone e Android) não pode haver botão nem link de compra: fica só o aviso */
    f.innerHTML = '<b>' + esc(SIT.t) + '</b> ' + esc(SIT.s) + (SEMLOJA ? ' A assinatura não pode ser contratada nem alterada por este app.' : '<div class="btns"><a class="btn btn-ink btn-sm" href="' + CONTA + '">' + (SIT.pagar ? (NAT ? 'Ver assinatura' : 'Pagar agora') : NAT ? 'Ver planos' : 'Assinar') + '</a></div>');
    v.insertBefore(f, v.firstChild);
  }

  /* teste acabou, mensalidade em aberto ou assinatura encerrada: aviso no topo e sem novos alunos até regularizar.
     Mensalidade em aberto tem 5 dias de tolerância; depois param só o cadastro de alunos novos e a IA (o servidor usa o mesmo prazo) */
  var TOLERANCIA = 5;
  function situacao() {
    var p = lerPlano(); if (!p) return null;
    var hj = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), venceu = p.vence_em && p.vence_em < hj;
    if (p.status === 'atrasada') {
      var lim = p.vence_em ? new Date(Date.parse(p.vence_em + 'T12:00:00Z') + TOLERANCIA * 864e5).toISOString().slice(0, 10) : '', dm = lim.slice(8) + '/' + lim.slice(5, 7);
      if (lim && hj > lim) return { t: 'Mensalidade em aberto.', s: 'O cadastro de alunos novos e a IA estão pausados. Seus alunos atuais continuam normalmente, e tudo volta quando o pagamento cair.', bloq: true, pagar: true };
      return { t: 'Tem uma mensalidade em aberto.', s: lim ? 'Pague até ' + dm + ' para não pausar o cadastro de alunos novos e a IA.' : 'Pague para continuar usando sem interrupção.', bloq: false, pagar: true };
    }
    if (p.status === 'teste' && venceu) return { t: 'Seu teste grátis acabou.', s: 'Seus dados continuam guardados. Assine para voltar a cadastrar alunos.', bloq: true };
    if (p.status === 'cancelada' && venceu) return { t: 'Sua assinatura terminou.', s: 'Seus dados continuam guardados. Assine de novo para voltar a cadastrar alunos.', bloq: true };
    return null;
  }
  window.SL_situacao = situacao;
  function emUso() {
    try {
      var L = ALUNOS.filter(function (a) { return !a.exemplo && !a.meu; });   /* o perfil do próprio profissional (Meu plano) não conta */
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
    window.render = function () { aplicar(); var r = render0.apply(this, arguments); try { faixa(); } catch (e) {} return r; };
  }

  /* cadastro pausado ou limite de alunos: vale para aluno novo e para aluno duplicado. Devolve true quando avisou e não deixou seguir */
  function barrado() {
    var E = efetivo(), SIT = situacao();
    if (SIT && SIT.bloq) {
      openSheet({ title: SIT.t, body: '<p>' + esc(SIT.s) + (SEMLOJA ? ' A assinatura não pode ser contratada nem alterada por este app.' : '') + '</p>', foot: SEMLOJA ? '<button class="btn btn-ink" type="button" data-act="closeSheet">Entendi</button>' : '<button class="btn btn-line" type="button" data-act="closeSheet">Agora não</button><a class="btn btn-ink" href="' + CONTA + '">' + (SIT.pagar ? (NAT ? 'Ver assinatura' : 'Pagar agora') : 'Assinar') + '</a>' });
      return true;
    }
    if (E.limite && emUso() >= E.limite) {
      openSheet({
        title: 'Limite do plano',
        body: '<p>Seu plano <b>' + NOMES[E.tipo] + '</b> cobre até <b>' + E.limite + ' alunos ativos</b>, e você já tem ' + emUso() + '.</p>' +
          '<p class="note" style="margin-top:8px">Para cadastrar mais, ' + (SEMLOJA ? 'marque' : 'passe para a faixa seguinte do plano, ou marque') + ' como inativo um aluno que encerrou o acompanhamento (no Plano do aluno).</p>',
        foot: SEMLOJA ? '<button class="btn btn-ink" type="button" data-act="closeSheet">Entendi</button>' : '<button class="btn btn-line" type="button" data-act="closeSheet">Agora não</button><a class="btn btn-ink" href="' + CONTA + '">Ver planos</a>'
      });
      return true;
    }
    return false;
  }
  var novo0 = ACT.novoAluno, dupl0 = ACT.duplicarAluno;
  ACT.novoAluno = function () { return barrado() ? undefined : novo0.apply(this, arguments); };
  if (dupl0) ACT.duplicarAluno = function () { var eu = this, args = arguments, S = situacao(), E = efetivo();
    if ((S && S.bloq) || (E.limite && emUso() >= E.limite)) { swapSheet(barrado); return; }
    return dupl0.apply(eu, args); };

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
