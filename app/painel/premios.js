/* Seu Logbook · premiações (painel do profissional).
   O profissional cria uma disputa com prêmio para os alunos: pontos pelos registros do app (treino, dieta, hábitos, feedback).
   Modelos: "rank" (quem soma mais pontos) e "meta" (quem chegar aos pontos combinados, ganha).
   Fica em CFG.premios; o placar é calculado aqui, com os registros de cada aluno, e vai na página de cada participante (campo prem).
   Peso e medidas nunca entram no placar nem aparecem para os outros alunos. */
(function () {
  'use strict';
  if (typeof CFG === 'undefined' || typeof ALUNOS === 'undefined' || typeof openSheet !== 'function') return;
  var $ = function (id) { return document.getElementById(id); };
  var E = function (t) { return esc(t); };
  var okD = function (d) { return /^\d{4}-\d\d-\d\d$/.test(d); };
  var TROFEU = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4"/><path d="M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4"/><path d="M8.5 20h7"/><path d="M10 17h4"/></svg>';
  var REGRAS = [['tr', 'Treino registrado', 3], ['dt', 'Dia com todas as refeições marcadas', 2], ['hb', 'Dia com todos os hábitos', 1], ['fb', 'Feedback da semana enviado', 3]];
  var lista = function () { return Array.isArray(CFG.premios) ? CFG.premios.filter(function (p) { return p && p.id && okD(p.ini) && okD(p.fim); }) : []; };
  var ativa = function () { var h = todayISO(); return lista().filter(function (p) { return p.fim >= h; }).sort(function (a, b) { return a.ini < b.ini ? 1 : -1; })[0] || null; };
  /* a que terminou há pouco continua aparecendo (resultado e entrega do prêmio) por 10 dias */
  var recente = function () { var h = todayISO(), d = maisDias(h, -10); return lista().filter(function (p) { return p.fim < h && p.fim >= d; }).sort(function (a, b) { return a.fim < b.fim ? 1 : -1; })[0] || null; };
  var vigente = function () { return ativa() || recente(); };
  var nomeCurto = function (a) { var n = String((a.dados && a.dados.nome) || 'Aluno').trim().split(/\s+/); return n[0] + (n.length > 1 ? ' ' + n[n.length - 1][0].toUpperCase() + '.' : ''); };
  function participantes(P) {
    var T = ALUNOS.filter(function (a) { return a && !a.exemplo && !a._modelo && !a.proprio; });
    if (Array.isArray(P.quem)) return T.filter(function (a) { return P.quem.indexOf(a.id) >= 0; });
    return T.filter(function (a) { try { return ativo(a); } catch (e) { return true; } });
  }
  function conta(a, P) {
    var R = a.registros || {}, h = todayISO(), fim = P.fim < h ? P.fim : h, den = function (d) { return d >= P.ini && d <= fim; }, T = {}, nD = 0, nH = 0, nF = 0;
    (R.treinos || []).forEach(function (t) { var d = String(t.data || '').slice(0, 10); if (den(d) && ((t.exs || []).length || (t.cardio || []).length)) T[d] = 1; });
    var H = (a.dieta && Array.isArray(a.dieta.hab) ? a.dieta.hab : []).filter(function (x) { return x && x.id; }).map(function (x) { return x.id; });
    Object.keys(R.dieta || {}).forEach(function (d) { var r = R.dieta[d]; if (!r || !den(d)) return;
      if (r.total > 0 && (r.feitas || []).length >= r.total) nD++;
      if (r.habOn && H.length && H.every(function (i) { return (r.hab || []).indexOf(i) >= 0; })) nH++; });
    (R.feedbacks || []).forEach(function (f) { if (den(String(f.data || '').slice(0, 10))) nF++; });
    var nT = Object.keys(T).length, p = P.pts || {};
    var det = [nT ? plur(nT, 'treino') : '', nD ? plur(nD, 'dia') + ' de dieta' : '', nH ? plur(nH, 'dia') + ' de hábitos' : '', nF ? plur(nF, 'feedback') : ''].filter(Boolean).slice(0, 2).join(' · ') || 'sem registros ainda';
    return { pts: nT * (+p.tr || 0) + nD * (+p.dt || 0) + nH * (+p.hb || 0) + nF * (+p.fb || 0), det: det };
  }
  var _cache = null;
  function placar(P) {
    var k = P.id + ':' + (P.mudou || 0) + ':' + ALUNOS.length + ':' + Math.floor(Date.now() / 4000);
    if (_cache && _cache.k === k) return _cache.L;
    var L = participantes(P).map(function (a) { var c = conta(a, P); return { a: a, n: nomeCurto(a), pts: c.pts, det: c.det }; })
      .sort(function (x, y) { return y.pts - x.pts || (x.n < y.n ? -1 : 1); });
    L.forEach(function (x, i) { x.pos = i && L[i - 1].pts === x.pts ? L[i - 1].pos : i + 1; x.ok = P.mod === 'meta' && x.pts >= (+P.meta || 0); });
    _cache = { k: k, L: L }; return L;
  }
  var prazo = function (P) { var h = todayISO(), n = difDias(h, P.fim); return P.fim < h ? 'Terminou em ' + dataCheia(P.fim) : P.ini > h ? 'Começa em ' + dataCheia(P.ini) : n === 0 ? 'Termina hoje' : 'Faltam ' + plur(n, 'dia'); };
  var linha = function (x, eu) { return '<div class="pm-l' + (eu ? ' eu' : '') + (x.ok ? ' ok' : '') + '"><i>' + x.pos + 'º</i><b>' + E(x.n) + '<small>' + E(x.det) + '</small></b><span>' + x.pts + ' pts</span></div>'; };
  var premioTxt = function (P) { return '<div class="pm-pr"><b>' + E(P.mod === 'meta' ? 'Quem chegar a ' + (+P.meta || 0) + ' pontos: ' + (P.p1 || 'prêmio a combinar') : '1º lugar: ' + (P.p1 || 'prêmio a combinar')) + '</b>' + (P.po ? '<span>' + E(P.po) + '</span>' : '') + '</div>'; };

  function bloco() {
    var P = vigente();
    if (!P) return '<div class="block pm-b0" id="pmB"><div><b>Premiação</b><span class="note">Uma disputa saudável entre os alunos, com prêmio: pontos por treino, dieta, hábitos e feedback registrados.</span></div><div class="btns"><button class="btn btn-line" type="button" data-act="pmNova">Criar premiação</button></div></div>';
    var L = placar(P), fim = P.fim < todayISO();
    return '<div class="block" id="pmB"><div class="pm-top"><span class="pm-ic">' + TROFEU + '</span><div><div class="pm-k">Premiação · ' + E(prazo(P)) + '</div><div class="pm-t">' + E(P.nome) + '</div></div></div>' + premioTxt(P) +
      (L.length ? '<div class="pm-rk">' + L.slice(0, 3).map(function (x) { return linha(x); }).join('') + '</div>' : '<p class="note" style="margin-top:10px">Nenhum aluno participando ainda.</p>') +
      '<div class="btns" style="margin-top:12px"><button class="btn btn-ink" type="button" data-act="pmRank">' + (fim ? 'Ver o resultado' : 'Ver ranking completo') + '</button>' + (fim ? '<button class="btn btn-line" type="button" data-act="pmNova">Criar outra</button>' : '<button class="btn btn-line" type="button" data-act="pmEditar">Editar</button>') + '</div>' +
      '<p class="note" style="margin-top:10px">' + plur(L.length, 'participante') + (fim && P.entregue ? ' · prêmio entregue' : '') + ' · ' + (P.ver === 'pos' ? 'cada aluno vê só a própria posição' : 'os alunos veem o ranking pelo primeiro nome') + '</p></div>';
  }
  function pintar() {
    try {
      if (typeof UI === 'undefined' || UI.tab !== 'alunos' || UI.alunoId) return;
      var h = document.querySelector('section.head'); if (!h) return;
      var velho = $('pmB'), novo = bloco(); if (velho) { if (velho._h === novo) return; velho.remove(); }
      var depois = document.querySelector('.mp-b') || h; depois.insertAdjacentHTML('afterend', novo); $('pmB')._h = novo;
    } catch (e) {}
  }

  function abrir(P0) {
    var ed = !!P0, h = todayISO(), P = ed ? JSON.parse(JSON.stringify(P0)) : { id: uid(), nome: '', mod: 'rank', ini: h, fim: maisDias(h, 29), pts: { tr: 3, dt: 2, hb: 1, fb: 3 }, p1: '', po: '', meta: 60, quem: 'todos', ver: 'nomes' };
    var T = ALUNOS.filter(function (a) { return a && !a.exemplo && !a._modelo && !a.proprio; }), esc_ = Array.isArray(P.quem);
    openSheet({ title: ed ? 'Editar premiação' : 'Criar premiação', tall: true,
      body: '<div class="form"><label class="campo full">Nome<input id="pmN" maxlength="40" value="' + E(P.nome) + '" placeholder="ex.: Janeiro firme"></label>' +
        '<label class="campo full">Modelo<select id="pmM"><option value="rank"' + (P.mod === 'rank' ? ' selected' : '') + '>Ranking da turma (quem soma mais pontos)</option><option value="meta"' + (P.mod === 'meta' ? ' selected' : '') + '>Meta para todos (quem chegar lá, ganha)</option></select></label>' +
        '<label class="campo">Começa<input type="date" id="pmI" value="' + E(P.ini) + '"></label><label class="campo">Termina<input type="date" id="pmF" value="' + E(P.fim) + '"></label></div>' +
        '<p class="lbl" style="margin:14px 0 2px">O que vale ponto</p><div class="pm-rg">' + REGRAS.map(function (r) { return '<label><span>' + r[1] + '</span><input type="number" inputmode="numeric" min="0" max="50" id="pmP_' + r[0] + '" value="' + E((P.pts || {})[r[0]] == null ? r[2] : P.pts[r[0]]) + '" aria-label="Pontos: ' + r[1] + '"></label>'; }).join('') + '</div>' +
        '<div class="form" style="margin-top:12px"><label class="campo full" id="pmMetaL"' + (P.mod === 'meta' ? '' : ' hidden') + '>Pontos para ganhar<input type="number" inputmode="numeric" min="1" max="9999" id="pmMeta" value="' + E(P.meta || 60) + '"></label>' +
        '<label class="campo full"><span id="pmP1L">' + (P.mod === 'meta' ? 'Prêmio de quem chegar lá' : 'Prêmio do 1º lugar') + '</span><input id="pmP1" maxlength="80" value="' + E(P.p1) + '" placeholder="ex.: um mês de consultoria"></label>' +
        '<label class="campo full">Outros prêmios (opcional)<input id="pmPO" maxlength="120" value="' + E(P.po) + '" placeholder="ex.: 2º e 3º: avaliação física completa"></label>' +
        '<label class="campo full">Quem participa<select id="pmQ"><option value="todos"' + (esc_ ? '' : ' selected') + '>Todos os alunos ativos</option><option value="esc"' + (esc_ ? ' selected' : '') + '>Escolher alunos</option></select></label></div>' +
        '<div class="pm-al" id="pmAl"' + (esc_ ? '' : ' hidden') + '>' + T.map(function (a) { return '<label><input type="checkbox" value="' + E(a.id) + '"' + (!esc_ || P.quem.indexOf(a.id) >= 0 ? ' checked' : '') + '><span>' + E((a.dados && a.dados.nome) || 'Aluno') + '</span></label>'; }).join('') + '</div>' +
        '<div class="form" style="margin-top:12px"><label class="campo full">O que o aluno vê<select id="pmV"><option value="nomes"' + (P.ver !== 'pos' ? ' selected' : '') + '>Ranking com o primeiro nome de cada um</option><option value="pos"' + (P.ver === 'pos' ? ' selected' : '') + '>Só a própria posição</option></select></label></div>' +
        '<p class="note">Os pontos saem dos registros do app e o placar é atualizado sempre que este app sincroniza. Peso e medidas nunca aparecem para os outros alunos.</p>',
      foot: (ed ? '<button class="btn btn-line" type="button" data-act="pmFim">Encerrar</button>' : '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button>') + '<button class="btn btn-ink" type="button" id="pmOk">' + (ed ? 'Salvar' : 'Criar e avisar os alunos') + '</button>',
      onMount: function () {
        $('pmM').onchange = function () { var m = $('pmM').value === 'meta'; $('pmMetaL').hidden = !m; $('pmP1L').textContent = m ? 'Prêmio de quem chegar lá' : 'Prêmio do 1º lugar'; };
        $('pmQ').onchange = function () { $('pmAl').hidden = $('pmQ').value !== 'esc'; };
        $('pmOk').onclick = async function () {
          var nome = $('pmN').value.trim().slice(0, 40), i = $('pmI').value, f = $('pmF').value;
          if (!nome) { toast('Dê um nome à premiação'); return $('pmN').focus(); }
          if (!okD(i) || !okD(f) || f < i) return toast('Confira as datas'); if (f < todayISO()) return toast('O fim precisa ser hoje ou depois');
          var pts = {}; REGRAS.forEach(function (r) { pts[r[0]] = Math.max(0, Math.min(50, Math.round(num($('pmP_' + r[0]).value) || 0))); });
          if (!REGRAS.some(function (r) { return pts[r[0]] > 0; })) return toast('Pelo menos um item precisa valer ponto');
          var mod = $('pmM').value === 'meta' ? 'meta' : 'rank', meta = Math.round(num($('pmMeta').value) || 0); if (mod === 'meta' && !(meta >= 1)) return toast('Escreva quantos pontos são a meta');
          var quem = 'todos'; if ($('pmQ').value === 'esc') { quem = [].slice.call(document.querySelectorAll('#pmAl input:checked')).map(function (c) { return c.value; }); if (!quem.length) return toast('Escolha pelo menos um aluno'); }
          P.nome = nome; P.mod = mod; P.ini = i; P.fim = f; P.pts = pts; P.meta = meta; P.p1 = $('pmP1').value.trim().slice(0, 80); P.po = $('pmPO').value.trim().slice(0, 120); P.quem = quem; P.ver = $('pmV').value === 'pos' ? 'pos' : 'nomes'; P.mudou = Date.now(); delete P.entregue;
          CFG.premios = lista().filter(function (x) { return x.id !== P.id; }).concat([P]).slice(-12);
          $('pmOk').disabled = true; try { await saveCfg(); } catch (e) {}
          _cache = null; closeSheet(); render(); toast(ed ? 'Premiação atualizada' : 'Premiação criada. Já aparece no app dos alunos.');
          publicarTodos(ed ? '' : 'prem');
        };
      } });
  }
  function rank() {
    var P = vigente(); if (!P) return; var L = placar(P), fim = P.fim < todayISO();
    openSheet({ title: P.nome, tall: true,
      body: '<div class="pm-k">' + E(prazo(P)) + ' · ' + E(dataCheia(P.ini)) + ' a ' + E(dataCheia(P.fim)) + '</div>' + premioTxt(P) +
        '<div class="pm-rk">' + (L.map(function (x) { return linha(x); }).join('') || '<p class="note">Nenhum participante.</p>') + '</div>' +
        '<p class="lbl" style="margin:16px 0 2px">Como pontua</p><div class="pm-rg">' + REGRAS.filter(function (r) { return +(P.pts || {})[r[0]] > 0; }).map(function (r) { return '<div><span>' + r[1] + '</span><b>' + P.pts[r[0]] + ' pts</b></div>'; }).join('') + '</div>',
      foot: fim ? '<button class="btn btn-line" type="button" data-act="closeSheet">Fechar</button><button class="btn btn-ink" type="button" data-act="pmEntregue">' + (P.entregue ? 'Prêmio entregue' : 'Marcar prêmio entregue') + '</button>' : '<button class="btn btn-line" type="button" data-act="closeSheet">Fechar</button><button class="btn btn-ink" type="button" data-act="pmEditar">Editar</button>' });
  }
  /* manda o placar novo para a página de cada participante (a publicação pula sozinha quem não mudou) */
  var _pub = 0;
  async function publicarTodos(aviso) {
    var P = vigente(); if (!P || typeof publicarPortal !== 'function') return;
    var L = participantes(P).filter(function (a) { return a.portal && a.portal.ativo; });
    for (var i = 0; i < L.length; i++) { try { await publicarPortal(L[i]); if (aviso) { try { pushAlunoAvisar(L[i], aviso); } catch (e) {} } } catch (e) {} }
  }
  function agendar() { clearTimeout(_pub); _pub = setTimeout(function () { _cache = null; publicarTodos(''); pintar(); }, 20000); }

  ACT.pmNova = function () { abrir(null); };
  ACT.pmEditar = function () { var P = ativa(); if (P) { closeSheet(); setTimeout(function () { abrir(P); }, 60); } };
  ACT.pmRank = function () { rank(); };
  ACT.pmFim = async function () {
    var P = ativa(); if (!P) return; if (!confirm('Encerrar a premiação "' + P.nome + '" agora?')) return;
    var o = maisDias(todayISO(), -1); if (P.ini > o) CFG.premios = lista().filter(function (x) { return x.id !== P.id; }); else { P.fim = o; P.mudou = Date.now(); }
    try { await saveCfg(); } catch (e) {} _cache = null; closeSheet(); render(); toast('Premiação encerrada'); publicarTodos('');
  };
  ACT.pmEntregue = async function () { var P = recente(); if (!P) return; P.entregue = !P.entregue; P.mudou = Date.now(); try { await saveCfg(); } catch (e) {} closeSheet(); render(); toast(P.entregue ? 'Prêmio marcado como entregue' : 'Marcação retirada'); };

  var r0 = window.render;
  window.render = function () { var r = r0.apply(this, arguments); pintar(); return r; };
  /* registro novo de qualquer aluno muda o placar de todos */
  var jr0 = window.juntarRegistro;
  if (typeof jr0 === 'function') window.juntarRegistro = function () { var r = jr0.apply(this, arguments); try { if (vigente()) agendar(); } catch (e) {} return r; };
  /* o que vai na página do aluno */
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) {
    var S = mp0.apply(this, arguments);
    try {
      var P = vigente(); if (!P || !S) return S;
      var L = placar(P), eu = L.filter(function (x) { return x.a.id === a.id; })[0]; if (!eu) return S;
      var top = P.ver === 'pos' ? [] : L.slice(0, 10).map(function (x) { return { p: x.pos, n: x.a.id === a.id ? '' : x.n, pts: x.pts, det: x.det, eu: x.a.id === a.id ? 1 : 0 }; });
      if (P.ver !== 'pos' && eu.pos > 10) top.push({ p: eu.pos, n: '', pts: eu.pts, det: eu.det, eu: 1 });
      S.prem = { id: P.id, nome: P.nome, mod: P.mod, ini: P.ini, fim: P.fim, p1: P.p1 || '', po: P.po || '', meta: P.mod === 'meta' ? +P.meta || 0 : 0, pts: P.pts, n: L.length, lider: L.length ? L[0].pts : 0,
        eu: { pos: eu.pos, pts: eu.pts, det: eu.det }, top: top, entregue: P.entregue ? 1 : 0 };
    } catch (e) {}
    return S;
  };

  var st = document.createElement('style');
  st.textContent = [
    '.pm-b0{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.pm-b0>div:first-child{min-width:0;flex:1 1 200px}.pm-b0 b{display:block;font-size:14px}.pm-b0 .note{display:block;margin-top:2px}.pm-b0 .btns{margin:0;flex:0 0 auto}',
    '#pmB{margin:0 0 12px}',
    '.pm-top{display:flex;align-items:center;gap:12px}.pm-ic{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:var(--on-accent)}.pm-ic svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
    '.pm-k{font:500 10px/1.3 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--sx-mut,var(--ink-2))}.pm-t{font-size:21px;font-weight:600;letter-spacing:-.01em;margin:3px 0 0}',
    '.pm-pr{margin-top:12px;padding:12px 14px;border-radius:16px;border:1px solid var(--sx-edge2,var(--rule));background:var(--sx-glass,var(--paper))}.pm-pr b{display:block;font-size:15px}.pm-pr span{display:block;font-size:13px;color:var(--sx-mut,var(--ink-2));margin-top:2px}',
    '.pm-rk{display:grid;gap:6px;margin-top:12px}.pm-l{display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,transparent)}',
    '.pm-l i{font-style:normal;font:600 13px "JetBrains Mono",ui-monospace,monospace;color:var(--sx-mut,var(--ink-2))}.pm-l b{font-weight:600;font-size:15px;min-width:0}.pm-l span{font:600 14px "JetBrains Mono",ui-monospace,monospace;white-space:nowrap}',
    '.pm-l small{display:block;font-size:12px;font-weight:400;color:var(--sx-mut,var(--ink-2));margin-top:1px}.pm-l.ok{border-color:var(--accent)}',
    '.pm-rg{display:grid}.pm-rg>div,.pm-rg>label{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--sx-edge,var(--rule));font-size:14px}.pm-rg>:last-child{border:0}.pm-rg b{font:600 13px "JetBrains Mono",ui-monospace,monospace;white-space:nowrap}',
    '.pm-rg input{width:68px;flex:none;text-align:center}',
    '.pm-al{display:grid;gap:2px;margin-top:8px;max-height:220px;overflow:auto;padding:4px 2px}.pm-al label{display:flex;align-items:center;gap:10px;padding:8px 4px;font-size:14px}.pm-al input{width:22px;height:22px;flex:none}'
  ].join('');
  document.head.appendChild(st);
  pintar();
  window.SL_premios = { placar: placar, vigente: vigente, publicarTodos: publicarTodos };
})();
