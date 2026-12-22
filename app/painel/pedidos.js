/* Seu Logbook · pedidos do aluno pelo código de barras (painel)
   O aluno escaneia um produto e pede para incluir na dieta (barras-aluno.js). O pedido chega no registro do dia (campo ped).
   Aqui o profissional responde: inclui numa refeição, libera como troca de um alimento ou não libera.
   Nada muda no plano sem essa resposta. A resposta volta para o app do aluno no bloco .sn-pr da aba Dieta.
   Guardado em aluno.dieta.ped = { id: { ...pedido, st: ok | troca | nao, msg, em } }. */
(function () {
  'use strict';
  if (!window.SL_NUTRI || !window.SL_ABAS_DIETA) return;
  var $ = function (id) { return document.getElementById(id); };
  var n1 = function (v, a, b) { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; };
  var tx = function (v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n); };
  /* o pedido vem do aparelho do aluno: só passa o que tem o formato esperado */
  function limpo(p) {
    if (!p || typeof p !== 'object' || !/^p[a-z0-9]{4,14}$/.test(String(p.id)) || !Array.isArray(p.c) || p.c.length !== 4) return null;
    var n = tx(p.n, 80); if (!n) return null;
    return { id: String(p.id), cod: String(p.cod || '').replace(/\D/g, '').slice(0, 14), n: n, mc: tx(p.mc, 40), c: [n1(p.c[0], 0, 950), n1(p.c[1], 0, 100), n1(p.c[2], 0, 100), n1(p.c[3], 0, 100)], liq: p.liq ? 1 : 0, g: Math.round(n1(p.g, 1, 2000)) || 100, nota: tx(p.nota, 300), em: /^\d{4}-\d\d-\d\dT/.test(String(p.em)) ? String(p.em).slice(0, 24) : '' };
  }
  function pendentes(a) {
    var D = ((a.registros || {}).dieta) || {}, R = (a.dieta && a.dieta.ped) || {}, M = {};
    Object.keys(D).forEach(function (d) { var L = D[d] && D[d].ped; if (!Array.isArray(L)) return; L.slice(0, 10).forEach(function (p) { p = limpo(p); if (p && !R[p.id]) M[p.id] = p; }); });
    return Object.keys(M).map(function (k) { return M[k]; }).sort(function (x, y) { return x.em < y.em ? 1 : -1; });
  }
  var respondidos = function (a) { var R = (a.dieta && a.dieta.ped) || {}; return Object.keys(R).map(function (k) { return R[k]; }).sort(function (x, y) { return (x.re || '') < (y.re || '') ? 1 : -1; }); };
  var mac = function (p, g) { return p.c.map(function (v) { return v * g / 100; }); };
  var un = function (p) { return p.liq ? 'ml' : 'g'; };
  var dia = function (t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
  var tipos = function (a) { return a.dieta.ciclo.ativa ? cicloTipos(a.dieta) : ['unico']; };
  var kcalPlano = function (a) { var pl = planoDe(a, tipos(a)[0]); return pl.refeicoes.reduce(function (s, r) { return s + somaItens(opAtual(r).itens).k; }, 0); };
  var comida = function (p) { return { n: p.n + (p.mc ? ' (' + p.mc + ')' : ''), k: p.c[0], p: p.c[1], c: p.c[2], g: p.c[3], fb: 0, s: 'M', un: '', u: 0, ms: [] }; };
  function responder(a, p, st, msg) { a.dieta.ped = a.dieta.ped || {}; var o = {}; Object.keys(p).forEach(function (k) { o[k] = p[k]; }); o.st = st; o.msg = tx(msg, 300); o.re = new Date().toISOString();
    a.dieta.ped[p.id] = o; var ks = Object.keys(a.dieta.ped).sort(function (x, y) { return (a.dieta.ped[x].re || '') < (a.dieta.ped[y].re || '') ? 1 : -1; }); ks.slice(30).forEach(function (k) { delete a.dieta.ped[k]; });
    touch(a); closeSheet(); renderPane(); toast('Resposta enviada para o aluno'); if (typeof dopPublicar === 'function') dopPublicar(a, 'prot'); }

  var ROT = { ok: 'Incluído na dieta', troca: 'Liberado como troca', nao: 'Não liberado' };
  function cartao(a, p) { var m = mac(p, p.g), kp = kcalPlano(a);
    return '<section class="block pd-c"><small>' + esc(p.mc || 'Produto') + (p.cod ? ' · código ' + esc(p.cod) : '') + (p.em ? ' · pedido em ' + dia(p.em) : '') + '</small><h3>' + esc(p.n) + '</h3>' +
      '<div class="kpis">' + [['kcal', m[0], ''], ['Proteína', m[1], ' g'], ['Carbo', m[2], ' g'], ['Gordura', m[3], ' g']].map(function (x) { return '<div class="kpi"><span class="kv">' + Math.round(x[1]) + x[2] + '</span><span class="kl">' + x[0] + '</span></div>'; }).join('') + '</div>' +
      '<p class="note">Porção pedida: ' + p.g + ' ' + un(p) + '. Em 100 ' + un(p) + ': ' + Math.round(p.c[0]) + ' kcal · P ' + nfp(p.c[1]) + ' · C ' + nfp(p.c[2]) + ' · G ' + nfp(p.c[3]) + ' g.' + (kp > 0 ? ' O plano soma ' + Math.round(kp) + ' kcal; com o produto somado, ' + Math.round(kp + m[0]) + ' kcal.' : '') + '</p>' +
      (p.nota ? '<p class="note"><b>Recado do aluno:</b> ' + esc(p.nota) + '</p>' : '') +
      '<p class="note">Dados do rótulo pela Open Food Facts, uma base aberta preenchida por voluntários. Confira com a embalagem antes de incluir.</p>' +
      '<div class="btns" style="margin-top:12px"><button class="btn btn-ink btn-sm" type="button" data-act="pdIncluir" data-id="' + p.id + '">Incluir numa refeição</button><button class="btn btn-line btn-sm" type="button" data-act="pdTroca" data-id="' + p.id + '">Liberar como troca</button><button class="btn btn-line btn-sm" type="button" data-act="pdNao" data-id="' + p.id + '">Não liberar</button></div></section>'; }
  var nfp = function (v) { return (+v).toLocaleString('pt-BR', { maximumFractionDigits: 1 }); };
  function pane(p, a) {
    var P = pendentes(a), R = respondidos(a);
    p.innerHTML = '<div class="block mi-quem"><h3>Pedidos do aluno</h3><p class="note">No app, o aluno escaneia o código de barras de um produto, vê as calorias e pede para incluir na dieta. Nada entra no plano sem a sua resposta. Se ele já comeu, o produto aparece nos registros como “fora das refeições”.</p></div>' +
      (P.length ? P.map(function (x) { return cartao(a, x); }).join('') : '<div class="block"><p class="note" style="margin:0">Nenhum pedido esperando resposta.</p></div>') +
      (R.length ? '<section class="block"><h3>Respondidos</h3><div class="rows">' + R.slice(0, 12).map(function (x) { return '<div class="r"><span>' + esc(x.n) + '<small class="pd-s">' + x.g + ' ' + un(x) + (x.msg ? ' · ' + esc(x.msg) : '') + '</small></span><b>' + ROT[x.st] + '<small class="pd-s">' + dia(x.re) + '</small></b></div>'; }).join('') + '</div></section>' : '');
  }
  var achar = function (el) { var a = cur(), id = el.dataset.id, p = a && pendentes(a).find(function (x) { return x.id === id; }); return p ? [a, p] : null; };
  var refs = function (a) { return planoDe(a, tipos(a)[0]).refeicoes; };
  var selRef = function (a) { return '<label class="campo full">Refeição<select id="pdR">' + refs(a).map(function (r, i) { return '<option value="' + i + '">' + esc(r.nome || 'Refeição ' + (i + 1)) + '</option>'; }).join('') + '</select></label>'; };
  var campoG = function (p) { return '<label class="campo">Quantidade (' + un(p) + ')<input id="pdG" inputmode="decimal" value="' + p.g + '"></label>'; };
  var campoM = function (ph) { return '<label class="campo full">Recado para o aluno (opcional)<textarea id="pdM" rows="2" maxlength="300" placeholder="' + ph + '"></textarea></label>'; };
  var ciclo = function (a) { return tipos(a).length > 1 ? '<p class="note">Com o ciclo de carboidratos ligado, vale para a mesma refeição em todos os tipos de dia.</p>' : ''; };
  /* aplica na refeição de mesmo nome em cada tipo de dia; devolve em quantos planos entrou */
  function emCada(a, i, fn) { var nome = refs(a)[i] && (refs(a)[i].nome || ''), n = 0; tipos(a).forEach(function (t, k) { var R = planoDe(a, t).refeicoes, r = k === 0 ? R[i] : R.find(function (y) { return (y.nome || '') === nome; }); if (r && fn(opAtual(r)) !== false) n++; }); return n; }
  ACT.pdIncluir = function (el) { var x = achar(el); if (!x) return; var a = x[0], p = x[1]; if (!refs(a).length) return toast('Monte as refeições antes de incluir');
    openSheet({ title: 'Incluir na dieta', tall: true, body: '<p class="note" style="margin:0 0 12px"><b>' + esc(p.n) + '</b> entra como mais um alimento da refeição escolhida. Depois dá para ajustar em Refeições.</p><div class="form">' + selRef(a) + campoG(p) + campoM('Ex.: no lanche da tarde, junto com a fruta') + '</div>' + ciclo(a),
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="pdOk">Incluir e avisar</button>',
      onMount: function () { $('pdOk').onclick = function () { var g = Math.round(n1(num($('pdG').value), 0, 2000)); if (!(g > 0)) return toast('Informe a quantidade'); var i = +$('pdR').value, nome = refs(a)[i].nome || 'Refeição ' + (i + 1);
        emCada(a, i, function (op) { op.itens.push(itemDeFood(comida(p), g, 'g')); });
        responder(a, p, 'ok', 'Entrou em ' + nome + ': ' + g + ' ' + un(p) + '.' + ($('pdM').value.trim() ? ' ' + $('pdM').value.trim() : '')); }; } }); };
  ACT.pdTroca = function (el) { var x = achar(el); if (!x) return; var a = x[0], p = x[1]; if (!refs(a).some(function (r) { return opAtual(r).itens.length; })) return toast('Monte as refeições antes de liberar a troca');
    var its = function (i) { return opAtual(refs(a)[i]).itens; };
    openSheet({ title: 'Liberar como troca', tall: true, body: '<p class="note" style="margin:0 0 12px"><b>' + esc(p.n) + '</b> vira uma opção de troca de um alimento do plano. O aluno escolhe entre os dois na hora de marcar a refeição.</p><div class="form">' + selRef(a) + '<label class="campo full">No lugar de<select id="pdI"></select></label>' + campoG(p) + campoM('Ex.: só nos dias sem treino') + '</div>' + ciclo(a),
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="pdOk">Liberar e avisar</button>',
      onMount: function () { var enche = function () { var L = its(+$('pdR').value); $('pdI').innerHTML = L.length ? L.map(function (it, j) { return '<option value="' + j + '">' + esc(it.n) + '</option>'; }).join('') : '<option value="">Esta refeição está sem alimentos</option>'; }; $('pdR').onchange = enche;
        var i0 = refs(a).findIndex(function (r) { return opAtual(r).itens.length; }); $('pdR').value = String(Math.max(0, i0)); enche();
        $('pdOk').onclick = function () { var g = Math.round(n1(num($('pdG').value), 0, 2000)), i = +$('pdR').value, j = $('pdI').value; if (!(g > 0)) return toast('Informe a quantidade'); if (j === '') return toast('Escolha uma refeição com alimentos');
          var alvo = its(i)[+j], nome = refs(a)[i].nome || 'Refeição ' + (i + 1);
          emCada(a, i, function (op) { var it = op.itens.find(function (y) { return y.n === alvo.n; }); if (!it) return false; var s = itemDeFood(comida(p), g, 'g'); delete s.subs; it.subs = it.subs || []; it.subs.push(s); });
          responder(a, p, 'troca', 'Pode entrar no lugar de ' + alvo.n + ', em ' + nome + ': ' + g + ' ' + un(p) + '.' + ($('pdM').value.trim() ? ' ' + $('pdM').value.trim() : '')); }; } }); };
  ACT.pdNao = function (el) { var x = achar(el); if (!x) return; var a = x[0], p = x[1];
    openSheet({ title: 'Não liberar', body: '<p class="note" style="margin:0 0 12px">O plano não muda. O aluno vê a sua resposta no app.</p><div class="form"><label class="campo full">Motivo (opcional)<textarea id="pdM" rows="3" maxlength="300" placeholder="Ex.: tem muito açúcar para esta fase; prefira o iogurte natural do plano"></textarea></label></div>',
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="pdOk">Responder</button>',
      onMount: function () { $('pdOk').onclick = function () { responder(a, p, 'nao', $('pdM').value.trim()); }; } }); };

  /* aba com contador */
  var aba = ['ped', 'Pedidos', pane];
  Object.defineProperty(aba, 1, { get: function () { var a = null, n = 0; try { a = cur(); n = a && a.dieta && !a.dieta.off ? pendentes(a).length : 0; } catch (e) {} return 'Pedidos' + (n ? ' (' + n + ')' : ''); } });
  SL_ABAS_DIETA.push(aba);
  /* resposta para o app do aluno */
  var pa0 = SL_NUTRI.paraAluno;
  SL_NUTRI.paraAluno = function (a) { var R = {}; try { respondidos(a).slice(0, 12).forEach(function (x) { R[x.id] = { st: x.st, msg: x.msg || '' }; }); } catch (e) {}
    return pa0(a) + '<div class="sn-pr" hidden data-j="' + esc(JSON.stringify(R)) + '"></div>'; };
  SL_NUTRI.pedidos = pendentes;
  var css = document.createElement('style'); css.textContent = '.pd-c>small{display:block;font-size:12.5px;color:var(--ink-2)}.pd-c h3{margin:2px 0 10px}.pd-c .kv{font-size:19px;white-space:nowrap}.pd-c .note{margin-top:10px}.pd-c .btns{flex-wrap:wrap}.pd-s{display:block;font-weight:400;font-size:12.5px;color:var(--ink-2)}.rows .r b .pd-s{text-align:right}';
  document.head.appendChild(css);
})();
