/* Só das montagens de teste (não vai para a loja): abre o painel com um aluno de exemplo, sem conta e sem servidor,
   para as capturas automáticas no iPhone simulado. Liga só quando a página de conferência deixou o pedido em sl.teste. */
(function () {
  var tela = null; try { tela = localStorage.getItem('sl.teste'); } catch (e) {}
  if (!tela) return;
  var f0 = window.fetch;
  window.fetch = function (u, o) {
    var url = String((u && u.url) || u || '');
    if (url.indexOf('supabase.co') < 0) return f0.apply(this, arguments);
    var corpo = url.indexOf('/auth/') >= 0 ? { id: 'u1', email: 'teste@exemplo.com' } : url.indexOf('/rest/') >= 0 ? [] : {};
    return Promise.resolve(new Response(JSON.stringify(corpo), { status: 200, headers: { 'Content-Type': 'application/json' } }));
  };
  var vez = 0, espera = setInterval(function () {
    if (++vez > 120) return clearInterval(espera);
    if (typeof ALUNOS === 'undefined' || typeof novoAlunoObj !== 'function' || !document.querySelector('#view') || !document.querySelector('#view').children.length) return;
    clearInterval(espera);
    /* espera a casca nova terminar de montar e só então abre a tela pedida */
    setTimeout(function () {
      try {
        var a = ALUNOS[0];
        if (!a) { a = novoAlunoObj('Lucas Andrade'); Object.assign(a.dados, { sexo: 'M', idade: '31', peso: '82', altura: '178', objetivo: 'Hipertrofia', freq: '4' }); ALUNOS.push(a); try { gerarSugestao(a); } catch (e) {} }
        if (tela === 'hoje') { UI.tab = 'hoje'; render(); } else irAluno(a, tela);
        console.log('SLTESTE-PAINEL ok ' + tela);
      } catch (e) { console.log('SLTESTE-PAINEL erro ' + (e && e.message)); }
    }, 1800);
  }, 250);
})();
