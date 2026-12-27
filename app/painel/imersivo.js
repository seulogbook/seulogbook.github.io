/* Seu Logbook · visual imersivo
   Cenas de partículas atrás do vidro, uma por área do app:
     constelação (Hoje e Alunos), atleta (treino e exercícios), núcleo (dieta e alimentos),
     trilha (financeiro e evolução) e poeira calma (o resto).
   Usa o tema já escolhido em "Aparência e cenário" (cor e paisagem). Com a luz como fundo, desenha o próprio fundo;
   com paisagem, desenha só as partículas por cima da foto. Para quando a página some, com "Reduzir movimento"
   e no modo leve fica um quadro parado. */
(function () {
  'use strict';
  var D = document, H = D.documentElement;
  var CORES = {
    branco: ['#e6e9f2', '150,158,180', ['#05060a', '#0a0c12', '#10131b', '#05060a']],
    verde: ['#c7ff3d', '170,200,120', ['#040806', '#08110c', '#0d1912', '#040806']],
    indigo: ['#8fa6ff', '150,168,225', ['#03050a', '#070b16', '#0b1020', '#05070d']],
    ambar: ['#ffb08a', '240,190,170', ['#0e0707', '#180c0b', '#21110f', '#0c0606']],
    gelo: ['#cfe5ff', '210,222,240', ['#080b11', '#0f141c', '#151b25', '#080a0f']],
    turquesa: ['#7fe6dc', '170,225,225', ['#04100f', '#081a1a', '#0c2424', '#040e0e']],
    grafite: ['#d3d7df', '165,170,178', ['#060607', '#0d0e10', '#141518', '#08090a']],
    rose: ['#f6bccd', '228,190,204', ['#0a0609', '#140c11', '#1e1219', '#0a0709']],
    rubi: ['#ff7a8c', '225,160,172', ['#080305', '#12060a', '#1c0a10', '#080305']],
    ouro: ['#e8c47c', '210,185,135', ['#070503', '#0e0a05', '#16100a', '#070503']],
    prata: ['#e1e6ef', '185,192,208', ['#0a0c10', '#12151b', '#1a1e26', '#0b0d11']],
    onix: ['#e8eaef', '130,134,144', ['#000000', '#040405', '#09090b', '#000000']]
  };
  var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(7);
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- pontos do atleta ---------- */
  var PX = [], PY = [], PZ = [], PK = [];
  function pt(x, y, z) { PX.push(x); PY.push(y - 88); PZ.push(z); PK.push(rnd() * 40); }
  (function () {
    var tr = [[84, 15], [96, 13.5], [104, 13.2], [114, 15], [126, 17.5], [136, 19], [142, 18], [147, 12]];
    var rx = function (y) { for (var i = 0; i < tr.length - 1; i++) { if (y <= tr[i + 1][0]) return lerp(tr[i][1], tr[i + 1][1], (y - tr[i][0]) / (tr[i + 1][0] - tr[i][0])); } return 12; };
    var i, y, a, r;
    for (i = 0; i < 1500; i++) { y = 84 + rnd() * 63; a = rnd() * Math.PI * 2; r = rx(y); pt(Math.cos(a) * r, y, Math.sin(a) * r * 0.62); }
    [[0, 147, 0, 157, 5.5, 5, 90], [-21, 138, -27, 114, 5.6, 4.4, 200], [21, 138, 27, 114, 5.6, 4.4, 200], [-27, 112, -30, 89, 4.3, 3.3, 140], [27, 112, 30, 89, 4.3, 3.3, 140], [-8.5, 86, -10.5, 50, 8.6, 6, 320], [8.5, 86, 10.5, 50, 8.6, 6, 320], [-10.5, 48, -11.5, 10, 5.4, 3.6, 240], [10.5, 48, 11.5, 10, 5.4, 3.6, 240]].forEach(function (s) {
      for (var k = 0; k < s[6]; k++) { var t = rnd(), b = rnd() * Math.PI * 2, rr = lerp(s[4], s[5], t); pt(lerp(s[0], s[2], t) + Math.cos(b) * rr, lerp(s[1], s[3], t), Math.sin(b) * rr * 0.9); }
    });
    [[-19.5, 139, 0, 6.8, 6.8, 6.2, 170], [19.5, 139, 0, 6.8, 6.8, 6.2, 170], [0, 166, 0.5, 8.4, 10.8, 9.4, 360]].forEach(function (s) {
      for (var k = 0; k < s[6]; k++) { var u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, rr = Math.sqrt(1 - u * u); pt(s[0] + rr * Math.cos(th) * s[3], s[1] + u * s[4], s[2] + rr * Math.sin(th) * s[5]); }
    });
  })();
  var NP = PX.length;
  var nucleoP = []; for (var i = 0; i < 900; i++) { var u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, rr = Math.sqrt(1 - u * u), R = 52 + rnd() * 6; nucleoP.push([rr * Math.cos(th) * R, u * R, rr * Math.sin(th) * R, rnd() * 30]); }
  var estrelas = []; for (i = 0; i < 220; i++) estrelas.push([rnd(), rnd(), rnd()]);
  var poeira = []; for (i = 0; i < 160; i++) poeira.push([rnd(), rnd(), rnd() * 0.3 + 0.1, rnd()]);
  var fluxo = []; for (i = 0; i < 900; i++) fluxo.push([rnd(), rnd() + rnd() + rnd() - 1.5, rnd() * 0.04 + 0.015, rnd() * 20]);
  var nos = []; for (i = 0; i < 26; i++) { u = rnd() * 2 - 1; th = rnd() * Math.PI * 2; rr = Math.sqrt(1 - u * u); nos.push({ p: [rr * Math.cos(th), u * 0.85, rr * Math.sin(th)], k: rnd() * 9 }); }

  /* ---------- tela ---------- */
  var cv = null, g = null, W = 0, Hh = 0, dpr = 1, raf = 0, t0 = performance.now(), atual = 'calmo', ant = null, mix = 1, alertas = 0;
  var rgb = '143,166,255', base = '150,168,225', bgc = CORES.indigo[2], proprioFundo = true, claro = false;
  var reduz = matchMedia('(prefers-reduced-motion: reduce)');
  var parado = function () { return reduz.matches || H.classList.contains('gl-rm') || H.classList.contains('gl-leve'); };

  var PAIS = {
    montanhas: ['#a9c4ff', ['#0a0e16', '#121a26', '#16202e', '#0a0d13'], '190,205,235'],
    'por-do-sol': ['#ffb08a', ['#140a0a', '#201010', '#2a1512', '#120909'], '240,190,170'],
    noite: ['#a3b3ff', ['#06080e', '#0c1019', '#121826', '#07090f'], '170,185,230'],
    neve: ['#cfe5ff', ['#0d1118', '#161c26', '#1d2430', '#0d1016'], '210,222,240'],
    praia: ['#7fe6dc', ['#061316', '#0b1d22', '#10282e', '#061114'], '170,225,225'],
    oceano: ['#74c8ff', ['#061020', '#0a1a30', '#0f2440', '#061020'], '160,200,240'],
    aurora: ['#82f0b8', ['#04100c', '#0a1a16', '#0f2420', '#05100d'], '160,230,200'],
    floresta: ['#a9dca0', ['#0a0f0c', '#121a15', '#18221c', '#0a0e0b'], '190,215,190'],
    deserto: ['#f4c47e', ['#140f08', '#21180d', '#2b1f12', '#120d07'], '240,210,170'],
    cidade: ['#c8a8ff', ['#0a0812', '#140f20', '#1b1530', '#09070f'], '200,185,240']
  };
  function tema() {
    var k = 'auto', cena = '';
    Object.keys(CORES).forEach(function (c) { if (H.classList.contains('ck-' + c)) k = c; });
    Object.keys(PAIS).forEach(function (c) { if (H.classList.contains('cn-' + c)) cena = c; });
    var luzC, bgC, baseC, foto = !!cena;
    /* cor automática (branco) numa paisagem: usa a cor da paisagem, como no protótipo */
    if (foto && (k === 'branco' || k === 'auto')) { luzC = PAIS[cena][0]; bgC = PAIS[cena][1]; baseC = PAIS[cena][2]; }
    else { if (k === 'branco' || k === 'auto') k = 'indigo'; luzC = CORES[k][0]; bgC = CORES[k][2]; baseC = CORES[k][1]; }
    claro = H.classList.contains('gl-papel') || !H.classList.contains('gl');
    var c3 = [1, 3, 5].map(function (i) { return parseInt(luzC.slice(i, i + 2), 16); });
    var lum = function (c) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    /* no tema claro a cor de destaque escurece até ter contraste com o fundo claro (mantém o tom) */
    if (claro) { var n = 0; while (lum(c3) > 0.12 && n++ < 12) c3 = c3.map(function (v) { return Math.round(v * 0.82); }); luzC = '#' + c3.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); baseC = '40,46,64'; }
    rgb = c3.join(',');
    H.style.setProperty('--im-luz-ink', lum(c3) > 0.35 ? '#06070a' : '#ffffff');
    base = baseC; bgc = bgC;
    proprioFundo = H.classList.contains('cn-luz') || !H.classList.contains('gl');
    var R = H.style;
    R.setProperty('--im-luz', luzC);
    R.setProperty('--im-luz-rgb', rgb);
    if (!claro) {
      R.setProperty('--sx-glass', 'color-mix(in srgb, ' + bgC[2] + ' ' + (foto ? 72 : 64) + '%, transparent)');
      R.setProperty('--sx-card', 'color-mix(in srgb, ' + bgC[1] + ' ' + (foto ? 90 : 84) + '%, transparent)');
      R.setProperty('--sx-sheet', 'color-mix(in srgb, ' + bgC[1] + ' 96%, #000)');
    } else { ['--sx-glass', '--sx-card', '--sx-sheet'].forEach(function (v) { R.removeProperty(v); }); }
  }
  function montar() {
    var gl = H.classList.contains('gl'), bg = D.getElementById('glbg');
    var meu = D.getElementById('imFundo');
    if (!gl) {
      /* Clássico: o app antigo não tem camada de fundo; a cena ganha a sua, clara e lisa */
      if (!meu) { meu = D.createElement('div'); meu.id = 'imFundo'; meu.setAttribute('aria-hidden', 'true'); meu.style.cssText = 'position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none'; D.body.insertBefore(meu, D.body.firstChild); }
      bg = meu;
    } else if (meu) meu.remove();
    if (!bg) { if (cv) { cv.remove(); cv = null; } return false; }
    if (!cv) { cv = D.createElement('canvas'); cv.id = 'imCena'; cv.setAttribute('aria-hidden', 'true'); g = cv.getContext('2d'); }
    if (cv.parentNode !== bg || (cv.nextSibling && cv.nextSibling.id !== 'imCorpo')) bg.appendChild(cv);
    return true;
  }
  function tamanho() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    W = w; Hh = h;
  }
  function halo(x, y, r, a) {
    if (claro) a *= 0.5;
    var h = g.createRadialGradient(x, y, 0, x, y, r);
    h.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); h.addColorStop(0.45, 'rgba(' + rgb + ',' + a * 0.27 + ')'); h.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = h; g.fillRect(0, 0, W, Hh);
  }
  var luz = function () { return claro ? 'source-over' : 'lighter'; };
  /* área da cena: o alto da tela, ao lado do título (no celular, um pouco abaixo dele) */
  function area() {
    var m = D.querySelector('.fbp .sx-meio') || D.querySelector('#view .sx-meio, #sxHeroi .sx-meio');
    if (m) {
      var r = m.getBoundingClientRect();
      return { cx: (r.left + r.width / 2) * dpr, cy: (r.top + r.height / 2) * dpr, R: Math.max(30, Math.min(r.height * 0.46, r.width * 0.4)) * dpr, meio: r };
    }
    var larga = innerWidth >= 900, R = Math.min(W * (larga ? 0.12 : 0.24), Hh * (larga ? 0.12 : 0.1));
    return { cx: W * (larga ? 0.79 : 0.74), cy: Hh * (larga ? 0.2 : 0.15), R: R };
  }

  function constel(t, al) {
    var A = area(), cx = A.cx, cy = A.cy, R = A.R * (A.meio ? 1 : 1.25);
    if (cy + R * 1.5 < 0 || cy - R * 1.5 > Hh) return;
    halo(cx, cy, R * 1.9, 0.2 * al);
    g.globalCompositeOperation = luz();
    if (proprioFundo) { g.fillStyle = 'rgb(' + base + ')'; estrelas.forEach(function (s) { g.globalAlpha = (0.05 + s[2] * 0.25 * (0.6 + 0.4 * Math.sin(t + s[2] * 50))) * al; g.fillRect(s[0] * W, s[1] * Hh, dpr, dpr); }); }
    var a = t * 0.12, ca = Math.cos(a), sa = Math.sin(a);
    var Q = nos.map(function (n, i) { var x = n.p[0] * ca + n.p[2] * sa, z = -n.p[0] * sa + n.p[2] * ca; return { x: cx + x * R, y: cy + n.p[1] * R, z: z, n: n, al: i < alertas }; });
    g.strokeStyle = 'rgb(' + rgb + ')'; g.lineWidth = dpr * 0.6;
    for (var i = 0; i < Q.length; i++) for (var j = i + 1; j < Q.length; j++) {
      var d = Math.hypot(Q[i].x - Q[j].x, Q[i].y - Q[j].y);
      if (d < R * 0.62) { g.globalAlpha = 0.4 * (1 - d / (R * 0.62)) * (0.5 + (Q[i].z + Q[j].z + 2) / 8) * al; g.beginPath(); g.moveTo(Q[i].x, Q[i].y); g.lineTo(Q[j].x, Q[j].y); g.stroke(); }
    }
    Q.forEach(function (q) {
      var c = q.al ? '245,183,94' : (claro ? '40,46,64' : '225,232,250'), dd = (q.z + 1) / 2;
      if (q.al) { var rr = 13 * dpr * (1 + 0.35 * Math.sin(t * 3 + q.n.k)), gl = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, rr); gl.addColorStop(0, 'rgba(' + c + ',' + 0.55 * al + ')'); gl.addColorStop(1, 'rgba(' + c + ',0)'); g.globalAlpha = 1; g.fillStyle = gl; g.fillRect(q.x - rr, q.y - rr, rr * 2, rr * 2); }
      g.globalAlpha = (0.5 + dd * 0.5) * al; g.fillStyle = 'rgb(' + c + ')'; g.beginPath(); g.arc(q.x, q.y, (q.al ? 3.5 : 2) * dpr * (0.7 + dd * 0.5), 0, 7); g.fill();
    });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function atleta(t, al) {
    var A = area();
    if (A.meio) {
      if (A.meio.bottom < -200 || A.meio.top > innerHeight + 200) return;
      var esc0 = Math.max(0.9 * dpr, A.meio.height * dpr * 1.05 / 175);
      atletaEm(t, al, A.cx, A.cy, esc0, A.meio); return;
    }
    var topo = 64, base = innerHeight * 0.3;
    try {
      var hb = D.querySelector('header.bar'), sn = D.querySelector('#view .subnav');
      if (hb) topo = hb.getBoundingClientRect().bottom + 8;
      if (sn) { var r = sn.getBoundingClientRect(); base = Math.max(topo + 120, r.top - 6); }
    } catch (e) {}
    var alto = Math.max(base - topo, innerHeight * 0.4) * dpr, esc = Math.max(0.9 * dpr, alto / 180), fy = topo * dpr + 90 * esc, cx = A.cx;
    atletaEm(t, al, cx, fy, esc);
  }
  function atletaEm(t, al, cx, fy, esc, meio) {
    halo(cx, fy - 30 * esc, 130 * esc, 0.3 * al);
    /* em aparelho que aguenta, o corpo anatômico entra no lugar deste boneco (corpo-novo.js) */
    if (meio && window.IM_CORPO) { if (window.SL_CORPO && SL_CORPO.pedir) SL_CORPO.pedir(); var n = IM_CORPO.pinta({ bg: cv.parentNode, antes: cv, meio: meio, al: al, mov: !parado(), claro: claro }); if (n) { temCorpo = true; if (n >= 1) return; al *= 1 - n; } }
    var ang = Math.sin(t * 0.3) * 0.75 + 0.3, ca = Math.cos(ang), sa = Math.sin(ang), scanY = ((t * 30) % 176) - 86;
    g.globalCompositeOperation = luz(); g.fillStyle = 'rgb(' + base + ')';
    var sz = Math.max(0.55 * dpr, esc / 4.2), r0 = 2.6 * sz;
    for (var i = 0; i < NP; i++) {
      var x = PX[i] * ca + PZ[i] * sa, z = -PX[i] * sa + PZ[i] * ca, f = 420 / (420 - z), d = (z + 22) / 44;
      var a = 0.3 + d * 0.55; a = a < 0.15 ? 0.15 : a > 1 ? 1 : a; a *= (0.7 + 0.3 * Math.sin(t * 2.2 + PK[i])) * (claro ? 0.6 : 0.9) * al;
      g.globalAlpha = a; var r = r0 * (0.65 + d * 0.6);
      g.fillRect(cx + x * esc * f - r / 2, fy - PY[i] * esc * f - r / 2, r, r);
    }
    g.fillStyle = 'rgb(' + rgb + ')';
    for (i = 0; i < NP; i += 2) { if (Math.abs(PY[i] - scanY) > 3) continue; x = PX[i] * ca + PZ[i] * sa; z = -PX[i] * sa + PZ[i] * ca; f = 420 / (420 - z); g.globalAlpha = 0.8 * al; g.fillRect(cx + x * esc * f - sz, fy - PY[i] * esc * f - sz, 2 * sz, 2 * sz); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function nucleo(t, al) {
    var A = area(), cx = A.cx, cy = A.cy, esc = A.R / (A.meio ? 100 : 70);
    halo(cx, cy, A.R * 2, 0.26 * al);
    g.globalCompositeOperation = luz();
    var ry = t * 0.25, cr = Math.cos(ry), sr = Math.sin(ry), fill = 0.62;
    for (var pass = 0; pass < 2; pass++) {
      g.fillStyle = pass ? 'rgb(' + rgb + ')' : 'rgb(' + base + ')';
      nucleoP.forEach(function (p) {
        var on = (p[1] + 58) / 116 > 1 - fill; if (on !== !!pass) return;
        var x = p[0] * cr + p[2] * sr, z = -p[0] * sr + p[2] * cr, d = (z + 58) / 116;
        g.globalAlpha = (pass ? (0.18 + d * 0.65) * (0.7 + 0.3 * Math.sin(t * 2 + p[3])) : 0.05 + d * 0.18) * al;
        var r = (2 + d * 1.6) * dpr; g.fillRect(cx + x * esc - r / 2, cy + p[1] * esc - r / 2, r, r);
      });
    }
    for (var k = 0; k < 3; k++) {
      var Rr = (88 + k * 30) * esc, tilt = [0.35, -0.5, 0.15][k];
      for (i = 0; i < 160; i++) { var aa = i / 160 * Math.PI * 2 + t * (0.3 + k * 0.1), xx = Math.cos(aa) * Rr, yy = Math.sin(aa) * Rr * 0.28, y2 = yy + xx * tilt * 0.3; g.globalAlpha = (0.12 + 0.3 * (Math.sin(aa) > 0)) * al; var r2 = 1.6 * dpr; g.fillRect(cx + xx - r2 / 2, cy + y2 - r2 / 2, r2, r2); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  var curva = [83.8, 83.6, 83.1, 83.2, 82.7, 82.5, 82.4, 82, 81.8, 81.7, 81.5, 81.2];
  function trilha(t, al) {
    var A = area(), x0 = A.cx - A.R * 1.6, x1 = A.cx + A.R * 1.4, yT = A.cy - A.R * 0.7, yB = A.cy + A.R * 0.7;
    var px = function (u) { return x0 + u * (x1 - x0); };
    var py = function (u) { var i = Math.min(10.999, u * 11), j = Math.floor(i), f = i - j, s = f * f * (3 - 2 * f), v = curva[j] + (curva[j + 1] - curva[j]) * s; return yB - (84 - v) / 3 * (yB - yT); };
    halo(px(1), py(1), A.R * 2, 0.24 * al);
    g.globalCompositeOperation = luz(); g.fillStyle = 'rgb(' + rgb + ')';
    var k = A.R / 120;
    fluxo.forEach(function (p) { var u = (p[0] + t * p[2]) % 1, c = 1 - Math.abs(p[1]) / 1.5; g.globalAlpha = (0.12 + 0.6 * c) * (0.4 + u * 0.6) * al; var r = (1.6 + c * 1.8) * k * dpr; g.fillRect(px(u) - r / 2, py(u) + p[1] * 26 * k * (1 - u * 0.6) + Math.sin(t * 1.5 + p[3]) * 3 * k - r / 2, r, r); });
    g.fillStyle = claro ? 'rgb(20,24,36)' : '#fff';
    for (var i = 0; i < 12; i++) { var last = i === 11, r = (last ? 4.5 + Math.sin(t * 3) : 2) * k * 1.2 * dpr; g.globalAlpha = (last ? 1 : 0.7) * al; g.beginPath(); g.arc(px(i / 11), py(i / 11), r, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function calmo(t, al) {
    halo(W * 0.75, Hh * 0.18, W * 0.8, 0.2 * al);
    g.globalCompositeOperation = luz(); g.fillStyle = 'rgb(' + rgb + ')';
    poeira.forEach(function (p) { var y = ((p[1] - t * p[2] * 0.05) % 1 + 1) % 1, x = p[0] * W + Math.sin(t * 0.4 + p[3] * 9) * 12 * dpr; g.globalAlpha = (0.15 + 0.35 * p[3]) * al; var r = (1 + p[3] * 2) * dpr; g.fillRect(x, y * Hh, r, r); });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  var DRAW = { const: constel, atleta: atleta, nucleo: nucleo, trilha: trilha, calmo: calmo };

  function quadro() {
    if (!cv || !g) return;
    tamanho();
    var t = parado() ? 6 : (performance.now() - t0) / 1000;
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (proprioFundo) {
      var bg = g.createLinearGradient(0, 0, 0, Hh);
      (claro ? ['#f6f6f3', '#efefeb', '#e7e8e4', '#f4f4f1'] : bgc).forEach(function (c, i) { bg.addColorStop([0, 0.55, 0.8, 1][i], c); });
      g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
    } else g.clearRect(0, 0, W, Hh);
    /* tela cheia (perguntas do feedback): a cena fica inteira e a força da luz acompanha a resposta (window.IM_FORCA, 0 a 1,4) */
    var cheia = typeof window.IM_FORCA === 'number', rol = cheia ? 0 : Math.max(0, window.scrollY || 0), vis = Math.max(0.1, 1 - rol / 600);
    forca += ((cheia ? window.IM_FORCA : 1) - forca) * (parado() ? 1 : 0.07); vis *= forca;
    mix = Math.min(1, mix + 0.06); temCorpo = false;
    var fa = DRAW[atual], fb = ant && DRAW[ant];
    if (fb && fb !== fa && mix < 1) fb(t, (1 - mix) * vis);
    fa(t, (fb && fb !== fa ? mix : 1) * vis);
    if (window.IM_CORPO && !temCorpo) IM_CORPO.esconde();
  }
  var nq = 0, temCorpo = false, forca = 1;
  function laco() {
    raf = 0;
    if (D.hidden || !cv) return;
    if (parado()) { quadro(); return; }
    nq++;
    var rol = typeof window.IM_FORCA === 'number' ? 0 : window.scrollY || 0;
    if (!(rol > 900 && nq % 3)) quadro();
    raf = requestAnimationFrame(laco);
  }
  function ligar() { if (!raf && !D.hidden) raf = requestAnimationFrame(laco); }

  /* qual cena para cada área do app */
  var cenaDa = window.IM_CENA || function () {
    var u = {}; try { u = (typeof UI !== 'undefined' && UI) || window.UI || {}; } catch (e) {}
    if (u.tab === 'alunos' && u.alunoId) { var s = u.sec || ''; return s === 'dieta' ? 'nucleo' : (s === 'registros' || s === 'aval' || s === 'exames') ? 'trilha' : 'atleta'; }
    return { hoje: 'const', alunos: 'const', financeiro: 'trilha', exercicios: 'atleta', alimentos: 'nucleo', modelos: 'atleta', padroes: 'atleta', backup: 'calmo' }[u.tab] || 'calmo';
  };
  function atualizar() {
    tema();
    if (!montar()) return;
    var n = cenaDa();
    var ct = D.getElementById('tabHojeCt'); alertas = Math.min(nos.length, ct ? (parseInt(ct.textContent, 10) || 0) : 0);
    if (n !== atual) { ant = atual; mix = parado() ? 1 : 0; atual = n; }
    if (!H.classList.contains('im')) H.classList.add('im');
    if (!/aluno\.html/.test(location.pathname) && !H.classList.contains('im-painel')) H.classList.add('im-painel');
    if (parado()) quadro(); else ligar();
  }
  window.IM = { atualizar: atualizar };
  var vigia = new MutationObserver(function () { clearTimeout(vigia.t); vigia.t = setTimeout(atualizar, 60); });
  function iniciar() {
    atualizar();
    var view = D.getElementById('view') || D.getElementById('app') || D.body;
    vigia.observe(view, { childList: true });
    var cls = H.className; new MutationObserver(function () { if (H.className === cls) return; cls = H.className; clearTimeout(vigia.t); vigia.t = setTimeout(atualizar, 60); }).observe(H, { attributes: true, attributeFilter: ['class'] });
    var bg = D.getElementById('glbg'); if (bg) new MutationObserver(function (m) { if (m.every(function (r) { return [].every.call(r.addedNodes, function (n) { return /^im(Cena|Corpo)$/.test(n.id); }) && [].every.call(r.removedNodes, function (n) { return /^im(Cena|Corpo)$/.test(n.id); }); })) return; clearTimeout(vigia.t); vigia.t = setTimeout(atualizar, 60); }).observe(bg, { childList: true });
    addEventListener('resize', function () { if (parado()) quadro(); });
    var qr = 0; addEventListener('scroll', function () { if (parado()) { if (!qr) qr = requestAnimationFrame(function () { qr = 0; quadro(); }); return; } ligar(); }, { passive: true });
    D.addEventListener('visibilitychange', function () { if (!D.hidden) { if (parado()) quadro(); else ligar(); } });
    if (reduz.addEventListener) reduz.addEventListener('change', atualizar);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
