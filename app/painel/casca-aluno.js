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
  window.IM_CENA = function () { return window.IM_CENA_FORCA || (aba() === 'evolucao' && H.classList.contains('jo-on') ? 'calmo' : CENA[aba()]) || 'calmo'; };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var SEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  /* na nova organização a abertura acompanha o dia que está sendo registrado */
  function dataAb() { try { if (document.documentElement.classList.contains('sl-org') && dataReg() !== hojeISO()) return new Date(dataReg() + 'T12:00:00'); } catch (e) {} return new Date(); }
  function outroDia() { try { return document.documentElement.classList.contains('sl-org') && dataReg() !== hojeISO() ? nomeDiaReg(dataReg()) : ''; } catch (e) { return ''; } }
  function hojeTxt() { var d = new Date(); if (document.documentElement.classList.contains('sl-org')) return d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, function (c) { return c.toUpperCase(); }); return SEM[d.getDay()] + ' · ' + d.getDate() + ' ' + MES[d.getMonth()]; }
  function snap() { try { return (typeof SNAP !== 'undefined' && SNAP) || null; } catch (e) { return null; } }
  function nome() { var s = snap(); return (s && s.nome) || ''; }
  function sessaoHoje() {
    var k = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][dataAb().getDay()];
    var h = D.querySelector('#app .sess.s-' + k + ' .head h1');
    return h ? h.textContent.trim() : '';
  }
  function txt(sel) { var e = D.querySelector(sel); return e ? e.textContent.trim() : ''; }
  function abertura() {
    var a = aba(), n = nome(), s;
    if (window.SL_TITULO) { var T = SL_TITULO(a, hojeTxt()); if (T) return T; }
    var od = outroDia(); if (od && a === 'treino') { s = sessaoHoje(); return { m: 'Hoje é ' + hojeTxt().toLowerCase(), t: 'Registrando<br><b>' + esc(od) + '.</b>' }; }
    if (a === 'treino') {
      s = sessaoHoje();
      var desc = !s || /descanso/i.test(s);
      var semPlano = false; try { semPlano = !diasDeTreino().length; } catch (e) {}
      if (semPlano) return { m: hojeTxt(), t: (n ? 'Olá, ' + esc(n) + '.' : 'Olá.') + '<br><b>Seu treino chega em breve.</b>' };
      return { m: hojeTxt(), t: (n ? 'Bom treino, ' + esc(n) + '.' : 'Bom treino.') + '<br><b>' + (desc ? 'Hoje é descanso.' : 'Hoje é ' + esc(s) + '.') + '</b>' };
    }
    if (a === 'dieta') {
      var c = consumo();
      if (c && c.al) {
        var pc = Math.round(c.m[0] / c.al[0] * 100);
        return { m: (c.hoje ? 'Hoje' : 'Dia registrado') + ' · ' + pc + '% do plano', t: '<b>' + fmt(c.m[0]) + '</b> de ' + fmt(c.al[0]) + ' kcal.<br>' + (pc >= 95 ? 'Plano do dia cumprido.' : 'O plano vem primeiro.') };
      }
      var k = txt('#app .pg-d .alvo h1');
      if (!D.querySelector('#app .pg-d article.ref') && !(parseFloat(String(k).replace(/\D+/g, '')) > 0)) return { m: 'Sua dieta', t: 'Sua dieta<br><b>chega em breve.</b>' };
      return { m: od ? 'Meta do dia registrado' : 'Hoje · meta do dia', t: (k ? '<b>' + esc(k) + '</b> no plano.' : '<b>Seu plano</b> do dia.') + '<br>Uma refeição de cada vez.' };
    }
    if (a === 'evolucao') return evoHeroi() || { m: 'Sua evolução', t: 'Cada registro<br><b>vira resultado.</b>' };
    if (a === 'feedback') return { m: 'Feedback da semana', t: 'Como foi<br><b>a sua semana?</b>' };
    if (a === 'protocolo') return { m: 'Seu plano', t: 'Seu plano.<br><b>Tudo explicado.</b>' };
    return { m: 'Novidades', t: 'O que há de novo<br><b>no seu app.</b>' };
  }
  function num(t) { var m = String(t || '').replace(',', '.').match(/-?\d+(\.\d+)?/g); return m ? m.map(Number) : []; }
  var diaK = function () { return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][dataAb().getDay()]; };
  function anel(v, n, f, a) {
    f = Math.max(0, Math.min(1, f || 0));
    return '<button type="button" class="sx-anel" data-sx="' + a + '"><svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true"><circle class="tr" cx="22" cy="22" r="18" fill="none" stroke-width="4"/><circle pathLength="1" cx="22" cy="22" r="18" fill="none" stroke="var(--im-luz)" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + f.toFixed(3) + ' 1" transform="rotate(-90 22 22)"/></svg><span><b>' + esc(v) + '</b> <small>' + esc(n) + '</small></span></button>';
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
    var h = pp.querySelector('.pp-h'), b = h && h.querySelector(':scope>b'); if (!b) return;
    var bt = D.createElement('button'); bt.type = 'button'; bt.className = 'pp-tg'; bt.setAttribute('aria-expanded', 'false');
    b.parentNode.insertBefore(bt, b); bt.appendChild(b);
    var tg = function () { var ab = pp.classList.toggle('aberto'); bt.setAttribute('aria-expanded', String(ab)); };
    bt.addEventListener('click', function (e) { e.stopPropagation(); tg(); });
    h.addEventListener('click', function (e) { if (e.target.closest('button')) return; tg(); });
  }


  /* ---------- a cena some ao rolar: o conteúdo fica limpo, como no protótipo ---------- */
  var rolF = 0;
  var largoA = window.matchMedia('(min-width: 960px)');
  /* na tela larga a abertura fica parada ao lado: a cena não apaga */
  function rolar() { var y = largoA.matches ? 0 : (window.scrollY || 0); H.style.setProperty('--sx-cena-op', Math.max(0.1, 1 - y / 520).toFixed(3)); }
  window.addEventListener('scroll', function () { if (rolF) return; rolF = requestAnimationFrame(function () { rolF = 0; rolar(); }); }, { passive: true });
  rolar();

  /* ---------- dieta: quanto já entrou do plano do dia ---------- */
  var fmt = function (n) { return Math.round(n || 0).toLocaleString('pt-BR'); };
  function consumo() {
    try {
      var d = dataReg(), e = LS.get('dieta.' + d, { feitas: {} }), t = tipoDoDia(d), Dd = (snap() || {}).dieta || {}, al = (Dd.alvo || {})[t] || null;
      var fo = foraDia(e), m = detDia(t, e).reduce(function (s, x) { return x.m ? s.map(function (v, i) { return v + (+x.m[i] || 0); }) : s; }, fo ? fo.m.slice() : [0, 0, 0, 0]);
      return { m: m, al: al && +al[0] ? al : null, hoje: d === hojeISO() };
    } catch (err) { return null; }
  }
  function macrosHeroi() {
    var c = consumo(); if (!c || !c.al) return '';
    var it = [['Proteína', 1], ['Carbo', 2], ['Gordura', 3]];
    return '<div class="sx-mac">' + it.map(function (x) { return '<div><small>' + x[0] + '</small><span><b>' + fmt(c.m[x[1]]) + '</b>/' + fmt(c.al[x[1]]) + ' g</span></div>'; }).join('') + '</div>';
  }

  /* ---------- sanfona: refeições e seções do protocolo abrem uma de cada vez ---------- */
  var memo = {};
  function chaveRef(art, i) { var ck = art.querySelector('.ck'); return ck ? ck.dataset.t + ':' + ck.dataset.j : 'r' + i; }
  function abrirRef(art, ab) { art.classList.toggle('sx-ab', ab); var t = art.querySelector('.ref-top'); if (t) t.setAttribute('aria-expanded', String(ab)); }
  function sanfonaDieta() {
    var grupos = new Map();
    D.querySelectorAll('#app .pg-d article.ref').forEach(function (art, i) {
      var top = art.querySelector('.ref-top'); if (!top) return;
      if (!art.dataset.sx) {
        art.dataset.sx = '1'; art.classList.add('sx-sf');
        top.insertAdjacentHTML('afterbegin', '<span class="sx-ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>');
        top.setAttribute('role', 'button'); top.tabIndex = 0;
        var tg = function (ev) { if (ev.target.closest('button,input,select,textarea,a,label')) return; var ab = !art.classList.contains('sx-ab'); memo[chaveRef(art, i)] = ab; abrirRef(art, ab); };
        top.addEventListener('click', tg);
        top.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tg(ev); } });
      }
      var feita = !!art.querySelector('.ck.on'); art.classList.toggle('sx-feita', feita);
      var g = art.parentElement; if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push([art, i, feita]);
    });
    grupos.forEach(function (L) {
      var prim = L.find(function (x) { return !x[2]; });
      L.forEach(function (x) { var k = chaveRef(x[0], x[1]); abrirRef(x[0], k in memo ? memo[k] : !!prim && x === prim); });
    });
  }
  /* marcar a refeição devolve a escolha ao app: a feita fecha e a próxima abre */
  D.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#app .ap-seg button')) setTimeout(abrirExercicio, 0); }, false);
  D.addEventListener('click', function (e) { var ck = e.target.closest && e.target.closest('#app .pg-d article.ref .ck'); if (ck) delete memo[ck.dataset.t + ':' + ck.dataset.j]; }, true);
  function sanfonaProt() {
    D.querySelectorAll('#app .pg-p .block').forEach(function (b, i) {
      if (b.dataset.sx) return; var h = b.querySelector(':scope>h3'); if (!h) return;
      b.dataset.sx = '1'; b.classList.add('sx-sf');
      var ab0 = i === 0; b.classList.toggle('sx-ab', ab0);
      var bt = D.createElement('button'); bt.type = 'button'; bt.className = 'sx-sfb'; bt.setAttribute('aria-expanded', String(ab0));
      while (h.firstChild) bt.appendChild(h.firstChild); h.appendChild(bt);
      bt.addEventListener('click', function () { var ab = b.classList.toggle('sx-ab'); bt.setAttribute('aria-expanded', String(ab)); });
    });
  }
  /* treino em lista: o primeiro exercício por fazer já vem aberto */
  function abrirExercicio() {
    D.querySelectorAll('#app .sess.ap-lista').forEach(function (s) {
      if (s.dataset.sxab) return; s.dataset.sxab = '1';
      if (s.querySelector('article.ex.ap-ab')) return;
      var a = s.querySelector('article.ex:not(.ap-fim):not(.feito)'); if (!a) return;
      a.classList.add('ap-ab'); var b = a.querySelector('.ap-nm'); if (b) b.setAttribute('aria-expanded', 'true');
    });
  }
  if (typeof pintarDieta === 'function') {
    var pd0 = pintarDieta;
    pintarDieta = function () { var r = pd0.apply(this, arguments); try { sanfonaDieta(); if (heroi && heroi.dataset.aba === 'dieta') agenda(); } catch (e) {} return r; };
  }


  /* ---------- feedback: a semana em pontos (treino feito em cima, dieta marcada em âmbar) ---------- */
  function semanaHeroi() {
    try {
      var tp = tipoPlano(), hoje = hojeISO(), d0 = new Date(hoje + 'T12:00:00'), dw = (d0.getDay() + 6) % 7;
      var feitos = (LS.get('feitos', []) || []).concat((snap() || {}).treinosFeitos || []);
      var L = 'STQQSSD', h = '';
      for (var i = 0; i < 7; i++) {
        var d = new Date(d0); d.setDate(d0.getDate() - dw + i);
        var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        var tr = feitos.some(function (t) { return t && t.data === iso && t.dia !== 'tst'; });
        var e = LS.get('dieta.' + iso, null), di = !!(e && e.feitas && Object.keys(e.feitas).some(function (k) { return (e.feitas[k] || []).length; }));
        var dots = (tp !== 'nutricao' ? '<i class="' + (tr ? 'on' : '') + '"></i>' : '') + (tp !== 'treino' ? '<i class="am' + (di ? ' on' : '') + '"></i>' : '');
        h += '<div class="' + (iso === hoje ? 'hj' : '') + (iso > hoje ? ' fut' : '') + '"><small>' + L[i] + '</small><b>' + d.getDate() + '</b><span>' + dots + '</span></div>';
      }
      var leg = tp === 'treino' ? 'Ponto aceso: treino feito.' : tp === 'nutricao' ? 'Ponto âmbar: dieta marcada.' : 'Ponto de cima: treino feito. Ponto âmbar: dieta marcada.';
      return '<div class="sx-sem" aria-label="Sua semana">' + h + '</div><p class="sx-sem-l">' + leg + '</p>';
    } catch (err) { return ''; }
  }


  /* ---------- treino: foco do dia e peso ao lado do atleta, como no protótipo ---------- */
  function pesoTend() {
    try {
      var hoje = hojeISO(), d0 = new Date(hoje + 'T12:00:00'), P = [];
      for (var i = 0; i < 21; i++) { var d = new Date(d0); d.setDate(d0.getDate() - i); var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); var e = LS.get('dieta.' + iso, null); if (e && +e.peso > 0) P.push([i, +e.peso]); }
      if (!P.length) return null;
      var ult = P[0], ant = P.find(function (x) { return x[0] - ult[0] >= 6; });
      return { v: ult[1], dif: ant ? ult[1] - ant[1] : null };
    } catch (err) { return null; }
  }
  function ladoTreino() {
    var c = [], sess = D.querySelector('#app .sess.s-' + diaK()), s = sessaoHoje();
    if (tipoPlano() !== 'nutricao' && sess && s && !/descanso/i.test(s)) {
      var fo = txt('#app .sess.s-' + diaK() + ' .head .foco'), st = sess.querySelectorAll('.head .stat'), info = [];
      if (st[0]) info.push([].map.call(st[0].children, function (x) { return x.textContent.trim(); }).join(' ')); if (st[2]) info.push(st[2].querySelector('.n').textContent.trim());
      if (fo || info.length) c.push('<div class="sx-k"><small>Foco</small><b>' + esc(fo || s) + '</b>' + (info.length ? '<span>' + esc(info.join(document.documentElement.classList.contains('sl-org') ? ', ' : ' · ')) + '</span>' : '') + '</div>');
    }
    var p = tipoPlano() !== 'treino' || true ? pesoTend() : null;
    if (p) c.push('<div class="sx-k"><small>Peso · tendência</small><b class="g">' + String(p.v).replace('.', ',') + (p.dif != null && Math.abs(p.dif) >= 0.05 ? ' <em>' + (p.dif > 0 ? '+' : '−') + Math.abs(p.dif).toFixed(1).replace('.', ',') + '</em>' : '') + '</b></div>');
    return c.length ? '<div class="sx-lado">' + c.join('') + '</div>' : '';
  }


  /* ---------- evolução: a abertura conta o que mudou, quando já há dados ---------- */
  function evoHeroi() {
    try {
      var hoje = hojeISO(), d0 = new Date(hoje + 'T12:00:00'), P = [];
      for (var i = 0; i < 120; i++) { var d = new Date(d0); d.setDate(d0.getDate() - i); var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); var e = LS.get('dieta.' + iso, null); if (e && +e.peso > 0) P.push([i, +e.peso]); }
      var feitos = (LS.get('feitos', []) || []).concat((snap() || {}).treinosFeitos || []), vistos = {}, nt = 0;
      feitos.forEach(function (t) { if (t && t.data && t.dia !== 'tst' && !vistos[t.data + t.dia]) { vistos[t.data + t.dia] = 1; nt++; } });
      if (P.length >= 2 && P[P.length - 1][0] - P[0][0] >= 7) {
        var dif = P[0][1] - P[P.length - 1][1], sem = Math.max(1, Math.round((P[P.length - 1][0] - P[0][0]) / 7));
        return { m: sem + (sem === 1 ? ' semana' : ' semanas'), t: '<b>' + (dif > 0 ? '+' : dif < 0 ? '−' : '') + Math.abs(dif).toFixed(1).replace('.', ',') + ' kg</b> em ' + sem + (sem === 1 ? ' semana' : ' semanas') + (nt ? ',<br>' + nt + (nt === 1 ? ' treino feito.' : ' treinos feitos.') : '.') + '<br>Isso é método.' };
      }
      if (nt) return { m: 'Sua evolução', t: '<b>' + nt + (nt === 1 ? ' treino' : ' treinos') + '</b> registrados.<br>Cada registro vira resultado.' };
    } catch (err) {}
    return null;
  }


  /* ---------- avisos: no topo só o que pede ação agora; ajuda, primeiros passos e lembretes vão para o fim da aba ---------- */
  function arrumarAjuda() {
    var main = D.querySelector('#app main.wrap'); if (!main) return;
    var fim = D.getElementById('sxFim');
    if (!fim) { fim = D.createElement('div'); fim.id = 'sxFim'; fim.className = 'sx-fim'; }
    var foot = main.querySelector(':scope>.foot');
    if (fim.parentNode !== main || (foot && fim.nextElementSibling !== foot)) main.insertBefore(fim, foot || null);
    ['gdW', 'ppAv', 'lembAv'].forEach(function (id) { var e = D.getElementById(id); if (e && e.parentNode !== fim) fim.appendChild(e); });
    var aj = main.querySelector(':scope>a.ajuda'); if (aj) fim.appendChild(aj);
    var fb = D.querySelector('#app .pg-f>form.fbf'), lc = D.querySelector('#app .pg-f>.lcal');
    if (fb && lc && fb.nextElementSibling !== lc) fb.parentNode.insertBefore(lc, fb.nextSibling);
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
    var dr0 = D.getElementById('dreg'); if (dr0 && heroi.contains(dr0)) heroi.removeChild(dr0);
    heroi.innerHTML = '<p class="sx-m">' + esc(a.m) + '</p><h1>' + a.t + '</h1>' + (ab === 'feedback' ? semanaHeroi() : (function () { var lado = ab === 'treino' ? ladoTreino() : ''; return '<div class="sx-meio-w"><div class="sx-meio' + (ab === 'treino' || ab === 'dieta' ? '' : ' curto') + (lado ? ' com-lado' : '') + '" aria-hidden="true"></div>' + lado + '</div>'; })()) + (ab === 'treino' ? painelTreino() : ab === 'dieta' ? macrosHeroi() : '');
    /* "Registrando: Hoje" fica logo acima do título, como no protótipo */
    var dr = dr0 || D.getElementById('dreg'); if (dr && dr.parentNode !== heroi) heroi.insertBefore(dr, heroi.firstChild);
    H.dataset.aba = ab;
    if (window.SL_JORNADA) { try { if (ab !== 'evolucao' || !SL_JORNADA.por(heroi)) SL_JORNADA.sai(); } catch (e) { SL_JORNADA.sai(); } }
    try { arrumarAjuda(); sanfonaDieta(); sanfonaProt(); abrirExercicio(); } catch (e) {}
    if (window.IM) window.IM.atualizar();
  }
  function topo() {
    var mk = D.querySelector('#app header.bar .mark');
    if (mk && !mk.dataset.sx) {
      mk.dataset.sx = '1'; mk.setAttribute('role', 'button'); mk.tabIndex = 0; mk.setAttribute('aria-label', (mk.textContent.trim() ? mk.textContent.trim() + ' · ' : '') + 'aparência do app');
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

  /* acessibilidade: tabelas que rolam para o lado recebem foco pelo teclado e um nome */
  function rolaveis() { D.querySelectorAll('.rl-tb:not([tabindex]),.ex-tb:not([tabindex])').forEach(function (e, i) { var h = e.previousElementSibling; while (h && !/^H[2-4]$/.test(h.tagName)) h = h.previousElementSibling; var th = e.querySelector('th'); e.tabIndex = 0; e.setAttribute('role', 'region'); e.setAttribute('aria-label', 'Tabela' + (h ? ': ' + h.textContent.trim() : th ? ': ' + th.textContent.trim() + ' (' + (i + 1) + ')' : ' ' + (i + 1)) + ', role para o lado'); }); }
  var rolA = false;
  new MutationObserver(function () { if (rolA) return; rolA = true; setTimeout(function () { rolA = false; rolaveis(); }, 150); }).observe(D.body, { childList: true, subtree: true });
})();
