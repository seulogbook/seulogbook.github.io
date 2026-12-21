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
  function num(t) { var m = String(t || '').replace(',', '.').match(/-?\d+(\.\d+)?/g); return m ? m.map(Number) : []; }
  var diaK = function () { return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date().getDay()]; };
  function anel(v, n, f, a) {
    f = Math.max(0, Math.min(1, f || 0));
    return '<button type="button" class="sx-anel" data-sx="' + a + '" aria-label="' + esc(v + ' ' + n) + '"><svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true"><circle class="tr" cx="22" cy="22" r="18" fill="none" stroke-width="4"/><circle pathLength="1" cx="22" cy="22" r="18" fill="none" stroke="var(--im-luz)" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + f.toFixed(3) + ' 1" transform="rotate(-90 22 22)"/></svg><span><b>' + esc(v) + '</b><small>' + esc(n) + '</small></span></button>';
  }
  function tipoPlano() { var s = snap(); return (s && s.tipoPlano) || 'completa'; }
  function painelTreino() {
    var tp = tipoPlano(), sess = D.querySelector('#app .sess.s-' + diaK()), go = sess && sess.querySelector('.go-bt'), gn = sess && sess.querySelector('.go-n');
    var se = num(gn && gn.textContent), rf = num(txt('#app .pg-d .dhoje b')), ag = num(txt('#app .pg-d .agua .ag-v')), am = num(txt('#app .pg-d .agua .ag-m'));
    var an = [];
    if (tp !== 'nutricao' && go) an.push(anel((se[0] || 0) + '/' + (se[1] || 0), 'séries', se[1] ? se[0] / se[1] : 0, 'series'));
    if (tp !== 'treino' && rf.length) an.push(anel((rf[0] || 0) + '/' + (rf[1] || 0), 'refeições', rf[1] ? rf[0] / rf[1] : 0, 'refeicoes'));
    if (tp !== 'treino' && ag.length) an.push(anel(String(ag[0]).replace('.', ',') + ' L', 'água' + (am[0] ? ' · meta ' + String(am[0]).replace('.', ',') : ''), am[0] ? ag[0] / am[0] : 0, 'agua'));
    var cta = '';
    if (tp !== 'nutricao') {
      var s = sessaoHoje();
      if (go && s && !/descanso/i.test(s)) cta = '<button type="button" class="sx-cta" data-sx="treinar">' + esc((go.textContent || 'Começar treino').trim().replace(/\s+/g, ' ')) + ' · ' + esc(s) + '<span aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></span></button>';
      else cta = '<button type="button" class="sx-cta lin" data-sx="semana">Ver a semana de treinos</button>';
    }
    if (!an.length && !cta) return '';
    return '<div class="sx-painel">' + (an.length ? '<div class="sx-aneis">' + an.join('') + '</div>' : '') + cta + '</div>';
  }
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#sxHeroi [data-sx]'); if (!b) { if (heroi) clearTimeout(heroi._t), heroi && (heroi._t = setTimeout(atualizarPainel, 350)); return; }
    var k = b.dataset.sx;
    if (k === 'treinar' || k === 'series' || k === 'semana') {
      var r = D.getElementById('d-' + diaK()); if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
      var sess = D.querySelector('#app .sess.s-' + diaK());
      if (k === 'treinar') { var go = sess && sess.querySelector('.go-bt'); if (go) go.click(); }
      else { var w = D.querySelector('#app .pg-t .week'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    } else if (k === 'refeicoes' || k === 'agua') {
      var t = D.getElementById('tb-d'); if (t) { t.checked = true; t.dispatchEvent(new Event('change', { bubbles: true })); window.scrollTo(0, 0); }
    }
  });
  function atualizarPainel() {
    if (!heroi || heroi.dataset.aba !== 'treino') return;
    var p = heroi.querySelector('.sx-painel'), h = painelTreino();
    if (p) { if (h) p.outerHTML = h; else p.remove(); } else if (h) heroi.insertAdjacentHTML('beforeend', h);
  }
  /* formato do plano do profissional: Só treino esconde a Dieta; Só nutrição esconde o Treino */
  function aplicarPlano() {
    var tp = tipoPlano();
    H.dataset.plano = tp;
    var esconde = tp === 'treino' ? ['tb-d'] : tp === 'nutricao' ? ['tb-t'] : [];
    ['tb-t', 'tb-d'].forEach(function (id) { var l = D.querySelector('#app .tabbar label[for="' + id + '"]'); if (l) l.hidden = esconde.indexOf(id) >= 0; });
    var at = D.querySelector('#app input[name="tab"]:checked');
    if (at && esconde.indexOf(at.id) >= 0) { var alt = D.getElementById(tp === 'treino' ? 'tb-t' : 'tb-d'); if (alt) { alt.checked = true; alt.dispatchEvent(new Event('change', { bubbles: true })); } }
  }
  /* Primeiros passos: começa recolhido numa linha; toque para abrir */
  function passos() {
    var pp = D.querySelector('#ppAv .pp'); if (!pp || pp.dataset.sx) return;
    pp.dataset.sx = '1';
    var h = pp.querySelector('.pp-h');
    if (h) { h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-expanded', 'false');
      var tg = function (e) { if (e.target.closest('#ppX')) return; var ab = pp.classList.toggle('aberto'); h.setAttribute('aria-expanded', String(ab)); };
      h.addEventListener('click', tg); h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(e); } }); }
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
    heroi.innerHTML = '<p class="sx-m">' + esc(a.m) + '</p><h1>' + a.t + '</h1><div class="sx-meio' + (ab === 'treino' || ab === 'dieta' ? '' : ' curto') + '" aria-hidden="true"></div>' + (ab === 'treino' ? painelTreino() : '');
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
  var agenda = function () { if (agendado) return; agendado = true; requestAnimationFrame(function () { agendado = false; topo(); aplicarPlano(); passos(); pintar(); }); };
  D.addEventListener('change', function (e) { if (e.target && e.target.name === 'tab') agenda(); }, true);
  var app = D.getElementById('app');
  if (app) new MutationObserver(function (m) {
    /* o app redesenha o #app inteiro ao entrar e ao atualizar; a abertura volta a ser posta */
    if (!heroi || !app.contains(heroi)) agenda();
  }).observe(app, { childList: true });
  /* prévia do painel: aviso discreto e a aba pedida pelo profissional */
  if (window.__PREVIA) {
    H.classList.add('sxa-previa');
    var abaIni = (new URLSearchParams(location.hash.slice(1))).get('aba'), feita = false;
    var abrirAba = function () { if (feita || !abaIni) return; var r = D.getElementById('tb-' + abaIni); if (r) { feita = true; r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } };
    var faixaPrevia = function () { if (D.getElementById('sxPrevia')) return; var f = D.createElement('div'); f.id = 'sxPrevia'; f.setAttribute('role', 'status'); f.textContent = 'Prévia do aluno · nada aqui é salvo'; D.body.appendChild(f); };
    var ag0 = agenda; agenda = function () { ag0(); setTimeout(function () { abrirAba(); faixaPrevia(); }, 30); };
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', agenda); else agenda();
})();
