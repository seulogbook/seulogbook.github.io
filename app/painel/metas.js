/* Seu Logbook · meta com previsão (painel e app do aluno).
   Profissional: força e testes em Treino › Periodização; peso em Dieta. Escolhe a marca e a data (pode ser o fim de um bloco) e vê onde o aluno deve chegar.
   Aluno: em Evolução, quanto falta e a curva; a previsão só aparece se o profissional ligar (campo ver).
   a.metas = [{ id, tipo: 'ex' | 'peso' | 'teste', ref, n, v (marca), r (repetições, só em 'ex'), v0 (valor ao criar), ini, fim, ver, bat (dia em que bateu), enc (dia em que foi encerrada) }]
   A previsão é uma ESTIMATIVA nossa: ritmo das últimas 8 semanas, que vai diminuindo com o tempo (TAU), com faixa de cerca de 80%. TAU não foi validado com alunos.
   Ligar para todos: LIBERADO = true. Antes disso só abre com metas=1 no endereço; metas=0 desliga neste aparelho até fechar a aba. */
(function () {
  'use strict';
  var D = document, H = D.documentElement, PAINEL = !/aluno\.html/.test(location.pathname), LIBERADO = false;
  var F = (/[?&#]metas=([01])/.exec(location.search + location.hash) || [])[1] || ''; try { if (F) sessionStorage.setItem('sl-metas', F); else F = sessionStorage.getItem('sl-metas') || ''; } catch (e) {}
  if (F === '0' || (!LIBERADO && F !== '1')) return;
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var nf = function (v, c) { return (Math.abs(v) < 0.005 ? 0 : v).toLocaleString('pt-BR', { maximumFractionDigits: c == null ? 1 : c }); };
  var okD = function (d) { return /^\d{4}-\d\d-\d\d$/.test(d || ''); }, dt = function (d) { return new Date(d + 'T12:00:00'); };
  var difD = function (a, b) { return Math.round((dt(b) - dt(a)) / 864e5); }, maisD = function (d, n) { var x = dt(d); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  var hojeD = function () { return PAINEL ? todayISO() : hojeISO(); };
  var curta = function (d) { var p = d.split('-'); return p[2] + '/' + p[1] + (Math.abs(difD(hojeD(), d)) > 300 ? '/' + p[0].slice(2) : ''); };

  /* ---------- a conta ---------- */
  var TAU = 12, JAN = 8, ANTES = 16;                       /* semanas */
  var MIN = { ex: 6, peso: 5, teste: 3 };                  /* treinos, semanas com pesagem, testes */
  var fator = function (m) { return m.tipo === 'ex' ? 1 + (m.r > 1 ? m.r : 0) / 30 : 1; };   /* 1RM estimado (Epley) para a carga em r repetições */
  /* carga leve de semana regenerativa não é perda de força: fica fora da curva o que está mais de 8% abaixo do melhor das 6 semanas anteriores */
  function limpa(P) { return P.filter(function (p) { var mx = p[1]; P.forEach(function (q) { if (q[0] <= p[0] && q[0] >= p[0] - 6) mx = Math.max(mx, q[1]); }); return p[1] >= mx * 0.92; }); }
  /* pesagens oscilam por dia: vira a média de cada 7 dias, contando de hoje para trás */
  function porSemana(P) { var S = {}; P.forEach(function (p) { var w = Math.ceil(p[0] - 1e-6); (S[w] = S[w] || []).push(p[1]); }); return Object.keys(S).map(Number).sort(function (a, b) { return a - b; }).map(function (w) { return [Math.min(0, w), S[w].reduce(function (s, v) { return s + v; }, 0) / S[w].length]; }); }
  /* m = meta; B = [[dia, valor bruto]] */
  function conta(m, B) {
    var h = hojeD(), f = fator(m), P = (B || []).filter(function (p) { return okD(p[0]) && p[1] > 0 && p[0] <= h; }).map(function (p) { return [difD(h, p[0]) / 7, p[1] / f]; }).filter(function (p) { return p[0] >= -ANTES || m.tipo === 'teste'; }).sort(function (a, b) { return a[0] - b[0]; });
    if (m.tipo === 'ex') P = limpa(P); if (m.tipo === 'peso') P = porSemana(P);
    var o = { m: m, P: P, T: difD(h, m.fim) / 7, un: m.tipo === 'teste' ? m.un || '' : 'kg' }; if (!P.length) return o;
    o.ini = P[0][1]; o.dir = m.menor || (m.tipo === 'peso' && m.v < (m.v0 || o.ini)) ? -1 : 1;   /* v0 = valor no dia em que a meta foi criada */
    /* hoje = a melhor marca das últimas 3 semanas (no peso, a última média) */
    var ult = P[P.length - 1]; o.hoje = m.tipo === 'peso' ? ult[1] : P.filter(function (p) { return p[0] >= ult[0] - 3; }).reduce(function (b, p) { return o.dir * (p[1] - b) > 0 ? p[1] : b; }, ult[1]); if (m.tipo === 'teste') o.hoje = ult[1];
    var ref = Math.max(o.hoje, m.v); o.c = m.tipo === 'peso' ? 1 : m.tipo === 'teste' ? (ref < 10 ? 2 : 1) : ref < 20 ? 1 : 0; o.passo = m.tipo === 'peso' ? 0.5 : m.tipo === 'teste' ? (ref < 10 ? 0.05 : ref < 30 ? 0.5 : 1) : ref < 20 ? 0.5 : 1;
    var x = Math.pow(10, o.c), rd = function (v) { return Math.round(v * x) / x; }; o.rd = rd;
    o.bateu = !!m.bat || o.dir * (rd(o.hoje) - m.v) >= 0; o.tem = P.length >= MIN[m.tipo]; o.velho = ult[0] < -4 && m.tipo !== 'teste'; o.venceu = !o.bateu && o.T < 0;
    if (!o.tem || o.velho) { o.st = o.bateu ? 'bateu' : o.venceu ? 'venceu' : 'sem'; return o; }
    var R = P.filter(function (p) { return p[0] >= -JAN; }); if (R.length < 3 || m.tipo === 'teste') R = P.slice(-6); var n = R.length, so = function (g) { return R.reduce(function (s, p) { return s + g(p); }, 0); };
    var mx = so(function (p) { return p[0]; }) / n, my = so(function (p) { return p[1]; }) / n, sxx = so(function (p) { return Math.pow(p[0] - mx, 2); }) || 1, b = so(function (p) { return (p[0] - mx) * (p[1] - my); }) / sxx;
    var res = Math.sqrt(so(function (p) { return Math.pow(p[1] - my - b * (p[0] - mx), 2); }) / Math.max(1, n - 2)), eb = res / Math.sqrt(sxx), base = my + b * (0 - mx);
    o.b = b; var anda = o.dir * b / my, min = m.tipo === 'peso' ? 0.0005 : 0.0025, topo = function (L) { return L.reduce(function (s, p) { return Math.max(s, p[1]); }, 0); }, ant = P.filter(function (p) { return p[0] < -4; });
    var trava = m.tipo === 'ex' && ant.length > 2 && topo(P.filter(function (p) { return p[0] >= -4; })) <= topo(ant) * 1.005;   /* sem marca nova há 4 semanas */
    var tp = topo(P), pr = P.find(function (p) { return p[1] >= tp * 0.995; }); o.sp = Math.max(1, Math.round(-pr[0]));
    o.contra = anda <= -min && !(trava && o.hoje >= tp * 0.98);   /* perto do melhor é parado; longe dele, está caindo */ o.parado = !o.contra && (Math.abs(anda) < min || trava);
    o.em = function (s) { var e = TAU * (1 - Math.exp(-s / TAU)), c = base + b * e, w = 1.4 * Math.sqrt(res * res * (1 + 1 / n) + Math.pow(eb * s, 2) + Math.pow(0.18 * b * s, 2)); return [c - w, c, c + w]; };
    if (o.T > 0) { var q = o.em(o.T); o.lo = q[0]; o.ce = q[1]; o.hi = q[2]; o.rlo = rd(q[0]); o.rce = rd(q[1]); o.rhi = rd(q[2]); }
    var passa = function (v) { return o.dir * (v - m.v) >= 0; };
    o.st = o.bateu ? 'bateu' : o.venceu ? 'venceu' : o.T <= 0 ? 'sem' : o.contra ? 'contra' : o.parado ? 'parado' : passa(o.rce) ? 'ritmo' : passa(o.dir > 0 ? o.rhi : o.rlo) ? 'apertada' : 'longe';
    if (o.st === 'apertada' || o.st === 'longe') for (var s = 1; s <= 24; s++) if (passa(o.em(s)[1])) { o.quando = s; break; }
    return o;
  }
  var prevista = function (o) { return !!o.em && o.T > 0 && !o.bateu; };
  var val = function (o, v) { return nf(o.rd ? o.rd(v) : v, o.c) + (o.un ? ' ' + o.un : ''); };
  var falta = function (o) { var d = Math.abs(o.rd(o.hoje) - o.m.v); return (d < 2 ? 'Falta ' : 'Faltam ') + nf(d, 2); };
  var faixa = function (o) { return o.rlo === o.rhi ? 'perto de ' + val(o, o.rce) : 'entre ' + nf(o.rlo, o.c) + ' e ' + val(o, o.rhi); };
  var reps = function (m) { return m.tipo === 'ex' ? m.r > 1 ? ' para ' + m.r + ' repetições' : ' para 1 repetição' : ''; };
  var sem = function (n) { return n + (n === 1 ? ' semana' : ' semanas'); };

  /* ---------- a curva: histórico em pontos de luz, a faixa prevista e o anel da meta. Cores do tema. ---------- */
  var tinta = D.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function rgb(cor) { tinta.canvas.width = tinta.canvas.height = 1; tinta.fillStyle = '#888'; tinta.fillStyle = cor; tinta.fillRect(0, 0, 1, 1); var p = tinta.getImageData(0, 0, 1, 1).data; return [p[0], p[1], p[2]]; }
  var quieto = function () { return /(^| )(gl-rm|gl-leve)( |$)/.test(H.className) || matchMedia('(prefers-reduced-motion:reduce)').matches; };
  function Curva(cx, leit) {
    var cv = D.createElement('canvas'), c = cv.getContext('2d'), N = 520, z = 7, rnd = function () { return (z = z * 16807 % 2147483647) / 2147483647; }, Q = [], o = null, dom = null, alvo = null, sel = null, W = 0, A = 0, dpr = 1, visto = true, ped = 0, ult = 0, ink, ac, claro, vivo = true;
    for (var i = 0; i < N; i++) Q.push({ u: rnd(), g: rnd() + rnd() + rnd() + rnd() - 2, s: 0.8 + rnd() * 1.3, f: rnd() * 6.28, a: 0.35 + rnd() * 0.65 });
    cv.setAttribute('role', 'img'); cx.appendChild(cv);
    var L = 10, R = 16, T = 40, B = 28, X = function (t) { return L + (t - alvo.t0) / (dom.t1 - alvo.t0) * (W - L - R); }, Y = function (v) { return A - B - (v - dom.a) / (dom.z - dom.a) * (A - T - B); };
    var em = function (t) { var P = o.P; for (var i = 1; i < P.length; i++) if (t <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0] || 1); return P[P.length - 1][1]; };
    var cor = function (q, a) { return 'rgba(' + q[0] + ',' + q[1] + ',' + q[2] + ',' + a + ')'; };
    function cores() { var s = getComputedStyle(cx); ink = rgb(s.color); ac = rgb(s.getPropertyValue('--accent-ink').trim() || s.getPropertyValue('--accent').trim() || s.color); claro = ink[0] + ink[1] + ink[2] < 380; }
    function por(x) {
      o = x; sel = null; if (!o.P.length) return; var v = o.P.map(function (p) { return p[1]; }).concat(o.m.v, prevista(o) ? [o.lo, o.hi] : []), a = Math.min.apply(null, v), b = Math.max.apply(null, v), f = (b - a) * 0.08 || Math.abs(b) * 0.02 || 1, t0 = Math.min(o.P[0][0], -1);
      alvo = { t0: t0, t1: o.T > 0 && !o.bateu ? o.T : Math.max(1, -t0 * 0.16), a: a - f, z: b + f }; if (!dom || quieto()) dom = { t1: alvo.t1, a: alvo.a, z: alvo.z }; cores(); diz(); pede();
    }
    function diz() { leit.textContent = sel == null ? 'Toque na curva para ver cada registro' : curta(maisD(hojeD(), Math.round(o.P[sel][0] * 7))) + ': ' + val(o, o.P[sel][1]) + reps(o.m) + (o.m.tipo === 'peso' ? ' (média da semana)' : ''); cv.setAttribute('aria-label', o.m.n + ': de ' + val(o, o.ini) + ' para ' + val(o, o.hoje) + ', meta de ' + val(o, o.m.v)); }
    function des(ms) {
      if (!o || !o.P.length || W < 40) return; var t = ms / 1000, qt = quieto(), pv = prevista(o); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, A);
      ['t1', 'a', 'z'].forEach(function (k) { dom[k] += (alvo[k] - dom[k]) * (qt ? 1 : 0.16); });
      var xh = X(o.P[o.P.length - 1][0]), yh = Y(o.P[o.P.length - 1][1]), gr = Math.max(46, Math.min(110, yh, A - yh)), g = c.createRadialGradient(xh, yh, 0, xh, yh, gr); g.addColorStop(0, cor(ac, claro ? 0.13 : 0.26)); g.addColorStop(1, cor(ac, 0)); c.fillStyle = g; c.fillRect(xh - gr, yh - gr, gr * 2, gr * 2);
      var nh = pv ? 0.62 : 1, tu = o.P[o.P.length - 1][0];
      Q.forEach(function (p, i) { var mv = qt ? 0 : Math.sin(t * 0.9 + p.f) * 1.5, x, y, a;
        if (i / N < nh) { x = X(alvo.t0 + (tu - alvo.t0) * p.u); y = Y(em(alvo.t0 + (tu - alvo.t0) * p.u)) + p.g * (4 + 4 * (1 - p.u)) + mv; a = p.a * (0.3 + 0.7 * p.u); c.fillStyle = cor(p.u > 0.55 ? ink : ac, a); if (x < X(o.P[0][0]) - 1) return; }
        else { var u = (p.u + (qt ? 0 : t * 0.018)) % 1, s = u * o.T, e = o.em(s), k = Math.min(1, s / 1.5); x = X(s); y = Y(o.hoje + (e[1] - o.hoje) * k + p.g * 0.8 * (e[2] - e[1]) * k) + mv; c.fillStyle = cor(ac, p.a * 0.75 * Math.min(1, (1 - u) * 9) * (1 - u * 0.3)); }
        c.fillRect(x, y, p.s, p.s); });
      if (pv) { c.strokeStyle = cor(ac, 0.42); c.lineWidth = 1; [0, 2].forEach(function (k) { c.beginPath(); for (var s = 0; s <= o.T + 0.01; s += 0.25) c.lineTo(X(s), Y(o.hoje + (o.em(s)[k] - o.hoje) * Math.min(1, s / 1.5))); c.stroke(); }); }
      c.fillStyle = cor(ink, 1); o.P.forEach(function (p, i) { c.beginPath(); c.arc(X(p[0]), Y(p[1]), i === sel ? 5 : 2, 0, 7); c.fill(); }); if (sel != null) { c.fillStyle = cor(ink, 0.25); c.fillRect(X(o.P[sel][0]), T - 8, 1, A - T - B + 8); }
      c.fillStyle = cor(ink, 1); c.beginPath(); c.arc(xh, yh, 5, 0, 7); c.fill();
      var fut = o.T > 0 && !o.bateu, xg = o.bateu ? xh : fut ? X(o.T) : W - R, yg = Y(o.m.v); c.setLineDash([2, 6]); c.strokeStyle = cor(ink, 0.45); c.beginPath(); c.moveTo(L, yg); c.lineTo(fut ? xg - 10 : W - R, yg); c.stroke(); c.setLineDash([]);
      if (fut || o.bateu) { c.strokeStyle = cor(ink, 1); c.lineWidth = 1.5; c.beginPath(); c.arc(xg, o.bateu ? yh : yg, o.bateu ? 13 : 8, 0, 7); c.stroke(); } if (o.bateu) { c.strokeStyle = cor(ac, 0.6); c.beginPath(); c.arc(xg, yh, 22, 0, 7); c.stroke(); }
      var fo = getComputedStyle(cx).fontFamily; c.font = '600 14px ' + fo; c.fillStyle = cor(ink, 1); c.textAlign = 'right'; c.fillText('Meta ' + val(o, o.m.v), W - 6, Math.max(16, Math.min(yg - 16, pv ? Y(o.hi) - 10 : A)));
      c.font = '500 13px ' + fo; c.fillStyle = cor(ink, 0.72); c.textAlign = 'left'; var d0 = curta(maisD(hojeD(), Math.round(o.P[0][0] * 7))), xt = X(0); if (xt > 78) c.fillText(d0, 4, A - 6); c.textAlign = 'center'; if (!fut) { c.textAlign = 'right'; c.fillText('hoje', W - 6, A - 6); } else { if (xt < W - 74) c.fillText('hoje', Math.max(20, xt), A - 6); c.textAlign = 'right'; c.fillText(curta(o.m.fim), W - 6, A - 6); }
    }
    function pede() { if (!ped && vivo) ped = requestAnimationFrame(q); }
    function q(ms) { ped = 0; if (!cx.isConnected) return fim(); if (!o || !o.P.length) return; var mexe = Math.abs(alvo.t1 - dom.t1) + Math.abs(alvo.z - dom.z) + Math.abs(alvo.a - dom.a) > 0.02; if (mexe || quieto() || ms - ult > 32) {   /* parado, cada pedido desenha uma vez */ ult = ms; des(ms); } if (visto && !D.hidden && (mexe || !quieto())) pede(); }
    function tam() { cores(); W = cx.clientWidth; A = cx.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(A * dpr); pede(); }
    function fim() { vivo = false; ro.disconnect(); io.disconnect(); mo.disconnect(); D.removeEventListener('visibilitychange', pede); }
    var ro = new ResizeObserver(tam), io = new IntersectionObserver(function (e) { visto = e[e.length - 1].isIntersecting; if (visto) pede(); }), mo = new MutationObserver(function () { cores(); pede(); }); ro.observe(cx); io.observe(cx); mo.observe(H, { attributes: true, attributeFilter: ['class', 'style', 'data-cor'] }); D.addEventListener('visibilitychange', pede); if (D.fonts && D.fonts.ready) D.fonts.ready.then(pede);
    function pega(e) { if (!o || !o.P.length) return; var x = e.clientX - cx.getBoundingClientRect().left, m = 0; o.P.forEach(function (p, i) { if (Math.abs(X(p[0]) - x) < Math.abs(X(o.P[m][0]) - x)) m = i; }); sel = m; diz(); pede(); }
    cx.addEventListener('pointerdown', pega); cx.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.buttons) pega(e); }); cx.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && o) { sel = null; diz(); pede(); } });
    return por;
  }
  /* bloco pronto: título, curva e frase. T = { sobre, tit, frase } */
  function monta(cx, o, T) {
    cx.innerHTML = '<p class="mt-s">' + E(T.sobre) + '</p><div class="mt-t" role="heading" aria-level="3">' + T.tit + '</div>' + (o.P.length ? '<div class="mt-c"></div><p class="mt-l" aria-live="polite"></p>' : '') + (T.frase ? '<p class="mt-f">' + E(T.frase) + '</p>' : '');
    if (o.P.length) Curva(cx.querySelector('.mt-c'), cx.querySelector('.mt-l'))(o);
  }
  /* aba escolhida: foco e inteira à vista, sem mexer na rolagem da página */
  function ver(f) { if (!f) return; f.focus({ preventScroll: true }); var p = f.parentElement; p.scrollLeft = Math.max(0, f.offsetLeft - p.offsetLeft - 24); }
  var css = D.createElement('style');
  css.textContent = '.mt{color:var(--ink);min-width:0;max-width:100%}.mt-x,.mt-ab{min-width:0;max-width:100%}.mt-s{margin:0;font-size:14px;line-height:1.4;color:var(--ink-2)}.mt .mt-t{display:block;margin:4px 0 0;font-size:27px;line-height:1.12;font-weight:300;letter-spacing:-.03em;text-wrap:balance;text-transform:none;color:var(--ink)}.mt-t b{font-weight:600}.mt-c{position:relative;height:216px;margin:10px -4px 0;touch-action:pan-y;color:var(--ink)}.mt-c canvas{position:absolute;inset:0;width:100%;height:100%}.mt-l{margin:2px 0 0;min-height:20px;text-align:center;font-size:13.5px;color:var(--ink-2)}.mt-f{margin:12px 0 0;font-size:15.5px;line-height:1.45}' +
    '.mt-ab{display:flex;gap:20px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--rule);margin:0 0 14px}.mt-ab button{flex:none;min-height:44px;padding:0;background:none;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;font:inherit;font-size:15px;color:var(--ink-2);cursor:pointer}.mt-ab [aria-pressed=true]{color:var(--ink);font-weight:600;border-color:var(--accent-ink,var(--accent))}' +
    '.mt-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--rule);margin-top:16px;padding-top:12px}.mt-3 b{display:block;font-size:25px;font-weight:300;letter-spacing:-.04em;line-height:1.15}.mt-3 div:last-child b{font-weight:600}.mt-3 span{font-size:13.5px;color:var(--ink-2)}' +
    '.mt-li>span:first-child{min-width:0;overflow-wrap:anywhere}.mt-li{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:60px;padding:6px 0;background:none;border:0;border-bottom:1px solid var(--rule);font:inherit;font-size:15px;color:inherit;text-align:left}.mt-li small{display:block;font-size:13px;color:var(--ink-2);line-height:1.35}button.mt-li{cursor:pointer}.mt-li em{flex:none;font-style:normal;font-weight:600;color:var(--accent-ink,var(--ink))}' +
    '.mt-p{display:flex;align-items:center;gap:2px;flex:none}#mtEd .mt-p button{width:44px;height:44px;min-width:0;padding:0;border-radius:50%;border:1px solid var(--rule);background:none;text-align:center;color:inherit;font:inherit;font-size:21px;line-height:1;cursor:pointer}.mt-p output{min-width:78px;text-align:center;font-size:20px;font-weight:600;letter-spacing:-.02em;white-space:nowrap}' +
    '.mt-d{padding:12px 0 8px;border-bottom:1px solid var(--rule)}.mt-d label{display:flex;justify-content:space-between;gap:12px;font-size:15px}#mtEd input[type=range]{-webkit-appearance:none;appearance:none;display:block;width:100%;height:44px;margin:0;padding:0;background:none;border:0;box-shadow:none;cursor:pointer}#mtEd input[type=range]::-webkit-slider-runnable-track{height:2px;border:0;background:linear-gradient(90deg,var(--accent-ink,var(--accent)) var(--p,50%),var(--rule) var(--p,50%))}#mtEd input[type=range]::-moz-range-track{height:2px;border:0;background:var(--rule)}#mtEd input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-11px;border:0;border-radius:50%;background:var(--ink)}#mtEd input[type=range]::-moz-range-thumb{width:24px;height:24px;border:0;border-radius:50%;background:var(--ink)}#mtEd input[type=range]:focus-visible{outline:2px solid var(--accent-ink,var(--accent));outline-offset:-6px;border-radius:12px}.mt-bl{position:relative;height:44px;margin:0 12px}#mtEd .mt-bl button{min-width:0;border-radius:0;box-shadow:none;margin:0;position:absolute;top:0;height:44px;padding:6px 2px 0;background:none;border:0;border-top:3px solid var(--rule);font:inherit;font-size:13px;letter-spacing:-.02em;color:var(--ink-2);text-align:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;cursor:pointer}#mtEd .mt-bl [aria-pressed=true]{color:var(--ink);font-weight:600;border-color:var(--accent-ink,var(--ink))}' +
    '.mt-al{margin:14px 15px 22px}.mt-al .mt-t{font-size:31px}.mt-al .mt-c{height:250px}@media(min-width:900px){.mt-c{height:240px}}';
  D.head.appendChild(css);

  if (!PAINEL) return aluno();

  /* ================= painel do profissional ================= */
  if (typeof ACT === 'undefined' || typeof cur !== 'function' || typeof renderPane !== 'function') return;
  var plano = function () { try { return SL_planoEfetivo().tipo || 'completa'; } catch (e) { return 'completa'; } };
  var lista = function (a) { return (Array.isArray(a.metas) ? a.metas : []).filter(function (m) { return m && m.id && MIN[m.tipo] && okD(m.fim) && m.v > 0; }); };
  var ativas = function (a, onde) { return lista(a).filter(function (m) { return !m.enc && (!onde || (onde === 'dieta') === (m.tipo === 'peso')); }); };
  var testes = function (a) { var G = {}; (a.testes || []).forEach(function (t) { if (t.p == null || !(t.p > 0)) return; var k = t.tipo + '|' + (t.chave || ''), d = (window.SL_testes ? SL_testes.T : []).find(function (x) { return x.id === t.tipo; }) || {}; var g = G[k] = G[k] || { n: window.SL_testes ? SL_testes.nome(t) : t.tipo, un: t.un || d.un || '', menor: d.menor ? 1 : 0, P: [] }; g.P.push([t.data, t.p]); }); return G; };
  function serie(a, m, X) {
    X = X || {}; if (m.tipo === 'peso') return relPesos(a).map(function (p) { return [p[0], p[1]]; });
    if (m.tipo === 'teste') { var g = (X.te || testes(a))[m.ref]; return g ? g.P : []; }
    var e = (X.ex || evoDe(a, true).ex)[m.ref]; return e ? e.p.filter(function (q) { return q[1] > 0; }).map(function (q) { return [q[0], q[1]]; }) : [];
  }
  /* blocos que terminam de hoje a 24 semanas: do macrociclo, ou o bloco avulso */
  function blocos(a) {
    var h = todayISO(), L = [], P = window.PER || (typeof PER !== 'undefined' ? PER : null); if (!P) return L; var mc = a.per && a.per.macro, nome = function (b) { return b.nome || (typeof faseDe === 'function' ? (faseDe(b.fase) || [])[1] : '') || 'Bloco'; };
    if (mc && mc.on) L = P.blocosDatas(mc).map(function (x) { return { n: nome(x.b), ini: x.ini, fim: x.fim }; }); else { var m = a.treino && a.treino.meso; if (m && okD(m.ini)) L = [{ n: nome(m), ini: m.ini, fim: maisD(m.ini, (parseInt(m.sem, 10) || 4) * 7 - 1) }]; }
    return L.filter(function (b) { return b.fim >= h && difD(h, b.ini) < 168; });
  }
  var blocoDe = function (a, fim) { return (blocos(a).find(function (b) { return b.fim === fim; }) || {}).n || ''; };
  function textoPro(o, a) {
    var m = o.m, st = o.st, nm = primeiroNome(a.dados.nome) || 'O aluno', x = { sobre: m.n + reps(m) + ', até ' + curta(m.fim) };
    if (!o.P.length) return { sobre: x.sobre, tit: 'Meta de ' + E(val(o, m.v)) + '. <b>Ainda sem registros.</b>', frase: 'A curva aparece quando ' + nm + ' registrar.' };
    x.tit = st === 'bateu' ? E(val(o, m.v)) + '. <b>Meta batida.</b>' : st === 'venceu' ? 'Terminou o prazo. <b>Chegou a ' + E(val(o, o.hoje)) + '.</b>' : st === 'sem' ? 'Hoje, ' + E(val(o, o.hoje)) + '. <b>' + falta(o) + '.</b>' : st === 'parado' ? 'Parou em ' + E(val(o, o.hoje)) + '. <b>Vale rever o plano.</b>' : st === 'contra' ? 'Meta de ' + E(val(o, m.v)) + '. <b>Hoje vai para o outro lado.</b>' : 'Meta de ' + E(val(o, m.v)) + '. <b>Deve chegar ' + E(faixa(o)) + '.</b>';
    var pede = (m.v - o.hoje) / (o.T || 1), pc = pede / o.hoje * 100;
    x.frase = st === 'bateu' ? 'Vale um parabéns e uma marca nova.' : st === 'venceu' ? 'Encerre esta meta ou mude a data.' : o.velho ? 'Sem registro há mais de 4 semanas, então não dá para prever.' : st === 'sem' ? 'A previsão aparece com ' + (m.tipo === 'ex' ? '6 treinos deste exercício' : m.tipo === 'peso' ? '5 semanas com pesagem' : '3 testes iguais') + '. Hoje ' + (m.tipo === 'peso' ? 'há ' : 'são ') + o.P.length + '.'
      : 'A meta pede ' + nf(Math.abs(pede), 2) + ' ' + o.un + (o.dir < 0 ? ' a menos' : '') + ' por semana. ' + (m.tipo === 'teste' ? 'Nos últimos testes, ' : 'Nas últimas 8 semanas, ') + (Math.abs(o.b) < 0.01 ? 'ficou igual.' : 'o ritmo foi de ' + nf(Math.abs(o.b), 2) + (o.b > 0 ? ' a mais' : ' a menos') + ' por semana.');
    if (m.tipo === 'peso' && (pc > 0.5 || pc < -1) && st !== 'bateu' && o.T > 0) x.frase += ' Isso passa da faixa que o app usa (' + (pc > 0 ? 'ganho de até 0,5%' : 'perda de até 1%') + ' do peso por semana).';
    return x;
  }
  var escolhida = {};
  function bloco(a, onde) {
    var L = ativas(a, onde), b = D.createElement('div'); b.className = 'block mt'; b.id = 'mtBloco'; var pode = L.length < (onde === 'dieta' ? 1 : 3);
    if (!L.length) { b.innerHTML = '<div class="row-sw"><div><h3 style="margin:0">' + (onde === 'dieta' ? 'Meta de peso' : 'Meta') + '</h3><span class="note">' + (onde === 'dieta' ? 'Aonde o peso deve chegar e até quando, com a previsão pelo ritmo de hoje.' : 'Aonde o treino deve chegar: uma carga ou um teste, com data. O app mostra onde o aluno deve chegar no ritmo de hoje.') + '</span></div><button class="btn btn-ink btn-sm" type="button" data-act="mtNova" data-o="' + onde + '">Criar meta</button></div>'; return b; }
    var k = escolhida[a.id + onde], m = L.find(function (x) { return x.id === k; }) || L[0], o = conta(m, serie(a, m)); if (o.st === 'bateu' && !m.bat && !a.exemplo) { m.bat = todayISO(); touch(a); }
    b.innerHTML = (L.length > 1 ? '<div class="mt-ab" role="group" aria-label="Metas">' + L.map(function (x) { return '<button type="button" data-act="mtVer" data-o="' + onde + '" data-id="' + x.id + '" aria-pressed="' + (x === m) + '">' + E(x.n) + '</button>'; }).join('') + '</div>' : '') + '<div class="mt-x"></div><div class="btns" style="margin-top:14px"><button class="btn btn-line btn-sm" type="button" data-act="mtEditar" data-id="' + m.id + '">Editar</button><button class="btn btn-line btn-sm" type="button" data-act="mtFim" data-id="' + m.id + '">Encerrar</button>' + (pode ? '<button class="btn btn-line btn-sm" type="button" data-act="mtNova" data-o="' + onde + '">Nova meta</button>' : '') + '</div><p class="note" style="margin:10px 0 0">' + (m.ver ? 'O aluno vê a previsão.' : 'O aluno vê a meta e quanto falta. A previsão fica só com você.') + '</p>';
    var t = textoPro(o, a); if (onde !== 'dieta' && blocoDe(a, m.fim)) t.sobre += ', fim do bloco ' + blocoDe(a, m.fim); monta(b.querySelector('.mt-x'), o, t); return b;
  }
  /* ---------- criar e editar ---------- */
  function abrir(m0, onde) {
    var a = cur(), X = { ex: evoDe(a, true).ex, te: testes(a) }, h = todayISO(), ed = !!m0, OP = [], lim = maisD(h, -120), jaTem = ativas(a).filter(function (m) { return !ed || m.id !== m0.id; }).map(function (m) { return m.tipo + ':' + m.ref; });
    if (onde === 'dieta') OP.push(['peso', '', 'Peso corporal']); else {
      Object.keys(X.ex).map(function (k) { var P = X.ex[k].p.filter(function (q) { return q[1] > 0 && q[0] >= lim; }); return [k, X.ex[k].n, P.length]; }).filter(function (x) { return x[2]; }).sort(function (x, y) { return y[2] - x[2]; }).slice(0, 40).forEach(function (x) { OP.push(['ex', x[0], x[1]]); });
      Object.keys(X.te).forEach(function (k) { OP.push(['teste', k, X.te[k].n, X.te[k]]); }); OP = OP.filter(function (x) { return jaTem.indexOf(x[0] + ':' + x[1]) < 0; }); }
    if (!OP.length || (onde === 'dieta' && !relPesos(a).length)) return toast(onde === 'dieta' ? 'Falta um peso registrado para criar a meta.' : 'A meta parte de um registro. Falta o aluno anotar uma carga ou você salvar um teste.');
    var B = blocos(a), m, o, bom = function () { if (onde === 'dieta') return maisD(h, 84); var b = B.find(function (b) { return difD(h, b.fim) >= 28; }); return b ? b.fim : maisD(h, 84); };
    function comeca(op) { m = { id: ed ? m0.id : uid(), tipo: op[0], ref: op[1], n: String(op[2]).slice(0, 70), v: 1, ini: ed ? m0.ini : h, fim: m && m.fim || bom(), ver: m ? m.ver : 0 }; if (op[0] === 'ex') { var u = X.ex[op[1]].p.filter(function (q) { return q[1] > 0; }).slice(-1)[0]; m.r = Math.max(1, Math.min(12, u[3] || 8)); } if (op[3]) { m.un = op[3].un; if (op[3].menor) m.menor = 1; } sugere(); }
    /* ponto de partida: a marca que cabe no ritmo de hoje; sem previsão, 5% */
    function sugere() { m.v = m.v0 = 1e-6; var c = conta(m, serie(a, m, X)), dir = m.menor ? -1 : 1, v = c.em && c.T > 0 && dir * c.b > 0 ? c.em(c.T)[1] : c.hoje * (1 + dir * (m.tipo === 'peso' ? 0 : 0.05)); if (m.tipo === 'peso' && c.em && c.T > 0) v = c.em(c.T)[1]; m.v0 = c.hoje; if (m.tipo === 'peso' && v < c.hoje) dir = -1; m.v = arr(v, dir > 0 ? Math.floor : Math.ceil, c.passo); if (dir * (m.v - c.hoje) <= 0 && m.tipo !== 'peso') m.v = arr(c.hoje + dir * c.passo, Math.round, c.passo); }
    var arr = function (v, f, p) { return Math.max(p, Math.round(f(v / p + (f === Math.round ? 0 : 1e-9)) * p * 100) / 100); };
    if (ed) { m = JSON.parse(JSON.stringify(m0)); delete m.bat; m.v0 = conta(m, serie(a, m, X)).hoje || m.v0; } else comeca(OP[0]);
    var por, st = function (id, rot) { return '<span class="mt-p"><button type="button" data-mt="' + id + '-" aria-label="Diminuir ' + rot + '">−</button><output id="mt_' + id + '"></output><button type="button" data-mt="' + id + '+" aria-label="Aumentar ' + rot + '">+</button></span>'; };
    openSheet({ title: ed ? 'Editar meta' : 'Criar meta', tall: true,
      body: '<div class="mt" id="mtEd">' + (ed ? '' : OP.length > 1 ? '<label class="campo full">O que medir<select id="mtO">' + ['ex', 'teste'].map(function (t) { var L = OP.map(function (x, i) { return [x, i]; }).filter(function (y) { return y[0][0] === t; }); return L.length ? '<optgroup label="' + (t === 'ex' ? 'Exercícios' : 'Testes') + '">' + L.map(function (y) { return '<option value="' + y[1] + '">' + E(y[0][2]) + '</option>'; }).join('') + '</optgroup>' : ''; }).join('') + '</select></label>' : '') +
        '<p class="mt-s" id="mtS"></p><div class="mt-t" role="heading" aria-level="3" id="mtT"></div><div class="mt-c" style="height:180px"></div><p class="mt-l" id="mtL"></p><p class="mt-f" id="mtF"></p><div style="margin-top:12px;border-top:1px solid var(--rule)"></div>' +
        '<div class="mt-li"><span>Meta<small id="mtN"></small></span>' + st('v', 'a meta') + '</div><div class="mt-li" id="mtR"><span>Repetições</span>' + st('r', 'as repetições') + '</div>' +
        '<div class="mt-d"><label for="mtA"><span>Até quando</span><b id="mtD"></b></label><input type="range" id="mtA" min="0" max="24" step="1">' + (B.length && onde !== 'dieta' ? '<div class="mt-bl" role="group" aria-label="Blocos da periodização">' + B.map(function (b) { var i = Math.max(0, difD(h, b.ini)) / 1.68, z = Math.min(168, difD(h, b.fim)) / 1.68; return '<button type="button" data-fim="' + b.fim + '" style="left:' + i + '%;width:calc(' + (z - i) + '% - 2px)" aria-label="' + E(b.n) + ', termina em ' + curta(b.fim) + '">' + E(b.n) + '</button>'; }).join('') + '</div><p class="mt-s" id="mtB"></p>' : '') + '</div><div id="mtG"></div>' +
        '<label class="mt-li"><span>Mostrar a previsão ao aluno<small>Sem ela, ele vê a meta e quanto falta.</small></span><span class="switch"><input type="checkbox" id="mtV"' + (m.ver ? ' checked' : '') + '><i></i></span></label></div>',
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="mtOk">Salvar</button>',
      onMount: function () {
        var S = $('mtEd'); por = Curva(S.querySelector('.mt-c'), $('mtL')); pinta();
        function pinta() {
          o = conta(m, serie(a, m, X)); var t = textoPro(o, a), w = Math.round(o.T); $('mtS').textContent = t.sobre; $('mtT').innerHTML = o.st === 'bateu' ? 'Hoje, ' + E(val(o, o.hoje)) + '. <b>Essa marca ele já faz.</b>' : t.tit; $('mtF').textContent = o.st === 'bateu' ? 'Escolha uma marca além da atual.' : t.frase; $('mtN').textContent = m.n;
          $('mt_v').textContent = val(o, m.v); $('mtR').hidden = m.tipo !== 'ex'; $('mtR').style.display = m.tipo === 'ex' ? '' : 'none'; $('mt_r').textContent = m.r || ''; $('mtA').value = Math.max(0, w); $('mtD').textContent = curta(m.fim) + ', ' + sem(Math.max(1, w)); $('mtA').setAttribute('aria-valuetext', $('mtD').textContent); $('mtA').style.setProperty('--p', 'calc(12px + (100% - 24px) * ' + Math.max(0, Math.min(24, w)) / 24 + ')');
          S.querySelectorAll('[data-fim]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fim === m.fim)); }); if ($('mtB')) $('mtB').textContent = blocoDe(a, m.fim) ? 'Vence no fim do bloco ' + blocoDe(a, m.fim) + '.' : 'Toque num bloco para a meta vencer no fim dele.';
          var G = []; if (o.st === 'apertada' || o.st === 'longe') { var v = arr(o.ce, o.dir > 0 ? Math.floor : Math.ceil, o.passo); if (o.dir * (v - o.rd(o.hoje)) > 0 && o.dir * (m.v - v) > 0) G.push([val(o, v) + ' até ' + curta(m.fim), 'Mesma data, meta no ritmo de hoje', { v: v }]); if (o.quando && o.quando > o.T) { var f = maisD(h, o.quando * 7); G.push([val(o, m.v) + ' até ' + curta(f), 'Mesma meta, com mais tempo', { fim: f }]); } }
          $('mtG').innerHTML = G.map(function (g, i) { return '<button type="button" class="mt-li" data-g="' + i + '"><span>' + E(g[0]) + '<small>' + g[1] + '</small></span><em>Usar</em></button>'; }).join(''); $('mtG').querySelectorAll('button').forEach(function (b, i) { b.onclick = function () { Object.assign(m, G[i][2]); pinta(); }; }); por(o);
        }
        S.addEventListener('click', function (e) { var b = e.target.closest('[data-mt],[data-fim]'); if (!b) return; if (b.dataset.fim) m.fim = b.dataset.fim; else { var d = b.dataset.mt[1] === '+' ? 1 : -1; if (b.dataset.mt[0] === 'v') m.v = arr(m.v + d * o.passo, Math.round, o.passo); else { var r = Math.max(1, Math.min(12, m.r + d)), f0 = fator(m); m.r = r; m.v0 *= f0 / fator(m); m.v = arr(m.v * f0 / fator(m), Math.round, o.passo); } } pinta(); });
        $('mtA').oninput = function () { m.fim = maisD(h, 7 * Math.max(2, +this.value)); pinta(); }; $('mtV').onchange = function () { m.ver = this.checked ? 1 : 0; }; if ($('mtO')) $('mtO').onchange = function () { comeca(OP[+this.value]); pinta(); };
        $('mtOk').onclick = function () { if (o.st === 'bateu') return toast('Ele já faz essa marca. Escolha uma além da atual.'); if (m.fim <= h) return toast('Escolha uma data depois de hoje.'); delete m.bat; delete m.enc; a.metas = lista(a).filter(function (x) { return x.id !== m.id; }).concat([m]).slice(-30); escolhida[a.id + onde] = m.id; touch(a); closeSheet(); renderPane(); try { dopPublicar(a); } catch (e) {} toast(ed ? 'Meta atualizada' : 'Meta criada. Já aparece na Evolução do aluno.'); };
      } });
  }
  var ondeDe = function (m) { return m.tipo === 'peso' ? 'dieta' : 'period'; }, achar = function (el) { return lista(cur()).find(function (m) { return m.id === el.dataset.id; }); };
  ACT.mtNova = function (el) { abrir(null, el.dataset.o); };
  ACT.mtEditar = function (el) { var m = achar(el); if (m) abrir(m, ondeDe(m)); };
  ACT.mtVer = function (el) { escolhida[cur().id + el.dataset.o] = el.dataset.id; var b = $('mtBloco'); if (b) { var n = bloco(cur(), el.dataset.o); b.replaceWith(n); var f = n.querySelector('.mt-ab [aria-pressed=true]'); ver(f); } };
  ACT.mtFim = function (el) { var a = cur(), m = achar(el); if (!m) return; m.enc = todayISO(); touch(a); renderPane(); try { dopPublicar(a); } catch (e) {} toast('Meta encerrada'); };
  var rp0 = window.renderPane;
  window.renderPane = function () { var r = rp0.apply(this, arguments); try { var a = cur(), p = $('pane'); if (p && a && !a._modelo && !$('mtBloco')) { if (UI.sec === 'period') { var q = p.querySelector('.pl-hoje'); if (q) q.after(bloco(a, 'period')); } else if (UI.sec === 'dieta' && $('metaBlk')) $('metaBlk').after(bloco(a, 'dieta')); } } catch (e) { console.error('metas', e); } return r; };
  /* página do aluno: a meta e, no peso e nos testes, a série (as cargas ele já tem) */
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) { var S = mp0.apply(this, arguments); try { var nut = plano() === 'nutricao', L = S && S.ativo !== false ? ativas(a).filter(function (m) { return !nut || m.tipo === 'peso'; }) : []; if (L.length) S.metas = L.slice(0, 4).map(function (m) { var x = { id: m.id, tipo: m.tipo, ref: m.ref, n: m.n, v: m.v, ini: m.ini, fim: m.fim, ver: m.ver ? 1 : 0 }; ['v0', 'r', 'un', 'menor', 'bat'].forEach(function (k) { if (m[k]) x[k] = m[k]; }); var b = m.tipo !== 'peso' && blocoDe(a, m.fim); if (b) x.bl = b; if (m.tipo !== 'ex') x.s = serie(a, m).slice(-60); return x; }); } catch (e) { console.error('metas', e); } return S; };
  /* Hoje: bateu, parou, saiu do ritmo ou venceu */
  var pd0 = window.pendencias;
  if (typeof pd0 === 'function') window.pendencias = function () { var L = pd0.apply(this, arguments); try { ALUNOS.forEach(function (a) { if (a.exemplo || a.proprio) return; var A = ativas(a); if (!A.length) return; var X = {}; if (A.some(function (m) { return m.tipo === 'ex'; })) X.ex = evoDe(a, true).ex; A.forEach(function (m) {
    var o = conta(m, serie(a, m, X)), t = { bateu: ' bateu a meta', venceu: ' chegou ao prazo da meta', parado: m.tipo === 'peso' ? ' está com o peso parado' : ' parou de subir', contra: ' está indo para longe da meta', longe: ' saiu do ritmo da meta' }[o.st]; if (!t) return;
    L.push({ k: 'meta:' + a.id + ':' + m.id + ':' + o.st, tipo: 'reg', ord: o.st === 'bateu' ? 2 : 3, t: (typeof pnA === 'function' ? pnA(a) : primeiroNome(a.dados.nome)) + t, s: m.n + ': hoje ' + val(o, o.hoje) + ', meta de ' + val(o, m.v) + ' até ' + curta(m.fim) + '.', ir: function () { escolhida[a.id + ondeDe(m)] = m.id; irAluno(a, ondeDe(m)); } }); }); }); } catch (e) { console.error('metas', e); } return L; };
  window.SL_METAS = { conta: conta, serie: serie, ativas: ativas, blocos: blocos };

  /* ================= app do aluno ================= */
  function aluno() {
    if (typeof montarEvolucao !== 'function') return;
    var qual = '', metas = function () { return (typeof SNAP !== 'undefined' && SNAP && Array.isArray(SNAP.metas) ? SNAP.metas : []).filter(function (m) { return m && MIN[m.tipo] && okD(m.fim) && m.v > 0; }); };
    function dados(m, Ev) { if (m.tipo === 'ex') { var e = Ev.ex[m.ref]; return e ? e.p.filter(function (q) { return q[1] > 0; }).map(function (q) { return [q[0], q[1]]; }) : []; } var P = Array.isArray(m.s) ? m.s.slice() : []; if (m.tipo === 'peso' && typeof pesosTodos === 'function') { var t = {}; P.forEach(function (p) { t[p[0]] = p[1]; }); pesosTodos().forEach(function (p) { t[p[0]] = p[1]; }); P = Object.keys(t).sort().map(function (d) { return [d, t[d]]; }); } return P; }
    function texto(o) {
      var m = o.m, st = o.st, x = { sobre: (st === 'bateu' ? m.n + ', meta de ' + val(o, m.v) : m.n) + reps(m) + (st === 'bateu' ? '' : ', até ' + curta(m.fim) + (m.bl ? ', fim do bloco ' + m.bl : '')) };
      if (!o.P.length) { x.tit = 'Meta de ' + E(val(o, m.v)) + '. <b>Falta o primeiro registro.</b>'; return x; }
      x.tit = st === 'bateu' ? E(val(o, o.dir * (o.hoje - m.v) >= 0 ? o.hoje : m.v)) + '. <b>Meta batida.</b>' : 'Hoje, ' + E(val(o, o.hoje)) + '. <b>' + falta(o) + '.</b>';
      x.frase = st === 'bateu' ? 'Você começou com ' + val(o, o.ini) + '. Sua equipe já pode combinar a próxima.' : st === 'venceu' ? 'O prazo terminou em ' + curta(m.fim) + '. Sua equipe vai combinar o próximo passo com você.' : !m.ver ? '' : st === 'sem' ? 'A previsão aparece quando houver mais registros.'
        : st === 'parado' ? 'Seu número está parecido há ' + sem(o.sp) + '. Isso acontece, e sua equipe pode ajustar o plano com você.' : st === 'contra' ? 'O número ainda está indo para o outro lado. Sua equipe pode ajustar o plano com você.'
        : 'No ritmo de agora, você chega ' + faixa(o) + ' nessa data. ' + (st === 'ritmo' ? 'A meta está ao seu alcance.' : st === 'apertada' ? 'A meta está na ponta dessa faixa.' : 'Sua equipe pode rever a meta com você.');
      return x;
    }
    function por(sec) {
      var L = metas(), v = sec.querySelector(':scope > .mt-al'); if (v) v.remove(); if (!L.length) return; var m = L.find(function (x) { return x.id === qual; }) || L[0], o = conta(m, dados(m, m.tipo === 'ex' ? dadosEvo() : null)); if (!m.ver) o.em = null;
      var s = D.createElement('section'); s.className = 'mt mt-al'; s.setAttribute('aria-label', 'Sua meta'); s.innerHTML = (L.length > 1 ? '<div class="mt-ab" role="group" aria-label="Suas metas">' + L.map(function (x) { return '<button type="button" data-id="' + E(x.id) + '" aria-pressed="' + (x === m) + '">' + E(x.n) + '</button>'; }).join('') + '</div>' : '') + '<div class="mt-x"></div>' +
        (o.P.length ? '<div class="mt-3">' + [[o.ini, curta(maisD(hojeD(), Math.round(o.P[0][0] * 7)))], [o.hoje, 'hoje'], [m.v, 'meta']].map(function (x) { return '<div><b>' + nf(o.rd(x[0]), o.c) + '</b><span>' + (o.un ? E(o.un) + ', ' : '') + x[1] + '</span></div>'; }).join('') + '</div>' : '') + (m.tipo === 'ex' && o.P.length && typeof abrirExercicio === 'function' ? '<button type="button" class="mt-li" data-ex style="border-bottom:0;margin-top:8px"><span>Ver o próximo treino deste exercício</span><em aria-hidden="true">›</em></button>' : '');
      var ref = sec.querySelector(':scope > h2.sheet-t'); if (ref) ref.after(s); else sec.prepend(s); monta(s.querySelector('.mt-x'), o, texto(o));
      s.addEventListener('click', function (e) { var b = e.target.closest('[data-id]'); if (b) { qual = b.dataset.id; por(sec); var f = sec.querySelector('.mt-al [aria-pressed=true]'); ver(f); } else if (e.target.closest('[data-ex]')) abrirExercicio(m.ref); });
    }
    var m0 = montarEvolucao; montarEvolucao = function (sec) { var r = m0.apply(this, arguments); try { por(sec); } catch (e) { console.error('metas', e); } return r; };
    window.SL_METAS = { conta: conta, dados: dados };
  }
})();
