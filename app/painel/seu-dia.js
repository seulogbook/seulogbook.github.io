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

  function faltamPerg() { var f = D.getElementById('fbf'), n = f ? $$(':scope > .c', f).length - (+(LS.get(RK, null) || {}).i || 0) : 0; return n > 1 ? 'Faltam ' + n + ' perguntas' : 'Falta 1 pergunta'; }
  /* ---------- o que há para fazer no dia que está sendo registrado ---------- */
  function itens() {
    var L = [], d = dataReg(), hoje = d === hojeISO(), S = SNAP || {}, k = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date(d + 'T12:00:00').getDay()], tp = tipo();
    if (tp !== 'nutricao') {
      var ss = $('#app .sess.s-' + k), go = ss && $('.go-bt', ss), h1 = ss && $('.head h1', ss), nome = h1 ? h1.textContent.trim() : '';
      if (go && nome && !/descanso/i.test(nome)) {
        var feito = (LS.get('feitos', []) || []).concat(S.treinosFeitos || []).some(function (t) { return t && t.data === d && t.dia !== 'tst'; });
        var n = ((($('.go-n', ss) || {}).textContent || '').match(/\d+/g) || []).map(Number), st = $$('.head .stat', ss), tam = st.length ? st[0].textContent.replace(/(\d)([a-z])/i, '$1 $2').trim() : '';
        L.push({ k: 'treino', ok: feito, t: nome, s: feito ? 'Treino salvo' : n[0] ? n[0] + ' de ' + n[1] + ' séries feitas' : tam + (n[1] ? ', ' + n[1] + ' séries' : ''), c: (n[0] ? 'Continuar ' : 'Começar ') + nome, v: n[0] ? n[0] + ' de ' + n[1] + ' séries' : '', a: n[0] ? 'Continuar' : 'Começar', f: n[1] ? n[0] / n[1] : 0, dia: k });
      }
    }
    var fb = hoje && cardFb(), pediu = fb && S.pedidoFb && S.pedidoFb.data && ultFbData() < S.pedidoFb.data;
    if (fb) { var x = { k: 'fb', ok: false, t: 'Feedback da semana', s: (pediu ? 'A equipe pediu, leva 1 minuto' : temRascunho() ? faltamPerg() : 'Leva 1 minuto'), c: (temRascunho() ? 'Continuar' : 'Responder') + ' o feedback', v: pediu ? 'a equipe pediu' : temRascunho() ? 'continuar' : '1 minuto', f: temRascunho() ? Math.min(0.9, (+(LS.get(RK, null) || {}).i || 0) / Math.max(1, $$(':scope > .c', D.getElementById('fbf') || D.createElement('i')).length)) : 0, a: temRascunho() ? 'Continuar' : 'Responder' }; if (pediu) L.unshift(x); else L.push(x); }
    else if (hoje && LS.get('ultFb', '') === d) L.push({ k: 'fb', ok: true, t: 'Feedback da semana', s: 'Enviado hoje' });
    if (tp !== 'treino') {
      var Dd = S.dieta || {}, t = tipoDoDia(d), R = (Dd.refs || {})[t] || [], e = LS.get('dieta.' + d, { feitas: {} }), F = (e.feitas || {})[t] || [];
      if (R.length) { var p = R.findIndex(function (r, i) { return F.indexOf(i) < 0; }), np = p >= 0 ? (typeof R[p] === 'string' ? R[p] : (R[p] || {}).n || '') : ''; L.push({ k: 'ref', ok: p < 0, t: 'Refeições', s: p < 0 ? 'Todas marcadas' : F.length + ' de ' + R.length + (np ? ', próxima: ' + np : ''), z: F.length + ' de ' + R.length + ' refeições' + (hoje ? ' hoje' : ''), c: 'Marcar ' + (np ? np.charAt(0).toLowerCase() + np.slice(1) : 'refeição'), v: F.length + ' de ' + R.length, a: 'Marcar', f: F.length / R.length }); }
      if (+Dd.agua > 0 && $('#app .agua')) { var ml = +e.agua || 0; L.push({ k: 'agua', ok: ml >= +Dd.agua, t: 'Água', s: litro(ml) + ' de ' + litro(+Dd.agua) + ' L', c: 'Somar 250 ml de água', v: litro(ml) + ' de ' + litro(+Dd.agua) + ' L', mais: '+250 ml', a: '+ 250 ml', f: ml / +Dd.agua }); }
    }
    var hb = $('#app .pg-' + (tp === 'nutricao' ? 'd' : 't') + ' .hb'); if (hb) { var tot = $$('.hb-i', hb).length, on = $$('.hb-k.on', hb).length; if (tot) L.push({ k: 'hab', ok: on >= tot, t: 'Hábitos', s: on + ' de ' + tot, c: 'Marcar os hábitos', v: on + ' de ' + tot, a: 'Marcar', f: on / tot }); }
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

  /* ---------- lista: o próximo passo em destaque e o resto em linhas finas, que acendem conforme o dia avança ---------- */
  var SETA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>', XIS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', LUPA = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg>', ultimo = '', antesF = {}, diaF = '';
  /* a abertura conta o que já aconteceu no dia; enquanto nada foi feito fica a saudação de sempre */
  var FALTA = { treino: 'Falta o treino.', fb: 'Falta o feedback.', ref: 'Faltam as refeições.', agua: 'Falta a água.', hab: 'Faltam os hábitos.' };
  function titulo(L) {
    if (!L.length || dataReg() !== hojeISO()) return ''; var r = L.filter(function (x) { return !x.ok; }), tr = L.find(function (x) { return x.k === 'treino'; });
    if (!r.length) return 'Dia completo.<br><b>Tudo registrado.</b>';
    if (tr && tr.ok) return 'Treino feito.<br><b>' + (r.length === 1 ? FALTA[r[0].k] : 'Faltam ' + ['duas', 'três', 'quatro'][r.length - 2] + ' coisas.') + '</b>';
    return r.length === 1 && L.length > 2 ? 'Quase tudo feito.<br><b>' + FALTA[r[0].k] + '</b>' : '';
  }
  window.SL_TITULO = function (a, m) { if ((a === 'dieta' ? 'tb-d' : a === 'treino' ? 'tb-t' : '') !== casa()) return null; try { var h = titulo(itens()); return h ? { m: m, t: h } : null; } catch (e) { return null; } };
  function acende(box, L) {
    if (diaF !== dataReg()) { diaF = dataReg(); antesF = {}; }
    L.forEach(function (x) { var f = x.ok ? 1 : Math.min(0.97, x.f || 0), a = antesF[x.k], l = $('[data-sd="' + x.k + '"] .sd-l u', box); antesF[x.k] = f; if (l && a != null && f > a && !parado() && l.animate) l.animate([{ transform: 'scaleX(' + a + ')', filter: 'brightness(1.8)' }, { transform: 'scaleX(' + f + ')', filter: 'none' }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' }); });
  }
  function pintar() {
    var he = $('#sxHeroi'), box = $('#seuDia'); if (!he || !SNAP) return; if (marcada() !== casa()) { if (box) box.remove(); return; }
    var L = itens(); if (!L.length) { if (box) box.remove(); return; }
    var tt = titulo(L), h1 = $('h1', he); if (tt && h1 && h1.innerHTML !== tt) h1.innerHTML = tt;
    var n = L.filter(function (x) { return x.ok; }).length, prox = L.find(function (x) { return !x.ok; }), hoje = dataReg() === hojeISO(), sq = seguidos();
    var h = (prox ? '<button type="button" class="sd-go" data-sd="' + prox.k + '"><b>' + E(prox.c) + '</b><small>' + E(prox.z || prox.s) + '</small><i aria-hidden="true">' + SETA + '</i></button>' : '') +
      '<div class="sd-h"><h2>' + (hoje ? 'Seu dia' : 'Dia ' + dataBR(dataReg()).slice(0, 5)) + '</h2><span role="status">' + n + ' de ' + L.length + '<span class="sx-vh"> feitos</span></span></div><ul>' +
      L.filter(function (x) { return x !== prox; }).map(function (x) { return '<li class="' + (x.ok ? 'ok' : '') + '"><button type="button" data-sd="' + x.k + '"' + (x.mais && !x.ok ? ' aria-label="' + E(x.t + ', ' + x.v + '. Somar 250 ml') + '"' : '') + '><b>' + E(x.t) + '</b><span>' + (x.ok ? 'Feito' : E(x.v)) + '</span>' + (x.mais && !x.ok ? '<em>' + E(x.mais) + '</em>' : SETA) + '<i class="sd-l" aria-hidden="true"><u style="transform:scaleX(' + (x.ok ? 1 : Math.min(0.97, x.f || 0)).toFixed(3) + ')"></u></i></button></li>'; }).join('') + '</ul>' +
      '<div class="sd-p">' + (sq >= 2 && hoje ? '<p>' + sq + ' dias seguidos</p>' : '') + '<button type="button" data-sd="busca">' + LUPA + 'Procurar no app</button></div>';
    if (!box) { box = D.createElement('section'); box.id = 'seuDia'; box.className = 'sd'; box.setAttribute('aria-label', 'O que fazer hoje'); ultimo = ''; }
    if (box.parentElement !== he) he.appendChild(box);
    if (h !== ultimo) { var foco = D.activeElement && D.activeElement.closest && D.activeElement.closest('#seuDia') ? D.activeElement.dataset.sd : ''; ultimo = h; box.innerHTML = h; acende(box, L); if (foco) { var f = $('[data-sd="' + foco + '"]', box); if (f) f.focus({ preventScroll: true }); } }
  }
  /* cena viva atrás das telas cheias (perguntas e busca): o app some, a luz fica */
  function cena(nomeCena, forca) { window.IM_CENA_FORCA = nomeCena || ''; if (nomeCena) window.IM_FORCA = forca; else delete window.IM_FORCA; D.body.classList.toggle('sd-cena', !!nomeCena); if (window.IM) IM.atualizar(); }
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
  var PERG = { fPeso: 'Quanto você <b>pesou hoje?</b>', sono: 'Como foi o seu sono <b>nesta semana?</b>', energia: 'Como estava a sua <b>energia nos treinos?</b>', fome: 'Quanta fome você sentiu <b>durante o dia?</b>', fDores: 'Sentiu alguma <b>dor ou desconforto?</b>', fCom: 'Quer contar mais alguma coisa <b>para a equipe?</b>' };
  function feedback() {
    var f = D.getElementById('fbf'); if (!f) return ir('tb-f'); if ($('#fbp')) return;
    var C = $$(':scope > .c', f), i = 0, lugar = D.createComment('fbf'), antes = D.activeElement, o = D.createElement('div'); if (!C.length) return ir('tb-f'); repor(C);
    /* volta exatamente na pergunta em que parou */
    if (temRascunho()) i = Math.max(0, Math.min(C.length - 1, +(LS.get(RK, null) || {}).i || 0));
    C.forEach(function (c, n) { var k = chaveDe(c, n), l = c.matches('label') ? c : $('label.c', c), nt = l && l.firstChild; if (nt && nt.nodeType === 3) { c._t = nt.nodeValue; c._q = D.createElement('strong'); c._q.className = 'fbq'; if (PERG[k]) c._q.innerHTML = PERG[k]; else c._q.textContent = nt.nodeValue.trim(); nt.nodeValue = ''; nt.after(c._q); } });
    o.id = 'fbp'; o.className = 'fbp'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Feedback da semana');
    o.innerHTML = '<div class="fbp-t"><button type="button" class="fbp-x" aria-label="Fechar e continuar depois">' + XIS + '</button><span role="status"></span></div><div class="fbp-b" aria-hidden="true"><i></i></div><div class="sx-meio" aria-hidden="true"></div><div class="fbp-m"></div><p class="fbp-e" role="alert"></p><div class="fbp-n"><button type="button" class="ln">Voltar</button><button type="button" class="bt">Próxima</button></div>';
    f.parentNode.insertBefore(lugar, f); $('.fbp-m', o).appendChild(f); D.body.appendChild(o); var ov = D.body.style.overflow; D.body.style.overflow = 'hidden'; cena('nucleo', 1);
    var bV = $('.fbp-n .ln', o), bP = $('.fbp-n .bt', o), er = $('.fbp-e', o);
    function devolver() { if (lugar.parentNode) { lugar.parentNode.insertBefore(f, lugar); lugar.remove(); } C.forEach(function (c) { c.hidden = false; c.classList.remove('vez'); if (c._t != null) { (c.matches('label') ? c : $('label.c', c)).firstChild.nodeValue = c._t; if (c._q) c._q.remove(); delete c._t; delete c._q; } }); }
    function rotulo() { var u = i === C.length - 1, v = valorDe(C[i]); bP.textContent = u ? 'Enviar feedback' : v.length ? 'Próxima' : 'Pular'; bP.classList.toggle('fraco', !u && !v.length); brilho(); }
    /* a luz da cena acompanha a nota: quanto maior, mais acesa */
    function brilho() { var g = $('.esc', C[i]), v = g ? +valorDe(C[i])[0] || 0 : 0; if (g) g.style.setProperty('--n', v); window.IM_FORCA = v ? 0.5 + v * 0.18 : 1; if (parado() && window.IM) IM.atualizar(); }
    function mostra(foca) {
      C.forEach(function (c, n) { c.hidden = n !== i; c.classList.toggle('vez', n === i); }); $('.fbp-t span', o).innerHTML = '<span class="sx-vh">Pergunta </span>' + (i + 1) + ' de ' + C.length; $('.fbp-b i', o).style.transform = 'scaleX(' + (i + 1) / C.length + ')'; if (!parado() && C[i].animate) C[i].animate([{ opacity: 0, filter: 'blur(10px)', transform: 'translateY(10px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
      bV.style.visibility = i ? '' : 'hidden'; er.textContent = ''; rotulo(); $('.fbp-m', o).scrollTop = 0;
      var a = foca && ($('.esc button,.ch button', C[i]) || $('input,textarea', C[i])); if (a) a.focus({ preventScroll: true });
    }
    function sair() { guardar(C, i); devolver(); o.remove(); cena(''); D.body.style.overflow = ov; D.removeEventListener('keydown', tecla, true); pintar(); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); else { var s = $('#seuDia [data-sd="fb"]'); if (s) s.focus({ preventScroll: true }); } }
    function enviar() {
      guardar(C); devolver(); f.requestSubmit ? f.requestSubmit() : f.querySelector('[type=submit]').click();
      if (D.getElementById('fbf')) { f = D.getElementById('fbf'); f.parentNode.insertBefore(lugar, f); $('.fbp-m', o).appendChild(f); mostra(); er.textContent = 'Responda pelo menos uma pergunta para enviar.'; return; }
      LS.set(RK, null); var on = navigator.onLine !== false, L = itens(), prox = L.find(function (x) { return !x.ok; }), fotos = SNAP.fotosOn;
      o.innerHTML = '<div class="sx-meio" aria-hidden="true"></div><div class="fbp-f"><h2 tabindex="-1">' + (on ? 'Pronto.<br><b>Feedback enviado.</b>' : 'Pronto.<br><b>Salvo no celular.</b>') + '</h2><p>' + (on ? 'A equipe usa as suas respostas para ajustar o seu plano.' : 'Ele vai sozinho para a equipe quando a internet voltar.') + '</p>' + (fotos ? '<button type="button" class="bt" data-f="fotos">Mandar fotos de progresso</button>' : '') + '<button type="button" class="' + (fotos ? 'ln' : 'bt') + '" data-f="dia">' + (prox ? 'Voltar para o seu dia' : 'Pronto') + '</button></div>'; window.IM_FORCA = 1.35; if (window.IM) IM.atualizar();
      $('h2', o).focus(); o.onclick = function (e) { var b = e.target.closest('[data-f]'); if (!b) return; o.remove(); cena(''); D.body.style.overflow = ov; D.removeEventListener('keydown', tecla, true); ir(b.dataset.f === 'fotos' ? 'tb-f' : casa()); window.scrollTo(0, 0); pintar(); };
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
    if (!c) { c = D.createElement('div'); c.id = 'fbIr'; c.className = 'fb-ir'; c.innerHTML = '<button type="button" class="sd-go"><b></b><small></small><i aria-hidden="true">' + SETA + '</i></button>'; c.firstChild.onclick = feedback; }
    var g = $('#fbTodas'); if (!g) { g = D.createElement('details'); g.id = 'fbTodas'; g.className = 'og'; g.innerHTML = '<summary><b>Responder numa página só</b><small></small></summary><div class="og-c"></div>'; }
    if (f.parentElement !== g.lastChild) { f.parentNode.insertBefore(c, f); c.after(g); g.lastChild.appendChild(f); }
    var n = $$(':scope > .c', f).length, r = temRascunho(), s = n + ' perguntas, leva 1 minuto', b = r ? 'Continuar o feedback' : 'Responder agora'; if ($('small', c).textContent !== s) $('small', c).textContent = s; if ($('b', c).textContent !== b) $('b', c).textContent = b;
  }
  /* depois de enviado o formulário some do app: some junto a gaveta vazia */
  function limpaFeedback() { if (D.getElementById('fbf')) return; var c = $('#fbIr'), g = $('#fbTodas'); if (c) c.remove(); if (g) { while (g.lastChild.firstChild) g.parentNode.insertBefore(g.lastChild.firstChild, g); g.remove(); } }

  /* ---------- treino salvo: o que falta hoje ---------- */
  if (typeof window.abrirResumo === 'function') { var ar0 = window.abrirResumo; window.abrirResumo = function () { var r = ar0.apply(this, arguments); try { var x = itens().find(function (i) { return !i.ok && i.k !== 'treino' && i.k !== 'agua'; }), bt = $('#rs .rs-bt'); if (x && bt) bt.insertAdjacentHTML('beforebegin', '<button type="button" class="sd-falta" data-sd="' + x.k + '"><small>Falta hoje</small><b>' + E(x.t) + '</b>' + SETA + '</button>'); } catch (e) {} depoisDe(300); return r; }; }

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
      ['Evolução', 'Sua meta', 'previsão objetivo quanto falta', function () { levar(Ev, '#app .pg-e .mt-al'); }, !!window.SL_METAS && !!(SNAP.metas || []).length], ['Evolução', 'Rever a jornada', 'começo agora antes depois compartilhar stories', [Ev, '#app .jo-r']], ['Evolução', 'Peso ao longo do tempo', 'gráfico tendência', [Ev, '#app .pg-e .pg-c']], ['Evolução', 'Recordes e força', 'carga exercícios progresso', [Ev, og('forca'), abre]], ['Evolução', 'Séries por músculo', 'volume', [Ev, og('musc'), abre]], ['Evolução', 'Cardio e testes', 'frequência cardíaca zonas cooper', [Ev, og('cardio'), abre]], ['Evolução', 'Avaliação física', 'medidas gordura circunferência', [Ev, og('aval'), abre]], ['Evolução', 'Relatório dos últimos 30 dias', 'resumo', [Ev, '#app .pg-e .mes']],
      ['App', 'Falar com a equipe', 'conversa mensagem dúvida chat', function () { if (window.SL_conversaAluno) SL_conversaAluno.abrir(); }, !!window.SL_conversaAluno && !!SNAP.chat], ['App', 'Aparência, cor e texto maior', 'tema fundo letra acessibilidade claro escuro', function () { var b = D.getElementById('glbt'); if (b) b.click(); }, !!D.getElementById('glbt')], ['App', 'Novidades do app', 'novo', function () { ir('tb-n'); window.scrollTo(0, 0); }, true], ['App', 'Guia: como usar', 'ajuda manual tela inicial instalar', function () { location.href = 'guia.html'; }, true]
    ].filter(function (x) { if (typeof x[3] === 'function') return x[4]; var a = x[3][0]; return !(a === 'tb-t' && tipo() === 'nutricao') && !(a === 'tb-d' && tipo() === 'treino') && (a === Ev || $(x[3][1])); });
  }
  var limpo = function (t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  function buscar() {
    if ($('#sdBusca')) return; var M = mapa(), o = D.createElement('div'), antes = D.activeElement; o.id = 'sdBusca'; o.className = 'fbp sdb'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Procurar uma função no app');
    o.innerHTML = '<div class="fbp-t"><button type="button" class="fbp-x" aria-label="Fechar">' + XIS + '</button><span>Procurar no app</span></div><input type="search" id="sdQ" placeholder="O que você procura?" aria-label="O que você procura" autocomplete="off" enterkeyhint="search"><div class="sdb-l"></div>';
    function lista(q) { var W = limpo(q).split(/\s+/).filter(Boolean), g = '', R = M.map(function (x, i) { return [x, i]; }).filter(function (x) { var h = limpo(x[0].slice(0, 3).join(' ')); return W.every(function (w) { return h.indexOf(w) >= 0; }); }); $('.sdb-l', o).innerHTML = R.map(function (x) { var c = x[0][0] !== g ? '<h3>' + (g = x[0][0]) + '</h3>' : ''; return c + '<button type="button" data-i="' + x[1] + '">' + E(x[0][1]) + SETA + '</button>'; }).join('') || '<p>Nada com esse nome. Tente outra palavra ou pergunte à equipe na conversa.</p>'; }
    function fecha(volta) { o.remove(); cena(''); D.body.style.overflow = ''; D.removeEventListener('keydown', tc, true); if (volta && antes && antes.isConnected) antes.focus({ preventScroll: true }); }
    function tc(e) { if (e.key === 'Escape') { e.preventDefault(); fecha(true); } else if (e.key === 'Enter' && e.target.id === 'sdQ') { e.preventDefault(); var b = $('.sdb-l button', o); if (b) b.click(); } }
    D.addEventListener('keydown', tc, true); $('.fbp-x', o).onclick = function () { fecha(true); }; lista(''); $('#sdQ', o).oninput = function () { lista(this.value); };
    $('.sdb-l', o).onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var x = M[+b.dataset.i]; fecha(false); if (typeof x[3] === 'function') x[3](); else levar(x[3][0], x[3][1], x[3][2]); };
    D.body.appendChild(o); D.body.style.overflow = 'hidden'; cena('calmo', 0.8); $('#sdQ', o).focus();
  }

  var st = D.createElement('style');
  /* no treino guiado, só o exercício da vez: abertura, hábitos, desafio e ajuda voltam quando ele sai */
  st.textContent = 'body.em-foco #app #tb-t:checked~main :is(#sxHeroi,#sxFim,#filaAv:empty){display:none!important}body.em-foco #app #tb-t:checked~main .pg-t>:is(.hb,.dsx,.atv-c,.og,.bvx,.agx){display:none!important}' +
    'html.sl-org #app .sx-painel{display:none}html.sl-org #app #mgAv .mgc:has(#mgFb){display:none}html.sl-org[data-aba=treino] .sx-heroi .sx-meio{height:clamp(160px,25vh,240px);margin-top:18px;margin-bottom:14px}' +
    '@media (min-width:960px){html.sl-org.sxa[data-aba=treino] #app #sxHeroi .sx-meio{height:clamp(132px,calc(100vh - 740px),300px);margin-top:10px;margin-bottom:8px}html.sl-org.sxa .sx-lado{top:0}}' +
    /* abertura mais limpa: a data em letra comum e o foco do treino sem caixa, só um traço de luz em cima */
    'html.sl-org.sxa .sx-heroi .sx-m{font-family:inherit;font-size:14.5px;letter-spacing:0;text-transform:none;color:var(--sx-mut)}html.sl-org.sxa .sx-lado{top:22px;gap:18px}html.sl-org.sxa .sx-k{padding:12px 0 0;border-radius:0;background:linear-gradient(90deg,var(--im-luz,var(--accent)) 26px,var(--sx-edge) 26px) 0 0/100% 1px no-repeat;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}html.sl-org.sxa .sx-k small{font-family:inherit;font-size:13px;letter-spacing:0;text-transform:none;margin-bottom:4px}html.sl-org.sxa .sx-k b{font-size:17px;letter-spacing:-.02em}html.sl-org.sxa .sx-k b.g{font-size:26px}html.sl-org.sxa .sx-k span{font-size:13px}' +
    '.sd{margin:0 0 18px;color:var(--sx-ink,var(--ink))}html.gl:not(.cn-luz) .sd{padding:16px 18px 6px;border-radius:30px;background:var(--sx-glass);box-shadow:inset 0 1px 0 var(--sx-edge2),inset 0 0 0 1px var(--sx-edge);-webkit-backdrop-filter:blur(26px) saturate(1.3);backdrop-filter:blur(26px) saturate(1.3)}' +
    '.sd-go{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 46px;column-gap:14px;align-items:center;width:100%;min-height:72px;padding:12px 13px 12px 26px;border:0;border-radius:36px;background:var(--sx-cta,var(--ink));color:var(--sx-cta-ink,var(--on-ink));font:inherit;text-align:left;cursor:pointer;box-shadow:0 18px 50px -18px rgba(var(--im-luz-rgb,143,166,255),.55);transition:transform .16s cubic-bezier(.16,1,.3,1)}.sd-go:active{transform:scale(.985)}.sd-go b{grid-column:1;font-size:19px;font-weight:600;line-height:1.15;letter-spacing:-.03em}.sd-go small{grid-column:1;margin-top:2px;font-size:14px;line-height:1.3;opacity:.74}.sd-go i{grid-column:2;grid-row:1/3;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:var(--sx-cta-ink,var(--on-ink));color:var(--sx-cta,var(--ink))}' +
    '.sd-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:26px 0 2px}.sd-h h2{margin:0;font-size:15px;font-weight:600;letter-spacing:-.01em}.sd-h>span{font-size:15px;font-variant-numeric:tabular-nums;color:var(--sx-mut,var(--ink-2))}.sd>.sd-h:first-child{margin-top:4px}' +
    '.sd ul{list-style:none;margin:0;padding:0}.sd li button{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;width:100%;min-height:62px;padding:12px 0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.sd li b{flex:1 1 auto;font-size:20px;font-weight:400;letter-spacing:-.03em}.sd li span{font-size:15px;font-variant-numeric:tabular-nums;color:var(--sx-mut,var(--ink-2))}.sd li svg{flex:none;margin-right:-4px;color:var(--sx-mut,var(--ink-2))}.sd li em{font-style:normal;font-size:15px;font-weight:600;color:var(--im-luz,var(--accent))}.sd li.ok b{color:var(--sx-mut,var(--ink-2))}.sd li.ok svg{display:none}' +
    '.sd-l{position:absolute;left:0;right:0;bottom:0;height:1px;background:var(--sx-edge2,var(--rule))}.sd-l u{position:absolute;left:0;right:0;bottom:0;height:2px;transform-origin:0 50%;background:linear-gradient(90deg,rgba(var(--im-luz-rgb,143,166,255),.35),var(--im-luz,var(--accent)))}' +
    '.sd-p{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 16px;min-height:60px}.sd-p p{margin:0;font-size:14.5px;color:var(--sx-mut,var(--ink-2))}.sd-p button{display:flex;align-items:center;gap:8px;min-height:48px;margin-left:auto;padding:0;border:0;background:none;color:var(--sx-mut,var(--ink-2));font:inherit;font-size:14.5px;cursor:pointer}.sd-p button:only-child{margin-left:0}' +
    '.sd-luz{animation:sdLuz 1.6s ease}@keyframes sdLuz{0%,60%{box-shadow:0 0 0 2px var(--im-luz,#8fa6ff)}100%{box-shadow:0 0 0 2px transparent}}@media (prefers-reduced-motion:reduce){.sd-luz{animation:none;outline:2px solid var(--im-luz,#8fa6ff)}}' +
    /* telas cheias: o app some e a cena viva fica atrás */
    'body.sd-cena>:not(#glbg,#imFundo,.fbp,script,style){visibility:hidden!important}.fbp{position:fixed;inset:0;z-index:400;display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top,0px) + 10px) 24px calc(env(safe-area-inset-bottom,0px) + 18px);color:var(--sx-ink,var(--ink));overflow:hidden}html:not(.im) .fbp{background:var(--paper,#f6f6f2)}html.gl:not(.cn-luz) .fbp{background:linear-gradient(rgba(6,8,13,.6),rgba(6,8,13,.2) 14%,rgba(6,8,13,.2) 34%,rgba(6,8,13,.88) 58%)}html.gl:not(.cn-luz) .fbp.sdb{background:rgba(6,8,13,.86)}html.gl-papel:not(.cn-luz) .fbp.sdb{background:rgba(246,246,242,.93)}html.gl-papel:not(.cn-luz) .fbp:not(.sdb){background:linear-gradient(rgba(246,246,242,.7),rgba(246,246,242,.25) 14%,rgba(246,246,242,.25) 34%,rgba(246,246,242,.95) 58%)}' +
    '.fbp>*{width:100%;max-width:540px;margin-left:auto;margin-right:auto}.fbp-t{flex:none;display:flex;align-items:center;justify-content:space-between;min-height:48px;font-size:15px;font-variant-numeric:tabular-nums;color:var(--sx-mut,var(--ink-2))}.fbp-x{display:grid;place-items:center;width:48px;height:48px;margin-left:-13px;border:0;border-radius:50%;background:none;color:var(--sx-ink,var(--ink));cursor:pointer}.fbp-b{flex:none;position:relative;height:1px;background:var(--sx-edge2,var(--rule))}.fbp-b i{position:absolute;inset:-1px 0 0;height:2px;transform-origin:0 50%;background:linear-gradient(90deg,rgba(var(--im-luz-rgb,143,166,255),.35),var(--im-luz,var(--accent)));transition:transform .5s cubic-bezier(.16,1,.3,1)}' +
    '.fbp .sx-meio{flex:1 1 0;min-height:0;height:auto;margin-top:6px;margin-bottom:0}.fbp-m{flex:0 1 auto;min-height:0;overflow:auto;scrollbar-width:none}.fbp-m::-webkit-scrollbar{display:none}#fbp #fbf{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border-radius:0!important;margin:0!important;padding:10px 0 22px!important;background:none!important;box-shadow:none!important;border:0!important}#fbp #fbf>.bt,#fbp #fbf>.erro,#fbp #fbf>[hidden]{display:none!important}#fbp #fbf .vez,#fbp #fbf .vez>label.c{display:block;padding:0!important;border:0!important;background:none!important;box-shadow:none!important}' +
    '.fbq{display:block;font-size:clamp(30px,8.6vw,40px);line-height:1.06;font-weight:300;letter-spacing:-.045em;text-wrap:balance;margin-bottom:18px}.fbq b{font-weight:600}#fbp #fbf .vez span{display:block;margin:-6px 0 14px;font-size:15.5px;line-height:1.45;letter-spacing:0;font-weight:400;color:var(--sx-mut,var(--ink-2))}' +
    /* nota de 1 a 5: números grandes sobre um traço que acende até a escolha */
    '#fbp .esc{--n:0;position:relative;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0;margin:8px 0 0}#fbp .esc::before,#fbp .esc::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:var(--sx-edge2,var(--rule))}#fbp .esc::after{height:2px;transform:scaleX(calc(var(--n)*.2));transform-origin:0 50%;background:linear-gradient(90deg,rgba(var(--im-luz-rgb,143,166,255),.3),var(--im-luz,var(--accent)));transition:transform .5s cubic-bezier(.16,1,.3,1)}#fbp .esc button{min-height:88px;padding:0;border:0!important;border-radius:0;background:none!important;box-shadow:none!important;color:var(--sx-ink,var(--ink))!important;font-family:inherit;font-size:40px;font-weight:200;letter-spacing:-.04em;font-variant-numeric:tabular-nums;transition:font-weight .3s,opacity .3s}#fbp .esc button.on{font-weight:600;color:var(--im-luz,var(--accent))!important}#fbp .esc:has(.on) button:not(.on){opacity:.62}#fbp .esc-l{display:flex;justify-content:space-between;margin-top:12px}#fbp #fbf .esc-l span{margin:0;font-size:14.5px}' +
    '#fbp .ch{display:block;border-top:1px solid var(--sx-edge2,var(--rule))}#fbp .ch button{position:relative;display:block;width:100%;min-height:62px;padding:10px 34px 10px 0;border:0!important;border-bottom:1px solid var(--sx-edge2,var(--rule))!important;border-radius:0;background:none!important;box-shadow:none!important;color:var(--sx-ink,var(--ink))!important;font-family:inherit;font-size:20px;font-weight:400;letter-spacing:-.03em;text-align:left}#fbp .ch button.on{font-weight:600;border-bottom-color:var(--im-luz,var(--accent))!important}#fbp .ch button.on::after{content:"";position:absolute;right:6px;top:50%;width:7px;height:14px;margin-top:-10px;border:solid var(--im-luz,var(--accent));border-width:0 2px 2px 0;transform:rotate(42deg)}' +
    '#fbp :is(input,textarea){width:100%;padding:0 0 10px!important;border:0!important;border-bottom:1px solid var(--sx-edge2,var(--rule))!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:inherit!important;font-family:inherit;letter-spacing:-.03em}#fbp input{min-height:72px;font-size:44px!important;font-weight:200}#fbp textarea{min-height:120px;font-size:20px!important;line-height:1.4}#fbp :is(input,textarea):focus{outline:none!important;border-bottom-color:var(--im-luz,var(--accent))!important;box-shadow:0 1px 0 var(--im-luz,var(--accent))!important}' +
    '.fbp-e{flex:none;min-height:20px;margin-top:0;margin-bottom:6px;font-size:14.5px;color:#ff9b9b}html.gl-papel .fbp-e,html:not(.gl) .fbp-e{color:#b3261e}.fbp-n{flex:none;display:flex;justify-content:space-between;gap:12px}.fbp .bt,.fbp .ln{width:auto;min-height:58px;padding:0 30px;border:0;border-radius:999px;font:inherit;font-size:17px;font-weight:600;letter-spacing:-.02em;cursor:pointer}.fbp .bt{background:var(--sx-cta,var(--ink));color:var(--sx-cta-ink,var(--on-ink))}.fbp .ln,.fbp .bt.fraco{padding:0;background:none;color:var(--sx-ink,var(--ink));box-shadow:none;font-weight:500}.fbp-n .bt{margin-left:auto}.fbp :is(.ln,.bt.fraco){min-width:72px}.fbp-n .ln{text-align:left}.fbp-n .bt.fraco{text-align:right;justify-content:flex-end}html.sl-org #app .bvx{border:0;padding:16px 0 18px;border-radius:0;background:linear-gradient(90deg,var(--im-luz,var(--accent)) 26px,var(--sx-edge,var(--rule)) 26px) 0 0/100% 1px no-repeat;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}' +
    '.fbp-f{flex:none;display:grid;gap:12px}.fbp-f h2{margin:0;font-size:clamp(34px,9.6vw,46px);line-height:1.03;font-weight:300;letter-spacing:-.045em;outline:none}.fbp-f h2 b{font-weight:600}.fbp-f p{margin:0 0 18px;max-width:34ch;font-size:17px;line-height:1.45;color:var(--sx-mut,var(--ink-2))}.fbp-f .ln{padding:0 30px;text-align:center}' +
    '.fb-ir{margin:0 0 14px}.sd-falta{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;width:100%;margin:22px 0 0;padding:14px 0;border:0;border-top:1px solid rgba(127,140,180,.4);border-bottom:1px solid rgba(127,140,180,.4);border-radius:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.sd-falta small{grid-column:1;font-size:14px;opacity:.74}.sd-falta b{grid-column:1;font-size:20px;font-weight:500;letter-spacing:-.03em}.sd-falta svg{grid-column:2;grid-row:1/3}' +
    '#sdQ{flex:none;min-height:68px;padding:0;border:0;border-bottom:1px solid var(--sx-edge2,var(--rule));border-radius:0;background:none;color:inherit;font-family:inherit;font-size:28px;font-weight:300;letter-spacing:-.04em;-webkit-appearance:none;appearance:none}#sdQ:focus{outline:none;border-bottom-color:var(--im-luz,var(--accent));box-shadow:0 1px 0 var(--im-luz,var(--accent))}#sdQ::placeholder{color:var(--sx-mut,var(--ink-2));opacity:1}.sdb-l{flex:1;min-height:0;overflow:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(#000 calc(100% - 50px),transparent);mask-image:linear-gradient(#000 calc(100% - 50px),transparent);padding-bottom:50px}.sdb-l h3{margin:28px 0 2px;font-size:14.5px;font-weight:600;color:var(--im-luz,var(--accent))}.sdb-l button{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:54px;padding:8px 0;border:0;border-bottom:1px solid var(--sx-edge,var(--rule));background:none;color:inherit;font:inherit;font-size:18px;letter-spacing:-.02em;text-align:left;cursor:pointer}.sdb-l button svg{flex:none;color:var(--sx-mut,var(--ink-2))}.sdb-l p{color:var(--sx-mut,var(--ink-2));font-size:16px;line-height:1.45}' +
    '.fbp :is(button):focus-visible,.sd button:focus-visible,.sd-falta:focus-visible{outline:2px solid var(--im-luz,var(--accent));outline-offset:3px}@media (max-height:640px){.fbp .sx-meio{flex-basis:0}.fbq{font-size:28px;margin-bottom:12px}#fbp .esc button{min-height:68px;font-size:32px}}@media (prefers-reduced-motion:reduce){.fbp *,.sd-go{transition:none!important}}';
  D.head.appendChild(st);
  var p0 = pintar; pintar = function () { try { p0(); abaFeedback(); limpaFeedback(); } catch (e) { console.error('seu dia', e); } };
  window.SL_DIA = { itens: itens, pintar: pintar, feedback: feedback, buscar: buscar };
  depoisDe(0);
})();
