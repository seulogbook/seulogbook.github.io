/* Seu Logbook · a evolução do aluno numa linha só: de onde saiu, onde está e o quanto mudou.
   A abertura da aba Evolução vira o gráfico de verdade (força, volume ou peso; 7, 30, 90 dias ou desde o início) e "Rever a jornada" passa a história do primeiro treino até hoje.
   Só lê o que já existe no aparelho (dadosEvo, pesosTodos, feitos). Não grava nem envia nada. Peso nunca entra na imagem de compartilhar. */
(function () {
  'use strict';
  var D = document, H = D.documentElement, S = { m: 'forca', p: 90 }, vis = null;
  var $ = function (s, r) { return (r || D).querySelector(s); }, E = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var parado = function () { return H.classList.contains('gl-rm') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var dia = function (iso) { return Math.round(new Date(iso + 'T12:00:00') / 864e5); }, curta = function (iso) { return +iso.slice(8) + ' ' + MES[+iso.slice(5, 7) - 1]; };
  var n = function (v, c) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: c || 0 }); };
  var pct = function (v) { var r = Math.round(v * 100); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '%'; };
  var peso = function (kg) { return kg >= 1000 ? n(kg / 1000, kg < 1e4 ? 1 : 0) + ' t' : n(kg) + ' kg'; };
  var toneladas = function (kg) { var t = kg / 1000; return t >= 1 ? n(t, t < 10 ? 1 : 0) + (Math.round(t * 10) / 10 < 2 ? ' tonelada' : ' toneladas') : n(kg) + ' kg'; };
  var nomeC = function (s) { try { return curtoN(s); } catch (e) { return s; } };

  var kgs = function (a, b) { var c = Math.round(a) === Math.round(b) ? 1 : 0; return [n(a, c), n(b, c)]; };

  /* ---------- contas ---------- */
  /* semana leve ou um dia ruim não contam como perda: cada treino vale o melhor entre ele e o anterior, se foi há até 14 dias */
  function firme(P) { return P.map(function (q, i) { var a = P[i - 1]; return a && a[1] > q[1] && dia(q[0]) - dia(a[0]) <= 14 ? [q[0], a[1]].concat(q.slice(2)) : q; }); }
  function base() {
    var ev = dadosEvo(), ex = [], dias = {}, vol = {};
    Object.keys(ev.ex).forEach(function (id) { var v = ev.ex[id], P = firme(v.p.filter(function (q) { return q[1] > 0; })); v.p.forEach(function (q) { dias[q[0]] = 1; vol[q[0]] = (vol[q[0]] || 0) + (q[4] || 0); }); if (P.length > 1) ex.push({ id: id, n: v.n, p: P }); });
    var L = Object.keys(dias).sort(), W = []; try { W = pesosTodos(); } catch (e) {}
    return { ex: ex, dias: L, vol: vol, peso: W, ini: L[0] || (W[0] || [])[0], hoje: hojeISO() };
  }
  /* força: cada exercício é comparado com ele mesmo no começo do período; a linha é a média dos exercícios */
  function forca(B, d0) {
    var X = B.ex.map(function (x) { var antes = x.p.filter(function (q) { return q[0] <= d0; }), dep = x.p.filter(function (q) { return q[0] > d0; }), b = antes.length ? antes[antes.length - 1] : dep.shift(); return b && dep.length ? { id: x.id, n: x.n, b: b, p: dep, u: dep[dep.length - 1] } : null; }).filter(Boolean);
    if (!X.length) return null; var datas = {}; X.forEach(function (x) { if (x.b[0] > d0) datas[x.b[0]] = 1; x.p.forEach(function (q) { datas[q[0]] = 1; }); });
    var P = Object.keys(datas).sort().map(function (d) { var s = 0; X.forEach(function (x) { var l = x.b; x.p.forEach(function (q) { if (q[0] <= d) l = q; }); s += Math.log(l[1] / x.b[1]); }); return [d, Math.exp(s / X.length) - 1]; });
    if (P[0][0] > d0 && P[0][1]) P.unshift([d0, 0]);
    X.forEach(function (x) { x.g = x.u[1] / x.b[1] - 1; }); X.sort(function (a, b) { return b.g - a.g; });
    return { P: P, X: X, g: P[P.length - 1][1] };
  }
  function volume(B, d0, dias) {
    var L = B.dias.filter(function (d) { return d > d0 && B.vol[d] > 0; }), tot = L.reduce(function (s, d) { return s + B.vol[d]; }, 0); if (!tot) return null;
    if (dias === 7) return { P: L.map(function (d) { return [d, B.vol[d]]; }), tot: tot, por: 'por treino', a: B.vol[L[0]], b: B.vol[L[L.length - 1]], nt: L.length };
    var W = {}, w1 = semanaISO(B.hoje); L.forEach(function (d) { var w = semanaISO(d); W[w] = (W[w] || 0) + B.vol[d]; }); var ks = Object.keys(W).sort(), ini = ks[0]; if (ini < d0 && ks.length > 3) ks.shift();
    var fe = ks.filter(function (k) { return k !== w1; }); if (fe.length > 1) ks = fe; var k = Math.max(1, Math.min(4, Math.floor(ks.length / 3))), md = function (A) { return A.reduce(function (s, w) { return s + W[w]; }, 0) / A.length; };
    return { P: ks.map(function (w) { return [w, W[w]]; }), tot: tot, por: 'por semana', a: md(ks.slice(0, k)), b: md(ks.slice(-k)), nt: L.length, k: k };
  }
  function pesoS(B, d0) {
    var T = tendPeso(B.peso); if (!T) return null; var A = T.tr.filter(function (q) { return q[0] <= d0; }), P = T.tr.filter(function (q) { return q[0] > d0; }); if (A.length) P.unshift([A[A.length - 1][0] < d0 ? d0 : A[A.length - 1][0], A[A.length - 1][1]]); if (P.length < 2) return null;
    return { P: P, a: P[0][1], b: P[P.length - 1][1] };
  }
  var iso = function (d, k) { var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  var tempo = function (p, B) { if (p) return 'em ' + p + ' dias'; return 'desde\u00a0' + curta(B.ini).replace(' ', '\u00a0'); };
  function conta(m, p, B) {
    var d0 = p ? iso(B.hoje, p) : '0000', r = m === 'forca' ? forca(B, d0) : m === 'volume' ? volume(B, d0, p) : pesoS(B, d0); if (!r) return null; var P = r.P, i = P[0], u = P[P.length - 1], q = tempo(p, B);
    if (m === 'forca') { var g = Math.round(r.g * 100); return { P: P, t: g > 0 ? 'Sua força subiu<br><b>' + g + '% ' + q + '.</b>' : g < 0 ? 'Sua força oscilou<br><b>' + Math.abs(g) + '% ' + q + '.</b>' : 'Sua força se manteve<br><b>' + q + '.</b>', a: ['Ponto de partida', curta(i[0])], b: ['Hoje', pct(r.g)], X: r.X, le: function (v) { return pct(v); }, nota: 'Média de ' + r.X.length + (r.X.length === 1 ? ' exercício comparado' : ' exercícios, cada um comparado') + ' com ele mesmo no começo do período. Os quilos são a carga máxima estimada para uma repetição.' }; }
    if (m === 'volume') return { P: P, t: 'Você levantou<br><b>' + toneladas(r.tot) + ' ' + q + '.</b>', a: ['No começo, ' + r.por, peso(r.a)], b: ['Agora, ' + r.por, peso(r.b)], le: function (v) { return peso(v); }, nota: r.k > 1 ? 'Começo e agora são a média de ' + r.k + ' semanas. A semana em andamento fica de fora.' : 'Repetições vezes carga, em todos os exercícios.', sem: p !== 7 };
    var df = r.b - r.a, a1 = n(r.a, 1), b1 = n(r.b, 1); return { P: P, t: Math.abs(df) < .15 ? 'Seu peso ficou estável<br><b>' + q + '.</b>' : 'Seu peso foi de ' + a1 + '<br><b>para ' + b1 + ' kg ' + q + '.</b>', a: [curta(i[0]), a1 + ' kg'], b: ['Hoje', b1 + ' kg'], le: function (v) { return n(v, 1) + ' kg'; }, nota: 'É a tendência das pesagens, sem a oscilação de um dia para o outro.' };
  }
  function periodos(B) { var t = dia(B.hoje) - dia(B.ini), L = [7, 30, 90].filter(function (k) { return t > k; }); L.push(0); return L; }
  var rotP = function (p) { return p ? p + ' dias' : 'Tudo'; };

  /* ---------- a linha: pontos de luz que seguem os dados ---------- */
  function linha(cv, o) {
    o = o || {}; var g = cv.getContext('2d'), W = 0, Hh = 0, d = 1, A = null, Bb = null, t0 = 0, P = [], le = null, cur = -1, ate = 1, vivo = true, raf = 0, N = 96, G = []; for (var k = 0; k < (o.graos || 420); k++) G.push([Math.random(), (Math.random() + Math.random() + Math.random() - 1.5) * 1.5, .5 + Math.random() * 1.3, Math.random() * 6.3]);
    var mede = function () { var w = cv.clientWidth, h = cv.clientHeight; d = Math.min(2, window.devicePixelRatio || 1); if (w && (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d))) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } W = w; Hh = h; };
    /* cada série vira N alturas de 0 a 1, para uma curva virar a outra quando muda o período ou o assunto */
    function amostra(Q, zero) { var x0 = dia(Q[0][0]), x1 = Math.max(x0 + 1, dia(Q[Q.length - 1][0])), vs = Q.map(function (q) { return q[1]; }), mn = zero ? 0 : Math.min.apply(0, vs), mx = Math.max.apply(0, vs), piso = zero ? 0 : (o.piso || 0), so = Math.max(0, piso - (mx - mn)) / 2, r = 1; mn -= so; mx += so; r = mx - mn || 1; var R = [], j = 0; for (var i = 0; i < N; i++) { var x = x0 + (x1 - x0) * i / (N - 1); while (j < Q.length - 2 && dia(Q[j + 1][0]) < x) j++; var a = Q[j], b = Q[Math.min(Q.length - 1, j + 1)], xa = dia(a[0]), xb = Math.max(xa + 1e-3, dia(b[0])), u = Math.max(0, Math.min(1, (x - xa) / (xb - xa))); R.push(mx === mn ? .5 : (a[1] + (b[1] - a[1]) * u - mn) / r); } var S2 = R.slice(); for (var q = 0; q < 2; q++) for (i = 1; i < N - 1; i++) S2[i] = (S2[i - 1] + S2[i] * 2 + S2[i + 1]) / 4; S2[0] = R[0]; S2[N - 1] = R[N - 1]; return S2; }
    var mg = o.margem || [34, 30, 26, 24], X = function (u) { return mg[3] + u * (W - mg[1] - mg[3]); }, Y = function (v) { return Hh - mg[2] - v * (Hh - mg[0] - mg[2]); };
    function alt(u) { var i = Math.max(0, Math.min(N - 1.001, u * (N - 1))), k = Math.floor(i), f = i - k, e = A ? Math.min(1, (performance.now() - t0) / 700) : 1, s = 1 - Math.pow(1 - e, 4), v = function (R) { return R[k] + (R[k + 1] - R[k]) * f; }; return A && e < 1 ? v(A) + (v(Bb) - v(A)) * s : v(Bb); }
    function pinta(ag) {
      raf = 0; if (!vivo || !Bb) return; if (!cv.isConnected) { vivo = false; return; } var bx = cv.getBoundingClientRect(); if (bx.bottom < 0 || bx.top > innerHeight) { setTimeout(pede, 300); return; } mede();   /* fora da tela não gasta bateria */ if (W < 40) { raf = requestAnimationFrame(pinta); return; }
      var cs = getComputedStyle(cv), luz = cs.getPropertyValue('--im-luz').trim() || '#97a3ff', tin = cs.getPropertyValue('--sx-ink').trim() || cs.color, claro = H.classList.contains('gl-papel') || !H.classList.contains('gl'), t = ag / 1000, mov = !parado(); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, Hh);
      var fim = Math.max(.002, ate), c = cur >= 0 ? cur : fim;
      g.globalCompositeOperation = claro ? 'source-over' : 'lighter';
      G.forEach(function (p) { if (p[0] > fim) return; var esp = 5 + 13 * p[0], x = X(p[0]), y = Y(alt(p[0])) + p[1] * esp + (mov ? Math.sin(t * .8 + p[3]) * 1.6 : 0), pe = 1 - Math.min(1, Math.abs(p[1]) / 1.5), a = (.16 + .62 * pe) * (cur >= 0 && p[0] > cur ? .3 : 1) * (mov ? .8 + .2 * Math.sin(t * 1.6 + p[3]) : 1); g.globalAlpha = a * (claro ? .75 : 1); g.fillStyle = pe > .75 && !claro ? '#fff' : luz; g.beginPath(); g.arc(x, y, p[2], 0, 6.3); g.fill(); });
      g.globalCompositeOperation = 'source-over'; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = tin; var traco = function (a, b, al) { if (b <= a) return; g.globalAlpha = al; g.lineWidth = 2; g.beginPath(); for (var i = 0; i <= 80; i++) { var u = a + (b - a) * i / 80; i ? g.lineTo(X(u), Y(alt(u))) : g.moveTo(X(u), Y(alt(u))); } g.stroke(); }; traco(0, Math.min(c, fim), 1); if (cur >= 0) traco(cur, fim, .28);
      (o.marcos || []).forEach(function (m) { if (m.u > fim) return; g.globalAlpha = 1; g.fillStyle = tin; g.beginPath(); g.arc(X(m.u), Y(alt(m.u)), 3, 0, 6.3); g.fill(); });
      g.globalAlpha = .55; g.fillStyle = tin; g.beginPath(); g.arc(X(0), Y(alt(0)), 3.4, 0, 6.3); g.fill();
      var x = X(c), y = Y(alt(c)), ha = g.createRadialGradient(x, y, 0, x, y, 28); ha.addColorStop(0, luz); ha.addColorStop(1, 'transparent'); g.globalAlpha = claro ? .3 : .5 + (mov ? .12 * Math.sin(t * 2.2) : 0); g.fillStyle = ha; g.beginPath(); g.arc(x, y, 28, 0, 6.3); g.fill(); g.globalAlpha = 1; g.fillStyle = tin; g.beginPath(); g.arc(x, y, 5.5, 0, 6.3); g.fill();
      if (cur >= 0) { g.globalAlpha = .35; g.lineWidth = 1; g.beginPath(); g.moveTo(x, mg[0] - 8); g.lineTo(x, Hh - 6); g.stroke(); } g.globalAlpha = 1;
      if (mov || (A && performance.now() - t0 < 720)) raf = requestAnimationFrame(pinta);
    }
    var pede = function () { if (!raf && vivo) raf = requestAnimationFrame(pinta); };
    var perto = function (u) { var a = dia(P[0][0]), b = Math.max(a + 1, dia(P[P.length - 1][0])), x = a + (b - a) * u, bom = P[0]; P.forEach(function (q) { if (Math.abs(dia(q[0]) - x) < Math.abs(dia(bom[0]) - x)) bom = q; }); return { q: bom, u: (dia(bom[0]) - a) / (b - a) }; };
    window.addEventListener('resize', pede); return { dados: function (Q, zero, piso) { o.piso = piso || 0; P = Q; A = Bb && !parado() ? Bb : null; Bb = amostra(Q, zero); t0 = performance.now(); cur = -1; pede(); }, cursor: function (u) { cur = u; pede(); }, ate: function (u) { ate = u; pede(); }, perto: perto, u: function (x) { return Math.max(0, Math.min(1, (x - mg[3]) / (W - mg[1] - mg[3]))); }, fim: function () { vivo = false; window.removeEventListener('resize', pede); }, pede: pede, alt: alt };
  }

  /* ---------- abertura da aba Evolução ---------- */
  var MT = [['forca', 'Força'], ['volume', 'Volume'], ['peso', 'Peso']];
  function por(he) {
    var B; try { B = base(); } catch (e) { return false; } if (!B.ini) return false; if (vis) { vis.fim(); vis = null; }
    var ms = MT.filter(function (m) { var c = conta(m[0], 0, B); return c && c.P.length > 1; }); if (!ms.length) return false; if (!ms.some(function (m) { return m[0] === S.m; })) S.m = ms[0][0]; var ps = periodos(B); if (ps.indexOf(S.p) < 0) S.p = ps[ps.length - 1];
    var h1 = $('h1', he), mk = $('.sx-m', he), meio = $('.sx-meio-w', he); if (!h1 || !meio) return false; H.classList.add('jo-on');
    var jo = D.createElement('div'); jo.className = 'jo';
    jo.innerHTML = (ms.length > 1 ? '<div class="jo-m" role="group" aria-label="O que ver">' + ms.map(function (m) { return '<button type="button" data-m="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' : '') +
      '<div class="jo-g"><canvas aria-hidden="true"></canvas><input type="range" min="0" max="1000" value="1000" aria-label="Percorrer o gráfico"><output class="jo-o" hidden></output></div><div class="jo-ab"><p><span></span><b></b></p><p><span></span><b></b></p></div>' +
      '<div class="jo-p" role="group" aria-label="Período">' + ps.map(function (p) { return '<button type="button" data-p="' + p + '">' + rotP(p) + '</button>'; }).join('') + '</div>' + (B.dias.length > 2 ? '<button type="button" class="jo-r">Rever a jornada</button>' : '') + '<div class="jo-x"></div><p class="jo-n"></p>';
    meio.replaceWith(jo); var L = linha($('canvas', jo)), ip = $('input', jo), ou = $('.jo-o', jo), R = null; vis = L;
    function ver(foco) {
      R = conta(S.m, S.p, B); var vz = !R || R.P.length < 2;
      jo.querySelectorAll('[data-m]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === S.m)); }); jo.querySelectorAll('[data-p]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.p === S.p)); });
      if (mk) mk.textContent = 'Sua evolução'; h1.innerHTML = R ? R.t : 'Nada anotado<br><b>' + tempo(S.p, B) + '.</b>'; h1.setAttribute('aria-live', 'polite'); jo.classList.toggle('vz', vz); ip.value = 1000; ou.hidden = true;
      var ab = jo.querySelectorAll('.jo-ab p'); if (R) { [R.a, R.b].forEach(function (q, i) { ab[i].firstChild.textContent = q[0]; ab[i].lastChild.textContent = q[1]; }); }
      if (!vz) L.dados(R.P, S.m === 'volume', S.m === 'forca' ? .06 : 1.5);   /* variação mínima não vira subida grande no desenho */ $('.jo-n', jo).textContent = R ? R.nota : S.m === 'peso' ? 'Registre o peso na aba Dieta para ver a linha.' : 'Escolha um período maior.';
      $('.jo-x', jo).innerHTML = R && R.X ? R.X.slice(0, 3).filter(function (x) { return x.g > .004; }).map(function (x) { return '<button type="button" data-ex="' + E(x.id) + '"><span>' + E(nomeC(x.n)) + '</span><i>' + kgs(x.b[1], x.u[1])[0] + ' → <b>' + kgs(x.b[1], x.u[1])[1] + ' kg</b></i></button>'; }).join('') : '';
      if (foco && !parado()) { h1.classList.remove('jo-t'); void h1.offsetWidth; h1.classList.add('jo-t'); }
    }
    jo.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { S.m = b.dataset.m; ver(1); } else if (b.dataset.p != null) { S.p = +b.dataset.p; ver(1); } else if (b.dataset.ex) abrirExercicio(b.dataset.ex); else if (b.classList.contains('jo-r')) rever(B, b); });
    /* arrastar o dedo na linha mostra o dia e o valor; ao soltar volta para hoje */
    var solta = 0; ip.addEventListener('input', function () { if (!R) return; clearTimeout(solta); var r = L.perto(+ip.value / 1000); L.cursor(r.u); ou.hidden = false; ou.innerHTML = '<b>' + R.le(r.q[1]) + '</b> ' + (R.sem ? 'semana de ' : '') + curta(r.q[0]); var w = $('.jo-g', jo).clientWidth, x = 24 + r.u * (w - 54); ou.style.left = Math.max(ou.offsetWidth / 2 + 20, Math.min(w - ou.offsetWidth / 2 - 20, x)) + 'px'; ip.setAttribute('aria-valuetext', curta(r.q[0]) + ', ' + R.le(r.q[1])); });
    var volta = function () { clearTimeout(solta); solta = setTimeout(function () { ip.value = 1000; L.cursor(-1); ou.hidden = true; }, 1600); }; ip.addEventListener('change', volta); ip.addEventListener('blur', volta);
    ver(); return true;
  }

  /* ---------- rever a jornada ---------- */
  function capitulos(B) {
    var i0 = dia(B.ini), t = dia(B.hoje) - i0, K = [30, 60, 90, 180, 365].filter(function (k) { return k < t - 9; }), F = forca(B, '0000'), acum = function (d) { var v = 0, q = 0; B.dias.forEach(function (x) { if (x <= d) { q++; v += B.vol[x]; } }); return { n: q, v: v }; };
    if (K.length > 3) K = [K[0], K[Math.floor(K.length / 2)], K[K.length - 1]];
    var C = [{ d: B.ini, m: 'Dia 1', t: 'Começou aqui,<br><b>em ' + curta(B.ini) + '.</b>', s: acum(B.ini).v ? toneladas(acum(B.ini).v) + ' no primeiro treino.' : '' }];
    var teve = {}; K.concat([t]).forEach(function (k, j, T) {
      var d = iso(B.ini, -k), a = acum(d), fim = j === T.length - 1, g = null, X = null;
      if (F) { F.P.forEach(function (q) { if (q[0] <= d) g = q[1]; }); F.X.forEach(function (x) { var u = null; x.p.forEach(function (q) { if (q[0] <= d) u = q; }); if (u && !teve[x.id]) { var r = u[1] / x.b[1] - 1; if (r > .02 && (!X || r > X.r)) X = { r: r, id: x.id, n: x.n, a: x.b[1], b: u[1] }; } }); if (X) teve[X.id] = 1; }
      var gi = g == null ? 0 : Math.round(g * 100);
      C.push(fim ? { d: B.hoje, fim: 1, m: 'Hoje', t: gi > 0 ? gi + '% mais forte.<br><b>' + a.n + ' treinos depois.</b>' : 'Você apareceu.<br><b>' + a.n + ' vezes.</b>', s: toneladas(a.v) + ' levantadas desde ' + curta(B.ini) + '.', g: gi, n: a.n, v: a.v } : { d: d, m: k + ' dias', t: a.n + ' treinos<br><b>' + (gi > 0 ? 'e ' + gi + '% mais força.' : 'feitos.') + '</b>', s: X ? nomeC(X.n) + ': de ' + kgs(X.a, X.b)[0] + ' para ' + kgs(X.a, X.b)[1] + ' kg.' : toneladas(a.v) + ' levantadas.' });
    });
    return { C: C, i0: i0, t: t, F: F };
  }
  /* quanto cada músculo já trabalhou até o dia (para acender o corpo) */
  function musculos(B) {
    var ev = dadosEvo(), T = {}, mx = 1; Object.keys(ev.ex).forEach(function (id) { var x = null; try { x = prescDe(id); } catch (e) {} if (!x) return; ev.ex[id].p.forEach(function (q) { (x.pm || []).forEach(function (m) { (T[m] = T[m] || []).push(q[0]); }); }); });
    Object.keys(T).forEach(function (m) { T[m].sort(); mx = Math.max(mx, T[m].length); }); return function (d) { var o = {}; Object.keys(T).forEach(function (m) { var c = 0; while (c < T[m].length && T[m][c] <= d) c++; o[m] = c ? Math.min(1, .16 + .84 * Math.sqrt(c / mx)) : 0; }); return o; };
  }
  function rever(B, bt) {
    var J = capitulos(B), C = J.C, mus = musculos(B), o = D.createElement('div'), F = J.F || { P: B.dias.map(function (d, i) { return [d, i]; }) }, P = F.P.slice(); if (P[P.length - 1][0] < B.hoje) P.push([B.hoje, P[P.length - 1][1]]); if (P[0][0] > B.ini) P.unshift([B.ini, P[0][1]]);
    var U = C.map(function (c) { return Math.max(0, Math.min(1, (dia(c.d) - J.i0) / J.t)); }), ant = D.body.style.overflow; D.body.style.overflow = 'hidden'; D.body.classList.add('sd-cena');
    o.className = 'fbp jr'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Rever a jornada');
    o.innerHTML = '<div class="jr-t"><button type="button" class="fbp-x" aria-label="Fechar">×</button></div><div class="jr-h" aria-hidden="true"></div><div class="jr-c" aria-live="polite"><p></p><h2 tabindex="-1"></h2><span></span></div><div class="jr-l"><canvas aria-hidden="true"></canvas><input type="range" min="0" max="1000" value="0" aria-label="Percorrer a jornada"></div><div class="jr-n"><button type="button" class="jr-s"></button><button type="button" class="jr-b"></button></div>';
    D.body.appendChild(o); var L = linha($('canvas', o), { graos: 260, margem: [30, 32, 26, 28], marcos: U.slice(1, -1).map(function (u) { return { u: u }; }) }), ip = $('input', o), holo = null, cap = -1, u = 0, toca = !parado(), espera = 0, ult = 0, vivo = true, bS = $('.jr-s', o), bB = $('.jr-b', o); L.dados(P, false, J.F ? .06 : 0); L.ate(0);
    try { if (window.SL_SINAIS && SL_SINAIS.holo) holo = SL_SINAIS.holo($('.jr-h', o), { amp: .5, niv: {} }); } catch (e) {}
    function fecha() { vivo = false; L.fim(); if (holo) holo.fim(); o.remove(); D.body.style.overflow = ant; D.body.classList.remove('sd-cena'); D.removeEventListener('keydown', tecla); if (window.IM) IM.atualizar(); if (bt && bt.isConnected) bt.focus({ preventScroll: true }); }
    function botoes() { var f = cap === C.length - 1; bB.textContent = f ? 'Compartilhar' : toca ? 'Pausar' : parado() ? 'Próximo' : 'Continuar'; bB.classList.toggle('pri', f); bS.textContent = f ? 'Ver de novo' : 'Pular'; }
    function mostra(k) { if (k === cap) return; cap = k; var c = C[k], b = $('.jr-c', o); b.children[0].textContent = c.m; b.children[1].innerHTML = c.t; b.children[2].textContent = c.s || ''; if (!parado()) { b.classList.remove('vai'); void b.offsetWidth; b.classList.add('vai'); } if (holo) holo.niv(mus(c.d)); botoes(); }
    var iu = function () { var k = 0; U.forEach(function (x, i) { if (u >= x - .002) k = i; }); return k; };
    function passo(ag) {
      if (!vivo) return; requestAnimationFrame(passo); var dt = Math.min(60, ag - (ult || ag)); ult = ag; if (!toca) return; if (espera > 0) { espera -= dt; return; } if (cap === C.length - 1) { toca = false; botoes(); return; }
      var alvo = U[cap + 1], de = U[cap], ve = (alvo - de) / 1700 * dt; u = Math.min(alvo, u + Math.max(ve, .0004)); L.ate(u); ip.value = Math.round(u * 1000); if (u >= alvo) { mostra(cap + 1); espera = cap === C.length - 1 ? 0 : 2300; }
    }
    function vai(k) { if (!C[k]) return; u = U[k]; L.ate(u); ip.value = Math.round(u * 1000); mostra(k); }
    ip.addEventListener('input', function () { toca = false; u = +ip.value / 1000; L.ate(u); var k = iu(); if (k !== cap) mostra(k); else botoes(); });
    bB.onclick = function () { if (cap === C.length - 1) return manda(B, J, P, holo, bB); if (parado()) return vai(cap + 1); toca = !toca; espera = 0; botoes(); };
    bS.onclick = function () { if (cap === C.length - 1) { cap = -1; vai(0); toca = !parado(); espera = 1800; botoes(); } else { toca = false; vai(C.length - 1); botoes(); } };
    var tecla = function (e) { if (e.key === 'Escape') fecha(); else if (e.key === 'Tab') { var f = [].slice.call(o.querySelectorAll('button,input')), a = f[0], z = f[f.length - 1]; if (e.shiftKey && D.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && D.activeElement === z) { e.preventDefault(); a.focus(); } } };
    D.addEventListener('keydown', tecla); $('.fbp-x', o).onclick = fecha; vai(0); espera = 1800; $('h2', o).focus({ preventScroll: true }); requestAnimationFrame(passo); o.jr = { vai: vai, para: function () { toca = false; } };
  }

  /* ---------- imagem para os stories: força, treinos e carga. Peso fica de fora ---------- */
  function imagem(B, J, P, foto) {
    var W = 1080, A = 1920, c = D.createElement('canvas'), g = c.getContext('2d'), f = J.C[J.C.length - 1], cs = getComputedStyle(H), luz = cs.getPropertyValue('--im-luz').trim(), F = function (p, k) { return p + ' ' + k + 'px "Inter Tight", system-ui, sans-serif'; }; c.width = W; c.height = A; var cl = H.classList.contains('gl-papel') || !H.classList.contains('gl'), fu = cl ? '242,242,238' : '5,7,15', ti = cl ? '15,17,22' : '255,255,255'; if (!/^#[0-9a-f]{6}$/i.test(luz)) luz = cl ? '#4a5aa8' : '#97a3ff';
    g.fillStyle = 'rgb(' + fu + ')'; g.fillRect(0, 0, W, A); var r = g.createRadialGradient(W * .5, 640, 0, W * .5, 640, 900); r.addColorStop(0, luz + (cl ? '2a' : '55')); r.addColorStop(1, luz + '00'); g.fillStyle = r; g.fillRect(0, 0, W, A);
    if (foto) { var h = 1040, w = foto.width * h / foto.height; g.drawImage(foto, (W - w) / 2, 120, w, h); r = g.createLinearGradient(0, 900, 0, 1300); r.addColorStop(0, 'rgba(' + fu + ',0)'); r.addColorStop(1, 'rgba(' + fu + ',1)'); g.fillStyle = r; g.fillRect(0, 900, W, 1020); }
    var M = 84, dd = J.t, s; g.fillStyle = 'rgba(' + ti + ',.72)'; g.font = F(500, 38); g.fillText('Minha jornada, desde ' + curta(B.ini), M, 1205); g.fillStyle = 'rgb(' + ti + ')'; s = f.g > 0 ? [f.g + '% mais forte.', 'em ' + dd + ' dias.'] : [f.n + ' treinos.', 'em ' + dd + ' dias.']; g.font = F(300, 124); g.letterSpacing = '-5px'; g.fillText(s[0], M - 6, 1325); g.font = F(600, 124); g.fillText(s[1], M - 6, 1449); g.letterSpacing = '0px';
    var x0 = dia(P[0][0]), x1 = Math.max(x0 + 1, dia(P[P.length - 1][0])), vs = P.map(function (q) { return q[1]; }), mn = Math.min.apply(0, vs), mx = Math.max.apply(0, vs), X = function (q) { return M + (dia(q[0]) - x0) / (x1 - x0) * (W - 2 * M - 12); }, Y = function (v) { return 1660 - (v - mn) / (mx - mn || 1) * 130; }, u = P[P.length - 1];
    g.lineJoin = g.lineCap = 'round'; g.shadowColor = luz; g.shadowBlur = cl ? 0 : 36; g.strokeStyle = 'rgb(' + ti + ')'; g.lineWidth = 6; g.beginPath(); P.forEach(function (q, i) { i ? g.lineTo(X(q), Y(q[1])) : g.moveTo(X(q), Y(q[1])); }); g.stroke(); g.fillStyle = 'rgb(' + ti + ')'; g.beginPath(); g.arc(X(u), Y(u[1]), 14, 0, 6.3); g.fill(); g.shadowBlur = 0;
    g.font = F(600, 46); g.fillText(f.n + ' treinos', M, 1768); g.fillText(toneladas(f.v), M + 330, 1768); g.fillStyle = 'rgba(' + ti + ',.72)'; g.font = F(500, 32); g.textAlign = 'right'; var mc = (window.SNAP && SNAP.marca) || ''; try { mc = marcaAl() || mc; } catch (e) {} g.fillText(mc || 'Seu Logbook', W - M, 1768); return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', .93); });
  }
  function manda(B, J, P, holo, b) {
    b.disabled = true; b.textContent = 'Preparando…'; var fim = function () { b.disabled = false; b.textContent = 'Compartilhar'; };
    Promise.resolve(holo && holo.foto ? holo.foto() : null).catch(function () { return null; }).then(function (ft) { return imagem(B, J, P, ft); }).then(function (bl) { if (window.SL_JORNADA.aoGerar && window.SL_JORNADA.aoGerar(bl)) return; return Cartao.enviar({ blob: bl, nome: 'minha-jornada.jpg' }); }).then(fim, fim);
  }

  var css = 'html.sxa .sx-heroi h1.jo-t{animation:joT .5s cubic-bezier(.16,1,.3,1)}@keyframes joT{from{opacity:0;filter:blur(9px)}}.jo{margin:16px 0 26px;color:var(--sx-ink)}.jo button,.jr button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.jo-m,.jo-p{display:flex;gap:24px}.jo-m button,.jo-p button{position:relative;min-height:44px;font-size:16.5px;letter-spacing:-.015em;color:var(--sx-mut)}.jo-m [aria-pressed=true],.jo-p [aria-pressed=true]{color:var(--sx-ink);font-weight:600}.jo-p{justify-content:space-between;gap:0;border-top:1px solid var(--sx-edge2,var(--rule))}.jo-p button{min-width:60px;min-height:48px}.jo-p button::before{content:"";position:absolute;left:0;right:0;top:-1px;height:2px;background:var(--im-luz);transform:scaleX(0);transition:transform .45s cubic-bezier(.16,1,.3,1)}.jo-p [aria-pressed=true]::before{transform:none}' +
    '.jo-g{position:relative;height:clamp(182px,26vh,250px);margin:-6px -20px 0}.jo-g canvas,.jr-l canvas{position:absolute;inset:0;width:100%;height:100%}.jo-g input,.jr-l input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}.jo-g:has(input:focus-visible),.jr-l:has(input:focus-visible){outline:2px solid var(--im-luz);outline-offset:-2px;border-radius:14px}.jo-o{position:absolute;top:-2px;transform:translateX(-50%);white-space:nowrap;font-size:14.5px;color:var(--sx-mut);pointer-events:none;padding:3px 10px;border-radius:99px;background:var(--sx-chao,rgba(6,8,16,.82))}html.gl-papel .jo-o,html:not(.gl) .jo-o{background:rgba(246,246,242,.92)}.jo-o[hidden]{display:none}.jo-o b{font-size:17px;font-weight:600;color:var(--sx-ink)}' +
    '.jo-ab{display:flex;justify-content:space-between;gap:16px;margin:2px 0 16px}.jo-ab p{margin:0}.jo-ab p+p{text-align:right}.jo-ab span{display:block;font-size:14px;color:var(--sx-mut)}.jo-ab b{font-size:22px;font-weight:300;letter-spacing:-.03em;font-variant-numeric:tabular-nums}.jo-ab p+p b{font-weight:600}.jo.vz .jo-g,.jo.vz .jo-ab{visibility:hidden}' +
    '.jo-x{margin:14px 0 0}.jo-x button{display:flex;width:100%;min-height:46px;align-items:center;justify-content:space-between;gap:14px;text-align:left;font-size:15.5px}.jo-x span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jo-x i{flex:none;font-style:normal;color:var(--sx-mut);font-variant-numeric:tabular-nums}.jo-x b{font-weight:600;color:var(--sx-ink)}.jo-n{margin:6px 0 0;font-size:14px;line-height:1.45;color:var(--sx-mut)}' +
    '.jo .jo-r{display:block;margin-top:10px;width:100%;min-height:56px;border-radius:28px;background:var(--sx-cta);color:var(--sx-cta-ink);font-size:16.5px;font-weight:600}' +
    '.fbp.jr{padding-left:24px;padding-right:24px}.jr-t{display:flex;justify-content:flex-end;position:relative;z-index:3}.jr .fbp-x{width:48px;height:48px;margin:0 -12px 0 0;font-size:30px;font-weight:300;line-height:1}.jr-h{position:relative;flex:1 1 0;min-height:90px;margin:-44px -24px 0}.jr-c{position:relative;z-index:2;min-height:158px}.jr-c p{margin:0;font-size:16px;color:var(--sx-mut)}.jr-c h2{margin:4px 0 10px;font-size:clamp(32px,9.6vw,50px);line-height:1.03;font-weight:300;letter-spacing:-.045em}.jr-c h2:focus,.jr-c h2:focus-visible{outline:0!important}.jr-c h2 b{font-weight:600}.jr-c span{font-size:16px;line-height:1.4;color:var(--sx-mut)}.jr-c.vai>*{animation:joT .7s cubic-bezier(.16,1,.3,1) backwards}.jr-c.vai>:nth-child(2){animation-delay:.08s}.jr-c.vai>:nth-child(3){animation-delay:.2s}' +
    '.jr-l{position:relative;height:124px;margin:0 -28px 4px}.jr-n{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:56px}.jr-n button{min-height:56px;min-width:96px;font-size:16.5px;text-align:left;color:var(--sx-mut)}.jr-n .jr-b{text-align:right;color:var(--sx-ink);font-weight:600}.jr-n .jr-b.pri{flex:1;max-width:260px;border-radius:28px;background:var(--sx-cta);color:var(--sx-cta-ink);text-align:center}.jr button:focus-visible,.jo button:focus-visible{outline:2px solid var(--im-luz);outline-offset:2px}' +
    '@media (min-width:700px){.fbp.jr{padding-left:max(24px,calc(50vw - 300px));padding-right:max(24px,calc(50vw - 300px))}}@media (min-width:960px){.fbp.jr{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);grid-template-rows:auto 1fr auto auto 1fr;column-gap:64px;padding:16px max(48px,calc(50vw - 560px)) 24px}.jr-t{grid-area:1/1/2/3}.jr-h{grid-area:1/1/6/2;margin:0}.jr-c{grid-area:3/2;min-height:190px}.jr-l{grid-area:4/2}.jr-n{grid-area:5/2;align-self:start}.jo{margin-bottom:0}.jo-g{height:clamp(130px,22vh,230px)}.jo-p button{min-height:44px}}@media (max-height:640px){.jr-c{min-height:128px}.jr-l{height:76px}}@media (prefers-reduced-motion:reduce){.jo *,.jr *,.jo-t{animation:none!important;transition:none!important}}html.gl-rm :is(.jo,.jr) *{animation:none!important;transition:none!important}';
  var st = D.createElement('style'); st.textContent = css; D.head.appendChild(st);
  window.SL_JORNADA = { por: por, base: base, conta: conta, capitulos: capitulos, sai: function () { H.classList.remove('jo-on'); if (vis) { vis.fim(); vis = null; } } };
})();
