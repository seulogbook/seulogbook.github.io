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

  /* ---------- o que este aluno espera de você, e o próximo da fila ----------
     É a mesma lista do Hoje (pendencias), só com o aluno aberto: tocar abre o lugar certo; marcar resolve aqui e lá. */
  var cacheP = { t: -1e9, L: [] };
  function pend() { if (typeof pendencias !== 'function') return []; if (performance.now() - cacheP.t > 1500) { try { cacheP.L = pendencias(); } catch (e) { cacheP.L = []; } cacheP.t = performance.now(); } return cacheP.L; }
  var donoDe = function (p) { var id = String(p.k).split(':')[1]; return ALUNOS.find(function (a) { return a.id === id; }); };
  var todas = false, aberta = true;
  function fila() {
    var a, nav = D.querySelector('#view .subnav'), box = D.getElementById('sgFila'); try { a = cur(); } catch (e) {} if (!a || a._modelo || !nav) { if (box) box.remove(); return; }
    var P = pend(), M = P.filter(function (p) { return donoDe(p) === a; }), prox = null; P.some(function (p) { var d = donoDe(p); if (d && d !== a) { prox = [d, p]; return true; } });
    if (!M.length && !prox) { if (box) box.remove(); return; }
    var pn = function (x) { return (x.dados && x.dados.nome || '').trim().split(' ')[0]; }, V = todas ? M : M.slice(0, 2);
    var h = (M.length ? '<button type="button" class="sf-h" data-act="filaAbre" aria-expanded="' + aberta + '"><b>Esperando você</b><span>' + (M.length === 1 ? '1 coisa' : M.length + ' coisas') + '</span></button>' : '') + (M.length && aberta ? V.map(function (p) { return '<div class="sf-i"><button type="button" class="sf-c" data-act="filaFeito" data-k="' + E(p.k) + '" aria-label="Marcar como feito: ' + E(p.t) + '"></button><button type="button" class="sf-m" data-act="filaIr" data-k="' + E(p.k) + '"><b>' + E(p.t.replace(' de ' + pn(a), '')) + '</b>' + (p.s ? '<small>' + E(p.s) + '</small>' : '') + '</button></div>'; }).join('') + (M.length > V.length ? '<button type="button" class="sf-t" data-act="filaTodas">Ver mais ' + (M.length - V.length) + '</button>' : '') : '') +
      (prox && (aberta || !M.length) ? '<button type="button" class="sf-p" data-act="filaProx" data-k="' + E(prox[1].k) + '"><span>' + (M.length ? 'Depois' : 'Tudo em dia aqui. Próximo') + ': <b>' + E(pn(prox[0])) + '</b></span><small>' + E(prox[1].t) + '</small></button>' : '');
    if (!box) { box = D.createElement('section'); box.id = 'sgFila'; box.className = 'sg-fila'; box.setAttribute('aria-label', 'Pendências deste aluno'); }
    if (nav.previousElementSibling !== box) nav.before(box); box.classList.toggle('so', !M.length); box.classList.toggle('fe', !!M.length && !aberta); if (box._h !== h) { box._h = h; box.innerHTML = h; }
  }
  var achar = function (k) { return pend().find(function (p) { return p.k === k; }); };
  ACT.filaIr = function (el) { var p = achar(el.dataset.k), a = cur(); if (!p) return; aberta = false; p.ir(); setTimeout(function () { try { var n = D.querySelector('#view .subnav'); if (UI.tab === 'alunos' && cur() === a && n) window.scrollTo(0, n.offsetTop - 60); } catch (e) {} }, 60); };
  ACT.filaAbre = function () { aberta = !aberta; fila(); var b = D.querySelector('#sgFila .sf-h'); if (b) b.focus({ preventScroll: true }); };
  ACT.filaTodas = function () { todas = true; fila(); };
  ACT.filaProx = function (el) { var p = achar(el.dataset.k); if (p) { todas = false; aberta = true; p.ir(); window.scrollTo(0, 0); } };
  ACT.filaFeito = function (el) { var p = achar(el.dataset.k), r = el.closest('.sf-i'); if (!p) return; if (r) r.classList.add('ok'); CFG.dispensas[p.k] = todayISO(); if (p.feito) p.feito(); Promise.resolve(saveCfg()).then(function () { setTimeout(function () { cacheP.t = -1e9; fila(); pintar(); try { hojeBadge(); } catch (e) {} }, 380); }); };
  /* marcar como visto por outro botão também tira da fila */
  D.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#pane [data-act]')) setTimeout(function () { cacheP.t = -1e9; fila(); }, 500); });
  var ra1 = window.renderAluno, donoTela = null; window.renderAluno = function () { var r = ra1.apply(this, arguments); try { var a = cur(); if (a !== donoTela) { donoTela = a; todas = false; aberta = true; } cacheP.t = -1e9; fila(); } catch (e) { console.error(e); } return r; };

  /* ---------- Hoje: a mesma lista, em três faixas ---------- */
  if (typeof window.renderHoje === 'function') { var rh0 = window.renderHoje; window.renderHoje = function (v) { var r = rh0.apply(this, arguments); try { faixas(v); } catch (e) { console.error(e); } return r; }; }
  function faixas(v) {
    var tds = [].find.call(v.querySelectorAll('.tds'), function (x) { return x.querySelector(':scope > .td[data-k]'); }); if (!tds) return; var P = pendencias(), G = [[], [], []];
    [].forEach.call(tds.querySelectorAll(':scope > .td[data-k]'), function (el) { var p = P.find(function (x) { return x.k === el.dataset.k; }), o = p ? p.ord : 3; G[o <= 2 ? 0 : o <= 4 ? 1 : 2].push(el); });
    if (P.length < 4 || G.filter(function (g) { return g.length; }).length < 2) return;
    ['Agora', 'Ainda hoje', 'Pode esperar'].forEach(function (n, i) { if (!G[i].length) return; var cx = i === 2 ? D.createElement('details') : D.createElement('div'); cx.className = 'sh-f'; cx.innerHTML = i === 2 ? '<summary>' + n + ' <span>' + G[i].length + '</span></summary>' : '<h3>' + n + ' <span>' + G[i].length + '</span></h3>'; G[i].forEach(function (el) { cx.appendChild(el); }); tds.appendChild(cx); });
  }

  var st = D.createElement('style');
  st.textContent = '.sg-fila{margin:22px 0 22px;color:var(--sx-ink,var(--ink))}html.gl:not(.cn-luz) .sg-fila{padding:14px 18px 4px;border-radius:26px;background:var(--sx-glass);box-shadow:inset 0 1px 0 var(--sx-edge2),inset 0 0 0 1px var(--sx-edge);-webkit-backdrop-filter:blur(26px);backdrop-filter:blur(26px)}.sf-h{display:flex;width:100%;justify-content:space-between;align-items:baseline;gap:12px;min-height:48px;padding:0 0 10px;border:0;border-bottom:1px solid var(--sx-edge2,var(--rule));background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.sf-h b{font-size:20px;font-weight:600;line-height:1.1;letter-spacing:-.03em}.sf-h span{flex:none;font-size:14.5px;font-variant-numeric:tabular-nums;color:var(--sx-mut,var(--ink-2))}.sf-h span::after{content:"";display:inline-block;width:7px;height:7px;margin:0 3px 3px 10px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);transition:transform .35s cubic-bezier(.16,1,.3,1)}.sf-h[aria-expanded=true] span::after{transform:rotate(225deg);margin-bottom:-1px}' +
    '.sf-i{display:grid;grid-template-columns:44px minmax(0,1fr);align-items:center;margin-left:-12px;background:linear-gradient(var(--sx-edge,var(--rule)),var(--sx-edge,var(--rule))) 12px 100%/calc(100% - 12px) 1px no-repeat}.sf-i.ok{opacity:.4;transition:opacity .35s}.sf-c{width:44px;height:44px;border:0;background:none;display:grid;place-items:center;cursor:pointer}.sf-c::before{content:"";width:19px;height:19px;border-radius:50%;box-shadow:inset 0 0 0 1.3px var(--sx-mut,var(--ink-3));transition:background .25s,box-shadow .25s}.sf-c:hover::before{box-shadow:inset 0 0 0 1.3px var(--im-luz,var(--accent))}.sf-i.ok .sf-c::before{background:var(--im-luz,var(--accent));box-shadow:none}.sf-m,.sf-p,.sf-t{width:100%;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;min-height:58px;padding:11px 0}.sf-m b{display:block;font-size:17px;font-weight:500;line-height:1.25;letter-spacing:-.02em}.sf-m small,.sf-p small{display:block;margin-top:2px;font-size:14px;line-height:1.35;color:var(--sx-mut,var(--ink-2))}.sf-t{min-height:46px;font-size:14.5px;color:var(--sx-mut,var(--ink-2));padding:0 0 0 32px}.sf-p{font-size:15px}.sf-p b{font-weight:600}.sg-fila button:focus-visible{outline:2px solid var(--im-luz,var(--accent));outline-offset:2px}@media (prefers-reduced-motion:reduce){.sf-h span::after,.sf-c::before{transition:none}}' +
    '.sh-f{width:100%}.sh-f+.sh-f{margin-top:26px}.sh-f>.td{width:100%;box-sizing:border-box}html.sl-grupos #view .sh-f :is(h3,summary){display:flex;align-items:baseline;justify-content:space-between;width:calc(100% - 4px)!important;max-width:none!important;box-sizing:border-box;margin:0 2px 10px;font-size:20px;font-weight:600;letter-spacing:-.03em}.sh-f :is(h3,summary) span{font-size:15px;font-weight:400;letter-spacing:0;font-variant-numeric:tabular-nums;color:var(--sx-mut,var(--ink-2))}.sh-f summary{align-items:center;min-height:52px;margin-bottom:4px;cursor:pointer;list-style:none;border-top:1px solid var(--sx-edge2,var(--rule))}.sh-f summary::-webkit-details-marker{display:none}.sh-f summary span{margin-left:auto}.sh-f summary::after{content:"";width:7px;height:7px;margin:0 4px 4px 12px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}.sh-f[open] summary::after{transform:translateY(4px) rotate(225deg)}' +
    'html.sl-grupos.sx.sx .subnav.sg-top{width:100%;overflow:visible}html.sl-grupos .subnav.sg-top .linkbtn{position:relative;flex:1 1 auto;min-width:0;min-height:44px;padding:0 6px!important;font-size:13.5px}html.sl-grupos .subnav.sg-top .sg-cv{flex:0 0 46px;display:grid;place-items:center;padding:0!important}' +
    '.sg-pt{position:absolute;top:6px;right:7px;width:8px;height:8px;border-radius:50%;background:#e5484d}' +
    '.sg-sub{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;margin:-4px -16px 10px;padding:0 16px}.sg-sub::-webkit-scrollbar{display:none}' +
    '.sg-sub button{position:relative;flex:none;min-height:44px;padding:0 12px;border:0;background:none;font:inherit;font-size:14px;color:var(--sx-mut,var(--ink-2));cursor:pointer}.sg-sub button.on{color:var(--sx-ink,var(--ink));font-weight:600}.sg-sub button.on::after{content:"";position:absolute;left:12px;right:12px;bottom:6px;height:2px;border-radius:2px;background:var(--im-luz,var(--accent))}' +
    'html.sl-grupos #pane .mi-seg{display:none!important}@media (max-width:359px){html.sl-grupos .subnav.sg-top .linkbtn{font-size:12.5px;padding:0 3px!important}}';
  D.head.appendChild(st);
  window.SL_GRUPOS = { grupos: grupos, pintar: pintar };
  try { if (UI.tab === 'alunos' && UI.alunoId) pintar(); } catch (e) {}
})();
