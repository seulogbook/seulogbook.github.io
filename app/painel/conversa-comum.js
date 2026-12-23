/* Seu Logbook · conversa entre o aluno e o profissional: o que as duas telas têm em comum (desenho e lista de mensagens).
   Só texto. As cores vêm das variáveis do tema (vidro escuro, vidro claro e clássico, com qualquer cor de destaque). */
(function () {
  'use strict';
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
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
      h += '<div class="cv-m ' + (m.de === eu ? 'eu' : 'ele') + (ant === m.de ? ' jn' : '') + (fim ? ' fim' : '') + '"><span class="cv-t">' + E(m.txt) + '</span><span class="cv-h">' + hora(m.em) + '</span></div>';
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
  function ligar(raiz, enviar) {
    var f = raiz.querySelector('#cvF'), t = raiz.querySelector('#cvT'), b = raiz.querySelector('#cvS'); if (!f || !t) return;
    var ajusta = function () { t.style.height = 'auto'; t.style.height = Math.min(132, t.scrollHeight) + 'px'; b.disabled = !t.value.trim(); };
    t.addEventListener('input', ajusta);
    t.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener('submit', function (e) { e.preventDefault(); var v = t.value.replace(/\s+$/, '').replace(/^\s+/, ''); if (!v) return; t.value = ''; ajusta(); enviar(v.slice(0, 1000)); t.focus(); });
    ajusta();
  }
  function fundo(l) { if (l) l.scrollTop = l.scrollHeight; }

  var st = document.createElement('style');
  st.textContent = [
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
    '.cv-s{flex:none;width:46px;height:46px;border-radius:50%;border:0;display:grid;place-items:center;cursor:pointer;background:var(--accent,var(--sx-cta,#f2f4f8));color:var(--on-accent,var(--sx-cta-ink,#06070a));transition:transform .16s,opacity .18s}',
    '.cv-s svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.cv-s:disabled{opacity:.32;cursor:default}.cv-s:not(:disabled):active{transform:scale(.92)}',
    '@keyframes cvEntra{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}',
    '@media (prefers-reduced-motion:reduce){.cv-m{animation:none}.cv-l{scroll-behavior:auto}}',
    'html.gl-rm .cv-m{animation:none}'
  ].join('');
  document.head.appendChild(st);

  window.SL_conversa = { E: E, listaHTML: listaHTML, compositorHTML: compositorHTML, ligar: ligar, fundo: fundo, hora: hora, IC_CONVERSA: IC_CONVERSA };
})();
