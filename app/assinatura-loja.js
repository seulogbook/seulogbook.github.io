/* Seu Logbook · assinatura pela loja (só nos apps instalados pela App Store e pelo Google Play).
   No site este arquivo não faz nada: lá a assinatura é pelo Asaas.
   Depende de uma ponte que o app nativo entrega em window.SL_LOJA:
     loja               'apple' | 'google'
     produtos()         -> [{ id: 'completa-25', preco: 'R$ 43,90' }, ...]   (preço já formatado pela loja)
     comprar(id, conta) -> { ok: true, recibo } | { ok: false, cancelado: true } | { ok: false, erro }
     restaurar()        -> { ok: true, recibos: [...] }
     atuais()           -> o mesmo, só com o que o aparelho já sabe (opcional: confirma sozinho uma compra que ficou pendente)
     gerenciar()        -> abre a tela de assinaturas da loja
   Sem a ponte (versões antigas do app), fica só o aviso de que não dá para assinar por aqui. */
(function () {
  'use strict';
  if (!document.documentElement.classList.contains('nativo')) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var TIPOS = [['completa', 'Completa'], ['treino', 'Só treino'], ['nutricao', 'Só nutrição']];
  var FAIXAS = { completa: [['completa-25', 'Até 25 alunos'], ['completa-50', 'Até 50 alunos'], ['completa-ilimitado', 'Alunos ilimitados']],
    treino: [['treino-7', 'Até 7 alunos'], ['treino-20', 'Até 20 alunos'], ['treino-ilimitado', 'Alunos ilimitados']],
    nutricao: [['nutricao-7', 'Até 7 alunos'], ['nutricao-20', 'Até 20 alunos'], ['nutricao-ilimitado', 'Alunos ilimitados']] };
  var INCLUI = { completa: 'Treino, periodização, dieta e tudo do app.', treino: 'Tudo do treino: prescrição, periodização, avaliação e feedback.', nutricao: 'Tudo da nutrição: dieta, ciclo de carboidrato, avaliação e feedback.' };
  var E = { tipo: 'completa', plano: 'completa-25', precos: null, ass: null, ocupado: false, aviso: '', avisoOk: false };

  var css = document.createElement('style');
  /* mesmo acabamento da página da conta: linhas finas, sem caixas */
  css.textContent = '#assIos .lj-st{margin:6px 0 0;color:var(--mut);font-size:17px}' +
    '#assIos .lj-abas{display:flex;gap:22px;overflow-x:auto;margin:18px 0 12px;border-bottom:1px solid var(--edge)}' +
    '#assIos .lj-abas button{flex:none;min-height:50px;padding:0;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;background:none;color:var(--mut);font:inherit;font-size:17px;cursor:pointer}' +
    '#assIos .lj-abas button[aria-pressed=true]{color:var(--ink);font-weight:600;border-color:var(--luz);box-shadow:0 10px 12px -10px var(--luz)}' +
    '#assIos .lj-abas button:focus-visible{outline-offset:-3px}' +
    '#assIos .lj-inc{font-size:16px;color:var(--mut);margin:0 0 8px}' +
    '#assIos .lj-op{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:70px;padding:12px 0;border:0;border-bottom:1px solid var(--edge);background:none;color:var(--mut);font:inherit;text-align:left;cursor:pointer}' +
    '#assIos .lj-op[aria-pressed=true]{color:var(--ink);border-color:var(--luz);box-shadow:0 14px 16px -16px var(--luz)}' +
    '#assIos .lj-op b{font-weight:500;font-size:18px}#assIos .lj-op[aria-pressed=true] b{font-weight:600}#assIos .lj-op span{display:block}' +
    '#assIos .lj-pr{text-align:right;white-space:nowrap;font-weight:400;font-size:20px}#assIos .lj-pr small{display:block;font-size:15px;color:var(--mut)}' +
    '#assIos .lj-cta{width:100%;margin-top:22px}' +
    '#assIos .lj-leg{font-size:14.5px;line-height:1.5;color:var(--mut);margin:16px 0 0}' +
    '#assIos .lj-lk{display:flex;gap:22px;flex-wrap:wrap;margin:6px 0 0;font-size:16px}#assIos .lj-lk a{display:inline-flex;align-items:center;min-height:48px;color:var(--ink);text-underline-offset:4px}' +
    '#assIos .lj-ac{display:flex;gap:4px 24px;flex-wrap:wrap;margin-top:4px}' +
    '#assIos .lj-av{font-size:16.5px;margin-top:14px;color:#ff9ba6}#assIos .lj-av.ok{color:var(--ink)}';
  document.head.appendChild(css);

  function g() { return !!(window.SL_LOJA && window.SL_LOJA.loja === 'google'); }
  function daLoja() { return g() ? 'do Google Play' : 'da App Store'; }
  function naLoja() { return g() ? 'no Google Play' : 'na App Store'; }
  function pelaLoja() { return g() ? 'pelo Google Play' : 'pela App Store'; }
  function aLoja(M) { return g() ? (M ? 'O' : 'o') + ' Google Play' : (M ? 'A' : 'a') + ' App Store'; }
  function preco(id) { return E.precos && E.precos[id] || ''; }
  function rotulo(id) { var f = (FAIXAS[id.split('-')[0]] || []).filter(function (x) { return x[0] === id; })[0]; var t = TIPOS.filter(function (x) { return x[0] === id.split('-')[0]; })[0]; return (t ? (t[0] === 'completa' ? 'Consultoria completa' : t[1]) : '') + (f ? ' · ' + f[1].toLowerCase() : ''); }

  function desenha() {
    var c = $('assIos'); if (!c) return;
    var L = window.SL_LOJA, a = E.ass || {}, h = '';
    if (!L) { c.innerHTML = 'A assinatura não pode ser contratada nem alterada por este app.'; return; }
    var ativa = a.assinada && (a.status === 'ativa' || a.status === 'teste'), daqui = (a.origem || a.provedor) === L.loja;
    var semLoja = E.precos && !Object.keys(E.precos).length;
    if (ativa && !daqui) {
      c.innerHTML = '<p class="lj-st">Sua assinatura está ativa e vale também neste app' + (a.plano_id ? ' (' + esc(rotulo(a.plano_id)) + ')' : '') + '.</p>'; return;
    }
    h += '<p class="lj-st">' + (ativa ? 'Assinatura ativa ' + pelaLoja() + (a.plano_id ? ': ' + esc(rotulo(a.plano_id)) + '.' : '.') + ' Para trocar de plano, escolha outro abaixo.'
      : a.status === 'atrasada' ? 'O último pagamento não foi concluído. Confira a forma de pagamento ' + naLoja() + ' ou assine de novo.'
      : a.status === 'teste' ? 'Você está no período de teste. Assine quando quiser para continuar depois dele.'
      : 'Escolha um plano para continuar usando com os seus alunos.') + '</p>';
    if (semLoja && !(ativa && daqui)) { c.innerHTML = '<p class="lj-st">' + aLoja(1) + ' não respondeu agora, então não dá para mostrar os planos. Confira a internet e tente de novo.</p><div class="lj-ac"><button type="button" class="mini" id="ljDeNovo">Tentar de novo</button><button type="button" class="mini" id="ljRestaurar">Restaurar compra</button></div>' + (E.aviso ? '<div class="lj-av' + (E.avisoOk ? ' ok' : '') + '" role="status">' + esc(E.aviso) + '</div>' : ''); return; }
    h += '<div class="lj-abas" role="group" aria-label="Formato do plano">' + TIPOS.map(function (t) { return '<button type="button" data-tipo="' + t[0] + '" aria-pressed="' + (E.tipo === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    h += '<p class="lj-inc">' + INCLUI[E.tipo] + '</p>';
    h += FAIXAS[E.tipo].map(function (f) { var p = preco(f[0]);
      return '<button type="button" class="lj-op" data-plano="' + f[0] + '" aria-pressed="' + (E.plano === f[0]) + '"><span><b>' + f[1] + '</b></span><span class="lj-pr">' + (p ? esc(p) + '<small>por mês</small>' : '<small>preço indisponível</small>') + '</span></button>'; }).join('');
    var pS = preco(E.plano), mesmo = ativa && a.plano_id === E.plano;
    h += '<button type="button" class="cta lj-cta" id="ljAssinar"' + (E.ocupado || !pS || mesmo ? ' disabled' : '') + '>' + (E.ocupado ? 'Aguarde…' : mesmo ? 'Este é o seu plano' : !pS ? 'Indisponível agora' : (ativa ? 'Trocar para este, ' : 'Assinar por ') + esc(pS) + ' por mês') + '</button>';
    if (E.aviso) h += '<div class="lj-av' + (E.avisoOk ? ' ok' : '') + '" role="status">' + esc(E.aviso) + '</div>';
    h += '<p class="lj-leg">Assinatura mensal do Seu Logbook, com renovação automática. O valor é cobrado na sua conta ' + daLoja() + ' na confirmação e a cada mês, até você cancelar. Para não renovar, cancele até 24 horas antes do fim do período, nas assinaturas ' + daLoja() + '.</p>' +
      '<p class="lj-lk"><a href="https://seulogbook.com.br/termos/" target="_blank" rel="noopener">Termos de Uso</a><a href="https://seulogbook.com.br/privacidade/" target="_blank" rel="noopener">Política de Privacidade</a></p>';
    h += '<div class="lj-ac"><button type="button" class="mini" id="ljRestaurar">Restaurar compra</button>' + (ativa ? '<button type="button" class="mini" id="ljGerenciar">Gerenciar assinatura</button>' : '') + '</div>';
    c.innerHTML = h;
  }
  function avisa(t, ok) { E.aviso = t || ''; E.avisoOk = !!ok; desenha(); }

  async function validar(recibo, plano) {
    if (typeof window.SL_lojaValidar !== 'function') return { ok: false, erro: 'sem-servidor' };
    try { return await window.SL_lojaValidar({ loja: window.SL_LOJA.loja, recibo: recibo, plano_id: plano }); } catch (e) { return { ok: false, erro: 'rede' }; }
  }
  async function assinar() {
    if (E.ocupado) return; E.ocupado = true; avisa('');
    var r = null; try { r = await window.SL_LOJA.comprar(E.plano, (E.ass && E.ass.conta) || ''); } catch (e) { r = { ok: false, erro: String(e && e.message || e) }; }
    if (!r || !r.ok) { E.ocupado = false; avisa(r && r.cancelado ? '' : r && r.pendente ? 'A compra está esperando aprovação. Assim que ela for aprovada, o plano é liberado sozinho.' : 'A compra não foi concluída. Nada foi cobrado. Tente de novo em instantes.'); return; }
    var v = await validar(r.recibo, E.plano); E.ocupado = false;
    if (!v || !v.ok) { avisa('A compra foi feita, mas ainda não conseguimos confirmar com ' + aLoja() + '. Toque em Restaurar compra em alguns instantes.'); return; }
    avisa('Assinatura confirmada. O painel já abre com o plano novo.', true);
    try { localStorage.removeItem('sl.plano'); } catch (e) {}
    if (typeof window.SL_lojaDepois === 'function') window.SL_lojaDepois();
  }
  async function restaurar() {
    if (E.ocupado) return; E.ocupado = true; avisa('');
    var r = null; try { r = await window.SL_LOJA.restaurar(); } catch (e) {}
    var rec = r && r.ok && r.recibos && r.recibos[0];
    if (!rec) { E.ocupado = false; avisa('Não encontramos assinatura do Seu Logbook nesta conta ' + daLoja() + '.'); return; }
    var v = await validar(rec, ''); E.ocupado = false;
    if (!v || !v.ok) { avisa(v && v.erro === 'outra-conta' ? 'Esta assinatura já está ligada a outra conta do Seu Logbook.' : 'Não deu para confirmar agora. Tente de novo em instantes.'); return; }
    avisa('Assinatura restaurada.', true); try { localStorage.removeItem('sl.plano'); } catch (e) {}
    if (typeof window.SL_lojaDepois === 'function') window.SL_lojaDepois();
  }
  /* compra já paga que o servidor ainda não conhece (internet caiu na hora, aprovação que saiu depois): confirma sem pedir nada */
  var tentou = false;
  async function pendente() {
    if (tentou || !window.SL_LOJA || !window.SL_LOJA.atuais || !E.ass || E.ass.assinada) return; tentou = true;
    var r = null; try { r = await window.SL_LOJA.atuais(); } catch (e) {}
    var rec = r && r.recibos && r.recibos[0]; if (!rec || E.ocupado) return;
    var v = await validar(rec, ''); if (!v || !v.ok) return;
    avisa('Assinatura confirmada.', true); try { localStorage.removeItem('sl.plano'); } catch (e) {}
    if (typeof window.SL_lojaDepois === 'function') window.SL_lojaDepois();
  }
  document.addEventListener('click', function (e) {
    var c = $('assIos'); if (!c || !c.contains(e.target)) return;
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tipo) { E.tipo = b.dataset.tipo; if (E.plano.split('-')[0] !== E.tipo) E.plano = FAIXAS[E.tipo][0][0]; E.aviso = ''; desenha(); var n = c.querySelector('[data-tipo="' + E.tipo + '"]'); if (n) n.focus(); }
    else if (b.dataset.plano) { E.plano = b.dataset.plano; E.aviso = ''; desenha(); var m = c.querySelector('[data-plano="' + E.plano + '"]'); if (m) m.focus(); }
    else if (b.id === 'ljAssinar') assinar();
    else if (b.id === 'ljRestaurar') restaurar();
    else if (b.id === 'ljDeNovo') { E.precos = null; E.aviso = ''; window.SL_lojaTela(E.ass); }
    else if (b.id === 'ljGerenciar') { try { window.SL_LOJA.gerenciar(); } catch (er) {} }
  });

  /* no Android a ponte da loja pode chegar depois da página: redesenha quando ela chegar */
  window.addEventListener('sl-loja', function () { if (E.ass) { E.precos = null; window.SL_lojaTela(E.ass); } });

  /* chamada pela página da conta sempre que o estado da assinatura é lido */
  window.SL_lojaTela = async function (ass) {
    E.ass = ass || {};
    var ini = (ass && ass.plano_id) || ($('contaPlanoSel') && $('contaPlanoSel').value) || E.plano;
    if (FAIXAS[String(ini).split('-')[0]]) { E.plano = ini; E.tipo = ini.split('-')[0]; }
    desenha(); pendente();
    if (!window.SL_LOJA || E.precos) return;
    try { var L = await window.SL_LOJA.produtos(); E.precos = {}; (L || []).forEach(function (p) { E.precos[p.id] = p.preco; }); } catch (e) { E.precos = {}; }
    desenha();
  };
})();
