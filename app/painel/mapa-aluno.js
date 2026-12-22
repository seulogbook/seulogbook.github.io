/* Seu Logbook · mapa muscular da sessão no app do aluno ("atleta de partículas")
   Mostra, no treino do dia escolhido, quais músculos trabalham e quanto: o corpo é feito de pontos de luz, mais densos e
   claros onde há mais séries. Tocar num músculo aproxima a câmera e abre o detalhe: quanto ele é exigido, como trabalha
   e em quais exercícios. "Prévia do treino" passa a sessão exercício por exercício.
   Dados: SNAP.treino[dia].ex (pm = músculos principais, sm = auxiliares, que contam meia série) e SNAP.musc (nomes). */
(function () {
  'use strict';
  if (typeof montar !== 'function' || typeof SNAP === 'undefined') return;
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var parado = function () { return RM.matches || /\b(rm|leve|sem-mov)\b/.test(document.documentElement.className); };
  /* ---------- corpo: regiões (mesmas do mapa da semana), frente e costas ---------- */
  var ombro = 'M66 70q-18 2-21 22q0 11 5 17q12-8 17-24q2-9-1-15z', braco = 'M48 112q-7 18-4 38q7 5 14-1q5-20-2-38q-4-3-8 1z', ante = 'M43 156q-8 22-5 48q6 5 12 0q7-22 8-50q-8 5-15 2z';
  var BASE = [['', 'M84 34a16 20 0 1 0 32 0a16 20 0 1 0 -32 0z', 1], ['', 'M92 52h16v12h-16z', 1], ['', 'M40 208q-6 10-2 22q6 4 10-2q3-10 1-20z', 2], ['', 'M70 354q-4 10-2 18h20q0-10-3-18z', 2], ['', 'M74 264q-3 8-1 16q8 4 16 0q2-8-1-16q-7 4-14 0z', 2]];
  var LADOS = {
    f: BASE.concat([['traps', 'M90 58q-8 6-22 10l20 3z', 2], ['shoulders', ombro, 2], ['chest', 'M69 75h29v33q-15 9-28 0q-6-14-1-33z', 2], ['biceps', braco, 2], ['forearms', ante, 2], ['abdominals', 'M85 114q15 6 30 0l-2 62q-13 8-26 0z', 1], ['abdominals', 'M70 112q6 6 12 4l2 58q-9-3-12-14q-4-24-2-48z', 2], ['abductors', 'M68 176q-5 14-1 30l6-26z', 2], ['quadriceps', 'M71 182q-5 40 1 78q10 8 20 0q5-34-2-70q-9-6-19-8z', 2], ['adductors', 'M93 192l6 0v56q-5-10-6-56z', 2], ['calves', 'M73 284q-5 32 2 64q5 4 10 0q5-36 2-64q-7-5-14 0z', 2]]),
    c: BASE.concat([['traps', 'M100 54l-16 15l-20 4l24 9l12-6l12 6l24-9l-20-4z', 1], ['shoulders', ombro, 2], ['middle back', 'M88 85l12-6l12 6l-8 42l-4 6l-4-6z', 1], ['lats', 'M68 90l18-2l10 44l2 26q-18-9-26-30q-5-20-4-38z', 2], ['triceps', braco, 2], ['forearms', ante, 2], ['lower back', 'M90 150h20l2 28h-24z', 1], ['glutes', 'M70 180q-5 26 6 36q14 5 23-6v-28q-15-6-29-2z', 2], ['abductors', 'M68 176q-5 14-1 30l4-24z', 2], ['hamstrings', 'M70 222q-3 24 4 44q9 6 18 0q5-22 4-46q-14 6-26 2z', 2], ['calves', 'M72 280q-7 26 2 68q6 4 12 0q9-44 2-68q-8-6-16 0z', 2]])
  };
  var SO_F = { chest: 1, biceps: 1, abdominals: 1, quadriceps: 1, adductors: 1 }, SO_C = { 'middle back': 1, lats: 1, triceps: 1, 'lower back': 1, glutes: 1, hamstrings: 1 };
  var NOME = { chest: 'Peitoral', shoulders: 'Ombros', triceps: 'Tríceps', biceps: 'Bíceps', forearms: 'Antebraço', traps: 'Trapézio', lats: 'Dorsal', 'middle back': 'Meio das costas', 'lower back': 'Lombar', abdominals: 'Abdômen', glutes: 'Glúteos', quadriceps: 'Quadríceps', hamstrings: 'Posteriores de coxa', calves: 'Panturrilhas', adductors: 'Adutores', abductors: 'Abdutores' };
  var FUNC = { chest: 'Empurra e fecha os braços à frente do corpo. É o motor dos supinos, crucifixos e flexões.', shoulders: 'Levanta o braço para a frente, para o lado e para trás. Motor dos desenvolvimentos e elevações; ajuda em supinos e remadas.', triceps: 'Estende o cotovelo. Fecha o movimento de supinos e desenvolvimentos e trabalha sozinho nas extensões.', biceps: 'Dobra o cotovelo e gira a palma da mão para cima. Motor das roscas; ajuda em remadas e puxadas.', forearms: 'Fecha a mão e firma o punho. Trabalha em tudo o que você segura: puxadas, remadas e levantamentos.', traps: 'Eleva e junta as escápulas. Motor do encolhimento; firma os ombros em remadas, terra e elevações.', lats: 'Puxa o braço para baixo e para trás. Motor das puxadas, barras e remadas.', 'middle back': 'Junta as escápulas. Trabalha forte nas remadas e no fim das puxadas.', 'lower back': 'Mantém a coluna firme e estende o tronco. Motor do terra e do bom-dia; segura agachamentos e remadas curvadas.', abdominals: 'Flexiona e trava o tronco. Motor dos abdominais; firma quase todo exercício em pé ou com carga.', glutes: 'Estende e gira o quadril. Motor da elevação pélvica, do terra e da saída do fundo do agachamento.', quadriceps: 'Estende o joelho. Motor de agachamentos, leg press, avanços e cadeira extensora.', hamstrings: 'Dobra o joelho e ajuda a estender o quadril. Motor da mesa flexora, do stiff e do terra romeno.', calves: 'Estende o tornozelo, a ponta do pé. Motor das elevações de panturrilha; ajuda em saltos e corridas.', adductors: 'Fecha as pernas e ajuda o quadril. Trabalha na cadeira adutora e no fundo de agachamentos e avanços.', abductors: 'Abre a perna e firma o quadril. Motor da cadeira abdutora; mantém o joelho alinhado em agachamentos e avanços.' };
  var COR = ['rgba(255,255,255,.1)', '#4a69b8', '#7da7ff', '#cfe6ff'];
  var botaoLado = function (b, on) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.style.background = on ? '#a9c4ff' : 'transparent'; b.style.color = on ? '#0a0d14' : '#f2f5fb'; };
  var nomeDe = function (m) { return (SNAP.musc || {})[m] || NOME[m] || m; };
  var num1 = function (v) { return (Math.round(v * 10) / 10).toLocaleString('pt-BR'); };
  var seriesTxt = function (v) { return num1(v) + (v > 0 && v < 2 ? ' série' : ' séries'); };
  /* ---------- sessão do dia: carga por músculo ---------- */
  function sessao(k) {
    var d = (SNAP.treino || {})[k], X = (d && d.ex) || [], C = {}, EX = [];
    X.forEach(function (x, i) { var s = +(x.vs || x.series) || 0; if (!s) return; var e = { i: i, n: x.n || 'Exercício', s: s, reps: x.reps || '', pm: (x.pm || []).slice(), sm: (x.sm || []).slice() }; EX.push(e);
      e.pm.forEach(function (m) { C[m] = (C[m] || 0) + s; }); e.sm.forEach(function (m) { C[m] = (C[m] || 0) + s * 0.5; }); });
    var M = Object.keys(C).sort(function (a, b) { return C[b] - C[a]; }), tot = M.reduce(function (t, m) { return t + C[m]; }, 0), mx = M.length ? C[M[0]] : 0;
    return { k: k, nome: (d && d.nome) || '', ex: EX, carga: C, musc: M, total: tot, max: mx, series: EX.reduce(function (t, e) { return t + e.s; }, 0) };
  }
  var nivel = function (S, m) { var v = S.carga[m] || 0; return !v ? 0 : v / S.max >= 0.85 ? 3 : v / S.max >= 0.5 ? 2 : 1; };
  var faixa = function (v) { return v >= 8 ? ['Alta', 3] : v >= 5 ? ['Média', 2] : ['Leve', 1]; };
  var diaSel = function () { var r = document.querySelector('#app input[name=dia]:checked'); return r ? r.id.replace(/^d-/, '') : ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date().getDay()]; };
  /* ---------- partículas ---------- */
  var GEO = null;
  function geo() {
    if (GEO) return GEO; GEO = {};
    var cx = document.createElement('canvas').getContext('2d'), sem = 7;
    var rnd = function () { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
    ['f', 'c'].forEach(function (l) { var P = [], R = [], CT = {};
      LADOS[l].forEach(function (r) { var p = new Path2D(r[1]); R.push({ m: r[0], p: p, n: r[2] }); });
      for (var y = 10; y < 376; y += 2.3) for (var x = 30; x < 100.5; x += 2.3) { var jx = x + (rnd() - 0.5) * 1.3, jy = y + (rnd() - 0.5) * 1.3;
        for (var i = R.length - 1; i >= 0; i--) { var r = R[i]; if (!cx.isPointInPath(r.p, jx, jy)) continue;
          P.push({ x: jx, y: jy, m: r.m, f: rnd() * 6.283 });
          if (r.n === 2) P.push({ x: 200 - jx, y: jy, m: r.m, f: rnd() * 6.283 }); else if (jx < 99) P.push({ x: 200 - jx, y: jy, m: r.m, f: rnd() * 6.283 });
          break; } }
      P.forEach(function (q) { if (!q.m) return; var c = CT[q.m] || (CT[q.m] = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, sx: 0, sy: 0, n: 0, dx: 0, dn: 0 }); c.x0 = Math.min(c.x0, q.x); c.x1 = Math.max(c.x1, q.x); c.y0 = Math.min(c.y0, q.y); c.y1 = Math.max(c.y1, q.y); c.sy += q.y; c.n++; if (q.x > 100) { c.dx += q.x; c.dn++; } });
      GEO[l] = { P: P, R: R, CT: CT, cx: cx }; });
    return GEO;
  }
  function regiaoEm(l, x, y) { var G = geo()[l]; for (var i = G.R.length - 1; i >= 0; i--) { var r = G.R[i]; if (!r.m) continue; if (G.cx.isPointInPath(r.p, x, y) || G.cx.isPointInPath(r.p, 200 - x, y)) return r.m; } return ''; }
  function corTema() {
    var c = document.createElement('canvas').getContext('2d'); c.fillStyle = '#8fb4ff'; try { c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8fb4ff'; } catch (e) {}
    c.fillRect(0, 0, 1, 1); var d = c.getImageData(0, 0, 1, 1).data, r = d[0], g = d[1], b = d[2], lum = function () { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }, n = 0;
    while (lum() < 0.5 && n++ < 12) { r += (255 - r) * 0.18; g += (255 - g) * 0.18; b += (255 - b) * 0.18; }
    var mix = function (t, a) { return 'rgba(' + Math.round(r + (255 - r) * t) + ',' + Math.round(g + (255 - g) * t) + ',' + Math.round(b + (255 - b) * t) + ',' + a + ')'; };
    return { base: [r, g, b], mix: mix, esc: function (k, a) { return 'rgba(' + Math.round(r * k) + ',' + Math.round(g * k) + ',' + Math.round(b * k) + ',' + a + ')'; } };
  }
  /* ---------- o cartão ---------- */
  var ST = null;
  function criar() {
    var pg = document.querySelector('#app .pg-t'), ref = pg && pg.querySelector('.sesss'); if (!pg || !ref || pg.querySelector('.mpx')) return;
    var c = document.createElement('section'); c.className = 'mpx'; c.style.background = 'radial-gradient(90% 46% at 50% 34%, #16264d 0%, #080a10 72%)'; c.setAttribute('aria-label', 'Mapa muscular do treino');
    c.innerHTML = '<div class="mpx-h"><div><small>MAPA DO TREINO</small><h2></h2></div><div class="mpx-l" role="group" aria-label="Lado do corpo"><button type="button" data-l="f">Frente</button><button type="button" data-l="c">Costas</button></div></div>' +
      '<div class="mpx-p"><canvas></canvas><div class="mpx-ch"></div><p class="mpx-cap" role="status"></p><button type="button" class="mpx-v" hidden>‹ Voltar ao corpo</button></div>' +
      '<div class="mpx-r"></div><div class="mpx-d" hidden></div>';
    ref.parentElement.insertBefore(c, ref);
    var cv = c.querySelector('canvas');
    ST = { el: c, cv: cv, g: cv.getContext('2d'), lado: 'f', sel: '', cam: { x: 100, y: 193, z: 1 }, alvo: { x: 100, y: 193, z: 1 }, vira: 1, viraPara: '', t0: performance.now(), raf: 0, vis: true, S: null, prev: null, onda: null, cor: corTema() };
    c.querySelector('.mpx-l').onclick = function (e) { var b = e.target.closest('[data-l]'); if (b) virar(b.dataset.l); };
    c.querySelector('.mpx-v').onclick = function () { escolher(''); };
    cv.addEventListener('click', function (e) { var r = cv.getBoundingClientRect(), w = mundo(e.clientX - r.left, e.clientY - r.top), m = regiaoEm(ST.lado, w.x, w.y); ST.onda = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
      if (m && ST.S && ST.S.carga[m]) escolher(m === ST.sel ? '' : m); else if (ST.sel) escolher(''); else pintar(); });
    c.querySelector('.mpx-r').onclick = function (e) { var b = e.target.closest('[data-m]'); if (b) escolher(b.dataset.m); else if (e.target.closest('.mpx-pv')) previa(); };
    c.querySelector('.mpx-ch').onclick = function (e) { var b = e.target.closest('[data-m]'); if (b) escolher(b.dataset.m); };
    if (window.IntersectionObserver) new IntersectionObserver(function (L) { ST.vis = L[0].isIntersecting; if (ST.vis) rodar(); }).observe(c);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) rodar(); });
    window.addEventListener('resize', function () { medir(); pintar(); });
    pg.addEventListener('change', function (e) { if (e.target && e.target.name === 'dia') carregar(); });
    carregar();
  }
  function medir() { var cv = ST.cv, w = cv.clientWidth || 340, h = cv.clientHeight || 430, d = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } ST.W = w; ST.H = h; ST.dpr = d; ST.s0 = h * 0.95 / 370; }
  var tela = function (x, y) { var s = ST.s0 * ST.cam.z; return { x: ST.W / 2 + (x - ST.cam.x) * s * ST.vira, y: ST.H / 2 + (y - ST.cam.y) * s }; };
  var mundo = function (px, py) { var s = ST.s0 * ST.cam.z; return { x: ST.cam.x + (px - ST.W / 2) / (s * (ST.vira || 1)), y: ST.cam.y + (py - ST.H / 2) / s }; };
  function carregar() {
    var S = sessao(diaSel()); ST.S = S; ST.sel = ''; ST.prev = null; clearTimeout(ST.pvT); ST.alvo = { x: 100, y: 193, z: 1 };
    ST.el.hidden = !S.musc.length; if (!S.musc.length) return;
    var f = 0, c = 0; S.musc.forEach(function (m) { if (SO_F[m]) f += S.carga[m]; if (SO_C[m]) c += S.carga[m]; }); ST.lado = c > f ? 'c' : 'f'; ST.vira = 1; ST.viraPara = '';
    var top = S.musc.slice(0, 3).map(nomeDe); ST.el.querySelector('h2').textContent = top.length > 1 ? top.slice(0, -1).join(', ') + ' e ' + top[top.length - 1] : top[0];
    medir(); resumo(); detalhe(); pintar(); rodar();
  }
  function resumo() {
    var S = ST.S, el = ST.el;
    el.querySelectorAll('.mpx-l button').forEach(function (b) { botaoLado(b, b.dataset.l === (ST.viraPara || ST.lado)); });
    el.querySelector('.mpx-r').innerHTML = '<div class="mpx-k"><div><small>Séries</small><b>' + S.series + '</b></div><div><small>Exercícios</small><b>' + S.ex.length + '</b></div><div><small>Músculos</small><b>' + S.musc.length + '</b></div></div>' +
      '<div class="mpx-m">' + S.musc.map(function (m) { var v = S.carga[m]; return '<button type="button" data-m="' + E(m) + '"><span>' + E(nomeDe(m)) + '</span><i><u style="background:' + COR[nivel(S, m)] + ';width:' + Math.max(6, Math.round(v / S.max * 100)) + '%"></u></i><b>' + E(seriesTxt(v)) + '</b></button>'; }).join('') + '</div>' +
      '<p class="mpx-n">Quanto mais densa e clara a luz, mais séries o músculo recebe hoje. Toque num músculo para ver de perto.</p>' + (S.ex.length > 1 ? '<button type="button" class="mpx-pv">▸ Prévia do treino, exercício por exercício</button>' : '');
    chips();
  }
  function chips() {
    var S = ST.S, G = geo()[ST.lado], box = ST.el.querySelector('.mpx-ch'); if (ST.sel || ST.prev) { box.innerHTML = ''; return; }
    var L = S.musc.filter(function (m) { return G.CT[m]; }).slice(0, 3), h = '', ult = [-999, -999]; ST.lin = [];
    L.forEach(function (m, i) { var c = G.CT[m], cy = c.sy / c.n, dir = i % 2 === 0, ax = dir ? Math.max(c.x1 - 4, 104) : Math.min(c.x0 + 4, 96), p = tela(ax, cy), top = Math.max(6, Math.min(ST.H - 70, p.y - 30)); if (top < ult[+dir] + 78) top = ult[+dir] + 78; ult[+dir] = top;
      ST.lin.push({ x: ax, y: cy, tx: dir ? ST.W - 108 : 108, ty: top + 28 });
      h += '<button type="button" data-m="' + E(m) + '" class="n' + nivel(S, m) + '" style="top:' + Math.round(top) + 'px;' + (dir ? 'right:6px' : 'left:6px') + '"><span>' + E(nomeDe(m)) + '</span><b>' + Math.round(S.carga[m] / S.total * 100) + '%</b><small>' + E(seriesTxt(S.carga[m])) + '</small></button>'; });
    box.innerHTML = h;
  }
  function virar(l) { if (l === ST.lado || ST.viraPara) return; if (parado()) { ST.lado = l; resumo(); pintar(); return; } ST.viraPara = l; ST.viraT = performance.now(); resumo(); ST.el.querySelector('.mpx-ch').innerHTML = ''; rodar(); }
  function escolher(m) {
    ST.prev = null; clearTimeout(ST.pvT); ST.sel = m; var G = geo();
    if (m && !G[ST.lado].CT[m]) { var o = ST.lado === 'f' ? 'c' : 'f'; if (G[o].CT[m]) { ST.lado = o; ST.vira = 1; ST.viraPara = ''; } }
    var c = m && G[ST.lado].CT[m];
    if (c) { var w = c.x1 - c.x0, h = c.y1 - c.y0, z = Math.max(1.5, Math.min(2.7, Math.min(ST.W * 0.8 / (w * ST.s0), ST.H * 0.62 / (h * ST.s0)))); ST.alvo = { x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2, z: z }; } else ST.alvo = { x: 100, y: 193, z: 1 };
    if (parado()) ST.cam = { x: ST.alvo.x, y: ST.alvo.y, z: ST.alvo.z };
    resumo(); detalhe(); pintar(); rodar();
    if (m) { var d = ST.el.querySelector('.mpx-d'); if (d.getBoundingClientRect().top > window.innerHeight - 120) ST.el.querySelector('.mpx-p').scrollIntoView({ block: 'start', behavior: parado() ? 'auto' : 'smooth' }); }
  }
  function detalhe() {
    var S = ST.S, m = ST.sel, d = ST.el.querySelector('.mpx-d'), r = ST.el.querySelector('.mpx-r'), v = ST.el.querySelector('.mpx-v'), cap = ST.el.querySelector('.mpx-cap');
    d.hidden = !m; r.hidden = !!m; v.hidden = !m && !ST.prev; if (!ST.prev) cap.textContent = '';
    if (!m) { d.innerHTML = ''; return; }
    var val = S.carga[m] || 0, fx = faixa(val), X = S.ex.filter(function (e) { return e.pm.indexOf(m) >= 0 || e.sm.indexOf(m) >= 0; }), np = X.filter(function (e) { return e.pm.indexOf(m) >= 0; }).length, pos = S.musc.indexOf(m) + 1;
    d.innerHTML = '<div class="mpx-dt"><small>' + (pos === 1 ? 'O MAIS EXIGIDO HOJE' : pos + 'º MAIS EXIGIDO HOJE') + '</small><h3>' + E(nomeDe(m)) + '</h3></div>' +
      '<div class="mpx-g"><div class="mpx-gn"><b>' + E(num1(val)) + '</b><span>' + (val < 2 ? 'série' : 'séries') + ' hoje</span></div><div class="mpx-gb"><div class="mpx-seg" role="img" aria-label="Exigência ' + fx[0].toLowerCase() + '">' + [1, 2, 3].map(function (q) { return '<i' + (fx[1] >= q ? ' style="background:' + COR[3] + '"' : '') + '></i>'; }).join('') + '</div><span>Exigência <b>' + fx[0].toLowerCase() + '</b> · ' + Math.round(val / S.total * 100) + '% do treino</span></div></div>' +
      (FUNC[m] ? '<div class="mpx-b"><small>COMO ELE TRABALHA</small><p>' + E(FUNC[m]) + '</p></div>' : '') +
      '<div class="mpx-b"><small>EM QUAIS EXERCÍCIOS (' + X.length + ')</small><ol>' + X.map(function (e) { var p = e.pm.indexOf(m) >= 0, q = p ? e.s : e.s * 0.5; return '<li><div><b>' + E(e.n) + '</b><span>' + e.s + ' × ' + E(e.reps || '?') + ' · ' + (p ? 'motor principal' : 'auxiliar, conta meia série') + '</span></div><i><u style="background:' + COR[p ? 3 : 1] + ';width:' + Math.round(q / val * 100) + '%"></u></i><em>' + E(num1(q)) + '</em></li>'; }).join('') + '</ol></div>' +
      '<p class="mpx-n">' + (np ? 'É o motor principal em ' + np + (np === 1 ? ' exercício' : ' exercícios') + (X.length > np ? ' e ajuda em ' + (X.length - np) + '.' : '.') : 'Hoje ele só ajuda: não é o motor principal de nenhum exercício.') + ' Série de exercício principal conta 1; de auxiliar, meia.</p>';
  }
  function previa() {
    var S = ST.S, i = 0; ST.sel = ''; ST.alvo = { x: 100, y: 193, z: 1 }; detalhe();
    var passo = function () { if (i >= S.ex.length) { ST.prev = null; ST.el.querySelector('.mpx-cap').textContent = ''; ST.el.querySelector('.mpx-v').hidden = true; chips(); pintar(); return; }
      var e = S.ex[i]; ST.prev = e; var G = geo(), al = e.pm[0], o = ST.lado === 'f' ? 'c' : 'f'; if (al && !G[ST.lado].CT[al] && G[o].CT[al]) ST.lado = o;
      ST.el.querySelector('.mpx-cap').textContent = (i + 1) + ' de ' + S.ex.length + ' · ' + e.n + ' · ' + e.s + ' × ' + (e.reps || '?'); ST.el.querySelector('.mpx-v').hidden = false; ST.el.querySelector('.mpx-ch').innerHTML = ''; resumoLado(); pintar(); rodar(); i++; ST.pvT = setTimeout(passo, 1900); };
    clearTimeout(ST.pvT); passo(); ST.el.querySelector('.mpx-p').scrollIntoView({ block: 'nearest', behavior: parado() ? 'auto' : 'smooth' });
  }
  function resumoLado() { ST.el.querySelectorAll('.mpx-l button').forEach(function (b) { botaoLado(b, b.dataset.l === ST.lado); }); }
  /* ---------- desenho ---------- */
  function pintar(agora) {
    if (!ST || !ST.S || ST.el.hidden) return; var g = ST.g, W = ST.W, H = ST.H, S = ST.S, t = ((agora || performance.now()) - ST.t0) / 1000, mov = !parado(), C = ST.cor, G = geo()[ST.lado];
    g.setTransform(ST.dpr, 0, 0, ST.dpr, 0, 0); g.clearRect(0, 0, W, H);
    var s = ST.s0 * ST.cam.z, cen = tela(100, 193);
    g.save(); g.globalAlpha = Math.max(0, 1 - (ST.cam.z - 1) * 0.9); g.strokeStyle = C.mix(0.2, 0.42); g.lineWidth = 1;
    [[0.47, 0.13, 2, 7, 1], [0.4, 0.46, 1, 9, -0.6]].forEach(function (o) { g.beginPath(); g.setLineDash([o[2], o[3]]); g.lineDashOffset = mov ? t * 6 * o[4] : 0; g.ellipse(cen.x, cen.y, W * o[0], H * o[1], 0, 0, 6.2832); g.stroke(); }); g.restore(); g.setLineDash([]);
    var nv = {}, foco = ST.sel, pv = ST.prev;
    G.P.forEach(function (p) { var n = nv[p.m]; if (n === undefined) n = nv[p.m] = !p.m ? 0 : pv ? (pv.pm.indexOf(p.m) >= 0 ? 3 : pv.sm.indexOf(p.m) >= 0 ? 2 : 0) : nivel(S, p.m);
      var q = tela(p.x, p.y); if (q.x < -6 || q.x > W + 6 || q.y < -6 || q.y > H + 6) return;
      var esm = foco ? (p.m === foco ? 1 : 0.22) : 1, a = [0.42, 0.7, 0.9, 1][n] * esm, r = (0.62 + n * 0.2) * Math.sqrt(s) * 0.92;
      if (mov && n) { q.x += Math.sin(t * 1.3 + p.f) * 0.35 * n; q.y += Math.cos(t * 1.1 + p.f) * 0.35 * n; if (n === 3) a *= 0.8 + 0.2 * Math.sin(t * 2.4 + p.f); }
      if (foco && p.m === foco && mov) { var w = 0.5 + 0.5 * Math.sin(p.y * 0.42 - t * 4.2); a = 0.55 + 0.45 * w; r *= 0.9 + 0.35 * w; }
      g.fillStyle = n === 3 ? C.mix(0.62, a) : n === 2 ? C.mix(0.12, a) : n === 1 ? C.esc(0.62, a) : 'rgba(163,180,216,' + a + ')';
      if (n === 3 && esm === 1) { g.globalAlpha = 0.16; g.beginPath(); g.arc(q.x, q.y, r * 3.1, 0, 6.2832); g.fill(); g.globalAlpha = 1; }
      g.beginPath(); g.arc(q.x, q.y, r, 0, 6.2832); g.fill(); });
    if (!foco && !pv && ST.lin && !ST.viraPara && ST.cam.z < 1.05) { g.strokeStyle = C.mix(0.3, 0.6); g.lineWidth = 1; ST.lin.forEach(function (l) { var a = tela(l.x, l.y); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(l.tx, l.ty); g.stroke(); g.beginPath(); g.arc(a.x, a.y, 2.4, 0, 6.2832); g.fillStyle = C.mix(0.7, 1); g.fill(); }); }
    if (foco) { var c = G.CT[foco]; if (c) { var p0 = tela(Math.min(c.x0, 200 - c.x1) - 3, c.y0 - 3), p1 = tela(Math.max(c.x1, 200 - c.x0) + 3, c.y1 + 3), x0 = Math.min(p0.x, p1.x), x1 = Math.max(p0.x, p1.x), k = 12; g.strokeStyle = C.mix(0.5, 0.85); g.lineWidth = 1.4;
      [[x0, p0.y, 1, 1], [x1, p0.y, -1, 1], [x0, p1.y, 1, -1], [x1, p1.y, -1, -1]].forEach(function (q) { g.beginPath(); g.moveTo(q[0] + k * q[2], q[1]); g.lineTo(q[0], q[1]); g.lineTo(q[0], q[1] + k * q[3]); g.stroke(); }); } }
    if (ST.onda && mov) { var dt = (performance.now() - ST.onda.t) / 650; if (dt < 1) { g.strokeStyle = C.mix(0.6, 1 - dt); g.lineWidth = 1.5; g.beginPath(); g.arc(ST.onda.x, ST.onda.y, 8 + dt * 70, 0, 6.2832); g.stroke(); } else ST.onda = null; }
  }
  function rodar() {
    if (!ST || ST.raf) return;
    var passo = function (agora) { ST.raf = 0; if (!ST.vis || document.hidden || ST.el.hidden || !ST.el.isConnected) return;
      var c = ST.cam, a = ST.alvo, k = 0.11, perto = Math.abs(c.x - a.x) + Math.abs(c.y - a.y) + Math.abs(c.z - a.z) * 30 < 0.15; if (perto) { c.x = a.x; c.y = a.y; c.z = a.z; } else { c.x += (a.x - c.x) * k; c.y += (a.y - c.y) * k; c.z += (a.z - c.z) * k; }
      if (ST.viraPara) { var d = (agora - ST.viraT) / 520; if (d >= 1) { ST.vira = 1; ST.lado = ST.viraPara; ST.viraPara = ''; chips(); } else { if (d >= 0.5 && ST.lado !== ST.viraPara) ST.lado = ST.viraPara; ST.vira = Math.max(0.04, Math.abs(Math.cos(d * Math.PI))); } }
      pintar(agora); if (parado() && perto && !ST.viraPara) return; if (perto && !ST.viraPara && !ST.sel && !ST.prev && !ST.onda && ST.quieto) return; ST.raf = requestAnimationFrame(passo); };
    ST.raf = requestAnimationFrame(passo);
  }
  var seguro = function () { try { criar(); } catch (e) { console.warn('mapa', e); } };
  var m0 = montar; montar = function () { var r = m0.apply(this, arguments); ST = null; seguro(); return r; };
  var css = document.createElement('style');
  css.textContent = '.mpx{margin:14px 15px 0;border-radius:var(--r-card,22px);border:1px solid rgba(143,180,255,.22);color:#f2f5fb;padding:16px 14px 14px;overflow:hidden;--mp:var(--accent,#8fb4ff)}.mpx[hidden]{display:none}body.em-foco .mpx{display:none}' +
    '.mpx-h{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.mpx-h small,.mpx-dt small,.mpx-b small{display:block;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:10.5px;letter-spacing:.08em;color:#a9c4ff}.mpx-h h2{margin:4px 0 0;font-size:21px;line-height:1.15;font-weight:600;letter-spacing:-.02em;color:#f2f5fb}' +
    '.mpx-l{display:flex;flex:none;padding:3px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14)}.mpx-l button{min-height:44px;padding:0 12px;border:0;border-radius:11px;background:transparent;color:#f2f5fb;font-weight:600;font-size:13px;font-family:inherit;cursor:pointer}' +
    '.mpx-p{position:relative;height:430px;margin:6px -6px 0}.mpx-p canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:manipulation;cursor:pointer}.mpx-ch button{position:absolute;display:flex;flex-direction:column;gap:1px;align-items:flex-start;min-width:96px;min-height:44px;padding:7px 10px;border-radius:14px;background:rgba(10,14,24,.86);border:1px solid rgba(169,196,255,.45);color:#f2f5fb;font-family:inherit;text-align:left;cursor:pointer}.mpx-ch button.n3{border-color:#cfe6ff}.mpx-ch span,.mpx-ch small{font-size:11.5px;color:#b4bfd4}.mpx-ch b{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:16px}' +
    '.mpx-cap{position:absolute;left:8px;right:8px;bottom:6px;margin:0;text-align:center;font-size:14px;font-weight:600;color:#f2f5fb;text-shadow:0 1px 8px #000}.mpx-cap:empty{display:none}.mpx-v{position:absolute;left:8px;top:6px;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(10,14,24,.86);color:#f2f5fb;font-weight:600;font-size:13.5px;font-family:inherit;cursor:pointer}.mpx-v[hidden]{display:none}' +
    '.mpx-k{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.mpx-k div{padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}.mpx-k small{display:block;font-size:11.5px;color:#b4bfd4}.mpx-k b{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:18px}' +
    '.mpx-m{display:grid;gap:2px;margin-top:10px}.mpx-m button{display:grid;grid-template-columns:minmax(0,104px) minmax(0,1fr) auto;align-items:center;gap:10px;min-height:44px;padding:0 2px;border:0;background:none;color:#f2f5fb;font-family:inherit;text-align:left;cursor:pointer}.mpx-m span{font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mpx-m b{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:12.5px;font-weight:400;white-space:nowrap}' +
    '.mpx i{display:block;height:8px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}.mpx u{display:block;height:100%;border-radius:4px;text-decoration:none}' +
    '.mpx-n{margin:10px 0 0;font-size:12.5px;line-height:1.45;color:#b4bfd4}.mpx-pv{margin-top:10px;width:100%;min-height:46px;border-radius:14px;border:1px solid rgba(169,196,255,.5);background:rgba(169,196,255,.1);color:#f2f5fb;font-weight:600;font-size:14px;font-family:inherit;cursor:pointer}' +
    '.mpx-d{animation:mpxIn .35s ease}.mpx-d[hidden],.mpx-r[hidden]{display:none}@keyframes mpxIn{from{opacity:0;transform:translateY(10px)}}@media (prefers-reduced-motion:reduce){.mpx-d{animation:none}}.mpx-dt h3{margin:3px 0 0;font-size:24px;font-weight:600;letter-spacing:-.02em;color:#f2f5fb}' +
    '.mpx-g{display:flex;align-items:center;gap:14px;margin-top:12px;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}.mpx-gn b{display:block;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:30px;line-height:1}.mpx-gn span{font-size:11.5px;color:#b4bfd4}.mpx-gb{flex:1;min-width:0;font-size:13px;color:#d5dcea}.mpx-gb b{color:#f2f5fb}.mpx-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:6px}.mpx-seg i{height:10px;border-radius:5px;background:rgba(255,255,255,.12)}' +
    '.mpx-b{margin-top:14px}.mpx-b p{margin:5px 0 0;font-size:14.5px;line-height:1.5;color:#e6ebf5}.mpx-b ol{list-style:none;margin:6px 0 0;padding:0}.mpx-b li{display:grid;grid-template-columns:minmax(0,1fr) 64px 30px;align-items:center;gap:10px;padding:9px 0;border-top:1px solid rgba(255,255,255,.1)}.mpx-b li b{display:block;font-size:14.5px;font-weight:600}.mpx-b li span{display:block;font-size:12px;color:#b4bfd4}.mpx-b li em{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:12.5px;font-style:normal;text-align:right}';
  document.head.appendChild(css);
  seguro();
  window.SL_MAPA = { sessao: sessao, estado: function () { return ST; } };
})();
