/* Seu Logbook · corpo anatômico: escolha por aparelho e boneco da abertura (app do aluno e painel do profissional)
   SL_CORPO.escolher() mede o aparelho uma vez e devolve 'alto', 'medio' ou 'atual'. SL_CORPO.abertura(...) põe o corpo no lugar do boneco de pontos do
   imersivo.js, que chama IM_CORPO.pinta a cada quadro e segue com o boneco dele se receber 0. O desenho é do mapa-pontos.js; o mapa do treino é do mapa-aluno.js.
   Como o aparelho é escolhido: até 11 ms por quadro de prova = 'alto'; até 20 ms = 'medio' (menos pixels); acima disso fica o desenho antigo. Vale 60 dias (30 se reprovado).
   Se na prática travar, se o vídeo do aparelho cair ou se ligarem o modo leve, volta ao antigo.
   Para testar, no endereço: corpo=novo força o novo, corpo=atual força o antigo, corpo=medir refaz a medida. */
(function () {
  'use strict';
  var H = document.documentElement, PAINEL = !/aluno\.html/.test(location.pathname);
  /* false = no ar, mas só abre com corpo=medir ou corpo=novo no endereço (ou em /teste-corpo/). true = ligado para todos */
  var LIBERADO = { aluno: false, painel: false };
  var G = ['chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'traps', 'lats', 'middle back', 'lower back', 'abdominals', 'glutes', 'quadriceps', 'hamstrings', 'calves', 'adductors', 'abductors'];
  var ARQ = { m: 'mapa-corpo3d.bin?v=1', f: 'mapa-corpo3d-f.bin?v=1' }, CHAVE = 'sl-corpo-1', DIA = 864e5, D0 = 4.4;
  var FORCA = (/[?&]corpo=(novo|atual|medir)/.exec(location.search + location.hash) || [])[1] || '';
  /* no painel, entrar na conta recarrega a página sem o endereço de teste: lembra dele até fechar a aba */
  if (PAINEL) try { if (FORCA) sessionStorage.setItem('sl-corpo-teste', FORCA); else FORCA = sessionStorage.getItem('sl-corpo-teste') || ''; } catch (e) {}
  var leve = function () { return H.classList.contains('gl-leve'); };
  var aparelho = function () { return navigator.userAgent.replace(/[\d._]+/g, '') + '|' + (window.devicePixelRatio || 1) + '|' + (navigator.hardwareConcurrency || 0); };
  function lerNota() { try { var j = JSON.parse(localStorage.getItem(CHAVE)); return j && j.a === aparelho() && Date.now() < j.ate && FORCA !== 'medir' ? j : null; } catch (e) { return null; } }
  function anotar(n, motivo, ms, dias) { try { localStorage.setItem(CHAVE, JSON.stringify({ n: n, motivo: motivo, ms: ms, a: aparelho(), ate: Date.now() + dias * DIA })); } catch (e) {} }
  /* o que já dá para saber sem medir */
  function impede() {
    if (FORCA === 'atual') return 'forcado'; if (FORCA === 'novo') return ''; if (!LIBERADO[PAINEL ? 'painel' : 'aluno'] && FORCA !== 'medir') return 'ainda nao liberado'; if (leve()) return 'modo leve';
    if (!window.WebGL2RenderingContext || !window.DecompressionStream || !window.fetch) return 'navegador antigo';
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) return 'pouca memória';
    var c = navigator.connection; if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return 'internet';
    return '';
  }
  function quandoParado(f, ms) { setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else f(); }, ms); }
  function motor() { return window.SL_PONTOS ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'mapa-pontos.js?v=4'; s.onload = function () { window.SL_PONTOS ? ok() : no(new Error('motor')); }; s.onerror = function () { s.remove(); no(new Error('motor')); }; document.head.appendChild(s); }); }
  /* espera a tela parar, baixa o motor, mede (se ainda não mediu) e devolve o nível. Quem chama já conferiu impede() */
  function escolher() {
    var nota = lerNota(); if (nota && nota.n === 'atual' && FORCA !== 'novo') return Promise.resolve('atual');
    return new Promise(function (ok, no) { quandoParado(function () { motor().then(function () {
      if (FORCA === 'novo') { window.SL_PONTOS_TESTE = true; return 'alto'; } if (nota) return nota.n;
      return SL_PONTOS.medir().then(function (r) { API.medida = r; var n = r.ms <= 11 ? 'alto' : r.ms <= 20 ? 'medio' : 'atual'; anotar(n, r.motivo, r.ms, n === 'atual' ? 30 : 60); return n; });
    }).then(ok, no); }, nota ? 0 : 1200); });
  }

  /* ---------- cores ---------- */
  function rgbDe(css) { var c = document.createElement('canvas').getContext('2d'); c.fillStyle = '#8fb4ff'; c.fillStyle = css; c.fillRect(0, 0, 1, 1); return [].slice.call(c.getImageData(0, 0, 1, 1).data, 0, 3); }
  function varCss(v) { try { return getComputedStyle(H).getPropertyValue(v).trim(); } catch (e) { return ''; } }
  function hexHsl(h, s, l) { var a = s * Math.min(l, 1 - l), f = function (n) { var k = (n + h / 30) % 12; return ('0' + Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16)).slice(-2); }; return '#' + f(0) + f(8) + f(4); }
  function corTema() {
    var d = rgbDe(varCss('--accent') || '#8fb4ff'), r = d[0], g = d[1], b = d[2], lum = function () { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }, n = 0;
    /* tema sem cor (cinza do vidro claro): usa o azul do Seu Logbook, para o holograma não ficar apagado */
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < 0.2 * mx && mx < 200) { r = 143; g = 180; b = 255; }
    while (lum() < 0.5 && n++ < 12) { r += (255 - r) * 0.18; g += (255 - g) * 0.18; b += (255 - b) * 0.18; }
    /* cores do corpo em pontos: seguem o destaque do tema; tema branco ou cinza usa o índigo do Seu Logbook */
    var R = [r, g, b], sat = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b), hx = function (f) { return '#' + R.map(function (v, i) { return ('0' + Math.round(Math.max(0, Math.min(255, f(v, i)))).toString(16)).slice(-2); }).join(''); }, br = function (t) { return function (v) { return v + (255 - v) * t; }; };
    var pts = sat < 0.22 ? null : { c0: hx(function (v) { return v * 0.24; }), c1: hx(function (v) { return v * 0.88; }), c2: hx(br(0.84)), n1: hx(function (v) { return v * 0.72; }), n2: hx(br(0.12)), n3: hx(br(0.74)) };
    return { pts: pts, mix: function (t, a) { return 'rgba(' + Math.round(r + (255 - r) * t) + ',' + Math.round(g + (255 - g) * t) + ',' + Math.round(b + (255 - b) * t) + ',' + a + ')'; }, esc: function (k, a) { return 'rgba(' + Math.round(r * k) + ',' + Math.round(g * k) + ',' + Math.round(b * k) + ',' + a + ')'; } };
  }
  /* tema claro: tinta escura no papel, com os músculos do dia na cor do tema. Quanto mais séries, mais escura e viva */
  function corPapel() {
    var c = rgbDe(varCss('--im-luz') || '#4f5c8d'), mx = Math.max(c[0], c[1], c[2]) / 255, mn = Math.min(c[0], c[1], c[2]) / 255, dl = mx - mn, h = 228;
    if (dl > 0.06) { var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255; h = 60 * (mx === r ? ((g - b) / dl + 6) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4); }
    return { c0: hexHsl(h, 0.2, 0.2), c1: hexHsl(h, 0.14, 0.38), c2: hexHsl(h, 0.12, 0.55), n1: hexHsl(h, 0.48, 0.68), n2: hexHsl(h, 0.56, 0.58), n3: hexHsl(h, 0.62, 0.45), h: h };
  }
  /* as mesmas funções de cor do mapa, em tinta: 'mix' escurece (mais destaque) e 'esc' clareia (menos destaque) */
  function corTinta() {
    var P = corPapel(), h = P.h, em = function (s, l, a) { return 'hsla(' + Math.round(h) + ',' + Math.round(s * 100) + '%,' + Math.round(l * 100) + '%,' + a + ')'; };
    return { pts: P, fundo: hexHsl(h, 0.42, 0.93), acento: hexHsl(h, 0.5, 0.31), mix: function (t, a) { return em(0.6, 0.52 - t * 0.3, a); }, esc: function (k, a) { return em(0.3, 0.52 + (1 - k) * 0.5, a); } };
  }
  /* cartão do mapa claro nos temas claros; por enquanto só no teste, junto com o corpo novo */
  function claro() { return (H.classList.contains('gl-papel') || !H.classList.contains('gl')) && (LIBERADO.aluno || !!FORCA); }

  /* ---------- boneco da abertura ----------
     Dá uma volta lenta e acende os músculos que o dono da tela disser: o.niveis() -> { musculo: 0 a 1 }. o.sexo() -> 'm' ou 'f'. o.aoCair(motivo): avisa quem abriu */
  var AB = null;
  function fechar() { var a = AB; AB = null; if (!a) return; a.cv.remove(); try { a.px && a.px.fim(); } catch (e) {} if (window.IM) IM.atualizar(); }
  function cair(a, motivo, dias) { if (AB !== a) return; var f = a.o.aoCair, med = Math.round(a.med || 0); fechar(); if (f) f(motivo, dias); else if (FORCA !== 'novo') anotar('atual', motivo, med, dias); }
  function trazer(a, sx) { a.quer = sx; if (a.vindo === sx) return; a.vindo = sx; a.px.carregar(ARQ[sx], G).then(function () { if (AB !== a) return; a.vindo = ''; a.sexo = sx; a.pronto = true; a.q = 0; if (a.quer !== sx) return trazer(a, a.quer); if (window.IM) IM.atualizar(); }).catch(function () { if (AB !== a) return; a.vindo = ''; if (!a.pronto) fechar(); }); }
  function abertura(n, o) {
    fechar(); var cv = document.createElement('canvas'), a = { cv: cv, nivel: n, o: o, px: null, sexo: '', quer: '', vindo: '', pronto: false, t0: 0, q: 0, niv: new Float32Array(64), tn: 0, chave: '', cor: null, pos: '', med: 0, pes: 0, ag: 0 }; cv.id = 'imCorpo'; cv.setAttribute('aria-hidden', 'true');
    a.px = SL_PONTOS(cv, function () { cair(a, 'video', 7); }); if (!a.px) return; AB = a; trazer(a, o.sexo());
  }
  window.IM_CORPO = {
    /* o: { bg, antes, meio (caixa da cena, em px da tela), al (0 a 1), mov, claro }. Devolve quanto do corpo já apareceu: 0 = desenhe o boneco antigo */
    pinta: function (o) {
      var a = AB; if (!a || !a.pronto || (leve() && FORCA !== 'novo')) return 0; var m = o.meio, agora = performance.now(), alt = m.height * 0.98, W = Math.round(Math.min(m.width * 1.1, alt * 0.8)), h = Math.round(alt * 1.12); if (alt < 40 || W < 24) return 0;
      if (a.cv.parentNode !== o.bg || a.cv.previousSibling !== o.antes) o.bg.insertBefore(a.cv, o.antes.nextSibling);
      if (!a.t0) a.t0 = agora; var nasce = o.mov ? Math.min(1, (agora - a.t0) / 900) : 1, pos = Math.round(m.left + m.width / 2 - W / 2) + 'px,' + Math.round(m.top + m.height / 2 - h / 2) + 'px';
      if (pos !== a.pos) { a.pos = pos; a.cv.style.transform = 'translate(' + pos + ')'; } if (a.W !== W || a.H !== h) { a.W = W; a.H = h; a.cv.style.width = W + 'px'; a.cv.style.height = h + 'px'; a.q = 0; }
      var op = 'calc(var(--sx-cena-op, 1) * ' + o.al.toFixed(3) + ')'; if (op !== a.op) { a.op = op; a.cv.style.opacity = op; } a.cv.style.display = '';
      /* fluidez: abaixo de cerca de 22 quadros por segundo por um bom tempo, volta ao boneco antigo (30 por segundo é o modo de pouca energia do iPhone, não conta) */
      var dq = a.ag ? agora - a.ag : 0; a.ag = agora; if (o.mov && nasce >= 1 && dq > 0 && dq < 400) { a.med = a.med ? a.med * 0.92 + dq * 0.08 : dq; if (a.med > 45 && FORCA !== 'novo') { if (++a.pes > 60) { cair(a, 'lento no uso', 30); return 0; } } else if (a.pes > 0) a.pes--; }
      if (o.mov && nasce >= 1 && (a.q++ % (a.nivel === 'alto' ? 2 : 3))) return 1; /* gira devagar: metade dos quadros basta */
      var sx = a.o.sexo(); if (sx !== a.quer) trazer(a, sx);
      var chave = H.className + '|' + o.claro + H.style.getPropertyValue('--im-luz'); if (chave !== a.chave) { a.chave = chave; a.cor = o.claro ? corPapel() : corTema().pts; }
      var N = a.o.niveis() || {}, k = o.mov && a.tn ? 1 - Math.exp(-Math.min(200, agora - a.tn) / 260) : 1; a.tn = agora;
      G.forEach(function (mm, gi) { var v = N[mm] || 0; for (var l = 0; l < 2; l++) { var i = (gi + 1) * 2 + l; a.niv[i] += (v - a.niv[i]) * k; } });
      var t = o.mov ? (agora - a.t0) / 1000 : 0, dpr = Math.min(a.nivel === 'alto' ? 3 : 2, window.devicePixelRatio || 1);
      a.px.pinta({ yaw: 0.35 + t * 0.36, c: [0, a.sexo === 'f' ? -0.03 : 0, 0], D: D0, F: alt * D0 / 1.8, W: W, H: h, dpr: dpr, niv: a.niv, t: t, mov: o.mov, foco: 0, nasce: nasce, celula: 0.67, cores: a.cor, papel: o.claro, onda: null, chao: null });
      return nasce;
    },
    esconde: function () { if (AB) { AB.ag = 0; if (AB.cv.style.display !== 'none') AB.cv.style.display = 'none'; } }
  };
  var API = window.SL_CORPO = { G: G, ARQ: ARQ, FORCA: FORCA, liberado: LIBERADO, medida: null, impede: impede, lerNota: lerNota, anotar: anotar, escolher: escolher, quandoParado: quandoParado, corTema: corTema, corTinta: corTinta, claro: claro, abertura: abertura, fecharAbertura: fechar, estado: function () { return AB; } };

  /* ---------- painel do profissional ---------- */
  if (!PAINEL) return;
  /* carga por músculo de uma lista de exercícios: principal conta a série inteira, auxiliar conta metade (a mesma conta do mapa do aluno) */
  function carga(L) {
    var C = {}, mx = 0, o = {}; (L || []).forEach(function (x) { var s = 0; try { s = seriesValidas(x); } catch (e) { s = +x.series || 0; } if (!s) return; (x.pm || []).forEach(function (m) { C[m] = (C[m] || 0) + s; }); (x.sm || []).forEach(function (m) { C[m] = (C[m] || 0) + s * 0.5; }); });
    Object.keys(C).forEach(function (m) { mx = Math.max(mx, C[m]); }); Object.keys(C).forEach(function (m) { var v = C[m] / mx; o[m] = v >= 0.85 ? 1 : v >= 0.5 ? 0.67 : 0.34; }); return o;
  }
  var aluno = function () { try { return UI.tab === 'alunos' && UI.alunoId ? cur() : null; } catch (e) { return null; } };
  var guardado = { k: '', v: {} };
  function niveisPainel() {
    var a = aluno(); if (!a || !a.treino || !a.treino.dias) return {}; var hj = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date().getDay()], d = UI.sec === 'treino' ? UI.dia : hj, L = (a.treino.dias[d] || {}).ex || [];
    /* na aba Treino, o dia que está sendo montado; nas outras, o treino de hoje. Refaz a conta no máximo duas vezes por segundo */
    var k = a.id + d + Math.floor(performance.now() / 500); if (k !== guardado.k) guardado = { k: k, v: carga(L) }; return guardado.v;
  }
  function sexoPainel() { var a = aluno(); return a && a.dados && /^f/i.test(String(a.dados.sexo || '')) ? 'f' : 'm'; }
  var pedindo = false;
  /* só mede e baixa quando o profissional abre a primeira tela que tem o boneco */
  API.pedir = function () {
    if (pedindo || AB || impede()) return; pedindo = true;
    escolher().then(function (n) { if (n !== 'atual') abertura(n, { sexo: sexoPainel, niveis: niveisPainel }); }).catch(function (e) { console.warn('corpo: segue o boneco antigo.', e && e.message); });
  };
})();
