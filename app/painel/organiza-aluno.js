/* Seu Logbook · app do aluno em 3 abas: Treino, Dieta e Evolução.
   Só muda de lugar o que já existe (os blocos são movidos, não recriados): o Feedback fica dentro da Evolução, o texto do Protocolo vai para a aba de cada assunto
   e o que não é de todo dia fica recolhido em gavetas com um resumo. Nada sai do app.
   LIBERADO = false: só abre com abas=novas no endereço (vale até fechar a aba do navegador). */
(function () {
  'use strict';
  var LIBERADO = true, D = document, H = D.documentElement, app = D.getElementById('app'), F = (/[?&#]abas=(novas|atuais)/.exec(location.search + location.hash) || [])[1] || '';
  try { if (F) sessionStorage.setItem('sl-abas', F); else F = sessionStorage.getItem('sl-abas') || ''; } catch (e) {}
  if (!app || F === 'atuais' || (!LIBERADO && F !== 'novas')) return;
  H.classList.add('sl-org');
  var $ = function (s, r) { return (r || D).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
  var abertas = {}, tipo = function () { return H.dataset.plano || 'completa'; };
  var marcada = function () { var r = $('#app input[name="tab"]:checked'); return r ? r.id : ''; };
  function ir(id) { var r = D.getElementById(id); if (!r) return; r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); window.scrollTo(0, 0); }

  /* ---------- gaveta: título, resumo de uma linha e o conteúdo dentro ---------- */
  function gaveta(k, t, s) {
    var g = $('#app details.og[data-og="' + k + '"]');
    if (!g) {
      g = D.createElement('details'); g.className = 'og'; g.dataset.og = k; g.innerHTML = '<summary><b></b><small></small></summary><div class="og-c"></div>'; g.open = !!abertas[k];
      g.addEventListener('toggle', function () { abertas[k] = g.open; });
    }
    var b = $('summary b', g), m = $('summary small', g); if (b.textContent !== t) b.textContent = t; if (m.textContent !== s) m.textContent = s; m.hidden = !s; return g;
  }
  var dentro = function (g) { return g.lastElementChild; };
  function guardar(g, L) { var c = dentro(g); L.forEach(function (e) { if (e && e.parentElement !== c) c.appendChild(e); }); }
  /* põe os elementos nesta ordem no fim do pai, sem mexer se já estão certos (mexer à toa faria a tela piscar) */
  function ordem(pai, L) {
    L = L.filter(Boolean); var i = L.length - 1, e = pai.lastElementChild; while (i >= 0 && e === L[i]) { e = e.previousElementSibling; i--; }
    if (i >= 0) L.forEach(function (x) { pai.appendChild(x); });
  }
  /* quem manda rolar até algo que está numa gaveta fechada (lembrete de teste, link do guia) abre a gaveta antes */
  var rola0 = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function () { try { for (var d = this.closest('details.og'); d; d = d.parentElement && d.parentElement.closest('details.og')) d.open = true; } catch (e) {} return rola0.apply(this, arguments); };

  /* ---------- protocolo: cada texto na aba do seu assunto ---------- */
  var textos = { P: null, t: [], d: [], e: [] };
  function protocolo() {
    var P = $('#app section.pg.pg-p'); if (!P) return; var tp = tipo(), G = { t: [], d: [], e: [] }, onde = 't';
    /* a Evolução é redesenhada do zero a cada abertura: os textos ficam guardados aqui e voltam para a gaveta */
    if (textos.P !== P) textos = { P: P, t: [], d: [], e: [] };
    $$(':scope > *', P).forEach(function (e) {
      if (e.classList.contains('sheet-t')) return;
      if (e.classList.contains('grp')) { var n = e.textContent.trim().toLowerCase(); onde = /aliment|diet|nutri/.test(n) ? 'd' : /rotina|acompanh/.test(n) ? 'e' : 't'; return; }
      if (e.classList.contains('g-sec')) onde = 't';
      G[onde].push(e);
    });
    if (tp === 'nutricao') { G.d = G.d.concat(G.t); G.t = []; } if (tp === 'treino') { G.t = G.t.concat(G.d); G.d = []; }
    ['t', 'd', 'e'].forEach(function (k) { if (G[k].length) textos[k] = textos[k].concat(G[k]); G[k] = textos[k]; });
    [['t', '.pg-t', 'prot-t', 'Entenda o seu treino'], ['d', '.pg-d', 'prot-d', 'Entenda a sua dieta'], ['e', '.pg-e', 'prot-e', 'Sono e rotina']].forEach(function (x) {
      var L = G[x[0]], pg = $('#app section.pg' + x[1]); if (!pg) return; var g = $('#app details.og[data-og="' + x[2] + '"]'); if (!L.length && !g) return;
      g = gaveta(x[2], x[3], ''); dentro(g).classList.add('pg-p'); L.forEach(function (e) { if (e.dataset.ogv) return; e.dataset.ogv = '1'; e.classList.remove('sx-ab'); var b = $('.sx-sfb', e); if (b) b.setAttribute('aria-expanded', 'false'); }); guardar(g, L);
      var n = $$(':scope > .block > h3', dentro(g)).map(function (h) { return h.textContent.trim().replace(/\s*\+$/, ''); });
      var nt = n.length ? n.length + (n.length === 1 ? ' tema' : ' temas') : '', sm = $('summary small', g); if (sm.textContent !== nt) sm.textContent = nt; sm.hidden = !nt;
      if (!g.parentElement) pg.appendChild(g);
    });
  }

  function treino() {
    var pg = $('#app section.pg.pg-t'); if (!pg) return;
    var ab = D.getElementById('atvBt'); if (ab && ab.textContent === 'Registrar outra atividade') { ab.textContent = 'Registrar'; ab.setAttribute('aria-label', 'Registrar outra atividade'); }
    ordem(pg, [$(':scope > .hb', pg), $(':scope > .dsx', pg), $('#atvC'), $(':scope > .og[data-og="prot-t"]', pg)]);
  }

  /* ---------- dieta: primeiro as refeições; depois água e peso; o resto recolhido ---------- */
  function dieta() {
    var pg = $('#app section.pg.pg-d'); if (!pg) return;
    var pais = []; $$('article.ref', pg).forEach(function (a) { if (pais.indexOf(a.parentElement) < 0) pais.push(a.parentElement); });
    pais.forEach(function (P, i) {
      var f = function (s) { return $$(':scope > ' + s, P); }, fora = f('.lv').concat(f('.av'), f('.bc')), num = f('.kpis').concat(f('.hoje'), f('.sem'), f('.lemb'));
      var gF = $(':scope > .og[data-og="fora' + i + '"]', P), gN = $(':scope > .og[data-og="num' + i + '"]', P);
      if (fora.length || gF) { gF = gaveta('fora' + i, 'Refeição livre e beliscos', ''); guardar(gF, fora); }
      if (num.length || gN) { gN = gaveta('num' + i, 'Números, semana e lembretes', ''); guardar(gN, num); }
      ordem(P, f('article.ref').concat(f('.agua'), f('.pesp'), f('.dnota'), f('.hb'), [gF], [gN]));
    });
    ordem(pg, $$(':scope > .sn-bl', pg).concat($$(':scope > .og[data-og="prot-d"]', pg)));
  }

  /* ---------- evolução: a semana e o peso à vista; o detalhe em gavetas ---------- */
  function evolucao() {
    var pg = $('#app section.pg.pg-e'); if (!pg) return; var F0 = [], Pz = [], M = [], C = [], A = [], Dk = [], onde = '';
    $$(':scope > *', pg).forEach(function (e) {
      if (e.classList.contains('og')) return; var t = e.matches('h3.ev-h') ? e.textContent.trim().toLowerCase() : '';
      if (t) onde = /for[çc]a/.test(t) ? 'f' : /cardio|teste/.test(t) ? 'c' : '';
      var tt = ($('h2,h3,b', e) || {}).textContent || '';
      if (e.id === 'avAluno' || /^avalia[çc][ãa]o f/i.test(tt)) { A.push(e); onde = ''; } else if (e.classList.contains('ev-dicas')) { Dk.push(e); onde = ''; } else if (/^s[ée]ries por m/i.test(tt.trim())) M.push(e); else if (H.classList.contains('jo-on') && e.classList.contains('ev-c') && /^peso$/i.test(tt.trim())) Pz.push(e);   /* o peso já está no gráfico da abertura */
      else if (/zonas de freq/i.test(tt) || onde === 'c') C.push(e); else if (onde === 'f') F0.push(e);
    });
    var gs = [], faz = function (k, t, s, L) { var g = $(':scope > .og[data-og="' + k + '"]', pg); if (!L.length) { if (g) { if (dentro(g).children.length) gs.push(g); else g.remove(); } return; } g = gaveta(k, t, s); if (g.parentElement === pg && k !== 'prot-e') dentro(g).textContent = ''; guardar(g, L); gs.push(g); };
    var nx = F0.filter(function (e) { return e.classList.contains('ev-x'); }).length, nr = F0.filter(function (e) { return e.classList.contains('ev-x') && /recorde/i.test(e.textContent); }).length;
    faz('forca', 'Força', nr ? nr + (nr === 1 ? ' recorde' : ' recordes') : nx + (nx === 1 ? ' exercício' : ' exercícios'), F0);
    faz('peso', 'Pesagens', Pz[0] ? (Pz[0].querySelector('.ts-d') || {}).textContent || '' : (($('summary small', $(':scope > .og[data-og="peso"]', pg) || D.createElement('i')) || {}).textContent || ''), Pz);
    faz('musc', 'Séries por músculo', 'esta semana', M);
    faz('cardio', 'Cardio e testes', '', C);
    faz('aval', 'Avaliação física', A[0] ? ((A[0].textContent.match(/\d\d\/\d\d/) || [''])[0]) : ($('summary small', $(':scope > .og[data-og="aval"]', pg) || D.createElement('i')) || {}).textContent || '', A);
    faz('dicas', 'Como continuar evoluindo', '', Dk);
    var pr = $(':scope > .og[data-og="prot-e"]', pg); if (pr) gs.push(pr); if (gs.length) ordem(pg, gs);
  }

  /* ---------- Evolução | Feedback numa chave no topo, e a ajuda junta no fim ---------- */
  function topo() {
    var id = marcada(), he = $('#sxHeroi'), sg = $('#ogSeg'), ev = id === 'tb-e' || id === 'tb-f';
    if (!ev) { if (sg) sg.remove(); } else if (he) {
      if (!sg) { sg = D.createElement('div'); sg.id = 'ogSeg'; sg.className = 'og-seg'; sg.setAttribute('role', 'group'); sg.setAttribute('aria-label', 'Evolução ou feedback'); sg.innerHTML = '<button type="button" data-t="tb-e">Progresso</button><button type="button" data-t="tb-f">Feedback da semana<i class="og-pt" hidden></i></button>'; sg.onclick = function (e) { var b = e.target.closest('button'); if (b && !b.classList.contains('on')) { ir(b.dataset.t); setTimeout(function () { var n = $('#ogSeg .on'); if (n) n.focus({ preventScroll: true }); }, 60); } }; }
      if (he.firstElementChild !== sg) he.insertBefore(sg, he.firstChild);
      $$('button', sg).forEach(function (b) { var on = b.dataset.t === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    }
    var d = D.getElementById('fbDot'), le = $('#app .tabbar label[for="tb-e"]'), pende = !!d && !d.hidden;
    if (le && d) { var p = $('.og-pt', le); if (!p) { p = D.createElement('i'); p.className = 'tbdot og-pt'; le.insertBefore(p, le.lastChild); } if (p.hidden === pende) p.hidden = !pende; }
    var ps = $('#ogSeg .og-pt'); if (ps && ps.hidden === pende) ps.hidden = !pende;
    /* ajuda numa gaveta só */
    var fim = D.getElementById('sxFim'); if (fim) { var gd = D.getElementById('gdW'), aj = $('a.ajuda'), L = [gd, aj].filter(Boolean); if (L.length) { var g = gaveta('ajuda', 'Ajuda', ''); guardar(g, L); if (fim.lastElementChild !== g) fim.appendChild(g); } }
  }

  /* endereço antigo da aba Protocolo (guia, avisos): abre o texto na aba do assunto */
  function desvio() { if (marcada() !== 'tb-p') return; var n = tipo() === 'nutricao'; ir(n ? 'tb-d' : 'tb-t'); setTimeout(function () { var g = $('#app .og[data-og="' + (n ? 'prot-d' : 'prot-t') + '"]'); if (g) g.scrollIntoView({ block: 'start' }); }, 80); }

  var obs = new MutationObserver(function () { pedir(); }), espera = 0;
  function arrumar() {
    espera = 0; obs.disconnect();
    try { if ($('#app .tabbar')) { H.classList.add('sl-org-ok'); protocolo(); treino(); dieta(); evolucao(); topo(); desvio(); } } catch (e) { console.error('organiza', e); }
    obs.observe(app, { childList: true, subtree: true });
  }
  function pedir() { if (!espera) espera = requestAnimationFrame(arrumar); }
  D.addEventListener('change', function (e) { if (e.target && e.target.name === 'tab') setTimeout(pedir, 0); }, true);

  var A = 'html.sl-org #app #tb-f:checked~.tabbar label[for=tb-e]', st = D.createElement('style');
  st.textContent = 'html.sl-org #app .tabbar label[for=tb-f],html.sl-org #app .tabbar label[for=tb-p]{display:none!important}' +
    A + '{color:var(--sx-ink,var(--ink))!important;font-weight:600}' + A + ' svg{color:var(--im-luz,var(--accent))}' +
    /* o aviso de feedback aparece uma vez, na primeira aba; na Evolução a chave já leva até ele. Hábitos ficam num lugar só */
    'html.sl-org:not([data-plano=nutricao]) #app #tb-d:checked~main #mgAv,html.sl-org #app #tb-e:checked~main #mgAv,html.sl-org #app #tb-f:checked~main #mgAv{display:none!important}html.sl-org:not([data-plano=nutricao]) #app .pg-d .hb{display:none}' +
    'html.sl-org #app #tb-f:checked~main #ppAv,html.sl-org #app #tb-e:checked~main #ppAv,html.sl-org #app #tb-d:checked~main #ppAv{display:none}' +
    'html.sl-org #app .atv-c{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;align-items:center}html.sl-org #app .atv-c>b,html.sl-org #app .atv-c>span{grid-column:1;margin:0}html.sl-org #app .atv-c>span{font-size:13px;line-height:1.35}html.sl-org #app .atv-c>.bt{grid-column:2;grid-row:1/3;width:auto;min-height:44px;margin:0;padding:0 18px}html.sl-org #app .atv-c>.atv-f,html.sl-org #app .atv-c>:not(b):not(span):not(.bt){grid-column:1/-1}' +
    /* gavetas vizinhas formam um painel só, separadas por linhas finas */
    '.og{position:relative;margin:0;background:var(--sx-card,var(--card));color:var(--sx-ink,var(--ink));box-shadow:inset 1px 0 0 var(--sx-edge,var(--rule)),inset -1px 0 0 var(--sx-edge,var(--rule)),inset 0 -1px 0 var(--sx-edge,var(--rule))}.og:not(.og+.og){margin-top:12px;border-radius:24px 24px 0 0;box-shadow:inset 1px 0 0 var(--sx-edge,var(--rule)),inset -1px 0 0 var(--sx-edge,var(--rule)),inset 0 -1px 0 var(--sx-edge,var(--rule)),inset 0 1px 0 var(--sx-edge2,var(--rule))}.og.og.og:not(:has(+.og)){border-bottom-left-radius:24px;border-bottom-right-radius:24px;margin-bottom:12px}' +
    '.og>summary{display:grid;grid-template-columns:minmax(0,1fr) auto 14px;align-items:center;gap:14px;min-height:60px;padding:8px 20px;list-style:none;cursor:pointer;-webkit-tap-highlight-color:transparent}.og>summary::-webkit-details-marker{display:none}.og>summary b{font-size:17px;font-weight:500;letter-spacing:-.02em}.og>summary small{font-size:14.5px;font-variant-numeric:tabular-nums;color:var(--sx-mut,var(--ink-2));white-space:nowrap}.og>summary small[hidden]{display:block;visibility:hidden;width:0}' +
    '.og>summary::after{content:"";grid-column:3;width:8px;height:8px;margin-top:-4px;border:solid var(--sx-mut,var(--ink-2));border-width:0 1.5px 1.5px 0;transform:rotate(45deg);transition:transform .35s cubic-bezier(.16,1,.3,1)}.og[open]>summary::after{transform:translateY(4px) rotate(225deg)}.og[open]>summary b{font-weight:600}' +
    '.og-c{padding:0 10px 14px}.og-c>*:first-child{margin-top:0!important}html:not(.gl-rm) .og[open]>.og-c{animation:ogAbre .5s cubic-bezier(.16,1,.3,1)}@keyframes ogAbre{from{opacity:0;filter:blur(8px);transform:translateY(-6px)}}#app .og .gd{margin:0}#app section.pg-t>.og,#app section.pg-d>.og{margin-left:0;margin-right:0}html.sl-org #app details.sn-bl{margin:12px 0 0}' +
    '.og-seg{display:flex;gap:26px;margin:4px 0 18px;border-bottom:1px solid var(--sx-edge2,var(--rule))}.og-seg button{position:relative;min-height:52px;padding:0;border:0;background:none;color:var(--sx-mut,var(--ink-2));font:inherit;font-size:19px;font-weight:400;letter-spacing:-.03em;cursor:pointer}.og-seg button.on{color:var(--sx-ink,var(--ink));font-weight:600}.og-seg button.on::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background:var(--im-luz,var(--accent))}.og-seg .og-pt{position:absolute;top:13px;right:-10px;width:7px;height:7px;border-radius:50%;background:var(--im-luz,#e5484d)}.og-seg button.on .og-pt{display:none}@media (max-width:350px){.og-seg{gap:18px}.og-seg button{font-size:17px}}' +
    '@media (prefers-reduced-motion:reduce){.og>summary::after{transition:none}.og[open]>.og-c{animation:none!important}}';
  D.head.appendChild(st);
  window.SL_ORG = { arrumar: arrumar, abertas: abertas };
  pedir();
})();
