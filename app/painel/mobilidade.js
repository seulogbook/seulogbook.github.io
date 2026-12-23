/* Seu Logbook · testes de mobilidade no painel (Avaliação do aluno). Só para planos com treino.
   O profissional pede os testes; o aluno manda as fotos pelo app (ids "mob" + teste + lado), uma de cada vez.
   Aqui: a foto, o transferidor (pontos arrastáveis, com leitura automática opcional), a faixa escolhida pelo profissional,
   a comparação com a foto anterior e o pedido de reteste. Nada de classificação vai para o aluno.
   a.mob = { pedidoEm, ts: [testes pedidos], an: { [idDaFoto]: { p: [[x,y]…], ang, fx } }, notas: { [teste]: texto } } */
(function () {
  'use strict';
  if (typeof cur !== 'function' || typeof openSheet !== 'function') return;
  var D = document;
  var T = [
    { k: 'jp', n: 'Joelho na parede', q: 'Tornozelo', lados: 1, g: 'vert', fx: [40, 30], ref: '40° ou mais, adequado; 30° a 39°, limitado; menos de 30°, muito limitado', pt: ['Tornozelo', 'Joelho'], kp: function (c) { return c === 'e' ? [15, 13] : [16, 14]; }, ini: [[.62, .86], [.8, .58]],
      med: 'Inclinação da perna da frente em relação à vertical', como: 'Ponto 1 no tornozelo do pé da frente, ponto 2 no joelho. Quanto maior o ângulo, mais o joelho avançou com o calcanhar no chão. Confira se o calcanhar não saiu do chão.' },
    { k: 'pe', n: 'Perna estendida para cima', q: 'Posteriores de coxa', lados: 1, g: 'tri', fx: [70, 50], ref: '70° ou mais, adequado; 50° a 69°, limitado; menos de 50°, muito limitado (valores de estudos com o teste passivo; aqui o aluno sobe a perna sozinho, então é uma aproximação)', pt: ['Tornozelo de cima', 'Quadril', 'Tornozelo de baixo'], kp: function (c) { return c === 'e' ? [15, 11, 16] : [16, 12, 15]; }, ini: [[.62, .3], [.5, .8], [.9, .84]],
      med: 'Ângulo entre a perna que sobe e a perna que fica no chão', como: 'Ponto 1 no tornozelo da perna de cima, ponto 2 no quadril, ponto 3 no tornozelo da perna de baixo. Confira se o joelho de cima ficou esticado e se a outra perna não saiu do chão.' },
    { k: 'th', n: 'Teste de Thomas', q: 'Flexores do quadril', lados: 1, g: 'tri', fx: [175, 165], ref: '175° ou mais, adequado; 165° a 174°, limitado; menos de 165°, muito limitado', pt: ['Ombro', 'Quadril', 'Joelho da perna solta'], kp: function (c) { return c === 'e' ? [5, 11, 13] : [6, 12, 14]; }, ini: [[.2, .52], [.6, .56], [.82, .6]],
      med: 'Ângulo entre o tronco e a coxa da perna solta', como: 'Ponto 1 no ombro, ponto 2 no quadril, ponto 3 no joelho da perna solta. Perto de 180° a coxa alinha com o tronco; menos que isso, a coxa ficou acima da linha da cama. Olhe também o joelho da perna solta: se ele estica, o reto femoral pode estar participando.' },
    { k: 'f4', n: 'Figura 4 sentado', q: 'Glúteo e rotadores do quadril', lados: 1, g: 'horiz', pt: ['Tornozelo de cima', 'Joelho de cima'], kp: function (c) { return c === 'e' ? [15, 13] : [16, 14]; }, ini: [[.6, .66], [.28, .64]],
      med: 'Inclinação da canela de cima em relação à horizontal', como: 'Ponto 1 no tornozelo que está por cima, ponto 2 no joelho da mesma perna. Perto de 0° a canela fica deitada; quanto maior o ângulo, mais o joelho ficou alto.' },
    { k: 'bp', n: 'Braços para cima na parede', q: 'Ombro e dorsal', lados: 0, g: 'tri', pt: ['Punho', 'Ombro', 'Quadril'], kp: function () { return [10, 6, 12]; }, ini: [[.3, .08], [.36, .32], [.36, .6]],
      med: 'Ângulo entre o braço e o tronco', como: 'Ponto 1 no punho, ponto 2 no ombro, ponto 3 no quadril. Perto de 180° o braço alinha com o tronco. Confira se a lombar não descolou da parede e se o cotovelo ficou esticado.' },
    { k: 'mc', n: 'Mãos nas costas', q: 'Ombro', lados: 1, g: '', pt: [], como: 'Este teste não tem ângulo: olhe a distância entre as pontas dos dedos das duas mãos e compare os dois lados.' }
  ];
  var FX = [['ok', 'Adequado'], ['lim', 'Limitado'], ['mlim', 'Muito limitado']], FXN = { ok: 'Adequado', lim: 'Limitado', mlim: 'Muito limitado' }, LN = { d: 'Lado direito', e: 'Lado esquerdo', u: '' }, LC = { d: 'D', e: 'E', u: '' };
  var acha = function (k) { return T.filter(function (t) { return t.k === k; })[0]; };
  var cotas = function (t) { return t.lados ? ['d', 'e'] : ['u']; };
  var ehMob = function (f) { return /^mob[a-z0-9]{2}[deu]/.test(String((f && f.id) || '')); };
  var comTreino = function () { try { return !(window.SL_planoEfetivo && SL_planoEfetivo().tipo === 'nutricao'); } catch (e) { return true; } };
  var fotos = function (a) { return (((a.registros || {}).fotos) || []).filter(ehMob); };
  var quando = function (f) { return String(f.em || f.data || ''); };
  /* fotos de um teste e lado, da mais nova para a mais antiga */
  var serie = function (a, k, c) { return fotos(a).filter(function (f) { return f.id.slice(3, 5) === k && f.id.charAt(5) === c; }).sort(function (x, y) { return quando(y).localeCompare(quando(x)); }); };
  var mob = function (a) { a.mob = a.mob || {}; a.mob.an = a.mob.an || {}; a.mob.notas = a.mob.notas || {}; return a.mob; };
  var pedidosDe = function (a) { var ts = (a.mob || {}).ts; return Array.isArray(ts) && ts.length ? T.filter(function (t) { return ts.indexOf(t.k) >= 0; }) : T; };
  var recebidas = function (a) { var p = (a.mob || {}).pedidoEm; if (!p) return []; return fotos(a).filter(function (f) { return quando(f) >= (f.em ? p : p.slice(0, 10)); }).map(function (f) { return f.id.slice(3, 6); }).filter(function (c, i, L) { return L.indexOf(c) === i; }); };
  var faltam = function (a) { var r = recebidas(a), n = 0; pedidosDe(a).forEach(function (t) { cotas(t).forEach(function (c) { if (r.indexOf(t.k + c) < 0) n++; }); }); return n; };
  var pendente = function (a) { return !!((a.mob || {}).pedidoEm) && faltam(a) > 0; };
  var sugere = function (t, ang) { return !t.fx || !isFinite(ang) ? '' : ang >= t.fx[0] ? 'ok' : ang >= t.fx[1] ? 'lim' : 'mlim'; }, ASSIM = 10;
  var grau = function (v) { return (Math.round(v * 10) / 10).toString().replace('.', ',') + '°'; };

  /* ---------- o que vai para a página do aluno ---------- */
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) {
    var r = mp0.apply(this, arguments), por = function (S) { try { if (S && a && a.mob && a.mob.pedidoEm && comTreino()) S.mob = { on: 1, pedido: a.mob.pedidoEm, ts: pedidosDe(a).map(function (t) { return t.k; }), f: recebidas(a) }; } catch (e) {} return S; };
    return r && typeof r.then === 'function' ? r.then(por) : por(r);
  };
  var publicar = function (a) { try { if (a.portal && a.portal.ativo && typeof publicarPortal === 'function') Promise.resolve(publicarPortal(a)).catch(function () {}); } catch (e) {} };

  /* ---------- bloco em Avaliação ---------- */
  function resumoTeste(a, t) {
    var M = mob(a), partes = [], pior = '', falta = 0, tem = 0, ang = [];
    cotas(t).forEach(function (c) { var f = serie(a, t.k, c)[0]; if (!f) return; tem++; var R = M.an[f.id] || {};
      if (R.fx) { if (['ok', 'lim', 'mlim'].indexOf(R.fx) > ['ok', 'lim', 'mlim'].indexOf(pior)) pior = R.fx; } else falta++;
      if (isFinite(R.ang)) { ang.push(R.ang); partes.push((LC[c] ? LC[c] + ' ' : '') + grau(R.ang)); } });
    var dif = ang.length === 2 ? Math.abs(ang[0] - ang[1]) : 0;
    return { tem: tem, pior: pior, falta: falta, txt: partes.join(' · '), dif: dif };
  }
  function blocoHTML(a) {
    if (!comTreino()) return '';
    var F = fotos(a), M = a.mob || {}, pend = pendente(a), ped = pedidosDe(a), r = recebidas(a), tot = ped.reduce(function (s, t) { return s + cotas(t).length; }, 0);
    var linhas = T.map(function (t) { var R = resumoTeste(a, t), f = serie(a, t.k, cotas(t)[0])[0] || serie(a, t.k, 'e')[0];
      if (!R.tem) return '';
      return '<button class="mob-l" type="button" data-act="mobAbrir" data-k="' + t.k + '"><span class="mob-th"><img data-foto="' + esc(f.path) + '" alt=""></span><span class="mob-li"><b>' + esc(t.n) + '</b><span class="note">' + esc(t.q) + ' · ' + dataCheia(f.data) + (R.txt ? ' · ' + esc(R.txt) : '') + '</span>' +
        (R.falta ? '<span class="mob-tag">A classificar</span>' : '<span class="mob-tag ' + R.pior + '">' + FXN[R.pior] + '</span>') + (R.dif > ASSIM ? '<span class="mob-tag lim">Diferença de ' + grau(R.dif) + ' entre os lados</span>' : '') + '</span><span aria-hidden="true">›</span></button>'; }).join('');
    return '<div class="block mob-b"><div class="row-sw" style="margin-bottom:6px"><h3 style="margin:0">Mobilidade e estabilidade</h3>' + (pend ? '<span class="tag">Aguardando ' + (tot - faltam(a)) + ' de ' + tot + ' fotos</span>' : '') + '</div>' +
      (linhas || '<p class="note" style="margin:0 0 10px">Seis testes por foto que o aluno faz em casa, um de cada vez, quando puder: tornozelo, posteriores de coxa, flexores do quadril, glúteo e ombro. Você escolhe quais pedir; a classificação é sua e só aparece aqui.</p>') +
      '<div class="btns" style="margin-top:10px"><button class="btn ' + (F.length || pend ? 'btn-line' : 'btn-ink') + '" type="button" data-act="mobPedir">' + (pend ? 'Mudar o pedido' : F.length ? 'Pedir de novo' : 'Pedir os testes') + '</button>' + (M.pedidoEm && pend ? '<button class="btn btn-line" type="button" data-act="mobCancelar">Cancelar o pedido</button>' : '') + '</div></div>';
  }
  var pa0 = window.paneAval;
  if (typeof pa0 === 'function') window.paneAval = function (p, a) {
    pa0.apply(this, arguments);
    try { var h = blocoHTML(a); if (h) { var pst = p.querySelector('.pst-b'); if (pst) pst.insertAdjacentHTML('afterend', h); else p.insertAdjacentHTML('afterbegin', h); if (typeof carregarFotos === 'function') carregarFotos(p.querySelector('.mob-b')); } } catch (e) { console.error('mobilidade', e); }
  };

  /* ---------- pedir ---------- */
  ACT.mobPedir = function (el) {
    var a = cur(); if (!a) return; var so = el && el.dataset.k, at = pedidosDe(a).map(function (t) { return t.k; }), pend = pendente(a);
    openSheet({ title: 'Pedir testes de mobilidade',
      body: '<p class="note" style="margin:0 0 10px">O aluno vê o pedido no app, com o passo a passo de cada teste. Ele faz um de cada vez, quando puder: nada fica travado enquanto isso.</p>' +
        T.map(function (t) { var on = so ? t.k === so : (pend ? at.indexOf(t.k) >= 0 : true); return '<label class="mob-ck"><input type="checkbox" value="' + t.k + '"' + (on ? ' checked' : '') + '><span><b>' + esc(t.n) + '</b><small>' + esc(t.q) + (t.lados ? ' · 2 fotos' : ' · 1 foto') + '</small></span></label>'; }).join('') +
        (a.portal && a.portal.ativo ? '' : '<p class="note" style="margin:10px 0 0">O app deste aluno ainda não está ativo: o pedido fica salvo e aparece quando você ativar.</p>'),
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="mobOk">Pedir</button>',
      onMount: function (sh) { sh.querySelector('#mobOk').onclick = function () {
        var ts = [].slice.call(sh.querySelectorAll('.mob-ck input:checked')).map(function (i) { return i.value; }); if (!ts.length) { toast('Marque pelo menos um teste'); return; }
        var M = mob(a); M.pedidoEm = nowISO(); M.ts = ts; touch(a); publicar(a); ACT.closeSheet(); if (UI.sec === 'aval') renderPane();
        toast(a.portal && a.portal.ativo ? 'Pedido feito: o aluno vê no app' : 'Pedido salvo: aparece quando o app do aluno estiver ativo'); }; } });
  };
  ACT.mobCancelar = function () { var a = cur(); if (!a || !a.mob) return; delete a.mob.pedidoEm; delete a.mob.ts; touch(a); publicar(a); renderPane(); toast('Pedido cancelado'); };

  /* ---------- transferidor ---------- */
  var angulo = function (g, P, w, h) {
    var X = function (i) { return P[i][0] * w; }, Y = function (i) { return P[i][1] * h; };
    if (g === 'tri') { var a1 = Math.atan2(Y(0) - Y(1), X(0) - X(1)), a2 = Math.atan2(Y(2) - Y(1), X(2) - X(1)), d = Math.abs(a1 - a2) * 180 / Math.PI; return d > 180 ? 360 - d : d; }
    var dx = Math.abs(X(1) - X(0)), dy = Math.abs(Y(1) - Y(0)); if (!dx && !dy) return NaN;
    return (g === 'vert' ? Math.atan2(dx, dy) : Math.atan2(dy, dx)) * 180 / Math.PI;
  };
  function transferidor(cv, img, t, R, mudou) {
    var g = cv.getContext('2d'), W = 0, H = 0, pega = -1, cor = getComputedStyle(D.documentElement).getPropertyValue('--accent').trim() || '#8fa6ff';
    var medir = function () { var cx = (cv.parentNode.clientWidth || 320), w = Math.max(160, Math.min(cx, Math.round(window.innerHeight * .6 * img.naturalWidth / img.naturalHeight))); cv.style.width = w + 'px'; W = w; H = Math.round(w * img.naturalHeight / img.naturalWidth); var r = Math.min(2, window.devicePixelRatio || 1); cv.width = W * r; cv.height = H * r; cv.style.height = H + 'px'; g.setTransform(r, 0, 0, r, 0, 0); };
    var pintar = function () {
      g.clearRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H); if (!t.g || !R.p) return;
      var P = R.p.map(function (p) { return [p[0] * W, p[1] * H]; }), v = t.g === 'tri' ? 1 : 0;
      g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = cor; g.beginPath();
      if (t.g === 'tri') { g.moveTo(P[0][0], P[0][1]); g.lineTo(P[1][0], P[1][1]); g.lineTo(P[2][0], P[2][1]); } else { g.moveTo(P[0][0], P[0][1]); g.lineTo(P[1][0], P[1][1]); }
      g.stroke();
      if (t.g !== 'tri') { g.setLineDash([6, 6]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.85)'; g.beginPath(); if (t.g === 'vert') { g.moveTo(P[0][0], P[0][1]); g.lineTo(P[0][0], Math.max(8, P[0][1] - H * .34)); } else { g.moveTo(P[0][0], P[0][1]); g.lineTo(P[0][0] + (P[1][0] >= P[0][0] ? 1 : -1) * W * .34, P[0][1]); } g.stroke(); g.setLineDash([]); }
      P.forEach(function (p, i) { g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.fillStyle = i === v ? '#fff' : cor; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke(); g.fillStyle = i === v ? '#000' : '#fff'; g.font = '700 10px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), p[0], p[1] + .5); });
    };
    var onde = function (e) { var b = cv.getBoundingClientRect(); return [(e.clientX - b.left), (e.clientY - b.top)]; };
    cv.addEventListener('pointerdown', function (e) { if (!t.g || !R.p) return; var q = onde(e), m = 34, k = -1; R.p.forEach(function (p, i) { var d = Math.hypot(p[0] * W - q[0], p[1] * H - q[1]); if (d < m) { m = d; k = i; } }); if (k < 0) return; pega = k; try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    cv.addEventListener('pointermove', function (e) { if (pega < 0) return; var q = onde(e); R.p[pega] = [Math.min(1, Math.max(0, q[0] / W)), Math.min(1, Math.max(0, q[1] / H))]; R.ang = Math.round(angulo(t.g, R.p, W, H) * 10) / 10; pintar(); mudou(false); e.preventDefault(); });
    var solta = function () { if (pega < 0) return; pega = -1; mudou(true); };
    /* no celular, o dedo na foto rola a página; só segura a rolagem quando pegou um ponto */
    cv.addEventListener('touchstart', function (e) { if (!t.g || !R.p || !e.touches[0]) return; var b = cv.getBoundingClientRect(), x = e.touches[0].clientX - b.left, y = e.touches[0].clientY - b.top; if (R.p.some(function (p) { return Math.hypot(p[0] * W - x, p[1] * H - y) < 34; })) e.preventDefault(); }, { passive: false });
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    medir(); pintar();
    return { pintar: function () { medir(); pintar(); }, calc: function () { if (t.g && R.p) R.ang = Math.round(angulo(t.g, R.p, W, H) * 10) / 10; } };
  }
  var pstScript = function () { return window.Postura ? Promise.resolve() : new Promise(function (ok, no) { var s = D.createElement('script'); s.src = 'postura/postura.js?v=1'; s.onload = ok; s.onerror = function () { no(new Error('script')); }; D.head.appendChild(s); }); };

  /* ---------- um teste ---------- */
  ACT.mobAbrir = function (el) {
    var a = cur(), t = acha(el.dataset.k); if (!a || !t) return; var M = mob(a), CS = cotas(t).filter(function (c) { return serie(a, t.k, c).length; });
    var parte = function (c) { var S = serie(a, t.k, c), f = S[0], ant = S.filter(function (x) { return x.data !== f.data; })[0], R = M.an[f.id] = M.an[f.id] || {}, RA = ant ? (M.an[ant.id] || {}) : null;
      return '<div class="mob-v" data-c="' + c + '">' + (LN[c] ? '<h3>' + LN[c] + '</h3>' : '') + '<p class="note" style="margin:0 0 6px">Foto de ' + dataCheia(f.data) + '</p>' +
        '<div class="mob-cv"><canvas aria-label="Foto do teste com os pontos de medida"></canvas><span class="mob-ld">Carregando…</span></div>' +
        (t.g ? '<div class="mob-ang"><span><b class="mob-n">' + (isFinite(R.ang) ? grau(R.ang) : 'Sem medida') + '</b><small>' + esc(t.med) + '</small></span><button class="btn btn-line sm" type="button" data-auto="' + c + '">Achar os pontos</button></div>' : '') +
        (t.fx ? '<p class="note mob-sg" style="margin:8px 0 0"></p>' : '') + '<div class="opts mob-fx" role="group" aria-label="Classificação">' + FX.map(function (x) { return '<button class="opt sm' + (R.fx === x[0] ? ' on' : '') + '" type="button" data-fx="' + x[0] + '" aria-pressed="' + (R.fx === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        (ant ? '<div class="mob-ant"><span class="mob-th"><img data-foto="' + esc(ant.path) + '" alt="Foto anterior"></span><span><b>Antes · ' + dataCheia(ant.data) + '</b><small>' + (isFinite(RA.ang) ? grau(RA.ang) : 'sem medida') + (RA.fx ? ' · ' + FXN[RA.fx] : '') + (isFinite(RA.ang) && isFinite(R.ang) ? ' · mudou <span class="mob-dif">' + ((R.ang - RA.ang) > 0 ? '+' : '') + grau(R.ang - RA.ang) + '</span>' : '') + '</small></span></div>' : '') + '</div>'; };
    openSheet({ title: t.n, tall: true,
      body: '<p class="note" style="margin:0 0 10px">' + esc(primeiroNome(a.dados.nome)) + ' · ' + esc(t.q) + '</p>' + CS.map(parte).join('') + '<p class="mob-dif2" id="mobDif" hidden></p>' +
        (t.ref ? '<p class="note"><b>Referência usada na sugestão:</b> ' + esc(t.ref) + '. Vale para adultos; ajuste pelo que você vê na foto.</p>' : '') +
        '<p class="note">' + esc(t.como) + (t.g ? ' <b>Arraste os pontos</b> para o lugar certo: a medida é refeita na hora. "Achar os pontos" tenta ler o corpo sozinho (neste aparelho, a foto não sai daqui) e costuma errar com a pessoa deitada: confira sempre.' : '') + ' A classificação é sua; o aluno não vê.</p>' +
        '<label class="campo" style="margin:0">Anotação deste teste<textarea id="mobNota" rows="3" placeholder="ex: Tornozelo direito mais limitado. Incluir mobilidade de tornozelo no aquecimento e reavaliar em 4 semanas.">' + esc(M.notas[t.k] || '') + '</textarea></label>',
      foot: '<button class="btn btn-line" type="button" id="mobRe">Pedir reteste</button><button class="btn btn-ink" type="button" data-act="closeSheet">Fechar</button>',
      onClose: function () { var n = D.getElementById('mobNota'); if (n && n.value !== (M.notas[t.k] || '')) { M.notas[t.k] = n.value; touch(a); } if (UI.sec === 'aval') renderPane(); },
      onMount: function (sh) {
        if (typeof carregarFotos === 'function') carregarFotos(sh);
        sh.querySelector('#mobRe').onclick = function () { ACT.closeSheet(); ACT.mobPedir({ dataset: { k: t.k } }); };
        CS.forEach(function (c) {
          var box = sh.querySelector('.mob-v[data-c="' + c + '"]'), f = serie(a, t.k, c)[0], R = M.an[f.id], cv = box.querySelector('canvas'), ld = box.querySelector('.mob-ld'), num = box.querySelector('.mob-n'), tr = null, img = new Image();
          var sg = box.querySelector('.mob-sg'), chips = function () { box.querySelectorAll('[data-fx]').forEach(function (o) { var on = o.dataset.fx === R.fx; o.classList.toggle('on', on); o.setAttribute('aria-pressed', on); }); if (sg) { var s = sugere(t, R.ang); sg.textContent = !s ? 'Meça o ângulo para o app sugerir a faixa.' : R.man && R.fx && R.fx !== s ? 'Faixa escolhida por você. Pela medida, a sugestão seria ' + FXN[s].toLowerCase() + '.' : 'Faixa sugerida pela medida: ' + FXN[s].toLowerCase() + '. Toque em outra para trocar.'; } };
          var difLados = function () { var el = sh.querySelector('#mobDif'); if (!el) return; var A = CS.map(function (q) { return (M.an[serie(a, t.k, q)[0].id] || {}).ang; }).filter(isFinite); var d = A.length === 2 ? Math.abs(A[0] - A[1]) : 0; el.hidden = !(d >= 1); el.className = 'mob-dif2' + (d > ASSIM ? ' forte' : ''); el.textContent = 'Diferença entre os lados: ' + grau(d) + (d > ASSIM ? '. Acima de ' + ASSIM + '° merece atenção.' : '.'); };
          var mudou = function (grava) { if (num) num.textContent = isFinite(R.ang) ? grau(R.ang) : 'Sem medida'; if (!R.man) R.fx = sugere(t, R.ang) || R.fx || ''; chips(); difLados(); if (grava) { R.em = nowISO(); touch(a); } };
          box.querySelectorAll('[data-fx]').forEach(function (b) { b.onclick = function () { if (R.fx === b.dataset.fx && R.man) { R.man = 0; R.fx = sugere(t, R.ang); } else { R.fx = b.dataset.fx; R.man = 1; } chips(); R.em = nowISO(); touch(a); }; });
          if (R.fx && !R.man && sugere(t, R.ang) && R.fx !== sugere(t, R.ang)) R.man = 1; /* classificada à mão antes de existir a sugestão */
          chips(); difLados();
          img.onload = function () { ld.remove(); if (t.g && !R.p) R.p = t.ini.map(function (p) { return p.slice(); }); tr = transferidor(cv, img, t, R, mudou); };
          img.onerror = function () { ld.textContent = 'Não consegui abrir a foto. Confira a internet e abra de novo.'; };
          Promise.resolve(fotoURL(f.path)).then(function (u) { img.src = u; }, function () { img.onerror(); });
          var bt = box.querySelector('[data-auto]');
          if (bt) bt.onclick = function () { if (!tr || bt.disabled) return; bt.disabled = true; var t0 = bt.textContent; bt.textContent = 'Lendo…';
            pstScript().then(function () { return Postura.detectar(img, 'lado'); }).then(function (kp) {
              var I = t.kp(c), ok = I.every(function (i) { return kp[i] && kp[i].s >= .3; });
              if (!ok) { toast('Não achei os pontos nesta foto. Arraste os pontos para o lugar.'); return; }
              R.p = I.map(function (i) { return [kp[i].x / img.naturalWidth, kp[i].y / img.naturalHeight]; }); tr.calc(); tr.pintar(); mudou(true); toast('Pontos achados: confira e arraste se precisar');
            }).catch(function () { toast('A leitura automática não abriu. Arraste os pontos para o lugar.'); }).then(function () { bt.disabled = false; bt.textContent = t0; }); };
        });
      } });
  };

  var st = D.createElement('style');
  st.textContent = [
    '.mob-b .mob-l{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:10px 0;border:0;border-top:1px solid var(--rule-soft,var(--rule));border-radius:0;background:none;color:inherit;font:inherit;cursor:pointer;min-height:64px}',
    '.mob-th{flex:0 0 46px;width:46px;height:62px;border-radius:9px;overflow:hidden;background:#000;display:block}.mob-th img{width:100%;height:100%;object-fit:cover;display:block}',
    '.mob-li{flex:1;min-width:0;display:grid;gap:2px}.mob-li b{font-weight:600}',
    '.mob-tag{font-size:12px;font-weight:600;color:var(--ink-2)}.mob-tag.ok{color:var(--up)}.mob-tag.lim{color:var(--warn,#c98a1a)}.mob-tag.mlim{color:var(--down)}',
    '.mob-ck{display:flex;gap:12px;align-items:center;padding:11px 0;border-top:1px solid var(--rule-soft,var(--rule));min-height:48px;cursor:pointer}.mob-ck input{width:22px;height:22px;flex:none;accent-color:var(--accent,var(--ink))}.mob-ck b{display:block;font-weight:600}.mob-ck small{color:var(--ink-2);font-size:13px}',
    '.mob-v{margin:0 0 16px}.mob-v h3{margin:0 0 2px}',
    '.mob-cv{position:relative;border-radius:14px;overflow:hidden;background:#000;min-height:120px}.mob-cv canvas{display:block;margin:0 auto;max-width:100%;cursor:grab}',
    '.mob-ld{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:13px;padding:12px;text-align:center}',
    '.mob-ang{display:flex;gap:12px;align-items:center;justify-content:space-between;margin:10px 0 0}.mob-ang b{display:block;font-size:24px;font-weight:300;letter-spacing:-.02em;line-height:1.15}.mob-ang small{color:var(--ink-2);font-size:12.5px;display:block}',
    '.mob-fx{margin:8px 0 0}','.mob-dif2{margin:0 0 12px;padding:10px 12px;border-radius:12px;box-shadow:inset 0 0 0 1px var(--rule-soft,var(--rule));font-size:14px;font-weight:600}.mob-dif2.forte{color:var(--warn,#c98a1a)}','.mob-li .mob-tag+.mob-tag{margin-top:0}',
    '.mob-ant{display:flex;gap:12px;align-items:center;margin:10px 0 0;padding:10px 0 0;border-top:1px solid var(--rule-soft,var(--rule))}.mob-ant b{display:block;font-weight:600;font-size:14px}.mob-ant small{color:var(--ink-2);font-size:13px}.mob-dif{font-weight:600;color:var(--ink)}'
  ].join('');
  D.head.appendChild(st);
  window.SL_mob = { T: T, ehMob: ehMob, pendente: pendente, bloco: blocoHTML };
})();
