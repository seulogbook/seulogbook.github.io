/* Seu Logbook · conversa com a equipe no app do aluno.
   O aluno escreve; a mensagem vai pela mesma fila dos registros (tipo "msg") e o profissional responde pelo painel.
   As mensagens já entregues vêm na página do aluno (SNAP.chat, publicado pelo painel); as que ainda não chegaram lá ficam no aparelho. */
(function () {
  'use strict';
  if (typeof SNAP === 'undefined' || typeof enfileirar !== 'function' || !window.SL_conversa) return;
  var C = window.SL_conversa, E = C.E, D = document;
  var $ = function (id) { return D.getElementById(id); };
  var aberta = false, vigia = 0;

  var pend = function () { var p = LS.get('cvPend', []); return Array.isArray(p) ? p : []; };
  var chat = function () { return (SNAP && SNAP.chat) || {}; };
  /* bloqueio: o aluno bloqueia a equipe neste aparelho (cvBloq = quando); a equipe pode pausar a conversa (chat.b) */
  var bloq = function () { return String(LS.get('cvBloq', '') || ''); };
  var pausada = function () { return !!chat().b; };
  function mensagens() {
    var S = (chat().m || []).map(function (m) { return { id: m.i, de: m.d, txt: m.t, em: m.e }; }), tem = {};
    S.forEach(function (m) { tem[m.id] = 1; });
    var bq = bloq(); if (bq) S = S.filter(function (m) { return m.de !== 'p' || m.em <= bq; });
    var P = pend().filter(function (m) { return !tem[m.id]; });
    if (P.length !== pend().length) LS.set('cvPend', P);
    return S.concat(P.map(function (m) { return { id: m.id, de: 'a', txt: m.txt, em: m.em, local: 1 }; })).sort(function (a, b) { return a.em < b.em ? -1 : a.em > b.em ? 1 : 0; });
  }
  function novas() { if (bloq()) return 0; var v = LS.get('cvVisto', ''); return mensagens().filter(function (m) { return m.de === 'p' && m.em > v; }).length; }
  function situacao(L) {
    var u = null; L.forEach(function (m) { if (m.de === 'a') u = m; }); if (!u) return '';
    var naFila = false; try { naFila = fila().some(function (x) { return x.tipo === 'msg' && x.id === u.id; }); } catch (e) {}
    if (naFila) return navigator.onLine === false ? 'Sem internet · vai quando voltar' : 'Enviando';
    if (u.local) return 'Enviada';
    return chat().v && chat().v >= u.em ? 'Vista' : 'Entregue';
  }
  var marca = function () { return String((SNAP && SNAP.marca) || 'Sua equipe'); };

  function pintar(rolar) {
    var l = $('cvL'); if (!l) return;
    var L = mensagens(), perto = l.scrollHeight - l.scrollTop - l.clientHeight < 90;
    l.innerHTML = C.listaHTML(L, 'a', '<b>Fale com ' + E(marca()) + '.</b>Dúvida do treino, da dieta ou da semana: escreva aqui. A resposta chega neste mesmo lugar, e o app avisa.', situacao(L));
    if (rolar || perto) C.fundo(l);
    var u = ''; L.forEach(function (m) { if (m.de === 'p') u = m.em; }); if (u && u > LS.get('cvVisto', '')) LS.set('cvVisto', u);
    ponto(); rodape();
  }
  function rodape() {
    var x = $('cvx'); if (!x) return;
    var f = x.querySelector('#cvF'), q = x.querySelector('.cv-bq'), est = bloq() ? 'eu' : pausada() ? 'eq' : '';
    if (f) f.hidden = !!est;
    if (!est) { if (q) q.remove(); return; }
    if (q && q.dataset.e === est) return; if (q) q.remove();
    q = D.createElement('div'); q.className = 'cv-bq'; q.dataset.e = est; q.setAttribute('role', 'status');
    q.innerHTML = est === 'eu' ? '<span>Você bloqueou esta conversa.</span><button type="button" id="cvDb">Desbloquear</button>' : '<span>' + E(marca()) + ' pausou esta conversa. Fale com a equipe por outro canal.</span>';
    x.appendChild(q); var b = q.querySelector('#cvDb'); if (b) b.onclick = function () { bloquear(false); };
  }
  function controle(txt) {
    var m = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), txt: C.MARCA_CTL + txt, em: new Date().toISOString() };
    try { enfileirar({ tipo: 'msg', id: m.id, txt: m.txt, em: m.em, ctl: 1 }); } catch (e) {}
  }
  function bloquear(sim) {
    if (sim) { LS.set('cvBloq', new Date().toISOString()); controle('Conversa bloqueada pelo aluno.'); }
    else { LS.set('cvBloq', ''); controle('Conversa desbloqueada pelo aluno.'); }
    pintar(true);
  }
  function abrirMenu() {
    var b = !!bloq();
    C.menu([
      b ? { t: 'Desbloquear ' + marca(), s: 'Volta a receber as mensagens desta conversa.', f: function () { bloquear(false); } }
        : { t: 'Bloquear ' + marca(), s: 'Você deixa de receber mensagens e avisos desta conversa.', perigo: 1, f: function () {
            C.folha({ titulo: 'Bloquear ' + marca() + '?', html: '<p>Você deixa de receber mensagens e avisos desta conversa. O seu treino e a sua dieta continuam no app, e dá para desbloquear quando quiser.</p>', botoes: [{ t: 'Cancelar' }, { t: 'Bloquear', cls: 'cvp', f: function () { bloquear(true); } }] }); } },
      { t: 'Denunciar esta conversa', s: 'Avisa a equipe do Seu Logbook sobre ofensa, assédio ou outro abuso.', perigo: 1, f: function () { C.denunciar({ lado: 'a', consultoria: marca(), mensagens: mensagens() }); } },
      { t: 'Regras da conversa', s: 'O que pode e o que não pode ser enviado.', f: regras }
    ]);
  }
  var REGRAS = '<p>Use a conversa para falar do seu acompanhamento.</p><p>Não é permitido enviar ofensas, ameaças, assédio, discriminação, conteúdo sexual, golpes, pedidos de dinheiro fora do combinado ou qualquer coisa ilegal.</p><p>Um filtro automático cobre palavrões e não deixa sair mensagem com ofensa, ameaça ou conteúdo sexual.</p><p>No menu de três pontos você pode bloquear ou denunciar a conversa. As regras completas estão nos <a href="https://seulogbook.com.br/termos/" target="_blank" rel="noopener" style="color:inherit">Termos de Uso</a>.</p>';
  function regras(obrigar) {
    if (obrigar === true) C.folha({ titulo: 'Regras da conversa', html: REGRAS + '<p>Ao continuar, você concorda com essas regras e com os Termos de Uso.</p>', botoes: [{ t: 'Agora não', f: function () { setTimeout(fechar, 0); } }, { t: 'Concordo e continuar', cls: 'pri', f: function () { LS.set('cvRegras', new Date().toISOString()); } }] });
    else C.folha({ titulo: 'Regras da conversa', html: REGRAS, botoes: [{ t: 'Fechar', cls: 'pri' }] });
  }
  function ponto() { var d = $('cvDot'); if (d) d.hidden = aberta || !novas(); }

  async function buscarNovas() {
    if (!aberta || typeof buscar !== 'function' || !PIN || D.hidden) return;
    try { var r = await buscar(PIN); if (r && r.ok && r.dados) { var antes = JSON.stringify(chat()); SNAP.chat = SL_LIMPA.snap({ chat: r.dados.chat }).chat; if (JSON.stringify(chat()) !== antes) { try { LS.set('snap', SNAP); } catch (e) {} pintar(false); } else pintar(false); } } catch (e) {}
  }

  function enviar(txt) {
    if (bloq() || pausada() || !LS.get('cvRegras', '')) return;
    var m = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), txt: txt, em: new Date().toISOString() };
    LS.set('cvPend', pend().concat([m]).slice(-60));
    pintar(true);
    try { var p = enfileirar({ tipo: 'msg', id: m.id, txt: m.txt, em: m.em }); if (p && p.then) p.then(function () { pintar(false); }, function () { pintar(false); }); } catch (e) {}
  }

  function abrir() {
    if (aberta) return; aberta = true;
    var x = D.createElement('div'); x.className = 'cvx'; x.id = 'cvx'; x.setAttribute('role', 'dialog'); x.setAttribute('aria-modal', 'true'); x.setAttribute('aria-label', 'Conversa com ' + marca());
    var ini = (marca().trim()[0] || 'S').toUpperCase();
    x.innerHTML = '<header class="cvx-h"><button class="cvx-v" id="cvV" type="button" aria-label="Voltar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<span class="cvx-av" aria-hidden="true">' + E(ini) + '</span><div class="cvx-n"><b>' + E(marca()) + '</b><small>Responde assim que puder</small></div><button class="cv-mais" id="cvM" type="button" aria-label="Mais opções: bloquear ou denunciar">' + C.IC_MAIS + '</button></header>' +
      '<div class="cv-l" id="cvL" aria-live="polite"></div>' + C.compositorHTML('Escreva sua mensagem', false);
    D.body.appendChild(x);
    C.ligar(x, enviar, 'a.' + ((location.hash.match(/[#&]t=([a-f0-9]{8})/) || [])[1] || ''));
    $('cvV').onclick = fechar; $('cvM').onclick = abrirMenu;
    pintar(true); requestAnimationFrame(function () { x.classList.add('on'); C.fundo($('cvL')); });
    try { history.pushState({ cv: 1 }, ''); } catch (e) {}
    /* teclado do celular: a tela acompanha a área visível, para o campo nunca ficar escondido */
    if (window.visualViewport) { var vv = visualViewport, aj = function () { if (!aberta) return; x.style.height = vv.height + 'px'; x.style.top = vv.offsetTop + 'px'; C.fundo($('cvL')); }; x._aj = aj; vv.addEventListener('resize', aj); vv.addEventListener('scroll', aj); }
    clearInterval(vigia); vigia = setInterval(buscarNovas, 20000); buscarNovas();
    if (!LS.get('cvRegras', '')) regras(true);
  }
  function fechar(deVolta) {
    if (!aberta) return; aberta = false; clearInterval(vigia);
    var x = $('cvx'); if (!x) return;
    if (window.visualViewport && x._aj) { visualViewport.removeEventListener('resize', x._aj); visualViewport.removeEventListener('scroll', x._aj); }
    x.classList.remove('on'); setTimeout(function () { x.remove(); }, 260);
    if (deVolta !== true) { try { if (history.state && history.state.cv) history.back(); } catch (e) {} }
    ponto();
  }
  window.addEventListener('popstate', function () { if (aberta) fechar(true); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberta) fechar(); });
  D.addEventListener('visibilitychange', function () { if (!D.hidden) { buscarNovas(); ponto(); } });
  window.addEventListener('online', function () { if (aberta) pintar(false); });

  /* botão no topo, ao lado do sino */
  function botao() {
    var bar = D.querySelector('#app .bar-in'); if (!bar || $('cvBt') || !SNAP || SNAP.proprio) return;
    var b = D.createElement('button'); b.type = 'button'; b.className = 'sino cv-bt'; b.id = 'cvBt'; b.setAttribute('aria-label', 'Conversa com a equipe');
    b.innerHTML = C.IC_CONVERSA + '<i class="nvdot" id="cvDot" hidden></i>';
    var sino = bar.querySelector('label.sino'); if (sino) bar.insertBefore(b, sino); else bar.appendChild(b);
    b.onclick = abrir; ponto();
  }
  var app = $('app'); if (app) new MutationObserver(botao).observe(app, { childList: true, subtree: true });
  botao();
  /* o aviso "nova mensagem" abre direto a conversa: link do app com #...&cv=1 */
  try { if (/[#&]cv=1\b/.test(location.hash)) setTimeout(function () { if (SNAP) abrir(); }, 900); } catch (e) {}

  var st = D.createElement('style');
  st.textContent = [
    '.sino.cv-bt{border:0;margin-right:6px;font:inherit}',
    '.cvx{position:fixed;left:0;right:0;top:0;height:100dvh;z-index:120;isolation:isolate;display:flex;flex-direction:column;background:linear-gradient(var(--sx-sheet,rgba(12,14,20,.97)),var(--sx-sheet,rgba(12,14,20,.97))),var(--cv-base,#0c0e14);color:var(--sx-ink,var(--ink));opacity:0;transform:translateY(22px);transition:opacity .26s ease,transform .3s cubic-bezier(.2,.8,.2,1)}',
    '.cvx.on{opacity:1;transform:none}',
    '.cvx::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(120% 46% at 50% -6%,rgba(var(--acr,143,166,255),.2),transparent 62%),radial-gradient(90% 40% at 50% 108%,rgba(var(--acr,143,166,255),.1),transparent 60%)}',
    'html:not(.gl) .cvx{background:#f4f4f1}','html:not(.gl) .cvx::before{display:none}',
    '.cvx-h{display:flex;align-items:center;gap:11px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 12px;border-bottom:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,transparent)}',
    '.cvx-v{flex:none;width:42px;height:42px;border-radius:50%;border:1px solid var(--sx-edge,var(--rule));background:var(--sx-glass,var(--card));color:inherit;display:grid;place-items:center;cursor:pointer}',
    '.cvx-v svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.cvx-av{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:17px;background:var(--accent,var(--sx-cta));color:var(--on-accent,var(--sx-cta-ink))}',
    '.cvx-n{min-width:0}.cvx-n b{display:block;font-size:17px;font-weight:600;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.cvx-n small{display:block;margin-top:2px;font:500 10px/1 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--sx-mut,var(--ink-2))}',
    '.cvx .cv-l{flex:1;min-height:0;width:100%;max-width:760px;margin:0 auto;box-sizing:border-box}',
    '.cvx .cv-c{width:100%;max-width:760px;margin:0 auto;box-sizing:border-box;padding-bottom:calc(10px + env(safe-area-inset-bottom,0px) + var(--sl-inf,0px))}',
    'html:is(.gl-papel,:not(.gl)) .cvx{--cv-base:#fafaf8}',
    '@media (prefers-reduced-motion:reduce){.cvx{transition:none;transform:none}}'
  ].join('');
  D.head.appendChild(st);

  window.SL_conversaAluno = { abrir: abrir, fechar: fechar, pintar: pintar };
})();
