/* Seu Logbook · plano vencido no app do aluno.
   A página do aluno traz SNAP.vc = { d: vencimento, t: dias de tolerância, p: 1 se o profissional escolheu pausar }.
   Passada a tolerância sem a renovação, o app mostra só a tela "Seu acompanhamento está pausado", com o pagamento (se o
   profissional recebe pelo app) e a conversa. Nada é apagado. Quem toca em "Já paguei" segue liberado por 2 dias, até a equipe conferir. */
(function () {
  'use strict';
  if (typeof SNAP === 'undefined' || typeof montar !== 'function') return;
  var SEMPAG = document.documentElement.classList.contains('nativo-ios'); /* no iPhone não há pagamento dentro do app */
  var D = document, $ = function (id) { return D.getElementById(id); };
  var hoje = function () { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  var dias = function (a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); };
  var mais = function (s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); var p = function (x) { return (x < 10 ? '0' : '') + x; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  var br = function (d) { var p = String(d || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; };
  var PAUSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/></svg>';
  function est() {
    var v = SNAP && SNAP.vc; if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v.d || '')) return null;
    var at = dias(v.d, hoje()), t = Math.max(0, +v.t || 0), inf = null; try { inf = LS.get('pgInf.' + v.d, null); } catch (e) {} if (!inf && SNAP.pag && SNAP.pag.inf) inf = SNAP.pag.inf;
    var graca = !!(inf && inf.data && dias(inf.data, hoje()) <= 2);
    return { venc: v.d, atraso: at, vale: !!v.p, pausado: !!v.p && at > t && !graca, pausaEm: mais(v.d, t + 1), inf: inf, graca: graca };
  }
  function soltar() { var x = $('vcx'); if (!x) return; var pg = $('pagSec'), pf = D.querySelector('#app .pg-f'); if (pg && pf && x.contains(pg)) pf.insertAdjacentElement('afterbegin', pg); x.remove(); D.documentElement.classList.remove('vc-pausa'); }
  function tela(s) {
    var x = $('vcx'); if (x && x._v === s.venc) return; if (x) soltar();
    x = D.createElement('div'); x.className = 'vcx'; x.id = 'vcx'; x._v = s.venc; x.setAttribute('role', 'dialog'); x.setAttribute('aria-modal', 'true'); x.setAttribute('aria-labelledby', 'vcT');
    x.innerHTML = '<div class="vc-in"><span class="vc-ic">' + PAUSA + '</span><span class="vc-k">Plano vencido em ' + br(s.venc) + '</span><h2 id="vcT" tabindex="-1">Seu acompanhamento está pausado.</h2>' +
      '<p>Seus treinos, registros e evolução continuam guardados. Tudo volta assim que a renovação for confirmada pela sua equipe.</p>' +
      (s.inf ? '<p class="vc-n">Você informou o pagamento em ' + br(s.inf.data) + ' e a equipe ainda não confirmou. Fale com ela pela conversa.</p>' : '') +
      '<div id="vcPg"></div>' + (SNAP.pag && !SEMPAG ? '' : '<p class="vc-n">Combine a renovação com a sua equipe.</p>') +
      (window.SL_conversaAluno ? '<button type="button" class="vc-bt" id="vcCv">Falar com a equipe</button>' : '') + '</div>';
    D.body.appendChild(x); var pg = $('pagSec'); if (pg) $('vcPg').appendChild(pg);
    var b = $('vcCv'); if (b) b.onclick = function () { try { window.SL_conversaAluno.abrir(); } catch (e) {} };
    x.addEventListener('click', function () { setTimeout(aplicar, 500); });
    D.documentElement.classList.add('vc-pausa'); try { $('vcT').focus({ preventScroll: true }); } catch (e) {}
  }
  function cartao(s) {
    var cx = $('vcAv'); if (!cx) { var mg = $('mgAv'); if (!mg) return; cx = D.createElement('div'); cx.id = 'vcAv'; mg.after(cx); }
    var h = '';
    if (s && s.vale && !s.pausado && !s.graca && s.atraso >= -3) {
      var t = SNAP.pag ? '' : '<b>' + (s.atraso < 0 ? 'Seu plano vence em ' + br(s.venc) : s.atraso === 0 ? 'Seu plano vence hoje' : 'Seu plano venceu em ' + br(s.venc)) + '.</b> ';
      h = '<div class="vc-c" role="status">' + PAUSA + '<span>' + t + 'O app será pausado em ' + br(s.pausaEm) + ' se a renovação não for confirmada. Nada é apagado.</span></div>';
    }
    if (cx._h === h) return; cx._h = h; cx.innerHTML = h;
  }
  function aplicar() { var s = est(); if (s && s.pausado) tela(s); else soltar(); cartao(s); }
  var m0 = montar; montar = function () { var r = m0.apply(this, arguments); try { aplicar(); } catch (e) {} return r; };
  D.addEventListener('visibilitychange', function () { if (!D.hidden) setTimeout(aplicar, 1200); });

  var st = D.createElement('style');
  st.textContent = [
    '.vcx{position:fixed;left:0;right:0;top:0;height:100dvh;z-index:110;isolation:isolate;overflow-y:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(var(--sx-sheet,rgba(12,14,20,.97)),var(--sx-sheet,rgba(12,14,20,.97))),var(--cv-base,#0c0e14);color:var(--sx-ink,var(--ink))}',
    '.vcx::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(120% 46% at 50% -6%,rgba(var(--acr,143,166,255),.2),transparent 62%)}html:not(.gl) .vcx{background:#f4f4f1}html:not(.gl) .vcx::before{display:none}html:is(.gl-papel,:not(.gl)) .vcx{--cv-base:#fafaf8}',
    'html.vc-pausa,html.vc-pausa body{overflow:hidden}',
    '.vc-in{max-width:520px;margin:0 auto;padding:calc(env(safe-area-inset-top,0px) + 44px) 20px calc(env(safe-area-inset-bottom,0px) + 32px)}',
    '.vc-ic{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:var(--accent);color:var(--on-accent)}.vc-ic svg,.vc-c svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}',
    '.vc-k{display:block;margin-top:18px;font:500 10.5px/1.3 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--sx-mut,var(--ink-2))}',
    '.vc-in h2{margin:6px 0 0;font-size:28px;line-height:1.1;font-weight:600;letter-spacing:-.02em}.vcx .vc-in h2:focus,.vcx .vc-in h2:focus-visible{outline:none!important;box-shadow:none!important}.vc-in p{margin:12px 0 0;font-size:15.5px;line-height:1.5;color:var(--sx-mut,var(--ink-2))}',
    '.vc-n{padding:12px 14px;border-radius:16px;border:1px solid var(--sx-edge2,var(--rule));background:var(--sx-glass,transparent);color:var(--sx-ink,var(--ink))!important;font-size:14.5px!important}',
    '#vcPg{margin-top:18px}#vcPg:empty{display:none}#vcPg .pgs{margin:0}',
    '.vc-bt{display:block;width:100%;min-height:52px;margin-top:16px;border-radius:16px;border:1px solid var(--sx-edge2,var(--rule));background:var(--sx-glass,transparent);color:inherit;font:600 15.5px/1 inherit;font-family:inherit;cursor:pointer}',
    '.vc-c{display:flex;gap:12px;align-items:flex-start;margin:0 0 14px;padding:14px 16px;border-radius:18px;border:1px solid var(--sx-edge2,var(--rule));background:var(--sx-card,var(--card));font-size:14.5px;line-height:1.45}.vc-c svg{flex:none;margin-top:1px;color:var(--accent)}.vc-c b{font-weight:600}'
  ].join('');
  D.head.appendChild(st);
  try { aplicar(); } catch (e) {}
  window.SL_vencAluno = { estado: est, aplicar: aplicar };
})();
