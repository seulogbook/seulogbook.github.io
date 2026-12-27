/* Seu Logbook · cena e cor das páginas fora do painel (entrar, conta e administração).
   A cor é a mesma que a pessoa escolheu no painel. O desenho para em segundo plano e com "menos movimento".
   <div data-orbe></div> recebe uma esfera de pontos; SL_ORBE([1, .5, .2]) acende um ponto para cada valor (o brilho é o valor). */
(function () {
  'use strict';
  var D = document, H = D.documentElement, COR = { verde: ['#c7ff3d', '#040806', '#08110c'], indigo: ['#8fa6ff', '#03050a', '#070b16'], ambar: ['#ffb08a', '#0e0707', '#180c0b'], gelo: ['#cfe5ff', '#080b11', '#0f141c'], turquesa: ['#7fe6dc', '#04100f', '#081a1a'], grafite: ['#d3d7df', '#060607', '#0d0e10'], rose: ['#f6bccd', '#0a0609', '#140c11'], rubi: ['#ff7a8c', '#080305', '#12060a'], ouro: ['#e8c47c', '#070503', '#0e0a05'], prata: ['#e1e6ef', '#0a0c10', '#12151b'], onix: ['#e8eaef', '#000', '#040405'] };
  var k = ''; try { k = (JSON.parse(localStorage.getItem('anab.gl') || '{}') || {}).k; } catch (e) {} var C = COR[k] || COR.indigo;
  var rgb = [1, 3, 5].map(function (i) { return parseInt(C[0].slice(i, i + 2), 16); }).join(',');
  H.style.setProperty('--luz', C[0]); H.style.setProperty('--luz-rgb', rgb); H.style.setProperty('--fundo', C[1]);
  var reduz = matchMedia('(prefers-reduced-motion: reduce)'), rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(11);

  function cena(cv) {
    var g = cv.getContext('2d', { alpha: false }), W, A, dpr, P = [], raf = 0;
    function tam() { dpr = Math.min(devicePixelRatio || 1, 1.5); W = cv.width = innerWidth * dpr; A = cv.height = innerHeight * dpr; P = []; for (var i = 0; i < Math.min(150, W * A / 13000); i++) P.push([rnd(), rnd(), rnd() * .3 + .1, rnd()]); }
    function quadro(t) {
      var b = g.createLinearGradient(0, 0, 0, A); b.addColorStop(0, C[1]); b.addColorStop(.6, C[2]); b.addColorStop(1, C[1]); g.fillStyle = b; g.fillRect(0, 0, W, A);
      var h = g.createRadialGradient(W * .72, A * .12, 0, W * .72, A * .12, Math.max(W, A) * .6); h.addColorStop(0, 'rgba(' + rgb + ',.16)'); h.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = h; g.fillRect(0, 0, W, A);
      g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgb(' + rgb + ')'; P.forEach(function (p) { var y = ((p[1] - t * p[2] * .00004) % 1 + 1) % 1, r = (.6 + p[3] * 1.3) * dpr; g.globalAlpha = .1 + .32 * p[3]; g.fillRect(p[0] * W, y * A, r, r); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    function roda(t) { quadro(t); raf = requestAnimationFrame(roda); } function liga() { cancelAnimationFrame(raf); if (reduz.matches || D.hidden) quadro(0); else raf = requestAnimationFrame(roda); }
    addEventListener('resize', function () { tam(); if (reduz.matches) quadro(0); }); D.addEventListener('visibilitychange', liga); tam(); liga();
  }

  var B = [], F = []; (function () { for (var i = 0; i < 720; i++) { var u = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - u * u); B.push([r * Math.cos(a), u, r * Math.sin(a), rnd()]); } })();
  var acesos = [], orbes = [];
  function orbe(box) {
    var cv = D.createElement('canvas'), g = cv.getContext('2d'), W = 0, A = 0, dpr = 1, raf = 0, ult = 0; cv.setAttribute('aria-hidden', 'true'); box.appendChild(cv);
    function tam() { dpr = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; A = box.clientHeight; cv.width = W * dpr; cv.height = A * dpr; }
    function quadro(t) {
      if (!W || !A) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, A); var cx = W / 2, cy = A / 2, R = Math.min(W * .3, A * .36), w = t * .00013, c = Math.cos(w), s = Math.sin(w), ti = -.32, ct = Math.cos(ti), st = Math.sin(ti);
      var pr = function (p, k) { var x = p[0] * c + p[2] * s, z = -p[0] * s + p[2] * c, y = p[1] * ct - z * st, z2 = p[1] * st + z * ct, f = 1 / (1 - z2 * .22); return [cx + x * R * k * f, cy + y * R * k * f, z2]; };
      var h = g.createRadialGradient(cx, cy, R * .1, cx, cy, Math.min(A, W) * .5); h.addColorStop(0, 'rgba(' + rgb + ',.2)'); h.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = h; g.fillRect(0, 0, W, A);
      g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgb(' + rgb + ')';
      B.forEach(function (p) { var q = pr(p, 1), l = (q[2] + 1) / 2, z = .7 + l * 1.1; g.globalAlpha = (acesos.length ? .5 : .85) * (.1 + l * l * (.35 + .45 * p[3])); g.fillRect(q[0], q[1], z, z); });
      [[1.62, .34, -.16], [2.05, .42, -.1]].forEach(function (o, n) { g.globalAlpha = .28 - n * .1; for (var i = 0; i < 150; i++) { var a = i / 150 * 6.2832 + w * (n ? -.5 : .8), x = Math.cos(a) * R * o[0], y = Math.sin(a) * R * o[1]; if (Math.sin(a) < 0 && Math.hypot(x, y) < R) continue; g.fillRect(cx + x * Math.cos(o[2]) - y * Math.sin(o[2]), cy + x * Math.sin(o[2]) + y * Math.cos(o[2]), 1.1, 1.1); } });
      acesos.forEach(function (v, i) { var q = pr(F[i], 1.02), l = (q[2] + 1.3) / 2.3, r = 1.5 + v * 2.1, bl = r * (3 + v * 5); g.globalAlpha = Math.max(.12, l) * (.25 + v * .6); var h = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], bl); h.addColorStop(0, 'rgba(' + rgb + ',.9)'); h.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = h; g.fillRect(q[0] - bl, q[1] - bl, bl * 2, bl * 2); g.globalAlpha = Math.max(.25, l) * (.35 + v * .65); g.fillStyle = v > .6 ? '#fff' : 'rgb(' + rgb + ')'; g.beginPath(); g.arc(q[0], q[1], r * (.7 + l * .4), 0, 6.2832); g.fill(); });
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    function roda(t) { raf = requestAnimationFrame(roda); if (t - ult < 30) return; ult = t; var r = box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !r.width) return; if (box.clientWidth !== W) tam(); quadro(t); }
    function liga() { cancelAnimationFrame(raf); if (reduz.matches || D.hidden) { tam(); quadro(5200); } else raf = requestAnimationFrame(roda); }
    if (window.ResizeObserver) new ResizeObserver(function () { tam(); quadro(reduz.matches ? 5200 : performance.now()); }).observe(box); D.addEventListener('visibilitychange', liga); tam(); liga(); orbes.push(liga);
  }
  window.SL_ORBE = function (L) { acesos = (L || []).slice(0, 220); F = acesos.map(function (v, i) { var y = 1 - (i + .5) / acesos.length * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y * .92, r * Math.sin(a)]; }); orbes.forEach(function (f) { f(); }); };
  var cv = D.getElementById('cena'); if (cv) cena(cv); [].forEach.call(D.querySelectorAll('[data-orbe]'), orbe);
})();
