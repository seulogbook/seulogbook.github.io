/* Seu Logbook · "Seu dia" no app do aluno (junto com organiza-aluno.js).
   1) Uma lista só, na primeira aba, com o que falta fazer hoje: treino, feedback da semana, refeições, água e hábitos. Cada linha leva ao lugar certo.
   2) Feedback uma pergunta por vez: é o mesmo formulário de sempre, mostrado em passos; as respostas ficam guardadas se o aluno sair no meio.
   3) Ao salvar o treino, o resumo mostra o que ainda falta no dia.
   4) "Procurar no app": o nome de cada função leva direto até ela.
   Não cria registro novo nem muda o que é enviado. Lê o que o app já guarda e aciona os botões que já existem. */
(function () {
  'use strict';
  if (!document.documentElement.classList.contains('sl-org') || typeof LS === 'undefined' || typeof cardFb !== 'function') return;
  var D = document, H = D.documentElement, $ = function (s, r) { return (r || D).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var tipo = function () { return H.dataset.plano || 'completa'; }, casa = function () { return tipo() === 'nutricao' ? 'tb-d' : 'tb-t'; };
  var marcada = function () { var r = $('#app input[name="tab"]:checked'); return r ? r.id : ''; };
  var parado = function () { return H.classList.contains('gl-rm') || matchMedia('(prefers-reduced-motion:reduce)').matches; };
  function ir(id) { var r = D.getElementById(id); if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } }
  /* leva até um bloco e o destaca por um instante, para o aluno aprender onde ele fica */
  function levar(aba, sel, depois) {
    if (aba) ir(aba); window.scrollTo(0, 0);
    setTimeout(function () { var e = typeof sel === 'function' ? sel() : sel && $(sel); if (!e) return; e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -78); e.classList.add('sd-luz'); setTimeout(function () { e.classList.remove('sd-luz'); }, 1600); if (depois) depois(e); }, aba ? 260 : 60);
  }
  var litro = function (ml) { return (Math.round(ml / 100) / 10).toString().replace('.', ','); };

  /* ---------- o que há para fazer no dia que está sendo registrado ---------- */
  function itens() {
    var L = [], d = dataReg(), hoje = d === hojeISO(), S = SNAP || {}, k = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date(d + 'T12:00:00').getDay()], tp = tipo();
    if (tp !== 'nutricao') {
      var ss = $('#app .sess.s-' + k), go = ss && $('.go-bt', ss), h1 = ss && $('.head h1', ss), nome = h1 ? h1.textContent.trim() : '';
      if (go && nome && !/descanso/i.test(nome)) {
        var feito = (LS.get('feitos', []) || []).concat(S.treinosFeitos || []).some(function (t) { return t && t.data === d && t.dia !== 'tst'; });
        var n = ((($('.go-n', ss) || {}).textContent || '').match(/\d+/g) || []).map(Number), st = $$('.head .stat', ss), tam = st.length ? st[0].textContent.replace(/(\d)([a-z])/i, '$1 $2').trim() : '';
        L.push({ k: 'treino', ok: feito, t: nome, s: feito ? 'Treino salvo' : n[0] ? n[0] + ' de ' + n[1] + ' séries feitas' : tam + (n[1] ? ' · ' + n[1] + ' séries' : ''), a: n[0] ? 'Continuar' : 'Começar', dia: k });
      }
    }
    var fb = hoje && cardFb(), pediu = fb && S.pedidoFb && S.pedidoFb.data && ultFbData() < S.pedidoFb.data;
    if (fb) { var x = { k: 'fb', ok: false, t: 'Feedback da semana', s: (pediu ? 'A equipe pediu' : temRascunho() ? 'Você já começou' : 'Uma pergunta por vez') + ' · leva 1 minuto', a: temRascunho() ? 'Continuar' : 'Responder' }; if (pediu) L.unshift(x); else L.push(x); }
    else if (hoje && LS.get('ultFb', '') === d) L.push({ k: 'fb', ok: true, t: 'Feedback da semana', s: 'Enviado hoje' });
    if (tp !== 'treino') {
      var Dd = S.dieta || {}, t = tipoDoDia(d), R = (Dd.refs || {})[t] || [], e = LS.get('dieta.' + d, { feitas: {} }), F = (e.feitas || {})[t] || [];
      if (R.length) { var p = R.findIndex(function (r, i) { return F.indexOf(i) < 0; }), np = p >= 0 ? (typeof R[p] === 'string' ? R[p] : (R[p] || {}).n || '') : ''; L.push({ k: 'ref', ok: p < 0, t: 'Refeições', s: p < 0 ? 'Todas marcadas' : F.length + ' de ' + R.length + (np ? ' · próxima: ' + np : ''), a: 'Marcar', f: F.length / R.length }); }
      if (+Dd.agua > 0 && $('#app .agua')) { var ml = +e.agua || 0; L.push({ k: 'agua', ok: ml >= +Dd.agua, t: 'Água', s: litro(ml) + ' de ' + litro(+Dd.agua) + ' L', a: '+ 250 ml', f: ml / +Dd.agua }); }
    }
    var hb = $('#app .pg-' + (tp === 'nutricao' ? 'd' : 't') + ' .hb'); if (hb) { var tot = $$('.hb-i', hb).length, on = $$('.hb-k.on', hb).length; if (tot) L.push({ k: 'hab', ok: on >= tot, t: 'Hábitos', s: on + ' de ' + tot, a: 'Marcar', f: on / tot }); }
    return L;
  }
  /* dias seguidos com algum registro (treino, refeição, água ou hábito); hoje ainda vazio não quebra a conta */
  function seguidos() {
    var T = {}; (LS.get('feitos', []) || []).concat((SNAP || {}).treinosFeitos || []).forEach(function (t) { if (t && t.data) T[t.data] = 1; });
    var tem = function (d) { if (T[d]) return true; var e = LS.get('dieta.' + d, null); return !!e && (+e.agua > 0 || (e.hab || []).length > 0 || Object.keys(e.feitas || {}).some(function (k) { return (e.feitas[k] || []).length; })); };
    var s = tem(hojeISO()) ? 1 : 0; for (var i = 1; i < 400; i++) { if (tem(isoMenos(i))) s++; else break; } return s;
  }
  function fazer(k) {
    var x = itens().find(function (i) { return i.k === k; }); if (!x) return;
    if (k === 'fb') return x.ok ? ir('tb-f') : feedback();
    if (k === 'agua') { var b = $('#app .agua [data-ml="250"]'); if (b) b.click(); return depoisDe(80); }
    if (k === 'hab') return levar(casa(), '#app .pg-' + (tipo() === 'nutricao' ? 'd' : 't') + ' .hb');
    if (k === 'ref') return levar('tb-d', function () { return $$('#app .pg-d article.ref.sx-ab').find(function (e) { return e.offsetParent; }) || $$('#app .pg-d article.ref').find(function (e) { return e.offsetParent; }); });
    if (k === 'treino') { ir('tb-t'); var r = D.getElementById('d-' + x.dia); if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } if (x.ok) return levar('', '#app .sess.s-' + x.dia); var g = $('#app .sess.s-' + x.dia + ' .go-bt'); if (g) g.click(); window.scrollTo(0, 0); }
  }

  /* ---------- cartão ---------- */
  var OK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>', ultimo = '';
  function pintar() {
    var he = $('#sxHeroi'), box = $('#seuDia'); if (!he || !SNAP) return; if (marcada() !== casa()) { if (box) box.remove(); return; }
    var L = itens(); if (!L.length) { if (box) box.remove(); return; }
    var n = L.filter(function (x) { return x.ok; }).length, prox = L.find(function (x) { return !x.ok; }), hoje = dataReg() === hojeISO(), sq = seguidos();
    var h = '<div class="sd-h"><h2>' + (n === L.length ? 'Dia completo' : hoje ? 'Seu dia' : 'Dia ' + dataBR(dataReg()).slice(0, 5)) + '</h2><span role="status">' + (n === L.length ? 'Tudo registrado' : n + ' de ' + L.length + ' feitos') + '</span></div><div class="sd-b" aria-hidden="true">' + L.map(function (x) { return '<i style="--f:' + (x.ok ? 1 : Math.min(0.95, x.f || 0)).toFixed(2) + '"></i>'; }).join('') + '</div>' + (sq >= 2 && hoje ? '<p class="sd-s">' + sq + ' dias seguidos registrando</p>' : '') + '<ul>' +
      L.map(function (x) { return '<li class="' + (x.ok ? 'ok' : x === prox ? 'px' : '') + '"><button type="button" data-sd="' + x.k + '"><i aria-hidden="true">' + (x.ok ? OK : '') + '</i><span><b>' + E(x.t) + '</b><small>' + E(x.s) + '</small></span>' + (x.ok ? '<em class="sd-ok">Feito</em>' : '<em>' + E(x.a) + '</em>') + '</button></li>'; }).join('') + '</ul><button type="button" class="sd-busca" data-sd="busca">Procurar uma função no app</button>';
    if (!box) { box = D.createElement('section'); box.id = 'seuDia'; box.className = 'sd'; box.setAttribute('aria-label', 'O que fazer hoje'); ultimo = ''; }
    if (box.parentElement !== he) he.appendChild(box);
    if (h !== ultimo) { var foco = D.activeElement && D.activeElement.closest && D.activeElement.closest('#seuDia') ? D.activeElement.dataset.sd : ''; ultimo = h; box.innerHTML = h; if (foco) { var f = $('[data-sd="' + foco + '"]', box); if (f) f.focus({ preventScroll: true }); } }
  }
  var tq = 0; function depoisDe(ms) { clearTimeout(tq); tq = setTimeout(pintar, ms); }
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sd]'); if (b) { if (b.closest('#rs')) { var fx = $('#rs .rs-ok'); if (fx) fx.click(); } return b.dataset.sd === 'busca' ? buscar() : fazer(b.dataset.sd); }
    if (e.target.closest && e.target.closest('#mgFb')) { e.preventDefault(); e.stopPropagation(); return feedback(); }
    depoisDe(420);
  }, true);
  D.addEventListener('change', function () { depoisDe(300); }, true);
  new MutationObserver(function () { depoisDe(60); }).observe(D.getElementById('app'), { childList: true, subtree: true });

  /* ---------- feedback em passos ---------- */
  var RK = 'fbRasc';
  function temRascunho() { var r = LS.get(RK, null); return !!(r && r.d >= isoMenos(3) && Object.keys(r.v || {}).length); }
  var valorDe = function (c) { var g = $('.esc,.ch', c), i = $('input,textarea', c); return g ? $$('button.on', g).map(function (b) { return b.dataset.v; }) : i ? i.value.trim() : ''; };
  var chaveDe = function (c, n) { var g = $('.esc,.ch', c), i = $('input,textarea', c); return g ? g.dataset.k : i ? i.id || 'x' + i.dataset.x : 'q' + n; };
  function guardar(C, em) { var v = {}; C.forEach(function (c, n) { var x = valorDe(c); if (x && x.length) v[chaveDe(c, n)] = x; }); var r = LS.get(RK, null) || {}; LS.set(RK, { d: hojeISO(), v: v, i: em == null ? r.i || 0 : em }); }
  function repor(C) { var r = LS.get(RK, null); if (!r || r.d < isoMenos(3)) return; C.forEach(function (c, n) { var x = r.v[chaveDe(c, n)], g = $('.esc,.ch', c), i = $('input,textarea', c); if (x == null) return; if (g) $$('button', g).forEach(function (b) { if (x.indexOf(b.dataset.v) >= 0 && !b.classList.contains('on')) b.click(); }); else if (i) i.value = x; }); }
  /* as mesmas perguntas, escritas por extenso quando aparecem sozinhas na tela */
  var PERG = { fPeso: 'Quanto você pesou hoje?', sono: 'Como foi o seu sono nesta semana?', energia: 'Como estava a sua energia nos treinos?', fome: 'Quanta fome você sentiu durante o dia?', fDores: 'Sentiu alguma dor ou desconforto?', fCom: 'Quer contar mais alguma coisa para a equipe?' };
  function feedback() {
    var f = D.getElementById('fbf'); if (!f) return ir('tb-f'); if ($('#fbp')) return;
    var C = $$(':scope > .c', f), i = 0, lugar = D.createComment('fbf'), antes = D.activeElement, o = D.createElement('div'); if (!C.length) return ir('tb-f'); repor(C);
    /* volta exatamente na pergunta em que parou */
    if (temRascunho()) i = Math.max(0, Math.min(C.length - 1, +(LS.get(RK, null) || {}).i || 0));
    C.forEach(function (c, n) { var k = chaveDe(c, n), l = c.matches('label') ? c : $('label.c', c), nt = l && l.firstChild; if (PERG[k] && nt && nt.nodeType === 3) { c._t = nt.nodeValue; nt.nodeValue = PERG[k]; } });
    o.id = 'fbp'; o.className = 'fbp'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Feedback da semana');
    o.innerHTML = '<div class="fbp-t"><button type="button" class="fbp-x" aria-label="Fechar e continuar depois">✕</button><span role="status"></span></div><div class="fbp-b" aria-hidden="true"><i></i></div><div class="fbp-m"></div><p class="fbp-e" role="alert"></p><div class="fbp-n"><button type="button" class="ln">Voltar</button><button type="button" class="bt">Próxima</button></div>';
    f.parentNode.insertBefore(lugar, f); $('.fbp-m', o).appendChild(f); D.body.appendChild(o); var ov = D.body.style.overflow; D.body.style.overflow = 'hidden';
    var bV = $('.fbp-n .ln', o), bP = $('.fbp-n .bt', o), er = $('.fbp-e', o);
    function devolver() { if (lugar.parentNode) { lugar.parentNode.insertBefore(f, lugar); lugar.remove(); } C.forEach(function (c) { c.hidden = false; c.classList.remove('vez'); if (c._t != null) { (c.matches('label') ? c : $('label.c', c)).firstChild.nodeValue = c._t; delete c._t; } }); }
    function rotulo() { var u = i === C.length - 1, v = valorDe(C[i]); bP.textContent = u ? 'Enviar feedback' : v.length ? 'Próxima' : 'Pular'; bP.classList.toggle('fraco', !u && !v.length); }
    function mostra(foca) {
      C.forEach(function (c, n) { c.hidden = n !== i; c.classList.toggle('vez', n === i); }); $('.fbp-t span', o).textContent = 'Pergunta ' + (i + 1) + ' de ' + C.length; $('.fbp-b i', o).style.width = Math.round((i + 1) / C.length * 100) + '%';
      bV.style.visibility = i ? '' : 'hidden'; er.textContent = ''; rotulo(); $('.fbp-m', o).scrollTop = 0;
      var a = foca && ($('.esc button,.ch button', C[i]) || $('input,textarea', C[i])); if (a) a.focus({ preventScroll: true });
    }
    function sair() { guardar(C, i); devolver(); o.remove(); D.body.style.overflow = ov; D.removeEventListener('keydown', tecla, true); pintar(); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); else { var s = $('#seuDia [data-sd="fb"]'); if (s) s.focus({ preventScroll: true }); } }
    function enviar() {
      guardar(C); devolver(); f.requestSubmit ? f.requestSubmit() : f.querySelector('[type=submit]').click();
      if (D.getElementById('fbf')) { f = D.getElementById('fbf'); f.parentNode.insertBefore(lugar, f); $('.fbp-m', o).appendChild(f); mostra(); er.textContent = 'Responda pelo menos uma pergunta para enviar.'; return; }
      LS.set(RK, null); var on = navigator.onLine !== false, L = itens(), prox = L.find(function (x) { return !x.ok; }), fotos = SNAP.fotosOn;
      o.innerHTML = '<div class="fbp-f"><div class="fbp-c" aria-hidden="true">' + OK.replace(/15/g, '34') + '</div><h2 tabindex="-1">' + (on ? 'Feedback enviado.' : 'Feedback salvo no celular.') + '</h2><p>' + (on ? 'A equipe usa as suas respostas para ajustar o seu plano.' : 'Ele vai sozinho para a equipe quando a internet voltar.') + '</p>' + (fotos ? '<button type="button" class="bt" data-f="fotos">Mandar fotos de progresso</button>' : '') + '<button type="button" class="' + (fotos ? 'ln' : 'bt') + '" data-f="dia">' + (prox ? 'Voltar para o seu dia' : 'Pronto') + '</button></div>';
      $('h2', o).focus(); o.onclick = function (e) { var b = e.target.closest('[data-f]'); if (!b) return; o.remove(); D.body.style.overflow = ov; D.removeEventListener('keydown', tecla, true); ir(b.dataset.f === 'fotos' ? 'tb-f' : casa()); window.scrollTo(0, 0); pintar(); };
    }
    function proxima() { guardar(C, Math.min(i + 1, C.length - 1)); if (i < C.length - 1) { i++; mostra(true); } else enviar(); }
    function tecla(e) {
      if (!D.getElementById('fbp')) return;
      if (e.key === 'Escape') { e.preventDefault(); var x = $('.fbp-x', o), y = $('[data-f="dia"]', o); if (x) x.click(); else if (y) y.click(); }
      else if (e.key === 'Enter' && e.target.matches('#fbp input')) { e.preventDefault(); proxima(); }
      else if (e.key === 'Tab') { var T = $$('button,input,textarea,a[href]', o).filter(function (b) { return b.offsetParent && b.style.visibility !== 'hidden'; }), p = T[0], u = T[T.length - 1]; if (!T.length) return; if (e.shiftKey && D.activeElement === p) { e.preventDefault(); u.focus(); } else if (!e.shiftKey && D.activeElement === u) { e.preventDefault(); p.focus(); } }
    }
    D.addEventListener('keydown', tecla, true);
    $('.fbp-x', o).onclick = sair; bV.onclick = function () { if (i) { i--; mostra(true); } }; bP.onclick = proxima;
    o.addEventListener('input', function () { er.textContent = ''; rotulo(); guardar(C); });
    /* escolheu a nota: passa sozinho para a próxima (menos quando dá para marcar várias, ou no teclado) */
    f.addEventListener('click', function (e) { var b = e.target.closest('.esc button,.ch button'); if (!b || !o.isConnected || !o.contains(b)) return; rotulo(); guardar(C); if (b.closest('.mu') || e.detail === 0 || i === C.length - 1) return; var aqui = i; setTimeout(function () { if (i === aqui && o.isConnected) proxima(); }, 320); });
    mostra(true);
  }

  /* ---------- aba do feedback: o botão grande vem antes; o formulário inteiro fica recolhido ---------- */
  function abaFeedback() {
    var f = D.getElementById('fbf'), pf = $('#app section.pg.pg-f'); if (!f || !pf || f.closest('#fbp')) return; var c = $('#fbIr');
    if (!c) { c = D.createElement('div'); c.id = 'fbIr'; c.className = 'fb-ir'; c.innerHTML = '<div><b>Uma pergunta por vez</b><span></span></div><button type="button" class="bt"></button>'; c.lastChild.onclick = feedback; }
    var g = $('#fbTodas'); if (!g) { g = D.createElement('details'); g.id = 'fbTodas'; g.className = 'og'; g.innerHTML = '<summary><span><b>Ver todas as perguntas</b><small>Prefere responder numa página só</small></span></summary><div class="og-c"></div>'; }
    if (f.parentElement !== g.lastChild) { f.parentNode.insertBefore(c, f); c.after(g); g.lastChild.appendChild(f); }
    var n = $$(':scope > .c', f).length, r = temRascunho(), s = n + ' perguntas · leva 1 minuto', b = r ? 'Continuar' : 'Responder'; if ($('span', c).textContent !== s) $('span', c).textContent = s; if (c.lastChild.textContent !== b) c.lastChild.textContent = b;
  }
  /* depois de enviado o formulário some do app: some junto a gaveta vazia */
  function limpaFeedback() { if (D.getElementById('fbf')) return; var c = $('#fbIr'), g = $('#fbTodas'); if (c) c.remove(); if (g) { while (g.lastChild.firstChild) g.parentNode.insertBefore(g.lastChild.firstChild, g); g.remove(); } }

  /* ---------- treino salvo: o que falta hoje ---------- */
  if (typeof window.abrirResumo === 'function') { var ar0 = window.abrirResumo; window.abrirResumo = function () { var r = ar0.apply(this, arguments); try { var x = itens().find(function (i) { return !i.ok && i.k !== 'treino' && i.k !== 'agua'; }), bt = $('#rs .rs-bt'); if (x && bt) bt.insertAdjacentHTML('beforebegin', '<button type="button" class="sd-falta" data-sd="' + x.k + '"><span><small>Falta hoje</small><b>' + E(x.t) + '</b></span><em>' + E(x.a) + '</em></button>'); } catch (e) {} depoisDe(300); return r; }; }

  /* ---------- procurar uma função ---------- */
  function mapa() {
    var og = function (k) { return '#app .og[data-og="' + k + '"]'; }, T = 'tb-t', Di = 'tb-d', Ev = 'tb-e', abre = function (e) { if (e.matches('details')) e.open = true; };
    return [
      ['Treino', 'Começar o treino de hoje', 'séries carga musculação', function () { fazer('treino'); }, itens().some(function (x) { return x.k === 'treino'; })],
      ['Treino', 'Treinos da semana', 'dias agenda ver outro dia', [T, '#app .pg-t .week']], ['Treino', 'Mapa do treino', 'músculos corpo 3d', [T, '#app .pg-t .mpx']],
      ['Treino', 'Hábitos do dia', 'sono água passos rotina', [T, '#app .pg-t .hb']], ['Treino', 'Seu desafio', 'meta prêmio', [T, '#app .pg-t .dsx']], ['Treino', 'Registrar outra atividade', 'corrida esporte luta cardio caminhada', [T, '#atvC']], ['Treino', 'Entenda o seu treino', 'protocolo aquecimento intensidade rir descanso explicação', [T, og('prot-t'), abre]],
      ['Dieta', 'Marcar refeições', 'comi comida almoço jantar', function () { fazer('ref'); }, itens().some(function (x) { return x.k === 'ref'; })],
      ['Dieta', 'Água', 'beber copo litros', [Di, '#app .pg-d .agua']], ['Dieta', 'Peso e passos', 'balança pesar', [Di, '#app .pg-d .pesp']], ['Dieta', 'Refeição livre', 'fora do plano pizza', [Di, '#app .pg-d .lv']], ['Dieta', 'Comi algo fora das refeições', 'belisco lanche bebida', [Di, '#app .pg-d .av']], ['Dieta', 'Escanear um produto', 'código de barras rótulo', [Di, '#app .pg-d .bc']],
      ['Dieta', 'Lista de compras', 'mercado', [Di, '#app .sn-bl[data-sn="compras"]', abre]], ['Dieta', 'Lembretes no celular', 'avisos notificação horário', [Di, '#app .pg-d .lemb']], ['Dieta', 'Observação sobre a alimentação', 'recado fome', [Di, '#app .pg-d .dnota']], ['Dieta', 'Entenda a sua dieta', 'protocolo substituições trocas pesar alimentos hidratação', [Di, og('prot-d'), abre]],
      ['Evolução', 'Feedback da semana', 'responder perguntas como foi', function () { D.getElementById('fbf') ? feedback() : ir('tb-f'); }, true], ['Evolução', 'Fotos de progresso', 'foto corpo', ['tb-f', '#app .pg-f .ft, #app .pg-f [class^="ft"]']],
      ['Evolução', 'Peso ao longo do tempo', 'gráfico tendência', [Ev, '#app .pg-e .pg-c']], ['Evolução', 'Recordes e força', 'carga exercícios progresso', [Ev, og('forca'), abre]], ['Evolução', 'Séries por músculo', 'volume', [Ev, og('musc'), abre]], ['Evolução', 'Cardio e testes', 'frequência cardíaca zonas cooper', [Ev, og('cardio'), abre]], ['Evolução', 'Avaliação física', 'medidas gordura circunferência', [Ev, og('aval'), abre]], ['Evolução', 'Relatório dos últimos 30 dias', 'resumo', [Ev, '#app .pg-e .mes']],
      ['App', 'Falar com a equipe', 'conversa mensagem dúvida chat', function () { if (window.SL_conversaAluno) SL_conversaAluno.abrir(); }, !!window.SL_conversaAluno && !!SNAP.chat], ['App', 'Aparência, cor e texto maior', 'tema fundo letra acessibilidade claro escuro', function () { var b = D.getElementById('glbt'); if (b) b.click(); }, !!D.getElementById('glbt')], ['App', 'Novidades do app', 'novo', function () { ir('tb-n'); window.scrollTo(0, 0); }, true], ['App', 'Guia: como usar', 'ajuda manual tela inicial instalar', function () { location.href = 'guia.html'; }, true]
    ].filter(function (x) { if (typeof x[3] === 'function') return x[4]; var a = x[3][0]; return !(a === 'tb-t' && tipo() === 'nutricao') && !(a === 'tb-d' && tipo() === 'treino') && (a === Ev || $(x[3][1])); });
  }
  var limpo = function (t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  function buscar() {
    if ($('#sdBusca')) return; var M = mapa(), o = D.createElement('div'), antes = D.activeElement; o.id = 'sdBusca'; o.className = 'fbp sdb'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Procurar uma função no app');
    o.innerHTML = '<div class="fbp-t"><button type="button" class="fbp-x" aria-label="Fechar">✕</button><span>Procurar no app</span></div><input type="search" id="sdQ" placeholder="Ex.: água, recorde, lista de compras" aria-label="O que você procura" autocomplete="off" enterkeyhint="search"><div class="sdb-l"></div>';
    function lista(q) { var W = limpo(q).split(/\s+/).filter(Boolean), g = '', R = M.map(function (x, i) { return [x, i]; }).filter(function (x) { var h = limpo(x[0].slice(0, 3).join(' ')); return W.every(function (w) { return h.indexOf(w) >= 0; }); }); $('.sdb-l', o).innerHTML = R.map(function (x) { var c = x[0][0] !== g ? '<h3>' + (g = x[0][0]) + '</h3>' : ''; return c + '<button type="button" data-i="' + x[1] + '">' + E(x[0][1]) + '</button>'; }).join('') || '<p>Nada com esse nome. Tente outra palavra ou pergunte à equipe na conversa.</p>'; }
    function fecha(volta) { o.remove(); D.body.style.overflow = ''; D.removeEventListener('keydown', tc, true); if (volta && antes && antes.isConnected) antes.focus({ preventScroll: true }); }
    function tc(e) { if (e.key === 'Escape') { e.preventDefault(); fecha(true); } else if (e.key === 'Enter' && e.target.id === 'sdQ') { e.preventDefault(); var b = $('.sdb-l button', o); if (b) b.click(); } }
    D.addEventListener('keydown', tc, true); $('.fbp-x', o).onclick = function () { fecha(true); }; lista(''); $('#sdQ', o).oninput = function () { lista(this.value); };
    $('.sdb-l', o).onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var x = M[+b.dataset.i]; fecha(false); if (typeof x[3] === 'function') x[3](); else levar(x[3][0], x[3][1], x[3][2]); };
    D.body.appendChild(o); D.body.style.overflow = 'hidden'; $('#sdQ', o).focus();
  }

  var st = D.createElement('style');
  /* no treino guiado, só o exercício da vez: abertura, hábitos, desafio e ajuda voltam quando ele sai */
  st.textContent = 'body.em-foco #app #tb-t:checked~main :is(#sxHeroi,#sxFim,#filaAv:empty){display:none!important}body.em-foco #app #tb-t:checked~main .pg-t>:is(.hb,.dsx,.atv-c,.og,.bvx,.agx){display:none!important}' +
    'html.sl-org #app .sx-painel{display:none}html.sl-org #app #mgAv .mgc:has(#mgFb){display:none}html.sl-org[data-aba=treino] .sx-heroi .sx-meio{height:clamp(150px,24vh,230px)}' +
    '@media (min-width:960px){html.sl-org[data-aba] #app .sx-heroi{max-height:calc(100vh - 76px);overflow-y:auto;scrollbar-width:none}html.sl-org[data-aba=treino] .sx-heroi .sx-meio{height:clamp(110px,20vh,230px)}html.sl-org .sx-heroi .sd{margin-bottom:24px}}' +
    '.sd{border-radius:28px;padding:16px 14px 8px;margin:0 0 12px;background:var(--sx-glass,var(--card));box-shadow:inset 0 1px 0 var(--sx-edge,transparent),inset 0 0 0 1px var(--sx-edge,var(--rule)),0 30px 60px -24px rgba(0,0,0,.45);-webkit-backdrop-filter:blur(22px) saturate(1.3);backdrop-filter:blur(22px) saturate(1.3);color:var(--sx-ink,var(--ink))}' +
    '.sd-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:0 4px}.sd-h h2{margin:0;font-size:20px;font-weight:600;letter-spacing:-.02em}.sd-h span{font-size:13.5px;color:var(--sx-mut,var(--ink-2))}.sd-b{display:flex;gap:4px;margin:10px 4px 6px}.sd-b i{flex:1;height:5px;border-radius:3px;background:linear-gradient(90deg,var(--im-luz,var(--accent)) calc(var(--f)*100%),var(--sx-edge2,var(--rule)) 0)}' +
    '.sd-s{margin:4px 4px 2px;font-size:13.5px;font-weight:500;color:var(--sx-ink,var(--ink))}.sd ul{list-style:none;margin:0;padding:0}.sd li button{display:grid;grid-template-columns:26px minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;min-height:58px;padding:7px 4px;border:0;border-radius:16px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.sd li i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;box-shadow:inset 0 0 0 1.8px var(--sx-mut,var(--ink-3));color:var(--sx-cta-ink,#fff)}.sd li b{display:block;font-size:16px;font-weight:600;letter-spacing:-.01em}.sd li small{display:block;margin-top:1px;font-size:13px;line-height:1.35;color:var(--sx-mut,var(--ink-2))}' +
    '.sd li em{font-style:normal;font-size:14px;font-weight:600;padding:9px 13px;border-radius:999px;box-shadow:inset 0 0 0 1px var(--sx-edge2,var(--rule));white-space:nowrap}.sd li.px em{background:var(--sx-cta,var(--ink));color:var(--sx-cta-ink,var(--on-ink));box-shadow:none}.sd li.ok i{background:var(--sx-ink,var(--ink));box-shadow:none;color:var(--sx-sheet,var(--paper,#fff))}.sd li.ok b{font-weight:500;color:var(--sx-mut,var(--ink-2))}.sd li em.sd-ok{box-shadow:none;padding-right:6px;font-weight:500;color:var(--sx-mut,var(--ink-2))}' +
    '.sd-busca{display:block;width:100%;min-height:46px;border:0;background:none;color:var(--sx-mut,var(--ink-2));font:inherit;font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}' +
    '.sd-luz{animation:sdLuz 1.6s ease}@keyframes sdLuz{0%,60%{box-shadow:0 0 0 2px var(--im-luz,#8fa6ff)}100%{box-shadow:0 0 0 2px transparent}}@media (prefers-reduced-motion:reduce){.sd-luz{animation:none;outline:2px solid var(--im-luz,#8fa6ff)}}' +
    '.fbp{position:fixed;inset:0;z-index:400;display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top,0px) + 10px) 18px calc(env(safe-area-inset-bottom,0px) + 14px);background:var(--sx-fundo,var(--paper,#0a0d14));color:var(--sx-ink,var(--ink));overflow:hidden}html.gl:not(.gl-papel) .fbp{background:#080b13}html.gl-papel .fbp,html:not(.gl) .fbp{background:#f6f6f2}' +
    '.fbp>*{width:100%;max-width:520px;margin-left:auto;margin-right:auto}.fbp-t{display:flex;align-items:center;gap:10px;min-height:46px;font-size:15px;color:var(--sx-mut,var(--ink-2))}.fbp-x{width:46px;height:46px;margin-left:-8px;border:0;border-radius:50%;background:none;color:var(--sx-ink,var(--ink));font-size:18px;cursor:pointer}.fbp-b{flex:none;height:4px;border-radius:2px;background:var(--sx-edge2,var(--rule));overflow:hidden}.fbp-b i{display:block;height:100%;background:var(--im-luz,var(--accent));transition:width .25s}' +
    '.fbp-m{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column}#fbp #fbf{margin:auto 0!important;padding:18px 2px!important;background:none!important;box-shadow:none!important;border:0!important}#fbp #fbf>.bt,#fbp #fbf>.erro,#fbp #fbf>[hidden]{display:none!important}#fbp #fbf .vez,#fbp #fbf .vez>label.c{font-size:27px;line-height:1.18;font-weight:500;letter-spacing:-.03em;gap:16px;padding:0!important;border:0!important;background:none!important;box-shadow:none!important}#fbp #fbf .vez span{font-size:15px;line-height:1.4;letter-spacing:0;font-weight:400}#fbp #fbf .vez>label.c{margin-bottom:18px}' +
    '#fbp .esc{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}#fbp .esc button{min-height:64px;font-size:21px;border-radius:18px}#fbp .ch{display:grid;gap:8px}#fbp .ch button{min-height:56px;font-size:17px;border-radius:18px;text-align:left;padding:0 18px}#fbp :is(.esc,.ch) button.on{background:var(--sx-cta,var(--ink))!important;color:var(--sx-cta-ink,var(--on-ink))!important}#fbp .esc-l{margin-top:8px;letter-spacing:0;font-weight:400}#fbp #fbf .esc-l span{font-size:14px}#fbp input{min-height:60px;font-size:22px!important}#fbp textarea{min-height:130px;font-size:17px!important}' +
    '.fbp-e{flex:none;min-height:20px;margin-top:0;margin-bottom:6px;text-align:center;font-size:14px;color:#ff9b9b}html.gl-papel .fbp-e,html:not(.gl) .fbp-e{color:#b3261e}.fbp-n{flex:none;display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px}.fbp .bt,.fbp .ln{min-height:56px;padding:0 22px;border:0;border-radius:999px;font:inherit;font-size:17px;font-weight:600;cursor:pointer}.fbp .bt{background:var(--sx-cta,var(--ink));color:var(--sx-cta-ink,var(--on-ink))}.fbp .ln,.fbp .bt.fraco{background:none;color:var(--sx-ink,var(--ink));box-shadow:inset 0 0 0 1px var(--sx-edge2,var(--rule))}' +
    '.fbp-f{margin-top:auto;margin-bottom:auto;display:grid;gap:12px;text-align:center}.fbp-f h2{margin:8px 0 0;font-size:30px;font-weight:500;letter-spacing:-.035em;outline:none}.fbp-f p{margin:0 0 12px;font-size:16px;line-height:1.45;color:var(--sx-mut,var(--ink-2))}.fbp-c{display:grid;place-items:center;width:76px;height:76px;margin:0 auto;border-radius:50%;background:var(--sx-cta,var(--ink));color:var(--sx-cta-ink,var(--on-ink))}' +
    '.fb-ir{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 10px;padding:16px;border-radius:22px;background:var(--sx-glass,var(--card));box-shadow:inset 0 0 0 1.5px var(--im-luz,var(--accent));color:var(--sx-ink,var(--ink))}.fb-ir b{display:block;font-size:17px;font-weight:600}.fb-ir span{font-size:13.5px;color:var(--sx-mut,var(--ink-2))}html.sl-org #app .fb-ir .bt{width:auto;min-height:48px;margin:0;padding:0 20px;flex:none}' +
    '.sd-falta{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;margin:14px 0 0;padding:12px 14px;border:0;border-radius:18px;background:var(--sx-card,rgba(127,140,180,.14));box-shadow:inset 0 0 0 1.5px var(--im-luz,var(--accent));color:inherit;font:inherit;text-align:left;cursor:pointer}.sd-falta small{display:block;font-size:12.5px;opacity:.75}.sd-falta b{font-size:16px;font-weight:600}.sd-falta em{font-style:normal;font-weight:600;font-size:14px;padding:9px 14px;border-radius:999px;background:var(--sx-cta,var(--ink));color:var(--sx-cta-ink,var(--on-ink))}' +
    '#sdQ{flex:none;min-height:54px;margin-top:8px;padding:0 16px;font-size:17px;border:0;border-radius:18px;background:var(--sx-card,var(--card));box-shadow:inset 0 0 0 1px var(--sx-edge2,var(--rule));color:inherit;outline-offset:2px}.sdb-l{flex:1;min-height:0;overflow:auto;margin-top:8px}.sdb-l h3{margin:16px 2px 2px;font-size:13px;font-weight:600;color:var(--sx-mut,var(--ink-2))}.sdb-l button{display:block;width:100%;min-height:48px;padding:0 2px;border:0;border-bottom:1px solid var(--sx-edge,var(--rule));background:none;color:inherit;font:inherit;font-size:16.5px;text-align:left;cursor:pointer}.sdb-l p{color:var(--sx-mut,var(--ink-2));font-size:15px;line-height:1.45}';
  D.head.appendChild(st);
  var p0 = pintar; pintar = function () { try { p0(); abaFeedback(); limpaFeedback(); } catch (e) { console.error('seu dia', e); } };
  window.SL_DIA = { itens: itens, pintar: pintar, feedback: feedback, buscar: buscar };
  depoisDe(0);
})();
