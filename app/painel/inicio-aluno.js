/* Seu Logbook · início do aluno no app: termo com questionário de prontidão (antes do primeiro treino) e recados de boas-vindas
   Tudo vem na página do aluno (SNAP.termo e SNAP.bv, postos pelo painel em inicio.js).
   O aceite fica no aparelho e segue no registro do dia (campo termo), sem mudar o servidor. */
(function () {
  'use strict';
  if (typeof montar !== 'function' || typeof enfileirar !== 'function' || typeof LS === 'undefined') return;
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var id = function (x) { return document.getElementById(x); };
  var S = function () { return typeof SNAP !== 'undefined' && SNAP && SNAP.html ? SNAP : null; };
  var falta = function () { var s = S(), t = s && s.termo; if (!t || !t.v || window.__PREVIA) return false; var a = LS.get('termo', null); return !(a && a.v === t.v); };
  function telaTermo() {
    var t = S().termo, PQ = (Array.isArray(t.pq) ? t.pq : []).slice(0, 7), quem = E((typeof marcaAl === 'function' && marcaAl()) || 'quem te acompanha');
    id('app').innerHTML = '<div class="tela cns trm">' + (typeof mkHTML === 'function' ? '<span class="mk">' + mkHTML() + '</span>' : '') + '<h1>Antes do primeiro treino</h1>' +
      '<p>São ' + PQ.length + ' perguntas rápidas sobre a sua saúde. Responda com sinceridade: é para a sua segurança. Só ' + quem + ' vê as respostas.</p>' +
      PQ.map(function (q, i) { return '<fieldset class="trm-q"><legend>' + (i + 1) + '. ' + E(q) + '</legend><label><input type="radio" name="tq' + i + '" value="1"><span>Sim</span></label><label><input type="radio" name="tq' + i + '" value="0"><span>Não</span></label></fieldset>'; }).join('') +
      '<p class="trm-al" id="trmAl" role="status" hidden>Você respondeu “sim” em pelo menos uma pergunta. Procure um médico antes de começar ou de aumentar a atividade física, e avise ' + quem + '.</p>' +
      '<h2 class="trm-h">Termo de responsabilidade</h2><div class="trm-t" tabindex="0" role="group" aria-label="Texto do termo">' + E(t.txt).replace(/\n/g, '<br>') + '</div>' +
      '<label class="trm-n">Seu nome completo<input type="text" id="trmN" autocomplete="name" maxlength="80"></label>' +
      '<label class="cns-c"><input type="checkbox" id="trmOk"><span>Respondi com a verdade, li e concordo com o termo acima.</span></label>' +
      '<p class="cns-m">Se você tem menos de 18 anos, peça para um responsável ler e preencher com você.</p><p class="erro" id="trmE" role="alert"></p><button class="bt" id="trmBt" type="button">Concordar e continuar</button></div>';
    var resp = function () { return PQ.map(function (q, i) { var c = document.querySelector('input[name=tq' + i + ']:checked'); return c ? +c.value : -1; }); };
    id('app').querySelector('.trm').onchange = function () { id('trmAl').hidden = resp().indexOf(1) < 0; };
    id('trmBt').onclick = function () {
      var r = resp(), n = id('trmN').value.trim(), er = id('trmE'), f = r.indexOf(-1);
      if (f >= 0) { er.textContent = 'Falta responder a pergunta ' + (f + 1) + '.'; document.querySelector('input[name=tq' + f + ']').focus(); return; }
      if (n.split(' ').filter(Boolean).length < 2) { er.textContent = 'Escreva o seu nome completo.'; id('trmN').focus(); return; }
      if (!id('trmOk').checked) { er.textContent = 'Marque a caixa acima para continuar.'; id('trmOk').focus(); return; }
      LS.set('termo', { v: t.v, em: new Date().toISOString(), nome: n.slice(0, 80), r: r });
      window.scrollTo(0, 0); montar();
      try { var d = dataReg(); agendarDieta(tipoDoDia(d), d, 800); } catch (e) {}
    };
  }
  var enf0 = enfileirar;
  enfileirar = function (reg) { try { var a = LS.get('termo', null); if (reg && reg.tipo === 'dieta' && a && a.em) reg.termo = { v: a.v, em: a.em, nome: a.nome, r: a.r }; } catch (e) {} return enf0.apply(this, arguments); };
  /* recados: o do profissional no 1º dia; como registrar no 3º; o primeiro feedback no 7º. Um por vez, cada um uma vez só */
  function recado() {
    var s = S(); if (!s || !s.bv || window.__PREVIA) return null;
    var b = LS.get('bv', null); if (!b || !b.d0) { var c0 = LS.get('consent', null), velho = c0 && c0.em && Date.now() - new Date(c0.em).getTime() > 3 * 864e5; /* quem já usava o app não recebe boas-vindas atrasadas */ b = { d0: hojeISO(), v: velho ? { m: 1, r: 1, f: 1 } : {} }; LS.set('bv', b); }
    var dias = Math.round((new Date(hojeISO() + 'T12:00:00') - new Date(b.d0 + 'T12:00:00')) / 864e5), quem = (typeof marcaAl === 'function' && marcaAl()) || '';
    var L = [[0, 'm', quem ? 'Mensagem de ' + quem : 'Boas-vindas', String(s.bv.txt || '')],
      [2, 'r', 'Como registrar', 'Em cada exercício, anote a carga e as repetições de cada série e salve o treino no fim.' + (id('tb-d') ? ' Na dieta, marque cada refeição que fizer.' : '') + ' É por esses registros que o seu plano é ajustado.'],
      [6, 'f', 'Seu primeiro feedback', 'Uma semana de app. No Seu dia, toque em Feedback da semana e conte como foi: leva menos de 2 minutos e é o que guia os próximos ajustes.']];
    for (var i = 0; i < L.length; i++) { var x = L[i]; if (dias >= x[0] && !b.v[x[1]] && x[3] && (x[1] !== 'f' || id('tb-f'))) return { k: x[1], t: x[2], m: x[3] }; }
    return null;
  }
  function por() {
    var pg = document.querySelector('#app .pg-t') || document.querySelector('#app .pg'); if (!pg || pg.querySelector('.bvx')) return;
    var r = recado(); if (!r) return;
    var c = document.createElement('section'); c.className = 'bvx'; c.setAttribute('aria-label', r.t);
    c.innerHTML = '<h2>' + E(r.t) + '</h2><p>' + E(r.m).replace(/\n/g, '<br>') + '</p><button type="button">Entendi</button>';
    c.querySelector('button').onclick = function () { var b = LS.get('bv', { d0: hojeISO(), v: {} }); b.v[r.k] = 1; LS.set('bv', b); c.remove(); };
    pg.insertBefore(c, pg.firstChild);
  }
  var m0 = montar;
  montar = function () { try { if (typeof consentido === 'function' && consentido() && falta()) return telaTermo(); } catch (e) { console.warn('inicio', e); } var r = m0.apply(this, arguments); try { por(); } catch (e) { console.warn('inicio', e); } return r; };
  var css = document.createElement('style');
  css.textContent = '.trm{text-align:left}.trm-q{border:0;border-top:1px solid var(--rule);margin:0;padding:14px 0;min-width:0}.trm-q legend{float:left;width:100%;padding:0;margin:0 0 10px;font-size:15px;line-height:1.45;color:var(--ink)}.trm-q label{display:inline-flex;align-items:center;gap:8px;min-height:44px;min-width:92px;padding:0 16px;margin-right:10px;border:1px solid var(--ink-2);border-radius:12px;font-size:15px;font-weight:600;color:var(--ink);cursor:pointer;clear:both}.trm-q label+label{clear:none}.trm-q input{width:18px;height:18px;accent-color:var(--accent)}' +
    '.trm-al{border:2px solid #c2410c;border-radius:12px;padding:12px 14px;font-size:14.5px;line-height:1.5;color:var(--ink);font-weight:600}.trm-al[hidden]{display:none}.trm-h{font-size:18px;font-weight:600;margin:22px 0 8px;color:var(--ink)}.trm-t{border:1px solid var(--rule);border-radius:12px;padding:12px 14px;font-size:14px;line-height:1.55;color:var(--ink);max-height:220px;overflow:auto}' +
    '.trm-n{display:block;margin:16px 0 4px;font-size:14px;font-weight:600;color:var(--ink)}.trm-n input{display:block;width:100%;margin-top:6px;min-height:48px;padding:0 14px;border:1px solid var(--ink-2);border-radius:12px;background:transparent;color:var(--ink);font:inherit;font-size:16px}' +
    '.bvx{background:var(--card,#fff);border:1px solid var(--rule);border-left:4px solid var(--accent);border-radius:var(--r-card,16px);padding:15px 16px;margin:14px 15px 0;color:var(--ink)}.bvx h2{font-size:16px;font-weight:600;margin:0 0 6px}.bvx p{font-size:14.5px;line-height:1.55;margin:0 0 12px;color:var(--ink)}.bvx button{min-height:44px;padding:0 18px;border-radius:12px;border:1px solid var(--ink-2);background:transparent;color:var(--ink);font:inherit;font-size:14.5px;font-weight:600;cursor:pointer}';
  document.head.appendChild(css);
  try { if (S() && document.querySelector('#app .pg') && consentido()) { if (falta()) telaTermo(); else por(); } } catch (e) {}
})();
