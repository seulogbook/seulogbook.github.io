/* Seu Logbook · conversa entre o aluno e o profissional: o que as duas telas têm em comum (desenho e lista de mensagens).
   Só texto. As cores vêm das variáveis do tema (vidro escuro, vidro claro e clássico, com qualquer cor de destaque). */
(function () {
  'use strict';
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  /* filtro.js: cobre palavrão ao mostrar e barra ofensa, ameaça e conteúdo sexual ao enviar */
  var limpo = function (t) { return window.SL_filtro ? SL_filtro.limpar(t) : String(t == null ? '' : t); };
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  var diaDe = function (d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  function rotuloDia(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    var h = new Date(), o = new Date(h.getTime() - 864e5), k = diaDe(d);
    if (k === diaDe(h)) return 'Hoje';
    if (k === diaDe(o)) return 'Ontem';
    return d.getDate() + ' de ' + MES[d.getMonth()] + (d.getFullYear() !== h.getFullYear() ? ' de ' + d.getFullYear() : '');
  }
  var hora = function (iso) { var d = new Date(iso); return isNaN(d) ? '' : p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  var IC_ENVIAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg>';
  var IC_CONVERSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5a2.5 2.5 0 0 1 2.5-2.5h10a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-5.2L7.5 20v-4H7a2.5 2.5 0 0 1-2.5-2.5z"/></svg>';

  /* L: [{id, de:'a'|'p', txt, em}] em ordem de tempo. eu: de quem é a tela ('a' aluno, 'p' profissional). st: texto pequeno sob a última mensagem minha. */
  function listaHTML(L, eu, vazio, st) {
    if (!L.length) return '<div class="cv-vz">' + vazio + '</div>';
    var h = '', dia = '', ant = '', ultMinha = -1;
    L.forEach(function (m, i) { if (m.de === eu) ultMinha = i; });
    L.forEach(function (m, i) {
      var d = diaDe(new Date(m.em));
      if (d !== dia) { dia = d; ant = ''; h += '<div class="cv-d"><span>' + E(rotuloDia(m.em)) + '</span></div>'; }
      var prox = L[i + 1], fim = !prox || prox.de !== m.de || diaDe(new Date(prox.em)) !== d;
      if (String(m.txt || '').charAt(0) === '\u2063') { h += '<div class="cv-m sis"><span class="cv-t">' + E(String(m.txt).slice(1)) + '</span><span class="cv-h">' + hora(m.em) + '</span></div>'; ant = ''; return; }
      h += '<div class="cv-m ' + (m.de === eu ? 'eu' : 'ele') + (ant === m.de ? ' jn' : '') + (fim ? ' fim' : '') + '"><span class="cv-t">' + E(limpo(m.txt)) + '</span><span class="cv-h">' + hora(m.em) + '</span></div>';
      if (i === ultMinha && st) h += '<div class="cv-st">' + E(st) + '</div>';
      ant = m.de;
    });
    return h;
  }
  function compositorHTML(dica, travado) {
    return '<form class="cv-c" id="cvF" autocomplete="off"><textarea id="cvT" rows="1" maxlength="1000" placeholder="' + E(dica) + '" aria-label="' + E(dica) + '"' + (travado ? ' disabled' : '') + '></textarea>' +
      '<button class="cv-s" id="cvS" type="submit" aria-label="Enviar mensagem" disabled>' + IC_ENVIAR + '</button></form>';
  }
  /* liga o campo: cresce com o texto, Enter envia no computador (Shift+Enter quebra a linha), botão só acende com texto */
  /* "chave" guarda neste aparelho o que a pessoa estava escrevendo: se o celular fechar o app no meio, a mensagem volta (vale 3 dias) */
  function ligar(raiz, enviar, chave) {
    var f = raiz.querySelector('#cvF'), t = raiz.querySelector('#cvT'), b = raiz.querySelector('#cvS'); if (!f || !t) return;
    var K = chave ? 'sl.cvRasc.' + chave : '', guarda = function () { if (!K) return; try { if (t.value.trim()) localStorage.setItem(K, JSON.stringify({ t: t.value.slice(0, 1000), em: Date.now() })); else localStorage.removeItem(K); } catch (e) {} };
    if (K && !t.disabled && !t.value) { try { var r0 = JSON.parse(localStorage.getItem(K) || 'null'); if (r0 && r0.t && Date.now() - r0.em < 3 * 864e5) t.value = String(r0.t).slice(0, 1000); else if (r0) localStorage.removeItem(K); } catch (e) {} }
    var ajusta = function () { t.style.height = 'auto'; t.style.height = Math.min(132, t.scrollHeight) + 'px'; b.disabled = !t.value.trim(); };
    t.addEventListener('input', function () { barrada(f, false); ajusta(); guarda(); });
    t.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener('submit', function (e) { e.preventDefault(); var v = t.value.replace(/\s+$/, '').replace(/^\s+/, ''); if (!v) return;
      var r = window.SL_filtro ? SL_filtro.conferir(v.slice(0, 1000)) : { ok: true, txt: v.slice(0, 1000) };
      if (!r.ok) { barrada(f, true); t.focus(); return; }
      barrada(f, false); t.value = ''; ajusta(); guarda(); enviar(r.txt); t.focus(); });
    ajusta();
  }
  /* aviso logo acima do campo quando o filtro segura a mensagem; o texto fica no campo para a pessoa mudar */
  function barrada(f, sim) {
    var a = f.parentNode && f.parentNode.querySelector('.cv-av'); if (!sim) { if (a) { a.remove(); window.dispatchEvent(new Event('resize')); } return; }
    if (!a) { a = document.createElement('p'); a.className = 'cv-av'; a.setAttribute('role', 'alert'); f.parentNode.insertBefore(a, f); }
    a.textContent = SL_filtro.aviso; window.dispatchEvent(new Event('resize'));
  }
  function fundo(l) { if (l) l.scrollTop = l.scrollHeight; }

  /* ---- menu da conversa: bloquear e denunciar (exigência das lojas para conversa entre usuários) ---- */
  var IC_MAIS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>';
  var URL_SB = 'https://qhtewuqonbqzbuwbgxgz.supabase.co', CHAVE = 'sb_publishable_0hY5tbdjpAtFvuPHhGOsuQ_ySBGCR-5';
  var MARCA_CTL = '\u2063';   /* mensagens de sistema (bloqueio) começam com este caractere invisível */
  /* folha pequena, por cima de tudo: o = { titulo, html, botoes: [{ t, cls, f(folha) -> false para não fechar }] } */
  function folha(o) {
    var ant = document.activeElement, x = document.createElement('div'); x.className = 'cvz'; x.setAttribute('role', 'dialog'); x.setAttribute('aria-modal', 'true'); x.setAttribute('aria-label', o.titulo);
    x.innerHTML = '<div class="cvz-c"><h3>' + E(o.titulo) + '</h3><div class="cvz-b">' + (o.html || '') + '</div><div class="cvz-bt"></div></div>';
    var fechar = function () { document.removeEventListener('keydown', tecla, true); x.remove(); try { if (ant && ant.focus) ant.focus(); } catch (e) {} };
    var tecla = function (e) { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } };
    (o.botoes || []).forEach(function (b) { var el = document.createElement('button'); el.type = 'button'; el.className = 'cvz-x ' + (b.cls || ''); el.textContent = b.t; el.onclick = function () { if (!b.f || b.f(x, fechar) !== false) fechar(); }; x.querySelector('.cvz-bt').appendChild(el); });
    x.addEventListener('click', function (e) { if (e.target === x) fechar(); });
    document.addEventListener('keydown', tecla, true);
    document.body.appendChild(x);
    var pri = x.querySelector('input,textarea,button'); if (pri) try { pri.focus(); } catch (e) {}
    return { el: x, fechar: fechar };
  }
  var MOTIVOS = ['Ofensa, ameaça ou assédio', 'Conteúdo sexual ou impróprio', 'Golpe ou pedido de dinheiro', 'Outro motivo'];
  /* o = { lado: 'a' | 'p', consultoria, ref, mensagens: [{de, txt, em}], aviso(texto) } · a denúncia vai para a equipe do Seu Logbook, nunca para a outra pessoa */
  function denunciar(o) {
    folha({ titulo: 'Denunciar esta conversa',
      html: '<p>A denúncia vai para a equipe do Seu Logbook, não para a outra pessoa. As últimas mensagens da conversa vão junto, para a análise.</p>' +
        '<div class="cvz-op" role="radiogroup" aria-label="Motivo">' + MOTIVOS.map(function (m, i) { return '<label><input type="radio" name="cvMot" value="' + E(m) + '"' + (i ? '' : ' checked') + '><span>' + E(m) + '</span></label>'; }).join('') + '</div>' +
        '<textarea id="cvDet" rows="3" maxlength="1000" placeholder="Conte o que aconteceu (opcional)" aria-label="Conte o que aconteceu (opcional)"></textarea><p class="cvz-er" id="cvDer" role="alert" hidden></p>',
      botoes: [{ t: 'Cancelar' }, { t: 'Enviar denúncia', cls: 'pri', f: function (x, fechar) {
        var bt = x.querySelector('.cvz-x.pri'), er = x.querySelector('#cvDer'), mot = (x.querySelector('input[name=cvMot]:checked') || {}).value || MOTIVOS[3];
        if (bt.disabled) return false; bt.disabled = true; bt.textContent = 'Enviando'; er.hidden = true;
        var corpo = { lado: o.lado, motivo: mot, detalhe: (x.querySelector('#cvDet').value || '').trim().slice(0, 1000) || null,
          mensagens: (o.mensagens || []).slice(-30).map(function (m) { return { de: m.de, txt: String(m.txt || '').slice(0, 1000), em: m.em }; }),
          consultoria: String(o.consultoria || '').slice(0, 120) || null, ref: String(o.ref || '').slice(0, 80) || null };
        var cab = { 'Content-Type': 'application/json', apikey: CHAVE, Authorization: 'Bearer ' + CHAVE, Prefer: 'return=minimal' };
        try { if (o.lado === 'p') { var ses = JSON.parse(localStorage.getItem('sb-qhtewuqonbqzbuwbgxgz-auth-token') || 'null'); if (ses && ses.access_token) cab.Authorization = 'Bearer ' + ses.access_token; } } catch (e) {}
        fetch(URL_SB + '/rest/v1/denuncias', { method: 'POST', headers: cab, body: JSON.stringify(corpo) }).then(function (r) {
          if (!r.ok) throw new Error('http ' + r.status);
          fechar(); folha({ titulo: 'Denúncia enviada', html: '<p>Recebemos a sua denúncia. A equipe do Seu Logbook analisa e pode suspender a conta de quem descumpre as regras de uso.</p><p>Se quiser parar de receber mensagens agora, use Bloquear no mesmo menu.</p>', botoes: [{ t: 'Fechar', cls: 'pri' }] });
        }).catch(function () { bt.disabled = false; bt.textContent = 'Enviar denúncia'; er.textContent = navigator.onLine === false ? 'Sem internet. Tente de novo quando a conexão voltar.' : 'Não foi possível enviar agora. Tente de novo em instantes.'; er.hidden = false; });
        return false; } }] });
  }
  /* menu de três pontos: itens = [{ t, s (linha de apoio), perigo, f }] */
  function menu(itens) {
    var F = folha({ titulo: 'Conversa', html: '<div class="cvz-mn"></div>', botoes: [{ t: 'Fechar' }] });
    itens.forEach(function (it) { var b = document.createElement('button'); b.type = 'button'; b.className = 'cvz-it' + (it.perigo ? ' cvp' : ''); b.innerHTML = '<b>' + E(it.t) + '</b>' + (it.s ? '<span>' + E(it.s) + '</span>' : ''); b.onclick = function () { F.fechar(); it.f(); }; F.el.querySelector('.cvz-mn').appendChild(b); });
    var pri = F.el.querySelector('.cvz-it'); if (pri) try { pri.focus(); } catch (e) {}
  }

  var st = document.createElement('style');
  st.textContent = [
    '.cvz{position:fixed;inset:0;z-index:2147483200;display:flex;align-items:flex-end;justify-content:center;padding:14px;padding-bottom:calc(14px + env(safe-area-inset-bottom,0px));background:rgba(4,6,12,.62);animation:cvFo .18s ease both}',
    '@media(min-width:700px){.cvz{align-items:center}}',
    '.cvz-c{width:100%;max-width:440px;max-height:calc(100dvh - 40px);overflow:auto;box-sizing:border-box;padding:20px 18px 16px;border-radius:24px;background:linear-gradient(var(--sx-sheet,rgba(12,14,20,.97)),var(--sx-sheet,rgba(12,14,20,.97))),var(--cv-base,#0c0e14);color:var(--sx-ink,var(--ink));border:1px solid var(--sx-edge,var(--rule));box-shadow:0 24px 70px rgba(0,0,0,.5);font-size:15px;line-height:1.45}',
    'html:is(.gl-papel,:not(.gl)) .cvz{--cv-base:#fafaf8}','html:not(.gl) .cvz-c{background:#fff}',
    '.cvz-c h3{margin:0 0 8px;font-size:18px;font-weight:600;letter-spacing:-.01em;color:inherit}.cvz-b p{margin:0 0 10px;color:var(--sx-mut,var(--ink-2))}.cvz-b a{color:inherit}',
    '.cvz-bt{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}',
    '.cvz .cvz-x{min-height:44px;padding:0 18px;border-radius:999px;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,transparent);color:inherit;box-shadow:none;font:600 14px/1 inherit;font-family:inherit;cursor:pointer}',
    '.cvz .cvz-x.pri{background:var(--accent,var(--sx-cta,#f2f4f8));color:var(--on-accent,var(--sx-cta-ink,#06070a));border-color:transparent}',
    '.cvz .cvz-x.cvp{background:#e5484d;border-color:#e5484d;color:#fff}.cvz .cvz-x:disabled{opacity:.55;cursor:default}',
    '.cvz-op{display:grid;gap:2px;margin:4px 0 10px}.cvz-op label{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer}.cvz-op input{width:20px;height:20px;flex:none;accent-color:var(--accent,#8fa6ff)}',
    '.cvz-c textarea{display:block;width:100%;box-sizing:border-box;padding:11px 13px;border-radius:14px;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,transparent);color:inherit;font:inherit;resize:vertical}',
    '.cvz-er{margin:8px 0 0!important;color:#e5484d!important;font-weight:600}',
    '.cvz-mn{display:grid;gap:8px}.cvz-it{display:block;width:100%;text-align:left;padding:13px 15px;border-radius:16px;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,transparent);color:inherit;font:inherit;cursor:pointer}',
    '.cvz-it b{display:block;font-weight:600}.cvz-it span{display:block;margin-top:2px;font-size:13px;color:var(--sx-mut,var(--ink-2))}.cvz-it.cvp b{color:#e5484d}',
    '.cv-mais{flex:none;width:42px;height:42px;border-radius:50%;border:1px solid var(--sx-edge,var(--rule,rgba(128,134,150,.4)));background:var(--sx-glass,var(--card,transparent));color:inherit;display:grid;place-items:center;cursor:pointer;margin-left:auto}.cv-mais svg{width:20px;height:20px;fill:currentColor}',
    '.cv-bq{margin:0;padding:14px 16px calc(14px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--sx-edge,var(--rule,rgba(128,134,150,.3)));display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap;font-size:14px;color:var(--sx-mut,var(--ink-2))}',
    '.cv-bq button{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--sx-edge,var(--rule,rgba(128,134,150,.5)));background:none;color:var(--sx-ink,var(--ink));font:600 14px/1 inherit;font-family:inherit;cursor:pointer}',
    '.cv-m.sis{align-self:center;max-width:90%;background:none;border:1px dashed var(--sx-edge,var(--rule,rgba(128,134,150,.5)));color:var(--sx-mut,var(--ink-2));font-size:13px;text-align:center;border-radius:14px}.cv-m.sis .cv-h{text-align:center}',
    '@keyframes cvFo{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion:reduce){.cvz{animation:none}}',
    '.cv-l{display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:10px 14px 14px;scroll-behavior:smooth}',
    '.cv-d{align-self:center;margin:14px 0 8px}.cv-d span{font:500 10px/1 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--sx-mut,var(--ink-2));padding:6px 11px;border-radius:999px;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,var(--card))}',
    '.cv-m{position:relative;max-width:min(82%,520px);margin-top:10px;padding:9px 13px 7px;border-radius:19px;font-size:15px;line-height:1.42;overflow-wrap:anywhere;animation:cvEntra .28s cubic-bezier(.2,.8,.2,1) both}',
    '.cv-m.jn{margin-top:3px}.cv-t{white-space:pre-wrap}',
    '.cv-m.eu{align-self:flex-end;background:var(--accent,var(--sx-cta,#f2f4f8));color:var(--on-accent,var(--sx-cta-ink,#06070a))}',
    '.cv-m.ele{align-self:flex-start;background:var(--sx-card,var(--card,#fff));color:var(--sx-ink,var(--ink));border:1px solid var(--sx-edge,var(--rule));-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}',
    '.cv-m.eu.fim{border-bottom-right-radius:7px}.cv-m.ele.fim{border-bottom-left-radius:7px}',
    '.cv-h{display:block;margin-top:2px;text-align:right;font:500 9.5px/1.2 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.06em;opacity:.58}',
    '.cv-st{align-self:flex-end;margin:4px 4px 0 0;font:500 9.5px/1 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--sx-mut,var(--ink-2))}',
    '.cv-vz{margin:auto;max-width:300px;text-align:center;color:var(--sx-mut,var(--ink-2));font-size:14px;line-height:1.5;padding:28px 8px}.cv-vz b{display:block;color:var(--sx-ink,var(--ink));font-size:19px;font-weight:500;letter-spacing:-.01em;margin-bottom:6px}',
    '.cv-c{display:flex;align-items:flex-end;gap:8px;padding:10px 12px;border-top:1px solid var(--sx-edge,var(--rule))}',
    '.cv-c textarea{flex:1;min-width:0;resize:none;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,var(--paper));color:var(--sx-ink,var(--ink));border-radius:22px;padding:11px 15px;font:inherit;font-size:16px;line-height:1.35;max-height:132px;outline:none;transition:border-color .18s}',
    '.cv-c textarea:focus,.cv-c textarea:focus-visible{outline:0;box-shadow:none;border-color:var(--sx-edge2,var(--ink-3))}.cv-c textarea::placeholder{color:var(--sx-mut,var(--ink-3));opacity:.8}',
    '.cv-av{margin:0;padding:11px 16px;border-top:1px solid var(--sx-edge,var(--rule));background:rgba(229,72,77,.14);color:var(--sx-ink,var(--ink));font-size:14px;line-height:1.4}.cvx .cv-av{width:100%;max-width:760px;margin:0 auto;box-sizing:border-box}.cv-av + .cv-c{border-top:0}',
    '.cv-s{flex:none;width:46px;height:46px;border-radius:50%;border:0;display:grid;place-items:center;cursor:pointer;background:var(--accent,var(--sx-cta,#f2f4f8));color:var(--on-accent,var(--sx-cta-ink,#06070a));transition:transform .16s,opacity .18s}',
    '.cv-s svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.cv-s:disabled{opacity:.32;cursor:default}.cv-s:not(:disabled):active{transform:scale(.92)}',
    '@keyframes cvEntra{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}',
    '@media (prefers-reduced-motion:reduce){.cv-m{animation:none}.cv-l{scroll-behavior:auto}}',
    'html.gl-rm .cv-m{animation:none}'
  ].join('');
  document.head.appendChild(st);

  window.SL_conversa = { E: E, limpo: limpo, listaHTML: listaHTML, compositorHTML: compositorHTML, ligar: ligar, fundo: fundo, hora: hora, IC_CONVERSA: IC_CONVERSA, IC_MAIS: IC_MAIS, MARCA_CTL: MARCA_CTL, folha: folha, menu: menu, denunciar: denunciar };
})();
