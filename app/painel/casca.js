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
  IC.admin = '<path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z"/><path d="M9 12l2 2 4-4"/>';
  var ABAS0 = [['hoje', 'Hoje'], ['alunos', 'Alunos'], ['financeiro', 'Financeiro'], ['biblioteca', 'Biblioteca'], ['mais', 'Mais']], ABAS = ABAS0;
  /* administradores ganham a aba Admin na barra (abre a Administração) */
  function abasAdmin(sim) { ABAS = sim ? ABAS0.slice(0, 4).concat([['admin', 'Admin']], ABAS0.slice(4)) : ABAS0; }
  try { abasAdmin(localStorage.getItem('sl.admin') === '1'); } catch (e) {}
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
  function pintaMarca() { var s = D.querySelector('#sxMarca span'); if (s) s.textContent = marca(); var b = D.getElementById('sxMarca'); if (b) b.setAttribute('aria-label', (marca() ? marca() + ' · ' : '') + 'aparência do app'); }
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
    if (k === 'admin') { if (window.SL_admin) return window.SL_admin(); location.href = '../admin/'; return; }
    vaiPara(k);
  });

  if (window.SL && SL.sb) SL.sb.rpc('eh_admin').then(function (r) { if (!r || r.error) return; var sim = !!(r && r.data); try { localStorage.setItem('sl.admin', sim ? '1' : '0'); } catch (e) {} abasAdmin(sim); pintaAbas(); }).catch(function () {});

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
    var n = 0; try { n = ALUNOS.filter(function (a) { return !a.exemplo && !a.meu && finStatus(a) !== 'inativo'; }).length; } catch (e) {}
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
    if (pane) { paneVigia = new MutationObserver(function () { miniAluno(); if (window.IM) window.IM.atualizar(); }); paneVigia.observe(pane, { childList: true }); }
    miniAluno();
  }
  /* depois da Ficha, o cabeçalho do aluno encolhe (nome numa linha, boneco pequeno ao lado): o conteúdo sobe quase 200 px no celular */
  function miniAluno() {
    var on = false;
    try { on = typeof UI !== 'undefined' && UI.tab === 'alunos' && !!UI.alunoId && !!UI.sec && UI.sec !== 'ficha'; } catch (e) {}
    if (view.classList.contains('al-mini') !== on) { view.classList.toggle('al-mini', on); if (window.IM) { try { window.IM.atualizar(); } catch (e) {} } }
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
    try { miniAluno(); } catch (e) {}
    try {
      if (UI.tab === 'hoje' && !UI.alunoId) remontarHoje();
      else if (UI.tab === 'alunos' && UI.alunoId) remontarAluno();
      else if (UI.tab === 'alunos') remontarAlunos();
      else if (UI.tab === 'financeiro') remontarFin();
      else if (UI.tab === 'backup') remontarCabeca('Mais', 'Sua conta<br><b>e ajustes.</b>');
      else if (BIB.some(function (b) { return b[0] === UI.tab; })) { ultimaBib = UI.tab; try { localStorage.setItem('sl.bib', UI.tab); } catch (e) {} remontarBiblioteca(); }
    } catch (e) { if (window.console) console.warn('casca', e); }
    try { colunas(); } catch (e) {}
    pintaAbas(); pintaMarca();
  }

  /* ---------- tablet e computador (tela larga): duas colunas ----------
     à esquerda a abertura da tela (título, números e a cena), parada; à direita o conteúdo, que rola. */
  var largo = window.matchMedia('(min-width: 960px)');
  function colunas() {
    if (!largo.matches || typeof UI === 'undefined') return;
    if (!['hoje', 'alunos', 'financeiro', 'backup'].includes(UI.tab)) return;
    if (view.querySelector(':scope>.sx-col-a')) return;
    var meio = view.querySelector(':scope>.sx-meio'); if (!meio) return;
    var A = D.createElement('div'), B = D.createElement('div'), antes = true;
    A.className = 'sx-col-a'; B.className = 'sx-col-b';
    [].slice.call(view.children).forEach(function (k) { (antes ? A : B).appendChild(k); if (k === meio) antes = false; });
    view.appendChild(A); view.appendChild(B);
    if (window.IM) window.IM.atualizar();
  }
  var mudouLargura = function () { D.documentElement.classList.toggle('sx-largo', largo.matches); try { render(); } catch (e) {} };
  if (largo.addEventListener) largo.addEventListener('change', mudouLargura); else if (largo.addListener) largo.addListener(mudouLargura);
  D.documentElement.classList.toggle('sx-largo', largo.matches);
  var agendado = false;
  new MutationObserver(function () { if (agendado) return; agendado = true; Promise.resolve().then(function () { agendado = false; remontar(); }); }).observe(view, { childList: true });
  ['tabHojeCt', 'tabFinCt'].forEach(function (id) { var el = D.getElementById(id); if (el) new MutationObserver(pintaAbas).observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); });
  var tb = D.getElementById('tabbar'); if (tb) new MutationObserver(pintaAbas).observe(tb, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  remontar();

  /* ---------- "Como o aluno vê": o próprio app do aluno, com os dados dele (espelho) ---------- */
  async function espelho(a, aba, voltar) {
    if (!a) return;
    var dados = null;
    try {
      var b = Object.assign({}, a, { portal: Object.assign({}, a.portal || {}, { ativo: true }) });
      dados = await window.montarPortal(b);
    } catch (e) { if (window.console) console.warn('espelho', e); }
    if (!dados || !dados.ativo) { try { toast('Não deu para montar a prévia agora.'); } catch (e) {} return; }
    try { sessionStorage.setItem('sl.previa', JSON.stringify(dados)); } catch (e) { try { toast('Prévia grande demais para este aparelho.'); } catch (e2) {} return; }
    var pid = (SL.prof && SL.prof.id) || '';
    var src = 'aluno.html?previa=' + Date.now() + '#t=previa&c=' + encodeURIComponent(pid) + '&previa=1' + (aba ? '&aba=' + aba : '');
    var abrir = function () {
      openSheet({ title: 'Como o aluno vê', tall: true, nopad: true,
        body: '<iframe class="frame sx-espelho" title="O app do aluno, como ele vê" src="' + src + '"></iframe>',
        foot: voltar ? '<button class="btn btn-line btn-full" type="button" data-act="enviar">Voltar</button>' : '' });
    };
    if (voltar && typeof swapSheet === 'function') swapSheet(abrir); else abrir();
  }
  window.SL_espelho = espelho;
  if (typeof window.previaAluno === 'function') {
    window.previaAluno = function (a, inicio) { espelho(a, { t: 't', d: 'd', p: 'p' }[inicio] || inicio || 't'); };
  }
  /* o botão "Ver como o aluno vê" da janela de envio também abre o espelho */
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#enVer'); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    try { espelho(cur(), 't', true); } catch (er) {}
  }, true);

  /* ---------- protocolo (arquivo e "Como o aluno vê") no desenho do protótipo ---------- */
  var gp0 = window.gerarProtocoloHTML;
  if (typeof gp0 === 'function') {
    window.gerarProtocoloHTML = function () {
      var h = gp0.apply(this, arguments);
      try { return String(h).replace('</head>', '<style>' + cssProtocolo() + '</style></head>').replace('<meta name="theme-color" content="#f2f3ef">', '<meta name="theme-color" content="#05060a">'); } catch (e) { return h; }
    };
  }
  function cssProtocolo() {
    var cs = getComputedStyle(H), luz = (cs.getPropertyValue('--im-luz') || '#8fa6ff').trim() || '#8fa6ff';
    var rgb = (cs.getPropertyValue('--im-luz-rgb') || '143,166,255').trim() || '143,166,255';
    /* o arquivo é sempre escuro; se o painel estiver no claro, a cor volta a ser clara para ter contraste */
    if (H.classList.contains('gl-papel') || !H.classList.contains('gl')) { luz = '#8fa6ff'; rgb = '143,166,255'; }
    var F = 'https://seulogbook.com.br/fonts/';
    return "@font-face{font-family:'Inter Tight';font-weight:100 900;font-display:swap;src:url(" + F + "inter-tight-latin-wght-normal.woff2) format('woff2')}" +
      "@font-face{font-family:'JetBrains Mono';font-weight:100 800;font-display:swap;src:url(" + F + "jetbrains-mono-latin-wght-normal.woff2) format('woff2')}" +
      ":root{--paper:#05060a;--card:rgba(20,24,34,.82);--bar-glass:rgba(12,14,20,.72);--rule:rgba(255,255,255,.12);--rule-soft:rgba(255,255,255,.08);--ink:#f2f4f8;--ink-2:rgba(242,244,248,.74);--ink-3:rgba(242,244,248,.6);--on-ink:#06070a;--on-ink-day:rgba(6,7,10,.6);--on-ink-label:rgba(242,244,248,.7);--on-ink-2:rgba(242,244,248,.74);" +
      "--accent:" + luz + ";--accent-ink:" + luz + ";--on-accent:#06070a;--accent-soft:rgba(" + rgb + ",.14);--accent-line:rgba(" + rgb + ",.42);--alert-text:" + luz + ";--data:" + luz + ";--r-card:22px;--r-field:16px;color-scheme:dark}" +
      "body{background:radial-gradient(70% 38% at 85% 0%,rgba(" + rgb + ",.16),transparent 70%),linear-gradient(180deg,#0a0c12,#05060a 55%);background-attachment:fixed;font-family:'Inter Tight',system-ui,-apple-system,sans-serif}" +
      "h1,h2,h3,.mark,.hv,.stat .n{font-family:'Inter Tight',system-ui,sans-serif}" +
      ".bar{background:transparent;border:0;-webkit-backdrop-filter:none;backdrop-filter:none;padding-top:calc(8px + env(safe-area-inset-top,0px))}" +
      ".bar-in{height:auto;padding-bottom:8px;flex-wrap:wrap}" +
      ".mark{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:999px;background:var(--bar-glass);box-shadow:inset 0 0 0 1px var(--rule);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);font-size:13.5px;font-weight:500}" +
      ".navs{gap:4px;padding:3px;border-radius:999px;background:var(--bar-glass);box-shadow:inset 0 0 0 1px var(--rule);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}" +
      ".linkbtn{padding:8px 14px;border-radius:999px;border:0!important;font-size:13.5px}" +
      "#tb-t:checked~.bar label[for=tb-t],#tb-d:checked~.bar label[for=tb-d],#tb-p:checked~.bar label[for=tb-p]{background:var(--ink);color:var(--on-ink)!important}" +
      ".head h1{font-weight:300;letter-spacing:-.045em}.alvo h1{font-weight:600;letter-spacing:-.045em}" +
      ".head .foco,.sub{color:var(--ink-2)}" +
      ".ola{font-family:'JetBrains Mono',monospace;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}.ola b{color:var(--accent)}" +
      ".day{background:var(--card);border-color:var(--rule);border-radius:16px}.day .d{font-family:'JetBrains Mono',monospace;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase}" +
      ".stat .n{font-weight:300;letter-spacing:-.03em}.stat .l,.kpis .l{font-family:'JetBrains Mono',monospace;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-2)}" +
      ".ex,.ref,.block,.lv,.av,.cardio{background:var(--card);border:0!important;box-shadow:inset 0 1px 0 var(--rule),inset 0 0 0 1px var(--rule);border-radius:22px}" +
      ".hoje{background:rgba(" + rgb + ",.12);color:var(--ink);box-shadow:inset 0 0 0 1px rgba(" + rgb + ",.5);border-radius:22px}.hoje .hl{font-family:'JetBrains Mono',monospace;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}.hoje .hv{font-weight:300}" +
      ".vid-av{background:rgba(245,183,94,.1);border:0;box-shadow:inset 0 0 0 1px rgba(245,183,94,.45);color:#f5c98a;border-radius:16px}" +
      ".grp{font-family:'JetBrains Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}" +
      ".foot{color:var(--ink-3)}" +
      /* desenhos animados do protocolo têm cores próprias: ficam num cartão claro e legível */
      "figure.an,.an{background:#eef0f4!important;color:#0b0c0e!important;border-radius:18px;--ink:#0b0c0e;--ink-2:#4a4f58;--ink-3:#5d626a;--rule:#d9dce3;--card:#fff}figure.an *{color:inherit}";
  }

  /* acessibilidade: tabelas que rolam para o lado recebem foco pelo teclado e um nome */
  function rolaveis() { D.querySelectorAll('.evo-t:not([tabindex]),.rl-tb:not([tabindex])').forEach(function (e, i) { var h = e.previousElementSibling; while (h && !/^H[2-4]$/.test(h.tagName)) h = h.previousElementSibling; var th = e.querySelector('th'); e.tabIndex = 0; e.setAttribute('role', 'region'); e.setAttribute('aria-label', 'Tabela' + (h ? ': ' + h.textContent.trim() : th ? ': ' + th.textContent.trim() + ' (' + (i + 1) + ')' : ' ' + (i + 1)) + ', role para o lado'); }); }
  var rolA = false;
  new MutationObserver(function () { if (rolA) return; rolA = true; setTimeout(function () { rolA = false; rolaveis(); }, 150); }).observe(D.body, { childList: true, subtree: true });
})();
