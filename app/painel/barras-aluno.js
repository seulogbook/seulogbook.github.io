/* Seu Logbook · código de barras no app do aluno
   O aluno escaneia um produto, vê calorias e macros e como fica no dia. Daí pode:
   - pedir para o profissional incluir na dieta (nada muda no plano sem a aprovação dele);
   - registrar que já comeu (entra em "fora das refeições", como qualquer coisa fora do plano).
   Os pedidos viajam no registro do dia (campo ped) e a resposta volta pelo painel (bloco .sn-pr da aba Dieta).
   Leitura: BarcodeDetector do navegador; onde não existe, quagga.min.js (MIT), carregado só nessa hora.
   Produtos: Open Food Facts (base aberta, licença ODbL). */
(function () {
  'use strict';
  if (typeof montarDieta !== 'function' || typeof enfileirar !== 'function' || typeof LS === 'undefined') return;
  var $i = function (id) { return document.getElementById(id); };
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var R0 = function (v) { return Math.round(v); };
  var marca = function () { return document.querySelector('#app .pg-d .sn-pr'); };
  var respostas = function () { var el = marca(); if (!el) return {}; try { return JSON.parse(el.dataset.j || '{}') || {}; } catch (e) { return {}; } };
  var pedidos = function () { var L = LS.get('pedidos', []); return Array.isArray(L) ? L : []; };
  var pendentes = function () { var R = respostas(), lim = Date.now() - 30 * 864e5; return pedidos().filter(function (p) { return !R[p.id] && Date.parse(p.em) > lim; }); };

  /* os pedidos sem resposta vão junto com o registro do dia */
  var enf0 = enfileirar;
  enfileirar = function (reg) { try { if (reg && reg.tipo === 'dieta' && marca()) { var P = pendentes().slice(-10); if (P.length) reg.ped = P; } } catch (e) {} return enf0.apply(this, arguments); };
  var mandar = function () { var d = dataReg(); agendarDieta(tipoDoDia(d), d, 400); };

  /* ---------- código ---------- */
  function valido(c) { c = String(c || '').replace(/\D/g, ''); if ([8, 12, 13, 14].indexOf(c.length) < 0) return ''; var s = 0, n = c.length; for (var i = 0; i < n - 1; i++) s += +c[n - 2 - i] * (i % 2 ? 1 : 3); return (10 - s % 10) % 10 === +c[n - 1] ? c : ''; }
  var num = function (v) { v = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(v) ? v : 0; };
  function buscar(cod) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 12000);
    return fetch('https://world.openfoodfacts.org/api/v2/product/' + cod + '.json?fields=code,product_name,product_name_pt,brands,quantity,serving_quantity,nutriments', { signal: ctl.signal }).then(function (r) { return r.json(); }).then(function (j) {
      clearTimeout(t); var p = j && j.product; if (!p || j.status === 0) return { erro: 'nao' };
      var n = p.nutriments || {}, k = num(n['energy-kcal_100g']) || num(n.energy_100g) / 4.184, c = [k, num(n.proteins_100g), num(n.carbohydrates_100g), num(n.fat_100g)];
      var nome = String(p.product_name_pt || p.product_name || '').trim().slice(0, 80);
      if (!nome || !(k > 0 || c[1] + c[2] + c[3] > 0) || k > 950) return { erro: 'tabela', nome: nome };
      var liq = /\d\s*(ml|l|cl)\b/i.test(String(p.quantity || '')), sq = num(p.serving_quantity);
      return { cod: cod, n: nome, mc: String(p.brands || '').split(',')[0].trim().slice(0, 40), c: c.map(function (v) { return Math.round(v * 10) / 10; }), g: sq >= 5 && sq <= 1000 ? Math.round(sq) : 100, liq: liq ? 1 : 0 };
    }).catch(function () { clearTimeout(t); return { erro: 'rede' }; });
  }
  var macros = function (p, g) { return p.c.map(function (v) { return v * g / 100; }); };
  function dia() { var d = dataReg(), t = tipoDoDia(d), e = LS.get('dieta.' + d, { feitas: {} }), fo = foraDia(e), m = detDia(t, e).reduce(function (s, x) { return x.m ? s.map(function (v, i) { return v + x.m[i]; }) : s; }, fo ? fo.m.slice() : [0, 0, 0, 0]); return { d: d, t: t, al: ((SNAP.dieta || {}).alvo || {})[t] || null, m: m }; }

  /* ---------- leitura pela câmera ---------- */
  var quagga = null;
  function carregarQuagga() { if (quagga) return quagga; quagga = new Promise(function (ok, no) { if (window.Quagga) return ok(window.Quagga); var s = document.createElement('script'); s.src = 'quagga.min.js?v=1'; s.onload = function () { window.Quagga ? ok(window.Quagga) : no(); }; s.onerror = no; document.head.appendChild(s); }); quagga.catch(function () { quagga = null; }); return quagga; }
  /* lê um quadro (vídeo, imagem ou canvas) e devolve o código ou '' */
  function lerQuadro(fonte, nativo) {
    if (nativo) return nativo.detect(fonte).then(function (L) { for (var i = 0; i < L.length; i++) { var c = valido(L[i].rawValue); if (c) return c; } return ''; }).catch(function () { return ''; });
    return carregarQuagga().then(function (Q) { return new Promise(function (ok) {
      var w = fonte.videoWidth || fonte.naturalWidth || fonte.width, h = fonte.videoHeight || fonte.naturalHeight || fonte.height; if (!w || !h) return ok('');
      var f = Math.min(1, 960 / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.round(w * f); cv.height = Math.round(h * f); cv.getContext('2d').drawImage(fonte, 0, 0, cv.width, cv.height);
      try { Q.decodeSingle({ src: cv.toDataURL('image/jpeg', .85), numOfWorkers: 0, locate: true, inputStream: { size: Math.max(cv.width, cv.height) }, decoder: { readers: ['ean_reader', 'ean_8_reader', 'upc_reader'] } }, function (r) { ok(valido(r && r.codeResult && r.codeResult.code)); }); } catch (e) { ok(''); }
    }); }).catch(function () { return ''; });
  }

  /* ---------- tela ---------- */
  function abrir(codIni) {
    if ($i('ovOc')) return;
    var vivo = true, fluxo = null, tm = null, prod = null, g = 100, nota = '';
    document.body.insertAdjacentHTML('beforeend', '<div class="ov" id="ovOc" role="dialog" aria-modal="true" aria-labelledby="bcT"><div class="ov-c"><div class="ov-h"><div><small>Código de barras</small><h3 id="bcT">Escanear um produto</h3></div><button class="ov-x" type="button" aria-label="Fechar">×</button></div><div class="ov-b" id="bcB"></div><div class="ov-f" id="bcF"></div></div></div>');
    document.body.style.overflow = 'hidden';
    var ov = $i('ovOc'), B = $i('bcB'), F = $i('bcF');
    var parar = function () { clearTimeout(tm); if (fluxo) { fluxo.getTracks().forEach(function (x) { x.stop(); }); fluxo = null; } };
    var sair = function () { vivo = false; parar(); fecharOv(); };
    ov.querySelector('.ov-x').onclick = sair; ov.onclick = function (ev) { if (ev.target === ov) sair(); };
    var digitar = function (msg) { return '<label class="bc-dig" for="bcN">' + (msg || 'Ou digite o número que fica embaixo das barras') + '</label><div class="bc-lin"><input id="bcN" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="7891000100103"><button type="button" id="bcOk">Buscar</button></div><p class="bc-er" id="bcEr" role="status"></p>'; };
    var ligarDig = function () { var go = function () { var c = valido($i('bcN').value); if (!c) { $i('bcEr').textContent = 'Confira o número: são 8, 12 ou 13 dígitos.'; return; } achou(c); }; $i('bcOk').onclick = go; $i('bcN').onkeydown = function (e) { if (e.key === 'Enter') go(); }; };
    function camera() {
      prod = null; B.innerHTML = '<div class="bc-cam"><video id="bcV" playsinline muted aria-label="Câmera"></video><i aria-hidden="true"></i></div><p class="bc-st" id="bcSt" role="status">Abrindo a câmera…</p>' + digitar();
      F.innerHTML = '<button type="button" id="bcC">Cancelar</button>'; $i('bcC').onclick = sair; ligarDig();
      var st = $i('bcSt'), v = $i('bcV');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { st.textContent = 'Este aparelho não liberou a câmera para o app. Digite o número abaixo.'; B.querySelector('.bc-cam').hidden = true; return; }
      navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }).then(function (s) {
        if (!vivo || prod) { s.getTracks().forEach(function (x) { x.stop(); }); return; }
        fluxo = s; v.srcObject = s; v.play().catch(function () {}); st.textContent = 'Aponte para o código de barras da embalagem.';
        var nat = null; try { if ('BarcodeDetector' in window) nat = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); } catch (e) { nat = null; }
        var ult = '', rep = 0;
        var volta = function () { if (!vivo || !fluxo) return; if (v.readyState < 2) { tm = setTimeout(volta, 200); return; }
          lerQuadro(v, nat).then(function (c) { if (!vivo || !fluxo) return; if (c) { rep = c === ult ? rep + 1 : 1; ult = c; if (nat || rep >= 2) return achou(c); } tm = setTimeout(volta, nat ? 200 : 350); }); };
        volta();
      }).catch(function () { if (!vivo) return; st.textContent = 'Não deu para abrir a câmera. Libere a câmera para o app ou digite o número abaixo.'; var c = B.querySelector('.bc-cam'); if (c) c.hidden = true; });
    }
    function achou(cod) {
      parar(); B.innerHTML = '<p class="bc-st" role="status">Buscando o produto ' + E(cod) + '…</p>'; F.innerHTML = '<button type="button" id="bcC">Cancelar</button>'; $i('bcC').onclick = sair;
      buscar(cod).then(function (p) { if (!vivo) return;
        if (p.erro) { B.innerHTML = '<div class="bc-nao"><b>' + (p.erro === 'rede' ? 'Sem internet para buscar o produto.' : p.erro === 'tabela' ? 'Achei o produto' + (p.nome ? ' (' + E(p.nome) + ')' : '') + ', mas ele está sem a tabela nutricional na base.' : 'Não achei esse produto na base.') + '</b><p>' + (p.erro === 'rede' ? 'Tente de novo em instantes.' : 'Para registrar o que comeu, use “Comi algo fora das refeições” e mande a foto do rótulo: a IA lê a tabela. Para pedir a inclusão, fale com a equipe.') + '</p><small>Código ' + E(cod) + '</small></div>';
          F.innerHTML = '<button type="button" id="bcC">Fechar</button><button type="button" class="pri" id="bcDe">Escanear outro</button>'; $i('bcC').onclick = sair; $i('bcDe').onclick = camera; return; }
        prod = p; g = p.g; produto(); });
    }
    function produto() {
      var p = prod, u = p.liq ? 'ml' : 'g', ja = pendentes().some(function (x) { return x.cod === p.cod; });
      B.innerHTML = '<div class="bc-p"><small>' + E(p.mc || 'Produto') + ' · código ' + E(p.cod) + '</small><h4>' + E(p.n) + '</h4><p class="bc-100">Em 100 ' + u + ': ' + R0(p.c[0]) + ' kcal · P ' + p.c[1].toLocaleString('pt-BR') + ' g · C ' + p.c[2].toLocaleString('pt-BR') + ' g · G ' + p.c[3].toLocaleString('pt-BR') + ' g</p></div>' +
        '<div class="bc-q"><label for="bcG">Quanto você comeria</label><div class="oc-q"><button type="button" id="bcMn" aria-label="Menos">−</button><input id="bcG" inputmode="decimal" value="' + g + '" aria-describedby="bcU"><button type="button" id="bcMa" aria-label="Mais">+</button><span id="bcU" class="bc-u">' + (p.liq ? 'ml' : 'gramas') + '</span></div></div>' +
        '<div id="bcTot"></div><div class="bc-dia" id="bcDia" role="status"></div>' +
        '<label class="bc-nt" for="bcNt">Recado para a equipe (opcional)</label><textarea id="bcNt" rows="2" maxlength="300" placeholder="Ex.: queria no lanche da tarde, no lugar do iogurte">' + E(nota) + '</textarea>' +
        '<p class="bc-obs">' + (ja ? 'Você já pediu este produto e a equipe ainda não respondeu.' : 'O produto só entra na sua dieta depois que a equipe aprovar. Dados do rótulo: Open Food Facts; confira com a embalagem.') + '</p>';
      F.innerHTML = '<button type="button" id="bcJa">Já comi</button><button type="button" class="pri" id="bcPe"' + (ja ? ' disabled' : '') + '>Pedir para incluir</button>';
      var pinta = function () { var m = macros(p, g), D = dia();
        $i('bcTot').innerHTML = '<div class="oc-tot">' + [['kcal', 0, ''], ['Proteína', 1, ' g'], ['Carbo', 2, ' g'], ['Gordura', 3, ' g']].map(function (x) { return '<div><span>' + x[0] + '</span><b>' + R0(m[x[1]]) + x[2] + '</b></div>'; }).join('') + '</div>';
        var el = $i('bcDia'); if (!D.al || !(D.al[0] > 0)) { el.innerHTML = ''; return; }
        var com = D.m[0] + m[0], sobra = D.al[0] - com, hoje = D.d === hojeISO() ? 'de hoje' : 'do dia';
        el.className = 'bc-dia ' + (sobra >= 0 ? 'ok' : 'nao');
        el.innerHTML = '<b>' + (sobra >= 0 ? 'Cabe nas calorias ' + hoje : 'Passa da meta ' + hoje + ' em ' + R0(-sobra) + ' kcal') + '</b><span>Marcado até agora: ' + R0(D.m[0]) + ' de ' + R0(D.al[0]) + ' kcal. Com esta porção: ' + R0(com) + ' kcal' + (sobra >= 0 ? ' (sobram ' + R0(sobra) + ').' : '.') + ' Caber nas calorias não quer dizer que está liberado: quem decide é a equipe.</span>'; };
      var ler = function () { var v = num($i('bcG').value); g = Math.max(1, Math.min(2000, v || 0)); pinta(); };
      $i('bcG').oninput = ler; $i('bcG').onchange = function () { ler(); $i('bcG').value = String(Math.round(g * 10) / 10).replace('.', ','); };
      var passo = function (s) { var st = g >= 100 ? 10 : 5; g = Math.max(st, Math.min(2000, Math.round((g + s * st) / st) * st)); $i('bcG').value = g; pinta(); };
      $i('bcMn').onclick = function () { passo(-1); }; $i('bcMa').onclick = function () { passo(1); };
      $i('bcNt').oninput = function () { nota = $i('bcNt').value; };
      $i('bcJa').onclick = function () { var d = dataReg(), e = LS.get('dieta.' + d, { feitas: {} }), L = ((e.av || {}).it || []).slice(); L.push({ n: p.n + (p.mc ? ' (' + p.mc + ')' : ''), q: Math.round(g), un: 'gramas', g: Math.round(g), m: macros(p, g).map(function (v) { return Math.round(v * 10) / 10; }), cod: p.cod }); e.av = { it: L }; LS.set('dieta.' + d, e); sair(); pintarDieta(); agendarDieta(tipoDoDia(d), d); aviso('Registrado fora das refeições'); };
      $i('bcPe').onclick = function () { var L = pedidos().slice(-11); L.push({ id: 'p' + Date.now().toString(36), cod: p.cod, n: p.n, mc: p.mc, c: p.c, liq: p.liq, g: Math.round(g), nota: nota.trim().slice(0, 300), em: new Date().toISOString() }); LS.set('pedidos', L); sair(); lista(); mandar(); aviso('Pedido enviado para a equipe'); };
      pinta(); B.scrollTop = 0;
    }
    var c0 = valido(codIni); if (c0) achou(c0); else camera();
  }

  /* ---------- botão e pedidos na aba Dieta ---------- */
  var ROT = { ok: ['Aprovado', 'Entrou na sua dieta'], troca: ['Liberado como troca', ''], nao: ['Não liberado', ''] };
  function lista() {
    var cx = document.querySelector('#app .pg-d .bc'); if (!cx) return; var R = respostas(), L = pedidos().slice(-6).reverse(), vistos = LS.get('pedVistos', []) || [], novos = [];
    cx.querySelector('.bc-l').innerHTML = L.length ? '<h3>Seus pedidos</h3>' + L.map(function (p) { var r = R[p.id], t = r && ROT[r.st];
      if (r && vistos.indexOf(p.id) < 0) novos.push(p.id);
      return '<div class="bc-i' + (r ? ' ' + E(r.st) : '') + '"><div><b>' + E(p.n) + '</b><span>' + p.g + (p.liq ? ' ml' : ' g') + ' · ' + R0(p.c[0] * p.g / 100) + ' kcal</span>' + (r && (r.msg || (t && t[1])) ? '<em>' + E(r.msg || t[1]) + '</em>' : '') + '</div><i>' + (t ? t[0] : 'Aguardando a equipe') + '</i>' + (r ? '' : '<button type="button" data-x="' + E(p.id) + '" aria-label="Cancelar o pedido de ' + E(p.n) + '">✕</button>') + '</div>'; }).join('') : '';
    if (novos.length) { LS.set('pedVistos', vistos.concat(novos).slice(-40)); aviso(novos.length > 1 ? 'A equipe respondeu seus pedidos' : 'A equipe respondeu seu pedido'); }
  }
  function montar() {
    var pg = document.querySelector('#app .pg-d'); if (!pg || !marca()) return; if (pg.querySelector('.bc')) return lista(); var av = pg.querySelector('.av'); if (!av) return;
    var cx = document.createElement('div'); cx.className = 'bc';
    cx.innerHTML = '<button type="button" class="bc-b"><span><b>Escanear um produto</b><small>Veja as calorias pelo código de barras e peça para incluir na dieta.</small></span><i>Abrir</i></button><div class="bc-l"></div>';
    av.insertAdjacentElement('afterend', cx);
    cx.querySelector('.bc-b').onclick = function () { abrir(); };
    cx.querySelector('.bc-l').onclick = function (e) { var x = e.target.closest('[data-x]'); if (!x) return; LS.set('pedidos', pedidos().filter(function (p) { return p.id !== x.dataset.x; })); lista(); mandar(); aviso('Pedido cancelado'); };
    lista();
  }
  var md0 = montarDieta; montarDieta = function () { var r = md0.apply(this, arguments); try { montar(); } catch (e) { console.warn('barras', e); } return r; };
  var css = document.createElement('style');
  css.textContent = '.bc{margin:10px 15px 0}.bc-b{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:48px;padding:10px 14px;border:1px dashed var(--rule);border-radius:12px;background:transparent;color:var(--ink);font:inherit;font-size:14px;text-align:left;cursor:pointer}.bc-b b{display:block;font-size:14px}.bc-b small{display:block;font-size:12.5px;color:var(--ink-2);margin-top:1px}.bc-b i{font-style:normal;font-size:12.5px;font-weight:600;color:var(--ink-2);white-space:nowrap}' +
    '.bc-l h3{font-size:13px;margin:14px 0 4px;color:var(--ink-2);font-weight:600}.bc-i{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--rule);font-size:14px}.bc-i>div{flex:1;min-width:0}.bc-i b{display:block}.bc-i span,.bc-i em{display:block;font-size:12.5px;color:var(--ink-2);font-style:normal}.bc-i em{margin-top:2px;color:var(--ink)}.bc-i i{flex:none;font-style:normal;font-size:12px;font-weight:700;padding:4px 9px;border-radius:999px;border:1px solid var(--rule);color:var(--ink-2)}.bc-i.ok i,.bc-i.troca i{border-color:var(--accent);color:var(--ink)}.bc-i button{flex:none;width:44px;height:44px;margin-right:-10px;border:0;background:none;color:var(--ink-2);font-size:15px;cursor:pointer}' +
    '.bc-cam{position:relative;border-radius:14px;overflow:hidden;background:#000;aspect-ratio:4/3}.bc-cam[hidden]{display:none}.bc-cam video{width:100%;height:100%;object-fit:cover;display:block}.bc-cam i{position:absolute;left:8%;right:8%;top:50%;height:2px;background:#ff4d4d;box-shadow:0 0 8px #ff4d4d}.bc-st{margin:10px 0 0;font-size:14px;color:var(--ink)}.bc-dig,.bc-nt,.bc-q label{display:block;margin:14px 0 6px;font-size:13px;font-weight:600;color:var(--ink-2)}.bc-lin{display:flex;gap:8px}.bc-lin input,#bcNt{flex:1;min-width:0;min-height:46px;padding:10px 12px;border:1px solid var(--rule);border-radius:12px;background:var(--card,#fff);color:var(--ink);font:inherit;font-size:16px}#bcNt{width:100%;resize:vertical}.bc-lin button{min-height:46px;padding:0 18px;border-radius:999px;border:1px solid var(--rule);background:var(--card,#fff);color:var(--ink);font:inherit;font-weight:700;cursor:pointer}.bc-er{margin:6px 0 0;font-size:13px;color:var(--ink);min-height:1em}' +
    '.bc-p small{display:block;font-size:12.5px;color:var(--ink-2)}.bc-p h4{font-size:18px;margin:2px 0 6px}.bc-100{font-size:13.5px;color:var(--ink-2);margin:0}.bc-u{font-size:14px;color:var(--ink-2)}.bc-dia{margin-top:12px;padding:12px 14px;border-radius:12px;border:1px solid var(--rule);font-size:13.5px}.bc-dia:empty{display:none}.bc-dia b{display:block;font-size:15px;margin-bottom:3px}.bc-dia span{color:var(--ink-2)}.bc-dia.ok{border-color:var(--accent)}.bc-dia.nao{border-style:dashed}.bc-obs{margin:10px 0 0;font-size:12.5px;color:var(--ink-2)}.bc-nao b{display:block;font-size:16px;margin-bottom:6px}.bc-nao p{font-size:14px;color:var(--ink-2);margin:0 0 8px}.bc-nao small{color:var(--ink-2)}';
  document.head.appendChild(css);
  window.SL_BARRAS = { abrir: abrir, valido: valido, buscar: buscar, lerQuadro: lerQuadro, lista: lista };
  try { montar(); } catch (e) { console.warn('barras', e); }
})();
