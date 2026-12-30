/* Seu Logbook · conversa com o aluno, no painel do profissional.
   a.conversa = [{ id, de: 'a' (aluno) | 'p' (profissional), txt, em }] · a.convVistoEm = até quando o profissional já leu.
   A mensagem do aluno chega como registro do tipo "msg"; a resposta vai na página do aluno (campo chat) e gera aviso no celular dele. */
(function () {
  'use strict';
  if (typeof SECS === 'undefined' || typeof cur !== 'function' || !window.SL_conversa) return;
  var C = window.SL_conversa, E = C.E;
  var $ = function (id) { return document.getElementById(id); };
  var lista = function (a) { return Array.isArray(a.conversa) ? a.conversa : []; };
  var naoLidas = function (a) { if (a.convBloq) return []; var v = a.convVistoEm || ''; return lista(a).filter(function (m) { return m.de === 'a' && m.em > v; }); };
  var primeiro = function (a) { return String((a.dados && a.dados.nome) || 'o aluno').trim().split(/\s+/)[0]; };
  var uidc = function () { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  var publicar = function (a) { try { if (a.portal && a.portal.ativo && typeof publicarPortal === 'function') return Promise.resolve(publicarPortal(a)).catch(function () {}); } catch (e) {} return Promise.resolve(); };

  function pane(p, a) {
    var ativo = !!(a.portal && a.portal.ativo), L = lista(a), n = naoLidas(a).length;
    var vazio = ativo
      ? '<b>Nenhuma mensagem ainda.</b>' + E(primeiro(a)) + ' escreve pelo app, no botão de conversa ao lado do sino. Você também pode começar por aqui.'
      : '<b>A conversa abre com o app.</b>' + E(primeiro(a)) + ' ainda não tem a página do app ativa. Crie a página em Registros para conversar por aqui.';
    p.innerHTML = '<div class="cv block"><div class="cv-cab"><div><h3>Conversa com ' + E(primeiro(a)) + '</h3>' + (L.length ? '' : '<p class="note">Só texto. ' + E(primeiro(a)) + ' recebe um aviso no celular a cada resposta.</p>') + '</div>' + (n ? '<span class="tag up">' + n + (n === 1 ? ' nova' : ' novas') + '</span>' : '') + '</div>' +
      '<div class="cv-l" id="cvL" aria-live="polite">' + C.listaHTML(L, 'p', vazio, '') + '</div>' +
      (a.convBloq ? '<div class="cv-bq" role="status"><span>Você bloqueou a conversa com ' + E(primeiro(a)) + '.</span><button type="button" id="cvDb">Desbloquear</button></div>'
        : a.convBloqAluno ? '<div class="cv-bq" role="status"><span>' + E(primeiro(a)) + ' bloqueou esta conversa. Não dá para enviar mensagens por aqui.</span></div>'
        : C.compositorHTML('Escreva para ' + primeiro(a), !ativo)) + '</div>';
    C.ligar(p, function (txt) { enviar(a, txt); }, 'p.' + a.id);
    var cab = p.querySelector('.cv-cab'); if (cab) { var mb = document.createElement('button'); mb.type = 'button'; mb.className = 'cv-mais'; mb.setAttribute('aria-label', 'Mais opções: bloquear ou denunciar'); mb.innerHTML = C.IC_MAIS; mb.onclick = function () { abrirMenu(a); }; cab.appendChild(mb); }
    var db = $('cvDb'); if (db) db.onclick = function () { bloquear(a, false); };
    var l = $('cvL'); l.style.scrollBehavior = 'auto'; medir(); C.fundo(l); l.style.scrollBehavior = '';
    if (n) { a.convVistoEm = new Date().toISOString(); try { touch(a); } catch (e) {} publicar(a); aba(); }
  }
  /* a lista ocupa o que sobra da tela: o campo de escrever fica sempre à vista, acima da barra de abas */
  function medir() {
    var l = $('cvL'), f = $('cvF') || document.querySelector('.cv.block .cv-bq'); if (!l || !f) return;
    var barra = document.getElementById('sxAbas'), rb = barra ? barra.getBoundingClientRect() : null, embaixo = rb && rb.top > innerHeight * 0.6 ? innerHeight - rb.top : 0;
    var av = document.querySelector('.cv.block .cv-av');   /* aviso do filtro, acima do campo */
    var topo = l.getBoundingClientRect().top + (window.scrollY || 0);
    l.style.height = Math.max(220, Math.min(680, innerHeight - topo - f.offsetHeight - (av ? av.offsetHeight : 0) - embaixo - 22)) + 'px';
  }
  window.addEventListener('resize', function () { if (typeof UI !== 'undefined' && UI.sec === 'conversa') medir(); });
  function bloquear(a, sim) {
    a.convBloq = sim ? new Date().toISOString() : '';
    try { touch(a); } catch (e) {}
    publicar(a); try { if (typeof renderPane === 'function') renderPane(); } catch (e) {}
    try { toast(sim ? 'Conversa bloqueada' : 'Conversa desbloqueada'); } catch (e) {}
  }
  function abrirMenu(a) {
    var n = primeiro(a), nomeC = ''; try { var pf = JSON.parse(localStorage.getItem('sl.prof') || '{}') || {}; nomeC = String(pf.marca || pf.nome || ''); } catch (e) {}
    C.menu([
      a.convBloq ? { t: 'Desbloquear ' + n, s: 'Volta a receber as mensagens deste aluno.', f: function () { bloquear(a, false); } }
        : { t: 'Bloquear ' + n, s: 'Você deixa de receber mensagens deste aluno. O plano dele continua no app.', perigo: 1, f: function () {
            C.folha({ titulo: 'Bloquear ' + n + '?', html: '<p>Você deixa de receber as mensagens deste aluno, e ele vê que a conversa foi pausada. O treino, a dieta e os registros continuam funcionando. Dá para desbloquear quando quiser.</p>', botoes: [{ t: 'Cancelar' }, { t: 'Bloquear', cls: 'cvp', f: function () { bloquear(a, true); } }] }); } },
      { t: 'Denunciar esta conversa', s: 'Avisa a equipe do Seu Logbook sobre ofensa, assédio ou outro abuso.', perigo: 1, f: function () { C.denunciar({ lado: 'p', consultoria: nomeC, ref: a.id, mensagens: lista(a) }); } }
    ]);
  }
  function enviar(a, txt) {
    if (a.convBloq || a.convBloqAluno) return;
    var agora = new Date().toISOString();
    a.conversa = lista(a).concat([{ id: uidc(), de: 'p', txt: txt, em: agora }]).slice(-400);
    a.convVistoEm = agora;
    try { touch(a); } catch (e) {}
    var l = $('cvL'); if (l) { l.innerHTML = C.listaHTML(lista(a), 'p', '', ''); C.fundo(l); }
    publicar(a).then(function () { try { pushAlunoAvisar(a, 'msg'); } catch (e) {} });
  }
  /* bolinha na aba "Conversa" quando há mensagem sem ler */
  function aba() {
    try { var a = cur(), b = document.querySelector('#view .subnav [data-v="conversa"]'); if (b) b.classList.toggle('cv-nova', !!(a && UI.sec !== 'conversa' && naoLidas(a).length)); } catch (e) {}
  }

  SECS.splice(Math.max(1, SECS.findIndex(function (x) { return x[0] === 'ficha'; }) + 1), 0, ['conversa', 'Conversa']);
  var rp0 = window.renderPane;
  window.renderPane = function () {
    var a = cur(), p = $('pane'), r;
    if (UI.sec === 'conversa' && p && a && !a._modelo) r = pane(p, a); else r = rp0.apply(this, arguments);
    aba(); return r;
  };

  /* mensagem do aluno chegando com os registros */
  var jr0 = window.juntarRegistro;
  if (typeof jr0 === 'function') window.juntarRegistro = function (a, reg, quando) {
    if (!reg || reg.tipo !== 'msg') return jr0.apply(this, arguments);
    var txt = String(reg.txt == null ? '' : reg.txt).replace(/\u0000/g, '').trim().slice(0, 1000), id = String(reg.id || '').slice(0, 40);
    if (!txt || !id || lista(a).some(function (m) { return m.id === id; })) return;
    var ctl = txt.charAt(0) === C.MARCA_CTL;
    if (ctl) a.convBloqAluno = !/desbloque/i.test(txt);
    else if (a.convBloq) return;   /* conversa bloqueada pelo profissional: a mensagem não entra */
    var rec = String(quando || new Date().toISOString()), em = /^\d{4}-\d\d-\d\dT/.test(String(reg.em || '')) ? String(reg.em).slice(0, 30) : rec;
    if (Math.abs(new Date(em) - new Date(rec)) > 36 * 3600e3 || isNaN(new Date(em))) em = rec;   /* relógio do celular errado: vale a hora em que chegou */
    a.conversa = lista(a).concat([{ id: id, de: 'a', txt: txt, em: em }]).sort(function (x, y) { return x.em < y.em ? -1 : x.em > y.em ? 1 : 0; }).slice(-400);
  };

  /* a conversa vai na página do aluno: as últimas 80 mensagens e até onde o profissional leu */
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) {
    var S = mp0.apply(this, arguments);
    try { var L = lista(a).slice(-80).map(function (m) { return { i: m.id, d: m.de, t: m.txt, e: m.em }; }); if (S && (L.length || a.convVistoEm || a.convBloq)) S.chat = { m: L, v: a.convVistoEm || '', b: a.convBloq ? 1 : 0 }; } catch (e) {}
    return S;
  };

  /* pendência na tela Hoje */
  try {
    if (window.PLUS && typeof PLUS.pend === 'function') {
      var pd0 = PLUS.pend;
      PLUS.pend = function (L, at) {
        var r = pd0.apply(this, arguments);
        try { (at || []).forEach(function (a) { var n = naoLidas(a); if (!n.length) return; var u = n[n.length - 1];
          L.push({ k: 'msg:' + a.id + ':' + u.id, tipo: 'reg', ord: 1, t: (n.length === 1 ? 'Responder a mensagem de ' : 'Responder ' + n.length + ' mensagens de ') + primeiro(a), s: '“' + C.limpo(u.txt).slice(0, 80) + (u.txt.length > 80 ? '…' : '') + '”', ir: function () { irAluno(a, 'conversa'); }, bt: 'Abrir' }); }); } catch (e) {}
        return r;
      };
    }
  } catch (e) {}

  var st = document.createElement('style');
  st.textContent = [
    '.cv.block{display:flex;flex-direction:column;padding:0;overflow:hidden}',
    '.cv-cab{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:14px 16px 12px;border-bottom:1px solid var(--sx-edge,var(--rule))}.cv-cab h3{margin:0}.cv-cab .note{margin:2px 0 0}',
    '.cv.block .cv-l{height:46vh;min-height:220px}',
    '.cv.block .cv-c{padding:10px 12px 12px}',
    '.subnav .linkbtn.cv-nova{position:relative}.subnav .linkbtn.cv-nova::after{content:"";position:absolute;top:6px;right:5px;width:8px;height:8px;border-radius:50%;background:#e5484d}',
    '.cv-cab{align-items:center}'
  ].join('');
  document.head.appendChild(st);

  window.SL_conversaPainel = { naoLidas: naoLidas };
})();
