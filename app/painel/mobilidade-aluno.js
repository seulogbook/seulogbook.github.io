/* Seu Logbook · testes de mobilidade no app do aluno (pedidos pelo profissional em Avaliação).
   Seis testes por foto, um de cada vez, na ordem e no dia que o aluno quiser: nada aqui trava o resto do app.
   Cada foto sobe pelo mesmo caminho das fotos de progresso (ação "foto"), com o id começando por "mob" + teste + lado.
   SNAP.mob = { on: 1, pedido } vem do painel; o que já foi enviado fica em LS "mob.f" (por pedido). */
(function () {
  'use strict';
  if (typeof SNAP === 'undefined' || typeof LS === 'undefined' || typeof reduzirFoto !== 'function') return;
  var D = document, $ = function (id) { return D.getElementById(id); };
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var I = 'var(--sx-ink,var(--ink))', A = 'var(--accent,#8fa6ff)', G = 'var(--sx-edge,var(--rule))', M = 'var(--sx-mut,var(--ink-2))';
  var fig = function (vb, corpo, pontos) { return '<svg viewBox="' + vb + '" aria-hidden="true"><g fill="none" stroke="' + I + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">' + corpo + '</g><g fill="' + A + '">' + (pontos || []).map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5"/>'; }).join('') + '</g></svg>'; };
  var chao = '<line x1="46" y1="234" x2="268" y2="234" stroke="' + G + '" stroke-width="2"/>', parede = function (x) { return '<line x1="' + x + '" y1="-6" x2="' + x + '" y2="234" stroke="' + M + '" stroke-width="4"/>'; };
  var TESTES = [
    { k: 'jp', l: 'o pé <b>%s</b> é o da frente, perto da parede', n: 'Joelho na parede', q: 'Tornozelo', pos: 'lado', lados: 1,
      f: fig('40 0 250 250', chao + parede(254) + '<circle cx="186" cy="34" r="14"/><path d="M184 50 L176 122"/><path d="M183 66 L220 84 L250 78"/><path d="M176 122 L248 150 L195 222 L228 228"/><path d="M176 122 L124 176 L84 222 L66 228"/>', [[195, 222], [248, 150], [176, 122]]),
      p: ['Descalço, pé a um palmo da parede, apontando para a frente.', 'Leve o joelho até encostar na parede, <b>sem tirar o calcanhar do chão</b>.', 'Conseguiu? Afaste o pé mais um pouco e repita, até o limite. Tire a foto nessa posição.'],
      c: 'no chão ou num banquinho, <b>de lado</b> para você, a dois passos.', e: 'Calcanhar no chão e joelho encostado na parede' },
    { k: 'pe', l: 'a perna <b>%s</b> é a que sobe', n: 'Perna estendida para cima', q: 'Posteriores de coxa', pos: 'lado', lados: 1,
      f: fig('40 0 250 250', chao + '<circle cx="70" cy="214" r="13"/><path d="M88 218 L160 220"/><path d="M92 220 L140 228"/><path d="M160 220 L215 222 L266 224"/><path d="M160 220 L178 152 L196 84"/>', [[160, 220], [196, 84], [266, 224]]),
      p: ['Deite de costas no chão, pernas esticadas e braços ao lado do corpo.', 'Suba <b>uma perna reta</b>, sem dobrar o joelho, até onde for sem dor.', 'A outra perna fica esticada no chão e a lombar não descola. Tire a foto no ponto mais alto.'],
      c: 'no chão, <b>de lado</b> para você, na altura do quadril, a dois passos.', e: 'Joelho da perna de cima esticado e a outra perna no chão' },
    { k: 'th', l: 'a perna <b>%s</b> é a que fica solta para fora da cama; a outra você abraça', n: 'Teste de Thomas', q: 'Flexores do quadril', pos: 'lado', lados: 1,
      f: fig('30 0 250 250', '<path d="M36 152 L172 152 L172 234" stroke="' + M + '" stroke-width="4"/>' + '<circle cx="58" cy="134" r="13"/><path d="M76 138 L166 142"/><path d="M80 138 L138 100"/><path d="M166 142 L150 88 L186 98"/><path d="M166 142 L232 152 L238 218"/>', [[166, 142], [232, 152], [238, 218]]),
      p: ['Sente na beira da cama e deite de costas, com o quadril bem na borda.', 'Abrace <b>um joelho</b> contra o peito e segure.', 'Solte a outra perna, relaxada, para fora da cama. Tire a foto assim.'],
      c: 'numa cadeira, <b>de lado</b> para a cama, na altura do colchão, a dois passos.', e: 'Quadril na borda da cama e a perna solta bem relaxada' },
    { k: 'f4', l: 'o tornozelo <b>%s</b> é o que vai por cima', n: 'Figura 4 sentado', q: 'Glúteo e rotadores do quadril', pos: 'frente', lados: 1,
      f: fig('30 0 250 250', chao + '<path d="M96 150 L204 150" stroke="' + M + '" stroke-width="4"/>' + '<circle cx="150" cy="40" r="14"/><path d="M124 72 L176 72"/><path d="M150 56 L150 148"/><path d="M124 72 L112 120 L128 150"/><path d="M176 72 L188 120 L172 150"/><path d="M168 150 L176 172 L176 232"/><path d="M132 150 L86 166 L172 170"/>', [[86, 166], [172, 170]]),
      p: ['Sente numa cadeira, coluna reta, pés no chão.', 'Apoie <b>um tornozelo sobre o joelho</b> da outra perna, formando um 4.', 'Deixe o joelho de cima cair para o lado, relaxado, sem empurrar. Tire a foto de frente.'],
      c: 'apoiado <b>de frente</b> para você, na altura do joelho, a dois passos.', e: 'Coluna reta e o joelho de cima solto, sem empurrar' },
    { k: 'bp', n: 'Braços para cima na parede', q: 'Ombro e dorsal', pos: 'lado', lados: 0,
      f: fig('30 -22 250 262', chao + parede(72) + '<circle cx="110" cy="54" r="14"/><path d="M94 72 L92 144"/><path d="M92 76 L88 34 L84 -4"/><path d="M92 144 L96 190 L92 230 L122 232"/>', [[92, 76], [84, -4], [92, 144]]),
      p: ['Fique em pé com as costas, o quadril e a cabeça encostados na parede. Pés a um palmo dela.', 'Suba os <b>dois braços esticados</b> pela frente, tentando encostar as mãos na parede acima da cabeça.', 'Não deixe a lombar descolar da parede. Tire a foto no ponto mais alto.'],
      c: 'apoiado <b>de lado</b> para você, na altura do peito, a dois passos e meio.', e: 'Cotovelos esticados e lombar perto da parede' },
    { k: 'mc', l: 'a mão <b>%s</b> é a que vai por cima do ombro', n: 'Mãos nas costas', q: 'Ombro', pos: 'costas', lados: 1,
      f: fig('30 0 250 250', chao + '<circle cx="150" cy="40" r="14"/><path d="M118 72 L182 72"/><path d="M150 56 L150 158"/><path d="M128 160 L172 160"/><path d="M134 160 L132 232"/><path d="M166 160 L168 232"/><path d="M182 72 L198 28 L162 84"/><path d="M118 72 L102 128 L148 110"/>', [[162, 84], [148, 110]]),
      p: ['Em pé, de costas para o celular.', 'Leve <b>uma mão por cima do ombro</b> e a outra por baixo, pelas costas, tentando encostar os dedos.', 'Sem forçar e sem entortar o tronco. Tire a foto de costas. Depois troque os braços.'],
      c: 'apoiado atrás de você, na altura dos ombros, a dois passos.', e: 'Tronco reto e as duas mãos aparecendo na foto' }
  ];
  var LADO = { d: 'direito', e: 'esquerdo', u: '' }, TODOS = TESTES;
  var pedidos = function () { var ts = SNAP && SNAP.mob && SNAP.mob.ts; TESTES = Array.isArray(ts) && ts.length ? TODOS.filter(function (t) { return ts.indexOf(t.k) >= 0; }) : TODOS; return TESTES; };
  var ped = function () { return (SNAP && SNAP.mob && SNAP.mob.on && SNAP.mob.pedido) || ''; };
  var feitos = function () { var f = LS.get('mob.f', {}) || {}, l = {}, k; if (f.p === ped()) for (k in (f.l || {})) l[k] = f.l[k]; ((SNAP && SNAP.mob && SNAP.mob.f) || []).forEach(function (c) { if (!l[c]) l[c] = 1; }); return l; };
  var marca = function (c) { var f = LS.get('mob.f', {}) || {}, l = f.p === ped() ? (f.l || {}) : {}; l[c] = hojeISO(); LS.set('mob.f', { p: ped(), l: l }); };
  var cotas = function (t) { return t.lados ? ['d', 'e'] : ['u']; };
  var nTotal = function () { return pedidos().reduce(function (s, t) { return s + cotas(t).length; }, 0); };
  var nFeitas = function () { var l = feitos(); return TESTES.reduce(function (s, t) { return s + cotas(t).filter(function (c) { return l[t.k + c]; }).length; }, 0); };
  var pronto = function (t) { var l = feitos(); return cotas(t).every(function (c) { return l[t.k + c]; }); };
  var marcaNome = function () { return String((SNAP && SNAP.marca) || 'a sua equipe'); }, Mai = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
  var QT = ['', 'um teste rápido', 'dois testes rápidos', 'três testes rápidos', 'quatro testes rápidos', 'cinco testes rápidos', 'seis testes rápidos'];

  /* cartão de entrada no topo do app: some quando tudo foi enviado */
  function cartao() {
    var b = $('mobAv'); if (!b) { var p = $('pstAv'); if (!p) return; p.insertAdjacentHTML('afterend', '<div id="mobAv"></div>'); b = $('mobAv'); }
    var total = nTotal(), n = nFeitas(), q = TESTES.length;
    if (!ped() || !SNAP || !SNAP.fotosOn || n >= total) { b.innerHTML = ''; return; }
    b.innerHTML = '<div class="pst-av mob-av"><div><b>Mobilidade e estabilidade</b><span>' + (n ? n + ' de ' + total + ' fotos enviadas. Continue quando puder, um teste de cada vez.' : E(Mai(marcaNome())) + ' pediu ' + QT[q] + ', por foto. Faça quando puder' + (q > 1 ? ', um de cada vez: não precisa ser tudo hoje.' : '.')) + '</span></div><button type="button" id="mobAbrir">' + (n ? 'Continuar' : q > 1 ? 'Ver os testes' : 'Ver o teste') + '</button></div>';
    $('mobAbrir').onclick = function () { abrir(); };
  }

  var aberto = false, ocupado = false;
  function abrir() {
    if (aberto) return; aberto = true;
    var x = D.createElement('div'); x.className = 'mbx'; x.id = 'mbx'; x.setAttribute('role', 'dialog'); x.setAttribute('aria-modal', 'true'); x.setAttribute('aria-label', 'Testes de mobilidade');
    D.body.appendChild(x); lista();
    try { history.pushState({ mb: 1 }, ''); } catch (e) {}
  }
  function fechar(deVolta) {
    if (!aberto || ocupado) return; aberto = false; var x = $('mbx'); if (x) x.remove();
    if (deVolta !== true) { try { if (history.state && history.state.mb) history.back(); } catch (e) {} }
    cartao();
  }
  window.addEventListener('popstate', function () { if (aberto) { if (ocupado) { try { history.pushState({ mb: 1 }, ''); } catch (e) {} return; } fechar(true); } });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberto) fechar(); });

  function lista() {
    var x = $('mbx'); if (!x) return; var total = nTotal(), n = nFeitas(), l = feitos(), q = TESTES.length, prox = TESTES.filter(function (t) { return !pronto(t); })[0];
    x.innerHTML = '<div class="mbx-in"><div class="mbx-t"><span class="mbx-k">Avaliação · ' + n + ' de ' + total + ' fotos</span><button type="button" class="mbx-x" id="mbF" aria-label="Fechar">×</button></div>' +
      '<h2>Mobilidade e <b>estabilidade.</b></h2><p class="mbx-p">' + Mai(QT[q]) + ', por foto. Só o celular e o que você tem em casa: parede, cadeira ou cama.' + (q > 1 ? ' <b>Não precisa fazer tudo de uma vez:</b> faça um hoje, outro amanhã, na ordem que quiser.' : ' <b>Faça quando puder.</b>') + '</p>' +
      '<div class="mbx-bar"><i style="width:' + Math.round(n / total * 100) + '%"></i></div>' +
      TESTES.map(function (t, i) { var ok = pronto(t), parc = !ok && cotas(t).some(function (c) { return l[t.k + c]; });
        return '<button type="button" class="mbx-li" data-k="' + t.k + '"><span class="mbx-n' + (ok ? ' ok' : '') + '">' + (ok ? '✓' : i + 1) + '</span><span class="mbx-lt"><b>' + E(t.n) + '</b><small>' + E(t.q) + (t.lados ? ' · 2 fotos, uma de cada lado' : ' · 1 foto') + (parc ? ' · falta um lado' : '') + '</small></span><span aria-hidden="true">›</span></button>'; }).join('') +
      '<div class="mbx-bt">' + (prox ? '<button type="button" class="mbx-b pri" id="mbC">' + (n ? 'Continuar' : 'Começar') + ' · ' + E(prox.n) + '</button>' : '<p class="mbx-p" style="text-align:center"><b>Tudo enviado.</b> ' + E(Mai(marcaNome())) + ' vai analisar as fotos.</p>') +
      '<button type="button" class="mbx-b" id="mbD">' + (prox ? 'Fazer depois' : 'Fechar') + '</button></div></div>';
    $('mbF').onclick = $('mbD').onclick = function () { fechar(); };
    if ($('mbC')) $('mbC').onclick = function () { teste(prox); };
    x.querySelectorAll('.mbx-li').forEach(function (b) { b.onclick = function () { teste(TESTES.filter(function (t) { return t.k === b.dataset.k; })[0]); }; });
    x.scrollTop = 0;
  }

  function teste(t, ladoPed) {
    var x = $('mbx'); if (!x || !t) return; var l = feitos(), cs = cotas(t), c = ladoPed || cs.filter(function (q) { return !l[t.k + q]; })[0] || cs[0], i = TESTES.indexOf(t);
    x.innerHTML = '<div class="mbx-in"><div class="mbx-t"><button type="button" class="mbx-v" id="mbV" aria-label="Voltar para a lista">‹ Testes</button><span class="mbx-k">Teste ' + (i + 1) + ' de ' + TESTES.length + ' · ' + E(t.q) + '</span></div>' +
      '<h2>' + E(t.n) + (LADO[c] ? ' <b>· lado ' + LADO[c] + '.</b>' : '<b>.</b>') + '</h2>' +
      '<div class="mbx-fig">' + t.f + '</div>' +
      '<ol class="mbx-ps">' + t.p.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ol>' +
      (LADO[c] && t.l ? '<p class="mbx-av">Nesta foto, ' + t.l.replace('%s', t.k === 'jp' || t.k === 'f4' ? LADO[c] : LADO[c].replace(/o$/, 'a')) + '.</p>' : '') +
      '<p class="mbx-av"><b>Celular:</b> ' + t.c + ' Use o temporizador da câmera ou peça para alguém tirar. Corpo inteiro na foto, roupa justa ou curta. <b>Sentiu dor? Pare</b> e avise a equipe.</p>' +
      '<p class="mbx-er" id="mbE" role="alert"></p>' +
      '<div class="mbx-bt"><label class="mbx-b pri" id="mbL">Tirar ou escolher a foto<input type="file" accept="image/*" id="mbI" aria-label="Foto do teste ' + E(t.n) + '"></label><button type="button" class="mbx-b" id="mbP">Pular por enquanto</button></div></div>';
    x.scrollTop = 0;
    $('mbV').onclick = $('mbP').onclick = lista;
    $('mbI').onchange = function () { var f = this.files && this.files[0]; if (!f) return; $('mbE').textContent = '';
      reduzirFoto(f).then(function (r) { conferir(t, c, r); }, function () { $('mbE').textContent = 'Não consegui abrir essa foto. Tente outra, ou tire de novo.'; }); this.value = ''; };
  }

  function conferir(t, c, r) {
    var x = $('mbx'); if (!x) return;
    x.innerHTML = '<div class="mbx-in"><div class="mbx-t"><span class="mbx-k">' + E(t.n) + (LADO[c] ? ' · lado ' + LADO[c] : '') + '</span></div><h2>Ficou <b>boa?</b></h2>' +
      '<div class="mbx-foto"><img src="' + r.url + '" alt="Foto que você acabou de escolher"></div>' +
      '<ul class="mbx-ck"><li>Corpo inteiro aparecendo, ' + (t.pos === 'lado' ? 'de lado' : t.pos === 'frente' ? 'de frente' : 'de costas') + '</li><li>' + E(t.e) + '</li><li>Boa luz, sem nada na frente</li></ul>' +
      '<p class="mbx-p">Só ' + E(marcaNome()) + ' vê esta foto. O resultado, e o que ele muda no seu treino, chega depois.</p>' +
      '<p class="mbx-er" id="mbE" role="alert"></p>' +
      '<div class="mbx-bt dois"><button type="button" class="mbx-b" id="mbR">Refazer</button><button type="button" class="mbx-b pri" id="mbU">Usar esta</button></div></div>';
    x.scrollTop = 0;
    $('mbR').onclick = function () { if (!ocupado) teste(t, c); };
    $('mbU').onclick = function () { enviar(t, c, r); };
  }

  function enviar(t, c, r) {
    if (ocupado) return; var bt = $('mbU'), er = $('mbE');
    if (navigator.onLine === false) { er.textContent = 'Sem internet. Conecte e toque em "Usar esta" de novo.'; return; }
    ocupado = true; bt.disabled = true; bt.textContent = 'Enviando…'; er.textContent = '';
    var id = ('mob' + t.k + c + String(novoId()).toLowerCase().replace(/[^a-z0-9]/g, '')).slice(0, 40);
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ acao: 'foto', t: T, c: CT || undefined, p: PIN, foto: { id: id, data: hojeISO(), pos: t.pos, img: r.b64 } }) })
      .then(function (res) { return res.text(); }).then(function (txt) { return String(txt).trim(); }, function () { return 'rede'; })
      .then(function (res) {
        ocupado = false;
        if (res === 'ok') { marca(t.k + c); var falta = cotas(t).filter(function (q) { return !feitos()[t.k + q]; })[0];
          try { if (typeof aviso === 'function') aviso('Foto enviada', 2500); } catch (e) {}
          if (falta) teste(t, falta); else lista(); return; }
        if (res === 'codigo' || res === 'link') { aberto = false; var x = $('mbx'); if (x) x.remove(); try { LS.del('pin'); PIN = ''; if (res === 'link') telaInativa(); else telaPin('O código mudou. Peça o código novo ao seu coach.'); } catch (e) {} return; }
        bt.disabled = false; bt.textContent = 'Usar esta';
        er.textContent = res === 'limite' ? 'Você já mandou muitas fotos hoje. Continue amanhã: o que já foi enviado está guardado.' : res === 'rede' ? 'A internet caiu no meio do envio. Toque em "Usar esta" para tentar de novo.' : 'Não deu para enviar agora. Toque em "Usar esta" para tentar de novo.';
      });
  }

  /* entra junto com o aviso da avaliação postural, que é remontado sempre que a página do aluno chega */
  var mp0 = window.montarPostura;
  if (typeof mp0 === 'function') window.montarPostura = function () { var r = mp0.apply(this, arguments); try { cartao(); } catch (e) {} return r; };
  var app = $('app'); if (app) { var t0 = 0; new MutationObserver(function () { clearTimeout(t0); t0 = setTimeout(function () { try { cartao(); } catch (e) {} }, 300); }).observe(app, { childList: true }); }
  try { cartao(); } catch (e) {}

  var st = D.createElement('style');
  st.textContent = [
    '.mbx{position:fixed;inset:0;z-index:130;overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(var(--sx-sheet,rgba(12,14,20,.97)),var(--sx-sheet,rgba(12,14,20,.97))),var(--cv-base,#0c0e14);color:var(--sx-ink,var(--ink));font-size:15px}',
    'html:not(.gl) .mbx{background:#f4f4f1}', 'html:is(.gl-papel,:not(.gl)) .mbx{--cv-base:#fafaf8}',
    '.mbx-in{max-width:560px;margin:0 auto;padding:calc(16px + env(safe-area-inset-top,0px)) 18px calc(26px + env(safe-area-inset-bottom,0px));box-sizing:border-box}',
    '.mbx-t{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:44px}',
    '.mbx-k{font:500 9.5px/1.3 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--sx-mut,var(--ink-2))}',
    '.mbx .mbx-x,.mbx .mbx-v{min-width:44px;min-height:44px;border-radius:999px;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,transparent);color:inherit;font:600 14px/1 inherit;font-family:inherit;cursor:pointer;padding:0 14px;box-shadow:none}.mbx .mbx-x{font-size:22px;padding:0}.mbx .mbx-v{flex:none;white-space:nowrap}.mbx-v+.mbx-k{text-align:right}',
    '.mbx h2{margin:8px 0 8px;font-size:28px;font-weight:300;letter-spacing:-.02em;line-height:1.12}.mbx h2 b{font-weight:600}',
    '.mbx-p{margin:0 0 14px;line-height:1.45;color:var(--sx-mut,var(--ink-2))}.mbx-p b{color:var(--sx-ink,var(--ink))}',
    '.mbx-bar{height:6px;border-radius:99px;background:var(--sx-edge,var(--rule));overflow:hidden;margin-bottom:6px}.mbx-bar i{display:block;height:100%;background:var(--accent,var(--sx-cta,var(--ink)))}',
    '.mbx .mbx-li{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:13px 0;border:0;border-top:1px solid var(--sx-edge,var(--rule));border-radius:0;background:none;color:inherit;font:inherit;cursor:pointer;box-shadow:none;min-height:56px}',
    '.mbx-n{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:13px;box-shadow:inset 0 0 0 1px var(--sx-edge,var(--rule));color:var(--sx-mut,var(--ink-2))}.mbx-n.ok{box-shadow:none;background:var(--accent,var(--sx-cta,var(--ink)));color:var(--on-accent,var(--sx-cta-ink,var(--paper)))}',
    '.mbx-lt{flex:1;min-width:0}.mbx-lt b{display:block;font-weight:600}.mbx-lt small{font-size:13px;color:var(--sx-mut,var(--ink-2))}',
    '.mbx-bt{display:grid;gap:8px;margin-top:16px}.mbx-bt.dois{grid-template-columns:1fr 1.4fr}',
    '.mbx .mbx-b{position:relative;display:grid;place-items:center;min-height:52px;padding:0 16px;border-radius:999px;border:1px solid var(--sx-edge,var(--rule));background:none;color:inherit;font:600 15px/1.2 inherit;font-family:inherit;cursor:pointer;text-align:center;box-shadow:none}',
    '.mbx .mbx-b.pri{background:var(--accent,var(--sx-cta,var(--ink)));color:var(--on-accent,var(--sx-cta-ink,var(--paper)));border-color:transparent;font-weight:700}.mbx .mbx-b:disabled{opacity:.6}',
    '.mbx-b input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}',
    '.mbx-fig{border-radius:22px;box-shadow:inset 0 0 0 1px var(--sx-edge,var(--rule));background:var(--sx-glass,transparent);padding:8px 40px 0}.mbx-fig svg{display:block;width:100%;max-height:34vh}',
    '.mbx-ps{margin:10px 0 0;padding:0;list-style:none;counter-reset:mb}.mbx-ps li{position:relative;counter-increment:mb;padding:10px 0 10px 38px;border-top:1px solid var(--sx-edge,var(--rule));font-size:14.5px;line-height:1.4}',
    '.mbx-ps li::before{content:counter(mb);position:absolute;left:0;top:9px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font:600 12px/1 "JetBrains Mono",monospace;box-shadow:inset 0 0 0 1px var(--sx-edge,var(--rule))}',
    '.mbx-av{margin:8px 0 0;padding:12px 14px;border-radius:16px;box-shadow:inset 0 0 0 1px var(--sx-edge,var(--rule));font-size:13.5px;line-height:1.45;color:var(--sx-mut,var(--ink-2))}.mbx-av b{color:var(--sx-ink,var(--ink))}',
    '.mbx-er{margin:10px 0 0;color:#e5484d;font-weight:600;font-size:14px}.mbx-er:empty{display:none}',
    '.mbx-foto{border-radius:22px;overflow:hidden;box-shadow:inset 0 0 0 1px var(--sx-edge,var(--rule));background:#000}.mbx-foto img{display:block;width:100%;max-height:46vh;object-fit:contain}',
    '.mbx-ck{margin:12px 0;padding:0;list-style:none}.mbx-ck li{position:relative;padding:10px 0 10px 34px;border-top:1px solid var(--sx-edge,var(--rule));font-size:14.5px}.mbx-ck li::before{content:"✓";position:absolute;left:2px;top:9px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:12px;box-shadow:inset 0 0 0 1px var(--sx-edge,var(--rule))}'
  ].join('');
  D.head.appendChild(st);
  window.SL_mobAluno = { abrir: abrir, cartao: cartao };
})();
