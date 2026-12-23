/* Seu Logbook · quando o plano do aluno vence e a renovação não é paga.
   O profissional escolhe, no Financeiro: a tolerância (dias depois do vencimento) e o que acontece depois dela:
   só avisar (padrão, nada muda) ou pausar o app do aluno. A pausa é calculada pela data dentro do app do aluno
   (página dele leva vc = { d: vencimento, t: tolerância, p: pausa ligada }), então não depende do profissional abrir o app.
   Nada é apagado: registrar o pagamento (o vencimento anda) tira a pausa na próxima publicação da página. */
(function () {
  'use strict';
  if (typeof CFG === 'undefined' || typeof ALUNOS === 'undefined' || typeof openSheet !== 'function') return;
  var $ = function (id) { return document.getElementById(id); };
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var TOL = [0, 3, 5, 7, 10, 15];
  var br = function (d) { var p = String(d || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; };
  var nomeTol = function (n) { return n === 0 ? 'Na hora' : n + ' dias'; };
  function cfg() { var c = CFG.venc || {}; return { tol: TOL.indexOf(+c.tol) >= 0 ? +c.tol : 5, acao: c.acao === 'pausar' ? 'pausar' : 'avisar' }; }
  var finDe = function (a) { var t = typeof casalTit === 'function' ? casalTit(a) : null; return (t || a).fin; };
  var vencDe = function (a) { var f = finDe(a); return f && f.ativo !== false && dOk(f.venc) ? f.venc : ''; };
  var livre = function (a) { return !!(a.fin && a.fin.semPausa); };
  var conta = function (a) { return !a.exemplo && !a.proprio && !!vencDe(a); };
  /* situação de um aluno: atraso em dias (negativo = ainda não venceu), se a pausa vale para ele, se já está pausado e quando pausa */
  function situ(a) {
    if (!conta(a)) return null; var c = cfg(), v = vencDe(a), at = difDias(v, todayISO()), vale = c.acao === 'pausar' && !livre(a);
    return { a: a, venc: v, atraso: at, vale: vale, pausado: vale && at > c.tol, pausaEm: maisDias(v, c.tol + 1), falta: c.tol + 1 - at };
  }
  var todos = function () { return ALUNOS.map(situ).filter(Boolean); };
  var pn = function (a) { return primeiroNome(a.dados && a.dados.nome) || 'Aluno'; };

  /* o que vai na página do aluno */
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) {
    var S = mp0.apply(this, arguments);
    try { var s = S && situ(a); if (s) S.vc = { d: s.venc, t: cfg().tol, p: s.vale ? 1 : 0 }; } catch (e) {}
    return S;
  };

  /* bloco no Financeiro */
  function bloco() {
    var c = cfg(), L = todos(), pau = L.filter(function (s) { return s.pausado; }), breve = L.filter(function (s) { return s.vale && !s.pausado && s.atraso >= 0; }).sort(function (x, y) { return x.falta - y.falta; });
    var res = c.acao === 'pausar'
      ? 'O app do aluno é pausado ' + (c.tol === 0 ? 'no dia seguinte ao vencimento' : c.tol + ' dias depois do vencimento') + ', se a renovação não for registrada. Nada é apagado.'
      : 'Hoje o app só avisa o aluno que o plano venceu. Nada é pausado.';
    var lin = function (t, cls, itens) { return itens.length ? '<div class="vc-l"><span class="tag ' + cls + '">' + t + '</span><span>' + itens.join(', ') + '</span></div>' : ''; };
    return '<div class="block" id="vcB"><div class="vc-top"><div><h3>Quando o plano vence</h3><span class="note">' + res + '</span></div><button class="btn btn-line" type="button" data-act="vcAjustar">Ajustar</button></div>' +
      lin(plur(pau.length, 'pausado'), 'down', pau.map(function (s) { return E(pn(s.a)) + ' <small>(venceu em ' + br(s.venc) + ')</small>'; })) +
      lin('Pausam em breve', 'acc', breve.slice(0, 8).map(function (s) { return E(pn(s.a)) + ' <small>(' + (s.falta <= 1 ? 'amanhã' : 'em ' + s.falta + ' dias') + ')</small>'; })) + '</div>';
  }
  function pintar() {
    try {
      if (typeof UI === 'undefined' || UI.tab !== 'financeiro' || UI.alunoId) return;
      var ref = document.querySelector('#view .hoje') || document.querySelector('section.head'); if (!ref) return;
      var velho = $('vcB'), novo = bloco(); if (velho) { if (velho._h === novo) return; velho.remove(); }
      ref.insertAdjacentHTML('afterend', novo); $('vcB')._h = novo;
    } catch (e) {}
  }
  var r0 = window.render;
  window.render = function () { var r = r0.apply(this, arguments); pintar(); return r; };

  ACT.vcAjustar = function () {
    var c = cfg(), L = ALUNOS.filter(conta).sort(function (x, y) { return String(x.dados.nome).localeCompare(String(y.dados.nome)); });
    var op = function (id, lista, val) { return '<div class="opts" id="' + id + '">' + lista.map(function (o) { return '<button class="opt' + (String(o[0]) === String(val) ? ' on' : '') + '" type="button" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
    openSheet({ title: 'Quando o plano vence', tall: true,
      body: '<p class="note" style="margin-top:0">Vale para todos os alunos com plano e vencimento no Financeiro. O aluno sempre vê o aviso de vencimento no app.</p>' +
        '<div class="campo full">Se a renovação não for paga' + op('vcA', [['avisar', 'Só avisar'], ['pausar', 'Pausar o app do aluno']], c.acao) + '</div>' +
        '<div class="campo full" id="vcTL">Tolerância depois do vencimento' + op('vcT', TOL.map(function (n) { return [n, nomeTol(n)]; }), c.tol) + '</div>' +
        '<p class="note" id="vcEx"></p>' +
        (L.length ? '<div class="campo full" id="vcSL">Nunca pausar estes alunos<div class="vc-al">' + L.map(function (a) { return '<label><input type="checkbox" value="' + E(a.id) + '"' + (livre(a) ? ' checked' : '') + '><span>' + E(a.dados.nome) + '</span></label>'; }).join('') + '</div></div>' : ''),
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="vcOk">Salvar</button>',
      onMount: function () {
        var val = function (id) { var b = document.querySelector('#' + id + ' .opt.on'); return b ? b.dataset.v : ''; };
        var ex = function () { var p = val('vcA') === 'pausar', t = +val('vcT') || 0; $('vcTL').hidden = !p; if ($('vcSL')) $('vcSL').hidden = !p;
          $('vcEx').textContent = p ? 'Exemplo: plano que vence em 10/01 ' + (t === 0 ? 'pausa em 11/01.' : 'segue liberado até ' + br(maisDias('2027-01-10', t)) + ' e pausa em ' + br(maisDias('2027-01-10', t + 1)) + '.') + ' Pausado, o aluno abre o app e vê só o aviso de que o acompanhamento está pausado, com o pagamento e a conversa com você. Treinos, registros e evolução ficam guardados e voltam quando você registra o pagamento.'
            : 'O aluno vê o aviso na semana da renovação e depois do vencimento, e continua usando o app normalmente.'; };
        ['vcA', 'vcT'].forEach(function (id) { $(id).onclick = function (e) { var b = e.target.closest('.opt'); if (!b) return; [].forEach.call($(id).querySelectorAll('.opt'), function (x) { x.classList.toggle('on', x === b); }); ex(); }; });
        ex();
        $('vcOk').onclick = async function () {
          var acao = val('vcA') === 'pausar' ? 'pausar' : 'avisar', tol = +val('vcT') || 0; if (TOL.indexOf(tol) < 0) tol = 5;
          CFG.venc = { tol: tol, acao: acao, mudou: Date.now() };
          var mud = []; [].forEach.call(document.querySelectorAll('.vc-al input'), function (cb) { var a = ALUNOS.filter(function (x) { return x.id === cb.value; })[0]; if (!a || !a.fin || !!a.fin.semPausa === cb.checked) return; if (cb.checked) a.fin.semPausa = true; else delete a.fin.semPausa; mud.push(a); });
          $('vcOk').disabled = true;
          try { await saveCfg(); for (var i = 0; i < mud.length; i++) { touch(mud[i]); await dbPut('alunos', mud[i]); } } catch (e) {}
          try { await republicarTodos(acao === 'pausar' ? 'Salvo. A pausa vale ' + (tol === 0 ? 'no dia seguinte ao vencimento' : tol + ' dias depois do vencimento') : 'Salvo. O app só avisa, sem pausar'); } catch (e) { closeSheet(); }
          render();
        };
      } });
  };

  /* tela Hoje: quem pausa amanhã e quem acabou de ser pausado */
  try {
    if (window.PLUS && typeof PLUS.pend === 'function') {
      var pd0 = PLUS.pend;
      PLUS.pend = function (L) {
        var r = pd0.apply(this, arguments);
        try { todos().forEach(function (s) {
          if (s.vale && !s.pausado && s.falta === 1) L.push({ k: 'vcp:' + s.a.id + ':' + s.venc, tipo: 'acc', ord: 3, t: 'O app de ' + pn(s.a) + ' pausa amanhã', s: 'Plano vencido em ' + br(s.venc) + ', sem pagamento registrado', ir: function () { UI.tab = 'financeiro'; UI.alunoId = null; render(); window.scrollTo(0, 0); }, bt: 'Abrir' });
          else if (s.pausado && s.atraso - cfg().tol <= 3) L.push({ k: 'vcx:' + s.a.id + ':' + s.venc, tipo: 'acc', ord: 3, t: 'O app de ' + pn(s.a) + ' está pausado', s: 'Plano vencido em ' + br(s.venc) + '. Volta ao normal quando você registrar o pagamento', ir: function () { UI.tab = 'financeiro'; UI.alunoId = null; render(); window.scrollTo(0, 0); }, bt: 'Abrir' });
        }); } catch (e) {}
        return r;
      };
    }
  } catch (e) {}

  var st = document.createElement('style');
  st.textContent = [
    '#vcB{margin:12px 0}', '.vc-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.vc-top h3{margin:0 0 3px}.vc-top .btn{flex:none;min-height:44px}',
    '.vc-l{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-top:10px;font-size:14px;line-height:1.45}.vc-l .tag{flex:none}.vc-l small{opacity:.7;font-size:12.5px}',
    '.vc-al{display:grid;gap:2px;margin-top:6px;max-height:232px;overflow:auto}.vc-al label{display:flex;align-items:center;gap:10px;min-height:44px;font-size:14.5px}.vc-al input{width:20px;height:20px;flex:none}',
    '#vcA,#vcT{margin-top:6px}'
  ].join('');
  document.head.appendChild(st);
  window.SL_venc = { cfg: cfg, situ: situ };
  pintar();
})();
