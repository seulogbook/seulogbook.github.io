/* Seu Logbook · partes do aluno em 4 grupos (painel do profissional).
   Nenhuma tela muda por dentro: UI.sec continua com os mesmos nomes, então os atalhos do Hoje, das notificações e do Financeiro seguem valendo.
   A fila de cima mostra os grupos e a conversa; a de baixo, as partes do grupo aberto. Na Dieta, as abas internas (Refeições, Micronutrientes…) e os Exames ficam numa fila só.
   LIBERADO = false: só abre com ?abas=novas no endereço (vale até fechar a aba do navegador). */
(function () {
  'use strict';
  if (typeof SECS === 'undefined' || typeof renderAluno !== 'function' || typeof cur !== 'function') return;
  var LIBERADO = false, D = document, F = (/[?&]abas=(novas|atuais)/.exec(location.search + location.hash) || [])[1] || '';
  try { if (F) sessionStorage.setItem('sl-abas', F); else F = sessionStorage.getItem('sl-abas') || ''; } catch (e) {}
  if (F === 'atuais' || (!LIBERADO && F !== 'novas')) return;
  D.documentElement.classList.add('sl-grupos');

  var GR = [
    ['acomp', 'Acompanhar', ['registros', 'aval', 'habitos', 'agenda', 'desafio']],
    ['treino', 'Treino', ['treino', 'period', 'protocolo']],
    ['dieta', 'Dieta', ['dieta', 'exames']],
    ['cad', 'Cadastro', ['ficha', 'anamnese', 'inicio', 'plano']]
  ];
  var NOME = { treino: 'Montagem', inicio: 'Boas-vindas' }, ult = {};
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* só o que o plano do profissional mostra; parte nova que ninguém agrupou cai em Cadastro; sem Treino, o Protocolo vai para a Dieta */
  function grupos() {
    var tem = {}, usada = {}; SECS.forEach(function (s) { tem[s[0]] = s[1]; });
    var L = GR.map(function (g) { return { k: g[0], t: g[1], s: g[2].filter(function (x) { return tem[x]; }) }; });
    if (!tem.treino) { L[1].s = []; if (tem.protocolo) L[2].s.push('protocolo'); }
    L.forEach(function (g) { g.s.forEach(function (x) { usada[x] = 1; }); });
    SECS.forEach(function (s) { if (!usada[s[0]] && s[0] !== 'conversa') L[3].s.push(s[0]); });
    L = L.filter(function (g) { return g.s.length; }); L.tem = tem; return L;
  }
  function daParte(L, sec) { return L.find(function (g) { return g.s.indexOf(sec) >= 0; }); }
  function sinais(a) {
    var S = {}; try { if (novosDe(a).main) S.registros = 1; } catch (e) {} if (a.anamneseNova) S.anamnese = 1;
    try { if (SL_conversaPainel.naoLidas(a).length) S.conversa = 1; } catch (e) {} return S;
  }
  var IC = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12z"/><path d="M9 11h6M9 14h4"/></svg>';

  function pintar() {
    var a, nav = D.querySelector('#view .subnav'); try { a = cur(); } catch (e) {} if (!a || a._modelo || !nav) return;
    var L = grupos(), g = daParte(L, UI.sec), S = sinais(a); if (g) ult[g.k] = UI.sec;
    nav.classList.add('sg-top'); nav.setAttribute('aria-label', 'Áreas do aluno');
    nav.innerHTML = L.map(function (x) {
      var on = g === x, pt = x.s.some(function (s) { return S[s]; });
      return '<button class="linkbtn' + (on ? ' on' : '') + '" type="button" data-act="grupo" data-g="' + x.k + '"' + (on ? ' aria-current="true"' : '') + (pt ? ' aria-label="' + x.t + ', tem novidade"' : '') + '>' + x.t + (pt ? '<i class="sg-pt"></i>' : '') + '</button>';
    }).join('') + (L.tem.conversa ? '<button class="linkbtn sg-cv' + (UI.sec === 'conversa' ? ' on' : '') + '" type="button" data-act="grupo" data-g="conversa" aria-label="Conversa' + (S.conversa ? ', mensagem nova' : '') + '">' + IC + (S.conversa ? '<i class="sg-pt"></i>' : '') + '</button>' : '');
    var sub = D.getElementById('sgPartes'), itens = [];
    if (g) g.s.forEach(function (s) {
      if (s === 'dieta' && window.SL_ABAS_DIETA) SL_ABAS_DIETA.forEach(function (x) { itens.push({ s: 'dieta', d: x[0], t: x[1], on: UI.sec === 'dieta' && (UI.dietaAba || SL_ABAS_DIETA[0][0]) === x[0] }); });
      else itens.push({ s: s, t: NOME[s] || L.tem[s], on: UI.sec === s, pt: S[s] });
    });
    if (itens.length < 2) { if (sub) sub.remove(); return; }
    if (!sub) { sub = D.createElement('nav'); sub.id = 'sgPartes'; sub.className = 'sg-sub'; }
    sub.setAttribute('aria-label', 'Partes de ' + g.t); if (nav.nextElementSibling !== sub) nav.after(sub);
    sub.innerHTML = itens.map(function (x) { return '<button type="button" data-act="parte" data-v="' + x.s + '"' + (x.d != null ? ' data-d="' + E(x.d) + '"' : '') + (x.on ? ' class="on" aria-current="true"' : '') + '>' + E(x.t) + (x.pt ? '<i class="sg-pt"></i>' : '') + '</button>'; }).join('');
    var on = sub.querySelector('.on'); if (on) sub.scrollLeft = on.offsetLeft - (sub.clientWidth - on.offsetWidth) / 2;
  }
  function abrir(sec, foco) {
    UI.sec = sec; saveUI(); renderPane(); pintar();
    var nav = D.querySelector('#view .subnav'); if (nav && nav.getBoundingClientRect().top < 60) window.scrollTo(0, nav.offsetTop - 52);
    var f = foco && D.querySelector(foco); if (f) f.focus({ preventScroll: true });
  }
  ACT.grupo = function (el) {
    var k = el.dataset.g, L = grupos(), g = L.find(function (x) { return x.k === k; }), S = sinais(cur()), f = '#view .subnav [data-g="' + k + '"]';
    if (k === 'conversa') return abrir('conversa', f);
    /* novidade tem prioridade; depois a última parte usada neste grupo */
    var nova = g.s.find(function (s) { return S[s]; }); abrir(nova || (g.s.indexOf(ult[k]) >= 0 ? ult[k] : g.s[0]), f);
  };
  ACT.parte = function (el) { if (el.dataset.d != null) UI.dietaAba = el.dataset.d; abrir(el.dataset.v, '#sgPartes .on'); };
  var sec0 = ACT.sec; ACT.sec = function () { var r = sec0.apply(this, arguments); pintar(); return r; };
  var ra0 = window.renderAluno; window.renderAluno = function () { var r = ra0.apply(this, arguments); try { pintar(); } catch (e) { console.error(e); } return r; };
  /* parte aberta por dentro de outra tela (botão "Abrir" da periodização, por exemplo) */
  var rp0 = window.renderPane; window.renderPane = function () { var r = rp0.apply(this, arguments); try { pintar(); } catch (e) { console.error(e); } return r; };

  var st = D.createElement('style');
  st.textContent = 'html.sl-grupos.sx.sx .subnav.sg-top{width:100%;overflow:visible}html.sl-grupos .subnav.sg-top .linkbtn{position:relative;flex:1 1 auto;min-width:0;min-height:44px;padding:0 6px!important;font-size:13.5px}html.sl-grupos .subnav.sg-top .sg-cv{flex:0 0 46px;display:grid;place-items:center;padding:0!important}' +
    '.sg-pt{position:absolute;top:6px;right:7px;width:8px;height:8px;border-radius:50%;background:#e5484d}' +
    '.sg-sub{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;margin:-4px -16px 10px;padding:0 16px}.sg-sub::-webkit-scrollbar{display:none}' +
    '.sg-sub button{position:relative;flex:none;min-height:44px;padding:0 12px;border:0;background:none;font:inherit;font-size:14px;color:var(--sx-mut,var(--ink-2));cursor:pointer}.sg-sub button.on{color:var(--sx-ink,var(--ink));font-weight:600}.sg-sub button.on::after{content:"";position:absolute;left:12px;right:12px;bottom:6px;height:2px;border-radius:2px;background:var(--im-luz,var(--accent))}' +
    'html.sl-grupos #pane .mi-seg{display:none!important}@media (max-width:359px){html.sl-grupos .subnav.sg-top .linkbtn{font-size:12.5px;padding:0 3px!important}}';
  D.head.appendChild(st);
  window.SL_GRUPOS = { grupos: grupos, pintar: pintar };
  try { if (UI.tab === 'alunos' && UI.alunoId) pintar(); } catch (e) {}
})();
