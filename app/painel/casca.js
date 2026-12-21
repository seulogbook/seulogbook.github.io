/* Seu Logbook · casca do painel no desenho do protótipo "Imersivo".
   O app antigo continua fazendo tudo (dados, botões, folhas, sincronização); a casca troca a montagem:
   - topo em pílula com a marca (abre Aparência), o status de salvamento e o botão da tela;
   - barra de baixo com ícones: Hoje, Alunos, Financeiro, Biblioteca (Padrões, Exercícios, Alimentos) e Mais;
   - telas remontadas depois que o app antigo desenha (os elementos são movidos, não recriados,
     então cada botão continua com a mesma função). */
(function () {
  'use strict';
  if (!window.SL || typeof ACT === 'undefined') return;
  var D = document, H = D.documentElement;
  var IC = {
    hoje: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    alunos: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.8-3.5 3.2-5.5 6-5.5s5.2 2 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6c2.4.3 4 2 4.5 5"/>',
    financeiro: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.5h18M7 15h4"/>',
    biblioteca: '<path d="M5 4h4v16H5zM10 4h4v16h-4zM15.5 5l3.6-1 3 15.4-3.6 1z"/>',
    mais: '<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>'
  };
  var ABAS = [['hoje', 'Hoje'], ['alunos', 'Alunos'], ['financeiro', 'Financeiro'], ['biblioteca', 'Biblioteca'], ['mais', 'Mais']];
  var BIB = [['modelos', 'Padrões'], ['exercicios', 'Exercícios'], ['alimentos', 'Alimentos']];
  var ultimaBib = 'modelos';
  try { ultimaBib = localStorage.getItem('sl.bib') || 'modelos'; } catch (e) {}
  var esc2 = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  H.classList.add('sx');

  /* ---------- topo ---------- */
  var topo = D.createElement('div'); topo.id = 'sxTopo';
  topo.innerHTML = '<div class="in"><button class="sx-pilula" type="button" id="sxMarca" aria-label="Aparência do app: cenário e cores"><i class="mg" aria-hidden="true"></i><span></span></button></div>';
  D.body.appendChild(topo);
  var inTopo = topo.firstChild;
  function marca() { var p = SL.prof || {}; var n = ''; try { n = (typeof marcaNome === 'function' && marcaNome()) || ''; } catch (e) {} return p.marca || n || p.nome || 'Seu Logbook'; }
  function pintaMarca() { var s = D.querySelector('#sxMarca span'); if (s) s.textContent = marca(); }
  ['saveSt', 'barAct'].forEach(function (id) { var el = D.getElementById(id); if (el) inTopo.appendChild(el); });
  D.getElementById('sxMarca').onclick = function () { var b = D.getElementById('glbt'); if (b) b.click(); };

  /* ---------- barra de baixo ---------- */
  var abas = D.createElement('nav'); abas.id = 'sxAbas'; abas.setAttribute('aria-label', 'Seções');
  D.body.appendChild(abas);
  function tabAtual() {
    var t = (typeof UI !== 'undefined' && UI.tab) || 'hoje';
    if (BIB.some(function (b) { return b[0] === t; })) return 'biblioteca';
    if (t === 'backup') return 'mais';
    return t;
  }
  function contador(id) { var el = D.getElementById(id); return el && !el.hidden && el.textContent.trim() ? el.textContent.trim() : ''; }
  function pintaAbas() {
    var at = tabAtual(), ch = { hoje: contador('tabHojeCt'), financeiro: contador('tabFinCt') };
    abas.innerHTML = ABAS.map(function (a) {
      return '<button type="button" data-sx="' + a[0] + '"' + (a[0] === at ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[a[0]] + '</svg>' + a[1] +
        (ch[a[0]] ? '<span class="ct" aria-label="' + ch[a[0]] + ' pendentes">' + esc2(ch[a[0]]) + '</span>' : '') + '</button>';
    }).join('');
  }
  function vaiPara(tab) {
    var b = D.querySelector('#tabbar [data-act="tab"][data-v="' + tab + '"]') || D.querySelector('[data-act="tab"][data-v="' + tab + '"]');
    if (b) b.click(); else { UI.tab = tab; UI.alunoId = null; try { saveUI(); } catch (e) {} render(); }
    window.scrollTo(0, 0);
  }
  function bibVisivel(v) { var b = D.querySelector('#tabbar .tab[data-v="' + v + '"]'); return !b || !b.hidden; }
  abas.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sx]'); if (!b) return;
    var k = b.dataset.sx;
    if (k === 'biblioteca') { var alvo = bibVisivel(ultimaBib) ? ultimaBib : (BIB.filter(function (x) { return bibVisivel(x[0]); })[0] || ['modelos'])[0]; return vaiPara(alvo); }
    if (k === 'mais') return vaiPara('backup');
    vaiPara(k);
  });

  /* ---------- remontar as telas ---------- */
  var view = D.getElementById('view');
  function remontarHoje() {
    var head = view.querySelector(':scope>section.head');
    if (!head || view.querySelector('.sx-meio')) return;
    var k = view.querySelector(':scope>.hj-k');
    var meio = D.createElement('div'); meio.className = 'sx-meio'; meio.setAttribute('aria-hidden', 'true');
    (k || head).after(meio);
    var fd = view.querySelector('.hj-fd');
    if (fd) {
      fd.classList.add('sx-painel');
      var h = fd.querySelector('h3'); if (h) h.textContent = 'Sinais de hoje';
      meio.after(fd);
    }
  }
  function remontarBiblioteca() {
    if (view.querySelector('.sx-seg') || UI.modeloId) return;
    var seg = D.createElement('div'); seg.className = 'sx-seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Biblioteca');
    seg.innerHTML = BIB.map(function (b) { return '<button type="button" data-bib="' + b[0] + '" aria-pressed="' + (UI.tab === b[0]) + '"' + (bibVisivel(b[0]) ? '' : ' hidden') + '>' + b[1] + '</button>'; }).join('');
    seg.onclick = function (e) { var b = e.target.closest('[data-bib]'); if (b) vaiPara(b.dataset.bib); };
    view.insertBefore(seg, view.firstChild);
    var meio = D.createElement('div'); meio.className = 'sx-meio curto'; meio.setAttribute('aria-hidden', 'true');
    seg.after(meio);
  }
  function remontarAlunos() {
    var head = view.querySelector(':scope>section.head');
    if (!head || view.querySelector('.sx-meio')) return;
    var h1 = head.querySelector('h1'), fo = head.querySelector('.foco');
    var n = 0; try { n = ALUNOS.filter(function (a) { return !a.exemplo && finStatus(a) !== 'inativo'; }).length; } catch (e) {}
    if (h1) h1.innerHTML = 'Seus alunos,<br><b>um toque de distância.</b>';
    if (fo) { fo.textContent = n + (n === 1 ? ' aluno ativo' : ' alunos ativos'); fo.classList.add('sx-mono'); head.insertBefore(fo, h1); }
    var meio = D.createElement('div'); meio.className = 'sx-meio curto'; meio.setAttribute('aria-hidden', 'true');
    head.after(meio);
  }
  var paneVigia = null;
  function remontarAluno() {
    var head = view.querySelector(':scope>section.head');
    if (!head || view.querySelector('.sx-meio')) return;
    var h1 = head.querySelector('h1'), fo = head.querySelector('.foco');
    if (h1) { var nm = (h1.textContent || '').trim().split(/\s+/); if (nm.length > 1) h1.innerHTML = esc2(nm[0]) + '<br><b>' + esc2(nm.slice(1).join(' ')) + '.</b>'; else h1.innerHTML = '<b>' + esc2(nm[0] || '') + '</b>'; }
    if (fo) { fo.classList.add('sx-mono'); head.insertBefore(fo, h1); }
    var meio = D.createElement('div'); meio.className = 'sx-meio curto'; meio.setAttribute('aria-hidden', 'true');
    head.after(meio);
    var pane = D.getElementById('pane');
    if (paneVigia) paneVigia.disconnect();
    if (pane && window.IM) { paneVigia = new MutationObserver(function () { window.IM.atualizar(); }); paneVigia.observe(pane, { childList: true }); }
  }
  function remontarCabeca(mono, titulo) {
    var head = view.querySelector(':scope>section.head');
    if (!head || view.querySelector('.sx-meio')) return;
    var h1 = head.querySelector('h1'), fo = head.querySelector('.foco');
    if (h1 && titulo) h1.innerHTML = titulo;
    if (fo && mono) { fo.textContent = mono; fo.classList.add('sx-mono'); head.insertBefore(fo, h1); }
    var meio = D.createElement('div'); meio.className = 'sx-meio curto'; meio.setAttribute('aria-hidden', 'true');
    head.after(meio);
  }
  function remontarFin() {
    var mes = '', tit = '';
    try {
      var hj = todayISO(), r = finResumo(hj.slice(0, 7));
      mes = MESES_N[dObj(hj).getMonth()];
      tit = '<b>' + brl(r.recebido || 0) + '</b> recebidos.<br>' + (r.aReceber ? brl(r.aReceber) + ' a receber.' : 'Nada a receber.');
    } catch (e) {}
    remontarCabeca(mes, tit);
  }
  function remontar() {
    if (typeof UI === 'undefined') return;
    try {
      if (UI.tab === 'hoje' && !UI.alunoId) remontarHoje();
      else if (UI.tab === 'alunos' && UI.alunoId) remontarAluno();
      else if (UI.tab === 'alunos') remontarAlunos();
      else if (UI.tab === 'financeiro') remontarFin();
      else if (UI.tab === 'backup') remontarCabeca('Mais', 'Sua conta<br><b>e ajustes.</b>');
      else if (BIB.some(function (b) { return b[0] === UI.tab; })) { ultimaBib = UI.tab; try { localStorage.setItem('sl.bib', UI.tab); } catch (e) {} remontarBiblioteca(); }
    } catch (e) { if (window.console) console.warn('casca', e); }
    pintaAbas(); pintaMarca();
  }
  var agendado = false;
  new MutationObserver(function () { if (agendado) return; agendado = true; Promise.resolve().then(function () { agendado = false; remontar(); }); }).observe(view, { childList: true });
  ['tabHojeCt', 'tabFinCt'].forEach(function (id) { var el = D.getElementById(id); if (el) new MutationObserver(pintaAbas).observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); });
  var tb = D.getElementById('tabbar'); if (tb) new MutationObserver(pintaAbas).observe(tb, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  remontar();
})();
