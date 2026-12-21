/* Seu Logbook · casca do app do aluno no desenho do protótipo "Imersivo".
   O app antigo continua fazendo tudo; a casca põe no topo de cada aba a abertura do protótipo
   (rótulo em mono, título leve com a parte importante em negrito, espaço aberto com a cena)
   e escolhe a cena de cada aba: atleta no Treino, núcleo na Dieta, trilha na Evolução. */
(function () {
  'use strict';
  var D = document, H = D.documentElement;
  H.classList.add('sxa');
  var ABA = { 'tb-t': 'treino', 'tb-d': 'dieta', 'tb-e': 'evolucao', 'tb-f': 'feedback', 'tb-p': 'protocolo', 'tb-n': 'novidades' };
  var CENA = { treino: 'atleta', dieta: 'nucleo', evolucao: 'trilha', feedback: 'calmo', protocolo: 'calmo', novidades: 'calmo' };
  function aba() { var r = D.querySelector('#app input[name="tab"]:checked'); return (r && ABA[r.id]) || 'treino'; }
  window.IM_CENA = function () { return CENA[aba()] || 'calmo'; };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var SEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function hojeTxt() { var d = new Date(); return SEM[d.getDay()] + ' · ' + d.getDate() + ' ' + MES[d.getMonth()]; }
  function snap() { try { return (typeof SNAP !== 'undefined' && SNAP) || null; } catch (e) { return null; } }
  function nome() { var s = snap(); return (s && s.nome) || ''; }
  function sessaoHoje() {
    var k = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date().getDay()];
    var h = D.querySelector('#app .sess.s-' + k + ' .head h1');
    return h ? h.textContent.trim() : '';
  }
  function txt(sel) { var e = D.querySelector(sel); return e ? e.textContent.trim() : ''; }
  function abertura() {
    var a = aba(), n = nome(), s;
    if (a === 'treino') {
      s = sessaoHoje();
      var desc = !s || /descanso/i.test(s);
      return { m: hojeTxt(), t: (n ? 'Bom treino, ' + esc(n) + '.' : 'Bom treino.') + '<br><b>' + (desc ? 'Hoje é descanso.' : 'Hoje é ' + esc(s) + '.') + '</b>' };
    }
    if (a === 'dieta') {
      var k = txt('#app .pg-d .alvo h1');
      return { m: 'Hoje · meta do dia', t: (k ? '<b>' + esc(k) + '</b> no plano.' : '<b>Seu plano</b> do dia.') + '<br>Uma refeição de cada vez.' };
    }
    if (a === 'evolucao') return { m: 'Sua evolução', t: 'Cada registro<br><b>vira resultado.</b>' };
    if (a === 'feedback') return { m: 'Feedback da semana', t: 'Como foi<br><b>a sua semana?</b>' };
    if (a === 'protocolo') return { m: 'Seu plano', t: 'Seu plano.<br><b>Tudo explicado.</b>' };
    return { m: 'Novidades', t: 'O que há de novo<br><b>no seu app.</b>' };
  }
  var heroi = null;
  function pintar() {
    var main = D.querySelector('#app main.wrap'); if (!main) return;
    if (!heroi || !main.contains(heroi)) {
      heroi = D.createElement('section'); heroi.id = 'sxHeroi'; heroi.className = 'sx-heroi';
      main.insertBefore(heroi, main.firstChild);
    }
    var a = abertura(), ab = aba();
    heroi.dataset.aba = ab;
    heroi.innerHTML = '<p class="sx-m">' + esc(a.m) + '</p><h1>' + a.t + '</h1><div class="sx-meio' + (ab === 'treino' || ab === 'dieta' ? '' : ' curto') + '" aria-hidden="true"></div>';
    /* "Registrando: Hoje" fica logo acima do título, como no protótipo */
    var dr = D.getElementById('dreg'); if (dr && dr.parentNode !== heroi) heroi.insertBefore(dr, heroi.firstChild);
    H.dataset.aba = ab;
    if (window.IM) window.IM.atualizar();
  }
  function topo() {
    var mk = D.querySelector('#app header.bar .mark');
    if (mk && !mk.dataset.sx) {
      mk.dataset.sx = '1'; mk.setAttribute('role', 'button'); mk.tabIndex = 0; mk.setAttribute('aria-label', 'Aparência do app: fundo e cor');
      var abre = function () { var b = D.getElementById('glbt'); if (b) b.click(); };
      mk.addEventListener('click', abre); mk.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abre(); } });
    }
  }
  var agendado = false;
  function agenda() { if (agendado) return; agendado = true; requestAnimationFrame(function () { agendado = false; topo(); pintar(); }); }
  D.addEventListener('change', function (e) { if (e.target && e.target.name === 'tab') agenda(); }, true);
  var app = D.getElementById('app');
  if (app) new MutationObserver(function (m) {
    /* o app redesenha o #app inteiro ao entrar e ao atualizar; a abertura volta a ser posta */
    if (!heroi || !app.contains(heroi)) agenda();
  }).observe(app, { childList: true });
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', agenda); else agenda();
})();
