/* Seu Logbook · premiação no app do aluno: cartão na tela inicial e tela com a posição, o ranking, o prêmio e as regras.
   Os números vêm na página do aluno (SNAP.prem), calculados no painel do profissional. Só leitura. */
(function () {
  'use strict';
  if (typeof SNAP === 'undefined') return;
  var D = document, $ = function (id) { return D.getElementById(id); };
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var TROFEU = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4"/><path d="M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4"/><path d="M8.5 20h7"/><path d="M10 17h4"/></svg>';
  var REGRAS = [['tr', 'Treino registrado'], ['dt', 'Dia com todas as refeições marcadas'], ['hb', 'Dia com todos os hábitos'], ['fb', 'Feedback da semana enviado']];
  var hoje = function () { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  var dias = function (a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); };
  var dataBR = function (d) { var p = String(d || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; };
  var P = function () { var p = SNAP && SNAP.prem; return p && p.id && p.eu ? p : null; };
  function prazo(p) { var h = hoje(), n = dias(h, p.fim); return p.fim < h ? 'Terminou em ' + dataBR(p.fim) : p.ini > h ? 'Começa em ' + dataBR(p.ini) : n === 0 ? 'Termina hoje' : 'Faltam ' + n + (n === 1 ? ' dia' : ' dias'); }
  function numeros(p) {
    var falta = p.mod === 'meta' ? Math.max(0, p.meta - p.eu.pts) : Math.max(0, (p.lider || 0) - p.eu.pts);
    var c = p.mod === 'meta'
      ? [[p.eu.pts, 'pontos'], [p.meta, 'meta'], [falta ? falta : 'feito', falta ? 'faltam' : 'meta batida']]
      : [[p.eu.pos + 'º', 'sua posição'], [p.eu.pts, 'pontos'], [p.eu.pos === 1 ? 'líder' : falta, p.eu.pos === 1 ? 'você está na frente' : 'para o 1º']];
    return '<div class="pm-g">' + c.map(function (x) { return '<div><b>' + E(x[0]) + '</b><span>' + E(x[1]) + '</span></div>'; }).join('') + '</div>';
  }
  var premio = function (p, dica) { return '<div class="pm-pr"><b>' + E(p.mod === 'meta' ? 'Quem chegar a ' + p.meta + ' pontos: ' + (p.p1 || 'prêmio a combinar') : '1º lugar: ' + (p.p1 || 'prêmio a combinar')) + '</b><span>' + E(dica || p.po || '') + '</span></div>'; };

  function cartao() {
    var cx = $('pmAv'); if (!cx) { var mg = $('mgAv'); if (!mg) return; cx = D.createElement('div'); cx.id = 'pmAv'; mg.after(cx); }
    var p = P(), h = !p ? '' : '<button class="pm-c" id="pmC" type="button" aria-label="Premiação ' + E(p.nome) + ': ver detalhes"><span class="pm-top"><span class="pm-ic">' + TROFEU + '</span><span><span class="pm-k">Premiação · ' + E(prazo(p)) + '</span><span class="pm-t">' + E(p.nome) + '</span></span></span>' + numeros(p) + premio(p, 'Toque para ver ' + (p.top && p.top.length ? 'o ranking e ' : '') + 'as regras') + '</button>';
    if (cx._h === h) return; cx._h = h; cx.innerHTML = h;
    var b = $('pmC'); if (b) b.onclick = abrir;
  }
  function abrir() {
    var p = P(); if (!p || $('pmx')) return;
    var pct = p.mod === 'meta' ? Math.min(100, Math.round(p.eu.pts / Math.max(1, p.meta) * 100)) : Math.min(100, Math.round(p.eu.pts / Math.max(1, p.lider || 1) * 100));
    var x = D.createElement('div'); x.className = 'pmx'; x.id = 'pmx'; x.setAttribute('role', 'dialog'); x.setAttribute('aria-modal', 'true'); x.setAttribute('aria-label', 'Premiação ' + p.nome);
    x.innerHTML = '<header class="pmx-h"><button class="pmx-v" id="pmV" type="button" aria-label="Voltar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><span class="pm-ic">' + TROFEU + '</span><div class="pmx-n"><b>' + E(p.nome) + '</b><small>Premiação · ' + E(prazo(p)) + '</small></div></header>' +
      '<div class="pmx-b">' + numeros(p) + '<div class="pm-b" role="img" aria-label="' + pct + '% ' + (p.mod === 'meta' ? 'da meta' : 'dos pontos do líder') + '"><u style="width:' + pct + '%"></u></div>' + premio(p) +
      (p.top && p.top.length ? '<h3>Ranking</h3><div class="pm-rk">' + p.top.map(function (r) { return '<div class="pm-l' + (r.eu ? ' eu' : '') + '"><i>' + r.p + 'º</i><b>' + (r.eu ? 'Você' : E(r.n)) + '<small>' + E(r.det) + '</small></b><span>' + r.pts + ' pts</span></div>'; }).join('') + '</div>' : '<h3>Sua pontuação</h3><div class="pm-rk"><div class="pm-l eu"><i>' + p.eu.pos + 'º</i><b>Você<small>' + E(p.eu.det) + '</small></b><span>' + p.eu.pts + ' pts</span></div></div><p class="pm-n">' + p.n + ' participantes. Nesta premiação cada um vê só a própria posição.</p>') +
      '<h3>Como pontuar</h3><div class="pm-rg">' + REGRAS.filter(function (r) { return +(p.pts || {})[r[0]] > 0; }).map(function (r) { return '<div><span>' + r[1] + '</span><b>' + p.pts[r[0]] + ' pts</b></div>'; }).join('') + '</div>' +
      '<p class="pm-n">De ' + dataBR(p.ini) + ' a ' + dataBR(p.fim) + '. Os pontos vêm dos seus registros no app. O placar é atualizado pela sua equipe' + (SNAP.pubEm ? '; última atualização em ' + new Date(SNAP.pubEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '') + '.</p></div>';
    D.body.appendChild(x); $('pmV').onclick = fechar; requestAnimationFrame(function () { x.classList.add('on'); });
    try { history.pushState({ pm: 1 }, ''); } catch (e) {}
  }
  function fechar(deVolta) { var x = $('pmx'); if (!x) return; x.classList.remove('on'); setTimeout(function () { x.remove(); }, 260); if (deVolta !== true) { try { if (history.state && history.state.pm) history.back(); } catch (e) {} } }
  window.addEventListener('popstate', function () { if ($('pmx')) fechar(true); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('pmx')) fechar(); });
  var app = $('app'); if (app) new MutationObserver(cartao).observe(app, { childList: true, subtree: true });
  D.addEventListener('visibilitychange', function () { if (!D.hidden) setTimeout(cartao, 1500); });
  cartao();

  var st = D.createElement('style');
  st.textContent = [
    '.pm-c{display:block;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;margin:0 0 14px;padding:16px;border-radius:22px;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-card,var(--card));-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}',
    '.pm-top{display:flex;align-items:center;gap:12px}.pm-top>span:last-child{display:block;min-width:0}.pm-ic{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:var(--on-accent)}.pm-ic svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
    '.pm-k{display:block;font:500 10px/1.3 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--sx-mut,var(--ink-2))}.pm-t{display:block;font-size:21px;font-weight:600;letter-spacing:-.01em;margin:3px 0 0}',
    '.pm-g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}.pm-g div{padding:11px 10px;border-radius:14px;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,transparent);min-width:0}',
    '.pm-g b{display:block;font-size:22px;font-weight:600;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pm-g span{display:block;font:500 9.5px/1.3 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--sx-mut,var(--ink-2));margin-top:3px}',
    '.pm-pr{margin-top:12px;padding:12px 14px;border-radius:16px;border:1px solid var(--sx-edge2,var(--rule));background:var(--sx-glass,var(--paper))}.pm-pr b{display:block;font-size:15px}.pm-pr span{display:block;font-size:13px;color:var(--sx-mut,var(--ink-2));margin-top:2px}.pm-pr span:empty{display:none}',
    '.pm-rk{display:grid;gap:6px;margin-top:10px}.pm-l{display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,transparent)}',
    '.pm-l i{font-style:normal;font:600 13px "JetBrains Mono",ui-monospace,monospace;color:var(--sx-mut,var(--ink-2))}.pm-l b{font-weight:600;font-size:15px;min-width:0}.pm-l span{font:600 14px "JetBrains Mono",ui-monospace,monospace;white-space:nowrap}.pm-l small{display:block;font-size:12px;font-weight:400;color:var(--sx-mut,var(--ink-2));margin-top:1px}',
    '.pm-l.eu{background:var(--accent);color:var(--on-accent);border-color:transparent}.pm-l.eu i,.pm-l.eu small{color:inherit;opacity:.75}',
    '.pm-b{height:8px;border-radius:99px;background:var(--sx-edge,var(--rule));overflow:hidden;margin-top:12px}.pm-b u{display:block;height:100%;border-radius:99px;background:var(--accent);transition:width .6s cubic-bezier(.2,.8,.2,1)}',
    '.pm-rg{display:grid;margin-top:6px}.pm-rg div{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--sx-edge,var(--rule));font-size:14px}.pm-rg div:last-child{border:0}.pm-rg b{font:600 13px "JetBrains Mono",ui-monospace,monospace;white-space:nowrap}',
    '.pm-n{font-size:12.5px;line-height:1.5;color:var(--sx-mut,var(--ink-2));margin:12px 0 0}',
    '.pmx{position:fixed;left:0;right:0;top:0;height:100dvh;z-index:120;isolation:isolate;display:flex;flex-direction:column;background:linear-gradient(var(--sx-sheet,rgba(12,14,20,.97)),var(--sx-sheet,rgba(12,14,20,.97))),var(--cv-base,#0c0e14);color:var(--sx-ink,var(--ink));opacity:0;transform:translateY(22px);transition:opacity .26s ease,transform .3s cubic-bezier(.2,.8,.2,1)}.pmx.on{opacity:1;transform:none}',
    '.pmx::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(120% 46% at 50% -6%,rgba(var(--acr,143,166,255),.2),transparent 62%)}html:not(.gl) .pmx{background:#f4f4f1}html:not(.gl) .pmx::before{display:none}',
    '.pmx-h{display:flex;align-items:center;gap:11px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 12px;border-bottom:1px solid var(--sx-edge,var(--rule))}',
    '.pmx-v{flex:none;width:42px;height:42px;border-radius:50%;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,var(--card));color:inherit;display:grid;place-items:center;cursor:pointer}.pmx-v svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.pmx-n{min-width:0}.pmx-n b{display:block;font-size:17px;font-weight:600;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pmx-n small{display:block;margin-top:2px;font:500 10px/1 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--sx-mut,var(--ink-2))}',
    '.pmx-b{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;width:100%;max-width:760px;margin:0 auto;box-sizing:border-box;padding:4px 16px calc(28px + env(safe-area-inset-bottom,0px) + var(--sl-inf,0px))}',
    '.pmx-b h3{margin:22px 0 0;font:500 10px/1 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--sx-mut,var(--ink-2))}',
    'html:is(.gl-papel,:not(.gl)) .pmx{--cv-base:#fafaf8}',
    '@media (prefers-reduced-motion:reduce){.pmx{transition:none;transform:none}}'
  ].join('');
  D.head.appendChild(st);
})();
