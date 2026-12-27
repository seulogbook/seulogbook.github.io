/* Seu Logbook · mapa muscular da sessão no app do aluno ("holograma do atleta")
   Um corpo em 3D feito de fibras de luz, translúcido: o modelo é o mesmo dos exercícios em 3D do app, com a direção das
   fibras de cada músculo. No treino do dia escolhido, as fibras ficam mais claras e vivas onde há mais séries.
   Arrastar gira o corpo. Tocar num músculo faz a câmera virar e mergulhar até ele e abre o detalhe: quanto ele é exigido,
   como trabalha e em quais exercícios. "Prévia do treino" passa a sessão exercício por exercício.
   Dois desenhos para o mesmo mapa: o holograma de fibras (canvas 2D, roda em qualquer aparelho) aparece sempre primeiro; o corpo anatômico em pontos
   (mapa-pontos.js, WebGL 2) entra no lugar quando o aparelho passa no teste de velocidade. Ver "escolha do corpo".
   Dados: SNAP.treino[dia].ex (pm = músculos principais, sm = auxiliares, que contam meia série) e SNAP.musc (nomes). */
(function () {
  'use strict';
  if (typeof montar !== 'function' || typeof SNAP === 'undefined') return;
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  /* "Reduzir movimento" (do app ou do aparelho): nada se mexe e a câmera pula direto. Modo leve (aparelho fraco): só o voo da câmera é animado */
  var H0 = document.documentElement, parado = function () { return RM.matches || H0.classList.contains('gl-rm'); }, leve = function () { return H0.classList.contains('gl-leve'); };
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
  /* ---------- corpo em 3D: cerca de 17 mil traços sobre a superfície do modelo do app (models/Atleta2.glb): fibras de cada músculo, em linhas
     paralelas e contínuas; curvas de nível na pele; e o contorno entre os músculos. Gerado por estudio/mapa-corpo/build.py e guardado em mapa-corpo.bin ---------- */
  var G = ['chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'traps', 'lats', 'middle back', 'lower back', 'abdominals', 'glutes', 'quadriceps', 'hamstrings', 'calves', 'adductors', 'abductors'];
  var CENTRAL = { chest: 1, abdominals: 1, traps: 1, 'middle back': 1, 'lower back': 1, glutes: 1, lats: 1 };
  var CORPO = null, CORPOS = {}, FIBRAS = {};
  /* corpo feminino quando a ficha do aluno diz sexo feminino (SNAP.fc.sexo = 'F'); senão, masculino */
  var sexoDe = function () { var x = SNAP.fc && SNAP.fc.sexo; return /^f/i.test(String(x || '')) ? 'f' : 'm'; };
  function carregarCorpo() {
    var sx = sexoDe(); if (CORPOS[sx]) return CORPOS[sx];
    CORPOS[sx] = fetch(sx === 'f' ? 'mapa-corpo-f.bin' : 'mapa-corpo.bin').then(function (r) { if (!r.ok) throw new Error('corpo ' + r.status); return r.arrayBuffer(); }).then(function (b) {
      var dv = new DataView(b), nk = dv.getUint16(0, true), o = 2, cont = [], n = 0, i; for (i = 0; i < nk; i++) { cont.push(dv.getUint32(o, true)); o += 4; n += cont[i]; }
      /* cada registro é um pedaço de linha sobre o corpo: meio (p), direção (d), meia-largura (h), normal (nx, nz) e posição ao longo da fibra (t) */
      var C = { alt: sx === 'f' ? 1.66 : 1.8, chao: sx === 'f' ? -0.83 : -0.9, n: n, p: new Float32Array(n * 3), d: new Float32Array(n * 3), nx: new Float32Array(n), nz: new Float32Array(n), h: new Float32Array(n), t: new Float32Array(n), fx: [], meta: {} }, ini = 0;
      for (i = 0; i < n; i++, o += 13) { C.p[i * 3] = dv.getInt16(o, true) / 32000; C.p[i * 3 + 1] = dv.getInt16(o + 2, true) / 32000; C.p[i * 3 + 2] = dv.getInt16(o + 4, true) / 32000;
        C.d[i * 3] = dv.getInt8(o + 6) / 127; C.d[i * 3 + 1] = dv.getInt8(o + 7) / 127; C.d[i * 3 + 2] = dv.getInt8(o + 8) / 127; C.nx[i] = dv.getInt8(o + 9) / 127; C.nz[i] = dv.getInt8(o + 10) / 127; C.h[i] = dv.getUint8(o + 11) / 5000; C.t[i] = dv.getUint8(o + 12) / 255; }
      for (i = 0; i < nk; i++) { C.fx.push([ini, ini + cont[i]]); ini += cont[i]; }
      var med = function (a, b) { var s = [0, 0, 0], q = [0, 0, 0], k, j; if (b <= a) return null; for (k = a; k < b; k++) { for (j = 0; j < 3; j++) s[j] += C.p[k * 3 + j]; q[0] += C.nx[k]; q[2] += C.nz[k]; }
        var c = s.map(function (v) { return v / (b - a); }), r = 0; for (k = a; k < b; k++) { var d = Math.hypot(C.p[k * 3] - c[0], C.p[k * 3 + 1] - c[1], C.p[k * 3 + 2] - c[2]); if (d > r) r = d; } return { c: c, nm: q, r: r, n: b - a }; };
      G.forEach(function (m, gi) { var a = C.fx[(gi + 1) * 2], b = C.fx[(gi + 1) * 2 + 1], L0 = med(a[0], a[1]), L1 = med(b[0], b[1]), T = med(a[0], b[1]); C.meta[m] = { lados: [L0, L1], tudo: T }; });
      FIBRAS[sx] = C; if (!ST || ST.modo === 'atual') CORPO = C;
      var forte = window.SL_MAPA_FINO === true || !(leve() || (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4));
      if (forte) fetch(sx === 'f' ? 'mapa-corpo-fx.bin' : 'mapa-corpo-x.bin').then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (b2) { if (!b2) return;
        var d2 = new DataView(b2), nk2 = d2.getUint16(0, true), o2 = 2, c2 = [], n2 = 0, q; for (q = 0; q < nk2; q++) { c2.push(d2.getUint32(o2, true)); o2 += 4; n2 += c2[q]; }
        var X = { p: new Float32Array(n2 * 3), d: new Float32Array(n2 * 3), nx: new Float32Array(n2), nz: new Float32Array(n2), h: new Float32Array(n2), fx: [] }, in2 = 0;
        for (q = 0; q < n2; q++, o2 += 13) { X.p[q * 3] = d2.getInt16(o2, true) / 32000; X.p[q * 3 + 1] = d2.getInt16(o2 + 2, true) / 32000; X.p[q * 3 + 2] = d2.getInt16(o2 + 4, true) / 32000; X.d[q * 3] = d2.getInt8(o2 + 6) / 127; X.d[q * 3 + 1] = d2.getInt8(o2 + 7) / 127; X.d[q * 3 + 2] = d2.getInt8(o2 + 8) / 127; X.nx[q] = d2.getInt8(o2 + 9) / 127; X.nz[q] = d2.getInt8(o2 + 10) / 127; X.h[q] = d2.getUint8(o2 + 11) / 5000; }
        for (q = 0; q < nk2; q++) { X.fx.push([in2, in2 + c2[q]]); in2 += c2[q]; }
        C.x = X; try { if (ST && ST.S) pintar(); } catch (e) {} }).catch(function () {});
      return C; });
    return CORPOS[sx];
  }
  function corTema() {
    var c = document.createElement('canvas').getContext('2d'); c.fillStyle = '#8fb4ff'; try { c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8fb4ff'; } catch (e) {}
    c.fillRect(0, 0, 1, 1); var d = c.getImageData(0, 0, 1, 1).data, r = d[0], g = d[1], b = d[2], lum = function () { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }, n = 0;
    /* tema sem cor (cinza do vidro claro): usa o azul do Seu Logbook, para o holograma não ficar apagado */
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < 0.2 * mx && mx < 200) { r = 143; g = 180; b = 255; }
    while (lum() < 0.5 && n++ < 12) { r += (255 - r) * 0.18; g += (255 - g) * 0.18; b += (255 - b) * 0.18; }
    /* cores do corpo em pontos: seguem o destaque do tema; tema branco ou cinza usa o índigo do Seu Logbook */
    var R = [r, g, b], sat = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b), hx = function (f) { return '#' + R.map(function (v, i) { return ('0' + Math.round(Math.max(0, Math.min(255, f(v, i)))).toString(16)).slice(-2); }).join(''); }, br = function (t) { return function (v) { return v + (255 - v) * t; }; };
    var pts = sat < 0.22 ? null : { c0: hx(function (v) { return v * 0.24; }), c1: hx(function (v) { return v * 0.88; }), c2: hx(br(0.84)), n1: hx(function (v) { return v * 0.72; }), n2: hx(br(0.12)), n3: hx(br(0.74)) };
    return { pts: pts, mix: function (t, a) { return 'rgba(' + Math.round(r + (255 - r) * t) + ',' + Math.round(g + (255 - g) * t) + ',' + Math.round(b + (255 - b) * t) + ',' + a + ')'; }, esc: function (k, a) { return 'rgba(' + Math.round(r * k) + ',' + Math.round(g * k) + ',' + Math.round(b * k) + ',' + a + ')'; } };
  }
  /* ---------- o cartão ---------- */
  var ST = null, D0 = 4.4;
  var CAM0 = function () { return { yaw: 0, c: [0, 0, 0], D: D0 }; };
  function criar() {
    var pg = document.querySelector('#app .pg-t'), ref = pg && pg.querySelector('.sesss'); if (!pg || !ref || pg.querySelector('.mpx')) return;
    var c = document.createElement('section'); c.className = 'mpx'; c.style.background = 'radial-gradient(90% 46% at 50% 34%, #16264d 0%, #080a10 72%)'; c.setAttribute('aria-label', 'Mapa muscular do treino');
    c.innerHTML = '<div class="mpx-h"><div><small>MAPA DO TREINO</small><h2></h2></div><div class="mpx-l" role="group" aria-label="Lado do corpo"><button type="button" data-l="f">Frente</button><button type="button" data-l="c">Costas</button></div></div>' +
      '<div class="mpx-p"><canvas class="mpx-2d"></canvas><div class="mpx-ch"></div><p class="mpx-cap" role="status"></p><button type="button" class="mpx-v" hidden>‹ Voltar ao corpo</button></div>' +
      '<div class="mpx-r"></div><div class="mpx-d" hidden></div>';
    ref.parentElement.insertBefore(c, ref);
    var cv = c.querySelector('.mpx-2d');
    /* aparelho fraco (modo leve, pouca memória ou poucos núcleos) já começa desenhando metade das linhas */
    var fraco = leve() || (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    ST = { el: c, cv: cv, g: cv.getContext('2d'), sel: '', lado: 0, cam: CAM0(), base: 0, voo: null, t0: performance.now(), raf: 0, vis: true, S: null, prev: null, onda: null, cor: corTema(), eco: fraco ? 1 : 0, lento: 0, arr: null, qd: 0, modo: 'atual', niv: new Float32Array(64), nas: 1, cel: 1, pes: 0 };
    if (ST.eco) cv.style.filter = 'none';
    c.querySelector('.mpx-l').onclick = function (e) { var b = e.target.closest('[data-l]'); if (b) girarPara(b.dataset.l === 'c' ? Math.PI : 0); };
    c.querySelector('.mpx-v').onclick = function () { escolher(''); };
    cv.addEventListener('pointerdown', function (e) { ST.arr = { x: e.clientX, y: e.clientY, yaw: ST.cam.yaw, mov: false }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
    cv.addEventListener('pointermove', function (e) { var a = ST.arr; if (!a) return; var dx = e.clientX - a.x; if (!a.mov && Math.abs(dx) < 8) return; if (!a.mov && Math.abs(e.clientY - a.y) > Math.abs(dx)) { ST.arr = null; return; } a.mov = true; ST.voo = null; ST.cam.yaw = a.yaw + dx * 0.012; ST.base = ST.cam.yaw; ST.t0s = performance.now(); lados(); if (parado()) pintar(); else rodar(); });
    var solta = function (e) { var a = ST.arr; ST.arr = null; if (!a || a.mov) return; var r = cv.getBoundingClientRect(); tocar(e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', function () { ST.arr = null; });
    c.querySelector('.mpx-r').onclick = function (e) { var b = e.target.closest('[data-m]'); if (b) escolher(b.dataset.m); else if (e.target.closest('.mpx-pv')) previa(); };
    c.querySelector('.mpx-ch').onclick = function (e) { var b = e.target.closest('[data-m]'); if (b) escolher(b.dataset.m); };
    if (window.IntersectionObserver) { var olho = new IntersectionObserver(function (L) { if (!ST || ST.el !== c) { olho.disconnect(); return; } /* cartão antigo, já removido: não pode parar o novo */ ST.vis = L[L.length - 1].isIntersecting; if (ST.vis) rodar(); }); olho.observe(c); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) rodar(); });
    window.addEventListener('resize', function () { if (ST) { medir(); pintar(); } });
    pg.addEventListener('change', function (e) { if (e.target && e.target.name === 'dia') carregar(); });
    /* aparelho já aprovado e corpo já na memória (a tela foi remontada): entra direto no novo */
    if (NOVO && NOVO.sexo === sexoDe() && NOVO.corpo && NOVO.vivo && !leve()) { ligarNovo(true); carregar(); return; }
    CORPO = FIBRAS[sexoDe()] || null; carregar();
    carregarCorpo().then(function () { if (ST) { medir(); ST.el.querySelector('.mpx-cap').textContent = ''; carregar(); } escolherCorpo(); }).catch(function () { if (ST && ST.modo === 'atual') { ST.el.querySelector('.mpx-p').hidden = true; ST.el.querySelector('.mpx-l').hidden = true; } });
  }
  function medir() { var cv = ST.cv, w = cv.clientWidth || 340, h = cv.clientHeight || 430, d = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } ST.W = w; ST.H = h; ST.dpr = d; ST.F = 0.9 * h * D0 / 1.8; }
  /* ponto do mundo -> tela, com a câmera atual. Devolve [x, y, escala, de frente?] */
  function proj(x, y, z, nx, nz) { var c = ST.cam, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), X = x - c.c[0], Y = y - c.c[1], Z = z - c.c[2], xr = X * cy - Z * sy, zr = X * sy + Z * cy, zc = c.D - zr; if (zc < 0.12) return null; var k = ST.F / zc; return [ST.W / 2 + xr * k, ST.H / 2 - Y * k, k, (nx || 0) * sy + (nz || 0) * cy]; }
  function alvoDe(m, lado) {
    var M = CORPO && CORPO.meta[m]; if (!M || !M.tudo) return null; var a = CENTRAL[m] ? M.tudo : (M.lados[lado] || M.lados[0] || M.tudo), yaw = Math.atan2(a.nm[0], a.nm[2]);
    if (CENTRAL[m]) yaw = Math.abs(yaw) > Math.PI / 2 ? Math.PI : 0;
    return { yaw: yaw, c: a.c.slice(), D: Math.max(1.0, Math.min(2.6, 2 * a.r * ST.F / (Math.min(ST.W, ST.H) * 0.74))) };
  }
  function voar(para, dur) {
    var de = { yaw: ST.cam.yaw, c: ST.cam.c.slice(), D: ST.cam.D }, dy = para.yaw - de.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); para = { yaw: de.yaw + dy, c: para.c, D: para.D };
    ST.base = para.yaw; ST.t0s = performance.now();
    if (parado()) { ST.cam = { yaw: para.yaw, c: para.c.slice(), D: para.D }; ST.voo = null; lados(); pintar(); return; }
    ST.voo = { t: performance.now(), dur: dur || 780, de: de, para: para, giro: (Math.abs(dy) < 0.5 ? 0.42 : 0.16) * (dy < 0 ? -1 : 1) }; rodar();
  }
  function girarPara(y) { ST.sel = ''; ST.prev = null; clearTimeout(ST.pvT); detalhe(); resumo(); voar({ yaw: y, c: [0, 0, 0], D: D0 }, 700); }
  function lados() { var f = Math.cos(ST.voo ? ST.voo.para.yaw : ST.cam.yaw) >= 0; ST.el.querySelectorAll('.mpx-l button').forEach(function (b) { botaoLado(b, (b.dataset.l === 'f') === f); }); }
  function carregar() {
    var S = sessao(diaSel()); ST.S = S; ST.sel = ''; ST.prev = null; clearTimeout(ST.pvT); ST.voo = null;
    ST.el.hidden = !S.musc.length; if (!S.musc.length) return;
    var f = 0, c = 0; S.musc.forEach(function (m) { if (SO_F[m]) f += S.carga[m]; if (SO_C[m]) c += S.carga[m]; }); ST.base = c > f ? Math.PI : 0; ST.cam = CAM0(); ST.cam.yaw = ST.base; ST.t0s = performance.now();
    var top = S.musc.slice(0, 3).map(nomeDe); ST.el.querySelector('h2').textContent = top.length > 1 ? top.slice(0, -1).join(', ') + ' e ' + top[top.length - 1] : top[0];
    if (!CORPO) ST.el.querySelector('.mpx-cap').textContent = 'Carregando o corpo…';
    medir(); resumo(); detalhe(); pintar(); rodar();
  }
  function resumo() {
    var S = ST.S, el = ST.el; lados();
    el.querySelector('.mpx-r').innerHTML = '<div class="mpx-k"><div><small>Séries</small><b>' + S.series + '</b></div><div><small>Exercícios</small><b>' + S.ex.length + '</b></div><div><small>Músculos</small><b>' + S.musc.length + '</b></div></div>' +
      '<div class="mpx-m">' + S.musc.map(function (m) { var v = S.carga[m]; return '<button type="button" data-m="' + E(m) + '"><span>' + E(nomeDe(m)) + '</span><i><u style="background:' + COR[nivel(S, m)] + ';width:' + Math.max(6, Math.round(v / S.max * 100)) + '%"></u></i><b>' + E(seriesTxt(v)) + '</b></button>'; }).join('') + '</div>' +
      '<p class="mpx-n">' + (ST.modo === 'novo' ? 'Quanto mais claro o músculo, mais séries ele recebe hoje.' : 'Quanto mais clara e viva a fibra, mais séries o músculo recebe hoje.') + ' Arraste para girar o corpo e toque num músculo para ir até ele.</p>' + (S.ex.length > 1 ? '<button type="button" class="mpx-pv">▸ Prévia do treino, exercício por exercício</button>' : '') + (ST.modo === 'novo' ? '<p class="mpx-cr">Modelo anatômico: Z-Anatomy (CC BY-SA 4.0), derivado do BodyParts3D, modificado. Cabeça: “Infinite, 3D Head Scan”, Lee Perry-Smith (CC BY 3.0), modificada.</p>' : '');
    chips();
  }
  function chips() {
    var S = ST.S, box = ST.el.querySelector('.mpx-ch'); if (ST.sel || ST.prev) { box.innerHTML = ''; ST.lin = []; return; }
    var L = S.musc.filter(function (m) { return G.indexOf(m) >= 0; }).slice(0, 3), POS = [['right', 64], ['left', 96], ['right', 196]]; ST.lin = [];
    box.innerHTML = L.map(function (m, i) { ST.lin.push({ m: m, dir: POS[i][0] === 'right', ty: POS[i][1] + 30 });
      return '<button type="button" data-m="' + E(m) + '" style="top:' + POS[i][1] + 'px;' + POS[i][0] + ':6px;border-color:' + COR[Math.max(1, nivel(S, m))] + '"><span>' + E(nomeDe(m)) + '</span><b>' + Math.round(S.carga[m] / S.total * 100) + '%</b><small>' + E(seriesTxt(S.carga[m])) + '</small></button>'; }).join('');
  }
  function tocar(px, py) {
    ST.onda = { x: px, y: py, t: performance.now() }; if (!CORPO) return; if (ST.modo === 'novo') { var kn = NOVO.px.toca(px, py); tocou(kn >= 2 ? G[(kn >> 1) - 1] : '', kn); return; } var C = CORPO, melhor = 1e9, key = -1, cy = Math.cos(ST.cam.yaw), sy = Math.sin(ST.cam.yaw);
    for (var k = 2; k < (G.length + 1) * 2; k++) for (var i = C.fx[k][0]; i < C.fx[k][1]; i += 2) { if (C.nx[i] * sy + C.nz[i] * cy < 0.05) continue; var q = proj(C.p[i * 3], C.p[i * 3 + 1], C.p[i * 3 + 2]); if (!q) continue; var d = (q[0] - px) * (q[0] - px) + (q[1] - py) * (q[1] - py); if (d < melhor) { melhor = d; key = k; } }
    tocou(key >= 0 && melhor < 26 * 26 ? G[(key >> 1) - 1] : '', key);
  }
  function tocou(m, key) {
    if (!m) { if (ST.sel) escolher(''); else rodar(); return; }
    if (!ST.S.carga[m]) { var cap = ST.el.querySelector('.mpx-cap'); cap.textContent = nomeDe(m) + ' não trabalha neste treino.'; clearTimeout(ST.capT); ST.capT = setTimeout(function () { if (ST && !ST.prev) cap.textContent = ''; }, 2200); rodar(); return; }
    escolher(m === ST.sel ? '' : m, key & 1);
  }
  function escolher(m, lado) {
    ST.prev = null; clearTimeout(ST.pvT); ST.sel = m;
    if (lado == null && m && CORPO) { var M = CORPO.meta[m], cy = Math.cos(ST.cam.yaw), sy = Math.sin(ST.cam.yaw); lado = 0; if (M && M.lados[0] && M.lados[1]) { var a = M.lados[0].nm, b = M.lados[1].nm; lado = (b[0] * sy + b[2] * cy) / M.lados[1].n > (a[0] * sy + a[2] * cy) / M.lados[0].n ? 1 : 0; } }
    ST.lado = lado || 0; var al = m && CORPO ? alvoDe(m, ST.lado) : null;
    resumo(); detalhe(); voar(al || { yaw: Math.cos(ST.cam.yaw) >= 0 ? 0 : Math.PI, c: [0, 0, 0], D: D0 }, al ? 820 : 620);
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
    var S = ST.S, i = 0; ST.sel = ''; detalhe();
    var passo = function () { if (!ST) return; if (i >= S.ex.length) { ST.prev = null; ST.el.querySelector('.mpx-cap').textContent = ''; ST.el.querySelector('.mpx-v').hidden = true; chips(); voar({ yaw: ST.base, c: [0, 0, 0], D: D0 }, 700); return; }
      var e = S.ex[i]; ST.prev = e; ST.lin = []; var al = e.pm[0] && CORPO ? alvoDe(e.pm[0], 0) : null;
      ST.el.querySelector('.mpx-cap').textContent = (i + 1) + ' de ' + S.ex.length + ' · ' + e.n + ' · ' + e.s + ' × ' + (e.reps || '?'); ST.el.querySelector('.mpx-v').hidden = false; ST.el.querySelector('.mpx-ch').innerHTML = '';
      voar({ yaw: al ? (Math.abs(al.yaw) > Math.PI / 2 ? Math.PI : 0) + (al.yaw > 0.3 && al.yaw < 2.8 ? 0.5 : al.yaw < -0.3 && al.yaw > -2.8 ? -0.5 : 0) : ST.base, c: al ? [0, al.c[1] * 0.55, 0] : [0, 0, 0], D: al ? 3.1 : D0 }, 650); i++; ST.pvT = setTimeout(passo, 2100); };
    clearTimeout(ST.pvT); passo(); ST.el.querySelector('.mpx-p').scrollIntoView({ block: 'nearest', behavior: parado() ? 'auto' : 'smooth' });
  }
  /* ---------- desenho ---------- */
  function pintar(agora) {
    if (!ST || !ST.S || ST.el.hidden) return; var g = ST.g, W = ST.W, H = ST.H, S = ST.S, t = ((agora || performance.now()) - ST.t0) / 1000, mov = !parado() && !leve(), Cr = ST.cor, C = CORPO;
    g.setTransform(ST.dpr, 0, 0, ST.dpr, 0, 0); g.clearRect(0, 0, W, H); if (!C) return;
    if (ST.modo === 'novo') { pintarNovo(agora || performance.now(), t, mov); return; }
    var cam = ST.cam, cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cx0 = cam.c[0], cy0 = cam.c[1], cz0 = cam.c[2], D = cam.D, F = ST.F, W2 = W / 2, H2 = H / 2, borr = ST.borr || 1, eco = ST.eco;
    /* plataforma do holograma, no chão */
    var chao = proj(0, C.chao, 0); if (chao && chao[1] < H + 60) { g.save(); var lz = g.createRadialGradient(chao[0], chao[1], 0, chao[0], chao[1], 0.5 * chao[2]); lz.addColorStop(0, Cr.mix(0.25, 0.34)); lz.addColorStop(1, Cr.mix(0.2, 0)); g.fillStyle = lz; g.beginPath(); g.ellipse(chao[0], chao[1], 0.5 * chao[2], 0.11 * chao[2], 0, 0, 6.2832); g.fill(); g.strokeStyle = Cr.mix(0.2, 0.5); g.lineWidth = 1; [[0.52, 2, 7, 1], [0.36, 1, 9, -0.7]].forEach(function (o) { g.beginPath(); g.setLineDash([o[1], o[2]]); g.lineDashOffset = mov ? t * 7 * o[3] : 0; g.ellipse(chao[0], chao[1], o[0] * chao[2], o[0] * chao[2] * 0.22, 0, 0, 6.2832); g.stroke(); }); g.restore(); g.setLineDash([]); }
    if (eco === 0 && C.x && ST.fino !== false) { var nu = proj(0, C.chao + C.alt * 0.71, 0); if (nu) { var rn = 0.27 * nu[2]; g.save(); g.translate(nu[0], nu[1]); g.scale(0.3, 1); var gn = g.createRadialGradient(0, 0, 0, 0, 0, rn); var ab = ST.sel || ST.prev ? 0.35 : 1; gn.addColorStop(0, Cr.mix(0.3, 0.26 * ab)); gn.addColorStop(0.45, Cr.mix(0.25, 0.11 * ab)); gn.addColorStop(1, Cr.mix(0.2, 0)); g.fillStyle = gn; g.beginPath(); g.arc(0, 0, rn, 0, 6.2832); g.fill(); g.restore(); } }
    var foco = ST.sel, pv = ST.prev, B = {}, P = C.p, NX = C.nx, NZ = C.nz, FB = C.d, HH = C.h, TT = C.t, KB = (G.length + 1) * 2, add = function (id) { return B[id] || (B[id] = new Path2D()); };
    var onda3 = mov ? t * 3.2 : 0, economia = eco >= 1;
    /* economia, em degraus: 1 = sem o lado de trás e sem o brilho em volta; 2 = metade das linhas da pele; 3 = metade de tudo */
    for (var k = 0; k < C.fx.length; k++) {
      var gi = (k >> 1) - 1, m = gi >= 0 && k < KB ? G[gi] : '', contorno = k >= KB, n = !m ? -1 : pv ? (pv.pm.indexOf(m) >= 0 ? 3 : pv.sm.indexOf(m) >= 0 ? 2 : 0) : nivel(S, m), ehFoco = foco && m === foco && (CENTRAL[m] || (k & 1) === ST.lado), a = C.fx[k][0], b = C.fx[k][1];
      var passo = eco >= 3 || (eco === 2 && k < 2) ? 2 : 1;
      for (var i = a; i < b; i += passo) { var j = i * 3, X = P[j] - cx0, Y = P[j + 1] - cy0, Z = P[j + 2] - cz0, xr = X * cy - Z * sy, zc = D - (X * sy + Z * cy); if (zc < 0.12) continue;
        var kk = F / zc, sx = W2 + xr * kk, sy2 = H2 - Y * kk; if (sx < -8 || sx > W + 8 || sy2 < -8 || sy2 > H + 8) continue;
        var face = NX[i] * sy + NZ[i] * cy; if (economia && face < -0.05) continue; var fr = face > 0 ? 'f' : 't', borda = face > -0.08 && face < 0.2, hl = HH[i] * borr * kk, fx = (FB[j] * cy - FB[j + 2] * sy) * hl, fy = FB[j + 1] * hl;
        if (n < 0) { var pp = add(contorno ? (foco ? 'xb' : 'b') + fr : borda ? 'rb' : 'p' + fr); pp.moveTo(sx - fx, sy2 + fy); pp.lineTo(sx + fx, sy2 - fy); continue; }
        var id = ehFoco ? 'w' + ((TT[i] * 3 + onda3) % 3 | 0) + fr : borda && n < 2 ? (foco ? 'xrb' : 'rb') : (foco ? 'x' : '') + n + fr, pa = add(id);
        pa.moveTo(sx - fx, sy2 + fy); pa.lineTo(sx + fx, sy2 - fy); } }
    /* fibras finas entre as linhas principais: só em aparelho forte e enquanto o quadro cabe no tempo */
    var espPx = 0.0065 * F / D * ST.dpr, af = Math.max(0, Math.min(1, (espPx - 2.4) / 3.2)), XF = C.x && eco === 0 && ST.fino !== false && af > 0.06 ? C.x : null;
    if (XF) { var xP = XF.p, xD = XF.d, xNX = XF.nx, xNZ = XF.nz, xH = XF.h;
      for (k = 2; k < KB && k < XF.fx.length; k++) { var gi2 = (k >> 1) - 1, m2 = G[gi2], n2 = pv ? (pv.pm.indexOf(m2) >= 0 ? 3 : pv.sm.indexOf(m2) >= 0 ? 2 : 0) : nivel(S, m2), foc2 = foco && m2 === foco && (CENTRAL[m2] || (k & 1) === ST.lado), pe = add(foc2 ? 'ew' : (foco ? 'ex' : 'e') + n2), a2 = XF.fx[k][0], b2 = XF.fx[k][1];
        for (i = a2; i < b2; i++) { j = i * 3; X = xP[j] - cx0; Y = xP[j + 1] - cy0; Z = xP[j + 2] - cz0; xr = X * cy - Z * sy; zc = D - (X * sy + Z * cy); if (zc < 0.12) continue;
          kk = F / zc; sx = W2 + xr * kk; sy2 = H2 - Y * kk; if (sx < -8 || sx > W + 8 || sy2 < -8 || sy2 > H + 8) continue;
          if (xNX[i] * sy + xNZ[i] * cy < 0.12) continue; hl = xH[i] * borr * kk; fx = (xD[j] * cy - xD[j + 2] * sy) * hl; fy = xD[j + 1] * hl; pe.moveTo(sx - fx, sy2 + fy); pe.lineTo(sx + fx, sy2 - fy); } } }
    var lw = Math.max(0.6, Math.min(1.25, 0.0012 * F / D)), pulso = mov ? 0.86 + 0.14 * Math.sin(t * 2.6) : 1;
    var tinta = function (id, cor, larg) { if (!B[id]) return; g.strokeStyle = cor; g.lineWidth = larg; g.stroke(B[id]); };
    g.lineCap = 'butt';
    tinta('rb', Cr.mix(0.55, 0.7), lw); tinta('xrb', Cr.mix(0.5, 0.3), lw); tinta('pt', Cr.esc(0.7, 0.07), lw); tinta('pf', Cr.esc(0.85, 0.42), lw); tinta('bt', Cr.mix(0.5, 0.1), lw); tinta('xbt', Cr.mix(0.5, 0.05), lw); tinta('bf', Cr.mix(0.6, 0.9), lw * 1.25); tinta('xbf', Cr.mix(0.6, 0.35), lw);
    ['', 'x'].forEach(function (px) { var e = px ? 0.3 : 1;
      tinta(px + '0t', Cr.esc(0.7, 0.06 * e), lw); tinta(px + '1t', Cr.esc(0.6, 0.2 * e), lw); tinta(px + '2t', Cr.mix(0.1, 0.24 * e), lw); tinta(px + '3t', Cr.mix(0.55, 0.28 * e), lw);
      tinta(px + '0f', Cr.esc(0.82, 0.5 * e), lw); tinta(px + '1f', Cr.esc(0.72, 0.8 * e), lw * 1.1); tinta(px + '2f', Cr.mix(0.12, 0.92 * e), lw * 1.2);
      if (B[px + '3f']) { if (!px) tinta('3f', Cr.mix(0.3, 0.13 * pulso), lw * 4.2); tinta(px + '3f', Cr.mix(0.66, (px ? 0.34 : 1) * pulso), lw * 1.3); } });
    [0, 1, 2].forEach(function (w) { var a = mov ? [1, 0.72, 0.5][w] : 0.9; tinta('w' + w + 't', Cr.mix(0.5, 0.3 * a), lw); if (B['w' + w + 'f']) { tinta('w' + w + 'f', Cr.mix(0.3, 0.14 * a), lw * 4); tinta('w' + w + 'f', Cr.mix(0.74, a), lw * 1.35); } });
    if (XF) { var lf = lw * 0.72; tinta('e0', Cr.esc(0.82, 0.22 * af), lf); tinta('e1', Cr.esc(0.72, 0.36 * af), lf); tinta('e2', Cr.mix(0.12, 0.44 * af), lf); tinta('e3', Cr.mix(0.6, 0.5 * af * pulso), lf); tinta('ex0', Cr.esc(0.82, 0.07 * af), lf); tinta('ex1', Cr.esc(0.72, 0.1 * af), lf); tinta('ex2', Cr.mix(0.12, 0.13 * af), lf); tinta('ex3', Cr.mix(0.6, 0.16 * af), lf); tinta('ew', Cr.mix(0.74, 0.6 * af), lf); }
    /* linha de varredura do holograma */
    if (mov && D > 2.4) { var vy = (t * 0.22 % 1) * H, gr = g.createLinearGradient(0, vy - 26, 0, vy + 2); gr.addColorStop(0, Cr.mix(0.4, 0)); gr.addColorStop(1, Cr.mix(0.5, 0.07)); g.fillStyle = gr; g.fillRect(W * 0.2, vy - 26, W * 0.6, 27); g.fillStyle = Cr.mix(0.6, 0.22); g.fillRect(W * 0.2, vy, W * 0.6, 1); }
    /* etiquetas: fio até o músculo */
    if (!foco && !pv && ST.lin && D > 3.6) { g.lineWidth = 1; ST.lin.forEach(function (l) { var M = C.meta[l.m]; if (!M) return; var cand = (CENTRAL[l.m] ? [M.tudo] : M.lados).filter(Boolean).map(function (a) { return proj(a.c[0], a.c[1], a.c[2], a.nm[0] / a.n, a.nm[2] / a.n); }).filter(function (q) { return q && q[3] > 0.12; }); if (!cand.length) return;
      var q = cand.sort(function (a, b) { return l.dir ? b[0] - a[0] : a[0] - b[0]; })[0], tx = l.dir ? W - 104 : 104; g.strokeStyle = Cr.mix(0.35, 0.7); g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(tx, l.ty); g.stroke(); g.fillStyle = Cr.mix(0.75, 1); g.beginPath(); g.arc(q[0], q[1], 2.6, 0, 6.2832); g.fill(); }); }
    if (ST.onda && mov) { var dt = (performance.now() - ST.onda.t) / 650; if (dt < 1) { g.strokeStyle = Cr.mix(0.6, 1 - dt); g.lineWidth = 1.5; g.beginPath(); g.arc(ST.onda.x, ST.onda.y, 8 + dt * 70, 0, 6.2832); g.stroke(); } else ST.onda = null; }
  }
  /* o mesmo mapa com o corpo anatômico em pontos: câmera, toque, etiquetas e contas são os mesmos */
  function pintarNovo(agora, t, mov) {
    var g = ST.g, W = ST.W, H = ST.H, S = ST.S, C = CORPO, Cr = ST.cor, cam = ST.cam, foco = ST.sel, pv = ST.prev, k = mov ? 1 - Math.exp(-Math.min(120, ST.tn ? agora - ST.tn : 16) / 110) : 1;
    /* a luz de cada músculo sobe e desce aos poucos quando a sessão, o músculo ou o exercício muda */
    G.forEach(function (m, gi) { var n = pv ? (pv.pm.indexOf(m) >= 0 ? 1 : pv.sm.indexOf(m) >= 0 ? 0.66 : 0) : [0, 0.34, 0.67, 1][nivel(S, m)]; for (var l = 0; l < 2; l++) { var a = foco ? (m === foco && (CENTRAL[m] || l === ST.lado) ? 1 : 0) : n, i = (gi + 1) * 2 + l; ST.niv[i] += (a - ST.niv[i]) * k; } });
    ST.f = (ST.f || 0) + ((foco ? 1 : 0) - (ST.f || 0)) * k; var dn = Math.min(450, agora - (ST.tn || agora)); ST.tn = agora; ST.nas = mov ? Math.min(1, ST.nas + dn / 900) : 1; /* entrada em 0,9 s, conte o aparelho os quadros que contar */
    var chao = proj(0, C.chao, 0), on = ST.onda && mov ? (agora - ST.onda.t) / 800 : 2; if (on >= 1) ST.onda = null;
    NOVO.px.pinta({ yaw: cam.yaw, c: cam.c, D: cam.D, F: ST.F, W: W, H: H, dpr: Math.min(NOVO.nivel === 'alto' ? 3 : 2, window.devicePixelRatio || 1), niv: ST.niv, t: t, mov: mov, foco: ST.f, nasce: ST.nas, celula: ST.cel, cores: Cr.pts, onda: ST.onda && on < 1 ? { x: ST.onda.x, y: ST.onda.y, t: on } : null, chao: chao && chao[1] < H + 60 ? chao : null });
    if (foco || pv || !ST.lin || cam.D <= 3.6) return; g.lineWidth = 1;
    ST.lin.forEach(function (l) { var M = C.meta[l.m]; if (!M) return; var cand = (CENTRAL[l.m] ? [M.tudo] : M.lados).filter(Boolean).map(function (a) { return proj(a.c[0], a.c[1], a.c[2], a.nm[0] / a.n, a.nm[2] / a.n); }).filter(function (q) { return q && q[3] > 0.05; }); if (!cand.length) return;
      var q = cand.sort(function (a, b) { return l.dir ? b[0] - a[0] : a[0] - b[0]; })[0], tx = l.dir ? W - 104 : 104; g.strokeStyle = Cr.mix(0.35, 0.7); g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(tx, l.ty); g.stroke(); g.fillStyle = '#080a10'; g.beginPath(); g.arc(q[0], q[1], 4.6, 0, 6.2832); g.fill(); g.fillStyle = Cr.mix(0.75, 1); g.beginPath(); g.arc(q[0], q[1], 2.8, 0, 6.2832); g.fill(); });
  }
  /* ---------- escolha do corpo ----------
     1. O holograma de fibras aparece na hora, em qualquer aparelho.
     2. Com a tela parada, o aparelho desenha alguns quadros de prova fora da tela, com o mesmo peso do corpo novo:
        até 11 ms por quadro = 'alto'; até 20 ms = 'medio' (menos pixels); acima disso fica o holograma atual. O resultado vale 60 dias.
     3. Só então baixa o corpo (1,6 MB, uma vez) e troca, sem interromper quem está girando ou lendo um músculo.
     4. Se na prática travar (menos de 22 quadros por segundo), se o vídeo do aparelho cair ou se ligarem o modo leve, volta ao holograma na mesma posição e lembra disso por 30 dias.
     Para testar: aluno.html?corpo=novo força o novo, ?corpo=atual força o holograma e ?corpo=medir refaz a medida. */
  var MEDIDA = null, NOVO = null, ARQ = { m: 'mapa-corpo3d.bin?v=1', f: 'mapa-corpo3d-f.bin?v=1' }, CHAVE = 'sl-corpo-1', escolhendo = false, FORCA = (/[?&]corpo=(novo|atual|medir)/.exec(location.search + location.hash) || [])[1] || '';
  var DIA = 864e5, aparelho = function () { return navigator.userAgent.replace(/[\d._]+/g, '') + '|' + (window.devicePixelRatio || 1) + '|' + (navigator.hardwareConcurrency || 0); };
  function lerNota() { try { var j = JSON.parse(localStorage.getItem(CHAVE)); return j && j.a === aparelho() && Date.now() < j.ate && FORCA !== 'medir' ? j : null; } catch (e) { return null; } }
  function anotar(n, motivo, ms, dias) { try { localStorage.setItem(CHAVE, JSON.stringify({ n: n, motivo: motivo, ms: ms, a: aparelho(), ate: Date.now() + dias * DIA })); } catch (e) {} }
  /* o que já dá para saber sem medir */
  /* false = no ar, mas só abre pela página de teste (/teste-corpo/) ou com corpo=medir / corpo=novo no endereço. true = ligado para todos os alunos */
  var LIBERADO = false;
  function impede() {
    if (FORCA === 'atual') return 'forcado'; if (FORCA === 'novo') return ''; if (!LIBERADO && FORCA !== 'medir') return 'ainda nao liberado'; if (leve()) return 'modo leve';
    if (!window.WebGL2RenderingContext || !window.DecompressionStream || !window.fetch) return 'navegador antigo';
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) return 'pouca memória';
    var c = navigator.connection; if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return 'internet';
    return '';
  }
  function quandoParado(f, ms) { setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else f(); }, ms); }
  function motor() { return window.SL_PONTOS ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'mapa-pontos.js?v=2'; s.onload = function () { window.SL_PONTOS ? ok() : no(new Error('motor')); }; s.onerror = function () { s.remove(); no(new Error('motor')); }; document.head.appendChild(s); }); }
  function escolherCorpo() {
    var nota = lerNota(); if (escolhendo || !ST || impede() || (nota && nota.n === 'atual' && FORCA !== 'novo')) return; escolhendo = true;
    quandoParado(function () {
      motor().then(function () {
        if (FORCA === 'novo') return 'alto'; if (nota) return nota.n;
        return SL_PONTOS.medir().then(function (r) { MEDIDA = r; var n = r.ms <= 11 ? 'alto' : r.ms <= 20 ? 'medio' : 'atual'; anotar(n, r.motivo, r.ms, n === 'atual' ? 30 : 60); return n; });
      }).then(function (n) { if (n === 'atual') { escolhendo = false; return; } return prepararNovo(n); }).catch(function (e) { escolhendo = false; soltarNovo(); console.warn('mapa: segue o holograma atual.', e && e.message); });
    }, nota ? 0 : 1200);
  }
  function soltarNovo() { var a = NOVO; NOVO = null; if (a) { a.vivo = false; if (a.cv.parentNode) a.cv.remove(); try { a.px && a.px.fim(); } catch (e) {} } }
  function prepararNovo(n) {
    soltarNovo(); if (FORCA === 'novo') window.SL_PONTOS_TESTE = true; var sx = sexoDe(), cv = document.createElement('canvas'), eu = { cv: cv, px: null, sexo: sx, nivel: n, corpo: null, vivo: true }; cv.className = 'mpx-3d';
    eu.px = SL_PONTOS(cv, function () { if (eu.vivo) voltar('video', 7); }); if (!eu.px) throw new Error('sem webgl2'); NOVO = eu;
    return eu.px.carregar(ARQ[sx], G).then(function (c) { if (NOVO !== eu) return; eu.corpo = { meta: c.meta, chao: sx === 'f' ? -0.83 : -0.9, alt: sx === 'f' ? 1.66 : 1.8 }; escolhendo = false; esperarVez(); quandoParado(function () { if (NOVO === eu) abertura(sx, n); }, 300); });
  }
  /* ---------- boneco da abertura do treino ----------
     Mesmo corpo, em outro quadro, no lugar do boneco de pontos do imersivo.js (que chama IM_CORPO.pinta a cada quadro e segue com o dele se receber 0).
     Só existe depois que o aparelho passou na medida; dá uma volta lenta e acende os músculos do dia. */
  var AB = null;
  function fecharAbertura() { var a = AB; AB = null; if (!a) return; a.cv.remove(); try { a.px && a.px.fim(); } catch (e) {} if (window.IM) IM.atualizar(); }
  function abertura(sx, n) {
    if (AB && AB.sexo === sx) return; fecharAbertura(); var cv = document.createElement('canvas'), a = { cv: cv, sexo: sx, nivel: n, px: null, pronto: false, t0: 0, q: 0, niv: new Float32Array(64), tn: 0, chave: '', cor: null, pos: '' }; cv.id = 'imCorpo'; cv.setAttribute('aria-hidden', 'true');
    a.px = SL_PONTOS(cv, function () { if (AB === a) fecharAbertura(); }); if (!a.px) return; AB = a;
    a.px.carregar(ARQ[sx], G).then(function () { if (AB !== a) return; a.pronto = true; if (window.IM) IM.atualizar(); }).catch(function () { if (AB === a) fecharAbertura(); });
  }
  window.IM_CORPO = {
    /* o: { bg, antes, meio (caixa da cena, em px da tela), al (0 a 1), mov }. Devolve quanto do corpo já apareceu: 0 = desenhe o boneco antigo */
    pinta: function (o) {
      var a = AB; if (!a || !a.pronto || leve()) return 0; var m = o.meio, agora = performance.now(), alt = m.height * 0.98, W = Math.round(Math.min(m.width * 1.1, alt * 0.8)), H = Math.round(alt * 1.12);
      if (a.cv.parentNode !== o.bg || a.cv.previousSibling !== o.antes) o.bg.insertBefore(a.cv, o.antes.nextSibling);
      if (!a.t0) a.t0 = agora; var nasce = o.mov ? Math.min(1, (agora - a.t0) / 900) : 1, pos = Math.round(m.left + m.width / 2 - W / 2) + 'px,' + Math.round(m.top + m.height / 2 - H / 2) + 'px';
      if (pos !== a.pos) { a.pos = pos; a.cv.style.transform = 'translate(' + pos + ')'; } if (a.W !== W || a.H !== H) { a.W = W; a.H = H; a.cv.style.width = W + 'px'; a.cv.style.height = H + 'px'; a.q = 0; }
      var op = 'calc(var(--sx-cena-op, 1) * ' + o.al.toFixed(3) + ')'; if (op !== a.op) { a.op = op; a.cv.style.opacity = op; } a.cv.style.display = '';
      if (o.mov && nasce >= 1 && (a.q++ % (a.nivel === 'alto' ? 2 : 3))) return 1; /* gira devagar: metade dos quadros basta */
      var chave = document.documentElement.className; if (chave !== a.chave) { a.chave = chave; a.cor = corTema(); }
      var hj = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date().getDay()]; if (a.dia !== hj) { a.dia = hj; a.S = sessao(hj); } /* o treino de hoje, como o texto ao lado, e não o dia aberto embaixo */ var S = a.S, k = o.mov && a.tn ? 1 - Math.exp(-Math.min(200, agora - a.tn) / 260) : 1; a.tn = agora;
      G.forEach(function (mm, gi) { var v = S && S.musc.length ? [0, 0.34, 0.67, 1][nivel(S, mm)] : 0; for (var l = 0; l < 2; l++) { var i = (gi + 1) * 2 + l; a.niv[i] += (v - a.niv[i]) * k; } });
      var t = o.mov ? (agora - a.t0) / 1000 : 0, dpr = Math.min(a.nivel === 'alto' ? 3 : 2, window.devicePixelRatio || 1);
      a.px.pinta({ yaw: 0.35 + t * 0.36, c: [0, a.sexo === 'f' ? -0.03 : 0, 0], D: D0, F: alt * D0 / 1.8, W: W, H: H, dpr: dpr, niv: a.niv, t: t, mov: o.mov, foco: 0, nasce: nasce, celula: 0.67, cores: a.cor.pts, onda: null, chao: null });
      return nasce;
    },
    esconde: function () { if (AB && AB.cv.style.display !== 'none') AB.cv.style.display = 'none'; }
  };
  /* troca só quando ninguém está mexendo no mapa */
  function esperarVez() { if (!NOVO || !NOVO.corpo || !ST || ST.modo === 'novo') return; if (NOVO.sexo !== sexoDe()) { soltarNovo(); escolherCorpo(); return; } if (ST.sel || ST.prev || ST.voo || ST.arr) { setTimeout(esperarVez, 900); return; } ligarNovo(false); }
  /* uma foto do desenho que sai fica por cima e some aos poucos */
  function despedida(cv) { if (parado() || !cv.width) return; try { var f = document.createElement('canvas'); f.width = cv.width; f.height = cv.height; f.getContext('2d').drawImage(cv, 0, 0); f.className = 'mpx-foto'; cv.parentNode.appendChild(f); requestAnimationFrame(function () { requestAnimationFrame(function () { f.style.opacity = 0; }); }); setTimeout(function () { f.remove(); }, 900); } catch (e) {} }
  function ligarNovo(direto) {
    if (!direto) { pintar(); despedida(ST.cv); } ST.cv.parentNode.insertBefore(NOVO.cv, ST.cv); ST.cv.style.filter = 'none'; CORPO = NOVO.corpo; ST.modo = 'novo'; ST.nas = direto || !ST.vis ? 1 : 0; ST.tn = 0; ST.f = 0; ST.pes = 0; ST.med = 0; ST.ag = 0; ST.el.classList.add('novo');
    ST.el.querySelector('.mpx-cap').textContent = ''; if (ST.S) { medir(); if (!ST.sel) resumo(); pintar(); rodar(); }
  }
  function voltar(motivo, dias) {
    fecharAbertura();
    if (FORCA !== 'novo') anotar('atual', motivo, Math.round(ST && ST.med || 0), dias); var era = ST && ST.modo === 'novo'; soltarNovo(); escolhendo = false; if (!era) return;
    ST.modo = 'atual'; CORPO = FIBRAS[sexoDe()] || null; ST.el.classList.remove('novo'); ST.cv.style.filter = ST.eco ? 'none' : ''; ST.lento = 0;
    carregarCorpo().then(function (C) { if (!ST) return; CORPO = C; medir(); if (!ST.sel) resumo(); pintar(); rodar(); }).catch(function () {});
  }
  function rodar() {
    if (!ST || ST.raf) return;
    var passo = function (agora) { ST.raf = 0; if (!ST || !ST.vis || document.hidden || ST.el.hidden || !ST.el.isConnected) return;
      var v = ST.voo, c = ST.cam; ST.borr = 1;
      if (v) { var u = Math.min(1, (agora - v.t) / v.dur), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, s = Math.sin(Math.PI * u);
        /* a câmera faz um arco em volta do corpo e mergulha até o músculo; as fibras esticam com a velocidade */
        c.yaw = v.de.yaw + (v.para.yaw - v.de.yaw) * e + v.giro * s * (v.para.D < v.de.D ? 1 : 0.5); for (var j = 0; j < 3; j++) c.c[j] = v.de.c[j] + (v.para.c[j] - v.de.c[j]) * e;
        c.D = v.de.D + (v.para.D - v.de.D) * (u * u * (3 - 2 * u)) + s * 0.18 * Math.abs(v.para.D - v.de.D) * (v.para.D < v.de.D ? -1 : 1) * -0.6; ST.borr = 1 + 3.2 * s;
        if (u >= 1) { ST.cam = { yaw: v.para.yaw, c: v.para.c.slice(), D: v.para.D }; ST.voo = null; ST.borr = 1; ST.t0s = agora; lados(); } }
      else if (!ST.arr && !parado() && !leve()) { var q = (agora - (ST.t0s || agora)) / 1000, amp = ST.sel ? 0.1 : 0.2; ST.cam.yaw = ST.base + Math.sin(q * 0.5) * amp; }
      /* parado no lugar (só o balanço leve), desenha 1 quadro a cada 2: metade do custo e da bateria */
      ST.qd++; if (!v && !ST.arr && !ST.onda && ST.nas >= 1 && (ST.qd & 1)) { ST.raf = requestAnimationFrame(passo); return; }
      if (ST.modo === 'novo') { if (leve() && FORCA !== 'novo') { voltar('modo leve', 0); return; }
        pintar(agora); var dq = ST.ag ? agora - ST.ag : 0; ST.ag = agora;
        /* fluidez de verdade, só enquanto algo se move (parado, desenha metade dos quadros de propósito). O modo de pouca energia do iPhone roda a 30 por segundo: isso não conta como lento */
        if ((v || ST.arr || ST.onda) && dq > 0 && dq < 400) { ST.med = ST.med ? ST.med * 0.88 + dq * 0.12 : dq; if (ST.med > 39 && ST.cel < 1.3) { if (++ST.pes > 14) { ST.cel += 0.17; ST.pes = 0; } } else if (ST.med > 45 && FORCA !== 'novo') { if (++ST.pes > 45) { voltar('lento no uso', 30); return; } } else if (ST.pes > 0) ST.pes--; }
        if (parado() && !ST.voo) return; ST.raf = requestAnimationFrame(passo); return; }
      var t1 = performance.now(); pintar(agora); var gasto = performance.now() - t1; if (gasto > 11) { if (++ST.lento > 8) { if (CORPO && CORPO.x && ST.fino !== false) { ST.fino = false; ST.lento = 0; } else if (ST.eco < 3) { ST.eco++; ST.lento = 0; ST.cv.style.filter = 'none'; } } } else if (ST.lento > 0) ST.lento--;
      if ((parado() || leve()) && !ST.voo) return; ST.raf = requestAnimationFrame(passo); };
    ST.raf = requestAnimationFrame(passo);
  }
  var seguro = function () { try { criar(); } catch (e) { console.warn('mapa', e); } };
  var m0 = montar; montar = function () { var r = m0.apply(this, arguments); if (ST) { cancelAnimationFrame(ST.raf); clearTimeout(ST.pvT); } ST = null; seguro(); return r; };
  var css = document.createElement('style');
  css.textContent = '.mpx{margin:14px 15px 0;border-radius:var(--r-card,22px);border:1px solid rgba(143,180,255,.22);color:#f2f5fb;padding:16px 14px 14px;overflow:hidden;--mp:var(--accent,#8fb4ff)}.mpx[hidden]{display:none}body.em-foco .mpx{display:none}' +
    '.mpx-h{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.mpx-h small,.mpx-dt small,.mpx-b small{display:block;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:10.5px;letter-spacing:.08em;color:#a9c4ff}.mpx-h h2{margin:4px 0 0;font-size:21px;line-height:1.15;font-weight:600;letter-spacing:-.02em;color:#f2f5fb}' +
    '.mpx-l{display:flex;flex:none;padding:3px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14)}.mpx-l button{min-height:44px;padding:0 12px;border:0;border-radius:11px;background:transparent;color:#f2f5fb;font-weight:600;font-size:13px;font-family:inherit;cursor:pointer}' +
    '.mpx-p{position:relative;height:430px;margin:6px -6px 0}.mpx-p canvas{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 0 3px rgba(140,185,255,.42)) drop-shadow(0 0 16px rgba(90,140,255,.3));touch-action:manipulation;cursor:pointer}.mpx.novo .mpx-p canvas{filter:none}.mpx-3d{pointer-events:none}.mpx-p .mpx-foto{pointer-events:none;transition:opacity .7s ease}.mpx-cr{margin:14px 0 0;font-size:12px;line-height:1.45;color:#97a3bb}.mpx-ch button{position:absolute;display:flex;flex-direction:column;gap:1px;align-items:flex-start;min-width:96px;min-height:44px;padding:7px 10px;border-radius:14px;background:rgba(10,14,24,.86);border:1px solid rgba(169,196,255,.45);color:#f2f5fb;font-family:inherit;text-align:left;cursor:pointer}.mpx-ch button.n3{border-color:#cfe6ff}.mpx-ch span,.mpx-ch small{font-size:11.5px;color:#b4bfd4}.mpx-ch b{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:16px}' +
    '.mpx-cap{position:absolute;left:8px;right:8px;bottom:6px;margin:0;text-align:center;font-size:14px;font-weight:600;color:#f2f5fb;text-shadow:0 1px 8px #000}.mpx-cap:empty{display:none}.mpx-v{position:absolute;left:8px;top:6px;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(10,14,24,.86);color:#f2f5fb;font-weight:600;font-size:13.5px;font-family:inherit;cursor:pointer}.mpx-v[hidden]{display:none}' +
    '.mpx-k{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.mpx-k div{padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}.mpx-k small{display:block;font-size:11.5px;color:#b4bfd4}.mpx-k b{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:18px}' +
    '.mpx-m{display:grid;gap:2px;margin-top:10px}.mpx-m button{display:grid;grid-template-columns:minmax(0,132px) minmax(0,1fr) auto;align-items:center;gap:10px;min-height:44px;padding:0 2px;border:0;background:none;color:#f2f5fb;font-family:inherit;text-align:left;cursor:pointer}.mpx-m span{font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mpx-m b{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:12.5px;font-weight:400;white-space:nowrap}' +
    '.mpx i{display:block;height:8px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}.mpx u{display:block;height:100%;border-radius:4px;text-decoration:none}' +
    '.mpx-n{margin:10px 0 0;font-size:12.5px;line-height:1.45;color:#b4bfd4}.mpx-pv{margin-top:10px;width:100%;min-height:46px;border-radius:14px;border:1px solid rgba(169,196,255,.5);background:rgba(169,196,255,.1);color:#f2f5fb;font-weight:600;font-size:14px;font-family:inherit;cursor:pointer}' +
    '.mpx-d{animation:mpxIn .35s ease}.mpx-d[hidden],.mpx-r[hidden]{display:none}@keyframes mpxIn{from{opacity:0;transform:translateY(10px)}}@media (prefers-reduced-motion:reduce){.mpx-d{animation:none}}.mpx-dt h3{margin:3px 0 0;font-size:24px;font-weight:600;letter-spacing:-.02em;color:#f2f5fb}' +
    '.mpx-g{display:flex;align-items:center;gap:14px;margin-top:12px;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}.mpx-gn b{display:block;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:30px;line-height:1}.mpx-gn span{font-size:11.5px;color:#b4bfd4}.mpx-gb{flex:1;min-width:0;font-size:13px;color:#d5dcea}.mpx-gb b{color:#f2f5fb}.mpx-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:6px}.mpx-seg i{height:10px;border-radius:5px;background:rgba(255,255,255,.12)}' +
    '.mpx-b{margin-top:14px}.mpx-b p{margin:5px 0 0;font-size:14.5px;line-height:1.5;color:#e6ebf5}.mpx-b ol{list-style:none;margin:6px 0 0;padding:0}.mpx-b li{display:grid;grid-template-columns:minmax(0,1fr) 64px 30px;align-items:center;gap:10px;padding:9px 0;border-top:1px solid rgba(255,255,255,.1)}.mpx-b li b{display:block;font-size:14.5px;font-weight:600}.mpx-b li span{display:block;font-size:12px;color:#b4bfd4}.mpx-b li em{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:12.5px;font-style:normal;text-align:right}';
  document.head.appendChild(css);
  seguro();
  window.SL_MAPA = { pintar: function () { pintar(); }, sessao: sessao, estado: function () { return ST; }, corpo: function () { return CORPO; }, proj: proj, novo: function () { return NOVO; }, abertura: function () { return AB; }, medida: function () { return MEDIDA; }, voltar: voltar };
})();
