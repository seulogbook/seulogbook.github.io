/* Seu Logbook · atividade do dia na dieta: o que o painel manda para a página do aluno.
   atvs: modalidades que o cliente marcou na anamnese (q_modalidades), que viram atalhos no app dele.
   gastoOn: se o aluno vê o gasto em calorias das atividades (a.gastoOn; desligado por padrão). */
(function () {
  'use strict';
  if (typeof cur !== 'function') return;
  function modalidades(a) {
    var out = null, pula = { registros: 1, treino: 1, dieta: 1, conversa: 1, versoes: 1, fotos: 1 };
    (function v(o, d) { if (!o || typeof o !== 'object' || d > 4 || out) return; if (Array.isArray(o.q_modalidades)) { out = o.q_modalidades; return; } for (var k in o) { if (!pula[k]) v(o[k], d + 1); } })(a, 0);
    return (out || []).filter(function (x) { return typeof x === 'string' && x.length < 40; }).slice(0, 12);
  }
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) {
    var S = mp0.apply(this, arguments);
    try { if (S) { var M = modalidades(a); if (M.length) S.atvs = M; if (a.gastoOn) S.gastoOn = 1; } } catch (e) {}
    return S;
  };
  var bh0 = window.balancoHTML;
  if (typeof bh0 === 'function') window.balancoHTML = function (a) {
    var h = bh0.apply(this, arguments); if (!h) return h;
    return h + '<div class="block"><div class="row-sw"><div><b style="font-size:14px;display:block">Mostrar ao aluno o gasto das atividades</b><span class="note" style="display:block;margin-top:2px">Desligado, ele vê só "atividade registrada". O saldo do dia continua aparecendo só aqui.</span></div><label class="switch"><input type="checkbox" id="atvGasto"' + (a.gastoOn ? ' checked' : '') + ' aria-label="Mostrar ao aluno o gasto das atividades"><i></i></label></div></div>';
  };
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'atvGasto') return; var a = cur(); if (!a) return;
    a.gastoOn = !!e.target.checked; try { touch(a); } catch (x) {}
    try { if (a.portal && a.portal.ativo && typeof publicarPortal === 'function') Promise.resolve(publicarPortal(a)).catch(function () {}); } catch (x) {}
    try { toast(a.gastoOn ? 'O aluno passa a ver o gasto das atividades' : 'O aluno deixa de ver o gasto das atividades'); } catch (x) {}
  });
})();
