/* Seu Logbook · início do aluno: boas-vindas automáticas e termo com questionário de prontidão
   O profissional liga e escreve os textos uma vez (valem para todos os alunos dele, ficam em CFG.ini).
   Vão na página do aluno (montarPortal: campos bv e termo). O aceite volta no registro do dia (campo termo)
   e fica guardado no aluno (a.termo). Resposta "sim" no questionário vira pendência para o profissional. */
(function () {
  'use strict';
  if (typeof SECS === 'undefined' || typeof CFG === 'undefined' || typeof cur !== 'function') return;
  var $ = function (id) { return document.getElementById(id); };
  var PQ = ['Algum médico já disse que você tem um problema de coração e que só deveria fazer atividade física com supervisão de um profissional de saúde?',
    'Você sente dor no peito quando faz atividade física?',
    'No último mês, você sentiu dor no peito sem estar fazendo atividade física?',
    'Você perde o equilíbrio por causa de tontura, ou já perdeu a consciência?',
    'Você tem algum problema nos ossos ou nas articulações que poderia piorar com a atividade física?',
    'Você toma hoje algum remédio para pressão arterial ou para o coração?',
    'Você sabe de algum outro motivo pelo qual não deveria fazer atividade física?'];
  var BV0 = 'Que bom ter você aqui! Este é o seu app: nele ficam o seu plano e tudo o que você registrar. Quanto mais você registra, melhor eu consigo ajustar o que for preciso. Qualquer dúvida, é só me chamar.';
  var TM0 = 'Declaro que respondi ao questionário acima com a verdade e que estou ciente de que devo procurar um médico antes de começar ou de aumentar a atividade física caso tenha respondido "sim" a alguma pergunta.\n\nDeclaro também que vou avisar quem me acompanha sobre qualquer mudança no meu estado de saúde, dor fora do comum ou mal-estar durante os treinos, e que sigo o plano por minha vontade, respeitando os meus limites.';
  var ini = function () { var I = CFG.ini || {}; return { bv: I.bv !== 0, bvTxt: String(I.bvTxt || BV0), termo: I.termo === 1, termoTxt: String(I.termoTxt || TM0) }; };
  var soma = function (s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h >>> 0); };
  var sims = function (t) { return (t && Array.isArray(t.r) ? t.r : []).map(function (v, i) { return v ? i : -1; }).filter(function (i) { return i >= 0 && i < PQ.length; }); };
  var quando = function (iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
  function pane(p, a) {
    var I = ini(), T = a.termo, S = sims(T), nome = esc(primeiroNome(a.dados.nome) || 'O aluno');
    if (T && S.length && !T.visto) { T.visto = 1; touch(a); }
    var st = !I.termo ? '' : !T ? '<p class="note" style="margin-top:12px"><b>' + nome + ' ainda não respondeu.</b> O app pede na próxima vez que abrir, antes de mostrar o treino.</p>' :
      '<div class="in-st' + (S.length ? ' in-al' : '') + '"><b>' + nome + ' aceitou em ' + esc(quando(T.em)) + '</b><span>Assinou como “' + esc(T.nome || '') + '”.' + (T.v !== soma(I.termoTxt) ? ' O texto do termo mudou depois disso: o app vai pedir um novo aceite.' : '') + '</span>' +
      (S.length ? '<span><b>Respondeu sim em ' + plur(S.length, 'pergunta') + ':</b></span><ul>' + S.map(function (i) { return '<li>' + esc(PQ[i]) + '</li>'; }).join('') + '</ul><span>Com resposta “sim”, o recomendado é pedir liberação médica antes de começar ou de aumentar a carga de treino.</span>' : '<span>Respondeu “não” nas 7 perguntas.</span>') + '</div>';
    p.innerHTML = '<div class="block"><div class="row-sw"><div><h3 style="margin:0">Mensagem de boas-vindas</h3><span class="note" style="display:block">Aparece no app na primeira vez que o aluno abre.</span></div><label class="switch"><input type="checkbox" id="inBv"' + (I.bv ? ' checked' : '') + ' aria-label="Mostrar a mensagem de boas-vindas"><span></span></label></div>' +
      '<label class="campo" style="margin:12px 0 0">Sua mensagem<textarea id="inBvT" maxlength="600" style="min-height:120px">' + esc(I.bvTxt) + '</textarea></label>' +
      '<p class="note" style="margin-top:8px">Nos dias seguintes o app mostra sozinho mais dois recados: como registrar (no 3º dia) e o primeiro feedback (no 7º dia). Aparecem dentro do app, quando o aluno abre.</p></div>' +
      '<div class="block"><div class="row-sw"><div><h3 style="margin:0">Termo e questionário de prontidão</h3><span class="note" style="display:block">Antes do primeiro treino, o aluno responde 7 perguntas de saúde (PAR-Q) e aceita o seu termo.</span></div><label class="switch"><input type="checkbox" id="inTm"' + (I.termo ? ' checked' : '') + ' aria-label="Pedir o termo e o questionário"><span></span></label></div>' +
      '<label class="campo" style="margin:12px 0 0">Texto do termo<textarea id="inTmT" maxlength="2500" style="min-height:190px">' + esc(I.termoTxt) + '</textarea></label>' +
      '<p class="note" style="margin-top:8px">O texto é um modelo: ajuste e, se puder, peça para um advogado conferir. Se você mudar o texto, o app pede um novo aceite a todos.</p>' +
      '<details style="margin-top:10px"><summary class="note" style="cursor:pointer">Ver as 7 perguntas</summary><ol class="note" style="margin:8px 0 0 18px">' + PQ.map(function (q) { return '<li style="margin-bottom:4px">' + esc(q) + '</li>'; }).join('') + '</ol></details>' + st + '</div>' +
      '<div class="block"><p class="note" style="margin:0 0 10px">Estas opções valem para todos os seus alunos. ' + nome + ' recebe agora; os outros, na próxima vez que você publicar o plano deles.</p><div class="btns"><button class="btn btn-ink" type="button" id="inOk">Salvar</button></div></div>';
    $('inOk').onclick = async function () {
      var bt = $('inBvT').value.trim().slice(0, 600), tt = $('inTmT').value.trim().slice(0, 2500);
      CFG.ini = { bv: $('inBv').checked ? 1 : 0, bvTxt: bt && bt !== BV0 ? bt : '', termo: $('inTm').checked ? 1 : 0, termoTxt: tt && tt !== TM0 ? tt : '' };
      try { await saveCfg(); } catch (e) {} touch(a); toast('Salvo'); try { await dopPublicar(a); } catch (e) {} renderPane();
    };
  }
  SECS.splice(SECS.findIndex(function (x) { return x[0] === 'ficha'; }) + 1, 0, ['inicio', 'Início']);
  var rp0 = window.renderPane;
  window.renderPane = function () { var a = cur(), p = $('pane'); if (UI.sec === 'inicio' && p && a && !a._modelo) return pane(p, a); return rp0.apply(this, arguments); };
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) { var S = mp0.apply(this, arguments); try { if (S && S.ativo !== false && !a.proprio) { var I = ini(); if (I.bv) S.bv = { txt: I.bvTxt.slice(0, 600) }; if (I.termo) S.termo = { v: soma(I.termoTxt), txt: I.termoTxt.slice(0, 2500), pq: PQ }; } } catch (e) {} return S; };
  var j0 = window.juntarRegistro;
  if (typeof j0 === 'function') window.juntarRegistro = function (a, reg) { try { var t = reg && reg.tipo === 'dieta' && reg.termo; if (t && t.em && (!a.termo || String(t.em) > String(a.termo.em))) a.termo = { v: String(t.v || '').slice(0, 20), em: String(t.em).slice(0, 30), nome: String(t.nome || '').slice(0, 80), r: (Array.isArray(t.r) ? t.r : []).slice(0, PQ.length).map(function (x) { return x ? 1 : 0; }) }; } catch (e) {} return j0.apply(this, arguments); };
  var pd0 = window.pendencias;
  if (typeof pd0 === 'function') window.pendencias = function () { var L = pd0.apply(this, arguments); try { ALUNOS.forEach(function (a) { var T = a.termo, n = sims(T).length; if (a.exemplo || a.proprio || !n || T.visto) return; L.push({ k: 'pq:' + a.id + ':' + T.em, tipo: 'reg', ord: 1, t: 'Ver o questionário de prontidão de ' + pnA(a), s: 'Respondeu sim em ' + plur(n, 'pergunta') + ' de saúde. Veja antes do próximo treino.', ir: function () { irAluno(a, 'inicio'); } }); }); } catch (e) {} return L; };
  var css = document.createElement('style');
  css.textContent = '.in-st{margin-top:14px;padding:12px 14px;border:1px solid var(--rule);border-radius:12px;display:grid;gap:6px;font-size:14px}.in-st span{color:var(--ink-2);font-size:13.5px}.in-st ul{margin:0 0 0 18px;font-size:13.5px}.in-st.in-al{border-color:#c2410c;border-width:2px}';
  document.head.appendChild(css);
  window.SL_INICIO = { PQ: PQ, ini: ini, soma: soma };
})();
